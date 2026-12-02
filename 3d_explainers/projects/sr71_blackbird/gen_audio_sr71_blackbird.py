#!/usr/bin/env python3
"""Kokoro-82M audio scaffold for 3D explainer sr71_blackbird. Run with ~/.tts-venv/bin/python."""
import subprocess
from pathlib import Path
import numpy as np
import soundfile as sf
from kokoro_onnx import Kokoro

OUT_DIR = Path(__file__).resolve().parent
MODEL_DIR = Path("/home/alvee/.local/share/kokoro_models")
VOICES = str(MODEL_DIR / "voices-v1.0.bin")
MODEL = str(MODEL_DIR / "kokoro-v1.0.onnx")
OUT_WAV = "/tmp/sr71_blackbird_3d_vo.wav"
OUT_M4A = OUT_DIR / "sr71_blackbird_full_audio.m4a"

VOICE = "am_michael"  # Authoritative male engineering voice (alt: af_heart, am_fenrir, bm_george)
SPEED = 0.98
SR = 48000
DURATION = 60.0

LINES = [
    (0.35, "3D automotive explainer hook line."),
    (5.25, "Mechanical breakdown line two."),
    (10.25, "Engineering payoff line three."),
]

kokoro = Kokoro(MODEL, VOICES)
buf = np.zeros(int(SR * DURATION), dtype=np.float32)

for start_s, text in LINES:
    samples, ksr = kokoro.create(text, voice=VOICE, speed=SPEED, lang="en-us")
    tmp_in = "/tmp/sr71_blackbird_3d_seg.wav"
    tmp_48 = "/tmp/sr71_blackbird_3d_seg48.wav"
    sf.write(tmp_in, samples, ksr)
    subprocess.run(["ffmpeg", "-y", "-i", tmp_in, "-ar", str(SR), "-ac", "1", tmp_48],
                   stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, check=True)
    y, _ = sf.read(tmp_48, dtype="float32")
    idx = int(start_s * SR)
    end = min(len(buf), idx + len(y))
    if end > idx:
        buf[idx:end] += y[:end - idx]

sf.write(OUT_WAV, buf, SR)
subprocess.run([
    "ffmpeg", "-y", "-i", OUT_WAV,
    "-af", "loudnorm=I=-14:TP=-1.0:LRA=9",
    "-c:a", "aac", "-b:a", "192k", str(OUT_M4A)
], check=True)
print(f"Audio ready: {OUT_M4A}")
