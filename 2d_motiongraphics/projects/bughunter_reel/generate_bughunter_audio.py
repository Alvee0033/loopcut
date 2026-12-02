#!/usr/bin/env python3
"""
ElevenLabs-tier Kokoro-82M (af_heart) + Pure NumPy Causal FFT DSP
130 BPM Synthwave Music Bed + Frame-Synced Tactile SFX + Loudnorm Mastering
for Claude-BugHunter (60.0s, 1080x1920).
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
BPM = 130.0
BEAT_SEC = 60.0 / BPM
SIXTEENTH_SEC = BEAT_SEC / 4.0

OUT_DIR = Path("/home/alvee/Desktop/2d motiongraphics")
OUT_WAV = "/tmp/bughunter_premaster.wav"
OUT_M4A = OUT_DIR / "bughunter_audio.m4a"
CACHE_DIR = Path("/tmp/bughunter_vo_heart_v4")
CACHE_DIR.mkdir(exist_ok=True)
MODEL_PATH = "/tmp/kokoro_models/kokoro-v1.0.onnx"
VOICES_PATH = "/tmp/kokoro_models/voices-v1.0.bin"

VO_LINES = [
    "You vibe-coded an entire app in ten minutes. It works... until someone hacks it.",
    "AI ships fast. Yet IDOR, leaked keys, and broken auth slip straight into prod.",
    "Meet Claude-BugHunter. It turns Claude Code into an autonomous security hunter.",
    "It just hit nearly thirty thousand GitHub stars, and researchers love it.",
    "Eighty-five skills. Fifteen commands. Six hundred eighty-one HackerOne patterns.",
    "Phase one: Recon. Automated OSINT and subdomain mapping, before any payload.",
    "Phase two: Hunt. Smart probes catch IDOR, SSRF, XSS, and OAuth.",
    "Phase three: Ship. Seven-question gating, CVSS scores, and clean reports.",
    "Deterministic scope dot py guardrails keep every check inside your target.",
    "Two commands inside Claude Code. Zero config. Instant red-team power.",
    "Go from blind vibe-coding, to verified security, before you ever deploy.",
    "Star elementalsouls slash Claude-BugHunter on GitHub. Follow for more.",
]


# ==============================================================================
# Pure NumPy Causal FFT DSP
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
# 1. 130 BPM CloudOne-Style Synthwave Music Bed
# ==============================================================================
def build_music_bed() -> np.ndarray:
    rng = np.random.default_rng(130)
    bed = np.zeros((N_SAMPLES, 2), dtype=np.float32)

    chords = [
        (33, [57, 60, 64, 67]),  # Am
        (29, [53, 57, 60, 64]),  # F
        (36, [55, 60, 64, 67]),  # C
        (31, [55, 59, 62, 67]),  # G
    ]

    t_all = np.arange(N_SAMPLES, dtype=np.float64) / SR
    beat_idx_all = t_all / BEAT_SEC
    bar_idx_all = (beat_idx_all // 4).astype(int)
    chord_idx_all = (bar_idx_all // 2) % 4
    bass_hz = np.array([midi_to_hz(chords[c][0]) for c in chord_idx_all], dtype=np.float64)

    reese_1 = poly_saw(bass_hz * 0.996, N_SAMPLES, 0.0)
    reese_2 = poly_saw(bass_hz * 1.004, N_SAMPLES, 0.37)
    reese_sub = np.sin(2.0 * np.pi * np.cumsum(bass_hz / SR)).astype(np.float32)
    reese_filt = lp2(0.38 * reese_1 + 0.38 * reese_2 + 0.62 * reese_sub, 190.0, q=1.05)

    beat_phase = beat_idx_all % 1.0
    sidechain = (1.0 - 0.66 * np.exp(-beat_phase * 7.5)).astype(np.float32)
    reese_ducked = reese_filt * sidechain
    bed[:, 0] += reese_ducked * 0.38
    bed[:, 1] += reese_ducked * 0.38

    arp_bus = np.zeros((N_SAMPLES, 2), dtype=np.float32)
    total_16ths = int(DURATION / SIXTEENTH_SEC)
    note_len = int(SIXTEENTH_SEC * 0.90 * SR)
    env_arp = np.exp(-np.linspace(0, 5.2, note_len, dtype=np.float32))
    env_arp[: min(56, note_len)] *= np.linspace(0, 1, min(56, note_len), dtype=np.float32)

    arp_pattern = [0, 1, 2, 3, 2, 1, 3, 2]
    for step in range(total_16ths):
        t_step = step * SIXTEENTH_SEC
        bar = int(t_step / (4.0 * BEAT_SEC))
        c_idx = (bar // 2) % 4
        notes = chords[c_idx][1]
        hz = midi_to_hz(notes[arp_pattern[step % len(arp_pattern)]])
        s1 = poly_saw(hz * 0.998, note_len, 0.0)
        s2 = poly_saw(hz * 1.002, note_len, 0.25)
        tone = (0.48 * s1 + 0.48 * s2) * env_arp
        pan = 0.5 + 0.24 * np.sin(step * 0.7)
        add_stereo(arp_bus, tone, t_step, gain_l=(1.0 - pan) * 0.34, gain_r=pan * 0.34)

    arp_bus = stereo_filter(arp_bus, lp2, 2100.0, q=0.85)
    arp_bus = stereo_filter(arp_bus, hp2, 240.0, q=0.7)
    bed += arp_bus

    k_len = int(0.24 * SR)
    tk = np.arange(k_len, dtype=np.float64) / SR
    kf = 45.0 + 132.0 * np.exp(-tk * 38.0)
    kick = np.sin(2.0 * np.pi * np.cumsum(kf / SR)).astype(np.float32) * np.exp(-tk * 14.0).astype(np.float32)
    kick = lp2(kick + 0.16 * np.tanh(kick * 2.8), 175.0, q=0.8)

    sn_len = int(0.20 * SR)
    tsn = np.arange(sn_len, dtype=np.float64) / SR
    sn_body = np.sin(2.0 * np.pi * 178.0 * tsn * np.exp(-tsn * 4.0)).astype(np.float32) * np.exp(-tsn * 18.0).astype(np.float32)
    sn_noise = hp2(lp2(rng.normal(0, 1, sn_len).astype(np.float32), 6200.0), 950.0)
    gate_env = np.where(tsn < 0.12, 1.0, np.exp(-(tsn - 0.12) * 55.0)).astype(np.float32)
    snare = 0.45 * sn_body + 0.50 * sn_noise * gate_env

    hh_len = int(0.05 * SR)
    thh = np.arange(hh_len, dtype=np.float64) / SR
    hh = hp2(rng.normal(0, 1, hh_len).astype(np.float32), 7800.0) * np.exp(-thh * 68.0).astype(np.float32)

    total_beats = int(DURATION / BEAT_SEC)
    for b in range(total_beats):
        tb = b * BEAT_SEC
        add_stereo(bed, kick, tb, 0.48, 0.48)
        if b % 2 == 1:
            add_stereo(bed, snare, tb, 0.28, 0.28)
        for sub in range(4):
            gain_hh = 0.10 if sub == 2 else 0.045
            add_stereo(bed, hh, tb + sub * SIXTEENTH_SEC, gain_hh, gain_hh)

    return bed


# ==============================================================================
# 2. Frame-Synced Movement SFX (Tactile, Clean, Spectral-Carved)
# ==============================================================================
def build_sfx_layer() -> np.ndarray:
    rng = np.random.default_rng(2026)
    sfx = np.zeros((N_SAMPLES, 2), dtype=np.float32)

    def whoosh(t_s: float, dur: float = 0.36, gain: float = 0.20, pan: float = 0.5):
        n = int(dur * SR)
        tt = np.linspace(0.0, 1.0, n, dtype=np.float32)
        air = bp2(rng.normal(0, 1, n).astype(np.float32), 1150.0, q=1.1) * (np.maximum(0.0, np.sin(np.pi * tt)) ** 1.5)
        add_stereo(sfx, air, t_s, gain * (1.1 - pan), gain * (0.1 + pan))

    def sub_boom(t_s: float, gain: float = 0.36):
        n = int(0.65 * SR)
        tb = np.arange(n, dtype=np.float64) / SR
        boom = np.sin(2.0 * np.pi * np.cumsum((105.0 * np.exp(-tb * 5.0) + 38.0) / SR)).astype(np.float32)
        boom *= np.exp(-tb * 4.8).astype(np.float32)
        add_stereo(sfx, boom, t_s, gain, gain)

    def soft_key(t_s: float, freq: float = 1650.0, gain: float = 0.075, pan: float = 0.55):
        n = int(0.022 * SR)
        tt = np.arange(n, dtype=np.float64) / SR
        sig = (0.5 * hp2(rng.normal(0, 1, n).astype(np.float32), 1800.0) + 0.5 * np.sin(2.0 * np.pi * freq * tt).astype(np.float32))
        sig *= np.exp(-tt * 190.0).astype(np.float32)
        add_stereo(sfx, sig, t_s, gain * (1.2 - pan), gain * (0.2 + pan))

    def ui_pop(t_s: float, freq: float = 760.0, gain: float = 0.14, pan: float = 0.5):
        n = int(0.11 * SR)
        tt = np.arange(n, dtype=np.float64) / SR
        f_sw = freq * np.exp(-tt * 12.0) + freq * 0.45
        sig = np.sin(2.0 * np.pi * np.cumsum(f_sw / SR)).astype(np.float32) * np.exp(-tt * 26.0).astype(np.float32)
        add_stereo(sfx, sig, t_s, gain * (1.2 - pan), gain * (0.2 + pan))

    def sonar_ping(t_s: float, freq: float = 1280.0, gain: float = 0.13):
        n = int(0.45 * SR)
        tt = np.arange(n, dtype=np.float64) / SR
        sig = np.sin(2.0 * np.pi * freq * tt).astype(np.float32) * np.exp(-tt * 7.2).astype(np.float32)
        add_stereo(sfx, sig, t_s, gain, gain * 0.85)

    def shield_deflect(t_s: float, gain: float = 0.16):
        n = int(0.20 * SR)
        tt = np.arange(n, dtype=np.float64) / SR
        f_sw = 520.0 - 260.0 * (tt / 0.20)
        sig = lp2(np.sin(2.0 * np.pi * np.cumsum(f_sw / SR)).astype(np.float32), 1200.0) * np.exp(-tt * 14.0).astype(np.float32)
        add_stereo(sfx, sig, t_s, gain, gain * 0.7)

    # 1. Camera pan whooshes & major act booms
    for s_idx in range(12):
        whoosh(s_idx * 5.0, dur=0.34, gain=0.22, pan=0.5)
    for act_t in [10.0, 25.0, 45.0, 53.0]:
        sub_boom(act_t, gain=0.36)

    # 2. Station 1 (0–5s): MacBook lid open + Developer typing cadence
    ui_pop(0.15, freq=420.0, gain=0.12, pan=0.6)
    for k in range(16):
        soft_key(0.65 + k * 0.22, freq=1500.0 + (k % 4) * 140.0, gain=0.065, pan=0.62)

    # 3. Station 2 (5–10s): Breach alert + 4 vuln card pops
    ui_pop(5.15, freq=340.0, gain=0.16, pan=0.5)
    for k, (pt, pf, pp) in enumerate([(5.8, 520, 0.3), (6.3, 490, 0.7), (6.8, 460, 0.3), (7.3, 430, 0.7)]):
        ui_pop(pt, freq=pf, gain=0.12, pan=pp)

    # 4. Station 3 (10–20s): Claude-BugHunter reveal + 29,840+ star counter ticks
    ui_pop(10.25, freq=880.0, gain=0.16, pan=0.5)
    for k in range(8):
        ui_pop(15.4 + k * 0.22, freq=600.0 + k * 65.0, gain=0.10, pan=0.55)

    # 5. Station 4 (20–25s): 4 Bento Arsenal card pops
    for k in range(4):
        ui_pop(20.5 + k * 0.45, freq=580.0 + k * 70.0, gain=0.12, pan=0.35 if k % 2 == 0 else 0.65)

    # 6. Station 5 (25–35s): Recon radar pings + Hunt probe pops
    sonar_ping(25.6, freq=1260.0, gain=0.12)
    sonar_ping(27.4, freq=1320.0, gain=0.11)
    sonar_ping(29.2, freq=1260.0, gain=0.12)
    for k in range(4):
        ui_pop(30.6 + k * 0.55, freq=700.0 + k * 90.0, gain=0.11, pan=0.6)

    # 7. Station 6 (35–45s): 7-Gate checklist ticks + scope.py shield deflections
    for k in range(4):
        ui_pop(35.8 + k * 0.55, freq=820.0 + k * 60.0, gain=0.10, pan=0.35)
    for t_def in [40.8, 42.1, 43.4]:
        shield_deflect(t_def, gain=0.15)

    # 8. Station 7 (45–53s): Install terminal keystrokes + install complete chime
    for k in range(12):
        soft_key(45.5 + k * 0.16, freq=1680.0 + (k % 3) * 180.0, gain=0.07, pan=0.5)
    ui_pop(48.5, freq=980.0, gain=0.15, pan=0.5)

    # 9. Station 8 (53–60s): CTA chime
    ui_pop(53.4, freq=880.0, gain=0.15, pan=0.5)
    ui_pop(53.6, freq=1320.0, gain=0.14, pan=0.5)

    return sfx


# ==============================================================================
# 3. Kokoro-82M Flagship Voice (af_heart @ 0.98x) + Broadcast Vocal EQ + Loudnorm
# ==============================================================================
def main():
    print("Loading Kokoro-82M (af_heart @ 0.98x — ElevenLabs-tier human voice)...")
    kokoro = Kokoro(MODEL_PATH, VOICES_PATH)

    bed = build_music_bed()
    sfx = build_sfx_layer()
    vo_bus = np.zeros((N_SAMPLES, 2), dtype=np.float32)
    duck = np.ones(N_SAMPLES, dtype=np.float32)

    for i, line in enumerate(VO_LINES):
        wav_path = CACHE_DIR / f"heart_{i:02d}.wav"
        if not wav_path.exists():
            samples, k_sr = kokoro.create(line, voice="af_heart", speed=0.98, lang="en-us")
            sf.write(str(wav_path), samples, k_sr)
        samples, k_sr = sf.read(str(wav_path), dtype="float32")
        if samples.ndim > 1:
            samples = samples.mean(axis=1)
        vo_pcm = resample_linear(samples, k_sr, SR)

        # Gentle fit if > 4.45s
        max_len = int(4.45 * SR)
        if len(vo_pcm) > max_len:
            ratio = min(1.12, len(vo_pcm) / max_len + 0.01)
            fit_wav = CACHE_DIR / f"heart_{i:02d}_fit.wav"
            subprocess.run(
                ["ffmpeg", "-y", "-i", str(wav_path), "-filter:a", f"atempo={ratio:.3f}", "-ar", str(SR), str(fit_wav)],
                capture_output=True,
                check=True,
            )
            vo_pcm, _ = sf.read(str(fit_wav), dtype="float32")

        # Studio condenser mic EQ: clean sub-rumble cut (85Hz) + subtle 3.2kHz presence boost
        vo_pcm = hp2(vo_pcm, 85.0, q=0.7071)
        vo_pcm = vo_pcm + 0.22 * bp2(vo_pcm, 3200.0, q=1.1)

        fade_n = min(576, len(vo_pcm) // 6)
        if fade_n > 0:
            vo_pcm[:fade_n] *= np.linspace(0, 1, fade_n, dtype=np.float32)
            vo_pcm[-fade_n:] *= np.linspace(1, 0, fade_n, dtype=np.float32)

        t_start = i * 5.0 + 0.35
        dur_s = len(vo_pcm) / SR
        print(f"  VO {i+1:02d}: {dur_s:.2f}s @ {t_start:.2f}s")
        add_stereo(vo_bus, vo_pcm * 1.65, t_start, 1.0, 1.0)

        idx0 = int(max(0.0, t_start - 0.12) * SR)
        idx1 = min(N_SAMPLES, int((t_start + dur_s + 0.15) * SR))
        duck[idx0:idx1] = 0.28

    win = np.hanning(int(SR * 0.09))
    win /= win.sum()
    duck = np.convolve(duck, win, mode="same").astype(np.float32)

    mix = bed * duck[:, None] + sfx + vo_bus
    mix = np.tanh(mix * 0.85) / np.tanh(0.85)

    pcm16 = (np.clip(mix, -1.0, 1.0) * 32767.0).astype(np.int16)
    with wave.open(OUT_WAV, "w") as wf:
        wf.setnchannels(2)
        wf.setsampwidth(2)
        wf.setframerate(SR)
        wf.writeframes(pcm16.tobytes())

    subprocess.run(
        [
            "ffmpeg", "-y", "-i", OUT_WAV,
            "-af", "loudnorm=I=-14:TP=-1.0:LRA=8",
            "-c:a", "aac", "-b:a", "192k",
            str(OUT_M4A),
        ],
        capture_output=True,
        check=True,
    )
    print(f"Mastered Audio Ready: {OUT_M4A}")


if __name__ == "__main__":
    main()
