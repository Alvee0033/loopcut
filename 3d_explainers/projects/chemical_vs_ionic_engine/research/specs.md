# Chemical Rocket Engine vs Ionic Engine — Engineering & Production Specs (30s, 1080×1920, 128 BPM)

## 1. Visual & Architectural Contract
- **Style**: `dot_matrix_3d` — Retro-Technical Cel-Shaded 3D (`MeshToonMaterial` + inverted-hull `BackSide` dark ink outlines + solid 3D mechanical assemblies, cutaways, test-stands, and tiled/grid studio walls) passed through `EffectComposer` (`UnrealBloomPass` + custom screen-space GLSL Dot-Matrix Halftone `ShaderPass` with `6px–8px` periodic circular dot-matrix lattice + subtle micro-grid contrast). **No floating point-cloud `THREE.Points`.**
- **Gold-Standard Architecture**: Matches `helicopter_works_score.js` and `helicopter_works_react.js`:
  - `setScissorTest(true)` dual-viewport split-screen (`split: true`, `slowMo: true` in 4/10 = **40%** of scenes: Scenes 3, 6, 7, 9).
  - Continuous camera sweep `az0 -> az1`, `el0 -> el1`, `dist -> dist1` per scene.
  - Exploded sub-assembly dismantle & clipping/wireframe cutaways in **8/10 = 80%** of scenes (Scenes 2, 3, 4, 5, 6, 7, 8, 10).
- **Safe-Framing & Zero Over-Zoom**:
  - Canvas: `1080 × 1920` (9:16 vertical).
  - Primary hero bounding envelope: `x = 80..1000`, `y = 400..1440` (strictly inside `y = 390..1460` safe zone, clear of top HUD headline and bottom telemetry bar).
  - Main camera `fov`: `44°–46°`, `dist` = `1.8×–2.8×` active assembly bounding radius.
  - Macro cutaway viewport (`microDist`, `microFov = 42°–45°`): `>= 15%` margin on all four sides of the secondary scissor viewport.
- **Direction & Mood**: `cameraEnergy=dynamic`, `colorMood=warm_cinematic` (amber/copper/crimson rocket vs cyan/indigo/violet ion on warm slate-charcoal grid), `hudStyle=kinetic_labels`, `vfxDensity=balanced`, `transitionStyle=beat_cut`.

---

## 2. Verified Physics & Engineering Numbers

### A. Chemical Rocket Engine (Full-Flow Staged Combustion Methalox — Raptor-2 Class)
| Parameter | Value | Notes / Derivation |
|---|---|---|
| **Propellants** | Liquid Oxygen ($\text{LOX}$) + Liquid Methane ($\text{LCH}_4$) | Cryogenic; $\text{O/F}$ mixture ratio **$3.6 : 1$** by mass |
| **Sea-Level Thrust ($F_{SL}$)** | **$2,256\text{ kN}$** ($230\text{ tf}$ / $507,000\text{ lbf}$) | Vacuum thrust $2,530\text{ kN}$ |
| **Specific Impulse ($I_{sp}$)** | **$327\text{ s}$** (SL) / **$350\text{ s}$** (Vac, $\varepsilon=34.3$) | $v_e = I_{sp} \cdot g_0 = 3,207\text{ m/s}$ (SL), $3,432\text{ m/s}$ (Vac) |
| **Propellant Mass Flow ($\dot{m}$)** | **$703\text{ kg/s}$** ($\sim 550\text{ kg/s}$ LOX + $153\text{ kg/s}$ $\text{LCH}_4$) | $\dot{m} = F_{SL} / v_e = 2,256,000 / 3,207 \approx 703.5\text{ kg/s}$ |
| **Chamber Pressure ($P_c$)** | **$300\text{ bar}$** ($30.0\text{ MPa}$ / $4,351\text{ psi}$) | Full-flow dual preburners feed gas-gas into main chamber |
| **Combustion Temp ($T_c$)** | **$3,550\text{ K}$** ($\approx 3,277^\circ\text{C}$) | Regeneratively cooled copper-alloy ($\text{CuCrZr}$) liner |
| **Turbopump Speed & Power** | **$32,000\text{ RPM}$** (**$533.3\text{ Hz}$** shaft) / **$75\text{ MW}$** | Dual shafts (oxidizer-rich & fuel-rich preburner turbines) |
| **De Laval Nozzle Geometry** | Throat $D_t = \mathbf{0.258\text{ m}}$, Exit $D_e = \mathbf{1.30\text{ m}}$ | Expansion ratio $\varepsilon = A_e / A_t = \mathbf{25.4\text{–}34.3}$; $M_t = 1.0 \rightarrow M_e \approx 3.8\text{–}4.2$ |
| **Engine Mass & TWR** | **$1,630\text{ kg}$** / **TWR $> 135 : 1$** | Built for high-thrust planetary liftoff; burn time $\sim 160\text{–}390\text{ s}$ |

### B. Ionic Engine (Gridded Electrostatic Xenon Ion Thruster — NASA NEXT-C Class)
| Parameter | Value | Notes / Derivation |
|---|---|---|
| **Propellant** | **Xenon ($\text{Xe}$)**, atomic mass $131.29\text{ u}$ | Stored supercritical at **$186\text{ bar}$** ($18.6\text{ MPa}$); $12.13\text{ eV}$ first ionization |
| **Input Electrical Power ($P_{in}$)** | **$6.9\text{ kW}$** (throttleable $0.54\text{–}6.9\text{ kW}$) | Jet power $P_{jet} = \frac{1}{2} F v_e \approx 4.85\text{ kW}$; $\eta \approx 70\%$ |
| **Thrust ($F$)** | **$236\text{ mN}$** (**$0.236\text{ N}$**) | Equivalent to weight of $\sim 24\text{ g}$ on Earth |
| **Specific Impulse ($I_{sp}$)** | **$4,190\text{ s}$** | **$12.8\times$** higher fuel efficiency than chemical SL ($327\text{ s}$) |
| **Exhaust Velocity ($v_e$)** | **$41,090\text{ m/s}$** ($41.1\text{ km/s}$ effective) | Ideal $\text{Xe}^+$ @ $1,800\text{ V}$: $\sqrt{2 q V / m_{Xe}} = \mathbf{51,434\text{ m/s}}$ |
| **Propellant Mass Flow ($\dot{m}$)** | **$5.74\text{ mg/s}$** ($5.74 \times 10^{-6}\text{ kg/s}$) | **$122\text{ million}\times$** lower mass flow than chemical ($703\text{ kg/s}$) |
| **Hollow Cathode Emitter** | $\text{BaO-W}$ insert at **$1,100^\circ\text{C}$** | Thermionic electron emission into discharge chamber |
| **Magnetic Confinement** | **$\text{SmCo}$ Ring-Cusp Magnets**, **$200\text{–}400\text{ G}$** | Traps primary electrons in helical paths to maximize $\text{Xe}$ ionization |
| **Electrostatic Grids** | Screen: **$+1,800\text{ V}$** / Accel: **$-210\text{ V}$** | Dual molybdenum grids, $\sim 15,000$ apertures, $0.5\text{–}1.0\text{ mm}$ gap |
| **Beam Current & Neutralizer** | **$3.52\text{ A}$** $\text{Xe}^+$ beam | External neutralizer cathode injects $e^-$ to prevent spacecraft charging |
| **Operational Lifetime** | **$> 50,000\text{ hours}$** ($\sim 5.7\text{ years}$ continuous) | $> 860\text{ kg}$ $\text{Xe}$ total throughput; deep-space $\Delta v$ champion |

### C. Direct Comparison Ratios (Displayed in HUD & Scene 9/10)
- **Thrust Ratio**: $2,256,000\text{ N} / 0.236\text{ N} \approx \mathbf{9,559,322 : 1}$ (**$9.56\text{ million}\times$**)
- **Exhaust Velocity / $I_{sp}$ Ratio**: $41,090 / 3,207 \approx \mathbf{12.81 : 1}$ (**$12.8\times$**)
- **Mass Flow Ratio**: $703\text{ kg/s} / 5.74 \times 10^{-6}\text{ kg/s} \approx \mathbf{122,473,867 : 1}$
- **Chamber Pressure vs Discharge**: **$300\text{ bar}$** thermal expansion vs **$\sim 10^{-3}\text{ mbar}$** plasma + **$1,800\text{ V}$** electrostatic field

---

## 3. 10 Beat-Locked Scenes (30.000 s @ 128 BPM)
`BPM = 128`, `BEAT_SEC = 0.46875 s`, `BAR_SEC = 1.87500 s`, `16 bars = 30.000 s exact`.
All timings match `chemical_vs_ionic_engine_score.js` (`window.CHEM_ION_SCORE`).

| # | Bar.Beat | Time (s) | Dur (s) | Scene Headline | Mode & Kinematics | Camera & Safe Framing (`1080×1920`) |
|---|---|---|---|---|---|---|
| **1** | `1.1 – 2.3` | `0.000 – 2.813` | `2.813` | **BRUTE FORCE VS EFFICIENCY** | Dual test-stand reveal; idle cryo vent vs subtle cyan cathode glow | `fov:46`, `dist:15.5→14.2`, `az:-36→-14`, `el:16→18`, `target:[0,0.3,0]` |
| **2** | `2.3 – 4.1` | `2.813 – 5.625` | `2.813` | **32,000 RPM TURBOPUMP HEART** | Chemical powerhead `explode:0.85`; dual turbopump impellers spin (`533 Hz` visual harmonic) | `fov:44`, `dist:8.6→7.9`, `az:-14→24`, `el:20→24`, `target:[-2.4,1.55,0]` |
| **3** | `4.1 – 5.3` | `5.625 – 8.438` | `2.813` | **300 BAR COAXIAL INJECTOR** | **`split:true, slowMo:true`**: Main cutaway (`explode:0.55`) + Macro coaxial swirl injector (`3.6:1` O/F) | Main `dist:8.2→7.6`, `az:24→48`; Macro `microDist:3.1`, `microFov:42` (`>=15%` margin) |
| **4** | `5.3 – 7.1` | `8.438 – 11.250` | `2.813` | **3,550 K DE LAVAL NOZZLE** | Chamber & nozzle half-cutaway; `3,550 K` core $\rightarrow$ `0.258 m` throat ($M=1$) $\rightarrow$ shock-diamond plume | `fov:46`, `dist:10.2→9.4`, `az:48→16`, `el:14→10`, `target:[-2.4,-0.55,0]` |
| **5** | `7.1 – 9.1` | `11.250 – 15.000` | `3.750` | **XENON FEED & CATHODE** | Ion thruster `explode:0.90`; `186 bar` Xe tank + piezo valve + `1,100°C` $\text{BaO-W}$ hollow cathode | `fov:44`, `dist:8.4→7.8`, `az:-42→-12`, `el:18→22`, `target:[2.4,1.25,0]` |
| **6** | `9.1 – 10.3` | `15.000 – 17.813` | `2.813` | **MAGNETIC CUSP IONIZER** | **`split:true, slowMo:true`**: Discharge cutaway (`explode:0.50`) + Macro `300 G` $\text{SmCo}$ ring-cusp field | Main `dist:7.8→7.3`, `az:-12→26`; Macro `microDist:2.9`, `microFov:42` (`>=15%` margin) |
| **7** | `10.3 – 12.1` | `17.813 – 20.625` | `2.813` | **1,800 V ELECTROSTATIC GRIDS** | **`split:true, slowMo:true`**: Dual molybdenum grids `explode:0.95` + Macro $+1,800\text{ V}/-210\text{ V}$ aperture acceleration | Main `dist:7.6→7.1`, `az:26→52`; Macro `microDist:2.75`, `microFov:42` (`>=15%` margin) |
| **8** | `12.1 – 13.3` | `20.625 – 23.438` | `2.813` | **NEUTRALIZER & PLASMA PLUME** | External neutralizer injects $e^-$ into `3.52 A` $\text{Xe}^+$ beam; crisp cyan-violet collimated plume | `fov:46`, `dist:9.2→8.6`, `az:52→18`, `el:14→18`, `target:[2.4,-0.65,0]` |
| **9** | `13.3 – 15.1` | `23.438 – 26.250` | `2.813` | **703 KG/S VS 5.74 MG/S** | **`split:true, slowMo:true`**: Side-by-side active plume comparison (`3.2 km/s` vs `41.1 km/s`) | Left `dist:9.8→9.2`, `target:[-2.4,0.1,0]`; Right `microDist:9.0`, `target:[2.4,0.1,0]` |
| **10** | `15.1 – 17.1` | `26.250 – 30.000` | `3.750` | **LIFTOFF OR DEEP SPACE** | Full dual-engine exploded cutaway lock; `TWR 135:1` vs `50,000+ hr` deep-space burn (`isEnding:true`) | `fov:46`, `dist:14.8→16.0`, `az:-26→22`, `el:18→22`, `target:[0,0.25,0]` |

---

## 4. Kokoro Voiceover (`af_heart`, `speed = 0.97`, Zero Overlap)
10 punchy lines (1 per scene, max ~2.5s spoken duration, `>= 0.25s` breathing room before next scene cut):

| Scene | Start (s) | Max End (s) | Spoken Line (`af_heart`, `0.97x`) |
|---|---|---|---|
| **1** | `0.15` | `2.55` | "Two thousand kilonewtons of fire versus a quarter newton of ions." |
| **2** | `2.95` | `5.35` | "First, the chemical rocket: dual turbopumps spin at thirty-two thousand RPM." |
| **3** | `5.75` | `8.15` | "Three hundred bar of oxygen and methane swirl through the coaxial injector." |
| **4** | `8.55` | `10.95` | "Three thousand five hundred kelvin plasma blasts out the De Laval bell." |
| **5** | `11.40` | `14.50` | "Now the ion thruster: supercritical xenon trickles at five point seven milligrams per second." |
| **6** | `15.15` | `17.55` | "Magnetic cusps trap electrons, stripping xenon atoms into glowing plasma." |
| **7** | `17.95` | `20.35` | "Eighteen hundred volts across dual molybdenum grids slings ions at forty-one kilometers per second." |
| **8** | `20.75` | `23.15` | "An external neutralizer balances the beam so the spacecraft never charges." |
| **9** | `23.55` | `25.95` | "Chemical burns seven hundred kilos a second; ion sips milligrams at twelve times the efficiency." |
| **10** | `26.40` | `29.40` | "Rockets escape gravity in minutes; ion engines cruise deep space for fifty thousand hours." |

---

## 5. Audio Synthesis & Action-Matched SFX Cues (128 BPM)
- **BGM**: Custom-synthesized D-minor / Dorian aerospace score at `128 BPM` (`BEAT_SEC = 0.46875s`), 4-on-the-floor sub-kick on beat 1/3, crisp industrial snare on beat 3, 16th-note hi-hat grid, pulsing analog bassline, and harmonic arpeggio shifting timbre from warm brassy sawtooth (Scenes 1–4) to crystalline FM bell/pad (Scenes 5–8) to unified finale (Scenes 9–10).
- **Physical Frequency & SFX Mapping (`SCORE_DATA` in `chemical_vs_ionic_engine_score.js`)**:
  - **Chemical Turbopump Harmonic**: $32,000\text{ RPM} / 60 = \mathbf{533.33\text{ Hz}}$ fundamental whine (`turbopump_whine` at `t = 2.8125s`).
  - **Combustion Chamber Acoustic Roar**: Broadband low-mid rumble (`60–240 Hz`) + supersonic screech (`combustion_roar` at `t = 8.4375s`).
  - **Ion Thruster Discharge & HV Grid**: $50\text{–}120\text{ Hz}$ transformer hum + $1,800\text{ V}$ electrostatic arc transient (`ion_hum` at `t = 15.0000s`, `hv_zap` at `t = 13.1250s` & `17.8125s`).
  - **Beat-Locked Transitions**: `whoosh_cinematic` (`0.000s`, `20.625s`), `bass_boom` (`0.9375s`, `10.3125s`, `23.4375s`), `mechanical_clunk` (`4.6875s`, `11.2500s`), `whoosh_snap` (`5.6250s`, `26.2500s`), `finale_resolve` (`28.1250s`).
