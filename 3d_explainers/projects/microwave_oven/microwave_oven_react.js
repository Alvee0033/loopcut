/**
 * Microwave Oven — 2.45 GHz Cavity Magnetron & Dielectric Heating
 * Cinematic 3D WebGL Explainer (30.0s • 10 Scenes • 1080x1920)
 * Three.js r158 + EffectComposer (UnrealBloomPass) + GSAP + React 18 UMD
 */
(function () {
  'use strict';

  var SCORE_OBJ = window.PROJECT_SCORE || {};
  var BPM = SCORE_OBJ.BPM || 128;
  var BEAT_SEC = SCORE_OBJ.BEAT_SEC || (60.0 / BPM);
  var BAR_SEC = SCORE_OBJ.BAR_SEC || (BEAT_SEC * 4.0);
  var DURATION = SCORE_OBJ.DURATION || 30.0;
  var SCENES = SCORE_OBJ.SCENES || [];
  var SCORE = SCORE_OBJ.SCORE || [];
  window.TOTAL_DURATION = DURATION;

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
    t = clamp(t, 0, DURATION);
    var idx = SCENES.length - 1;
    for (var i = 0; i < SCENES.length; i++) {
      if (t < SCENES[i].end || i === SCENES.length - 1) {
        idx = i;
        break;
      }
    }
    var sc = SCENES[idx];
    var localT = clamp((t - sc.start) / Math.max(0.001, sc.end - sc.start), 0, 1);
    var prev = idx > 0 ? SCENES[idx - 1] : sc;
    var transDur = BEAT_SEC;
    var blend = idx > 0 ? cubicInOut(clamp((t - sc.start) / transDur, 0, 1)) : 1.0;
    return { idx: idx, scene: sc, prev: prev, localT: localT, blend: blend };
  }

  // ============================================================================
  // 2. CONTINUOUS KINEMATICS & PHYSICS TELEMETRY
  // ============================================================================
  function getKinematics(t) {
    t = clamp(t, 0, DURATION);
    var powerRamp = t < 2.2 ? smoothstep(0.15, 2.2, t) : 1.0;
    var rfPowerW = Math.round(1000 * powerRamp);
    var cathodeV = Math.round(4000 * (t >= 5.625 ? 1.0 : smoothstep(0.5, 5.625, t)));
    var freqMhz = Math.round(2450 * (t >= 8.4375 ? 1.0 : smoothstep(0.5, 8.4375, t)));
    var bFieldMt = Math.round(180 * (t >= 8.4375 ? 1.0 : 0.85));
    var fanRpm = Math.round(2600 * powerRamp);
    var turntableRpm = 5.5 * powerRamp;
    var coreTempC = 22.0 + 66.0 * smoothstep(15.0, 29.0, t);

    // Smooth C1 phase integration
    var dt = 0.05;
    var steps = Math.floor(t / dt);
    var rem = t - steps * dt;
    var phaseFan = 0;
    var phaseTurntable = 0;
    var phaseSpokes = 0;
    var phaseWave = 0;

    function speedScaleAt(tau) {
      var st = getSceneState(tau);
      return st.scene.slowMo ? 0.28 : 1.0;
    }

    for (var s = 0; s < steps; s++) {
      var tau = (s + 0.5) * dt;
      var sc = speedScaleAt(tau);
      phaseFan += 18.0 * sc * dt;
      phaseTurntable += 1.45 * sc * dt;
      phaseSpokes += 7.5 * sc * dt;
      phaseWave += 14.0 * sc * dt;
    }
    if (rem > 0) {
      var scRem = speedScaleAt(t);
      phaseFan += 18.0 * scRem * rem;
      phaseTurntable += 1.45 * scRem * rem;
      phaseSpokes += 7.5 * scRem * rem;
      phaseWave += 14.0 * scRem * rem;
    }

    return {
      rfPowerW: rfPowerW,
      cathodeV: cathodeV,
      freqMhz: freqMhz,
      bFieldMt: bFieldMt,
      fanRpm: fanRpm,
      turntableRpm: turntableRpm,
      coreTempC: coreTempC,
      phaseFan: phaseFan,
      phaseTurntable: phaseTurntable,
      phaseSpokes: phaseSpokes,
      phaseWave: phaseWave
    };
  }

  // ============================================================================
  // 3. PROCEDURAL TEXTURES, HDRI STUDIO ENV & GEOMETRY BUILDERS
  // ============================================================================
  function makeEngineeringGridTexture() {
    var c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#141822';
    ctx.fillRect(0, 0, 512, 512);
    var tile = 64;
    for (var y = 0; y < 512; y += tile) {
      for (var x = 0; x < 512; x += tile) {
        if (((x / tile) + (y / tile)) % 2 === 0) {
          ctx.fillStyle = '#1A202D';
          ctx.fillRect(x, y, tile, tile);
        }
      }
    }
    ctx.strokeStyle = '#2B3447';
    ctx.lineWidth = 1.5;
    for (var g = 0; g <= 512; g += tile) {
      ctx.beginPath(); ctx.moveTo(g, 0); ctx.lineTo(g, 512); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, g); ctx.lineTo(512, g); ctx.stroke();
    }
    var tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(32, 32);
    tex.anisotropy = 8;
    return tex;
  }

  function makeFaradayMeshTexture() {
    var c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#11161F';
    ctx.fillRect(0, 0, 256, 256);
    ctx.globalCompositeOperation = 'destination-out';
    var step = 16;
    for (var y = 8; y < 256; y += step) {
      var off = ((y / step) % 2) * (step * 0.5);
      for (var x = 8; x < 256; x += step) {
        ctx.beginPath();
        ctx.arc((x + off) % 256, y, 4.8, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.globalCompositeOperation = 'source-over';
    var tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(14, 10);
    return tex;
  }

  function makeStudioEnvMap(renderer) {
    var pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();
    var envScene = new THREE.Scene();
    envScene.background = new THREE.Color(0x0B0E14);

    var lightGeo = new THREE.PlaneGeometry(10, 10);
    var warmMat = new THREE.MeshBasicMaterial({ color: 0xFFF2D6, side: THREE.DoubleSide });
    var coolMat = new THREE.MeshBasicMaterial({ color: 0x38BDF8, side: THREE.DoubleSide });
    var amberMat = new THREE.MeshBasicMaterial({ color: 0xF5B727, side: THREE.DoubleSide });

    var p1 = new THREE.Mesh(lightGeo, warmMat);
    p1.position.set(8, 12, 8);
    p1.lookAt(0, 0, 0);
    envScene.add(p1);

    var p2 = new THREE.Mesh(lightGeo, coolMat);
    p2.position.set(-10, 6, -6);
    p2.lookAt(0, 0, 0);
    envScene.add(p2);

    var p3 = new THREE.Mesh(new THREE.PlaneGeometry(12, 4), amberMat);
    p3.position.set(0, 14, -8);
    p3.lookAt(0, 0, 0);
    envScene.add(p3);

    var rt = pmrem.fromScene(envScene, 0.04);
    pmrem.dispose();
    return rt.texture;
  }

  function createGearGeometry(teeth, moduleSize, thickness, boreRadius) {
    var pitchR = (teeth * moduleSize) / 2.0;
    var outerR = pitchR + moduleSize * 0.9;
    var rootR = Math.max(boreRadius + 0.04, pitchR - moduleSize * 1.15);
    var shape = new THREE.Shape();
    var step = (Math.PI * 2) / teeth;

    for (var i = 0; i < teeth; i++) {
      var a0 = i * step;
      var a1 = a0 + step * 0.18;
      var a2 = a0 + step * 0.30;
      var a3 = a0 + step * 0.52;
      var a4 = a0 + step * 0.64;
      if (i === 0) shape.moveTo(Math.cos(a0) * rootR, Math.sin(a0) * rootR);
      else shape.lineTo(Math.cos(a0) * rootR, Math.sin(a0) * rootR);
      shape.lineTo(Math.cos(a1) * rootR, Math.sin(a1) * rootR);
      shape.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
      shape.lineTo(Math.cos(a3) * outerR, Math.sin(a3) * outerR);
      shape.lineTo(Math.cos(a4) * rootR, Math.sin(a4) * rootR);
    }
    shape.closePath();

    if (boreRadius > 0.01) {
      var hole = new THREE.Path();
      hole.absarc(0, 0, boreRadius, 0, Math.PI * 2, true);
      shape.holes.push(hole);
    }

    var geo = new THREE.ExtrudeGeometry(shape, {
      depth: thickness,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: 0.008,
      bevelThickness: 0.008
    });
    geo.translate(0, 0, -thickness / 2);
    return geo;
  }

  // 8-vane OFHC copper resonant cavity anode block
  function createMagnetronAnodeGeometry(outerR, innerR, vanes, depth) {
    var shape = new THREE.Shape();
    shape.absarc(0, 0, outerR, 0, Math.PI * 2, false);

    // Inner bore with 8 keyholes/slots
    var bore = new THREE.Path();
    var segs = vanes * 8;
    for (var i = 0; i <= segs; i++) {
      var a = (i / segs) * Math.PI * 2;
      var mod = i % 8;
      var r = innerR;
      if (mod >= 2 && mod <= 5) {
        r = innerR + (outerR - innerR) * 0.56; // resonant slot cavity
      }
      var x = Math.cos(a) * r;
      var y = Math.sin(a) * r;
      if (i === 0) bore.moveTo(x, y);
      else bore.lineTo(x, y);
    }
    shape.holes.push(bore);

    var geo = new THREE.ExtrudeGeometry(shape, {
      depth: depth,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 1,
      bevelSize: 0.015,
      bevelThickness: 0.015
    });
    geo.translate(0, 0, -depth / 2);
    return geo;
  }

  function wrapGearGroup(geo, mat) {
    var g = new THREE.Group();
    var m = new THREE.Mesh(geo, mat);
    m.castShadow = true;
    m.receiveShadow = true;
    g.add(m);
    return g;
  }

  // ============================================================================
  // 4. BUILD MAIN CINEMATIC 3D MICROWAVE ENGINE + DEDICATED MICRO SCENES
  // ============================================================================
  function buildWorld(renderer) {
    var envMap = makeStudioEnvMap(renderer);

    var mainScene = new THREE.Scene();
    mainScene.background = new THREE.Color(0x0B0E14);
    mainScene.fog = new THREE.FogExp2(0x0B0E14, 0.022);
    mainScene.environment = envMap;

    // 3-point + rim SpotLights with PCFSoftShadowMap
    var amb = new THREE.AmbientLight(0x94A3B8, 0.55);
    mainScene.add(amb);

    var keySpot = new THREE.SpotLight(0xFFF4E0, 3.2, 40, Math.PI / 4, 0.35, 1.2);
    keySpot.position.set(6, 11, 8);
    keySpot.castShadow = true;
    keySpot.shadow.mapSize.set(2048, 2048);
    keySpot.shadow.bias = -0.0005;
    mainScene.add(keySpot);

    var rimSpot = new THREE.SpotLight(0x38BDF8, 2.2, 35, Math.PI / 3, 0.45, 1.2);
    rimSpot.position.set(-8, 6, -7);
    mainScene.add(rimSpot);

    var warmUnder = new THREE.PointLight(0xF5B727, 1.2, 16);
    warmUnder.position.set(2.5, 1.5, 3.0);
    mainScene.add(warmUnder);

    // Engineering grid floor
    var gridTex = makeEngineeringGridTexture();
    var floorGeo = new THREE.PlaneGeometry(80, 80);
    var floorMat = new THREE.MeshStandardMaterial({
      map: gridTex, roughness: 0.72, metalness: 0.25
    });
    var floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -1.65;
    floor.receiveShadow = true;
    mainScene.add(floor);

    // PBR Physical Materials
    var matBrushedSteel = new THREE.MeshPhysicalMaterial({
      color: 0x94A3B8, metalness: 0.88, roughness: 0.28, clearcoat: 0.25
    });
    var matDarkChassis = new THREE.MeshPhysicalMaterial({
      color: 0x1E2532, metalness: 0.75, roughness: 0.34, clearcoat: 0.45
    });
    var matOuterShell = new THREE.MeshPhysicalMaterial({
      color: 0xCBD5E1, metalness: 0.82, roughness: 0.24, clearcoat: 0.65,
      transparent: true, opacity: 1.0
    });
    var matShellWire = new THREE.MeshBasicMaterial({
      color: 0x38BDF8, wireframe: true, transparent: true, opacity: 0.22
    });
    var matCopper = new THREE.MeshPhysicalMaterial({
      color: 0xD97736, metalness: 0.94, roughness: 0.20, clearcoat: 0.3
    });
    var matFerrite = new THREE.MeshPhysicalMaterial({
      color: 0x181B22, metalness: 0.35, roughness: 0.68
    });
    var matAmberGlow = new THREE.MeshStandardMaterial({
      color: 0xF5B727, emissive: 0xF5B727, emissiveIntensity: 2.2, roughness: 0.2
    });
    var matCyanGlow = new THREE.MeshStandardMaterial({
      color: 0x38BDF8, emissive: 0x0EA5E9, emissiveIntensity: 1.9, roughness: 0.2
    });
    var matHotOrange = new THREE.MeshStandardMaterial({
      color: 0xFF6B2B, emissive: 0xFF4500, emissiveIntensity: 2.4, roughness: 0.25
    });
    var matGlass = new THREE.MeshPhysicalMaterial({
      color: 0xBAE6FD, metalness: 0.05, roughness: 0.08, transmission: 0.65,
      transparent: true, opacity: 0.55, clearcoat: 1.0
    });
    var matCeramic = new THREE.MeshPhysicalMaterial({
      color: 0xF1F5F9, metalness: 0.05, roughness: 0.18, clearcoat: 0.85
    });
    var matFood = new THREE.MeshStandardMaterial({
      color: 0x38BDF8, emissive: 0x0284C7, emissiveIntensity: 0.35, roughness: 0.3
    });

    // Root Assembly
    var ovenRoot = new THREE.Group();
    mainScene.add(ovenRoot);

    // -------------------------------------------------------------------------
    // A. Outer Shell (explodes upward/back) & Wireframe Ghost
    // -------------------------------------------------------------------------
    var shellGroup = new THREE.Group();
    ovenRoot.add(shellGroup);

    var shellTop = new THREE.Mesh(new THREE.BoxGeometry(5.1, 0.12, 3.3), matOuterShell);
    shellTop.position.set(0, 1.56, 0);
    shellTop.castShadow = true;
    shellGroup.add(shellTop);

    var shellLeft = new THREE.Mesh(new THREE.BoxGeometry(0.12, 3.05, 3.3), matOuterShell);
    shellLeft.position.set(-2.5, 0.02, 0);
    shellLeft.castShadow = true;
    shellGroup.add(shellLeft);

    var shellRight = new THREE.Mesh(new THREE.BoxGeometry(0.12, 3.05, 3.3), matOuterShell);
    shellRight.position.set(2.5, 0.02, 0);
    shellRight.castShadow = true;
    shellGroup.add(shellRight);

    var shellBack = new THREE.Mesh(new THREE.BoxGeometry(5.1, 3.05, 0.12), matOuterShell);
    shellBack.position.set(0, 0.02, -1.62);
    shellGroup.add(shellBack);

    var shellWire = new THREE.Mesh(new THREE.BoxGeometry(5.12, 3.12, 3.32), matShellWire);
    shellWire.position.set(0, 0.02, 0);
    shellWire.visible = false;
    ovenRoot.add(shellWire);

    // Base Chassis Floor
    var basePlate = new THREE.Mesh(new THREE.BoxGeometry(5.0, 0.14, 3.25), matDarkChassis);
    basePlate.position.set(0, -1.48, 0);
    basePlate.receiveShadow = true;
    ovenRoot.add(basePlate);

    // -------------------------------------------------------------------------
    // B. Inner Cooking Cavity (Left side: x = -2.35 .. 0.75)
    // -------------------------------------------------------------------------
    var cavityGroup = new THREE.Group();
    ovenRoot.add(cavityGroup);

    var cavFloor = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.08, 2.9), matBrushedSteel);
    cavFloor.position.set(-0.82, -1.25, 0.02);
    cavFloor.receiveShadow = true;
    cavityGroup.add(cavFloor);

    var cavCeil = new THREE.Mesh(new THREE.BoxGeometry(3.1, 0.08, 2.9), matBrushedSteel);
    cavCeil.position.set(-0.82, 1.32, 0.02);
    cavityGroup.add(cavCeil);

    var cavWallRight = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.55, 2.9), matBrushedSteel);
    cavWallRight.position.set(0.72, 0.03, 0.02);
    cavityGroup.add(cavWallRight);

    var cavWallBack = new THREE.Mesh(new THREE.BoxGeometry(3.1, 2.55, 0.08), matBrushedSteel);
    cavWallBack.position.set(-0.82, 0.03, -1.42);
    cavityGroup.add(cavWallBack);

    // Mode Stirrer Fan (top of cavity)
    var stirrerGroup = new THREE.Group();
    stirrerGroup.position.set(-0.82, 1.18, 0.0);
    cavityGroup.add(stirrerGroup);
    var stirrerHub = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.08, 18), matBrushedSteel);
    stirrerGroup.add(stirrerHub);
    for (var sb = 0; sb < 4; sb++) {
      var blade = new THREE.Mesh(new THREE.BoxGeometry(0.65, 0.02, 0.16), matBrushedSteel);
      blade.rotation.y = (sb * Math.PI) / 2;
      blade.rotation.x = 0.28;
      blade.position.set(Math.cos(sb * Math.PI / 2) * 0.35, 0, Math.sin(sb * Math.PI / 2) * 0.35);
      stirrerGroup.add(blade);
    }

    // Turntable & Gear Train under Cavity
    var turntableGroup = new THREE.Group();
    turntableGroup.position.set(-0.82, -1.10, 0.05);
    cavityGroup.add(turntableGroup);

    var glassPlate = new THREE.Mesh(new THREE.CylinderGeometry(1.08, 1.04, 0.06, 40), matGlass);
    glassPlate.receiveShadow = true;
    turntableGroup.add(glassPlate);

    var bowlGeo = new THREE.CylinderGeometry(0.58, 0.38, 0.42, 32, 1, true);
    var bowl = new THREE.Mesh(bowlGeo, matCeramic);
    bowl.position.y = 0.24;
    bowl.castShadow = true;
    turntableGroup.add(bowl);

    var bowlBase = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.04, 32), matCeramic);
    bowlBase.position.y = 0.05;
    turntableGroup.add(bowlBase);

    var soupMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.42, 0.22, 32), matFood);
    soupMesh.position.y = 0.24;
    turntableGroup.add(soupMesh);

    // 3-Stage Turntable Reduction Gear Train (under cavFloor)
    var gearTrainGroup = new THREE.Group();
    gearTrainGroup.position.set(-0.82, -1.36, 0.05);
    cavityGroup.add(gearTrainGroup);

    var g1 = wrapGearGroup(createGearGeometry(12, 0.032, 0.08, 0.04), matCopper);
    g1.rotation.x = Math.PI / 2;
    g1.position.set(-0.62, 0, 0);
    gearTrainGroup.add(g1);

    var g2 = wrapGearGroup(createGearGeometry(36, 0.032, 0.08, 0.06), matBrushedSteel);
    g2.rotation.x = Math.PI / 2;
    g2.position.set(-0.62 + (12 + 36) * 0.016, 0, 0); // 0.148
    gearTrainGroup.add(g2);

    var g3 = wrapGearGroup(createGearGeometry(14, 0.032, 0.08, 0.04), matAmberGlow);
    g3.rotation.x = Math.PI / 2;
    g3.position.set(g2.position.x, -0.09, 0);
    gearTrainGroup.add(g3);

    var g4 = wrapGearGroup(createGearGeometry(42, 0.032, 0.08, 0.08), matBrushedSteel);
    g4.rotation.x = Math.PI / 2;
    g4.position.set(0, -0.09, 0);
    gearTrainGroup.add(g4);

    // -------------------------------------------------------------------------
    // C. Faraday Front Door & Control Panel (z = +1.62)
    // -------------------------------------------------------------------------
    var doorGroup = new THREE.Group();
    doorGroup.position.set(-0.82, 0.03, 1.56);
    ovenRoot.add(doorGroup);

    var doorFrame = new THREE.Mesh(new THREE.BoxGeometry(3.25, 2.75, 0.10), matDarkChassis);
    doorGroup.add(doorFrame);

    var faradayTex = makeFaradayMeshTexture();
    var faradayMat = new THREE.MeshPhysicalMaterial({
      color: 0x1E293B, map: faradayTex, alphaMap: faradayTex,
      transparent: true, opacity: 0.92, metalness: 0.8, roughness: 0.3
    });
    var doorMesh = new THREE.Mesh(new THREE.PlaneGeometry(2.65, 2.05), faradayMat);
    doorMesh.position.set(0, 0, 0.055);
    doorGroup.add(doorMesh);

    var doorGlass = new THREE.Mesh(new THREE.PlaneGeometry(2.65, 2.05), matGlass);
    doorGlass.position.set(0, 0, 0.062);
    doorGroup.add(doorGlass);

    // Right Control Panel
    var ctrlPanel = new THREE.Mesh(new THREE.BoxGeometry(1.55, 2.75, 0.12), matDarkChassis);
    ctrlPanel.position.set(1.64, 0.03, 1.56);
    ovenRoot.add(ctrlPanel);

    var ledScreen = new THREE.Mesh(new THREE.PlaneGeometry(1.05, 0.42), matCyanGlow);
    ledScreen.position.set(1.64, 0.72, 1.63);
    ovenRoot.add(ledScreen);

    // -------------------------------------------------------------------------
    // D. High-Voltage Transformer & 4 kV Voltage Doubler (Right Lower)
    // -------------------------------------------------------------------------
    var hvGroup = new THREE.Group();
    hvGroup.position.set(1.58, -0.78, -0.15);
    ovenRoot.add(hvGroup);

    var txCore = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.92, 0.78), matFerrite);
    txCore.castShadow = true;
    hvGroup.add(txCore);

    var txPrimary = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.30, 0.56), matCopper);
    txPrimary.position.y = -0.18;
    hvGroup.add(txPrimary);

    var txSecondary = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.32, 0.56), matCopper);
    txSecondary.position.y = 0.20;
    hvGroup.add(txSecondary);

    var hvCap = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.75, 24), matBrushedSteel);
    hvCap.position.set(0.05, 0.0, 0.72);
    hvCap.castShadow = true;
    hvGroup.add(hvCap);

    var hvDiode = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.42, 16), matDarkChassis);
    hvDiode.rotation.z = Math.PI / 2;
    hvDiode.position.set(0.05, 0.48, 0.72);
    hvGroup.add(hvDiode);

    // Pulsing HV Arc indicator
    var hvArc = new THREE.Mesh(new THREE.TorusGeometry(0.18, 0.025, 10, 24), matCyanGlow);
    hvArc.position.set(0.05, 0.48, 0.72);
    hvGroup.add(hvArc);

    // -------------------------------------------------------------------------
    // E. 2M219 Cavity Magnetron (Right Upper, Axially Dismantleable!)
    // -------------------------------------------------------------------------
    var magGroup = new THREE.Group();
    magGroup.position.set(1.58, 0.62, -0.05);
    ovenRoot.add(magGroup);

    // 8-vane copper anode block
    var anodeGeo = createMagnetronAnodeGeometry(0.46, 0.16, 8, 0.42);
    var anodeMesh = new THREE.Mesh(anodeGeo, matCopper);
    anodeMesh.rotation.x = Math.PI / 2;
    anodeMesh.castShadow = true;
    magGroup.add(anodeMesh);

    // 1,800K Thorium-Tungsten Cathode Filament
    var cathodeFilament = new THREE.Mesh(
      new THREE.CylinderGeometry(0.048, 0.048, 0.52, 16),
      matHotOrange
    );
    magGroup.add(cathodeFilament);

    // Dual 0.18T Ferrite Ring Magnets (explode vertically in Scene 4)
    var magTop = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.18, 28), matFerrite);
    magTop.position.y = 0.42;
    magTop.castShadow = true;
    magGroup.add(magTop);

    var magBot = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.42, 0.18, 28), matFerrite);
    magBot.position.y = -0.42;
    magBot.castShadow = true;
    magGroup.add(magBot);

    // Aluminum Cooling Fins
    var finsGroup = new THREE.Group();
    magGroup.add(finsGroup);
    for (var fi = 0; fi < 5; fi++) {
      var fin = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.03, 0.96), matBrushedSteel);
      fin.position.y = -0.18 + fi * 0.09;
      finsGroup.add(fin);
    }

    // RF Antenna Dome
    var rfAntenna = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.11, 0.34, 20), matCopper);
    rfAntenna.position.y = 0.68;
    magGroup.add(rfAntenna);
    var rfTip = new THREE.Mesh(new THREE.SphereGeometry(0.095, 16, 16), matAmberGlow);
    rfTip.position.y = 0.85;
    magGroup.add(rfTip);

    // 4-Spoke Lorentz Electron Cloud inside Magnetron (InstancedMesh)
    var elecCount = 96;
    var elecGeo = new THREE.SphereGeometry(0.022, 8, 8);
    var elecInst = new THREE.InstancedMesh(elecGeo, matCyanGlow, elecCount);
    magGroup.add(elecInst);

    // -------------------------------------------------------------------------
    // F. WR-340 Rectangular Waveguide & TE10 Waves
    // -------------------------------------------------------------------------
    var wgGroup = new THREE.Group();
    ovenRoot.add(wgGroup);

    var wgMat = new THREE.MeshPhysicalMaterial({
      color: 0x94A3B8, metalness: 0.85, roughness: 0.25,
      transparent: true, opacity: 0.48, side: THREE.DoubleSide
    });
    var wgDuct = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.36, 0.72), wgMat);
    wgDuct.position.set(0.58, 1.48, -0.05);
    wgGroup.add(wgDuct);

    // Animated TE10 Wave Crests inside Waveguide & Cavity
    var waveMeshes = [];
    for (var wi = 0; wi < 12; wi++) {
      var wTorus = new THREE.Mesh(new THREE.TorusGeometry(0.28, 0.026, 8, 28), matAmberGlow);
      wTorus.rotation.x = Math.PI / 2;
      wgGroup.add(wTorus);
      waveMeshes.push(wTorus);
    }

    // -------------------------------------------------------------------------
    // G. 2,600 RPM Axial Cooling Fan & Airflow Particles (Rear Right)
    // -------------------------------------------------------------------------
    var fanGroup = new THREE.Group();
    fanGroup.position.set(1.58, 0.32, -1.32);
    ovenRoot.add(fanGroup);

    var fanShroud = new THREE.Mesh(new THREE.TorusGeometry(0.55, 0.06, 12, 32), matDarkChassis);
    fanGroup.add(fanShroud);

    var fanRotor = new THREE.Group();
    fanGroup.add(fanRotor);
    var fanHub = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.12, 20), matBrushedSteel);
    fanHub.rotation.x = Math.PI / 2;
    fanRotor.add(fanHub);
    for (var fb = 0; fb < 7; fb++) {
      var fBlade = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.12, 0.02), matCyanGlow);
      var ang = (fb / 7) * Math.PI * 2;
      fBlade.position.set(Math.cos(ang) * 0.30, Math.sin(ang) * 0.30, 0);
      fBlade.rotation.z = ang;
      fBlade.rotation.y = 0.42;
      fanRotor.add(fBlade);
    }

    // Airflow particles (InstancedMesh)
    var airCount = 36;
    var airInst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.028, 8, 8), matCyanGlow, airCount);
    ovenRoot.add(airInst);

    // =========================================================================
    // 5. DEDICATED SPLIT-SCREEN MICRO CUTAWAY SCENES
    // =========================================================================
    // 5A. Micro Scene: HV Doubler (Scene 3)
    var microHvScene = new THREE.Scene();
    microHvScene.background = new THREE.Color(0x0B0E14);
    microHvScene.environment = envMap;
    microHvScene.add(new THREE.AmbientLight(0x94A3B8, 0.7));
    var mhLight = new THREE.SpotLight(0xFFF4E0, 3.0, 20);
    mhLight.position.set(3, 5, 4);
    microHvScene.add(mhLight);
    var mhRoot = new THREE.Group();
    microHvScene.add(mhRoot);
    var mhTx = new THREE.Mesh(new THREE.BoxGeometry(0.9, 0.9, 0.75), matFerrite);
    mhTx.position.x = -0.65;
    mhRoot.add(mhTx);
    var mhW1 = new THREE.Mesh(new THREE.BoxGeometry(1.02, 0.28, 0.52), matCopper);
    mhW1.position.set(-0.65, -0.18, 0);
    mhRoot.add(mhW1);
    var mhW2 = new THREE.Mesh(new THREE.BoxGeometry(1.04, 0.30, 0.52), matCopper);
    mhW2.position.set(-0.65, 0.20, 0);
    mhRoot.add(mhW2);
    var mhCap = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.85, 28), matBrushedSteel);
    mhCap.position.set(0.45, -0.05, 0);
    mhRoot.add(mhCap);
    var mhDiode = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.55, 16), matDarkChassis);
    mhDiode.rotation.z = Math.PI / 2;
    mhDiode.position.set(0.45, 0.56, 0);
    mhRoot.add(mhDiode);
    var mhArc = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.03, 10, 28), matCyanGlow);
    mhArc.position.set(0.45, 0.56, 0);
    mhRoot.add(mhArc);

    // 5B. Micro Scene: Magnetron Cutaway & Electron Spokes (Scenes 4 & 5)
    var microMagScene = new THREE.Scene();
    microMagScene.background = new THREE.Color(0x0B0E14);
    microMagScene.environment = envMap;
    microMagScene.add(new THREE.AmbientLight(0x94A3B8, 0.75));
    var mmLight = new THREE.SpotLight(0xFFF4E0, 3.2, 20);
    mmLight.position.set(2, 6, 4);
    microMagScene.add(mmLight);
    var mmRoot = new THREE.Group();
    microMagScene.add(mmRoot);
    var mmAnode = new THREE.Mesh(createMagnetronAnodeGeometry(0.65, 0.24, 8, 0.52), matCopper);
    mmAnode.rotation.x = Math.PI / 2;
    mmRoot.add(mmAnode);
    var mmCathode = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.068, 0.65, 20), matHotOrange);
    mmRoot.add(mmCathode);
    var mmMagTop = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.22, 32), matFerrite);
    mmMagTop.position.y = 0.55;
    mmRoot.add(mmMagTop);
    var mmMagBot = new THREE.Mesh(new THREE.CylinderGeometry(0.55, 0.55, 0.22, 32), matFerrite);
    mmMagBot.position.y = -0.55;
    mmRoot.add(mmMagBot);
    var mmElecInst = new THREE.InstancedMesh(new THREE.SphereGeometry(0.030, 10, 10), matCyanGlow, elecCount);
    mmRoot.add(mmElecInst);

    // 5C. Micro Scene: 3-Stage Turntable Reduction Gear Train (Scene 7)
    var microGearScene = new THREE.Scene();
    microGearScene.background = new THREE.Color(0x0B0E14);
    microGearScene.environment = envMap;
    microGearScene.add(new THREE.AmbientLight(0x94A3B8, 0.8));
    var mgLight = new THREE.SpotLight(0xFFF4E0, 3.0, 20);
    mgLight.position.set(2, 5, 4);
    microGearScene.add(mgLight);
    var mgRoot = new THREE.Group();
    microGearScene.add(mgRoot);
    var mg1 = wrapGearGroup(createGearGeometry(12, 0.055, 0.14, 0.06), matCopper);
    mg1.rotation.x = Math.PI / 2;
    mg1.position.set(-0.95, 0.08, 0);
    mgRoot.add(mg1);
    var mg2 = wrapGearGroup(createGearGeometry(36, 0.055, 0.14, 0.09), matBrushedSteel);
    mg2.rotation.x = Math.PI / 2;
    mg2.position.set(-0.95 + (12 + 36) * 0.0275, 0.08, 0);
    mgRoot.add(mg2);
    var mg3 = wrapGearGroup(createGearGeometry(14, 0.055, 0.14, 0.06), matAmberGlow);
    mg3.rotation.x = Math.PI / 2;
    mg3.position.set(mg2.position.x, -0.10, 0);
    mgRoot.add(mg3);
    var mg4 = wrapGearGroup(createGearGeometry(42, 0.055, 0.14, 0.10), matBrushedSteel);
    mg4.rotation.x = Math.PI / 2;
    mg4.position.set(mg2.position.x + (14 + 42) * 0.0275, -0.10, 0);
    mgRoot.add(mg4);

    // 5D. Micro Scene: H2O Polar Dipole Oscillation (Scene 8)
    var microDipoleScene = new THREE.Scene();
    microDipoleScene.background = new THREE.Color(0x0B0E14);
    microDipoleScene.environment = envMap;
    microDipoleScene.add(new THREE.AmbientLight(0x94A3B8, 0.85));
    var mdLight = new THREE.SpotLight(0xFFF4E0, 3.0, 20);
    mdLight.position.set(2, 5, 4);
    microDipoleScene.add(mdLight);
    var mdRoot = new THREE.Group();
    microDipoleScene.add(mdRoot);

    var dipoles = [];
    var oxMat = new THREE.MeshPhysicalMaterial({ color: 0xEF4444, roughness: 0.2, metalness: 0.1, clearcoat: 0.8 });
    var hyMat = new THREE.MeshPhysicalMaterial({ color: 0x38BDF8, roughness: 0.2, metalness: 0.1, clearcoat: 0.8 });
    for (var dx = -1; dx <= 1; dx++) {
      for (var dy = -1; dy <= 1; dy++) {
        for (var dz = -1; dz <= 1; dz++) {
          var mol = new THREE.Group();
          mol.position.set(dx * 0.56, dy * 0.48, dz * 0.52);
          var ox = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 16), oxMat);
          mol.add(ox);
          var h1 = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 12), hyMat);
          h1.position.set(0.13, 0.09, 0);
          mol.add(h1);
          var h2 = new THREE.Mesh(new THREE.SphereGeometry(0.068, 12, 12), hyMat);
          h2.position.set(-0.13, 0.09, 0);
          mol.add(h2);
          mdRoot.add(mol);
          dipoles.push({ group: mol, phaseOffset: (dx + dy * 2 + dz * 3) * 0.45 });
        }
      }
    }
    var eFieldArrow = new THREE.Mesh(new THREE.ConeGeometry(0.12, 0.36, 16), matAmberGlow);
    eFieldArrow.position.set(-1.15, 0, 0);
    mdRoot.add(eFieldArrow);

    // =========================================================================
    // 6. GSAP DETERMINISTIC EXPLODED DISMANTLE TIMELINE (scrubbed via seek(t))
    // =========================================================================
    var animState = {
      shellLift: 0,
      doorOpen: 0,
      magExplode: 0,
      wgLift: 0,
      hvPop: 0
    };
    var tl = null;
    if (window.gsap) {
      tl = window.gsap.timeline({ paused: true });
      // Scene 2 (2.8125s): Exploded chassis dismantle
      tl.to(animState, { shellLift: 1.0, doorOpen: 0.55, wgLift: 0.45, duration: 0.75, ease: 'power2.inOut' }, 2.8125);
      // Scene 3 (5.625s): HV doubler pops outward
      tl.to(animState, { hvPop: 1.0, duration: 0.65, ease: 'power2.out' }, 5.625);
      // Scene 4 (8.4375s): Magnetron axial dismantle
      tl.to(animState, { magExplode: 1.0, hvPop: 0.25, duration: 0.70, ease: 'power2.inOut' }, 8.4375);
      // Scene 6 (15.0s): Waveguide settles back onto feed port
      tl.to(animState, { magExplode: 0.25, wgLift: 0.0, duration: 0.65, ease: 'power2.inOut' }, 15.0);
      // Scene 7 (17.8125s): Shell lowers slightly, door closes partially
      tl.to(animState, { shellLift: 0.35, doorOpen: 0.15, magExplode: 0.0, hvPop: 0.0, duration: 0.75, ease: 'power2.inOut' }, 17.8125);
      // Scene 9 (23.4375s): Door & cooling fan showcase
      tl.to(animState, { shellLift: 0.65, doorOpen: 0.40, duration: 0.65, ease: 'power2.inOut' }, 23.4375);
      // Scene 10 (26.25s): Reassemble & lock
      tl.to(animState, { shellLift: 0.0, doorOpen: 0.0, magExplode: 0.0, wgLift: 0.0, hvPop: 0.0, duration: 0.85, ease: 'power3.inOut' }, 26.25);
    }

    return {
      mainScene: mainScene,
      ovenRoot: ovenRoot,
      shellGroup: shellGroup,
      shellWire: shellWire,
      matOuterShell: matOuterShell,
      doorGroup: doorGroup,
      stirrerGroup: stirrerGroup,
      turntableGroup: turntableGroup,
      soupMesh: soupMesh,
      matFood: matFood,
      g1: g1, g2: g2, g3: g3, g4: g4,
      hvGroup: hvGroup,
      hvArc: hvArc,
      magGroup: magGroup,
      magTop: magTop,
      magBot: magBot,
      finsGroup: finsGroup,
      rfAntenna: rfAntenna,
      rfTip: rfTip,
      elecInst: elecInst,
      wgDuct: wgDuct,
      waveMeshes: waveMeshes,
      fanRotor: fanRotor,
      airInst: airInst,
      // Micro scenes
      microHvScene: microHvScene, mhArc: mhArc,
      microMagScene: microMagScene, mmMagTop: mmMagTop, mmMagBot: mmMagBot, mmElecInst: mmElecInst,
      microGearScene: microGearScene, mg1: mg1, mg2: mg2, mg3: mg3, mg4: mg4,
      microDipoleScene: microDipoleScene, dipoles: dipoles, eFieldArrow: eFieldArrow,
      animState: animState,
      tl: tl,
      dummy: new THREE.Object3D(),
      envMap: envMap
    };
  }

  // ============================================================================
  // 7. SCENE-SPECIFIC 3D CALLOUTS
  // ============================================================================
  function getSceneCallouts(idx) {
    switch (idx) {
      case 0: return [
        { label: 'FARADAY DOOR MESH', pos: [-0.82, 0.35, 1.62], side: 'left' },
        { label: 'CONTROL MODULE', pos: [1.64, 0.72, 1.62], side: 'right' }
      ];
      case 1: return [
        { label: '2M219 MAGNETRON', pos: [1.58, 0.62, 0.0], side: 'right' },
        { label: 'WR-340 WAVEGUIDE', pos: [0.58, 1.48, 0.0], side: 'left' },
        { label: 'HV TRANSFORMER', pos: [1.58, -0.78, 0.0], side: 'right' }
      ];
      case 2: return [
        { label: '2,100V STEP-UP COIL', pos: [1.58, -0.58, 0.0], side: 'right' },
        { label: '1.0 uF HV CAPACITOR', pos: [1.63, -0.78, 0.65], side: 'left' }
      ];
      case 3: return [
        { label: '0.18T FERRITE MAGNET', pos: [1.58, 1.35, 0.0], side: 'right' },
        { label: '8-VANE COPPER ANODE', pos: [1.58, 0.62, 0.0], side: 'left' }
      ];
      case 4: return [
        { label: '1,800K CATHODE', pos: [1.58, 0.62, 0.0], side: 'left' },
        { label: '4-SPOKE E-CLOUD', pos: [1.82, 0.62, 0.25], side: 'right' }
      ];
      case 5: return [
        { label: 'RF ANTENNA PROBE', pos: [1.58, 1.45, 0.0], side: 'right' },
        { label: 'TE10 STANDING WAVE', pos: [-0.45, 1.15, 0.0], side: 'left' }
      ];
      case 6: return [
        { label: 'MODE STIRRER', pos: [-0.82, 1.18, 0.0], side: 'left' },
        { label: '5.5 RPM TURNTABLE', pos: [-0.82, -1.05, 0.3], side: 'right' }
      ];
      case 7: return [
        { label: 'POLAR H2O LOAD', pos: [-0.82, -0.82, 0.1], side: 'left' },
        { label: '2.45 GHZ PENETRATION', pos: [-0.45, -0.72, 0.1], side: 'right' }
      ];
      case 8: return [
        { label: '1.5 MM SHIELD MESH', pos: [-0.82, 0.25, 1.62], side: 'left' },
        { label: '2,600 RPM BLOWER', pos: [1.58, 0.32, -1.32], side: 'right' }
      ];
      default: return [
        { label: '2.45 GHZ SYSTEM', pos: [1.58, 0.62, 0.0], side: 'right' },
        { label: 'DIELECTRIC LOAD', pos: [-0.82, -0.82, 0.1], side: 'left' }
      ];
    }
  }

  // ============================================================================
  // 8. MAIN REACT STAGE COMPONENT + EFFECTCOMPOSER + DUAL-VIEWPORT SCISSOR
  // ============================================================================
  window.Stage3DApp = function Stage3DApp(props) {
    var timeSec = clamp(Number(props.timeSec) || 0, 0, DURATION);
    var mountRef = React.useRef(null);
    var gfxRef = React.useRef(null);

    React.useEffect(function () {
      var container = mountRef.current;
      if (!container) return;

      var ren = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
      ren.setPixelRatio(1);
      ren.setSize(1080, 1920);
      ren.outputColorSpace = THREE.SRGBColorSpace;
      ren.toneMapping = THREE.ACESFilmicToneMapping;
      ren.toneMappingExposure = 1.15;
      ren.shadowMap.enabled = true;
      ren.shadowMap.type = THREE.PCFSoftShadowMap;
      container.innerHTML = '';
      container.appendChild(ren.domElement);

      var mainCam = new THREE.PerspectiveCamera(42, 1080 / 1920, 0.1, 120);
      var microCam = new THREE.PerspectiveCamera(32, 1080 / 700, 0.1, 60);

      // EffectComposer with UnrealBloomPass for full-screen cinematic pass
      var composer = null;
      if (THREE.EffectComposer && THREE.RenderPass && THREE.UnrealBloomPass && THREE.ShaderPass && THREE.CopyShader) {
        composer = new THREE.EffectComposer(ren);
        composer.setSize(1080, 1920);
        var renderPass = new THREE.RenderPass(null, mainCam);
        composer.addPass(renderPass);
        var bloomPass = new THREE.UnrealBloomPass(new THREE.Vector2(1080, 1920), 0.36, 0.35, 0.80);
        composer.addPass(bloomPass);
        var copyPass = new THREE.ShaderPass(THREE.CopyShader);
        composer.addPass(copyPass);
      }

      var world = buildWorld(ren);
      if (composer) composer.passes[0].scene = world.mainScene;

      gfxRef.current = {
        ren: ren,
        mainCam: mainCam,
        microCam: microCam,
        composer: composer,
        world: world
      };

      return function () {
        ren.dispose();
        gfxRef.current = null;
      };
    }, []);

    var st = getSceneState(timeSec);
    var sc = st.scene;
    var prev = st.prev;
    var kin = getKinematics(timeSec);
    var beatSync = getBeatSyncState(timeSec);

    // Split-screen transition factor
    var splitTarget = sc.split ? 1.0 : 0.0;
    var splitPrev = prev.split ? 1.0 : 0.0;
    var splitFactor = lerp(splitPrev, splitTarget, st.blend);
    var botVpH = Math.round(700 * splitFactor);
    var topVpH = 1920 - botVpH;

    // Continuous Camera Interpolation
    var az = lerp(prev.az1, lerp(sc.az0, sc.az1, st.localT), st.blend) * Math.PI / 180;
    var el = lerp(prev.el1, lerp(sc.el0, sc.el1, st.localT), st.blend) * Math.PI / 180;
    var dist = lerp(prev.dist1, lerp(sc.dist0, sc.dist1, st.localT), st.blend);
    var fov = lerp(prev.fov1, lerp(sc.fov0, sc.fov1, st.localT), st.blend);
    var tgt = [
      lerp(prev.target1[0], lerp(sc.target0[0], sc.target1[0], st.localT), st.blend),
      lerp(prev.target1[1], lerp(sc.target0[1], sc.target1[1], st.localT), st.blend),
      lerp(prev.target1[2], lerp(sc.target0[2], sc.target1[2], st.localT), st.blend)
    ];

    var projectedCallouts = [];

    if (gfxRef.current) {
      var g = gfxRef.current;
      var w = g.world;
      var ren = g.ren;
      var cam = g.mainCam;

      // Scrub GSAP exploded dismantle timeline
      if (w.tl) {
        w.tl.seek(timeSec, false);
      }
      var a = w.animState;

      // Apply GSAP exploded positions
      w.shellGroup.position.y = a.shellLift * 2.15;
      w.shellGroup.visible = !sc.wireframeShell || Boolean(sc.exploded);
      w.matOuterShell.opacity = sc.wireframeShell ? clamp(0.65 - a.shellLift * 0.25, 0.25, 0.65) : 1.0;
      w.shellWire.visible = Boolean(sc.wireframeShell);

      w.doorGroup.position.x = -0.82 - a.doorOpen * 1.45;
      w.doorGroup.position.z = 1.56 + a.doorOpen * 0.65;
      w.doorGroup.rotation.y = -a.doorOpen * 0.55;

      w.hvGroup.position.x = 1.58 + a.hvPop * 0.65;
      w.hvGroup.position.z = -0.15 + a.hvPop * 0.45;

      w.magTop.position.y = 0.42 + a.magExplode * 0.68;
      w.magBot.position.y = -0.42 - a.magExplode * 0.68;
      w.rfAntenna.position.y = 0.68 + a.magExplode * 0.45;
      w.rfTip.position.y = 0.85 + a.magExplode * 0.45;
      w.finsGroup.position.x = a.magExplode * 0.72;

      w.wgDuct.position.y = 1.48 + a.wgLift * 0.75;

      // Mechanical Kinematics
      w.fanRotor.rotation.z = kin.phaseFan;
      w.turntableGroup.rotation.y = kin.phaseTurntable;
      w.stirrerGroup.rotation.y = -kin.phaseTurntable * 2.2;

      // 3-Stage Gear Train (Z1=12 -> Z2=36 -> Z3=14 -> Z4=42)
      var w1 = kin.phaseTurntable * 9.0;
      var w2 = -w1 * (12.0 / 36.0);
      var w3 = w2;
      var w4 = -w3 * (14.0 / 42.0);
      w.g1.rotation.z = w1; w.g2.rotation.z = w2; w.g3.rotation.z = w3; w.g4.rotation.z = w4;
      w.mg1.rotation.z = w1; w.mg2.rotation.z = w2; w.mg3.rotation.z = w3; w.mg4.rotation.z = w4;

      // HV Arc pulsing
      var arcScale = 0.85 + 0.35 * Math.sin(timeSec * 24.0) * beatSync.beatPulse;
      w.hvArc.scale.setScalar(arcScale);
      w.mhArc.scale.setScalar(arcScale);

      // Food Thermal Color Progression
      var heatFrac = smoothstep(15.0, 29.0, timeSec);
      w.matFood.color.setRGB(lerp(0.22, 1.0, heatFrac), lerp(0.74, 0.42, heatFrac), lerp(0.97, 0.16, heatFrac));
      w.matFood.emissive.setRGB(lerp(0.01, 0.95, heatFrac), lerp(0.45, 0.25, heatFrac), lerp(0.78, 0.05, heatFrac));

      // Update 4-Spoke Lorentz Electron Cloud (both main & micro magnetron)
      for (var ei = 0; ei < 96; ei++) {
        var spoke = ei % 4;
        var frac = Math.floor(ei / 4) / 24.0;
        var baseAng = spoke * (Math.PI / 2) + kin.phaseSpokes + frac * 1.15;
        var radMain = lerp(0.06, 0.155, frac);
        w.dummy.position.set(Math.cos(baseAng) * radMain, (frac - 0.5) * 0.28, Math.sin(baseAng) * radMain);
        w.dummy.scale.setScalar(0.8 + 0.4 * Math.sin(timeSec * 12 + ei));
        w.dummy.updateMatrix();
        w.elecInst.setMatrixAt(ei, w.dummy.matrix);

        var radMicro = lerp(0.08, 0.23, frac);
        w.dummy.position.set(Math.cos(baseAng) * radMicro, (frac - 0.5) * 0.38, Math.sin(baseAng) * radMicro);
        w.dummy.updateMatrix();
        w.mmElecInst.setMatrixAt(ei, w.dummy.matrix);
      }
      w.elecInst.instanceMatrix.needsUpdate = true;
      w.mmElecInst.instanceMatrix.needsUpdate = true;

      // Micro magnetron axial explode
      w.mmMagTop.position.y = 0.55 + a.magExplode * 0.35;
      w.mmMagBot.position.y = -0.55 - a.magExplode * 0.35;

      // Update TE10 Wave Crests (from waveguide down into cavity)
      for (var wi = 0; wi < w.waveMeshes.length; wi++) {
        var wm = w.waveMeshes[wi];
        var wp = ((wi / w.waveMeshes.length) + kin.phaseWave * 0.08) % 1.0;
        if (wp < 0.45) {
          var tWg = wp / 0.45;
          wm.position.set(lerp(1.45, -0.75, tWg), 1.42, -0.05);
          wm.scale.setScalar(0.65);
        } else {
          var tCav = (wp - 0.45) / 0.55;
          wm.position.set(-0.82 + Math.sin(tCav * 6.0) * 0.25, lerp(1.18, -0.82, tCav), 0.05);
          wm.scale.setScalar(lerp(0.65, 1.65, tCav));
        }
      }

      // Update Cooling Airflow Particles
      for (var ai = 0; ai < 36; ai++) {
        var ap = ((ai / 36.0) + timeSec * 1.1) % 1.0;
        w.dummy.position.set(
          1.58 + Math.sin(ai * 2.1) * 0.35,
          0.32 + Math.cos(ai * 1.7) * 0.35,
          lerp(-1.25, 0.55, ap)
        );
        w.dummy.scale.setScalar(Math.sin(ap * Math.PI));
        w.dummy.updateMatrix();
        w.airInst.setMatrixAt(ai, w.dummy.matrix);
      }
      w.airInst.instanceMatrix.needsUpdate = true;

      // Update H2O Polar Dipoles (Scene 8)
      var fieldDir = Math.sin(timeSec * 18.0);
      w.eFieldArrow.rotation.z = fieldDir >= 0 ? -Math.PI / 2 : Math.PI / 2;
      for (var di = 0; di < w.dipoles.length; di++) {
        var dp = w.dipoles[di];
        dp.group.rotation.z = Math.sin(timeSec * 18.0 + dp.phaseOffset) * 1.15;
        dp.group.rotation.x = Math.cos(timeSec * 12.0 + dp.phaseOffset) * 0.45;
      }

      // Update Main Camera
      cam.fov = fov;
      cam.aspect = 1080 / Math.max(1, topVpH);
      cam.updateProjectionMatrix();
      cam.position.set(
        tgt[0] + dist * Math.cos(el) * Math.sin(az),
        tgt[1] + dist * Math.sin(el),
        tgt[2] + dist * Math.cos(el) * Math.cos(az)
      );
      cam.lookAt(tgt[0], tgt[1], tgt[2]);
      w.ovenRoot.updateMatrixWorld(true);

      // Render: Full-Screen via EffectComposer OR Dual-Viewport Split-Screen
      if (splitFactor <= 0.01 && g.composer) {
        ren.setScissorTest(false);
        ren.setViewport(0, 0, 1080, 1920);
        g.composer.render();
      } else {
        ren.setScissorTest(true);
        ren.setViewport(0, botVpH, 1080, topVpH);
        ren.setScissor(0, botVpH, 1080, topVpH);
        ren.render(w.mainScene, cam);

        if (botVpH > 4) {
          var mCam = g.microCam;
          var mFov = sc.microFov || 32;
          var mDist = sc.microDist || 2.3;
          var mAz = (sc.microAz || 25) * Math.PI / 180 + st.localT * 0.45;
          var mEl = (sc.microEl || 20) * Math.PI / 180;
          var mTgt = sc.microTarget || [0, 0, 0];

          mCam.fov = mFov;
          mCam.aspect = 1080 / botVpH;
          mCam.updateProjectionMatrix();
          mCam.position.set(
            mTgt[0] + mDist * Math.cos(mEl) * Math.sin(mAz),
            mTgt[1] + mDist * Math.sin(mEl),
            mTgt[2] + mDist * Math.cos(mEl) * Math.cos(mAz)
          );
          mCam.lookAt(mTgt[0], mTgt[1], mTgt[2]);

          var activeMicro = sc.splitMode === 'hv_doubler' ? w.microHvScene :
            (sc.splitMode === 'magnetron_cutaway' || sc.splitMode === 'electron_spokes') ? w.microMagScene :
            sc.splitMode === 'turntable_gear' ? w.microGearScene :
            w.microDipoleScene;

          ren.setViewport(0, 0, 1080, botVpH);
          ren.setScissor(0, 0, 1080, botVpH);
          ren.render(activeMicro, mCam);
        }
        ren.setScissorTest(false);
      }

      // Project 3D Callouts to 2D Screen Space + Vertical De-Overlap
      var rawCallouts = getSceneCallouts(st.idx);
      var maxBy = splitFactor > 0.5 ? (topVpH - 58) : 1402;
      for (var ci = 0; ci < rawCallouts.length; ci++) {
        var co = rawCallouts[ci];
        var v = new THREE.Vector3(co.pos[0], co.pos[1], co.pos[2]).applyMatrix4(w.ovenRoot.matrixWorld);
        v.project(cam);
        var sx = (v.x * 0.5 + 0.5) * 1080;
        var sy = (-v.y * 0.5 + 0.5) * topVpH;
        if (sx >= 40 && sx <= 1040 && sy >= 360 && sy <= (splitFactor > 0.5 ? topVpH - 30 : 1470)) {
          var estW = co.label.length * 12.6 + 32;
          var maxBx = 880 - estW;
          var bx = co.side === 'right' ? clamp(sx + 68, 48, maxBx) : clamp(sx - 68 - estW, 48, maxBx);
          var by = clamp(sy - 54, 376, maxBy);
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
          var xOv = (bCo.bx < aCo.bx + aCo.estW + 14) && (bCo.bx + bCo.estW + 14 > aCo.bx);
          if (xOv && Math.abs(bCo.by - aCo.by) < 48) {
            bCo.by = clamp(aCo.by + 52, 376, maxBy);
            bCo.ty = bCo.by + 18;
          }
        }
      }
    }

    // Telemetry Vertical Bar Value
    var meterVal = sc.meterLabel === 'CATHODE V' ? kin.cathodeV :
      sc.meterLabel === 'B-FIELD' ? kin.bFieldMt :
      sc.meterLabel === 'FREQUENCY' ? kin.freqMhz :
      sc.meterLabel === 'TURNTABLE' ? kin.turntableRpm.toFixed(1) :
      sc.meterLabel === 'CORE TEMP' ? Math.round(kin.coreTempC) :
      sc.meterLabel === 'AIRFLOW' ? kin.fanRpm :
      sc.meterLabel === 'DISMANTLE' ? Math.round(st.localT * 100) :
      kin.rfPowerW;
    var meterPct = clamp(Number(meterVal) / Math.max(1, sc.meterMax), 0, 1);
    var forceBarHeight = Math.round(lerp(860, 480, splitFactor));

    return e('div', {
      style: {
        width: 1080, height: 1920, position: 'relative', overflow: 'hidden',
        background: '#0B0E14', fontFamily: '"Inter", "Segoe UI", sans-serif',
        userSelect: 'none'
      }
    },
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
          background: '#F5B727', boxShadow: '0 0 12px rgba(245,183,39,0.6)',
          opacity: splitFactor, zIndex: 15
        }
      }),

      // Split-Screen Micro View Badge
      splitFactor > 0.5 && e('div', {
        style: {
          position: 'absolute', left: 48, top: topVpH + 18, zIndex: 25,
          background: '#080A0E', border: '2px solid #38BDF8',
          color: '#38BDF8', padding: '8px 16px', fontSize: 18,
          fontWeight: 900, letterSpacing: '0.08em'
        }
      }, sc.splitMode === 'hv_doubler' ? 'MICRO VIEW: 4,000V DC VOLTAGE DOUBLER' :
         sc.splitMode === 'magnetron_cutaway' ? 'MICRO VIEW: 8-VANE CAVITY MAGNETRON' :
         sc.splitMode === 'electron_spokes' ? 'MICRO VIEW: LORENTZ 4-SPOKE E-CLOUD' :
         sc.splitMode === 'turntable_gear' ? 'MICRO VIEW: 3-STAGE REDUCTION GEARS' :
         'MICRO VIEW: H2O POLAR DIPOLE OSCILLATION'),

      // Ending Resolved Status Pill (Scene 10)
      sc.isEnding && e('div', {
        style: {
          position: 'absolute', left: '50%', bottom: 280, transform: 'translateX(-50%)',
          zIndex: 30, background: '#080A0E', border: '2px solid #10B981',
          color: '#10B981', padding: '12px 26px', fontSize: 22,
          fontWeight: 900, letterSpacing: '0.12em', whiteSpace: 'nowrap'
        }
      }, 'SYSTEM LOCKED • DIELECTRIC HEATING VERIFIED'),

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

      // Top-Left System Badge
      e('div', {
        style: {
          position: 'absolute', left: 48, top: 56, zIndex: 30,
          background: '#080A0E', border: '2px solid #F5B727',
          color: '#F5B727', padding: '10px 18px', fontSize: 20, fontWeight: 900,
          letterSpacing: '0.10em'
        }
      }, '2M219 MAGNETRON • ' + (sc.isEnding ? 'SYSTEM LOCKED' : sc.split ? 'MICRO CUTAWAY' : '3D TELEMETRY')),

      // Top-Right Scene Counter
      e('div', {
        style: {
          position: 'absolute', right: 48, top: 56, zIndex: 30,
          background: '#080A0E', border: '2px solid #2E3442',
          color: '#94A3B8', padding: '10px 18px', fontSize: 20,
          fontWeight: 800, letterSpacing: '0.08em', fontVariantNumeric: 'tabular-nums'
        }
      }, String(sc.id).padStart(2, '0') + ' / 10'),

      // Top-Center Title Box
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

      // Right-Side Vertical Force/Telemetry Bar
      e('div', {
        style: {
          position: 'absolute', right: 36, top: 400, width: 96, height: forceBarHeight,
          zIndex: 25, display: 'flex', flexDirection: 'column', alignItems: 'center'
        }
      },
        e('div', {
          style: {
            fontSize: 13, fontWeight: 900, color: '#F5B727',
            letterSpacing: '0.06em', marginBottom: 8, whiteSpace: 'nowrap'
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
              background: sc.meterLabel === 'CORE TEMP' ? '#FF6B2B' : '#F5B727'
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

      // Bottom Dual Telemetry Boxes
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
            'MAGNETRON / RF FREQ'),
          e('div', { style: { fontSize: 42, fontWeight: 900, color: '#F5B727', marginTop: 4, fontVariantNumeric: 'tabular-nums' } },
            kin.rfPowerW + ' ',
            e('span', { style: { fontSize: 22, color: '#FFFFFF' } }, 'W'),
            e('span', { style: { fontSize: 22, color: '#38BDF8', marginLeft: 14, fontVariantNumeric: 'tabular-nums' } },
              '/ ' + kin.freqMhz + ' MHZ')
          )
        ),
        e('div', {
          style: { flex: 1, background: '#080A0E', border: '2px solid #FFFFFF', padding: '18px 24px', textAlign: 'right' }
        },
          e('div', { style: { fontSize: 17, fontWeight: 800, color: '#94A3B8', letterSpacing: '0.1em' } },
            'CATHODE BIAS / CORE TEMP'),
          e('div', { style: { fontSize: 42, fontWeight: 900, color: '#38BDF8', marginTop: 4, fontVariantNumeric: 'tabular-nums' } },
            '-' + (kin.cathodeV / 1000).toFixed(1) + 'kV ',
            e('span', { style: { fontSize: 22, color: '#FF6B2B', marginLeft: 10, fontVariantNumeric: 'tabular-nums' } },
              Math.round(kin.coreTempC) + ' C')
          )
        )
      )
    );
  };
})();
