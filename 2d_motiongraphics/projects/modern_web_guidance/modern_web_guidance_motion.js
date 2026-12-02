/**
 * Google's Fix for Outdated AI Code: modern-web-guidance
 * 2D Kinetic Motion Graphics on Three.js OrthographicCamera + Split-Screen Macro Cutaways
 * 30.0s • 10 Beat-Locked Scenes (128 BPM) • 1080x1920 • Three.js r158 + GSAP 3.12 + React 18 UMD
 */
(function () {
  'use strict';

  var e = React.createElement;
  var PROJ = window.PROJECT_SCORE || {};
  var BPM = PROJ.BPM || 128;
  var BEAT_SEC = PROJ.BEAT_SEC || (60.0 / BPM);
  var DURATION = PROJ.DURATION || 30.0;
  var SCENES = PROJ.SCENES || [];
  var SCORE = PROJ.SCORE || [];

  var easePower3Out = (typeof gsap !== 'undefined' && gsap.parseEase) ? gsap.parseEase('power3.out') : function (t) { return 1 - Math.pow(1 - t, 3); };
  var easeExpoInOut = (typeof gsap !== 'undefined' && gsap.parseEase) ? gsap.parseEase('expo.inOut') : function (t) { return t < 0.5 ? Math.pow(2, 20 * t - 10) / 2 : (2 - Math.pow(2, -20 * t + 10)) / 2; };

  function clamp(v, a, b) { return Math.max(a, Math.min(b, v)); }
  function lerp(a, b, t) { return a + (b - a) * clamp(t, 0, 1); }
  function smoothstep(a, b, x) {
    var t = clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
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
    var sc = SCENES[idx] || SCENES[0];
    var prev = idx > 0 ? SCENES[idx - 1] : sc;
    var span = Math.max(0.001, sc.end - sc.start);
    var localT = clamp((t - sc.start) / span, 0, 1);
    var transDur = BEAT_SEC * 0.85;
    var blend = idx > 0 ? easeExpoInOut(clamp((t - sc.start) / transDur, 0, 1)) : 1.0;

    var motionBlur = 0.0;
    for (var j = 0; j < SCORE.length; j++) {
      if (SCORE[j].motionBlur) {
        var dt = Math.abs(t - SCORE[j].t);
        if (dt <= 0.036) {
          var b = 1.0 - dt / 0.036;
          if (b > motionBlur) motionBlur = b;
        }
      }
    }

    var beatIdx = Math.floor(t / BEAT_SEC);
    var beatPhase = (t % BEAT_SEC) / BEAT_SEC;
    var beatPulse = Math.exp(-6.0 * beatPhase);

    return {
      idx: idx,
      scene: sc,
      prev: prev,
      localT: localT,
      blend: blend,
      motionBlur: motionBlur,
      beatIdx: beatIdx,
      beatPulse: beatPulse
    };
  }

  // ============================================================================
  // PROCEDURAL HIGH-DPI VECTOR CANVAS TEXTURES
  // ============================================================================
  function makeCardTexture(opts) {
    var w = opts.w || 640;
    var h = opts.h || 360;
    var c = document.createElement('canvas');
    c.width = w;
    c.height = h;
    var ctx = c.getContext('2d');

    // Background gradient
    var grad = ctx.createLinearGradient(0, 0, w, h);
    grad.addColorStop(0, opts.bg0 || '#1c1611');
    grad.addColorStop(1, opts.bg1 || '#120e0b');
    ctx.fillStyle = grad;
    roundRect(ctx, 4, 4, w - 8, h - 8, 22);
    ctx.fill();

    // Subtle CAD border
    ctx.strokeStyle = opts.border || 'rgba(245, 158, 11, 0.55)';
    ctx.lineWidth = 3;
    roundRect(ctx, 4, 4, w - 8, h - 8, 22);
    ctx.stroke();

    // Header bar
    ctx.fillStyle = opts.headerBg || 'rgba(245, 158, 11, 0.14)';
    roundRect(ctx, 18, 18, w - 36, 46, 10);
    ctx.fill();

    // Status dot
    ctx.fillStyle = opts.accent || '#f59e0b';
    ctx.beginPath();
    ctx.arc(42, 41, 7, 0, Math.PI * 2);
    ctx.fill();

    // Title
    ctx.fillStyle = opts.titleColor || '#fef3c7';
    ctx.font = 'bold 22px "Inter", sans-serif';
    ctx.fillText(opts.title || 'MODULE', 64, 49);

    // Badge
    if (opts.badge) {
      ctx.fillStyle = opts.accent || '#f59e0b';
      ctx.font = 'bold 18px monospace';
      ctx.textAlign = 'right';
      ctx.fillText(opts.badge, w - 32, 48);
      ctx.textAlign = 'left';
    }

    // Body lines
    var lines = opts.lines || [];
    for (var i = 0; i < lines.length; i++) {
      var ln = lines[i];
      ctx.fillStyle = ln.color || '#e7e5e4';
      ctx.font = ln.font || '600 22px monospace';
      ctx.fillText(ln.text, 30, 106 + i * 40);
    }

    // Corner CAD ticks
    ctx.strokeStyle = opts.accent || '#f59e0b';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(16, h - 26); ctx.lineTo(16, h - 16); ctx.lineTo(28, h - 16);
    ctx.moveTo(w - 28, h - 16); ctx.lineTo(w - 16, h - 16); ctx.lineTo(w - 16, h - 26);
    ctx.stroke();

    var tex = new THREE.CanvasTexture(c);
    tex.anisotropy = 4;
    tex.needsUpdate = true;
    return tex;
  }

  function roundRect(ctx, x, y, w, h, r) {
    ctx.beginPath();
    ctx.moveTo(x + r, y);
    ctx.lineTo(x + w - r, y);
    ctx.quadraticCurveTo(x + w, y, x + w, y + r);
    ctx.lineTo(x + w, y + h - r);
    ctx.quadraticCurveTo(x + w, y + h, x + w - r, y + h);
    ctx.lineTo(x + r, y + h);
    ctx.quadraticCurveTo(x, y + h, x, y + h - r);
    ctx.lineTo(x, y + r);
    ctx.quadraticCurveTo(x, y, x + r, y);
    ctx.closePath();
  }

  function makeGearMesh(outerR, innerR, teeth, depth, colorHex, emissiveHex) {
    var shape = new THREE.Shape();
    var step = (Math.PI * 2) / (teeth * 2);
    for (var i = 0; i < teeth * 2; i++) {
      var r = (i % 2 === 0) ? outerR : outerR * 0.82;
      var a0 = i * step;
      var a1 = a0 + step * 0.65;
      if (i === 0) shape.moveTo(Math.cos(a0) * r, Math.sin(a0) * r);
      else shape.lineTo(Math.cos(a0) * r, Math.sin(a0) * r);
      shape.lineTo(Math.cos(a1) * r, Math.sin(a1) * r);
    }
    shape.closePath();
    var hole = new THREE.Path();
    hole.absarc(0, 0, innerR, 0, Math.PI * 2, true);
    shape.holes.push(hole);

    var geo = new THREE.ExtrudeGeometry(shape, { depth: depth, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2 });
    geo.center();
    var mat = new THREE.MeshStandardMaterial({
      color: colorHex,
      emissive: emissiveHex || 0x000000,
      emissiveIntensity: 0.45,
      metalness: 0.65,
      roughness: 0.28
    });
    return new THREE.Mesh(geo, mat);
  }

  function makeCardMesh(w, h, opts, zDepth) {
    var tex = makeCardTexture(opts);
    var geo = new THREE.PlaneGeometry(w, h);
    var mat = new THREE.ShaderMaterial({
      uniforms: {
        uMap: { value: tex },
        uReveal: { value: 1.0 },
        uGlow: { value: 0.0 }
      },
      vertexShader: [
        'varying vec2 vUv;',
        'void main() {',
        '  vUv = uv;',
        '  gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);',
        '}'
      ].join('\n'),
      fragmentShader: [
        'uniform sampler2D uMap;',
        'uniform float uReveal;',
        'uniform float uGlow;',
        'varying vec2 vUv;',
        'void main() {',
        '  float edge = vUv.x * 0.75 + (1.0 - vUv.y) * 0.25;',
        '  float mask = smoothstep(uReveal + 0.06, uReveal - 0.02, edge);',
        '  if (mask < 0.02) discard;',
        '  vec4 col = texture2D(uMap, vUv);',
        '  col.rgb += vec3(1.0, 0.72, 0.25) * uGlow * 0.15;',
        '  gl_FragColor = vec4(col.rgb, col.a * mask);',
        '}'
      ].join('\n'),
      transparent: true,
      side: THREE.DoubleSide
    });
    var mesh = new THREE.Mesh(geo, mat);
    mesh.position.z = zDepth || 0;
    return mesh;
  }

  // ============================================================================
  // THREE.JS ENGINE BUILDER
  // ============================================================================
  function createEngine(container) {
    var W = 1080, H = 1920;
    var renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
    renderer.setSize(W, H);
    renderer.setPixelRatio(1);
    renderer.setClearColor(0x0e0c0a, 1);
    renderer.autoClear = false;
    renderer.localClippingEnabled = true;
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    var scene = new THREE.Scene();

    // Warm cinematic lighting
    var amb = new THREE.AmbientLight(0xffe8c2, 0.85);
    scene.add(amb);
    var keyLight = new THREE.DirectionalLight(0xfbbf24, 1.45);
    keyLight.position.set(5, 8, 10);
    scene.add(keyLight);
    var rimLight = new THREE.DirectionalLight(0x14b8a6, 0.95);
    rimLight.position.set(-7, -4, 6);
    scene.add(rimLight);

    // Cameras
    var mainCam = new THREE.OrthographicCamera(-5, 5, 8.88, -8.88, 0.1, 100);
    var microCam = new THREE.PerspectiveCamera(32, 1080 / 640, 0.1, 100);

    // Background Shader Plane (Warm Cinematic Architectural Grid)
    var bgScene = new THREE.Scene();
    var bgCam = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    var bgMat = new THREE.ShaderMaterial({
      uniforms: {
        uTime: { value: 0 },
        uBeat: { value: 0 },
        uMood: { value: 0 }
      },
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.0,1.0); }',
      fragmentShader: [
        'uniform float uTime; uniform float uBeat; uniform float uMood; varying vec2 vUv;',
        'void main(){',
        '  vec2 p = vUv - 0.5;',
        '  float d = length(p * vec2(1.0, 1.777));',
        '  vec3 base = vec3(0.055, 0.047, 0.039);',
        '  vec3 warm = mix(vec3(0.18, 0.09, 0.03), vec3(0.03, 0.14, 0.13), uMood);',
        '  vec3 col = mix(warm, base, smoothstep(0.05, 0.88, d));',
        '  vec2 g = fract(vUv * vec2(18.0, 32.0));',
        '  float grid = step(0.96, g.x) + step(0.96, g.y);',
        '  col += vec3(0.96, 0.62, 0.04) * grid * (0.04 + 0.03 * uBeat);',
        '  float dotM = smoothstep(0.08, 0.02, length(fract(vUv * vec2(36.0, 64.0)) - 0.5));',
        '  col += vec3(0.96, 0.75, 0.35) * dotM * 0.035;',
        '  gl_FragColor = vec4(col, 1.0);',
        '}'
      ].join('\n'),
      depthWrite: false
    });
    bgScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), bgMat));

    // InstancedMesh Data Stream Particles
    var PART_COUNT = 160;
    var partGeo = new THREE.BoxGeometry(0.08, 0.08, 0.08);
    var partMat = new THREE.MeshBasicMaterial({ color: 0xfbbf24, transparent: true, opacity: 0.75 });
    var particles = new THREE.InstancedMesh(partGeo, partMat, PART_COUNT);
    var dummy = new THREE.Object3D();
    var partSeeds = [];
    for (var p = 0; p < PART_COUNT; p++) {
      partSeeds.push({
        x: (Math.sin(p * 12.9898) * 4.5),
        y: ((p / PART_COUNT) * 14.0 - 7.0),
        z: (Math.cos(p * 7.23) * 2.2),
        spd: 0.8 + (p % 7) * 0.25
      });
    }
    scene.add(particles);

    // ==========================================================================
    // 10 DISTINCT SCENE ASSEMBLIES
    // ==========================================================================
    var groups = {};
    for (var s = 1; s <= 10; s++) {
      groups[s] = new THREE.Group();
      groups[s].visible = false;
      scene.add(groups[s]);
    }

    // --- SCENE 1: STALE AI CODE ---
    var s1Core = new THREE.Mesh(
      new THREE.OctahedronGeometry(1.15, 0),
      new THREE.MeshStandardMaterial({ color: 0xef4444, emissive: 0x7f1d1d, emissiveIntensity: 0.6, roughness: 0.3, metalness: 0.5 })
    );
    var s1Ring1 = new THREE.Mesh(new THREE.TorusGeometry(1.85, 0.045, 16, 64), new THREE.MeshBasicMaterial({ color: 0xf59e0b }));
    var s1Ring2 = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.035, 16, 64), new THREE.MeshBasicMaterial({ color: 0xef4444 }));
    var s1Card = makeCardMesh(5.6, 2.7, {
      title: 'LEGACY_AI_OUTPUT.JS',
      badge: '148 KB BLOAT',
      accent: '#ef4444',
      border: 'rgba(239, 68, 68, 0.65)',
      lines: [
        { text: "$('#modal').fadeIn(300);", color: '#fca5a5' },
        { text: 'float: left; /* 2016 */', color: '#fdba74' },
        { text: 'import polyfill from "heavy";', color: '#fca5a5' }
      ]
    }, 1.2);
    s1Card.position.set(0, -2.5, 1.2);
    groups[1].add(s1Core, s1Ring1, s1Ring2, s1Card);

    // --- SCENE 2: LEGACY WEIGHT DECAY (Exploded + Split Macro Gears) ---
    var s2Layers = [];
    var s2Specs = [
      { t: 'LAYER 01 • JQUERY', b: '89 KB', c: '#ef4444' },
      { t: 'LAYER 02 • POLYFILLS', b: '59 KB', c: '#f97316' },
      { t: 'LAYER 03 • FLOAT GRID', b: 'LEGACY', c: '#f59e0b' },
      { t: 'LAYER 04 • MANUAL ARIA', b: 'BROKEN', c: '#ef4444' }
    ];
    for (var i2 = 0; i2 < s2Specs.length; i2++) {
      var m2 = makeCardMesh(4.6, 1.25, {
        title: s2Specs[i2].t,
        badge: s2Specs[i2].b,
        accent: s2Specs[i2].c,
        border: 'rgba(249, 115, 22, 0.55)',
        lines: [{ text: 'OBSOLETE PATTERN DETECTED', color: '#fed7aa' }]
      }, 0);
      groups[2].add(m2);
      s2Layers.push(m2);
    }
    var s2GearA = makeGearMesh(0.95, 0.3, 12, 0.25, 0xf97316, 0x9a3412);
    var s2GearB = makeGearMesh(0.68, 0.2, 9, 0.25, 0xef4444, 0x7f1d1d);
    s2GearA.position.set(-0.65, 0.15, 0.4);
    s2GearB.position.set(0.85, 0.15, 0.4);
    groups[2].add(s2GearA, s2GearB);

    // --- SCENE 3: MODERN WEB GUIDANCE (Exploded 6-Pillar Wheel) ---
    var s3Hub = new THREE.Mesh(
      new THREE.CylinderGeometry(0.95, 0.95, 0.35, 32),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xb45309, emissiveIntensity: 0.5, metalness: 0.7, roughness: 0.2 })
    );
    s3Hub.rotation.x = Math.PI / 2;
    var s3Ring = new THREE.Mesh(new THREE.TorusGeometry(1.4, 0.05, 16, 64), new THREE.MeshBasicMaterial({ color: 0x14b8a6 }));
    groups[3].add(s3Hub, s3Ring);
    var s3Pillars = ['UX & TRANSITIONS', 'CSS & OKLCH', 'INP & YIELD', 'POPOVER & DIALOG', 'A11Y & KEYBOARD', 'BUILT-IN AI'];
    var s3Cards = [];
    for (var i3 = 0; i3 < 6; i3++) {
      var c3 = makeCardMesh(2.55, 1.05, {
        title: s3Pillars[i3],
        badge: '0' + (i3 + 1),
        accent: '#14b8a6',
        border: 'rgba(20, 184, 166, 0.6)',
        lines: [{ text: 'CHROME • EDGE • MDN', color: '#99f6e4', font: '600 18px monospace' }]
      }, 0.3);
      groups[3].add(c3);
      s3Cards.push(c3);
    }

    // --- SCENE 4: 277 PLATFORM FEATURES (Exploded Matrix + Split CLI Pipe) ---
    var s4Tiles = [];
    var s4Cats = ['CSS 144', 'WEB APIS', 'FORMS', 'A11Y', 'PERF', 'BUILT-IN AI'];
    for (var i4 = 0; i4 < 6; i4++) {
      var tile = makeCardMesh(2.4, 1.35, {
        title: s4Cats[i4],
        badge: 'ACTIVE',
        accent: i4 % 2 === 0 ? '#f59e0b' : '#14b8a6',
        lines: [{ text: 'BASELINE DATA', color: '#fef3c7', font: '600 18px monospace' }]
      }, 0);
      groups[4].add(tile);
      s4Tiles.push(tile);
    }
    var s4Cli = makeCardMesh(5.2, 1.6, {
      title: 'CLI // NPX MODERN-WEB-GUIDANCE',
      badge: 'LIVE',
      accent: '#14b8a6',
      lines: [
        { text: '$ npx modern-web-guidance search', color: '#5eead4' },
        { text: '> 277 FEATURES INDEXED', color: '#fbbf24' }
      ]
    }, 0.3);
    s4Cli.position.set(0.1, -0.1, 0.3);
    groups[4].add(s4Cli);

    // --- SCENE 5: TOKEN PRUNING ENGINE (Rotary Blades + Split Macro) ---
    var s5Blade1 = makeGearMesh(1.35, 0.35, 16, 0.22, 0xf59e0b, 0x92400e);
    var s5Blade2 = makeGearMesh(1.05, 0.28, 12, 0.22, 0x14b8a6, 0x0f766e);
    s5Blade1.position.set(-0.7, 0.0, 0.2);
    s5Blade2.position.set(0.95, 0.0, 0.2);
    var s5CardIn = makeCardMesh(3.2, 1.4, {
      title: 'RAW SPEC DOCS',
      badge: '100% TOKENS',
      accent: '#ef4444',
      lines: [{ text: 'PRUNING BOILERPLATE...', color: '#fca5a5', font: '600 18px monospace' }]
    }, 0.5);
    s5CardIn.position.set(-1.6, 2.1, 0.5);
    var s5CardOut = makeCardMesh(3.2, 1.4, {
      title: 'PRUNED SKILL',
      badge: '-68% TOKENS',
      accent: '#14b8a6',
      lines: [{ text: 'HIGH-DENSITY PATTERNS', color: '#5eead4', font: '600 18px monospace' }]
    }, 0.5);
    s5CardOut.position.set(1.6, -2.1, 0.5);
    groups[5].add(s5Blade1, s5Blade2, s5CardIn, s5CardOut);

    // --- SCENE 6: NATIVE UI PRIMITIVES (Exploded DOM Stack) ---
    var s6Cards = [];
    var s6Items = [
      { t: 'POPOVER="AUTO"', b: '0 KB JS', l: 'Native light-dismiss layer', c: '#14b8a6' },
      { t: 'ANCHOR-NAME', b: 'CSS ONLY', l: 'Zero Popper.js positioning', c: '#f59e0b' },
      { t: '<DIALOG> MODAL', b: 'TOP LAYER', l: 'Built-in focus trap & Esc', c: '#fbbf24' },
      { t: '@STARTING-STYLE', b: '60 FPS', l: 'Native entry/exit animate', c: '#14b8a6' }
    ];
    for (var i6 = 0; i6 < s6Items.length; i6++) {
      var c6 = makeCardMesh(4.9, 1.25, {
        title: s6Items[i6].t,
        badge: s6Items[i6].b,
        accent: s6Items[i6].c,
        lines: [{ text: s6Items[i6].l, color: '#fef3c7', font: '600 20px monospace' }]
      }, 0);
      groups[6].add(c6);
      s6Cards.push(c6);
    }

    // --- SCENE 7: CSS OKLCH & SUBGRID (Exploded + Split Compositor Gears) ---
    var s7Gear1 = makeGearMesh(1.1, 0.32, 14, 0.25, 0xfbbf24, 0xb45309);
    var s7Gear2 = makeGearMesh(0.78, 0.22, 10, 0.25, 0x14b8a6, 0x0f766e);
    s7Gear1.position.set(-0.6, 0.05, 0.25);
    s7Gear2.position.set(0.95, 0.05, 0.25);
    var s7Wheel = new THREE.Mesh(
      new THREE.TorusGeometry(1.9, 0.14, 20, 64),
      new THREE.MeshStandardMaterial({ color: 0xf59e0b, emissive: 0xd97706, emissiveIntensity: 0.45, metalness: 0.4, roughness: 0.3 })
    );
    var s7Card = makeCardMesh(4.8, 1.6, {
      title: 'OKLCH() + SUBGRID',
      badge: '120 HZ GPU',
      accent: '#14b8a6',
      lines: [
        { text: 'grid-template-rows: subgrid;', color: '#5eead4', font: '600 19px monospace' },
        { text: 'color: oklch(72% 0.18 65);', color: '#fde68a', font: '600 19px monospace' }
      ]
    }, 0.9);
    s7Card.position.set(0, -2.35, 0.9);
    groups[7].add(s7Gear1, s7Gear2, s7Wheel, s7Card);

    // --- SCENE 8: INP & SCHEDULER.YIELD (Exploded Task Chunks) ---
    var s8Chunks = [];
    for (var i8 = 0; i8 < 5; i8++) {
      var ch = makeCardMesh(4.4, 0.85, {
        title: 'TASK CHUNK 0' + (i8 + 1),
        badge: 'YIELD()',
        accent: i8 === 4 ? '#14b8a6' : '#f59e0b',
        lines: [{ text: 'await scheduler.yield(); // 18ms INP', color: '#fef3c7', font: '600 18px monospace' }]
      }, 0);
      groups[8].add(ch);
      s8Chunks.push(ch);
    }

    // --- SCENE 9: LEGACY-SCAN AUDIT (AST Scanner + Split Macro) ---
    var s9Target = makeCardMesh(5.0, 2.6, {
      title: 'LEGACY-SCAN AUDIT',
      badge: 'BASELINE GATE',
      accent: '#14b8a6',
      lines: [
        { text: 'SCANNING AST & CSS RULES...', color: '#fde68a' },
        { text: 'keepWhen / dropWhen RUBRIC', color: '#5eead4' },
        { text: 'STATUS: 100% MODERNIZED', color: '#34d399' }
      ]
    }, 0.0);
    s9Target.position.set(-0.35, 0.2, 0.0);
    var s9Laser = new THREE.Mesh(
      new THREE.BoxGeometry(5.3, 0.08, 0.12),
      new THREE.MeshBasicMaterial({ color: 0x14b8a6 })
    );
    s9Laser.position.set(-0.35, 0.2, 0.15);
    var s9Gear = makeGearMesh(0.82, 0.24, 12, 0.22, 0x14b8a6, 0x0f766e);
    s9Gear.position.set(1.85, -0.75, 0.35);
    groups[9].add(s9Target, s9Laser, s9Gear);

    // --- SCENE 10: ZERO BLOAT SHIPPED (Resolved Emblem) ---
    var s10Core = new THREE.Mesh(
      new THREE.IcosahedronGeometry(1.15, 0),
      new THREE.MeshStandardMaterial({ color: 0x14b8a6, emissive: 0x0f766e, emissiveIntensity: 0.65, metalness: 0.6, roughness: 0.2 })
    );
    var s10Ring1 = new THREE.Mesh(new THREE.TorusGeometry(1.85, 0.05, 16, 64), new THREE.MeshBasicMaterial({ color: 0xfbbf24 }));
    var s10Ring2 = new THREE.Mesh(new THREE.TorusGeometry(2.35, 0.04, 16, 64), new THREE.MeshBasicMaterial({ color: 0x14b8a6 }));
    var s10Card = makeCardMesh(5.6, 2.3, {
      title: 'MODERN-WEB-GUIDANCE',
      badge: 'BASELINE OK',
      accent: '#14b8a6',
      lines: [
        { text: '0 KB POLYFILLS • 18 MS INP', color: '#5eead4' },
        { text: '277 NATIVE WEB FEATURES', color: '#fde68a' }
      ]
    }, 1.0);
    s10Card.position.set(0, -2.55, 1.0);
    groups[10].add(s10Core, s10Ring1, s10Ring2, s10Card);

    // ==========================================================================
    // MULTI-PASS EFFECT COMPOSER (Bloom + Directional Motion Blur + Grade)
    // ==========================================================================
    var rtScene = new THREE.WebGLRenderTarget(W, H, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });
    var rtBloom = new THREE.WebGLRenderTarget(W / 2, H / 2, { minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter });

    var blurMat = new THREE.ShaderMaterial({
      uniforms: { tDiffuse: { value: rtScene.texture } },
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.0,1.0); }',
      fragmentShader: [
        'uniform sampler2D tDiffuse; varying vec2 vUv;',
        'void main(){',
        '  vec4 sum = vec4(0.0);',
        '  vec2 off = vec2(0.004, 0.0022);',
        '  sum += texture2D(tDiffuse, vUv - off * 2.0) * 0.15;',
        '  sum += texture2D(tDiffuse, vUv - off) * 0.22;',
        '  sum += texture2D(tDiffuse, vUv) * 0.26;',
        '  sum += texture2D(tDiffuse, vUv + off) * 0.22;',
        '  sum += texture2D(tDiffuse, vUv + off * 2.0) * 0.15;',
        '  float lum = dot(sum.rgb, vec3(0.299, 0.587, 0.114));',
        '  gl_FragColor = vec4(sum.rgb * smoothstep(0.42, 0.95, lum), 1.0);',
        '}'
      ].join('\n')
    });
    var bloomScene = new THREE.Scene();
    bloomScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), blurMat));

    var compMat = new THREE.ShaderMaterial({
      uniforms: {
        tScene: { value: rtScene.texture },
        tBloom: { value: rtBloom.texture },
        uMotionBlur: { value: 0.0 }
      },
      vertexShader: 'varying vec2 vUv; void main(){ vUv=uv; gl_Position=vec4(position.xy,0.0,1.0); }',
      fragmentShader: [
        'uniform sampler2D tScene; uniform sampler2D tBloom; uniform float uMotionBlur; varying vec2 vUv;',
        'void main(){',
        '  vec3 base = texture2D(tScene, vUv).rgb;',
        '  if (uMotionBlur > 0.01) {',
        '    vec2 dir = vec2(0.012 * uMotionBlur, 0.0);',
        '    base = (base + texture2D(tScene, vUv - dir).rgb + texture2D(tScene, vUv + dir).rgb) / 3.0;',
        '  }',
        '  vec3 glow = texture2D(tBloom, vUv).rgb * 0.55;',
        '  vec3 col = base + glow;',
        '  float vig = smoothstep(0.95, 0.35, length(vUv - 0.5));',
        '  col *= mix(0.84, 1.0, vig);',
        '  gl_FragColor = vec4(col, 1.0);',
        '}'
      ].join('\n')
    });
    var compScene = new THREE.Scene();
    compScene.add(new THREE.Mesh(new THREE.PlaneGeometry(2, 2), compMat));

    // ==========================================================================
    // FRAME RENDERER
    // ==========================================================================
    function renderAt(t) {
      var st = getSceneState(t);
      var sc = st.scene;
      var prev = st.prev;
      var lt = st.localT;
      var b = st.blend;

      bgMat.uniforms.uTime.value = t;
      bgMat.uniforms.uBeat.value = st.beatPulse;
      bgMat.uniforms.uMood.value = smoothstep(4.5, 9.0, t);

      // Update InstancedMesh particles
      for (var p = 0; p < PART_COUNT; p++) {
        var sd = partSeeds[p];
        var py = ((sd.y + t * sd.spd * (sc.id <= 2 ? -1.4 : 1.6) + 7.0) % 14.0) - 7.0;
        dummy.position.set(sd.x, py, sd.z);
        dummy.rotation.set(t * 1.4 + p, t * 0.9, 0);
        var sScale = 0.65 + 0.35 * Math.sin(t * 3.0 + p);
        dummy.scale.set(sScale, sScale, sScale);
        dummy.updateMatrix();
        particles.setMatrixAt(p, dummy.matrix);
      }
      particles.instanceMatrix.needsUpdate = true;
      partMat.color.setHex(sc.id <= 2 ? 0xef4444 : (sc.id >= 9 ? 0x14b8a6 : 0xfbbf24));

      // Toggle active scene group
      for (var s = 1; s <= 10; s++) {
        groups[s].visible = (s === sc.id);
      }

      // Per-scene continuous animation & exploded dismantle
      var rev = easePower3Out(clamp(lt * 2.2, 0, 1));
      var explode = sc.explodedDismantle ? easePower3Out(clamp((lt - 0.1) * 1.5, 0, 1)) : 0;

      if (sc.id === 1) {
        s1Core.rotation.y = t * 1.6; s1Core.rotation.x = t * 0.9;
        s1Ring1.rotation.x = t * 1.3; s1Ring1.rotation.y = t * 0.7;
        s1Ring2.rotation.y = -t * 1.1; s1Ring2.rotation.z = t * 0.5;
        s1Card.material.uniforms.uReveal.value = rev;
        s1Card.material.uniforms.uGlow.value = st.beatPulse;
      } else if (sc.id === 2) {
        for (var i2 = 0; i2 < s2Layers.length; i2++) {
          var off2 = (i2 - 1.5) * (0.9 + explode * 0.72) - 0.35;
          s2Layers[i2].position.set(Math.sin(t * 2 + i2) * 0.12, off2, (i2 - 1.5) * explode * 0.65);
          s2Layers[i2].material.uniforms.uReveal.value = rev;
        }
        s2GearA.rotation.z = t * 1.2;
        s2GearB.rotation.z = -t * 1.6 + 0.2;
      } else if (sc.id === 3) {
        s3Hub.rotation.y = t * 1.5;
        s3Ring.rotation.z = -t * 0.8;
        for (var i3 = 0; i3 < 6; i3++) {
          var ang3 = (i3 / 6) * Math.PI * 2 + t * 0.35;
          var rad3 = 1.6 + explode * 1.55;
          s3Cards[i3].position.set(Math.cos(ang3) * rad3, Math.sin(ang3) * rad3 * 1.15, explode * 0.35 * (i3 % 2 === 0 ? 1 : -1));
          s3Cards[i3].material.uniforms.uReveal.value = rev;
        }
      } else if (sc.id === 4) {
        for (var i4 = 0; i4 < 6; i4++) {
          var col4 = (i4 % 2 === 0 ? -1.55 : 1.55) * (1 + explode * 0.28);
          var row4 = (0.75 - Math.floor(i4 / 2)) * (1.28 + explode * 0.32) - 0.25;
          s4Tiles[i4].position.set(col4, row4, -0.4 + explode * 0.3 * ((i4 % 3) - 1));
          s4Tiles[i4].material.uniforms.uReveal.value = rev;
        }
        s4Cli.position.set(0.05, -0.35, 1.15);
        s4Cli.material.uniforms.uReveal.value = rev;
      } else if (sc.id === 5) {
        s5Blade1.rotation.z = t * 2.4;
        s5Blade2.rotation.z = -t * 3.2;
        s5CardIn.position.x = lerp(-2.2, -0.6, lt);
        s5CardOut.position.x = lerp(0.6, 2.1, lt);
        s5CardIn.material.uniforms.uReveal.value = rev;
        s5CardOut.material.uniforms.uReveal.value = rev;
      } else if (sc.id === 6) {
        for (var i6 = 0; i6 < s6Cards.length; i6++) {
          s6Cards[i6].position.set(Math.sin(t * 1.5 + i6) * 0.1, (1.5 - i6) * (1.1 + explode * 0.55), (i6 - 1.5) * explode * 0.7);
          s6Cards[i6].material.uniforms.uReveal.value = rev;
        }
      } else if (sc.id === 7) {
        s7Gear1.rotation.z = t * 1.4;
        s7Gear2.rotation.z = -t * 1.96;
        s7Wheel.rotation.x = 0.4 + Math.sin(t * 1.5) * 0.25;
        s7Wheel.rotation.y = t * 0.9;
        s7Card.position.y = -2.1 - explode * 0.45;
        s7Card.material.uniforms.uReveal.value = rev;
      } else if (sc.id === 8) {
        for (var i8 = 0; i8 < s8Chunks.length; i8++) {
          var spread8 = explode * 0.42;
          s8Chunks[i8].position.set((i8 % 2 === 0 ? -0.25 : 0.25) * explode, (2 - i8) * (0.95 + spread8), (i8 - 2) * explode * 0.45);
          s8Chunks[i8].material.uniforms.uReveal.value = rev;
        }
      } else if (sc.id === 9) {
        s9Target.material.uniforms.uReveal.value = rev;
        s9Laser.position.y = Math.sin(t * 3.5) * 1.15;
        s9Gear.rotation.z = t * 1.8;
      } else if (sc.id === 10) {
        s10Core.rotation.y = t * 1.2; s10Core.rotation.x = t * 0.7;
        s10Ring1.rotation.x = t * 1.1; s10Ring1.rotation.y = t * 0.6;
        s10Ring2.rotation.y = -t * 0.9;
        s10Card.material.uniforms.uReveal.value = rev;
      }

      // Camera Continuous Orbit + Dolly (az0->az1, el0->el1, dist->distEnd, target)
      var az = lerp(prev.az1, lerp(sc.az0, sc.az1, lt), b) * Math.PI / 180;
      var el = lerp(prev.el1, lerp(sc.el0, sc.el1, lt), b) * Math.PI / 180;
      var dist = lerp(prev.distEnd || prev.dist, lerp(sc.dist, sc.distEnd || sc.dist, lt), b);
      var tx = lerp(prev.target[0], sc.target[0], b);
      var ty = lerp(prev.target[1], sc.target[1], b);
      var tz = lerp(prev.target[2], sc.target[2], b);

      var halfH = dist * 0.56;
      var halfW = halfH * (W / H);
      mainCam.left = -halfW; mainCam.right = halfW;
      mainCam.top = halfH; mainCam.bottom = -halfH;
      mainCam.updateProjectionMatrix();

      mainCam.position.set(
        tx + dist * Math.cos(el) * Math.sin(az),
        ty + dist * Math.sin(el),
        tz + dist * Math.cos(el) * Math.cos(az)
      );
      mainCam.lookAt(tx, ty, tz);

      // Render into rtScene
      renderer.setRenderTarget(rtScene);
      renderer.setScissorTest(false);
      renderer.setViewport(0, 0, W, H);
      renderer.clear();
      renderer.render(bgScene, bgCam);

      if (sc.split) {
        // Upper main viewport
        renderer.setScissorTest(true);
        renderer.setViewport(0, 760, W, 1160);
        renderer.setScissor(0, 760, W, 1160);
        mainCam.left = -halfW * 0.9; mainCam.right = halfW * 0.9;
        mainCam.top = halfH * 0.55; mainCam.bottom = -halfH * 0.55;
        mainCam.updateProjectionMatrix();
        renderer.render(scene, mainCam);

        // Lower macro cutaway viewport
        var mAz = ((sc.microAz || 0) + (lt - 0.5) * 28) * Math.PI / 180;
        var mEl = ((sc.microEl || 14) + Math.sin(lt * Math.PI) * 6) * Math.PI / 180;
        var mDist = (sc.microDist || 5.0) * (1.0 - lt * 0.14);
        var mt = sc.microTarget || [0, 0, 0];
        microCam.fov = sc.microFov || 32;
        microCam.aspect = W / 640;
        microCam.updateProjectionMatrix();
        microCam.position.set(
          mt[0] + mDist * Math.cos(mEl) * Math.sin(mAz),
          mt[1] + mDist * Math.sin(mEl),
          mt[2] + mDist * Math.cos(mEl) * Math.cos(mAz)
        );
        microCam.lookAt(mt[0], mt[1], mt[2]);
        renderer.setViewport(0, 120, W, 636);
        renderer.setScissor(0, 120, W, 636);
        renderer.render(scene, microCam);
        renderer.setScissorTest(false);
      } else {
        renderer.render(scene, mainCam);
      }

      // Bloom pass
      renderer.setRenderTarget(rtBloom);
      renderer.setViewport(0, 0, W / 2, H / 2);
      renderer.clear();
      renderer.render(bloomScene, bgCam);

      // Composite to screen
      compMat.uniforms.uMotionBlur.value = st.motionBlur;
      renderer.setRenderTarget(null);
      renderer.setViewport(0, 0, W, H);
      renderer.clear();
      renderer.render(compScene, bgCam);
    }

    return {
      renderAt: renderAt,
      dispose: function () {
        rtScene.dispose();
        rtBloom.dispose();
        renderer.dispose();
      }
    };
  }

  // ============================================================================
  // REACT 18 UMD STAGE + CAD CALLOUTS HUD
  // ============================================================================
  window.StageApp = function StageApp(props) {
    var timeSec = props.timeSec || 0;
    var mountRef = React.useRef(null);
    var engineRef = React.useRef(null);

    React.useEffect(function () {
      if (!mountRef.current) return;
      engineRef.current = createEngine(mountRef.current);
      engineRef.current.renderAt(timeSec);
      return function () {
        if (engineRef.current) {
          engineRef.current.dispose();
          engineRef.current = null;
        }
      };
    }, []);

    if (engineRef.current) {
      engineRef.current.renderAt(timeSec);
    }

    var st = getSceneState(timeSec);
    var sc = st.scene;
    var enter = easePower3Out(clamp(st.localT * 3.0, 0, 1));
    var slideY = (1 - enter) * 26;
    var meterPct = Math.round((sc.meterVal / Math.max(1, sc.meterMax)) * 100 * clamp(st.localT * 2.2, 0.15, 1));
    var isWarn = sc.id <= 2;
    var accentHex = isWarn ? '#ef4444' : (sc.id >= 9 ? '#14b8a6' : '#f59e0b');

    return e('div', {
      style: {
        width: '1080px', height: '1920px', position: 'relative', overflow: 'hidden',
        background: '#0e0c0a', fontFamily: '"Inter", -apple-system, sans-serif', color: '#fef3c7'
      }
    },
      // WebGL Canvas Mount
      e('div', { ref: mountRef, style: { position: 'absolute', inset: 0, width: '1080px', height: '1920px' } }),

      // Top CAD Header (>=72px safe margin)
      e('div', {
        style: {
          position: 'absolute', top: '72px', left: '72px', right: '72px',
          display: 'flex', justifyContent: 'space-between', alignItems: 'center',
          borderBottom: '1px solid rgba(245, 158, 11, 0.35)', paddingBottom: '14px',
          fontSize: '20px', fontFamily: 'monospace', letterSpacing: '0.12em', color: '#fde68a'
        }
      },
        e('span', null, 'SCENE ' + String(sc.id).padStart(2, '0') + ' / 10 • MODERN-WEB-GUIDANCE'),
        e('span', { style: { color: accentHex, fontWeight: 700 } }, sc.explodedDismantle ? 'DISMANTLE // ACTIVE' : 'CAD // TELEMETRY')
      ),

      // Headline & Subline (>=72px safe margin)
      e('div', {
        style: {
          position: 'absolute', top: '132px', left: '72px', right: '72px',
          transform: 'translate3d(0, ' + slideY.toFixed(1) + 'px, 0)',
          opacity: enter
        }
      },
        e('div', { style: { display: 'flex', flexWrap: 'wrap', gap: '16px', alignItems: 'baseline' } },
          sc.headline.map(function (word, idx) {
            var isAcc = idx === sc.accentIdx;
            return e('span', {
              key: idx,
              style: {
                fontSize: '74px', fontWeight: 900, lineHeight: 1.02, letterSpacing: '-0.03em',
                color: isAcc ? accentHex : '#fef3c7',
                textShadow: isAcc ? '0 0 28px rgba(245,158,11,0.35)' : '0 4px 18px rgba(0,0,0,0.6)'
              }
            }, word);
          })
        ),
        e('div', {
          style: {
            marginTop: '14px', fontSize: '21px', fontFamily: 'monospace', fontWeight: 600,
            letterSpacing: '0.08em', color: '#d6d3d1',
            borderLeft: '3px solid ' + accentHex, paddingLeft: '14px'
          }
        }, sc.sub)
      ),

      // Split-Screen Divider Bar when split: true
      sc.split ? e('div', {
        style: {
          position: 'absolute', top: '1156px', left: '72px', right: '72px',
          height: '36px', display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          borderTop: '2px solid ' + accentHex, borderBottom: '1px solid rgba(255,255,255,0.18)',
          background: 'rgba(14, 12, 10, 0.88)', padding: '0 16px',
          fontFamily: 'monospace', fontSize: '18px', fontWeight: 700, letterSpacing: '0.1em'
        }
      },
        e('span', { style: { color: accentHex } }, 'MACRO CUTAWAY VIEWPORT // ' + (sc.splitMode || 'DETAIL').toUpperCase()),
        e('span', { style: { color: '#fef3c7' } }, sc.slowMo ? 'KINEMATIC ZOOM' : 'LIVE TELEMETRY')
      ) : null,

      // Bottom CAD Telemetry Bar (>=72px safe margin)
      e('div', {
        style: {
          position: 'absolute', bottom: '74px', left: '72px', right: '72px',
          background: 'rgba(18, 14, 11, 0.86)', border: '1px solid rgba(245, 158, 11, 0.4)',
          borderRadius: '14px', padding: '16px 24px',
          display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: '24px'
        }
      },
        e('div', { style: { fontFamily: 'monospace', fontSize: '20px', fontWeight: 700, color: '#fde68a', minWidth: '170px' } },
          sc.meterLabel + ': ' + sc.meterVal + ' ' + sc.meterUnit
        ),
        e('div', { style: { flex: 1, height: '10px', background: 'rgba(255,255,255,0.1)', borderRadius: '999px', overflow: 'hidden' } },
          e('div', { style: { width: meterPct + '%', height: '100%', background: accentHex } })
        ),
        e('div', { style: { fontFamily: 'monospace', fontSize: '18px', color: '#a8a29e' } },
          '128 BPM // BEAT ' + String((st.beatIdx % 4) + 1)
        )
      )
    );
  };
})();
