# Video Studio — Autonomous 2D & 3D Explainer Production + Auto-Publisher

End-to-end automated video production and social publishing studio combining **Three.js WebGL 2D/3D explainer generation**, **Kokoro-82M + NumPy DSP audio synthesis**, an **adversarial 7-pillar Antigravity QA loop**, **GPU (`h264_nvenc`) rendering**, and **Postiz Studio multi-channel scheduling & auto-posting**.

---

## Architecture

| Component | Path | Purpose |
| :--- | :--- | :--- |
| **3D Explainer Pipeline** | `3d_explainers/shared/orchestrate_3d.py` | Multi-agent 3D Three.js + HUD + Kokoro-82M + 7-Pillar QA + NVENC render workflow |
| **2D Motion Graphics Pipeline** | `2d_motiongraphics/shared/orchestrate_2d.py` | Multi-agent 2D After Effects / SVG / GLSL shader + Kokoro-82M + 7-Pillar QA + NVENC render workflow |
| **Visual & WebGL QA Probe** | `2d_motiongraphics/shared/qa_probe.py` | Playwright Chromium `1080×1920` keyframe capture, motion-liveness, over-zoom, and empty-void detection |
| **Local RTX 3050 Worker** | `auto_publisher/worker.py` | Polls Postiz Studio jobs, runs trend research, launches `/2d-explainer` or `/3d-explainer`, normalizes MP4, and uploads |
| **Fast VPS Deploy** | `auto_publisher/fast_deploy.sh` | Incremental Docker build & zero-`pnpm-install` deployment to production VPS |
| **Postiz Studio App** | `postiz_studio/` | Customized NestJS + Next.js Studio UI, multi-automation scheduler, OAuth social integrations (Instagram, Facebook, X) |

---

## Core Production Standards

- **Rule #1 — Individually Crafted Scenes**: Every requested scene (`sceneCount`) builds its own dedicated 3D sub-assembly/environment or 2D visual rig (never zooming in/out of a single static model/layout).
- **Zero Over-Zoom & Safe Framing**:
  - **3D**: Main camera `dist` clamped to `1.8x–2.8x` bounding radius (`fov` `42°–52°`), hero framed inside `y = 400..1440`, `x = 80..1000`, with bottom-up `setViewport`/`setScissor` coordinates for split-screen cutaways.
  - **2D**: Camera scale `<= 1.12x` with `>= 80px` safe margins.
- **Dot Matrix 3D (`dot_matrix_3d`)**: Full solid 3-band toon-shaded 3D models (`MeshToonMaterial` + `#07090D` `BackSide` ink outlines + studio environment) rendered through a screen-space CRT Dot-Matrix Halftone `ShaderPass`.
- **Voiceover & Unique Audio/SFX**:
  - Kokoro-82M (`af_heart`, speed `0.95–0.98`), zero VO overlap, opening with a direct curiosity hook (*"Do you know how `<subject>` works/runs?"* + definition).
  - Pure NumPy causal FFT DSP (`lp2`, `hp2`, `bp2`) synthesizing a unique BPM, musical key/scale, synth timbres, and frame-locked foley SFX per video from `<slug>_score.js`.
- **Adversarial 7-Pillar QA Gate**: Loops until every scene scores `10/10` across viewport framing, transitions, kinematics, asset craft, scientific accuracy, audio sync, and beat-sync montage before `h264_nvenc` MP4 rendering.

---

## Quick Start

### 1. Local Video Worker (`systemd` user service)
```bash
systemctl --user status antigravity-video-worker.service
journalctl --user -u antigravity-video-worker -f
```

### 2. Run a 2D or 3D Explainer Workflow Manually
```bash
# 3D Explainer
python3 3d_explainers/shared/render_template.py <slug>

# QA Keyframe Probe
python3 2d_motiongraphics/shared/qa_probe.py <project_dir> preview_<slug>.html <audio_file> <duration> 12
```

### 3. Deploy Postiz Studio Updates to VPS
```bash
./auto_publisher/fast_deploy.sh root@<VPS_IP>
```
