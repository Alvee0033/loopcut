#!/usr/bin/env python3
"""
Render Claude-BugHunter 2D motion graphics to MP4.
60s, 1800 frames @ 30fps, 1080×1920. Uses system Google Chrome + h264_nvenc.
"""
import functools, http.server, multiprocessing as mp, os, shutil, socketserver, subprocess, threading, time

PROJECT_DIR = "/home/alvee/Desktop/2d motiongraphics"
FRAME_DIR   = "/tmp/bughunter_frames"
AUDIO_PATH  = os.path.join(PROJECT_DIR, "bughunter_audio.m4a")
OUTPUT_MP4  = os.path.join(PROJECT_DIR, "bughunter_1080x1920.mp4")

W, H  = 1080, 1920
FPS   = 30
DUR   = 60.0
TOTAL = int(FPS * DUR)   # 1800
WORKERS = 3

CHROME_ARGS = [
    "--use-gl=angle", "--use-angle=gl", "--enable-webgl",
    "--ignore-gpu-blocklist", "--enable-gpu-rasterization",
    "--disable-dev-shm-usage", "--no-sandbox",
]

class Q(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *a): pass

def start_server(directory):
    h = functools.partial(Q, directory=directory)
    s = socketserver.TCPServer(("127.0.0.1", 0), h)
    port = s.server_address[1]
    threading.Thread(target=s.serve_forever, daemon=True).start()
    return s, port

def worker(wid, port, frames):
    from playwright.sync_api import sync_playwright
    url = f"http://127.0.0.1:{port}/preview_bughunter.html?render=1&t=0"
    with sync_playwright() as p:
        browser = p.chromium.launch(
            headless=True,
            executable_path="/usr/bin/google-chrome",
            args=CHROME_ARGS
        )
        ctx = browser.new_context(viewport={"width": W, "height": H}, device_scale_factor=1)
        page = ctx.new_page()
        page.goto(url, wait_until="networkidle", timeout=30000)
        page.wait_for_function("() => typeof window.setRenderTime === 'function'", timeout=15000)
        for idx, fi in enumerate(frames):
            t = fi / float(FPS)
            page.evaluate(
                """(tv) => new Promise(r => { window.setRenderTime(tv); requestAnimationFrame(()=>requestAnimationFrame(r)); })""",
                t
            )
            page.screenshot(path=os.path.join(FRAME_DIR, f"frame_{fi:05d}.png"), type="png")
            if (idx+1) % 60 == 0 or idx+1 == len(frames):
                print(f"[W{wid}] {idx+1}/{len(frames)}")
        browser.close()

def main():
    if not os.path.exists(AUDIO_PATH):
        raise FileNotFoundError(f"Missing: {AUDIO_PATH} — run generate_bughunter_audio.py first")
    if os.path.exists(FRAME_DIR): shutil.rmtree(FRAME_DIR)
    os.makedirs(FRAME_DIR)

    t0 = time.time()
    srv, port = start_server(PROJECT_DIR)
    print(f"Server: http://127.0.0.1:{port}")

    all_f  = list(range(TOTAL))
    chunks = [all_f[i::WORKERS] for i in range(WORKERS)]
    ctx_   = mp.get_context("spawn")
    procs  = []
    for wid, chunk in enumerate(chunks):
        p = ctx_.Process(target=worker, args=(wid, port, chunk))
        p.start(); procs.append(p)
    for p in procs:
        p.join()
        if p.exitcode != 0: raise RuntimeError(f"Worker exit {p.exitcode}")

    srv.shutdown()
    print(f"Frames done in {time.time()-t0:.1f}s — encoding h264_nvenc...")

    subprocess.run([
        "ffmpeg", "-y",
        "-framerate", str(FPS),
        "-i", os.path.join(FRAME_DIR, "frame_%05d.png"),
        "-i", AUDIO_PATH,
        "-c:v", "h264_nvenc", "-preset", "p4", "-cq", "18",
        "-pix_fmt", "yuv420p",
        "-c:a", "copy",
        "-shortest", "-t", f"{DUR:.3f}",
        OUTPUT_MP4,
    ], check=True)
    print(f"✓ Video ready: {OUTPUT_MP4}  ({time.time()-t0:.1f}s total)")

if __name__ == "__main__":
    main()
