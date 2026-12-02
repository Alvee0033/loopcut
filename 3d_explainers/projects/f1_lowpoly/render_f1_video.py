import subprocess
import sys
from playwright.sync_api import sync_playwright

URL = "http://127.0.0.1:3048/preview_f1_lowpoly.html"
AUDIO = "/home/alvee/Desktop/2d motiongraphics/f1_full_audio.m4a"
OUT_MP4 = "/home/alvee/Desktop/2d motiongraphics/f1_explainer_final.mp4"
FPS = 30
DURATION = 41.5
TOTAL_FRAMES = int(FPS * DURATION)  # 1245 frames

def main():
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
        page.goto(URL, wait_until="networkidle")
        page.wait_for_selector("#three-mount canvas")
        page.evaluate("() => document.fonts.ready")
        page.click("#play-btn")  # pause auto-advance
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
    if rc != 0:
        sys.exit(rc)
    print(f"Successfully rendered {OUT_MP4}", flush=True)

if __name__ == "__main__":
    main()
