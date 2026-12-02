// SCORE (3D) — How a Jet Engine Works (GE90-115B High-Bypass Turbofan)
// Single source of truth for Three.js camera cuts, motionBlur flashes, HUD telemetry jumps, and Python DSP audio.
// 60.000s total = 32 bars @ 128 BPM (BEAT_SEC = 0.46875s, BAR_SEC = 1.875s).

export const BPM      = 128;
export const BEAT_SEC = 60 / BPM;     // 0.46875s
export const BAR_SEC  = BEAT_SEC * 4; // 1.875s

// t formula: t = (bar - 1) * BAR_SEC + (beat - 1) * BEAT_SEC
export const SCORE = [
  // Scene 1: intro_wide (0.000s - 3.750s, Bars 1-2)
  { bar:1,  beat:1, t:0.000,  scene:'intro_wide',       camera:'orbit_wide',       sfx:'whoosh_cinematic', motionBlur:true  },
  { bar:1,  beat:3, t:0.938,  scene:'intro_wide',       camera:'push_in_fan',      sfx:'bass_boom',        motionBlur:true  },
  { bar:2,  beat:1, t:1.875,  scene:'intro_wide',       camera:'orbit_front_34',   sfx:'turbine_spool',    motionBlur:false },

  // Scene 2: cutaway_split (3.750s - 7.500s, Bars 3-4)
  { bar:3,  beat:1, t:3.750,  scene:'cutaway_split',    camera:'orbit_side_cut',   sfx:'mechanical_clunk', motionBlur:true  },
  { bar:4,  beat:1, t:5.625,  scene:'cutaway_split',    camera:'crane_bypass',     sfx:'snap',             motionBlur:false },

  // Scene 3: intake_fan (7.500s - 13.125s, Bars 5-7)
  { bar:5,  beat:1, t:7.500,  scene:'intake_fan',       camera:'macro_fan_front',  sfx:'whoosh_snap',      motionBlur:true  },
  { bar:6,  beat:1, t:9.375,  scene:'intake_fan',       camera:'orbit_fan_blades', sfx:'ui_pop',           motionBlur:false },
  { bar:7,  beat:1, t:11.250, scene:'intake_fan',       camera:'pan_bypass_duct',  sfx:'snap',             motionBlur:false },

  // Scene 4: lpc_booster (13.125s - 18.750s, Bars 8-10)
  { bar:8,  beat:1, t:13.125, scene:'lpc_booster',      camera:'macro_lpc',        sfx:'mechanical_clunk', motionBlur:true  },
  { bar:9,  beat:1, t:15.000, scene:'lpc_booster',      camera:'orbit_lpc_stator', sfx:'ui_pop',           motionBlur:false },
  { bar:10, beat:1, t:16.875, scene:'lpc_booster',      camera:'dolly_to_hpc',     sfx:'whoosh_snap',      motionBlur:false },

  // Scene 5: hpc_compression (18.750s - 24.375s, Bars 11-13)
  { bar:11, beat:1, t:18.750, scene:'hpc_compression',  camera:'macro_hpc',        sfx:'bass_boom',        motionBlur:true  },
  { bar:12, beat:1, t:20.625, scene:'hpc_compression',  camera:'orbit_hpc_stages', sfx:'ui_pop',           motionBlur:false },
  { bar:13, beat:1, t:22.500, scene:'hpc_compression',  camera:'crane_hpc_exit',   sfx:'snap',             motionBlur:false },

  // Scene 6: combustor_ignition (24.375s - 30.000s, Bars 14-16)
  { bar:14, beat:1, t:24.375, scene:'combustor_ignition', camera:'macro_combustor', sfx:'ignition_boom',   motionBlur:true  },
  { bar:15, beat:1, t:26.250, scene:'combustor_ignition', camera:'orbit_injectors', sfx:'combustor_roar',  motionBlur:false },
  { bar:16, beat:1, t:28.125, scene:'combustor_ignition', camera:'pan_flame_front', sfx:'snap',            motionBlur:false },

  // Scene 7: hpt_drive (30.000s - 35.625s, Bars 17-19)
  { bar:17, beat:1, t:30.000, scene:'hpt_drive',        camera:'macro_hpt',        sfx:'bass_boom',        motionBlur:true  },
  { bar:18, beat:1, t:31.875, scene:'hpt_drive',        camera:'orbit_hpt_nozzle', sfx:'ui_pop',           motionBlur:false },
  { bar:19, beat:1, t:33.750, scene:'hpt_drive',        camera:'dolly_to_lpt',     sfx:'whoosh_snap',      motionBlur:false },

  // Scene 8: lpt_expansion (35.625s - 41.250s, Bars 20-22)
  { bar:20, beat:1, t:35.625, scene:'lpt_expansion',    camera:'macro_lpt',        sfx:'mechanical_clunk', motionBlur:true  },
  { bar:21, beat:1, t:37.500, scene:'lpt_expansion',    camera:'orbit_lpt_stages', sfx:'ui_pop',           motionBlur:false },
  { bar:22, beat:1, t:39.375, scene:'lpt_expansion',    camera:'crane_shaft_view', sfx:'snap',             motionBlur:false },

  // Scene 9: dual_spool_kinematics (41.250s - 46.875s, Bars 23-25)
  { bar:23, beat:1, t:41.250, scene:'dual_spool_kinematics', camera:'xray_spools', sfx:'bass_boom',        motionBlur:true  },
  { bar:24, beat:1, t:43.125, scene:'dual_spool_kinematics', camera:'macro_agb_gears', sfx:'mechanical_clunk', motionBlur:false },
  { bar:25, beat:1, t:45.000, scene:'dual_spool_kinematics', camera:'orbit_spools_34', sfx:'whoosh_snap',  motionBlur:false },

  // Scene 10: exhaust_thrust (46.875s - 50.625s, Bars 26-27)
  { bar:26, beat:1, t:46.875, scene:'exhaust_thrust',   camera:'orbit_rear_nozzle', sfx:'afterburner_whoosh', motionBlur:true },
  { bar:27, beat:1, t:48.750, scene:'exhaust_thrust',   camera:'pan_thrust_plume',  sfx:'bass_boom',        motionBlur:false },

  // Scene 11: full_power_cycle (50.625s - 56.250s, Bars 28-30)
  { bar:28, beat:1, t:50.625, scene:'full_power_cycle', camera:'orbit_full_flow',  sfx:'whoosh_cinematic', motionBlur:true  },
  { bar:29, beat:1, t:52.500, scene:'full_power_cycle', camera:'crane_thermal_map',sfx:'ui_pop',           motionBlur:false },
  { bar:30, beat:1, t:54.375, scene:'full_power_cycle', camera:'orbit_hero_low',   sfx:'snap',             motionBlur:false },

  // Scene 12: outro_hero (56.250s - 60.000s, Bars 31-32)
  { bar:31, beat:1, t:56.250, scene:'outro_hero',       camera:'pullback_wide',    sfx:'whoosh_cinematic', motionBlur:true  },
  { bar:32, beat:1, t:58.125, scene:'outro_hero',       camera:'orbit_lock_end',   sfx:'bass_boom',        motionBlur:false },
  { bar:32, beat:3, t:59.063, scene:'outro_hero',       camera:null,               sfx:'snap',             motionBlur:false },
];
