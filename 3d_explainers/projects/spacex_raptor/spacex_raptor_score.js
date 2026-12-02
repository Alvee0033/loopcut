// ============================================================================
// SPACEX RAPTOR (FULL-FLOW STAGED COMBUSTION) — BEAT-LOCKED SCORE (60.0s)
// Single source of truth for Three.js camera cuts, GSAP choreography, HUD & SFX.
// 10 distinct numbered scenes × 6.000s (3 bars @ 120 BPM) = 60.000s total.
// Voiceover: OFF | BGM: ON (subtle underscore) | SFX: ON (intensity: intense)
// ============================================================================

export const BPM      = 120;
export const BEAT_SEC = 60 / BPM;     // 0.500s
export const BAR_SEC  = BEAT_SEC * 4; // 2.000s
export const DURATION = 60.0;

// Visual & Direction Config
export const DIRECTION = {
  visualStyle:       'blueprint_colored_3d',
  cameraEnergy:      'dynamic',
  colorMood:         'studio_neutral',
  hudStyle:          'full_telemetry',
  vfxDensity:        'balanced',
  transitionStyle:   'beat_hard_cuts',
  explodedDismantle: true,
  macroCutaways:     true,
  voiceover:         false,
  bgm:               true,
  sfxIntensity:      'intense',
};

// 10 Distinct Beat-Locked Scenes (6.000s each, 3 bars per scene)
// Safe-framed for 1080x1920 portrait: hero fits y=390..1460
export const SCENES = [
  {
    id: 1,
    name: '01_raptor_silhouette',
    bar: 1, beat: 1, t0: 0.000, t1: 6.000,
    split: false, cutaway: false, macro: false,
    cam: { fov: 38, dist: 6.8, az0: -0.55, az1: 0.25, el0: 0.22, el1: 0.14, target: [0, 0.10, 0] },
    gsap: 'hero_turntable_rise_edges_reveal',
    hud: {
      headline: 'SPACEX RAPTOR ENGINE',
      subtitle: 'FULL-FLOW STAGED COMBUSTION • 300–350 BAR',
      telemetry: { pc: '350 BAR', thrust: '2.75 MN', isp: '350 s', of: '3.6 : 1' },
    },
  },
  {
    id: 2,
    name: '02_exploded_architecture',
    bar: 4, beat: 1, t0: 6.000, t1: 12.000,
    split: true, cutaway: false, macro: false,
    cam: { fov: 40, dist: 7.4, az0: 0.30, az1: 0.95, el0: 0.28, el1: 0.18, target: [0, 0.15, 0] },
    gsap: 'axial_explode_6_subassemblies_with_callout_leaders',
    hud: {
      headline: 'SIX CORE SUB-ASSEMBLIES',
      subtitle: 'DUAL TURBOPUMPS • DUAL PREBURNERS • CHAMBER • NOZZLE',
      telemetry: { mass: '1,525 KG', twr: '184 : 1', height: '3.1 m', bell: '1.3 m' },
    },
  },
  {
    id: 3,
    name: '03_cryo_propellant_feed',
    bar: 7, beat: 1, t0: 12.000, t1: 18.000,
    split: true, cutaway: true, macro: false,
    cam: { fov: 36, dist: 5.4, az0: -0.80, az1: -0.25, el0: 0.35, el1: 0.22, target: [0, 0.95, 0] },
    gsap: 'powerhead_split_and_cryo_particle_streams_lox_lch4',
    hud: {
      headline: 'SUBCOOLED CRYO INTAKE',
      subtitle: '100% PROPELLANT THROUGH PREBURNERS • ZERO DUMP',
      telemetry: { loxTemp: '72 K', ch4Temp: '95 K', flow: '650 KG/S', of: '3.6 : 1' },
    },
  },
  {
    id: 4,
    name: '04_lox_turbopump_macro',
    bar: 10, beat: 1, t0: 18.000, t1: 24.000,
    split: true, cutaway: true, macro: true,
    cam: { fov: 32, dist: 3.6, az0: -0.40, az1: 0.35, el0: 0.18, el1: 0.08, target: [-0.55, 1.05, 0] },
    gsap: 'lox_pump_housing_clip_plane_impeller_shaft_explode',
    hud: {
      headline: 'OXYGEN-RICH TURBOPUMP',
      subtitle: 'SX500 SUPERALLOY • 33,000 RPM • 600+ BAR DISCHARGE',
      telemetry: { rpm: '33,000', power: '48 MW', pOut: '640 BAR', bpf: '3.85 kHz' },
    },
  },
  {
    id: 5,
    name: '05_ch4_turbopump_macro',
    bar: 13, beat: 1, t0: 24.000, t1: 30.000,
    split: true, cutaway: true, macro: true,
    cam: { fov: 32, dist: 3.6, az0: 0.45, az1: -0.25, el0: 0.15, el1: 0.24, target: [0.55, 1.05, 0] },
    gsap: 'ch4_pump_housing_clip_plane_inducer_blades_spin',
    hud: {
      headline: 'METHANE TURBOPUMP',
      subtitle: 'DUAL-STAGE CENTRIFUGAL • 38,500 RPM • 60 MW SHAFT',
      telemetry: { rpm: '38,500', power: '60 MW', pOut: '680 BAR', bpf: '4.49 kHz' },
    },
  },
  {
    id: 6,
    name: '06_dual_preburners',
    bar: 16, beat: 1, t0: 30.000, t1: 36.000,
    split: false, cutaway: true, macro: true,
    cam: { fov: 34, dist: 4.3, az0: -0.15, az1: 0.45, el0: 0.12, el1: -0.05, target: [0, 0.78, 0] },
    gsap: 'preburner_cross_section_ox_rich_vs_fuel_rich_plumes',
    hud: {
      headline: 'DUAL STAGED PREBURNERS',
      subtitle: 'OX-RICH (800 K) + FUEL-RICH (900 K) • FULL-FLOW',
      telemetry: { orpOF: '35 : 1', frpOF: '0.35 : 1', pPre: '580 BAR', phase: 'GAS-GAS' },
    },
  },
  {
    id: 7,
    name: '07_gas_gas_injector_chamber',
    bar: 19, beat: 1, t0: 36.000, t1: 42.000,
    split: true, cutaway: true, macro: true,
    cam: { fov: 30, dist: 3.8, az0: 0.20, az1: -0.45, el0: -0.08, el1: 0.12, target: [0, 0.28, 0] },
    gsap: 'injector_plate_axial_lift_gox_gch4_vortex_ignition',
    hud: {
      headline: 'GAS-GAS MAIN INJECTOR',
      subtitle: 'HOT GOX + GCH4 MIXING • 99%+ COMBUSTION EFFICIENCY',
      telemetry: { pc: '350 BAR', temp: '3,720 K', eff: '99.4 %', ign: 'TORCH' },
    },
  },
  {
    id: 8,
    name: '08_regenerative_cooling',
    bar: 22, beat: 1, t0: 42.000, t1: 48.000,
    split: true, cutaway: true, macro: true,
    cam: { fov: 31, dist: 3.9, az0: -0.50, az1: 0.20, el0: 0.05, el1: -0.10, target: [0, -0.20, 0] },
    gsap: 'nozzle_jacket_peel_cucrzr_260_channels_ch4_flow',
    hud: {
      headline: 'REGENERATIVE COOLING',
      subtitle: '260 MILLED CuCrZr CHANNELS • 150 MW/m² THROAT FLUX',
      telemetry: { channels: '260', flux: '150 MW/m²', ch4In: '95 K', ch4Out: '410 K' },
    },
  },
  {
    id: 9,
    name: '09_gimbal_and_nozzle_exhaust',
    bar: 25, beat: 1, t0: 48.000, t1: 54.000,
    split: false, cutaway: false, macro: false,
    cam: { fov: 40, dist: 6.4, az0: 0.40, az1: -0.40, el0: -0.18, el1: 0.06, target: [0, -0.45, 0] },
    gsap: 'tvc_gimbal_15deg_sweep_mach_diamonds_exhaust_plume',
    hud: {
      headline: 'DE LAVAL NOZZLE & TVC GIMBAL',
      subtitle: '±15° VECTORING • MACH 3.8 EXHAUST • 3,430 m/s',
      telemetry: { gimbal: '±15.0°', mach: '3.8 M', ve: '3,430 m/s', exp: '34 : 1' },
    },
  },
  {
    id: 10,
    name: '10_full_stack_reintegration',
    bar: 28, beat: 1, t0: 54.000, t1: 60.000,
    split: false, cutaway: false, macro: false,
    cam: { fov: 38, dist: 7.2, az0: -0.35, az1: 0.45, el0: 0.14, el1: 0.24, target: [0, 0.05, 0] },
    gsap: 'exploded_parts_snap_back_full_thrust_telemetry_lock',
    hud: {
      headline: 'RAPTOR FULL-FLOW CYCLE',
      subtitle: 'REUSABLE • RAPIDLY THROTTLEABLE • METHALOX',
      telemetry: { thrust: '2.75 MN', pc: '350 BAR', isp: '350 s', cycle: 'FFSC' },
    },
  },
];

// Beat-locked event timeline (every camera cut, HUD jump, motionBlur flash, and SFX hit)
// Formula: t = (bar - 1) * BAR_SEC + (beat - 1) * BEAT_SEC  (@ 120 BPM: BAR_SEC = 2.0s, BEAT_SEC = 0.5s)
export const SCORE = [
  // Scene 1 (0.0 - 6.0s)
  { bar: 1,  beat: 1, t: 0.000,  scene: '01_raptor_silhouette',       camera: 'orbit_wide',       sfx: 'whoosh_cinematic',   motionBlur: true  },
  { bar: 1,  beat: 3, t: 1.000,  scene: '01_raptor_silhouette',       camera: null,               sfx: 'bass_boom',          motionBlur: true  },
  { bar: 2,  beat: 1, t: 2.000,  scene: '01_raptor_silhouette',       camera: null,               sfx: 'telemetry_chirp',    motionBlur: false },
  { bar: 3,  beat: 1, t: 4.000,  scene: '01_raptor_silhouette',       camera: null,               sfx: 'riser_tension',      motionBlur: false },

  // Scene 2 (6.0 - 12.0s) — EXPLODE
  { bar: 4,  beat: 1, t: 6.000,  scene: '02_exploded_architecture',   camera: 'explode_wide',     sfx: 'mechanical_explode', motionBlur: true  },
  { bar: 5,  beat: 1, t: 8.000,  scene: '02_exploded_architecture',   camera: null,               sfx: 'callout_snap',       motionBlur: false },
  { bar: 6,  beat: 1, t: 10.000, scene: '02_exploded_architecture',   camera: null,               sfx: 'whoosh_snap',        motionBlur: false },

  // Scene 3 (12.0 - 18.0s) — CRYO FEED
  { bar: 7,  beat: 1, t: 12.000, scene: '03_cryo_propellant_feed',    camera: 'powerhead_orbit',  sfx: 'cryo_valve_open',    motionBlur: true  },
  { bar: 8,  beat: 1, t: 14.000, scene: '03_cryo_propellant_feed',    camera: null,               sfx: 'cryo_flow_surge',    motionBlur: false },
  { bar: 9,  beat: 1, t: 16.000, scene: '03_cryo_propellant_feed',    camera: null,               sfx: 'mechanical_clunk',   motionBlur: false },

  // Scene 4 (18.0 - 24.0s) — LOX TURBOPUMP MACRO
  { bar: 10, beat: 1, t: 18.000, scene: '04_lox_turbopump_macro',     camera: 'macro_lox_pump',   sfx: 'whoosh_snap',        motionBlur: true  },
  { bar: 11, beat: 1, t: 20.000, scene: '04_lox_turbopump_macro',     camera: null,               sfx: 'turbopump_spool_lox',motionBlur: false },
  { bar: 12, beat: 1, t: 22.000, scene: '04_lox_turbopump_macro',     camera: null,               sfx: 'impact_metallic',    motionBlur: false },

  // Scene 5 (24.0 - 30.0s) — CH4 TURBOPUMP MACRO
  { bar: 13, beat: 1, t: 24.000, scene: '05_ch4_turbopump_macro',     camera: 'macro_ch4_pump',   sfx: 'whoosh_snap',        motionBlur: true  },
  { bar: 14, beat: 1, t: 26.000, scene: '05_ch4_turbopump_macro',     camera: null,               sfx: 'turbopump_spool_ch4',motionBlur: false },
  { bar: 15, beat: 1, t: 28.000, scene: '05_ch4_turbopump_macro',     camera: null,               sfx: 'riser_ignition',     motionBlur: false },

  // Scene 6 (30.0 - 36.0s) — DUAL PREBURNERS
  { bar: 16, beat: 1, t: 30.000, scene: '06_dual_preburners',         camera: 'cutaway_preburn',  sfx: 'preburner_ignite',   motionBlur: true  },
  { bar: 17, beat: 1, t: 32.000, scene: '06_dual_preburners',         camera: null,               sfx: 'bass_boom',          motionBlur: false },
  { bar: 18, beat: 1, t: 34.000, scene: '06_dual_preburners',         camera: null,               sfx: 'whoosh_snap',        motionBlur: false },

  // Scene 7 (36.0 - 42.0s) — GAS-GAS MAIN INJECTOR & CHAMBER
  { bar: 19, beat: 1, t: 36.000, scene: '07_gas_gas_injector_chamber',camera: 'macro_injector',   sfx: 'main_ignition_slam', motionBlur: true  },
  { bar: 20, beat: 1, t: 38.000, scene: '07_gas_gas_injector_chamber',camera: null,               sfx: 'combustion_roar',    motionBlur: false },
  { bar: 21, beat: 1, t: 40.000, scene: '07_gas_gas_injector_chamber',camera: null,               sfx: 'callout_snap',       motionBlur: false },

  // Scene 8 (42.0 - 48.0s) — REGENERATIVE COOLING
  { bar: 22, beat: 1, t: 42.000, scene: '08_regenerative_cooling',    camera: 'macro_channels',   sfx: 'mechanical_explode', motionBlur: true  },
  { bar: 23, beat: 1, t: 44.000, scene: '08_regenerative_cooling',    camera: null,               sfx: 'cryo_flow_surge',    motionBlur: false },
  { bar: 24, beat: 1, t: 46.000, scene: '08_regenerative_cooling',    camera: null,               sfx: 'telemetry_chirp',    motionBlur: false },

  // Scene 9 (48.0 - 54.0s) — GIMBAL & SUPERSONIC EXHAUST
  { bar: 25, beat: 1, t: 48.000, scene: '09_gimbal_and_nozzle_exhaust',camera: 'gimbal_low_sweep',sfx: 'exhaust_supersonic', motionBlur: true  },
  { bar: 26, beat: 1, t: 50.000, scene: '09_gimbal_and_nozzle_exhaust',camera: null,              sfx: 'gimbal_servo_sweep', motionBlur: false },
  { bar: 27, beat: 1, t: 52.000, scene: '09_gimbal_and_nozzle_exhaust',camera: null,              sfx: 'bass_boom',          motionBlur: false },

  // Scene 10 (54.0 - 60.0s) — FULL STACK REINTEGRATION
  { bar: 28, beat: 1, t: 54.000, scene: '10_full_stack_reintegration', camera: 'hero_lock_outro', sfx: 'mechanical_snap_lock',motionBlur: true },
  { bar: 29, beat: 1, t: 56.000, scene: '10_full_stack_reintegration', camera: null,              sfx: 'exhaust_supersonic',  motionBlur: false },
  { bar: 30, beat: 1, t: 58.000, scene: '10_full_stack_reintegration', camera: null,              sfx: 'bass_boom_outro',     motionBlur: true  },
];

// ---- Python DSP Audio Reference (No VO — Subtle BGM + Intense Kinetic SFX) ----
// SCORE_DATA = [ ... mirror SCORE entries as Python dicts ... ]
// BPM = 120; BEAT_SEC = 0.500; DURATION = 60.0
// BGM: subtle dark-tech pulse @ -20 dBFS (sub-bass 55Hz pulse + filtered arp)
// SFX (intense): kick on bass_boom/main_ignition_slam/mechanical_explode,
//   turbopump harmonic spool (600Hz shaft + 3.85kHz/4.49kHz blade-pass),
//   bandpass cryo hiss (2.5-6.5kHz), supersonic exhaust roar (40-180Hz + shock crackle).
