# LoopCut — Autonomous AI Video Studio & Multi-Channel Auto-Publisher

**LoopCut** is a full-stack autonomous video production and social publishing platform combining:
- **LoopCut Web Studio (`postiz_studio/`)**: Next.js + NestJS + PostgreSQL + Redis + Temporal dashboard for creating 2D/3D explainer videos, managing multiple independent automations, connecting X / Instagram / Facebook via OAuth, and auto-publishing with SEO captions.
- **3D Explainer Engine (`3d_explainers/`)**: Three.js WebGL 3D mechanical/scientific explainers (including `dot_matrix_3d` toon-shaded + CRT halftone `ShaderPass`, `cinematic_3d`, `blueprint_3d`, `isometric_3d`) with Kokoro-82M voiceover & custom NumPy DSP synth/SFX.
- **2D Motion Graphics Engine (`2d_motiongraphics/`)**: Three.js OrthographicCamera + React + SVG + GLSL shaders (`after_effects`, `dot_matrix`, `retro_crt`, `hud_telemetry`, `minimal_vector`, `pixel_art`) with GSAP beat-synced choreography.
- **Adversarial 7-Pillar QA & Local GPU Worker (`auto_publisher/`)**: Automated Playwright `1080×1920` keyframe probe (`qa_probe.py`), 10/10 multi-agent QA loop (`orchestrate_3d.py` / `orchestrate_2d.py`), and `h264_nvenc` GPU rendering worker (`worker.py`).

---

## Repository Structure

```text
loopcut/
├── postiz_studio/          # LoopCut Web App (Next.js frontend, NestJS backend, Temporal orchestrator)
├── 3d_explainers/          # 3D Explainer orchestrator, templates & projects
├── 2d_motiongraphics/      # 2D Motion Graphics orchestrator, QA probe & projects
├── auto_publisher/         # Local GPU worker (worker.py), docker-compose & fast_deploy.sh
└── README.md
```

---

## Core Production Standards

- **Individually Crafted Scenes (Rule #1)**: Every requested scene (`sceneCount`) builds its own dedicated 3D sub-assembly/environment or 2D visual rig (never zooming in/out of one static model).
- **Zero Over-Zoom & Safe Framing**:
  - **3D**: Main camera `dist` clamped to `1.8x–2.8x` bounding radius (`fov` `42°–52°`), hero framed inside `y = 400..1440`, `x = 80..1000`, with bottom-up `setViewport`/`setScissor` coordinates for split-screen cutaways.
  - **2D**: Camera scale `<= 1.12x` with `>= 80px` safe margins.
- **Voiceover & Unique Audio/SFX**:
  - Kokoro-82M (`af_heart`, speed `0.95–0.98`), zero VO overlap, opening with a direct curiosity hook (*"Do you know how `<subject>` works/runs?"* + definition).
  - Pure NumPy causal FFT DSP (`lp2`, `hp2`, `bp2`) synthesizing a unique BPM, musical key/scale, synth timbres, and frame-locked foley SFX per video from `<slug>_score.js`.
- **Adversarial 7-Pillar QA Gate**: Loops until every scene scores `10/10` across viewport framing, transitions, kinematics, asset craft, scientific accuracy, audio sync, and beat-sync montage before `h264_nvenc` MP4 rendering.

---

## Setup & Deployment

### 1. Start the LoopCut Server Stack (Docker Compose)
```bash
cd postiz_studio
cp .env.example .env   # Fill in your DB, JWT_SECRET, FRONTEND_URL, NEXT_PUBLIC_BACKEND_URL & OAuth keys
docker compose up -d
```

### 2. Run the Local GPU Video Worker (`worker.py`)
Requirements: Python 3.12+, Playwright + Chromium, FFmpeg (with `h264_nvenc`), and Kokoro-82M ONNX models (`/home/alvee/.local/share/kokoro_models/`).
```bash
cd auto_publisher
python3 worker.py
```

### 3. Fast Incremental VPS Deploy
```bash
./auto_publisher/fast_deploy.sh root@<VPS_IP>
```
