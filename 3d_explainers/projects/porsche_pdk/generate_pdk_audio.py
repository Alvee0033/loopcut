#!/usr/bin/env python3
"""
Porsche 911 GT3 RS (992) 7-Speed PDK — 60.0s Full Sound Design & Bass Synthwave
- Pure NumPy causal FFT DSP (lp2, hp2, bp2 — NO scipy)
- 132 BPM Driving Bass Synthwave (Dm -> Bb -> C -> Am):
  Rolling 16th-note Reese/Juno sub-bass + sidechain kick + gated 80s snare +
  16th hats + wide supersaw pads + stereo-delayed retro lead
- Physically-modeled 4.0L Flat-Six Boxer (f0 = (RPM/60)*3, 450 Hz @ 9,000 RPM)
- Full Pop/Bang/Boom gear shifts & micro-mechanical SFX across all 12 scenes
- edge-tts (en-US-AndrewNeural) 12-scene VO cached in /tmp/pdk_vo_v1/ + -4.5 dB ducking
- ffmpeg loudnorm=I=-14:TP=-1.0:LRA=9 -> 192kbps stereo AAC (60.0s)
"""

import os
import subprocess
import wave
import numpy as np

OUT_M4A = "/home/alvee/Desktop/Porsche_PDK_Explainer/pdk_full_audio.m4a"
VO_DIR = "/tmp/pdk_vo_v1"
TTS_PY = os.path.expanduser("~/.tts-venv/bin/python")

SR = 48000
DUR = 60.0
N = int(SR * DUR)

BPM = 132.0
BEAT = 60.0 / BPM          # 0.454545... s
BAR = 4.0 * BEAT           # 1.818181... s

SCENES_VO = [
    (0.35, "Porsche's seven-speed PDK: eight milliseconds, zero power loss."),
    (5.25, "Behind it sits a four-liter flat-six screaming to nine thousand RPM."),
    (10.25, "A traditional manual cuts power for over three hundred milliseconds every shift."),
    (15.25, "PDK solves this with two parallel gearboxes inside one housing."),
    (20.25, "Outer clutch K1 drives odd gears; inner clutch K2 drives evens."),
    (25.25, "Concentric input shafts spin independently, one solid inside one hollow."),
    (30.25, "While driving in third, mechatronics pre-selects fourth gear on idle K2."),
    (35.25, "At redline, K1 releases as K2 locks in eight milliseconds flat."),
    (40.25, "Fourth, fifth, sixth: rapid-fire ignition-cut shifts with zero torque drop."),
    (45.25, "Under braking, automated throttle blips rev-match every downshift cleanly."),
    (50.25, "Wet multi-plate clutches absorb eight-thousand-RPM launch control heat effortlessly."),
    (55.25, "Nine thousand RPM, eight-millisecond shifts: pure motorsport precision."),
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


def band_saw(phase, harmonics=12):
    """Band-limited analog sawtooth via additive harmonics (no aliasing)."""
    out = np.zeros_like(phase)
    for k in range(1, harmonics + 1):
        out += ((-1.0) ** (k + 1)) * np.sin(k * phase) / k
    return out * (2.0 / np.pi)


# ==============================================================================
# VOICEOVER GENERATION (edge-tts en-US-AndrewNeural)
# ==============================================================================

def generate_vo_track():
    os.makedirs(VO_DIR, exist_ok=True)
    vo_buf = np.zeros(N, dtype=np.float64)
    duck_music = np.ones(N, dtype=np.float64)
    duck_eng = np.ones(N, dtype=np.float64)

    for idx, (start_t, text) in enumerate(SCENES_VO):
        mp3_path = os.path.join(VO_DIR, f"scene_{idx+1:02d}.mp3")
        wav_path = os.path.join(VO_DIR, f"scene_{idx+1:02d}.wav")
        if not os.path.exists(mp3_path) or os.path.getsize(mp3_path) < 1000:
            cmd = [
                TTS_PY, "-m", "edge_tts",
                "--voice", "en-US-AndrewNeural",
                "--rate=+6%",
                "--text", text,
                "--write-media", mp3_path,
            ]
            for attempt in range(3):
                try:
                    subprocess.run(cmd, check=True, timeout=25)
                    if os.path.exists(mp3_path) and os.path.getsize(mp3_path) >= 1000:
                        break
                except subprocess.TimeoutExpired:
                    print(f"  [retry {attempt+1}/3] edge-tts timeout on scene {idx+1:02d}...")

        if not os.path.exists(wav_path):
            subprocess.run(
                ["ffmpeg", "-y", "-i", mp3_path, "-ar", str(SR), "-ac", "1", "-f", "wav", wav_path],
                stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True
            )

        with open(wav_path, "rb") as f:
            raw = f.read()
        data_idx = raw.find(b"data")
        pcm = np.frombuffer(raw[data_idx + 8:], dtype=np.int16).astype(np.float64) / 32768.0

        nz = np.where(np.abs(pcm) > 0.0056)[0]
        if len(nz) > 0:
            i0 = max(0, nz[0] - int(0.02 * SR))
            i1 = min(len(pcm), nz[-1] + int(0.06 * SR))
            pcm = pcm[i0:i1]

        pk = np.max(np.abs(pcm)) + 1e-9
        pcm = pcm * (0.82 / pk)

        s_idx = int(start_t * SR)
        e_idx = min(N, s_idx + len(pcm))
        seg_len = e_idx - s_idx
        if seg_len > 0:
            vo_buf[s_idx:e_idx] += pcm[:seg_len]
            pad_pre = int(0.11 * SR)
            pad_post = int(0.17 * SR)
            d0 = max(0, s_idx - pad_pre)
            d1 = min(N, e_idx + pad_post)
            fade_in = min(pad_pre, s_idx - d0)
            fade_out = min(pad_post, d1 - e_idx)

            for env_arr, target_db in ((duck_music, -7.5), (duck_eng, -5.5)):
                target = 10.0 ** (target_db / 20.0)
                local_env = np.full(d1 - d0, target, dtype=np.float64)
                if fade_in > 0:
                    local_env[:fade_in] = np.linspace(1.0, target, fade_in)
                if fade_out > 0:
                    local_env[-fade_out:] = np.linspace(target, 1.0, fade_out)
                env_arr[d0:d1] = np.minimum(env_arr[d0:d1], local_env)

    duck_music = np.clip(lp2(duck_music, 12.0), 0.42, 1.0)
    duck_eng = np.clip(lp2(duck_eng, 12.0), 0.53, 1.0)
    vo_buf = hp2(vo_buf, 110.0)
    vo_buf = np.tanh(vo_buf * 1.45) / 1.15
    # +3.5 dB presence boost around 2.8 kHz
    vo_buf = vo_buf + bp2(vo_buf, 2800.0, q=1.1) * 0.50
    return vo_buf, duck_music, duck_eng


# ==============================================================================
# 132 BPM DRIVING BASS SYNTHWAVE (Dm -> Bb -> C -> Am)
# ==============================================================================

def synthesize_synthwave():
    t = np.arange(N, dtype=np.float64) / SR
    beat_idx = np.floor(t / BEAT).astype(np.int64)
    beat_phase = (t % BEAT) / BEAT
    step16 = BEAT / 4.0
    step_idx = np.floor(t / step16).astype(np.int64)
    step_phase = (t % step16) / step16

    # Dm -> Bb -> C -> Am
    chords = [
        (73.416, [146.832, 174.614, 220.000, 293.665]),  # Dm (D2)
        (58.270, [116.541, 146.832, 174.614, 233.082]),  # Bb (Bb1)
        (65.406, [130.813, 164.814, 195.998, 261.626]),  # C  (C2)
        (55.000, [110.000, 130.813, 164.814, 220.000]),  # Am (A1)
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
            # Wide detuned supersaw pad
            pL += 0.16 * band_saw(2.0 * np.pi * (nf * 0.996) * tb, 7)
            pL += 0.16 * band_saw(2.0 * np.pi * (nf * 1.003) * tb, 7)
            pR += 0.16 * band_saw(2.0 * np.pi * (nf * 1.005) * tb, 7)
            pR += 0.16 * band_saw(2.0 * np.pi * (nf * 0.995) * tb, 7)
        pad_L[i0:i1] = pL
        pad_R[i0:i1] = pR

    # 1) Rolling 16th-note Analog Reese / Juno Sub-Bass (45-110 Hz weight + warm saw grit)
    kick_sc = 1.0 - 0.78 * np.exp(-9.5 * beat_phase)
    b_ph1 = 2.0 * np.pi * np.cumsum(bass_freq) / SR
    b_ph2 = 2.0 * np.pi * np.cumsum(bass_freq * 1.0055) / SR
    b_ph3 = 2.0 * np.pi * np.cumsum(bass_freq * 0.9945) / SR

    sub_sine = np.sin(b_ph1) * 0.75  # Pure 55-73 Hz chesty sub weight
    juno_saw = (band_saw(b_ph1, 9) + band_saw(b_ph2, 9) + band_saw(b_ph3, 9)) / 3.0
    roll_env = 0.28 + 0.72 * np.exp(-4.2 * step_phase) * (1.0 - np.exp(-120.0 * step_phase))
    bass_grit = lp2(hp2(np.tanh(juno_saw * 1.9) * roll_env, 115.0), 460.0, q=1.1)
    bass_mono = (lp2(sub_sine * roll_env, 110.0) + bass_grit * 0.48) * kick_sc * 0.64

    # 2) Punchy Synthwave Kick
    kt = t % BEAT
    kick_body = np.sin(2.0 * np.pi * (46.0 * kt + (145.0 / 42.0) * (1.0 - np.exp(-42.0 * kt))))
    kick_click = np.sin(2.0 * np.pi * 1900.0 * kt) * np.exp(-260.0 * kt) * 0.25
    kick_env = np.exp(-8.5 * kt) * (1.0 - np.exp(-450.0 * kt))
    kick = lp2(kick_body * kick_env, 260.0) * 0.78 + kick_click

    # 3) Gated 80s Snare (beats 2 & 4, smooth tail with zero step-click)
    rng = np.random.default_rng(1984)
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

    # 5) Juno-106 16th-Note Synthwave Keyboard Arpeggiator (Stereo + Filter Pluck)
    arp_chords = [
        [293.665, 349.228, 440.000, 587.330],  # Dm: D4 F4 A4 D5
        [233.082, 293.665, 349.228, 466.164],  # Bb: Bb3 D4 F4 Bb4
        [261.626, 329.628, 391.995, 523.251],  # C:  C4 E4 G4 C5
        [220.000, 261.626, 329.628, 440.000],  # Am: A3 C4 E4 A4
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
    arp_pluck = lp2(hp2(arp_raw, 280.0), 3100.0, q=1.1) * 0.22
    arp_d = int(0.75 * BEAT * SR)
    arp_L = arp_pluck + np.roll(arp_pluck, arp_d) * 0.35
    arp_R = arp_pluck * 0.85 + np.roll(arp_pluck, int(arp_d * 1.5)) * 0.35

    # 6) Analog Poly-Synth Keyboard Stabs (on Beat 1 & 2-and) + Seamless Risers/Crashes
    stab_gate = np.where(((beat_idx % 4) == 0) & (st < 0.28), np.exp(-8.0 * st) * (1.0 - np.exp(-150.0 * st)), 0.0)
    stab_L = lp2(hp2(pad_L, 320.0), 3400.0) * stab_gate * 0.32
    stab_R = lp2(hp2(pad_R, 320.0), 3400.0) * stab_gate * 0.32

    riser_sfx = np.zeros(N, dtype=np.float64)
    for t_hit in (5.0, 15.0, 35.0, 45.0, 55.0):
        # 1.2s smooth noise riser leading into scene transition
        r0 = max(0, int((t_hit - 1.2) * SR))
        r1 = int(t_hit * SR)
        if r1 > r0:
            tr = np.linspace(0.0, 1.0, r1 - r0)
            riser_sfx[r0:r1] += bp2(noise[r0:r1], 1400.0, q=1.4) * (tr ** 2.4) * 0.14
        # Warm stereo crash/downbeat impact at t_hit
        c0 = r1
        c1 = min(N, c0 + int(0.85 * SR))
        if c1 > c0:
            tc = np.arange(c1 - c0) / SR
            riser_sfx[c0:c1] += hp2(noise[c0:c1], 5200.0) * np.exp(-4.8 * tc) * 0.13

    # 7) Stereo-Delayed Retro Lead Melody (active in hero & climax sections)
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
    lead_dry = bp2(lead_raw, 1550.0, q=1.0) * 0.22
    d_samples = int(0.75 * BEAT * SR)
    lead_L = lead_dry + np.roll(lead_dry, d_samples) * 0.42
    lead_R = lead_dry * 0.8 + np.roll(lead_dry, int(d_samples * 1.5)) * 0.42

    lead_amt = np.full(N, 0.25, dtype=np.float64)
    lead_amt[int(35*SR):int(60*SR)] = 0.85
    lead_amt[int(0*SR):int(5*SR)] = 0.60

    pad_L = lp2(hp2(pad_L, 260.0), 2200.0) * kick_sc * 0.18 + stab_L
    pad_R = lp2(hp2(pad_R, 260.0), 2200.0) * kick_sc * 0.18 + stab_R

    # Dynamic energy curve (balanced across cutaway & track scenes)
    energy = np.ones(N, dtype=np.float64)
    energy[int(10*SR):int(15*SR)] *= 0.92
    energy[int(15*SR):int(30*SR)] *= 1.05
    energy[int(35*SR):int(55*SR)] *= 1.08
    energy[int(55*SR):int(60*SR)] *= np.linspace(1.10, 0.85, int(5*SR))

    L = (kick + bass_mono + snare_body * 0.95 + snare_tail + hats * 1.05 + pad_L + arp_L + lead_L * lead_amt + riser_sfx) * energy
    R = (kick + bass_mono + snare_body * 1.05 + snare_tail + hats * 0.95 + pad_R + arp_R + lead_R * lead_amt + riser_sfx) * energy
    # Carve -3 dB low-mid mud (160-320 Hz) from music bed so VO & flat-six stay crystal clear
    L = L - bp2(L, 230.0, q=1.2) * 0.30
    R = R - bp2(R, 230.0, q=1.2) * 0.30
    return L, R


# ==============================================================================
# 4.0L FLAT-SIX BOXER + POP/BANG/BOOM SHIFTS & MICRO-MECHANICAL SFX
# ==============================================================================

def build_rpm_and_load():
    rpm = np.full(N, 2200.0, dtype=np.float64)
    load = np.full(N, 0.22, dtype=np.float64)

    def set_seg(t0, t1, r0, r1, l0, l1):
        i0, i1 = int(t0 * SR), int(t1 * SR)
        rpm[i0:i1] = np.linspace(r0, r1, i1 - i0)
        load[i0:i1] = np.linspace(l0, l1, i1 - i0)

    # S01 (0-5s): Launch pull + 1->2 upshift POP at 3.6s
    set_seg(0.0, 1.2, 1200, 1800, 0.25, 0.35)
    set_seg(1.2, 3.6, 1800, 7800, 0.55, 0.90)
    set_seg(3.6, 3.608, 7800, 4950, 0.70, 0.85)
    set_seg(3.608, 5.0, 4950, 5600, 0.75, 0.35)

    # S02 (5-10s): 4.0L Flat-Six scream to 9,000 RPM
    set_seg(5.0, 8.6, 3400, 9000, 0.55, 0.98)
    set_seg(8.6, 10.0, 9000, 5800, 0.70, 0.30)

    # S03 (10-15s): Manual 320ms clutch-drop power-cut at 12.2s
    set_seg(10.0, 12.2, 5500, 8600, 0.60, 0.88)
    set_seg(12.2, 12.52, 8600, 6100, 0.04, 0.04)
    set_seg(12.52, 15.0, 6100, 7400, 0.75, 0.35)

    # S04-S06 (15-30s): Cutaway mechanical inspection
    set_seg(15.0, 20.0, 3200, 3800, 0.20, 0.24)
    set_seg(20.0, 25.0, 3800, 4400, 0.22, 0.26)
    set_seg(25.0, 30.0, 4400, 5200, 0.26, 0.34)

    # S07 (30-35s): Driving in 3rd, pre-selecting 4th
    set_seg(30.0, 35.0, 5200, 7600, 0.45, 0.78)

    # S08 (35-40s): 9,000 RPM -> 8ms PDK Upshift 3->4 at 37.0s (9,000 -> 7,012 RPM)
    set_seg(35.0, 37.0, 7600, 9000, 0.80, 1.00)
    set_seg(37.0, 37.008, 9000, 7012, 0.70, 0.98)
    set_seg(37.008, 40.0, 7012, 8400, 0.96, 1.00)

    # S09 (40-45s): Rapid-fire 4->5->6->7 at 41.0s, 42.5s, 44.0s
    set_seg(40.0, 41.0, 8400, 9000, 0.96, 1.00)
    set_seg(41.0, 41.008, 9000, 7455, 0.70, 0.98)
    set_seg(41.008, 42.5, 7455, 9000, 0.98, 1.00)
    set_seg(42.5, 42.508, 9000, 7784, 0.70, 0.98)
    set_seg(42.508, 44.0, 7784, 9000, 0.98, 1.00)
    set_seg(44.0, 44.008, 9000, 7875, 0.70, 0.95)
    set_seg(44.008, 45.0, 7875, 8300, 0.90, 0.65)

    # S10 (45-50s): Downshift throttle-blips (6,500 -> 8,800 RPM) at 46.5s & 48.2s
    set_seg(45.0, 46.5, 8000, 6500, 0.35, 0.28)
    set_seg(46.5, 46.56, 6500, 8800, 0.95, 0.95)
    set_seg(46.56, 48.2, 8800, 6500, 0.40, 0.28)
    set_seg(48.2, 48.26, 6500, 8800, 0.95, 0.95)
    set_seg(48.26, 50.0, 8800, 6200, 0.42, 0.32)

    # S11 (50-55s): Launch control 8,000+ RPM clutch dump
    set_seg(50.0, 51.5, 4500, 8200, 0.55, 0.88)
    set_seg(51.5, 55.0, 7200, 9000, 0.96, 1.00)

    # S12 (55-60s): 9,000 RPM howl + twin flame pops
    set_seg(55.0, 58.2, 9000, 7600, 0.85, 0.55)
    set_seg(58.2, 60.0, 7600, 3400, 0.45, 0.18)

    return rpm, load


def synthesize_engine_and_sfx():
    rpm, load = build_rpm_and_load()
    rng = np.random.default_rng(9923)
    noise = rng.standard_normal(N)

    # Flat-Six Boxer Firing Frequency: f0 = (RPM / 60) * 3 -> 450 Hz @ 9,000 RPM
    f0 = (rpm / 60.0) * 3.0
    ph = 2.0 * np.pi * np.cumsum(f0) / SR

    raw_eng = (
        0.40 * np.sin(0.5 * ph) +
        0.24 * np.sin(0.3333 * ph) +
        1.00 * np.tanh(1.9 * np.sin(ph)) +
        0.65 * np.sin(2.0 * ph + 0.3) +
        0.40 * np.sin(3.0 * ph + 0.7) +
        0.22 * np.sin(4.0 * ph) +
        0.11 * np.sin(6.0 * ph)
    )

    turb = bp2(noise, 680.0, q=1.2) * (0.12 + 0.20 * (rpm / 9000.0))
    formant_low = bp2(raw_eng, 235.0, q=1.3) * 0.95
    formant_mid = bp2(raw_eng, 980.0, q=1.6) * (0.45 + 0.60 * (rpm / 9000.0))
    body = lp2(raw_eng, 2900.0, q=0.8) * 0.42
    engine_sig = (formant_low + formant_mid + body + turb) * load * 0.44

    # Micro valvetrain ticks in S02 (5-10s) proportional to RPM
    vt_mask = np.zeros(N, dtype=np.float64)
    vt_mask[int(5.0*SR):int(10.0*SR)] = 1.0
    vt_ticks = hp2(noise * (0.5 + 0.5 * np.sin(3.0 * ph)), 5200.0) * 0.045 * vt_mask

    # Micro helical gear-mesh whir in S06-S07 (25-35s)
    gw_mask = np.zeros(N, dtype=np.float64)
    gw_mask[int(25.0*SR):int(35.0*SR)] = np.hanning(int(10.0*SR))
    gear_whir = bp2(np.sin(6.5 * ph), 2600.0, q=3.5) * 0.08 * gw_mask

    sfx = vt_ticks + gear_whir

    # --- HELPER: POP / BANG / BOOM GEAR SHIFT ---
    def add_pop_bang_boom(t_ev, scale=1.0):
        i0 = int(t_ev * SR)
        seg = int(0.22 * SR)
        if i0 + seg >= N:
            return
        tc = np.arange(seg) / SR
        # 1) Deep sub-bass BOOM (95 Hz -> 42 Hz)
        boom_f = 42.0 + 53.0 * np.exp(-26.0 * tc)
        boom_ph = 2.0 * np.pi * np.cumsum(boom_f) / SR
        boom = lp2(np.sin(boom_ph) * np.exp(-13.0 * tc), 140.0) * 0.95
        # 2) Mid combustion BANG
        burst = rng.standard_normal(seg) * np.exp(-32.0 * tc)
        bang = bp2(burst, 260.0, q=1.1) * 0.90
        # 3) Sharp 40ms exhaust POP-CRACK
        pop_burst = rng.standard_normal(seg) * np.exp(-62.0 * tc)
        pop = hp2(pop_burst, 1750.0) * 0.65 + bp2(pop_burst, 3200.0, q=1.5) * 0.55
        sfx[i0:i0 + seg] += np.tanh((boom + bang + pop) * 1.45) * 0.88 * scale

    # --- HELPER: MICRO METALLIC CLICK / SNICK ---
    def add_click(t_ev, f_hi=2800.0, amp=0.45):
        i0 = int(t_ev * SR)
        seg = int(0.055 * SR)
        if i0 + seg >= N:
            return
        tc = np.arange(seg) / SR
        ck = (
            np.sin(2.0 * np.pi * f_hi * tc) * np.exp(-150.0 * tc) * 0.55 +
            bp2(rng.standard_normal(seg) * np.exp(-120.0 * tc), f_hi * 1.3, q=3.0) * 0.50
        )
        sfx[i0:i0 + seg] += ck * amp

    # S01 (3.6s): 1->2 upshift POP
    add_pop_bang_boom(3.6, scale=0.65)

    # S02 (5.15s, 8.65s): Micro ITB throttle-butterfly snaps
    add_click(5.15, f_hi=2200.0, amp=0.40)
    add_click(8.65, f_hi=2400.0, amp=0.35)

    # S03 (11.5s, 12.2s, 13.5s): Synchro clacks + Manual clutch-drop clunk
    add_click(11.5, f_hi=1900.0, amp=0.50)
    i_man = int(12.2 * SR)
    m_len = int(0.20 * SR)
    tm = np.arange(m_len) / SR
    sfx[i_man:i_man + m_len] += (
        np.sin(2.0 * np.pi * 82.0 * tm) * np.exp(-22.0 * tm) * 0.60 +
        bp2(rng.standard_normal(m_len) * np.exp(-32.0 * tm), 380.0, q=2.0) * 0.45
    )
    add_click(13.5, f_hi=2100.0, amp=0.50)

    # S04 (15.4-17.2s): Smooth pneumatic/mechatronic air whoosh (no sci-fi sine sweep)
    i_sw0, i_sw1 = int(15.4 * SR), int(17.2 * SR)
    tsw = np.linspace(0.0, 1.0, i_sw1 - i_sw0)
    sfx[i_sw0:i_sw1] += bp2(rng.standard_normal(i_sw1 - i_sw0), 950.0, q=1.8) * np.sin(np.pi * tsw) * 0.14

    # S05 (20.5-24.5s): Concentric-shaft metallic slide whoosh + wet clutch lock clicks
    i_sh0, i_sh1 = int(20.5 * SR), int(24.5 * SR)
    tsh = np.linspace(0.0, 1.0, i_sh1 - i_sh0)
    sh_noise = bp2(rng.standard_normal(i_sh1 - i_sh0), 1100.0, q=2.2) * np.sin(np.pi * tsh) * 0.18
    sfx[i_sh0:i_sh1] += sh_noise
    add_click(21.5, f_hi=2600.0, amp=0.42)
    add_click(23.0, f_hi=2900.0, amp=0.42)
    add_click(24.2, f_hi=3100.0, amp=0.45)

    # S07 (31.0s, 32.2s, 33.5s): Hydraulic solenoid "klick-snick" pre-select
    add_click(31.0, f_hi=2500.0, amp=0.48)
    add_click(32.2, f_hi=3400.0, amp=0.55)
    add_click(33.5, f_hi=2900.0, amp=0.45)

    # S08 (37.0s): MASSIVE 8 ms PDK Upshift POP-BANG-BOOM
    add_pop_bang_boom(37.0, scale=1.15)

    # S09 (41.0s, 42.5s, 44.0s): Machine-gun 4->5->6->7 POP-BANG-BOOM upshifts
    add_pop_bang_boom(41.0, scale=1.00)
    add_pop_bang_boom(42.5, scale=1.00)
    add_pop_bang_boom(44.0, scale=1.00)

    # S10 (45.5-48.8s): Downshift throttle-blips + overrun pops + carbon-ceramic brake bite
    i_bk0, i_bk1 = int(45.5 * SR), int(48.8 * SR)
    tbk = np.linspace(0.0, 1.0, i_bk1 - i_bk0)
    sfx[i_bk0:i_bk1] += bp2(rng.standard_normal(i_bk1 - i_bk0), 4800.0, q=5.0) * np.sin(np.pi * tbk) * 0.08
    for tb_t in (46.5, 48.2):
        add_pop_bang_boom(tb_t, scale=0.60)
        # Overrun exhaust crackle pops
        for dt in (0.14, 0.25, 0.37):
            add_click(tb_t + dt, f_hi=1450.0, amp=0.48)

    # S12 (56.5s, 58.2s): Twin exhaust flame POP-BANGS
    add_pop_bang_boom(56.5, scale=0.95)
    add_pop_bang_boom(58.2, scale=0.90)

    return engine_sig, sfx


def main():
    print("[1/4] Loading/generating 12-scene VO via edge-tts...")
    vo, duck_music, duck_eng = generate_vo_track()

    print("[2/4] Synthesizing 132 BPM Driving Bass Synthwave...")
    music_L, music_R = synthesize_synthwave()

    print("[3/4] Synthesizing 4.0L Flat-Six Boxer + Pop/Bang/Boom & Micro SFX...")
    engine_sig, sfx = synthesize_engine_and_sfx()

    # Duck music -7.5 dB and engine -5.5 dB under VO, keeping POP/BANG/BOOM shifts punchy
    eng_sfx_ducked = engine_sig * 0.90 * duck_eng + sfx * 0.92 * (0.82 + 0.18 * duck_eng)
    mix_L = music_L * 0.72 * duck_music + eng_sfx_ducked + vo * 1.42
    mix_R = music_R * 0.72 * duck_music + eng_sfx_ducked + vo * 1.42

    mix_L = np.tanh(mix_L * 0.85) / 0.85
    mix_R = np.tanh(mix_R * 0.85) / 0.85

    stereo = np.stack([mix_L, mix_R], axis=1)
    pcm16 = (np.clip(stereo, -0.99, 0.99) * 32767.0).astype(np.int16)

    tmp_wav = "/tmp/pdk_vo_v1/pdk_raw_mix_v2.wav"
    with wave.open(tmp_wav, "wb") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm16.tobytes())

    print("[4/4] Mastering with ffmpeg loudnorm (I=-14:TP=-1.0:LRA=9) -> 192kbps AAC...")
    cmd = [
        "ffmpeg", "-y", "-i", tmp_wav,
        "-af", "loudnorm=I=-14:TP=-1.0:LRA=9",
        "-t", "60.0",
        "-c:a", "aac", "-b:a", "192k", "-ar", str(SR), "-ac", "2",
        OUT_M4A,
    ]
    subprocess.run(cmd, check=True)
    print(f"Done: {OUT_M4A}")


if __name__ == "__main__":
    main()
