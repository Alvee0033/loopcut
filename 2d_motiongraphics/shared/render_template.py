#!/usr/bin/env python3
"""
Shared Playwright + RTX 3050 h264_nvenc renderer for 2D Motion Graphics (1080x1920).
Usage: python3 render_template.py <project_dir> <html_filename> <audio_filename> <output_mp4> [duration_s] [fps]
"""
import functools, http.server, multiprocessing as mp, os, shutil, socketserver, subprocess, sys, threading, time


CHROME_ARGS = [
    "--use-gl=angle", "--use-angle=gl", "--enable-webgl",
    "--ignore-gpu-blocklist", "--enable-gpu-rasterization",
    "--disable-dev-shm-usage", "--no-sandbox",
]


class _QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def _start_server(directory):
    handler = functools.partial(_QuietHandler, directory=directory)
    srv = socketserver.TCPServer(("127.0.0.1", 0), handler)
    port = srv.server_address[1]
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, port


def _worker(wid, port, html_file, frame_dir, fps, frames):
    from playwright.sync_api import sync_playwright
    url = f"http://127.0.0.1:{port}/{html_file}?render=1&t=0"
    with sync_playwright() as p:
        browser = p.chromium.launch(
            headless=True,
            executable_path="/usr/bin/google-chrome",
            args=CHROME_ARGS,
        )
        ctx = browser.new_context(viewport={"width": 1080, "height": 1920}, device_scale_factor=1)
        page = ctx.new_page()
        page.goto(url, wait_until="networkidle", timeout=30000)
        page.wait_for_function("() => typeof window.setRenderTime === 'function'", timeout=15000)
        for idx, fi in enumerate(frames):
            t = fi / float(fps)
            page.evaluate(
                "(tv) => new Promise(r => { window.setRenderTime(tv); requestAnimationFrame(() => requestAnimationFrame(r)); })",
                t,
            )
            page.screenshot(path=os.path.join(frame_dir, f"frame_{fi:05d}.png"), type="png")
            if (idx + 1) % 60 == 0 or idx + 1 == len(frames):
                print(f"[2D W{wid}] {idx + 1}/{len(frames)}", flush=True)
        browser.close()


def render(project_dir: str, html_file: str, audio_file: str, output_mp4: str, duration: float = 60.0, fps: int = 30, workers: int = 3):
    audio_path = os.path.join(project_dir, audio_file)
    if not os.path.exists(audio_path):
        raise FileNotFoundError(f"Missing audio file: {audio_path}")

    slug = os.path.splitext(os.path.basename(output_mp4))[0]
    frame_dir = f"/tmp/{slug}_frames"
    if os.path.exists(frame_dir):
        shutil.rmtree(frame_dir)
    os.makedirs(frame_dir, exist_ok=True)
    os.makedirs(os.path.dirname(os.path.abspath(output_mp4)), exist_ok=True)

    total = int(fps * duration)
    t0 = time.time()
    srv, port = _start_server(project_dir)
    print(f"[2D Render] {html_file} @ http://127.0.0.1:{port} ({total} frames, {workers} workers)", flush=True)

    all_f = list(range(total))
    chunks = [all_f[i::workers] for i in range(workers)]
    ctx_ = mp.get_context("spawn")
    procs = []
    for wid, chunk in enumerate(chunks):
        p = ctx_.Process(target=_worker, args=(wid, port, html_file, frame_dir, fps, chunk))
        p.start()
        procs.append(p)
    for p in procs:
        p.join()
        if p.exitcode != 0:
            srv.shutdown()
            raise RuntimeError(f"Worker exit {p.exitcode}")
    srv.shutdown()

    print(f"Frames captured in {time.time() - t0:.1f}s — encoding h264_nvenc...", flush=True)
    subprocess.run([
        "ffmpeg", "-y",
        "-framerate", str(fps),
        "-i", os.path.join(frame_dir, "frame_%05d.png"),
        "-i", audio_path,
        "-c:v", "h264_nvenc", "-preset", "p4", "-cq", "18",
        "-pix_fmt", "yuv420p",
        "-c:a", "copy",
        "-shortest", "-t", f"{duration:.3f}",
        "-movflags", "+faststart",
        output_mp4,
    ], check=True)
    print(f"✅ Rendered: {output_mp4} ({time.time() - t0:.1f}s total)", flush=True)


if __name__ == "__main__":
    if len(sys.argv) < 5:
        print("Usage: render_template.py <project_dir> <html_file> <audio_file> <output_mp4> [duration_s] [fps]")
        sys.exit(1)
    render(
        sys.argv[1], sys.argv[2], sys.argv[3], sys.argv[4],
        float(sys.argv[5]) if len(sys.argv) > 5 else 60.0,
        int(sys.argv[6]) if len(sys.argv) > 6 else 30,
    )
