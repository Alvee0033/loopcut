"""
Multi-Agent 3D Automobile & Machine Explainer Orchestration Engine (run_workflow script).
Enforces 7 strict QA pillars (viewport/no over-zoom, smooth transitions, mechanical kinematics,
Retro-Technical Cel-Shaded Studio assets, scientifically accurate engineering models,
Kokoro + DSP sync, BEAT-SYNC MONTAGE ACCURACY).
Loops relentlessly until EVERY scene scores 10/10 across all 7 pillars.

Beat-Sync Architecture: Every project has its own <slug>_score.js with BPM, BEAT_SEC,
and SCORE[] array. BOTH Three.js renderer AND Python DSP audio derive ALL timestamps
from this single file. Camera orbits/cuts, telemetry jumps, motion blur flashes,
kicks/snares/SFX are computed from SCORE[n].t = (bar-1)*BAR_SEC + (beat-1)*BEAT_SEC.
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

proj_dir = f"/home/alvee/Desktop/video_studio/3d_explainers/projects/{slug}"
html_file = f"preview_{slug}.html"
js_file = f"{slug}_react.js"
audio_file = f"{slug}_full_audio.m4a"
audio_py = f"gen_audio_{slug}.py"
qa_probe = "/home/alvee/Desktop/video_studio/3d_explainers/shared/qa_probe.py"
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
                "animation_kinematics": {"type": "integer"},
                "cel_shaded_studio_assets": {"type": "integer"},
                "scientific_accuracy": {"type": "integer"},
                "hud_audio_sync": {"type": "integer"},
                "beat_sync_montage": {"type": "integer"},
            },
            "required": [
                "viewport_no_overzoom", "transitions", "animation_kinematics",
                "cel_shaded_studio_assets", "scientific_accuracy", "hud_audio_sync", "beat_sync_montage"
            ],
        },
        "audio_needs_fix": {"type": "boolean"},
        "summary": {"type": "string"},
        "blockers": {"type": "array", "items": {"type": "string"}},
    },
    "required": ["approved", "min_scene_score", "pillar_scores", "audio_needs_fix", "summary", "blockers"],
}

phase("1. Scientific & Mechanical Spec Verification + Beat-Sync Score Scaffold")
await run_sh(f"[ -d '{proj_dir}' ] || vid new-3d '{slug}'")

# --- Beat-Sync Score Scaffold ---
score_file = f"{proj_dir}/{slug}_score.js"
score_template = "/home/alvee/Desktop/video_studio/3d_explainers/shared/score_template.js"
await run_sh(f"[ -f '{score_file}' ] || cp '{score_template}' '{score_file}'", check=False)
log(f"Beat-sync score ready: {score_file}")

spec_summary = await agent(
    f"""Lock scientifically & mechanically accurate specs for {duration:.0f}s (1080x1920) 3D Explainer: {topic}
Dir: {proj_dir} | Notes: {notes} | Style ref: /home/alvee/Desktop/video_studio/3d_explainers/projects/porsche_pdk/
Beat-Sync SCORE: Read/customize {proj_dir}/{slug}_score.js. Every camera orbit/cut lands on SCORE[n].t, motionBlur:true triggers canvas flash, HUD jumps on beat, audio SFX derives from SCORE_DATA.
Write {proj_dir}/research/specs.md:
- Exact physics/engineering numbers (bore/stroke/ratios, firing order/crankpin angles, inverse gear ratios, cam/valve timing, thermo states)
- 12 scenes (or exact sceneCount from Notes) summing to {duration:.0f}s mapped to SCORE beats, EACH scene individually crafted with its own dedicated 3D sub-assembly/environment (NEVER zooming in/out of 1 static model), safe-framed (dist 1.8x-2.8x, hero fits y=400..1440, zero over-zoom/slicing), smooth cutaway kinematics
- 12 punchy Kokoro VO lines (non-overlapping): Line #1 MUST open with a direct curiosity hook question ("Do you know how <subject> works?" or "Do you know how <subject> runs?") followed by a crisp 1-sentence definition. Plus firing Hz `(RPM/60)*(cylinders/2)` + unique BPM/key/synth & detailed action-matched SFX cues.""",
    schema={"type": "string"},
    role="Scientific, Mechanical & Beat-Sync Spec Researcher",
)
log(f"Specs ready: {spec_summary[:200]}")

phase("2. Parallel Cel-Shaded 3D Studio Scene + Kokoro Mechanical Audio")
build_results = await parallel(["3d_scene", "audio"], lambda track: agent(
    f"""Build Three.js r158 3D Explainer & HUD for {slug} in {proj_dir} from {proj_dir}/research/specs.md & {proj_dir}/{slug}_score.js:
- VISUALS & STAGING: Honor the exact Visual Style in Notes (for `dot_matrix_3d`: full solid cel-shaded 3D models + #07090D BackSide outlines + studio environment passed through a screen-space CRT Dot-Matrix Halftone ShaderPass — NEVER floating point-cloud dots!). Build EVERY scene as its own individually crafted scene with distinct detailed 3D models/sub-assemblies and clean prop placement (zero deformed, floating, or intersecting parts).
- FRAMING & SPLIT-SCREEN Y-AXIS LAW: Keep main camera `dist` at `1.8x–2.8x` bounding radius (`fov` `42°–52°`) so hero fits `y=400..1440, x=80..1000` with zero over-zoom or clipping. CRITICAL: Three.js `setViewport`/`setScissor` uses BOTTOM-UP Y (`y=0` is bottom): in split-screen, main view MUST render in upper half (`y = Math.floor(H*0.42)` to `H`) and macro view in lower half (`0` to `Math.floor(H*0.42)`) — NEVER leave the top half as an empty dark void with floating callouts!
- MOTION & MINIMAL BESPOKE HUD: Damped spline transitions & continuous RPM kinematics; land cuts/HUD jumps/motionBlur on SCORE[n].t; NO dancing camera/HUD bounce, NO slow-mo/real-speed badge. Every 3D pointer callout MUST project to a real visible 3D part.
- KINEMATICS LAW: External meshing gears have opposite signs `ω_driven = -ω_driver * (Z_driver / Z_driven)`, 3-shaft alternating `(+,-,+)`, wrap cylinders in parent `THREE.Group` and spin `.rotation.z` (never rotate.x + rotate.z on same Mesh). Zero intersecting solids.
Write {proj_dir}/{js_file} & {proj_dir}/{html_file} (window.setRenderTime(t) via ReactDOM.flushSync, ?render=1&t=...)."""
    if track == "3d_scene" else
    f"""Build & run Kokoro-82M + Pure NumPy Causal FFT DSP audio for {slug} in {proj_dir}:
Read {proj_dir}/research/specs.md & {proj_dir}/{slug}_score.js (refs: porsche_pdk/generate_pdk_audio.py, bughunter_reel/generate_bughunter_audio.py).
Write {proj_dir}/{audio_py}:
- /home/alvee/.tts-venv/bin/python + kokoro_onnx (/home/alvee/.local/share/kokoro_models/kokoro-v1.0.onnx & voices-v1.0.bin)
- Voice `af_heart` speed 0.96-0.98 (never >1.02x, no tanh distortion/atempo>1.06, no edge-tts). Line #1 MUST start with "Do you know how <subject> works/runs?" + crisp definition. Clear stale VO cache; ZERO VO overlap (`end_t <= next_start_t - 0.25s`).
- UNIQUE MUSIC & DETAILED SFX: Synthesize a fresh musical score with a DIFFERENT BPM, key/scale, and synth timbres for this video (NEVER reuse generic loops/presets), ducked -4.5 dB under VO. Add crisp, detailed foley SFX (`add_cam_whoosh` on every cut + hydraulic/gear/turbine/spark/valve/riser/impact/lock chimes) frame-locked to every small motion in SCORE_DATA.
- Pure NumPy causal FFT DSP (lp2/hp2/bp2, zero scipy), master via ffmpeg `loudnorm=I=-14:TP=-1.0:LRA=9` to {proj_dir}/{audio_file} ({duration:.1f}s).
Run `/home/alvee/.tts-venv/bin/python {proj_dir}/{audio_py}` and verify with ffprobe.""",
    schema={"type": "string"},
    role="3D PBR Artist & Kinematics Director" if track == "3d_scene" else "3D Audio & Engine DSP Director",
))
for r in build_results:
    log(r[:180])

phase("3. Relentless 7-Pillar 3D QA Loop (Never Stop Until 10/10)")
qa = agent(
    f"""Adversarial 7-Pillar QA Inspector for {proj_dir}. Cross-check specs.md, {js_file}, and EVERY PNG in /tmp/qa_{slug}/ via read_file.
Require 10/10 on all 7 pillars: viewport_no_overzoom (inspect EVERY keyframe PNG: zero empty top/center void, correct bottom-up setViewport/setScissor split-screen, dist 1.8x-2.8x, y=400..1440, no HUD collision/slow-mo badge), transitions (smooth glides, no dancing/flashes), animation_kinematics (continuous motion, valid Group spins), cel_shaded_studio_assets (distinct individually crafted 3D scenes & models per scene — NEVER zooming in/out of one model, proper prop placement, zero deformed/floating parts, no callouts pointing at empty space), scientific_accuracy (meshing signs/ratios/no clipping), hud_audio_sync (0 errors, VO opens with 'Do you know how [subject] works/runs?' hook + definition, zero VO overlap, unique music/synth/SFX per video), beat_sync_montage (SCORE-locked cuts/motionBlur).""",
    schema=QA_SCHEMA,
    role="3D Quality King QA",
)

passed = False
for round_idx in range(1, max_rounds + 1):
    log(f"--- 3D QA Round {round_idx}/{max_rounds} ---")
    rc, probe_out = await run_sh(
        f"python3 '{qa_probe}' '{proj_dir}' '{html_file}' '{audio_file}' {duration} 12",
        check=False,
    )
    probe_ok = (rc == 0)

    report_path = f"/tmp/qa_{slug}/qa_report.json"
    audit = await qa(
        f"""Round {round_idx}: Read {report_path}, inspect EVERY PNG in /tmp/qa_{slug}/ via read_file, and verify {js_file} + {audio_py} vs specs.md. probe_ok={probe_ok}.
Reject (approved=False) immediately if ANY PNG has: (1) empty top/center void or broken split-screen viewport, (2) callouts pointing at empty space, (3) deformed/floating/intersecting props, (4) over-zoomed/clipped framing, (5) consecutive scenes reusing the same single model, or (6) missing VO hook/unique SFX.
Approve ONLY when min_scene_score==10, all 7 pillar_scores==10, and probe_ok==True.""",
        QA_SCHEMA,
    )
    log(f"3D QA R{round_idx}: approved={audit['approved']} min={audit['min_scene_score']} pillars={audit['pillar_scores']} blockers={len(audit['blockers'])}")

    all_tens = all(v >= 10 for v in audit["pillar_scores"].values())
    if audit["approved"] and audit["min_scene_score"] >= 10 and all_tens and probe_ok:
        passed = True
        break

    fix_tasks = ["3d_scene"] + (["audio"] if audit.get("audio_needs_fix") else [])
    fix_list = "\n".join(f"- {b}" for b in audit["blockers"]) or probe_out[-1200:]
    await parallel(fix_tasks, lambda target: agent(
        f"""Fix EVERY audio/SFX/VO defect from Round {round_idx} in {proj_dir}/{audio_py} and re-run `/home/alvee/.tts-venv/bin/python {proj_dir}/{audio_py}`:
Pillars: {audit['pillar_scores']}
{fix_list}"""
        if target == "audio" else
        f"""Fix EVERY 7-pillar visual/viewport/prop/kinematics defect from Round {round_idx} in {proj_dir}/{js_file} & {html_file} (keep audio untouched):
Pillars: {audit['pillar_scores']}
{fix_list}""",
        schema={"type": "string"},
        role=f"3D Fixer R{round_idx} ({target})",
    ))

if not passed:
    raise RuntimeError(f"3D QA did not reach 10/10 across all 7 pillars within {max_rounds} rounds for {slug}")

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
