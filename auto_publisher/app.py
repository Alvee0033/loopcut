import asyncio
import os
import re
import sqlite3
import subprocess
from datetime import datetime, timezone
from pathlib import Path
from typing import Optional

import httpx
from fastapi import BackgroundTasks, FastAPI, HTTPException
from fastapi.responses import HTMLResponse
from pydantic import BaseModel

POSTIZ_API_URL = os.getenv("POSTIZ_API_URL", "http://localhost:5000/api/public/v1").rstrip("/")
POSTIZ_API_KEY = os.getenv("POSTIZ_API_KEY", "")
RENDERED_DIR = Path(os.getenv("RENDERED_DIR", "/home/alvee/Desktop/video_studio/Rendered_Videos"))
STUDIO_DIR = Path(os.getenv("STUDIO_DIR", "/home/alvee/Desktop/video_studio"))
DB_PATH = Path(os.getenv("DB_PATH", "./publisher.db"))

app = FastAPI(title="Antigravity Auto Video Studio + Postiz Publisher")


def get_db():
    DB_PATH.parent.mkdir(parents=True, exist_ok=True)
    conn = sqlite3.connect(str(DB_PATH))
    conn.row_factory = sqlite3.Row
    conn.execute(
        """CREATE TABLE IF NOT EXISTS jobs (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            video_file TEXT NOT NULL,
            caption TEXT NOT NULL,
            schedule_at TEXT,
            status TEXT NOT NULL DEFAULT 'queued',
            postiz_response TEXT,
            created_at TEXT NOT NULL
        )"""
    )
    conn.commit()
    return conn


class QueueJobReq(BaseModel):
    video_file: str
    caption: str
    schedule_at: Optional[str] = None  # ISO8601 UTC or None for immediate


class GenerateAndPostReq(BaseModel):
    topic: str
    mode: str = "3d"  # "3d" or "2d"
    caption: Optional[str] = None
    schedule_at: Optional[str] = None


def slugify(text: str) -> str:
    s = re.sub(r"[^a-z0-9]+", "_", text.lower()).strip("_")
    return s[:40] or "video_project"


def run_generate_and_post(job_id: int, topic: str, mode: str, slug: str, caption: str, schedule_at: Optional[str]):
    conn = get_db()
    try:
        conn.execute("UPDATE jobs SET status='generating' WHERE id=?", (job_id,))
        conn.commit()

        # 1. Trigger Antigravity CLI (if installed) or direct orchestrator
        skill_cmd = "/3d-explainer" if mode == "3d" else "/2d-explainer"
        if subprocess.run(["which", "agy"], capture_output=True).returncode == 0:
            cmd = ["agy", "run", f"{skill_cmd} {topic} --slug {slug}"]
        else:
            orch = STUDIO_DIR / ("3d_explainers/shared/orchestrate_3d.py" if mode == "3d" else "2d_motiongraphics/shared/orchestrate_2d.py")
            cmd = ["python3", str(orch), "--slug", slug, "--topic", topic]

        proc = subprocess.run(cmd, capture_output=True, text=True, timeout=1800)
        if proc.returncode != 0:
            raise RuntimeError(f"Generation failed: {proc.stderr[-500:]}")

        # 2. Locate rendered MP4
        vpath = RENDERED_DIR / f"{slug}_1080x1920.mp4"
        if not vpath.exists():
            matches = sorted(RENDERED_DIR.glob(f"*{slug}*.mp4"))
            if not matches:
                raise RuntimeError(f"Rendered MP4 not found for slug {slug}")
            vpath = matches[0]

        conn.execute("UPDATE jobs SET video_file=?, status='posting' WHERE id=?", (vpath.name, job_id))
        conn.commit()

        # 3. Upload & Post to Postiz
        res = asyncio.run(upload_and_post_to_postiz(vpath, caption, schedule_at))
        conn.execute("UPDATE jobs SET status='posted', postiz_response=? WHERE id=?", (str(res)[:1000], job_id))
        conn.commit()
    except Exception as exc:
        conn.execute("UPDATE jobs SET status='failed', postiz_response=? WHERE id=?", (str(exc)[:1000], job_id))
        conn.commit()
    finally:
        conn.close()


@app.post("/api/generate-and-post")
def generate_and_post(req: GenerateAndPostReq, bg: BackgroundTasks):
    slug = slugify(req.topic)
    caption = req.caption or f"{req.topic} — explained in 3D.\n\n#engineering #3danimation #explainer"
    now = datetime.now(timezone.utc).isoformat()
    conn = get_db()
    cur = conn.execute(
        "INSERT INTO jobs (video_file, caption, schedule_at, status, created_at) VALUES (?, ?, ?, 'queued', ?)",
        (f"{slug}_1080x1920.mp4", caption, req.schedule_at, now),
    )
    job_id = cur.lastrowid
    conn.commit()
    conn.close()
    bg.add_task(run_generate_and_post, job_id, req.topic, req.mode, slug, caption, req.schedule_at)
    return {"ok": True, "job_id": job_id, "slug": slug, "status": "queued"}


async def upload_and_post_to_postiz(video_path: Path, caption: str, schedule_at: Optional[str] = None):
    if not POSTIZ_API_KEY:
        raise RuntimeError("POSTIZ_API_KEY is not set in .env")
    headers = {"Authorization": POSTIZ_API_KEY}
    async with httpx.AsyncClient(timeout=180.0) as client:
        # 1. Fetch connected channels
        ch_resp = await client.get(f"{POSTIZ_API_URL}/integrations", headers=headers)
        ch_resp.raise_for_status()
        channels = ch_resp.json()
        if not channels:
            raise RuntimeError("No connected social channels found in Postiz. Connect YouTube/IG/TikTok/X in Postiz UI first.")
        channel_ids = [c["id"] for c in channels if "id" in c]

        # 2. Upload MP4
        with open(video_path, "rb") as f:
            up_resp = await client.post(
                f"{POSTIZ_API_URL}/upload",
                headers=headers,
                files={"file": (video_path.name, f, "video/mp4")},
            )
        up_resp.raise_for_status()
        media = up_resp.json()

        # 3. Create post across all connected channels
        post_time = schedule_at or datetime.now(timezone.utc).isoformat()
        payload = {
            "type": "schedule" if schedule_at else "now",
            "date": post_time,
            "shortLink": False,
            "tags": [],
            "posts": [
                {
                    "integration": {"id": cid},
                    "value": [{"content": caption, "image": [media]}],
                }
                for cid in channel_ids
            ],
        }
        p_resp = await client.post(f"{POSTIZ_API_URL}/posts", headers=headers, json=payload)
        p_resp.raise_for_status()
        return p_resp.json()


@app.get("/api/videos")
def list_videos():
    if not RENDERED_DIR.exists():
        return {"videos": []}
    vids = sorted([p.name for p in RENDERED_DIR.glob("*.mp4")])
    return {"videos": vids}


@app.get("/api/jobs")
def list_jobs():
    conn = get_db()
    rows = [dict(r) for r in conn.execute("SELECT * FROM jobs ORDER BY id DESC LIMIT 50").fetchall()]
    conn.close()
    return {"jobs": rows}


@app.post("/api/queue")
async def queue_job(req: QueueJobReq):
    vpath = RENDERED_DIR / req.video_file
    if not vpath.exists():
        raise HTTPException(status_code=404, detail=f"Video not found: {req.video_file}")
    now = datetime.now(timezone.utc).isoformat()
    conn = get_db()
    cur = conn.execute(
        "INSERT INTO jobs (video_file, caption, schedule_at, status, created_at) VALUES (?, ?, ?, ?, ?)",
        (req.video_file, req.caption, req.schedule_at, "posting" if not req.schedule_at else "scheduled", now),
    )
    job_id = cur.lastrowid
    conn.commit()
    try:
        res = await upload_and_post_to_postiz(vpath, req.caption, req.schedule_at)
        conn.execute("UPDATE jobs SET status='posted', postiz_response=? WHERE id=?", (str(res)[:1000], job_id))
        conn.commit()
        return {"ok": True, "job_id": job_id, "postiz": res}
    except Exception as exc:
        conn.execute("UPDATE jobs SET status='failed', postiz_response=? WHERE id=?", (str(exc)[:1000], job_id))
        conn.commit()
        raise HTTPException(status_code=500, detail=str(exc))
    finally:
        conn.close()


@app.get("/", response_class=HTMLResponse)
def dashboard():
    return """<!doctype html><html><head><meta charset="utf-8"><title>Video Studio Auto-Publisher</title>
<style>body{font-family:Inter,sans-serif;background:#0e1015;color:#f1f5f9;max-width:860px;margin:40px auto;padding:0 20px}
h1{color:#f5b727}select,textarea,input,button{width:100%;padding:10px;margin:8px 0;background:#181b22;color:#fff;border:1px solid #2e3442;border-radius:6px}
button{background:#f5b727;color:#080a0e;font-weight:800;cursor:pointer;border:none}table{width:100%;border-collapse:collapse;margin-top:24px}
td,th{border:1px solid #2e3442;padding:8px;text-align:left;font-size:14px}</style></head><body>
<h1>Antigravity Video Studio → Postiz Auto-Publisher</h1>
<h3>1. Auto-Generate (Antigravity CLI) &amp; Auto-Post</h3>
<input id="topic" placeholder="Topic (e.g. How a Jet Engine Works)"/>
<select id="mode"><option value="3d">3D Explainer (/3d-explainer)</option><option value="2d">2D Motion Graphics (/2d-explainer)</option></select>
<button onclick="genAndPost()">Generate Video + Auto-Post to All Socials</button>
<hr style="border-color:#2e3442;margin:20px 0"/>
<h3>2. Post Existing Rendered Video</h3>
<label>Rendered Video</label><select id="vid"></select>
<label>Caption & Hashtags</label><textarea id="cap" rows="4" placeholder="Enter caption + #hashtags..."></textarea>
<label>Schedule (optional ISO UTC, leave blank to post NOW)</label><input id="sch" placeholder="2026-12-01T14:00:00Z"/>
<button onclick="send()">Publish / Schedule to All Connected Socials</button>
<div id="msg"></div>
<table><thead><tr><th>ID</th><th>Video</th><th>Status</th><th>Detail</th></tr></thead><tbody id="jobs"></tbody></table>
<script>
async function load(){
  const v=await (await fetch('/api/videos')).json();
  document.getElementById('vid').innerHTML=v.videos.map(x=>`<option>${x}</option>`).join('');
  const j=await (await fetch('/api/jobs')).json();
  document.getElementById('jobs').innerHTML=j.jobs.map(x=>`<tr><td>${x.id}</td><td>${x.video_file}</td><td>${x.status}</td><td>${x.postiz_response||''}</td></tr>`).join('');
}
async function send(){
  const body={video_file:vid.value,caption:cap.value,schedule_at:sch.value||null};
  const r=await fetch('/api/queue',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  msg.textContent=await r.text(); load();
}
async function genAndPost(){
  const body={topic:topic.value,mode:mode.value,caption:cap.value||null,schedule_at:sch.value||null};
  const r=await fetch('/api/generate-and-post',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(body)});
  msg.textContent=await r.text(); load();
}
load();
</script></body></html>"""
