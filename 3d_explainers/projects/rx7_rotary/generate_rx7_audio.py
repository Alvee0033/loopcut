#!/usr/bin/env python3
"""
RX-7 FD3S / 13B Wankel Rotary — Physically-Modeled Engine + Synthwave Symphony
Based on real 13B Wankel acoustics:
- Asymmetric combustion exhaust pulse train: f0 = (RPM / 60) * 2 (300 Hz at 9,000 RPM)
- Bridgeport 8.8 Hz (132 BPM 16th-locked) overlap lope for authentic "brap-brap-brap" idle
- Time-varying exhaust pipe & muffler formant resonators (overlap-add causal filtering)
- 132 BPM D-minor Synthwave symphony strictly locked to BAR/BEAT grid
- Exact kinematic sync to rx7_rotary_react.js (pPhase, intake_starts, comp_peaks, spark_peaks, exhaust_starts)
"""

import os
import math
import wave
import subprocess
import numpy as np

SR = 44100
TOTAL = 60.0
N = int(SR * TOTAL)
BPM = 132.0
BEAT = 60.0 / BPM          # 0.454545... s
BAR = BEAT * 4.0           # 1.818181... s
SIXTEENTH = BEAT * 0.25    # 0.113636... s (8.8 Hz — matches real 13B bridgeport lope!)

OUT_DIR = "/home/alvee/Desktop/RX7_Rotary_Explainer"
VO_DIR = "/tmp/rx7_rotary_vo_v3"

# ── Causal Zero-Ringing DSP Helpers ──────────────────────────────────────────

def _causal_fft(x, h_fn, pad_s=0.12):
    n = len(x)
    pad = int(pad_s * SR)
    n_fft = 1 << (n + pad - 1).bit_length()
    freqs = np.fft.rfftfreq(n_fft, 1.0 / SR)
    H = h_fn(freqs)
    if x.ndim == 2:
        Xp = np.pad(x, ((0, n_fft - n), (0, 0)))
        return np.fft.irfft(np.fft.rfft(Xp, axis=0) * H[:, None], n=n_fft, axis=0)[:n]
    Xp = np.pad(x, (0, n_fft - n))
    return np.fft.irfft(np.fft.rfft(Xp) * H, n=n_fft)[:n]

def lp2(x, cutoff):
    fc = float(np.clip(cutoff, 20.0, SR * 0.48))
    return _causal_fft(x, lambda f: (1.0 / (1.0 + 1j * (f / fc))) ** 2)

def hp2(x, cutoff):
    fc = float(np.clip(cutoff, 20.0, SR * 0.48))
    return _causal_fft(x, lambda f: ((1j * (f / fc)) / (1.0 + 1j * (f / fc))) ** 2)

def bp2(x, lo, hi):
    lo = float(np.clip(lo, 20.0, SR * 0.45))
    hi = float(np.clip(hi, lo + 20.0, SR * 0.48))
    return _causal_fft(
        x,
        lambda f: (((1j * (f / lo)) / (1.0 + 1j * (f / lo))) ** 2)
                * ((1.0 / (1.0 + 1j * (f / hi))) ** 2)
    )

def _fft_convolve(a, b):
    n_out = len(a) + len(b) - 1
    n_fft = 1 << (n_out - 1).bit_length()
    return np.fft.irfft(np.fft.rfft(a, n=n_fft) * np.fft.rfft(b, n=n_fft), n=n_fft)[:len(a)]

def stereo_pan(mono, pan=0.0):
    angle = (pan + 1.0) * (math.pi / 4.0)
    return np.column_stack([mono * math.cos(angle), mono * math.sin(angle)])

def add_stereo(dst, src, start_idx, gain=1.0):
    if start_idx >= len(dst):
        return
    if start_idx < 0:
        src = src[-start_idx:]
        start_idx = 0
    end_idx = min(len(dst), start_idx + len(src))
    length = end_idx - start_idx
    if length > 0:
        dst[start_idx:end_idx] += src[:length] * gain

def stereo_delay(x, delay_s=0.227, feedback=0.30, wet=0.22):
    d_l = int(delay_s * SR)
    d_r = int(delay_s * 1.5 * SR)
    out = x.copy()
    if d_l < len(x):
        out[d_l:, 0] += x[:-d_l, 1] * wet
    if d_r < len(x):
        out[d_r:, 1] += x[:-d_r, 0] * wet
    d2 = d_l + d_r
    if d2 < len(x):
        out[d2:, 0] += x[:-d2, 0] * (wet * feedback)
        out[d2:, 1] += x[:-d2, 1] * (wet * feedback)
    return out

def simple_stereo_reverb(x, rt60=0.85, wet=0.18):
    ir_len = int(rt60 * SR)
    t_ir = np.arange(ir_len) / SR
    rng = np.random.default_rng(123)
    ir_l = bp2(rng.standard_normal(ir_len) * np.exp(-6.9 * t_ir / rt60), 220.0, 4800.0)
    ir_r = bp2(rng.standard_normal(ir_len) * np.exp(-6.9 * t_ir / rt60), 220.0, 4800.0)
    ir_l /= (np.sqrt(np.sum(ir_l ** 2)) + 1e-9)
    ir_r /= (np.sqrt(np.sum(ir_r ** 2)) + 1e-9)
    return x * (1.0 - wet * 0.35) + np.column_stack([_fft_convolve(x[:, 0], ir_l), _fft_convolve(x[:, 1], ir_r)]) * wet

def warm_saw(phase):
    s = 2.0 * phase - 1.0
    return s - 0.18 * (s ** 3)

# ── SYNTHWAVE SYMPHONY (132 BPM, D MINOR) ────────────────────────────────────

def make_kick():
    dur = 0.26
    n = int(dur * SR)
    t = np.arange(n) / SR
    freq = 48.0 + 115.0 * np.exp(-t * 40.0)
    body = np.sin(2.0 * np.pi * np.cumsum(freq) / SR) * np.exp(-t * 12.5)
    click = np.sin(2.0 * np.pi * 950.0 * t) * np.exp(-t * 180.0) * 0.18
    kick = np.tanh((body + click) * 1.35) * 0.85
    kick[-200:] *= np.linspace(1.0, 0.0, 200)
    return stereo_pan(kick, 0.0)

def make_snare():
    dur = 0.30
    n = int(dur * SR)
    t = np.arange(n) / SR
    rng = np.random.default_rng(77)
    f_body = 185.0 + 85.0 * np.exp(-t * 50.0)
    body = np.sin(2.0 * np.pi * np.cumsum(f_body) / SR) * np.exp(-t * 24.0) * 0.50
    gate_env = np.where(t < 0.14, np.exp(-t * 8.0), np.exp(-(t - 0.14) * 45.0) * math.exp(-0.14 * 8.0))
    noise_st = bp2(np.column_stack([rng.standard_normal(n), rng.standard_normal(n)]), 850.0, 7500.0) * gate_env[:, None] * 0.45
    return np.tanh((stereo_pan(body, 0.0) + noise_st) * 1.15) * 0.80

def make_hat(is_open=False):
    dur = 0.22 if is_open else 0.05
    n = int(dur * SR)
    t = np.arange(n) / SR
    rng = np.random.default_rng(99 if is_open else 44)
    raw = bp2(rng.standard_normal(n), 6500.0, 13000.0)
    env = np.exp(-t * (15.0 if is_open else 68.0))
    return stereo_pan(raw * env * (0.24 if is_open else 0.18), 0.16 if is_open else -0.14)

def make_bass_note(freq, dur):
    n = int(dur * SR)
    t = np.arange(n) / SR
    saw = 0.5 * (warm_saw((freq * t) % 1.0) + warm_saw((freq * 1.004 * t) % 1.0))
    sub = np.sin(2.0 * np.pi * freq * 0.5 * t) * 0.50
    raw = saw * 0.55 + sub
    sig = lp2(raw, 240.0) + (lp2(raw, 1350.0) - lp2(raw, 240.0)) * np.exp(-t * 16.0)
    amp_env = np.minimum(1.0, t / 0.005) * np.exp(-t * 5.2)
    amp_env[-min(150, n):] *= np.linspace(1.0, 0.0, min(150, n))
    return stereo_pan(np.tanh(sig * 1.15) * amp_env * 0.45, 0.0)

def make_supersaw_pad(freqs, dur, cutoff=1500.0):
    n = int(dur * SR)
    t = np.arange(n) / SR
    rng = np.random.default_rng(11)
    out = np.zeros((n, 2), dtype=np.float64)
    for f in freqs:
        for d, p in zip([-0.009, -0.004, 0.0, 0.004, 0.009], [-0.65, -0.32, 0.0, 0.32, 0.65]):
            out += stereo_pan(warm_saw((f * (1.0 + d) * t + rng.random()) % 1.0), p)
    out = lp2(hp2(out / (len(freqs) * 5.0), 150.0), cutoff)
    fade_n = min(int(0.06 * SR), n // 4)
    env = np.ones(n)
    env[:fade_n] = np.linspace(0.0, 1.0, fade_n)
    env[-fade_n:] = np.linspace(1.0, 0.0, fade_n)
    return out * env[:, None] * 0.34

def make_arp_note(freq, dur=0.11):
    n = int(dur * SR)
    t = np.arange(n) / SR
    raw = 0.5 * (warm_saw((freq * t) % 1.0) + warm_saw((freq * 1.003 * t) % 1.0))
    return lp2(hp2(raw, 240.0), 2600.0) * np.minimum(1.0, t / 0.004) * np.exp(-t * 16.0) * 0.20

def make_lead_note(freq, dur):
    n = int(dur * SR)
    t = np.arange(n) / SR
    vib = 1.0 + 0.0035 * np.sin(2 * np.pi * 5.2 * t) * np.clip((t - 0.08) / 0.1, 0.0, 1.0)
    ph1 = np.cumsum(freq * vib / SR) % 1.0
    ph2 = np.cumsum(freq * 1.005 * vib / SR) % 1.0
    sig = lp2(hp2(0.55 * warm_saw(ph1) + 0.45 * warm_saw(ph2), 260.0), 3400.0)
    att = np.minimum(1.0, t / 0.018)
    rel_n = min(int(0.09 * SR), n // 3)
    rel = np.ones(n)
    rel[-rel_n:] = np.linspace(1.0, 0.0, rel_n)
    return stereo_pan(sig * att * rel * 0.24, 0.0)

NOTES = {
    'D2': 73.42, 'Bb1': 58.27, 'C2': 65.41, 'A1': 55.00,
    'D3': 146.83, 'F3': 174.61, 'A3': 220.00,
    'Bb2': 116.54, 'C3': 130.81, 'E3': 164.81, 'G3': 196.00, 'A2': 110.00, 'Bb3': 233.08,
    'C4': 261.63, 'D4': 293.66, 'E4': 329.63, 'F4': 349.23, 'G4': 392.00, 'A4': 440.00, 'Bb4': 466.16, 'C5': 523.25, 'D5': 587.33,
}

def build_music():
    drums = np.zeros((N, 2), dtype=np.float64)
    synth_bus = np.zeros((N, 2), dtype=np.float64)
    lead_bus = np.zeros((N, 2), dtype=np.float64)

    kick, snare, hat_c, hat_o = make_kick(), make_snare(), make_hat(False), make_hat(True)

    num_beats = int(TOTAL / BEAT) + 1
    kick_times = []
    for b in range(num_beats):
        tb = b * BEAT
        if tb >= TOTAL:
            break
        bib = b % 4
        in_breakdown = (25.0 <= tb < 34.5)
        if bib in (0, 2):
            add_stereo(drums, kick, int(tb * SR), 0.42 if in_breakdown else (1.0 if tb >= 35.0 else 0.88))
            kick_times.append(tb)
        if bib in (1, 3) and not in_breakdown:
            add_stereo(drums, snare, int(tb * SR), 0.90 if tb >= 35.0 else 0.76)
        if not in_breakdown:
            for s in range(4):
                th = tb + s * SIXTEENTH
                if th >= TOTAL:
                    break
                if s == 2 and bib == 3:
                    add_stereo(drums, hat_o, int(th * SR), 0.65)
                else:
                    add_stereo(drums, hat_c, int(th * SR), 0.60 if s % 2 == 0 else 0.25)

    prog = [
        ('D2',  [NOTES['D3'],  NOTES['F3'], NOTES['A3']], [NOTES['D4'],  NOTES['F4'], NOTES['A4'],  NOTES['D5']],
         [(0.0, NOTES['D5'], 0.75), (0.75, NOTES['A4'], 0.75), (1.5, NOTES['F4'], 1.5), (3.0, NOTES['A4'], 1.0)]),
        ('Bb1', [NOTES['Bb2'], NOTES['D3'], NOTES['F3']], [NOTES['Bb3'], NOTES['D4'], NOTES['F4'],  NOTES['Bb4']],
         [(0.0, NOTES['Bb4'], 1.5), (1.5, NOTES['F4'], 1.0), (2.5, NOTES['D4'], 1.5)]),
        ('C2',  [NOTES['C3'],  NOTES['E3'], NOTES['G3']], [NOTES['C4'],  NOTES['E4'], NOTES['G4'],  NOTES['C5']],
         [(0.0, NOTES['C5'], 0.75), (0.75, NOTES['G4'], 0.75), (1.5, NOTES['E4'], 1.5), (3.0, NOTES['G4'], 1.0)]),
        ('A1',  [NOTES['A2'],  NOTES['C3'], NOTES['E3']], [NOTES['A3'],  NOTES['C4'], NOTES['E4'],  NOTES['A4']],
         [(0.0, NOTES['A4'], 1.5), (1.5, NOTES['E4'], 1.0), (2.5, NOTES['A4'], 1.5)]),
    ]

    num_bars = int(TOTAL / BAR) + 1
    for bar_i in range(num_bars):
        t_bar = bar_i * BAR
        if t_bar >= TOTAL:
            break
        root_k, chord_f, arp_f, lead_f = prog[bar_i % 4]
        dur_bar = min(BAR, TOTAL - t_bar)

        cut = 950.0 if t_bar < 15.0 else (1500.0 if t_bar < 35.0 else 2800.0)
        add_stereo(synth_bus, make_supersaw_pad(chord_f, dur_bar, cutoff=cut), int(t_bar * SR), 0.62)

        bass_n = make_bass_note(NOTES[root_k], SIXTEENTH * 0.92)
        for st in range(16):
            ts = t_bar + st * SIXTEENTH
            if ts >= TOTAL:
                break
            g = (0.70 if st % 4 == 0 else 0.92) * (0.42 if 25.0 <= ts < 34.5 else 1.0)
            add_stereo(synth_bus, bass_n, int(ts * SR), g)

        for st in range(16):
            ts = t_bar + st * SIXTEENTH
            if ts >= TOTAL or (5.0 <= ts < 15.0) or (25.0 <= ts < 34.5):
                continue
            add_stereo(synth_bus, stereo_pan(make_arp_note(arp_f[st % 4], SIXTEENTH * 0.95), -0.32 if st % 2 == 0 else 0.32),
                       int(ts * SR), 0.50 if ts >= 35.0 else 0.36)

        if (t_bar < 4.0) or (34.5 <= t_bar < 44.5) or (48.0 <= t_bar < 60.0):
            for b_off, freq, dur_b in lead_f:
                ts = t_bar + b_off * BEAT
                if ts + dur_b * BEAT <= TOTAL:
                    add_stereo(lead_bus, make_lead_note(freq, dur_b * BEAT * 0.95), int(ts * SR), 0.75)

    synth_bus += stereo_delay(lead_bus, delay_s=BEAT * 0.75, feedback=0.32, wet=0.26)

    sc_env = np.ones(N, dtype=np.float64)
    sc_len = int(0.18 * SR)
    sc_curve = 1.0 - 0.52 * np.exp(-np.arange(sc_len) / (0.045 * SR))
    for tk in kick_times:
        idx = int(tk * SR)
        end = min(N, idx + sc_len)
        sc_env[idx:end] = np.minimum(sc_env[idx:end], sc_curve[:end - idx])
    synth_bus *= sc_env[:, None]

    return simple_stereo_reverb(drums, rt60=0.40, wet=0.09) * 0.85 + simple_stereo_reverb(synth_bus, rt60=1.0, wet=0.20) * 0.85

# ── PHYSICALLY-MODELED 13B WANKEL EXHAUST PULSE ENGINE ───────────────────────

def synthesize_13b_exhaust_train(rpm_curve, load_curve, brap_depth_curve):
    """
    Physical 13B Rotary Exhaust Pulse Train + Exhaust Pipe Formant Resonators:
    - Firing frequency: f0 = (RPM / 60) * 2  (2 rotors, 2 power pulses per E-shaft rev -> 300 Hz @ 9000 RPM)
    - Asymmetric combustion pressure wave (sharp exhaust port opening + exponential blowdown)
    - 8.8 Hz bridgeport overlap chop (132 BPM 16th-locked) during idle/low RPM
    - Overlap-add time-varying exhaust pipe formant resonance (muffler cavity + tailpipe)
    """
    rng = np.random.default_rng(1300)
    f0 = (rpm_curve / 60.0) * 2.0
    # Slight organic cycle-to-cycle combustion jitter (+/- 1.5%)
    jitter = 1.0 + lp2(rng.standard_normal(N), 45.0) * 0.015
    phases = np.cumsum((f0 * jitter) / SR) % 1.0

    # Asymmetric exhaust pressure pulse (real rotary port opening)
    raw_pulse = np.where(
        phases < 0.16,
        np.sin(np.pi * phases / 0.16) ** 2,
        np.exp(-4.2 * (phases - 0.16) / 0.84)
    )
    # Remove DC offset so lowpass/saturation stays punchy
    raw_pulse -= np.mean(raw_pulse)

    # Bridgeport idle overlap lope (8.8 Hz = 132 BPM 16ths -> 100% locked to music groove!)
    t_arr = np.arange(N) / SR
    lope_phase = (t_arr * (BPM / 60.0) * 2.0) % 1.0  # 4.4 Hz double-brap / 8.8 Hz chop
    lope_gate = 0.22 + 0.78 * (np.maximum(0.0, np.sin(np.pi * lope_phase)) ** 1.8)
    # Crossfade between lope and smooth continuous pulse based on brap_depth_curve
    pulse_mod = raw_pulse * ((1.0 - brap_depth_curve) + brap_depth_curve * lope_gate)

    # Add exhaust gas turbulence noise proportional to load & RPM
    turb_noise = bp2(rng.standard_normal(N), 240.0, 2200.0) * (0.14 + 0.18 * (rpm_curve / 9000.0))
    source = (pulse_mod * 1.15 + turb_noise) * load_curve

    # Overlap-add time-varying exhaust pipe formant resonance (zero click!)
    blk = 4096
    hop = blk // 2
    win = np.hanning(blk)
    out = np.zeros(N, dtype=np.float64)

    for start in range(0, N - blk, hop):
        end = start + blk
        seg = source[start:end] * win
        rpm_m = float(np.mean(rpm_curve[start:end]))
        shift = 0.78 + 0.55 * np.clip((rpm_m - 1200.0) / 7800.0, 0.0, 1.0)

        # Formant 1: muffler/cavity body (125 - 215 Hz)
        # Formant 2: exhaust runner resonance (360 - 620 Hz)
        # Formant 3: rotary mid-high bark (950 - 1750 Hz, stronger at high RPM)
        f1 = 135.0 * shift
        f2 = 380.0 * shift
        f3 = 1050.0 * shift

        freqs = np.fft.rfftfreq(blk, 1.0 / SR)
        X = np.fft.rfft(seg)
        # Smooth resonant bell curves (Q ~ 3.5)
        H1 = 1.15 / (1.0 + ((freqs - f1) / (f1 * 0.35)) ** 2)
        H2 = 0.75 / (1.0 + ((freqs - f2) / (f2 * 0.32)) ** 2)
        H3 = (0.25 + 0.55 * (rpm_m / 9000.0)) / (1.0 + ((freqs - f3) / (f3 * 0.35)) ** 2)
        H_sub = 0.65 / np.sqrt(1.0 + (freqs / 160.0) ** 4)
        H_tot = (H1 + H2 + H3 + H_sub) * (1.0 / np.sqrt(1.0 + (45.0 / np.maximum(freqs, 1.0)) ** 4))

        res = np.fft.irfft(X * H_tot, n=blk)
        out[start:end] += res * win

    # Soft muffler saturation for rich analog warmth
    return np.tanh(out * 1.55)

def make_piston_thump():
    dur = 0.16
    n = int(dur * SR)
    t = np.arange(n) / SR
    f = 46.0 + 90.0 * np.exp(-t * 42.0)
    thump = np.sin(2 * np.pi * np.cumsum(f) / SR) * np.exp(-t * 18.0) * 0.65
    rng = np.random.default_rng(10)
    snap = bp2(rng.standard_normal(n), 750.0, 2800.0) * np.exp(-t * 85.0) * 0.22
    return stereo_pan(np.tanh((thump + snap) * 1.35) * 0.68, 0.0)

def make_intake_whoosh(dur=0.80):
    n = int(dur * SR)
    t = np.arange(n) / SR
    rng = np.random.default_rng(303)
    rush = bp2(rng.standard_normal(n), 150.0, 1050.0)
    env = np.sin(np.pi * t / dur) ** 1.4
    return stereo_pan(rush * env * 0.55, -0.10)

def make_twin_spark_popback(intensity=1.0):
    dur = 0.50
    n = int(dur * SR)
    t = np.arange(n) / SR
    rng = np.random.default_rng(int(intensity * 1000))
    spark1 = bp2(rng.standard_normal(n), 2200.0, 7000.0) * np.exp(-t * 140.0) * 0.35
    spark2 = np.zeros(n)
    off2 = int(0.014 * SR)
    spark2[off2:] = bp2(rng.standard_normal(n - off2), 2400.0, 7000.0) * np.exp(-t[:-off2] * 150.0) * 0.30
    f_boom = 44.0 + 100.0 * np.exp(-t * 34.0)
    boom = np.sin(2 * np.pi * np.cumsum(f_boom) / SR) * np.exp(-t * 9.0) * 0.88
    crackle = bp2(rng.standard_normal(n), 280.0, 2200.0) * np.exp(-t * 13.0) * 0.42
    mono = np.tanh((spark1 + spark2 + boom + crackle) * 1.35) * intensity
    st = stereo_pan(mono, 0.0)
    st[:, 0] += crackle * 0.12 * intensity
    st[:, 1] -= crackle * 0.12 * intensity
    return st

def make_bov_flutter():
    dur = 0.48
    n = int(dur * SR)
    t = np.arange(n) / SR
    rng = np.random.default_rng(555)
    nz = bp2(rng.standard_normal(n), 1100.0, 4200.0)
    chop = np.maximum(0.0, np.sin(2 * np.pi * 18.0 * t)) ** 0.7
    return stereo_pan(nz * np.exp(-t * 5.5) * chop * 0.65, 0.16)

def compute_exact_rotary_events():
    dt = 0.0005
    ts = np.arange(15.0, 45.0, dt)
    shaft = np.where(
        ts <= 40.0,
        -4.2 * ts - 3.36,
        -4.2 * 40.0 - 3.36 - (4.2 * (ts - 40.0) + 23.8 * ((ts - 40.0) * np.clip((ts - 40.0) / 5.0, 0, 1) ** 2 / 3.0))
    )
    rotor = shaft / 3.0
    spark_peaks, intake_starts, exhaust_starts = [], [], []
    for k in range(3):
        ang = np.arctan2(
            np.sin(math.pi / 2 + rotor + k * (2 * math.pi / 3) + math.pi / 3),
            np.cos(math.pi / 2 + rotor + k * (2 * math.pi / 3) + math.pi / 3)
        )
        c_sp = np.where((ang[:-1] >= -0.08) & (ang[1:] < -0.08) & (np.abs(ang[:-1] - ang[1:]) < 1.0))[0]
        spark_peaks.extend(ts[c_sp].tolist())
        c_in = np.where((ang[:-1] >= 2.70) & (ang[1:] < 2.70) & (np.abs(ang[:-1] - ang[1:]) < 1.0))[0]
        intake_starts.extend(ts[c_in].tolist())
        c_ex = np.where((ang[:-1] >= -0.84) & (ang[1:] < -0.84) & (np.abs(ang[:-1] - ang[1:]) < 1.0))[0]
        exhaust_starts.extend(ts[c_ex].tolist())
    return sorted(spark_peaks), sorted(intake_starts), sorted(exhaust_starts)

def build_rotary_and_sfx():
    sfx = np.zeros((N, 2), dtype=np.float64)
    spark_peaks, intake_starts, exhaust_starts = compute_exact_rotary_events()

    # 1. Realistic 13B RPM, Load, and Bridgeport Lope trajectories across 60s
    t_arr = np.arange(N) / SR
    rpm = np.full(N, 1500.0)
    load = np.zeros(N)
    brap = np.zeros(N)

    # Scene 1 (0-5s): FD3S night touge pull (4500 -> 7200 RPM)
    m1 = (t_arr < 5.0)
    rpm[m1] = 4500.0 + 2700.0 * (t_arr[m1] / 5.0)
    load[m1] = 0.42 * np.sin(math.pi * t_arr[m1] / 5.0) ** 0.4

    # Scenes 2-3 (5-15s): Piston engine cutaway -> mute rotary, use piston thumps
    # Scenes 4-5 (15-25s): 13B Bridgeport Idle ("brap-brap-brap" @ ~1550 RPM)
    m45 = (t_arr >= 15.0) & (t_arr < 25.0)
    rpm[m45] = 1550.0 + 80.0 * np.sin(2 * np.pi * 0.4 * t_arr[m45])
    load[m45] = 0.48
    brap[m45] = 0.92

    # Scenes 6-8 (25-40s): Slow-spin 4-stroke cutaway (tucked gently under VO & SFX)
    m68 = (t_arr >= 25.0) & (t_arr < 40.0)
    rpm[m68] = 1650.0
    load[m68] = 0.24
    brap[m68] = 0.75

    # Scene 9 (40-45s): Seamless sweep from 1650 -> 9000 RPM!
    m9 = (t_arr >= 40.0) & (t_arr < 45.0)
    u9 = (t_arr[m9] - 40.0) / 5.0
    rpm[m9] = 1650.0 + (9000.0 - 1650.0) * (u9 ** 1.35)
    load[m9] = 0.35 + 0.45 * u9
    brap[m9] = 0.75 * (1.0 - u9)

    # Scenes 10-12 (45-60s): 9,000 RPM Twin-Rotor Scream (with slight shift dip at 50.2s)
    m1012 = (t_arr >= 45.0)
    rpm[m1012] = 9000.0 - 1400.0 * np.exp(-((t_arr[m1012] - 50.4) / 0.45) ** 2)
    load[m1012] = 0.72 * (1.0 - 0.25 * np.clip((t_arr[m1012] - 58.2) / 1.8, 0.0, 1.0))
    brap[m1012] = 0.0

    rotary_eng = synthesize_13b_exhaust_train(rpm, load, brap)
    sfx += stereo_pan(rotary_eng * 0.58, 0.0)

    # 2. Piston Engine Thumps (Scenes 2-3: 5-15s)
    p_thump = make_piston_thump()
    for k in range(1, 12):
        t_pwr = (k * 4 - 2) * BEAT
        if 5.0 <= t_pwr < 15.0:
            add_stereo(sfx, p_thump, int(t_pwr * SR), 0.85)

    # 3. Scene 6 (25-30s): Intake Vacuum Whooshes
    whoosh = make_intake_whoosh(0.80)
    for ti in intake_starts:
        if 24.8 <= ti < 30.0:
            add_stereo(sfx, whoosh, int(ti * SR), 0.65)

    # 4. Scene 8 (35-40s): Twin-Spark Pop-Back Explosions at exact spark_peaks!
    for ts in spark_peaks:
        if 34.9 <= ts < 40.2:
            add_stereo(sfx, make_twin_spark_popback(intensity=0.90), int(ts * SR), 0.90)

    # 5. Scene 9 (40-45s): Exhaust Backfire Pops
    for te in exhaust_starts:
        if 40.0 <= te < 44.5:
            add_stereo(sfx, make_twin_spark_popback(intensity=0.55), int(te * SR), 0.68)

    # 6. Scene 10-11 (45-55s): Filtered Turbo Air Rush + BOV Flutter
    rng_t = np.random.default_rng(777)
    m_turb = (t_arr >= 45.0) & (t_arr < 55.0)
    t_tb = t_arr[m_turb] - 45.0
    turb_nz = bp2(rng_t.standard_normal(len(t_tb)), 1800.0, 4200.0)
    turb_env = np.minimum(1.0, t_tb / 1.5) * np.minimum(1.0, (10.0 - t_tb) / 1.2) * 0.14
    sfx[m_turb] += stereo_pan(turb_nz * turb_env, -0.18)

    bov = make_bov_flutter()
    add_stereo(sfx, bov, int(50.2 * SR), 0.78)
    add_stereo(sfx, bov, int(53.4 * SR), 0.58)

    return simple_stereo_reverb(sfx, rt60=0.65, wet=0.14)

# ── VO DECODING & DUCKING ────────────────────────────────────────────────────

VO_LINES = [
    (0.3,  "vo_01", "This is the Mazda RX-7 FD3S. Night touge. Sunburst Yellow."),
    (5.5,  "vo_02", "Four-stroke piston engine: intake, compression, power, exhaust."),
    (10.5, "vo_03", "Combustion fires every other revolution. Piston drives the crankshaft."),
    (15.5, "vo_04", "Now the thirteen-B Wankel. No pistons. Just a spinning rotor."),
    (20.5, "vo_05", "The epitrochoid housing. Three sealed chambers. Constant rotation."),
    (25.5, "vo_06", "Intake: rotor sweeps the port open. Air-fuel rushes in."),
    (30.5, "vo_07", "Compression: chamber shrinks to one-tenth volume."),
    (35.5, "vo_08", "Ignition. Twin spark plugs fire. Pop. Pop. The rotor is pushed."),
    (40.5, "vo_09", "Exhaust: spent gas blasts through the port. The cycle repeats."),
    (45.5, "vo_10", "Sequential twin turbos spool. Primary at four grand. Secondary adds nine thousand."),
    (50.5, "vo_11", "Two hundred and seventy-six horsepower. Nine thousand RPM. The rotary scream."),
    (55.5, "vo_12", "The thirteen-B. Wankel perfected. The soul of the R-X-Seven."),
]

def ensure_vo():
    os.makedirs(VO_DIR, exist_ok=True)
    tts_py = os.path.expanduser("~/.tts-venv/bin/python")
    for _, name, text in VO_LINES:
        mp3_path = f"{VO_DIR}/{name}.mp3"
        if not os.path.exists(mp3_path):
            script = f"""
import asyncio, edge_tts
async def main():
    tts = edge_tts.Communicate(text={repr(text)}, voice="en-US-AndrewNeural", rate="+5%")
    await tts.save({repr(mp3_path)})
asyncio.run(main())
"""
            subprocess.run([tts_py, "-c", script], check=True, timeout=30)

def load_vo_track():
    ensure_vo()
    vo_track = np.zeros((N, 2), dtype=np.float64)
    duck_mask = np.ones(N, dtype=np.float64)
    for t_start, name, _ in VO_LINES:
        mp3_path = f"{VO_DIR}/{name}.mp3"
        if not os.path.exists(mp3_path):
            continue
        raw = subprocess.run(
            ["ffmpeg", "-v", "quiet", "-i", mp3_path, "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"],
            capture_output=True, check=True
        ).stdout
        samples = hp2(np.frombuffer(raw, dtype=np.float32).astype(np.float64), 100.0)
        idx = int(t_start * SR)
        add_stereo(vo_track, stereo_pan(samples, 0.0), idx, 1.05)

        end = min(N, idx + len(samples))
        pad = int(0.12 * SR)
        d_start = max(0, idx - pad)
        d_end = min(N, end + pad)
        win = np.ones(d_end - d_start) * 0.58
        ramp_in = min(pad, len(win) // 2)
        win[:ramp_in] = np.linspace(1.0, 0.58, ramp_in)
        win[-ramp_in:] = np.linspace(0.58, 1.0, ramp_in)
        duck_mask[d_start:d_end] = np.minimum(duck_mask[d_start:d_end], win)
    return vo_track, duck_mask

def main():
    print("=== RX-7 13B Physical Exhaust + Synthwave Symphony ===")
    music = build_music()
    sfx = build_rotary_and_sfx()
    vo, duck_mask = load_vo_track()

    bed = music * (0.70 * duck_mask[:, None]) + sfx * (0.85 * (0.75 + 0.25 * duck_mask[:, None]))
    master = np.tanh((bed + vo * 0.96) * 1.08) * 0.90

    fi = int(0.025 * SR)
    master[:fi] *= np.linspace(0.0, 1.0, fi)[:, None]
    master[-fi:] *= np.linspace(1.0, 0.0, fi)[:, None]

    wav_path = f"{OUT_DIR}/rx7_master_stereo.wav"
    pcm = np.clip(master * 32767.0, -32767.0, 32767.0).astype(np.int16)
    with wave.open(wav_path, 'w') as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())

    out_m4a = f"{OUT_DIR}/rx7_full_audio.m4a"
    subprocess.run([
        "ffmpeg", "-y", "-i", wav_path, "-t", "60.0",
        "-af", "loudnorm=I=-14:TP=-1.0:LRA=9",
        "-c:a", "aac", "-b:a", "192k", "-ar", str(SR), "-ac", "2",
        out_m4a
    ], check=True, capture_output=True)

    dur = subprocess.run(
        ["ffprobe", "-v", "quiet", "-show_entries", "format=duration", "-of", "csv=p=0", out_m4a],
        capture_output=True, text=True
    ).stdout.strip()
    print(f"✓ Done: {out_m4a} ({dur}s stereo)")

if __name__ == "__main__":
    main()
