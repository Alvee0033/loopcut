// SCORE TEMPLATE — copied into projects/<slug>/<slug>_score.js on /new project
// This file is the ONLY source of beat timing for renderer + audio DSP.
// DO NOT import this file directly in a project. Copy it into projects/<slug>/ first.

export const BPM      = 128;
export const BEAT_SEC = 60 / BPM;   // 0.46875s
export const BAR_SEC  = BEAT_SEC * 4; // 1.875s

// t formula: t = (bar - 1) * BAR_SEC + (beat - 1) * BEAT_SEC
// NEVER use arbitrary floats — always derive from bar/beat math above.
export const SCORE = [
  { bar:1,  beat:1, t:0.000,  scene:'intro',       camera:'zoom_wide',    sfx:'whoosh_cinematic',  motionBlur:true  },
  { bar:1,  beat:3, t:0.938,  scene:'title_slam',  camera:null,           sfx:'bass_boom',         motionBlur:true  },
  { bar:2,  beat:1, t:1.875,  scene:'hook_a',      camera:'pan_right',    sfx:'ui_pop',            motionBlur:false },
  { bar:2,  beat:3, t:2.813,  scene:'hook_b',      camera:null,           sfx:'snap',              motionBlur:false },
  { bar:3,  beat:1, t:3.750,  scene:'body_1',      camera:'crane_up',     sfx:'whoosh_snap',       motionBlur:true  },
  { bar:4,  beat:1, t:5.625,  scene:'body_2',      camera:'pan_left',     sfx:'ui_pop',            motionBlur:false },
  { bar:5,  beat:1, t:7.500,  scene:'body_3',      camera:'zoom_macro',   sfx:'bass_boom',         motionBlur:true  },
  { bar:6,  beat:1, t:9.375,  scene:'body_4',      camera:'crane_sweep',  sfx:'whoosh_snap',       motionBlur:true  },
  { bar:7,  beat:1, t:11.250, scene:'body_5',      camera:'orbit_right',  sfx:'snap',              motionBlur:false },
  { bar:8,  beat:1, t:13.125, scene:'body_6',      camera:'pan_right',    sfx:'ui_pop',            motionBlur:false },
  { bar:9,  beat:1, t:15.000, scene:'midpoint',    camera:'zoom_wide',    sfx:'bass_boom',         motionBlur:true  },
  { bar:10, beat:1, t:16.875, scene:'body_7',      camera:'crane_up',     sfx:'whoosh_snap',       motionBlur:true  },
  { bar:11, beat:1, t:18.750, scene:'body_8',      camera:'pan_left',     sfx:'ui_pop',            motionBlur:false },
  { bar:12, beat:1, t:20.625, scene:'body_9',      camera:'zoom_macro',   sfx:'snap',              motionBlur:false },
  { bar:13, beat:1, t:22.500, scene:'body_10',     camera:'orbit_left',   sfx:'bass_boom',         motionBlur:true  },
  { bar:14, beat:1, t:24.375, scene:'body_11',     camera:'crane_sweep',  sfx:'whoosh_snap',       motionBlur:true  },
  { bar:15, beat:1, t:26.250, scene:'body_12',     camera:'pan_right',    sfx:'ui_pop',            motionBlur:false },
  { bar:16, beat:1, t:28.125, scene:'pre_outro',   camera:'zoom_wide',    sfx:'bass_boom',         motionBlur:true  },
  { bar:17, beat:1, t:30.000, scene:'outro_cta',   camera:'zoom_in',      sfx:'whoosh_cinematic',  motionBlur:true  },
  { bar:18, beat:1, t:31.875, scene:'end_card',    camera:null,           sfx:'bass_boom',         motionBlur:false },
];

// ---- Python DSP equivalent ----
// Copy SCORE_DATA into gen_audio_<slug>.py instead of importing:
//
// SCORE_DATA = [
//   {"bar":1, "beat":1, "t":0.000, "sfx":"whoosh_cinematic", "motionBlur":True},
//   {"bar":1, "beat":3, "t":0.938, "sfx":"bass_boom",        "motionBlur":True},
//   ...  (mirror every entry above)
// ]
// BPM = 128
// BEAT_SEC = 60 / BPM
//
// # Kick on every bass_boom + whoosh entry:
// for entry in SCORE_DATA:
//     if any(k in entry['sfx'] for k in ('bass_boom','whoosh')):
//         add_kick(entry['t'])
// # Snare on beat 3 of every bar:
// for entry in SCORE_DATA:
//     if entry['beat'] == 3:
//         add_snare(entry['t'])
// # Hi-hat: 16th grid
// total_beats = int(DURATION / BEAT_SEC) + 1
// for n in range(total_beats * 4):
//     add_hihat(n * BEAT_SEC / 4, velocity=0.35 if n % 2 else 0.55)
