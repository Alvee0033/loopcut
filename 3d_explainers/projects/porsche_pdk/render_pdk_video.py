#!/usr/bin/env python3
"""
GPU-Accelerated Parallel 1080x1920 30fps MP4 Renderer
- NVIDIA RTX 3050 Hardware WebGL (--use-gl=angle --use-angle=gl)
- 3 parallel Chrome workers + NVIDIA h264_nvenc hardware encoding
- Muxes with pdk_full_audio.m4a -> Porsche_PDK_992_GT3RS.mp4
"""

import concurrent.futures
import functools
import http.server
import os
import socketserver
import subprocess
import threading
import time
from playwright.sync_api import sync_playwright

ROOT_DIR = "/home/alvee/Desktop/Porsche_PDK_Explainer"
AUDIO_PATH = os.path.join(ROOT_DIR, "pdk_full_audio.m4a")
OUT_MP4 = os.path.join(ROOT_DIR, "Porsche_PDK_992_GT3RS.mp4")

WIDTH = 1080
HEIGHT = 1920
FPS = 30
DURATION = 60.0
TOTAL_FRAMES = int(FPS * DURATION)
NUM_WORKERS = 3


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        pass


def start_server():
    handler = functools.partial(QuietHandler, directory=ROOT_DIR)
    httpd = socketserver.TCPServer(("127.0.0.1", 0), handler)
    port = httpd.server_address[1]
    thread = threading.Thread(target=httpd.serve_forever, daemon=True)
    thread.start()
    return httpd, port


def render_chunk(args):
    worker_id, start_f, end_f, port = args
    chunk_mp4 = f"/tmp/pdk_gpu_chunk_{worker_id}.mp4"
    url = f"http://127.0.0.1:{port}/preview_pdk.html?render=1&t={start_f / FPS:.4f}"

    ffmpeg_cmd = [
        "ffmpeg", "-y",
        "-f", "image2pipe",
        "-vcodec", "mjpeg",
        "-r", str(FPS),
        "-i", "-",
        "-c:v", "h264_nvenc",
        "-preset", "p4",
        "-cq", "18",
        "-pix_fmt", "yuv420p",
        chunk_mp4,
    ]
    proc = subprocess.Popen(ffmpeg_cmd, stdin=subprocess.PIPE, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(
                headless=True,
                channel="chrome",
                args=[
                    "--use-gl=angle",
                    "--use-angle=gl",
                    "--enable-webgl",
                    "--ignore-gpu-blocklist",
                ],
            )
            page = browser.new_page(viewport={"width": WIDTH, "height": HEIGHT}, device_scale_factor=1)
            page.goto(url, wait_until="networkidle")
            page.wait_for_timeout(300)

            for frame_idx in range(start_f, end_f):
                t = frame_idx / FPS
                page.evaluate("t => window.setRenderTime(t)", t)
                jpg_bytes = page.screenshot(type="jpeg", quality=95)
                proc.stdin.write(jpg_bytes)
                if (frame_idx - start_f) % 150 == 0 or frame_idx == end_f - 1:
                    print(f"[GPU Worker {worker_id}] frame {frame_idx + 1}/{TOTAL_FRAMES} ({t:.2f}s)", flush=True)

            browser.close()
    finally:
        if proc.stdin:
            proc.stdin.close()
        proc.wait()

    if proc.returncode != 0:
        raise RuntimeError(f"Worker {worker_id} ffmpeg failed with {proc.returncode}")
    return chunk_mp4


def main():
    t0 = time.time()
    if not os.path.exists(AUDIO_PATH):
        raise FileNotFoundError(f"Missing audio file: {AUDIO_PATH}")

    httpd, port = start_server()
    print(f"GPU Render on RTX 3050 + h264_nvenc ({NUM_WORKERS} workers) @ port {port}...", flush=True)

    chunk_size = TOTAL_FRAMES // NUM_WORKERS
    tasks = []
    for w in range(NUM_WORKERS):
        s = w * chunk_size
        e = TOTAL_FRAMES if w == NUM_WORKERS - 1 else (w + 1) * chunk_size
        tasks.append((w, s, e, port))

    try:
        with concurrent.futures.ProcessPoolExecutor(max_workers=NUM_WORKERS) as ex:
            chunks = list(ex.map(render_chunk, tasks))
    finally:
        httpd.shutdown()

    concat_txt = "/tmp/pdk_gpu_concat.txt"
    with open(concat_txt, "w") as f:
        for c in chunks:
            f.write(f"file '{c}'\n")

    print("Concatenating chunks + muxing audio...", flush=True)
    subprocess.run([
        "ffmpeg", "-y",
        "-f", "concat", "-safe", "0", "-i", concat_txt,
        "-i", AUDIO_PATH,
        "-c:v", "copy",
        "-c:a", "copy",
        "-t", str(DURATION),
        "-movflags", "+faststart",
        OUT_MP4,
    ], check=True)

    print(f"Done in {time.time() - t0:.1f}s -> {OUT_MP4}", flush=True)


if __name__ == "__main__":
    main()
