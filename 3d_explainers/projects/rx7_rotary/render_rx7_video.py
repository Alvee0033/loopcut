import subprocess
import sys
import threading
import http.server
import socketserver
import os
from playwright.sync_api import sync_playwright

WORK_DIR = "/home/alvee/Desktop/RX7_Rotary_Explainer"
PORT = 3052
URL = f"http://127.0.0.1:{PORT}/preview_rx7_rotary.html"
AUDIO = f"{WORK_DIR}/rx7_full_audio.m4a"
OUT_MP4 = "/home/alvee/Desktop/rx7_rotary_explainer.mp4"
FPS = 30
DURATION = 60.0
TOTAL_FRAMES = int(FPS * DURATION)


def start_server():
    os.chdir(WORK_DIR)
    handler = http.server.SimpleHTTPRequestHandler
    handler.log_message = lambda *a: None
    socketserver.TCPServer.allow_reuse_address = True
    httpd = socketserver.TCPServer(("127.0.0.1", 0), handler)
    threading.Thread(target=httpd.serve_forever, daemon=True).start()
    return httpd, httpd.server_address[1]


def main():
    httpd, port = start_server()
    url = f"http://127.0.0.1:{port}/preview_rx7_rotary.html"
    ffmpeg_cmd = [
        "ffmpeg", "-y",
        "-f", "image2pipe", "-vcodec", "png", "-r", str(FPS), "-i", "-",
        "-i", AUDIO,
        "-vf", "scale=1080:1920:flags=neighbor",
        "-c:v", "libx264", "-pix_fmt", "yuv420p", "-crf", "18", "-preset", "medium",
        "-c:a", "copy",
        "-t", str(DURATION),
        OUT_MP4,
    ]
    ff = subprocess.Popen(ffmpeg_cmd, stdin=subprocess.PIPE)

    with sync_playwright() as p:
        browser = p.chromium.launch(
            executable_path="/usr/bin/google-chrome",
            headless=True,
            args=["--use-gl=angle", "--use-angle=swiftshader", "--enable-webgl", "--ignore-gpu-blocklist"],
        )
        page = browser.new_page(viewport={"width": 540, "height": 900}, device_scale_factor=2)
        page.goto(url, wait_until="networkidle")
        page.wait_for_selector("#three-mount canvas")
        page.evaluate("() => document.fonts.ready")
        page.click("#play-btn")
        frame_el = page.locator("#phone-frame")

        for i in range(TOTAL_FRAMES):
            sec = i / FPS
            page.evaluate(
                """(s) => {
                    const sc = document.getElementById('scrubber');
                    sc.value = s;
                    sc.dispatchEvent(new Event('input'));
                }""",
                sec,
            )
            page.evaluate("() => new Promise(r => requestAnimationFrame(() => requestAnimationFrame(r)))")
            png_bytes = frame_el.screenshot(type="png")
            ff.stdin.write(png_bytes)
            if i % 150 == 0:
                print(f"Rendered {i}/{TOTAL_FRAMES} frames ({sec:.1f}s)", flush=True)

        browser.close()

    ff.stdin.close()
    rc = ff.wait()
    httpd.shutdown()
    if rc != 0:
        sys.exit(rc)
    print(f"Successfully rendered {OUT_MP4}", flush=True)


if __name__ == "__main__":
    main()
