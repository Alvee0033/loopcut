#!/usr/bin/env python3
"""
Automated Playwright Visual + Motion + Over-Zoom + DOM + WebGL + Audio QA Probe
for 1080x1920 2D Motion Graphics & 3D Explainers.

Captures settled scene midpoints AND transition timestamps, verifies live frame-to-frame
animation delta, checks hero/DOM safe-margin over-zoom bounds, detects emojis,
collects JS/WebGL/HTTP errors, and runs ffprobe + volumedetect on audio.

Usage:
  python3 qa_probe.py <project_dir> <html_file> <audio_file> [duration_s] [num_frames]
"""
import functools, hashlib, http.server, json, os, re, shutil, socketserver, subprocess, sys, threading

CHROME_ARGS = [
    "--use-gl=angle", "--use-angle=gl", "--enable-webgl",
    "--ignore-gpu-blocklist", "--enable-gpu-rasterization",
    "--disable-dev-shm-usage", "--no-sandbox",
]

EMOJI_RE = re.compile(
    "["
    "\U0001F300-\U0001F9FF"
    "\U0001FA00-\U0001FAFF"
    "\u2600-\u26FF"
    "\u2700-\u27BF"
    "]+"
)


class _QuietHandler(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def _start_server(directory):
    handler = functools.partial(_QuietHandler, directory=directory)
    srv = socketserver.TCPServer(("127.0.0.1", 0), handler)
    port = srv.server_address[1]
    threading.Thread(target=srv.serve_forever, daemon=True).start()
    return srv, port


def probe_audio(audio_path: str, expected_dur: float) -> dict:
    if not os.path.exists(audio_path):
        return {"exists": False, "error": f"Audio missing: {audio_path}"}
    try:
        out = subprocess.check_output(
            ["ffprobe", "-v", "quiet", "-print_format", "json", "-show_format", "-show_streams", audio_path],
            text=True,
        )
        meta = json.loads(out)
        dur = float(meta.get("format", {}).get("duration", 0.0))
    except Exception as ex:
        return {"exists": True, "error": f"ffprobe failed: {ex}"}

    vol = subprocess.run(
        ["ffmpeg", "-i", audio_path, "-af", "volumedetect", "-f", "null", "-"],
        capture_output=True, text=True,
    )
    mean_v, max_v = None, None
    for line in vol.stderr.splitlines():
        if "mean_volume:" in line:
            mean_v = float(line.split("mean_volume:")[1].split("dB")[0].strip())
        elif "max_volume:" in line:
            max_v = float(line.split("max_volume:")[1].split("dB")[0].strip())

    warnings = []
    if abs(dur - expected_dur) > 2.0:
        warnings.append(f"Audio duration {dur:.2f}s differs from expected {expected_dur:.2f}s")
    if mean_v is not None and mean_v < -35.0:
        warnings.append(f"Audio too quiet (mean {mean_v:.1f} dB)")
    if max_v is not None and max_v > 0.1:
        warnings.append(f"Audio clipping detected (max {max_v:.1f} dB)")

    return {
        "exists": True,
        "duration_s": round(dur, 2),
        "mean_volume_db": mean_v,
        "max_volume_db": max_v,
        "warnings": warnings,
    }


def _build_sample_schedule(duration: float, num_frames: int):
    """Return sorted sample tuples: (timestamp_s, kind: 'settled'|'transition'|'opener')."""
    step = duration / max(1, num_frames)
    samples = [(0.30, "opener")]
    for i in range(num_frames):
        mid = round((i + 0.5) * step, 2)
        if 0.35 < mid < duration - 0.2:
            samples.append((mid, "settled"))
        # Sample near boundary between scenes to audit transition quality
        if i > 0 and num_frames >= 6:
            trans = round(i * step + 0.08, 2)
            if 0.5 < trans < duration - 0.3 and all(abs(trans - s[0]) > 0.35 for s in samples):
                samples.append((trans, "transition"))
    samples.sort(key=lambda x: x[0])
    return samples


def run_probe(project_dir: str, html_file: str, audio_file: str, duration: float = 60.0, num_frames: int = 12):
    from playwright.sync_api import sync_playwright

    slug = os.path.basename(os.path.abspath(project_dir))
    out_dir = f"/tmp/qa_{slug}"
    if os.path.exists(out_dir):
        shutil.rmtree(out_dir)
    os.makedirs(out_dir, exist_ok=True)

    schedule = _build_sample_schedule(duration, num_frames)
    srv, port = _start_server(project_dir)
    url = f"http://127.0.0.1:{port}/{html_file}?render=1&t=0"

    console_errors = []
    page_errors = []
    http_404s = []
    frame_reports = []
    frozen_count = 0

    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(
                headless=True,
                executable_path="/usr/bin/google-chrome",
                args=CHROME_ARGS,
            )
            ctx = browser.new_context(viewport={"width": 1080, "height": 1920}, device_scale_factor=1)
            page = ctx.new_page()
            page.on("pageerror", lambda err: page_errors.append(str(err)))
            page.on("console", lambda msg: console_errors.append(msg.text) if msg.type == "error" else None)
            page.on("response", lambda res: http_404s.append(res.url) if res.status >= 400 else None)

            page.goto(url, wait_until="networkidle", timeout=30000)
            hook_ready = True
            try:
                page.wait_for_function("() => typeof window.setRenderTime === 'function'", timeout=15000)
            except Exception as hook_ex:
                hook_ready = False
                page_errors.append(f"window.setRenderTime missing/timed out: {hook_ex}")
                err_png = os.path.join(out_dir, "hook_timeout.png")
                page.screenshot(path=err_png, type="png")
                frame_reports.append({
                    "t": 0.0, "kind": "error", "png": err_png,
                    "png_kb": round(os.path.getsize(err_png) / 1024, 1),
                    "blank_suspect": True, "animated": False,
                    "emoji_hits": [], "overzoom_clips": [], "canvases": [],
                })
            page.wait_for_timeout(300)

            for t, kind in (schedule if hook_ready else []):
                page.evaluate(
                    "(tv) => new Promise(r => { window.setRenderTime(tv); requestAnimationFrame(() => requestAnimationFrame(r)); })",
                    t,
                )
                dom_stats = page.evaluate("""() => {
                    const text = document.body.innerText || '';
                    const clips = [];
                    const cardsOrSvgs = document.querySelectorAll('h1,h2,h3,p,span,div,svg');
                    cardsOrSvgs.forEach(el => {
                        const isLeafText = el.tagName !== 'SVG' && el.children.length === 0 && el.innerText && el.innerText.trim().length > 0;
                        const isHeroSvg = el.tagName === 'svg' || el.tagName === 'SVG';
                        if (!isLeafText && !isHeroSvg) return;
                        const r = el.getBoundingClientRect();
                        if (r.width < 12 || r.height < 12) return;
                        const inX = r.right > 0 && r.left < 1080;
                        const inY = r.bottom > 0 && r.top < 1920;
                        if (!inX || !inY) return;
                        const cs = getComputedStyle(el);
                        if (cs.opacity === '0' || cs.visibility === 'hidden') return;
                        // Skip large background decorative SVGs/world containers >= 1060px wide unless text
                        if (isHeroSvg && r.width >= 1060 && r.height >= 1600) return;
                        if ((r.left < 20 && r.right > 0) || (r.right > 1060 && r.left < 1080) ||
                            (r.top < 20 && r.bottom > 0) || (r.bottom > 1900 && r.top < 1920) ||
                            r.width > 1040) {
                            clips.push({
                                tag: el.tagName,
                                label: isHeroSvg ? 'SVG' : el.innerText.slice(0, 36),
                                left: Math.round(r.left), right: Math.round(r.right),
                                top: Math.round(r.top), bottom: Math.round(r.bottom),
                                w: Math.round(r.width)
                            });
                        }
                    });
                    const canvases = Array.from(document.querySelectorAll('canvas')).map(c => {
                        const cr = c.getBoundingClientRect();
                        return { w: c.width, h: c.height, cssW: Math.round(cr.width), cssH: Math.round(cr.height) };
                    });
                    return { fullText: text, clips: clips.slice(0, 10), canvases };
                }""")

                emoji_hits = EMOJI_RE.findall(dom_stats["fullText"])
                png_name = f"frame_{t:05.2f}s_{kind[:5]}.png"
                png_path = os.path.join(out_dir, png_name)
                png_bytes = page.screenshot(path=png_path, type="png")
                png_size = len(png_bytes)

                # Motion liveness check on settled frames (t -> t + 0.18s)
                animated = True
                if kind == "settled" and t + 0.18 < duration:
                    page.evaluate(
                        "(tv) => new Promise(r => { window.setRenderTime(tv); requestAnimationFrame(() => requestAnimationFrame(r)); })",
                        round(t + 0.18, 2),
                    )
                    next_bytes = page.screenshot(type="png")
                    animated = hashlib.md5(png_bytes).hexdigest() != hashlib.md5(next_bytes).hexdigest()
                    if not animated:
                        frozen_count += 1

                empty_main_void = False
                try:
                    from PIL import Image
                    import numpy as np
                    arr = np.asarray(Image.open(png_path).convert("RGB"))
                    h_img, w_img, _ = arr.shape
                    roi = arr[int(h_img * 0.22):int(h_img * 0.55), int(w_img * 0.12):int(w_img * 0.88)]
                    if float(np.std(roi)) < 8.0:
                        empty_main_void = True
                except Exception:
                    pass

                frame_reports.append({
                    "t": t,
                    "kind": kind,
                    "png": png_path,
                    "png_kb": round(png_size / 1024, 1),
                    "blank_suspect": png_size < 18000,
                    "empty_main_void": empty_main_void,
                    "animated": animated,
                    "emoji_hits": emoji_hits[:5],
                    "overzoom_clips": dom_stats["clips"],
                    "canvases": dom_stats["canvases"],
                })
            browser.close()
    finally:
        srv.shutdown()

    audio_stats = probe_audio(os.path.join(project_dir, audio_file), duration)

    blockers = []
    if page_errors:
        blockers.append(f"{len(page_errors)} JS page errors")
    if console_errors:
        blockers.append(f"{len(console_errors)} console errors")
    if http_404s:
        blockers.append(f"{len(http_404s)} HTTP 4xx/5xx responses")
    if frozen_count > max(1, num_frames // 4):
        blockers.append(f"{frozen_count} settled keyframes appear frozen/static across +0.18s delta")

    overzoom_warnings = []
    for fr in frame_reports:
        if fr["blank_suspect"]:
            blockers.append(f"t={fr['t']}s looks blank/low-detail ({fr['png_kb']} KB)")
        if fr["emoji_hits"]:
            blockers.append(f"t={fr['t']}s contains forbidden emoji glyphs: {fr['emoji_hits']}")
        if fr["overzoom_clips"]:
            overzoom_warnings.append({"t": fr["t"], "kind": fr["kind"], "clips": fr["overzoom_clips"]})
    if not audio_stats.get("exists") or audio_stats.get("error"):
        blockers.append(f"Audio error: {audio_stats.get('error', 'missing')}")
    elif audio_stats.get("warnings"):
        blockers.extend(audio_stats["warnings"])

    report = {
        "slug": slug,
        "screenshots_dir": out_dir,
        "passed_automated_checks": len(blockers) == 0,
        "blockers": blockers,
        "frozen_settled_frames": frozen_count,
        "overzoom_or_edge_warnings": overzoom_warnings,
        "page_errors": page_errors[:10],
        "console_errors": console_errors[:10],
        "http_404s": http_404s[:10],
        "audio": audio_stats,
        "frames": frame_reports,
    }
    report_path = os.path.join(out_dir, "qa_report.json")
    with open(report_path, "w") as f:
        json.dump(report, f, indent=2)
    print(json.dumps(report, indent=2))
    return 0 if report["passed_automated_checks"] else 2


if __name__ == "__main__":
    if len(sys.argv) < 4:
        print("Usage: qa_probe.py <project_dir> <html_file> <audio_file> [duration_s] [num_frames]")
        sys.exit(1)
    code = run_probe(
        sys.argv[1], sys.argv[2], sys.argv[3],
        float(sys.argv[4]) if len(sys.argv) > 4 else 60.0,
        int(sys.argv[5]) if len(sys.argv) > 5 else 12,
    )
    sys.exit(code)
