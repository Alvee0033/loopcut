// turbofan_jet_react.js — Blueprint Colored 3D High-Bypass Turbofan Explainer
// Stack: Three.js r158 + EffectComposer (UnrealBloomPass + SMAAPass + OutputPass) + GSAP 3.12 + InstancedMesh + React 18 UMD
(function () {
  var e = React.createElement;
  var PS = window.PROJECT_SCORE || { BPM: 128, BEAT_SEC: 0.46875, BAR_SEC: 1.875, SCENES: [], SCORE: [] };
  var SCENES = PS.SCENES;
  var SCORE = PS.SCORE;
  var DURATION = 60.0;

  // Blueprint Colored 3D Palette
  var PAL = {
    bg: 0x0B1220,
    nacelle: 0x2B4C7E,
    fan: 0x94A3B8,
    spinner: 0x7DD3FC,
    lpc: 0x0EA5E9,
    hpc: 0x3B82F6,
    combustor: 0xF97316,
    hpt: 0xEF4444,
    lpt: 0xEAB308,
    n1Shaft: 0x22D3EE,
    n2Shaft: 0xFBBF24,
    duct: 0x334155,
    chevron: 0x14B8A6,
    reverser: 0x6366F1,
    edgeCyan: 0x38BDF8,
    edgeDark: 0x08101E
  };

  function makeBlueprintGridTexture() {
    var c = document.createElement('canvas');
    c.width = 512; c.height = 512;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#0D1729';
    ctx.fillRect(0, 0, 512, 512);
    // Minor grid (32px)
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.10)';
    ctx.lineWidth = 1;
    for (var i = 0; i <= 512; i += 32) {
      ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 512); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(512, i); ctx.stroke();
    }
    // Major blueprint grid (128px)
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.24)';
    ctx.lineWidth = 1.5;
    for (var j = 0; j <= 512; j += 128) {
      ctx.beginPath(); ctx.moveTo(j, 0); ctx.lineTo(j, 512); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, j); ctx.lineTo(512, j); ctx.stroke();
    }
    var tex = new THREE.CanvasTexture(c);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(32, 32);
    tex.anisotropy = 8;
    return tex;
  }

  function makeCadMat(hex, opts) {
    return new THREE.MeshStandardMaterial(Object.assign({
      color: hex,
      roughness: 0.46,
      metalness: 0.36
    }, opts || {}));
  }

  function addEdges(mesh, threshold, colorHex, opacity) {
    var edges = new THREE.EdgesGeometry(mesh.geometry, threshold || 24);
    var line = new THREE.LineSegments(edges, new THREE.LineBasicMaterial({
      color: colorHex || PAL.edgeCyan,
      transparent: true,
      opacity: opacity != null ? opacity : 0.48
    }));
    mesh.add(line);
    return line;
  }

  // Swept airfoil blade builder (extruded twisted profile along radial Y)
  function createBladeGeo(length, chordRoot, chordTip, thickness) {
    var shape = new THREE.Shape();
    shape.moveTo(-chordRoot * 0.5, 0);
    shape.quadraticCurveTo(0, thickness, chordRoot * 0.5, 0);
    shape.quadraticCurveTo(0, -thickness * 0.45, -chordRoot * 0.5, 0);
    var geo = new THREE.ExtrudeGeometry(shape, {
      depth: length,
      bevelEnabled: false,
      steps: 6
    });
    // Orient along +Y and apply twist + sweep
    geo.rotateX(-Math.PI / 2);
    var pos = geo.attributes.position;
    for (var i = 0; i < pos.count; i++) {
      var x = pos.getX(i);
      var y = pos.getY(i);
      var z = pos.getZ(i);
      var u = Math.max(0, Math.min(1, y / length));
      var taper = 1.0 - u * (1.0 - chordTip / chordRoot);
      var twist = 0.28 + u * 0.42;
      var sweepX = Math.sin(u * Math.PI) * 0.14 * length;
      var nx = x * taper;
      var nz = z * taper;
      var rx = nx * Math.cos(twist) - nz * Math.sin(twist) + sweepX;
      var rz = nx * Math.sin(twist) + nz * Math.cos(twist);
      pos.setXYZ(i, rx, y, rz);
    }
    geo.computeVertexNormals();
    return geo;
  }

  // Build an axial rotor stage (hub + N radial blades) wrapped in a Group spinning around X
  function buildRotorStage(opts) {
    var grp = new THREE.Group();
    grp.position.x = opts.x || 0;
    var hubGeo = new THREE.CylinderGeometry(opts.hubR, opts.hubR, opts.hubLen, 28);
    hubGeo.rotateZ(Math.PI / 2); // Align cylinder along X inside child mesh
    var hubMesh = new THREE.Mesh(hubGeo, opts.hubMat);
    addEdges(hubMesh, 28, opts.edgeColor || PAL.edgeCyan, 0.35);
    grp.add(hubMesh);

    var bladeGeo = createBladeGeo(opts.bladeLen, opts.chordRoot, opts.chordTip, opts.thick || 0.028);
    for (var i = 0; i < opts.numBlades; i++) {
      var ang = (i / opts.numBlades) * Math.PI * 2;
      var bHolder = new THREE.Group();
      bHolder.rotation.x = ang;
      var bm = new THREE.Mesh(bladeGeo, opts.bladeMat);
      bm.position.y = opts.hubR * 0.92;
      if (opts.addBladeEdges) addEdges(bm, 32, opts.edgeColor || PAL.edgeCyan, 0.32);
      bHolder.add(bm);
      grp.add(bHolder);
    }
    return grp;
  }

  // C1-continuous spool phase integration
  function getKinematics(t) {
    var throttle = 0.82;
    if (t < 3.75) {
      throttle = 0.15 + 0.67 * Math.pow(t / 3.75, 0.75);
    } else if (t >= 52.5 && t < 56.25) {
      throttle = 1.00;
    } else if (t >= 56.25) {
      throttle = 0.82 - 0.38 * ((t - 56.25) / 3.75);
    }
    // Numerical integration in 50ms steps for zero phase pops
    var dt = 0.05;
    var steps = Math.floor(t / dt);
    var rem = t - steps * dt;
    var ph1 = 0, ph2 = 0;
    function thrAt(tau) {
      if (tau < 3.75) return 0.15 + 0.67 * Math.pow(tau / 3.75, 0.75);
      if (tau >= 52.5 && tau < 56.25) return 1.00;
      if (tau >= 56.25) return 0.82 - 0.38 * ((tau - 56.25) / 3.75);
      return 0.82;
    }
    // Visual angular velocity scaled so individual blades read crisply without strobing
    var w1Base = 4.2; // rad/s visual for N1
    var w2Base = w1Base * 4.276; // exact 4.276:1 N2/N1 ratio
    for (var i = 0; i < steps; i++) {
      var th = thrAt((i + 0.5) * dt);
      ph1 += w1Base * th * dt;
      ph2 += w2Base * th * dt;
    }
    var thEnd = thrAt(Math.max(0, t - rem * 0.5));
    ph1 += w1Base * thEnd * rem;
    ph2 += w2Base * thEnd * rem;

    var n1Rpm = Math.round(3894 * throttle);
    var n2Rpm = Math.round(16650 * throttle);
    var opr = Number((1.0 + 39.0 * Math.pow(throttle, 1.35)).toFixed(1));
    var tit = Math.round(620 + 1030 * Math.pow(throttle, 1.15));
    var thrust = Number((120.6 * Math.pow(throttle, 1.45)).toFixed(1));
    return {
      throttle: throttle,
      ph1: ph1,
      ph2: ph2,
      n1Rpm: n1Rpm,
      n2Rpm: n2Rpm,
      opr: opr,
      tit: tit,
      thrust: thrust
    };
  }

  function createEngineScene() {
    var scene = new THREE.Scene();
    scene.background = new THREE.Color(PAL.bg);
    scene.fog = new THREE.FogExp2(PAL.bg, 0.018);

    var cam = new THREE.PerspectiveCamera(40, 1080 / 1920, 0.1, 120);

    // 3-Point CAD Studio Lighting
    scene.add(new THREE.AmbientLight(0x94A3B8, 0.72));
    var keyLight = new THREE.DirectionalLight(0xFFF7ED, 1.45);
    keyLight.position.set(7, 11, 9);
    scene.add(keyLight);
    var rimLight = new THREE.DirectionalLight(0x38BDF8, 0.85);
    rimLight.position.set(-9, 5, -8);
    scene.add(rimLight);
    var fillLight = new THREE.DirectionalLight(0xF59E0B, 0.35);
    fillLight.position.set(2, -6, 6);
    scene.add(fillLight);

    // Blueprint Grid Floor
    var gridTex = makeBlueprintGridTexture();
    var floor = new THREE.Mesh(
      new THREE.PlaneGeometry(90, 90),
      new THREE.MeshStandardMaterial({ map: gridTex, roughness: 0.88, metalness: 0.12 })
    );
    floor.rotation.x = -Math.PI / 2;
    floor.position.y = -2.35;
    scene.add(floor);

    // Clipping planes for live CAD cross-section
    var nacelleClip = new THREE.Plane(new THREE.Vector3(0, 0, -1), 2.8);
    var coreClip = new THREE.Plane(new THREE.Vector3(0, 0, -1), 2.2);

    var engineRoot = new THREE.Group();
    scene.add(engineRoot);

    // 1. INTAKE NACELLE & ACOUSTIC BARREL (Clipped cutaway)
    var nacelleGrp = new THREE.Group();
    engineRoot.add(nacelleGrp);
    var nacelleMat = makeCadMat(PAL.nacelle, {
      side: THREE.DoubleSide,
      clippingPlanes: [nacelleClip],
      transparent: true,
      opacity: 0.94
    });
    // Lofted outer nacelle profile via LatheGeometry (X-axis aligned after rotation)
    var nacPts = [
      new THREE.Vector2(1.42, -3.55),
      new THREE.Vector2(1.58, -3.35),
      new THREE.Vector2(1.72, -2.50),
      new THREE.Vector2(1.76, -1.10),
      new THREE.Vector2(1.68, 0.50),
      new THREE.Vector2(1.48, 1.85),
      new THREE.Vector2(1.22, 2.55),
      new THREE.Vector2(1.16, 2.55),
      new THREE.Vector2(1.42, 1.60),
      new THREE.Vector2(1.52, -1.10),
      new THREE.Vector2(1.44, -2.80),
      new THREE.Vector2(1.38, -3.45),
      new THREE.Vector2(1.42, -3.55)
    ];
    var nacGeo = new THREE.LatheGeometry(nacPts, 48);
    nacGeo.rotateZ(-Math.PI / 2);
    var nacMesh = new THREE.Mesh(nacGeo, nacelleMat);
    addEdges(nacMesh, 22, PAL.edgeCyan, 0.52);
    nacelleGrp.add(nacMesh);

    // 2. SPINNER & SWEPT TITANIUM FAN (N1 Spool)
    var fanGrp = new THREE.Group();
    engineRoot.add(fanGrp);
    var spinnerMat = makeCadMat(PAL.spinner, { roughness: 0.35, metalness: 0.55 });
    var spinPts = [
      new THREE.Vector2(0.001, -3.15),
      new THREE.Vector2(0.18, -2.92),
      new THREE.Vector2(0.42, -2.52),
      new THREE.Vector2(0.46, -2.28),
      new THREE.Vector2(0.001, -2.28)
    ];
    var spinGeo = new THREE.LatheGeometry(spinPts, 32);
    spinGeo.rotateZ(-Math.PI / 2);
    var spinMesh = new THREE.Mesh(spinGeo, spinnerMat);
    addEdges(spinMesh, 26, PAL.edgeCyan, 0.55);
    var spinnerGroup = new THREE.Group();
    spinnerGroup.add(spinMesh);
    fanGrp.add(spinnerGroup);

    var fanRotor = buildRotorStage({
      x: -2.10,
      hubR: 0.46,
      hubLen: 0.42,
      bladeLen: 0.96,
      chordRoot: 0.24,
      chordTip: 0.32,
      thick: 0.036,
      numBlades: 18,
      hubMat: makeCadMat(PAL.fan, { metalness: 0.52 }),
      bladeMat: makeCadMat(PAL.fan, { metalness: 0.55, roughness: 0.38 }),
      addBladeEdges: true,
      edgeColor: PAL.edgeCyan
    });
    fanGrp.add(fanRotor);

    // 3. LP COMPRESSOR (3-stage LPC, N1 Spool)
    var lpcGrp = new THREE.Group();
    engineRoot.add(lpcGrp);
    var lpcMat = makeCadMat(PAL.lpc, { roughness: 0.42, metalness: 0.45 });
    var lpcStages = [];
    for (var s = 0; s < 3; s++) {
      var st = buildRotorStage({
        x: -1.42 + s * 0.24,
        hubR: 0.40 + s * 0.02,
        hubLen: 0.16,
        bladeLen: 0.36 - s * 0.03,
        chordRoot: 0.11,
        chordTip: 0.09,
        thick: 0.018,
        numBlades: 22,
        hubMat: lpcMat,
        bladeMat: lpcMat,
        addBladeEdges: false,
        edgeColor: PAL.edgeCyan
      });
      lpcGrp.add(st);
      lpcStages.push(st);
    }

    // 4. HP COMPRESSOR (10-stage HPC, N2 Spool)
    var hpcGrp = new THREE.Group();
    engineRoot.add(hpcGrp);
    var hpcMat = makeCadMat(PAL.hpc, { roughness: 0.40, metalness: 0.48 });
    var hpcStages = [];
    for (var h = 0; h < 10; h++) {
      var hst = buildRotorStage({
        x: -0.62 + h * 0.125,
        hubR: 0.38 + h * 0.008,
        hubLen: 0.09,
        bladeLen: 0.24 - h * 0.012,
        chordRoot: 0.075,
        chordTip: 0.06,
        thick: 0.012,
        numBlades: 24,
        hubMat: hpcMat,
        bladeMat: hpcMat,
        addBladeEdges: false,
        edgeColor: PAL.edgeCyan
      });
      hpcGrp.add(hst);
      hpcStages.push(hst);
    }

    // Core Casing around LPC + HPC (clipped cutaway)
    var coreCasingMat = makeCadMat(PAL.duct, {
      side: THREE.DoubleSide,
      clippingPlanes: [coreClip],
      transparent: true,
      opacity: 0.85
    });
    var coreCasingGeo = new THREE.CylinderGeometry(0.76, 0.72, 2.35, 36, 1, true);
    coreCasingGeo.rotateZ(Math.PI / 2);
    var coreCasingMesh = new THREE.Mesh(coreCasingGeo, coreCasingMat);
    coreCasingMesh.position.x = -0.45;
    addEdges(coreCasingMesh, 24, PAL.edgeCyan, 0.38);
    engineRoot.add(coreCasingMesh);

    // 5. CONCENTRIC TWIN SPOOLS (N1 Inner Cyan Shaft + N2 Outer Amber Hollow Shaft)
    var spoolGrp = new THREE.Group();
    engineRoot.add(spoolGrp);

    var n1ShaftGroup = new THREE.Group();
    var n1ShaftGeo = new THREE.CylinderGeometry(0.11, 0.11, 4.95, 24);
    n1ShaftGeo.rotateZ(Math.PI / 2);
    var n1ShaftMesh = new THREE.Mesh(n1ShaftGeo, makeCadMat(PAL.n1Shaft, {
      emissive: 0x0891B2, emissiveIntensity: 0.35, roughness: 0.32, metalness: 0.65
    }));
    n1ShaftMesh.position.x = 0.20;
    addEdges(n1ShaftMesh, 24, PAL.edgeDark, 0.45);
    n1ShaftGroup.add(n1ShaftMesh);
    spoolGrp.add(n1ShaftGroup);

    var n2ShaftGroup = new THREE.Group();
    var n2ShaftGeo = new THREE.CylinderGeometry(0.21, 0.21, 2.35, 24, 1, true);
    n2ShaftGeo.rotateZ(Math.PI / 2);
    var n2ShaftMesh = new THREE.Mesh(n2ShaftGeo, makeCadMat(PAL.n2Shaft, {
      side: THREE.DoubleSide,
      emissive: 0xB45309, emissiveIntensity: 0.32, roughness: 0.34, metalness: 0.62
    }));
    n2ShaftMesh.position.x = 0.38;
    addEdges(n2ShaftMesh, 24, PAL.edgeDark, 0.45);
    n2ShaftGroup.add(n2ShaftMesh);
    spoolGrp.add(n2ShaftGroup);

    // 6. ANNULAR COMBUSTOR + 18 FUEL NOZZLES + FLAME TORUS
    var combGrp = new THREE.Group();
    engineRoot.add(combGrp);
    var combMat = makeCadMat(PAL.combustor, {
      side: THREE.DoubleSide,
      clippingPlanes: [coreClip],
      emissive: 0xEA580C,
      emissiveIntensity: 0.42,
      roughness: 0.44
    });
    var combOuterGeo = new THREE.CylinderGeometry(0.68, 0.64, 0.72, 32, 1, true);
    combOuterGeo.rotateZ(Math.PI / 2);
    var combOuter = new THREE.Mesh(combOuterGeo, combMat);
    combOuter.position.x = 0.96;
    addEdges(combOuter, 24, PAL.edgeDark, 0.5);
    combGrp.add(combOuter);

    var flameMat = new THREE.MeshStandardMaterial({
      color: 0xFBBF24,
      emissive: 0xFF5722,
      emissiveIntensity: 1.35,
      roughness: 0.3,
      transparent: true,
      opacity: 0.88
    });
    var flameTorus = new THREE.Mesh(new THREE.TorusGeometry(0.49, 0.11, 14, 32), flameMat);
    flameTorus.rotation.y = Math.PI / 2;
    flameTorus.position.x = 0.98;
    combGrp.add(flameTorus);

    // 18 Fuel Swirl Nozzles
    var nozGeo = new THREE.ConeGeometry(0.045, 0.16, 10);
    nozGeo.rotateZ(-Math.PI / 2);
    var nozMat = makeCadMat(0xFDE047, { emissive: 0xD97706, emissiveIntensity: 0.5 });
    for (var nz = 0; nz < 18; nz++) {
      var na = (nz / 18) * Math.PI * 2;
      var nm = new THREE.Mesh(nozGeo, nozMat);
      nm.position.set(0.66, Math.cos(na) * 0.49, Math.sin(na) * 0.49);
      combGrp.add(nm);
    }

    // 7. HP TURBINE (2-stage HPT, N2 Spool)
    var hptGrp = new THREE.Group();
    engineRoot.add(hptGrp);
    var hptMat = makeCadMat(PAL.hpt, { emissive: 0x991B1B, emissiveIntensity: 0.25, roughness: 0.42 });
    var hptStages = [];
    for (var t1 = 0; t1 < 2; t1++) {
      var hs = buildRotorStage({
        x: 1.48 + t1 * 0.19,
        hubR: 0.39,
        hubLen: 0.13,
        bladeLen: 0.27 + t1 * 0.03,
        chordRoot: 0.10,
        chordTip: 0.085,
        thick: 0.018,
        numBlades: 24,
        hubMat: hptMat,
        bladeMat: hptMat,
        addBladeEdges: true,
        edgeColor: PAL.edgeDark
      });
      hptGrp.add(hs);
      hptStages.push(hs);
    }

    // 8. LP TURBINE (5-stage LPT, N1 Spool)
    var lptGrp = new THREE.Group();
    engineRoot.add(lptGrp);
    var lptMat = makeCadMat(PAL.lpt, { emissive: 0xA16207, emissiveIntensity: 0.18, roughness: 0.44 });
    var lptStages = [];
    for (var t2 = 0; t2 < 5; t2++) {
      var ls = buildRotorStage({
        x: 1.94 + t2 * 0.18,
        hubR: 0.36 - t2 * 0.012,
        hubLen: 0.13,
        bladeLen: 0.34 + t2 * 0.045,
        chordRoot: 0.105,
        chordTip: 0.085,
        thick: 0.017,
        numBlades: 26,
        hubMat: lptMat,
        bladeMat: lptMat,
        addBladeEdges: false,
        edgeColor: PAL.edgeDark
      });
      lptGrp.add(ls);
      lptStages.push(ls);
    }

    // 9. CHEVRON EXHAUST MIXER & CORE PLUG
    var exhGrp = new THREE.Group();
    engineRoot.add(exhGrp);
    var plugPts = [
      new THREE.Vector2(0.32, 2.82),
      new THREE.Vector2(0.24, 3.25),
      new THREE.Vector2(0.08, 3.68),
      new THREE.Vector2(0.001, 3.82)
    ];
    var plugGeo = new THREE.LatheGeometry(plugPts, 28);
    plugGeo.rotateZ(-Math.PI / 2);
    var plugMesh = new THREE.Mesh(plugGeo, makeCadMat(PAL.duct, { metalness: 0.52 }));
    addEdges(plugMesh, 24, PAL.edgeCyan, 0.45);
    exhGrp.add(plugMesh);

    var chevMat = makeCadMat(PAL.chevron, { side: THREE.DoubleSide, roughness: 0.42 });
    var chevGeo = new THREE.ConeGeometry(0.20, 0.48, 3);
    chevGeo.rotateZ(-Math.PI / 2);
    for (var ch = 0; ch < 16; ch++) {
      var ca = (ch / 16) * Math.PI * 2;
      var cm = new THREE.Mesh(chevGeo, chevMat);
      cm.position.set(2.92, Math.cos(ca) * 0.88, Math.sin(ca) * 0.88);
      cm.rotation.x = ca;
      addEdges(cm, 26, PAL.edgeCyan, 0.42);
      exhGrp.add(cm);
    }

    // 10. THRUST REVERSER TRANSLATING COWL & CASCADE VANES
    var revGrp = new THREE.Group();
    engineRoot.add(revGrp);
    var revMat = makeCadMat(PAL.reverser, {
      side: THREE.DoubleSide,
      clippingPlanes: [nacelleClip],
      transparent: true,
      opacity: 0.90
    });
    var revCowlGeo = new THREE.CylinderGeometry(1.46, 1.32, 0.85, 36, 1, true);
    revCowlGeo.rotateZ(Math.PI / 2);
    var revCowl = new THREE.Mesh(revCowlGeo, revMat);
    revCowl.position.x = 1.45;
    addEdges(revCowl, 24, PAL.edgeCyan, 0.5);
    revGrp.add(revCowl);

    var cascadeRing = new THREE.Group();
    var vaneGeo = new THREE.BoxGeometry(0.18, 0.22, 0.04);
    var vaneMat = makeCadMat(0x22D3EE, { emissive: 0x0284C7, emissiveIntensity: 0.25 });
    for (var v = 0; v < 20; v++) {
      var va = (v / 20) * Math.PI * 2;
      var vm = new THREE.Mesh(vaneGeo, vaneMat);
      vm.position.set(1.25, Math.cos(va) * 1.42, Math.sin(va) * 1.42);
      vm.rotation.x = va;
      vm.rotation.z = 0.45;
      cascadeRing.add(vm);
    }
    revGrp.add(cascadeRing);

    // 11. INSTANCEDMESH PARTICLES (200 Cold Bypass + 120 Hot Core)
    var BYPASS_N = 200;
    var CORE_N = 120;
    var pGeo = new THREE.BoxGeometry(0.24, 0.028, 0.028);
    var bypassInst = new THREE.InstancedMesh(pGeo, new THREE.MeshBasicMaterial({
      color: 0x38BDF8, transparent: true, opacity: 0.78
    }), BYPASS_N);
    var coreInst = new THREE.InstancedMesh(pGeo, new THREE.MeshBasicMaterial({
      color: 0xFFFFFF, transparent: true, opacity: 0.92
    }), CORE_N);
    scene.add(bypassInst);
    scene.add(coreInst);

    var bpSeeds = [];
    for (var bi = 0; bi < BYPASS_N; bi++) {
      bpSeeds.push({
        phase: (bi / BYPASS_N),
        ang: (bi * 2.39996) % (Math.PI * 2),
        rad: 0.88 + ((bi * 17) % 100) / 100 * 0.46
      });
    }
    var crSeeds = [];
    for (var ci = 0; ci < CORE_N; ci++) {
      crSeeds.push({
        phase: (ci / CORE_N),
        ang: (ci * 2.39996) % (Math.PI * 2),
        rad: 0.26 + ((ci * 23) % 100) / 100 * 0.28
      });
    }

    // 12. GSAP MASTER TIMELINE (Deterministic .seek(t))
    var animState = {
      az: -42, el: 18, dist: 16.5, fov: 42,
      tx: 0, ty: 0.1, tz: 0,
      clipZ: 2.8, coreClipZ: 2.2,
      nacelleAlpha: 0.94, coreAlpha: 0.85,
      fanExplode: 0.0,
      fullExplode: 0.0,
      reverser: 0.0,
      combGlow: 0.65
    };

    var tl = gsap.timeline({ paused: true });
    // Scene 1 (0..3.75): Sweep cutaway open
    tl.to(animState, { clipZ: 0.05, coreClipZ: 0.05, az: -18, el: 14, dist: 15.2, duration: 3.75, ease: 'power2.inOut' }, 0);
    // Scene 2 (3.75..7.50): 11:1 Bypass split
    tl.to(animState, { az: 12, el: 10, dist: 14.8, tx: 0.1, duration: 3.75, ease: 'power2.inOut' }, 3.75);
    // Scene 3 (7.50..13.125): Exploded Fan & Spinner
    tl.to(animState, { az: -34, el: 16, dist: 11.4, tx: -2.2, fov: 38, fanExplode: 1.0, duration: 2.2, ease: 'expo.out' }, 7.50);
    tl.to(animState, { fanExplode: 0.0, duration: 1.2, ease: 'power2.inOut' }, 11.8);
    // Scene 4 (13.125..16.875): Axial Compressors
    tl.to(animState, { az: -8, el: 18, dist: 9.8, tx: -0.7, fov: 36, coreClipZ: -0.15, nacelleAlpha: 0.35, duration: 1.8, ease: 'power2.inOut' }, 13.125);
    // Scene 5 (16.875..22.50): Concentric Twin Spools
    tl.to(animState, { az: 28, el: 22, dist: 10.6, tx: 0.2, nacelleAlpha: 0.12, coreAlpha: 0.14, duration: 1.8, ease: 'power2.inOut' }, 16.875);
    // Scene 6 (22.50..28.125): Annular Combustor
    tl.to(animState, { az: -22, el: 16, dist: 9.4, tx: 0.85, coreAlpha: 0.25, combGlow: 1.6, duration: 1.8, ease: 'power2.inOut' }, 22.50);
    // Scene 7 (28.125..31.875): HPT
    tl.to(animState, { az: 18, el: 14, dist: 9.2, tx: 1.55, combGlow: 1.1, duration: 1.6, ease: 'power2.inOut' }, 28.125);
    // Scene 8 (31.875..35.625): LPT
    tl.to(animState, { az: 42, el: 16, dist: 9.8, tx: 2.15, duration: 1.6, ease: 'power2.inOut' }, 31.875);
    // Scene 9 (35.625..41.250): Full Axial Exploded Teardown
    tl.to(animState, { az: -28, el: 20, dist: 18.2, tx: 0.1, fov: 44, fullExplode: 1.0, nacelleAlpha: 0.72, coreAlpha: 0.72, duration: 2.4, ease: 'back.out(1.1)' }, 35.625);
    tl.to(animState, { fullExplode: 0.0, duration: 1.3, ease: 'power2.inOut' }, 39.8);
    // Scene 10 (41.250..46.875): Chevron Exhaust Mixer
    tl.to(animState, { az: 158, el: 18, dist: 10.6, tx: 2.2, fov: 38, nacelleAlpha: 0.90, coreAlpha: 0.85, duration: 2.0, ease: 'power2.inOut' }, 41.250);
    // Scene 11 (46.875..52.500): Thrust Reverser Cascades
    tl.to(animState, { az: -36, el: 15, dist: 13.6, tx: 0.0, fov: 40, reverser: 1.0, duration: 2.0, ease: 'power2.inOut' }, 46.875);
    tl.to(animState, { reverser: 0.0, duration: 1.1, ease: 'power2.inOut' }, 51.2);
    // Scene 12 (52.500..56.250): Max Takeoff Power
    tl.to(animState, { az: -12, el: 12, dist: 14.8, tx: 0.0, fov: 42, combGlow: 1.8, duration: 1.8, ease: 'power2.inOut' }, 52.500);
    // Scene 13 (56.250..60.000): Resolved Finale
    tl.to(animState, { az: -26, el: 16, dist: 15.6, tx: 0.0, fov: 42, combGlow: 0.8, clipZ: 0.08, duration: 2.2, ease: 'power2.out' }, 56.250);

    return {
      scene: scene,
      cam: cam,
      gridTex: gridTex,
      nacelleClip: nacelleClip,
      coreClip: coreClip,
      nacelleMat: nacelleMat,
      coreCasingMat: coreCasingMat,
      revMat: revMat,
      flameMat: flameMat,
      engineRoot: engineRoot,
      nacelleGrp: nacelleGrp,
      fanGrp: fanGrp,
      spinnerGroup: spinnerGroup,
      fanRotor: fanRotor,
      lpcGrp: lpcGrp,
      lpcStages: lpcStages,
      hpcGrp: hpcGrp,
      hpcStages: hpcStages,
      spoolGrp: spoolGrp,
      n1ShaftGroup: n1ShaftGroup,
      n2ShaftGroup: n2ShaftGroup,
      combGrp: combGrp,
      hptGrp: hptGrp,
      hptStages: hptStages,
      lptGrp: lptGrp,
      lptStages: lptStages,
      exhGrp: exhGrp,
      revGrp: revGrp,
      revCowl: revCowl,
      cascadeRing: cascadeRing,
      bypassInst: bypassInst,
      coreInst: coreInst,
      bpSeeds: bpSeeds,
      crSeeds: crSeeds,
      animState: animState,
      tl: tl
    };
  }

  function getSceneAt(t) {
    for (var i = 0; i < SCENES.length; i++) {
      if (t >= SCENES[i].start && t < SCENES[i].end) return SCENES[i];
    }
    return SCENES[SCENES.length - 1];
  }

  function isMotionBlur(t) {
    for (var i = 0; i < SCORE.length; i++) {
      if (SCORE[i].motionBlur && Math.abs(t - SCORE[i].t) < 0.032) return true;
    }
    return false;
  }

  window.Stage3DApp = function Stage3DApp(props) {
    var t = Math.max(0, Math.min(DURATION, props.timeSec || 0));
    var mountRef = React.useRef(null);
    var engRef = React.useRef(null);
    var compRef = React.useRef(null);
    var _hud = React.useState({ callouts: [] });
    var hud = _hud[0];
    var setHud = _hud[1];

    React.useEffect(function () {
      var el = mountRef.current;
      if (!el) return;
      var ren = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
      ren.setPixelRatio(1);
      ren.setSize(1080, 1920);
      ren.outputColorSpace = THREE.SRGBColorSpace;
      ren.localClippingEnabled = true;
      el.innerHTML = '';
      el.appendChild(ren.domElement);

      var eng = createEngineScene();
      engRef.current = eng;

      var P = window.THREE_POST;
      var composer = new P.EffectComposer(ren);
      composer.addPass(new P.RenderPass(eng.scene, eng.cam));
      var bloom = new P.UnrealBloomPass(new THREE.Vector2(1080, 1920), 0.26, 0.42, 0.78);
      composer.addPass(bloom);
      var smaa = new P.SMAAPass(1080, 1920);
      composer.addPass(smaa);
      var outPass = new P.OutputPass();
      composer.addPass(outPass);
      compRef.current = { ren: ren, composer: composer };

      return function () {
        composer.dispose();
        ren.dispose();
      };
    }, []);

    React.useEffect(function () {
      var eng = engRef.current;
      var comp = compRef.current;
      if (!eng || !comp) return;

      // 1. Seek GSAP master timeline deterministically
      eng.tl.seek(t, false);
      var st = eng.animState;
      var kin = getKinematics(t);

      // 2. Apply Clipping Planes & Material Opacities
      eng.nacelleClip.constant = st.clipZ;
      eng.coreClip.constant = st.coreClipZ;
      eng.nacelleMat.opacity = st.nacelleAlpha;
      eng.revMat.opacity = st.nacelleAlpha;
      eng.coreCasingMat.opacity = st.coreAlpha;
      eng.flameMat.emissiveIntensity = 0.8 + st.combGlow * 0.7;

      // 3. Apply GSAP-choreographed Exploded Assemblies
      eng.spinnerGroup.position.x = -st.fanExplode * 1.45 - st.fullExplode * 1.85;
      eng.fanGrp.position.x = -st.fullExplode * 1.45;
      eng.fanRotor.position.x = -2.10 - st.fanExplode * 0.55;
      eng.nacelleGrp.position.x = -st.fanExplode * 0.35 - st.fullExplode * 0.90;
      eng.lpcGrp.position.x = -st.fullExplode * 0.75;
      eng.hpcGrp.position.x = -st.fullExplode * 0.25;
      eng.combGrp.position.x = st.fullExplode * 0.45;
      eng.hptGrp.position.x = st.fullExplode * 1.05;
      eng.lptGrp.position.x = st.fullExplode * 1.70;
      eng.exhGrp.position.x = st.fullExplode * 2.35;

      // Thrust reverser cowl translation & cascade reveal
      eng.revCowl.position.x = 1.45 + st.reverser * 0.72;
      eng.cascadeRing.scale.setScalar(0.82 + 0.18 * st.reverser);
      eng.cascadeRing.visible = st.reverser > 0.05;

      // 4. Spin Concentric N1 & N2 Spools (Wrapped Groups around X-axis)
      eng.spinnerGroup.rotation.x = kin.ph1;
      eng.fanRotor.rotation.x = kin.ph1;
      eng.n1ShaftGroup.rotation.x = kin.ph1;
      for (var i = 0; i < eng.lpcStages.length; i++) eng.lpcStages[i].rotation.x = kin.ph1;
      for (var j = 0; j < eng.lptStages.length; j++) eng.lptStages[j].rotation.x = kin.ph1;

      eng.n2ShaftGroup.rotation.x = kin.ph2;
      for (var k = 0; k < eng.hpcStages.length; k++) eng.hpcStages[k].rotation.x = kin.ph2;
      for (var m = 0; m < eng.hptStages.length; m++) eng.hptStages[m].rotation.x = kin.ph2;

      // 5. Scroll Blueprint Grid subtly with airflow
      eng.gridTex.offset.x = (t * 0.18) % 1.0;

      // 6. Update InstancedMesh Airflow & Core Gas Particles
      var dummy = new THREE.Object3D();
      var col = new THREE.Color();
      for (var bi = 0; bi < eng.bpSeeds.length; bi++) {
        var bs = eng.bpSeeds[bi];
        var prog = (bs.phase + t * (0.45 + 0.35 * kin.throttle)) % 1.0;
        var px = -3.9 + prog * 7.2;
        var py = Math.cos(bs.ang + prog * 0.4) * bs.rad;
        var pz = Math.sin(bs.ang + prog * 0.4) * bs.rad;
        // Redirect bypass flow forward/outward during thrust reverser deployment
        if (st.reverser > 0.25 && px > 0.4) {
          var revP = (px - 0.4) / 2.9;
          px = 1.2 - revP * 1.4 * st.reverser;
          py *= 1.0 + revP * 0.55 * st.reverser;
          pz *= 1.0 + revP * 0.55 * st.reverser;
        }
        dummy.position.set(px, py, pz);
        dummy.scale.set(0.8 + kin.throttle * 0.8, 1, 1);
        dummy.updateMatrix();
        eng.bypassInst.setMatrixAt(bi, dummy.matrix);
      }
      eng.bypassInst.instanceMatrix.needsUpdate = true;

      for (var ci = 0; ci < eng.crSeeds.length; ci++) {
        var cs = eng.crSeeds[ci];
        var cp = (cs.phase + t * (0.65 + 0.55 * kin.throttle)) % 1.0;
        var cx = -2.6 + cp * 6.8;
        var cy = Math.cos(cs.ang + cp * 1.2) * cs.rad;
        var cz = Math.sin(cs.ang + cp * 1.2) * cs.rad;
        dummy.position.set(cx, cy, cz);
        dummy.scale.set(1.0 + cp * 1.2, 1, 1);
        dummy.updateMatrix();
        eng.coreInst.setMatrixAt(ci, dummy.matrix);

        if (cx < -0.5) col.setHex(0x38BDF8);
        else if (cx < 0.65) col.setHex(0x60A5FA);
        else if (cx < 1.45) col.setHex(0xFF5722);
        else col.setHex(0xFBBF24);
        eng.coreInst.setColorAt(ci, col);
      }
      eng.coreInst.instanceMatrix.needsUpdate = true;
      if (eng.coreInst.instanceColor) eng.coreInst.instanceColor.needsUpdate = true;

      // 7. Camera Rig Interpolation
      var azR = st.az * Math.PI / 180;
      var elR = st.el * Math.PI / 180;
      eng.cam.fov = st.fov;
      eng.cam.updateProjectionMatrix();
      eng.cam.position.set(
        st.tx + st.dist * Math.cos(elR) * Math.sin(azR),
        st.ty + st.dist * Math.sin(elR),
        st.tz + st.dist * Math.cos(elR) * Math.cos(azR)
      );
      eng.cam.lookAt(st.tx, st.ty, st.tz);
      eng.scene.updateMatrixWorld(true);

      // 8. Render via EffectComposer (UnrealBloom + SMAA)
      comp.composer.render();

      // 9. Project 3D CAD Callout Leaders to 2D Screen Coordinates (Safe Zone y=380..1460)
      var sc = getSceneAt(t);
      var anchors = [];
      if (sc.id <= 2 || sc.id >= 12) {
        anchors = [
          { label: 'SWEPT FAN', p: [-2.1, 1.05, 0.2] },
          { label: 'HP COMPRESSOR', p: [-0.2, 0.72, 0.1] },
          { label: 'COMBUSTOR', p: [0.96, 0.68, 0.1] },
          { label: 'CHEVRON NOZZLE', p: [2.9, 0.85, 0.1] }
        ];
      } else if (sc.id === 3) {
        anchors = [
          { label: 'SPINNER CONE', p: [-2.8 - st.fanExplode * 1.4, 0.35, 0] },
          { label: '18X FAN BLADES', p: [-2.1 - st.fanExplode * 0.55, 1.15, 0] }
        ];
      } else if (sc.id === 4) {
        anchors = [
          { label: '3-STAGE LPC', p: [-1.2, 0.65, 0] },
          { label: '10-STAGE HPC', p: [-0.1, 0.62, 0] }
        ];
      } else if (sc.id === 5) {
        anchors = [
          { label: 'N1 INNER SHAFT', p: [-0.9, 0.12, 0] },
          { label: 'N2 OUTER SHAFT', p: [0.45, 0.24, 0] }
        ];
      } else if (sc.id === 6) {
        anchors = [
          { label: '18X FUEL NOZZLES', p: [0.66, 0.55, 0] },
          { label: 'ANNULAR FLAME', p: [1.05, -0.52, 0] }
        ];
      } else if (sc.id === 7 || sc.id === 8) {
        anchors = [
          { label: '2-STAGE HPT', p: [1.55, 0.65, 0] },
          { label: '5-STAGE LPT', p: [2.35, 0.72, 0] }
        ];
      } else if (sc.id === 9) {
        anchors = [
          { label: 'FAN MODULE', p: [-3.4, 1.1, 0] },
          { label: 'CORE HPC', p: [-0.3, 0.65, 0] },
          { label: 'TURBINE SECTION', p: [3.2, 0.75, 0] }
        ];
      } else if (sc.id === 10) {
        anchors = [
          { label: 'CHEVRON MIXER', p: [2.9, 0.88, 0] },
          { label: 'CORE PLUG', p: [3.4, 0.22, 0] }
        ];
      } else if (sc.id === 11) {
        anchors = [
          { label: 'TRANSLATING COWL', p: [1.45 + st.reverser * 0.7, 1.38, 0] },
          { label: 'CASCADE VANES', p: [1.25, -1.42, 0] }
        ];
      }

      var projected = [];
      for (var a = 0; a < anchors.length; a++) {
        var v = new THREE.Vector3(anchors[a].p[0], anchors[a].p[1], anchors[a].p[2]).project(eng.cam);
        var sx = (v.x * 0.5 + 0.5) * 1080;
        var sy = (-v.y * 0.5 + 0.5) * 1920;
        if (sx > 60 && sx < 1020 && sy > 360 && sy < 1460) {
          var bx = Math.max(48, Math.min(820, sx + (sx < 540 ? -190 : 40)));
          var by = Math.max(380, Math.min(1410, sy - 42));
          projected.push({ label: anchors[a].label, sx: sx, sy: sy, bx: bx, by: by });
        }
      }
      // Pairwise vertical de-overlap
      projected.sort(function (p1, p2) { return p1.by - p2.by; });
      for (var pIdx = 1; pIdx < projected.length; pIdx++) {
        if (Math.abs(projected[pIdx].by - projected[pIdx - 1].by) < 52) {
          projected[pIdx].by = Math.min(1420, projected[pIdx - 1].by + 54);
        }
      }
      setHud({ callouts: projected });
    }, [t]);

    var sc = getSceneAt(t);
    var kin = getKinematics(t);
    var blurOn = isMotionBlur(t);

    // Dynamic right-side meter value
    var meterVal = kin.thrust;
    if (sc.meterLabel === 'BYPASS') meterVal = 11.0;
    else if (sc.meterLabel === 'N1 RPM') meterVal = kin.n1Rpm;
    else if (sc.meterLabel === 'OPR') meterVal = kin.opr;
    else if (sc.meterLabel === 'N2 RPM') meterVal = kin.n2Rpm;
    else if (sc.meterLabel === 'TEMP') meterVal = kin.tit;
    else if (sc.meterLabel === 'HPT') meterVal = Number((38.4 * kin.throttle).toFixed(1));
    else if (sc.meterLabel === 'LPT') meterVal = Number((46.2 * kin.throttle).toFixed(1));
    else if (sc.meterLabel === 'STAGES') meterVal = 20;
    else if (sc.meterLabel === 'EXH VEL') meterVal = Math.round(540 * kin.throttle);
    else if (sc.meterLabel === 'REV') meterVal = Math.round(58 * kin.throttle);
    var meterPct = Math.max(4, Math.min(100, (meterVal / (sc.meterMax || 100)) * 100));

    return e('div', {
      style: {
        position: 'relative', width: '1080px', height: '1920px', overflow: 'hidden',
        background: '#0B1220', fontFamily: '"Inter", "Segoe UI", sans-serif'
      }
    },
      // WebGL Mount (motion blur only on 3D canvas, never on HUD text)
      e('div', {
        ref: mountRef,
        style: { position: 'absolute', inset: 0, filter: blurOn ? 'blur(2.4px)' : 'none' }
      }),

      // SVG Leader Lines for 3D Callouts
      e('svg', {
        width: 1080, height: 1920,
        style: { position: 'absolute', inset: 0, pointerEvents: 'none' }
      },
        hud.callouts.map(function (co, idx) {
          return e('g', { key: idx },
            e('line', {
              x1: co.sx, y1: co.sy, x2: co.bx + 90, y2: co.by + 16,
              stroke: '#38BDF8', strokeWidth: 2, strokeDasharray: '5 3'
            }),
            e('circle', { cx: co.sx, cy: co.sy, r: 5, fill: '#F59E0B', stroke: '#0B1220', strokeWidth: 2 })
          );
        })
      ),

      // 3D Callout Pills
      hud.callouts.map(function (co, idx) {
        return e('div', {
          key: idx,
          style: {
            position: 'absolute', left: co.bx + 'px', top: co.by + 'px',
            background: 'rgba(11, 18, 32, 0.90)', border: '1.5px solid #38BDF8',
            color: '#E0F2FE', padding: '6px 12px', fontSize: '15px',
            fontWeight: 700, fontFamily: 'monospace', letterSpacing: '0.06em',
            borderRadius: '4px', pointerEvents: 'none', whiteSpace: 'nowrap'
          }
        }, co.label);
      }),

      // Top-Left System Status Badge (NO slow-mo badge)
      e('div', {
        style: {
          position: 'absolute', top: '42px', left: '44px',
          background: 'rgba(11, 18, 32, 0.88)', border: '1.5px solid rgba(56, 189, 248, 0.6)',
          padding: '8px 14px', borderRadius: '4px', fontFamily: 'monospace',
          fontSize: '15px', fontWeight: 700, color: '#38BDF8', letterSpacing: '0.08em'
        }
      }, sc.isEnding ? 'SYSTEM LOCKED • BRAYTON CYCLE VERIFIED' : 'CFM-CLASS TURBOFAN • BLUEPRINT CAD 3D'),

      // Top-Center Headline Box (top <= 340px)
      e('div', {
        style: {
          position: 'absolute', top: '104px', left: '50%', transform: 'translateX(-50%)',
          width: '940px', textAlign: 'center', pointerEvents: 'none'
        }
      },
        e('div', {
          style: {
            display: 'inline-block', background: '#0B1220', border: '2px solid #38BDF8',
            padding: '16px 32px', borderRadius: '6px', boxShadow: '0 8px 32px rgba(0,0,0,0.55)'
          }
        },
          e('div', {
            style: {
              fontSize: '44px', fontWeight: 900, letterSpacing: '0.04em',
              lineHeight: 1.05, color: '#F8FAFC', textTransform: 'uppercase'
            }
          },
            sc.headline.map(function (w, wi) {
              return e('span', {
                key: wi,
                style: { color: wi === sc.accentIdx ? '#38BDF8' : '#F8FAFC', marginRight: wi < 2 ? '14px' : 0 }
              }, w);
            })
          )
        ),
        e('div', {
          style: {
            marginTop: '10px', display: 'inline-block', background: 'rgba(11, 18, 32, 0.90)',
            border: '1px solid rgba(56, 189, 248, 0.45)', padding: '6px 18px', borderRadius: '4px',
            fontFamily: 'monospace', fontSize: '16px', fontWeight: 700, color: '#CBD5E1', letterSpacing: '0.07em'
          }
        }, sc.sub)
      ),

      // Right-Side Vertical Force/Telemetry Gauge
      e('div', {
        style: {
          position: 'absolute', right: '34px', top: '480px', height: '420px', width: '58px',
          background: 'rgba(11, 18, 32, 0.85)', border: '1.5px solid rgba(56, 189, 248, 0.5)',
          borderRadius: '6px', padding: '10px 8px', display: 'flex', flexDirection: 'column',
          alignItems: 'center', justifyContent: 'space-between'
        }
      },
        e('div', { style: { fontFamily: 'monospace', fontSize: '12px', fontWeight: 800, color: '#38BDF8' } }, sc.meterLabel),
        e('div', {
          style: {
            position: 'relative', width: '16px', height: '300px',
            background: '#1E293B', borderRadius: '3px', overflow: 'hidden'
          }
        },
          e('div', {
            style: {
              position: 'absolute', bottom: 0, left: 0, right: 0,
              height: meterPct + '%',
              background: 'linear-gradient(180deg, #F59E0B 0%, #38BDF8 100%)'
            }
          })
        ),
        e('div', {
          style: {
            fontFamily: 'monospace', fontSize: '13px', fontWeight: 800,
            color: '#F8FAFC', fontVariantNumeric: 'tabular-nums'
          }
        }, meterVal + sc.meterUnit)
      ),

      // Bottom Dual Telemetry Boxes (bottom >= 1520px)
      e('div', {
        style: {
          position: 'absolute', bottom: '56px', left: '44px', right: '44px',
          display: 'flex', justifyContent: 'space-between', gap: '20px', pointerEvents: 'none'
        }
      },
        e('div', {
          style: {
            flex: 1, background: 'rgba(11, 18, 32, 0.92)', border: '1.5px solid rgba(56, 189, 248, 0.55)',
            borderRadius: '6px', padding: '18px 22px', fontFamily: 'monospace', fontVariantNumeric: 'tabular-nums'
          }
        },
          e('div', { style: { fontSize: '14px', color: '#38BDF8', fontWeight: 800, marginBottom: '8px' } }, 'SPOOL KINEMATICS (4.28:1)'),
          e('div', { style: { display: 'flex', justifyContent: 'space-between', fontSize: '20px', fontWeight: 800, color: '#F8FAFC' } },
            e('span', null, 'N1 LP: ' + kin.n1Rpm + ' RPM'),
            e('span', { style: { color: '#FBBF24' } }, 'N2 HP: ' + kin.n2Rpm + ' RPM')
          )
        ),
        e('div', {
          style: {
            flex: 1, background: 'rgba(11, 18, 32, 0.92)', border: '1.5px solid rgba(56, 189, 248, 0.55)',
            borderRadius: '6px', padding: '18px 22px', fontFamily: 'monospace', fontVariantNumeric: 'tabular-nums'
          }
        },
          e('div', { style: { fontSize: '14px', color: '#38BDF8', fontWeight: 800, marginBottom: '8px' } }, 'THERMODYNAMIC STATE'),
          e('div', { style: { display: 'flex', justifyContent: 'space-between', fontSize: '20px', fontWeight: 800, color: '#F8FAFC' } },
            e('span', null, 'OPR: ' + kin.opr + ':1'),
            e('span', { style: { color: '#F97316' } }, 'TIT: ' + kin.tit + ' K')
          )
        )
      )
    );
  };
})();
