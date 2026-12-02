#!/usr/bin/env python3
"""
Shared Playwright + RTX 3050 WebGL + h264_nvenc renderer for 3D Explainers (1080x1920).
Usage: python3 render_template.py <project_dir> <html_filename> <audio_filename> <output_mp4> [duration_s] [fps]
"""
import concurrent.futures, functools, http.server, os, socketserver, subprocess, sys, threading, time


CHROME_ARGS = [
    "--use-gl=angle", "--use-angle=gl", "--enable-webgl",
    "--ignore-gpu-blocklist",
]


class _QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def _start_server(directory):
    handler = functools.partial(_QuietHandler, directory=directory)
    httpd = socketserver.TCPServer(("127.0.0.1", 0), handler)
    port = httpd.server_address[1]
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd, port


def _render_chunk(args):
    worker_id, start_f, end_f, total_f, fps, port, html_file, slug = args
    chunk_mp4 = f"/tmp/{slug}_3d_chunk_{worker_id}.mp4"
    url = f"http://127.0.0.1:{port}/{html_file}?render=1&t={start_f / fps:.4f}"

    ffmpeg_cmd = [
        "ffmpeg", "-y",
        "-f", "image2pipe",
        "-vcodec", "mjpeg",
        "-r", str(fps),
        "-i", "-",
        "-c:v", "h264_nvenc",
        "-preset", "p4",
        "-cq", "18",
        "-pix_fmt", "yuv420p",
        chunk_mp4,
    ]
    proc = subprocess.Popen(ffmpeg_cmd, stdin=subprocess.PIPE, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)

    try:
        from playwright.sync_api import sync_playwright
        with sync_playwright() as p:
            browser = p.chromium.launch(
                headless=True,
                executable_path="/usr/bin/google-chrome",
                args=CHROME_ARGS,
            )
            page = browser.new_page(viewport={"width": 1080, "height": 1920}, device_scale_factor=1)
            page.goto(url, wait_until="networkidle", timeout=30000)
            page.wait_for_function("() => typeof window.setRenderTime === 'function'", timeout=15000)
            page.wait_for_timeout(250)

            for frame_idx in range(start_f, end_f):
                t = frame_idx / float(fps)
                page.evaluate(
                    "(tv) => new Promise(r => { window.setRenderTime(tv); requestAnimationFrame(() => requestAnimationFrame(r)); })",
                    t,
                )
                jpg_bytes = page.screenshot(type="jpeg", quality=95)
                proc.stdin.write(jpg_bytes)
                if (frame_idx - start_f) % 150 == 0 or frame_idx == end_f - 1:
                    print(f"[3D W{worker_id}] frame {frame_idx + 1}/{total_f} ({t:.2f}s)", flush=True)

            browser.close()
    finally:
        if proc.stdin:
            proc.stdin.close()
        proc.wait()

    if proc.returncode != 0:
        raise RuntimeError(f"Worker {worker_id} ffmpeg failed with {proc.returncode}")
    return chunk_mp4


def render(project_dir: str, html_file: str, audio_file: str, output_mp4: str, duration: float = 60.0, fps: int = 30, workers: int = 3):
    audio_path = os.path.join(project_dir, audio_file)
    if not os.path.exists(audio_path):
        raise FileNotFoundError(f"Missing audio file: {audio_path}")

    os.makedirs(os.path.dirname(os.path.abspath(output_mp4)), exist_ok=True)
    slug = os.path.splitext(os.path.basename(output_mp4))[0]
    total = int(fps * duration)
    t0 = time.time()

    httpd, port = _start_server(project_dir)
    print(f"[3D Render] {html_file} @ http://127.0.0.1:{port} ({total} frames, {workers} workers)", flush=True)

    chunk_size = total // workers
    tasks = []
    for w in range(workers):
        s = w * chunk_size
        e = total if w == workers - 1 else (w + 1) * chunk_size
        tasks.append((w, s, e, total, fps, port, html_file, slug))

    try:
        with concurrent.futures.ProcessPoolExecutor(max_workers=workers) as ex:
            chunks = list(ex.map(_render_chunk, tasks))
    finally:
        httpd.shutdown()

    concat_txt = f"/tmp/{slug}_3d_concat.txt"
    with open(concat_txt, "w") as f:
        for c in chunks:
            f.write(f"file '{c}'\n")

    subprocess.run([
        "ffmpeg", "-y",
        "-f", "concat", "-safe", "0", "-i", concat_txt,
        "-i", audio_path,
        "-c:v", "copy",
        "-c:a", "copy",
        "-t", f"{duration:.3f}",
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
