# Turbofan Jet Engine — Locked Engineering & Production Specs (60s, 1080x1920)

> **Reference Architecture**: High-Bypass Twin-Spool Axial Turbofan (CFM LEAP-1B / GEnx-class representative commercial turbofan, Sea-Level Static ISA Takeoff Rating).
> **Visual Style**: `blueprint_colored_3d` (Three.js r158 ES module + `EffectComposer` + `UnrealBloomPass` ~0.28 + `SMAAPass` + `OutputPass` + GSAP 3.12.5 + `InstancedMesh` particles).
> **Audio Mode**: `VOICEOVER: OFF` (zero spoken narration / zero Kokoro VO / zero TTS) | `BACKGROUND MUSIC: ON` | `SFX: ON (INTENSE)`.

---

## 1. Locked Physics, Kinematics & Thermodynamic Numbers

### 1.1 Overall Engine Parameters (Sea-Level Static, ISA: $T_0 = 288.15\text{ K}$, $P_0 = 101.325\text{ kPa}$)
| Parameter | Locked Value | Notes |
|---|---|---|
| **Configuration** | Twin-Spool High-Bypass Axial Turbofan | Direct-drive N1 & N2 coaxial counter-rotating spools |
| **Bypass Ratio (BPR)** | **9.0 : 1** | $\dot{m}_{bypass} = 405\text{ kg/s}$ (90%), $\dot{m}_{core} = 45\text{ kg/s}$ (10%) |
| **Total Intake Mass Flow ($\dot{m}_{total}$)** | **450 kg/s** | At max takeoff thrust |
| **Overall Pressure Ratio (OPR)** | **40.0 : 1** | $P_3 / P_2 = 40.0$ ($P_3 = 4,053\text{ kPa} = 40.0\text{ bar}$) |
| **Max Takeoff Thrust ($F_N$)** | **125 kN (28,100 lbf)** | Bypass: **103 kN (82.4%)** + Core: **22 kN (17.6%)** |
| **Fuel Flow ($\dot{m}_{fuel}$, Jet-A1)** | **1.08 kg/s** | LHV = $43.2\text{ MJ/kg}$, overall AFR $\approx 41.7:1$, TSFC = $8.64\text{ g/(kN}\cdot\text{s)}$ |
| **Overall Dimensions (3D Hero)** | **Length 3.40 m, Nacelle OD 2.04 m** | Fan tip diameter $D_{fan} = 1.76\text{ m}$ (69.4 in), hub-to-tip ratio $0.30$ |

### 1.2 Twin-Spool Shaft Kinematics & Acoustic Frequencies
| Spool | Sub-Assemblies | Rotational Speed | Angular Velocity ($\omega$) | Shaft Freq ($f$) | Blade Passing Freq (BPF) |
|---|---|---|---|---|---|
| **N1 (LP Spool — Inner Shaft)** | 1-Stage Fan (18 blades) + 3-Stage LPC + 5-Stage LPT | **3,200 RPM** (CW, $+Z$) | $335.10\text{ rad/s}$ | **53.33 Hz** | Fan BPF: **960 Hz** ($53.33 \times 18$) |
| **N2 (HP Spool — Outer Hollow Shaft)** | 10-Stage HPC (36 stg-1 blades) + 2-Stage HPT (64 stg-1 blades) | **11,500 RPM** (CCW, $-Z$) | $1,204.28\text{ rad/s}$ | **191.67 Hz** | HPC BPF: **6,900 Hz**; HPT BPF: **12,267 Hz** |
| **Spool Speed Ratio ($N_2 / N_1$)** | Coaxial aerodynamic coupling | **3.594 : 1** | — | — | Visual render scale preserves exact `3.594:1` angular ratio |

- **Fan Tip Speed**: $U_{tip} = \pi \times 1.76 \times (3200 / 60) = \mathbf{294.9\text{ m/s}}$ (Mach $0.87$ at sea level).
- **Power Transfer**:
  - HPT $\rightarrow$ HPC (via N2 outer hollow shaft, OD $0.18\text{ m}$, ID $0.13\text{ m}$): **22.8 MW**.
  - LPT $\rightarrow$ Fan + LPC (via N1 inner shaft, OD $0.11\text{ m}$): **24.5 MW**.
- **Three.js Rigging Rule**: Every rotating assembly is wrapped in a parent `THREE.Group` with axial spin strictly on its local `Z` axis (`group.rotation.z += omega * dt`); never apply `rotate.x` + `rotate.z` on the same `Mesh`.

### 1.3 Brayton Cycle Thermodynamic Stations
| Station | Location | Pressure ($P$) | Temperature ($T$) | Velocity / Role |
|---|---|---|---|---|
| **0 / 2** | Ambient $\rightarrow$ Fan Face | **101.3 kPa** (1.00 bar) | **288 K** (15 °C) | $140\text{ m/s}$ intake suction |
| **13 / 19** | Fan Bypass Duct $\rightarrow$ Cold Nozzle | **157.0 kPa** (1.55 bar) | **332 K** (59 °C) | $V_{19} = \mathbf{305\text{ m/s}}$ $\rightarrow$ **103 kN** thrust |
| **25** | 3-Stage LPC Exit $\rightarrow$ HPC Inlet | **314.0 kPa** (3.10 bar) | **415 K** (142 °C) | Core pre-compression ($\pi_{fan,root \times LPC} = 3.10$) |
| **3** | 10-Stage HPC Exit $\rightarrow$ Diffuser | **4,053 kPa** (40.0 bar) | **875 K** (602 °C) | $\pi_{HPC} = 12.90$, OPR = **40.0 : 1** |
| **4** | Annular Combustor Exit (TIT) | **3,891 kPa** (38.4 bar) | **1,680 K** (1,407 °C) | 18 injectors, isobaric combustion (~4% $\Delta P$) |
| **45** | 2-Stage HPT Exit $\rightarrow$ LPT Inlet | **920 kPa** (9.08 bar) | **1,195 K** (922 °C) | 22.8 MW extracted for HPC |
| **5 / 9** | 5-Stage LPT Exit $\rightarrow$ Core Nozzle | **165 kPa** (1.63 bar) | **785 K** (512 °C) | $V_9 = \mathbf{490\text{ m/s}}$ $\rightarrow$ **22 kN** thrust |

---

## 2. Visual Style & Blueprint Colored 3D Render Directives

- **Renderer & Post-Processing**: Three.js r158 ES module, `renderer.localClippingEnabled = true`, `EffectComposer` with `RenderPass` $\rightarrow$ `UnrealBloomPass` (subtle strength `~0.28`, threshold `0.78`, radius `0.35`) $\rightarrow$ `SMAAPass` $\rightarrow$ `OutputPass`.
- **Backdrop**: Deep blueprint navy/slate engineering grid (`#0B1220` to `#111B2E`) with crisp cyan/slate grid lines (`#1E3A5F` / `#00E5FF` major ticks). **NO** toon/cel-shading, **NO** `BackSide` black ink outlines.
- **Subsystem Color Palette** (`MeshStandardMaterial`, satin-matte `roughness: 0.38–0.55`, `metalness: 0.25–0.65`, paired with `EdgesGeometry` dark/cyan edge-lines):
  - **Fan (18 blades + spinner)**: Ice-Cyan / Titanium (`#7DD3FC` / `#94A3B8`, roughness `0.38`, metalness `0.62`)
  - **LPC Booster (3 stages)**: Cobalt Blue (`#2563EB`, roughness `0.42`, metalness `0.55`)
  - **HPC (10 stages)**: Electric Indigo (`#6366F1`, roughness `0.40`, metalness `0.58`)
  - **Annular Combustor (18 nozzles + liner)**: Amber / Copper (`#F59E0B` / `#D97706`, roughness `0.45`, metalness `0.48`, subtle emissive `#FF6B00` on flame ring)
  - **HPT (2 stages)**: Coral-Orange (`#FB7185` / `#F97316`, roughness `0.40`, metalness `0.52`)
  - **LPT (5 stages)**: Teal (`#14B8A6`, roughness `0.42`, metalness `0.55`)
  - **Nacelle / Core Casing**: Slate-Navy (`#1E293B` / `#334155`, roughness `0.55`, metalness `0.30`, clipped via `THREE.Plane`)
- **Safe Framing (1080×1920 Portrait)**:
  - Top HUD title/phase bar: `y = 80..350`
  - **3D Hero Safe Zone**: `y = 390..1460` (zero over-zoom, zero viewport slicing)
  - Bottom live telemetry & Brayton bar: `y = 1500..1840`

---

## 3. 12-Scene Breakdown (60.000s = 32 Bars @ 128 BPM)

> **Important**: `VOICEOVER: OFF`. The 12 lines below are **kinetic on-screen HUD callout titles/subtitles** (NOT spoken VO), paired with **action-matched intense SFX** and **N1/N2 acoustic frequencies** synced to `turbofan_engine_score.js`.

| # | Scene ID | Time (`s`) | Dur (`s`) | Bars | Camera & Cutaway Kinematics | On-Screen HUD Callout (VO OFF) | Intense SFX & Acoustic Cues |
|---|---|---|---|---|---|---|---|
| **1** | `intro_wide` / `title_slam` / `cutaway_open` | `0.000–3.750` | `3.750` | 1–2 | Wide 3/4 orbit; title slam at `0.938s`; `THREE.Plane` nacelle cutaway slides open at `1.875s` | **HOW A TURBOFAN WORKS** — `9:1 BYPASS • 40:1 OPR • 125 kN` | `0.000` `whoosh_cinematic`, `0.938` `bass_boom`, `1.875` `cad_lock_impact`, `2.813` `pneumatic_hiss` |
| **2** | `fan_intake` | `3.750–7.500` | `3.750` | 3–4 | Front-3/4 macro on 18-blade Ice-Cyan Fan (`3,200 RPM`); `InstancedMesh` intake particles at $295\text{ m/s}$ tip speed | **1. WIDE-CHORD FAN** — `450 kg/s AIR • 3,200 RPM (960 Hz BPF)` | `3.750` `n1_spool_whine` (960 Hz harmonic), `5.625` `airflow_rush`, `6.563` `ui_pop` |
| **3** | `bypass_split` | `7.500–13.125` | `5.625` | 5–7 | Side clipping-plane section revealing flow splitter: 90% cold cyan bypass vs 10% core stream | **2. 9:1 BYPASS SPLIT** — `405 kg/s BYPASS (82% THRUST) vs 45 kg/s CORE` | `7.500` `whoosh_snap`, `9.375` `bypass_rush_deep`, `11.250` `snap` |
| **4** | `lpc_booster` | `13.125–16.875` | `3.750` | 8–9 | Macro on Cobalt 3-stage LPC on inner N1 shaft; core air compressed to `3.1 bar` | **3. LP COMPRESSOR (N1)** — `3 STAGES • 1.0 → 3.1 BAR • 142 °C` | `13.125` `compressor_click` (53.3 Hz pulse), `15.000` `mechanical_clunk` |
| **5** | `hpc_compression` | `16.875–22.500` | `5.625` | 10–12 | Macro sweep on Electric-Indigo 10-stage HPC (`11,500 RPM` CCW); shrinking annulus to `40:1 OPR` | **4. HP COMPRESSOR (N2)** — `10 STAGES • 11,500 RPM • 40.0 BAR / 602 °C` | `16.875` `n2_spool_whine` (6.9 kHz sheen), `18.750` `compressor_riser`, `20.625` `cad_lock_impact` |
| **6** | `combustor_ignition` | `22.500–28.125` | `5.625` | 13–15 | Amber/Copper Annular Combustor cutaway: 18 fuel nozzles, swirling flame ring + `UnrealBloomPass` | **5. ANNULAR COMBUSTOR** — `1.08 kg/s JET-A1 • 1,407 °C (1,680 K)` | `22.500` `combustor_ignite`, `24.375` `combustor_roar`, `26.250` `bass_boom` |
| **7** | `hpt_extraction` | `28.125–33.750` | `5.625` | 16–18 | Coral-Orange 2-stage HPT macro: $1,407^\circ\text{C}$ gas drives outer N2 hollow shaft (`22.8 MW`) | **6. HP TURBINE (N2)** — `2 STAGES • 22.8 MW → DRIVES HPC` | `28.125` `whoosh_snap`, `30.000` `n2_spool_whine`, `31.875` `snap` |
| **8** | `lpt_extraction` | `33.750–39.375` | `5.625` | 19–21 | Teal 5-stage LPT macro: gas expands to `512 °C`, driving inner N1 shaft (`24.5 MW`) | **7. LP TURBINE (N1)** — `5 STAGES • 24.5 MW → DRIVES FAN + LPC` | `33.750` `whoosh_cinematic`, `35.625` `n1_spool_whine`, `37.500` `mechanical_clunk` |
| **9** | `twin_spool_coaxial` | `39.375–45.000` | `5.625` | 22–24 | X-ray casing isolation: inner N1 shaft (`3,200 RPM CW`) inside outer N2 hollow shaft (`11,500 RPM CCW`) | **8. TWIN-SPOOL COAXIAL** — `N1 3,200 RPM CW vs N2 11,500 RPM CCW (3.59:1)` | `39.375` `bass_boom`, `41.250` `dual_spool_sync`, `43.125` `ui_pop` |
| **10** | `nozzle_thrust` | `45.000–50.625` | `5.625` | 25–27 | Rear-3/4 concentric exhaust: cold bypass (`305 m/s`) + hot core (`490 m/s`) particle plumes | **9. CONCENTRIC EXHAUST** — `103 kN BYPASS + 22 kN CORE = 125 kN THRUST` | `45.000` `jet_thrust_roar`, `46.875` `bypass_rush_deep`, `48.750` `whoosh_snap` |
| **11** | `exploded_cad` | `50.625–56.250` | `5.625` | 28–30 | GSAP axial exploded CAD view: 7 color-coded sub-assemblies + callout leader lines | **10. MODULAR CAD ASSEMBLY** — `7 SUBSYSTEMS • COAXIAL DIRECT-DRIVE` | `50.625` `pneumatic_explode`, `52.500` `cad_callout_chime`, `54.375` `compressor_click` |
| **12** | `outro_reassembly` / `end_card` | `56.250–60.000` | `3.750` | 31–32 | Pneumatic reassembly snap (`56.250s`); full hero orbit + Brayton summary lock (`58.125s`) | **11–12. BRAYTON CYCLE COMPLETE** — `OPR 40:1 • BPR 9:1 • 125 kN TAKEOFF` | `56.250` `cad_lock_impact`, `57.188` `whoosh_cinematic`, `58.125` `bass_boom` |

---

## 4. Audio & Mastering Contract (`gen_audio_turbofan_engine.py`)

- **Voiceover**: **OFF** (do not initialize Kokoro, do not synthesize speech).
- **Background Music**: **ON** — subtle evolving engineering synth underscore (128 BPM pulse, low-passed pad + sub-bass root, ducked cleanly beneath SFX).
- **SFX**: **ON (INTENSE)** — every `SCORE` entry triggers its mapped NumPy/SciPy DSP SFX (`whoosh_cinematic`, `bass_boom`, `cad_lock_impact`, `pneumatic_hiss`, `n1_spool_whine`, `n2_spool_whine`, `airflow_rush`, `bypass_rush_deep`, `compressor_click`, `compressor_riser`, `combustor_ignite`, `combustor_roar`, `dual_spool_sync`, `jet_thrust_roar`, `pneumatic_explode`, `cad_callout_chime`, `mechanical_clunk`, `whoosh_snap`, `snap`, `ui_pop`).
- **Master**: `ffmpeg -y -i <raw_mix.wav> -af "loudnorm=I=-14:TP=-1.0:LRA=9" -c:a aac -b:a 192k turbofan_engine_full_audio.m4a`.
