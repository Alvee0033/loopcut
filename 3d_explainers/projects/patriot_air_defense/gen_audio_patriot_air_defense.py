#!/usr/bin/env python3
"""
MIM-104 Patriot Air Defense System — 60.0s Kokoro-82M + Physically Modeled Acoustics + Pure NumPy Causal FFT DSP
- Kokoro-82M (af_heart @ 0.97x, zero harsh distortion, zero breath-chopping, zero VO overlap)
- Pure NumPy Causal FFT DSP (lp2, hp2, bp2 — zero scipy)
- 128 BPM 5-Section Evolving Bass Synthwave (Cm -> Ab -> Bb -> Gm) ducked -4.5 dB under VO
- Physically modeled turbine/hydraulic/rocket RPM & thrust acoustics + action-matched foley
- Sweeping camera zoom/orbit whooshes (`add_cam_whoosh`) on every SCORE transition
- Mastered via ffmpeg loudnorm=I=-14:TP=-1.0:LRA=9 -> patriot_air_defense_full_audio.m4a (60.0s)
"""

import os
import shutil
import subprocess
import wave
from pathlib import Path

import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

OUT_DIR = Path("/home/alvee/Desktop/3d_explainers/projects/patriot_air_defense")
OUT_WAV = "/tmp/patriot_air_defense_premaster.wav"
OUT_M4A = OUT_DIR / "patriot_air_defense_full_audio.m4a"

CACHE_DIR = Path("/tmp/patriot_vo_heart_v1")
MODEL_PATH = "/home/alvee/.local/share/kokoro_models/kokoro-v1.0.onnx"
VOICES_PATH = "/home/alvee/.local/share/kokoro_models/voices-v1.0.bin"

SR = 48000
DUR = 60.0
N = int(SR * DUR)

BPM = 128.0
BEAT = 60.0 / BPM          # 0.46875s
BAR = 4.0 * BEAT           # 1.87500s
SIXTEENTH = BEAT / 4.0     # 0.1171875s

VOICE = "af_heart"
VOICE_SPEED = 0.97         # Natural 0.96-0.98x speed (never > 1.02x)

# 13-scene master SCORE matching patriot_air_defense_score.js (128 BPM / 60.000s)
SCORE = [
    (0.000,  3.750, "intro_wide",       "whoosh_cinematic",   "A_desert_reveal"),
    (3.750,  3.750, "radar_sweep",      "radar_sweep_hum",    "A_desert_reveal"),
    (7.500,  5.625, "radar_cutaway",    "mechanical_clunk",   "B_sensor_lock"),
    (13.125, 3.750, "threat_acquire",   "ui_lock_chirp",      "B_sensor_lock"),
    (16.875, 5.625, "ecs_cutaway",      "switch_snap",        "C_fire_control"),
    (22.500, 3.750, "datalink_uplink",  "whoosh_snap",        "C_fire_control"),
    (26.250, 5.625, "launcher_elevate", "hydraulic_whine",    "C_fire_control"),
    (31.875, 3.750, "canister_launch",  "canister_boom",      "D_boost_phase"),
    (35.625, 5.625, "missile_cutaway",  "mechanical_clunk",   "D_boost_phase"),
    (41.250, 5.625, "pulse2_ascent",    "rocket_roar_pulse2", "E_hit_to_kill"),
    (46.875, 5.625, "acm_hit_to_kill",  "acm_thruster_pops",  "E_hit_to_kill"),
    (52.500, 3.750, "intercept_clear",  "kinetic_impact",     "E_hit_to_kill"),
    (56.250, 3.750, "end_card",         "bass_boom_lock",     "E_resolved"),
]

# 12 punchy Kokoro VO lines (Scene 13 end_card has no VO)
# (start_t, max_end_t, text) — every line ends >= 0.25s before next start_t
VO_LINES = [
    (0.15,  3.60, "In the desert, the Patriot battery locks on."),
    (3.90,  7.35, "Its phased-array radar sweeps one-twenty degrees in C-band."),
    (7.65,  12.90, "Five thousand array elements steer beams in microseconds."),
    (13.28, 16.72, "A ballistic threat enters at one hundred kilometers."),
    (17.02, 22.30, "Inside the control station, the computer calculates the exact intercept."),
    (22.65, 26.10, "Encrypted data links flash launch orders across the desert."),
    (26.40, 31.65, "The M nine-oh-three launcher slews and elevates twelve canisters to thirty-eight degrees."),
    (32.02, 35.48, "Covers blow clear as the solid rocket roars out."),
    (35.78, 41.05, "Inside the interceptor: a dual-pulse motor, K-A seeker, and one-eighty thrusters."),
    (41.40, 46.65, "Pulse two ignites above thirty kilometers, driving the interceptor past Mach five."),
    (47.00, 52.30, "In the final milliseconds, pulse thrusters snap into a hit-to-kill collision."),
    (52.65, 56.00, "Kinetic energy destroys the warhead. Airspace secured."),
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


def bp2(x: np.ndarray, fc: float, q: float = 2.5) -> np.ndarray:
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


def band_saw(phase: np.ndarray, harmonics: int = 10) -> np.ndarray:
    """Band-limited analog sawtooth via additive harmonics (zero aliasing)."""
    out = np.zeros_like(phase)
    for k in range(1, harmonics + 1):
        out += ((-1.0) ** (k + 1)) * np.sin(k * phase) / k
    return out * (2.0 / np.pi)


def resample_linear(x: np.ndarray, src_sr: int, dst_sr: int) -> np.ndarray:
    if src_sr == dst_sr:
        return x.astype(np.float64)
    n_out = int(round(len(x) * dst_sr / src_sr))
    t_in = np.linspace(0.0, 1.0, len(x), endpoint=False)
    t_out = np.linspace(0.0, 1.0, n_out, endpoint=False)
    return np.interp(t_out, t_in, x).astype(np.float64)


# ==============================================================================
# 1. KOKORO-82M VO (af_heart @ 0.97x — ZERO OVERLAP, NATURAL BREATHS)
# ==============================================================================

def generate_vo_track():
    if CACHE_DIR.exists():
        shutil.rmtree(CACHE_DIR)
    CACHE_DIR.mkdir(parents=True, exist_ok=True)

    kokoro = Kokoro(MODEL_PATH, VOICES_PATH)
    vo_buf = np.zeros(N, dtype=np.float64)
    duck_music = np.ones(N, dtype=np.float64)

    target_duck = 10.0 ** (-4.5 / 20.0)  # -4.5 dB under VO

    for idx, (start_t, max_end_t, text) in enumerate(VO_LINES):
        wav_path = CACHE_DIR / f"vo_{idx + 1:02d}.wav"
        samples, k_sr = kokoro.create(text, voice=VOICE, speed=VOICE_SPEED, lang="en-us")
        sf.write(str(wav_path), samples, k_sr)
        if samples.ndim > 1:
            samples = samples.mean(axis=1)
        pcm = resample_linear(samples, k_sr, SR)

        # Gentle trim of leading/trailing dead silence only (never chop internal breaths!)
        nz = np.where(np.abs(pcm) > 0.0025)[0]
        if len(nz) > 0:
            i0 = max(0, nz[0] - int(0.025 * SR))
            i1 = min(len(pcm), nz[-1] + int(0.060 * SR))
            pcm = pcm[i0:i1]

        max_dur = max_end_t - start_t
        dur_s = len(pcm) / SR
        if dur_s > max_dur:
            ratio = dur_s / max_dur + 0.005
            if ratio > 1.06:
                print(f"  [WARN] VO {idx + 1:02d} ratio {ratio:.3f} > 1.06, clamping to 1.06")
                ratio = 1.06
            fit_wav = CACHE_DIR / f"vo_{idx + 1:02d}_fit.wav"
            sf.write(str(wav_path), pcm, SR)
            subprocess.run(
                ["ffmpeg", "-y", "-i", str(wav_path), "-filter:a", f"atempo={ratio:.3f}", "-ar", str(SR), str(fit_wav)],
                stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True,
            )
            pcm, _ = sf.read(str(fit_wav), dtype="float64")
            dur_s = len(pcm) / SR

        # Normalize cleanly without harsh tanh distortion
        pk = np.max(np.abs(pcm)) + 1e-9
        pcm = pcm * (0.85 / pk)

        # Smooth micro-fades at clip edges only
        fade_n = min(int(0.012 * SR), len(pcm) // 8)
        if fade_n > 0:
            pcm[:fade_n] *= np.linspace(0.0, 1.0, fade_n)
            pcm[-fade_n:] *= np.linspace(1.0, 0.0, fade_n)

        s_idx = int(round(start_t * SR))
        e_idx = min(N, s_idx + len(pcm))
        seg_len = e_idx - s_idx
        end_t = start_t + seg_len / SR
        gap_next = (VO_LINES[idx + 1][0] - end_t) if idx + 1 < len(VO_LINES) else (DUR - end_t)
        print(f"  VO {idx + 1:02d}: {start_t:5.2f}s -> {end_t:5.2f}s ({dur_s:.2f}s, gap_next={gap_next:.2f}s)")

        if seg_len > 0:
            vo_buf[s_idx:e_idx] += pcm[:seg_len]
            pad_pre = int(0.09 * SR)
            pad_post = int(0.14 * SR)
            d0 = max(0, s_idx - pad_pre)
            d1 = min(N, e_idx + pad_post)
            fade_in = min(pad_pre, s_idx - d0)
            fade_out = min(pad_post, d1 - e_idx)

            local_env = np.full(d1 - d0, target_duck, dtype=np.float64)
            if fade_in > 0:
                local_env[:fade_in] = np.linspace(1.0, target_duck, fade_in)
            if fade_out > 0:
                local_env[-fade_out:] = np.linspace(target_duck, 1.0, fade_out)
            duck_music[d0:d1] = np.minimum(duck_music[d0:d1], local_env)

    # Smooth ducking envelope & clean broadcast condenser EQ (no tanh distortion)
    duck_music = np.clip(lp2(duck_music, 14.0), target_duck, 1.0)
    vo_buf = hp2(vo_buf, 85.0, q=0.7071)
    vo_buf = vo_buf + bp2(vo_buf, 3100.0, q=1.1) * 0.24
    return vo_buf, duck_music


# ==============================================================================
# 2. 128 BPM 5-SECTION EVOLVING SYNTHWAVE SCORE (Cm -> Ab -> Bb -> Gm)
# ==============================================================================

def synthesize_evolving_music():
    t = np.arange(N, dtype=np.float64) / SR
    beat_idx = np.floor(t / BEAT).astype(np.int64)
    beat_phase = (t % BEAT) / BEAT
    step_idx = np.floor(t / SIXTEENTH).astype(np.int64)
    step_phase = (t % SIXTEENTH) / SIXTEENTH
    st = t % BEAT

    rng = np.random.default_rng(104)
    noise = rng.standard_normal(N)

    # C minor heroic military-tech progression: Cm -> Ab -> Bb -> Gm
    chords = [
        (65.406, [130.813, 155.563, 195.998, 261.626]),  # Cm (C2)
        (51.913, [103.826, 130.813, 155.563, 207.652]),  # Ab (Ab1)
        (58.270, [116.541, 146.832, 174.614, 233.082]),  # Bb (Bb1)
        (48.999, [97.999,  116.541, 146.832, 195.998]),  # Gm (G1)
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
        for nf in notes:
            pL += 0.14 * band_saw(2.0 * np.pi * (nf * 0.9965) * tb, 7)
            pL += 0.14 * band_saw(2.0 * np.pi * (nf * 1.0035) * tb, 7)
            pR += 0.14 * band_saw(2.0 * np.pi * (nf * 1.0045) * tb, 7)
            pR += 0.14 * band_saw(2.0 * np.pi * (nf * 0.9955) * tb, 7)
        pad_L[i0:i1] = pL
        pad_R[i0:i1] = pR

    # 1) Rolling 16th-note Reese/Juno Sub-Bass with section-evolving drive
    kick_sc = 1.0 - 0.74 * np.exp(-9.0 * beat_phase)
    b_ph1 = 2.0 * np.pi * np.cumsum(bass_freq) / SR
    b_ph2 = 2.0 * np.pi * np.cumsum(bass_freq * 1.005) / SR
    b_ph3 = 2.0 * np.pi * np.cumsum(bass_freq * 0.995) / SR

    sub_sine = np.sin(b_ph1) * 0.78
    juno_saw = (band_saw(b_ph1, 9) + band_saw(b_ph2, 9) + band_saw(b_ph3, 9)) / 3.0
    roll_env = 0.25 + 0.75 * np.exp(-4.4 * step_phase) * (1.0 - np.exp(-120.0 * step_phase))

    # Bass evolves: drone in A_desert_reveal -> rolling 16ths in B..E
    bass_drive = np.ones(N, dtype=np.float64)
    bass_drive[:int(7.500 * SR)] = 0.40
    bass_drive[int(31.875 * SR):int(56.250 * SR)] = 1.15
    bass_drive[int(56.250 * SR):] = np.linspace(1.0, 0.35, N - int(56.250 * SR))

    bass_grit = lp2(hp2(np.tanh(juno_saw * 1.75) * roll_env, 110.0), 440.0, q=1.1)
    bass_mono = (lp2(sub_sine * (0.45 + 0.55 * roll_env), 115.0) + bass_grit * 0.45 * bass_drive) * kick_sc * 0.62

    # 2) Punchy 128 BPM Kick (sparse in Section A, full driving in B-E, stops at 56.25s)
    kt = t % BEAT
    kick_body = np.sin(2.0 * np.pi * (46.0 * kt + (138.0 / 40.0) * (1.0 - np.exp(-40.0 * kt))))
    kick_click = np.sin(2.0 * np.pi * 1850.0 * kt) * np.exp(-250.0 * kt) * 0.22
    kick_env = np.exp(-8.8 * kt) * (1.0 - np.exp(-420.0 * kt))
    kick_mask = np.where(t < 7.500, np.where((beat_idx % 2) == 0, 0.65, 0.0), 1.0)
    kick_mask = np.where(t >= 56.250, 0.0, kick_mask)
    kick = (lp2(kick_body * kick_env, 250.0) * 0.76 + kick_click) * kick_mask

    # 3) Gated 80s Snare (active C, D, E: 16.875s -> 56.250s)
    is_snare = ((beat_idx % 2) == 1) & (t >= 16.875) & (t < 56.250)
    snare_gate = np.where(is_snare & (st < 0.22), np.exp(-9.8 * st) * (1.0 - np.exp(-320.0 * st)), 0.0)
    snare_tone = np.where(is_snare, np.sin(2.0 * np.pi * 190.0 * st) * np.exp(-22.0 * st), 0.0)
    snare = bp2(noise * snare_gate, 1650.0, q=1.0) * 0.34 + hp2(noise * snare_gate, 3800.0) * 0.20 + snare_tone * 0.28

    # 4) Driving 16th-note Hi-Hats (active C, D, E: 16.875s -> 56.250s)
    ht = t % SIXTEENTH
    hat_acc = np.where((step_idx % 4) == 2, 1.0, np.where((step_idx % 2) == 1, 0.50, 0.24))
    hat_mask = np.where((t >= 16.875) & (t < 56.250), 1.0, 0.0)
    hats = hp2(noise * np.exp(-48.0 * ht) * hat_acc, 8200.0) * 0.14 * hat_mask

    # 5) Arpeggiated C-minor Pulse (active B..E: 7.500s -> 56.250s)
    arp_chords = [
        [261.626, 311.127, 391.995, 523.251],  # Cm: C4 Eb4 G4 C5
        [207.652, 261.626, 311.127, 415.305],  # Ab: Ab3 C4 Eb4 Ab4
        [233.082, 293.665, 349.228, 466.164],  # Bb: Bb3 D4 F4 Bb4
        [195.998, 233.082, 293.665, 391.995],  # Gm: G3 Bb3 D4 G4
    ]
    arp_freq = np.zeros(N, dtype=np.float64)
    for b in range(int(np.ceil(DUR / BAR))):
        i0 = int(b * BAR * SR)
        i1 = min(N, int((b + 1) * BAR * SR))
        if i0 >= N:
            break
        notes_a = arp_chords[b % 4]
        arp_freq[i0:i1] = np.take(notes_a, step_idx[i0:i1] % 4)
    arp_ph = 2.0 * np.pi * np.cumsum(arp_freq) / SR
    arp_env = np.exp(-11.0 * step_phase) * (1.0 - np.exp(-180.0 * step_phase))
    arp_raw = (band_saw(arp_ph, 8) + 0.55 * band_saw(arp_ph * 1.0035, 8)) * arp_env
    arp_mask = np.where((t >= 7.500) & (t < 56.250), 1.0, 0.0)
    arp_pluck = lp2(hp2(arp_raw, 280.0), 3000.0, q=1.1) * 0.21 * arp_mask
    arp_d = int(0.75 * BEAT * SR)
    arp_L = arp_pluck + np.roll(arp_pluck, arp_d) * 0.35
    arp_R = arp_pluck * 0.85 + np.roll(arp_pluck, int(arp_d * 1.5)) * 0.35

    # 6) Climax Stereo-Delayed Synth Lead (active E_hit_to_kill: 41.250s -> 56.250s)
    melody_notes = [523.251, 622.254, 783.991, 698.456, 587.330, 523.251, 466.164, 523.251]
    lead_freq = np.zeros(N, dtype=np.float64)
    lead_gate = np.zeros(N, dtype=np.float64)
    step8 = BEAT / 2.0
    s8_ph = (t % step8) / step8
    for s in range(int(np.ceil(DUR / step8))):
        i0 = int(s * step8 * SR)
        i1 = min(N, int((s + 1) * step8 * SR))
        if i0 >= N:
            break
        lead_freq[i0:i1] = melody_notes[s % len(melody_notes)]
        if (s % 8) in (0, 2, 3, 5, 6):
            lead_gate[i0:i1] = np.exp(-4.8 * s8_ph[i0:i1]) * (1.0 - np.exp(-110.0 * s8_ph[i0:i1]))

    lead_ph = 2.0 * np.pi * np.cumsum(lead_freq) / SR
    lead_raw = (band_saw(lead_ph, 8) + 0.5 * band_saw(lead_ph * 1.004, 8)) * lead_gate
    lead_dry = bp2(lead_raw, 1550.0, q=1.0) * 0.22
    d_samples = int(0.75 * BEAT * SR)
    lead_L = lead_dry + np.roll(lead_dry, d_samples) * 0.40
    lead_R = lead_dry * 0.80 + np.roll(lead_dry, int(d_samples * 1.5)) * 0.40
    lead_amt = np.where((t >= 41.250) & (t < 56.250), 0.90, 0.0)

    # 7) Filtered Desert Wind Ambient Bed in Section A (0.000 -> 7.500s)
    wind_env = np.zeros(N, dtype=np.float64)
    wind_env[:int(7.500 * SR)] = np.sin(np.linspace(0.0, np.pi, int(7.500 * SR))) * 0.14
    desert_wind = lp2(bp2(noise, 420.0, q=1.6), 950.0) * wind_env

    # Wide pads
    pad_env = np.ones(N, dtype=np.float64)
    pad_env[int(56.250 * SR):] = np.linspace(0.85, 0.15, N - int(56.250 * SR))
    pad_L = lp2(hp2(pad_L, 260.0), 2100.0) * kick_sc * 0.17 * pad_env
    pad_R = lp2(hp2(pad_R, 260.0), 2100.0) * kick_sc * 0.17 * pad_env

    # Section-evolving energy curve
    energy = np.ones(N, dtype=np.float64)
    energy[:int(7.500 * SR)] = 0.72
    energy[int(7.500 * SR):int(16.875 * SR)] = 0.86
    energy[int(16.875 * SR):int(31.875 * SR)] = 0.96
    energy[int(31.875 * SR):int(41.250 * SR)] = 1.05
    energy[int(41.250 * SR):int(56.250 * SR)] = 1.12
    energy[int(56.250 * SR):] = np.linspace(0.95, 0.25, N - int(56.250 * SR))

    L = (kick + bass_mono + snare * 0.95 + hats * 1.05 + pad_L + arp_L + lead_L * lead_amt + desert_wind) * energy
    R = (kick + bass_mono + snare * 1.05 + hats * 0.95 + pad_R + arp_R + lead_R * lead_amt + desert_wind) * energy

    # Carve 180-300 Hz low-mid mud so VO and engine/rocket acoustics stay crystal clear
    L = L - bp2(L, 230.0, q=1.2) * 0.28
    R = R - bp2(R, 230.0, q=1.2) * 0.28
    return L, R


# ==============================================================================
# 3. PHYSICALLY MODELED ACOUSTICS + ACTION-MATCHED FOLEY & CAMERA WHOOSHES
# ==============================================================================

def build_patriot_rpm_and_thrust():
    """
    Syncs battery turbine/APU/hydraulic RPM & rocket thrust to exact SCORE timestamps:
    - 0.000-26.250: 3,600 RPM diesel/turbine tactical generator idle + radar cooling fans
    - 26.250-31.875: Launcher slew & hydraulic pump spool (3,600 -> 6,400 RPM)
    - 31.875-35.625: PAC-3 MSE Pulse-1 solid motor boost
    - 35.625-41.250: Cutaway inspection (mid-coast turbine + seeker gimbal)
    - 41.250-52.500: Pulse-2 sustain Mach-5+ ascent (high thrust + Doppler airflow)
    - 52.500-60.000: Impact -> clean decay
    """
    rpm = np.full(N, 3600.0, dtype=np.float64)
    thrust = np.zeros(N, dtype=np.float64)

    def set_seg(t0, t1, r0, r1, th0, th1):
        i0, i1 = int(t0 * SR), min(N, int(t1 * SR))
        if i1 > i0:
            rpm[i0:i1] = np.linspace(r0, r1, i1 - i0)
            thrust[i0:i1] = np.linspace(th0, th1, i1 - i0)

    set_seg(0.000,  26.250, 3600.0, 3650.0, 0.05, 0.06)
    set_seg(26.250, 31.875, 3650.0, 6400.0, 0.08, 0.22)  # Hydraulic pump & slew
    set_seg(31.875, 35.625, 6400.0, 8200.0, 0.78, 0.92)  # Pulse-1 launch
    set_seg(35.625, 41.250, 5200.0, 5600.0, 0.22, 0.26)  # Missile cutaway
    set_seg(41.250, 46.875, 7800.0, 9600.0, 0.85, 1.00)  # Pulse-2 Mach 5+
    set_seg(46.875, 52.500, 9600.0, 9800.0, 0.92, 0.98)  # Terminal ACM homing
    set_seg(52.500, 56.250, 7200.0, 2400.0, 0.35, 0.05)  # Post-intercept
    set_seg(56.250, 60.000, 2400.0, 1200.0, 0.03, 0.00)  # Resolved tail
    return rpm, thrust


def synthesize_acoustics_and_sfx():
    rpm, thrust = build_patriot_rpm_and_thrust()
    rng = np.random.default_rng(2026)
    noise = rng.standard_normal(N)

    # Physically modeled turbine/APU firing harmonics: f0 = (RPM / 60) * 3
    f0 = (rpm / 60.0) * 3.0
    ph = 2.0 * np.pi * np.cumsum(f0) / SR

    raw_turb = (
        0.55 * np.sin(ph) +
        0.38 * np.sin(2.0 * ph + 0.2) +
        0.22 * np.sin(3.0 * ph + 0.5) +
        0.12 * np.sin(6.0 * ph)
    )
    turb_bed = (bp2(raw_turb, 220.0, q=1.2) * 0.45 + bp2(raw_turb, 920.0, q=1.5) * 0.28) * (0.08 + 0.16 * (rpm / 9800.0))

    # Broadband rocket & Mach-5 airflow rush synced to thrust curve
    rocket_low = lp2(noise, 340.0) * thrust * 0.46
    rocket_mid = bp2(noise, 720.0, q=0.9) * thrust * 0.34
    mach5_air = bp2(noise, 2200.0, q=1.1) * (thrust ** 1.4) * 0.22
    engine_rocket_sig = turb_bed + rocket_low + rocket_mid + mach5_air

    sfx_L = np.zeros(N, dtype=np.float64)
    sfx_R = np.zeros(N, dtype=np.float64)

    def add_stereo_sfx(t_ev: float, sig_l: np.ndarray, sig_r: np.ndarray = None):
        if sig_r is None:
            sig_r = sig_l
        i0 = int(round(t_ev * SR))
        if i0 < 0 or i0 >= N:
            return
        seg = min(len(sig_l), N - i0)
        if seg > 0:
            sfx_L[i0:i0 + seg] += sig_l[:seg]
            sfx_R[i0:i0 + seg] += sig_r[:seg]

    # --- HELPER: Sweeping Camera Zoom/Orbit Whoosh on SCORE transitions ---
    def add_cam_whoosh(t_ev: float, dur: float = 0.42, pan_dir: float = 0.0, amp: float = 0.24):
        n_w = int(dur * SR)
        tt = np.linspace(0.0, 1.0, n_w)
        env = np.sin(np.pi * tt) ** 1.6
        raw = rng.standard_normal(n_w) * env
        whoosh = bp2(raw, 850.0, q=1.2) * 0.65 + bp2(raw, 1950.0, q=1.8) * 0.35
        pan_l = 0.5 - 0.30 * np.cos(np.pi * tt) * pan_dir
        pan_r = 1.0 - pan_l
        add_stereo_sfx(t_ev, whoosh * pan_l * amp, whoosh * pan_r * amp)

    # --- HELPER: Mechanical Click / Switch Snap / Gimbal Tick ---
    def add_click(t_ev: float, f_hi: float = 2600.0, amp: float = 0.38, pan: float = 0.5):
        seg = int(0.048 * SR)
        tc = np.arange(seg) / SR
        ck = (
            np.sin(2.0 * np.pi * f_hi * tc) * np.exp(-160.0 * tc) * 0.55 +
            bp2(rng.standard_normal(seg) * np.exp(-130.0 * tc), f_hi * 1.25, q=3.0) * 0.50
        )
        add_stereo_sfx(t_ev, ck * amp * (1.2 - pan), ck * amp * (0.2 + pan))

    # --- HELPER: Heavy Mechanical Clunk / Latch ---
    def add_clunk(t_ev: float, f_body: float = 95.0, amp: float = 0.55):
        seg = int(0.18 * SR)
        tc = np.arange(seg) / SR
        clunk = (
            np.sin(2.0 * np.pi * f_body * tc) * np.exp(-24.0 * tc) * 0.65 +
            bp2(rng.standard_normal(seg) * np.exp(-38.0 * tc), 460.0, q=2.0) * 0.45
        )
        add_stereo_sfx(t_ev, clunk * amp, clunk * amp)

    # --- HELPER: Radar PRF Ping / UI Lock Chirp ---
    def add_radar_ping(t_ev: float, freq: float = 1150.0, dur: float = 0.16, amp: float = 0.16):
        seg = int(dur * SR)
        tc = np.arange(seg) / SR
        sig = np.sin(2.0 * np.pi * freq * tc) * np.exp(-16.0 * tc) * (1.0 - np.exp(-400.0 * tc))
        add_stereo_sfx(t_ev, sig * amp, sig * amp * 0.90)

    # 1) Sweeping camera zoom/orbit whooshes on EVERY SCORE transition
    for idx, (t_s, dur_s, scene_id, sfx_cue, section) in enumerate(SCORE):
        pan_dir = 1.0 if (idx % 2 == 0) else -1.0
        add_cam_whoosh(max(0.0, t_s - 0.08), dur=0.40, pan_dir=pan_dir, amp=0.22)

    # 2) Scene 2 (3.750s): AN/MPQ-65 C-Band Electronic Beam-Steering PRF Sweeps
    for k in range(6):
        add_radar_ping(3.85 + k * 0.55, freq=950.0 + k * 140.0, dur=0.14, amp=0.15)

    # 3) Scene 3 (7.500s): Radar Cutaway — Armor Shroud Slide + Clunk + TWT Hum
    add_clunk(7.52, f_body=88.0, amp=0.58)
    add_click(7.78, f_hi=2200.0, amp=0.35)
    for k in range(4):
        add_radar_ping(8.80 + k * 0.90, freq=1400.0 + (k % 2) * 320.0, dur=0.12, amp=0.12)

    # 4) Scene 4 (13.125s): Threat Acquisition Lock Chirps
    add_radar_ping(13.15, freq=1850.0, dur=0.18, amp=0.18)
    add_radar_ping(13.36, freq=2250.0, dur=0.22, amp=0.20)
    add_click(14.50, f_hi=2900.0, amp=0.32)

    # 5) Scene 5 (16.875s): ECS Cutaway — Shelter Unlatch, Console Switches, Joystick Gimbal & Pedal Clunks
    add_clunk(16.90, f_body=105.0, amp=0.52)
    for dt, f_c, pan in [(17.45, 2400.0, 0.35), (17.95, 2850.0, 0.65), (18.60, 2600.0, 0.40), (19.30, 3100.0, 0.60)]:
        add_click(dt, f_hi=f_c, amp=0.36, pan=pan)
    add_clunk(20.15, f_body=115.0, amp=0.40)  # Fire-control pedal/relay clunk

    # 6) Scene 6 (22.500s): Encrypted VHF Data Link Telemetry Burst
    for k in range(5):
        add_radar_ping(22.60 + k * 0.22, freq=1600.0 + k * 180.0, dur=0.09, amp=0.14)

    # 7) Scene 7 (26.250s): M903 Launcher Slew + Hydraulic Lever Whine (180->420 Hz) + Gear-Mesh Whine + 38° Lock
    n_hyd = int(4.80 * SR)
    th = np.arange(n_hyd) / SR
    hyd_f = 180.0 + 240.0 * (1.0 - np.exp(-0.7 * th))
    hyd_ph = 2.0 * np.pi * np.cumsum(hyd_f) / SR
    hyd_env = np.sin(np.pi * np.linspace(0.0, 1.0, n_hyd)) ** 0.8
    hyd_sig = bp2(band_saw(hyd_ph, 6), 340.0, q=2.2) * hyd_env * 0.22
    gear_mesh = bp2(np.sin(4.5 * hyd_ph), 1850.0, q=3.2) * hyd_env * 0.08
    add_stereo_sfx(26.35, hyd_sig + gear_mesh, hyd_sig + gear_mesh)
    add_clunk(31.20, f_body=92.0, amp=0.56)  # 38-deg elevation lock clunk

    # 8) Scene 8 (31.875s): Canister Launch — Frangible Cover Blow-Out + Sub-Drop (95->28 Hz) + Umbilical Snap
    n_boom = int(0.85 * SR)
    tb = np.arange(n_boom) / SR
    sub_f = 28.0 + 67.0 * np.exp(-18.0 * tb)
    sub_ph = 2.0 * np.pi * np.cumsum(sub_f) / SR
    can_boom = (
        lp2(np.sin(sub_ph) * np.exp(-5.5 * tb), 140.0) * 0.85 +
        bp2(rng.standard_normal(n_boom) * np.exp(-14.0 * tb), 320.0, q=1.1) * 0.70 +
        hp2(rng.standard_normal(n_boom) * np.exp(-35.0 * tb), 1800.0) * 0.45
    )
    add_stereo_sfx(31.88, np.tanh(can_boom * 1.2) * 0.75)
    add_click(32.02, f_hi=3200.0, amp=0.45)  # Umbilical disconnect snap

    # 9) Scene 9 (35.625s): Missile Cutaway — Airframe Peel + Ka-Band Gimbal Clicks
    add_clunk(35.65, f_body=110.0, amp=0.50)
    for k in range(4):
        add_click(36.40 + k * 0.85, f_hi=2900.0 + k * 180.0, amp=0.34, pan=0.35 if k % 2 == 0 else 0.65)

    # 10) Scene 10 (41.250s): Pulse-2 Ignition + Doppler Turbine/Rocket Spool
    n_p2 = int(0.60 * SR)
    tp2 = np.arange(n_p2) / SR
    p2_boom = lp2(np.sin(2.0 * np.pi * np.cumsum((36.0 + 70.0 * np.exp(-12.0 * tp2)) / SR)) * np.exp(-6.0 * tp2), 160.0) * 0.65
    add_stereo_sfx(41.25, p2_boom)

    # 11) Scene 11 (46.875s): 180-Thruster ACM Lateral Micro-Pops (12ms, 1.8-4.2 kHz bursts)
    acm_times = [47.15, 47.42, 47.68, 48.05, 48.28, 48.55, 48.88, 49.15, 49.40, 49.72, 50.05, 50.32, 50.65, 51.10]
    for idx_a, t_acm in enumerate(acm_times):
        n_a = int(0.014 * SR)
        ta = np.arange(n_a) / SR
        f_acm = 1800.0 + (idx_a % 5) * 580.0
        pop = bp2(rng.standard_normal(n_a) * np.exp(-180.0 * ta), f_acm, q=2.4) * 0.42
        pan = 0.25 if (idx_a % 2 == 0) else 0.75
        add_stereo_sfx(t_acm, pop * (1.2 - pan), pop * (0.2 + pan))

    # 12) Scene 12 (52.500s): Direct Hit-to-Kill Kinetic Impact Boom + Debris Crackle
    n_imp = int(1.10 * SR)
    ti = np.arange(n_imp) / SR
    imp_f = 30.0 + 95.0 * np.exp(-22.0 * ti)
    imp_ph = 2.0 * np.pi * np.cumsum(imp_f) / SR
    imp_boom = (
        lp2(np.sin(imp_ph) * np.exp(-4.5 * ti), 130.0) * 0.92 +
        bp2(rng.standard_normal(n_imp) * np.exp(-12.0 * ti), 420.0, q=1.0) * 0.65 +
        hp2(rng.standard_normal(n_imp) * np.exp(-28.0 * ti), 2400.0) * 0.40
    )
    add_stereo_sfx(52.50, np.tanh(imp_boom * 1.25) * 0.82)

    # 13) Scene 13 (56.250s): [SYSTEM LOCKED] Final Bass Boom + Harmonic Lock Chime
    n_end = int(1.60 * SR)
    te = np.arange(n_end) / SR
    end_boom = lp2(np.sin(2.0 * np.pi * np.cumsum((32.0 + 55.0 * np.exp(-10.0 * te)) / SR)) * np.exp(-3.2 * te), 120.0) * 0.72
    chime = (
        np.sin(2.0 * np.pi * 523.251 * te) * 0.16 +
        np.sin(2.0 * np.pi * 783.991 * te) * 0.12 +
        np.sin(2.0 * np.pi * 1046.50 * te) * 0.10
    ) * np.exp(-3.0 * te) * (1.0 - np.exp(-180.0 * te))
    add_stereo_sfx(56.25, end_boom + chime)

    return engine_rocket_sig, sfx_L, sfx_R


def main():
    print("[1/4] Generating 12-scene Kokoro-82M VO (af_heart @ 0.97x, zero overlap)...")
    vo, duck_music = generate_vo_track()

    print("[2/4] Synthesizing 128 BPM 5-Section Evolving Synthwave Bed...")
    music_L, music_R = synthesize_evolving_music()

    print("[3/4] Synthesizing Physically Modeled Turbine/Rocket Acoustics & Action-Matched SFX...")
    eng_sig, sfx_L, sfx_R = synthesize_acoustics_and_sfx()

    # Music bed ducked -4.5 dB under VO; VO clean and prominent
    mix_L = music_L * 0.76 * duck_music + eng_sig * 0.72 * (0.70 + 0.30 * duck_music) + sfx_L * 0.90 + vo * 1.38
    mix_R = music_R * 0.76 * duck_music + eng_sig * 0.72 * (0.70 + 0.30 * duck_music) + sfx_R * 0.90 + vo * 1.38

    # Gentle safety soft-clip at master bus only (never distorting VO alone)
    mix_L = np.tanh(mix_L * 0.85) / 0.85
    mix_R = np.tanh(mix_R * 0.85) / 0.85

    stereo = np.stack([mix_L, mix_R], axis=1)
    pcm16 = (np.clip(stereo, -0.99, 0.99) * 32767.0).astype(np.int16)

    with wave.open(OUT_WAV, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm16.tobytes())

    print("[4/4] Mastering via ffmpeg loudnorm (I=-14:TP=-1.0:LRA=9) -> 192kbps stereo AAC (60.0s)...")
    subprocess.run(
        [
            "ffmpeg", "-y", "-i", OUT_WAV,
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
