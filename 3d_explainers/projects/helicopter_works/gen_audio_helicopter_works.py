#!/usr/bin/env python3
"""
Bell 407GXi / Rolls-Royce M250-C47 Helicopter — 60.0s Full Sound Design & Bass Synthwave
- Kokoro-82M (af_heart @ 0.97x, NO edge-tts, NO harsh tanh on VO, NO internal breath chopping)
- Pure NumPy causal FFT DSP (lp2, hp2, bp2 — ZERO scipy)
- 96 BPM Driving Dark Bass Synthwave (Dm -> Bb -> C -> Am) ducked -4.5 dB under VO
- Physically-modeled Helicopter Acoustics synced to exact 12-scene RPM & Slow-Mo 1/100 schedule:
  * Main Rotor Blade-Slap: f_blade = (N_r / 60) * 4 = 27.53 Hz (413 RPM), 0.275 Hz in Slow-Mo 1/100
  * Tail Rotor Anti-Torque Buzz: f_tail = (N_tr / 60) * 2 = 79.83 Hz (2,395 RPM), panned aft/left
  * Turboshaft M250-C47: N1 850 Hz (51,000 RPM) + 8.5 kHz compressor whine + N2 536.4 Hz + 120-400 Hz combustor roar
  * MGB Spiral-Bevel & Planetary Gearbox: 2,000 Hz gear-tooth mesh (-18 dB) + hydraulic servo & pitch-link clicks
- Mastered via ffmpeg loudnorm=I=-14:TP=-1.0:LRA=9 -> 192kbps stereo AAC (60.0s)
"""

import os
import subprocess
import wave
from pathlib import Path
import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

OUT_DIR = Path("/home/alvee/Desktop/3d_explainers/projects/helicopter_works")
OUT_M4A = OUT_DIR / "helicopter_works_full_audio.m4a"
VO_DIR = Path("/tmp/helicopter_works_vo_v1")
MODEL_PATH = "/home/alvee/.local/share/kokoro_models/kokoro-v1.0.onnx"
VOICES_PATH = "/home/alvee/.local/share/kokoro_models/voices-v1.0.bin"

SR = 48000
DUR = 60.0
N = int(SR * DUR)

BPM = 128.0
BEAT = 60.0 / BPM          # 0.46875 s
BAR = 4.0 * BEAT           # 1.87500 s  (32 bars = 60.000 s exact)

def bt(bar: int, beat: int) -> float:
    return round(((bar - 1) * BAR) + ((beat - 1) * BEAT), 4)

# Mirrored from helicopter_works_score.js (single source of truth)
SCORE_DATA = [
    {"bar": 1,  "beat": 1, "t": bt(1, 1),  "scene": 1,  "sfx": "whoosh_cinematic"},
    {"bar": 1,  "beat": 3, "t": bt(1, 3),  "scene": 1,  "sfx": "bass_boom"},
    {"bar": 3,  "beat": 1, "t": bt(3, 1),  "scene": 2,  "sfx": "whoosh_snap"},
    {"bar": 5,  "beat": 1, "t": bt(5, 1),  "scene": 3,  "sfx": "bass_boom"},
    {"bar": 8,  "beat": 1, "t": bt(8, 1),  "scene": 4,  "sfx": "mechanical_clunk"},
    {"bar": 10, "beat": 1, "t": bt(10, 1), "scene": 5,  "sfx": "whoosh_snap"},
    {"bar": 13, "beat": 1, "t": bt(13, 1), "scene": 6,  "sfx": "bass_boom"},
    {"bar": 16, "beat": 1, "t": bt(16, 1), "scene": 7,  "sfx": "whoosh_cinematic"},
    {"bar": 18, "beat": 1, "t": bt(18, 1), "scene": 8,  "sfx": "bass_boom"},
    {"bar": 20, "beat": 1, "t": bt(20, 1), "scene": 9,  "sfx": "whoosh_snap"},
    {"bar": 23, "beat": 1, "t": bt(23, 1), "scene": 10, "sfx": "bass_boom"},
    {"bar": 26, "beat": 1, "t": bt(26, 1), "scene": 11, "sfx": "mechanical_clunk"},
    {"bar": 29, "beat": 1, "t": bt(29, 1), "scene": 12, "sfx": "whoosh_cinematic"},
    {"bar": 31, "beat": 1, "t": bt(31, 1), "scene": 13, "sfx": "bass_boom"},
    {"bar": 32, "beat": 1, "t": bt(32, 1), "scene": 13, "sfx": "finale_resolve"},
]

# (start_time_s, max_end_time_s, text) — Beat-Locked to 13 Scenes
SCENES_VO = [
    (0.18,   3.68, "Two tons of metal, hovering with zero wings."),
    (3.90,   7.42, "Four blades throw two tons of air straight down."),
    (7.68,  13.02, "Each cambered blade carves low pressure above and high pressure below."),
    (13.28, 16.78, "The secret? Two stacked rings called the swashplate."),
    (17.05, 22.38, "Pull the collective lever up, and all four blades pitch together for vertical lift."),
    (22.68, 28.02, "Tilt the cyclic joystick, and blades feather ninety degrees ahead of precession."),
    (28.28, 31.78, "That tilts the lift disc forward into high-speed flight."),
    (32.02, 35.52, "Newton fights back—ten thousand Newton-meters spin the cabin."),
    (35.80, 41.12, "Push the anti-torque pedals, and the tail rotor locks the nose dead straight."),
    (41.42, 46.75, "Behind the mast, a turboshaft compresses air nine-to-one at fifty-one thousand RPM."),
    (47.05, 52.38, "A bevel and planetary gearbox step that down fifteen-to-one into rotor torque."),
    (52.68, 56.12, "Lever, joystick, pedals, turbine—all locked in sync."),
    (56.40, 58.65, "Complete balanced flight, locked in control."),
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
    n_fft = 1 << int(np.ceil(np.log2(nx + nir - 1)))
    X = np.fft.rfft(x.astype(np.float64), n=n_fft)
    H = np.fft.rfft(ir, n=n_fft)
    return np.fft.irfft(X * H, n=n_fft)[:nx]


def lp2(x: np.ndarray, fc: float, q: float = 0.70710678) -> np.ndarray:
    w0 = 2.0 * np.pi * np.clip(fc, 15.0, SR * 0.45) / SR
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
    w0 = 2.0 * np.pi * np.clip(fc, 15.0, SR * 0.45) / SR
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
    w0 = 2.0 * np.pi * np.clip(fc, 20.0, SR * 0.45) / SR
    alpha = np.sin(w0) / (2.0 * q)
    cw = np.cos(w0)
    a0 = 1.0 + alpha
    b0 = alpha / a0
    b1 = 0.0
    b2 = -alpha / a0
    a1 = (-2.0 * cw) / a0
    a2 = (1.0 - alpha) / a0
    return _fft_convolve_causal(x, _biquad_ir(b0, b1, b2, a1, a2))


def band_saw(phase: np.ndarray, harmonics: int = 12) -> np.ndarray:
    """Band-limited analog sawtooth via additive harmonics (zero aliasing)."""
    out = np.zeros_like(phase)
    for k in range(1, harmonics + 1):
        out += ((-1.0) ** (k + 1)) * np.sin(k * phase) / k
    return out * (2.0 / np.pi)


def resample_linear(x: np.ndarray, src_sr: int, dst_sr: int) -> np.ndarray:
    if src_sr == dst_sr:
        return x.astype(np.float64)
    n_out = int(round(len(x) * dst_sr / src_sr))
    t_in = np.linspace(0.0, 1.0, len(x), endpoint=False)
    t_out = np.linspace(0.0, 1.0, n_out, endpoint=False)
    return np.interp(t_out, t_in, x).astype(np.float64)


# ==============================================================================
# 1. KOKORO-82M VOICEOVER (af_heart @ 0.97x, clean breaths, zero tanh)
# ==============================================================================

def generate_vo_track():
    VO_DIR.mkdir(parents=True, exist_ok=True)
    kokoro = Kokoro(MODEL_PATH, VOICES_PATH)

    vo_buf = np.zeros(N, dtype=np.float64)
    duck_music = np.ones(N, dtype=np.float64)
    duck_eng = np.ones(N, dtype=np.float64)

    for idx, (start_t, max_end_t, text) in enumerate(SCENES_VO):
        wav_path = VO_DIR / f"heart_{idx+1:02d}.wav"
        if not wav_path.exists() or wav_path.stat().st_size < 1000:
            samples, k_sr = kokoro.create(text, voice="af_heart", speed=0.97, lang="en-us")
            sf.write(str(wav_path), samples, k_sr)

        samples, k_sr = sf.read(str(wav_path), dtype="float64")
        if samples.ndim > 1:
            samples = samples.mean(axis=1)
        vo_pcm = resample_linear(samples, k_sr, SR)

        # Gentle boundary-only fit if line exceeds scene window (NEVER > 1.05x atempo, NEVER chop internal breaths)
        max_dur = max_end_t - start_t
        max_len = int(max_dur * SR)
        if len(vo_pcm) > max_len:
            ratio = min(1.05, len(vo_pcm) / max_len + 0.005)
            fit_wav = VO_DIR / f"heart_{idx+1:02d}_fit.wav"
            subprocess.run(
                ["ffmpeg", "-y", "-i", str(wav_path), "-filter:a", f"atempo={ratio:.3f}", "-ar", str(SR), str(fit_wav)],
                stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True,
            )
            vo_pcm, _ = sf.read(str(fit_wav), dtype="float64")
            if vo_pcm.ndim > 1:
                vo_pcm = vo_pcm.mean(axis=1)

        # Normalize peak cleanly without distortion
        pk = np.max(np.abs(vo_pcm)) + 1e-9
        vo_pcm = vo_pcm * (0.85 / pk)

        # Smooth outer edge fades only (preserve all internal breaths)
        fade_n = min(int(0.012 * SR), len(vo_pcm) // 8)
        if fade_n > 0:
            vo_pcm[:fade_n] *= np.linspace(0.0, 1.0, fade_n)
            vo_pcm[-fade_n:] *= np.linspace(1.0, 0.0, fade_n)

        s_idx = int(round(start_t * SR))
        e_idx = min(N, s_idx + len(vo_pcm))
        seg_len = e_idx - s_idx
        if seg_len > 0:
            vo_buf[s_idx:e_idx] += vo_pcm[:seg_len]
            dur_s = seg_len / SR
            print(f"  VO {idx+1:02d}: {dur_s:.2f}s @ {start_t:.2f}s -> {start_t + dur_s:.2f}s (limit {max_end_t:.2f}s)")

            pad_pre = int(0.11 * SR)
            pad_post = int(0.16 * SR)
            d0 = max(0, s_idx - pad_pre)
            d1 = min(N, e_idx + pad_post)
            fade_in = min(pad_pre, s_idx - d0)
            fade_out = min(pad_post, d1 - e_idx)

            # Duck music -4.5 dB (0.5957) and engine -4.0 dB (0.6310) under VO
            for env_arr, target_db in ((duck_music, -4.5), (duck_eng, -4.0)):
                target = 10.0 ** (target_db / 20.0)
                local_env = np.full(d1 - d0, target, dtype=np.float64)
                if fade_in > 0:
                    local_env[:fade_in] = np.linspace(1.0, target, fade_in)
                if fade_out > 0:
                    local_env[-fade_out:] = np.linspace(target, 1.0, fade_out)
                env_arr[d0:d1] = np.minimum(env_arr[d0:d1], local_env)

    duck_music = np.clip(lp2(duck_music, 12.0), 10.0 ** (-4.5 / 20.0), 1.0)
    duck_eng = np.clip(lp2(duck_eng, 12.0), 10.0 ** (-4.0 / 20.0), 1.0)

    # Clean studio condenser vocal EQ: 85 Hz sub-rumble cut + gentle 3.0 kHz presence boost (ZERO tanh!)
    vo_buf = hp2(vo_buf, 85.0, q=0.7071)
    vo_buf = vo_buf + bp2(vo_buf, 3000.0, q=1.1) * 0.24
    return vo_buf, duck_music, duck_eng


# ==============================================================================
# 2. 96 BPM DRIVING DARK BASS SYNTHWAVE (Dm -> Bb -> C -> Am)
# ==============================================================================

def synthesize_synthwave():
    t = np.arange(N, dtype=np.float64) / SR
    beat_idx = np.floor(t / BEAT).astype(np.int64)
    beat_phase = (t % BEAT) / BEAT
    step16 = BEAT / 4.0
    step_idx = np.floor(t / step16).astype(np.int64)
    step_phase = (t % step16) / step16

    # Dm -> Bb -> C -> Am
    chords = [
        (73.416, [146.832, 174.614, 220.000, 293.665]),  # Dm
        (58.270, [116.541, 146.832, 174.614, 233.082]),  # Bb
        (65.406, [130.813, 164.814, 195.998, 261.626]),  # C
        (55.000, [110.000, 130.813, 164.814, 220.000]),  # Am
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
            pL += 0.16 * band_saw(2.0 * np.pi * (nf * 0.996) * tb, 7)
            pL += 0.16 * band_saw(2.0 * np.pi * (nf * 1.003) * tb, 7)
            pR += 0.16 * band_saw(2.0 * np.pi * (nf * 1.005) * tb, 7)
            pR += 0.16 * band_saw(2.0 * np.pi * (nf * 0.995) * tb, 7)
        pad_L[i0:i1] = pL
        pad_R[i0:i1] = pR

    # 1) Rolling 16th-note Analog Reese / Juno Sub-Bass (LOUD & PUNCHY)
    kick_sc = 1.0 - 0.78 * np.exp(-10.0 * beat_phase)
    b_ph1 = 2.0 * np.pi * np.cumsum(bass_freq) / SR
    b_ph2 = 2.0 * np.pi * np.cumsum(bass_freq * 1.0055) / SR
    b_ph3 = 2.0 * np.pi * np.cumsum(bass_freq * 0.9945) / SR

    sub_sine = np.sin(b_ph1) * 0.85
    juno_saw = (band_saw(b_ph1, 10) + band_saw(b_ph2, 10) + band_saw(b_ph3, 10)) / 3.0
    roll_env = 0.34 + 0.66 * np.exp(-4.2 * step_phase) * (1.0 - np.exp(-140.0 * step_phase))
    bass_grit = lp2(hp2(np.tanh(juno_saw * 2.1) * roll_env, 110.0), 540.0, q=1.2)
    bass_mono = (lp2(sub_sine * roll_env, 110.0) + bass_grit * 0.56) * kick_sc * 0.78

    # 2) Punchy 128 BPM Synthwave Kick
    kt = t % BEAT
    kick_body = np.sin(2.0 * np.pi * (48.0 * kt + (148.0 / 42.0) * (1.0 - np.exp(-42.0 * kt))))
    kick_click = np.sin(2.0 * np.pi * 2100.0 * kt) * np.exp(-280.0 * kt) * 0.32
    kick_env = np.exp(-8.2 * kt) * (1.0 - np.exp(-500.0 * kt))
    kick = lp2(kick_body * kick_env, 260.0) * 0.95 + kick_click

    # 3) Gated 80s Snare (beats 2 & 4)
    rng = np.random.default_rng(407128)
    noise = rng.standard_normal(N)
    is_snare = (beat_idx % 2) == 1
    st = t % BEAT
    snare_gate = np.where(is_snare & (st < 0.22), np.exp(-9.0 * st) * (1.0 - np.exp(-340.0 * st)), 0.0)
    snare_tone = np.where(is_snare, np.sin(2.0 * np.pi * 192.0 * st) * np.exp(-21.0 * st), 0.0)
    snare_sec = np.ones(N, dtype=np.float64)
    snare_sec[:int(7.5 * SR)] = 0.0
    snare_sec[int(7.5 * SR):int(13.125 * SR)] = 0.45
    snare_sec[int(58.125 * SR):] = 0.0
    snare_body = (bp2(noise * snare_gate, 1750.0, q=1.0) * 0.45 + hp2(noise * snare_gate, 3800.0) * 0.25 + snare_tone * 0.36) * snare_sec
    snare_tail = lp2(bp2(noise * np.where(is_snare, np.exp(-10.5 * st) * (1.0 - np.exp(-130.0 * st)), 0.0) * 0.20, 1600.0, q=0.8), 3600.0)

    # 4) Crisp 16th-note Hi-Hats
    ht = t % step16
    hat_acc = np.where((step_idx % 4) == 2, 1.0, np.where((step_idx % 2) == 1, 0.55, 0.28))
    hats = hp2(noise * np.exp(-46.0 * ht) * hat_acc, 7800.0) * 0.18

    # 5) Juno-106 16th-Note Synthwave Arpeggiator
    arp_chords = [
        [293.665, 349.228, 440.000, 587.330],
        [233.082, 293.665, 349.228, 466.164],
        [261.626, 329.628, 391.995, 523.251],
        [220.000, 261.626, 329.628, 440.000],
    ]
    arp_freq = np.zeros(N, dtype=np.float64)
    for b in range(int(np.ceil(DUR / BAR))):
        i0 = int(b * BAR * SR)
        i1 = min(N, int((b + 1) * BAR * SR))
        if i0 >= N:
            break
        arp_freq[i0:i1] = np.take(arp_chords[b % 4], step_idx[i0:i1] % 4)

    arp_ph = 2.0 * np.pi * np.cumsum(arp_freq) / SR
    arp_env = np.exp(-10.5 * step_phase) * (1.0 - np.exp(-200.0 * step_phase))
    arp_raw = (band_saw(arp_ph, 9) + 0.65 * band_saw(arp_ph * 1.004, 9)) * arp_env
    # Evolve arp & drums across sections (NOT repetitive loop!)
    arp_env_sec = np.zeros(N, dtype=np.float64)
    arp_env_sec[int(13.125 * SR):int(22.5 * SR)] = 0.55
    arp_env_sec[int(22.5 * SR):int(41.25 * SR)] = 0.85
    arp_env_sec[int(41.25 * SR):int(56.25 * SR)] = 1.10
    arp_env_sec[int(56.25 * SR):] = np.linspace(0.9, 0.0, N - int(56.25 * SR))
    arp_pluck = lp2(hp2(arp_raw, 280.0), 3400.0, q=1.15) * 0.28 * arp_env_sec
    arp_d = int(0.75 * BEAT * SR)
    arp_L = arp_pluck + np.roll(arp_pluck, arp_d) * 0.38
    arp_R = arp_pluck * 0.88 + np.roll(arp_pluck, int(arp_d * 1.5)) * 0.38

    # 6) SCORE-Driven Brass Synth Stabs, Beat-Drop Booms & Risers
    stab_L = np.zeros(N, dtype=np.float64)
    stab_R = np.zeros(N, dtype=np.float64)
    for ev in SCORE_DATA:
        t_hit = ev["t"]
        sfx_kind = ev["sfx"]
        # Pre-cut riser
        if t_hit > 0.8 and ("whoosh" in sfx_kind or "bass_boom" in sfx_kind):
            r0 = max(0, int((t_hit - 0.75) * SR))
            r1 = int(t_hit * SR)
            if r1 > r0:
                tr = np.linspace(0.0, 1.0, r1 - r0)
                stab_L[r0:r1] += bp2(noise[r0:r1], 1400.0, q=1.4) * (tr ** 2.2) * 0.16
                stab_R[r0:r1] += bp2(noise[r0:r1], 1550.0, q=1.4) * (tr ** 2.2) * 0.16

        # On-beat sub-bass boom / finale resolve
        c0 = int(t_hit * SR)
        dur_hit = 1.65 if sfx_kind == "finale_resolve" else 0.65
        c1 = min(N, c0 + int(dur_hit * SR))
        if c1 > c0:
            tc = np.arange(c1 - c0) / SR
            boom = np.sin(2.0 * np.pi * (55.0 * tc + 1.8 * (1.0 - np.exp(-18.0 * tc)))) * np.exp(-4.5 * tc) * 0.55
            crash = hp2(noise[c0:c1], 4600.0) * np.exp(-4.2 * tc) * (0.24 if sfx_kind == "finale_resolve" else 0.14)
            # Brass chord stab on scene cuts & finale
            b_idx = int((ev["bar"] - 1) % 4)
            _, c_notes = chords[b_idx]
            brass = np.zeros(c1 - c0, dtype=np.float64)
            for nf in c_notes:
                brass += 0.14 * band_saw(2.0 * np.pi * nf * tc, 8)
            brass = lp2(brass, 2600.0) * np.exp((-1.8 if sfx_kind == "finale_resolve" else -5.0) * tc) * (1.0 - np.exp(-80.0 * tc))
            stab_L[c0:c1] += boom + crash + brass * 0.55
            stab_R[c0:c1] += boom + crash * 0.92 + brass * 0.55

    pad_L = lp2(hp2(pad_L, 260.0), 2300.0) * kick_sc * 0.22
    pad_R = lp2(hp2(pad_R, 260.0), 2300.0) * kick_sc * 0.22

    # Dynamic energy curve (big finale push at 52.5..60.0!)
    energy = np.ones(N, dtype=np.float64)
    energy[int(52.5 * SR):int(58.125 * SR)] *= 1.14
    energy[int(58.125 * SR):] *= np.linspace(1.22, 0.72, N - int(58.125 * SR))

    L = (kick + bass_mono + snare_body * 0.95 + snare_tail + hats + pad_L + arp_L + stab_L) * energy
    R = (kick + bass_mono + snare_body * 1.05 + snare_tail + hats + pad_R + arp_R + stab_R) * energy

    L = L - bp2(L, 230.0, q=1.2) * 0.26
    R = R - bp2(R, 230.0, q=1.2) * 0.26
    return L, R


# ==============================================================================
# 3. PHYSICALLY-MODELED HELICOPTER ACOUSTICS & MECHANICAL SFX (BELL 407 / M250)
# ==============================================================================

def build_kinematics():
    """Build per-sample RPM & mode curves synced to all 12 scenes."""
    nr_rpm = np.full(N, 413.0, dtype=np.float64)       # Main rotor RPM (413 = 100%)
    ntr_rpm = np.full(N, 2395.0, dtype=np.float64)     # Tail rotor RPM (2,395 = 100%)
    n1_rpm = np.full(N, 51000.0, dtype=np.float64)     # N1 Gas producer (51,000 = 100%)
    n2_rpm = np.full(N, 32183.0, dtype=np.float64)     # N2 Power turbine (32,183 = 100%)
    time_scale = np.full(N, 1.0, dtype=np.float64)     # 1.0 = REAL SPEED, 0.01 = SLOW-MO 1/100
    rotor_gain = np.full(N, 0.55, dtype=np.float64)
    tail_gain = np.full(N, 0.15, dtype=np.float64)
    turb_gain = np.full(N, 0.18, dtype=np.float64)

    def set_seg(t0, t1, nr0, nr1, ts, rg, tg, tug, tr0=2395.0, tr1=2395.0, n1_0=51000.0, n1_1=51000.0):
        i0, i1 = int(round(t0 * SR)), int(round(t1 * SR))
        nr_rpm[i0:i1] = np.linspace(nr0, nr1, i1 - i0)
        ntr_rpm[i0:i1] = np.linspace(tr0, tr1, i1 - i0)
        n1_rpm[i0:i1] = np.linspace(n1_0, n1_1, i1 - i0)
        n2_rpm[i0:i1] = np.linspace(n1_0 * (32183.0 / 51000.0), n1_1 * (32183.0 / 51000.0), i1 - i0)
        time_scale[i0:i1] = ts
        rotor_gain[i0:i1] = rg
        tail_gain[i0:i1] = tg
        turb_gain[i0:i1] = tug

    # S01 (0.000-3.750s): Spool up 0 -> 413 RPM, REAL SPEED
    set_seg(0.0, 3.75, 40.0, 413.0, 1.0, 0.72, 0.20, 0.35, tr0=230.0, tr1=2395.0, n1_0=18000.0, n1_1=51000.0)
    # S02 (3.750-7.500s): Hover Equilibrium, REAL SPEED
    set_seg(3.75, 7.50, 413.0, 413.0, 1.0, 0.88, 0.25, 0.26)
    # S03 (7.500-13.125s): Cambered Airfoil Lift
    set_seg(7.50, 13.125, 413.0, 413.0, 0.018, 0.68, 0.05, 0.10)
    # S04 (13.125-16.875s): Swashplate Architecture
    set_seg(13.125, 16.875, 413.0, 413.0, 0.018, 0.45, 0.04, 0.10)
    # S05 (16.875-22.500s): Collective Lever & Pitch
    set_seg(16.875, 22.50, 413.0, 413.0, 0.018, 0.65, 0.06, 0.14)
    # S06 (22.500-28.125s): Cyclic Joystick & 90 deg Phase Lag
    set_seg(22.50, 28.125, 413.0, 413.0, 0.018, 0.58, 0.05, 0.14)
    # S07 (28.125-31.875s): Forward Thrust Vector, REAL SPEED
    set_seg(28.125, 31.875, 413.0, 413.0, 1.0, 0.92, 0.30, 0.28)
    # S08 (31.875-35.625s): Newton's Torque Problem (tail rotor disabled)
    set_seg(31.875, 35.625, 413.0, 413.0, 0.018, 0.65, 0.0, 0.14, tr0=0.0, tr1=0.0)
    # S09 (35.625-41.250s): Tail Rotor & Pedal Control
    set_seg(35.625, 41.25, 413.0, 413.0, 0.018, 0.35, 0.85, 0.14)
    # S10 (41.250-46.875s): Turboshaft Brayton Cutaway (N1 51,000 RPM)
    set_seg(41.25, 46.875, 413.0, 413.0, 0.018, 0.22, 0.06, 0.90)
    # S11 (46.875-52.500s): 90 deg Bevel & Planetary Gearbox
    set_seg(46.875, 52.50, 413.0, 413.0, 0.018, 0.30, 0.08, 0.38)
    # S12 (52.500-56.250s): All Controls In Sync, REAL SPEED
    set_seg(52.50, 56.25, 413.0, 413.0, 1.0, 0.94, 0.34, 0.36)
    # S13 (56.250-60.000s): Flight System Locked Ending, REAL SPEED
    set_seg(56.25, 60.00, 413.0, 413.0, 1.0, 0.96, 0.34, 0.38)

    # Smooth transitions to avoid clicks at scene boundaries
    rotor_gain = lp2(rotor_gain, 18.0)
    tail_gain = lp2(tail_gain, 18.0)
    turb_gain = lp2(turb_gain, 18.0)
    return nr_rpm, ntr_rpm, n1_rpm, n2_rpm, time_scale, rotor_gain, tail_gain, turb_gain


def synthesize_helicopter_and_sfx():
    nr_rpm, ntr_rpm, n1_rpm, n2_rpm, time_scale, rotor_gain, tail_gain, turb_gain = build_kinematics()
    rng = np.random.default_rng(407)
    noise = rng.standard_normal(N)

    # 1) Main Rotor Blade-Slap Fundamental: f_blade = (Nr / 60) * 4 * time_scale
    # Real speed: 27.53 Hz; Slow-mo 1/100: 0.2753 Hz (1 deep thump every 3.63 s)
    f_blade = (nr_rpm / 60.0) * 4.0 * time_scale
    ph_blade = 2.0 * np.pi * np.cumsum(f_blade) / SR

    # Blade-pass pulse envelope (sharp aerodynamic slap at real speed, deep sub-thump in slow-mo)
    pulse_raw = np.maximum(0.0, np.cos(ph_blade)) ** 6.0
    slap_sub = lp2(
        0.75 * np.sin(ph_blade) + 0.45 * np.sin(2.0 * ph_blade + 0.4) + 0.25 * np.sin(3.0 * ph_blade),
        140.0,
    )
    # Filtered pink-noise downwash whoosh modulated at f_blade
    downwash_noise = lp2(bp2(noise, 180.0, q=0.7), 650.0) * (0.28 + 0.72 * pulse_raw)
    main_rotor_sig = (slap_sub * 0.65 + downwash_noise * 0.85) * rotor_gain

    # 2) Tail Rotor Anti-Torque Buzz: f_tail = (Ntr / 60) * 2 = 79.83 Hz + 159.7 Hz harmonic
    # Panned slightly left/aft in stereo
    f_tail_real = (ntr_rpm / 60.0) * 2.0
    # In slow-mo S09, blend audible 79.83 Hz harmonic texture with slow-mo blade-pass modulation
    ph_tail = 2.0 * np.pi * np.cumsum(f_tail_real) / SR
    ph_tail_slow = 2.0 * np.pi * np.cumsum(f_tail_real * time_scale) / SR
    tail_mod = np.where(time_scale < 0.5, 0.35 + 0.65 * (np.maximum(0.0, np.cos(ph_tail_slow)) ** 3.0), 1.0)
    tail_buzz = (
        0.55 * np.sin(ph_tail) +
        0.42 * np.sin(2.0 * ph_tail + 0.2) +
        0.22 * np.sin(3.0 * ph_tail) +
        bp2(noise, 240.0, q=1.2) * 0.35
    ) * tail_mod * tail_gain * 0.42

    # 3) Turboshaft M250-C47 Acoustic Signature:
    # N1 (51,000 RPM -> 850 Hz) + 8.5 kHz compressor whine + N2 (32,183 RPM -> 536.4 Hz) + combustor roar (120-400 Hz)
    f_n1 = n1_rpm / 60.0
    f_n2 = n2_rpm / 60.0
    ph_n1 = 2.0 * np.pi * np.cumsum(f_n1) / SR
    ph_n2 = 2.0 * np.pi * np.cumsum(f_n2) / SR
    ph_comp = 2.0 * np.pi * np.cumsum(f_n1 * 10.0) / SR  # 8.5 kHz compressor whine

    combustor_roar = bp2(noise, 240.0, q=0.9) * 0.85 + lp2(noise, 160.0) * 0.35
    turbine_whine = (
        0.24 * np.sin(ph_n1) +
        0.22 * np.sin(ph_n2) +
        0.09 * np.sin(ph_comp)
    )
    turboshaft_sig = (combustor_roar * 0.72 + turbine_whine * 0.55) * turb_gain * 0.55

    # Stereo engine bus (tail rotor panned slightly left/aft)
    eng_L = main_rotor_sig + turboshaft_sig + tail_buzz * 1.25
    eng_R = main_rotor_sig + turboshaft_sig + tail_buzz * 0.75

    # 4) Mechanical Foley & Gearbox SFX
    sfx_L = np.zeros(N, dtype=np.float64)
    sfx_R = np.zeros(N, dtype=np.float64)

    def add_servo_hiss(t_ev: float, dur: float = 0.65, amp: float = 0.22, pan: float = 0.5):
        i0 = int(t_ev * SR)
        seg = int(dur * SR)
        if i0 + seg >= N:
            return
        ts = np.linspace(0.0, 1.0, seg)
        env = np.sin(np.pi * ts) ** 1.4
        hiss = bp2(rng.standard_normal(seg), 1450.0, q=1.5) * env * amp
        sfx_L[i0:i0 + seg] += hiss * (1.2 - pan)
        sfx_R[i0:i0 + seg] += hiss * (0.2 + pan)

    def add_rod_click(t_ev: float, f_hi: float = 1800.0, amp: float = 0.38, pan: float = 0.5):
        i0 = int(t_ev * SR)
        seg = int(0.055 * SR)
        if i0 + seg >= N:
            return
        tc = np.arange(seg) / SR
        ck = (
            np.sin(2.0 * np.pi * f_hi * tc) * np.exp(-145.0 * tc) * 0.55 +
            bp2(rng.standard_normal(seg) * np.exp(-115.0 * tc), f_hi * 1.25, q=3.0) * 0.45
        ) * amp
        sfx_L[i0:i0 + seg] += ck * (1.2 - pan)
        sfx_R[i0:i0 + seg] += ck * (0.2 + pan)

    def add_cam_whoosh(t_ev: float, dur: float = 0.42, f_start: float = 240.0, f_end: float = 1600.0, amp: float = 0.28):
        i0 = max(0, int((t_ev - dur * 0.45) * SR))
        seg = int(dur * SR)
        if i0 + seg >= N:
            return
        u = np.linspace(0.0, 1.0, seg)
        env = np.sin(np.pi * u) ** 1.3
        # Sweeping resonant air whoosh for camera zoom/orbit
        fc = f_start + (f_end - f_start) * (u ** 1.4)
        ph = 2.0 * np.pi * np.cumsum(fc * 0.25) / SR
        w_sig = (bp2(rng.standard_normal(seg), (f_start + f_end) * 0.5, q=1.2) * 0.75 + np.sin(ph) * 0.25) * env * amp
        sfx_L[i0:i0 + seg] += w_sig
        sfx_R[i0:i0 + seg] += w_sig * 0.95

    # Camera Zoom-In / Zoom-Out / Split-Screen Whooshes on EVERY scene transition
    for ev in SCORE_DATA:
        if ev["t"] > 0.1 and ev["t"] < 58.0:
            is_zoom_in = ev["scene"] in (3, 4, 5, 6, 9, 10, 11)
            add_cam_whoosh(ev["t"], dur=0.44, f_start=260.0 if is_zoom_in else 1500.0, f_end=1750.0 if is_zoom_in else 280.0, amp=0.30)

    # Scene 3 (7.5-13.125s): Airfoil wind-tunnel airflow rush
    i3_0, i3_1 = int(7.6 * SR), int(12.9 * SR)
    t3 = np.linspace(0.0, 1.0, i3_1 - i3_0)
    air_rush = bp2(rng.standard_normal(i3_1 - i3_0), 750.0, q=1.0) * np.sin(np.pi * t3) * 0.22
    sfx_L[i3_0:i3_1] += air_rush
    sfx_R[i3_0:i3_1] += air_rush * 0.9

    # Scene 4 (13.125-16.875s): Swashplate hub & pitch-link clicks
    add_servo_hiss(13.20, dur=0.70, amp=0.25, pan=0.5)
    add_rod_click(13.30, f_hi=1850.0, amp=0.42, pan=0.5)
    add_rod_click(15.05, f_hi=2100.0, amp=0.35, pan=0.4)

    # Scene 5 (16.875-22.500s): Collective Lever Pull UP (hydraulic actuator whine + ratchet clicks)
    i5_0, i5_1 = int(17.5 * SR), int(21.6 * SR)
    t5 = np.arange(i5_1 - i5_0) / SR
    u5 = np.linspace(0.0, 1.0, i5_1 - i5_0)
    f_hyd = 380.0 + 520.0 * u5
    ph_hyd = 2.0 * np.pi * np.cumsum(f_hyd) / SR
    hyd_whine = (np.sin(ph_hyd) * 0.55 + np.sin(2.0 * ph_hyd) * 0.25) * np.sin(np.pi * u5) * 0.16
    sfx_L[i5_0:i5_1] += hyd_whine
    sfx_R[i5_0:i5_1] += hyd_whine * 0.85
    add_servo_hiss(17.55, dur=0.90, amp=0.28, pan=0.25)
    for tc_ratchet in (17.6, 18.4, 19.2, 20.0, 20.8, 21.5):
        add_rod_click(tc_ratchet, f_hi=1650.0, amp=0.36, pan=0.25)

    # Scene 6 (22.500-28.125s): Cyclic Joystick Tilt (gimbal servo swish + stick clicks)
    add_servo_hiss(22.65, dur=0.80, amp=0.26, pan=0.55)
    add_servo_hiss(24.80, dur=0.80, amp=0.24, pan=0.45)
    for tc_joy in (22.7, 23.8, 25.0, 26.2):
        add_rod_click(tc_joy, f_hi=2050.0, amp=0.38, pan=0.55)

    # Scene 8 (31.875-35.625s): Reaction torque yaw shudder (cabin creak)
    i8_0, i8_1 = int(32.1 * SR), int(35.4 * SR)
    t8 = np.linspace(0.0, 1.0, i8_1 - i8_0)
    yaw_shudder = bp2(rng.standard_normal(i8_1 - i8_0), 95.0, q=2.2) * np.sin(np.pi * t8) * 0.28
    sfx_L[i8_0:i8_1] += yaw_shudder
    sfx_R[i8_0:i8_1] += yaw_shudder * 0.85

    # Scene 9 (35.625-41.250s): Anti-Torque Pedal clunks
    for tp in (35.8, 37.2, 38.6, 40.0):
        add_rod_click(tp, f_hi=1250.0, amp=0.40, pan=0.3)

    # Scene 11 (46.875-52.500s): 90° Bevel & Planetary MGB gear mesh whirr + lock clicks
    i11_0, i11_1 = int(46.9 * SR), int(52.4 * SR)
    t11 = np.arange(i11_1 - i11_0) / SR
    env11 = np.hanning(i11_1 - i11_0)
    gear_mesh = (
        np.sin(2.0 * np.pi * 2000.4 * t11) * 0.65 +
        np.sin(2.0 * np.pi * 666.8 * t11) * 0.35
    ) * env11 * 0.16
    sfx_L[i11_0:i11_1] += gear_mesh
    sfx_R[i11_0:i11_1] += gear_mesh
    add_rod_click(47.0, f_hi=1800.0, amp=0.38, pan=0.5)
    add_rod_click(49.5, f_hi=2200.0, amp=0.36, pan=0.5)

    # Scene 13 (56.250-60.000s): System Locked crisp metallic lock chime
    add_rod_click(56.28, f_hi=2400.0, amp=0.45, pan=0.5)

    return eng_L, eng_R, sfx_L, sfx_R


def main():
    OUT_DIR.mkdir(parents=True, exist_ok=True)
    print("[1/4] Generating 12-scene VO via Kokoro-82M (af_heart @ 0.97x)...")
    vo, duck_music, duck_eng = generate_vo_track()

    print("[2/4] Synthesizing 96 BPM Driving Dark Bass Synthwave...")
    music_L, music_R = synthesize_synthwave()

    print("[3/4] Synthesizing Bell 407 Rotor/Turboshaft Acoustics & Mechanical SFX...")
    eng_L, eng_R, sfx_L, sfx_R = synthesize_helicopter_and_sfx()

    mix_L = music_L * 0.85 * duck_music + eng_L * 0.88 * duck_eng + sfx_L * 1.05 + vo * 1.48
    mix_R = music_R * 0.85 * duck_music + eng_R * 0.88 * duck_eng + sfx_R * 1.05 + vo * 1.48

    # Gentle master bus soft-ceiling only (no harsh clipping)
    peak = max(np.max(np.abs(mix_L)), np.max(np.abs(mix_R)), 1e-9)
    if peak > 0.95:
        mix_L *= 0.95 / peak
        mix_R *= 0.95 / peak

    stereo = np.stack([mix_L, mix_R], axis=1)
    pcm16 = (np.clip(stereo, -0.99, 0.99) * 32767.0).astype(np.int16)

    tmp_wav = VO_DIR / "helicopter_works_raw_mix.wav"
    with wave.open(str(tmp_wav), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm16.tobytes())

    print("[4/4] Mastering with ffmpeg loudnorm (I=-14:TP=-1.0:LRA=9) -> 192kbps AAC (60.0s)...")
    subprocess.run(
        [
            "ffmpeg", "-y", "-i", str(tmp_wav),
            "-af", "loudnorm=I=-14:TP=-1.0:LRA=9",
            "-t", "60.0",
            "-c:a", "aac", "-b:a", "192k", "-ar", str(SR), "-ac", "2",
            str(OUT_M4A),
        ],
        check=True,
    )
    print(f"Done: {OUT_M4A}")


if __name__ == "__main__":
    main()
