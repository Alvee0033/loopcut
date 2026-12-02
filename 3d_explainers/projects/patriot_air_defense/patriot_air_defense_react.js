/**
 * MIM-104 Patriot Air Defense System & PAC-3 MSE Interceptor
 * Realistic Desert Test-Range PBR 3D Engineering Explainer (60.0s • 13 Scenes • 1080x1920)
 * Three.js r158 + React 18 UMD
 */
(function () {
  'use strict';

  window.TOTAL_DURATION = 60.0;
  var e = React.createElement;

  // ============================================================================
  // 1. MATH, EASING & SCORE TIMELINE (128 BPM • 32 BARS • 60.000s)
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
  var BEAT_SEC = 60 / BPM; // 0.46875s

  var SCENES = [
    {
      id: 1, start: 0.000, end: 3.750, key: 'intro_wide', assembly: 'battery', motionBlur: true,
      slowMo: false, split: false, splitLabel: '',
      headline: ['PATRIOT', 'AIR', 'DEFENSE'], accentIdx: 0,
      sub: 'MIM-104 BATTERY • RADAR • ECS • M903 LAUNCHER',
      meterLabel: 'SEARCH', meterUnit: 'DEG', meterMax: 120
    },
    {
      id: 2, start: 3.750, end: 7.500, key: 'radar_sweep', assembly: 'radar', motionBlur: true,
      slowMo: false, split: false, splitLabel: '',
      headline: ['AN/MPQ-65', 'C-BAND', 'RADAR'], accentIdx: 1,
      sub: '120° ELECTRONIC AZIMUTH SCAN • 5.25–5.85 GHZ',
      meterLabel: 'BEAM', meterUnit: 'DEG', meterMax: 120
    },
    {
      id: 3, start: 7.500, end: 13.125, key: 'radar_cutaway', assembly: 'radar', motionBlur: false,
      slowMo: true, split: true, splitLabel: 'MACRO VIEW: DUAL TWT & 5,000+ PHASE SHIFTERS',
      headline: ['PHASED', 'ARRAY', 'CUTAWAY'], accentIdx: 2,
      sub: '5,000+ T/R ELEMENTS • DUAL TRAVELING WAVE TUBES',
      meterLabel: 'PWR', meterUnit: 'KW', meterMax: 250
    },
    {
      id: 4, start: 13.125, end: 16.875, key: 'threat_acquire', assembly: 'battery', motionBlur: true,
      slowMo: false, split: false, splitLabel: '',
      headline: ['THREAT', 'LOCKED', '100+ KM'], accentIdx: 1,
      sub: '100 SIMULTANEOUS TRACKS • BALLISTIC TRAJECTORY',
      meterLabel: 'RANGE', meterUnit: 'KM', meterMax: 180
    },
    {
      id: 5, start: 16.875, end: 22.500, key: 'ecs_cutaway', assembly: 'ecs', motionBlur: false,
      slowMo: true, split: true, splitLabel: 'CUTAWAY: TCO / TCA CONSOLES & WCC RACK',
      headline: ['ENGAGEMENT', 'CONTROL', 'STATION'], accentIdx: 1,
      sub: 'AN/MSQ-104 • WEAPON CONTROL COMPUTER INTERCEPT',
      meterLabel: 'SOLVE', meterUnit: '%', meterMax: 100
    },
    {
      id: 6, start: 22.500, end: 26.250, key: 'datalink_uplink', assembly: 'battery', motionBlur: false,
      slowMo: false, split: false, splitLabel: '',
      headline: ['VHF', 'DATA', 'UPLINK'], accentIdx: 0,
      sub: '42-FT AMG MAST • ENCRYPTED LAUNCH AUTHORIZATION',
      meterLabel: 'LINK', meterUnit: 'KBPS', meterMax: 500
    },
    {
      id: 7, start: 26.250, end: 31.875, key: 'launcher_elevate', assembly: 'launcher', motionBlur: false,
      slowMo: false, split: false, splitLabel: '',
      headline: ['M903', '38°', 'ELEVATION'], accentIdx: 1,
      sub: '12 PAC-3 MSE CANISTERS • AZIMUTH SLEW & JACKS',
      meterLabel: 'ELEV', meterUnit: 'DEG', meterMax: 45
    },
    {
      id: 8, start: 31.875, end: 35.625, key: 'canister_launch', assembly: 'launcher', motionBlur: true,
      slowMo: false, split: false, splitLabel: '',
      headline: ['CANISTER', 'HOT', 'LAUNCH'], accentIdx: 1,
      sub: 'FRANGIBLE COVER BLOW-OUT • PULSE-1 IGNITION',
      meterLabel: 'MACH', meterUnit: 'M', meterMax: 5.5
    },
    {
      id: 9, start: 35.625, end: 41.250, key: 'missile_cutaway', assembly: 'missile', motionBlur: false,
      slowMo: true, split: true, splitLabel: 'MACRO VIEW: KA-BAND SEEKER & 180 ACM THRUSTERS',
      headline: ['PAC-3', 'MSE', 'INTERNALS'], accentIdx: 1,
      sub: '5.2M AIRFRAME • DUAL-PULSE MOTOR • KA-BAND SEEKER',
      meterLabel: 'SEEK', meterUnit: 'GHZ', meterMax: 40
    },
    {
      id: 10, start: 41.250, end: 46.875, key: 'pulse2_ascent', assembly: 'intercept', motionBlur: true,
      slowMo: false, split: false, splitLabel: '',
      headline: ['PULSE-2', 'MACH 5+', 'ASCENT'], accentIdx: 1,
      sub: '36 KM CEILING • 1,700+ M/S KINETIC SUSTAIN',
      meterLabel: 'MACH', meterUnit: 'M', meterMax: 5.5
    },
    {
      id: 11, start: 46.875, end: 52.500, key: 'acm_hit_to_kill', assembly: 'intercept', motionBlur: true,
      slowMo: true, split: true, splitLabel: 'MICRO VIEW: 180 LATERAL ACM PULSE THRUSTERS',
      headline: ['HIT-TO-KILL', 'ACM', 'SNAP'], accentIdx: 0,
      sub: '180 SOLID ATTITUDE THRUSTERS • DIRECT BODY IMPACT',
      meterLabel: 'KE', meterUnit: 'MJ', meterMax: 460
    },
    {
      id: 12, start: 52.500, end: 56.250, key: 'intercept_clear', assembly: 'intercept', motionBlur: false,
      slowMo: false, split: false, splitLabel: '',
      headline: ['TARGET', 'OBLITERATED', 'CLEAR'], accentIdx: 1,
      sub: 'PURE KINETIC INTERCEPT • ZERO FRAGMENTATION WARHEAD',
      meterLabel: 'ALT', meterUnit: 'KM', meterMax: 40
    },
    {
      id: 13, start: 56.250, end: 60.000, key: 'end_card', assembly: 'battery', motionBlur: false,
      slowMo: false, split: false, splitLabel: '', isEnding: true,
      headline: ['AIRSPACE', 'SECURED', 'LOCKED'], accentIdx: 2,
      sub: 'MIM-104 PATRIOT • PAC-3 MSE SYSTEM VERIFIED',
      meterLabel: 'STATUS', meterUnit: '%', meterMax: 100
    }
  ];

  function getBeatSyncState(t) {
    var beatIdx = Math.floor(t / BEAT_SEC);
    var beatPhase = (t % BEAT_SEC) / BEAT_SEC;
    var beatPulse = Math.exp(-6.5 * beatPhase);
    var motionBlurPx = 0;
    for (var i = 0; i < SCENES.length; i++) {
      var ev = SCENES[i];
      if (ev.motionBlur) {
        var dt = Math.abs(t - ev.start);
        if (dt <= 0.032) {
          var blurAmt = 2.6 * (1.0 - dt / 0.032);
          if (blurAmt > motionBlurPx) motionBlurPx = blurAmt;
        }
      }
    }
    return { beatIdx: beatIdx, beatPhase: beatPhase, beatPulse: beatPulse, motionBlurPx: motionBlurPx };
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
    // Hard-cut whenever switching between distinct hero assemblies to avoid mid-pan empty floor
    var sameAsm = idx > 0 && prev.assembly === sc.assembly;
    var blend = sameAsm ? cubicInOut(clamp((t - sc.start) / BEAT_SEC, 0, 1)) : 1.0;
    return { idx: idx, scene: sc, prev: prev, localT: localT, blend: blend, sameAsm: sameAsm };
  }

  // ============================================================================
  // 2. CONTINUOUS KINEMATICS & LIVE PHYSICS TELEMETRY
  // ============================================================================
  function getKinematics(t) {
    t = clamp(t, 0, 60);

    var radarSweepDeg = Math.sin(t * 2.4) * 58.0;
    var radarBeamAngle = (radarSweepDeg * Math.PI) / 180;

    // Pre-open cutaway slightly before 7.50s so macro targets are exposed at scene start
    var radarCutaway = 0;
    if (t >= 7.150 && t < 13.125) {
      radarCutaway = smoothstep(7.15, 7.60, t) * (1.0 - smoothstep(12.60, 13.10, t));
    }

    var ecsCutaway = 0;
    if (t >= 16.875 && t < 22.500) {
      ecsCutaway = smoothstep(16.875, 17.30, t) * (1.0 - smoothstep(21.95, 22.45, t));
    }

    var launcherAzimuthDeg = -18.0;
    var launcherElevDeg = 12.0;
    if (t >= 26.250 && t < 31.875) {
      var uElev = smoothstep(26.40, 30.20, t);
      launcherAzimuthDeg = lerp(-18.0, 22.0, uElev);
      launcherElevDeg = lerp(12.0, 38.0, uElev);
    } else if (t >= 31.875) {
      launcherAzimuthDeg = 22.0;
      launcherElevDeg = 38.0;
    }

    var launchProg = 0;
    if (t >= 31.875 && t < 35.625) {
      launchProg = smoothstep(32.00, 35.45, t);
    } else if (t >= 35.625) {
      launchProg = 1.0;
    }

    var missileCutaway = 0;
    if (t >= 35.625 && t < 41.250) {
      missileCutaway = smoothstep(35.625, 36.08, t) * (1.0 - smoothstep(40.70, 41.20, t));
    }

    var ascentProg = 0;
    if (t >= 41.250 && t < 46.875) {
      ascentProg = smoothstep(41.25, 46.875, t);
    } else if (t >= 46.875) {
      ascentProg = 1.0;
    }

    var terminalProg = 0;
    if (t >= 46.875 && t < 52.500) {
      terminalProg = smoothstep(46.875, 52.10, t);
    } else if (t >= 52.500) {
      terminalProg = 1.0;
    }

    var impactProg = 0;
    if (t >= 52.500 && t < 56.250) {
      impactProg = smoothstep(52.50, 55.90, t);
    } else if (t >= 56.250) {
      impactProg = 1.0;
    }

    var threatRangeKm = 165.0;
    if (t >= 13.125 && t < 31.875) {
      threatRangeKm = lerp(165.0, 92.0, smoothstep(13.125, 31.875, t));
    } else if (t >= 31.875 && t < 52.500) {
      threatRangeKm = lerp(92.0, 0.0, smoothstep(31.875, 52.10, t));
    } else if (t >= 52.500) {
      threatRangeKm = 0.0;
    }

    var mach = 0.0;
    if (t >= 32.05 && t < 35.625) {
      mach = lerp(0.0, 3.1, smoothstep(32.05, 35.50, t));
    } else if (t >= 35.625 && t < 41.250) {
      mach = 3.1;
    } else if (t >= 41.250 && t < 46.875) {
      mach = lerp(3.1, 5.2, smoothstep(41.40, 46.20, t));
    } else if (t >= 46.875 && t < 52.500) {
      mach = 5.2;
    }

    var altKm = 0.0;
    if (t >= 32.05 && t < 35.625) {
      altKm = lerp(0.0, 4.8, smoothstep(32.05, 35.50, t));
    } else if (t >= 35.625 && t < 41.250) {
      altKm = 12.4;
    } else if (t >= 41.250 && t < 46.875) {
      altKm = lerp(12.4, 34.8, smoothstep(41.25, 46.80, t));
    } else if (t >= 46.875 && t < 52.500) {
      altKm = lerp(34.8, 36.0, smoothstep(46.875, 52.0, t));
    } else if (t >= 52.500) {
      altKm = 36.0;
    }

    var trackCount = t < 13.125 ? Math.round(lerp(12, 48, smoothstep(0, 13.125, t))) :
      t < 52.500 ? 100 : 0;

    var kineticMj = Math.round(0.5 * 314 * Math.pow(mach * 340, 2) / 1e6);

    return {
      radarSweepDeg: radarSweepDeg,
      radarBeamAngle: radarBeamAngle,
      radarCutaway: radarCutaway,
      ecsCutaway: ecsCutaway,
      launcherAzimuthDeg: launcherAzimuthDeg,
      launcherElevDeg: launcherElevDeg,
      launchProg: launchProg,
      missileCutaway: missileCutaway,
      ascentProg: ascentProg,
      terminalProg: terminalProg,
      impactProg: impactProg,
      threatRangeKm: threatRangeKm,
      mach: mach,
      altKm: altKm,
      trackCount: trackCount,
      kineticMj: kineticMj,
      seekerFreqGhz: (t >= 35.625 && t < 52.500) ? 35.0 : 5.55
    };
  }

  // ============================================================================
  // 3. PROCEDURAL DESERT PBR TEXTURES, ATMOSPHERIC SKY DOME & PBR MATERIALS
  // ============================================================================
  function hash2D(x, y) {
    var n = Math.sin(x * 127.1 + y * 311.7) * 43758.5453123;
    return n - Math.floor(n);
  }

  function valueNoise(x, y) {
    var ix = Math.floor(x);
    var iy = Math.floor(y);
    var fx = x - ix;
    var fy = y - iy;
    fx = fx * fx * (3 - 2 * fx);
    fy = fy * fy * (3 - 2 * fy);
    var a = hash2D(ix, iy);
    var b = hash2D(ix + 1, iy);
    var c = hash2D(ix, iy + 1);
    var d = hash2D(ix + 1, iy + 1);
    return lerp(lerp(a, b, fx), lerp(c, d, fx), fy);
  }

  function fbm(x, y, octaves) {
    var val = 0;
    var amp = 0.5;
    var freq = 1.0;
    for (var i = 0; i < octaves; i++) {
      val += amp * valueNoise(x * freq, y * freq);
      freq *= 2.02;
      amp *= 0.5;
    }
    return val;
  }

  function createDesertTextures() {
    var size = 512;
    var colCanvas = document.createElement('canvas');
    colCanvas.width = size;
    colCanvas.height = size;
    var cCtx = colCanvas.getContext('2d');
    var cImg = cCtx.createImageData(size, size);

    var bumpCanvas = document.createElement('canvas');
    bumpCanvas.width = size;
    bumpCanvas.height = size;
    var bCtx = bumpCanvas.getContext('2d');
    var bImg = bCtx.createImageData(size, size);

    for (var y = 0; y < size; y++) {
      for (var x = 0; x < size; x++) {
        var nx = (x / size) * 8.0;
        var ny = (y / size) * 8.0;
        var n = fbm(nx, ny, 4);
        var ripple = Math.sin(nx * 14.0 + n * 4.5) * 0.5 + 0.5;
        var grit = hash2D(x * 1.3, y * 1.7);
        var h = clamp(n * 0.65 + ripple * 0.20 + grit * 0.15, 0, 1);

        // Compacted desert sand & gravel wash palette (#B89268 .. #D2B086)
        var r = Math.round(lerp(168, 214, h));
        var g = Math.round(lerp(132, 174, h));
        var b = Math.round(lerp(94, 130, h));

        var idx = (y * size + x) * 4;
        cImg.data[idx] = r;
        cImg.data[idx + 1] = g;
        cImg.data[idx + 2] = b;
        cImg.data[idx + 3] = 255;

        var bv = Math.round(h * 255);
        bImg.data[idx] = bv;
        bImg.data[idx + 1] = bv;
        bImg.data[idx + 2] = bv;
        bImg.data[idx + 3] = 255;
      }
    }
    cCtx.putImageData(cImg, 0, 0);
    bCtx.putImageData(bImg, 0, 0);

    // Subtle tire tracks & test-range pad markings
    cCtx.strokeStyle = 'rgba(120, 90, 58, 0.22)';
    cCtx.lineWidth = 6;
    cCtx.beginPath();
    cCtx.moveTo(0, 160);
    cCtx.bezierCurveTo(180, 175, 340, 145, 512, 165);
    cCtx.stroke();
    cCtx.beginPath();
    cCtx.moveTo(0, 192);
    cCtx.bezierCurveTo(180, 207, 340, 177, 512, 197);
    cCtx.stroke();

    var map = new THREE.CanvasTexture(colCanvas);
    map.wrapS = THREE.RepeatWrapping;
    map.wrapT = THREE.RepeatWrapping;
    map.repeat.set(22, 22);
    map.colorSpace = THREE.SRGBColorSpace;
    map.anisotropy = 4;

    var bump = new THREE.CanvasTexture(bumpCanvas);
    bump.wrapS = THREE.RepeatWrapping;
    bump.wrapT = THREE.RepeatWrapping;
    bump.repeat.set(22, 22);

    return { map: map, bump: bump };
  }

  function createPpiScopeTexture() {
    var canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    var ctx = canvas.getContext('2d');
    ctx.fillStyle = '#061A14';
    ctx.fillRect(0, 0, 256, 256);

    ctx.strokeStyle = 'rgba(16, 185, 129, 0.55)';
    ctx.lineWidth = 2;
    [36, 72, 108].forEach(function (r) {
      ctx.beginPath();
      ctx.arc(128, 128, r, 0, Math.PI * 2);
      ctx.stroke();
    });
    ctx.beginPath();
    ctx.moveTo(128, 16); ctx.lineTo(128, 240);
    ctx.moveTo(16, 128); ctx.lineTo(240, 128);
    ctx.stroke();

    // Threat blips
    ctx.fillStyle = '#EF4444';
    ctx.beginPath(); ctx.arc(178, 72, 6, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#F5B727';
    ctx.beginPath(); ctx.arc(154, 96, 4, 0, Math.PI * 2); ctx.fill();
    ctx.fillStyle = '#38BDF8';
    ctx.beginPath(); ctx.arc(92, 148, 4, 0, Math.PI * 2); ctx.fill();

    var tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function createSunHaloTexture() {
    var canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    var ctx = canvas.getContext('2d');
    var grad = ctx.createRadialGradient(128, 128, 4, 128, 128, 128);
    grad.addColorStop(0.0, 'rgba(255, 246, 214, 1.0)');
    grad.addColorStop(0.18, 'rgba(255, 213, 154, 0.65)');
    grad.addColorStop(0.55, 'rgba(230, 155, 92, 0.18)');
    grad.addColorStop(1.0, 'rgba(230, 155, 92, 0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 256, 256);
    var tex = new THREE.CanvasTexture(canvas);
    tex.colorSpace = THREE.SRGBColorSpace;
    return tex;
  }

  function makePBRMat(hex, opts) {
    opts = opts || {};
    return new THREE.MeshStandardMaterial({
      color: hex,
      roughness: opts.roughness !== undefined ? opts.roughness : 0.62,
      metalness: opts.metalness !== undefined ? opts.metalness : 0.18,
      emissive: opts.emissive || 0x000000,
      emissiveIntensity: opts.emissiveIntensity || 0,
      transparent: !!opts.transparent,
      opacity: opts.opacity !== undefined ? opts.opacity : 1.0,
      side: opts.doubleSide ? THREE.DoubleSide : THREE.FrontSide,
      depthWrite: opts.depthWrite !== undefined ? opts.depthWrite : !opts.transparent
    });
  }

  function makeMesh(geo, mat, castShadow, receiveShadow) {
    var m = new THREE.Mesh(geo, mat);
    m.castShadow = castShadow !== false;
    m.receiveShadow = receiveShadow !== false;
    return m;
  }

  function makeBeveledBox(w, h, d, bevel, mat) {
    var hw = w / 2 - bevel;
    var hh = h / 2 - bevel;
    var shape = new THREE.Shape();
    shape.moveTo(-hw, -hh);
    shape.lineTo(hw, -hh);
    shape.lineTo(hw, hh);
    shape.lineTo(-hw, hh);
    shape.closePath();
    var geo = new THREE.ExtrudeGeometry(shape, {
      depth: Math.max(0.02, d - bevel * 2),
      bevelEnabled: true,
      bevelThickness: bevel,
      bevelSize: bevel,
      bevelSegments: 2
    });
    geo.center();
    return makeMesh(geo, mat);
  }

  var MATS = {
    tan: makePBRMat(0xC2A87E, { roughness: 0.62, metalness: 0.18 }),
    tanDark: makePBRMat(0x9C845E, { roughness: 0.66, metalness: 0.20 }),
    olive: makePBRMat(0x4A533B, { roughness: 0.64, metalness: 0.18 }),
    gunmetal: makePBRMat(0x363C4A, { roughness: 0.42, metalness: 0.68 }),
    steel: makePBRMat(0x7B8698, { roughness: 0.30, metalness: 0.82 }),
    chrome: makePBRMat(0xD8E0EC, { roughness: 0.15, metalness: 0.95 }),
    tire: makePBRMat(0x1E2128, { roughness: 0.86, metalness: 0.05 }),
    ceramic: makePBRMat(0xDCD6C8, { roughness: 0.32, metalness: 0.05 }),
    carbon: makePBRMat(0x222428, { roughness: 0.65, metalness: 0.25 }),
    copper: makePBRMat(0xC87137, { roughness: 0.28, metalness: 0.85 }),
    rock: makePBRMat(0x8E6B4B, { roughness: 0.92, metalness: 0.02 }),
    mesa: makePBRMat(0x9B7250, { roughness: 0.94, metalness: 0.0 }),
    amber: makePBRMat(0xF5B727, { roughness: 0.35, metalness: 0.4, emissive: 0xF5B727, emissiveIntensity: 0.65 }),
    cyan: makePBRMat(0x38BDF8, { roughness: 0.3, metalness: 0.2, emissive: 0x38BDF8, emissiveIntensity: 0.85 }),
    green: makePBRMat(0x10B981, { roughness: 0.25, metalness: 0.1, emissive: 0x10B981, emissiveIntensity: 0.65 }),
    flame: makePBRMat(0xFF6B2B, { transparent: true, opacity: 0.82, emissive: 0xFF5511, emissiveIntensity: 1.4, depthWrite: false }),
    flameCore: makePBRMat(0xFFF3B0, { transparent: true, opacity: 0.95, emissive: 0xFFE066, emissiveIntensity: 1.8, depthWrite: false }),
    acmJet: makePBRMat(0xE0F2FE, { transparent: true, opacity: 0.92, emissive: 0x7DD3FC, emissiveIntensity: 2.0, depthWrite: false }),
    threat: makePBRMat(0xB91C1C, { roughness: 0.40, metalness: 0.55, emissive: 0x7F1D1D, emissiveIntensity: 0.35 }),
    beam: makePBRMat(0x38BDF8, { transparent: true, opacity: 0.20, emissive: 0x38BDF8, emissiveIntensity: 0.75, doubleSide: true, depthWrite: false }),
    ppi: new THREE.MeshStandardMaterial({
      map: createPpiScopeTexture(),
      emissiveMap: createPpiScopeTexture(),
      emissive: 0xFFFFFF,
      emissiveIntensity: 0.85,
      roughness: 0.22,
      metalness: 0.1
    })
  };

  // ============================================================================
  // 4. REUSABLE MECHANICAL SUB-BUILDERS
  // ============================================================================
  function buildWheel(radius, width) {
    var g = new THREE.Group();
    var tire = makeMesh(new THREE.CylinderGeometry(radius, radius, width, 24), MATS.tire);
    tire.rotation.z = Math.PI / 2;
    g.add(tire);
    var rim = makeMesh(new THREE.CylinderGeometry(radius * 0.54, radius * 0.54, width * 1.04, 16), MATS.tanDark);
    rim.rotation.z = Math.PI / 2;
    g.add(rim);
    var hub = makeMesh(new THREE.CylinderGeometry(radius * 0.22, radius * 0.22, width * 1.12, 12), MATS.gunmetal);
    hub.rotation.z = Math.PI / 2;
    g.add(hub);
    return g;
  }

  function buildTrailerChassis(len, wid, numAxles) {
    var g = new THREE.Group();
    var deck = makeBeveledBox(wid, 0.34, len, 0.04, MATS.olive);
    deck.position.y = 0.95;
    g.add(deck);

    var railL = makeBeveledBox(0.18, 0.26, len * 0.94, 0.02, MATS.gunmetal);
    railL.position.set(-wid * 0.42, 0.72, 0);
    g.add(railL);
    var railR = railL.clone();
    railR.position.x = wid * 0.42;
    g.add(railR);

    for (var i = 0; i < numAxles; i++) {
      var zPos = -len * 0.28 + i * (len * 0.22);
      var wL = buildWheel(0.54, 0.34);
      wL.position.set(-wid * 0.48, 0.54, zPos);
      g.add(wL);
      var wR = buildWheel(0.54, 0.34);
      wR.position.set(wid * 0.48, 0.54, zPos);
      g.add(wR);
    }

    var jackCoords = [[-wid * 0.54, len * 0.36], [wid * 0.54, len * 0.36], [-wid * 0.54, -len * 0.36], [wid * 0.54, -len * 0.36]];
    for (var j = 0; j < jackCoords.length; j++) {
      var jg = new THREE.Group();
      jg.position.set(jackCoords[j][0], 0.5, jackCoords[j][1]);
      var post = makeMesh(new THREE.CylinderGeometry(0.09, 0.09, 0.92, 12), MATS.chrome);
      jg.add(post);
      var pad = makeBeveledBox(0.42, 0.10, 0.42, 0.02, MATS.gunmetal);
      pad.position.y = -0.45;
      jg.add(pad);
      g.add(jg);
    }
    return g;
  }

  // PAC-3 MSE Interceptor (5.2m scaled to 5.2 units along +Y in local space)
  function buildPac3Missile(withCutaway) {
    var root = new THREE.Group();

    // Smooth Ogive Ceramic Ka-Band Radome (+Y = +1.85 .. +2.60)
    var nosePts = [];
    for (var np = 0; np <= 12; np++) {
      var u = np / 12;
      var rad = 0.18 * Math.pow(1.0 - u, 0.62);
      nosePts.push(new THREE.Vector2(Math.max(0.004, rad), u * 0.76));
    }
    var nose = makeMesh(new THREE.LatheGeometry(nosePts, 24), MATS.ceramic);
    nose.position.y = 1.84;
    root.add(nose);

    // Forebody ACM Ring (180-thruster belt at y = 1.63)
    var acmRing = makeMesh(new THREE.CylinderGeometry(0.185, 0.185, 0.42, 28), MATS.gunmetal);
    acmRing.position.y = 1.63;
    root.add(acmRing);

    // 180 Miniature Lateral ACM Pulse Thruster Ports (5 rings x 36 radial micro-nozzles)
    var portGeo = new THREE.CylinderGeometry(0.011, 0.013, 0.022, 6);
    for (var r = -2; r <= 2; r++) {
      for (var k = 0; k < 36; k++) {
        var ang = (k / 36) * Math.PI * 2 + (r % 2) * (Math.PI / 36);
        var port = new THREE.Mesh(portGeo, MATS.steel);
        port.position.set(Math.cos(ang) * 0.184, 1.63 + r * 0.072, Math.sin(ang) * 0.184);
        port.rotation.z = -Math.PI / 2;
        port.rotation.y = -ang;
        root.add(port);
      }
    }

    // Main composite body (split into left/right halves for axial cutaway)
    var bodyLeft = makeMesh(new THREE.CylinderGeometry(0.18, 0.18, 2.75, 24, 1, false, 0, Math.PI), MATS.tan);
    bodyLeft.position.y = 0.06;
    root.add(bodyLeft);

    var bodyRight = makeMesh(new THREE.CylinderGeometry(0.18, 0.18, 2.75, 24, 1, false, Math.PI, Math.PI), MATS.tan);
    bodyRight.position.y = 0.06;
    root.add(bodyRight);

    // Aft skirt + Carbon-phenolic bell nozzle
    var aft = makeMesh(new THREE.CylinderGeometry(0.185, 0.21, 0.56, 24), MATS.olive);
    aft.position.y = -1.56;
    root.add(aft);

    var nozzlePts = [
      new THREE.Vector2(0.11, 0.0),
      new THREE.Vector2(0.09, 0.14),
      new THREE.Vector2(0.175, 0.36)
    ];
    var nozzle = makeMesh(new THREE.LatheGeometry(nozzlePts, 20), MATS.carbon);
    nozzle.position.y = -2.14;
    nozzle.rotation.x = Math.PI;
    nozzle.position.y = -1.80;
    root.add(nozzle);

    // 4 Tapered Aerodynamic Tail Fins
    var finShape = new THREE.Shape();
    finShape.moveTo(0, 0);
    finShape.lineTo(0.30, -0.10);
    finShape.lineTo(0.30, -0.48);
    finShape.lineTo(0, -0.56);
    finShape.closePath();
    var finGeo = new THREE.ExtrudeGeometry(finShape, { depth: 0.024, bevelEnabled: true, bevelThickness: 0.005, bevelSize: 0.005, bevelSegments: 1 });
    finGeo.center();

    for (var f = 0; f < 4; f++) {
      var finPivot = new THREE.Group();
      finPivot.rotation.y = (f * Math.PI) / 2 + Math.PI / 4;
      var fin = makeMesh(finGeo, MATS.steel);
      fin.rotation.y = Math.PI / 2;
      fin.position.set(0, -1.54, 0.30);
      finPivot.add(fin);
      root.add(finPivot);
    }

    // Exhaust plume group
    var plume = new THREE.Group();
    plume.position.y = -2.18;
    var outerCone = makeMesh(new THREE.ConeGeometry(0.22, 1.95, 18), MATS.flame, false, false);
    outerCone.rotation.x = Math.PI;
    outerCone.position.y = -0.98;
    plume.add(outerCone);
    var innerCone = makeMesh(new THREE.ConeGeometry(0.11, 1.25, 14), MATS.flameCore, false, false);
    innerCone.rotation.x = Math.PI;
    innerCone.position.y = -0.62;
    plume.add(innerCone);
    plume.visible = false;
    root.add(plume);

    var internals = null;
    if (withCutaway) {
      internals = new THREE.Group();
      // Ka-band gimbaled seeker dish inside radome
      var seekerGimbal = new THREE.Group();
      seekerGimbal.position.y = 2.02;
      var dish = makeMesh(new THREE.CylinderGeometry(0.125, 0.04, 0.08, 20), MATS.amber);
      dish.rotation.x = 0.25;
      seekerGimbal.add(dish);
      var feedHorn = makeMesh(new THREE.CylinderGeometry(0.015, 0.025, 0.14, 10), MATS.chrome);
      feedHorn.position.y = 0.08;
      seekerGimbal.add(feedHorn);
      internals.add(seekerGimbal);

      // Guidance Processor Unit (GPU)
      var gpu = makeBeveledBox(0.20, 0.38, 0.20, 0.02, MATS.cyan);
      gpu.position.y = 1.22;
      internals.add(gpu);

      // Pulse-2 Sustain Solid Grain
      var pulse2 = makeMesh(new THREE.CylinderGeometry(0.135, 0.135, 0.95, 20), MATS.amber);
      pulse2.position.y = 0.42;
      internals.add(pulse2);

      // Thermal Barrier Bulkhead
      var barrier = makeMesh(new THREE.CylinderGeometry(0.155, 0.155, 0.10, 20), MATS.steel);
      barrier.position.y = -0.15;
      internals.add(barrier);

      // Pulse-1 Boost Solid Grain
      var pulse1 = makeMesh(new THREE.CylinderGeometry(0.135, 0.135, 1.05, 20), MATS.copper);
      pulse1.position.y = -0.78;
      internals.add(pulse1);

      root.add(internals);
    }

    return {
      root: root,
      nose: nose,
      bodyLeft: bodyLeft,
      bodyRight: bodyRight,
      plume: plume,
      internals: internals
    };
  }

  // ============================================================================
  // 5. DESERT ENVIRONMENT, SKY DOME & SIX HERO ASSEMBLIES
  // ============================================================================
  function buildWorld() {
    var world = new THREE.Group();
    var desertTex = createDesertTextures();

    // 1. Atmospheric Scattering Sky Dome (Golden-hour desert <-> Stratosphere)
    var skyUniforms = {
      uTopColor: { value: new THREE.Color(0x2A4B7C) },
      uMidColor: { value: new THREE.Color(0x7A94B5) },
      uHorizonColor: { value: new THREE.Color(0xC98B5A) },
      uSunColor: { value: new THREE.Color(0xFFD59A) },
      uSunDir: { value: new THREE.Vector3(-22, 16, -42).normalize() }
    };
    var skyGeo = new THREE.SphereGeometry(320, 36, 24);
    var skyMat = new THREE.ShaderMaterial({
      uniforms: skyUniforms,
      side: THREE.BackSide,
      depthWrite: false,
      vertexShader: [
        'varying vec3 vWorldDir;',
        'void main() {',
        '  vec4 wp = modelMatrix * vec4(position, 1.0);',
        '  vWorldDir = normalize(position);',
        '  gl_Position = projectionMatrix * viewMatrix * wp;',
        '}'
      ].join('\n'),
      fragmentShader: [
        'uniform vec3 uTopColor;',
        'uniform vec3 uMidColor;',
        'uniform vec3 uHorizonColor;',
        'uniform vec3 uSunColor;',
        'uniform vec3 uSunDir;',
        'varying vec3 vWorldDir;',
        'void main() {',
        '  vec3 d = normalize(vWorldDir);',
        '  float h = clamp(d.y, 0.0, 1.0);',
        '  vec3 col = mix(uHorizonColor, uMidColor, smoothstep(0.0, 0.25, h));',
        '  col = mix(col, uTopColor, smoothstep(0.22, 0.85, h));',
        '  float sunDot = max(dot(d, normalize(uSunDir)), 0.0);',
        '  col += uSunColor * pow(sunDot, 12.0) * 0.42;',
        '  col += vec3(1.0, 0.96, 0.88) * smoothstep(0.9985, 0.9996, sunDot) * 1.4;',
        '  gl_FragColor = vec4(col, 1.0);',
        '}'
      ].join('\n')
    });
    var skyDome = new THREE.Mesh(skyGeo, skyMat);
    world.add(skyDome);

    // Volumetric Sun Halo Sprite aligned to sun vector
    var sunHalo = new THREE.Sprite(new THREE.SpriteMaterial({
      map: createSunHaloTexture(),
      transparent: true,
      opacity: 0.72,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    }));
    sunHalo.position.copy(skyUniforms.uSunDir.value).multiplyScalar(220);
    sunHalo.scale.set(125, 125, 1);
    world.add(sunHalo);

    // 2. Desert Test-Range Terrain (flat pad r < 18, gentle dunes beyond)
    var desertEnvGroup = new THREE.Group();
    world.add(desertEnvGroup);

    var groundGeo = new THREE.PlaneGeometry(280, 280, 72, 72);
    groundGeo.rotateX(-Math.PI / 2);
    var posAttr = groundGeo.attributes.position;
    for (var vi = 0; vi < posAttr.count; vi++) {
      var vx = posAttr.getX(vi);
      var vz = posAttr.getZ(vi);
      var dist = Math.sqrt(vx * vx + vz * vz);
      var padBlend = smoothstep(18.0, 48.0, dist);
      var dune = (Math.sin(vx * 0.07) * Math.cos(vz * 0.06) * 2.2 + fbm(vx * 0.03 + 10, vz * 0.03 + 10, 3) * 3.5);
      posAttr.setY(vi, dune * padBlend);
    }
    groundGeo.computeVertexNormals();

    var groundMat = new THREE.MeshStandardMaterial({
      map: desertTex.map,
      bumpMap: desertTex.bump,
      bumpScale: 0.14,
      roughness: 0.92,
      metalness: 0.0
    });
    var groundMesh = new THREE.Mesh(groundGeo, groundMat);
    groundMesh.receiveShadow = true;
    desertEnvGroup.add(groundMesh);

    // Distant Layered Mesas & Horizon Ridges
    for (var mi = 0; mi < 14; mi++) {
      var mAng = (mi / 14) * Math.PI * 2 + 0.15;
      var mDist = 85 + (mi % 3) * 18;
      var mRadTop = 10 + (mi % 4) * 4;
      var mRadBot = mRadTop + 9 + (mi % 3) * 3;
      var mHeight = 9 + (mi % 4) * 5;
      var mesa = makeMesh(new THREE.CylinderGeometry(mRadTop, mRadBot, mHeight, 7), MATS.mesa, false, true);
      mesa.position.set(Math.cos(mAng) * mDist, mHeight * 0.42, Math.sin(mAng) * mDist);
      mesa.rotation.y = mi * 0.9;
      desertEnvGroup.add(mesa);
    }

    // Scattered Desert Boulders outside central vehicle pad (skip behind Scene 9 horizontal missile)
    for (var ri = 0; ri < 22; ri++) {
      var rAng = (ri / 22) * Math.PI * 2 + 0.4;
      var rDist = 19 + (ri % 5) * 6.5;
      var rx = Math.cos(rAng) * rDist;
      var rz = Math.sin(rAng) * rDist;
      if (rz < 4 && Math.abs(rx) < 18) continue;
      var rSize = 0.45 + (ri % 4) * 0.28;
      var rock = makeMesh(new THREE.DodecahedronGeometry(rSize, 1), MATS.rock, true, true);
      rock.position.set(rx, rSize * 0.4, rz);
      rock.scale.set(1.2, 0.72, 1.0);
      rock.rotation.set(ri * 0.5, ri * 1.1, 0);
      desertEnvGroup.add(rock);
    }

    // -------------------------------------------------------------------------
    // ASSEMBLY 1: FULL PATRIOT BATTERY DIORAMA (Scenes 1, 4, 6, 13)
    // -------------------------------------------------------------------------
    var batteryGroup = new THREE.Group();
    world.add(batteryGroup);

    // 1A. Compact Radar Trailer at (-5.8, 0, -2.0)
    var batRadar = new THREE.Group();
    batRadar.position.set(-5.8, 0, -2.0);
    batRadar.rotation.y = 0.42;
    batRadar.add(buildTrailerChassis(5.2, 2.25, 2));
    var bRadBase = makeBeveledBox(2.0, 0.9, 2.2, 0.05, MATS.tan);
    bRadBase.position.set(0, 1.55, -0.4);
    batRadar.add(bRadBase);
    var bRadFace = makeBeveledBox(2.1, 2.0, 0.45, 0.06, MATS.steel);
    bRadFace.position.set(0, 2.75, 0.2);
    bRadFace.rotation.x = -0.35;
    batRadar.add(bRadFace);
    var bRadGrid = makeMesh(new THREE.CylinderGeometry(0.75, 0.75, 0.12, 24), MATS.gunmetal);
    bRadGrid.rotation.x = Math.PI / 2 - 0.35;
    bRadGrid.position.set(0, 2.82, 0.44);
    batRadar.add(bRadGrid);
    var batBeamPivot = new THREE.Group();
    batBeamPivot.position.set(0, 2.85, 0.55);
    var batBeam = new THREE.Mesh(new THREE.ConeGeometry(3.4, 15.0, 20, 1, true), MATS.beam);
    batBeam.rotation.x = -Math.PI / 2 + 0.32;
    batBeam.position.set(0, 2.4, 7.1);
    batBeamPivot.add(batBeam);
    batRadar.add(batBeamPivot);
    batteryGroup.add(batRadar);

    // 1B. Compact ECS Truck + 42ft AMG Mast at (0, 0, -5.2)
    var batEcs = new THREE.Group();
    batEcs.position.set(0, 0, -5.2);
    batEcs.add(buildTrailerChassis(5.6, 2.35, 3));
    var ecsCab = makeBeveledBox(2.15, 1.75, 1.75, 0.07, MATS.tan);
    ecsCab.position.set(0, 1.98, 1.85);
    batEcs.add(ecsCab);
    var ecsWindshield = makeBeveledBox(1.85, 0.62, 0.10, 0.02, MATS.gunmetal);
    ecsWindshield.position.set(0, 2.30, 2.72);
    batEcs.add(ecsWindshield);
    var ecsShelter = makeBeveledBox(2.25, 2.05, 3.5, 0.06, MATS.tan);
    ecsShelter.position.set(0, 2.12, -0.85);
    batEcs.add(ecsShelter);
    var amgMast = makeMesh(new THREE.CylinderGeometry(0.10, 0.15, 6.2, 14), MATS.chrome);
    amgMast.position.set(0.75, 5.2, -1.5);
    batEcs.add(amgMast);
    var amgDish = makeMesh(new THREE.CylinderGeometry(0.42, 0.42, 0.16, 18), MATS.amber);
    amgDish.position.set(0.75, 8.3, -1.5);
    batEcs.add(amgDish);
    batteryGroup.add(batEcs);

    // 1C. Compact M903 Launcher at (5.8, 0, -1.4)
    var batLauncher = new THREE.Group();
    batLauncher.position.set(5.8, 0, -1.4);
    batLauncher.rotation.y = -0.35;
    batLauncher.add(buildTrailerChassis(5.4, 2.3, 2));
    var bLaunchTurret = new THREE.Group();
    bLaunchTurret.position.set(0, 1.25, -0.3);
    var bTurretBase = makeMesh(new THREE.CylinderGeometry(0.95, 1.05, 0.45, 20), MATS.gunmetal);
    bLaunchTurret.add(bTurretBase);
    var bLaunchBoom = new THREE.Group();
    bLaunchBoom.position.set(0, 0.4, -0.6);
    bLaunchBoom.rotation.x = -38 * Math.PI / 180;
    for (var c = 0; c < 12; c++) {
      var col = c % 4;
      var row = Math.floor(c / 4);
      var can = makeBeveledBox(0.41, 0.41, 3.7, 0.03, MATS.tanDark);
      can.position.set((col - 1.5) * 0.47, row * 0.47 + 0.5, 1.15);
      bLaunchBoom.add(can);
    }
    bLaunchTurret.add(bLaunchBoom);
    batLauncher.add(bLaunchTurret);
    batteryGroup.add(batLauncher);

    // VHF Data-Link Pulses (ECS AMG -> Launcher)
    var uplinkGroup = new THREE.Group();
    var uplinkRings = [];
    for (var u = 0; u < 5; u++) {
      var ring = makeMesh(new THREE.TorusGeometry(0.42, 0.045, 10, 24), MATS.cyan, false, false);
      uplinkGroup.add(ring);
      uplinkRings.push(ring);
    }
    batteryGroup.add(uplinkGroup);

    // Incoming Ballistic Threat (Scene 4)
    var batThreat = new THREE.Group();
    var rvBody = makeMesh(new THREE.ConeGeometry(0.34, 1.85, 18), MATS.threat);
    rvBody.rotation.x = Math.PI / 2;
    batThreat.add(rvBody);
    var rvTrail = makeMesh(new THREE.ConeGeometry(0.24, 2.8, 14), MATS.flame, false, false);
    rvTrail.rotation.x = -Math.PI / 2;
    rvTrail.position.z = -2.2;
    batThreat.add(rvTrail);
    batteryGroup.add(batThreat);

    // -------------------------------------------------------------------------
    // ASSEMBLY 2: ISOLATED AN/MPQ-65 RADAR & CUTAWAY (Scenes 2 & 3)
    // -------------------------------------------------------------------------
    var radarHeroGroup = new THREE.Group();
    world.add(radarHeroGroup);

    radarHeroGroup.add(buildTrailerChassis(7.2, 3.1, 2));
    var rhGen = makeBeveledBox(2.4, 1.5, 2.0, 0.08, MATS.olive);
    rhGen.position.set(0, 1.9, -2.2);
    radarHeroGroup.add(rhGen);

    var rhPedestal = makeMesh(new THREE.CylinderGeometry(1.1, 1.3, 1.1, 20), MATS.gunmetal);
    rhPedestal.position.set(0, 1.65, 0.8);
    radarHeroGroup.add(rhPedestal);

    var rhHead = new THREE.Group();
    rhHead.position.set(0, 3.55, 0.9);
    rhHead.rotation.x = -0.32;
    radarHeroGroup.add(rhHead);

    // Recessed rear bulkhead & side structural ribs so Dual TWTs & waveguides are fully exposed
    var rhCoreBack = makeBeveledBox(3.15, 3.15, 0.24, 0.06, MATS.gunmetal);
    rhCoreBack.position.z = -1.02;
    rhHead.add(rhCoreBack);
    var rhLeftWall = makeBeveledBox(0.18, 3.10, 0.95, 0.04, MATS.gunmetal);
    rhLeftWall.position.set(-1.48, 0, -0.52);
    rhHead.add(rhLeftWall);

    // Dual Traveling Wave Tubes (TWTs) & WR-159 C-Band Waveguide Feeds (exposed on +X / side-rear)
    var twtAnchor = new THREE.Object3D();
    twtAnchor.position.set(1.05, 0.65, -0.45);
    rhHead.add(twtAnchor);

    for (var tw = -1; tw <= 1; tw += 2) {
      var twY = tw * 0.65;
      // Main copper/steel TWT vacuum tube body
      var twtBody = makeMesh(new THREE.CylinderGeometry(0.20, 0.20, 2.15, 20), MATS.copper);
      twtBody.rotation.z = Math.PI / 2;
      twtBody.position.set(0.05, twY, -0.52);
      rhHead.add(twtBody);
      // Helical slow-wave RF focusing coil + cooling fins
      for (var fin = -3; fin <= 3; fin++) {
        var twtFin = makeMesh(new THREE.CylinderGeometry(0.27, 0.27, 0.08, 20), MATS.steel);
        twtFin.rotation.z = Math.PI / 2;
        twtFin.position.set(fin * 0.22, twY, -0.52);
        rhHead.add(twtFin);
      }
      // Gold/Amber RF collector end-cap on +X side
      var twtCap = makeMesh(new THREE.CylinderGeometry(0.24, 0.20, 0.28, 18), MATS.amber);
      twtCap.rotation.z = Math.PI / 2;
      twtCap.position.set(1.18, twY, -0.52);
      rhHead.add(twtCap);
      // Rectangular WR-159 C-Band Waveguide routing forward from TWT into T/R array backplane
      var wgHoriz = makeBeveledBox(0.22, 0.16, 0.56, 0.02, MATS.amber);
      wgHoriz.position.set(0.92, twY, -0.24);
      rhHead.add(wgHoriz);
      var wgFlange = makeBeveledBox(0.30, 0.24, 0.08, 0.02, MATS.copper);
      wgFlange.position.set(0.92, twY, -0.02);
      rhHead.add(wgFlange);
    }
    // Vertical power-combiner waveguide manifold linking both TWTs
    var wgManifold = makeBeveledBox(0.18, 1.48, 0.20, 0.02, MATS.copper);
    wgManifold.position.set(0.92, 0, -0.18);
    rhHead.add(wgManifold);

    var mainFace = makeMesh(new THREE.CylinderGeometry(1.38, 1.38, 0.22, 36), MATS.steel);
    mainFace.rotation.x = Math.PI / 2;
    mainFace.position.z = 0.12;
    rhHead.add(mainFace);

    // Dense T/R Phase-Shifter Module Grid
    var trGeo = new THREE.CylinderGeometry(0.06, 0.06, 0.14, 6);
    trGeo.rotateX(Math.PI / 2);
    for (var ix = -5; ix <= 5; ix++) {
      for (var iy = -5; iy <= 5; iy++) {
        if (ix * ix + iy * iy <= 30) {
          var cell = new THREE.Mesh(trGeo, (ix + iy) % 2 === 0 ? MATS.amber : MATS.copper);
          cell.position.set(ix * 0.21, iy * 0.21, 0.25);
          rhHead.add(cell);
        }
      }
    }

    var iffBar = makeBeveledBox(2.4, 0.32, 0.25, 0.04, MATS.cyan);
    iffBar.position.set(0, 1.55, 0.22);
    rhHead.add(iffBar);
    var tvmDish = makeMesh(new THREE.CylinderGeometry(0.35, 0.35, 0.22, 20), MATS.amber);
    tvmDish.rotation.x = Math.PI / 2;
    tvmDish.position.set(-1.15, -1.25, 0.22);
    rhHead.add(tvmDish);

    var rhShroud = makeBeveledBox(3.45, 3.45, 1.35, 0.10, MATS.tan);
    rhShroud.position.set(0, 0, -0.2);
    rhHead.add(rhShroud);

    var rhBeamPivot = new THREE.Group();
    rhBeamPivot.position.set(0, 0, 0.35);
    var rhBeam = new THREE.Mesh(new THREE.ConeGeometry(2.6, 12.0, 22, 1, true), MATS.beam);
    rhBeam.rotation.x = -Math.PI / 2;
    rhBeam.position.z = 6.0;
    rhBeamPivot.add(rhBeam);
    rhHead.add(rhBeamPivot);

    // -------------------------------------------------------------------------
    // ASSEMBLY 3: ISOLATED AN/MSQ-104 ECS CUTAWAY (Scene 5)
    // -------------------------------------------------------------------------
    var ecsHeroGroup = new THREE.Group();
    world.add(ecsHeroGroup);

    ecsHeroGroup.add(buildTrailerChassis(6.4, 2.8, 2));
    var ecsFloor = makeBeveledBox(2.8, 0.18, 4.8, 0.03, MATS.gunmetal);
    ecsFloor.position.set(0, 1.22, 0);
    ecsHeroGroup.add(ecsFloor);
    var ecsRoof = makeBeveledBox(2.92, 0.24, 4.92, 0.05, MATS.tan);
    ecsRoof.position.set(0, 3.46, 0);
    ecsHeroGroup.add(ecsRoof);
    // Roof HVAC unit
    var ecsHvac = makeBeveledBox(1.4, 0.38, 1.1, 0.05, MATS.olive);
    ecsHvac.position.set(0, 3.74, -1.3);
    ecsHeroGroup.add(ecsHvac);

    var ecsBackWall = makeBeveledBox(2.8, 2.2, 0.18, 0.03, MATS.tan);
    ecsBackWall.position.set(0, 2.32, -2.35);
    ecsHeroGroup.add(ecsBackWall);
    var ecsLeftWall = makeBeveledBox(0.18, 2.2, 4.8, 0.03, MATS.tan);
    ecsLeftWall.position.set(-1.35, 2.32, 0);
    ecsHeroGroup.add(ecsLeftWall);

    var ecsDoor = makeBeveledBox(0.18, 2.2, 4.8, 0.04, MATS.tan);
    ecsDoor.position.set(1.35, 2.32, 0);
    ecsHeroGroup.add(ecsDoor);

    var consoleDesk = makeBeveledBox(1.1, 0.9, 3.6, 0.05, MATS.olive);
    consoleDesk.position.set(-0.65, 1.75, 0.1);
    ecsHeroGroup.add(consoleDesk);

    // Tactical PPI Radar Scope with glowing radar texture
    var ppiBezel = makeMesh(new THREE.CylinderGeometry(0.46, 0.48, 0.10, 28), MATS.gunmetal);
    ppiBezel.rotation.z = -Math.PI / 2;
    ppiBezel.position.set(-0.28, 2.55, 0.75);
    ecsHeroGroup.add(ppiBezel);

    var ppiScreen = makeMesh(new THREE.CylinderGeometry(0.40, 0.40, 0.11, 28), MATS.ppi, false, false);
    ppiScreen.rotation.z = -Math.PI / 2;
    ppiScreen.position.set(-0.26, 2.55, 0.75);
    ecsHeroGroup.add(ppiScreen);

    var ppiSweepPivot = new THREE.Group();
    ppiSweepPivot.position.set(-0.19, 2.55, 0.75);
    var ppiSweepLine = makeMesh(new THREE.BoxGeometry(0.025, 0.36, 0.035), MATS.amber, false, false);
    ppiSweepLine.position.y = 0.18;
    ppiSweepPivot.add(ppiSweepLine);
    ecsHeroGroup.add(ppiSweepPivot);

    // WCC Compute Rack
    var wccRack = makeBeveledBox(1.1, 1.9, 1.3, 0.04, MATS.gunmetal);
    wccRack.position.set(-0.65, 2.25, -1.55);
    ecsHeroGroup.add(wccRack);
    for (var led = 0; led < 6; led++) {
      var ledDot = makeMesh(new THREE.BoxGeometry(0.06, 0.07, 0.78), led % 2 === 0 ? MATS.cyan : MATS.amber, false, false);
      ledDot.position.set(-0.08, 1.65 + led * 0.24, -1.55);
      ecsHeroGroup.add(ledDot);
    }

    // -------------------------------------------------------------------------
    // ASSEMBLY 4: ISOLATED M903 LAUNCHER & HOT LAUNCH (Scenes 7 & 8)
    // -------------------------------------------------------------------------
    var launcherHeroGroup = new THREE.Group();
    world.add(launcherHeroGroup);

    launcherHeroGroup.add(buildTrailerChassis(6.8, 3.0, 2));
    var lhTurret = new THREE.Group();
    lhTurret.position.set(0, 1.25, -0.2);
    launcherHeroGroup.add(lhTurret);

    var lhRing = makeMesh(new THREE.CylinderGeometry(1.25, 1.35, 0.45, 28), MATS.gunmetal);
    lhTurret.add(lhRing);

    var lhRams = new THREE.Group();
    lhRams.position.set(0, 0.35, 0.8);
    var ramCyl = makeMesh(new THREE.CylinderGeometry(0.14, 0.14, 1.6, 14), MATS.olive);
    ramCyl.position.y = 0.8;
    lhRams.add(ramCyl);
    var ramRod = makeMesh(new THREE.CylinderGeometry(0.09, 0.09, 1.5, 14), MATS.chrome);
    ramRod.position.y = 1.65;
    lhRams.add(ramRod);
    lhTurret.add(lhRams);

    var lhBoom = new THREE.Group();
    lhBoom.position.set(0, 0.45, -1.0);
    lhTurret.add(lhBoom);

    for (var lc = 0; lc < 12; lc++) {
      var lCol = lc % 4;
      var lRow = Math.floor(lc / 4);
      var lCan = makeBeveledBox(0.47, 0.47, 4.9, 0.035, MATS.tanDark);
      lCan.position.set((lCol - 1.5) * 0.54, lRow * 0.54 + 0.55, 1.85);
      lhBoom.add(lCan);
    }

    var frangibleCap = makeBeveledBox(0.50, 0.50, 0.12, 0.02, MATS.amber);
    frangibleCap.position.set(-0.81, 1.63, 4.35);
    lhBoom.add(frangibleCap);

    var launchMissile = buildPac3Missile(false);
    launchMissile.root.rotation.x = Math.PI / 2;
    launchMissile.root.position.set(-0.81, 1.63, 1.70);
    lhBoom.add(launchMissile.root);

    // -------------------------------------------------------------------------
    // ASSEMBLY 5: ISOLATED PAC-3 MSE CUTAWAY (Scene 9)
    // -------------------------------------------------------------------------
    var missileHeroGroup = new THREE.Group();
    world.add(missileHeroGroup);
    var heroMissile = buildPac3Missile(true);
    // Orient horizontally along X: +Y (nosecone & ACM ring) points to +X
    heroMissile.root.rotation.z = -Math.PI / 2;
    heroMissile.root.position.set(0, 2.6, 0);
    heroMissile.root.scale.setScalar(1.0);
    missileHeroGroup.add(heroMissile.root);

    // -------------------------------------------------------------------------
    // ASSEMBLY 6: HIGH-ALTITUDE ASCENT & HIT-TO-KILL INTERCEPT (Scenes 10, 11, 12)
    // -------------------------------------------------------------------------
    var interceptHeroGroup = new THREE.Group();
    world.add(interceptHeroGroup);

    var chaseMissile = buildPac3Missile(false);
    chaseMissile.root.scale.setScalar(1.0);
    chaseMissile.plume.visible = true;
    interceptHeroGroup.add(chaseMissile.root);

    // Crisp miniature ACM lateral pulse plumes (8 micro-thruster jets at y=1.63)
    var acmJets = [];
    for (var aj = 0; aj < 8; aj++) {
      var jet = makeMesh(new THREE.ConeGeometry(0.038, 0.42, 8), MATS.acmJet, false, false);
      var aAng = (aj * Math.PI) / 4;
      jet.position.set(Math.cos(aAng) * 0.39, 1.63 + ((aj % 2) - 0.5) * 0.10, Math.sin(aAng) * 0.39);
      jet.rotation.z = -Math.cos(aAng) * (Math.PI / 2);
      jet.rotation.x = Math.sin(aAng) * (Math.PI / 2);
      jet.visible = false;
      chaseMissile.root.add(jet);
      acmJets.push(jet);
    }

    // Incoming Ballistic RV Target for Scene 11 & 12
    var targetWarhead = new THREE.Group();
    var twCone = makeMesh(new THREE.ConeGeometry(0.38, 1.9, 20), MATS.threat);
    twCone.rotation.x = Math.PI;
    targetWarhead.add(twCone);
    var twRing = makeMesh(new THREE.CylinderGeometry(0.40, 0.40, 0.32, 20), MATS.gunmetal);
    twRing.position.y = 1.05;
    targetWarhead.add(twRing);
    interceptHeroGroup.add(targetWarhead);

    // High-Altitude Kinetic Impact Burst + Dual Shockwave Rings + Volumetric Debris (Scene 12)
    var impactBurstGroup = new THREE.Group();
    impactBurstGroup.position.set(0, 3.8, 0);
    impactBurstGroup.visible = false;

    // Crisp faceted plasma/spall flash core (avoid blobby spheres)
    var impactCore = makeMesh(new THREE.IcosahedronGeometry(0.45, 0), MATS.flameCore, false, false);
    impactBurstGroup.add(impactCore);

    // Volumetric faceted vapor/plasma shock lobes
    var impactLobes = [];
    for (var lb = 0; lb < 10; lb++) {
      var lobeMat = new THREE.MeshStandardMaterial({
        color: lb % 2 === 0 ? 0xFF7B29 : 0x94A3B8,
        emissive: lb % 2 === 0 ? 0xFF4500 : 0x1E293B,
        emissiveIntensity: lb % 2 === 0 ? 0.9 : 0.2,
        roughness: 0.75, metalness: 0.15,
        transparent: true, opacity: 0.78
      });
      var lobe = new THREE.Mesh(new THREE.IcosahedronGeometry(0.32 + (lb % 3) * 0.12, 1), lobeMat);
      var lTheta = (lb / 10) * Math.PI * 2;
      var lPhi = ((lb % 3) - 1) * 0.65;
      impactBurstGroup.add(lobe);
      impactLobes.push({
        mesh: lobe,
        dir: new THREE.Vector3(
          Math.cos(lTheta) * Math.cos(lPhi),
          Math.sin(lPhi),
          Math.sin(lTheta) * Math.cos(lPhi)
        ).normalize()
      });
    }

    // Crisp dual expanding Mach shockwave rings
    var impactShockRing = makeMesh(new THREE.TorusGeometry(1.4, 0.035, 8, 48), MATS.acmJet, false, false);
    impactShockRing.rotation.x = Math.PI / 2.4;
    impactBurstGroup.add(impactShockRing);

    var impactShockRing2 = makeMesh(new THREE.TorusGeometry(1.1, 0.025, 8, 48), MATS.flameCore, false, false);
    impactShockRing2.rotation.y = Math.PI / 3;
    impactShockRing2.rotation.x = -Math.PI / 4;
    impactBurstGroup.add(impactShockRing2);

    // Dense volumetric PBR metallic debris fragments + kinetic spall streaks
    var impactDebris = [];
    var debrisMats = [MATS.steel, MATS.gunmetal, MATS.tanDark, MATS.amber, MATS.threat];
    for (var db = 0; db < 42; db++) {
      var dGeo = (db % 3 === 0)
        ? new THREE.BoxGeometry(0.24, 0.06, 0.16)
        : (db % 3 === 1)
          ? new THREE.TetrahedronGeometry(0.13, 0)
          : new THREE.CylinderGeometry(0.03, 0.05, 0.34, 6);
      var shard = makeMesh(dGeo, debrisMats[db % debrisMats.length], false, false);
      impactBurstGroup.add(shard);
      var dDir = new THREE.Vector3(
        Math.sin(db * 1.73 + 0.3) * Math.cos(db * 0.91),
        Math.cos(db * 1.37) * 0.85,
        Math.sin(db * 2.41) * Math.sin(db * 1.13)
      ).normalize();
      impactDebris.push({
        mesh: shard,
        dir: dDir,
        speed: 2.8 + (db % 5) * 0.85,
        spin: 3.0 + (db % 4) * 1.8
      });
    }
    interceptHeroGroup.add(impactBurstGroup);

    return {
      root: world,
      skyUniforms: skyUniforms,
      sunHalo: sunHalo,
      desertEnvGroup: desertEnvGroup,
      batteryGroup: batteryGroup,
      batBeamPivot: batBeamPivot,
      uplinkRings: uplinkRings,
      batThreat: batThreat,
      radarHeroGroup: radarHeroGroup,
      rhShroud: rhShroud,
      rhBeamPivot: rhBeamPivot,
      twtAnchor: twtAnchor,
      ecsHeroGroup: ecsHeroGroup,
      ecsDoor: ecsDoor,
      ppiSweepPivot: ppiSweepPivot,
      launcherHeroGroup: launcherHeroGroup,
      lhTurret: lhTurret,
      lhBoom: lhBoom,
      lhRams: lhRams,
      frangibleCap: frangibleCap,
      launchMissile: launchMissile,
      missileHeroGroup: missileHeroGroup,
      heroMissile: heroMissile,
      interceptHeroGroup: interceptHeroGroup,
      chaseMissile: chaseMissile,
      acmJets: acmJets,
      targetWarhead: targetWarhead,
      impactBurstGroup: impactBurstGroup,
      impactCore: impactCore,
      impactLobes: impactLobes,
      impactShockRing: impactShockRing,
      impactShockRing2: impactShockRing2,
      impactDebris: impactDebris
    };
  }

  // ============================================================================
  // 6. SAFE-FRAMED CAMERA ANCHORS & 3D LEADER-LINE CALLOUTS
  // ============================================================================
  function getSceneCamera(idx, localT, kin) {
    switch (idx) {
      case 0: // 1: intro_wide (all 3 vehicles + 42ft mast well inside safe zone)
        return {
          pos: [lerp(-18, -14, localT), 11.5, lerp(32.5, 30.5, localT)],
          look: [0, 3.0, -2.5], fov: 42
        };
      case 1: // 2: radar_sweep
        return {
          pos: [lerp(-8.0, 8.0, localT), 5.8, 15.0],
          look: [0, 2.3, 0.4], fov: 36
        };
      case 2: // 3: radar_cutaway (split top viewport, 3/4 view showing T/R grid + Dual TWTs)
        return {
          pos: [lerp(6.0, 7.4, localT), 4.8, 11.4],
          look: [0.3, 3.1, 0.1], fov: 37
        };
      case 3: // 4: threat_acquire
        return {
          pos: [-13.5, 6.0, 26.0],
          look: [0, lerp(4.2, 6.5, localT), -3.5], fov: 42
        };
      case 4: // 5: ecs_cutaway (split top viewport)
        return {
          pos: [lerp(8.6, 7.6, localT), 4.0, 8.2],
          look: [-0.2, 2.0, -0.3], fov: 36
        };
      case 5: // 6: datalink_uplink (M903 launcher kept well clear of right-side LINK meter)
        return {
          pos: [lerp(-4.5, 6.5, localT), 11.0, 30.0],
          look: [2.0, 3.2, -2.8], fov: 42
        };
      case 6: // 7: launcher_elevate (outrigger jacks well above bottom HUD)
        return {
          pos: [lerp(11.5, 9.2, localT), 5.6, 13.8],
          look: [0, 2.2, 0.3], fov: 38
        };
      case 7: // 8: canister_launch (tracks missile ascent so nosecone & cover stay well below subtitle bar)
        return {
          pos: [13.8, 5.6, 19.6],
          look: [0.4, lerp(2.6, 5.8, kin.launchProg), lerp(0.8, 3.5, kin.launchProg)], fov: 44
        };
      case 8: // 9: missile_cutaway (full 5.2m missile fits with wide side margins)
        return {
          pos: [0.0, 3.0, 11.4],
          look: [0.0, 2.5, 0.0], fov: 38
        };
      case 9: // 10: pulse2_ascent (high-alt sky, nosecone & plume clear of HUD)
        return {
          pos: [lerp(-6.5, -5.5, localT), 4.0, 12.2],
          look: [0, 2.1, 0], fov: 40
        };
      case 10: // 11: acm_hit_to_kill (split top viewport, nosecone & warhead clear of top HUD and split divider)
        return {
          pos: [11.5, 4.4, 18.0],
          look: [0, 2.6, 0], fov: 42
        };
      case 11: // 12: intercept_clear (36 km high-altitude kinetic impact)
        return {
          pos: [lerp(7.5, 9.8, localT), 5.2, 11.0],
          look: [0, 3.6, 0], fov: 40
        };
      default: // 13: end_card (battery nominal)
        return {
          pos: [lerp(-16, -13, localT), 11.2, 31.0],
          look: [0, 3.0, -2.5], fov: 42
        };
    }
  }

  function getSceneCallouts(idx, w, kin) {
    switch (idx) {
      case 0:
        return [
          { pos: [-5.8, 3.2, -2.0], label: 'AN/MPQ-65 RADAR', side: 'left' },
          { pos: [0.75, 8.2, -6.7], label: '42-FT AMG MAST', side: 'left' },
          { pos: [5.8, 3.2, -1.4], label: 'M903 LAUNCHER', side: 'right' }
        ];
      case 1:
        return [
          { pos: [0, 4.8, 1.1], label: 'IFF SUB-ARRAY', side: 'left' },
          { pos: [0, 3.5, 1.3], label: '120° C-BAND SCAN', side: 'right' }
        ];
      case 2:
        if (kin && kin.radarCutaway < 0.35) return [];
        var twtWp = new THREE.Vector3(0.9, 3.8, -0.3);
        if (w && w.twtAnchor) w.twtAnchor.getWorldPosition(twtWp);
        return [
          { pos: [-0.2, 4.1, 0.95], label: '5,000+ T/R ELEMENTS', side: 'left' },
          { pos: [twtWp.x, twtWp.y, twtWp.z], label: 'DUAL TWT WAVEGUIDE', side: 'right' }
        ];
      case 3:
        return [
          { pos: [-5.8, 3.2, -2.0], label: 'C-BAND TRACK LOCK', side: 'left' },
          { pos: [2.2, 9.0, -6.0], label: 'BALLISTIC RV THREAT', side: 'right' }
        ];
      case 4:
        return [
          { pos: [-0.25, 2.55, 0.75], label: 'TCO RADAR SCOPE', side: 'left' },
          { pos: [-0.65, 2.25, -1.55], label: 'WCC COMPUTER RACK', side: 'right' }
        ];
      case 5:
        return [
          { pos: [0.75, 8.3, -6.7], label: 'VHF DATA LINK', side: 'left' },
          { pos: [5.8, 3.4, -1.4], label: 'M903 LAUNCH AUTH', side: 'left', dy: 55 }
        ];
      case 6:
        return [
          { pos: [0, 3.2, 1.5], label: '12 PAC-3 MSE PODS', side: 'left' },
          { pos: [0, 2.0, 0.8], label: '38° HYDRAULIC RAMS', side: 'right' }
        ];
      case 7:
        var mMotorWp = new THREE.Vector3(-0.8, 4.2, 3.6);
        var fCapWp = new THREE.Vector3(-0.8, 2.4, 4.2);
        if (w && w.launchMissile && w.launchMissile.root) {
          mMotorWp.set(0, -0.75, 0);
          w.launchMissile.root.localToWorld(mMotorWp);
        }
        if (w && w.frangibleCap) {
          w.frangibleCap.getWorldPosition(fCapWp);
        }
        return [
          { pos: [mMotorWp.x, mMotorWp.y, mMotorWp.z], label: 'PULSE-1 MOTOR', side: 'left' },
          { pos: [fCapWp.x, fCapWp.y, fCapWp.z], label: 'FRANGIBLE COVER', side: 'right' }
        ];
      case 8:
        return [
          { pos: [2.25, 2.65, 0], label: 'KA-BAND SEEKER', side: 'right', dy: -115 },
          { pos: [1.63, 2.92, 0], label: '180 ACM THRUSTERS', side: 'left', dy: -120 },
          { pos: [-0.5, 2.6, 0], label: 'DUAL-PULSE GRAIN', side: 'left', dy: 80 }
        ];
      case 9:
        return [
          { pos: [0, 4.2, 0], label: 'MACH 5.2 SUSTAIN', side: 'left' },
          { pos: [0, 1.4, 0], label: 'PULSE-2 PLUME', side: 'right' }
        ];
      case 10:
        return [
          { pos: [-0.32, 3.15, 0], label: '180 ACM PULSE RING', side: 'left' },
          { pos: [0.2, 5.0, 0], label: 'HIT-TO-KILL RV', side: 'right' }
        ];
      case 11:
        return [
          { pos: [0.0, 3.8, 0.0], label: '36 KM KINETIC IMPACT', side: 'right' },
          { pos: [-1.4, 3.2, 0.0], label: 'ZERO-WARHEAD KILL', side: 'left' }
        ];
      default:
        return [
          { pos: [-5.8, 3.2, -2.0], label: 'RADAR ONLINE', side: 'left' },
          { pos: [0.75, 8.2, -6.7], label: 'ECS LOCKED', side: 'left' },
          { pos: [5.8, 3.2, -1.4], label: 'LAUNCHER READY', side: 'right' }
        ];
    }
  }

  // ============================================================================
  // 7. MAIN REACT + THREE.JS STAGE COMPONENT
  // ============================================================================
  window.Stage3DApp = function ({ timeSec }) {
    var t = clamp(Number(timeSec) || 0, 0, 60);
    var st = getSceneState(t);
    var sc = st.scene;
    var beatSync = getBeatSyncState(t);
    var kin = getKinematics(t);

    var mountRef = React.useRef(null);
    var glRef = React.useRef(null);

    React.useEffect(function () {
      var mount = mountRef.current;
      if (!mount) return;

      var renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
      renderer.setSize(1080, 1920);
      renderer.setPixelRatio(1);
      renderer.setClearColor(0xC98B5A, 1);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.05;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      mount.innerHTML = '';
      mount.appendChild(renderer.domElement);

      var scene = new THREE.Scene();
      var fog = new THREE.Fog(0xC98B5A, 55, 175);
      scene.fog = fog;

      // Golden-Hour Atmospheric Lighting
      var hemi = new THREE.HemisphereLight(0x6E93C4, 0x8C6D46, 0.95);
      scene.add(hemi);

      var sunKey = new THREE.DirectionalLight(0xFFD29D, 3.0);
      sunKey.position.set(38, 16, 26);
      sunKey.castShadow = true;
      sunKey.shadow.mapSize.set(2048, 2048);
      sunKey.shadow.camera.near = 2;
      sunKey.shadow.camera.far = 110;
      sunKey.shadow.camera.left = -28;
      sunKey.shadow.camera.right = 28;
      sunKey.shadow.camera.top = 28;
      sunKey.shadow.camera.bottom = -28;
      sunKey.shadow.bias = -0.0005;
      scene.add(sunKey);

      var desertBounce = new THREE.DirectionalLight(0xE2A76F, 0.65);
      desertBounce.position.set(-24, 6, -18);
      scene.add(desertBounce);

      var camera = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.25, 800);
      var microCam = new THREE.PerspectiveCamera(30, 1080 / 840, 0.25, 800);

      var w = buildWorld();
      scene.add(w.root);

      glRef.current = { renderer: renderer, scene: scene, fog: fog, camera: camera, microCam: microCam, world: w };
      return function () {
        renderer.dispose();
        glRef.current = null;
      };
    }, []);

    var projectedCallouts = [];
    var splitFactor = sc.split ? cubicInOut(clamp(st.localT / 0.10, 0, 1)) * (1.0 - cubicInOut(clamp((st.localT - 0.90) / 0.10, 0, 1))) : 0.0;
    var topVpH = Math.round(lerp(1920, 1080, splitFactor));

    if (glRef.current) {
      var gl = glRef.current;
      var w = gl.world;
      var cam = gl.camera;
      var microCam = gl.microCam;

      var idx = st.idx;
      var isHighAlt = (idx === 9 || idx === 10 || idx === 11);

      // Switch atmosphere between Desert Test-Range & 36km Stratosphere
      w.desertEnvGroup.visible = !isHighAlt;
      w.sunHalo.visible = !isHighAlt;
      if (isHighAlt) {
        w.skyUniforms.uTopColor.value.setHex(0x060D20);
        w.skyUniforms.uMidColor.value.setHex(0x132852);
        w.skyUniforms.uHorizonColor.value.setHex(0x2D4F85);
        gl.fog.color.setHex(0x132852);
      } else {
        w.skyUniforms.uTopColor.value.setHex(0x2A4B7C);
        w.skyUniforms.uMidColor.value.setHex(0x7A94B5);
        w.skyUniforms.uHorizonColor.value.setHex(0xC98B5A);
        gl.fog.color.setHex(0xC98B5A);
      }

      w.batteryGroup.visible = (idx === 0 || idx === 3 || idx === 5 || idx === 12);
      w.radarHeroGroup.visible = (idx === 1 || idx === 2);
      w.ecsHeroGroup.visible = (idx === 4);
      w.launcherHeroGroup.visible = (idx === 6 || idx === 7);
      w.missileHeroGroup.visible = (idx === 8);
      w.interceptHeroGroup.visible = isHighAlt;

      // 1. Battery Diorama Kinematics
      w.batBeamPivot.rotation.y = kin.radarBeamAngle;
      for (var u = 0; u < w.uplinkRings.length; u++) {
        var ringP = ((t * 1.4 + u * 0.2) % 1.0);
        w.uplinkRings[u].visible = (idx === 5);
        w.uplinkRings[u].position.set(
          lerp(0.75, 5.8, ringP),
          lerp(8.3, 3.4, ringP),
          lerp(-6.7, -1.4, ringP)
        );
        w.uplinkRings[u].lookAt(5.8, 3.4, -1.4);
      }
      if (idx === 3) {
        w.batThreat.visible = true;
        w.batThreat.position.set(lerp(11, 2.2, st.localT), lerp(13.5, 9.0, st.localT), lerp(-20, -6, st.localT));
        w.batThreat.lookAt(0, 0, 0);
      } else {
        w.batThreat.visible = false;
      }

      // 2. Isolated Radar Hero (Scenes 2 & 3)
      w.rhShroud.position.x = kin.radarCutaway * 3.8;
      w.rhBeamPivot.rotation.y = kin.radarBeamAngle * 0.65;

      // 3. Isolated ECS Cutaway (Scene 5)
      w.ecsDoor.position.x = 1.35 + kin.ecsCutaway * 2.4;
      w.ecsDoor.position.z = -kin.ecsCutaway * 1.6;
      w.ppiSweepPivot.rotation.x = -t * 3.2;

      // 4. Isolated M903 Launcher (Scenes 7 & 8)
      w.lhTurret.rotation.y = (kin.launcherAzimuthDeg * Math.PI) / 180;
      w.lhBoom.rotation.x = -(kin.launcherElevDeg * Math.PI) / 180;
      w.lhRams.rotation.x = -((90 - kin.launcherElevDeg) * 0.35 * Math.PI) / 180;
      if (idx === 7) {
        w.frangibleCap.position.z = 4.35 + kin.launchProg * 3.8;
        w.frangibleCap.position.y = 1.63 + kin.launchProg * 1.2;
        w.launchMissile.root.position.z = 1.70 + kin.launchProg * 5.2;
        w.launchMissile.plume.visible = kin.launchProg > 0.02;
      } else {
        w.frangibleCap.position.set(-0.81, 1.63, 4.35);
        w.launchMissile.root.position.set(-0.81, 1.63, 1.70);
        w.launchMissile.plume.visible = false;
      }

      // 5. Isolated PAC-3 MSE Cutaway (Scene 9)
      w.heroMissile.bodyLeft.position.z = -kin.missileCutaway * 0.55;
      w.heroMissile.bodyRight.position.z = kin.missileCutaway * 0.55;
      w.heroMissile.root.rotation.x = Math.sin(t * 1.4) * 0.10;

      // 6. High-Altitude Ascent, Hit-to-Kill & 36km Impact (Scenes 10, 11, 12)
      if (idx === 9) {
        w.chaseMissile.root.visible = true;
        w.chaseMissile.root.position.set(0, 2.8 + Math.sin(t * 4.5) * 0.10, 0);
        w.chaseMissile.root.rotation.set(0.20, t * 1.8, -0.30);
        w.chaseMissile.plume.visible = true;
        w.targetWarhead.visible = false;
        w.impactBurstGroup.visible = false;
        for (var j0 = 0; j0 < w.acmJets.length; j0++) w.acmJets[j0].visible = false;
      } else if (idx === 10) {
        var snapU = smoothstep(0.15, 0.85, st.localT);
        w.chaseMissile.root.visible = true;
        w.chaseMissile.root.position.set(lerp(-0.55, 0.0, snapU), lerp(1.6, 2.7, snapU), 0);
        w.chaseMissile.root.rotation.set(0, t * 2.2, lerp(-0.28, 0.0, snapU));
        w.chaseMissile.plume.visible = true;
        w.targetWarhead.visible = true;
        w.targetWarhead.position.set(0, lerp(5.1, 4.3, snapU), 0);
        w.impactBurstGroup.visible = false;
        for (var j1 = 0; j1 < w.acmJets.length; j1++) {
          w.acmJets[j1].visible = ((Math.floor(t * 18) + j1) % 3 === 0);
        }
      } else if (idx === 11) {
        w.chaseMissile.root.visible = false;
        w.targetWarhead.visible = false;
        for (var j2 = 0; j2 < w.acmJets.length; j2++) w.acmJets[j2].visible = false;

        w.impactBurstGroup.visible = true;
        var impU = smoothstep(0.0, 0.95, st.localT);
        w.impactCore.scale.setScalar(lerp(1.4, 0.12, impU));
        w.impactCore.rotation.set(t * 5.0, t * 3.5, 0);
        for (var lb = 0; lb < w.impactLobes.length; lb++) {
          var lObj = w.impactLobes[lb];
          lObj.mesh.position.copy(lObj.dir).multiplyScalar(0.35 + impU * 1.9);
          lObj.mesh.scale.setScalar(lerp(0.85, 1.55, impU));
          lObj.mesh.rotation.set(t * 1.2 + lb, t * 0.9, lb);
          lObj.mesh.material.opacity = lerp(0.82, 0.0, impU);
        }
        w.impactShockRing.scale.setScalar(lerp(0.55, 3.4, impU));
        w.impactShockRing.material.opacity = lerp(0.95, 0.0, impU);
        w.impactShockRing2.scale.setScalar(lerp(0.45, 2.9, impU));
        w.impactShockRing2.material.opacity = lerp(0.90, 0.0, impU);
        for (var db = 0; db < w.impactDebris.length; db++) {
          var dObj = w.impactDebris[db];
          dObj.mesh.position.copy(dObj.dir).multiplyScalar(0.25 + impU * dObj.speed);
          dObj.mesh.rotation.set(t * dObj.spin + db, t * (dObj.spin * 0.7), db);
          dObj.mesh.scale.setScalar(lerp(1.25, 0.45, impU));
        }
      }

      // Smooth Camera Interpolation only within same assembly
      var cCur = getSceneCamera(idx, st.localT, kin);
      var cPrev = idx > 0 ? getSceneCamera(idx - 1, 1.0, kin) : cCur;
      cam.position.set(
        lerp(cPrev.pos[0], cCur.pos[0], st.blend),
        lerp(cPrev.pos[1], cCur.pos[1], st.blend),
        lerp(cPrev.pos[2], cCur.pos[2], st.blend)
      );
      cam.lookAt(
        lerp(cPrev.look[0], cCur.look[0], st.blend),
        lerp(cPrev.look[1], cCur.look[1], st.blend),
        lerp(cPrev.look[2], cCur.look[2], st.blend)
      );
      cam.fov = lerp(cPrev.fov, cCur.fov, st.blend);
      cam.aspect = 1080 / topVpH;
      cam.updateProjectionMatrix();
      cam.updateMatrixWorld();

      var renderer = gl.renderer;
      renderer.setScissorTest(true);
      renderer.setViewport(0, 1920 - topVpH, 1080, topVpH);
      renderer.setScissor(0, 1920 - topVpH, 1080, topVpH);
      renderer.render(gl.scene, cam);

      // Render Split-Screen Micro/Macro Cutaway Viewport (optical center shifted into upper unobstructed safe zone above bottom HUD)
      if (splitFactor > 0.02) {
        var botH = 1920 - topVpH;
        if (botH > 10) {
          if (idx === 2) { // Radar Dual TWT + T/R Macro (bounded above y=1460)
            microCam.fov = 38;
            microCam.position.set(19.5, 4.2, 23.0);
            microCam.lookAt(0.5, 2.50, 0.0);
          } else if (idx === 4) { // ECS TCO Console & WCC Rack Macro (bounded above y=1460)
            microCam.fov = 38;
            microCam.position.set(15.8, 3.1, 15.8);
            microCam.lookAt(0.2, 1.85, -0.2);
          } else if (idx === 8) { // Missile Ka-Band Seeker & 180 ACM Ring Macro (+X side!)
            microCam.fov = 30;
            microCam.position.set(1.65, 2.9, 5.2);
            microCam.lookAt(1.65, 2.55, 0.0);
          } else { // Scene 11: 180-Thruster ACM Ring Macro (clear of badge & bottom HUD)
            microCam.fov = 40;
            microCam.position.set(21.5, 3.2, 28.0);
            microCam.lookAt(0, 1.90, 0);
          }
          microCam.aspect = 1080 / botH;
          microCam.setViewOffset(1080, botH, 0, Math.round(botH * 0.24), 1080, botH);
          microCam.updateProjectionMatrix();
          renderer.setViewport(0, 0, 1080, botH);
          renderer.setScissor(0, 0, 1080, botH);
          renderer.render(gl.scene, microCam);
        }
      }
      renderer.setScissorTest(false);

      // Project 3D Leader-Line Callouts
      var rawCallouts = getSceneCallouts(idx, w, kin);
      var maxBy = splitFactor > 0.5 ? (topVpH - 58) : 1402;
      for (var ci = 0; ci < rawCallouts.length; ci++) {
        var co = rawCallouts[ci];
        var v = new THREE.Vector3(co.pos[0], co.pos[1], co.pos[2]);
        v.project(cam);
        var sx = (v.x * 0.5 + 0.5) * 1080;
        var sy = (-v.y * 0.5 + 0.5) * topVpH;
        if (sx >= 40 && sx <= 1040 && sy >= 360 && sy <= (splitFactor > 0.5 ? topVpH - 30 : 1470)) {
          var estW = co.label.length * 12.6 + 32;
          var maxBx = 880 - estW;
          var bx = co.side === 'right'
            ? clamp(sx + 70, 48, maxBx)
            : clamp(sx - 70 - estW, 48, maxBx);
          var by = clamp(sy + (co.dy !== undefined ? co.dy : -56), 376, maxBy);
          var txLine = co.side === 'right' ? bx : bx + estW;
          projectedCallouts.push({
            label: co.label, ax: sx, ay: sy, bx: bx, by: by,
            tx: txLine, ty: by + 18, estW: estW, side: co.side
          });
        }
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
    // 8. BESPOKE RETRO-TECHNICAL PATRIOT AIR DEFENSE HUD (1080x1920)
    // ============================================================================
    var meterVal = 0;
    if (sc.meterLabel === 'SEARCH' || sc.meterLabel === 'BEAM') meterVal = Math.round(Math.abs(kin.radarSweepDeg) * 2);
    else if (sc.meterLabel === 'PWR') meterVal = 240;
    else if (sc.meterLabel === 'RANGE') meterVal = Math.round(kin.threatRangeKm);
    else if (sc.meterLabel === 'SOLVE') meterVal = Math.round(lerp(42, 100, st.localT));
    else if (sc.meterLabel === 'LINK') meterVal = 480;
    else if (sc.meterLabel === 'ELEV') meterVal = Math.round(kin.launcherElevDeg);
    else if (sc.meterLabel === 'MACH') meterVal = Number(kin.mach.toFixed(1));
    else if (sc.meterLabel === 'SEEK') meterVal = 35;
    else if (sc.meterLabel === 'KE') meterVal = kin.kineticMj;
    else if (sc.meterLabel === 'ALT') meterVal = Math.round(kin.altKm);
    else meterVal = 100;

    var meterPct = clamp(meterVal / sc.meterMax, 0, 1);
    var forceBarHeight = Math.round(lerp(860, 480, splitFactor));

    return e('div', {
      style: {
        width: 1080, height: 1920, position: 'relative', overflow: 'hidden',
        background: '#12151B', fontFamily: '"Inter", "Segoe UI", sans-serif', userSelect: 'none'
      }
    },
      e('div', {
        ref: mountRef,
        style: {
          width: 1080, height: 1920, position: 'absolute', inset: 0,
          filter: beatSync.motionBlurPx > 0.2 ? ('blur(' + beatSync.motionBlurPx.toFixed(1) + 'px)') : 'none'
        }
      }),

      splitFactor > 0.01 && e('div', {
        style: {
          position: 'absolute', left: 0, right: 0, top: topVpH - 2, height: 4,
          background: '#F5B727', boxShadow: '0 0 12px rgba(245,183,39,0.55)',
          opacity: splitFactor, zIndex: 15
        }
      }),

      splitFactor > 0.5 && e('div', {
        style: {
          position: 'absolute', left: 48, top: topVpH + 18, zIndex: 25,
          background: '#080A0E', border: '2px solid #38BDF8',
          color: '#38BDF8', padding: '8px 16px', fontSize: 18,
          fontWeight: 900, letterSpacing: '0.08em'
        }
      }, sc.splitLabel),

      sc.isEnding && e('div', {
        style: {
          position: 'absolute', left: '50%', bottom: 280, transform: 'translateX(-50%)',
          zIndex: 30, background: '#080A0E', border: '2px solid #10B981',
          color: '#10B981', padding: '12px 26px', fontSize: 22,
          fontWeight: 900, letterSpacing: '0.12em', whiteSpace: 'nowrap'
        }
      }, 'SYSTEM LOCKED • AIRSPACE SECURED'),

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

      e('div', {
        style: {
          position: 'absolute', left: 48, top: 56, zIndex: 30,
          background: '#080A0E',
          border: '2px solid #F5B727',
          color: '#F5B727',
          padding: '10px 18px', fontSize: 20, fontWeight: 900, letterSpacing: '0.10em'
        }
      }, 'MIM-104 PATRIOT • ' + (sc.isEnding ? 'SYSTEM LOCKED' : sc.split ? 'MICRO CUTAWAY' : '3D TELEMETRY')),

      e('div', {
        style: {
          position: 'absolute', right: 48, top: 56, zIndex: 30,
          background: '#080A0E', border: '2px solid #2E3442',
          color: '#94A3B8', padding: '10px 18px', fontSize: 20,
          fontWeight: 800, letterSpacing: '0.08em', fontVariantNumeric: 'tabular-nums'
        }
      }, String(sc.id).padStart(2, '0') + ' / 13'),

      e('div', {
        style: {
          position: 'absolute', left: '50%', top: 126, transform: 'translateX(-50%)',
          width: 940, zIndex: 30, textAlign: 'center'
        }
      },
        e('div', {
          style: {
            background: '#080A0E', border: '2px solid #FFFFFF',
            padding: '16px 24px', fontSize: 42, fontWeight: 900,
            letterSpacing: '0.05em', color: '#FFFFFF', lineHeight: 1.1, whiteSpace: 'nowrap'
          }
        },
          sc.headline.map(function (word, wi) {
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

      e('div', {
        style: {
          position: 'absolute', right: 20, top: 400, width: 96, height: forceBarHeight,
          zIndex: 25, display: 'flex', flexDirection: 'column', alignItems: 'center'
        }
      },
        e('div', {
          style: { fontSize: 14, fontWeight: 900, color: '#F5B727', letterSpacing: '0.08em', marginBottom: 8 }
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
              background: (sc.meterLabel === 'MACH' || sc.meterLabel === 'KE') ? '#FF6B2B' : '#F5B727'
            }
          })
        ),
        e('div', {
          style: { fontSize: 15, fontWeight: 800, color: '#FFFFFF', marginTop: 8, fontVariantNumeric: 'tabular-nums' }
        }, meterVal + ' ' + sc.meterUnit)
      ),

      e('div', {
        style: {
          position: 'absolute', left: 48, right: 48, bottom: 130,
          display: 'flex', justifyContent: 'space-between', gap: 24, zIndex: 30
        }
      },
        e('div', {
          style: { flex: 1, background: '#080A0E', border: '2px solid #FFFFFF', padding: '18px 24px' }
        },
          e('div', { style: { fontSize: 17, fontWeight: 800, color: '#94A3B8', letterSpacing: '0.1em' } },
            'PAC-3 MSE / SEEKER'),
          e('div', { style: { fontSize: 40, fontWeight: 900, color: '#F5B727', marginTop: 4, fontVariantNumeric: 'tabular-nums' } },
            'MACH ' + kin.mach.toFixed(1) + ' ',
            e('span', { style: { fontSize: 22, color: '#38BDF8', marginLeft: 10 } },
              kin.seekerFreqGhz.toFixed(1) + ' GHZ')
          )
        ),
        e('div', {
          style: { flex: 1, background: '#080A0E', border: '2px solid #FFFFFF', padding: '18px 24px', textAlign: 'right' }
        },
          e('div', { style: { fontSize: 17, fontWeight: 800, color: '#94A3B8', letterSpacing: '0.1em' } },
            'ELEVATION / ALTITUDE'),
          e('div', { style: { fontSize: 40, fontWeight: 900, color: '#38BDF8', marginTop: 4, fontVariantNumeric: 'tabular-nums' } },
            kin.launcherElevDeg.toFixed(0) + '° ',
            e('span', { style: { fontSize: 22, color: '#FFFFFF', marginLeft: 10 } },
              kin.altKm.toFixed(1) + ' KM')
          )
        )
      )
    );
  };
})();
