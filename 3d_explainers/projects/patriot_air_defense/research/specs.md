# MIM-104 Patriot Air Defense System — Engineering & 3D Explainer Spec

> Verified technical, kinematic, environmental, camera, VO, and beat-sync specification for the 60s (`1080×1920`, `30 fps`, `128 BPM`) 3D explainer on `/home/alvee/Desktop/3d_explainers/projects/patriot_air_defense`.

---

## 1. Verified Engineering & Physics Specifications

### A. AN/MPQ-65 Multi-Function Phased Array Radar (PESA)
| Parameter | Verified Specification |
|---|---|
| **Architecture** | Passive Electronically Scanned Array (PESA), flat-plate phased array |
| **Frequency Band** | **IEEE C-Band** (`4.0 – 8.0 GHz`, tactical window `5.25 – 5.85 GHz`; NATO G/H-band) with frequency-agile ECCM |
| **Main Array Elements** | **5,000+ phase-shifter T/R elements** (electronic beam steering in microseconds, zero mechanical rotation during track) |
| **Transmitter** | **Dual Traveling Wave Tubes (TWTs)** for expanded search volume & multi-target engagement |
| **Sub-Arrays** | Integrated **IFF** (Identification Friend or Foe) array, **TVM** (Track-Via-Missile) guidance array, **Sidelobe Cancellers (SLC)** |
| **Sector Coverage** | **120°** azimuth search sector (electronic steering) |
| **Detection Range** | **100+ km** instrumented (`170–200+ km` max acquisition envelope depending on target RCS) |
| **Track Capacity** | Up to **100 simultaneous target tracks** + multiple concurrent missile engagements |

### B. AN/MSQ-104 / AN/MSQ-132 Engagement Control Station (ECS)
| Parameter | Verified Specification |
|---|---|
| **Role** | Sole manned command-and-control node of a Patriot firing battery |
| **Crew** | **TCO** (Tactical Control Officer), **TCA** (Tactical Control Assistant), + 1 Comms/System Mechanic |
| **Core Compute** | **Weapon Control Computer (WCC)** — processes radar tracks, threat prioritization, intercept geometry, & TVM steering |
| **Data Links** | **VHF Data Link** via 42-ft telescoping **Antenna Mast Group (AMG)** to up to 8 M903 launchers; **UHF / Link 16** to battalion **ICC/BICC** |
| **Guidance Modes** | **TVM (Track-Via-Missile)** hybrid uplink/downlink + **PAC-3 MSE active Ka-band** terminal handover |

### C. M903 Launching Station (LS)
| Parameter | Verified Specification |
|---|---|
| **Launcher Elevation** | **Fixed 38° firing elevation** relative to horizontal plane (electromechanical/hydraulic boom) |
| **Azimuth Slew** | Mechanical azimuth traverse toward threat sector; self-leveling jacks on slopes up to **10°** |
| **PAC-3 MSE Capacity** | **12 PAC-3 MSE missiles** max (individual/3-pack canisters; vs. 16 PAC-3 CRI in 4-packs); ELES supports mixed loadouts |
| **Launch Sequence** | Frangible canister cover blow-out via solid motor exhaust overpressure; umbilical disconnect at `t+0` |

### D. PAC-3 MSE (Missile Segment Enhancement) Interceptor
| Parameter | Verified Specification |
|---|---|
| **Dimensions & Mass** | Length **`~5.2 m`**, Body Diameter **`255 mm` (`10 in`)**, Launch Mass **`~312 – 316 kg`** |
| **Propulsion** | **Dual-Pulse Solid Rocket Motor** (Pulse-1 boost + delayed Pulse-2 sustain for terminal kinetic energy) |
| **Max Speed** | **Mach 5+** (`~1,700+ m/s` at altitude) |
| **Max Altitude / Range** | Up to **`36 km` (`~120,000 ft`)** altitude; **`60 km`** ballistic missile engagement range |
| **Terminal Seeker** | Active **Ka-band (`~26.5 – 40 GHz`)** millimeter-wave radar seeker + onboard Guidance Processor Unit (GPU) |
| **Attitude Control (ACMs)** | **180 miniature solid-propellant lateral pulse thrusters** arrayed around the forebody + aerodynamic tail fins |
| **Kill Mechanism** | **Hit-to-Kill** direct body-to-body kinetic impact (`KE = ½mv²`, zero blast-fragmentation warhead) |

---

## 2. Realistic Environment, Sky, Lighting & PBR Materials (User Override)

1. **Desert / Arid Military Test-Range Terrain**:
   - Procedural multi-octave canvas height/normal/roughness textures (`1024×1024`) simulating compacted desert sand, gravel wash, tire tracks, and rocky outcrops (`roughness: 0.88–0.96`, `metalness: 0.0`).
   - Distant layered mesa & mountain ridge silhouettes along the horizon (`fog` blended into warm atmospheric haze).
2. **Atmospheric Scattering Sky Dome & Golden-Hour Sunlight**:
   - Custom Rayleigh/Mie-inspired gradient sky dome (`#2A4B7C` zenith → `#C98B5A` horizon → `#FFD59A` solar aureole) with visible solar disc.
   - Golden-hour directional key light (`elevation ~16°`, warm `#FFD29D`, intensity `3.2`, `2048×2048` PCFSoftShadowMap) + cool sky hemisphere fill (`#6E93C4` / `#8C6D46`) + desert ground bounce.
   - Volumetric sun glare / radial lens-flare halo sprite aligned to the sun vector.
3. **PBR Military Hardware Materials**:
   - **CARC Desert Tan (`#C2A87E`) & Olive Drab (`#4A533B`)**: Matte-satin painted armor (`roughness: 0.58–0.72`, `metalness: 0.18`) with subtle edge wear & clearcoat rim glare.
   - **Radar Array Face & Seeker Radome**: Anodized metallic waveguide grid (`metalness: 0.82`, `roughness: 0.28`) + ceramic Ka-band nosecone (`#DCD6C8`, `roughness: 0.32`).
   - **Hydraulic Rams & Exhaust Nozzles**: Machined chrome (`metalness: 0.95`, `roughness: 0.15`) & carbon-phenolic nozzle throats (`#222428`, `roughness: 0.65`).

---

## 3. Safe-Framed Camera System & Cutaway Kinematics (`1080×1920`)

- **Vertical Safe Frame**: Every hero asset and split-screen cutaway cleanly occupies **`y = 390 .. 1460 px`** (leaving top `0..389` for title/telemetry header and bottom `1461..1920` for subtitles/beat HUD) with **ZERO over-zoom or near-plane slicing** (`near = 0.25`, `far = 800`, `FOV = 34°–42°`).
- **Smooth Camera Interpolation**: Exponential damped `lerp` (`1 - exp(-6.5 * dt)`) between target `pos` and `lookAt` anchors triggered on `SCORE[n].t` beat boundaries; **NO dancing camera / NO HUD bounce**.
- **Continuous Cutaway Kinematics**:
  - **Radar Cutaway (`t=7.500`)**: Armor shroud slides back along `X` to expose 5,000+ phase-shifter T/R modules, dual TWT waveguides, and pulsing C-band RF beam cones.
  - **ECS Cutaway (`t=16.875`)**: Shelter sidewall opens smoothly to reveal dual TCO/TCA consoles, illuminated tactical radar scope, WCC rack LEDs, and mechanical fire-control switches.
  - **Missile Cutaway (`t=35.625`)**: PAC-3 MSE composite airframe peels open axially to expose Pulse-1/Pulse-2 solid grain segments, Ka-band gimbaled seeker dish, and the 180-thruster ACM ring firing sequentially.

---

## 4. 12-Scene + End-Card Beat Grid (`128 BPM`, `60.000s` Exact)

`BEAT_SEC = 0.46875s` | `BAR_SEC = 1.875s` | `32 bars = 60.000s`

| # | Bar:Beat | `t (s)` | Dur | Scene ID | Camera (`FOV` / Dist) | MotionBlur | SFX Cue |
|---|---|---|---|---|---|---|---|
| 1 | `1:1` | `0.000` | `3.750` | `intro_wide` | `orbit_wide` (`40°`, `38m`) | `true` | `whoosh_cinematic` |
| 2 | `3:1` | `3.750` | `3.750` | `radar_sweep` | `radar_pan` (`36°`, `16m`) | `true` | `radar_sweep_hum` |
| 3 | `5:1` | `7.500` | `5.625` | `radar_cutaway` | `cutaway_radar` (`34°`, `11m`) | `false` | `mechanical_clunk` |
| 4 | `8:1` | `13.125` | `3.750` | `threat_acquire` | `sky_tilt_wide` (`42°`, `32m`) | `true` | `ui_lock_chirp` |
| 5 | `10:1` | `16.875` | `5.625` | `ecs_cutaway` | `cutaway_ecs` (`34°`, `7.5m`) | `false` | `switch_snap` |
| 6 | `13:1` | `22.500` | `3.750` | `datalink_uplink` | `crane_sweep` (`38°`, `24m`) | `true` | `whoosh_snap` |
| 7 | `15:1` | `26.250` | `5.625` | `launcher_elevate` | `orbit_launcher` (`36°`, `14m`) | `false` | `hydraulic_whine` |
| 8 | `18:1` | `31.875` | `3.750` | `canister_launch` | `launch_low_angle` (`40°`, `13m`) | `true` | `canister_boom` |
| 9 | `20:1` | `35.625` | `5.625` | `missile_cutaway` | `cutaway_missile` (`34°`, `6.2m`) | `false` | `mechanical_clunk` |
| 10 | `23:1` | `41.250` | `5.625` | `pulse2_ascent` | `chase_mach5` (`40°`, `9.5m`) | `true` | `rocket_roar_pulse2` |
| 11 | `26:1` | `46.875` | `5.625` | `acm_hit_to_kill` | `terminal_macro` (`34°`, `5.8m`) | `true` | `acm_thruster_pops` |
| 12 | `29:1` | `52.500` | `3.750` | `intercept_clear` | `orbit_high_wide` (`42°`, `34m`) | `true` | `kinetic_impact` |
| 13 | `31:1` | `56.250` | `3.750` | `end_card` | `resolved_hero` (`38°`, `28m`) | `false` | `bass_boom_lock` |

---

## 5. 12 Punchy Kokoro VO Lines (Zero Overlap)

Each VO line starts `+0.15s` after its scene beat and finishes `≥0.45s` before the next scene cut:

1. **(`0.15s – 3.20s`)**: *"Deep in the desert, the MIM-104 Patriot battery locks onto the sky."*
2. **(`3.90s – 6.95s`)**: *"Its AN/MPQ-65 radar sweeps a hundred-twenty-degree arc in C-band."*
3. **(`7.65s – 12.40s`)**: *"Over five thousand phase-shifter elements steer beams in microseconds, powered by dual TWTs."*
4. **(`13.28s – 16.30s`)**: *"A ballistic threat breaks the horizon at over one hundred kilometers—tracked instantly."*
5. **(`17.02s – 21.85s`)**: *"Inside the Engagement Control Station, the Weapon Control Computer calculates the intercept solution."*
6. **(`22.65s – 25.75s`)**: *"Encrypted VHF data links flash launch authorization across the desert floor."*
7. **(`26.40s – 31.20s`)**: *"The M903 launcher slews on target and elevates twelve PAC-3 MSE canisters to thirty-eight degrees."*
8. **(`32.02s – 35.10s`)**: *"Frangible covers blow clear as the solid rocket motor roars out of the tube."*
9. **(`35.78s – 40.60s`)**: *"Inside the five-meter interceptor: a dual-pulse motor, Ka-band seeker, and one-eighty attitude thrusters."*
10. **(`41.40s – 46.20s`)**: *"Pulse two ignites above thirty kilometers, driving the interceptor past Mach five."*
11. **(`47.00s – 51.80s`)**: *"In the final milliseconds, lateral pulse thrusters snap the nose into a direct hit-to-kill collision."*
12. **(`52.65s – 55.70s`)**: *"Pure kinetic energy obliterates the warhead—airspace secured."*
*(Scene 13 `56.250s – 60.000s`: No VO — `[SYSTEM LOCKED]` resolved ending with final bass boom.)*

---

## 6. Acoustic & Audio DSP Synthesis Formulas (`gen_audio_patriot_air_defense.py`)

- **5-Section Evolving Score (`128 BPM`, `60.000s`)**:
  - `A_desert_reveal` (`0.000–7.500s`): Warm analog sub-bass drone + filtered desert wind noise + sparse 128 BPM kick.
  - `B_sensor_lock` (`7.500–16.875s`): Arpeggiated C-minor synthwave pulse + radar PRF ping (`f_PRF = 1,000 Hz` gated bursts).
  - `C_fire_control` (`16.875–31.875s`): Driving 16th-note hi-hats + hydraulic servo sweep (`180 Hz → 420 Hz` sawtooth + bandpass).
  - `D_boost_phase` (`31.875–41.250s`): Canister overpressure sub-drop (`95 Hz → 28 Hz`) + broadband Mach-5 rocket roar (`80–650 Hz` shaped pink noise).
  - `E_hit_to_kill` (`41.250–60.000s`): Climax synth lead + rapid ACM thruster micro-pops (`12 ms` 1.8 kHz–4.2 kHz bursts) + kinetic impact boom → clean `[SYSTEM LOCKED]` tail.
- **Radar & Kinematic Frequency References**:
  - Electronic beam-steering PRF chirp: `f_PRF = 1 / T_dwell` (`~800 – 2,400 Hz` telemetry sonification).
  - Rocket Mach-5 Doppler shift: `f_obs = f_0 * (c / (c - v_r))` simulated via pitch-envelope sweep on `rocket_roar_pulse2`.
