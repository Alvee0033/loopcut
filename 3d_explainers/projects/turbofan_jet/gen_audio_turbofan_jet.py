#!/usr/bin/env python3
"""
Turbofan Jet Engine — Pure NumPy Causal FFT DSP Audio & Intense Kinetic SFX
Voiceover: OFF (no spoken narration)
Background Music: ON (subtle technical underscore balanced beneath SFX)
SFX: ON (intensity: intense — kinetic impacts, risers, whooshes, turbine whine, combustor roar)
Derived strictly from turbofan_jet_score.js (128 BPM, 32 bars = 60.0s).
"""
import os
import subprocess
import numpy as np

SR = 44100
DURATION = 60.0
N_SAMPLES = int(SR * DURATION)
PROJ_DIR = os.path.dirname(os.path.abspath(__file__))
OUT_M4A = os.path.join(PROJ_DIR, "turbofan_jet_full_audio.m4a")
TMP_WAV = os.path.join(PROJ_DIR, "_tmp_turbofan_mix.wav")

BPM = 128.0
BEAT_SEC = 60.0 / BPM
BAR_SEC = BEAT_SEC * 4.0

def bt(bar, beat):
    return round(((bar - 1) * BAR_SEC) + ((beat - 1) * BEAT_SEC), 4)

SCORE_DATA = [
    {"bar": 1,  "beat": 1, "t": bt(1, 1),  "scene": 1,  "sfx": "whoosh_cinematic"},
    {"bar": 1,  "beat": 3, "t": bt(1, 3),  "scene": 1,  "sfx": "impact_punch"},
    {"bar": 2,  "beat": 1, "t": bt(2, 1),  "scene": 1,  "sfx": "cad_latch"},
    {"bar": 2,  "beat": 4, "t": bt(2, 4),  "scene": 1,  "sfx": "riser_fast"},
    {"bar": 3,  "beat": 1, "t": bt(3, 1),  "scene": 2,  "sfx": "bass_boom"},
    {"bar": 4,  "beat": 1, "t": bt(4, 1),  "scene": 2,  "sfx": "whoosh_snap"},
    {"bar": 5,  "beat": 1, "t": bt(5, 1),  "scene": 3,  "sfx": "whoosh_cinematic"},
    {"bar": 5,  "beat": 3, "t": bt(5, 3),  "scene": 3,  "sfx": "explode_hit"},
    {"bar": 6,  "beat": 3, "t": bt(6, 3),  "scene": 3,  "sfx": "cad_latch"},
    {"bar": 7,  "beat": 4, "t": bt(7, 4),  "scene": 3,  "sfx": "riser_fast"},
    {"bar": 8,  "beat": 1, "t": bt(8, 1),  "scene": 4,  "sfx": "impact_punch"},
    {"bar": 9,  "beat": 1, "t": bt(9, 1),  "scene": 4,  "sfx": "servo_sweep"},
    {"bar": 10, "beat": 1, "t": bt(10, 1), "scene": 5,  "sfx": "bass_boom"},
    {"bar": 11, "beat": 1, "t": bt(11, 1), "scene": 5,  "sfx": "cad_latch"},
    {"bar": 12, "beat": 3, "t": bt(12, 3), "scene": 5,  "sfx": "riser_fast"},
    {"bar": 13, "beat": 1, "t": bt(13, 1), "scene": 6,  "sfx": "ignite_boom"},
    {"bar": 14, "beat": 1, "t": bt(14, 1), "scene": 6,  "sfx": "whoosh_snap"},
    {"bar": 15, "beat": 3, "t": bt(15, 3), "scene": 6,  "sfx": "impact_punch"},
    {"bar": 16, "beat": 1, "t": bt(16, 1), "scene": 7,  "sfx": "whoosh_cinematic"},
    {"bar": 17, "beat": 1, "t": bt(17, 1), "scene": 7,  "sfx": "servo_sweep"},
    {"bar": 18, "beat": 1, "t": bt(18, 1), "scene": 8,  "sfx": "bass_boom"},
    {"bar": 19, "beat": 3, "t": bt(19, 3), "scene": 8,  "sfx": "riser_fast"},
    {"bar": 20, "beat": 1, "t": bt(20, 1), "scene": 9,  "sfx": "explode_hit"},
    {"bar": 20, "beat": 3, "t": bt(20, 3), "scene": 9,  "sfx": "cad_latch"},
    {"bar": 21, "beat": 3, "t": bt(21, 3), "scene": 9,  "sfx": "whoosh_snap"},
    {"bar": 22, "beat": 4, "t": bt(22, 4), "scene": 9,  "sfx": "riser_fast"},
    {"bar": 23, "beat": 1, "t": bt(23, 1), "scene": 10, "sfx": "whoosh_cinematic"},
    {"bar": 24, "beat": 3, "t": bt(24, 3), "scene": 10, "sfx": "impact_punch"},
    {"bar": 26, "beat": 1, "t": bt(26, 1), "scene": 11, "sfx": "servo_sweep"},
    {"bar": 26, "beat": 3, "t": bt(26, 3), "scene": 11, "sfx": "cad_latch"},
    {"bar": 28, "beat": 3, "t": bt(28, 3), "scene": 11, "sfx": "riser_fast"},
    {"bar": 29, "beat": 1, "t": bt(29, 1), "scene": 12, "sfx": "bass_boom"},
    {"bar": 30, "beat": 1, "t": bt(30, 1), "scene": 12, "sfx": "impact_punch"},
    {"bar": 31, "beat": 1, "t": bt(31, 1), "scene": 13, "sfx": "lock_chime"},
]

rng = np.random.default_rng(42)

# Pure NumPy FFT filters (zero scipy)
def fft_bp(sig, f_lo, f_hi):
    n = len(sig)
    freqs = np.fft.rfftfreq(n, 1.0 / SR)
    spec = np.fft.rfft(sig)
    mask = np.zeros_like(freqs)
    in_band = (freqs >= f_lo) & (freqs <= f_hi)
    mask[in_band] = 1.0
    # Smooth rolloff
    t_lo = (freqs >= f_lo * 0.7) & (freqs < f_lo)
    mask[t_lo] = 0.5 * (1.0 - np.cos(np.pi * (freqs[t_lo] - f_lo * 0.7) / max(1.0, f_lo * 0.3)))
    t_hi = (freqs > f_hi) & (freqs <= f_hi * 1.35)
    mask[t_hi] = 0.5 * (1.0 + np.cos(np.pi * (freqs[t_hi] - f_hi) / max(1.0, f_hi * 0.35)))
    return np.fft.irfft(spec * mask, n=n)

def fft_lp(sig, f_cut):
    return fft_bp(sig, 18.0, f_cut)

def fft_hp(sig, f_cut):
    return fft_bp(sig, f_cut, SR * 0.48)

mix_L = np.zeros(N_SAMPLES, dtype=np.float64)
mix_R = np.zeros(N_SAMPLES, dtype=np.float64)

def add_stereo(t_ev, sig, amp=1.0, pan=0.0):
    idx = int(round(t_ev * SR))
    if idx >= N_SAMPLES or idx + len(sig) <= 0:
        return
    s0 = max(0, -idx)
    d0 = max(0, idx)
    cnt = min(len(sig) - s0, N_SAMPLES - d0)
    if cnt <= 0:
        return
    gL = amp * np.sqrt(0.5 * (1.0 - pan))
    gR = amp * np.sqrt(0.5 * (1.0 + pan))
    chunk = sig[s0:s0 + cnt]
    mix_L[d0:d0 + cnt] += chunk * gL
    mix_R[d0:d0 + cnt] += chunk * gR

# ------------------------------------------------------------------
# 1. INTENSE KINETIC SFX GENERATORS
# ------------------------------------------------------------------
def sfx_whoosh(dur=0.48, f0=240.0, f1=2200.0, amp=0.58, pan=0.0):
    n = int(dur * SR)
    t = np.linspace(0, dur, n, endpoint=False)
    noise = rng.standard_normal(n)
    # Time-varying bandpass via swept carrier modulation + dual bands
    lo = fft_bp(noise, min(f0, f1) * 0.8, (f0 + f1) * 0.5)
    hi = fft_bp(noise, (f0 + f1) * 0.45, max(f0, f1) * 1.1)
    prog = t / dur
    env = np.sin(np.pi * prog) ** 1.4
    w = (lo * (1.0 - prog) + hi * prog) * env
    # Sub air-punch
    sub = np.sin(2 * np.pi * (f0 * 0.35 + 45.0 * (1 - prog)) * t) * np.exp(-t * 8.0) * 0.45
    add_stereo_buf = (w + sub) * amp
    return add_stereo_buf

def sfx_bass_boom(dur=0.75, amp=0.78):
    n = int(dur * SR)
    t = np.linspace(0, dur, n, endpoint=False)
    freq = 135.0 * np.exp(-t * 9.5) + 38.0
    phase = 2 * np.pi * np.cumsum(freq) / SR
    sub = np.sin(phase) * np.exp(-t * 4.2)
    click = fft_bp(rng.standard_normal(n), 800, 3200) * np.exp(-t * 45.0) * 0.45
    return np.tanh((sub + click) * 1.25) * amp

def sfx_impact_punch(dur=0.45, amp=0.75):
    n = int(dur * SR)
    t = np.linspace(0, dur, n, endpoint=False)
    freq = 180.0 * np.exp(-t * 16.0) + 48.0
    phase = 2 * np.pi * np.cumsum(freq) / SR
    body = np.sin(phase) * np.exp(-t * 7.5)
    snap = fft_bp(rng.standard_normal(n), 1200, 5200) * np.exp(-t * 32.0) * 0.6
    return np.tanh((body + snap) * 1.3) * amp

def sfx_explode_hit(dur=0.85, amp=0.82):
    n = int(dur * SR)
    t = np.linspace(0, dur, n, endpoint=False)
    boom = sfx_bass_boom(dur, amp=0.85)
    shatter = fft_bp(rng.standard_normal(n), 1800, 6800) * np.exp(-t * 11.0) * 0.55
    metal = np.sin(2 * np.pi * 1120.0 * t) * np.exp(-t * 14.0) * 0.25
    return (boom + (shatter + metal) * amp) * 0.9

def sfx_riser(dur=0.85, amp=0.52):
    n = int(dur * SR)
    t = np.linspace(0, dur, n, endpoint=False)
    prog = t / dur
    f_sweep = 160.0 * (1.0 + 11.0 * (prog ** 2.2))
    phase = 2 * np.pi * np.cumsum(f_sweep) / SR
    tone = np.sin(phase) * 0.45 + np.sin(2.0 * phase) * 0.25
    air = fft_bp(rng.standard_normal(n), 700, 5500) * (prog ** 1.8) * 0.65
    env = (prog ** 1.5) * np.exp(-np.maximum(0.0, t - dur * 0.92) * 35.0)
    return (tone + air) * env * amp

def sfx_cad_latch(dur=0.22, amp=0.55):
    n = int(dur * SR)
    t = np.linspace(0, dur, n, endpoint=False)
    c1 = np.sin(2 * np.pi * 1950.0 * t) * np.exp(-t * 48.0)
    c2 = np.sin(2 * np.pi * 3100.0 * np.maximum(0, t - 0.045)) * np.exp(-np.maximum(0, t - 0.045) * 55.0) * (t >= 0.045)
    click_n = fft_bp(rng.standard_normal(n), 2200, 6500) * np.exp(-t * 60.0) * 0.5
    return (c1 + c2 + click_n) * amp

def sfx_servo_sweep(dur=0.65, amp=0.48):
    n = int(dur * SR)
    t = np.linspace(0, dur, n, endpoint=False)
    prog = t / dur
    freq = 480.0 + 920.0 * np.sin(np.pi * prog)
    phase = 2 * np.pi * np.cumsum(freq) / SR
    whine = (np.sin(phase) * 0.45 + np.sin(2.0 * phase) * 0.2) * np.sin(np.pi * prog)
    air = fft_bp(rng.standard_normal(n), 1100, 2600) * np.sin(np.pi * prog) * 0.4
    return (whine + air) * amp

def sfx_ignite_boom(dur=1.1, amp=0.80):
    n = int(dur * SR)
    t = np.linspace(0, dur, n, endpoint=False)
    roar = fft_bp(rng.standard_normal(n), 85, 620) * np.sin(np.pi * t / dur) ** 0.6 * np.exp(-t * 1.4)
    boom = sfx_bass_boom(dur, amp=0.75)
    return (boom + roar * 0.75) * amp

def sfx_lock_chime(dur=1.6, amp=0.52):
    n = int(dur * SR)
    t = np.linspace(0, dur, n, endpoint=False)
    freqs = [523.25, 659.25, 783.99, 1046.50]
    sig = np.zeros(n)
    for i, f in enumerate(freqs):
        dt = np.maximum(0.0, t - i * 0.055)
        mask = t >= i * 0.055
        sig += np.sin(2 * np.pi * f * dt) * np.exp(-dt * 2.4) * mask * 0.28
    return sig * amp

# Trigger all SCORE_DATA SFX events
for i, ev in enumerate(SCORE_DATA):
    t_ev = ev["t"]
    pan = -0.22 if (i % 2 == 0) else 0.22
    kind = ev["sfx"]
    if kind == "whoosh_cinematic":
        add_stereo(t_ev, sfx_whoosh(0.50, 240, 2300, 0.62), 1.0, pan)
    elif kind == "whoosh_snap":
        add_stereo(t_ev, sfx_whoosh(0.30, 1800, 320, 0.56), 1.0, -pan)
    elif kind == "bass_boom":
        add_stereo(t_ev, sfx_bass_boom(0.75, 0.78), 1.0, 0.0)
    elif kind == "impact_punch":
        add_stereo(t_ev, sfx_impact_punch(0.45, 0.74), 1.0, pan * 0.5)
    elif kind == "explode_hit":
        add_stereo(t_ev, sfx_explode_hit(0.85, 0.80), 1.0, 0.0)
    elif kind == "riser_fast":
        add_stereo(max(0.0, t_ev - 0.15), sfx_riser(0.60, 0.52), 1.0, 0.0)
    elif kind == "cad_latch":
        add_stereo(t_ev, sfx_cad_latch(0.22, 0.58), 1.0, pan)
    elif kind == "servo_sweep":
        add_stereo(t_ev, sfx_servo_sweep(0.65, 0.50), 1.0, pan)
    elif kind == "ignite_boom":
        add_stereo(t_ev, sfx_ignite_boom(1.10, 0.82), 1.0, 0.0)
    elif kind == "lock_chime":
        add_stereo(t_ev, sfx_lock_chime(1.60, 0.55), 1.0, 0.0)

# ------------------------------------------------------------------
# 2. CONTINUOUS PHYSICALLY-MODELED TURBOFAN ACOUSTICS
# ------------------------------------------------------------------
t_all = np.linspace(0, DURATION, N_SAMPLES, endpoint=False)
# Throttle profile: spool up 0->0.82 in bars 1-2, cruise 0.82, max takeoff 1.0 in bars 29-30, settle 0.45 at finale
throttle = np.ones(N_SAMPLES) * 0.82
spool_mask = t_all < 3.75
throttle[spool_mask] = 0.20 + 0.62 * (t_all[spool_mask] / 3.75) ** 0.75
takeoff_mask = (t_all >= 52.5) & (t_all < 56.25)
throttle[takeoff_mask] = 1.00
finale_mask = t_all >= 56.25
throttle[finale_mask] = 0.82 - 0.42 * ((t_all[finale_mask] - 56.25) / 3.75)

# N1 Fan BPF (~64.9 Hz * 18 blades * throttle -> ~750-1168 Hz) + N2 whine (~277.5 Hz * 8)
f_n1_bpf = (3894.0 / 60.0) * 18.0 * throttle
f_n2_whine = (16650.0 / 60.0) * 8.0 * throttle
ph_n1 = 2 * np.pi * np.cumsum(f_n1_bpf) / SR
ph_n2 = 2 * np.pi * np.cumsum(f_n2_whine) / SR
turbine_whine = (np.sin(ph_n1) * 0.045 + np.sin(ph_n2) * 0.028) * (0.4 + 0.6 * throttle)

# Combustor & Jet Exhaust Roar (emphasized during combustor/HPT/exhaust/takeoff scenes)
jet_noise = rng.standard_normal(N_SAMPLES)
jet_roar = fft_bp(jet_noise, 90.0, 480.0) * (0.10 + 0.16 * throttle)
jet_hiss = fft_bp(jet_noise, 1400.0, 4800.0) * (0.04 + 0.08 * throttle)

# Boost combustor roar in Scene 6 (22.5-28.125s) and Scene 12 (52.5-56.25s)
comb_boost = np.ones(N_SAMPLES)
comb_boost[(t_all >= 22.5) & (t_all < 28.125)] = 1.65
comb_boost[(t_all >= 41.25) & (t_all < 46.875)] = 1.45
comb_boost[(t_all >= 52.5) & (t_all < 56.25)] = 1.80

engine_bed = (turbine_whine + jet_roar + jet_hiss) * comb_boost
fade_end = np.minimum(1.0, np.maximum(0.0, (DURATION - t_all) / 1.2))
engine_bed *= fade_end
mix_L += engine_bed * 0.85
mix_R += engine_bed * 0.85

# ------------------------------------------------------------------
# 3. SUBTLE EVOLVING BACKGROUND MUSIC UNDERSCORE (NO VO, BALANCED UNDER SFX)
# ------------------------------------------------------------------
music_L = np.zeros(N_SAMPLES, dtype=np.float64)
music_R = np.zeros(N_SAMPLES, dtype=np.float64)

# Root progression in D minor / Dorian technical underscore: D2, Bb1, C2, A1
chords = [
    (73.42, [146.83, 220.00, 261.63, 329.63]),  # Dm9
    (58.27, [116.54, 174.61, 220.00, 293.66]),  # Bbmaj7
    (65.41, [130.81, 196.00, 246.94, 293.66]),  # C6/9
    (55.00, [110.00, 164.81, 220.00, 261.63]),  # Am7
]
for bar in range(32):
    t0 = bar * BAR_SEC
    t1 = min(DURATION, (bar + 1) * BAR_SEC)
    i0, i1 = int(t0 * SR), int(t1 * SR)
    tb = t_all[i0:i1] - t0
    root, notes = chords[(bar // 2) % 4]
    # Warm pad
    pad = np.zeros_like(tb)
    for nf in notes:
        pad += np.sin(2 * np.pi * nf * tb) * 0.18
    pad_env = np.maximum(0.0, np.sin(np.pi * np.minimum(1.0, tb / BAR_SEC))) ** 0.35
    # Subtle 8th-note technical pulse (active bars 4..30)
    pulse = np.zeros_like(tb)
    if 4 <= bar <= 29:
        for step in range(8):
            ts = step * (BEAT_SEC * 0.5)
            dt = tb - ts
            m = dt >= 0
            f_p = root * (2.0 if step % 2 == 1 else 1.0)
            pulse[m] += np.sin(2 * np.pi * f_p * dt[m]) * np.exp(-dt[m] * 14.0) * 0.22
    # Subtle soft kick on beats 1 & 3 (bars 2..29)
    kick = np.zeros_like(tb)
    if 2 <= bar <= 29:
        for b in (0, 2):
            tb0 = b * BEAT_SEC
            dt = tb - tb0
            m = dt >= 0
            kf = 95.0 * np.exp(-dt[m] * 18.0) + 46.0
            kph = 2 * np.pi * np.cumsum(kf) / SR
            kick[m] += np.sin(kph) * np.exp(-dt[m] * 9.0) * 0.32

    sec_gain = 0.16 if bar < 4 else (0.20 if bar < 20 else (0.24 if bar < 30 else 0.14))
    bar_sig = fft_lp(pad * pad_env + pulse + kick, 2600.0) * sec_gain
    music_L[i0:i1] += bar_sig
    music_R[i0:i1] += bar_sig

music_L *= fade_end
music_R *= fade_end

final_L = mix_L + music_L
final_R = mix_R + music_R

# Soft clip protection & write 16-bit stereo WAV
peak = max(1e-6, np.max(np.abs(final_L)), np.max(np.abs(final_R)))
if peak > 0.95:
    final_L = final_L / peak * 0.92
    final_R = final_R / peak * 0.92

stereo = np.stack([final_L, final_R], axis=1)
pcm = (np.clip(stereo, -1.0, 1.0) * 32767.0).astype(np.int16)

import wave
with wave.open(TMP_WAV, "wb") as wf:
    wf.setnchannels(2)
    wf.setsampwidth(2)
    wf.setframerate(SR)
    wf.writeframes(pcm.tobytes())

# Master to -14 LUFS M4A
cmd = [
    "ffmpeg", "-y", "-i", TMP_WAV,
    "-af", "loudnorm=I=-14:TP=-1.0:LRA=9",
    "-c:a", "aac", "-b:a", "192k", "-t", str(DURATION),
    OUT_M4A,
]
subprocess.run(cmd, check=True)
if os.path.exists(TMP_WAV):
    os.remove(TMP_WAV)
print(f"[OK] Mastered {OUT_M4A} ({DURATION}s)")
