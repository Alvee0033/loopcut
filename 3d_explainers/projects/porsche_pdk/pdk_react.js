// ============================================================================
// PORSCHE 911 GT3 RS (992) — 7-SPEED PDK DUAL-CLUTCH TRANSMISSION EXPLAINER
// 60.0s (12 Scenes x 5.0s) • 9:16 Portrait (1080x1920) • Browser / Three.js
// Museum-Grade Lofted 992 GT3 RS • Zoomed-Out Mechanical Cutaways • 1-6-2-4-3-5
// ============================================================================

(function () {
  'use strict';

  window.TOTAL_DURATION = 60.0;

  var clamp = function (v, a, b) {
    return Math.max(a, Math.min(b, v));
  };

  var lerp = function (a, b, t) {
    return a + (b - a) * clamp(t, 0, 1);
  };

  var smoothstep = function (a, b, x) {
    var t = clamp((x - a) / (b - a), 0, 1);
    return t * t * (3 - 2 * t);
  };

  // ==========================================================================
  // PROCEDURAL TEXTURES (ALL LinearFilter — NEVER NearestFilter)
  // ==========================================================================

  function makeNightAsphaltTexture() {
    var c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    var ctx = c.getContext('2d');

    ctx.fillStyle = '#080C12';
    ctx.fillRect(0, 0, 512, 512);

    var g = ctx.createLinearGradient(0, 0, 512, 0);
    g.addColorStop(0, 'rgba(2, 6, 14, 0.78)');
    g.addColorStop(0.28, 'rgba(18, 28, 46, 0.30)');
    g.addColorStop(0.5, 'rgba(30, 46, 72, 0.38)');
    g.addColorStop(0.72, 'rgba(18, 28, 46, 0.30)');
    g.addColorStop(1, 'rgba(2, 6, 14, 0.78)');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);

    for (var i = 0; i < 9500; i++) {
      var v = 8 + Math.floor(Math.random() * 16);
      ctx.fillStyle = 'rgb(' + v + ',' + (v + 3) + ',' + (v + 7) + ')';
      ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
    }

    // Track edge lines & Nurburgring red/white kerbs
    ctx.fillStyle = 'rgba(248, 250, 252, 0.62)';
    ctx.fillRect(38, 0, 8, 512);
    ctx.fillRect(466, 0, 8, 512);

    for (var y = 0; y < 512; y += 64) {
      ctx.fillStyle = (y / 64) % 2 === 0 ? 'rgba(220, 38, 38, 0.88)' : 'rgba(241, 245, 249, 0.88)';
      ctx.fillRect(4, y, 30, 64);
      ctx.fillRect(478, y, 30, 64);
    }

    ctx.fillStyle = 'rgba(226, 232, 240, 0.24)';
    for (var d = 16; d < 512; d += 96) {
      ctx.fillRect(253, d, 6, 44);
    }

    var tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1, 28);
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.anisotropy = 8;
    return tex;
  }

  function makeNightSkyTexture() {
    var c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    var ctx = c.getContext('2d');
    var g = ctx.createLinearGradient(0, 0, 0, 512);
    g.addColorStop(0.0, '#02040A');
    g.addColorStop(0.40, '#060D1E');
    g.addColorStop(0.68, '#101B36');
    g.addColorStop(0.84, '#241D35');
    g.addColorStop(0.92, '#3B232B');
    g.addColorStop(1.0, '#070B14');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);

    // Subtle starfield in upper sky
    for (var s = 0; s < 160; s++) {
      var sx = (Math.sin(s * 127.1) * 0.5 + 0.5) * 512;
      var sy = (Math.sin(s * 311.7) * 0.5 + 0.5) * 290;
      var sa = 0.25 + (s % 5) * 0.14;
      ctx.fillStyle = 'rgba(226, 232, 240, ' + sa.toFixed(2) + ')';
      ctx.fillRect(sx, sy, s % 7 === 0 ? 2 : 1, s % 7 === 0 ? 2 : 1);
    }

    // Distant Eifel Mountain & Pine Treeline Silhouette along horizon
    ctx.fillStyle = '#050811';
    ctx.beginPath();
    ctx.moveTo(0, 445);
    for (var mx = 0; mx <= 512; mx += 8) {
      var ridge = 408 + Math.sin(mx * 0.025) * 14 + Math.cos(mx * 0.065) * 8 + ((mx % 16 === 0) ? -4 : 3);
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

  function makeBlueprintTexture() {
    var c = document.createElement('canvas');
    c.width = 512;
    c.height = 512;
    var ctx = c.getContext('2d');
    var g = ctx.createRadialGradient(256, 256, 30, 256, 256, 360);
    g.addColorStop(0, '#101D33');
    g.addColorStop(1, '#03060C');
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 512, 512);

    ctx.strokeStyle = 'rgba(56, 189, 248, 0.11)';
    ctx.lineWidth = 1;
    for (var i = 0; i <= 512; i += 32) {
      ctx.beginPath();
      ctx.moveTo(i, 0);
      ctx.lineTo(i, 512);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(0, i);
      ctx.lineTo(512, i);
      ctx.stroke();
    }
    var tex = new THREE.CanvasTexture(c);
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    return tex;
  }

  function makeSoftGlowTexture(palette) {
    var c = document.createElement('canvas');
    c.width = 128;
    c.height = 128;
    var ctx = c.getContext('2d');
    var g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
    if (palette === 'cyan') {
      g.addColorStop(0, 'rgba(186, 230, 253, 0.95)');
      g.addColorStop(0.32, 'rgba(56, 189, 248, 0.72)');
      g.addColorStop(0.7, 'rgba(2, 132, 199, 0.22)');
      g.addColorStop(1, 'rgba(2, 132, 199, 0.0)');
    } else if (palette === 'amber') {
      g.addColorStop(0, 'rgba(254, 240, 138, 0.95)');
      g.addColorStop(0.32, 'rgba(245, 158, 11, 0.74)');
      g.addColorStop(0.7, 'rgba(217, 119, 6, 0.22)');
      g.addColorStop(1, 'rgba(217, 119, 6, 0.0)');
    } else if (palette === 'red') {
      g.addColorStop(0, 'rgba(254, 202, 202, 0.92)');
      g.addColorStop(0.35, 'rgba(239, 68, 68, 0.72)');
      g.addColorStop(0.75, 'rgba(185, 28, 28, 0.22)');
      g.addColorStop(1, 'rgba(185, 28, 28, 0.0)');
    } else if (palette === 'blueflame') {
      g.addColorStop(0, 'rgba(240, 249, 255, 0.95)');
      g.addColorStop(0.3, 'rgba(56, 189, 248, 0.68)');
      g.addColorStop(0.68, 'rgba(245, 158, 11, 0.30)');
      g.addColorStop(1, 'rgba(234, 88, 12, 0.0)');
    } else if (palette === 'white') {
      g.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
      g.addColorStop(0.35, 'rgba(224, 242, 254, 0.55)');
      g.addColorStop(0.75, 'rgba(148, 163, 184, 0.14)');
      g.addColorStop(1, 'rgba(148, 163, 184, 0.0)');
    } else {
      g.addColorStop(0, 'rgba(254, 249, 195, 0.94)');
      g.addColorStop(0.34, 'rgba(249, 115, 22, 0.72)');
      g.addColorStop(0.72, 'rgba(220, 38, 38, 0.25)');
      g.addColorStop(1, 'rgba(194, 65, 12, 0.0)');
    }
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 128, 128);
    var tex = new THREE.CanvasTexture(c);
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    return tex;
  }

  function makeLightPoolTexture(inner, mid, outer) {
    var c = document.createElement('canvas');
    c.width = 256;
    c.height = 256;
    var ctx = c.getContext('2d');
    var g = ctx.createRadialGradient(128, 128, 6, 128, 128, 126);
    g.addColorStop(0, inner);
    g.addColorStop(0.38, mid);
    g.addColorStop(1, outer);
    ctx.fillStyle = g;
    ctx.fillRect(0, 0, 256, 256);
    var tex = new THREE.CanvasTexture(c);
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    return tex;
  }

  function makeCarbonWeaveTexture() {
    var c = document.createElement('canvas');
    c.width = 64;
    c.height = 64;
    var ctx = c.getContext('2d');
    ctx.fillStyle = '#11151C';
    ctx.fillRect(0, 0, 64, 64);
    for (var y = 0; y < 64; y += 8) {
      for (var x = 0; x < 64; x += 8) {
        ctx.fillStyle = ((x + y) / 8) % 2 === 0 ? '#1F2633' : '#0B0E14';
        ctx.fillRect(x, y, 7, 7);
      }
    }
    var tex = new THREE.CanvasTexture(c);
    tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(8, 8);
    tex.minFilter = THREE.LinearMipmapLinearFilter;
    tex.magFilter = THREE.LinearFilter;
    return tex;
  }

  function makeStudioEnvTexture(renderer) {
    var pmrem = new THREE.PMREMGenerator(renderer);
    var envScene = new THREE.Scene();
    envScene.background = new THREE.Color('#09111E');

    var addPanel = function (color, intensity, pos, scale) {
      var m = new THREE.Mesh(
        new THREE.PlaneGeometry(1, 1),
        new THREE.MeshBasicMaterial({
          color: new THREE.Color(color).multiplyScalar(intensity),
          side: THREE.DoubleSide,
        })
      );
      m.position.set(pos[0], pos[1], pos[2]);
      m.scale.set(scale[0], scale[1], 1);
      m.lookAt(0, 0, 0);
      envScene.add(m);
    };

    addPanel('#E0F2FE', 2.6, [0, 12, 6], [20, 7]);
    addPanel('#38BDF8', 1.9, [-12, 4, -4], [12, 8]);
    addPanel('#F59E0B', 1.7, [12, 5, 4], [12, 7]);
    addPanel('#1E293B', 1.2, [0, -10, 0], [22, 22]);

    var rt = pmrem.fromScene(envScene, 0.04);
    pmrem.dispose();
    return rt.texture;
  }

  // ==========================================================================
  // LOFTED 992 PORSCHE 911 GT3 RS BODY GEOMETRY BUILDER
  // ==========================================================================

  function buildLofted992BodyGeometry() {
    var NZ = 46;
    var NU = 36;
    var zMin = -2.24;
    var zMax = 2.22;

    // Smooth profile splines along Z
    var profileAtZ = function (z) {
      // Half-width: narrow nose -> wide front fender -> door waist -> wide rear haunch -> rear bumper
      var wBase = 0.88;
      var wNoseTaper = 1.0 - 0.14 * Math.pow(clamp((-1.85 - z) / 0.39, 0, 1), 1.6);
      var fFenderFlare = 0.11 * Math.exp(-Math.pow((z + 1.36) / 0.44, 2));
      var rHaunchFlare = 0.15 * Math.exp(-Math.pow((z - 1.34) / 0.56, 2));
      var rTailTaper = 1.0 - 0.10 * Math.pow(clamp((z - 1.85) / 0.37, 0, 1), 1.5);
      var hw = (wBase + fFenderFlare + rHaunchFlare) * wNoseTaper * rTailTaper;

      // Bottom clearance (with wheel arch lift)
      var yBot = 0.15;
      var archF = Math.exp(-Math.pow((z + 1.36) / 0.34, 2));
      var archR = Math.exp(-Math.pow((z - 1.36) / 0.37, 2));
      yBot += 0.04 * Math.max(archF, archR);

      // Shoulder / Fender Beltline Y
      var yBelt = 0.68;
      if (z < -1.0) {
        var tn = clamp((z + 2.24) / 1.24, 0, 1);
        yBelt = lerp(0.42, 0.72, smoothstep(0, 1, tn));
      } else if (z > 0.4) {
        var tr = clamp((z - 0.4) / 1.82, 0, 1);
        yBelt = lerp(0.72, 0.82, Math.sin(tr * Math.PI * 0.72));
      } else {
        yBelt = 0.71;
      }
      // Fender humps
      yBelt += 0.06 * Math.exp(-Math.pow((z + 1.36) / 0.38, 2));
      yBelt += 0.08 * Math.exp(-Math.pow((z - 1.32) / 0.48, 2));

      // Centerline Roof / Hood / Fastback Decklid Y (Iconic 911 Teardrop!)
      var yTop = 0.72;
      if (z < -0.96) {
        // Front hood slope
        var th = clamp((z + 2.24) / 1.28, 0, 1);
        yTop = lerp(0.38, 0.74, Math.pow(th, 0.78));
      } else if (z < -0.22) {
        // Raked windshield
        var tw = clamp((z + 0.96) / 0.74, 0, 1);
        yTop = lerp(0.74, 1.24, smoothstep(0, 1, tw));
      } else if (z < 1.58) {
        // 911 Teardrop roofline -> fastback
        var tf = clamp((z + 0.22) / 1.80, 0, 1);
        yTop = lerp(1.24, 0.84, Math.pow(tf, 1.38));
      } else {
        // Rear decklid & ducktail
        var td = clamp((z - 1.58) / 0.64, 0, 1);
        yTop = lerp(0.84, 0.76, td);
      }

      // Cabin width factor (narrower greenhouse above beltline)
      var cabHalfW = hw * 0.70;
      if (z < -0.96 || z > 1.60) {
        cabHalfW = hw * 0.86;
      }

      return { hw: hw, yBot: yBot, yBelt: yBelt, yTop: yTop, cabHalfW: cabHalfW };
    };

    var positions = [];
    var indices = [];

    for (var iz = 0; iz <= NZ; iz++) {
      var z = lerp(zMin, zMax, iz / NZ);
      var p = profileAtZ(z);

      for (var iu = 0; iu <= NU; iu++) {
        // u goes 0..1 around right side (+X) -> top -> left side (-X) -> bottom
        var ang = (iu / NU) * Math.PI * 2;
        var sx = Math.sin(ang); // +1 right, -1 left
        var cy = Math.cos(ang); // +1 top, -1 bottom

        var x = 0;
        var y = 0;

        if (cy >= 0) {
          // Upper half: beltline (cy=0) to roof/hood center (cy=1)
          var tUp = Math.pow(cy, 0.85);
          var wBlend = lerp(p.hw, p.cabHalfW, smoothstep(0.15, 0.65, cy));
          x = sx * wBlend * Math.sqrt(Math.max(0, 1 - Math.pow(cy, 2.4)));
          y = lerp(p.yBelt, p.yTop, tUp);
        } else {
          // Lower half: beltline (cy=0) to bottom (cy=-1)
          var tDn = -cy;
          var tuck = 1.0 - 0.14 * Math.pow(tDn, 1.8);
          x = sx * p.hw * tuck;
          y = lerp(p.yBelt, p.yBot, Math.pow(tDn, 0.92));
        }

        // Front & rear nose rounding
        if (iz === 0 || iz === NZ) {
          x *= 0.82;
          y = lerp(y, (p.yBot + p.yBelt) * 0.5, 0.25);
        }

        positions.push(x, y, z);
      }
    }

    var rowStride = NU + 1;
    for (var iz2 = 0; iz2 < NZ; iz2++) {
      for (var iu2 = 0; iu2 < NU; iu2++) {
        var a = iz2 * rowStride + iu2;
        var b = (iz2 + 1) * rowStride + iu2;
        var c = (iz2 + 1) * rowStride + (iu2 + 1);
        var d = iz2 * rowStride + (iu2 + 1);
        indices.push(a, b, d);
        indices.push(b, c, d);
      }
    }

    var geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }

  function createGearMesh(pitchRadius, thickness, teethCount, material, helicalAngle) {
    var group = new THREE.Group();
    var bodyRadius = Math.max(0.055, pitchRadius - 0.020);

    if (bodyRadius > 0.14) {
      // Machined outer rim + recessed web + raised hub + 6 lightening holes
      var rim = new THREE.Mesh(
        new THREE.CylinderGeometry(bodyRadius, bodyRadius, thickness, 32, 1, true),
        material
      );
      rim.rotation.x = Math.PI / 2;
      group.add(rim);

      var web = new THREE.Mesh(
        new THREE.CylinderGeometry(bodyRadius * 0.96, bodyRadius * 0.96, thickness * 0.52, 32),
        material
      );
      web.rotation.x = Math.PI / 2;
      web.castShadow = true;
      web.receiveShadow = true;
      group.add(web);

      var holeMat = new THREE.MeshBasicMaterial({ color: '#060B14' });
      var holeR = bodyRadius * 0.13;
      for (var h = 0; h < 6; h++) {
        var ha = (h / 6) * Math.PI * 2;
        var hole = new THREE.Mesh(new THREE.CylinderGeometry(holeR, holeR, thickness * 0.56, 12), holeMat);
        hole.rotation.x = Math.PI / 2;
        hole.position.set(Math.cos(ha) * bodyRadius * 0.64, Math.sin(ha) * bodyRadius * 0.64, 0);
        group.add(hole);
      }
    } else {
      var disc = new THREE.Mesh(
        new THREE.CylinderGeometry(bodyRadius, bodyRadius, thickness, 32),
        material
      );
      disc.rotation.x = Math.PI / 2;
      disc.castShadow = true;
      disc.receiveShadow = true;
      group.add(disc);
    }

    var hub = new THREE.Mesh(
      new THREE.CylinderGeometry(bodyRadius * 0.44, bodyRadius * 0.44, thickness * 1.22, 20),
      material
    );
    hub.rotation.x = Math.PI / 2;
    group.add(hub);

    var toothGeo = new THREE.BoxGeometry(0.020, 0.034, thickness * 0.92);
    for (var i = 0; i < teethCount; i++) {
      var ang = (i / teethCount) * Math.PI * 2;
      var tMesh = new THREE.Mesh(toothGeo, material);
      tMesh.position.set(Math.cos(ang) * pitchRadius, Math.sin(ang) * pitchRadius, 0);
      tMesh.rotation.z = ang + Math.PI / 2;
      tMesh.rotation.y = helicalAngle || 0.22;
      group.add(tMesh);
    }
    return group;
  }

  // ==========================================================================
  // MAIN REACT STAGE COMPONENT
  // ==========================================================================

  window.PDKStage = function PDKStage(props) {
    var sec = props && typeof props.sec === 'number'
      ? props.sec
      : (props && typeof props.timeSec === 'number' ? props.timeSec : 0);
    var mountRef = React.useRef(null);
    var stateRef = React.useRef({ sec: sec });
    stateRef.current.sec = sec;

    React.useEffect(function () {
      var container = mountRef.current;
      if (!container) return;

      var initW = container.clientWidth || 1080;
      var initH = container.clientHeight || 1920;

      var renderer = new THREE.WebGLRenderer({
        antialias: true,
        powerPreference: 'high-performance',
      });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(initW, initH, false);
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.18;
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      renderer.domElement.style.display = 'block';
      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      // Textures
      var nightSkyTex = makeNightSkyTexture();
      var bpTex = makeBlueprintTexture();
      var asphaltTex = makeNightAsphaltTexture();
      var carbonTex = makeCarbonWeaveTexture();
      var softCyanTex = makeSoftGlowTexture('cyan');
      var softAmberTex = makeSoftGlowTexture('amber');
      var softFireTex = makeSoftGlowTexture('fire');
      var softRedTex = makeSoftGlowTexture('red');
      var softBlueFlameTex = makeSoftGlowTexture('blueflame');
      var softWhiteTex = makeSoftGlowTexture('white');
      var sodiumPoolTex = makeLightPoolTexture('rgba(253,186,116,0.75)', 'rgba(245,158,11,0.38)', 'rgba(234,88,12,0.0)');
      var headPoolTex = makeLightPoolTexture('rgba(240,249,255,0.62)', 'rgba(186,230,253,0.28)', 'rgba(56,189,248,0.0)');
      var tailPoolTex = makeLightPoolTexture('rgba(239,68,68,0.58)', 'rgba(220,38,38,0.24)', 'rgba(185,28,28,0.0)');
      var envTex = makeStudioEnvTexture(renderer);

      var scene = new THREE.Scene();
      scene.background = nightSkyTex;
      scene.environment = envTex;
      scene.fog = new THREE.Fog('#070C18', 28, 120);

      var camera = new THREE.PerspectiveCamera(44, initW / initH, 0.1, 240);

      var resizeObserver = null;
      if (typeof ResizeObserver !== 'undefined') {
        resizeObserver = new ResizeObserver(function (entries) {
          if (!entries || !entries.length) return;
          var rect = entries[0].contentRect;
          var w = Math.max(1, Math.floor(rect.width));
          var h = Math.max(1, Math.floor(rect.height));
          renderer.setSize(w, h, false);
          camera.aspect = w / h;
          camera.updateProjectionMatrix();
        });
        resizeObserver.observe(container);
      }

      // ======================================================================
      // LIGHTING RIG
      // ======================================================================
      var hemiLight = new THREE.HemisphereLight('#64748B', '#03060D', 0.68);
      scene.add(hemiLight);

      var moonKey = new THREE.DirectionalLight('#E0F2FE', 1.65);
      moonKey.position.set(10, 16, 12);
      moonKey.castShadow = true;
      moonKey.shadow.mapSize.set(1024, 1024);
      moonKey.shadow.bias = -0.0004;
      scene.add(moonKey);

      var rimCyan = new THREE.DirectionalLight('#38BDF8', 1.45);
      rimCyan.position.set(-10, 8, -10);
      scene.add(rimCyan);

      var sodiumWarm = new THREE.PointLight('#F59E0B', 8.5, 24, 1.5);
      sodiumWarm.position.set(-3.5, 5.2, 3.0);
      scene.add(sodiumWarm);

      var mechSpot = new THREE.PointLight('#F0F9FF', 0.0, 22, 1.3);
      mechSpot.position.set(3.5, 4.0, 3.5);
      scene.add(mechSpot);

      var mechAccent = new THREE.PointLight('#38BDF8', 0.0, 18, 1.4);
      mechAccent.position.set(-3.5, 1.8, 1.5);
      scene.add(mechAccent);

      var gearRimLight = new THREE.PointLight('#F8FAFC', 0.0, 16, 1.4);
      gearRimLight.position.set(-2.6, 2.8, 0.8);
      scene.add(gearRimLight);

      // ======================================================================
      // 1. NIGHT NURBURGRING TRACK ENVIRONMENT (Sky Dome, Kerbs, Gantry, Towers)
      // ======================================================================
      var trackGroup = new THREE.Group();
      scene.add(trackGroup);

      // Night Sky Dome with Eifel Mountains & Starfield
      var skyDome = new THREE.Mesh(
        new THREE.SphereGeometry(110, 32, 20),
        new THREE.MeshBasicMaterial({ map: nightSkyTex, side: THREE.BackSide, fog: false })
      );
      trackGroup.add(skyDome);

      var roadMat = new THREE.MeshStandardMaterial({
        map: asphaltTex,
        color: '#94A3B8',
        roughness: 0.22,
        metalness: 0.38,
      });
      var roadMesh = new THREE.Mesh(new THREE.PlaneGeometry(14, 240), roadMat);
      roadMesh.rotation.x = -Math.PI / 2;
      roadMesh.receiveShadow = true;
      trackGroup.add(roadMesh);

      var railMat = new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.8, roughness: 0.32 });
      var postMat = new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.7, roughness: 0.42 });
      [-6.8, 6.8].forEach(function (rx) {
        var rail = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.36, 240), railMat);
        rail.position.set(rx, 0.56, 0);
        trackGroup.add(rail);
        for (var pz = -100; pz <= 100; pz += 6) {
          var post = new THREE.Mesh(new THREE.BoxGeometry(0.1, 1.35, 0.1), postMat);
          post.position.set(rx + (rx < 0 ? -0.1 : 0.1), 0.68, pz);
          trackGroup.add(post);
        }
      });

      // Scrolling Trackside Scenery: FIA Red-White Kerbs, Floodlight Towers & Timing Gantries
      var poleMat = new THREE.MeshStandardMaterial({ color: '#1E293B', metalness: 0.82, roughness: 0.32 });
      var bulbMat = new THREE.MeshBasicMaterial({ color: '#FDE68A' });
      var kerbRedMat = new THREE.MeshStandardMaterial({ color: '#DC2626', roughness: 0.65 });
      var kerbWhtMat = new THREE.MeshStandardMaterial({ color: '#E2E8F0', roughness: 0.65 });
      var gantryLedCyan = new THREE.MeshBasicMaterial({ color: '#38BDF8' });
      var gantryLedAmber = new THREE.MeshBasicMaterial({ color: '#F59E0B' });
      var gantryGroup = new THREE.Group();
      trackGroup.add(gantryGroup);

      // Left & Right 3D FIA Rumble Kerbs
      for (var kz = -90; kz <= 90; kz += 2.5) {
        var kMat = (Math.round(kz / 2.5) % 2 === 0) ? kerbRedMat : kerbWhtMat;
        [-6.25, 6.25].forEach(function (kx) {
          var kerb = new THREE.Mesh(new THREE.BoxGeometry(0.62, 0.04, 2.48), kMat);
          kerb.position.set(kx, 0.02, kz);
          gantryGroup.add(kerb);
        });
      }

      // Nurburgring Overhead Pit/Track Timing Gantries with Glowing LED Strip
      [-20, 40].forEach(function (gz) {
        [-7.0, 7.0].forEach(function (gx) {
          var leg = new THREE.Mesh(new THREE.BoxGeometry(0.24, 5.8, 0.24), poleMat);
          leg.position.set(gx, 2.9, gz);
          gantryGroup.add(leg);
        });
        var truss = new THREE.Mesh(new THREE.BoxGeometry(14.4, 0.65, 0.45), poleMat);
        truss.position.set(0, 5.6, gz);
        gantryGroup.add(truss);
        var ledStrip = new THREE.Mesh(new THREE.BoxGeometry(11.6, 0.14, 0.50), gantryLedCyan);
        ledStrip.position.set(0, 5.42, gz);
        gantryGroup.add(ledStrip);
        var ledAccent = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.14, 0.52), gantryLedAmber);
        ledAccent.position.set(0, 5.75, gz);
        gantryGroup.add(ledAccent);
      });

      for (var lz = -80; lz <= 80; lz += 20) {
        var pole = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.13, 6.8, 10), poleMat);
        pole.position.set(-7.2, 3.4, lz);
        gantryGroup.add(pole);

        var arm = new THREE.Mesh(new THREE.BoxGeometry(3.4, 0.09, 0.12), poleMat);
        arm.position.set(-5.6, 6.7, lz);
        gantryGroup.add(arm);

        var housing = new THREE.Mesh(new THREE.BoxGeometry(0.85, 0.18, 0.40), poleMat);
        housing.position.set(-4.0, 6.6, lz);
        gantryGroup.add(housing);

        var bulb = new THREE.Mesh(new THREE.PlaneGeometry(0.70, 0.28), bulbMat);
        bulb.rotation.x = Math.PI / 2;
        bulb.position.set(-4.0, 6.50, lz);
        gantryGroup.add(bulb);

        var glowSpr = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: softAmberTex,
            transparent: true,
            opacity: 0.72,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          })
        );
        glowSpr.position.set(-4.0, 6.4, lz);
        glowSpr.scale.set(3.8, 3.8, 1);
        gantryGroup.add(glowSpr);

        var pool = new THREE.Mesh(
          new THREE.PlaneGeometry(9.0, 9.0),
          new THREE.MeshBasicMaterial({
            map: sodiumPoolTex,
            transparent: true,
            opacity: 0.56,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          })
        );
        pool.rotation.x = -Math.PI / 2;
        pool.position.set(-3.2, 0.015, lz);
        gantryGroup.add(pool);
      }

      // ======================================================================
      // 2. MUSEUM-GRADE LOFTED PORSCHE 911 GT3 RS (992) — SHARK BLUE
      // ======================================================================
      var carGroup = new THREE.Group();
      scene.add(carGroup);

      var sharkBlueMat = new THREE.MeshPhysicalMaterial({
        color: '#0078D7',
        metalness: 0.45,
        roughness: 0.18,
        clearcoat: 1.0,
        clearcoatRoughness: 0.06,
        transparent: true,
        opacity: 1.0,
      });

      var carbonMat = new THREE.MeshStandardMaterial({
        map: carbonTex,
        color: '#1C222D',
        metalness: 0.38,
        roughness: 0.26,
        transparent: true,
        opacity: 1.0,
      });

      var glassMat = new THREE.MeshPhysicalMaterial({
        color: '#0B162B',
        emissive: '#09162C',
        emissiveIntensity: 0.35,
        metalness: 0.78,
        roughness: 0.04,
        clearcoat: 1.0,
        clearcoatRoughness: 0.02,
        transparent: true,
        opacity: 0.80,
        side: THREE.DoubleSide,
      });

      var matteTrimMat = new THREE.MeshStandardMaterial({
        color: '#090D14',
        metalness: 0.25,
        roughness: 0.62,
        transparent: true,
        opacity: 1.0,
      });

      // Main Sculpted Curved 992 GT3 RS Lower Body (Lofted Widebody — Zero Flat Slabs!)
      var buildLowerBodyGeo = function () {
        var NZ = 46;
        var NU = 36;
        var positions = [];
        var indices = [];
        for (var iz = 0; iz <= NZ; iz++) {
          var z = lerp(-2.24, 2.22, iz / NZ);
          var wBase = 0.90;
          var wNose = 1.0 - 0.12 * Math.pow(clamp((-1.92 - z) / 0.32, 0, 1), 1.6);
          var fFlare = 0.12 * Math.exp(-Math.pow((z + 1.36) / 0.46, 2));
          var rFlare = 0.16 * Math.exp(-Math.pow((z - 1.36) / 0.58, 2));
          var rTail = 1.0 - 0.08 * Math.pow(clamp((z - 1.92) / 0.30, 0, 1), 1.5);
          var hw = (wBase + fFlare + rFlare) * wNose * rTail;

          var yBot = 0.17;

          var yBelt = 0.72;
          if (z < -1.65) {
            yBelt = lerp(0.46, 0.74, smoothstep(0, 1, clamp((z + 2.24) / 0.59, 0, 1)));
          } else if (z < -0.92) {
            yBelt = lerp(0.74, 0.73, clamp((z + 1.65) / 0.73, 0, 1));
          } else if (z > 0.35) {
            yBelt = lerp(0.72, 0.80, Math.sin(clamp((z - 0.35) / 1.87, 0, 1) * Math.PI * 0.72));
          }
          yBelt += 0.06 * Math.exp(-Math.pow((z + 1.36) / 0.40, 2));
          yBelt += 0.08 * Math.exp(-Math.pow((z - 1.36) / 0.50, 2));

          // Centerline stays at hood/decklid height (leaves cabin open for tapered glass!)
          var yCenter = yBelt + 0.04;
          if (z < -0.92) {
            yCenter = lerp(0.42, 0.74, Math.pow(clamp((z + 2.24) / 1.32, 0, 1), 0.76));
          } else if (z < 1.25) {
            yCenter = 0.58; // Recessed cockpit tub so glass & roll-cage are visible
          } else {
            yCenter = lerp(0.84, 0.76, clamp((z - 1.25) / 0.97, 0, 1));
          }

          for (var iu = 0; iu <= NU; iu++) {
            var ang = (iu / NU) * Math.PI * 2;
            var sx = Math.sin(ang);
            var cy = Math.cos(ang);
            var x = 0;
            var y = 0;
            if (cy >= 0) {
              var deckW = (z >= -0.92 && z <= 1.25) ? hw * 0.72 : hw * 0.88;
              var wBlend = lerp(hw, deckW, smoothstep(0.05, 0.55, cy));
              x = sx * wBlend * Math.sqrt(Math.max(0, 1 - Math.pow(cy, 2.2)));
              y = lerp(yBelt, yCenter, Math.pow(cy, 0.8));
            } else {
              var tDn = -cy;
              x = sx * hw * (1.0 - 0.15 * Math.pow(tDn, 1.8));
              y = lerp(yBelt, yBot, Math.pow(tDn, 0.92));
            }
            if (iz === 0 || iz === NZ) {
              x *= 0.82;
              y = lerp(y, (yBot + yBelt) * 0.5, 0.25);
            }
            positions.push(x, y, z);
          }
        }
        var stride = NU + 1;
        for (var iz2 = 0; iz2 < NZ; iz2++) {
          for (var iu2 = 0; iu2 < NU; iu2++) {
            var a = iz2 * stride + iu2;
            var b = (iz2 + 1) * stride + iu2;
            var c = (iz2 + 1) * stride + (iu2 + 1);
            var d = iz2 * stride + (iu2 + 1);
            indices.push(a, b, d, b, c, d);
          }
        }
        var g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
        g.setIndex(indices);
        g.computeVertexNormals();
        return g;
      };

      var loftedBodyGeo = buildLowerBodyGeo();
      var loftedBodyMesh = new THREE.Mesh(loftedBodyGeo, sharkBlueMat);
      loftedBodyMesh.castShadow = true;
      loftedBodyMesh.receiveShadow = true;
      carGroup.add(loftedBodyMesh);

      // Solid Front & Rear Bumper Valances (Closes wheel-well underside cleanly)
      var frontValance = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.28, 0.22), matteTrimMat);
      frontValance.position.set(0, 0.30, -2.08);
      carGroup.add(frontValance);
      var rearValance = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.42, 0.22), matteTrimMat);
      rearValance.position.set(0, 0.44, 2.08);
      carGroup.add(rearValance);

      // Interior Cockpit (Red Clubsport Roll-Cage + Carbon Bucket Seats)
      var interiorGroup = new THREE.Group();
      carGroup.add(interiorGroup);
      var seatMat = new THREE.MeshStandardMaterial({ color: '#111827', roughness: 0.7 });
      var cageMat = new THREE.MeshStandardMaterial({ color: '#DC2626', metalness: 0.65, roughness: 0.25 });

      [-0.28, 0.28].forEach(function (sx) {
        var seatBase = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.10, 0.44), seatMat);
        seatBase.position.set(sx, 0.56, 0.08);
        interiorGroup.add(seatBase);
        var seatBack = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.46, 0.09), seatMat);
        seatBack.position.set(sx, 0.80, 0.28);
        seatBack.rotation.x = -0.22;
        interiorGroup.add(seatBack);
      });
      var cageMain = new THREE.Mesh(new THREE.TorusGeometry(0.36, 0.020, 8, 22, Math.PI), cageMat);
      cageMain.position.set(0, 0.66, 0.42);
      interiorGroup.add(cageMain);
      [-0.26, 0.26].forEach(function (cx) {
        var strut = new THREE.Mesh(new THREE.CylinderGeometry(0.016, 0.016, 0.46, 8), cageMat);
        strut.position.set(cx, 0.78, 0.66);
        strut.rotation.x = 0.92;
        interiorGroup.add(strut);
      });

      // Curved 911 Teardrop Canopy Glass + Curved Roof Cap + Curved A/C Pillars
      var buildCurvedCanopy = function (zStart, zEnd, isRoof) {
        var NZc = 16;
        var NUc = 16;
        var pos = [];
        var idx = [];
        for (var iz = 0; iz <= NZc; iz++) {
          var z = lerp(zStart, zEnd, iz / NZc);
          var yTop = 1.24;
          if (z < -0.22) {
            yTop = lerp(0.73, 1.24, smoothstep(0, 1, clamp((z + 0.92) / 0.70, 0, 1)));
          } else {
            yTop = lerp(1.24, 0.83, Math.pow(clamp((z + 0.22) / 1.50, 0, 1), 1.35));
          }
          var yBase = lerp(0.72, 0.78, clamp((z + 0.92) / 2.20, 0, 1));
          var hw = 0.66 - 0.12 * Math.pow(clamp((z - 0.15) / 1.15, 0, 1), 1.4);
          var roofHw = hw * 0.78;

          for (var iu = 0; iu <= NUc; iu++) {
            var u = iu / NUc; // 0 (left belt) -> 0.5 (top center) -> 1 (right belt)
            var ang = (u - 0.5) * Math.PI;
            var sx = Math.sin(ang);
            var cy = Math.cos(ang);
            var x = sx * lerp(hw, roofHw, Math.pow(cy, 1.4));
            var y = isRoof ? yTop + 0.012 : lerp(yBase, yTop, Math.pow(cy, 0.72));
            if (isRoof) {
              x = (u - 0.5) * 2.0 * roofHw;
              y = yTop + 0.012 * Math.cos((u - 0.5) * Math.PI);
            }
            pos.push(x, y, z);
          }
        }
        var st = NUc + 1;
        for (var iz2 = 0; iz2 < NZc; iz2++) {
          for (var iu2 = 0; iu2 < NUc; iu2++) {
            var a = iz2 * st + iu2;
            var b = (iz2 + 1) * st + iu2;
            var c = (iz2 + 1) * st + (iu2 + 1);
            var d = iz2 * st + (iu2 + 1);
            idx.push(a, b, d, b, c, d);
          }
        }
        var g = new THREE.BufferGeometry();
        g.setAttribute('position', new THREE.Float32BufferAttribute(pos, 3));
        g.setIndex(idx);
        g.computeVertexNormals();
        return g;
      };

      var canopyGlassMesh = new THREE.Mesh(buildCurvedCanopy(-0.92, 1.28, false), glassMat);
      carGroup.add(canopyGlassMesh);

      var roofCapMesh = new THREE.Mesh(buildCurvedCanopy(-0.28, 0.42, true), carbonMat);
      carGroup.add(roofCapMesh);

      // Curved Shark Blue A-Pillar & C-Pillar Arch Tubes
      [-1, 1].forEach(function (side) {
        var archCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(side * 0.65, 0.74, -0.90),
          new THREE.Vector3(side * 0.59, 1.02, -0.54),
          new THREE.Vector3(side * 0.52, 1.23, -0.18),
          new THREE.Vector3(side * 0.51, 1.18, 0.35),
          new THREE.Vector3(side * 0.54, 0.96, 0.92),
          new THREE.Vector3(side * 0.56, 0.82, 1.26),
        ]);
        var archPillar = new THREE.Mesh(new THREE.TubeGeometry(archCurve, 20, 0.028, 8, false), sharkBlueMat);
        carGroup.add(archPillar);

        var bPillar = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.36, 0.06), matteTrimMat);
        bPillar.position.set(side * 0.60, 0.96, 0.16);
        bPillar.rotation.z = side * 0.34;
        carGroup.add(bPillar);
      });

      // Dual S-Duct Hood Aero Vents (Flush with sloped hood)
      [-0.22, 0.22].forEach(function (vx) {
        var sDuct = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.02, 0.34), carbonMat);
        sDuct.position.set(vx, 0.64, -1.36);
        sDuct.rotation.x = 0.24;
        carGroup.add(sDuct);
      });

      // Flush Front Fender Louver Gills (Tucked cleanly into fender arch)
      for (var fl = 0; fl < 4; fl++) {
        [-0.78, 0.78].forEach(function (fx) {
          var gill = new THREE.Mesh(new THREE.BoxGeometry(0.18, 0.014, 0.042), carbonMat);
          gill.position.set(fx, 0.72 - fl * 0.015, -1.52 + fl * 0.09);
          gill.rotation.x = 0.18;
          carGroup.add(gill);
        });
      }

      // Deep Recessed Matte-Black Lower Front Bumper Grille Intake + Splitter + Twin Dive-Plane Canards
      var frontGrille = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.18, 0.12), matteTrimMat);
      frontGrille.position.set(0, 0.27, -2.18);
      carGroup.add(frontGrille);
      for (var gs = -1; gs <= 1; gs++) {
        var grilleSlat = new THREE.Mesh(new THREE.BoxGeometry(1.34, 0.016, 0.14), carbonMat);
        grilleSlat.position.set(0, 0.27 + gs * 0.055, -2.19);
        carGroup.add(grilleSlat);
      }

      var frontSplitter = new THREE.Mesh(new THREE.BoxGeometry(1.92, 0.036, 0.38), carbonMat);
      frontSplitter.position.set(0, 0.15, -2.14);
      carGroup.add(frontSplitter);

      [-0.94, 0.94].forEach(function (cx) {
        // Twin Side Dive-Plane Canards
        var canard1 = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.09, 0.22), carbonMat);
        canard1.position.set(cx, 0.23, -2.04);
        canard1.rotation.z = cx < 0 ? 0.22 : -0.22;
        carGroup.add(canard1);
        var canard2 = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.025, 0.20), carbonMat);
        canard2.position.set(cx * 0.98, 0.35, -2.00);
        canard2.rotation.x = 0.18;
        carGroup.add(canard2);

        var skirt = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.045, 2.02), carbonMat);
        skirt.position.set(cx * 0.94, 0.16, 0.0);
        carGroup.add(skirt);

        // Deep dark carbon side air intakes behind doors + 3D Aero Side Mirrors + Door Shutlines & Flush Handles
        var sideIntake = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.28, 0.46), carbonMat);
        sideIntake.position.set(cx * 0.96, 0.54, 0.86);
        carGroup.add(sideIntake);

        var signSide = cx < 0 ? -1 : 1;
        // 3D Dual-Stalk Aero Side Mirror
        var mirrorStalk = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.03, 0.05), sharkBlueMat);
        mirrorStalk.position.set(signSide * 0.78, 0.79, -0.58);
        carGroup.add(mirrorStalk);
        var mirrorCap = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.09, 0.11), carbonMat);
        mirrorCap.position.set(signSide * 0.86, 0.81, -0.56);
        carGroup.add(mirrorCap);

        // Door Shutlines & Flush Door Handle
        var doorShutFront = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.44, 0.015), matteTrimMat);
        doorShutFront.position.set(signSide * 0.89, 0.48, -0.78);
        carGroup.add(doorShutFront);
        var doorShutRear = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.44, 0.015), matteTrimMat);
        doorShutRear.position.set(signSide * 0.89, 0.48, 0.56);
        carGroup.add(doorShutRear);
        var doorHandle = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.032, 0.14), matteTrimMat);
        doorHandle.position.set(signSide * 0.90, 0.65, 0.36);
        carGroup.add(doorHandle);
      });

      // Rear Diffuser + 5 Aero Strakes
      var rearDiffuser = new THREE.Mesh(new THREE.BoxGeometry(1.68, 0.18, 0.38), carbonMat);
      rearDiffuser.position.set(0, 0.22, 2.10);
      carGroup.add(rearDiffuser);
      for (var df = -2; df <= 2; df++) {
        var strake = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.20, 0.36), carbonMat);
        strake.position.set(df * 0.30, 0.20, 2.13);
        carGroup.add(strake);
      }

      // Rear Decklid Vent Louvers (5 carbon cooling slats behind rear glass)
      for (var dl = 0; dl < 5; dl++) {
        var deckLouver = new THREE.Mesh(new THREE.BoxGeometry(0.92, 0.018, 0.055), carbonMat);
        deckLouver.position.set(0, 0.83 - dl * 0.012, 1.38 + dl * 0.09);
        deckLouver.rotation.x = 0.25;
        carGroup.add(deckLouver);
      }

      // Tall Curved Swan-Neck Carbon Rear Wing + Arching Top-Mount Pylons + DRS Flap
      var swanShape = new THREE.Shape();
      swanShape.moveTo(0, 0);
      swanShape.lineTo(0.16, 0);
      swanShape.quadraticCurveTo(0.24, 0.42, 0.28, 0.68);
      swanShape.quadraticCurveTo(0.24, 0.78, 0.04, 0.76);
      swanShape.lineTo(0.02, 0.69);
      swanShape.quadraticCurveTo(0.14, 0.70, 0.14, 0.60);
      swanShape.quadraticCurveTo(0.08, 0.35, 0, 0);
      var swanGeo = new THREE.ExtrudeGeometry(swanShape, { depth: 0.036, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2 });
      swanGeo.translate(0, 0, -0.018);
      swanGeo.rotateY(Math.PI / 2);

      [-0.48, 0.48].forEach(function (px) {
        var pylon = new THREE.Mesh(swanGeo, matteTrimMat);
        pylon.position.set(px, 0.80, 1.80);
        carGroup.add(pylon);
      });
      var wingMain = new THREE.Mesh(new THREE.BoxGeometry(2.04, 0.042, 0.34), carbonMat);
      wingMain.position.set(0, 1.46, 2.06);
      wingMain.rotation.x = 0.08;
      carGroup.add(wingMain);

      [-1.03, 1.03].forEach(function (ex) {
        var endplate = new THREE.Mesh(new THREE.BoxGeometry(0.032, 0.28, 0.48), carbonMat);
        endplate.position.set(ex, 1.47, 2.08);
        carGroup.add(endplate);
      });

      var drsFlapGroup = new THREE.Group();
      drsFlapGroup.position.set(0, 1.52, 2.20);
      carGroup.add(drsFlapGroup);
      var drsFlapMesh = new THREE.Mesh(new THREE.BoxGeometry(1.98, 0.032, 0.16), carbonMat);
      drsFlapMesh.position.set(0, 0.025, -0.04);
      drsFlapMesh.rotation.x = 0.28;
      drsFlapGroup.add(drsFlapMesh);

      // Recessed 4-Point PDLS+ LED Matrix Headlights + Volumetric Cones
      var ledMat = new THREE.MeshBasicMaterial({ color: '#F0F9FF' });
      var headConeMat = new THREE.MeshBasicMaterial({
        color: '#BAE6FD',
        transparent: true,
        opacity: 0.12,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
        side: THREE.DoubleSide,
      });
      var headPoolMat = new THREE.MeshBasicMaterial({
        map: headPoolTex,
        transparent: true,
        opacity: 0.62,
        blending: THREE.AdditiveBlending,
        depthWrite: false,
      });

      [-0.68, 0.68].forEach(function (hx) {
        // Flush, angled Porsche oval PDLS+ housing recessed into sloped front fender
        var bezel = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.018, 24), matteTrimMat);
        bezel.scale.set(1.0, 1.0, 1.38);
        bezel.rotation.x = -Math.PI / 2 + 0.18;
        bezel.position.set(hx, 0.56, -1.88);
        carGroup.add(bezel);

        var lensCover = new THREE.Mesh(new THREE.CylinderGeometry(0.105, 0.105, 0.012, 24), glassMat);
        lensCover.scale.set(1.0, 1.0, 1.35);
        lensCover.rotation.x = -Math.PI / 2 + 0.18;
        lensCover.position.set(hx, 0.568, -1.89);
        carGroup.add(lensCover);

        // 4-point PDLS+ Matrix LEDs inside flush housing
        [[-0.036, 0.036], [0.036, 0.036], [-0.036, -0.036], [0.036, -0.036]].forEach(function (d) {
          var led = new THREE.Mesh(new THREE.SphereGeometry(0.014, 8, 8), ledMat);
          led.position.set(hx + d[0], 0.565 + d[1] * 0.25, -1.89 - d[1] * 0.85);
          carGroup.add(led);
        });

        var headGlow = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: softWhiteTex,
            transparent: true,
            opacity: 0.62,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          })
        );
        headGlow.position.set(hx, 0.52, -1.96);
        headGlow.scale.set(0.75, 0.75, 1);
        carGroup.add(headGlow);

        var cone = new THREE.Mesh(new THREE.ConeGeometry(1.5, 8.5, 24, 1, true), headConeMat);
        cone.rotation.x = Math.PI / 2 + 0.06;
        cone.position.set(hx, 0.40, -6.2);
        carGroup.add(cone);

        var hPool = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 7.5), headPoolMat);
        hPool.rotation.x = -Math.PI / 2;
        hPool.position.set(hx * 1.15, 0.018, -5.8);
        carGroup.add(hPool);
      });

      // Full-Width 992 LED Taillight Bar + Twin Center-Exit Titanium Exhaust
      var tailMat = new THREE.MeshBasicMaterial({ color: '#EF4444' });
      var tailBar = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.036, 0.05), tailMat);
      tailBar.position.set(0, 0.72, 2.21);
      carGroup.add(tailBar);

      [-0.72, 0.72].forEach(function (tx) {
        var tailGlow = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: softRedTex,
            transparent: true,
            opacity: 0.72,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          })
        );
        tailGlow.position.set(tx, 0.72, 2.24);
        tailGlow.scale.set(1.05, 0.68, 1);
        carGroup.add(tailGlow);
      });

      var tailPool = new THREE.Mesh(
        new THREE.PlaneGeometry(3.6, 3.2),
        new THREE.MeshBasicMaterial({
          map: tailPoolTex,
          transparent: true,
          opacity: 0.60,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      tailPool.rotation.x = -Math.PI / 2;
      tailPool.position.set(0, 0.018, 3.3);
      carGroup.add(tailPool);

      var exhaustTipMat = new THREE.MeshStandardMaterial({ color: '#94A3B8', metalness: 0.92, roughness: 0.18 });
      var exhaustFlames = [];
      [-0.11, 0.11].forEach(function (ex) {
        var tip = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.20, 16), exhaustTipMat);
        tip.rotation.x = Math.PI / 2;
        tip.position.set(ex, 0.22, 2.24);
        carGroup.add(tip);

        var flameGroup = new THREE.Group();
        flameGroup.position.set(ex, 0.22, 2.36);
        flameGroup.visible = false;
        var fCone = new THREE.Mesh(
          new THREE.ConeGeometry(0.08, 0.58, 14),
          new THREE.MeshBasicMaterial({
            color: '#38BDF8',
            transparent: true,
            opacity: 0.86,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          })
        );
        fCone.rotation.x = Math.PI / 2;
        fCone.position.z = 0.25;
        flameGroup.add(fCone);

        var fSpr = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: softBlueFlameTex,
            transparent: true,
            opacity: 0.92,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          })
        );
        fSpr.scale.set(0.58, 0.58, 1);
        fSpr.position.z = 0.15;
        flameGroup.add(fSpr);
        carGroup.add(flameGroup);
        exhaustFlames.push(flameGroup);
      });

      // 4 Center-Lock Forged 10-Spoke Y-Pattern Wheels + Drilled PCCB Rotors + Yellow Calipers
      var tireMat = new THREE.MeshStandardMaterial({ color: '#111620', roughness: 0.80, metalness: 0.1, side: THREE.DoubleSide });
      var rimMat = new THREE.MeshStandardMaterial({ color: '#94A3B8', metalness: 0.88, roughness: 0.20, side: THREE.DoubleSide });
      var centerLockMat = new THREE.MeshStandardMaterial({ color: '#DC2626', metalness: 0.78, roughness: 0.24 });
      var caliperMat = new THREE.MeshStandardMaterial({ color: '#FACC15', metalness: 0.45, roughness: 0.22 });

      var pccbDiscMats = [];
      var wheels = [];
      var wheelGroups = [];
      var wheelSpecs = [
        { x: -0.92, y: 0.35, z: -1.36, r: 0.35, w: 0.27 },
        { x: 0.92, y: 0.35, z: -1.36, r: 0.35, w: 0.27 },
        { x: -0.96, y: 0.37, z: 1.36, r: 0.37, w: 0.33 },
        { x: 0.96, y: 0.37, z: 1.36, r: 0.37, w: 0.33 },
      ];

      wheelSpecs.forEach(function (ws) {
        var wg = new THREE.Group();
        wg.position.set(ws.x, ws.y, ws.z);
        carGroup.add(wg);
        wheelGroups.push(wg);

        var spinGrp = new THREE.Group();
        wg.add(spinGrp);
        wheels.push(spinGrp);

        // Open-ended hollow tire tread + sidewalls so spokes & PCCB disc are visible!
        var tire = new THREE.Mesh(new THREE.CylinderGeometry(ws.r, ws.r, ws.w, 32, 1, true), tireMat);
        tire.rotation.z = Math.PI / 2;
        tire.castShadow = true;
        spinGrp.add(tire);

        [-1, 1].forEach(function (side) {
          var sidewall = new THREE.Mesh(new THREE.RingGeometry(ws.r * 0.68, ws.r, 32), tireMat);
          sidewall.rotation.y = side > 0 ? Math.PI / 2 : -Math.PI / 2;
          sidewall.position.x = side * (ws.w * 0.5);
          spinGrp.add(sidewall);
        });

        var signX = ws.x < 0 ? -1 : 1;
        var rimBarrel = new THREE.Mesh(new THREE.CylinderGeometry(ws.r * 0.68, ws.r * 0.68, ws.w * 0.96, 32, 1, true), rimMat);
        rimBarrel.rotation.z = Math.PI / 2;
        spinGrp.add(rimBarrel);

        // 10 Forged Y-Spokes
        for (var sp = 0; sp < 5; sp++) {
          var ang = (sp / 5) * Math.PI * 2;
          [-0.14, 0.14].forEach(function (yOff) {
            var spoke = new THREE.Mesh(new THREE.BoxGeometry(0.024, ws.r * 0.64, 0.020), rimMat);
            spoke.position.set(signX * (ws.w * 0.44), Math.cos(ang + yOff) * ws.r * 0.33, Math.sin(ang + yOff) * ws.r * 0.33);
            spoke.rotation.x = ang + yOff;
            spinGrp.add(spoke);
          });
        }

        // Red Center-Lock Nut
        var lockNut = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.05, 12), centerLockMat);
        lockNut.rotation.z = Math.PI / 2;
        lockNut.position.x = signX * (ws.w * 0.46);
        spinGrp.add(lockNut);

        // Drilled PCCB Brake Rotor (clearly visible through open-spoke wheel)
        var dMat = new THREE.MeshStandardMaterial({
          color: '#475569',
          metalness: 0.65,
          roughness: 0.35,
          emissive: new THREE.Color('#FF5500'),
          emissiveIntensity: 0.0,
        });
        pccbDiscMats.push(dMat);
        var disc = new THREE.Mesh(new THREE.CylinderGeometry(ws.r * 0.58, ws.r * 0.58, 0.036, 28), dMat);
        disc.rotation.z = Math.PI / 2;
        disc.position.x = signX * (ws.w * 0.16);
        spinGrp.add(disc);

        // Cross-drilled PCCB rotor holes (2 concentric rings)
        var drillMat = new THREE.MeshBasicMaterial({ color: '#0B0F17' });
        for (var dr = 0; dr < 12; dr++) {
          var da = (dr / 12) * Math.PI * 2;
          var h1 = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.04, 6), drillMat);
          h1.rotation.z = Math.PI / 2;
          h1.position.set(signX * (ws.w * 0.16), Math.cos(da) * ws.r * 0.48, Math.sin(da) * ws.r * 0.48);
          spinGrp.add(h1);
          var h2 = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.04, 6), drillMat);
          h2.rotation.z = Math.PI / 2;
          h2.position.set(signX * (ws.w * 0.16), Math.cos(da + 0.26) * ws.r * 0.38, Math.sin(da + 0.26) * ws.r * 0.38);
          spinGrp.add(h2);
        }

        // Anodized Rotor Center Hat + 10 Floating Bobbins
        var hatMat = new THREE.MeshStandardMaterial({ color: '#1E293B', metalness: 0.85, roughness: 0.25 });
        var rotorHat = new THREE.Mesh(new THREE.CylinderGeometry(ws.r * 0.28, ws.r * 0.30, 0.052, 20), hatMat);
        rotorHat.rotation.z = Math.PI / 2;
        rotorHat.position.x = signX * (ws.w * 0.17);
        spinGrp.add(rotorHat);
        for (var fb = 0; fb < 10; fb++) {
          var fba = (fb / 10) * Math.PI * 2;
          var bobbin = new THREE.Mesh(new THREE.CylinderGeometry(0.010, 0.010, 0.044, 8), steelMat);
          bobbin.rotation.z = Math.PI / 2;
          bobbin.position.set(signX * (ws.w * 0.165), Math.cos(fba) * ws.r * 0.30, Math.sin(fba) * ws.r * 0.30);
          spinGrp.add(bobbin);
        }

        // Curved 6-Piston Monoblock Brembo/PCCB Caliper (55-deg arc + piston bosses) + Brake Cooling Duct
        var calShape = new THREE.Shape();
        var calInner = ws.r * 0.44;
        var calOuter = ws.r * 0.64;
        var calA0 = -0.48;
        var calA1 = 0.48;
        calShape.absarc(0, 0, calOuter, calA0, calA1, false);
        calShape.absarc(0, 0, calInner, calA1, calA0, true);
        calShape.closePath();
        var calGeo = new THREE.ExtrudeGeometry(calShape, { depth: 0.095, bevelEnabled: true, bevelThickness: 0.012, bevelSize: 0.010, bevelSegments: 2 });
        calGeo.translate(0, 0, -0.0475);
        calGeo.rotateY(Math.PI / 2);
        var cal = new THREE.Mesh(calGeo, caliperMat);
        cal.position.set(signX * (ws.w * 0.18), 0, 0);
        cal.rotation.x = ws.z < 0 ? 0.35 : -0.35;
        wg.add(cal);

        for (var pb = -1; pb <= 1; pb++) {
          var pBoss = new THREE.Mesh(new THREE.CylinderGeometry(0.020, 0.020, 0.115, 10), caliperMat);
          pBoss.rotation.z = Math.PI / 2;
          var pa = (ws.z < 0 ? 0.35 : -0.35) + pb * 0.24;
          pBoss.position.set(signX * (ws.w * 0.18), Math.sin(pa) * ws.r * 0.54, Math.cos(pa) * ws.r * 0.54 * (ws.z < 0 ? 1 : -1));
          wg.add(pBoss);
        }

        var brakeDuct = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.10, 0.14), carbonMat);
        brakeDuct.position.set(signX * (ws.w * 0.05), -0.12, ws.z < 0 ? -0.16 : 0.16);
        wg.add(brakeDuct);
      });

      // ======================================================================
      // 3. MECHANICAL POWERTRAIN ROOT
      // ======================================================================
      var mechRoot = new THREE.Group();
      scene.add(mechRoot);

      var bpBackdrop = new THREE.Mesh(
        new THREE.PlaneGeometry(50, 50),
        new THREE.MeshBasicMaterial({ map: bpTex, side: THREE.DoubleSide })
      );
      bpBackdrop.position.set(0, 2.0, -12.0);
      bpBackdrop.visible = false;
      scene.add(bpBackdrop);

      // ----------------------------------------------------------------------
      // 3A. 4.0L FLAT-SIX BOXER ENGINE (REAR-ENGINE 911 LAYOUT: z = +1.72)
      // ----------------------------------------------------------------------
      var engineGroup = new THREE.Group();
      engineGroup.position.set(0, 0.56, 1.72);
      engineGroup.rotation.y = Math.PI;
      mechRoot.add(engineGroup);

      var crankBlockMat = new THREE.MeshPhysicalMaterial({
        color: '#94A3B8',
        metalness: 0.85,
        roughness: 0.25,
        transparent: true,
        opacity: 0.18,
        depthWrite: false,
      });
      var steelMat = new THREE.MeshStandardMaterial({ color: '#CBD5E1', metalness: 0.9, roughness: 0.2 });
      var darkSteelMat = new THREE.MeshStandardMaterial({ color: '#475569', metalness: 0.85, roughness: 0.3 });
      var pistonMat = new THREE.MeshStandardMaterial({ color: '#E2E8F0', metalness: 0.92, roughness: 0.18 });
      var itbMat = new THREE.MeshStandardMaterial({ color: '#94A3B8', metalness: 0.88, roughness: 0.22 });
      var alloyMat = new THREE.MeshStandardMaterial({ color: '#94A3B8', metalness: 0.84, roughness: 0.28 });

      // Machined Aluminum Main Bearing Webs & Bulkheads (Contoured Saddles — NO Box!)
      var webShape = new THREE.Shape();
      webShape.moveTo(-0.18, -0.12);
      webShape.lineTo(0.18, -0.12);
      webShape.lineTo(0.14, 0.06);
      webShape.quadraticCurveTo(0.0, 0.14, -0.14, 0.06);
      webShape.closePath();
      var webGeo = new THREE.ExtrudeGeometry(webShape, { depth: 0.022, bevelEnabled: true, bevelThickness: 0.005, bevelSize: 0.005, bevelSegments: 2 });
      webGeo.translate(0, 0, -0.011);
      [-0.44, -0.16, 0.16, 0.44].forEach(function (wz) {
        var bulkhead = new THREE.Mesh(webGeo, alloyMat);
        bulkhead.position.set(0, 0, wz);
        engineGroup.add(bulkhead);
      });

      var crankGroup = new THREE.Group();
      engineGroup.add(crankGroup);
      var crankMain = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 1.02, 18), steelMat);
      crankMain.rotation.x = Math.PI / 2;
      crankGroup.add(crankMain);

      // Toothed 60-2 Crank Trigger Wheel (Front of Crankshaft)
      var triggerWheel = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.014, 32), darkSteelMat);
      triggerWheel.rotation.x = Math.PI / 2;
      triggerWheel.position.z = -0.46;
      crankGroup.add(triggerWheel);
      for (var tw = 0; tw < 28; tw++) {
        if (tw === 0 || tw === 1) continue; // 60-2 missing tooth gap!
        var twa = (tw / 30) * Math.PI * 2;
        var twTooth = new THREE.Mesh(new THREE.BoxGeometry(0.010, 0.016, 0.016), steelMat);
        twTooth.position.set(Math.cos(twa) * 0.115, Math.sin(twa) * 0.115, -0.46);
        twTooth.rotation.z = twa;
        crankGroup.add(twTooth);
      }

      // Anodized Red Fuel Rails & DOHC Cam Covers / Camshafts / Timing Chains (Both Banks)
      var redAnodMat = new THREE.MeshStandardMaterial({ color: '#DC2626', metalness: 0.72, roughness: 0.25 });
      var brassMat = new THREE.MeshStandardMaterial({ color: '#D97706', metalness: 0.85, roughness: 0.24 });
      [-1, 1].forEach(function (bank) {
        var fuelRail = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.78, 12), redAnodMat);
        fuelRail.rotation.x = Math.PI / 2;
        fuelRail.position.set(bank * 0.30, 0.16, 0.03);
        engineGroup.add(fuelRail);

        // Sculpted Cast-Aluminum DOHC Valve Cover + Oil Cap + Ribs
        var vcShape = new THREE.Shape();
        vcShape.moveTo(-0.04, -0.09);
        vcShape.lineTo(0.04, -0.08);
        vcShape.lineTo(0.05, 0.08);
        vcShape.lineTo(-0.04, 0.09);
        vcShape.closePath();
        var vcGeo = new THREE.ExtrudeGeometry(vcShape, { depth: 0.84, bevelEnabled: true, bevelThickness: 0.014, bevelSize: 0.012, bevelSegments: 2 });
        vcGeo.translate(0, 0, -0.42);
        var camCover = new THREE.Mesh(vcGeo, alloyMat);
        camCover.position.set(bank * 0.59, 0.0, 0.03);
        engineGroup.add(camCover);

        var oilCap = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.02, 12), darkSteelMat);
        oilCap.rotation.z = Math.PI / 2;
        oilCap.position.set(bank * 0.64, 0.04, -0.25);
        engineGroup.add(oilCap);

        // Curved TubeGeometry 3-into-1 Equal-Length Exhaust Header Primaries
        var exhaustMat = new THREE.MeshStandardMaterial({ color: '#B45309', metalness: 0.85, roughness: 0.25 });
        [-0.30, 0.02, 0.34].forEach(function (hz) {
          var curve = new THREE.CatmullRomCurve3([
            new THREE.Vector3(bank * 0.50, -0.09, hz),
            new THREE.Vector3(bank * 0.56, -0.20, hz + 0.04),
            new THREE.Vector3(bank * 0.36, -0.26, 0.22),
            new THREE.Vector3(bank * 0.16, -0.24, 0.42),
          ]);
          var headerTube = new THREE.Mesh(new THREE.TubeGeometry(curve, 14, 0.018, 8, false), exhaustMat);
          engineGroup.add(headerTube);
        });

        [-0.048, 0.048].forEach(function (cy) {
          var camShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.82, 12), steelMat);
          camShaft.rotation.x = Math.PI / 2;
          camShaft.position.set(bank * 0.55, cy, 0.03);
          engineGroup.add(camShaft);

          var camSprocket = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.016, 16), darkSteelMat);
          camSprocket.rotation.x = Math.PI / 2;
          camSprocket.position.set(bank * 0.55, cy, -0.40);
          engineGroup.add(camSprocket);
        });

        var timingChain = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.12, 0.018), brassMat);
        timingChain.position.set(bank * 0.32, 0.0, -0.40);
        timingChain.rotation.z = bank * 0.05;
        engineGroup.add(timingChain);
      });

      var cylConfigs = [
        { id: 1, bank: 1, z: -0.32, crankDeg: 0, fireDeg: 0 },
        { id: 2, bank: 1, z: 0.0, crankDeg: 240, fireDeg: 240 },
        { id: 3, bank: 1, z: 0.32, crankDeg: 480, fireDeg: 480 },
        { id: 4, bank: -1, z: -0.26, crankDeg: 180, fireDeg: 360 },
        { id: 5, bank: -1, z: 0.06, crankDeg: 420, fireDeg: 600 },
        { id: 6, bank: -1, z: 0.38, crankDeg: 660, fireDeg: 120 },
      ];

      var crankR = 0.085;
      var rodL = 0.24;
      var pistonParts = [];

      // Teardrop Machined Crank Counterweight Geometry
      var cwShape = new THREE.Shape();
      cwShape.absarc(-0.045, 0, 0.068, Math.PI * 0.45, Math.PI * 1.55, false);
      cwShape.lineTo(0.035, -0.024);
      cwShape.lineTo(0.035, 0.024);
      cwShape.closePath();
      var cwGeo = new THREE.ExtrudeGeometry(cwShape, { depth: 0.026, bevelEnabled: true, bevelThickness: 0.004, bevelSize: 0.004, bevelSegments: 2 });
      cwGeo.translate(0, 0, -0.013);

      // Tapered H-Beam Con-Rod Geometry with Rounded Big/Small Ends
      var rodShape = new THREE.Shape();
      rodShape.absarc(-rodL * 0.46, 0, 0.034, Math.PI * 0.5, Math.PI * 1.5, false);
      rodShape.lineTo(rodL * 0.46, -0.016);
      rodShape.absarc(rodL * 0.46, 0, 0.016, -Math.PI * 0.5, Math.PI * 0.5, false);
      rodShape.lineTo(-rodL * 0.46, 0.034);
      rodShape.closePath();
      var rodGeo = new THREE.ExtrudeGeometry(rodShape, { depth: 0.020, bevelEnabled: true, bevelThickness: 0.003, bevelSize: 0.003, bevelSegments: 2 });
      rodGeo.translate(0, 0, -0.010);

      cylConfigs.forEach(function (cfg) {
        var pinRad = (cfg.crankDeg * Math.PI) / 180;
        // Teardrop Machined Crankshaft Counterweight
        var cw = new THREE.Mesh(cwGeo, darkSteelMat);
        cw.position.set(0, 0, cfg.z);
        cw.rotation.z = pinRad;
        crankGroup.add(cw);
        var crankPin = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.045, 12), steelMat);
        crankPin.rotation.x = Math.PI / 2;
        crankPin.position.set(Math.cos(pinRad) * crankR, Math.sin(pinRad) * crankR, cfg.z);
        crankGroup.add(crankPin);

        // Open-Cutaway Cylinder Liner + Cooling Fins
        var liner = new THREE.Mesh(
          new THREE.CylinderGeometry(0.095, 0.095, 0.32, 18, 1, true, 0, Math.PI * 1.2),
          crankBlockMat
        );
        liner.rotation.z = Math.PI / 2;
        liner.position.set(cfg.bank * 0.34, 0, cfg.z);
        engineGroup.add(liner);

        for (var cf = 0; cf < 4; cf++) {
          var fin = new THREE.Mesh(new THREE.TorusGeometry(0.102, 0.005, 6, 18, Math.PI * 1.15), steelMat);
          fin.rotation.y = Math.PI / 2;
          fin.position.set(cfg.bank * (0.24 + cf * 0.055), 0, cfg.z);
          engineGroup.add(fin);
        }

        // Spark-Plug Ignition Coil (Center of cylinder head)
        var coil = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.012, 0.07, 10), redAnodMat);
        coil.rotation.z = Math.PI / 2;
        coil.position.set(cfg.bank * 0.56, 0, cfg.z);
        engineGroup.add(coil);

        // Machined Aluminum ITB Velocity-Stack Trumpet + Injector + Butterfly
        var itb = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.034, 0.19, 16, 1, true), itbMat);
        itb.position.set(cfg.bank * 0.36, 0.24, cfg.z);
        itb.rotation.z = cfg.bank * -0.18;
        engineGroup.add(itb);

        var itbLip = new THREE.Mesh(new THREE.TorusGeometry(0.058, 0.007, 8, 16), steelMat);
        itbLip.rotation.x = Math.PI / 2;
        itbLip.rotation.y = cfg.bank * -0.18;
        itbLip.position.set(cfg.bank * 0.375, 0.335, cfg.z);
        engineGroup.add(itbLip);

        var injector = new THREE.Mesh(new THREE.CylinderGeometry(0.008, 0.008, 0.05, 8), redAnodMat);
        injector.position.set(cfg.bank * 0.32, 0.16, cfg.z);
        injector.rotation.z = cfg.bank * 0.35;
        engineGroup.add(injector);

        var butterfly = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.006, 12), cageMat);
        butterfly.position.set(cfg.bank * 0.35, 0.19, cfg.z);
        engineGroup.add(butterfly);

        // Detailed Piston Group: Crown + 3 Piston Rings + Wrist-Pin Bosses
        var pistonGrp = new THREE.Group();
        var pistonBody = new THREE.Mesh(new THREE.CylinderGeometry(0.084, 0.084, 0.082, 20), pistonMat);
        pistonBody.rotation.z = Math.PI / 2;
        pistonGrp.add(pistonBody);
        for (var pr = 0; pr < 3; pr++) {
          var ringMat = pr === 2 ? darkSteelMat : steelMat;
          var ring = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.004, 6, 20), ringMat);
          ring.rotation.y = Math.PI / 2;
          ring.position.x = cfg.bank * (0.028 - pr * 0.012);
          pistonGrp.add(ring);
        }
        var wristPin = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.12, 10), darkSteelMat);
        wristPin.rotation.x = Math.PI / 2;
        pistonGrp.add(wristPin);
        engineGroup.add(pistonGrp);

        // Tapered H-Beam Con-Rod + Bolted Big-End Cap
        var rodGrp = new THREE.Group();
        var rodBody = new THREE.Mesh(rodGeo, darkSteelMat);
        rodGrp.add(rodBody);
        var rodRib = new THREE.Mesh(new THREE.BoxGeometry(rodL * 0.65, 0.010, 0.026), steelMat);
        rodGrp.add(rodRib);
        engineGroup.add(rodGrp);

        var flash = new THREE.Sprite(
          new THREE.SpriteMaterial({
            map: softFireTex,
            transparent: true,
            opacity: 0.0,
            blending: THREE.AdditiveBlending,
            depthWrite: false,
          })
        );
        flash.position.set(cfg.bank * 0.45, 0, cfg.z);
        flash.scale.set(0.32, 0.32, 1);
        engineGroup.add(flash);

        pistonParts.push({ cfg: cfg, piston: pistonGrp, rod: rodGrp, flash: flash, butterfly: butterfly });
      });

      var flywheelGroup = new THREE.Group();
      flywheelGroup.position.set(0, 0, 0.50);
      engineGroup.add(flywheelGroup);
      var flywheelMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.05, 32), darkSteelMat);
      flywheelMesh.rotation.x = Math.PI / 2;
      flywheelGroup.add(flywheelMesh);
      for (var ft = 0; ft < 24; ft++) {
        var fa = (ft / 24) * Math.PI * 2;
        var fMark = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.04, 0.055), steelMat);
        fMark.position.set(Math.cos(fa) * 0.30, Math.sin(fa) * 0.30, 0);
        fMark.rotation.z = fa;
        flywheelGroup.add(fMark);
      }

      // ----------------------------------------------------------------------
      // 3B. SCENE 3: MANUAL SINGLE-CLUTCH TORQUE GAP SUB-ASSEMBLY
      // ----------------------------------------------------------------------
      var manualGroup = new THREE.Group();
      manualGroup.position.set(0, 0.56, 1.25);
      manualGroup.rotation.y = Math.PI;
      manualGroup.visible = false;
      mechRoot.add(manualGroup);

      var manFlywheel = new THREE.Group();
      manFlywheel.position.z = -0.35;
      var manFwDisc = new THREE.Mesh(new THREE.CylinderGeometry(0.34, 0.34, 0.06, 32), darkSteelMat);
      manFwDisc.rotation.x = Math.PI / 2;
      manFlywheel.add(manFwDisc);
      for (var mft = 0; mft < 36; mft++) {
        var mfa = (mft / 36) * Math.PI * 2;
        var mfTooth = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.028, 0.04), steelMat);
        mfTooth.position.set(Math.cos(mfa) * 0.35, Math.sin(mfa) * 0.35, 0);
        mfTooth.rotation.z = mfa;
        manFlywheel.add(mfTooth);
      }
      for (var mfb = 0; mfb < 8; mfb++) {
        var mfba = (mfb / 8) * Math.PI * 2;
        var mfBolt = new THREE.Mesh(new THREE.CylinderGeometry(0.014, 0.014, 0.07, 6), steelMat);
        mfBolt.rotation.x = Math.PI / 2;
        mfBolt.position.set(Math.cos(mfba) * 0.09, Math.sin(mfba) * 0.09, 0.01);
        manFlywheel.add(mfBolt);
      }
      manualGroup.add(manFlywheel);

      var manClutchDisc = new THREE.Group();
      manClutchDisc.position.z = -0.26;
      var manDiscPlate = new THREE.Mesh(
        new THREE.CylinderGeometry(0.29, 0.29, 0.032, 28),
        new THREE.MeshStandardMaterial({ color: '#F59E0B', metalness: 0.5, roughness: 0.4 })
      );
      manDiscPlate.rotation.x = Math.PI / 2;
      manClutchDisc.add(manDiscPlate);
      for (var tds = 0; tds < 6; tds++) {
        var tdsa = (tds / 6) * Math.PI * 2;
        var damperSpring = new THREE.Mesh(new THREE.CylinderGeometry(0.018, 0.018, 0.065, 10), steelMat);
        damperSpring.position.set(Math.cos(tdsa) * 0.14, Math.sin(tdsa) * 0.14, 0);
        damperSpring.rotation.z = tdsa;
        manClutchDisc.add(damperSpring);
      }
      manualGroup.add(manClutchDisc);

      var manPressurePlate = new THREE.Group();
      manPressurePlate.position.z = -0.18;
      var manPpRing = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.065, 10, 28), steelMat);
      manPressurePlate.add(manPpRing);
      for (var dsf = 0; dsf < 18; dsf++) {
        var dsfa = (dsf / 18) * Math.PI * 2;
        var finger = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.14, 0.012), darkSteelMat);
        finger.position.set(Math.cos(dsfa) * 0.14, Math.sin(dsfa) * 0.14, 0.025);
        finger.rotation.z = dsfa;
        manPressurePlate.add(finger);
      }
      manualGroup.add(manPressurePlate);

      var manInputShaft = new THREE.Group();
      manInputShaft.position.z = 0.32;
      var manShaftCore = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.05, 1.15, 18), steelMat);
      manShaftCore.rotation.x = Math.PI / 2;
      manInputShaft.add(manShaftCore);
      for (var msr = 0; msr < 8; msr++) {
        var msra = (msr / 8) * Math.PI * 2;
        var splineRib = new THREE.Mesh(new THREE.BoxGeometry(0.012, 0.012, 0.95), darkSteelMat);
        splineRib.position.set(Math.cos(msra) * 0.052, Math.sin(msra) * 0.052, 0.05);
        splineRib.rotation.z = msra;
        manInputShaft.add(splineRib);
      }
      manualGroup.add(manInputShaft);

      var manDogRingGrp = new THREE.Group();
      manDogRingGrp.position.z = 0.58;
      var manDogRing = new THREE.Mesh(
        new THREE.CylinderGeometry(0.11, 0.11, 0.09, 18),
        new THREE.MeshStandardMaterial({ color: '#38BDF8', metalness: 0.7, roughness: 0.25 })
      );
      manDogRing.rotation.x = Math.PI / 2;
      manDogRingGrp.add(manDogRing);
      manualGroup.add(manDogRingGrp);

      var manTorqueMat = new THREE.MeshBasicMaterial({
        color: '#38BDF8',
        transparent: true,
        opacity: 0.85,
        blending: THREE.AdditiveBlending,
      });
      var manTorqueBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.072, 0.072, 1.0, 16, 1, true), manTorqueMat);
      manTorqueBeam.rotation.x = Math.PI / 2;
      manTorqueBeam.position.z = 0.32;
      manualGroup.add(manTorqueBeam);

      var manGapWarnSpr = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: softRedTex,
          transparent: true,
          opacity: 0.0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      manGapWarnSpr.position.set(0, 0, -0.24);
      manGapWarnSpr.scale.set(1.1, 1.1, 1);
      manualGroup.add(manGapWarnSpr);

      // ----------------------------------------------------------------------
      // 3C. 7-SPEED PDK DUAL-CLUTCH TRANSAXLE (Scenes 4 - 11, Rear-Mid Layout)
      // ----------------------------------------------------------------------
      var pdkGroup = new THREE.Group();
      pdkGroup.position.set(0, 0.56, 1.44);
      pdkGroup.rotation.y = Math.PI;
      mechRoot.add(pdkGroup);

      var cyanMat = new THREE.MeshStandardMaterial({
        color: '#38BDF8',
        metalness: 0.72,
        roughness: 0.22,
        emissive: new THREE.Color('#0284C7'),
        emissiveIntensity: 0.25,
      });
      var amberMat = new THREE.MeshStandardMaterial({
        color: '#F59E0B',
        metalness: 0.72,
        roughness: 0.22,
        emissive: new THREE.Color('#D97706'),
        emissiveIntensity: 0.25,
      });
      var housingXrayMat = new THREE.MeshPhysicalMaterial({
        color: '#64748B',
        metalness: 0.82,
        roughness: 0.28,
        transparent: true,
        opacity: 0.14,
        depthWrite: false,
      });

      // Half-Sectioned Cutaway Magnesium Gearbox Housing & Bellhousing (Bottom/Rear 135° Cradle)
      var magHousingMat = new THREE.MeshStandardMaterial({
        color: '#293548',
        metalness: 0.78,
        roughness: 0.34,
        transparent: true,
        opacity: 0.55,
        side: THREE.DoubleSide,
      });
      var bellHousing = new THREE.Mesh(
        new THREE.CylinderGeometry(0.42, 0.37, 1.72, 28, 1, true, Math.PI * 0.125, Math.PI * 0.75),
        magHousingMat
      );
      bellHousing.rotation.x = Math.PI / 2;
      bellHousing.position.set(0, -0.16, 0.62);
      pdkGroup.add(bellHousing);

      // External Structural Cooling Ribs & Bolt Flanges on Magnesium Cradle
      for (var hr = 0; hr < 6; hr++) {
        var rib = new THREE.Mesh(
          new THREE.TorusGeometry(0.39, 0.014, 8, 24, Math.PI * 0.75),
          magHousingMat
        );
        rib.rotation.z = -Math.PI * 0.50;
        rib.position.set(0, -0.16, -0.05 + hr * 0.26);
        pdkGroup.add(rib);
      }
      var rearMount = new THREE.Mesh(new THREE.BoxGeometry(0.54, 0.08, 0.14), magHousingMat);
      rearMount.position.set(0, -0.56, 1.38);
      pdkGroup.add(rearMount);

      // Mechatronic Hydraulic Valve Body + 6 Brass Proportional Solenoids + Stainless Oil Lines
      var mechSump = new THREE.Mesh(new THREE.BoxGeometry(0.38, 0.09, 0.68), magHousingMat);
      mechSump.position.set(0, -0.62, 0.48);
      pdkGroup.add(mechSump);
      for (var sv = 0; sv < 6; sv++) {
        var sol = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.022, 0.075, 12), brassMat);
        sol.position.set((sv % 2 === 0 ? -0.10 : 0.10), -0.55, 0.22 + Math.floor(sv / 2) * 0.18);
        pdkGroup.add(sol);

        var oilLine = new THREE.Mesh(new THREE.CylinderGeometry(0.007, 0.007, 0.42, 8), steelMat);
        oilLine.position.set((sv % 2 === 0 ? -0.14 : 0.14), -0.34, 0.12 + sv * 0.14);
        oilLine.rotation.z = (sv % 2 === 0 ? 0.25 : -0.25);
        pdkGroup.add(oilLine);
      }

      // K1 (Outer Wet Multi-Plate Clutch — Cyan, Slotted Basket + Alternating Steel/Bronze Plates)
      var k1Group = new THREE.Group();
      k1Group.position.set(0, 0, -0.08);
      pdkGroup.add(k1Group);

      var k1Basket = new THREE.Mesh(new THREE.CylinderGeometry(0.28, 0.28, 0.16, 28, 1, true, 0, Math.PI * 1.5), cyanMat);
      k1Basket.rotation.x = Math.PI / 2;
      k1Group.add(k1Basket);
      for (var kb = 0; kb < 10; kb++) {
        var kba = (kb / 10) * Math.PI * 2;
        var slotTab = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.024, 0.17), cyanMat);
        slotTab.position.set(Math.cos(kba) * 0.28, Math.sin(kba) * 0.28, 0);
        slotTab.rotation.z = kba;
        k1Group.add(slotTab);
      }

      var k1Plates = [];
      for (var kp1 = 0; kp1 < 5; kp1++) {
        var p1Mat = kp1 % 2 === 0 ? cyanMat : brassMat;
        var p1 = new THREE.Mesh(new THREE.TorusGeometry(0.22, 0.012, 8, 28), p1Mat);
        p1.position.z = -0.05 + kp1 * 0.024;
        k1Group.add(p1);
        k1Plates.push(p1);
      }

      // K2 (Inner Nested Wet Multi-Plate Clutch — Amber, Alternating Steel/Bronze Plates)
      var k2Group = new THREE.Group();
      k2Group.position.set(0, 0, -0.08);
      pdkGroup.add(k2Group);

      var k2Basket = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.14, 24, 1, true, 0, Math.PI * 1.5), amberMat);
      k2Basket.rotation.x = Math.PI / 2;
      k2Group.add(k2Basket);

      var k2Plates = [];
      for (var kp2 = 0; kp2 < 5; kp2++) {
        var p2Mat = kp2 % 2 === 0 ? amberMat : steelMat;
        var p2 = new THREE.Mesh(new THREE.TorusGeometry(0.135, 0.010, 8, 24), p2Mat);
        p2.position.z = -0.045 + kp2 * 0.022;
        k2Group.add(p2);
        k2Plates.push(p2);
      }

      // Concentric Input Shafts with Splined Grooves:
      // S1 (Solid Inner Shaft — Cyan)
      var s1ShaftGroup = new THREE.Group();
      pdkGroup.add(s1ShaftGroup);
      var s1Shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 1.42, 18), cyanMat);
      s1Shaft.rotation.x = Math.PI / 2;
      s1Shaft.position.z = 0.68;
      s1ShaftGroup.add(s1Shaft);
      for (var s1g = 0; s1g < 6; s1g++) {
        var s1ga = (s1g / 6) * Math.PI * 2;
        var s1Spline = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.008, 1.32), steelMat);
        s1Spline.position.set(Math.cos(s1ga) * 0.038, Math.sin(s1ga) * 0.038, 0.68);
        s1Spline.rotation.z = s1ga;
        s1ShaftGroup.add(s1Spline);
      }

      // S2 (Hollow Outer Concentric Shaft — Amber, cutaway arc)
      var s2ShaftGroup = new THREE.Group();
      pdkGroup.add(s2ShaftGroup);
      var s2Hollow = new THREE.Mesh(
        new THREE.CylinderGeometry(0.068, 0.068, 0.78, 24, 1, true, 0, Math.PI * 1.42),
        amberMat
      );
      s2Hollow.rotation.x = Math.PI / 2;
      s2Hollow.position.z = 0.42;
      s2ShaftGroup.add(s2Hollow);

      // Parallel Output / Layshaft (y = -0.46)
      var centerDist = 0.46;
      var outShaftGroup = new THREE.Group();
      outShaftGroup.position.set(0, -centerDist, 0);
      pdkGroup.add(outShaftGroup);
      var outShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 1.38, 18), steelMat);
      outShaft.rotation.x = Math.PI / 2;
      outShaft.position.z = 0.72;
      outShaftGroup.add(outShaft);

      // 7-Speed Gear Pairs (3.75, 2.38, 1.72, 1.34, 1.11, 0.96, 0.84)
      var gearSpecs = [
        { gear: 2, shaft: 'S2', ratio: 2.38, z: 0.28, teethIn: 14, teethOut: 28 },
        { gear: 4, shaft: 'S2', ratio: 1.34, z: 0.46, teethIn: 18, teethOut: 24 },
        { gear: 6, shaft: 'S2', ratio: 0.96, z: 0.64, teethIn: 21, teethOut: 20 },
        { gear: 1, shaft: 'S1', ratio: 3.75, z: 0.84, teethIn: 12, teethOut: 32 },
        { gear: 3, shaft: 'S1', ratio: 1.72, z: 1.00, teethIn: 16, teethOut: 26 },
        { gear: 5, shaft: 'S1', ratio: 1.11, z: 1.16, teethIn: 19, teethOut: 21 },
        { gear: 7, shaft: 'S1', ratio: 0.84, z: 1.32, teethIn: 22, teethOut: 19 },
      ];

      gearSpecs.forEach(function (gs) {
        var rIn = centerDist / (1 + gs.ratio);
        var rOut = centerDist - rIn;
        var gMat = gs.shaft === 'S1' ? cyanMat : amberMat;

        var inGear = createGearMesh(rIn, 0.055, gs.teethIn, gMat, 0.22);
        inGear.position.z = gs.z;
        if (gs.shaft === 'S1') s1ShaftGroup.add(inGear);
        else s2ShaftGroup.add(inGear);

        var outGear = createGearMesh(rOut, 0.055, gs.teethOut, steelMat, -0.22);
        outGear.position.z = gs.z;
        outShaftGroup.add(outGear);
      });

      // Dual Steel Selector Rails + Contoured 3D Shift Forks + Brass Synchro Blocker Rings
      [-0.20, 0.20].forEach(function (rx) {
        var rail = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.012, 1.25, 10), steelMat);
        rail.rotation.x = Math.PI / 2;
        rail.position.set(rx, -centerDist + 0.04, 0.72);
        pdkGroup.add(rail);
      });

      var sleeveMat = new THREE.MeshStandardMaterial({ color: '#E2E8F0', metalness: 0.88, roughness: 0.2 });
      var forkMat = new THREE.MeshStandardMaterial({ color: '#F59E0B', metalness: 0.65, roughness: 0.28 });

      var makeSynchro = function (zPos) {
        var grp = new THREE.Group();
        grp.position.set(0, -centerDist, zPos);
        var sleeve = new THREE.Mesh(new THREE.CylinderGeometry(0.090, 0.090, 0.052, 20), sleeveMat);
        sleeve.rotation.x = Math.PI / 2;
        grp.add(sleeve);

        // Brass Synchronizer Blocker Rings flanking the dog-ring sleeve
        [-0.036, 0.036].forEach(function (bz) {
          var blocker = new THREE.Mesh(new THREE.TorusGeometry(0.086, 0.008, 8, 20), brassMat);
          blocker.position.z = bz;
          grp.add(blocker);
        });

        // Contoured 3D Shift Fork Saddle + Rail Boss
        var forkSaddle = new THREE.Mesh(new THREE.TorusGeometry(0.098, 0.012, 8, 16, Math.PI * 1.15), forkMat);
        forkSaddle.rotation.z = -Math.PI * 0.55;
        grp.add(forkSaddle);
        var forkArm = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.036, 0.024), forkMat);
        forkArm.position.set(0.14, 0.02, 0);
        grp.add(forkArm);
        pdkGroup.add(grp);
        return grp;
      };

      var synchro24 = makeSynchro(0.37);
      var synchro6 = makeSynchro(0.60);
      var synchro13 = makeSynchro(0.92);
      var synchro57 = makeSynchro(1.24);

      // Torque Stream Glow Beams
      var s1TorqueMat = new THREE.MeshBasicMaterial({
        color: '#38BDF8',
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
      });
      var s1TorqueBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 1.35, 16, 1, true), s1TorqueMat);
      s1TorqueBeam.rotation.x = Math.PI / 2;
      s1TorqueBeam.position.z = 0.68;
      pdkGroup.add(s1TorqueBeam);

      var s2TorqueMat = new THREE.MeshBasicMaterial({
        color: '#F59E0B',
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
      });
      var s2TorqueBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.084, 0.084, 0.78, 16, 1, true), s2TorqueMat);
      s2TorqueBeam.rotation.x = Math.PI / 2;
      s2TorqueBeam.position.z = 0.42;
      pdkGroup.add(s2TorqueBeam);

      var outTorqueMat = new THREE.MeshBasicMaterial({
        color: '#38BDF8',
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
      });
      var outTorqueBeam = new THREE.Mesh(new THREE.CylinderGeometry(0.062, 0.062, 1.35, 16, 1, true), outTorqueMat);
      outTorqueBeam.rotation.x = Math.PI / 2;
      outTorqueBeam.position.set(0, -centerDist, 0.72);
      pdkGroup.add(outTorqueBeam);

      var k1GlowSpr = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: softCyanTex,
          transparent: true,
          opacity: 0.0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      k1GlowSpr.position.set(0, 0, -0.08);
      k1GlowSpr.scale.set(0.85, 0.85, 1);
      pdkGroup.add(k1GlowSpr);

      var k2GlowSpr = new THREE.Sprite(
        new THREE.SpriteMaterial({
          map: softAmberTex,
          transparent: true,
          opacity: 0.0,
          blending: THREE.AdditiveBlending,
          depthWrite: false,
        })
      );
      k2GlowSpr.position.set(0, 0, -0.08);
      k2GlowSpr.scale.set(0.62, 0.62, 1);
      pdkGroup.add(k2GlowSpr);

      // ----------------------------------------------------------------------
      // 3D. REAR PTV+ e-LSD DIFFERENTIAL & HALF-SHAFTS (Scene 11)
      // ----------------------------------------------------------------------
      var diffGroup = new THREE.Group();
      diffGroup.position.set(0, 0.37, 1.36);
      mechRoot.add(diffGroup);

      var diffRing = createGearMesh(0.22, 0.06, 28, steelMat, 0.25);
      diffRing.rotation.y = Math.PI / 2;
      diffGroup.add(diffRing);

      var halfShaftL = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.92, 12), steelMat);
      halfShaftL.rotation.z = Math.PI / 2;
      halfShaftL.position.x = -0.48;
      diffGroup.add(halfShaftL);

      var halfShaftR = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.92, 12), steelMat);
      halfShaftR.rotation.z = Math.PI / 2;
      halfShaftR.position.x = 0.48;
      diffGroup.add(halfShaftR);

      // ======================================================================
      // ZOOMED-OUT, C1-CONTINUOUS CAMERA CHOREOGRAPHY (9:16 Safe Center 55%)
      // ======================================================================
      var camKeys = [
        // S01 (0-5s): Low-angle front-3/4 rolling track sweep (Full Car Framed with clean margin)
        { t: 0.0, pos: [-5.7, 2.25, -9.5], look: [-0.15, 0.70, 0.0] },
        { t: 4.5, pos: [-5.2, 2.05, -8.8], look: [-0.15, 0.70, 0.0] },
        // S02 (5-10s): 4.0L Flat-Six Boxer wide 3/4 isometric cutaway (Rear Engine z=+1.72)
        { t: 5.2, pos: [2.7, 2.25, 0.55], look: [0, 0.58, 1.65] },
        { t: 9.5, pos: [2.0, 2.45, -0.05], look: [0, 0.58, 1.65] },
        // S03 (10-15s): Manual Single-Clutch Problem (wide side-3/4)
        { t: 10.3, pos: [3.8, 1.30, 0.25], look: [0, 0.56, 1.05] },
        { t: 14.5, pos: [3.6, 1.22, 1.35], look: [0, 0.56, 1.05] },
        // S04 (15-20s): PDK Reveal (orbital crane into rear transaxle)
        { t: 15.3, pos: [3.6, 1.65, 3.1], look: [0, 0.50, 0.95] },
        { t: 19.5, pos: [3.9, 1.32, 0.25], look: [0, 0.50, 0.95] },
        // S05 (20-25s): Concentric Shafts 3D Exploded Pull-Apart (generous margin!)
        { t: 20.3, pos: [4.2, 1.32, 0.15], look: [0, 0.52, 0.88] },
        { t: 24.5, pos: [4.0, 1.22, 1.25], look: [0, 0.52, 0.88] },
        // S06 (25-30s): Full 7-Speed Gearset (wide architectural crane sweep)
        { t: 25.3, pos: [4.6, 1.50, 0.05], look: [0, 0.36, 0.72] },
        { t: 29.5, pos: [4.5, 1.32, 1.35], look: [0, 0.36, 0.72] },
        // S07 (30-35s): Pre-Selection (3rd active, 4th armed — full assembly visible)
        { t: 30.3, pos: [4.2, 1.26, 0.45], look: [0, 0.38, 0.78] },
        { t: 34.5, pos: [4.0, 1.18, 0.95], look: [0, 0.38, 0.78] },
        // S08 (35-40s): 8ms Crossover Handover (K1/K2 + S1/S2 + 3rd/4th all framed!)
        { t: 35.3, pos: [3.7, 1.22, 0.75], look: [0, 0.44, 1.05] },
        { t: 39.5, pos: [3.8, 1.15, 1.35], look: [0, 0.44, 1.05] },
        // S09 (40-45s): Rapid 4->5->6->7 Upshifts (tracking pan along gearset)
        { t: 40.3, pos: [4.2, 1.32, 1.25], look: [0, 0.38, 0.68] },
        { t: 44.5, pos: [4.1, 1.36, 0.05], look: [0, 0.38, 0.68] },
        // S10 (45-50s): Downshift Rev-Match Blip + Glowing PCCB Brake Rotor
        { t: 45.3, pos: [-2.45, 0.62, 2.35], look: [-0.95, 0.37, 1.36] },
        { t: 49.5, pos: [-2.30, 0.56, 2.15], look: [-0.95, 0.37, 1.36] },
        // S11 (50-55s): Full GT3 RS Ghosted X-Ray (top-rear 3/4 crane showing Rear Flat-Six + PDK + Axle)
        { t: 50.3, pos: [5.4, 2.75, 4.6], look: [0, 0.62, 0.55] },
        { t: 54.5, pos: [4.8, 2.45, 5.2], look: [0, 0.62, 0.55] },
        // S12 (55-60s): Night Finale (sweeping rear-3/4 chase camera + DRS + flames, Full Car Framed)
        { t: 55.3, pos: [-6.6, 2.25, 9.6], look: [0.1, 0.78, 0.1] },
        { t: 60.0, pos: [-6.0, 2.10, 9.0], look: [0.1, 0.78, 0.1] },
      ];

      function sampleCamera(t) {
        if (t <= camKeys[0].t) return camKeys[0];
        if (t >= camKeys[camKeys.length - 1].t) return camKeys[camKeys.length - 1];
        for (var i = 0; i < camKeys.length - 1; i++) {
          var a = camKeys[i];
          var b = camKeys[i + 1];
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
      // RENDER LOOP
      // ======================================================================
      var rafId = 0;

      var renderLoop = function () {
        var t = clamp(stateRef.current.sec || 0, 0, window.TOTAL_DURATION);

        // 1. Camera Update
        var camState = sampleCamera(t);
        camera.position.set(camState.pos[0], camState.pos[1], camState.pos[2]);
        camera.lookAt(camState.look[0], camState.look[1], camState.look[2]);

        // 2. Scene Mode Visibility & X-Ray Transitions
        var isTrackMode = t < 5.0 || t >= 45.0;
        var isCutawayMode = t >= 5.0 && t < 45.0;
        var isXrayCar = (t >= 15.0 && t < 20.0) || (t >= 50.0 && t < 55.0);

        trackGroup.visible = isTrackMode;
        bpBackdrop.visible = isCutawayMode;
        scene.background = isCutawayMode ? bpTex : nightSkyTex;
        scene.fog.near = isCutawayMode ? 52 : 28;

        var carVis = t < 5.0 || (t >= 15.0 && t < 20.0) || t >= 45.0;
        carGroup.visible = carVis;
        if (carVis) {
          var s4Ghost = t >= 15.0 && t < 20.0;
          var targetOpacity = s4Ghost ? 0.10 : isXrayCar ? 0.14 : 1.0;
          if (t >= 15.0 && t < 16.0) targetOpacity = lerp(0.0, 0.10, t - 15.0);
          if (t >= 54.5 && t < 55.5) targetOpacity = lerp(0.14, 1.0, t - 54.5);

          sharkBlueMat.opacity = targetOpacity;
          sharkBlueMat.depthWrite = targetOpacity > 0.6;
          carbonMat.opacity = targetOpacity;
          carbonMat.depthWrite = targetOpacity > 0.6;
          matteTrimMat.opacity = targetOpacity;
          matteTrimMat.depthWrite = targetOpacity > 0.6;
          glassMat.opacity = targetOpacity * 0.80;
          interiorGroup.visible = targetOpacity > 0.4;
          wheelGroups.forEach(function (wg, wi) {
            wg.visible = !(s4Ghost && wi >= 2);
          });
        }

        mechSpot.intensity = isCutawayMode || isXrayCar ? 2.8 : 0.0;
        mechAccent.intensity = isCutawayMode ? 2.1 : 0.0;
        gearRimLight.intensity = isCutawayMode || isXrayCar ? 2.4 : 0.0;

        // Rolling track & subtle suspension pitch
        var carSpeed = t < 5.0 ? 24 : t >= 55.0 ? 36 : t >= 45.0 ? 26 : 0;
        if (carSpeed > 0) {
          asphaltTex.offset.y = -(t * carSpeed * 0.18) % 1.0;
          gantryGroup.position.z = ((t * carSpeed * 0.55) % 20);
          wheels.forEach(function (w) {
            w.rotation.x = -t * carSpeed * 0.85;
          });
          // Subtle aerodynamic pitch & squat
          carGroup.position.y = Math.sin(t * 9.0) * 0.006;
          carGroup.rotation.x = t >= 45.0 && t < 50.0 ? -0.018 : t >= 55.0 ? 0.014 : 0.0;
        } else {
          carGroup.position.y = 0;
          carGroup.rotation.x = 0;
        }

        // 3. Engine Flat-Six Kinematics (1-6-2-4-3-5)
        var engineVis = (t >= 5.0 && t < 10.0) || (t >= 50.0 && t < 55.0);
        engineGroup.visible = engineVis;
        var crankAngle = t * 18.0;
        if (t >= 45.0 && t < 50.0) {
          var blip1 = Math.exp(-Math.pow((t - 46.55) / 0.18, 2));
          var blip2 = Math.exp(-Math.pow((t - 48.25) / 0.18, 2));
          crankAngle += (blip1 + blip2) * 4.5;
        }
        crankGroup.rotation.z = crankAngle;
        flywheelGroup.rotation.z = crankAngle;

        if (engineVis) {
          var crankDeg720 = ((crankAngle * 180) / Math.PI) % 720;
          if (crankDeg720 < 0) crankDeg720 += 720;

          pistonParts.forEach(function (pp) {
            var theta = crankAngle + (pp.cfg.crankDeg * Math.PI) / 180;
            var sinT = Math.sin(theta);
            var cosT = Math.cos(theta);
            var pinX = pp.cfg.bank * crankR * cosT;
            var pinY = crankR * sinT;
            var pDist = Math.abs(pinX) + Math.sqrt(Math.max(0.001, rodL * rodL - pinY * pinY));
            var wristX = pp.cfg.bank * (0.10 + pDist);

            pp.piston.position.set(wristX, 0, pp.cfg.z);

            var midX = (pinX + wristX) * 0.5;
            var midY = pinY * 0.5;
            pp.rod.position.set(midX, midY, pp.cfg.z);
            pp.rod.rotation.z = Math.atan2(-pinY, wristX - pinX);

            var dFire = (crankDeg720 - pp.cfg.fireDeg + 720) % 720;
            var flashVal = dFire < 65 ? Math.sin((dFire / 65) * Math.PI) : 0;
            pp.flash.material.opacity = flashVal * 0.92;
            var fs = 0.28 + flashVal * 0.18;
            pp.flash.scale.set(fs, fs, 1);

            // ITB butterfly opening on intake stroke
            var intakeOpen = dFire > 340 && dFire < 520 ? 1.0 : 0.2;
            pp.butterfly.rotation.x = intakeOpen * 1.15;
          });
        }

        // 4. Scene 3: Manual Single-Clutch Torque Gap (10-15s)
        var isManualScene = t >= 10.0 && t < 15.0;
        manualGroup.visible = isManualScene;
        if (isManualScene) {
          var gap1 = smoothstep(11.4, 11.6, t) * (1 - smoothstep(12.1, 12.3, t));
          var gap2 = smoothstep(13.4, 13.6, t) * (1 - smoothstep(14.1, 14.3, t));
          var gapAmt = Math.max(gap1, gap2);

          manClutchDisc.position.z = -0.26 + gapAmt * 0.14;
          manPressurePlate.position.z = -0.18 + gapAmt * 0.22;
          manFlywheel.rotation.z = -t * 18.0;
          manClutchDisc.rotation.z = -t * (18.0 - gapAmt * 10.0);
          manPressurePlate.rotation.z = -t * (18.0 - gapAmt * 10.0);
          manInputShaft.rotation.z = -t * (18.0 - gapAmt * 9.0);
          manDogRingGrp.rotation.z = -t * (18.0 - gapAmt * 9.0);
          manDogRingGrp.position.z = lerp(0.54, 0.68, smoothstep(11.6, 12.1, t) + smoothstep(13.6, 14.1, t) * 0.5);

          var torqueVal = 1.0 - gapAmt;
          manTorqueMat.opacity = torqueVal * 0.85;
          manTorqueMat.color.set(gapAmt > 0.2 ? '#EF4444' : '#38BDF8');
          manGapWarnSpr.material.opacity = gapAmt * 0.9;
        }

        // 5. Scenes 4-11: 7-Speed PDK Dual-Clutch Transaxle
        var isPdkScene = (t >= 15.0 && t < 45.0) || (t >= 50.0 && t < 55.0);
        pdkGroup.visible = isPdkScene;
        diffGroup.visible = t >= 50.0 && t < 55.0;

        if (isPdkScene) {
          var k1Lock = 1.0;
          var k2Lock = 0.0;
          var armed4th = 0.0;
          var activeGear = 3;

          if (t >= 15.0 && t < 20.0) {
            var pulse4 = 0.5 + 0.5 * Math.sin((t - 15.0) * 2.2);
            k1Lock = pulse4;
            k2Lock = 1.0 - pulse4;
          } else if (t >= 20.0 && t < 30.0) {
            k1Lock = 1.0;
            k2Lock = 0.0;
          } else if (t >= 30.0 && t < 35.0) {
            k1Lock = 1.0;
            k2Lock = 0.0;
            armed4th = smoothstep(31.0, 33.5, t);
          } else if (t >= 35.0 && t < 40.0) {
            armed4th = 1.0;
            var cross = smoothstep(36.8, 37.6, t);
            k1Lock = 1.0 - cross;
            k2Lock = cross;
            activeGear = cross > 0.5 ? 4 : 3;
          } else if (t >= 40.0 && t < 45.0) {
            var s45 = smoothstep(40.9, 41.15, t);
            var s56 = smoothstep(42.4, 42.65, t);
            var s67 = smoothstep(43.9, 44.15, t);
            if (t < 42.4) {
              k1Lock = s45;
              k2Lock = 1.0 - s45;
              activeGear = s45 > 0.5 ? 5 : 4;
            } else if (t < 43.9) {
              k1Lock = 1.0 - s56;
              k2Lock = s56;
              activeGear = s56 > 0.5 ? 6 : 5;
            } else {
              k1Lock = s67;
              k2Lock = 1.0 - s67;
              activeGear = s67 > 0.5 ? 7 : 6;
            }
          } else {
            k1Lock = 0.0;
            k2Lock = 1.0;
            activeGear = 4;
          }

          // Scene 5 (20-25s): 3D Exploded Pull-Apart of S2 (Amber) vs S1 (Cyan)
          var explodeS5 = 0.0;
          if (t >= 20.5 && t < 24.5) {
            explodeS5 = smoothstep(20.5, 21.6, t) * (1.0 - smoothstep(23.4, 24.5, t));
          }
          s2ShaftGroup.position.z = -explodeS5 * 0.42;
          s1ShaftGroup.position.z = explodeS5 * 0.22;
          k2Group.position.z = -0.08 - explodeS5 * 0.42;

          for (var i1 = 0; i1 < k1Plates.length; i1++) {
            var spread1 = (1.0 - k1Lock) * 0.025;
            k1Plates[i1].position.z = -0.05 + i1 * (0.022 + spread1);
          }
          for (var i2 = 0; i2 < k2Plates.length; i2++) {
            var spread2 = (1.0 - k2Lock) * 0.025;
            k2Plates[i2].position.z = -0.045 + i2 * (0.020 + spread2);
          }

          k1GlowSpr.material.opacity = k1Lock * 0.78;
          k2GlowSpr.material.opacity = k2Lock * 0.78;

          var s1Rpm = k1Lock > 0.5 ? 16.0 : 9.5;
          var s2Rpm = k2Lock > 0.5 ? 14.0 : 21.5;
          s1ShaftGroup.rotation.z = t * s1Rpm;
          s2ShaftGroup.rotation.z = t * s2Rpm;
          outShaftGroup.rotation.z = -t * 10.5;
          diffGroup.rotation.x = -t * 10.5;

          synchro13.position.z = activeGear === 3 || t < 38.0 ? 0.96 : 0.92;
          synchro24.position.z = lerp(0.37, 0.44, Math.max(armed4th, activeGear === 4 ? 1 : 0));
          synchro57.position.z = activeGear === 5 ? 1.18 : activeGear === 7 ? 1.30 : 1.24;
          synchro6.position.z = activeGear === 6 ? 0.63 : 0.58;

          s1TorqueMat.opacity = k1Lock * 0.72;
          s2TorqueMat.opacity = k2Lock * 0.72;
          outTorqueMat.opacity = Math.max(k1Lock, k2Lock) * 0.72;
          outTorqueMat.color.set(k2Lock > k1Lock ? '#F59E0B' : '#38BDF8');
        }

        // 6. Scene 10: Glowing PCCB Brake Discs (45-50s)
        var brakeHeat = t >= 45.0 && t < 50.0 ? smoothstep(45.2, 46.2, t) * (1 - smoothstep(49.2, 50.0, t)) : 0.0;
        pccbDiscMats.forEach(function (dm) {
          dm.emissiveIntensity = brakeHeat * 2.5;
        });

        // 7. Scene 12: DRS Wing Flap Tilt + Exhaust Flame Pops
        var drsOpen = t >= 55.6 ? smoothstep(55.6, 56.8, t) : 0.0;
        drsFlapGroup.rotation.x = drsOpen * -0.45;

        var shiftPop9 =
          (t > 40.95 && t < 41.22) ||
          (t > 42.45 && t < 42.72) ||
          (t > 43.95 && t < 44.22);
        var finalePop12 =
          (t > 56.2 && t < 56.55) ||
          (t > 57.6 && t < 57.95) ||
          (t > 58.9 && t < 59.35);
        var showExhaustPop = shiftPop9 || finalePop12;
        exhaustFlames.forEach(function (ef, idx) {
          ef.visible = showExhaustPop;
          if (showExhaustPop) {
            var pulse = 0.85 + 0.35 * Math.sin(t * 55 + idx * 1.5);
            ef.scale.set(pulse, pulse, 1.0 + 0.4 * Math.sin(t * 48));
          }
        });

        renderer.render(scene, camera);
        rafId = requestAnimationFrame(renderLoop);
      };

      renderLoop();

      return function () {
        cancelAnimationFrame(rafId);
        if (resizeObserver) resizeObserver.disconnect();
        renderer.dispose();
      };
    }, []);

    return React.createElement('div', {
      ref: mountRef,
      style: { width: '100%', height: '100%', overflow: 'hidden', background: '#02040A' },
    });
  };
})();
