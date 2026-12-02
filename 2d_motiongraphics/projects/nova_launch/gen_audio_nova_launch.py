#!/usr/bin/env python3
"""
Kokoro-82M (af_heart @ 0.98x) + Pure NumPy Causal FFT DSP
Synthwave Music Bed + Motion-Synced SFX (ducked under VO) + Loudnorm Mastering
for NOVA by Bridgeye (60.0s, 1080x1920).
"""
import subprocess
import wave
from pathlib import Path
import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

SR = 48000
DURATION = 60.0
N_SAMPLES = int(SR * DURATION)
BPM = 96.0
BEAT_SEC = 60.0 / BPM
SIXTEENTH_SEC = BEAT_SEC / 4.0

OUT_DIR = Path("/home/alvee/Desktop/2d_motiongraphics/projects/nova_launch")
OUT_WAV = "/tmp/nova_launch_premaster.wav"
OUT_M4A = OUT_DIR / "nova_launch_audio.m4a"
CACHE_DIR = Path("/tmp/nova_launch_vo_heart")
CACHE_DIR.mkdir(parents=True, exist_ok=True)

MODEL_PATH = "/home/alvee/.local/share/kokoro_models/kokoro-v1.0.onnx"
VOICES_PATH = "/home/alvee/.local/share/kokoro_models/voices-v1.0.bin"

VO_SCHEDULE = [
    (0.35, "Most AI builders stop at a preview. NOVA ships the real thing."),
    (5.20, "Launched on Product Hunt, NOVA turns plain English into full-stack apps."),
    (10.40, "Route across one hundred sixty AI models from a single prompt."),
    (15.40, "Watch code stream in split view, tested live before you ship."),
    (20.40, "Hit Make Live for instant hosting and custom HTTPS."),
    (25.40, "Built-in SEO and GEO scan metadata so search engines cite you."),
    (30.40, "Track your AI visibility score and apply one-click fixes."),
    (35.40, "Rewind any snapshot in milliseconds, or edit live with your team."),
    (40.40, "Run nova pull in your terminal, edit locally, then nova push live."),
    (45.35, "Plug Claude Code, Cursor, and VS Code into NOVA MCP."),
    (50.30, "Start free with forty daily credits and zero surprise overages."),
    (55.40, "Go beyond the preview. Build and rank today at runnova.ai."),
]


# ==============================================================================
# Pure NumPy Causal FFT DSP (Zero SciPy)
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
    return np.fft.irfft(X * H, n=nfft)[:n].astype(np.float32)


def lp2(x: np.ndarray, cutoff: float, q: float = 0.7071) -> np.ndarray:
    cutoff = float(np.clip(cutoff, 20.0, SR * 0.45))
    w0 = 2.0 * np.pi * cutoff / SR
    alpha = np.sin(w0) / (2.0 * q)
    cosw = np.cos(w0)
    a0 = 1.0 + alpha
    b0 = ((1.0 - cosw) * 0.5) / a0
    return _biquad_fft(x, b0, (1.0 - cosw) / a0, b0, (-2.0 * cosw) / a0, (1.0 - alpha) / a0)


def hp2(x: np.ndarray, cutoff: float, q: float = 0.7071) -> np.ndarray:
    cutoff = float(np.clip(cutoff, 20.0, SR * 0.45))
    w0 = 2.0 * np.pi * cutoff / SR
    alpha = np.sin(w0) / (2.0 * q)
    cosw = np.cos(w0)
    a0 = 1.0 + alpha
    b0 = ((1.0 + cosw) * 0.5) / a0
    return _biquad_fft(x, b0, -(1.0 + cosw) / a0, b0, (-2.0 * cosw) / a0, (1.0 - alpha) / a0)


def bp2(x: np.ndarray, center: float, q: float = 1.4) -> np.ndarray:
    center = float(np.clip(center, 30.0, SR * 0.45))
    w0 = 2.0 * np.pi * center / SR
    alpha = np.sin(w0) / (2.0 * q)
    cosw = np.cos(w0)
    a0 = 1.0 + alpha
    return _biquad_fft(x, alpha / a0, 0.0, -alpha / a0, (-2.0 * cosw) / a0, (1.0 - alpha) / a0)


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


def poly_saw(freq: np.ndarray | float, n: int, phase0: float = 0.0) -> np.ndarray:
    if np.ndim(freq) == 0:
        ph = (phase0 + np.arange(n, dtype=np.float64) * (float(freq) / SR)) % 1.0
    else:
        ph = (phase0 + np.cumsum(freq / SR)) % 1.0
    return (2.0 * ph - 1.0).astype(np.float32)


def resample_linear(x: np.ndarray, src_sr: int, dst_sr: int) -> np.ndarray:
    if src_sr == dst_sr:
        return x.astype(np.float32)
    n_out = int(round(len(x) * dst_sr / src_sr))
    t_in = np.linspace(0.0, 1.0, len(x), endpoint=False)
    t_out = np.linspace(0.0, 1.0, n_out, endpoint=False)
    return np.interp(t_out, t_in, x).astype(np.float32)


# ==============================================================================
# 1. Warm Editorial Synthwave Music Bed (128 BPM)
# ==============================================================================
def build_music_bed() -> np.ndarray:
    rng = np.random.default_rng(20261128)
    bed = np.zeros((N_SAMPLES, 2), dtype=np.float32)

    # Warm uplifting progression: Fmaj7 -> G6 -> Em7 -> Am9
    chords = [
        (29, [53, 57, 60, 64]),  # Fmaj7
        (31, [55, 59, 62, 64]),  # G6
        (28, [52, 55, 59, 62]),  # Em7
        (33, [57, 60, 64, 67]),  # Am7
    ]

    t_all = np.arange(N_SAMPLES, dtype=np.float64) / SR
    beat_idx_all = t_all / BEAT_SEC
    bar_idx_all = (beat_idx_all // 4).astype(int)
    chord_idx_all = (bar_idx_all // 2) % 4
    bass_hz = np.array([midi_to_hz(chords[c][0]) for c in chord_idx_all], dtype=np.float64)

    # Warm analog bass + sub
    reese_1 = poly_saw(bass_hz * 0.997, N_SAMPLES, 0.0)
    reese_2 = poly_saw(bass_hz * 1.003, N_SAMPLES, 0.31)
    reese_sub = np.sin(2.0 * np.pi * np.cumsum(bass_hz / SR)).astype(np.float32)
    reese_filt = lp2(0.32 * reese_1 + 0.32 * reese_2 + 0.65 * reese_sub, 185.0, q=0.95)

    beat_phase = beat_idx_all % 1.0
    sidechain = (1.0 - 0.62 * np.exp(-beat_phase * 7.0)).astype(np.float32)
    reese_ducked = reese_filt * sidechain
    bed[:, 0] += reese_ducked * 0.36
    bed[:, 1] += reese_ducked * 0.36

    # Warm stereo synthwave arp
    arp_bus = np.zeros((N_SAMPLES, 2), dtype=np.float32)
    total_16ths = int(DURATION / SIXTEENTH_SEC)
    note_len = int(SIXTEENTH_SEC * 0.92 * SR)
    env_arp = np.exp(-np.linspace(0, 4.8, note_len, dtype=np.float32))
    env_arp[: min(64, note_len)] *= np.linspace(0, 1, min(64, note_len), dtype=np.float32)

    arp_pattern = [0, 1, 2, 3, 2, 1, 3, 2]
    for step in range(total_16ths):
        t_step = step * SIXTEENTH_SEC
        bar = int(t_step / (4.0 * BEAT_SEC))
        c_idx = (bar // 2) % 4
        notes = chords[c_idx][1]
        hz = midi_to_hz(notes[arp_pattern[step % len(arp_pattern)]])
        s1 = poly_saw(hz * 0.9985, note_len, 0.0)
        s2 = poly_saw(hz * 1.0015, note_len, 0.25)
        tone = (0.45 * s1 + 0.45 * s2) * env_arp
        pan = 0.5 + 0.22 * np.sin(step * 0.65)
        add_stereo(arp_bus, tone, t_step, gain_l=(1.0 - pan) * 0.30, gain_r=pan * 0.30)

    arp_bus = stereo_filter(arp_bus, lp2, 1950.0, q=0.80)
    arp_bus = stereo_filter(arp_bus, hp2, 230.0, q=0.7071)
    bed += arp_bus

    # Punchy 808 Hip-Hop Kick (deep sub tail + tight transient)
    k_len = int(0.32 * SR)
    tk = np.arange(k_len, dtype=np.float64) / SR
    kf = 46.0 + 135.0 * np.exp(-tk * 38.0)
    kick = np.sin(2.0 * np.pi * np.cumsum(kf / SR)).astype(np.float32) * np.exp(-tk * 8.5).astype(np.float32)
    kick = lp2(kick, 190.0, q=0.85)

    # Crisp layered Hip-Hop Clap + Snare
    sn_len = int(0.20 * SR)
    tsn = np.arange(sn_len, dtype=np.float64) / SR
    sn_body = np.sin(2.0 * np.pi * 195.0 * tsn * np.exp(-tsn * 4.5)).astype(np.float32) * np.exp(-tsn * 20.0).astype(np.float32)
    sn_noise = hp2(lp2(rng.normal(0, 1, sn_len).astype(np.float32), 6800.0), 1100.0)
    clap_env = (np.exp(-tsn * 26.0) + 0.55 * np.exp(-np.maximum(0.0, tsn - 0.014) * 32.0)).astype(np.float32)
    snare = 0.45 * sn_body + 0.55 * sn_noise * clap_env

    # Crisp Trap Hi-Hat
    hh_len = int(0.048 * SR)
    thh = np.arange(hh_len, dtype=np.float64) / SR
    hh = hp2(rng.normal(0, 1, hh_len).astype(np.float32), 8400.0) * np.exp(-thh * 78.0).astype(np.float32)

    # 96 BPM Hip-Hop Groove: kick on 1, syncopated "and" of 2, and 3-and; snare on 2 & 4
    total_bars = int(DURATION / (4.0 * BEAT_SEC))
    for bar in range(total_bars):
        t_bar = bar * 4.0 * BEAT_SEC
        for k_beat in (0.0, 1.5, 2.75):
            add_stereo(bed, kick, t_bar + k_beat * BEAT_SEC, 0.56, 0.56)
        for s_beat in (1.0, 3.0):
            add_stereo(bed, snare, t_bar + s_beat * BEAT_SEC, 0.34, 0.34)
        for step in range(16):
            g_hh = 0.11 if step % 2 == 0 else 0.055
            add_stereo(bed, hh, t_bar + step * SIXTEENTH_SEC, g_hh, g_hh)
            if bar % 2 == 1 and step in (14, 15):
                add_stereo(bed, hh, t_bar + (step + 0.5) * SIXTEENTH_SEC, 0.08, 0.08)

    # Smooth fade-out on final 0.8s
    fade_out_n = int(0.8 * SR)
    bed[-fade_out_n:] *= np.linspace(1.0, 0.0, fade_out_n, dtype=np.float32)[:, None]
    return bed


# ==============================================================================
# 2. Motion-Synced Tactile SFX (Ducked Cleanly Under VO)
# ==============================================================================
def build_sfx_layer() -> np.ndarray:
    rng = np.random.default_rng(4242)
    sfx = np.zeros((N_SAMPLES, 2), dtype=np.float32)

    def whoosh(t_s: float, dur: float = 0.36, freq: float = 1100.0, gain: float = 0.18, pan: float = 0.5):
        n = int(dur * SR)
        tt = np.linspace(0.0, 1.0, n, dtype=np.float32)
        air = bp2(rng.normal(0, 1, n).astype(np.float32), freq, q=1.1) * (np.maximum(0.0, np.sin(np.pi * tt)) ** 1.5)
        add_stereo(sfx, air, t_s, gain * (1.1 - pan), gain * (0.1 + pan))

    def ui_pop(t_s: float, freq: float = 760.0, gain: float = 0.14, pan: float = 0.5):
        n = int(0.11 * SR)
        tt = np.arange(n, dtype=np.float64) / SR
        f_sw = freq * np.exp(-tt * 12.0) + freq * 0.45
        sig = np.sin(2.0 * np.pi * np.cumsum(f_sw / SR)).astype(np.float32) * np.exp(-tt * 26.0).astype(np.float32)
        add_stereo(sfx, sig, t_s, gain * (1.2 - pan), gain * (0.2 + pan))

    def chime(t_s: float, freqs: list[float], dur: float = 0.55, gain: float = 0.10, pan: float = 0.5):
        n = int(dur * SR)
        tt = np.arange(n, dtype=np.float64) / SR
        sig = np.zeros(n, dtype=np.float32)
        for f in freqs:
            sig += np.sin(2.0 * np.pi * f * tt).astype(np.float32)
        sig /= max(1, len(freqs))
        sig *= np.exp(-tt * 6.5).astype(np.float32)
        sig[: min(240, n)] *= np.linspace(0.0, 1.0, min(240, n), dtype=np.float32)
        add_stereo(sfx, sig, t_s, gain * (1.2 - pan), gain * (0.2 + pan))

    def soft_key(t_s: float, freq: float = 1650.0, gain: float = 0.065, pan: float = 0.55):
        n = int(0.022 * SR)
        tt = np.arange(n, dtype=np.float64) / SR
        sig = 0.5 * hp2(rng.normal(0, 1, n).astype(np.float32), 1800.0) + 0.5 * np.sin(2.0 * np.pi * freq * tt).astype(np.float32)
        sig *= np.exp(-tt * 190.0).astype(np.float32)
        add_stereo(sfx, sig, t_s, gain * (1.2 - pan), gain * (0.2 + pan))

    def padlock_snap(t_s: float, gain: float = 0.18):
        # Mechanical latch + emerald harmonic ping
        n = int(0.09 * SR)
        tt = np.arange(n, dtype=np.float64) / SR
        click = hp2(rng.normal(0, 1, n).astype(np.float32), 2400.0) * np.exp(-tt * 85.0).astype(np.float32)
        latch = np.sin(2.0 * np.pi * 420.0 * tt).astype(np.float32) * np.exp(-tt * 42.0).astype(np.float32)
        add_stereo(sfx, 0.6 * click + 0.5 * latch, t_s, gain, gain)
        chime(t_s + 0.02, [880.0, 1318.5], dur=0.38, gain=0.11, pan=0.5)

    def laser_ping(t_s: float, gain: float = 0.12):
        n = int(0.32 * SR)
        tt = np.arange(n, dtype=np.float64) / SR
        f_sw = 920.0 + 780.0 * np.sin(np.pi * np.clip(tt / 0.25, 0.0, 1.0))
        sig = np.sin(2.0 * np.pi * np.cumsum(f_sw / SR)).astype(np.float32) * np.exp(-tt * 9.0).astype(np.float32)
        add_stereo(sfx, sig, t_s, gain, gain * 0.9)

    def rewind_shuffle(t_s: float, gain: float = 0.13):
        n = int(0.28 * SR)
        tt = np.linspace(0.0, 1.0, n, dtype=np.float32)
        air = bp2(rng.normal(0, 1, n).astype(np.float32), 1600.0, q=2.2) * (np.maximum(0.0, np.sin(np.pi * tt)) ** 1.3)
        add_stereo(sfx, air, t_s, gain * 0.9, gain * 1.1)
        for k in range(4):
            ui_pop(t_s + k * 0.055, freq=1040.0 - k * 140.0, gain=0.07, pan=0.6 - k * 0.08)

    # Storyboard Section 5 SFX Cues:
    # S1: 0.15s prompt pop; 4.40s amber whoosh
    ui_pop(0.15, freq=680.0, gain=0.14, pan=0.5)
    whoosh(4.40, dur=0.38, freq=1150.0, gain=0.18, pan=0.52)

    # S2: 5.10s frame settle chime
    chime(5.10, [587.33, 880.0], dur=0.45, gain=0.11, pan=0.5)

    # S3: 10.10s orbital pulse; 14.40s glide
    ui_pop(10.10, freq=540.0, gain=0.15, pan=0.5)
    chime(10.12, [659.25, 987.77], dur=0.40, gain=0.09, pan=0.5)
    whoosh(14.40, dur=0.40, freq=1050.0, gain=0.17, pan=0.48)

    # S4: 15.10s split-pane snap
    ui_pop(15.10, freq=840.0, gain=0.15, pan=0.5)

    # S5: 22.50s emerald padlock snap (+ subtle 20.10s transition whoosh)
    whoosh(20.05, dur=0.30, freq=1100.0, gain=0.14, pan=0.5)
    padlock_snap(22.50, gain=0.18)

    # S6: 25.10s laser sweep ping
    laser_ping(25.10, gain=0.12)

    # S7: 32.20s gauge tick-up (0 -> 98) (+ subtle 30.05s transition whoosh)
    whoosh(30.05, dur=0.30, freq=1100.0, gain=0.14, pan=0.5)
    for k in range(6):
        ui_pop(32.20 + k * 0.11, freq=640.0 + k * 90.0, gain=0.085, pan=0.55)

    # S8: 35.10s timeline rewind shuffle
    rewind_shuffle(35.10, gain=0.13)

    # S9: 41.20s terminal keystroke burst (+ subtle 40.05s transition whoosh)
    whoosh(40.05, dur=0.30, freq=1100.0, gain=0.14, pan=0.5)
    for k in range(10):
        soft_key(41.20 + k * 0.14, freq=1620.0 + (k % 3) * 160.0, gain=0.065, pan=0.52)

    # S10: 46.50s MCP bridge connect ping (+ subtle 45.05s transition whoosh)
    whoosh(45.05, dur=0.30, freq=1100.0, gain=0.14, pan=0.5)
    chime(46.50, [783.99, 1174.66], dur=0.48, gain=0.11, pan=0.5)

    # S11: 50.10s credits counter tick
    for k in range(5):
        ui_pop(50.10 + k * 0.08, freq=740.0 + k * 80.0, gain=0.08, pan=0.48)

    # S12: 58.80s warm resolve chord (+ subtle 55.05s transition whoosh)
    whoosh(55.05, dur=0.32, freq=1050.0, gain=0.14, pan=0.5)
    chime(58.80, [523.25, 659.25, 783.99, 1046.50], dur=1.10, gain=0.14, pan=0.5)

    return sfx


# ==============================================================================
# 3. Kokoro-82M Flagship Voice (af_heart @ 0.98x) + Broadcast EQ + Loudnorm
# ==============================================================================
def main():
    print("Loading Kokoro-82M (af_heart @ 0.98x)...")
    kokoro = Kokoro(MODEL_PATH, VOICES_PATH)

    bed = build_music_bed()
    sfx = build_sfx_layer()
    vo_bus = np.zeros((N_SAMPLES, 2), dtype=np.float32)
    bed_duck = np.ones(N_SAMPLES, dtype=np.float32)
    sfx_duck = np.ones(N_SAMPLES, dtype=np.float32)

    for i, (t_start, line) in enumerate(VO_SCHEDULE):
        wav_path = CACHE_DIR / f"heart_{i:02d}.wav"
        if not wav_path.exists():
            samples, k_sr = kokoro.create(line, voice="af_heart", speed=0.98, lang="en-us")
            sf.write(str(wav_path), samples, k_sr)

        samples, k_sr = sf.read(str(wav_path), dtype="float32")
        if samples.ndim > 1:
            samples = samples.mean(axis=1)
        vo_pcm = resample_linear(samples, k_sr, SR)

        # Ensure zero overlap with adjacent VO line; never exceed atempo 1.06
        next_start = VO_SCHEDULE[i + 1][0] if i + 1 < len(VO_SCHEDULE) else (DURATION - 0.15)
        max_dur_s = max(1.0, next_start - t_start - 0.12)
        max_len = int(max_dur_s * SR)
        if len(vo_pcm) > max_len:
            ratio = min(1.06, len(vo_pcm) / max_len + 0.005)
            fit_wav = CACHE_DIR / f"heart_{i:02d}_fit.wav"
            subprocess.run(
                ["ffmpeg", "-y", "-i", str(wav_path), "-filter:a", f"atempo={ratio:.3f}", "-ar", str(SR), str(fit_wav)],
                capture_output=True,
                check=True,
            )
            vo_pcm, _ = sf.read(str(fit_wav), dtype="float32")
            if vo_pcm.ndim > 1:
                vo_pcm = vo_pcm.mean(axis=1)

        # Studio condenser mic EQ: 85Hz sub-rumble cut + gentle 3.2kHz presence boost
        vo_pcm = hp2(vo_pcm, 85.0, q=0.7071)
        vo_pcm = vo_pcm + 0.20 * bp2(vo_pcm, 3200.0, q=1.1)

        # Tiny 10ms edge fade only to prevent clicks (never chop internal breaths)
        fade_n = min(480, len(vo_pcm) // 10)
        if fade_n > 0:
            vo_pcm[:fade_n] *= np.linspace(0.0, 1.0, fade_n, dtype=np.float32)
            vo_pcm[-fade_n:] *= np.linspace(1.0, 0.0, fade_n, dtype=np.float32)

        dur_s = len(vo_pcm) / SR
        t_end = t_start + dur_s
        gap_s = next_start - t_end
        print(f"  VO {i+1:02d}: {t_start:5.2f}s -> {t_end:5.2f}s ({dur_s:.2f}s, gap={gap_s:+.2f}s)")
        add_stereo(vo_bus, vo_pcm * 1.65, t_start, 1.0, 1.0)

        idx0 = int(max(0.0, t_start - 0.12) * SR)
        idx1 = min(N_SAMPLES, int((t_end + 0.14) * SR))
        bed_duck[idx0:idx1] = 0.26
        sfx_duck[idx0:idx1] = 0.45

    win = np.hanning(int(SR * 0.09))
    win /= win.sum()
    bed_duck = np.convolve(bed_duck, win, mode="same").astype(np.float32)
    sfx_duck = np.convolve(sfx_duck, win, mode="same").astype(np.float32)

    mix = bed * bed_duck[:, None] + sfx * sfx_duck[:, None] + vo_bus

    # Clean peak headroom protection without tanh distortion
    peak = float(np.max(np.abs(mix)))
    if peak > 0.96:
        mix = mix * (0.96 / peak)

    pcm16 = (np.clip(mix, -1.0, 1.0) * 32767.0).astype(np.int16)
    with wave.open(OUT_WAV, "w") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm16.tobytes())

    subprocess.run(
        [
            "ffmpeg", "-y", "-i", OUT_WAV,
            "-af", "loudnorm=I=-14:TP=-1.5:LRA=11",
            "-t", "60.0",
            "-ar", str(SR),
            "-ac", "2",
            "-c:a", "aac", "-b:a", "192k",
            str(OUT_M4A),
        ],
        capture_output=True,
        check=True,
    )
    print(f"Mastered Audio Ready: {OUT_M4A}")


if __name__ == "__main__":
    main()
