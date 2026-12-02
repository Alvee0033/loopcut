/**
 * How a Helicopter Works — Bell 407GXi & Rolls-Royce M250-C47 Turboshaft
 * Retro-Technical Cel-Shaded 3D Engineering Studio (60.0s • 12 Scenes • 1080x1920)
 * Three.js r158 + React 18 UMD
 */
(function () {
  'use strict';

  window.TOTAL_DURATION = 60.0;
  var e = React.createElement;

  // ============================================================================
  // 1. MATH, EASING & KINEMATIC HELPERS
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

  var HELI_SCORE = window.HELI_SCORE || {};
  var BPM = HELI_SCORE.BPM || 128;
  var BEAT_SEC = HELI_SCORE.BEAT_SEC || (60.0 / BPM);
  var BAR_SEC = HELI_SCORE.BAR_SEC || (BEAT_SEC * 4.0);
  var SCORE = HELI_SCORE.SCORE || [];
  var SCENES = HELI_SCORE.SCENES || [];

  function getBeatSyncState(t) {
    var beatIdx = Math.floor(t / BEAT_SEC);
    var beatPhase = (t % BEAT_SEC) / BEAT_SEC;
    var beatPulse = Math.exp(-6.5 * beatPhase);
    var motionBlurPx = 0;
    for (var i = 0; i < SCORE.length; i++) {
      var ev = SCORE[i];
      if (ev.motionBlur) {
        var dt = Math.abs(t - ev.t);
        if (dt <= 0.032) {
          var blurAmt = 3.2 * (1.0 - dt / 0.032);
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

    // Beat-synced camera transition blend at scene entry (exactly 1 beat = 0.46875s cubicInOut)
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

  // ============================================================================
  // 3. CONTINUOUS KINEMATICS & TELEMETRY SIMULATOR
  // ============================================================================
  // Exact angular velocity ω_mr(t) integrated smoothly so phase never jumps
  function getKinematics(t) {
    t = clamp(t, 0, 60);

    // Compute rotor RPM (0 -> 413 in Scene 1, 413 thereafter)
    var rpmFactor = t < 3.4 ? smoothstep(0.15, 3.4, t) : 1.0;
    var rotorRpm = 413.0 * rpmFactor;
    var tailDisabled = (t >= 31.875 && t < 35.625); // Scene 8
    var tailRpm = tailDisabled ? 0 : 2395.0 * rpmFactor;

    var dt = 0.05;
    var phaseMr = 0;
    var phaseTr = 0;
    var steps = Math.floor(t / dt);
    var rem = t - steps * dt;

    function omegaAt(tau) {
      var rf = tau < 3.4 ? smoothstep(0.15, 3.4, tau) : 1.0;
      var baseOmega = 43.25 * rf;
      var isSlow = (tau >= 7.500 && tau < 28.125) || (tau >= 31.875 && tau < 52.500);
      var slowScale = isSlow ? 0.018 : 1.0;
      return baseOmega * slowScale;
    }

    function tailOmegaAt(tau) {
      if (tau >= 31.875 && tau < 35.625) return 0;
      return omegaAt(tau) * 5.80;
    }

    for (var s = 0; s < steps; s++) {
      var midT = (s + 0.5) * dt;
      phaseMr += omegaAt(midT) * dt;
      phaseTr += tailOmegaAt(midT) * dt;
    }
    phaseMr += omegaAt(t - rem * 0.5) * rem;
    phaseTr += tailOmegaAt(t - rem * 0.5) * rem;

    // Collective pitch θ0 (degrees) - C1 continuous across all 13 beat-locked scenes
    var collective = 8.5;
    if (t < 3.750) {
      collective = lerp(2.0, 6.2, smoothstep(0.4, 3.5, t));
    } else if (t < 7.500) {
      collective = lerp(6.2, 8.5, smoothstep(3.75, 5.625, t));
    } else if (t < 16.875) {
      collective = 8.5;
    } else if (t < 22.500) {
      // Scene 5: Collective Lever Pull (2.0° -> 14.0° -> 8.5°)
      if (t < 17.50) {
        collective = lerp(8.5, 2.0, smoothstep(16.875, 17.50, t));
      } else if (t < 21.5625) {
        collective = lerp(2.0, 14.0, smoothstep(17.50, 21.5625, t));
      } else {
        collective = lerp(14.0, 8.5, smoothstep(21.5625, 22.500, t));
      }
    } else if (t < 28.125) {
      collective = 8.5;
    } else if (t < 31.875) {
      var p7c = smoothstep(28.125, 29.0, t) * (1 - smoothstep(31.0, 31.875, t));
      collective = lerp(8.5, 10.5, p7c);
    } else if (t < 52.500) {
      collective = 8.5;
    } else if (t < 56.250) {
      collective = lerp(8.5, 12.5, smoothstep(52.500, 55.500, t));
    } else {
      collective = 12.5;
    }

    // Cyclic tilt (degrees, nose-down forward tilt)
    var cyclicTilt = 0;
    if (t >= 22.500 && t < 28.125) {
      cyclicTilt = 7.0 * smoothstep(22.7, 23.9, t) * (1 - smoothstep(26.8, 28.0, t));
    } else if (t >= 28.125 && t < 31.875) {
      cyclicTilt = 7.0 * smoothstep(28.2, 29.1, t) * (1 - smoothstep(30.9, 31.8, t));
    } else if (t >= 52.500 && t < 56.250) {
      cyclicTilt = 3.5 * smoothstep(52.7, 54.0, t) * (1 - smoothstep(55.3, 56.2, t));
    }

    // Tail pedal input (-1..+1) for Scene 9 & 12
    var pedalInput = 0;
    if (t >= 35.625 && t < 41.250) {
      pedalInput = Math.sin(((t - 35.625) / 5.625) * Math.PI * 2.0) * 0.85;
    } else if (t >= 52.500 && t < 56.250) {
      pedalInput = 0.45 * smoothstep(52.5, 54.0, t);
    } else {
      pedalInput = 0.35;
    }

    // Fuselage altitude
    var hoverY = 0;
    if (t >= 3.750 && t < 7.500) {
      hoverY = lerp(0, 0.8, smoothstep(3.85, 5.8, t));
    } else if (t >= 7.500 && t < 28.125) {
      hoverY = 0.8;
    } else if (t >= 28.125 && t < 31.875) {
      var p7h = smoothstep(28.125, 29.0, t) * (1 - smoothstep(31.0, 31.875, t));
      hoverY = lerp(0.8, 0.95, p7h);
    } else if (t >= 31.875 && t < 52.500) {
      hoverY = 0.8;
    } else if (t >= 52.500 && t < 56.250) {
      hoverY = lerp(0.8, 1.55, smoothstep(52.6, 56.0, t));
    } else if (t >= 56.250) {
      hoverY = lerp(1.55, 1.75, smoothstep(56.25, 58.5, t));
    }

    var fusePitch = 0;
    if (t >= 28.125 && t < 31.875) {
      fusePitch = -7.0 * Math.PI / 180 * smoothstep(28.2, 29.1, t) * (1 - smoothstep(31.0, 31.8, t));
    } else if (t >= 52.500) {
      fusePitch = 2.0 * Math.PI / 180 * smoothstep(52.8, 56.25, t);
    }

    // Scene 8: Newton's torque uncompensated yaw spin
    var yawSpin = 0;
    if (t >= 31.875 && t < 35.625) {
      var u8 = smoothstep(32.0, 35.4, t);
      yawSpin = u8 * u8 * 2.8;
    }

    // Lift calculation (kg)
    var liftKg = 0;
    if (t < 3.750) {
      liftKg = Math.round(420 * rpmFactor * (collective / 8.5));
    } else if (t < 7.500) {
      liftKg = Math.round(lerp(420, 2268, smoothstep(3.75, 5.8, t)));
    } else if (t < 16.875) {
      liftKg = 2268;
    } else if (t < 22.500) {
      if (t < 17.50) {
        liftKg = Math.round(lerp(2268, 0, smoothstep(16.875, 17.50, t)));
      } else if (t < 21.5625) {
        liftKg = Math.round(lerp(0, 2840, smoothstep(17.50, 21.5625, t)));
      } else {
        liftKg = Math.round(lerp(2840, 2268, smoothstep(21.5625, 22.500, t)));
      }
    } else if (t < 28.125) {
      liftKg = 2268;
    } else if (t < 31.875) {
      var p7l = smoothstep(28.125, 29.0, t) * (1 - smoothstep(31.0, 31.875, t));
      liftKg = Math.round(lerp(2268, 2380, p7l));
    } else if (t < 52.500) {
      liftKg = 2268;
    } else if (t < 56.250) {
      liftKg = Math.round(lerp(2268, 2610, smoothstep(52.5, 55.5, t)));
    } else {
      liftKg = 2610;
    }

    var gridScrollX = 0;
    if (t >= 28.125 && t < 31.875) {
      gridScrollX = (t - 28.125) * 14.0 * smoothstep(28.125, 29.0, t);
    } else if (t >= 52.500) {
      gridScrollX = (t - 52.500) * 6.0 * smoothstep(52.5, 54.0, t);
    }

    return {
      rotorRpm: rotorRpm,
      tailRpm: tailRpm,
      phaseMr: phaseMr,
      phaseTr: phaseTr,
      phaseEngOut: phaseMr * 15.295,
      phaseBevelRing: -phaseMr * 4.471,
      phasePlanetRel: phaseMr * 4.377,
      phaseN1: phaseMr * 123.5,
      phaseN2: phaseMr * 77.9,
      collective: collective,
      cyclicTilt: cyclicTilt,
      pedalInput: pedalInput,
      hoverY: hoverY,
      fusePitch: fusePitch,
      yawSpin: yawSpin,
      liftKg: liftKg,
      torqueNm: Math.round(10405 * rpmFactor),
      tailThrustN: tailDisabled ? 0 : Math.round(1601 * rpmFactor * (0.85 + 0.15 * pedalInput)),
      mgtC: Math.round(lerp(520, 779, rpmFactor)),
      gridScrollX: gridScrollX
    };
  }

  // ============================================================================
  // 4. CEL-SHADING MATERIALS, OUTLINES & STUDIO GRID TEXTURES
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

    // Subtle tile fill
    ctx.fillStyle = '#222630';
    ctx.fillRect(4, 4, 248, 248);
    ctx.fillRect(260, 260, 248, 248);

    // 0.25m sub-grid lines
    ctx.strokeStyle = 'rgba(46, 52, 66, 0.45)';
    ctx.lineWidth = 1;
    for (var i = 0; i <= 512; i += 64) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 512); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(512, i); ctx.stroke();
    }

    // 1.0m major grid lines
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
  // 5. PROCEDURAL GEOMETRY BUILDERS (LOFTED FUSELAGE, AIRFOIL, GEARS)
  // ============================================================================
  function createAirfoilShape(chord, camberFrac, thicknessFrac) {
    var shape = new THREE.Shape();
    var steps = 24;
    // Upper surface from TE (x=0.5*c) to LE (x=-0.5*c)
    for (var i = 0; i <= steps; i++) {
      var u = 1 - i / steps; // 1 -> 0
      var yt = 5 * thicknessFrac * chord * (
        0.2969 * Math.sqrt(u) - 0.1260 * u - 0.3516 * u * u + 0.2843 * u * u * u - 0.1015 * u * u * u * u
      );
      var yc = camberFrac * chord * 4 * u * (1 - u);
      var px = (u - 0.35) * chord;
      var py = yc + yt;
      if (i === 0) shape.moveTo(px, py);
      else shape.lineTo(px, py);
    }
    // Lower surface from LE to TE
    for (var j = 1; j <= steps; j++) {
      var u2 = j / steps; // 0 -> 1
      var yt2 = 5 * thicknessFrac * chord * (
        0.2969 * Math.sqrt(u2) - 0.1260 * u2 - 0.3516 * u2 * u2 + 0.2843 * u2 * u2 * u2 - 0.1015 * u2 * u2 * u2 * u2
      );
      var yc2 = camberFrac * chord * 4 * u2 * (1 - u2);
      var px2 = (u2 - 0.35) * chord;
      var py2 = yc2 - yt2;
      shape.lineTo(px2, py2);
    }
    shape.closePath();
    return shape;
  }

  function createLoftedFuselageGeometry() {
    // Bell 407GXi sculpted teardrop fuselage stations along X (+X nose, -X aft)
    // Station: [x, yCenter, halfWidth, halfHeightTop, halfHeightBot]
    var stations = [
      [ 3.15, 0.72, 0.04, 0.04, 0.04],
      [ 2.95, 0.78, 0.32, 0.22, 0.18],
      [ 2.50, 0.96, 0.56, 0.44, 0.30],
      [ 1.75, 1.16, 0.68, 0.62, 0.44],
      [ 0.75, 1.24, 0.70, 0.68, 0.48],
      [-0.45, 1.28, 0.66, 0.68, 0.46],
      [-1.45, 1.38, 0.52, 0.58, 0.38],
      [-2.35, 1.46, 0.30, 0.34, 0.24],
      [-2.85, 1.50, 0.16, 0.16, 0.16]
    ];

    var segs = 20;
    var positions = [];
    var indices = [];

    for (var s = 0; s < stations.length; s++) {
      var st = stations[s];
      var x = st[0], yc = st[1], hw = st[2], ht = st[3], hb = st[4];
      for (var k = 0; k < segs; k++) {
        var ang = (k / segs) * Math.PI * 2;
        var ca = Math.cos(ang);
        var sa = Math.sin(ang);
        var y = yc + (sa >= 0 ? sa * ht : sa * hb);
        var z = ca * hw;
        positions.push(x, y, z);
      }
    }

    for (var s2 = 0; s2 < stations.length - 1; s2++) {
      for (var k2 = 0; k2 < segs; k2++) {
        var nextK = (k2 + 1) % segs;
        var a = s2 * segs + k2;
        var b = s2 * segs + nextK;
        var c = (s2 + 1) * segs + k2;
        var d = (s2 + 1) * segs + nextK;
        indices.push(a, b, c);
        indices.push(b, d, c);
      }
    }

    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  // Conformal wrap-around cockpit canopy shell (no jagged sphere intersection)
  function createConformalCanopyGeometry() {
    var stations = [
      [ 2.60, 0.94, 0.48, 0.38],
      [ 2.20, 1.08, 0.61, 0.54],
      [ 1.75, 1.16, 0.68, 0.62],
      [ 1.25, 1.21, 0.70, 0.66],
      [ 0.80, 1.24, 0.70, 0.68]
    ];
    var arcSegs = 16;
    var positions = [];
    var indices = [];
    var offset = 0.024;
    for (var s = 0; s < stations.length; s++) {
      var st = stations[s];
      var x = st[0], yc = st[1], hw = st[2] + offset, ht = st[3] + offset;
      for (var k = 0; k <= arcSegs; k++) {
        // Upper arc from +10 deg to +170 deg
        var ang = (0.06 + (k / arcSegs) * 0.88) * Math.PI;
        var y = yc + Math.sin(ang) * ht;
        var z = Math.cos(ang) * hw;
        positions.push(x, y, z);
      }
    }
    var stride = arcSegs + 1;
    for (var s2 = 0; s2 < stations.length - 1; s2++) {
      for (var k2 = 0; k2 < arcSegs; k2++) {
        var a = s2 * stride + k2;
        var b = s2 * stride + k2 + 1;
        var c = (s2 + 1) * stride + k2;
        var d = (s2 + 1) * stride + k2 + 1;
        indices.push(a, b, c);
        indices.push(b, d, c);
      }
    }
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  // Conformal fuselage racing stripe band
  function createConformalStripeGeometry() {
    var stations = [
      [ 2.50, 0.96, 0.56, 0.44, 0.30],
      [ 1.75, 1.16, 0.68, 0.62, 0.44],
      [ 0.75, 1.24, 0.70, 0.68, 0.48],
      [-0.45, 1.28, 0.66, 0.68, 0.46],
      [-1.45, 1.38, 0.52, 0.58, 0.38]
    ];
    var positions = [];
    var indices = [];
    var offset = 0.016;
    // Two side bands (+Z and -Z)
    [-1, 1].forEach(function (sideSign, sideIdx) {
      var base = sideIdx * stations.length * 2;
      for (var s = 0; s < stations.length; s++) {
        var st = stations[s];
        var x = st[0], yc = st[1], hw = st[2] + offset, ht = st[3] + offset, hb = st[4] + offset;
        [-0.14, 0.04].forEach(function (angOff) {
          var ang = (sideSign > 0 ? 0 : Math.PI) + sideSign * angOff;
          var ca = Math.cos(ang), sa = Math.sin(ang);
          var y = yc + (sa >= 0 ? sa * ht : sa * hb);
          var z = ca * hw;
          positions.push(x, y, z);
        });
      }
      for (var s2 = 0; s2 < stations.length - 1; s2++) {
        var a = base + s2 * 2;
        var b = base + s2 * 2 + 1;
        var c = base + (s2 + 1) * 2;
        var d = base + (s2 + 1) * 2 + 1;
        if (sideSign > 0) {
          indices.push(a, c, b);
          indices.push(b, c, d);
        } else {
          indices.push(a, b, c);
          indices.push(b, d, c);
        }
      }
    });
    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  // Sculpted aerodynamic doghouse cowling
  function createDoghouseCowlingGeometry() {
    var shape = new THREE.Shape();
    shape.moveTo(-1.10, -0.22);
    shape.lineTo(0.88, -0.22);
    shape.quadraticCurveTo(1.06, -0.18, 1.02, 0.08);
    shape.quadraticCurveTo(0.85, 0.28, 0.45, 0.30);
    shape.lineTo(-0.55, 0.30);
    shape.quadraticCurveTo(-0.98, 0.28, -1.12, 0.06);
    shape.closePath();
    var geo = new THREE.ExtrudeGeometry(shape, {
      depth: 0.62,
      bevelEnabled: true,
      bevelThickness: 0.08,
      bevelSize: 0.06,
      bevelSegments: 3
    });
    geo.translate(0, 0, -0.31);
    return geo;
  }

  function createGearGeometry(teeth, moduleR, thickness, holeR) {
    var shape = new THREE.Shape();
    var pitchR = moduleR * teeth;
    var outerR = pitchR + moduleR * 1.0;
    var rootR = Math.max(holeR + 0.015, pitchR - moduleR * 1.15);

    for (var i = 0; i < teeth; i++) {
      var a0 = (i / teeth) * Math.PI * 2;
      var step = (Math.PI * 2) / teeth;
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

    if (holeR > 0.005) {
      var hole = new THREE.Path();
      hole.absarc(0, 0, holeR, 0, Math.PI * 2, true);
      shape.holes.push(hole);
    }

    var geo = new THREE.ExtrudeGeometry(shape, {
      depth: thickness,
      bevelEnabled: true,
      bevelThickness: 0.006,
      bevelSize: 0.005,
      bevelSegments: 1
    });
    geo.translate(0, 0, -thickness * 0.5);
    return geo;
  }

  function createRingGearGeometry(teeth, moduleR, thickness, outerRimR) {
    var shape = new THREE.Shape();
    shape.absarc(0, 0, outerRimR, 0, Math.PI * 2, false);

    var innerHole = new THREE.Path();
    var pitchR = moduleR * teeth;
    var tipR = pitchR - moduleR * 0.9;
    var rootR = pitchR + moduleR * 1.1;

    for (var i = 0; i < teeth; i++) {
      var a0 = (i / teeth) * Math.PI * 2;
      var step = (Math.PI * 2) / teeth;
      var a1 = a0 + step * 0.18;
      var a2 = a0 + step * 0.30;
      var a3 = a0 + step * 0.52;
      var a4 = a0 + step * 0.64;

      var p0x = Math.cos(a0) * rootR, p0y = Math.sin(a0) * rootR;
      if (i === 0) innerHole.moveTo(p0x, p0y);
      else innerHole.lineTo(p0x, p0y);

      innerHole.lineTo(Math.cos(a1) * rootR, Math.sin(a1) * rootR);
      innerHole.lineTo(Math.cos(a2) * tipR, Math.sin(a2) * tipR);
      innerHole.lineTo(Math.cos(a3) * tipR, Math.sin(a3) * tipR);
      innerHole.lineTo(Math.cos(a4) * rootR, Math.sin(a4) * rootR);
    }
    innerHole.closePath();
    shape.holes.push(innerHole);

    var geo = new THREE.ExtrudeGeometry(shape, {
      depth: thickness,
      bevelEnabled: true,
      bevelThickness: 0.005,
      bevelSize: 0.004,
      bevelSegments: 1
    });
    geo.translate(0, 0, -thickness * 0.5);
    return geo;
  }

  // Helper to orient a Z-extruded gear onto Y axis cleanly via parent Group
  function wrapYAxisGear(geo, mat, outlineScale) {
    var grp = new THREE.Group();
    var m = makeCelMesh(geo, mat, outlineScale);
    m.rotation.x = Math.PI / 2;
    grp.add(m);
    return grp;
  }

  // ============================================================================
  // 6. SCENE BUILDER (ALL ASSEMBLIES & SUB-SYSTEMS)
  // ============================================================================
  function buildHelicopterWorld(scene) {
    // Palette
    var matBodyWhite = makeCelMat(0xE2E8F0);
    var matBodySlate = makeCelMat(0x334155);
    var matCanopy = makeCelMat(0x0F172A, { transparent: true, opacity: 0.85 });
    var matWireCutaway = new THREE.MeshBasicMaterial({
      color: 0x38BDF8, wireframe: true, transparent: true, opacity: 0.22
    });
    var matTitanium = makeCelMat(0x94A3B8);
    var matDarkSteel = makeCelMat(0x475569);
    var matAmber = makeCelMat(0xF5B727, { emissive: 0xF5B727, emissiveIntensity: 0.22 });
    var matHotOrange = makeCelMat(0xFF6B2B, { emissive: 0xFF6B2B, emissiveIntensity: 0.45 });
    var matCyan = makeCelMat(0x38BDF8, { emissive: 0x38BDF8, emissiveIntensity: 0.28 });
    var matCarbon = makeCelMat(0x1E293B);
    var matYellowTip = makeCelMat(0xFACC15);

    // 1) Engineering Tile Grid Floor
    var gridTex = makeEngineeringGridTexture();
    var floorGeo = new THREE.PlaneGeometry(140, 140);
    var floorMat = new THREE.MeshBasicMaterial({ map: gridTex });
    var floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.rotation.x = -Math.PI / 2;
    floorMesh.position.y = 0;
    scene.add(floorMesh);

    // Subtle radial shadow pad under helicopter
    var padGeo = new THREE.CircleGeometry(5.5, 48);
    var padMat = new THREE.MeshBasicMaterial({ color: 0x0B0D12, transparent: true, opacity: 0.55 });
    var padMesh = new THREE.Mesh(padGeo, padMat);
    padMesh.rotation.x = -Math.PI / 2;
    padMesh.position.y = 0.01;
    scene.add(padMesh);

    // 2) Full Helicopter Root Group
    var heliRoot = new THREE.Group();
    scene.add(heliRoot);

    // --- A. Airframe Group (fades/hides in isolated mechanical scenes) ---
    var airframeGrp = new THREE.Group();
    heliRoot.add(airframeGrp);

    // Dedicated airframe materials for smooth scene-transition opacity fading
    var matAirWhite = makeCelMat(0xE2E8F0);
    var matAirSlate = makeCelMat(0x334155);
    var matAirAmber = makeCelMat(0xF5B727, { emissive: 0xF5B727, emissiveIntensity: 0.22 });
    var matAirDark = makeCelMat(0x475569);
    var matAirCanopy = makeCelMat(0x0F172A, { transparent: true, opacity: 0.85 });
    matAirCanopy.polygonOffset = true;
    matAirCanopy.polygonOffsetFactor = -1;

    var fuseMesh = makeCelMesh(createLoftedFuselageGeometry(), matAirWhite, 1.015);
    airframeGrp.add(fuseMesh);

    // Conformal Nose & Cabin Amber Racing Stripe
    var stripeGeo = createConformalStripeGeometry();
    var stripeMesh = makeCelMesh(stripeGeo, matAirAmber, false);
    airframeGrp.add(stripeMesh);

    // Conformal Cockpit Canopy Shell + Center Mullion Post
    var canopyGeo = createConformalCanopyGeometry();
    var canopyMesh = makeCelMesh(canopyGeo, matAirCanopy, false);
    airframeGrp.add(canopyMesh);

    var mullionCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(2.60, 1.02, 0),
      new THREE.Vector3(2.15, 1.56, 0),
      new THREE.Vector3(1.55, 1.78, 0)
    ]);
    var mullionMesh = makeCelMesh(new THREE.TubeGeometry(mullionCurve, 12, 0.022, 8, false), matAirDark, false);
    airframeGrp.add(mullionMesh);

    // Sculpted Doghouse / Engine Cowling on top
    var cowlGeo = createDoghouseCowlingGeometry();
    var cowlMesh = makeCelMesh(cowlGeo, matAirSlate, 1.02);
    cowlMesh.position.set(-0.95, 1.88, 0);
    airframeGrp.add(cowlMesh);

    // Twin Skids + Continuous Curved Front Toe + Cross-Tubes
    [-0.78, 0.78].forEach(function (zPos) {
      var skidCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-1.05, 0.09, zPos),
        new THREE.Vector3(0.45, 0.09, zPos),
        new THREE.Vector3(2.25, 0.09, zPos),
        new THREE.Vector3(2.58, 0.16, zPos),
        new THREE.Vector3(2.82, 0.38, zPos)
      ]);
      var skidTube = makeCelMesh(new THREE.TubeGeometry(skidCurve, 28, 0.045, 10, false), matAirDark);
      airframeGrp.add(skidTube);

      // Struts
      [1.65, -0.15].forEach(function (xStrut) {
        var strutGrp = new THREE.Group();
        strutGrp.position.set(xStrut, 0.45, zPos * 0.78);
        strutGrp.rotation.x = zPos > 0 ? 0.35 : -0.35;
        var strutMesh = makeCelMesh(new THREE.CylinderGeometry(0.032, 0.032, 0.85, 10), matAirDark);
        strutGrp.add(strutMesh);
        airframeGrp.add(strutGrp);
      });
    });

    // Tailboom (tapered cylinder along -X)
    var boomGrp = new THREE.Group();
    boomGrp.position.set(-4.6, 1.52, 0);
    var boomMesh = makeCelMesh(new THREE.CylinderGeometry(0.11, 0.24, 4.1, 16), matAirWhite, 1.02);
    boomMesh.rotation.z = Math.PI / 2;
    boomGrp.add(boomMesh);
    airframeGrp.add(boomGrp);

    // Horizontal Stabilizer + Endplate Fins
    var hStab = makeCelMesh(new THREE.BoxGeometry(0.42, 0.045, 1.9), matAirSlate);
    hStab.position.set(-5.25, 1.54, 0);
    airframeGrp.add(hStab);
    [-0.95, 0.95].forEach(function (zFin) {
      var eFin = makeCelMesh(new THREE.BoxGeometry(0.45, 0.42, 0.04), matAirAmber);
      eFin.position.set(-5.28, 1.58, zFin);
      airframeGrp.add(eFin);
    });

    // Vertical Fin
    var vFinShape = new THREE.Shape();
    vFinShape.moveTo(0, 0);
    vFinShape.lineTo(-0.55, 0.92);
    vFinShape.lineTo(-0.92, 0.92);
    vFinShape.lineTo(-0.48, 0);
    vFinShape.closePath();
    var vFinGeo = new THREE.ExtrudeGeometry(vFinShape, { depth: 0.06, bevelEnabled: false });
    vFinGeo.translate(0, 0, -0.03);
    var vFin = makeCelMesh(vFinGeo, matAirSlate);
    vFin.position.set(-5.95, 1.48, 0);
    airframeGrp.add(vFin);

    // --- B. Main Rotor Mast & Swashplate Assembly (x=0, y=1.8..2.85) ---
    var mastStationGrp = new THREE.Group();
    heliRoot.add(mastStationGrp);

    // Stationary transmission collar + 3 hydraulic servos
    var collarMesh = makeCelMesh(new THREE.CylinderGeometry(0.24, 0.28, 0.22, 18), matDarkSteel);
    collarMesh.position.set(0, 1.98, 0);
    mastStationGrp.add(collarMesh);

    var servoPistons = [];
    for (var sv = 0; sv < 3; sv++) {
      var angSv = (sv / 3) * Math.PI * 2;
      var sx = Math.cos(angSv) * 0.27;
      var sz = Math.sin(angSv) * 0.27;
      var svBody = makeCelMesh(new THREE.CylinderGeometry(0.036, 0.042, 0.26, 10), matBodySlate);
      svBody.position.set(sx, 2.06, sz);
      mastStationGrp.add(svBody);

      var svRod = makeCelMesh(new THREE.CylinderGeometry(0.018, 0.018, 0.30, 8), matTitanium);
      svRod.position.set(sx, 2.24, sz);
      mastStationGrp.add(svRod);
      servoPistons.push({ rod: svRod, x: sx, z: sz });
    }

    // Lower Stationary Swashplate (translates Y for collective, tilts X/Z for cyclic)
    var lowerSwashGrp = new THREE.Group();
    lowerSwashGrp.position.set(0, 2.34, 0);
    mastStationGrp.add(lowerSwashGrp);
    var lowerPlate = makeCelMesh(new THREE.CylinderGeometry(0.32, 0.32, 0.045, 24), matTitanium);
    lowerSwashGrp.add(lowerPlate);

    // Upper Rotating Swashplate (inside lowerSwashGrp so it inherits vertical & tilt, and spins Y!)
    var upperSwashSpinGrp = new THREE.Group();
    upperSwashSpinGrp.position.set(0, 0.055, 0);
    lowerSwashGrp.add(upperSwashSpinGrp);
    var upperPlate = makeCelMesh(new THREE.CylinderGeometry(0.31, 0.31, 0.042, 24), matAmber);
    upperSwashSpinGrp.add(upperPlate);

    // 4 Pitch-Links (placed in mastStationGrp, dynamically oriented from upper swashplate lugs to pitch horns!)
    var pitchLinks = [];
    var pitchLugLocals = [];
    for (var pl = 0; pl < 4; pl++) {
      // Align upper swashplate lug with Three.js armGrp.rotation.y = (pl/4)*2*PI
      // Blade pitch horn tip sits at (0.28, -0.02, 0.25) in armGrp space; place lug at same azimuth on r=0.28
      var plAlpha = (pl / 4) * Math.PI * 2;
      var lugX = 0.21 * Math.cos(plAlpha) + 0.187 * Math.sin(plAlpha);
      var lugZ = -0.21 * Math.sin(plAlpha) + 0.187 * Math.cos(plAlpha);
      pitchLugLocals.push(new THREE.Vector3(lugX, 0.02, lugZ));
      var linkMesh = makeCelMesh(new THREE.CylinderGeometry(0.016, 0.016, 0.38, 8), matCyan);
      mastStationGrp.add(linkMesh);
      pitchLinks.push(linkMesh);
    }

    // Rotating Main Rotor Mast + Hub + 4 Cambered Blades
    var rotorSpinGrp = new THREE.Group();
    rotorSpinGrp.position.set(0, 2.78, 0);
    mastStationGrp.add(rotorSpinGrp);

    var mastShaft = makeCelMesh(new THREE.CylinderGeometry(0.085, 0.085, 1.05, 16), matTitanium);
    mastShaft.position.set(0, -0.45, 0);
    rotorSpinGrp.add(mastShaft);

    var hubYoke = makeCelMesh(new THREE.CylinderGeometry(0.24, 0.22, 0.14, 16), matDarkSteel);
    rotorSpinGrp.add(hubYoke);

    // 4 Rotor Blades (R = 5.335m, c = 0.172m, cambered airfoil)
    var bladeAirfoilShape = createAirfoilShape(0.22, 0.021, 0.12);
    var bladeGeo = new THREE.ExtrudeGeometry(bladeAirfoilShape, {
      depth: 5.05,
      bevelEnabled: false
    });
    // Orient extruded blade along +X (span) with chord along Z
    bladeGeo.rotateY(Math.PI / 2);

    var bladePitchGroups = [];
    var bladeHorns = [];
    for (var b = 0; b < 4; b++) {
      var armGrp = new THREE.Group();
      armGrp.rotation.y = (b / 4) * Math.PI * 2;
      rotorSpinGrp.add(armGrp);

      // Pitching grip group (rotates around X span axis!)
      var pitchGrp = new THREE.Group();
      pitchGrp.position.set(0.22, 0, 0);
      armGrp.add(pitchGrp);

      var gripMesh = makeCelMesh(new THREE.BoxGeometry(0.28, 0.07, 0.12), matDarkSteel);
      gripMesh.position.set(0.08, 0, 0);
      pitchGrp.add(gripMesh);

      // Pitch Horn (90 deg leading in azimuth = +Z direction)
      var hornMesh = makeCelMesh(new THREE.BoxGeometry(0.05, 0.04, 0.26), b === 0 ? matHotOrange : matAmber);
      hornMesh.position.set(0.06, -0.02, 0.14);
      pitchGrp.add(hornMesh);
      bladeHorns.push(hornMesh);

      var bMesh = makeCelMesh(bladeGeo, matCarbon, 1.015);
      bMesh.position.set(0.12, 0, 0);
      pitchGrp.add(bMesh);

      // High-visibility yellow tip cap
      var tipMesh = makeCelMesh(new THREE.BoxGeometry(0.32, 0.028, 0.21), matYellowTip);
      tipMesh.position.set(5.05, 0, 0);
      pitchGrp.add(tipMesh);

      bladePitchGroups.push(pitchGrp);
    }

    // --- C. Tail Rotor Assembly (x = -6.50, y = 1.85, z = 0.28) ---
    var tailAssemblyGrp = new THREE.Group();
    tailAssemblyGrp.position.set(-6.50, 1.85, 0);
    heliRoot.add(tailAssemblyGrp);

    var tailGearboxMesh = makeCelMesh(new THREE.CylinderGeometry(0.11, 0.13, 0.26, 14), matDarkSteel);
    tailGearboxMesh.rotation.x = Math.PI / 2;
    tailGearboxMesh.position.set(0, 0, 0.10);
    tailAssemblyGrp.add(tailGearboxMesh);

    var tailSpinGrp = new THREE.Group();
    tailSpinGrp.position.set(0, 0, 0.26);
    tailAssemblyGrp.add(tailSpinGrp);

    var tailHub = makeCelMesh(new THREE.CylinderGeometry(0.07, 0.07, 0.10, 12), matTitanium);
    tailHub.rotation.x = Math.PI / 2;
    tailSpinGrp.add(tailHub);

    var tailBladeShape = createAirfoilShape(0.11, 0.015, 0.12);
    var tailBladeGeo = new THREE.ExtrudeGeometry(tailBladeShape, { depth: 0.72, bevelEnabled: false });
    tailBladeGeo.rotateX(-Math.PI / 2); // extrude along +Y

    for (var tb = 0; tb < 2; tb++) {
      var tbGrp = new THREE.Group();
      tbGrp.rotation.z = tb * Math.PI;
      var tbMesh = makeCelMesh(tailBladeGeo, matCarbon, 1.02);
      tbMesh.position.set(0, 0.08, 0);
      tbGrp.add(tbMesh);
      var tbTip = makeCelMesh(new THREE.CylinderGeometry(0.055, 0.055, 0.10, 10), matYellowTip);
      tbTip.scale.set(1.0, 1.0, 0.25);
      tbTip.position.set(0, 0.80, 0);
      tbGrp.add(tbTip);
      tailSpinGrp.add(tbGrp);
    }

    // --- D. Rolls-Royce M250-C47 Turboshaft Cutaway (Scene 10, x = -1.35, y = 2.05) ---
    var engineGrp = new THREE.Group();
    engineGrp.position.set(-1.35, 2.05, 0);
    heliRoot.add(engineGrp);

    // Dedicated engine materials for smooth opacity fading
    var matEngDark = makeCelMat(0x475569);
    var matEngTi = makeCelMat(0x94A3B8);
    var matEngCyan = makeCelMat(0x38BDF8, { emissive: 0x38BDF8, emissiveIntensity: 0.28 });
    var matEngAmber = makeCelMat(0xF5B727, { emissive: 0xF5B727, emissiveIntensity: 0.22 });
    var matEngHot = makeCelMat(0xFF6B2B, { emissive: 0xFF6B2B, emissiveIntensity: 0.45 });

    // Cutaway half-casing (open facing +Z camera)
    var engCasing = makeCelMesh(new THREE.CylinderGeometry(0.28, 0.28, 1.65, 20, 1, true, Math.PI * 0.75, Math.PI * 1.25), matEngDark);
    engCasing.rotation.z = Math.PI / 2;
    engineGrp.add(engCasing);

    // Thermodynamic Brayton Flow Streamlines (#38BDF8 intake -> #FF6B2B exhaust) + Animated Beads
    var intakeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.95, 0.08, 0.14),
      new THREE.Vector3(0.45, 0.08, 0.14),
      new THREE.Vector3(0.05, 0.16, 0.14)
    ]);
    var intakeFlow = new THREE.Mesh(new THREE.TubeGeometry(intakeCurve, 16, 0.018, 8, false), matEngCyan);
    engineGrp.add(intakeFlow);

    var hotCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.08, 0.16, 0.14),
      new THREE.Vector3(-0.48, 0.18, 0.14),
      new THREE.Vector3(-0.88, 0.34, 0.16)
    ]);
    var hotFlow = new THREE.Mesh(new THREE.TubeGeometry(hotCurve, 16, 0.022, 8, false), matEngHot);
    engineGrp.add(hotFlow);

    var engFlowBeads = [];
    for (var eb = 0; eb < 4; eb++) {
      var cBead = new THREE.Mesh(new THREE.SphereGeometry(0.036, 10, 10), matEngCyan);
      engineGrp.add(cBead);
      engFlowBeads.push({ mesh: cBead, curve: intakeCurve, offset: eb / 4, speed: 0.65 });
      var hBead = new THREE.Mesh(new THREE.SphereGeometry(0.042, 10, 10), matEngHot);
      engineGrp.add(hBead);
      engFlowBeads.push({ mesh: hBead, curve: hotCurve, offset: eb / 4, speed: 1.05 });
    }

    // N1 Compressor (6 axial stages + 1-stage centrifugal impeller)
    var n1RotorGrp = new THREE.Group();
    n1RotorGrp.position.set(0.38, 0, 0);
    engineGrp.add(n1RotorGrp);
    for (var stg = 0; stg < 6; stg++) {
      var rWheel = 0.13 + stg * 0.012;
      var wheelGrp = new THREE.Group();
      wheelGrp.position.set(0.32 - stg * 0.09, 0, 0);
      var hubC = makeCelMesh(new THREE.CylinderGeometry(rWheel * 0.55, rWheel * 0.55, 0.035, 12), matEngTi);
      hubC.rotation.z = Math.PI / 2;
      wheelGrp.add(hubC);
      for (var bl = 0; bl < 8; bl++) {
        var bAng = (bl / 8) * Math.PI * 2;
        var vane = makeCelMesh(new THREE.BoxGeometry(0.018, rWheel, 0.014), matEngCyan);
        vane.position.set(0, Math.cos(bAng) * rWheel * 0.65, Math.sin(bAng) * rWheel * 0.65);
        vane.rotation.x = bAng;
        wheelGrp.add(vane);
      }
      n1RotorGrp.add(wheelGrp);
    }
    // 1-Stage Centrifugal Impeller (at aft end of N1, x = -0.25 -> world-local x = +0.13)
    var impGrp = new THREE.Group();
    impGrp.position.set(-0.25, 0, 0);
    var impBack = makeCelMesh(new THREE.CylinderGeometry(0.23, 0.14, 0.07, 16), matEngTi);
    impBack.rotation.z = Math.PI / 2;
    impGrp.add(impBack);
    for (var iv = 0; iv < 12; iv++) {
      var iAng = (iv / 12) * Math.PI * 2;
      var impVane = makeCelMesh(new THREE.BoxGeometry(0.06, 0.11, 0.014), matEngCyan);
      impVane.position.set(0.01, Math.cos(iAng) * 0.17, Math.sin(iAng) * 0.17);
      impVane.rotation.x = iAng;
      impVane.rotation.z = 0.25;
      impGrp.add(impVane);
    }
    n1RotorGrp.add(impGrp);

    // Annular Combustor Flame Core (x = -0.16, AHEAD of N2 turbine!)
    var combCore = makeCelMesh(new THREE.TorusGeometry(0.18, 0.055, 12, 24), matEngHot, false);
    combCore.rotation.y = Math.PI / 2;
    combCore.position.set(-0.16, 0, 0);
    engineGrp.add(combCore);

    // N2 Power Turbine Group (x = -0.44, AFT of combustor, with 2 bladed turbine stages!)
    var n2RotorGrp = new THREE.Group();
    n2RotorGrp.position.set(-0.44, 0, 0);
    engineGrp.add(n2RotorGrp);
    for (var ts = 0; ts < 2; ts++) {
      var tStageGrp = new THREE.Group();
      tStageGrp.position.set(-ts * 0.12, 0, 0);
      var tDisc = makeCelMesh(new THREE.CylinderGeometry(0.13, 0.13, 0.038, 16), matEngAmber);
      tDisc.rotation.z = Math.PI / 2;
      tStageGrp.add(tDisc);
      for (var tbl = 0; tbl < 12; tbl++) {
        var tbAng = (tbl / 12) * Math.PI * 2;
        var tVane = makeCelMesh(new THREE.BoxGeometry(0.022, 0.10, 0.014), matEngHot);
        tVane.position.set(0, Math.cos(tbAng) * 0.16, Math.sin(tbAng) * 0.16);
        tVane.rotation.x = tbAng;
        tStageGrp.add(tVane);
      }
      n2RotorGrp.add(tStageGrp);
    }

    // --- E. Main Gearbox (MGB) 90° Spiral Bevel & Epicyclic Planetary (Scene 11, x=0, y=1.85) ---
    var mgbGrp = new THREE.Group();
    mgbGrp.position.set(0, 1.85, 0);
    heliRoot.add(mgbGrp);

    var matMgbCyan = makeCelMat(0x38BDF8, { emissive: 0x38BDF8, emissiveIntensity: 0.28 });
    var matMgbAmber = makeCelMat(0xF5B727, { emissive: 0xF5B727, emissiveIntensity: 0.22 });
    var matMgbHot = makeCelMat(0xFF6B2B, { emissive: 0xFF6B2B, emissiveIntensity: 0.45 });
    var matMgbDark = makeCelMat(0x475569);

    // Engine Output Input Shaft (along X, +6,317 RPM) — pinion meshes at outer radius R=0.338 of 65T ring bevel!
    var mgbInShaftGrp = new THREE.Group();
    mgbInShaftGrp.position.set(-0.68, -0.08, 0);
    mgbGrp.add(mgbInShaftGrp);
    var inShaftMesh = makeCelMesh(new THREE.CylinderGeometry(0.042, 0.042, 0.72, 12), matMgbCyan);
    inShaftMesh.rotation.z = Math.PI / 2;
    mgbInShaftGrp.add(inShaftMesh);

    // 19T Input Bevel Pinion (at x = -0.34, y = -0.08; bottom teeth at y = -0.24 meet 65T ring bevel outer radius)
    var bevelPinionGeo = createGearGeometry(19, 0.0085, 0.06, 0.035);
    var bevelPinion = makeCelMesh(bevelPinionGeo, matMgbAmber);
    bevelPinion.rotation.y = Math.PI / 2;
    bevelPinion.position.set(0.34, 0, 0);
    mgbInShaftGrp.add(bevelPinion);

    // 65T Ring Bevel (y = -0.24) + Vertical Shaft + Sun Gear (y = +0.08)
    var bevelRingSunGrp = new THREE.Group();
    bevelRingSunGrp.position.set(0, -0.08, 0);
    mgbGrp.add(bevelRingSunGrp);
    var ringBevel = wrapYAxisGear(createGearGeometry(65, 0.0052, 0.055, 0.08), matMgbHot);
    ringBevel.position.y = -0.16;
    bevelRingSunGrp.add(ringBevel);

    var bevelSunShaft = makeCelMesh(new THREE.CylinderGeometry(0.055, 0.055, 0.34, 14), matMgbAmber);
    bevelSunShaft.position.y = 0.0;
    bevelRingSunGrp.add(bevelSunShaft);

    var sunGear = wrapYAxisGear(createGearGeometry(24, 0.0068, 0.09, 0.05), matMgbAmber);
    sunGear.position.y = 0.16;
    bevelRingSunGrp.add(sunGear);

    // Fixed Outer Ring Gear (84T)
    var fixedRingGear = wrapYAxisGear(createRingGearGeometry(84, 0.0068, 0.10, 0.68), matMgbDark);
    fixedRingGear.position.y = 0.08;
    mgbGrp.add(fixedRingGear);

    // Planet Carrier (rotates with Mast +1.0x!) + 3 Planet Gears (30T)
    var carrierGrp = new THREE.Group();
    carrierGrp.position.y = 0.08;
    mgbGrp.add(carrierGrp);
    var planetMeshGroups = [];
    var planetOrbitR = 0.0068 * (24 + 30); // sun + planet pitch radii
    for (var pg = 0; pg < 3; pg++) {
      var pAng = (pg / 3) * Math.PI * 2;
      var pSpinGrp = wrapYAxisGear(createGearGeometry(30, 0.0068, 0.085, 0.04), matMgbCyan);
      pSpinGrp.position.set(Math.cos(pAng) * planetOrbitR, 0, Math.sin(pAng) * planetOrbitR);
      carrierGrp.add(pSpinGrp);
      planetMeshGroups.push(pSpinGrp);
    }

    // --- F. Isolated Micro Cambered Airfoil Section (Scene 3 Bottom Viewport) ---
    var microAirfoilScene = new THREE.Scene();
    microAirfoilScene.background = new THREE.Color(0x14171D);
    var mLight1 = new THREE.DirectionalLight(0xFFFFFF, 1.35);
    mLight1.position.set(2, 5, 4);
    microAirfoilScene.add(mLight1);
    microAirfoilScene.add(new THREE.AmbientLight(0x94A3B8, 0.65));

    var macroAirfoilShape = createAirfoilShape(1.45, 0.025, 0.14);
    var macroWingGeo = new THREE.ExtrudeGeometry(macroAirfoilShape, { depth: 0.75, bevelEnabled: false });
    macroWingGeo.translate(0, 0, -0.375);
    var macroWing = makeCelMesh(macroWingGeo, matBodySlate, 1.02);
    macroWing.rotation.z = -0.15; // 8.5 deg angle of attack!
    microAirfoilScene.add(macroWing);

    // Smooth TubeGeometry Airflow Streamlines + Animated Tracer Beads
    var airfoilFlowBeads = [];
    for (var stU = 0; stU < 3; stU++) {
      var yOff = 0.16 + stU * 0.14;
      var curveU = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-1.6, yOff - 0.05, (stU - 1) * 0.18),
        new THREE.Vector3(-0.4, yOff + 0.18, (stU - 1) * 0.18),
        new THREE.Vector3(0.4, yOff + 0.08, (stU - 1) * 0.18),
        new THREE.Vector3(1.5, yOff - 0.24, (stU - 1) * 0.18)
      ]);
      var tubeU = new THREE.Mesh(new THREE.TubeGeometry(curveU, 28, 0.014, 8, false), matCyan);
      microAirfoilScene.add(tubeU);
      for (var bu = 0; bu < 3; bu++) {
        var beadU = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 10), matCyan);
        microAirfoilScene.add(beadU);
        airfoilFlowBeads.push({ mesh: beadU, curve: curveU, offset: bu / 3 + stU * 0.11, speed: 0.85 });
      }
    }
    for (var stL = 0; stL < 2; stL++) {
      var yOffL = -0.14 - stL * 0.12;
      var curveL = new THREE.CatmullRomCurve3([
        new THREE.Vector3(-1.6, yOffL + 0.02, (stL - 0.5) * 0.2),
        new THREE.Vector3(-0.2, yOffL - 0.06, (stL - 0.5) * 0.2),
        new THREE.Vector3(0.6, yOffL - 0.18, (stL - 0.5) * 0.2),
        new THREE.Vector3(1.5, yOffL - 0.34, (stL - 0.5) * 0.2)
      ]);
      var tubeL = new THREE.Mesh(new THREE.TubeGeometry(curveL, 28, 0.014, 8, false), matAmber);
      microAirfoilScene.add(tubeL);
      for (var bl2 = 0; bl2 < 3; bl2++) {
        var beadL = new THREE.Mesh(new THREE.SphereGeometry(0.032, 10, 10), matAmber);
        microAirfoilScene.add(beadL);
        airfoilFlowBeads.push({ mesh: beadL, curve: curveL, offset: bl2 / 3 + stL * 0.17, speed: 0.52 });
      }
    }

    // --- G. Force Arrows & Downwash Streamline Rings ---
    var arrowsGrp = new THREE.Group();
    heliRoot.add(arrowsGrp);

    function makeVectorArrow(colorMat, len) {
      var g = new THREE.Group();
      var shaft = makeCelMesh(new THREE.CylinderGeometry(0.045, 0.045, len, 10), colorMat);
      shaft.position.y = len * 0.5;
      g.add(shaft);
      var head = makeCelMesh(new THREE.ConeGeometry(0.14, 0.36, 12), colorMat);
      head.position.y = len + 0.18;
      g.add(head);
      return g;
    }

    var liftArrow = makeVectorArrow(matAmber, 1.8);
    liftArrow.position.set(0, 3.05, 0);
    arrowsGrp.add(liftArrow);

    var tailArrow = makeVectorArrow(matCyan, 1.35);
    tailArrow.rotation.x = Math.PI / 2;
    tailArrow.position.set(-6.50, 1.85, 0.32);
    arrowsGrp.add(tailArrow);

    var torqueRing = makeCelMesh(new THREE.TorusGeometry(1.4, 0.045, 10, 36, Math.PI * 1.45), matHotOrange, false);
    torqueRing.rotation.x = Math.PI / 2;
    torqueRing.position.set(0, 2.5, 0);
    arrowsGrp.add(torqueRing);

    // Immersive 3D Rotor Tip-Vortex & Airflow Particles
    var vortexParticles = [];
    for (var vp = 0; vp < 24; vp++) {
      var vpGeo = new THREE.BoxGeometry(0.18, 0.025, 0.025);
      var vpMat = vp % 2 === 0 ? matCyan : matAmber;
      var vpMesh = new THREE.Mesh(vpGeo, vpMat);
      arrowsGrp.add(vpMesh);
      vortexParticles.push({ mesh: vpMesh, idx: vp });
    }

    var downwashRings = [];
    for (var dw = 0; dw < 3; dw++) {
      var dwRing = new THREE.Mesh(new THREE.TorusGeometry(4.2, 0.032, 8, 48), matCyan);
      dwRing.rotation.x = Math.PI / 2;
      arrowsGrp.add(dwRing);
      downwashRings.push(dwRing);
    }


    // --- H. Dedicated Micro Cockpit Controls Scene (Split-Screen Bottom for Scenes 5, 6, 9) ---
    var microCockpitScene = new THREE.Scene();
    microCockpitScene.background = new THREE.Color(0x161922);
    var mcKey = new THREE.DirectionalLight(0xFFF7E6, 1.35);
    mcKey.position.set(3, 5, 4);
    microCockpitScene.add(mcKey);
    var mcFill = new THREE.DirectionalLight(0x7DD3FC, 0.55);
    mcFill.position.set(-4, 2, -3);
    microCockpitScene.add(mcFill);
    microCockpitScene.add(new THREE.AmbientLight(0x94A3B8, 0.65));

    // Cockpit Grid Floor Plate
    var mcFloor = new THREE.Mesh(
      new THREE.PlaneGeometry(6.0, 6.0),
      new THREE.MeshBasicMaterial({ map: gridTex })
    );
    mcFloor.rotation.x = -Math.PI / 2;
    mcFloor.position.y = -0.02;
    microCockpitScene.add(mcFloor);

    // Pilot Seat Base & Console Pedestal
    var mcSeatBase = makeCelMesh(new THREE.BoxGeometry(0.46, 0.14, 0.44), matBodySlate);
    mcSeatBase.position.set(0.16, 0.07, 0.24);
    microCockpitScene.add(mcSeatBase);
    var mcSeatBack = makeCelMesh(new THREE.BoxGeometry(0.44, 0.52, 0.10), matDarkSteel);
    mcSeatBack.position.set(0.16, 0.36, 0.42);
    mcSeatBack.rotation.x = -0.14;
    microCockpitScene.add(mcSeatBack);

    // 1. Collective Pitch Lever (left of pilot seat: x=-0.28, y=0.08, z=0.05)
    var collectiveBase = makeCelMesh(new THREE.BoxGeometry(0.14, 0.16, 0.22), matDarkSteel);
    collectiveBase.position.set(-0.28, 0.08, 0.12);
    microCockpitScene.add(collectiveBase);

    var quadArc = makeCelMesh(new THREE.TorusGeometry(0.24, 0.012, 8, 20, Math.PI * 0.42), matAmber);
    quadArc.rotation.y = Math.PI / 2;
    quadArc.position.set(-0.22, 0.10, 0.12);
    microCockpitScene.add(quadArc);

    var collectiveLeverGrp = new THREE.Group();
    collectiveLeverGrp.position.set(-0.28, 0.10, 0.12);
    microCockpitScene.add(collectiveLeverGrp);

    var collShaftPivot = new THREE.Group();
    collShaftPivot.rotation.x = -Math.PI / 2;
    collectiveLeverGrp.add(collShaftPivot);
    var collShaft = makeCelMesh(new THREE.CylinderGeometry(0.020, 0.024, 0.44, 12), matTitanium);
    collShaft.position.y = 0.22;
    collShaftPivot.add(collShaft);
    var collGrip = makeCelMesh(new THREE.CylinderGeometry(0.032, 0.030, 0.16, 14), matAmber);
    collGrip.position.y = 0.42;
    collShaftPivot.add(collGrip);
    var collHead = makeCelMesh(new THREE.BoxGeometry(0.068, 0.055, 0.068), matDarkSteel);
    collHead.position.y = 0.50;
    collShaftPivot.add(collHead);
    var collBtn = makeCelMesh(new THREE.CylinderGeometry(0.014, 0.014, 0.025, 10), matHotOrange);
    collBtn.position.set(0, 0.53, 0.01);
    collShaftPivot.add(collBtn);
    var collPushrod = makeCelMesh(new THREE.CylinderGeometry(0.011, 0.011, 0.22, 8), matCyan);
    collPushrod.position.set(0, -0.02, -0.14);
    collectiveLeverGrp.add(collPushrod);

    // 2. Cyclic Control Joystick (center-front of seat: x=0.16, y=0.06, z=0.0)
    var cyclicGimbal = makeCelMesh(new THREE.CylinderGeometry(0.09, 0.11, 0.08, 16), matDarkSteel);
    cyclicGimbal.position.set(0.16, 0.04, 0.0);
    microCockpitScene.add(cyclicGimbal);
    var cyclicBoot = makeCelMesh(new THREE.CylinderGeometry(0.045, 0.08, 0.11, 14), matBodySlate);
    cyclicBoot.position.set(0.16, 0.11, 0.0);
    microCockpitScene.add(cyclicBoot);

    var cyclicStickGrp = new THREE.Group();
    cyclicStickGrp.position.set(0.16, 0.10, 0.0);
    microCockpitScene.add(cyclicStickGrp);

    var cycLower = makeCelMesh(new THREE.CylinderGeometry(0.018, 0.020, 0.22, 12), matTitanium);
    cycLower.position.set(0, 0.11, 0);
    cyclicStickGrp.add(cycLower);
    var cycUpper = makeCelMesh(new THREE.CylinderGeometry(0.018, 0.018, 0.18, 12), matTitanium);
    cycUpper.position.set(0, 0.27, 0.03);
    cycUpper.rotation.x = 0.28;
    cyclicStickGrp.add(cycUpper);
    var cycGrip = makeCelMesh(new THREE.CylinderGeometry(0.034, 0.028, 0.16, 14), matDarkSteel);
    cycGrip.position.set(0, 0.39, 0.05);
    cycGrip.rotation.x = -0.12;
    cyclicStickGrp.add(cycGrip);
    var cycHat = makeCelMesh(new THREE.CylinderGeometry(0.018, 0.015, 0.022, 10), matAmber);
    cycHat.position.set(0, 0.48, 0.04);
    cyclicStickGrp.add(cycHat);
    var cycTrigger = makeCelMesh(new THREE.BoxGeometry(0.016, 0.042, 0.028), matHotOrange);
    cycTrigger.position.set(0, 0.42, 0.015);
    cyclicStickGrp.add(cycTrigger);

    // 3. Anti-Torque Tail Pedals (front footwell: x=0.16, y=0.08, z=-0.34)
    var pedalBar = makeCelMesh(new THREE.CylinderGeometry(0.015, 0.015, 0.44, 10), matTitanium);
    pedalBar.rotation.z = Math.PI / 2;
    pedalBar.position.set(0.16, 0.04, -0.34);
    microCockpitScene.add(pedalBar);

    var leftPedalGrp = new THREE.Group();
    leftPedalGrp.position.set(0.02, 0.08, -0.34);
    microCockpitScene.add(leftPedalGrp);
    var lpPlate = makeCelMesh(new THREE.BoxGeometry(0.09, 0.13, 0.025), matAmber);
    lpPlate.rotation.x = -0.32;
    leftPedalGrp.add(lpPlate);
    var lpArm = makeCelMesh(new THREE.CylinderGeometry(0.012, 0.012, 0.10, 8), matTitanium);
    lpArm.position.y = -0.04;
    leftPedalGrp.add(lpArm);

    var rightPedalGrp = new THREE.Group();
    rightPedalGrp.position.set(0.30, 0.08, -0.34);
    microCockpitScene.add(rightPedalGrp);
    var rpPlate = makeCelMesh(new THREE.BoxGeometry(0.09, 0.13, 0.025), matCyan);
    rpPlate.rotation.x = -0.32;
    rightPedalGrp.add(rpPlate);
    var rpArm = makeCelMesh(new THREE.CylinderGeometry(0.012, 0.012, 0.10, 8), matTitanium);
    rpArm.position.y = -0.04;
    rightPedalGrp.add(rpArm);

    return {
      floorMesh: floorMesh,
      microCockpitScene: microCockpitScene,
      collectiveLeverGrp: collectiveLeverGrp,
      cyclicStickGrp: cyclicStickGrp,
      leftPedalGrp: leftPedalGrp,
      rightPedalGrp: rightPedalGrp,
      gridTex: gridTex,
      heliRoot: heliRoot,
      airframeGrp: airframeGrp,
      fuseMesh: fuseMesh,
      canopyMesh: canopyMesh,
      mastStationGrp: mastStationGrp,
      lowerSwashGrp: lowerSwashGrp,
      upperSwashSpinGrp: upperSwashSpinGrp,
      servoPistons: servoPistons,
      pitchLinks: pitchLinks,
      pitchLugLocals: pitchLugLocals,
      rotorSpinGrp: rotorSpinGrp,
      bladePitchGroups: bladePitchGroups,
      bladeHorns: bladeHorns,
      tailAssemblyGrp: tailAssemblyGrp,
      tailSpinGrp: tailSpinGrp,
      engineGrp: engineGrp,
      n1RotorGrp: n1RotorGrp,
      n2RotorGrp: n2RotorGrp,
      engFlowBeads: engFlowBeads,
      mgbGrp: mgbGrp,
      mgbInShaftGrp: mgbInShaftGrp,
      bevelRingSunGrp: bevelRingSunGrp,
      carrierGrp: carrierGrp,
      planetMeshGroups: planetMeshGroups,
      arrowsGrp: arrowsGrp,
      liftArrow: liftArrow,
      tailArrow: tailArrow,
      torqueRing: torqueRing,
      vortexParticles: vortexParticles,
      downwashRings: downwashRings,
      microAirfoilScene: microAirfoilScene,
      airfoilFlowBeads: airfoilFlowBeads,
      matAirWhite: matAirWhite,
      airframeMats: [matAirWhite, matAirSlate, matAirAmber, matAirDark, matAirCanopy],
      engMats: [matEngDark, matEngTi, matEngCyan, matEngAmber, matEngHot],
      mgbMats: [matMgbCyan, matMgbAmber, matMgbHot, matMgbDark],
      matWireCutaway: matWireCutaway
    };
  }

  // ============================================================================
  // 7. 3D-TO-2D CALLOUT ANCHORS PER SCENE
  // ============================================================================
  function getSceneCallouts(sceneIdx) {
    switch (sceneIdx) {
      case 0: return [
        { label: 'MAIN ROTOR (413 RPM)', pos: [2.2, 2.85, 0], side: 'right' },
        { label: 'M250-C47 TURBOSHAFT', pos: [-1.35, 2.05, 0], side: 'left' },
        { label: 'TAIL ROTOR (2,395 RPM)', pos: [-6.5, 1.85, 0.2], side: 'left' }
      ];
      case 1: return [
        { label: 'LIFT = 2,268 KG', pos: [0, 4.4, 0], side: 'right' },
        { label: '10.1 M/S DOWNWASH', pos: [2.8, 0.7, 0], side: 'right' }
      ];
      case 2: return [
        { label: 'CAMBERED AIRFOIL', pos: [3.2, 2.85, 0], side: 'right' }
      ];
      case 3: return [
        { label: 'UPPER SWASHPLATE (ROTATING)', pos: [0.3, 2.42, 0.25], side: 'right' },
        { label: 'LOWER SWASHPLATE (STATIC)', pos: [-0.3, 2.32, 0.25], side: 'left' },
        { label: 'PITCH LINKS', pos: [0.25, 2.65, 0.25], side: 'right' }
      ];
      case 4: return [
        { label: 'COLLECTIVE SERVOS', pos: [0.28, 2.08, 0.25], side: 'left' },
        { label: 'SIMULTANEOUS BLADE PITCH', pos: [0.45, 2.78, 0], side: 'right' }
      ];
      case 5: return [
        { label: 'CYCLIC TILT ±7.0°', pos: [-0.3, 2.34, 0.28], side: 'left' },
        { label: '90° PHASE HORN', pos: [0.32, 2.75, 0.25], side: 'right' }
      ];
      case 6: return [
        { label: 'TILTED LIFT VECTOR', pos: [0.4, 4.3, 0], side: 'right' },
        { label: '7° NOSE-DOWN FLIGHT', pos: [2.1, 1.35, 0], side: 'right' }
      ];
      case 7: return [
        { label: 'REACTION TORQUE 10,405 N·M', pos: [0, 2.6, 1.3], side: 'right' },
        { label: 'TAIL ROTOR DISABLED', pos: [-6.5, 1.85, 0], side: 'left' }
      ];
      case 8: return [
        { label: 'TAIL ROTOR 2,395 RPM', pos: [-6.5, 2.25, 0.26], side: 'right' },
        { label: 'COUNTER-THRUST 1,601 N', pos: [-6.5, 1.85, 1.2], side: 'right' }
      ];
      case 9: return [
        { label: '9.2:1 COMPRESSOR (51K RPM)', pos: [-0.98, 2.15, 0], side: 'right' },
        { label: '779°C ANNULAR COMBUSTOR', pos: [-1.51, 2.15, 0], side: 'left' }
      ];
      case 10: return [
        { label: '19T→65T 90° BEVEL (3.42:1)', pos: [-0.15, 1.72, 0.2], side: 'left' },
        { label: 'EPICYCLIC PLANETARY (4.47:1)', pos: [0.25, 1.98, 0.2], side: 'right' }
      ];
      case 11: return [
        { label: 'COLLECTIVE + CYCLIC SYNC', pos: [0.4, 2.8, 0], side: 'right' },
        { label: '2,610 KG CLIMB LIFT', pos: [0, 4.3, 0], side: 'left' }
      ];
      case 12: return [
        { label: 'MAIN ROTOR (413 RPM)', pos: [2.2, 2.85, 0], side: 'right' },
        { label: 'M250-C47 TURBOSHAFT', pos: [-1.35, 2.05, 0], side: 'left' },
        { label: 'TAIL ROTOR LOCKED', pos: [-6.5, 1.85, 0.2], side: 'left' }
      ];
      default: return [];
    }
  }

  // ============================================================================
  // 8. REACT STAGE3DAPP COMPONENT
  // ============================================================================
  window.Stage3DApp = function Stage3DApp(props) {
    var timeSec = clamp(Number(props.timeSec) || 0, 0, 60);
    var mountRef = React.useRef(null);
    var engineRef = React.useRef(null);

    // Initialize WebGLRenderer & Scene once
    if (!engineRef.current && typeof document !== 'undefined') {
      // Lazy-init in useEffect
    }

    React.useEffect(function () {
      var container = mountRef.current;
      if (!container) return;

      var renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: 'high-performance',
        preserveDrawingBuffer: true
      });
      renderer.setSize(1080, 1920);
      renderer.setPixelRatio(1);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      var scene = new THREE.Scene();
      scene.background = new THREE.Color(0x0E1015);
      scene.fog = new THREE.FogExp2(0x0E1015, 0.014);

      var keyLight = new THREE.DirectionalLight(0xFFFBEB, 1.45);
      keyLight.position.set(12, 22, 14);
      scene.add(keyLight);

      var fillLight = new THREE.DirectionalLight(0x7DD3FC, 0.65);
      fillLight.position.set(-14, 10, -10);
      scene.add(fillLight);

      scene.add(new THREE.AmbientLight(0x94A3B8, 0.55));

      var camera = new THREE.PerspectiveCamera(38, 1080 / 1920, 0.25, 250);
      var microCamera = new THREE.PerspectiveCamera(32, 1080 / 980, 0.1, 100);

      var world = buildHelicopterWorld(scene);
      engineRef.current = {
        renderer: renderer,
        scene: scene,
        camera: camera,
        microCamera: microCamera,
        world: world
      };

      return function () {
        renderer.dispose();
        engineRef.current = null;
      };
    }, []);

    // Compute state for current timeSec
    var st = getSceneState(timeSec);
    var kin = getKinematics(timeSec);
    var beatSync = getBeatSyncState(timeSec);
    var sc = st.scene;
    var prev = st.prev;
    var b = st.blend;
    var lt = st.localT;

    // Render synchronously when engineRef is ready
    var projectedCallouts = [];
    var splitFactor = lerp(prev.split ? 1 : 0, sc.split ? 1 : 0, b);
    var topVpH = Math.round(lerp(1920, 940, splitFactor));

    if (engineRef.current) {
      var eng = engineRef.current;
      var w = eng.world;
      var cam = eng.camera;
      var mCam = eng.microCamera;
      var ren = eng.renderer;

      // 1) Update Helicopter Kinematics
      w.heliRoot.position.y = kin.hoverY;
      w.heliRoot.rotation.z = kin.fusePitch;
      w.heliRoot.rotation.y = kin.yawSpin;

      // Grid scroll in Scene 7
      w.gridTex.offset.x = (kin.gridScrollX * 0.25) % 1;

      // Swashplate & Collective / Cyclic
      var collOffset = ((kin.collective - 8.5) / 6.0) * 0.14;
      w.lowerSwashGrp.position.y = 2.34 + collOffset;
      w.lowerSwashGrp.rotation.z = -(kin.cyclicTilt * Math.PI) / 180;
      w.upperSwashSpinGrp.rotation.y = kin.phaseMr;

      for (var sv = 0; sv < w.servoPistons.length; sv++) {
        w.servoPistons[sv].rod.position.y = 2.24 + collOffset * 0.85;
      }

      // Main Rotor & Individual Blade Feathering θ(ψ)
      w.rotorSpinGrp.rotation.y = kin.phaseMr;
      for (var bi = 0; bi < 4; bi++) {
        var psi = kin.phaseMr + (bi / 4) * Math.PI * 2;
        var thetaDeg = kin.collective + kin.cyclicTilt * Math.cos(psi);
        w.bladePitchGroups[bi].rotation.x = (thetaDeg * Math.PI) / 180;
      }

      // Dynamically connect each pitch link from upper swashplate lug to blade pitch horn tip
      w.mastStationGrp.updateMatrixWorld(true);
      var invMast = new THREE.Matrix4().copy(w.mastStationGrp.matrixWorld).invert();
      var upVec = new THREE.Vector3(0, 1, 0);
      for (var pli = 0; pli < 4; pli++) {
        var pStart = w.pitchLugLocals[pli].clone().applyMatrix4(w.upperSwashSpinGrp.matrixWorld).applyMatrix4(invMast);
        var pEnd = new THREE.Vector3(0.06, -0.02, 0.25).applyMatrix4(w.bladePitchGroups[pli].matrixWorld).applyMatrix4(invMast);
        var pDir = new THREE.Vector3().subVectors(pEnd, pStart);
        var pLen = Math.max(0.05, pDir.length());
        w.pitchLinks[pli].position.copy(pStart).addScaledVector(pDir, 0.5);
        w.pitchLinks[pli].quaternion.setFromUnitVectors(upVec, pDir.normalize());
        w.pitchLinks[pli].scale.set(1, pLen / 0.38, 1);
      }

      // Tail Rotor
      w.tailSpinGrp.rotation.z = kin.phaseTr;

      // Turboshaft & Animated Brayton Flow Beads
      w.n1RotorGrp.rotation.x = kin.phaseN1;
      w.n2RotorGrp.rotation.x = kin.phaseN2;
      for (var ebi = 0; ebi < w.engFlowBeads.length; ebi++) {
        var ebItem = w.engFlowBeads[ebi];
        var ebU = (timeSec * ebItem.speed + ebItem.offset) % 1;
        ebItem.mesh.position.copy(ebItem.curve.getPointAt(ebU));
      }

      // Scene 3 Airfoil Flow Streamline Beads
      for (var abi = 0; abi < w.airfoilFlowBeads.length; abi++) {
        var abItem = w.airfoilFlowBeads[abi];
        var abU = (timeSec * abItem.speed + abItem.offset) % 1;
        abItem.mesh.position.copy(abItem.curve.getPointAt(abU));
      }

      // Main Gearbox (Inverse Meshing Ratios)
      w.mgbInShaftGrp.rotation.x = kin.phaseEngOut;
      w.bevelRingSunGrp.rotation.y = kin.phaseBevelRing;
      w.carrierGrp.rotation.y = kin.phaseMr;
      for (var pi = 0; pi < w.planetMeshGroups.length; pi++) {
        w.planetMeshGroups[pi].rotation.y = kin.phasePlanetRel;
      }

      // 1b) Animate Pilot Cockpit Controls (Collective Lever, Cyclic Stick, Anti-Torque Pedals)
      var collNorm = clamp((kin.collective - 2.0) / 12.0, 0, 1);
      w.collectiveLeverGrp.rotation.x = lerp(0.10, 0.62, collNorm);
      w.cyclicStickGrp.rotation.x = -(kin.cyclicTilt * Math.PI / 180) * 2.6;
      w.cyclicStickGrp.rotation.z = Math.sin(timeSec * 1.4) * (kin.cyclicTilt > 0.5 ? 0.08 : 0.0);
      w.leftPedalGrp.position.z = -0.34 - kin.pedalInput * 0.075;
      w.rightPedalGrp.position.z = -0.34 + kin.pedalInput * 0.075;

      // 2) Scene-Specific Visibility with Smooth Transitions
      function isAirframeSolid(idx) {
        return (idx <= 2 || idx === 6 || idx === 7 || idx === 8 || idx >= 11);
      }
      function isAirframeWire(idx) {
        return (idx === 3 || idx === 4 || idx === 5);
      }
      function setMatsOpacity(mats, op, baseCanopyOp) {
        for (var mi = 0; mi < mats.length; mi++) {
          var m = mats[mi];
          var targetOp = (m === w.airframeMats[4] && baseCanopyOp !== undefined) ? op * baseCanopyOp : op;
          m.transparent = targetOp < 0.99;
          m.opacity = targetOp;
          m.depthWrite = targetOp > 0.5;
        }
      }

      var prevIdx = st.idx > 0 ? st.idx - 1 : st.idx;
      var solidOp = lerp(isAirframeSolid(prevIdx) ? 1 : 0, isAirframeSolid(st.idx) ? 1 : 0, b);
      var wireOp = lerp(isAirframeWire(prevIdx) ? 1 : 0, isAirframeWire(st.idx) ? 1 : 0, b);

      w.airframeGrp.visible = (solidOp > 0.01 || wireOp > 0.01);
      if (wireOp > 0.5 && solidOp < 0.5) {
        w.fuseMesh.material = w.matWireCutaway;
        w.matWireCutaway.opacity = 0.22 * wireOp;
        setMatsOpacity(w.airframeMats, solidOp, 0.85);
        w.canopyMesh.visible = false;
      } else {
        w.fuseMesh.material = w.matAirWhite;
        setMatsOpacity(w.airframeMats, Math.max(solidOp, wireOp * 0.25), 0.85);
        w.canopyMesh.visible = solidOp > 0.05;
      }

      var engOp = lerp(prevIdx === 9 ? 1 : 0, st.idx === 9 ? 1 : 0, b);
      w.engineGrp.visible = engOp > 0.01;
      if (w.engineGrp.visible) setMatsOpacity(w.engMats, engOp);

      var mgbOp = lerp(prevIdx === 10 ? 1 : 0, st.idx === 10 ? 1 : 0, b);
      w.mgbGrp.visible = mgbOp > 0.01;
      if (w.mgbGrp.visible) setMatsOpacity(w.mgbMats, mgbOp);

      w.mastStationGrp.visible = (engOp < 0.95);

      // Force Arrows & Downwash Rings
      w.liftArrow.visible = (st.idx === 1 || st.idx === 6 || st.idx >= 11);
      w.liftArrow.scale.y = clamp(kin.liftKg / 2268, 0.3, 1.35);
      w.liftArrow.rotation.z = st.idx === 6 ? -0.12 : 0;

      w.tailArrow.visible = (st.idx === 8);
      w.torqueRing.visible = (st.idx === 7);
      w.torqueRing.rotation.z = -timeSec * 1.4;

      var showVortex = (st.idx <= 2 || st.idx === 6 || st.idx >= 11);
      for (var vi = 0; vi < w.vortexParticles.length; vi++) {
        var vObj = w.vortexParticles[vi];
        vObj.mesh.visible = showVortex;
        if (showVortex) {
          var vPhase = (timeSec * 0.9 + vi / 24) % 1;
          var vAng = kin.phaseMr + (vi / 24) * Math.PI * 2 * 3.0;
          var vRad = 4.6 - vPhase * 1.1;
          vObj.mesh.position.set(Math.cos(vAng) * vRad, 2.75 - vPhase * 2.4, Math.sin(vAng) * vRad);
          vObj.mesh.rotation.y = -vAng;
          vObj.mesh.scale.x = 0.6 + 0.8 * Math.sin(vPhase * Math.PI);
        }
      }

      var showDownwash = (st.idx === 1 || st.idx === 6 || st.idx >= 11);
      for (var di = 0; di < w.downwashRings.length; di++) {
        var ring = w.downwashRings[di];
        ring.visible = showDownwash;
        if (showDownwash) {
          var phase = (timeSec * 0.85 + di / 3) % 1;
          ring.position.y = 2.5 - phase * (2.3 + kin.hoverY);
          var scR = 0.75 + phase * 0.45;
          ring.scale.set(scR, scR, 1);
          ring.material.opacity = 1 - phase;
          ring.material.transparent = true;
        }
      }

      // 3) Smooth Damped Camera Interpolation (Safe Zone y=390..1460)
      var fov = lerp(prev.fov, sc.fov, b);
      var dist0 = prev.dist1 !== undefined ? lerp(prev.dist, prev.dist1, 1) : prev.dist;
      var dist1 = sc.dist1 !== undefined ? lerp(sc.dist, sc.dist1, lt) : sc.dist;
      var dist = lerp(dist0, dist1, b);

      var az = lerp(prev.az1, lerp(sc.az0, sc.az1, lt), b) * Math.PI / 180;
      var el = lerp(prev.el1, lerp(sc.el0, sc.el1, lt), b) * Math.PI / 180;

      function getHoverTrack(idx) {
        return (idx === 3 || idx === 4 || idx === 5 || idx === 8 || idx === 9 || idx === 10) ? 1.0 : (idx >= 11 ? 0.5 : 0.25);
      }
      var hoverTrack = lerp(getHoverTrack(prevIdx), getHoverTrack(st.idx), b);
      var tx = lerp(prev.target[0], sc.target[0], b);
      var ty = lerp(prev.target[1], sc.target[1], b) + kin.hoverY * hoverTrack;
      var tz = lerp(prev.target[2], sc.target[2], b);

      cam.fov = fov;
      cam.aspect = 1080 / topVpH;
      cam.updateProjectionMatrix();

      cam.position.set(
        tx + dist * Math.cos(el) * Math.sin(az),
        ty + dist * Math.sin(el),
        tz + dist * Math.cos(el) * Math.cos(az)
      );
      cam.lookAt(tx, ty, tz);
      cam.updateMatrixWorld();

      // 4) Render Single or Smoothly Blended Split-Screen Cutaway
      var botVpH = 1920 - topVpH;
      if (botVpH > 2) {
        ren.setScissorTest(true);
        // Top half (screen y = 0..topVpH -> WebGL y = botVpH..1920)
        ren.setViewport(0, botVpH, 1080, topVpH);
        ren.setScissor(0, botVpH, 1080, topVpH);
        ren.render(eng.scene, cam);

        // Bottom half (screen y = topVpH..1920 -> WebGL y = 0..botVpH)
        ren.setViewport(0, 0, 1080, botVpH);
        ren.setScissor(0, 0, 1080, botVpH);
        var activeSplitSc = sc.split ? sc : prev;
        var activeSplitIdx = sc.split ? st.idx : prevIdx;
        mCam.fov = activeSplitSc.microFov || 32;
        mCam.aspect = 1080 / botVpH;
        mCam.updateProjectionMatrix();
        var mAz = (activeSplitSc.microAz || 0) * Math.PI / 180;
        var mEl = (activeSplitSc.microEl || 6) * Math.PI / 180;
        var md = activeSplitSc.microDist || 2.4;
        var mt = activeSplitSc.microTarget || [0, 0, 0];
        var isAirfoil = activeSplitSc.splitMode === 'airfoil';
        var isCockpit = activeSplitSc.splitMode && activeSplitSc.splitMode.indexOf('cockpit') === 0;
        var mtY = mt[1] + ((isAirfoil || isCockpit) ? 0 : kin.hoverY);
        mCam.position.set(
          mt[0] + md * Math.cos(mEl) * Math.sin(mAz),
          mtY + md * Math.sin(mEl),
          mt[2] + md * Math.cos(mEl) * Math.cos(mAz)
        );
        mCam.lookAt(mt[0], mtY, mt[2]);
        var subScene = isAirfoil ? w.microAirfoilScene : (isCockpit ? w.microCockpitScene : eng.scene);
        ren.render(subScene, mCam);
        ren.setScissorTest(false);
      } else {
        ren.setScissorTest(false);
        ren.setViewport(0, 0, 1080, 1920);
        ren.render(eng.scene, cam);
      }

      // 5) Project 3D Callout Anchors to 2D Screen Space (Collision-Free!)
      w.heliRoot.updateMatrixWorld(true);
      var rawCallouts = getSceneCallouts(st.idx);
      var maxBy = splitFactor > 0.5 ? (topVpH - 58) : 1402;
      for (var ci = 0; ci < rawCallouts.length; ci++) {
        var co = rawCallouts[ci];
        var v = new THREE.Vector3(co.pos[0], co.pos[1], co.pos[2]).applyMatrix4(w.heliRoot.matrixWorld);
        v.project(cam);
        var sx = (v.x * 0.5 + 0.5) * 1080;
        var sy = (-v.y * 0.5 + 0.5) * topVpH;
        if (sx >= 40 && sx <= 1040 && sy >= 360 && sy <= (splitFactor > 0.5 ? topVpH - 30 : 1470)) {
          var estW = co.label.length * 12.6 + 32;
          var maxBx = 880 - estW;
          var bx = co.side === 'right'
            ? clamp(sx + 70, 48, maxBx)
            : clamp(sx - 70 - estW, 48, maxBx);
          var by = clamp(sy - 56, 376, maxBy);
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
      }
      // De-overlap callout boxes vertically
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
    // 9. SIGNATURE RETRO-TECHNICAL HUD (1080x1920)
    // ============================================================================
    var meterVal = sc.meterLabel === 'TORQUE' ? kin.torqueNm :
      sc.meterLabel === 'THRUST' ? kin.tailThrustN :
      sc.meterLabel === 'MGT' ? kin.mgtC : kin.liftKg;
    var meterPct = clamp(meterVal / sc.meterMax, 0, 1);
    var forceBarHeight = Math.round(lerp(860, 480, splitFactor));

    return e('div', {
      style: {
        width: 1080, height: 1920, position: 'relative', overflow: 'hidden',
        background: '#0E1015', fontFamily: '"Inter", "Segoe UI", sans-serif',
        userSelect: 'none'
      }
    },
      // WebGL Canvas Mount
      e('div', { ref: mountRef, style: { width: 1080, height: 1920, position: 'absolute', inset: 0, filter: beatSync.motionBlurPx > 0.2 ? ('blur(' + beatSync.motionBlurPx.toFixed(1) + 'px)') : 'none' } }),

      // Split-Screen Yellow Divider (smoothly tracks topVpH)
      splitFactor > 0.01 && e('div', {
        style: {
          position: 'absolute', left: 0, right: 0, top: topVpH - 2, height: 4,
          background: '#F5B727', boxShadow: '0 0 12px rgba(245,183,39,0.55)',
          opacity: splitFactor, zIndex: 15
        }
      }),

      // Split-Screen Bottom Input Label Pill
      splitFactor > 0.5 && e('div', {
        style: {
          position: 'absolute', left: 48, top: topVpH + 18, zIndex: 25,
          background: '#080A0E', border: '2px solid #38BDF8',
          color: '#38BDF8', padding: '8px 16px', fontSize: 18,
          fontWeight: 900, letterSpacing: '0.08em'
        }
      }, sc.splitMode === 'cockpit_collective' ? 'PILOT INPUT: COLLECTIVE PITCH LEVER' :
         sc.splitMode === 'cockpit_cyclic' ? 'PILOT INPUT: CYCLIC CONTROL JOYSTICK' :
         sc.splitMode === 'cockpit_pedals' ? 'PILOT INPUT: ANTI-TORQUE TAIL PEDALS' :
         sc.splitMode === 'airfoil' ? 'MICRO VIEW: NACA/SC1095 AIRFOIL' :
         'CUTAWAY VIEW: M250-C47 TURBOSHAFT'),

      // Finished Ending Resolved Status Pill (Scene 13)
      sc.isEnding && e('div', {
        style: {
          position: 'absolute', left: '50%', bottom: 280,
          transform: 'translateX(-50%)',
          zIndex: 30, background: '#080A0E', border: '2px solid #10B981',
          color: '#10B981', padding: '12px 26px', fontSize: 22,
          fontWeight: 900, letterSpacing: '0.12em', whiteSpace: 'nowrap'
        }
      }, 'FLIGHT SYSTEM LOCKED • ALL CONTROLS VERIFIED'),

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

      // Top-Left Engineering System Badge (x=48, y=56 — no slow-mo/real-speed label)
      e('div', {
        style: {
          position: 'absolute', left: 48, top: 56, zIndex: 30,
          background: '#080A0E',
          border: '2px solid #F5B727',
          color: '#F5B727',
          padding: '10px 18px', fontSize: 20, fontWeight: 900,
          letterSpacing: '0.10em'
        }
      }, 'BELL 407GXI • ' + (sc.isEnding ? 'SYSTEM LOCKED' : sc.split ? 'MICRO CUTAWAY' : '3D TELEMETRY')),

      // Top-Right Scene Counter
      e('div', {
        style: {
          position: 'absolute', right: 48, top: 56, zIndex: 30,
          background: '#080A0E', border: '2px solid #2E3442',
          color: '#94A3B8', padding: '10px 18px', fontSize: 20,
          fontWeight: 800, letterSpacing: '0.08em', fontVariantNumeric: 'tabular-nums'
        }
      }, String(sc.id).padStart(2, '0') + ' / 13'),

      // Top-Center Title Box (y=126, single-line headline)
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

      // Right-Side Vertical Force Bar (stays above split divider!)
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
              background: sc.meterLabel === 'MGT' || sc.meterLabel === 'TORQUE' ? '#FF6B2B' : '#F5B727'
            }
          }),
          // Hover equilibrium tick at 2,268 / 3,000 = 75.6%
          sc.meterLabel === 'LIFT' && e('div', {
            style: {
              position: 'absolute', left: 0, right: 0, bottom: '75.6%',
              height: 3, background: '#38BDF8'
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
        // Bottom-Left: Rotor & Tail RPM
        e('div', {
          style: {
            flex: 1, background: '#080A0E', border: '2px solid #FFFFFF',
            padding: '18px 24px'
          }
        },
          e('div', { style: { fontSize: 17, fontWeight: 800, color: '#94A3B8', letterSpacing: '0.1em' } },
            'MAIN ROTOR / TAIL RPM'),
          e('div', { style: { fontSize: 42, fontWeight: 900, color: '#F5B727', marginTop: 4, fontVariantNumeric: 'tabular-nums' } },
            Math.round(kin.rotorRpm) + ' ',
            e('span', { style: { fontSize: 22, color: '#FFFFFF' } }, 'RPM'),
            e('span', { style: { fontSize: 22, color: kin.tailRpm === 0 ? '#FF6B2B' : '#38BDF8', marginLeft: 14, fontVariantNumeric: 'tabular-nums' } },
              '/ ' + Math.round(kin.tailRpm))
          )
        ),
        // Bottom-Right: Blade Pitch & Lift
        e('div', {
          style: {
            flex: 1, background: '#080A0E', border: '2px solid #FFFFFF',
            padding: '18px 24px', textAlign: 'right'
          }
        },
          e('div', { style: { fontSize: 17, fontWeight: 800, color: '#94A3B8', letterSpacing: '0.1em' } },
            'BLADE PITCH / LIFT'),
          e('div', { style: { fontSize: 42, fontWeight: 900, color: '#38BDF8', marginTop: 4, fontVariantNumeric: 'tabular-nums' } },
            kin.collective.toFixed(1) + '° ',
            e('span', { style: { fontSize: 22, color: '#FFFFFF', marginLeft: 10, fontVariantNumeric: 'tabular-nums' } },
              kin.liftKg + ' KG')
          )
        )
      )
    );
  };
})();
