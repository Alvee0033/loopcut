#!/usr/bin/env python3
"""
Pure NumPy causal FFT DSP + edge-tts + ffmpeg loudnorm audio generator
for USAF Cloud One Breach (90.0s, 18 scenes x 5.0s, 132 BPM).
NO scipy used.
"""

import os
import subprocess
import wave
import numpy as np

SR = 48000
DURATION = 90.0
N_SAMPLES = int(SR * DURATION)
BPM = 132.0
BEAT_SEC = 60.0 / BPM
SIXTEENTH_SEC = BEAT_SEC / 4.0

OUT_DIR = "/home/alvee/Desktop/USAF_CloudOne_Breach"
OUT_WAV = "/tmp/cloudone_premaster.wav"
OUT_M4A = os.path.join(OUT_DIR, "cloudone_full_audio.m4a")
VO_CACHE_DIR = "/tmp/cloudone_vo_v1"
TTS_PYTHON = os.path.expanduser("~/.tts-venv/bin/python")
VOICE = "en-US-AndrewNeural"

# 18-scene dramatic clickbait-hook VO script (each fits cleanly within 5.0s)
VO_LINES = [
    # S01 (0-5s)
    "They hacked the U.S. Air Force cloud. Welcome to Cloud One.",
    # S02 (5-10s)
    "Built by Leidos across AWS, Azure, Google, and Oracle.",
    # S03 (10-15s)
    "During a live system upgrade, hackers slipped through an unpatched gap.",
    # S04 (15-20s)
    "They hit the Control Plane, the universal remote for the entire cloud.",
    # S05 (20-25s)
    "Inside sat CBC2, aggregating North American air defense radar.",
    # S06 (25-30s)
    "And TICMS, tracking combat munitions across two hundred global sites.",
    # S07 (30-35s)
    "Emergency lockdown. Migrations paused. Application updates blocked.",
    # S08 (35-40s)
    "Admin keys revoked as U.S. Cyber Command rushed in to assess the damage.",
    # S09 (40-45s)
    "Automated attacks break out in under thirty seconds, outpacing humans.",
    # S10 (45-50s)
    "Enter Behavioral Cyber AI, spotting rogue credentials in milliseconds.",
    # S11 (50-55s)
    "Thirty-second attack versus eight-millisecond autonomous containment.",
    # S12 (55-60s)
    "Zero Trust Architecture: never trust, always verify every single token.",
    # S13 (60-65s)
    "Workload microsegmentation slams firebreaks across R.D.P., S.S.H., and S.M.B.",
    # S14 (65-70s)
    "Lateral paths choked. The breach is trapped in one quarantined container.",
    # S15 (70-75s)
    "CBC2 radar and TICMS munitions grids verified clean and shielded.",
    # S16 (75-80s)
    "Continuous telemetry locks down every workload and API identity.",
    # S17 (80-85s)
    "Mission resilience restored at machine speed against future threats.",
    # S18 (85-90s)
    "They hacked the Air Force cloud. Autonomous Cyber AI shut it down.",
]


# ==============================================================================
# Pure NumPy Causal FFT DSP (2nd-order Butterworth IIR evaluated in rfft domain)
# ==============================================================================
def _biquad_fft(x: np.ndarray, b0: float, b1: float, b2: float, a1: float, a2: float) -> np.ndarray:
    n = len(x)
    nfft = 1 << int(np.ceil(np.log2(n + 4096)))
    k = np.fft.rfftfreq(nfft, d=1.0 / SR)
    w = 2.0 * np.pi * k / SR
    z1 = np.exp(-1j * w)
    z2 = z1 * z1
    H = (b0 + b1 * z1 + b2 * z2) / (1.0 + a1 * z1 + a2 * z2)
    X = np.fft.rfft(x, n=nfft)
    y = np.fft.irfft(X * H, n=nfft)[:n]
    return y.astype(np.float32)


def lp2(x: np.ndarray, cutoff: float, q: float = 0.7071) -> np.ndarray:
    cutoff = float(np.clip(cutoff, 20.0, SR * 0.45))
    w0 = 2.0 * np.pi * cutoff / SR
    alpha = np.sin(w0) / (2.0 * q)
    cosw = np.cos(w0)
    a0 = 1.0 + alpha
    b0 = ((1.0 - cosw) * 0.5) / a0
    b1 = (1.0 - cosw) / a0
    b2 = b0
    a1 = (-2.0 * cosw) / a0
    a2 = (1.0 - alpha) / a0
    return _biquad_fft(x, b0, b1, b2, a1, a2)


def hp2(x: np.ndarray, cutoff: float, q: float = 0.7071) -> np.ndarray:
    cutoff = float(np.clip(cutoff, 20.0, SR * 0.45))
    w0 = 2.0 * np.pi * cutoff / SR
    alpha = np.sin(w0) / (2.0 * q)
    cosw = np.cos(w0)
    a0 = 1.0 + alpha
    b0 = ((1.0 + cosw) * 0.5) / a0
    b1 = -(1.0 + cosw) / a0
    b2 = b0
    a1 = (-2.0 * cosw) / a0
    a2 = (1.0 - alpha) / a0
    return _biquad_fft(x, b0, b1, b2, a1, a2)


def bp2(x: np.ndarray, center: float, q: float = 1.4) -> np.ndarray:
    center = float(np.clip(center, 30.0, SR * 0.45))
    w0 = 2.0 * np.pi * center / SR
    alpha = np.sin(w0) / (2.0 * q)
    cosw = np.cos(w0)
    a0 = 1.0 + alpha
    b0 = alpha / a0
    b1 = 0.0
    b2 = -alpha / a0
    a1 = (-2.0 * cosw) / a0
    a2 = (1.0 - alpha) / a0
    return _biquad_fft(x, b0, b1, b2, a1, a2)


def stereo_filter(buf: np.ndarray, fn, *args, **kwargs) -> np.ndarray:
    out = np.empty_like(buf)
    out[:, 0] = fn(buf[:, 0], *args, **kwargs)
    out[:, 1] = fn(buf[:, 1], *args, **kwargs)
    return out


def add_stereo(dst: np.ndarray, mono_or_stereo: np.ndarray, start_s: float, gain_l: float = 1.0, gain_r: float = None):
    if gain_r is None:
        gain_r = gain_l
    idx = int(round(start_s * SR))
    if idx >= N_SAMPLES:
        return
    if idx < 0:
        mono_or_stereo = mono_or_stereo[-idx:]
        idx = 0
    end = min(N_SAMPLES, idx + len(mono_or_stereo))
    length = end - idx
    if length <= 0:
        return
    seg = mono_or_stereo[:length]
    if seg.ndim == 1:
        dst[idx:end, 0] += seg * gain_l
        dst[idx:end, 1] += seg * gain_r
    else:
        dst[idx:end, 0] += seg[:, 0] * gain_l
        dst[idx:end, 1] += seg[:, 1] * gain_r


def midi_to_hz(m: float) -> float:
    return 440.0 * (2.0 ** ((m - 69.0) / 12.0))


def poly_saw(freq: np.ndarray | float, n: int, phase0: float = 0.0) -> np.ndarray:
    if np.ndim(freq) == 0:
        ph = (phase0 + np.arange(n, dtype=np.float64) * (float(freq) / SR)) % 1.0
    else:
        ph = (phase0 + np.cumsum(freq / SR)) % 1.0
    return (2.0 * ph - 1.0).astype(np.float32)


# ==============================================================================
# 1. 132 BPM Dark Cyber-Thriller Synthwave (Dm -> Bb -> C -> Am)
# ==============================================================================
def build_music_bed() -> np.ndarray:
    rng = np.random.default_rng(132)
    bed = np.zeros((N_SAMPLES, 2), dtype=np.float32)

    # Chord progression: Dm -> Bb -> C -> Am (2 bars per chord = 8 bars = 32 beats)
    # MIDI notes: [bass_root, arp_1, arp_2, arp_3, arp_4]
    chords = [
        (38, [50, 57, 62, 65]),  # Dm
        (34, [46, 53, 58, 62]),  # Bb
        (36, [48, 55, 60, 64]),  # C
        (33, [45, 52, 57, 60]),  # Am
    ]

    # --- A. Deep Rolling Reese Sub-Bass ---
    t_all = np.arange(N_SAMPLES, dtype=np.float64) / SR
    beat_idx_all = t_all / BEAT_SEC
    bar_idx_all = (beat_idx_all // 4).astype(int)
    chord_idx_all = (bar_idx_all // 2) % 4
    bass_hz = np.array([midi_to_hz(chords[c][0]) for c in chord_idx_all], dtype=np.float64)

    reese_1 = poly_saw(bass_hz * 0.996, N_SAMPLES, 0.0)
    reese_2 = poly_saw(bass_hz * 1.004, N_SAMPLES, 0.37)
    reese_sub = np.sin(2.0 * np.pi * np.cumsum(bass_hz / SR)).astype(np.float32)
    reese_raw = 0.42 * reese_1 + 0.42 * reese_2 + 0.55 * reese_sub
    reese_filt = lp2(reese_raw, 210.0, q=1.1)

    # Sidechain pump on every beat
    beat_phase = beat_idx_all % 1.0
    sidechain = (1.0 - 0.68 * np.exp(-beat_phase * 7.5)).astype(np.float32)
    reese_ducked = reese_filt * sidechain
    bed[:, 0] += reese_ducked * 0.38
    bed[:, 1] += reese_ducked * 0.38

    # --- B. Juno-106 16th-Note Keyboard Arp ---
    arp_bus = np.zeros((N_SAMPLES, 2), dtype=np.float32)
    total_16ths = int(DURATION / SIXTEENTH_SEC)
    note_len = int(SIXTEENTH_SEC * 0.92 * SR)
    env_arp = np.exp(-np.linspace(0, 5.5, note_len, dtype=np.float32))
    env_arp[: min(48, note_len)] *= np.linspace(0, 1, min(48, note_len), dtype=np.float32)

    arp_pattern = [0, 1, 2, 3, 2, 1, 3, 2]
    for step in range(total_16ths):
        t_step = step * SIXTEENTH_SEC
        bar = int(t_step / (4.0 * BEAT_SEC))
        c_idx = (bar // 2) % 4
        notes = chords[c_idx][1]
        midi_n = notes[arp_pattern[step % len(arp_pattern)]]
        hz = midi_to_hz(midi_n)
        s1 = poly_saw(hz * 0.998, note_len, 0.0)
        s2 = poly_saw(hz * 1.002, note_len, 0.25)
        sq = np.sign(np.sin(2.0 * np.pi * hz * np.arange(note_len) / SR)).astype(np.float32)
        tone = (0.42 * s1 + 0.42 * s2 + 0.22 * sq) * env_arp
        # Alternate stereo pan slightly for wide Juno chorus feel
        pan = 0.5 + 0.24 * np.sin(step * 0.7)
        add_stereo(arp_bus, tone, t_step, gain_l=(1.0 - pan) * 0.42, gain_r=pan * 0.42)

    arp_bus = stereo_filter(arp_bus, lp2, 2600.0, q=0.9)
    arp_bus = stereo_filter(arp_bus, hp2, 220.0, q=0.7)
    bed += arp_bus

    # --- C. Punchy Kick + Gated Snare + 16th Hi-Hat ---
    # Kick
    k_len = int(0.24 * SR)
    tk = np.arange(k_len, dtype=np.float64) / SR
    kf = 46.0 + 135.0 * np.exp(-tk * 38.0)
    kick = np.sin(2.0 * np.pi * np.cumsum(kf / SR)).astype(np.float32) * np.exp(-tk * 14.0).astype(np.float32)
    kick = lp2(kick + 0.18 * np.tanh(kick * 3.0), 180.0, q=0.8)

    # Gated Snare (beats 2 and 4)
    sn_len = int(0.22 * SR)
    tsn = np.arange(sn_len, dtype=np.float64) / SR
    sn_body = np.sin(2.0 * np.pi * 175.0 * tsn * np.exp(-tsn * 4.0)).astype(np.float32) * np.exp(-tsn * 18.0).astype(np.float32)
    sn_noise = rng.normal(0, 1, sn_len).astype(np.float32)
    sn_noise = hp2(lp2(sn_noise, 6800.0), 900.0)
    gate_env = np.where(tsn < 0.14, 1.0, np.exp(-(tsn - 0.14) * 55.0)).astype(np.float32)
    snare = 0.45 * sn_body + 0.55 * sn_noise * gate_env

    # Crisp 16th hi-hat
    hh_len = int(0.055 * SR)
    thh = np.arange(hh_len, dtype=np.float64) / SR
    hh = hp2(rng.normal(0, 1, hh_len).astype(np.float32), 7500.0) * np.exp(-thh * 65.0).astype(np.float32)

    total_beats = int(DURATION / BEAT_SEC)
    for b in range(total_beats):
        tb = b * BEAT_SEC
        add_stereo(bed, kick, tb, 0.52, 0.52)
        if b % 2 == 1:
            add_stereo(bed, snare, tb, 0.34, 0.34)
        for sub in range(4):
            gain_hh = 0.13 if sub == 2 else 0.06
            add_stereo(bed, hh, tb + sub * SIXTEENTH_SEC, gain_hh, gain_hh)

    # --- D. Act-Turn Risers & Impacts at 15s, 30s, 45s, 65s, 85s ---
    for t_turn in [15.0, 30.0, 45.0, 65.0, 85.0]:
        # 2.0s noise + pitch riser leading INTO t_turn
        r_dur = 2.0
        r_n = int(r_dur * SR)
        tr = np.linspace(0.0, 1.0, r_n, dtype=np.float32)
        r_noise = bp2(rng.normal(0, 1, r_n).astype(np.float32), 1400.0, q=1.2)
        r_sweep = np.sin(2.0 * np.pi * np.cumsum((120.0 + 980.0 * (tr ** 2.2)) / SR)).astype(np.float32)
        riser = (0.35 * r_noise + 0.30 * r_sweep) * (tr ** 2.4)
        add_stereo(bed, riser, t_turn - r_dur, 0.38, 0.38)

        # Sub boom impact AT t_turn
        b_n = int(1.1 * SR)
        tb = np.arange(b_n, dtype=np.float64) / SR
        boom = np.sin(2.0 * np.pi * np.cumsum((110.0 * np.exp(-tb * 4.5) + 36.0) / SR)).astype(np.float32)
        boom *= np.exp(-tb * 3.8).astype(np.float32)
        add_stereo(bed, boom, t_turn, 0.62, 0.62)

    return bed


# ==============================================================================
# 2. Dramatic Cyber & Aerospace SFX
# ==============================================================================
def build_sfx_layer() -> np.ndarray:
    rng = np.random.default_rng(2026)
    sfx = np.zeros((N_SAMPLES, 2), dtype=np.float32)

    # 1) Stealth fighter jet afterburner flyby (S01: 0.2s & S18: 85.2s)
    def jet_flyby(start_s: float):
        dur = 4.2
        n = int(dur * SR)
        t = np.linspace(-1.0, 1.0, n, dtype=np.float32)
        raw = rng.normal(0, 1, n).astype(np.float32)
        roar = lp2(raw, 650.0, q=0.9) + 0.45 * bp2(raw, 1800.0, q=1.1)
        doppler = np.sin(2.0 * np.pi * np.cumsum((190.0 - 95.0 * np.tanh(t * 2.5)) / SR)).astype(np.float32)
        env = np.exp(- (t ** 2) * 3.2).astype(np.float32)
        jet = (roar * 0.48 + doppler * 0.25) * env
        pan_l = np.clip(0.85 - 0.7 * ((t + 1.0) * 0.5), 0.1, 0.9)
        pan_r = 1.0 - pan_l
        idx = int(start_s * SR)
        end = min(N_SAMPLES, idx + n)
        l = end - idx
        sfx[idx:end, 0] += jet[:l] * pan_l[:l] * 0.75
        sfx[idx:end, 1] += jet[:l] * pan_r[:l] * 0.75

    jet_flyby(0.2)
    jet_flyby(85.2)

    # 2) Radar sonar pings (S02: 5.0–10.0s)
    for tp in [5.4, 6.8, 8.2, 9.4]:
        pn = int(0.85 * SR)
        t = np.arange(pn, dtype=np.float64) / SR
        ping = np.sin(2.0 * np.pi * 1380.0 * t).astype(np.float32) * np.exp(-t * 5.2).astype(np.float32)
        add_stereo(sfx, ping, tp, 0.26, 0.22)

    # 3) Firewall power-down hum + red breach alarm klaxon pulse (S03–S05: 10.0–25.0s)
    pd_n = int(2.2 * SR)
    t_pd = np.arange(pd_n, dtype=np.float64) / SR
    power_down = np.sin(2.0 * np.pi * np.cumsum((240.0 * np.exp(-t_pd * 1.2) + 35.0) / SR)).astype(np.float32)
    power_down *= np.exp(-t_pd * 1.1).astype(np.float32)
    add_stereo(sfx, power_down, 10.3, 0.35, 0.35)

    for tk in np.arange(15.2, 24.5, 1.35):
        kn = int(0.45 * SR)
        t = np.arange(kn, dtype=np.float64) / SR
        klax = (np.sin(2.0 * np.pi * (620.0 - 140.0 * t) * t) + 0.4 * np.sin(2.0 * np.pi * 1240.0 * t)).astype(np.float32)
        klax = lp2(klax, 2200.0) * np.exp(-t * 5.0).astype(np.float32)
        add_stereo(sfx, klax, float(tk), 0.22, 0.22)

    # 4) Emergency lockdown slam + admin key shatter (S07–S08: 30.0–40.0s)
    slam_n = int(0.9 * SR)
    ts = np.arange(slam_n, dtype=np.float64) / SR
    slam = (np.sin(2.0 * np.pi * np.cumsum((140.0 * np.exp(-ts * 8.0) + 42.0) / SR)).astype(np.float32) * 0.7
            + lp2(rng.normal(0, 1, slam_n).astype(np.float32), 1100.0) * np.exp(-ts * 14.0).astype(np.float32) * 0.5)
    add_stereo(sfx, slam, 30.1, 0.55, 0.55)

    # Admin key shatter (crystalline high-freq burst)
    sh_n = int(0.75 * SR)
    tsh = np.arange(sh_n, dtype=np.float64) / SR
    shatter = hp2(rng.normal(0, 1, sh_n).astype(np.float32), 4200.0) * np.exp(-tsh * 9.0).astype(np.float32)
    shatter += np.sin(2.0 * np.pi * 3400.0 * tsh).astype(np.float32) * np.exp(-tsh * 14.0).astype(np.float32) * 0.35
    add_stereo(sfx, shatter, 35.4, 0.32, 0.38)

    # 5) Rapid lateral-infection zaps (S09: 40.0–45.0s)
    for i, tz in enumerate(np.arange(40.3, 44.7, 0.42)):
        zn = int(0.14 * SR)
        tz_arr = np.arange(zn, dtype=np.float64) / SR
        zap = poly_saw(np.linspace(1900.0, 260.0, zn), zn) * np.exp(-tz_arr * 22.0).astype(np.float32)
        pan = 0.25 if i % 2 == 0 else 0.75
        add_stereo(sfx, zap, float(tz), (1.0 - pan) * 0.32, pan * 0.32)

    # 6) Cyber AI neural awakening chime + machine-speed scan ticks (S10–S11: 45.0–55.0s)
    ch_n = int(1.8 * SR)
    tch = np.arange(ch_n, dtype=np.float64) / SR
    chime = (
        np.sin(2.0 * np.pi * 587.33 * tch) * 0.4
        + np.sin(2.0 * np.pi * 880.00 * tch) * 0.35
        + np.sin(2.0 * np.pi * 1174.66 * tch) * 0.25
    ).astype(np.float32) * np.exp(-tch * 2.1).astype(np.float32)
    add_stereo(sfx, chime, 45.25, 0.36, 0.36)

    for i, tt in enumerate(np.arange(48.0, 54.8, 0.16)):
        tn = int(0.03 * SR)
        tt_arr = np.arange(tn, dtype=np.float64) / SR
        tick = np.sin(2.0 * np.pi * 2400.0 * tt_arr).astype(np.float32) * np.exp(-tt_arr * 90.0).astype(np.float32)
        add_stereo(sfx, tick, float(tt), 0.14 if i % 2 == 0 else 0.08, 0.08 if i % 2 == 0 else 0.14)

    # 7) Laser microsegmentation wall slams (S13–S14: 60.0–70.0s)
    for tw in [60.2, 62.6, 65.2, 67.8]:
        wn = int(0.65 * SR)
        tw_arr = np.arange(wn, dtype=np.float64) / SR
        laser = poly_saw(np.linspace(1400.0, 90.0, wn), wn)
        laser = lp2(laser, 3200.0) * np.exp(-tw_arr * 6.5).astype(np.float32)
        add_stereo(sfx, laser, tw, 0.36, 0.36)

    # 8) Clean emerald lock chime (S16–S17: 75.0–85.0s)
    for tl in [75.4, 80.4]:
        ln = int(1.6 * SR)
        tl_arr = np.arange(ln, dtype=np.float64) / SR
        lock = (
            np.sin(2.0 * np.pi * 523.25 * tl_arr) * 0.38
            + np.sin(2.0 * np.pi * 659.25 * tl_arr) * 0.34
            + np.sin(2.0 * np.pi * 1046.50 * tl_arr) * 0.28
        ).astype(np.float32) * np.exp(-tl_arr * 2.5).astype(np.float32)
        add_stereo(sfx, lock, tl, 0.32, 0.32)

    return sfx


# ==============================================================================
# 3. Loud, Punchy edge-tts (en-US-AndrewNeural) 18-Scene VO
# ==============================================================================
def synthesize_vo_clips() -> list[np.ndarray]:
    os.makedirs(VO_CACHE_DIR, exist_ok=True)
    clips = []

    # Generate any missing MP3s in one batch subprocess using ~/.tts-venv/bin/python
    missing = []
    for i, text in enumerate(VO_LINES):
        mp3_path = os.path.join(VO_CACHE_DIR, f"vo_{i:02d}.mp3")
        if not os.path.exists(mp3_path) or os.path.getsize(mp3_path) < 1000:
            missing.append((i, text, mp3_path))

    if missing:
        script_lines = [
            "import asyncio, edge_tts",
            "async def main():",
        ]
        for i, text, mp3_path in missing:
            safe_txt = text.replace('"', '\\"')
            script_lines.append(
                f'    await edge_tts.Communicate("{safe_txt}", "{VOICE}", rate="+6%").save("{mp3_path}")'
            )
        script_lines.append("asyncio.run(main())")
        subprocess.run([TTS_PYTHON, "-c", "\n".join(script_lines)], check=True)

    for i in range(len(VO_LINES)):
        mp3_path = os.path.join(VO_CACHE_DIR, f"vo_{i:02d}.mp3")
        wav_path = os.path.join(VO_CACHE_DIR, f"vo_{i:02d}.wav")
        if not os.path.exists(wav_path):
            subprocess.run(
                ["ffmpeg", "-y", "-i", mp3_path, "-ar", str(SR), "-ac", "1", "-f", "wav", wav_path],
                check=True,
                stdout=subprocess.DEVNULL,
                stderr=subprocess.DEVNULL,
            )
        with wave.open(wav_path, "rb") as wf:
            pcm = np.frombuffer(wf.readframes(wf.getnframes()), dtype=np.int16).astype(np.float32) / 32768.0

        # Trim leading/trailing silence
        nz = np.where(np.abs(pcm) > 0.008)[0]
        if len(nz) > 0:
            pcm = pcm[max(0, nz[0] - 480) : min(len(pcm), nz[-1] + 960)]

        # Fit within 4.60s max per 5.0s scene
        max_len = int(4.60 * SR)
        if len(pcm) > max_len:
            idx_resample = np.linspace(0, len(pcm) - 1, max_len)
            pcm = np.interp(idx_resample, np.arange(len(pcm)), pcm).astype(np.float32)

        # VO DSP: 110 Hz HP + 2.8 kHz presence boost (+4.0 dB -> +0.585 linear) + gentle compression
        pcm = hp2(pcm, 110.0, q=0.7071)
        pcm = pcm + 0.585 * bp2(pcm, 2800.0, q=1.2)
        pcm = np.tanh(pcm * 1.45) / 1.15
        clips.append(pcm.astype(np.float32))

    return clips


def main():
    print("[1/4] Synthesizing 132 BPM Dark Cyber-Thriller Synthwave bed...")
    music = build_music_bed()

    print("[2/4] Synthesizing Cyber & Aerospace SFX layer...")
    sfx = build_sfx_layer()

    print("[3/4] Generating & processing 18-scene edge-tts VO (en-US-AndrewNeural)...")
    vo_clips = synthesize_vo_clips()
    vo_bus = np.zeros((N_SAMPLES, 2), dtype=np.float32)
    speech_env = np.zeros(N_SAMPLES, dtype=np.float32)

    for i, clip in enumerate(vo_clips):
        t_start = 0.35 if i == 0 else i * 5.0 + 0.25
        add_stereo(vo_bus, clip, t_start, 1.0, 1.0)
        idx = int(t_start * SR)
        end = min(N_SAMPLES, idx + len(clip))
        if end > idx:
            speech_env[idx:end] = 1.0

    # Smooth speech envelope for -8.5 dB music ducking during speech (0.38)
    smooth_env = lp2(speech_env, 4.5, q=0.7071)
    smooth_env = np.clip(smooth_env, 0.0, 1.0)
    duck_gain = (1.0 - (1.0 - 0.38) * smooth_env)[:, None]

    # Combine: ducked music + SFX + boosted loud VO (1.55x)
    mix = music * duck_gain + sfx * 0.82 + vo_bus * 1.55

    # Gentle safety limiter before ffmpeg loudnorm
    peak = float(np.max(np.abs(mix)))
    if peak > 0.95:
        mix *= 0.95 / peak

    pcm16 = np.clip(mix * 32767.0, -32768, 32767).astype(np.int16)
    with wave.open(OUT_WAV, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm16.tobytes())

    print("[4/4] Mastering with ffmpeg loudnorm (I=-14:TP=-1.0:LRA=9) -> 192kbps stereo AAC...")
    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-i",
            OUT_WAV,
            "-af",
            "loudnorm=I=-14:TP=-1.0:LRA=9",
            "-t",
            f"{DURATION:.3f}",
            "-c:a",
            "aac",
            "-b:a",
            "192k",
            "-ar",
            str(SR),
            "-ac",
            "2",
            OUT_M4A,
        ],
        check=True,
    )
    print(f"Done! Output: {OUT_M4A}")


if __name__ == "__main__":
    main()
