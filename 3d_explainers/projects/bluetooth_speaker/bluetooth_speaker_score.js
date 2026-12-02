// bluetooth_speaker_score.js — SINGLE SOURCE OF TRUTH for 128 BPM Beat-Sync Montage (30.000s / 10 Scenes)
// Both bluetooth_speaker_react.js AND gen_audio_bluetooth_speaker.py derive ALL
// scene cuts, beat pulses, motion blur flashes, kicks, snares, and SFX from this file.
(function () {
  var BPM = 128;
  var BEAT_SEC = 60.0 / BPM;     // 0.46875 s
  var BAR_SEC = BEAT_SEC * 4.0;  // 1.87500 s  (16 bars = 64 beats = 30.000 s exact)

  function bt(bar, beat) {
    return Number((((bar - 1) * BAR_SEC) + ((beat - 1) * BEAT_SEC)).toFixed(4));
  }

  // 10 Beat-Locked Scenes across 30.000s (16 bars @ 128 BPM)
  // Camera framing rule: dist = 1.8x-2.8x bounding radius (fov 42-50), hero inside x=80..1000, y=400..1440.
  // Split viewports: 5/10 scenes (50% >= 40%) with bottom-up Y scissor/viewport & microDist >=15% margin.
  // Exploded dismantle: 7/10 scenes (70% >= 50%) with physical sub-assembly separation & translucent housings.
  var SCENES = [
    {
      id: 1, start: bt(1, 1), end: bt(3, 1), // 0.0000 - 3.7500 (8 beats / 2.0 bars = 3.750s)
      name: 'hero_bluetooth_speaker',
      headline: ['WIRELESS', 'ACOUSTIC', 'ENGINE'],
      accentIdx: 1,
      sub: '2.4 GHZ BLE • 40W CLASS-D • 52MM FULL-RANGE + PASSIVE RADIATOR',
      slowMo: false, split: false, explodedDismantle: false,
      fov: 44, dist: 5.2, dist1: 4.8, az0: -38, az1: 12, el0: 16, el1: 20,
      target: [0, 0.15, 0],
      meterLabel: 'OUTPUT', meterUnit: 'DB', meterMax: 105
    },
    {
      id: 2, start: bt(3, 1), end: bt(4, 3), // 3.7500 - 6.5625 (6 beats / 1.5 bars = 2.8125s)
      name: 'enclosure_dismantle',
      headline: ['EXPLODED', 'CHASSIS', 'DISMANTLE'],
      accentIdx: 0,
      sub: 'IP67 ACOUSTIC SHELL • 5 CORE SUB-ASSEMBLIES • SEALED CAVITY',
      slowMo: false, split: false, explodedDismantle: true,
      fov: 46, dist: 6.4, dist1: 6.8, az0: 12, az1: 52, el0: 20, el1: 26,
      target: [0, 0.1, 0],
      meterLabel: 'SEAL', meterUnit: 'IP', meterMax: 67
    },
    {
      id: 3, start: bt(4, 3), end: bt(6, 1), // 6.5625 - 9.3750 (6 beats / 1.5 bars = 2.8125s)
      name: 'rf_antenna_soc',
      headline: ['2.4 GHZ', 'RF PACKET', 'DECODE'],
      accentIdx: 1,
      sub: 'GFSK / 8DPSK • 79 CHANNELS @ 1,600 HOPS/S • AAC/LDAC 990 KBPS',
      slowMo: true, split: true, splitMode: 'rf_antenna_die', explodedDismantle: true,
      fov: 44, dist: 3.6, dist1: 3.3, az0: -32, az1: 18, el0: 28, el1: 22,
      target: [0, 0.1, 0],
      microFov: 42, microDist: 1.65, microAz: 24, microEl: 34,
      microTarget: [0.35, 0.08, 0.1],
      meterLabel: 'RF HOP', meterUnit: 'HZ', meterMax: 1600
    },
    {
      id: 4, start: bt(6, 1), end: bt(7, 3), // 9.3750 - 12.1875 (6 beats / 1.5 bars = 2.8125s)
      name: 'li_ion_bms_power',
      headline: ['2S LI-ION', 'BMS POWER', 'DELIVERY'],
      accentIdx: 1,
      sub: '7.4V NOMINAL (8.4V MAX) • 2× 18650 3,000 MAH • 18V BOOST RAIL',
      slowMo: false, split: false, explodedDismantle: true,
      fov: 45, dist: 3.9, dist1: 3.5, az0: 25, az1: -22, el0: 22, el1: 16,
      target: [0, 0.05, 0],
      meterLabel: 'BUS', meterUnit: 'V', meterMax: 20
    },
    {
      id: 5, start: bt(7, 3), end: bt(9, 1), // 12.1875 - 15.0000 (6 beats / 1.5 bars = 2.8125s)
      name: 'dsp_class_d_amp',
      headline: ['DSP &', 'CLASS-D', 'PWM AMP'],
      accentIdx: 1,
      sub: '48 KHZ/24-BIT DSP • 400 KHZ PWM SWITCHING • >90% EFFICIENCY',
      slowMo: true, split: true, splitMode: 'pwm_mosfet_lc', explodedDismantle: true,
      fov: 44, dist: 3.7, dist1: 3.4, az0: -28, az1: 24, el0: 26, el1: 20,
      target: [0, 0.05, 0],
      microFov: 42, microDist: 1.75, microAz: -18, microEl: 32,
      microTarget: [0.15, 0.06, 0],
      meterLabel: 'EFF', meterUnit: '%', meterMax: 100
    },
    {
      id: 6, start: bt(9, 1), end: bt(10, 3), // 15.0000 - 17.8125 (6 beats / 1.5 bars = 2.8125s)
      name: 'neodymium_voice_coil',
      headline: ['NEODYMIUM', 'LORENTZ', 'MOTOR'],
      accentIdx: 1,
      sub: 'N52 MAGNET (1.35 T) • F = B·L·I • 4 OHM COPPER-CLAD COIL',
      slowMo: true, split: true, splitMode: 'coil_flux_gap', explodedDismantle: true,
      fov: 43, dist: 3.8, dist1: 3.4, az0: -40, az1: 15, el0: 14, el1: 22,
      target: [0, 0.1, 0],
      microFov: 42, microDist: 1.55, microAz: 0, microEl: 8,
      microTarget: [0, 0.18, 0],
      meterLabel: 'FORCE', meterUnit: 'N', meterMax: 25
    },
    {
      id: 7, start: bt(10, 3), end: bt(12, 1), // 17.8125 - 20.6250 (6 beats / 1.5 bars = 2.8125s)
      name: 'cone_spider_suspension',
      headline: ['SPIDER &', 'CONE', 'EXCURSION'],
      accentIdx: 2,
      sub: 'NOMEX SPIDER + BUTYL SURROUND • ±5.5 MM XMAX • FS = 68 HZ',
      slowMo: true, split: true, splitMode: 'surround_spider_flex', explodedDismantle: false,
      fov: 44, dist: 3.9, dist1: 3.6, az0: 20, az1: -30, el0: 18, el1: 12,
      target: [0, 0.1, 0],
      microFov: 42, microDist: 1.65, microAz: 35, microEl: 12,
      microTarget: [0.35, 0.05, 0],
      meterLabel: 'XMAX', meterUnit: 'MM', meterMax: 8
    },
    {
      id: 8, start: bt(12, 1), end: bt(13, 3), // 20.6250 - 23.4375 (6 beats / 1.5 bars = 2.8125s)
      name: 'passive_radiator_cavity',
      headline: ['PASSIVE', 'RADIATOR', 'RESONANCE'],
      accentIdx: 0,
      sub: '0.52 L SEALED VOLUME • HELMHOLTZ TUNING FB = 58 HZ • +6 DB BASS',
      slowMo: true, split: true, splitMode: 'radiator_air_spring', explodedDismantle: true,
      fov: 46, dist: 5.0, dist1: 4.6, az0: -34, az1: 28, el0: 16, el1: 22,
      target: [0, 0.1, 0],
      microFov: 43, microDist: 2.1, microAz: -12, microEl: 14,
      microTarget: [-0.45, 0.05, 0],
      meterLabel: 'BASS', meterUnit: 'HZ', meterMax: 120
    },
    {
      id: 9, start: bt(13, 3), end: bt(15, 1), // 23.4375 - 26.2500 (6 beats / 1.5 bars = 2.8125s)
      name: 'acoustic_wave_propagation',
      headline: ['PRESSURE', 'WAVES &', '92 DB SPL'],
      accentIdx: 2,
      sub: '343 M/S LONGITUDINAL COMPRESSION • 55 HZ–20 KHZ DISPERSION',
      slowMo: false, split: false, explodedDismantle: false,
      fov: 48, dist: 6.2, dist1: 6.8, az0: 28, az1: -24, el0: 14, el1: 20,
      target: [0.35, 0.15, 0],
      meterLabel: 'SPL', meterUnit: 'DB', meterMax: 105
    },
    {
      id: 10, start: bt(15, 1), end: 30.0, // 26.2500 - 30.0000 (8 beats / 2.0 bars = 3.750s — FINISHED ENDING)
      name: 'full_system_reassembly',
      headline: ['SIGNAL', 'TO SOUND', 'LOCKED'],
      accentIdx: 1,
      sub: '2.4 GHZ RF → 400 KHZ PWM → 1.35 T MOTOR → 92 DB SPL',
      slowMo: false, split: false, explodedDismantle: true,
      fov: 45, dist: 5.6, dist1: 5.0, az0: -24, az1: 32, el0: 20, el1: 16,
      target: [0, 0.15, 0],
      meterLabel: 'SYSTEM', meterUnit: '%', meterMax: 100,
      isEnding: true
    }
  ];

  // Shared SCORE beat events (exact scene cuts + mid-bar accents + finale resolve)
  var SCORE = [
    { bar: 1,  beat: 1, t: bt(1, 1),  scene: 1,  camera: 'orbit_wide',     sfx: 'whoosh_cinematic',  motionBlur: true  },
    { bar: 1,  beat: 3, t: bt(1, 3),  scene: 1,  camera: null,             sfx: 'bass_boom',         motionBlur: true  },
    { bar: 3,  beat: 1, t: bt(3, 1),  scene: 2,  camera: 'dismantle_open', sfx: 'mechanical_clunk',  motionBlur: true  },
    { bar: 4,  beat: 3, t: bt(4, 3),  scene: 3,  camera: 'split_rf',       sfx: 'rf_chirp_pulse',    motionBlur: true  },
    { bar: 6,  beat: 1, t: bt(6, 1),  scene: 4,  camera: 'orbit_bms',      sfx: 'power_surge_snap',  motionBlur: true  },
    { bar: 7,  beat: 3, t: bt(7, 3),  scene: 5,  camera: 'split_pwm',      sfx: 'whoosh_snap',       motionBlur: true  },
    { bar: 9,  beat: 1, t: bt(9, 1),  scene: 6,  camera: 'split_motor',    sfx: 'bass_boom',         motionBlur: true  },
    { bar: 10, beat: 3, t: bt(10, 3), scene: 7,  camera: 'split_cone',     sfx: 'coil_excursion',    motionBlur: true  },
    { bar: 12, beat: 1, t: bt(12, 1), scene: 8,  camera: 'split_radiator', sfx: 'sub_bass_drop',     motionBlur: true  },
    { bar: 13, beat: 3, t: bt(13, 3), scene: 9,  camera: 'wave_sweep',     sfx: 'acoustic_whoosh',   motionBlur: true  },
    { bar: 15, beat: 1, t: bt(15, 1), scene: 10, camera: 'reassemble_in',  sfx: 'mechanical_clunk',  motionBlur: true  },
    { bar: 16, beat: 1, t: bt(16, 1), scene: 10, camera: null,             sfx: 'bass_boom',         motionBlur: false },
    { bar: 16, beat: 4, t: bt(16, 4), scene: 10, camera: null,             sfx: 'finale_resolve',    motionBlur: false }
  ];

  window.BT_SPEAKER_SCORE = {
    BPM: BPM,
    BEAT_SEC: BEAT_SEC,
    BAR_SEC: BAR_SEC,
    SCENES: SCENES,
    SCORE: SCORE
  };
  window.SCORE_CONFIG = window.BT_SPEAKER_SCORE;
})();
