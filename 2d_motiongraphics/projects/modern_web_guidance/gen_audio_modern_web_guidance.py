#!/usr/bin/env python3
"""
Kokoro-82M (af_heart) + Pure NumPy Causal FFT DSP
128 BPM Warm Cinematic Electronic Score + Intense Frame-Synced SFX
for modern-web-guidance (30.0s, 1080x1920).
"""
import json
import subprocess
from pathlib import Path
import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

SR = 48000
PROJ_DIR = Path("/home/alvee/Desktop/video_studio/2d_motiongraphics/projects/modern_web_guidance")
SCORE_JS = PROJ_DIR / "modern_web_guidance_score.js"
OUT_WAV = "/tmp/modern_web_guidance_premaster.wav"
OUT_M4A = PROJ_DIR / "modern_web_guidance_audio.m4a"
CACHE_DIR = Path("/tmp/modern_web_guidance_vo")
CACHE_DIR.mkdir(exist_ok=True)
MODEL_PATH = "/home/alvee/.local/share/kokoro_models/kokoro-v1.0.onnx"
VOICES_PATH = "/home/alvee/.local/share/kokoro_models/voices-v1.0.bin"

# Load single-source-of-truth SCORE from JS
_score_json = subprocess.check_output(
    ["node", "-e", f"const s = require('{SCORE_JS}'); console.log(JSON.stringify(s));"],
    text=True,
)
SCORE_DATA = json.loads(_score_json)
BPM = float(SCORE_DATA["BPM"])
BEAT_SEC = float(SCORE_DATA["BEAT_SEC"])
SIXTEENTH_SEC = BEAT_SEC / 4.0
DURATION = float(SCORE_DATA["DURATION"])
N_SAMPLES = int(round(SR * DURATION))
SCENES = SCORE_DATA["SCENES"]
SCORE_EVENTS = SCORE_DATA["SCORE"]

VO_LINES = [
    "AI still ships bloated legacy code.",
    "Old weights emit heavy polyfills.",
    "Modern Web Guidance fixes that.",
    "Two hundred seventy-seven features indexed.",
    "Eval pruning cuts token bloat.",
    "Native Popover replaces heavy scripts.",
    "Subgrid and OKLCH run fast.",
    "Scheduler yield keeps UI instant.",
    "Legacy scan audits codebases against Baseline.",
    "Zero bloat. Modern web ready.",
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


def resample_linear(x: np.ndarray, src_sr: int, dst_sr: int) -> np.ndarray:
    if src_sr == dst_sr:
        return x.astype(np.float32)
    n_out = int(round(len(x) * dst_sr / src_sr))
    t_in = np.linspace(0.0, 1.0, len(x), endpoint=False)
    t_out = np.linspace(0.0, 1.0, n_out, endpoint=False)
    return np.interp(t_out, t_in, x).astype(np.float32)


# ==============================================================================
# 1. 128 BPM Warm Cinematic Electronic Music Bed (D Dorian)
# ==============================================================================
def build_music_bed() -> np.ndarray:
    rng = np.random.default_rng(2026)
    buf = np.zeros((N_SAMPLES, 2), dtype=np.float32)

    # Kick & Snare templates
    k_n = int(0.24 * SR)
    k_t = np.arange(k_n) / SR
    k_freq = 44.0 + 135.0 * np.exp(-k_t / 0.022)
    kick = (np.sin(2 * np.pi * np.cumsum(k_freq / SR)) * np.exp(-k_t / 0.095) * 0.65).astype(np.float32)

    s_n = int(0.18 * SR)
    s_t = np.arange(s_n) / SR
    snare_body = np.sin(2 * np.pi * 195.0 * s_t) * np.exp(-s_t / 0.045)
    snare_noise = hp2(rng.standard_normal(s_n).astype(np.float32), 1400.0) * np.exp(-s_t / 0.065)
    snare = (0.35 * snare_body + 0.45 * snare_noise).astype(np.float32)

    h_n = int(0.055 * SR)
    h_t = np.arange(h_n) / SR
    hat = hp2(rng.standard_normal(h_n).astype(np.float32), 6800.0) * np.exp(-h_t / 0.014) * 0.20

    total_beats = int(round(DURATION / BEAT_SEC))
    for b in range(total_beats):
        t_b = b * BEAT_SEC
        bar_idx = b // 4
        beat_in_bar = b % 4
        # 5 evolving sections across 16 bars:
        # Bars 0-2: Intro tension (sparse kick + hats)
        # Bars 3-5: Breakdown (pad + pulse)
        # Bars 6-11: Driving main
        # Bars 12-13: Climax
        # Bars 14-15: Resolved outro
        if bar_idx < 3:
            if beat_in_bar in (0, 2):
                add_stereo(buf, kick, t_b, 0.55)
        elif bar_idx < 6:
            add_stereo(buf, kick, t_b, 0.65)
            if beat_in_bar == 2:
                add_stereo(buf, snare, t_b, 0.45)
        elif bar_idx < 14:
            add_stereo(buf, kick, t_b, 0.80)
            if beat_in_bar in (1, 3):
                add_stereo(buf, snare, t_b, 0.55)
        else:
            if beat_in_bar == 0:
                add_stereo(buf, kick, t_b, 0.45)

        if 2 <= bar_idx < 14:
            for s16 in range(4):
                gain = 0.28 if s16 == 2 else 0.14
                add_stereo(buf, hat, t_b + s16 * SIXTEENTH_SEC, gain, gain * 0.9)

    # Warm analog bass + Dorian pad progression (Dm9 -> Bbmaj7 -> C6 -> Am7)
    chords = [
        (38, [50, 57, 60, 64]),  # Dm9
        (34, [46, 53, 57, 62]),  # Bbmaj7
        (36, [48, 55, 60, 64]),  # C6
        (33, [45, 52, 57, 60]),  # Am7
    ]
    for bar_idx in range(16):
        root_m, pad_notes = chords[(bar_idx // 2) % len(chords)]
        t0 = bar_idx * 4 * BEAT_SEC
        # Pulsing 8th-note bass
        if bar_idx < 14:
            for e8 in range(8):
                t_note = t0 + e8 * (BEAT_SEC * 0.5)
                n_len = int(BEAT_SEC * 0.44 * SR)
                nt = np.arange(n_len) / SR
                f0 = midi_to_hz(root_m)
                ph = (np.arange(n_len) * (f0 / SR)) % 1.0
                bass = (0.6 * np.sin(2 * np.pi * f0 * nt) + 0.4 * (2 * ph - 1)) * np.exp(-nt / 0.14)
                bass = lp2(bass.astype(np.float32), 420.0) * 0.28
                add_stereo(buf, bass, t_note, 1.0)

        # Warm cinematic pad
        p_len = int(4 * BEAT_SEC * SR)
        pt = np.arange(p_len) / SR
        pad = np.zeros(p_len, dtype=np.float32)
        for nm in pad_notes:
            f = midi_to_hz(nm)
            pad += 0.12 * np.sin(2 * np.pi * f * pt) + 0.05 * np.sin(2 * np.pi * (f * 1.003) * pt)
        env = np.minimum(1.0, pt / 0.15) * np.minimum(1.0, (4 * BEAT_SEC - pt) / 0.25)
        pad = lp2(pad * env, 1800.0)
        gain_p = 0.35 if bar_idx < 14 else 0.28 * max(0.0, 1.0 - (bar_idx - 14) * 0.35)
        add_stereo(buf, pad, t0, gain_p, gain_p * 0.92)

    # Fade out cleanly in last 1.0s
    fade_n = int(1.0 * SR)
    buf[-fade_n:, :] *= np.linspace(1.0, 0.0, fade_n, dtype=np.float32)[:, None]
    return buf


# ==============================================================================
# 2. Intense Frame-Locked SFX Suite (Synced to SCORE_EVENTS)
# ==============================================================================
def build_sfx_layer() -> np.ndarray:
    rng = np.random.default_rng(777)
    buf = np.zeros((N_SAMPLES, 2), dtype=np.float32)

    for ev in SCORE_EVENTS:
        t_ev = float(ev["t"])
        kind = ev.get("sfx", "ui_tick")

        if kind == "sub_impact":
            n = int(0.55 * SR)
            tt = np.arange(n) / SR
            f = 38.0 + 110.0 * np.exp(-tt / 0.035)
            sub = np.sin(2 * np.pi * np.cumsum(f / SR)) * np.exp(-tt / 0.18) * 0.72
            click = hp2(rng.standard_normal(n).astype(np.float32), 1800.0) * np.exp(-tt / 0.012) * 0.35
            add_stereo(buf, (sub + click).astype(np.float32), t_ev, 0.95)

        elif kind in ("whoosh_split", "whoosh_deep", "whoosh_snap"):
            dur = 0.36 if kind != "whoosh_snap" else 0.24
            n = int(dur * SR)
            tt = np.arange(n) / SR
            noise = rng.standard_normal(n).astype(np.float32)
            env = np.sin(np.pi * tt / dur) ** 1.4
            w_l = bp2(noise, 720.0 if kind == "whoosh_deep" else 1350.0, q=1.8) * env * 0.65
            w_r = bp2(noise, 860.0 if kind == "whoosh_deep" else 1550.0, q=1.8) * env * 0.65
            add_stereo(buf, np.stack([w_l, w_r], axis=1), max(0.0, t_ev - dur * 0.45), 0.9)

        elif kind in ("mech_clunk", "glitch_clunk"):
            n = int(0.16 * SR)
            tt = np.arange(n) / SR
            fm = np.sin(2 * np.pi * 240.0 * tt + 2.5 * np.sin(2 * np.pi * 95.0 * tt)) * np.exp(-tt / 0.038)
            burst = bp2(rng.standard_normal(n).astype(np.float32), 2400.0, q=2.2) * np.exp(-tt / 0.022)
            sig = (0.45 * fm + 0.45 * burst).astype(np.float32)
            add_stereo(buf, sig, t_ev, 0.85, 0.78)

        elif kind in ("cutaway_tick", "ui_tick"):
            n = int(0.07 * SR)
            tt = np.arange(n) / SR
            tick = np.sin(2 * np.pi * 1950.0 * tt) * np.exp(-tt / 0.014) * 0.38
            add_stereo(buf, tick.astype(np.float32), t_ev, 0.8, 0.85)

        elif kind == "riser_short":
            dur = 0.90
            n = int(dur * SR)
            tt = np.arange(n) / SR
            f_sw = 220.0 * (2.0 ** (tt / dur * 2.2))
            tone = np.sin(2 * np.pi * np.cumsum(f_sw / SR)) * (tt / dur) ** 1.8 * 0.32
            ns = hp2(rng.standard_normal(n).astype(np.float32), 1600.0) * (tt / dur) ** 2.0 * 0.38
            add_stereo(buf, (tone + ns).astype(np.float32), t_ev, 0.85)

        elif kind == "ui_chime":
            n = int(0.45 * SR)
            tt = np.arange(n) / SR
            c1 = np.sin(2 * np.pi * 880.0 * tt) * np.exp(-tt / 0.14)
            c2 = np.sin(2 * np.pi * 1318.5 * tt) * np.exp(-tt / 0.18)
            ch = ((c1 + 0.7 * c2) * 0.25).astype(np.float32)
            add_stereo(buf, ch, t_ev, 0.85, 0.9)

    return buf


# ==============================================================================
# 3. Kokoro-82M Voiceover Synthesis & Zero-Overlap Placement
# ==============================================================================
def build_vo_track() -> tuple[np.ndarray, np.ndarray]:
    kokoro = Kokoro(MODEL_PATH, VOICES_PATH)
    vo_buf = np.zeros(N_SAMPLES, dtype=np.float32)
    duck_mask = np.zeros(N_SAMPLES, dtype=np.float32)

    for i, (sc, text) in enumerate(zip(SCENES, VO_LINES)):
        cache_wav = CACHE_DIR / f"vo_{i+1:02d}.wav"
        samples, sr_out = kokoro.create(text, voice="af_heart", speed=0.97, lang="en-us")
        samples = resample_linear(samples, sr_out, SR)
        # Trim leading/trailing silence
        nz = np.where(np.abs(samples) > 0.008)[0]
        if len(nz) > 0:
            samples = samples[max(0, nz[0] - 800):min(len(samples), nz[-1] + 1200)]
        sf.write(cache_wav, samples, SR)

        start_s = float(sc["start"]) + 0.12
        next_start = float(SCENES[i + 1]["start"]) + 0.12 if i + 1 < len(SCENES) else (DURATION - 1.15)
        max_dur = max(0.5, next_start - start_s - 0.25)
        dur_s = len(samples) / SR

        if dur_s > max_dur:
            raise RuntimeError(
                f"VO overlap in Scene {i+1}: line='{text}' dur={dur_s:.2f}s > max_dur={max_dur:.2f}s"
            )

        idx = int(round(start_s * SR))
        end = min(N_SAMPLES, idx + len(samples))
        vo_buf[idx:end] += samples[:end - idx]
        duck_mask[max(0, idx - 2400):min(N_SAMPLES, end + 4800)] = 1.0
        print(f"[VO {i+1:02d}] start={start_s:.2f}s dur={dur_s:.2f}s (max {max_dur:.2f}s) | {text}")

    # Smooth ducking envelope
    duck_smooth = lp2(duck_mask, 8.0)
    duck_gain = np.clip(1.0 - 0.52 * duck_smooth, 0.42, 1.0).astype(np.float32)
    return vo_buf, duck_gain


def main():
    vo_mono, duck_gain = build_vo_track()
    music = build_music_bed()
    sfx = build_sfx_layer()

    # Duck music under VO, keep SFX punchy
    mix = music * duck_gain[:, None] * 0.48 + sfx * 0.62
    mix[:, 0] += vo_mono * 0.92
    mix[:, 1] += vo_mono * 0.92

    peak = float(np.max(np.abs(mix)))
    if peak > 0.95:
        mix *= (0.95 / peak)

    sf.write(OUT_WAV, mix, SR, subtype="PCM_24")
    subprocess.run([
        "ffmpeg", "-y", "-i", OUT_WAV,
        "-af", "loudnorm=I=-14:TP=-1.5:LRA=11",
        "-c:a", "aac", "-b:a", "192k",
        str(OUT_M4A),
    ], check=True)
    print(f"Mastered audio written to {OUT_M4A}")


if __name__ == "__main__":
    main()
