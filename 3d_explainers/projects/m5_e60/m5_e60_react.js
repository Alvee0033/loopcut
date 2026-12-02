import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

// ============================================================================
// HIGH-DETAIL 5-ACT BMW M5 E60 (S85 V10) EXPLAINER — MECANORAMA STYLE
// Semi-Pixelated 340x604 ACES PBR • Bayer-Dithered Combustion • 3D Fly-Throughs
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
  ctx.fillStyle = 'rgba(248,250,252,0.55)';
  ctx.fillRect(18, 0, 8, 512);
  ctx.fillRect(486, 0, 8, 512);
  // Autobahn dashed center line
  ctx.fillStyle = 'rgba(248,250,252,0.75)';
  for (let y = 24; y < 512; y += 128) {
    ctx.fillRect(252, y, 8, 64);
  }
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
  ctx.fillStyle = '#52525B';
  ctx.fillRect(0, 0, 512, 256);
  const cols = ['#CBD5E1', '#1D4ED8', '#2563EB', '#D97706', '#94A3B8', '#E2E8F0', '#334155'];
  for (let row = 0; row < 6; row++) {
    const y0 = row * 42;
    ctx.fillStyle = '#3F3F46';
    ctx.fillRect(0, y0, 512, 14);
    ctx.fillStyle = '#64748B';
    ctx.fillRect(0, y0 + 14, 512, 28);
    for (let x = 6; x < 508; x += 18) {
      const shirt = cols[(x * 7 + row * 13) % cols.length];
      ctx.fillStyle = shirt;
      ctx.fillRect(x, y0 + 18, 11, 18);
      ctx.fillStyle = '#E2C7B0';
      ctx.fillRect(x + 2, y0 + 10, 7, 7);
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
  tex.magFilter = THREE.NearestFilter;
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

// Helper: Build a detailed BMW E60 Sedan shell (isM5 = true for Interlagos Blue M5, false for Silver 525i)
function buildE60Body({ isM5, bodyMat, trimMat, chrome, darkAlloy, glassMat, carbon, angelMat, brakeGlow }) {
  const car = new THREE.Group();

  // Floorpan & Rocker Skirts
  const floor = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.12, 4.38), carbon);
  floor.position.set(0, 0.24, 0);
  floor.castShadow = true;
  car.add(floor);

  // Lower sculpted body tub
  const lowerBody = new THREE.Mesh(new THREE.BoxGeometry(1.80, 0.44, 4.46), bodyMat);
  lowerBody.position.set(0, 0.50, 0);
  lowerBody.castShadow = true;
  car.add(lowerBody);

  // M5 Flared Front & Rear Fenders
  const flareW = isM5 ? 1.88 : 1.81;
  for (const fz of [1.38, -1.36]) {
    const fender = new THREE.Mesh(new THREE.BoxGeometry(flareW, 0.30, 0.96), bodyMat);
    fender.position.set(0, 0.48, fz);
    fender.castShadow = true;
    car.add(fender);
  }

  // Sculpted Hood (slopes forward, with M5 power dome)
  const hood = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.12, 1.56), bodyMat);
  hood.position.set(0, 0.74, 1.38);
  hood.rotation.x = 0.08;
  hood.castShadow = true;
  car.add(hood);
  if (isM5) {
    const powerDome = new THREE.Mesh(new THREE.BoxGeometry(0.68, 0.06, 1.18), bodyMat);
    powerDome.position.set(0, 0.80, 1.28);
    powerDome.rotation.x = 0.08;
    car.add(powerDome);
  }

  // Cabin Greenhouse (Hofmeister Kink silhouette)
  const cabin = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.48, 1.82), glassMat);
  cabin.position.set(0, 0.98, -0.18);
  cabin.castShadow = true;
  car.add(cabin);

  const roof = new THREE.Mesh(new THREE.BoxGeometry(1.40, 0.08, 1.52), bodyMat);
  roof.position.set(0, 1.23, -0.22);
  roof.castShadow = true;
  car.add(roof);

  // A, B, C Pillars (Hofmeister kink angled C-pillar)
  for (const sx of [-1, 1]) {
    const aPillar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.52, 0.12), bodyMat);
    aPillar.position.set(sx * 0.71, 0.98, 0.62);
    aPillar.rotation.x = -0.52;
    car.add(aPillar);

    const bPillar = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.48, 0.12), trimMat);
    bPillar.position.set(sx * 0.72, 0.98, -0.12);
    car.add(bPillar);

    const cPillar = new THREE.Mesh(new THREE.BoxGeometry(0.09, 0.54, 0.22), bodyMat);
    cPillar.position.set(sx * 0.71, 0.98, -0.96);
    cPillar.rotation.x = 0.56;
    car.add(cPillar);

    // Side M-Mirrors (twin-stalk aerodynamic M5 mirrors)
    const mirror = new THREE.Mesh(new THREE.BoxGeometry(0.20, 0.11, 0.15), bodyMat);
    mirror.position.set(sx * 0.92, 0.80, 0.55);
    car.add(mirror);

    // M5 Signature Front Fender Side Gills
    if (isM5) {
      const gill = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.09, 0.28), carbon);
      gill.position.set(sx * 0.94, 0.58, 0.86);
      car.add(gill);
      const gillBar = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.025, 0.30), chrome);
      gillBar.position.set(sx * 0.945, 0.58, 0.86);
      car.add(gillBar);
    }
  }

  // Trunk Deck & M5 Lip Spoiler
  const trunk = new THREE.Mesh(new THREE.BoxGeometry(1.66, 0.16, 0.88), bodyMat);
  trunk.position.set(0, 0.76, -1.72);
  trunk.castShadow = true;
  car.add(trunk);
  if (isM5) {
    const lip = new THREE.Mesh(new THREE.BoxGeometry(1.48, 0.06, 0.12), bodyMat);
    lip.position.set(0, 0.86, -2.14);
    car.add(lip);
  }

  // Iconic BMW Twin Kidney Grilles
  for (const sx of [-1, 1]) {
    const kFrame = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.19, 0.06), chrome);
    kFrame.position.set(sx * 0.21, 0.56, 2.23);
    car.add(kFrame);
    const kCore = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.14, 0.07), carbon);
    kCore.position.set(sx * 0.21, 0.56, 2.235);
    car.add(kCore);
  }

  // Aggressive M5 Front Bumper Intakes (3 wide intakes) vs Standard 525i
  const intakeW = isM5 ? 1.54 : 1.24;
  const lowerInt = new THREE.Mesh(new THREE.BoxGeometry(intakeW, 0.16, 0.08), carbon);
  lowerInt.position.set(0, 0.32, 2.23);
  car.add(lowerInt);
  if (isM5) {
    const splitter = new THREE.Mesh(new THREE.BoxGeometry(1.76, 0.05, 0.14), carbon);
    splitter.position.set(0, 0.21, 2.22);
    car.add(splitter);
  }

  // Iconic E60 Swept Headlights + Quad Halo "Angel Eyes"
  for (const sx of [-1, 1]) {
    const hlHousing = new THREE.Mesh(new THREE.BoxGeometry(0.42, 0.14, 0.22), glassMat);
    hlHousing.position.set(sx * 0.62, 0.58, 2.15);
    hlHousing.rotation.y = sx * 0.18;
    car.add(hlHousing);

    for (const rx of [-0.08, 0.08]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.048, 0.012, 8, 18), angelMat);
      ring.position.set(sx * 0.62 + rx, 0.58, 2.26);
      ring.rotation.y = sx * 0.18;
      car.add(ring);
    }

    // E60 L-shaped LED Taillights
    const tl = new THREE.Mesh(new THREE.BoxGeometry(0.44, 0.13, 0.08), brakeGlow);
    tl.position.set(sx * 0.64, 0.66, -2.23);
    car.add(tl);
  }

  // Rear Diffuser + Exhausts (Quad Chrome for M5, Single Twin-Tip for 525i)
  const rearDiff = new THREE.Mesh(new THREE.BoxGeometry(1.52, 0.16, 0.12), carbon);
  rearDiff.position.set(0, 0.27, -2.22);
  car.add(rearDiff);

  const tipXs = isM5 ? [-0.62, -0.46, 0.46, 0.62] : [-0.56, -0.44];
  for (const tx of tipXs) {
    const tip = new THREE.Mesh(new THREE.CylinderGeometry(0.052, 0.052, 0.22, 12).rotateX(Math.PI / 2), chrome);
    tip.position.set(tx, 0.25, -2.26);
    car.add(tip);
  }

  // BMW Style 166 10-Spoke M5 Alloy Wheels (or 5-spoke 525i) + Slotted Brake Discs
  const wheels = [];
  const tireGeo = new THREE.CylinderGeometry(0.36, 0.36, 0.25, 28).rotateZ(Math.PI / 2);
  const rimBarrel = new THREE.TorusGeometry(0.24, 0.025, 8, 24).rotateY(Math.PI / 2);
  const spokeGeo = new THREE.BoxGeometry(0.032, 0.46, 0.036);
  const discGeo = new THREE.CylinderGeometry(0.20, 0.20, 0.04, 18).rotateZ(Math.PI / 2);
  const hubGeo = new THREE.CylinderGeometry(0.065, 0.065, 0.26, 12).rotateZ(Math.PI / 2);
  const archGeo = new THREE.TorusGeometry(0.42, 0.042, 8, 16, Math.PI).rotateY(Math.PI / 2);
  const caliperMat = isM5 ? new THREE.MeshBasicMaterial({ color: '#F59E0B' }) : darkAlloy;
  const numSpokes = isM5 ? 5 : 3; // 5 pairs = 10 spokes!

  for (const [wx, wz] of [[-0.90, 1.38], [0.90, 1.38], [-0.90, -1.36], [0.90, -1.36]]) {
    const arch = new THREE.Mesh(archGeo, bodyMat);
    arch.position.set(wx > 0 ? wx + 0.02 : wx - 0.02, 0.36, wz);
    car.add(arch);

    const caliper = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.12, 0.09), caliperMat);
    caliper.position.set(wx * 0.92, 0.36, wz - 0.12);
    car.add(caliper);

    const w = new THREE.Mesh(tireGeo, carbon);
    w.position.set(wx, 0.36, wz);
    w.castShadow = true;
    w.add(new THREE.Mesh(rimBarrel, chrome));
    for (let sp = 0; sp < numSpokes; sp++) {
      const spoke = new THREE.Mesh(spokeGeo, chrome);
      spoke.position.x = wx > 0 ? 0.08 : -0.08;
      spoke.rotation.x = (sp * Math.PI) / numSpokes;
      w.add(spoke);
    }
    w.add(new THREE.Mesh(hubGeo, darkAlloy));
    const disc = new THREE.Mesh(discGeo, chrome);
    disc.position.x = wx > 0 ? -0.02 : 0.02;
    w.add(disc);
    car.add(w);
    wheels.push(w);
  }

  return { car, wheels, bodyParts: [lowerBody, hood, roof, trunk] };
}

export function M5E60Stage({ sec }) {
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
    renderer.toneMappingExposure = 1.18;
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

    // 3-Point Studio + Track PBR Lighting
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
    const engineSpot = new THREE.PointLight('#F59E0B', 2.6, 9);
    scene.add(engineSpot);

    const carbon = new THREE.MeshStandardMaterial({ color: '#111827', metalness: 0.35, roughness: 0.52 });
    const chrome = new THREE.MeshStandardMaterial({ color: '#F1F5F9', metalness: 0.96, roughness: 0.1 });
    const darkAlloy = new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.86, roughness: 0.22 });
    const orangeMat = new THREE.MeshStandardMaterial({ color: '#F59E0B', metalness: 0.45, roughness: 0.26 });
    const brassMat = new THREE.MeshStandardMaterial({ color: '#D97706', metalness: 0.88, roughness: 0.2 });
    const glassMat = new THREE.MeshPhysicalMaterial({ color: '#0F172A', metalness: 0.12, roughness: 0.06, clearcoat: 1.0 });
    const angelMat = new THREE.MeshBasicMaterial({ color: '#FEF08A' });
    const brakeGlow = new THREE.MeshBasicMaterial({ color: '#EF4444' });
    const sleeveMat = new THREE.MeshPhysicalMaterial({
      color: '#93C5FD', transparent: true, opacity: 0.35, roughness: 0.15, metalness: 0.25,
    });
    const pistonMat = new THREE.MeshStandardMaterial({ color: '#F8FAFC', metalness: 0.95, roughness: 0.15 });

    // ========================================================================
    // ZONE 1 (0, 0, 0): AUTOBAHN / TRACK + BMW M5 E60 + S85 5.0L V10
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
    const blueGuard = new THREE.MeshStandardMaterial({ color: '#1D4ED8', roughness: 0.55 });
    const whiteMat = new THREE.MeshStandardMaterial({ color: '#F1F5F9', roughness: 0.65 });
    for (let i = 0; i < 48; i++) {
      const z = -i * 2.0 + 30;
      const kNear = new THREE.Mesh(new THREE.BoxGeometry(1.4, 0.06, 1.95), i % 2 === 0 ? blueGuard : whiteMat);
      kNear.position.set(5.1, 0.03, z);
      scrollGroup.add(kNear);
      const kFar = new THREE.Mesh(new THREE.BoxGeometry(1.0, 0.06, 1.95), i % 2 === 0 ? blueGuard : whiteMat);
      kFar.position.set(-4.8, 0.03, z);
      scrollGroup.add(kFar);
    }
    const streakMat = new THREE.MeshBasicMaterial({ color: '#E2E8F0', transparent: true, opacity: 0.26 });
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

    // BMW M5 E60 (Interlagos Blue Metallic)
    const m5Blue = new THREE.MeshPhysicalMaterial({
      color: '#1D4ED8', metalness: 0.62, roughness: 0.16, clearcoat: 0.96, transparent: true, opacity: 1.0,
    });
    const m5Trim = new THREE.MeshPhysicalMaterial({
      color: '#1E3A8A', metalness: 0.5, roughness: 0.25, clearcoat: 0.8, transparent: true, opacity: 1.0,
    });
    const { car: m5Car, wheels: m5Wheels } = buildE60Body({
      isM5: true, bodyMat: m5Blue, trimMat: m5Trim, chrome, darkAlloy, glassMat, carbon, angelMat, brakeGlow,
    });

    // S85 5.0L 90-DEGREE V10 ENGINE + 10 INDIVIDUAL THROTTLE BODIES (Inside M5 Front Bay!)
    const v10Group = new THREE.Group();
    v10Group.position.set(0, 0.54, 1.32);
    v10Group.scale.set(0.38, 0.38, 0.38);
    v10Group.visible = false;

    const v10Block = new THREE.Mesh(new THREE.BoxGeometry(1.15, 0.72, 2.75), darkAlloy);
    v10Block.position.y = -0.25;
    v10Group.add(v10Block);

    const crank = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 2.95, 16).rotateX(Math.PI / 2), chrome);
    crank.position.y = -0.35;
    v10Group.add(crank);

    // Twin Carbon Airbox Plenums (Iconic S85 V10 ///M Power Plenums)
    const v10Pistons = [];
    const itbValves = [];
    for (const bank of [-1, 1]) {
      const bankG = new THREE.Group();
      bankG.rotation.z = bank * 0.785; // 90-deg V10 (45 deg per bank)

      // 5-into-1 stainless exhaust manifold
      const header = new THREE.Mesh(new THREE.CylinderGeometry(0.13, 0.16, 2.4, 12).rotateX(Math.PI / 2), orangeMat);
      header.position.set(bank * 0.48, 0.12, 0);
      bankG.add(header);

      for (let c = 0; c < 5; c++) {
        const cz = (c - 2) * 0.52;
        const cyl = new THREE.Group();
        cyl.position.set(0, 0.44, cz);
        cyl.add(new THREE.Mesh(new THREE.CylinderGeometry(0.21, 0.21, 0.85, 12, 1, true), sleeveMat));
        const pis = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.24, 12), pistonMat);
        cyl.add(pis);
        const flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: ditherTex, transparent: true, blending: THREE.AdditiveBlending }));
        flash.scale.set(0.75, 0.75, 1);
        flash.position.y = 0.34;
        cyl.add(flash);
        bankG.add(cyl);
        v10Pistons.push({ pis, flash, idx: c + (bank > 0 ? 5 : 0) });

        // Individual Throttle Body (ITB) Stack + Butterfly Valve
        const stack = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.09, 0.32, 12), brassMat);
        stack.position.set(-bank * 0.16, 0.95, cz);
        stack.rotation.z = bank * 0.32;
        const bfly = new THREE.Mesh(new THREE.CylinderGeometry(0.09, 0.09, 0.02, 10), chrome);
        bfly.position.set(0, 0.08, 0);
        stack.add(bfly);
        bankG.add(stack);
        itbValves.push({ bfly, idx: c + (bank > 0 ? 5 : 0) });
      }
      v10Group.add(bankG);
    }
    m5Car.add(v10Group);

    // Quad Exhaust Bayer-Dithered Plumes (M5 Full-Throttle Scream)
    const exhaustPlumes = [];
    for (const ex of [-0.62, -0.46, 0.46, 0.62]) {
      for (let p = 0; p < 4; p++) {
        const spMat = new THREE.SpriteMaterial({ map: ditherTex, transparent: true, blending: THREE.AdditiveBlending, opacity: 0.9 });
        const sp = new THREE.Sprite(spMat);
        sp.position.set(ex, 0.26, -2.35 - p * 0.45);
        m5Car.add(sp);
        exhaustPlumes.push({ sp, spMat, ex, idx: p });
      }
    }

    trackWorld.add(m5Car);
    scene.add(trackWorld);

    // ========================================================================
    // ZONE 2 (-65, 22, -45): 10-ITB & 90° V10 CRANKSHAFT ANALOGY (Act 2: 4.2-16s)
    // ========================================================================
    const itbWorld = new THREE.Group();
    itbWorld.position.set(-65, 22, -45);

    const crankDisplay = new THREE.Group();
    const crankShaft = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 4.4, 20).rotateX(Math.PI / 2), chrome);
    crankDisplay.add(crankShaft);

    const demoStacks = [];
    const ditherRings = [];
    for (let i = 0; i < 10; i++) {
      const bank = i < 5 ? -1 : 1;
      const c = i % 5;
      const cz = (c - 2) * 0.72;
      const arm = new THREE.Group();
      arm.position.set(0, 0, cz);
      arm.rotation.z = bank * 0.785;

      const rod = new THREE.Mesh(new THREE.BoxGeometry(0.12, 0.95, 0.12), darkAlloy);
      rod.position.y = 0.55;
      arm.add(rod);

      const pHead = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.28, 16), pistonMat);
      pHead.position.y = 1.08;
      arm.add(pHead);

      const trumpet = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.14, 0.55, 16, 1, true), brassMat);
      trumpet.position.y = 1.65;
      arm.add(trumpet);

      const valve = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.15, 0.03, 14), orangeMat);
      valve.position.y = 1.52;
      arm.add(valve);

      const flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: ditherTex, transparent: true, blending: THREE.AdditiveBlending }));
      flash.scale.set(1.05, 1.05, 1);
      flash.position.y = 1.98;
      arm.add(flash);

      crankDisplay.add(arm);
      demoStacks.push({ pHead, valve, flash, idx: i });
    }
    for (let r = 0; r < 5; r++) {
      const spMat = new THREE.SpriteMaterial({ map: ditherTex, transparent: true, blending: THREE.AdditiveBlending, opacity: 0.7 });
      const sp = new THREE.Sprite(spMat);
      sp.position.set(0, 1.9, 0);
      crankDisplay.add(sp);
      ditherRings.push({ sp, spMat, offset: r / 5 });
    }
    itbWorld.add(crankDisplay);
    scene.add(itbWorld);

    // ========================================================================
    // ZONE 3 (35, 10, -18): BMW 525i SEDAN + INLINE-6 X-RAY (Act 3A: 16-24s)
    // ========================================================================
    const normalWorld = new THREE.Group();
    normalWorld.position.set(35, 10, -18);

    const nRoad = new THREE.Mesh(
      new THREE.PlaneGeometry(16, 50),
      new THREE.MeshStandardMaterial({ map: asphaltTex, roughness: 0.85 })
    );
    nRoad.rotation.x = -Math.PI / 2;
    nRoad.receiveShadow = true;
    normalWorld.add(nRoad);

    const silver525 = new THREE.MeshPhysicalMaterial({
      color: '#CBD5E1', metalness: 0.65, roughness: 0.22, clearcoat: 0.9, transparent: true, opacity: 1.0,
    });
    const silverTrim = new THREE.MeshPhysicalMaterial({
      color: '#64748B', metalness: 0.5, roughness: 0.3, clearcoat: 0.7, transparent: true, opacity: 1.0,
    });
    const { car: sedan525, wheels: sedanWheels } = buildE60Body({
      isM5: false, bodyMat: silver525, trimMat: silverTrim, chrome, darkAlloy, glassMat, carbon, angelMat, brakeGlow,
    });

    // 2.5L Inline-6 inside 525i Front Hood + Single Throttle Body
    const i6Group = new THREE.Group();
    i6Group.position.set(0, 0.55, 1.38);
    i6Group.scale.set(0.30, 0.30, 0.30);
    i6Group.visible = false;

    const i6Block = new THREE.Mesh(new THREE.BoxGeometry(0.95, 0.85, 3.1), darkAlloy);
    i6Block.position.y = -0.22;
    i6Group.add(i6Block);

    const i6Plenum = new THREE.Mesh(new THREE.BoxGeometry(0.45, 0.32, 2.7), chrome);
    i6Plenum.position.set(-0.52, 0.65, 0);
    i6Group.add(i6Plenum);

    const singleTB = new THREE.Mesh(new THREE.CylinderGeometry(0.18, 0.18, 0.28, 14).rotateX(Math.PI / 2), orangeMat);
    singleTB.position.set(-0.52, 0.65, 1.48);
    i6Group.add(singleTB);

    const i6Pistons = [];
    for (let c = 0; c < 6; c++) {
      const cz = (c - 2.5) * 0.46;
      const cyl = new THREE.Group();
      cyl.position.set(0, 0.26, cz);
      cyl.add(new THREE.Mesh(new THREE.CylinderGeometry(0.19, 0.19, 0.85, 12, 1, true), sleeveMat));
      const pis = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.24, 12), pistonMat);
      cyl.add(pis);
      const flash = new THREE.Sprite(new THREE.SpriteMaterial({ map: ditherTex, transparent: true, blending: THREE.AdditiveBlending }));
      flash.scale.set(0.72, 0.72, 1);
      flash.position.y = 0.36;
      cyl.add(flash);
      i6Group.add(cyl);
      i6Pistons.push({ pis, flash, idx: c });
    }
    sedan525.add(i6Group);
    normalWorld.add(sedan525);
    scene.add(normalWorld);

    // ========================================================================
    // SEAMLESS 5-ACT 3D CAMERA CHOREOGRAPHY + FOV BREATHING
    // ========================================================================
    function getCameraPose(t) {
      // Act 1: M5 E60 Autobahn Hook (0 - 4.2s)
      const p1 = clamp(t / 3.8, 0, 1);
      const a1 = lerp(0.55, 0.95, p1);
      const trackPos = new THREE.Vector3(Math.sin(a1) * 9.8, lerp(2.15, 1.85, p1), 0.35 + Math.cos(a1) * 9.8);
      const trackLook = new THREE.Vector3(0.0, 0.62, 0.2);

      // Act 2: 360 Orbit around 10-ITB V10 Crankshaft Analogy (4.2 - 16.0s)
      const p2 = clamp((t - 4.2) / 11.8, 0, 1);
      const orbit2 = p2 * Math.PI * 2.0 + 0.4;
      const rad2 = lerp(6.8, 5.4, Math.sin(p2 * Math.PI));
      const itbPos = new THREE.Vector3(-65 + Math.sin(orbit2) * rad2, 22 + lerp(1.6, 2.2, Math.sin(p2 * Math.PI)), -45 + Math.cos(orbit2) * rad2);
      const itbLook = new THREE.Vector3(-65, 22 + 0.6, -45);

      // Act 3A: 525i Sedan -> Zoom into Inline-6 X-Ray (16.0 - 24.0s)
      const p3a = clamp((t - 16.0) / 8.0, 0, 1);
      const zoom3a = easeInOut(clamp((t - 17.6) / 1.9, 0, 1));
      const ang3a = lerp(0.72, -0.62, p3a);
      const rad3a = lerp(9.4, 3.2, zoom3a);
      const normLookZ = -18 + lerp(0.15, 1.35, zoom3a);
      const normPos = new THREE.Vector3(35 + Math.sin(ang3a) * rad3a, 10 + lerp(2.2, 1.65, zoom3a), normLookZ + Math.cos(ang3a) * rad3a);
      const normLook = new THREE.Vector3(35, 10 + 0.58, normLookZ);
      const normXray = lerp(1.0, 0.16, zoom3a);

      // Act 3B: M5 E60 S85 V10 X-Ray Front Bay Zoom (24.0 - 32.5s)
      const p3b = clamp((t - 24.0) / 8.5, 0, 1);
      const zoom3b = easeInOut(clamp((t - 24.6) / 1.8, 0, 1));
      const ang3b = lerp(0.65, -0.85, p3b);
      const rad3b = lerp(7.2, 3.1, zoom3b);
      const m5LookZ = lerp(0.2, 1.32, zoom3b);
      const m5EngPos = new THREE.Vector3(Math.sin(ang3b) * rad3b, lerp(2.05, 1.78, zoom3b), m5LookZ + Math.cos(ang3b) * rad3b);
      const m5EngLook = new THREE.Vector3(0, 0.54, m5LookZ);
      const m5Xray = lerp(1.0, 0.14, zoom3b);

      // Act 4: Full-Throttle Payoff — Rear-3/4 + Side Hero Pullback (32.5 - 41.5s)
      const p4 = clamp((t - 32.5) / 9.0, 0, 1);
      const outPos = new THREE.Vector3(lerp(5.8, 7.8, p4), lerp(1.65, 2.15, p4), lerp(-6.8, -8.8, p4));
      const outLook = new THREE.Vector3(0.0, 0.58, -0.4);

      if (t < 3.7) return { pos: trackPos, look: trackLook, bg: skyTex, m5X: 1.0, nX: 1.0, fov: 48 };
      if (t < 4.7) {
        const k = easeInOut((t - 3.7) / 1.0);
        return { pos: trackPos.lerp(itbPos, k), look: trackLook.lerp(itbLook, k), bg: k > 0.45 ? bpTex : skyTex, m5X: 1.0, nX: 1.0, fov: 48 + Math.sin(k * Math.PI) * 8 };
      }
      if (t < 15.5) return { pos: itbPos, look: itbLook, bg: bpTex, m5X: 1.0, nX: 1.0, fov: 48 };
      if (t < 16.5) {
        const k = easeInOut((t - 15.5) / 1.0);
        return { pos: itbPos.lerp(normPos, k), look: itbLook.lerp(normLook, k), bg: bpTex, m5X: 1.0, nX: 1.0, fov: 48 + Math.sin(k * Math.PI) * 8 };
      }
      if (t < 23.5) return { pos: normPos, look: normLook, bg: bpTex, m5X: 1.0, nX: normXray, fov: lerp(48, 42, zoom3a) };
      if (t < 24.5) {
        const k = easeInOut((t - 23.5) / 1.0);
        return { pos: normPos.lerp(m5EngPos, k), look: normLook.lerp(m5EngLook, k), bg: k > 0.45 ? skyTex : bpTex, m5X: 1.0, nX: lerp(normXray, 1.0, k), fov: 48 + Math.sin(k * Math.PI) * 8 };
      }
      if (t < 32.0) return { pos: m5EngPos, look: m5EngLook, bg: skyTex, m5X: m5Xray, nX: 1.0, fov: lerp(48, 42, zoom3b) };
      if (t < 33.0) {
        const k = easeInOut((t - 32.0) / 1.0);
        return { pos: m5EngPos.lerp(outPos, k), look: m5EngLook.lerp(outLook, k), bg: skyTex, m5X: lerp(m5Xray, 1.0, k), nX: 1.0, fov: 48 + Math.sin(k * Math.PI) * 7 };
      }
      return { pos: outPos, look: outLook, bg: skyTex, m5X: 1.0, nX: 1.0, fov: 50 };
    }

    let rafId = 0;
    const renderLoop = () => {
      const t = stateRef.current.sec;
      const { pos, look, bg, m5X, nX, fov } = getCameraPose(t);
      scene.background = bg;
      scene.fog.color.set(bg === bpTex ? '#090D16' : '#B5D4F0');
      if (Math.abs(camera.fov - fov) > 0.05) {
        camera.fov = fov;
        camera.updateProjectionMatrix();
      }
      camera.position.copy(pos);
      camera.lookAt(look);

      // Zone visibility gating
      trackWorld.visible = t < 4.9 || t >= 23.3;
      itbWorld.visible = t >= 3.5 && t <= 16.8;
      normalWorld.visible = t >= 15.2 && t <= 24.8;

      m5Blue.opacity = m5X;
      m5Trim.opacity = m5X;
      v10Group.visible = m5X < 0.92;

      silver525.opacity = nX;
      silverTrim.opacity = nX;
      i6Group.visible = nX < 0.92;
      engineSpot.position.set(look.x, look.y + 1.1, look.z);

      // Track scrolling & M5 wheels
      asphaltTex.offset.y = -(t * 5.0) % 1;
      scrollGroup.position.z = -(t * 28) % 4.0;
      streaks.forEach((st, i) => {
        st.position.z = 12 - ((t * 36 + i * 4.2) % 48);
      });
      gantry.visible = t >= 32.0;
      if (t >= 32.0) gantry.position.z = 12 - ((t - 32.0) * 18) % 45;
      m5Wheels.forEach((w) => { w.rotation.x = t * 28; });
      m5Car.position.y = Math.sin(t * 48) * 0.005;

      // Act 2: 10-ITB V10 Crankshaft Analogy
      const pb = clamp((t - 4.2) / 11.8, 0, 1);
      const spdB = 3.0 + pb * pb * 24.0;
      crankShaft.rotation.z = t * spdB;
      demoStacks.forEach(({ pHead, valve, flash, idx }) => {
        const ph = t * spdB + idx * 0.63;
        pHead.position.y = 1.05 + Math.sin(ph) * 0.22;
        valve.rotation.z = Math.sin(t * 2.2) * 0.6 + 0.6;
        flash.visible = Math.sin(ph) > 0.74;
      });
      ditherRings.forEach(({ sp, spMat, offset }) => {
        const ph = (t * spdB * 0.35 + offset) % 1;
        sp.scale.set(0.8 + ph * 2.6, 0.8 + ph * 2.6, 1);
        spMat.opacity = (1 - ph) * 0.75;
      });

      // Act 3A: 525i Inline-6
      const pn = clamp((t - 16.0) / 8.0, 0, 1);
      const spdN = 4.5 + pn * pn * 13.0;
      sedanWheels.forEach((sw) => { sw.rotation.x = t * 12; });
      i6Pistons.forEach(({ pis, flash, idx }) => {
        const ph = t * spdN + idx * 1.047;
        pis.position.y = Math.sin(ph) * 0.24;
        flash.visible = Math.sin(ph) > 0.74;
      });

      // Act 3B & 4: M5 S85 V10 + Quad Exhaust Flames
      const pe = clamp((t - 24.0) / 8.5, 0, 1);
      const spdE = 18.0 + pe * pe * 42.0;
      crank.rotation.z = t * spdE;
      v10Pistons.forEach(({ pis, flash, idx }) => {
        const ph = t * spdE + idx * 0.63;
        pis.position.y = Math.sin(ph) * 0.26;
        flash.visible = Math.sin(ph) > 0.76;
      });
      itbValves.forEach(({ bfly, idx }) => {
        bfly.rotation.z = 0.2 + pe * 1.2 + Math.sin(t * 8 + idx) * 0.1;
      });
      const showFlames = t >= 32.0;
      exhaustPlumes.forEach(({ sp, spMat, ex, idx }) => {
        sp.visible = showFlames;
        if (showFlames) {
          const ph = (t * 9.5 + idx * 0.24) % 1;
          sp.position.set(ex, 0.25 + ph * 0.14, -2.35 - ph * 1.5);
          const sc = 0.45 + ph * 0.75;
          sp.scale.set(sc, sc, 1);
          spMat.opacity = (1 - ph) * 0.92;
        }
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
