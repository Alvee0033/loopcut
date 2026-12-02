"""
Multi-Agent 2D Motion Graphics Orchestration Engine (run_workflow script).
Enforces 7 strict QA pillars (no over-zoom, smooth transitions, fluid animation,
high-craft realistic SVG assets, scientific/technical accuracy, Kokoro audio sync,
BEAT-SYNC MONTAGE ACCURACY).
Loops relentlessly until EVERY scene scores 10/10 across all 7 pillars.

Beat-Sync Architecture: Every project has its own <slug>_score.js with BPM, BEAT_SEC,
and SCORE[] array. BOTH the JS renderer AND Python DSP audio derive ALL timestamps
from this single file. Camera cuts, fly-ins, motion blur, kicks, snares, and SFX
timestamps are computed from SCORE[n].t = (bar-1)*BAR_SEC + (beat-1)*BEAT_SEC.
OLD PROJECTS ARE NEVER TOUCHED — each project is fully isolated in projects/<slug>/.

Usage via run_workflow(ScriptPath=..., Args={"slug": "...", "topic": "...", "duration": 60, "render_mp4": True, "max_rounds": 4})
"""
import asyncio, json, os

async def run_sh(cmd: str, check: bool = True):
    env = {**os.environ, "PATH": os.path.expanduser("~/.local/bin") + ":" + os.environ.get("PATH", "")}
    proc = await asyncio.create_subprocess_shell(
        cmd, stdout=asyncio.subprocess.PIPE, stderr=asyncio.subprocess.STDOUT, env=env
    )
    out_b, _ = await proc.communicate()
    out = out_b.decode("utf-8", errors="replace")
    if check and proc.returncode != 0:
        raise RuntimeError(f"Command failed ({proc.returncode}): {cmd}\n{out[-1500:]}")
    return proc.returncode, out

slug = args["slug"]
topic = args["topic"]
duration = float(args.get("duration", 60.0))
render_mp4 = bool(args.get("render_mp4", True))
max_rounds = int(args.get("max_rounds", 4))
notes = args.get("notes", "")

proj_dir = f"/home/alvee/Desktop/video_studio/2d_motiongraphics/projects/{slug}"
html_file = f"preview_{slug}.html"
js_file = f"{slug}_motion.js"
audio_file = f"{slug}_audio.m4a"
audio_py = f"gen_audio_{slug}.py"
qa_probe = "/home/alvee/Desktop/video_studio/2d_motiongraphics/shared/qa_probe.py"
out_mp4 = f"/home/alvee/Desktop/video_studio/Rendered_Videos/{slug}_1080x1920.mp4"

QA_SCHEMA = {
    "type": "object",
    "properties": {
        "approved": {"type": "boolean"},
        "min_scene_score": {"type": "integer"},
        "pillar_scores": {
            "type": "object",
            "properties": {
                "viewport_no_overzoom": {"type": "integer"},
                "transitions": {"type": "integer"},
                "animation_fluidity": {"type": "integer"},
                "asset_craft": {"type": "integer"},
                "scientific_accuracy": {"type": "integer"},
                "audio_sync": {"type": "integer"},
                "beat_sync_montage": {"type": "integer"},
            },
            "required": [
                "viewport_no_overzoom", "transitions", "animation_fluidity",
                "asset_craft", "scientific_accuracy", "audio_sync", "beat_sync_montage"
            ],
        },
        "audio_needs_fix": {"type": "boolean"},
        "summary": {"type": "string"},
        "blockers": {"type": "array", "items": {"type": "string"}},
    },
    "required": ["approved", "min_scene_score", "pillar_scores", "audio_needs_fix", "summary", "blockers"],
}

phase("1. Factual Research, Storyboard & Beat-Sync Score Scaffold")
await run_sh(f"[ -d '{proj_dir}' ] || vid new-2d '{slug}'")

# --- Beat-Sync Score Scaffold (copy template if score doesn't exist yet) ---
score_file = f"{proj_dir}/{slug}_score.js"
score_template = "/home/alvee/Desktop/video_studio/2d_motiongraphics/shared/score_template.js"
await run_sh(f"[ -f '{score_file}' ] || cp '{score_template}' '{score_file}'", check=False)
log(f"Beat-sync score ready: {score_file}")

storyboard = await agent(
    f"""Design a {duration:.0f}s (1080x1920) Beat-Synced 2D Motion Graphics Reel for: {topic}
Dir: {proj_dir} | Notes: {notes}
Beat-Sync SCORE: Read/customize {proj_dir}/{slug}_score.js (BPM, BEAT_SEC, SCORE[]). ALL cuts, fly-ins, blur flashes, and gen_audio_{slug}.py SFX derive solely from SCORE[n].t (zero hardcoded floats).
Write {proj_dir}/storyboard.md:
- Unique bespoke palette, typography, transitions, and motion rigs for {topic} (never copy `bughunter_reel`)
- Verified factual/technical numbers (zero gibberish), 8-12 distinct individually crafted upright scenes summing to {duration:.0f}s (scale <=1.12x, >=80px safe margins, no 1080x1920 clipping — NEVER zoom in/out of one static layout)
- Detailed layered SVG/UI prop specs (proper prop/character placement, zero deformed parts/emojis) + 12 non-overlapping Kokoro VO lines (Line #1 MUST open with "Do you know how <subject> works/runs?" + crisp definition) & unique BPM/key/synth + detailed SFX cues.
Return concise summary.""",
    schema={"type": "string"},
    role="2D Storyboard & Beat-Sync Director",
)
log(f"Storyboard ready: {storyboard[:200]}")

phase("2. Parallel Visual + Kokoro Audio Build")
build_results = await parallel(["visual", "audio"], lambda track: agent(
    f"""Build a bespoke 2D Motion Graphics engine for {slug} in {proj_dir} from {proj_dir}/storyboard.md & {proj_dir}/{slug}_score.js (use bughunter_reel ONLY for ReactDOM.flushSync / window.setRenderTime(t) hook compatibility):
- BESPOKE STAGING & CRAFT: Unique palette/type/rigs for {topic}. Upright, balanced After Effects staging in 1080x1920 (no crooked rotateX/rotateY corner tilts, no empty vertical voids, no tiny stick figures, zero emojis). >=80px safe margins, scale <=1.12x, distinct scene visuals per scene, layered SVG/UI depth, real assets if in ./assets/.
- MOTION & BEAT-SYNC (NO DANCING, NO SLOW-MO BADGE): Import BPM, BEAT_SEC, SCORE; `const currentBeat = Math.floor(t / BEAT_SEC)`. Trigger cuts, fly-ins, alternating `translateX(+-40px)`, and `filter:blur(8px)` (80ms at `motionBlur:true`) from SCORE[n].t only. Smooth `cubicInOut`/spring glides + continuous secondary motion; NEVER bounce/dance stage/headlines on beat; NO slow-mo/real-speed badge.
- ACCURACY: Code/numbers/diagrams must match storyboard.md.
Write {proj_dir}/{js_file} & {proj_dir}/{html_file} (window.setRenderTime(t) via ReactDOM.flushSync, ?render=1&t=...)."""
    if track == "visual" else
    f"""Build & run Kokoro-82M + Pure NumPy Causal FFT DSP audio for {slug} in {proj_dir}:
Read {proj_dir}/storyboard.md & {proj_dir}/{slug}_score.js (ref: bughunter_reel/generate_bughunter_audio.py).
Write {proj_dir}/{audio_py}:
- /home/alvee/.tts-venv/bin/python + kokoro_onnx (/home/alvee/.local/share/kokoro_models/kokoro-v1.0.onnx & voices-v1.0.bin)
- Voice `af_heart` speed 0.96-0.98 (never >1.02x, no tanh distortion/atempo>1.06). Line #1 MUST start with "Do you know how <subject> works/runs?" + crisp definition. Clear stale VO cache; ZERO VO overlap (`end_t <= next_start_t - 0.25s`).
- UNIQUE MUSIC & DETAILED ACTION-MATCHED SFX: Synthesize a fresh score with a DIFFERENT BPM, key/scale, and synth timbres for this video (NEVER reuse generic loops), ducked under VO. Derive all timestamps from SCORE_DATA. Fire camera zoom/pan whooshes on every SCORE transition + detailed tactile UI/mechanical/riser/impact SFX on every small animation.
- Pure NumPy causal FFT DSP (lp2/hp2/bp2, zero scipy), master via ffmpeg `loudnorm=I=-14:TP=-1.5:LRA=11` to {proj_dir}/{audio_file} ({duration:.1f}s).
Run `/home/alvee/.tts-venv/bin/python {proj_dir}/{audio_py}` and verify with ffprobe.""",
    schema={"type": "string"},
    role="2D Visual Director" if track == "visual" else "2D Audio & DSP Director",
))
for r in build_results:
    log(r[:180])

phase("3. Relentless 7-Pillar QA Loop (Never Stop Until 10/10)")
qa = agent(
    f"""Adversarial 7-Pillar QA Inspector for {proj_dir}. Read {proj_dir}/storyboard.md and inspect EVERY PNG in qa_report.json via read_file.
Require 10/10 on all 7 pillars: viewport_no_overzoom (inspect EVERY keyframe PNG: >=80px safe margins, scale <=1.12x, zero empty void, no clipping, no slow-mo badge), transitions (smooth easing, no dancing/ghosts), animation_fluidity (continuous motion, no static slides), asset_craft (distinct individually crafted scenes/UI/SVGs per scene — NEVER zooming in/out of one static layout, proper prop/character placement, zero deformed parts or emojis), scientific_accuracy (facts/code match storyboard), audio_sync (VO opens with 'Do you know how [subject] works/runs?' hook + definition, zero VO overlap, unique music/synth/SFX per video), beat_sync_montage (SCORE-locked cuts/motionBlur).""",
    schema=QA_SCHEMA,
    role="2D Quality King QA",
)

passed = False
for round_idx in range(1, max_rounds + 1):
    log(f"--- 2D QA Round {round_idx}/{max_rounds} ---")
    rc, probe_out = await run_sh(
        f"python3 '{qa_probe}' '{proj_dir}' '{html_file}' '{audio_file}' {duration} 12",
        check=False,
    )
    probe_ok = (rc == 0)

    report_path = f"/tmp/qa_{slug}/qa_report.json"
    audit = await qa(
        f"""Round {round_idx}: Read {report_path} AND inspect EVERY PNG in /tmp/qa_{slug}/ via read_file. probe_ok={probe_ok}.
Reject (approved=False) immediately if ANY PNG has: (1) empty vertical/top/center void, (2) deformed/floating/clipped props or characters, (3) over-zoomed framing (scale >1.12x or <80px margin), (4) consecutive scenes reusing one static layout, or (5) missing VO hook/unique SFX.
Approve ONLY when min_scene_score==10, all 7 pillar_scores==10, and probe_ok==True.""",
        QA_SCHEMA,
    )
    log(f"QA R{round_idx}: approved={audit['approved']} min={audit['min_scene_score']} pillars={audit['pillar_scores']} blockers={len(audit['blockers'])}")

    all_tens = all(v >= 10 for v in audit["pillar_scores"].values())
    if audit["approved"] and audit["min_scene_score"] >= 10 and all_tens and probe_ok:
        passed = True
        break

    fix_tasks = ["visual"] + (["audio"] if audit.get("audio_needs_fix") else [])
    fix_list = "\n".join(f"- {b}" for b in audit["blockers"]) or probe_out[-1200:]
    await parallel(fix_tasks, lambda target: agent(
        f"""Fix EVERY audio/SFX/VO defect from Round {round_idx} in {proj_dir}/{audio_py} and re-run `/home/alvee/.tts-venv/bin/python {proj_dir}/{audio_py}`:
Pillars: {audit['pillar_scores']}
{fix_list}"""
        if target == "audio" else
        f"""Fix EVERY 7-pillar visual/framing/prop defect from Round {round_idx} in {proj_dir}/{js_file} & {html_file} (keep audio untouched):
Pillars: {audit['pillar_scores']}
{fix_list}""",
        schema={"type": "string"},
        role=f"2D Fixer R{round_idx} ({target})",
    ))

if not passed:
    raise RuntimeError(f"2D QA did not reach 10/10 across all 7 pillars within {max_rounds} rounds for {slug}")

phase("4. GPU Render (RTX 3050 NVENC)")
if render_mp4:
    _, render_out = await run_sh(
        f"python3 '{proj_dir}/render_{slug}.py' && ffprobe -v quiet -show_entries format=duration,size -of default=nw=1 '{out_mp4}'"
    )
    log(render_out)
    result = {"status": "rendered", "mp4": out_mp4}
else:
    result = {"status": "qa_approved_not_rendered", "project_dir": proj_dir}

result
