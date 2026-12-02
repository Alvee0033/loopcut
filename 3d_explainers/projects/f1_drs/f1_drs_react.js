// ============================================================================
// FORMULA 1 DRS (DRAG REDUCTION SYSTEM) — 3D EXPLAINER & F1 BROADCAST HUD
// 60.0s (12 Scenes x 5.0s) • 9:16 Portrait (1080x1920) • Three.js r158 + React 18
// Photorealistic Daytime Monza Circuit & Wind-Tunnel Studio • TubeGeometry CFD
// ============================================================================

(function () {
  'use strict';

  var e = React.createElement;
  window.TOTAL_DURATION = 60.0;

  var clamp = function (v, a, b) { return Math.max(a, Math.min(b, v)); };
  var lerp = function (a, b, t) { return a + (b - a) * clamp(t, 0, 1); };
  var smoothstep = function (a, b, x) {
    var t = clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  };

  // ==========================================================================
  // 1. TELEMETRY & SCENE METADATA (1.6L V6 Hybrid • 8-Speed • 200-Bar DRS)
  // ==========================================================================
  var SCENES = [
    { tag: '01 // MONZA STRAIGHT', title: '85 MM · 200 BAR', sub: 'How Formula 1 cheats the air at 318 km/h', badge: 'DRS CLOSED', mode: 'neutral' },
    { tag: '02 // DIRTY-AIR WAKE', title: '-40% FRONT GRIP', sub: 'Turbulent wing-tip vortices strip chasing downforce', badge: 'TURBULENT WAKE', mode: 'red' },
    { tag: '03 // DETECTION LOOP', title: '0.78 s < 1.00 s', sub: 'Asphalt timing loop arms DRS before activation line', badge: 'DRS ARMED', mode: 'amber' },
    { tag: '04 // CARBON WHEEL', title: 'THUMB TRIGGER', sub: 'Single button press commands 200-bar actuation', badge: 'COMMAND SENT', mode: 'cyan' },
    { tag: '05 // CLOSED REAR WING', title: '2,400 N LOAD', sub: '0 mm slot gap creates downforce and a wall of drag', badge: 'CdA 1.38 m²', mode: 'red' },
    { tag: '06 // HYDRAULIC POD', title: '200 BAR ACTUATOR', sub: 'Titanium cylinder + bellcrank + fail-closed spring', badge: '6,283 N FORCE', mode: 'amber' },
    { tag: '07 // 85 MM FLAP STALL', title: '32° PIVOT OPEN', sub: '85 mm slot collapses turbulent wake into laminar flow', badge: 'DRS OPEN · 85MM', mode: 'green' },
    { tag: '08 // AERO BALANCE', title: 'DRAG -26%', sub: 'CdA drops 1.38 → 1.02 m² (+18 km/h top-end)', badge: '+18 KM/H', mode: 'green' },
    { tag: '09 // FAIL-CLOSED SNAP', title: '38 MS SLAM SHUT', sub: '110 bar brake tap bleeds pressure; springs lock flap', badge: 'FAIL-CLOSED', mode: 'red' },
    { tag: '10 // SLIPSTREAM PASS', title: '336 KM/H OVERTAKE', sub: 'Tow + open DRS blasts past down the main straight', badge: 'DRS OPEN', mode: 'green' },
    { tag: '11 // TURN 1 BRAKING', title: '5.0 G · 1,020°C', sub: 'Full rear downforce locks back on for Turn 1 apex', badge: '110 BAR BRAKE', mode: 'red' },
    { tag: '12 // MONZA HERO FINALE', title: 'PURE AIRFLOW CONTROL', sub: '85 mm • 200 bar • < 50 ms fail-closed safety', badge: 'FIA ART. 3.10', mode: 'neutral' },
  ];

  function computeTelemetry(t) {
    var idx = clamp(Math.floor(t / 5.0), 0, 11);
    var rpm = 11400;
    var speed = 318;
    var gear = 7;
    var drsPct = 0; // 0 = closed (0mm), 1 = open (85mm)
    var brakeBar = 0;
    var hydBar = 200;
    var gapSec = 0.78;

    if (t < 5.0) {
      rpm = lerp(11100, 11500, t / 5.0);
      speed = lerp(312, 318, t / 5.0);
      gear = 7;
      drsPct = 0;
      gapSec = lerp(0.84, 0.78, t / 5.0);
    } else if (t < 10.0) {
      rpm = lerp(11400, 11200, (t - 5.0) / 5.0);
      speed = lerp(318, 314, (t - 5.0) / 5.0);
      gear = 7;
      drsPct = 0;
      gapSec = 0.78;
    } else if (t < 15.0) {
      rpm = lerp(11200, 11450, (t - 10.0) / 5.0);
      speed = lerp(314, 318, (t - 10.0) / 5.0);
      gear = 7;
      drsPct = 0;
      gapSec = 0.78;
    } else if (t < 20.0) {
      rpm = lerp(11450, 11600, (t - 15.0) / 5.0);
      speed = lerp(318, 321, (t - 15.0) / 5.0);
      gear = 7;
      drsPct = smoothstep(17.1, 17.5, t);
      gapSec = 0.72;
    } else if (t < 25.0) {
      rpm = lerp(11350, 11450, (t - 20.0) / 5.0);
      speed = 318;
      gear = 7;
      drsPct = 0;
      gapSec = 0.72;
    } else if (t < 30.0) {
      rpm = 11500;
      speed = 322;
      gear = 7;
      drsPct = smoothstep(26.0, 28.4, t) * (1 - smoothstep(29.2, 29.9, t));
      gapSec = 0.68;
    } else if (t < 35.0) {
      drsPct = smoothstep(30.8, 32.2, t);
      rpm = lerp(11400, 11750, drsPct);
      speed = lerp(318, 328, drsPct);
      gear = 7;
      gapSec = lerp(0.68, 0.55, drsPct);
    } else if (t < 40.0) {
      drsPct = 1;
      if (t < 37.2) {
        gear = 7;
        rpm = lerp(11750, 12050, (t - 35.0) / 2.2);
        speed = lerp(328, 332, (t - 35.0) / 2.2);
      } else {
        gear = 8;
        rpm = lerp(10760, 12000, (t - 37.2) / 2.8);
        speed = lerp(332, 336, (t - 37.2) / 2.8);
      }
      gapSec = lerp(0.55, 0.32, (t - 35.0) / 5.0);
    } else if (t < 45.0) {
      var snap = smoothstep(42.15, 42.22, t);
      drsPct = 1.0 - snap;
      brakeBar = snap * 110;
      hydBar = lerp(200, 8, snap);
      gear = snap > 0.5 ? 7 : 8;
      rpm = snap > 0.5 ? lerp(11800, 10200, (t - 42.22) / 2.78) : lerp(12000, 11900, (t - 40.0) / 2.15);
      speed = snap > 0.5 ? lerp(336, 265, (t - 42.22) / 2.78) : 336;
      gapSec = 0.28;
    } else if (t < 50.0) {
      drsPct = 1.0;
      gear = 8;
      rpm = lerp(11650, 12050, (t - 45.0) / 5.0);
      speed = lerp(326, 336, (t - 45.0) / 5.0);
      gapSec = lerp(0.35, -0.42, smoothstep(45.3, 49.5, t));
    } else if (t < 55.0) {
      drsPct = 0.0;
      brakeBar = smoothstep(50.2, 50.5, t) * (1 - smoothstep(54.2, 55.0, t)) * 110;
      var u = (t - 50.0) / 5.0;
      if (u < 0.2) { gear = 8; rpm = lerp(12000, 9600, u / 0.2); }
      else if (u < 0.4) { gear = 7; rpm = lerp(10900, 9200, (u - 0.2) / 0.2); }
      else if (u < 0.6) { gear = 6; rpm = lerp(10700, 9100, (u - 0.4) / 0.2); }
      else if (u < 0.8) { gear = 5; rpm = lerp(10600, 8900, (u - 0.6) / 0.2); }
      else if (u < 0.92) { gear = 4; rpm = lerp(10500, 8800, (u - 0.8) / 0.12); }
      else { gear = 3; rpm = lerp(10400, 9400, (u - 0.92) / 0.08); }
      speed = lerp(336, 145, smoothstep(50.2, 54.6, t));
      gapSec = -0.45;
    } else {
      drsPct = smoothstep(55.4, 56.4, t);
      gear = 8;
      rpm = lerp(11200, 12000, (t - 55.0) / 5.0);
      speed = lerp(310, 336, (t - 55.0) / 5.0);
      gapSec = -0.52;
    }

    var firingHz = Math.round((rpm / 60.0) * 3.0);
    return {
      sceneIdx: idx,
      scene: SCENES[idx],
      rpm: Math.round(rpm),
      speed: Math.round(speed),
      gear: gear,
      drsPct: drsPct,
      slotMm: Math.round(drsPct * 85),
      brakeBar: Math.round(brakeBar),
      hydBar: Math.round(hydBar),
      firingHz: firingHz,
      gapSec: gapSec,
    };
  }

  // ==========================================================================
  // 2. PROCEDURAL TEXTURES (DAYTIME MONZA & WIND-TUNNEL STUDIO)
  // ==========================================================================
  function makeDaytimeAsphaltTexture() {
    var c = document.createElement('canvas');
    c.width = 512; c.height = 512;
    var ctx = c.getContext('2d');

    // Weathered daytime grey asphalt base
    ctx.fillStyle = '#2b2f36';
    ctx.fillRect(0, 0, 512, 512);

    // Subtle rubbered racing line
    var g = ctx.createLinearGradient(0, 0, 512, 0);
    g.addColorStop(0.0, 'rgba(28, 32, 38, 0.55)');
    g.addColorStop(0.28, 'rgba(34, 38, 46, 0.20)');
    g.addColorStop(0.5, 'rgba(20, 23, 28, 0.45)');
    g.addColorStop(0.72, 'rgba(34, 38, 46, 0.20)');
    g.addColorStop(1.0, 'rgba(28, 32, 38, 0.55)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);

    // Fine mineral aggregate & tire marbles
    for (var i = 0; i < 9000; i++) {
      var v = 34 + ((i * 37) % 24);
      ctx.fillStyle = 'rgb(' + v + ',' + (v + 2) + ',' + (v + 5) + ')';
      ctx.fillRect((i * 193) % 512, (i * 317) % 512, 2, 2);
    }

    // Crisp white FIA track-limit lines
    ctx.fillStyle = '#f8fafc';
    ctx.fillRect(38, 0, 8, 512);
    ctx.fillRect(466, 0, 8, 512);

    // Authentic Monza Italian Tricolore Kerbs (Green / White / Red)
    var kerbColors = ['#16a34a', '#f8fafc', '#dc2626'];
    for (var y = 0; y < 512; y += 64) {
      var kc = kerbColors[(y / 64) % 3];
      ctx.fillStyle = kc;
      ctx.fillRect(4, y, 30, 64);
      ctx.fillRect(478, y, 30, 64);
    }

    // Subtle starting/centre reference dashes
    ctx.fillStyle = 'rgba(248, 250, 252, 0.22)';
    for (var d = 16; d < 512; d += 128) {
      ctx.fillRect(253, d, 6, 48);
    }

    var tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1, 26);
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.anisotropy = 8;
    return tex;
  }

  function makeGrassTexture() {
    var c = document.createElement('canvas');
    c.width = 256; c.height = 256;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#3b6e3c';
    ctx.fillRect(0, 0, 256, 256);
    for (var i = 0; i < 4500; i++) {
      var r = 46 + ((i * 23) % 26);
      var g = 96 + ((i * 41) % 32);
      var b = 46 + ((i * 19) % 22);
      ctx.fillStyle = 'rgb(' + r + ',' + g + ',' + b + ')';
      ctx.fillRect((i * 131) % 256, (i * 211) % 256, 2, 3);
    }
    var tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(6, 36);
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    return tex;
  }

  function makeDaytimeSkyTexture() {
    var c = document.createElement('canvas');
    c.width = 512; c.height = 512;
    var ctx = c.getContext('2d');
    var g = ctx.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0.0, '#0f275c');
    g.addColorStop(0.38, '#1d4ed8');
    g.addColorStop(0.68, '#60a5fa');
    g.addColorStop(0.84, '#fed7aa');
    g.addColorStop(0.92, '#fb923c');
    g.addColorStop(1.0, '#334155');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);

    // Soft afternoon clouds
    ctx.fillStyle = 'rgba(255, 255, 255, 0.24)';
    for (var cl = 0; cl < 18; cl++) {
      var cx = (cl * 97) % 512;
      var cy = 110 + ((cl * 43) % 190);
      ctx.beginPath();
      ctx.ellipse(cx, cy, 70 + (cl % 3) * 25, 14 + (cl % 4) * 4, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    // Distant Monza Park pine treeline silhouette along horizon
    ctx.fillStyle = '#1e3a2f';
    ctx.beginPath();
    ctx.moveTo(0, 448);
    for (var mx = 0; mx <= 512; mx += 8) {
      var ridge = 418 + Math.sin(mx * 0.04) * 10 + Math.cos(mx * 0.11) * 6 + ((mx % 16 === 0) ? -5 : 4);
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

  function makeWindTunnelStudioTexture() {
    var c = document.createElement('canvas');
    c.width = 512; c.height = 512;
    var ctx = c.getContext('2d');
    var g = ctx.createRadialGradient(256, 220, 40, 256, 256, 390);
    g.addColorStop(0.0, '#2a3b55');
    g.addColorStop(0.55, '#172234');
    g.addColorStop(1.0, '#090e18');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);

    ctx.strokeStyle = 'rgba(15, 23, 42, 0.06)';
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

  function makeCarbonTexture() {
    var c = document.createElement('canvas');
    c.width = 128; c.height = 128;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#181c22';
    ctx.fillRect(0, 0, 128, 128);
    for (var y = 0; y < 128; y += 8) {
      for (var x = 0; x < 128; x += 8) {
        ctx.fillStyle = ((x + y) / 8) % 2 === 0 ? '#272d36' : '#111418';
        ctx.fillRect(x, y, 4, 8);
        ctx.fillStyle = ((x + y) / 8) % 2 === 0 ? '#1e232b' : '#2d343e';
        ctx.fillRect(x + 4, y, 4, 8);
      }
    }
    var tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(8, 8);
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    return tex;
  }

  function makeRibbonFlowTexture(hexA, hexB) {
    var c = document.createElement('canvas');
    c.width = 256; c.height = 32;
    var ctx = c.getContext('2d');
    ctx.clearRect(0, 0, 256, 32);
    for (var x = 0; x < 256; x += 64) {
      var grad = ctx.createLinearGradient(x, 0, x + 56, 0);
      grad.addColorStop(0.0, 'rgba(255,255,255,0.12)');
      grad.addColorStop(0.35, hexA);
      grad.addColorStop(0.75, hexB);
      grad.addColorStop(1.0, 'rgba(255,255,255,0.18)');
      ctx.fillStyle = grad;
      ctx.fillRect(x, 0, 56, 32);
    }
    var tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(3, 1);
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    return tex;
  }

  function makeStudioEnvTexture(renderer) {
    var pmrem = new THREE.PMREMGenerator(renderer);
    var envScene = new THREE.Scene();
    envScene.background = new THREE.Color('#cbd5e1');
    var addPanel = function (col, mul, pos, sc) {
      var m = new THREE.Mesh(
        new THREE.PlaneGeometry(1, 1),
        new THREE.MeshBasicMaterial({ color: new THREE.Color(col).multiplyScalar(mul), side: THREE.DoubleSide })
      );
      m.position.set(pos[0], pos[1], pos[2]);
      m.scale.set(sc[0], sc[1], 1);
      m.lookAt(0, 0, 0);
      envScene.add(m);
    };
    addPanel('#fff8eb', 3.0, [0, 12, 4], [18, 14]);
    addPanel('#bae6fd', 1.8, [-10, 6, -6], [14, 10]);
    addPanel('#f8fafc', 1.6, [10, 5, -8], [14, 10]);
    var tex = pmrem.fromScene(envScene, 0.04).texture;
    pmrem.dispose();
    return tex;
  }

  // ==========================================================================
  // 3. PROCEDURAL MECHANICAL GEOMETRY HELPERS
  // ==========================================================================
  function createSpurGearMesh(pitchR, thickness, teeth, mat) {
    var grp = new THREE.Group();
    var core = new THREE.Mesh(new THREE.CylinderGeometry(pitchR * 0.86, pitchR * 0.86, thickness, 28), mat);
    core.rotation.x = Math.PI / 2;
    grp.add(core);
    var toothH = pitchR * 0.22;
    var toothW = (Math.PI * 2 * pitchR) / (teeth * 2.15);
    var tGeo = new THREE.BoxGeometry(toothW, toothH, thickness * 0.94);
    for (var i = 0; i < teeth; i++) {
      var a = (i / teeth) * Math.PI * 2;
      var t = new THREE.Mesh(tGeo, mat);
      t.position.set(Math.cos(a) * pitchR, Math.sin(a) * pitchR, 0);
      t.rotation.z = a - Math.PI / 2;
      grp.add(t);
    }
    var hub = new THREE.Mesh(new THREE.CylinderGeometry(pitchR * 0.34, pitchR * 0.34, thickness * 1.25, 16), mat);
    hub.rotation.x = Math.PI / 2;
    grp.add(hub);
    return grp;
  }

  function createAirfoilGeometry(chord, span, camber, thickness) {
    var s = new THREE.Shape();
    var steps = 20;
    s.moveTo(-chord * 0.5, 0);
    for (var i = 1; i <= steps; i++) {
      var u = i / steps;
      var x = -chord * 0.5 + u * chord;
      var y = Math.sin(u * Math.PI) * camber + Math.sin(u * Math.PI) * thickness * (1 - u * 0.55);
      s.lineTo(x, y);
    }
    for (var j = steps - 1; j >= 0; j--) {
      var u2 = j / steps;
      var x2 = -chord * 0.5 + u2 * chord;
      var y2 = Math.sin(u2 * Math.PI) * camber * 0.35 - Math.sin(u2 * Math.PI) * thickness * 0.22;
      s.lineTo(x2, y2);
    }
    s.closePath();
    var geo = new THREE.ExtrudeGeometry(s, { depth: span, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2 });
    geo.translate(0, 0, -span * 0.5);
    geo.rotateY(Math.PI / 2);
    return geo;
  }

  function createHelicalSpringGeometry(radius, length, coils, wireR) {
    var pts = [];
    var total = coils * 18;
    for (var i = 0; i <= total; i++) {
      var u = i / total;
      var ang = u * coils * Math.PI * 2;
      pts.push(new THREE.Vector3(Math.cos(ang) * radius, Math.sin(ang) * radius, (u - 0.5) * length));
    }
    return new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts), total, wireR, 8, false);
  }

  // ==========================================================================
  // 4. SCULPTED F1 CAR BUILDER (Photorealistic PBR Livery & Pirelli Slicks)
  // ==========================================================================
  function buildF1Car(opts) {
    var root = new THREE.Group();
    var accentHex = opts.accent || '#e10600';
    var bodyHex = opts.body || '#e2e8f0';

    var bodyMat = new THREE.MeshStandardMaterial({ color: bodyHex, metalness: 0.55, roughness: 0.24 });
    var accentMat = new THREE.MeshStandardMaterial({ color: accentHex, metalness: 0.35, roughness: 0.26 });
    var carbonMat = new THREE.MeshStandardMaterial({ map: opts.carbonTex, color: '#272d36', metalness: 0.28, roughness: 0.45 });
    var tireMat = new THREE.MeshStandardMaterial({ color: '#181b20', roughness: 0.86, metalness: 0.05 });
    var rimMat = new THREE.MeshStandardMaterial({ color: '#64748b', metalness: 0.85, roughness: 0.25 });
    var tiMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.90, roughness: 0.18 });

    // Needle Nosecone
    var nose = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.20, 1.55, 20), bodyMat);
    nose.rotation.x = Math.PI / 2;
    nose.scale.set(1.25, 1.0, 0.55);
    nose.position.set(0, 0.26, -1.62);
    root.add(nose);

    // Sculpted Beveled Monocoque Tub
    var tubShape = new THREE.Shape();
    tubShape.moveTo(-0.88, 0.12);
    tubShape.lineTo(0.82, 0.12);
    tubShape.lineTo(0.86, 0.44);
    tubShape.lineTo(0.32, 0.52);
    tubShape.lineTo(-0.18, 0.46);
    tubShape.lineTo(-0.88, 0.34);
    tubShape.closePath();
    var tubGeo = new THREE.ExtrudeGeometry(tubShape, { depth: 0.48, bevelEnabled: true, bevelThickness: 0.04, bevelSize: 0.035, bevelSegments: 3 });
    tubGeo.translate(0, 0, -0.24);
    tubGeo.rotateY(Math.PI / 2);
    var tub = new THREE.Mesh(tubGeo, bodyMat);
    tub.position.set(0, 0.02, -0.10);
    root.add(tub);

    // Sculpted Sidepods + Undercut + Venturi Floor + Accent Stripes
    var podShape = new THREE.Shape();
    podShape.moveTo(-0.78, 0.10);
    podShape.lineTo(0.76, 0.12);
    podShape.lineTo(0.80, 0.26);
    podShape.lineTo(0.35, 0.40);
    podShape.lineTo(-0.55, 0.44);
    podShape.lineTo(-0.78, 0.36);
    podShape.closePath();
    var podGeo = new THREE.ExtrudeGeometry(podShape, { depth: 0.28, bevelEnabled: true, bevelThickness: 0.035, bevelSize: 0.03, bevelSegments: 3 });
    podGeo.translate(0, 0, -0.14);
    podGeo.rotateY(Math.PI / 2);

    var floorShape = new THREE.Shape();
    floorShape.moveTo(-1.18, 0.04);
    floorShape.lineTo(1.05, 0.04);
    floorShape.lineTo(1.22, 0.14);
    floorShape.lineTo(1.22, 0.17);
    floorShape.lineTo(1.02, 0.08);
    floorShape.lineTo(-1.18, 0.08);
    floorShape.closePath();
    var floorGeo = new THREE.ExtrudeGeometry(floorShape, { depth: 0.44, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.014, bevelSegments: 2 });
    floorGeo.translate(0, 0, -0.22);
    floorGeo.rotateY(Math.PI / 2);

    var stripeShape = new THREE.Shape();
    stripeShape.moveTo(-0.72, 0.28);
    stripeShape.lineTo(0.72, 0.20);
    stripeShape.lineTo(0.72, 0.25);
    stripeShape.lineTo(-0.72, 0.35);
    stripeShape.closePath();
    var stripeGeo = new THREE.ExtrudeGeometry(stripeShape, { depth: 0.03, bevelEnabled: true, bevelThickness: 0.008, bevelSize: 0.008, bevelSegments: 2 });
    stripeGeo.translate(0, 0, -0.015);
    stripeGeo.rotateY(Math.PI / 2);

    [-1, 1].forEach(function (side) {
      var pod = new THREE.Mesh(podGeo, bodyMat);
      pod.position.set(side * 0.42, 0.03, 0.28);
      pod.rotation.y = side * -0.06;
      root.add(pod);

      var stripe = new THREE.Mesh(stripeGeo, accentMat);
      stripe.position.set(side * 0.60, 0.04, 0.28);
      stripe.rotation.y = side * -0.06;
      root.add(stripe);

      var floor = new THREE.Mesh(floorGeo, carbonMat);
      floor.position.set(side * 0.46, 0.01, 0.32);
      root.add(floor);
    });

    // Engine Cover + Shark Fin + Airbox
    var airbox = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.20, 0.85, 16), bodyMat);
    airbox.rotation.x = Math.PI / 2;
    airbox.position.set(0, 0.62, 0.48);
    root.add(airbox);

    var finShape = new THREE.Shape();
    finShape.moveTo(-0.50, 0.0);
    finShape.lineTo(0.46, 0.0);
    finShape.lineTo(0.50, 0.28);
    finShape.lineTo(-0.22, 0.36);
    finShape.closePath();
    var finGeo = new THREE.ExtrudeGeometry(finShape, { depth: 0.024, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 2 });
    finGeo.translate(0, 0, -0.012);
    finGeo.rotateY(Math.PI / 2);
    var sharkFin = new THREE.Mesh(finGeo, accentMat);
    sharkFin.position.set(0, 0.56, 1.10);
    root.add(sharkFin);

    // Titanium Halo + Driver Helmet
    var halo = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.028, 10, 22, Math.PI * 1.15), tiMat);
    halo.rotation.x = Math.PI / 2 - 0.18;
    halo.rotation.z = -Math.PI * 0.08;
    halo.position.set(0, 0.56, -0.35);
    root.add(halo);
    var haloPillar = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.024, 0.26, 10), tiMat);
    haloPillar.position.set(0, 0.48, -0.59);
    haloPillar.rotation.x = 0.45;
    root.add(haloPillar);

    var helmet = new THREE.Mesh(new THREE.SphereGeometry(0.14, 16, 14), accentMat);
    helmet.position.set(0, 0.50, -0.18);
    root.add(helmet);

    // Multi-Element Front Wing + Endplates
    var fwMain = new THREE.Mesh(createAirfoilGeometry(0.38, 1.84, 0.045, 0.08), carbonMat);
    fwMain.position.set(0, 0.10, -2.18);
    root.add(fwMain);
    var fwFlap = new THREE.Mesh(createAirfoilGeometry(0.20, 1.78, 0.035, 0.07), accentMat);
    fwFlap.position.set(0, 0.15, -2.00);
    fwFlap.rotation.x = 0.22;
    root.add(fwFlap);

    var fwEpShape = new THREE.Shape();
    fwEpShape.moveTo(-0.24, 0.0);
    fwEpShape.lineTo(0.24, 0.0);
    fwEpShape.lineTo(0.22, 0.24);
    fwEpShape.lineTo(-0.14, 0.20);
    fwEpShape.closePath();
    var fwEpGeo = new THREE.ExtrudeGeometry(fwEpShape, { depth: 0.024, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 2 });
    fwEpGeo.translate(0, 0, -0.012);
    fwEpGeo.rotateY(Math.PI / 2);
    [-0.94, 0.94].forEach(function (ex) {
      var ep = new THREE.Mesh(fwEpGeo, carbonMat);
      ep.position.set(ex, 0.07, -2.14);
      root.add(ep);
    });

    // Rear Wing Assembly with Animated DRS Flap + Pod + Endplates
    var rwGroup = new THREE.Group();
    rwGroup.position.set(0, 0.88, 1.98);
    root.add(rwGroup);

    var rwMain = new THREE.Mesh(createAirfoilGeometry(0.30, 1.02, 0.04, 0.08), carbonMat);
    rwMain.position.set(0, -0.05, 0);
    rwGroup.add(rwMain);

    var drsPivot = new THREE.Group();
    drsPivot.position.set(0, 0.05, 0.12);
    rwGroup.add(drsPivot);

    var rwFlap = new THREE.Mesh(createAirfoilGeometry(0.24, 1.00, 0.035, 0.07), accentMat);
    rwFlap.position.set(0, 0.04, -0.12);
    drsPivot.add(rwFlap);

    var drsPod = new THREE.Mesh(new THREE.CapsuleGeometry(0.042, 0.20, 8, 12), carbonMat);
    drsPod.rotation.x = Math.PI / 2;
    drsPod.position.set(0, 0.06, -0.04);
    rwGroup.add(drsPod);

    var rwEpShape = new THREE.Shape();
    rwEpShape.moveTo(-0.26, -0.26);
    rwEpShape.lineTo(0.26, -0.26);
    rwEpShape.lineTo(0.28, 0.22);
    rwEpShape.lineTo(-0.20, 0.22);
    rwEpShape.closePath();
    var rwEpGeo = new THREE.ExtrudeGeometry(rwEpShape, { depth: 0.024, bevelEnabled: true, bevelThickness: 0.006, bevelSize: 0.006, bevelSegments: 2 });
    rwEpGeo.translate(0, 0, -0.012);
    rwEpGeo.rotateY(Math.PI / 2);
    [-0.53, 0.53].forEach(function (rx) {
      var rwEnd = new THREE.Mesh(rwEpGeo, carbonMat);
      rwEnd.position.set(rx, -0.04, 0.02);
      rwGroup.add(rwEnd);
    });

    // FIA Rain Light
    var rainLight = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.09, 0.04), new THREE.MeshBasicMaterial({ color: '#e10600' }));
    rainLight.position.set(0, 0.24, 2.18);
    root.add(rainLight);

    // 4 Realistic Pirelli P-Zero Slick Wheels + Glowing Carbon Brake Rotors (Group-wrapped X-spin)
    var wheelSpins = [];
    var rotorMats = [];
    var wSpecs = [
      { x: -0.82, y: 0.34, z: -1.42, w: 0.30 },
      { x: 0.82, y: 0.34, z: -1.42, w: 0.30 },
      { x: -0.86, y: 0.36, z: 1.44, w: 0.38 },
      { x: 0.86, y: 0.36, z: 1.44, w: 0.38 },
    ];
    wSpecs.forEach(function (ws) {
      var wg = new THREE.Group();
      wg.position.set(ws.x, ws.y, ws.z);
      root.add(wg);

      // Upper & lower carbon wishbones
      var wish = new THREE.Mesh(new THREE.BoxGeometry(Math.abs(ws.x) * 0.72, 0.024, 0.08), carbonMat);
      wish.position.set(-Math.sign(ws.x) * Math.abs(ws.x) * 0.38, 0.02, 0);
      wg.add(wish);

      var spinGrp = new THREE.Group();
      wg.add(spinGrp);
      wheelSpins.push(spinGrp);

      var tire = new THREE.Mesh(new THREE.CylinderGeometry(ws.y, ws.y, ws.w, 28, 1, true), tireMat);
      tire.rotation.z = Math.PI / 2;
      spinGrp.add(tire);
      [-1, 1].forEach(function (sd) {
        var sidewall = new THREE.Mesh(new THREE.RingGeometry(ws.y * 0.56, ws.y, 28), tireMat);
        sidewall.rotation.y = sd * Math.PI / 2;
        sidewall.position.x = sd * (ws.w * 0.5);
        spinGrp.add(sidewall);
      });

      // Subtle thin Pirelli sidewall compound ring (non-emissive)
      var stripeRing = new THREE.Mesh(new THREE.TorusGeometry(ws.y * 0.77, 0.008, 6, 28), accentMat);
      stripeRing.rotation.y = Math.PI / 2;
      stripeRing.position.x = Math.sign(ws.x) * (ws.w * 0.505);
      spinGrp.add(stripeRing);

      // 5-Spoke Metallic Rim + Centerlock Nut
      var rimLip = new THREE.Mesh(new THREE.TorusGeometry(ws.y * 0.55, 0.020, 8, 28), rimMat);
      rimLip.rotation.y = Math.PI / 2;
      rimLip.position.x = Math.sign(ws.x) * (ws.w * 0.44);
      spinGrp.add(rimLip);

      for (var sp = 0; sp < 5; sp++) {
        var sang = (sp / 5) * Math.PI * 2;
        var spoke = new THREE.Mesh(new THREE.BoxGeometry(0.024, ws.y * 0.48, 0.030), rimMat);
        spoke.position.set(Math.sign(ws.x) * (ws.w * 0.42), Math.cos(sang) * ws.y * 0.28, Math.sin(sang) * ws.y * 0.28);
        spoke.rotation.x = sang;
        spinGrp.add(spoke);
      }

      var nut = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.05, 6), accentMat);
      nut.rotation.z = Math.PI / 2;
      nut.position.x = Math.sign(ws.x) * (ws.w * 0.48);
      spinGrp.add(nut);

      var rMat = new THREE.MeshStandardMaterial({
        color: '#2b303a', metalness: 0.65, roughness: 0.35,
        emissive: new THREE.Color('#ff3b00'), emissiveIntensity: 0.0,
      });
      rotorMats.push(rMat);
      var rotor = new THREE.Mesh(new THREE.CylinderGeometry(ws.y * 0.48, ws.y * 0.48, 0.045, 22), rMat);
      rotor.rotation.z = Math.PI / 2;
      rotor.position.x = Math.sign(ws.x) * (ws.w * 0.16);
      wg.add(rotor);
    });

    return { group: root, drsPivot: drsPivot, wheelSpins: wheelSpins, rotorMats: rotorMats };
  }

  // ==========================================================================
  // 5. REACT 18 + THREE.JS STAGE COMPONENT
  // ==========================================================================
  window.Stage3DApp = function Stage3DApp(props) {
    var timeSec = props.timeSec || 0;
    var mountRef = React.useRef(null);
    var stateRef = React.useRef({ sec: timeSec });
    stateRef.current.sec = timeSec;
    var renderAtRef = React.useRef(null);

    var tel = computeTelemetry(timeSec);

    React.useEffect(function () {
      var container = mountRef.current;
      if (!container) return;

      var renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(1080, 1920, false);
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.14;
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      renderer.domElement.style.display = 'block';
      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      var asphaltTex = makeDaytimeAsphaltTexture();
      var grassTex = makeGrassTexture();
      var skyTex = makeDaytimeSkyTexture();
      var studioTex = makeWindTunnelStudioTexture();
      var carbonTex = makeCarbonTexture();
      var laminarFlowTex = makeRibbonFlowTexture('#0ea5e9', '#38bdf8');
      var turbFlowTex = makeRibbonFlowTexture('#ef4444', '#f97316');
      var envTex = makeStudioEnvTexture(renderer);

      var scene = new THREE.Scene();
      scene.background = skyTex;
      scene.environment = envTex;
      var trackFog = new THREE.Fog('#e0b892', 42, 145);
      var studioFog = new THREE.Fog('#0f172a', 26, 95);
      scene.fog = trackFog;

      // Safe-framed 9:16 camera (fovY = 42°)
      var camera = new THREE.PerspectiveCamera(42, 1080 / 1920, 0.15, 260);

      // High-Contrast Golden-Hour Sun + Deep Shadow Fill + Crisp Sky Rim
      scene.add(new THREE.HemisphereLight('#60a5fa', '#0b0f19', 0.48));
      var sunLight = new THREE.DirectionalLight('#ffd29d', 3.15);
      sunLight.position.set(16, 18, 12);
      scene.add(sunLight);

      var skyFill = new THREE.DirectionalLight('#38bdf8', 1.25);
      skyFill.position.set(-14, 10, -10);
      scene.add(skyFill);

      var studioRim = new THREE.DirectionalLight('#ffffff', 1.35);
      studioRim.position.set(8, 8, -14);
      scene.add(studioRim);

      // Shared PBR Materials
      var tiMat = new THREE.MeshStandardMaterial({ color: '#cbd5e1', metalness: 0.90, roughness: 0.20 });
      var darkCarbonMat = new THREE.MeshStandardMaterial({ map: carbonTex, color: '#272d36', metalness: 0.30, roughness: 0.42 });
      var f1RedMat = new THREE.MeshStandardMaterial({ color: '#e10600', metalness: 0.38, roughness: 0.25 });
      var skyCyanMat = new THREE.MeshStandardMaterial({ color: '#0ea5e9', metalness: 0.45, roughness: 0.22 });
      var amberMat = new THREE.MeshStandardMaterial({ color: '#f59e0b', metalness: 0.72, roughness: 0.24 });
      var greenMat = new THREE.MeshStandardMaterial({ color: '#00d26a', metalness: 0.42, roughness: 0.24 });
      var glassCaseMat = new THREE.MeshPhysicalMaterial({ color: '#e2e8f0', metalness: 0.08, roughness: 0.10, transparent: true, opacity: 0.28, side: THREE.DoubleSide, depthWrite: false });

      // ======================================================================
      // ASSEMBLY 1: DAYTIME MONZA CIRCUIT + DUAL F1 CARS (S1, S2, S3, S10, S11, S12)
      // ======================================================================
      var trackGroup = new THREE.Group();
      scene.add(trackGroup);

      var road = new THREE.Mesh(
        new THREE.PlaneGeometry(14, 240),
        new THREE.MeshStandardMaterial({ map: asphaltTex, roughness: 0.72, metalness: 0.08 })
      );
      road.rotation.x = -Math.PI / 2;
      trackGroup.add(road);

      // Natural Monza Trackside Grass Verges & Galvanized Armco Barriers
      var grassMat = new THREE.MeshStandardMaterial({ map: grassTex, roughness: 0.92, metalness: 0.02 });
      var armcoMat = new THREE.MeshStandardMaterial({ color: '#94a3b8', metalness: 0.78, roughness: 0.32 });
      [-1, 1].forEach(function (side) {
        var grass = new THREE.Mesh(new THREE.PlaneGeometry(24, 240), grassMat);
        grass.rotation.x = -Math.PI / 2;
        grass.position.set(side * 19, -0.02, 0);
        trackGroup.add(grass);

        var rail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.48, 240), armcoMat);
        rail.position.set(side * 8.4, 0.55, 0);
        trackGroup.add(rail);
      });

      // Realistic Monza DRS Gantry Arches + FIA Distance Boards
      var gantryGroup = new THREE.Group();
      trackGroup.add(gantryGroup);
      var gantryMat = new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.75, roughness: 0.32 });
      [-18, 36].forEach(function (gz) {
        [-7.6, 7.6].forEach(function (gx) {
          var leg = new THREE.Mesh(new THREE.BoxGeometry(0.26, 5.4, 0.26), gantryMat);
          leg.position.set(gx, 2.7, gz);
          gantryGroup.add(leg);
        });
        var bar = new THREE.Mesh(new THREE.BoxGeometry(15.6, 0.62, 0.45), gantryMat);
        bar.position.set(0, 5.4, gz);
        gantryGroup.add(bar);
        var banner = new THREE.Mesh(new THREE.BoxGeometry(11.8, 0.42, 0.48), f1RedMat);
        banner.position.set(0, 5.4, gz);
        gantryGroup.add(banner);
      });

      var chaseCar = buildF1Car({ accent: '#e10600', body: '#e2e8f0', carbonTex: carbonTex });
      scene.add(chaseCar.group);

      var leadCar = buildF1Car({ accent: '#f59e0b', body: '#1e3a8a', carbonTex: carbonTex });
      leadCar.group.position.set(0, 0, -6.2);
      scene.add(leadCar.group);

      // ======================================================================
      // ASSEMBLY 2: SMOOTH TUBEGEOMETRY CFD DIRTY-AIR WAKE (S2: 5–10s)
      // ======================================================================
      var wakeGroup = new THREE.Group();
      scene.add(wakeGroup);

      var laminarTubeMat = new THREE.MeshBasicMaterial({ map: laminarFlowTex, transparent: true, opacity: 0.88 });
      var turbTubeMat = new THREE.MeshBasicMaterial({ map: turbFlowTex, transparent: true, opacity: 0.90 });

      // Smooth laminar streamlines hitting lead car
      for (var lr = 0; lr < 6; lr++) {
        var lx = -0.65 + lr * 0.26;
        var lCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(lx, 0.42 + (lr % 2) * 0.14, -10.8),
          new THREE.Vector3(lx * 1.05, 0.48 + (lr % 2) * 0.12, -8.5),
          new THREE.Vector3(lx * 1.15, 0.62, -6.2),
        ]);
        wakeGroup.add(new THREE.Mesh(new THREE.TubeGeometry(lCurve, 28, 0.018, 6, false), laminarTubeMat));
      }

      // Helical turbulent vortex ribbons shedding off lead car into chasing front wing
      for (var tr = 0; tr < 10; tr++) {
        var tPts = [];
        var sideSign = tr % 2 === 0 ? 1 : -1;
        var baseX = sideSign * (0.28 + (tr % 5) * 0.14);
        for (var k = 0; k <= 24; k++) {
          var u = k / 24;
          var zPos = lerp(-4.2, -0.4, u);
          var swirl = u * Math.PI * 3.5 + tr * 1.1;
          var amp = 0.08 + u * 0.24;
          tPts.push(new THREE.Vector3(
            baseX + Math.cos(swirl) * amp,
            0.34 + Math.sin(swirl * 1.2) * amp * 0.75 + (1 - u) * 0.28,
            zPos
          ));
        }
        wakeGroup.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(tPts), 36, 0.022, 6, false), turbTubeMat));
      }

      var frontGripRing = new THREE.Mesh(
        new THREE.TorusGeometry(1.05, 0.028, 10, 36),
        new THREE.MeshBasicMaterial({ color: '#ef4444', transparent: true, opacity: 0.78 })
      );
      frontGripRing.rotation.x = Math.PI / 2;
      frontGripRing.position.set(0, 0.18, -2.05);
      wakeGroup.add(frontGripRing);

      // ======================================================================
      // ASSEMBLY 3: 1.0-SECOND DETECTION LOOP & FIA OPTICAL GATE (S3: 10–15s)
      // ======================================================================
      var detectGroup = new THREE.Group();
      scene.add(detectGroup);
      var loopStrip = new THREE.Mesh(
        new THREE.BoxGeometry(8.6, 0.03, 0.36),
        amberMat
      );
      loopStrip.position.set(0, 0.02, -3.1);
      detectGroup.add(loopStrip);

      var laserCurtain = new THREE.Mesh(
        new THREE.PlaneGeometry(8.6, 3.4),
        new THREE.MeshBasicMaterial({ color: '#f59e0b', transparent: true, opacity: 0.14, side: THREE.DoubleSide, depthWrite: false })
      );
      laserCurtain.position.set(0, 1.7, -3.1);
      detectGroup.add(laserCurtain);

      var gapBeam = new THREE.Mesh(
        new THREE.CylinderGeometry(0.032, 0.032, 5.2, 12),
        new THREE.MeshBasicMaterial({ color: '#00d26a', transparent: true, opacity: 0.85 })
      );
      gapBeam.rotation.x = Math.PI / 2;
      gapBeam.position.set(0, 0.55, -3.1);
      detectGroup.add(gapBeam);

      // ======================================================================
      // ASSEMBLY 4: CARBON F1 STEERING WHEEL (S4: 15–20s, D = 4.3 -> 4.0 u)
      // ======================================================================
      var wheelGroup = new THREE.Group();
      scene.add(wheelGroup);

      var wShape = new THREE.Shape();
      wShape.moveTo(-0.78, 0.42);
      wShape.lineTo(0.78, 0.42);
      wShape.lineTo(0.88, 0.12);
      wShape.lineTo(0.82, -0.36);
      wShape.lineTo(0.45, -0.44);
      wShape.lineTo(0.28, -0.22);
      wShape.lineTo(-0.28, -0.22);
      wShape.lineTo(-0.45, -0.44);
      wShape.lineTo(-0.82, -0.36);
      wShape.lineTo(-0.88, 0.12);
      wShape.closePath();
      var wGeo = new THREE.ExtrudeGeometry(wShape, { depth: 0.10, bevelEnabled: true, bevelThickness: 0.02, bevelSize: 0.02, bevelSegments: 3 });
      wGeo.translate(0, 0, -0.05);
      wheelGroup.add(new THREE.Mesh(wGeo, darkCarbonMat));

      [-0.78, 0.78].forEach(function (gx) {
        var grip = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.12, 0.62, 16), new THREE.MeshStandardMaterial({ color: '#181b20', roughness: 0.92 }));
        grip.position.set(gx, -0.08, 0.02);
        grip.rotation.z = gx < 0 ? 0.12 : -0.12;
        wheelGroup.add(grip);
      });

      var oledCanvas = document.createElement('canvas');
      oledCanvas.width = 512; oledCanvas.height = 256;
      var oledCtx = oledCanvas.getContext('2d');
      var oledTex = new THREE.CanvasTexture(oledCanvas);
      oledTex.minFilter = THREE.LinearFilter;
      var oledMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(0.64, 0.32),
        new THREE.MeshBasicMaterial({ map: oledTex })
      );
      oledMesh.position.set(0, 0.12, 0.075);
      wheelGroup.add(oledMesh);

      for (var wl = 0; wl < 15; wl++) {
        var ledCol = wl < 5 ? '#00d26a' : (wl < 10 ? '#e10600' : '#0ea5e9');
        var led = new THREE.Mesh(new THREE.BoxGeometry(0.026, 0.026, 0.02), new THREE.MeshBasicMaterial({ color: ledCol }));
        led.position.set(-0.35 + wl * 0.05, 0.34, 0.075);
        wheelGroup.add(led);
      }

      [-0.26, 0, 0.26].forEach(function (dx, di) {
        var dial = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.07, 0.06, 16), di === 1 ? f1RedMat : amberMat);
        dial.rotation.x = Math.PI / 2;
        dial.position.set(dx, -0.16, 0.08);
        wheelGroup.add(dial);
      });

      var drsBtn = new THREE.Mesh(new THREE.CylinderGeometry(0.065, 0.065, 0.05, 20), greenMat);
      drsBtn.rotation.x = Math.PI / 2;
      drsBtn.position.set(0.46, 0.16, 0.08);
      wheelGroup.add(drsBtn);

      var drsBtnRing = new THREE.Mesh(
        new THREE.TorusGeometry(0.095, 0.012, 8, 24),
        new THREE.MeshBasicMaterial({ color: '#00d26a', transparent: true, opacity: 0.0 })
      );
      drsBtnRing.position.set(0.46, 0.16, 0.09);
      wheelGroup.add(drsBtnRing);

      // ======================================================================
      // ASSEMBLY 5: ISOLATED REAR WING HERO + CFD RIBBONS (S5 & S7)
      // ======================================================================
      var wingHeroGroup = new THREE.Group();
      scene.add(wingHeroGroup);

      var heroMainplane = new THREE.Mesh(createAirfoilGeometry(0.62, 1.85, 0.09, 0.14), darkCarbonMat);
      heroMainplane.position.set(0, -0.22, -0.15);
      wingHeroGroup.add(heroMainplane);

      var heroBeamWing = new THREE.Mesh(createAirfoilGeometry(0.32, 1.65, 0.05, 0.08), darkCarbonMat);
      heroBeamWing.position.set(0, -0.58, 0.12);
      wingHeroGroup.add(heroBeamWing);

      var heroFlapPivot = new THREE.Group();
      heroFlapPivot.position.set(0, 0.05, 0.24);
      wingHeroGroup.add(heroFlapPivot);

      var heroFlapMesh = new THREE.Mesh(createAirfoilGeometry(0.48, 1.80, 0.07, 0.11), f1RedMat);
      heroFlapMesh.position.set(0, 0.04, -0.24);
      heroFlapPivot.add(heroFlapMesh);

      [-0.94, 0.94].forEach(function (ex) {
        var ep = new THREE.Mesh(new THREE.BoxGeometry(0.04, 1.12, 1.05), darkCarbonMat);
        ep.position.set(ex, -0.12, 0.02);
        wingHeroGroup.add(ep);
      });

      var heroPod = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.18, 0.56), darkCarbonMat);
      heroPod.position.set(0, 0.16, -0.05);
      wingHeroGroup.add(heroPod);

      var caliperBar = new THREE.Mesh(
        new THREE.CylinderGeometry(0.016, 0.016, 0.35, 10),
        new THREE.MeshBasicMaterial({ color: '#00d26a', transparent: true, opacity: 0.92 })
      );
      caliperBar.position.set(0.62, -0.04, -0.02);
      wingHeroGroup.add(caliperBar);

      // Smooth TubeGeometry CFD streamlines (closed turbulent vs open laminar)
      var closedWingRibbons = new THREE.Group();
      var openWingRibbons = new THREE.Group();
      wingHeroGroup.add(closedWingRibbons);
      wingHeroGroup.add(openWingRibbons);

      for (var wr = 0; wr < 7; wr++) {
        var wx = -0.66 + wr * 0.22;
        var cPts = [
          new THREE.Vector3(wx, 0.18, -1.25),
          new THREE.Vector3(wx, 0.22, -0.25),
          new THREE.Vector3(wx, 0.34 + (wr % 2) * 0.16, 0.45),
          new THREE.Vector3(wx + (wr % 2 === 0 ? 0.12 : -0.12), 0.18 - (wr % 3) * 0.14, 1.15),
          new THREE.Vector3(wx, 0.42 - (wr % 2) * 0.28, 1.75),
        ];
        closedWingRibbons.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(cPts), 32, 0.016, 6, false), turbTubeMat));

        var oPts = [
          new THREE.Vector3(wx, 0.12, -1.25),
          new THREE.Vector3(wx, 0.04, -0.25),
          new THREE.Vector3(wx, -0.02, 0.35),
          new THREE.Vector3(wx, -0.06, 1.10),
          new THREE.Vector3(wx, -0.08, 1.75),
        ];
        openWingRibbons.add(new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(oPts), 32, 0.016, 6, false), laminarTubeMat));
      }

      // ======================================================================
      // ASSEMBLY 6: 200-BAR HYDRAULIC ACTUATOR POD + 3-SHAFT PUMP (S6: 25–30s)
      // ======================================================================
      var actuatorGroup = new THREE.Group();
      scene.add(actuatorGroup);

      var podShell = new THREE.Mesh(new THREE.CylinderGeometry(0.42, 0.48, 1.65, 24, 1, true), glassCaseMat);
      podShell.rotation.x = Math.PI / 2;
      actuatorGroup.add(podShell);

      var cylBody = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.72, 24), tiMat);
      cylBody.rotation.x = Math.PI / 2;
      cylBody.position.set(0, 0.12, -0.36);
      actuatorGroup.add(cylBody);

      for (var cf = 0; cf < 5; cf++) {
        var fin = new THREE.Mesh(new THREE.TorusGeometry(0.175, 0.012, 8, 24), tiMat);
        fin.position.set(0, 0.12, -0.58 + cf * 0.11);
        actuatorGroup.add(fin);
      }

      var pistonRodGroup = new THREE.Group();
      pistonRodGroup.position.set(0, 0.12, 0.0);
      actuatorGroup.add(pistonRodGroup);
      var pistonRod = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.65, 16), skyCyanMat);
      pistonRod.rotation.x = Math.PI / 2;
      pistonRod.position.z = 0.25;
      pistonRodGroup.add(pistonRod);

      var returnSpring = new THREE.Mesh(createHelicalSpringGeometry(0.11, 0.48, 7, 0.016), amberMat);
      returnSpring.position.set(0, 0.12, 0.28);
      actuatorGroup.add(returnSpring);

      var bellcrankGroup = new THREE.Group();
      bellcrankGroup.position.set(0, 0.12, 0.66);
      actuatorGroup.add(bellcrankGroup);
      var arm1 = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.34, 0.07), tiMat);
      arm1.position.set(0, 0.12, 0);
      bellcrankGroup.add(arm1);
      var arm2 = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.07, 0.36), f1RedMat);
      arm2.position.set(0, 0.26, 0.14);
      bellcrankGroup.add(arm2);

      // 3-Shaft Hydraulic Pump Gear Cluster (S_IN -> S_MID -> S_OUT)
      // Strict Law: Wrap cylinders in THREE.Group & animate Group.rotation.z; signs (+, -, +)
      var sInGrp = new THREE.Group();
      sInGrp.position.set(-0.36, -0.28, -0.20);
      actuatorGroup.add(sInGrp);
      var sInCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.65, 14), skyCyanMat);
      sInCyl.rotation.x = Math.PI / 2;
      sInGrp.add(sInCyl);
      sInGrp.add(createSpurGearMesh(0.14, 0.06, 14, skyCyanMat));

      var sMidGrp = new THREE.Group();
      sMidGrp.position.set(0.0, -0.28, -0.20);
      actuatorGroup.add(sMidGrp);
      var sMidCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.65, 14), amberMat);
      sMidCyl.rotation.x = Math.PI / 2;
      sMidGrp.add(sMidCyl);
      sMidGrp.add(createSpurGearMesh(0.22, 0.06, 22, amberMat));

      var sOutGrp = new THREE.Group();
      sOutGrp.position.set(0.40, -0.28, -0.20);
      actuatorGroup.add(sOutGrp);
      var sOutCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.65, 14), tiMat);
      sOutCyl.rotation.x = Math.PI / 2;
      sOutGrp.add(sOutCyl);
      sOutGrp.add(createSpurGearMesh(0.18, 0.06, 18, tiMat));

      // ======================================================================
      // ASSEMBLY 7: DRAG VS DOWNFORCE FORCE VECTOR RIG (S8: 35–40s)
      // ======================================================================
      var aeroBalanceGroup = new THREE.Group();
      scene.add(aeroBalanceGroup);

      function createForceVector(mat) {
        var grp = new THREE.Group();
        var shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 1.0, 14), mat);
        shaft.position.y = 0.5;
        grp.add(shaft);
        var head = new THREE.Mesh(new THREE.ConeGeometry(0.16, 0.42, 18), mat);
        head.position.y = 1.21;
        grp.add(head);
        var baseRing = new THREE.Mesh(new THREE.TorusGeometry(0.11, 0.022, 8, 20), mat);
        baseRing.rotation.x = Math.PI / 2;
        grp.add(baseRing);
        return { group: grp, shaft: shaft, head: head };
      }

      var dragVec = createForceVector(f1RedMat);
      dragVec.group.rotation.x = Math.PI / 2;
      dragVec.group.position.set(0, 1.05, 2.25);
      aeroBalanceGroup.add(dragVec.group);

      var velVec = createForceVector(skyCyanMat);
      velVec.group.rotation.x = -Math.PI / 2;
      velVec.group.position.set(0, 0.55, -2.45);
      aeroBalanceGroup.add(velVec.group);

      var downforceVec = createForceVector(greenMat);
      downforceVec.group.rotation.x = Math.PI;
      downforceVec.group.position.set(0, 2.75, 0.35);
      aeroBalanceGroup.add(downforceVec.group);

      // ======================================================================
      // ASSEMBLY 8: FAIL-CLOSED CARBON BRAKE & SNAP RIG (S9: 40–45s)
      // ======================================================================
      var brakeSnapGroup = new THREE.Group();
      scene.add(brakeSnapGroup);

      var brakeRotorMat = new THREE.MeshStandardMaterial({
        color: '#2b303a', metalness: 0.58, roughness: 0.35,
        emissive: new THREE.Color('#ff3300'), emissiveIntensity: 0.15,
      });
      var brakeSpinGrp = new THREE.Group();
      brakeSnapGroup.add(brakeSpinGrp);

      var bigRotor = new THREE.Mesh(new THREE.CylinderGeometry(0.68, 0.68, 0.11, 40), brakeRotorMat);
      bigRotor.rotation.z = Math.PI / 2;
      brakeSpinGrp.add(bigRotor);

      for (var brh = 0; brh < 18; brh++) {
        var ba = (brh / 18) * Math.PI * 2;
        var hole = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.020, 0.12, 8), new THREE.MeshBasicMaterial({ color: '#0f1218' }));
        hole.rotation.z = Math.PI / 2;
        hole.position.set(0, Math.cos(ba) * 0.52, Math.sin(ba) * 0.52);
        brakeSpinGrp.add(hole);
      }

      var rotorBell = new THREE.Mesh(new THREE.CylinderGeometry(0.30, 0.35, 0.19, 28), tiMat);
      rotorBell.rotation.z = Math.PI / 2;
      rotorBell.position.x = 0.03;
      brakeSpinGrp.add(rotorBell);

      var bellFlange = new THREE.Mesh(new THREE.CylinderGeometry(0.38, 0.38, 0.04, 28), tiMat);
      bellFlange.rotation.z = Math.PI / 2;
      bellFlange.position.x = -0.04;
      brakeSpinGrp.add(bellFlange);

      for (var bb = 0; bb < 10; bb++) {
        var bba = (bb / 10) * Math.PI * 2;
        var bobbin = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.07, 10), amberMat);
        bobbin.rotation.z = Math.PI / 2;
        bobbin.position.set(-0.04, Math.cos(bba) * 0.35, Math.sin(bba) * 0.35);
        brakeSpinGrp.add(bobbin);
      }

      var stubAxle = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.13, 0.44, 20), darkCarbonMat);
      stubAxle.rotation.z = Math.PI / 2;
      stubAxle.position.x = 0.05;
      brakeSpinGrp.add(stubAxle);

      var centerLockNut = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.09, 6), f1RedMat);
      centerLockNut.rotation.z = Math.PI / 2;
      centerLockNut.position.x = 0.24;
      brakeSpinGrp.add(centerLockNut);

      var caliper6Pot = new THREE.Group();
      brakeSnapGroup.add(caliper6Pot);

      var calArcShape = new THREE.Shape();
      calArcShape.absarc(0, 0, 0.74, 1.95, 3.25, false);
      calArcShape.absarc(0, 0, 0.43, 3.25, 1.95, true);
      calArcShape.closePath();
      var calArcGeo = new THREE.ExtrudeGeometry(calArcShape, { depth: 0.24, bevelEnabled: true, bevelThickness: 0.022, bevelSize: 0.02, bevelSegments: 2 });
      calArcGeo.translate(0, 0, -0.12);
      calArcGeo.rotateY(Math.PI / 2);
      caliper6Pot.add(new THREE.Mesh(calArcGeo, tiMat));

      [2.18, 2.60, 3.02].forEach(function (pa) {
        [-0.145, 0.145].forEach(function (px) {
          var pot = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.058, 0.04, 14), amberMat);
          pot.rotation.z = Math.PI / 2;
          pot.position.set(px, Math.sin(pa) * 0.58, Math.cos(pa) * 0.58);
          caliper6Pot.add(pot);
        });
      });

      var banjo = new THREE.Mesh(new THREE.CylinderGeometry(0.048, 0.048, 0.08, 12), tiMat);
      banjo.position.set(0, 0.66, -0.34);
      caliper6Pot.add(banjo);

      var brakePipe = new THREE.Mesh(new THREE.CylinderGeometry(0.024, 0.024, 0.56, 10), f1RedMat);
      brakePipe.position.set(0, 0.96, -0.34);
      brakeSnapGroup.add(brakePipe);

      var valveBracket = new THREE.Mesh(new THREE.BoxGeometry(0.30, 0.06, 0.14), tiMat);
      valveBracket.position.set(0.14, 0.58, -0.34);
      brakeSnapGroup.add(valveBracket);

      var valveTopCap = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, 0.07, 18), tiMat);
      valveTopCap.position.set(0.28, 0.55, -0.34);
      brakeSnapGroup.add(valveTopCap);

      var valvePushrod = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.56, 12), tiMat);
      valvePushrod.position.set(0.28, 0.28, -0.34);
      brakeSnapGroup.add(valvePushrod);

      var snapSpring = new THREE.Mesh(createHelicalSpringGeometry(0.095, 0.42, 6, 0.016), amberMat);
      snapSpring.rotation.x = Math.PI / 2;
      snapSpring.position.set(0.28, 0.34, -0.34);
      brakeSnapGroup.add(snapSpring);

      var valvePlunger = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.06, 18), skyCyanMat);
      valvePlunger.position.set(0.28, 0.10, -0.34);
      brakeSnapGroup.add(valvePlunger);

      // ======================================================================
      // 6. C1-CONTINUOUS SAFE-FRAMED CAMERA KEYFRAMES (24 KEYS)
      // ======================================================================
      var camKeys = [
        { t: 0.25, pos: [-8.8, 3.6, 13.8], look: [0.35, 0.65, -2.5] },
        { t: 4.65, pos: [-8.2, 3.3, 13.0], look: [0.35, 0.65, -2.5] },
        { t: 5.25, pos: [10.4, 4.0, 14.8], look: [0, 0.55, -2.2] },
        { t: 9.65, pos: [9.8, 3.7, 14.0], look: [0, 0.55, -2.2] },
        { t: 10.25, pos: [-9.8, 4.2, 13.8], look: [0, 0.55, -2.4] },
        { t: 14.65, pos: [-9.2, 3.9, 13.0], look: [0, 0.55, -2.4] },
        { t: 15.25, pos: [0.75, 0.28, 4.65], look: [0, 0.02, 0] },
        { t: 19.65, pos: [-0.65, 0.22, 4.35], look: [0, 0.02, 0] },
        { t: 20.25, pos: [4.2, 1.15, 4.6], look: [0, -0.05, 0] },
        { t: 24.65, pos: [3.9, 1.05, 4.3], look: [0, -0.05, 0] },
        { t: 25.25, pos: [3.6, 1.35, 2.8], look: [0, -0.05, 0.05] },
        { t: 29.65, pos: [3.1, 1.05, 3.5], look: [0, -0.05, 0.05] },
        { t: 30.25, pos: [4.1, 1.1, 4.4], look: [0, 0.0, 0] },
        { t: 34.65, pos: [3.8, 1.0, 4.1], look: [0, 0.0, 0] },
        { t: 35.25, pos: [11.6, 3.4, 13.6], look: [0, 0.65, 0] },
        { t: 39.65, pos: [12.2, 3.6, 14.2], look: [0, 0.65, 0] },
        { t: 40.25, pos: [3.6, 0.95, 3.2], look: [0.05, 0.15, -0.08] },
        { t: 44.65, pos: [3.3, 0.85, 3.0], look: [0.05, 0.15, -0.08] },
        { t: 45.05, pos: [-8.2, 3.5, 14.2], look: [0, 0.6, -1.5] },
        { t: 49.65, pos: [-7.2, 3.0, 12.8], look: [0, 0.6, -1.5] },
        { t: 50.25, pos: [8.4, 2.8, 10.8], look: [0, 0.55, 0.2] },
        { t: 54.65, pos: [7.8, 2.6, 10.0], look: [0, 0.55, 0.2] },
        { t: 55.25, pos: [-7.6, 2.6, 11.4], look: [0, 0.65, 0] },
        { t: 59.65, pos: [-8.4, 3.0, 12.4], look: [0, 0.65, 0] },
      ];

      function sampleCamera(t) {
        if (t <= camKeys[0].t) return camKeys[0];
        if (t >= camKeys[camKeys.length - 1].t) return camKeys[camKeys.length - 1];
        for (var i = 0; i < camKeys.length - 1; i++) {
          var a = camKeys[i], b = camKeys[i + 1];
          if (t >= a.t && t <= b.t) {
            var u = smoothstep(a.t, b.t, t);
            return {
              pos: [lerp(a.pos[0], b.pos[0], u), lerp(a.pos[1], b.pos[1], u), lerp(a.pos[2], b.pos[2], u)],
              look: [lerp(a.look[0], b.look[0], u), lerp(a.look[1], b.look[1], u), lerp(a.look[2], b.look[2], u)],
            };
          }
        }
        return camKeys[0];
      }

      // ======================================================================
      // 7. DETERMINISTIC RENDER FUNCTION
      // ======================================================================
      function renderSceneAt(t) {
        t = clamp(t, 0, window.TOTAL_DURATION);
        var curTel = computeTelemetry(t);

        var cam = sampleCamera(t);
        camera.position.set(cam.pos[0], cam.pos[1], cam.pos[2]);
        camera.lookAt(cam.look[0], cam.look[1], cam.look[2]);

        var isTrack = t < 15.0 || (t >= 35.0 && t < 40.0) || t >= 45.0;
        var isWheel = t >= 15.0 && t < 20.0;
        var isWing = (t >= 20.0 && t < 25.0) || (t >= 30.0 && t < 35.0);
        var isActuator = t >= 25.0 && t < 30.0;
        var isAeroBal = t >= 35.0 && t < 40.0;
        var isBrakeSnap = t >= 40.0 && t < 45.0;
        var isStudio = isWheel || isWing || isActuator || isAeroBal || isBrakeSnap;

        scene.background = isStudio ? studioTex : skyTex;
        scene.fog = isStudio ? studioFog : trackFog;

        trackGroup.visible = isTrack && !isAeroBal;
        chaseCar.group.visible = isTrack;
        leadCar.group.visible = t < 15.0 || (t >= 45.0 && t < 50.0);
        wakeGroup.visible = t >= 5.0 && t < 10.0;
        detectGroup.visible = t >= 10.0 && t < 15.0;
        wheelGroup.visible = isWheel;
        wingHeroGroup.visible = isWing;
        actuatorGroup.visible = isActuator;
        aeroBalanceGroup.visible = isAeroBal;
        brakeSnapGroup.visible = isBrakeSnap;

        // Animate CFD Ribbon Flow Textures
        laminarFlowTex.offset.x = -(t * 2.8) % 1.0;
        turbFlowTex.offset.x = -(t * 3.4) % 1.0;

        if (isTrack) {
          var spdFactor = curTel.speed / 10.0;
          asphaltTex.offset.y = -(t * spdFactor * 0.22) % 1.0;
          grassTex.offset.y = -(t * spdFactor * 0.22) % 1.0;
          gantryGroup.position.z = (t * spdFactor * 0.55) % 24;

          chaseCar.drsPivot.rotation.x = curTel.drsPct * -0.56;
          chaseCar.wheelSpins.forEach(function (ws) { ws.rotation.x = -t * spdFactor * 0.9; });
          leadCar.wheelSpins.forEach(function (ws) { ws.rotation.x = -t * spdFactor * 0.88; });

          if (t >= 45.0 && t < 50.0) {
            var passU = smoothstep(45.3, 49.5, t);
            chaseCar.group.position.set(lerp(-0.9, -1.35, passU), 0, lerp(1.5, -5.8, passU));
            leadCar.group.position.set(1.25, 0, lerp(-3.8, -1.0, passU));
          } else {
            chaseCar.group.position.set(0, 0, 0);
            leadCar.group.position.set(0, 0, -6.2);
          }

          var heat = t >= 50.0 && t < 55.0 ? smoothstep(50.2, 51.0, t) * (1 - smoothstep(54.2, 55.0, t)) : 0.0;
          chaseCar.rotorMats.forEach(function (rm) { rm.emissiveIntensity = heat * 3.0; });
          chaseCar.group.rotation.x = -0.048 * heat;
          chaseCar.group.position.y = -0.018 * heat;
        }

        if (wakeGroup.visible) {
          frontGripRing.scale.setScalar(1.0 + 0.08 * Math.sin(t * 16.0));
        }

        if (detectGroup.visible) {
          laserCurtain.material.opacity = 0.12 + 0.08 * Math.sin(t * 14.0);
        }

        if (isWheel) {
          oledCtx.fillStyle = '#0f1218';
          oledCtx.fillRect(0, 0, 512, 256);
          oledCtx.strokeStyle = curTel.drsPct > 0.5 ? '#00d26a' : '#e10600';
          oledCtx.lineWidth = 6;
          oledCtx.strokeRect(8, 8, 496, 240);
          oledCtx.textAlign = 'center';
          oledCtx.textBaseline = 'middle';
          oledCtx.fillStyle = '#f8fafc';
          oledCtx.font = 'bold 34px Inter, sans-serif';
          oledCtx.fillText('GEAR ' + curTel.gear + '  •  ' + curTel.speed + ' KM/H', 256, 84, 468);
          oledCtx.fillStyle = curTel.drsPct > 0.5 ? '#00d26a' : '#f59e0b';
          oledCtx.font = 'bold 42px Inter, sans-serif';
          oledCtx.fillText(curTel.drsPct > 0.5 ? 'DRS OPEN 85MM' : 'DRS ARMED', 256, 174, 468);
          oledTex.needsUpdate = true;

          var press = smoothstep(17.0, 17.25, t) * (1 - smoothstep(17.6, 18.0, t));
          drsBtn.position.z = 0.08 - press * 0.035;
          var ringU = smoothstep(17.15, 18.2, t);
          drsBtnRing.scale.setScalar(1.0 + ringU * 2.2);
          drsBtnRing.material.opacity = ringU > 0 && ringU < 1 ? (1 - ringU) * 0.9 : 0;
        }

        if (isWing) {
          var openAmt = t >= 30.0 ? smoothstep(30.8, 32.2, t) : 0.0;
          heroFlapPivot.rotation.x = openAmt * -0.56;
          caliperBar.scale.y = 0.15 + openAmt * 1.45;
          caliperBar.position.y = -0.10 + openAmt * 0.16;
          closedWingRibbons.visible = openAmt < 0.45;
          openWingRibbons.visible = openAmt >= 0.45;
        }

        if (isActuator) {
          var actU = smoothstep(26.0, 28.4, t) * (1 - smoothstep(29.2, 29.9, t));
          pistonRodGroup.position.z = actU * 0.28;
          returnSpring.scale.z = 1.0 - actU * 0.36;
          returnSpring.position.z = 0.28 + actU * 0.10;
          bellcrankGroup.rotation.x = -actU * 0.52;

          var wIn = t * 8.0;
          sInGrp.rotation.z = wIn;
          sMidGrp.rotation.z = -wIn * (14 / 22);
          sOutGrp.rotation.z = wIn * (14 / 18);
        }

        if (isAeroBal) {
          var aeroU = smoothstep(35.8, 37.8, t);
          var dragLen = 2.1 * (1.0 - 0.26 * aeroU);
          dragVec.shaft.scale.y = dragLen;
          dragVec.shaft.position.y = dragLen * 0.5;
          dragVec.head.position.y = dragLen + 0.21;

          var velLen = 1.9 * (1.0 + 0.22 * aeroU);
          velVec.shaft.scale.y = velLen;
          velVec.shaft.position.y = velLen * 0.5;
          velVec.head.position.y = velLen + 0.21;

          var dfLen = 1.45 * (1.0 - 0.22 * aeroU);
          downforceVec.shaft.scale.y = dfLen;
          downforceVec.shaft.position.y = dfLen * 0.5;
          downforceVec.head.position.y = dfLen + 0.21;
        }

        if (isBrakeSnap) {
          var snapU = smoothstep(42.15, 42.22, t);
          brakeSpinGrp.rotation.x = -t * (18.0 - snapU * 8.0);
          brakeRotorMat.emissiveIntensity = 0.25 + snapU * 2.2;
          var sprScale = 0.65 + snapU * 0.35;
          snapSpring.scale.z = sprScale;
          var sprLen = 0.42 * sprScale;
          snapSpring.position.y = 0.515 - sprLen * 0.5;
          valvePlunger.position.y = 0.515 - sprLen - 0.03;
        }

        renderer.render(scene, camera);
      }

      renderAtRef.current = renderSceneAt;
      renderSceneAt(stateRef.current.sec);

      var rafId = 0;
      var loop = function () {
        renderSceneAt(stateRef.current.sec);
        rafId = requestAnimationFrame(loop);
      };
      rafId = requestAnimationFrame(loop);

      return function () {
        cancelAnimationFrame(rafId);
        renderer.dispose();
      };
    }, []);

    React.useLayoutEffect(function () {
      if (renderAtRef.current) {
        renderAtRef.current(timeSec);
      }
    }, [timeSec]);

    // ========================================================================
    // 8. BESPOKE F1 TV BROADCAST HUD (NO Cyberpunk / NO Pixel-Art)
    // ========================================================================
    var s = tel.scene;
    var badgeColors = {
      neutral: '#e10600',
      red: '#e10600',
      amber: '#f59e0b',
      cyan: '#0ea5e9',
      green: '#00d26a',
    };
    var badgeCol = badgeColors[s.mode] || '#e10600';
    var rpmPct = clamp((tel.rpm / 12500) * 100, 0, 100);
    var showOutroPoll = timeSec >= 56.2;
    var gapStr = (tel.gapSec >= 0 ? '+' : '') + tel.gapSec.toFixed(2) + 's';

    return e('div', { style: { position: 'relative', width: 1080, height: 1920, overflow: 'hidden', background: '#cbd5e1' } },
      e('div', { ref: mountRef, style: { position: 'absolute', inset: 0, zIndex: 1 } }),

      // TOP F1 BROADCAST TIMING & DRS STATUS BAR (y = 44..220)
      e('div', {
        style: { position: 'absolute', top: 44, left: 48, right: 48, zIndex: 10, pointerEvents: 'none' }
      },
        e('div', {
          style: {
            background: 'rgba(15, 18, 24, 0.86)',
            backdropFilter: 'blur(12px)',
            WebkitBackdropFilter: 'blur(12px)',
            border: '1px solid rgba(255, 255, 255, 0.14)',
            borderLeft: '7px solid #e10600',
            borderRadius: 16,
            padding: '22px 28px',
            boxShadow: '0 16px 36px rgba(0, 0, 0, 0.35)',
          }
        },
          e('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 10 } },
            e('div', { style: { display: 'flex', alignItems: 'center', gap: 14 } },
              e('span', { style: { fontSize: 18, fontWeight: 900, letterSpacing: '0.14em', color: '#e10600' } }, 'MONZA // LAP 42/53'),
              e('span', { style: { fontSize: 17, fontWeight: 700, letterSpacing: '0.12em', color: '#94a3b8' } }, s.tag)
            ),
            e('span', {
              style: {
                fontSize: 16, fontWeight: 800, letterSpacing: '0.10em',
                padding: '5px 14px', borderRadius: 6,
                background: badgeCol, color: s.mode === 'green' || s.mode === 'amber' ? '#0f1218' : '#ffffff'
              }
            }, s.badge)
          ),
          e('div', { style: { fontSize: 42, fontWeight: 900, letterSpacing: '0.02em', color: '#ffffff', lineHeight: 1.1 } }, s.title),
          e('div', { style: { fontSize: 21, fontWeight: 500, color: '#cbd5e1', marginTop: 8 } }, s.sub)
        )
      ),

      // SCENE 12 UPPER-SKY F1 BROADCAST POLL (56.2 - 60.0s)
      showOutroPoll ? e('div', {
        style: {
          position: 'absolute', top: 288, left: 64, right: 64, zIndex: 11,
          background: 'rgba(15, 18, 24, 0.88)',
          backdropFilter: 'blur(12px)',
          border: '1px solid rgba(255, 255, 255, 0.16)',
          borderLeft: '6px solid #e10600',
          borderRadius: 14, padding: '18px 24px',
          opacity: smoothstep(56.2, 56.7, timeSec),
        }
      },
        e('div', { style: { fontSize: 17, fontWeight: 900, letterSpacing: '0.16em', color: '#e10600', marginBottom: 10 } }, 'NEXT EXPLAINER POLL'),
        e('div', { style: { display: 'flex', flexDirection: 'column', gap: 6, fontSize: 21, fontWeight: 800, color: '#f8fafc' } },
          e('div', null, '01 // KOENIGSEGG FREEVALVE'),
          e('div', null, '02 // BUGATTI W16 QUAD-TURBO'),
          e('div', null, '03 // HONDA DOHC VTEC')
        )
      ) : null,

      // BOTTOM F1 BROADCAST TELEMETRY BAR (y = 1660..1860)
      e('div', {
        style: { position: 'absolute', left: 48, right: 48, bottom: 50, zIndex: 10, pointerEvents: 'none' }
      },
        e('div', {
          style: {
            background: 'rgba(15, 18, 24, 0.88)',
            backdropFilter: 'blur(12px)',
            WebkitBackdropFilter: 'blur(12px)',
            border: '1px solid rgba(255, 255, 255, 0.14)',
            borderRadius: 16,
            padding: '20px 28px',
            boxShadow: '0 16px 36px rgba(0, 0, 0, 0.35)',
          }
        },
          e('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 14 } },
            e('div', null,
              e('div', { style: { fontSize: 16, fontWeight: 700, letterSpacing: '0.14em', color: '#94a3b8', marginBottom: 4 } },
                '1.6L V6 HYBRID // ' + tel.firingHz + ' HZ // GAP ' + gapStr
              ),
              e('div', { style: { display: 'flex', alignItems: 'baseline', gap: 10 } },
                e('span', { style: { fontSize: 54, fontWeight: 900, fontVariantNumeric: 'tabular-nums', lineHeight: 1, color: '#ffffff' } }, tel.rpm.toLocaleString()),
                e('span', { style: { fontSize: 18, fontWeight: 700, color: '#94a3b8' } }, 'RPM')
              )
            ),
            e('div', { style: { display: 'flex', alignItems: 'center', gap: 14 } },
              e('div', {
                style: {
                  textAlign: 'right', padding: '10px 16px', borderRadius: 10,
                  background: 'rgba(255, 255, 255, 0.06)', border: '1px solid rgba(255, 255, 255, 0.14)'
                }
              },
                e('div', { style: { fontSize: 13, fontWeight: 700, letterSpacing: '0.12em', color: '#94a3b8' } }, 'SPEED // DRS SLOT'),
                e('div', { style: { fontSize: 26, fontWeight: 900, fontVariantNumeric: 'tabular-nums', color: tel.slotMm > 10 ? '#00d26a' : '#f8fafc' } },
                  tel.speed + ' KM/H · ' + tel.slotMm + 'MM'
                )
              ),
              e('div', {
                style: {
                  width: 88, height: 88, borderRadius: 12,
                  background: '#e10600',
                  display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center'
                }
              },
                e('div', { style: { fontSize: 13, fontWeight: 800, letterSpacing: '0.12em', color: 'rgba(255,255,255,0.85)' } }, 'GEAR'),
                e('div', { style: { fontSize: 48, fontWeight: 900, lineHeight: 1, color: '#ffffff' } }, tel.gear)
              )
            )
          ),
          // Smooth Continuous F1 Broadcast RPM Bar
          e('div', { style: { width: '100%', height: 14, borderRadius: 7, background: 'rgba(255,255,255,0.12)', overflow: 'hidden' } },
            e('div', {
              style: {
                width: rpmPct.toFixed(1) + '%',
                height: '100%',
                borderRadius: 7,
                background: 'linear-gradient(90deg, #0ea5e9 0%, #00d26a 60%, #e10600 92%)',
              }
            })
          ),
          e('div', {
            style: {
              display: 'flex', justifyContent: 'space-between', marginTop: 7,
              fontSize: 14, fontWeight: 700, color: '#94a3b8', fontVariantNumeric: 'tabular-nums'
            }
          },
            e('span', null, '0'),
            e('span', null, '4,000'),
            e('span', null, '8,000'),
            e('span', null, '12,500 RPM')
          )
        )
      )
    );
  };
})();
