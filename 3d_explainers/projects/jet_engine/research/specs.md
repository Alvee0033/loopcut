# How a Jet Engine Works (GE90-115B High-Bypass Turbofan) — Engineering & Beat-Sync Spec

> Verified technical, kinematic, thermodynamic, camera, and audio-sync specification for a **60.0s (1080×1920, 9:16)** 3D mechanical explainer modeled on the **General Electric GE90-115B** dual-spool high-bypass turbofan.
> Reference style: `porsche_pdk/` | Beat-sync source of truth: `jet_engine_score.js` (`BPM = 128`, `32 bars = 60.000s`).

---

## 1. Engine Baseline & Exact Physics / Engineering Numbers

| Parameter | Specification |
|---|---|
| **Engine Model** | General Electric **GE90-115B** (Dual-Spool, Axial-Flow, High-Bypass Turbofan) |
| **Static Takeoff Thrust** | `513 kN` (`115,300 lbf`) — `~78%` (`400 kN`) from bypass fan, `~22%` (`113 kN`) from core |
| **Bypass Ratio (BPR)** | `9.0 : 1` (`90%` cold bypass airflow / `10%` core airflow) |
| **Total Mass Airflow** | `1,350 kg/s` (`1,215 kg/s` bypass + `135 kg/s` core) |
| **Overall Pressure Ratio (OPR)** | `42.0 : 1` at max takeoff (`FPR 1.58 × LPC 1.90 × HPC 14.0 ≈ 42.0`) |
| **Fan Diameter / Blades** | `3.25 m` (`128 in`) / `22` wide-chord swept carbon-fiber composite blades |
| **Overall Length / Dry Mass** | `7.28 m` (`287 in`) / `8,762 kg` (`19,316 lb`) |
| **Low-Pressure Spool (N1)** | 1-stage Fan + 3-stage LPC (Booster) + 6-stage LPT on **inner solid shaft** |
| **High-Pressure Spool (N2)** | 10-stage HPC + 2-stage HPT on **outer hollow concentric shaft** |
| **100% N1 / N2 Speeds** | `N1 = 2,550 RPM` (`42.50 Hz`) / `N2 = 10,850 RPM` (`180.83 Hz`) |
| **Spool Speed Ratio (N2 : N1)** | `4.255 : 1` (co-rotating concentric shafts; `N2` spins `4.255×` faster than `N1`) |
| **Combustor Architecture** | Dual-Annular Combustor (DAC), `30` swirl fuel injectors (`12°` spacing), `2` igniters (`180°` apart) |
| **Specific Fuel Consumption (Cruise)** | `~14.9 g/(kN·s)` (`0.526 lb/(lbf·hr)`) |

### A. Rotor Stage Counts, Blade Counts & Stator Vane Kinematics
- **Fan (N1)**: `1` rotor stage (`22` swept blades) + `48` stationary Outlet Guide Vanes (OGVs, `ω = 0`) that straighten swirl into axial thrust.
- **LPC / Booster (N1)**: `3` rotor stages (`54 / 58 / 62` blades) alternating with `3` stationary stator vane rows (`ω = 0`).
- **HPC (N2)**: `10` rotor stages (`46 → 84` progressively shorter blades as annulus narrows) alternating with `10` stator rows (first `4` stages are Variable Stator Vanes, VSVs, pivoting `0°–35°` with N2 RPM).
- **HPT (N2)**: `2` air-cooled single-crystal nickel-superalloy rotor stages (`72 / 76` blades) + `2` Nozzle Guide Vane (NGV) stator rows.
- **LPT (N1)**: `6` rotor stages (`80 → 108` progressively taller blades as gas expands) + `6` stator rows.

### B. Accessory Gearbox (AGB) & Radial Drive Shaft Inverse Meshing Ratios
Power for fuel pumps, oil pumps, and the Integrated Drive Generator (IDG) is extracted from the **N2 spool** via a radial tower shaft and external Accessory Gearbox:
- **N2 Bevel Pinion → Tower Shaft**: `Z_N2 = 24` teeth driving `Z_tower = 36` teeth → **ratio `0.667 : 1`** (`7,233 RPM` @ 100% N2, orthogonal 90° bevel mesh).
- **AGB Spur Gear Train (Inverse Meshing)**:
  - Input Spur `Z1 = 30` (`+7,233 RPM`) → Idler Spur `Z2 = 45` (`ω2 = -ω1 × 30/45 = -4,822 RPM`, **inverse rotation**) → Fuel/IDG Drive `Z3 = 20` (`ω3 = +ω1 × 30/20 = +10,850 RPM`).

### C. Continuous Combustion ("Firing Order" Equivalent) vs. Piston Reference
- Unlike an intermittent 4-stroke piston engine (e.g., flat-six `1-6-2-4-3-5` firing every `120°` crankpin angle), a turbofan executes the **Brayton Cycle simultaneously and continuously** across axial stations.
- **Injector Staging ("Firing Geometry")**: `30` radial swirl nozzles spaced every `12°` around the `360°` annulus atomize Jet-A1 fuel into a continuous toroidal vortex flame stabilized by primary/dilution air holes.
- **Valvetrain / Cam Timing Equivalent**: Variable Bleed Valves (VBVs) between LPC/HPC and Variable Stator Vanes (VSVs) modulate airflow continuously as a function of N2 (`0%` open at takeoff, `100%` bleed at idle to prevent compressor stall/surge).

### D. Thermodynamic Flow States (Cold Intake → Hot Ignition → Exhaust)
| Station | Location | Temp (`K` / `°C`) | Pressure (`kPa` / `bar`) | Velocity | Particle / Shader Color |
|---|---|---|---|---|---|
| **0 / 2** | Ambient / Fan Intake | `288 K` / `15 °C` | `101.3 kPa` / `1.00 bar` | `180 m/s` | Cool Cyan `#00E5FF` |
| **18** | Cold Bypass Duct Exit | `328 K` / `55 °C` | `160.0 kPa` / `1.58 bar` | `340 m/s` | Electric Blue `#0EA5E9` |
| **2.5** | LPC Booster Exit | `365 K` / `92 °C` | `304.0 kPa` / `3.00 bar` | `145 m/s` | Ice Blue `#38BDF8` |
| **3** | HPC Exit / Combustor Inlet | `890 K` / `617 °C` | `4,255 kPa` / `42.0 bar` | `110 m/s` | Amber-Gold `#F59E0B` |
| **4** | Combustor Exit / HPT Inlet | `1,780 K` / `1,507 °C` | `4,085 kPa` / `40.3 bar` | `210 m/s` | Incandescent `#FF5500` → `#FFF3B0` |
| **4.5** | HPT Exit / LPT Inlet | `1,280 K` / `1,007 °C` | `1,150 kPa` / `11.3 bar` | `360 m/s` | Crimson-Orange `#EA580C` |
| **5 / 8** | Core Exhaust Nozzle | `820 K` / `547 °C` | `165.0 kPa` / `1.63 bar` | `540 m/s` | Hot Red-Orange `#DC2626` |

---

## 2. Three.js Stage, Safe-Framing Math & Continuous Kinematics

- **Canvas & Aspect**: `1080 × 1920` (`aspect = 0.5625`).
- **Camera Projection**: `PerspectiveCamera(fov = 42, aspect = 0.5625, near = 0.25, far = 200)`.
  - Vertical half-FOV: `tan(21°) = 0.3839`. Horizontal half-FOV: `0.5625 × 0.3839 = 0.2159`.
- **Normalized 3D Model Scale**: `1 Three.js unit = 1.0 m`. Engine spans `x ∈ [-3.64, +3.64]` (`7.28` units long), max fan nacelle radius `R_max = 1.75` units (`3.50` units diameter).
- **Safe-Framing Target (`y = 390..1460 px`)**:
  - Safe height = `1070 px` (`55.7%` of `1920`), center at `y = 925 px` (`0.018` NDC above screen center, achieved via `lookAt.y = -0.15` offset).
  - **Wide Orbit (`d = 21.0`)**: Horizontal span = `9.07` units (`7.28 / 9.07 = 80.3%` of `1080 px` width); vertical span = `16.12` units (`3.50 / 16.12 = 21.7%` height). Zero clipping.
  - **Macro Cutaway (`d = 7.5 – 10.5`)**: Nearest surface to camera is always `>= d - 1.75 = 5.75 units >> near (0.25)`. **Zero near-plane slicing.**
- **Smooth Camera Interpolation**: Exponentially damped cubic-bezier / `smoothstep` interpolation (`alpha = 1 - Math.exp(-6.5 * dt)`) triggered strictly at `SCORE[n].t` beat boundaries; `motionBlur: true` triggers a `140 ms` radial/directional canvas blur + HUD telemetry step-jump.
- **Continuous Cutaway Kinematics**: Upper `150°` nacelle & casing shell smoothly translates/fades (`opacity: 1 → 0.12`, `y: +1.8`) at `t = 3.750s`, exposing continuous N1/N2 rotation (`θ_N1 += ω_N1 * dt`, `θ_N2 = 4.255 * θ_N1`), AGB inverse spur gears, and GPU-instanced thermodynamic airflow streamlines.

---

## 3. 12 Scenes (60.0s), Kokoro VO Lines, Audio Frequency & Beat Grid

### Acoustic & Firing Frequency Formulas
- **Piston Reference Formula**: `f_piston = (RPM / 60) × (cylinders / 2)`
- **Turbofan Blade-Passing Frequency (BPF)**: `BPF = (RPM / 60) × N_blades`
  - **N1 Fan (22 blades)** @ `2,550 RPM`: `(2550 / 60) × 22 = 935 Hz` (sub-harmonic buzzsaw `42.5 Hz` fundamental)
  - **N2 HPC Stage 1 (46 blades)** @ `10,850 RPM`: `(10850 / 60) × 46 = 8,318 Hz` (jet compressor whine)
  - **Combustor & Jet Exhaust Roar**: Broadband `80–250 Hz` core rumble + `40–160 Hz` shear-layer roar.

### Master Beat Grid & 12-Scene Breakdown (`BPM = 128`, `BEAT_SEC = 0.46875s`, `BAR_SEC = 1.875s`)

| # | Scene (`t_start – t_end`) | `SCORE` Beats (`bar:beat / t`) | Camera & Safe Distance (`FOV 42°`) | Kokoro VO Line (`am_michael`, `SPEED=0.98`) | Mechanical SFX Cues |
|---|---|---|---|---|---|
| **1** | `intro_wide` (`0.000–3.750s`) | `1:1 (0.000)` `MB` · `1:3 (0.938)` `MB` · `2:1 (1.875)` | `orbit_wide` (`d=21.0`) → `push_in_fan` (`d=14.0`) → `orbit_front_34` (`d=16.5`) | `(0.25s)` "One hundred fifteen thousand pounds of thrust, from a single spinning core." | `whoosh_cinematic` + `bass_boom` + `turbine_spool` ramp |
| **2** | `cutaway_split` (`3.750–7.500s`) | `3:1 (3.750)` `MB` · `4:1 (5.625)` | `orbit_side_cut` (`d=20.0`) → `crane_bypass` (`d=18.0`) | `(3.90s)` "Ninety percent of the air bypasses the core. Only ten percent ever burns." | `mechanical_clunk` (casing split) + `snap` |
| **3** | `intake_fan` (`7.500–13.125s`) | `5:1 (7.500)` `MB` · `6:1 (9.375)` · `7:1 (11.250)` | `macro_fan_front` (`d=10.5`) → `orbit_fan_blades` (`d=9.5`) → `pan_bypass_duct` (`d=12.0`) | `(7.70s)` "Twenty-two carbon-fiber blades swallow thirteen hundred kilograms of cold air every second." | `whoosh_snap` + `935 Hz` fan BPF hum + `ui_pop` |
| **4** | `lpc_booster` (`13.125–18.750s`) | `8:1 (13.125)` `MB` · `9:1 (15.000)` · `10:1 (16.875)` | `macro_lpc` (`d=9.0`) → `orbit_lpc_stator` (`d=8.5`) → `dolly_to_hpc` (`d=8.0`) | `(13.35s)` "Three booster stages triple the pressure, feeding the core through alternating stator vanes." | `mechanical_clunk` + `ui_pop` + `whoosh_snap` |
| **5** | `hpc_compression` (`18.750–24.375s`) | `11:1 (18.750)` `MB` · `12:1 (20.625)` · `13:1 (22.500)` | `macro_hpc` (`d=8.2`) → `orbit_hpc_stages` (`d=7.8`) → `crane_hpc_exit` (`d=8.5`) | `(18.95s)` "Ten high-pressure stages crush that air forty-two to one, superheating it to six hundred degrees." | `bass_boom` + rising `8.3 kHz` HPC whine + `snap` |
| **6** | `combustor_ignition` (`24.375–30.000s`) | `14:1 (24.375)` `MB` · `15:1 (26.250)` · `16:1 (28.125)` | `macro_combustor` (`d=7.5`) → `orbit_injectors` (`d=7.5`) → `pan_flame_front` (`d=8.5`) | `(24.60s)` "Thirty swirl injectors atomize fuel into a continuous fifteen-hundred-degree flame front." | `ignition_boom` + `combustor_roar` (`120 Hz` rumble) |
| **7** | `hpt_drive` (`30.000–35.625s`) | `17:1 (30.000)` `MB` · `18:1 (31.875)` · `19:1 (33.750)` | `macro_hpt` (`d=7.8`) → `orbit_hpt_nozzle` (`d=7.5`) → `dolly_to_lpt` (`d=9.0`) | `(30.20s)` "Superheated gas blasts through two single-crystal turbine stages, spinning the high-pressure shaft." | `bass_boom` + `ui_pop` + `whoosh_snap` |
| **8** | `lpt_expansion` (`35.625–41.250s`) | `20:1 (35.625)` `MB` · `21:1 (37.500)` · `22:1 (39.375)` | `macro_lpt` (`d=9.0`) → `orbit_lpt_stages` (`d=9.5`) → `crane_shaft_view` (`d=12.5`) | `(35.85s)` "Six low-pressure turbine stages harvest the remaining energy to drive the giant front fan." | `mechanical_clunk` + `ui_pop` + `snap` |
| **9** | `dual_spool_kinematics` (`41.250–46.875s`) | `23:1 (41.250)` `MB` · `24:1 (43.125)` · `25:1 (45.000)` | `xray_spools` (`d=13.5`) → `macro_agb_gears` (`d=8.0`) → `orbit_spools_34` (`d=14.0`) | `(41.45s)` "Two concentric shafts spin independently, with the inner core running four times faster." | `bass_boom` + `mechanical_clunk` (AGB spur mesh) |
| **10** | `exhaust_thrust` (`46.875–50.625s`) | `26:1 (46.875)` `MB` · `27:1 (48.750)` | `orbit_rear_nozzle` (`d=14.5`) → `pan_thrust_plume` (`d=16.0`) | `(47.10s)` "Cold bypass and hot core exhaust merge at the nozzle, firing backward to push forward." | `afterburner_whoosh` + `bass_boom` (`55 Hz` jet roar) |
| **11** | `full_power_cycle` (`50.625–56.250s`) | `28:1 (50.625)` `MB` · `29:1 (52.500)` · `30:1 (54.375)` | `orbit_full_flow` (`d=19.5`) → `crane_thermal_map` (`d=18.5`) → `orbit_hero_low` (`d=17.5`) | `(50.85s)` "Cold intake, forty-two-to-one compression, continuous ignition, and pure reaction thrust." | `whoosh_cinematic` + `ui_pop` + `snap` |
| **12** | `outro_hero` (`56.250–60.000s`) | `31:1 (56.250)` `MB` · `32:1 (58.125)` · `32:3 (59.063)` | `pullback_wide` (`d=21.5`) → `orbit_lock_end` (`d=22.0`) | `(56.45s)` "Suck, squeeze, bang, blow—the relentless Brayton cycle of modern flight." | `whoosh_cinematic` + `bass_boom` + final `snap` |

*(Note: `MB` indicates `motionBlur: true` in `jet_engine_score.js`, triggering a `140 ms` canvas motion-blur flash and HUD telemetry step-jump.)*
