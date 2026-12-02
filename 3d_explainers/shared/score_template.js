// SCORE TEMPLATE (3D) — copied into projects/<slug>/<slug>_score.js on /new project
// Single source of truth for Three.js camera cuts + Python DSP audio.
// DO NOT import this globally — always copy into the project folder first.

export const BPM      = 128;
export const BEAT_SEC = 60 / BPM;   // 0.46875s
export const BAR_SEC  = BEAT_SEC * 4; // 1.875s

// t formula: t = (bar - 1) * BAR_SEC + (beat - 1) * BEAT_SEC
export const SCORE = [
  { bar:1,  beat:1, t:0.000,  scene:'intro_wide',      camera:'orbit_wide',     sfx:'whoosh_cinematic',  motionBlur:true  },
  { bar:1,  beat:3, t:0.938,  scene:'title_slam',      camera:null,             sfx:'bass_boom',         motionBlur:true  },
  { bar:2,  beat:1, t:1.875,  scene:'cutaway_open',    camera:'macro_zoom',     sfx:'mechanical_clunk',  motionBlur:false },
  { bar:2,  beat:3, t:2.813,  scene:'force_diagram',   camera:null,             sfx:'snap',              motionBlur:false },
  { bar:3,  beat:1, t:3.750,  scene:'assembly_1',      camera:'crane_sweep',    sfx:'whoosh_snap',       motionBlur:true  },
  { bar:4,  beat:1, t:5.625,  scene:'assembly_2',      camera:'orbit_right',    sfx:'ui_pop',            motionBlur:false },
  { bar:5,  beat:1, t:7.500,  scene:'physics_a',       camera:'zoom_macro',     sfx:'bass_boom',         motionBlur:true  },
  { bar:6,  beat:1, t:9.375,  scene:'physics_b',       camera:'crane_up',       sfx:'whoosh_snap',       motionBlur:true  },
  { bar:7,  beat:1, t:11.250, scene:'cutaway_detail',  camera:'orbit_left',     sfx:'mechanical_clunk',  motionBlur:false },
  { bar:8,  beat:1, t:13.125, scene:'assembly_3',      camera:'pan_right',      sfx:'snap',              motionBlur:false },
  { bar:9,  beat:1, t:15.000, scene:'midpoint_wide',   camera:'orbit_wide',     sfx:'bass_boom',         motionBlur:true  },
  { bar:10, beat:1, t:16.875, scene:'physics_c',       camera:'crane_sweep',    sfx:'whoosh_snap',       motionBlur:true  },
  { bar:11, beat:1, t:18.750, scene:'assembly_4',      camera:'macro_zoom',     sfx:'ui_pop',            motionBlur:false },
  { bar:12, beat:1, t:20.625, scene:'split_screen',    camera:'crane_up',       sfx:'mechanical_clunk',  motionBlur:false },
  { bar:13, beat:1, t:22.500, scene:'physics_d',       camera:'orbit_right',    sfx:'bass_boom',         motionBlur:true  },
  { bar:14, beat:1, t:24.375, scene:'assembly_5',      camera:'crane_sweep',    sfx:'whoosh_snap',       motionBlur:true  },
  { bar:15, beat:1, t:26.250, scene:'telemetry_full',  camera:'zoom_macro',     sfx:'snap',              motionBlur:false },
  { bar:16, beat:1, t:28.125, scene:'pre_outro',       camera:'orbit_wide',     sfx:'bass_boom',         motionBlur:true  },
  { bar:17, beat:1, t:30.000, scene:'outro',           camera:'zoom_in',        sfx:'whoosh_cinematic',  motionBlur:true  },
  { bar:18, beat:1, t:31.875, scene:'end_card',        camera:null,             sfx:'bass_boom',         motionBlur:false },
];

// ---- Python DSP equivalent ----
// SCORE_DATA = [  ... mirror all entries as Python dicts ... ]
// BPM = 128; BEAT_SEC = 60 / BPM
// for entry in SCORE_DATA:
//     if any(k in entry['sfx'] for k in ('bass_boom','whoosh_cinematic','whoosh_snap')):
//         add_kick(entry['t'])
//     if entry['beat'] == 3:
//         add_snare(entry['t'])
// for n in range(int(DURATION/BEAT_SEC)*4):
//     add_hihat(n * BEAT_SEC / 4)
// for entry in SCORE_DATA:
//     synthesize_sfx(entry['sfx'], entry['t'])  # NumPy bandpass burst
