// f1_prechamber_score.js — SINGLE SOURCE OF TRUTH for 128 BPM Beat-Sync Montage
// Both f1_prechamber_react.js AND gen_audio_f1_prechamber.py derive ALL
// scene cuts, camera sweeps, dismantle keyframes, and SFX hits from this file.
(function () {
  var BPM = 128;
  var BEAT_SEC = 60.0 / BPM;     // 0.46875 s
  var BAR_SEC = BEAT_SEC * 4.0;  // 1.87500 s  (16 bars = 30.000 s exact)

  function bt(bar, beat) {
    return Number((((bar - 1) * BAR_SEC) + ((beat - 1) * BEAT_SEC)).toFixed(4));
  }

  // 10 Distinct Beat-Locked Scenes across 30.000s (16 Bars @ 128 BPM)
  var SCENES = [
    {
      id: 1, start: bt(1, 1), end: bt(2, 3), // 0.0000 - 2.8125 (1.5 bars)
      headline: ['THE', 'LEAN-BURN', 'LIMIT'],
      accentIdx: 1,
      sub: 'F1 V6 HYBRID • 1.6L TURBO • WHY GAS ENGINES WASTE 62% FUEL',
      slowMo: false, split: false, explode: 0.0, cutaway: 0.35,
      fov0: 42, fov1: 38, dist0: 11.4, dist1: 9.2, az0: -42, az1: -14, el0: 22, el1: 16,
      target0: [0, 0.35, 0], target1: [0, 0.45, 0],
      meterLabel: 'BTE', meterUnit: '%', meterMax: 60
    },
    {
      id: 2, start: bt(2, 3), end: bt(4, 1), // 2.8125 - 5.6250 (1.5 bars)
      headline: ['SLOW', 'SPARK', 'KNOCK'],
      accentIdx: 2,
      sub: 'CONVENTIONAL PLUG • 28 M/S FLAME • END-GAS DETONATION',
      slowMo: true, split: true, splitMode: 'spark_knock', explode: 0.15, cutaway: 0.85,
      fov0: 38, fov1: 34, dist0: 8.8, dist1: 7.4, az0: -14, az1: 12, el0: 16, el1: 22,
      target0: [0, 0.65, 0], target1: [0, 0.85, 0],
      microFov: 30, microDist: 2.6, microAz: -24, microEl: 10,
      microTarget: [0, 0.95, 0],
      meterLabel: 'FLAME', meterUnit: 'M/S', meterMax: 500
    },
    {
      id: 3, start: bt(4, 1), end: bt(6, 1), // 5.6250 - 9.3750 (2.0 bars)
      headline: ['EXPLODED', 'HEAD', 'DISMANTLE'],
      accentIdx: 0,
      sub: 'DOHC VALVETRAIN • TITANIUM SPRINGS • INCONEL PRE-CHAMBER',
      slowMo: false, split: false, explode: 1.0, cutaway: 0.55,
      fov0: 40, fov1: 36, dist0: 11.2, dist1: 9.4, az0: -8, az1: 42, el0: 28, el1: 16,
      target0: [0, 0.9, 0], target1: [0, 1.15, 0],
      meterLabel: 'RPM', meterUnit: '', meterMax: 15000
    },
    {
      id: 4, start: bt(6, 1), end: bt(7, 3), // 9.3750 - 12.1875 (1.5 bars)
      headline: ['2% MICRO', 'PRE-CHAMBER', 'CUP'],
      accentIdx: 1,
      sub: '2.1 CM³ VOLUME • 8 LASER NOZZLES Ø 0.9 MM • PIEZO INJECTOR',
      slowMo: true, split: true, splitMode: 'prechamber_macro', explode: 0.72, cutaway: 0.90,
      fov0: 36, fov1: 32, dist0: 8.6, dist1: 7.0, az0: 42, az1: 18, el0: 18, el1: 12,
      target0: [0, 1.35, 0], target1: [0, 1.48, 0],
      microFov: 30, microDist: 3.15, microAz: 26, microEl: 10,
      microTarget: [0, -0.05, 0],
      meterLabel: 'NOZZLE', meterUnit: 'MM', meterMax: 2.0
    },
    {
      id: 5, start: bt(7, 3), end: bt(9, 1), // 12.1875 - 15.0000 (1.5 bars)
      headline: ['SWIRL', 'CHARGE', 'COMPRESSION'],
      accentIdx: 0,
      sub: '14.5:1 CR • ULTRA-LEAN λ=2.0 FORCED THROUGH MICRO-ORIFICES',
      slowMo: true, split: false, explode: 0.45, cutaway: 0.95,
      fov0: 34, fov1: 31, dist0: 7.8, dist1: 6.4, az0: 18, az1: 58, el0: 12, el1: 22,
      target0: [0, 0.75, 0], target1: [0, 0.95, 0],
      meterLabel: 'BOOST', meterUnit: 'BAR', meterMax: 5.0
    },
    {
      id: 6, start: bt(9, 1), end: bt(11, 1), // 15.0000 - 18.7500 (2.0 bars)
      headline: ['TURBULENT', 'JET', 'IGNITION'],
      accentIdx: 1,
      sub: 'ΔP +22 BAR • 480 M/S RADICAL PLASMA JETS • 8 IGNITION SITES',
      slowMo: true, split: true, splitMode: 'plasma_jets', explode: 0.35, cutaway: 0.95,
      fov0: 35, fov1: 31, dist0: 7.8, dist1: 6.5, az0: 58, az1: -22, el0: 20, el1: 14,
      target0: [0, 0.80, 0], target1: [0, 0.92, 0],
      microFov: 30, microDist: 3.25, microAz: -32, microEl: -4,
      microTarget: [0, -0.22, 0],
      meterLabel: 'JET', meterUnit: 'M/S', meterMax: 550
    },
    {
      id: 7, start: bt(11, 1), end: bt(12, 3), // 18.7500 - 21.5625 (1.5 bars)
      headline: ['3× FASTER', 'VOLUMETRIC', 'BURN'],
      accentIdx: 0,
      sub: '1.3 MS COMPLETE BURN • ZERO KNOCK • FULL POWER STROKE',
      slowMo: false, split: false, explode: 0.05, cutaway: 0.85,
      fov0: 36, fov1: 33, dist0: 8.6, dist1: 7.2, az0: -22, az1: 24, el0: 14, el1: 10,
      target0: [0, 0.15, 0], target1: [0, -0.10, 0],
      meterLabel: 'BURN', meterUnit: 'MS', meterMax: 5.0
    },
    {
      id: 8, start: bt(12, 3), end: bt(14, 1), // 21.5625 - 24.3750 (1.5 bars)
      headline: ['ACTIVE', 'VS PASSIVE', 'CHAMBER'],
      accentIdx: 1,
      sub: 'F1 ACTIVE (+INJECTOR • 52% BTE) VS ROAD PASSIVE (44% BTE)',
      slowMo: true, split: true, splitMode: 'active_vs_passive', explode: 0.60, cutaway: 0.90,
      fov0: 33, fov1: 30, dist0: 6.9, dist1: 6.1, az0: 24, az1: 52, el0: 16, el1: 10,
      target0: [0, 1.30, 0], target1: [0, 1.38, 0],
      microFov: 30, microDist: 2.35, microAz: -40, microEl: 12,
      microTarget: [0, 0.0, 0],
      meterLabel: 'BTE', meterUnit: '%', meterMax: 60
    },
    {
      id: 9, start: bt(14, 1), end: bt(15, 3), // 24.3750 - 27.1875 (1.5 bars)
      headline: ['CRANK &', 'VALVETRAIN', 'LOCKSTEP'],
      accentIdx: 1,
      sub: '2:1 DOHC TIMING • FORGED TITANIUM ROD • 12,000 RPM SYNC',
      slowMo: false, split: false, explode: 0.55, cutaway: 0.60,
      fov0: 38, fov1: 35, dist0: 9.8, dist1: 8.4, az0: 52, az1: 118, el0: 20, el1: 14,
      target0: [0, 0.50, 0], target1: [0, 0.35, 0],
      meterLabel: 'RPM', meterUnit: '', meterMax: 15000
    },
    {
      id: 10, start: bt(15, 3), end: bt(17, 1), // 27.1875 - 30.0000 (1.5 bars)
      headline: ['52% THERMAL', 'EFFICIENCY', 'UNLOCKED'],
      accentIdx: 0,
      sub: '22% LESS FUEL • ULTRA-LEAN GASOLINE FUTURE • SYSTEM LOCKED',
      slowMo: false, split: false, explode: 0.0, cutaway: 0.45,
      fov0: 40, fov1: 38, dist0: 10.2, dist1: 9.4, az0: -48, az1: -26, el0: 22, el1: 18,
      target0: [0, 0.45, 0], target1: [0, 0.45, 0],
      meterLabel: 'BTE', meterUnit: '%', meterMax: 60,
      isEnding: true
    }
  ];

  // Intense kinetic SFX & beat-locked cue points
  var SCORE = [
    { bar: 1,  beat: 1, t: bt(1, 1),  scene: 1,  sfx: 'whoosh_cinematic', motionBlur: true },
    { bar: 1,  beat: 3, t: bt(1, 3),  scene: 1,  sfx: 'bass_boom',        motionBlur: false },
    { bar: 2,  beat: 1, t: bt(2, 1),  scene: 1,  sfx: 'riser_short',      motionBlur: false },
    { bar: 2,  beat: 3, t: bt(2, 3),  scene: 2,  sfx: 'whoosh_snap',      motionBlur: true },
    { bar: 3,  beat: 2, t: bt(3, 2),  scene: 2,  sfx: 'knock_ping',       motionBlur: false },
    { bar: 4,  beat: 1, t: bt(4, 1),  scene: 3,  sfx: 'dismantle_clunk',  motionBlur: true },
    { bar: 4,  beat: 3, t: bt(4, 3),  scene: 3,  sfx: 'servo_slide',      motionBlur: false },
    { bar: 5,  beat: 1, t: bt(5, 1),  scene: 3,  sfx: 'bass_boom',        motionBlur: false },
    { bar: 6,  beat: 1, t: bt(6, 1),  scene: 4,  sfx: 'whoosh_snap',      motionBlur: true },
    { bar: 6,  beat: 3, t: bt(6, 3),  scene: 4,  sfx: 'cutaway_tick',     motionBlur: false },
    { bar: 7,  beat: 3, t: bt(7, 3),  scene: 5,  sfx: 'whoosh_cinematic', motionBlur: true },
    { bar: 8,  beat: 2, t: bt(8, 2),  scene: 5,  sfx: 'riser_intense',    motionBlur: false },
    { bar: 9,  beat: 1, t: bt(9, 1),  scene: 6,  sfx: 'plasma_blast',     motionBlur: true },
    { bar: 9,  beat: 3, t: bt(9, 3),  scene: 6,  sfx: 'bass_boom',        motionBlur: false },
    { bar: 10, beat: 2, t: bt(10, 2), scene: 6,  sfx: 'cutaway_tick',     motionBlur: false },
    { bar: 11, beat: 1, t: bt(11, 1), scene: 7,  sfx: 'whoosh_snap',      motionBlur: true },
    { bar: 11, beat: 3, t: bt(11, 3), scene: 7,  sfx: 'power_stroke',     motionBlur: false },
    { bar: 12, beat: 3, t: bt(12, 3), scene: 8,  sfx: 'whoosh_cinematic', motionBlur: true },
    { bar: 13, beat: 2, t: bt(13, 2), scene: 8,  sfx: 'cutaway_tick',     motionBlur: false },
    { bar: 14, beat: 1, t: bt(14, 1), scene: 9,  sfx: 'dismantle_clunk',  motionBlur: true },
    { bar: 14, beat: 3, t: bt(14, 3), scene: 9,  sfx: 'servo_slide',      motionBlur: false },
    { bar: 15, beat: 3, t: bt(15, 3), scene: 10, sfx: 'bass_boom',        motionBlur: true },
    { bar: 16, beat: 1, t: bt(16, 1), scene: 10, sfx: 'finale_resolve',   motionBlur: false }
  ];

  window.PROJECT_SCORE = {
    BPM: BPM,
    BEAT_SEC: BEAT_SEC,
    BAR_SEC: BAR_SEC,
    TOTAL_DURATION: 30.0,
    SCENES: SCENES,
    SCORE: SCORE
  };
})();
