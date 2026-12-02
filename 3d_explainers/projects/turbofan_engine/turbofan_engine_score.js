// SCORE (3D) — Turbofan Jet Engine 60s Explainer (1080x1920)
// Single source of truth for Three.js r158 camera cuts, GSAP choreography, HUD beat-jumps, and Python DSP intense SFX + synth music.
// VOICEOVER: OFF (no spoken narration / no Kokoro VO).

export const BPM      = 128;
export const BEAT_SEC = 60 / BPM;   // 0.46875s
export const BAR_SEC  = BEAT_SEC * 4; // 1.875s
export const DURATION = 60.0;        // 32 bars = 60.000s

// t formula: t = (bar - 1) * BAR_SEC + (beat - 1) * BEAT_SEC
export const SCORE = [
  // Scene 1: Intro Wide + Cutaway Reveal (0.000 - 3.750s | Bars 1-2)
  { bar:1,  beat:1, t:0.000,  scene:'intro_wide',         camera:'orbit_wide',       sfx:'whoosh_cinematic',    motionBlur:true  },
  { bar:1,  beat:3, t:0.938,  scene:'title_slam',         camera:null,               sfx:'bass_boom',           motionBlur:true  },
  { bar:2,  beat:1, t:1.875,  scene:'cutaway_open',       camera:'macro_zoom_front', sfx:'cad_lock_impact',     motionBlur:false },
  { bar:2,  beat:3, t:2.813,  scene:'cutaway_open',       camera:null,               sfx:'pneumatic_hiss',      motionBlur:false },

  // Scene 2: Wide-Chord Fan Intake (3.750 - 7.500s | Bars 3-4)
  { bar:3,  beat:1, t:3.750,  scene:'fan_intake',         camera:'front_3q_fan',     sfx:'n1_spool_whine',      motionBlur:true  },
  { bar:4,  beat:1, t:5.625,  scene:'fan_intake',         camera:'orbit_left_fan',   sfx:'airflow_rush',        motionBlur:false },
  { bar:4,  beat:3, t:6.563,  scene:'fan_intake',         camera:null,               sfx:'ui_pop',              motionBlur:false },

  // Scene 3: 9:1 Bypass Airflow Split (7.500 - 13.125s | Bars 5-7)
  { bar:5,  beat:1, t:7.500,  scene:'bypass_split',       camera:'side_section',     sfx:'whoosh_snap',         motionBlur:true  },
  { bar:6,  beat:1, t:9.375,  scene:'bypass_split',       camera:'crane_up_duct',    sfx:'bypass_rush_deep',    motionBlur:false },
  { bar:7,  beat:1, t:11.250, scene:'bypass_split',       camera:'orbit_right',      sfx:'snap',                motionBlur:false },

  // Scene 4: 3-Stage LPC Booster (13.125 - 16.875s | Bars 8-9)
  { bar:8,  beat:1, t:13.125, scene:'lpc_booster',        camera:'macro_lpc',        sfx:'compressor_click',    motionBlur:true  },
  { bar:9,  beat:1, t:15.000, scene:'lpc_booster',        camera:'pan_core_aft',     sfx:'mechanical_clunk',    motionBlur:false },

  // Scene 5: 10-Stage HPC 40:1 Compression (16.875 - 22.500s | Bars 10-12)
  { bar:10, beat:1, t:16.875, scene:'hpc_compression',    camera:'macro_hpc',        sfx:'n2_spool_whine',      motionBlur:true  },
  { bar:11, beat:1, t:18.750, scene:'hpc_compression',    camera:'crane_sweep_hpc',  sfx:'compressor_riser',    motionBlur:true  },
  { bar:12, beat:1, t:20.625, scene:'hpc_compression',    camera:'orbit_left_hpc',   sfx:'cad_lock_impact',     motionBlur:false },

  // Scene 6: Annular Combustor Ignition (22.500 - 28.125s | Bars 13-15)
  { bar:13, beat:1, t:22.500, scene:'combustor_ignition', camera:'macro_combustor',  sfx:'combustor_ignite',    motionBlur:true  },
  { bar:14, beat:1, t:24.375, scene:'combustor_ignition', camera:'orbit_combustor',  sfx:'combustor_roar',      motionBlur:false },
  { bar:15, beat:1, t:26.250, scene:'combustor_ignition', camera:'crane_up_flame',   sfx:'bass_boom',           motionBlur:true  },

  // Scene 7: 2-Stage HP Turbine (28.125 - 33.750s | Bars 16-18)
  { bar:16, beat:1, t:28.125, scene:'hpt_extraction',     camera:'macro_hpt',        sfx:'whoosh_snap',         motionBlur:true  },
  { bar:17, beat:1, t:30.000, scene:'hpt_extraction',     camera:'orbit_right_hpt',  sfx:'n2_spool_whine',      motionBlur:false },
  { bar:18, beat:1, t:31.875, scene:'hpt_extraction',     camera:'pan_shaft_n2',     sfx:'snap',                motionBlur:false },

  // Scene 8: 5-Stage LP Turbine (33.750 - 39.375s | Bars 19-21)
  { bar:19, beat:1, t:33.750, scene:'lpt_extraction',     camera:'macro_lpt',        sfx:'whoosh_cinematic',    motionBlur:true  },
  { bar:20, beat:1, t:35.625, scene:'lpt_extraction',     camera:'crane_sweep_lpt',  sfx:'n1_spool_whine',      motionBlur:false },
  { bar:21, beat:1, t:37.500, scene:'lpt_extraction',     camera:'orbit_left_lpt',   sfx:'mechanical_clunk',    motionBlur:false },

  // Scene 9: Coaxial Twin-Spool Kinematics (39.375 - 45.000s | Bars 22-24)
  { bar:22, beat:1, t:39.375, scene:'twin_spool_coaxial', camera:'xray_shafts',      sfx:'bass_boom',           motionBlur:true  },
  { bar:23, beat:1, t:41.250, scene:'twin_spool_coaxial', camera:'orbit_wide_shaft', sfx:'dual_spool_sync',     motionBlur:false },
  { bar:24, beat:1, t:43.125, scene:'twin_spool_coaxial', camera:'pan_n1_n2',        sfx:'ui_pop',              motionBlur:false },

  // Scene 10: Concentric Exhaust & 125 kN Thrust (45.000 - 50.625s | Bars 25-27)
  { bar:25, beat:1, t:45.000, scene:'nozzle_thrust',      camera:'rear_3q_nozzle',   sfx:'jet_thrust_roar',     motionBlur:true  },
  { bar:26, beat:1, t:46.875, scene:'nozzle_thrust',      camera:'crane_aft_wide',   sfx:'bypass_rush_deep',    motionBlur:false },
  { bar:27, beat:1, t:48.750, scene:'nozzle_thrust',      camera:'orbit_right_aft',  sfx:'whoosh_snap',         motionBlur:true  },

  // Scene 11: Full Exploded CAD Assembly (50.625 - 56.250s | Bars 28-30)
  { bar:28, beat:1, t:50.625, scene:'exploded_cad',       camera:'iso_exploded',     sfx:'pneumatic_explode',   motionBlur:true  },
  { bar:29, beat:1, t:52.500, scene:'exploded_cad',       camera:'orbit_exploded',   sfx:'cad_callout_chime',   motionBlur:false },
  { bar:30, beat:1, t:54.375, scene:'exploded_cad',       camera:'crane_up_iso',     sfx:'compressor_click',    motionBlur:false },

  // Scene 12: Pneumatic Reassembly & Telemetry Lock (56.250 - 60.000s | Bars 31-32)
  { bar:31, beat:1, t:56.250, scene:'outro_reassembly',   camera:'orbit_wide_hero',  sfx:'cad_lock_impact',     motionBlur:true  },
  { bar:31, beat:3, t:57.188, scene:'outro_reassembly',   camera:null,               sfx:'whoosh_cinematic',    motionBlur:true  },
  { bar:32, beat:1, t:58.125, scene:'end_card',           camera:'hero_lock_front',  sfx:'bass_boom',           motionBlur:false },
];

// ---- Python DSP equivalent (mirror into gen_audio_turbofan_engine.py) ----
// VOICEOVER: OFF | BACKGROUND_MUSIC: ON | SFX: ON (INTENSE)
// Master output: ffmpeg -af loudnorm=I=-14:TP=-1.0:LRA=9 -> turbofan_engine_full_audio.m4a
