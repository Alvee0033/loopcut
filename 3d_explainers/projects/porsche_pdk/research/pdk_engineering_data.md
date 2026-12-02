# Porsche PDK (Porsche Doppelkupplungsgetriebe) — Engineering & Scientific Reference

> Verified technical specification for 3D mechanical modeling, kinematic animation, HUD telemetry, and audio synthesis of the **Porsche 911 GT3 RS (992)** 7-Speed PDK Dual-Clutch Gearbox.

---

## 1. Vehicle & Engine Baseline — 911 GT3 RS (992)

| Parameter | Specification |
|---|---|
| **Engine Type** | Naturally Aspirated 4.0L Water-Cooled Flat-Six (Boxer, 180° opposed) |
| **Displacement** | `3,996 cc` |
| **Bore × Stroke** | `102.0 mm × 81.5 mm` |
| **Compression Ratio** | `13.3 : 1` |
| **Peak Power** | `525 PS` (`386 kW` / `518 hp`) @ `8,500 RPM` |
| **Peak Torque** | `465 Nm` (`343 lb-ft`) @ `6,300 RPM` |
| **Redline** | `9,000 RPM` (`150 Hz` crank speed) |
| **Firing Order** | `1 – 6 – 2 – 4 – 3 – 5` (3 combustions per crankshaft rev → `450 Hz` @ 9,000 RPM) |
| **Valvetrain** | 4 valves/cyl, VarioCam, DLC-coated rigid rocker arms, 6 individual throttle bodies (ITBs) |
| **Lubrication** | True dry-sump, 7 scavenge stages |

---

## 2. 7-Speed PDK Transmission Architecture (ZF 7DT75 / Motorsport Spec)

Unlike a planetary torque-converter automatic, a PDK is **two parallel manual gearboxes** sharing a single magnesium/aluminum housing and driven by two wet multi-plate clutches (**K1** and **K2**):

### A. Dual Wet Multi-Plate Clutch Pack (Input Side)
- **K1 (Outer / Larger Clutch)**: Drives the **solid inner input shaft** → **Odd gears: 1, 3, 5, 7 + Reverse**.
- **K2 (Inner / Nested Clutch)**: Drives the **hollow outer concentric input shaft** → **Even gears: 2, 4, 6**.
- **Cooling**: Oil-bathed wet multi-plate friction discs dissipate heat during launch control (`8,000+ RPM` clutch dump) and rapid track downshifts.

### B. Concentric Input Shafts (The Core Mechanical Trick)
- **Inner Solid Shaft (`S1`)**: Passes straight through the center of `S2` to carry odd-gear drive gears (`1, 3, 5, 7, R`).
- **Outer Hollow Shaft (`S2`)**: Coaxial sleeve surrounding `S1`, carrying even-gear drive gears (`2, 4, 6`).
- Both shafts spin **independently** at different angular velocities when one clutch is open and the other is closed.

### C. Pre-Selection & Zero-Torque-Interruption Handover
1. **Driving in 3rd Gear**:
   - `K1` is **LOCKED** (torque flows Engine → `K1` → Inner Shaft `S1` → 3rd Gear → Output Pinion → Rear Differential).
   - Mechatronics TCU predicts acceleration and slides the **4th-gear dog-ring synchronizer** into mesh on the idle `S2` shaft while `K2` remains **OPEN**.
2. **Upshift Trigger (3rd → 4th)**:
   - Electro-hydraulic proportional valves simultaneously **release `K1` pressure** and **ramp `K2` pressure** over an **~8 ms clutch overlap** (total shift event `< 20–100 ms`, vs. `200–400 ms` manual).
   - Zero power gap: wheel torque never drops to zero.
   - Engine speed drops smoothly from `9,000 RPM` to `9,000 × (1.34 / 1.72) ≈ 7,012 RPM` in milliseconds.

---

## 3. Exact 992 GT3 RS 7-Speed PDK Gear Ratios

| Gear | Shaft / Clutch | Ratio | Theoretical Speed @ 9,000 RPM (approx. 335/30R21 tire) |
|---|---|---|---|
| **1st** | `S1 / K1` (Odd) | `3.75 : 1` | ~78 km/h |
| **2nd** | `S2 / K2` (Even) | `2.38 : 1` | ~123 km/h |
| **3rd** | `S1 / K1` (Odd) | `1.72 : 1` | ~170 km/h |
| **4th** | `S2 / K2` (Even) | `1.34 : 1` | ~218 km/h |
| **5th** | `S1 / K1` (Odd) | `1.11 : 1` | ~263 km/h |
| **6th** | `S2 / K2` (Even) | `0.96 : 1` | ~304 km/h |
| **7th** | `S1 / K1` (Odd) | `0.84 : 1` | ~296 km/h (drag-limited) |
| **Reverse** | `S1 / K1` | `3.42 : 1` | — |
| **Final Drive** | Rear Axle / PTV+ e-LSD | `4.27 : 1` | — |

### RPM Drop Math Across Upshifts (from 9,000 RPM)
- `1st → 2nd`: `9,000 × (2.38 / 3.75)` = **5,712 RPM**
- `2nd → 3rd`: `9,000 × (1.72 / 2.38)` = **6,504 RPM**
- `3rd → 4th`: `9,000 × (1.34 / 1.72)` = **7,012 RPM**
- `4th → 5th`: `9,000 × (1.11 / 1.34)` = **7,455 RPM**
- `5th → 6th`: `9,000 × (0.96 / 1.11)` = **7,784 RPM**

---

## 4. Acoustic & Kinematic Signatures for Audio/Visual Sync
- **Flat-Six Firing Frequency**: `f0 = (RPM / 60) × 3`
  - `1,000 RPM` idle → `50 Hz`
  - `6,500 RPM` → `325 Hz`
  - `9,000 RPM` redline → `450 Hz` (distinctive Porsche flat-six metallic rasp + intake ITB howl)
- **8 ms PDK Upshift Signature**: Instantaneous pitch step-down (`9,000 → 7,012 RPM`) with a sharp **exhaust ignition-cut "BRAP/CRACK"** (~40 ms) as ECU momentarily retards timing during clutch handover, followed by zero-gap acceleration.
- **PDK Downshift Blip**: Automated throttle-blip rev-match (`6,500 → 8,800 RPM` in ~60 ms) before `K1/K2` engagement.

---

## 5. Sources
- Porsche Newsroom / Technical Press Kit: 911 GT3 RS (992) Specifications & 7-Speed PDK
- ZF 7DT75 / Porsche Doppelkupplungsgetriebe Architecture
- Wikimedia Commons: Reference photography & transmission cutaway diagrams in `../references/`
