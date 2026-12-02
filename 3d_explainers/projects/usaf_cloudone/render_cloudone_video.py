#!/usr/bin/env python3
"""
GPU-accelerated 90.0s (2700 frames @ 30fps, 1080x1920) renderer for USAF Cloud One Breach.
Uses Playwright + Chromium hardware WebGL (RTX 3050 via ANGLE/GL) + 3 parallel workers + h264_nvenc.
"""

import functools
import http.server
import multiprocessing as mp
import os
import shutil
import socketserver
import subprocess
import threading
import time

PROJECT_DIR = "/home/alvee/Desktop/USAF_CloudOne_Breach"
FRAME_DIR = "/tmp/cloudone_frames"
AUDIO_PATH = os.path.join(PROJECT_DIR, "cloudone_full_audio.m4a")
OUTPUT_MP4 = os.path.join(PROJECT_DIR, "USAF_CloudOne_Breach_90s.mp4")

WIDTH = 1080
HEIGHT = 1920
FPS = 30
DURATION = 90.0
TOTAL_FRAMES = int(FPS * DURATION)  # 2700
WORKERS = 3

CHROME_ARGS = [
    "--use-gl=angle",
    "--use-angle=gl",
    "--enable-webgl",
    "--ignore-gpu-blocklist",
    "--enable-gpu-rasterization",
    "--disable-dev-shm-usage",
    "--no-sandbox",
]


class QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, format, *args):
        pass


def start_http_server(directory: str):
    handler = functools.partial(QuietHandler, directory=directory)
    httpd = socketserver.TCPServer(("127.0.0.1", 0), handler)
    port = httpd.server_address[1]
    thread = threading.Thread(target=httpd.serve_forever, daemon=True)
    thread.start()
    return httpd, port


def render_worker(worker_id: int, port: int, frame_indices: list[int]):
    from playwright.sync_api import sync_playwright

    url = f"http://127.0.0.1:{port}/preview_cloudone.html?render=1&t=0"
    with sync_playwright() as p:
        browser = p.chromium.launch(headless=True, executable_path="/usr/bin/google-chrome", args=CHROME_ARGS)
        context = browser.new_context(viewport={"width": WIDTH, "height": HEIGHT}, device_scale_factor=1)
        page = context.new_page()
        page.goto(url, wait_until="networkidle")
        page.wait_for_function("() => typeof window.setRenderTime === 'function'")

        for idx, frame_idx in enumerate(frame_indices):
            t = frame_idx / float(FPS)
            page.evaluate(
                """(tVal) => new Promise((resolve) => {
                    window.setRenderTime(tVal);
                    requestAnimationFrame(() => requestAnimationFrame(resolve));
                })""",
                t,
            )
            out_path = os.path.join(FRAME_DIR, f"frame_{frame_idx:05d}.png")
            page.screenshot(path=out_path, type="png")

            if (idx + 1) % 90 == 0 or idx + 1 == len(frame_indices):
                print(f"[Worker {worker_id}] Rendered {idx + 1}/{len(frame_indices)} frames")

        browser.close()


def main():
    if not os.path.exists(AUDIO_PATH):
        raise FileNotFoundError(f"Missing audio file: {AUDIO_PATH}. Run generate_cloudone_audio.py first.")

    if os.path.exists(FRAME_DIR):
        shutil.rmtree(FRAME_DIR)
    os.makedirs(FRAME_DIR, exist_ok=True)

    t0 = time.time()
    httpd, port = start_http_server(PROJECT_DIR)
    print(f"Serving {PROJECT_DIR} on http://127.0.0.1:{port}")

    all_frames = list(range(TOTAL_FRAMES))
    chunks = [all_frames[i::WORKERS] for i in range(WORKERS)]

    ctx = mp.get_context("spawn")
    procs = []
    for wid, chunk in enumerate(chunks):
        p = ctx.Process(target=render_worker, args=(wid, port, chunk))
        p.start()
        procs.append(p)

    for p in procs:
        p.join()
        if p.exitcode != 0:
            httpd.shutdown()
            raise RuntimeError(f"Worker exited with code {p.exitcode}")

    httpd.shutdown()
    print(f"All {TOTAL_FRAMES} frames rendered in {time.time() - t0:.1f}s. Encoding with h264_nvenc...")

    subprocess.run(
        [
            "ffmpeg",
            "-y",
            "-framerate",
            str(FPS),
            "-i",
            os.path.join(FRAME_DIR, "frame_%05d.png"),
            "-i",
            AUDIO_PATH,
            "-c:v",
            "h264_nvenc",
            "-preset",
            "p4",
            "-cq",
            "18",
            "-pix_fmt",
            "yuv420p",
            "-c:a",
            "copy",
            "-shortest",
            "-t",
            f"{DURATION:.3f}",
            OUTPUT_MP4,
        ],
        check=True,
    )
    print(f"Final video ready: {OUTPUT_MP4} (total {time.time() - t0:.1f}s)")


if __name__ == "__main__":
    main()
