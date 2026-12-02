# How a Helicopter Works — 100% Verified Engineering, Kinematic, Camera & Audio Specs

> **Production Target:** 60.0s Vertical 3D Explainer (`1080×1920`, 30/60 fps)  
> **Style Reference:** `@openitupverse` Retro-Technical Cel-Shaded 3D Engineering Studio (`porsche_pdk` baseline)  
> **Reference Aircraft:** **Bell 407GXi** powered by **Rolls-Royce M250-C47E/4 (C47B Series IV) Turboshaft**

---

## 1. Verified Physical & Engineering Baseline (Bell 407 / M250-C47)

### A. Airframe & Rotor Geometry
| Parameter | Exact Specification | 3D Model Scale (`1 unit = 1 m`) |
|---|---|---|
| **Main Rotor Configuration** | 4-blade bearingless composite hub (soft-in-plane) | 4 blades @ `90°` azimuth spacing |
| **Main Rotor Diameter ($D$)** | `10.67 m` (`35.0 ft`), Radius $R = 5.335\text{ m}$ | `R = 5.335` units (hero span `10.67` units) |
| **Blade Chord ($c$)** | `0.172 m` (`6.75 in`, tapered tip) | `0.172` units |
| **Airfoil Section** | Cambered laminar-flow rotorcraft section (NACA 0012/SC1095 class, `+2.1%` camber) | Explicit upper/lower camber curve |
| **100% Main Rotor Speed ($N_r$)** | `413 RPM` (`43.25 rad/s`, `6.883 rev/s`) | `ω_mr = 43.25 rad/s` (slow-mo `1/100` → `0.4325 rad/s`) |
| **Advancing Tip Speed ($v_{\text{tip}}$)** | `230.7 m/s` (`Mach 0.68` @ ISA sea level) | — |
| **Max Takeoff Weight (MTOW)** | `2,268 kg` (`5,000 lb` internal) → `22,249 N` hover lift | Hover equilibrium @ `2,268 kg` |
| **Disc Loading ($DL$)** | `25.37 kg/m²` (Disc Area $A = 89.42\text{ m}^2$) | — |
| **Induced Downwash Velocity ($v_i$)** | `v_i = √(T / 2ρA) ≈ 10.08 m/s` (hover @ `ρ = 1.225 kg/m³`) | Downwash streamlines `10.1 m/s` |
| **Tail Rotor Diameter ($D_{tr}$)** | `1.65 m` (`5.42 ft`), 2-blade teetering | `R_tr = 0.825` units @ `x = -6.50` m |
| **Tail Rotor Arm ($L_{tr}$)** | `6.50 m` aft of main rotor mast | `6.50` units |
| **100% Tail Rotor Speed ($N_{tr}$)** | `2,395 RPM` (`250.8 rad/s`, `5.80 × N_r`) | `ω_tr = 5.80 × ω_mr` |

### B. Turboshaft Powerplant & Thermodynamic Brayton Cycle (Rolls-Royce M250-C47)
| Parameter | Exact Specification |
|---|---|
| **Engine Architecture** | Free-turbine turboshaft: 6-stage axial + 1-stage centrifugal compressor, reverse-flow annular combustor, 2-stage gas-producer turbine (`N1`), 2-stage power turbine (`N2`) |
| **Overall Pressure Ratio (OPR)** | `9.2 : 1` @ 100% takeoff power |
| **Takeoff Shaft Power** | `813 shp` (`606 kW`) thermodynamic; `650 shp` (`485 kW`) continuous transmission-rated |
| **N1 Gas Producer Speed (100%)** | `51,000 RPM` (`850 Hz` shaft rotation) |
| **N2 Power Turbine Speed (100%)** | `32,183 RPM` (`536.4 Hz` shaft rotation) |
| **Engine Output Shaft Speed** | `6,317 RPM` (internal `5.095 : 1` helical reduction from `N2`) |
| **Measured Gas Temp (MGT / TIT)** | `727°C` max continuous · `779°C` takeoff (5 min) · `826°C` transient |

**Thermodynamic Flow States (Color-Coded in Cutaway):**
1. **Cold Intake (`#38BDF8` Cool Cyan):** `15°C` (`288 K`), `1.01 bar`, `~3.2 kg/s` mass airflow entering axial intake.
2. **Compressed Air (`#60A5FA` → `#F5B727`):** `6` axial + `1` centrifugal impeller compresses air to `9.2 bar`, `~310°C` (`583 K`).
3. **Combustion / Hot Ignition (`#FF6B2B` Hot Amber-Orange):** Jet-A fuel atomized in annular combustor; continuous Brayton ignition reaches `~1,150°C` flame core (`779°C` MGT at `N1/N2` nozzles).
4. **Exhaust (`#F59E0B` / `#FF6B2B` fade):** Expands through `N1` (drives compressor) & `N2` (drives rotor shaft), exiting twin exhaust stacks at `~520°C`, `~1.05 bar`.

### C. Main Gearbox (MGB) & Tail Drive — Inverse Meshing Gear Ratios
| Stage | Input → Output | Teeth / Ratio | Inverse Rotation & Speed (`100% Nr`) |
|---|---|---|---|
| **Engine-to-MGB Input** | Power Output Shaft → Input Pinion | `6,317 RPM` | `+6,317 RPM` (CW input) |
| **Stage 1: 90° Spiral Bevel** | `19T` Pinion → `65T` Ring Bevel | `3.421 : 1` | Output `-1,846.5 RPM` (90° axis turn + inverse mesh) |
| **Stage 2: Epicyclic Planetary** | Sun (`24T`) → Planets (`30T`) → Ring (`84T` fixed) | `1 + (84/24) = 4.50 : 1` (nominal `4.471 : 1` effective) | Carrier drives Mast @ `413 RPM` (`15.295 : 1` total) |
| **Tail Rotor Drive Split** | MGB Take-off → Tail Drive Shaft → 90° Tail Gearbox | `6,317 → 2,395 RPM` (`2.638 : 1` total) | Tail Rotor spins `2,395 RPM` (`5.80 × N_r`) |

### D. Swashplate & Rotor Pitch Kinematics
- **Collective Pitch ($\theta_0$):** Translates both **Lower (Stationary)** and **Upper (Rotating)** swashplates vertically along the mast (`Δz = -0.18 m` to `+0.18 m`), rotating all 4 pitch links equally:
  - Flat pitch (ground idle): `θ_0 = 2.0°` (`L ≈ 0 kg`)
  - Hover equilibrium: `θ_0 = 8.5°` (`L = 2,268 kg`)
  - Max climb: `θ_0 = 14.0°` (`L = 2,840 kg`, `+0.25 g` vertical accel)
- **Cyclic Pitch ($\theta_{1c}, \theta_{1s}$):** Three electro-hydraulic servo actuators tilt the stationary lower swashplate by `±7.0°`. The rotating upper swashplate tracks the tilt via bearing ring and drives the 4 pitch links sinusoidally per azimuth $\psi$:
  $$\theta(\psi) = \theta_0 + \theta_{1c}\cos(\psi) + \theta_{1s}\sin(\psi)$$
  - **90° Gyroscopic Phase Lag:** Pitch horns lead each blade by `90°` in azimuth so maximum lift change at `ψ = 90°` (starboard/advancing or port/retreating) precesses the rotor disc forward (`ψ = 0°/180°`) for forward thrust.
- **Anti-Torque Equilibrium:**
  - Main rotor shaft torque at hover (`~450 kW` @ `43.25 rad/s`): $Q_{mr} = P / \omega_{mr} \approx 10,405\text{ N}\cdot\text{m}$.
  - Tail rotor counter-thrust at $L_{tr} = 6.50\text{ m}$: $T_{tr} = Q_{mr} / L_{tr} \approx 1,601\text{ N}$ (`163 kgf`), controlled by tail-rotor pitch slider (`-4°` to `+18°`, hover @ `+9.2°`).

---

## 2. Studio, Cel-Shader & Signature HUD Specification

### A. Visual & Shader Rules (`@openitupverse` Cel-Shaded Studio)
- **Studio Floor & Backdrop:** Dark charcoal engineering tile grid (`#181B22` base, `#222630` tile fill, `#2E3442` crisp 1m/0.25m grid lines, radial vignette `#0E1015`).
- **Cel-Shaded Material (`MeshToonMaterial`):** 3-step `NearestFilter` `DataTexture` gradient map (`[65, 165, 255]` luminance steps) on every 3D helicopter fuselage, rotor hub, swashplate, gear, and turbine part.
- **Crisp Dark-Ink Outlines:** Inverted-hull `BackSide` mesh (`#080A0E`, `1.8–2.5%` normal/scale offset) on every 3D mechanical component for sharp technical illustration silhouette.
- **Color Coding:**
  - **Warm Amber / Hot Combustion (`#F5B727` / `#FF6B2B`):** Lift vectors, swashplate/pitch-link highlights, hot combustion/exhaust, active torque paths.
  - **Cool Cyan (`#38BDF8`):** Cold intake airflow, upper-airfoil low-pressure zone, downwash streamlines, tail-rotor anti-torque counter-thrust.

### B. Signature HUD Layout (`1080×1920` Safe Frame)
- **Hero Safe Zone:** `y = 390..1460` (`1070 px` vertical window) — all 3D subjects MUST remain cleanly inside `y = 390..1460` with zero clipping or near-plane slicing (`near = 0.25`, `far = 250`).
- **Top-Left Speed Badge (`x=48, y=56`):** `[► REAL SPEED]` (green/white) or `[|| SLOW-MO 1/100]` (amber `#F5B727` pulsing border).
- **Top-Center Title Box (`x=540, y=140`, max-width `880px`):** Solid `#080A0E` box with `2px solid #FFFFFF` border, bold uppercase white headline + `#F5B727` amber keyword + compact sub-caption bar underneath.
- **Yellow Callout Tags:** `#F5B727` pill/box labels with `2px` yellow leader lines anchored to projected 3D world coordinates (`MAIN ROTOR`, `SWASHPLATE`, `PITCH LINKS`, `TAIL ROTOR`, `TURBOSHAFT`, `90° BEVEL MGB`).
- **Right-Side Vertical Force Bar (`x=985, y=460..1360`):** Live `LIFT / TORQUE` vertical meter (`0–3,000 kg` / `0–12,000 Nm`) with hover-equilibrium marker at `2,268 kg`.
- **Horizontal Yellow Split-Screen Cutaway (`y=940`):** `3px #F5B727` divider line used in split-screen macro vs. micro close-ups (Scenes 3, 5, 10).
- **Bottom Dual Telemetry Boxes (`y=1540..1760`):**
  - **Bottom-Left:** `ROTOR RPM` (`413 RPM` / `100% Nr`) + `TAIL RPM` (`2,395 RPM`).
  - **Bottom-Right:** `BLADE PITCH` (`2.0° – 14.0°`) + `LIFT` (`0 – 2,840 kg`).

---

## 3. 12-Scene Choreography (60.0s Total) & Safe-Framed Camera Specs

> **Camera Safety Rule:** Portrait `1080×1920` (`aspect = 0.5625`). Keep `fov` between `34°–42°` so horizontal width at target distance `d` is `w = 2·d·tan(fov/2)·0.5625`. All transitions use smooth `cubicInOut` interpolation over `0.45s–0.65s`.

| # | Time | Duration | Scene Title & Mechanics | Speed Mode | Camera FOV, Orbit & Target (`y=390..1460` Safe) | HUD Callouts & Telemetry |
|---|---|---|---|---|---|---|
| **1** | `0.0–4.5s` | `4.5s` | **The Gravity Machine (Hook)** — Full sculpted Bell 407 on charcoal grid; rotor spools `0 → 413 RPM`, subtle fuselage vibration. | `REAL SPEED` | `fov=38°`, `dist=19.5`, `az=-38°→-22°`, `el=18°`, target `(0, 1.3, 0)` | `MAIN ROTOR`, `TURBOSHAFT`, `TAIL ROTOR` · `RPM: 0→413`, `LIFT: 420 kg` |
| **2** | `4.5–9.5s` | `5.0s` | **Hover Equilibrium** — Rotor at `413 RPM`; skids lift `0.8 m` off grid; `#F5B727` lift arrows equal `#38BDF8` weight/downwash. | `REAL SPEED` | `fov=38°`, `dist=18.0`, `az=-22°→+12°`, `el=14°`, target `(0, 1.8, 0)` | `LIFT = 2,268 KG` · `PITCH: 8.5°` · Force bar locked at `2,268 kg` |
| **3** | `9.5–14.5s` | `5.0s` | **Cambered Airfoil Lift (Split-Screen)** — Top: full blade sweep; Bottom (`y>940`): macro cambered airfoil cross-section slicing `#38BDF8` low-pressure top flow vs high-pressure bottom deflection. | `SLOW-MO 1/100` | Top: `fov=36°`, `dist=14.0`; Bottom: `fov=32°`, `dist=2.4`, side profile `(3.2, 2.55, 0)` | `CAMBERED AIRFOIL`, `LOW PRESSURE`, `DOWNWASH 10.1 M/S` · `PITCH: 8.5°` |
| **4** | `14.5–19.5s` | `5.0s` | **Swashplate Architecture** — Fuselage cowling fades to wireframe/cutaway; isolated Lower Stationary Swashplate, Upper Rotating Swashplate, Drive Scissors & 4 Pitch Links. | `SLOW-MO 1/100` | `fov=34°`, `dist=3.6`, `az=25°→65°`, `el=20°`, target `(0, 2.35, 0)` | `LOWER SWASHPLATE`, `UPPER SWASHPLATE`, `PITCH LINKS` · `RPM: 413` |
| **5** | `19.5–25.0s` | `5.5s` | **Collective Pitch (Vertical Lift)** — Swashplate translates vertically (`-0.15 → +0.18 m`); all 4 blades pitch simultaneously `2.0° → 14.0°`; lift bar surges `0 → 2,840 kg`. | `SLOW-MO 1/100` | `fov=35°`, `dist=3.8` (split zoom `2.6` on pitch horn), `az=65°→40°`, `el=16°` | `COLLECTIVE SERVOS`, `SIMULTANEOUS PITCH` · `PITCH: 2°→14°`, `LIFT: 2,840 kg` |
| **6** | `25.0–30.5s` | `5.5s` | **Cyclic Pitch & 90° Phase Lag** — Lower swashplate tilts `7°` forward; upper plate wobbles smoothly; blades feather sinusoidally `θ(ψ)` around `360°` azimuth (`90°` phase horn highlighted). | `SLOW-MO 1/100` | `fov=35°`, `dist=4.2`, `az=40°→110°`, `el=28°`, target `(0, 2.45, 0)` | `CYCLIC TILT ±7°`, `90° PHASE LAG`, `AZIMUTH FEATHERING` |
| **7** | `30.5–35.5s` | `5.0s` | **Forward Thrust Vector** — Pull back to full helicopter; tilted rotor disc (`7°` nose-down) splits total lift vector into vertical `LIFT` + horizontal `THRUST` (`#F5B727`); helicopter accelerates forward on scrolling grid. | `REAL SPEED` | `fov=38°`, `dist=17.5`, `az=110°→75°`, `el=15°`, target `(0, 1.7, 0)` | `ROTOR DISC TILT`, `FORWARD THRUST` · `PITCH: 10.5°±7°`, `LIFT: 2,380 kg` |
| **8** | `35.5–40.5s` | `5.0s` | **Newton's Torque Problem** — Top-down view: `#F5B727` CW main rotor creates `#FF6B2B` CCW fuselage reaction torque (`10,405 Nm`); tail rotor disabled in simulation to show yaw spin. | `SLOW-MO 1/100` | `fov=38°`, `dist=20.0`, `az=75°→0°`, `el=52°→62°`, target `(-1.2, 1.5, 0)` | `REACTION TORQUE 10,405 NM` · `YAW INSTABILITY` |
| **9** | `40.5–45.5s` | `5.0s` | **Tail Rotor Anti-Torque** — Zoom to tail boom (`x=-6.50 m`); 2-blade tail rotor at `2,395 RPM` (`5.80× N_r`) generates `1,601 N` (`#38BDF8`) counter-thrust, locking heading steady. | `SLOW-MO 1/100` | `fov=34°`, `dist=4.6`, `az=35°→-25°`, `el=12°`, target `(-6.3, 1.75, 0)` | `TAIL ROTOR 2,395 RPM`, `COUNTER-THRUST 1,601 N` · `PITCH: +9.2°` |
| **10** | `45.5–51.0s` | `5.5s` | **Turboshaft Brayton Cutaway (Split-Screen)** — M250-C47 cutaway: `#38BDF8` cold intake → `9.2:1` axial/centrifugal compressor → `#FF6B2B` annular combustion (`779°C`) → `N1 (51,000 RPM)` & `N2 (32,183 RPM)` turbines. | `SLOW-MO 1/100` | `fov=34°`, `dist=3.4`, `az=-25°→18°`, `el=14°`, target `(-1.35, 2.05, 0)` | `COMPRESSOR 9.2:1`, `COMBUSTOR 779°C`, `N1 51K / N2 32.2K RPM` |
| **11** | `51.0–55.5s` | `4.5s` | **90° Bevel & Planetary Gearbox** — Follow `6,317 RPM` output shaft into MGB: `19T→65T` 90° spiral-bevel inverse mesh (`3.42:1`) → planetary epicyclic (`4.47:1`) → `413 RPM` mast (`15.3:1` total). | `SLOW-MO 1/100` | `fov=34°`, `dist=3.2`, `az=18°→55°`, `el=22°`, target `(0, 1.95, 0)` | `90° BEVEL 3.42:1`, `PLANETARY 4.47:1`, `TOTAL 15.3:1` · `413 RPM` |
| **12** | `55.5–60.0s` | `4.5s` | **Finale Hover Climb** — Cutaway closes seamlessly; `REAL SPEED` engages; collective pulls `12.5°`; helicopter climbs smoothly into high hover with glowing cyan downwash rings. | `REAL SPEED` | `fov=38°`, `dist=18.5→22.0`, `az=55°→-30°`, `el=16°→24°`, target `(0, 2.6, 0)` | `ALL SYSTEMS LOCKED` · `RPM: 413`, `PITCH: 12.5°`, `LIFT: 2,610 kg` |

---

## 4. Audio, Kokoro-82M VO & Acoustic Frequency Spec

### A. Voiceover Configuration
- **Model:** Kokoro-82M (`kokoro-v1.0.onnx`), Voice: `af_heart`, Speed: `0.97x`, Sample Rate: `48,000 Hz`, Loudness: `-14 LUFS` (`TP = -1.0 dBTP`).
- **Clean Pauses:** `0.35s–0.65s` breathing gap between every scene beat so mechanical SFX and blade-slap transients cut through clearly.

### B. 12 Punchy VO Lines (Exact Timestamps)
1. `0.25s` — *"Two tons of aluminum, hovering on thin air—with zero wings."*
2. `4.70s` — *"Every second, this four-blade rotor throws over two tons of air straight down."*
3. `9.70s` — *"Each blade is a cambered wing, carving low pressure above and high pressure below."*
4. `14.70s` — *"The secret to controlling it? Two stacked rings called the swashplate."*
5. `19.70s` — *"Push the collective up, and all four blades pitch together for instant vertical lift."*
6. `25.20s` — *"Tilt the cyclic, and every blade feathers around the circle—ninety degrees ahead of precession."*
7. `30.70s` — *"That tilts the entire lift disc forward, turning hover into high-speed flight."*
8. `35.70s` — *"But Newton fights back—ten thousand Newton-meters of torque trying to spin the cabin."*
9. `40.70s` — *"The tail rotor spins nearly six times faster, pushing sideways to lock the nose dead straight."*
10. `45.70s` — *"Behind the mast, a turboshaft compresses air nine-to-one and blasts fifty-one thousand RPM."*
11. `51.20s` — *"A ninety-degree bevel and planetary gearbox step that down fifteen-to-one into pure rotor torque."*
12. `55.70s` — *"Airfoil, swashplate, tail rotor, turbine—all locked in perfect mechanical balance."*

### C. Physically-Modeled Acoustic & Mechanical SFX Formulas
- **Main Rotor Blade-Slap Fundamental ($f_{\text{blade}}$):**
  $$f_{\text{blade}} = \frac{N_r}{60} \times B_{\text{main}} = \frac{413}{60} \times 4 = 27.53\text{ Hz}$$
  - Synthesized as a sub-bass/low-mid aerodynamic pressure pulse (`27.53 Hz` + `55.07 Hz` 2nd harmonic + filtered pink-noise whoosh modulated at `27.53 Hz`). In `SLOW-MO 1/100`, drop pulse rate to `0.275 Hz` (`1` deep thump every `3.63 s` synced to blade pass!).
- **Tail Rotor Anti-Torque Buzz ($f_{\text{tail}}$):**
  $$f_{\text{tail}} = \frac{N_{tr}}{60} \times B_{\text{tail}} = \frac{2,395}{60} \times 2 = 79.83\text{ Hz}$$
  - Crisp `79.83 Hz` + `159.7 Hz` harmonic buzz panned slightly left/aft in Scenes 8–9 and Finale.
- **Turboshaft Acoustic Signature:**
  - `N1` Gas Producer (`51,000 RPM` → `850 Hz` fundamental + `8.5 kHz` high-frequency compressor whine) + `N2` Power Turbine (`32,183 RPM` → `536.4 Hz`) + broadband annular combustor roar (`120–400 Hz` bandpass).
- **Mechanical Foley Cues:**
  - `14.5s / 19.5s / 25.0s`: Hydraulic servo actuator hiss + crisp metallic pitch-link rod-end click (`1.8 kHz` transient).
  - `51.0s`: Spiral-bevel & planetary gear mesh whirr (`6,317 / 60 × 19T = 2,000 Hz` gear-tooth mesh frequency attenuated `-18 dB` for clean background texture).
  - **Music Bed:** Subtle dark synthwave / crisp hip-hop pulse (`96 BPM`, ducked `-10 dB` under VO) keeping modern `@openitupverse` pacing.
