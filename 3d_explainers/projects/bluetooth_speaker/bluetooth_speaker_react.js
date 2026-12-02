/**
 * bluetooth_speaker_react.js — Three.js r158 3D Explainer & Minimal Bespoke HUD
 * Visual Style: dot_matrix_3d (MeshToonMaterial + #07090D BackSide Outlines + Dot-Matrix Halftone ShaderPass)
 * 10 Individually Crafted 3D Scenes + 5 Dedicated Split-Screen Macro Cutaway Scenes (128 BPM / 30.000s)
 */
'use strict';

(function () {
  var e = React.createElement;
  var W = 1080;
  var H = 1920;
  var SPLIT_BOT_H = Math.floor(H * 0.42); // 806px bottom-up GL height for macro viewport
  var SPLIT_TOP_H = H - SPLIT_BOT_H;      // 1114px upper GL height for main viewport

  function clamp(v, lo, hi) { return v < lo ? lo : (v > hi ? hi : v); }
  function lerp(a, b, t) { return a + (b - a) * t; }
  function smoothstep(e0, e1, x) {
    var t = clamp((x - e0) / (e1 - e0), 0, 1);
    return t * t * (3 - 2 * t);
  }
  function damp(t) { return 1 - Math.pow(1 - clamp(t, 0, 1), 3); }

  // ============================================================================
  // 1. SCORE & BEAT-SYNC ENGINE (Single Source of Truth: bluetooth_speaker_score.js)
  // ============================================================================
  function getScoreConfig() {
    return window.BT_SPEAKER_SCORE || window.SCORE_CONFIG;
  }

  function getSceneState(t) {
    var cfg = getScoreConfig();
    var scenes = cfg.SCENES;
    for (var i = 0; i < scenes.length; i++) {
      var s = scenes[i];
      if (t >= s.start && (t < s.end || i === scenes.length - 1)) {
        var dur = Math.max(0.001, s.end - s.start);
        return { idx: i, scene: s, localT: clamp((t - s.start) / dur, 0, 1), elapsed: t - s.start };
      }
    }
    return { idx: 0, scene: scenes[0], localT: 0, elapsed: 0 };
  }

  function getBeatSync(t) {
    var cfg = getScoreConfig();
    var beatPos = t / cfg.BEAT_SEC;
    var beatFrac = beatPos - Math.floor(beatPos);
    var beatPulse = Math.exp(-beatFrac * 5.2);

    var blurPx = 0;
    var score = cfg.SCORE;
    for (var i = 0; i < score.length; i++) {
      var ev = score[i];
      if (ev.motionBlur) {
        var dt = Math.abs(t - ev.t);
        if (dt < 0.085) {
          blurPx = Math.max(blurPx, (1 - dt / 0.085) * 3.8);
        }
      }
    }
    return { beatPulse: beatPulse, motionBlurPx: blurPx };
  }

  // ============================================================================
  // 2. CEL-SHADING MATERIALS, #07090D OUTLINES & STUDIO GRID TEXTURES
  // ============================================================================
  var TOON_GRADIENT = null;
  function getToonGradient() {
    if (TOON_GRADIENT) return TOON_GRADIENT;
    var data = new Uint8Array([68, 168, 255]);
    var tex = new THREE.DataTexture(data, 3, 1, THREE.RedFormat);
    tex.minFilter = THREE.NearestFilter;
    tex.magFilter = THREE.NearestFilter;
    tex.generateMipmaps = false;
    tex.needsUpdate = true;
    TOON_GRADIENT = tex;
    return tex;
  }

  var OUTLINE_MAT = new THREE.MeshBasicMaterial({
    color: 0x07090D,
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
      depthWrite: opts.depthWrite !== undefined ? opts.depthWrite : !opts.transparent,
      map: opts.map || null
    });
  }

  function addOutline(mesh, scaleOffset) {
    scaleOffset = scaleOffset || 1.026;
    var outline = new THREE.Mesh(mesh.geometry, OUTLINE_MAT);
    outline.scale.setScalar(scaleOffset);
    outline.userData.isOutline = true;
    mesh.add(outline);
    return outline;
  }

  function makeCelMesh(geo, mat, outlineScale) {
    var m = new THREE.Mesh(geo, mat);
    if (outlineScale !== false) {
      addOutline(m, outlineScale || 1.026);
    }
    return m;
  }

  function makeStudioGridTexture() {
    var c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#14171F';
    ctx.fillRect(0, 0, 512, 512);
    ctx.fillStyle = '#1B202B';
    ctx.fillRect(4, 4, 248, 248);
    ctx.fillRect(260, 260, 248, 248);

    ctx.strokeStyle = 'rgba(72, 86, 112, 0.42)';
    ctx.lineWidth = 1;
    for (var i = 0; i <= 512; i += 64) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 512); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(512, i); ctx.stroke();
    }
    ctx.strokeStyle = '#2B3242';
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

  function makeWovenGrilleTexture() {
    var c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#232834';
    ctx.fillRect(0, 0, 256, 256);
    for (var y = 0; y < 256; y += 8) {
      for (var x = 0; x < 256; x += 8) {
        var odd = ((x + y) / 8) % 2 === 0;
        ctx.fillStyle = odd ? '#303748' : '#181C24';
        ctx.fillRect(x + 1, y + 1, 6, 6);
      }
    }
    var tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(6, 3);
    return tex;
  }

  // ============================================================================
  // 3. PROCEDURAL GEOMETRY & STUDIO STAGE HELPERS
  // ============================================================================
  function createStudioStage(bgColor) {
    var scene = new THREE.Scene();
    scene.background = new THREE.Color(bgColor || 0x10131A);
    scene.fog = new THREE.Fog(bgColor || 0x10131A, 14, 34);

    var hemi = new THREE.HemisphereLight(0xB8D0F0, 0x1A1E28, 0.95);
    scene.add(hemi);

    var key = new THREE.DirectionalLight(0xFFF3DC, 1.55);
    key.position.set(5.5, 8.0, 6.0);
    scene.add(key);

    var fill = new THREE.DirectionalLight(0x52B6FF, 0.65);
    fill.position.set(-6.0, 4.0, -3.5);
    scene.add(fill);

    var rim = new THREE.DirectionalLight(0xF5B727, 0.55);
    rim.position.set(0.0, 4.5, -7.0);
    scene.add(rim);

    var floorMat = new THREE.MeshBasicMaterial({ map: makeStudioGridTexture() });
    var floor = new THREE.Mesh(new THREE.PlaneGeometry(42, 42), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -1.35;
    scene.add(floor);

    return scene;
  }

  function createSpurGearGeometry(teeth, outerR, innerR, thickness) {
    var shape = new THREE.Shape();
    var step = (Math.PI * 2) / teeth;
    for (var i = 0; i < teeth; i++) {
      var a0 = i * step;
      var a1 = a0 + step * 0.20;
      var a2 = a0 + step * 0.30;
      var a3 = a0 + step * 0.55;
      var a4 = a0 + step * 0.65;
      if (i === 0) shape.moveTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
      else shape.lineTo(Math.cos(a0) * innerR, Math.sin(a0) * innerR);
      shape.lineTo(Math.cos(a1) * innerR, Math.sin(a1) * innerR);
      shape.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
      shape.lineTo(Math.cos(a3) * outerR, Math.sin(a3) * outerR);
      shape.lineTo(Math.cos(a4) * innerR, Math.sin(a4) * innerR);
    }
    shape.closePath();
    var hole = new THREE.Path();
    hole.absarc(0, 0, innerR * 0.35, 0, Math.PI * 2, true);
    shape.holes.push(hole);
    var geo = new THREE.ExtrudeGeometry(shape, {
      depth: thickness,
      bevelEnabled: true,
      bevelThickness: 0.012,
      bevelSize: 0.012,
      bevelSegments: 2
    });
    geo.translate(0, 0, -thickness / 2);
    return geo;
  }

  function makePedestal(radius, yPos) {
    var g = new THREE.Group();
    var baseMat = makeCelMat(0x1E2430);
    var trimMat = makeCelMat(0xF5B727, { emissive: 0xF5B727, emissiveIntensity: 0.18 });
    var base = makeCelMesh(new THREE.CylinderGeometry(radius, radius * 1.08, 0.16, 48), baseMat, 1.018);
    base.position.y = yPos;
    g.add(base);
    var ring = makeCelMesh(new THREE.TorusGeometry(radius * 0.96, 0.018, 12, 48), trimMat, false);
    ring.rotation.x = Math.PI / 2;
    ring.position.y = yPos + 0.085;
    g.add(ring);
    return g;
  }

  function makeAnchor() {
    return new THREE.Object3D();
  }

  // Reusable detailed speaker sub-assemblies
  function buildHeroSpeakerAssembly(opts) {
    opts = opts || {};
    var root = new THREE.Group();
    var wovenTex = makeWovenGrilleTexture();
    var grilleMat = makeCelMat(0x2A303E, { map: wovenTex, transparent: !!opts.translucent, opacity: opts.translucent ? 0.34 : 1.0 });
    var shellMat = makeCelMat(0x1B2029, { transparent: !!opts.translucent, opacity: opts.translucent ? 0.30 : 1.0 });
    var rubberMat = makeCelMat(0x14171D);
    var accentMat = makeCelMat(0x00E5FF, { emissive: 0x00E5FF, emissiveIntensity: 0.65 });
    var amberMat = makeCelMat(0xF5B727, { emissive: 0xF5B727, emissiveIntensity: 0.45 });
    var metalMat = makeCelMat(0x8FA0B8);

    // Main horizontal pill/cylinder body wrapped in parent Group
    var bodyWrap = new THREE.Group();
    var mainCyl = makeCelMesh(new THREE.CylinderGeometry(0.66, 0.66, 2.05, 40, 1, false), grilleMat, 1.02);
    mainCyl.rotation.z = Math.PI / 2;
    bodyWrap.add(mainCyl);

    // Rear ABS spine
    var spine = makeCelMesh(new THREE.BoxGeometry(1.96, 0.36, 0.24), shellMat, 1.02);
    spine.position.set(0, 0, -0.58);
    bodyWrap.add(spine);

    // Silicone bumper end rings
    [-1.04, 1.04].forEach(function (xPos) {
      var ring = makeCelMesh(new THREE.TorusGeometry(0.66, 0.075, 16, 36), rubberMat, 1.022);
      ring.rotation.y = Math.PI / 2;
      ring.position.x = xPos;
      bodyWrap.add(ring);

      var cap = makeCelMesh(new THREE.CylinderGeometry(0.60, 0.60, 0.08, 36), shellMat, 1.02);
      cap.rotation.z = Math.PI / 2;
      cap.position.x = xPos + (xPos > 0 ? 0.05 : -0.05);
      bodyWrap.add(cap);

      var passiveTrim = makeCelMesh(new THREE.TorusGeometry(0.44, 0.024, 12, 32), amberMat, false);
      passiveTrim.rotation.y = Math.PI / 2;
      passiveTrim.position.x = xPos + (xPos > 0 ? 0.095 : -0.095);
      bodyWrap.add(passiveTrim);
    });

    // Top tactile control bar
    var ctrlBar = makeCelMesh(new THREE.BoxGeometry(0.96, 0.06, 0.24), rubberMat, 1.02);
    ctrlBar.position.set(0, 0.66, 0.08);
    bodyWrap.add(ctrlBar);

    var ledStrip = makeCelMesh(new THREE.BoxGeometry(0.32, 0.03, 0.05), accentMat, false);
    ledStrip.position.set(0, 0.695, 0.08);
    bodyWrap.add(ledStrip);

    [-0.30, -0.15, 0.15, 0.30].forEach(function (bx) {
      var btn = makeCelMesh(new THREE.CylinderGeometry(0.036, 0.036, 0.03, 16), metalMat, 1.03);
      btn.position.set(bx, 0.695, 0.08);
      bodyWrap.add(btn);
    });

    // Bottom rubber feet
    [-0.65, 0.65].forEach(function (fx) {
      var foot = makeCelMesh(new THREE.BoxGeometry(0.32, 0.07, 0.56), rubberMat, 1.02);
      foot.position.set(fx, -0.66, 0);
      bodyWrap.add(foot);
    });

    root.add(bodyWrap);
    return { root: root, ledStrip: ledStrip, bodyWrap: bodyWrap };
  }

  // ============================================================================
  // 4. DEDICATED SCENE BUILDERS (10 Main Scenes + 5 Split-Screen Macro Scenes)
  // ============================================================================
  function buildAllScenes() {
    // --------------------------------------------------------------------------
    // SCENE 1: Hero Portable Bluetooth Speaker on Studio Turntable
    // --------------------------------------------------------------------------
    var s1 = createStudioStage(0x0E1118);
    s1.add(makePedestal(1.55, -0.92));
    var s1Turn = new THREE.Group();
    var s1Speaker = buildHeroSpeakerAssembly({ translucent: false });
    s1Speaker.root.position.y = -0.14;
    s1Turn.add(s1Speaker.root);
    // Front acoustic badge
    var badgeMat = makeCelMat(0xF5B727, { emissive: 0xF5B727, emissiveIntensity: 0.3 });
    var s1Badge = makeCelMesh(new THREE.BoxGeometry(0.24, 0.10, 0.04), badgeMat, 1.03);
    s1Badge.position.set(0, -0.14, 0.67);
    s1Turn.add(s1Badge);
    s1.add(s1Turn);

    var s1AnchorGrille = makeAnchor(); s1AnchorGrille.position.set(-0.45, -0.05, 0.68); s1Turn.add(s1AnchorGrille);
    var s1AnchorCtrl = makeAnchor(); s1AnchorCtrl.position.set(0, 0.56, 0.08); s1Turn.add(s1AnchorCtrl);
    var s1AnchorBumper = makeAnchor(); s1AnchorBumper.position.set(1.06, -0.14, 0.25); s1Turn.add(s1AnchorBumper);

    // --------------------------------------------------------------------------
    // SCENE 2: Exploded Chassis Dismantle Stage (5 Modules + Guide Rails)
    // --------------------------------------------------------------------------
    var s2 = createStudioStage(0x0E1118);
    s2.add(makePedestal(2.35, -1.15));
    var s2Group = new THREE.Group();
    s2.add(s2Group);

    var railMat = makeCelMat(0x7B8A9E);
    [[-1.1, 0.55], [1.1, 0.55], [-1.1, -0.55], [1.1, -0.55]].forEach(function (rp) {
      var rail = makeCelMesh(new THREE.CylinderGeometry(0.022, 0.022, 4.4, 12), railMat, false);
      rail.rotation.x = Math.PI / 2;
      rail.position.set(rp[0], rp[1], 0);
      s2Group.add(rail);
    });

    // Translucent front & rear shells
    var s2FrontShell = makeCelMesh(new THREE.CylinderGeometry(0.68, 0.68, 2.1, 36, 1, true, -Math.PI / 2, Math.PI),
      makeCelMat(0x2D3546, { transparent: true, opacity: 0.32, doubleSide: true }), 1.015);
    s2FrontShell.rotation.z = Math.PI / 2;
    s2Group.add(s2FrontShell);

    var s2RearShell = makeCelMesh(new THREE.CylinderGeometry(0.68, 0.68, 2.1, 36, 1, true, Math.PI / 2, Math.PI),
      makeCelMat(0x1E2430, { transparent: true, opacity: 0.35, doubleSide: true }), 1.015);
    s2RearShell.rotation.z = Math.PI / 2;
    s2Group.add(s2RearShell);

    // 5 Color-coded internal modules (cleanly separated along X/Y/Z with zero overlap)
    var s2ModRF = new THREE.Group();
    var rfBoard = makeCelMesh(new THREE.BoxGeometry(0.76, 0.07, 0.52), makeCelMat(0x0F5146), 1.02);
    var rfChip = makeCelMesh(new THREE.BoxGeometry(0.22, 0.06, 0.22), makeCelMat(0x00E5FF, { emissive: 0x00E5FF, emissiveIntensity: 0.4 }), 1.03);
    rfChip.position.y = 0.05;
    s2ModRF.add(rfBoard, rfChip);
    s2ModRF.position.set(-0.92, 0.58, 0.05);
    s2Group.add(s2ModRF);

    var s2ModBatt = new THREE.Group();
    [-0.14, 0.14].forEach(function (bz) {
      var cell = makeCelMesh(new THREE.CylinderGeometry(0.11, 0.11, 0.95, 24), makeCelMat(0xFF7B29), 1.02);
      cell.rotation.z = Math.PI / 2;
      cell.position.z = bz;
      s2ModBatt.add(cell);
    });
    s2ModBatt.position.set(-0.78, -0.44, -0.05);
    s2Group.add(s2ModBatt);

    var s2ModAmp = new THREE.Group();
    var ampBoard = makeCelMesh(new THREE.BoxGeometry(0.74, 0.07, 0.56), makeCelMat(0x283552), 1.02);
    var ampInd1 = makeCelMesh(new THREE.TorusGeometry(0.08, 0.035, 12, 20), makeCelMat(0xC084FC), 1.03);
    ampInd1.rotation.x = Math.PI / 2;
    ampInd1.position.set(-0.14, 0.06, 0);
    var ampInd2 = ampInd1.clone();
    ampInd2.position.set(0.14, 0.06, 0);
    s2ModAmp.add(ampBoard, ampInd1, ampInd2);
    s2ModAmp.position.set(0.82, 0.52, -0.10);
    s2Group.add(s2ModAmp);

    var s2ModDriver = new THREE.Group();
    var drvBasket = makeCelMesh(new THREE.CylinderGeometry(0.42, 0.22, 0.34, 32), makeCelMat(0xD97724), 1.02);
    drvBasket.rotation.x = Math.PI / 2;
    var drvMag = makeCelMesh(new THREE.CylinderGeometry(0.22, 0.22, 0.14, 28), makeCelMat(0x94A3B8), 1.02);
    drvMag.rotation.x = Math.PI / 2;
    drvMag.position.z = -0.20;
    s2ModDriver.add(drvBasket, drvMag);
    s2ModDriver.position.set(0.32, -0.04, 0.65);
    s2Group.add(s2ModDriver);

    var s2ModRadiator = new THREE.Group();
    var radPlate = makeCelMesh(new THREE.BoxGeometry(0.88, 0.44, 0.09), makeCelMat(0x2DD4BF), 1.02);
    var radSurround = makeCelMesh(new THREE.BoxGeometry(1.02, 0.58, 0.05), makeCelMat(0x181C24), 1.02);
    radSurround.position.z = 0.02;
    s2ModRadiator.add(radSurround, radPlate);
    s2ModRadiator.position.set(0.15, 0.04, -0.78);
    s2Group.add(s2ModRadiator);

    // 3-Shaft Meshing Gear Actuator on the Test Rig Base (Z1=16 (+), Z2=12 (-), Z3=20 (+))
    var s2GearRig = new THREE.Group();
    s2GearRig.position.set(0, -0.92, 0.95);
    var g1 = makeCelMesh(createSpurGearGeometry(16, 0.22, 0.16, 0.07), makeCelMat(0xF5B727), 1.02);
    var g2 = makeCelMesh(createSpurGearGeometry(12, 0.165, 0.12, 0.07), makeCelMat(0x00E5FF), 1.02);
    var g3 = makeCelMesh(createSpurGearGeometry(20, 0.275, 0.20, 0.07), makeCelMat(0x94A3B8), 1.02);
    g1.position.set(-0.34, 0, 0);
    g2.position.set(0.0, 0, 0);
    g3.position.set(0.39, 0, 0);
    s2GearRig.add(g1, g2, g3);
    s2Group.add(s2GearRig);

    // --------------------------------------------------------------------------
    // SCENE 3: 2.4 GHz RF Antenna & Bluetooth SoC Board + Macro Die
    // --------------------------------------------------------------------------
    var s3 = createStudioStage(0x0D1218);
    var s3BoardGroup = new THREE.Group();
    s3.add(s3BoardGroup);

    var pcbMat = makeCelMat(0x0D3B32);
    var goldMat = makeCelMat(0xF5B727, { emissive: 0xF5B727, emissiveIntensity: 0.22 });
    var rfPcb = makeCelMesh(new THREE.BoxGeometry(2.35, 0.09, 1.45), pcbMat, 1.018);
    s3BoardGroup.add(rfPcb);

    // Gold standoffs
    [[-1.05, -0.62], [1.05, -0.62], [-1.05, 0.62], [1.05, 0.62]].forEach(function (sp) {
      var post = makeCelMesh(new THREE.CylinderGeometry(0.045, 0.045, 0.36, 16), goldMat, 1.02);
      post.position.set(sp[0], -0.22, sp[1]);
      s3BoardGroup.add(post);
    });

    // Meandered Inverted-F Antenna (31.2mm quarter-wave trace)
    var ifaPts = [
      [-0.95, 0.055, 0.35], [-0.95, 0.055, -0.38], [-0.78, 0.055, -0.38],
      [-0.78, 0.055, 0.15], [-0.60, 0.055, 0.15], [-0.60, 0.055, -0.38],
      [-0.42, 0.055, -0.38], [-0.42, 0.055, 0.15]
    ];
    for (var ip = 0; ip < ifaPts.length - 1; ip++) {
      var a = ifaPts[ip], b = ifaPts[ip + 1];
      var dx = b[0] - a[0], dz = b[2] - a[2];
      var len = Math.sqrt(dx * dx + dz * dz) + 0.04;
      var seg = makeCelMesh(new THREE.BoxGeometry(Math.abs(dx) > 0.01 ? len : 0.05, 0.025, Math.abs(dz) > 0.01 ? len : 0.05), goldMat, 1.02);
      seg.position.set((a[0] + b[0]) / 2, 0.058, (a[2] + b[2]) / 2);
      s3BoardGroup.add(seg);
    }

    // BT 5.3 SoC QFN + Lifted EMI Shielding Can + 26 MHz Crystal
    var socBody = makeCelMesh(new THREE.BoxGeometry(0.46, 0.08, 0.46), makeCelMat(0x161922), 1.025);
    socBody.position.set(0.28, 0.085, 0.02);
    s3BoardGroup.add(socBody);

    var emiCan = makeCelMesh(new THREE.BoxGeometry(0.68, 0.12, 0.68), makeCelMat(0x8B9BB4, { transparent: true, opacity: 0.72 }), 1.02);
    emiCan.position.set(0.28, 0.42, 0.02);
    s3BoardGroup.add(emiCan);

    var xtal = makeCelMesh(new THREE.BoxGeometry(0.24, 0.07, 0.16), makeCelMat(0xCBD5E1), 1.03);
    xtal.position.set(0.82, 0.08, -0.32);
    s3BoardGroup.add(xtal);

    // 79-Channel Frequency Hopping RF Packet Rings
    var s3PacketRings = [];
    var cyanGlowMat = makeCelMat(0x00E5FF, { emissive: 0x00E5FF, emissiveIntensity: 0.85, transparent: true, opacity: 0.85 });
    for (var ri = 0; ri < 4; ri++) {
      var pRing = makeCelMesh(new THREE.TorusGeometry(0.22 + ri * 0.14, 0.018, 12, 36), cyanGlowMat, false);
      pRing.rotation.x = Math.PI / 2;
      pRing.position.set(-0.68, 0.25 + ri * 0.18, -0.08);
      s3BoardGroup.add(pRing);
      s3PacketRings.push(pRing);
    }

    // Macro Scene 3: RF Silicon Die & Gold Bond-Wires
    var s3Micro = createStudioStage(0x0B0F16);
    var dieSubstrate = makeCelMesh(new THREE.BoxGeometry(1.5, 0.12, 1.5), makeCelMat(0x143D34), 1.02);
    dieSubstrate.position.y = -0.18;
    s3Micro.add(dieSubstrate);
    var siliconDie = makeCelMesh(new THREE.BoxGeometry(0.62, 0.08, 0.62), makeCelMat(0x1E293B, { emissive: 0x00E5FF, emissiveIntensity: 0.25 }), 1.025);
    siliconDie.position.y = -0.08;
    s3Micro.add(siliconDie);
    for (var bw = 0; bw < 8; bw++) {
      var bAng = (bw / 8) * Math.PI * 2;
      var wireCurve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(Math.cos(bAng) * 0.22, -0.04, Math.sin(bAng) * 0.22),
        new THREE.Vector3(Math.cos(bAng) * 0.36, 0.16, Math.sin(bAng) * 0.36),
        new THREE.Vector3(Math.cos(bAng) * 0.54, -0.11, Math.sin(bAng) * 0.54)
      );
      var wireMesh = makeCelMesh(new THREE.TubeGeometry(wireCurve, 14, 0.014, 8, false), goldMat, false);
      s3Micro.add(wireMesh);
    }
    var s3BitBlocks = [];
    for (var bi = 0; bi < 6; bi++) {
      var bit = makeCelMesh(new THREE.BoxGeometry(0.08, 0.06, 0.08), cyanGlowMat, false);
      bit.position.set(0.32 + bi * 0.14, -0.06, 0);
      s3Micro.add(bit);
      s3BitBlocks.push(bit);
    }

    // --------------------------------------------------------------------------
    // SCENE 4: 2S Li-Ion Battery Pack & BMS Stage
    // --------------------------------------------------------------------------
    var s4 = createStudioStage(0x0E1118);
    s4.add(makePedestal(1.85, -0.95));
    var s4Group = new THREE.Group();
    s4.add(s4Group);

    var cellMat = makeCelMat(0xFF7B29);
    var nickelMat = makeCelMat(0xCBD5E1);
    var s4Cells = new THREE.Group();
    [-0.28, 0.28].forEach(function (cz) {
      var cell = makeCelMesh(new THREE.CylinderGeometry(0.22, 0.22, 1.56, 32), cellMat, 1.02);
      cell.rotation.z = Math.PI / 2;
      cell.position.z = cz;
      s4Cells.add(cell);
      var cap = makeCelMesh(new THREE.CylinderGeometry(0.10, 0.10, 0.06, 20), nickelMat, 1.02);
      cap.rotation.z = Math.PI / 2;
      cap.position.set(0.80, 0, cz);
      s4Cells.add(cap);
    });
    var busbar = makeCelMesh(new THREE.BoxGeometry(0.05, 0.16, 0.68), nickelMat, 1.02);
    busbar.position.set(-0.82, 0, 0);
    s4Cells.add(busbar);
    s4Cells.position.y = -0.20;
    s4Group.add(s4Cells);

    // Exploded BMS & 18V Boost Converter PCB above cells
    var s4BmsGroup = new THREE.Group();
    var bmsBoard = makeCelMesh(new THREE.BoxGeometry(1.45, 0.07, 0.62), makeCelMat(0x143D34), 1.02);
    var boostInd = makeCelMesh(new THREE.BoxGeometry(0.28, 0.20, 0.28), makeCelMat(0x334155), 1.025);
    boostInd.position.set(0.32, 0.13, 0);
    var dw01 = makeCelMesh(new THREE.BoxGeometry(0.18, 0.06, 0.14), makeCelMat(0x11151E), 1.03);
    dw01.position.set(-0.36, 0.06, 0);
    var cap1 = makeCelMesh(new THREE.CylinderGeometry(0.09, 0.09, 0.24, 20), makeCelMat(0xF5B727), 1.02);
    cap1.position.set(0.02, 0.15, 0.14);
    s4BmsGroup.add(bmsBoard, boostInd, dw01, cap1);
    s4BmsGroup.position.set(0, 0.42, 0);
    s4Group.add(s4BmsGroup);

    // Glowing 7.4V -> 18.0V energy pulse nodes
    var s4Pulses = [];
    for (var pi = 0; pi < 5; pi++) {
      var pNode = makeCelMesh(new THREE.SphereGeometry(0.055, 14, 14), makeCelMat(0xF5B727, { emissive: 0xF5B727, emissiveIntensity: 0.9 }), false);
      s4Group.add(pNode);
      s4Pulses.push(pNode);
    }

    // --------------------------------------------------------------------------
    // SCENE 5: DSP & Class-D PWM Amplifier Stage + Macro LC Filter
    // --------------------------------------------------------------------------
    var s5 = createStudioStage(0x0E1118);
    var s5Group = new THREE.Group();
    s5.add(s5Group);

    var ampPcb = makeCelMesh(new THREE.BoxGeometry(2.25, 0.09, 1.35), makeCelMat(0x1E293B), 1.018);
    s5Group.add(ampPcb);
    var heatsink = makeCelMesh(new THREE.BoxGeometry(0.95, 0.22, 0.48), makeCelMat(0x475569), 1.02);
    heatsink.position.set(-0.42, 0.15, -0.25);
    s5Group.add(heatsink);

    // 4x H-Bridge MOSFETs
    var mosfets = [];
    for (var mi = 0; mi < 4; mi++) {
      var mf = makeCelMesh(new THREE.BoxGeometry(0.18, 0.08, 0.18), makeCelMat(0x0F172A, { emissive: 0x38BDF8, emissiveIntensity: 0.35 }), 1.03);
      mf.position.set(-0.68 + mi * 0.24, 0.08, 0.22);
      s5Group.add(mf);
      mosfets.push(mf);
    }
    // Twin 10uH Toroidal Inductors + 0.68uF Film Caps
    [0.42, 0.78].forEach(function (ix) {
      var toroid = makeCelMesh(new THREE.TorusGeometry(0.13, 0.055, 14, 24), makeCelMat(0xD97724), 1.025);
      toroid.rotation.x = Math.PI / 2;
      toroid.position.set(ix, 0.13, 0.18);
      s5Group.add(toroid);

      var filmCap = makeCelMesh(new THREE.BoxGeometry(0.16, 0.18, 0.10), makeCelMat(0xF5B727), 1.025);
      filmCap.position.set(ix, 0.13, -0.22);
      s5Group.add(filmCap);
    });
    // 400 kHz PWM pulse bars
    var s5PwmBars = [];
    for (var wi = 0; wi < 8; wi++) {
      var bar = makeCelMesh(new THREE.BoxGeometry(0.06, 0.32, 0.06), makeCelMat(0x38BDF8, { emissive: 0x38BDF8, emissiveIntensity: 0.8 }), false);
      bar.position.set(-0.8 + wi * 0.22, 0.32, 0.48);
      s5Group.add(bar);
      s5PwmBars.push(bar);
    }

    // Macro Scene 5: PWM Square-Wave -> LC Filter -> Smooth Analog Sine
    var s5Micro = createStudioStage(0x0B0F16);
    var lcInductor = makeCelMesh(new THREE.TorusGeometry(0.16, 0.06, 16, 28), makeCelMat(0xD97724), 1.025);
    lcInductor.position.set(0.0, 0.05, 0);
    s5Micro.add(lcInductor);
    var lcCap = makeCelMesh(new THREE.BoxGeometry(0.18, 0.26, 0.12), makeCelMat(0xF5B727), 1.025);
    lcCap.position.set(0.28, -0.10, 0);
    s5Micro.add(lcCap);
    var s5MicroSquares = [];
    for (var sq = 0; sq < 5; sq++) {
      var sqMesh = makeCelMesh(new THREE.BoxGeometry(0.08, 0.22, 0.06), makeCelMat(0x38BDF8, { emissive: 0x38BDF8, emissiveIntensity: 0.85 }), false);
      sqMesh.position.set(-0.85 + sq * 0.16, 0.05, 0);
      s5Micro.add(sqMesh);
      s5MicroSquares.push(sqMesh);
    }
    var s5MicroSine = [];
    for (var sn = 0; sn < 10; sn++) {
      var snMesh = makeCelMesh(new THREE.SphereGeometry(0.042, 12, 12), makeCelMat(0xF5B727, { emissive: 0xF5B727, emissiveIntensity: 0.85 }), false);
      snMesh.position.set(0.45 + sn * 0.09, 0.05, 0);
      s5Micro.add(snMesh);
      s5MicroSine.push(snMesh);
    }

    // --------------------------------------------------------------------------
    // SCENE 6: Neodymium Magnet & Voice Coil Motor + Macro Air-Gap
    // --------------------------------------------------------------------------
    var s6 = createStudioStage(0x0E1118);
    var s6Group = new THREE.Group();
    s6.add(s6Group);

    // Cutaway (240° arc) N52 ring magnet, steel back-plate, pole-piece, basket
    var arc = Math.PI * 1.38;
    var backPlate = makeCelMesh(new THREE.CylinderGeometry(0.62, 0.62, 0.14, 36, 1, false, 0, arc), makeCelMat(0x64748B), 1.02);
    backPlate.position.y = -0.45;
    s6Group.add(backPlate);

    var polePiece = makeCelMesh(new THREE.CylinderGeometry(0.24, 0.24, 0.62, 28), makeCelMat(0x94A3B8), 1.02);
    polePiece.position.y = -0.14;
    s6Group.add(polePiece);

    var n52Ring = makeCelMesh(new THREE.CylinderGeometry(0.58, 0.58, 0.28, 36, 1, false, 0, arc), makeCelMat(0x38BDF8, { emissive: 0x0284C7, emissiveIntensity: 0.25 }), 1.02);
    n52Ring.position.y = -0.24;
    s6Group.add(n52Ring);

    var topPlate = makeCelMesh(new THREE.CylinderGeometry(0.60, 0.60, 0.10, 36, 1, false, 0, arc), makeCelMat(0x64748B), 1.02);
    topPlate.position.y = -0.05;
    s6Group.add(topPlate);

    var s6VoiceCoil = new THREE.Group();
    var kaptonFormer = makeCelMesh(new THREE.CylinderGeometry(0.29, 0.29, 0.56, 32, 1, true), makeCelMat(0xF59E0B, { doubleSide: true }), 1.02);
    var copperWinding = makeCelMesh(new THREE.CylinderGeometry(0.31, 0.31, 0.28, 32), makeCelMat(0xD97724, { emissive: 0xF59E0B, emissiveIntensity: 0.35 }), 1.02);
    copperWinding.position.y = -0.12;
    s6VoiceCoil.add(kaptonFormer, copperWinding);
    s6VoiceCoil.position.y = 0.22;
    s6Group.add(s6VoiceCoil);

    // 3D Magnetic Flux Loop Tubes
    var fluxMat = makeCelMat(0x00E5FF, { emissive: 0x00E5FF, emissiveIntensity: 0.75 });
    [0.6, 2.2, 3.8].forEach(function (ang) {
      var curve = new THREE.QuadraticBezierCurve3(
        new THREE.Vector3(Math.cos(ang) * 0.24, 0.08, Math.sin(ang) * 0.24),
        new THREE.Vector3(Math.cos(ang) * 0.42, 0.22, Math.sin(ang) * 0.42),
        new THREE.Vector3(Math.cos(ang) * 0.54, -0.02, Math.sin(ang) * 0.54)
      );
      s6Group.add(makeCelMesh(new THREE.TubeGeometry(curve, 14, 0.016, 8, false), fluxMat, false));
    });

    // Macro Scene 6: 1.2mm Air-Gap Lorentz Force F = B·L·I
    var s6Micro = createStudioStage(0x0B0F16);
    var mPole = makeCelMesh(new THREE.BoxGeometry(0.45, 0.85, 0.65), makeCelMat(0x94A3B8), 1.02);
    mPole.position.set(-0.42, 0, 0);
    var mTopPlate = makeCelMesh(new THREE.BoxGeometry(0.45, 0.34, 0.65), makeCelMat(0x64748B), 1.02);
    mTopPlate.position.set(0.42, 0.05, 0);
    s6Micro.add(mPole, mTopPlate);

    var s6MicroCoil = new THREE.Group();
    for (var wc = -3; wc <= 3; wc++) {
      var turn = makeCelMesh(new THREE.TorusGeometry(0.05, 0.022, 10, 20), makeCelMat(0xD97724, { emissive: 0xF59E0B, emissiveIntensity: 0.4 }), 1.02);
      turn.position.set(0, wc * 0.07, 0);
      s6MicroCoil.add(turn);
    }
    s6Micro.add(s6MicroCoil);

    var s6ForceArrow = makeCelMesh(new THREE.ConeGeometry(0.08, 0.24, 16), makeCelMat(0xF5B727, { emissive: 0xF5B727, emissiveIntensity: 0.9 }), false);
    s6ForceArrow.position.set(0, 0.44, 0);
    s6Micro.add(s6ForceArrow);

    // --------------------------------------------------------------------------
    // SCENE 7: Spider, Surround & Cone Suspension + Macro Flex
    // --------------------------------------------------------------------------
    var s7 = createStudioStage(0x0E1118);
    var s7Group = new THREE.Group();
    s7.add(s7Group);

    var s7Frame = makeCelMesh(new THREE.TorusGeometry(0.88, 0.06, 16, 48), makeCelMat(0x475569), 1.02);
    s7Frame.rotation.x = Math.PI / 2;
    s7Frame.position.y = 0.28;
    s7Group.add(s7Frame);

    var s7MovingCone = new THREE.Group();
    var coneGeo = new THREE.CylinderGeometry(0.82, 0.26, 0.44, 44, 1, true);
    var coneMesh = makeCelMesh(coneGeo, makeCelMat(0xCBD5E1, { doubleSide: true }), 1.018);
    var dustCap = makeCelMesh(new THREE.SphereGeometry(0.26, 28, 16, 0, Math.PI * 2, 0, Math.PI / 2), makeCelMat(0x1E2430), 1.02);
    dustCap.position.y = -0.10;
    s7MovingCone.add(coneMesh, dustCap);
    s7MovingCone.position.y = 0.14;
    s7Group.add(s7MovingCone);

    var s7Surround = makeCelMesh(new THREE.TorusGeometry(0.84, 0.07, 16, 48), makeCelMat(0x181B22), 1.02);
    s7Surround.rotation.x = Math.PI / 2;
    s7Surround.position.y = 0.34;
    s7Group.add(s7Surround);

    // Corrugated Nomex Spider Rings
    var s7SpiderRings = [];
    for (var sr = 0; sr < 4; sr++) {
      var spRing = makeCelMesh(new THREE.TorusGeometry(0.32 + sr * 0.10, 0.024, 12, 36), makeCelMat(0xD97706), 1.02);
      spRing.rotation.x = Math.PI / 2;
      spRing.position.y = -0.16;
      s7Group.add(spRing);
      s7SpiderRings.push(spRing);
    }

    // Macro Scene 7: Spider Pleats & Surround Roll Cross-Section
    var s7Micro = createStudioStage(0x0B0F16);
    var s7MicroPleats = [];
    for (var pl = 0; pl < 5; pl++) {
      var pleat = makeCelMesh(new THREE.CylinderGeometry(0.04, 0.04, 0.55, 16), makeCelMat(0xD97706), 1.02);
      pleat.rotation.x = Math.PI / 2;
      pleat.position.set(-0.36 + pl * 0.18, (pl % 2 === 0 ? 0.05 : -0.05), 0);
      s7Micro.add(pleat);
      s7MicroPleats.push(pleat);
    }
    var s7MicroConeEdge = makeCelMesh(new THREE.BoxGeometry(0.28, 0.06, 0.55), makeCelMat(0xCBD5E1), 1.02);
    s7MicroConeEdge.position.set(-0.56, 0.08, 0);
    s7Micro.add(s7MicroConeEdge);

    // --------------------------------------------------------------------------
    // SCENE 8: Passive Radiator & 0.52 L Acoustic Enclosure + Macro Air-Spring
    // --------------------------------------------------------------------------
    var s8 = createStudioStage(0x0E1118);
    s8.add(makePedestal(2.05, -0.95));
    var s8Group = new THREE.Group();
    s8.add(s8Group);

    var s8Box = makeCelMesh(new THREE.BoxGeometry(2.1, 1.05, 1.05), makeCelMat(0x283244, { transparent: true, opacity: 0.28, doubleSide: true }), 1.015);
    s8Group.add(s8Box);

    var s8ActiveDriver = makeCelMesh(new THREE.CylinderGeometry(0.42, 0.22, 0.24, 32), makeCelMat(0xF5B727), 1.02);
    s8ActiveDriver.rotation.z = -Math.PI / 2;
    s8ActiveDriver.position.set(1.06, 0, 0);
    s8Group.add(s8ActiveDriver);

    var s8PassiveRad = new THREE.Group();
    var prSurround = makeCelMesh(new THREE.BoxGeometry(0.08, 0.68, 0.88), makeCelMat(0x181B22), 1.02);
    var prMass = makeCelMesh(new THREE.BoxGeometry(0.11, 0.48, 0.68), makeCelMat(0x2DD4BF, { emissive: 0x14B8A6, emissiveIntensity: 0.25 }), 1.02);
    s8PassiveRad.add(prSurround, prMass);
    s8PassiveRad.position.set(-1.06, 0, 0);
    s8Group.add(s8PassiveRad);

    var s8AirPulses = [];
    for (var ap = 0; ap < 4; ap++) {
      var pulse = makeCelMesh(new THREE.TorusGeometry(0.28, 0.022, 12, 28), makeCelMat(0x38BDF8, { emissive: 0x38BDF8, emissiveIntensity: 0.75 }), false);
      pulse.rotation.y = Math.PI / 2;
      pulse.position.set(0.55 - ap * 0.36, 0, 0);
      s8Group.add(pulse);
      s8AirPulses.push(pulse);
    }

    // Macro Scene 8: Weighted Passive Radiator Mass Plate
    var s8Micro = createStudioStage(0x0B0F16);
    var s8MicroWall = makeCelMesh(new THREE.BoxGeometry(0.14, 1.15, 0.85), makeCelMat(0x283244, { transparent: true, opacity: 0.45 }), 1.02);
    s8MicroWall.position.x = -0.35;
    s8Micro.add(s8MicroWall);
    var s8MicroPlate = makeCelMesh(new THREE.BoxGeometry(0.18, 0.65, 0.65), makeCelMat(0x2DD4BF, { emissive: 0x14B8A6, emissiveIntensity: 0.3 }), 1.02);
    s8MicroPlate.position.x = -0.22;
    s8Micro.add(s8MicroPlate);
    var s8MicroSpring = makeCelMesh(new THREE.SphereGeometry(0.18, 20, 20), makeCelMat(0x38BDF8, { emissive: 0x38BDF8, emissiveIntensity: 0.65, transparent: true, opacity: 0.7 }), false);
    s8MicroSpring.position.x = 0.25;
    s8Micro.add(s8MicroSpring);

    // --------------------------------------------------------------------------
    // SCENE 9: Acoustic Wave Propagation & 92 dB SPL Stage
    // --------------------------------------------------------------------------
    var s9 = createStudioStage(0x0E1118);
    s9.add(makePedestal(1.4, -0.92));
    var s9Speaker = buildHeroSpeakerAssembly({ translucent: false });
    s9Speaker.root.position.set(-0.95, -0.14, 0);
    s9Speaker.root.rotation.y = Math.PI / 2;
    s9.add(s9Speaker.root);

    var s9Waves = [];
    for (var wv = 0; wv < 5; wv++) {
      var wave = makeCelMesh(new THREE.TorusGeometry(0.55 + wv * 0.34, 0.028, 12, 42, Math.PI * 0.72),
        makeCelMat(0x00E5FF, { emissive: 0x00E5FF, emissiveIntensity: 0.85, transparent: true, opacity: 0.85 }), false);
      wave.rotation.y = Math.PI / 2;
      wave.rotation.z = -Math.PI * 0.36;
      wave.position.set(-0.25 + wv * 0.48, -0.10, 0);
      s9.add(wave);
      s9Waves.push(wave);
    }

    // Studio SPL Reference Mic at 1m scale
    var micStand = makeCelMesh(new THREE.CylinderGeometry(0.025, 0.025, 1.05, 12), makeCelMat(0x64748B), 1.02);
    micStand.position.set(2.15, -0.45, 0);
    var micBody = makeCelMesh(new THREE.CylinderGeometry(0.045, 0.025, 0.38, 16), makeCelMat(0xF5B727), 1.02);
    micBody.rotation.z = Math.PI / 2;
    micBody.position.set(1.98, 0.08, 0);
    s9.add(micStand, micBody);

    // --------------------------------------------------------------------------
    // SCENE 10: Full System Reassembly & Signal-to-Sound Lock
    // --------------------------------------------------------------------------
    var s10 = createStudioStage(0x0E1118);
    s10.add(makePedestal(1.85, -0.95));
    var s10Group = new THREE.Group();
    s10.add(s10Group);
    var s10Hero = buildHeroSpeakerAssembly({ translucent: false });
    s10Hero.root.position.y = -0.12;
    s10Group.add(s10Hero.root);

    var s10ShellFront = makeCelMesh(new THREE.CylinderGeometry(0.69, 0.69, 2.08, 36, 1, true, -Math.PI / 2, Math.PI),
      makeCelMat(0x2D3546, { transparent: true, opacity: 0.42, doubleSide: true }), 1.015);
    s10ShellFront.rotation.z = Math.PI / 2;
    s10ShellFront.position.y = -0.12;
    s10Group.add(s10ShellFront);

    var s10LockRing = makeCelMesh(new THREE.TorusGeometry(0.86, 0.025, 12, 48), makeCelMat(0x00E5FF, { emissive: 0x00E5FF, emissiveIntensity: 0.9 }), false);
    s10LockRing.rotation.x = Math.PI / 2;
    s10LockRing.position.y = -0.12;
    s10Group.add(s10LockRing);

    return {
      scenes: [s1, s2, s3, s4, s5, s6, s7, s8, s9, s10],
      microScenes: {
        rf_antenna_die: s3Micro,
        pwm_mosfet_lc: s5Micro,
        coil_flux_gap: s6Micro,
        surround_spider_flex: s7Micro,
        radiator_air_spring: s8Micro
      },
      refs: {
        s1Turn: s1Turn, s1Speaker: s1Speaker,
        s2FrontShell: s2FrontShell, s2RearShell: s2RearShell,
        s2ModRF: s2ModRF, s2ModBatt: s2ModBatt, s2ModAmp: s2ModAmp, s2ModDriver: s2ModDriver, s2ModRadiator: s2ModRadiator,
        g1: g1, g2: g2, g3: g3,
        s3BoardGroup: s3BoardGroup, s3PacketRings: s3PacketRings, emiCan: emiCan, rfPcb: rfPcb, socBody: socBody, xtal: xtal,
        s3BitBlocks: s3BitBlocks,
        s4BmsGroup: s4BmsGroup, s4Cells: s4Cells, s4Pulses: s4Pulses, boostInd: boostInd, dw01: dw01,
        s5PwmBars: s5PwmBars, s5MicroSquares: s5MicroSquares, s5MicroSine: s5MicroSine, mosfets: mosfets, heatsink: heatsink, ampPcb: ampPcb,
        s6VoiceCoil: s6VoiceCoil, s6MicroCoil: s6MicroCoil, s6ForceArrow: s6ForceArrow, n52Ring: n52Ring, polePiece: polePiece,
        s7MovingCone: s7MovingCone, s7Surround: s7Surround, s7SpiderRings: s7SpiderRings, s7MicroPleats: s7MicroPleats, s7MicroConeEdge: s7MicroConeEdge,
        s8ActiveDriver: s8ActiveDriver, s8PassiveRad: s8PassiveRad, s8AirPulses: s8AirPulses, s8Box: s8Box,
        s8MicroPlate: s8MicroPlate, s8MicroSpring: s8MicroSpring,
        s9Waves: s9Waves, s9Speaker: s9Speaker, micBody: micBody,
        s10Hero: s10Hero, s10ShellFront: s10ShellFront, s10LockRing: s10LockRing
      },
      calloutsByScene: [
        [
          { obj: s1AnchorGrille, label: 'WOVEN ACOUSTIC GRILLE', side: 'left' },
          { obj: s1AnchorCtrl, label: 'TACTILE CONTROL RING', side: 'right' },
          { obj: s1AnchorBumper, label: 'IP67 SILICONE BUMPER', side: 'right' }
        ],
        [
          { obj: s2ModRF, label: '2.4 GHZ RF + SOC PCB', side: 'left' },
          { obj: s2ModBatt, label: '2S1P 18650 BATTERY', side: 'left' },
          { obj: s2ModAmp, label: '400 KHZ CLASS-D AMP', side: 'right' },
          { obj: s2ModDriver, label: '52MM N52 TRANSDUCER', side: 'right' }
        ],
        [
          { obj: rfPcb, label: '31.2MM IFA ANTENNA', side: 'left' },
          { obj: socBody, label: 'BT 5.3 QFN SOC', side: 'right' },
          { obj: xtal, label: '26 MHZ CRYSTAL', side: 'right' }
        ],
        [
          { obj: s4Cells, label: '2× 18650 CELLS (7.4V)', side: 'left' },
          { obj: dw01, label: 'DW01 BMS PROTECTION', side: 'left' },
          { obj: boostInd, label: '18.0V BOOST INDUCTOR', side: 'right' }
        ],
        [
          { obj: heatsink, label: 'ANODIZED HEATSINK', side: 'left' },
          { obj: mosfets[1], label: '400 KHZ H-BRIDGE', side: 'left' },
          { obj: ampPcb, label: '10 UH + 0.68 UF LC FILTER', side: 'right' }
        ],
        [
          { obj: s6VoiceCoil, label: '25.4MM KAPTON COIL', side: 'left' },
          { obj: n52Ring, label: 'N52 MAGNET (1.35 T)', side: 'right' },
          { obj: polePiece, label: 'STEEL T-YOKE POLE', side: 'right' }
        ],
        [
          { obj: s7MovingCone, label: '52MM RIGID CONE', side: 'left' },
          { obj: s7Surround, label: 'BUTYL RUBBER SURROUND', side: 'right' },
          { obj: s7SpiderRings[2], label: 'NOMEX CORRUGATED SPIDER', side: 'right' }
        ],
        [
          { obj: s8ActiveDriver, label: 'ACTIVE 52MM DRIVER', side: 'right' },
          { obj: s8Box, label: '0.52 L SEALED CAVITY', side: 'left' },
          { obj: s8PassiveRad, label: 'PASSIVE RADIATOR (58 HZ)', side: 'left' }
        ],
        [
          { obj: s9Speaker.root, label: '40W ACOUSTIC SOURCE', side: 'left' },
          { obj: s9Waves[2], label: '343 M/S PRESSURE WAVE', side: 'right' },
          { obj: micBody, label: '92 DB SPL @ 1M MIC', side: 'right' }
        ],
        [
          { obj: s10Hero.ledStrip, label: 'SYNC LOCKED 2.4G → 92 DB', side: 'left' },
          { obj: s10ShellFront, label: 'IP67 SEALED CHASSIS', side: 'right' }
        ]
      ]
    };
  }

  // ============================================================================
  // 5. REACT STAGE COMPONENT & DOT-MATRIX POST-PROCESSING
  // ============================================================================
  window.Stage3DApp = function (props) {
    var timeSec = props.timeSec || 0;
    var mountRef = React.useRef(null);
    var engRef = React.useRef(null);
    var readyState = React.useState(0);
    var setReady = readyState[1];

    var st = getSceneState(timeSec);
    var sc = st.scene;
    var lt = st.localT;
    var beatSync = getBeatSync(timeSec);
    var splitFactor = sc.split ? 1.0 : 0.0;

    React.useEffect(function () {
      if (!mountRef.current || engRef.current) return;
      var renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
      renderer.setSize(W, H);
      renderer.setPixelRatio(1);
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      mountRef.current.appendChild(renderer.domElement);

      var cam = new THREE.PerspectiveCamera(45, W / H, 0.1, 100);
      var mCam = new THREE.PerspectiveCamera(42, W / SPLIT_BOT_H, 0.1, 100);
      var world = buildAllScenes();

      var renderState = {
        splitFactor: 0,
        activeSceneObj: world.scenes[0],
        activeMicroObj: null
      };

      var composer = null;
      var P = window.THREE_POST;
      if (P && P.EffectComposer && P.UnrealBloomPass && P.ShaderPass && P.OutputPass) {
        var rt = new THREE.WebGLRenderTarget(W, H, {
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
            ren.setViewport(0, 0, W, H);
            ren.setClearColor(0x0E1118, 1.0);
            ren.clear(true, true, true);

            if (renderState.splitFactor > 0.5 && renderState.activeMicroObj) {
              ren.setScissorTest(true);
              // CRITICAL BOTTOM-UP Y LAW: upper main viewport y = SPLIT_BOT_H..H
              ren.setViewport(0, SPLIT_BOT_H, W, SPLIT_TOP_H);
              ren.setScissor(0, SPLIT_BOT_H, W, SPLIT_TOP_H);
              ren.render(renderState.activeSceneObj, cam);

              // Lower macro viewport y = 0..SPLIT_BOT_H
              ren.setViewport(0, 0, W, SPLIT_BOT_H);
              ren.setScissor(0, 0, W, SPLIT_BOT_H);
              ren.render(renderState.activeMicroObj, mCam);
              ren.setScissorTest(false);
              // Restore full-canvas viewport for UnrealBloomPass, DotMatrixShader & OutputPass!
              ren.setViewport(0, 0, W, H);
            } else {
              ren.render(renderState.activeSceneObj, cam);
            }
          }
        };
        composer.addPass(scenePass);

        var bloomPass = new P.UnrealBloomPass(new THREE.Vector2(W, H), 0.22, 0.35, 0.82);
        composer.addPass(bloomPass);

        var DotMatrixShader = {
          uniforms: {
            tDiffuse: { value: null },
            uResolution: { value: new THREE.Vector2(W, H) },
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
            '  float dotMask = smoothstep(0.52, 0.30, d - (lum - 0.5) * 0.14);',
            '  float gridLine = smoothstep(0.45, 0.50, max(abs(cell.x), abs(cell.y)));',
            '  col.rgb *= mix(1.0, 0.88 + 0.16 * dotMask, 0.52);',
            '  col.rgb *= (1.0 - 0.045 * gridLine);',
            '  gl_FragColor = col;',
            '}'
          ].join('\n')
        };
        composer.addPass(new P.ShaderPass(DotMatrixShader));
        composer.addPass(new P.OutputPass());
      }

      engRef.current = {
        renderer: renderer, composer: composer, renderState: renderState,
        cam: cam, mCam: mCam, world: world
      };
      setReady(1);

      return function () {
        if (composer) composer.dispose();
        renderer.dispose();
        if (renderer.domElement && renderer.domElement.parentNode) {
          renderer.domElement.parentNode.removeChild(renderer.domElement);
        }
        engRef.current = null;
      };
    }, []);

    var projectedCallouts = [];
    if (engRef.current) {
      var eng = engRef.current;
      var w = eng.world;
      var r = w.refs;
      var cam = eng.cam;
      var mCam = eng.mCam;

      // Update per-scene damped kinematics
      var exc = Math.sin(timeSec * 14.0);
      var excOut = Math.sin(timeSec * 14.0 + Math.PI); // 180° out of phase

      // Scene 1
      r.s1Turn.rotation.y = timeSec * 0.22;
      r.s1Speaker.ledStrip.scale.x = 0.85 + 0.20 * beatSync.beatPulse;

      // Scene 2: Exploded dismantle + 3-shaft (+,-,+) gear train
      var ex2 = damp(smoothstep(0.05, 0.65, lt));
      r.s2FrontShell.position.z = 0.65 + ex2 * 0.85;
      r.s2RearShell.position.z = -0.65 - ex2 * 0.85;
      r.s2ModDriver.position.z = 0.35 + ex2 * 0.38;
      r.s2ModRadiator.position.z = -0.35 - ex2 * 0.38;
      var gOmega = timeSec * 1.8;
      r.g1.rotation.z = gOmega;
      r.g2.rotation.z = -gOmega * (16.0 / 12.0) + Math.PI / 12;
      r.g3.rotation.z = gOmega * (16.0 / 20.0);

      // Scene 3: RF hop rings + I2S bitstream
      for (var ri = 0; ri < r.s3PacketRings.length; ri++) {
        var hop = (timeSec * 2.4 + ri * 0.25) % 1.0;
        r.s3PacketRings[ri].position.y = 0.16 + hop * 0.58;
        r.s3PacketRings[ri].scale.setScalar(0.75 + hop * 0.55);
      }
      r.emiCan.position.y = 0.22 + 0.24 * damp(smoothstep(0.0, 0.5, lt));
      for (var bi = 0; bi < r.s3BitBlocks.length; bi++) {
        var bPhase = (timeSec * 1.8 + bi * 0.16) % 1.0;
        r.s3BitBlocks[bi].position.x = 0.28 + bPhase * 0.72;
        r.s3BitBlocks[bi].position.y = -0.06 + Math.sin(bPhase * Math.PI * 4) * 0.03;
      }

      // Scene 4: BMS boost pulses
      r.s4BmsGroup.position.y = 0.26 + 0.22 * damp(smoothstep(0.05, 0.5, lt));
      for (var pi = 0; pi < r.s4Pulses.length; pi++) {
        var pf = (timeSec * 1.6 + pi * 0.2) % 1.0;
        r.s4Pulses[pi].position.set(lerp(-0.55, 0.55, pf), lerp(-0.08, 0.48, pf), 0.26);
      }

      // Scene 5: 400kHz PWM bars + LC sine demodulation
      for (var wi = 0; wi < r.s5PwmBars.length; wi++) {
        var duty = 0.4 + 0.6 * Math.abs(Math.sin(timeSec * 8.0 + wi * 0.7));
        r.s5PwmBars[wi].scale.y = duty;
      }
      for (var sq = 0; sq < r.s5MicroSquares.length; sq++) {
        var sqP = (timeSec * 2.2 + sq * 0.2) % 1.0;
        r.s5MicroSquares[sq].position.x = lerp(-0.92, -0.15, sqP);
        r.s5MicroSquares[sq].scale.y = (sq % 2 === 0 ? 1.1 : 0.45);
      }
      for (var sn = 0; sn < r.s5MicroSine.length; sn++) {
        r.s5MicroSine[sn].position.y = 0.05 + Math.sin(timeSec * 8.0 - sn * 0.55) * 0.18;
      }

      // Scene 6: Voice coil Lorentz excursion
      r.s6VoiceCoil.position.y = 0.22 + exc * 0.14;
      r.s6MicroCoil.position.y = exc * 0.11;
      r.s6ForceArrow.position.y = exc > 0 ? 0.44 : -0.44;
      r.s6ForceArrow.rotation.z = exc > 0 ? 0 : Math.PI;

      // Scene 7: Cone + spider + surround flex
      r.s7MovingCone.position.y = 0.14 + exc * 0.13;
      r.s7Surround.position.y = 0.34 + exc * 0.08;
      for (var sr = 0; sr < r.s7SpiderRings.length; sr++) {
        r.s7SpiderRings[sr].position.y = -0.16 + exc * (0.11 - sr * 0.02);
      }
      for (var pl = 0; pl < r.s7MicroPleats.length; pl++) {
        r.s7MicroPleats[pl].position.y = (pl % 2 === 0 ? 0.05 : -0.05) + exc * (0.12 - pl * 0.02);
      }
      r.s7MicroConeEdge.position.y = 0.08 + exc * 0.12;

      // Scene 8: Passive radiator 180° out of phase
      r.s8ActiveDriver.position.x = 1.06 + exc * 0.09;
      r.s8PassiveRad.position.x = -1.06 + excOut * 0.12;
      r.s8MicroPlate.position.x = -0.22 + excOut * 0.11;
      r.s8MicroSpring.scale.setScalar(1.0 + exc * 0.16);
      for (var ap = 0; ap < r.s8AirPulses.length; ap++) {
        var apPhase = (timeSec * 2.0 + ap * 0.25) % 1.0;
        r.s8AirPulses[ap].position.x = lerp(0.75, -0.75, apPhase);
        r.s8AirPulses[ap].scale.setScalar(0.85 + 0.25 * Math.sin(apPhase * Math.PI));
      }

      // Scene 9: 343 m/s pressure waves
      for (var wv = 0; wv < r.s9Waves.length; wv++) {
        var wPhase = (timeSec * 1.4 + wv * 0.2) % 1.0;
        r.s9Waves[wv].position.x = -0.25 + wPhase * 2.15;
        r.s9Waves[wv].scale.setScalar(0.55 + wPhase * 0.95);
      }

      // Scene 10: Reassembly snap-lock
      var reasm = damp(smoothstep(0.0, 0.55, lt));
      r.s10ShellFront.position.z = (1.0 - reasm) * 1.15;
      r.s10LockRing.scale.setScalar(1.0 + (1.0 - reasm) * 0.35 + 0.03 * beatSync.beatPulse);
      r.s10Hero.ledStrip.scale.x = 0.9 + 0.2 * beatSync.beatPulse;

      // Main Camera Sweep
      var activeSceneObj = w.scenes[st.idx];
      var topVpH = splitFactor > 0.5 ? SPLIT_TOP_H : H;
      var dist = sc.dist1 !== undefined ? lerp(sc.dist, sc.dist1, lt) : sc.dist;
      var az = lerp(sc.az0, sc.az1, lt) * Math.PI / 180;
      var el = lerp(sc.el0, sc.el1, lt) * Math.PI / 180;
      var tx = sc.target[0], ty = sc.target[1], tz = sc.target[2];

      cam.fov = sc.fov;
      cam.aspect = W / topVpH;
      cam.updateProjectionMatrix();
      cam.position.set(
        tx + dist * Math.cos(el) * Math.sin(az),
        ty + dist * Math.sin(el),
        tz + dist * Math.cos(el) * Math.cos(az)
      );
      cam.lookAt(tx, ty, tz);
      cam.updateMatrixWorld();

      // Macro Split-Screen Camera
      var activeMicroObj = sc.split && sc.splitMode ? w.microScenes[sc.splitMode] : null;
      if (splitFactor > 0.5 && activeMicroObj) {
        mCam.fov = sc.microFov || 42;
        mCam.aspect = W / SPLIT_BOT_H;
        mCam.updateProjectionMatrix();
        var mAz = (sc.microAz || 18) * Math.PI / 180;
        var mEl = (sc.microEl || 16) * Math.PI / 180;
        var md = sc.microDist || 1.75;
        var mty = -0.22; // frame macro cleanly above bottom telemetry bar
        mCam.position.set(
          md * Math.cos(mEl) * Math.sin(mAz),
          mty + md * Math.sin(mEl),
          md * Math.cos(mEl) * Math.cos(mAz)
        );
        mCam.lookAt(0, mty, 0);
        mCam.updateMatrixWorld();
      }

      if (eng.composer) {
        eng.renderState.splitFactor = splitFactor;
        eng.renderState.activeSceneObj = activeSceneObj;
        eng.renderState.activeMicroObj = activeMicroObj;
        eng.composer.render();
      } else {
        eng.renderer.setScissorTest(false);
        eng.renderer.setViewport(0, 0, W, H);
        eng.renderer.render(activeSceneObj, cam);
      }

      // Project 3D Callout Anchors from actual visible 3D objects
      activeSceneObj.updateMatrixWorld(true);
      var rawCallouts = w.calloutsByScene[st.idx] || [];
      var maxBy = splitFactor > 0.5 ? (SPLIT_TOP_H - 64) : 1400;
      var tmpV = new THREE.Vector3();
      for (var ci = 0; ci < rawCallouts.length; ci++) {
        var co = rawCallouts[ci];
        co.obj.getWorldPosition(tmpV);
        tmpV.project(cam);
        var sx = (tmpV.x * 0.5 + 0.5) * W;
        var sy = (-tmpV.y * 0.5 + 0.5) * topVpH;
        if (sx >= 30 && sx <= 1050 && sy >= 350 && sy <= (splitFactor > 0.5 ? SPLIT_TOP_H - 24 : 1480)) {
          var estW = co.label.length * 11.2 + 30;
          var maxBx = 920 - estW;
          var bx = co.side === 'right'
            ? clamp(sx + 56, 48, maxBx)
            : clamp(sx - 56 - estW, 48, maxBx);
          var by = clamp(sy - 46, 376, maxBy);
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
    // 6. MINIMAL BESPOKE HUD (1080x1920)
    // ============================================================================
    var meterVal = sc.meterLabel === 'OUTPUT' ? 92 :
      sc.meterLabel === 'SEAL' ? 67 :
      sc.meterLabel === 'RF HOP' ? 1600 :
      sc.meterLabel === 'BUS' ? '18.0' :
      sc.meterLabel === 'EFF' ? 91 :
      sc.meterLabel === 'FORCE' ? '15.2' :
      sc.meterLabel === 'XMAX' ? '5.5' :
      sc.meterLabel === 'BASS' ? 58 :
      sc.meterLabel === 'SPL' ? 92 : 100;
    var meterPct = clamp(Number(meterVal) / (sc.meterMax || 100), 0, 1);
    var forceBarHeight = splitFactor > 0.5 ? 520 : 860;

    var splitCaption = sc.splitMode === 'rf_antenna_die' ? 'MACRO: 2.4 GHZ RF SILICON DIE & GOLD BOND-WIRES' :
      sc.splitMode === 'pwm_mosfet_lc' ? 'MACRO: 400 KHZ PWM -> 10 UH / 0.68 UF LC FILTER' :
      sc.splitMode === 'coil_flux_gap' ? 'MACRO: 1.2 MM AIR-GAP LORENTZ FORCE (F = B·L·I)' :
      sc.splitMode === 'surround_spider_flex' ? 'MACRO: NOMEX SPIDER PLEATS & BUTYL SURROUND FLEX' :
      'MACRO: 58 HZ WEIGHTED PASSIVE RADIATOR AIR-SPRING';

    return e('div', {
      style: {
        width: W, height: H, position: 'relative', overflow: 'hidden',
        background: '#0E1118', fontFamily: '"Inter", "Segoe UI", sans-serif',
        userSelect: 'none'
      }
    },
      // WebGL Canvas Mount
      e('div', {
        ref: mountRef,
        style: {
          width: W, height: H, position: 'absolute', inset: 0,
          filter: beatSync.motionBlurPx > 0.2 ? ('blur(' + beatSync.motionBlurPx.toFixed(1) + 'px)') : 'none'
        }
      }),

      // #F5B727 Split-Screen Cutaway Divider (at exact CSS boundary SPLIT_TOP_H = 1114)
      splitFactor > 0.5 && e('div', {
        style: {
          position: 'absolute', left: 0, right: 0, top: SPLIT_TOP_H - 2, height: 4,
          background: '#F5B727', boxShadow: '0 0 12px rgba(245,183,39,0.55)', zIndex: 15
        }
      }),

      // Split-Screen Bottom Viewport Caption
      splitFactor > 0.5 && e('div', {
        style: {
          position: 'absolute', left: 48, top: SPLIT_TOP_H + 18, zIndex: 25,
          background: '#080A0E', border: '2px solid #F5B727',
          color: '#F5B727', padding: '8px 16px', fontSize: 17,
          fontWeight: 900, letterSpacing: '0.08em'
        }
      }, splitCaption),

      // Scene 10 Ending Pill
      sc.isEnding && e('div', {
        style: {
          position: 'absolute', left: '50%', bottom: 280, transform: 'translateX(-50%)',
          zIndex: 30, background: '#080A0E', border: '2px solid #F5B727',
          color: '#F5B727', padding: '12px 26px', fontSize: 20,
          fontWeight: 900, letterSpacing: '0.10em', whiteSpace: 'nowrap'
        }
      }, '2.4 GHZ RADIO TO 92 DB ACOUSTIC LOCK'),

      // SVG #F5B727 Leader-Line Callouts
      e('svg', {
        width: W, height: H,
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
            color: '#F5B727', padding: '6px 12px', fontSize: 16,
            fontWeight: 800, letterSpacing: '0.06em', whiteSpace: 'nowrap'
          }
        }, co.label);
      }),

      // Top-Left System Badge
      e('div', {
        style: {
          position: 'absolute', left: 48, top: 56, zIndex: 30,
          background: '#080A0E', border: '2px solid #F5B727',
          color: '#F5B727', padding: '10px 18px', fontSize: 19,
          fontWeight: 900, letterSpacing: '0.10em'
        }
      }, 'BLUETOOTH 5.3 • 40W CLASS-D'),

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
            fontSize: 17, fontWeight: 700, letterSpacing: '0.08em', color: '#CBD5E1'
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
            fontSize: 13, fontWeight: 900, color: '#F5B727',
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
              background: st.idx >= 2 && st.idx <= 4 ? '#00E5FF' : '#F5B727'
            }
          })
        ),
        e('div', {
          style: {
            fontSize: 13, fontWeight: 800, color: '#FFFFFF', marginTop: 8,
            whiteSpace: 'nowrap', fontVariantNumeric: 'tabular-nums'
          }
        }, meterVal + ' ' + sc.meterUnit)
      ),

      // Bottom Dual Telemetry Bar
      e('div', {
        style: {
          position: 'absolute', left: 48, right: 48, bottom: 88,
          display: 'flex', justifyContent: 'space-between', gap: 24, zIndex: 30
        }
      },
        e('div', {
          style: {
            flex: 1, background: '#080A0E', border: '2px solid #00E5FF',
            padding: '16px 22px'
          }
        },
          e('div', { style: { fontSize: 15, fontWeight: 800, color: '#94A3B8', letterSpacing: '0.10em' } },
            'RF + CLASS-D STAGE'),
          e('div', { style: { fontSize: 34, fontWeight: 900, color: '#00E5FF', marginTop: 4, fontVariantNumeric: 'tabular-nums' } },
            '400 ',
            e('span', { style: { fontSize: 18, color: '#FFFFFF' } }, 'KHZ PWM'),
            e('span', { style: { fontSize: 18, color: '#F5B727', marginLeft: 12 } }, '18.0V RAIL')
          )
        ),
        e('div', {
          style: {
            flex: 1, background: '#080A0E', border: '2px solid #F5B727',
            padding: '16px 22px', textAlign: 'right'
          }
        },
          e('div', { style: { fontSize: 15, fontWeight: 800, color: '#94A3B8', letterSpacing: '0.10em' } },
            'N52 MOTOR + RADIATOR'),
          e('div', { style: { fontSize: 34, fontWeight: 900, color: '#F5B727', marginTop: 4, fontVariantNumeric: 'tabular-nums' } },
            '1.35 ',
            e('span', { style: { fontSize: 18, color: '#FFFFFF' } }, 'TESLA'),
            e('span', { style: { fontSize: 18, color: '#00E5FF', marginLeft: 12 } }, '92 DB SPL')
          )
        )
      )
    );
  };
})();
