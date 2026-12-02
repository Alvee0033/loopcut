#!/usr/bin/env python3
"""
F1 Pre-Chamber Ignition (TJI) — 30.0s Custom Kinetic SFX + Subtle Underscore
- Voiceover: OFF (per render directive)
- Background Music: Subtle warm cinematic electronic underscore (D minor, 128 BPM)
- SFX Intensity: INTENSE — frame-accurately time-locked to every cue in f1_prechamber_score.js
- Pure NumPy causal FFT DSP (lp2, hp2, bp2 — ZERO scipy)
- Mastered via ffmpeg loudnorm=I=-14:TP=-1.0:LRA=9 -> 192kbps stereo AAC (30.0s)
"""

import subprocess
import wave
from pathlib import Path
import numpy as np

OUT_DIR = Path("/home/alvee/Desktop/video_studio/3d_explainers/projects/f1_prechamber")
OUT_M4A = OUT_DIR / "f1_prechamber_full_audio.m4a"
TMP_WAV = Path("/tmp/f1_prechamber_master_raw.wav")

SR = 48000
DUR = 30.0
N = int(SR * DUR)

BPM = 128.0
BEAT = 60.0 / BPM          # 0.46875 s
BAR = 4.0 * BEAT           # 1.87500 s (16 bars = 30.000 s exact)


def bt(bar: int, beat: int) -> float:
    return round(((bar - 1) * BAR) + ((beat - 1) * BEAT), 4)


# Mirrored from f1_prechamber_score.js (single source of truth)
SCORE_DATA = [
    {"bar": 1,  "beat": 1, "t": bt(1, 1),  "scene": 1,  "sfx": "whoosh_cinematic"},
    {"bar": 1,  "beat": 3, "t": bt(1, 3),  "scene": 1,  "sfx": "bass_boom"},
    {"bar": 2,  "beat": 1, "t": bt(2, 1),  "scene": 1,  "sfx": "riser_short"},
    {"bar": 2,  "beat": 3, "t": bt(2, 3),  "scene": 2,  "sfx": "whoosh_snap"},
    {"bar": 3,  "beat": 2, "t": bt(3, 2),  "scene": 2,  "sfx": "knock_ping"},
    {"bar": 4,  "beat": 1, "t": bt(4, 1),  "scene": 3,  "sfx": "dismantle_clunk"},
    {"bar": 4,  "beat": 3, "t": bt(4, 3),  "scene": 3,  "sfx": "servo_slide"},
    {"bar": 5,  "beat": 1, "t": bt(5, 1),  "scene": 3,  "sfx": "bass_boom"},
    {"bar": 6,  "beat": 1, "t": bt(6, 1),  "scene": 4,  "sfx": "whoosh_snap"},
    {"bar": 6,  "beat": 3, "t": bt(6, 3),  "scene": 4,  "sfx": "cutaway_tick"},
    {"bar": 7,  "beat": 3, "t": bt(7, 3),  "scene": 5,  "sfx": "whoosh_cinematic"},
    {"bar": 8,  "beat": 2, "t": bt(8, 2),  "scene": 5,  "sfx": "riser_intense"},
    {"bar": 9,  "beat": 1, "t": bt(9, 1),  "scene": 6,  "sfx": "plasma_blast"},
    {"bar": 9,  "beat": 3, "t": bt(9, 3),  "scene": 6,  "sfx": "bass_boom"},
    {"bar": 10, "beat": 2, "t": bt(10, 2), "scene": 6,  "sfx": "cutaway_tick"},
    {"bar": 11, "beat": 1, "t": bt(11, 1), "scene": 7,  "sfx": "whoosh_snap"},
    {"bar": 11, "beat": 3, "t": bt(11, 3), "scene": 7,  "sfx": "power_stroke"},
    {"bar": 12, "beat": 3, "t": bt(12, 3), "scene": 8,  "sfx": "whoosh_cinematic"},
    {"bar": 13, "beat": 2, "t": bt(13, 2), "scene": 8,  "sfx": "cutaway_tick"},
    {"bar": 14, "beat": 1, "t": bt(14, 1), "scene": 9,  "sfx": "dismantle_clunk"},
    {"bar": 14, "beat": 3, "t": bt(14, 3), "scene": 9,  "sfx": "servo_slide"},
    {"bar": 15, "beat": 3, "t": bt(15, 3), "scene": 10, "sfx": "bass_boom"},
    {"bar": 16, "beat": 1, "t": bt(16, 1), "scene": 10, "sfx": "finale_resolve"},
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


def _fft_convolve(x: np.ndarray, ir: np.ndarray) -> np.ndarray:
    n_out = len(x)
    n_fft = 1 << (n_out + len(ir) - 1).bit_length()
    X = np.fft.rfft(x, n=n_fft)
    H = np.fft.rfft(ir, n=n_fft)
    return np.fft.irfft(X * H, n=n_fft)[:n_out]


def lp2(x: np.ndarray, fc: float, q: float = 0.707) -> np.ndarray:
    w0 = 2.0 * np.pi * np.clip(fc, 10.0, SR * 0.48) / SR
    alpha = np.sin(w0) / (2.0 * q)
    c = np.cos(w0)
    a0 = 1.0 + alpha
    return _fft_convolve(x, _biquad_ir(((1 - c) / 2) / a0, (1 - c) / a0, ((1 - c) / 2) / a0, (-2 * c) / a0, (1 - alpha) / a0))


def hp2(x: np.ndarray, fc: float, q: float = 0.707) -> np.ndarray:
    w0 = 2.0 * np.pi * np.clip(fc, 10.0, SR * 0.48) / SR
    alpha = np.sin(w0) / (2.0 * q)
    c = np.cos(w0)
    a0 = 1.0 + alpha
    return _fft_convolve(x, _biquad_ir(((1 + c) / 2) / a0, -(1 + c) / a0, ((1 + c) / 2) / a0, (-2 * c) / a0, (1 - alpha) / a0))


def bp2(x: np.ndarray, fc: float, q: float = 1.2) -> np.ndarray:
    w0 = 2.0 * np.pi * np.clip(fc, 20.0, SR * 0.48) / SR
    alpha = np.sin(w0) / (2.0 * q)
    c = np.cos(w0)
    a0 = 1.0 + alpha
    return _fft_convolve(x, _biquad_ir(alpha / a0, 0.0, -alpha / a0, (-2 * c) / a0, (1 - alpha) / a0))


def add_stereo(mix: np.ndarray, t0: float, sig_l: np.ndarray, sig_r: np.ndarray | None = None, gain: float = 1.0):
    if sig_r is None:
        sig_r = sig_l
    i0 = int(round(t0 * SR))
    if i0 >= N:
        return
    i1 = min(N, i0 + len(sig_l))
    if i1 <= i0:
        return
    length = i1 - i0
    mix[i0:i1, 0] += sig_l[:length] * gain
    mix[i0:i1, 1] += sig_r[:length] * gain


# ==============================================================================
# SFX SYNTHESIZERS (INTENSE KINETIC FOLEY)
# ==============================================================================
rng = np.random.default_rng(42)


def sfx_whoosh(dur=0.45, f0=240.0, f1=1900.0, amp=0.55):
    n = int(SR * dur)
    t = np.linspace(0, dur, n, endpoint=False)
    noise = rng.standard_normal(n)
    # Time-varying sweep via two blended bandpass bands + sub-glide
    low = bp2(noise, f0, q=1.5) * np.linspace(1.0, 0.0, n)
    hi = bp2(noise, f1, q=1.4) * np.linspace(0.0, 1.0, n)
    env = np.sin(np.pi * t / dur) ** 1.2
    sub = np.sin(2 * np.pi * np.linspace(110, 48, n) * t) * np.exp(-6.0 * t) * 0.45
    sig = (low + hi + sub) * env * amp
    return sig, sig * 0.95


def sfx_bass_boom(dur=0.85, amp=0.78):
    n = int(SR * dur)
    t = np.linspace(0, dur, n, endpoint=False)
    f = 135.0 * np.exp(-8.5 * t) + 38.0
    phase = 2 * np.pi * np.cumsum(f) / SR
    sub = np.sin(phase) * np.exp(-3.8 * t)
    click = lp2(rng.standard_normal(n) * np.exp(-65.0 * t), 900.0) * 0.45
    sig = np.tanh((sub + click) * 1.4) * amp
    return sig, sig


def sfx_dismantle_clunk(dur=0.42, amp=0.68):
    n = int(SR * dur)
    t = np.linspace(0, dur, n, endpoint=False)
    # Heavy CNC metal latch + resonant thud
    thud = np.sin(2 * np.pi * (180 * np.exp(-24 * t) + 65) * t) * np.exp(-12 * t)
    ring = (np.sin(2 * np.pi * 840 * t) + 0.6 * np.sin(2 * np.pi * 1390 * t)) * np.exp(-22 * t)
    noise = bp2(rng.standard_normal(n) * np.exp(-40 * t), 2200.0, q=2.0)
    sig = (thud * 0.75 + ring * 0.35 + noise * 0.45) * amp
    return sig * 0.92, sig


def sfx_servo_slide(dur=0.55, amp=0.45):
    n = int(SR * dur)
    t = np.linspace(0, dur, n, endpoint=False)
    freq = np.linspace(380.0, 960.0, n)
    phase = 2 * np.pi * np.cumsum(freq) / SR
    whine = (np.sin(phase) + 0.3 * np.sin(2 * phase)) * np.sin(np.pi * t / dur)
    air = bp2(rng.standard_normal(n), 1800.0, q=2.5) * np.sin(np.pi * t / dur) * 0.35
    sig = (whine * 0.45 + air) * amp
    return sig, sig * 0.9


def sfx_riser(dur=0.90, f0=180.0, f1=1600.0, amp=0.52):
    n = int(SR * dur)
    t = np.linspace(0, dur, n, endpoint=False)
    freq = np.geomspace(f0, f1, n)
    phase = 2 * np.pi * np.cumsum(freq) / SR
    saw = (2.0 * ((phase / (2 * np.pi)) % 1.0) - 1.0)
    filtered = bp2(saw + 0.5 * rng.standard_normal(n), 1100.0, q=1.0)
    env = (t / dur) ** 2.2
    sig = filtered * env * amp
    return sig * 0.95, sig


def sfx_plasma_blast(dur=0.95, amp=0.85):
    n = int(SR * dur)
    t = np.linspace(0, dur, n, endpoint=False)
    # Sharp spark snap + supersonic jet roar + sub punch
    snap = hp2(rng.standard_normal(n) * np.exp(-90.0 * t), 2800.0) * 0.9
    roar = bp2(rng.standard_normal(n), 680.0, q=0.9) * np.exp(-3.5 * t) * 0.85
    jet_hi = bp2(rng.standard_normal(n), 3200.0, q=1.4) * np.exp(-5.0 * t) * 0.55
    sub = np.sin(2 * np.pi * (150 * np.exp(-10 * t) + 42) * t) * np.exp(-4.0 * t) * 0.85
    sig = np.tanh((snap + roar + jet_hi + sub) * 1.3) * amp
    return sig, sig * 0.96


def sfx_knock_ping(dur=0.35, amp=0.58):
    n = int(SR * dur)
    t = np.linspace(0, dur, n, endpoint=False)
    # Metallic cylinder knock resonance (~3.4 kHz + 5.1 kHz)
    ping = (np.sin(2 * np.pi * 3420 * t) + 0.55 * np.sin(2 * np.pi * 5180 * t)) * np.exp(-18.0 * t)
    thump = np.sin(2 * np.pi * 160 * t) * np.exp(-22.0 * t) * 0.5
    sig = (ping * 0.65 + thump) * amp
    return sig, sig * 0.88


def sfx_cutaway_tick(dur=0.16, amp=0.48):
    n = int(SR * dur)
    t = np.linspace(0, dur, n, endpoint=False)
    sig = (np.sin(2 * np.pi * 2400 * t) + 0.4 * np.sin(2 * np.pi * 4800 * t)) * np.exp(-42.0 * t) * amp
    return sig, sig * 0.92


def sfx_finale_resolve(dur=1.80, amp=0.65):
    n = int(SR * dur)
    t = np.linspace(0, dur, n, endpoint=False)
    # Warm D power chord + sub lock chime
    freqs = [73.42, 146.83, 220.0, 293.66, 440.0]
    chord = sum(np.sin(2 * np.pi * f * t) * np.exp(-1.6 * t) for f in freqs) / len(freqs)
    chime = np.sin(2 * np.pi * 1174.66 * t) * np.exp(-5.0 * t) * 0.25
    sig = (chord * 0.85 + chime) * amp
    return sig, sig


def build_audio():
    mix = np.zeros((N, 2), dtype=np.float64)
    t_all = np.linspace(0, DUR, N, endpoint=False)

    # 1. Subtle Warm Cinematic Underscore (D minor, 128 BPM)
    # Warm sub-pad + muted 8th-note pulse (kept subtle so SFX hit hard)
    pad_l = np.zeros(N, dtype=np.float64)
    pad_r = np.zeros(N, dtype=np.float64)
    # Chord progression every 4 bars: Dm (0-7.5s), Bb (7.5-15s), Gm (15-22.5s), Asus4->Dm (22.5-30s)
    chords = [
        (0.0,  7.5,  [73.42, 146.83, 220.00, 261.63]),
        (7.5,  15.0, [58.27, 116.54, 174.61, 233.08]),
        (15.0, 22.5, [49.00, 146.83, 196.00, 233.08]),
        (22.5, 30.0, [55.00, 146.83, 220.00, 293.66]),
    ]
    for s0, s1, freqs in chords:
        i0, i1 = int(s0 * SR), int(s1 * SR)
        tt = t_all[i0:i1] - s0
        env = np.minimum(1.0, tt / 0.4) * np.minimum(1.0, (s1 - s0 - tt) / 0.5)
        sig = sum(np.sin(2 * np.pi * f * tt) + 0.25 * np.sin(4 * np.pi * f * tt) for f in freqs) / len(freqs)
        pad_l[i0:i1] += sig * env * 0.14
        pad_r[i0:i1] += sig * env * 0.14

    pad_l = lp2(pad_l, 720.0)
    pad_r = lp2(pad_r, 720.0)
    mix[:, 0] += pad_l
    mix[:, 1] += pad_r

    # Subtle 128 BPM pulse kick on beats (light, supportive)
    for b in range(64):
        tb = b * BEAT
        if tb >= DUR - 1.2:
            break
        n_k = int(SR * 0.22)
        tk = np.linspace(0, 0.22, n_k, endpoint=False)
        k_sig = np.sin(2 * np.pi * (95 * np.exp(-22 * tk) + 42) * tk) * np.exp(-12 * tk) * 0.22
        add_stereo(mix, tb, k_sig, k_sig)

    # 2. Physically-Modeled F1 V6 Engine Exhaust & Valve Harmonic Bed
    # Tracks scene energy (gentle idle/mid in dismantle, roaring 12,000 RPM in Scene 7 & 9-10)
    f_fire = np.where(t_all < 15.0, 220.0, np.where(t_all < 24.375, 480.0, 600.0))
    phase_eng = 2 * np.pi * np.cumsum(f_fire) / SR
    eng_raw = 0.5 * np.sin(phase_eng) + 0.35 * np.sin(0.5 * phase_eng) + 0.25 * np.sin(1.5 * phase_eng)
    eng_env = np.where((t_all >= 18.75) & (t_all < 21.56), 0.18,
              np.where((t_all >= 24.37) & (t_all < 28.5), 0.14, 0.06))
    eng_env *= np.minimum(1.0, np.maximum(0.0, (DUR - t_all) / 1.4))
    eng_filt = bp2(eng_raw, 420.0, q=0.8) * eng_env
    mix[:, 0] += eng_filt
    mix[:, 1] += eng_filt * 0.96

    # 3. Frame-Accurate Intense Kinetic SFX from SCORE_DATA
    for ev in SCORE_DATA:
        t_ev = ev["t"]
        kind = ev["sfx"]
        if kind == "whoosh_cinematic":
            l, r = sfx_whoosh(0.46, 220.0, 1750.0, 0.62)
        elif kind == "whoosh_snap":
            l, r = sfx_whoosh(0.32, 420.0, 2400.0, 0.68)
        elif kind == "bass_boom":
            l, r = sfx_bass_boom(0.85, 0.80)
        elif kind == "dismantle_clunk":
            l, r = sfx_dismantle_clunk(0.42, 0.72)
        elif kind == "servo_slide":
            l, r = sfx_servo_slide(0.55, 0.52)
        elif kind == "riser_short":
            l, r = sfx_riser(0.82, 200.0, 1400.0, 0.50)
        elif kind == "riser_intense":
            l, r = sfx_riser(0.90, 220.0, 2100.0, 0.62)
        elif kind == "plasma_blast":
            l, r = sfx_plasma_blast(0.95, 0.88)
        elif kind == "power_stroke":
            l, r = sfx_plasma_blast(0.75, 0.72)
        elif kind == "knock_ping":
            l, r = sfx_knock_ping(0.35, 0.62)
        elif kind == "cutaway_tick":
            l, r = sfx_cutaway_tick(0.16, 0.55)
        elif kind == "finale_resolve":
            l, r = sfx_finale_resolve(1.80, 0.68)
        else:
            continue
        add_stereo(mix, t_ev, l, r)

    # Clean fade-out tail on final 0.8s
    fade_n = int(SR * 0.8)
    mix[-fade_n:, :] *= np.linspace(1.0, 0.0, fade_n)[:, None]

    # Soft limiter before loudnorm
    mix = np.tanh(mix * 0.85)
    pcm = (np.clip(mix, -1.0, 1.0) * 32767.0).astype(np.int16)

    with wave.open(str(TMP_WAV), "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm.tobytes())

    subprocess.run([
        "ffmpeg", "-y", "-i", str(TMP_WAV),
        "-af", "loudnorm=I=-14:TP=-1.0:LRA=9",
        "-c:a", "aac", "-b:a", "192k", "-ar", str(SR),
        str(OUT_M4A)
    ], check=True)
    print(f"[OK] Generated {OUT_M4A}")


if __name__ == "__main__":
    build_audio()
