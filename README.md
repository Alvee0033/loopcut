<p align="center">
  <img src="postiz_studio/apps/frontend/public/loopcut-logo.png" alt="LoopCut Logo" width="260" />
</p>

<h1 align="center">LoopCut — Autonomous AI Video Studio &amp; Multi-Channel Auto-Publisher</h1>

<p align="center">
  <strong>End-to-end 2D &amp; 3D Three.js explainer video generation, Kokoro-82M + NumPy DSP audio synthesis, adversarial 7-pillar QA, GPU NVENC rendering, and automated multi-platform publishing.</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Engine-Three.js%20WebGL-blueviolet" alt="Three.js" />
  <img src="https://img.shields.io/badge/Voice-Kokoro--82M%20ONNX-emerald" alt="Kokoro-82M" />
  <img src="https://img.shields.io/badge/Render-RTX%20NVENC%201080x1920-orange" alt="NVENC" />
  <img src="https://img.shields.io/badge/Platform-Next.js%20%2B%20NestJS%20%2B%20Temporal-blue" alt="Stack" />
</p>

---

## Overview

**LoopCut** is a full-stack autonomous video studio that researches trending topics, writes beat-synced storyboards, generates custom 3D mechanical/scientific scenes and 2D motion-graphics reels, synthesizes unique music & foley SFX, verifies every frame through a multi-agent 7-pillar QA loop, renders `1080×1920` MP4s on GPU, and auto-publishes with SEO-optimized captions to **X**, **Instagram**, and **Facebook**.

---

## Architecture

| Component | Path | Purpose |
| :--- | :--- | :--- |
| **LoopCut Web Studio** | `postiz_studio/` | Next.js + NestJS + PostgreSQL + Redis + Temporal dashboard for creating 2D/3D videos, managing multiple independent automations, and OAuth social publishing |
| **3D Explainer Engine** | `3d_explainers/shared/orchestrate_3d.py` | Multi-agent Three.js 3D mechanical/scientific explainer pipeline (`dot_matrix_3d`, `cinematic_3d`, `blueprint_3d`, `isometric_3d`) |
| **2D Motion Graphics Engine** | `2d_motiongraphics/shared/orchestrate_2d.py` | Multi-agent Three.js OrthographicCamera + React + SVG + GLSL shader pipeline (`after_effects`, `dot_matrix`, `retro_crt`, `hud_telemetry`, `minimal_vector`, `pixel_art`) |
| **Visual & WebGL QA Probe** | `2d_motiongraphics/shared/qa_probe.py` | Playwright Chromium `1080×1920` keyframe capture, motion-liveness, over-zoom, and empty-void detection |
| **Local GPU Video Worker** | `auto_publisher/worker.py` | Polls LoopCut jobs, runs trend research, launches `/2d-explainer` or `/3d-explainer`, normalizes MP4, and uploads |
| **Fast VPS Deploy** | `auto_publisher/fast_deploy.sh` | Incremental Docker build & zero-`pnpm-install` deployment to production VPS |

---

## Core Production Standards

- **Individually Crafted Scenes (Rule #1)**: Every requested scene (`sceneCount`) builds its own dedicated 3D sub-assembly/environment or 2D visual rig (never zooming in/out of one static model).
- **Zero Over-Zoom & Safe Framing**:
  - **3D**: Main camera `dist` clamped to `1.8x–2.8x` bounding radius (`fov` `42°–52°`), hero framed inside `y = 400..1440`, `x = 80..1000`, with bottom-up `setViewport`/`setScissor` coordinates for split-screen cutaways.
  - **2D**: Camera scale `<= 1.12x` with `>= 80px` safe margins.
- **Dot Matrix 3D (`dot_matrix_3d`)**: Full solid 3-band toon-shaded 3D models (`MeshToonMaterial` + `#07090D` `BackSide` ink outlines + studio environment) rendered through a screen-space CRT Dot-Matrix Halftone `ShaderPass`.
- **Voiceover & Unique Audio/SFX**:
  - Kokoro-82M (`af_heart`, speed `0.95–0.98`), zero VO overlap, opening with a direct curiosity hook (*"Do you know how `<subject>` works/runs?"* + definition).
  - Pure NumPy causal FFT DSP (`lp2`, `hp2`, `bp2`) synthesizing a unique BPM, musical key/scale, synth timbres, and frame-locked foley SFX per video from `<slug>_score.js`.
- **Adversarial 7-Pillar QA Gate**: Loops until every scene scores `10/10` across viewport framing, transitions, kinematics, asset craft, scientific accuracy, audio sync, and beat-sync montage before `h264_nvenc` MP4 rendering.

---

## Setup & Deployment

### 1. Start the LoopCut Web Stack (Docker Compose)
```bash
cd postiz_studio
cp .env.example .env   # Configure DB, JWT_SECRET, FRONTEND_URL, NEXT_PUBLIC_BACKEND_URL & OAuth credentials
docker compose up -d
```

### 2. Run the Local GPU Video Worker (`worker.py`)
Requirements: Python 3.12+, Playwright + Chromium, FFmpeg (with `h264_nvenc`), and Kokoro-82M ONNX models.
```bash
cd auto_publisher
python3 worker.py
```

### 3. Fast Incremental VPS Deploy
```bash
./auto_publisher/fast_deploy.sh root@<VPS_IP>
```
