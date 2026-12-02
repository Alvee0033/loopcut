// modern_web_guidance_score.js — SINGLE SOURCE OF TRUTH for 128 BPM Beat-Sync Montage
// Both modern_web_guidance_motion.js AND gen_audio_modern_web_guidance.py derive ALL
// scene cuts, camera sweeps, exploded dismantles, split-screen cutaways, motion blur,
// kicks, snares, and intense SFX from this file.
(function () {
  var BPM = 128;
  var BEAT_SEC = 60.0 / BPM;     // 0.46875 s
  var BAR_SEC = BEAT_SEC * 4.0;  // 1.87500 s  (16 bars = 30.000 s exact)

  function bt(bar, beat) {
    return Number((((bar - 1) * BAR_SEC) + ((beat - 1) * BEAT_SEC)).toFixed(4));
  }

  // 10 Distinct Beat-Locked Scenes across 30.000s (~3.0s each)
  var SCENES = [
    {
      id: 1, start: bt(1, 1), end: bt(2, 3), // 0.000 - 2.8125 (6 beats)
      headline: ['STALE', 'AI', 'CODE'],
      accentIdx: 0,
      sub: '2021 TRAINING WEIGHTS • BLOATED JS • OBSOLETE CSS',
      slowMo: false, split: false, explodedDismantle: false,
      fov: 38, dist: 16.5, distEnd: 14.2, az0: -18, az1: 12, el0: 10, el1: 16,
      target: [0, 0.2, 0],
      meterLabel: 'BLOAT', meterUnit: 'KB', meterVal: 148, meterMax: 160
    },
    {
      id: 2, start: bt(2, 3), end: bt(4, 1), // 2.8125 - 5.6250 (6 beats)
      headline: ['LEGACY', 'WEIGHT', 'DECAY'],
      accentIdx: 2,
      sub: 'EXPLODED STACK • POLYFILL OVERHEAD • MISSING NATIVE APIS',
      slowMo: true, split: true, splitMode: 'legacy_cutaway', explodedDismantle: true,
      fov: 36, dist: 15.2, distEnd: 13.0, az0: 12, az1: -16, el0: 16, el1: 24,
      target: [0.2, 0.35, 0],
      microFov: 32, microDist: 5.4, microAz: -24, microEl: 12,
      microTarget: [0.0, 0.15, 0.4],
      meterLabel: 'DRIFT', meterUnit: '%', meterVal: 78, meterMax: 100
    },
    {
      id: 3, start: bt(4, 1), end: bt(5, 3), // 5.6250 - 8.4375 (6 beats)
      headline: ['MODERN', 'WEB', 'GUIDANCE'],
      accentIdx: 1,
      sub: 'CHROME • EDGE • FIREFOX • MDN • LIVE SKILL INJECTION',
      slowMo: false, split: false, explodedDismantle: true,
      fov: 36, dist: 14.8, distEnd: 12.6, az0: -16, az1: 20, el0: 22, el1: 12,
      target: [0, 0.1, 0],
      meterLabel: 'GUIDES', meterUnit: 'MOD', meterVal: 6, meterMax: 6
    },
    {
      id: 4, start: bt(5, 3), end: bt(7, 1), // 8.4375 - 11.2500 (6 beats)
      headline: ['277', 'PLATFORM', 'FEATURES'],
      accentIdx: 0,
      sub: '144 CSS & LAYOUT • WEB APIS • A11Y • BUILT-IN AI',
      slowMo: true, split: true, splitMode: 'cli_pipe', explodedDismantle: true,
      fov: 34, dist: 14.0, distEnd: 11.8, az0: 20, az1: -14, el0: 12, el1: 22,
      target: [-0.15, 0.25, 0],
      microFov: 30, microDist: 5.0, microAz: 22, microEl: 14,
      microTarget: [0.1, -0.1, 0.3],
      meterLabel: 'FEATURES', meterUnit: 'API', meterVal: 277, meterMax: 280
    },
    {
      id: 5, start: bt(7, 1), end: bt(8, 3), // 11.2500 - 14.0625 (6 beats)
      headline: ['TOKEN', 'PRUNING', 'ENGINE'],
      accentIdx: 1,
      sub: 'EVAL-DRIVEN CONTEXT • ZERO FLUFF • HIGH-DENSITY PATTERNS',
      slowMo: true, split: true, splitMode: 'token_filter', explodedDismantle: false,
      fov: 34, dist: 13.5, distEnd: 11.5, az0: -14, az1: 18, el0: 20, el1: 8,
      target: [0.1, 0.0, 0],
      microFov: 30, microDist: 4.8, microAz: -18, microEl: 10,
      microTarget: [0.0, 0.0, 0.2],
      meterLabel: 'TOKENS', meterUnit: 'SAVED', meterVal: 68, meterMax: 100
    },
    {
      id: 6, start: bt(8, 3), end: bt(10, 1), // 14.0625 - 16.8750 (6 beats)
      headline: ['NATIVE', 'UI', 'PRIMITIVES'],
      accentIdx: 2,
      sub: 'POPOVER API • ANCHOR POSITIONING • @STARTING-STYLE',
      slowMo: false, split: false, explodedDismantle: true,
      fov: 36, dist: 14.4, distEnd: 12.2, az0: 18, az1: -22, el0: 8, el1: 20,
      target: [0, 0.2, 0],
      meterLabel: 'JS SAVED', meterUnit: 'KB', meterVal: 42, meterMax: 45
    },
    {
      id: 7, start: bt(10, 1), end: bt(11, 3), // 16.8750 - 19.6875 (6 beats)
      headline: ['CSS', 'OKLCH &', 'SUBGRID'],
      accentIdx: 1,
      sub: 'CONTAINER QUERIES • SCROLL-DRIVEN ANIMATIONS • NATIVE',
      slowMo: true, split: true, splitMode: 'css_gears', explodedDismantle: true,
      fov: 35, dist: 13.8, distEnd: 11.6, az0: -22, az1: 16, el0: 20, el1: 12,
      target: [-0.1, 0.15, 0],
      microFov: 30, microDist: 4.9, microAz: 16, microEl: 16,
      microTarget: [0.05, 0.05, 0.25],
      meterLabel: 'GPU FPS', meterUnit: 'HZ', meterVal: 120, meterMax: 120
    },
    {
      id: 8, start: bt(11, 3), end: bt(13, 1), // 19.6875 - 22.5000 (6 beats)
      headline: ['INP &', 'SCHEDULER', 'YIELD'],
      accentIdx: 0,
      sub: 'MAIN-THREAD CHUNKING • CONTENT-VISIBILITY • VIEW TRANSITIONS',
      slowMo: false, split: false, explodedDismantle: true,
      fov: 36, dist: 14.6, distEnd: 12.0, az0: 16, az1: -18, el0: 12, el1: 24,
      target: [0.15, 0.1, 0],
      meterLabel: 'INP LAT', meterUnit: 'MS', meterVal: 18, meterMax: 200
    },
    {
      id: 9, start: bt(13, 1), end: bt(15, 1), // 22.5000 - 26.2500 (8 beats)
      headline: ['LEGACY', 'SCAN', 'AUDIT'],
      accentIdx: 2,
      sub: 'NPX MODERN-WEB-GUIDANCE LEGACY-SCAN • BASELINE GATE',
      slowMo: true, split: true, splitMode: 'ast_scanner', explodedDismantle: false,
      fov: 34, dist: 13.6, distEnd: 11.2, az0: -18, az1: 20, el0: 22, el1: 10,
      target: [0, 0.15, 0],
      microFov: 30, microDist: 4.7, microAz: -20, microEl: 14,
      microTarget: [0.0, 0.0, 0.2],
      meterLabel: 'PASS', meterUnit: '%', meterVal: 100, meterMax: 100
    },
    {
      id: 10, start: bt(15, 1), end: bt(17, 1), // 26.2500 - 30.0000 (8 beats)
      headline: ['ZERO', 'BLOAT', 'SHIPPED'],
      accentIdx: 1,
      sub: 'BASELINE WIDELY AVAILABLE • PRODUCTION-READY AI CODE',
      slowMo: false, split: false, explodedDismantle: false,
      fov: 38, dist: 15.6, distEnd: 13.8, az0: 20, az1: 0, el0: 10, el1: 14,
      target: [0, 0.0, 0],
      meterLabel: 'BASELINE', meterUnit: 'OK', meterVal: 100, meterMax: 100
    }
  ];

  // Beat-synced choreography + SFX cues
  var SCORE = [
    { bar: 1,  beat: 1, t: bt(1, 1),  action: 'scene_1',          sfx: 'sub_impact',    motionBlur: true },
    { bar: 1,  beat: 3, t: bt(1, 3),  action: 'bloat_spike',      sfx: 'glitch_clunk',  motionBlur: false },
    { bar: 2,  beat: 1, t: bt(2, 1),  action: 'warning_pulse',    sfx: 'ui_tick',       motionBlur: false },
    { bar: 2,  beat: 3, t: bt(2, 3),  action: 'scene_2_dismantle',sfx: 'whoosh_split',  motionBlur: true },
    { bar: 3,  beat: 1, t: bt(3, 1),  action: 'explode_layers',   sfx: 'mech_clunk',    motionBlur: false },
    { bar: 3,  beat: 3, t: bt(3, 3),  action: 'macro_zoom',       sfx: 'cutaway_tick',  motionBlur: false },
    { bar: 4,  beat: 1, t: bt(4, 1),  action: 'scene_3_reveal',   sfx: 'whoosh_deep',   motionBlur: true },
    { bar: 4,  beat: 3, t: bt(4, 3),  action: 'pillar_burst',     sfx: 'mech_clunk',    motionBlur: false },
    { bar: 5,  beat: 1, t: bt(5, 1),  action: 'riser_5',          sfx: 'riser_short',   motionBlur: false },
    { bar: 5,  beat: 3, t: bt(5, 3),  action: 'scene_4_features', sfx: 'whoosh_split',  motionBlur: true },
    { bar: 6,  beat: 1, t: bt(6, 1),  action: 'cli_stream',       sfx: 'cutaway_tick',  motionBlur: false },
    { bar: 6,  beat: 3, t: bt(6, 3),  action: 'matrix_explode',   sfx: 'mech_clunk',    motionBlur: false },
    { bar: 7,  beat: 1, t: bt(7, 1),  action: 'scene_5_prune',    sfx: 'whoosh_snap',   motionBlur: true },
    { bar: 7,  beat: 3, t: bt(7, 3),  action: 'prune_slice',      sfx: 'cutaway_tick',  motionBlur: false },
    { bar: 8,  beat: 1, t: bt(8, 1),  action: 'token_lock',       sfx: 'ui_chime',      motionBlur: false },
    { bar: 8,  beat: 3, t: bt(8, 3),  action: 'scene_6_native',   sfx: 'whoosh_deep',   motionBlur: true },
    { bar: 9,  beat: 1, t: bt(9, 1),  action: 'popover_expand',   sfx: 'mech_clunk',    motionBlur: false },
    { bar: 9,  beat: 3, t: bt(9, 3),  action: 'anchor_snap',      sfx: 'ui_tick',       motionBlur: false },
    { bar: 10, beat: 1, t: bt(10, 1), action: 'scene_7_css',      sfx: 'whoosh_split',  motionBlur: true },
    { bar: 10, beat: 3, t: bt(10, 3), action: 'gear_engage',      sfx: 'mech_clunk',    motionBlur: false },
    { bar: 11, beat: 1, t: bt(11, 1), action: 'oklch_sweep',      sfx: 'cutaway_tick',  motionBlur: false },
    { bar: 11, beat: 3, t: bt(11, 3), action: 'scene_8_inp',      sfx: 'whoosh_snap',   motionBlur: true },
    { bar: 12, beat: 1, t: bt(12, 1), action: 'yield_split',      sfx: 'mech_clunk',    motionBlur: false },
    { bar: 12, beat: 3, t: bt(12, 3), action: 'riser_climax',     sfx: 'riser_short',   motionBlur: false },
    { bar: 13, beat: 1, t: bt(13, 1), action: 'scene_9_scan',     sfx: 'sub_impact',    motionBlur: true },
    { bar: 13, beat: 3, t: bt(13, 3), action: 'ast_sweep',        sfx: 'cutaway_tick',  motionBlur: false },
    { bar: 14, beat: 1, t: bt(14, 1), action: 'baseline_verify',  sfx: 'ui_chime',      motionBlur: false },
    { bar: 14, beat: 3, t: bt(14, 3), action: 'final_riser',      sfx: 'riser_short',   motionBlur: false },
    { bar: 15, beat: 1, t: bt(15, 1), action: 'scene_10_resolve', sfx: 'sub_impact',    motionBlur: true },
    { bar: 15, beat: 3, t: bt(15, 3), action: 'lockup_chime',     sfx: 'ui_chime',      motionBlur: false },
    { bar: 16, beat: 1, t: bt(16, 1), action: 'outro_settle',     sfx: 'ui_tick',       motionBlur: false }
  ];

  var payload = {
    BPM: BPM,
    BEAT_SEC: BEAT_SEC,
    BAR_SEC: BAR_SEC,
    DURATION: bt(17, 1),
    SCENES: SCENES,
    SCORE: SCORE
  };

  if (typeof window !== 'undefined') {
    window.PROJECT_SCORE = payload;
  }
  if (typeof module !== 'undefined' && module.exports) {
    module.exports = payload;
  }
})();
