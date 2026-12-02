/**
 * SpaceX Raptor (Full-Flow Staged Combustion) — Three.js r158 3D Explainer & HUD
 * Deterministic time-driven stage: window.Stage3DApp({ timeSec })
 * Style: Studio PBR + Bloom/SMAA (#181B22 / #222630 grid, MeshStandardMaterial + EffectComposer)
 */
'use strict';

(function () {
  const e = React.createElement;
  const { useEffect, useRef } = React;

  // --------------------------------------------------------------------------
  // 1. BEAT-LOCKED SCORE & SCENES (Mirrors spacex_raptor_score.js)
  // --------------------------------------------------------------------------
  const DURATION = 60.0;

  const SCENES = [
    {
      id: 1, name: '01_raptor_silhouette', t0: 0.0, t1: 6.0,
      split: false, cutaway: false, macro: false,
      cam: { fov: 40, dist: 12.2, az0: -0.55, az1: 0.25, el0: 0.16, el1: 0.10, target: [0, -0.35, 0] },
      hud: {
        headline: 'SPACEX RAPTOR ENGINE',
        subtitle: 'FULL-FLOW STAGED COMBUSTION • 300–350 BAR',
        telemetry: [
          { k: 'CHAMBER Pc', v: '350 BAR' },
          { k: 'SL THRUST', v: '2.75 MN' },
          { k: 'ISP (SL)', v: '350 s' },
          { k: 'O/F RATIO', v: '3.6 : 1' },
        ],
      },
      callouts: [],
    },
    {
      id: 2, name: '02_exploded_architecture', t0: 6.0, t1: 12.0,
      split: true, cutaway: false, macro: false,
      cam: { fov: 40, dist: 10.2, az0: 0.30, az1: 0.85, el0: 0.22, el1: 0.14, target: [0, -0.05, 0] },
      hud: {
        headline: 'SIX CORE SUB-ASSEMBLIES',
        subtitle: 'DUAL TURBOPUMPS • DUAL PREBURNERS • CHAMBER • NOZZLE',
        telemetry: [
          { k: 'DRY MASS', v: '1,525 KG' },
          { k: 'TWR', v: '184 : 1' },
          { k: 'HEIGHT', v: '3.1 m' },
          { k: 'BELL EXIT', v: '1.3 m' },
        ],
      },
      callouts: [
        { label: 'LOX TURBOPUMP', world: [-1.00, 1.38, 0] },
        { label: 'CH₄ TURBOPUMP', world: [1.00, 1.38, 0] },
        { label: 'MAIN INJECTOR', world: [0, 0.44, 0.35] },
        { label: 'DE LAVAL BELL', world: [0, -1.25, 0.55] },
      ],
    },
    {
      id: 3, name: '03_cryo_propellant_feed', t0: 12.0, t1: 18.0,
      split: true, cutaway: true, macro: false,
      cam: { fov: 38, dist: 10.0, az0: -0.70, az1: -0.22, el0: 0.24, el1: 0.16, target: [0, 0.55, 0] },
      hud: {
        headline: 'SUBCOOLED CRYO INTAKE',
        subtitle: '100% PROPELLANT THROUGH PREBURNERS • ZERO DUMP',
        telemetry: [
          { k: 'LOX TEMP', v: '72 K' },
          { k: 'LCH₄ TEMP', v: '95 K' },
          { k: 'MASS FLOW', v: '650 KG/S' },
          { k: 'O/F RATIO', v: '3.6 : 1' },
        ],
      },
      callouts: [
        { label: 'SUBCOOLED LOX (72 K)', world: [-0.90, 1.38, 0.22] },
        { label: 'SUBCOOLED LCH₄ (95 K)', world: [0.90, 1.38, 0.22] },
      ],
    },
    {
      id: 4, name: '04_lox_turbopump_macro', t0: 18.0, t1: 24.0,
      split: true, cutaway: true, macro: true,
      cam: { fov: 34, dist: 6.0, az0: -0.38, az1: 0.32, el0: 0.16, el1: 0.08, target: [-0.92, 1.04, 0] },
      hud: {
        headline: 'OXYGEN-RICH TURBOPUMP',
        subtitle: 'SX500 SUPERALLOY • 33,000 RPM • 640 BAR DISCHARGE',
        telemetry: [
          { k: 'SHAFT RPM', v: '33,000' },
          { k: 'SHAFT PWR', v: '48 MW' },
          { k: 'DISCHARGE', v: '640 BAR' },
          { k: 'BLADE PASS', v: '3.85 kHz' },
        ],
      },
      callouts: [
        { label: '7-BLADE IMPELLER', world: [-0.90, 1.24, 0.22] },
        { label: 'SX500 TURBINE', world: [-0.90, 0.90, 0.22] },
      ],
    },
    {
      id: 5, name: '05_ch4_turbopump_macro', t0: 24.0, t1: 30.0,
      split: true, cutaway: true, macro: true,
      cam: { fov: 34, dist: 6.0, az0: 0.42, az1: -0.24, el0: 0.14, el1: 0.20, target: [1.02, 1.04, 0] },
      hud: {
        headline: 'METHANE TURBOPUMP',
        subtitle: 'DUAL-STAGE CENTRIFUGAL • 38,500 RPM • 60 MW SHAFT',
        telemetry: [
          { k: 'SHAFT RPM', v: '38,500' },
          { k: 'SHAFT PWR', v: '60 MW' },
          { k: 'DISCHARGE', v: '680 BAR' },
          { k: 'BLADE PASS', v: '4.49 kHz' },
        ],
      },
      callouts: [
        { label: 'DUAL-STAGE ROTOR', world: [0.90, 1.24, 0.22] },
        { label: '3-SHAFT GEAR TRAIN', world: [1.28, 1.14, 0.22] },
      ],
    },
    {
      id: 6, name: '06_dual_preburners', t0: 30.0, t1: 36.0,
      split: false, cutaway: true, macro: true,
      cam: { fov: 38, dist: 8.8, az0: -0.15, az1: 0.40, el0: 0.12, el1: -0.04, target: [0, 0.72, 0] },
      hud: {
        headline: 'DUAL STAGED PREBURNERS',
        subtitle: 'OX-RICH (800 K) + FUEL-RICH (900 K) • FULL-FLOW',
        telemetry: [
          { k: 'ORP O/F', v: '35 : 1' },
          { k: 'FRP O/F', v: '0.35 : 1' },
          { k: 'PRE-PRESS', v: '580 BAR' },
          { k: 'EXHAUST', v: 'GAS-GAS' },
        ],
      },
      callouts: [
        { label: 'OX-RICH PREBURNER', world: [-0.62, 0.62, 0.22] },
        { label: 'FUEL-RICH PREBURNER', world: [0.62, 0.62, 0.22] },
      ],
    },
    {
      id: 7, name: '07_gas_gas_injector_chamber', t0: 36.0, t1: 42.0,
      split: true, cutaway: true, macro: true,
      cam: { fov: 38, dist: 9.2, az0: 0.20, az1: -0.42, el0: -0.04, el1: 0.10, target: [0, 0.05, 0] },
      hud: {
        headline: 'GAS-GAS MAIN INJECTOR',
        subtitle: 'HOT GOX + GCH₄ MIXING • 99.4% COMBUSTION EFFICIENCY',
        telemetry: [
          { k: 'CHAMBER Pc', v: '350 BAR' },
          { k: 'FLAME TEMP', v: '3,720 K' },
          { k: 'EFFICIENCY', v: '99.4 %' },
          { k: 'IGNITION', v: 'TORCH' },
        ],
      },
      callouts: [
        { label: 'COAXIAL SWIRL PLATE', world: [0, 0.52, 0.34] },
        { label: 'CuCrZr LINER (3,720 K)', world: [0.34, -0.05, 0.25] },
      ],
    },
    {
      id: 8, name: '08_regenerative_cooling', t0: 42.0, t1: 48.0,
      split: true, cutaway: true, macro: true,
      cam: { fov: 40, dist: 9.8, az0: -0.46, az1: 0.20, el0: 0.06, el1: -0.06, target: [0.05, -0.10, 0] },
      hud: {
        headline: 'REGENERATIVE COOLING',
        subtitle: '260 MILLED CuCrZr CHANNELS • 150 MW/m² THROAT FLUX',
        telemetry: [
          { k: 'CHANNELS', v: '260' },
          { k: 'HEAT FLUX', v: '150 MW/m²' },
          { k: 'LCH₄ IN', v: '95 K' },
          { k: 'GCH₄ OUT', v: '410 K' },
        ],
      },
      callouts: [
        { label: '260 CuCrZr CHANNELS', world: [0.38, -0.62, 0.30] },
        { label: 'THROAT COOLING LOOP', world: [-0.28, -0.48, 0.28] },
      ],
    },
    {
      id: 9, name: '09_gimbal_and_nozzle_exhaust', t0: 48.0, t1: 54.0,
      split: false, cutaway: false, macro: false,
      cam: { fov: 40, dist: 12.2, az0: 0.36, az1: -0.36, el0: -0.10, el1: 0.06, target: [0, -0.35, 0] },
      hud: {
        headline: 'DE LAVAL NOZZLE & TVC GIMBAL',
        subtitle: '±15° VECTORING • MACH 3.8 EXHAUST • 3,430 m/s',
        telemetry: [
          { k: 'TVC GIMBAL', v: '±15.0°' },
          { k: 'EXIT MACH', v: '3.8 M' },
          { k: 'EXHAUST Ve', v: '3,430 m/s' },
          { k: 'EXP RATIO', v: '34 : 1' },
        ],
      },
      callouts: [],
    },
    {
      id: 10, name: '10_full_stack_reintegration', t0: 54.0, t1: 60.0,
      split: false, cutaway: false, macro: false,
      cam: { fov: 40, dist: 12.2, az0: -0.35, az1: 0.45, el0: 0.12, el1: 0.18, target: [0, -0.35, 0] },
      hud: {
        headline: 'RAPTOR FULL-FLOW CYCLE',
        subtitle: 'REUSABLE • RAPIDLY THROTTLEABLE • METHALOX',
        telemetry: [
          { k: 'SL THRUST', v: '2.75 MN' },
          { k: 'CHAMBER Pc', v: '350 BAR' },
          { k: 'ISP (SL)', v: '350 s' },
          { k: 'CYCLE', v: 'FFSC' },
        ],
      },
      callouts: [],
    },
  ];

  // Motion-blur trigger timestamps from SCORE[n].t (where motionBlur === true)
  const BLUR_TIMES = [0.0, 1.0, 6.0, 12.0, 18.0, 24.0, 30.0, 36.0, 42.0, 48.0, 54.0, 58.0];

  // --------------------------------------------------------------------------
  // 2. MATH & DETERMINISTIC HELPERS
  // --------------------------------------------------------------------------
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * clamp(t, 0, 1);
  const smoothstep = (t) => {
    const x = clamp(t, 0, 1);
    return x * x * (3 - 2 * x);
  };
  const easeOutCubic = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);

  function getSceneAt(t) {
    for (let i = 0; i < SCENES.length; i++) {
      if (t < SCENES[i].t1 || i === SCENES.length - 1) return { idx: i, scene: SCENES[i] };
    }
    return { idx: 0, scene: SCENES[0] };
  }

  function getMotionBlurAmount(t) {
    for (let i = 0; i < BLUR_TIMES.length; i++) {
      const dt = t - BLUR_TIMES[i];
      if (dt >= 0 && dt < 0.18) {
        return Math.sin((dt / 0.18) * Math.PI);
      }
    }
    return 0;
  }

  // --------------------------------------------------------------------------
  // 3. STUDIO PBR MESH & CAPPED-TUBE FACTORY
  // --------------------------------------------------------------------------
  function addCelMesh(parent, geom, mat, opts = {}) {
    const mesh = new THREE.Mesh(geom, mat);
    mesh.castShadow = !!opts.castShadow;
    mesh.receiveShadow = !!opts.receiveShadow;
    parent.add(mesh);

    if (opts.edgeColor) {
      const edges = new THREE.EdgesGeometry(geom, opts.edgeAngle || 26);
      const lineMat = new THREE.LineBasicMaterial({
        color: opts.edgeColor,
        transparent: true,
        opacity: opts.edgeOpacity != null ? opts.edgeOpacity : 0.35,
        clippingPlanes: mat.clippingPlanes || null,
      });
      const lines = new THREE.LineSegments(edges, lineMat);
      mesh.add(lines);
    }
    return mesh;
  }

  function addCappedTube(parent, curve, tubularSegs, radius, radialSegs, mat, edgeColor) {
    const tubeGeom = new THREE.TubeGeometry(curve, tubularSegs, radius, radialSegs, false);
    const tubeMesh = addCelMesh(parent, tubeGeom, mat, { edgeColor });
    const capGeom = new THREE.CylinderGeometry(radius * 1.18, radius * 1.18, 0.036, radialSegs);
    const up = new THREE.Vector3(0, 1, 0);
    [0, 1].forEach((u) => {
      const cap = new THREE.Mesh(capGeom, mat);
      cap.position.copy(curve.getPoint(u));
      const tan = curve.getTangent(u).normalize();
      cap.quaternion.setFromUnitVectors(up, tan);
      parent.add(cap);
    });
    return tubeMesh;
  }

  // --------------------------------------------------------------------------
  // 4. PROCEDURAL MECHANICAL GEOMETRY BUILDERS
  // --------------------------------------------------------------------------
  // Involute-style spur gear centered on Z axis (spin via .rotation.z!)
  function createSpurGearGeometry(teeth, pitchRadius, thickness) {
    const shape = new THREE.Shape();
    const addendum = pitchRadius * 0.12;
    const dedendum = pitchRadius * 0.14;
    const outerR = pitchRadius + addendum;
    const rootR = pitchRadius - dedendum;
    const step = (Math.PI * 2) / teeth;

    for (let i = 0; i < teeth; i++) {
      const a0 = i * step;
      const a1 = a0 + step * 0.18;
      const a2 = a0 + step * 0.30;
      const a3 = a0 + step * 0.52;
      const a4 = a0 + step * 0.64;
      const p0x = Math.cos(a0) * rootR, p0y = Math.sin(a0) * rootR;
      if (i === 0) shape.moveTo(p0x, p0y);
      else shape.lineTo(p0x, p0y);
      shape.lineTo(Math.cos(a1) * rootR, Math.sin(a1) * rootR);
      shape.lineTo(Math.cos(a2) * outerR, Math.sin(a2) * outerR);
      shape.lineTo(Math.cos(a3) * outerR, Math.sin(a3) * outerR);
      shape.lineTo(Math.cos(a4) * rootR, Math.sin(a4) * rootR);
    }
    shape.closePath();

    const hole = new THREE.Path();
    hole.absarc(0, 0, pitchRadius * 0.28, 0, Math.PI * 2, true);
    shape.holes.push(hole);

    const geom = new THREE.ExtrudeGeometry(shape, {
      depth: thickness,
      bevelEnabled: true,
      bevelThickness: 0.005,
      bevelSize: 0.005,
      bevelSegments: 2,
    });
    geom.translate(0, 0, -thickness * 0.5);
    return geom;
  }

  // 7-blade centrifugal impeller centered on Z axis (spin via .rotation.z)
  function createImpellerGroup(radius, depth, bladeCount, mat, edgeColor) {
    const grp = new THREE.Group();
    const hubGeom = new THREE.CylinderGeometry(radius * 0.32, radius * 0.42, depth * 1.15, 24);
    hubGeom.rotateX(Math.PI / 2);
    addCelMesh(grp, hubGeom, mat, { outlineScale: 1.04, edgeColor });

    const discGeom = new THREE.CylinderGeometry(radius, radius, depth * 0.24, 28);
    discGeom.rotateX(Math.PI / 2);
    discGeom.translate(0, 0, -depth * 0.32);
    addCelMesh(grp, discGeom, mat, { outlineScale: 1.03 });

    const bladeShape = new THREE.Shape();
    bladeShape.moveTo(radius * 0.28, 0);
    bladeShape.quadraticCurveTo(radius * 0.65, radius * 0.18, radius * 0.98, radius * 0.06);
    bladeShape.lineTo(radius * 0.98, -radius * 0.04);
    bladeShape.quadraticCurveTo(radius * 0.60, radius * 0.08, radius * 0.28, -radius * 0.05);
    bladeShape.closePath();

    const bladeGeom = new THREE.ExtrudeGeometry(bladeShape, {
      depth: depth * 0.68,
      bevelEnabled: false,
    });
    bladeGeom.translate(0, 0, -depth * 0.24);

    for (let i = 0; i < bladeCount; i++) {
      const bWrap = new THREE.Group();
      bWrap.rotation.z = (i / bladeCount) * Math.PI * 2;
      addCelMesh(bWrap, bladeGeom, mat, { outline: false, edgeColor });
      grp.add(bWrap);
    }
    return grp;
  }

  // Sculpted De Laval Nozzle Bell (LatheGeometry)
  function createNozzleBellGeometry(outerOffset = 0, yTop = -0.16, yBot = -1.52) {
    const pts = [];
    const steps = 28;
    const rThroat = 0.19 + outerOffset;
    const rExit = 0.65 + outerOffset;
    for (let i = 0; i <= steps; i++) {
      const u = i / steps;
      const y = lerp(yTop, yBot, u);
      // Parabolic bell expansion from throat
      const r = rThroat + (rExit - rThroat) * Math.pow(u, 0.68);
      pts.push(new THREE.Vector2(r, y));
    }
    return new THREE.LatheGeometry(pts, 48);
  }

  // Sculpted Combustion Chamber Profile (LatheGeometry)
  function createChamberGeometry(radiusScale = 1.0) {
    const pts = [
      new THREE.Vector2(0.28 * radiusScale, 0.26),
      new THREE.Vector2(0.29 * radiusScale, 0.14),
      new THREE.Vector2(0.27 * radiusScale, 0.02),
      new THREE.Vector2(0.21 * radiusScale, -0.09),
      new THREE.Vector2(0.19 * radiusScale, -0.16),
    ];
    return new THREE.LatheGeometry(pts, 40);
  }

  // --------------------------------------------------------------------------
  // 5. FULL THREE.JS STAGE BUILDER
  // --------------------------------------------------------------------------
  function buildRaptorScene(container) {
    const W = 1080;
    const H = 1920;

    const renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
      preserveDrawingBuffer: true,
    });
    renderer.setSize(W, H, false);
    renderer.setPixelRatio(1);
    renderer.localClippingEnabled = true;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.display = 'block';

    const scene = new THREE.Scene();
    scene.background = new THREE.Color(0x181b22);
    scene.fog = new THREE.Fog(0x181b22, 12, 26);

    const camera = new THREE.PerspectiveCamera(38, W / H, 0.1, 60);

    // Studio Lighting (Crisp Key + Rim + Fill + RoomEnvironment PMREM)
    const THREE_POST = window.THREE_POST || null;
    if (THREE_POST && THREE_POST.RoomEnvironment) {
      const pmrem = new THREE.PMREMGenerator(renderer);
      scene.environment = pmrem.fromScene(new THREE_POST.RoomEnvironment(), 0.04).texture;
      pmrem.dispose();
    }

    const hemi = new THREE.HemisphereLight(0xdbeafe, 0x262b38, 1.15);
    scene.add(hemi);

    const keyLight = new THREE.DirectionalLight(0xffffff, 2.05);
    keyLight.position.set(4.5, 6.5, 5.5);
    scene.add(keyLight);

    const fillLight = new THREE.DirectionalLight(0xe2e8f0, 0.95);
    fillLight.position.set(-4.0, -1.5, 4.5);
    scene.add(fillLight);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 1.25);
    rimLight.position.set(-5.0, 2.5, -4.5);
    scene.add(rimLight);

    const warmRim = new THREE.DirectionalLight(0xf5b727, 0.85);
    warmRim.position.set(4.0, -2.0, -3.5);
    scene.add(warmRim);

    // EffectComposer (UnrealBloomPass + OutputPass + SMAAPass)
    let composer = null;
    if (THREE_POST && THREE_POST.EffectComposer) {
      composer = new THREE_POST.EffectComposer(renderer);
      composer.addPass(new THREE_POST.RenderPass(scene, camera));
      const bloomPass = new THREE_POST.UnrealBloomPass(new THREE.Vector2(W, H), 0.34, 0.42, 0.84);
      composer.addPass(bloomPass);
      if (THREE_POST.OutputPass) {
        composer.addPass(new THREE_POST.OutputPass());
      }
      if (THREE_POST.SMAAPass) {
        composer.addPass(new THREE_POST.SMAAPass(W, H));
      }
    }

    // Studio Grid Floor & Backdrop Rings (#181B22 / #222630)
    const grid = new THREE.GridHelper(18, 36, 0x2f3646, 0x222630);
    grid.position.y = -1.95;
    scene.add(grid);

    const ringMat = new THREE.MeshBasicMaterial({
      color: 0x2a3140,
      transparent: true,
      opacity: 0.55,
      side: THREE.DoubleSide,
    });
    [1.1, 1.85, 2.75].forEach((r) => {
      const rg = new THREE.RingGeometry(r - 0.012, r + 0.012, 64);
      rg.rotateX(-Math.PI / 2);
      const rm = new THREE.Mesh(rg, ringMat);
      rm.position.y = -1.945;
      scene.add(rm);
    });

    // Cutaway Clipping Planes
    const clipPlaneZ = new THREE.Plane(new THREE.Vector3(0, 0, -1), 10);
    const clipLox = new THREE.Plane(new THREE.Vector3(0, 0, -1), 10);
    const clipCh4 = new THREE.Plane(new THREE.Vector3(0, 0, -1), 10);
    const clipNozzle = new THREE.Plane(new THREE.Vector3(-1, 0, 0), 10);

    // Materials (Studio PBR MeshStandardMaterial with crisp aerospace color coding)
    const makeStd = (color, opts = {}) => new THREE.MeshStandardMaterial({
      color,
      metalness: opts.metalness != null ? opts.metalness : 0.68,
      roughness: opts.roughness != null ? opts.roughness : 0.34,
      envMapIntensity: opts.envMapIntensity != null ? opts.envMapIntensity : 0.95,
      side: opts.doubleSide ? THREE.DoubleSide : THREE.FrontSide,
      transparent: !!opts.transparent,
      opacity: opts.opacity != null ? opts.opacity : 1.0,
      clippingPlanes: opts.clip || null,
      emissive: opts.emissive || 0x000000,
      emissiveIntensity: opts.emissiveIntensity || 0,
    });

    const matGunmetal = makeStd(0x475569, { metalness: 0.72, roughness: 0.36 });
    const matSteel = makeStd(0x94a3b8, { metalness: 0.84, roughness: 0.24 });
    const matActuatorRed = makeStd(0xef4444, { metalness: 0.45, roughness: 0.32 });
    const matLoxBlue = makeStd(0x0077b6, { clip: [clipLox], doubleSide: true, metalness: 0.55, roughness: 0.30 });
    const matLoxCyan = makeStd(0x00b4d8, { metalness: 0.50, roughness: 0.28, emissive: 0x0369a1, emissiveIntensity: 0.14 });
    const matCh4Green = makeStd(0x059669, { clip: [clipCh4], doubleSide: true, metalness: 0.55, roughness: 0.30 });
    const matCh4Bright = makeStd(0x10b981, { metalness: 0.48, roughness: 0.28, emissive: 0x047857, emissiveIntensity: 0.14 });
    const matCopper = makeStd(0xd97706, { doubleSide: true, metalness: 0.82, roughness: 0.26, emissive: 0x78350f, emissiveIntensity: 0.12 });
    const matCopperBright = makeStd(0xf97316, { metalness: 0.78, roughness: 0.24, emissive: 0x9a3412, emissiveIntensity: 0.24 });
    const matChamberOuter = makeStd(0x7c8ea6, { clip: [clipPlaneZ], doubleSide: true, metalness: 0.76, roughness: 0.28 });
    const matNozzleInconel = makeStd(0x4b5c74, { doubleSide: true, metalness: 0.74, roughness: 0.32 });
    const matNozzleJacket = makeStd(0x5b6c85, { clip: [clipNozzle], doubleSide: true, metalness: 0.72, roughness: 0.34 });
    const matPreburnLox = makeStd(0x0284c7, { clip: [clipPlaneZ], doubleSide: true, metalness: 0.58, roughness: 0.30 });
    const matPreburnCh4 = makeStd(0x059669, { clip: [clipPlaneZ], doubleSide: true, metalness: 0.58, roughness: 0.30 });
    const matAmber = makeStd(0xf5b727, { metalness: 0.78, roughness: 0.24, emissive: 0x92400e, emissiveIntensity: 0.18 });

    // ========================================================================
    // HERO ROOT & ENGINE GIMBAL PIVOT
    // ========================================================================
    const engineRoot = new THREE.Group();
    scene.add(engineRoot);

    const gimbalPivot = new THREE.Group();
    gimbalPivot.position.set(0, 1.48, 0);
    engineRoot.add(gimbalPivot);

    // Sub-assembly local frame (relative to gimbalPivot at y = 1.48)
    // Helper: world y = 1.48 + localY
    const engineBody = new THREE.Group();
    gimbalPivot.add(engineBody);

    // ------------------------------------------------------------------------
    // ASSEMBLY 1: GIMBAL MOUNT & DUAL TVC ACTUATORS (fixed frame + gimbal ring)
    // ------------------------------------------------------------------------
    const gimbalAsm = new THREE.Group();
    engineRoot.add(gimbalAsm);

    const puckGeom = new THREE.CylinderGeometry(0.42, 0.36, 0.16, 32);
    const puckMesh = addCelMesh(gimbalAsm, puckGeom, matGunmetal, { edgeColor: 0x38bdf8 });
    puckMesh.position.set(0, 1.62, 0);

    const ballGeom = new THREE.SphereGeometry(0.16, 24, 24);
    const ballMesh = addCelMesh(gimbalAsm, ballGeom, matSteel);
    ballMesh.position.set(0, 1.48, 0);

    // Dual TVC Hydraulic Actuators (2-point IK pivoting from upper thrust mount to chamber lugs, clear of turbopumps)
    const tvcActuators = [];
    const ACT_ROD_LEN = 0.92;
    [-1, 1].forEach((side, idx) => {
      const zOff = idx === 0 ? 0.34 : -0.34;
      const topAnchor = new THREE.Vector3(side * 0.42, 1.62, zOff);
      const localAttach = new THREE.Vector3(side * 0.30, -1.24, idx === 0 ? 0.31 : -0.31);

      const actGroup = new THREE.Group();
      actGroup.position.copy(topAnchor);
      const cylGeom = new THREE.CylinderGeometry(0.048, 0.048, 0.68, 16);
      const cylMesh = addCelMesh(actGroup, cylGeom, matGunmetal);
      cylMesh.position.y = -0.34;

      const clevisTop = addCelMesh(actGroup, new THREE.SphereGeometry(0.055, 12, 12), matSteel);
      clevisTop.position.y = 0;

      const rodWrap = new THREE.Group();
      const rodGeom = new THREE.CylinderGeometry(0.026, 0.026, ACT_ROD_LEN, 14);
      const rodMesh = addCelMesh(rodWrap, rodGeom, matActuatorRed);
      rodMesh.position.y = ACT_ROD_LEN * 0.5;
      actGroup.add(rodWrap);

      gimbalAsm.add(actGroup);
      tvcActuators.push({ actGroup, rodWrap, topAnchor, localAttach, side });
    });

    // ------------------------------------------------------------------------
    // ASSEMBLY 2: LOX TURBOPUMP & OX-RICH PREBURNER (Left: x = -0.62)
    // ------------------------------------------------------------------------
    const loxPumpAsm = new THREE.Group();
    loxPumpAsm.position.set(-0.62, -0.50, 0); // world y = 0.98
    engineBody.add(loxPumpAsm);

    // Sculpted Volute Housing (clippable)
    const loxCasingGeom = new THREE.CylinderGeometry(0.27, 0.24, 0.52, 32, 1, false);
    addCelMesh(loxPumpAsm, loxCasingGeom, matLoxBlue, { edgeColor: 0x38bdf8, edgeOpacity: 0.55 });

    const loxBellGeom = new THREE.CylinderGeometry(0.14, 0.26, 0.22, 28);
    const loxTopCap = addCelMesh(loxPumpAsm, loxBellGeom, matLoxBlue, { edgeColor: 0x38bdf8 });
    loxTopCap.position.y = 0.36;

    // Explodable outer cover shell
    const loxCoverGroup = new THREE.Group();
    const loxCoverGeom = new THREE.CylinderGeometry(0.295, 0.295, 0.34, 28, 1, true, -Math.PI * 0.45, Math.PI * 0.9);
    addCelMesh(loxCoverGroup, loxCoverGeom, matLoxCyan, { outline: false, edgeColor: 0x7dd3fc });
    loxPumpAsm.add(loxCoverGroup);

    // Spinning LOX Rotor Group (wrapped in parent Group oriented along Y, spinning .rotation.z!)
    const loxRotorAlign = new THREE.Group();
    loxRotorAlign.rotation.x = Math.PI / 2; // maps local Z to world -Y
    loxPumpAsm.add(loxRotorAlign);

    const loxRotorSpin = new THREE.Group();
    loxRotorAlign.add(loxRotorSpin);

    const loxShaftGeom = new THREE.CylinderGeometry(0.045, 0.045, 0.68, 16);
    loxShaftGeom.rotateX(Math.PI / 2);
    addCelMesh(loxRotorSpin, loxShaftGeom, matSteel);

    const loxImpeller = createImpellerGroup(0.21, 0.14, 7, matLoxCyan, 0xe0f2fe);
    loxImpeller.position.z = -0.10;
    loxRotorSpin.add(loxImpeller);

    const loxTurbine = createImpellerGroup(0.19, 0.10, 11, matAmber, 0xfef3c7);
    loxTurbine.position.z = 0.14;
    loxRotorSpin.add(loxTurbine);

    // Oxygen-Rich Preburner (below LOX pump)
    const orpAsm = new THREE.Group();
    orpAsm.position.set(0, -0.36, 0); // world y = 0.62
    loxPumpAsm.add(orpAsm);

    const orpBodyGeom = new THREE.CylinderGeometry(0.21, 0.18, 0.32, 28);
    addCelMesh(orpAsm, orpBodyGeom, matPreburnLox, { edgeColor: 0x38bdf8 });

    const orpFlameGeom = new THREE.ConeGeometry(0.13, 0.28, 20);
    orpFlameGeom.rotateX(Math.PI);
    const orpFlameMat = new THREE.MeshBasicMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.92 });
    const orpFlame = new THREE.Mesh(orpFlameGeom, orpFlameMat);
    orpFlame.position.y = -0.02;
    orpAsm.add(orpFlame);

    // ------------------------------------------------------------------------
    // ASSEMBLY 3: CH₄ TURBOPUMP, 3-SHAFT GEAR TRAIN & FRP (Right: x = +0.62)
    // ------------------------------------------------------------------------
    const ch4PumpAsm = new THREE.Group();
    ch4PumpAsm.position.set(0.62, -0.50, 0); // world y = 0.98
    engineBody.add(ch4PumpAsm);

    const ch4CasingGeom = new THREE.CylinderGeometry(0.27, 0.24, 0.54, 32);
    addCelMesh(ch4PumpAsm, ch4CasingGeom, matCh4Green, { edgeColor: 0x34d399, edgeOpacity: 0.55 });

    const ch4TopCap = addCelMesh(ch4PumpAsm, loxBellGeom, matCh4Green, { edgeColor: 0x34d399 });
    ch4TopCap.position.y = 0.37;

    const ch4CoverGroup = new THREE.Group();
    const ch4CoverGeom = new THREE.CylinderGeometry(0.295, 0.295, 0.34, 28, 1, true, Math.PI * 0.55, Math.PI * 0.9);
    addCelMesh(ch4CoverGroup, ch4CoverGeom, matCh4Bright, { outline: false, edgeColor: 0x6ee7b7 });
    ch4PumpAsm.add(ch4CoverGroup);

    // Spinning CH4 Rotor (parent Group rotated X, inner Group spins .rotation.z)
    const ch4RotorAlign = new THREE.Group();
    ch4RotorAlign.rotation.x = Math.PI / 2;
    ch4PumpAsm.add(ch4RotorAlign);

    const ch4RotorSpin = new THREE.Group();
    ch4RotorAlign.add(ch4RotorSpin);

    const ch4ShaftGeom = new THREE.CylinderGeometry(0.045, 0.045, 0.70, 16);
    ch4ShaftGeom.rotateX(Math.PI / 2);
    addCelMesh(ch4RotorSpin, ch4ShaftGeom, matSteel);

    const ch4Impeller1 = createImpellerGroup(0.21, 0.11, 7, matCh4Bright, 0xd1fae5);
    ch4Impeller1.position.z = -0.15;
    ch4RotorSpin.add(ch4Impeller1);

    const ch4Impeller2 = createImpellerGroup(0.20, 0.11, 7, matCh4Bright, 0xd1fae5);
    ch4Impeller2.position.z = 0.00;
    ch4RotorSpin.add(ch4Impeller2);

    const ch4Turbine = createImpellerGroup(0.19, 0.10, 11, matAmber, 0xfef3c7);
    ch4Turbine.position.z = 0.17;
    ch4RotorSpin.add(ch4Turbine);

    // 3-Shaft Alternating (+, -, +) Accessory / Tachometer Gear Train
    // External meshing gears: Z1=14, Z2=20, Z3=12, pitch radii R = m*Z/2 with m=0.011
    const gearModule = 0.011;
    const Z1 = 14, Z2 = 20, Z3 = 12;
    const R1 = (gearModule * Z1) / 2; // 0.077
    const R2 = (gearModule * Z2) / 2; // 0.110
    const R3 = (gearModule * Z3) / 2; // 0.066

    const gearTrainGroup = new THREE.Group();
    gearTrainGroup.position.set(0.29, -0.02, 0.18);
    ch4PumpAsm.add(gearTrainGroup);

    const gear1 = addCelMesh(gearTrainGroup, createSpurGearGeometry(Z1, R1, 0.036), matAmber, { edgeColor: 0xfef3c7 });
    gear1.position.set(0, 0, 0);

    const gear2 = addCelMesh(gearTrainGroup, createSpurGearGeometry(Z2, R2, 0.036), matSteel, { edgeColor: 0x38bdf8 });
    gear2.position.set(R1 + R2, 0, 0);
    gear2.rotation.z = Math.PI / Z2; // tooth-to-gap phase alignment

    const gear3 = addCelMesh(gearTrainGroup, createSpurGearGeometry(Z3, R3, 0.036), matCh4Bright, { edgeColor: 0xd1fae5 });
    gear3.position.set(R1 + 2 * R2 + R3, 0, 0);
    gear3.rotation.z = Math.PI / Z3;

    // Fuel-Rich Preburner (below CH4 pump)
    const frpAsm = new THREE.Group();
    frpAsm.position.set(0, -0.36, 0);
    ch4PumpAsm.add(frpAsm);

    const frpBodyGeom = new THREE.CylinderGeometry(0.21, 0.18, 0.32, 28);
    addCelMesh(frpAsm, frpBodyGeom, matPreburnCh4, { edgeColor: 0x34d399 });

    const frpFlameGeom = new THREE.ConeGeometry(0.13, 0.28, 20);
    frpFlameGeom.rotateX(Math.PI);
    const frpFlameMat = new THREE.MeshBasicMaterial({ color: 0xf59e0b, transparent: true, opacity: 0.92 });
    const frpFlame = new THREE.Mesh(frpFlameGeom, frpFlameMat);
    frpFlame.position.y = -0.02;
    frpAsm.add(frpFlame);

    // ------------------------------------------------------------------------
    // ASSEMBLY 4: CRYO & HOT-GAS TRANSFER MANIFOLDS (Capped TubeGeometry)
    // ------------------------------------------------------------------------
    const manifoldAsm = new THREE.Group();
    engineBody.add(manifoldAsm);

    const loxIntakeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.34, 0.12, -0.18),
      new THREE.Vector3(-0.62, 0.05, -0.12),
      new THREE.Vector3(-0.62, -0.10, 0),
    ]);
    addCappedTube(manifoldAsm, loxIntakeCurve, 24, 0.065, 14, matLoxCyan, 0x7dd3fc);

    const ch4IntakeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.34, 0.12, -0.18),
      new THREE.Vector3(0.62, 0.05, -0.12),
      new THREE.Vector3(0.62, -0.10, 0),
    ]);
    addCappedTube(manifoldAsm, ch4IntakeCurve, 24, 0.065, 14, matCh4Bright, 0x6ee7b7);

    const goxHotCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(-0.62, -1.00, 0),
      new THREE.Vector3(-0.56, -1.16, 0.06),
      new THREE.Vector3(-0.22, -1.18, 0.05),
    ]);
    addCappedTube(manifoldAsm, goxHotCurve, 24, 0.085, 14, matSteel, 0x38bdf8);

    const gch4HotCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.62, -1.00, 0),
      new THREE.Vector3(0.56, -1.16, 0.06),
      new THREE.Vector3(0.22, -1.18, 0.05),
    ]);
    addCappedTube(manifoldAsm, gch4HotCurve, 24, 0.085, 14, matSteel, 0x34d399);

    // Regenerative Return Pipe (routes outside FRP wall & frpFlame to outer flange)
    const regenReturnCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(0.24, -1.62, -0.16),
      new THREE.Vector3(0.58, -1.44, -0.28),
      new THREE.Vector3(0.88, -1.06, -0.22),
      new THREE.Vector3(0.83, -0.76, -0.06),
    ]);
    addCappedTube(manifoldAsm, regenReturnCurve, 32, 0.042, 12, matCopperBright, 0xf5b727);

    // ------------------------------------------------------------------------
    // ASSEMBLY 5: GAS-GAS MAIN INJECTOR PLATE
    // ------------------------------------------------------------------------
    const injectorAsm = new THREE.Group();
    injectorAsm.position.set(0, -1.15, 0); // rests cleanly atop chamber flange at -1.21
    engineBody.add(injectorAsm);

    const injPlateGeom = new THREE.CylinderGeometry(0.325, 0.315, 0.12, 36);
    addCelMesh(injectorAsm, injPlateGeom, matSteel, { edgeColor: 0xf5b727 });

    // Coaxial Swirl Injector Elements (2 concentric rings)
    const swirlGeom = new THREE.CylinderGeometry(0.018, 0.022, 0.09, 10);
    [0.10, 0.20].forEach((ringR, rIdx) => {
      const count = rIdx === 0 ? 8 : 14;
      for (let i = 0; i < count; i++) {
        const a = (i / count) * Math.PI * 2;
        const sw = addCelMesh(injectorAsm, swirlGeom, matCopper, { outline: false });
        sw.position.set(Math.cos(a) * ringR, -0.08, Math.sin(a) * ringR);
      }
    });

    // ------------------------------------------------------------------------
    // ASSEMBLY 6: MAIN COMBUSTION CHAMBER & CuCrZr LINER
    // ------------------------------------------------------------------------
    const chamberAsm = new THREE.Group();
    chamberAsm.position.set(0, -1.48, 0); // world origin alignment
    engineBody.add(chamberAsm);

    // Stepped Chamber Top Flange & TVC Clevis Lugs (eliminates seam z-fighting)
    const chamberFlange = addCelMesh(chamberAsm, new THREE.CylinderGeometry(0.32, 0.30, 0.032, 36), matGunmetal, { edgeColor: 0x38bdf8 });
    chamberFlange.position.y = 0.255;
    [-1, 1].forEach((side, idx) => {
      const lug = addCelMesh(chamberAsm, new THREE.BoxGeometry(0.08, 0.08, 0.08), matSteel);
      lug.position.set(side * 0.30, 0.24, idx === 0 ? 0.31 : -0.31);
    });

    const outerChamberGeom = createChamberGeometry(1.06);
    addCelMesh(chamberAsm, outerChamberGeom, matChamberOuter, { edgeColor: 0x38bdf8 });

    const linerChamberGeom = createChamberGeometry(0.94);
    addCelMesh(chamberAsm, linerChamberGeom, matCopper, { outline: false, edgeColor: 0xf5b727 });

    // Internal Combustion Plasma Core (3,720 K)
    const plasmaGeom = new THREE.CylinderGeometry(0.20, 0.13, 0.36, 24);
    const plasmaMat = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.90 });
    const chamberPlasma = new THREE.Mesh(plasmaGeom, plasmaMat);
    chamberPlasma.position.set(0, 0.05, 0);
    chamberAsm.add(chamberPlasma);

    // ------------------------------------------------------------------------
    // ASSEMBLY 7: DE LAVAL NOZZLE BELL & 260-CHANNEL REGEN COOLING
    // ------------------------------------------------------------------------
    const nozzleAsm = new THREE.Group();
    nozzleAsm.position.set(0, -1.48, 0);
    engineBody.add(nozzleAsm);

    const bellGeom = createNozzleBellGeometry(0, -0.16, -1.52);
    addCelMesh(nozzleAsm, bellGeom, matNozzleInconel, { edgeColor: 0x00e5ff, edgeOpacity: 0.35 });

    // Peel-away outer structural jacket (cutaway/split in Scene 8)
    const nozzleJacketGroup = new THREE.Group();
    const jacketGeom = createNozzleBellGeometry(0.032, -0.16, -1.15);
    addCelMesh(nozzleJacketGroup, jacketGeom, matNozzleJacket, { outline: false, edgeColor: 0x64748b });
    nozzleAsm.add(nozzleJacketGroup);

    // Stiffening Rings around De Laval Bell
    [-0.50, -0.88, -1.25, -1.48].forEach((ry) => {
      const u = clamp((-0.16 - ry) / (-0.16 - (-1.52)), 0, 1);
      const r = 0.19 + (0.65 - 0.19) * Math.pow(u, 0.68) + 0.025;
      const torus = new THREE.TorusGeometry(r, 0.022, 10, 48);
      torus.rotateX(Math.PI / 2);
      const tm = addCelMesh(nozzleAsm, torus, matSteel, { outline: false });
      tm.position.y = ry;
    });

    // Regenerative Cooling Milled CuCrZr Channels (48 visible high-contrast ribs representing 260 channels)
    const regenChannelsGroup = new THREE.Group();
    nozzleAsm.add(regenChannelsGroup);
    const chRibCurvePts = [];
    for (let i = 0; i <= 14; i++) {
      const u = i / 14;
      const y = lerp(-0.16, -1.15, u);
      const r = 0.198 + (0.65 - 0.19) * Math.pow(u * 0.73, 0.68);
      chRibCurvePts.push(new THREE.Vector3(r, y, 0));
    }
    const baseRibGeom = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(chRibCurvePts), 20, 0.0085, 6, false);
    const ribCount = 48;
    const ribInst = new THREE.InstancedMesh(baseRibGeom, matCopperBright, ribCount);
    const dummy = new THREE.Object3D();
    for (let i = 0; i < ribCount; i++) {
      dummy.position.set(0, 0, 0);
      dummy.rotation.set(0, (i / ribCount) * Math.PI * 2, 0);
      dummy.updateMatrix();
      ribInst.setMatrixAt(i, dummy.matrix);
    }
    regenChannelsGroup.add(ribInst);

    // ------------------------------------------------------------------------
    // SUPERSONIC MACH 3.8 EXHAUST PLUME + SHOCK DIAMONDS
    // ------------------------------------------------------------------------
    const plumeGroup = new THREE.Group();
    plumeGroup.position.set(0, -1.52, 0);
    nozzleAsm.add(plumeGroup);

    const plumeConeGeom = new THREE.CylinderGeometry(0.56, 0.22, 1.05, 28, 1, true);
    const plumeConeMat = new THREE.MeshBasicMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.30,
      side: THREE.DoubleSide,
      depthWrite: false,
    });
    const plumeCone = new THREE.Mesh(plumeConeGeom, plumeConeMat);
    plumeCone.position.y = -0.53;
    plumeGroup.add(plumeCone);

    const shockDiamonds = [];
    const diamondGeom = new THREE.OctahedronGeometry(0.18, 1);
    diamondGeom.scale(1, 1.6, 1);
    const diamondMat = new THREE.MeshBasicMaterial({
      color: 0xe0f2fe,
      transparent: true,
      opacity: 0.82,
      depthWrite: false,
    });
    for (let i = 0; i < 4; i++) {
      const dm = new THREE.Mesh(diamondGeom, diamondMat);
      dm.position.y = -0.20 - i * 0.24;
      const sc = 1.0 - i * 0.18;
      dm.scale.set(sc, sc, sc);
      plumeGroup.add(dm);
      shockDiamonds.push(dm);
    }

    // ------------------------------------------------------------------------
    // INSTANCED CRYO & COMBUSTION PARTICLE STREAMS
    // ------------------------------------------------------------------------
    const P_COUNT = 72;
    const pGeom = new THREE.SphereGeometry(0.026, 8, 8);
    const pMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    const particleInst = new THREE.InstancedMesh(pGeom, pMat, P_COUNT);
    engineBody.add(particleInst);

    const pColorLox = new THREE.Color(0x38bdf8);
    const pColorCh4 = new THREE.Color(0x10b981);
    const pColorHot = new THREE.Color(0xf5b727);
    for (let i = 0; i < P_COUNT; i++) {
      const c = i < 24 ? pColorLox : i < 48 ? pColorCh4 : pColorHot;
      particleInst.setColorAt(i, c);
    }
    if (particleInst.instanceColor) particleInst.instanceColor.needsUpdate = true;

    // ------------------------------------------------------------------------
    // DETERMINISTIC UPDATE FUNCTION (Called per-frame for any timeSec)
    // ------------------------------------------------------------------------
    const projectedCallouts = [];

    function updateAtTime(t) {
      const { idx, scene: sc } = getSceneAt(t);
      const localT = clamp((t - sc.t0) / (sc.t1 - sc.t0), 0, 1);
      const camDamp = smoothstep(localT);

      // 1. Continuous RPM Kinematics (never resets on scene cut)
      // LOX: 33,000 RPM visual scaled; CH4: 38,500 RPM (ratio 7:6)
      const baseOmega = 14.0;
      loxRotorSpin.rotation.z = t * baseOmega;
      ch4RotorSpin.rotation.z = -t * baseOmega * (38.5 / 33.0);

      // 3-Shaft Alternating (+, -, +) External Meshing Gears:
      // ω_driven = -ω_driver * (Z_driver / Z_driven)
      const wGear1 = t * 8.5;
      gear1.rotation.z = wGear1;
      gear2.rotation.z = Math.PI / Z2 - wGear1 * (Z1 / Z2);
      gear3.rotation.z = Math.PI / Z3 + wGear1 * (Z1 / Z3);

      // 2. Continuous Exploded Dismantle (`split: true` on Scenes 2,3,4,5 and 7,8 — zero snap on beat cuts)
      const prevSplit = idx > 0 ? SCENES[idx - 1].split : false;
      let explodeAmt = 0;
      if (sc.split) {
        explodeAmt = prevSplit ? 1.0 : easeOutCubic(clamp((t - sc.t0) / 0.85, 0, 1));
      } else if (prevSplit) {
        explodeAmt = 1.0 - easeOutCubic(clamp((t - sc.t0) / 0.65, 0, 1));
      }

      const injLift = idx === 6
        ? 0.34
        : idx === 7
          ? lerp(0.34, 0.16, easeOutCubic(clamp((t - sc.t0) / 0.65, 0, 1)))
          : 0.16;

      const jacketPeel = idx === 7
        ? easeOutCubic(clamp((t - sc.t0) / 0.85, 0, 1))
        : idx === 8
          ? 1.0 - easeOutCubic(clamp((t - sc.t0) / 0.65, 0, 1))
          : 0;

      // Axial & radial separation without colliding solids
      loxPumpAsm.position.set(-0.62 - explodeAmt * 0.28, -0.50 + explodeAmt * 0.18, 0);
      ch4PumpAsm.position.set(0.62 + explodeAmt * 0.28, -0.50 + explodeAmt * 0.18, 0);
      loxCoverGroup.position.set(-explodeAmt * 0.34, 0, explodeAmt * 0.28);
      ch4CoverGroup.position.set(explodeAmt * 0.34, 0, explodeAmt * 0.28);
      injectorAsm.position.set(0, -1.15 + explodeAmt * injLift, 0);
      chamberAsm.position.set(0, -1.48 - explodeAmt * 0.10, 0);
      nozzleAsm.position.set(0, -1.48 - explodeAmt * 0.36, 0);
      nozzleJacketGroup.position.set(jacketPeel * 0.55, 0, 0);

      // 3. Real-Time Cutaway Clipping Planes
      clipLox.constant = idx === 3 ? 0.02 : 10;
      clipCh4.constant = idx === 4 ? 0.02 : 10;
      clipPlaneZ.constant = (idx === 5 || idx === 6) ? 0.03 : 10;
      clipNozzle.constant = idx === 7 ? 0.02 : 10;

      // 4. TVC Gimbal Sweep (±15° in Scene 9) with 2-Point Actuator IK Pivoting
      let gimbalAngle = 0;
      if (idx === 8) {
        gimbalAngle = Math.sin(localT * Math.PI * 2.0) * (15 * Math.PI / 180);
      }
      gimbalPivot.rotation.z = gimbalAngle;

      const downAxis = new THREE.Vector3(0, -1, 0);
      tvcActuators.forEach(({ actGroup, rodWrap, topAnchor, localAttach }) => {
        // Transform chamber attachment lug through chamberAsm offset & gimbalPivot rotation
        const chamberOffsetY = -explodeAmt * 0.10;
        const pLocal = new THREE.Vector3(localAttach.x, localAttach.y + chamberOffsetY, localAttach.z);
        pLocal.applyAxisAngle(new THREE.Vector3(0, 0, 1), gimbalAngle);
        pLocal.add(gimbalPivot.position);

        const dir = pLocal.sub(topAnchor);
        const len = dir.length();
        actGroup.position.copy(topAnchor);
        actGroup.quaternion.setFromUnitVectors(downAxis, dir.normalize());
        rodWrap.position.y = -len;
      });

      // 5. Preburner, Chamber & Supersonic Exhaust Plume Visibility
      const preburnOn = idx >= 5;
      orpFlame.visible = preburnOn;
      frpFlame.visible = preburnOn;
      const pulse = 0.92 + 0.08 * Math.sin(t * 42.0);
      orpFlame.scale.set(pulse, pulse, pulse);
      frpFlame.scale.set(pulse, pulse, pulse);

      chamberPlasma.visible = idx >= 6;
      chamberPlasma.scale.set(pulse, 1, pulse);

      const exhaustOn = idx === 8 || idx === 9 || idx === 0;
      plumeGroup.visible = exhaustOn;
      if (exhaustOn) {
        plumeCone.scale.set(1, 0.94 + 0.08 * Math.sin(t * 36), 1);
        shockDiamonds.forEach((dm, i) => {
          const s = (1.0 - i * 0.18) * (0.92 + 0.10 * Math.sin(t * 40 - i * 1.1));
          dm.scale.set(s, s * 1.5, s);
        });
      }

      // 6. Instanced Cryo/Gas Flow Particles
      const showParticles = idx >= 2 && idx <= 8;
      particleInst.visible = showParticles;
      if (showParticles) {
        for (let i = 0; i < P_COUNT; i++) {
          const phase = ((t * 1.35) + (i % 24) / 24) % 1.0;
          let pt;
          if (i < 24) {
            pt = loxIntakeCurve.getPoint(phase);
          } else if (i < 48) {
            pt = ch4IntakeCurve.getPoint(phase);
          } else {
            pt = (i % 2 === 0 ? goxHotCurve : gch4HotCurve).getPoint(phase);
          }
          dummy.position.copy(pt);
          dummy.rotation.set(0, 0, 0);
          const ps = 0.75 + 0.45 * Math.sin(phase * Math.PI);
          dummy.scale.set(ps, ps, ps);
          dummy.updateMatrix();
          particleInst.setMatrixAt(i, dummy.matrix);
        }
        particleInst.instanceMatrix.needsUpdate = true;
      }

      // 7. Camera Framing (Damped spline orbit + safe-zone portrait clamp)
      const camCfg = sc.cam;
      camera.fov = camCfg.fov;
      camera.updateProjectionMatrix();

      const az = lerp(camCfg.az0, camCfg.az1, camDamp);
      const el = lerp(camCfg.el0, camCfg.el1, camDamp);
      const dist = camCfg.dist;
      const tx = camCfg.target[0];
      const ty = camCfg.target[1];
      const tz = camCfg.target[2];

      camera.position.set(
        tx + dist * Math.cos(el) * Math.sin(az),
        ty + dist * Math.sin(el),
        tz + dist * Math.cos(el) * Math.cos(az)
      );
      camera.lookAt(tx, ty, tz);
      camera.updateMatrixWorld();

      // Project 3D callout pins into 1080x1920 HUD space (pill strictly inside x=60..1020, y=390..1460)
      projectedCallouts.length = 0;
      for (let i = 0; i < sc.callouts.length; i++) {
        const c = sc.callouts[i];
        const v = new THREE.Vector3(c.world[0], c.world[1], c.world[2]);
        v.project(camera);
        const pillHalfW = Math.max(100, c.label.length * 7.2 + 24);
        const sx = clamp((v.x * 0.5 + 0.5) * W, 60 + pillHalfW, 1020 - pillHalfW);
        const sy = clamp((-v.y * 0.5 + 0.5) * H, 460, 1445);
        projectedCallouts.push({ label: c.label, x: sx, y: sy });
      }

      if (composer) {
        composer.render();
      } else {
        renderer.render(scene, camera);
      }
    }

    return {
      updateAtTime,
      getCallouts: () => projectedCallouts.slice(),
      dispose: () => {
        if (composer) composer.dispose();
        renderer.dispose();
      },
    };
  }

  // --------------------------------------------------------------------------
  // 6. REACT COMPONENT & MINIMAL BESPOKE AEROSPACE HUD
  // --------------------------------------------------------------------------
  window.Stage3DApp = function ({ timeSec }) {
    const mountRef = useRef(null);
    const engineRef = useRef(null);

    const t = clamp(Number(timeSec) || 0, 0, DURATION);
    const { idx, scene } = getSceneAt(t);
    const blur = getMotionBlurAmount(t);

    useEffect(() => {
      if (!mountRef.current) return;
      const eng = buildRaptorScene(mountRef.current);
      engineRef.current = eng;
      eng.updateAtTime(t);
      return () => {
        eng.dispose();
        engineRef.current = null;
      };
    }, []);

    if (engineRef.current) {
      engineRef.current.updateAtTime(t);
    }
    const callouts = engineRef.current ? engineRef.current.getCallouts() : [];

    const progressPct = (t / DURATION) * 100;

    return e('div', {
      style: {
        width: 1080, height: 1920,
        position: 'relative',
        overflow: 'hidden',
        background: '#181B22',
        fontFamily: '"JetBrains Mono", "Inter", monospace',
        color: '#F1F5F9',
      },
    },
      // Three.js WebGL Viewport with Beat-Locked Motion Blur Flash
      e('div', {
        ref: mountRef,
        style: {
          width: 1080, height: 1920,
          position: 'absolute', inset: 0,
          filter: blur > 0.05 ? `blur(${(blur * 3.2).toFixed(2)}px) brightness(${(1 + blur * 0.14).toFixed(2)})` : 'none',
        },
      }),

      // Subtle Studio Vignette
      e('div', {
        style: {
          position: 'absolute', inset: 0, pointerEvents: 'none',
          background: 'radial-gradient(circle at 50% 48%, transparent 48%, rgba(8,10,14,0.68) 100%)',
        },
      }),

      // TOP HUD SAFE ZONE (y = 0..360)
      e('div', {
        style: {
          position: 'absolute', top: 56, left: 60, right: 60,
          pointerEvents: 'none', zIndex: 10,
        },
      },
        // Top Tag Row
        e('div', {
          style: {
            display: 'flex', justifyContent: 'space-between', alignItems: 'center',
            marginBottom: 14,
          },
        },
          e('div', {
            style: {
              fontSize: 20, fontWeight: 700, letterSpacing: 2.4,
              color: '#F5B727',
            },
          }, `STAGE ${String(scene.id).padStart(2, '0')} / 10`),
          scene.cutaway && e('div', {
            style: {
              fontSize: 18, fontWeight: 700, letterSpacing: 1.8,
              color: '#181B22', background: '#F5B727',
              padding: '5px 14px', borderRadius: 4,
            },
          }, 'SECTION CUTAWAY'),
        ),

        // Headline
        e('div', {
          style: {
            fontSize: 44, fontWeight: 800, letterSpacing: 1.2, lineHeight: 1.12,
            color: '#F8FAFC',
            textShadow: '0 4px 16px rgba(8,10,14,0.85)',
          },
        }, scene.hud.headline),

        // Subtitle + #F5B727 Divider
        e('div', {
          style: {
            fontSize: 21, fontWeight: 600, letterSpacing: 0.8,
            color: '#94A3B8', marginTop: 10, paddingBottom: 16,
            borderBottom: '2px solid #F5B727',
          },
        }, scene.hud.subtitle),

        // Sleek 4-Metric Telemetry Strip
        e('div', {
          style: {
            display: 'flex', justifyContent: 'space-between',
            marginTop: 16, padding: '12px 18px',
            background: 'rgba(15, 18, 25, 0.78)',
            borderLeft: '3px solid #F5B727',
            borderRadius: 4,
          },
        },
          scene.hud.telemetry.map((m, i) =>
            e('div', { key: i, style: { display: 'flex', flexDirection: 'column', gap: 4 } },
              e('span', { style: { fontSize: 15, color: '#64748B', letterSpacing: 1.2 } }, m.k),
              e('span', { style: { fontSize: 24, fontWeight: 800, color: '#F8FAFC' } }, m.v),
            )
          )
        ),
      ),

      // 3D-PROJECTED #F5B727 CALLOUT PINS (Inside Hero Safe Zone)
      callouts.map((c, i) =>
        e('div', {
          key: i,
          style: {
            position: 'absolute',
            left: c.x, top: c.y,
            transform: 'translate(-50%, -100%)',
            pointerEvents: 'none', zIndex: 9,
            display: 'flex', flexDirection: 'column', alignItems: 'center',
          },
        },
          e('div', {
            style: {
              padding: '6px 12px',
              background: 'rgba(8, 10, 14, 0.88)',
              border: '1.5px solid #F5B727',
              borderRadius: 4,
              fontSize: 18, fontWeight: 700, letterSpacing: 0.9,
              color: '#F5B727', whiteSpace: 'nowrap',
            },
          }, c.label),
          e('div', { style: { width: 2, height: 22, background: '#F5B727' } }),
          e('div', {
            style: {
              width: 10, height: 10, borderRadius: '50%',
              background: '#F5B727', border: '2px solid #080A0E',
            },
          }),
        )
      ),

      // BOTTOM SAFE ZONE (y = 1520..1920): Minimalist Cycle Timeline
      e('div', {
        style: {
          position: 'absolute', bottom: 72, left: 60, right: 60,
          pointerEvents: 'none', zIndex: 10,
        },
      },
        e('div', {
          style: {
            display: 'flex', justifyContent: 'space-between', alignItems: 'baseline',
            marginBottom: 12,
          },
        },
          e('span', { style: { fontSize: 18, fontWeight: 700, color: '#94A3B8', letterSpacing: 1.5 } }, 'RAPTOR FFSC • METHALOX'),
          e('span', { style: { fontSize: 22, fontWeight: 800, color: '#F5B727' } }, `${t.toFixed(1)}s / 60.0s`),
        ),
        // 10-segment beat-locked progress bar
        e('div', {
          style: {
            display: 'flex', gap: 6, height: 8, width: '100%',
          },
        },
          SCENES.map((s, sIdx) => {
            const fill = sIdx < idx ? 100 : sIdx === idx ? clamp(((t - s.t0) / (s.t1 - s.t0)) * 100, 0, 100) : 0;
            return e('div', {
              key: s.id,
              style: {
                flex: 1, background: 'rgba(148,163,184,0.20)', borderRadius: 2, overflow: 'hidden',
              },
            },
              e('div', {
                style: {
                  width: `${fill}%`, height: '100%',
                  background: sIdx === idx ? '#F5B727' : '#38BDF8',
                },
              })
            );
          })
        ),
      ),
    );
  };
})();
