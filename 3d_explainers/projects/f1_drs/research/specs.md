# Formula 1 DRS (Drag Reduction System) — 3D Explainer Spec

**Duration:** 60.0s (12 scenes × 5.0s) • **Format:** 1080×1920 Portrait • **Aesthetic:** Photorealistic Daytime F1 Monza Circuit & Wind-Tunnel Studio (NO dark void, NO neon cyberpunk, NO pixel-art/VCR gimmicks) • **HUD:** Bespoke F1 TV Broadcast Overlay (translucent carbon/frosted bar + F1 Red `#e10600` accent) • **Engine:** Three.js r158 + React 18 + Kokoro-82M (`af_heart @ 0.98x`) + F1 V6 Hybrid DSP

> Locked scientific, aerodynamic, hydraulic, powertrain, kinematic, camera-framing, visual-craft, and acoustic specification for `f1_drs`. Matches the verified 60.0s audio track `f1_drs_full_audio.m4a` (DO NOT overwrite or re-run audio).

---

## 1. Exact Physics, Powertrain & Thermodynamic Numbers

### A. FIA Art. 3.10.10 DRS Aerodynamic & Hydraulic Specification
| Parameter | Locked Engineering Value | Notes / Modeling Basis |
|---|---|---|
| **Max Flap Slot Gap** | **85 mm** (`0.085 m`) | FIA Technical Regulations max slot between rear wing mainplane trailing edge & upper flap leading edge (closed static slot `10–15 mm` / `0 mm` visual closed ref) |
| **Flap Pivot Angle** | `0°` (Closed, `~30°` AoA) → **`+32°` upward** (Open) | Stalls upper flap boundary layer, collapsing suction-side pressure differential |
| **Hydraulic Actuator** | **200 bar** (`20.0 MPa` / `2,900 psi`) titanium cylinder | `20 mm` bore (`A = 314.16 mm²`), `38 mm` stroke, **`6,283 N`** theoretical force |
| **Linkage & Aero Load** | `2.0 : 1` bellcrank pushrod inside central carbon DRS pod | Overcomes **`> 2,000 N`** peak rear-wing aerodynamic load at `320+ km/h` |
| **Fail-Closed Safety** | **`< 50 ms`** (`~38 ms`) mechanical spring-return snap | Triggered instantly on brake pressure **`> 8 bar`** or throttle **`< 92%`** |
| **Detection Rule** | Gap **`< 1.00 s`** (`0.78 s` = `68.9 m` @ `318 km/h`) | Timing loop arms steering-wheel DRS enable before Activation Line |
| **Drag & Speed Delta** | **`-26%` drag** (`CdA: 1.38 → 1.02 m²`) | **`+18 km/h`** top-end speed gain with slipstream tow (`318 → 336 km/h`) |
| **Turn 1 Braking** | `328 mm × 32 mm` carbon-carbon rotors, 6-piston calipers | **`110 bar`** brake pressure, `950–1,050°C` rotor glow, **`5.0 G`** decel (`336 → 145 km/h`) |

### B. 1.6L V6 Turbo-Hybrid Power Unit (FIA Art. 5) & 8-Speed Seamless Gearbox
| Parameter | Locked Engineering Value | Notes / Modeling Basis |
|---|---|---|
| **Architecture** | `90°` V6, Dry-Sump, Single Turbo + MGU-H + MGU-K | Longitudinal mid-rear carbon monocoque mount |
| **Displacement** | `1,598.4 cc` (`1.6 L` FIA max) | `6` cylinders |
| **Bore × Stroke** | `80.0 mm × 53.0 mm` | Bore/stroke ratio `1.509 : 1`, crank radius `R_crank = 26.5 mm` |
| **Compression Ratio** | `18.0 : 1` (FIA max) | Turbulent jet pre-chamber ignition |
| **Crankshaft & Crankpins** | `90°` V6 with `30°` split-pin throws (`0°–120°–240°`) | Yields **even `120°` firing intervals** across `720°` 4-stroke cycle |
| **Firing Order** | `1–4–2–5–3–6` (`0°, 120°, 240°, 360°, 480°, 600°`) | Alternating Left Bank (`1–2–3`) / Right Bank (`4–5–6`) |
| **Firing Frequency (`f0`)** | `f0 = (RPM / 60) × (cylinders / 2) = (RPM / 60) × 3` | `200 Hz` @ `4,000 RPM` • `525 Hz` @ `10,500 RPM` • **`600 Hz`** @ `12,000 RPM` |
| **Valvetrain** | DOHC, 4 valves/cyl (`24 valves`), **Pneumatic Nitrogen Springs** | Eliminates coil float above `10,000 RPM` |
| **Valve Lift / Cam Timing** | Intake `11.4 mm` / Exhaust `10.6 mm` peak lift | `IVO 18° BTDC`, `IVC 56° ABDC` (`254°`), `EVO 58° BBDC`, `EVC 20° ATDC` (`258°`), `38°` overlap |
| **8-Speed Gearbox Mesh** | Constant-mesh seamless-shift dog-ring (`Z_drive + Z_driven = 52`) | **Inverse meshing law:** `ω_driven = -ω_drive × (Z_drive / Z_driven)` |
| **Gear Ratios (`1st–8th`)** | `3.33, 2.71, 2.25, 1.88, 1.60, 1.38, 1.21, 1.08` (`FD = 3.65`) | `7th → 8th` at `318 → 336 km/h` (`11,400 → 12,050 RPM` in 8th) |

### C. Thermodynamic & CFD Airflow States (Ribbon & Material Color Ramp)
1. **Cold Ambient Intake / Laminar Airflow (`25°C / 298 K`, `1.0 bar`):** Cool sky-cyan `#0ea5e9 → #38bdf8` — smooth thin `TubeGeometry` CFD ribbons flowing over front wing, sidepods, and open `85 mm` DRS slot.
2. **Turbo-Compressed & Intercooled Charge (`180°C → 55°C`, `4.5 bar abs`):** Deep cobalt `#2563eb → #0284c7` — dense charge entering carbon plenum.
3. **Pre-Chamber Combustion Ignition (`2,400–2,600 K`, `150 bar`):** Incandescent white-gold `#fff7ed → #ff5a1f` — `120°` even-fire bursts synced to `f0 = (RPM/60)*3`.
4. **Dirty-Air Turbulent Wake & Closed-Wing Drag (`Low-P` Shear):** Chaotic crimson-amber `#ef4444 → #f97316` — helical `TubeGeometry` vortex ribbons shedding behind lead car (`-40%` front grip) and closed DRS flap.
5. **Cherry-Hot Carbon Brakes & Exhaust (`950–1,050°C`):** Emissive crimson-orange `#ff2a00 → #ff7b00` — Turn 1 brake snap and glowing brake discs inside open carbon ducts.

---

## 2. Photorealistic Daytime Environment, High-Craft Modeling & Bespoke F1 HUD

### A. Daytime Monza Circuit & Wind-Tunnel Studio Lighting
- **Track Scenes (`S01, S02, S03, S10, S11, S12`):**
  - Bright afternoon sun (`DirectionalLight` `#fff5e4`, intensity `2.6`, cast shadows) + sky/ground `HemisphereLight` (`#87ceeb` / `#4a5568`, intensity `1.1`).
  - Realistic blue-to-horizon sky dome shader (`#2563eb → #93c5fd → #dbeafe`).
  - Detailed Monza main straight: weathered dark-grey asphalt (`#2b2f36`) with subtle racing-line rubbering & tire marbles, crisp white track-limit lines, red/white/green Italian FIA kerbs, natural trackside grass (`#3b6e3c`), galvanized Armco barriers, FIA distance boards (`150 / 100 / 50`), and DRS Detection / Activation gantry arches.
- **Wind-Tunnel Studio Cutaway Scenes (`S04, S05, S06, S07, S08, S09`):**
  - Clean bright-neutral aerodynamic wind-tunnel studio (`#dce4ee` / `#cbd5e1` cyclorama + subtle calibrated floor grid), crisp 3-point studio key/fill/rim lighting so machined titanium, forged carbon weave, and anodized hydraulic fittings read with photorealistic clarity.

### B. High-Craft F1 Car & Mechanical Assemblies (Zero Toy Primitives)
- **Sculpted Lofted F1 Chassis:** Multi-station lofted carbon monocoque + tapered nosecone + multi-element front wing cascades + sculpted undercut sidepods + engine cover shark-fin + titanium Halo cockpit bar + floor Venturi tunnels + rear diffuser strakes.
- **Realistic Wheels & Tires:** Matte-rubber Pirelli P-Zero slicks (subtle sidewall P-Zero/color band, NO giant bright white rings!) + recessed metallic multi-spoke center-lock rims + visible carbon brake ducts.
- **CFD Airflow Visualization:** Smooth, thin, translucent `TubeGeometry` aerodynamic ribbons (`radius = 0.018–0.026 m`) with animated UV/dash pulse — **ZERO giant white polka-dot particle spheres**.
- **6+ Dedicated Macro Cutaway Assemblies:**
  1. `wakeGroup` (`S02`): Helical `TubeGeometry` dirty-air vortex ribbons shedding off lead car's rear wing & diffuser into chasing car's front wing.
  2. `detectGroup` (`S03`): Embedded asphalt inductive timing loop + FIA laser gate (`0.78 s < 1.00 s` gap readout).
  3. `wheelGroup` (`S04`): Sculpted carbon F1 steering wheel with OLED shift LEDs, rotary dials, paddle shifters, and animated `DRS` thumb button press (`t = 17.5s`).
  4. `wingHeroGroup` (`S05, S07`): Isolated carbon rear wing endplates, mainplane, swan-neck pylons, and pivoting upper flap (`0 mm` closed → `85 mm` open with precision laser caliper).
  5. `actuatorGroup` (`S06`): Translucent carbon DRS pod revealing 200-bar titanium hydraulic cylinder, sliding piston rod, `2.0:1` bellcrank lever, and fail-closed coil spring (strictly `Group`-wrapped axis-aligned kinematics).
  6. `brakeSnapGroup` (`S09`): Exposed `328 mm` carbon-carbon brake rotor + 6-piston caliper (`110 bar`) + return-spring linkage snapping the DRS flap shut in `< 50 ms`.

### C. Bespoke F1 TV Broadcast HUD (Zero Cyberpunk / Zero Pixel-Art)
- **Top FIA Timing & DRS Status Pill (`y = 48..220`):** Clean translucent dark-carbon frosted bar (`rgba(15, 18, 24, 0.84)`, `backdrop-filter: blur(12px)`) with F1 Red `#e10600` left accent stripe, live `MONZA // LAP 42/53`, scene title, and dynamic FIA `DRS` pill (`STANDBY` / `ARMED <1.0s` / `DRS OPEN 85mm` / `BRAKE LOCK`).
- **Bottom F1 Broadcast Telemetry Bar (`y = 1660..1860`):** Clean horizontal F1 broadcast strip showing `SPEED (km/h)`, `GAP TO LEAD (s)`, `DRS GAP (0–85 mm)`, `GEAR (1–8)`, and smooth `RPM` bar (`0–12,500 RPM`) + compact Outro Poll card in `S12` (`56.2–60.0s`) framed cleanly in the upper sky above the hero car.

---

## 3. Safe-Framed 9:16 Camera Mathematics & Smooth Interpolation

- **Viewport (`1080×1920`, `aspect = 0.5625`):**
  - Top FIA HUD: `y = 0..370`
  - **Center 3D Hero Safe Band:** `y = 390..1460` (`Δy = 1,070 px`, `55.7%` height) & `x = 60..1020` (`Δx = 960 px`, `88.9%` width)
  - Bottom Broadcast Telemetry: `y = 1490..1920`
- **Camera Projection:** `THREE.PerspectiveCamera(42, 1080 / 1920, 0.15, 280)` (`fovY = 42°`, `tan(21°) = 0.38386`, `tan(fovX/2) = 0.21592`).
- **Minimum Safe Orbit Distance (Zero Over-Zoom / Zero Near-Plane Slicing):**
  - Horizontal (`88.9%` width): `D >= 5.21 × W_half`
  - Vertical (`55.7%` height): `D >= 4.68 × H_half`
  - Near-plane clearance: `D - R_bound >= 1.50 m` (`>= 10 × near`).
  - **Dual F1 Cars (`W_half ≈ 2.6 m`):** `D = 13.8–15.6 m`
  - **Single F1 Car (`W_half ≈ 2.2 m`):** `D = 11.8–13.4 m`
  - **Macro Assemblies (`W_half ≈ 0.72–1.05 u`):** `D = 4.0–5.6 u`
- **C1-Continuous Camera Pans & Transitions:** 24 keyframes (`2` per 5.0s scene: `t_start + 0.25s` and `t_end - 0.35s`) interpolated via `smoothstep(a.t, b.t, t)` for damped helicopter/tracking pans across all scene boundaries.

---

## 4. 12 Scenes (0.0–60.0s) — Choreography, Camera & Kinematics

| Scene | Time | Title & Environment | Safe Camera `D` | Hero Action & Continuous Kinematics |
|---|---|---|---|---|
| **S01** | `0.0–5.0s` | **MONZA STRAIGHT CHASE** (Daytime Track) | `14.4 → 13.6 m` | Helicopter tracking pan over two lofted F1 cars at `318 km/h` (`11,400 RPM`, `DRS CLOSED`, gap `0.78 s`). |
| **S02** | `5.0–10.0s` | **DIRTY-AIR WAKE** (Daytime Track) | `13.8 → 12.8 m` | Smooth cyan `TubeGeometry` laminar ribbons hit lead car and shed turbulent red/orange vortex ribbons (`-40% FRONT GRIP`). |
| **S03** | `10.0–15.0s` | **1.0s DETECTION LOOP** (Daytime Track) | `12.6 → 11.8 m` | Chasing car crosses Monza timing loop (`0.78 s < 1.00 s`); FIA telemetry arms DRS (`DRS ARMED`). |
| **S04** | `15.0–20.0s` | **CARBON STEERING WHEEL** (Studio) | `4.3 → 4.0 u` | Macro cutaway of sculpted carbon wheel; OLED shift lights pulse; thumb presses `DRS` button at `17.5s`. |
| **S05** | `20.0–25.0s` | **CLOSED REAR WING AERO** (Wind Tunnel) | `4.8 → 4.5 u` | Side-3/4 macro of `wingHeroGroup` (`0 mm` gap, `2,400 N` downforce vector arrows, red drag wake). |
| **S06** | `25.0–30.0s` | **200-BAR HYDRAULIC POD** (Wind Tunnel) | `4.4 → 4.1 u` | Translucent DRS pod cutaway: `200 bar` titanium piston extends `38 mm`, driving `2.0:1` bellcrank & compressing return spring. |
| **S07** | `30.0–35.0s` | **85 MM FLAP STALL** (Wind Tunnel) | `4.6 → 4.3 u` | At `31.5s`, upper flap pivots `+32°` to **`85 mm`** slot gap; red drag wake collapses into smooth cyan laminar ribbons. |
| **S08** | `35.0–40.0s` | **DRAG VS DOWNFORCE** (Wind Tunnel) | `11.8 → 12.4 m` | Full car aero rig with live 3D force vectors (`DRAG -26%`, `7th → 8th` seamless shift at `37.4s`, `318 → 336 km/h`, `12,000 RPM`). |
| **S09** | `40.0–45.0s` | **FAIL-CLOSED BRAKE SNAP** (Studio) | `4.4 → 4.1 u` | Macro carbon brake rotor (`110 bar`) + return-spring linkage slams DRS flap shut in `< 50 ms` at `42.2s`. |
| **S10** | `45.0–50.0s` | **SLIPSTREAM + DRS OVERTAKE** (Daytime Track) | `14.4 → 13.4 m` | Chasing car pulls out of slipstream tow with `85 mm` DRS open and blasts past lead car at `336 km/h` (`12,050 RPM`). |
| **S11** | `50.0–55.0s` | **TURN 1 DOWNFORCE LOCK** (Daytime Track) | `12.6 → 11.9 m` | DRS locked closed (`2,400 N` rear load), cherry-hot carbon rotors (`1,000°C`), `5.0 G` braking (`336 → 145 km/h`), `8th → 3rd` downshifts. |
| **S12** | `55.0–60.0s` | **MONZA HERO FINALE + POLL** (Daytime Track) | `12.4 → 13.8 m` | Sweeping helicopter crane pull-back over sunlit Monza straight + clean F1 Broadcast Outro Poll (`56.2–60.0s`) in upper sky. |

---

## 5. Voiceover Script, Engine Firing Formula & Mechanical SFX Cues

- **Kokoro-82M (`af_heart`, speed `0.98`, verified in `f1_drs_full_audio.m4a`):**
  1. `0.35s` (`0–5s`): *"Eighty-five millimeters. Two hundred bar. How Formula One cheats the air."*
  2. `5.25s` (`5–10s`): *"A lead car leaves violent dirty air that steals forty percent of front grip."*
  3. `10.25s` (`10–15s`): *"Cross the detection loop within one second, and the FIA arms your DRS."*
  4. `15.25s` (`15–20s`): *"At the activation line, one thumb press on the carbon wheel fires the system."*
  5. `20.25s` (`20–25s`): *"Closed, the rear wing creates massive downforce, and a wall of drag."*
  6. `25.25s` (`25–30s`): *"Two hundred bar of hydraulic pressure drives a titanium rod inside the pod."*
  7. `30.25s` (`30–35s`): *"It stalls the upper flap open by eighty-five millimeters, collapsing rear drag."*
  8. `35.25s` (`35–40s`): *"Total drag drops twenty-six percent, unleashing eighteen extra kilometers an hour."*
  9. `40.25s` (`40–45s`): *"Touch the brake pedal, and return springs slam the flap shut instantly."*
  10. `45.25s` (`45–50s`): *"With slipstream tow plus open DRS, the chasing car blasts straight past."*
  11. `50.25s` (`50–55s`): *"Into Turn One, full rear downforce locks back on for five-G braking."*
  12. `55.25s` (`55–60s`): *"Eighty-five millimeters of pure airflow control: Formula One's overtake weapon."*
- **Engine Firing Frequency Formula:** `f0 = (RPM / 60) × (6 / 2) = (RPM / 60) × 3` → **`600 Hz @ 12,000 RPM`** + MGU-H turbine whistle (`4.8–8.2 kHz`).
- **Locked Mechanical SFX Cues (Synced to Audio Track):**
  - `5.4s`: Dirty-air turbulent wake buffeting (`3.8s` low-mid whoosh)
  - `12.2s / 12.8s`: Detection timing-loop ping + `DRS ARMED` electronic beep
  - `17.5s`: Carbon steering-wheel `DRS` thumb-switch click + activation whoosh
  - `27.2s / 27.5s / 28.15s`: `200 bar` hydraulic valve release + titanium piston slide
  - `31.5s`: `85 mm` flap stall click + laminar airflow rush
  - `37.4s`: `7th → 8th` seamless upshift pop (`11,950 → 10,700 → 12,000 RPM`)
  - `42.2s`: Fail-closed brake tap + `< 50 ms` return-spring slam shut
  - `47.2s`: Slipstream + DRS overtake air-blast whoosh
  - `50.8, 51.6, 52.4, 53.2, 54.0s`: `8th → 3rd` Turn 1 downshift pops + `5.0 G` carbon-brake hiss
  - `56.3, 56.55, 56.8s`: Outro poll UI ticks
