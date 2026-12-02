// helicopter_works_score.js — SINGLE SOURCE OF TRUTH for 128 BPM Beat-Sync Montage
// Both helicopter_works_react.js AND gen_audio_helicopter_works.py derive ALL
// scene cuts, beat pulses, motion blur flashes, kicks, snares, and SFX from this file.
(function () {
  var BPM = 128;
  var BEAT_SEC = 60.0 / BPM;     // 0.46875 s
  var BAR_SEC = BEAT_SEC * 4.0;  // 1.87500 s  (32 bars = 60.000 s exact)

  function bt(bar, beat) {
    return Number((((bar - 1) * BAR_SEC) + ((beat - 1) * BEAT_SEC)).toFixed(4));
  }

  // 13 Beat-Locked Scenes (aligned to exact 4/4 bar boundaries)
  var SCENES = [
    {
      id: 1, start: bt(1, 1), end: bt(3, 1), // 0.000 - 3.750 (2 bars)
      headline: ['THE', 'GRAVITY', 'MACHINE'],
      accentIdx: 1,
      sub: 'BELL 407GXI • 2,268 KG MTOW • 4-BLADE COMPOSITE ROTOR',
      slowMo: false, split: false,
      fov: 44, dist: 28.5, az0: -38, az1: -20, el0: 18, el1: 18,
      target: [-0.9, 1.35, 0],
      meterLabel: 'LIFT', meterUnit: 'KG', meterMax: 3000
    },
    {
      id: 2, start: bt(3, 1), end: bt(5, 1), // 3.750 - 7.500 (2 bars)
      headline: ['HOVER', 'EQUILIBRIUM', ''],
      accentIdx: 1,
      sub: '413 RPM MAIN ROTOR • 2,268 KG LIFT = WEIGHT',
      slowMo: false, split: false,
      fov: 44, dist: 29.0, az0: -20, az1: 14, el0: 14, el1: 14,
      target: [-0.95, 1.8, 0],
      meterLabel: 'LIFT', meterUnit: 'KG', meterMax: 3000
    },
    {
      id: 3, start: bt(5, 1), end: bt(8, 1), // 7.500 - 13.125 (3 bars)
      headline: ['CAMBERED', 'AIRFOIL', 'LIFT'],
      accentIdx: 1,
      sub: 'NACA/SC1095 +2.1% CAMBER • 10.1 M/S DOWNWASH',
      slowMo: true, split: true, splitMode: 'airfoil',
      fov: 36, dist: 14.0, az0: 14, az1: 26, el0: 18, el1: 20,
      target: [1.6, 2.55, 0],
      microFov: 32, microDist: 3.15, microAz: 0, microEl: 4,
      microTarget: [0.05, 0, 0],
      meterLabel: 'LIFT', meterUnit: 'KG', meterMax: 3000
    },
    {
      id: 4, start: bt(8, 1), end: bt(10, 1), // 13.125 - 16.875 (2 bars)
      headline: ['SWASHPLATE', 'CONTROL', 'HUB'],
      accentIdx: 0,
      sub: 'STATIONARY LOWER RING → ROTATING UPPER RING → PITCH LINKS',
      slowMo: true, split: false,
      fov: 34, dist: 3.6, az0: 26, az1: 65, el0: 20, el1: 20,
      target: [0, 2.35, 0],
      meterLabel: 'LIFT', meterUnit: 'KG', meterMax: 3000
    },
    {
      id: 5, start: bt(10, 1), end: bt(13, 1), // 16.875 - 22.500 (3 bars)
      headline: ['COLLECTIVE', 'LEVER &', 'PITCH'],
      accentIdx: 0,
      sub: 'PILOT LEVER PULL UP → SWASHPLATE RISES → +2,840 KG LIFT',
      slowMo: true, split: true, splitMode: 'cockpit_collective',
      fov: 35, dist: 3.85, az0: 65, az1: 40, el0: 16, el1: 16,
      target: [0, 2.38, 0],
      microFov: 34, microDist: 1.45, microAz: -128, microEl: 22,
      microTarget: [-0.22, 0.25, -0.05],
      meterLabel: 'LIFT', meterUnit: 'KG', meterMax: 3000
    },
    {
      id: 6, start: bt(13, 1), end: bt(16, 1), // 22.500 - 28.125 (3 bars)
      headline: ['CYCLIC', 'JOYSTICK', '90° LAG'],
      accentIdx: 1,
      sub: 'PILOT STICK TILT ±7° → SWASHPLATE TILTS → PRECESSION',
      slowMo: true, split: true, splitMode: 'cockpit_cyclic',
      fov: 35, dist: 4.1, az0: 40, az1: 105, el0: 26, el1: 26,
      target: [0, 2.45, 0],
      microFov: 34, microDist: 1.35, microAz: -145, microEl: 24,
      microTarget: [0.16, 0.28, -0.05],
      meterLabel: 'LIFT', meterUnit: 'KG', meterMax: 3000
    },
    {
      id: 7, start: bt(16, 1), end: bt(18, 1), // 28.125 - 31.875 (2 bars)
      headline: ['FORWARD', 'THRUST', 'VECTOR'],
      accentIdx: 1,
      sub: '7° NOSE-DOWN DISC TILT • LIFT + HORIZONTAL THRUST',
      slowMo: false, split: false,
      fov: 42, dist: 24.5, az0: 105, az1: 72, el0: 15, el1: 15,
      target: [-0.6, 1.7, 0],
      meterLabel: 'LIFT', meterUnit: 'KG', meterMax: 3000
    },
    {
      id: 8, start: bt(18, 1), end: bt(20, 1), // 31.875 - 35.625 (2 bars)
      headline: ["NEWTON'S", 'TORQUE', 'PROBLEM'],
      accentIdx: 1,
      sub: '10,405 N·M REACTION TORQUE • UNCOMPENSATED YAW SPIN',
      slowMo: true, split: false,
      fov: 44, dist: 37.0, az0: 72, az1: 0, el0: 52, el1: 62,
      target: [0.4, 1.5, 0],
      meterLabel: 'TORQUE', meterUnit: 'NM', meterMax: 12000
    },
    {
      id: 9, start: bt(20, 1), end: bt(23, 1), // 35.625 - 41.250 (3 bars)
      headline: ['TAIL ROTOR', '& PEDAL', 'CONTROL'],
      accentIdx: 1,
      sub: 'ANTI-TORQUE PEDALS → 2,395 RPM TAIL ROTOR • 1,601 N THRUST',
      slowMo: true, split: true, splitMode: 'cockpit_pedals',
      fov: 34, dist: 6.5, az0: 35, az1: -25, el0: 12, el1: 12,
      target: [-6.2, 1.75, 0.45],
      microFov: 32, microDist: 1.25, microAz: 155, microEl: 28,
      microTarget: [0.16, 0.12, -0.30],
      meterLabel: 'THRUST', meterUnit: 'N', meterMax: 2400
    },
    {
      id: 10, start: bt(23, 1), end: bt(26, 1), // 41.250 - 46.875 (3 bars)
      headline: ['TURBOSHAFT', 'BRAYTON', 'CYCLE'],
      accentIdx: 1,
      sub: 'M250-C47 • 9.2:1 OPR • 779°C MGT • N1 51,000 RPM',
      slowMo: true, split: true, splitMode: 'turbine',
      fov: 34, dist: 3.4, az0: -25, az1: 18, el0: 14, el1: 14,
      target: [-1.35, 2.05, 0],
      microFov: 34, microDist: 2.45, microAz: 48, microEl: 22,
      microTarget: [-1.45, 1.92, 0],
      meterLabel: 'MGT', meterUnit: '°C', meterMax: 1000
    },
    {
      id: 11, start: bt(26, 1), end: bt(29, 1), // 46.875 - 52.500 (3 bars)
      headline: ['90° BEVEL &', 'PLANETARY', 'MGB'],
      accentIdx: 1,
      sub: '19T→65T BEVEL (3.42:1) + PLANETARY (4.47:1) = 15.3:1',
      slowMo: true, split: false,
      fov: 34, dist: 4.2, az0: 18, az1: 55, el0: 32, el1: 34,
      target: [0, 1.92, 0],
      meterLabel: 'TORQUE', meterUnit: 'NM', meterMax: 12000
    },
    {
      id: 12, start: bt(29, 1), end: bt(31, 1), // 52.500 - 56.250 (2 bars)
      headline: ['ALL CONTROLS', 'IN SYNC', ''],
      accentIdx: 1,
      sub: 'LEVER + JOYSTICK + PEDALS + TURBINE • 2,610 KG CLIMB',
      slowMo: false, split: false,
      fov: 44, dist: 27.0, dist1: 29.5, az0: 55, az1: 8, el0: 16, el1: 20,
      target: [-0.8, 2.0, 0],
      meterLabel: 'LIFT', meterUnit: 'KG', meterMax: 3000
    },
    {
      id: 13, start: bt(31, 1), end: 60.0, // 56.250 - 60.000 (2 bars — FINISHED ENDING)
      headline: ['FLIGHT', 'SYSTEM', 'LOCKED'],
      accentIdx: 2,
      sub: '413 RPM • 12.5° COLLECTIVE • BALANCED FLIGHT COMPLETE',
      slowMo: false, split: false,
      fov: 43, dist: 29.5, dist1: 31.8, az0: 8, az1: -28, el0: 20, el1: 22,
      target: [-0.9, 1.85, 0],
      meterLabel: 'LIFT', meterUnit: 'KG', meterMax: 3000,
      isEnding: true
    }
  ];

  // Shared SCORE beat events (scene cuts + mid-bar accents + finale resolve)
  var SCORE = [
    { bar: 1,  beat: 1, t: bt(1, 1),  scene: 1,  sfx: 'whoosh_cinematic', motionBlur: true  },
    { bar: 1,  beat: 3, t: bt(1, 3),  scene: 1,  sfx: 'bass_boom',        motionBlur: true  },
    { bar: 3,  beat: 1, t: bt(3, 1),  scene: 2,  sfx: 'whoosh_snap',      motionBlur: true  },
    { bar: 5,  beat: 1, t: bt(5, 1),  scene: 3,  sfx: 'bass_boom',        motionBlur: true  },
    { bar: 8,  beat: 1, t: bt(8, 1),  scene: 4,  sfx: 'mechanical_clunk', motionBlur: true  },
    { bar: 10, beat: 1, t: bt(10, 1), scene: 5,  sfx: 'whoosh_snap',      motionBlur: true  },
    { bar: 13, beat: 1, t: bt(13, 1), scene: 6,  sfx: 'bass_boom',        motionBlur: true  },
    { bar: 16, beat: 1, t: bt(16, 1), scene: 7,  sfx: 'whoosh_cinematic', motionBlur: true  },
    { bar: 18, beat: 1, t: bt(18, 1), scene: 8,  sfx: 'bass_boom',        motionBlur: true  },
    { bar: 20, beat: 1, t: bt(20, 1), scene: 9,  sfx: 'whoosh_snap',      motionBlur: true  },
    { bar: 23, beat: 1, t: bt(23, 1), scene: 10, sfx: 'bass_boom',        motionBlur: true  },
    { bar: 26, beat: 1, t: bt(26, 1), scene: 11, sfx: 'mechanical_clunk', motionBlur: true  },
    { bar: 29, beat: 1, t: bt(29, 1), scene: 12, sfx: 'whoosh_cinematic', motionBlur: true  },
    { bar: 31, beat: 1, t: bt(31, 1), scene: 13, sfx: 'bass_boom',        motionBlur: true  },
    { bar: 32, beat: 1, t: bt(32, 1), scene: 13, sfx: 'finale_resolve',   motionBlur: false }
  ];

  window.HELI_SCORE = {
    BPM: BPM,
    BEAT_SEC: BEAT_SEC,
    BAR_SEC: BAR_SEC,
    SCENES: SCENES,
    SCORE: SCORE
  };
})();
