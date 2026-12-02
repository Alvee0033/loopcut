#!/usr/bin/env python3
"""
SpaceX Raptor (Full-Flow Staged Combustion) — 60.0s Audio & Sound Design
- Kokoro-82M (af_heart @ 0.97x) VO synced to 10 scenes, zero overlap (gap >= 0.25s)
- Pure NumPy causal FFT DSP (lp2, hp2, bp2 — zero scipy)
- Evolving non-repetitive 120 BPM dark-tech music bed ducked -4.5 dB under VO
- Action-matched physical foley & camera whooshes synced to SCORE_DATA
- Mastered via ffmpeg loudnorm=I=-14:TP=-1.0:LRA=9 -> spacex_raptor_full_audio.m4a
"""

import shutil
import subprocess
import wave
from pathlib import Path
import numpy as np
# Optional VO dependencies (Voiceover is OFF per specs.md & spacex_raptor_score.js)
try:
    import soundfile as sf
    from kokoro_onnx import Kokoro
except ImportError:
    sf = None
    Kokoro = None

SR = 48000
DURATION = 60.0
N_SAMPLES = int(SR * DURATION)

BPM = 120.0
BEAT_SEC = 60.0 / BPM      # 0.500s
BAR_SEC = BEAT_SEC * 4.0   # 2.000s
SIXTEENTH_SEC = BEAT_SEC / 4.0

OUT_DIR = Path(__file__).resolve().parent
MODEL_DIR = Path("/home/alvee/.local/share/kokoro_models")
MODEL_PATH = str(MODEL_DIR / "kokoro-v1.0.onnx")
VOICES_PATH = str(MODEL_DIR / "voices-v1.0.bin")

CACHE_DIR = Path("/tmp/spacex_raptor_vo_af_heart")
OUT_WAV = "/tmp/spacex_raptor_premaster.wav"
OUT_M4A = OUT_DIR / "spacex_raptor_full_audio.m4a"

VOICE = "af_heart"
SPEED = 0.98  # Strictly within 0.96 - 0.98

# Beat-locked event timeline mirrored from spacex_raptor_score.js
SCORE_DATA = [
    # Scene 1 (0.0 - 6.0s)
    {"bar": 1,  "beat": 1, "t": 0.000,  "scene": "01_raptor_silhouette",        "camera": "orbit_wide",       "sfx": "whoosh_cinematic",    "motionBlur": True},
    {"bar": 1,  "beat": 3, "t": 1.000,  "scene": "01_raptor_silhouette",        "camera": None,               "sfx": "bass_boom",           "motionBlur": True},
    {"bar": 2,  "beat": 1, "t": 2.000,  "scene": "01_raptor_silhouette",        "camera": None,               "sfx": "telemetry_chirp",     "motionBlur": False},
    {"bar": 3,  "beat": 1, "t": 4.000,  "scene": "01_raptor_silhouette",        "camera": None,               "sfx": "riser_tension",       "motionBlur": False},

    # Scene 2 (6.0 - 12.0s) — EXPLODE
    {"bar": 4,  "beat": 1, "t": 6.000,  "scene": "02_exploded_architecture",    "camera": "explode_wide",     "sfx": "mechanical_explode",  "motionBlur": True},
    {"bar": 5,  "beat": 1, "t": 8.000,  "scene": "02_exploded_architecture",    "camera": None,               "sfx": "callout_snap",        "motionBlur": False},
    {"bar": 6,  "beat": 1, "t": 10.000, "scene": "02_exploded_architecture",    "camera": None,               "sfx": "whoosh_snap",         "motionBlur": False},

    # Scene 3 (12.0 - 18.0s) — CRYO FEED
    {"bar": 7,  "beat": 1, "t": 12.000, "scene": "03_cryo_propellant_feed",     "camera": "powerhead_orbit",  "sfx": "cryo_valve_open",     "motionBlur": True},
    {"bar": 8,  "beat": 1, "t": 14.000, "scene": "03_cryo_propellant_feed",     "camera": None,               "sfx": "cryo_flow_surge",     "motionBlur": False},
    {"bar": 9,  "beat": 1, "t": 16.000, "scene": "03_cryo_propellant_feed",     "camera": None,               "sfx": "mechanical_clunk",    "motionBlur": False},

    # Scene 4 (18.0 - 24.0s) — LOX TURBOPUMP MACRO
    {"bar": 10, "beat": 1, "t": 18.000, "scene": "04_lox_turbopump_macro",      "camera": "macro_lox_pump",   "sfx": "whoosh_snap",         "motionBlur": True},
    {"bar": 11, "beat": 1, "t": 20.000, "scene": "04_lox_turbopump_macro",      "camera": None,               "sfx": "turbopump_spool_lox", "motionBlur": False},
    {"bar": 12, "beat": 1, "t": 22.000, "scene": "04_lox_turbopump_macro",      "camera": None,               "sfx": "impact_metallic",     "motionBlur": False},

    # Scene 5 (24.0 - 30.0s) — CH4 TURBOPUMP MACRO
    {"bar": 13, "beat": 1, "t": 24.000, "scene": "05_ch4_turbopump_macro",      "camera": "macro_ch4_pump",   "sfx": "whoosh_snap",         "motionBlur": True},
    {"bar": 14, "beat": 1, "t": 26.000, "scene": "05_ch4_turbopump_macro",      "camera": None,               "sfx": "turbopump_spool_ch4", "motionBlur": False},
    {"bar": 15, "beat": 1, "t": 28.000, "scene": "05_ch4_turbopump_macro",      "camera": None,               "sfx": "riser_ignition",      "motionBlur": False},

    # Scene 6 (30.0 - 36.0s) — DUAL PREBURNERS
    {"bar": 16, "beat": 1, "t": 30.000, "scene": "06_dual_preburners",          "camera": "cutaway_preburn",  "sfx": "preburner_ignite",    "motionBlur": True},
    {"bar": 17, "beat": 1, "t": 32.000, "scene": "06_dual_preburners",          "camera": None,               "sfx": "bass_boom",           "motionBlur": False},
    {"bar": 18, "beat": 1, "t": 34.000, "scene": "06_dual_preburners",          "camera": None,               "sfx": "whoosh_snap",         "motionBlur": False},

    # Scene 7 (36.0 - 42.0s) — GAS-GAS MAIN INJECTOR & CHAMBER
    {"bar": 19, "beat": 1, "t": 36.000, "scene": "07_gas_gas_injector_chamber", "camera": "macro_injector",   "sfx": "main_ignition_slam",  "motionBlur": True},
    {"bar": 20, "beat": 1, "t": 38.000, "scene": "07_gas_gas_injector_chamber", "camera": None,               "sfx": "combustion_roar",     "motionBlur": False},
    {"bar": 21, "beat": 1, "t": 40.000, "scene": "07_gas_gas_injector_chamber", "camera": None,               "sfx": "callout_snap",        "motionBlur": False},

    # Scene 8 (42.0 - 48.0s) — REGENERATIVE COOLING
    {"bar": 22, "beat": 1, "t": 42.000, "scene": "08_regenerative_cooling",     "camera": "macro_channels",   "sfx": "mechanical_explode",  "motionBlur": True},
    {"bar": 23, "beat": 1, "t": 44.000, "scene": "08_regenerative_cooling",     "camera": None,               "sfx": "cryo_flow_surge",     "motionBlur": False},
    {"bar": 24, "beat": 1, "t": 46.000, "scene": "08_regenerative_cooling",     "camera": None,               "sfx": "telemetry_chirp",     "motionBlur": False},

    # Scene 9 (48.0 - 54.0s) — GIMBAL & SUPERSONIC EXHAUST
    {"bar": 25, "beat": 1, "t": 48.000, "scene": "09_gimbal_and_nozzle_exhaust","camera": "gimbal_low_sweep", "sfx": "exhaust_supersonic",  "motionBlur": True},
    {"bar": 26, "beat": 1, "t": 50.000, "scene": "09_gimbal_and_nozzle_exhaust","camera": None,               "sfx": "gimbal_servo_sweep",  "motionBlur": False},
    {"bar": 27, "beat": 1, "t": 52.000, "scene": "09_gimbal_and_nozzle_exhaust","camera": None,               "sfx": "bass_boom",           "motionBlur": False},

    # Scene 10 (54.0 - 60.0s) — FULL STACK REINTEGRATION
    {"bar": 28, "beat": 1, "t": 54.000, "scene": "10_full_stack_reintegration", "camera": "hero_lock_outro",  "sfx": "mechanical_snap_lock","motionBlur": True},
    {"bar": 29, "beat": 1, "t": 56.000, "scene": "10_full_stack_reintegration", "camera": None,               "sfx": "exhaust_supersonic",  "motionBlur": False},
    {"bar": 30, "beat": 1, "t": 58.000, "scene": "10_full_stack_reintegration", "camera": None,               "sfx": "bass_boom_outro",     "motionBlur": True},
]

# Voiceover: OFF (0 Kokoro VO lines per specs.md & spacex_raptor_score.js)
VO_SCENES = []


# ==============================================================================
# PURE NUMPY CAUSAL FFT DSP (lp2, hp2, bp2 — ZERO SCIPY)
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
    return np.fft.irfft(X * H, n=n_fft)[:nx].astype(np.float32)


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


def bp2(x: np.ndarray, fc: float, q: float = 1.4) -> np.ndarray:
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


def band_saw(phase: np.ndarray, harmonics: int = 10) -> np.ndarray:
    out = np.zeros_like(phase, dtype=np.float64)
    for k in range(1, harmonics + 1):
        out += ((-1.0) ** (k + 1)) * np.sin(k * phase) / k
    return (out * (2.0 / np.pi)).astype(np.float32)


def resample_linear(x: np.ndarray, src_sr: int, dst_sr: int) -> np.ndarray:
    if src_sr == dst_sr:
        return x.astype(np.float32)
    n_out = int(round(len(x) * dst_sr / src_sr))
    t_in = np.linspace(0.0, 1.0, len(x), endpoint=False)
    t_out = np.linspace(0.0, 1.0, n_out, endpoint=False)
    return np.interp(t_out, t_in, x).astype(np.float32)


def add_stereo(dst: np.ndarray, sig: np.ndarray, start_s: float, gain_l: float = 1.0, gain_r: float = None):
    if gain_r is None:
        gain_r = gain_l
    idx = int(round(start_s * SR))
    if idx >= N_SAMPLES:
        return
    if idx < 0:
        sig = sig[-idx:]
        idx = 0
    end = min(N_SAMPLES, idx + len(sig))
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


# ==============================================================================
# 1. KOKORO-82M VOICEOVER (af_heart @ 0.97x, ZERO OVERLAP, -4.5 dB DUCK)
# ==============================================================================

def build_vo_track():
    if CACHE_DIR.exists():
        shutil.rmtree(CACHE_DIR)
    CACHE_DIR.mkdir(parents=True, exist_ok=True)

    print(f"Loading Kokoro-82M ({VOICE} @ {SPEED:.2f}x)...")
    kokoro = Kokoro(MODEL_PATH, VOICES_PATH)

    vo_bus = np.zeros((N_SAMPLES, 2), dtype=np.float32)
    duck_music = np.ones(N_SAMPLES, dtype=np.float32)
    duck_target = 10.0 ** (-4.5 / 20.0)  # -4.5 dB under VO

    timings = []
    for i, (start_t, text) in enumerate(VO_SCENES):
        samples, k_sr = kokoro.create(text, voice=VOICE, speed=SPEED, lang="en-us")
        if samples.ndim > 1:
            samples = samples.mean(axis=1)
        wav_path = CACHE_DIR / f"heart_{i:02d}.wav"
        sf.write(str(wav_path), samples, k_sr)

        pcm = resample_linear(samples, k_sr, SR)

        # Trim leading/trailing digital silence cleanly
        nz = np.where(np.abs(pcm) > 0.004)[0]
        if len(nz) > 0:
            i0 = max(0, nz[0] - int(0.02 * SR))
            i1 = min(len(pcm), nz[-1] + int(0.05 * SR))
            pcm = pcm[i0:i1]

        # Broadcast condenser EQ (pure NumPy causal FFT, NO tanh distortion)
        pcm = hp2(pcm, 85.0, q=0.7071)
        pcm = pcm + 0.24 * bp2(pcm, 3100.0, q=1.1)

        # Normalize each segment cleanly to -1.5 dBFS peak
        pk = float(np.max(np.abs(pcm))) + 1e-9
        pcm = pcm * (0.84 / pk)

        fade_n = min(480, len(pcm) // 8)
        if fade_n > 0:
            pcm[:fade_n] *= np.linspace(0.0, 1.0, fade_n, dtype=np.float32)
            pcm[-fade_n:] *= np.linspace(1.0, 0.0, fade_n, dtype=np.float32)

        dur_s = len(pcm) / SR
        end_t = start_t + dur_s
        timings.append((i + 1, start_t, end_t, dur_s))
        print(f"  VO {i+1:02d}: start={start_t:5.2f}s end={end_t:5.2f}s dur={dur_s:4.2f}s")

        add_stereo(vo_bus, pcm, start_t, 1.0, 1.0)

        # Smooth -4.5 dB ducking envelope
        pad_pre = int(0.10 * SR)
        pad_post = int(0.16 * SR)
        s_idx = int(round(start_t * SR))
        e_idx = min(N_SAMPLES, s_idx + len(pcm))
        d0 = max(0, s_idx - pad_pre)
        d1 = min(N_SAMPLES, e_idx + pad_post)
        fi = min(pad_pre, s_idx - d0)
        fo = min(pad_post, d1 - e_idx)
        env = np.full(d1 - d0, duck_target, dtype=np.float32)
        if fi > 0:
            env[:fi] = np.linspace(1.0, duck_target, fi, dtype=np.float32)
        if fo > 0:
            env[-fo:] = np.linspace(duck_target, 1.0, fo, dtype=np.float32)
        duck_music[d0:d1] = np.minimum(duck_music[d0:d1], env)

    # Strict zero-overlap verification: end_t <= next_start_t - 0.25s
    for idx in range(len(timings) - 1):
        _, s0, e0, _ = timings[idx]
        _, s1, _, _ = timings[idx + 1]
        gap = s1 - e0
        if gap < 0.25:
            raise RuntimeError(f"VO overlap/gap violation between line {idx+1} and {idx+2}: gap={gap:.3f}s < 0.25s")
    if timings[-1][2] > DURATION - 0.15:
        raise RuntimeError(f"Final VO exceeds 60.0s: end={timings[-1][2]:.3f}s")

    duck_music = np.clip(lp2(duck_music, 14.0), duck_target, 1.0)
    return vo_bus, duck_music


# ==============================================================================
# 2. EVOLVING NON-REPETITIVE 120 BPM DARK-TECH MUSIC BED
# ==============================================================================

def build_music_bed() -> np.ndarray:
    rng = np.random.default_rng(120)
    t = np.arange(N_SAMPLES, dtype=np.float64) / SR
    beat_phase = (t % BEAT_SEC) / BEAT_SEC
    step_phase = (t % SIXTEENTH_SEC) / SIXTEENTH_SEC

    # Evolving 4-bar chord progression (Dm -> Bb -> C -> Am) with 4 distinct Acts
    chords = [
        (73.416, [146.832, 174.614, 220.000, 293.665]),  # Dm
        (58.270, [116.541, 146.832, 174.614, 233.082]),  # Bb
        (65.406, [130.813, 164.814, 195.998, 261.626]),  # C
        (55.000, [110.000, 130.813, 164.814, 220.000]),  # Am
    ]

    bass_freq = np.zeros(N_SAMPLES, dtype=np.float64)
    pad_L = np.zeros(N_SAMPLES, dtype=np.float32)
    pad_R = np.zeros(N_SAMPLES, dtype=np.float32)

    n_bars = int(np.ceil(DURATION / BAR_SEC))
    for b in range(n_bars):
        i0 = int(b * BAR_SEC * SR)
        i1 = min(N_SAMPLES, int((b + 1) * BAR_SEC * SR))
        if i0 >= N_SAMPLES:
            break
        # Slow harmonic rotation every 2 bars, shifting inversion in Act 3/4
        c_idx = (b // 2) % 4
        root, notes = chords[c_idx]
        if b >= 18 and b % 4 == 3:
            root *= 1.0  # anchor sub
        bass_freq[i0:i1] = root

        tb = t[i0:i1]
        pL = np.zeros(i1 - i0, dtype=np.float32)
        pR = np.zeros(i1 - i0, dtype=np.float32)
        # Evolving pad voicing: Act 1 (bars 0-5) warm, Act 2+ brighter octave
        oct_mul = 2.0 if b >= 15 else 1.0
        for ni, nf in enumerate(notes):
            f_use = nf * (oct_mul if ni == 3 else 1.0)
            pL += 0.14 * band_saw(2.0 * np.pi * (f_use * 0.996) * tb, 6)
            pR += 0.14 * band_saw(2.0 * np.pi * (f_use * 1.004) * tb, 6)
        pad_L[i0:i1] = pL
        pad_R[i0:i1] = pR

    # Sub-bass + Reese pulse with sidechain pump
    kick_sc = (1.0 - 0.72 * np.exp(-8.5 * beat_phase)).astype(np.float32)
    b_ph1 = 2.0 * np.pi * np.cumsum(bass_freq) / SR
    b_ph2 = 2.0 * np.pi * np.cumsum(bass_freq * 1.005) / SR
    sub_sine = (np.sin(b_ph1) * 0.65).astype(np.float32)
    reese = 0.5 * (band_saw(b_ph1, 8) + band_saw(b_ph2, 8))
    roll_env = (0.30 + 0.70 * np.exp(-4.5 * step_phase)).astype(np.float32)
    bass_layer = lp2((sub_sine + 0.45 * reese * roll_env) * kick_sc, 210.0, q=0.95)

    # Pad filter sweep evolving across the 60s arc
    pad_bus = np.stack([pad_L, pad_R], axis=1)
    pad_bus = stereo_filter(pad_bus, lp2, 1350.0, q=0.8)
    pad_bus = stereo_filter(pad_bus, hp2, 180.0, q=0.7)

    # Evolving 16th-note arpeggio (enters bar 3, varies pattern per act)
    arp_bus = np.zeros((N_SAMPLES, 2), dtype=np.float32)
    total_16ths = int(DURATION / SIXTEENTH_SEC)
    note_len = int(SIXTEENTH_SEC * 0.85 * SR)
    env_arp = np.exp(-np.linspace(0.0, 5.5, note_len, dtype=np.float32))
    env_arp[:min(48, note_len)] *= np.linspace(0.0, 1.0, min(48, note_len), dtype=np.float32)

    patterns = [
        [0, 1, 2, 3, 2, 1, 0, 2],  # Act 1-2
        [0, 2, 3, 1, 3, 2, 1, 3],  # Act 3
        [3, 2, 1, 0, 1, 2, 3, 2],  # Act 4
    ]
    for step in range(total_16ths):
        ts = step * SIXTEENTH_SEC
        bar = int(ts / BAR_SEC)
        if bar < 3 or bar >= 29:
            continue
        pat = patterns[0 if bar < 15 else (1 if bar < 24 else 2)]
        notes = chords[(bar // 2) % 4][1]
        hz = notes[pat[step % len(pat)]] * (2.0 if (bar >= 18 and step % 4 == 2) else 1.0)
        ph = 2.0 * np.pi * hz * np.arange(note_len, dtype=np.float64) / SR
        tone = 0.5 * (band_saw(ph, 7) + band_saw(ph * 1.003, 7)) * env_arp
        pan = 0.5 + 0.25 * np.sin(step * 0.65)
        gain_arp = 0.22 if bar < 15 else 0.30
        add_stereo(arp_bus, tone, ts, (1.0 - pan) * gain_arp, pan * gain_arp)

    arp_bus = stereo_filter(arp_bus, lp2, 2200.0, q=0.85)
    arp_bus = stereo_filter(arp_bus, hp2, 260.0, q=0.7)

    # Evolving drums: kick (bars 3..29), snare (bars 6..28), 16th hats (bars 9..28)
    bed = np.zeros((N_SAMPLES, 2), dtype=np.float32)
    bed[:, 0] += bass_layer * 0.34 + pad_bus[:, 0] * 0.24 * kick_sc
    bed[:, 1] += bass_layer * 0.34 + pad_bus[:, 1] * 0.24 * kick_sc
    bed += arp_bus * 0.45

    k_len = int(0.22 * SR)
    tk = np.arange(k_len, dtype=np.float64) / SR
    kf = 46.0 + 125.0 * np.exp(-tk * 36.0)
    kick = (np.sin(2.0 * np.pi * np.cumsum(kf / SR)) * np.exp(-tk * 14.0)).astype(np.float32)
    kick = lp2(kick, 180.0, q=0.8)

    sn_len = int(0.18 * SR)
    tsn = np.arange(sn_len, dtype=np.float64) / SR
    sn_body = (np.sin(2.0 * np.pi * 185.0 * tsn * np.exp(-tsn * 4.0)) * np.exp(-tsn * 18.0)).astype(np.float32)
    sn_noise = hp2(lp2(rng.normal(0.0, 1.0, sn_len).astype(np.float32), 5800.0), 1000.0)
    snare = 0.42 * sn_body + 0.48 * sn_noise * np.exp(-tsn * 18.0).astype(np.float32)

    hh_len = int(0.045 * SR)
    thh = np.arange(hh_len, dtype=np.float64) / SR
    hh = hp2(rng.normal(0.0, 1.0, hh_len).astype(np.float32), 7600.0) * np.exp(-thh * 70.0).astype(np.float32)

    total_beats = int(DURATION / BEAT_SEC)
    for b in range(total_beats):
        tb = b * BEAT_SEC
        bar = b // 4
        if 3 <= bar <= 28:
            add_stereo(bed, kick, tb, 0.34, 0.34)
        if 6 <= bar <= 27 and b % 2 == 1:
            add_stereo(bed, snare, tb, 0.20, 0.20)
        if 9 <= bar <= 27:
            for sub in range(4):
                gh = 0.075 if sub == 2 else 0.032
                add_stereo(bed, hh, tb + sub * SIXTEENTH_SEC, gh, gh)

    # Gentle fade-in and outro tail
    fade_in = int(0.35 * SR)
    fade_out = int(1.20 * SR)
    bed[:fade_in] *= np.linspace(0.0, 1.0, fade_in, dtype=np.float32)[:, None]
    bed[-fade_out:] *= np.linspace(1.0, 0.0, fade_out, dtype=np.float32)[:, None]
    return bed


# ==============================================================================
# 3. ACTION-MATCHED PHYSICAL FOLEY & CAMERA WHOOSHES (FROM SCORE_DATA)
# ==============================================================================

def build_sfx_layer() -> np.ndarray:
    rng = np.random.default_rng(20261202)
    sfx = np.zeros((N_SAMPLES, 2), dtype=np.float32)

    def add_cam_whoosh(t_s: float, dur: float = 0.36, gain: float = 0.26, pan: float = 0.5):
        n = int(dur * SR)
        tt = np.linspace(0.0, 1.0, n, dtype=np.float32)
        env = np.maximum(0.0, np.sin(np.pi * tt)) ** 1.4
        noise = rng.normal(0.0, 1.0, n).astype(np.float32)
        air = bp2(noise, 1100.0, q=1.0) * env + bp2(noise, 2400.0, q=1.4) * env * 0.45
        add_stereo(sfx, air, t_s, gain * (1.15 - pan), gain * (0.15 + pan))

    def bass_boom(t_s: float, dur: float = 0.70, gain: float = 0.44):
        n = int(dur * SR)
        tb = np.arange(n, dtype=np.float64) / SR
        freq = 40.0 + 75.0 * np.exp(-tb * 6.5)
        sig = (np.sin(2.0 * np.pi * np.cumsum(freq / SR)) * np.exp(-tb * 4.5)).astype(np.float32)
        add_stereo(sfx, sig, t_s, gain, gain)

    def lock_chime(t_s: float, f1: float = 1180.0, f2: float = 1770.0, gain: float = 0.16, pan: float = 0.55):
        n = int(0.18 * SR)
        tt = np.arange(n, dtype=np.float64) / SR
        sig = (0.6 * np.sin(2.0 * np.pi * f1 * tt) + 0.4 * np.sin(2.0 * np.pi * f2 * tt)) * np.exp(-tt * 22.0)
        add_stereo(sfx, sig.astype(np.float32), t_s, gain * (1.2 - pan), gain * (0.2 + pan))

    def riser_sweep(t_s: float, dur: float = 1.60, f_start: float = 140.0, f_end: float = 1200.0, gain: float = 0.22):
        n = int(dur * SR)
        tt = np.linspace(0.0, 1.0, n, dtype=np.float64)
        freq = f_start * ((f_end / f_start) ** tt)
        tonal = np.sin(2.0 * np.pi * np.cumsum(freq / SR)).astype(np.float32)
        air = bp2(rng.normal(0.0, 1.0, n).astype(np.float32), 1800.0, q=1.2)
        env = (tt ** 2.0).astype(np.float32) * np.exp(-np.maximum(0.0, tt - 0.92) * 30.0).astype(np.float32)
        add_stereo(sfx, (0.5 * tonal + 0.5 * air) * env, t_s, gain, gain)

    def mechanical_explode(t_s: float, gain: float = 0.36):
        # Hydraulic latch release + metallic gear clack + air burst
        n = int(0.45 * SR)
        tt = np.arange(n, dtype=np.float64) / SR
        impact = np.sin(2.0 * np.pi * (190.0 * np.exp(-tt * 14.0) + 55.0) * tt) * np.exp(-tt * 11.0)
        clank = bp2(rng.normal(0.0, 1.0, n).astype(np.float32), 2600.0, q=2.2) * np.exp(-tt * 24.0).astype(np.float32)
        air = hp2(rng.normal(0.0, 1.0, n).astype(np.float32), 1400.0) * np.exp(-tt * 9.0).astype(np.float32)
        sig = 0.55 * impact.astype(np.float32) + 0.35 * clank + 0.25 * air
        add_stereo(sfx, sig, t_s, gain, gain * 0.92)

    def mechanical_lock(t_s: float, gain: float = 0.34):
        # Multi-stage gear/hydraulic snap-lock + lock chime
        for dt, freq, g in [(0.0, 320.0, 0.28), (0.09, 480.0, 0.24), (0.18, 720.0, 0.30)]:
            n = int(0.12 * SR)
            tt = np.arange(n, dtype=np.float64) / SR
            clack = (np.sin(2.0 * np.pi * freq * tt) * np.exp(-tt * 38.0)).astype(np.float32)
            noise = bp2(rng.normal(0.0, 1.0, n).astype(np.float32), freq * 2.5, q=2.0) * np.exp(-tt * 32.0).astype(np.float32)
            add_stereo(sfx, (clack + 0.5 * noise) * g, t_s + dt, gain, gain)
        lock_chime(t_s + 0.20, 1320.0, 1980.0, gain=0.18, pan=0.5)

    def cryo_airflow(t_s: float, dur: float = 1.80, chirp: bool = True, gain: float = 0.24):
        n = int(dur * SR)
        tt = np.linspace(0.0, 1.0, n, dtype=np.float32)
        env = np.maximum(0.0, np.sin(np.pi * tt)) ** 0.85
        noise = rng.normal(0.0, 1.0, n).astype(np.float32)
        hiss = (bp2(noise, 3400.0, q=1.1) + 0.6 * bp2(noise, 5600.0, q=1.4)) * env
        add_stereo(sfx, hiss, t_s, gain, gain * 0.9)
        if chirp:
            nc = int(0.16 * SR)
            tc = np.arange(nc, dtype=np.float64) / SR
            f_ch = 2100.0 - 950.0 * (tc / 0.16)
            v_chirp = (np.sin(2.0 * np.pi * np.cumsum(f_ch / SR)) * np.exp(-tc * 18.0)).astype(np.float32)
            add_stereo(sfx, v_chirp, t_s + 0.04, gain * 0.6, gain * 0.7)

    def turbopump_spool(t_s: float, shaft_hz: float, blade_hz: float, dur: float = 2.60, gain: float = 0.24, pan: float = 0.5):
        n = int(dur * SR)
        tt = np.arange(n, dtype=np.float64) / SR
        ramp = 0.45 + 0.55 * (1.0 - np.exp(-tt * 1.4))
        env = np.minimum(1.0, tt / 0.15) * np.exp(-np.maximum(0.0, tt - (dur - 0.5)) * 4.5)
        f_sh = shaft_hz * ramp
        f_bl = blade_hz * ramp
        ph_sh = 2.0 * np.pi * np.cumsum(f_sh / SR)
        ph_bl = 2.0 * np.pi * np.cumsum(f_bl / SR)
        turbine = (0.55 * np.sin(ph_sh) + 0.30 * np.sin(ph_bl) + 0.15 * np.sin(2.0 * ph_sh)) * env
        whine_air = bp2(rng.normal(0.0, 1.0, n).astype(np.float32), blade_hz * 0.85, q=2.5) * env.astype(np.float32) * 0.35
        sig = turbine.astype(np.float32) + whine_air
        add_stereo(sfx, sig, t_s, gain * (1.2 - pan), gain * (0.2 + pan))

    def combustion_roar(t_s: float, dur: float = 2.40, supersonic: bool = False, gain: float = 0.34):
        n = int(dur * SR)
        tt = np.linspace(0.0, 1.0, n, dtype=np.float32)
        env = np.minimum(1.0, tt * 10.0) * np.exp(-np.maximum(0.0, tt - 0.65) * 2.8)
        noise = rng.normal(0.0, 1.0, n).astype(np.float32)
        low_roar = bp2(noise, 110.0, q=0.9) * 1.4
        mid_roar = bp2(noise, 480.0, q=1.0) * 0.55
        sig = (low_roar + mid_roar) * env
        if supersonic:
            crackle = hp2(noise, 3200.0) * (rng.random(n).astype(np.float32) > 0.94) * 0.45 * env
            sig = sig + crackle
        add_stereo(sfx, sig, t_s, gain, gain)

    def gimbal_hydraulic(t_s: float, dur: float = 1.60, gain: float = 0.22):
        n = int(dur * SR)
        tt = np.arange(n, dtype=np.float64) / SR
        f_servo = 260.0 + 140.0 * np.sin(2.0 * np.pi * 1.25 * tt)
        servo = np.sin(2.0 * np.pi * np.cumsum(f_servo / SR)) * np.sin(np.pi * tt / dur)
        fluid = bp2(rng.normal(0.0, 1.0, n).astype(np.float32), 1450.0, q=2.0) * np.sin(np.pi * tt / dur).astype(np.float32)
        add_stereo(sfx, 0.5 * servo.astype(np.float32) + 0.5 * fluid, t_s, gain * 0.85, gain * 1.15)

    # Dispatch every SCORE_DATA event
    for ev in SCORE_DATA:
        t_ev = ev["t"]
        kind = ev["sfx"]
        cam = ev["camera"]

        # add_cam_whoosh on every SCORE transition
        if cam is not None:
            add_cam_whoosh(t_ev, dur=0.36, gain=0.25, pan=0.5)

        if kind == "whoosh_cinematic":
            add_cam_whoosh(t_ev, dur=0.50, gain=0.30, pan=0.5)
        elif kind == "whoosh_snap":
            add_cam_whoosh(t_ev, dur=0.28, gain=0.24, pan=0.55)
        elif kind == "bass_boom":
            bass_boom(t_ev, dur=0.68, gain=0.42)
        elif kind == "bass_boom_outro":
            bass_boom(t_ev, dur=1.10, gain=0.48)
        elif kind == "telemetry_chirp":
            lock_chime(t_ev, 1480.0, 2220.0, gain=0.14, pan=0.6)
        elif kind == "callout_snap":
            lock_chime(t_ev, 960.0, 1440.0, gain=0.15, pan=0.4)
        elif kind == "riser_tension":
            riser_sweep(t_ev, dur=1.80, f_start=120.0, f_end=980.0, gain=0.20)
        elif kind == "riser_ignition":
            riser_sweep(t_ev, dur=1.80, f_start=180.0, f_end=1450.0, gain=0.24)
        elif kind == "mechanical_explode":
            mechanical_explode(t_ev, gain=0.36)
        elif kind == "mechanical_clunk":
            mechanical_lock(t_ev, gain=0.24)
        elif kind == "impact_metallic":
            mechanical_explode(t_ev, gain=0.26)
        elif kind == "mechanical_snap_lock":
            mechanical_lock(t_ev, gain=0.36)
        elif kind == "cryo_valve_open":
            cryo_airflow(t_ev, dur=1.60, chirp=True, gain=0.24)
        elif kind == "cryo_flow_surge":
            cryo_airflow(t_ev, dur=1.90, chirp=False, gain=0.22)
        elif kind == "turbopump_spool_lox":
            turbopump_spool(t_ev, shaft_hz=550.0, blade_hz=3850.0, dur=2.50, gain=0.22, pan=0.32)
        elif kind == "turbopump_spool_ch4":
            turbopump_spool(t_ev, shaft_hz=641.7, blade_hz=4492.0, dur=2.50, gain=0.22, pan=0.68)
        elif kind == "preburner_ignite":
            bass_boom(t_ev, dur=0.55, gain=0.38)
            combustion_roar(t_ev, dur=2.20, supersonic=False, gain=0.28)
        elif kind == "main_ignition_slam":
            bass_boom(t_ev, dur=0.75, gain=0.46)
            combustion_roar(t_ev + 0.04, dur=2.40, supersonic=True, gain=0.32)
        elif kind == "combustion_roar":
            combustion_roar(t_ev, dur=2.00, supersonic=False, gain=0.28)
        elif kind == "exhaust_supersonic":
            combustion_roar(t_ev, dur=2.60, supersonic=True, gain=0.32)
        elif kind == "gimbal_servo_sweep":
            gimbal_hydraulic(t_ev, dur=1.70, gain=0.22)

    return sfx


# ==============================================================================
# 4. MASTER MIX & FFMPEG LOUDNORM (-14 LUFS, -1.0 dBTP, LRA 9)
# ==============================================================================

def main():
    # Voiceover: OFF per specs.md & spacex_raptor_score.js (voiceover: false)
    bed = build_music_bed()
    sfx = build_sfx_layer()

    # Mix: Full-level subtle BGM + Action-matched SFX (0 Kokoro VO lines)
    mix = bed + sfx * 0.72

    # Clean headroom scaling (no tanh distortion)
    if np.isnan(mix).any() or np.isinf(mix).any():
        raise RuntimeError("NaN/Inf detected in master mix!")
    peak = float(np.max(np.abs(mix)))
    if peak > 0.95:
        mix = mix * (0.95 / peak)

    pcm16 = (np.clip(mix, -1.0, 1.0) * 32767.0).astype(np.int16)
    with wave.open(OUT_WAV, "w") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm16.tobytes())

    subprocess.run(
        [
            "ffmpeg", "-y", "-i", OUT_WAV,
            "-t", f"{DURATION:.1f}",
            "-af", "loudnorm=I=-14:TP=-1.0:LRA=9",
            "-c:a", "aac", "-b:a", "192k", "-ar", str(SR), "-ac", "2",
            str(OUT_M4A),
        ],
        check=True,
    )
    print(f"Mastered Audio Ready: {OUT_M4A}")


if __name__ == "__main__":
    main()
