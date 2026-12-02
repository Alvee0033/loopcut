// MIM-104 Patriot Air Defense System — 128 BPM / 60.000s Master Score
// Single source of truth for Three.js camera cuts, HUD telemetry pulses & Python DSP audio.

export const BPM      = 128;
export const BEAT_SEC = 60 / BPM;     // 0.46875s
export const BAR_SEC  = BEAT_SEC * 4; // 1.87500s
export const DURATION = 60.000;       // 32 bars exact

// t formula: t = (bar - 1) * BAR_SEC + (beat - 1) * BEAT_SEC
export const SCORE = [
  { bar:1,  beat:1, t:0.000,  dur:3.750, scene:'intro_wide',       camera:'orbit_wide',       sfx:'whoosh_cinematic',  motionBlur:true,  section:'A_desert_reveal' },
  { bar:3,  beat:1, t:3.750,  dur:3.750, scene:'radar_sweep',      camera:'radar_pan',        sfx:'radar_sweep_hum',   motionBlur:true,  section:'A_desert_reveal' },
  { bar:5,  beat:1, t:7.500,  dur:5.625, scene:'radar_cutaway',    camera:'cutaway_radar',    sfx:'mechanical_clunk',  motionBlur:false, section:'B_sensor_lock'   },
  { bar:8,  beat:1, t:13.125, dur:3.750, scene:'threat_acquire',   camera:'sky_tilt_wide',    sfx:'ui_lock_chirp',     motionBlur:true,  section:'B_sensor_lock'   },
  { bar:10, beat:1, t:16.875, dur:5.625, scene:'ecs_cutaway',      camera:'cutaway_ecs',      sfx:'switch_snap',       motionBlur:false, section:'C_fire_control'  },
  { bar:13, beat:1, t:22.500, dur:3.750, scene:'datalink_uplink',  camera:'crane_sweep',      sfx:'whoosh_snap',       motionBlur:true,  section:'C_fire_control'  },
  { bar:15, beat:1, t:26.250, dur:5.625, scene:'launcher_elevate', camera:'orbit_launcher',   sfx:'hydraulic_whine',   motionBlur:false, section:'C_fire_control'  },
  { bar:18, beat:1, t:31.875, dur:3.750, scene:'canister_launch',  camera:'launch_low_angle', sfx:'canister_boom',     motionBlur:true,  section:'D_boost_phase'   },
  { bar:20, beat:1, t:35.625, dur:5.625, scene:'missile_cutaway',  camera:'cutaway_missile',  sfx:'mechanical_clunk',  motionBlur:false, section:'D_boost_phase'   },
  { bar:23, beat:1, t:41.250, dur:5.625, scene:'pulse2_ascent',    camera:'chase_mach5',      sfx:'rocket_roar_pulse2',motionBlur:true,  section:'E_hit_to_kill'   },
  { bar:26, beat:1, t:46.875, dur:5.625, scene:'acm_hit_to_kill',  camera:'terminal_macro',   sfx:'acm_thruster_pops', motionBlur:true,  section:'E_hit_to_kill'   },
  { bar:29, beat:1, t:52.500, dur:3.750, scene:'intercept_clear',  camera:'orbit_high_wide',  sfx:'kinetic_impact',    motionBlur:true,  section:'E_hit_to_kill'   },
  { bar:31, beat:1, t:56.250, dur:3.750, scene:'end_card',         camera:'resolved_hero',    sfx:'bass_boom_lock',    motionBlur:false, section:'E_resolved'      },
];
