// ============================================================================
// KOENIGSEGG JESKO — 9-SPEED LIGHT SPEED TRANSMISSION (LST) 3D EXPLAINER
// 60.0s (12 Scenes x 5.0s) • 9:16 Portrait (1080x1920) • Three.js r158 PBR
// ============================================================================

(function () {
  'use strict';

  window.TOTAL_DURATION = 60.0;
  var BPM = 134.0;
  var FINAL_DRIVE = 3.364;
  var TIRE_CIRC_M = 2.22;

  var clamp = function (v, a, b) {
    return Math.max(a, Math.min(b, v));
  };

  var lerp = function (a, b, t) {
    return a + (b - a) * clamp(t, 0, 1);
  };

  var smoothstep = function (a, b, x) {
    var t = clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  };

  // Published LST Gear Ratios & Stage Matrix (Exact 1-to-1 Bijection: C1..C3 = A1..A3, C6..C4 = B1..B3)
  var GEAR_TABLE = {
    'N': { ratio: 0.000, stageA: 0, stageB: 0, clutches: [] },
    '1': { ratio: 4.720, stageA: 1, stageB: 1, clutches: [1, 6] },
    '2': { ratio: 3.644, stageA: 2, stageB: 1, clutches: [2, 6] },
    '3': { ratio: 2.874, stageA: 3, stageB: 1, clutches: [3, 6] },
    '4': { ratio: 2.250, stageA: 1, stageB: 2, clutches: [1, 5] },
    '5': { ratio: 1.737, stageA: 2, stageB: 2, clutches: [2, 5] },
    '6': { ratio: 1.370, stageA: 3, stageB: 2, clutches: [3, 5] },
    '7': { ratio: 1.078, stageA: 1, stageB: 3, clutches: [1, 4] },
    '8': { ratio: 0.833, stageA: 2, stageB: 3, clutches: [2, 4] },
    '9': { ratio: 0.657, stageA: 3, stageB: 3, clutches: [3, 4] },
    'R': { ratio: 6.638, stageA: 1, stageB: 1, clutches: [7] },
  };

  function applyGearClutches(clutches, gear, bar) {
    var g = GEAR_TABLE[gear];
    if (!g || !g.clutches) return;
    for (var i = 0; i < g.clutches.length; i++) {
      clutches[g.clutches[i] - 1] = bar;
    }
  }

  var SCENES = [
    {
      tag: '01 // KOENIGSEGG JESKO ATTACK',
      title: '9 GEARS • 7 CLUTCHES • ZERO FLYWHEEL',
      sub: 'Light Speed Transmission on Angelholm test tarmac',
      badge: '90 KG WET',
      badgeTone: 'amber',
      mode: 'hero',
    },
    {
      tag: '02 // 5.0L FLAT-PLANE TWIN-TURBO V8',
      title: '0.213s Free-Rev to 8,500 RPM Redline',
      sub: '180-deg Dievar crank • Response System 20 bar air blast',
      badge: 'ZERO FLYWHEEL',
      badgeTone: 'amber',
      mode: 'tech',
    },
    {
      tag: '03 // CONVENTIONAL DCT BOTTLENECK',
      title: 'Sequential Stairstep: 7 → 6 → 5 → 4',
      sub: 'Coaxial DCTs cannot skip shafts — 380 ms torque gaps',
      badge: 'TORQUE LOSS',
      badgeTone: 'red',
      mode: 'dct',
    },
    {
      tag: '04 // STRIPPING THE DEAD WEIGHT',
      title: 'Flywheel & All Synchro Rings Deleted',
      sub: 'No dual-mass disc, no coaxial sleeves, no selector forks',
      badge: '-35 KG SAVED',
      badgeTone: 'cyan',
      mode: 'tech',
    },
    {
      tag: '05 // 3-SHAFT PARALLEL CLUSTER',
      title: 'S_IN → S_MID → S_OUT Triangular Layout',
      sub: '50% shorter casing than conventional 7-speed transaxles',
      badge: '3 SHAFTS',
      badgeTone: 'cyan',
      mode: 'tech',
    },
    {
      tag: '06 // 3×3 MULTIPLICATION MATRIX',
      title: 'Stage A (3 Gears) × Stage B (3 Ranges)',
      sub: 'Constant helical mesh pairs yield 9 forward speeds',
      badge: '3 × 3 = 9 SPD',
      badgeTone: 'cyan',
      mode: 'tech',
    },
    {
      tag: '07 // 7 WET MULTI-PLATE CLUTCHES',
      title: '22.4 Bar Direct Hydraulic Actuation',
      sub: 'C1–C6 forward packs + C7 reverse • < 2 ms stroke',
      badge: '22.4 BAR',
      badgeTone: 'amber',
      mode: 'tech',
    },
    {
      tag: '08 // CONSTANT-MESH KINEMATICS',
      title: 'Exact Inverse Tooth Ratios: ω2 = -ω1(Z1/Z2)',
      sub: 'Z_sum A=56 • Z_sum B=60 • zero balk-ring delay',
      badge: 'CONSTANT MESH',
      badgeTone: 'cyan',
      mode: 'tech',
    },
    {
      tag: '09 // UPOD PREDICTIVE CRUISE',
      title: 'Cruising 7th Gear (1.078:1) • C1 + C4 Locked',
      sub: 'ECU scans throttle, steering & brake sensors live',
      badge: 'UPOD ARMED',
      badgeTone: 'cyan',
      mode: 'tech',
    },
    {
      tag: '10 // DIRECT 7TH → 4TH LIGHT-SPEED JUMP',
      title: 'C4 Releases as C5 Locks (C1·C4 → C1·C5) in 20 ms',
      sub: '2.087× ratio snap: 3,570 → 7,450 RPM instantaneously',
      badge: '20 MS JUMP',
      badgeTone: 'amber',
      mode: 'tech',
    },
    {
      tag: '11 // 6TH & 5TH VANISH COMPLETELY',
      title: 'Full 1.8–2.2 Bar E85 Twin-Turbo Surge in 4th',
      sub: 'C3·C5 (6th) and C2·C5 (5th) bypassed — 8,500 RPM pull',
      badge: 'SKIPPED 6·5',
      badgeTone: 'emerald',
      mode: 'tech',
    },
    {
      tag: '12 // PURE MECHANICAL LIGHT SPEED',
      title: '9 GEARS • 7 CLUTCHES • 20 MS UPOD',
      sub: 'Koenigsegg Jesko — 1,600 hp E85 Hypercar Benchmark',
      badge: '1,600 HP E85',
      badgeTone: 'amber',
      mode: 'hero',
    },
  ];

  // Single Source of Truth Telemetry & Physics Evaluator
  function computeJeskoState(t) {
    t = clamp(t, 0, 60.0);
    var idx = Math.min(11, Math.max(0, Math.floor(t / 5.0)));
    var gear = '7';
    var rpm = 3200;
    var boost = 0.25;
    var shiftMs = 20;
    var clutches = [0, 0, 0, 0, 0, 0, 0]; // bar (0..22.4)
    var torqueCut = 0.0;
    var jumpArc = 0.0;
    var skippedMask = false;

    if (t < 5.0) {
      // Scene 1: Jesko Attack rolling pull G1 -> G2 -> G3
      if (t < 2.2) {
        gear = '1';
        rpm = lerp(3200, 7900, smoothstep(0.0, 2.15, t));
        boost = lerp(0.35, 1.45, smoothstep(0.4, 2.1, t));
        applyGearClutches(clutches, gear, 20.8);
      } else if (t < 3.6) {
        gear = '2';
        rpm = lerp(6100, 7600, smoothstep(2.2, 3.55, t));
        boost = lerp(1.35, 1.68, smoothstep(2.2, 3.5, t));
        applyGearClutches(clutches, gear, 21.4);
      } else {
        gear = '3';
        rpm = lerp(5990, 6800, smoothstep(3.6, 5.0, t));
        boost = lerp(1.52, 1.70, smoothstep(3.6, 5.0, t));
        applyGearClutches(clutches, gear, 21.8);
      }
    } else if (t < 10.0) {
      // Scene 2: Flat-plane V8 zero-flywheel snap (1,200 -> 8,500 RPM in 0.213s at t=6.50s!)
      gear = 'N';
      if (t < 6.45) {
        rpm = lerp(1200, 1280, smoothstep(5.0, 6.45, t));
        boost = 0.05;
      } else if (t < 6.72) {
        // 0.213s snap!
        var uSnap = smoothstep(6.48, 6.70, t);
        rpm = lerp(1280, 8500, uSnap);
        boost = lerp(0.15, 1.65, uSnap);
      } else if (t < 8.4) {
        rpm = lerp(8500, 6400, smoothstep(6.72, 8.4, t));
        boost = lerp(1.65, 0.72, smoothstep(6.72, 8.4, t));
      } else if (t < 8.7) {
        rpm = lerp(6400, 8450, smoothstep(8.4, 8.68, t));
        boost = lerp(0.72, 1.78, smoothstep(8.4, 8.7, t));
      } else {
        rpm = lerp(8450, 4200, smoothstep(8.7, 10.0, t));
        boost = lerp(1.78, 0.38, smoothstep(8.7, 10.0, t));
      }
    } else if (t < 15.0) {
      // Scene 3: Conventional DCT Sequential 7 -> 6 -> 5 -> 4 (380ms cuts)
      shiftMs = 380;
      if (t < 11.15) {
        gear = '7';
        rpm = lerp(3200, 3550, smoothstep(10.0, 11.15, t));
        boost = 0.35;
        applyGearClutches(clutches, gear, 18.0);
      } else if (t < 11.53) {
        gear = '7';
        rpm = lerp(3550, 2900, (t - 11.15) / 0.38);
        boost = 0.12;
        torqueCut = 1.0;
      } else if (t < 12.25) {
        gear = '6';
        rpm = lerp(4510, 4800, smoothstep(11.53, 12.25, t));
        boost = 0.65;
        applyGearClutches(clutches, gear, 18.0);
      } else if (t < 12.63) {
        gear = '6';
        rpm = lerp(4800, 3900, (t - 12.25) / 0.38);
        boost = 0.18;
        torqueCut = 1.0;
      } else if (t < 13.45) {
        gear = '5';
        rpm = lerp(6080, 6400, smoothstep(12.63, 13.45, t));
        boost = 0.92;
        applyGearClutches(clutches, gear, 18.0);
      } else if (t < 13.83) {
        gear = '5';
        rpm = lerp(6400, 5200, (t - 13.45) / 0.38);
        boost = 0.22;
        torqueCut = 1.0;
      } else {
        gear = '4';
        rpm = lerp(7100, 7450, smoothstep(13.83, 15.0, t));
        boost = 1.35;
        applyGearClutches(clutches, gear, 19.5);
      }
    } else if (t < 20.0) {
      // Scene 4: Dead Weight Strip (-35 kg)
      gear = '4';
      rpm = lerp(3200, 3850, smoothstep(15.0, 20.0, t));
      boost = 0.38;
      applyGearClutches(clutches, gear, 20.4);
    } else if (t < 25.0) {
      // Scene 5: 3-Shaft Parallel Geometry (S_IN / S_MID / S_OUT)
      gear = '4';
      rpm = lerp(3850, 4450, smoothstep(20.0, 25.0, t));
      boost = 0.62;
      applyGearClutches(clutches, gear, 21.0);
    } else if (t < 30.0) {
      // Scene 6: 3x3 Multiplication Matrix (cycles cleanly through 1st, 4th, 7th)
      var mPhase = (t - 25.0) / 5.0;
      if (mPhase < 0.34) {
        gear = '1';
      } else if (mPhase < 0.68) {
        gear = '4';
      } else {
        gear = '7';
      }
      applyGearClutches(clutches, gear, 21.2);
      rpm = lerp(4200, 5600, mPhase);
      boost = lerp(0.55, 1.15, mPhase);
    } else if (t < 35.0) {
      // Scene 7: 7 Wet Multi-Plate Clutches (22.4 bar sequential clamp showcase)
      gear = '4';
      rpm = lerp(4800, 6200, smoothstep(30.0, 35.0, t));
      boost = 1.15;
      var activeC = Math.min(6, Math.floor(((t - 30.0) / 5.0) * 7));
      applyGearClutches(clutches, gear, 12.0);
      clutches[activeC] = 22.4;
    } else if (t < 40.0) {
      // Scene 8: Constant-Mesh Kinematics
      gear = '4';
      rpm = lerp(3400, 5200, smoothstep(35.0, 40.0, t));
      boost = 0.85;
      applyGearClutches(clutches, gear, 22.0);
    } else if (t < 45.0) {
      // Scene 9: UPOD Cruising in 7th Gear (2,400 -> 3,570 RPM, C1 + C4)
      gear = '7';
      rpm = lerp(2400, 3570, smoothstep(40.0, 45.0, t));
      boost = lerp(0.18, 0.45, smoothstep(40.0, 45.0, t));
      applyGearClutches(clutches, gear, 21.6);
    } else if (t < 50.0) {
      // Scene 10: Climax Direct 7th -> 4th 20ms Jump at t = 46.80s! (C1+C4 -> C1+C5)
      if (t < 46.78) {
        gear = '7';
        rpm = 3570;
        boost = lerp(0.45, 0.92, smoothstep(45.0, 46.78, t));
        applyGearClutches(clutches, gear, 22.4);
      } else if (t < 46.86) {
        var uj = clamp((t - 46.78) / 0.08, 0, 1);
        gear = uj > 0.3 ? '4' : '7';
        rpm = lerp(3570, 7450, uj);
        boost = lerp(0.92, 1.55, uj);
        clutches[0] = 22.4;
        clutches[3] = lerp(22.4, 0, uj);
        clutches[4] = lerp(0, 22.4, uj);
        jumpArc = Math.sin(uj * Math.PI * 0.5);
      } else {
        gear = '4';
        rpm = lerp(7450, 7850, smoothstep(46.86, 50.0, t));
        boost = lerp(1.55, 1.85, smoothstep(46.86, 50.0, t));
        applyGearClutches(clutches, gear, 22.4);
        var fadeHold = 1.0 - smoothstep(48.4, 49.8, t);
        jumpArc = clamp((0.45 + 0.55 * Math.exp(-Math.pow((t - 46.86) / 0.95, 2))) * fadeHold, 0, 1);
      }
      skippedMask = t >= 46.80;
    } else if (t < 55.0) {
      // Scene 11: Skipped 6th & 5th + Full 1.8-2.2 bar Twin-Turbo Surge in 4th!
      gear = '4';
      rpm = lerp(7850, 8500, smoothstep(50.0, 54.6, t));
      boost = lerp(1.85, 2.20, smoothstep(50.0, 54.2, t));
      applyGearClutches(clutches, gear, 22.4);
      skippedMask = true;
    } else {
      // Scene 12: Jesko Finale (4th -> 5th -> 6th high-speed runway sweep)
      if (t < 56.6) {
        gear = '4';
        rpm = lerp(8500, 8500, (t - 55.0) / 1.6);
        boost = 2.15;
      } else if (t < 58.2) {
        gear = '5';
        rpm = lerp(6560, 8400, smoothstep(56.6, 58.2, t));
        boost = 2.08;
      } else {
        gear = '6';
        rpm = lerp(6620, 7600, smoothstep(58.2, 60.0, t));
        boost = 1.92;
      }
      applyGearClutches(clutches, gear, 22.4);
    }

    var gInfo = GEAR_TABLE[gear] || GEAR_TABLE['4'];
    var speedKmh = 0;
    if (gInfo.ratio > 0) {
      speedKmh = (rpm / (gInfo.ratio * FINAL_DRIVE)) * (TIRE_CIRC_M / 60.0) * 3.6;
    }
    var firingHz = (rpm / 60.0) * 4.0;

    return {
      sceneIdx: idx,
      scene: SCENES[idx],
      rpm: Math.round(rpm),
      rpmRaw: rpm,
      firingHz: firingHz,
      boost: boost,
      gear: gear,
      gearInfo: gInfo,
      speedKmh: speedKmh,
      shiftMs: shiftMs,
      clutches: clutches,
      torqueCut: torqueCut,
      jumpArc: jumpArc,
      skippedMask: skippedMask,
    };
  }

  // Monotonic Continuous Phase Integrator (prevents shaft teleports on gear shifts!)
  var PHASE_DT = 0.01;
  var PHASE_STEPS = 6001;
  var CRANK_PHASE = new Float32Array(PHASE_STEPS);
  var MID_PHASE = new Float32Array(PHASE_STEPS);
  var OUT_PHASE = new Float32Array(PHASE_STEPS);
  (function buildPhaseIntegrals() {
    var cAcc = 0;
    var mAcc = 0;
    var oAcc = 0;
    var stageARatios = [15 / 41, 18 / 38, 21 / 35];
    var stageBRatios = [22 / 38, 33 / 27, 43 / 17];
    for (var i = 0; i < PHASE_STEPS; i++) {
      CRANK_PHASE[i] = cAcc;
      MID_PHASE[i] = mAcc;
      OUT_PHASE[i] = oAcc;
      var t = i * PHASE_DT;
      var st = computeJeskoState(t);
      // Visual angular speed scaled cleanly so individual strokes & teeth read crisply at 30fps
      var visOmega = 6.0 + (st.rpmRaw / 8500.0) * 26.0;
      cAcc += visOmega * PHASE_DT;
      var sA = st.gearInfo.stageA || 1;
      var sB = st.gearInfo.stageB || 2;
      var wMid = -visOmega * stageARatios[sA - 1];
      var wOut = -wMid * stageBRatios[sB - 1];
      mAcc += wMid * PHASE_DT;
      oAcc += wOut * PHASE_DT;
    }
  })();

  function samplePhase(arr, t) {
    var f = clamp(t / PHASE_DT, 0, PHASE_STEPS - 1.0001);
    var i0 = Math.floor(f);
    var frac = f - i0;
    return arr[i0] * (1 - frac) + arr[i0 + 1] * frac;
  }

  // ==========================================================================
  // PROCEDURAL PBR TEXTURES (ALL LinearFilter — ZERO NearestFilter)
  // ==========================================================================

  function makeWetRunwayTexture() {
    var c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    var ctx = c.getContext('2d');

    ctx.fillStyle = '#070b12';
    ctx.fillRect(0, 0, 512, 512);

    var g = ctx.createLinearGradient(0, 0, 512, 0);
    g.addColorStop(0.0, 'rgba(3, 6, 12, 0.85)');
    g.addColorStop(0.26, 'rgba(18, 28, 44, 0.35)');
    g.addColorStop(0.5, 'rgba(42, 60, 88, 0.42)');
    g.addColorStop(0.74, 'rgba(18, 28, 44, 0.35)');
    g.addColorStop(1.0, 'rgba(3, 6, 12, 0.85)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);

    // Asphalt micro-aggregate & damp specular streaks
    for (var i = 0; i < 8500; i++) {
      var v = 9 + ((i * 37) % 18);
      ctx.fillStyle = 'rgb(' + v + ',' + (v + 3) + ',' + (v + 8) + ')';
      var px = ((Math.sin(i * 12.9898) * 43758.5453) % 1 + 1) % 1 * 512;
      var py = ((Math.sin(i * 78.233) * 43758.5453) % 1 + 1) % 1 * 512;
      ctx.fillRect(px, py, 2, 2);
    }

    // Angelholm white/amber runway edge stripes
    ctx.fillStyle = 'rgba(241, 245, 249, 0.65)';
    ctx.fillRect(42, 0, 8, 512);
    ctx.fillRect(462, 0, 8, 512);
    ctx.fillStyle = 'rgba(245, 158, 11, 0.45)';
    ctx.fillRect(58, 0, 4, 512);
    ctx.fillRect(450, 0, 4, 512);

    // Dashed runway centerline
    ctx.fillStyle = 'rgba(226, 232, 240, 0.42)';
    for (var d = 24; d < 512; d += 128) {
      ctx.fillRect(251, d, 10, 62);
    }

    var tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1, 26);
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.anisotropy = 8;
    return tex;
  }

  function makeNordicSkyTexture() {
    var c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    var ctx = c.getContext('2d');
    var g = ctx.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0.0, '#02050c');
    g.addColorStop(0.36, '#081226');
    g.addColorStop(0.64, '#132242');
    g.addColorStop(0.82, '#2d2538');
    g.addColorStop(0.91, '#58302b');
    g.addColorStop(1.0, '#060a12');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);

    for (var s = 0; s < 140; s++) {
      var sx = (Math.sin(s * 127.1) * 0.5 + 0.5) * 512;
      var sy = (Math.sin(s * 311.7) * 0.5 + 0.5) * 280;
      var sa = 0.22 + (s % 5) * 0.14;
      ctx.fillStyle = 'rgba(226, 232, 240, ' + sa.toFixed(2) + ')';
      ctx.fillRect(sx, sy, s % 7 === 0 ? 2 : 1, s % 7 === 0 ? 2 : 1);
    }

    // Swedish pine forest treeline silhouette along horizon
    ctx.fillStyle = '#040810';
    ctx.beginPath();
    ctx.moveTo(0, 450);
    for (var mx = 0; mx <= 512; mx += 6) {
      var ridge = 414 + Math.sin(mx * 0.03) * 10 + ((mx % 12 === 0) ? -6 : 4);
      ctx.lineTo(mx, ridge);
    }
    ctx.lineTo(512, 512);
    ctx.lineTo(0, 512);
    ctx.closePath();
    ctx.fill();

    var tex = new THREE.CanvasTexture(c);
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    return tex;
  }

  function makeBlueprintTexture() {
    var c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    var ctx = c.getContext('2d');
    var g = ctx.createRadialGradient(256, 256, 30, 256, 256, 360);
    g.addColorStop(0, '#0d1b30');
    g.addColorStop(1, '#02050b');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);

    ctx.strokeStyle = 'rgba(56, 189, 248, 0.10)';
    ctx.lineWidth = 1;
    for (var i = 0; i <= 512; i += 32) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 512); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(512, i); ctx.stroke();
    }
    var tex = new THREE.CanvasTexture(c);
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    return tex;
  }

  function makeCarbonWeaveTexture() {
    var c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#0f131a';
    ctx.fillRect(0, 0, 64, 64);
    for (var y = 0; y < 64; y += 8) {
      for (var x = 0; x < 64; x += 8) {
        ctx.fillStyle = ((x + y) / 8) % 2 === 0 ? '#1d2430' : '#0a0d13';
        ctx.fillRect(x, y, 7, 7);
      }
    }
    var tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(10, 10);
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    return tex;
  }

  function makeSoftGlowTexture(palette) {
    var c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    var ctx = c.getContext('2d');
    var g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
    if (palette === 'cyan') {
      g.addColorStop(0, 'rgba(224, 242, 254, 0.96)');
      g.addColorStop(0.32, 'rgba(56, 189, 248, 0.72)');
      g.addColorStop(0.7, 'rgba(2, 132, 199, 0.20)');
      g.addColorStop(1, 'rgba(2, 132, 199, 0.0)');
    } else if (palette === 'amber') {
      g.addColorStop(0, 'rgba(254, 243, 199, 0.96)');
      g.addColorStop(0.32, 'rgba(245, 158, 11, 0.74)');
      g.addColorStop(0.7, 'rgba(217, 119, 6, 0.22)');
      g.addColorStop(1, 'rgba(217, 119, 6, 0.0)');
    } else if (palette === 'emerald') {
      g.addColorStop(0, 'rgba(209, 250, 229, 0.96)');
      g.addColorStop(0.32, 'rgba(16, 185, 129, 0.74)');
      g.addColorStop(0.7, 'rgba(5, 150, 105, 0.22)');
      g.addColorStop(1, 'rgba(5, 150, 105, 0.0)');
    } else if (palette === 'red') {
      g.addColorStop(0, 'rgba(254, 202, 202, 0.92)');
      g.addColorStop(0.35, 'rgba(239, 68, 68, 0.72)');
      g.addColorStop(0.75, 'rgba(185, 28, 28, 0.22)');
      g.addColorStop(1, 'rgba(185, 28, 28, 0.0)');
    } else if (palette === 'e85') {
      g.addColorStop(0, 'rgba(240, 249, 255, 0.96)');
      g.addColorStop(0.28, 'rgba(56, 189, 248, 0.72)');
      g.addColorStop(0.65, 'rgba(245, 158, 11, 0.34)');
      g.addColorStop(1, 'rgba(234, 88, 12, 0.0)');
    } else {
      g.addColorStop(0, 'rgba(255, 247, 237, 0.96)');
      g.addColorStop(0.32, 'rgba(255, 90, 31, 0.75)');
      g.addColorStop(0.72, 'rgba(220, 38, 38, 0.24)');
      g.addColorStop(1, 'rgba(194, 65, 12, 0.0)');
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    var tex = new THREE.CanvasTexture(c);
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    return tex;
  }

  function makeLightPoolTexture(inner, mid, outer) {
    var c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    var ctx = c.getContext('2d');
    var g = ctx.createRadialGradient(128, 128, 6, 128, 128, 126);
    g.addColorStop(0, inner);
    g.addColorStop(0.4, mid);
    g.addColorStop(1, outer);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    var tex = new THREE.CanvasTexture(c);
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    return tex;
  }

  function makeStudioEnvTexture(renderer) {
    var pmrem = new THREE.PMREMGenerator(renderer);
    var envScene = new THREE.Scene();
    envScene.background = new THREE.Color('#08101c');
    var addPanel = function (color, intensity, pos, scale) {
      var m = new THREE.Mesh(
        new THREE.PlaneGeometry(1, 1),
        new THREE.MeshBasicMaterial({
          color: new THREE.Color(color).multiplyScalar(intensity),
          side: THREE.DoubleSide,
        })
      );
      m.position.set(pos[0], pos[1], pos[2]);
      m.scale.set(scale[0], scale[1], 1);
      m.lookAt(0, 0, 0);
      envScene.add(m);
    };
    addPanel('#e0f2fe', 2.8, [0, 12, 6], [20, 7]);
    addPanel('#38bdf8', 2.0, [-12, 4, -4], [12, 8]);
    addPanel('#f59e0b', 1.9, [12, 5, 4], [12, 7]);
    addPanel('#1e293b', 1.1, [0, -10, 0], [22, 22]);
    var rt = pmrem.fromScene(envScene, 0.04);
    pmrem.dispose();
    return rt.texture;
  }

  // ==========================================================================
  // PRECISION PROCEDURAL GEAR BUILDER (Extruded Involute-Profile Spur/Helical)
  // ==========================================================================

  function createPrecisionGear(pitchRadius, thickness, teethCount, material, helicalAngle, hubRadiusFrac) {
    var group = new THREE.Group();
    var module = (2 * pitchRadius) / teethCount;
    var addendum = module * 0.85;
    var dedendum = module * 1.05;
    var outerR = pitchRadius + addendum;
    var rootR = Math.max(0.024, pitchRadius - dedendum);

    // Extruded involute-like tooth ring
    var shape = new THREE.Shape();
    var step = (Math.PI * 2) / teethCount;
    for (var i = 0; i < teethCount; i++) {
      var a0 = i * step;
      var a1 = a0 + step * 0.18;
      var a2 = a0 + step * 0.30;
      var a3 = a0 + step * 0.52;
      var a4 = a0 + step * 0.64;
      var p0x = Math.cos(a0) * rootR, p0y = Math.sin(a0) * rootR;
      if (i === 0) shape.moveTo(p0x, p0y);
      else shape.lineTo(p0x, p0y);
      shape.lineTo(Math.cos(a1) * rootR, Math.sin(a1) * rootR);
      shape.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
      shape.lineTo(Math.cos(a3) * outerR, Math.sin(a3) * outerR);
      shape.lineTo(Math.cos(a4) * rootR, Math.sin(a4) * rootR);
    }
    shape.closePath();

    // Central bore hole + lightening holes on larger gears
    var boreR = Math.min(rootR * 0.42, 0.032);
    var borePath = new THREE.Path();
    borePath.absarc(0, 0, boreR, 0, Math.PI * 2, true);
    shape.holes.push(borePath);

    if (rootR > 0.115) {
      var lHoleR = rootR * 0.15;
      var lRingR = rootR * 0.64;
      for (var h = 0; h < 6; h++) {
        var ha = (h / 6) * Math.PI * 2;
        var lh = new THREE.Path();
        lh.absarc(Math.cos(ha) * lRingR, Math.sin(ha) * lRingR, lHoleR, 0, Math.PI * 2, true);
        shape.holes.push(lh);
      }
    }

    var gearGeo = new THREE.ExtrudeGeometry(shape, {
      depth: thickness,
      bevelEnabled: true,
      bevelThickness: 0.0025,
      bevelSize: 0.0020,
      bevelSegments: 2,
      curveSegments: 12,
    });
    gearGeo.translate(0, 0, -thickness * 0.5);

    // Subtle helical twist along Z if requested
    if (helicalAngle) {
      var posAttr = gearGeo.attributes.position;
      for (var vi = 0; vi < posAttr.count; vi++) {
        var vx = posAttr.getX(vi);
        var vy = posAttr.getY(vi);
        var vz = posAttr.getZ(vi);
        var twist = (vz / Math.max(0.01, thickness)) * helicalAngle;
        var ct = Math.cos(twist);
        var st = Math.sin(twist);
        posAttr.setXY(vi, vx * ct - vy * st, vx * st + vy * ct);
      }
      gearGeo.computeVertexNormals();
    }

    var bodyMesh = new THREE.Mesh(gearGeo, material);
    bodyMesh.castShadow = true;
    bodyMesh.receiveShadow = true;
    group.add(bodyMesh);

    // Machined collar hub
    var hubR = rootR * (hubRadiusFrac || 0.48);
    var hub = new THREE.Mesh(
      new THREE.CylinderGeometry(hubR, hubR, thickness * 1.24, 24),
      material
    );
    hub.rotation.x = Math.PI / 2;
    group.add(hub);

    return group;
  }

  // ==========================================================================
  // KOENIGSEGG JESKO ATTACK SCULPTED HYPERCAR BODY (4.61m x 2.03m x 1.21m)
  // ==========================================================================

  function buildJeskoBodyGeometry() {
    var NZ = 50;
    var NU = 36;
    var zMin = -2.30;
    var zMax = 2.31;
    var positions = [];
    var indices = [];

    for (var iz = 0; iz <= NZ; iz++) {
      var z = lerp(zMin, zMax, iz / NZ);
      // Width profile: sharp pointed nose -> wide front fender -> sculpted door waist -> wide rear haunch -> Kamm tail
      var wBase = 0.90;
      var noseTaper = 1.0 - 0.24 * Math.pow(clamp((-1.78 - z) / 0.52, 0, 1), 1.45);
      var fFlare = 0.13 * Math.exp(-Math.pow((z + 1.38) / 0.44, 2));
      var doorWaist = -0.05 * Math.exp(-Math.pow((z - 0.05) / 0.52, 2));
      var rFlare = 0.17 * Math.exp(-Math.pow((z - 1.32) / 0.58, 2));
      var tailTaper = 1.0 - 0.11 * Math.pow(clamp((z - 1.92) / 0.39, 0, 1), 1.4);
      var hw = (wBase + fFlare + doorWaist + rFlare) * noseTaper * tailTaper;

      var yBot = 0.125;

      // Sculpted shoulder beltline
      var yBelt = 0.62;
      if (z < -1.55) {
        yBelt = lerp(0.32, 0.65, smoothstep(0, 1, clamp((z + 2.30) / 0.75, 0, 1)));
      } else if (z < -0.92) {
        yBelt = lerp(0.65, 0.63, clamp((z + 1.55) / 0.63, 0, 1));
      } else if (z > 0.30) {
        yBelt = lerp(0.63, 0.76, Math.sin(clamp((z - 0.30) / 2.01, 0, 1) * Math.PI * 0.74));
      }
      yBelt += 0.07 * Math.exp(-Math.pow((z + 1.38) / 0.38, 2));
      yBelt += 0.10 * Math.exp(-Math.pow((z - 1.30) / 0.50, 2));

      // Centerline hood -> recessed cockpit -> long rear engine deck
      var yCenter = yBelt + 0.04;
      if (z < -0.95) {
        yCenter = lerp(0.28, 0.66, Math.pow(clamp((z + 2.30) / 1.35, 0, 1), 0.74));
      } else if (z < 0.70) {
        yCenter = 0.52;
      } else {
        yCenter = lerp(0.84, 0.72, clamp((z - 0.70) / 1.61, 0, 1));
      }

      for (var iu = 0; iu <= NU; iu++) {
        var ang = (iu / NU) * Math.PI * 2;
        var sx = Math.sin(ang);
        var cy = Math.cos(ang);
        var x = 0;
        var y = 0;
        if (cy >= 0) {
          var deckW = (z >= -0.95 && z <= 0.70) ? hw * 0.70 : hw * 0.88;
          var wBlend = lerp(hw, deckW, smoothstep(0.05, 0.55, cy));
          x = sx * wBlend * Math.sqrt(Math.max(0, 1 - Math.pow(cy, 2.2)));
          y = lerp(yBelt, yCenter, Math.pow(cy, 0.82));
        } else {
          var tDn = -cy;
          x = sx * hw * (1.0 - 0.14 * Math.pow(tDn, 1.8));
          y = lerp(yBelt, yBot, Math.pow(tDn, 0.92));
        }
        if (iz === 0 || iz === NZ) {
          x *= 0.78;
          y = lerp(y, (yBot + yBelt) * 0.5, 0.25);
        }
        positions.push(x, y, z);
      }
    }

    var stride = NU + 1;
    for (var iz2 = 0; iz2 < NZ; iz2++) {
      for (var iu2 = 0; iu2 < NU; iu2++) {
        var a = iz2 * stride + iu2;
        var b = (iz2 + 1) * stride + iu2;
        var c = (iz2 + 1) * stride + (iu2 + 1);
        var d = iz2 * stride + (iu2 + 1);
        indices.push(a, b, d, b, c, d);
      }
    }
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    g.setIndex(indices);
    g.computeVertexNormals();
    return g;
  }

  function buildJeskoCanopyGeometry(zStart, zEnd, isRoof) {
    var NZc = 18;
    var NUc = 18;
    var pos = [];
    var idx = [];
    for (var iz = 0; iz <= NZc; iz++) {
      var z = lerp(zStart, zEnd, iz / NZc);
      var yTop = 1.19;
      if (z < -0.20) {
        yTop = lerp(0.66, 1.19, smoothstep(0, 1, clamp((z + 0.95) / 0.75, 0, 1)));
      } else {
        yTop = lerp(1.19, 0.84, Math.pow(clamp((z + 0.20) / 1.10, 0, 1), 1.32));
      }
      var yBase = lerp(0.64, 0.74, clamp((z + 0.95) / 1.85, 0, 1));
      var hw = 0.68 - 0.14 * Math.pow(clamp((z + 0.05) / 0.95, 0, 1), 1.3);
      var roofHw = hw * 0.76;

      for (var iu = 0; iu <= NUc; iu++) {
        var u = iu / NUc;
        var ang = (u - 0.5) * Math.PI;
        var sx = Math.sin(ang);
        var cy = Math.cos(ang);
        var x = sx * lerp(hw, roofHw, Math.pow(cy, 1.4));
        var y = lerp(yBase, yTop, Math.pow(cy, 0.74));
        if (isRoof) {
          x = (u - 0.5) * 2.0 * roofHw;
          y = yTop + 0.012 * Math.cos((u - 0.5) * Math.PI);
        }
        pos.push(x, y, z);
      }
    }
    var st = NUc + 1;
    for (var iz2 = 0; iz2 < NZc; iz2++) {
      for (var iu2 = 0; iu2 < NUc; iu2++) {
        var a = iz2 * st + iu2;
        var b = (iz2 + 1) * st + iu2;
        var c = (iz2 + 1) * st + (iu2 + 1);
        var d = iz2 * st + (iu2 + 1);
        idx.push(a, b, d, b, c, d);
      }
    }
    var g = new THREE.BufferGeometry();
    g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
    g.setIndex(idx);
    g.computeVertexNormals();
    return g;
  }

  // ==========================================================================
  // 3D WEBGL STAGE COMPONENT
  // ==========================================================================

  var Jesko3DCanvas = function (props) {
    var sec = props.timeSec || 0;
    var mountRef = React.useRef(null);
    var stateRef = React.useRef({ sec: sec });
    var renderFnRef = React.useRef(null);
    stateRef.current.sec = sec;

    React.useEffect(function () {
      var container = mountRef.current;
      if (!container) return;

      var initW = container.clientWidth || 1080;
      var initH = container.clientHeight || 1920;

      var renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: 'high-performance',
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(initW, initH, false);
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.18;
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      renderer.domElement.style.display = 'block';
      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      var runwayTex = makeWetRunwayTexture();
      var skyTex = makeNordicSkyTexture();
      var bpTex = makeBlueprintTexture();
      var carbonTex = makeCarbonWeaveTexture();
      var glowCyan = makeSoftGlowTexture('cyan');
      var glowAmber = makeSoftGlowTexture('amber');
      var glowEmerald = makeSoftGlowTexture('emerald');
      var glowRed = makeSoftGlowTexture('red');
      var glowFire = makeSoftGlowTexture('fire');
      var glowE85 = makeSoftGlowTexture('e85');
      var poolWarm = makeLightPoolTexture('rgba(253,186,116,0.72)', 'rgba(245,158,11,0.34)', 'rgba(234,88,12,0.0)');
      var poolHead = makeLightPoolTexture('rgba(240,249,255,0.65)', 'rgba(186,230,253,0.28)', 'rgba(56,189,248,0.0)');
      var poolTail = makeLightPoolTexture('rgba(239,68,68,0.58)', 'rgba(220,38,38,0.22)', 'rgba(185,28,28,0.0)');
      var envTex = makeStudioEnvTexture(renderer);

      var scene = new THREE.Scene();
      scene.background = new THREE.Color('#040812');
      scene.environment = envTex;
      scene.fog = new THREE.Fog('#060b16', 28, 125);

      // Strict 42 deg vertical FOV on 1080x1920 (aspect = 0.5625)
      var camera = new THREE.PerspectiveCamera(42, initW / initH, 0.15, 240);

      var resizeObserver = null;
      if (typeof ResizeObserver !== 'undefined') {
        resizeObserver = new ResizeObserver(function (entries) {
          if (!entries || !entries.length) return;
          var rect = entries[0].contentRect;
          var w = Math.max(1, Math.floor(rect.width));
          var h = Math.max(1, Math.floor(rect.height));
          renderer.setSize(w, h, false);
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
        });
        resizeObserver.observe(container);
      }

      // Neon Cyberpunk 3-Point + Electric Cyan / Magenta Rim Lighting Rig
      var hemiLight = new THREE.HemisphereLight('#a5f3fc', '#140524', 0.78);
      scene.add(hemiLight);

      var keyLight = new THREE.DirectionalLight('#f0f9ff', 1.75);
      keyLight.position.set(10, 15, 11);
      keyLight.castShadow = true;
      keyLight.shadow.mapSize.set(1024, 1024);
      keyLight.shadow.bias = -0.0004;
      scene.add(keyLight);

      var rimCyan = new THREE.DirectionalLight('#00f5ff', 1.95);
      rimCyan.position.set(-10, 7, -10);
      scene.add(rimCyan);

      var rimAmber = new THREE.DirectionalLight('#ff22cc', 1.55);
      rimAmber.position.set(9, 4, -9);
      scene.add(rimAmber);

      var mechSpot = new THREE.PointLight('#f8fafc', 0.0, 20, 1.3);
      mechSpot.position.set(3.2, 3.6, 3.2);
      scene.add(mechSpot);

      var mechAccent = new THREE.PointLight('#00f5ff', 0.0, 16, 1.4);
      mechAccent.position.set(-3.2, 1.8, 1.6);
      scene.add(mechAccent);

      var mechAmber = new THREE.PointLight('#ff22cc', 0.0, 16, 1.4);
      mechAmber.position.set(2.8, 1.2, -2.2);
      scene.add(mechAmber);

      // ======================================================================
      // 1. ANGELHOLM TEST RUNWAY & SEAMLESS 360-DEG BLUEPRINT CROSSFADE DOME
      // ======================================================================
      var bgDomeMat = new THREE.ShaderMaterial({
        uniforms: {
          uSky: { value: skyTex },
          uBp: { value: bpTex },
          uMix: { value: 0.0 },
        },
        vertexShader: 'varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }',
        fragmentShader: 'uniform sampler2D uSky; uniform sampler2D uBp; uniform float uMix; varying vec2 vUv; void main() { vec3 s = texture2D(uSky, vUv).rgb; vec3 b = texture2D(uBp, vUv).rgb; gl_FragColor = vec4(mix(s, b, uMix), 1.0); }',
        side: THREE.BackSide,
        depthWrite: false,
        fog: false,
      });
      var bgDome = new THREE.Mesh(new THREE.SphereGeometry(118, 32, 20), bgDomeMat);
      bgDome.renderOrder = -100;
      scene.add(bgDome);

      var trackGroup = new THREE.Group();
      scene.add(trackGroup);

      var roadMat = new THREE.MeshStandardMaterial({
        map: runwayTex,
        color: '#94a3b8',
        roughness: 0.44,
        metalness: 0.22,
        transparent: true,
        opacity: 1.0,
      });
      var roadMesh = new THREE.Mesh(new THREE.PlaneGeometry(16, 240), roadMat);
      roadMesh.rotation.x = -Math.PI / 2;
      roadMesh.receiveShadow = true;
      roadMesh.renderOrder = -50;
      trackGroup.add(roadMesh);

      var gantryGroup = new THREE.Group();
      trackGroup.add(gantryGroup);
      var poleMat = new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.85, roughness: 0.30, transparent: true, opacity: 1.0 });
      var bulbMat = new THREE.MeshBasicMaterial({ color: '#fef3c7', transparent: true, opacity: 1.0 });
      var runwayPools = [];

      for (var lz = -80; lz <= 80; lz += 28) {
        [-12.5, 12.5].forEach(function (px) {
          var pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.10, 5.4, 10), poleMat);
          pole.position.set(px, 2.7, lz);
          gantryGroup.add(pole);

          var bulb = new THREE.Mesh(new THREE.PlaneGeometry(0.45, 0.18), bulbMat);
          bulb.rotation.x = Math.PI / 2;
          bulb.position.set(px + (px < 0 ? 0.35 : -0.35), 5.35, lz);
          gantryGroup.add(bulb);
        });

        var pMatPool = new THREE.MeshBasicMaterial({
          map: poolWarm,
          transparent: true,
          opacity: 0.06,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        });
        runwayPools.push(pMatPool);
        var pool = new THREE.Mesh(new THREE.PlaneGeometry(5.5, 5.5), pMatPool);
        pool.rotation.x = -Math.PI / 2;
        pool.position.set(-2.5, 0.015, lz);
        pool.renderOrder = -45;
        gantryGroup.add(pool);
      }

      var studioGrid = new THREE.GridHelper(20, 28, '#00f5ff', '#2a0f44');
      studioGrid.position.y = -0.35;
      studioGrid.material.transparent = true;
      studioGrid.material.depthWrite = false;
      studioGrid.material.opacity = 0.0;
      studioGrid.renderOrder = -40;
      studioGrid.visible = false;
      scene.add(studioGrid);

      // ======================================================================
      // SHARED METALLIC & PHYSICAL PBR MATERIALS
      // ==========================================================================
      var steelMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.92, roughness: 0.18 });
      var darkSteelMat = new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.88, roughness: 0.28 });
      var billetMat = new THREE.MeshStandardMaterial({ color: '#64748b', metalness: 0.86, roughness: 0.24 });
      var pistonMat = new THREE.MeshStandardMaterial({ color: '#e2e8f0', metalness: 0.94, roughness: 0.16 });
      var brassMat = new THREE.MeshStandardMaterial({ color: '#d97706', metalness: 0.88, roughness: 0.22 });
      var orangeAnodMat = new THREE.MeshStandardMaterial({ color: '#f97316', metalness: 0.78, roughness: 0.22 });
      var cyanBeamMat = new THREE.MeshStandardMaterial({
        color: '#38bdf8',
        metalness: 0.78,
        roughness: 0.20,
        emissive: new THREE.Color('#0284c7'),
        emissiveIntensity: 0.30,
      });
      var amberBeamMat = new THREE.MeshStandardMaterial({
        color: '#f59e0b',
        metalness: 0.78,
        roughness: 0.20,
        emissive: new THREE.Color('#d97706'),
        emissiveIntensity: 0.30,
      });
      var emeraldBeamMat = new THREE.MeshStandardMaterial({
        color: '#10b981',
        metalness: 0.78,
        roughness: 0.20,
        emissive: new THREE.Color('#059669'),
        emissiveIntensity: 0.30,
      });

      var glassCasingMat = new THREE.MeshPhysicalMaterial({
        color: '#94a3b8',
        metalness: 0.18,
        roughness: 0.08,
        transmission: 0.72,
        thickness: 0.12,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
        transparent: true,
        opacity: 0.22,
        depthWrite: false,
        side: THREE.DoubleSide,
      });

      var turboHotMat = new THREE.MeshStandardMaterial({
        color: '#57534e',
        metalness: 0.82,
        roughness: 0.32,
        emissive: new THREE.Color('#ff4500'),
        emissiveIntensity: 0.25,
      });

      var headerHotMat = new THREE.MeshStandardMaterial({
        color: '#a16207',
        metalness: 0.85,
        roughness: 0.25,
        emissive: new THREE.Color('#ef4444'),
        emissiveIntensity: 0.15,
      });

      // ======================================================================
      // 2. KOENIGSEGG JESKO ATTACK SILHOUETTE + SCULPTED AIRFOIL AERO PACKAGE
      // ======================================================================
      var carGroup = new THREE.Group();
      scene.add(carGroup);

      var pearlWhiteMat = new THREE.MeshPhysicalMaterial({
        color: '#e2e8f0',
        metalness: 0.42,
        roughness: 0.16,
        clearcoat: 1.0,
        clearcoatRoughness: 0.05,
        transparent: true,
        opacity: 1.0,
      });

      var carCarbonMat = new THREE.MeshStandardMaterial({
        map: carbonTex,
        color: '#1e2430',
        metalness: 0.42,
        roughness: 0.24,
        transparent: true,
        opacity: 1.0,
      });

      var engineCarbonMat = new THREE.MeshStandardMaterial({
        map: carbonTex,
        color: '#1e2430',
        metalness: 0.42,
        roughness: 0.24,
      });

      var tangAccentMat = new THREE.MeshStandardMaterial({
        color: '#f97316',
        metalness: 0.55,
        roughness: 0.20,
        transparent: true,
        opacity: 1.0,
      });

      var carOrangeMat = new THREE.MeshStandardMaterial({
        color: '#f97316',
        metalness: 0.78,
        roughness: 0.22,
        transparent: true,
        opacity: 1.0,
      });

      var carSteelMat = new THREE.MeshStandardMaterial({
        color: '#cbd5e1',
        metalness: 0.92,
        roughness: 0.18,
        transparent: true,
        opacity: 1.0,
      });

      var canopyGlassMat = new THREE.MeshPhysicalMaterial({
        color: '#091526',
        emissive: '#0c1c36',
        emissiveIntensity: 0.30,
        metalness: 0.78,
        roughness: 0.04,
        clearcoat: 1.0,
        clearcoatRoughness: 0.02,
        transparent: true,
        opacity: 0.82,
        side: THREE.DoubleSide,
      });

      var bodyMesh = new THREE.Mesh(buildJeskoBodyGeometry(), pearlWhiteMat);
      bodyMesh.castShadow = true;
      bodyMesh.receiveShadow = true;
      carGroup.add(bodyMesh);

      var canopyMesh = new THREE.Mesh(buildJeskoCanopyGeometry(-0.95, 0.90, false), canopyGlassMat);
      carGroup.add(canopyMesh);

      var roofCarbon = new THREE.Mesh(buildJeskoCanopyGeometry(-0.28, 0.65, true), carCarbonMat);
      carGroup.add(roofCarbon);

      // Center Carbon Nose Stripe + Sculpted Roof Aero Snorkel Scoop
      var noseStripe = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.018, 1.32), carCarbonMat);
      noseStripe.position.set(0, 0.52, -1.56);
      noseStripe.rotation.x = 0.24;
      carGroup.add(noseStripe);

      var scoopShape = new THREE.Shape();
      scoopShape.moveTo(-0.32, 0.0);
      scoopShape.quadraticCurveTo(-0.18, 0.085, 0.02, 0.082);
      scoopShape.lineTo(0.30, 0.02);
      scoopShape.lineTo(0.30, 0.0);
      scoopShape.closePath();
      var scoopGeo = new THREE.ExtrudeGeometry(scoopShape, { depth: 0.20, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.012, bevelSegments: 2 });
      scoopGeo.translate(0, 0, -0.10);
      scoopGeo.rotateY(-Math.PI / 2);
      var roofScoop = new THREE.Mesh(scoopGeo, carCarbonMat);
      roofScoop.position.set(0, 1.13, 0.30);
      carGroup.add(roofScoop);

      // Solid Carbon Undertray + Sealed Front/Rear Bulkheads (ZERO hollow under-deck gap!)
      var underTray = new THREE.Mesh(new THREE.BoxGeometry(1.62, 0.045, 4.26), carCarbonMat);
      underTray.position.set(0, 0.145, 0.0);
      carGroup.add(underTray);
      var frontValance = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.26, 0.28), carCarbonMat);
      frontValance.position.set(0, 0.25, -2.06);
      carGroup.add(frontValance);

      // Sealed Rear Transaxle/Engine-Bay Bulkhead + Mesh Cooling Panel
      var rearPanelShape = new THREE.Shape();
      rearPanelShape.moveTo(-0.84, 0.14);
      rearPanelShape.lineTo(0.84, 0.14);
      rearPanelShape.lineTo(0.80, 0.68);
      rearPanelShape.quadraticCurveTo(0, 0.78, -0.80, 0.68);
      rearPanelShape.closePath();
      var rearPanelGeo = new THREE.ExtrudeGeometry(rearPanelShape, { depth: 0.26, bevelEnabled: true, bevelThickness: 0.015, bevelSize: 0.015, bevelSegments: 2 });
      var rearValance = new THREE.Mesh(rearPanelGeo, carCarbonMat);
      rearValance.position.set(0, 0, 1.98);
      carGroup.add(rearValance);

      // Sculpted Swept Carbon Front Splitter (Extruded Curved Profile)
      var splitShape = new THREE.Shape();
      splitShape.moveTo(-1.02, 0.0);
      splitShape.lineTo(1.02, 0.0);
      splitShape.quadraticCurveTo(0.96, 0.38, 0.62, 0.48);
      splitShape.quadraticCurveTo(0, 0.56, -0.62, 0.48);
      splitShape.quadraticCurveTo(-0.96, 0.38, -1.02, 0.0);
      splitShape.closePath();
      var splitGeo = new THREE.ExtrudeGeometry(splitShape, { depth: 0.028, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2 });
      splitGeo.rotateX(Math.PI / 2);
      var frontSplitter = new THREE.Mesh(splitGeo, carCarbonMat);
      frontSplitter.position.set(0, 0.15, -1.94);
      carGroup.add(frontSplitter);

      // Swept Finlet, Side Skirt & Boomerang Side Blade Profiles (no sharp boxes!)
      var finletShape = new THREE.Shape();
      finletShape.moveTo(0, 0);
      finletShape.lineTo(0.34, 0);
      finletShape.lineTo(0.24, 0.14);
      finletShape.quadraticCurveTo(0.06, 0.11, 0, 0);
      var finletGeo = new THREE.ExtrudeGeometry(finletShape, { depth: 0.020, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2 });
      finletGeo.translate(0, 0, -0.010);
      finletGeo.rotateY(-Math.PI / 2);

      var sideBladeShape = new THREE.Shape();
      sideBladeShape.moveTo(-0.28, -0.15);
      sideBladeShape.lineTo(0.24, -0.15);
      sideBladeShape.quadraticCurveTo(0.30, 0.04, 0.18, 0.17);
      sideBladeShape.lineTo(-0.18, 0.14);
      sideBladeShape.quadraticCurveTo(-0.28, 0.02, -0.28, -0.15);
      var sideBladeGeo = new THREE.ExtrudeGeometry(sideBladeShape, { depth: 0.036, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 2 });
      sideBladeGeo.translate(0, 0, -0.018);
      sideBladeGeo.rotateY(-Math.PI / 2);

      [-1.00, 1.00].forEach(function (fx) {
        var finlet = new THREE.Mesh(finletGeo, tangAccentMat);
        finlet.position.set(fx, 0.14, -2.02);
        carGroup.add(finlet);

        var sideSkirt = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.030, 2.08, 12), carCarbonMat);
        sideSkirt.rotation.x = Math.PI / 2;
        sideSkirt.scale.set(2.0, 1.0, 0.7);
        sideSkirt.position.set(fx * 0.94, 0.145, 0.0);
        carGroup.add(sideSkirt);

        var sideBlade = new THREE.Mesh(sideBladeGeo, carCarbonMat);
        sideBlade.position.set(fx * 0.96, 0.46, 0.62);
        carGroup.add(sideBlade);
      });

      // Sleek Swept Polycarbonate Headlight Pods + White Tri-Blade LED DRL + Smiling Carbon Grille
      var carHeadLedMat = new THREE.MeshBasicMaterial({ color: '#f8fafc', transparent: true, opacity: 1.0 });
      var headPodMat = new THREE.MeshPhysicalMaterial({ color: '#050811', metalness: 0.3, roughness: 0.08, clearcoat: 1.0 });
      var smileGrille = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.11, 0.18), carCarbonMat);
      smileGrille.position.set(0, 0.24, -2.23);
      carGroup.add(smileGrille);

      var headConeMat = new THREE.MeshBasicMaterial({
        color: '#bae6fd',
        transparent: true,
        opacity: 0.11,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      var headPoolMat = new THREE.MeshBasicMaterial({
        map: poolHead,
        transparent: true,
        opacity: 0.58,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });

      [-0.64, 0.64].forEach(function (hx) {
        var sgn = hx < 0 ? -1 : 1;
        var bucket = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.055, 0.34), headPodMat);
        bucket.position.set(hx, 0.45, -1.90);
        bucket.rotation.set(0.24, -sgn * 0.18, sgn * 0.06);
        carGroup.add(bucket);

        var mainBar = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.016, 0.03), carHeadLedMat);
        mainBar.position.set(hx, 0.465, -2.02);
        mainBar.rotation.set(0.24, -sgn * 0.18, sgn * 0.06);
        carGroup.add(mainBar);

        for (var lb = 0; lb < 2; lb++) {
          var blade = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.016, 0.14), carHeadLedMat);
          blade.position.set(hx + (lb - 0.5) * 0.075, 0.485, -1.90);
          blade.rotation.set(0.24, -sgn * 0.18, sgn * 0.06);
          carGroup.add(blade);
        }

        var cone = new THREE.Mesh(new THREE.ConeGeometry(1.4, 8.2, 24, 1, true), headConeMat);
        cone.rotation.x = Math.PI / 2 + 0.06;
        cone.position.set(hx, 0.36, -6.1);
        carGroup.add(cone);

        var hPool = new THREE.Mesh(new THREE.PlaneGeometry(3.0, 7.2), headPoolMat);
        hPool.rotation.x = -Math.PI / 2;
        hPool.position.set(hx * 1.15, 0.018, -5.8);
        carGroup.add(hPool);
      });

      // Top-Mounted Boomerang Active Carbon Rear Wing (Cambered Airfoil + Swept Endplates)
      var pylonShape = new THREE.Shape();
      pylonShape.moveTo(0, 0);
      pylonShape.lineTo(0.16, 0);
      pylonShape.quadraticCurveTo(0.28, 0.40, 0.36, 0.72);
      pylonShape.lineTo(0.20, 0.74);
      pylonShape.quadraticCurveTo(0.12, 0.42, 0, 0);
      var pylonGeo = new THREE.ExtrudeGeometry(pylonShape, { depth: 0.032, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2 });
      pylonGeo.translate(0, 0, -0.016);
      pylonGeo.rotateY(Math.PI / 2);

      [-0.38, 0.38].forEach(function (px) {
        var pylon = new THREE.Mesh(pylonGeo, carCarbonMat);
        pylon.position.set(px, 0.78, 1.72);
        carGroup.add(pylon);
      });

      var wingAssembly = new THREE.Group();
      wingAssembly.position.set(0, 1.44, 2.08);
      carGroup.add(wingAssembly);

      var foilShape = new THREE.Shape();
      foilShape.moveTo(-0.18, 0.0);
      foilShape.quadraticCurveTo(0.0, 0.042, 0.19, 0.012);
      foilShape.quadraticCurveTo(0.0, -0.014, -0.18, 0.0);
      var wingMainGeo = new THREE.ExtrudeGeometry(foilShape, { depth: 2.02, bevelEnabled: true, bevelThickness: 0.005, bevelSize: 0.005, bevelSegments: 2 });
      wingMainGeo.translate(0, 0, -1.01);
      wingMainGeo.rotateY(Math.PI / 2);
      var wingMain = new THREE.Mesh(wingMainGeo, carCarbonMat);
      wingAssembly.add(wingMain);

      var wingLower = new THREE.Mesh(wingMainGeo, carCarbonMat);
      wingLower.scale.set(0.92, 0.72, 0.76);
      wingLower.position.set(0, -0.075, -0.08);
      wingAssembly.add(wingLower);

      var wingGurney = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.018, 0.036), tangAccentMat);
      wingGurney.position.set(0, 0.020, 0.18);
      wingAssembly.add(wingGurney);

      var epShape = new THREE.Shape();
      epShape.moveTo(-0.24, -0.16);
      epShape.lineTo(0.28, -0.14);
      epShape.quadraticCurveTo(0.32, 0.04, 0.22, 0.16);
      epShape.lineTo(-0.20, 0.13);
      epShape.quadraticCurveTo(-0.28, 0.0, -0.24, -0.16);
      var epGeo = new THREE.ExtrudeGeometry(epShape, { depth: 0.026, bevelEnabled: true, bevelThickness: 0.005, bevelSize: 0.005, bevelSegments: 2 });
      epGeo.translate(0, 0, -0.013);
      epGeo.rotateY(-Math.PI / 2);
      [-1.02, 1.02].forEach(function (ex) {
        var endplate = new THREE.Mesh(epGeo, carCarbonMat);
        endplate.position.set(ex, -0.01, 0.04);
        wingAssembly.add(endplate);
      });

      // Swept Venturi Rear Diffuser + Beveled Aero Strakes + Segmented LED Taillights
      var diffShape = new THREE.Shape();
      diffShape.moveTo(-0.22, 0.0);
      diffShape.lineTo(0.22, 0.0);
      diffShape.lineTo(0.20, 0.19);
      diffShape.quadraticCurveTo(0.0, 0.16, -0.22, 0.06);
      diffShape.closePath();
      var diffBodyGeo = new THREE.ExtrudeGeometry(diffShape, { depth: 1.72, bevelEnabled: true, bevelThickness: 0.010, bevelSize: 0.010, bevelSegments: 2 });
      diffBodyGeo.translate(0, 0, -0.86);
      diffBodyGeo.rotateY(Math.PI / 2);
      var rearDiffuser = new THREE.Mesh(diffBodyGeo, carCarbonMat);
      rearDiffuser.position.set(0, 0.14, 2.12);
      carGroup.add(rearDiffuser);

      var strakeShape = new THREE.Shape();
      strakeShape.moveTo(-0.20, 0.0);
      strakeShape.lineTo(0.21, 0.0);
      strakeShape.lineTo(0.18, 0.20);
      strakeShape.quadraticCurveTo(-0.04, 0.15, -0.20, 0.04);
      strakeShape.closePath();
      var strakeGeo = new THREE.ExtrudeGeometry(strakeShape, { depth: 0.020, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2 });
      strakeGeo.translate(0, 0, -0.010);
      strakeGeo.rotateY(-Math.PI / 2);
      for (var st = -2.5; st <= 2.5; st += 1.0) {
        var strake = new THREE.Mesh(strakeGeo, carCarbonMat);
        strake.position.set(st * 0.29, 0.13, 2.16);
        carGroup.add(strake);
      }

      var carTailLedMat = new THREE.MeshBasicMaterial({ color: '#ef4444', transparent: true, opacity: 1.0 });
      [-1, 1].forEach(function (side) {
        for (var tl = 0; tl < 4; tl++) {
          var tSeg = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.024, 0.04), carTailLedMat);
          tSeg.position.set(side * (0.42 + tl * 0.14), 0.72 + tl * 0.012, 2.26);
          tSeg.rotation.z = side * 0.18;
          carGroup.add(tSeg);
        }
      });

      var tailPoolMat = new THREE.MeshBasicMaterial({
        map: poolTail,
        transparent: true,
        opacity: 0.18,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      var tailPool = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.8), tailPoolMat);
      tailPool.rotation.x = -Math.PI / 2;
      tailPool.position.set(0, 0.018, 3.0);
      carGroup.add(tailPool);

      var hexExhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.22, 6), carSteelMat);
      hexExhaust.rotation.x = Math.PI / 2;
      hexExhaust.position.set(0, 0.34, 2.28);
      carGroup.add(hexExhaust);

      // Compact Crisp E85 Afterburner Plume (stays strictly inside hero center band!)
      var carFlameGroup = new THREE.Group();
      carFlameGroup.position.set(0, 0.34, 2.38);
      carFlameGroup.visible = false;
      carGroup.add(carFlameGroup);
      var flameOuter = new THREE.Mesh(
        new THREE.ConeGeometry(0.068, 0.52, 16),
        new THREE.MeshBasicMaterial({
          color: '#ff7b00',
          transparent: true,
          opacity: 0.65,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      flameOuter.rotation.x = Math.PI / 2;
      flameOuter.position.z = 0.26;
      carFlameGroup.add(flameOuter);
      var flameInner = new THREE.Mesh(
        new THREE.ConeGeometry(0.036, 0.34, 14),
        new THREE.MeshBasicMaterial({
          color: '#38bdf8',
          transparent: true,
          opacity: 0.85,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      flameInner.rotation.x = Math.PI / 2;
      flameInner.position.z = 0.16;
      carFlameGroup.add(flameInner);
      var flameSpr = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: glowE85,
          transparent: true,
          opacity: 0.62,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      flameSpr.scale.set(0.36, 0.36, 1);
      flameSpr.position.z = 0.12;
      carFlameGroup.add(flameSpr);

      // 4 Center-Lock Forged Carbon Aircore Wheels + Carbon-Ceramic Rotors + Tang Calipers
      var carTireMat = new THREE.MeshStandardMaterial({
        color: '#0f141e',
        roughness: 0.82,
        metalness: 0.08,
        side: THREE.DoubleSide,
        transparent: true,
        opacity: 1.0,
      });
      var wheelSpecs = [
        { x: -0.94, y: 0.35, z: -1.40, r: 0.35, w: 0.27 },
        { x: 0.94, y: 0.35, z: -1.40, r: 0.35, w: 0.27 },
        { x: -0.99, y: 0.38, z: 1.38, r: 0.38, w: 0.34 },
        { x: 0.99, y: 0.38, z: 1.38, r: 0.38, w: 0.34 },
      ];
      var wheels = [];
      var wheelGroups = [];
      var rotorMats = [];

      wheelSpecs.forEach(function (ws) {
        var wg = new THREE.Group();
        wg.position.set(ws.x, ws.y, ws.z);
        carGroup.add(wg);
        wheelGroups.push(wg);

        var spinGrp = new THREE.Group();
        wg.add(spinGrp);
        wheels.push(spinGrp);

        var tire = new THREE.Mesh(new THREE.CylinderGeometry(ws.r, ws.r, ws.w, 32, 1, true), carTireMat);
        tire.rotation.z = Math.PI / 2;
        tire.castShadow = true;
        spinGrp.add(tire);

        [-1, 1].forEach(function (side) {
          var sidewall = new THREE.Mesh(new THREE.RingGeometry(ws.r * 0.68, ws.r, 32), carTireMat);
          sidewall.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
          sidewall.position.x = side * (ws.w * 0.5);
          spinGrp.add(sidewall);
        });

        var signX = ws.x < 0 ? -1 : 1;
        var rimBarrel = new THREE.Mesh(new THREE.CylinderGeometry(ws.r * 0.68, ws.r * 0.68, ws.w * 0.96, 32, 1, true), carCarbonMat);
        rimBarrel.rotation.z = Math.PI / 2;
        spinGrp.add(rimBarrel);

        for (var sp = 0; sp < 5; sp++) {
          var ang = (sp / 5) * Math.PI * 2;
          [-0.12, 0.12].forEach(function (yOff) {
            var spoke = new THREE.Mesh(new THREE.BoxGeometry(0.026, ws.r * 0.64, 0.022), carCarbonMat);
            spoke.position.set(signX * (ws.w * 0.44), Math.cos(ang + yOff) * ws.r * 0.34, Math.sin(ang + yOff) * ws.r * 0.34);
            spoke.rotation.x = ang + yOff;
            spinGrp.add(spoke);
          });
        }

        var lockNut = new THREE.Mesh(new THREE.CylinderGeometry(0.056, 0.056, 0.05, 12), carOrangeMat);
        lockNut.rotation.z = Math.PI / 2;
        lockNut.position.x = signX * (ws.w * 0.46);
        spinGrp.add(lockNut);

        var rMat = new THREE.MeshStandardMaterial({
          color: '#334155',
          metalness: 0.68,
          roughness: 0.34,
          emissive: new THREE.Color('#ff4500'),
          emissiveIntensity: 0.0,
          transparent: true,
          opacity: 1.0,
        });
        rotorMats.push(rMat);
        var disc = new THREE.Mesh(new THREE.CylinderGeometry(ws.r * 0.58, ws.r * 0.58, 0.036, 28), rMat);
        disc.rotation.z = Math.PI / 2;
        disc.position.x = signX * (ws.w * 0.15);
        spinGrp.add(disc);

        var cal = new THREE.Mesh(new THREE.BoxGeometry(0.095, ws.r * 0.48, 0.15), tangAccentMat);
        cal.position.set(signX * (ws.w * 0.18), ws.r * 0.25, ws.z < 0 ? 0.16 : -0.16);
        wg.add(cal);
      });

      // ======================================================================
      // 3. MECHANICAL POWERTRAIN ROOT
      // ======================================================================
      var mechRoot = new THREE.Group();
      scene.add(mechRoot);

      // ----------------------------------------------------------------------
      // 3A. 5.0L TWIN-TURBO FLAT-PLANE V8 (90 deg V8, 0-180-180-0, ZERO Flywheel)
      // ----------------------------------------------------------------------
      var engineGroup = new THREE.Group();
      engineGroup.position.set(0, 0.60, 0.72);
      mechRoot.add(engineGroup);

      var crankGroup = new THREE.Group();
      engineGroup.add(crankGroup);

      // Dievar 180-deg Flat-Plane Crankshaft (4 throws along Z)
      var crankMain = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.88, 20), steelMat);
      crankMain.rotation.x = Math.PI / 2;
      crankGroup.add(crankMain);

      // Zero-Flywheel Snout Flange (explicitly compact machined flange — NO heavy flywheel!)
      var snoutFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.022, 24), orangeAnodMat);
      snoutFlange.rotation.x = Math.PI / 2;
      snoutFlange.position.z = -0.45;
      crankGroup.add(snoutFlange);

      var triggerWheel = new THREE.Mesh(new THREE.CylinderGeometry(0.088, 0.088, 0.012, 32), darkSteelMat);
      triggerWheel.rotation.x = Math.PI / 2;
      triggerWheel.position.z = 0.43;
      crankGroup.add(triggerWheel);

      // Main Bearing Bulkhead Webs (contoured billet saddles)
      var webShape = new THREE.Shape();
      webShape.moveTo(-0.15, -0.10);
      webShape.lineTo(0.15, -0.10);
      webShape.lineTo(0.12, 0.08);
      webShape.quadraticCurveTo(0, 0.15, -0.12, 0.08);
      webShape.closePath();
      var webGeo = new THREE.ExtrudeGeometry(webShape, { depth: 0.018, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2 });
      webGeo.translate(0, 0, -0.009);
      [-0.36, -0.18, 0.0, 0.18, 0.36].forEach(function (wz) {
        var bulkhead = new THREE.Mesh(webGeo, billetMat);
        bulkhead.position.set(0, 0, wz);
        engineGroup.add(bulkhead);
      });

      // Dry-Sump Lower Oil Pan with Cooling Fins
      var sumpPan = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.06, 0.78), darkSteelMat);
      sumpPan.position.set(0, -0.14, 0);
      engineGroup.add(sumpPan);
      for (var sf = -4; sf <= 4; sf++) {
        var sFin = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.016, 0.014), billetMat);
        sFin.position.set(0, -0.175, sf * 0.082);
        engineGroup.add(sFin);
      }

      // Crankpin Throws: 0 - 180 - 180 - 0
      var crankR = 0.064;
      var rodL = 0.215;
      var throwSpecs = [
        { throwIdx: 1, z: -0.27, pinBaseDeg: 135 },
        { throwIdx: 2, z: -0.09, pinBaseDeg: 315 },
        { throwIdx: 3, z: 0.09, pinBaseDeg: 315 },
        { throwIdx: 4, z: 0.27, pinBaseDeg: 135 },
      ];

      // Teardrop counterweight
      var cwShape = new THREE.Shape();
      cwShape.absarc(-0.032, 0, 0.052, Math.PI * 0.45, Math.PI * 1.55, false);
      cwShape.lineTo(0.025, -0.018);
      cwShape.lineTo(0.025, 0.018);
      cwShape.closePath();
      var cwGeo = new THREE.ExtrudeGeometry(cwShape, { depth: 0.016, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 2 });
      cwGeo.translate(0, 0, -0.008);

      throwSpecs.forEach(function (ts) {
        var baseRad = (ts.pinBaseDeg * Math.PI) / 180;
        var pin = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.020, 0.068, 12), steelMat);
        pin.rotation.x = Math.PI / 2;
        pin.position.set(Math.cos(baseRad) * crankR, Math.sin(baseRad) * crankR, ts.z);
        crankGroup.add(pin);

        [-0.042, 0.042].forEach(function (cwOff) {
          var cw = new THREE.Mesh(cwGeo, darkSteelMat);
          cw.position.set(0, 0, ts.z + cwOff);
          cw.rotation.z = baseRad;
          crankGroup.add(cw);
        });
      });

      // H-Beam Connecting Rod Geometry
      var rodShape = new THREE.Shape();
      rodShape.absarc(-rodL * 0.5, 0, 0.024, Math.PI * 0.5, Math.PI * 1.5, false);
      rodShape.lineTo(rodL * 0.5, -0.012);
      rodShape.absarc(rodL * 0.5, 0, 0.012, -Math.PI * 0.5, Math.PI * 0.5, false);
      rodShape.lineTo(-rodL * 0.5, 0.024);
      rodShape.closePath();
      var rodGeo = new THREE.ExtrudeGeometry(rodShape, { depth: 0.014, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.002, bevelSegments: 2 });
      rodGeo.translate(0, 0, -0.007);

      // 8 Cylinders: Left Bank (-45 deg -> axis 135 deg), Right Bank (+45 deg -> axis 45 deg)
      // Alternating Flat-Plane Firing Order: 1-8-3-6-4-5-2-7
      var v8Cyls = [
        { id: 1, bank: -1, axisRad: (135 * Math.PI) / 180, z: -0.27 - 0.015, pinBaseDeg: 135, fireDeg: 0 },
        { id: 2, bank: -1, axisRad: (135 * Math.PI) / 180, z: -0.09 - 0.015, pinBaseDeg: 315, fireDeg: 540 },
        { id: 3, bank: -1, axisRad: (135 * Math.PI) / 180, z: 0.09 - 0.015, pinBaseDeg: 315, fireDeg: 180 },
        { id: 4, bank: -1, axisRad: (135 * Math.PI) / 180, z: 0.27 - 0.015, pinBaseDeg: 135, fireDeg: 360 },
        { id: 5, bank: 1, axisRad: (45 * Math.PI) / 180, z: -0.27 + 0.015, pinBaseDeg: 135, fireDeg: 450 },
        { id: 6, bank: 1, axisRad: (45 * Math.PI) / 180, z: -0.09 + 0.015, pinBaseDeg: 315, fireDeg: 270 },
        { id: 7, bank: 1, axisRad: (45 * Math.PI) / 180, z: 0.09 + 0.015, pinBaseDeg: 315, fireDeg: 630 },
        { id: 8, bank: 1, axisRad: (45 * Math.PI) / 180, z: 0.27 + 0.015, pinBaseDeg: 135, fireDeg: 90 },
      ];

      var v8Parts = [];
      var camShafts = [];

      // Both 45-deg Cylinder Banks: Glass Cutaway Liners, Cooling Fins, DOHC Cams + Lobes + Timing Sprockets, 32 Valves, Fuel Rails
      var camLobeShape = new THREE.Shape();
      camLobeShape.absarc(0, 0, 0.014, Math.PI * 0.25, Math.PI * 1.75, false);
      camLobeShape.quadraticCurveTo(0.022, 0.008, 0.025, 0.0);
      camLobeShape.quadraticCurveTo(0.022, -0.008, Math.cos(Math.PI * 0.25) * 0.014, Math.sin(Math.PI * 0.25) * 0.014);
      var camLobeGeo = new THREE.ExtrudeGeometry(camLobeShape, { depth: 0.012, bevelEnabled: true, bevelThickness: 0.002, bevelSize: 0.002, bevelSegments: 1 });
      camLobeGeo.translate(0, 0, -0.006);

      var crankTimingGear = createPrecisionGear(0.028, 0.016, 16, orangeAnodMat, 0.0, 0.42);
      crankTimingGear.position.set(0, 0, -0.39);
      crankGroup.add(crankTimingGear);

      [-1, 1].forEach(function (bank) {
        var bankGroup = new THREE.Group();
        bankGroup.rotation.z = -bank * (Math.PI / 4); // -1 -> +45deg (L), +1 -> -45deg (R)
        engineGroup.add(bankGroup);

        // Fuel Rail + Anodized Orange Cover Accent
        var fuelRail = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.68, 12), orangeAnodMat);
        fuelRail.rotation.x = Math.PI / 2;
        fuelRail.position.set(-bank * 0.08, 0.36, 0);
        bankGroup.add(fuelRail);

        // Dual DOHC Camshafts + Eccentric Lobes + Toothed Timing Sprockets per Bank
        [-0.036, 0.036].forEach(function (cx, ci) {
          var camGrp = new THREE.Group();
          camGrp.position.set(cx, 0.42, 0);
          bankGroup.add(camGrp);
          camShafts.push(camGrp);

          var cam = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 0.72, 12), steelMat);
          cam.rotation.x = Math.PI / 2;
          camGrp.add(cam);

          [-0.27, -0.09, 0.09, 0.27].forEach(function (lz, li) {
            [-0.022, 0.022].forEach(function (lo) {
              var lobe = new THREE.Mesh(camLobeGeo, darkSteelMat);
              lobe.position.z = lz + lo;
              lobe.rotation.z = (li * Math.PI * 0.5) + (ci * 0.8);
              camGrp.add(lobe);
            });
          });

          var spk = createPrecisionGear(0.028, 0.014, 18, darkSteelMat, 0.0, 0.42);
          spk.position.set(0, 0, -0.39);
          camGrp.add(spk);
        });

        // Front Timing Chain / Belt Guide Loop per Bank
        var chainCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(0, 0.02, -0.39),
          new THREE.Vector3(-0.044, 0.42, -0.39),
          new THREE.Vector3(0.0, 0.448, -0.39),
          new THREE.Vector3(0.044, 0.42, -0.39),
        ], true);
        var timingChain = new THREE.Mesh(new THREE.TubeGeometry(chainCurve, 24, 0.005, 6, true), darkSteelMat);
        bankGroup.add(timingChain);

        // Sculpted Glass Cutaway Cam Cover
        var vc = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.07, 0.72), glassCasingMat);
        vc.position.set(0, 0.43, 0);
        bankGroup.add(vc);
      });

      // Build each of the 8 Cylinders + 4 Valves per Cylinder (32 Valves!)
      v8Cyls.forEach(function (cyl) {
        var bankRotZ = -cyl.bank * (Math.PI / 4);
        var cylAnchor = new THREE.Group();
        cylAnchor.rotation.z = bankRotZ;
        engineGroup.add(cylAnchor);

        // Cutaway Glass Cylinder Liner + Machined Cooling Fins
        var liner = new THREE.Mesh(
          new THREE.CylinderGeometry(0.068, 0.068, 0.21, 20, 1, true, 0, Math.PI * 1.25),
          glassCasingMat
        );
        liner.position.set(0, 0.225, cyl.z);
        cylAnchor.add(liner);

        for (var f = 0; f < 4; f++) {
          var fin = new THREE.Mesh(new THREE.TorusGeometry(0.073, 0.004, 6, 20, Math.PI * 1.2), billetMat);
          fin.rotation.x = Math.PI / 2;
          fin.position.set(0, 0.16 + f * 0.042, cyl.z);
          cylAnchor.add(fin);
        }

        // 4 Harmonic Valves (2 Intake + 2 Exhaust) sitting at chamber roof (y = 0.331)
        var intakeValves = [];
        var exhaustValves = [];
        [-0.022, 0.022].forEach(function (vz) {
          var iValve = new THREE.Group();
          iValve.position.set(-cyl.bank * 0.024, 0.332, cyl.z + vz);
          var iStem = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.0035, 0.085, 8), steelMat);
          iStem.position.y = 0.042;
          iValve.add(iStem);
          var iHead = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.012, 0.006, 12), cyanBeamMat);
          iValve.add(iHead);
          cylAnchor.add(iValve);
          intakeValves.push(iValve);

          var eValve = new THREE.Group();
          eValve.position.set(cyl.bank * 0.024, 0.332, cyl.z + vz);
          var eStem = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.0035, 0.085, 8), steelMat);
          eStem.position.y = 0.042;
          eValve.add(eStem);
          var eHead = new THREE.Mesh(new THREE.CylinderGeometry(0.013, 0.010, 0.006, 12), orangeAnodMat);
          eValve.add(eHead);
          cylAnchor.add(eValve);
          exhaustValves.push(eValve);
        });

        // Piston Group (Crown + 3 Rings + Wrist Pin) in Engine Coordinates
        var pGrp = new THREE.Group();
        pGrp.rotation.z = bankRotZ;
        var pCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.060, 0.060, 0.048, 20), pistonMat);
        pGrp.add(pCrown);
        for (var pr = 0; pr < 3; pr++) {
          var pRing = new THREE.Mesh(new THREE.TorusGeometry(0.061, 0.0028, 6, 20), pr === 2 ? darkSteelMat : steelMat);
          pRing.rotation.x = Math.PI / 2;
          pRing.position.y = 0.016 - pr * 0.008;
          pGrp.add(pRing);
        }
        var wPin = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 0.088, 10), darkSteelMat);
        wPin.rotation.x = Math.PI / 2;
        pGrp.add(wPin);
        engineGroup.add(pGrp);

        // Tapered H-Beam Connecting Rod
        var rGrp = new THREE.Group();
        var rMesh = new THREE.Mesh(rodGeo, darkSteelMat);
        rGrp.add(rMesh);
        engineGroup.add(rGrp);

        // Combustion Flash Sprite inside Chamber
        var flashSpr = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: glowFire,
            transparent: true,
            opacity: 0.0,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          })
        );
        var fDist = 0.315;
        flashSpr.position.set(Math.cos(cyl.axisRad) * fDist, Math.sin(cyl.axisRad) * fDist, cyl.z);
        flashSpr.scale.set(0.24, 0.24, 1);
        engineGroup.add(flashSpr);

        v8Parts.push({
          cyl: cyl,
          piston: pGrp,
          rod: rGrp,
          flash: flashSpr,
          intakeValves: intakeValves,
          exhaustValves: exhaustValves,
        });
      });

      // Twin Ceramic Ball-Bearing Turbos + Inconel Headers + 20L Carbon Response System Air Tank
      var compressorWheels = [];
      [-1, 1].forEach(function (side) {
        // 4-into-1 Equal-Length Inconel Header Tubes
        [-0.27, -0.09, 0.09, 0.27].forEach(function (hz) {
          var hCurve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(side * 0.26, 0.24, hz),
            new THREE.Vector3(side * 0.38, 0.14, hz + 0.04),
            new THREE.Vector3(side * 0.36, 0.04, 0.30),
            new THREE.Vector3(side * 0.30, 0.06, 0.44),
          ]);
          var headerMesh = new THREE.Mesh(new THREE.TubeGeometry(hCurve, 14, 0.015, 8, false), headerHotMat);
          engineGroup.add(headerMesh);
        });

        // Turbo Assembly at Rear Flank
        var turboGrp = new THREE.Group();
        turboGrp.position.set(side * 0.30, 0.08, 0.48);
        engineGroup.add(turboGrp);

        var turbineVolute = new THREE.Mesh(new THREE.TorusGeometry(0.082, 0.036, 12, 24), turboHotMat);
        turbineVolute.rotation.y = Math.PI / 2;
        turbineVolute.position.z = -0.04;
        turboGrp.add(turbineVolute);

        var chra = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.08, 16), billetMat);
        chra.rotation.x = Math.PI / 2;
        turboGrp.add(chra);

        var compVolute = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.038, 12, 24, Math.PI * 1.45), billetMat);
        compVolute.rotation.y = Math.PI / 2;
        compVolute.position.z = 0.05;
        turboGrp.add(compVolute);

        var compWheel = new THREE.Group();
        compWheel.position.z = 0.055;
        var hubC = new THREE.Mesh(new THREE.ConeGeometry(0.022, 0.045, 12), steelMat);
        hubC.rotation.x = Math.PI / 2;
        compWheel.add(hubC);
        for (var b = 0; b < 8; b++) {
          var ba = (b / 8) * Math.PI * 2;
          var blade = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.005, 0.024), steelMat);
          blade.position.set(Math.cos(ba) * 0.032, Math.sin(ba) * 0.032, 0);
          blade.rotation.z = ba + 0.35;
          compWheel.add(blade);
        }
        turboGrp.add(compWheel);
        compressorWheels.push(compWheel);

        // Compressed Charge Pipe arching up to Central Carbon Intake Plenum
        var chargeCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 0.30, 0.17, 0.53),
          new THREE.Vector3(side * 0.24, 0.42, 0.44),
          new THREE.Vector3(side * 0.12, 0.50, 0.22),
          new THREE.Vector3(side * 0.06, 0.46, 0.02),
        ]);
        var chargePipe = new THREE.Mesh(new THREE.TubeGeometry(chargeCurve, 16, 0.024, 10, false), cyanBeamMat);
        engineGroup.add(chargePipe);

        // Response System 20-bar Air Injection Line into Turbine Housing
        var respCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 0.10, 0.56, -0.34),
          new THREE.Vector3(side * 0.26, 0.48, -0.10),
          new THREE.Vector3(side * 0.32, 0.22, 0.42),
        ]);
        var respLine = new THREE.Mesh(new THREE.TubeGeometry(respCurve, 14, 0.008, 8, false), steelMat);
        engineGroup.add(respLine);
      });

      // Central Carbon-Fiber Plenum + 20L Response System Air Tank + Billet Mounting Brackets
      var carbonPlenum = new THREE.Mesh(new THREE.CylinderGeometry(0.10, 0.12, 0.62, 18), engineCarbonMat);
      carbonPlenum.rotation.x = Math.PI / 2;
      carbonPlenum.position.set(0, 0.45, 0.0);
      engineGroup.add(carbonPlenum);

      var respTank = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.38, 20), engineCarbonMat);
      respTank.rotation.z = Math.PI / 2;
      respTank.position.set(0, 0.56, -0.34);
      engineGroup.add(respTank);
      [-0.14, 0.14].forEach(function (tx) {
        var strap = new THREE.Mesh(new THREE.TorusGeometry(0.088, 0.006, 8, 20), orangeAnodMat);
        strap.rotation.y = Math.PI / 2;
        strap.position.set(tx, 0.56, -0.34);
        engineGroup.add(strap);

        var bracket = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.12, 0.032), billetMat);
        bracket.position.set(tx, 0.45, -0.34);
        engineGroup.add(bracket);
      });

      // ----------------------------------------------------------------------
      // 3B. SCENE 3: CONVENTIONAL 7-SPEED TWIN-SHAFT COAXIAL DCT CUTAWAY
      // ----------------------------------------------------------------------
      var dctGroup = new THREE.Group();
      dctGroup.position.set(0, 0.56, 1.05);
      dctGroup.visible = false;
      mechRoot.add(dctGroup);

      // Cutaway Cast-Aluminum Bellhousing Ribs & End-Plates
      [-0.50, 0.72].forEach(function (dz, di) {
        var dPlate = new THREE.Mesh(new THREE.CylinderGeometry(di === 0 ? 0.38 : 0.28, di === 0 ? 0.38 : 0.28, 0.022, 28, 1, false, 0, Math.PI * 1.45), glassCasingMat);
        dPlate.rotation.x = Math.PI / 2;
        dPlate.position.set(0, -0.06, dz);
        dctGroup.add(dPlate);
        var dRim = new THREE.Mesh(new THREE.TorusGeometry(di === 0 ? 0.38 : 0.28, 0.012, 8, 28), billetMat);
        dRim.position.set(0, -0.06, dz);
        dctGroup.add(dRim);
      });

      // Heavy Dual-Mass Flywheel + Starter Ring Gear
      var dctFlywheel = new THREE.Group();
      dctFlywheel.position.z = -0.46;
      dctGroup.add(dctFlywheel);
      var dctFwMass = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.048, 32), darkSteelMat);
      dctFwMass.rotation.x = Math.PI / 2;
      dctFlywheel.add(dctFwMass);
      var dctRingGear = createPrecisionGear(0.335, 0.022, 48, billetMat, 0.0, 0.72);
      dctFlywheel.add(dctRingGear);

      // Dual Concentric Wet/Dry Clutch Drum (Odd + Even Coaxial Clutches)
      var dctCoaxialDrum = new THREE.Group();
      dctCoaxialDrum.position.z = -0.26;
      dctGroup.add(dctCoaxialDrum);
      var dctOuterDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.17, 28, 1, true, 0, Math.PI * 1.55), amberBeamMat);
      dctOuterDrum.rotation.x = Math.PI / 2;
      dctCoaxialDrum.add(dctOuterDrum);
      var dctInnerDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.15, 24, 1, true), darkSteelMat);
      dctInnerDrum.rotation.x = Math.PI / 2;
      dctCoaxialDrum.add(dctInnerDrum);

      // Inner Solid Input Shaft + Outer Hollow Coaxial Sleeve + Parallel Output Layshaft (Group-wrapped so .rotation.z spins cleanly around Z!)
      var dctShaft1 = new THREE.Group();
      dctShaft1.position.z = 0.18;
      var dctShaft1Mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.026, 0.026, 1.18, 16), steelMat);
      dctShaft1Mesh.rotation.x = Math.PI / 2;
      dctShaft1.add(dctShaft1Mesh);
      dctGroup.add(dctShaft1);

      var dctShaft2 = new THREE.Group();
      dctShaft2.position.z = -0.02;
      var dctShaft2Mesh = new THREE.Mesh(new THREE.CylinderGeometry(0.050, 0.050, 0.56, 20, 1, true, 0, Math.PI * 1.45), amberBeamMat);
      dctShaft2Mesh.rotation.x = Math.PI / 2;
      dctShaft2.add(dctShaft2Mesh);
      dctGroup.add(dctShaft2);

      var dctLayDist = 0.25;
      var dctLayShaft = new THREE.Group();
      dctLayShaft.position.set(0, -dctLayDist, 0.26);
      var dctLayShaftMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.96, 16), billetMat);
      dctLayShaftMesh.rotation.x = Math.PI / 2;
      dctLayShaft.add(dctLayShaftMesh);
      dctGroup.add(dctLayShaft);

      // Shift Fork Rail + Brass Synchromesh Rings + Selector Forks
      var dctForkRail = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, 0.78, 10), steelMat);
      dctForkRail.rotation.x = Math.PI / 2;
      dctForkRail.position.set(0.18, -0.12, 0.26);
      dctGroup.add(dctForkRail);

      var dctTorqueBeamMat = new THREE.MeshBasicMaterial({
        color: '#38bdf8',
        transparent: true,
        opacity: 0.45,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      var dctTorqueBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 1.12, 16, 1, true), dctTorqueBeamMat);
      dctTorqueBeam.rotation.x = Math.PI / 2;
      dctTorqueBeam.position.z = 0.18;
      dctGroup.add(dctTorqueBeam);

      // 7 Constant-Center Meshed Gear Pairs (Z_sum = 44, exact tangent pitch circles!)
      var dctM = (2 * dctLayDist) / 44;
      var dctGears = [];
      var dctPairDefs = [
        { z1: 13, z2: 31 },
        { z1: 15, z2: 29 },
        { z1: 17, z2: 27 },
        { z1: 19, z2: 25 },
        { z1: 21, z2: 23 },
        { z1: 23, z2: 21 },
        { z1: 25, z2: 19 },
      ];
      dctPairDefs.forEach(function (dp, dg) {
        var r1 = (dctM * dp.z1) / 2;
        var r2 = (dctM * dp.z2) / 2;
        var gz = -0.06 + dg * 0.115;
        var mat1 = dg % 2 === 0 ? amberBeamMat : cyanBeamMat;
        var mat2 = dg % 2 === 0 ? billetMat : darkSteelMat;
        var gTop = createPrecisionGear(r1, 0.036, dp.z1, mat1, 0.0);
        gTop.position.set(0, 0, gz);
        dctGroup.add(gTop);
        var gBot = createPrecisionGear(r2, 0.036, dp.z2, mat2, 0.0);
        gBot.position.set(0, -dctLayDist, gz);
        dctGroup.add(gBot);
        dctGears.push({ gTop: gTop, gBot: gBot, z1: dp.z1, z2: dp.z2 });

        if (dg === 1 || dg === 3 || dg === 5) {
          var synRing = new THREE.Mesh(new THREE.TorusGeometry(0.065, 0.009, 8, 20), brassMat);
          synRing.position.set(0, -dctLayDist, gz + 0.045);
          dctGroup.add(synRing);
          var forkArm = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.014, 0.018), orangeAnodMat);
          forkArm.position.set(0.09, -dctLayDist * 0.5 - 0.06, gz + 0.045);
          dctGroup.add(forkArm);
        }
      });

      var dctLossSpr = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: glowRed,
          transparent: true,
          opacity: 0.0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      dctLossSpr.position.set(0, 0.08, -0.22);
      dctLossSpr.scale.set(0.75, 0.75, 1);
      dctGroup.add(dctLossSpr);

      // ----------------------------------------------------------------------
      // 3C. SCENE 4: DEAD-WEIGHT STRIP GHOST PARTS (-35 KG)
      // ----------------------------------------------------------------------
      var stripGroup = new THREE.Group();
      stripGroup.position.set(0, 0.56, 1.15);
      stripGroup.visible = false;
      mechRoot.add(stripGroup);

      var stripGhostMat = new THREE.MeshPhysicalMaterial({
        color: '#ef4444',
        metalness: 0.6,
        roughness: 0.25,
        transparent: true,
        opacity: 0.65,
        wireframe: false,
      });

      var stripFlywheel = new THREE.Mesh(new THREE.CylinderGeometry(0.35, 0.35, 0.055, 32), stripGhostMat);
      stripFlywheel.rotation.x = Math.PI / 2;
      stripFlywheel.position.z = -0.36;
      stripGroup.add(stripFlywheel);

      var stripDrum = new THREE.Mesh(new THREE.CylinderGeometry(0.26, 0.26, 0.16, 28, 1, true), stripGhostMat);
      stripDrum.rotation.x = Math.PI / 2;
      stripDrum.position.z = -0.18;
      stripGroup.add(stripDrum);

      var stripSynchros = [];
      for (var ss = 0; ss < 4; ss++) {
        var syn = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.018, 10, 24), stripGhostMat);
        syn.position.set(0, -0.22, -0.05 + ss * 0.16);
        stripGroup.add(syn);
        stripSynchros.push(syn);
      }

      // ----------------------------------------------------------------------
      // 3D. KOENIGSEGG 9-SPEED LIGHT SPEED TRANSMISSION (LST) CORE (Scenes 4-11)
      //     3 Parallel Triangular Shafts + 6 Constant-Mesh Gear Pairs + 7 Clutches
      // ----------------------------------------------------------------------
      var lstGroup = new THREE.Group();
      lstGroup.position.set(0, 0.56, 1.38);
      mechRoot.add(lstGroup);

      // Shaft Triangular Cluster Coordinates (mathematically non-clipping clearances!)
      var P_IN = { x: 0.0, y: 0.27 };
      var P_MID = { x: -0.19, y: -0.04 };
      var P_OUT = { x: 0.21, y: -0.07 };

      var dCenterA = Math.hypot(P_MID.x - P_IN.x, P_MID.y - P_IN.y); // 0.3636 m
      var alphaA = Math.atan2(P_MID.y - P_IN.y, P_MID.x - P_IN.x);
      var mA = (2 * dCenterA) / 56; // Z_sum_A = 56

      var dCenterB = Math.hypot(P_OUT.x - P_MID.x, P_OUT.y - P_MID.y); // 0.4011 m
      var alphaB = Math.atan2(P_OUT.y - P_MID.y, P_OUT.x - P_MID.x);
      var mB = (2 * dCenterB) / 60; // Z_sum_B = 60

      // Exact Triangle-Tangent Reverse Idler Position (coupled to S_MID & S_OUT at z = 0.58)
      var mRev = 0.0125;
      var zRevMid = 14;
      var zRevIdler = 17;
      var zRevOut = 25;
      var dRev1 = (mRev * (zRevMid + zRevIdler)) / 2; // 0.19375 m
      var dRev2 = (mRev * (zRevIdler + zRevOut)) / 2; // 0.26250 m
      var cosPhiRev = clamp((dCenterB * dCenterB + dRev1 * dRev1 - dRev2 * dRev2) / (2 * dCenterB * dRev1), -1, 1);
      var angIdler = alphaB - Math.acos(cosPhiRev);
      var P_IDL = {
        x: P_MID.x + Math.cos(angIdler) * dRev1,
        y: P_MID.y + Math.sin(angIdler) * dRev1,
      };
      var alphaRev1 = Math.atan2(P_IDL.y - P_MID.y, P_IDL.x - P_MID.x);
      var alphaRev2 = Math.atan2(P_OUT.y - P_IDL.y, P_OUT.x - P_IDL.x);

      // Translucent Glass Housing + Machined Billet End-Plates, Center Bearing Web & Tie-Ribs
      var housingShell = new THREE.Mesh(
        new THREE.CylinderGeometry(0.52, 0.49, 1.24, 32, 1, true),
        glassCasingMat
      );
      housingShell.rotation.x = Math.PI / 2;
      housingShell.position.set(0, 0.02, 0.05);
      lstGroup.add(housingShell);

      // Cutaway Billet Bearing Webs at Front (-0.55), Center (+0.01), and Rear (+0.65)
      var webSpecs = [
        { z: -0.55, r: 0.52, bearings: [P_IN, P_MID] },
        { z: 0.01, r: 0.505, bearings: [P_IN, P_MID, P_OUT] },
        { z: 0.65, r: 0.49, bearings: [P_MID, P_OUT, P_IDL] },
      ];
      webSpecs.forEach(function (ws, wIdx) {
        var flange = new THREE.Mesh(new THREE.TorusGeometry(ws.r, 0.018, 10, 32), billetMat);
        flange.position.set(0, 0.02, ws.z);
        lstGroup.add(flange);

        // Translucent Billet Web Disc with Bearing Bore Holes
        var wShape = new THREE.Shape();
        wShape.absarc(0, 0.02, ws.r - 0.014, 0, Math.PI * 2, false);
        ws.bearings.forEach(function (bp) {
          var hole = new THREE.Path();
          hole.absarc(bp.x, bp.y, 0.048, 0, Math.PI * 2, true);
          wShape.holes.push(hole);
        });
        var webPlateGeo = new THREE.ExtrudeGeometry(wShape, { depth: 0.018, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 1 });
        webPlateGeo.translate(0, 0, -0.009);
        var webMat = wIdx === 1 ? glassCasingMat : new THREE.MeshPhysicalMaterial({
          color: '#334155',
          metalness: 0.78,
          roughness: 0.25,
          transparent: true,
          opacity: 0.34,
          depthWrite: false,
          side: THREE.DoubleSide,
        });
        var webMesh = new THREE.Mesh(webPlateGeo, webMat);
        webMesh.position.z = ws.z;
        lstGroup.add(webMesh);

        // Precision Outer Bearing Races + Brass Retainers at every shaft support!
        ws.bearings.forEach(function (bp) {
          var bOuter = new THREE.Mesh(new THREE.TorusGeometry(0.044, 0.008, 8, 20), steelMat);
          bOuter.position.set(bp.x, bp.y, ws.z);
          lstGroup.add(bOuter);
          var bCage = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.0045, 6, 16), brassMat);
          bCage.position.set(bp.x, bp.y, ws.z);
          lstGroup.add(bCage);
        });

        for (var hb = 0; hb < 12; hb++) {
          var hba = (hb / 12) * Math.PI * 2;
          var bolt = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, 0.026, 6), steelMat);
          bolt.rotation.x = Math.PI / 2;
          bolt.position.set(Math.cos(hba) * ws.r, 0.02 + Math.sin(hba) * ws.r, ws.z);
          lstGroup.add(bolt);
        }
      });

      // 4 Longitudinal Structural Tie-Ribs connecting Front -> Center -> Rear Plates
      [Math.PI * 0.22, Math.PI * 0.78, Math.PI * 1.22, Math.PI * 1.78].forEach(function (ra) {
        var rib = new THREE.Mesh(new THREE.CylinderGeometry(0.011, 0.011, 1.22, 8), billetMat);
        rib.rotation.x = Math.PI / 2;
        rib.position.set(Math.cos(ra) * 0.505, 0.02 + Math.sin(ra) * 0.505, 0.05);
        lstGroup.add(rib);
      });

      // Lower Billet Hydraulic Sump + Cooling Fins + 7 Solenoid Actuators (C1..C7) + Routed Galleries (ZERO gear clipping!)
      var sumpMat = new THREE.MeshStandardMaterial({ color: '#1e293b', metalness: 0.88, roughness: 0.26 });
      var hydSump = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.055, 1.06), sumpMat);
      hydSump.position.set(0, -0.45, 0.05);
      lstGroup.add(hydSump);
      for (var hr = -4; hr <= 4; hr++) {
        var sumpFin = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.014, 0.020), billetMat);
        sumpFin.position.set(0, -0.482, 0.05 + hr * 0.115);
        lstGroup.add(sumpFin);
      }

      // Clutch Z-planes sit STRICTLY between gears (never inside a gear!)
      var clutchPositions = [
        { id: 1, x: P_IN.x, y: P_IN.y, z: -0.47, color: '#38bdf8' },
        { id: 2, x: P_IN.x, y: P_IN.y, z: -0.31, color: '#38bdf8' },
        { id: 3, x: P_IN.x, y: P_IN.y, z: -0.15, color: '#38bdf8' },
        { id: 4, x: P_OUT.x, y: P_OUT.y, z: 0.05, color: '#10b981' },
        { id: 5, x: P_OUT.x, y: P_OUT.y, z: 0.21, color: '#10b981' },
        { id: 6, x: P_OUT.x, y: P_OUT.y, z: 0.37, color: '#10b981' },
        { id: 7, x: P_OUT.x, y: P_OUT.y, z: 0.515, color: '#f59e0b' },
      ];

      var solGlowMats = [];
      clutchPositions.forEach(function (cp, sv) {
        var sx = cp.id <= 3 ? 0.16 : (0.04 + (cp.id - 4) * 0.048);
        var sz = cp.z;
        var sMat = new THREE.MeshStandardMaterial({
          color: '#d97706',
          metalness: 0.85,
          roughness: 0.22,
          emissive: new THREE.Color('#f59e0b'),
          emissiveIntensity: 0.0,
        });
        solGlowMats.push(sMat);
        var sol = new THREE.Mesh(new THREE.CylinderGeometry(0.017, 0.017, 0.060, 12), sMat);
        sol.position.set(sx, -0.40, sz);
        lstGroup.add(sol);

        // Route feed tubes OUTSIDE all gear pitch circles in each clutch's open Z-gap!
        var pipePts = cp.id <= 3
          ? [
              new THREE.Vector3(sx, -0.37, sz),
              new THREE.Vector3(0.35, -0.26, sz),
              new THREE.Vector3(0.37, 0.18, sz),
              new THREE.Vector3(P_IN.x + 0.072, P_IN.y, sz),
            ]
          : [
              new THREE.Vector3(sx, -0.37, sz),
              new THREE.Vector3(P_OUT.x + 0.06, -0.31, sz),
              new THREE.Vector3(P_OUT.x + 0.02, -0.15, sz),
              new THREE.Vector3(P_OUT.x, P_OUT.y - 0.072, sz),
            ];
        var feedPipe = new THREE.Mesh(
          new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pipePts), 14, 0.0055, 8, false),
          steelMat
        );
        lstGroup.add(feedPipe);
      });

      // Three Parallel Machined Steel Shafts with Visible Spline Ribs (spin around Z axis!)
      function buildSplinedShaft(radius, len, zCenter, mat) {
        var spinGroup = new THREE.Group();
        spinGroup.position.z = zCenter;
        var core = new THREE.Mesh(new THREE.CylinderGeometry(radius, radius, len, 18), mat);
        core.rotation.x = Math.PI / 2;
        spinGroup.add(core);
        for (var sp = 0; sp < 4; sp++) {
          var ang = (sp / 4) * Math.PI * 2;
          var rib = new THREE.Mesh(new THREE.BoxGeometry(0.007, 0.010, len * 0.94), steelMat);
          rib.position.set(Math.cos(ang) * radius, Math.sin(ang) * radius, 0);
          rib.rotation.z = ang;
          spinGroup.add(rib);
        }
        return spinGroup;
      }

      var sInGroup = new THREE.Group();
      sInGroup.position.set(P_IN.x, P_IN.y, 0);
      lstGroup.add(sInGroup);
      var sInCore = buildSplinedShaft(0.026, 0.56, -0.27, steelMat);
      sInGroup.add(sInCore);

      var sMidGroup = new THREE.Group();
      sMidGroup.position.set(P_MID.x, P_MID.y, 0);
      lstGroup.add(sMidGroup);
      var sMidCore = buildSplinedShaft(0.028, 1.22, 0.05, darkSteelMat);
      sMidGroup.add(sMidCore);

      var sOutGroup = new THREE.Group();
      sOutGroup.position.set(P_OUT.x, P_OUT.y, 0);
      lstGroup.add(sOutGroup);
      var sOutCore = buildSplinedShaft(0.030, 0.68, 0.33, steelMat);
      sOutGroup.add(sOutCore);

      // Stage A Constant-Mesh Helical Gear Pairs (Z_sum = 56) at z = -0.40, -0.24, -0.08
      var stageASpecs = [
        { id: 1, zIn: 15, zMid: 41, zPos: -0.40 },
        { id: 2, zIn: 18, zMid: 38, zPos: -0.24 },
        { id: 3, zIn: 21, zMid: 35, zPos: -0.08 },
      ];
      var stageAGears = [];
      stageASpecs.forEach(function (sp) {
        var rIn = (mA * sp.zIn) / 2;
        var rMid = (mA * sp.zMid) / 2;
        var gInMat = cyanBeamMat.clone();
        var gMidMat = steelMat.clone();
        var hIn = 0.14 * (0.12 / rIn);
        var hMid = -0.14 * (0.12 / rMid);

        var gIn = createPrecisionGear(rIn, 0.044, sp.zIn, gInMat, hIn);
        gIn.position.set(P_IN.x, P_IN.y, sp.zPos);
        lstGroup.add(gIn);

        var gMid = createPrecisionGear(rMid, 0.044, sp.zMid, gMidMat, hMid);
        gMid.position.set(P_MID.x, P_MID.y, sp.zPos);
        lstGroup.add(gMid);

        stageAGears.push({ spec: sp, gIn: gIn, gMid: gMid, gInMat: gInMat, gMidMat: gMidMat });
      });

      // Stage B Constant-Mesh Helical Gear Pairs (Z_sum = 60) at z = +0.12, +0.28, +0.44
      var stageBSpecs = [
        { id: 1, zMid: 22, zOut: 38, zPos: 0.44 }, // Low range (1-3)
        { id: 2, zMid: 33, zOut: 27, zPos: 0.28 }, // Mid range (4-6)
        { id: 3, zMid: 43, zOut: 17, zPos: 0.12 }, // High range (7-9)
      ];
      var stageBGears = [];
      stageBSpecs.forEach(function (sp) {
        var rMid = (mB * sp.zMid) / 2;
        var rOut = (mB * sp.zOut) / 2;
        var gMidMat = amberBeamMat.clone();
        var gOutMat = emeraldBeamMat.clone();
        var hMid = 0.14 * (0.14 / rMid);
        var hOut = -0.14 * (0.14 / rOut);

        var gMid = createPrecisionGear(rMid, 0.044, sp.zMid, gMidMat, hMid);
        gMid.position.set(P_MID.x, P_MID.y, sp.zPos);
        lstGroup.add(gMid);

        var gOut = createPrecisionGear(rOut, 0.044, sp.zOut, gOutMat, hOut);
        gOut.position.set(P_OUT.x, P_OUT.y, sp.zPos);
        lstGroup.add(gOut);

        stageBGears.push({ spec: sp, gMid: gMid, gOut: gOut, gMidMat: gMidMat, gOutMat: gOutMat });
      });

      // Full 3-Gear Reverse Idler Train at z = +0.58 (Drive on S_MID -> Stub-Mounted Idler -> Driven on S_OUT / C7)
      var revDrive = createPrecisionGear((mRev * zRevMid) / 2, 0.034, zRevMid, darkSteelMat, 0.0);
      revDrive.position.set(P_MID.x, P_MID.y, 0.58);
      lstGroup.add(revDrive);

      var revIdlerStub = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.16, 14), steelMat);
      revIdlerStub.rotation.x = Math.PI / 2;
      revIdlerStub.position.set(P_IDL.x, P_IDL.y, 0.59);
      lstGroup.add(revIdlerStub);

      var revIdlerMat = darkSteelMat.clone();
      var revIdler = createPrecisionGear((mRev * zRevIdler) / 2, 0.034, zRevIdler, revIdlerMat, 0.0);
      revIdler.position.set(P_IDL.x, P_IDL.y, 0.58);
      lstGroup.add(revIdler);

      var revDriven = createPrecisionGear((mRev * zRevOut) / 2, 0.034, zRevOut, darkSteelMat, 0.0);
      revDriven.position.set(P_OUT.x, P_OUT.y, 0.58);
      lstGroup.add(revDriven);

      // 7 Crisp Wet Multi-Plate Clutch Packs (C1..C3 on Stage A, C4..C6 on Stage B, C7 Reverse)
      var clutchPacks = [];
      clutchPositions.forEach(function (cp) {
        var cGrp = new THREE.Group();
        cGrp.position.set(cp.x, cp.y, cp.z);
        lstGroup.add(cGrp);

        var cMat = new THREE.MeshStandardMaterial({
          color: cp.color,
          metalness: 0.78,
          roughness: 0.22,
          emissive: new THREE.Color(cp.color),
          emissiveIntensity: 0.10,
        });

        var basket = new THREE.Mesh(
          new THREE.CylinderGeometry(0.072, 0.072, 0.044, 24, 1, true, 0, Math.PI * 1.45),
          darkSteelMat
        );
        basket.rotation.x = Math.PI / 2;
        cGrp.add(basket);

        var collar = new THREE.Mesh(new THREE.TorusGeometry(0.070, 0.0055, 8, 24), cMat);
        collar.position.z = -0.020;
        cGrp.add(collar);

        var plates = [];
        for (var pl = 0; pl < 6; pl++) {
          var pMat = pl % 2 === 0 ? cMat : brassMat;
          var plate = new THREE.Mesh(new THREE.TorusGeometry(0.054, 0.0038, 8, 24), pMat);
          plate.position.z = -0.018 + pl * 0.0072;
          cGrp.add(plate);
          plates.push(plate);
        }

        var cSpr = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: cp.id <= 3 ? glowCyan : (cp.id <= 6 ? glowEmerald : glowAmber),
            transparent: true,
            opacity: 0.0,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          })
        );
        cSpr.scale.set(0.20, 0.20, 1);
        cGrp.add(cSpr);

        clutchPacks.push({ info: cp, group: cGrp, cMat: cMat, plates: plates, glow: cSpr });
      });

      // Sleek Non-Blinding Shaft Torque Highlight Sleeves (preserve clutch plate clarity!)
      var sInBeamMat = new THREE.MeshBasicMaterial({ color: '#38bdf8', transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false });
      var sInBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.031, 0.031, 0.54, 16, 1, true), sInBeamMat);
      sInBeam.rotation.x = Math.PI / 2;
      sInBeam.position.set(P_IN.x, P_IN.y, -0.27);
      lstGroup.add(sInBeam);

      var sMidBeamMat = new THREE.MeshBasicMaterial({ color: '#f59e0b', transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false });
      var sMidBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.033, 0.033, 1.18, 16, 1, true), sMidBeamMat);
      sMidBeam.rotation.x = Math.PI / 2;
      sMidBeam.position.set(P_MID.x, P_MID.y, 0.05);
      lstGroup.add(sMidBeam);

      var sOutBeamMat = new THREE.MeshBasicMaterial({ color: '#10b981', transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false });
      var sOutBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.66, 16, 1, true), sOutBeamMat);
      sOutBeam.rotation.x = Math.PI / 2;
      sOutBeam.position.set(P_OUT.x, P_OUT.y, 0.33);
      lstGroup.add(sOutBeam);

      // UPOD 7th -> 4th Jump Plasma Arc (C4 -> C5 on S_OUT + B3 -> B2 Matrix Crossover!)
      var jumpCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(P_OUT.x, P_OUT.y + 0.04, 0.05),
        new THREE.Vector3(P_OUT.x + 0.14, P_OUT.y + 0.16, 0.13),
        new THREE.Vector3(P_OUT.x, P_OUT.y + 0.04, 0.21),
        new THREE.Vector3((P_MID.x + P_OUT.x) * 0.5, 0.10, 0.25),
        new THREE.Vector3(P_MID.x, P_MID.y + 0.04, 0.28),
      ]);
      var jumpArcMat = new THREE.MeshBasicMaterial({
        color: '#fde68a',
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      var jumpArcMesh = new THREE.Mesh(new THREE.TubeGeometry(jumpCurve, 32, 0.016, 8, false), jumpArcMat);
      lstGroup.add(jumpArcMesh);

      // ======================================================================
      // 3E. SCENE 5-8 DISTINCT DISMANTLED MECHANICAL HERO ASSEMBLIES
      //     (Prevents repeating the same gearbox tube across middle scenes!)
      // ======================================================================

      // --- Scene 5 (20-25s): Isolated 3-Shaft Triangular Cluster (Bare Shafts + Bearings + Triangle Lasers) ---
      var triClusterGroup = new THREE.Group();
      triClusterGroup.position.set(0, 0.54, 1.38);
      triClusterGroup.visible = false;
      mechRoot.add(triClusterGroup);

      var triNodes = [
        { pos: [0.0, 0.24], col: '#38bdf8', mat: cyanBeamMat, r: 0.048, len: 1.15 },
        { pos: [-0.26, -0.18], col: '#f59e0b', mat: amberBeamMat, r: 0.052, len: 1.32 },
        { pos: [0.26, -0.18], col: '#10b981', mat: emeraldBeamMat, r: 0.050, len: 1.18 },
      ];
      var triShafts = [];
      triNodes.forEach(function (tn) {
        var sGrp = new THREE.Group();
        sGrp.position.set(tn.pos[0], tn.pos[1], 0);
        var sMesh = buildSplinedShaft(tn.r, tn.len, 0, tn.mat);
        sGrp.add(sMesh);
        [-tn.len * 0.44, tn.len * 0.44].forEach(function (bz) {
          var race = new THREE.Mesh(new THREE.TorusGeometry(tn.r + 0.032, 0.012, 10, 24), billetMat);
          race.position.z = bz;
          sGrp.add(race);
          var ring = new THREE.Mesh(new THREE.TorusGeometry(tn.r + 0.052, 0.006, 8, 24), tn.mat);
          ring.position.z = bz;
          sGrp.add(ring);
        });
        triClusterGroup.add(sGrp);
        triShafts.push(sMesh);
      });
      // Glowing triangular strut frame connecting S_IN - S_MID - S_OUT
      var triPairs = [[0, 1], [1, 2], [2, 0]];
      [-0.46, 0.46].forEach(function (tz) {
        triPairs.forEach(function (pr) {
          var a = triNodes[pr[0]].pos, b = triNodes[pr[1]].pos;
          var curve = new THREE.LineCurve3(new THREE.Vector3(a[0], a[1], tz), new THREE.Vector3(b[0], b[1], tz));
          var strut = new THREE.Mesh(new THREE.TubeGeometry(curve, 2, 0.008, 6, false), cyanBeamMat);
          triClusterGroup.add(strut);
        });
      });

      // --- Scene 6 (25-30s): Separated Stage A x Stage B 3x3 Gear Tree ---
      var matrixStageGroup = new THREE.Group();
      matrixStageGroup.position.set(0, 0.54, 1.38);
      matrixStageGroup.visible = false;
      mechRoot.add(matrixStageGroup);

      var matAGears = [];
      var matBGears = [];
      var matBridgeMat = new THREE.MeshBasicMaterial({ color: '#fde68a', transparent: true, opacity: 0.75, blending: THREE.AdditiveBlending, depthWrite: false });
      var matBridge = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.85, 10), matBridgeMat);
      matBridge.rotation.z = Math.PI / 2;
      matrixStageGroup.add(matBridge);

      for (var mi = 0; mi < 3; mi++) {
        var my = (1 - mi) * 0.24;
        var gA = createPrecisionGear(0.11 + mi * 0.015, 0.048, 16 + mi * 3, cyanBeamMat.clone(), 0.14);
        gA.position.set(-0.42, my, 0);
        matrixStageGroup.add(gA);
        matAGears.push(gA);

        var gB = createPrecisionGear(0.11 + (2 - mi) * 0.015, 0.048, 16 + (2 - mi) * 3, emeraldBeamMat.clone(), -0.14);
        gB.position.set(0.42, my, 0);
        matrixStageGroup.add(gB);
        matBGears.push(gB);
      }

      // --- Scene 7 (30-35s): Exploded Giant Wet Multi-Plate Clutch Pack (22.4 BAR) ---
      var clutchHeroGroup = new THREE.Group();
      clutchHeroGroup.position.set(0, 0.54, 1.38);
      clutchHeroGroup.visible = false;
      mechRoot.add(clutchHeroGroup);

      var chBasket = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.44, 28, 1, true, 0, Math.PI * 1.45), darkSteelMat);
      chBasket.rotation.x = Math.PI / 2;
      chBasket.position.z = -0.16;
      clutchHeroGroup.add(chBasket);

      var chHub = buildSplinedShaft(0.065, 0.96, 0, steelMat);
      clutchHeroGroup.add(chHub);

      var chPlates = [];
      for (var cp = 0; cp < 8; cp++) {
        var isFric = cp % 2 === 0;
        var disc = new THREE.Mesh(
          new THREE.CylinderGeometry(isFric ? 0.26 : 0.23, isFric ? 0.26 : 0.23, 0.014, 32),
          isFric ? amberBeamMat : billetMat
        );
        disc.rotation.x = Math.PI / 2;
        var pWrap = new THREE.Group();
        pWrap.add(disc);
        clutchHeroGroup.add(pWrap);
        chPlates.push(pWrap);
      }
      var chPiston = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.028, 12, 32), cyanBeamMat);
      chPiston.position.z = 0.36;
      clutchHeroGroup.add(chPiston);

      // --- Scene 8 (35-40s): Macro Face-On Constant-Mesh Gear Pair (Opposite Spin Physics!) ---
      var meshHeroGroup = new THREE.Group();
      meshHeroGroup.position.set(0, 0.54, 1.38);
      meshHeroGroup.visible = false;
      mechRoot.add(meshHeroGroup);

      var mhZ1 = 18, mhZ2 = 34;
      var mhMod = 0.022;
      var mhR1 = (mhMod * mhZ1) / 2;
      var mhR2 = (mhMod * mhZ2) / 2;
      var mhDist = mhR1 + mhR2;

      var mhLeft = createPrecisionGear(mhR1, 0.09, mhZ1, cyanBeamMat, 0.16);
      mhLeft.position.set(-mhDist * 0.52, 0, 0);
      meshHeroGroup.add(mhLeft);

      var mhRight = createPrecisionGear(mhR2, 0.09, mhZ2, amberBeamMat, -0.16);
      mhRight.position.set(mhDist * 0.48, 0, 0);
      meshHeroGroup.add(mhRight);

      var mhRing1 = new THREE.Mesh(new THREE.TorusGeometry(mhR1, 0.006, 8, 36), cyanBeamMat);
      mhRing1.position.set(-mhDist * 0.52, 0, 0.055);
      meshHeroGroup.add(mhRing1);
      var mhRing2 = new THREE.Mesh(new THREE.TorusGeometry(mhR2, 0.006, 8, 48), amberBeamMat);
      mhRing2.position.set(mhDist * 0.48, 0, 0.055);
      meshHeroGroup.add(mhRing2);

      // Rear Final Drive Ring Gear (3.364:1) & Compact Stub Half-Shafts (zero screen-edge clipping!)
      var diffGroup = new THREE.Group();
      diffGroup.position.set(0, 0.38, 1.38);
      mechRoot.add(diffGroup);
      var diffRing = createPrecisionGear(0.19, 0.048, 28, steelMat, 0.20);
      diffRing.rotation.y = Math.PI / 2;
      diffGroup.add(diffRing);
      [-0.24, 0.24].forEach(function (hx) {
        var halfShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.42, 12), steelMat);
        halfShaft.rotation.z = Math.PI / 2;
        halfShaft.position.x = hx;
        diffGroup.add(halfShaft);
        var cvBoot = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.028, 0.07, 12), darkSteelMat);
        cvBoot.rotation.z = Math.PI / 2;
        cvBoot.position.x = hx * 1.65;
        diffGroup.add(cvBoot);
      });

      // ======================================================================
      // 4. SUBTLE THERMAL / AIRFLOW / OIL-MIST PARTICLES
      // ======================================================================
      var P_COUNT = 120;
      var pPositions = new Float32Array(P_COUNT * 3);
      var pColors = new Float32Array(P_COUNT * 3);
      var pGeo = new THREE.BufferGeometry();
      pGeo.setAttribute('position', new THREE.BufferAttribute(pPositions, 3));
      pGeo.setAttribute('color', new THREE.BufferAttribute(pColors, 3));
      var pMat = new THREE.PointsMaterial({
        size: 0.045,
        map: glowCyan,
        vertexColors: true,
        transparent: true,
        opacity: 0.80,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });
      var particleCloud = new THREE.Points(pGeo, pMat);
      scene.add(particleCloud);

      // ======================================================================
      // 5. C1-CONTINUOUS SAFE-FRAMED CAMERA SPLINE (9:16 CENTER BAND y=390..1460)
      //    All distances strictly respect D >= 11.2m (Car) & D >= 3.4..5.4u (Core)
      // ======================================================================
      var camKeys = [
        // S01 (0-5s): Jesko Attack Hero Track Reveal (D = 12.9m -> full car & splitter inside x=60..1020)
        { t: 0.00, pos: [-7.0, 2.38, -10.6], look: [0.0, 0.55, 0.0] },
        { t: 4.55, pos: [-6.4, 2.22, -10.9], look: [0.0, 0.55, 0.0] },
        // S02 (5-10s): 5.0L Twin-Turbo Flat-Plane V8 (D = 4.9u)
        { t: 5.25, pos: [2.8, 2.25, -2.8], look: [0.0, 0.68, 0.72] },
        { t: 9.65, pos: [-2.7, 2.15, -2.9], look: [0.0, 0.68, 0.72] },
        // S03 (10-15s): Conventional Twin-Shaft DCT Bottleneck (D = 5.1u)
        { t: 10.25, pos: [4.2, 1.55, -1.8], look: [0.0, 0.54, 1.05] },
        { t: 14.65, pos: [4.4, 1.48, 0.4], look: [0.0, 0.54, 1.15] },
        // S04 (15-20s): Dead Weight Exploded Peel (-35 kg, D = 6.0u -> zero right-edge clip)
        { t: 15.25, pos: [5.1, 1.68, -0.3], look: [0.0, 0.52, 1.18] },
        { t: 19.65, pos: [4.9, 1.56, 2.7], look: [0.0, 0.52, 1.24] },
        // S05 (20-25s): 3-Shaft Parallel Triangular Geometry (D = 5.0u)
        { t: 20.25, pos: [2.9, 1.50, -2.4], look: [0.0, 0.54, 1.38] },
        { t: 24.65, pos: [-2.7, 1.55, -2.4], look: [0.0, 0.54, 1.38] },
        // S06 (25-30s): 3x3 Multiplication Matrix (Front-3/4 view so Stage A left & Stage B right read wide open!)
        { t: 25.25, pos: [1.4, 1.55, 5.3], look: [0.0, 0.54, 1.38] },
        { t: 29.65, pos: [-1.1, 1.45, 5.3], look: [0.0, 0.54, 1.38] },
        // S07 (30-35s): 7 Wet Multi-Plate Clutches 22.4 bar (D = 5.2u)
        { t: 30.25, pos: [4.7, 1.48, -0.2], look: [0.0, 0.52, 1.38] },
        { t: 34.65, pos: [4.5, 1.42, 2.9], look: [0.0, 0.52, 1.38] },
        // S08 (35-40s): Constant-Mesh Inverse Tooth Kinematics (D = 4.7u macro-safe, zero flange clip)
        { t: 35.25, pos: [2.2, 1.45, -2.9], look: [0.0, 0.54, 1.35] },
        { t: 39.65, pos: [-2.1, 1.48, -2.9], look: [0.0, 0.54, 1.35] },
        // S09 (40-45s): UPOD Cruising 7th Gear Ghosted Car + LST Core (D = 6.0u)
        { t: 40.25, pos: [5.1, 1.95, 4.0], look: [0.0, 0.54, 1.32] },
        { t: 44.65, pos: [4.7, 1.80, 4.3], look: [0.0, 0.54, 1.32] },
        // S10 (45-50s): Climax Direct 7th -> 4th 20ms Jump (D = 5.4u)
        { t: 45.25, pos: [4.8, 1.54, 0.2], look: [0.0, 0.54, 1.38] },
        { t: 49.65, pos: [4.6, 1.46, 2.9], look: [0.0, 0.54, 1.38] },
        // S11 (50-55s): Skipped 6th & 5th + Full Twin-Turbo Surge (D = 5.7u -> 12.6m pull back)
        { t: 50.25, pos: [4.7, 1.78, 4.3], look: [0.0, 0.56, 1.15] },
        { t: 54.65, pos: [-7.8, 2.22, 9.6], look: [0.0, 0.38, 0.35] },
        // S12 (55-60s): Koenigsegg Jesko Sunset Runway Finale (D = 13.0m, exhaust plume strictly above HUD)
        { t: 55.25, pos: [-8.0, 2.26, 10.2], look: [0.0, 0.36, 0.20] },
        { t: 60.00, pos: [-7.4, 2.15, 10.6], look: [0.0, 0.36, 0.20] },
      ];

      // Radius-Preserving Spherical Camera Spline (prevents chord over-zoom during orbits!)
      function sampleCamera(t) {
        if (t <= camKeys[0].t) return camKeys[0];
        if (t >= camKeys[camKeys.length - 1].t) return camKeys[camKeys.length - 1];
        for (var i = 0; i < camKeys.length - 1; i++) {
          var a = camKeys[i];
          var b = camKeys[i + 1];
          if (t >= a.t && t <= b.t) {
            var u = smoothstep(a.t, b.t, t);
            var lx = lerp(a.look[0], b.look[0], u);
            var ly = lerp(a.look[1], b.look[1], u);
            var lz = lerp(a.look[2], b.look[2], u);

            var vax = a.pos[0] - a.look[0], vay = a.pos[1] - a.look[1], vaz = a.pos[2] - a.look[2];
            var vbx = b.pos[0] - b.look[0], vby = b.pos[1] - b.look[1], vbz = b.pos[2] - b.look[2];
            var ra = Math.hypot(vax, vay, vaz) || 1;
            var rb = Math.hypot(vbx, vby, vbz) || 1;
            var r = lerp(ra, rb, u);

            var dax = vax / ra, day = vay / ra, daz = vaz / ra;
            var dbx = vbx / rb, dby = vby / rb, dbz = vbz / rb;
            var dot = clamp(dax * dbx + day * dby + daz * dbz, -0.9999, 1.0);
            var omega = Math.acos(dot);
            var dx, dy, dz;
            if (omega < 0.001) {
              dx = lerp(dax, dbx, u);
              dy = lerp(day, dby, u);
              dz = lerp(daz, dbz, u);
            } else {
              var sinO = Math.sin(omega);
              var s0 = Math.sin((1 - u) * omega) / sinO;
              var s1 = Math.sin(u * omega) / sinO;
              dx = dax * s0 + dbx * s1;
              dy = day * s0 + dby * s1;
              dz = daz * s0 + dbz * s1;
            }
            var dLen = Math.hypot(dx, dy, dz) || 1;
            return {
              pos: [lx + (dx / dLen) * r, ly + (dy / dLen) * r, lz + (dz / dLen) * r],
              look: [lx, ly, lz],
            };
          }
        }
        return camKeys[0];
      }

      // Smooth Opacity Helper for Sub-Assemblies (preserves opaque depthWrite when settled)
      function setGroupOpacity(grp, op) {
        op = clamp(op, 0, 1);
        grp.traverse(function (obj) {
          if (!obj.isMesh && !obj.isSprite) return;
          var mats = Array.isArray(obj.material) ? obj.material : [obj.material];
          for (var mi = 0; mi < mats.length; mi++) {
            var m = mats[mi];
            if (!m) continue;
            if (m._baseOp === undefined) {
              m._baseOp = m.opacity !== undefined ? m.opacity : 1.0;
              m._baseTrans = !!m.transparent;
              m._baseDW = m.depthWrite !== undefined ? m.depthWrite : true;
            }
            if (op < 0.995) {
              m.transparent = true;
              m.opacity = m._baseOp * op;
              m.depthWrite = false;
            } else {
              m.transparent = m._baseTrans;
              m.opacity = m._baseOp;
              m.depthWrite = m._baseDW;
            }
          }
        });
      }

      // ======================================================================
      // DETERMINISTIC FRAME RENDERER
      // ======================================================================
      var renderAt = function (t) {
        t = clamp(t, 0, 60.0);
        var st = computeJeskoState(t);
        var crankPhase = samplePhase(CRANK_PHASE, t);
        var midPhase = samplePhase(MID_PHASE, t);
        var outPhase = samplePhase(OUT_PHASE, t);

        // 1. Camera Spline
        var cam = sampleCamera(t);
        camera.position.set(cam.pos[0], cam.pos[1], cam.pos[2]);
        camera.lookAt(cam.look[0], cam.look[1], cam.look[2]);

        // 2. Smooth Environment Crossfade (Runway <-> 360 Blueprint Studio, zero 1-frame pop!)
        var runwayMix = 1.0;
        if (t > 4.55 && t < 5.45) {
          runwayMix = 1.0 - smoothstep(4.55, 5.45, t);
        } else if (t >= 5.45 && t <= 51.8) {
          runwayMix = 0.0;
        } else if (t > 51.8 && t < 54.6) {
          runwayMix = smoothstep(51.8, 54.6, t);
        }
        var cutawayMix = 1.0 - runwayMix;

        bgDomeMat.uniforms.uMix.value = cutawayMix;

        trackGroup.visible = runwayMix > 0.01;
        if (trackGroup.visible) {
          roadMat.opacity = runwayMix;
          roadMat.depthWrite = runwayMix > 0.65;
          poleMat.opacity = runwayMix;
          bulbMat.opacity = runwayMix;
          for (var rp = 0; rp < runwayPools.length; rp++) {
            runwayPools[rp].opacity = 0.06 * runwayMix;
          }
        }

        studioGrid.visible = cutawayMix > 0.01;
        if (studioGrid.visible) {
          studioGrid.material.opacity = cutawayMix * 0.85;
        }
        scene.fog.near = lerp(28, 55, cutawayMix);

        // Car Shell & Wheels Smooth Fade (zero popping, zero X-ray wheel occlusion!)
        var carOp = 0.0;
        if (t < 4.45) {
          carOp = 1.0;
        } else if (t < 4.95) {
          carOp = 1.0 - smoothstep(4.45, 4.95, t);
        } else if (t >= 39.9 && t < 44.95) {
          carOp = 0.11 * smoothstep(39.9, 40.5, t) * (1.0 - smoothstep(44.35, 44.95, t));
        } else if (t >= 49.95 && t < 52.5) {
          carOp = 0.11 * smoothstep(49.95, 50.55, t);
        } else if (t >= 52.5 && t < 54.7) {
          carOp = lerp(0.11, 1.0, smoothstep(52.5, 54.7, t));
        } else if (t >= 54.7) {
          carOp = 1.0;
        }

        var carVis = carOp > 0.005;
        carGroup.visible = carVis;
        if (carVis) {
          pearlWhiteMat.opacity = carOp;
          pearlWhiteMat.depthWrite = carOp > 0.65;
          carCarbonMat.opacity = carOp;
          carCarbonMat.depthWrite = carOp > 0.65;
          tangAccentMat.opacity = carOp;
          tangAccentMat.depthWrite = carOp > 0.65;
          carOrangeMat.opacity = carOp;
          carOrangeMat.depthWrite = carOp > 0.65;
          carSteelMat.opacity = carOp;
          carSteelMat.depthWrite = carOp > 0.65;
          carHeadLedMat.opacity = carOp;
          carTailLedMat.opacity = carOp;
          headConeMat.opacity = 0.11 * carOp * runwayMix;
          headPoolMat.opacity = 0.58 * carOp * runwayMix;
          tailPoolMat.opacity = 0.08 * carOp * runwayMix;
          canopyGlassMat.opacity = carOp * 0.82;

          var wheelOp = 0.0;
          if (t < 4.95) wheelOp = carOp;
          else if (t >= 53.3) wheelOp = smoothstep(53.3, 54.6, t);

          carTireMat.opacity = wheelOp;
          carTireMat.depthWrite = wheelOp > 0.65;
          rotorMats.forEach(function (rm) {
            rm.opacity = wheelOp;
            rm.depthWrite = wheelOp > 0.65;
            rm.emissiveIntensity = 0.0; // Zero brake-rotor glow during acceleration!
          });
          wheelGroups.forEach(function (wg) {
            wg.visible = wheelOp > 0.01;
          });
        }

        mechSpot.intensity = lerp(0.0, 2.9, clamp(cutawayMix + (t >= 50.0 && t < 54.5 ? 0.8 : 0.0), 0, 1));
        mechAccent.intensity = 2.2 * cutawayMix;
        mechAmber.intensity = 1.8 * cutawayMix;

        // Runway scroll & wheel rotation
        if (trackGroup.visible) {
          var roadSpeed = (st.speedKmh / 3.6) * 0.45 + 6.0;
          runwayTex.offset.y = -(t * roadSpeed * 0.18) % 1.0;
          gantryGroup.position.z = ((t * roadSpeed * 0.65) % 22);
          wheels.forEach(function (w) {
            w.rotation.x = -outPhase * 1.45;
          });
          carGroup.position.y = Math.sin(t * 8.0) * 0.004 * runwayMix;
          carGroup.rotation.x = 0;
        } else {
          carGroup.position.y = 0;
          carGroup.rotation.x = 0;
        }

        // Active Boomerang Rear Wing Pitch
        var wingTilt = t >= 55.4 ? smoothstep(55.4, 56.6, t) * -0.34 : 0.08;
        wingAssembly.rotation.x = wingTilt;

        // Exhaust E85 Afterburner Plume (Scenes 11 boost surge & 12 finale, strictly inside safe band)
        var plumeOp = 0.0;
        if (t >= 52.8 && t < 59.5) {
          plumeOp = smoothstep(52.8, 53.6, t) * (1.0 - smoothstep(58.8, 59.5, t));
        }
        var showPlume = plumeOp > 0.02;
        carFlameGroup.visible = showPlume;
        if (showPlume) {
          var flPulse = 0.88 + 0.22 * Math.sin(t * 62.0);
          carFlameGroup.scale.set(flPulse, flPulse, (0.75 + st.boost * 0.25) * plumeOp);
          flameOuter.material.opacity = 0.65 * plumeOp;
          flameInner.material.opacity = 0.85 * plumeOp;
          flameSpr.material.opacity = 0.62 * plumeOp;
        }

        // 3. 5.0L Twin-Turbo Flat-Plane V8 Kinematics (Scenes 2 & 11, smooth crossfade!)
        var engOp = 0.0;
        if (t >= 4.85 && t < 9.95) {
          engOp = smoothstep(4.85, 5.25, t) * (1.0 - smoothstep(9.55, 9.95, t));
        } else if (t >= 49.95 && t < 54.6) {
          engOp = smoothstep(49.95, 50.45, t) * (1.0 - smoothstep(53.6, 54.55, t));
        }
        var engineVis = engOp > 0.005;
        engineGroup.visible = engineVis;
        if (engineVis) {
          setGroupOpacity(engineGroup, engOp);
          // Clockwise crank rotation (-crankPhase) gives exact 1-8-3-6-4-5-2-7 even-fire!
          var theta = -crankPhase;
          crankGroup.rotation.z = theta;

          // 2:1 DOHC camshaft + cam lobes + cam sprocket rotation around Z axis
          camShafts.forEach(function (camGrp) {
            camGrp.rotation.z = theta * 0.5;
          });

          // Twin compressor wheels spinning at high ratio
          compressorWheels.forEach(function (cw, ci) {
            cw.rotation.z = crankPhase * (ci === 0 ? 7.5 : -7.5);
          });

          // Emissive turbo & Inconel header thermal glow
          turboHotMat.emissiveIntensity = 0.25 + clamp(st.boost / 2.2, 0, 1) * 1.45;
          headerHotMat.emissiveIntensity = 0.15 + clamp(st.boost / 2.2, 0, 1) * 1.15;

          var crankDeg720 = ((crankPhase * 180) / Math.PI) % 720;
          if (crankDeg720 < 0) crankDeg720 += 720;

          v8Parts.forEach(function (vp) {
            var c = vp.cyl;
            var pinAngle = theta + (c.pinBaseDeg * Math.PI) / 180;
            var pinX = Math.cos(pinAngle) * crankR;
            var pinY = Math.sin(pinAngle) * crankR;

            // Project pin onto cylinder axis (axisRad) for exact slider-crank law
            var dPhi = pinAngle - c.axisRad;
            var projAlong = crankR * Math.cos(dPhi);
            var perpOffset = crankR * Math.sin(dPhi);
            var rodAlong = Math.sqrt(Math.max(0.001, rodL * rodL - perpOffset * perpOffset));
            var wristDist = projAlong + rodAlong;

            var wristX = Math.cos(c.axisRad) * wristDist;
            var wristY = Math.sin(c.axisRad) * wristDist;

            vp.piston.position.set(wristX, wristY, c.z);
            vp.rod.position.set((pinX + wristX) * 0.5, (pinY + wristY) * 0.5, c.z);
            vp.rod.rotation.z = Math.atan2(wristY - pinY, wristX - pinX);

            // Harmonic 4-stroke valve timing + combustion flash
            var dFire = (crankDeg720 - c.fireDeg + 720) % 720;
            var flashVal = dFire < 68 ? Math.sin((dFire / 68) * Math.PI) : 0.0;
            vp.flash.material.opacity = flashVal * 0.94 * engOp;
            var fs = 0.22 + flashVal * 0.14;
            vp.flash.scale.set(fs, fs, 1);

            // Exhaust lift: 126..378 deg (max 0.014m inward)
            var exhLift = 0.0;
            if (dFire > 126 && dFire < 378) {
              exhLift = 0.014 * Math.pow(Math.sin(((dFire - 126) / 252) * Math.PI), 1.4);
            }
            // Intake lift: 346..590 deg (max 0.015m inward)
            var intLift = 0.0;
            if (dFire > 346 && dFire < 590) {
              intLift = 0.015 * Math.pow(Math.sin(((dFire - 346) / 244) * Math.PI), 1.4);
            }
            vp.intakeValves.forEach(function (iv) { iv.position.y = 0.332 - intLift; });
            vp.exhaustValves.forEach(function (ev) { ev.position.y = 0.332 - exhLift; });
          });
        }

        // 4. Scene 3: Conventional Twin-Shaft DCT Bottleneck (9.95..15.0s, zero overlap with engineGroup!)
        var dctOp = 0.0;
        if (t >= 9.95 && t < 15.0) {
          dctOp = smoothstep(9.95, 10.30, t) * (1.0 - smoothstep(14.60, 14.98, t));
        }
        var dctVis = dctOp > 0.005;
        dctGroup.visible = dctVis;
        if (dctVis) {
          setGroupOpacity(dctGroup, dctOp);
          dctFlywheel.rotation.z = crankPhase;
          dctCoaxialDrum.rotation.z = crankPhase * (1.0 - st.torqueCut * 0.45);
          dctShaft1.rotation.z = crankPhase * (1.0 - st.torqueCut * 0.65);
          dctShaft2.rotation.z = crankPhase * (1.0 - st.torqueCut * 0.65);
          dctLayShaft.rotation.z = -outPhase;
          var alphaDct = -Math.PI * 0.5;
          dctGears.forEach(function (dg) {
            var phDct = alphaDct + Math.PI + (dg.z1 / dg.z2) * alphaDct - 1.32 * ((Math.PI * 2) / dg.z2);
            dg.gTop.rotation.z = crankPhase;
            dg.gBot.rotation.z = -crankPhase * (dg.z1 / dg.z2) + phDct;
          });
          dctTorqueBeamMat.opacity = (1.0 - st.torqueCut) * 0.45 * dctOp;
          dctTorqueBeamMat.color.set(st.torqueCut > 0.2 ? '#ef4444' : '#38bdf8');
          dctLossSpr.material.opacity = st.torqueCut * 0.88 * dctOp;
        }

        // 5. Scene 4: Dead-Weight Exploded Peel (14.98..20.0s, compact peel travel)
        var stripVis = t >= 14.98 && t < 20.0;
        stripGroup.visible = stripVis;
        if (stripVis) {
          var stripIn = smoothstep(14.98, 15.35, t);
          var peel = smoothstep(15.4, 18.6, t);
          stripFlywheel.position.z = -0.36 - peel * 0.38;
          stripDrum.position.z = -0.18 - peel * 0.26;
          stripSynchros.forEach(function (syn, si) {
            syn.position.y = -0.22 - peel * (0.14 + si * 0.045);
          });
          stripGhostMat.opacity = clamp(stripIn * (1.0 - smoothstep(18.2, 19.9, t)) * 0.72, 0.0, 0.72);
        }

        // 6. Scenes 4 & 9-11: Full Assembled LST Core (14.98..20.15s & 39.85..54.65s)
        //    Scenes 5-8 swap cleanly into 4 distinct dismantled mechanical hero models!
        var lstOp = 0.0;
        if (t >= 14.98 && t < 20.25) {
          lstOp = smoothstep(14.98, 15.35, t) * (1.0 - smoothstep(19.75, 20.25, t));
        } else if (t >= 39.75 && t < 54.65) {
          lstOp = smoothstep(39.75, 40.25, t) * (1.0 - smoothstep(53.65, 54.65, t));
        }
        var lstVis = lstOp > 0.005;
        lstGroup.visible = lstVis;

        // Scene 5 (20-25s): Isolated 3-Shaft Triangular Cluster
        var triOp = (t >= 19.75 && t < 25.25) ? smoothstep(19.75, 20.25, t) * (1.0 - smoothstep(24.75, 25.25, t)) : 0.0;
        triClusterGroup.visible = triOp > 0.005;
        if (triClusterGroup.visible) {
          setGroupOpacity(triClusterGroup, triOp);
          triShafts[0].rotation.z = crankPhase;
          triShafts[1].rotation.z = midPhase;
          triShafts[2].rotation.z = outPhase;
        }

        // Scene 6 (25-30s): Separated Stage A x Stage B 3x3 Gear Tree
        var matOp = (t >= 24.75 && t < 30.25) ? smoothstep(24.75, 25.25, t) * (1.0 - smoothstep(29.75, 30.25, t)) : 0.0;
        matrixStageGroup.visible = matOp > 0.005;
        if (matrixStageGroup.visible) {
          setGroupOpacity(matrixStageGroup, matOp);
          var actPair = Math.floor(((t - 25.0) / 5.0) * 3) % 3;
          for (var mg = 0; mg < 3; mg++) {
            matAGears[mg].rotation.z = crankPhase * (1.0 + mg * 0.15);
            matBGears[mg].rotation.z = -crankPhase * (0.85 + (2 - mg) * 0.15);
            matAGears[mg].children[0].material.emissiveIntensity = (mg === actPair) ? 0.75 : 0.08;
            matBGears[mg].children[0].material.emissiveIntensity = (mg === actPair) ? 0.75 : 0.08;
          }
          matBridge.position.y = (1 - actPair) * 0.24;
          matBridgeMat.opacity = 0.78 * matOp;
        }

        // Scene 7 (30-35s): Exploded Giant Wet Multi-Plate Clutch Pack (22.4 BAR clamp stroke)
        var chOp = (t >= 29.75 && t < 35.25) ? smoothstep(29.75, 30.25, t) * (1.0 - smoothstep(34.75, 35.25, t)) : 0.0;
        clutchHeroGroup.visible = chOp > 0.005;
        if (clutchHeroGroup.visible) {
          setGroupOpacity(clutchHeroGroup, chOp);
          chHub.rotation.z = crankPhase;
          var clampCycle = 0.5 + 0.5 * Math.sin((t - 30.0) * 2.4);
          var chSpread = (1.0 - clampCycle) * 0.048 + 0.022;
          chPlates.forEach(function (pw, pi) {
            pw.position.z = -0.18 + pi * chSpread;
            pw.rotation.z = pi % 2 === 0 ? crankPhase : crankPhase * (0.65 + clampCycle * 0.35);
          });
          chPiston.position.z = -0.18 + 8 * chSpread + 0.04;
        }

        // Scene 8 (35-40s): Macro Face-On Constant-Mesh Gear Pair (Exact Opposite Spin!)
        var mhOp = (t >= 34.75 && t < 40.25) ? smoothstep(34.75, 35.25, t) * (1.0 - smoothstep(39.75, 40.25, t)) : 0.0;
        meshHeroGroup.visible = mhOp > 0.005;
        if (meshHeroGroup.visible) {
          setGroupOpacity(meshHeroGroup, mhOp);
          mhLeft.rotation.z = crankPhase;
          mhRight.rotation.z = -crankPhase * (mhZ1 / mhZ2) + Math.PI / mhZ2;
        }

        var diffOp = 0.0;
        if (t >= 39.9 && t < 54.65) {
          diffOp = smoothstep(39.9, 40.4, t) * (1.0 - smoothstep(53.65, 54.65, t));
        }
        diffGroup.visible = diffOp > 0.005;
        if (diffGroup.visible) {
          setGroupOpacity(diffGroup, diffOp);
        }

        if (lstVis) {
          setGroupOpacity(lstGroup, lstOp);

          // Exact Continuous Integrated Shaft Phases (zero angular teleport across gear shifts!)
          var stgAIdx = st.gearInfo.stageA || 1;
          var stgBIdx = st.gearInfo.stageB || 2;
          var thetaIn = crankPhase;
          var thetaMid = midPhase;
          var thetaOut = outPhase;

          sInCore.rotation.z = thetaIn;
          sMidCore.rotation.z = thetaMid;
          sOutCore.rotation.z = thetaOut;
          diffGroup.rotation.x = -thetaOut * 0.45;

          // Exploded 3-Shaft Radial Breathing in Scene 5 (20-25s)
          var exp5 = t >= 20.5 && t < 24.5 ? smoothstep(20.5, 21.5, t) * (1 - smoothstep(23.5, 24.5, t)) : 0;
          sInGroup.position.set(P_IN.x, P_IN.y + exp5 * 0.08, 0);
          sMidGroup.position.set(P_MID.x - exp5 * 0.08, P_MID.y - exp5 * 0.04, 0);
          sOutGroup.position.set(P_OUT.x + exp5 * 0.08, P_OUT.y - exp5 * 0.04, 0);

          // Stage A Constant-Mesh Gears (Rigid-Shaft Law: S_MID gears locked to thetaMid (-), S_IN gears mesh at +)
          stageAGears.forEach(function (ag) {
            var z1 = ag.spec.zIn;
            var z2 = ag.spec.zMid;
            var phaseOffsetA = alphaA + Math.PI + (z1 / z2) * alphaA - 1.32 * ((Math.PI * 2) / z2);
            var isActA = ag.spec.id === stgAIdx;
            ag.gMid.rotation.z = thetaMid;
            ag.gIn.rotation.z = -thetaMid * (z2 / z1) - phaseOffsetA * (z2 / z1);

            ag.gInMat.emissiveIntensity = isActA ? 0.55 : 0.05;
            ag.gMidMat.emissiveIntensity = isActA ? 0.45 : 0.04;
            ag.gInMat.color.set(isActA ? '#38bdf8' : '#475569');
            ag.gMidMat.color.set(isActA ? '#f59e0b' : '#64748b');
          });

          // Stage B Constant-Mesh Gears (Rigid-Shaft Law: S_MID gears locked to thetaMid (-), S_OUT gears mesh at +)
          stageBGears.forEach(function (bg) {
            var z1 = bg.spec.zMid;
            var z2 = bg.spec.zOut;
            var phaseOffsetB = alphaB + Math.PI + (z1 / z2) * alphaB - 1.32 * ((Math.PI * 2) / z2);
            var isActB = bg.spec.id === stgBIdx;
            bg.gMid.rotation.z = thetaMid;
            bg.gOut.rotation.z = -thetaMid * (z1 / z2) + phaseOffsetB;

            // Dim skipped 6th/5th gear range cues cleanly when in Scene 11
            var dimSkipped = st.skippedMask && bg.spec.id === 2 && !isActB;
            bg.gMidMat.emissiveIntensity = isActB ? 0.55 : (dimSkipped ? 0.02 : 0.06);
            bg.gOutMat.emissiveIntensity = isActB ? 0.55 : (dimSkipped ? 0.02 : 0.06);
            bg.gMidMat.color.set(isActB ? '#f59e0b' : '#64748b');
            bg.gOutMat.color.set(isActB ? '#10b981' : '#64748b');
          });

          // 3-Gear Reverse Idler Train with exact tooth-to-valley mesh
          var phaseRev1 = alphaRev1 + Math.PI + (zRevMid / zRevIdler) * alphaRev1 - 1.32 * ((Math.PI * 2) / zRevIdler);
          var thetaRevIdler = -thetaMid * (zRevMid / zRevIdler) + phaseRev1;
          var phaseRev2 = alphaRev2 + Math.PI + (zRevIdler / zRevOut) * alphaRev2 - 1.32 * ((Math.PI * 2) / zRevOut);
          revDrive.rotation.z = thetaMid;
          revIdler.rotation.z = thetaRevIdler;
          revDriven.rotation.z = -thetaRevIdler * (zRevIdler / zRevOut) + phaseRev2;

          // 7 Wet Multi-Plate Clutch Packs & Hydraulic Solenoids
          clutchPacks.forEach(function (cp, ci) {
            var pBar = st.clutches[ci] || 0;
            var lockFrac = clamp(pBar / 22.4, 0, 1);
            cp.glow.material.opacity = lockFrac * 0.48 * lstOp;
            cp.cMat.emissiveIntensity = 0.08 + lockFrac * 0.65;
            solGlowMats[ci].emissiveIntensity = lockFrac * 1.1;
            var plateSpread = (1.0 - lockFrac) * 0.0025;
            cp.plates.forEach(function (pl, pi) {
              pl.position.z = -0.018 + pi * (0.0072 + plateSpread);
            });
          });

          // Sleek Torque Stream Highlights & UPOD 20ms Crossover Arc
          sInBeamMat.opacity = 0.26 * lstOp;
          sMidBeamMat.opacity = 0.26 * lstOp;
          sOutBeamMat.opacity = 0.28 * lstOp;
          jumpArcMat.opacity = st.jumpArc * 0.95 * lstOp;
        }

        // 7. Thermal / Airflow / Oil-Mist Particles
        var pShow = engineVis || lstVis || showPlume;
        particleCloud.visible = pShow;
        if (pShow) {
          var pAlpha = showPlume ? plumeOp : (engineVis ? engOp : lstOp);
          pMat.opacity = 0.78 * pAlpha;
          for (var i = 0; i < P_COUNT; i++) {
            var u = ((i / P_COUNT) + t * 0.85) % 1.0;
            var px = 0, py = 0, pz = 0;
            var cr = 0.22, cg = 0.74, cb = 0.97; // cyan default

            if (showPlume) {
              // Compact Rear E85 exhaust wake particles
              var spread = u * 0.14;
              px = Math.sin(i * 19.3) * spread;
              py = 0.34 + Math.cos(i * 11.7) * spread;
              pz = 2.40 + u * 1.1;
              cr = 1.0; cg = lerp(0.85, 0.35, u); cb = lerp(0.95, 0.05, u);
            } else if (engineVis) {
              // Cool intake cyan -> hot cherry exhaust amber-red
              var side = i % 2 === 0 ? -1 : 1;
              if (i < P_COUNT / 2) {
                // Intake air rushing into plenum & ports
                px = side * lerp(0.28, 0.04, u);
                py = 0.60 + lerp(0.54, 0.36, u);
                pz = 0.72 + ((i * 0.17) % 0.6) - 0.3;
                cr = 0.22; cg = 0.74; cb = 0.97;
              } else {
                // 20 bar Response air / exhaust stream through turbos
                px = side * (0.30 + Math.sin(u * 6.0) * 0.05);
                py = 0.60 + lerp(0.18, 0.02, u);
                pz = 0.72 + lerp(0.32, 0.74, u);
                cr = 1.0; cg = 0.38; cb = 0.08;
              }
            } else {
              // Shimmering amber oil-spray droplets around active LST clutches
              var ang = u * Math.PI * 2 + i * 0.7;
              var rad = 0.12 + (i % 5) * 0.045;
              px = Math.cos(ang) * rad;
              py = 0.56 + Math.sin(ang) * rad;
              pz = 1.38 + ((i % 7) - 3) * 0.14;
              cr = 0.96; cg = 0.62; cb = 0.04;
            }
            pPositions[i * 3] = px;
            pPositions[i * 3 + 1] = py;
            pPositions[i * 3 + 2] = pz;
            pColors[i * 3] = cr;
            pColors[i * 3 + 1] = cg;
            pColors[i * 3 + 2] = cb;
          }
          pGeo.attributes.position.needsUpdate = true;
          pGeo.attributes.color.needsUpdate = true;
        }

        renderer.render(scene, camera);
      };

      renderFnRef.current = renderAt;
      renderAt(stateRef.current.sec);

      var rafId = 0;
      var tickLoop = function () {
        renderAt(stateRef.current.sec);
        rafId = requestAnimationFrame(tickLoop);
      };
      rafId = requestAnimationFrame(tickLoop);

      return function () {
        cancelAnimationFrame(rafId);
        if (resizeObserver) resizeObserver.disconnect();
        renderer.dispose();
      };
    }, []);

    // Immediate deterministic render whenever React flushes a new timeSec!
    if (renderFnRef.current) {
      renderFnRef.current(sec);
    }

    return React.createElement('div', {
      ref: mountRef,
      className: 'canvas-layer',
    });
  };

  // ==========================================================================
  // COMPLETE STAGE + EDITORIAL & TELEMETRY HUD (React 18)
  // ==========================================================================

  window.Stage3DApp = function Stage3DApp(props) {
    var sec = props && typeof props.timeSec === 'number' ? props.timeSec : 0;
    var st = computeJeskoState(sec);
    var s = st.scene;
    var e = React.createElement;

    var beatPhase = (sec * (BPM / 60.0)) % 1.0;
    var beatPulse = Math.exp(-5.0 * beatPhase);
    var glowAlpha = (0.14 + 0.16 * beatPulse).toFixed(3);

    // Animated Neon Cyberpunk + Pixel-Art Micro-Accent HUD (sleek & uncluttered)
    var gearSpinDeg = (sec * 210) % 360;
    var pixelGearSvg = e('svg', {
      width: 22, height: 22, viewBox: '0 0 8 8',
      style: { shapeRendering: 'crispEdges', transform: 'rotate(' + gearSpinDeg.toFixed(1) + 'deg)', marginRight: 8, verticalAlign: 'middle' }
    },
      e('rect', { x: 3, y: 0, width: 2, height: 8, fill: '#00f5ff' }),
      e('rect', { x: 0, y: 3, width: 8, height: 2, fill: '#00f5ff' }),
      e('rect', { x: 1, y: 1, width: 6, height: 6, fill: '#ff22cc' }),
      e('rect', { x: 3, y: 3, width: 2, height: 2, fill: '#050814' })
    );

    var eqBars = [];
    for (var eq = 0; eq < 5; eq++) {
      var hPx = 5 + Math.round(12 * (0.5 + 0.5 * Math.sin(sec * 14.0 + eq * 1.3)));
      eqBars.push(e('div', {
        key: eq,
        className: 'px-eq-bar',
        style: { height: hPx + 'px', background: eq % 2 === 0 ? '#00f5ff' : '#ff22cc', boxShadow: '0 0 6px ' + (eq % 2 === 0 ? '#00f5ff' : '#ff22cc') }
      }));
    }

    var topContent = e('div', {
      className: 'hud-card' + (s.mode === 'hero' ? ' hero' : ''),
      style: { boxShadow: '0 20px 48px rgba(0,0,0,0.65), 0 0 ' + (18 + 18 * beatPulse).toFixed(0) + 'px rgba(0,245,255,0.28)' }
    },
      e('div', { className: 'cyber-scan' }),
      e('div', { className: 'px-corner tl' }),
      e('div', { className: 'px-corner tr' }),
      e('div', { className: 'px-corner bl' }),
      e('div', { className: 'px-corner br' }),
      e('div', { className: 'hud-header' },
        e('span', { className: 'scene-tag' + (s.mode === 'hero' ? ' hero' : '') }, pixelGearSvg, s.tag),
        e('span', { className: 'status-badge ' + s.badgeTone }, s.badge)
      ),
      e('div', { className: s.mode === 'hero' ? 'hero-title' : 'tech-title' }, s.title),
      e('div', { className: 'hud-sub', style: { marginBottom: 0 } }, s.sub)
    );

    // Animated Neon Cyberpunk Bottom Telemetry HUD (RPM + SHIFT + GEAR + 1 pixel-stepped tach bar)
    var rpmPct = clamp((st.rpm / 8500) * 100, 0, 100);
    var shiftCls = 'shift-badge';
    if (st.shiftMs > 100) shiftCls += ' manual';
    else if (st.jumpArc > 0.1) shiftCls += ' jump';

    // Animated Neon Cyberpunk + Pixel-Art Outro Poll Overlay (t = 56.2s .. 60.0s, sits cleanly in sky above car!)
    var outroNode = null;
    if (sec >= 56.2) {
      var oIn = smoothstep(56.2, 56.75, sec);
      var oY = (1.0 - oIn) * 32;
      var oScale = 0.92 + 0.08 * oIn;
      var pulseIdx = Math.floor((sec - 56.2) * 2.2) % 3;
      var pixelArrow = e('svg', {
        width: 24, height: 24, viewBox: '0 0 8 8',
        style: { shapeRendering: 'crispEdges', transform: 'translateY(' + (Math.sin(sec * 10.0) * 3).toFixed(1) + 'px)', marginLeft: 10, verticalAlign: 'middle' }
      },
        e('rect', { x: 3, y: 0, width: 2, height: 5, fill: '#00f5ff' }),
        e('rect', { x: 1, y: 4, width: 6, height: 1, fill: '#ff22cc' }),
        e('rect', { x: 2, y: 5, width: 4, height: 1, fill: '#ff22cc' }),
        e('rect', { x: 3, y: 6, width: 2, height: 2, fill: '#fde047' })
      );

      var choices = [
        { num: '01', name: 'KOENIGSEGG FREEVALVE', sub: 'Camless Pneumatic Valves', col: '#00f5ff', delay: 56.40 },
        { num: '02', name: 'BUGATTI W16 QUAD-TURBO', sub: '16 Cylinders • 4 Turbos', col: '#ff22cc', delay: 56.65 },
        { num: '03', name: 'HONDA DOHC VTEC', sub: 'High-RPM Cam-Lobe Snap', col: '#fde047', delay: 56.90 },
      ];

      var choiceRows = choices.map(function (ch, idx) {
        var cIn = smoothstep(ch.delay, ch.delay + 0.35, sec);
        var active = idx === pulseIdx;
        return e('div', {
          key: ch.num,
          style: {
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            padding: '13px 18px', borderRadius: 10,
            background: active ? 'rgba(0, 245, 255, 0.14)' : 'rgba(255, 255, 255, 0.04)',
            border: '1.5px solid ' + (active ? ch.col : 'rgba(255,255,255,0.14)'),
            boxShadow: active ? ('0 0 18px ' + ch.col + '44') : 'none',
            opacity: cIn,
            transform: 'translateX(' + ((1.0 - cIn) * -28).toFixed(1) + 'px)',
          }
        },
          e('div', { style: { display: 'flex', alignItems: 'center', gap: 14 } },
            e('span', { style: { fontSize: 18, fontWeight: 900, color: ch.col, letterSpacing: '0.08em' } }, ch.num),
            e('span', { style: { fontSize: 22, fontWeight: 900, color: '#ffffff', letterSpacing: '0.02em' } }, ch.name)
          ),
          e('span', { style: { fontSize: 16, fontWeight: 700, color: '#cbd5e1' } }, ch.sub)
        );
      });

      outroNode = e('div', {
        style: {
          position: 'absolute', top: 310, left: 60, right: 60, zIndex: 12, pointerEvents: 'none',
          opacity: oIn,
          transform: 'translateY(' + oY.toFixed(1) + 'px) scale(' + oScale.toFixed(3) + ')',
        }
      },
        e('div', {
          className: 'hud-card',
          style: {
            padding: '22px 26px',
            borderColor: 'rgba(255, 34, 204, 0.65)',
            boxShadow: '0 22px 54px rgba(0,0,0,0.78), 0 0 30px rgba(0,245,255,0.28)',
          }
        },
          e('div', { className: 'cyber-scan' }),
          e('div', { className: 'px-corner tl' }),
          e('div', { className: 'px-corner tr' }),
          e('div', { className: 'px-corner bl' }),
          e('div', { className: 'px-corner br' }),
          e('div', { style: { fontSize: 17, fontWeight: 800, letterSpacing: '0.18em', color: '#00f5ff', marginBottom: 6 } }, 'NEXT 3D EXPLAINER // VOTE NOW'),
          e('div', { style: { fontSize: 34, fontWeight: 900, color: '#ffffff', marginBottom: 16, textShadow: '0 0 16px rgba(255,34,204,0.45)' } }, 'WHAT SHOULD I BUILD NEXT?'),
          e('div', { style: { display: 'flex', flexDirection: 'column', gap: 10, marginBottom: 14 } }, choiceRows),
          e('div', { style: { fontSize: 18, fontWeight: 900, letterSpacing: '0.14em', color: '#fde047', textAlign: 'center' } },
            'COMMENT 01, 02 OR 03 BELOW', pixelArrow
          )
        )
      );
    }

    return e('div', { style: { position: 'relative', width: 1080, height: 1920 } },
      e(Jesko3DCanvas, { timeSec: sec }),
      e('div', { className: 'hud-top' }, topContent),
      outroNode,
      e('div', { className: 'hud-bottom' },
        e('div', {
          className: 'telemetry-card',
          style: { boxShadow: '0 20px 52px rgba(0,0,0,0.65), 0 0 ' + (22 + 24 * beatPulse).toFixed(0) + 'px rgba(255,34,204,' + glowAlpha + ')' },
        },
          e('div', { className: 'cyber-scan' }),
          e('div', { className: 'px-corner tl' }),
          e('div', { className: 'px-corner tr' }),
          e('div', { className: 'px-corner bl' }),
          e('div', { className: 'px-corner br' }),
          e('div', { className: 'telemetry-top', style: { marginBottom: 14 } },
            e('div', null,
              e('div', { className: 'rpm-label' }, '5.0L TWIN-TURBO V8 // ' + st.boost.toFixed(1) + ' BAR', e('span', { className: 'px-eq' }, eqBars)),
              e('div', null,
                e('span', { className: 'rpm-value', style: { textShadow: '0 0 18px rgba(0,245,255,0.45)' } }, st.rpm.toLocaleString()),
                e('span', { className: 'rpm-unit' }, 'RPM')
              )
            ),
            e('div', { className: 'right-metrics' },
              e('div', { className: shiftCls },
                e('div', { className: 'sb-lbl' }, st.shiftMs > 100 ? 'DCT CUT' : 'LST SHIFT'),
                e('div', { className: 'sb-val' }, st.shiftMs + ' ms')
              ),
              e('div', { className: 'gear-box', style: { borderColor: '#00f5ff', boxShadow: '0 0 18px rgba(0,245,255,0.32)' } },
                e('div', { className: 'gb-lbl', style: { color: '#00f5ff' } }, 'GEAR'),
                e('div', { className: 'gb-val' }, st.gear)
              )
            )
          ),
          e('div', { className: 'tach-bar-bg' },
            e('div', { className: 'tach-bar-fill', style: { width: rpmPct.toFixed(1) + '%' } })
          )
        )
      )
    );
  };

  window.JeskoLSTApp = window.Stage3DApp;
  window.JeskoPhysics = { computeJeskoState: computeJeskoState };
})();
