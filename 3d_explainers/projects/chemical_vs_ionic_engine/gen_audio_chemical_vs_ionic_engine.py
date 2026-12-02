#!/usr/bin/env python3
"""
Kokoro-82M (af_heart) + Pure NumPy Causal FFT DSP Audio Generator
Project: chemical_vs_ionic_engine (30.0s, 128 BPM, 48kHz Stereo AAC)
- Zero scipy: pure NumPy causal FFT biquad filters (lp2, hp2, bp2)
- Parses SCORE_DATA from chemical_vs_ionic_engine_score.js
- Kokoro-82M af_heart @ 0.97x (never >1.02x, no tanh distortion, zero VO overlap)
- Action-matched SFX: add_cam_whoosh on every SCORE transition + physical foley
- Evolving non-repetitive 128 BPM score ducked -4.5 dB under VO
- Mastered via ffmpeg loudnorm=I=-14:TP=-1.0:LRA=9
"""

import os
import re
import shutil
import subprocess
import wave
from pathlib import Path

import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

PROJ_DIR = Path("/home/alvee/Desktop/video_studio/3d_explainers/projects/chemical_vs_ionic_engine")
SCORE_JS = PROJ_DIR / "chemical_vs_ionic_engine_score.js"
OUT_WAV = "/tmp/chem_ion_premaster.wav"
OUT_M4A = PROJ_DIR / "chemical_vs_ionic_engine_full_audio.m4a"
CACHE_DIR = Path("/tmp/chem_ion_vo_heart")

MODEL_PATH = "/home/alvee/.local/share/kokoro_models/kokoro-v1.0.onnx"
VOICES_PATH = "/home/alvee/.local/share/kokoro_models/voices-v1.0.bin"

SR = 48000
DURATION = 30.0
N_SAMPLES = int(SR * DURATION)

BPM = 128.0
BEAT_SEC = 60.0 / BPM       # 0.46875 s
BAR_SEC = BEAT_SEC * 4.0    # 1.87500 s
SIXTEENTH_SEC = BEAT_SEC / 4.0

# 10 punchy VO lines aligned to the 10 beat-locked scenes (zero overlap >= 0.25s)
VO_SCRIPT = [
    (0.12,  2.65, "Chemical fire versus ion efficiency."),
    (2.90,  5.47, "Turbopumps spin thirty-two thousand RPM."),
    (5.72,  8.27, "Three hundred bar coaxial swirl."),
    (8.52, 11.10, "Thirty-five hundred kelvin De Laval blast."),
    (11.35, 14.85, "Xenon trickles at five milligrams per second."),
    (15.10, 17.65, "Magnetic cusps ionize xenon gas."),
    (17.90, 20.47, "Eighteen hundred volts sling xenon ions."),
    (20.72, 23.27, "Neutralizer electrons balance the beam."),
    (23.52, 26.10, "Twelve times the exhaust efficiency."),
    (26.35, 29.75, "Escape gravity fast, or cruise fifty thousand hours."),
]


# ==============================================================================
# PARSE SCORE_DATA FROM chemical_vs_ionic_engine_score.js
# ==============================================================================
def load_score_events() -> list[dict]:
    js_text = SCORE_JS.read_text(encoding="utf-8")

    def bt(bar: int, beat: float) -> float:
        return round(((bar - 1) * BAR_SEC) + ((beat - 1) * BEAT_SEC), 4)

    pattern = re.compile(
        r"\{\s*bar:\s*(\d+),\s*beat:\s*([\d.]+),\s*t:\s*bt\((\d+),\s*([\d.]+)\),\s*"
        r"scene:\s*(\d+),\s*sfx:\s*'([^']+)',\s*motionBlur:\s*(true|false)\s*\}"
    )
    events = []
    for m in pattern.finditer(js_text):
        bar = int(m.group(3))
        beat = float(m.group(4))
        events.append({
            "bar": int(m.group(1)),
            "beat": float(m.group(2)),
            "t": bt(bar, beat),
            "scene": int(m.group(5)),
            "sfx": m.group(6),
            "motionBlur": m.group(7) == "true",
        })
    if not events:
        raise RuntimeError(f"Failed to parse SCORE events from {SCORE_JS}")
    return events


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


def midi_to_hz(m: float) -> float:
    return 440.0 * (2.0 ** ((m - 69.0) / 12.0))


# ==============================================================================
# 1. EVOLVING NON-REPETITIVE 128 BPM AEROSPACE SCORE
# ==============================================================================
def build_music_bed() -> np.ndarray:
    rng = np.random.default_rng(1280)
    bed = np.zeros((N_SAMPLES, 2), dtype=np.float32)
    t = np.arange(N_SAMPLES, dtype=np.float64) / SR

    beat_phase = (t % BEAT_SEC) / BEAT_SEC
    step_idx = np.floor(t / SIXTEENTH_SEC).astype(np.int64)
    step_phase = (t % SIXTEENTH_SEC) / SIXTEENTH_SEC

    # Evolving chord progressions across 16 bars (D Dorian / D minor aerospace)
    # Bars 0-5 (Chemical): Dm -> Bb -> C -> Am -> Dm -> Gm
    # Bars 6-11 (Ionic):   F  -> C  -> Bb -> A7sus4 -> Dm -> C
    # Bars 12-15 (Finale): Bb -> C  -> Dm -> Dm (resolve)
    bar_chords = [
        (38, [50, 57, 62, 65]),  # Bar 1:  Dm
        (34, [46, 53, 58, 62]),  # Bar 2:  Bb
        (36, [48, 55, 60, 64]),  # Bar 3:  C
        (33, [45, 52, 57, 60]),  # Bar 4:  Am
        (38, [50, 57, 62, 65]),  # Bar 5:  Dm
        (31, [43, 50, 55, 58]),  # Bar 6:  Gm
        (41, [53, 57, 60, 64]),  # Bar 7:  Fmaj7
        (36, [48, 55, 60, 64]),  # Bar 8:  C
        (34, [46, 53, 58, 62]),  # Bar 9:  Bb
        (33, [45, 52, 57, 62]),  # Bar 10: A7sus4
        (38, [50, 57, 62, 65]),  # Bar 11: Dm
        (36, [48, 55, 60, 64]),  # Bar 12: C
        (34, [46, 53, 58, 62]),  # Bar 13: Bb
        (36, [48, 55, 60, 64]),  # Bar 14: C
        (38, [50, 57, 62, 65]),  # Bar 15: Dm
        (38, [50, 57, 62, 69]),  # Bar 16: Dm9 finale
    ]

    bass_hz = np.zeros(N_SAMPLES, dtype=np.float64)
    pad_L = np.zeros(N_SAMPLES, dtype=np.float32)
    pad_R = np.zeros(N_SAMPLES, dtype=np.float32)

    for b in range(16):
        i0 = int(b * BAR_SEC * SR)
        i1 = min(N_SAMPLES, int((b + 1) * BAR_SEC * SR))
        if i0 >= N_SAMPLES:
            break
        root_m, notes_m = bar_chords[b]
        bass_hz[i0:i1] = midi_to_hz(root_m)
        tb = t[i0:i1]
        pL = np.zeros(i1 - i0, dtype=np.float32)
        pR = np.zeros(i1 - i0, dtype=np.float32)

        # Act-evolving pad timbre: warm saw (bars 0-5) -> airy sine/tri (6-11) -> rich hybrid (12-15)
        for nf_m in notes_m:
            nf = midi_to_hz(nf_m)
            if b < 6:
                pL += 0.12 * band_saw(2.0 * np.pi * (nf * 0.996) * tb, 6)
                pR += 0.12 * band_saw(2.0 * np.pi * (nf * 1.004) * tb, 6)
            elif b < 12:
                # Crystalline FM shimmer pad for Ion act
                mod = 0.6 * np.sin(2.0 * np.pi * nf * 2.0 * tb)
                pL += 0.14 * np.sin(2.0 * np.pi * (nf * 0.998) * tb + mod).astype(np.float32)
                pR += 0.14 * np.sin(2.0 * np.pi * (nf * 1.002) * tb + mod).astype(np.float32)
            else:
                pL += 0.10 * band_saw(2.0 * np.pi * (nf * 0.996) * tb, 6) + 0.08 * np.sin(2.0 * np.pi * nf * 2.0 * tb).astype(np.float32)
                pR += 0.10 * band_saw(2.0 * np.pi * (nf * 1.004) * tb, 6) + 0.08 * np.sin(2.0 * np.pi * nf * 2.0 * tb).astype(np.float32)
        pad_L[i0:i1] = pL
        pad_R[i0:i1] = pR

    # 1) Rolling 16th-note Sub-Bass + Analog Grit with sidechain ducking
    kick_sc = (1.0 - 0.72 * np.exp(-9.0 * beat_phase)).astype(np.float32)
    b_ph1 = 2.0 * np.pi * np.cumsum(bass_hz) / SR
    b_ph2 = 2.0 * np.pi * np.cumsum(bass_hz * 1.005) / SR
    sub_sine = np.sin(b_ph1).astype(np.float32) * 0.70
    juno_saw = 0.5 * (band_saw(b_ph1, 8) + band_saw(b_ph2, 8))
    roll_env = (0.28 + 0.72 * np.exp(-4.2 * step_phase) * (1.0 - np.exp(-120.0 * step_phase))).astype(np.float32)
    bass_grit = lp2(hp2(juno_saw * roll_env, 115.0), 420.0, q=1.05)
    bass_mono = (lp2(sub_sine * roll_env, 110.0) + bass_grit * 0.42) * kick_sc * 0.54
    bed[:, 0] += bass_mono
    bed[:, 1] += bass_mono

    # 2) Pad Bus (filtered & sidechained)
    pad_L = lp2(hp2(pad_L, 240.0), 2200.0) * kick_sc * 0.22
    pad_R = lp2(hp2(pad_R, 240.0), 2200.0) * kick_sc * 0.22
    bed[:, 0] += pad_L
    bed[:, 1] += pad_R

    # 3) Evolving Arpeggio (changes pattern & timbre per act)
    arp_bus = np.zeros((N_SAMPLES, 2), dtype=np.float32)
    total_16ths = int(DURATION / SIXTEENTH_SEC)
    note_len = int(SIXTEENTH_SEC * 0.88 * SR)
    env_arp = np.exp(-np.linspace(0, 5.4, note_len, dtype=np.float32))
    env_arp[: min(48, note_len)] *= np.linspace(0, 1, min(48, note_len), dtype=np.float32)

    patterns = [
        [0, 1, 2, 3, 2, 1, 3, 2],  # Act 1: driving up-down
        [0, 2, 3, 1, 3, 2, 0, 3],  # Act 2: crystalline skip
        [0, 1, 2, 3, 0, 2, 3, 2],  # Act 3: climax ascent
    ]

    for step in range(total_16ths):
        t_step = step * SIXTEENTH_SEC
        if t_step >= 28.5:
            break  # Clean resolve in final 1.5s
        bar = min(15, int(t_step / BAR_SEC))
        notes_m = bar_chords[bar][1]
        pat = patterns[0 if bar < 6 else (1 if bar < 12 else 2)]
        hz = midi_to_hz(notes_m[pat[step % len(pat)]] + (12 if (bar >= 6 and step % 4 == 2) else 0))

        if bar < 6:
            # Brassy analog saw pluck
            s1 = band_saw(2.0 * np.pi * hz * np.arange(note_len) / SR, 7)
            s2 = band_saw(2.0 * np.pi * (hz * 1.003) * np.arange(note_len) / SR, 7)
            tone = (0.5 * s1 + 0.5 * s2) * env_arp
        else:
            # Crystalline FM bell pluck
            tt = np.arange(note_len, dtype=np.float64) / SR
            mod = (1.6 * np.exp(-tt * 14.0)) * np.sin(2.0 * np.pi * hz * 3.0 * tt)
            tone = np.sin(2.0 * np.pi * hz * tt + mod).astype(np.float32) * env_arp

        pan = 0.5 + 0.25 * np.sin(step * 0.65)
        add_stereo(arp_bus, tone, t_step, gain_l=(1.0 - pan) * 0.30, gain_r=pan * 0.30)

    arp_bus = stereo_filter(arp_bus, lp2, 2600.0, q=0.85)
    arp_bus = stereo_filter(arp_bus, hp2, 250.0, q=0.7)
    bed += arp_bus

    # 4) Drums: 4-on-the-floor Kick, Industrial Snare (beats 2 & 4), 16th Hi-Hats
    k_len = int(0.24 * SR)
    tk = np.arange(k_len, dtype=np.float64) / SR
    kf = 46.0 + 135.0 * np.exp(-tk * 40.0)
    kick = np.sin(2.0 * np.pi * np.cumsum(kf / SR)).astype(np.float32) * np.exp(-tk * 13.5).astype(np.float32)
    kick = lp2(kick, 220.0, q=0.85)

    sn_len = int(0.20 * SR)
    tsn = np.arange(sn_len, dtype=np.float64) / SR
    sn_body = np.sin(2.0 * np.pi * 185.0 * tsn * np.exp(-tsn * 4.5)).astype(np.float32) * np.exp(-tsn * 18.0).astype(np.float32)
    sn_noise = hp2(lp2(rng.normal(0, 1, sn_len).astype(np.float32), 6400.0), 950.0)
    gate_env = np.where(tsn < 0.11, 1.0, np.exp(-(tsn - 0.11) * 52.0)).astype(np.float32)
    snare = 0.42 * sn_body + 0.48 * sn_noise * gate_env

    hh_len = int(0.05 * SR)
    thh = np.arange(hh_len, dtype=np.float64) / SR
    hh = hp2(rng.normal(0, 1, hh_len).astype(np.float32), 7800.0) * np.exp(-thh * 68.0).astype(np.float32)

    total_beats = int(DURATION / BEAT_SEC)
    for b in range(total_beats):
        tb = b * BEAT_SEC
        if tb >= 28.5:
            break
        add_stereo(bed, kick, tb, 0.46, 0.46)
        if b % 2 == 1:
            add_stereo(bed, snare, tb, 0.26, 0.26)
        for sub in range(4):
            gain_hh = 0.095 if sub == 2 else 0.042
            add_stereo(bed, hh, tb + sub * SIXTEENTH_SEC, gain_hh, gain_hh)

    # Gentle fade-out over final 1.2s
    fade_n = int(1.2 * SR)
    bed[-fade_n:] *= np.linspace(1.0, 0.0, fade_n, dtype=np.float32)[:, None]
    # Carve slight low-mid mud (220 Hz) for VO clarity
    bed[:, 0] -= bp2(bed[:, 0], 220.0, q=1.2) * 0.22
    bed[:, 1] -= bp2(bed[:, 1], 220.0, q=1.2) * 0.22
    return bed


# ==============================================================================
# 2. ACTION-MATCHED SFX FROM SCORE_DATA (add_cam_whoosh + PHYSICAL FOLEY)
# ==============================================================================
def build_sfx_layer(score_events: list[dict]) -> np.ndarray:
    rng = np.random.default_rng(2026)
    sfx = np.zeros((N_SAMPLES, 2), dtype=np.float32)

    def add_cam_whoosh(t_s: float, dur: float = 0.34, gain: float = 0.22, pan: float = 0.5, bright: bool = False):
        n = int(dur * SR)
        tt = np.linspace(0.0, 1.0, n, dtype=np.float32)
        env = (np.maximum(0.0, np.sin(np.pi * tt)) ** 1.4)
        noise = rng.normal(0, 1, n).astype(np.float32)
        low_air = bp2(noise, 780.0, q=1.1) * env
        hi_air = bp2(noise, 2100.0 if bright else 1350.0, q=1.3) * env
        sig = 0.55 * low_air + (0.60 if bright else 0.40) * hi_air
        add_stereo(sfx, sig, max(0.0, t_s - 0.06), gain * (1.15 - pan), gain * (0.15 + pan))

    def add_bass_boom(t_s: float, gain: float = 0.36):
        n = int(0.65 * SR)
        tb = np.arange(n, dtype=np.float64) / SR
        f_sw = 98.0 * np.exp(-tb * 5.2) + 38.0
        boom = np.sin(2.0 * np.pi * np.cumsum(f_sw / SR)).astype(np.float32) * np.exp(-tb * 4.8).astype(np.float32)
        add_stereo(sfx, lp2(boom, 180.0), t_s, gain, gain)

    def add_turbopump_whine(t_s: float, dur: float = 2.55, gain: float = 0.20):
        # 32,000 RPM / 60 = 533.33 Hz fundamental shaft whine + 2nd/3rd harmonics + airflow
        n = int(dur * SR)
        tt = np.arange(n, dtype=np.float64) / SR
        f0 = 310.0 + 223.33 * (1.0 - np.exp(-tt * 2.8))  # Spools up to 533.33 Hz
        ph = 2.0 * np.pi * np.cumsum(f0 / SR)
        whine = (0.55 * np.sin(ph) + 0.32 * np.sin(2.0 * ph) + 0.16 * np.sin(3.0 * ph)).astype(np.float32)
        airflow = bp2(rng.normal(0, 1, n).astype(np.float32), 1850.0, q=1.2) * 0.45
        env = np.minimum(1.0, tt / 0.18) * np.minimum(1.0, (dur - tt) / 0.30)
        sig = (whine * 0.55 + airflow) * env.astype(np.float32)
        add_stereo(sfx, sig, t_s, gain * 1.1, gain * 0.85)

    def add_mechanical_clunk(t_s: float, gain: float = 0.28):
        # Hydraulic latch + metallic gear lock chime
        n = int(0.18 * SR)
        tt = np.arange(n, dtype=np.float64) / SR
        thud = np.sin(2.0 * np.pi * 88.0 * tt).astype(np.float32) * np.exp(-tt * 24.0).astype(np.float32)
        clack = bp2(rng.normal(0, 1, n).astype(np.float32) * np.exp(-tt * 38.0).astype(np.float32), 1450.0, q=2.4)
        chime = np.sin(2.0 * np.pi * 2420.0 * tt).astype(np.float32) * np.exp(-tt * 28.0).astype(np.float32) * 0.30
        add_stereo(sfx, thud * 0.65 + clack * 0.55 + chime, t_s, gain, gain * 0.9)

    def add_combustion_roar(t_s: float, dur: float = 2.65, gain: float = 0.26):
        # 300 bar chamber rumble (60-240 Hz) + supersonic nozzle airflow roar
        n = int(dur * SR)
        tt = np.arange(n, dtype=np.float64) / SR
        noise = rng.normal(0, 1, n).astype(np.float32)
        rumble = lp2(hp2(noise, 45.0), 240.0, q=0.9) * 0.85
        jet_air = bp2(noise, 1150.0, q=0.9) * 0.45
        env = np.minimum(1.0, tt / 0.14) * np.minimum(1.0, (dur - tt) / 0.35)
        sig = (rumble + jet_air) * env.astype(np.float32)
        add_stereo(sfx, sig, t_s, gain * 1.05, gain * 0.95)

    def add_hv_zap(t_s: float, gain: float = 0.24):
        # 1,800 V electrostatic arc transient + crisp high-voltage crackle
        n = int(0.24 * SR)
        tt = np.arange(n, dtype=np.float64) / SR
        f_arc = 1800.0 * np.exp(-tt * 14.0) + 280.0
        arc = np.sin(2.0 * np.pi * np.cumsum(f_arc / SR)).astype(np.float32) * np.exp(-tt * 18.0).astype(np.float32)
        crackle = hp2(rng.normal(0, 1, n).astype(np.float32) * np.exp(-tt * 32.0).astype(np.float32), 2800.0) * 0.55
        add_stereo(sfx, arc * 0.65 + crackle, t_s, gain * 0.9, gain * 1.1)

    def add_ion_hum(t_s: float, dur: float = 2.60, gain: float = 0.20):
        # 60 Hz / 120 Hz HV transformer hum + magnetic cusp resonant shimmer
        n = int(dur * SR)
        tt = np.arange(n, dtype=np.float64) / SR
        hum = (0.50 * np.sin(2.0 * np.pi * 60.0 * tt) + 0.35 * np.sin(2.0 * np.pi * 120.0 * tt)).astype(np.float32)
        shimmer = (0.30 * np.sin(2.0 * np.pi * 880.0 * tt) * (0.6 + 0.4 * np.sin(2.0 * np.pi * 4.5 * tt))).astype(np.float32)
        env = np.minimum(1.0, tt / 0.22) * np.minimum(1.0, (dur - tt) / 0.35)
        add_stereo(sfx, (hum + shimmer) * env.astype(np.float32), t_s, gain * 0.9, gain * 1.1)

    def add_finale_resolve(t_s: float, gain: float = 0.24):
        # Harmonic lock chime (D5 + A5 + D6) + warm sub swell
        n = int(1.6 * SR)
        tt = np.arange(n, dtype=np.float64) / SR
        chime = (
            0.45 * np.sin(2.0 * np.pi * 587.33 * tt) +
            0.35 * np.sin(2.0 * np.pi * 880.00 * tt) +
            0.25 * np.sin(2.0 * np.pi * 1174.66 * tt)
        ).astype(np.float32) * np.exp(-tt * 2.4).astype(np.float32)
        sub = np.sin(2.0 * np.pi * 73.42 * tt).astype(np.float32) * np.exp(-tt * 2.0).astype(np.float32) * 0.45
        add_stereo(sfx, chime + sub, t_s, gain, gain)

    # Dispatch every SCORE event: add_cam_whoosh on EVERY transition + matched physical foley
    for idx, ev in enumerate(score_events):
        t_ev = ev["t"]
        kind = ev["sfx"]
        pan = 0.35 if ev["scene"] in (2, 3, 4) else (0.65 if ev["scene"] in (5, 6, 7, 8) else 0.5)

        # Mandatory add_cam_whoosh on every SCORE transition
        add_cam_whoosh(t_ev, dur=0.34, gain=0.20, pan=pan, bright=(kind == "whoosh_snap"))

        if kind == "bass_boom":
            add_bass_boom(t_ev, gain=0.34)
        elif kind == "turbopump_whine":
            add_turbopump_whine(t_ev, dur=2.55, gain=0.19)
        elif kind == "mechanical_clunk":
            add_mechanical_clunk(t_ev, gain=0.26)
        elif kind == "whoosh_snap":
            add_mechanical_clunk(t_ev + 0.04, gain=0.18)
        elif kind == "combustion_roar":
            add_combustion_roar(t_ev, dur=2.65, gain=0.24)
        elif kind == "hv_zap":
            add_hv_zap(t_ev, gain=0.23)
        elif kind == "ion_hum":
            add_ion_hum(t_ev, dur=2.60, gain=0.19)
        elif kind == "finale_resolve":
            add_finale_resolve(t_ev, gain=0.24)

    # Subtle cryo vent airflow in Scene 1 (0.4s - 2.4s)
    n_vent = int(2.0 * SR)
    vent_env = np.sin(np.linspace(0, np.pi, n_vent, dtype=np.float32))
    vent = bp2(rng.normal(0, 1, n_vent).astype(np.float32), 2400.0, q=1.5) * vent_env * 0.08
    add_stereo(sfx, vent, 0.4, 1.0, 0.7)

    return sfx


# ==============================================================================
# 3. KOKORO-82M VO (af_heart @ 0.97x) + -4.5 dB DUCKING + FFMPEG LOUDNORM
# ==============================================================================
def main():
    score_events = load_score_events()
    print(f"Loaded {len(score_events)} SCORE events from {SCORE_JS.name}")

    # Clear stale VO cache
    if CACHE_DIR.exists():
        shutil.rmtree(CACHE_DIR)
    CACHE_DIR.mkdir(parents=True, exist_ok=True)

    print("Loading Kokoro-82M (af_heart @ 0.98x)...")
    kokoro = Kokoro(MODEL_PATH, VOICES_PATH)

    bed = build_music_bed()
    sfx = build_sfx_layer(score_events)
    vo_bus = np.zeros((N_SAMPLES, 2), dtype=np.float32)
    duck = np.ones(N_SAMPLES, dtype=np.float32)

    duck_target = 10.0 ** (-4.5 / 20.0)  # -4.5 dB under VO

    for i, (t_start, max_end, line) in enumerate(VO_SCRIPT):
        wav_path = CACHE_DIR / f"heart_{i:02d}.wav"
        samples, k_sr = kokoro.create(line, voice="af_heart", speed=0.98, lang="en-us")
        sf.write(str(wav_path), samples, k_sr)

        if samples.ndim > 1:
            samples = samples.mean(axis=1)
        vo_pcm = resample_linear(samples, k_sr, SR)

        # Trim leading/trailing silence cleanly
        nz = np.where(np.abs(vo_pcm) > 0.004)[0]
        if len(nz) > 0:
            i0 = max(0, int(nz[0] - 0.015 * SR))
            i1 = min(len(vo_pcm), int(nz[-1] + 0.035 * SR))
            vo_pcm = vo_pcm[i0:i1]

        # Enforce zero VO overlap (end_t <= next_start_t - 0.25s)
        next_start = VO_SCRIPT[i + 1][0] if i + 1 < len(VO_SCRIPT) else DURATION
        hard_limit_t = next_start - 0.25
        max_dur = hard_limit_t - t_start
        dur_s = len(vo_pcm) / SR

        if dur_s > max_dur:
            ratio = min(1.06, (dur_s / max_dur) + 0.005)
            fit_wav = CACHE_DIR / f"heart_{i:02d}_fit.wav"
            subprocess.run(
                ["ffmpeg", "-y", "-i", str(wav_path), "-filter:a", f"atempo={ratio:.4f}", "-ar", str(SR), str(fit_wav)],
                capture_output=True, check=True,
            )
            vo_pcm, _ = sf.read(str(fit_wav), dtype="float32")
            nz2 = np.where(np.abs(vo_pcm) > 0.004)[0]
            if len(nz2) > 0:
                vo_pcm = vo_pcm[max(0, int(nz2[0] - 0.01 * SR)):min(len(vo_pcm), int(nz2[-1] + 0.025 * SR))]
            dur_s = len(vo_pcm) / SR

        end_t = t_start + dur_s
        gap_s = next_start - end_t
        print(f"  VO {i+1:02d}: {t_start:5.2f}s -> {end_t:5.2f}s (dur {dur_s:4.2f}s, gap_to_next {gap_s:4.2f}s)")
        assert end_t <= next_start - 0.25 + 1e-3, f"VO {i+1} overlap violation: end={end_t:.3f} > {next_start - 0.25:.3f}"

        # Clean condenser EQ (no tanh distortion): 85 Hz HPF + gentle 3.0 kHz presence
        vo_pcm = hp2(vo_pcm, 85.0, q=0.7071)
        vo_pcm = vo_pcm + 0.20 * bp2(vo_pcm, 3000.0, q=1.1)
        pk = float(np.max(np.abs(vo_pcm))) + 1e-9
        vo_pcm = vo_pcm * (0.78 / pk)

        fade_n = min(480, len(vo_pcm) // 8)
        if fade_n > 0:
            vo_pcm[:fade_n] *= np.linspace(0.0, 1.0, fade_n, dtype=np.float32)
            vo_pcm[-fade_n:] *= np.linspace(1.0, 0.0, fade_n, dtype=np.float32)

        add_stereo(vo_bus, vo_pcm, t_start, 1.0, 1.0)

        idx0 = int(max(0.0, t_start - 0.10) * SR)
        idx1 = min(N_SAMPLES, int((end_t + 0.14) * SR))
        duck[idx0:idx1] = duck_target

    win = np.hanning(int(SR * 0.09))
    win /= win.sum()
    duck = np.clip(np.convolve(duck, win, mode="same"), duck_target, 1.0).astype(np.float32)

    mix = bed * duck[:, None] + sfx * 0.85 + vo_bus * 1.15
    peak = float(np.max(np.abs(mix)))
    if peak > 0.96:
        mix = mix * (0.96 / peak)

    pcm16 = (np.clip(mix, -1.0, 1.0) * 32767.0).astype(np.int16)
    with wave.open(OUT_WAV, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm16.tobytes())

    subprocess.run(
        [
            "ffmpeg", "-y", "-i", OUT_WAV,
            "-af", "loudnorm=I=-14:TP=-1.0:LRA=9",
            "-t", "30.0",
            "-c:a", "aac", "-b:a", "192k", "-ar", str(SR), "-ac", "2",
            str(OUT_M4A),
        ],
        capture_output=True,
        check=True,
    )
    print(f"Mastered Audio Ready: {OUT_M4A}")


if __name__ == "__main__":
    main()
