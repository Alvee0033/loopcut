/**
 * How a Turbofan Engine Works — High-Bypass Twin-Spool Axial Turbofan
 * Blueprint Colored 3D Engineering Studio (60.0s • 12 Scenes • 1080x1920)
 * Three.js r158 + EffectComposer (UnrealBloomPass + SMAAPass + OutputPass) + React 18 UMD
 */
(function () {
  'use strict';

  window.TOTAL_DURATION = 60.0;
  var e = React.createElement;

  // ============================================================================
  // 1. MATH, EASING & BEAT-SYNC SCORE (SYNCED 1:1 WITH turbofan_engine_score.js)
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

  function dampedLerp(a, b, t) {
    var s = clamp(t, 0, 1);
    return lerp(a, b, 1 - Math.pow(1 - s, 3));
  }

  var BPM = 128;
  var BEAT_SEC = 60 / BPM;     // 0.46875s
  var BAR_SEC = BEAT_SEC * 4;  // 1.875s

  var DEFAULT_SCORE = [
    // Scene 1: Intro Wide + Cutaway Reveal (0.000 - 3.750s | Bars 1-2)
    { bar: 1,  beat: 1, t: 0.000,  scene: 'intro_wide',         camera: 'orbit_wide',       sfx: 'whoosh_cinematic',   motionBlur: true  },
    { bar: 1,  beat: 3, t: 0.938,  scene: 'title_slam',         camera: null,               sfx: 'bass_boom',          motionBlur: true  },
    { bar: 2,  beat: 1, t: 1.875,  scene: 'cutaway_open',       camera: 'macro_zoom_front', sfx: 'cad_lock_impact',    motionBlur: false },
    { bar: 2,  beat: 3, t: 2.813,  scene: 'cutaway_open',       camera: null,               sfx: 'pneumatic_hiss',     motionBlur: false },
    // Scene 2: Wide-Chord Fan Intake (3.750 - 7.500s | Bars 3-4)
    { bar: 3,  beat: 1, t: 3.750,  scene: 'fan_intake',         camera: 'front_3q_fan',     sfx: 'n1_spool_whine',     motionBlur: true  },
    { bar: 4,  beat: 1, t: 5.625,  scene: 'fan_intake',         camera: 'orbit_left_fan',   sfx: 'airflow_rush',       motionBlur: false },
    { bar: 4,  beat: 3, t: 6.563,  scene: 'fan_intake',         camera: null,               sfx: 'ui_pop',             motionBlur: false },
    // Scene 3: 9:1 Bypass Airflow Split (7.500 - 13.125s | Bars 5-7)
    { bar: 5,  beat: 1, t: 7.500,  scene: 'bypass_split',       camera: 'side_section',     sfx: 'whoosh_snap',        motionBlur: true  },
    { bar: 6,  beat: 1, t: 9.375,  scene: 'bypass_split',       camera: 'crane_up_duct',    sfx: 'bypass_rush_deep',   motionBlur: false },
    { bar: 7,  beat: 1, t: 11.250, scene: 'bypass_split',       camera: 'orbit_right',      sfx: 'snap',               motionBlur: false },
    // Scene 4: 3-Stage LPC Booster (13.125 - 16.875s | Bars 8-9)
    { bar: 8,  beat: 1, t: 13.125, scene: 'lpc_booster',        camera: 'macro_lpc',        sfx: 'compressor_click',   motionBlur: true  },
    { bar: 9,  beat: 1, t: 15.000, scene: 'lpc_booster',        camera: 'pan_core_aft',     sfx: 'mechanical_clunk',   motionBlur: false },
    // Scene 5: 10-Stage HPC 40:1 Compression (16.875 - 22.500s | Bars 10-12)
    { bar: 10, beat: 1, t: 16.875, scene: 'hpc_compression',    camera: 'macro_hpc',        sfx: 'n2_spool_whine',     motionBlur: true  },
    { bar: 11, beat: 1, t: 18.750, scene: 'hpc_compression',    camera: 'crane_sweep_hpc',  sfx: 'compressor_riser',   motionBlur: true  },
    { bar: 12, beat: 1, t: 20.625, scene: 'hpc_compression',    camera: 'orbit_left_hpc',   sfx: 'cad_lock_impact',    motionBlur: false },
    // Scene 6: Annular Combustor Ignition (22.500 - 28.125s | Bars 13-15)
    { bar: 13, beat: 1, t: 22.500, scene: 'combustor_ignition', camera: 'macro_combustor',  sfx: 'combustor_ignite',   motionBlur: true  },
    { bar: 14, beat: 1, t: 24.375, scene: 'combustor_ignition', camera: 'orbit_combustor',  sfx: 'combustor_roar',     motionBlur: false },
    { bar: 15, beat: 1, t: 26.250, scene: 'combustor_ignition', camera: 'crane_up_flame',   sfx: 'bass_boom',          motionBlur: true  },
    // Scene 7: 2-Stage HP Turbine (28.125 - 33.750s | Bars 16-18)
    { bar: 16, beat: 1, t: 28.125, scene: 'hpt_extraction',     camera: 'macro_hpt',        sfx: 'whoosh_snap',        motionBlur: true  },
    { bar: 17, beat: 1, t: 30.000, scene: 'hpt_extraction',     camera: 'orbit_right_hpt',  sfx: 'n2_spool_whine',     motionBlur: false },
    { bar: 18, beat: 1, t: 31.875, scene: 'hpt_extraction',     camera: 'pan_shaft_n2',     sfx: 'snap',               motionBlur: false },
    // Scene 8: 5-Stage LP Turbine (33.750 - 39.375s | Bars 19-21)
    { bar: 19, beat: 1, t: 33.750, scene: 'lpt_extraction',     camera: 'macro_lpt',        sfx: 'whoosh_cinematic',   motionBlur: true  },
    { bar: 20, beat: 1, t: 35.625, scene: 'lpt_extraction',     camera: 'crane_sweep_lpt',  sfx: 'n1_spool_whine',     motionBlur: false },
    { bar: 21, beat: 1, t: 37.500, scene: 'lpt_extraction',     camera: 'orbit_left_lpt',   sfx: 'mechanical_clunk',   motionBlur: false },
    // Scene 9: Coaxial Twin-Spool Kinematics (39.375 - 45.000s | Bars 22-24)
    { bar: 22, beat: 1, t: 39.375, scene: 'twin_spool_coaxial', camera: 'xray_shafts',      sfx: 'bass_boom',          motionBlur: true  },
    { bar: 23, beat: 1, t: 41.250, scene: 'twin_spool_coaxial', camera: 'orbit_wide_shaft', sfx: 'dual_spool_sync',    motionBlur: false },
    { bar: 24, beat: 1, t: 43.125, scene: 'twin_spool_coaxial', camera: 'pan_n1_n2',        sfx: 'ui_pop',             motionBlur: false },
    // Scene 10: Concentric Exhaust & 125 kN Thrust (45.000 - 50.625s | Bars 25-27)
    { bar: 25, beat: 1, t: 45.000, scene: 'nozzle_thrust',      camera: 'rear_3q_nozzle',   sfx: 'jet_thrust_roar',    motionBlur: true  },
    { bar: 26, beat: 1, t: 46.875, scene: 'nozzle_thrust',      camera: 'crane_aft_wide',   sfx: 'bypass_rush_deep',   motionBlur: false },
    { bar: 27, beat: 1, t: 48.750, scene: 'nozzle_thrust',      camera: 'orbit_right_aft',  sfx: 'whoosh_snap',        motionBlur: true  },
    // Scene 11: Full Exploded CAD Assembly (50.625 - 56.250s | Bars 28-30)
    { bar: 28, beat: 1, t: 50.625, scene: 'exploded_cad',       camera: 'iso_exploded',     sfx: 'pneumatic_explode',  motionBlur: true  },
    { bar: 29, beat: 1, t: 52.500, scene: 'exploded_cad',       camera: 'orbit_exploded',   sfx: 'cad_callout_chime',  motionBlur: false },
    { bar: 30, beat: 1, t: 54.375, scene: 'exploded_cad',       camera: 'crane_up_iso',     sfx: 'compressor_click',   motionBlur: false },
    // Scene 12: Pneumatic Reassembly & Telemetry Lock (56.250 - 60.000s | Bars 31-32)
    { bar: 31, beat: 1, t: 56.250, scene: 'outro_reassembly',   camera: 'orbit_wide_hero',  sfx: 'cad_lock_impact',    motionBlur: true  },
    { bar: 31, beat: 3, t: 57.188, scene: 'outro_reassembly',   camera: null,               sfx: 'whoosh_cinematic',   motionBlur: true  },
    { bar: 32, beat: 1, t: 58.125, scene: 'end_card',           camera: 'hero_lock_front',  sfx: 'bass_boom',          motionBlur: false },
  ];

  var SCORE = (typeof window !== 'undefined' && Array.isArray(window.TURBOFAN_SCORE))
    ? window.TURBOFAN_SCORE
    : DEFAULT_SCORE;

  // ============================================================================
  // 2. SCENE METADATA & BRAYTON TELEMETRY
  // ============================================================================
  var SCENE_META = {
    intro_wide: {
      phase: '00 // ARCHITECTURE',
      title: 'HIGH-BYPASS TURBOFAN',
      sub: '9.0:1 BYPASS • 40.0:1 OPR • 125 kN TAKEOFF THRUST',
      station: 'ISA SEA-LEVEL STATIC',
      pBar: '1.00', tC: '15', vel: '140 m/s',
      callout: { label: 'NACELLE OD 2.04 m • LENGTH 3.40 m', color: '#F5B727', side: 'top' },
    },
    title_slam: {
      phase: '00 // ARCHITECTURE',
      title: 'HOW A TURBOFAN WORKS',
      sub: 'TWIN-SPOOL COAXIAL DIRECT-DRIVE • N1 CW / N2 CCW',
      station: 'ISA SEA-LEVEL STATIC',
      pBar: '1.00', tC: '15', vel: '140 m/s',
      callout: { label: '450 kg/s TOTAL INTAKE MASS FLOW', color: '#F5B727', side: 'top' },
    },
    cutaway_open: {
      phase: '01 // CUTAWAY',
      title: 'NACELLE SECTION REVEAL',
      sub: '180° COMPOSITE COWL CUTAWAY • 7 COAXIAL SUBSYSTEMS',
      station: 'STATION 0 → 9',
      pBar: '1.00', tC: '15', vel: '140 m/s',
      callout: { label: 'CUTAWAY PLANE ACTIVE', color: '#F5B727', side: 'cut' },
    },
    fan_intake: {
      phase: '02 // INTAKE FAN',
      title: '1. WIDE-CHORD FAN (N1)',
      sub: '18 TITANIUM BLADES • 450 kg/s • 3,200 RPM (960 Hz BPF)',
      station: 'STN 2 • FAN FACE',
      pBar: '1.55', tC: '59', vel: '295 m/s TIP',
      callout: { label: 'N1 INNER SPOOL • 3,200 RPM (+Z CW)', color: '#7DD3FC', side: 'front' },
    },
    bypass_split: {
      phase: '03 // BYPASS DUCT',
      title: '2. 9:1 BYPASS AIRFLOW SPLIT',
      sub: '405 kg/s COLD BYPASS (82.4% THRUST) vs 45 kg/s CORE',
      station: 'STN 13 • SPLITTER',
      pBar: '1.55', tC: '59', vel: '305 m/s',
      callout: { label: '90% BYPASS FLOW • 103 kN COLD THRUST', color: '#38BDF8', side: 'duct' },
    },
    lpc_booster: {
      phase: '04 // LP COMPRESSOR',
      title: '3. LP BOOSTER (N1)',
      sub: '3 AXIAL STAGES • 1.0 → 3.1 BAR • PRE-COMPRESSION',
      station: 'STN 25 • LPC EXIT',
      pBar: '3.10', tC: '142', vel: '165 m/s',
      callout: { label: 'DRIVEN BY N1 SHAFT • 53.33 Hz', color: '#2563EB', side: 'lpc' },
    },
    hpc_compression: {
      phase: '05 // HP COMPRESSOR',
      title: '4. HP COMPRESSOR (N2)',
      sub: '10 STAGES • 11,500 RPM (-Z CCW) • 40.0 BAR / 602 °C',
      station: 'STN 3 • HPC EXIT',
      pBar: '40.0', tC: '602', vel: '120 m/s',
      callout: { label: '40:1 OPR • SHRINKING ANNULUS', color: '#6366F1', side: 'hpc' },
    },
    combustor_ignition: {
      phase: '06 // COMBUSTOR',
      title: '5. ANNULAR COMBUSTOR',
      sub: '18 FUEL INJECTORS • 1.08 kg/s JET-A1 • 1,407 °C (1,680 K)',
      station: 'STN 4 • TIT PEAK',
      pBar: '38.4', tC: '1407', vel: '180 m/s',
      callout: { label: 'ISOBARIC HEAT ADDITION • 41.7:1 AFR', color: '#F59E0B', side: 'comb' },
    },
    hpt_extraction: {
      phase: '07 // HP TURBINE',
      title: '6. HP TURBINE (N2)',
      sub: '2 STAGES • EXTRACTS 22.8 MW → DRIVES 10-STAGE HPC',
      station: 'STN 45 • HPT EXIT',
      pBar: '9.08', tC: '922', vel: '340 m/s',
      callout: { label: 'N2 OUTER HOLLOW SHAFT • 11,500 RPM', color: '#FB7185', side: 'hpt' },
    },
    lpt_extraction: {
      phase: '08 // LP TURBINE',
      title: '7. LP TURBINE (N1)',
      sub: '5 DIVERGING STAGES • EXTRACTS 24.5 MW → FAN + LPC',
      station: 'STN 5 • LPT EXIT',
      pBar: '1.63', tC: '512', vel: '410 m/s',
      callout: { label: 'N1 INNER SHAFT • 3,200 RPM', color: '#14B8A6', side: 'lpt' },
    },
    twin_spool_coaxial: {
      phase: '09 // TWIN-SPOOL',
      title: '8. COAXIAL COUNTER-ROTATION',
      sub: 'N1 INNER (3,200 RPM CW) INSIDE N2 HOLLOW (11,500 RPM CCW)',
      station: 'RATIO N2/N1 = 3.594:1',
      pBar: '40.0', tC: '1407', vel: '47.3 MW',
      callout: { label: 'X-RAY SHAFTS + ACCESSORY GEARBOX', color: '#F5B727', side: 'shafts' },
    },
    nozzle_thrust: {
      phase: '10 // EXHAUST',
      title: '9. CONCENTRIC NOZZLE THRUST',
      sub: '103 kN BYPASS (305 m/s) + 22 kN CORE (490 m/s) = 125 kN',
      station: 'STN 19 / 9 • NOZZLES',
      pBar: '1.63', tC: '512', vel: '490 m/s',
      callout: { label: '82.4% THRUST FROM COLD BYPASS', color: '#F5B727', side: 'aft' },
    },
    exploded_cad: {
      phase: '11 // EXPLODED CAD',
      title: '10. MODULAR CAD ASSEMBLY',
      sub: '7 AXIAL SUBSYSTEMS • COAXIAL DIRECT-DRIVE ARCHITECTURE',
      station: 'AXIAL EXPLODE VIEW',
      pBar: '40.0', tC: '1407', vel: '125 kN',
      callout: { label: 'FAN • LPC • HPC • COMBUSTOR • HPT • LPT • NOZZLE', color: '#F5B727', side: 'top' },
    },
    outro_reassembly: {
      phase: '12 // REASSEMBLY',
      title: 'PNEUMATIC LOCK & SYNC',
      sub: 'BRAYTON CYCLE COMPLETE • OPR 40:1 • BPR 9:1',
      station: 'ALL STATIONS NOMINAL',
      pBar: '40.0', tC: '1407', vel: '125 kN',
      callout: { label: 'TSFC 8.64 g/(kN·s)', color: '#F5B727', side: 'top' },
    },
    end_card: {
      phase: 'SUMMARY // LOCKED',
      title: 'TURBOFAN BRAYTON CYCLE',
      sub: '450 kg/s • 40:1 OPR • 1,680 K TIT • 125 kN TAKEOFF',
      station: 'CFM LEAP / GENX CLASS',
      pBar: '40.0', tC: '1407', vel: '125 kN',
      callout: { label: '103 kN BYPASS + 22 kN CORE', color: '#F5B727', side: 'top' },
    },
  };

  function getActiveCue(timeSec) {
    var cue = SCORE[0];
    for (var i = 0; i < SCORE.length; i++) {
      if (timeSec >= SCORE[i].t - 0.0005) cue = SCORE[i];
      else break;
    }
    return cue;
  }

  function getCameraKeyAt(timeSec) {
    var lastCam = 'orbit_wide';
    var prevCam = 'orbit_wide';
    var cutT = 0;
    var nextT = 60;
    for (var i = 0; i < SCORE.length; i++) {
      if (SCORE[i].camera) {
        if (timeSec >= SCORE[i].t - 0.0005) {
          prevCam = lastCam;
          lastCam = SCORE[i].camera;
          cutT = SCORE[i].t;
        } else {
          nextT = SCORE[i].t;
          break;
        }
      }
    }
    return {
      current: lastCam,
      prev: prevCam,
      cutT: cutT,
      nextT: nextT,
      elapsed: Math.max(0, timeSec - cutT),
    };
  }

  // ============================================================================
  // 3. BLUEPRINT COLORED 3D MATERIALS & GEOMETRY HELPERS
  // ============================================================================
  function addEdgeLines(mesh, colorHex, opacity, clipPlanes) {
    var edges = new THREE.EdgesGeometry(mesh.geometry, 28);
    var mat = new THREE.LineBasicMaterial({
      color: colorHex !== undefined ? colorHex : 0x0B1220,
      transparent: opacity !== undefined && opacity < 1,
      opacity: opacity !== undefined ? opacity : 0.45,
      clippingPlanes: clipPlanes || null,
    });
    var lines = new THREE.LineSegments(edges, mat);
    mesh.add(lines);
    return lines;
  }

  function makeStdMat(colorHex, opts) {
    opts = opts || {};
    return new THREE.MeshStandardMaterial({
      color: colorHex,
      roughness: opts.roughness !== undefined ? opts.roughness : 0.42,
      metalness: opts.metalness !== undefined ? opts.metalness : 0.52,
      emissive: opts.emissive || 0x000000,
      emissiveIntensity: opts.emissiveIntensity || 0,
      side: opts.side || THREE.FrontSide,
      transparent: !!opts.transparent,
      opacity: opts.opacity !== undefined ? opts.opacity : 1.0,
      clippingPlanes: opts.clippingPlanes || null,
      clipShadows: !!opts.clippingPlanes,
    });
  }

  // Sculpted twisted airfoil blade via ExtrudeGeometry
  function createAirfoilBladeGeo(innerR, outerR, rootChord, tipChord, thickness, twistRad) {
    var len = outerR - innerR;
    var shape = new THREE.Shape();
    var c = rootChord;
    var t = thickness;
    shape.moveTo(-c * 0.5, 0);
    shape.quadraticCurveTo(-c * 0.15, t * 0.68, c * 0.5, 0);
    shape.quadraticCurveTo(-c * 0.10, -t * 0.35, -c * 0.5, 0);

    var geo = new THREE.ExtrudeGeometry(shape, {
      depth: len,
      bevelEnabled: true,
      bevelSegments: 2,
      steps: 10,
      bevelSize: 0.0025,
      bevelThickness: 0.0025,
    });
    // Extrude is along +Z; rotate so blade span is +Y from 0..len, then shift by innerR
    geo.rotateX(-Math.PI / 2);
    var pos = geo.attributes.position;
    for (var i = 0; i < pos.count; i++) {
      var x = pos.getX(i);
      var y = pos.getY(i);
      var z = pos.getZ(i);
      var frac = clamp(y / len, 0, 1);
      var taper = lerp(1.0, tipChord / rootChord, frac);
      var sweepZ = Math.sin(frac * Math.PI) * rootChord * 0.14;
      var ang = lerp(-0.28, twistRad, frac);
      var rx = x * taper * Math.cos(ang) - z * Math.sin(ang);
      var rz = x * taper * Math.sin(ang) + z * Math.cos(ang) + sweepZ;
      pos.setXYZ(i, rx, y + innerR, rz);
    }
    geo.computeVertexNormals();
    return geo;
  }

  // External spur gear with involute-like teeth (XY plane, depth along Z)
  function createSpurGearGeo(pitchR, teeth, thickness, boreR) {
    var addendum = (2 * Math.PI * pitchR / teeth) * 0.28;
    var dedendum = addendum * 1.15;
    var rOuter = pitchR + addendum;
    var rRoot = Math.max(boreR + 0.01, pitchR - dedendum);
    var shape = new THREE.Shape();
    var step = (Math.PI * 2) / teeth;
    for (var i = 0; i < teeth; i++) {
      var a0 = i * step;
      var a1 = a0 + step * 0.18;
      var a2 = a0 + step * 0.32;
      var a3 = a0 + step * 0.56;
      var a4 = a0 + step * 0.70;
      if (i === 0) shape.moveTo(Math.cos(a0) * rRoot, Math.sin(a0) * rRoot);
      else shape.lineTo(Math.cos(a0) * rRoot, Math.sin(a0) * rRoot);
      shape.lineTo(Math.cos(a1) * rRoot, Math.sin(a1) * rRoot);
      shape.lineTo(Math.cos(a2) * rOuter, Math.sin(a2) * rOuter);
      shape.lineTo(Math.cos(a3) * rOuter, Math.sin(a3) * rOuter);
      shape.lineTo(Math.cos(a4) * rRoot, Math.sin(a4) * rRoot);
    }
    shape.closePath();
    if (boreR > 0.004) {
      var hole = new THREE.Path();
      hole.absarc(0, 0, boreR, 0, Math.PI * 2, true);
      shape.holes.push(hole);
    }
    var geo = new THREE.ExtrudeGeometry(shape, {
      depth: thickness,
      bevelEnabled: true,
      bevelSegments: 1,
      bevelSize: 0.002,
      bevelThickness: 0.002,
    });
    geo.translate(0, 0, -thickness * 0.5);
    geo.computeVertexNormals();
    return geo;
  }

  // Helper: LatheGeometry oriented along Z axis (LatheGeometry revolves around Y, so rotateX(PI/2) maps +Y -> +Z)
  function createZLatheGeo(rzPoints, radialSegments) {
    var pts = rzPoints.map(function (p) {
      return new THREE.Vector2(Math.max(0.001, p[0]), p[1]);
    });
    var geo = new THREE.LatheGeometry(pts, radialSegments || 48);
    geo.rotateX(Math.PI / 2);
    geo.computeVertexNormals();
    return geo;
  }

  // ============================================================================
  // 4. TURBOFAN ENGINE 3D SCENE BUILDER (9 DISTINCT ASSEMBLIES)
  // ============================================================================
  function buildTurbofanStage(canvas) {
    var renderer = new THREE.WebGLRenderer({
      canvas: canvas,
      antialias: true,
      powerPreference: 'high-performance',
    });
    renderer.setSize(1080, 1920, false);
    renderer.setPixelRatio(1);
    renderer.localClippingEnabled = true;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.08;
    renderer.setClearColor(0x0B1220, 1);

    var scene = new THREE.Scene();
    scene.fog = new THREE.Fog(0x0B1220, 18, 42);

    var camera = new THREE.PerspectiveCamera(38, 1080 / 1920, 0.1, 100);

    // Post-processing: EffectComposer -> RenderPass -> UnrealBloomPass -> SMAAPass -> OutputPass
    var composer = null;
    var P = (typeof window !== 'undefined') ? window.THREE_POST : null;
    if (P && P.EffectComposer && P.RenderPass && P.UnrealBloomPass && P.SMAAPass && P.OutputPass) {
      composer = new P.EffectComposer(renderer);
      composer.setSize(1080, 1920);
      composer.addPass(new P.RenderPass(scene, camera));
      var bloomPass = new P.UnrealBloomPass(new THREE.Vector2(1080, 1920), 0.28, 0.35, 0.78);
      composer.addPass(bloomPass);
      var smaaPass = new P.SMAAPass(1080, 1920);
      composer.addPass(smaaPass);
      composer.addPass(new P.OutputPass());
    }

    // Studio Blueprint Lighting (hemisphere + key + cyan rim + front fill)
    var hemi = new THREE.HemisphereLight(0xDCE6F7, 0x0B1220, 1.05);
    scene.add(hemi);

    var keyLight = new THREE.DirectionalLight(0xFFFDF8, 1.85);
    keyLight.position.set(5.5, 8.0, 6.5);
    scene.add(keyLight);

    var rimLight = new THREE.DirectionalLight(0x38BDF8, 1.10);
    rimLight.position.set(-6.0, 3.5, -5.0);
    scene.add(rimLight);

    var frontFill = new THREE.DirectionalLight(0x7DD3FC, 0.55);
    frontFill.position.set(3.0, 1.5, 7.0);
    scene.add(frontFill);

    var amberFill = new THREE.PointLight(0xF59E0B, 0.0, 4.5);
    amberFill.position.set(0, 0, -0.38);
    scene.add(amberFill);

    // Blueprint Colored 3D Engineering Grid (#0B1220..#111B2E with #1E3A5F / #00E5FF)
    var studioGroup = new THREE.Group();
    scene.add(studioGroup);

    var floorGeo = new THREE.PlaneGeometry(52, 52);
    floorGeo.rotateX(-Math.PI / 2);
    var floorMat = new THREE.MeshBasicMaterial({ color: 0x0E1729 });
    var floorMesh = new THREE.Mesh(floorGeo, floorMat);
    floorMesh.position.y = -1.72;
    studioGroup.add(floorMesh);

    var gridMajor = new THREE.GridHelper(32, 32, 0x1E3A5F, 0x111B2E);
    gridMajor.position.y = -1.715;
    studioGroup.add(gridMajor);

    var gridRingGeo = new THREE.RingGeometry(2.15, 2.18, 64);
    gridRingGeo.rotateX(-Math.PI / 2);
    var gridRingMat = new THREE.MeshBasicMaterial({
      color: 0x00E5FF,
      transparent: true,
      opacity: 0.24,
      side: THREE.DoubleSide,
    });
    var gridRing = new THREE.Mesh(gridRingGeo, gridRingMat);
    gridRing.position.y = -1.71;
    studioGroup.add(gridRing);

    // Cutaway Clipping Plane (clips +X side; -X side stays solid)
    var cutPlane = new THREE.Plane(new THREE.Vector3(-0.92, -0.39, 0).normalize(), 2.5);
    var coreCutPlane = new THREE.Plane(new THREE.Vector3(-0.92, -0.39, 0).normalize(), 2.5);
    var casingClips = [cutPlane];
    var coreClips = [coreCutPlane];

    // Root Engine Group
    var engineRoot = new THREE.Group();
    scene.add(engineRoot);

    // Axial Subsystem Groups (for Exploded CAD view in Scene 11)
    var gNacelle   = new THREE.Group();
    var gFan       = new THREE.Group();
    var gLPC       = new THREE.Group();
    var gHPC       = new THREE.Group();
    var gCombustor = new THREE.Group();
    var gHPT       = new THREE.Group();
    var gLPT       = new THREE.Group();
    var gShafts    = new THREE.Group();
    var gNozzle    = new THREE.Group();
    var gGearbox   = new THREE.Group();
    var gFlow      = new THREE.Group();

    engineRoot.add(
      gNacelle, gFan, gLPC, gHPC, gCombustor,
      gHPT, gLPT, gShafts, gNozzle, gGearbox, gFlow
    );

    // --------------------------------------------------------------------------
    // ASSEMBLY 1: Outer Nacelle, Splitter Fairing & Core Casing (Clipped)
    // Engine spans z = +1.70 (intake) to z = -1.70 (exhaust)
    // --------------------------------------------------------------------------
    var matNacelleOuter = makeStdMat(0x1E293B, {
      roughness: 0.55,
      metalness: 0.30,
      side: THREE.DoubleSide,
      clippingPlanes: casingClips,
    });
    var matNacelleInner = makeStdMat(0x334155, {
      roughness: 0.52,
      metalness: 0.35,
      side: THREE.DoubleSide,
      clippingPlanes: casingClips,
    });

    // Outer nacelle lofted profile (intake lip at +1.68, max OD 1.02 at +0.6, trailing at -1.25)
    var nacelleProfile = [
      [0.88,  1.66],
      [0.95,  1.70],
      [1.02,  1.42],
      [1.02,  0.55],
      [0.98, -0.35],
      [0.91, -1.05],
      [0.86, -1.26],
      [0.82, -1.26],
      [0.86, -0.95],
      [0.90,  0.20],
      [0.90,  1.38],
      [0.88,  1.66],
    ];
    var nacelleMesh = new THREE.Mesh(createZLatheGeo(nacelleProfile, 56), matNacelleOuter);
    addEdgeLines(nacelleMesh, 0x38BDF8, 0.28, casingClips);
    gNacelle.add(nacelleMesh);

    // Bypass Flow Splitter & Core Cowl (separates 90% bypass from 10% core)
    var coreCasingMat = makeStdMat(0x334155, {
      roughness: 0.50,
      metalness: 0.38,
      side: THREE.DoubleSide,
      clippingPlanes: coreClips,
    });
    var splitterProfile = [
      [0.44,  0.96],
      [0.47,  0.99],
      [0.52,  0.72],
      [0.49,  0.15],
      [0.46, -0.25],
      [0.47, -0.65],
      [0.51, -1.18],
      [0.48, -1.35],
      [0.44, -1.35],
      [0.41, -0.65],
      [0.37, -0.18],
      [0.38,  0.30],
      [0.42,  0.75],
      [0.44,  0.96],
    ];
    var coreCasingMesh = new THREE.Mesh(createZLatheGeo(splitterProfile, 48), coreCasingMat);
    addEdgeLines(coreCasingMesh, 0x38BDF8, 0.26, coreClips);
    gNacelle.add(coreCasingMesh);

    // Top Pylon Mount Bracket (sculpted aerodynamic fairing on top of nacelle)
    var pylonShape = new THREE.Shape();
    pylonShape.moveTo(0.85, -0.85);
    pylonShape.lineTo(1.22, -0.65);
    pylonShape.lineTo(1.26,  0.45);
    pylonShape.lineTo(0.95,  0.55);
    pylonShape.closePath();
    var pylonGeo = new THREE.ExtrudeGeometry(pylonShape, {
      depth: 0.14,
      bevelEnabled: true,
      bevelSegments: 2,
      bevelSize: 0.012,
      bevelThickness: 0.012,
    });
    pylonGeo.translate(0, 0, -0.07);
    pylonGeo.rotateY(Math.PI / 2);
    var pylonMesh = new THREE.Mesh(pylonGeo, matNacelleInner);
    addEdgeLines(pylonMesh, 0x38BDF8, 0.32, casingClips);
    gNacelle.add(pylonMesh);

    // --------------------------------------------------------------------------
    // ASSEMBLY 2: Wide-Chord Fan & Spinner (N1 Inner Spool, +Z CW, 18 blades)
    // --------------------------------------------------------------------------
    var n1Rotors = []; // All groups spinning at +omega_N1 on .rotation.z
    var n2Rotors = []; // All groups spinning at -3.594 * omega_N1 on .rotation.z

    var fanRotorGroup = new THREE.Group();
    fanRotorGroup.position.z = 1.24;
    gFan.add(fanRotorGroup);
    n1Rotors.push(fanRotorGroup);

    var matSpinner = makeStdMat(0x64748B, { roughness: 0.40, metalness: 0.58 });
    var matFanBlade = makeStdMat(0x7DD3FC, { roughness: 0.38, metalness: 0.62 });
    var matFanHub = makeStdMat(0x94A3B8, { roughness: 0.38, metalness: 0.62 });

    // Sculpted conical spinner (z = +0.08 to +0.44 local)
    var spinnerGeo = createZLatheGeo([
      [0.002, 0.36],
      [0.08,  0.28],
      [0.18,  0.14],
      [0.264, 0.00],
      [0.264,-0.08],
      [0.002,-0.08],
    ], 40);
    var spinnerMesh = new THREE.Mesh(spinnerGeo, matSpinner);
    addEdgeLines(spinnerMesh, 0x0B1220, 0.35);
    fanRotorGroup.add(spinnerMesh);

    // Spiral stripe on spinner (visualizes 3,200 RPM rotation clearly)
    var spiralPts = [];
    for (var sp = 0; sp <= 24; sp++) {
      var sf = sp / 24;
      var sr = lerp(0.03, 0.255, sf);
      var sz = lerp(0.32, 0.02, sf);
      var sa = sf * Math.PI * 1.4;
      spiralPts.push(new THREE.Vector3(Math.cos(sa) * sr, Math.sin(sa) * sr, sz));
    }
    var spiralCurve = new THREE.CatmullRomCurve3(spiralPts);
    var spiralGeo = new THREE.TubeGeometry(spiralCurve, 24, 0.011, 8, false);
    var spiralMesh = new THREE.Mesh(spiralGeo, makeStdMat(0xF5B727, {
      roughness: 0.35,
      metalness: 0.30,
      emissive: 0xF5B727,
      emissiveIntensity: 0.28,
    }));
    fanRotorGroup.add(spiralMesh);

    // Fan Hub Disc (Cylinder wrapped in child mesh with rotation.x = PI/2)
    var fanHubMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.27, 0.27, 0.14, 36), matFanHub);
    fanHubMesh.rotation.x = Math.PI / 2;
    addEdgeLines(fanHubMesh, 0x0B1220, 0.35);
    fanRotorGroup.add(fanHubMesh);

    // 18 Swept Wide-Chord Titanium Fan Blades
    var fanBladeGeo = createAirfoilBladeGeo(0.255, 0.87, 0.22, 0.16, 0.026, 0.72);
    for (var fb = 0; fb < 18; fb++) {
      var bladeHolder = new THREE.Group();
      bladeHolder.rotation.z = (fb / 18) * Math.PI * 2;
      var bladeMesh = new THREE.Mesh(fanBladeGeo, matFanBlade);
      addEdgeLines(bladeMesh, 0x0B1220, 0.28);
      bladeHolder.add(bladeMesh);
      fanRotorGroup.add(bladeHolder);
    }

    // --------------------------------------------------------------------------
    // ASSEMBLY 3: 3-Stage LP Compressor Booster (N1 Inner Spool, +Z CW)
    // --------------------------------------------------------------------------
    var matLPC = makeStdMat(0x2563EB, { roughness: 0.42, metalness: 0.55 });
    var matLPCStator = makeStdMat(0x1D4ED8, { roughness: 0.46, metalness: 0.50 });
    var lpcRotorGroup = new THREE.Group();
    gLPC.add(lpcRotorGroup);
    n1Rotors.push(lpcRotorGroup);

    var lpcStages = [
      { z: 0.82, rHub: 0.22, rTip: 0.39, blades: 24, chord: 0.055 },
      { z: 0.68, rHub: 0.24, rTip: 0.38, blades: 28, chord: 0.048 },
      { z: 0.54, rHub: 0.26, rTip: 0.37, blades: 32, chord: 0.044 },
    ];
    lpcStages.forEach(function (stg, idx) {
      var drum = new THREE.Mesh(new THREE.CylinderGeometry(stg.rHub, stg.rHub + 0.01, 0.08, 32), matLPC);
      drum.rotation.x = Math.PI / 2;
      drum.position.z = stg.z;
      addEdgeLines(drum, 0x0B1220, 0.35);
      lpcRotorGroup.add(drum);

      var bGeo = createAirfoilBladeGeo(stg.rHub - 0.01, stg.rTip, stg.chord, stg.chord * 0.85, 0.012, 0.52);
      for (var b = 0; b < stg.blades; b++) {
        var bh = new THREE.Group();
        bh.position.z = stg.z;
        bh.rotation.z = (b / stg.blades) * Math.PI * 2;
        var bm = new THREE.Mesh(bGeo, matLPC);
        bh.add(bm);
        lpcRotorGroup.add(bh);
      }

      // Stationary Stator Ring between stages
      var statorRing = new THREE.Mesh(
        new THREE.TorusGeometry(stg.rTip + 0.015, 0.012, 8, 36),
        matLPCStator
      );
      statorRing.position.z = stg.z - 0.065;
      gLPC.add(statorRing);
    });

    // --------------------------------------------------------------------------
    // ASSEMBLY 4: 10-Stage HP Compressor (N2 Outer Hollow Spool, -Z CCW)
    // --------------------------------------------------------------------------
    var matHPC = makeStdMat(0x6366F1, { roughness: 0.40, metalness: 0.58 });
    var matHPCDrum = makeStdMat(0x4F46E5, { roughness: 0.42, metalness: 0.55 });
    var hpcRotorGroup = new THREE.Group();
    gHPC.add(hpcRotorGroup);
    n2Rotors.push(hpcRotorGroup);

    // Converging HPC rotor drum (z = +0.34 down to -0.18)
    var hpcDrumGeo = createZLatheGeo([
      [0.24,  0.35],
      [0.31, -0.20],
      [0.14, -0.20],
      [0.14,  0.35],
      [0.24,  0.35],
    ], 36);
    var hpcDrumMesh = new THREE.Mesh(hpcDrumGeo, matHPCDrum);
    addEdgeLines(hpcDrumMesh, 0x0B1220, 0.32);
    hpcRotorGroup.add(hpcDrumMesh);

    for (var hs = 0; hs < 10; hs++) {
      var hf = hs / 9;
      var hz = lerp(0.32, -0.17, hf);
      var hrHub = lerp(0.24, 0.305, hf);
      var hrTip = lerp(0.365, 0.348, hf); // Shrinking annulus for 40:1 compression
      var hCount = 28 + hs * 2;
      var hChord = lerp(0.036, 0.022, hf);
      var hbGeo = createAirfoilBladeGeo(hrHub - 0.008, hrTip, hChord, hChord * 0.85, 0.008, 0.45);
      for (var hb = 0; hb < hCount; hb++) {
        var hbh = new THREE.Group();
        hbh.position.z = hz;
        hbh.rotation.z = (hb / hCount) * Math.PI * 2 + hs * 0.12;
        var hbm = new THREE.Mesh(hbGeo, matHPC);
        hbh.add(hbm);
        hpcRotorGroup.add(hbh);
      }
    }

    // --------------------------------------------------------------------------
    // ASSEMBLY 5: Annular Combustor (18 Nozzles, Manifold, Perforated Liner, Flame)
    // --------------------------------------------------------------------------
    var matCombustor = makeStdMat(0xD97706, {
      roughness: 0.45,
      metalness: 0.48,
      side: THREE.DoubleSide,
      clippingPlanes: coreClips,
    });
    var matInjector = makeStdMat(0xF59E0B, { roughness: 0.38, metalness: 0.55 });
    var matFlame = makeStdMat(0xFF6B00, {
      roughness: 0.35,
      metalness: 0.0,
      emissive: 0xFF6B00,
      emissiveIntensity: 1.45,
      transparent: true,
      opacity: 0.92,
    });

    // Outer & Inner Perforated Annular Liner (z = -0.22 to -0.54, clipped for flame visibility)
    var combOuterGeo = createZLatheGeo([
      [0.34, -0.23],
      [0.40, -0.32],
      [0.40, -0.46],
      [0.36, -0.54],
    ], 40);
    var combOuterMesh = new THREE.Mesh(combOuterGeo, matCombustor);
    addEdgeLines(combOuterMesh, 0x0B1220, 0.42, coreClips);
    gCombustor.add(combOuterMesh);

    var combInnerGeo = createZLatheGeo([
      [0.24, -0.23],
      [0.21, -0.34],
      [0.22, -0.46],
      [0.25, -0.54],
    ], 40);
    var combInnerMesh = new THREE.Mesh(combInnerGeo, matCombustor);
    addEdgeLines(combInnerMesh, 0x0B1220, 0.36, coreClips);
    gCombustor.add(combInnerMesh);

    // Fuel Manifold Ring (TubeGeometry)
    var fuelRing = new THREE.Mesh(new THREE.TorusGeometry(0.425, 0.013, 10, 48), matInjector);
    fuelRing.position.z = -0.26;
    addEdgeLines(fuelRing, 0x0B1220, 0.30);
    gCombustor.add(fuelRing);

    // 18 Fuel Injector Stems (smooth TubeGeometry curves)
    for (var fi = 0; fi < 18; fi++) {
      var fa = (fi / 18) * Math.PI * 2;
      var ca = Math.cos(fa);
      var sa2 = Math.sin(fa);
      var injCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(ca * 0.425, sa2 * 0.425, -0.26),
        new THREE.Vector3(ca * 0.36,  sa2 * 0.36,  -0.29),
        new THREE.Vector3(ca * 0.31,  sa2 * 0.31,  -0.32),
      ]);
      var injMesh = new THREE.Mesh(new THREE.TubeGeometry(injCurve, 8, 0.0085, 6, false), matInjector);
      gCombustor.add(injMesh);
    }

    // Swirling Toroidal Flame Ring
    var flameRing = new THREE.Mesh(new THREE.TorusGeometry(0.305, 0.048, 16, 48), matFlame);
    flameRing.position.z = -0.39;
    gCombustor.add(flameRing);

    // --------------------------------------------------------------------------
    // ASSEMBLY 6: 2-Stage HP Turbine (N2 Outer Hollow Spool, -Z CCW)
    // --------------------------------------------------------------------------
    var matHPT = makeStdMat(0xFB7185, {
      roughness: 0.40,
      metalness: 0.52,
      emissive: 0xF97316,
      emissiveIntensity: 0.22,
    });
    var hptRotorGroup = new THREE.Group();
    gHPT.add(hptRotorGroup);
    n2Rotors.push(hptRotorGroup);

    var hptStages = [
      { z: -0.60, rHub: 0.25, rTip: 0.365, blades: 44, chord: 0.036 },
      { z: -0.71, rHub: 0.24, rTip: 0.380, blades: 48, chord: 0.038 },
    ];
    hptStages.forEach(function (stg) {
      var disc = new THREE.Mesh(new THREE.CylinderGeometry(stg.rHub, stg.rHub, 0.06, 36), matHPT);
      disc.rotation.x = Math.PI / 2;
      disc.position.z = stg.z;
      addEdgeLines(disc, 0x0B1220, 0.32);
      hptRotorGroup.add(disc);

      var bGeo = createAirfoilBladeGeo(stg.rHub - 0.008, stg.rTip, stg.chord, stg.chord * 0.85, 0.011, -0.58);
      for (var b = 0; b < stg.blades; b++) {
        var bh = new THREE.Group();
        bh.position.z = stg.z;
        bh.rotation.z = (b / stg.blades) * Math.PI * 2;
        var bm = new THREE.Mesh(bGeo, matHPT);
        bh.add(bm);
        hptRotorGroup.add(bh);
      }
    });

    // --------------------------------------------------------------------------
    // ASSEMBLY 7: 5-Stage LP Turbine (N1 Inner Spool, +Z CW)
    // --------------------------------------------------------------------------
    var matLPT = makeStdMat(0x14B8A6, { roughness: 0.42, metalness: 0.55 });
    var lptRotorGroup = new THREE.Group();
    gLPT.add(lptRotorGroup);
    n1Rotors.push(lptRotorGroup);

    for (var ls = 0; ls < 5; ls++) {
      var lf = ls / 4;
      var lz = lerp(-0.84, -1.24, lf);
      var lrHub = lerp(0.22, 0.17, lf);
      var lrTip = lerp(0.39, 0.46, lf); // Diverging turbine annulus
      var lCount = 38 + ls * 4;
      var lChord = lerp(0.036, 0.044, lf);

      var lDisc = new THREE.Mesh(new THREE.CylinderGeometry(lrHub, lrHub, 0.055, 32), matLPT);
      lDisc.rotation.x = Math.PI / 2;
      lDisc.position.z = lz;
      addEdgeLines(lDisc, 0x0B1220, 0.32);
      lptRotorGroup.add(lDisc);

      var lbGeo = createAirfoilBladeGeo(lrHub - 0.008, lrTip, lChord, lChord * 0.85, 0.010, 0.55);
      for (var lb = 0; lb < lCount; lb++) {
        var lbh = new THREE.Group();
        lbh.position.z = lz;
        lbh.rotation.z = (lb / lCount) * Math.PI * 2 + ls * 0.15;
        var lbm = new THREE.Mesh(lbGeo, matLPT);
        lbh.add(lbm);
        lptRotorGroup.add(lbh);
      }
    }

    // --------------------------------------------------------------------------
    // ASSEMBLY 8: Coaxial Twin-Spool Shafts + Accessory Gearbox (3-shaft / meshing)
    // --------------------------------------------------------------------------
    var matN1Shaft = makeStdMat(0x38BDF8, {
      roughness: 0.36,
      metalness: 0.64,
      emissive: 0x0EA5E9,
      emissiveIntensity: 0.22,
    });
    var matN2Shaft = makeStdMat(0xA855F7, {
      roughness: 0.36,
      metalness: 0.64,
      emissive: 0x9333EA,
      emissiveIntensity: 0.22,
    });
    var matSplineAccent = makeStdMat(0xF5B727, { roughness: 0.38, metalness: 0.55 });

    // N1 Inner Solid Shaft (OD 0.11m -> r=0.055, length 2.52m from Fan z=1.24 to LPT z=-1.26)
    var n1ShaftGroup = new THREE.Group();
    gShafts.add(n1ShaftGroup);
    n1Rotors.push(n1ShaftGroup);

    var n1Cyl = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 2.52, 24), matN1Shaft);
    n1Cyl.rotation.x = Math.PI / 2;
    n1Cyl.position.z = -0.01;
    addEdgeLines(n1Cyl, 0x0B1220, 0.30);
    n1ShaftGroup.add(n1Cyl);

    // Visual spline ribs on N1 shaft so CW spin is unmistakable
    for (var sr1 = 0; sr1 < 4; sr1++) {
      var rib1 = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.125, 2.40), matSplineAccent);
      rib1.position.z = -0.01;
      rib1.rotation.z = (sr1 / 4) * Math.PI;
      n1ShaftGroup.add(rib1);
    }

    // N2 Outer Hollow Shaft (OD 0.18m -> r=0.090, ID 0.13m, spans HPC z=0.36 to HPT z=-0.73)
    var n2ShaftGroup = new THREE.Group();
    gShafts.add(n2ShaftGroup);
    n2Rotors.push(n2ShaftGroup);

    var n2HollowGeo = createZLatheGeo([
      [0.068,  0.36],
      [0.092,  0.36],
      [0.092, -0.73],
      [0.068, -0.73],
      [0.068,  0.36],
    ], 28);
    var n2Mesh = new THREE.Mesh(n2HollowGeo, matN2Shaft);
    addEdgeLines(n2Mesh, 0x0B1220, 0.32);
    n2ShaftGroup.add(n2Mesh);

    // Visual helical collar markers on N2 hollow shaft
    for (var sr2 = 0; sr2 < 6; sr2++) {
      var collar = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.20, 0.06), matSplineAccent);
      collar.position.z = lerp(0.28, -0.66, sr2 / 5);
      collar.rotation.z = sr2 * 0.55;
      n2ShaftGroup.add(collar);
    }

    // Accessory Gearbox Drive Train (External Meshing Gears: Z1=18 -> Z2=30 -> Z3=15)
    // Satisfies Kinematics Law: ω_driven = -ω_driver * (Z_driver / Z_driven) & (+, -, +)
    gGearbox.position.set(0, -0.58, 0.12);
    var matGear1 = makeStdMat(0xA855F7, { roughness: 0.38, metalness: 0.62 });
    var matGear2 = makeStdMat(0xF5B727, { roughness: 0.38, metalness: 0.62 });
    var matGear3 = makeStdMat(0x38BDF8, { roughness: 0.38, metalness: 0.62 });

    var g1 = new THREE.Group(); // Z1 = 18, pitchR = 0.09
    var g2 = new THREE.Group(); // Z2 = 30, pitchR = 0.15, center at y = -(0.09 + 0.15) = -0.24
    var g3 = new THREE.Group(); // Z3 = 15, pitchR = 0.075, center at y = -0.24 - (0.15 + 0.075) = -0.465
    g2.position.y = -0.242;
    g3.position.y = -0.469;

    var g1Mesh = new THREE.Mesh(createSpurGearGeo(0.09, 18, 0.042, 0.025), matGear1);
    var g2Mesh = new THREE.Mesh(createSpurGearGeo(0.15, 30, 0.042, 0.032), matGear2);
    var g3Mesh = new THREE.Mesh(createSpurGearGeo(0.075, 15, 0.042, 0.020), matGear3);
    addEdgeLines(g1Mesh, 0x0B1220, 0.35);
    addEdgeLines(g2Mesh, 0x0B1220, 0.35);
    addEdgeLines(g3Mesh, 0x0B1220, 0.35);
    g1.add(g1Mesh);
    g2.add(g2Mesh);
    g3.add(g3Mesh);
    gGearbox.add(g1, g2, g3);

    // --------------------------------------------------------------------------
    // ASSEMBLY 9: Concentric Exhaust Nozzle & Centerbody Plug
    // --------------------------------------------------------------------------
    var matPlug = makeStdMat(0x334155, { roughness: 0.48, metalness: 0.45 });
    var plugGeo = createZLatheGeo([
      [0.17,  -1.26],
      [0.18,  -1.36],
      [0.11,  -1.56],
      [0.002, -1.72],
    ], 36);
    var plugMesh = new THREE.Mesh(plugGeo, matPlug);
    addEdgeLines(plugMesh, 0x38BDF8, 0.25);
    gNozzle.add(plugMesh);

    var coreNozzleLip = new THREE.Mesh(
      createZLatheGeo([
        [0.48, -1.32],
        [0.44, -1.52],
        [0.41, -1.52],
        [0.44, -1.32],
      ], 40),
      makeStdMat(0x1E293B, { roughness: 0.50, metalness: 0.42, side: THREE.DoubleSide, clippingPlanes: coreClips })
    );
    addEdgeLines(coreNozzleLip, 0x38BDF8, 0.28, coreClips);
    gNozzle.add(coreNozzleLip);

    // --------------------------------------------------------------------------
    // AIRFLOW STREAMLINE RIBBONS (TubeGeometry) & INSTANCED PARTICLES
    // --------------------------------------------------------------------------
    var bypassStreamMat = new THREE.MeshBasicMaterial({
      color: 0x38BDF8,
      transparent: true,
      opacity: 0.55,
    });
    var coreStreamMat = new THREE.MeshBasicMaterial({
      color: 0xF97316,
      transparent: true,
      opacity: 0.72,
    });

    // 6 smooth bypass streamline ribbons around upper & lower duct
    var bypassAngles = [0.45, 1.15, 2.05, 2.75, 3.85, 5.15];
    bypassAngles.forEach(function (ang) {
      var c = Math.cos(ang), s = Math.sin(ang);
      var curve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(c * 0.72, s * 0.72,  1.85),
        new THREE.Vector3(c * 0.70, s * 0.70,  1.10),
        new THREE.Vector3(c * 0.68, s * 0.68,  0.20),
        new THREE.Vector3(c * 0.66, s * 0.66, -0.80),
        new THREE.Vector3(c * 0.62, s * 0.62, -1.85),
      ]);
      var ribbon = new THREE.Mesh(new THREE.TubeGeometry(curve, 32, 0.011, 6, false), bypassStreamMat);
      gFlow.add(ribbon);
    });

    // InstancedMesh aerodynamic particles (180 bypass cold + 90 core hot)
    var P_COUNT = 270;
    var pGeo = new THREE.CylinderGeometry(0.010, 0.010, 0.16, 6);
    pGeo.rotateX(Math.PI / 2);
    var pMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
    var pInst = new THREE.InstancedMesh(pGeo, pMat, P_COUNT);
    pInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    gFlow.add(pInst);

    var pSeeds = [];
    for (var pi = 0; pi < P_COUNT; pi++) {
      var isCore = pi >= 180;
      pSeeds.push({
        isCore: isCore,
        phase: (pi * 0.6180339) % 1,
        angle: ((pi * 2.39996) % (Math.PI * 2)),
        radFrac: ((pi * 0.37) % 1),
        speed: isCore ? 0.58 : 0.42,
      });
    }
    var dummy = new THREE.Object3D();
    var pColor = new THREE.Color();

    // ============================================================================
    // 5. CAMERA RIG & BOUNDING-SAFE TARGETS (HERO FITS y=390..1460, x=60..1020)
    //    ALL cutaway presets strictly on +X (pos[0] > 0) to prevent -X nacelle occlusion
    // ============================================================================
    var CAM_PRESETS = {
      orbit_wide:       { pos: [ 7.6,  2.2,  7.8], target: [ 0.0, -0.16,  0.00], fov: 38 },
      macro_zoom_front: { pos: [ 6.4,  1.8,  6.8], target: [ 0.0, -0.16,  0.10], fov: 38 },
      front_3q_fan:     { pos: [ 4.8,  1.4,  6.2], target: [ 0.0, -0.14,  1.05], fov: 38 },
      orbit_left_fan:   { pos: [ 2.6,  2.0,  7.2], target: [ 0.0, -0.14,  1.05], fov: 38 },
      side_section:     { pos: [ 9.8,  0.8,  0.4], target: [ 0.0, -0.16,  0.00], fov: 38 },
      crane_up_duct:    { pos: [ 8.6,  2.8,  2.8], target: [ 0.0, -0.16,  0.00], fov: 38 },
      orbit_right:      { pos: [ 7.4,  1.6, -4.8], target: [ 0.0, -0.16, -0.10], fov: 38 },
      macro_lpc:        { pos: [ 6.8,  1.1,  2.6], target: [ 0.0, -0.16,  0.65], fov: 38 },
      pan_core_aft:     { pos: [ 7.0,  1.2,  1.4], target: [ 0.0, -0.16,  0.30], fov: 38 },
      macro_hpc:        { pos: [ 6.8,  1.0,  1.6], target: [ 0.0, -0.16,  0.08], fov: 38 },
      crane_sweep_hpc:  { pos: [ 7.0,  1.9, -0.8], target: [ 0.0, -0.16,  0.02], fov: 38 },
      orbit_left_hpc:   { pos: [ 6.4,  1.4, -2.8], target: [ 0.0, -0.16,  0.05], fov: 38 },
      macro_combustor:  { pos: [ 6.8,  1.0,  0.4], target: [ 0.0, -0.16, -0.38], fov: 38 },
      orbit_combustor:  { pos: [ 6.4,  1.4, -2.4], target: [ 0.0, -0.16, -0.38], fov: 38 },
      crane_up_flame:   { pos: [ 6.8,  2.2, -1.6], target: [ 0.0, -0.16, -0.38], fov: 38 },
      macro_hpt:        { pos: [ 6.8,  1.0, -0.4], target: [ 0.0, -0.16, -0.65], fov: 38 },
      orbit_right_hpt:  { pos: [ 6.6,  1.4, -2.6], target: [ 0.0, -0.16, -0.65], fov: 38 },
      pan_shaft_n2:     { pos: [ 7.2,  1.1,  0.4], target: [ 0.0, -0.16, -0.25], fov: 38 },
      macro_lpt:        { pos: [ 6.8,  1.0, -1.8], target: [ 0.0, -0.16, -1.05], fov: 38 },
      crane_sweep_lpt:  { pos: [ 6.8,  1.8, -3.2], target: [ 0.0, -0.16, -1.05], fov: 38 },
      orbit_left_lpt:   { pos: [ 6.4,  1.4, -3.6], target: [ 0.0, -0.16, -1.05], fov: 38 },
      xray_shafts:      { pos: [ 8.6,  0.9,  1.0], target: [ 0.0, -0.24, -0.05], fov: 38 },
      orbit_wide_shaft: { pos: [ 7.4,  1.8,  3.8], target: [ 0.0, -0.22, -0.05], fov: 38 },
      pan_n1_n2:        { pos: [ 7.2,  0.7,  2.2], target: [ 0.0, -0.24,  0.05], fov: 38 },
      rear_3q_nozzle:   { pos: [ 6.2,  1.4, -6.2], target: [ 0.0, -0.14, -1.05], fov: 38 },
      crane_aft_wide:   { pos: [ 6.8,  2.2, -6.4], target: [ 0.0, -0.16, -0.65], fov: 38 },
      orbit_right_aft:  { pos: [ 5.8,  1.6, -6.6], target: [ 0.0, -0.14, -0.90], fov: 38 },
      iso_exploded:     { pos: [13.8,  4.0,  9.2], target: [ 0.0, -0.10, -0.15], fov: 40 },
      orbit_exploded:   { pos: [13.6,  3.6, -8.6], target: [ 0.0, -0.10, -0.15], fov: 40 },
      crane_up_iso:     { pos: [14.0,  4.6,  7.4], target: [ 0.0, -0.10, -0.15], fov: 40 },
      orbit_wide_hero:  { pos: [ 7.6,  2.2,  7.0], target: [ 0.0, -0.16,  0.00], fov: 38 },
      hero_lock_front:  { pos: [ 6.4,  1.8,  7.6], target: [ 0.0, -0.16,  0.00], fov: 38 },
    };

    // --------------------------------------------------------------------------
    // 6. DETERMINISTIC RENDER UPDATE AT ANY timeSec (0..60s)
    // --------------------------------------------------------------------------
    function updateAtTime(timeSec) {
      var t = clamp(timeSec, 0, 60);

      // 1. Continuous Twin-Spool Kinematics (Exact 3.594:1 N2/N1 ratio, opposite signs)
      // Visual angular velocity scaled for clear 30fps readability while locking exact ratio
      var omegaN1 = 2.6;                   // rad/s visual CW (+Z)
      var omegaN2 = -omegaN1 * 3.594;      // rad/s visual CCW (-Z)
      var rotN1 = omegaN1 * t;
      var rotN2 = omegaN2 * t;

      for (var i = 0; i < n1Rotors.length; i++) {
        n1Rotors[i].rotation.z = rotN1;
      }
      for (var j = 0; j < n2Rotors.length; j++) {
        n2Rotors[j].rotation.z = rotN2;
      }

      // Accessory Gearbox external meshing gears:
      // g1 driven directly by N2 (-Z), g2 = -g1*(18/30), g3 = -g2*(30/15)
      g1.rotation.z = rotN2 * 0.5;
      g2.rotation.z = -g1.rotation.z * (18 / 30);
      g3.rotation.z = -g2.rotation.z * (30 / 15);

      // 2. Cutaway Plane & X-Ray Isolation Choreography
      var cutOpen = smoothstep(1.875, 2.75, t);
      var reclose = smoothstep(56.250, 57.10, t);
      var activeCut = cutOpen * (1 - reclose);
      // Slide plane constant from +2.20 (closed) to +0.02 (half-cut open)
      cutPlane.constant = lerp(2.20, 0.02, activeCut);
      coreCutPlane.constant = lerp(2.20, 0.02, activeCut);

      // Scene 9 X-Ray Casing Isolation (39.375..45.000s)
      var xrayIn = smoothstep(39.375, 40.15, t) * (1 - smoothstep(44.20, 45.00, t));
      matNacelleOuter.transparent = xrayIn > 0.01;
      matNacelleOuter.opacity = lerp(1.0, 0.14, xrayIn);
      coreCasingMat.transparent = xrayIn > 0.01;
      coreCasingMat.opacity = lerp(1.0, 0.16, xrayIn);
      gGearbox.visible = xrayIn > 0.05 || (t >= 50.625 && t <= 56.250);

      // 3. Combustor Flame Intensity & Amber Light Pulse
      var combBoost = 1.0 + 0.45 * smoothstep(22.50, 23.20, t) * (1 - smoothstep(27.50, 28.50, t));
      matFlame.emissiveIntensity = 0.72 * combBoost;
      amberFill.intensity = (0.85 + 0.55 * Math.sin(t * 14.0) * 0.15) * combBoost;
      flameRing.scale.setScalar(1.0 + 0.03 * Math.sin(t * 18.0));

      // 4. Exploded CAD Axial Separation (Scene 11: 50.625..56.250s -> snaps back at 56.250s)
      var expFactor = smoothstep(50.625, 51.65, t) * (1 - smoothstep(56.250, 56.95, t));
      gFan.position.z       = lerp(0,  0.80, expFactor);
      gLPC.position.z       = lerp(0,  0.42, expFactor);
      gHPC.position.z       = lerp(0,  0.14, expFactor);
      gCombustor.position.z = lerp(0, -0.14, expFactor);
      gHPT.position.z       = lerp(0, -0.44, expFactor);
      gLPT.position.z       = lerp(0, -0.74, expFactor);
      gNozzle.position.z    = lerp(0, -1.02, expFactor);
      gNacelle.position.y   = lerp(0,  0.36, expFactor);

      // 5. Airflow Particles (Bypass 90% Cold Cyan + Core 10% Compression->Combustion->Exhaust)
      gFlow.visible = expFactor < 0.25;
      for (var k = 0; k < P_COUNT; k++) {
        var sd = pSeeds[k];
        var prog = (sd.phase + t * sd.speed) % 1;
        var pz = lerp(2.05, -2.35, prog);
        var pr = 0.5;
        if (!sd.isCore) {
          // Cold bypass duct: r between 0.52 and 0.85
          pr = lerp(0.54, 0.84, sd.radFrac);
          if (pz < -1.25) pr *= lerp(1.0, 0.92, clamp((-1.25 - pz) / 1.1, 0, 1));
          pColor.setHex(0x38BDF8);
        } else {
          // Core path: shrinks in HPC, expands in Turbine/Nozzle
          var coreR = 0.34;
          if (pz > 0.35) coreR = lerp(0.36, 0.31, clamp((1.2 - pz) / 0.85, 0, 1));
          else if (pz > -0.22) coreR = lerp(0.31, 0.33, clamp((0.35 - pz) / 0.57, 0, 1));
          else if (pz > -0.58) coreR = 0.31;
          else coreR = lerp(0.31, 0.41, clamp((-0.58 - pz) / 0.75, 0, 1));
          pr = coreR * lerp(0.76, 0.96, sd.radFrac);

          if (pz > 0.35) pColor.setHex(0x60A5FA);
          else if (pz > -0.22) pColor.setHex(0x818CF8);
          else if (pz > -0.60) pColor.setHex(0xFBBF24);
          else pColor.setHex(0xFB7185);
        }
        var swirl = sd.angle + prog * (sd.isCore ? 2.4 : 0.6);
        dummy.position.set(Math.cos(swirl) * pr, Math.sin(swirl) * pr, pz);
        dummy.scale.set(1, 1, sd.isCore && pz < -0.55 ? 1.6 : 1.0);
        dummy.updateMatrix();
        pInst.setMatrixAt(k, dummy.matrix);
        pInst.setColorAt(k, pColor);
      }
      pInst.instanceMatrix.needsUpdate = true;
      if (pInst.instanceColor) pInst.instanceColor.needsUpdate = true;

      // 6. Smooth Damped Camera Transition (Zero Bounce / Zero Dancing)
      var camInfo = getCameraKeyAt(t);
      var cFrom = CAM_PRESETS[camInfo.prev] || CAM_PRESETS.orbit_wide;
      var cTo = CAM_PRESETS[camInfo.current] || CAM_PRESETS.orbit_wide;
      var blend = dampedLerp(0, 1, clamp(camInfo.elapsed / 0.85, 0, 1));

      // Gentle slow drift within each shot (strictly monotonic, no sinusoidal bob)
      var drift = clamp(camInfo.elapsed * 0.045, 0, 0.28);
      var cx = lerp(cFrom.pos[0], cTo.pos[0], blend);
      var cy = lerp(cFrom.pos[1], cTo.pos[1], blend);
      var cz = lerp(cFrom.pos[2], cTo.pos[2], blend);
      var tx = lerp(cFrom.target[0], cTo.target[0], blend);
      var ty = lerp(cFrom.target[1], cTo.target[1], blend);
      var tz = lerp(cFrom.target[2], cTo.target[2], blend);

      // Subtle slow orbit angle around target Y
      var orbitSign = (Math.floor(camInfo.cutT) % 2 === 0) ? 1 : -1;
      var angleDrift = orbitSign * drift * 0.25;
      var dx = cx - tx, dz = cz - tz;
      var rx = dx * Math.cos(angleDrift) - dz * Math.sin(angleDrift);
      var rz = dx * Math.sin(angleDrift) + dz * Math.cos(angleDrift);

      camera.position.set(tx + rx, cy, tz + rz);
      camera.fov = lerp(cFrom.fov, cTo.fov, blend);
      camera.updateProjectionMatrix();
      camera.lookAt(tx, ty, tz);

      if (composer) composer.render();
      else renderer.render(scene, camera);
    }

    return {
      updateAtTime: updateAtTime,
      dispose: function () {
        if (composer && composer.dispose) composer.dispose();
        renderer.dispose();
      },
    };
  }

  // ============================================================================
  // 7. MINIMAL BESPOKE REACT HUD (1080x1920, SAFE HERO ZONE y=390..1460)
  // ============================================================================
  window.Stage3DApp = function (props) {
    var timeSec = clamp(Number(props && props.timeSec) || 0, 0, 60);
    var canvasRef = React.useRef(null);
    var engineRef = React.useRef(null);

    React.useLayoutEffect(function () {
      if (!canvasRef.current) return;
      if (!engineRef.current) {
        engineRef.current = buildTurbofanStage(canvasRef.current);
      }
      engineRef.current.updateAtTime(timeSec);
    }, [timeSec]);

    React.useEffect(function () {
      return function () {
        if (engineRef.current) {
          engineRef.current.dispose();
          engineRef.current = null;
        }
      };
    }, []);

    var cue = getActiveCue(timeSec);
    var meta = SCENE_META[cue.scene] || SCENE_META.intro_wide;
    var cueAge = Math.max(0, timeSec - cue.t);
    var blurPulse = cue.motionBlur ? clamp(1 - cueAge / 0.22, 0, 1) : 0;

    // Callout anchor coordinates in clean upper/lower margin bands of safe zone (y=390..1460)
    // Placed at top: 394 or top: 1412 so badges never overlap 3D geometry or airflow particles
    var calloutPosMap = {
      top:    { top: 394,  left: 64 },
      cut:    { top: 394,  right: 64 },
      front:  { top: 394,  left: 64 },
      duct:   { top: 394,  right: 64 },
      lpc:    { top: 1412, left: 64 },
      hpc:    { top: 394,  right: 64 },
      comb:   { top: 394,  left: 64 },
      hpt:    { top: 1412, right: 64 },
      lpt:    { top: 1412, left: 64 },
      shafts: { top: 394,  left: 64 },
      aft:    { top: 1412, right: 64 },
    };
    var cPos = calloutPosMap[meta.callout.side] || calloutPosMap.top;

    var progressPct = (timeSec / 60.0) * 100;

    return e('div', {
      style: {
        position: 'relative',
        width: 1080,
        height: 1920,
        background: 'linear-gradient(180deg, #0B1220 0%, #111B2E 100%)',
        overflow: 'hidden',
        fontFamily: '"Inter", "Segoe UI", system-ui, sans-serif',
        color: '#F3F6FB',
        userSelect: 'none',
      },
    },
      // 3D WebGL Canvas
      e('canvas', {
        ref: canvasRef,
        width: 1080,
        height: 1920,
        style: {
          position: 'absolute',
          inset: 0,
          width: 1080,
          height: 1920,
          display: 'block',
          filter: blurPulse > 0.05 ? 'blur(' + (blurPulse * 2.2).toFixed(2) + 'px)' : 'none',
        },
      }),

      // Subtle Cutaway Divider / Technical Corner Framing Marks
      e('div', {
        style: {
          position: 'absolute',
          top: 382,
          left: 60,
          right: 60,
          height: 1,
          background: 'linear-gradient(90deg, #00E5FF 0%, rgba(56,189,248,0.22) 38%, rgba(255,255,255,0.06) 100%)',
          pointerEvents: 'none',
        },
      }),
      e('div', {
        style: {
          position: 'absolute',
          top: 1472,
          left: 60,
          right: 60,
          height: 1,
          background: 'linear-gradient(90deg, rgba(255,255,255,0.06) 0%, rgba(56,189,248,0.24) 62%, #00E5FF 100%)',
          pointerEvents: 'none',
        },
      }),

      // TOP BESPOKE HEADER (y = 76..350) — Always full opacity (zero cue-boundary dim)
      e('div', {
        style: {
          position: 'absolute',
          top: 76,
          left: 64,
          right: 64,
          opacity: 1,
          pointerEvents: 'none',
        },
      },
        // Phase & Station Row
        e('div', {
          style: {
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            marginBottom: 14,
          },
        },
          e('div', {
            style: {
              display: 'inline-flex',
              alignItems: 'center',
              gap: 10,
              fontSize: 20,
              fontWeight: 700,
              letterSpacing: '0.14em',
              color: '#F5B727',
            },
          },
            e('span', { style: { width: 10, height: 10, background: '#F5B727', display: 'inline-block' } }),
            meta.phase
          ),
          e('div', {
            style: {
              fontSize: 19,
              fontWeight: 600,
              letterSpacing: '0.10em',
              color: '#94A3B8',
            },
          }, meta.station)
        ),

        // Main Title
        e('div', {
          style: {
            fontSize: 58,
            fontWeight: 900,
            lineHeight: 1.05,
            letterSpacing: '-0.02em',
            color: '#F8FAFC',
            textShadow: '0 4px 20px rgba(11,18,32,0.85)',
          },
        }, meta.title),

        // Technical Subtitle
        e('div', {
          style: {
            marginTop: 14,
            fontSize: 24,
            fontWeight: 600,
            letterSpacing: '0.03em',
            color: '#CBD5E1',
          },
        }, meta.sub)
      ),

      // CALLOUT TAG INSIDE SAFE ZONE — Always full opacity (zero cue-boundary fade)
      e('div', {
        style: Object.assign({
          position: 'absolute',
          display: 'inline-flex',
          alignItems: 'center',
          gap: 10,
          padding: '8px 16px',
          background: 'rgba(11, 18, 32, 0.86)',
          borderLeft: '3px solid ' + meta.callout.color,
          fontSize: 20,
          fontWeight: 700,
          letterSpacing: '0.08em',
          color: '#F3F6FB',
          pointerEvents: 'none',
          opacity: 1,
        }, cPos),
      },
        e('span', { style: { color: meta.callout.color } }, '▸'),
        meta.callout.label
      ),

      // BOTTOM TELEMETRY BAR (y = 1510..1820) — Minimal, Sleek, Zero Bloat
      e('div', {
        style: {
          position: 'absolute',
          bottom: 92,
          left: 64,
          right: 64,
          pointerEvents: 'none',
        },
      },
        // Single-row compact engineering telemetry strip
        e('div', {
          style: {
            display: 'flex',
            justifyContent: 'space-between',
            alignItems: 'flex-end',
            paddingBottom: 20,
            borderBottom: '1px solid rgba(255,255,255,0.12)',
          },
        },
          e('div', null,
            e('div', { style: { fontSize: 16, fontWeight: 700, letterSpacing: '0.12em', color: '#7DD3FC' } }, 'N1 LP SPOOL (CW)'),
            e('div', { style: { fontSize: 34, fontWeight: 800, color: '#F8FAFC', marginTop: 4 } }, '3,200 RPM')
          ),
          e('div', null,
            e('div', { style: { fontSize: 16, fontWeight: 700, letterSpacing: '0.12em', color: '#818CF8' } }, 'N2 HP SPOOL (CCW)'),
            e('div', { style: { fontSize: 34, fontWeight: 800, color: '#F8FAFC', marginTop: 4 } }, '11,500 RPM')
          ),
          e('div', null,
            e('div', { style: { fontSize: 16, fontWeight: 700, letterSpacing: '0.12em', color: '#94A3B8' } }, 'PRESSURE'),
            e('div', { style: { fontSize: 34, fontWeight: 800, color: '#F5B727', marginTop: 4 } }, meta.pBar + ' BAR')
          ),
          e('div', { style: { textAlign: 'right' } },
            e('div', { style: { fontSize: 16, fontWeight: 700, letterSpacing: '0.12em', color: '#94A3B8' } }, 'GAS TEMP'),
            e('div', { style: { fontSize: 34, fontWeight: 800, color: '#FB7185', marginTop: 4 } }, meta.tC + ' °C')
          )
        ),

        // Thin Progress Rail
        e('div', {
          style: {
            marginTop: 18,
            display: 'flex',
            alignItems: 'center',
            gap: 16,
          },
        },
          e('div', {
            style: {
              flex: 1,
              height: 4,
              background: 'rgba(255,255,255,0.12)',
              position: 'relative',
            },
          },
            e('div', {
              style: {
                width: progressPct.toFixed(2) + '%',
                height: '100%',
                background: '#F5B727',
              },
            })
          ),
          e('div', {
            style: {
              fontSize: 18,
              fontWeight: 700,
              fontVariantNumeric: 'tabular-nums',
              color: '#94A3B8',
            },
          }, timeSec.toFixed(1) + 's / 60.0s')
        )
      )
    );
  };
})();
