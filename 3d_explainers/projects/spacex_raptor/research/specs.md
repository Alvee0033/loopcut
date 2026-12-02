# SpaceX Raptor Engine (Full-Flow Staged Combustion) — Engineering & 3D Explainer Specs

> **Project**: `spacex_raptor` | **Format**: `1080×1920` (9:16 Portrait), `60.0s` (`10` scenes × `6.000s` @ `120 BPM`)  
> **Visual Style**: `blueprint_colored_3d` — Multi-color technical CAD cutaway, satin-matte `MeshStandardMaterial` sub-assemblies, crisp dark/cyan `EdgesGeometry` edge-lines, clipping-plane cross-sections, GSAP exploded dismantle (`split: true` on 6/10 scenes), macro cutaways, `EffectComposer` subtle Bloom + SMAA, `InstancedMesh` particles.  
> **Audio Policy**: **Voiceover OFF** (no Kokoro VO / spoken narration) • **BGM ON** (subtle dark-tech underscore) • **SFX ON (`intense`)** synced to `SCORE_DATA`.

---

## 1. Scientifically & Mechanically Accurate Engineering Baseline

The SpaceX **Raptor** is a **Full-Flow Staged Combustion (FFSC)** methalox rocket engine burning **subcooled liquid oxygen (LOX)** and **subcooled liquid methane (LCH₄)**.

| Parameter | Raptor 2 (Flight Baseline) | Raptor 3 (Current Gen) | Modeling / HUD Value |
|---|---|---|---|
| **Cycle** | Full-Flow Staged Combustion (FFSC) | Full-Flow Staged Combustion (FFSC) | `FFSC (100% Staged)` |
| **Propellants** | Subcooled LOX (`~72 K`) / LCH₄ (`~95 K`) | Subcooled LOX (`~72 K`) / LCH₄ (`~95 K`) | `LOX / LCH₄` |
| **Mixture Ratio (O/F)** | `3.6 : 1` (by mass, fuel-rich overall) | `3.6 : 1` | `3.6 : 1` |
| **Main Chamber Pressure (`Pc`)** | `300 bar` (`30.0 MPa` / `4,350 psi`) | `350 bar` (`35.0 MPa` / `5,076 psi`) | `300–350 BAR` |
| **Sea-Level Thrust** | `2.26 MN` (`230 tf` / `510,000 lbf`) | `2.75 MN` (`280 tf` / `617,000 lbf`) | `2.75 MN` |
| **Specific Impulse (`Isp`)** | `327 s` (SL) / `350 s` (Vac, SL bell) | `350 s` (SL) / `380 s` (RVac) | `350 s` |
| **Engine Mass / TWR** | `~1,630 kg` (`~141 : 1`) | `~1,525 kg` (`~184 : 1`) | `1,525 KG / 184:1` |
| **Dimensions** | `3.1 m` height × `1.3 m` nozzle exit | `~3.1 m` height × `1.3 m` nozzle exit | `3.1 m × 1.3 m` |
| **Mass Flow Rate** | `~650–700 kg/s` total | `~790 kg/s` total | `650+ KG/S` |

### A. Why Full-Flow Staged Combustion (FFSC) Works
Unlike open-cycle gas-generator engines (Merlin) or single-shaft fuel-rich staged combustion (RD-180 / RS-25), **100% of both propellants** pass through two dedicated preburners before entering the main combustion chamber:
1. **Oxygen-Rich Preburner (ORP)** → drives **LOX Turbopump**:
   - Receives `~90%` of LOX + `~10%` of LCH₄.
   - Burns **fuel-lean** (`O/F ≈ 30–40 : 1`) at `~580–650 bar`, `~700–850 K`.
   - Hot **gaseous oxygen (GOX)** exhaust spins the LOX turbine (`~33,000 RPM`, `~48 MW` shaft power) and flows directly into the main injector as **hot GOX**.
   - Requires **SX500-class** oxidation-resistant nickel superalloy to prevent metal combustion in high-pressure hot oxygen.
2. **Fuel-Rich Preburner (FRP)** → drives **CH₄ Turbopump**:
   - Receives `~90%` of LCH₄ (pre-heated through the regenerative cooling jacket) + `~10%` of LOX.
   - Burns **fuel-rich** (`O/F ≈ 0.30–0.40 : 1`) at `~580–650 bar`, `~800–950 K`.
   - Hot **gaseous methane (GCH₄)** exhaust spins the CH₄ turbine (`~38,500 RPM`, `~60 MW` shaft power) and flows directly into the main injector as **hot GCH₄**.
3. **Gas-Gas Main Injector & Combustion Chamber**:
   - Coaxial shear/swirl injector elements mix **hot GOX + hot GCH₄** (both already gaseous!) at `300–350 bar` and `~3,720 K` adiabatic flame temperature.
   - Eliminates liquid-droplet atomization delay → `>99.4%` combustion efficiency and rapid, clean throttling (`20%–100%`).
   - Dual-pump independence eliminates the single-shaft inter-propellant helium purge seal (no catastrophic LOX/fuel seal-failure mode).

### B. Turbopump, Regenerative Cooling & Nozzle Kinematics
- **LOX Turbopump**: Single-stage axial inducer + high-head centrifugal impeller (`~33,000 RPM` = `550 Hz` shaft, 7-blade impeller → **`3,850 Hz` blade-pass frequency**), discharge `~640 bar` (up to `800 bar` transient).
- **CH₄ Turbopump**: Axial inducer + dual-stage centrifugal impeller (`~38,500 RPM` = `641.7 Hz` shaft, 7-blade impeller → **`4,492 Hz` blade-pass frequency**), discharge `~680 bar`.
- **Regenerative Cooling Jacket**: `~260` milled **CuCrZr / GRCop-42** copper-alloy axial channels around the chamber and throat. Subcooled LCH₄ enters at `~95 K`, absorbs `~150 MW/m²` peak throat heat flux, and exits supercritical at `~410 K` into the FRP.
- **De Laval Nozzle & TVC Gimbal**: Expansion ratio `ε ≈ 34 : 1` (SL bell), supersonic exhaust `Mach 3.8` (`Ve ≈ 3,430 m/s`), shock-diamond Mach nodes in sea-level plume, dual TVC actuators providing `±15.0°` gimbal deflection.

---

## 2. Blueprint Colored 3D Material & VFX Spec

| Sub-Assembly | Material (`MeshStandardMaterial`, satin-matte) | Edge Highlight (`EdgesGeometry`) |
|---|---|---|
| **LOX Turbopump & ORP** | `#0077B6` / `#00B4D8` (roughness `0.38`, metalness `0.55`) | `#38BDF8` (cyan blueprint wire) |
| **CH₄ Turbopump & FRP** | `#059669` / `#10B981` (roughness `0.38`, metalness `0.55`) | `#34D399` (emerald wire) |
| **Main Injector & Chamber** | `#94A3B8` outer shell / `#D97706` CuCrZr liner | `#0F172A` / `#F59E0B` |
| **Regenerative Channels** | `#EA580C` copper channels + `#38BDF8` cryo trace | `#7DD3FC` |
| **Gimbal Actuators & Frame** | `#475569` gunmetal + `#EF4444` actuator rods | `#CBD5E1` |
| **De Laval Nozzle Bell** | `#1E293B` carbon/Inconel + `#64748B` stiffening rings | `#00E5FF` |

- **Post-Processing**: `EffectComposer` with subtle `UnrealBloomPass` (threshold `0.82`, strength `0.35`, radius `0.40`) + `SMAAPass`.
- **Safe-Framing (1080×1920 Portrait)**: Hero engine assembly constrained within `y = 390..1460 px` (leaving top `0..390` for HUD header/telemetry and bottom `1460..1920` for subtitle/bottom telemetry bar). Zero camera over-zoom or unintended near-plane slicing.

---

## 3. 10-Scene Beat-Locked Choreography (`60.0s` @ `120 BPM`)

Every scene is **3 bars (`6.000s`)** at `120 BPM` (`BEAT_SEC = 0.500s`, `BAR_SEC = 2.000s`). **6 of 10 scenes (`60%`)** use `split: true` physical exploded dismantle, and **5 of 10 scenes (`50%`)** use `macro: true` + clipping planes/translucent housings.

| # | Time (`t0–t1`) | Scene ID | `split` / `cutaway` / `macro` | Camera (`fov`, `dist`, `az0→az1`, `el0→el1`, `target`) | GSAP Choreography & HUD |
|---|---|---|---|---|---|
| **01** | `0.0–6.0s` | `01_raptor_silhouette` | `false / false / false` | `fov:38, dist:6.8, az:-0.55→0.25, el:0.22→0.14, tgt:[0,0.10,0]` | Blueprint edges trace-in + hero turntable rise. **HUD**: `SPACEX RAPTOR ENGINE` / `FULL-FLOW STAGED COMBUSTION • 300–350 BAR` |
| **02** | `6.0–12.0s` | `02_exploded_architecture` | **`true`** `/ false / false` | `fov:40, dist:7.4, az:0.30→0.95, el:0.28→0.18, tgt:[0,0.15,0]` | 6 sub-assemblies axially translate apart (`±1.4 m` spread) with annotated callout leaders. **HUD**: `SIX CORE SUB-ASSEMBLIES` |
| **03** | `12.0–18.0s` | `03_cryo_propellant_feed` | **`true`** `/` **`true`** `/ false` | `fov:36, dist:5.4, az:-0.80→-0.25, el:0.35→0.22, tgt:[0,0.95,0]` | Powerhead manifolds split open; `InstancedMesh` LOX (`#00B4D8`) & LCH₄ (`#10B981`) particle streams route 100% into preburners. **HUD**: `SUBCOOLED CRYO INTAKE` |
| **04** | `18.0–24.0s` | `04_lox_turbopump_macro` | **`true`** `/` **`true`** `/` **`true`** | `fov:32, dist:3.6, az:-0.40→0.35, el:0.18→0.08, tgt:[-0.55,1.05,0]` | LOX pump housing clipping plane reveals spinning axial inducer, 7-blade centrifugal impeller & SX500 turbine (`33,000 RPM`). **HUD**: `OXYGEN-RICH TURBOPUMP` |
| **05** | `24.0–30.0s` | `05_ch4_turbopump_macro` | **`true`** `/` **`true`** `/` **`true`** | `fov:32, dist:3.6, az:0.45→-0.25, el:0.15→0.24, tgt:[0.55,1.05,0]` | CH₄ pump housing explodes radially + clipping plane reveals dual-stage impeller (`38,500 RPM`, `60 MW`). **HUD**: `METHANE TURBOPUMP` |
| **06** | `30.0–36.0s` | `06_dual_preburners` | `false /` **`true`** `/` **`true`** | `fov:34, dist:4.3, az:-0.15→0.45, el:0.12→-0.05, tgt:[0,0.78,0]` | Dual preburner cross-section shows fuel-lean ORP (`35:1`, cyan-white) vs fuel-rich FRP (`0.35:1`, amber-orange). **HUD**: `DUAL STAGED PREBURNERS` |
| **07** | `36.0–42.0s` | `07_gas_gas_injector_chamber` | **`true`** `/` **`true`** `/` **`true`** | `fov:30, dist:3.8, az:0.20→-0.45, el:-0.08→0.12, tgt:[0,0.28,0]` | Injector plate lifts axially revealing coaxial swirl elements; hot GOX + GCH₄ ignite at `350 bar` / `3,720 K`. **HUD**: `GAS-GAS MAIN INJECTOR` |
| **08** | `42.0–48.0s` | `08_regenerative_cooling` | **`true`** `/` **`true`** `/` **`true`** | `fov:31, dist:3.9, az:-0.50→0.20, el:0.05→-0.10, tgt:[0,-0.20,0]` | Outer nozzle jacket peels back; clipping plane exposes `260` milled CuCrZr channels carrying LCH₄ (`95 K → 410 K`). **HUD**: `REGENERATIVE COOLING` |
| **09** | `48.0–54.0s` | `09_gimbal_and_nozzle_exhaust` | `false / false / false` | `fov:40, dist:6.4, az:0.40→-0.40, el:-0.18→0.06, tgt:[0,-0.45,0]` | TVC gimbal actuators sweep `±15°`; `InstancedMesh` Mach 3.8 exhaust plume with shock diamonds. **HUD**: `DE LAVAL NOZZLE & TVC GIMBAL` |
| **10** | `54.0–60.0s` | `10_full_stack_reintegration` | `false / false / false` | `fov:38, dist:7.2, az:-0.35→0.45, el:0.14→0.24, tgt:[0,0.05,0]` | All exploded sub-assemblies snap-lock back into flight stack under full `2.75 MN` thrust. **HUD**: `RAPTOR FULL-FLOW CYCLE` |

---

## 4. Audio & SFX Mix Architecture (Voiceover: OFF)

- **Voiceover**: **DISABLED** (`0` Kokoro VO lines; purely visual HUD telemetry + kinetic sound design).
- **Background Music**: Subtle dark-tech industrial pulse (`120 BPM`, `55 Hz` sub-bass + muted harmonic pad) mixed at **`-20 dBFS`** beneath SFX.
- **Intense Kinetic SFX (`SCORE_DATA` synced)**:
  - **Turbopump Spool**: Synthesized shaft fundamental (`550 Hz` LOX / `642 Hz` CH₄) + 7-blade-pass harmonics (`3.85 kHz` / `4.49 kHz`) ramping with `RPM` telemetry.
  - **Cryogenic Flow**: Bandpass-filtered white/pink noise (`2.5–6.5 kHz`) + pressure-relief valve chirps (`t = 12.0s, 14.0s, 44.0s`).
  - **Preburner & Main Ignition**: Low-end sub-boom (`45–90 Hz`) + high-energy broadband combustion roar (`40–180 Hz`) + supersonic shock-diamond crackle (`t = 30.0s, 36.0s, 48.0s`).
  - **Mechanical Dismantle / Snap-Lock**: Metallic transient impacts + servo sweeps (`t = 6.0s, 18.0s, 24.0s, 42.0s, 50.0s, 54.0s`).
