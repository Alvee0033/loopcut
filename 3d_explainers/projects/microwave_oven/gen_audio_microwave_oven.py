#!/usr/bin/env python3
"""
Custom-Synthesized 128 BPM Music Score & Intense Kinetic SFX Suite for Microwave Oven (30.000s)
Voiceover: OFF | Pure NumPy Causal FFT DSP (zero scipy) | Mastered -14 LUFS
All timestamps derived from SCORE_DATA matching microwave_oven_score.js.
"""
import os
import subprocess
import numpy as np

SR = 44100
DURATION = 30.0
N_SAMPLES = int(round(SR * DURATION))

BPM = 128.0
BEAT_SEC = 60.0 / BPM     # 0.46875s
BAR_SEC = BEAT_SEC * 4.0  # 1.87500s

def bt(bar, beat):
    return round(((bar - 1) * BAR_SEC) + ((beat - 1) * BEAT_SEC), 4)

# Exact mirror of microwave_oven_score.js SCORE[]
SCORE_DATA = [
    {"bar": 1,  "beat": 1, "t": bt(1, 1),  "scene": 1,  "sfx": "sub_power_on"},
    {"bar": 1,  "beat": 3, "t": bt(1, 3),  "scene": 1,  "sfx": "whoosh_in"},
    {"bar": 2,  "beat": 3, "t": bt(2, 3),  "scene": 2,  "sfx": "dismantle_explode"},
    {"bar": 3,  "beat": 3, "t": bt(3, 3),  "scene": 2,  "sfx": "servo_slide"},
    {"bar": 4,  "beat": 1, "t": bt(4, 1),  "scene": 3,  "sfx": "split_snap"},
    {"bar": 4,  "beat": 3, "t": bt(4, 3),  "scene": 3,  "sfx": "hv_arc_charge"},
    {"bar": 5,  "beat": 3, "t": bt(5, 3),  "scene": 4,  "sfx": "dismantle_explode"},
    {"bar": 6,  "beat": 3, "t": bt(6, 3),  "scene": 4,  "sfx": "magnet_clunk"},
    {"bar": 7,  "beat": 1, "t": bt(7, 1),  "scene": 5,  "sfx": "split_snap"},
    {"bar": 8,  "beat": 1, "t": bt(8, 1),  "scene": 5,  "sfx": "rf_osc_pulse"},
    {"bar": 9,  "beat": 1, "t": bt(9, 1),  "scene": 6,  "sfx": "whoosh_out"},
    {"bar": 9,  "beat": 3, "t": bt(9, 3),  "scene": 6,  "sfx": "wave_launch"},
    {"bar": 10, "beat": 3, "t": bt(10, 3), "scene": 7,  "sfx": "split_snap"},
    {"bar": 11, "beat": 3, "t": bt(11, 3), "scene": 7,  "sfx": "gear_mesh_tick"},
    {"bar": 12, "beat": 1, "t": bt(12, 1), "scene": 8,  "sfx": "split_snap"},
    {"bar": 12, "beat": 3, "t": bt(12, 3), "scene": 8,  "sfx": "dipole_surge"},
    {"bar": 13, "beat": 3, "t": bt(13, 3), "scene": 9,  "sfx": "whoosh_out"},
    {"bar": 14, "beat": 3, "t": bt(14, 3), "scene": 9,  "sfx": "fan_air_burst"},
    {"bar": 15, "beat": 1, "t": bt(15, 1), "scene": 10, "sfx": "reassemble_lock"},
    {"bar": 16, "beat": 1, "t": bt(16, 1), "scene": 10, "sfx": "system_chime"},
]

# --- Pure NumPy FFT Filters (zero scipy) ---
def _fft_filter(x, mask_fn):
    n = len(x)
    if n == 0:
        return x
    freqs = np.fft.rfftfreq(n, 1.0 / SR)
    X = np.fft.rfft(x)
    H = mask_fn(freqs)
    return np.fft.irfft(X * H, n=n)

def lp2(x, fc):
    return _fft_filter(x, lambda f: 1.0 / np.sqrt(1.0 + (f / max(fc, 1.0)) ** 4))

def hp2(x, fc):
    return _fft_filter(x, lambda f: (f / max(fc, 1.0)) ** 2 / np.sqrt(1.0 + (f / max(fc, 1.0)) ** 4))

def bp2(x, fc, q=1.5):
    bw = max(fc / q, 10.0)
    return _fft_filter(x, lambda f: np.exp(-0.5 * ((f - fc) / bw) ** 2))

rng = np.random.default_rng(2450)
mix_L = np.zeros(N_SAMPLES, dtype=np.float64)
mix_R = np.zeros(N_SAMPLES, dtype=np.float64)

def add_stereo(t_start, sig_l, sig_r=None):
    if sig_r is None:
        sig_r = sig_l
    i0 = int(round(t_start * SR))
    if i0 >= N_SAMPLES or i0 + len(sig_l) <= 0:
        return
    s0 = max(0, -i0)
    d0 = max(0, i0)
    cnt = min(len(sig_l) - s0, N_SAMPLES - d0)
    if cnt > 0:
        mix_L[d0:d0 + cnt] += sig_l[s0:s0 + cnt]
        mix_R[d0:d0 + cnt] += sig_r[s0:s0 + cnt]

# --- 1. Evolving 128 BPM Electronic/Engineering Score ---
t_all = np.arange(N_SAMPLES) / SR

# Sub-bass & chord progression (D minor -> Bb -> C -> A, 2-bar phrases)
chords = [
    (73.42, [146.83, 220.00, 261.63, 349.23]),  # Dm7
    (58.27, [116.54, 174.61, 233.08, 293.66]),  # BbMaj7
    (65.41, [130.81, 196.00, 246.94, 329.63]),  # C6
    (55.00, [110.00, 164.81, 220.00, 277.18]),  # A7
]

for bar in range(16):
    t_bar = bar * BAR_SEC
    bass_f, notes = chords[(bar // 2) % len(chords)]

    # Warm evolving pad
    n_b = int(round(BAR_SEC * SR))
    tb = np.arange(n_b) / SR
    pad = np.zeros(n_b)
    for nf in notes:
        pad += np.sin(2 * np.pi * nf * tb) * 0.25 + np.sin(2 * np.pi * (nf * 1.003) * tb) * 0.15
    pad = lp2(pad, 900.0 + bar * 80.0) * np.hanning(n_b) * 0.11
    if bar == 15:
        pad *= np.linspace(1.0, 0.0, n_b)
    add_stereo(t_bar, pad, pad * 0.96)

    # 16th-note driving pulse (enters bar 2, climaxes bars 6-14, resolves bar 15)
    if 1 <= bar <= 14:
        step16 = BEAT_SEC / 4.0
        for s16 in range(16):
            ts = t_bar + s16 * step16
            ns = int(round(step16 * 0.9 * SR))
            t_s = np.arange(ns) / SR
            f_arp = notes[s16 % len(notes)] * (2.0 if bar >= 8 else 1.0)
            env = np.exp(-16.0 * t_s)
            arp = (np.sin(2 * np.pi * f_arp * t_s) + 0.35 * np.sin(4 * np.pi * f_arp * t_s)) * env * 0.09
            pan = 0.5 + 0.3 * np.sin(s16 * 0.9)
            add_stereo(ts, arp * (1 - pan * 0.4), arp * (0.6 + pan * 0.4))

    # Kick & Snare (4-on-the-floor from bar 1 beat 1, stops cleanly on bar 15 beat 1)
    beats_in_bar = 4 if bar < 14 else (2 if bar == 14 else 0)
    for b in range(beats_in_bar):
        tk = t_bar + b * BEAT_SEC
        nk = int(0.18 * SR)
        tk_arr = np.arange(nk) / SR
        f_k = 135.0 * np.exp(-28.0 * tk_arr) + 46.0
        kick = np.sin(2 * np.pi * np.cumsum(f_k) / SR) * np.exp(-12.0 * tk_arr) * 0.34
        add_stereo(tk, kick, kick)

        # Off-beat crisp hi-hat
        th = tk + BEAT_SEC * 0.5
        nh = int(0.05 * SR)
        hat = hp2(rng.standard_normal(nh), 6500.0) * np.exp(-65.0 * np.arange(nh) / SR) * 0.12
        add_stereo(th, hat * 0.9, hat * 1.1)

        # Snare on 2 & 4 (bars 2..14)
        if bar >= 1 and b in (1, 3):
            nsn = int(0.14 * SR)
            tsn = np.arange(nsn) / SR
            sn = (bp2(rng.standard_normal(nsn), 1800.0, 1.2) * np.exp(-22.0 * tsn) * 0.22 +
                  np.sin(2 * np.pi * 190.0 * tsn) * np.exp(-28.0 * tsn) * 0.15)
            add_stereo(tk, sn, sn)

# --- 2. Continuous 60 Hz Transformer Hum + 2.45 GHz Magnetron Bed ---
hum_env = np.where((t_all >= 2.0) & (t_all <= 28.0), 1.0, 0.25)
hum = (np.sin(2 * np.pi * 60.0 * t_all) * 0.5 + np.sin(2 * np.pi * 120.0 * t_all) * 0.35 +
       np.sin(2 * np.pi * 240.0 * t_all) * 0.15) * hum_env * 0.045
add_stereo(0.0, hum, hum)

# --- 3. Intense Kinetic SFX Synced to SCORE_DATA ---
def add_cam_whoosh(t_ev, dur=0.40, f0=260.0, f1=1800.0, amp=0.34):
    n = int(dur * SR)
    tw = np.arange(n) / SR
    noise = rng.standard_normal(n)
    # Sweep via time-varying AM + dual bandpass blend
    w_lo = bp2(noise, f0, 1.4)
    w_hi = bp2(noise, f1, 1.4)
    prog = tw / dur
    env = np.sin(np.pi * prog) ** 1.3
    sig = ((1.0 - prog) * w_lo + prog * w_hi) * env * amp
    add_stereo(max(0.0, t_ev - dur * 0.35), sig * 1.05, sig * 0.95)

def add_impact_clunk(t_ev, f_base=95.0, amp=0.38):
    n = int(0.28 * SR)
    ti = np.arange(n) / SR
    sub = np.sin(2 * np.pi * (f_base * np.exp(-12.0 * ti) + 38.0) * ti) * np.exp(-10.0 * ti)
    click = bp2(rng.standard_normal(n), 2400.0, 2.0) * np.exp(-45.0 * ti)
    sig = (sub * 0.75 + click * 0.55) * amp
    add_stereo(t_ev, sig, sig)

for ev in SCORE_DATA:
    t_ev = ev["t"]
    sfx = ev["sfx"]

    if sfx == "sub_power_on":
        n = int(0.65 * SR)
        ti = np.arange(n) / SR
        sig = np.sin(2 * np.pi * (45.0 + 90.0 * (ti / 0.65)) * ti) * np.hanning(n) * 0.40
        add_stereo(t_ev, sig, sig)
    elif sfx in ("whoosh_in", "whoosh_out"):
        f0, f1 = (240.0, 1850.0) if sfx == "whoosh_in" else (1750.0, 260.0)
        add_cam_whoosh(t_ev, 0.42, f0, f1, 0.35)
    elif sfx == "dismantle_explode":
        add_cam_whoosh(t_ev, 0.38, 300.0, 1600.0, 0.32)
        add_impact_clunk(t_ev, 110.0, 0.42)
    elif sfx == "split_snap":
        add_cam_whoosh(t_ev, 0.25, 450.0, 2400.0, 0.28)
        add_impact_clunk(t_ev, 140.0, 0.32)
    elif sfx == "servo_slide":
        n = int(0.55 * SR)
        ti = np.arange(n) / SR
        sig = bp2(rng.standard_normal(n), 1450.0, 2.5) * np.sin(np.pi * ti / 0.55) * 0.22
        add_stereo(t_ev, sig, sig * 0.85)
    elif sfx == "hv_arc_charge":
        n = int(0.65 * SR)
        ti = np.arange(n) / SR
        crackle = hp2(rng.standard_normal(n), 3200.0) * (rng.random(n) > 0.94) * 0.45
        buzz = np.sin(2 * np.pi * 120.0 * ti) * np.sin(np.pi * ti / 0.65) * 0.26
        add_stereo(t_ev, crackle + buzz, crackle * 0.8 + buzz)
    elif sfx == "magnet_clunk":
        add_impact_clunk(t_ev, 78.0, 0.45)
    elif sfx == "rf_osc_pulse":
        n = int(0.80 * SR)
        ti = np.arange(n) / SR
        f_sw = 320.0 + 960.0 * (ti / 0.80)
        sig = np.sin(2 * np.pi * np.cumsum(f_sw) / SR) * np.hanning(n) * 0.26
        add_stereo(t_ev, sig, sig * 0.95)
    elif sfx == "wave_launch":
        add_cam_whoosh(t_ev, 0.48, 520.0, 2600.0, 0.32)
    elif sfx == "gear_mesh_tick":
        for k in range(6):
            add_impact_clunk(t_ev + k * 0.085, 220.0, 0.20)
    elif sfx == "dipole_surge":
        n = int(0.75 * SR)
        ti = np.arange(n) / SR
        sig = (np.sin(2 * np.pi * 440.0 * ti) + 0.5 * np.sin(2 * np.pi * 880.0 * ti)) * np.hanning(n) * 0.22
        add_stereo(t_ev, sig, sig)
    elif sfx == "fan_air_burst":
        n = int(0.85 * SR)
        ti = np.arange(n) / SR
        sig = bp2(rng.standard_normal(n), 920.0, 0.9) * np.sin(np.pi * ti / 0.85) * 0.30
        add_stereo(t_ev, sig * 0.9, sig * 1.1)
    elif sfx == "reassemble_lock":
        add_cam_whoosh(t_ev, 0.42, 1600.0, 260.0, 0.34)
        add_impact_clunk(t_ev + 0.08, 82.0, 0.44)
    elif sfx == "system_chime":
        n = int(1.60 * SR)
        ti = np.arange(n) / SR
        ch = (np.sin(2 * np.pi * 587.33 * ti) + 0.7 * np.sin(2 * np.pi * 880.0 * ti) +
              0.5 * np.sin(2 * np.pi * 1174.66 * ti)) * np.exp(-3.2 * ti) * 0.22
        add_stereo(t_ev, ch, ch)

# Clean fade out at end of 30.0s
fade_n = int(0.60 * SR)
fade_curve = np.linspace(1.0, 0.0, fade_n)
mix_L[-fade_n:] *= fade_curve
mix_R[-fade_n:] *= fade_curve

# Soft peak limit before ffmpeg loudnorm
peak = max(np.max(np.abs(mix_L)), np.max(np.abs(mix_R)), 1e-6)
if peak > 0.92:
    mix_L *= 0.92 / peak
    mix_R *= 0.92 / peak

proj_dir = os.path.dirname(os.path.abspath(__file__))
raw_wav = os.path.join(proj_dir, "_tmp_raw.wav")
out_m4a = os.path.join(proj_dir, "microwave_oven_full_audio.m4a")

stereo = np.stack([mix_L, mix_R], axis=1)
pcm16 = np.clip(stereo * 32767.0, -32767, 32767).astype(np.int16)

import wave
with wave.open(raw_wav, "wb") as wf:
    wf.setnchannels(2)
    wf.setsampwidth(2)
    wf.setframerate(SR)
    wf.writeframes(pcm16.tobytes())

subprocess.run([
    "ffmpeg", "-y", "-i", raw_wav,
    "-af", "loudnorm=I=-14:TP=-1.0:LRA=9",
    "-c:a", "aac", "-b:a", "192k",
    "-t", f"{DURATION:.3f}",
    out_m4a
], check=True)
os.remove(raw_wav)
print(f"[OK] Generated {out_m4a} ({DURATION:.1f}s)")
