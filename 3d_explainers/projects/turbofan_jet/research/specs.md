# High-Bypass Turbofan Jet Engine — Engineering & Visual Specs

## Reference Architecture (CFM LEAP-1A / PW1100G Class)
- **Configuration:** Twin-spool, high-bypass axial-flow turbofan
- **Bypass Ratio (BPR):** 11.0 : 1 (91.7% cold bypass air, 8.3% core air)
- **Overall Pressure Ratio (OPR):** 40.0 : 1
- **Max Takeoff Thrust:** 120.6 kN (27,120 lbf)
- **Fan Diameter:** 1.98 m (18 swept wide-chord titanium/composite blades)
- **Low-Pressure Spool (N1):** 1 Fan + 3-stage LPC driven by 5-stage LPT — Max 3,894 RPM (64.9 Hz)
- **High-Pressure Spool (N2):** 10-stage HPC driven by 2-stage HPT — Max 16,650 RPM (277.5 Hz)
- **Spool Speed Ratio (N2 / N1):** 4.276 : 1 (concentric coaxial shafts)
- **Turbine Inlet Temperature (TIT):** 1,650 K (1,377 C) in Annular Combustor
- **Exhaust Velocity:** Bypass ~310 m/s, Core ~540 m/s with scalloped Chevron Mixer

## Blueprint Colored 3D (`blueprint_colored_3d`) Material & Shader Palette
- **Studio Backdrop:** `#0B1220` deep blueprint navy-charcoal + dual-scale CAD grid (`#132238` / `#1E3A5F`)
- **Post-Processing:** `EffectComposer` -> `RenderPass` -> `UnrealBloomPass` (`strength: 0.28, radius: 0.45, threshold: 0.78`) -> `SMAAPass` -> `OutputPass`
- **Sub-Assembly Color Coding (`MeshStandardMaterial`, satin-matte `roughness: 0.44-0.55`, `metalness: 0.28-0.52`) + `EdgesGeometry`:**
  - Intake Nacelle & Acoustic Liner: `#2B4C7E` (Blueprint Slate Blue) + `#38BDF8` cyan edge lines
  - Swept Fan & Spinner: `#94A3B8` / `#7DD3FC` (Titanium Silver-Blue) + `#0EA5E9` edge lines
  - LP Compressor (3-stage): `#0EA5E9` (Cool Cyan)
  - HP Compressor (10-stage): `#3B82F6` (Cobalt Blue)
  - Annular Combustor: `#F97316` (Amber-Orange) + subtle emissive `#EA580C`
  - HP Turbine (2-stage): `#EF4444` (Crimson-Amber)
  - LP Turbine (5-stage): `#EAB308` (Gold-Yellow)
  - N1 Inner Shaft: `#22D3EE` (Cyan) | N2 Outer Hollow Shaft: `#FBBF24` (Amber)
  - Bypass Duct & Chevron Nozzle: `#334155` (Technical Graphite) + `#14B8A6` (Teal)
  - Thrust Reverser Cascades: `#6366F1` (Indigo-Slate)

## 13-Scene Beat-Sync Montage (60.0s / 32 Bars @ 128 BPM)
1. **Bars 1–2 (0.000–3.750s):** Hero Reveal & Spool-Up (clipping cutaway sweeps open)
2. **Bars 3–4 (3.750–7.500s):** 11:1 Bypass Ratio & Dual Airflow Streams (`InstancedMesh`)
3. **Bars 5–7 (7.500–13.125s):** Exploded Fan & Spinner Assembly (GSAP axial separation)
4. **Bars 8–9 (13.125–16.875s):** 40:1 Axial Compressors (3-stage LPC + 10-stage HPC)
5. **Bars 10–12 (16.875–22.500s):** Concentric Twin Spools (N1 3,894 RPM vs N2 16,650 RPM)
6. **Bars 13–15 (22.500–28.125s):** Annular Combustor & 1,650 K Brayton Ignition
7. **Bars 16–17 (28.125–31.875s):** High-Pressure Turbine (2-stage HPT driving N2)
8. **Bars 18–19 (31.875–35.625s):** Low-Pressure Turbine (5-stage LPT driving N1)
9. **Bars 20–22 (35.625–41.250s):** Full Axial Exploded CAD Teardown
10. **Bars 23–25 (41.250–46.875s):** Chevron Exhaust Mixer & 120 kN Thrust
11. **Bars 26–28 (46.875–52.500s):** Thrust Reverser Cascade Deployment
12. **Bars 29–30 (52.500–56.250s):** Full-Power Takeoff Integration
13. **Bars 31–32 (56.250–60.000s):** Resolved Blueprint Finale (`isEnding: true`)

## Audio & SFX Mix
- **Voiceover:** OFF (no spoken narration)
- **Background Music:** ON (subtle technical underscore, 5 evolving sections)
- **SFX:** ON (intense — kinetic impacts, risers, whooshes, turbine whine, combustor roar, mechanical CAD latch clicks synced to `SCORE_DATA`)
