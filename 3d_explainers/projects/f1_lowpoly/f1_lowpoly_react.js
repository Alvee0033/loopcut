import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

// ============================================================================
// HIGH-DETAIL HD 5-ACT F1 EXPLAINER — MECANORAMA STYLE + ACES PBR LIGHTING
// Crisp HD Antialiased 3D • Bayer-Dithered Combustion • Seamless 3D Fly-Throughs
// ============================================================================

export const TOTAL_DURATION = 41.5;

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * clamp(t, 0, 1);
const easeInOut = (t) => {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};

function makeAsphaltTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#262930';
  ctx.fillRect(0, 0, 512, 512);
  // Darkened racing groove
  const g = ctx.createLinearGradient(0, 0, 512, 0);
  g.addColorStop(0, 'rgba(0,0,0,0)');
  g.addColorStop(0.35, 'rgba(12,14,18,0.35)');
  g.addColorStop(0.65, 'rgba(12,14,18,0.35)');
  g.addColorStop(1, 'rgba(0,0,0,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 9000; i++) {
    const v = 32 + Math.floor(Math.random() * 26);
    ctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
  }
  ctx.fillStyle = 'rgba(248,250,252,0.45)';
  ctx.fillRect(18, 0, 8, 512);
  ctx.fillRect(486, 0, 8, 512);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 24);
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = 8;
  return tex;
}

function makeCrowdTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 256;
  const ctx = c.getContext('2d');
  // Clean concrete grandstand risers + natural seated spectators (no moire!)
  ctx.fillStyle = '#52525B';
  ctx.fillRect(0, 0, 512, 256);
  const cols = ['#CBD5E1', '#DC2626', '#2563EB', '#D97706', '#94A3B8', '#E2E8F0', '#334155'];
  for (let row = 0; row < 6; row++) {
    const y0 = row * 42;
    ctx.fillStyle = '#3F3F46';
    ctx.fillRect(0, y0, 512, 14); // concrete step riser
    ctx.fillStyle = '#64748B';
    ctx.fillRect(0, y0 + 14, 512, 28); // bench row
    for (let x = 6; x < 508; x += 18) {
      const shirt = cols[(x * 7 + row * 13) % cols.length];
      ctx.fillStyle = shirt;
      ctx.fillRect(x, y0 + 18, 11, 18); // torso
      ctx.fillStyle = '#E2C7B0';
      ctx.fillRect(x + 2, y0 + 10, 7, 7); // head
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(4, 1);
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = 8;
  return tex;
}

function makeCardTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 384;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(0, 0, 256, 384);
  ctx.strokeStyle = '#DC2626';
  ctx.lineWidth = 10;
  ctx.strokeRect(14, 14, 228, 356);
  ctx.fillStyle = '#DC2626';
  ctx.beginPath();
  ctx.moveTo(128, 96); ctx.lineTo(192, 192); ctx.lineTo(128, 288); ctx.lineTo(64, 192);
  ctx.closePath();
  ctx.fill();
  ctx.font = 'bold 46px monospace';
  ctx.fillText('A', 28, 64);
  ctx.fillText('A', 194, 348);
  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  return tex;
}

function makeTireStripeTexture() {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#111827';
  ctx.fillRect(0, 0, 128, 128);
  ctx.strokeStyle = '#F59E0B';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.arc(64, 64, 48, 0, Math.PI * 1.6);
  ctx.stroke();
  return new THREE.CanvasTexture(c);
}

function makeDitherGlowTexture() {
  const c = document.createElement('canvas');
  c.width = 48; c.height = 48;
  const ctx = c.getContext('2d');
  const bayer = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
  for (let y = 0; y < 48; y++) {
    for (let x = 0; x < 48; x++) {
      const dx = (x - 24) / 24, dy = (y - 24) / 24;
      const val = Math.max(0, 1 - Math.sqrt(dx * dx + dy * dy));
      if (val > (bayer[y % 4][x % 4] + 0.5) / 16) {
        ctx.fillStyle = val > 0.65 ? '#FEF9C3' : val > 0.35 ? '#F59E0B' : '#EA580C';
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = THREE.NearestFilter; // Iconic crisp Bayer dither glow
  tex.minFilter = THREE.NearestFilter;
  return tex;
}

function makeSkyTexture() {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 512;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, '#174278');
  g.addColorStop(0.48, '#4F88C4');
  g.addColorStop(0.84, '#B5D4F0');
  g.addColorStop(1, '#E6F1FB');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 512);
  return new THREE.CanvasTexture(c);
}

function makeBlueprintTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(256, 256, 30, 256, 256, 360);
  g.addColorStop(0, '#1F293B');
  g.addColorStop(1, '#090D16');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.14)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 512; i += 32) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 512); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(512, i); ctx.stroke();
  }
  return new THREE.CanvasTexture(c);
}

function makeStudioEnvTexture(renderer) {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 128);
  g.addColorStop(0, '#E0F2FE');
  g.addColorStop(0.45, '#64748B');
  g.addColorStop(0.55, '#1E293B');
  g.addColorStop(1, '#0F172A');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 128);
  ctx.fillStyle = '#FFFFFF';
  ctx.fillRect(24, 14, 80, 20);
  ctx.fillRect(145, 18, 72, 16);
  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envRT = pmrem.fromEquirectangular(tex);
  tex.dispose();
  pmrem.dispose();
  return envRT.texture;
}

export function F1LowPolyStage({ sec }) {
  const mountRef = useRef(null);
  const stateRef = useRef({ sec: 0 });
  stateRef.current.sec = sec;

  useEffect(() => {
    const container = mountRef.current;
    if (!container) return;

    const W = 340;
    const H = 604;
    const renderer = new THREE.WebGLRenderer({ antialias: false, powerPreference: 'high-performance' });
    renderer.setSize(W, H, false);
    renderer.setPixelRatio(1);
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.16;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.imageRendering = 'pixelated';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const skyTex = makeSkyTexture();
    const bpTex = makeBlueprintTexture();
    const ditherTex = makeDitherGlowTexture();
    const envTex = makeStudioEnvTexture(renderer);

    const scene = new THREE.Scene();
    scene.background = skyTex;
    scene.environment = envTex;
    scene.fog = new THREE.Fog('#B5D4F0', 42, 130);

    const camera = new THREE.PerspectiveCamera(48, W / H, 0.1, 240);

    // Studio & Track PBR Lighting
    scene.add(new THREE.HemisphereLight('#E0F2FE', '#1E293B', 1.0));
    const sun = new THREE.DirectionalLight('#FFFBEB', 2.7);
    sun.position.set(10, 18, 12);
    sun.castShadow = true;
    sun.shadow.mapSize.set(1024, 1024);
    sun.shadow.camera.near = 1;
    sun.shadow.camera.far = 65;
    sun.shadow.camera.left = -14;
    sun.shadow.camera.right = 14;
    sun.shadow.camera.top = 14;
    sun.shadow.camera.bottom = -14;
    sun.shadow.bias = -0.0004;
    scene.add(sun);

    const rimLight = new THREE.DirectionalLight('#38BDF8', 1.45);
    rimLight.position.set(-10, 8, -10);
    scene.add(rimLight);
    const engineSpot = new THREE.PointLight('#F59E0B', 2.4, 9);
    scene.add(engineSpot);

    const carbon = new THREE.MeshStandardMaterial({ color: '#111827', metalness: 0.35, roughness: 0.52 });
    const chrome = new THREE.MeshStandardMaterial({ color: '#F1F5F9', metalness: 0.96, roughness: 0.1 });
    const darkAlloy = new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.86, roughness: 0.22 });
    const orangeMat = new THREE.MeshStandardMaterial({ color: '#F59E0B', metalness: 0.35, roughness: 0.26 });
    const glassMat = new THREE.MeshPhysicalMaterial({ color: '#0F172A', metalness: 0.12, roughness: 0.06, clearcoat: 1.0 });
    const brakeGlow = new THREE.MeshBasicMaterial({ color: '#EF4444' });
    const tireSideMat = new THREE.MeshStandardMaterial({ map: makeTireStripeTexture(), roughness: 0.72 });

    // ========================================================================
    // ZONE 1 (0, 0, 0): TRACK + GRANDSTAND + HYPER-DETAILED F1 CAR + V10
    // ========================================================================
    const trackWorld = new THREE.Group();
    const asphaltTex = makeAsphaltTexture();
    const road = new THREE.Mesh(
      new THREE.PlaneGeometry(11.6, 180),
      new THREE.MeshStandardMaterial({ map: asphaltTex, roughness: 0.82, metalness: 0.05 })
    );
    road.rotation.x = -Math.PI / 2;
    road.receiveShadow = true;
    trackWorld.add(road);

    const scrollGroup = new THREE.Group();
    const redMat = new THREE.MeshStandardMaterial({ color: '#DC2626', roughness: 0.65 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: '#F1F5F9', roughness: 0.65 });
    for (let i = 0; i < 48; i++) {
      const z = -i * 2.0 + 30;
      const kNear = new THREE.Mesh(new THREE.BoxGeometry(1.6, 0.06, 1.95), i % 2 === 0 ? redMat : whiteMat);
      kNear.position.set(5.1, 0.03, z);
      kNear.receiveShadow = true;
      scrollGroup.add(kNear);
      const kFar = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.06, 1.95), i % 2 === 0 ? redMat : whiteMat);
      kFar.position.set(-4.8, 0.03, z);
      kFar.receiveShadow = true;
      scrollGroup.add(kFar);
    }
    // High-speed 3D wind streaks on track
    const streakMat = new THREE.MeshBasicMaterial({ color: '#E2E8F0', transparent: true, opacity: 0.25 });
    const streaks = [];
    for (let i = 0; i < 12; i++) {
      const st = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.03, 2.8), streakMat);
      st.position.set((i % 2 === 0 ? 1 : -1) * (1.8 + (i % 3) * 1.1), 0.35 + (i % 4) * 0.35, -i * 4);
      trackWorld.add(st);
      streaks.push(st);
    }
    trackWorld.add(scrollGroup);

    const grass = new THREE.Mesh(new THREE.PlaneGeometry(120, 180), new THREE.MeshStandardMaterial({ color: '#2E7D32', roughness: 0.92 }));
    grass.rotation.x = -Math.PI / 2;
    grass.position.y = -0.04;
    grass.receiveShadow = true;
    trackWorld.add(grass);

    const crowdTex = makeCrowdTexture();
    const gallery = new THREE.Group();
    const tierMat = new THREE.MeshStandardMaterial({ map: crowdTex, roughness: 0.78 });
    for (let t = 0; t < 5; t++) {
      const tier = new THREE.Mesh(new THREE.BoxGeometry(1.65, 1.15, 42), tierMat);
      tier.position.set(-7.8 - t * 1.45, 0.8 + t * 1.08, -18);
      tier.castShadow = true;
      tier.receiveShadow = true;
      gallery.add(tier);
    }
    const roof = new THREE.Mesh(new THREE.BoxGeometry(9.0, 0.35, 43), new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.6, roughness: 0.35 }));
    roof.position.set(-11.2, 6.6, -18);
    roof.rotation.z = -0.14;
    gallery.add(roof);
    trackWorld.add(gallery);

    const barrier = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.95, 140), new THREE.MeshStandardMaterial({ color: '#1E40AF', roughness: 0.45 }));
    barrier.position.set(-6.1, 0.48, -10);
    trackWorld.add(barrier);

    const gantry = new THREE.Group();
    const gCross = new THREE.Mesh(new THREE.BoxGeometry(13.2, 1.1, 0.85), new THREE.MeshStandardMaterial({ color: '#1D4ED8', metalness: 0.5, roughness: 0.35 }));
    gCross.position.set(0, 4.7, 0);
    gantry.add(gCross);
    for (const px of [-6.2, 6.2]) {
      const pillar = new THREE.Mesh(new THREE.BoxGeometry(0.55, 5.2, 0.7), darkAlloy);
      pillar.position.set(px, 2.6, 0);
      gantry.add(pillar);
    }
    for (let l = -2; l <= 2; l++) {
      const light = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.36, 0.92), brakeGlow);
      light.position.set(l * 0.85, 4.12, 0);
      gantry.add(light);
    }
    trackWorld.add(gantry);

    // HYPER-DETAILED F1 CAR (Sealed in Act 1 & 4; X-Ray in Act 3B)
    const car = new THREE.Group();
    const f1Blue = new THREE.MeshPhysicalMaterial({ color: '#1D4ED8', metalness: 0.58, roughness: 0.18, clearcoat: 0.95, transparent: true, opacity: 1.0 });
    const f1Light = new THREE.MeshPhysicalMaterial({ color: '#2563EB', metalness: 0.52, roughness: 0.2, clearcoat: 0.9, transparent: true, opacity: 1.0 });
    const f1White = new THREE.MeshPhysicalMaterial({ color: '#F8FAFC', metalness: 0.2, roughness: 0.25, clearcoat: 0.75, transparent: true, opacity: 1.0 });

    const floor = new THREE.Mesh(new THREE.BoxGeometry(1.72, 0.06, 3.7), carbon);
    floor.position.set(0, 0.13, -0.05);
    floor.castShadow = true;
    car.add(floor);
    const diffuser = new THREE.Mesh(new THREE.BoxGeometry(1.18, 0.2, 0.5), carbon);
    diffuser.position.set(0, 0.19, -1.84);
    diffuser.rotation.x = -0.32;
    car.add(diffuser);

    const nose = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.31, 2.15, 20), f1Blue);
    nose.rotation.x = Math.PI / 2 + 0.08;
    nose.position.set(0, 0.35, 1.56);
    nose.castShadow = true;
    car.add(nose);
    const noseTip = new THREE.Mesh(new THREE.SphereGeometry(0.145, 18, 16), f1White);
    noseTip.position.set(0, 0.25, 2.61);
    car.add(noseTip);
    const fWingMain = new THREE.Mesh(new THREE.BoxGeometry(2.06, 0.05, 0.44), f1Blue);
    fWingMain.position.set(0, 0.13, 2.52);
    fWingMain.castShadow = true;
    car.add(fWingMain);
    const fWingFlap = new THREE.Mesh(new THREE.BoxGeometry(1.96, 0.04, 0.2), f1White);
    fWingFlap.position.set(0, 0.19, 2.38);
    fWingFlap.rotation.x = 0.24;
    car.add(fWingFlap);
    for (const ex of [-1.03, 1.03]) {
      const ep = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.28, 0.58), f1Blue);
      ep.position.set(ex, 0.24, 2.48);
      car.add(ep);
    }

    const chassis = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.4, 2.4), f1Blue);
    chassis.position.set(0, 0.38, -0.22);
    chassis.castShadow = true;
    car.add(chassis);
    const engineCowling = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.43, 1.68, 20), f1Blue);
    engineCowling.rotation.x = Math.PI / 2 - 0.14;
    engineCowling.position.set(0, 0.62, -0.78);
    engineCowling.castShadow = true;
    car.add(engineCowling);
    const sharkFin = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.36, 0.98), f1White);
    sharkFin.position.set(0, 0.81, -1.06);
    car.add(sharkFin);

    for (const sx of [-0.58, 0.58]) {
      const pod = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.35, 1.82), f1Light);
      pod.position.set(sx, 0.33, -0.38);
      pod.castShadow = true;
      car.add(pod);
      const stripe = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.06, 1.65), f1White);
      stripe.position.set(sx, 0.45, -0.38);
      car.add(stripe);
      const barge = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.32, 0.5), carbon);
      barge.position.set(sx * 1.15, 0.27, 0.65);
      car.add(barge);
    }

    const tCam = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.06, 0.12), orangeMat);
    tCam.position.set(0, 0.97, -0.35);
    car.add(tCam);

    const rWing = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.08, 0.35), f1Blue);
    rWing.position.set(0, 0.92, -1.68);
    rWing.castShadow = true;
    car.add(rWing);
    const rFlap = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.06, 0.2), f1White);
    rFlap.position.set(0, 1.0, -1.78);
    rFlap.rotation.x = 0.35;
    car.add(rFlap);
    const drsPod = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.14, 0.28), carbon);
    drsPod.position.set(0, 0.98, -1.64);
    car.add(drsPod);
    for (const px of [-0.22, 0.22]) {
      const pylon = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.56, 0.16), carbon);
      pylon.position.set(px, 0.65, -1.66);
      car.add(pylon);
    }
    for (const ex of [-0.7, 0.7]) {
      const rep = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.68, 0.5), f1Blue);
      rep.position.set(ex, 0.72, -1.72);
      car.add(rep);
    }
    const rainLight = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.1, 0.06), brakeGlow);
    rainLight.position.set(0, 0.28, -1.94);
    car.add(rainLight);
    for (const tx of [-0.14, 0.14]) {
      const tailpipe = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.055, 0.38, 12).rotateX(Math.PI / 2), chrome);
      tailpipe.position.set(tx, 0.42, -1.72);
      car.add(tailpipe);
    }

    const halo = new THREE.Mesh(new THREE.TorusGeometry(0.24, 0.036, 12, 24, Math.PI), carbon);
    halo.rotation.x = Math.PI / 2 - 0.18;
    halo.position.set(0, 0.65, 0.16);
    car.add(halo);
    const haloPillar = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.24, 0.06), carbon);
    haloPillar.position.set(0, 0.54, 0.38);
    haloPillar.rotation.x = -0.35;
    car.add(haloPillar);
    for (const mx of [-0.46, 0.46]) {
      const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.07, 0.1), f1White);
      mirror.position.set(mx, 0.62, 0.25);
      car.add(mirror);
    }
    const helmet = new THREE.Mesh(new THREE.SphereGeometry(0.18, 20, 18), f1White);
    helmet.position.set(0, 0.65, -0.02);
    car.add(helmet);
    const visor = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.08, 0.12), glassMat);
    visor.position.set(0, 0.66, 0.1);
    car.add(visor);

    for (const [sx, sz] of [[-0.55, 1.5], [0.55, 1.5], [-0.55, -1.25], [0.55, -1.25]]) {
      const armTop = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.035, 0.08), carbon);
      armTop.position.set(sx, 0.38, sz);
      car.add(armTop);
      const armBot = new THREE.Mesh(new THREE.BoxGeometry(0.66, 0.035, 0.08), carbon);
      armBot.position.set(sx, 0.24, sz);
      car.add(armBot);
      const pushrod = new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.025, 0.04), carbon);
      pushrod.position.set(sx * 0.9, 0.35, sz);
      pushrod.rotation.z = sx > 0 ? -0.32 : 0.32;
      car.add(pushrod);
    }
    const f1Wheels = [];
    const fTireGeo = new THREE.CylinderGeometry(0.39, 0.39, 0.38, 28).rotateZ(Math.PI / 2);
    const rTireGeo = new THREE.CylinderGeometry(0.41, 0.41, 0.48, 28).rotateZ(Math.PI / 2);
    const rimGeo = new THREE.CylinderGeometry(0.24, 0.24, 0.5, 20).rotateZ(Math.PI / 2);
    const nutGeo = new THREE.CylinderGeometry(0.07, 0.07, 0.52, 12).rotateZ(Math.PI / 2);
    for (const [wx, wz, isRear] of [[-0.9, 1.5, false], [0.9, 1.5, false], [-0.94, -1.25, true], [0.94, -1.25, true]]) {
      const w = new THREE.Mesh(isRear ? rTireGeo : fTireGeo, [carbon, tireSideMat, tireSideMat]);
      w.position.set(wx, isRear ? 0.41 : 0.39, wz);
      w.castShadow = true;
      w.add(new THREE.Mesh(rimGeo, darkAlloy));
      w.add(new THREE.Mesh(nutGeo, orangeMat));
      car.add(w);
      f1Wheels.push(w);
    }

    // V10 ENGINE INSIDE F1 CAR (HIDDEN UNTIL X-RAY ZOOM IN ACT 3B!)
    const v10Group = new THREE.Group();
    v10Group.position.set(0, 0.38, -0.82);
    v10Group.scale.set(0.27, 0.27, 0.27);
    v10Group.visible = false;

    const crank = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 3.8, 16).rotateX(Math.PI / 2), chrome);
    v10Group.add(crank);

    const sleeveMat = new THREE.MeshStandardMaterial({ color: '#94A3B8', transparent: true, opacity: 0.36, metalness: 0.6 });
    const pistonMat = new THREE.MeshStandardMaterial({ color: '#F8FAFC', metalness: 0.92, roughness: 0.12 });
    const v10Pistons = [];
    const exhaustPlumes = [];

    for (let bank = -1; bank <= 1; bank += 2) {
      const pipe = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.2, 2.8, 14).rotateX(Math.PI / 2), chrome);
      pipe.position.set(bank * 1.05, -0.25, 0.25);
      v10Group.add(pipe);
      for (let f = 0; f < 5; f++) {
        const spMat = new THREE.SpriteMaterial({ map: ditherTex, transparent: true, blending: THREE.AdditiveBlending });
        const sp = new THREE.Sprite(spMat);
        v10Group.add(sp);
        exhaustPlumes.push({ sp, spMat, bank, idx: f });
      }
      for (let c = 0; c < 5; c++) {
        const cyl = new THREE.Group();
        cyl.position.set(bank * 0.5, 0.22, (c - 2) * 0.62);
        cyl.rotation.z = bank * -0.48;
        cyl.add(new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 1.0, 14, 1, true), sleeveMat));
        const trumpet = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.1, 0.32, 12), chrome);
        trumpet.position.y = 0.65;
        cyl.add(trumpet);
        const pis = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.28, 14), pistonMat);
        cyl.add(pis);
        const flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: ditherTex, transparent: true, blending: THREE.AdditiveBlending }));
        flash.scale.set(0.85, 0.85, 1);
        flash.position.y = 0.38;
        cyl.add(flash);
        v10Group.add(cyl);
        v10Pistons.push({ pis, flash, idx: c + (bank > 0 ? 5 : 0) });
      }
    }
    car.add(v10Group);
    trackWorld.add(car);
    scene.add(trackWorld);

    // ========================================================================
    // ZONE 2 (-65, 22, -45): 360° BIKE WHEEL + ACE OF DIAMONDS + FORK
    // ========================================================================
    const bikeWorld = new THREE.Group();
    bikeWorld.position.set(-65, 22, -45);
    const wheelGroup = new THREE.Group();
    wheelGroup.add(new THREE.Mesh(new THREE.TorusGeometry(1.48, 0.075, 16, 48), chrome));
    wheelGroup.add(new THREE.Mesh(new THREE.TorusGeometry(1.58, 0.11, 16, 48), carbon));
    wheelGroup.add(new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 0.36, 20).rotateX(Math.PI / 2), chrome));
    for (let s = 0; s < 20; s++) {
      const sp = new THREE.Mesh(new THREE.CylinderGeometry(0.015, 0.015, 2.95, 8), chrome);
      sp.rotation.z = (s * Math.PI) / 10;
      wheelGroup.add(sp);
    }
    bikeWorld.add(wheelGroup);
    for (const fx of [-0.15, 0.15]) {
      const forkLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.045, 2.3, 14), f1Blue);
      forkLeg.position.set(fx, 1.05, 0.2);
      bikeWorld.add(forkLeg);
    }
    const forkCrown = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.14, 0.2), darkAlloy);
    forkCrown.position.set(0, 2.15, 0.2);
    bikeWorld.add(forkCrown);

    const cardTex = makeCardTexture();
    const card = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.96, 0.03), new THREE.MeshStandardMaterial({ map: cardTex, roughness: 0.38 }));
    card.position.set(0, 1.15, 0.12);
    bikeWorld.add(card);
    const clip = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.16, 0.18), orangeMat);
    clip.position.set(0.18, 1.25, 0.22);
    bikeWorld.add(clip);

    const ditherRings = [];
    for (let r = 0; r < 2; r++) {
      const spMat = new THREE.SpriteMaterial({ map: ditherTex, color: '#F59E0B', transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending });
      const sp = new THREE.Sprite(spMat);
      sp.position.set(0, 1.15, 0.2);
      bikeWorld.add(sp);
      ditherRings.push({ sp, spMat, offset: r * 0.5 });
    }
    scene.add(bikeWorld);

    // ========================================================================
    // ZONE 3 (35, 10, -18): HYPER-DETAILED NORMAL SPORTS SEDAN + INLINE-4
    // ========================================================================
    const normalWorld = new THREE.Group();
    normalWorld.position.set(35, 10, -18);

    const bayFloor = new THREE.Mesh(new THREE.PlaneGeometry(24, 24), new THREE.MeshStandardMaterial({ color: '#1E293B', roughness: 0.45, metalness: 0.25 }));
    bayFloor.rotation.x = -Math.PI / 2;
    bayFloor.receiveShadow = true;
    normalWorld.add(bayFloor);

    const sedan = new THREE.Group();
    const sedanRed = new THREE.MeshPhysicalMaterial({ color: '#DC2626', metalness: 0.58, roughness: 0.2, clearcoat: 0.95, transparent: true, opacity: 1.0 });

    // Toyota Corolla: Lower Chassis, Tapered Front Fascia & Sculpted Side Body
    const sedanLower = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.34, 4.18), sedanRed);
    sedanLower.position.set(0, 0.44, 0.0);
    sedanLower.castShadow = true;
    sedan.add(sedanLower);

    const frontFascia = new THREE.Mesh(new THREE.BoxGeometry(1.70, 0.28, 0.44), sedanRed);
    frontFascia.position.set(0, 0.41, 2.02);
    frontFascia.rotation.x = 0.08;
    frontFascia.castShadow = true;
    sedan.add(frontFascia);

    const frontLip = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.05, 0.36), carbon);
    frontLip.position.set(0, 0.23, 2.06);
    sedan.add(frontLip);

    // Sloped Hood + Subtle Hood Creases
    const corollaHood = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.12, 1.38), sedanRed);
    corollaHood.position.set(0, 0.72, 1.44);
    corollaHood.rotation.x = 0.14;
    corollaHood.castShadow = true;
    sedan.add(corollaHood);
    for (const rx of [-0.48, 0.48]) {
      const ridge = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.04, 1.32), sedanRed);
      ridge.position.set(rx, 0.77, 1.43);
      ridge.rotation.x = 0.14;
      sedan.add(ridge);
    }

    // Wide Black Lower Trapezoidal Corolla Grille + Upper Slim Grille Bar + Toyota Emblem
    const lowerGrille = new THREE.Mesh(new THREE.BoxGeometry(1.16, 0.22, 0.08), carbon);
    lowerGrille.position.set(0, 0.36, 2.23);
    sedan.add(lowerGrille);
    for (let gy = -0.05; gy <= 0.05; gy += 0.05) {
      const slat = new THREE.Mesh(new THREE.BoxGeometry(1.08, 0.018, 0.09), darkAlloy);
      slat.position.set(0, 0.36 + gy, 2.24);
      sedan.add(slat);
    }
    const upperGrille = new THREE.Mesh(new THREE.BoxGeometry(1.06, 0.06, 0.07), carbon);
    upperGrille.position.set(0, 0.57, 2.23);
    sedan.add(upperGrille);

    const emblemOuter = new THREE.Mesh(new THREE.TorusGeometry(0.06, 0.013, 8, 18), chrome);
    emblemOuter.scale.set(1.38, 0.9, 1);
    emblemOuter.position.set(0, 0.59, 2.27);
    sedan.add(emblemOuter);
    const emblemInner = new THREE.Mesh(new THREE.TorusGeometry(0.036, 0.009, 6, 14), chrome);
    emblemInner.scale.set(0.7, 1.15, 1);
    emblemInner.position.set(0, 0.59, 2.27);
    sedan.add(emblemInner);

    // Swept-Back Angled LED Headlights + White DRL Strips + Lower Fog Light Housings
    const ledMat = new THREE.MeshBasicMaterial({ color: '#FEF9C3' });
    const drlMat = new THREE.MeshBasicMaterial({ color: '#FFFFFF' });
    const fogMat = new THREE.MeshBasicMaterial({ color: '#E0F2FE' });
    for (const sx of [-1, 1]) {
      const hl = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.085, 0.24), ledMat);
      hl.position.set(sx * 0.64, 0.57, 2.13);
      hl.rotation.set(0.06, -sx * 0.28, sx * 0.08);
      sedan.add(hl);

      const drl = new THREE.Mesh(new THREE.BoxGeometry(0.35, 0.022, 0.25), drlMat);
      drl.position.set(sx * 0.64, 0.525, 2.14);
      drl.rotation.set(0.06, -sx * 0.28, sx * 0.08);
      sedan.add(drl);

      const fogBezel = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.12, 0.08), carbon);
      fogBezel.position.set(sx * 0.68, 0.34, 2.21);
      fogBezel.rotation.y = -sx * 0.16;
      sedan.add(fogBezel);

      const fogLamp = new THREE.Mesh(new THREE.CylinderGeometry(0.032, 0.032, 0.09, 12).rotateX(Math.PI / 2), fogMat);
      fogLamp.position.set(sx * 0.68, 0.34, 2.22);
      sedan.add(fogLamp);

      // Sculpted Side Door Creases, Door Handles, Side Skirts & Mirrors on Stalks
      const skirt = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.07, 2.22), carbon);
      skirt.position.set(sx * 0.88, 0.25, 0.01);
      sedan.add(skirt);

      const doorCrease = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.05, 2.34), sedanRed);
      doorCrease.position.set(sx * 0.89, 0.64, 0.0);
      sedan.add(doorCrease);

      for (const hz of [0.26, -0.58]) {
        const handle = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.032, 0.16), chrome);
        handle.position.set(sx * 0.90, 0.68, hz);
        sedan.add(handle);
      }

      const stalk = new THREE.Mesh(new THREE.BoxGeometry(0.11, 0.032, 0.04), carbon);
      stalk.position.set(sx * 0.91, 0.80, 0.56);
      sedan.add(stalk);

      const mirrorCap = new THREE.Mesh(new THREE.BoxGeometry(0.16, 0.085, 0.12), sedanRed);
      mirrorCap.position.set(sx * 0.99, 0.83, 0.54);
      mirrorCap.rotation.y = -sx * 0.18;
      sedan.add(mirrorCap);
    }

    // Greenhouse: Raked Windshield, Sloped Rear Window, A/B/C Pillars, Roof & Shark-Fin Antenna
    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.04, 0.90), glassMat);
    windshield.position.set(0, 0.98, 0.62);
    windshield.rotation.x = 0.62;
    sedan.add(windshield);

    const rearWindow = new THREE.Mesh(new THREE.BoxGeometry(1.38, 0.04, 0.86), glassMat);
    rearWindow.position.set(0, 0.99, -1.16);
    rearWindow.rotation.x = -0.56;
    sedan.add(rearWindow);

    const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(1.44, 0.34, 1.46), glassMat);
    sideGlass.position.set(0, 0.98, -0.26);
    sedan.add(sideGlass);

    for (const sx of [-1, 1]) {
      const aPillar = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.055, 0.92), carbon);
      aPillar.position.set(sx * 0.72, 0.98, 0.62);
      aPillar.rotation.x = 0.62;
      sedan.add(aPillar);

      const bPillar = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.38, 0.09), carbon);
      bPillar.position.set(sx * 0.73, 0.98, -0.22);
      sedan.add(bPillar);

      const cPillar = new THREE.Mesh(new THREE.BoxGeometry(0.075, 0.075, 0.88), sedanRed);
      cPillar.position.set(sx * 0.70, 0.99, -1.14);
      cPillar.rotation.x = -0.56;
      sedan.add(cPillar);
    }

    const sedanRoof = new THREE.Mesh(new THREE.BoxGeometry(1.42, 0.06, 1.32), sedanRed);
    sedanRoof.position.set(0, 1.22, -0.27);
    sedanRoof.castShadow = true;
    sedan.add(sedanRoof);

    const corollaSharkFin = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.10, 0.18), sedanRed);
    corollaSharkFin.position.set(0, 1.29, -0.80);
    corollaSharkFin.rotation.x = -0.36;
    sedan.add(corollaSharkFin);

    // Trunk Decklid, Integrated Lip, Wrap-Around LED Taillights, Rear Diffuser & Chrome Exhaust
    const trunkDeck = new THREE.Mesh(new THREE.BoxGeometry(1.64, 0.24, 0.72), sedanRed);
    trunkDeck.position.set(0, 0.72, -1.78);
    trunkDeck.rotation.x = -0.06;
    trunkDeck.castShadow = true;
    sedan.add(trunkDeck);

    const trunkLip = new THREE.Mesh(new THREE.BoxGeometry(1.58, 0.05, 0.14), sedanRed);
    trunkLip.position.set(0, 0.84, -2.09);
    sedan.add(trunkLip);

    const rearDiffuser = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.15, 0.14), carbon);
    rearDiffuser.position.set(0, 0.29, -2.15);
    sedan.add(rearDiffuser);
    for (let fx = -0.45; fx <= 0.45; fx += 0.3) {
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.03, 0.14, 0.16), darkAlloy);
      fin.position.set(fx, 0.28, -2.16);
      sedan.add(fin);
    }

    for (const sx of [-1, 1]) {
      const tlRear = new THREE.Mesh(new THREE.BoxGeometry(0.46, 0.09, 0.08), brakeGlow);
      tlRear.position.set(sx * 0.58, 0.70, -2.15);
      sedan.add(tlRear);

      const tlWrap = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.09, 0.26), brakeGlow);
      tlWrap.position.set(sx * 0.82, 0.70, -2.03);
      sedan.add(tlWrap);
    }
    const exhaustTip = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.22, 12).rotateX(Math.PI / 2), chrome);
    exhaustTip.position.set(0.62, 0.25, -2.22);
    sedan.add(exhaustTip);

    // Flared Wheel-Arch Lips & 5-Spoke Corolla Alloy Wheels with Visible Brake Discs & Calipers
    const sedanWheels = [];
    const sTire = new THREE.CylinderGeometry(0.35, 0.35, 0.24, 26).rotateZ(Math.PI / 2);
    const sRimBarrel = new THREE.TorusGeometry(0.22, 0.025, 8, 22).rotateY(Math.PI / 2);
    const sSpokeGeo = new THREE.BoxGeometry(0.032, 0.42, 0.048);
    const sHub = new THREE.CylinderGeometry(0.065, 0.065, 0.25, 12).rotateZ(Math.PI / 2);
    const sDisc = new THREE.CylinderGeometry(0.18, 0.18, 0.04, 18).rotateZ(Math.PI / 2);
    const sArchGeo = new THREE.TorusGeometry(0.41, 0.042, 8, 16, Math.PI).rotateY(Math.PI / 2);

    for (const [wx, wz] of [[-0.88, 1.36], [0.88, 1.36], [-0.88, -1.34], [0.88, -1.34]]) {
      const arch = new THREE.Mesh(sArchGeo, sedanRed);
      arch.position.set(wx > 0 ? wx + 0.01 : wx - 0.01, 0.36, wz);
      sedan.add(arch);

      const caliper = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.11, 0.09), brakeGlow);
      caliper.position.set(wx * 0.92, 0.36, wz - 0.12);
      sedan.add(caliper);

      const sw = new THREE.Mesh(sTire, carbon);
      sw.position.set(wx, 0.35, wz);
      sw.castShadow = true;
      sw.add(new THREE.Mesh(sRimBarrel, chrome));
      for (let sp = 0; sp < 5; sp++) {
        const spoke = new THREE.Mesh(sSpokeGeo, chrome);
        spoke.position.x = wx > 0 ? 0.08 : -0.08;
        spoke.rotation.x = (sp * Math.PI) / 5;
        sw.add(spoke);
      }
      sw.add(new THREE.Mesh(sHub, darkAlloy));
      const disc = new THREE.Mesh(sDisc, chrome);
      disc.position.x = wx > 0 ? -0.02 : 0.02;
      sw.add(disc);
      sedan.add(sw);
      sedanWheels.push(sw);
    }

    // Inline-4 Engine inside Corolla's Front Hood (Crystal clear during X-ray zoom 17.6-23.5s!)
    const i4Group = new THREE.Group();
    i4Group.position.set(0, 0.56, 1.42);
    i4Group.scale.set(0.32, 0.32, 0.32);
    i4Group.visible = false;
    const i4Block = new THREE.Mesh(new THREE.BoxGeometry(1.1, 0.9, 2.6), darkAlloy);
    i4Block.position.y = -0.22;
    i4Group.add(i4Block);

    // Valve Cover Rails & Front Cam Gear
    const valveCover = new THREE.Mesh(new THREE.BoxGeometry(0.88, 0.14, 2.55), sleeveMat);
    valveCover.position.y = 0.72;
    i4Group.add(valveCover);
    const i4CamGear = new THREE.Mesh(new THREE.CylinderGeometry(0.32, 0.32, 0.12, 16).rotateX(Math.PI / 2), orangeMat);
    i4CamGear.position.set(0, 0.62, 1.38);
    i4CamGear.add(new THREE.Mesh(new THREE.BoxGeometry(0.58, 0.06, 0.14), chrome));
    i4CamGear.add(new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.58, 0.14), chrome));
    i4Group.add(i4CamGear);

    // 4-into-1 Exhaust Header
    const headerCollector = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.16, 2.4, 12).rotateX(Math.PI / 2), chrome);
    headerCollector.position.set(0.88, -0.08, 0);
    i4Group.add(headerCollector);

    const i4Pistons = [];
    for (let c = 0; c < 4; c++) {
      const cz = (c - 1.5) * 0.62;
      const runner = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.62, 10).rotateZ(Math.PI / 2), chrome);
      runner.position.set(0.56, 0.18, cz);
      runner.rotation.z = -0.35;
      i4Group.add(runner);

      const cyl = new THREE.Group();
      cyl.position.set(0, 0.25, cz);
      cyl.add(new THREE.Mesh(new THREE.CylinderGeometry(0.23, 0.23, 0.9, 14, 1, true), sleeveMat));
      const pis = new THREE.Mesh(new THREE.CylinderGeometry(0.2, 0.2, 0.26, 14), pistonMat);
      cyl.add(pis);
      const flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: ditherTex, transparent: true, blending: THREE.AdditiveBlending }));
      flash.scale.set(0.82, 0.82, 1);
      flash.position.y = 0.38;
      cyl.add(flash);
      i4Group.add(cyl);
      i4Pistons.push({ pis, flash, idx: c });
    }
    sedan.add(i4Group);
    normalWorld.add(sedan);
    scene.add(normalWorld);

    // ========================================================================
    // SEAMLESS 5-ACT 3D CAMERA CHOREOGRAPHY + CINEMATIC FOV BREATHING
    // ========================================================================
    function getCameraPose(t) {
      const p1 = clamp(t / 3.8, 0, 1);
      const a1 = lerp(0.66, 0.98, p1);
      const trackPos = new THREE.Vector3(Math.sin(a1) * 11.6, lerp(2.35, 2.05, p1), 0.55 + Math.cos(a1) * 11.6);
      const trackLook = new THREE.Vector3(0.0, 0.62, 0.55);

      const p2 = clamp((t - 4.2) / 11.8, 0, 1);
      const orbit2 = p2 * Math.PI * 2.0 + 0.35;
      const rad2 = lerp(6.6, 5.6, Math.sin(p2 * Math.PI));
      const bikePos = new THREE.Vector3(-65 + Math.sin(orbit2) * rad2, 22 + lerp(0.9, 1.35, Math.sin(p2 * Math.PI)), -45 + Math.cos(orbit2) * rad2);
      const bikeLook = new THREE.Vector3(-65, 22 + 0.35, -45);

      const p3a = clamp((t - 16.0) / 8.0, 0, 1);
      const zoom3a = easeInOut(clamp((t - 17.6) / 1.9, 0, 1));
      const ang3a = lerp(0.72, -0.62, p3a);
      const rad3a = lerp(9.4, 3.2, zoom3a);
      const normLookZ = -18 + lerp(0.15, 1.35, zoom3a);
      const normPos = new THREE.Vector3(35 + Math.sin(ang3a) * rad3a, 10 + lerp(2.2, 1.65, zoom3a), normLookZ + Math.cos(ang3a) * rad3a);
      const normLook = new THREE.Vector3(35, 10 + 0.58, normLookZ);
      const normXray = lerp(1.0, 0.16, zoom3a);

      // Act 3B: Elevated orbit over rear tire so V10 AND dithered exhaust plumes both shine!
      const p3b = clamp((t - 24.0) / 8.5, 0, 1);
      const zoom3b = easeInOut(clamp((t - 24.6) / 1.8, 0, 1));
      const ang3b = lerp(0.55, 2.72, p3b);
      const rad3b = lerp(6.4, 3.25, zoom3b);
      const f1EngPos = new THREE.Vector3(Math.sin(ang3b) * rad3b, lerp(1.95, 2.18, zoom3b), -0.95 + Math.cos(ang3b) * rad3b);
      const f1EngLook = new THREE.Vector3(0, 0.44, -0.95);
      const f1Xray = lerp(1.0, 0.14, zoom3b);

      const p4 = clamp((t - 32.5) / 9.0, 0, 1);
      const outPos = new THREE.Vector3(lerp(7.6, 9.6, p4), lerp(1.9, 2.4, p4), 0.5 + lerp(8.2, 9.8, p4));
      const outLook = new THREE.Vector3(0.0, 0.65, 0.5);

      if (t < 3.7) return { pos: trackPos, look: trackLook, bg: skyTex, f1X: 1.0, nX: 1.0, fov: 48 };
      if (t < 4.7) {
        const k = easeInOut((t - 3.7) / 1.0);
        return { pos: trackPos.lerp(bikePos, k), look: trackLook.lerp(bikeLook, k), bg: k > 0.45 ? bpTex : skyTex, f1X: 1.0, nX: 1.0, fov: 48 + Math.sin(k * Math.PI) * 8 };
      }
      if (t < 15.5) return { pos: bikePos, look: bikeLook, bg: bpTex, f1X: 1.0, nX: 1.0, fov: 48 };
      if (t < 16.5) {
        const k = easeInOut((t - 15.5) / 1.0);
        return { pos: bikePos.lerp(normPos, k), look: bikeLook.lerp(normLook, k), bg: bpTex, f1X: 1.0, nX: 1.0, fov: 48 + Math.sin(k * Math.PI) * 8 };
      }
      if (t < 23.5) return { pos: normPos, look: normLook, bg: bpTex, f1X: 1.0, nX: normXray, fov: lerp(48, 42, zoom3a) };
      if (t < 24.5) {
        const k = easeInOut((t - 23.5) / 1.0);
        return { pos: normPos.lerp(f1EngPos, k), look: normLook.lerp(f1EngLook, k), bg: k > 0.45 ? skyTex : bpTex, f1X: 1.0, nX: lerp(normXray, 1.0, k), fov: 48 + Math.sin(k * Math.PI) * 8 };
      }
      if (t < 32.0) return { pos: f1EngPos, look: f1EngLook, bg: skyTex, f1X: f1Xray, nX: 1.0, fov: lerp(48, 42, zoom3b) };
      if (t < 33.0) {
        const k = easeInOut((t - 32.0) / 1.0);
        return { pos: f1EngPos.lerp(outPos, k), look: f1EngLook.lerp(outLook, k), bg: skyTex, f1X: lerp(f1Xray, 1.0, k), nX: 1.0, fov: 48 + Math.sin(k * Math.PI) * 6 };
      }
      return { pos: outPos, look: outLook, bg: skyTex, f1X: 1.0, nX: 1.0, fov: 50 };
    }

    let rafId = 0;
    const renderLoop = () => {
      const t = stateRef.current.sec;
      const { pos, look, bg, f1X, nX, fov } = getCameraPose(t);
      scene.background = bg;
      scene.fog.color.set(bg === bpTex ? '#090D16' : '#B5D4F0');
      if (Math.abs(camera.fov - fov) > 0.05) {
        camera.fov = fov;
        camera.updateProjectionMatrix();
      }
      camera.position.copy(pos);
      camera.lookAt(look);

      trackWorld.visible = t < 4.9 || t >= 23.3;
      bikeWorld.visible = t >= 3.5 && t <= 16.8;
      normalWorld.visible = t >= 15.2 && t <= 24.8;

      f1Blue.opacity = f1X;
      f1Light.opacity = f1X;
      f1White.opacity = f1X;
      v10Group.visible = f1X < 0.92;

      sedanRed.opacity = nX;
      i4Group.visible = nX < 0.92;
      engineSpot.position.set(look.x, look.y + 1.1, look.z);

      asphaltTex.offset.y = -(t * 5.0) % 1;
      scrollGroup.position.z = -(t * 28) % 4.0;
      streaks.forEach((st, i) => {
        st.position.z = 12 - ((t * 36 + i * 4.2) % 48);
      });
      gantry.visible = t >= 32.0;
      if (t >= 32.0) gantry.position.z = 12 - ((t - 32.0) * 18) % 45;
      f1Wheels.forEach((w) => { w.rotation.x = t * 32; });
      car.position.y = Math.sin(t * 54) * 0.006;

      const pb = clamp((t - 4.2) / 11.8, 0, 1);
      const spdB = 1.6 + pb * pb * 22.0;
      wheelGroup.rotation.z = -t * spdB;
      card.rotation.x = Math.sin(t * spdB * 6.5) * 0.24;
      ditherRings.forEach(({ sp, spMat, offset }) => {
        const ph = (t * spdB * 0.65 + offset) % 1;
        sp.scale.set(0.6 + ph * 2.5, 0.6 + ph * 2.5, 1);
        spMat.opacity = (1 - ph) * 0.85;
      });

      const pn = clamp((t - 16.0) / 8.0, 0, 1);
      const spdN = 4.0 + pn * pn * 14.0;
      sedanWheels.forEach((sw) => { sw.rotation.x = t * 12; });
      i4CamGear.rotation.z = t * spdN * 0.5;
      i4Pistons.forEach(({ pis, flash, idx }) => {
        const ph = t * spdN + idx * 1.57;
        pis.position.y = Math.sin(ph) * 0.26;
        flash.visible = Math.sin(ph) > 0.72;
      });

      const pe = clamp((t - 24.0) / 8.5, 0, 1);
      const spdE = 18.0 + pe * pe * 48.0;
      crank.rotation.z = t * spdE;
      v10Pistons.forEach(({ pis, flash, idx }) => {
        const ph = t * spdE + idx * 0.63;
        pis.position.y = Math.sin(ph) * 0.28;
        flash.visible = Math.sin(ph) > 0.76;
      });
      exhaustPlumes.forEach(({ sp, spMat, bank, idx }) => {
        const ph = (t * (3.5 + pe * 7.0) + idx * 0.16) % 1;
        sp.position.set(bank * 0.65, 0.05 + ph * 0.25, -1.6 - ph * 2.4);
        const sc = 0.75 + ph * 1.15;
        sp.scale.set(sc, sc, 1);
        spMat.opacity = (1 - ph) * 0.95;
      });

      renderer.render(scene, camera);
      rafId = requestAnimationFrame(renderLoop);
    };
    renderLoop();

    return () => {
      cancelAnimationFrame(rafId);
      renderer.dispose();
    };
  }, []);

  return React.createElement('div', {
    ref: mountRef,
    style: { width: '100%', height: '100%', overflow: 'hidden' },
  });
}
