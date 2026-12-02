// turbofan_jet_score.js — SINGLE SOURCE OF TRUTH for 128 BPM Beat-Sync Montage
// Both turbofan_jet_react.js AND gen_audio_turbofan_jet.py derive ALL
// scene cuts, GSAP keyframes, motion blur flashes, impacts, and SFX from this file.
(function () {
  var BPM = 128;
  var BEAT_SEC = 60.0 / BPM;     // 0.46875 s
  var BAR_SEC = BEAT_SEC * 4.0;  // 1.87500 s  (32 bars = 60.000 s exact)

  function bt(bar, beat) {
    return Number((((bar - 1) * BAR_SEC) + ((beat - 1) * BEAT_SEC)).toFixed(4));
  }

  var SCENES = [
    {
      id: 1, start: bt(1, 1), end: bt(3, 1), // 0.000 - 3.750
      headline: ['HIGH-BYPASS', 'TURBOFAN', 'ENGINE'],
      accentIdx: 1,
      sub: 'CFM LEAP-CLASS • 11:1 BYPASS RATIO • 40:1 OPR • 120.6 KN THRUST',
      az0: -42, az1: -18, el0: 18, el1: 14, dist0: 13.5, dist1: 11.8, fov: 40,
      target: [0, 0.1, 0],
      meterLabel: 'THRUST', meterUnit: 'KN', meterMax: 130
    },
    {
      id: 2, start: bt(3, 1), end: bt(5, 1), // 3.750 - 7.500
      headline: ['11:1 BYPASS', 'AIRFLOW', 'SPLIT'],
      accentIdx: 1,
      sub: '91.7% COLD BYPASS STREAM • 8.3% CORE GAS GENERATOR',
      az0: -18, az1: 12, el0: 14, el1: 10, dist0: 11.8, dist1: 11.2, fov: 40,
      target: [0.2, 0.1, 0],
      meterLabel: 'BYPASS', meterUnit: ':1', meterMax: 12
    },
    {
      id: 3, start: bt(5, 1), end: bt(8, 1), // 7.500 - 13.125
      headline: ['SWEPT', 'TITANIUM', 'FAN'],
      accentIdx: 1,
      sub: '18 WIDE-CHORD BLADES • 1.98 M DIAMETER • EXPLODED CAD ASSEMBLY',
      az0: 12, az1: -34, el0: 10, el1: 16, dist0: 11.2, dist1: 9.6, fov: 38,
      target: [-2.4, 0.1, 0],
      meterLabel: 'N1 RPM', meterUnit: 'RPM', meterMax: 4200
    },
    {
      id: 4, start: bt(8, 1), end: bt(10, 1), // 13.125 - 16.875
      headline: ['40:1 AXIAL', 'COMPRESSOR', 'STAGES'],
      accentIdx: 1,
      sub: '3-STAGE LPC + 10-STAGE HPC • PRESSURE RISES 40X TO 4.0 MPA',
      az0: -34, az1: -8, el0: 16, el1: 18, dist0: 9.6, dist1: 8.6, fov: 36,
      target: [-0.8, 0.1, 0],
      meterLabel: 'OPR', meterUnit: ':1', meterMax: 45
    },
    {
      id: 5, start: bt(10, 1), end: bt(13, 1), // 16.875 - 22.500
      headline: ['CONCENTRIC', 'TWIN', 'SPOOLS'],
      accentIdx: 1,
      sub: 'INNER N1 SHAFT (3,894 RPM) • OUTER N2 SHAFT (16,650 RPM • 4.28X)',
      az0: -8, az1: 28, el0: 18, el1: 22, dist0: 8.6, dist1: 9.2, fov: 36,
      target: [0.2, 0.1, 0],
      meterLabel: 'N2 RPM', meterUnit: 'RPM', meterMax: 18000
    },
    {
      id: 6, start: bt(13, 1), end: bt(16, 1), // 22.500 - 28.125
      headline: ['ANNULAR', 'COMBUSTOR', '1,650 K'],
      accentIdx: 2,
      sub: '18 FUEL SWIRL NOZZLES • CONSTANT-PRESSURE BRAYTON IGNITION',
      az0: 28, az1: -22, el0: 22, el1: 16, dist0: 9.2, dist1: 8.2, fov: 36,
      target: [0.85, 0.1, 0],
      meterLabel: 'TEMP', meterUnit: 'K', meterMax: 1800
    },
    {
      id: 7, start: bt(16, 1), end: bt(18, 1), // 28.125 - 31.875
      headline: ['HP', 'TURBINE', 'EXTRACTION'],
      accentIdx: 1,
      sub: '2-STAGE HPT • DRIVES 10-STAGE HPC VIA OUTER N2 SPOOL',
      az0: -22, az1: 18, el0: 16, el1: 14, dist0: 8.2, dist1: 8.0, fov: 36,
      target: [1.55, 0.1, 0],
      meterLabel: 'HPT', meterUnit: 'MW', meterMax: 45
    },
    {
      id: 8, start: bt(18, 1), end: bt(20, 1), // 31.875 - 35.625
      headline: ['LP', 'TURBINE', 'DRIVE'],
      accentIdx: 1,
      sub: '5-STAGE LPT • EXPANDS CORE GAS TO DRIVE FRONT FAN VIA N1',
      az0: 18, az1: 42, el0: 14, el1: 16, dist0: 8.0, dist1: 8.6, fov: 36,
      target: [2.25, 0.1, 0],
      meterLabel: 'LPT', meterUnit: 'MW', meterMax: 55
    },
    {
      id: 9, start: bt(20, 1), end: bt(23, 1), // 35.625 - 41.250
      headline: ['FULL', 'EXPLODED', 'TEARDOWN'],
      accentIdx: 1,
      sub: 'GSAP AXIAL SEPARATION • ALL 7 COLOR-CODED CAD SUB-ASSEMBLIES',
      az0: 42, az1: -28, el0: 16, el1: 20, dist0: 12.6, dist1: 13.8, fov: 42,
      target: [0.1, 0.15, 0],
      meterLabel: 'STAGES', meterUnit: 'QTY', meterMax: 20
    },
    {
      id: 10, start: bt(23, 1), end: bt(26, 1), // 41.250 - 46.875
      headline: ['CHEVRON', 'EXHAUST', 'MIXER'],
      accentIdx: 0,
      sub: 'SCALLOPED NOZZLE MIXES CORE + BYPASS • -14 DB JET NOISE',
      az0: 132, az1: 158, el0: 14, el1: 18, dist0: 9.8, dist1: 9.0, fov: 38,
      target: [2.3, 0.1, 0],
      meterLabel: 'EXH VEL', meterUnit: 'M/S', meterMax: 600
    },
    {
      id: 11, start: bt(26, 1), end: bt(29, 1), // 46.875 - 52.500
      headline: ['THRUST', 'REVERSER', 'CASCADES'],
      accentIdx: 1,
      sub: 'TRANSLATING COWL SLIDES AFT • DEFLECTOR VANES REDIRECT BYPASS',
      az0: 158, az1: -36, el0: 18, el1: 15, dist0: 9.8, dist1: 10.6, fov: 40,
      target: [0.0, 0.1, 0],
      meterLabel: 'REV', meterUnit: 'KN', meterMax: 70
    },
    {
      id: 12, start: bt(29, 1), end: bt(31, 1), // 52.500 - 56.250
      headline: ['MAX', 'TAKEOFF', 'POWER'],
      accentIdx: 1,
      sub: '100% N1 + N2 SYNCHRONIZED • 120.6 KN NET PROPULSION',
      az0: -36, az1: -12, el0: 15, el1: 12, dist0: 10.6, dist1: 11.4, fov: 40,
      target: [0.0, 0.1, 0],
      meterLabel: 'THRUST', meterUnit: 'KN', meterMax: 130
    },
    {
      id: 13, start: bt(31, 1), end: bt(33, 1), // 56.250 - 60.000
      headline: ['BRAYTON', 'CYCLE', 'VERIFIED'],
      accentIdx: 2,
      sub: 'SYSTEM LOCKED • CONTINUOUS INTAKE-COMPRESSION-COMBUSTION-EXHAUST',
      az0: -12, az1: -26, el0: 12, el1: 16, dist0: 11.4, dist1: 12.2, fov: 40,
      target: [0.0, 0.1, 0],
      meterLabel: 'THRUST', meterUnit: 'KN', meterMax: 130,
      isEnding: true
    }
  ];

  var SCORE = [
    { bar: 1,  beat: 1, t: bt(1, 1),  scene: 1,  sfx: 'whoosh_cinematic', motionBlur: true },
    { bar: 1,  beat: 3, t: bt(1, 3),  scene: 1,  sfx: 'impact_punch',     motionBlur: false },
    { bar: 2,  beat: 1, t: bt(2, 1),  scene: 1,  sfx: 'cad_latch',        motionBlur: false },
    { bar: 2,  beat: 4, t: bt(2, 4),  scene: 1,  sfx: 'riser_fast',       motionBlur: false },
    { bar: 3,  beat: 1, t: bt(3, 1),  scene: 2,  sfx: 'bass_boom',        motionBlur: true },
    { bar: 4,  beat: 1, t: bt(4, 1),  scene: 2,  sfx: 'whoosh_snap',      motionBlur: false },
    { bar: 5,  beat: 1, t: bt(5, 1),  scene: 3,  sfx: 'whoosh_cinematic', motionBlur: true },
    { bar: 5,  beat: 3, t: bt(5, 3),  scene: 3,  sfx: 'explode_hit',      motionBlur: false },
    { bar: 6,  beat: 3, t: bt(6, 3),  scene: 3,  sfx: 'cad_latch',        motionBlur: false },
    { bar: 7,  beat: 4, t: bt(7, 4),  scene: 3,  sfx: 'riser_fast',       motionBlur: false },
    { bar: 8,  beat: 1, t: bt(8, 1),  scene: 4,  sfx: 'impact_punch',     motionBlur: true },
    { bar: 9,  beat: 1, t: bt(9, 1),  scene: 4,  sfx: 'servo_sweep',      motionBlur: false },
    { bar: 10, beat: 1, t: bt(10, 1), scene: 5,  sfx: 'bass_boom',        motionBlur: true },
    { bar: 11, beat: 1, t: bt(11, 1), scene: 5,  sfx: 'cad_latch',        motionBlur: false },
    { bar: 12, beat: 3, t: bt(12, 3), scene: 5,  sfx: 'riser_fast',       motionBlur: false },
    { bar: 13, beat: 1, t: bt(13, 1), scene: 6,  sfx: 'ignite_boom',      motionBlur: true },
    { bar: 14, beat: 1, t: bt(14, 1), scene: 6,  sfx: 'whoosh_snap',      motionBlur: false },
    { bar: 15, beat: 3, t: bt(15, 3), scene: 6,  sfx: 'impact_punch',     motionBlur: false },
    { bar: 16, beat: 1, t: bt(16, 1), scene: 7,  sfx: 'whoosh_cinematic', motionBlur: true },
    { bar: 17, beat: 1, t: bt(17, 1), scene: 7,  sfx: 'servo_sweep',      motionBlur: false },
    { bar: 18, beat: 1, t: bt(18, 1), scene: 8,  sfx: 'bass_boom',        motionBlur: true },
    { bar: 19, beat: 3, t: bt(19, 3), scene: 8,  sfx: 'riser_fast',       motionBlur: false },
    { bar: 20, beat: 1, t: bt(20, 1), scene: 9,  sfx: 'explode_hit',      motionBlur: true },
    { bar: 20, beat: 3, t: bt(20, 3), scene: 9,  sfx: 'cad_latch',        motionBlur: false },
    { bar: 21, beat: 3, t: bt(21, 3), scene: 9,  sfx: 'whoosh_snap',      motionBlur: false },
    { bar: 22, beat: 4, t: bt(22, 4), scene: 9,  sfx: 'riser_fast',       motionBlur: false },
    { bar: 23, beat: 1, t: bt(23, 1), scene: 10, sfx: 'whoosh_cinematic', motionBlur: true },
    { bar: 24, beat: 3, t: bt(24, 3), scene: 10, sfx: 'impact_punch',     motionBlur: false },
    { bar: 26, beat: 1, t: bt(26, 1), scene: 11, sfx: 'servo_sweep',      motionBlur: true },
    { bar: 26, beat: 3, t: bt(26, 3), scene: 11, sfx: 'cad_latch',        motionBlur: false },
    { bar: 28, beat: 3, t: bt(28, 3), scene: 11, sfx: 'riser_fast',       motionBlur: false },
    { bar: 29, beat: 1, t: bt(29, 1), scene: 12, sfx: 'bass_boom',        motionBlur: true },
    { bar: 30, beat: 1, t: bt(30, 1), scene: 12, sfx: 'impact_punch',     motionBlur: false },
    { bar: 31, beat: 1, t: bt(31, 1), scene: 13, sfx: 'lock_chime',       motionBlur: true }
  ];

  window.PROJECT_SCORE = {
    BPM: BPM,
    BEAT_SEC: BEAT_SEC,
    BAR_SEC: BAR_SEC,
    SCENES: SCENES,
    SCORE: SCORE
  };
})();
