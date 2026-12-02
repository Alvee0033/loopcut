#!/usr/bin/env python3
"""
Turbofan Jet Engine — 60.0s Full Sound Design & Pure NumPy Causal FFT DSP
- VOICEOVER: OFF (per specs.md & turbofan_engine_score.js)
- Pure NumPy causal FFT DSP (lp2, hp2, bp2 — ZERO scipy)
- 128 BPM evolving non-repetitive engineering synthwave underscore
- Action-matched intense SFX from SCORE_DATA (add_cam_whoosh on every SCORE camera transition + physical foley)
- Mastered via ffmpeg loudnorm=I=-14:TP=-1.0:LRA=9 -> turbofan_engine_full_audio.m4a (60.0s)
"""

import subprocess
import wave
from pathlib import Path
import numpy as np

OUT_DIR = Path("/home/alvee/Desktop/video_studio/3d_explainers/projects/turbofan_engine")
OUT_WAV = "/tmp/turbofan_engine_premaster.wav"
OUT_M4A = OUT_DIR / "turbofan_engine_full_audio.m4a"

SR = 48000
DURATION = 60.0
N_SAMPLES = int(SR * DURATION)

BPM = 128.0
BEAT_SEC = 60.0 / BPM        # 0.46875 s
BAR_SEC = BEAT_SEC * 4.0     # 1.875 s
SIXTEENTH_SEC = BEAT_SEC / 4.0

# Mirrored verbatim from turbofan_engine_score.js
SCORE_DATA = [
    # Scene 1: Intro Wide + Cutaway Reveal (0.000 - 3.750s | Bars 1-2)
    {"bar": 1,  "beat": 1, "t": 0.000,  "scene": "intro_wide",         "camera": "orbit_wide",       "sfx": "whoosh_cinematic"},
    {"bar": 1,  "beat": 3, "t": 0.938,  "scene": "title_slam",         "camera": None,               "sfx": "bass_boom"},
    {"bar": 2,  "beat": 1, "t": 1.875,  "scene": "cutaway_open",       "camera": "macro_zoom_front", "sfx": "cad_lock_impact"},
    {"bar": 2,  "beat": 3, "t": 2.813,  "scene": "cutaway_open",       "camera": None,               "sfx": "pneumatic_hiss"},

    # Scene 2: Wide-Chord Fan Intake (3.750 - 7.500s | Bars 3-4)
    {"bar": 3,  "beat": 1, "t": 3.750,  "scene": "fan_intake",         "camera": "front_3q_fan",     "sfx": "n1_spool_whine"},
    {"bar": 4,  "beat": 1, "t": 5.625,  "scene": "fan_intake",         "camera": "orbit_left_fan",   "sfx": "airflow_rush"},
    {"bar": 4,  "beat": 3, "t": 6.563,  "scene": "fan_intake",         "camera": None,               "sfx": "ui_pop"},

    # Scene 3: 9:1 Bypass Airflow Split (7.500 - 13.125s | Bars 5-7)
    {"bar": 5,  "beat": 1, "t": 7.500,  "scene": "bypass_split",       "camera": "side_section",     "sfx": "whoosh_snap"},
    {"bar": 6,  "beat": 1, "t": 9.375,  "scene": "bypass_split",       "camera": "crane_up_duct",    "sfx": "bypass_rush_deep"},
    {"bar": 7,  "beat": 1, "t": 11.250, "scene": "bypass_split",       "camera": "orbit_right",      "sfx": "snap"},

    # Scene 4: 3-Stage LPC Booster (13.125 - 16.875s | Bars 8-9)
    {"bar": 8,  "beat": 1, "t": 13.125, "scene": "lpc_booster",        "camera": "macro_lpc",        "sfx": "compressor_click"},
    {"bar": 9,  "beat": 1, "t": 15.000, "scene": "lpc_booster",        "camera": "pan_core_aft",     "sfx": "mechanical_clunk"},

    # Scene 5: 10-Stage HPC 40:1 Compression (16.875 - 22.500s | Bars 10-12)
    {"bar": 10, "beat": 1, "t": 16.875, "scene": "hpc_compression",    "camera": "macro_hpc",        "sfx": "n2_spool_whine"},
    {"bar": 11, "beat": 1, "t": 18.750, "scene": "hpc_compression",    "camera": "crane_sweep_hpc",  "sfx": "compressor_riser"},
    {"bar": 12, "beat": 1, "t": 20.625, "scene": "hpc_compression",    "camera": "orbit_left_hpc",   "sfx": "cad_lock_impact"},

    # Scene 6: Annular Combustor Ignition (22.500 - 28.125s | Bars 13-15)
    {"bar": 13, "beat": 1, "t": 22.500, "scene": "combustor_ignition", "camera": "macro_combustor",  "sfx": "combustor_ignite"},
    {"bar": 14, "beat": 1, "t": 24.375, "scene": "combustor_ignition", "camera": "orbit_combustor",  "sfx": "combustor_roar"},
    {"bar": 15, "beat": 1, "t": 26.250, "scene": "combustor_ignition", "camera": "crane_up_flame",   "sfx": "bass_boom"},

    # Scene 7: 2-Stage HP Turbine (28.125 - 33.750s | Bars 16-18)
    {"bar": 16, "beat": 1, "t": 28.125, "scene": "hpt_extraction",     "camera": "macro_hpt",        "sfx": "whoosh_snap"},
    {"bar": 17, "beat": 1, "t": 30.000, "scene": "hpt_extraction",     "camera": "orbit_right_hpt",  "sfx": "n2_spool_whine"},
    {"bar": 18, "beat": 1, "t": 31.875, "scene": "hpt_extraction",     "camera": "pan_shaft_n2",     "sfx": "snap"},

    # Scene 8: 5-Stage LP Turbine (33.750 - 39.375s | Bars 19-21)
    {"bar": 19, "beat": 1, "t": 33.750, "scene": "lpt_extraction",     "camera": "macro_lpt",        "sfx": "whoosh_cinematic"},
    {"bar": 20, "beat": 1, "t": 35.625, "scene": "lpt_extraction",     "camera": "crane_sweep_lpt",  "sfx": "n1_spool_whine"},
    {"bar": 21, "beat": 1, "t": 37.500, "scene": "lpt_extraction",     "camera": "orbit_left_lpt",   "sfx": "mechanical_clunk"},

    # Scene 9: Coaxial Twin-Spool Kinematics (39.375 - 45.000s | Bars 22-24)
    {"bar": 22, "beat": 1, "t": 39.375, "scene": "twin_spool_coaxial", "camera": "xray_shafts",      "sfx": "bass_boom"},
    {"bar": 23, "beat": 1, "t": 41.250, "scene": "twin_spool_coaxial", "camera": "orbit_wide_shaft", "sfx": "dual_spool_sync"},
    {"bar": 24, "beat": 1, "t": 43.125, "scene": "twin_spool_coaxial", "camera": "pan_n1_n2",        "sfx": "ui_pop"},

    # Scene 10: Concentric Exhaust & 125 kN Thrust (45.000 - 50.625s | Bars 25-27)
    {"bar": 25, "beat": 1, "t": 45.000, "scene": "nozzle_thrust",      "camera": "rear_3q_nozzle",   "sfx": "jet_thrust_roar"},
    {"bar": 26, "beat": 1, "t": 46.875, "scene": "nozzle_thrust",      "camera": "crane_aft_wide",   "sfx": "bypass_rush_deep"},
    {"bar": 27, "beat": 1, "t": 48.750, "scene": "nozzle_thrust",      "camera": "orbit_right_aft",  "sfx": "whoosh_snap"},

    # Scene 11: Full Exploded CAD Assembly (50.625 - 56.250s | Bars 28-30)
    {"bar": 28, "beat": 1, "t": 50.625, "scene": "exploded_cad",       "camera": "iso_exploded",     "sfx": "pneumatic_explode"},
    {"bar": 29, "beat": 1, "t": 52.500, "scene": "exploded_cad",       "camera": "orbit_exploded",   "sfx": "cad_callout_chime"},
    {"bar": 30, "beat": 1, "t": 54.375, "scene": "exploded_cad",       "camera": "crane_up_iso",     "sfx": "compressor_click"},

    # Scene 12: Pneumatic Reassembly & Telemetry Lock (56.250 - 60.000s | Bars 31-32)
    {"bar": 31, "beat": 1, "t": 56.250, "scene": "outro_reassembly",   "camera": "orbit_wide_hero",  "sfx": "cad_lock_impact"},
    {"bar": 31, "beat": 3, "t": 57.188, "scene": "outro_reassembly",   "camera": None,               "sfx": "whoosh_cinematic"},
    {"bar": 32, "beat": 1, "t": 58.125, "scene": "end_card",           "camera": "hero_lock_front",  "sfx": "bass_boom"},
]


# ==============================================================================
# PURE NUMPY CAUSAL FFT DSP (lp2, hp2, bp2) — ZERO SCIPY
# ==============================================================================

def _biquad_ir(b0: float, b1: float, b2: float, a1: float, a2: float, n_ir: int = 4096) -> np.ndarray:
    """Compute causal impulse response of a second-order IIR biquad via IFFT."""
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
    """Linear causal FFT convolution with zero phase wrap-around."""
    nx = len(x)
    nir = len(ir)
    n_fft = 1 << int(np.ceil(np.log2(nx + nir - 1)))
    X = np.fft.rfft(x.astype(np.float64), n=n_fft)
    H = np.fft.rfft(ir, n=n_fft)
    return np.fft.irfft(X * H, n=n_fft)[:nx].astype(np.float32)


def lp2(x: np.ndarray, fc: float, q: float = 0.70710678) -> np.ndarray:
    """2nd-order Butterworth/RBJ low-pass filter using causal FFT convolution."""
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
    """2nd-order RBJ high-pass filter using causal FFT convolution."""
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


def bp2(x: np.ndarray, fc: float, q: float = 1.8) -> np.ndarray:
    """2nd-order RBJ band-pass filter using causal FFT convolution."""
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


def midi_to_hz(m: float) -> float:
    return 440.0 * (2.0 ** ((m - 69.0) / 12.0))


def band_saw(freq: np.ndarray | float, n: int, harmonics: int = 10, phase0: float = 0.0) -> np.ndarray:
    """Band-limited additive sawtooth oscillator (zero aliasing)."""
    if np.ndim(freq) == 0:
        ph = 2.0 * np.pi * ((phase0 + np.arange(n, dtype=np.float64) * (float(freq) / SR)) % 1.0)
    else:
        ph = 2.0 * np.pi * ((phase0 + np.cumsum(freq / SR)) % 1.0)
    out = np.zeros(n, dtype=np.float64)
    for k in range(1, harmonics + 1):
        out += ((-1.0) ** (k + 1)) * np.sin(k * ph) / k
    return (out * (2.0 / np.pi)).astype(np.float32)


def sin_env(n: int, power: float = 1.0) -> np.ndarray:
    """Safe non-negative sine window envelope (prevents float32 negative-zero NaN)."""
    t = np.linspace(0.0, 1.0, n, dtype=np.float64)
    return (np.maximum(0.0, np.sin(np.pi * t)) ** power).astype(np.float32)


def resample_linear(x: np.ndarray, src_sr: int, dst_sr: int) -> np.ndarray:
    if src_sr == dst_sr:
        return x.astype(np.float32)
    n_out = int(round(len(x) * dst_sr / src_sr))
    t_in = np.linspace(0.0, 1.0, len(x), endpoint=False)
    t_out = np.linspace(0.0, 1.0, n_out, endpoint=False)
    return np.interp(t_out, t_in, x).astype(np.float32)


# ==============================================================================
# 1. EVOLVING 128 BPM ENGINEERING SYNTHWAVE UNDERSCORE (32 BARS, NON-REPETITIVE)
# ==============================================================================

def build_music_bed() -> np.ndarray:
    """Build 60.0s evolving 128 BPM engineering synthwave bed in D minor."""
    rng = np.random.default_rng(128)
    bed = np.zeros((N_SAMPLES, 2), dtype=np.float32)

    # 4-chord progression (Dm -> Bb -> C -> Am) shifting every 2 bars
    chords = [
        (38, [62, 65, 69, 72]),  # Dm7
        (34, [58, 62, 65, 69]),  # Bbmaj7
        (36, [60, 64, 67, 71]),  # Cmaj7
        (33, [57, 60, 64, 67]),  # Am7
    ]

    t_all = np.arange(N_SAMPLES, dtype=np.float64) / SR
    beat_idx_all = t_all / BEAT_SEC
    bar_idx_all = (beat_idx_all // 4).astype(int)
    chord_idx_all = (bar_idx_all // 2) % 4
    bass_hz = np.array([midi_to_hz(chords[c][0]) for c in chord_idx_all], dtype=np.float64)

    # Section energy curve across 32 bars (intro -> fan/bypass -> HPC/combustor -> HPT/LPT -> exhaust -> outro)
    energy = np.ones(N_SAMPLES, dtype=np.float32)
    energy[bar_idx_all < 2] = 0.55
    energy[(bar_idx_all >= 2) & (bar_idx_all < 12)] = 0.80
    energy[(bar_idx_all >= 12) & (bar_idx_all < 20)] = 0.96
    energy[(bar_idx_all >= 20) & (bar_idx_all < 28)] = 1.00
    energy[bar_idx_all >= 28] = 0.72

    # 1) Rolling Reese / Juno sub-bass
    reese_l = band_saw(bass_hz * 0.9965, N_SAMPLES, harmonics=8, phase0=0.0)
    reese_r = band_saw(bass_hz * 1.0035, N_SAMPLES, harmonics=8, phase0=0.31)
    sub_sine = np.sin(2.0 * np.pi * np.cumsum(bass_hz / SR)).astype(np.float32)

    step16_pos = (t_all / SIXTEENTH_SEC) % 1.0
    pulse_gate = (0.42 + 0.58 * np.exp(-step16_pos * 3.6)).astype(np.float32)
    bass_l = lp2(reese_l * 0.28 + sub_sine * 0.34, 420.0, q=0.8) * pulse_gate
    bass_r = lp2(reese_r * 0.28 + sub_sine * 0.34, 420.0, q=0.8) * pulse_gate

    # Sidechain duck on every quarter-note beat (4-on-the-floor pump)
    beat_pos = beat_idx_all % 1.0
    sc_env = (0.38 + 0.62 * np.minimum(1.0, beat_pos / 0.24)).astype(np.float32)
    bed[:, 0] += bass_l * sc_env * 0.36
    bed[:, 1] += bass_r * sc_env * 0.36

    # 2) Wide evolving stereo synth pads (octave-shifted in combustor/turbine act)
    pad_l = np.zeros(N_SAMPLES, dtype=np.float32)
    pad_r = np.zeros(N_SAMPLES, dtype=np.float32)
    for b in range(0, 32, 2):
        t0 = b * BAR_SEC
        i0 = int(round(t0 * SR))
        i1 = min(N_SAMPLES, int(round((b + 2) * BAR_SEC * SR)))
        if i1 <= i0:
            continue
        nn = i1 - i0
        _, notes = chords[(b // 2) % 4]
        oct_shift = 12 if (12 <= b < 28) else 0
        pl = np.zeros(nn, dtype=np.float32)
        pr = np.zeros(nn, dtype=np.float32)
        for ni, m in enumerate(notes):
            hz = midi_to_hz(m + oct_shift)
            pl += band_saw(hz * (0.996 + 0.001 * ni), nn, harmonics=6, phase0=0.13 * ni)
            pr += band_saw(hz * (1.004 - 0.001 * ni), nn, harmonics=6, phase0=0.47 * ni)
        env = sin_env(nn, 0.45)
        pad_l[i0:i1] += pl * env * 0.048
        pad_r[i0:i1] += pr * env * 0.048

    pad_l = lp2(hp2(pad_l, 220.0), 2100.0)
    pad_r = lp2(hp2(pad_r, 220.0), 2100.0)
    bed[:, 0] += pad_l * sc_env * energy
    bed[:, 1] += pad_r * sc_env * energy

    # 3) Evolving 16th-note clockwork arp (pattern mutates per 8-bar act)
    arp_l = np.zeros(N_SAMPLES, dtype=np.float32)
    arp_r = np.zeros(N_SAMPLES, dtype=np.float32)
    n_16 = int(DURATION / SIXTEENTH_SEC)
    for s in range(n_16):
        bar = s // 16
        if bar >= 30:
            continue
        step = s % 16
        # Sparse intro, full groove mid, syncopated climax
        if bar < 2 and step % 2 == 1:
            continue
        _, notes = chords[(bar // 2) % 4]
        if bar < 12:
            pat = [0, 1, 2, 3, 2, 1, 0, 2]
        elif bar < 22:
            pat = [0, 2, 3, 1, 3, 2, 1, 3]
        else:
            pat = [3, 2, 1, 0, 2, 3, 1, 2]
        note_m = notes[pat[step % 8]] + (12 if (bar % 4 == 3 and step >= 12) else 0)
        hz = midi_to_hz(note_m)
        n_note = int(SIXTEENTH_SEC * 0.90 * SR)
        tt = np.arange(n_note, dtype=np.float64) / SR
        sig = (
            0.55 * np.sin(2.0 * np.pi * hz * tt)
            + 0.45 * band_saw(hz, n_note, harmonics=5)
        ).astype(np.float32) * np.exp(-tt * 14.0).astype(np.float32)
        pan = 0.30 if (step % 2 == 0) else 0.70
        idx = int(round(s * SIXTEENTH_SEC * SR))
        end = min(N_SAMPLES, idx + n_note)
        ln = end - idx
        if ln > 0:
            arp_l[idx:end] += sig[:ln] * (1.1 - pan) * 0.040
            arp_r[idx:end] += sig[:ln] * (0.1 + pan) * 0.040

    bed[:, 0] += lp2(arp_l, 3400.0) * energy
    bed[:, 1] += lp2(arp_r, 3400.0) * energy

    # 4) Drums: punchy 128 BPM kick + gated snare (bars 2..29) + crisp 16th hats
    kick_n = int(0.22 * SR)
    tk = np.arange(kick_n, dtype=np.float64) / SR
    kf = 128.0 * np.exp(-tk * 30.0) + 46.0
    kick = np.sin(2.0 * np.pi * np.cumsum(kf / SR)).astype(np.float32) * np.exp(-tk * 13.5).astype(np.float32)
    kick += lp2(rng.normal(0, 1, kick_n).astype(np.float32), 1100.0) * np.exp(-tk * 85.0).astype(np.float32) * 0.25

    snare_n = int(0.18 * SR)
    ts = np.arange(snare_n, dtype=np.float64) / SR
    snare = (
        bp2(rng.normal(0, 1, snare_n).astype(np.float32), 1850.0, q=0.9) * 0.75
        + np.sin(2.0 * np.pi * 185.0 * ts).astype(np.float32) * np.exp(-ts * 24.0).astype(np.float32) * 0.5
    ) * np.exp(-ts * 17.0).astype(np.float32)

    hat_n = int(0.055 * SR)
    th = np.arange(hat_n, dtype=np.float64) / SR
    hat = hp2(rng.normal(0, 1, hat_n).astype(np.float32), 7800.0) * np.exp(-th * 75.0).astype(np.float32)

    for b in range(int(DURATION / BEAT_SEC)):
        bar = b // 4
        if bar >= 30:
            continue
        t_b = b * BEAT_SEC
        add_stereo(bed, kick, t_b, 0.26, 0.26)
        if bar >= 2 and (b % 4 in (1, 3)):
            add_stereo(bed, snare, t_b, 0.14, 0.14)
        if bar >= 2:
            for sub in range(4):
                g_h = 0.055 if sub == 2 else 0.032
                add_stereo(bed, hat, t_b + sub * SIXTEENTH_SEC, g_h, g_h * 0.9)

    # Fade in 0.15s and smooth tail out 0.6s
    f_in = int(0.15 * SR)
    f_out = int(0.60 * SR)
    bed[:f_in] *= np.linspace(0.0, 1.0, f_in, dtype=np.float32)[:, None]
    bed[-f_out:] *= np.linspace(1.0, 0.0, f_out, dtype=np.float32)[:, None]
    return bed


# ==============================================================================
# 2. ACTION-MATCHED PHYSICAL FOLEY & CAMERA WHOOSHES (FROM SCORE_DATA)
# ==============================================================================

def build_sfx_layer() -> np.ndarray:
    """Synthesize all SCORE_DATA transitions and physical turbofan foley via Pure NumPy FFT DSP."""
    rng = np.random.default_rng(401)
    sfx = np.zeros((N_SAMPLES, 2), dtype=np.float32)

    def add_cam_whoosh(t_s: float, dur: float = 0.34, gain: float = 0.24, pan: float = 0.5):
        n = int(dur * SR)
        env = sin_env(n, 1.4)
        noise = rng.normal(0, 1, n).astype(np.float32)
        air = bp2(noise, 980.0, q=1.0) * 0.65 + hp2(noise, 2400.0) * 0.20
        air *= env
        add_stereo(sfx, air, t_s, gain * (1.2 - pan), gain * (0.2 + pan))

    def whoosh_cinematic(t_s: float):
        add_cam_whoosh(t_s, dur=0.46, gain=0.28, pan=0.5)
        n = int(0.45 * SR)
        tt = np.arange(n, dtype=np.float64) / SR
        sub = np.sin(2.0 * np.pi * np.cumsum((90.0 * np.exp(-tt * 6.0) + 42.0) / SR)).astype(np.float32)
        add_stereo(sfx, sub * np.exp(-tt * 6.5).astype(np.float32), t_s, 0.20, 0.20)

    def whoosh_snap(t_s: float):
        add_cam_whoosh(t_s, dur=0.24, gain=0.26, pan=0.45)
        snap(t_s + 0.04)

    def bass_boom(t_s: float, gain: float = 0.36):
        n = int(0.68 * SR)
        tb = np.arange(n, dtype=np.float64) / SR
        f_sw = 112.0 * np.exp(-tb * 5.2) + 36.0
        boom = np.sin(2.0 * np.pi * np.cumsum(f_sw / SR)).astype(np.float32)
        boom *= np.exp(-tb * 4.5).astype(np.float32)
        add_stereo(sfx, boom, t_s, gain, gain)

    def cad_lock_impact(t_s: float):
        n = int(0.38 * SR)
        tt = np.arange(n, dtype=np.float64) / SR
        thud = np.sin(2.0 * np.pi * np.cumsum((160.0 * np.exp(-tt * 18.0) + 52.0) / SR)).astype(np.float32)
        thud *= np.exp(-tt * 12.0).astype(np.float32)
        chime = (
            0.55 * np.sin(2.0 * np.pi * 1480.0 * tt)
            + 0.45 * np.sin(2.0 * np.pi * 2220.0 * tt)
        ).astype(np.float32) * np.exp(-tt * 14.0).astype(np.float32)
        add_stereo(sfx, thud * 0.32 + chime * 0.14, t_s, 1.0, 0.92)

    def pneumatic_hiss(t_s: float):
        n = int(0.42 * SR)
        tt = np.arange(n, dtype=np.float64) / SR
        noise = rng.normal(0, 1, n).astype(np.float32)
        hiss = bp2(noise, 4600.0, q=1.1) * 0.55 + hp2(noise, 6800.0) * 0.35
        env = np.minimum(1.0, tt / 0.025) * np.exp(-tt * 7.5)
        add_stereo(sfx, hiss * env.astype(np.float32), t_s, 0.18, 0.22)

    def n1_spool_whine(t_s: float):
        """N1 LP Spool: 53.33 Hz shaft + 960 Hz Fan BPF harmonic sweep."""
        n = int(1.35 * SR)
        tt = np.arange(n, dtype=np.float64) / SR
        f_bpf = 680.0 + 280.0 * (1.0 - np.exp(-tt * 2.2))  # sweeps up to 960 Hz
        f_shaft = 53.33 * (f_bpf / 960.0)
        whine = (
            0.55 * np.sin(2.0 * np.pi * np.cumsum(f_bpf / SR))
            + 0.25 * np.sin(2.0 * np.pi * np.cumsum(f_bpf * 2.0 / SR))
            + 0.35 * np.sin(2.0 * np.pi * np.cumsum(f_shaft / SR))
        ).astype(np.float32)
        env = sin_env(n, 0.7)
        add_stereo(sfx, whine * env, t_s, 0.16, 0.14)

    def n2_spool_whine(t_s: float):
        """N2 HP Spool: 191.67 Hz shaft + 3.45 kHz / 6.9 kHz sheen."""
        n = int(1.30 * SR)
        tt = np.arange(n, dtype=np.float64) / SR
        f_h = 2600.0 + 850.0 * (1.0 - np.exp(-tt * 2.5))
        whine = (
            0.50 * np.sin(2.0 * np.pi * np.cumsum(f_h / SR))
            + 0.25 * np.sin(2.0 * np.pi * np.cumsum(f_h * 2.0 / SR))
            + 0.30 * np.sin(2.0 * np.pi * 191.67 * tt)
        ).astype(np.float32)
        env = sin_env(n, 0.7)
        add_stereo(sfx, whine * env, t_s, 0.13, 0.15)

    def airflow_rush(t_s: float):
        n = int(1.10 * SR)
        noise = rng.normal(0, 1, n).astype(np.float32)
        rush = bp2(noise, 820.0, q=0.85) * 0.75 + lp2(noise, 450.0) * 0.45
        env = sin_env(n, 0.85)
        add_stereo(sfx, rush * env, t_s, 0.22, 0.20)

    def bypass_rush_deep(t_s: float):
        n = int(1.35 * SR)
        noise = rng.normal(0, 1, n).astype(np.float32)
        deep = lp2(noise, 380.0, q=0.8) * 0.85 + bp2(noise, 180.0, q=1.1) * 0.65
        env = sin_env(n, 0.75)
        add_stereo(sfx, deep * env, t_s, 0.26, 0.26)

    def compressor_click(t_s: float):
        """Multi-stage blade-passing gear/ratchet ticks."""
        for k in range(5):
            n = int(0.035 * SR)
            tt = np.arange(n, dtype=np.float64) / SR
            tick = bp2(rng.normal(0, 1, n).astype(np.float32), 2600.0 + k * 240.0, q=2.2)
            tick += np.sin(2.0 * np.pi * (1100.0 + k * 140.0) * tt).astype(np.float32) * 0.4
            tick *= np.exp(-tt * 140.0).astype(np.float32)
            pan = 0.35 if k % 2 == 0 else 0.65
            add_stereo(sfx, tick, t_s + k * 0.085, 0.18 * (1.1 - pan), 0.18 * (0.1 + pan))

    def compressor_riser(t_s: float):
        n = int(1.65 * SR)
        tt = np.arange(n, dtype=np.float64) / SR
        f_sw = 420.0 * np.exp(tt * 1.45)
        sig = (
            0.55 * np.sin(2.0 * np.pi * np.cumsum(f_sw / SR))
            + 0.30 * bp2(rng.normal(0, 1, n).astype(np.float32), 1800.0, q=1.2)
        ).astype(np.float32)
        env = (tt / 1.65).astype(np.float32) ** 1.3
        env[-int(0.08 * SR):] *= np.linspace(1.0, 0.0, int(0.08 * SR), dtype=np.float32)
        add_stereo(sfx, sig * env, t_s, 0.18, 0.18)

    def combustor_ignite(t_s: float):
        n = int(0.75 * SR)
        tt = np.arange(n, dtype=np.float64) / SR
        spark = hp2(rng.normal(0, 1, int(0.04 * SR)).astype(np.float32), 3800.0)
        spark *= np.exp(-np.arange(len(spark)) / (SR * 0.008)).astype(np.float32)
        add_stereo(sfx, spark, t_s, 0.25, 0.25)
        roar = lp2(rng.normal(0, 1, n).astype(np.float32), 540.0) * np.exp(-tt * 3.8).astype(np.float32)
        add_stereo(sfx, roar, t_s + 0.02, 0.32, 0.32)

    def combustor_roar(t_s: float):
        n = int(1.50 * SR)
        noise = rng.normal(0, 1, n).astype(np.float32)
        roar = lp2(noise, 460.0) * 0.8 + bp2(noise, 240.0, q=1.0) * 0.55
        env = sin_env(n, 0.65)
        add_stereo(sfx, roar * env, t_s, 0.28, 0.28)

    def dual_spool_sync(t_s: float):
        n = int(1.20 * SR)
        tt = np.arange(n, dtype=np.float64) / SR
        s1 = np.sin(2.0 * np.pi * 960.0 * tt) * 0.45
        s2 = np.sin(2.0 * np.pi * 1916.7 * tt) * 0.35
        env = sin_env(n, 0.7)
        add_stereo(sfx, (s1 + s2).astype(np.float32) * env, t_s, 0.15, 0.13)
        add_stereo(sfx, (s2 - s1 * 0.3).astype(np.float32) * env, t_s, 0.13, 0.15)

    def jet_thrust_roar(t_s: float):
        n = int(1.85 * SR)
        tt = np.linspace(0.0, 1.0, n, dtype=np.float32)
        noise = rng.normal(0, 1, n).astype(np.float32)
        sub = lp2(noise, 260.0) * 0.90
        shear = bp2(noise, 1400.0, q=0.9) * 0.45
        env = sin_env(n, 0.6) * (0.7 + 0.3 * np.exp(-tt * 3.0))
        add_stereo(sfx, (sub + shear) * env, t_s, 0.30, 0.30)

    def pneumatic_explode(t_s: float):
        pneumatic_hiss(t_s)
        for k in range(7):
            cad_callout_chime(t_s + 0.05 + k * 0.07, freq=880.0 + k * 110.0, gain=0.09)

    def cad_callout_chime(t_s: float, freq: float = 1320.0, gain: float = 0.13):
        n = int(0.32 * SR)
        tt = np.arange(n, dtype=np.float64) / SR
        sig = (
            0.65 * np.sin(2.0 * np.pi * freq * tt)
            + 0.35 * np.sin(2.0 * np.pi * freq * 1.5 * tt)
        ).astype(np.float32) * np.exp(-tt * 12.0).astype(np.float32)
        add_stereo(sfx, sig, t_s, gain, gain * 0.9)

    def mechanical_clunk(t_s: float):
        n = int(0.14 * SR)
        tt = np.arange(n, dtype=np.float64) / SR
        body = np.sin(2.0 * np.pi * np.cumsum((240.0 * np.exp(-tt * 28.0) + 75.0) / SR)).astype(np.float32)
        body *= np.exp(-tt * 22.0).astype(np.float32)
        clink = bp2(rng.normal(0, 1, n).astype(np.float32), 2100.0, q=2.5) * np.exp(-tt * 45.0).astype(np.float32)
        add_stereo(sfx, body * 0.28 + clink * 0.16, t_s, 1.0, 0.95)

    def snap(t_s: float):
        n = int(0.06 * SR)
        tt = np.arange(n, dtype=np.float64) / SR
        sig = hp2(rng.normal(0, 1, n).astype(np.float32), 2400.0) * np.exp(-tt * 95.0).astype(np.float32)
        add_stereo(sfx, sig, t_s, 0.22, 0.22)

    def ui_pop(t_s: float, freq: float = 840.0, gain: float = 0.15):
        n = int(0.10 * SR)
        tt = np.arange(n, dtype=np.float64) / SR
        f_sw = freq * np.exp(-tt * 14.0) + freq * 0.45
        sig = np.sin(2.0 * np.pi * np.cumsum(f_sw / SR)).astype(np.float32) * np.exp(-tt * 28.0).astype(np.float32)
        add_stereo(sfx, sig, t_s, gain, gain * 0.92)

    sfx_dispatch = {
        "whoosh_cinematic": whoosh_cinematic,
        "whoosh_snap": whoosh_snap,
        "bass_boom": bass_boom,
        "cad_lock_impact": cad_lock_impact,
        "pneumatic_hiss": pneumatic_hiss,
        "n1_spool_whine": n1_spool_whine,
        "n2_spool_whine": n2_spool_whine,
        "airflow_rush": airflow_rush,
        "bypass_rush_deep": bypass_rush_deep,
        "compressor_click": compressor_click,
        "compressor_riser": compressor_riser,
        "combustor_ignite": combustor_ignite,
        "combustor_roar": combustor_roar,
        "dual_spool_sync": dual_spool_sync,
        "jet_thrust_roar": jet_thrust_roar,
        "pneumatic_explode": pneumatic_explode,
        "cad_callout_chime": cad_callout_chime,
        "mechanical_clunk": mechanical_clunk,
        "snap": snap,
        "ui_pop": ui_pop,
    }

    # Trigger add_cam_whoosh on every SCORE_DATA camera transition + mapped physical foley
    for idx, ev in enumerate(SCORE_DATA):
        t_ev = ev["t"]
        if ev["camera"] is not None:
            pan = 0.35 + 0.30 * ((idx % 3) / 2.0)
            add_cam_whoosh(t_ev, dur=0.28, gain=0.16, pan=pan)
        fn = sfx_dispatch.get(ev["sfx"])
        if fn is not None:
            fn(t_ev)

    return sfx


# ==============================================================================
# 3. VOICEOVER: OFF | MUSIC BED + INTENSE SFX + LOUDNORM MASTERING
# ==============================================================================

def main():
    print("Generating Turbofan Engine audio (VOICEOVER: OFF | MUSIC: ON | SFX: INTENSE)...")
    bed = build_music_bed()
    sfx = build_sfx_layer()

    # Subtle dynamic ducking of music bed under intense SFX transients
    sfx_env = np.max(np.abs(sfx), axis=1)
    win = np.hanning(int(SR * 0.09))
    win /= win.sum()
    sfx_env_smooth = np.convolve(sfx_env, win, mode="same").astype(np.float32)
    duck = np.clip(1.0 - 0.35 * np.clip(sfx_env_smooth / 0.35, 0.0, 1.0), 0.65, 1.0).astype(np.float32)

    # Clean linear sum with headroom scaling
    mix = bed * duck[:, None] + sfx * 0.92
    peak = float(np.max(np.abs(mix)))
    if peak > 0.96:
        mix *= 0.96 / peak

    pcm16 = (np.clip(mix, -1.0, 1.0) * 32767.0).astype(np.int16)
    with wave.open(OUT_WAV, "w") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm16.tobytes())

    subprocess.run(
        [
            "ffmpeg", "-y", "-i", OUT_WAV,
            "-af", "loudnorm=I=-14:TP=-1.0:LRA=9",
            "-c:a", "aac", "-b:a", "192k",
            str(OUT_M4A),
        ],
        capture_output=True,
        check=True,
    )
    print(f"Mastered Audio Ready: {OUT_M4A}")


if __name__ == "__main__":
    main()
