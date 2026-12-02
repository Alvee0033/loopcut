#!/usr/bin/env python3
"""
Bluetooth Speaker 30.0s Explainer — Kokoro-82M (af_heart) + Pure NumPy Causal FFT DSP
- Voiceover: Kokoro-82M af_heart @ 0.97x (zero scipy, zero edge-tts, zero tanh VO distortion)
- Music: 128 BPM F Minor Electro-Acoustic / FM-Glass Score (FM digital plucks, 58 Hz radiator sub,
  tight electro kick, rim-snap snare, 16th shaker/hats, warm additive pad), ducked -4.5 dB under VO
- SFX: add_cam_whoosh on every scene cut + frame-locked foley from bluetooth_speaker_score.js
- Mastering: ffmpeg loudnorm=I=-14:TP=-1.0:LRA=9 -> bluetooth_speaker_full_audio.m4a (30.000s)
"""

import os
import shutil
import subprocess
import wave
from pathlib import Path
import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

SR = 48000
DUR = 30.0
N = int(SR * DUR)

BPM = 128.0
BEAT = 60.0 / BPM          # 0.46875 s
BAR = 4.0 * BEAT           # 1.87500 s
STEP16 = BEAT / 4.0        # 0.1171875 s

PROJ_DIR = Path("/home/alvee/Desktop/video_studio/3d_explainers/projects/bluetooth_speaker")
OUT_WAV = Path("/tmp/bluetooth_speaker_premaster.wav")
OUT_M4A = PROJ_DIR / "bluetooth_speaker_full_audio.m4a"
VO_CACHE = Path("/tmp/bt_speaker_vo_heart_v1")

MODEL_PATH = os.path.expanduser("~/.local/share/kokoro_models/kokoro-v1.0.onnx")
VOICES_PATH = os.path.expanduser("~/.local/share/kokoro_models/voices-v1.0.bin")


def bt(bar: int, beat: float) -> float:
    return round(((bar - 1) * BAR) + ((beat - 1) * BEAT), 4)


# Exact 10-scene windows from bluetooth_speaker_score.js
SCENES = [
    (1,  bt(1, 1),  bt(3, 1)),   # 0.0000 - 3.7500 (3.750s)
    (2,  bt(3, 1),  bt(4, 3)),   # 3.7500 - 6.5625 (2.8125s)
    (3,  bt(4, 3),  bt(6, 1)),   # 6.5625 - 9.3750 (2.8125s)
    (4,  bt(6, 1),  bt(7, 3)),   # 9.3750 - 12.1875 (2.8125s)
    (5,  bt(7, 3),  bt(9, 1)),   # 12.1875 - 15.0000 (2.8125s)
    (6,  bt(9, 1),  bt(10, 3)),  # 15.0000 - 17.8125 (2.8125s)
    (7,  bt(10, 3), bt(12, 1)),  # 17.8125 - 20.6250 (2.8125s)
    (8,  bt(12, 1), bt(13, 3)),  # 20.6250 - 23.4375 (2.8125s)
    (9,  bt(13, 3), bt(15, 1)),  # 23.4375 - 26.2500 (2.8125s)
    (10, bt(15, 1), 30.0),       # 26.2500 - 30.0000 (3.750s)
]

# Concise, scientifically accurate VO lines sized so end_t <= next_start_t - 0.25s at 0.97x speed
VO_LINES = [
    (0.05,  "Do you know how Bluetooth speakers work? Radio becomes sound."),
    (3.82,  "Inside sit five tight acoustic modules."),
    (6.64,  "Its antenna catches hopping packets."),
    (9.45,  "Lithium cells boost eighteen volts."),
    (12.26, "Class-D amps switch ultra fast."),
    (15.08, "Current drives the neodymium coil."),
    (17.89, "Spider and surround guide the cone."),
    (20.70, "Air pressure drives a bass radiator."),
    (23.51, "Every stroke launches crisp sound waves."),
    (26.35, "From radio wave to resonant air, wireless sound locks in sync."),
]

# Shared SCORE_DATA events from bluetooth_speaker_score.js
SCORE_DATA = [
    {"bar": 1,  "beat": 1, "t": bt(1, 1),  "scene": 1,  "camera": "orbit_wide",     "sfx": "whoosh_cinematic"},
    {"bar": 1,  "beat": 3, "t": bt(1, 3),  "scene": 1,  "camera": None,             "sfx": "bass_boom"},
    {"bar": 3,  "beat": 1, "t": bt(3, 1),  "scene": 2,  "camera": "dismantle_open", "sfx": "mechanical_clunk"},
    {"bar": 4,  "beat": 3, "t": bt(4, 3),  "scene": 3,  "camera": "split_rf",       "sfx": "rf_chirp_pulse"},
    {"bar": 6,  "beat": 1, "t": bt(6, 1),  "scene": 4,  "camera": "orbit_bms",      "sfx": "power_surge_snap"},
    {"bar": 7,  "beat": 3, "t": bt(7, 3),  "scene": 5,  "camera": "split_pwm",      "sfx": "whoosh_snap"},
    {"bar": 9,  "beat": 1, "t": bt(9, 1),  "scene": 6,  "camera": "split_motor",    "sfx": "bass_boom"},
    {"bar": 10, "beat": 3, "t": bt(10, 3), "scene": 7,  "camera": "split_cone",     "sfx": "coil_excursion"},
    {"bar": 12, "beat": 1, "t": bt(12, 1), "scene": 8,  "camera": "split_radiator", "sfx": "sub_bass_drop"},
    {"bar": 13, "beat": 3, "t": bt(13, 3), "scene": 9,  "camera": "wave_sweep",     "sfx": "acoustic_whoosh"},
    {"bar": 15, "beat": 1, "t": bt(15, 1), "scene": 10, "camera": "reassemble_in",  "sfx": "mechanical_clunk"},
    {"bar": 16, "beat": 1, "t": bt(16, 1), "scene": 10, "camera": None,             "sfx": "bass_boom"},
    {"bar": 16, "beat": 4, "t": bt(16, 4), "scene": 10, "camera": None,             "sfx": "finale_resolve"},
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
    w0 = 2.0 * np.pi * float(np.clip(fc, 15.0, SR * 0.45)) / SR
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
    w0 = 2.0 * np.pi * float(np.clip(fc, 15.0, SR * 0.45)) / SR
    alpha = np.sin(w0) / (2.0 * q)
    cw = np.cos(w0)
    a0 = 1.0 + alpha
    b0 = ((1.0 + cw) * 0.5) / a0
    b1 = -(1.0 + cw) / a0
    b2 = b0
    a1 = (-2.0 * cw) / a0
    a2 = (1.0 - alpha) / a0
    return _fft_convolve_causal(x, _biquad_ir(b0, b1, b2, a1, a2))


def bp2(x: np.ndarray, fc: float, q: float = 2.0) -> np.ndarray:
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


def stereo_filter(buf: np.ndarray, fn, *args, **kwargs) -> np.ndarray:
    out = np.empty_like(buf)
    out[:, 0] = fn(buf[:, 0], *args, **kwargs)
    out[:, 1] = fn(buf[:, 1], *args, **kwargs)
    return out


def add_stereo(dst: np.ndarray, sig: np.ndarray, start_s: float, gain_l: float = 1.0, gain_r: float = None):
    if gain_r is None:
        gain_r = gain_l
    idx = int(round(start_s * SR))
    if idx >= N:
        return
    if idx < 0:
        sig = sig[-idx:]
        idx = 0
    end = min(N, idx + len(sig))
    length = end - idx
    if length <= 0:
        return
    seg = sig[:length]
    if seg.ndim == 1:
        dst[idx:end, 0] += seg * gain_l
        dst[idx:end, 1] += seg * gain_r
    else:
        dst[idx:end, 0] += seg[:, 0] * gain_l
        dst[idx:end, 1] += seg[:, 1] * gain_r


def resample_linear(x: np.ndarray, src_sr: int, dst_sr: int) -> np.ndarray:
    if src_sr == dst_sr:
        return x.astype(np.float64)
    n_out = int(round(len(x) * dst_sr / src_sr))
    t_in = np.linspace(0.0, 1.0, len(x), endpoint=False)
    t_out = np.linspace(0.0, 1.0, n_out, endpoint=False)
    return np.interp(t_out, t_in, x).astype(np.float64)


# ==============================================================================
# 1. KOKORO-82M VOICEOVER (af_heart @ 0.97x) + -4.5 dB DUCKING ENVELOPE
# ==============================================================================

def build_vo_track() -> tuple[np.ndarray, np.ndarray]:
    if VO_CACHE.exists():
        shutil.rmtree(VO_CACHE)
    VO_CACHE.mkdir(parents=True, exist_ok=True)

    print("Loading Kokoro-82M (af_heart @ 0.97x)...")
    kokoro = Kokoro(MODEL_PATH, VOICES_PATH)

    vo_bus = np.zeros((N, 2), dtype=np.float64)
    duck = np.ones(N, dtype=np.float64)
    duck_target = 10.0 ** (-4.5 / 20.0)  # -4.5 dB = 0.59566

    prev_end = -1.0
    for idx, (t_start, text) in enumerate(VO_LINES):
        scene_id, s_win, e_win = SCENES[idx]
        max_allowed = (SCENES[idx + 1][1] - 0.25) if idx + 1 < len(SCENES) else (DUR - 0.15)
        avail_dur = max_allowed - t_start

        samples, k_sr = kokoro.create(text, voice="af_heart", speed=0.97, lang="en-us")
        wav_path = VO_CACHE / f"vo_{idx+1:02d}.wav"
        sf.write(str(wav_path), samples, k_sr)

        if samples.ndim > 1:
            samples = samples.mean(axis=1)
        pcm = resample_linear(samples, k_sr, SR)

        # Trim leading/trailing silence cleanly
        nz = np.where(np.abs(pcm) > 0.004)[0]
        if len(nz) > 0:
            i0 = max(0, nz[0] - int(0.015 * SR))
            i1 = min(len(pcm), nz[-1] + int(0.04 * SR))
            pcm = pcm[i0:i1]

        dur_s = len(pcm) / SR
        if dur_s > avail_dur:
            ratio = min(1.06, dur_s / avail_dur + 0.005)
            fit_wav = VO_CACHE / f"vo_{idx+1:02d}_fit.wav"
            sf.write(str(wav_path), pcm, SR)
            subprocess.run(
                ["ffmpeg", "-y", "-i", str(wav_path), "-filter:a", f"atempo={ratio:.4f}", "-ar", str(SR), str(fit_wav)],
                stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True,
            )
            pcm, _ = sf.read(str(fit_wav), dtype="float64")
            dur_s = len(pcm) / SR

        end_t = t_start + dur_s
        if idx > 0:
            gap = t_start - prev_end
            assert gap >= 0.25, f"VO overlap/margin violation at scene {scene_id}: gap={gap:.3f}s"
        prev_end = end_t

        # Broadcast condenser EQ: 90 Hz rumble cut + gentle 3.0 kHz clarity (NO tanh distortion)
        pcm = hp2(pcm, 90.0, q=0.7071)
        pcm = pcm + 0.22 * bp2(pcm, 3000.0, q=1.15)
        pk = np.max(np.abs(pcm)) + 1e-9
        pcm = pcm * (0.86 / pk)

        fade_n = min(480, len(pcm) // 8)
        if fade_n > 0:
            pcm[:fade_n] *= np.linspace(0.0, 1.0, fade_n)
            pcm[-fade_n:] *= np.linspace(1.0, 0.0, fade_n)

        print(f"  VO {idx+1:02d} (Scene {scene_id:02d}): {t_start:6.3f}s -> {end_t:6.3f}s ({dur_s:.3f}s) | max={max_allowed:.3f}s")
        add_stereo(vo_bus, pcm * 1.18, t_start, 1.0, 1.0)

        d0 = max(0, int((t_start - 0.10) * SR))
        d1 = min(N, int((end_t + 0.14) * SR))
        duck[d0:d1] = np.minimum(duck[d0:d1], duck_target)

    duck = np.clip(lp2(duck, 10.0), duck_target, 1.0)
    return vo_bus, duck


# ==============================================================================
# 2. UNIQUE 128 BPM F MINOR ELECTRO-ACOUSTIC / FM-GLASS MUSIC SCORE
# ==============================================================================

def build_music_bed() -> np.ndarray:
    rng = np.random.default_rng(5240)
    t = np.arange(N, dtype=np.float64) / SR
    beat_idx = np.floor(t / BEAT).astype(np.int64)
    beat_phase = (t % BEAT) / BEAT
    step_idx = np.floor(t / STEP16).astype(np.int64)
    step_phase = (t % STEP16) / STEP16

    # F Minor progression: Fm7 -> DbMaj7 -> Eb6 -> Cm7 (F1 = 43.654 Hz)
    chords = [
        (43.654, [174.614, 207.652, 261.626, 311.127]),  # Fm7
        (69.296, [138.591, 174.614, 207.652, 261.626]),  # DbMaj7
        (77.782, [155.563, 195.998, 233.082, 261.626]),  # Eb6
        (65.406, [130.813, 155.563, 195.998, 233.082]),  # Cm7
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
        # Warm electric-glass additive pad (fundamental + soft 2nd + 3rd triangle shimmer)
        for j, nf in enumerate(notes):
            det = 0.997 if j % 2 == 0 else 1.003
            pL += 0.22 * np.sin(2.0 * np.pi * nf * det * tb) + 0.08 * np.sin(2.0 * np.pi * (nf * 2.0) * tb)
            pR += 0.22 * np.sin(2.0 * np.pi * nf * (2.0 - det) * tb) + 0.08 * np.sin(2.0 * np.pi * (nf * 2.002) * tb)
        pad_L[i0:i1] = pL
        pad_R[i0:i1] = pR

    lfo = 0.55 + 0.45 * np.sin(2.0 * np.pi * 0.25 * t)
    pad_L = lp2(hp2(pad_L, 180.0), 1400.0) * (0.14 * lfo)
    pad_R = lp2(hp2(pad_R, 180.0), 1400.0) * (0.14 * lfo)

    # 1) Passive-radiator inspired Sub-Bass (pure 43-78 Hz sine + 2nd harmonic warmth, sidechained)
    sc = 1.0 - 0.72 * np.exp(-9.0 * beat_phase)
    b_ph = 2.0 * np.pi * np.cumsum(bass_freq) / SR
    sub_env = 0.35 + 0.65 * np.exp(-3.8 * step_phase) * (1.0 - np.exp(-100.0 * step_phase))
    sub_bass = lp2((np.sin(b_ph) * 0.85 + np.sin(2.0 * b_ph) * 0.22) * sub_env, 145.0) * sc * 0.48

    # 2) Tight Electro-Acoustic Kick (138 Hz -> 43.65 Hz)
    kt = t % BEAT
    k_body = np.sin(2.0 * np.pi * (43.65 * kt + (95.0 / 38.0) * (1.0 - np.exp(-38.0 * kt))))
    k_click = np.sin(2.0 * np.pi * 2100.0 * kt) * np.exp(-280.0 * kt) * 0.18
    k_env = np.exp(-9.2 * kt) * (1.0 - np.exp(-420.0 * kt))
    kick = lp2(k_body * k_env, 240.0) * 0.62 + k_click

    # 3) Crisp Rimshot / Snap Snare on beats 2 & 4
    noise = rng.standard_normal(N)
    is_snare = (beat_idx % 2) == 1
    st = t % BEAT
    sn_env = np.where(is_snare & (st < 0.18), np.exp(-14.0 * st) * (1.0 - np.exp(-360.0 * st)), 0.0)
    sn_rim = np.where(is_snare, (np.sin(2.0 * np.pi * 215.0 * st) * 0.55 + np.sin(2.0 * np.pi * 435.0 * st) * 0.25) * np.exp(-28.0 * st), 0.0)
    snare = bp2(noise * sn_env, 2100.0, q=1.2) * 0.26 + hp2(noise * sn_env, 4600.0) * 0.14 + sn_rim * 0.24

    # 4) Syncopated 16th-note Shaker & Micro-Hat Groove
    ht = t % STEP16
    hat_acc = np.where((step_idx % 4) == 2, 0.95, np.where((step_idx % 2) == 1, 0.50, 0.22))
    hats = hp2(noise * np.exp(-52.0 * ht) * hat_acc, 7800.0) * 0.12

    # 5) FM Digital Glass Pluck Arp (2-operator FM, 2:1 ratio with decaying mod index)
    arp_bus = np.zeros((N, 2), dtype=np.float64)
    arp_pat = [0, 2, 1, 3, 2, 3, 1, 0]
    total_16ths = int(DUR / STEP16)
    n_arp = int(STEP16 * 0.88 * SR)
    ta = np.arange(n_arp, dtype=np.float64) / SR
    arp_env = np.exp(-16.0 * ta) * (1.0 - np.exp(-260.0 * ta))
    mod_idx = 1.8 * np.exp(-24.0 * ta)

    for s in range(total_16ths):
        ts = s * STEP16
        bar = int(ts / BAR)
        notes = chords[bar % 4][1]
        fc = notes[arp_pat[s % len(arp_pat)]] * 2.0
        fm = np.sin(2.0 * np.pi * fc * ta + mod_idx * np.sin(2.0 * np.pi * (fc * 2.0) * ta)) * arp_env
        pan = 0.5 + 0.28 * np.sin(s * 0.65)
        add_stereo(arp_bus, fm * 0.15, ts, gain_l=1.0 - pan, gain_r=pan)

    arp_bus = stereo_filter(arp_bus, hp2, 260.0)
    arp_bus = stereo_filter(arp_bus, lp2, 4200.0)

    bed = np.zeros((N, 2), dtype=np.float64)
    mono_rhythm = sub_bass + kick + snare + hats
    bed[:, 0] = mono_rhythm + pad_L + arp_bus[:, 0]
    bed[:, 1] = mono_rhythm + pad_R + arp_bus[:, 1]

    # Gentle 0.4s tail fade at 30.0s
    fade_end = int(0.35 * SR)
    bed[-fade_end:, 0] *= np.linspace(1.0, 0.0, fade_end)
    bed[-fade_end:, 1] *= np.linspace(1.0, 0.0, fade_end)
    return bed


# ==============================================================================
# 3. FRAME-LOCKED FOLEY SFX + CAMERA WHOOSHES ON EVERY CUT
# ==============================================================================

def build_sfx_layer() -> np.ndarray:
    rng = np.random.default_rng(12840)
    sfx = np.zeros((N, 2), dtype=np.float64)

    def add_cam_whoosh(t_s: float, dur: float = 0.30, fc0: float = 240.0, fc1: float = 2600.0, gain: float = 0.22, pan: float = 0.5):
        n = int(dur * SR)
        tt = np.linspace(0.0, 1.0, n)
        raw = rng.standard_normal(n)
        env = np.sin(np.pi * tt) ** 1.4
        # Dual-band swept whoosh (low body + airy top)
        low_w = bp2(raw, fc0 + (fc1 - fc0) * 0.35, q=1.1) * (1.0 - tt * 0.3)
        hi_w = bp2(raw, fc1, q=1.4) * tt
        sig = (low_w * 0.65 + hi_w * 0.55) * env
        add_stereo(sfx, sig, t_s, gain * (1.15 - pan), gain * (0.15 + pan))

    def bass_boom(t_s: float, f0: float = 58.0, gain: float = 0.36):
        n = int(0.38 * SR)
        tb = np.arange(n, dtype=np.float64) / SR
        f_sw = f0 + 75.0 * np.exp(-tb * 28.0)
        sig = np.sin(2.0 * np.pi * np.cumsum(f_sw / SR)) * np.exp(-tb * 8.5) * (1.0 - np.exp(-320.0 * tb))
        add_stereo(sfx, lp2(sig, 220.0), t_s, gain, gain)

    def mechanical_clunk(t_s: float, gain: float = 0.24):
        n = int(0.24 * SR)
        tt = np.arange(n, dtype=np.float64) / SR
        latch = (np.sin(2.0 * np.pi * 420.0 * tt) * 0.5 + np.sin(2.0 * np.pi * 1580.0 * tt) * 0.35) * np.exp(-tt * 28.0)
        slide = bp2(rng.standard_normal(n), 950.0, q=1.6) * np.exp(-tt * 18.0) * 0.45
        add_stereo(sfx, latch + slide, t_s, gain, gain * 0.92)

    def rf_chirp_pulse(t_s: float, gain: float = 0.18):
        for k, f_hz in enumerate([2400.0, 3200.0, 4100.0, 4800.0]):
            n = int(0.045 * SR)
            tt = np.arange(n, dtype=np.float64) / SR
            chirp = np.sin(2.0 * np.pi * f_hz * tt) * np.exp(-tt * 55.0) * (1.0 - np.exp(-400.0 * tt))
            pan = 0.3 + 0.15 * k
            add_stereo(sfx, chirp, t_s + k * 0.042, gain * (1.1 - pan), gain * (0.1 + pan))

    def power_surge_snap(t_s: float, gain: float = 0.20):
        n = int(0.22 * SR)
        tt = np.arange(n, dtype=np.float64) / SR
        f_sw = 120.0 + 840.0 * (tt / 0.22) ** 1.5
        whine = np.sin(2.0 * np.pi * np.cumsum(f_sw / SR)) * np.exp(-tt * 9.0) * (1.0 - np.exp(-150.0 * tt)) * 0.45
        snap = hp2(rng.standard_normal(n), 2800.0) * np.exp(-tt * 65.0) * 0.55
        add_stereo(sfx, whine + snap, t_s, gain, gain)

    def whoosh_snap(t_s: float, gain: float = 0.22):
        add_cam_whoosh(t_s, dur=0.20, fc0=800.0, fc1=4200.0, gain=gain * 0.8, pan=0.55)
        n = int(0.06 * SR)
        tt = np.arange(n, dtype=np.float64) / SR
        zip_sig = np.sin(2.0 * np.pi * 4200.0 * tt) * np.exp(-tt * 90.0) * 0.4
        add_stereo(sfx, zip_sig, t_s + 0.02, gain, gain)

    def coil_excursion(t_s: float, gain: float = 0.28):
        n = int(0.26 * SR)
        tt = np.arange(n, dtype=np.float64) / SR
        thrum = np.sin(2.0 * np.pi * 68.0 * tt) * np.sin(np.pi * tt / 0.26)
        buzz = bp2(np.sin(2.0 * np.pi * 136.0 * tt), 160.0, q=1.5) * 0.35 * np.exp(-tt * 10.0)
        add_stereo(sfx, thrum + buzz, t_s, gain, gain)

    def sub_bass_drop(t_s: float, gain: float = 0.36):
        n = int(0.40 * SR)
        tt = np.arange(n, dtype=np.float64) / SR
        f_sw = 58.0 - 14.35 * (tt / 0.40)
        sig = np.sin(2.0 * np.pi * np.cumsum(f_sw / SR)) * np.exp(-tt * 6.5) * (1.0 - np.exp(-240.0 * tt))
        add_stereo(sfx, lp2(sig, 180.0), t_s, gain, gain)

    def acoustic_whoosh(t_s: float, gain: float = 0.24):
        add_cam_whoosh(t_s, dur=0.36, fc0=300.0, fc1=5500.0, gain=gain, pan=0.5)

    def finale_resolve(t_s: float, gain: float = 0.24):
        n = int(0.90 * SR)
        tt = np.arange(n, dtype=np.float64) / SR
        env = np.exp(-tt * 3.8) * (1.0 - np.exp(-120.0 * tt))
        chime = (
            np.sin(2.0 * np.pi * 174.614 * tt) * 0.45
            + np.sin(2.0 * np.pi * 261.626 * tt) * 0.35
            + np.sin(2.0 * np.pi * 349.228 * tt) * 0.30
            + np.sin(2.0 * np.pi * 58.270 * tt) * 0.40
        ) * env
        add_stereo(sfx, chime, t_s, gain, gain)

    def micro_tick(t_s: float, freq: float = 1850.0, gain: float = 0.08, pan: float = 0.5):
        n = int(0.03 * SR)
        tt = np.arange(n, dtype=np.float64) / SR
        sig = np.sin(2.0 * np.pi * freq * tt) * np.exp(-tt * 140.0)
        add_stereo(sfx, sig, t_s, gain * (1.1 - pan), gain * (0.1 + pan))

    # 1. Camera whoosh on EVERY scene cut (scenes 1-10)
    for idx, (sc_id, s_t, _) in enumerate(SCENES):
        pan = 0.35 if idx % 2 == 0 else 0.65
        add_cam_whoosh(s_t, dur=0.28, fc0=260.0, fc1=2800.0, gain=0.18, pan=pan)

    # 2. Primary SCORE_DATA events
    handlers = {
        "whoosh_cinematic": lambda t_s: add_cam_whoosh(t_s, dur=0.32, fc0=180.0, fc1=2400.0, gain=0.22, pan=0.5),
        "bass_boom":        lambda t_s: bass_boom(t_s, f0=58.0, gain=0.34),
        "mechanical_clunk": lambda t_s: mechanical_clunk(t_s, gain=0.24),
        "rf_chirp_pulse":   lambda t_s: rf_chirp_pulse(t_s, gain=0.18),
        "power_surge_snap": lambda t_s: power_surge_snap(t_s, gain=0.20),
        "whoosh_snap":      lambda t_s: whoosh_snap(t_s, gain=0.20),
        "coil_excursion":   lambda t_s: coil_excursion(t_s, gain=0.26),
        "sub_bass_drop":    lambda t_s: sub_bass_drop(t_s, gain=0.34),
        "acoustic_whoosh":  lambda t_s: acoustic_whoosh(t_s, gain=0.22),
        "finale_resolve":   lambda t_s: finale_resolve(t_s, gain=0.26),
    }
    for ev in SCORE_DATA:
        fn = handlers.get(ev["sfx"])
        if fn:
            fn(ev["t"])

    # 3. Frame-locked micro-motion foley inside scenes
    # Scene 2: 5 sub-assembly slide ticks
    for k in range(5):
        micro_tick(3.95 + k * 0.24, freq=1100.0 + k * 140.0, gain=0.07, pan=0.25 + k * 0.12)
    # Scene 3: RF frequency-hopping telemetry pings
    for k in range(6):
        micro_tick(6.85 + k * 0.35, freq=2600.0 + (k % 3) * 450.0, gain=0.065, pan=0.35 if k % 2 == 0 else 0.65)
    # Scene 4: BMS cell lock & boost rail ticks
    for k in range(3):
        micro_tick(9.70 + k * 0.48, freq=1400.0 + k * 240.0, gain=0.075, pan=0.5)
    # Scene 5: 400 kHz PWM switching micro-ticks
    for k in range(5):
        micro_tick(12.50 + k * 0.38, freq=3400.0, gain=0.055, pan=0.45)
    # Scene 6-8: Excursion & radiator pulses
    for t_p in [15.94, 16.88, 18.75, 19.69, 21.56, 22.50]:
        coil_excursion(t_p, gain=0.16)
    # Scene 9: Pressure wave ripples
    for k in range(4):
        add_cam_whoosh(23.90 + k * 0.48, dur=0.18, fc0=500.0, fc1=3200.0, gain=0.09, pan=0.5)
    # Scene 10: Reassembly snap-locks before finale
    for k in range(4):
        mechanical_clunk(26.70 + k * 0.36, gain=0.11)

    return sfx


# ==============================================================================
# 4. MASTER & LOUDNORM (-14 LUFS, -1.0 dBTP, LRA=9)
# ==============================================================================

def main():
    vo_bus, duck = build_vo_track()
    bed = build_music_bed()
    sfx = build_sfx_layer()

    mix = bed * duck[:, None] + sfx + vo_bus

    # Clean headroom scaling (no tanh distortion)
    peak = np.max(np.abs(mix)) + 1e-9
    if peak > 0.92:
        mix *= (0.92 / peak)

    pcm16 = (np.clip(mix, -1.0, 1.0) * 32767.0).astype(np.int16)
    with wave.open(str(OUT_WAV), "w") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm16.tobytes())

    subprocess.run(
        [
            "ffmpeg", "-y", "-i", str(OUT_WAV),
            "-af", "loudnorm=I=-14:TP=-1.0:LRA=9",
            "-t", f"{DUR:.3f}",
            "-c:a", "aac", "-b:a", "192k", "-ar", str(SR), "-ac", "2",
            str(OUT_M4A),
        ],
        capture_output=True,
        check=True,
    )
    print(f"Mastered Audio Ready: {OUT_M4A}")


if __name__ == "__main__":
    main()
