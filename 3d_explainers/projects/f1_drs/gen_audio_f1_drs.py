#!/usr/bin/env python3
"""
Formula 1 DRS (Drag Reduction System) — 60.0s Full Sound Design & Bass Synthwave
- Kokoro-82M (af_heart @ 0.98x) 12-scene VO cached in /tmp/f1_drs_vo/
  (zero _compress_pauses, zero harsh tanh vocal distortion, atempo <= 1.06)
- Pure NumPy Causal FFT DSP (lp2, hp2, bp2 — ZERO scipy)
- 136 BPM Driving Bass Synthwave (Dm -> Bb -> C -> Am) ducked -4.5 dB under VO
- Physically-modeled 1.6L V6 Turbo-Hybrid (f0 = (RPM/60)*3, 600 Hz @ 12,000 RPM)
  + MGU-H high-frequency turbine whistle (4.8-8.2 kHz)
  + Hydraulic 200-bar DRS actuation, thumb-switch, fail-closed spring snap & 8->3 downshifts
- ffmpeg loudnorm=I=-14:TP=-1.0:LRA=9 -> 192kbps stereo AAC (60.0s)
"""

import os
import subprocess
import wave
from pathlib import Path
import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

SR = 48000
DUR = 60.0
N = int(SR * DUR)

BPM = 136.0
BEAT = 60.0 / BPM
BAR = 4.0 * BEAT

OUT_M4A = "/home/alvee/Desktop/3d_explainers/projects/f1_drs/f1_drs_full_audio.m4a"
VO_DIR = Path("/tmp/f1_drs_vo")
VO_DIR.mkdir(parents=True, exist_ok=True)
TMP_WAV = "/tmp/f1_drs_vo/f1_drs_raw_mix.wav"

MODEL_PATH = os.path.expanduser("~/.local/share/kokoro_models/kokoro-v1.0.onnx")
VOICES_PATH = os.path.expanduser("~/.local/share/kokoro_models/voices-v1.0.bin")

SCENES_VO = [
    (0.35, "Eighty-five millimeters. Two hundred bar. How Formula One cheats the air."),
    (5.25, "A lead car leaves violent dirty air that steals forty percent of front grip."),
    (10.25, "Cross the detection loop within one second, and the FIA arms your DRS."),
    (15.25, "At the activation line, one thumb press on the carbon wheel fires the system."),
    (20.25, "Closed, the rear wing creates massive downforce, and a wall of drag."),
    (25.25, "Two hundred bar of hydraulic pressure drives a titanium rod inside the pod."),
    (30.25, "It stalls the upper flap open by eighty-five millimeters, collapsing rear drag."),
    (35.25, "Total drag drops twenty-six percent, unleashing eighteen extra kilometers an hour."),
    (40.25, "Touch the brake pedal, and return springs slam the flap shut instantly."),
    (45.25, "With slipstream tow plus open DRS, the chasing car blasts straight past."),
    (50.25, "Into Turn One, full rear downforce locks back on for five-G braking."),
    (55.25, "Eighty-five millimeters of pure airflow control: Formula One's overtake weapon."),
]


# ==============================================================================
# PURE NUMPY CAUSAL FFT DSP (lp2, hp2, bp2) — ZERO SCIPY
# ==============================================================================

def _biquad_ir(b0, b1, b2, a1, a2, n_ir=4096):
    n_fft = n_ir * 2
    k = np.arange(n_fft // 2 + 1, dtype=np.float64)
    w = 2.0 * np.pi * k / n_fft
    z1 = np.exp(-1j * w)
    z2 = z1 * z1
    H = (b0 + b1 * z1 + b2 * z2) / (1.0 + a1 * z1 + a2 * z2)
    ir = np.fft.irfft(H, n=n_fft)[:n_ir]
    ir[-64:] *= np.linspace(1.0, 0.0, 64)
    return ir


def _fft_convolve_causal(x, ir):
    nx = len(x)
    nir = len(ir)
    n_fft = 1 << int(np.ceil(np.log2(nx + nir - 1)))
    X = np.fft.rfft(x.astype(np.float64), n=n_fft)
    H = np.fft.rfft(ir, n=n_fft)
    return np.fft.irfft(X * H, n=n_fft)[:nx]


def lp2(x, fc, q=0.70710678):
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


def hp2(x, fc, q=0.70710678):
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


def bp2(x, fc, q=2.5):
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


def band_saw(phase, harmonics=10):
    """Band-limited analog sawtooth via additive harmonics (no aliasing)."""
    out = np.zeros_like(phase)
    for k in range(1, harmonics + 1):
        out += ((-1.0) ** (k + 1)) * np.sin(k * phase) / k
    return out * (2.0 / np.pi)


def resample_linear(x, src_sr, dst_sr):
    if src_sr == dst_sr:
        return x.astype(np.float64)
    n_out = int(round(len(x) * dst_sr / src_sr))
    t_in = np.linspace(0.0, 1.0, len(x), endpoint=False)
    t_out = np.linspace(0.0, 1.0, n_out, endpoint=False)
    return np.interp(t_out, t_in, x).astype(np.float64)


# ==============================================================================
# 1. KOKORO-82M VOICEOVER (af_heart @ 0.98x, ZERO tanh distortion, ZERO chop)
# ==============================================================================

def generate_vo_track():
    print("[1/4] Generating 12-scene VO via Kokoro-82M (af_heart @ 0.98x)...")
    kokoro = Kokoro(MODEL_PATH, VOICES_PATH)

    vo_buf = np.zeros(N, dtype=np.float64)
    duck_music = np.ones(N, dtype=np.float64)
    duck_eng = np.ones(N, dtype=np.float64)

    duck_target = 10.0 ** (-4.5 / 20.0)  # -4.5 dB under VO

    for idx, (start_t, text) in enumerate(SCENES_VO):
        wav_path = VO_DIR / f"scene_{idx+1:02d}_heart.wav"
        if not wav_path.exists() or wav_path.stat().st_size < 1000:
            samples, k_sr = kokoro.create(text, voice="af_heart", speed=0.98, lang="en-us")
            sf.write(str(wav_path), samples, k_sr)

        samples, k_sr = sf.read(str(wav_path), dtype="float64")
        if samples.ndim > 1:
            samples = samples.mean(axis=1)
        pcm = resample_linear(samples, k_sr, SR)

        # Keep within 4.45s scene window without exceeding atempo=1.06
        max_len = int(4.45 * SR)
        if len(pcm) > max_len:
            ratio = min(1.06, len(pcm) / max_len + 0.005)
            fit_wav = VO_DIR / f"scene_{idx+1:02d}_fit.wav"
            subprocess.run(
                ["ffmpeg", "-y", "-i", str(wav_path), "-filter:a", f"atempo={ratio:.4f}", "-ar", str(SR), str(fit_wav)],
                stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True,
            )
            pcm, _ = sf.read(str(fit_wav), dtype="float64")
            if pcm.ndim > 1:
                pcm = pcm.mean(axis=1)

        # Normalize peak cleanly (no harsh tanh distortion, no internal breath chopping)
        pk = np.max(np.abs(pcm)) + 1e-9
        pcm = pcm * (0.85 / pk)

        # Clean condenser mic EQ: sub-rumble cut (85 Hz) + subtle 3.1 kHz air/presence
        pcm = hp2(pcm, 85.0, q=0.7071)
        pcm = pcm + 0.22 * bp2(pcm, 3100.0, q=1.1)

        fade_n = min(576, len(pcm) // 8)
        if fade_n > 0:
            pcm[:fade_n] *= np.linspace(0.0, 1.0, fade_n)
            pcm[-fade_n:] *= np.linspace(1.0, 0.0, fade_n)

        s_idx = int(round(start_t * SR))
        e_idx = min(N, s_idx + len(pcm))
        seg_len = e_idx - s_idx
        dur_s = seg_len / SR
        print(f"  VO {idx+1:02d}: {dur_s:.2f}s @ {start_t:.2f}s")

        if seg_len > 0:
            vo_buf[s_idx:e_idx] += pcm[:seg_len]
            pad_pre = int(0.11 * SR)
            pad_post = int(0.16 * SR)
            d0 = max(0, s_idx - pad_pre)
            d1 = min(N, e_idx + pad_post)
            fade_in = min(pad_pre, s_idx - d0)
            fade_out = min(pad_post, d1 - e_idx)

            for env_arr in (duck_music, duck_eng):
                local_env = np.full(d1 - d0, duck_target, dtype=np.float64)
                if fade_in > 0:
                    local_env[:fade_in] = np.linspace(1.0, duck_target, fade_in)
                if fade_out > 0:
                    local_env[-fade_out:] = np.linspace(duck_target, 1.0, fade_out)
                env_arr[d0:d1] = np.minimum(env_arr[d0:d1], local_env)

    duck_music = np.clip(lp2(duck_music, 12.0), duck_target, 1.0)
    duck_eng = np.clip(lp2(duck_eng, 12.0), duck_target, 1.0)
    return vo_buf, duck_music, duck_eng


# ==============================================================================
# 2. 136 BPM DRIVING BASS SYNTHWAVE (Dm -> Bb -> C -> Am)
# ==============================================================================

def synthesize_synthwave():
    print("[2/4] Synthesizing 136 BPM Driving Bass Synthwave...")
    t = np.arange(N, dtype=np.float64) / SR
    beat_idx = np.floor(t / BEAT).astype(np.int64)
    beat_phase = (t % BEAT) / BEAT
    step16 = BEAT / 4.0
    step_idx = np.floor(t / step16).astype(np.int64)
    step_phase = (t % step16) / step16

    chords = [
        (73.416, [146.832, 174.614, 220.000, 293.665]),  # Dm
        (58.270, [116.541, 146.832, 174.614, 233.082]),  # Bb
        (65.406, [130.813, 164.814, 195.998, 261.626]),  # C
        (55.000, [110.000, 130.813, 164.814, 220.000]),  # Am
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
            pL += 0.16 * band_saw(2.0 * np.pi * (nf * 0.996) * tb, 7)
            pL += 0.16 * band_saw(2.0 * np.pi * (nf * 1.003) * tb, 7)
            pR += 0.16 * band_saw(2.0 * np.pi * (nf * 1.005) * tb, 7)
            pR += 0.16 * band_saw(2.0 * np.pi * (nf * 0.995) * tb, 7)
        pad_L[i0:i1] = pL
        pad_R[i0:i1] = pR

    # 1) Rolling 16th-note Reese/Juno Sub-Bass
    kick_sc = 1.0 - 0.78 * np.exp(-9.5 * beat_phase)
    b_ph1 = 2.0 * np.pi * np.cumsum(bass_freq) / SR
    b_ph2 = 2.0 * np.pi * np.cumsum(bass_freq * 1.0055) / SR
    b_ph3 = 2.0 * np.pi * np.cumsum(bass_freq * 0.9945) / SR

    sub_sine = np.sin(b_ph1) * 0.75
    juno_saw = (band_saw(b_ph1, 9) + band_saw(b_ph2, 9) + band_saw(b_ph3, 9)) / 3.0
    roll_env = 0.28 + 0.72 * np.exp(-4.2 * step_phase) * (1.0 - np.exp(-120.0 * step_phase))
    bass_grit = lp2(hp2(np.tanh(juno_saw * 1.85) * roll_env, 115.0), 460.0, q=1.1)
    bass_mono = (lp2(sub_sine * roll_env, 110.0) + bass_grit * 0.48) * kick_sc * 0.64

    # 2) Punchy Synthwave Kick
    kt = t % BEAT
    kick_body = np.sin(2.0 * np.pi * (46.0 * kt + (145.0 / 42.0) * (1.0 - np.exp(-42.0 * kt))))
    kick_click = np.sin(2.0 * np.pi * 1900.0 * kt) * np.exp(-260.0 * kt) * 0.25
    kick_env = np.exp(-8.5 * kt) * (1.0 - np.exp(-450.0 * kt))
    kick = lp2(kick_body * kick_env, 260.0) * 0.78 + kick_click

    # 3) Gated 80s Snare
    rng = np.random.default_rng(1360)
    noise = rng.standard_normal(N)
    is_snare = (beat_idx % 2) == 1
    st = t % BEAT
    snare_gate = np.where(is_snare & (st < 0.24), np.exp(-9.5 * st) * (1.0 - np.exp(-320.0 * st)), 0.0)
    snare_tone = np.where(is_snare, np.sin(2.0 * np.pi * 195.0 * st) * np.exp(-22.0 * st), 0.0)
    snare_body = bp2(noise * snare_gate, 1650.0, q=1.0) * 0.36 + hp2(noise * snare_gate, 3800.0) * 0.22 + snare_tone * 0.30
    snare_tail = lp2(bp2(noise * np.where(is_snare, np.exp(-11.0 * st) * (1.0 - np.exp(-120.0 * st)), 0.0) * 0.18, 1500.0, q=0.8), 3400.0)

    # 4) Crisp 16th-note Hi-Hats
    ht = t % step16
    hat_acc = np.where((step_idx % 4) == 2, 1.0, np.where((step_idx % 2) == 1, 0.52, 0.26))
    hats = hp2(noise * np.exp(-46.0 * ht) * hat_acc, 8000.0) * 0.15

    # 5) Juno-106 16th-Note Synthwave Arpeggiator
    arp_chords = [
        [293.665, 349.228, 440.000, 587.330],
        [233.082, 293.665, 349.228, 466.164],
        [261.626, 329.628, 391.995, 523.251],
        [220.000, 261.626, 329.628, 440.000],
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
    arp_pluck = lp2(hp2(arp_raw, 280.0), 3100.0, q=1.1) * 0.21
    arp_d = int(0.75 * BEAT * SR)
    arp_L = arp_pluck + np.roll(arp_pluck, arp_d) * 0.35
    arp_R = arp_pluck * 0.85 + np.roll(arp_pluck, int(arp_d * 1.5)) * 0.35

    # 6) Poly-Synth Stabs + Risers
    stab_gate = np.where(((beat_idx % 4) == 0) & (st < 0.28), np.exp(-8.0 * st) * (1.0 - np.exp(-150.0 * st)), 0.0)
    stab_L = lp2(hp2(pad_L, 320.0), 3400.0) * stab_gate * 0.30
    stab_R = lp2(hp2(pad_R, 320.0), 3400.0) * stab_gate * 0.30

    riser_sfx = np.zeros(N, dtype=np.float64)
    for t_hit in (10.0, 15.0, 30.0, 45.0, 55.0):
        r0 = max(0, int((t_hit - 1.1) * SR))
        r1 = int(t_hit * SR)
        if r1 > r0:
            tr = np.linspace(0.0, 1.0, r1 - r0)
            riser_sfx[r0:r1] += bp2(noise[r0:r1], 1500.0, q=1.4) * (tr ** 2.4) * 0.13
        c0 = r1
        c1 = min(N, c0 + int(0.80 * SR))
        if c1 > c0:
            tc = np.arange(c1 - c0) / SR
            riser_sfx[c0:c1] += hp2(noise[c0:c1], 5200.0) * np.exp(-4.8 * tc) * 0.12

    # 7) Stereo-Delayed Retro Lead Melody
    melody_notes = [587.33, 698.46, 880.00, 783.99, 523.25, 587.33, 659.25, 698.46]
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
            lead_gate[i0:i1] = np.exp(-4.6 * s8_ph[i0:i1]) * (1.0 - np.exp(-110.0 * s8_ph[i0:i1]))

    lead_ph = 2.0 * np.pi * np.cumsum(lead_freq) / SR
    lead_raw = (band_saw(lead_ph, 8) + 0.5 * band_saw(lead_ph * 1.004, 8)) * lead_gate
    lead_dry = bp2(lead_raw, 1550.0, q=1.0) * 0.21
    d_samples = int(0.75 * BEAT * SR)
    lead_L = lead_dry + np.roll(lead_dry, d_samples) * 0.42
    lead_R = lead_dry * 0.8 + np.roll(lead_dry, int(d_samples * 1.5)) * 0.42

    lead_amt = np.full(N, 0.25, dtype=np.float64)
    lead_amt[int(0 * SR):int(5 * SR)] = 0.60
    lead_amt[int(35 * SR):int(60 * SR)] = 0.85

    pad_L = lp2(hp2(pad_L, 260.0), 2200.0) * kick_sc * 0.17 + stab_L
    pad_R = lp2(hp2(pad_R, 260.0), 2200.0) * kick_sc * 0.17 + stab_R

    energy = np.ones(N, dtype=np.float64)
    energy[int(25 * SR):int(30 * SR)] *= 0.90
    energy[int(35 * SR):int(55 * SR)] *= 1.08
    energy[int(55 * SR):int(60 * SR)] *= np.linspace(1.10, 0.86, int(5 * SR))

    L = (kick + bass_mono + snare_body * 0.95 + snare_tail + hats * 1.05 + pad_L + arp_L + lead_L * lead_amt + riser_sfx) * energy
    R = (kick + bass_mono + snare_body * 1.05 + snare_tail + hats * 0.95 + pad_R + arp_R + lead_R * lead_amt + riser_sfx) * energy

    # Carve -3 dB low-mid mud (160-320 Hz) so VO & F1 V6 stay crystal clear
    L = L - bp2(L, 230.0, q=1.2) * 0.30
    R = R - bp2(R, 230.0, q=1.2) * 0.30
    return L, R


# ==============================================================================
# 3. 1.6L V6 TURBO-HYBRID (f0 = (RPM/60)*3) + MGU-H + HYDRAULIC/BRAKE/SHIFT SFX
# ==============================================================================

def build_rpm_and_load():
    rpm = np.full(N, 10500.0, dtype=np.float64)
    load = np.full(N, 0.50, dtype=np.float64)

    def set_seg(t0, t1, r0, r1, l0, l1):
        i0, i1 = int(t0 * SR), int(t1 * SR)
        rpm[i0:i1] = np.linspace(r0, r1, i1 - i0)
        load[i0:i1] = np.linspace(l0, l1, i1 - i0)

    # S01 (0-5s): Monza straight hero chase (11,400 RPM, DRS CLOSED)
    set_seg(0.0, 5.0, 10800, 11400, 0.72, 0.85)
    # S02 (5-10s): Dirty-air turbulence wake
    set_seg(5.0, 10.0, 11400, 10900, 0.75, 0.65)
    # S03 (10-15s): 1.0s detection loop -> DRS ARMED
    set_seg(10.0, 15.0, 10900, 11450, 0.68, 0.80)
    # S04 (15-20s): Carbon steering wheel close-up + thumb press @ 17.5s
    set_seg(15.0, 20.0, 11200, 11400, 0.42, 0.48)
    # S05 (20-25s): Closed rear wing aero (drag wall)
    set_seg(20.0, 25.0, 11400, 11300, 0.78, 0.76)
    # S06 (25-30s): 200-bar hydraulic actuator pod cutaway
    set_seg(25.0, 30.0, 6800, 7400, 0.28, 0.34)
    # S07 (30-35s): 85 mm flap stall @ 31.5s -> drag collapses, RPM climbs
    set_seg(30.0, 31.5, 11200, 11400, 0.78, 0.84)
    set_seg(31.5, 35.0, 11400, 11850, 0.86, 0.94)
    # S08 (35-40s): 7th -> 8th seamless upshift @ 37.4s, peaking 12,000 RPM (336 km/h)
    set_seg(35.0, 37.4, 11400, 11950, 0.90, 0.98)
    set_seg(37.4, 37.412, 11950, 10700, 0.82, 0.96)
    set_seg(37.412, 40.0, 10700, 12000, 0.96, 1.00)
    # S09 (40-45s): Fail-closed brake snap @ 42.2s
    set_seg(40.0, 42.2, 12000, 11600, 0.85, 0.65)
    set_seg(42.2, 45.0, 11600, 9200, 0.45, 0.35)
    # S10 (45-50s): Slipstream + DRS overtake (11,400 -> 12,050 RPM, 8th gear)
    set_seg(45.0, 50.0, 11400, 12050, 0.92, 1.00)
    # S11 (50-55s): Turn 1 5.0G braking (8th -> 3rd downshifts @ 50.8, 51.6, 52.4, 53.2, 54.0s)
    set_seg(50.0, 50.8, 12050, 10200, 0.45, 0.30)
    for idx_ds, t_ds in enumerate((50.8, 51.6, 52.4, 53.2, 54.0)):
        base_r = 9800 - idx_ds * 650
        set_seg(t_ds, t_ds + 0.05, base_r, base_r + 1850, 0.90, 0.90)
        set_seg(t_ds + 0.05, t_ds + 0.80, base_r + 1850, base_r - 700, 0.38, 0.28)
    set_seg(54.8, 55.0, 6200, 7400, 0.40, 0.55)
    # S12 (55-60s): Cyberpunk F1 finale + outro
    set_seg(55.0, 57.5, 9500, 11600, 0.85, 0.72)
    set_seg(57.5, 60.0, 11600, 7800, 0.62, 0.28)

    return rpm, load


def synthesize_engine_and_sfx():
    print("[3/4] Synthesizing 1.6L V6 Turbo-Hybrid (600 Hz @ 12k RPM) + MGU-H + DRS SFX...")
    rpm, load = build_rpm_and_load()
    rng = np.random.default_rng(1690)
    noise = rng.standard_normal(N)

    # Exact V6 Turbo-Hybrid firing frequency: f0 = (RPM / 60) * 3 -> 600 Hz @ 12,000 RPM
    f0 = (rpm / 60.0) * 3.0
    ph = 2.0 * np.pi * np.cumsum(f0) / SR

    raw_v6 = (
        0.35 * np.sin(0.5 * ph) +
        0.22 * np.sin(0.3333 * ph) +
        1.00 * np.tanh(1.85 * np.sin(ph)) +
        0.72 * np.sin(2.0 * ph + 0.25) +
        0.48 * np.sin(3.0 * ph + 0.60) +
        0.28 * np.sin(4.0 * ph) +
        0.14 * np.sin(6.0 * ph)
    )

    formant_low = bp2(raw_v6, 320.0, q=1.2) * 0.85
    formant_mid = bp2(raw_v6, 1150.0, q=1.5) * (0.50 + 0.65 * (rpm / 12000.0))
    body = lp2(raw_v6, 3400.0, q=0.8) * 0.42

    # MGU-H high-frequency turbine whistle (4.8 - 8.2 kHz)
    mguh_freq = 4800.0 + 3400.0 * np.clip((rpm - 6500.0) / 5550.0, 0.0, 1.0)
    mguh_ph = 2.0 * np.pi * np.cumsum(mguh_freq) / SR
    mguh_whistle = (np.sin(mguh_ph) * 0.075 + bp2(noise, 6400.0, q=3.2) * 0.045) * (0.35 + 0.65 * load)

    engine_sig = (formant_low + formant_mid + body) * load * 0.40 + mguh_whistle

    sfx = np.zeros(N, dtype=np.float64)

    def add_click(t_ev, f_hi=2800.0, amp=0.45):
        i0 = int(t_ev * SR)
        seg = int(0.055 * SR)
        if i0 + seg >= N:
            return
        tc = np.arange(seg) / SR
        ck = (
            np.sin(2.0 * np.pi * f_hi * tc) * np.exp(-150.0 * tc) * 0.55 +
            bp2(rng.standard_normal(seg) * np.exp(-120.0 * tc), f_hi * 1.25, q=3.0) * 0.50
        )
        sfx[i0:i0 + seg] += ck * amp

    def add_shift_pop(t_ev, scale=0.85):
        i0 = int(t_ev * SR)
        seg = int(0.18 * SR)
        if i0 + seg >= N:
            return
        tc = np.arange(seg) / SR
        boom_f = 48.0 + 58.0 * np.exp(-28.0 * tc)
        boom_ph = 2.0 * np.pi * np.cumsum(boom_f) / SR
        boom = lp2(np.sin(boom_ph) * np.exp(-14.0 * tc), 150.0) * 0.90
        burst = rng.standard_normal(seg) * np.exp(-36.0 * tc)
        bang = bp2(burst, 280.0, q=1.1) * 0.85 + hp2(burst, 1900.0) * 0.55
        sfx[i0:i0 + seg] += np.tanh((boom + bang) * 1.4) * 0.78 * scale

    def add_whoosh(t_ev, dur=0.55, fc=1100.0, amp=0.22):
        i0 = int(t_ev * SR)
        seg = int(dur * SR)
        if i0 + seg >= N:
            return
        tw = np.linspace(0.0, 1.0, seg)
        sfx[i0:i0 + seg] += bp2(rng.standard_normal(seg), fc, q=1.5) * (np.sin(np.pi * tw) ** 1.4) * amp

    # S02 (5-10s): Dirty-air turbulent wake buffeting
    add_whoosh(5.4, dur=3.8, fc=620.0, amp=0.14)

    # S03 (12.8s): Timing loop laser ping + DRS ARMED electronic beep
    add_click(12.2, f_hi=1850.0, amp=0.38)
    add_click(12.8, f_hi=2600.0, amp=0.45)

    # S04 (17.5s): Carbon steering wheel thumb-press click + activation chime
    add_click(17.5, f_hi=3200.0, amp=0.55)
    add_whoosh(17.55, dur=0.35, fc=1400.0, amp=0.16)

    # S06 (27.5s): 200-bar hydraulic valve release & titanium piston slide
    add_click(27.2, f_hi=2400.0, amp=0.48)
    add_whoosh(27.5, dur=0.65, fc=1650.0, amp=0.24)
    add_click(28.15, f_hi=2900.0, amp=0.44)

    # S07 (31.5s): 85 mm flap stall — crisp hydraulic click + laminar airflow whoosh
    add_click(31.5, f_hi=3100.0, amp=0.52)
    add_whoosh(31.52, dur=0.80, fc=1250.0, amp=0.26)

    # S08 (37.4s): 7th -> 8th seamless upshift pop
    add_shift_pop(37.4, scale=0.85)

    # S09 (42.2s): Fail-closed brake tap + return-spring slam shut (< 50 ms)
    add_click(42.2, f_hi=1450.0, amp=0.62)
    add_shift_pop(42.22, scale=0.72)

    # S10 (47.5s): Slipstream + DRS overtake air-blast whoosh
    add_whoosh(47.2, dur=1.4, fc=1050.0, amp=0.28)

    # S11 (50.5-54.5s): Carbon-carbon 5.0G brake bite + 8th->3rd downshift pops
    add_whoosh(50.5, dur=3.8, fc=4400.0, amp=0.09)
    for t_ds in (50.8, 51.6, 52.4, 53.2, 54.0):
        add_shift_pop(t_ds, scale=0.58)

    # S12 (56.2s): Outro poll UI ticks
    for k in range(3):
        add_click(56.3 + k * 0.25, f_hi=2200.0 + k * 350.0, amp=0.30)

    return engine_sig, sfx


def main():
    vo, duck_music, duck_eng = generate_vo_track()
    music_L, music_R = synthesize_synthwave()
    engine_sig, sfx = synthesize_engine_and_sfx()

    eng_sfx_ducked = engine_sig * 0.85 * duck_eng + sfx * 0.90 * (0.82 + 0.18 * duck_eng)
    mix_L = music_L * 0.68 * duck_music + eng_sfx_ducked + vo * 1.48
    mix_R = music_R * 0.68 * duck_music + eng_sfx_ducked + vo * 1.48

    # Gentle bus safety limiting (VO itself is untouched by harsh tanh)
    pk = max(np.max(np.abs(mix_L)), np.max(np.abs(mix_R)), 1.0)
    if pk > 0.98:
        mix_L = mix_L * (0.96 / pk)
        mix_R = mix_R * (0.96 / pk)

    stereo = np.stack([mix_L, mix_R], axis=1)
    pcm16 = (np.clip(stereo, -0.99, 0.99) * 32767.0).astype(np.int16)

    with wave.open(TMP_WAV, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm16.tobytes())

    print("[4/4] Mastering with ffmpeg loudnorm=I=-14:TP=-1.0:LRA=9 -> 192kbps AAC...")
    subprocess.run(
        [
            "ffmpeg", "-y", "-i", TMP_WAV,
            "-af", "loudnorm=I=-14:TP=-1.0:LRA=9",
            "-t", "60.0",
            "-c:a", "aac", "-b:a", "192k", "-ar", str(SR), "-ac", "2",
            OUT_M4A,
        ],
        check=True,
    )
    print(f"Done: {OUT_M4A}")


if __name__ == "__main__":
    main()
