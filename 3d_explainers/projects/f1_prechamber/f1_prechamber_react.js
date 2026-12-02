/**
 * How F1 Pre-Chamber Ignition Is Saving Gas Engines
 * Cinematic 3D Engineering Dismantle (30.0s • 10 Scenes • 1080x1920)
 * Three.js r147 + EffectComposer (UnrealBloomPass + BokehPass) + GSAP + React 18 UMD
 */
(function () {
  'use strict';

  window.TOTAL_DURATION = 30.0;
  var e = React.createElement;

  // ============================================================================
  // 1. MATH, EASING & SCORE HELPERS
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

  var gsapEase = (typeof window.gsap !== 'undefined' && window.gsap.parseEase)
    ? window.gsap.parseEase('power2.inOut')
    : function (t) {
        t = clamp(t, 0, 1);
        return t < 0.5 ? 2 * t * t : 1 - Math.pow(-2 * t + 2, 2) / 2;
      };

  var PROJECT_SCORE = window.PROJECT_SCORE || {};
  var BPM = PROJECT_SCORE.BPM || 128;
  var BEAT_SEC = PROJECT_SCORE.BEAT_SEC || (60.0 / BPM);
  var SCORE = PROJECT_SCORE.SCORE || [];
  var SCENES = PROJECT_SCORE.SCENES || [];

  function getBeatSyncState(t) {
    var beatIdx = Math.floor(t / BEAT_SEC);
    var beatPhase = (t % BEAT_SEC) / BEAT_SEC;
    var beatPulse = Math.exp(-7.0 * beatPhase);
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
    var localT = clamp((t - sc.start) / Math.max(0.001, sc.end - sc.start), 0, 1);
    var prev = idx > 0 ? SCENES[idx - 1] : sc;
    var transDur = BEAT_SEC * 0.85;
    var blend = idx > 0 ? gsapEase(clamp((t - sc.start) / transDur, 0, 1)) : 1.0;
    return { idx: idx, scene: sc, prev: prev, localT: localT, blend: blend };
  }

  // ============================================================================
  // 2. CONTINUOUS 4-STROKE KINEMATICS & THERMODYNAMICS
  // ============================================================================
  function getKinematics(t) {
    t = clamp(t, 0, 30.0);
    var ss = getSceneState(t);
    var sc = ss.scene;

    // Continuous crank angle integration (slowMo in macro scenes so piston/jets are clearly legible)
    var dt = 0.04;
    var steps = Math.floor(t / dt);
    var rem = t - steps * dt;
    var crankAngle = 0;

    function omegaAt(tau) {
      var s = getSceneState(tau).scene;
      // Visual angular speed: fast & energetic in full-speed scenes, slowed for macro inspection
      if (s.id === 2) return 2.8;   // Slow spark flame
      if (s.id === 4) return 1.6;   // Macro pre-chamber inspection
      if (s.id === 5) return 3.2;   // Compression swirl
      if (s.id === 6) return 2.4;   // Turbulent jet ignition slow-mo
      if (s.id === 8) return 1.8;   // Active vs Passive
      if (s.id === 3) return 5.5;   // Dismantle
      if (s.id === 7) return 11.0;  // 3x faster combustion power stroke
      if (s.id === 9) return 12.5;  // Crank & valvetrain lockstep
      return 9.5;
    }

    for (var i = 0; i < steps; i++) {
      crankAngle += omegaAt(i * dt) * dt;
    }
    crankAngle += omegaAt(t) * rem;

    // In Scene 5 (Compression) & Scene 6 (TDC Jet Ignition), bias phase for clear physical demonstration
    var cycle4 = crankAngle % (Math.PI * 4);
    var cycleNorm = cycle4 / (Math.PI * 4); // 0..1 across 720 deg

    // Slider-crank geometry: crank radius r = 0.42, rod length L = 1.45
    var r = 0.42;
    var L = 1.45;
    var sinT = Math.sin(crankAngle);
    var cosT = Math.cos(crankAngle);
    var pistonY = r * cosT + Math.sqrt(L * L - r * r * sinT * sinT) - 1.45; // centered around 0
    var rodAngle = Math.asin(clamp((-r * sinT) / L, -0.99, 0.99));

    // Valve lift (Intake: 0..180 deg = 0..0.25 of 720; Exhaust: 540..720 deg = 0.75..1.0)
    var intakeLift = 0;
    var exhaustLift = 0;
    if (cycleNorm < 0.25) {
      intakeLift = Math.sin((cycleNorm / 0.25) * Math.PI);
    } else if (cycleNorm > 0.75) {
      exhaustLift = Math.sin(((cycleNorm - 0.75) / 0.25) * Math.PI);
    }

    // Combustion pulse (fires near TDC compression: cycleNorm ~ 0.48..0.62)
    var combPhase = clamp((cycleNorm - 0.47) / 0.16, 0, 1);
    var isCombusting = cycleNorm >= 0.47 && cycleNorm <= 0.65;
    if (sc.id === 6) {
      // In Scene 6, continuously pulse plasma jets for dramatic slow-mo visualization
      combPhase = (ss.localT * 1.8) % 1.0;
      isCombusting = true;
    } else if (sc.id === 2) {
      combPhase = (ss.localT * 1.4) % 1.0;
      isCombusting = true;
    }

    // Telemetry values by scene
    var rpm = sc.id === 1 ? lerp(4200, 11800, ss.localT) :
              sc.id === 2 ? 4800 :
              sc.id === 3 ? 6500 :
              sc.id === 4 ? 8200 :
              sc.id === 5 ? 9500 :
              sc.id === 6 ? 12000 :
              sc.id === 7 ? 13200 :
              sc.id === 8 ? 11000 :
              sc.id === 9 ? 12000 : 12400;

    var bte = sc.id <= 2 ? 36.4 :
              sc.id === 3 ? 41.2 :
              sc.id <= 5 ? 46.8 :
              sc.id === 6 ? 51.5 :
              sc.id === 7 ? 52.1 :
              sc.id === 8 ? 52.0 : 52.4;

    var lambdaVal = sc.id <= 2 ? 1.00 : (sc.id === 8 ? 1.85 : 2.05);
    var burnMs = sc.id <= 2 ? 4.2 : 1.3;
    var jetVel = sc.id <= 2 ? 28 : 480;

    return {
      crankAngle: crankAngle,
      camAngle: crankAngle * 0.5,
      pistonY: pistonY,
      rodAngle: rodAngle,
      crankPinX: r * sinT,
      crankPinY: r * cosT - 1.45,
      intakeLift: intakeLift,
      exhaustLift: exhaustLift,
      combPhase: combPhase,
      isCombusting: isCombusting,
      rpm: Math.round(rpm),
      bte: bte,
      lambdaVal: lambdaVal,
      burnMs: burnMs,
      jetVel: jetVel
    };
  }

  // ============================================================================
  // 3. PROCEDURAL HDRI & STUDIO TEXTURES
  // ============================================================================
  function createStudioEnvMap(renderer) {
    var w = 256, h = 128;
    var data = new Uint8Array(w * h * 4);
    for (var y = 0; y < h; y++) {
      var v = y / (h - 1); // 0 bottom, 1 top
      for (var x = 0; x < w; x++) {
        var u = x / (w - 1);
        var idx = (y * w + x) * 4;
        // Base dark warm-charcoal studio gradient
        var r = 22 + 24 * Math.pow(v, 1.5);
        var g = 25 + 26 * Math.pow(v, 1.5);
        var b = 34 + 30 * Math.pow(v, 1.5);

        // Warm overhead softbox strip
        if (v > 0.72 && v < 0.92 && u > 0.25 && u < 0.75) {
          r += 210; g += 185; b += 145;
        }
        // Cool cyan rim light panel on left
        if (v > 0.35 && v < 0.70 && u > 0.05 && u < 0.20) {
          r += 55; g += 155; b += 225;
        }
        // Warm amber key panel on right
        if (v > 0.40 && v < 0.75 && u > 0.78 && u < 0.93) {
          r += 225; g += 145; b += 55;
        }

        data[idx] = clamp(Math.round(r), 0, 255);
        data[idx + 1] = clamp(Math.round(g), 0, 255);
        data[idx + 2] = clamp(Math.round(b), 0, 255);
        data[idx + 3] = 255;
      }
    }
    var tex = new THREE.DataTexture(data, w, h, THREE.RGBAFormat);
    tex.mapping = THREE.EquirectangularReflectionMapping;
    tex.encoding = THREE.sRGBEncoding;
    tex.needsUpdate = true;

    var pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();
    var envRT = pmrem.fromEquirectangular(tex);
    tex.dispose();
    pmrem.dispose();
    return envRT.texture;
  }

  function makeEngineeringGridTexture() {
    var c = document.createElement('canvas');
    c.width = 512; c.height = 512;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#12151C';
    ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = '#171B24';
    ctx.fillRect(0, 0, 256, 256);
    ctx.fillRect(256, 256, 256, 256);
    ctx.strokeStyle = '#252B3B';
    ctx.lineWidth = 2;
    for (var i = 0; i <= 512; i += 64) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 512); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(512, i); ctx.stroke();
    }
    var tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(28, 28);
    tex.anisotropy = 8;
    return tex;
  }

  function createHelixCurve(radius, height, turns) {
    var pts = [];
    var segs = 48;
    for (var i = 0; i <= segs; i++) {
      var u = i / segs;
      var ang = u * Math.PI * 2 * turns;
      pts.push(new THREE.Vector3(Math.cos(ang) * radius, (u - 0.5) * height, Math.sin(ang) * radius));
    }
    return new THREE.CatmullRomCurve3(pts);
  }

  // ============================================================================
  // 4. THREE.JS ENGINE BUILDER (MAIN + MICRO CUTAWAY SCENES)
  // ============================================================================
  function buildEngineWorld(renderer) {
    var envMap = createStudioEnvMap(renderer);

    // PBR Materials (MeshPhysicalMaterial)
    var matBilletedAlum = new THREE.MeshPhysicalMaterial({
      color: 0x9AA5B4, metalness: 0.88, roughness: 0.24, clearcoat: 0.25, clearcoatRoughness: 0.2, envMapIntensity: 1.35
    });
    var matDarkSteel = new THREE.MeshPhysicalMaterial({
      color: 0x262D3B, metalness: 0.85, roughness: 0.34, clearcoat: 0.15, envMapIntensity: 1.2
    });
    var matTitanium = new THREE.MeshPhysicalMaterial({
      color: 0xCBD5E1, metalness: 0.92, roughness: 0.18, clearcoat: 0.3, envMapIntensity: 1.4
    });
    var matInconel = new THREE.MeshPhysicalMaterial({
      color: 0xD97706, metalness: 0.90, roughness: 0.22, clearcoat: 0.35, emissive: 0x331400, emissiveIntensity: 0.25, envMapIntensity: 1.5
    });
    var matCarbon = new THREE.MeshPhysicalMaterial({
      color: 0x161922, metalness: 0.25, roughness: 0.28, clearcoat: 0.92, clearcoatRoughness: 0.12, envMapIntensity: 1.4
    });
    var matCeramic = new THREE.MeshPhysicalMaterial({
      color: 0xF1F5F9, metalness: 0.05, roughness: 0.18, clearcoat: 0.6, envMapIntensity: 1.0
    });
    var matCopper = new THREE.MeshPhysicalMaterial({
      color: 0xF59E0B, metalness: 0.92, roughness: 0.20, envMapIntensity: 1.4
    });
    var matCylinderGlass = new THREE.MeshPhysicalMaterial({
      color: 0x38BDF8, metalness: 0.1, roughness: 0.12, transparent: true, opacity: 0.18,
      transmission: 0.55, side: THREE.DoubleSide, depthWrite: false
    });
    var matWireCut = new THREE.MeshBasicMaterial({
      color: 0x38BDF8, wireframe: true, transparent: true, opacity: 0.22
    });
    var matPlasmaJet = new THREE.MeshBasicMaterial({
      color: 0xF5B727, transparent: true, opacity: 0.88, blending: THREE.AdditiveBlending, depthWrite: false
    });
    var matPlasmaCore = new THREE.MeshBasicMaterial({
      color: 0x38BDF8, transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, depthWrite: false
    });
    var matSlowFlame = new THREE.MeshBasicMaterial({
      color: 0xFF6B2B, transparent: true, opacity: 0.65, blending: THREE.AdditiveBlending, depthWrite: false
    });
    var matKnockHot = new THREE.MeshBasicMaterial({
      color: 0xEF4444, transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, depthWrite: false
    });

    // ---- MAIN SCENE ----
    var mainScene = new THREE.Scene();
    mainScene.background = new THREE.Color(0x0D0F15);
    mainScene.fog = new THREE.FogExp2(0x0D0F15, 0.022);
    mainScene.environment = envMap;

    // Dramatic Three-Point + Rim SpotLights
    var keySpot = new THREE.SpotLight(0xFFF3DB, 2.8, 40, Math.PI / 4, 0.45, 1.2);
    keySpot.position.set(6.5, 10.5, 7.5);
    keySpot.castShadow = true;
    keySpot.shadow.mapSize.set(2048, 2048);
    keySpot.shadow.bias = -0.0004;
    mainScene.add(keySpot);

    var rimSpot = new THREE.SpotLight(0x38BDF8, 2.2, 35, Math.PI / 3, 0.55, 1.2);
    rimSpot.position.set(-7.5, 6.0, -6.5);
    mainScene.add(rimSpot);

    var warmFill = new THREE.PointLight(0xF59E0B, 1.4, 22);
    warmFill.position.set(4.0, -1.5, -4.5);
    mainScene.add(warmFill);

    var ambLight = new THREE.AmbientLight(0x64748B, 0.55);
    mainScene.add(ambLight);

    // Ground Studio Grid
    var gridTex = makeEngineeringGridTexture();
    var floorGeo = new THREE.PlaneGeometry(60, 60);
    var floorMat = new THREE.MeshStandardMaterial({
      map: gridTex, roughness: 0.65, metalness: 0.25
    });
    var floor = new THREE.Mesh(floorGeo, floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -2.35;
    floor.receiveShadow = true;
    mainScene.add(floor);

    // Engine Root Group
    var root = new THREE.Group();
    mainScene.add(root);

    // 1. Crankcase & Crankshaft
    var crankGroup = new THREE.Group();
    crankGroup.position.set(0, -1.45, 0);
    root.add(crankGroup);

    var crankAxis = new THREE.Group();
    crankGroup.add(crankAxis);

    var mainJournalGeo = new THREE.CylinderGeometry(0.24, 0.24, 2.2, 24);
    mainJournalGeo.rotateX(Math.PI / 2);
    var mainJournal = new THREE.Mesh(mainJournalGeo, matTitanium);
    mainJournal.castShadow = true;
    crankAxis.add(mainJournal);

    // Counterweights
    var cwShape = new THREE.Shape();
    cwShape.absarc(0, 0, 0.68, -Math.PI * 0.35, Math.PI * 0.35, false);
    cwShape.lineTo(0.18, 0.18);
    cwShape.lineTo(-0.18, 0.18);
    cwShape.closePath();
    var cwGeo = new THREE.ExtrudeGeometry(cwShape, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 2 });
    cwGeo.center();
    var cw1 = new THREE.Mesh(cwGeo, matDarkSteel);
    cw1.position.set(0, -0.22, 0.42);
    cw1.rotation.z = Math.PI;
    var cw2 = cw1.clone();
    cw2.position.z = -0.42;
    crankAxis.add(cw1, cw2);

    var crankPinGeo = new THREE.CylinderGeometry(0.16, 0.16, 0.68, 20);
    crankPinGeo.rotateX(Math.PI / 2);
    var crankPin = new THREE.Mesh(crankPinGeo, matCopper);
    crankPin.position.set(0, 0.42, 0);
    crankAxis.add(crankPin);

    // 2. Connecting Rod
    var rodPivot = new THREE.Group();
    root.add(rodPivot);
    var rodBeam = new THREE.Mesh(new THREE.BoxGeometry(0.16, 1.45, 0.12), matTitanium);
    rodBeam.position.y = 0.725;
    rodBeam.castShadow = true;
    var bigEnd = new THREE.Mesh(new THREE.CylinderGeometry(0.25, 0.25, 0.22, 24), matDarkSteel);
    bigEnd.rotation.x = Math.PI / 2;
    var smallEnd = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.24, 20), matTitanium);
    smallEnd.rotation.x = Math.PI / 2;
    smallEnd.position.y = 1.45;
    rodPivot.add(rodBeam, bigEnd, smallEnd);

    // 3. Forged Piston
    var pistonGroup = new THREE.Group();
    root.add(pistonGroup);
    var pistonCrown = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.84, 0.44, 36), matBilletedAlum);
    pistonCrown.castShadow = true;
    pistonGroup.add(pistonCrown);
    // Compression rings
    for (var ri = 0; ri < 2; ri++) {
      var ring = new THREE.Mesh(new THREE.TorusGeometry(0.845, 0.018, 10, 40), matCopper);
      ring.rotation.x = Math.PI / 2;
      ring.position.y = 0.14 - ri * 0.08;
      pistonGroup.add(ring);
    }

    // 4. Cylinder Bore & Cutaway Liner
    var blockGroup = new THREE.Group();
    blockGroup.position.set(0, 0.22, 0);
    root.add(blockGroup);

    var cylGlass = new THREE.Mesh(new THREE.CylinderGeometry(0.89, 0.89, 1.95, 40, 1, true), matCylinderGlass);
    blockGroup.add(cylGlass);
    var cylWire = new THREE.Mesh(new THREE.CylinderGeometry(0.92, 0.92, 1.98, 24, 6, true), matWireCut);
    blockGroup.add(cylWire);
    // Cutaway block deck flange
    var deckRing = new THREE.Mesh(new THREE.RingGeometry(0.90, 1.32, 32), matDarkSteel);
    deckRing.rotation.x = -Math.PI / 2;
    deckRing.position.y = 0.98;
    blockGroup.add(deckRing);

    // 5. Cylinder Head (Explodable)
    var headGroup = new THREE.Group();
    headGroup.position.set(0, 1.32, 0);
    root.add(headGroup);

    var headBase = new THREE.Mesh(new THREE.BoxGeometry(2.35, 0.48, 1.95), matBilletedAlum);
    headBase.position.y = 0.24;
    headBase.castShadow = true;
    var headWire = new THREE.Mesh(new THREE.BoxGeometry(2.38, 0.50, 1.98), matWireCut);
    headWire.position.y = 0.24;
    headGroup.add(headBase, headWire);

    // 6. 4-Valve Titanium Valvetrain (Explodable with Head)
    var valvesGroup = new THREE.Group();
    headGroup.add(valvesGroup);
    var intakeValves = [];
    var exhaustValves = [];
    var springGeo = new THREE.TubeGeometry(createHelixCurve(0.11, 0.38, 5), 32, 0.016, 8, false);
    var valveOffsets = [
      { x: -0.44, z: -0.36, type: 'in' },
      { x: -0.44, z: 0.36, type: 'in' },
      { x: 0.44, z: -0.36, type: 'ex' },
      { x: 0.44, z: 0.36, type: 'ex' }
    ];
    valveOffsets.forEach(function (vo) {
      var vg = new THREE.Group();
      vg.position.set(vo.x, 0.04, vo.z);
      var disc = new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.19, 0.035, 20), vo.type === 'in' ? matTitanium : matInconel);
      var stem = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.62, 12), matTitanium);
      stem.position.y = 0.31;
      var spring = new THREE.Mesh(springGeo, matCopper);
      spring.position.y = 0.42;
      vg.add(disc, stem, spring);
      valvesGroup.add(vg);
      if (vo.type === 'in') intakeValves.push(vg); else exhaustValves.push(vg);
    });

    // 7. Central Pre-Chamber Cartridge (Explodable independently!)
    var prechamberGroup = new THREE.Group();
    prechamberGroup.position.set(0, 1.24, 0);
    root.add(prechamberGroup);

    // Inconel Pre-Chamber Cup
    var pcCup = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.17, 0.44, 24), matInconel);
    pcCup.position.y = 0.10;
    pcCup.castShadow = true;
    prechamberGroup.add(pcCup);

    // 8 Laser-Drilled Nozzle Tips (glowing ports)
    var nozzlePorts = [];
    for (var ni = 0; ni < 8; ni++) {
      var nang = (ni / 8) * Math.PI * 2;
      var port = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.12, 8), matCopper);
      port.position.set(Math.cos(nang) * 0.16, -0.08, Math.sin(nang) * 0.16);
      port.rotation.z = Math.cos(nang) * 1.1;
      port.rotation.x = -Math.sin(nang) * 1.1;
      prechamberGroup.add(port);
      nozzlePorts.push(port);
    }

    // Spark Plug & Ceramic Insulator
    var sparkIns = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.075, 0.42, 16), matCeramic);
    sparkIns.position.y = 0.50;
    var sparkBoot = new THREE.Mesh(new THREE.CylinderGeometry(0.085, 0.085, 0.18, 16), matDarkSteel);
    sparkBoot.position.y = 0.76;
    prechamberGroup.add(sparkIns, sparkBoot);

    // Piezo Micro-Injector (angled beside spark plug)
    var microInj = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.032, 0.48, 12), matCopper);
    microInj.position.set(0.14, 0.46, 0);
    microInj.rotation.z = -0.32;
    prechamberGroup.add(microInj);

    // 8. DOHC Camshafts (Explodable)
    var camsGroup = new THREE.Group();
    camsGroup.position.set(0, 1.98, 0);
    root.add(camsGroup);

    var camShafts = [];
    [-0.44, 0.44].forEach(function (cx) {
      var camWrap = new THREE.Group();
      camWrap.position.set(cx, 0, 0);
      var shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 1.95, 16), matTitanium);
      shaft.rotation.x = Math.PI / 2;
      camWrap.add(shaft);

      // Cam lobes
      [-0.36, 0.36].forEach(function (cz) {
        var lobe = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.24, 0.12), matCopper);
        lobe.position.set(0, 0.06, cz);
        camWrap.add(lobe);
      });
      // Cam sprocket gear
      var gear = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.08, 24), matDarkSteel);
      gear.rotation.x = Math.PI / 2;
      gear.position.z = 1.02;
      camWrap.add(gear);

      camsGroup.add(camWrap);
      camShafts.push(camWrap);
    });

    // 9. Carbon Fiber Valve Cover (Explodable)
    var coverGroup = new THREE.Group();
    coverGroup.position.set(0, 2.28, 0);
    root.add(coverGroup);
    var coverMesh = new THREE.Mesh(new THREE.BoxGeometry(2.25, 0.32, 1.88), matCarbon);
    coverMesh.castShadow = true;
    var coverStripe = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.34, 1.90), matInconel);
    coverGroup.add(coverMesh, coverStripe);

    // 10. Combustion Effects in Main Cylinder
    var flameGroup = new THREE.Group();
    flameGroup.position.set(0, 1.15, 0);
    root.add(flameGroup);

    // Slow spherical flame (Scene 2)
    var slowFlame = new THREE.Mesh(new THREE.SphereGeometry(0.55, 24, 18), matSlowFlame);
    flameGroup.add(slowFlame);

    // Knock hotspots (Scene 2)
    var knockSpots = [];
    for (var ki = 0; ki < 4; ki++) {
      var kang = (ki / 4) * Math.PI * 2 + 0.4;
      var ks = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 12), matKnockHot);
      ks.position.set(Math.cos(kang) * 0.72, -0.35, Math.sin(kang) * 0.72);
      flameGroup.add(ks);
      knockSpots.push(ks);
    }

    // 8 Supersonic Plasma Jet Cones (Scenes 6-7)
    var jetCones = [];
    var jetConeGeo = new THREE.ConeGeometry(0.14, 0.82, 14);
    jetConeGeo.translate(0, -0.41, 0);
    for (var ji = 0; ji < 8; ji++) {
      var jang = (ji / 8) * Math.PI * 2;
      var jWrap = new THREE.Group();
      jWrap.position.set(Math.cos(jang) * 0.14, -0.02, Math.sin(jang) * 0.14);
      jWrap.rotation.y = -jang;
      jWrap.rotation.z = 1.05; // angled downward & outward into main chamber
      var cone = new THREE.Mesh(jetConeGeo, ji % 2 === 0 ? matPlasmaJet : matPlasmaCore);
      jWrap.add(cone);
      flameGroup.add(jWrap);
      jetCones.push(cone);
    }

    // InstancedMesh Swirl & Plasma Particles (72 particles)
    var P_COUNT = 72;
    var pGeo = new THREE.SphereGeometry(0.032, 8, 8);
    var pMat = new THREE.MeshBasicMaterial({ color: 0x38BDF8, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending });
    var pInst = new THREE.InstancedMesh(pGeo, pMat, P_COUNT);
    flameGroup.add(pInst);
    var pDummy = new THREE.Object3D();

    // ---- DEDICATED MICRO CUTAWAY SCENE (Split-Screen Bottom Viewport) ----
    var microScene = new THREE.Scene();
    microScene.background = new THREE.Color(0x090B10);
    microScene.environment = envMap;

    var mSpot1 = new THREE.SpotLight(0xFFF3DB, 2.6, 20, Math.PI / 3, 0.5, 1.0);
    mSpot1.position.set(3, 5, 4);
    microScene.add(mSpot1);
    var mSpot2 = new THREE.SpotLight(0x38BDF8, 2.0, 20, Math.PI / 3, 0.5, 1.0);
    mSpot2.position.set(-4, 2, -3);
    microScene.add(mSpot2);
    microScene.add(new THREE.AmbientLight(0x64748B, 0.7));

    // Micro Assembly A: Pre-Chamber Cutaway Cup + Spark + Injector + Plasma Jets
    var microPreGroup = new THREE.Group();
    microScene.add(microPreGroup);

    var mCupOuter = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.30, 0.78, 28, 1, true), matInconel);
    var mCupWire = new THREE.Mesh(new THREE.CylinderGeometry(0.44, 0.32, 0.80, 16, 4, true), matWireCut);
    var mSpark = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.55, 16), matCeramic);
    mSpark.position.y = 0.55;
    var mElectrode = new THREE.Mesh(new THREE.CylinderGeometry(0.025, 0.025, 0.24, 12), matTitanium);
    mElectrode.position.y = 0.22;
    var mInj = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.035, 0.55, 12), matCopper);
    mInj.position.set(0.24, 0.48, 0);
    mInj.rotation.z = -0.35;
    var mSparkArc = new THREE.Mesh(new THREE.SphereGeometry(0.11, 16, 12), matPlasmaCore);
    mSparkArc.position.y = 0.08;
    microPreGroup.add(mCupOuter, mCupWire, mSpark, mElectrode, mInj, mSparkArc);

    var mJets = [];
    for (var mj = 0; mj < 8; mj++) {
      var mang = (mj / 8) * Math.PI * 2;
      var mjWrap = new THREE.Group();
      mjWrap.position.set(Math.cos(mang) * 0.24, -0.32, Math.sin(mang) * 0.24);
      mjWrap.rotation.y = -mang;
      mjWrap.rotation.z = 0.95;
      var mCone = new THREE.Mesh(new THREE.ConeGeometry(0.11, 0.75, 12), mj % 2 === 0 ? matPlasmaJet : matPlasmaCore);
      mCone.position.y = -0.37;
      mjWrap.add(mCone);
      microPreGroup.add(mjWrap);
      mJets.push(mCone);
    }

    // Micro Assembly B: Active vs Passive Comparison (Scene 8)
    var microCompGroup = new THREE.Group();
    microScene.add(microCompGroup);

    // Left: Active (with injector)
    var actCup = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.20, 0.58, 20), matInconel);
    actCup.position.set(-0.62, 0, 0);
    var actInj = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.03, 0.45, 12), matCopper);
    actInj.position.set(-0.42, 0.36, 0);
    actInj.rotation.z = -0.35;
    var actSpark = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.45, 12), matCeramic);
    actSpark.position.set(-0.62, 0.42, 0);
    var actGlow = new THREE.Mesh(new THREE.SphereGeometry(0.16, 14, 12), matPlasmaJet);
    actGlow.position.set(-0.62, -0.34, 0);
    microCompGroup.add(actCup, actInj, actSpark, actGlow);

    // Right: Passive (no injector, larger orifice)
    var pasCup = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.20, 0.58, 20), matTitanium);
    pasCup.position.set(0.62, 0, 0);
    var pasSpark = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.45, 12), matCeramic);
    pasSpark.position.set(0.62, 0.42, 0);
    var pasGlow = new THREE.Mesh(new THREE.SphereGeometry(0.13, 14, 12), matPlasmaCore);
    pasGlow.position.set(0.62, -0.34, 0);
    microCompGroup.add(pasCup, pasSpark, pasGlow);

    // Micro Assembly C: Conventional Spark & Knock (Scene 2)
    var microKnockGroup = new THREE.Group();
    microScene.add(microKnockGroup);
    var kPlug = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.65, 16), matCeramic);
    kPlug.position.y = 1.15;
    var kFlame = new THREE.Mesh(new THREE.SphereGeometry(0.48, 20, 16), matSlowFlame);
    kFlame.position.y = 0.72;
    var kDet = new THREE.Mesh(new THREE.SphereGeometry(0.22, 16, 12), matKnockHot);
    kDet.position.set(0.65, 0.55, 0.15);
    microKnockGroup.add(kPlug, kFlame, kDet);

    return {
      mainScene: mainScene,
      microScene: microScene,
      root: root,
      gridTex: gridTex,
      crankAxis: crankAxis,
      rodPivot: rodPivot,
      pistonGroup: pistonGroup,
      cylGlass: cylGlass,
      cylWire: cylWire,
      headGroup: headGroup,
      headBase: headBase,
      intakeValves: intakeValves,
      exhaustValves: exhaustValves,
      prechamberGroup: prechamberGroup,
      camsGroup: camsGroup,
      camShafts: camShafts,
      coverGroup: coverGroup,
      slowFlame: slowFlame,
      knockSpots: knockSpots,
      jetCones: jetCones,
      pInst: pInst,
      pMat: pMat,
      pDummy: pDummy,
      P_COUNT: P_COUNT,
      microPreGroup: microPreGroup,
      microCompGroup: microCompGroup,
      microKnockGroup: microKnockGroup,
      mSparkArc: mSparkArc,
      mJets: mJets,
      kFlame: kFlame,
      kDet: kDet,
      actGlow: actGlow,
      pasGlow: pasGlow
    };
  }

  // ============================================================================
  // 5. REACT STAGE APP & COMPOSER RENDER LOOP
  // ============================================================================
  window.Stage3DApp = function Stage3DApp(props) {
    var timeSec = clamp(props.timeSec || 0, 0, 30.0);
    var mountRef = React.useRef(null);
    var engineRef = React.useRef(null);
    var [hudData, setHudData] = React.useState({
      sceneIdx: 0,
      scene: SCENES[0] || {},
      kin: getKinematics(0),
      beat: getBeatSyncState(0),
      splitFactor: 0,
      callouts: []
    });

    React.useEffect(function () {
      var el = mountRef.current;
      if (!el) return;

      var ren = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
      ren.setPixelRatio(1);
      ren.setSize(1080, 1920);
      ren.toneMapping = THREE.ACESFilmicToneMapping;
      ren.toneMappingExposure = 1.15;
      ren.shadowMap.enabled = true;
      ren.shadowMap.type = THREE.PCFSoftShadowMap;
      ren.outputEncoding = THREE.sRGBEncoding;
      el.innerHTML = '';
      el.appendChild(ren.domElement);

      var cam = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.1, 120);
      var microCam = new THREE.PerspectiveCamera(30, 1080 / 640, 0.1, 60);
      var world = buildEngineWorld(ren);

      // EffectComposer (UnrealBloomPass + BokehPass) for full-screen cinematic shots
      var composer = null;
      var bokehPass = null;
      if (typeof THREE.EffectComposer === 'function') {
        composer = new THREE.EffectComposer(ren);
        composer.addPass(new THREE.RenderPass(world.mainScene, cam));
        if (typeof THREE.UnrealBloomPass === 'function') {
          var bloom = new THREE.UnrealBloomPass(new THREE.Vector2(1080, 1920), 0.38, 0.55, 0.80);
          composer.addPass(bloom);
        }
        if (typeof THREE.BokehPass === 'function') {
          bokehPass = new THREE.BokehPass(world.mainScene, cam, {
            focus: 8.5, aperture: 0.00014, maxblur: 0.004, width: 1080, height: 1920
          });
          composer.addPass(bokehPass);
        }
      }

      engineRef.current = { ren: ren, cam: cam, microCam: microCam, world: world, composer: composer, bokehPass: bokehPass };

      return function () {
        if (composer && composer.dispose) composer.dispose();
        ren.dispose();
        engineRef.current = null;
      };
    }, []);

    React.useEffect(function () {
      var eng = engineRef.current;
      if (!eng) return;

      var ss = getSceneState(timeSec);
      var sc = ss.scene;
      var prev = ss.prev;
      var kin = getKinematics(timeSec);
      var beat = getBeatSyncState(timeSec);
      var w = eng.world;

      // 1. Continuous Explode & Cutaway Interpolation
      var explode = lerp(prev.explode || 0, sc.explode || 0, ss.blend);
      var cutaway = lerp(prev.cutaway || 0.5, sc.cutaway || 0.5, ss.blend);

      w.headGroup.position.y = 1.32 + explode * 0.88;
      w.prechamberGroup.position.y = 1.24 + explode * 1.28;
      w.camsGroup.position.y = 1.98 + explode * 1.62;
      w.coverGroup.position.y = 2.28 + explode * 2.18;

      // Cylinder & Head translucency
      w.cylGlass.material.opacity = lerp(0.45, 0.14, cutaway);
      w.cylWire.material.opacity = lerp(0.08, 0.28, cutaway);
      w.headBase.material.transparent = cutaway > 0.65;
      w.headBase.material.opacity = cutaway > 0.65 ? lerp(1.0, 0.35, (cutaway - 0.65) / 0.35) : 1.0;

      // 2. Mechanical Kinematics
      w.crankAxis.rotation.z = -kin.crankAngle;
      w.rodPivot.position.set(kin.crankPinX, kin.crankPinY, 0);
      w.rodPivot.rotation.z = kin.rodAngle;
      w.pistonGroup.position.set(0, kin.pistonY, 0);

      w.intakeValves.forEach(function (v) { v.position.y = 0.04 - kin.intakeLift * 0.22; });
      w.exhaustValves.forEach(function (v) { v.position.y = 0.04 - kin.exhaustLift * 0.22; });
      w.camShafts.forEach(function (cs) { cs.rotation.z = -kin.camAngle; });

      // Subtle engineering grid scroll
      w.gridTex.offset.x = (timeSec * 0.08) % 1.0;

      // 3. Combustion & Particles
      var isSlowKnock = sc.id === 2;
      var isJets = sc.id === 6 || sc.id === 7 || sc.id === 10;
      var isSwirl = sc.id === 5;

      w.slowFlame.visible = isSlowKnock;
      w.knockSpots.forEach(function (ks, i) {
        ks.visible = isSlowKnock;
        if (isSlowKnock) {
          var kp = 0.6 + 0.5 * Math.sin(timeSec * 14 + i * 1.7);
          ks.scale.setScalar(kp);
        }
      });
      if (isSlowKnock) {
        w.slowFlame.scale.setScalar(0.35 + kin.combPhase * 0.65);
      }

      w.jetCones.forEach(function (jc, i) {
        jc.visible = isJets;
        if (isJets) {
          var jScale = sc.id === 6 ? (0.55 + 0.65 * Math.sin(kin.combPhase * Math.PI)) : (0.35 + 0.55 * kin.combPhase);
          jc.scale.set(1.0, clamp(jScale, 0.15, 1.35), 1.0);
        }
      });

      // InstancedMesh Swirl & Plasma Particles
      w.pMat.color.setHex(isSwirl ? 0x38BDF8 : (isJets ? 0xF5B727 : 0xFF6B2B));
      for (var pi = 0; pi < w.P_COUNT; pi++) {
        var u = ((pi / w.P_COUNT) + timeSec * (isSwirl ? 0.55 : 0.9)) % 1.0;
        var ang = pi * 2.399 + timeSec * (isSwirl ? 7.5 : 3.5);
        var rad = isSwirl ? lerp(0.75, 0.12, u) : lerp(0.12, 0.82, u);
        var py = isSwirl ? lerp(-0.85, 0.15, u) : lerp(0.05, -0.75, u);
        w.pDummy.position.set(Math.cos(ang) * rad, py, Math.sin(ang) * rad);
        w.pDummy.scale.setScalar(isSlowKnock ? 0.001 : (0.5 + 0.8 * Math.sin(u * Math.PI)));
        w.pDummy.updateMatrix();
        w.pInst.setMatrixAt(pi, w.pDummy.matrix);
      }
      w.pInst.instanceMatrix.needsUpdate = true;

      // 4. Camera Rig (Continuous movement in EVERY scene)
      var easeLocal = gsapEase(ss.localT);
      var azDeg = lerp(
        lerp(prev.az1, prev.az0, 0), // continuous from prev.az1
        lerp(sc.az0, sc.az1, easeLocal),
        ss.blend
      );
      var elDeg = lerp(prev.el1, lerp(sc.el0, sc.el1, easeLocal), ss.blend);
      var dist = lerp(prev.dist1, lerp(sc.dist0, sc.dist1, easeLocal), ss.blend);
      var fov = lerp(prev.fov1, lerp(sc.fov0, sc.fov1, easeLocal), ss.blend);

      var tx = lerp(prev.target1[0], lerp(sc.target0[0], sc.target1[0], easeLocal), ss.blend);
      var ty = lerp(prev.target1[1], lerp(sc.target0[1], sc.target1[1], easeLocal), ss.blend);
      var tz = lerp(prev.target1[2], lerp(sc.target0[2], sc.target1[2], easeLocal), ss.blend);

      var az = azDeg * Math.PI / 180;
      var el = elDeg * Math.PI / 180;
      eng.cam.fov = fov;
      eng.cam.position.set(
        tx + dist * Math.cos(el) * Math.sin(az),
        ty + dist * Math.sin(el),
        tz + dist * Math.cos(el) * Math.cos(az)
      );
      eng.cam.lookAt(tx, ty, tz);

      // 5. Split-Screen Dual-Viewport & Micro Scene
      var splitTarget = sc.split ? 1.0 : 0.0;
      var prevSplit = prev.split ? 1.0 : 0.0;
      var splitFactor = lerp(prevSplit, splitTarget, ss.blend);
      var botVpH = Math.round(640 * splitFactor);
      var topVpH = 1920 - botVpH;

      eng.cam.aspect = 1080 / Math.max(1, topVpH);
      eng.cam.updateProjectionMatrix();

      if (eng.bokehPass && eng.bokehPass.uniforms && eng.bokehPass.uniforms.focus) {
        eng.bokehPass.uniforms.focus.value = dist;
      }

      if (splitFactor <= 0.01 && eng.composer) {
        eng.ren.setScissorTest(false);
        eng.ren.setViewport(0, 0, 1080, 1920);
        eng.composer.render();
      } else {
        eng.ren.setScissorTest(true);
        // Top Viewport (Main Engine)
        eng.ren.setViewport(0, botVpH, 1080, topVpH);
        eng.ren.setScissor(0, botVpH, 1080, topVpH);
        eng.ren.render(w.mainScene, eng.cam);

        // Bottom Viewport (Macro Cutaway)
        if (botVpH > 4) {
          eng.ren.setViewport(0, 0, 1080, botVpH);
          eng.ren.setScissor(0, 0, 1080, botVpH);

          var mode = sc.split ? sc.splitMode : (prev.splitMode || 'prechamber_macro');
          w.microPreGroup.visible = (mode === 'prechamber_macro' || mode === 'plasma_jets');
          w.microCompGroup.visible = (mode === 'active_vs_passive');
          w.microKnockGroup.visible = (mode === 'spark_knock');

          w.mSparkArc.scale.setScalar(0.7 + 0.6 * Math.sin(timeSec * 16));
          w.mJets.forEach(function (mj, idx) {
            mj.visible = (mode === 'plasma_jets');
            if (mj.visible) {
              mj.scale.set(1, 0.6 + 0.55 * Math.sin(timeSec * 12 + idx), 1);
            }
          });
          w.kFlame.scale.setScalar(0.5 + 0.5 * ss.localT);
          w.kDet.scale.setScalar(0.7 + 0.45 * Math.sin(timeSec * 18));
          w.actGlow.scale.setScalar(0.8 + 0.4 * Math.sin(timeSec * 10));
          w.pasGlow.scale.setScalar(0.65 + 0.25 * Math.sin(timeSec * 10));

          var mAz = ((sc.microAz || 20) + ss.localT * 18) * Math.PI / 180;
          var mEl = (sc.microEl || 10) * Math.PI / 180;
          var mDist = sc.microDist || 2.3;
          var mt = sc.microTarget || [0, 0, 0];
          eng.microCam.fov = sc.microFov || 30;
          eng.microCam.aspect = 1080 / Math.max(1, botVpH);
          eng.microCam.updateProjectionMatrix();
          eng.microCam.position.set(
            mt[0] + mDist * Math.cos(mEl) * Math.sin(mAz),
            mt[1] + mDist * Math.sin(mEl),
            mt[2] + mDist * Math.cos(mEl) * Math.cos(mAz)
          );
          eng.microCam.lookAt(mt[0], mt[1], mt[2]);
          eng.ren.render(w.microScene, eng.microCam);
        }
        eng.ren.setScissorTest(false);
      }

      // 6. 3D-to-2D Projected Callouts + Vertical De-Overlap
      w.root.updateMatrixWorld(true);
      var rawPts = [
        { label: 'DOHC CAMSHAFTS', pos: new THREE.Vector3(0.44, w.camsGroup.position.y + 0.1, 0.2), show: sc.id === 3 || sc.id === 9 },
        { label: 'PRE-CHAMBER CUP', pos: new THREE.Vector3(0, w.prechamberGroup.position.y, 0.15), show: sc.id === 1 || sc.id === 3 || sc.id === 4 || sc.id === 8 || sc.id === 10 },
        { label: '8 LASER NOZZLES', pos: new THREE.Vector3(0.18, w.prechamberGroup.position.y - 0.12, 0.18), show: sc.id === 4 || sc.id === 5 || sc.id === 6 },
        { label: 'FORGED PISTON', pos: new THREE.Vector3(-0.6, w.pistonGroup.position.y, 0.4), show: sc.id === 1 || sc.id === 2 || sc.id === 5 || sc.id === 7 || sc.id === 9 },
        { label: 'END-GAS KNOCK', pos: new THREE.Vector3(0.72, 0.85, 0.2), show: sc.id === 2 },
        { label: '480 M/S PLASMA JETS', pos: new THREE.Vector3(0.45, 0.75, 0.35), show: sc.id === 6 || sc.id === 7 },
        { label: 'TITANIUM CON-ROD', pos: new THREE.Vector3(0.1, w.pistonGroup.position.y - 0.65, 0.1), show: sc.id === 9 || sc.id === 10 }
      ];

      var callouts = [];
      var maxBy = topVpH - 120;
      rawPts.forEach(function (pt) {
        if (!pt.show) return;
        var v = pt.pos.clone().project(eng.cam);
        var sx = (v.x * 0.5 + 0.5) * 1080;
        var sy = (-v.y * 0.5 + 0.5) * topVpH;
        if (sy > 340 && sy < topVpH - 60) {
          var bx = sx < 540 ? clamp(sx - 230, 44, 340) : clamp(sx + 55, 620, 840);
          var by = clamp(sy - 24, 370, maxBy);
          callouts.push({ label: pt.label, sx: sx, sy: sy, bx: bx, by: by });
        }
      });

      // Pairwise vertical de-overlap
      callouts.sort(function (a, b) { return a.by - b.by; });
      for (var ci = 1; ci < callouts.length; ci++) {
        if (Math.abs(callouts[ci].by - callouts[ci - 1].by) < 52) {
          callouts[ci].by = clamp(callouts[ci - 1].by + 54, 370, maxBy);
        }
      }

      setHudData({
        sceneIdx: ss.idx,
        scene: sc,
        kin: kin,
        beat: beat,
        splitFactor: splitFactor,
        topVpH: topVpH,
        botVpH: botVpH,
        callouts: callouts
      });
    }, [timeSec]);

    var sc = hudData.scene || {};
    var kin = hudData.kin || {};
    var beat = hudData.beat || {};
    var splitFactor = hudData.splitFactor || 0;
    var botVpH = hudData.botVpH || 0;
    var headline = sc.headline || ['', '', ''];
    var accentIdx = sc.accentIdx != null ? sc.accentIdx : 1;

    var meterVal = sc.meterLabel === 'BTE' ? kin.bte :
                   sc.meterLabel === 'FLAME' ? kin.jetVel :
                   sc.meterLabel === 'RPM' ? kin.rpm :
                   sc.meterLabel === 'NOZZLE' ? 0.9 :
                   sc.meterLabel === 'BOOST' ? 3.8 :
                   sc.meterLabel === 'JET' ? 480 :
                   sc.meterLabel === 'BURN' ? kin.burnMs : kin.bte;
    var meterPct = clamp((meterVal / (sc.meterMax || 100)) * 100, 5, 100);

    var topBadgeText = sc.isEnding ? 'F1 TJI • SYSTEM LOCKED • 52% BTE' :
                       sc.split ? 'F1 TJI • DUAL VIEWPORT • MACRO CUTAWAY' :
                       (sc.explode > 0.3 ? 'F1 TJI • EXPLODED DISMANTLE' : 'F1 TJI • 3D TELEMETRY');

    var microBadgeText = sc.splitMode === 'spark_knock' ? 'MACRO CUTAWAY: CONVENTIONAL SPARK & KNOCK' :
                         sc.splitMode === 'prechamber_macro' ? 'MACRO CUTAWAY: 2% INCONEL PRE-CHAMBER' :
                         sc.splitMode === 'plasma_jets' ? 'MACRO CUTAWAY: 480 M/S SUPERSONIC JETS' :
                         'MACRO CUTAWAY: ACTIVE (52%) VS PASSIVE (44%)';

    return e('div', {
      style: {
        width: '1080px', height: '1920px', position: 'relative', overflow: 'hidden',
        background: '#0D0F15', fontFamily: '"Inter", "Segoe UI", sans-serif',
        filter: beat.motionBlurPx > 0.1 ? 'blur(' + beat.motionBlurPx.toFixed(2) + 'px)' : 'none'
      }
    },
      // WebGL Mount
      e('div', { ref: mountRef, style: { position: 'absolute', inset: 0 } }),

      // SVG Leader Lines for 3D Callouts
      e('svg', {
        width: 1080, height: 1920,
        style: { position: 'absolute', inset: 0, pointerEvents: 'none' }
      },
        hudData.callouts.map(function (c, i) {
          var lx = c.bx < c.sx ? c.bx + 190 : c.bx;
          return e('g', { key: i },
            e('line', { x1: c.sx, y1: c.sy, x2: lx, y2: c.by + 18, stroke: '#F5B727', strokeWidth: 2.5 }),
            e('circle', { cx: c.sx, cy: c.sy, r: 5, fill: '#F5B727', stroke: '#080A0E', strokeWidth: 2 })
          );
        })
      ),

      // 3D Callout Pills
      hudData.callouts.map(function (c, i) {
        return e('div', {
          key: i,
          style: {
            position: 'absolute', left: c.bx + 'px', top: c.by + 'px',
            background: '#080A0E', border: '2px solid #F5B727', color: '#F5B727',
            padding: '6px 12px', fontSize: '15px', fontWeight: 800,
            fontFamily: 'monospace', letterSpacing: '0.06em', borderRadius: '4px',
            boxShadow: '0 4px 16px rgba(0,0,0,0.6)'
          }
        }, c.label);
      }),

      // Top-Left System Pill
      e('div', {
        style: {
          position: 'absolute', top: '42px', left: '44px',
          background: 'rgba(11,13,18,0.92)', border: '1.5px solid rgba(255,255,255,0.28)',
          padding: '8px 16px', fontSize: '15px', fontWeight: 700,
          fontFamily: 'monospace', letterSpacing: '0.08em', color: sc.isEnding ? '#38BDF8' : '#E2E8F0',
          borderRadius: '4px'
        }
      }, topBadgeText),

      // Top-Right Scene Counter Pill
      e('div', {
        style: {
          position: 'absolute', top: '42px', right: '44px',
          background: 'rgba(11,13,18,0.92)', border: '1.5px solid rgba(245,183,39,0.55)',
          padding: '8px 16px', fontSize: '15px', fontWeight: 800,
          fontFamily: 'monospace', color: '#F5B727', borderRadius: '4px'
        }
      }, 'SCENE ' + String(hudData.sceneIdx + 1).padStart(2, '0') + ' / 10'),

      // Top-Center Kinetic Headline Box
      e('div', {
        style: {
          position: 'absolute', top: '104px', left: '50%', transform: 'translateX(-50%)',
          width: '960px', display: 'flex', flexDirection: 'column', alignItems: 'center', gap: '10px'
        }
      },
        e('div', {
          style: {
            background: '#0B0D12', border: '2px solid #FFFFFF', padding: '14px 26px',
            fontSize: '44px', fontWeight: 900, letterSpacing: '0.04em', lineHeight: 1.05,
            textTransform: 'uppercase', display: 'flex', gap: '14px', whiteSpace: 'nowrap',
            boxShadow: '0 10px 30px rgba(0,0,0,0.7)'
          }
        },
          headline.map(function (word, wi) {
            return e('span', { key: wi, style: { color: wi === accentIdx ? '#F5B727' : '#FFFFFF' } }, word);
          })
        ),
        e('div', {
          style: {
            background: 'rgba(11,13,18,0.90)', border: '1px solid rgba(255,255,255,0.22)',
            padding: '7px 18px', fontSize: '17px', fontWeight: 700, fontFamily: 'monospace',
            color: '#CBD5E1', letterSpacing: '0.06em'
          }
        }, sc.sub || '')
      ),

      // Right-Side Vertical Force/Efficiency Gauge
      e('div', {
        style: {
          position: 'absolute', right: '44px', top: '420px',
          width: '68px', height: (botVpH > 0 ? 580 : 880) + 'px',
          background: 'rgba(11,13,18,0.88)', border: '1.5px solid rgba(255,255,255,0.25)',
          borderRadius: '6px', padding: '12px 8px',
          display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'space-between'
        }
      },
        e('div', { style: { fontSize: '13px', fontWeight: 800, fontFamily: 'monospace', color: '#F5B727' } }, sc.meterLabel || 'BTE'),
        e('div', {
          style: {
            width: '16px', flex: 1, margin: '12px 0', background: '#1E2430',
            borderRadius: '8px', position: 'relative', overflow: 'hidden'
          }
        },
          e('div', {
            style: {
              position: 'absolute', bottom: 0, left: 0, right: 0, height: meterPct + '%',
              background: 'linear-gradient(to top, #FF6B2B, #F5B727)', borderRadius: '8px'
            }
          })
        ),
        e('div', {
          style: {
            fontSize: '15px', fontWeight: 900, fontFamily: 'monospace',
            fontVariantNumeric: 'tabular-nums', color: '#FFFFFF', textAlign: 'center'
          }
        }, meterVal + (sc.meterUnit ? ' ' + sc.meterUnit : ''))
      ),

      // Split-Screen Glowing Divider & Macro Badge
      splitFactor > 0.05 && e('div', {
        style: {
          position: 'absolute', left: 0, right: 0, bottom: botVpH + 'px',
          height: '4px', background: '#F5B727', boxShadow: '0 0 18px #F5B727'
        }
      },
        e('div', {
          style: {
            position: 'absolute', left: '44px', top: '14px',
            background: '#080A0E', border: '1.5px solid #38BDF8', color: '#38BDF8',
            padding: '6px 14px', fontSize: '15px', fontWeight: 800, fontFamily: 'monospace',
            letterSpacing: '0.06em', borderRadius: '4px'
          }
        }, microBadgeText)
      ),

      // Bottom Dual Telemetry Boxes (only when not obscured by split-screen, or tucked neatly at bottom)
      e('div', {
        style: {
          position: 'absolute', bottom: '42px', left: '44px', right: '44px',
          display: 'flex', justifyContent: 'space-between', gap: '24px'
        }
      },
        e('div', {
          style: {
            flex: 1, background: 'rgba(11,13,18,0.92)', border: '1px solid rgba(255,255,255,0.28)',
            padding: '16px 20px', borderRadius: '6px', display: 'flex', justifyContent: 'space-between', alignItems: 'center'
          }
        },
          e('div', null,
            e('div', { style: { fontSize: '13px', fontFamily: 'monospace', color: '#94A3B8', fontWeight: 700 } }, 'AIR-FUEL LAMBDA'),
            e('div', { style: { fontSize: '30px', fontFamily: 'monospace', color: '#38BDF8', fontWeight: 900, fontVariantNumeric: 'tabular-nums' } },
              'λ ' + kin.lambdaVal.toFixed(2)
            )
          ),
          e('div', { style: { textAlign: 'right' } },
            e('div', { style: { fontSize: '13px', fontFamily: 'monospace', color: '#94A3B8', fontWeight: 700 } }, 'BURN DURATION'),
            e('div', { style: { fontSize: '26px', fontFamily: 'monospace', color: '#FFFFFF', fontWeight: 800, fontVariantNumeric: 'tabular-nums' } },
              kin.burnMs.toFixed(1) + ' MS'
            )
          )
        ),
        e('div', {
          style: {
            flex: 1, background: 'rgba(11,13,18,0.92)', border: '1px solid rgba(245,183,39,0.45)',
            padding: '16px 20px', borderRadius: '6px', display: 'flex', justifyContent: 'space-between', alignItems: 'center'
          }
        },
          e('div', null,
            e('div', { style: { fontSize: '13px', fontFamily: 'monospace', color: '#94A3B8', fontWeight: 700 } }, 'THERMAL EFFICIENCY'),
            e('div', { style: { fontSize: '30px', fontFamily: 'monospace', color: '#F5B727', fontWeight: 900, fontVariantNumeric: 'tabular-nums' } },
              kin.bte.toFixed(1) + '% BTE'
            )
          ),
          e('div', { style: { textAlign: 'right' } },
            e('div', { style: { fontSize: '13px', fontFamily: 'monospace', color: '#94A3B8', fontWeight: 700 } }, 'ENGINE SPEED'),
            e('div', { style: { fontSize: '26px', fontFamily: 'monospace', color: '#FFFFFF', fontWeight: 800, fontVariantNumeric: 'tabular-nums' } },
              kin.rpm + ' RPM'
            )
          )
        )
      )
    );
  };
})();
