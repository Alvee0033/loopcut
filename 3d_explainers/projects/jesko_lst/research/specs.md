# Koenigsegg Jesko — Light Speed Transmission (LST)
**Duration:** 60.0s (12 scenes × 5.0s) • **Format:** 1080×1920 Portrait • **Engine:** Three.js r158 PBR + React 18 + Kokoro-82M + Twin-Turbo V8 Acoustic DSP

> Locked engineering, thermodynamic, kinematic, camera-framing, and acoustic specification for `jesko_lst`. Preserves the verified 12-scene choreography, 12 Kokoro `VO_LINES`, flat-plane V8 `f0 = (RPM/60)*4` physics, 3-shaft `3×3` matrix + 7 wet clutches, and direct `7th → 4th` `20 ms` jump.

---

## 1. Verified Engine & Thermodynamic Physics (5.0L Twin-Turbo Flat-Plane V8)

| Parameter | Locked Engineering Value | Notes / Modeling Basis |
|---|---|---|
| **Architecture** | 90° V8, Aluminum Block, Dry-Sump | Mid-rear longitudinal mount, twin-turbocharged |
| **Displacement** | `5,032 cc` (`5.0 L`) | Rated production displacement |
| **Bore × Stroke** | `92.0 mm × 95.25 mm` | Bore/stroke ratio `0.966 : 1` (stroke `R_crank = 47.625 mm`) |
| **Compression Ratio** | `9.0 : 1` | Boost-optimized forged internals |
| **Peak Power** | `1,600 hp` (E85) / `1,280 hp` (95 oct @ `7,800 RPM`) | Dual-fuel KECM map |
| **Peak Torque** | `1,500 Nm` @ `5,100 RPM` | `> 1,000 Nm` plateau across `2,700–6,170 RPM` |
| **Redline** | `8,500 RPM` (`141.67 rev/s`) | Piston mean speed `27.0 m/s` (`2 × 0.09525 × 8500 / 60`) |
| **Crankshaft** | `180°` Flat-Plane Solid Dievar Billet (`12.5 kg`) | World's lightest production V8 crank |
| **Crankpin Angles** | `0° – 180° – 180° – 0°` (4 throws, 2 rods/journal) | Left Bank (Cyls 1–4) & Right Bank (Cyls 5–8) at `90°` V-angle |
| **Zero Flywheel** | Heavy dual-mass flywheel deleted completely | Idle-to-`8,500 RPM` free-rev in `0.213 s` (`> 31,700 RPM/s`) |
| **Firing Order & Interval** | `1–8–3–6–4–5–2–7` (canonical alternating L-R flat-plane)* | `90°` even-fire L-R-L-R interval (`0°, 90°, 180°, 270°, 360°, 450°, 540°, 630°` over `720°`; `180°` per bank) |
| **Firing Frequency (`f0`)** | `f0 = (RPM / 60) × (8 / 2) = (RPM / 60) × 4` | `80.0 Hz` @ `1,200 RPM` • `160.0 Hz` @ `2,400 RPM` • `566.7 Hz` @ `8,500 RPM` |
| **Valvetrain** | DOHC, 4 valves/cyl (`32 valves`), VVT, 3 injectors/cyl | Tumble intake ports + per-cylinder pressure & back-pressure sensors |
| **Valve Lift / Cam Timing*** | Intake `10.8 mm` / Exhaust `10.2 mm` peak lift | Harmonic cam profile: `IVO 14° BTDC`, `IVC 50° ABDC` (`244°`), `EVO 54° BBDC`, `EVC 18° ATDC` (`252°`), `32°` overlap; minimum piston-to-valve clearance `>= 2.2 mm` (zero mesh collision) |
| **Forced Induction** | Twin ceramic ball-bearing turbos + **Koenigsegg Response System** | `20 L` carbon-fiber air tank injecting `20 bar` compressed air into turbine housings to eliminate lag |
| **Boost Pressure** | `1.70 bar` (95 oct) / `1.80–2.20 bar` (E85 surge) | Compressor wheel speed up to `~150,000 RPM` (`4.2–7.8 kHz` aero whine) |

*\*Note: Koenigsegg treats exact cam-lobe lift/duration maps and cylinder-numbering firing strings as proprietary; the harmonic timing & `1–8–3–6–4–5–2–7` alternating-bank sequence above preserve exact `180°` flat-plane / `90°` V8 even-fire physics.*

### Thermodynamic Flow States (Shader & Particle Color Ramp)
1. **Ambient Cold Intake (`~25°C / 298 K`, `1.0 bar`):** Cool cyan `#38bdf8` — laminar air entering front nose duct & carbon airbox.
2. **Turbo-Compressed Charge (`~160–210°C`, `2.7–3.2 bar abs`):** Electric blue-amber `#60a5fa → #f59e0b` — exiting compressor volutes into air-to-water intercooler (`45–60°C`, `#0ea5e9` cooled dense charge).
3. **Peak Combustion Ignition (`~2,200–2,500 K`, `90–115 bar` cyl peak):** Incandescent white-gold `#fff7ed` → `#ff5a1f` — `180°` alternating bank flash synced to `f0 = (RPM/60)*4` phase.
4. **Exhaust Manifold & Turbine Scroll (`~850–980°C`):** Cherry-orange `#ff4500 → #ef4444` emissive glow on thin-wall Inconel headers & turbine housings.
5. **Tailpipe Afterburner Plume (`~720–850°C`):** Amber-orange `#ff7b00` core with E85 blue-cyan `#38bdf8` tip cone under full `1.8–2.2 bar` boost.

---

## 2. Light Speed Transmission (LST) — 3×3 Matrix, 7 Clutches & Exact Ratios

### A. Core Architecture & Mass Savings
- **Total Wet Weight:** `90 kg` including fluids (`~50%` shorter and `30+ kg` lighter than conventional 7-speed DCT transaxles; `-35 kg` saved by deleting heavy dual-mass flywheel, coaxial concentric clutch drum, selector forks, and all synchromesh rings).
- **Zero Synchromesh Rings:** All forward gear pairs remain in **constant helical mesh** with zero balk-ring delay.
- **Three Parallel Shafts (Triangular Cluster):**
  - `S_IN` (Primary Input Shaft — `#38bdf8` cyan torque beam)
  - `S_MID` (Secondary Multiplier Shaft — `#f59e0b` amber torque beam)
  - `S_OUT` (Output Pinion Shaft — `#10b981` emerald torque beam → `3.364` final drive + KED e-diff)
- **Seven Wet Multi-Plate Clutches (`C1..C6` + `C7`):**
  - **Stage A (`C1, C2, C3`)** on `S_IN → S_MID`: selects 1 of 3 primary ratios.
  - **Stage B (`C4, C5, C6`)** on `S_MID → S_OUT`: selects 1 of 3 multiplier ratios (`3 × 3 = 9` forward speeds).
  - **`C7` (Reverse / KED Coupling Clutch):** engages reverse idler reversal (`6.638 : 1`) without a heavy separate reverse layshaft gearset.
  - **Hydraulic Actuation:** Each of the 7 clutches has a dedicated hydraulic actuator & pressure sensor. Normal modulation runs `10–12 bar`; instant `20 ms` full-load clamp surges to `20.0–22.4 bar` (individual clutch stroke `< 2 ms`, full UPOD shift `~20 ms`).

### B. Published Jesko LST Ratios & Constant-Center Integer Tooth Mesh (`ω2 = -ω1 × Z1 / Z2`)
To guarantee mathematically tangent pitch circles (`d_center = m·(Z1 + Z2)/2`) and exact opposite meshing rotation in 3D:
- **Stage A Constant Tooth Sum (`Z_in + Z_mid = 56`, module `m_A`):**
  - Pair `A1`: `Z_in = 15`, `Z_mid = 41` (`r_A1 = 41/15 = 2.7333`, `ω_MID = -ω_IN × 15/41 = -0.3659 · ω_IN`)
  - Pair `A2`: `Z_in = 18`, `Z_mid = 38` (`r_A2 = 38/18 = 2.1111`, `ω_MID = -ω_IN × 18/38 = -0.4737 · ω_IN`)
  - Pair `A3`: `Z_in = 21`, `Z_mid = 35` (`r_A3 = 35/21 = 1.6667`, `ω_MID = -ω_IN × 21/35 = -0.6000 · ω_IN`)
- **Stage B Constant Tooth Sum (`Z_mid + Z_out = 60`, module `m_B`):**
  - Pair `B1` (Low Range `1–3`): `Z_mid = 22`, `Z_out = 38` (`r_B1 = 38/22 = 1.7273`, `ω_OUT = -ω_MID × 22/38`)
  - Pair `B2` (Mid Range `4–6`): `Z_mid = 33`, `Z_out = 27` (`r_B2 = 27/33 = 0.8182`, `ω_OUT = -ω_MID × 33/27`)
  - Pair `B3` (High Range `7–9`): `Z_mid = 43`, `Z_out = 17` (`r_B3 = 17/43 = 0.3953`, `ω_OUT = -ω_MID × 43/17`)
- **Inverse Meshing Sign Law:** Every adjacent meshed pair strictly obeys `ω_driven = -ω_drive × (Z_drive / Z_driven)`. Therefore `S_MID` spins **opposite** to `S_IN`, and `S_OUT` reverses back to spin **same-sign** as `S_IN` (while `C7` reverse engages an idler gear so `S_OUT` flips to `-ω_IN / 6.638`).

| Forward Gear | Published LST Ratio | Mesh Tooth Ratio (`A × B`) | Scene Clutch Pair | Speed @ `8,500 RPM` (`FD=3.364`, `C_tire=2.22m`) |
|---|---|---|---|---|
| **1st** | `4.720 : 1` | `4.721` (`15:41 × 22:38`) | `A1 + B1` (`C1 + C6`) | `71.3 km/h` |
| **2nd** | `3.644 : 1` | `3.646` (`18:38 × 22:38`) | `A2 + B1` (`C2 + C6`) | `92.4 km/h` |
| **3rd** | `2.874 : 1` | `2.879` (`21:35 × 22:38`) | `A3 + B1` (`C3 + C6`) | `117.1 km/h` |
| **4th** | `2.250 : 1` | `2.236` (`15:41 × 33:27`) | `A1 + B2` (**`C1 + C5`** UPOD Target) | `149.6 km/h` |
| **5th** | `1.737 : 1` | `1.727` (`18:38 × 33:27`) | `A2 + B2` (**`C2 + C5`** SKIPPED) | `193.8 km/h` |
| **6th** | `1.370 : 1` | `1.364` (`21:35 × 33:27`) | `A3 + B2` (**`C3 + C5`** SKIPPED) | `245.7 km/h` |
| **7th** | `1.078 : 1` | `1.081` (`15:41 × 43:17`) | `A1 + B3` (**`C1 + C4`** UPOD Cruise) | `312.2 km/h` |
| **8th** | `0.833 : 1` | `0.835` (`18:38 × 43:17`) | `A2 + B3` (`C2 + C4`) | `404.0 km/h` |
| **9th** | `0.657 : 1` | `0.659` (`21:35 × 43:17`) | `A3 + B3` (`C3 + C4`) | `512.3 km/h` (theo. Absolut gearing) |
| **Reverse** | `6.638 : 1` | 3-gear idler reversal | `C7` | `-50.7 km/h` |

- **UPOD ("Ultimate Power On Demand") Direct `7th → 4th` 20 ms Jump Physics:**
  - Predictive ECU polls wheel speed, steering angle, brake pressure, and pedal demand.
  - Simultaneous dual-clutch crossover at `t = 46.80s` (`20 ms` window): `(C1 + C4)` releases `C4` (`22.4 bar → 0 bar`) as `C5` ramps `0 → 22.4 bar` to lock `(C1 + C5)` in **20 ms flat**, bypassing 6th (`C3·C5`) and 5th (`C2·C5`) completely.
  - **Exact Ratio Step:** `r_4 / r_7 = 2.250 / 1.078 = 2.0872×`. At constant `~131 km/h` (`3,570 RPM` in 7th, or rolling `2,400 → 3,570 RPM` approach into `t=46.8s`), engine speed snaps instantaneously to `7,450 RPM` (`f0: 238 Hz → 496.7 Hz`), surging to `8,500 RPM` (`566.7 Hz`, `149.6 km/h`) in Scene 11 under `1.80 bar` twin-turbo boost.

---

## 3. Complete Voiceover Script (Kokoro-82M `am_michael`, speed `1.12`, clean pauses)
| # | Start (s) | Scene | Spoken Narration (Natural Cadence) |
|---|---|---|---|
| 01 | `0.35` | `0.0–5.0` | "Nine gears. Seven clutches. Zero flywheel. Koenigsegg's Light Speed Transmission." |
| 02 | `5.25` | `5.0–10.0` | "This flat-plane twin-turbo V8 snaps to eighty-five hundred RPM in point-two seconds." |
| 03 | `10.25` | `10.0–15.0` | "Conventional dual-clutches step down one by one: seven, six, five, four." |
| 04 | `15.25` | `15.0–20.0` | "Koenigsegg cut the heavy flywheel, concentric drums, and every synchromesh ring." |
| 05 | `20.25` | `20.0–25.0` | "Inside ninety kilograms sit three parallel shafts and two multiplying stages." |
| 06 | `25.25` | `25.0–30.0` | "Stage A picks three gears; Stage B multiplies by three: nine speeds." |
| 07 | `30.25` | `30.0–35.0` | "Seven wet multi-plate clutches clamp at over twenty bar of pressure." |
| 08 | `35.25` | `35.0–40.0` | "Every gear spins in constant mesh, reversing rotation with zero balk delay." |
| 09 | `40.25` | `40.0–45.0` | "Watch UPOD predictive logic: floor it while cruising calmly in seventh gear." |
| 10 | `45.25` | `45.0–50.0` | "One clutch opens as another locks, jumping seventh to fourth in twenty milliseconds." |
| 11 | `50.25` | `50.0–55.0` | "Sixth and fifth vanish completely. No staircase, just instant twin-turbo boost." |
| 12 | `55.25` | `55.0–60.0` | "Three shafts. Seven clutches. Twenty-millisecond shifts: mechanical light speed." |

---

## 4. Strict 9:16 Safe-Framing, Camera Spline & 6-Pillar QA Mathematics

### Viewport & Anti-Over-Zoom Rules (`1080×1920`, `aspect = 0.5625`)
- **Canvas Layout:** Top Editorial HUD `y = 0..380`, **Center 3D Hero Safe Band `y = 390..1460` (`Δy = 1,070 px`, `55.7%` height) & `x = 60..1020` (`Δx = 960 px`, `88.9%` width)**, Bottom Live Telemetry HUD `y = 1490..1920`.
- **Camera Projection:** `THREE.PerspectiveCamera(42, 1080 / 1920, 0.15, 240)` (`fovY = 42°`, `tan(21°) = 0.38386`, `tan(fovX/2) = 0.5625 × 0.38386 = 0.21592`, full horizontal FOV `24.37°`).
- **Minimum Safe Orbit Distance Formula (Zero Over-Zoom / Zero Near-Plane Clipping):**
  - Horizontal constraint (`88.9%` width): `D >= W_half / (0.889 × 0.21592) = 5.21 × W_half`
  - Vertical constraint (`55.7%` height): `D >= H_half / (0.557 × 0.38386) = 4.68 × H_half`
  - Near-plane clearance: `D - R_bound >= 1.50 m` (`>= 10 × near`).
  - **Full Jesko Body (`4.61m × 2.03m × 1.21m`, projected `W_half ≈ 2.10 m`):** `D >= 10.94 m` (locked orbit `11.2–12.4 m`).
  - **Cutaway V8 Engine / LST Core (`R_bound ≈ 0.85–1.05 u`):** `D >= 4.4–5.4 u` (macro gear mesh `D >= 3.2 u` for `W_half = 0.58 u`).
- **C1-Continuous Damped Camera Transitions:** All 24 camera keyframes (`2` keyframes per 5.0s scene: `t_start + 0.25s` and `t_end - 0.35s`) interpolate smoothly via `smoothstep(a.t, b.t, t)` across every 5.0s scene boundary — zero hard cuts, zero static holds, continuous living motion.

---

## 5. Immersive 12-Scene 3D Choreography (`0.0–60.0s`)

1. **`0.0–5.0s` // JESKO ATTACK HERO TRACK REVEAL (`G1→G3`, `3,200→6,800 RPM`)**
   - Wide low-3/4 orbiting camera (`D = 11.4 m`, `look = [0, 0.65, 0]`) around sculpted carbon-fiber Koenigsegg Jesko silhouette on rain-slicked Angelholm test tarmac + active boomerang wing + glowing tri-element LED blades. Top HUD: `01 // KOENIGSEGG JESKO`, Bottom HUD: live `9 SPD | 7 CLUTCH | 90 KG` readout.
2. **`5.0–10.0s` // 5.0L FLAT-PLANE V8 ZERO-FLYWHEEL SNAP (`N/rev`, `1,200→8,500 RPM` in `0.213s`)**
   - Smooth cross-section zoom (`D = 4.6 u`) revealing twin ceramic-bearing turbos glowing cherry orange (`#ff5a1f`), `180°` flat-plane crankshaft (`0°-180°-180°-0°`) spinning with ZERO flywheel disk on the snout, 8 reciprocating pistons (`92×95.25 mm`) & 32 harmonic DOHC valves — instant `8,500 RPM` needle snap at `t=6.50s` + alternating L-R `90°` amber ignition bursts (`f0 = 566.7 Hz`).
3. **`10.0–15.0s` // THE DUAL-CLUTCH BOTTLENECK (`7→6→5→4` sequential `380ms` stairstep)**
   - Split ghost comparison (`D = 4.8 u`): left amber DCT barrel forced to bounce sequentially through `7 → 6 → 5 → 4` with flashing red torque-gap bars (`TORQUE LOSS`). Smooth lateral dolly transition into the dark titanium LST core.
4. **`15.0–20.0s` // STRIPPING AWAY THE DEAD WEIGHT (`-35 KG`, Synchro Delete)**
   - Exploded radial peel (`D = 4.9 u`): heavy flywheel disc & brass synchro cones slide smoothly forward and dissolve wireframe-style, leaving the razor-compact `90 kg` anodized billet LST casing suspended in studio rim light.
5. **`20.0–25.0s` // 3-SHAFT PARALLEL GEOMETRY (`S_IN` / `S_MID` / `S_OUT`)**
   - Translucent glass housing shell (`MeshPhysicalMaterial`, `opacity: 0.16`, `transmission: 0.72`, `roughness: 0.08`, crisp specular rim) at `D = 4.6 u` reveals 3 precision-machined steel parallel shafts arranged in triangular cluster (`S_IN` cyan, `S_MID` amber, `S_OUT` emerald) — ZERO coaxial DCT sleeves!
6. **`25.0–30.0s` // 3×3 MULTIPLICATION MATRIX (`A[1..3] × B[1..3] = 9 GEARS`)**
   - Orbit (`D = 4.8 u`) with glowing laser torque path snaking through Stage A (`3` gear pairs `15:41, 18:38, 21:35` on upper shaft) into Stage B (`3` gear pairs `22:38, 33:27, 43:17` on middle shaft) to Output Pinion. Helical gear pairs visually highlight `3 × 3 = 9` matrix combinations cleanly inside `y=390..1460`.
7. **`30.0–35.0s` // 7 WET MULTI-PLATE CLUTCHES (`C1..C6 + C_REV`, `22.4 BAR`)**
   - Orbital cutaway (`D = 4.2 u`) into concentric grooved friction plate stacks bathed in shimmering amber oil-spray particles (`22.4 BAR` clamp pressure bar surging on bottom HUD). Clutch packs `C1..C7` light sequentially with crisp micro-actuation clearance (`< 2 ms` travel).
8. **`35.0–40.0s` // CONSTANT-MESH KINEMATICS (True Inverse Spin Ratios)**
   - Macro-safe isometric shot (`D = 3.5 u`, still 100% inside center band, zero clipping): meshed spur/helical gears lock teeth cleanly (`Z_sum_A = 56`, `Z_sum_B = 60`), adjacent meshing gears spin in mathematically **opposite** directions at exact inverse tooth-count ratios (`ω2 = -ω1 * Z1/Z2`).
9. **`40.0–45.0s` // UPOD CRUISING STATE (`7TH GEAR`, `2,400→3,570 RPM`, Torque Path `C1 + C4`)**
   - Jesko body ghost-shell + LST core overlaid (`D = 5.4 u`): calm cool-cyan torque beam traces through Stage A clutch `C1` + Stage B clutch `C4` in **7th Gear (`1.078:1`)**, while UPOD predictive radar rings scan throttle, brake & wheel sensors.
10. **`45.0–50.0s` // DIRECT 7TH → 4TH LIGHT-SPEED JUMP (`20 MS`, `3,570→7,450 RPM` / `2,400→7,450` surge)**
    - **Climax Sequence (`D = 4.3 u`):** Instant simultaneous dual-clutch crossover at `t = 46.80s`! `C4` unlocks with hydraulic mist burst as `C5` clamps locked at `22.4 bar` in **20 ms flat** (pairing with `C1`). Cyan-to-fiery-gold plasma torque arc jumps straight across the matrix from 7th (`C1·C4`) directly onto 4th (`C1·C5`, `2.250:1`) — bypassing 6th (`C3·C5`) and 5th (`C2·C5`) completely!
11. **`50.0–55.0s` // SKIPPED GEARS & FULL TWIN-TURBO SURGE (`4TH GEAR`, `1.80–2.20 BAR`, `7,450→8,500 RPM`)**
    - Gears `6` and `5` stay dim/ghosted (`SKIPPED`) while 4th gear shaft glows incandescent emerald-gold (`D = 4.6 u` pulling smoothly back to `8.2 u`), twin turbos spool to `1.80–2.20 BAR`, and exhaust flame-cone particles blast rearward as speed surges `131 → 150 km/h`!
12. **`55.0–60.0s` // KOENIGSEGG JESKO FINALE (`9 GEARS • 7 CLUTCHES • 20 MS`)**
    - Sweeping hero pull-out (`D = 11.8 m`) to full Jesko silhouette on sunset-lit Angelholm runway with active aero wing tilting into low-drag mode alongside holographic wireframe LST ghost glowing inside the rear chassis.

---

## 6. Engine Acoustics & Sound Design Spec (`gen_audio_jesko_lst.py`)
- **Voiceover:** Kokoro-82M (`am_michael`, speed `1.12`), exact timestamps `0.35s..55.25s`, clean pauses, `-4.5 dB` sidechain music ducking.
- **Engine DSP (`Pure NumPy` causal FFT `lp2`, `hp2`, `bp2` — zero scipy):**
  - Physically modeled **5.0L Flat-Plane V8**: `f0 = (RPM / 60) * (8 / 2) = (RPM / 60) * 4` (`80 Hz` @ `1,200 RPM` → `566.7 Hz` @ `8,500 RPM`) with rich odd + even flat-plane shriek harmonics (`k = 1..10`) + intake tumble air-rush.
  - **Twin-Turbo & Response System SFX:** Ceramic bearing compressor whistle (`4.2–7.8 kHz` bandpass tracking boost `0.0 → 2.2 bar`) + `20 bar` air-tank anti-lag hiss burst on throttle tip-in.
  - **Keyframed Mechanical Events:**
    - `t = 6.50s`: `0.213s` zero-flywheel redline bark (`1,200 → 8,500 RPM`) + overrun crackle.
    - `t = 11.2–14.2s`: Simulated DCT sequential `7→6→5→4` power-cut gaps for contrast.
    - `t = 31.0–34.5s`: Crisp `22.4 bar` hydraulic solenoid valve clicks + wet clutch oil-shear whoosh.
    - `t = 46.80s`: Explosive `7th → 4th` `20 ms` hydraulic clutch snap + instant rev-match crack (`238 → 496.7 Hz`) with zero torque gap, surging into `566.7 Hz` E85 twin-turbo howl through `t = 55s`.
- **Music Bed:** `134 BPM` dark Swedish hypercar synthwave (rolling 16th Reese sub-bass + sidechained kick + crisp hi-hats + atmospheric wide pads), mastered at `-14 LUFS` (`loudnorm=I=-14:TP=-1.0:LRA=9`) into `jesko_lst_full_audio.m4a` (`48 kHz` stereo AAC `192 kbps`).
