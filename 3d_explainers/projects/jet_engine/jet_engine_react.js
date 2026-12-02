/**
 * How a Jet Engine Works — GE90-115B High-Bypass Turbofan
 * Retro-Technical Cel-Shaded 3D Engineering Studio (60.0s • 12 Scenes • 1080x1920)
 * Three.js r158 + React 18 UMD
 */
(function () {
  'use strict';

  window.TOTAL_DURATION = 60.0;
  var e = React.createElement;

  // ============================================================================
  // 1. MATH, EASING & BEAT-SYNC SCORE (SYNCED 1:1 WITH jet_engine_score.js)
  // ============================================================================
  function clamp(v, a, b) {
    return Math.max(a, Math.min(b, v));
  }

  function lerp(a, b, t) {
    return a + (b - a) * clamp(t, 0, 1);
  }

  function smoothstep(a, b, x) {
    var t = clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  }

  function cubicInOut(t) {
    t = clamp(t, 0, 1);
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  }

  var BPM = 128;
  var BEAT_SEC = 60 / BPM;     // 0.46875s
  var BAR_SEC = BEAT_SEC * 4;  // 1.875s

  var SCORE = [
    // Scene 1: intro_wide (0.000s - 3.750s, Bars 1-2)
    { bar: 1,  beat: 1, t: 0.000,  scene: 'intro_wide',            camera: 'orbit_wide',       sfx: 'whoosh_cinematic',   motionBlur: true  },
    { bar: 1,  beat: 3, t: 0.938,  scene: 'intro_wide',            camera: 'push_in_fan',      sfx: 'bass_boom',          motionBlur: true  },
    { bar: 2,  beat: 1, t: 1.875,  scene: 'intro_wide',            camera: 'orbit_front_34',   sfx: 'turbine_spool',      motionBlur: false },
    // Scene 2: cutaway_split (3.750s - 7.500s, Bars 3-4)
    { bar: 3,  beat: 1, t: 3.750,  scene: 'cutaway_split',         camera: 'orbit_side_cut',   sfx: 'mechanical_clunk',   motionBlur: true  },
    { bar: 4,  beat: 1, t: 5.625,  scene: 'cutaway_split',         camera: 'crane_bypass',     sfx: 'snap',               motionBlur: false },
    // Scene 3: intake_fan (7.500s - 13.125s, Bars 5-7)
    { bar: 5,  beat: 1, t: 7.500,  scene: 'intake_fan',            camera: 'macro_fan_front',  sfx: 'whoosh_snap',        motionBlur: true  },
    { bar: 6,  beat: 1, t: 9.375,  scene: 'intake_fan',            camera: 'orbit_fan_blades', sfx: 'ui_pop',             motionBlur: false },
    { bar: 7,  beat: 1, t: 11.250, scene: 'intake_fan',            camera: 'pan_bypass_duct',  sfx: 'snap',               motionBlur: false },
    // Scene 4: lpc_booster (13.125s - 18.750s, Bars 8-10)
    { bar: 8,  beat: 1, t: 13.125, scene: 'lpc_booster',           camera: 'macro_lpc',        sfx: 'mechanical_clunk',   motionBlur: true  },
    { bar: 9,  beat: 1, t: 15.000, scene: 'lpc_booster',           camera: 'orbit_lpc_stator', sfx: 'ui_pop',             motionBlur: false },
    { bar: 10, beat: 1, t: 16.875, scene: 'lpc_booster',           camera: 'dolly_to_hpc',     sfx: 'whoosh_snap',        motionBlur: false },
    // Scene 5: hpc_compression (18.750s - 24.375s, Bars 11-13)
    { bar: 11, beat: 1, t: 18.750, scene: 'hpc_compression',       camera: 'macro_hpc',        sfx: 'bass_boom',          motionBlur: true  },
    { bar: 12, beat: 1, t: 20.625, scene: 'hpc_compression',       camera: 'orbit_hpc_stages', sfx: 'ui_pop',             motionBlur: false },
    { bar: 13, beat: 1, t: 22.500, scene: 'hpc_compression',       camera: 'crane_hpc_exit',   sfx: 'snap',               motionBlur: false },
    // Scene 6: combustor_ignition (24.375s - 30.000s, Bars 14-16)
    { bar: 14, beat: 1, t: 24.375, scene: 'combustor_ignition',    camera: 'macro_combustor',  sfx: 'ignition_boom',      motionBlur: true  },
    { bar: 15, beat: 1, t: 26.250, scene: 'combustor_ignition',    camera: 'orbit_injectors',  sfx: 'combustor_roar',     motionBlur: false },
    { bar: 16, beat: 1, t: 28.125, scene: 'combustor_ignition',    camera: 'pan_flame_front',  sfx: 'snap',               motionBlur: false },
    // Scene 7: hpt_drive (30.000s - 35.625s, Bars 17-19)
    { bar: 17, beat: 1, t: 30.000, scene: 'hpt_drive',             camera: 'macro_hpt',        sfx: 'bass_boom',          motionBlur: true  },
    { bar: 18, beat: 1, t: 31.875, scene: 'hpt_drive',             camera: 'orbit_hpt_nozzle', sfx: 'ui_pop',             motionBlur: false },
    { bar: 19, beat: 1, t: 33.750, scene: 'hpt_drive',             camera: 'dolly_to_lpt',     sfx: 'whoosh_snap',        motionBlur: false },
    // Scene 8: lpt_expansion (35.625s - 41.250s, Bars 20-22)
    { bar: 20, beat: 1, t: 35.625, scene: 'lpt_expansion',         camera: 'macro_lpt',        sfx: 'mechanical_clunk',   motionBlur: true  },
    { bar: 21, beat: 1, t: 37.500, scene: 'lpt_expansion',         camera: 'orbit_lpt_stages', sfx: 'ui_pop',             motionBlur: false },
    { bar: 22, beat: 1, t: 39.375, scene: 'lpt_expansion',         camera: 'crane_shaft_view', sfx: 'snap',               motionBlur: false },
    // Scene 9: dual_spool_kinematics (41.250s - 46.875s, Bars 23-25)
    { bar: 23, beat: 1, t: 41.250, scene: 'dual_spool_kinematics', camera: 'xray_spools',      sfx: 'bass_boom',          motionBlur: true  },
    { bar: 24, beat: 1, t: 43.125, scene: 'dual_spool_kinematics', camera: 'macro_agb_gears',  sfx: 'mechanical_clunk',   motionBlur: false },
    { bar: 25, beat: 1, t: 45.000, scene: 'dual_spool_kinematics', camera: 'orbit_spools_34',  sfx: 'whoosh_snap',        motionBlur: false },
    // Scene 10: exhaust_thrust (46.875s - 50.625s, Bars 26-27)
    { bar: 26, beat: 1, t: 46.875, scene: 'exhaust_thrust',        camera: 'orbit_rear_nozzle',sfx: 'afterburner_whoosh', motionBlur: true  },
    { bar: 27, beat: 1, t: 48.750, scene: 'exhaust_thrust',        camera: 'pan_thrust_plume', sfx: 'bass_boom',          motionBlur: false },
    // Scene 11: full_power_cycle (50.625s - 56.250s, Bars 28-30)
    { bar: 28, beat: 1, t: 50.625, scene: 'full_power_cycle',      camera: 'orbit_full_flow',  sfx: 'whoosh_cinematic',   motionBlur: true  },
    { bar: 29, beat: 1, t: 52.500, scene: 'full_power_cycle',      camera: 'crane_thermal_map',sfx: 'ui_pop',             motionBlur: false },
    { bar: 30, beat: 1, t: 54.375, scene: 'full_power_cycle',      camera: 'orbit_hero_low',   sfx: 'snap',               motionBlur: false },
    // Scene 12: outro_hero (56.250s - 60.000s, Bars 31-32)
    { bar: 31, beat: 1, t: 56.250, scene: 'outro_hero',            camera: 'pullback_wide',    sfx: 'whoosh_cinematic',   motionBlur: true  },
    { bar: 32, beat: 1, t: 58.125, scene: 'outro_hero',            camera: 'orbit_lock_end',   sfx: 'bass_boom',          motionBlur: false },
    { bar: 32, beat: 3, t: 59.063, scene: 'outro_hero',            camera: null,               sfx: 'snap',               motionBlur: false }
  ];

  var SCENES = [
    {
      id: 1, key: 'intro_wide', start: 0.000, end: 3.750,
      headline: ['GE90-115B', 'TURBOFAN'], accentIdx: 0,
      sub: '513 kN STATIC THRUST • 9.0:1 HIGH-BYPASS ARCHITECTURE',
      slowMo: false, split: false, splitMode: null,
      meterLabel: 'THRUST', meterUnit: 'kN', meterMax: 550,
      assembly: 'full_nacelle'
    },
    {
      id: 2, key: 'cutaway_split', start: 3.750, end: 7.500,
      headline: ['BYPASS', 'CUTAWAY'], accentIdx: 1,
      sub: '90% COLD BYPASS AIRFLOW (1,215 kg/s) • 10% CORE (135 kg/s)',
      slowMo: false, split: false, splitMode: null,
      meterLabel: 'AIRFLOW', meterUnit: 'kg/s', meterMax: 1450,
      assembly: 'full_cutaway'
    },
    {
      id: 3, key: 'intake_fan', start: 7.500, end: 13.125,
      headline: ['CARBON', 'FAN', 'STAGE'], accentIdx: 1,
      sub: '22 SWEPT COMPOSITE BLADES • 48 OGVs • 935 Hz BPF',
      slowMo: true, split: false, splitMode: null,
      meterLabel: 'BYPASS', meterUnit: 'kN', meterMax: 450,
      assembly: 'isolated_fan'
    },
    {
      id: 4, key: 'lpc_booster', start: 13.125, end: 18.750,
      headline: ['LPC', 'BOOSTER'], accentIdx: 0,
      sub: '3-STAGE AXIAL BOOSTER • 54/58/62 BLADES • 3.00 BAR EXIT',
      slowMo: true, split: false, splitMode: null,
      meterLabel: 'PRESS', meterUnit: 'bar', meterMax: 45,
      assembly: 'isolated_lpc'
    },
    {
      id: 5, key: 'hpc_compression', start: 18.750, end: 24.375,
      headline: ['42:1', 'CORE', 'COMPRESSOR'], accentIdx: 0,
      sub: '10 HPC STAGES • PIVOTING VSVs • 890 K / 42.0 BAR',
      slowMo: true, split: false, splitMode: null,
      meterLabel: 'OPR', meterUnit: ':1', meterMax: 45,
      assembly: 'isolated_hpc'
    },
    {
      id: 6, key: 'combustor_ignition', start: 24.375, end: 30.000,
      headline: ['ANNULAR', 'COMBUSTOR'], accentIdx: 1,
      sub: '30 SWIRL INJECTORS (12°) • CONTINUOUS 1,780 K FLAME FRONT',
      slowMo: true, split: true, splitMode: 'combustor_macro',
      meterLabel: 'EGT', meterUnit: 'K', meterMax: 1900,
      assembly: 'isolated_combustor'
    },
    {
      id: 7, key: 'hpt_drive', start: 30.000, end: 35.625,
      headline: ['HIGH-PRESSURE', 'TURBINE'], accentIdx: 0,
      sub: '2 SINGLE-CRYSTAL STAGES • DRIVES N2 CORE AT 10,850 RPM',
      slowMo: true, split: false, splitMode: null,
      meterLabel: 'N2', meterUnit: 'RPM', meterMax: 12000,
      assembly: 'isolated_hpt'
    },
    {
      id: 8, key: 'lpt_expansion', start: 35.625, end: 41.250,
      headline: ['LOW-PRESSURE', 'TURBINE'], accentIdx: 0,
      sub: '6 EXPANSION STAGES • 80→108 BLADES • DRIVES FRONT FAN',
      slowMo: true, split: false, splitMode: null,
      meterLabel: 'POWER', meterUnit: 'MW', meterMax: 85,
      assembly: 'isolated_lpt'
    },
    {
      id: 9, key: 'dual_spool_kinematics', start: 41.250, end: 46.875,
      headline: ['DUAL-SPOOL', 'GEARBOX'], accentIdx: 1,
      sub: 'N2:N1 = 4.255:1 • AGB INVERSE SPUR MESH (+30 / -45 / +20T)',
      slowMo: true, split: true, splitMode: 'agb_gears',
      meterLabel: 'RATIO', meterUnit: ':1', meterMax: 5.0,
      assembly: 'isolated_spools_agb'
    },
    {
      id: 10, key: 'exhaust_thrust', start: 46.875, end: 50.625,
      headline: ['REACTION', 'EXHAUST'], accentIdx: 1,
      sub: 'COLD BYPASS + HOT CORE (540 m/s) • CHEVRON MIXER NOZZLE',
      slowMo: false, split: false, splitMode: null,
      meterLabel: 'THRUST', meterUnit: 'kN', meterMax: 550,
      assembly: 'full_cutaway'
    },
    {
      id: 11, key: 'full_power_cycle', start: 50.625, end: 56.250,
      headline: ['BRAYTON', 'THERMAL', 'CYCLE'], accentIdx: 1,
      sub: '288 K INTAKE → 42:1 COMPRESSION → 1,780 K → 513 kN THRUST',
      slowMo: false, split: false, splitMode: null,
      meterLabel: 'THRUST', meterUnit: 'kN', meterMax: 550,
      assembly: 'full_cutaway'
    },
    {
      id: 12, key: 'outro_hero', start: 56.250, end: 60.000,
      headline: ['SUCK', 'SQUEEZE', 'BANG', 'BLOW'], accentIdx: 2,
      sub: 'GENERAL ELECTRIC GE90-115B • FULL-POWER TAKEOFF LOCKED',
      slowMo: false, split: false, splitMode: null,
      meterLabel: 'THRUST', meterUnit: 'kN', meterMax: 550,
      assembly: 'full_nacelle',
      isEnding: true
    }
  ];

  // Camera presets mapped from SCORE[n].camera — all clamped to safe viewport band
  // Engine spans x in [-3.64, +3.64], R_max = 1.75; FOV = 42 deg, aspect = 0.5625
  // lookAt.y = -0.15 keeps hero centered in y=390..1460 band
  var CAM_PRESETS = {
    orbit_wide:        { pos: [11.5, 4.4, 17.5],  tgt: [0.0, -0.15, 0.0] },
    push_in_fan:       { pos: [-9.2, 2.2, 10.6],  tgt: [-1.4, -0.15, 0.0] },
    orbit_front_34:    { pos: [-10.5, 3.4, 12.6], tgt: [-0.4, -0.15, 0.0] },

    orbit_side_cut:    { pos: [1.8, 3.8, 22.0],   tgt: [0.45, -0.15, 0.0] },
    crane_bypass:      { pos: [-4.2, 5.4, 19.8],  tgt: [0.45, -0.15, 0.0] },

    macro_fan_front:   { pos: [-7.8, 1.4, 7.8],   tgt: [-2.3, -0.10, 0.0] },
    orbit_fan_blades:  { pos: [-6.4, 2.2, 7.6],   tgt: [-2.2, -0.10, 0.0] },
    pan_bypass_duct:   { pos: [-2.8, 2.8, 12.0],  tgt: [-1.5, -0.10, 0.0] },

    macro_lpc:         { pos: [-4.0, 1.8, 8.6],   tgt: [-1.45, -0.10, 0.0] },
    orbit_lpc_stator:  { pos: [-2.2, 2.4, 8.4],   tgt: [-1.35, -0.10, 0.0] },
    dolly_to_hpc:      { pos: [-0.2, 1.9, 8.4],   tgt: [-0.55, -0.10, 0.0] },

    macro_hpc:         { pos: [0.2, 1.8, 9.6],    tgt: [0.05, -0.10, 0.0] },
    orbit_hpc_stages:  { pos: [1.4, 2.5, 9.2],    tgt: [0.05, -0.10, 0.0] },
    crane_hpc_exit:    { pos: [2.0, 2.8, 9.8],    tgt: [0.15, -0.10, 0.0] },

    macro_combustor:   { pos: [1.0, 1.4, 7.3],    tgt: [0.75, -0.10, 0.0] },
    orbit_injectors:   { pos: [-1.4, 1.9, 7.2],   tgt: [0.75, -0.10, 0.0] },
    pan_flame_front:   { pos: [2.6, 1.8, 8.0],    tgt: [0.85, -0.10, 0.0] },

    macro_hpt:         { pos: [1.8, 1.5, 7.6],    tgt: [1.45, -0.10, 0.0] },
    orbit_hpt_nozzle:  { pos: [3.4, 2.0, 7.1],    tgt: [1.45, -0.10, 0.0] },
    dolly_to_lpt:      { pos: [3.8, 2.2, 8.6],    tgt: [1.95, -0.10, 0.0] },

    macro_lpt:         { pos: [2.8, 1.8, 8.8],    tgt: [2.25, -0.10, 0.0] },
    orbit_lpt_stages:  { pos: [4.8, 2.6, 8.4],    tgt: [2.25, -0.10, 0.0] },
    crane_shaft_view:  { pos: [0.8, 4.4, 11.8],   tgt: [0.5, -0.10, 0.0] },

    xray_spools:       { pos: [0.0, 2.6, 13.2],   tgt: [0.2, -0.10, 0.0] },
    macro_agb_gears:   { pos: [-1.4, -1.8, 8.2],  tgt: [0.35, -0.85, 0.0] },
    orbit_spools_34:   { pos: [4.2, 3.0, 13.6],   tgt: [0.35, -0.10, 0.0] },

    orbit_rear_nozzle: { pos: [11.2, 3.0, 14.2],  tgt: [0.85, -0.15, 0.0] },
    pan_thrust_plume:  { pos: [8.8, 3.2, 16.4],   tgt: [1.10, -0.15, 0.0] },

    orbit_full_flow:   { pos: [-4.2, 4.4, 21.2],  tgt: [0.45, -0.15, 0.0] },
    crane_thermal_map: { pos: [3.6, 5.6, 20.4],   tgt: [0.45, -0.15, 0.0] },
    orbit_hero_low:    { pos: [-8.5, 2.0, 17.8],  tgt: [0.35, -0.15, 0.0] },

    pullback_wide:     { pos: [-9.8, 4.4, 20.4],  tgt: [0.35, -0.15, 0.0] },
    orbit_lock_end:    { pos: [-10.8, 4.0, 20.8], tgt: [0.35, -0.15, 0.0] }
  };

  function getBeatSyncState(t) {
    var beatIdx = Math.floor(t / BEAT_SEC);
    var beatPhase = (t % BEAT_SEC) / BEAT_SEC;
    var beatPulse = Math.exp(-6.5 * beatPhase);
    var motionBlurPx = 0;
    for (var i = 0; i < SCORE.length; i++) {
      var ev = SCORE[i];
      if (ev.motionBlur) {
        var dt = Math.abs(t - ev.t);
        if (dt <= 0.140) {
          var blurAmt = 3.0 * (1.0 - dt / 0.140);
          if (blurAmt > motionBlurPx) motionBlurPx = blurAmt;
        }
      }
    }
    return {
      beatIdx: beatIdx,
      beatPhase: beatPhase,
      beatPulse: beatPulse,
      motionBlurPx: motionBlurPx
    };
  }

  function getSceneState(t) {
    t = clamp(t, 0, 60);
    var idx = SCENES.length - 1;
    for (var i = 0; i < SCENES.length; i++) {
      if (t < SCENES[i].end || i === SCENES.length - 1) {
        idx = i;
        break;
      }
    }
    var sc = SCENES[idx];
    var localT = clamp((t - sc.start) / (sc.end - sc.start), 0, 1);
    var prev = idx > 0 ? SCENES[idx - 1] : sc;
    var transDur = BEAT_SEC;
    var blend = idx > 0 ? cubicInOut(clamp((t - sc.start) / transDur, 0, 1)) : 1.0;

    return {
      idx: idx,
      scene: sc,
      prev: prev,
      localT: localT,
      blend: blend
    };
  }

  function getCameraState(t) {
    t = clamp(t, 0, 60);
    var camEvents = [];
    for (var i = 0; i < SCORE.length; i++) {
      if (SCORE[i].camera) camEvents.push(SCORE[i]);
    }
    var curIdx = 0;
    for (var j = 0; j < camEvents.length; j++) {
      if (t >= camEvents[j].t) curIdx = j;
    }
    var curEv = camEvents[curIdx];
    var prevEv = curIdx > 0 ? camEvents[curIdx - 1] : curEv;
    var transDur = BEAT_SEC * 1.15;
    var u = curIdx > 0 ? cubicInOut(clamp((t - curEv.t) / transDur, 0, 1)) : 1.0;

    var p0 = CAM_PRESETS[prevEv.camera] || CAM_PRESETS.orbit_wide;
    var p1 = CAM_PRESETS[curEv.camera] || CAM_PRESETS.orbit_wide;

    // Gentle continuous drift inside the current beat window so camera never freezes
    var nextT = curIdx < camEvents.length - 1 ? camEvents[curIdx + 1].t : 60.0;
    var driftFrac = clamp((t - curEv.t) / Math.max(0.5, nextT - curEv.t), 0, 1);
    var driftAngle = Math.sin(driftFrac * Math.PI) * 0.08;

    var px = lerp(p0.pos[0], p1.pos[0], u);
    var py = lerp(p0.pos[1], p1.pos[1], u);
    var pz = lerp(p0.pos[2], p1.pos[2], u);

    var cosD = Math.cos(driftAngle);
    var sinD = Math.sin(driftAngle);
    var rx = px * cosD - pz * sinD;
    var rz = px * sinD + pz * cosD;

    return {
      pos: [rx, py, rz],
      tgt: [
        lerp(p0.tgt[0], p1.tgt[0], u),
        lerp(p0.tgt[1], p1.tgt[1], u),
        lerp(p0.tgt[2], p1.tgt[2], u)
      ]
    };
  }

  // ============================================================================
  // 2. CONTINUOUS KINEMATICS & THERMODYNAMIC TELEMETRY SIMULATOR
  // ============================================================================
  function getKinematics(t) {
    t = clamp(t, 0, 60);

    // Spool-up in Scene 1 (0 -> 100% N1/N2), 100% takeoff thereafter
    var spoolFactor = t < 3.4 ? smoothstep(0.10, 3.4, t) : 1.0;
    var n1Rpm = 2550.0 * spoolFactor;
    var n2Rpm = 10850.0 * spoolFactor; // Exact 4.255 : 1 ratio

    // Slow-motion inspection factor for Scenes 3..9 (t in [7.500, 46.875))
    var isSlowMo = (t >= 7.500 && t < 46.875);

    // Continuous numerical integration of angular velocity so phase never jumps
    var dt = 0.05;
    var phaseN1 = 0;
    var steps = Math.floor(t / dt);
    var rem = t - steps * dt;

    function omegaN1At(tau) {
      var rf = tau < 3.4 ? smoothstep(0.10, 3.4, tau) : 1.0;
      var baseOmega = (2550.0 / 60.0) * Math.PI * 2 * 0.14 * rf; // Visually crisp rotation
      var slow = (tau >= 7.500 && tau < 46.875) ? 0.14 : 1.0;
      return baseOmega * slow;
    }

    for (var s = 0; s < steps; s++) {
      phaseN1 += omegaN1At((s + 0.5) * dt) * dt;
    }
    phaseN1 += omegaN1At(t - rem * 0.5) * rem;

    // Exact N2 = 4.255 * N1 (co-rotating concentric shaft)
    var phaseN2 = phaseN1 * 4.255;

    // AGB Radial Tower & Inverse Spur Gear Train (driven by N2):
    // Z_N2 = 24 -> Z_tower = 36 (ratio 0.667:1)
    var phaseTower = phaseN2 * (24.0 / 36.0);
    // AGB Spur Train: Z1 = 30 (+), Z2 = 45 (-), Z3 = 20 (+)
    var phaseAgb1 = phaseTower;
    var phaseAgb2 = -phaseAgb1 * (30.0 / 45.0); // Inverse meshing!
    var phaseAgb3 = phaseAgb1 * (30.0 / 20.0);  // Same sign as Z1!

    // VSV (Variable Stator Vane) angle: 35° at idle -> 0° at max N2
    var vsvDeg = lerp(35.0, 0.0, spoolFactor);
    if (t >= 18.750 && t < 24.375) {
      // Scene 5: demonstrate VSV actuation sweep
      var vsvWave = 0.5 - 0.5 * Math.cos(((t - 18.750) / 5.625) * Math.PI * 2);
      vsvDeg = lerp(0.0, 35.0, vsvWave);
    }

    // VBV (Variable Bleed Valve) open %: 100% at idle -> 0% at takeoff; cycles in Scene 4
    var vbvPct = lerp(100.0, 0.0, spoolFactor);
    if (t >= 13.125 && t < 18.750) {
      vbvPct = 100.0 * (0.5 - 0.5 * Math.cos(((t - 13.125) / 5.625) * Math.PI * 2));
    }

    // Nacelle upper cutaway slide/fade factor (0 = closed, 1 = open)
    var cutawayOpen = 0.0;
    if (t >= 3.750 && t < 56.250) {
      cutawayOpen = smoothstep(3.750, 4.350, t);
    }
    if (t >= 56.250) {
      cutawayOpen = 1.0 - smoothstep(56.250, 57.100, t);
    }

    // Live thermodynamic telemetry
    var thrustKn = 513.0 * Math.pow(spoolFactor, 1.35);
    var opr = lerp(1.0, 42.0, Math.pow(spoolFactor, 1.2));
    var airflowKgs = 1350.0 * spoolFactor;
    var bypassThrustKn = thrustKn * 0.78;
    var egtK = lerp(288.0, 1780.0, Math.pow(spoolFactor, 1.1));
    var fanBpfHz = (n1Rpm / 60.0) * 22.0;    // 935 Hz @ 100%
    var hpcBpfHz = (n2Rpm / 60.0) * 46.0;    // 8,318 Hz @ 100%

    return {
      spoolFactor: spoolFactor,
      isSlowMo: isSlowMo,
      n1Rpm: n1Rpm,
      n2Rpm: n2Rpm,
      phaseN1: phaseN1,
      phaseN2: phaseN2,
      phaseTower: phaseTower,
      phaseAgb1: phaseAgb1,
      phaseAgb2: phaseAgb2,
      phaseAgb3: phaseAgb3,
      vsvDeg: vsvDeg,
      vbvPct: vbvPct,
      cutawayOpen: cutawayOpen,
      thrustKn: thrustKn,
      bypassThrustKn: bypassThrustKn,
      opr: opr,
      airflowKgs: airflowKgs,
      egtK: egtK,
      fanBpfHz: fanBpfHz,
      hpcBpfHz: hpcBpfHz
    };
  }

  // ============================================================================
  // 3. CEL-SHADING MATERIALS, OUTLINES & STUDIO GRID TEXTURE
  // ============================================================================
  var TOON_GRADIENT = null;
  function getToonGradient() {
    if (TOON_GRADIENT) return TOON_GRADIENT;
    var data = new Uint8Array([65, 165, 255]);
    var tex = new THREE.DataTexture(data, 3, 1, THREE.RedFormat);
    tex.minFilter = THREE.NearestFilter;
    tex.magFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    tex.needsUpdate = true;
    TOON_GRADIENT = tex;
    return tex;
  }

  var OUTLINE_MAT = new THREE.MeshBasicMaterial({
    color: 0x080A0E,
    side: THREE.BackSide
  });

  function makeCelMat(hex, opts) {
    opts = opts || {};
    return new THREE.MeshToonMaterial({
      color: hex,
      gradientMap: getToonGradient(),
      emissive: opts.emissive || 0x000000,
      emissiveIntensity: opts.emissiveIntensity || 0,
      transparent: !!opts.transparent,
      opacity: opts.opacity !== undefined ? opts.opacity : 1.0,
      side: opts.doubleSide ? THREE.DoubleSide : THREE.FrontSide
    });
  }

  function addOutline(mesh, scaleOffset) {
    scaleOffset = scaleOffset || 1.022;
    var outline = new THREE.Mesh(mesh.geometry, OUTLINE_MAT);
    outline.scale.setScalar(scaleOffset);
    outline.userData.isOutline = true;
    mesh.add(outline);
    return outline;
  }

  function makeCelMesh(geo, mat, outlineScale) {
    var m = new THREE.Mesh(geo, mat);
    if (outlineScale !== false) {
      addOutline(m, outlineScale || 1.022);
    }
    return m;
  }

  function makeEngineeringGridTexture() {
    var c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    var ctx = c.getContext('2d');

    ctx.fillStyle = '#181B22';
    ctx.fillRect(0, 0, 512, 512);

    ctx.fillStyle = '#222630';
    ctx.fillRect(4, 4, 248, 248);
    ctx.fillRect(260, 260, 248, 248);

    ctx.strokeStyle = 'rgba(46, 52, 66, 0.45)';
    ctx.lineWidth = 1;
    for (var i = 0; i <= 512; i += 64) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 512); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(512, i); ctx.stroke();
    }

    ctx.strokeStyle = '#2E3442';
    ctx.lineWidth = 3;
    for (var j = 0; j <= 512; j += 256) {
      ctx.beginPath(); ctx.moveTo(j, 0); ctx.lineTo(j, 512); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, j); ctx.lineTo(512, j); ctx.stroke();
    }

    var tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(36, 36);
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    return tex;
  }

  // ============================================================================
  // 4. PROCEDURAL GEOMETRY HELPERS (SPUR GEARS, SWEPT BLADES, NACELLE SHELLS)
  // ============================================================================
  function createGearGeometry(teeth, moduleR, thickness, holeR) {
    var shape = new THREE.Shape();
    var rPitch = (teeth * moduleR) / 2;
    var rOuter = rPitch + moduleR * 0.9;
    var rRoot = Math.max(holeR + 0.02, rPitch - moduleR * 1.1);
    var step = (Math.PI * 2) / teeth;

    for (var i = 0; i < teeth; i++) {
      var a0 = i * step;
      var a1 = a0 + step * 0.18;
      var a2 = a0 + step * 0.30;
      var a3 = a0 + step * 0.52;
      var a4 = a0 + step * 0.64;

      if (i === 0) shape.moveTo(Math.cos(a0) * rRoot, Math.sin(a0) * rRoot);
      else shape.lineTo(Math.cos(a0) * rRoot, Math.sin(a0) * rRoot);

      shape.lineTo(Math.cos(a1) * rRoot, Math.sin(a1) * rRoot);
      shape.lineTo(Math.cos(a2) * rOuter, Math.sin(a2) * rOuter);
      shape.lineTo(Math.cos(a3) * rOuter, Math.sin(a3) * rOuter);
      shape.lineTo(Math.cos(a4) * rRoot, Math.sin(a4) * rRoot);
    }
    shape.closePath();

    if (holeR > 0.01) {
      var hole = new THREE.Path();
      hole.absarc(0, 0, holeR, 0, Math.PI * 2, true);
      shape.holes.push(hole);
    }

    var geo = new THREE.ExtrudeGeometry(shape, {
      depth: thickness,
      bevelEnabled: true,
      bevelThickness: thickness * 0.08,
      bevelSize: moduleR * 0.12,
      bevelSegments: 1,
      curveSegments: 16
    });
    geo.translate(0, 0, -thickness * 0.5);
    return geo;
  }

  // Swept wide-chord fan blade (radial along +Y, chord along X/Z with twist)
  function createSweptFanBladeGeo(rInner, rOuter, chordBase, chordTip) {
    var segR = 8;
    var segC = 6;
    var positions = [];
    var indices = [];

    for (var ir = 0; ir <= segR; ir++) {
      var u = ir / segR;
      var r = lerp(rInner, rOuter, u);
      var chord = lerp(chordBase, chordTip, u);
      var twist = lerp(0.95, 0.38, u); // Steep pitch at root, flatter at tip
      var sweepX = Math.sin(u * Math.PI * 0.85) * 0.14 - u * 0.06;
      var thick = lerp(0.055, 0.018, u);

      for (var ic = 0; ic <= segC; ic++) {
        var v = ic / segC;
        var s = (v - 0.5) * chord;
        var camber = Math.sin(v * Math.PI) * thick;
        var lx = s * Math.cos(twist) + sweepX;
        var lz = s * Math.sin(twist) + camber;
        positions.push(lx, r, lz);
      }
      for (var ic2 = segC; ic2 >= 0; ic2--) {
        var v2 = ic2 / segC;
        var s2 = (v2 - 0.5) * chord;
        var camber2 = -Math.sin(v2 * Math.PI) * thick * 0.45;
        var lx2 = s2 * Math.cos(twist) + sweepX;
        var lz2 = s2 * Math.sin(twist) + camber2;
        positions.push(lx2, r, lz2);
      }
    }

    var ringVerts = (segC + 1) * 2;
    for (var ir2 = 0; ir2 < segR; ir2++) {
      for (var k = 0; k < ringVerts; k++) {
        var kNext = (k + 1) % ringVerts;
        var a = ir2 * ringVerts + k;
        var b = ir2 * ringVerts + kNext;
        var c = (ir2 + 1) * ringVerts + kNext;
        var d = (ir2 + 1) * ringVerts + k;
        indices.push(a, b, c, a, c, d);
      }
    }

    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  // Lofted hollow cowl/nacelle segment along X-axis with arbitrary phiStart/phiLength
  function createNacelleShellGeo(profilePts, phiStart, phiLength, radialSegs) {
    // profilePts: [[x, rInner, rOuter], ...]
    var geo = new THREE.BufferGeometry();
    var positions = [];
    var indices = [];
    var nProf = profilePts.length;
    radialSegs = radialSegs || 28;

    // Build closed cross-section ring at each theta
    var ringCount = nProf * 2;
    for (var it = 0; it <= radialSegs; it++) {
      var theta = phiStart + (it / radialSegs) * phiLength;
      var cosT = Math.cos(theta);
      var sinT = Math.sin(theta);
      // Outer surface forward
      for (var p = 0; p < nProf; p++) {
        var pt = profilePts[p];
        positions.push(pt[0], pt[2] * cosT, pt[2] * sinT);
      }
      // Inner surface backward
      for (var p2 = nProf - 1; p2 >= 0; p2--) {
        var pt2 = profilePts[p2];
        positions.push(pt2[0], pt2[1] * cosT, pt2[1] * sinT);
      }
    }

    for (var it2 = 0; it2 < radialSegs; it2++) {
      for (var k = 0; k < ringCount; k++) {
        var kNext = (k + 1) % ringCount;
        var a = it2 * ringCount + k;
        var b = it2 * ringCount + kNext;
        var c = (it2 + 1) * ringCount + kNext;
        var d = (it2 + 1) * ringCount + k;
        indices.push(a, c, b, a, d, c);
      }
    }

    // End caps if cutaway (< 2*PI)
    if (phiLength < Math.PI * 1.99) {
      for (var pCap = 0; pCap < nProf - 1; pCap++) {
        // Start cap (it=0)
        var s0 = pCap;
        var s1 = pCap + 1;
        var s2 = ringCount - 2 - pCap;
        var s3 = ringCount - 1 - pCap;
        indices.push(s0, s1, s2, s0, s2, s3);
        // End cap (it=radialSegs)
        var off = radialSegs * ringCount;
        indices.push(off + s0, off + s3, off + s2, off + s0, off + s2, off + s1);
      }
    }

    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  function addShellEdges(mesh, threshDeg) {
    var edges = new THREE.EdgesGeometry(mesh.geometry, threshDeg || 26);
    var line = new THREE.LineSegments(edges, new THREE.LineBasicMaterial({ color: 0x080A0E }));
    mesh.add(line);
    return mesh;
  }

  // Wrap any X-axis cylinder/lathe in a Group so spinning around .rotation.x never tumbles
  function wrapXAxisCylinder(geo, mat, outlineScale) {
    var g = new THREE.Group();
    var m = makeCelMesh(geo, mat, outlineScale);
    m.rotation.z = -Math.PI / 2; // Align CylinderGeometry Y-axis along +X
    g.add(m);
    return g;
  }

  // ============================================================================
  // 5. BUILD GE90-115B TURBOFAN WORLD & 6+ DISTINCT ASSEMBLIES
  // ============================================================================
  function buildJetEngineWorld(scene) {
    // Studio Lighting (Crisp 3-step cel key + cool rim + ambient fill)
    var hemi = new THREE.HemisphereLight(0xDCE6F5, 0x1E2430, 0.78);
    scene.add(hemi);

    var keyLight = new THREE.DirectionalLight(0xFFFBF0, 1.35);
    keyLight.position.set(10, 16, 14);
    scene.add(keyLight);

    var rimLight = new THREE.DirectionalLight(0x38BDF8, 0.55);
    rimLight.position.set(-12, 8, -10);
    scene.add(rimLight);

    // Engineering Grid Floor
    var gridTex = makeEngineeringGridTexture();
    var floorGeo = new THREE.PlaneGeometry(140, 140);
    var floorMat = new THREE.MeshBasicMaterial({ map: gridTex });
    var floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -3.1;
    scene.add(floor);

    // Shared Cel Materials
    var matNacelleWhite = makeCelMat(0xE2E8F0);
    var matNacelleStripe = makeCelMat(0x1D4ED8);
    var matNacelleLip = makeCelMat(0xCBD5E1);
    var matCoreCowl = makeCelMat(0x475569);
    var matDarkTitanium = makeCelMat(0x334155);
    var matCarbonBlade = makeCelMat(0x1E293B);
    var matBladeTip = makeCelMat(0xF5B727);
    var matSteelShaft = makeCelMat(0x94A3B8);
    var matN1Shaft = makeCelMat(0x38BDF8);
    var matN2Shaft = makeCelMat(0xF59E0B);
    var matNickelAlloy = makeCelMat(0xD97706);
    var matCopperCoil = makeCelMat(0xF5B727);
    var matCombustorLiner = makeCelMat(0x64748B);
    var matFlame = makeCelMat(0xFF5500, { emissive: 0xFF4500, emissiveIntensity: 1.25 });
    var matFlameCore = makeCelMat(0xFFF3B0, { emissive: 0xFBBF24, emissiveIntensity: 1.5 });
    var matCutawayFade = makeCelMat(0xE2E8F0, { transparent: true, opacity: 1.0 });
    var matStand = makeCelMat(0x28303D);

    // Engine Root (centered at y=0, spans x in [-3.64, +3.64])
    var engineRoot = new THREE.Group();
    scene.add(engineRoot);

    // Cradle Test Stand (visible in wide/full shots)
    var standGroup = new THREE.Group();
    var basePlate = makeCelMesh(new THREE.BoxGeometry(5.8, 0.24, 2.8), matStand, 1.015);
    basePlate.position.set(0.0, -2.96, 0);
    standGroup.add(basePlate);
    [-1.75, 1.45].forEach(function (sx) {
      var strutL = makeCelMesh(new THREE.BoxGeometry(0.26, 1.55, 0.26), matStand, 1.02);
      strutL.position.set(sx, -2.15, -0.82);
      strutL.rotation.x = 0.16;
      standGroup.add(strutL);
      var strutR = makeCelMesh(new THREE.BoxGeometry(0.26, 1.55, 0.26), matStand, 1.02);
      strutR.position.set(sx, -2.15, 0.82);
      strutR.rotation.x = -0.16;
      standGroup.add(strutR);
    });
    engineRoot.add(standGroup);

    // ==========================================================================
    // ASSEMBLY 1: FULL NACELLE & CUTAWAY SHELL (210° lower fixed + 150° upper sliding)
    // ==========================================================================
    var nacelleGroup = new THREE.Group();
    engineRoot.add(nacelleGroup);

    // Outer nacelle profile from intake x=-3.64 to bypass nozzle x=+1.55
    var nacelleProfile = [
      [-3.64, 1.56, 1.66],
      [-3.45, 1.62, 1.74],
      [-2.80, 1.64, 1.75],
      [-1.40, 1.60, 1.74],
      [ 0.10, 1.52, 1.68],
      [ 1.55, 1.32, 1.44]
    ];
    // Lower fixed 210 deg (from theta = 75° to 285°, where theta=0 is +Y)
    var lowerCowlGeo = createNacelleShellGeo(nacelleProfile, (75 * Math.PI) / 180, (210 * Math.PI) / 180, 32);
    var lowerCowl = addShellEdges(makeCelMesh(lowerCowlGeo, matNacelleWhite, false), 26);
    nacelleGroup.add(lowerCowl);

    // Intake metallic lip ring (lower 210°)
    var lipProfile = [
      [-3.66, 1.55, 1.67],
      [-3.42, 1.62, 1.73]
    ];
    var lowerLip = addShellEdges(makeCelMesh(createNacelleShellGeo(lipProfile, (75 * Math.PI) / 180, (210 * Math.PI) / 180, 28), matNacelleLip, false), 26);
    nacelleGroup.add(lowerLip);

    // Upper 150° cutaway shell (theta = -75° to +75°)
    var upperCutawayGroup = new THREE.Group();
    var upperCowlGeo = createNacelleShellGeo(nacelleProfile, (-75 * Math.PI) / 180, (150 * Math.PI) / 180, 24);
    var upperCowl = addShellEdges(makeCelMesh(upperCowlGeo, matCutawayFade, false), 26);
    upperCutawayGroup.add(upperCowl);
    var upperLip = addShellEdges(makeCelMesh(createNacelleShellGeo(lipProfile, (-75 * Math.PI) / 180, (150 * Math.PI) / 180, 22), matCutawayFade, false), 26);
    upperCutawayGroup.add(upperLip);

    // Core Cowl + Chevron Exhaust Nozzle (x = +1.35 to +3.64)
    var coreCowlProfile = [
      [1.35, 0.72, 0.86],
      [2.20, 0.68, 0.80],
      [3.15, 0.56, 0.66],
      [3.64, 0.44, 0.50]
    ];
    var upperCoreCowl = addShellEdges(makeCelMesh(createNacelleShellGeo(coreCowlProfile, (-75 * Math.PI) / 180, (150 * Math.PI) / 180, 22), matCutawayFade, false), 26);
    upperCutawayGroup.add(upperCoreCowl);
    nacelleGroup.add(upperCutawayGroup);

    var lowerCoreCowl = addShellEdges(makeCelMesh(createNacelleShellGeo(coreCowlProfile, (75 * Math.PI) / 180, (210 * Math.PI) / 180, 28), matCoreCowl, false), 26);
    nacelleGroup.add(lowerCoreCowl);

    // Exhaust center plug cone (x = +2.85 to +3.64)
    var plugCone = wrapXAxisCylinder(new THREE.ConeGeometry(0.32, 0.95, 24), matDarkTitanium, 1.02);
    plugCone.position.set(3.32, 0, 0);
    plugCone.rotation.z = Math.PI; // Point toward +X
    nacelleGroup.add(plugCone);

    // ==========================================================================
    // ASSEMBLY 2: FRONT FAN (N1, 22 SWEPT COMPOSITE BLADES + 48 OGVs)
    // ==========================================================================
    var fanAssemblyGroup = new THREE.Group();
    engineRoot.add(fanAssemblyGroup);

    var fanRotorGroup = new THREE.Group();
    fanRotorGroup.position.set(-2.55, 0, 0);
    fanAssemblyGroup.add(fanRotorGroup);

    // Spinner Cone with Spiral Stripe
    var spinner = wrapXAxisCylinder(new THREE.ConeGeometry(0.46, 0.92, 24), matCarbonBlade, 1.02);
    spinner.position.set(-0.46, 0, 0);
    fanRotorGroup.add(spinner);

    var spinnerTip = wrapXAxisCylinder(new THREE.ConeGeometry(0.14, 0.28, 16), matBladeTip, 1.02);
    spinnerTip.position.set(-0.79, 0, 0);
    fanRotorGroup.add(spinnerTip);

    var fanHub = wrapXAxisCylinder(new THREE.CylinderGeometry(0.46, 0.48, 0.34, 24), matDarkTitanium, 1.02);
    fanRotorGroup.add(fanHub);

    // 22 Swept Wide-Chord Carbon-Fiber Blades
    var fanBladeGeo = createSweptFanBladeGeo(0.44, 1.56, 0.34, 0.26);
    for (var fb = 0; fb < 22; fb++) {
      var bladeHolder = new THREE.Group();
      bladeHolder.rotation.x = (fb / 22) * Math.PI * 2;
      var bladeMesh = makeCelMesh(fanBladeGeo, matCarbonBlade, 1.018);
      bladeHolder.add(bladeMesh);
      // Yellow tip cap
      var tipMarker = makeCelMesh(new THREE.BoxGeometry(0.24, 0.045, 0.03), matBladeTip, 1.02);
      tipMarker.position.set(-0.04, 1.54, 0.04);
      bladeHolder.add(tipMarker);
      fanRotorGroup.add(bladeHolder);
    }

    // 48 Stationary Outlet Guide Vanes (OGVs) behind fan at x = -1.78
    var ogvGroup = new THREE.Group();
    ogvGroup.position.set(-1.78, 0, 0);
    fanAssemblyGroup.add(ogvGroup);
    var ogvBladeGeo = new THREE.BoxGeometry(0.22, 0.88, 0.028);
    for (var og = 0; og < 48; og++) {
      var ogH = new THREE.Group();
      ogH.rotation.x = (og / 48) * Math.PI * 2;
      var ogM = makeCelMesh(ogvBladeGeo, matSteelShaft, 1.015);
      ogM.position.y = 1.12;
      ogH.add(ogM);
      ogvGroup.add(ogH);
    }
    var ogvRing = makeCelMesh(new THREE.TorusGeometry(1.56, 0.045, 10, 48), matDarkTitanium, 1.015);
    ogvRing.rotation.y = Math.PI / 2;
    ogvGroup.add(ogvRing);

    // ==========================================================================
    // ASSEMBLY 3: LPC BOOSTER (3 ROTOR STAGES N1 + 3 STATOR ROWS + VBV DOORS)
    // ==========================================================================
    var lpcGroup = new THREE.Group();
    engineRoot.add(lpcGroup);

    var lpcRotors = [];
    var lpcStators = [];
    var lpcXs = [-1.62, -1.36, -1.10];
    var lpcBladeCounts = [28, 30, 32]; // Visual density scaling cleanly at 1080x1920
    for (var ls = 0; ls < 3; ls++) {
      var lpcR = new THREE.Group();
      lpcR.position.set(lpcXs[ls], 0, 0);
      var rOuterLpc = 0.68 - ls * 0.04;
      var hubLpc = wrapXAxisCylinder(new THREE.CylinderGeometry(0.32, 0.34, 0.16, 20), matN1Shaft, 1.02);
      lpcR.add(hubLpc);
      var bGeoLpc = new THREE.BoxGeometry(0.11, rOuterLpc - 0.32, 0.022);
      for (var lb = 0; lb < lpcBladeCounts[ls]; lb++) {
        var bh = new THREE.Group();
        bh.rotation.x = (lb / lpcBladeCounts[ls]) * Math.PI * 2;
        var bm = makeCelMesh(bGeoLpc, matSteelShaft, 1.018);
        bm.position.y = 0.32 + (rOuterLpc - 0.32) * 0.5;
        bm.rotation.y = 0.42;
        bh.add(bm);
        lpcR.add(bh);
      }
      lpcGroup.add(lpcR);
      lpcRotors.push(lpcR);

      // Alternating stator row
      var lpcS = new THREE.Group();
      lpcS.position.set(lpcXs[ls] + 0.13, 0, 0);
      for (var lsb = 0; lsb < 24; lsb++) {
        var sbh = new THREE.Group();
        sbh.rotation.x = (lsb / 24) * Math.PI * 2;
        var sbm = makeCelMesh(bGeoLpc, matDarkTitanium, 1.015);
        sbm.position.y = 0.32 + (rOuterLpc - 0.32) * 0.5;
        sbm.rotation.y = -0.35;
        sbh.add(sbm);
        lpcS.add(sbh);
      }
      lpcGroup.add(lpcS);
      lpcStators.push(lpcS);
    }

    // Variable Bleed Valve (VBV) doors at x = -0.92
    var vbvDoors = [];
    for (var vd = 0; vd < 8; vd++) {
      var vdHolder = new THREE.Group();
      vdHolder.position.set(-0.92, 0, 0);
      vdHolder.rotation.x = (vd / 8) * Math.PI * 2;
      var doorPivot = new THREE.Group();
      doorPivot.position.set(0, 0.62, 0);
      var doorMesh = makeCelMesh(new THREE.BoxGeometry(0.14, 0.03, 0.16), matBladeTip, 1.02);
      doorMesh.position.set(0.06, 0, 0);
      doorPivot.add(doorMesh);
      vdHolder.add(doorPivot);
      lpcGroup.add(vdHolder);
      vbvDoors.push(doorPivot);
    }

    // ==========================================================================
    // ASSEMBLY 4: 10-STAGE HPC + PIVOTING VSVs (N2 SPOOL)
    // ==========================================================================
    var hpcGroup = new THREE.Group();
    engineRoot.add(hpcGroup);

    var hpcRotors = [];
    var hpcVsvBlades = [];
    for (var hs = 0; hs < 10; hs++) {
      var hx = -0.78 + hs * 0.135;
      var hOuter = 0.58 - hs * 0.016;
      var hInner = 0.30 + hs * 0.008;
      var hpcR = new THREE.Group();
      hpcR.position.set(hx, 0, 0);
      var hHub = wrapXAxisCylinder(new THREE.CylinderGeometry(hInner, hInner, 0.09, 20), matN2Shaft, 1.02);
      hpcR.add(hHub);

      var bCount = 26 + hs * 2;
      var hBGeo = new THREE.BoxGeometry(0.065, hOuter - hInner, 0.018);
      for (var hb = 0; hb < bCount; hb++) {
        var hbh = new THREE.Group();
        hbh.rotation.x = (hb / bCount) * Math.PI * 2;
        var hbm = makeCelMesh(hBGeo, matNickelAlloy, 1.015);
        hbm.position.y = hInner + (hOuter - hInner) * 0.5;
        hbm.rotation.y = 0.48;
        hbh.add(hbm);
        hpcR.add(hbh);
      }
      hpcGroup.add(hpcR);
      hpcRotors.push(hpcR);

      // Stator row (first 4 stages are pivoting VSVs)
      var hpcS = new THREE.Group();
      hpcS.position.set(hx + 0.068, 0, 0);
      var isVsv = hs < 4;
      for (var hsb = 0; hsb < 22; hsb++) {
        var hsbh = new THREE.Group();
        hsbh.rotation.x = (hsb / 22) * Math.PI * 2;
        var hsbm = makeCelMesh(hBGeo, isVsv ? matBladeTip : matDarkTitanium, 1.015);
        hsbm.position.y = hInner + (hOuter - hInner) * 0.5;
        hsbh.add(hsbm);
        if (isVsv) hpcVsvBlades.push(hsbm);
        hpcS.add(hsbh);
      }
      hpcGroup.add(hpcS);
    }

    // ==========================================================================
    // ASSEMBLY 5: DUAL-ANNULAR COMBUSTOR (30 SWIRL INJECTORS + FLAME FRONT)
    // ==========================================================================
    var combustorGroup = new THREE.Group();
    combustorGroup.position.set(0.82, 0, 0);
    engineRoot.add(combustorGroup);

    // Lower cutaway annular combustor liner
    var combOuterGeo = createNacelleShellGeo(
      [[-0.28, 0.48, 0.52], [0.28, 0.48, 0.52]],
      (65 * Math.PI) / 180,
      (230 * Math.PI) / 180,
      24
    );
    combustorGroup.add(addShellEdges(makeCelMesh(combOuterGeo, matCombustorLiner, false), 26));

    // 30 Swirl Fuel Injectors (12° spacing)
    var injGeo = new THREE.CylinderGeometry(0.032, 0.042, 0.16, 10);
    for (var ij = 0; ij < 30; ij++) {
      var ijH = new THREE.Group();
      ijH.rotation.x = (ij / 30) * Math.PI * 2;
      var ijM = makeCelMesh(injGeo, matCopperCoil, 1.02);
      ijM.rotation.z = -Math.PI / 2;
      ijM.position.set(-0.24, 0.42, 0);
      ijH.add(ijM);
      combustorGroup.add(ijH);
    }

    // Toroidal Vortex Flame Front (glowing cel-shaded rings)
    var flameGroup = new THREE.Group();
    var flameRing1 = new THREE.Mesh(new THREE.TorusGeometry(0.41, 0.065, 10, 32), matFlame);
    flameRing1.rotation.y = Math.PI / 2;
    flameGroup.add(flameRing1);
    var flameRing2 = new THREE.Mesh(new THREE.TorusGeometry(0.41, 0.038, 8, 32), matFlameCore);
    flameRing2.rotation.y = Math.PI / 2;
    flameRing2.position.x = 0.08;
    flameGroup.add(flameRing2);
    combustorGroup.add(flameGroup);

    // ==========================================================================
    // ASSEMBLY 6: HPT (2-STAGE N2) & LPT (6-STAGE N1) TURBINES
    // ==========================================================================
    var hptGroup = new THREE.Group();
    engineRoot.add(hptGroup);
    var hptRotors = [];
    for (var ht = 0; ht < 2; ht++) {
      var htx = 1.32 + ht * 0.20;
      var hptR = new THREE.Group();
      hptR.position.set(htx, 0, 0);
      hptR.add(wrapXAxisCylinder(new THREE.CylinderGeometry(0.32, 0.32, 0.12, 20), matNickelAlloy, 1.02));
      var hptBGeo = new THREE.BoxGeometry(0.085, 0.24, 0.022);
      for (var htb = 0; htb < 32; htb++) {
        var htbh = new THREE.Group();
        htbh.rotation.x = (htb / 32) * Math.PI * 2;
        var htbm = makeCelMesh(hptBGeo, matNickelAlloy, 1.018);
        htbm.position.y = 0.44;
        htbm.rotation.y = -0.45;
        htbh.add(htbm);
        hptR.add(htbh);
      }
      hptGroup.add(hptR);
      hptRotors.push(hptR);
    }

    var lptGroup = new THREE.Group();
    engineRoot.add(lptGroup);
    var lptRotors = [];
    for (var lt = 0; lt < 6; lt++) {
      var ltx = 1.78 + lt * 0.21;
      var lOuter = 0.56 + lt * 0.038;
      var lInner = 0.28;
      var lptR = new THREE.Group();
      lptR.position.set(ltx, 0, 0);
      lptR.add(wrapXAxisCylinder(new THREE.CylinderGeometry(lInner, lInner, 0.11, 20), matN1Shaft, 1.02));
      var lptBGeo = new THREE.BoxGeometry(0.09, lOuter - lInner, 0.022);
      var ltCount = 32 + lt * 3;
      for (var ltb = 0; ltb < ltCount; ltb++) {
        var ltbh = new THREE.Group();
        ltbh.rotation.x = (ltb / ltCount) * Math.PI * 2;
        var ltbm = makeCelMesh(lptBGeo, matSteelShaft, 1.015);
        ltbm.position.y = lInner + (lOuter - lInner) * 0.5;
        ltbm.rotation.y = -0.42;
        ltbh.add(ltbm);
        lptR.add(ltbh);
      }
      lptGroup.add(lptR);
      lptRotors.push(lptR);
    }

    // ==========================================================================
    // ASSEMBLY 7: DUAL CONCENTRIC SPOOLS (N1 INNER + N2 OUTER) + AGB SPUR TRAIN
    // ==========================================================================
    var spoolsGroup = new THREE.Group();
    engineRoot.add(spoolsGroup);

    // Inner N1 solid shaft (x = -2.6 to +3.0) with visible splines
    var n1ShaftGroup = new THREE.Group();
    n1ShaftGroup.add(wrapXAxisCylinder(new THREE.CylinderGeometry(0.11, 0.11, 5.5, 16), matN1Shaft, 1.02));
    for (var sp1 = 0; sp1 < 6; sp1++) {
      var spline1 = makeCelMesh(new THREE.BoxGeometry(5.2, 0.03, 0.03), matBladeTip, 1.02);
      var ang1 = (sp1 / 6) * Math.PI * 2;
      spline1.position.set(0.15, Math.cos(ang1) * 0.115, Math.sin(ang1) * 0.115);
      n1ShaftGroup.add(spline1);
    }
    spoolsGroup.add(n1ShaftGroup);

    // Outer hollow N2 concentric shaft (x = -0.85 to +1.55) with visible splines
    var n2ShaftGroup = new THREE.Group();
    n2ShaftGroup.position.set(0.35, 0, 0);
    n2ShaftGroup.add(wrapXAxisCylinder(new THREE.CylinderGeometry(0.22, 0.22, 2.35, 20), matN2Shaft, 1.02));
    for (var sp2 = 0; sp2 < 8; sp2++) {
      var spline2 = makeCelMesh(new THREE.BoxGeometry(2.25, 0.035, 0.035), matCarbonBlade, 1.02);
      var ang2 = (sp2 / 8) * Math.PI * 2;
      spline2.position.set(0, Math.cos(ang2) * 0.225, Math.sin(ang2) * 0.225);
      n2ShaftGroup.add(spline2);
    }
    // N2 Bevel Pinion (Z = 24)
    var n2Bevel = wrapXAxisCylinder(createGearGeometry(24, 0.022, 0.14, 0.12), matCopperCoil, 1.02);
    n2Bevel.position.set(-0.42, 0, 0);
    n2ShaftGroup.add(n2Bevel);
    spoolsGroup.add(n2ShaftGroup);

    // Radial Tower Shaft (vertical Y-axis) + Accessory Gearbox (AGB) Spur Train at y = -1.02
    var agbGroup = new THREE.Group();
    engineRoot.add(agbGroup);

    var towerShaftGroup = new THREE.Group();
    towerShaftGroup.position.set(-0.20, -0.51, 0);
    towerShaftGroup.add(makeCelMesh(new THREE.CylinderGeometry(0.052, 0.052, 1.02, 12), matSteelShaft, 1.02));
    agbGroup.add(towerShaftGroup);

    // AGB Spur Gear Train (facing Z so rotation.z spins cleanly, tucked inside nacelle envelope)
    var agbRack = new THREE.Group();
    agbRack.position.set(-0.20, -1.02, 0);
    agbGroup.add(agbRack);

    var modR = 0.018;
    // Z1 = 30 (+omega1)
    var gear1Group = new THREE.Group();
    gear1Group.position.set(0, 0, 0);
    gear1Group.add(makeCelMesh(createGearGeometry(30, modR, 0.12, 0.055), matN2Shaft, 1.02));
    agbRack.add(gear1Group);

    // Z2 = 45 (-omega1 * 30/45) at center distance (30+45)*modR/2 = 0.675
    var gear2Group = new THREE.Group();
    gear2Group.position.set(0.675, 0, 0);
    gear2Group.add(makeCelMesh(createGearGeometry(45, modR, 0.12, 0.07), matN1Shaft, 1.02));
    agbRack.add(gear2Group);

    // Z3 = 20 (+omega1 * 30/20) at center distance 0.675 + (45+20)*modR/2 = 1.260
    var gear3Group = new THREE.Group();
    gear3Group.position.set(1.260, 0, 0);
    gear3Group.add(makeCelMesh(createGearGeometry(20, modR, 0.12, 0.048), matCopperCoil, 1.02));
    agbRack.add(gear3Group);

    // ==========================================================================
    // THERMODYNAMIC AIRFLOW STREAMLINES (TUBE RIBBONS + DIRECTIONAL CHEVRONS)
    // ==========================================================================
    var flowGroup = new THREE.Group();
    engineRoot.add(flowGroup);

    var matFlowCold = makeCelMat(0x00E5FF, { emissive: 0x0EA5E9, emissiveIntensity: 0.7 });
    var matFlowBypass = makeCelMat(0x0EA5E9, { emissive: 0x0284C7, emissiveIntensity: 0.6 });
    var matFlowHot = makeCelMat(0xFF5500, { emissive: 0xDC2626, emissiveIntensity: 0.9 });

    // Thin TubeGeometry bypass streamlines (no giant particle blobs)
    var flowStreaks = [];
    for (var sb = 0; sb < 8; sb++) {
      var angB = (sb / 8) * Math.PI * 2 + 0.2;
      var yb = Math.cos(angB) * 1.18;
      var zb = Math.sin(angB) * 1.18;
      var curveB = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-4.2, yb * 1.05, zb * 1.05),
        new THREE.Vector3(-2.5, yb, zb),
        new THREE.Vector3( 0.0, yb * 0.96, zb * 0.96),
        new THREE.Vector3( 2.2, yb * 0.88, zb * 0.88),
        new THREE.Vector3( 4.6, yb * 0.85, zb * 0.85)
      ]);
      var tubeB = new THREE.Mesh(new THREE.TubeGeometry(curveB, 28, 0.018, 6, false), matFlowBypass);
      flowGroup.add(tubeB);

      // Travelling sleek arrow chevron along the streamline
      var streak = makeCelMesh(new THREE.ConeGeometry(0.055, 0.28, 8), matFlowCold, false);
      streak.rotation.z = -Math.PI / 2;
      flowGroup.add(streak);
      flowStreaks.push({ mesh: streak, curve: curveB, offset: sb / 8, isHot: false });
    }

    // Core hot exhaust streamlines
    for (var sh = 0; sh < 4; sh++) {
      var angH = (sh / 4) * Math.PI * 2 + 0.4;
      var yh = Math.cos(angH) * 0.40;
      var zh = Math.sin(angH) * 0.40;
      var curveH = new THREE.CatmullRomCurve3([
        new THREE.Vector3(0.82, yh, zh),
        new THREE.Vector3(2.10, yh * 1.05, zh * 1.05),
        new THREE.Vector3(3.64, yh * 0.85, zh * 0.85),
        new THREE.Vector3(5.40, yh * 0.80, zh * 0.80)
      ]);
      var tubeH = new THREE.Mesh(new THREE.TubeGeometry(curveH, 20, 0.022, 6, false), matFlowHot);
      flowGroup.add(tubeH);

      var streakH = makeCelMesh(new THREE.ConeGeometry(0.06, 0.34, 8), matFlowHot, false);
      streakH.rotation.z = -Math.PI / 2;
      flowGroup.add(streakH);
      flowStreaks.push({ mesh: streakH, curve: curveH, offset: sh / 4, isHot: true });
    }

    // Anchor map for yellow leader-line callouts
    var anchors = {
      fanTip: new THREE.Object3D(),
      ogv: new THREE.Object3D(),
      bypassDuct: new THREE.Object3D(),
      lpc: new THREE.Object3D(),
      vbv: new THREE.Object3D(),
      hpc: new THREE.Object3D(),
      vsv: new THREE.Object3D(),
      combustor: new THREE.Object3D(),
      injector: new THREE.Object3D(),
      hpt: new THREE.Object3D(),
      lpt: new THREE.Object3D(),
      n1Shaft: new THREE.Object3D(),
      n2Shaft: new THREE.Object3D(),
      agb: new THREE.Object3D(),
      nozzle: new THREE.Object3D()
    };
    anchors.fanTip.position.set(-2.55, 1.38, 0.25);
    anchors.ogv.position.set(-1.78, 1.22, -0.35);
    anchors.bypassDuct.position.set(-0.40, 1.35, 0.30);
    anchors.lpc.position.set(-1.36, 0.68, 0.15);
    anchors.vbv.position.set(-0.92, 0.65, -0.25);
    anchors.hpc.position.set(-0.10, 0.56, 0.15);
    anchors.vsv.position.set(-0.55, 0.58, -0.20);
    anchors.combustor.position.set(0.82, 0.48, 0.20);
    anchors.injector.position.set(0.58, 0.46, -0.22);
    anchors.hpt.position.set(1.42, 0.52, 0.15);
    anchors.lpt.position.set(2.35, 0.68, 0.18);
    anchors.n1Shaft.position.set(-0.95, 0.14, 0.10);
    anchors.n2Shaft.position.set(0.35, 0.24, 0.10);
    anchors.agb.position.set(0.475, -1.02, 0.10);
    anchors.nozzle.position.set(3.45, 0.42, 0.15);

    Object.keys(anchors).forEach(function (k) {
      engineRoot.add(anchors[k]);
    });

    return {
      engineRoot: engineRoot,
      standGroup: standGroup,
      nacelleGroup: nacelleGroup,
      upperCutawayGroup: upperCutawayGroup,
      matCutawayFade: matCutawayFade,
      fanAssemblyGroup: fanAssemblyGroup,
      fanRotorGroup: fanRotorGroup,
      lpcGroup: lpcGroup,
      lpcRotors: lpcRotors,
      vbvDoors: vbvDoors,
      hpcGroup: hpcGroup,
      hpcRotors: hpcRotors,
      hpcVsvBlades: hpcVsvBlades,
      combustorGroup: combustorGroup,
      flameGroup: flameGroup,
      hptGroup: hptGroup,
      hptRotors: hptRotors,
      lptGroup: lptGroup,
      lptRotors: lptRotors,
      spoolsGroup: spoolsGroup,
      n1ShaftGroup: n1ShaftGroup,
      n2ShaftGroup: n2ShaftGroup,
      agbGroup: agbGroup,
      towerShaftGroup: towerShaftGroup,
      gear1Group: gear1Group,
      gear2Group: gear2Group,
      gear3Group: gear3Group,
      flowGroup: flowGroup,
      flowStreaks: flowStreaks,
      anchors: anchors
    };
  }

  // ============================================================================
  // 6. SCENE-SPECIFIC CALLOUTS
  // ============================================================================
  function getSceneCallouts(sceneIdx) {
    switch (sceneIdx) {
      case 0: // intro_wide
        return [
          { anchor: 'fanTip', label: '3.25m CARBON FAN', side: 'left' },
          { anchor: 'nozzle', label: 'CORE EXHAUST NOZZLE', side: 'right' }
        ];
      case 1: // cutaway_split
        return [
          { anchor: 'bypassDuct', label: '90% COLD BYPASS (1,215 kg/s)', side: 'left' },
          { anchor: 'combustor', label: '10% CORE FLOW (135 kg/s)', side: 'right' }
        ];
      case 2: // intake_fan
        return [
          { anchor: 'fanTip', label: '22 SWEPT BLADES (2,550 RPM)', side: 'left' },
          { anchor: 'ogv', label: '48 OUTLET GUIDE VANES', side: 'right' }
        ];
      case 3: // lpc_booster
        return [
          { anchor: 'lpc', label: '3-STAGE LPC BOOSTER (3.0 BAR)', side: 'left' },
          { anchor: 'vbv', label: 'VARIABLE BLEED VALVES', side: 'right' }
        ];
      case 4: // hpc_compression
        return [
          { anchor: 'vsv', label: 'PIVOTING VSVs (0°–35°)', side: 'left' },
          { anchor: 'hpc', label: '10-STAGE HPC (42.0:1 OPR)', side: 'right' }
        ];
      case 5: // combustor_ignition
        return [
          { anchor: 'injector', label: '30 SWIRL INJECTORS (12°)', side: 'left' },
          { anchor: 'combustor', label: '1,780 K FLAME FRONT', side: 'right' }
        ];
      case 6: // hpt_drive
        return [
          { anchor: 'hpt', label: '2-STAGE SINGLE-CRYSTAL HPT', side: 'right' },
          { anchor: 'n2Shaft', label: 'N2 SPOOL (10,850 RPM)', side: 'left' }
        ];
      case 7: // lpt_expansion
        return [
          { anchor: 'lpt', label: '6-STAGE LPT EXPANSION', side: 'right' },
          { anchor: 'n1Shaft', label: 'DRIVES N1 FAN SHAFT', side: 'left' }
        ];
      case 8: // dual_spool_kinematics
        return [
          { anchor: 'n1Shaft', label: 'N1 INNER (2,550 RPM)', side: 'left' },
          { anchor: 'n2Shaft', label: 'N2 OUTER (4.255× FASTER)', side: 'right' },
          { anchor: 'agb', label: 'AGB INVERSE SPUR (+30/-45/+20T)', side: 'right' }
        ];
      case 9: // exhaust_thrust
        return [
          { anchor: 'bypassDuct', label: 'COLD BYPASS (340 m/s)', side: 'left' },
          { anchor: 'nozzle', label: 'HOT CORE JET (540 m/s)', side: 'right' }
        ];
      case 10: // full_power_cycle
        return [
          { anchor: 'fanTip', label: '288 K INTAKE', side: 'left' },
          { anchor: 'combustor', label: '1,780 K IGNITION', side: 'right' }
        ];
      case 11: // outro_hero
        return [
          { anchor: 'fanTip', label: 'GE90-115B • 513 kN', side: 'left' },
          { anchor: 'nozzle', label: 'OPR 42.0:1 • BPR 9.0:1', side: 'right' }
        ];
      default:
        return [];
    }
  }

  // ============================================================================
  // 7. REACT + THREE.JS STAGE COMPONENT
  // ============================================================================
  window.Stage3DApp = function Stage3DApp(props) {
    var timeSec = clamp(Number(props.timeSec) || 0, 0, 60);
    var mountRef = React.useRef(null);
    var engineRef = React.useRef(null);

    React.useEffect(function () {
      var container = mountRef.current;
      if (!container) return;

      var renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
      renderer.setSize(1080, 1920);
      renderer.setPixelRatio(1);
      renderer.setClearColor(0x0E1015, 1);
      renderer.setScissorTest(true);
      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      var scene = new THREE.Scene();
      scene.background = new THREE.Color(0x0E1015);
      scene.fog = new THREE.Fog(0x0E1015, 34, 85);

      var camera = new THREE.PerspectiveCamera(42, 1080 / 1920, 0.25, 200);
      var subCamera = new THREE.PerspectiveCamera(36, 1080 / 680, 0.25, 200);

      var world = buildJetEngineWorld(scene);

      engineRef.current = {
        renderer: renderer,
        scene: scene,
        camera: camera,
        subCamera: subCamera,
        world: world
      };

      return function () {
        renderer.dispose();
        if (renderer.domElement && renderer.domElement.parentNode === container) {
          container.removeChild(renderer.domElement);
        }
        engineRef.current = null;
      };
    }, []);

    var scState = getSceneState(timeSec);
    var sc = scState.scene;
    var beatSync = getBeatSyncState(timeSec);
    var kin = getKinematics(timeSec);
    var camState = getCameraState(timeSec);

    // Split-screen transition factor (Scenes 6 & 9 use dual-viewport cutaway)
    var splitFactor = sc.split ? 1.0 : 0.0;
    if (sc.split && scState.localT < 0.08) {
      splitFactor = smoothstep(0.0, 0.08, scState.localT);
    } else if (sc.split && scState.localT > 0.92) {
      splitFactor = 1.0 - smoothstep(0.92, 1.0, scState.localT);
    }
    var topVpH = Math.round(lerp(1920, 1240, splitFactor));
    var botVpH = 1920 - topVpH;

    var projectedCallouts = [];

    if (engineRef.current) {
      var eng = engineRef.current;
      var w = eng.world;

      // 1. Assembly Isolation (6+ distinct mechanical assemblies across middle scenes)
      var asm = sc.assembly;
      var isFull = (asm === 'full_nacelle' || asm === 'full_cutaway');

      w.standGroup.visible = isFull;
      w.nacelleGroup.visible = isFull || asm === 'isolated_fan';
      w.upperCutawayGroup.visible = isFull;
      w.upperCutawayGroup.position.y = kin.cutawayOpen * 1.85;
      w.matCutawayFade.opacity = lerp(1.0, 0.12, kin.cutawayOpen);

      w.fanAssemblyGroup.visible = isFull || asm === 'isolated_fan';
      w.lpcGroup.visible = isFull || asm === 'isolated_lpc' || asm === 'isolated_hpc';
      w.hpcGroup.visible = isFull || asm === 'isolated_hpc' || asm === 'isolated_combustor';
      w.combustorGroup.visible = isFull || asm === 'isolated_combustor' || asm === 'isolated_hpt';
      w.hptGroup.visible = isFull || asm === 'isolated_hpt' || asm === 'isolated_lpt';
      w.lptGroup.visible = isFull || asm === 'isolated_lpt' || asm === 'isolated_spools_agb';
      w.spoolsGroup.visible = isFull || asm === 'isolated_spools_agb' || asm === 'isolated_lpc' || asm === 'isolated_hpc' || asm === 'isolated_hpt' || asm === 'isolated_lpt';
      w.agbGroup.visible = (asm === 'full_cutaway' || asm === 'isolated_spools_agb');
      w.flowGroup.visible = isFull || asm === 'isolated_fan' || asm === 'isolated_combustor';

      // 2. Continuous Kinematics (Zero frozen frames, exact gear & spool ratios)
      w.fanRotorGroup.rotation.x = kin.phaseN1;
      for (var li = 0; li < w.lpcRotors.length; li++) {
        w.lpcRotors[li].rotation.x = kin.phaseN1;
      }
      for (var lpi = 0; lpi < w.lptRotors.length; lpi++) {
        w.lptRotors[lpi].rotation.x = kin.phaseN1;
      }
      for (var hi = 0; hi < w.hpcRotors.length; hi++) {
        w.hpcRotors[hi].rotation.x = kin.phaseN2;
      }
      for (var hti = 0; hti < w.hptRotors.length; hti++) {
        w.hptRotors[hti].rotation.x = kin.phaseN2;
      }

      // Dual Concentric Shafts (N1 inner, N2 outer co-rotating 4.255x faster)
      w.n1ShaftGroup.rotation.x = kin.phaseN1;
      w.n2ShaftGroup.rotation.x = kin.phaseN2;

      // Radial Tower Shaft & AGB Inverse Spur Gear Train
      w.towerShaftGroup.rotation.y = kin.phaseTower;
      w.gear1Group.rotation.z = kin.phaseAgb1;
      w.gear2Group.rotation.z = kin.phaseAgb2; // Negative sign!
      w.gear3Group.rotation.z = kin.phaseAgb3; // Positive sign!

      // VSV Pivoting & VBV Doors
      var vsvRad = (kin.vsvDeg * Math.PI) / 180;
      for (var vi = 0; vi < w.hpcVsvBlades.length; vi++) {
        w.hpcVsvBlades[vi].rotation.y = -0.30 - vsvRad;
      }
      var vbvRad = (kin.vbvPct / 100.0) * 0.65;
      for (var vbi = 0; vbi < w.vbvDoors.length; vbi++) {
        w.vbvDoors[vbi].rotation.z = vbvRad;
      }

      // Combustor Flame Pulse
      var flameScale = 0.85 + 0.15 * Math.sin(timeSec * 24.0) + 0.08 * beatSync.beatPulse;
      w.flameGroup.scale.set(flameScale, 1.0, 1.0);
      w.flameGroup.rotation.x = timeSec * 4.5;

      // Sleek Airflow Chevron Streaks along TubeGeometry curves
      var flowSpeed = 0.45 * kin.spoolFactor * (kin.isSlowMo ? 0.30 : 1.0);
      for (var fi = 0; fi < w.flowStreaks.length; fi++) {
        var st = w.flowStreaks[fi];
        var uPos = (st.offset + timeSec * flowSpeed) % 1.0;
        var pt = st.curve.getPointAt(uPos);
        st.mesh.position.copy(pt);
        st.mesh.visible = kin.spoolFactor > 0.08;
      }

      // 3. Camera Update (Main Viewport)
      eng.camera.aspect = 1080 / topVpH;
      eng.camera.updateProjectionMatrix();
      eng.camera.position.set(camState.pos[0], camState.pos[1], camState.pos[2]);
      eng.camera.lookAt(camState.tgt[0], camState.tgt[1], camState.tgt[2]);
      eng.camera.updateMatrixWorld();

      eng.renderer.setViewport(0, botVpH, 1080, topVpH);
      eng.renderer.setScissor(0, botVpH, 1080, topVpH);
      eng.renderer.render(eng.scene, eng.camera);

      // 4. Split-Screen Secondary Macro Viewport (Scenes 6 & 9)
      if (botVpH > 8) {
        eng.subCamera.aspect = 1080 / botVpH;
        eng.subCamera.updateProjectionMatrix();
        if (sc.splitMode === 'combustor_macro') {
          eng.subCamera.position.set(0.65, 0.25, 3.75);
          eng.subCamera.lookAt(0.65, -0.25, 0.0);
        } else {
          // AGB Inverse Spur Gear Train face-on macro (shifted above bottom telemetry cards)
          eng.subCamera.position.set(0.45, -1.24, 3.65);
          eng.subCamera.lookAt(0.45, -1.24, 0.0);
        }
        eng.renderer.setViewport(0, 0, 1080, botVpH);
        eng.renderer.setScissor(0, 0, 1080, botVpH);
        eng.renderer.render(eng.scene, eng.subCamera);
      }

      // 5. Project 3D Callout Anchors to Screen Coordinates
      var calloutDefs = getSceneCallouts(scState.idx);
      var tmpV = new THREE.Vector3();
      var maxBy = Math.min(1440, topVpH - 76);

      for (var ci = 0; ci < calloutDefs.length; ci++) {
        var co = calloutDefs[ci];
        var anchorObj = w.anchors[co.anchor];
        if (!anchorObj) continue;
        anchorObj.getWorldPosition(tmpV);
        tmpV.project(eng.camera);
        if (tmpV.z > 1.0) continue;

        var sx = (tmpV.x * 0.5 + 0.5) * 1080;
        var sy = (-tmpV.y * 0.5 + 0.5) * topVpH;
        if (sx < 40 || sx > 1040 || sy < 350 || sy > topVpH - 30) continue;

        var estW = co.label.length * 11.8 + 28;
        var maxBx = 900 - estW;
        var bx = co.side === 'right'
          ? clamp(sx + 68, 48, maxBx)
          : clamp(sx - 68 - estW, 48, maxBx);
        var by = clamp(sy - 52, 376, maxBy);
        var txLine = co.side === 'right' ? bx : bx + estW;

        projectedCallouts.push({
          label: co.label,
          ax: sx,
          ay: sy,
          bx: bx,
          by: by,
          tx: txLine,
          ty: by + 18,
          estW: estW,
          side: co.side
        });
      }

      for (var c1 = 1; c1 < projectedCallouts.length; c1++) {
        for (var c0 = 0; c0 < c1; c0++) {
          var aCo = projectedCallouts[c0];
          var bCo = projectedCallouts[c1];
          var xOverlap = (bCo.bx < aCo.bx + aCo.estW + 14) && (bCo.bx + bCo.estW + 14 > aCo.bx);
          if (xOverlap && Math.abs(bCo.by - aCo.by) < 48) {
            bCo.by = clamp(aCo.by + 52, 376, maxBy);
            bCo.ty = bCo.by + 18;
          }
        }
      }
    }

    // ============================================================================
    // 8. SIGNATURE RETRO-TECHNICAL HUD (1080x1920)
    // ============================================================================
    var meterVal = sc.meterLabel === 'THRUST' ? Math.round(kin.thrustKn) :
      sc.meterLabel === 'AIRFLOW' ? Math.round(kin.airflowKgs) :
      sc.meterLabel === 'BYPASS' ? Math.round(kin.bypassThrustKn) :
      sc.meterLabel === 'PRESS' ? '3.0' :
      sc.meterLabel === 'OPR' ? kin.opr.toFixed(1) :
      sc.meterLabel === 'EGT' ? Math.round(kin.egtK) :
      sc.meterLabel === 'N2' ? Math.round(kin.n2Rpm) :
      sc.meterLabel === 'POWER' ? '74.5' :
      sc.meterLabel === 'RATIO' ? '4.26' : Math.round(kin.thrustKn);

    var meterPct = clamp(Number(meterVal) / sc.meterMax, 0, 1);
    var forceBarHeight = Math.round(lerp(860, 480, splitFactor));

    return e('div', {
      style: {
        width: 1080, height: 1920, position: 'relative', overflow: 'hidden',
        background: '#0E1015', fontFamily: '"Inter", "Segoe UI", sans-serif',
        userSelect: 'none'
      }
    },
      // WebGL Canvas Mount
      e('div', {
        ref: mountRef,
        style: {
          width: 1080, height: 1920, position: 'absolute', inset: 0,
          filter: beatSync.motionBlurPx > 0.2 ? ('blur(' + beatSync.motionBlurPx.toFixed(1) + 'px)') : 'none'
        }
      }),

      // Split-Screen Yellow Divider
      splitFactor > 0.01 && e('div', {
        style: {
          position: 'absolute', left: 0, right: 0, top: topVpH - 2, height: 4,
          background: '#F5B727', boxShadow: '0 0 12px rgba(245,183,39,0.55)',
          opacity: splitFactor, zIndex: 15
        }
      }),

      // Split-Screen Bottom Macro Label Pill
      splitFactor > 0.5 && e('div', {
        style: {
          position: 'absolute', left: 48, top: topVpH + 18, zIndex: 25,
          background: '#080A0E', border: '2px solid #38BDF8',
          color: '#38BDF8', padding: '8px 16px', fontSize: 18,
          fontWeight: 900, letterSpacing: '0.08em'
        }
      }, sc.splitMode === 'combustor_macro'
        ? 'MACRO VIEW: 30 SWIRL INJECTORS & TOROIDAL FLAME'
        : 'MACRO VIEW: AGB INVERSE SPUR MESH (+30T / -45T / +20T)'),

      // Finished Ending Resolved Status Pill (Scene 12)
      sc.isEnding && e('div', {
        style: {
          position: 'absolute', left: '50%', bottom: 280,
          transform: 'translateX(-50%)',
          zIndex: 30, background: '#080A0E', border: '2px solid #10B981',
          color: '#10B981', padding: '12px 26px', fontSize: 22,
          fontWeight: 900, letterSpacing: '0.12em', whiteSpace: 'nowrap'
        }
      }, 'BRAYTON CYCLE LOCKED • 513 kN TAKEOFF THRUST'),

      // SVG Yellow Leader-Line Callouts
      e('svg', {
        width: 1080, height: 1920,
        style: { position: 'absolute', inset: 0, pointerEvents: 'none', zIndex: 20 }
      },
        projectedCallouts.map(function (co, idx) {
          var midX = co.side === 'right' ? co.tx - 16 : co.tx + 16;
          return e('g', { key: idx },
            e('circle', { cx: co.ax, cy: co.ay, r: 5, fill: '#F5B727', stroke: '#080A0E', strokeWidth: 2 }),
            e('polyline', {
              points: co.ax + ',' + co.ay + ' ' + midX + ',' + co.ty + ' ' + co.tx + ',' + co.ty,
              fill: 'none', stroke: '#F5B727', strokeWidth: 2.5
            })
          );
        })
      ),

      // Callout Pill Boxes
      projectedCallouts.map(function (co, idx) {
        return e('div', {
          key: 'tag-' + idx,
          style: {
            position: 'absolute', left: co.bx, top: co.by, zIndex: 22,
            background: '#080A0E', border: '2px solid #F5B727',
            color: '#F5B727', padding: '6px 12px', fontSize: 18,
            fontWeight: 800, letterSpacing: '0.06em', whiteSpace: 'nowrap'
          }
        }, co.label);
      }),

      // Top-Left Speed Mode Pill ([►REAL SPEED] / [||SLOW-MO])
      e('div', {
        style: {
          position: 'absolute', left: 48, top: 56, zIndex: 30,
          background: '#080A0E',
          border: '2px solid ' + (sc.slowMo ? '#38BDF8' : '#F5B727'),
          color: sc.slowMo ? '#38BDF8' : '#F5B727',
          padding: '10px 18px', fontSize: 20, fontWeight: 900,
          letterSpacing: '0.10em'
        }
      }, sc.slowMo ? '|| SLOW-MO • GE90-115B' : '► REAL SPEED • GE90-115B'),

      // Top-Right Scene Counter
      e('div', {
        style: {
          position: 'absolute', right: 48, top: 56, zIndex: 30,
          background: '#080A0E', border: '2px solid #2E3442',
          color: '#94A3B8', padding: '10px 18px', fontSize: 20,
          fontWeight: 800, letterSpacing: '0.08em', fontVariantNumeric: 'tabular-nums'
        }
      }, String(sc.id).padStart(2, '0') + ' / 12'),

      // Top-Center Title Box (y=126)
      e('div', {
        style: {
          position: 'absolute', left: '50%', top: 126, transform: 'translateX(-50%)',
          width: 960, zIndex: 30, textAlign: 'center'
        }
      },
        e('div', {
          style: {
            background: '#080A0E', border: '2px solid #FFFFFF',
            padding: '16px 24px', fontSize: 42, fontWeight: 900,
            letterSpacing: '0.05em', color: '#FFFFFF', lineHeight: 1.1,
            whiteSpace: 'nowrap'
          }
        },
          sc.headline.map(function (word, wi) {
            if (!word) return null;
            return e('span', {
              key: wi,
              style: { color: wi === sc.accentIdx ? '#F5B727' : '#FFFFFF', marginRight: 14 }
            }, word);
          })
        ),
        e('div', {
          style: {
            marginTop: 8, background: 'rgba(8, 10, 14, 0.92)',
            border: '1px solid #2E3442', padding: '8px 18px',
            fontSize: 19, fontWeight: 700, letterSpacing: '0.08em', color: '#CBD5E1'
          }
        }, sc.sub)
      ),

      // Right-Side Vertical Force / Thermodynamic Gauge
      e('div', {
        style: {
          position: 'absolute', right: 20, top: 400, width: 96, height: forceBarHeight,
          zIndex: 25, display: 'flex', flexDirection: 'column', alignItems: 'center'
        }
      },
        e('div', {
          style: {
            fontSize: 14, fontWeight: 900, color: '#F5B727',
            letterSpacing: '0.08em', marginBottom: 8, whiteSpace: 'nowrap'
          }
        }, sc.meterLabel),
        e('div', {
          style: {
            width: 24, flex: 1, background: '#080A0E',
            border: '2px solid #2E3442', position: 'relative', overflow: 'hidden'
          }
        },
          e('div', {
            style: {
              position: 'absolute', left: 0, right: 0, bottom: 0,
              height: (meterPct * 100).toFixed(1) + '%',
              background: (sc.meterLabel === 'EGT' || sc.meterLabel === 'OPR') ? '#FF5500' : '#F5B727'
            }
          })
        ),
        e('div', {
          style: {
            fontSize: 15, fontWeight: 800, color: '#FFFFFF', marginTop: 8,
            whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums'
          }
        }, meterVal + ' ' + sc.meterUnit)
      ),

      // Bottom Dual Telemetry Boxes (y=1540..1760)
      e('div', {
        style: {
          position: 'absolute', left: 48, right: 48, bottom: 130,
          display: 'flex', justifyContent: 'space-between', gap: 24, zIndex: 30
        }
      },
        // Bottom-Left: N1 Fan & N2 Core RPM + BPF
        e('div', {
          style: {
            flex: 1, background: '#080A0E', border: '2px solid #FFFFFF',
            padding: '18px 24px'
          }
        },
          e('div', { style: { fontSize: 17, fontWeight: 800, color: '#94A3B8', letterSpacing: '0.1em' } },
            'N1 FAN / N2 CORE RPM'),
          e('div', { style: { fontSize: 38, fontWeight: 900, color: '#F5B727', marginTop: 4, fontVariantNumeric: 'tabular-nums' } },
            Math.round(kin.n1Rpm) + ' ',
            e('span', { style: { fontSize: 20, color: '#FFFFFF' } }, 'N1'),
            e('span', { style: { fontSize: 24, color: '#38BDF8', marginLeft: 14, fontVariantNumeric: 'tabular-nums' } },
              '/ ' + Math.round(kin.n2Rpm) + ' N2')
          )
        ),
        // Bottom-Right: OPR & Thrust / EGT
        e('div', {
          style: {
            flex: 1, background: '#080A0E', border: '2px solid #FFFFFF',
            padding: '18px 24px', textAlign: 'right'
          }
        },
          e('div', { style: { fontSize: 17, fontWeight: 800, color: '#94A3B8', letterSpacing: '0.1em' } },
            'OPR / THRUST / EGT'),
          e('div', { style: { fontSize: 38, fontWeight: 900, color: '#38BDF8', marginTop: 4, fontVariantNumeric: 'tabular-nums' } },
            kin.opr.toFixed(1) + ':1 ',
            e('span', { style: { fontSize: 22, color: '#F5B727', marginLeft: 10, fontVariantNumeric: 'tabular-nums' } },
              Math.round(kin.thrustKn) + ' kN'),
            e('span', { style: { fontSize: 20, color: '#FF6B2B', marginLeft: 10, fontVariantNumeric: 'tabular-nums' } },
              Math.round(kin.egtK) + ' K')
          )
        )
      )
    );
  };
})();
