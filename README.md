<p align="center">
  <img src="loopcut_studio/apps/frontend/public/loopcut-logo.png" alt="LoopCut Logo" width="260" />
</p>

<h1 align="center">LoopCut — Autonomous AI Video Studio &amp; Multi-Channel Auto-Publisher</h1>

<p align="center">
  <strong>End-to-end 2D &amp; 3D Three.js explainer video generation, Kokoro-82M + NumPy DSP audio synthesis, adversarial 7-pillar QA, GPU NVENC rendering, and automated multi-platform publishing.</strong>
</p>

<p align="center">
  <img src="https://img.shields.io/badge/Engine-Three.js%20WebGL-blueviolet" alt="Three.js" />
  <img src="https://img.shields.io/badge/Voice-Kokoro--82M%20ONNX-emerald" alt="Kokoro-82M" />
  <img src="https://img.shields.io/badge/Render-RTX%20NVENC%201080x1920-orange" alt="NVENC" />
  <img src="https://img.shields.io/badge/Stack-Next.js%20%2B%20NestJS%20%2B%20Temporal-blue" alt="Stack" />
</p>

---

## Screenshots

### Video Studio — Create & Presets
<p align="center">
  <img src="docs/screenshots/studio_create.png" alt="LoopCut Studio Create" width="100%" />
</p>

### Multi-Automation Scheduler
<p align="center">
  <img src="docs/screenshots/studio_automation.png" alt="LoopCut Automations" width="100%" />
</p>

### Studio History & Render Outputs
<p align="center">
  <img src="docs/screenshots/studio_history.png" alt="LoopCut Studio History" width="100%" />
</p>

### Media Library, Calendar & Analytics
| Media Library | Calendar & Launches | Analytics |
| :---: | :---: | :---: |
| <img src="docs/screenshots/media_library.png" alt="Media Library" width="100%" /> | <img src="docs/screenshots/calendar_launches.png" alt="Calendar & Launches" width="100%" /> | <img src="docs/screenshots/analytics.png" alt="Analytics" width="100%" /> |

### Visual Style Showcase
| Dot Matrix 3D | Cinematic 3D | After Effects 2D |
| :---: | :---: | :---: |
| <img src="docs/screenshots/dot_matrix_3d.png" alt="Dot Matrix 3D" width="240" /> | <img src="docs/screenshots/cinematic_3d.png" alt="Cinematic 3D" width="240" /> | <img src="docs/screenshots/after_effects.png" alt="After Effects 2D" width="240" /> |

---

## Repository Structure

```text
loopcut/
├── loopcut_studio/         # LoopCut Web App (Next.js frontend, NestJS backend, Temporal orchestrator)
├── 3d_explainers/          # 3D Explainer orchestrator, templates & projects
├── 2d_motiongraphics/      # 2D Motion Graphics orchestrator, QA probe & projects
├── auto_publisher/         # Local GPU worker (worker.py), docker-compose & fast_deploy.sh
├── docs/screenshots/       # UI & style showcase screenshots
└── README.md
```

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
cd loopcut_studio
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
