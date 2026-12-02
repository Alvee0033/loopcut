#!/usr/bin/env python3
"""Local GPU Render Worker for Antigravity Video Studio.

Polls the VPS Studio API for queued video render jobs, sends periodic worker
heartbeats, executes the Antigravity CLI (`/3d-explainer` or `/2d-explainer`)
inside VIDEO_STUDIO_DIR, parses real-time stage/frame/QA progress updates,
supports remote cancellation, locates the newly rendered MP4 in
Rendered_Videos/, and uploads it back to the VPS.
"""

from __future__ import annotations

import json
import logging
import os
import re
import shutil
import signal
import socket
import subprocess
import sys
import threading
import time
from collections import deque
from datetime import datetime, timezone
from pathlib import Path
from typing import Any, Optional

import requests

SCRIPT_DIR = Path(__file__).resolve().parent


def load_dotenv_file(env_path: Path) -> None:
    """Load key=value pairs from a .env file without overriding existing env vars."""
    if not env_path.is_file():
        return
    for raw_line in env_path.read_text(encoding="utf-8", errors="replace").splitlines():
        line = raw_line.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, val = line.split("=", 1)
        key = key.strip()
        val = val.strip()
        if len(val) >= 2 and val[0] == val[-1] and val[0] in ('"', "'"):
            val = val[1:-1]
        if key:
            os.environ.setdefault(key, val)


load_dotenv_file(Path(os.getenv("ENV_FILE", str(SCRIPT_DIR / ".env"))))

STUDIO_API_URL = os.getenv("STUDIO_API_URL", "http://169.40.116.97:5000/api/studio").rstrip("/")
WORKER_TOKEN = os.getenv("WORKER_TOKEN", "").strip()
VIDEO_STUDIO_DIR = Path(os.getenv("VIDEO_STUDIO_DIR", "/home/alvee/Desktop/video_studio")).resolve()
POLL_INTERVAL = max(1.0, float(os.getenv("POLL_INTERVAL", "5")))
RENDER_TIMEOUT = max(60, int(os.getenv("RENDER_TIMEOUT", "3600")))
UPLOAD_TIMEOUT = max(30, int(os.getenv("UPLOAD_TIMEOUT", "600")))
HEARTBEAT_INTERVAL = max(1.0, float(os.getenv("HEARTBEAT_INTERVAL", "5")))
PROGRESS_INTERVAL = max(1.0, float(os.getenv("PROGRESS_INTERVAL", "2")))
WORKER_ID = os.getenv("WORKER_ID", socket.gethostname())
AGY_MODEL = os.getenv("AGY_MODEL", "Gemini 4 Hydrogen (Medium)")
AGY_EFFORT = os.getenv("AGY_EFFORT", "medium").strip() or "medium"
WORKER_GPU = os.getenv("WORKER_GPU", "RTX 3050")
LOG_LEVEL = os.getenv("LOG_LEVEL", "INFO").upper()

logging.basicConfig(
    level=getattr(logging, LOG_LEVEL, logging.INFO),
    format="%(asctime)s [%(levelname)s] %(message)s",
    datefmt="%Y-%m-%d %H:%M:%S",
)
log = logging.getLogger("video-worker")

shutdown_event = threading.Event()

FRAME_PROGRESS_RE = re.compile(r"\bframe\s+(\d+)\s*/\s*(\d+)\b", re.IGNORECASE)
QA_ROUND_RE = re.compile(r"\b(?:qa\s*round|round)\s*[:#-]?\s*(\d+)\b", re.IGNORECASE)


class JobCancelledError(Exception):
    """Raised when the Studio API signals that the active job was cancelled."""


PAUSED_REASON_QUOTA = (
    "Antigravity CLI credits/quota exhausted. Switch account in agy CLI and click Resume in LoopCut."
)
PAUSED_AGENT_DETAIL = "Paused (credits/quota). Switch agy account & click Resume."

QUOTA_AUTH_ERROR_RE = re.compile(
    r"(?:"
    r"quota|credit|rate[\s_-]?limit|resource_exhausted|insufficient|billing|"
    r"unauthorized|login\s+required|authentication|exceeded\s+your\s+current\s+quota|"
    r"(?<!/)(?<!frame\s)\b(?:429|402)\b(?!\s*/\s*\d)"
    r")",
    re.IGNORECASE,
)

PROJECT_DIR_MENTION_RE = re.compile(
    r"(?:^|[\s\"'`(=])(?:[^\s\"'`<>|]*/)?(3d_explainers|2d_motiongraphics)/projects/([A-Za-z0-9._-]+)",
    re.IGNORECASE,
)


class JobPausedError(Exception):
    """Raised when agy hits quota/credit/auth exhaustion and the job should pause for resume."""

    def __init__(
        self,
        message: str,
        *,
        paused_reason: str = PAUSED_REASON_QUOTA,
        resume_project_dir: Optional[str] = None,
        resume_stage: Optional[str] = None,
        progress: int = 0,
    ) -> None:
        super().__init__(message)
        self.paused_reason = paused_reason
        self.resume_project_dir = resume_project_dir
        self.resume_stage = resume_stage
        self.progress = max(0, min(100, int(progress)))


def is_quota_or_auth_error(output_text: str) -> bool:
    """Return True when CLI output indicates quota, credit, billing, rate-limit, or auth exhaustion."""
    if not output_text:
        return False
    return bool(QUOTA_AUTH_ERROR_RE.search(output_text))


def find_active_project_dir(
    output_text: str = "",
    since_ts: Optional[float] = None,
    fallback_dir: Optional[str] = None,
) -> Optional[str]:
    """Locate the active project directory from agy output or recently modified project folders."""
    if output_text:
        matches = PROJECT_DIR_MENTION_RE.findall(output_text)
        for studio_folder, slug_name in reversed(matches):
            norm_studio = "3d_explainers" if studio_folder.lower() == "3d_explainers" else "2d_motiongraphics"
            candidate = VIDEO_STUDIO_DIR / norm_studio / "projects" / slug_name
            if candidate.is_dir():
                return str(candidate.resolve())

    newest_mtime = -1.0
    newest_dir: Optional[Path] = None
    for studio_folder in ("3d_explainers", "2d_motiongraphics"):
        projects_root = VIDEO_STUDIO_DIR / studio_folder / "projects"
        if not projects_root.is_dir():
            continue
        try:
            entries = list(projects_root.iterdir())
        except OSError:
            continue
        for entry in entries:
            if not entry.is_dir():
                continue
            try:
                latest_mtime = entry.stat().st_mtime
                for child in entry.iterdir():
                    if child.name == "node_modules":
                        continue
                    try:
                        child_mtime = child.stat().st_mtime
                        if child_mtime > latest_mtime:
                            latest_mtime = child_mtime
                    except OSError:
                        pass
            except OSError:
                continue
            if since_ts is not None and latest_mtime < (since_ts - 2.0):
                continue
            if latest_mtime > newest_mtime:
                newest_mtime = latest_mtime
                newest_dir = entry

    if newest_dir is not None:
        return str(newest_dir.resolve())
    if fallback_dir and str(fallback_dir).strip():
        return str(fallback_dir).strip()
    return None


class WorkerState:
    """Thread-safe container for worker heartbeat and agent stage state."""

    def __init__(self) -> None:
        self._lock = threading.Lock()
        self._status = "idle"
        self._current_job_id: Optional[str | int] = None
        self._active_agent: Optional[str] = None
        self._agent_stage = "idle"
        self._agent_detail = "Waiting for jobs..."
        self._progress = 0
        self._active_model = AGY_MODEL
        self._effort = AGY_EFFORT

    def set(
        self,
        status: Optional[str] = None,
        current_job_id: Optional[str | int] = None,
        active_agent: Optional[str] = None,
        agent_stage: Optional[str] = None,
        agent_detail: Optional[str] = None,
        progress: Optional[int] = None,
        active_model: Optional[str] = None,
        effort: Optional[str] = None,
        clear_job: bool = False,
    ) -> None:
        with self._lock:
            if status is not None:
                self._status = status
            if active_model:
                self._active_model = active_model
            if effort:
                self._effort = effort
            if clear_job:
                self._current_job_id = None
                self._active_agent = None
                self._agent_stage = "idle"
                self._agent_detail = "Waiting for jobs..."
                self._progress = 0
            else:
                if current_job_id is not None:
                    self._current_job_id = current_job_id
                if active_agent is not None:
                    self._active_agent = active_agent
                if agent_stage is not None:
                    self._agent_stage = agent_stage
                if agent_detail is not None:
                    self._agent_detail = agent_detail[:500]
                if progress is not None:
                    self._progress = max(0, min(100, int(progress)))

    def snapshot(self) -> dict[str, Any]:
        with self._lock:
            return {
                "status": self._status,
                "currentJobId": self._current_job_id,
                "activeAgent": self._active_agent,
                "agentStage": self._agent_stage,
                "agentDetail": self._agent_detail,
                "progress": self._progress,
                "activeModel": self._active_model,
                "effort": self._effort,
            }


worker_state = WorkerState()


def _apply_cli_settings(data: Any) -> None:
    """Extract activeModel and effort from a settings/heartbeat/job payload."""
    if not isinstance(data, dict):
        return
    src = data.get("settings") or data.get("data") or data
    if not isinstance(src, dict):
        src = data
    model = src.get("activeModel") or src.get("model")
    effort = src.get("effort") or src.get("activeEffort")
    updates: dict[str, Any] = {}
    if isinstance(model, str) and model.strip():
        updates["active_model"] = model.strip()
    if isinstance(effort, str) and effort.strip():
        updates["effort"] = effort.strip()
    if updates:
        worker_state.set(**updates)


def fetch_cli_settings(session: requests.Session) -> tuple[str, str]:
    """Fetch activeModel and effort from GET /cli/settings, falling back to defaults."""
    url = f"{STUDIO_API_URL}/cli/settings"
    try:
        resp = session.get(url, headers=build_headers(), timeout=8)
        resp.raise_for_status()
        if resp.content and resp.content.strip():
            _apply_cli_settings(resp.json())
    except (requests.RequestException, ValueError) as exc:
        log.debug("Could not fetch CLI settings (%s): %s", url, exc)
    snap = worker_state.snapshot()
    return str(snap["activeModel"]), str(snap["effort"])


def _handle_signal(signum: int, _frame: Any) -> None:
    log.info("Received signal %s; shutting down gracefully...", signum)
    shutdown_event.set()


def build_headers() -> dict[str, str]:
    headers: dict[str, str] = {}
    if WORKER_TOKEN:
        headers["x-worker-token"] = WORKER_TOKEN
    return headers


def post_heartbeat(session: requests.Session) -> None:
    """Send worker heartbeat to POST /worker/heartbeat and sync any settings."""
    url = f"{STUDIO_API_URL}/worker/heartbeat"
    state = worker_state.snapshot()
    payload = {
        "workerId": WORKER_ID,
        "model": state["activeModel"],
        "activeModel": state["activeModel"],
        "effort": state["effort"],
        "gpu": WORKER_GPU,
        "status": state["status"],
        "currentJobId": state["currentJobId"],
        "activeAgent": state["activeAgent"],
        "agentStage": state["agentStage"],
        "agentDetail": state["agentDetail"],
        "progress": state["progress"],
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }
    try:
        resp = session.post(url, headers=build_headers(), json=payload, timeout=10)
        resp.raise_for_status()
        if resp.content and resp.content.strip():
            try:
                _apply_cli_settings(resp.json())
            except ValueError:
                pass
    except requests.RequestException as exc:
        log.debug("Heartbeat failed (%s): %s", url, exc)


def heartbeat_loop() -> None:
    """Background thread sending worker heartbeats every HEARTBEAT_INTERVAL seconds."""
    hb_session = requests.Session()
    try:
        while not shutdown_event.is_set():
            post_heartbeat(hb_session)
            shutdown_event.wait(HEARTBEAT_INTERVAL)
    finally:
        hb_session.close()


def resolve_agy_binary() -> str:
    """Find the `agy` CLI executable."""
    configured = os.getenv("AGY_BIN", "").strip()
    if configured:
        return configured
    found = shutil.which("agy")
    if found:
        return found
    local_bin = Path.home() / ".local" / "bin" / "agy"
    if local_bin.is_file():
        return str(local_bin)
    raise FileNotFoundError("Could not find `agy` CLI in PATH or ~/.local/bin/agy")


def resolve_skill(job: dict[str, Any]) -> str:
    """Map job mode/skill fields to `/3d-explainer` or `/2d-explainer`."""
    raw = str(job.get("skill") or job.get("mode") or job.get("type") or "3d").strip().lower()
    if raw in {"/2d-explainer", "2d-explainer", "2d", "2d_explainer"}:
        return "/2d-explainer"
    if raw in {"/3d-explainer", "3d-explainer", "3d", "3d_explainer"}:
        return "/3d-explainer"
    if raw.startswith("/"):
        return raw
    raise ValueError(f"Unsupported job skill/mode: {raw!r}")


def post_progress(
    session: requests.Session,
    job_id: str | int,
    status: str,
    message: str = "",
    progress: Optional[int] = None,
    step: Optional[str] = None,
    active_agent: Optional[str] = None,
    agent_stage: Optional[str] = None,
    agent_detail: Optional[str] = None,
    active_model: Optional[str] = None,
    qa_round: Optional[int] = None,
    render_frame: Optional[int] = None,
    render_total_frames: Optional[int] = None,
    log_lines: Optional[list[str]] = None,
    extra: Optional[dict[str, Any]] = None,
) -> Optional[dict[str, Any]]:
    """Send a status/progress update to the VPS Studio API and return JSON body if present."""
    url = f"{STUDIO_API_URL}/worker/progress/{job_id}"
    state = worker_state.snapshot()
    resolved_progress = state["progress"] if progress is None else progress
    resolved_progress = max(0, min(100, int(resolved_progress)))
    resolved_stage = agent_stage or state["agentStage"]
    resolved_detail = (agent_detail if agent_detail is not None else (message or state["agentDetail"]))[:500]
    resolved_model = active_model or state["activeModel"]

    payload: dict[str, Any] = {
        "status": status,
        "message": message[:2000],
        "worker_id": WORKER_ID,
        "workerId": WORKER_ID,
        "step": step,
        "activeAgent": active_agent if active_agent is not None else state["activeAgent"],
        "agentStage": resolved_stage,
        "agentDetail": resolved_detail,
        "activeModel": resolved_model,
        "progress": resolved_progress,
        "qaRound": qa_round,
        "renderFrame": render_frame,
        "renderTotalFrames": render_total_frames,
        "logLines": log_lines if log_lines is not None else [],
        "timestamp": datetime.now(timezone.utc).isoformat(),
    }
    if extra:
        payload.update(extra)

    try:
        resp = session.post(url, headers=build_headers(), json=payload, timeout=15)
        resp.raise_for_status()
        if resp.content and resp.content.strip():
            try:
                data = resp.json()
                return data if isinstance(data, dict) else {}
            except ValueError:
                return {}
        return {}
    except requests.RequestException as exc:
        log.warning("Failed to post progress for job %s (%s): %s", job_id, status, exc)
        return None


def poll_next_job(session: requests.Session) -> Optional[dict[str, Any]]:
    """Poll GET /worker/next for an available render job."""
    url = f"{STUDIO_API_URL}/worker/next"
    resp = session.get(url, headers=build_headers(), timeout=15)
    if resp.status_code in (204, 404):
        return None
    resp.raise_for_status()
    if not resp.content or not resp.content.strip():
        return None

    data = resp.json()
    if not data:
        return None
    if isinstance(data, dict):
        if "job" in data:
            job = data.get("job")
            return job if isinstance(job, dict) and job else None
        if "id" in data or "job_id" in data:
            return data
    return None


def snapshot_mp4s(rendered_dir: Path) -> dict[Path, tuple[int, int]]:
    """Capture existing MP4 paths mapped to (mtime_ns, size_bytes)."""
    snap: dict[Path, tuple[int, int]] = {}
    if not rendered_dir.exists():
        return snap
    for path in rendered_dir.glob("*.mp4"):
        try:
            st = path.stat()
            snap[path.resolve()] = (st.st_mtime_ns, st.st_size)
        except OSError:
            continue
    return snap


def find_rendered_mp4(
    rendered_dir: Path,
    before_snap: dict[Path, tuple[int, int]],
    slug: str = "",
    agy_output: str = "",
) -> Path:
    """Locate the newly rendered or updated MP4 inside Rendered_Videos/."""
    candidates: list[tuple[int, Path]] = []
    for path in rendered_dir.glob("*.mp4"):
        resolved = path.resolve()
        try:
            st = resolved.stat()
        except OSError:
            continue
        if st.st_size <= 0:
            continue
        prev = before_snap.get(resolved)
        if prev is None or st.st_mtime_ns > prev[0] or st.st_size != prev[1]:
            candidates.append((st.st_mtime_ns, resolved))

    if candidates:
        if slug:
            norm_slug = re.sub(r"[^a-z0-9]+", "_", slug.lower()).strip("_")
            slug_matches = [
                (mtime, p)
                for mtime, p in candidates
                if norm_slug and norm_slug in p.stem.lower()
            ]
            if slug_matches:
                slug_matches.sort(key=lambda item: item[0], reverse=True)
                return _wait_for_stable_file(slug_matches[0][1])

        candidates.sort(key=lambda item: item[0], reverse=True)
        return _wait_for_stable_file(candidates[0][1])

    # Fallback: check if agy JSON/text output explicitly referenced an MP4 in Rendered_Videos
    for match in re.findall(r"([A-Za-z0-9_.\-/]+\.mp4)", agy_output):
        candidate = (rendered_dir / Path(match).name).resolve()
        if candidate.is_file() and candidate.stat().st_size > 0:
            return _wait_for_stable_file(candidate)

    raise FileNotFoundError(f"No newly rendered MP4 found in {rendered_dir}")


def _wait_for_stable_file(path: Path, checks: int = 2, interval: float = 1.0) -> Path:
    """Ensure the rendered MP4 has finished being flushed to disk."""
    last_size = path.stat().st_size
    for _ in range(checks):
        time.sleep(interval)
        curr_size = path.stat().st_size
        if curr_size == last_size and curr_size > 0:
            return path
        last_size = curr_size
    return path


def _terminate_process_group(proc: subprocess.Popen[str]) -> None:
    """Terminate a subprocess and its process group cleanly."""
    try:
        pgid = os.getpgid(proc.pid)
        os.killpg(pgid, signal.SIGTERM)
        proc.wait(timeout=10)
    except Exception:
        try:
            pgid = os.getpgid(proc.pid)
            os.killpg(pgid, signal.SIGKILL)
        except Exception:
            proc.kill()


def _extract_text_from_content(value: Any) -> str:
    """Extract readable text from string/list/dict content blocks."""
    if isinstance(value, str):
        return value
    if isinstance(value, list):
        parts = [_extract_text_from_content(item) for item in value]
        return " ".join(p for p in parts if p)
    if isinstance(value, dict):
        for key in ("text", "content", "message", "result", "error"):
            if key in value and value[key]:
                extracted = _extract_text_from_content(value[key])
                if extracted:
                    return extracted
    return ""


def _parse_stream_line(raw_line: str) -> tuple[str, Optional[dict[str, Any]]]:
    """Parse a stream-json NDJSON line, falling back gracefully for plain text lines."""
    stripped = raw_line.strip()
    if not stripped:
        return "", None
    if stripped.startswith("{"):
        try:
            obj = json.loads(stripped)
            if isinstance(obj, dict):
                parts: list[str] = []
                for key in ("text", "delta", "content", "message", "result", "error", "status"):
                    if key in obj and obj[key]:
                        txt = _extract_text_from_content(obj[key])
                        if txt:
                            parts.append(txt)
                tool_name = obj.get("tool_name") or obj.get("tool") or obj.get("name")
                if isinstance(tool_name, str) and tool_name:
                    parts.append(f"[{tool_name}]")
                display = " ".join(p.strip() for p in parts if p.strip()).strip()
                return (display or stripped), obj
        except json.JSONDecodeError:
            pass
    return stripped, None


def _update_progress_from_line(text: str, state: dict[str, Any]) -> None:
    """Detect pipeline stage, agentStage, active agent, QA round, and render frames."""
    lower = text.lower()

    def _advance(
        target_progress: int,
        step: str,
        agent_stage: str,
        active_agent: str,
        agent_detail: str,
    ) -> None:
        current = int(state.get("progress", 0))
        if target_progress >= current:
            state["progress"] = max(current, min(100, target_progress))
            state["step"] = step
            state["agentStage"] = agent_stage
            state["activeAgent"] = active_agent
            state["agentDetail"] = agent_detail

    # 96% (uploading): upload_mp4
    if "upload_mp4" in lower:
        _advance(96, "upload", "uploading", "YouTube Uploader", "Uploading final MP4...")
        return

    # 70%-95% (rendering): frame X/Y or actual render execution (render_template.py, render_ script, ffmpeg)
    frame_match = FRAME_PROGRESS_RE.search(text)
    if frame_match:
        render_frame = int(frame_match.group(1))
        render_total = int(frame_match.group(2))
        state["renderFrame"] = render_frame
        state["renderTotalFrames"] = render_total
        if render_total > 0:
            ratio = min(1.0, max(0.0, render_frame / render_total))
            frame_prog = 70 + int(round(ratio * 25))
            detail = f"Rendering frame {render_frame}/{render_total} on {WORKER_GPU}"
        else:
            frame_prog = 70
            detail = f"Rendering frames on {WORKER_GPU}..."
        _advance(min(95, frame_prog), "render", "rendering", "GPU NVENC Renderer", detail)
        return

    is_actual_render_exec = (
        "render_template.py" in lower
        or bool(re.search(r"\brender_[a-z0-9_.-]+", lower))
        or "ffmpeg" in lower
    )
    if is_actual_render_exec:
        pct_match = re.search(r"\b(\d{1,3})%", text)
        if pct_match:
            pct = min(100, max(0, int(pct_match.group(1))))
            scaled = 70 + int(round((pct / 100.0) * 25))
        else:
            scaled = 70
        _advance(
            min(95, scaled),
            "render",
            "rendering",
            "GPU NVENC Renderer",
            f"Rendering video on {WORKER_GPU}...",
        )
        return

    # 60% (qa): qa_probe.py / qa
    qa_match = QA_ROUND_RE.search(text)
    if qa_match:
        state["qaRound"] = int(qa_match.group(1))
    if "qa_probe.py" in lower or re.search(r"\bqa\b", lower):
        qa_num = state.get("qaRound")
        detail = (
            f"Running 7-pillar QA audit (round {qa_num})..."
            if qa_num is not None
            else "Running 7-pillar QA audit..."
        )
        _advance(60, "qa", "qa", "7-Pillar QA Auditor", detail)
        return

    # 45% (scene): _react.js / _score.js / preview_ / Three.js / write_to_file / replace_file_content
    if (
        "_react.js" in lower
        or "_score.js" in lower
        or "preview_" in lower
        or "three.js" in lower
        or "write_to_file" in lower
        or "replace_file_content" in lower
    ):
        _advance(
            45,
            "build",
            "scene",
            "3D/2D Visual Artist",
            "Scripting & building 3D/2D visual scene...",
        )
        return

    # 30% (audio): gen_audio / .m4a / .wav / audio
    if (
        "gen_audio" in lower
        or ".m4a" in lower
        or ".wav" in lower
        or re.search(r"\baudio\b", lower)
    ):
        _advance(
            30,
            "audio",
            "audio",
            "Audio DSP Director",
            "Generating Kokoro voiceover & audio DSP...",
        )
        return

    # 15% (research): vid new-3d / vid new-2d / research / search_web
    if (
        "vid new-3d" in lower
        or "vid new-2d" in lower
        or "research" in lower
        or "search_web" in lower
    ):
        _advance(
            15,
            "spec",
            "research",
            "Spec Researcher",
            "Researching technical spec & storyboard...",
        )
        return

    # 5% (init): Starting /3d-explainer or /2d-explainer
    if "starting /3d-explainer" in lower or "starting /2d-explainer" in lower:
        _advance(5, "init", "init", "Studio Orchestrator", "Initializing explainer pipeline...")


VISUAL_STYLE_DIRECTIVES: dict[str, str] = {
    # 3D Styles
    "cinematic_3d": (
        "Visual Style: Cinematic 3D (`cinematic_3d`) — photorealistic Three.js WebGL scene using "
        "MeshPhysicalMaterial (clearcoat, anisotropy, roughness/metalness maps), HDRI PMREMGenerator "
        "reflections, dramatic three-point/rim SpotLights with PCFSoftShadowMap, GSAP-choreographed "
        "dolly/orbit camera keyframes, and EffectComposer with UnrealBloomPass + BokehPass shallow "
        "depth-of-field and ACESFilmicToneMapping."
    ),
    "dot_matrix_3d": (
        "Visual Style: Dot Matrix 3D (`dot_matrix_3d`) — Retro-Technical Cel-Shaded 3D + Screen-Space Dot-Matrix "
        "Halftone ShaderPass (NEVER floating point-cloud `Points`!). Build FULL SOLID 3D mechanical models, "
        "cutaways, and rich studio environments (tiled/grid walls, test-stands, benches, props) using "
        "`MeshToonMaterial` + crisp inverted-hull dark ink outlines (`BackSide`), then pass the entire 3D render "
        "through a fine screen-space GLSL Dot-Matrix Halftone `ShaderPass` (6px–8px periodic circular dot-matrix "
        "lattice + subtle micro-grid contrast and crisp retro-LCD/CRT shading, matching `@openitupverse` style)."
    ),
    "blueprint_3d": (
        "Visual Style: Blueprint 3D (`blueprint_3d`) — technical CAD wireframe & engineering blueprint "
        "in 3D using Three.js EdgesGeometry / LineSegments2 with luminous cyan/white LineBasicMaterial, "
        "translucent X-ray MeshBasicMaterial fills, precision PolarGridHelper/GridHelper planes, "
        "GSAP-animated exploded-view callout ticks, and EffectComposer UnrealBloomPass."
    ),
    "blueprint_colored_3d": (
        "Visual Style: Blueprint Colored 3D (`blueprint_colored_3d`) — multi-color technical CAD cutaway "
        "with color-coded sub-assemblies (distinct satin-matte MeshStandardMaterial hues per subsystem), "
        "crisp dark/cyan EdgesGeometry edge-lines, clipping-plane cross-sections, GSAP-choreographed "
        "exploded assembly & annotated callout leaders, and EffectComposer subtle Bloom + SMAA."
    ),
    "cyberpunk_3d": (
        "Visual Style: Cyberpunk 3D (`cyberpunk_3d`) — neon cyber HUD 3D aesthetic using Three.js "
        "emissive MeshStandardMaterial accents (magenta/cyan/amber), wet-asphalt low-roughness "
        "reflections, holographic scanline ShaderMaterial overlays, GSAP glitch/camera whip-pans, and "
        "EffectComposer UnrealBloomPass + ChromaticAberration ShaderPass."
    ),
    "stylized_3d": (
        "Visual Style: Stylized 3D (`stylized_3d`) — matte clay / tactile studio 3D aesthetic using "
        "high-roughness MeshStandardMaterial / MeshToonMaterial with soft HemisphereLight + directional "
        "wrap shadows, clean pastel/neutral cyclorama backdrop, snappy GSAP squash-and-stretch / "
        "elastic easing keyframes, and EffectComposer OutputPass."
    ),
    "hologram_3d": (
        "Visual Style: Hologram 3D (`hologram_3d`) — translucent volumetric sci-fi projection using "
        "custom GLSL Fresnel rim-glow + animated horizontal scanline ShaderMaterial (AdditiveBlending, "
        "depthWrite: false), floating InstancedMesh data particles, GSAP holographic flicker/rotation, "
        "and EffectComposer UnrealBloomPass."
    ),
    "isometric_3d": (
        "Visual Style: Isometric 3D (`isometric_3d`) — crisp architectural diorama rendered with a "
        "Three.js OrthographicCamera at true isometric angles, clean MeshStandardMaterial flat-shaded "
        "or beveled modular blocks, soft DirectionalLight shadows, GSAP stepped tile/pop-in timelines, "
        "and EffectComposer FXAA/SMAA."
    ),
    # 2D Styles
    "after_effects": (
        "Visual Style: After Effects (`after_effects`) — sleek 2D kinetic motion graphics on a "
        "Three.js OrthographicCamera stage with layered ShapeGeometry / PlaneGeometry cards, smooth "
        "GSAP Bezier (power3/expo) easing curves, dynamic mask/wipe ShaderMaterials, crisp vector "
        "typography textures, and EffectComposer subtle directional motion-blur ShaderPass."
    ),
    "pixel_art": (
        "Visual Style: Pixel Art (`pixel_art`) — retro 16-bit aesthetic rendered via Three.js "
        "OrthographicCamera into a low-res WebGLRenderTarget with NearestFilter scaling, quantized "
        "palette & crisp pixel-grid ShaderPass in EffectComposer, and stepped GSAP frame-quantized "
        "motion."
    ),
    "dot_matrix": (
        "Visual Style: Dot Matrix (`dot_matrix`) — ULTRA-HIGH-RESOLUTION 2D halftone / micro-LED matrix "
        "display using Three.js OrthographicCamera with a fine, high-density GLSL micro-dot ShaderPass in "
        "EffectComposer (160×280+ crisp circular sub-pixel dots so shapes, silhouettes, and typography look "
        "sharp and lifelike rather than coarse/blocky, subtle bloom bleed, high-contrast matrix grid) and "
        "GSAP-driven wave/pulse transitions."
    ),
    "minimal_vector": (
        "Visual Style: Minimal Vector (`minimal_vector`) — clean flat editorial vector motion graphics "
        "using Three.js OrthographicCamera with anti-aliased SDF/ShapeGeometry primitives, generous "
        "negative space, restrained 2-3 color palette, refined typography, and silky GSAP cubic-bezier "
        "choreography."
    ),
    "blueprint_2d": (
        "Visual Style: Blueprint 2D (`blueprint_2d`) — crisp 2D orthographic engineering schematic on "
        "deep Prussian blue/slate canvas using Three.js Line2 / LineSegments2 vector paths, animated "
        "stroke-dashoffset ShaderMaterial draw-ins, dimension ticks, GSAP sequential callout reveals, "
        "and subtle EffectComposer UnrealBloomPass."
    ),
    "kinetic_typo": (
        "Visual Style: Kinetic Typography (`kinetic_typo`) — bold editorial 2D typography-first motion "
        "graphics on Three.js OrthographicCamera using high-DPI CanvasTexture / MSDF text planes, "
        "punchy GSAP stagger/scale/mask-reveal timelines, high-contrast solid color blocks, and "
        "EffectComposer crisp antialiasing."
    ),
    "hud_telemetry": (
        "Visual Style: HUD Telemetry (`hud_telemetry`) — tactical 2D avionics/cockpit telemetry "
        "interface on Three.js OrthographicCamera with precision reticle LineSegments, animated "
        "radial gauges & waveform ShaderMaterials, live numeric counter CanvasTextures, GSAP "
        "lock-on/sweep timelines, and EffectComposer UnrealBloomPass."
    ),
    "retro_crt": (
        "Visual Style: Retro CRT (`retro_crt`) — vintage phosphor CRT monitor aesthetic on Three.js "
        "OrthographicCamera with EffectComposer custom GLSL CRT ShaderPass (barrel curvature, "
        "RGB phosphor aperture grille, scanlines, subtle vignette & chromatic aberration) plus "
        "UnrealBloomPass and GSAP-timed phosphor flicker."
    ),
}

SFX_INTENSITY_DESCRIPTIONS: dict[str, str] = {
    "subtle": "minimal, light whooshes and soft UI clicks only",
    "balanced": "standard clean transitions, mechanical accents, and impacts",
    "intense": "rich, frequent kinetic SFX hits, risers, whooshes, and punchy impacts",
}


def _bool_flag(job: dict[str, Any], key: str, default: bool = True) -> bool:
    """Read a boolean job option, treating None as the provided default."""
    val = job.get(key)
    if val is None:
        return default
    if isinstance(val, str):
        return val.strip().lower() not in {"false", "0", "no", "off", ""}
    return bool(val)


def extract_render_preferences(skill: str, job: dict[str, Any]) -> dict[str, Any]:
    """Extract normalized visual style and audio/SFX mix settings from a job payload."""
    default_style = "after_effects" if "2d" in skill.lower() else "cinematic_3d"
    raw_style = str(job.get("visualStyle") or "").strip().lower()
    visual_style = raw_style or default_style

    audio_enabled = _bool_flag(job, "audioEnabled", True)
    voiceover_enabled = _bool_flag(job, "voiceoverEnabled", True)
    sfx_enabled = _bool_flag(job, "sfxEnabled", True)
    bgm_enabled = _bool_flag(job, "bgmEnabled", True)
    raw_intensity = str(job.get("sfxIntensity") or "balanced").strip().lower()
    sfx_intensity = raw_intensity if raw_intensity in SFX_INTENSITY_DESCRIPTIONS else "balanced"

    return {
        "visual_style": visual_style,
        "audio_enabled": audio_enabled,
        "voiceover_enabled": voiceover_enabled,
        "sfx_enabled": sfx_enabled,
        "bgm_enabled": bgm_enabled,
        "sfx_intensity": sfx_intensity,
    }


def _parse_duration(job: dict[str, Any], default: int = 60) -> int:
    """Parse job duration in seconds (supports '15s', '30s', 60, etc.), falling back to default."""
    raw = job.get("duration")
    if raw is None or raw == "":
        return default
    if isinstance(raw, str):
        cleaned = re.sub(r"[^0-9.]", "", raw.strip())
        if not cleaned:
            return default
        raw = cleaned
    try:
        return max(1, int(round(float(raw))))
    except (TypeError, ValueError):
        return default


def _parse_scene_count(job: dict[str, Any], default: int = 8) -> int:
    """Parse job sceneCount, defaulting to 8 when 'auto' or unset."""
    raw = job.get("sceneCount")
    if raw is None:
        return default
    if isinstance(raw, str):
        cleaned = raw.strip().lower()
        if not cleaned or cleaned == "auto":
            return default
        raw = cleaned
    try:
        return max(1, int(float(raw)))
    except (TypeError, ValueError):
        return default


def _build_choreography_mandate(job: dict[str, Any]) -> str:
    """Build the [MULTI-SCENE CHOREOGRAPHY & DISMANTLE MANDATE] prompt block from job options."""
    preset_id = str(job.get("presetId") or "").strip()
    duration = _parse_duration(job, 60)
    scene_count = _parse_scene_count(job, 8)
    video_category = str(job.get("videoCategory") or "explainer_dismantle").strip().lower() or "explainer_dismantle"
    exploded_dismantle = _bool_flag(job, "explodedDismantle", True)
    macro_cutaways = _bool_flag(job, "macroCutaways", True)
    camera_energy = str(job.get("cameraEnergy") or "dynamic").strip().lower() or "dynamic"
    color_mood = str(job.get("colorMood") or "studio_neutral").strip().lower() or "studio_neutral"
    hud_style = str(job.get("hudStyle") or "full_telemetry").strip().lower() or "full_telemetry"
    vfx_density = str(job.get("vfxDensity") or "balanced").strip().lower() or "balanced"
    transition_style = str(job.get("transitionStyle") or "beat_hard_cuts").strip().lower() or "beat_hard_cuts"

    avg_sec = round(duration / scene_count, 1)
    preset_line = f"- Preset ID: `{preset_id}`\n" if preset_id else ""

    lines = [
        "[MULTI-SCENE CHOREOGRAPHY & DISMANTLE MANDATE]",
        "- Gold-Standard Architecture: Match the split-screen dual-viewport, continuous camera sweep, exploded sub-assembly dismantle, and 128 BPM beat-sync polish of `/home/alvee/Desktop/video_studio/3d_explainers/projects/helicopter_works/helicopter_works_score.js` and `helicopter_works_react.js`.",
        f"{preset_line}- Category: `{video_category}` | Duration: `{duration}s` | Scene Count: `{scene_count}` (~{avg_sec}s/scene)",
        f"- Scene Architecture (RULE #1 — NO SINGLE-MODEL ZOOM LOOPS): Require EXACTLY {scene_count} distinct, numbered, beat-locked scenes in `*_score.js` across {duration}s (~{avg_sec}s each). EVERY scene MUST feature its own individually crafted scene composition, dedicated detailed 3D models/sub-assemblies, or distinct visual stage — NEVER just zoom in and zoom out of one single model across scenes!",
        "- ZERO Over-Zoom / Proper Camera Framing Law: NEVER over-zoom or cram models against the camera! Keep main camera `dist` at `1.8x–2.8x` the subject bounding radius (`fov` `42°–52°`) so the full subject sits comfortably with generous breathing room inside `x ~ 80..1000, y ~ 400..1440`. Even in macro cutaways (`microDist`), keep the entire target sub-assembly cleanly framed with `>= 15%` margin on all sides — zero clipped/super-zoomed frames.",
        "- Mandatory Continuous Camera Movement: EVERY single scene MUST actively animate `az0 -> az1`, `el0 -> el1`, and `dist` (orbiting, dollying, craning, or whip-panning on beat cuts) plus `fov` and `target` shifts within safe framing bounds — zero static cameras.",
        "- Mandatory Split-Screen & Macro Zooms (`split: true`): At least 40% of scenes MUST use split-screen dual-camera viewports (main overview + macro close-up cutaway with `microFov`, `microDist`, `microAz`, `microEl`, `microTarget` and `slowMo: true`) to zoom straight into moving internal parts.",
        "- Interactive Mechanical Motion: Internal rotors, blades, gears, pistons, valves, and airflow/thermal particle streams MUST continuously spin, reciprocate, and react to beat cues — never frozen models.",
    ]

    if exploded_dismantle:
        macro_clause = (
            "and zoom into macro cutaways (`macroCutaways: True`) to inspect internal mechanisms."
            if macro_cutaways
            else "to expose internal components clearly (`macroCutaways: False`)."
        )
        lines.append(
            "- Exploded Dismantle (`explodedDismantle: True`): At least 50% of scenes MUST physically translate/explode sub-assemblies apart (`split: true`), use clipping planes or translucent housings to reveal internal moving parts, "
            + macro_clause
        )
    else:
        lines.append(
            f"- Exploded Dismantle (`explodedDismantle: False`, `macroCutaways: {macro_cutaways}`): Maintain cohesive assembly framing while still varying camera angles and GSAP sub-assembly motion per scene."
        )

    if video_category == "story_animation":
        lines.append(
            "- Narrative Arc (`story_animation`): Enforce Act 1 (Setup/Hook) -> Act 2 (Escalation/Action across scenes) -> Act 3 (Climax/Resolution)."
        )

    lines.extend(
        [
            f"- Direction & Look: `cameraEnergy={camera_energy}`, `colorMood={color_mood}`, `hudStyle={hud_style}`, `vfxDensity={vfx_density}`, `transitionStyle={transition_style}`.",
            "- QA Enforcement: `qa_probe.py` and the orchestrator MUST FAIL QA and auto-fix if consecutive scenes look visually identical, if scenes only zoom in/out of one model instead of presenting distinct crafted scenes/models, if any frame has an empty top/center void or callouts pointing at empty space (verify Three.js `setViewport`/`setScissor` bottom-up Y coordinates!), if any frame is over-zoomed/clipped, or if sub-assemblies remain static.",
        ]
    )
    return "\n".join(lines)


def build_render_prompt(skill: str, topic: str, job: Optional[dict[str, Any]] = None) -> str:
    """Build the agy render prompt including Engine Stack, Visual Style, and Audio/SFX directives."""
    base = f"{skill} {topic}".strip()
    if job is None:
        return base

    prefs = extract_render_preferences(skill, job)
    visual_style = prefs["visual_style"]
    style_directive = VISUAL_STYLE_DIRECTIVES.get(
        visual_style,
        f"Visual Style: `{visual_style}` — apply this visual aesthetic consistently across all scenes.",
    )

    is_2d = "2d" in skill.lower()
    if is_2d:
        mode_stack_directive = (
            "2D Mode Architecture: Use a Three.js OrthographicCamera with 2D motion-graphics "
            "layers and custom GLSL ShaderMaterials (for After Effects kinetic motion, Pixel Art "
            "nearest-neighbor shader, Dot Matrix LED shader, or Minimalist Vector shapes) "
            "animated with GSAP timelines."
        )
    else:
        mode_stack_directive = (
            "3D Mode Architecture: Build a full 3D Three.js scene with PBR / wireframe / "
            "cyberpunk materials, GSAP-choreographed camera & object keyframes, and "
            "EffectComposer post-processing."
        )

    engine_stack_block = (
        "[RENDER ENGINE STACK]\n"
        "- Primary Engine: Three.js (`three`) WebGL GPU rendering with animation plugins "
        "(GSAP timelines / Tween easing / Three.js EffectComposer post-processing: "
        "UnrealBloomPass, ShaderPass, Film/Pixel/DotMatrix shaders, InstancedMesh particles, "
        "and smooth camera rig interpolation).\n"
        f"- {mode_stack_directive}"
    )

    if not prefs["audio_enabled"]:
        audio_directive = (
            "Audio & SFX Mix: MUTED / SILENT — render a completely silent / mute video "
            "with NO voiceover, NO SFX, and NO background music (no audio track)."
        )
    else:
        vo_line = (
            "Voiceover: ON (clear, well-paced narration — MUST open with a direct curiosity hook question like "
            "'Do you know how [subject] works?' or 'Do you know how [subject] runs?' followed by a crisp 1-sentence definition)"
            if prefs["voiceover_enabled"]
            else "Voiceover: OFF (no spoken narration)"
        )
        bgm_line = (
            "Background Music: ON (subtle underscore balanced beneath narration/SFX)"
            if prefs["bgm_enabled"]
            else "Background Music: OFF (no background music track)"
        )
        if prefs["sfx_enabled"]:
            intensity = prefs["sfx_intensity"]
            sfx_line = (
                f"SFX: ON (intensity: {intensity} — "
                f"{SFX_INTENSITY_DESCRIPTIONS[intensity]})"
            )
        else:
            sfx_line = "SFX: OFF (no sound effects)"
        audio_directive = (
            f"Audio & SFX Mix: {vo_line}; {bgm_line}; {sfx_line}. "
            "CRITICAL AUDIO SYNC RULE: Compose a 100% UNIQUE, custom-synthesized music score, synth palette, and SFX suite "
            "specifically tailored to this video's topic, mood, and exact duration — NEVER reuse the same chord progression, "
            "synthwave preset, generic loops, or another project's audio! Vary BPM, musical key/scale, synth timbres "
            "(analog pads, FM bells, plucks, arps, cinematic brass/strings, industrial bass), and drum/percussion character "
            "for EVERY video. Every SFX hit (whooshes, mechanical clunks, servo whirs, risers, sub-impacts, cutaway ticks) "
            "MUST be newly synthesized and frame-accurately time-locked in `gen_audio_<slug>.py` to the exact "
            "scene cuts, camera whip-pans, exploded dismantle keyframes, and animations in `*_score.js`."
        )

    resume_project_dir = str(job.get("resumeProjectDir") or "").strip()
    resume_stage = str(job.get("resumeStage") or "").strip()
    resume_block = ""
    if resume_project_dir:
        stage_label = resume_stage or "the last incomplete stage"
        resume_block = (
            "\n\n[RESUME FROM CHECKPOINT]\n"
            f"- Existing Project Directory: `{resume_project_dir}`\n"
            f"- Resume Stage: `{stage_label}`\n"
            f"- First inspect `{resume_project_dir}` to see what files already exist "
            "(script, voiceover/audio, SFX, HTML/Three.js scene, frames, or partial renders).\n"
            "- Reuse any existing script, audio, HTML, or rendered assets already in that folder, "
            "and DO NOT redo completed steps.\n"
            f"- Continue from `{stage_label}` to finish rendering and outputting the final `.mp4`."
        )

    choreography_block = _build_choreography_mandate(job)

    return (
        f"{base}\n\n"
        f"{engine_stack_block}\n\n"
        f"{choreography_block}\n\n"
        f"[RENDER DIRECTIVES]\n- {style_directive}\n- {audio_directive}{resume_block}"
    )


def ensure_social_compatible_mp4(mp4_path: Path, job_id: str | int, audio_enabled: bool = True) -> Path:
    """Normalize MP4 to universal social-media specs (H.264 yuv420p + AAC 44.1kHz + faststart)."""
    ffmpeg_bin = shutil.which("ffmpeg")
    if not ffmpeg_bin:
        log.warning("Job %s: ffmpeg not found in PATH; skipping MP4 compatibility check", job_id)
        return mp4_path

    ffprobe_bin = shutil.which("ffprobe")
    v_codec = ""
    pix_fmt = ""
    a_codec = ""
    if ffprobe_bin:
        try:
            probe = subprocess.run(
                [
                    ffprobe_bin, "-v", "error", "-show_entries",
                    "stream=codec_type,codec_name,pix_fmt", "-of", "json", str(mp4_path),
                ],
                capture_output=True, text=True, timeout=15, check=False,
            )
            if probe.returncode == 0 and probe.stdout:
                for st in json.loads(probe.stdout).get("streams", []):
                    if st.get("codec_type") == "video" and not v_codec:
                        v_codec = str(st.get("codec_name") or "").lower()
                        pix_fmt = str(st.get("pix_fmt") or "").lower()
                    elif st.get("codec_type") == "audio" and not a_codec:
                        a_codec = str(st.get("codec_name") or "").lower()
        except Exception as exc:
            log.debug("Job %s: ffprobe check failed (%s)", job_id, exc)

    video_ok = v_codec == "h264" and pix_fmt == "yuv420p"
    out_path = mp4_path.with_name(f"{mp4_path.stem}.social{mp4_path.suffix}")

    cmd = [ffmpeg_bin, "-y", "-i", str(mp4_path)]
    if video_ok:
        cmd.extend(["-c:v", "copy"])
    else:
        cmd.extend(["-c:v", "libx264", "-pix_fmt", "yuv420p", "-profile:v", "high", "-level", "4.1", "-preset", "fast", "-crf", "20"])

    if not audio_enabled:
        cmd.append("-an")
    elif a_codec == "aac":
        cmd.extend(["-c:a", "copy"])
    else:
        cmd.extend(["-c:a", "aac", "-b:a", "128k", "-ar", "44100", "-ac", "2"])

    cmd.extend(["-movflags", "+faststart", str(out_path)])

    try:
        res = subprocess.run(cmd, capture_output=True, text=True, timeout=240, check=False)
        if res.returncode == 0 and out_path.is_file() and out_path.stat().st_size > 0:
            out_path.replace(mp4_path)
            log.info(
                "Job %s: normalized MP4 for social compatibility (v_copy=%s, audio=%s, %s)",
                job_id, video_ok, audio_enabled, mp4_path,
            )
        else:
            log.warning(
                "Job %s: ffmpeg social normalize exited with %s (%s); keeping original MP4",
                job_id, res.returncode, (res.stderr or "")[-300:].strip(),
            )
            if out_path.exists():
                out_path.unlink(missing_ok=True)
    except Exception as exc:
        log.warning("Job %s: failed to normalize MP4 (%s); keeping original MP4", job_id, exc)
        if out_path.exists():
            out_path.unlink(missing_ok=True)
    return mp4_path


def run_agy_render(
    session: requests.Session,
    job_id: str | int,
    skill: str,
    topic: str,
    active_model: Optional[str] = None,
    effort: Optional[str] = None,
    initial_progress: int = 5,
    job: Optional[dict[str, Any]] = None,
) -> str:
    """Run `agy -p "{skill} {topic} ..."` in VIDEO_STUDIO_DIR and stream progress."""
    agy_bin = resolve_agy_binary()
    snap = worker_state.snapshot()
    model_to_use = (active_model or str(snap["activeModel"])).strip() or AGY_MODEL
    effort_to_use = (effort or str(snap["effort"])).strip() or AGY_EFFORT
    prompt = build_render_prompt(skill, topic, job=job)
    cmd = [
        agy_bin,
        "-p",
        prompt,
        "--model",
        model_to_use,
    ]
    if effort_to_use and not model_to_use.lower().endswith(("(low)", "(medium)", "(high)")):
        cmd.extend(["--effort", effort_to_use])
    cmd.extend([
        "--dangerously-skip-permissions",
        "--mode",
        "auto",
        "--output-format",
        "stream-json",
    ])
    log.info("Job %s: starting command in %s: %s", job_id, VIDEO_STUDIO_DIR, " ".join(cmd))
    render_started_ts = time.time()

    proc = subprocess.Popen(
        cmd,
        cwd=str(VIDEO_STUDIO_DIR),
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True,
        bufsize=1,
        start_new_session=True,
    )

    stdout_lines: list[str] = []
    stderr_tail: deque[str] = deque(maxlen=50)
    parsed_events: list[dict[str, Any]] = []
    state_lock = threading.Lock()
    progress_state: dict[str, Any] = {
        "progress": max(5, min(95, int(initial_progress))),
        "step": "init",
        "activeAgent": "Studio Orchestrator",
        "agentStage": "scripting",
        "agentDetail": f"Scripting & preparing {skill} for {topic[:80]}",
        "qaRound": None,
        "renderFrame": None,
        "renderTotalFrames": None,
        "latestLine": "",
        "pendingLogs": deque(maxlen=200),
    }

    def reader(stream: Any, collect_all: bool, label: str) -> None:
        if stream is None:
            return
        try:
            for line in iter(stream.readline, ""):
                stripped = line.rstrip("\r\n")
                if collect_all:
                    stdout_lines.append(stripped)
                if not stripped:
                    continue
                if label == "stderr":
                    stderr_tail.append(stripped)
                    log.info("[job %s %s] %s", job_id, label, stripped[:300])

                display_text, event_obj = _parse_stream_line(stripped)
                with state_lock:
                    if event_obj is not None:
                        parsed_events.append(event_obj)
                    if display_text:
                        progress_state["latestLine"] = display_text
                        progress_state["pendingLogs"].append(display_text[:500])
                        _update_progress_from_line(display_text, progress_state)
                        worker_state.set(
                            status="rendering",
                            current_job_id=job_id,
                            active_agent=progress_state["activeAgent"],
                            agent_stage=progress_state["agentStage"],
                            agent_detail=progress_state["agentDetail"],
                            progress=progress_state["progress"],
                        )
        finally:
            stream.close()

    t_out = threading.Thread(target=reader, args=(proc.stdout, True, "stdout"), daemon=True)
    t_err = threading.Thread(target=reader, args=(proc.stderr, False, "stderr"), daemon=True)
    t_out.start()
    t_err.start()

    start_time = time.monotonic()
    last_report_time = start_time - PROGRESS_INTERVAL

    while proc.poll() is None:
        if shutdown_event.is_set():
            _terminate_process_group(proc)
            raise InterruptedError("Worker shutdown requested during render")

        elapsed = time.monotonic() - start_time
        if elapsed > RENDER_TIMEOUT:
            _terminate_process_group(proc)
            raise TimeoutError(f"Render exceeded timeout of {RENDER_TIMEOUT}s")

        now = time.monotonic()
        if now - last_report_time >= PROGRESS_INTERVAL:
            with state_lock:
                current_msg = progress_state["latestLine"]
                step = progress_state["step"]
                active_agent = progress_state["activeAgent"]
                agent_stage = progress_state["agentStage"]
                agent_detail = progress_state["agentDetail"]
                qa_round = progress_state["qaRound"]
                render_frame = progress_state["renderFrame"]
                render_total_frames = progress_state["renderTotalFrames"]
                curr_progress = progress_state["progress"]
                log_batch = list(progress_state["pendingLogs"])[-50:]
                progress_state["pendingLogs"].clear()

            status_msg = current_msg or f"Rendering {skill} ({int(elapsed)}s elapsed)"
            resp_data = post_progress(
                session,
                job_id,
                status="rendering",
                message=status_msg,
                progress=curr_progress,
                step=step,
                active_agent=active_agent,
                agent_stage=agent_stage,
                agent_detail=agent_detail,
                active_model=model_to_use,
                qa_round=qa_round,
                render_frame=render_frame,
                render_total_frames=render_total_frames,
                log_lines=log_batch,
                extra={"elapsed_sec": int(elapsed)},
            )
            last_report_time = now

            if isinstance(resp_data, dict) and resp_data.get("cancelled"):
                log.warning("Job %s cancelled by Studio API; terminating agy subprocess.", job_id)
                _terminate_process_group(proc)
                raise JobCancelledError(f"Job {job_id} cancelled by Studio API")

        time.sleep(0.5)

    t_out.join(timeout=5)
    t_err.join(timeout=5)

    # Flush any final log lines after process exit
    with state_lock:
        final_logs = list(progress_state["pendingLogs"])[-50:]
        progress_state["pendingLogs"].clear()
        final_step = progress_state["step"]
        final_agent = progress_state["activeAgent"]
        final_stage = progress_state["agentStage"]
        final_detail = progress_state["agentDetail"]
        final_qa_round = progress_state["qaRound"]
        final_frame = progress_state["renderFrame"]
        final_total_frames = progress_state["renderTotalFrames"]
        final_progress = progress_state["progress"]
        final_msg = progress_state["latestLine"] or f"Completed {skill}"

    if final_logs:
        post_progress(
            session,
            job_id,
            status="rendering",
            message=final_msg,
            progress=final_progress,
            step=final_step,
            active_agent=final_agent,
            agent_stage=final_stage,
            agent_detail=final_detail,
            active_model=model_to_use,
            qa_round=final_qa_round,
            render_frame=final_frame,
            render_total_frames=final_total_frames,
            log_lines=final_logs,
        )

    stdout_text = "\n".join(stdout_lines).strip()
    stderr_text = "\n".join(stderr_tail).strip()
    combined_output = f"{stderr_text}\n{stdout_text}".strip()
    fallback_resume_dir = str((job or {}).get("resumeProjectDir") or "").strip() or None

    if proc.returncode != 0:
        detail = stderr_text[-1000:] if stderr_text else stdout_text[-1000:]
        if is_quota_or_auth_error(combined_output):
            resume_dir = find_active_project_dir(
                combined_output,
                since_ts=render_started_ts,
                fallback_dir=fallback_resume_dir,
            )
            raise JobPausedError(
                f"agy paused due to quota/credit/auth exhaustion (exit {proc.returncode}): {detail}",
                resume_project_dir=resume_dir,
                resume_stage=final_stage,
                progress=final_progress,
            )
        raise RuntimeError(f"agy exited with code {proc.returncode}: {detail}")

    # Check parsed stream-json events (or single JSON fallback) for is_error
    for ev in reversed(parsed_events):
        if ev.get("is_error"):
            err_msg = str(ev.get("result") or ev.get("error") or stdout_text)
            if is_quota_or_auth_error(f"{err_msg}\n{stderr_text}"):
                resume_dir = find_active_project_dir(
                    combined_output,
                    since_ts=render_started_ts,
                    fallback_dir=fallback_resume_dir,
                )
                raise JobPausedError(
                    f"agy paused due to quota/credit/auth exhaustion: {err_msg[:1000]}",
                    resume_project_dir=resume_dir,
                    resume_stage=final_stage,
                    progress=final_progress,
                )
            raise RuntimeError(f"agy reported error: {err_msg[:1000]}")

    if stdout_text and not parsed_events:
        try:
            parsed = json.loads(stdout_text)
            if isinstance(parsed, dict) and parsed.get("is_error"):
                err_msg = str(parsed.get("result") or parsed.get("error") or stdout_text)
                if is_quota_or_auth_error(f"{err_msg}\n{stderr_text}"):
                    resume_dir = find_active_project_dir(
                        combined_output,
                        since_ts=render_started_ts,
                        fallback_dir=fallback_resume_dir,
                    )
                    raise JobPausedError(
                        f"agy paused due to quota/credit/auth exhaustion: {err_msg[:1000]}",
                        resume_project_dir=resume_dir,
                        resume_stage=final_stage,
                        progress=final_progress,
                    )
                raise RuntimeError(f"agy reported error: {err_msg[:1000]}")
        except json.JSONDecodeError:
            pass

    return stdout_text or stderr_text


def fetch_recent_titles(session: requests.Session, job: dict[str, Any]) -> list[str]:
    """Collect recent titles from job['recentTitles'] or GET /history to avoid duplicates."""
    titles: list[str] = []
    seen: set[str] = set()

    def _add(val: Any) -> None:
        if isinstance(val, dict):
            val = val.get("title") or val.get("topic") or val.get("name")
        if isinstance(val, str):
            clean = val.strip()
            key = clean.lower()
            if clean and key not in seen:
                seen.add(key)
                titles.append(clean)

    raw_recent = job.get("recentTitles")
    if isinstance(raw_recent, list):
        for item in raw_recent:
            _add(item)

    if not titles:
        url = f"{STUDIO_API_URL}/history"
        try:
            resp = session.get(url, headers=build_headers(), timeout=10)
            resp.raise_for_status()
            if resp.content and resp.content.strip():
                data = resp.json()
                items = (
                    data
                    if isinstance(data, list)
                    else (data.get("history") or data.get("items") or data.get("jobs") or data.get("data") or [])
                    if isinstance(data, dict)
                    else []
                )
                if isinstance(items, list):
                    for item in items:
                        _add(item)
        except (requests.RequestException, ValueError) as exc:
            log.warning("Could not fetch recent history (%s): %s", url, exc)

    return titles[:30]


def _extract_trend_json(raw_text: str) -> Optional[dict[str, Any]]:
    """Extract a JSON object containing 'topic' from raw CLI output or markdown fences."""
    if not raw_text:
        return None
    decoder = json.JSONDecoder()
    variants = [raw_text]
    if '\\"' in raw_text or "\\n" in raw_text:
        variants.append(raw_text.replace('\\"', '"').replace("\\n", "\n"))

    for text in variants:
        fenced = re.findall(r"```(?:json)?\s*(\{.*?\})\s*```", text, flags=re.DOTALL | re.IGNORECASE)
        for cand in reversed(fenced):
            try:
                obj = json.loads(cand)
                if isinstance(obj, dict) and str(obj.get("topic") or "").strip():
                    return obj
            except json.JSONDecodeError:
                pass

        for idx in range(len(text) - 1, -1, -1):
            if text[idx] != "{":
                continue
            try:
                obj, _ = decoder.raw_decode(text, idx)
                if isinstance(obj, dict) and str(obj.get("topic") or "").strip():
                    return obj
            except json.JSONDecodeError:
                continue
    return None


def research_trending_topic(
    session: requests.Session,
    job_id: str | int,
    job: dict[str, Any],
    active_model: str,
    effort: str,
) -> dict[str, Any]:
    """Use `agy` with web/Google search to pick a fresh trending topic for automation jobs."""
    niche = str(job.get("niche") or "AI & Technology").strip()
    raw_mode = str(job.get("mode") or job.get("skill") or "3d").strip().lower()
    mode_label = "2d" if "2d" in raw_mode else "3d"
    recent_titles = fetch_recent_titles(session, job)

    detail = f"Researching trending {niche} topics..."
    worker_state.set(
        status="researching",
        current_job_id=job_id,
        active_agent="Google AI Trend Researcher",
        agent_stage="researching",
        agent_detail=detail,
        progress=5,
    )
    resp_data = post_progress(
        session,
        job_id,
        status="researching",
        message=detail,
        progress=5,
        step="research",
        active_agent="Google AI Trend Researcher",
        agent_stage="researching",
        agent_detail=detail,
        active_model=active_model,
        extra={"niche": niche, "mode": mode_label},
    )
    if isinstance(resp_data, dict) and resp_data.get("cancelled"):
        raise JobCancelledError(f"Job {job_id} cancelled during trend research")

    avoid_block = (
        "\n".join(f"- {t}" for t in recent_titles)
        if recent_titles
        else "(none)"
    )
    prompt = (
        f"Use Google/web search to find ONE fresh, currently trending topic in the niche '{niche}' "
        f"that would make a viral short-form explainer video in {mode_label.upper()} animation.\n\n"
        f"Explicitly AVOID any of these recent topics or close variations:\n{avoid_block}\n\n"
        "Respond with ONLY a valid JSON object (no markdown commentary) with these exact keys:\n"
        "{\n"
        '  "topic": "Concise, compelling explainer video title",\n'
        '  "hook": "Punchy 1-sentence opening hook for the first 3 seconds",\n'
        '  "caption": "Engaging social media caption describing the video",\n'
        '  "hashtags": ["#tag1", "#tag2", "#tag3", "#tag4", "#tag5"]\n'
        "}"
    )

    agy_bin = resolve_agy_binary()
    cmd = [
        agy_bin,
        "-p",
        prompt,
        "--model",
        active_model,
    ]
    if effort and not active_model.lower().endswith(("(low)", "(medium)", "(high)")):
        cmd.extend(["--effort", effort])
    cmd.extend([
        "--dangerously-skip-permissions",
        "--mode",
        "auto",
        "--output-format",
        "stream-json",
    ])
    log.info("Job %s: starting trend research | niche=%r | mode=%s | avoid=%d", job_id, niche, mode_label, len(recent_titles))

    proc = subprocess.Popen(
        cmd,
        cwd=str(VIDEO_STUDIO_DIR),
        stdout=subprocess.PIPE,
        stderr=subprocess.PIPE,
        text=True,
        bufsize=1,
        start_new_session=True,
    )

    stdout_lines: list[str] = []
    stderr_tail: deque[str] = deque(maxlen=50)
    parsed_events: list[dict[str, Any]] = []
    state_lock = threading.Lock()
    pending_logs: deque[str] = deque(maxlen=100)
    latest_line = detail

    def reader(stream: Any, collect_all: bool, label: str) -> None:
        nonlocal latest_line
        if stream is None:
            return
        try:
            for line in iter(stream.readline, ""):
                stripped = line.rstrip("\r\n")
                if collect_all:
                    stdout_lines.append(stripped)
                if not stripped:
                    continue
                if label == "stderr":
                    stderr_tail.append(stripped)
                display_text, event_obj = _parse_stream_line(stripped)
                with state_lock:
                    if event_obj is not None:
                        parsed_events.append(event_obj)
                    if display_text:
                        latest_line = display_text
                        pending_logs.append(display_text[:500])
        finally:
            stream.close()

    t_out = threading.Thread(target=reader, args=(proc.stdout, True, "stdout"), daemon=True)
    t_err = threading.Thread(target=reader, args=(proc.stderr, False, "stderr"), daemon=True)
    t_out.start()
    t_err.start()

    research_timeout = min(RENDER_TIMEOUT, 300)
    start_time = time.monotonic()
    last_report_time = start_time

    while proc.poll() is None:
        if shutdown_event.is_set():
            _terminate_process_group(proc)
            raise InterruptedError("Worker shutdown requested during trend research")
        elapsed = time.monotonic() - start_time
        if elapsed > research_timeout:
            _terminate_process_group(proc)
            raise TimeoutError(f"Trend research exceeded timeout of {research_timeout}s")

        now = time.monotonic()
        if now - last_report_time >= PROGRESS_INTERVAL:
            with state_lock:
                msg = latest_line
                batch = list(pending_logs)[-30:]
                pending_logs.clear()
            resp_data = post_progress(
                session,
                job_id,
                status="researching",
                message=msg,
                progress=10,
                step="research",
                active_agent="Google AI Trend Researcher",
                agent_stage="researching",
                agent_detail=detail,
                active_model=active_model,
                log_lines=batch,
            )
            last_report_time = now
            if isinstance(resp_data, dict) and resp_data.get("cancelled"):
                _terminate_process_group(proc)
                raise JobCancelledError(f"Job {job_id} cancelled during trend research")
        time.sleep(0.5)

    t_out.join(timeout=5)
    t_err.join(timeout=5)

    stdout_text = "\n".join(stdout_lines).strip()
    stderr_text = "\n".join(stderr_tail).strip()
    combined_output = f"{stderr_text}\n{stdout_text}".strip()
    curr_research_progress = worker_state.snapshot().get("progress", 10)

    if proc.returncode != 0:
        err_detail = stderr_text[-1000:] if stderr_text else stdout_text[-1000:]
        if is_quota_or_auth_error(combined_output):
            raise JobPausedError(
                f"Trend research agy paused due to quota/credit/auth exhaustion (exit {proc.returncode}): {err_detail}",
                resume_project_dir=str(job.get("resumeProjectDir") or "").strip() or None,
                resume_stage="researching",
                progress=curr_research_progress,
            )
        raise RuntimeError(f"Trend research agy exited with code {proc.returncode}: {err_detail}")

    for ev in reversed(parsed_events):
        if ev.get("is_error"):
            err_msg = str(ev.get("result") or ev.get("error") or stdout_text)
            if is_quota_or_auth_error(f"{err_msg}\n{stderr_text}"):
                raise JobPausedError(
                    f"Trend research agy paused due to quota/credit/auth exhaustion: {err_msg[:1000]}",
                    resume_project_dir=str(job.get("resumeProjectDir") or "").strip() or None,
                    resume_stage="researching",
                    progress=curr_research_progress,
                )
            raise RuntimeError(f"Trend research agy reported error: {err_msg[:1000]}")

    trend_obj: Optional[dict[str, Any]] = None
    for ev in reversed(parsed_events):
        for key in ("result", "text", "content", "message"):
            if key in ev and ev[key]:
                extracted = _extract_text_from_content(ev[key])
                trend_obj = _extract_trend_json(extracted)
                if trend_obj:
                    break
        if trend_obj:
            break

    if not trend_obj:
        trend_obj = _extract_trend_json(stdout_text)

    if not trend_obj:
        raise RuntimeError(f"Could not parse trending topic JSON from agy output: {stdout_text[-500:]}")

    topic = str(trend_obj.get("topic") or "").strip()
    hook = str(trend_obj.get("hook") or "").strip()
    caption_base = str(trend_obj.get("caption") or "").strip()
    raw_tags = trend_obj.get("hashtags") or []
    if isinstance(raw_tags, str):
        hashtags = [t if t.startswith("#") else f"#{t}" for t in raw_tags.split() if t.strip()]
    elif isinstance(raw_tags, list):
        hashtags = [
            str(t).strip() if str(t).strip().startswith("#") else f"#{str(t).strip()}"
            for t in raw_tags
            if str(t).strip()
        ]
    else:
        hashtags = []

    tag_str = " ".join(hashtags)
    if caption_base and tag_str and tag_str not in caption_base:
        full_caption = f"{caption_base}\n\n{tag_str}"
    else:
        full_caption = caption_base or tag_str

    log.info(
        "Job %s trend selected | niche=%r | topic=%r | hook=%r | caption=%r | hashtags=%s",
        job_id,
        niche,
        topic,
        hook,
        caption_base,
        hashtags,
    )

    selected_detail = f"Selected trending topic: {topic}"
    worker_state.set(
        status="researching",
        current_job_id=job_id,
        active_agent="Google AI Trend Researcher",
        agent_stage="researching",
        agent_detail=selected_detail,
        progress=15,
    )
    post_progress(
        session,
        job_id,
        status="researching",
        message=selected_detail,
        progress=15,
        step="research",
        active_agent="Google AI Trend Researcher",
        agent_stage="researching",
        agent_detail=selected_detail,
        active_model=active_model,
        extra={
            "topic": topic,
            "hook": hook,
            "caption": full_caption,
            "hashtags": hashtags,
            "niche": niche,
        },
    )
    return {
        "topic": topic,
        "hook": hook,
        "caption": full_caption,
        "hashtags": hashtags,
    }


def upload_mp4(
    session: requests.Session,
    job_id: str | int,
    mp4_path: Path,
    metadata: Optional[dict[str, Any]] = None,
) -> None:
    """Upload the rendered MP4 to POST /worker/upload/{job_id} with optional publish metadata."""
    url = f"{STUDIO_API_URL}/worker/upload/{job_id}"
    size_bytes = mp4_path.stat().st_size
    size_mb = size_bytes / (1024 * 1024)
    platforms = (metadata or {}).get("platforms")
    log.info(
        "Job %s: uploading %s (%.2f MB) to %s (platforms=%s)",
        job_id,
        mp4_path.name,
        size_mb,
        url,
        platforms,
    )

    publish_detail = f"Uploading & publishing {mp4_path.name} ({size_mb:.1f} MB)..."
    worker_state.set(
        status="uploading",
        current_job_id=job_id,
        active_agent="Artifact Uploader",
        agent_stage="publishing",
        agent_detail=publish_detail,
        progress=96,
    )
    post_progress(
        session,
        job_id,
        status="uploading",
        message=publish_detail,
        progress=96,
        step="upload",
        active_agent="Artifact Uploader",
        agent_stage="publishing",
        agent_detail=publish_detail,
        extra={"filename": mp4_path.name, "size_bytes": size_bytes},
    )

    form_data: dict[str, str] = {}
    if metadata:
        for key in ("topic", "hook", "caption"):
            val = metadata.get(key)
            if isinstance(val, str) and val.strip():
                form_data[key] = val.strip()
        if platforms is not None:
            form_data["platforms"] = json.dumps(platforms) if not isinstance(platforms, str) else platforms
        if metadata.get("isAutomation"):
            form_data["isAutomation"] = "true"

    with mp4_path.open("rb") as fh:
        files = {"file": (mp4_path.name, fh, "video/mp4")}
        resp = session.post(
            url,
            headers=build_headers(),
            files=files,
            data=form_data or None,
            timeout=UPLOAD_TIMEOUT,
        )
    resp.raise_for_status()
    log.info("Job %s: upload complete (HTTP %s)", job_id, resp.status_code)


def process_job(session: requests.Session, job: dict[str, Any]) -> None:
    """Execute one claimed render job end-to-end."""
    job_id = job.get("id") or job.get("job_id")
    topic = str(job.get("topic") or job.get("prompt") or "").strip()
    slug = str(job.get("slug") or "").strip()
    is_automation = bool(job.get("isAutomation")) or str(job.get("type") or "").strip().lower() == "trend_auto"
    platforms = job.get("platforms")
    hook = str(job.get("hook") or "").strip()
    caption = str(job.get("caption") or "").strip()

    if not job_id:
        raise ValueError(f"Job payload missing id: {job}")

    # Sync model & effort from backend settings, allowing per-job overrides
    active_model, effort = fetch_cli_settings(session)
    _apply_cli_settings(job)
    snap = worker_state.snapshot()
    active_model = str(snap["activeModel"])
    effort = str(snap["effort"])

    if not topic and not is_automation:
        post_progress(
            session,
            job_id,
            status="failed",
            message="Job payload missing topic",
            agent_stage="idle",
            agent_detail="Job payload missing topic",
            progress=0,
            active_model=active_model,
            extra={"error": "Missing topic"},
        )
        return

    rendered_dir = VIDEO_STUDIO_DIR / "Rendered_Videos"
    rendered_dir.mkdir(parents=True, exist_ok=True)
    resume_project_dir = str(job.get("resumeProjectDir") or "").strip()
    resume_stage = str(job.get("resumeStage") or "").strip()
    paused = False

    try:
        skill = resolve_skill(job)
        if is_automation and not (topic and resume_project_dir):
            trend = research_trending_topic(session, job_id, job, active_model, effort)
            topic = trend["topic"]
            hook = trend.get("hook") or hook
            caption = trend.get("caption") or caption

        start_detail = (
            f"Resuming {skill} from checkpoint ({resume_stage or 'last stage'}) on {WORKER_GPU} worker ({WORKER_ID})"
            if resume_project_dir
            else f"Starting {skill} on {WORKER_GPU} worker ({WORKER_ID})"
        )
        worker_state.set(
            status="rendering",
            current_job_id=job_id,
            active_agent="Studio Orchestrator",
            agent_stage="scripting",
            agent_detail=start_detail,
            progress=15 if is_automation else 5,
        )
        render_prefs = extract_render_preferences(skill, job)
        log.info(
            "Claimed job %s | skill=%s | style=%s | audio=%s (vo=%s, sfx=%s:%s, bgm=%s) | model=%s | effort=%s | auto=%s | topic=%r",
            job_id,
            skill,
            render_prefs["visual_style"],
            render_prefs["audio_enabled"],
            render_prefs["voiceover_enabled"],
            render_prefs["sfx_enabled"],
            render_prefs["sfx_intensity"],
            render_prefs["bgm_enabled"],
            active_model,
            effort,
            is_automation,
            topic,
        )
        resp_data = post_progress(
            session,
            job_id,
            status="rendering",
            message=start_detail,
            progress=15 if is_automation else 5,
            step="init",
            active_agent="Studio Orchestrator",
            agent_stage="scripting",
            agent_detail=start_detail,
            active_model=active_model,
            extra={"skill": skill, "topic": topic},
        )
        if isinstance(resp_data, dict) and resp_data.get("cancelled"):
            raise JobCancelledError(f"Job {job_id} cancelled before start")

        before_snap = snapshot_mp4s(rendered_dir)
        agy_output = run_agy_render(
            session,
            job_id,
            skill,
            topic,
            active_model=active_model,
            effort=effort,
            initial_progress=15 if is_automation else 5,
            job=job,
        )

        mp4_path = find_rendered_mp4(rendered_dir, before_snap, slug=slug, agy_output=agy_output)
        log.info("Job %s: located rendered MP4 %s", job_id, mp4_path)

        mp4_path = ensure_social_compatible_mp4(
            mp4_path, job_id, audio_enabled=bool(render_prefs["audio_enabled"])
        )

        if not str(caption or "").strip():
            style_tag = "#" + re.sub(r"[^a-zA-Z0-9]", "", str(render_prefs.get("visual_style") or "3D"))
            topic_words = [
                re.sub(r"[^a-zA-Z0-9]", "", w)
                for w in str(topic or "").split()
                if len(re.sub(r"[^a-zA-Z0-9]", "", w)) >= 4
            ][:3]
            tags = [f"#{w.capitalize()}" for w in topic_words]
            if style_tag not in tags:
                tags.append(style_tag)
            tags.append("#Explainer")
            caption = f"{topic.strip()} — explained in seconds. {' '.join(tags[:5])}"
            log.info("Job %s: auto-generated SEO caption: %s", job_id, caption)

        upload_mp4(
            session,
            job_id,
            mp4_path,
            metadata={
                "topic": topic,
                "hook": hook,
                "caption": caption,
                "platforms": platforms,
                "isAutomation": is_automation,
            },
        )
    except JobPausedError as exc:
        paused = True
        log.warning(
            "Job %s paused due to quota/credit/auth exhaustion | resumeProjectDir=%s | resumeStage=%s | progress=%s%%",
            job_id,
            exc.resume_project_dir,
            exc.resume_stage,
            exc.progress,
        )
        post_progress(
            session,
            job_id,
            status="paused",
            message=exc.paused_reason,
            step="paused",
            agent_stage="paused",
            agent_detail=PAUSED_AGENT_DETAIL,
            progress=exc.progress,
            active_model=active_model,
            extra={
                "pausedReason": exc.paused_reason,
                "resumeProjectDir": exc.resume_project_dir,
                "resumeStage": exc.resume_stage,
            },
        )
    except JobCancelledError as exc:
        log.info("Job %s aborted due to cancellation: %s", job_id, exc)
        post_progress(
            session,
            job_id,
            status="cancelled",
            message=str(exc),
            step="cancelled",
            agent_stage="idle",
            agent_detail=str(exc),
            progress=0,
            active_model=active_model,
        )
    except Exception as exc:
        log.exception("Job %s failed: %s", job_id, exc)
        post_progress(
            session,
            job_id,
            status="failed",
            message=f"Worker error: {exc}",
            agent_stage="idle",
            agent_detail=f"Failed: {exc}",
            progress=0,
            active_model=active_model,
            extra={"error": str(exc)[:2000]},
        )
    finally:
        worker_state.set(status="idle", clear_job=True)
        if paused:
            worker_state.set(
                status="idle",
                agent_stage="paused",
                agent_detail=PAUSED_AGENT_DETAIL,
            )


def main() -> int:
    signal.signal(signal.SIGINT, _handle_signal)
    signal.signal(signal.SIGTERM, _handle_signal)

    if not VIDEO_STUDIO_DIR.is_dir():
        log.error("VIDEO_STUDIO_DIR does not exist: %s", VIDEO_STUDIO_DIR)
        return 1

    if not WORKER_TOKEN:
        log.warning("WORKER_TOKEN is empty; requests will be sent without an x-worker-token value.")

    session = requests.Session()
    active_model, effort = fetch_cli_settings(session)

    log.info(
        "GPU Render Worker started | api=%s | studio_dir=%s | poll=%.1fs | hb=%.1fs | model=%s | effort=%s | worker=%s",
        STUDIO_API_URL,
        VIDEO_STUDIO_DIR,
        POLL_INTERVAL,
        HEARTBEAT_INTERVAL,
        active_model,
        effort,
        WORKER_ID,
    )

    hb_thread = threading.Thread(target=heartbeat_loop, name="heartbeat-thread", daemon=True)
    hb_thread.start()

    while not shutdown_event.is_set():
        try:
            job = poll_next_job(session)
            if job:
                process_job(session, job)
                continue
        except requests.RequestException as exc:
            log.warning("Polling error (%s): %s", STUDIO_API_URL, exc)
        except Exception as exc:
            log.exception("Unexpected worker loop error: %s", exc)

        shutdown_event.wait(POLL_INTERVAL)

    worker_state.set(status="stopping", clear_job=True)
    hb_thread.join(timeout=2)
    session.close()
    log.info("Worker stopped.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
