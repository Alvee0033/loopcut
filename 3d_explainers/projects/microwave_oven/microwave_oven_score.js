// microwave_oven_score.js — SINGLE SOURCE OF TRUTH for 128 BPM Beat-Sync Montage (30.000s)
// Both microwave_oven_react.js AND gen_audio_microwave_oven.py derive ALL
// scene cuts, beat pulses, motion blur flashes, kicks, snares, and SFX from this file.
(function () {
  var BPM = 128;
  var BEAT_SEC = 60.0 / BPM;     // 0.46875 s
  var BAR_SEC = BEAT_SEC * 4.0;  // 1.87500 s (16 bars = 30.000 s exact)

  function bt(bar, beat) {
    return Number((((bar - 1) * BAR_SEC) + ((beat - 1) * BEAT_SEC)).toFixed(4));
  }

  // 10 Beat-Locked Scenes across 30.000s (16 bars @ 128 BPM)
  // Every scene continuously animates az0->az1, el0->el1, dist0->dist1, fov0->fov1, target0->target1
  var SCENES = [
    {
      id: 1, start: bt(1, 1), end: bt(2, 3), // 0.0000 - 2.8125 (6 beats)
      headline: ['THE 2.45 GHZ', 'MAGNETRON', 'OVEN'],
      accentIdx: 1,
      sub: '1,000W RF OUTPUT • 12.24 CM WAVELENGTH • FARADAY CAVITY',
      slowMo: false, split: false, exploded: false, wireframeShell: false,
      fov0: 44, fov1: 39, dist0: 11.8, dist1: 9.6, az0: -44, az1: -18, el0: 18, el1: 24,
      target0: [0.0, 0.25, 0.0], target1: [0.0, 0.30, 0.0],
      meterLabel: 'RF POWER', meterUnit: 'W', meterMax: 1200
    },
    {
      id: 2, start: bt(2, 3), end: bt(4, 1), // 2.8125 - 5.6250 (6 beats)
      headline: ['EXPLODED', 'CHASSIS', 'DISMANTLE'],
      accentIdx: 1,
      sub: 'HV TRANSFORMER • MAGNETRON • WAVEGUIDE • TURNTABLE DRIVE',
      slowMo: false, split: false, exploded: true, wireframeShell: true,
      fov0: 42, fov1: 44, dist0: 10.6, dist1: 12.2, az0: -18, az1: 26, el0: 24, el1: 30,
      target0: [0.0, 0.30, 0.0], target1: [0.15, 0.35, 0.0],
      meterLabel: 'DISMANTLE', meterUnit: '%', meterMax: 100
    },
    {
      id: 3, start: bt(4, 1), end: bt(5, 3), // 5.6250 - 8.4375 (6 beats)
      headline: ['4,000V DC', 'VOLTAGE', 'DOUBLER'],
      accentIdx: 0,
      sub: '120V AC → 2,100V STEP-UP → CAPACITOR + DIODE PULSE',
      slowMo: true, split: true, splitMode: 'hv_doubler', exploded: true, wireframeShell: true,
      fov0: 36, fov1: 34, dist0: 7.4, dist1: 6.2, az0: 26, az1: 52, el0: 22, el1: 16,
      target0: [1.55, -0.35, -0.2], target1: [1.65, -0.30, -0.1],
      microFov: 32, microDist: 2.35, microAz: 36, microEl: 18,
      microTarget: [0.0, 0.0, 0.0],
      meterLabel: 'CATHODE V', meterUnit: 'V', meterMax: 4500
    },
    {
      id: 4, start: bt(5, 3), end: bt(7, 1), // 8.4375 - 11.2500 (6 beats)
      headline: ['CAVITY', 'MAGNETRON', 'ASSEMBLY'],
      accentIdx: 1,
      sub: 'DUAL 0.18T FERRITE MAGNETS • 8-VANE COPPER ANODE BLOCK',
      slowMo: true, split: true, splitMode: 'magnetron_cutaway', exploded: true, wireframeShell: true,
      fov0: 34, fov1: 32, dist0: 5.8, dist1: 4.9, az0: 52, az1: 88, el0: 16, el1: 24,
      target0: [1.55, 0.95, 0.0], target1: [1.55, 1.05, 0.0],
      microFov: 30, microDist: 2.15, microAz: -24, microEl: 26,
      microTarget: [0.0, 0.0, 0.0],
      meterLabel: 'B-FIELD', meterUnit: 'MT', meterMax: 250
    },
    {
      id: 5, start: bt(7, 1), end: bt(9, 1), // 11.2500 - 15.0000 (8 beats)
      headline: ['LORENTZ', 'ELECTRON', 'SPOKES'],
      accentIdx: 1,
      sub: '1,800K CATHODE EMISSION → F = q(E + v×B) → 2.45 GHZ RF',
      slowMo: true, split: true, splitMode: 'electron_spokes', exploded: true, wireframeShell: true,
      fov0: 32, fov1: 30, dist0: 4.8, dist1: 4.2, az0: 88, az1: 122, el0: 24, el1: 36,
      target0: [1.55, 1.05, 0.0], target1: [1.55, 1.05, 0.0],
      microFov: 28, microDist: 1.85, microAz: 15, microEl: 72,
      microTarget: [0.0, 0.0, 0.0],
      meterLabel: 'FREQUENCY', meterUnit: 'MHZ', meterMax: 2600
    },
    {
      id: 6, start: bt(9, 1), end: bt(10, 3), // 15.0000 - 17.8125 (6 beats)
      headline: ['TE10', 'WAVEGUIDE', 'INJECTION'],
      accentIdx: 1,
      sub: 'RF ANTENNA → WR-340 DUCT → 12.24 CM STANDING WAVES',
      slowMo: false, split: false, exploded: true, wireframeShell: true,
      fov0: 38, fov1: 35, dist0: 8.4, dist1: 7.0, az0: 122, az1: 162, el0: 26, el1: 18,
      target0: [0.65, 0.95, 0.0], target1: [0.15, 0.85, 0.0],
      meterLabel: 'RF POWER', meterUnit: 'W', meterMax: 1200
    },
    {
      id: 7, start: bt(10, 3), end: bt(12, 1), // 17.8125 - 20.6250 (6 beats)
      headline: ['MODE STIRRER', '& TURNTABLE', 'DRIVE'],
      accentIdx: 1,
      sub: '5.5 RPM SYNCHRONOUS GEAR TRAIN • ELIMINATES λ/2 COLD SPOTS',
      slowMo: true, split: true, splitMode: 'turntable_gear', exploded: false, wireframeShell: true,
      fov0: 36, fov1: 34, dist0: 7.4, dist1: 6.4, az0: -165, az1: -125, el0: 22, el1: 28,
      target0: [-0.45, 0.15, 0.0], target1: [-0.45, 0.0, 0.0],
      microFov: 30, microDist: 2.1, microAz: -38, microEl: 24,
      microTarget: [0.0, 0.0, 0.0],
      meterLabel: 'TURNTABLE', meterUnit: 'RPM', meterMax: 10
    },
    {
      id: 8, start: bt(12, 1), end: bt(13, 3), // 20.6250 - 23.4375 (6 beats)
      headline: ['DIELECTRIC', 'H2O DIPOLE', 'FRICTION'],
      accentIdx: 1,
      sub: '4.9 BILLION FLIPS/SEC • POLAR TORQUE → VOLUMETRIC HEAT',
      slowMo: true, split: true, splitMode: 'water_dipoles', exploded: false, wireframeShell: true,
      fov0: 34, fov1: 31, dist0: 6.2, dist1: 5.2, az0: -125, az1: -85, el0: 20, el1: 14,
      target0: [-0.45, -0.15, 0.1], target1: [-0.45, -0.15, 0.1],
      microFov: 30, microDist: 2.3, microAz: 28, microEl: 16,
      microTarget: [0.0, 0.0, 0.0],
      meterLabel: 'CORE TEMP', meterUnit: 'C', meterMax: 100
    },
    {
      id: 9, start: bt(13, 3), end: bt(15, 1), // 23.4375 - 26.2500 (6 beats)
      headline: ['FARADAY', 'SHIELD &', 'COOLING'],
      accentIdx: 0,
      sub: '1.5 MM DOOR MESH REFLECTS 2.45 GHZ • 2,600 RPM BLOWER',
      slowMo: false, split: false, exploded: true, wireframeShell: false,
      fov0: 40, fov1: 36, dist0: 9.8, dist1: 8.2, az0: -85, az1: -48, el0: 16, el1: 22,
      target0: [0.1, 0.25, 0.4], target1: [0.0, 0.25, 0.1],
      meterLabel: 'AIRFLOW', meterUnit: 'RPM', meterMax: 3000
    },
    {
      id: 10, start: bt(15, 1), end: bt(17, 1), // 26.2500 - 30.0000 (8 beats)
      headline: ['SYSTEM', 'LOCKED &', 'SYNCHRONIZED'],
      accentIdx: 1,
      sub: '2.45 GHZ RF • 4 KV BIAS • DIELECTRIC HEATING VERIFIED',
      slowMo: false, split: false, exploded: false, wireframeShell: false, isEnding: true,
      fov0: 40, fov1: 42, dist0: 8.6, dist1: 10.4, az0: -48, az1: -28, el0: 22, el1: 18,
      target0: [0.0, 0.25, 0.0], target1: [0.0, 0.25, 0.0],
      meterLabel: 'RF POWER', meterUnit: 'W', meterMax: 1200
    }
  ];

  // Beat-locked Score Events (every scene cut + mid-scene kinetic hits & dismantle pulses)
  var SCORE = [
    { bar: 1,  beat: 1, t: bt(1, 1),  scene: 1,  sfx: 'sub_power_on',    motionBlur: false },
    { bar: 1,  beat: 3, t: bt(1, 3),  scene: 1,  sfx: 'whoosh_in',       motionBlur: true  },
    { bar: 2,  beat: 3, t: bt(2, 3),  scene: 2,  sfx: 'dismantle_explode', motionBlur: true },
    { bar: 3,  beat: 3, t: bt(3, 3),  scene: 2,  sfx: 'servo_slide',     motionBlur: false },
    { bar: 4,  beat: 1, t: bt(4, 1),  scene: 3,  sfx: 'split_snap',      motionBlur: true  },
    { bar: 4,  beat: 3, t: bt(4, 3),  scene: 3,  sfx: 'hv_arc_charge',   motionBlur: false },
    { bar: 5,  beat: 3, t: bt(5, 3),  scene: 4,  sfx: 'dismantle_explode', motionBlur: true },
    { bar: 6,  beat: 3, t: bt(6, 3),  scene: 4,  sfx: 'magnet_clunk',    motionBlur: false },
    { bar: 7,  beat: 1, t: bt(7, 1),  scene: 5,  sfx: 'split_snap',      motionBlur: true  },
    { bar: 8,  beat: 1, t: bt(8, 1),  scene: 5,  sfx: 'rf_osc_pulse',    motionBlur: false },
    { bar: 9,  beat: 1, t: bt(9, 1),  scene: 6,  sfx: 'whoosh_out',      motionBlur: true  },
    { bar: 9,  beat: 3, t: bt(9, 3),  scene: 6,  sfx: 'wave_launch',     motionBlur: false },
    { bar: 10, beat: 3, t: bt(10, 3), scene: 7,  sfx: 'split_snap',      motionBlur: true  },
    { bar: 11, beat: 3, t: bt(11, 3), scene: 7,  sfx: 'gear_mesh_tick',  motionBlur: false },
    { bar: 12, beat: 1, t: bt(12, 1), scene: 8,  sfx: 'split_snap',      motionBlur: true  },
    { bar: 12, beat: 3, t: bt(12, 3), scene: 8,  sfx: 'dipole_surge',    motionBlur: false },
    { bar: 13, beat: 3, t: bt(13, 3), scene: 9,  sfx: 'whoosh_out',      motionBlur: true  },
    { bar: 14, beat: 3, t: bt(14, 3), scene: 9,  sfx: 'fan_air_burst',   motionBlur: false },
    { bar: 15, beat: 1, t: bt(15, 1), scene: 10, sfx: 'reassemble_lock', motionBlur: true  },
    { bar: 16, beat: 1, t: bt(16, 1), scene: 10, sfx: 'system_chime',    motionBlur: false }
  ];

  window.PROJECT_SCORE = {
    BPM: BPM,
    BEAT_SEC: BEAT_SEC,
    BAR_SEC: BAR_SEC,
    DURATION: 30.0,
    SCENES: SCENES,
    SCORE: SCORE
  };
})();
