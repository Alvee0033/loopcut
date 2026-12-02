// chemical_vs_ionic_engine_score.js — SINGLE SOURCE OF TRUTH for 128 BPM Beat-Sync Montage
// Both chemical_vs_ionic_engine_react.js AND gen_audio_chemical_vs_ionic_engine.py derive ALL
// scene cuts, beat pulses, motion blur flashes, kicks, snares, and SFX from this file.
(function () {
  var BPM = 128;
  var BEAT_SEC = 60.0 / BPM;     // 0.46875 s
  var BAR_SEC = BEAT_SEC * 4.0;  // 1.87500 s (16 bars = 30.000 s exact)

  function bt(bar, beat) {
    return Number((((bar - 1) * BAR_SEC) + ((beat - 1) * BEAT_SEC)).toFixed(4));
  }

  // 10 Beat-Locked Scenes across 30.000 s (16 bars @ 128 BPM)
  var SCENES = [
    {
      id: 1, start: bt(1, 1), end: bt(2, 3), // 0.000 - 2.8125 (6 beats)
      headline: ['BRUTE', 'FORCE VS', 'EFFICIENCY'],
      accentIdx: 1,
      sub: '2,256 KN METHALOX ROCKET • 0.236 N GRIDDED ION THRUSTER',
      slowMo: false, split: false, explode: 0.0, cutaway: false,
      fov: 46, dist: 15.5, dist1: 14.2, az0: -36, az1: -14, el0: 16, el1: 18,
      target: [0, 0.3, 0],
      meterLabel: 'THRUST', meterUnit: 'KN', meterMax: 2500
    },
    {
      id: 2, start: bt(2, 3), end: bt(4, 1), // 2.8125 - 5.6250 (6 beats)
      headline: ['32,000 RPM', 'TURBOPUMP', 'HEART'],
      accentIdx: 1,
      sub: '75 MW DUAL SHAFTS • 533 HZ • 703 KG/S LOX + LCH4',
      slowMo: false, split: false, explode: 0.85, cutaway: true,
      fov: 44, dist: 8.6, dist1: 7.9, az0: -14, az1: 24, el0: 20, el1: 24,
      target: [-2.4, 1.55, 0],
      meterLabel: 'PUMP', meterUnit: 'RPM', meterMax: 35000
    },
    {
      id: 3, start: bt(4, 1), end: bt(5, 3), // 5.6250 - 8.4375 (6 beats)
      headline: ['300 BAR', 'COAXIAL', 'INJECTOR'],
      accentIdx: 1,
      sub: '3.6:1 O/F RATIO • SWIRL ATOMIZATION • FULL-FLOW PREBURNER',
      slowMo: true, split: true, splitMode: 'injector_macro', explode: 0.55, cutaway: true,
      fov: 44, dist: 8.2, dist1: 7.6, az0: 24, az1: 48, el0: 18, el1: 14,
      target: [-2.4, 1.15, 0],
      microFov: 42, microDist: 3.1, microAz: 18, microEl: 12,
      microTarget: [-2.4, 1.15, 0],
      meterLabel: 'CHAMBER', meterUnit: 'BAR', meterMax: 350
    },
    {
      id: 4, start: bt(5, 3), end: bt(7, 1), // 8.4375 - 11.2500 (6 beats)
      headline: ['3,550 K', 'DE LAVAL', 'NOZZLE'],
      accentIdx: 1,
      sub: '0.258 M THROAT (M=1) → ε 34.3 BELL → 3,207 M/S EXHAUST',
      slowMo: false, split: false, explode: 0.25, cutaway: true,
      fov: 46, dist: 10.2, dist1: 9.4, az0: 48, az1: 16, el0: 14, el1: 10,
      target: [-2.4, -0.55, 0],
      meterLabel: 'EXHAUST', meterUnit: 'M/S', meterMax: 3600
    },
    {
      id: 5, start: bt(7, 1), end: bt(9, 1), // 11.2500 - 15.0000 (8 beats)
      headline: ['XENON', 'FEED &', 'CATHODE'],
      accentIdx: 0,
      sub: '186 BAR XE TANK • 5.74 MG/S FLOW • 1,100°C BAO-W EMITTER',
      slowMo: false, split: false, explode: 0.90, cutaway: true,
      fov: 44, dist: 8.4, dist1: 7.8, az0: -42, az1: -12, el0: 18, el1: 22,
      target: [2.4, 1.25, 0],
      meterLabel: 'FLOW', meterUnit: 'MG/S', meterMax: 10
    },
    {
      id: 6, start: bt(9, 1), end: bt(10, 3), // 15.0000 - 17.8125 (6 beats)
      headline: ['MAGNETIC', 'CUSP', 'IONIZER'],
      accentIdx: 1,
      sub: '300 G SMCO RING CUSPS • 12.13 EV XENON IONIZATION',
      slowMo: true, split: true, splitMode: 'ion_chamber_macro', explode: 0.50, cutaway: true,
      fov: 44, dist: 7.8, dist1: 7.3, az0: -12, az1: 26, el0: 20, el1: 16,
      target: [2.4, 0.35, 0],
      microFov: 42, microDist: 2.9, microAz: -24, microEl: 14,
      microTarget: [2.4, 0.35, 0],
      meterLabel: 'B-FIELD', meterUnit: 'GAUSS', meterMax: 400
    },
    {
      id: 7, start: bt(10, 3), end: bt(12, 1), // 17.8125 - 20.6250 (6 beats)
      headline: ['1,800 V', 'ELECTROSTATIC', 'GRIDS'],
      accentIdx: 1,
      sub: '+1,800 V SCREEN / -210 V ACCEL • 41,090 M/S XE+ BEAM',
      slowMo: true, split: true, splitMode: 'grid_apertures', explode: 0.95, cutaway: true,
      fov: 44, dist: 7.6, dist1: 7.1, az0: 26, az1: 52, el0: 16, el1: 12,
      target: [2.4, -0.35, 0],
      microFov: 42, microDist: 2.75, microAz: 35, microEl: 8,
      microTarget: [2.4, -0.45, 0],
      meterLabel: 'BEAM', meterUnit: 'VOLTS', meterMax: 2000
    },
    {
      id: 8, start: bt(12, 1), end: bt(13, 3), // 20.6250 - 23.4375 (6 beats)
      headline: ['NEUTRALIZER', '& PLASMA', 'PLUME'],
      accentIdx: 1,
      sub: '3.52 A XE+ BEAM • ELECTRON NEUTRALIZATION • 4,190 S ISP',
      slowMo: false, split: false, explode: 0.20, cutaway: true,
      fov: 46, dist: 9.2, dist1: 8.6, az0: 52, az1: 18, el0: 14, el1: 18,
      target: [2.4, -0.65, 0],
      meterLabel: 'ISP', meterUnit: 'SEC', meterMax: 4500
    },
    {
      id: 9, start: bt(13, 3), end: bt(15, 1), // 23.4375 - 26.2500 (6 beats)
      headline: ['703 KG/S', 'VS', '5.74 MG/S'],
      accentIdx: 1,
      sub: '9.5M× THRUST RATIO VS 12.8× EXHAUST VELOCITY RATIO',
      slowMo: true, split: true, splitMode: 'duel_side_by_side', explode: 0.35, cutaway: true,
      fov: 45, dist: 9.8, dist1: 9.2, az0: -18, az1: 12, el0: 15, el1: 15,
      target: [-2.4, 0.1, 0],
      microFov: 45, microDist: 9.0, microAz: 18, microEl: 15,
      microTarget: [2.4, 0.1, 0],
      meterLabel: 'VEL RATIO', meterUnit: 'KM/S', meterMax: 45
    },
    {
      id: 10, start: bt(15, 1), end: 30.0, // 26.2500 - 30.0000 (8 beats — FINALE)
      headline: ['LIFTOFF', 'OR DEEP', 'SPACE'],
      accentIdx: 2,
      sub: 'CHEMICAL: TWR 135:1 ESCAPE • ION: 50,000+ HR MARATHON',
      slowMo: false, split: false, explode: 0.45, cutaway: true,
      fov: 46, dist: 14.8, dist1: 16.0, az0: -26, az1: 22, el0: 18, el1: 22,
      target: [0, 0.25, 0],
      meterLabel: 'LIFE', meterUnit: 'HRS', meterMax: 50000,
      isEnding: true
    }
  ];

  // Shared SCORE beat events (scene cuts + mid-bar accents + finale resolve)
  var SCORE = [
    { bar: 1,  beat: 1, t: bt(1, 1),  scene: 1,  sfx: 'whoosh_cinematic', motionBlur: true  },
    { bar: 1,  beat: 3, t: bt(1, 3),  scene: 1,  sfx: 'bass_boom',        motionBlur: true  },
    { bar: 2,  beat: 3, t: bt(2, 3),  scene: 2,  sfx: 'turbopump_whine',  motionBlur: true  },
    { bar: 3,  beat: 3, t: bt(3, 3),  scene: 2,  sfx: 'mechanical_clunk', motionBlur: false },
    { bar: 4,  beat: 1, t: bt(4, 1),  scene: 3,  sfx: 'whoosh_snap',      motionBlur: true  },
    { bar: 5,  beat: 3, t: bt(5, 3),  scene: 4,  sfx: 'combustion_roar',  motionBlur: true  },
    { bar: 6,  beat: 3, t: bt(6, 3),  scene: 4,  sfx: 'bass_boom',        motionBlur: false },
    { bar: 7,  beat: 1, t: bt(7, 1),  scene: 5,  sfx: 'mechanical_clunk', motionBlur: true  },
    { bar: 8,  beat: 1, t: bt(8, 1),  scene: 5,  sfx: 'hv_zap',           motionBlur: false },
    { bar: 9,  beat: 1, t: bt(9, 1),  scene: 6,  sfx: 'ion_hum',          motionBlur: true  },
    { bar: 10, beat: 3, t: bt(10, 3), scene: 7,  sfx: 'hv_zap',           motionBlur: true  },
    { bar: 12, beat: 1, t: bt(12, 1), scene: 8,  sfx: 'whoosh_cinematic', motionBlur: true  },
    { bar: 13, beat: 3, t: bt(13, 3), scene: 9,  sfx: 'bass_boom',        motionBlur: true  },
    { bar: 15, beat: 1, t: bt(15, 1), scene: 10, sfx: 'whoosh_snap',      motionBlur: true  },
    { bar: 16, beat: 1, t: bt(16, 1), scene: 10, sfx: 'finale_resolve',   motionBlur: false }
  ];

  window.CHEM_ION_SCORE = {
    BPM: BPM,
    BEAT_SEC: BEAT_SEC,
    BAR_SEC: BAR_SEC,
    DURATION: 30.0,
    SCENES: SCENES,
    SCORE: SCORE
  };
})();
