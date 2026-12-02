#!/usr/bin/env python3
"""
Koenigsegg Jesko Light Speed Transmission (LST) — 60.0s Audio Master
- Kokoro-82M (am_michael, speed 0.98) 12-scene technical voiceover (NO edge-tts)
- Pure NumPy causal FFT DSP (lp2, hp2, bp2 — zero scipy)
- Physically-modeled 5.0L Twin-Turbo Flat-Plane V8:
    f0 = (RPM / 60) * 4  (80 Hz @ 1,200 RPM -> 566.7 Hz @ 8,500 RPM)
    + intake tumble air-rush + ceramic ball-bearing turbo whine (4.2-7.8 kHz)
    + Koenigsegg Response System 20-bar anti-lag air injection bursts
- Keyframed LST Mechanical SFX:
    t=6.50s zero-flywheel 0.213s redline bark, t=11.2-14.2s DCT 7->6->5->4 gap contrast,
    t=31.0-34.5s 22.4-bar wet clutch solenoid clicks & oil shear,
    t=46.80s 20ms direct 7th->4th UPOD crossover snap (238 Hz -> 496.7 Hz)
- 134 BPM Dark Swedish Hypercar Bass Synthwave ducked -4.5 dB under VO
- Mastered via ffmpeg loudnorm=I=-14:TP=-1.0:LRA=9 -> 48kHz stereo 192kbps AAC (60.0s)
"""

import os
import subprocess
import wave
from pathlib import Path
import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

OUT_DIR = Path(__file__).resolve().parent
OUT_M4A = OUT_DIR / "jesko_lst_full_audio.m4a"
CACHE_DIR = Path("/tmp/jesko_lst_vo_heart_v3")
PREMASTER_WAV = CACHE_DIR / "jesko_lst_premaster.wav"

MODEL_PATH = "/home/alvee/.local/share/kokoro_models/kokoro-v1.0.onnx"
VOICES_PATH = "/home/alvee/.local/share/kokoro_models/voices-v1.0.bin"

VOICE = "af_heart"
VO_SPEED = 0.98
SR = 48000
DUR = 60.0
N = int(SR * DUR)

BPM = 134.0
BEAT = 60.0 / BPM
BAR = 4.0 * BEAT
STEP16 = BEAT / 4.0

VO_DUCK_DB = -5.5
VO_DUCK_GAIN = 10.0 ** (VO_DUCK_DB / 20.0)

SCENES_VO = [
    (0.35, "Nine gears. Seven clutches. Zero flywheel. Meet the Light Speed Transmission."),
    (5.25, "This twin-turbo V8 snaps to redline in just zero-point-two seconds."),
    (10.25, "Normal dual-clutches must step down one by one: seven, six, five, then four."),
    (15.25, "Koenigsegg deleted the heavy flywheel, coaxial drums, and every synchro ring."),
    (20.25, "Inside ninety kilos sit three parallel shafts and two gear stages."),
    (25.25, "Stage A picks three gears. Stage B multiplies them by three: nine speeds."),
    (30.25, "Seven wet multi-plate clutches clamp shafts at over twenty bar of oil pressure."),
    (35.25, "Every gear spins in constant mesh, reversing direction with zero balk delay."),
    (40.25, "Watch UPOD predictive logic: you floor it while cruising in seventh gear."),
    (45.25, "One clutch releases as another locks, snapping seventh to fourth in twenty milliseconds."),
    (50.25, "Sixth and fifth vanish completely. No staircase, just instant twin-turbo boost."),
    (55.25, "Three shafts, seven clutches, twenty-millisecond jumps: pure mechanical light speed."),
]


# ==============================================================================
# PURE NUMPY CAUSAL FFT DSP (lp2, hp2, bp2) — ZERO SCIPY
# ==============================================================================

def _biquad_ir(b0: float, b1: float, b2: float, a1: float, a2: float, n_ir: int = 4096) -> np.ndarray:
    n_fft = n_ir * 2
    k = np.arange(n_fft // 2 + 1, dtype=np.float64)
    w = 2.0 * np.pi * k / n_fft
    z1 = np.exp(-1j * w)
    z2 = z1 * z1
    H = (b0 + b1 * z1 + b2 * z2) / (1.0 + a1 * z1 + a2 * z2)
    ir = np.fft.irfft(H, n=n_fft)[:n_ir]
    ir[-64:] *= np.linspace(1.0, 0.0, 64)
    return ir


def _fft_convolve_causal(x: np.ndarray, ir: np.ndarray) -> np.ndarray:
    nx = len(x)
    nir = len(ir)
    if nx <= 131072:
        n_fft = 1 << int(np.ceil(np.log2(nx + nir - 1)))
        X = np.fft.rfft(x.astype(np.float64), n=n_fft)
        H = np.fft.rfft(ir, n=n_fft)
        return np.fft.irfft(X * H, n=n_fft)[:nx]
    n_fft = 131072
    step = n_fft - nir + 1
    H = np.fft.rfft(ir, n=n_fft)
    out = np.zeros(nx, dtype=np.float64)
    x64 = x.astype(np.float64, copy=False)
    for pos in range(0, nx, step):
        chunk = x64[pos:pos + step]
        conv = np.fft.irfft(np.fft.rfft(chunk, n=n_fft) * H, n=n_fft)
        end_out = min(nx, pos + n_fft)
        out[pos:end_out] += conv[:end_out - pos]
    return out


def lp2(x: np.ndarray, fc: float, q: float = 0.70710678) -> np.ndarray:
    w0 = 2.0 * np.pi * float(np.clip(fc, 12.0, SR * 0.45)) / SR
    alpha = np.sin(w0) / (2.0 * q)
    cw = np.cos(w0)
    a0 = 1.0 + alpha
    b0 = ((1.0 - cw) * 0.5) / a0
    b1 = (1.0 - cw) / a0
    b2 = b0
    a1 = (-2.0 * cw) / a0
    a2 = (1.0 - alpha) / a0
    return _fft_convolve_causal(x, _biquad_ir(b0, b1, b2, a1, a2))


def hp2(x: np.ndarray, fc: float, q: float = 0.70710678) -> np.ndarray:
    w0 = 2.0 * np.pi * float(np.clip(fc, 12.0, SR * 0.45)) / SR
    alpha = np.sin(w0) / (2.0 * q)
    cw = np.cos(w0)
    a0 = 1.0 + alpha
    b0 = ((1.0 + cw) * 0.5) / a0
    b1 = -(1.0 + cw) / a0
    b2 = b0
    a1 = (-2.0 * cw) / a0
    a2 = (1.0 - alpha) / a0
    return _fft_convolve_causal(x, _biquad_ir(b0, b1, b2, a1, a2))


def bp2(x: np.ndarray, fc: float, q: float = 2.5) -> np.ndarray:
    w0 = 2.0 * np.pi * float(np.clip(fc, 20.0, SR * 0.45)) / SR
    alpha = np.sin(w0) / (2.0 * q)
    cw = np.cos(w0)
    a0 = 1.0 + alpha
    b0 = alpha / a0
    b1 = 0.0
    b2 = -alpha / a0
    a1 = (-2.0 * cw) / a0
    a2 = (1.0 - alpha) / a0
    return _fft_convolve_causal(x, _biquad_ir(b0, b1, b2, a1, a2))


def band_saw(phase: np.ndarray, harmonics: int = 10) -> np.ndarray:
    out = np.zeros_like(phase, dtype=np.float64)
    for k in range(1, harmonics + 1):
        out += ((-1.0) ** (k + 1)) * np.sin(k * phase) / k
    return out * (2.0 / np.pi)


def add_mono(dst: np.ndarray, sig: np.ndarray, start_s: float, gain: float = 1.0) -> None:
    i0 = int(round(start_s * SR))
    if i0 >= len(dst):
        return
    if i0 < 0:
        sig = sig[-i0:]
        i0 = 0
    i1 = min(len(dst), i0 + len(sig))
    seg = i1 - i0
    if seg > 0:
        dst[i0:i1] += sig[:seg] * gain


def add_stereo(dst_L: np.ndarray, dst_R: np.ndarray, sig: np.ndarray, start_s: float, gain_L: float = 1.0, gain_R: float = 1.0) -> None:
    i0 = int(round(start_s * SR))
    if i0 >= len(dst_L):
        return
    if i0 < 0:
        sig = sig[-i0:]
        i0 = 0
    i1 = min(len(dst_L), i0 + len(sig))
    seg = i1 - i0
    if seg > 0:
        dst_L[i0:i1] += sig[:seg] * gain_L
        dst_R[i0:i1] += sig[:seg] * gain_R


# ==============================================================================
# 1. KOKORO-82M VOICEOVER (am_michael @ 1.12x) + -4.5 dB SIDECHAIN ENVELOPE
# ==============================================================================

def _compress_pauses(pcm: np.ndarray, max_pause: float = 0.14, keep_pause: float = 0.085, thresh: float = 0.008) -> np.ndarray:
    """Trim leading/trailing silence and tighten excessive internal pauses cleanly."""
    win = max(1, int(0.020 * SR))
    env = np.convolve(np.abs(pcm), np.ones(win, dtype=np.float64) / win, mode="same")
    sil = env < thresh
    n = len(pcm)
    max_s = int(max_pause * SR)
    keep_s = int(keep_pause * SR)
    fade_s = min(int(0.006 * SR), keep_s // 2)
    chunks = []
    i = 0
    while i < n:
        if sil[i]:
            j = i
            while j < n and sil[j]:
                j += 1
            if i == 0 or j == n:
                i = j
                continue
            if j - i > max_s:
                half = keep_s // 2
                left = pcm[i:i + half].copy()
                right = pcm[j - (keep_s - half):j].copy()
                if fade_s > 0:
                    left[-fade_s:] *= np.linspace(1.0, 0.0, fade_s)
                    right[:fade_s] *= np.linspace(0.0, 1.0, fade_s)
                chunks.append(left)
                chunks.append(right)
            else:
                chunks.append(pcm[i:j])
            i = j
        else:
            j = i
            while j < n and not sil[j]:
                j += 1
            chunks.append(pcm[i:j])
            i = j
    return np.concatenate(chunks) if chunks else pcm


def generate_vo_track():
    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    kokoro = Kokoro(MODEL_PATH, VOICES_PATH)

    vo_buf = np.zeros(N, dtype=np.float64)
    duck_music = np.ones(N, dtype=np.float64)
    duck_eng = np.ones(N, dtype=np.float64)

    for idx, (start_t, text) in enumerate(SCENES_VO):
        raw_wav = CACHE_DIR / f"vo_{idx+1:02d}_raw.wav"
        resampled_wav = CACHE_DIR / f"vo_{idx+1:02d}_48k.wav"

        if not raw_wav.exists() or raw_wav.stat().st_size < 1000:
            samples, k_sr = kokoro.create(text, voice=VOICE, speed=VO_SPEED, lang="en-us")
            sf.write(str(raw_wav), samples, k_sr)

        if not resampled_wav.exists():
            subprocess.run(
                ["ffmpeg", "-y", "-i", str(raw_wav), "-ar", str(SR), "-ac", "1", str(resampled_wav)],
                stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True,
            )

        pcm, _ = sf.read(str(resampled_wav), dtype="float64")
        if pcm.ndim > 1:
            pcm = pcm.mean(axis=1)

        # Trim ONLY leading/trailing dead silence — preserve natural human breaths & pauses!
        nz = np.where(np.abs(pcm) > 0.004)[0]
        if len(nz) > 0:
            s_trim = max(0, nz[0] - int(0.03 * SR))
            e_trim = min(len(pcm), nz[-1] + int(0.05 * SR))
            pcm = pcm[s_trim:e_trim]

        # Fit strictly inside 5.0s scene slot without rushing (>1.06x)
        next_start = SCENES_VO[idx + 1][0] if idx + 1 < len(SCENES_VO) else DUR
        max_dur = min(4.65, next_start - start_t - 0.22)
        if len(pcm) > int(max_dur * SR):
            ratio = min(1.06, (len(pcm) / SR) / max_dur + 0.005)
            fit_in = CACHE_DIR / f"vo_{idx+1:02d}_trim.wav"
            fit_out = CACHE_DIR / f"vo_{idx+1:02d}_fit.wav"
            sf.write(str(fit_in), pcm, SR)
            subprocess.run(
                ["ffmpeg", "-y", "-i", str(fit_in), "-filter:a", f"atempo={ratio:.4f}", "-ar", str(SR), str(fit_out)],
                stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True,
            )
            pcm, _ = sf.read(str(fit_out), dtype="float64")

        # Normalize peak and smooth edges
        pk = np.max(np.abs(pcm)) + 1e-9
        pcm = pcm * (0.84 / pk)
        fade_n = min(int(0.012 * SR), len(pcm) // 8)
        if fade_n > 0:
            pcm[:fade_n] *= np.linspace(0.0, 1.0, fade_n)
            pcm[-fade_n:] *= np.linspace(1.0, 0.0, fade_n)

        s_idx = int(round(start_t * SR))
        e_idx = min(N, s_idx + len(pcm))
        seg_len = e_idx - s_idx
        if seg_len > 0:
            vo_buf[s_idx:e_idx] += pcm[:seg_len]
            print(f"  VO {idx+1:02d}: {seg_len / SR:.2f}s @ {start_t:.2f}s -> {e_idx / SR:.2f}s")

            pad_pre = int(0.10 * SR)
            pad_post = int(0.16 * SR)
            d0 = max(0, s_idx - pad_pre)
            d1 = min(N, e_idx + pad_post)
            fade_in = min(pad_pre, s_idx - d0)
            fade_out = min(pad_post, d1 - e_idx)

            # Music bed ducked -4.5 dB under VO; engine ducked -4.5 dB under VO
            for env_arr, target_gain in ((duck_music, VO_DUCK_GAIN), (duck_eng, VO_DUCK_GAIN)):
                local_env = np.full(d1 - d0, target_gain, dtype=np.float64)
                if fade_in > 0:
                    local_env[:fade_in] = np.linspace(1.0, target_gain, fade_in)
                if fade_out > 0:
                    local_env[-fade_out:] = np.linspace(target_gain, 1.0, fade_out)
                env_arr[d0:d1] = np.minimum(env_arr[d0:d1], local_env)

    # Smooth ducking curves causally via 14 Hz LP filter
    duck_music = np.clip(lp2(duck_music, 14.0), VO_DUCK_GAIN, 1.0)
    duck_eng = np.clip(lp2(duck_eng, 14.0), VO_DUCK_GAIN, 1.0)

    # Clean transparent human vocal chain: 85 Hz sub-rumble cut + gentle studio air (zero harsh distortion)
    vo_buf = hp2(vo_buf, 85.0, q=0.7071)
    vo_buf = vo_buf + bp2(vo_buf, 3100.0, q=1.0) * 0.14
    return vo_buf, duck_music, duck_eng


# ==============================================================================
# 2. 134 BPM DARK SWEDISH HYPERCAR SYNTHWAVE BED
# ==============================================================================

def synthesize_synthwave():
    t = np.arange(N, dtype=np.float64) / SR
    beat_idx = np.floor(t / BEAT).astype(np.int64)
    beat_phase = (t % BEAT) / BEAT
    step_idx = np.floor(t / STEP16).astype(np.int64)
    step_phase = (t % STEP16) / STEP16

    # Dark Swedish hypercar progression in C minor: Cm -> Ab -> Bb -> Gm
    chords = [
        (65.406, [130.813, 155.563, 195.998, 261.626]),  # Cm (C2)
        (51.913, [103.826, 130.813, 155.563, 207.652]),  # Ab (Ab1)
        (58.270, [116.541, 146.832, 174.614, 233.082]),  # Bb (Bb1)
        (48.999, [97.999,  116.541, 146.832, 195.998]),  # Gm (G1)
    ]

    bass_freq = np.zeros(N, dtype=np.float64)
    pad_L = np.zeros(N, dtype=np.float64)
    pad_R = np.zeros(N, dtype=np.float64)

    for b in range(int(np.ceil(DUR / BAR))):
        i0 = int(b * BAR * SR)
        i1 = min(N, int((b + 1) * BAR * SR))
        if i0 >= N:
            break
        root, notes = chords[b % 4]
        bass_freq[i0:i1] = root

        tb = t[i0:i1]
        pL = np.zeros(i1 - i0, dtype=np.float64)
        pR = np.zeros(i1 - i0, dtype=np.float64)
        for nf in notes:
            pL += 0.15 * band_saw(2.0 * np.pi * (nf * 0.996) * tb, 7)
            pL += 0.15 * band_saw(2.0 * np.pi * (nf * 1.003) * tb, 7)
            pR += 0.15 * band_saw(2.0 * np.pi * (nf * 1.005) * tb, 7)
            pR += 0.15 * band_saw(2.0 * np.pi * (nf * 0.995) * tb, 7)
        pad_L[i0:i1] = pL
        pad_R[i0:i1] = pR

    # 1) Rolling 16th-note Reese / Juno Sub-Bass
    kick_sc = 1.0 - 0.76 * np.exp(-9.8 * beat_phase)
    b_ph1 = 2.0 * np.pi * np.cumsum(bass_freq) / SR
    b_ph2 = 2.0 * np.pi * np.cumsum(bass_freq * 1.0058) / SR
    b_ph3 = 2.0 * np.pi * np.cumsum(bass_freq * 0.9942) / SR

    sub_sine = np.sin(b_ph1) * 0.78
    reese_saw = (band_saw(b_ph1, 9) + band_saw(b_ph2, 9) + band_saw(b_ph3, 9)) / 3.0
    roll_env = 0.26 + 0.74 * np.exp(-4.4 * step_phase) * (1.0 - np.exp(-130.0 * step_phase))
    bass_grit = lp2(hp2(np.tanh(reese_saw * 2.0) * roll_env, 110.0), 480.0, q=1.15)
    bass_mono = (lp2(sub_sine * roll_env, 105.0) + bass_grit * 0.50) * kick_sc * 0.62

    # 2) Tight Punchy Kick
    kt = t % BEAT
    kick_body = np.sin(2.0 * np.pi * (45.0 * kt + (152.0 / 44.0) * (1.0 - np.exp(-44.0 * kt))))
    kick_click = np.sin(2.0 * np.pi * 1950.0 * kt) * np.exp(-280.0 * kt) * 0.24
    kick_env = np.exp(-8.8 * kt) * (1.0 - np.exp(-480.0 * kt))
    kick = lp2(kick_body * kick_env, 250.0) * 0.76 + kick_click

    # 3) Gated 80s Industrial Snare (beats 2 & 4)
    rng = np.random.default_rng(202607)
    noise = rng.standard_normal(N)
    is_snare = (beat_idx % 2) == 1
    st = t % BEAT
    snare_gate = np.where(is_snare & (st < 0.22), np.exp(-10.0 * st) * (1.0 - np.exp(-340.0 * st)), 0.0)
    snare_tone = np.where(is_snare, np.sin(2.0 * np.pi * 188.0 * st) * np.exp(-24.0 * st), 0.0)
    snare_body = bp2(noise * snare_gate, 1700.0, q=1.0) * 0.34 + hp2(noise * snare_gate, 4000.0) * 0.20 + snare_tone * 0.28
    snare_tail = lp2(bp2(noise * np.where(is_snare, np.exp(-11.5 * st) * (1.0 - np.exp(-120.0 * st)), 0.0) * 0.16, 1550.0, q=0.8), 3300.0)

    # 4) Crisp 16th-note Hi-Hats
    ht = t % STEP16
    hat_acc = np.where((step_idx % 4) == 2, 1.0, np.where((step_idx % 2) == 1, 0.50, 0.24))
    hats = hp2(noise * np.exp(-48.0 * ht) * hat_acc, 8200.0) * 0.14

    # 5) 16th-note Dark Arpeggiator
    arp_chords = [
        [261.626, 311.127, 391.995, 523.251],  # Cm: C4 Eb4 G4 C5
        [207.652, 261.626, 311.127, 415.305],  # Ab: Ab3 C4 Eb4 Ab4
        [233.082, 293.665, 349.228, 466.164],  # Bb: Bb3 D4 F4 Bb4
        [195.998, 233.082, 293.665, 391.995],  # Gm: G3 Bb3 D4 G4
    ]
    arp_freq = np.zeros(N, dtype=np.float64)
    for b in range(int(np.ceil(DUR / BAR))):
        i0 = int(b * BAR * SR)
        i1 = min(N, int((b + 1) * BAR * SR))
        if i0 >= N:
            break
        arp_freq[i0:i1] = np.take(arp_chords[b % 4], step_idx[i0:i1] % 4)
    arp_ph = 2.0 * np.pi * np.cumsum(arp_freq) / SR
    arp_env = np.exp(-11.5 * step_phase) * (1.0 - np.exp(-190.0 * step_phase))
    arp_raw = (band_saw(arp_ph, 8) + 0.55 * band_saw(arp_ph * 1.0035, 8)) * arp_env
    arp_pluck = lp2(hp2(arp_raw, 280.0), 3000.0, q=1.1) * 0.20
    arp_d = int(0.75 * BEAT * SR)
    arp_L = arp_pluck + np.roll(arp_pluck, arp_d) * 0.34
    arp_R = arp_pluck * 0.85 + np.roll(arp_pluck, int(arp_d * 1.5)) * 0.34

    # 6) Wide Supersaw Pads + Beat-1 Stabs + Transition Risers
    stab_gate = np.where(((beat_idx % 4) == 0) & (st < 0.26), np.exp(-8.5 * st) * (1.0 - np.exp(-150.0 * st)), 0.0)
    stab_L = lp2(hp2(pad_L, 320.0), 3300.0) * stab_gate * 0.28
    stab_R = lp2(hp2(pad_R, 320.0), 3300.0) * stab_gate * 0.28
    pad_L = lp2(hp2(pad_L, 260.0), 2100.0) * kick_sc * 0.16 + stab_L
    pad_R = lp2(hp2(pad_R, 260.0), 2100.0) * kick_sc * 0.16 + stab_R

    riser_sfx = np.zeros(N, dtype=np.float64)
    for t_hit in (5.0, 15.0, 30.0, 45.0, 55.0):
        r0 = max(0, int((t_hit - 1.15) * SR))
        r1 = int(t_hit * SR)
        if r1 > r0:
            tr = np.linspace(0.0, 1.0, r1 - r0)
            riser_sfx[r0:r1] += bp2(noise[r0:r1], 1450.0, q=1.4) * (tr ** 2.3) * 0.12
        c0 = r1
        c1 = min(N, c0 + int(0.80 * SR))
        if c1 > c0:
            tc = np.arange(c1 - c0) / SR
            riser_sfx[c0:c1] += hp2(noise[c0:c1], 5400.0) * np.exp(-5.0 * tc) * 0.11

    # 7) Stereo-Delayed Hypercar Lead (Hero & UPOD Climax)
    melody_notes = [523.251, 622.254, 783.991, 698.456, 466.164, 523.251, 587.330, 622.254]
    lead_freq = np.zeros(N, dtype=np.float64)
    lead_gate = np.zeros(N, dtype=np.float64)
    step8 = BEAT / 2.0
    s8_ph = (t % step8) / step8
    for s in range(int(np.ceil(DUR / step8))):
        i0 = int(s * step8 * SR)
        i1 = min(N, int((s + 1) * step8 * SR))
        if i0 >= N:
            break
        lead_freq[i0:i1] = melody_notes[s % len(melody_notes)]
        if (s % 8) in (0, 2, 3, 5, 6):
            lead_gate[i0:i1] = np.exp(-4.8 * s8_ph[i0:i1]) * (1.0 - np.exp(-115.0 * s8_ph[i0:i1]))

    lead_ph = 2.0 * np.pi * np.cumsum(lead_freq) / SR
    lead_raw = (band_saw(lead_ph, 8) + 0.5 * band_saw(lead_ph * 1.004, 8)) * lead_gate
    lead_dry = bp2(lead_raw, 1500.0, q=1.05) * 0.20
    d_samp = int(0.75 * BEAT * SR)
    lead_L = lead_dry + np.roll(lead_dry, d_samp) * 0.40
    lead_R = lead_dry * 0.8 + np.roll(lead_dry, int(d_samp * 1.5)) * 0.40

    lead_amt = np.full(N, 0.20, dtype=np.float64)
    lead_amt[int(0 * SR):int(5 * SR)] = 0.55
    lead_amt[int(45 * SR):int(60 * SR)] = 0.85

    energy = np.ones(N, dtype=np.float64)
    energy[int(10 * SR):int(15 * SR)] *= 0.88
    energy[int(15 * SR):int(35 * SR)] *= 0.96
    energy[int(45 * SR):int(55 * SR)] *= 1.10
    energy[int(55 * SR):int(60 * SR)] *= np.linspace(1.08, 0.72, int(5 * SR))

    L = (kick + bass_mono + snare_body * 0.95 + snare_tail + hats * 1.05 + pad_L + arp_L + lead_L * lead_amt + riser_sfx) * energy
    R = (kick + bass_mono + snare_body * 1.05 + snare_tail + hats * 0.95 + pad_R + arp_R + lead_R * lead_amt + riser_sfx) * energy

    # Carve 180-320 Hz pocket for VO & V8 clarity
    L = L - bp2(L, 235.0, q=1.2) * 0.28
    R = R - bp2(R, 235.0, q=1.2) * 0.28
    return L, R


# ==============================================================================
# 3. 5.0L TWIN-TURBO FLAT-PLANE V8 ACOUSTICS & LST MECHANICAL SFX
# ==============================================================================

def build_jesko_telemetry():
    """
    Exact 12-scene RPM, load, and boost (bar) trajectories matching specs.md:
      - S01 (0-5s): G1->G3 hero reveal, 3,200 -> 6,800 RPM
      - S02 (5-10s): Zero-flywheel free-rev snap at t=6.50s (1,200 -> 8,500 RPM in 0.213s)
      - S03 (10-15s): DCT bottleneck 7->6->5->4 sequential 380ms power cuts (11.2-14.2s)
      - S04-S08 (15-40s): Cutaway mechanical bench spin & 22.4-bar hydraulic inspection
      - S09 (40-45s): UPOD 7th-gear cruise, 2,400 -> 3,570 RPM
      - S10 (45-50s): Direct 7th->4th 20ms UPOD jump at t=46.80s (3,570 -> 7,450 RPM, 238->496.7 Hz)
      - S11 (50-55s): 4th-gear twin-turbo E85 surge, 7,450 -> 8,500 RPM @ 1.80->2.20 bar
      - S12 (55-60s): Hero runway finale pull-out, 8,500 -> 3,400 RPM
    """
    rpm = np.full(N, 2400.0, dtype=np.float64)
    load = np.full(N, 0.25, dtype=np.float64)
    boost = np.zeros(N, dtype=np.float64)

    def set_seg(t0: float, t1: float, r0: float, r1: float, l0: float, l1: float, b0: float, b1: float) -> None:
        i0, i1 = int(round(t0 * SR)), int(round(t1 * SR))
        if i1 <= i0:
            return
        rpm[i0:i1] = np.linspace(r0, r1, i1 - i0)
        load[i0:i1] = np.linspace(l0, l1, i1 - i0)
        boost[i0:i1] = np.linspace(b0, b1, i1 - i0)

    # S01 (0.0-5.0s): Jesko Attack Hero Track Reveal (G1 -> G3, 3,200 -> 6,800 RPM)
    set_seg(0.0, 1.8, 3200, 5600, 0.62, 0.85, 0.45, 1.35)
    set_seg(1.8, 1.825, 5600, 4320, 0.72, 0.88, 1.15, 1.35)  # 1->2 fast shift
    set_seg(1.825, 3.4, 4320, 6600, 0.88, 0.94, 1.35, 1.65)
    set_seg(3.4, 3.425, 6600, 5200, 0.75, 0.90, 1.45, 1.60)   # 2->3 fast shift
    set_seg(3.425, 5.0, 5200, 6800, 0.90, 0.78, 1.60, 1.70)

    # S02 (5.0-10.0s): Zero-Flywheel Snap (1,200 -> 8,500 RPM in 0.213s @ t=6.50s)
    set_seg(5.0, 5.35, 4200, 1200, 0.22, 0.16, 0.25, 0.0)
    set_seg(5.35, 6.50, 1200, 1200, 0.16, 0.18, 0.0, 0.0)
    set_seg(6.50, 6.713, 1200, 8500, 0.98, 1.00, 0.25, 1.65)  # >31,700 RPM/s bark
    set_seg(6.713, 7.65, 8500, 8350, 0.96, 0.88, 1.65, 1.50)
    set_seg(7.65, 10.0, 8350, 3600, 0.36, 0.20, 0.85, 0.05)

    # S03 (10.0-15.0s): Dual-Clutch Bottleneck (7->6->5->4 sequential 380ms torque gaps)
    set_seg(10.0, 11.20, 3600, 4200, 0.42, 0.48, 0.20, 0.35)
    set_seg(11.20, 11.58, 4200, 5100, 0.04, 0.04, 0.05, 0.05)  # 7->6 380ms cut
    set_seg(11.58, 12.40, 5100, 5400, 0.62, 0.65, 0.55, 0.65)
    set_seg(12.40, 12.78, 5400, 6350, 0.04, 0.04, 0.05, 0.05)  # 6->5 380ms cut
    set_seg(12.78, 13.55, 6350, 6500, 0.66, 0.68, 0.75, 0.80)
    set_seg(13.55, 13.93, 6500, 7450, 0.04, 0.04, 0.05, 0.05)  # 5->4 380ms cut
    set_seg(13.93, 15.0, 7450, 5200, 0.72, 0.28, 0.90, 0.20)

    # S04-S08 (15.0-40.0s): Cutaway Mechanical & Hydraulic Inspection
    set_seg(15.0, 20.0, 2800, 3100, 0.18, 0.20, 0.0, 0.0)
    set_seg(20.0, 25.0, 3100, 3600, 0.20, 0.24, 0.0, 0.0)
    set_seg(25.0, 30.0, 3600, 4300, 0.24, 0.28, 0.05, 0.15)
    set_seg(30.0, 35.0, 4300, 5000, 0.28, 0.32, 0.15, 0.25)
    set_seg(35.0, 40.0, 4200, 3400, 0.26, 0.22, 0.10, 0.05)

    # S09 (40.0-45.0s): UPOD Cruising State (7th Gear, 2,400 -> 3,570 RPM, C3+C4)
    set_seg(40.0, 45.0, 2400, 3570, 0.32, 0.42, 0.05, 0.30)

    # S10 (45.0-50.0s): Direct 7th->4th 20ms Light-Speed Jump at t=46.80s
    set_seg(45.0, 46.80, 3570, 3570, 0.44, 0.48, 0.30, 0.42)
    set_seg(46.80, 46.82, 3570, 7450, 0.95, 1.00, 0.70, 1.55)  # 20ms direct jump (238->496.7 Hz)
    set_seg(46.82, 50.0, 7450, 7850, 0.98, 1.00, 1.55, 1.85)

    # S11 (50.0-55.0s): Skipped 6th & 5th + Full E85 Twin-Turbo Surge (7,850 -> 8,500 RPM @ 1.80->2.20 bar)
    set_seg(50.0, 54.4, 7850, 8500, 1.00, 1.00, 1.85, 2.20)
    set_seg(54.4, 55.0, 8500, 8450, 0.96, 0.92, 2.20, 2.05)

    # S12 (55.0-60.0s): Koenigsegg Jesko Finale
    set_seg(55.0, 57.6, 8450, 6800, 0.86, 0.52, 1.95, 0.95)
    set_seg(57.6, 60.0, 6800, 3000, 0.42, 0.12, 0.75, 0.05)

    return rpm, load, boost


def synthesize_engine_and_sfx():
    rpm, load, boost = build_jesko_telemetry()
    rng = np.random.default_rng(1600)
    noise = rng.standard_normal(N)

    # 5.0L 180-deg Flat-Plane V8 Firing Frequency: f0 = (RPM / 60) * 4
    f0 = (rpm / 60.0) * 4.0
    ph = 2.0 * np.pi * np.cumsum(f0) / SR

    # Flat-plane V8 harmonic series (rich k=1..10 shriek + 0.5x cycle throb + 1.5x rasp)
    raw_v8 = (
        0.26 * np.sin(0.5 * ph) +
        1.00 * np.tanh(1.85 * np.sin(ph)) +
        0.58 * np.sin(1.5 * ph + 0.25) +
        0.72 * np.sin(2.0 * ph + 0.35) +
        0.48 * np.sin(3.0 * ph + 0.70) +
        0.34 * np.sin(4.0 * ph + 0.15) +
        0.22 * np.sin(5.0 * ph + 0.50) +
        0.16 * np.sin(6.0 * ph) +
        0.11 * np.sin(7.0 * ph + 0.40) +
        0.08 * np.sin(8.0 * ph) +
        0.05 * np.sin(9.0 * ph + 0.20) +
        0.04 * np.sin(10.0 * ph)
    )

    # Intake tumble air-rush & Inconel exhaust formant filtering
    intake_rush = bp2(noise, 780.0, q=1.15) * (0.10 + 0.22 * (rpm / 8500.0))
    formant_low = bp2(raw_v8, 215.0, q=1.25) * 0.88
    formant_mid = bp2(raw_v8, 1080.0, q=1.45) * (0.48 + 0.65 * (rpm / 8500.0))
    shriek_hi = bp2(raw_v8, 2650.0, q=1.3) * (0.20 + 0.50 * (rpm / 8500.0))
    body = lp2(raw_v8, 3400.0, q=0.8) * 0.38
    v8_sig = (formant_low + formant_mid + shriek_hi + body + intake_rush) * load * 0.42

    # Twin ceramic ball-bearing turbo compressor whistle (4.2-7.8 kHz tracking boost 0..2.2 bar)
    turbo_freq = 4200.0 + 3600.0 * np.clip(boost / 2.2, 0.0, 1.0)
    turbo_ph = 2.0 * np.pi * np.cumsum(turbo_freq) / SR
    turbo_aero = bp2(noise, 5800.0, q=2.8) * 0.32 + np.sin(turbo_ph) * 0.14
    turbo_sig = turbo_aero * np.clip(boost / 2.2, 0.0, 1.0) * (0.28 + 0.45 * load) * 0.36

    engine_sig = v8_sig + turbo_sig

    # --------------------------------------------------------------------------
    # MECHANICAL & HYDRAULIC SFX LAYER
    # --------------------------------------------------------------------------
    sfx = np.zeros(N, dtype=np.float64)

    # Continuous scene textures: valvetrain in S02, helical mesh whir in S06 & S08
    vt_mask = np.zeros(N, dtype=np.float64)
    vt_mask[int(5.0 * SR):int(10.0 * SR)] = np.hanning(int(5.0 * SR))
    sfx += hp2(noise * (0.5 + 0.5 * np.sin(3.0 * ph)), 5400.0) * 0.04 * vt_mask

    mesh_mask = np.zeros(N, dtype=np.float64)
    mesh_mask[int(25.0 * SR):int(30.0 * SR)] = np.hanning(int(5.0 * SR)) * 0.75
    mesh_mask[int(35.0 * SR):int(40.0 * SR)] = np.hanning(int(5.0 * SR)) * 1.00
    sfx += bp2(np.sin(6.5 * ph), 2750.0, q=3.8) * 0.075 * mesh_mask

    def add_clutch_snap(t_ev: float, scale: float = 1.0, heavy_boom: bool = True) -> None:
        seg = int(0.24 * SR)
        tc = np.arange(seg) / SR
        boom = np.zeros(seg, dtype=np.float64)
        if heavy_boom:
            bf = 44.0 + 64.0 * np.exp(-28.0 * tc)
            bph = 2.0 * np.pi * np.cumsum(bf) / SR
            boom = lp2(np.sin(bph) * np.exp(-13.5 * tc), 145.0) * 0.92
        burst = rng.standard_normal(seg) * np.exp(-34.0 * tc)
        bang = bp2(burst, 290.0, q=1.15) * 0.86
        crack = hp2(rng.standard_normal(seg) * np.exp(-70.0 * tc), 1950.0) * 0.62 + bp2(burst, 3400.0, q=1.6) * 0.50
        add_mono(sfx, np.tanh((boom + bang + crack) * 1.45) * 0.82 * scale, t_ev)

    def add_solenoid_click(t_ev: float, f_hi: float = 2900.0, amp: float = 0.48) -> None:
        seg = int(0.048 * SR)
        tc = np.arange(seg) / SR
        ck = (
            np.sin(2.0 * np.pi * f_hi * tc) * np.exp(-160.0 * tc) * 0.55 +
            bp2(rng.standard_normal(seg) * np.exp(-130.0 * tc), f_hi * 1.25, q=3.2) * 0.48
        )
        add_mono(sfx, ck * amp, t_ev)

    def add_response_hiss(t_ev: float, dur: float = 0.34, amp: float = 0.24) -> None:
        seg = int(dur * SR)
        tc = np.arange(seg) / SR
        env = (1.0 - np.exp(-95.0 * tc)) * np.exp(-9.5 * tc)
        hiss = bp2(rng.standard_normal(seg), 4400.0, q=1.2) * 0.65 + hp2(rng.standard_normal(seg), 6500.0) * 0.45
        add_mono(sfx, hiss * env * amp, t_ev)

    def add_oil_whoosh(t_ev: float, dur: float = 0.75, fc: float = 1150.0, amp: float = 0.18) -> None:
        seg = int(dur * SR)
        tw = np.linspace(0.0, 1.0, seg)
        env = np.sin(np.pi * tw) ** 1.4
        add_mono(sfx, bp2(rng.standard_normal(seg), fc, q=1.9) * env * amp, t_ev)

    # S01: Fast track upshifts 1->2, 2->3
    add_clutch_snap(1.80, scale=0.68)
    add_clutch_snap(3.40, scale=0.72)

    # S02: t=6.50s zero-flywheel redline bark + 20-bar Response System hiss + overrun crackle
    add_response_hiss(6.48, dur=0.28, amp=0.22)
    add_solenoid_click(6.50, f_hi=2500.0, amp=0.45)
    for dt in (1.35, 1.52, 1.72, 1.95):
        add_solenoid_click(6.50 + dt, f_hi=1500.0, amp=0.38)

    # S03 (11.2-14.2s): Simulated DCT sequential 7->6->5->4 clunks during power-cut gaps
    for t_dct in (11.20, 12.40, 13.55):
        seg = int(0.18 * SR)
        tm = np.arange(seg) / SR
        clunk = np.sin(2.0 * np.pi * 88.0 * tm) * np.exp(-24.0 * tm) * 0.56 + bp2(rng.standard_normal(seg) * np.exp(-35.0 * tm), 420.0, q=2.2) * 0.42
        add_mono(sfx, clunk, t_dct)
        add_solenoid_click(t_dct + 0.34, f_hi=2100.0, amp=0.42)

    # S04 (15.5-18.5s): Flywheel & synchro delete peel whoosh
    add_oil_whoosh(15.8, dur=1.40, fc=920.0, amp=0.14)

    # S05 (20.8-24.2s): 3-Shaft parallel cluster lock ticks
    add_oil_whoosh(20.6, dur=1.60, fc=1080.0, amp=0.14)
    for k, tc_s in enumerate((21.4, 22.6, 23.8)):
        add_solenoid_click(tc_s, f_hi=2600.0 + k * 240.0, amp=0.44)

    # S06 (26.0-29.2s): 3x3 Stage A/B matrix pairing ticks
    for k, tm_s in enumerate((26.2, 27.3, 28.4)):
        add_solenoid_click(tm_s, f_hi=3050.0 + k * 210.0, amp=0.40)

    # S07 (31.0-34.5s): 7 Wet Clutches @ 22.4 bar solenoid clicks + oil-shear whoosh
    add_oil_whoosh(31.2, dur=1.80, fc=1320.0, amp=0.18)
    for k in range(7):
        add_solenoid_click(31.05 + k * 0.48, f_hi=2550.0 + k * 140.0, amp=0.50)

    # S09 (41.2-44.2s): UPOD predictive sensor pings
    for tp in (41.5, 42.7, 43.9):
        seg = int(0.18 * SR)
        tt = np.arange(seg) / SR
        ping = np.sin(2.0 * np.pi * 1380.0 * tt) * np.exp(-16.0 * tt) * 0.14
        add_mono(sfx, ping, tp)

    # S10 (t=46.80s): Explosive 7th -> 4th 20ms UPOD direct jump + 20-bar anti-lag + zero-gap rev-match crack
    add_solenoid_click(46.78, f_hi=3600.0, amp=0.58)
    add_response_hiss(46.79, dur=0.42, amp=0.30)
    add_clutch_snap(46.80, scale=1.22, heavy_boom=True)

    # S11 (50.5-54.5s): Full E85 twin-turbo surge + wastegate flutter / boost crackle
    add_response_hiss(50.4, dur=0.35, amp=0.22)

    # S12 (56.2s, 57.6s): Finale exhaust afterburner flame pops
    add_clutch_snap(56.2, scale=0.88)
    add_clutch_snap(57.6, scale=0.78)

    return engine_sig, sfx


# ==============================================================================
# 4. MASTER MIX & FFMPEG LOUDNORM (-14 LUFS / -1.0 dBTP / LRA 9)
# ==============================================================================

def main():
    print("[1/4] Generating Kokoro-82M (am_michael @ 0.98x) 12-scene VO...")
    vo, duck_music, duck_eng = generate_vo_track()

    print("[2/4] Synthesizing 134 BPM Dark Swedish Hypercar Synthwave...")
    music_L, music_R = synthesize_synthwave()

    print("[3/4] Synthesizing 5.0L Twin-Turbo Flat-Plane V8 & LST Mechanical SFX...")
    engine_sig, sfx = synthesize_engine_and_sfx()

    # Music bed ducked -4.5 dB under VO; engine ducked -4.5 dB under VO; mechanical snaps stay crisp
    eng_ducked = engine_sig * 0.88 * duck_eng
    sfx_mix = sfx * 0.88 * (0.78 + 0.22 * duck_eng)

    mix_L = music_L * 0.56 * duck_music + eng_ducked + sfx_mix + vo * 1.48
    mix_R = music_R * 0.56 * duck_music + eng_ducked + sfx_mix + vo * 1.48

    # Soft master bus saturation
    mix_L = np.tanh(mix_L * 0.84) / 0.84
    mix_R = np.tanh(mix_R * 0.84) / 0.84

    stereo = np.stack([mix_L, mix_R], axis=1)
    pcm16 = (np.clip(stereo, -0.99, 0.99) * 32767.0).astype(np.int16)

    CACHE_DIR.mkdir(parents=True, exist_ok=True)
    with wave.open(str(PREMASTER_WAV), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm16.tobytes())

    print("[4/4] Mastering via ffmpeg loudnorm (I=-14:TP=-1.0:LRA=9) -> 192kbps AAC...")
    cmd = [
        "ffmpeg", "-y", "-i", str(PREMASTER_WAV),
        "-af", "loudnorm=I=-14:TP=-1.0:LRA=9",
        "-t", f"{DUR:.1f}",
        "-c:a", "aac", "-b:a", "192k", "-ar", str(SR), "-ac", "2",
        str(OUT_M4A),
    ]
    subprocess.run(cmd, check=True)
    print(f"Mastered Audio Ready: {OUT_M4A}")


if __name__ == "__main__":
    main()
