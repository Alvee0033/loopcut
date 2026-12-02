# Bluetooth Speaker — Scientifically & Mechanically Accurate 30s Explainer Specs

> **Project**: `bluetooth_speaker` | **Category**: `explainer_dismantle` | **Duration**: `30.000s` | **Scene Count**: `10` (`2.8125s–3.750s`/scene)
> **Visual Style**: `dot_matrix_3d` — Retro-Technical Cel-Shaded 3D (`MeshToonMaterial` + `BackSide` dark ink outlines) + Screen-Space GLSL Dot-Matrix Halftone `ShaderPass` (6px–8px periodic circular dot-matrix lattice + subtle micro-grid contrast; NEVER floating point-cloud `Points`)
> **Architecture**: Gold-Standard `helicopter_works_score.js` + `helicopter_works_react.js` (128 BPM beat-sync, split-screen dual-viewport with bottom-up Y scissor/viewport, continuous camera sweep, exploded sub-assembly dismantle)
> **Direction & Look**: `cameraEnergy=dynamic`, `colorMood=warm_cinematic`, `hudStyle=kinetic_labels`, `vfxDensity=rich`, `transitionStyle=beat_cut`

---

## 1. Verified Physics & Engineering Baseline (Portable 40W Stereo/Mono-Plus-Radiator Reference)

Reference hardware architecture modeled on a **40 W RMS portable Bluetooth 5.3 speaker** (e.g., dual-cell 2S Li-ion + 52 mm long-throw neodymium transducer + racetrack passive radiator in a `0.52 L` IP67-sealed ABS/PC + silicone enclosure):

| Subsystem | Parameter | Verified Engineering Value |
|---|---|---|
| **RF & Digital SoC** | Radio Band & Channels | `2.402 – 2.480 GHz` ISM band, `79` classic BR/EDR channels (`1 MHz` spacing) / `40` BLE channels (`2 MHz` spacing) |
| | Frequency Hopping (AFH) | `1,600 hops/s` (`625 µs` time slots) |
| | Modulation & Bitrate | `GFSK` (`1 Mbps`), `π/4-DQPSK` (`2 Mbps`), `8DPSK` (`3 Mbps`); `AAC 256–320 kbps` / `LDAC up to 990 kbps` |
| | Antenna | `50 Ω` PCB meandered Inverted-F Antenna (IFA), quarter-wave `λ/4 ≈ 31.2 mm` @ `2.44 GHz` |
| | DSP Pipeline | `48 kHz / 24-bit` I2S audio bus, dynamic multiband EQ, psychoacoustic bass extension, excursion limiter |
| **Power & BMS** | Battery Pack | `2S1P` Li-ion (`2× 18650` cells in series), `7.4 V` nominal (`6.0 V` cutoff – `8.4 V` full charge), `3,000 mAh` (`22.2 Wh`) |
| | Protection & Boost | Cell-balancing BMS (`DW01` + dual MOSFETs, `10 A` OCP), synchronous boost converter `7.4 V → 18.0 V` amplifier rail |
| **Class-D Amplifier** | Topology | Full-bridge (`BTL`) Class-D H-bridge MOSFET stage, `η ≈ 90–93%` efficiency |
| | PWM Carrier | `400 kHz` triangle-wave comparator (`8.3×` above `48 kHz` audio Nyquist), `2× 20 W` / `1× 40 W` into `4 Ω` |
| | Output LC Filter | `10 µH` shielded ferrite inductor + `0.68 µF` film capacitor (`fc ≈ 61 kHz` low-pass demodulation) |
| **Electrodynamic Transducer** | Magnet Motor | Ring `N52` Neodymium (`Nd2Fe14B`), residual flux `Br = 1.44 T`, gap flux density `B = 1.35 T` |
| | Voice Coil | `25.4 mm` (`1.0"`) Kapton former, `4 Ω` (`Re = 3.4 Ω`, `Le = 0.28 mH`), `Bl = 4.8 N/A`, Lorentz force `F = B · L · I` (`I_peak = 3.16 A → F_peak ≈ 15.2 N`) |
| | Suspension & Cone | `52 mm` (`2.05"`) anodized aluminum/glass-fiber cone, Nomex corrugated spider, butyl rubber surround, `Xmax = ±5.5 mm`, `fs = 68 Hz`, `Qts = 0.42` |
| **Acoustic Enclosure** | Cavity & Passive Radiator | `0.52 L` rigid ABS+glass-filled polycarbonate sealed box, `92 × 48 mm` weighted elastomer passive radiator (`Mmp = 14.5 g`), Helmholtz tuning `fb = 58 Hz` (`+6 dB` low-end extension) |
| | Acoustic Output | `55 Hz – 20 kHz` (`-6 dB`), peak `92 dB SPL` @ `1 m`, speed of sound `c = 343 m/s` @ `20 °C` (`λ_100Hz = 3.43 m`, `λ_1kHz = 0.343 m`, `λ_10kHz = 34.3 mm`) |

### Key Governing Equations Animated in 3D & HUD
1. **Lorentz Force (Voice Coil Motor)**: `F(t) = B · L · i(t)` (`B = 1.35 T`, `L = 3.55 m` effective wire in gap → `Bl = 4.8 T·m`)
2. **Coil Velocity & Back-EMF**: `e_back(t) = B · L · v(t)`
3. **Resonant Frequency**: `fs = 1 / (2π · √(Mms · Cms)) = 68 Hz`
4. **Passive Radiator Helmholtz Tuning**: `fb = (c / 2π) · √(Sd² / (Vb · Mmp / ρ0)) = 58 Hz`
5. **Acoustic Wavelength**: `λ = c / f` (`343 m/s` longitudinal pressure wave in air)

---

## 2. Beat-Locked 10-Scene Blueprint (`30.000s` @ `128 BPM`)

- **Tempo**: `128 BPM` → `BEAT_SEC = 0.46875s`, `BAR_SEC = 1.87500s`
- **Total Length**: `16 bars` = `64 beats` = `30.0000s` exact
- **Safe Framing**: Main camera `dist = 1.8×–2.8×` bounding radius (`fov = 42–48`), full subject inside `x=80..1000`, `y=400..1440`. `split: true` scenes (`5/10 = 50%`) render upper overview (`y: 960..1920`) and lower macro cutaway (`y: 0..960`, bottom-up GL `setViewport`/`setScissor`) with `microDist >= 15%` margin. `explodedDismantle: true` in `7/10 = 70%` of scenes.
- **Rule #1 Compliance**: Every scene builds its own dedicated 3D sub-assembly & studio stage—never zooming in/out of one static model.

| # | Bars / Beats | Time (`s`) | Dur (`s`) | Dedicated 3D Sub-Assembly & Environment | Camera Sweep (`az0→az1`, `el0→el1`, `dist`, `fov`, `target`) | Flags |
|---|---|---|---|---|---|---|
| **1** | `1.1 – 3.1` | `0.0000 – 3.7500` | `3.750` | **Hero Portable Bluetooth Speaker on Studio Turntable**: Full cylindrical/pill chassis with woven acoustic grille, silicone bumper rings, backlit top control ring, subtle RF status LED pulse. | `az: -38→12`, `el: 16→20`, `dist: 5.2→4.8`, `fov: 44`, `target: [0, 0.15, 0]` | `split: false`, `exploded: false`, `slowMo: false` |
| **2** | `3.1 – 4.3` | `3.7500 – 6.5625` | `2.813` | **Exploded Chassis Dismantle Stage**: Translucent/clipped outer acoustic grille & ABS housing shells translate outward along Z/X rails, revealing 5 color-coded internal modules (RF PCB, 2S Battery, Class-D Amp, Motor/Cone, Passive Radiator). | `az: 12→52`, `el: 20→26`, `dist: 6.4→6.8`, `fov: 46`, `target: [0, 0.1, 0]` | `split: false`, `exploded: true`, `slowMo: false` |
| **3** | `4.3 – 6.1` | `6.5625 – 9.3750` | `2.813` | **2.4 GHz RF Antenna & Bluetooth SoC Board**: Dedicated 4-layer matte-dark PCB with gold-plated `31.2 mm` meandered Inverted-F Antenna, crystal oscillator (`26 MHz`), shielding can lifted, animated GFSK/8DPSK packet rings hopping across channels. **Lower Split**: Macro cutaway of RF silicon die & gold bond-wires decoding I2S bitstream. | `az: -32→18`, `el: 28→22`, `dist: 3.6→3.3`, `fov: 44` \| `microDist: 1.65`, `microFov: 42`, `microAz: 24`, `microEl: 34` | `split: true`, `exploded: true`, `slowMo: true` |
| **4** | `6.1 – 7.3` | `9.3750 – 12.1875` | `2.813` | **2S Li-Ion Battery Pack & BMS Stage**: Twin `18650` cylindrical cells (`7.4 V / 3,000 mAh`) with nickel spot-weld tabs, thermal NTC probe, exploded BMS protection PCB & synchronous boost inductor stepping `7.4 V → 18.0 V` power rail. | `az: 25→-22`, `el: 22→16`, `dist: 3.9→3.5`, `fov: 45`, `target: [0, 0.05, 0]` | `split: false`, `exploded: true`, `slowMo: false` |
| **5** | `7.3 – 9.1` | `12.1875 – 15.0000` | `2.813` | **DSP & Class-D PWM Amplifier Stage**: Dedicated power-amp board with DSP chip, `400 kHz` H-bridge MOSFET array, `10 µH` toroidal inductors & `0.68 µF` film caps. **Lower Split**: Macro cutaway of `400 kHz` PWM square-wave switching through LC filter into smooth analog sine wave. | `az: -28→24`, `el: 26→20`, `dist: 3.7→3.4`, `fov: 44` \| `microDist: 1.75`, `microFov: 42`, `microAz: -18`, `microEl: 32` | `split: true`, `exploded: true`, `slowMo: true` |
| **6** | `9.1 – 10.3` | `15.0000 – 17.8125` | `2.813` | **Neodymium Magnet & Voice Coil Motor**: Exploded cross-section of cast-aluminum basket, steel back-plate/pole-piece, `N52` neodymium ring magnet (`1.35 T` flux loops), and `25.4 mm` copper-wound voice coil reciprocating along Z-axis. **Lower Split**: Macro cutaway of the `1.2 mm` magnetic air-gap showing `F = B·L·I` force vectors. | `az: -40→15`, `el: 14→22`, `dist: 3.8→3.4`, `fov: 43` \| `microDist: 1.55`, `microFov: 42`, `microAz: 0`, `microEl: 8` | `split: true`, `exploded: true`, `slowMo: true` |
| **7** | `10.3 – 12.1` | `17.8125 – 20.6250` | `2.813` | **Spider, Surround & Cone Suspension**: Dedicated transducer front assembly—`52 mm` rigid cone, dust cap, corrugated Nomex spider, and rolled butyl rubber surround flexing at `±5.5 mm Xmax`. **Lower Split**: Macro cutaway of spider pleat deformation & surround roll geometry under excursion. | `az: 20→-30`, `el: 18→12`, `dist: 3.9→3.6`, `fov: 44` \| `microDist: 1.65`, `microFov: 42`, `microAz: 35`, `microEl: 12` | `split: true`, `exploded: false`, `slowMo: true` |
| **8** | `12.1 – 13.3` | `20.6250 – 23.4375` | `2.813` | **Passive Radiator & Acoustic Enclosure**: Clipped translucent `0.52 L` acoustic chamber showing internal air-pressure pulses coupling the rear of the active driver to the `92 × 48 mm` weighted passive radiator (`fb = 58 Hz`). **Lower Split**: Macro cutaway of radiator mass plate & elastomer surround oscillating `180°` out-of-phase at resonance. | `az: -34→28`, `el: 16→22`, `dist: 5.0→4.6`, `fov: 46` \| `microDist: 2.1`, `microFov: 43`, `microAz: -12`, `microEl: 14` | `split: true`, `exploded: true`, `slowMo: true` |
| **9** | `13.3 – 15.1` | `23.4375 – 26.2500` | `2.813` | **Acoustic Wave Propagation & SPL Stage**: Speaker front-stage in wide studio environment emitting 3D concentric compression/rarefaction pressure shells (`343 m/s`) + directional dispersion rings + dB SPL telemetry arc (`92 dB`). | `az: 28→-24`, `el: 14→20`, `dist: 6.2→6.8`, `fov: 48`, `target: [0.35, 0.15, 0]` | `split: false`, `exploded: false`, `slowMo: false` |
| **10** | `15.1 – 17.1` | `26.2500 – 30.0000` | `3.750` | **Full System Reassembly & Signal-to-Sound Lock**: All 5 sub-assemblies smoothly snap back into the sealed chassis along precision guide rails with synchronized RF → PWM → Motor → Acoustic pulse glow, ending on hero 3/4 lock. | `az: -24→32`, `el: 20→16`, `dist: 5.6→5.0`, `fov: 45`, `target: [0, 0.15, 0]` | `split: false`, `exploded: true`, `slowMo: false`, `isEnding: true` |

---

## 3. Voiceover Script (`af_heart` — 10 Non-Overlapping Lines)

Target speaking rate: ~155 WPM (~2.6 words/sec) with `>= 0.25s` breathing margin inside every scene window. Line #1 opens with the mandatory direct curiosity hook question + crisp 1-sentence definition.

| Scene | Window (`s`) | VO Start–End (`s`) | Kokoro `af_heart` Script |
|---|---|---|---|
| **1** | `0.00 – 3.75` | `0.15 – 3.50` | "Do you know how Bluetooth speakers work? They turn invisible radio packets into high-energy sound waves." |
| **2** | `3.75 – 6.56` | `3.90 – 6.35` | "Inside the sealed shell sit five tightly packed acoustic and power modules." |
| **3** | `6.56 – 9.38` | `6.70 – 9.15` | "A 2.4 gigahertz antenna catches frequency-hopping packets and decodes digital audio." |
| **4** | `9.38 – 12.19` | `9.55 – 11.95` | "Twin lithium cells and a boost converter supply an eighteen-volt power rail." |
| **5** | `12.19 – 15.00` | `12.35 – 14.80` | "The Class-D amplifier switches at four hundred kilohertz for ninety percent efficiency." |
| **6** | `15.00 – 17.81` | `15.15 – 17.60` | "Current hits the voice coil inside a neodymium magnet, generating Lorentz force." |
| **7** | `17.81 – 20.63` | `17.95 – 20.40` | "The spider and rubber surround guide the rigid cone across eleven millimeters." |
| **8** | `20.63 – 23.44` | `20.80 – 23.25` | "Internal air pressure drives a weighted passive radiator to boost deep bass." |
| **9** | `23.44 – 26.25` | `23.60 – 26.05` | "Every stroke launches longitudinal pressure waves at three hundred forty-three meters per second." |
| **10** | `26.25 – 30.00` | `26.40 – 29.65` | "From radio wave to resonant air—that is wireless sound, locked in sync." |

---

## 4. Custom Synthesized Music & Frame-Locked SFX (`gen_audio_bluetooth_speaker.py`)

### Music Score Specification (100% Custom NumPy/SciPy DSP)
- **BPM / Meter**: `128 BPM`, `4/4` (`BEAT_SEC = 0.46875s`, `BAR_SEC = 1.875s`, `16 bars = 30.000s`).
- **Key & Progression**: **F Minor** (`F1` root = `43.65 Hz`, `Fm7 – DbMaj7 – Eb6 – Cm7`), tailored to sub-bass speaker excursion (`43–87 Hz` fundamental).
- **Timbres**:
  1. **Tight Sub-Kick**: Sine pitch-drop `140 Hz → 43.65 Hz` (`85 ms`) + `2.2 kHz` transient click on beat 1 & 3 (and `SCORE` boom hits).
  2. **Crisp Acoustic Snare / Rim**: Bandpass-filtered noise (`1.8–4.5 kHz`) + `195 Hz` body on beats 2 & 4.
  3. **16th-Note Hi-Hat Groove**: High-pass noise (`7.5 kHz+`) with velocity accent on off-beats (`+` of 1, 2, 3, 4).
  4. **PWM Pluck Arp**: Square/pulse wave with `400 Hz–3.2 kHz` resonant low-pass envelope mirroring Class-D switching harmonics.
  5. **Warm Cinematic Pad**: Detuned saw/triangle triad (`Fm9`) with slow LFO filter sweep for depth without masking `af_heart` (`200 Hz–3.5 kHz` ducked `-4 dB` under VO).

### `SCORE_DATA`-Locked SFX Cues
| `t (s)` | Scene | `sfx` Key | Synthesized Acoustic Profile |
|---|---|---|---|
| `0.0000` | 1 | `whoosh_cinematic` | Stereo swept bandpass noise (`180 Hz → 2.4 kHz`, `320 ms`) + sub impact |
| `0.9375` | 1 | `bass_boom` | `58 Hz` passive-radiator sub-thump (`260 ms` decay) |
| `3.7500` | 2 | `mechanical_clunk` | Layered metallic latch + housing slide (`420 Hz` & `1.6 kHz` damped transients) |
| `6.5625` | 3 | `rf_chirp_pulse` | Rapid 3-step `2.4 kHz → 4.8 kHz` GFSK frequency-hop digital chirp (`180 ms`) |
| `9.3750` | 4 | `power_surge_snap` | Rising `120 Hz → 960 Hz` capacitor charge whine + relay snap (`210 ms`) |
| `12.1875` | 5 | `whoosh_snap` | High-frequency `4.2 kHz` PWM carrier zip + crisp beat snap |
| `15.0000` | 6 | `bass_boom` | Heavy `55 Hz` electromagnetic motor thump + `180 Hz` coil buzz |
| `17.8125` | 7 | `coil_excursion` | Resonant `68 Hz` cone-sweep thrum (`240 ms`) matching `fs = 68 Hz` |
| `20.6250` | 8 | `sub_bass_drop` | Deep `58 Hz → 43.65 Hz` Helmholtz passive-radiator bass drop (`380 ms`) |
| `23.4375` | 9 | `acoustic_whoosh` | Wide stereo air-compression wave (`300 Hz → 5.5 kHz` airy sweep) |
| `26.2500` | 10 | `mechanical_clunk` | Precision magnetic snap-lock as all 5 modules reassemble |
| `28.1250` | 10 | `bass_boom` | Penultimate downbeat sub-punch |
| `29.5313` | 10 | `finale_resolve` | `F3 + C4 + F4` warm harmonic chord + clean `60 Hz` sub tail |
