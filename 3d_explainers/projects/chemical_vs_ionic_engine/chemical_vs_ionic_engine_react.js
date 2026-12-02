/**
 * Chemical Rocket Engine vs Ionic Engine — 3D Explainer & HUD
 * Retro-Technical Cel-Shaded 3D Engineering Studio (30.0s • 10 Scenes • 1080x1920)
 * Three.js r158 + React 18 UMD
 */
(function () {
  'use strict';

  window.TOTAL_DURATION = 30.0;
  var e = React.createElement;

  // ============================================================================
  // 1. MATH, EASING & BEAT-SYNC HELPERS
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

  var CHEM_ION_SCORE = window.CHEM_ION_SCORE || {};
  var BPM = CHEM_ION_SCORE.BPM || 128;
  var BEAT_SEC = CHEM_ION_SCORE.BEAT_SEC || (60.0 / BPM);
  var SCORE = CHEM_ION_SCORE.SCORE || [];
  var SCENES = CHEM_ION_SCORE.SCENES || [];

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
          var blurAmt = 3.0 * (1.0 - dt / 0.032);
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
    t = clamp(t, 0, 30.0);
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

  // ============================================================================
  // 2. CONTINUOUS KINEMATICS & TELEMETRY SIMULATOR
  // ============================================================================
  function getKinematics(t) {
    t = clamp(t, 0, 30.0);

    // Chemical turbopump ramps up in Scene 1->2, stays active through Scene 4,
    // idles during Ion focus (Scenes 5-8), and roars back in Scenes 9-10
    var chemActive = (t >= 2.6 && t < 11.25) || (t >= 23.2);
    var chemRamp = t < 2.8125 ? smoothstep(0.4, 2.8125, t) * 0.25 :
      (t < 11.25 ? 1.0 : (t < 23.2 ? 0.18 : smoothstep(23.2, 24.0, t)));

    // Ion thruster ramps up in Scene 5..8 and stays active in Scenes 9-10
    var ionRamp = t < 11.25 ? 0.15 :
      (t < 15.0 ? smoothstep(11.25, 14.5, t) : 1.0);

    // Continuous phase integration for turbopump + meshing gear train
    var dt = 0.04;
    var steps = Math.floor(t / dt);
    var rem = t - steps * dt;
    var phasePump = 0;
    var phaseIon = 0;

    function pumpOmegaAt(tau) {
      var isSlow = (tau >= 5.625 && tau < 8.4375) || (tau >= 15.0 && tau < 20.625) || (tau >= 23.4375 && tau < 26.25);
      var slowScale = isSlow ? 0.08 : 1.0;
      var active = tau < 2.8125 ? smoothstep(0.3, 2.8125, tau) * 0.35 :
        (tau < 11.25 ? 1.0 : (tau < 23.2 ? 0.15 : 1.0));
      return 34.0 * active * slowScale;
    }

    function ionOmegaAt(tau) {
      var isSlow = (tau >= 5.625 && tau < 8.4375) || (tau >= 15.0 && tau < 20.625) || (tau >= 23.4375 && tau < 26.25);
      var slowScale = isSlow ? 0.14 : 1.0;
      var active = tau < 11.25 ? 0.25 : 1.0;
      return 12.0 * active * slowScale;
    }

    for (var s = 0; s < steps; s++) {
      var midT = (s + 0.5) * dt;
      phasePump += pumpOmegaAt(midT) * dt;
      phaseIon += ionOmegaAt(midT) * dt;
    }
    phasePump += pumpOmegaAt(t - rem * 0.5) * rem;
    phaseIon += ionOmegaAt(t - rem * 0.5) * rem;

    var chemPlumeOn = (t >= 8.2 && t < 11.4) || (t >= 23.3);
    var chemPlumePower = t >= 8.2 && t < 11.4 ? smoothstep(8.2, 8.8, t) :
      (t >= 23.3 ? smoothstep(23.3, 23.9, t) : 0.0);

    var ionPlumeOn = (t >= 17.6);
    var ionPlumePower = t >= 17.6 ? smoothstep(17.6, 18.4, t) : 0.0;

    return {
      chemActive: chemActive,
      chemRamp: chemRamp,
      ionRamp: ionRamp,
      phasePump: phasePump,
      phaseIon: phaseIon,
      chemPlumePower: chemPlumePower,
      ionPlumePower: ionPlumePower,
      chemThrustKn: Math.round(2256 * (chemPlumeOn ? chemPlumePower : 0.12 * chemRamp)),
      pumpRpm: Math.round(32000 * chemRamp),
      chamberBar: Math.round(300 * chemRamp),
      chemExhaustMs: Math.round(3207 * (chemPlumeOn ? chemPlumePower : 0.15)),
      xeFlowMgs: (5.74 * ionRamp).toFixed(2),
      magGauss: Math.round(300 * ionRamp),
      gridVolts: Math.round(1800 * (t >= 17.5 ? smoothstep(17.5, 18.2, t) : 0.2 * ionRamp)),
      ionIsp: Math.round(4190 * (ionPlumeOn ? ionPlumePower : 0.1 * ionRamp)),
      ionExhaustKms: (41.1 * (ionPlumeOn ? ionPlumePower : 0.1)).toFixed(1)
    };
  }

  // ============================================================================
  // 3. CEL-SHADING MATERIALS, OUTLINES & STUDIO GRID TEXTURES
  // ============================================================================
  var TOON_GRADIENT = null;
  function getToonGradient() {
    if (TOON_GRADIENT) return TOON_GRADIENT;
    var data = new Uint8Array([70, 170, 255]);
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
      side: opts.doubleSide ? THREE.DoubleSide : THREE.FrontSide,
      depthWrite: opts.depthWrite !== undefined ? opts.depthWrite : !opts.transparent
    });
  }

  function addOutline(mesh, scaleOffset) {
    scaleOffset = scaleOffset || 1.024;
    var outline = new THREE.Mesh(mesh.geometry, OUTLINE_MAT);
    outline.scale.setScalar(scaleOffset);
    outline.userData.isOutline = true;
    mesh.add(outline);
    return outline;
  }

  function makeCelMesh(geo, mat, outlineScale) {
    var m = new THREE.Mesh(geo, mat);
    if (outlineScale !== false) {
      addOutline(m, outlineScale || 1.024);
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

    ctx.strokeStyle = 'rgba(56, 66, 86, 0.45)';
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
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(14, 14);
    tex.anisotropy = 4;
    return tex;
  }

  // ============================================================================
  // 4. PROCEDURAL MECHANICAL GEOMETRY BUILDERS
  // ============================================================================
  // Spur gear geometry extruded cleanly in XY plane (rotates strictly around Z!)
  function createSpurGearGeometry(teeth, outerR, innerR, thickness) {
    var shape = new THREE.Shape();
    var step = (Math.PI * 2) / teeth;
    for (var i = 0; i < teeth; i++) {
      var a0 = i * step;
      var a1 = a0 + step * 0.22;
      var a2 = a0 + step * 0.34;
      var a3 = a0 + step * 0.66;
      var a4 = a0 + step * 0.78;
      if (i === 0) shape.moveTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
      else shape.lineTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
      shape.lineTo(Math.cos(a1) * innerR, Math.sin(a1) * innerR);
      shape.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
      shape.lineTo(Math.cos(a3) * outerR, Math.sin(a3) * outerR);
      shape.lineTo(Math.cos(a4) * innerR, Math.sin(a4) * innerR);
    }
    shape.closePath();

    var bore = new THREE.Path();
    bore.absarc(0, 0, innerR * 0.36, 0, Math.PI * 2, true);
    shape.holes.push(bore);

    var geo = new THREE.ExtrudeGeometry(shape, {
      depth: thickness,
      bevelEnabled: true,
      bevelThickness: 0.008,
      bevelSize: 0.008,
      bevelSegments: 2
    });
    geo.translate(0, 0, -thickness * 0.5);
    return geo;
  }

  function createHelixTube(radius, pitch, turns, tubeR, radialSegs, tubularSegs) {
    var pts = [];
    var count = Math.max(24, Math.floor(turns * 28));
    for (var i = 0; i <= count; i++) {
      var u = i / count;
      var ang = u * turns * Math.PI * 2;
      pts.push(new THREE.Vector3(
        Math.cos(ang) * radius,
        (u - 0.5) * pitch * turns,
        Math.sin(ang) * radius
      ));
    }
    var curve = new THREE.CatmullRomCurve3(pts);
    return new THREE.TubeGeometry(curve, tubularSegs || 64, tubeR, radialSegs || 8, false);
  }

  // ============================================================================
  // 5. BUILD COMPLETE 3D WORLD (>= 8 DISTINCT ASSEMBLIES)
  // ============================================================================
  function buildWorld() {
    var scene = new THREE.Scene();
    scene.background = new THREE.Color(0x181B22);
    scene.fog = new THREE.Fog(0x181B22, 18, 42);

    // Studio Three-Point + Rim Lighting
    var hemi = new THREE.HemisphereLight(0xE2E8F0, 0x1E293B, 0.85);
    scene.add(hemi);

    var keyLight = new THREE.DirectionalLight(0xFFF3E0, 1.35);
    keyLight.position.set(6, 11, 9);
    scene.add(keyLight);

    var rimCool = new THREE.DirectionalLight(0x38BDF8, 0.65);
    rimCool.position.set(-8, 6, -7);
    scene.add(rimCool);

    var rimWarm = new THREE.DirectionalLight(0xF5B727, 0.45);
    rimWarm.position.set(7, -2, -6);
    scene.add(rimWarm);

    // Shared Cel Materials
    var matSteelDark = makeCelMat(0x2B313E);
    var matSteelMid = makeCelMat(0x4B5568);
    var matTitanium = makeCelMat(0x94A3B8);
    var matCopper = makeCelMat(0xD97736);
    var matGold = makeCelMat(0xF5B727);
    var matCryoBlue = makeCelMat(0x38BDF8);
    var matFuelAmber = makeCelMat(0xFF6B2B);
    var matCeramic = makeCelMat(0xE2E8F0);
    var matSmCo = makeCelMat(0x7C3AED);
    var matCathodeHot = makeCelMat(0xFF8A3D, { emissive: 0xFF5500, emissiveIntensity: 0.75 });
    var matChemFlameCore = makeCelMat(0xFFFBEB, { emissive: 0xFFD166, emissiveIntensity: 1.1, transparent: true, opacity: 0.92, doubleSide: true });
    var matChemFlameOuter = makeCelMat(0xFF6B2B, { emissive: 0xFF4500, emissiveIntensity: 0.85, transparent: true, opacity: 0.62, doubleSide: true });
    var matIonPlumeCore = makeCelMat(0x00E5FF, { emissive: 0x00E5FF, emissiveIntensity: 1.0, transparent: true, opacity: 0.82, doubleSide: true });
    var matIonPlumeOuter = makeCelMat(0x6366F1, { emissive: 0x4F46E5, emissiveIntensity: 0.7, transparent: true, opacity: 0.42, doubleSide: true });

    // ------------------------------------------------------------------------
    // STUDIO FLOOR & ENGINEERING GRID WALL
    // ------------------------------------------------------------------------
    var gridTex = makeEngineeringGridTexture();
    var studioMat = new THREE.MeshBasicMaterial({ map: gridTex });
    var floor = new THREE.Mesh(new THREE.PlaneGeometry(40, 40), studioMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -3.4;
    scene.add(floor);

    var backWall = new THREE.Mesh(new THREE.PlaneGeometry(40, 24), studioMat);
    backWall.position.set(0, 6.0, -9.5);
    scene.add(backWall);

    // ========================================================================
    // ASSEMBLY 1: DUAL TEST-STAND & CRYO / HV GANTRY
    // ========================================================================
    var testStandGroup = new THREE.Group();
    scene.add(testStandGroup);

    // Base plinths & blast trench
    var baseBeam = makeCelMesh(new THREE.BoxGeometry(8.6, 0.34, 2.6), matSteelDark);
    baseBeam.position.set(0, -3.23, 0);
    testStandGroup.add(baseBeam);

    var blastRing = makeCelMesh(new THREE.CylinderGeometry(0.95, 1.15, 0.28, 24), matSteelMid);
    blastRing.position.set(-2.4, -2.95, 0);
    testStandGroup.add(blastRing);

    var ionPad = makeCelMesh(new THREE.CylinderGeometry(0.92, 1.05, 0.24, 24), matSteelMid);
    ionPad.position.set(2.4, -2.97, 0);
    testStandGroup.add(ionPad);

    // Overhead gantry crossbar + vertical columns
    [-4.0, 4.0].forEach(function (px) {
      var col = makeCelMesh(new THREE.BoxGeometry(0.28, 5.8, 0.34), matSteelDark);
      col.position.set(px, -0.2, -0.85);
      testStandGroup.add(col);
    });
    var topBeam = makeCelMesh(new THREE.BoxGeometry(8.4, 0.30, 0.42), matSteelMid);
    topBeam.position.set(0, 2.65, -0.85);
    testStandGroup.add(topBeam);

    // Structural mounting struts to Chemical (-2.4) & Ionic (+2.4)
    [-2.4, 2.4].forEach(function (ex) {
      var arm = makeCelMesh(new THREE.BoxGeometry(0.32, 0.24, 0.95), matTitanium);
      arm.position.set(ex, 2.42, -0.38);
      testStandGroup.add(arm);
    });

    // ========================================================================
    // CHEMICAL ENGINE ROOT (x = -2.4)
    // ========================================================================
    var chemRoot = new THREE.Group();
    chemRoot.position.set(-2.4, 0, 0);
    scene.add(chemRoot);

    // ========================================================================
    // ASSEMBLY 2: 32,000 RPM FULL-FLOW DUAL TURBOPUMP + 3-SHAFT GEAR TRAIN
    // ========================================================================
    var turbopumpGroup = new THREE.Group();
    turbopumpGroup.position.set(0, 1.65, 0);
    chemRoot.add(turbopumpGroup);

    // Central Powerhead Spine
    var powerheadCore = makeCelMesh(new THREE.CylinderGeometry(0.24, 0.28, 0.65, 20), matSteelMid);
    turbopumpGroup.add(powerheadCore);

    // Left: LOX Preburner + Impeller (Cryo Blue/Titanium)
    var loxPumpWrap = new THREE.Group();
    loxPumpWrap.position.set(-0.56, 0.14, 0);
    turbopumpGroup.add(loxPumpWrap);

    var loxCasing = makeCelMesh(new THREE.CylinderGeometry(0.30, 0.34, 0.46, 20, 1, false, 0, Math.PI * 1.45), matCryoBlue);
    loxPumpWrap.add(loxCasing);

    // Spin-group wrapped around Z axis (Kinematics Law: rotate parent for orientation, spin child on .rotation.z!)
    var loxImpellerAxis = new THREE.Group();
    loxImpellerAxis.rotation.x = Math.PI / 2;
    loxPumpWrap.add(loxImpellerAxis);
    var loxImpellerSpin = new THREE.Group();
    loxImpellerAxis.add(loxImpellerSpin);
    var loxHub = makeCelMesh(new THREE.CylinderGeometry(0.10, 0.10, 0.36, 14), matTitanium);
    loxHub.rotation.x = Math.PI / 2;
    loxImpellerSpin.add(loxHub);
    for (var lv = 0; lv < 6; lv++) {
      var lVane = makeCelMesh(new THREE.BoxGeometry(0.22, 0.035, 0.18), matCeramic);
      var la = (lv / 6) * Math.PI * 2;
      lVane.position.set(Math.cos(la) * 0.14, Math.sin(la) * 0.14, 0);
      lVane.rotation.z = la + 0.35;
      loxImpellerSpin.add(lVane);
    }

    // Right: LCH4 Preburner + Impeller (Fuel Amber/Copper)
    var fuelPumpWrap = new THREE.Group();
    fuelPumpWrap.position.set(0.56, 0.14, 0);
    turbopumpGroup.add(fuelPumpWrap);

    var fuelCasing = makeCelMesh(new THREE.CylinderGeometry(0.30, 0.34, 0.46, 20, 1, false, Math.PI * 0.55, Math.PI * 1.45), matFuelAmber);
    fuelPumpWrap.add(fuelCasing);

    var fuelImpellerAxis = new THREE.Group();
    fuelImpellerAxis.rotation.x = Math.PI / 2;
    fuelPumpWrap.add(fuelImpellerAxis);
    var fuelImpellerSpin = new THREE.Group();
    fuelImpellerAxis.add(fuelImpellerSpin);
    var fuelHub = makeCelMesh(new THREE.CylinderGeometry(0.10, 0.10, 0.36, 14), matCopper);
    fuelHub.rotation.x = Math.PI / 2;
    fuelImpellerSpin.add(fuelHub);
    for (var fv = 0; fv < 6; fv++) {
      var fVane = makeCelMesh(new THREE.BoxGeometry(0.22, 0.035, 0.18), matGold);
      var fa = (fv / 6) * Math.PI * 2;
      fVane.position.set(Math.cos(fa) * 0.14, Math.sin(fa) * 0.14, 0);
      fVane.rotation.z = fa - 0.35;
      fuelImpellerSpin.add(fVane);
    }

    // 3-Shaft External Meshing Gear Train (Kinematics Law: (+, -, +) alternating, exact Z1/Z2 ratios!)
    // Placed cleanly on front accessory gearbox face (z = +0.26)
    var gearTrainGroup = new THREE.Group();
    gearTrainGroup.position.set(-0.22, 0.02, 0.32);
    turbopumpGroup.add(gearTrainGroup);

    var g1Geo = createSpurGearGeometry(16, 0.155, 0.125, 0.06);
    var g2Geo = createSpurGearGeometry(12, 0.120, 0.095, 0.06);
    var g3Geo = createSpurGearGeometry(20, 0.195, 0.160, 0.06);

    var gear1 = makeCelMesh(g1Geo, matGold);
    gear1.position.set(0, 0, 0);
    gearTrainGroup.add(gear1);

    // Pitch center distance d12 = r1_pitch + r2_pitch = 0.140 + 0.105 = 0.245
    var gear2 = makeCelMesh(g2Geo, matTitanium);
    gear2.position.set(0.245, 0, 0);
    gearTrainGroup.add(gear2);

    // Pitch center distance d23 = r2_pitch + r3_pitch = 0.105 + 0.175 = 0.280
    var gear3 = makeCelMesh(g3Geo, matCopper);
    gear3.position.set(0.245 + 0.280, 0, 0);
    gearTrainGroup.add(gear3);

    // ========================================================================
    // ASSEMBLY 3: 300-BAR COAXIAL SWIRL INJECTOR & HIGH-PRESSURE FEED LINES
    // ========================================================================
    var injectorGroup = new THREE.Group();
    injectorGroup.position.set(0, 0.96, 0);
    chemRoot.add(injectorGroup);

    // Upper Main Injector Dome
    var domeShell = makeCelMesh(new THREE.CylinderGeometry(0.46, 0.52, 0.34, 24, 1, false, 0, Math.PI * 1.4), matSteelMid);
    domeShell.position.y = 0.16;
    injectorGroup.add(domeShell);

    // Copper-Alloy Coaxial Injector Faceplate
    var faceplate = makeCelMesh(new THREE.CylinderGeometry(0.47, 0.47, 0.09, 24), matCopper);
    faceplate.position.y = -0.04;
    injectorGroup.add(faceplate);

    // Coaxial Swirl Element Nozzles protruding from faceplate
    for (var ix = 0; ix < 8; ix++) {
      var ia = (ix / 8) * Math.PI * 2;
      var ir = 0.27;
      var swEl = makeCelMesh(new THREE.CylinderGeometry(0.048, 0.055, 0.12, 12), matGold);
      swEl.position.set(Math.cos(ia) * ir, -0.10, Math.sin(ia) * ir);
      injectorGroup.add(swEl);
    }

    // Smooth thin TubeGeometry High-Pressure Feed Ducts (Turbopump -> Injector Dome)
    var loxCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.56, 0.50, 0),
      new THREE.Vector3(-0.66, 0.28, 0.12),
      new THREE.Vector3(-0.34, 0.18, 0.08)
    ]);
    var loxDuct = makeCelMesh(new THREE.TubeGeometry(loxCurve, 24, 0.068, 12, false), matCryoBlue);
    injectorGroup.add(loxDuct);

    var fuelCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.56, 0.50, 0),
      new THREE.Vector3(0.66, 0.28, 0.12),
      new THREE.Vector3(0.34, 0.18, 0.08)
    ]);
    var fuelDuct = makeCelMesh(new THREE.TubeGeometry(fuelCurve, 24, 0.068, 12, false), matFuelAmber);
    injectorGroup.add(fuelDuct);

    // ========================================================================
    // ASSEMBLY 4: REGENERATIVELY COOLED DE LAVAL BELL NOZZLE + MACH PLUME
    // ========================================================================
    var nozzleGroup = new THREE.Group();
    nozzleGroup.position.set(0, -0.35, 0);
    chemRoot.add(nozzleGroup);

    // Sculpted LatheGeometry profile for De Laval Combustion Chamber -> Throat -> Bell
    var nozzlePts = [
      new THREE.Vector2(0.45, 1.15),
      new THREE.Vector2(0.45, 0.78),
      new THREE.Vector2(0.24, 0.42), // Throat (D_t = 0.258m scaled)
      new THREE.Vector2(0.38, 0.05),
      new THREE.Vector2(0.62, -0.45),
      new THREE.Vector2(0.76, -0.92)  // Exit (D_e = 1.30m scaled)
    ];
    var outerBellGeo = new THREE.LatheGeometry(nozzlePts, 32, 0, Math.PI * 1.42);
    var outerBell = makeCelMesh(outerBellGeo, matSteelDark, 1.018);
    outerBell.material.side = THREE.DoubleSide;
    nozzleGroup.add(outerBell);

    // Inner Copper-Alloy (CuCrZr) Regenerative Liner (slightly smaller radius)
    var linerPts = nozzlePts.map(function (p) { return new THREE.Vector2(p.x - 0.045, p.y); });
    var innerLinerGeo = new THREE.LatheGeometry(linerPts, 28, 0, Math.PI * 1.42);
    var innerLiner = makeCelMesh(innerLinerGeo, matCopper, false);
    innerLiner.material.side = THREE.DoubleSide;
    nozzleGroup.add(innerLiner);

    // Structural Stiffening Rings around the bell
    [0.72, 0.42, -0.10, -0.62].forEach(function (ry, rIdx) {
      var rr = rIdx === 0 ? 0.48 : (rIdx === 1 ? 0.27 : (rIdx === 2 ? 0.48 : 0.69));
      var ring = makeCelMesh(new THREE.TorusGeometry(rr, 0.028, 10, 28, Math.PI * 1.42), matTitanium);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = ry;
      nozzleGroup.add(ring);
    });

    // Supersonic Mach-Diamond Exhaust Plume
    var chemPlumeGroup = new THREE.Group();
    chemPlumeGroup.position.set(0, -0.94, 0);
    nozzleGroup.add(chemPlumeGroup);

    var chemCore = new THREE.Mesh(new THREE.ConeGeometry(0.48, 2.2, 20, 1, true), matChemFlameCore);
    chemCore.rotation.x = Math.PI;
    chemCore.position.y = -1.05;
    chemPlumeGroup.add(chemCore);

    var chemOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.34, 2.4, 20, 1, true), matChemFlameOuter);
    chemOuter.position.y = -1.18;
    chemPlumeGroup.add(chemOuter);

    var machDiamonds = [];
    for (var md = 0; md < 4; md++) {
      var diamond = new THREE.Mesh(new THREE.OctahedronGeometry(0.24 - md * 0.035, 1), matChemFlameCore);
      diamond.scale.set(0.85, 1.55, 0.85);
      diamond.position.y = -0.38 - md * 0.44;
      chemPlumeGroup.add(diamond);
      machDiamonds.push(diamond);
    }

    // ========================================================================
    // IONIC ENGINE ROOT (x = +2.4)
    // ========================================================================
    var ionRoot = new THREE.Group();
    ionRoot.position.set(2.4, 0, 0);
    scene.add(ionRoot);

    // ========================================================================
    // ASSEMBLY 5: SUPERCRITICAL XENON TANK, PIEZO VALVE & BAO-W HOLLOW CATHODE
    // ========================================================================
    var xenonFeedGroup = new THREE.Group();
    xenonFeedGroup.position.set(0, 1.45, 0);
    ionRoot.add(xenonFeedGroup);

    // 186-bar Supercritical Xenon Pressure Vessel
    var xeTank = makeCelMesh(new THREE.SphereGeometry(0.36, 24, 18), matCryoBlue);
    xeTank.scale.set(1.0, 1.25, 1.0);
    xeTank.position.set(0, 0.36, 0);
    xenonFeedGroup.add(xeTank);

    var xeCollar = makeCelMesh(new THREE.TorusGeometry(0.36, 0.03, 10, 24), matSteelDark);
    xeCollar.rotation.x = Math.PI / 2;
    xeCollar.position.set(0, 0.36, 0);
    xenonFeedGroup.add(xeCollar);

    // Precision Piezo Micro-Valve (5.74 mg/s)
    var piezoValve = makeCelMesh(new THREE.BoxGeometry(0.22, 0.16, 0.22), matGold);
    piezoValve.position.set(0, -0.14, 0);
    xenonFeedGroup.add(piezoValve);

    // Smooth TubeGeometry micro-feed line into Hollow Cathode
    var xeFeedCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0, -0.22, 0),
      new THREE.Vector3(0.08, -0.38, 0.08),
      new THREE.Vector3(0, -0.54, 0)
    ]);
    var xeFeedLine = makeCelMesh(new THREE.TubeGeometry(xeFeedCurve, 16, 0.032, 10, false), matTitanium);
    xenonFeedGroup.add(xeFeedLine);

    // 1,100°C BaO-W Hollow Cathode Emitter
    var cathodeBody = makeCelMesh(new THREE.CylinderGeometry(0.11, 0.13, 0.34, 16), matCathodeHot);
    cathodeBody.position.set(0, -0.70, 0);
    xenonFeedGroup.add(cathodeBody);

    // ========================================================================
    // ASSEMBLY 6: SMCO RING-CUSP MAGNETIC DISCHARGE CHAMBER
    // ========================================================================
    var ionChamberGroup = new THREE.Group();
    ionChamberGroup.position.set(0, 0.32, 0);
    ionRoot.add(ionChamberGroup);

    // Cutaway Titanium-Steel Discharge Chamber Shell
    var chamberPts = [
      new THREE.Vector2(0.34, 0.56),
      new THREE.Vector2(0.56, 0.28),
      new THREE.Vector2(0.62, -0.10),
      new THREE.Vector2(0.62, -0.42)
    ];
    var chamberShell = makeCelMesh(new THREE.LatheGeometry(chamberPts, 28, 0, Math.PI * 1.45), matSteelMid, 1.02);
    chamberShell.material.side = THREE.DoubleSide;
    ionChamberGroup.add(chamberShell);

    // 4 SmCo Ring-Cusp Permanent Magnets (200-400 G)
    [0.42, 0.16, -0.10, -0.34].forEach(function (my, mi) {
      var mr = mi === 0 ? 0.44 : (mi === 1 ? 0.59 : 0.64);
      var magRing = makeCelMesh(new THREE.TorusGeometry(mr, 0.034, 10, 28, Math.PI * 1.45), matSmCo);
      magRing.rotation.x = Math.PI / 2;
      magRing.position.y = my;
      ionChamberGroup.add(magRing);
    });

    // Helical Electron Confinement Path (Spin-group around Z, oriented via parent Group)
    var electronHelixAxis = new THREE.Group();
    ionChamberGroup.add(electronHelixAxis);
    var electronHelixGeo = createHelixTube(0.28, 0.22, 3.2, 0.018, 8, 64);
    var electronHelix = new THREE.Mesh(electronHelixGeo, matIonPlumeCore);
    electronHelixAxis.add(electronHelix);

    // ========================================================================
    // ASSEMBLY 7: +1,800 V / -210 V DUAL MOLYBDENUM ELECTROSTATIC GRIDS
    // ========================================================================
    var gridsGroup = new THREE.Group();
    gridsGroup.position.set(0, -0.32, 0);
    ionRoot.add(gridsGroup);

    // Ceramic Al2O3 HV Insulator Standoffs
    for (var si = 0; si < 4; si++) {
      var sa = (si / 4) * Math.PI * 2 + Math.PI * 0.25;
      var standoff = makeCelMesh(new THREE.CylinderGeometry(0.042, 0.042, 0.26, 10), matCeramic);
      standoff.position.set(Math.cos(sa) * 0.66, 0, Math.sin(sa) * 0.66);
      gridsGroup.add(standoff);
    }

    // Screen Grid (+1,800 V)
    var screenGridWrap = new THREE.Group();
    screenGridWrap.position.y = 0.06;
    gridsGroup.add(screenGridWrap);
    var screenRim = makeCelMesh(new THREE.TorusGeometry(0.58, 0.042, 12, 28), matGold);
    screenRim.rotation.x = Math.PI / 2;
    screenGridWrap.add(screenRim);
    var screenDisc = makeCelMesh(new THREE.CylinderGeometry(0.56, 0.56, 0.025, 24), matCopper);
    screenGridWrap.add(screenDisc);

    // Accel Grid (-210 V)
    var accelGridWrap = new THREE.Group();
    accelGridWrap.position.y = -0.10;
    gridsGroup.add(accelGridWrap);
    var accelRim = makeCelMesh(new THREE.TorusGeometry(0.58, 0.042, 12, 28), matCryoBlue);
    accelRim.rotation.x = Math.PI / 2;
    accelGridWrap.add(accelRim);
    var accelDisc = makeCelMesh(new THREE.CylinderGeometry(0.56, 0.56, 0.025, 24), matTitanium);
    accelGridWrap.add(accelDisc);

    // ========================================================================
    // ASSEMBLY 8: EXTERNAL NEUTRALIZER CATHODE & COLLIMATED XE+ PLASMA PLUME
    // ========================================================================
    var neutralizerGroup = new THREE.Group();
    neutralizerGroup.position.set(0, -0.58, 0);
    ionRoot.add(neutralizerGroup);

    // External Neutralizer Keeper Assembly
    var neutBracket = makeCelMesh(new THREE.BoxGeometry(0.32, 0.08, 0.10), matSteelMid);
    neutBracket.position.set(0.74, 0.06, 0);
    neutralizerGroup.add(neutBracket);

    var neutKeeper = makeCelMesh(new THREE.CylinderGeometry(0.065, 0.085, 0.26, 14), matCryoBlue);
    neutKeeper.position.set(0.86, -0.05, 0);
    neutKeeper.rotation.z = 0.45;
    neutralizerGroup.add(neutKeeper);

    // Electron Bridge TubeGeometry into Xe+ Beam
    var eBridgeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.82, -0.16, 0),
      new THREE.Vector3(0.54, -0.34, 0),
      new THREE.Vector3(0.22, -0.52, 0)
    ]);
    var eBridge = new THREE.Mesh(new THREE.TubeGeometry(eBridgeCurve, 20, 0.022, 8, false), matIonPlumeCore);
    neutralizerGroup.add(eBridge);

    // Collimated Cyan-Violet Xe+ Plasma Plume
    var ionPlumeGroup = new THREE.Group();
    ionPlumeGroup.position.set(0, 0.05, 0);
    neutralizerGroup.add(ionPlumeGroup);

    var ionCoreBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.46, 0.34, 2.35, 24, 1, true), matIonPlumeCore);
    ionCoreBeam.position.y = -1.20;
    ionPlumeGroup.add(ionCoreBeam);

    var ionOuterBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.48, 2.50, 24, 1, true), matIonPlumeOuter);
    ionOuterBeam.position.y = -1.25;
    ionPlumeGroup.add(ionOuterBeam);

    // ========================================================================
    // DEDICATED MACRO CUTAWAY SCENES (FOR SPLIT-SCREEN SCENES 3, 6, 7)
    // ========================================================================
    // Macro 1: Scene 3 — 300-Bar Coaxial Swirl Injector Element
    var microInjectorScene = new THREE.Scene();
    microInjectorScene.background = new THREE.Color(0x141820);
    microInjectorScene.add(new THREE.HemisphereLight(0xFFFFFF, 0x1E293B, 1.0));
    var miKey = new THREE.DirectionalLight(0xFFF3E0, 1.3);
    miKey.position.set(3, 5, 4);
    microInjectorScene.add(miKey);

    var miPost = makeCelMesh(new THREE.CylinderGeometry(0.22, 0.22, 1.5, 20, 1, false, 0, Math.PI * 1.35), matTitanium);
    miPost.material.side = THREE.DoubleSide;
    microInjectorScene.add(miPost);

    var miSleeve = makeCelMesh(new THREE.CylinderGeometry(0.44, 0.44, 1.25, 24, 1, false, 0, Math.PI * 1.35), matCopper);
    miSleeve.material.side = THREE.DoubleSide;
    miSleeve.position.y = 0.08;
    microInjectorScene.add(miSleeve);

    var miLoxSwirl = new THREE.Mesh(createHelixTube(0.14, 0.36, 3.0, 0.032, 8, 64), matCryoBlue);
    microInjectorScene.add(miLoxSwirl);
    var miFuelSwirl = new THREE.Mesh(createHelixTube(0.32, 0.36, 3.0, 0.036, 8, 64), matFuelAmber);
    microInjectorScene.add(miFuelSwirl);

    // Macro 2: Scene 6 — SmCo Ring-Cusp Magnetic Ionizer
    var microIonScene = new THREE.Scene();
    microIonScene.background = new THREE.Color(0x141820);
    microIonScene.add(new THREE.HemisphereLight(0xFFFFFF, 0x1E293B, 1.0));
    var mcKey = new THREE.DirectionalLight(0x38BDF8, 1.2);
    mcKey.position.set(3, 5, 4);
    microIonScene.add(mcKey);

    var mcWall = makeCelMesh(new THREE.CylinderGeometry(0.68, 0.68, 1.4, 24, 1, false, 0, Math.PI * 1.3), matSteelMid);
    mcWall.material.side = THREE.DoubleSide;
    microIonScene.add(mcWall);
    [-0.4, 0.0, 0.4].forEach(function (cy) {
      var mcMag = makeCelMesh(new THREE.TorusGeometry(0.72, 0.05, 10, 28, Math.PI * 1.3), matSmCo);
      mcMag.rotation.x = Math.PI / 2;
      mcMag.position.y = cy;
      microIonScene.add(mcMag);
    });
    var mcHelix = new THREE.Mesh(createHelixTube(0.36, 0.28, 4.0, 0.026, 8, 72), matIonPlumeCore);
    microIonScene.add(mcHelix);

    // Macro 3: Scene 7 — +1,800V / -210V Electrostatic Grid Apertures
    var microGridScene = new THREE.Scene();
    microGridScene.background = new THREE.Color(0x141820);
    microGridScene.add(new THREE.HemisphereLight(0xFFFFFF, 0x1E293B, 1.0));
    var mgKey = new THREE.DirectionalLight(0xF5B727, 1.2);
    mgKey.position.set(3, 5, 4);
    microGridScene.add(mgKey);

    var mgScreen = makeCelMesh(new THREE.CylinderGeometry(0.85, 0.85, 0.08, 24), matGold);
    mgScreen.position.y = 0.24;
    microGridScene.add(mgScreen);
    var mgAccel = makeCelMesh(new THREE.CylinderGeometry(0.85, 0.85, 0.08, 24), matCryoBlue);
    mgAccel.position.y = -0.24;
    microGridScene.add(mgAccel);

    for (var bi = 0; bi < 6; bi++) {
      var ba = (bi / 6) * Math.PI * 2;
      var beamlet = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.03, 1.35, 12), matIonPlumeCore);
      beamlet.position.set(Math.cos(ba) * 0.42, -0.15, Math.sin(ba) * 0.42);
      microGridScene.add(beamlet);
    }

    return {
      scene: scene,
      chemRoot: chemRoot,
      ionRoot: ionRoot,
      turbopumpGroup: turbopumpGroup,
      loxPumpWrap: loxPumpWrap,
      fuelPumpWrap: fuelPumpWrap,
      loxImpellerSpin: loxImpellerSpin,
      fuelImpellerSpin: fuelImpellerSpin,
      gear1: gear1,
      gear2: gear2,
      gear3: gear3,
      injectorGroup: injectorGroup,
      nozzleGroup: nozzleGroup,
      chemPlumeGroup: chemPlumeGroup,
      machDiamonds: machDiamonds,
      xenonFeedGroup: xenonFeedGroup,
      ionChamberGroup: ionChamberGroup,
      electronHelixAxis: electronHelixAxis,
      gridsGroup: gridsGroup,
      screenGridWrap: screenGridWrap,
      accelGridWrap: accelGridWrap,
      neutralizerGroup: neutralizerGroup,
      ionPlumeGroup: ionPlumeGroup,
      microInjectorScene: microInjectorScene,
      miLoxSwirl: miLoxSwirl,
      miFuelSwirl: miFuelSwirl,
      microIonScene: microIonScene,
      mcHelix: mcHelix,
      microGridScene: microGridScene
    };
  }

  // ============================================================================
  // 6. SCENE-SPECIFIC 3D CALLOUT ANCHORS (IN WORLD SPACE)
  // ============================================================================
  function getSceneCallouts(idx) {
    switch (idx) {
      case 0: // Scene 1: Overview
        return [
          { label: 'RAPTOR-2 METHALOX • 2,256 KN', pos: [-2.4, 0.45, 0.5], side: 'left' },
          { label: 'NEXT-C ION • 0.236 N', pos: [2.4, 0.35, 0.5], side: 'right' }
        ];
      case 1: // Scene 2: Turbopump
        return [
          { label: 'LOX + LCH4 IMPELLERS • 32K RPM', pos: [-2.95, 1.95, 0.2], side: 'left' },
          { label: '3-SHAFT MESHING DRIVE (+,-,+)', pos: [-2.15, 1.65, 0.38], side: 'right' }
        ];
      case 2: // Scene 3: Coaxial Injector
        return [
          { label: '300 BAR INJECTOR DOME', pos: [-2.4, 1.15, 0.48], side: 'left' },
          { label: '3.6:1 O/F SWIRL FACEPLATE', pos: [-2.4, 0.86, 0.48], side: 'right' }
        ];
      case 3: // Scene 4: De Laval Nozzle
        return [
          { label: '3,550 K CHAMBER • 0.258 M THROAT', pos: [-2.4, 0.10, 0.35], side: 'left' },
          { label: 'MACH-DIAMOND PLUME • 3,207 M/S', pos: [-2.4, -1.75, 0.2], side: 'right' }
        ];
      case 4: // Scene 5: Xenon Feed & Cathode
        return [
          { label: '186 BAR SUPERCRITICAL XE', pos: [2.4, 1.95, 0.36], side: 'right' },
          { label: '1,100°C BAO-W CATHODE', pos: [2.4, 0.72, 0.2], side: 'left' }
        ];
      case 5: // Scene 6: Magnetic Cusp Ionizer
        return [
          { label: '300 G SMCO RING CUSPS', pos: [2.95, 0.45, 0.25], side: 'right' },
          { label: 'HELICAL ELECTRON TRAP', pos: [2.4, 0.22, 0.35], side: 'left' }
        ];
      case 6: // Scene 7: Electrostatic Grids
        return [
          { label: '+1,800 V SCREEN GRID', pos: [2.4, -0.18, 0.56], side: 'left' },
          { label: '-210 V ACCEL GRID', pos: [2.4, -0.58, 0.56], side: 'right' }
        ];
      case 7: // Scene 8: Neutralizer & Plasma Plume
        return [
          { label: 'EXTERNAL ELECTRON NEUTRALIZER', pos: [3.26, -0.64, 0.1], side: 'right' },
          { label: '3.52 A XE+ BEAM • 4,190 S ISP', pos: [2.4, -1.70, 0.3], side: 'left' }
        ];
      case 8: // Scene 9: 703 kg/s vs 5.74 mg/s
        return [
          { label: '703 KG/S • 3.2 KM/S EXHAUST', pos: [-2.4, -0.95, 0.5], side: 'left' }
        ];
      case 9: // Scene 10: Finale
        return [
          { label: 'CHEMICAL: TWR 135:1 ESCAPE', pos: [-2.4, 0.25, 0.5], side: 'left' },
          { label: 'ION: 50,000+ HR DEEP SPACE', pos: [2.4, 0.25, 0.5], side: 'right' }
        ];
      default:
        return [];
    }
  }

  // ============================================================================
  // 7. REACT STAGE COMPONENT (1080x1920 + DUAL SCISSOR VIEWPORTS)
  // ============================================================================
  window.Stage3DApp = function ({ timeSec }) {
    var mountRef = React.useRef(null);
    var engRef = React.useRef(null);

    var st = getSceneState(timeSec);
    var sc = st.scene;
    var prev = st.prev;
    var lt = st.localT;
    var b = st.blend;
    var beatSync = getBeatSyncState(timeSec);
    var kin = getKinematics(timeSec);

    // Beat-cut scene framing overrides (safe-zone clearance for headline, telemetry & right meter)
    var CAMERA_OVERRIDES = {
      6: { dist: 9.4, dist1: 9.0, target: [2.4, 1.45, 0], microDist: 3.3 },
      7: { dist: 9.8, dist1: 9.4, target: [2.4, 1.55, 0], microDist: 3.15 },
      8: { dist: 11.4, dist1: 10.8, target: [2.4, 0.15, 0] },
      9: { dist: 9.2, dist1: 8.8, az0: -24, az1: -8, target: [-2.4, 0.25, 0], microDist: 11.2, microTarget: [2.4, 0.0, 0] },
      10: { dist: 17.4, dist1: 18.4, target: [0.25, 0.15, 0] }
    };

    var BOT_SAFE_H = 260;

    // Instant beat-cut split-screen state (no slow BEAT_SEC sliver)
    var splitFactor = sc.split ? 1.0 : 0.0;
    var isDuelSplit = sc.splitMode === 'duel_side_by_side';
    var topVpH = splitFactor > 0.5 ? (isDuelSplit ? 960 : 1000) : 1920;

    // Initialize Three.js WebGLRenderer + EffectComposer (UnrealBloom + Dot-Matrix Halftone)
    React.useEffect(function () {
      if (!mountRef.current || engRef.current) return;
      var renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
      renderer.setSize(1080, 1920);
      renderer.setPixelRatio(1);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      mountRef.current.appendChild(renderer.domElement);

      var cam = new THREE.PerspectiveCamera(46, 1080 / 1920, 0.1, 100);
      var mCam = new THREE.PerspectiveCamera(42, 1080 / 660, 0.1, 100);
      var world = buildWorld();

      var renderState = {
        splitFactor: 0,
        topVpH: 1920,
        botVpH: 0,
        activeScene: sc
      };

      var composer = null;
      var P = window.THREE_POST;
      if (P && P.EffectComposer && P.UnrealBloomPass && P.ShaderPass && P.OutputPass) {
        var rt = new THREE.WebGLRenderTarget(1080, 1920, {
          type: THREE.HalfFloatType,
          minFilter: THREE.LinearFilter,
          magFilter: THREE.LinearFilter
        });
        composer = new P.EffectComposer(renderer, rt);

        var scenePass = {
          enabled: true,
          needsSwap: false,
          clear: true,
          renderToScreen: false,
          setSize: function () {},
          render: function (ren, writeBuffer, readBuffer) {
            ren.setRenderTarget(this.renderToScreen ? null : readBuffer);
            ren.setScissorTest(false);
            ren.setViewport(0, 0, 1080, 1920);
            ren.setClearColor(0x0E1015, 1.0);
            ren.clear(true, true, true);

            if (renderState.splitFactor > 0.5 && renderState.botVpH > 2) {
              ren.setScissorTest(true);
              ren.setViewport(0, 1920 - renderState.topVpH, 1080, renderState.topVpH);
              ren.setScissor(0, 1920 - renderState.topVpH, 1080, renderState.topVpH);
              ren.render(world.scene, cam);

              ren.setViewport(0, BOT_SAFE_H, 1080, renderState.botVpH);
              ren.setScissor(0, BOT_SAFE_H, 1080, renderState.botVpH);
              var activeSplitSc = renderState.activeScene;
              var subScene = activeSplitSc.splitMode === 'duel_side_by_side' ? world.scene :
                (activeSplitSc.splitMode === 'injector_macro' ? world.microInjectorScene :
                (activeSplitSc.splitMode === 'ion_chamber_macro' ? world.microIonScene : world.microGridScene));
              ren.render(subScene, mCam);
              ren.setScissorTest(false);
            } else {
              ren.render(world.scene, cam);
            }
          }
        };
        composer.addPass(scenePass);

        var bloomPass = new P.UnrealBloomPass(new THREE.Vector2(1080, 1920), 0.24, 0.35, 0.80);
        composer.addPass(bloomPass);

        var DotMatrixShader = {
          uniforms: {
            tDiffuse: { value: null },
            uResolution: { value: new THREE.Vector2(1080, 1920) },
            uDotPitch: { value: 6.5 }
          },
          vertexShader: [
            'varying vec2 vUv;',
            'void main() {',
            '  vUv = uv;',
            '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
            '}'
          ].join('\n'),
          fragmentShader: [
            'uniform sampler2D tDiffuse;',
            'uniform vec2 uResolution;',
            'uniform float uDotPitch;',
            'varying vec2 vUv;',
            'void main() {',
            '  vec4 col = texture2D(tDiffuse, vUv);',
            '  vec2 px = vUv * uResolution;',
            '  vec2 cell = fract(px / uDotPitch) - 0.5;',
            '  float d = length(cell);',
            '  float lum = dot(col.rgb, vec3(0.299, 0.587, 0.114));',
            '  float dotMask = smoothstep(0.52, 0.32, d - (lum - 0.5) * 0.14);',
            '  float gridLine = smoothstep(0.45, 0.50, max(abs(cell.x), abs(cell.y)));',
            '  col.rgb *= mix(1.0, 0.88 + 0.16 * dotMask, 0.50);',
            '  col.rgb *= (1.0 - 0.045 * gridLine);',
            '  gl_FragColor = col;',
            '}'
          ].join('\n')
        };
        var dotMatrixPass = new P.ShaderPass(DotMatrixShader);
        composer.addPass(dotMatrixPass);

        var outputPass = new P.OutputPass();
        composer.addPass(outputPass);
      }

      engRef.current = {
        renderer: renderer,
        composer: composer,
        renderState: renderState,
        cam: cam,
        mCam: mCam,
        world: world
      };

      return function () {
        if (composer) composer.dispose();
        renderer.dispose();
        if (renderer.domElement && renderer.domElement.parentNode) {
          renderer.domElement.parentNode.removeChild(renderer.domElement);
        }
        engRef.current = null;
      };
    }, []);

    // Update 3D kinematics, exploded cutaways, cameras & render
    var projectedCallouts = [];
    if (engRef.current) {
      var eng = engRef.current;
      var w = eng.world;
      var ren = eng.renderer;
      var cam = eng.cam;
      var mCam = eng.mCam;

      var ov = CAMERA_OVERRIDES[sc.id] || {};
      var effSc = Object.assign({}, sc, ov);

      // 1) Exploded sub-assembly state (instant beat-cut lock)
      var explode = effSc.explode || 0;
      w.turbopumpGroup.position.y = 1.65 + explode * 0.45;
      w.loxPumpWrap.position.x = -0.56 - explode * 0.28;
      w.fuelPumpWrap.position.x = 0.56 + explode * 0.28;
      w.injectorGroup.position.y = 0.96 + explode * 0.18;
      w.nozzleGroup.position.y = -0.35 - explode * 0.18;

      w.xenonFeedGroup.position.y = 1.45 + explode * 0.42;
      w.ionChamberGroup.position.y = 0.32 + explode * 0.08;
      w.gridsGroup.position.y = -0.32 - explode * 0.16;
      w.screenGridWrap.position.y = 0.06 + explode * 0.18;
      w.accelGridWrap.position.y = -0.10 - explode * 0.22;
      w.neutralizerGroup.position.y = -0.58 - explode * 0.32;

      // 2) Continuous RPM Kinematics & 3-Shaft Meshing Gear Law (+, -, +)
      w.loxImpellerSpin.rotation.z = kin.phasePump;
      w.fuelImpellerSpin.rotation.z = -kin.phasePump;

      var gearOmega = kin.phasePump * 0.45;
      w.gear1.rotation.z = gearOmega;                                 // Driver Z1=16 (+)
      w.gear2.rotation.z = -gearOmega * (16.0 / 12.0) + Math.PI / 12; // Idler  Z2=12 (-) + half-tooth phase
      w.gear3.rotation.z = gearOmega * (16.0 / 20.0);                 // Driven Z3=20 (+)

      w.electronHelixAxis.rotation.y = kin.phaseIon;
      w.miLoxSwirl.rotation.y = kin.phasePump * 0.35;
      w.miFuelSwirl.rotation.y = -kin.phasePump * 0.35;
      w.mcHelix.rotation.y = kin.phaseIon * 0.85;

      // 3) Plumes & Mach Diamonds
      w.chemPlumeGroup.visible = kin.chemPlumePower > 0.02;
      if (w.chemPlumeGroup.visible) {
        var cScale = 0.65 + 0.35 * kin.chemPlumePower + 0.04 * beatSync.beatPulse;
        w.chemPlumeGroup.scale.set(1.0, cScale, 1.0);
        for (var di = 0; di < w.machDiamonds.length; di++) {
          var dPulse = 1.0 + 0.09 * Math.sin(timeSec * 24.0 - di * 1.4);
          w.machDiamonds[di].scale.set(0.85 * dPulse, 1.55 * dPulse, 0.85 * dPulse);
        }
      }

      w.ionPlumeGroup.visible = kin.ionPlumePower > 0.02;
      if (w.ionPlumeGroup.visible) {
        var iScale = 0.70 + 0.30 * kin.ionPlumePower + 0.02 * beatSync.beatPulse;
        w.ionPlumeGroup.scale.set(1.0, iScale, 1.0);
      }

      // 4) Beat-Cut Camera Sweep (clean subject lock from t = sc.start)
      var fov = effSc.fov;
      var dist = effSc.dist1 !== undefined ? lerp(effSc.dist, effSc.dist1, lt) : effSc.dist;
      var az = lerp(effSc.az0, effSc.az1, lt) * Math.PI / 180;
      var el = lerp(effSc.el0, effSc.el1, lt) * Math.PI / 180;

      var tx = effSc.target[0];
      var ty = effSc.target[1];
      var tz = effSc.target[2];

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

      // 5) Render Single or Split-Screen Cutaway (with bottom telemetry safe zone)
      var botVpH = splitFactor > 0.5 ? (1920 - topVpH - BOT_SAFE_H) : 0;
      if (botVpH > 2) {
        mCam.fov = effSc.microFov || 42;
        mCam.aspect = 1080 / botVpH;
        mCam.updateProjectionMatrix();

        var mAz = (effSc.microAz || 18) * Math.PI / 180;
        var mEl = (effSc.microEl || 12) * Math.PI / 180;
        var md = effSc.microDist || 2.9;

        if (effSc.splitMode === 'duel_side_by_side') {
          var mt = effSc.microTarget || [2.4, 0.0, 0];
          mCam.position.set(
            mt[0] + md * Math.cos(mEl) * Math.sin(mAz),
            mt[1] + md * Math.sin(mEl),
            mt[2] + md * Math.cos(mEl) * Math.cos(mAz)
          );
          mCam.lookAt(mt[0], mt[1], mt[2]);
        } else {
          mCam.position.set(
            md * Math.cos(mEl) * Math.sin(mAz),
            md * Math.sin(mEl),
            md * Math.cos(mEl) * Math.cos(mAz)
          );
          mCam.lookAt(0, 0, 0);
        }
        mCam.updateMatrixWorld();
      }

      if (eng.composer) {
        eng.renderState.splitFactor = splitFactor;
        eng.renderState.topVpH = topVpH;
        eng.renderState.botVpH = botVpH;
        eng.renderState.activeScene = effSc;
        eng.composer.render();
      } else if (botVpH > 2) {
        ren.setScissorTest(true);
        ren.setViewport(0, 1920 - topVpH, 1080, topVpH);
        ren.setScissor(0, 1920 - topVpH, 1080, topVpH);
        ren.render(w.scene, cam);

        ren.setViewport(0, BOT_SAFE_H, 1080, botVpH);
        ren.setScissor(0, BOT_SAFE_H, 1080, botVpH);
        var fallbackSub = effSc.splitMode === 'duel_side_by_side' ? w.scene :
          (effSc.splitMode === 'injector_macro' ? w.microInjectorScene :
          (effSc.splitMode === 'ion_chamber_macro' ? w.microIonScene : w.microGridScene));
        ren.render(fallbackSub, mCam);
        ren.setScissorTest(false);
      } else {
        ren.setScissorTest(false);
        ren.setViewport(0, 0, 1080, 1920);
        ren.render(w.scene, cam);
      }

      // 6) Project 3D Callout Anchors to 2D Screen Space (Collision-Free!)
      w.scene.updateMatrixWorld(true);
      var rawCallouts = getSceneCallouts(st.idx);
      var maxBy = splitFactor > 0.5 ? (topVpH - 58) : 1402;
      for (var ci = 0; ci < rawCallouts.length; ci++) {
        var co = rawCallouts[ci];
        var v = new THREE.Vector3(co.pos[0], co.pos[1], co.pos[2]);
        v.project(cam);
        var sx = (v.x * 0.5 + 0.5) * 1080;
        var sy = (-v.y * 0.5 + 0.5) * topVpH;
        if (sx >= 40 && sx <= 1040 && sy >= 360 && sy <= (splitFactor > 0.5 ? topVpH - 30 : 1470)) {
          var estW = co.label.length * 11.4 + 32;
          var maxBx = 900 - estW;
          var bx = co.side === 'right'
            ? clamp(sx + 60, 48, maxBx)
            : clamp(sx - 60 - estW, 48, maxBx);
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
    // 8. MINIMAL BESPOKE HUD (1080x1920)
    // ============================================================================
    var meterVal = sc.meterLabel === 'THRUST' ? kin.chemThrustKn :
      sc.meterLabel === 'PUMP' ? kin.pumpRpm :
      sc.meterLabel === 'CHAMBER' ? kin.chamberBar :
      sc.meterLabel === 'EXHAUST' ? kin.chemExhaustMs :
      sc.meterLabel === 'FLOW' ? Number(kin.xeFlowMgs) :
      sc.meterLabel === 'B-FIELD' ? kin.magGauss :
      sc.meterLabel === 'BEAM' ? kin.gridVolts :
      sc.meterLabel === 'ISP' ? kin.ionIsp :
      sc.meterLabel === 'VEL RATIO' ? Number(kin.ionExhaustKms) : 50000;
    var meterPct = clamp(meterVal / (sc.meterMax || 100), 0, 1);
    var forceBarHeight = Math.round(lerp(860, 480, splitFactor));

    var splitCaption = sc.splitMode === 'injector_macro' ? 'MACRO: 300 BAR COAXIAL SWIRL ELEMENT' :
      sc.splitMode === 'ion_chamber_macro' ? 'MACRO: 300 G SMCO RING-CUSP IONIZER' :
      sc.splitMode === 'grid_apertures' ? 'MACRO: +1,800V / -210V MOLYBDENUM GRIDS' :
      'SIDE-BY-SIDE: 41.1 KM/S XE+ ION PLUME';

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

      // #F5B727 Split-Screen Cutaway Divider
      splitFactor > 0.01 && e('div', {
        style: {
          position: 'absolute', left: 0, right: 0, top: topVpH - 2, height: 4,
          background: '#F5B727', boxShadow: '0 0 12px rgba(245,183,39,0.55)',
          opacity: splitFactor, zIndex: 15
        }
      }),

      // Split-Screen Bottom Viewport Label
      splitFactor > 0.5 && e('div', {
        style: {
          position: 'absolute', left: 48, top: topVpH + 18, zIndex: 25,
          background: '#080A0E', border: '2px solid #F5B727',
          color: '#F5B727', padding: '8px 16px', fontSize: 18,
          fontWeight: 900, letterSpacing: '0.08em'
        }
      }, splitCaption),

      // Scene 10 Ending Pill
      sc.isEnding && e('div', {
        style: {
          position: 'absolute', left: '50%', bottom: 280,
          transform: 'translateX(-50%)',
          zIndex: 30, background: '#080A0E', border: '2px solid #F5B727',
          color: '#F5B727', padding: '12px 26px', fontSize: 21,
          fontWeight: 900, letterSpacing: '0.10em', whiteSpace: 'nowrap'
        }
      }, 'LIFTOFF BRUTE FORCE VS DEEP-SPACE MARATHON'),

      // SVG #F5B727 Leader-Line Callouts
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
            color: '#F5B727', padding: '6px 12px', fontSize: 17,
            fontWeight: 800, letterSpacing: '0.06em', whiteSpace: 'nowrap'
          }
        }, co.label);
      }),

      // Top-Left System Badge (no slow-mo / real-speed badge)
      e('div', {
        style: {
          position: 'absolute', left: 48, top: 56, zIndex: 30,
          background: '#080A0E', border: '2px solid #F5B727',
          color: '#F5B727', padding: '10px 18px', fontSize: 19,
          fontWeight: 900, letterSpacing: '0.10em'
        }
      }, 'RAPTOR-2 METHALOX • NEXT-C ION'),

      // Top-Right Scene Counter
      e('div', {
        style: {
          position: 'absolute', right: 48, top: 56, zIndex: 30,
          background: '#080A0E', border: '2px solid #2E3442',
          color: '#94A3B8', padding: '10px 18px', fontSize: 19,
          fontWeight: 800, letterSpacing: '0.08em', fontVariantNumeric: 'tabular-nums'
        }
      }, String(sc.id).padStart(2, '0') + ' / 10'),

      // Top-Center Headline Box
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
            fontSize: 18, fontWeight: 700, letterSpacing: '0.08em', color: '#CBD5E1'
          }
        }, sc.sub)
      ),

      // Right-Side Vertical Telemetry Meter
      e('div', {
        style: {
          position: 'absolute', right: 16, top: 400, width: 82, height: forceBarHeight,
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
              background: st.idx >= 4 && st.idx <= 7 ? '#38BDF8' : '#F5B727'
            }
          })
        ),
        e('div', {
          style: {
            fontSize: 14, fontWeight: 800, color: '#FFFFFF', marginTop: 8,
            whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums'
          }
        }, meterVal + ' ' + sc.meterUnit)
      ),

      // Bottom Dual Comparison Telemetry Bar
      e('div', {
        style: {
          position: 'absolute', left: 48, right: 48, bottom: 130,
          display: 'flex', justifyContent: 'space-between', gap: 24, zIndex: 30
        }
      },
        e('div', {
          style: {
            flex: 1, background: '#080A0E', border: '2px solid #FF6B2B',
            padding: '18px 24px'
          }
        },
          e('div', { style: { fontSize: 16, fontWeight: 800, color: '#94A3B8', letterSpacing: '0.10em' } },
            'CHEMICAL • METHALOX'),
          e('div', { style: { fontSize: 38, fontWeight: 900, color: '#FF6B2B', marginTop: 4, fontVariantNumeric: 'tabular-nums' } },
            kin.chemThrustKn + ' ',
            e('span', { style: { fontSize: 20, color: '#FFFFFF' } }, 'KN'),
            e('span', { style: { fontSize: 20, color: '#F5B727', marginLeft: 14 } }, '327 S ISP')
          )
        ),
        e('div', {
          style: {
            flex: 1, background: '#080A0E', border: '2px solid #38BDF8',
            padding: '18px 24px', textAlign: 'right'
          }
        },
          e('div', { style: { fontSize: 16, fontWeight: 800, color: '#94A3B8', letterSpacing: '0.10em' } },
            'IONIC • XENON NEXT-C'),
          e('div', { style: { fontSize: 38, fontWeight: 900, color: '#38BDF8', marginTop: 4, fontVariantNumeric: 'tabular-nums' } },
            '0.236 ',
            e('span', { style: { fontSize: 20, color: '#FFFFFF' } }, 'N'),
            e('span', { style: { fontSize: 20, color: '#F5B727', marginLeft: 14 } }, kin.ionIsp + ' S ISP')
          )
        )
      )
    );
  };
})();
