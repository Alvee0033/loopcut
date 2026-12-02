(function () {
  'use strict';

  window.TOTAL_DURATION = 90.0;

  function clamp(v, lo, hi) {
    return v < lo ? lo : v > hi ? hi : v;
  }

  function lerp(a, b, t) {
    return a + (b - a) * t;
  }

  function hash1(n) {
    var x = Math.sin(n * 127.1 + 311.7) * 43758.5453123;
    return x - Math.floor(x);
  }

  // LinearFilter radial glow texture (NEVER NearestFilter)
  function createGlowTexture(THREE, innerColor, midColor, size) {
    var s = size || 128;
    var canvas = document.createElement('canvas');
    canvas.width = s;
    canvas.height = s;
    var ctx = canvas.getContext('2d');
    var cx = s * 0.5;
    var grad = ctx.createRadialGradient(cx, cx, 0, cx, cx, cx);
    grad.addColorStop(0.0, innerColor || 'rgba(255,255,255,1.0)');
    grad.addColorStop(0.32, midColor || 'rgba(56,189,248,0.65)');
    grad.addColorStop(1.0, 'rgba(0,0,0,0.0)');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, s, s);
    var tex = new THREE.CanvasTexture(canvas);
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.needsUpdate = true;
    return tex;
  }

  // Rich Deep-to-Sky Blue Daytime Sky Dome Texture (#1E40AF -> #38BDF8 -> #BAE6FD) with soft clouds
  function createDaySkyTexture(THREE) {
    var canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    var ctx = canvas.getContext('2d');
    var grad = ctx.createLinearGradient(0, 0, 0, 512);
    grad.addColorStop(0.0, '#1e40af');
    grad.addColorStop(0.42, '#38bdf8');
    grad.addColorStop(0.75, '#bae6fd');
    grad.addColorStop(1.0, '#e0f2fe');
    ctx.fillStyle = grad;
    ctx.fillRect(0, 0, 512, 512);

    // Soft sunlit clouds
    ctx.fillStyle = 'rgba(255, 255, 255, 0.38)';
    var clouds = [
      [90, 210, 65, 22],
      [135, 200, 48, 20],
      [340, 175, 78, 24],
      [395, 185, 52, 18],
      [230, 240, 60, 18]
    ];
    for (var ci = 0; ci < clouds.length; ci++) {
      ctx.beginPath();
      ctx.ellipse(clouds[ci][0], clouds[ci][1], clouds[ci][2], clouds[ci][3], 0, 0, Math.PI * 2);
      ctx.fill();
    }

    var tex = new THREE.CanvasTexture(canvas);
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.needsUpdate = true;
    return tex;
  }

  // USAF Star-and-Bar Roundel Texture (LinearFilter)
  function createRoundelTexture(THREE) {
    var canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 128;
    var ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, 256, 128);
    ctx.strokeStyle = 'rgba(30, 41, 59, 0.72)';
    ctx.fillStyle = 'rgba(30, 41, 59, 0.72)';
    ctx.lineWidth = 5;
    // Bars
    ctx.fillRect(22, 50, 58, 28);
    ctx.fillRect(176, 50, 58, 28);
    // Circle
    ctx.beginPath();
    ctx.arc(128, 64, 40, 0, Math.PI * 2);
    ctx.stroke();
    // 5-point star
    ctx.beginPath();
    for (var i = 0; i < 10; i++) {
      var r = i % 2 === 0 ? 34 : 14;
      var a = (i * Math.PI) / 5 - Math.PI / 2;
      var x = 128 + Math.cos(a) * r;
      var y = 64 + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();

    var tex = new THREE.CanvasTexture(canvas);
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.needsUpdate = true;
    return tex;
  }

  // Crisp sign / nameplate texture (LinearFilter)
  function createSignTexture(THREE, text, bgHex, borderHex, textHex) {
    var canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 128;
    var ctx = canvas.getContext('2d');
    ctx.fillStyle = bgHex || '#0f172a';
    ctx.fillRect(0, 0, 512, 128);
    ctx.strokeStyle = borderHex || '#0284c7';
    ctx.lineWidth = 6;
    ctx.strokeRect(6, 6, 500, 116);
    ctx.font = 'bold 40px monospace';
    ctx.fillStyle = textHex || '#ffffff';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(text, 256, 64, 468);
    var tex = new THREE.CanvasTexture(canvas);
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.needsUpdate = true;
    return tex;
  }

  // Weathered Dark-Grey Tarmac Runway Texture (#334155) with crisp white centerline & yellow taxi lines
  function createDayRunwayTexture(THREE) {
    var canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 512;
    var ctx = canvas.getContext('2d');
    ctx.fillStyle = '#334155';
    ctx.fillRect(0, 0, 512, 512);
    ctx.strokeStyle = 'rgba(15, 23, 42, 0.35)';
    ctx.lineWidth = 2;
    for (var y = 0; y < 512; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }
    for (var i = 0; i < 900; i++) {
      var x = hash1(i * 1.3) * 512;
      var py = hash1(i * 2.7) * 512;
      ctx.fillStyle = i % 2 === 0 ? 'rgba(255,255,255,0.04)' : 'rgba(0,0,0,0.12)';
      ctx.fillRect(x, py, 3, 3);
    }
    ctx.fillStyle = '#f8fafc';
    for (var d = 0; d < 4; d++) {
      ctx.fillRect(245, d * 128 + 20, 22, 76);
    }
    ctx.fillStyle = '#facc15';
    ctx.fillRect(28, 0, 12, 512);
    ctx.fillRect(472, 0, 12, 512);

    var tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(1, 6);
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.needsUpdate = true;
    return tex;
  }

  // Medium Slate-Grey Raised Perforated Floor Tile Texture (#94A3B8)
  function createBrightFloorTexture(THREE) {
    var canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    var ctx = canvas.getContext('2d');
    ctx.fillStyle = '#94a3b8';
    ctx.fillRect(0, 0, 256, 256);
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 4;
    ctx.strokeRect(2, 2, 252, 252);
    ctx.fillStyle = '#64748b';
    for (var r = 24; r < 232; r += 20) {
      for (var c = 24; c < 232; c += 20) {
        ctx.fillRect(c, r, 6, 6);
      }
    }
    var tex = new THREE.CanvasTexture(canvas);
    tex.wrapS = THREE.RepeatWrapping;
    tex.wrapT = THREE.RepeatWrapping;
    tex.repeat.set(14, 14);
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.needsUpdate = true;
    return tex;
  }

  // Dynamic Monitor Screen helper (LinearFilter)
  function createMonitorScreen(THREE, w, h) {
    var canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 320;
    var ctx = canvas.getContext('2d');
    var tex = new THREE.CanvasTexture(canvas);
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;

    var group = new THREE.Group();
    var frameMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.65, roughness: 0.35 });
    var bezel = new THREE.Mesh(new THREE.BoxGeometry(w + 0.08, h + 0.08, 0.04), frameMat);
    bezel.position.z = -0.025;
    group.add(bezel);

    var screenMesh = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ map: tex }));
    group.add(screenMesh);

    return { group: group, canvas: canvas, ctx: ctx, tex: tex };
  }

  function drawCodeMonitor(mon, title, lines, t, accentHex, bgHex) {
    var ctx = mon.ctx;
    ctx.fillStyle = bgHex || '#0b1526';
    ctx.fillRect(0, 0, 512, 320);

    ctx.fillStyle = accentHex || '#00e5ff';
    ctx.fillRect(0, 0, 512, 32);
    ctx.font = 'bold 16px monospace';
    ctx.fillStyle = '#030712';
    ctx.textAlign = 'left';
    ctx.textBaseline = 'middle';
    ctx.fillText(title, 12, 16);

    ctx.font = 'bold 15px monospace';
    var shift = Math.floor(t * 2.0);
    for (var i = 0; i < 9; i++) {
      var item = lines[(i + shift) % lines.length];
      ctx.fillStyle = item.color || '#bae6fd';
      ctx.fillText(item.text, 14, 58 + i * 26);
    }

    var blink = Math.floor(t * 3.0) % 2 === 0;
    ctx.fillStyle = accentHex || '#00e5ff';
    ctx.fillText('> ' + (blink ? '_' : ''), 14, 298);

    ctx.strokeStyle = accentHex || '#00e5ff';
    ctx.lineWidth = 3;
    ctx.strokeRect(1.5, 1.5, 509, 317);
    mon.tex.needsUpdate = true;
  }

  function drawPPIMonitor(mon, t, isBreach, label) {
    var ctx = mon.ctx;
    ctx.fillStyle = '#041420';
    ctx.fillRect(0, 0, 512, 320);
    var cx = 256;
    var cy = 165;
    var r = 115;

    ctx.strokeStyle = isBreach ? 'rgba(255,60,80,0.5)' : 'rgba(0,245,212,0.5)';
    ctx.lineWidth = 2;
    for (var k = 1; k <= 3; k++) {
      ctx.beginPath();
      ctx.arc(cx, cy, (r * k) / 3, 0, Math.PI * 2);
      ctx.stroke();
    }
    ctx.beginPath();
    ctx.moveTo(cx - r, cy);
    ctx.lineTo(cx + r, cy);
    ctx.moveTo(cx, cy - r);
    ctx.lineTo(cx, cy + r);
    ctx.stroke();

    var sweep = (t * 2.2) % (Math.PI * 2);
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(sweep);
    ctx.strokeStyle = isBreach ? '#ff3355' : '#00f5d4';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.moveTo(0, 0);
    ctx.lineTo(r, 0);
    ctx.stroke();
    ctx.restore();

    ctx.font = 'bold 14px monospace';
    ctx.fillStyle = isBreach ? '#ff6b6b' : '#00f5d4';
    ctx.fillText(label || 'CBC2_RADAR_SCOPE', 16, 22);
    ctx.fillStyle = '#ffd166';
    ctx.fillRect(cx + 42, cy - 35, 6, 6);
    ctx.fillRect(cx - 58, cy + 28, 6, 6);
    mon.tex.needsUpdate = true;
  }

  // Sculpted Realistic 3D Human Character Builder (NO Minecraft cubes)
  function buildHumanCharacter(THREE, opts) {
    var o = opts || {};
    var skinMat = new THREE.MeshStandardMaterial({ color: o.skin || 0xd6a382, roughness: 0.58 });
    var shirtMat = new THREE.MeshStandardMaterial({ color: o.shirt || 0x1d4ed8, roughness: 0.68 });
    var pantsMat = new THREE.MeshStandardMaterial({ color: o.pants || 0x1e293b, roughness: 0.72 });
    var hairMat = new THREE.MeshStandardMaterial({ color: o.hair || 0x1f1916, roughness: 0.78 });
    var darkMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.55 });

    var root = new THREE.Group();

    var hips = new THREE.Group();
    hips.position.y = o.seated ? 0.52 : 0.92;
    root.add(hips);

    var pelvis = new THREE.Mesh(new THREE.CylinderGeometry(0.165, 0.155, 0.14, 16), pantsMat);
    pelvis.scale.set(1.05, 1.0, 0.68);
    hips.add(pelvis);

    // Belt
    var belt = new THREE.Mesh(new THREE.CylinderGeometry(0.172, 0.172, 0.045, 16), darkMat);
    belt.scale.set(1.05, 1.0, 0.69);
    belt.position.y = 0.065;
    hips.add(belt);

    var torsoGroup = new THREE.Group();
    torsoGroup.position.y = 0.08;
    hips.add(torsoGroup);

    // Natural tapered rounded torso
    var torso = new THREE.Mesh(new THREE.CylinderGeometry(0.195, 0.165, 0.46, 18), shirtMat);
    torso.scale.set(1.08, 1.0, 0.66);
    torso.position.y = 0.23;
    torso.castShadow = true;
    torsoGroup.add(torso);

    // Shirt collar
    var collar = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.02, 8, 16), shirtMat);
    collar.rotation.x = Math.PI * 0.5;
    collar.position.y = 0.46;
    torsoGroup.add(collar);

    // Optional Hooded Hacker pocket + drawstrings
    if (o.hooded) {
      var pocket = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.12, 0.04), shirtMat);
      pocket.position.set(0, 0.10, 0.115);
      torsoGroup.add(pocket);
      for (var ds = -1; ds <= 1; ds += 2) {
        var cord = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.006, 0.14, 6), new THREE.MeshStandardMaterial({ color: 0x94a3b8 }));
        cord.position.set(ds * 0.035, 0.37, 0.125);
        torsoGroup.add(cord);
      }
    }

    // Optional USAF/AWS ID badge lanyard on chest
    if (o.lanyard) {
      var strap = new THREE.Mesh(new THREE.TorusGeometry(0.12, 0.008, 6, 16), new THREE.MeshStandardMaterial({ color: 0x0ea5e9 }));
      strap.rotation.x = 0.35;
      strap.position.set(0, 0.34, 0.04);
      var badge = new THREE.Mesh(new THREE.BoxGeometry(0.065, 0.09, 0.01), new THREE.MeshStandardMaterial({ color: 0xf8fafc }));
      badge.position.set(0.02, 0.22, 0.13);
      torsoGroup.add(strap, badge);
    }

    // Head & Sculpted Face
    var headGroup = new THREE.Group();
    headGroup.position.y = 0.48;
    torsoGroup.add(headGroup);

    var neck = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.062, 0.1, 12), skinMat);
    neck.position.y = 0.03;
    headGroup.add(neck);

    var head = new THREE.Mesh(new THREE.SphereGeometry(0.145, 24, 20), skinMat);
    head.scale.set(0.92, 1.12, 0.98);
    head.position.y = 0.19;
    head.castShadow = true;
    headGroup.add(head);

    // Sculpted ears
    for (var es = -1; es <= 1; es += 2) {
      var ear = new THREE.Mesh(new THREE.SphereGeometry(0.028, 10, 10), skinMat);
      ear.scale.set(0.45, 0.95, 0.7);
      ear.position.set(es * 0.132, 0.18, 0.0);
      headGroup.add(ear);
    }

    // Nose bridge
    var nose = new THREE.Mesh(new THREE.CylinderGeometry(0.012, 0.018, 0.048, 8), skinMat);
    nose.rotation.x = -0.22;
    nose.position.set(0, 0.18, 0.138);
    headGroup.add(nose);

    // Eyes (sclera + iris) & eyebrows
    var scleraMat = new THREE.MeshBasicMaterial({ color: 0xf8fafc });
    var irisMat = new THREE.MeshBasicMaterial({ color: 0x1e293b });
    for (var eyeS = -1; eyeS <= 1; eyeS += 2) {
      var sclera = new THREE.Mesh(new THREE.SphereGeometry(0.016, 10, 10), scleraMat);
      sclera.scale.set(1.1, 0.75, 0.5);
      sclera.position.set(eyeS * 0.044, 0.21, 0.128);
      var iris = new THREE.Mesh(new THREE.SphereGeometry(0.009, 8, 8), irisMat);
      iris.position.set(eyeS * 0.044, 0.21, 0.134);
      var brow = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.008, 0.012), hairMat);
      brow.position.set(eyeS * 0.044, 0.232, 0.132);
      brow.rotation.z = eyeS * -0.06;
      headGroup.add(sclera, iris, brow);
    }

    if (o.hooded) {
      // Curved sculpted hoodie cowl wrapping over the head + hood rim
      var cowl = new THREE.Mesh(
        new THREE.SphereGeometry(0.172, 22, 16, 0, Math.PI * 2, 0, Math.PI * 0.74),
        shirtMat
      );
      cowl.scale.set(0.98, 1.15, 1.08);
      cowl.rotation.x = -0.35;
      cowl.position.set(0, 0.19, -0.02);
      var rim = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.022, 8, 20), shirtMat);
      rim.rotation.x = 0.15;
      rim.position.set(0, 0.19, 0.07);
      headGroup.add(cowl, rim);
    } else {
      // Layered sculpted hair
      var hairCap = new THREE.Mesh(
        new THREE.SphereGeometry(0.148, 20, 14, 0, Math.PI * 2, 0, Math.PI * 0.54),
        hairMat
      );
      hairCap.scale.set(0.96, 1.12, 1.02);
      hairCap.rotation.x = -0.18;
      hairCap.position.set(0, 0.20, -0.008);
      headGroup.add(hairCap);
    }

    // Tactical comms headset (SOC Analysts & Ops Analyst)
    if (o.headset) {
      var band = new THREE.Mesh(new THREE.TorusGeometry(0.155, 0.012, 8, 20, Math.PI), darkMat);
      band.position.set(0, 0.21, 0.0);
      headGroup.add(band);
      for (var hs = -1; hs <= 1; hs += 2) {
        var cup = new THREE.Mesh(new THREE.CylinderGeometry(0.038, 0.038, 0.028, 12), darkMat);
        cup.rotation.z = Math.PI * 0.5;
        cup.position.set(hs * 0.148, 0.18, 0.0);
        headGroup.add(cup);
      }
      var micBoom = new THREE.Mesh(new THREE.CylinderGeometry(0.005, 0.005, 0.12, 6), darkMat);
      micBoom.rotation.x = Math.PI * 0.45;
      micBoom.rotation.z = 0.4;
      micBoom.position.set(-0.10, 0.14, 0.08);
      headGroup.add(micBoom);
    }

    // Tapered Arms with Sphere Joints & Articulated Hand (Palm + Thumb + Fingers)
    function makeArm(side) {
      var shoulder = new THREE.Group();
      shoulder.position.set(side * 0.23, 0.42, 0);
      torsoGroup.add(shoulder);

      var sJoint = new THREE.Mesh(new THREE.SphereGeometry(0.056, 12, 12), shirtMat);
      shoulder.add(sJoint);

      var upper = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.044, 0.24, 12), shirtMat);
      upper.position.y = -0.12;
      shoulder.add(upper);

      var elbow = new THREE.Group();
      elbow.position.y = -0.25;
      shoulder.add(elbow);

      var eJoint = new THREE.Mesh(new THREE.SphereGeometry(0.044, 10, 10), o.hooded ? shirtMat : skinMat);
      elbow.add(eJoint);

      var fore = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.036, 0.23, 12), o.hooded ? shirtMat : skinMat);
      fore.position.y = -0.115;
      elbow.add(fore);

      if (o.lanyard && side === -1) {
        var watch = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.04, 0.025, 12), darkMat);
        watch.position.y = -0.20;
        elbow.add(watch);
      }

      // Articulated Palm + Thumb + Fingers
      var handGroup = new THREE.Group();
      handGroup.position.y = -0.245;
      var palm = new THREE.Mesh(new THREE.BoxGeometry(0.058, 0.065, 0.026), skinMat);
      var thumb = new THREE.Mesh(new THREE.CapsuleGeometry ? new THREE.CylinderGeometry(0.009, 0.008, 0.035, 6) : new THREE.BoxGeometry(0.016, 0.035, 0.016), skinMat);
      thumb.position.set(side * -0.032, -0.01, 0.012);
      thumb.rotation.z = side * 0.4;
      handGroup.add(palm, thumb);
      for (var fi = 0; fi < 4; fi++) {
        var finger = new THREE.Mesh(new THREE.CylinderGeometry(0.006, 0.005, 0.042, 6), skinMat);
        finger.position.set(-0.021 + fi * 0.014, -0.048, 0);
        handGroup.add(finger);
      }
      elbow.add(handGroup);

      return { shoulder: shoulder, elbow: elbow };
    }

    var armL = makeArm(-1);
    var armR = makeArm(1);

    // Tapered Legs with Knee Sphere Joints & Sculpted Shoes
    function makeLeg(side) {
      var hipJoint = new THREE.Group();
      hipJoint.position.set(side * 0.095, -0.04, 0);
      hips.add(hipJoint);

      var thigh = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.058, 0.40, 12), pantsMat);
      thigh.position.y = -0.2;
      hipJoint.add(thigh);

      var knee = new THREE.Group();
      knee.position.y = -0.4;
      hipJoint.add(knee);

      var kJoint = new THREE.Mesh(new THREE.SphereGeometry(0.058, 10, 10), pantsMat);
      knee.add(kJoint);

      var shin = new THREE.Mesh(new THREE.CylinderGeometry(0.058, 0.045, 0.40, 12), pantsMat);
      shin.position.y = -0.2;
      knee.add(shin);

      var shoeSole = new THREE.Mesh(new THREE.BoxGeometry(0.10, 0.04, 0.21), darkMat);
      shoeSole.position.set(0, -0.42, 0.04);
      var shoeToe = new THREE.Mesh(new THREE.SphereGeometry(0.05, 10, 10), darkMat);
      shoeToe.scale.set(0.95, 0.65, 1.6);
      shoeToe.position.set(0, -0.40, 0.06);
      knee.add(shoeSole, shoeToe);

      if (o.seated) {
        hipJoint.rotation.x = -Math.PI * 0.48;
        knee.rotation.x = Math.PI * 0.48;
      }
      return { hipJoint: hipJoint, knee: knee };
    }

    makeLeg(-1);
    makeLeg(1);

    root.userData = { torso: torsoGroup, head: headGroup, armL: armL, armR: armR };
    return root;
  }

  // Circular Military Seal Texture (USAF / USCYBERCOM) (LinearFilter)
  function createCircularSealTexture(THREE, topText, botText, ringHex, innerHex) {
    var canvas = document.createElement('canvas');
    canvas.width = 256;
    canvas.height = 256;
    var ctx = canvas.getContext('2d');
    ctx.clearRect(0, 0, 256, 256);

    ctx.fillStyle = '#091526';
    ctx.beginPath();
    ctx.arc(128, 128, 118, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = ringHex || '#f59e0b';
    ctx.lineWidth = 8;
    ctx.stroke();

    ctx.strokeStyle = innerHex || '#38bdf8';
    ctx.lineWidth = 3;
    ctx.beginPath();
    ctx.arc(128, 128, 92, 0, Math.PI * 2);
    ctx.stroke();

    // Center star/wings emblem
    ctx.fillStyle = ringHex || '#f59e0b';
    ctx.beginPath();
    for (var i = 0; i < 10; i++) {
      var r = i % 2 === 0 ? 42 : 17;
      var a = (i * Math.PI) / 5 - Math.PI / 2;
      var x = 128 + Math.cos(a) * r;
      var y = 128 + Math.sin(a) * r;
      if (i === 0) ctx.moveTo(x, y);
      else ctx.lineTo(x, y);
    }
    ctx.closePath();
    ctx.fill();

    ctx.font = 'bold 20px monospace';
    ctx.fillStyle = '#f8fafc';
    ctx.textAlign = 'center';
    ctx.fillText(topText, 128, 42);
    ctx.fillText(botText, 128, 224);

    var tex = new THREE.CanvasTexture(canvas);
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.needsUpdate = true;
    return tex;
  }

  // Secondary Wall Screen (Global Threat Map / Live Packet Graph) (LinearFilter)
  function createWallMapTexture(THREE, title, isMap) {
    var canvas = document.createElement('canvas');
    canvas.width = 512;
    canvas.height = 320;
    var ctx = canvas.getContext('2d');
    ctx.fillStyle = '#071322';
    ctx.fillRect(0, 0, 512, 320);

    // Grid
    ctx.strokeStyle = 'rgba(56, 189, 248, 0.16)';
    ctx.lineWidth = 1.5;
    for (var x = 0; x < 512; x += 32) {
      ctx.beginPath();
      ctx.moveTo(x, 36);
      ctx.lineTo(x, 320);
      ctx.stroke();
    }
    for (var y = 36; y < 320; y += 32) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(512, y);
      ctx.stroke();
    }

    ctx.fillStyle = '#0ea5e9';
    ctx.fillRect(0, 0, 512, 34);
    ctx.font = 'bold 17px monospace';
    ctx.fillStyle = '#030712';
    ctx.textAlign = 'left';
    ctx.fillText(title, 12, 22);

    if (isMap) {
      // Stylized continents & threat arcs
      ctx.fillStyle = 'rgba(56, 189, 248, 0.25)';
      ctx.fillRect(48, 78, 120, 75);
      ctx.fillRect(210, 68, 130, 85);
      ctx.fillRect(365, 110, 95, 95);
      ctx.fillRect(110, 175, 65, 90);
      ctx.strokeStyle = '#ff2244';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(270, 110);
      ctx.quadraticCurveTo(180, 45, 105, 115);
      ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(410, 145);
      ctx.quadraticCurveTo(255, 65, 105, 115);
      ctx.stroke();
    } else {
      // Live Packet Graph waveform
      ctx.strokeStyle = '#00f5d4';
      ctx.lineWidth = 3;
      ctx.beginPath();
      for (var gx = 20; gx < 492; gx += 12) {
        var gy = 185 + Math.sin(gx * 0.06) * 45 + Math.cos(gx * 0.14) * 28;
        if (gx === 20) ctx.moveTo(gx, gy);
        else ctx.lineTo(gx, gy);
      }
      ctx.stroke();
      ctx.strokeStyle = '#ff2244';
      ctx.beginPath();
      for (var gx2 = 20; gx2 < 492; gx2 += 12) {
        var gy2 = 220 + Math.cos(gx2 * 0.08) * 35;
        if (gx2 === 20) ctx.moveTo(gx2, gy2);
        else ctx.lineTo(gx2, gy2);
      }
      ctx.stroke();
    }

    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.strokeRect(1.5, 1.5, 509, 317);

    var tex = new THREE.CanvasTexture(canvas);
    tex.minFilter = THREE.LinearFilter;
    tex.magFilter = THREE.LinearFilter;
    tex.needsUpdate = true;
    return tex;
  }

  // Ergonomic Office/Gaming Chair with Armrests & 5 Caster Wheels
  function buildOfficeChair(THREE, accentColor) {
    var g = new THREE.Group();
    var darkMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.6 });
    var seatMat = new THREE.MeshStandardMaterial({ color: accentColor || 0x334155, roughness: 0.65 });

    var post = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.42, 8), darkMat);
    post.position.y = 0.23;
    g.add(post);

    // 5-star caster base + wheels
    for (var wi = 0; wi < 5; wi++) {
      var wa = (wi / 5) * Math.PI * 2;
      var leg = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.03, 0.28), darkMat);
      leg.position.set(Math.sin(wa) * 0.14, 0.05, Math.cos(wa) * 0.14);
      leg.rotation.y = wa;
      var wheel = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.03, 8), darkMat);
      wheel.rotation.z = Math.PI * 0.5;
      wheel.position.set(Math.sin(wa) * 0.26, 0.03, Math.cos(wa) * 0.26);
      g.add(leg, wheel);
    }

    var seat = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.08, 0.46), seatMat);
    seat.position.y = 0.46;
    g.add(seat);

    var back = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.58, 0.07), seatMat);
    back.position.set(0, 0.79, -0.21);
    back.rotation.x = -0.08;
    g.add(back);

    // Armrests
    for (var s = -1; s <= 1; s += 2) {
      var armPost = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.18, 0.04), darkMat);
      armPost.position.set(s * 0.24, 0.56, 0.0);
      var armPad = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.03, 0.26), darkMat);
      armPad.position.set(s * 0.24, 0.66, 0.04);
      g.add(armPost, armPad);
    }
    return g;
  }

  // Glass-Panel Gaming/Workstation PC Tower with 3 Glowing RGB Fans
  function buildPCTower(THREE, rgbHex) {
    var g = new THREE.Group();
    var caseMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.7, roughness: 0.35 });
    var glassMat = new THREE.MeshStandardMaterial({
      color: 0x38bdf8,
      transparent: true,
      opacity: 0.22,
      metalness: 0.2,
      roughness: 0.1
    });

    var body = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.48, 0.46), caseMat);
    body.position.y = 0.24;
    g.add(body);

    var glass = new THREE.Mesh(new THREE.PlaneGeometry(0.42, 0.42), glassMat);
    glass.rotation.y = Math.PI * 0.5;
    glass.position.set(0.125, 0.24, 0);
    g.add(glass);

    var fanMat = new THREE.MeshBasicMaterial({ color: rgbHex || 0x00e5ff });
    for (var fi = 0; fi < 3; fi++) {
      var fan = new THREE.Mesh(new THREE.TorusGeometry(0.055, 0.012, 8, 18), fanMat);
      fan.rotation.y = Math.PI * 0.5;
      fan.position.set(0.115, 0.11 + fi * 0.13, 0.14);
      g.add(fan);
    }
    return g;
  }

  // Articulated Desk Lamp with Warm Spotlight Pool
  function buildDeskLamp(THREE, lightColor) {
    var g = new THREE.Group();
    var metalMat = new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.8, roughness: 0.3 });
    var base = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.1, 0.03, 12), metalMat);
    var arm1 = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 0.34, 8), metalMat);
    arm1.position.set(0, 0.17, 0);
    arm1.rotation.z = 0.22;
    var shade = new THREE.Mesh(new THREE.ConeGeometry(0.09, 0.12, 12, 1, true), metalMat);
    shade.position.set(-0.08, 0.33, 0);
    shade.rotation.z = 0.45;
    var bulb = new THREE.Mesh(new THREE.SphereGeometry(0.03, 8, 8), new THREE.MeshBasicMaterial({ color: lightColor || 0xfef08a }));
    bulb.position.set(-0.08, 0.30, 0);
    var pt = new THREE.PointLight(lightColor || 0xfde68a, 1.5, 4.5);
    pt.position.set(-0.1, 0.26, 0);
    g.add(base, arm1, shade, bulb, pt);
    return g;
  }

  // Desk Props Bundle (Mousepad, Mouse, Router with blinking LEDs)
  function addDeskProps(THREE, parentGroup, deskY, pcRgbHex) {
    var pad = new THREE.Mesh(
      new THREE.BoxGeometry(0.75, 0.008, 0.32),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.9 })
    );
    pad.position.set(0.05, deskY + 0.006, 0.2);
    var mouse = new THREE.Mesh(
      new THREE.BoxGeometry(0.06, 0.025, 0.1),
      new THREE.MeshStandardMaterial({ color: 0x1e293b, emissive: pcRgbHex || 0x00e5ff, emissiveIntensity: 0.4 })
    );
    mouse.position.set(0.32, deskY + 0.02, 0.2);

    var pc = buildPCTower(THREE, pcRgbHex || 0x00e5ff);
    pc.position.set(-0.88, deskY, 0.05);

    var lamp = buildDeskLamp(THREE, 0xfde68a);
    lamp.position.set(0.92, deskY + 0.02, -0.15);

    parentGroup.add(pad, mouse, pc, lamp);
  }

  // ===========================================================================
  // REALISTIC MULTI-STATION LOFTED F-35A LIGHTNING II (28 x 24 BufferGeometry)
  // ===========================================================================
  function buildLoftedF35A(THREE, glowTex, roundelTex) {
    var group = new THREE.Group();

    var ramMat = new THREE.MeshStandardMaterial({
      color: 0x64748b,
      metalness: 0.45,
      roughness: 0.46
    });
    var darkRamMat = new THREE.MeshStandardMaterial({
      color: 0x475569,
      metalness: 0.52,
      roughness: 0.42
    });
    var canopyMat = new THREE.MeshStandardMaterial({
      color: 0xd97706,
      emissive: 0x451a03,
      emissiveIntensity: 0.45,
      metalness: 0.92,
      roughness: 0.1
    });

    // Multi-station lofted fuselage (28 stations x 24 radial segments)
    var stations = 28;
    var segs = 24;
    var positions = [];
    var indices = [];

    for (var s = 0; s < stations; s++) {
      var u = s / (stations - 1); // 0 = nose (+3.2), 1 = tail (-2.9)
      var z = lerp(3.2, -2.9, u);

      // Fuselage width (rx) and height (ry) profile
      var rx = 0.015;
      var ryTop = 0.015;
      var ryBot = 0.012;
      var yCenter = 0.0;

      if (u < 0.22) {
        // Sharp chined nose cone
        var nu = u / 0.22;
        rx = 0.02 + Math.pow(nu, 0.78) * 0.44;
        ryTop = 0.02 + Math.pow(nu, 0.85) * 0.26;
        ryBot = 0.015 + Math.pow(nu, 0.82) * 0.18;
      } else if (u < 0.78) {
        // Mid-fuselage with dorsal spine & chined blended body
        var mu = (u - 0.22) / 0.56;
        rx = 0.46 + Math.sin(mu * Math.PI) * 0.28;
        ryTop = 0.28 + Math.sin(mu * Math.PI) * 0.12;
        ryBot = 0.20 + Math.sin(mu * Math.PI) * 0.06;
      } else {
        // Taper to serrated exhaust nozzle
        var tu = (u - 0.78) / 0.22;
        rx = lerp(0.46, 0.28, tu);
        ryTop = lerp(0.28, 0.24, tu);
        ryBot = lerp(0.20, 0.22, tu);
      }

      for (var c = 0; c < segs; c++) {
        var theta = (c / segs) * Math.PI * 2;
        var cosT = Math.cos(theta);
        var sinT = Math.sin(theta);

        // Chined cross-section: sharper lateral chines at cosT = +-1, flatter belly
        var chineFactor = Math.pow(Math.abs(cosT), 0.75) * (cosT >= 0 ? 1 : -1);
        var px = chineFactor * rx;
        var py = yCenter + (sinT >= 0 ? Math.pow(sinT, 0.82) * ryTop : -Math.pow(-sinT, 1.15) * ryBot);
        positions.push(px, py, z);
      }
    }

    for (var s = 0; s < stations - 1; s++) {
      for (var c = 0; c < segs; c++) {
        var nextC = (c + 1) % segs;
        var a = s * segs + c;
        var b = s * segs + nextC;
        var cIdx = (s + 1) * segs + nextC;
        var d = (s + 1) * segs + c;
        indices.push(a, d, b);
        indices.push(b, d, cIdx);
      }
    }

    var fuseGeo = new THREE.BufferGeometry();
    fuseGeo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    fuseGeo.setIndex(indices);
    fuseGeo.computeVertexNormals();
    var fuseMesh = new THREE.Mesh(fuseGeo, ramMat);
    fuseMesh.castShadow = true;
    fuseMesh.receiveShadow = true;
    group.add(fuseMesh);

    // Side-mounted DSI (Diverterless Supersonic Intakes)
    for (var side = -1; side <= 1; side += 2) {
      var dsi = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.24, 0.88), darkRamMat);
      dsi.position.set(side * 0.48, -0.02, 0.95);
      dsi.rotation.y = side * -0.14;
      dsi.castShadow = true;
      group.add(dsi);

      var dsiBump = new THREE.Mesh(new THREE.SphereGeometry(0.11, 10, 10), ramMat);
      dsiBump.scale.set(0.7, 0.8, 1.5);
      dsiBump.position.set(side * 0.42, -0.02, 1.38);
      group.add(dsiBump);
    }

    // Sculpted Golden-Tinted Bubble Canopy
    var canopyGeo = new THREE.SphereGeometry(0.24, 20, 14);
    canopyGeo.scale(0.88, 0.72, 2.85);
    var canopy = new THREE.Mesh(canopyGeo, canopyMat);
    canopy.position.set(0, 0.24, 1.45);
    canopy.castShadow = true;
    group.add(canopy);

    // Swept Trapezoidal Main Wings
    var wingShape = new THREE.Shape();
    wingShape.moveTo(0.42, 0.65);
    wingShape.lineTo(2.45, -0.58);
    wingShape.lineTo(2.45, -1.05);
    wingShape.lineTo(0.45, -1.18);
    wingShape.lineTo(-0.45, -1.18);
    wingShape.lineTo(-2.45, -1.05);
    wingShape.lineTo(-2.45, -0.58);
    wingShape.lineTo(-0.42, 0.65);
    wingShape.closePath();

    var wingGeo = new THREE.ExtrudeGeometry(wingShape, {
      depth: 0.06,
      bevelEnabled: true,
      bevelThickness: 0.015,
      bevelSize: 0.02,
      bevelSegments: 2
    });
    wingGeo.rotateX(Math.PI * 0.5);
    var mainWings = new THREE.Mesh(wingGeo, ramMat);
    mainWings.position.set(0, 0.01, -0.15);
    mainWings.castShadow = true;
    mainWings.receiveShadow = true;
    group.add(mainWings);

    // USAF Roundel markings on upper wings
    if (roundelTex) {
      var rMat = new THREE.MeshBasicMaterial({ map: roundelTex, transparent: true });
      var rL = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.28), rMat);
      rL.rotation.x = -Math.PI * 0.5;
      rL.position.set(-1.35, 0.045, -0.68);
      var rR = new THREE.Mesh(new THREE.PlaneGeometry(0.55, 0.28), rMat);
      rR.rotation.x = -Math.PI * 0.5;
      rR.position.set(1.35, 0.045, -0.68);
      group.add(rL, rR);
    }

    // Horizontal Tailplanes
    var tailShape = new THREE.Shape();
    tailShape.moveTo(0.28, 0.15);
    tailShape.lineTo(1.22, -0.45);
    tailShape.lineTo(1.22, -0.75);
    tailShape.lineTo(0.28, -0.68);
    tailShape.lineTo(-0.28, -0.68);
    tailShape.lineTo(-1.22, -0.75);
    tailShape.lineTo(-1.22, -0.45);
    tailShape.lineTo(-0.28, 0.15);
    tailShape.closePath();
    var hTailGeo = new THREE.ExtrudeGeometry(tailShape, { depth: 0.045, bevelEnabled: false });
    hTailGeo.rotateX(Math.PI * 0.5);
    var hTail = new THREE.Mesh(hTailGeo, darkRamMat);
    hTail.position.set(0, 0.02, -2.05);
    hTail.castShadow = true;
    group.add(hTail);

    // Canted Twin Vertical V-Tails
    var vTailShape = new THREE.Shape();
    vTailShape.moveTo(0, 0);
    vTailShape.lineTo(0.95, 0);
    vTailShape.lineTo(0.75, 0.72);
    vTailShape.lineTo(0.32, 0.72);
    vTailShape.closePath();
    var vTailGeo = new THREE.ExtrudeGeometry(vTailShape, { depth: 0.045, bevelEnabled: false });
    vTailGeo.rotateY(Math.PI * 0.5);

    var vTailL = new THREE.Mesh(vTailGeo, darkRamMat);
    vTailL.position.set(-0.34, 0.15, -1.78);
    vTailL.rotation.z = 0.36;
    vTailL.castShadow = true;

    var vTailR = new THREE.Mesh(vTailGeo, darkRamMat);
    vTailR.position.set(0.34, 0.15, -1.78);
    vTailR.rotation.z = -0.36;
    vTailR.castShadow = true;
    group.add(vTailL, vTailR);

    // Serrated Exhaust Nozzle + Afterburner Plume
    var nozzleMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.88, roughness: 0.25 });
    var nozzle = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.28, 0.35, 14), nozzleMat);
    nozzle.rotation.x = Math.PI * 0.5;
    nozzle.position.set(0, 0, -2.95);
    group.add(nozzle);

    var burnerCone = new THREE.Mesh(
      new THREE.ConeGeometry(0.22, 1.35, 16),
      new THREE.MeshBasicMaterial({
        color: 0xf97316,
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    burnerCone.rotation.x = -Math.PI * 0.5;
    burnerCone.position.set(0, 0, -3.72);
    group.add(burnerCone);

    var burnerSprite = new THREE.Sprite(
      new THREE.SpriteMaterial({
        map: glowTex,
        color: 0x38bdf8,
        transparent: true,
        opacity: 0.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      })
    );
    burnerSprite.position.set(0, 0, -3.2);
    burnerSprite.scale.set(1.3, 1.3, 1);
    group.add(burnerSprite);

    // Detailed Tricycle Landing Gear (struts + doors + rubber tires)
    var gearGroup = new THREE.Group();
    var strutMat = new THREE.MeshStandardMaterial({ color: 0xe2e8f0, metalness: 0.85, roughness: 0.25 });
    var tireMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.9 });
    var gearSpecs = [
      { x: 0, z: 1.65, h: 0.56, r: 0.13 },
      { x: -0.78, z: -0.55, h: 0.54, r: 0.16 },
      { x: 0.78, z: -0.55, h: 0.54, r: 0.16 }
    ];
    for (var gi = 0; gi < gearSpecs.length; gi++) {
      var gs = gearSpecs[gi];
      var strut = new THREE.Mesh(new THREE.CylinderGeometry(0.04, 0.045, gs.h, 10), strutMat);
      strut.position.set(gs.x, -0.2 - gs.h * 0.5, gs.z);
      strut.castShadow = true;

      var tire = new THREE.Mesh(new THREE.CylinderGeometry(gs.r, gs.r, 0.1, 16), tireMat);
      tire.rotation.z = Math.PI * 0.5;
      tire.position.set(gs.x, -0.2 - gs.h, gs.z);
      tire.castShadow = true;

      var door = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.32, 0.28), ramMat);
      door.position.set(gs.x + (gs.x >= 0 ? 0.12 : -0.12), -0.34, gs.z);
      gearGroup.add(strut, tire, door);
    }
    group.add(gearGroup);

    group.userData = {
      gearGroup: gearGroup,
      burnerCone: burnerCone,
      burnerSprite: burnerSprite
    };
    return group;
  }

  // Real 42U AWS GovCloud Server Rack (Deep charcoal-black #0F172A + Amazon Orange #F59E0B & Cyan #0EA5E9 trim)
  function build42URack(THREE, badgeTex, trimColor) {
    var g = new THREE.Group();
    var cabinetMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.72, roughness: 0.32 });
    var bladeMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, metalness: 0.6, roughness: 0.38 });
    var trimMat = new THREE.MeshBasicMaterial({ color: trimColor || 0xf59e0b });

    var shell = new THREE.Mesh(new THREE.BoxGeometry(1.1, 2.5, 1.1), cabinetMat);
    shell.position.y = 1.25;
    shell.castShadow = true;
    shell.receiveShadow = true;
    g.add(shell);

    // Side vertical trim bars
    var trimL = new THREE.Mesh(new THREE.BoxGeometry(0.04, 2.46, 0.04), trimMat);
    trimL.position.set(-0.54, 1.25, 0.56);
    var trimR = new THREE.Mesh(new THREE.BoxGeometry(0.04, 2.46, 0.04), trimMat);
    trimR.position.set(0.54, 1.25, 0.56);
    g.add(trimL, trimR);

    var blades = [];
    var ledGeo = new THREE.BoxGeometry(0.06, 0.03, 0.02);
    for (var b = 0; b < 14; b++) {
      var by = 0.25 + b * 0.155;
      var blade = new THREE.Mesh(new THREE.BoxGeometry(0.96, 0.12, 1.14), bladeMat);
      blade.position.y = by;
      g.add(blade);

      var ledMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
      var led = new THREE.Mesh(ledGeo, ledMat);
      led.position.set(-0.36, by, 0.58);
      g.add(led);
      blades.push({ blade: blade, ledMat: ledMat, idx: b });
    }

    if (badgeTex) {
      var sign = new THREE.Mesh(new THREE.PlaneGeometry(0.96, 0.24), new THREE.MeshBasicMaterial({ map: badgeTex }));
      sign.position.set(0, 2.38, 0.57);
      g.add(sign);
    }

    g.userData.blades = blades;
    return g;
  }

  window.CloudOneStage = function CloudOneStage(props) {
    var containerRef = React.useRef(null);
    var stateRef = React.useRef(null);

    var rawSec = 0;
    if (props) {
      if (props.sec !== undefined) rawSec = props.sec;
      else if (props.time !== undefined) rawSec = props.time;
      else if (props.t !== undefined) rawSec = props.t;
      else if (props.timeSec !== undefined) rawSec = props.timeSec;
    }
    var tClamped = clamp(Number(rawSec) || 0, 0, 90);

    React.useEffect(function () {
      var container = containerRef.current;
      if (!container || typeof THREE === 'undefined') return;

      var width = container.clientWidth || 1080;
      var height = container.clientHeight || 1920;

      var renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
      renderer.setSize(width, height, false);
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.0;
      renderer.outputColorSpace = THREE.SRGBColorSpace;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;
      renderer.domElement.style.width = '100%';
      renderer.domElement.style.height = '100%';
      renderer.domElement.style.display = 'block';
      container.innerHTML = '';
      container.appendChild(renderer.domElement);

      var scene = new THREE.Scene();
      scene.background = new THREE.Color(0x93c5fd);
      scene.fog = new THREE.FogExp2(0xbfdbfe, 0.0025);

      var camera = new THREE.PerspectiveCamera(58, width / height, 0.1, 240);

      // Balanced Real-World Daylight Lighting (NO chalky white washout)
      var hemiLight = new THREE.HemisphereLight(0xbae6fd, 0x475569, 0.85);
      scene.add(hemiLight);

      var sunLight = new THREE.DirectionalLight(0xfffbeb, 1.55);
      sunLight.position.set(14, 24, 16);
      sunLight.castShadow = true;
      sunLight.shadow.mapSize.width = 2048;
      sunLight.shadow.mapSize.height = 2048;
      sunLight.shadow.camera.near = 1;
      sunLight.shadow.camera.far = 80;
      sunLight.shadow.camera.left = -18;
      sunLight.shadow.camera.right = 18;
      sunLight.shadow.camera.top = 18;
      sunLight.shadow.camera.bottom = -18;
      scene.add(sunLight);

      // Shared LinearFilter textures
      var glowTex = createGlowTexture(THREE, 'rgba(255,255,255,1)', 'rgba(56,189,248,0.65)', 128);
      var skyTex = createDaySkyTexture(THREE);
      var roundelTex = createRoundelTexture(THREE);
      var runwayTex = createDayRunwayTexture(THREE);
      var floorTileTex = createBrightFloorTexture(THREE);
      var awsBadgeTex = createSignTexture(THREE, 'AWS GOVCLOUD', '#0f172a', '#ff9900', '#ffffff');
      var awsEndWallTex = createSignTexture(THREE, 'AWS GOVCLOUD // USAF CLOUD ONE', '#091526', '#f59e0b', '#f8fafc');
      var usafHangarTex = createSignTexture(THREE, 'USAF // AIR FORCE', '#334155', '#facc15', '#f8fafc');
      var warRoomSignTex = createSignTexture(THREE, 'USCYBERCOM // CLOUD ONE', '#0f172a', '#0284c7', '#e0f2fe');
      var dgxSignTex = createSignTexture(THREE, 'NVIDIA DGX // CYBER AI', '#0f172a', '#10b981', '#a7f3d0');
      var usafSealTex = createCircularSealTexture(THREE, 'U.S. AIR', 'FORCE', '#f59e0b', '#38bdf8');
      var cyberSealTex = createCircularSealTexture(THREE, 'USCYBER', 'COMMAND', '#00e5ff', '#f59e0b');
      var wallMapTex = createWallMapTexture(THREE, 'GLOBAL THREAT MAP // NORAD', true);
      var wallGraphTex = createWallMapTexture(THREE, 'LIVE PACKET GRAPH // EAST-WEST', false);

      // =========================================================================
      // SET 1 (x = 0): DAYTIME USAF AIRBASE FLIGHTLINE (S01 & S18)
      // =========================================================================
      var setAirbase = new THREE.Group();
      scene.add(setAirbase);

      // Clear blue sky dome
      var skyDome = new THREE.Mesh(
        new THREE.SphereGeometry(95, 32, 20),
        new THREE.MeshBasicMaterial({ map: skyTex, side: THREE.BackSide, fog: false })
      );
      setAirbase.add(skyDome);

      var runway = new THREE.Mesh(
        new THREE.PlaneGeometry(16, 80),
        new THREE.MeshStandardMaterial({ map: runwayTex, roughness: 0.82 })
      );
      runway.rotation.x = -Math.PI * 0.5;
      runway.receiveShadow = true;
      setAirbase.add(runway);

      var tarmac = new THREE.Mesh(
        new THREE.PlaneGeometry(120, 120),
        new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.92 })
      );
      tarmac.rotation.x = -Math.PI * 0.5;
      tarmac.position.y = -0.02;
      tarmac.receiveShadow = true;
      setAirbase.add(tarmac);

      // Tan/steel military hangars with ribbed bay doors, roof floodlights & USAF stencil logo
      var hangarMat = new THREE.MeshStandardMaterial({ color: 0x78716c, metalness: 0.25, roughness: 0.65 });
      var hangarRoofMat = new THREE.MeshStandardMaterial({ color: 0x475569, metalness: 0.45, roughness: 0.5 });
      var bayInteriorMat = new THREE.MeshStandardMaterial({ color: 0x1e293b, roughness: 0.9 });
      for (var hi = -1; hi <= 1; hi += 2) {
        var hx = hi * 14;
        var hBody = new THREE.Mesh(new THREE.BoxGeometry(10, 4.4, 12), hangarMat);
        hBody.position.set(hx, 2.2, -10);
        hBody.castShadow = true;
        hBody.receiveShadow = true;
        var hRoof = new THREE.Mesh(new THREE.BoxGeometry(10.4, 0.35, 12.4), hangarRoofMat);
        hRoof.position.set(hx, 4.55, -10);
        var hBay = new THREE.Mesh(new THREE.BoxGeometry(6.8, 3.2, 0.2), bayInteriorMat);
        hBay.position.set(hx, 1.6, -3.92);
        var hSign = new THREE.Mesh(new THREE.PlaneGeometry(5.6, 1.0), new THREE.MeshBasicMaterial({ map: usafHangarTex }));
        hSign.position.set(hx, 3.85, -3.9);
        setAirbase.add(hBody, hRoof, hBay, hSign);

        // Roof floodlights
        for (var fl = -1; fl <= 1; fl++) {
          var bulb = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.14, 0.14), new THREE.MeshBasicMaterial({ color: 0xfef08a }));
          bulb.position.set(hx + fl * 3.0, 4.35, -3.8);
          setAirbase.add(bulb);
        }
      }

      // ATC Control Tower with angled green-tinted glass cab & spinning radar dish
      var atcTower = new THREE.Group();
      atcTower.position.set(-10.5, 0, -2.5);
      var atcShaft = new THREE.Mesh(new THREE.BoxGeometry(1.6, 5.2, 1.6), new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.6 }));
      atcShaft.position.y = 2.6;
      var atcCab = new THREE.Mesh(
        new THREE.CylinderGeometry(1.45, 1.1, 1.2, 8),
        new THREE.MeshStandardMaterial({ color: 0x10b981, transparent: true, opacity: 0.65, metalness: 0.7, roughness: 0.15 })
      );
      atcCab.position.y = 5.7;
      var atcRoof = new THREE.Mesh(new THREE.CylinderGeometry(1.55, 1.55, 0.22, 8), hangarRoofMat);
      atcRoof.position.y = 6.4;
      atcTower.add(atcShaft, atcCab, atcRoof);
      setAirbase.add(atcTower);

      // Red-and-white striped Airbase Radar Tower
      var radarTower = new THREE.Group();
      radarTower.position.set(9.8, 0, -4);
      var redTowerMat = new THREE.MeshStandardMaterial({ color: 0xdc2626, roughness: 0.5 });
      var whiteTowerMat = new THREE.MeshStandardMaterial({ color: 0xf8fafc, roughness: 0.5 });
      for (var seg = 0; seg < 4; seg++) {
        var tSeg = new THREE.Mesh(
          new THREE.CylinderGeometry(0.95 - seg * 0.12, 1.07 - seg * 0.12, 1.5, 6),
          seg % 2 === 0 ? redTowerMat : whiteTowerMat
        );
        tSeg.position.y = 0.75 + seg * 1.5;
        tSeg.castShadow = true;
        radarTower.add(tSeg);
      }
      var towerDish = new THREE.Mesh(
        new THREE.BoxGeometry(2.4, 0.8, 0.25),
        new THREE.MeshStandardMaterial({ color: 0xf8fafc, metalness: 0.4 })
      );
      towerDish.position.y = 6.3;
      radarTower.add(towerDish);
      setAirbase.add(radarTower);

      // Ground Activity: 2nd F-35A parked in background + Fuel/GPU Ground Support Cart
      var f35Jet2 = buildLoftedF35A(THREE, glowTex, roundelTex);
      f35Jet2.position.set(-7.5, 0.76, -12.0);
      f35Jet2.rotation.y = 0.45;
      setAirbase.add(f35Jet2);

      var gpuCart = new THREE.Group();
      gpuCart.position.set(4.5, 0.42, -3.5);
      var cartBody = new THREE.Mesh(new THREE.BoxGeometry(1.2, 0.7, 1.9), new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.45 }));
      var cartStripe = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.14, 1.92), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
      gpuCart.add(cartBody, cartStripe);
      setAirbase.add(gpuCart);

      // Runway Edge Light Stanchions
      var stanchionMat = new THREE.MeshStandardMaterial({ color: 0x475569 });
      var edgeBulbMat = new THREE.MeshBasicMaterial({ color: 0x38bdf8 });
      for (var eli = -4; eli <= 4; eli++) {
        for (var es = -1; es <= 1; es += 2) {
          var post = new THREE.Mesh(new THREE.CylinderGeometry(0.05, 0.06, 0.35, 6), stanchionMat);
          post.position.set(es * 7.8, 0.18, eli * 6.0);
          var eBulb = new THREE.Mesh(new THREE.SphereGeometry(0.11, 8, 8), edgeBulbMat);
          eBulb.position.set(es * 7.8, 0.38, eli * 6.0);
          setAirbase.add(post, eBulb);
        }
      }

      // Realistic Lofted F-35A Lightning II
      var f35Jet = buildLoftedF35A(THREE, glowTex, roundelTex);
      setAirbase.add(f35Jet);

      // =========================================================================
      // SET 2 (x = 80): BRIGHT CLEAN AWS GOVCLOUD DATA CENTER HALL (S02, S05, S14, S17)
      // =========================================================================
      var setDatacenter = new THREE.Group();
      setDatacenter.position.set(80, 0, 0);
      scene.add(setDatacenter);

      var dcFloor = new THREE.Mesh(
        new THREE.PlaneGeometry(24, 28),
        new THREE.MeshStandardMaterial({ map: floorTileTex, roughness: 0.38, metalness: 0.15 })
      );
      dcFloor.rotation.x = -Math.PI * 0.5;
      dcFloor.receiveShadow = true;
      setDatacenter.add(dcFloor);

      var cleanWallMat = new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.75 });
      var dcBackWall = new THREE.Mesh(new THREE.BoxGeometry(24, 6, 0.3), cleanWallMat);
      dcBackWall.position.set(0, 3, -10);
      setDatacenter.add(dcBackWall);

      // Glowing backlit end-wall logo: AWS GOVCLOUD // USAF CLOUD ONE
      var dcEndLogo = new THREE.Mesh(new THREE.PlaneGeometry(4.2, 1.05), new THREE.MeshBasicMaterial({ map: awsEndWallTex }));
      dcEndLogo.position.set(0, 2.75, -9.8);
      setDatacenter.add(dcEndLogo);

      // Clean data center ceiling so no sky/LED strips poke out above the hall
      var dcCeiling = new THREE.Mesh(
        new THREE.PlaneGeometry(12, 22),
        new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.9 })
      );
      dcCeiling.rotation.x = Math.PI * 0.5;
      dcCeiling.position.set(0, 3.68, 0);
      setDatacenter.add(dcCeiling);

      // Overhead scrolling status monitor tucked cleanly near front aisle
      var dcOverheadMon = createMonitorScreen(THREE, 1.5, 0.7);
      dcOverheadMon.group.position.set(0, 3.32, 1.8);
      setDatacenter.add(dcOverheadMon.group);

      // Bright white overhead LED strip fixtures
      var ledStripMat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      for (var lsi = -2; lsi <= 2; lsi++) {
        var strip = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.08, 3.2), ledStripMat);
        strip.position.set(0, 3.6, lsi * 3.8);
        setDatacenter.add(strip);
      }

      // Overhead yellow & aqua fiber trays + animated glowing fiber-optic data packets
      var yellowTrayMat = new THREE.MeshStandardMaterial({ color: 0xf59e0b, roughness: 0.4 });
      var aquaTrayMat = new THREE.MeshStandardMaterial({ color: 0x0ea5e9, roughness: 0.4 });
      var dcPackets = [];
      for (var ti = -1; ti <= 1; ti += 2) {
        var yTray = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.12, 16), yellowTrayMat);
        yTray.position.set(ti * 2.2, 3.1, 0);
        var aTray = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.1, 16), aquaTrayMat);
        aTray.position.set(ti * 2.7, 2.95, 0);
        setDatacenter.add(yTray, aTray);

        for (var pi = 0; pi < 3; pi++) {
          var pkt = new THREE.Mesh(
            new THREE.BoxGeometry(0.14, 0.08, 0.35),
            new THREE.MeshBasicMaterial({ color: ti === -1 ? 0x38bdf8 : 0xfacc15 })
          );
          setDatacenter.add(pkt);
          dcPackets.push({ mesh: pkt, x: ti * 2.2, y: 3.18, phase: pi / 3 + (ti === 1 ? 0.15 : 0) });
        }
      }

      // Rows of clean 42U AWS Racks with Amazon Orange & Cyan trim
      var awsRacks = [];
      for (var side = -1; side <= 1; side += 2) {
        for (var rIdx = 0; rIdx < 4; rIdx++) {
          var rack = build42URack(THREE, awsBadgeTex, rIdx % 2 === 0 ? 0xf59e0b : 0x0ea5e9);
          rack.position.set(side * 2.2, 0, -4.5 + rIdx * 2.4);
          rack.rotation.y = side === -1 ? Math.PI * 0.5 : -Math.PI * 0.5;
          setDatacenter.add(rack);
          awsRacks.push(rack);
        }
      }

      // Glass Hot-Aisle Containment Doors slid OPEN (x = +-1.65) so center aisle is unobstructed
      var glassDoorMat = new THREE.MeshStandardMaterial({ color: 0x7dd3fc, transparent: true, opacity: 0.22, roughness: 0.1 });
      var alumMat = new THREE.MeshStandardMaterial({ color: 0xcbd5e1, metalness: 0.85, roughness: 0.25 });
      for (var ds = -1; ds <= 1; ds += 2) {
        var gDoor = new THREE.Mesh(new THREE.BoxGeometry(1.4, 2.6, 0.06), glassDoorMat);
        gDoor.position.set(ds * 1.65, 1.3, 4.2);
        var gFrame = new THREE.Mesh(new THREE.BoxGeometry(0.08, 2.6, 0.1), alumMat);
        gFrame.position.set(ds * 0.95, 1.3, 4.2);
        setDatacenter.add(gDoor, gFrame);
      }
      var doorHeader = new THREE.Mesh(new THREE.BoxGeometry(4.8, 0.12, 0.14), alumMat);
      doorHeader.position.set(0, 2.64, 4.2);
      setDatacenter.add(doorHeader);

      // AWS Data Center Tech standing with lanyard & tablet squarely between his hands
      var awsTech = buildHumanCharacter(THREE, { seated: false, lanyard: true, shirt: 0x0284c7, pants: 0x1e293b });
      awsTech.position.set(-0.4, 0, 1.2);
      awsTech.rotation.y = 0.35;
      var tablet = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.025, 0.22), new THREE.MeshBasicMaterial({ color: 0x38bdf8 }));
      tablet.position.set(0, 1.30, 0.42);
      tablet.rotation.x = 0.45;
      awsTech.add(tablet);
      setDatacenter.add(awsTech);

      var dcLight = new THREE.PointLight(0xffffff, 1.4, 22);
      dcLight.position.set(0, 3.5, 0);
      var dcRimLight = new THREE.PointLight(0x38bdf8, 1.4, 16);
      dcRimLight.position.set(0, 2.4, -7.0);
      setDatacenter.add(dcLight, dcRimLight);

      // =========================================================================
      // SET 3 (x = 160): BRIGHT USAF CLOUD ENGINEER WORKSTATION (S03, S07, S15)
      // =========================================================================
      var setWorkstation = new THREE.Group();
      setWorkstation.position.set(160, 0, 0);
      scene.add(setWorkstation);

      var officeFloor = new THREE.Mesh(
        new THREE.PlaneGeometry(14, 14),
        new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.85 })
      );
      officeFloor.rotation.x = -Math.PI * 0.5;
      officeFloor.receiveShadow = true;
      setWorkstation.add(officeFloor);

      var officeWall = new THREE.Mesh(new THREE.BoxGeometry(14, 5, 0.3), cleanWallMat);
      officeWall.position.set(0, 2.5, -3);
      setWorkstation.add(officeWall);

      var deskMat = new THREE.MeshStandardMaterial({ color: 0x7c2d12, roughness: 0.55 });
      var engDesk = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.08, 1.1), deskMat);
      engDesk.position.set(0, 0.74, 0);
      setWorkstation.add(engDesk);

      var engChair = buildOfficeChair(THREE, 0x1d4ed8);
      engChair.position.set(0, 0, 0.85);
      engChair.rotation.y = Math.PI;
      setWorkstation.add(engChair);

      var engMonL = createMonitorScreen(THREE, 0.95, 0.56);
      engMonL.group.position.set(-0.52, 1.16, -0.25);
      engMonL.group.rotation.y = 0.18;
      var engMonR = createMonitorScreen(THREE, 0.95, 0.56);
      engMonR.group.position.set(0.52, 1.16, -0.25);
      engMonR.group.rotation.y = -0.18;
      setWorkstation.add(engMonL.group, engMonR.group);

      var kbd = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.03, 0.16), new THREE.MeshStandardMaterial({ color: 0x334155 }));
      kbd.position.set(0, 0.79, 0.2);
      var mug = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.045, 0.11, 12), new THREE.MeshStandardMaterial({ color: 0x0284c7 }));
      mug.position.set(0.72, 0.83, 0.22);
      setWorkstation.add(kbd, mug);

      var usafEng = buildHumanCharacter(THREE, { seated: true, lanyard: true, shirt: 0x1d4ed8, pants: 0x334155 });
      usafEng.position.set(0, 0, 0.82);
      usafEng.rotation.y = Math.PI;
      setWorkstation.add(usafEng);

      addDeskProps(THREE, setWorkstation, 0.78, 0x00e5ff);
      var engWallMap = new THREE.Mesh(new THREE.PlaneGeometry(2.4, 1.35), new THREE.MeshBasicMaterial({ map: wallMapTex }));
      engWallMap.position.set(0, 2.45, -2.8);
      setWorkstation.add(engWallMap);

      var engLight = new THREE.PointLight(0xffffff, 1.5, 12);
      engLight.position.set(0, 2.6, 0.8);
      var engRim = new THREE.PointLight(0x38bdf8, 1.3, 10);
      engRim.position.set(-2.0, 1.8, -1.5);
      setWorkstation.add(engLight, engRim);

      // =========================================================================
      // SET 4 (x = 240): WELL-LIT HACKER DESK (S04 — clear daylight/desk-lamp fill)
      // =========================================================================
      var setHacker = new THREE.Group();
      setHacker.position.set(240, 0, 0);
      scene.add(setHacker);

      var hackFloor = new THREE.Mesh(
        new THREE.PlaneGeometry(12, 12),
        new THREE.MeshStandardMaterial({ color: 0x475569, roughness: 0.85 })
      );
      hackFloor.rotation.x = -Math.PI * 0.5;
      setHacker.add(hackFloor);

      var hackWall = new THREE.Mesh(
        new THREE.BoxGeometry(12, 5, 0.3),
        new THREE.MeshStandardMaterial({ color: 0x334155, roughness: 0.8 })
      );
      hackWall.position.set(0, 2.5, -3);
      setHacker.add(hackWall);

      var hackDesk = new THREE.Mesh(
        new THREE.BoxGeometry(2.2, 0.08, 1.05),
        new THREE.MeshStandardMaterial({ color: 0x92400e, roughness: 0.55 })
      );
      hackDesk.position.set(0, 0.74, 0);
      setHacker.add(hackDesk);

      var hackChair = buildOfficeChair(THREE, 0x991b1b);
      hackChair.position.set(0, 0, 0.85);
      hackChair.rotation.y = Math.PI;
      setHacker.add(hackChair);

      var hackMonL = createMonitorScreen(THREE, 0.95, 0.56);
      hackMonL.group.position.set(-0.52, 1.16, -0.24);
      hackMonL.group.rotation.y = 0.22;
      var hackMonR = createMonitorScreen(THREE, 0.95, 0.56);
      hackMonR.group.position.set(0.52, 1.16, -0.24);
      hackMonR.group.rotation.y = -0.22;
      setHacker.add(hackMonL.group, hackMonR.group);

      var hackKbd = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.035, 0.16), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
      hackKbd.position.set(0, 0.79, 0.2);
      var router = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.06, 0.18), new THREE.MeshStandardMaterial({ color: 0x1e293b }));
      router.position.set(-0.85, 0.81, -0.15);
      setHacker.add(hackKbd, router);

      var lampLight = new THREE.PointLight(0xfef3c7, 2.2, 10);
      lampLight.position.set(0.85, 1.6, 0.5);
      setHacker.add(lampLight);

      var hackerChar = buildHumanCharacter(THREE, { seated: true, hooded: true, shirt: 0x334155, pants: 0x1e293b });
      hackerChar.position.set(0, 0, 0.82);
      hackerChar.rotation.y = Math.PI;
      setHacker.add(hackerChar);

      addDeskProps(THREE, setHacker, 0.78, 0xff2244);
      var hackWallGraph = new THREE.Mesh(new THREE.PlaneGeometry(2.2, 1.25), new THREE.MeshBasicMaterial({ map: wallGraphTex }));
      hackWallGraph.position.set(0, 2.4, -2.8);
      var hackRim = new THREE.PointLight(0xff2244, 1.3, 9);
      hackRim.position.set(-1.5, 1.7, -1.2);
      setHacker.add(hackWallGraph, hackRim);

      // =========================================================================
      // SET 5 (x = 320): BRIGHT USAF OPS / RADAR CONTROL ROOM (S06 & S16)
      // =========================================================================
      var setOpsRoom = new THREE.Group();
      setOpsRoom.position.set(320, 0, 0);
      scene.add(setOpsRoom);

      var opsFloor = new THREE.Mesh(
        new THREE.PlaneGeometry(14, 14),
        new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.8 })
      );
      opsFloor.rotation.x = -Math.PI * 0.5;
      setOpsRoom.add(opsFloor);

      var opsWall = new THREE.Mesh(new THREE.BoxGeometry(14, 5, 0.3), cleanWallMat);
      opsWall.position.set(0, 2.5, -3);
      setOpsRoom.add(opsWall);

      var opsDesk = new THREE.Mesh(new THREE.BoxGeometry(2.8, 0.08, 1.1), deskMat);
      opsDesk.position.set(0, 0.74, 0);
      setOpsRoom.add(opsDesk);

      var opsChair = buildOfficeChair(THREE, 0x0f766e);
      opsChair.position.set(0, 0, 0.85);
      opsChair.rotation.y = Math.PI;
      setOpsRoom.add(opsChair);

      var cbc2Mon = createMonitorScreen(THREE, 1.05, 0.62);
      cbc2Mon.group.position.set(-0.58, 1.18, -0.25);
      cbc2Mon.group.rotation.y = 0.15;
      var ticmsMon = createMonitorScreen(THREE, 1.05, 0.62);
      ticmsMon.group.position.set(0.58, 1.18, -0.25);
      ticmsMon.group.rotation.y = -0.15;
      setOpsRoom.add(cbc2Mon.group, ticmsMon.group);

      var opsAnalyst = buildHumanCharacter(THREE, { seated: true, headset: true, shirt: 0x0f766e, pants: 0x334155 });
      opsAnalyst.position.set(0, 0, 0.82);
      opsAnalyst.rotation.y = Math.PI;
      setOpsRoom.add(opsAnalyst);

      addDeskProps(THREE, setOpsRoom, 0.78, 0x00f5d4);
      var opsWallMap = new THREE.Mesh(new THREE.PlaneGeometry(2.5, 1.4), new THREE.MeshBasicMaterial({ map: wallMapTex }));
      opsWallMap.position.set(0, 2.5, -2.8);
      setOpsRoom.add(opsWallMap);

      // =========================================================================
      // SET 6 (x = 400): BRIGHT USCYBERCOM SOC WAR ROOM (S08, S11, S12)
      // =========================================================================
      var setWarRoom = new THREE.Group();
      setWarRoom.position.set(400, 0, 0);
      scene.add(setWarRoom);

      var warFloor = new THREE.Mesh(
        new THREE.PlaneGeometry(18, 18),
        new THREE.MeshStandardMaterial({ color: 0x64748b, roughness: 0.8 })
      );
      warFloor.rotation.x = -Math.PI * 0.5;
      setWarRoom.add(warFloor);

      var warWall = new THREE.Mesh(new THREE.BoxGeometry(18, 6, 0.3), cleanWallMat);
      warWall.position.set(0, 3, -3.2);
      setWarRoom.add(warWall);

      var warWallSign = new THREE.Mesh(new THREE.PlaneGeometry(3.9, 0.98), new THREE.MeshBasicMaterial({ map: warRoomSignTex }));
      warWallSign.position.set(0, 2.75, -2.5);
      setWarRoom.add(warWallSign);

      // USAF & U.S. Cyber Command Circular Seals flanking main display + secondary wall screens
      var sealL = new THREE.Mesh(new THREE.CircleGeometry(0.46, 32), new THREE.MeshBasicMaterial({ map: usafSealTex, transparent: true }));
      sealL.position.set(-2.35, 2.75, -2.5);
      var sealR = new THREE.Mesh(new THREE.CircleGeometry(0.46, 32), new THREE.MeshBasicMaterial({ map: cyberSealTex, transparent: true }));
      sealR.position.set(2.35, 2.75, -2.5);
      var sideScreenL = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.3), new THREE.MeshBasicMaterial({ map: wallMapTex }));
      sideScreenL.position.set(-3.2, 1.4, -2.45);
      var sideScreenR = new THREE.Mesh(new THREE.PlaneGeometry(2.1, 1.3), new THREE.MeshBasicMaterial({ map: wallGraphTex }));
      sideScreenR.position.set(3.2, 1.4, -2.45);
      setWarRoom.add(sealL, sealR, sideScreenL, sideScreenR);

      // Overhead spotlight cones
      var spotConeMat = new THREE.MeshBasicMaterial({
        color: 0x7dd3fc,
        transparent: true,
        opacity: 0.12,
        side: THREE.DoubleSide,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      for (var sci = -1; sci <= 1; sci += 2) {
        var sCone = new THREE.Mesh(new THREE.ConeGeometry(1.4, 3.2, 16, 1, true), spotConeMat);
        sCone.position.set(sci * 1.1, 2.3, 0.2);
        setWarRoom.add(sCone);
      }

      var siemMon = createMonitorScreen(THREE, 3.8, 1.35);
      siemMon.group.position.set(0, 1.55, -2.45);
      setWarRoom.add(siemMon.group);

      var socDesk = new THREE.Mesh(new THREE.BoxGeometry(3.8, 0.08, 1.0), deskMat);
      socDesk.position.set(0, 0.74, 0.2);
      setWarRoom.add(socDesk);

      var socAnalysts = [];
      for (var ai = -1; ai <= 1; ai += 2) {
        var ch = buildOfficeChair(THREE, 0x0369a1);
        ch.position.set(ai * 0.95, 0, 1.05);
        ch.rotation.y = Math.PI;
        setWarRoom.add(ch);

        var op = buildHumanCharacter(THREE, { seated: true, headset: true, shirt: 0x0284c7, pants: 0x334155 });
        op.position.set(ai * 0.95, 0, 1.02);
        op.rotation.y = Math.PI;
        setWarRoom.add(op);
        socAnalysts.push(op);

        // Analyst keyboard + mouse
        var sKbd = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.025, 0.15), new THREE.MeshStandardMaterial({ color: 0x0f172a }));
        sKbd.position.set(ai * 0.95, 0.79, 0.35);
        setWarRoom.add(sKbd);
      }

      var cacReader = new THREE.Mesh(
        new THREE.BoxGeometry(0.24, 0.06, 0.32),
        new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.5 })
      );
      cacReader.position.set(0, 0.81, 0.35);
      var cacLedMat = new THREE.MeshBasicMaterial({ color: 0x10b981 });
      var cacLed = new THREE.Mesh(new THREE.SphereGeometry(0.035, 8, 8), cacLedMat);
      cacLed.position.set(0, 0.85, 0.25);
      var cacCard = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.015, 0.22), new THREE.MeshStandardMaterial({ color: 0xffffff }));
      cacCard.position.set(0, 0.86, 0.42);
      setWarRoom.add(cacReader, cacLed, cacCard);

      // =========================================================================
      // SET 7 (x = 480): CISCO/ARISTA 48-PORT SWITCH & NVIDIA DGX RACK (S09, S10, S13)
      // =========================================================================
      var setSwitchRoom = new THREE.Group();
      setSwitchRoom.position.set(480, 0, 0);
      scene.add(setSwitchRoom);

      var swFloor = new THREE.Mesh(
        new THREE.PlaneGeometry(16, 16),
        new THREE.MeshStandardMaterial({ map: floorTileTex, roughness: 0.4 })
      );
      swFloor.rotation.x = -Math.PI * 0.5;
      setSwitchRoom.add(swFloor);

      var swWall = new THREE.Mesh(new THREE.BoxGeometry(16, 6, 0.3), cleanWallMat);
      swWall.position.set(0, 3, -2.5);
      setSwitchRoom.add(swWall);

      var switchChassis = new THREE.Mesh(
        new THREE.BoxGeometry(3.2, 0.85, 1.2),
        new THREE.MeshStandardMaterial({ color: 0x334155, metalness: 0.7, roughness: 0.35 })
      );
      switchChassis.position.set(0, 1.25, 0);
      setSwitchRoom.add(switchChassis);

      var switchPorts = [];
      var portGeo = new THREE.BoxGeometry(0.09, 0.09, 0.04);
      for (var row = 0; row < 2; row++) {
        for (var col = 0; col < 16; col++) {
          var pMat = new THREE.MeshBasicMaterial({ color: 0x22c55e });
          var port = new THREE.Mesh(portGeo, pMat);
          port.position.set(-1.25 + col * 0.165, 1.38 - row * 0.22, 0.61);
          setSwitchRoom.add(port);
          switchPorts.push({ mesh: port, mat: pMat, idx: row * 16 + col });
        }
      }

      var swPackets = [];
      for (var ci = 0; ci < 6; ci++) {
        var cx = -1.0 + ci * 0.4;
        var cabCurve = new THREE.CatmullRomCurve3([
          new THREE.Vector3(cx, 1.38, 0.62),
          new THREE.Vector3(cx + 0.08, 0.85, 0.92),
          new THREE.Vector3(cx + 0.16, 0.4, 0.65)
        ]);
        var cabMesh = new THREE.Mesh(
          new THREE.TubeGeometry(cabCurve, 12, 0.025, 6, false),
          new THREE.MeshStandardMaterial({ color: ci % 2 === 0 ? 0xeab308 : 0x06b6d4 })
        );
        setSwitchRoom.add(cabMesh);

        var swPkt = new THREE.Mesh(
          new THREE.SphereGeometry(0.05, 8, 8),
          new THREE.MeshBasicMaterial({ color: ci % 2 === 0 ? 0xfacc15 : 0x38bdf8 })
        );
        setSwitchRoom.add(swPkt);
        swPackets.push({ mesh: swPkt, curve: cabCurve, offset: ci / 6 });
      }

      var dgxRack = build42URack(THREE, dgxSignTex, 0x10b981);
      dgxRack.position.set(3.2, 0, -0.4);
      setSwitchRoom.add(dgxRack);

      var colGreen = new THREE.Color(0x22c55e);
      var colRed = new THREE.Color(0xff2244);
      var colAmber = new THREE.Color(0xf59e0b);
      var colDark = new THREE.Color(0x0f172a);
      var colCyan = new THREE.Color(0x00e5ff);

      var CODE_ENG_UPGRADE = [
        { text: '$ terraform apply -target=cloudone_upgrade', color: '#38bdf8' },
        { text: '[+] Updating AWS/Azure/GCP control plane...', color: '#a5f3fc' },
        { text: 'kubectl rollout status deploy/cp-gateway', color: '#22c55e' },
        { text: 'WARN: legacy_iam_module v2.1 unpatched', color: '#fbbf24' },
        { text: 'Waiting for maintenance window [00:04:12]', color: '#94a3b8' },
        { text: 'SYNC_NODES: 204_TICMS_DEPOTS [OK]', color: '#22c55e' },
        { text: 'CBC2_RADAR_STREAM: NOMINAL', color: '#38bdf8' },
        { text: 'CHECKING_TLS_CERTS...', color: '#94a3b8' },
        { text: 'DEPLOYING_MIGRATION_BRIDGE', color: '#38bdf8' }
      ];

      var CODE_ENG_ALERT = [
        { text: '[!] GUARDDUTY ALERT: CONTROL_PLANE_DRIFT', color: '#ff4d6d' },
        { text: '[!] UNAUTHORIZED_ROOT_TOKEN: USAF_CP_ROOT', color: '#ff2244' },
        { text: '> PAUSING BACK-OFFICE MIGRATIONS...', color: '#fbbf24' },
        { text: '> BLOCKING APP UPDATES [LOCKDOWN]', color: '#ff6b6b' },
        { text: 'CALLING USCYBERCOM INCIDENT RESPONSE', color: '#38bdf8' },
        { text: 'REVOKING_ADMIN_PRIVILEGES --ALL', color: '#ff4d6d' },
        { text: 'ISOLATING_AWS_GOVCLOUD_BLADE_07', color: '#fbbf24' },
        { text: 'ANOMALY_SCORE: 99.8 / 100 [CRITICAL]', color: '#ff2244' },
        { text: 'SOC_ESCALATION_ACTIVE', color: '#ff4d6d' }
      ];

      var CODE_ENG_PATCH = [
        { text: '> DEPLOYING_HOTFIX_PATCH -> CVE-2026-1104', color: '#38bdf8' },
        { text: 'VERIFYING_SHA256_SIGNATURE... [OK]', color: '#22c55e' },
        { text: 'PATCH_VERIFIED [100%]', color: '#00ffaa' },
        { text: 'ZERO_TRUST_POLICY: ENFORCED', color: '#38bdf8' },
        { text: 'MICROSEGMENTATION: ALL_PORTS_SECURED', color: '#22c55e' },
        { text: 'CONTROL_PLANE_RESTORED [NOMINAL]', color: '#00ffaa' },
        { text: 'CBC2_RADAR_FEED: GREEN', color: '#22c55e' },
        { text: 'TICMS_204_DEPOTS: PROTECTED', color: '#38bdf8' },
        { text: 'MISSION_STATUS: SECURED', color: '#00ffaa' }
      ];

      var CODE_HACKER = [
        { text: '$ python3 exploit_cp.py --target cloudone', color: '#ff4d6d' },
        { text: '[*] Target: AWS GovCloud Upgrade Window', color: '#fbbf24' },
        { text: '0x4F 0x9A 0xFF [SHELLCODE INJECTED]', color: '#ff2244' },
        { text: 'STATUS: BYPASS_PERIMETER [200 OK]', color: '#22c55e' },
        { text: '{ "admin_token": "USAF_CP_ROOT" }', color: '#fbbf24' },
        { text: 'ESCALATE_PRIVILEGE -> UNIVERSAL_REMOTE', color: '#ff4d6d' },
        { text: 'EXFIL: CBC2 + TICMS_204_DEPOTS', color: '#ff2244' },
        { text: 'SSH_TUNNEL: 10.240.0.1:443 [OPEN]', color: '#38bdf8' },
        { text: 'LATERAL_SCAN: 192.168.10.0/24', color: '#ff6b6b' }
      ];

      var CODE_SIEM = [
        { text: 'USCYBERCOM // AUTONOMOUS CYBER AI SOC', color: '#00e5ff' },
        { text: '[!] EAST-WEST_PROBING_DETECTED (<30s)', color: '#fbbf24' },
        { text: '> ZERO_TRUST: REJECT_FORGED_TOKEN', color: '#ff4d6d' },
        { text: '> MICROSEG: SHUTDOWN_LATERAL_PORTS', color: '#00f5d4' },
        { text: 'QUARANTINE: AWS_BLADE_07 [ISOLATED]', color: '#22c55e' },
        { text: 'BLAST_RADIUS: 1_CONTAINER / 0_SPREAD', color: '#00ffaa' },
        { text: 'CAC_HARDWARE_AUTH: VERIFIED', color: '#38bdf8' },
        { text: 'NVIDIA_DGX_INFERENCE: 0.4ms LATENCY', color: '#00f5d4' },
        { text: 'DEFENSE_POSTURE: ASSUME_BREACH', color: '#22c55e' }
      ];

      function animateHuman(charObj, t, mode) {
        var u = charObj.userData;
        if (mode === 'typing') {
          u.torso.rotation.x = 0.12;
          u.head.rotation.x = 0.15;
          u.head.rotation.y = Math.sin(t * 1.4) * 0.18;
          u.armL.shoulder.rotation.x = -0.85;
          u.armR.shoulder.rotation.x = -0.85;
          u.armL.elbow.rotation.x = -0.8 + Math.sin(t * 18.0) * 0.14;
          u.armR.elbow.rotation.x = -0.8 + Math.cos(t * 19.5) * 0.14;
        } else if (mode === 'alarm') {
          u.torso.rotation.x = -0.22;
          u.head.rotation.x = -0.1;
          u.head.rotation.y = Math.sin(t * 3.0) * 0.12;
          u.armL.shoulder.rotation.x = -0.45;
          u.armR.shoulder.rotation.x = -0.45;
          u.armL.elbow.rotation.x = -1.1;
          u.armR.elbow.rotation.x = -1.1;
        } else if (mode === 'standing_tablet') {
          u.torso.rotation.x = 0.05;
          u.head.rotation.x = 0.25 + Math.sin(t * 1.1) * 0.08;
          u.armL.shoulder.rotation.x = -0.75;
          u.armR.shoulder.rotation.x = -0.75;
          u.armL.elbow.rotation.x = -0.9;
          u.armR.elbow.rotation.x = -0.9;
        }
      }

      function renderAt(t) {
        var sceneIdx = clamp(Math.floor(t / 5.0), 0, 17);
        var localT = (t - sceneIdx * 5.0) / 5.0;
        var ease = localT * localT * (3 - 2 * localT);

        setAirbase.visible = sceneIdx === 0 || sceneIdx === 17;
        setDatacenter.visible = sceneIdx === 1 || sceneIdx === 4 || sceneIdx === 13 || sceneIdx === 16;
        setWorkstation.visible = sceneIdx === 2 || sceneIdx === 6 || sceneIdx === 14;
        setHacker.visible = sceneIdx === 3;
        setOpsRoom.visible = sceneIdx === 5 || sceneIdx === 15;
        setWarRoom.visible = sceneIdx === 7 || sceneIdx === 10 || sceneIdx === 11;
        setSwitchRoom.visible = sceneIdx === 8 || sceneIdx === 9 || sceneIdx === 12;

        // S01 (0-5s) & S18 (85-90s): Daytime USAF Airbase Flightline + Lofted F-35A (Zoomed-out 1.55x)
        if (setAirbase.visible) {
          towerDish.rotation.y = t * 1.1;
          f35Jet.userData.gearGroup.visible = sceneIdx === 0;
          f35Jet.userData.burnerCone.material.opacity = sceneIdx === 17 ? 0.85 : 0.0;
          f35Jet.userData.burnerSprite.material.opacity = sceneIdx === 17 ? 0.95 : 0.0;

          if (sceneIdx === 0) {
            f35Jet.position.set(0, 0.76, -1.4 + ease * 2.8);
            f35Jet.rotation.set(0, 0, 0);
            camera.position.set(lerp(12.2, 9.8, ease), lerp(4.6, 5.2, ease), lerp(15.2, 12.6, ease));
            camera.lookAt(0, 1.2, -0.5);
          } else {
            f35Jet.position.set(0, 1.4 + ease * 4.5, -3.5 + ease * 8.5);
            f35Jet.rotation.set(-0.24, 0, 0.14 * ease);
            camera.position.set(lerp(-11.8, -13.6, ease), lerp(4.6, 6.8, ease), lerp(14.8, 11.2, ease));
            camera.lookAt(f35Jet.position.x, f35Jet.position.y, f35Jet.position.z);
          }
        }

        // S02, S05, S14, S17: AWS GovCloud Data Center Hall (Zoomed-out 1.5x)
        if (setDatacenter.visible) {
          animateHuman(awsTech, t, 'standing_tablet');
          awsTech.visible = sceneIdx === 1 || sceneIdx === 16;
          drawCodeMonitor(dcOverheadMon, 'AWS GOVCLOUD // AISLE_TELEMETRY', CODE_SIEM, t, '#f59e0b');
          for (var dpi = 0; dpi < dcPackets.length; dpi++) {
            var dp = dcPackets[dpi];
            dp.mesh.position.set(dp.x, dp.y, lerp(-7.5, 7.5, (t * 0.45 + dp.phase) % 1.0));
          }

          for (var ri = 0; ri < awsRacks.length; ri++) {
            var blades = awsRacks[ri].userData.blades;
            for (var bli = 0; bli < blades.length; bli++) {
              var bl = blades[bli];
              var isTargetBlade = ri === 1 && bli === 7;
              if (isTargetBlade && (sceneIdx === 4 || sceneIdx === 13)) {
                bl.ledMat.color.copy(colRed);
              } else {
                var blink = Math.sin(t * 7.0 + ri * 2.1 + bli * 1.3) > -0.3;
                bl.ledMat.color.copy(blink ? colGreen : colAmber);
              }
            }
          }

          if (sceneIdx === 1) {
            camera.position.set(80 + lerp(-1.2, 1.2, ease), 2.1, lerp(9.4, 7.2, ease));
            camera.lookAt(80, 1.3, -1.2);
          } else if (sceneIdx === 4) {
            camera.position.set(80 + lerp(1.6, 0.9, ease), 1.75, lerp(2.2, 0.6, ease));
            camera.lookAt(80 - 2.2, 1.33, -2.1);
          } else if (sceneIdx === 13) {
            camera.position.set(80 + lerp(1.5, 0.8, ease), 1.85, lerp(2.2, 0.5, ease));
            camera.lookAt(80 - 2.2, 1.33, -2.1);
          } else {
            camera.position.set(80 + lerp(1.2, -1.0, ease), 2.2, lerp(9.2, 6.8, ease));
            camera.lookAt(80, 1.3, -1.2);
          }
        }

        // S03, S07, S15: USAF Cloud Engineer Workstation (Zoomed-out 1.5x)
        if (setWorkstation.visible) {
          if (sceneIdx === 2) {
            animateHuman(usafEng, t, 'typing');
            drawCodeMonitor(engMonL, 'TERRAFORM // CLOUDONE_UPGRADE', CODE_ENG_UPGRADE, t, '#38bdf8');
            drawCodeMonitor(engMonR, 'KUBECTL // GATEWAY_ROLLOUT', CODE_ENG_UPGRADE, t + 1.5, '#22c55e');
            camera.position.set(160 + lerp(2.6, 2.0, ease), 2.15, lerp(3.2, 2.6, ease));
            camera.lookAt(160, 0.95, 0.1);
          } else if (sceneIdx === 6) {
            animateHuman(usafEng, t, 'alarm');
            drawCodeMonitor(engMonL, 'ALERT // GUARDDUTY_DRIFT', CODE_ENG_ALERT, t, '#ff2244', '#1a060b');
            drawCodeMonitor(engMonR, 'INCIDENT // LOCKDOWN_ACTIVE', CODE_ENG_ALERT, t + 1.0, '#fbbf24', '#1a0d05');
            camera.position.set(160 + lerp(-2.5, -1.9, ease), 2.1, lerp(3.1, 2.5, ease));
            camera.lookAt(160, 0.95, 0.1);
          } else {
            animateHuman(usafEng, t, 'typing');
            drawCodeMonitor(engMonL, 'HOTFIX // PATCH_VERIFIED', CODE_ENG_PATCH, t, '#00ffaa');
            drawCodeMonitor(engMonR, 'CLOUDONE // ZERO_TRUST_OK', CODE_ENG_PATCH, t + 2.0, '#38bdf8');
            camera.position.set(160 + lerp(2.4, 1.8, ease), 2.05, lerp(2.9, 2.4, ease));
            camera.lookAt(160, 0.98, 0.05);
          }
        }

        // S04: Hacker Desk (Zoomed-out 1.5x showing full desk, hacker & both monitors)
        if (setHacker.visible) {
          animateHuman(hackerChar, t, 'typing');
          drawCodeMonitor(hackMonL, 'ROOT@EXPLOIT // CVE-2026-1104', CODE_HACKER, t, '#ff2244', '#14050a');
          drawCodeMonitor(hackMonR, 'SHELLCODE // CP_BYPASS', CODE_HACKER, t + 2.5, '#fbbf24', '#140b04');
          camera.position.set(240 + lerp(2.5, 1.9, ease), 2.05, lerp(3.0, 2.4, ease));
          camera.lookAt(240, 0.95, 0.1);
        }

        // S06 & S16: USAF Ops / Radar Control Room (Zoomed-out 1.5x)
        if (setOpsRoom.visible) {
          animateHuman(opsAnalyst, t, 'typing');
          var isBreachOps = sceneIdx === 5;
          drawPPIMonitor(cbc2Mon, t, isBreachOps, isBreachOps ? 'CBC2 RADAR [EXPOSED]' : 'CBC2 RADAR [NOMINAL]');
          drawPPIMonitor(ticmsMon, t + 1.4, isBreachOps, isBreachOps ? 'TICMS 204 DEPOTS [EXPOSED]' : 'TICMS 204 DEPOTS [SECURED]');
          camera.position.set(320 + lerp(2.6, 2.0, ease), 2.1, lerp(3.2, 2.6, ease));
          camera.lookAt(320, 1.0, 0.1);
        }

        // S08, S11, S12: USCYBERCOM SOC War Room (Zoomed-out 1.5x)
        if (setWarRoom.visible) {
          for (var si = 0; si < socAnalysts.length; si++) {
            animateHuman(socAnalysts[si], t + si * 0.7, 'typing');
          }
          drawCodeMonitor(siemMon, 'USCYBERCOM // SIEM_TELEMETRY', CODE_SIEM, t, '#00e5ff');
          if (sceneIdx === 7) {
            cacLedMat.color.copy(colCyan);
            camera.position.set(400 + lerp(-1.2, 1.2, ease), 2.5, lerp(10.8, 9.8, ease));
            camera.lookAt(400, 1.5, -1.2);
          } else if (sceneIdx === 10) {
            cacLedMat.color.copy(colAmber);
            camera.position.set(400 + lerp(1.2, -0.8, ease), 2.4, lerp(9.6, 8.6, ease));
            camera.lookAt(400, 1.5, -1.2);
          } else {
            var rejectPulse = Math.sin(t * 6.0) > 0;
            cacLedMat.color.copy(rejectPulse ? colGreen : colRed);
            cacCard.position.z = 0.42 - Math.abs(Math.sin(t * 2.0)) * 0.12;
            camera.position.set(400 + lerp(-0.9, 0.9, ease), 1.75, lerp(3.1, 2.5, ease));
            camera.lookAt(400, 0.95, 0.25);
          }
        }

        // S09, S10, S13: 48-Port Cisco/Arista Switch & NVIDIA DGX Rack (Zoomed-out 1.5x)
        if (setSwitchRoom.visible) {
          for (var swi = 0; swi < swPackets.length; swi++) {
            var swp = swPackets[swi];
            swp.curve.getPoint((t * 0.8 + swp.offset) % 1.0, swp.mesh.position);
          }
          for (var spi = 0; spi < switchPorts.length; spi++) {
            var sp = switchPorts[spi];
            if (sceneIdx === 8) {
              var wave = (t * 4.5) % 16;
              var isLit = Math.abs((sp.idx % 16) - wave) < 2.2;
              sp.mat.color.copy(isLit ? colRed : colAmber);
            } else if (sceneIdx === 12) {
              sp.mat.color.copy(sp.idx % 4 === 0 ? colDark : colCyan);
            } else {
              sp.mat.color.copy(colGreen);
            }
          }

          if (sceneIdx === 8) {
            camera.position.set(480 + lerp(-1.4, 1.2, ease), 1.8, lerp(7.6, 6.8, ease));
            camera.lookAt(480, 1.2, 0.2);
          } else if (sceneIdx === 9) {
            camera.position.set(480 + lerp(2.2, 3.6, ease), 1.9, lerp(5.4, 4.8, ease));
            camera.lookAt(483.2, 1.35, -0.2);
          } else {
            camera.position.set(480 + lerp(1.2, -1.0, ease), 1.8, lerp(7.4, 6.6, ease));
            camera.lookAt(480, 1.2, 0.3);
          }
        }

        renderer.render(scene, camera);
      }

      var resizeObserver = new ResizeObserver(function (entries) {
        if (!entries || !entries.length) return;
        var rect = entries[0].contentRect;
        var w = Math.max(1, Math.floor(rect.width));
        var h = Math.max(1, Math.floor(rect.height));
        camera.aspect = w / h;
        camera.updateProjectionMatrix();
        renderer.setSize(w, h, false);
        if (stateRef.current) {
          renderAt(stateRef.current.lastT);
        }
      });
      resizeObserver.observe(container);

      stateRef.current = { renderAt: renderAt, lastT: tClamped };
      renderAt(tClamped);

      return function () {
        resizeObserver.disconnect();
        scene.traverse(function (obj) {
          if (obj.geometry) obj.geometry.dispose();
          if (obj.material) {
            if (Array.isArray(obj.material)) {
              for (var k = 0; k < obj.material.length; k++) {
                if (obj.material[k].map) obj.material[k].map.dispose();
                obj.material[k].dispose();
              }
            } else {
              if (obj.material.map) obj.material.map.dispose();
              obj.material.dispose();
            }
          }
        });
        glowTex.dispose();
        skyTex.dispose();
        roundelTex.dispose();
        runwayTex.dispose();
        floorTileTex.dispose();
        awsBadgeTex.dispose();
        awsEndWallTex.dispose();
        usafHangarTex.dispose();
        warRoomSignTex.dispose();
        dgxSignTex.dispose();
        usafSealTex.dispose();
        cyberSealTex.dispose();
        wallMapTex.dispose();
        wallGraphTex.dispose();
        renderer.dispose();
        stateRef.current = null;
      };
    }, []);

    React.useEffect(function () {
      if (stateRef.current) {
        stateRef.current.lastT = tClamped;
        stateRef.current.renderAt(tClamped);
      }
    }, [tClamped]);

    return React.createElement('div', {
      ref: containerRef,
      style: {
        width: '100%',
        height: '100%',
        position: 'relative',
        overflow: 'hidden',
        backgroundColor: '#dbeafe'
      }
    });
  };
})();
