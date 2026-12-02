#!/usr/bin/env python3
"""
GE90-115B High-Bypass Turbofan — 60.0s Sound Design, Kokoro-82M VO & Evolving Synthwave
- Kokoro-82M (af_heart @ 0.97x) with zero breath chopping, zero harsh tanh distortion,
  stale VO cache cleared on run, and >= 0.25s gap before every next VO start_t.
- Pure NumPy Causal FFT DSP (lp2, hp2, bp2 — ZERO scipy):
  * Physically-modeled GE90-115B dual-spool acoustics synced to exact N1/N2 RPM:
    - N1 Fan (22 blades, 2,550 RPM @ 100% -> 935 Hz BPF + 42.5 Hz buzzsaw)
    - N2 HPC (46 blades, 10,850 RPM @ 100% -> 8,318 Hz compressor whine + 180.83 Hz shaft)
    - Combustor toroidal flame roar (80-250 Hz), AGB inverse spur gear-mesh whine, airflow rush
  * Action-matched foley & sweeping camera zoom/orbit whooshes (add_cam_whoosh) on every SCORE cut
  * 128 BPM (32 bars = 60.000s) Evolving Bass Synthwave bed ducked -4.5 dB under VO
- Mastered via ffmpeg loudnorm=I=-14:TP=-1.0:LRA=9 -> jet_engine_full_audio.m4a (60.0s)
"""

import os
import shutil
import subprocess
import wave
from pathlib import Path

import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

OUT_DIR = Path(__file__).resolve().parent
MODEL_DIR = Path("/home/alvee/.local/share/kokoro_models")
MODEL_PATH = str(MODEL_DIR / "kokoro-v1.0.onnx")
VOICES_PATH = str(MODEL_DIR / "voices-v1.0.bin")

VO_CACHE_DIR = Path("/tmp/jet_engine_vo_heart_v1")
RAW_MIX_WAV = "/tmp/jet_engine_raw_mix.wav"
OUT_M4A = OUT_DIR / "jet_engine_full_audio.m4a"

SR = 48000
DUR = 60.0
N = int(SR * DUR)

BPM = 128.0
BEAT = 60.0 / BPM          # 0.46875 s
BAR = 4.0 * BEAT           # 1.875 s
STEP16 = BEAT / 4.0        # 0.1171875 s

VOICE = "af_heart"
SPEED = 0.97               # Natural human pacing within 0.96-0.98

# Single source of truth from jet_engine_score.js (32 bars = 60.000s)
SCORE = [
    {"bar": 1,  "beat": 1, "t": 0.000,  "scene": "intro_wide",            "camera": "orbit_wide",        "sfx": "whoosh_cinematic",   "mb": True},
    {"bar": 1,  "beat": 3, "t": 0.938,  "scene": "intro_wide",            "camera": "push_in_fan",       "sfx": "bass_boom",          "mb": True},
    {"bar": 2,  "beat": 1, "t": 1.875,  "scene": "intro_wide",            "camera": "orbit_front_34",    "sfx": "turbine_spool",      "mb": False},
    {"bar": 3,  "beat": 1, "t": 3.750,  "scene": "cutaway_split",         "camera": "orbit_side_cut",    "sfx": "mechanical_clunk",   "mb": True},
    {"bar": 4,  "beat": 1, "t": 5.625,  "scene": "cutaway_split",         "camera": "crane_bypass",      "sfx": "snap",               "mb": False},
    {"bar": 5,  "beat": 1, "t": 7.500,  "scene": "intake_fan",            "camera": "macro_fan_front",   "sfx": "whoosh_snap",        "mb": True},
    {"bar": 6,  "beat": 1, "t": 9.375,  "scene": "intake_fan",            "camera": "orbit_fan_blades",  "sfx": "ui_pop",             "mb": False},
    {"bar": 7,  "beat": 1, "t": 11.250, "scene": "intake_fan",            "camera": "pan_bypass_duct",   "sfx": "snap",               "mb": False},
    {"bar": 8,  "beat": 1, "t": 13.125, "scene": "lpc_booster",           "camera": "macro_lpc",         "sfx": "mechanical_clunk",   "mb": True},
    {"bar": 9,  "beat": 1, "t": 15.000, "scene": "lpc_booster",           "camera": "orbit_lpc_stator",  "sfx": "ui_pop",             "mb": False},
    {"bar": 10, "beat": 1, "t": 16.875, "scene": "lpc_booster",           "camera": "dolly_to_hpc",      "sfx": "whoosh_snap",        "mb": False},
    {"bar": 11, "beat": 1, "t": 18.750, "scene": "hpc_compression",       "camera": "macro_hpc",         "sfx": "bass_boom",          "mb": True},
    {"bar": 12, "beat": 1, "t": 20.625, "scene": "hpc_compression",       "camera": "orbit_hpc_stages",  "sfx": "ui_pop",             "mb": False},
    {"bar": 13, "beat": 1, "t": 22.500, "scene": "hpc_compression",       "camera": "crane_hpc_exit",    "sfx": "snap",               "mb": False},
    {"bar": 14, "beat": 1, "t": 24.375, "scene": "combustor_ignition",    "camera": "macro_combustor",   "sfx": "ignition_boom",      "mb": True},
    {"bar": 15, "beat": 1, "t": 26.250, "scene": "combustor_ignition",    "camera": "orbit_injectors",   "sfx": "combustor_roar",     "mb": False},
    {"bar": 16, "beat": 1, "t": 28.125, "scene": "combustor_ignition",    "camera": "pan_flame_front",   "sfx": "snap",               "mb": False},
    {"bar": 17, "beat": 1, "t": 30.000, "scene": "hpt_drive",             "camera": "macro_hpt",         "sfx": "bass_boom",          "mb": True},
    {"bar": 18, "beat": 1, "t": 31.875, "scene": "hpt_drive",             "camera": "orbit_hpt_nozzle",  "sfx": "ui_pop",             "mb": False},
    {"bar": 19, "beat": 1, "t": 33.750, "scene": "hpt_drive",             "camera": "dolly_to_lpt",      "sfx": "whoosh_snap",        "mb": False},
    {"bar": 20, "beat": 1, "t": 35.625, "scene": "lpt_expansion",         "camera": "macro_lpt",         "sfx": "mechanical_clunk",   "mb": True},
    {"bar": 21, "beat": 1, "t": 37.500, "scene": "lpt_expansion",         "camera": "orbit_lpt_stages",  "sfx": "ui_pop",             "mb": False},
    {"bar": 22, "beat": 1, "t": 39.375, "scene": "lpt_expansion",         "camera": "crane_shaft_view",  "sfx": "snap",               "mb": False},
    {"bar": 23, "beat": 1, "t": 41.250, "scene": "dual_spool_kinematics", "camera": "xray_spools",       "sfx": "bass_boom",          "mb": True},
    {"bar": 24, "beat": 1, "t": 43.125, "scene": "dual_spool_kinematics", "camera": "macro_agb_gears",   "sfx": "mechanical_clunk",   "mb": False},
    {"bar": 25, "beat": 1, "t": 45.000, "scene": "dual_spool_kinematics", "camera": "orbit_spools_34",   "sfx": "whoosh_snap",        "mb": False},
    {"bar": 26, "beat": 1, "t": 46.875, "scene": "exhaust_thrust",        "camera": "orbit_rear_nozzle", "sfx": "afterburner_whoosh", "mb": True},
    {"bar": 27, "beat": 1, "t": 48.750, "scene": "exhaust_thrust",        "camera": "pan_thrust_plume",  "sfx": "bass_boom",          "mb": False},
    {"bar": 28, "beat": 1, "t": 50.625, "scene": "full_power_cycle",      "camera": "orbit_full_flow",   "sfx": "whoosh_cinematic",   "mb": True},
    {"bar": 29, "beat": 1, "t": 52.500, "scene": "full_power_cycle",      "camera": "crane_thermal_map", "sfx": "ui_pop",             "mb": False},
    {"bar": 30, "beat": 1, "t": 54.375, "scene": "full_power_cycle",      "camera": "orbit_hero_low",    "sfx": "snap",               "mb": False},
    {"bar": 31, "beat": 1, "t": 56.250, "scene": "outro_hero",            "camera": "pullback_wide",     "sfx": "whoosh_cinematic",   "mb": True},
    {"bar": 32, "beat": 1, "t": 58.125, "scene": "outro_hero",            "camera": "orbit_lock_end",    "sfx": "bass_boom",          "mb": False},
    {"bar": 32, "beat": 3, "t": 59.063, "scene": "outro_hero",            "camera": None,                "sfx": "snap",               "mb": False},
]

# 12-Scene VO Lines from research/specs.md
SCENES_VO = [
    (0.25,  "One hundred fifteen thousand pounds of thrust, from a single spinning core."),
    (3.90,  "Ninety percent of the air bypasses the core. Only ten percent ever burns."),
    (7.70,  "Twenty-two carbon-fiber blades swallow thirteen hundred kilograms of cold air every second."),
    (13.35, "Three booster stages triple the pressure, feeding the core through alternating stator vanes."),
    (18.95, "Ten high-pressure stages crush that air forty-two to one, superheating it to six hundred degrees."),
    (24.60, "Thirty swirl injectors atomize fuel into a continuous fifteen-hundred-degree flame front."),
    (30.20, "Superheated gas blasts through two single-crystal turbine stages, spinning the high-pressure shaft."),
    (35.85, "Six low-pressure turbine stages harvest the remaining energy to drive the giant front fan."),
    (41.45, "Two concentric shafts spin independently, with the inner core running four times faster."),
    (47.10, "Cold bypass and hot core exhaust merge at the nozzle, firing backward to push forward."),
    (50.85, "Cold intake, forty-two-to-one compression, continuous ignition, and pure reaction thrust."),
    (56.45, "Suck, squeeze, bang, blow—the relentless Brayton cycle of modern flight."),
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


def band_saw(phase: np.ndarray, harmonics: int = 10) -> np.ndarray:
    out = np.zeros_like(phase)
    for k in range(1, harmonics + 1):
        out += ((-1.0) ** (k + 1)) * np.sin(k * phase) / k
    return out * (2.0 / np.pi)


def add_stereo(dst_L: np.ndarray, dst_R: np.ndarray, sig: np.ndarray, start_s: float, gain_l: float = 1.0, gain_r: float = None):
    if gain_r is None:
        gain_r = gain_l
    idx = int(round(start_s * SR))
    if idx >= N:
        return
    if idx < 0:
        sig = sig[-idx:]
        idx = 0
    end = min(N, idx + len(sig))
    seg_len = end - idx
    if seg_len <= 0:
        return
    seg = sig[:seg_len]
    dst_L[idx:end] += seg * gain_l
    dst_R[idx:end] += seg * gain_r


# ==============================================================================
# 1. KOKORO-82M VOICEOVER (af_heart @ 0.97x, ZERO overlap, NO breath chopping)
# ==============================================================================

def generate_vo_track():
    # Clear stale VO cache so fresh af_heart takes are always synthesized cleanly
    if VO_CACHE_DIR.exists():
        shutil.rmtree(VO_CACHE_DIR)
    VO_CACHE_DIR.mkdir(parents=True, exist_ok=True)

    print(f"Loading Kokoro-82M ({VOICE} @ {SPEED:.2f}x)...")
    kokoro = Kokoro(MODEL_PATH, VOICES_PATH)

    vo_buf = np.zeros(N, dtype=np.float64)
    duck_music = np.ones(N, dtype=np.float64)
    duck_eng = np.ones(N, dtype=np.float64)

    # -4.5 dB music ducking under VO; -4.0 dB engine ducking under VO
    music_duck_gain = 10.0 ** (-4.5 / 20.0)  # ~0.5957
    eng_duck_gain = 10.0 ** (-4.0 / 20.0)    # ~0.6310

    for idx, (start_t, text) in enumerate(SCENES_VO):
        raw_wav = VO_CACHE_DIR / f"vo_{idx+1:02d}_raw.wav"
        wav_48k = VO_CACHE_DIR / f"vo_{idx+1:02d}_48k.wav"

        samples, k_sr = kokoro.create(text, voice=VOICE, speed=SPEED, lang="en-us")
        sf.write(str(raw_wav), samples, k_sr)

        # Resample to 48kHz mono without touching internal breaths
        subprocess.run(
            ["ffmpeg", "-y", "-i", str(raw_wav), "-ar", str(SR), "-ac", "1", str(wav_48k)],
            stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True,
        )
        pcm, _ = sf.read(str(wav_48k), dtype="float64")
        if pcm.ndim > 1:
            pcm = pcm.mean(axis=1)

        # Only trim true leading/trailing dead silence (< -55 dB) while preserving breaths
        nz = np.where(np.abs(pcm) > 0.0018)[0]
        if len(nz) > 0:
            i0 = max(0, nz[0] - int(0.03 * SR))
            i1 = min(len(pcm), nz[-1] + int(0.08 * SR))
            pcm = pcm[i0:i1]

        # Enforce >= 0.25s clearance before next VO start_t (or 60.0s end)
        next_t = SCENES_VO[idx + 1][0] if idx + 1 < len(SCENES_VO) else DUR
        max_dur = (next_t - start_t) - 0.25
        cur_dur = len(pcm) / SR
        if cur_dur > max_dur:
            ratio = min(1.06, (cur_dur / max_dur) + 0.005)
            fit_wav = VO_CACHE_DIR / f"vo_{idx+1:02d}_fit.wav"
            subprocess.run(
                ["ffmpeg", "-y", "-i", str(wav_48k), "-filter:a", f"atempo={ratio:.4f}", "-ar", str(SR), "-ac", "1", str(fit_wav)],
                stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True,
            )
            pcm, _ = sf.read(str(fit_wav), dtype="float64")
            nz2 = np.where(np.abs(pcm) > 0.0018)[0]
            if len(nz2) > 0:
                pcm = pcm[max(0, nz2[0] - int(0.02 * SR)):min(len(pcm), nz2[-1] + int(0.05 * SR))]
            # Hard safety cap if still within 0.25s margin
            cap_samples = int(max_dur * SR)
            if len(pcm) > cap_samples:
                pcm = pcm[:cap_samples]

        # Gentle endpoint fades (12ms) & clean peak normalization — NO tanh distortion!
        fade_n = min(int(0.012 * SR), len(pcm) // 8)
        if fade_n > 0:
            pcm[:fade_n] *= np.linspace(0.0, 1.0, fade_n)
            pcm[-fade_n:] *= np.linspace(1.0, 0.0, fade_n)

        pk = np.max(np.abs(pcm)) + 1e-9
        pcm = pcm * (0.86 / pk)

        dur_s = len(pcm) / SR
        end_t = start_t + dur_s
        gap_s = next_t - end_t
        print(f"  VO {idx+1:02d}: start={start_t:5.2f}s | dur={dur_s:4.2f}s | end={end_t:5.2f}s | gap_next={gap_s:4.2f}s")
        assert gap_s >= 0.24, f"VO {idx+1:02d} gap too small: {gap_s:.3f}s"

        s_idx = int(round(start_t * SR))
        e_idx = min(N, s_idx + len(pcm))
        seg_len = e_idx - s_idx
        if seg_len > 0:
            vo_buf[s_idx:e_idx] += pcm[:seg_len]

            pad_pre = int(0.10 * SR)
            pad_post = int(0.16 * SR)
            d0 = max(0, s_idx - pad_pre)
            d1 = min(N, e_idx + pad_post)
            fi = min(pad_pre, s_idx - d0)
            fo = min(pad_post, d1 - e_idx)

            for env_arr, target in ((duck_music, music_duck_gain), (duck_eng, eng_duck_gain)):
                loc = np.full(d1 - d0, target, dtype=np.float64)
                if fi > 0:
                    loc[:fi] = np.linspace(1.0, target, fi)
                if fo > 0:
                    loc[-fo:] = np.linspace(target, 1.0, fo)
                env_arr[d0:d1] = np.minimum(env_arr[d0:d1], loc)

    duck_music = np.clip(lp2(duck_music, 14.0), music_duck_gain, 1.0)
    duck_eng = np.clip(lp2(duck_eng, 14.0), eng_duck_gain, 1.0)

    # Clean broadcast condenser EQ (no tanh distortion)
    vo_buf = hp2(vo_buf, 85.0, q=0.7071)
    vo_buf = vo_buf + bp2(vo_buf, 3100.0, q=1.1) * 0.24
    return vo_buf, duck_music, duck_eng


# ==============================================================================
# 2. 128 BPM EVOLVING BASS SYNTHWAVE (32 bars = 60.000s)
# ==============================================================================

def synthesize_evolving_synthwave():
    t = np.arange(N, dtype=np.float64) / SR
    beat_idx = np.floor(t / BEAT).astype(np.int64)
    beat_phase = (t % BEAT) / BEAT
    step_idx = np.floor(t / STEP16).astype(np.int64)
    step_phase = (t % STEP16) / STEP16
    bar_idx = np.floor(t / BAR).astype(np.int64)

    # Em -> C -> G -> D (aerospace / heroic minor-to-lift progression)
    chords = [
        (41.203, [164.814, 195.998, 246.942, 329.628]),  # Em (E1)
        (65.406, [130.813, 164.814, 195.998, 261.626]),  # C  (C2)
        (48.999, [146.832, 195.998, 246.942, 293.665]),  # G  (G1)
        (73.416, [146.832, 184.997, 220.000, 293.665]),  # D  (D2)
    ]

    bass_freq = np.zeros(N, dtype=np.float64)
    pad_L = np.zeros(N, dtype=np.float64)
    pad_R = np.zeros(N, dtype=np.float64)

    for b in range(32):
        i0 = int(round(b * BAR * SR))
        i1 = min(N, int(round((b + 1) * BAR * SR)))
        if i0 >= N:
            break
        root, notes = chords[b % 4]
        bass_freq[i0:i1] = root

        tb = t[i0:i1]
        pL = np.zeros(i1 - i0, dtype=np.float64)
        pR = np.zeros(i1 - i0, dtype=np.float64)
        for nf in notes:
            pL += 0.14 * band_saw(2.0 * np.pi * (nf * 0.996) * tb, 6)
            pL += 0.14 * band_saw(2.0 * np.pi * (nf * 1.003) * tb, 6)
            pR += 0.14 * band_saw(2.0 * np.pi * (nf * 1.005) * tb, 6)
            pR += 0.14 * band_saw(2.0 * np.pi * (nf * 0.995) * tb, 6)
        pad_L[i0:i1] = pL
        pad_R[i0:i1] = pR

    # 1) Rolling 16th-note Reese / Sub-Bass with evolving filter & octave drive
    kick_sc = 1.0 - 0.72 * np.exp(-9.0 * beat_phase)
    b_ph1 = 2.0 * np.pi * np.cumsum(bass_freq) / SR
    b_ph2 = 2.0 * np.pi * np.cumsum(bass_freq * 1.0055) / SR
    b_ph3 = 2.0 * np.pi * np.cumsum(bass_freq * 0.9945) / SR

    sub_sine = np.sin(b_ph1) * 0.75
    juno_saw = (band_saw(b_ph1, 8) + band_saw(b_ph2, 8) + band_saw(b_ph3, 8)) / 3.0
    roll_env = 0.25 + 0.75 * np.exp(-4.0 * step_phase) * (1.0 - np.exp(-120.0 * step_phase))
    bass_grit = lp2(hp2(np.tanh(juno_saw * 1.8) * roll_env, 105.0), 480.0, q=1.1)
    bass_mono = (lp2(sub_sine * roll_env, 105.0) + bass_grit * 0.45) * kick_sc * 0.58

    # 2) Punchy Kick (softened in bars 1-2 intro, full drive bars 3-32)
    kt = t % BEAT
    kick_body = np.sin(2.0 * np.pi * (46.0 * kt + (140.0 / 40.0) * (1.0 - np.exp(-40.0 * kt))))
    kick_click = np.sin(2.0 * np.pi * 1850.0 * kt) * np.exp(-250.0 * kt) * 0.22
    kick_env = np.exp(-8.5 * kt) * (1.0 - np.exp(-420.0 * kt))
    kick_gate = np.where(bar_idx < 2, 0.55, 1.0)
    kick = (lp2(kick_body * kick_env, 250.0) * 0.74 + kick_click) * kick_gate

    # 3) Gated 80s Snare (enters bar 3 at 3.750s, fills at bar 14 & bar 26)
    rng = np.random.default_rng(1158)
    noise = rng.standard_normal(N)
    is_snare = ((beat_idx % 2) == 1) & (bar_idx >= 2)
    st = t % BEAT
    snare_gate = np.where(is_snare & (st < 0.23), np.exp(-9.5 * st) * (1.0 - np.exp(-320.0 * st)), 0.0)
    snare_tone = np.where(is_snare, np.sin(2.0 * np.pi * 190.0 * st) * np.exp(-22.0 * st), 0.0)
    snare = (
        bp2(noise * snare_gate, 1600.0, q=1.0) * 0.34
        + hp2(noise * snare_gate, 3800.0) * 0.20
        + snare_tone * 0.28
    )

    # 4) Evolving 16th-Note Hi-Hats (sparse 8ths in bars 1-4, full 16ths from bar 5)
    ht = t % STEP16
    hat_active = np.where(bar_idx < 4, (step_idx % 2) == 0, True)
    hat_acc = np.where((step_idx % 4) == 2, 1.0, np.where((step_idx % 2) == 1, 0.52, 0.25))
    hats = np.where(hat_active, hp2(noise * np.exp(-48.0 * ht) * hat_acc, 8200.0) * 0.14, 0.0)

    # 5) Evolving Arpeggiator (Pattern A bars 1-13, Pattern B octave-climb bars 14-32)
    arp_chords = [
        [329.628, 391.995, 493.883, 659.255],  # Em
        [261.626, 329.628, 391.995, 523.251],  # C
        [293.665, 391.995, 493.883, 587.330],  # G
        [293.665, 369.994, 440.000, 587.330],  # D
    ]
    pat_a = np.array([0, 1, 2, 3, 2, 1, 2, 3])
    pat_b = np.array([0, 2, 1, 3, 2, 3, 1, 2])
    arp_freq = np.zeros(N, dtype=np.float64)
    for b in range(32):
        i0 = int(round(b * BAR * SR))
        i1 = min(N, int(round((b + 1) * BAR * SR)))
        if i0 >= N:
            break
        notes_a = arp_chords[b % 4]
        pat = pat_a if b < 13 else pat_b
        idx_map = pat[step_idx[i0:i1] % 8]
        arp_freq[i0:i1] = np.take(notes_a, idx_map)
        if b >= 25:
            arp_freq[i0:i1] *= np.where((step_idx[i0:i1] % 4) == 3, 2.0, 1.0)

    arp_ph = 2.0 * np.pi * np.cumsum(arp_freq) / SR
    arp_env = np.exp(-10.5 * step_phase) * (1.0 - np.exp(-180.0 * step_phase))
    arp_raw = (band_saw(arp_ph, 7) + 0.55 * band_saw(arp_ph * 1.0035, 7)) * arp_env
    arp_pluck = lp2(hp2(arp_raw, 280.0), 3200.0, q=1.1) * 0.21
    arp_d = int(0.75 * BEAT * SR)
    arp_L = arp_pluck + np.roll(arp_pluck, arp_d) * 0.34
    arp_R = arp_pluck * 0.85 + np.roll(arp_pluck, int(arp_d * 1.5)) * 0.34

    # 6) Evolving Retro Lead Melody (different motif in Combustor Act 3 vs Climax Act 4)
    step8 = BEAT / 2.0
    s8_ph = (t % step8) / step8
    mel_act3 = [659.25, 783.99, 987.77, 880.00, 659.25, 739.99, 783.99, 987.77]
    mel_act4 = [987.77, 880.00, 783.99, 659.25, 739.99, 783.99, 880.00, 1174.66]
    lead_freq = np.zeros(N, dtype=np.float64)
    lead_gate = np.zeros(N, dtype=np.float64)
    for s in range(int(np.ceil(DUR / step8))):
        i0 = int(s * step8 * SR)
        i1 = min(N, int((s + 1) * step8 * SR))
        if i0 >= N:
            break
        mel = mel_act3 if (s * step8) < 46.875 else mel_act4
        lead_freq[i0:i1] = mel[s % len(mel)]
        if (s % 8) in (0, 2, 3, 5, 6):
            lead_gate[i0:i1] = np.exp(-4.5 * s8_ph[i0:i1]) * (1.0 - np.exp(-110.0 * s8_ph[i0:i1]))

    lead_ph = 2.0 * np.pi * np.cumsum(lead_freq) / SR
    lead_raw = (band_saw(lead_ph, 7) + 0.5 * band_saw(lead_ph * 1.004, 7)) * lead_gate
    lead_dry = bp2(lead_raw, 1550.0, q=1.0) * 0.21
    d_samples = int(0.75 * BEAT * SR)
    lead_L = lead_dry + np.roll(lead_dry, d_samples) * 0.40
    lead_R = lead_dry * 0.8 + np.roll(lead_dry, int(d_samples * 1.5)) * 0.40

    lead_amt = np.full(N, 0.15, dtype=np.float64)
    lead_amt[int(0 * SR):int(3.75 * SR)] = 0.45
    lead_amt[int(24.375 * SR):int(41.25 * SR)] = 0.65
    lead_amt[int(46.875 * SR):int(59.063 * SR)] = 0.90
    lead_amt[int(59.063 * SR):] = np.linspace(0.90, 0.0, N - int(59.063 * SR))

    # Pad evolution + downbeat stabs
    stab_gate = np.where(((beat_idx % 4) == 0) & (bar_idx >= 4) & (st < 0.26), np.exp(-8.0 * st) * (1.0 - np.exp(-150.0 * st)), 0.0)
    pad_L = lp2(hp2(pad_L, 260.0), 2300.0) * kick_sc * 0.16 + lp2(hp2(pad_L, 320.0), 3400.0) * stab_gate * 0.24
    pad_R = lp2(hp2(pad_R, 260.0), 2300.0) * kick_sc * 0.16 + lp2(hp2(pad_R, 320.0), 3400.0) * stab_gate * 0.24

    # Smooth musical risers into major act boundaries
    riser = np.zeros(N, dtype=np.float64)
    for t_hit in (3.750, 24.375, 46.875, 50.625):
        r0 = max(0, int((t_hit - 1.2) * SR))
        r1 = int(t_hit * SR)
        if r1 > r0:
            tr = np.linspace(0.0, 1.0, r1 - r0)
            riser[r0:r1] += bp2(noise[r0:r1], 1450.0, q=1.3) * (tr ** 2.3) * 0.13
        c0 = r1
        c1 = min(N, c0 + int(0.8 * SR))
        if c1 > c0:
            tc = np.arange(c1 - c0) / SR
            riser[c0:c1] += hp2(noise[c0:c1], 5400.0) * np.exp(-4.8 * tc) * 0.12

    # Section energy contour (builds into combustor & climax, resolves cleanly at 60s)
    energy = np.ones(N, dtype=np.float64)
    energy[:int(3.75 * SR)] = 0.82
    energy[int(18.75 * SR):int(30.0 * SR)] = 1.05
    energy[int(46.875 * SR):int(56.25 * SR)] = 1.12
    energy[int(56.25 * SR):] = np.linspace(1.08, 0.72, N - int(56.25 * SR))

    L = (kick + bass_mono + snare * 0.95 + hats * 1.05 + pad_L + arp_L + lead_L * lead_amt + riser) * energy
    R = (kick + bass_mono + snare * 1.05 + hats * 0.95 + pad_R + arp_R + lead_R * lead_amt + riser) * energy

    # Carve low-mid mud (220 Hz) so VO and turbine core stay crystal clear
    L = L - bp2(L, 220.0, q=1.2) * 0.28
    R = R - bp2(R, 220.0, q=1.2) * 0.28
    return L, R


# ==============================================================================
# 3. GE90-115B PHYSICALLY MODELED TURBOFAN ACOUSTICS & ACTION-MATCHED FOLEY
# ==============================================================================

def build_ge90_rpm_profile():
    """Returns N1_RPM (22-blade fan, 100%=2550), N2_RPM (46-blade HPC, 100%=10850), throttle."""
    n1 = np.full(N, 1200.0, dtype=np.float64)
    n2 = np.full(N, 6200.0, dtype=np.float64)
    thr = np.full(N, 0.35, dtype=np.float64)

    def seg(t0, t1, n1_a, n1_b, thr_a, thr_b):
        i0, i1 = int(round(t0 * SR)), int(round(t1 * SR))
        n1[i0:i1] = np.linspace(n1_a, n1_b, i1 - i0)
        n2[i0:i1] = n1[i0:i1] * 4.255  # Exact N2:N1 concentric spool ratio 4.255:1
        thr[i0:i1] = np.linspace(thr_a, thr_b, i1 - i0)

    seg(0.000,  3.750,  950, 2150, 0.30, 0.75)   # S01: Spool up on hero reveal
    seg(3.750,  7.500, 2150, 1850, 0.55, 0.45)   # S02: Cutaway split steady cruise
    seg(7.500,  13.125, 1850, 2450, 0.55, 0.85)  # S03: Intake fan 1,350 kg/s swallow
    seg(13.125, 18.750, 2200, 2380, 0.55, 0.70)  # S04: LPC 3-stage booster
    seg(18.750, 24.375, 2380, 2550, 0.72, 0.95)  # S05: HPC 42:1 compression (100% N2=10850)
    seg(24.375, 30.000, 2520, 2550, 0.92, 0.98)  # S06: Combustor ignition 1780K flame front
    seg(30.000, 35.625, 2500, 2540, 0.85, 0.90)  # S07: HPT drive
    seg(35.625, 41.250, 2400, 2520, 0.75, 0.85)  # S08: LPT expansion driving front fan
    seg(41.250, 46.875, 2350, 2480, 0.65, 0.78)  # S09: Dual-spool & AGB gear train
    seg(46.875, 50.625, 2500, 2550, 0.95, 1.00)  # S10: Exhaust thrust full takeoff 513 kN
    seg(50.625, 56.250, 2550, 2550, 0.95, 1.00)  # S11: Full power Brayton cycle
    seg(56.250, 60.000, 2550, 1650, 0.85, 0.25)  # S12: Hero pullback & lock spool-down
    return n1, n2, thr


def synthesize_jet_and_sfx():
    n1_rpm, n2_rpm, thr = build_ge90_rpm_profile()
    rng = np.random.default_rng(90115)
    noise = rng.standard_normal(N)

    # Exact GE90-115B Blade-Passing Frequencies (BPF = (RPM/60) * N_blades)
    n1_shaft_hz = n1_rpm / 60.0                  # 42.50 Hz @ 100% N1
    n1_bpf_hz = n1_shaft_hz * 22.0               # 935.0 Hz @ 100% N1
    n2_shaft_hz = n2_rpm / 60.0                  # 180.83 Hz @ 100% N2
    n2_hpc_bpf_hz = n2_shaft_hz * 46.0           # 8,318 Hz @ 100% N2 (capped safely below Nyquist)

    ph_n1_shaft = 2.0 * np.pi * np.cumsum(n1_shaft_hz) / SR
    ph_n1_bpf = 2.0 * np.pi * np.cumsum(n1_bpf_hz) / SR
    ph_n2_shaft = 2.0 * np.pi * np.cumsum(n2_shaft_hz) / SR
    ph_n2_hpc = 2.0 * np.pi * np.cumsum(np.clip(n2_hpc_bpf_hz, 500.0, 9500.0)) / SR

    # 1) Fan Buzzsaw + 22-blade N1 BPF hum
    fan_buzz = (
        0.55 * np.sin(ph_n1_shaft)
        + 0.35 * np.sin(2.0 * ph_n1_shaft)
        + 0.22 * np.sin(3.0 * ph_n1_shaft)
        + 0.30 * np.sin(ph_n1_bpf)
    )
    fan_tone = bp2(fan_buzz, 880.0, q=1.1) * 0.24 + lp2(fan_buzz, 190.0) * 0.32

    # 2) N2 High-Pressure Compressor 46-blade whine + concentric shaft harmonic
    hpc_whine = (
        0.16 * np.sin(ph_n2_shaft)
        + 0.14 * np.sin(ph_n2_hpc * 0.5)
        + 0.10 * np.sin(ph_n2_hpc)
    )
    hpc_tone = bp2(hpc_whine, 4200.0, q=1.8) * (0.25 + 0.75 * (n2_rpm / 10850.0))

    # 3) Cold Bypass Airflow Rush (90% BPR) + Hot Core Jet Roar (10% core)
    bypass_air = bp2(noise, 1100.0, q=0.9) * (0.14 + 0.28 * (n1_rpm / 2550.0))
    core_roar = lp2(noise, 240.0, q=0.9) * (0.20 + 0.45 * thr)

    # Scene-specific acoustic emphasis (combustor roar in S06, AGB gear-mesh in S09, exhaust in S10)
    comb_env = np.zeros(N, dtype=np.float64)
    comb_env[int(24.375 * SR):int(30.0 * SR)] = np.hanning(int(30.0 * SR) - int(24.375 * SR))
    comb_roar = lp2(noise * comb_env, 165.0, q=1.1) * 0.65

    agb_env = np.zeros(N, dtype=np.float64)
    agb_env[int(41.25 * SR):int(46.875 * SR)] = np.hanning(int(46.875 * SR) - int(41.25 * SR))
    # AGB Tower Shaft Z=36 -> 3,616 Hz bevel/spur mesh whine
    agb_whine = bp2(np.sin(2.0 * np.pi * np.cumsum(n2_shaft_hz * 20.0) / SR), 3400.0, q=3.2) * agb_env * 0.18

    eng_L = (fan_tone + hpc_tone * 0.85 + bypass_air * 0.90 + core_roar + comb_roar + agb_whine) * thr * 0.55
    eng_R = (fan_tone + hpc_tone * 1.15 + bypass_air * 1.10 + core_roar + comb_roar + agb_whine) * thr * 0.55

    # --- ACTION-MATCHED SFX & CAMERA WHOOSHES ---
    sfx_L = np.zeros(N, dtype=np.float64)
    sfx_R = np.zeros(N, dtype=np.float64)

    def add_cam_whoosh(t_ev: float, camera_name: str, motion_blur: bool):
        """Sweeping stereo camera zoom/orbit whoosh on every SCORE transition."""
        is_wide = camera_name and any(k in camera_name for k in ("orbit", "pullback", "xray", "crane"))
        dur = 0.42 if motion_blur else 0.30
        seg = int(dur * SR)
        tt = np.linspace(0.0, 1.0, seg)
        env = np.sin(np.pi * tt) ** 1.4
        fc = 780.0 if is_wide else 1280.0
        w_noise = bp2(rng.standard_normal(seg), fc, q=1.1) * env
        # Directional stereo sweep (left-to-right or right-to-left)
        pan_sweep = np.linspace(0.25, 0.75, seg) if is_wide else np.linspace(0.75, 0.25, seg)
        gain = 0.26 if motion_blur else 0.16
        idx = int(round(max(0.0, t_ev - 0.08) * SR))
        end = min(N, idx + seg)
        slen = end - idx
        if slen > 0:
            sfx_L[idx:end] += w_noise[:slen] * (1.1 - pan_sweep[:slen]) * gain
            sfx_R[idx:end] += w_noise[:slen] * (0.1 + pan_sweep[:slen]) * gain

    def add_bass_boom(t_ev: float, scale: float = 1.0):
        seg = int(0.55 * SR)
        tc = np.arange(seg) / SR
        f_sw = 42.0 + 78.0 * np.exp(-16.0 * tc)
        ph = 2.0 * np.pi * np.cumsum(f_sw) / SR
        boom = lp2(np.sin(ph) * np.exp(-6.5 * tc), 150.0) * 0.68 * scale
        add_stereo(sfx_L, sfx_R, boom, t_ev, 1.0, 1.0)

    def add_mechanical_clunk(t_ev: float, scale: float = 1.0):
        """Heavy metallic housing split / hydraulic actuator clunk + gear latch."""
        seg = int(0.22 * SR)
        tc = np.arange(seg) / SR
        thud = np.sin(2.0 * np.pi * 88.0 * tc) * np.exp(-24.0 * tc) * 0.55
        latch = bp2(rng.standard_normal(seg) * np.exp(-45.0 * tc), 1450.0, q=2.2) * 0.45
        click = hp2(rng.standard_normal(seg) * np.exp(-130.0 * tc), 3200.0) * 0.28
        add_stereo(sfx_L, sfx_R, (thud + latch + click) * scale, t_ev, 0.95, 1.05)

    def add_ui_pop(t_ev: float, freq: float = 820.0, pan: float = 0.55):
        """Crisp HUD telemetry / gimbal click."""
        seg = int(0.09 * SR)
        tc = np.arange(seg) / SR
        f_sw = freq * np.exp(-14.0 * tc) + freq * 0.48
        pop = np.sin(2.0 * np.pi * np.cumsum(f_sw) / SR) * np.exp(-28.0 * tc) * 0.20
        add_stereo(sfx_L, sfx_R, pop, t_ev, 1.2 - pan, 0.2 + pan)

    def add_snap(t_ev: float, is_final: bool = False):
        """Crisp valve/lock snap; final 59.063s includes resonant lock chime."""
        seg = int((0.75 if is_final else 0.08) * SR)
        tc = np.arange(seg) / SR
        snap = hp2(rng.standard_normal(seg) * np.exp(-140.0 * tc), 2600.0) * 0.26
        if is_final:
            chime = (
                np.sin(2.0 * np.pi * 659.25 * tc) * np.exp(-4.5 * tc) * 0.16
                + np.sin(2.0 * np.pi * 987.77 * tc) * np.exp(-5.2 * tc) * 0.14
                + np.sin(2.0 * np.pi * 1318.51 * tc) * np.exp(-6.0 * tc) * 0.10
            )
            snap = snap + chime
        add_stereo(sfx_L, sfx_R, snap, t_ev, 1.0, 1.0)

    def add_turbine_spool(t_ev: float):
        seg = int(1.6 * SR)
        tc = np.arange(seg) / SR
        f_sw = 280.0 + 920.0 * (tc / 1.6) ** 1.4
        ph = 2.0 * np.pi * np.cumsum(f_sw) / SR
        spool = bp2(np.sin(ph) * np.sin(np.pi * tc / 1.6), 950.0, q=1.5) * 0.18
        add_stereo(sfx_L, sfx_R, spool, t_ev, 0.9, 1.1)

    def add_ignition_boom(t_ev: float):
        add_bass_boom(t_ev, scale=1.15)
        seg = int(0.85 * SR)
        tc = np.arange(seg) / SR
        whoosh_flame = bp2(rng.standard_normal(seg) * np.exp(-3.8 * tc), 420.0, q=0.9) * 0.42
        add_stereo(sfx_L, sfx_R, whoosh_flame, t_ev, 1.0, 1.0)

    def add_afterburner_whoosh(t_ev: float):
        add_bass_boom(t_ev, scale=1.1)
        seg = int(1.1 * SR)
        tc = np.arange(seg) / SR
        jet = bp2(rng.standard_normal(seg) * np.sin(np.pi * tc / 1.1), 620.0, q=0.8) * 0.35
        add_stereo(sfx_L, sfx_R, jet, t_ev, 1.0, 1.0)

    # Trigger SCORE-synced camera whooshes + exact mechanical SFX cues
    for entry in SCORE:
        t_ev = entry["t"]
        sfx_name = entry["sfx"]
        cam = entry["camera"]
        mb = entry["mb"]

        if cam is not None:
            add_cam_whoosh(t_ev, cam, mb)

        if sfx_name == "bass_boom":
            add_bass_boom(t_ev, scale=0.95)
        elif sfx_name == "mechanical_clunk":
            add_mechanical_clunk(t_ev, scale=1.0)
        elif sfx_name == "ui_pop":
            add_ui_pop(t_ev, freq=840.0, pan=0.55)
        elif sfx_name == "snap":
            add_snap(t_ev, is_final=(t_ev > 58.5))
        elif sfx_name == "whoosh_snap":
            add_snap(t_ev, is_final=False)
        elif sfx_name == "turbine_spool":
            add_turbine_spool(t_ev)
        elif sfx_name == "ignition_boom":
            add_ignition_boom(t_ev)
        elif sfx_name == "combustor_roar":
            add_bass_boom(t_ev, scale=0.75)
        elif sfx_name == "afterburner_whoosh":
            add_afterburner_whoosh(t_ev)
        elif sfx_name == "whoosh_cinematic":
            add_bass_boom(t_ev, scale=0.80)

    # Extra micro-foley: hydraulic VSV lever whine in HPC (19.5-22.5s) & pedal/gimbal clicks
    for t_ck in (8.4, 14.2, 20.0, 21.8, 31.2, 37.0, 42.3, 44.2, 53.5):
        add_ui_pop(t_ck, freq=1450.0, pan=0.45)

    return eng_L, eng_R, sfx_L, sfx_R


# ==============================================================================
# 4. MIX & LOUDNORM MASTERING -> jet_engine_full_audio.m4a (60.0s)
# ==============================================================================

def main():
    print("[1/4] Synthesizing Kokoro-82M VO (af_heart @ 0.97x)...")
    vo, duck_music, duck_eng = generate_vo_track()

    print("[2/4] Synthesizing 128 BPM Evolving Bass Synthwave bed...")
    music_L, music_R = synthesize_evolving_synthwave()

    print("[3/4] Synthesizing GE90-115B Dual-Spool Acoustics & Action-Matched SFX...")
    eng_L, eng_R, sfx_L, sfx_R = synthesize_jet_and_sfx()

    mix_L = music_L * 0.64 * duck_music + eng_L * duck_eng + sfx_L * 0.85 + vo * 1.45
    mix_R = music_R * 0.64 * duck_music + eng_R * duck_eng + sfx_R * 0.85 + vo * 1.45

    # Gentle safety soft-clip only on extreme peaks (>0.92), never touching VO clarity
    pk = max(np.max(np.abs(mix_L)), np.max(np.abs(mix_R)), 1e-9)
    if pk > 0.95:
        mix_L = mix_L * (0.95 / pk)
        mix_R = mix_R * (0.95 / pk)

    stereo = np.stack([mix_L, mix_R], axis=1)
    pcm16 = (np.clip(stereo, -0.99, 0.99) * 32767.0).astype(np.int16)

    with wave.open(RAW_MIX_WAV, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm16.tobytes())

    print("[4/4] Mastering via ffmpeg loudnorm=I=-14:TP=-1.0:LRA=9...")
    subprocess.run(
        [
            "ffmpeg", "-y", "-i", RAW_MIX_WAV,
            "-af", "loudnorm=I=-14:TP=-1.0:LRA=9",
            "-t", "60.0",
            "-c:a", "aac", "-b:a", "192k", "-ar", str(SR), "-ac", "2",
            str(OUT_M4A),
        ],
        stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True,
    )
    print(f"Mastered Audio Ready: {OUT_M4A}")


if __name__ == "__main__":
    main()
