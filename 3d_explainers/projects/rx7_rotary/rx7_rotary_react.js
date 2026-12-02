import React, { useEffect, useRef } from 'react';
import * as THREE from 'three';

// ============================================================================
// MAZDA RX-7 FD3S — WANKEL ROTARY ENGINE PRINCIPLE (12-SCENE HYPER-DETAILED)
// Realistic FD3S Type-R • Projector Pop-Ups + Light Cones • Night Touge PBR
// Full DOHC 4-Stroke Piston Engine (Crankshaft + Valves + Intake/Exhaust + 4 Stages)
// True Epitrochoid Wankel 13B Cutaway + Sequential Twin-Turbos
// ============================================================================

export const TOTAL_DURATION = 60.0;

const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * clamp(t, 0, 1);
const easeInOut = (t) => {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};

function makeNightAsphaltTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0D1017';
  ctx.fillRect(0, 0, 512, 512);
  const g = ctx.createLinearGradient(0, 0, 512, 0);
  g.addColorStop(0, 'rgba(0,0,0,0.65)');
  g.addColorStop(0.5, 'rgba(30,41,59,0.22)');
  g.addColorStop(1, 'rgba(0,0,0,0.65)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 9000; i++) {
    const v = 10 + Math.floor(Math.random() * 16);
    ctx.fillStyle = `rgb(${v},${v + 2},${v + 5})`;
    ctx.fillRect(Math.random() * 512, Math.random() * 512, 2, 2);
  }
  ctx.fillStyle = 'rgba(250,204,21,0.85)';
  for (let y = 16; y < 512; y += 96) {
    ctx.fillRect(252, y, 8, 52);
  }
  ctx.fillStyle = 'rgba(248,250,252,0.5)';
  ctx.fillRect(20, 0, 7, 512);
  ctx.fillRect(485, 0, 7, 512);
  const tex = new THREE.CanvasTexture(c);
  tex.wrapS = tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(1, 22);
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  tex.anisotropy = 8;
  return tex;
}

function makeNightSkyTexture() {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 512;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 512);
  g.addColorStop(0, '#02040A');
  g.addColorStop(0.5, '#090E1C');
  g.addColorStop(0.85, '#171C36');
  g.addColorStop(1, '#262B52');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 512);
  return new THREE.CanvasTexture(c);
}

function makeBlueprintTexture() {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 512;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(256, 256, 30, 256, 256, 360);
  g.addColorStop(0, '#162134');
  g.addColorStop(1, '#050810');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 512);
  ctx.strokeStyle = 'rgba(56, 189, 248, 0.16)';
  ctx.lineWidth = 1;
  for (let i = 0; i <= 512; i += 32) {
    ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, 512); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(512, i); ctx.stroke();
  }
  return new THREE.CanvasTexture(c);
}

function makeDitherGlowTexture(palette = 'fire') {
  const c = document.createElement('canvas');
  c.width = 48; c.height = 48;
  const ctx = c.getContext('2d');
  const bayer = [[0, 8, 2, 10], [12, 4, 14, 6], [3, 11, 1, 9], [15, 7, 13, 5]];
  for (let y = 0; y < 48; y++) {
    for (let x = 0; x < 48; x++) {
      const dx = (x - 24) / 24, dy = (y - 24) / 24;
      const val = Math.max(0, 1 - Math.sqrt(dx * dx + dy * dy));
      if (val > (bayer[y % 4][x % 4] + 0.5) / 16) {
        if (palette === 'cyan') {
          ctx.fillStyle = val > 0.65 ? '#38BDF8' : val > 0.35 ? '#0EA5E9' : '#0284C7';
        } else if (palette === 'blueflame') {
          ctx.fillStyle = val > 0.65 ? '#FEF08A' : val > 0.35 ? '#38BDF8' : '#1D4ED8';
        } else if (palette === 'spark') {
          ctx.fillStyle = val > 0.5 ? '#FFFFFF' : '#7DD3FC';
        } else {
          ctx.fillStyle = val > 0.65 ? '#FDE047' : val > 0.35 ? '#F59E0B' : '#EA580C';
        }
        ctx.fillRect(x, y, 1, 1);
      }
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.magFilter = THREE.NearestFilter;
  tex.minFilter = THREE.NearestFilter;
  return tex;
}

function makeSoftGlowTexture(palette = 'fire') {
  const c = document.createElement('canvas');
  c.width = 128; c.height = 128;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(64, 64, 2, 64, 64, 62);
  if (palette === 'cyan') {
    g.addColorStop(0, 'rgba(14,165,233,0.85)');
    g.addColorStop(0.42, 'rgba(2,132,199,0.56)');
    g.addColorStop(0.78, 'rgba(3,105,161,0.18)');
    g.addColorStop(1, 'rgba(2,132,199,0.0)');
  } else if (palette === 'amber') {
    g.addColorStop(0, 'rgba(245,158,11,0.86)');
    g.addColorStop(0.42, 'rgba(217,119,6,0.56)');
    g.addColorStop(0.78, 'rgba(180,83,9,0.18)');
    g.addColorStop(1, 'rgba(217,119,6,0.0)');
  } else if (palette === 'spark') {
    g.addColorStop(0, 'rgba(56,189,248,0.88)');
    g.addColorStop(0.35, 'rgba(14,165,233,0.62)');
    g.addColorStop(0.72, 'rgba(2,132,199,0.18)');
    g.addColorStop(1, 'rgba(14,165,233,0.0)');
  } else if (palette === 'blueflame') {
    g.addColorStop(0, 'rgba(224,242,254,0.90)');
    g.addColorStop(0.35, 'rgba(56,189,248,0.55)');
    g.addColorStop(0.72, 'rgba(245,158,11,0.25)');
    g.addColorStop(1, 'rgba(234,88,12,0.0)');
  } else {
    g.addColorStop(0, 'rgba(234,88,12,0.88)');
    g.addColorStop(0.40, 'rgba(220,38,38,0.58)');
    g.addColorStop(0.76, 'rgba(154,52,18,0.20)');
    g.addColorStop(1, 'rgba(194,65,12,0.0)');
  }
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 128, 128);
  const tex = new THREE.CanvasTexture(c);
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return tex;
}

function makeSodiumPoolTexture(inner = 'rgba(253,224,71,0.58)', mid = 'rgba(245,158,11,0.34)', outer = 'rgba(234,88,12,0.0)') {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 6, 128, 128, 126);
  g.addColorStop(0, inner);
  g.addColorStop(0.35, mid);
  g.addColorStop(1, outer);
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  const tex = new THREE.CanvasTexture(c);
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return tex;
}

function makeIntercoolerTexture() {
  const c = document.createElement('canvas');
  c.width = 256; c.height = 64;
  const ctx = c.getContext('2d');
  ctx.fillStyle = '#0F172A';
  ctx.fillRect(0, 0, 256, 64);
  for (let y = 2; y < 64; y += 7) {
    const g = ctx.createLinearGradient(0, y, 0, y + 4);
    g.addColorStop(0, '#F8FAFC');
    g.addColorStop(0.5, '#CBD5E1');
    g.addColorStop(1, '#64748B');
    ctx.fillStyle = g;
    ctx.fillRect(0, y, 256, 4);
    ctx.fillStyle = '#334155';
    for (let x = 2; x < 256; x += 6) {
      ctx.fillRect(x, y + 4, 2, 3);
    }
  }
  const tex = new THREE.CanvasTexture(c);
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.magFilter = THREE.LinearFilter;
  return tex;
}

function makeStudioEnvTexture(renderer) {
  const c = document.createElement('canvas');
  c.width = 512; c.height = 256;
  const ctx = c.getContext('2d');
  const g = ctx.createLinearGradient(0, 0, 0, 256);
  g.addColorStop(0, '#0F172A');
  g.addColorStop(0.22, '#475569');
  g.addColorStop(0.45, '#94A3B8');
  g.addColorStop(0.50, '#1E293B');
  g.addColorStop(0.55, '#090D16');
  g.addColorStop(1, '#020408');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 512, 256);
  // Crisp moonlight studio overhead softboxes + warm sodium streetlamp reflection streaks
  ctx.fillStyle = '#F8FAFC';
  ctx.fillRect(36, 22, 160, 20);
  ctx.fillRect(290, 28, 150, 16);
  ctx.fillStyle = '#FDE68A';
  ctx.fillRect(28, 68, 210, 14);
  ctx.fillStyle = '#F59E0B';
  ctx.fillRect(268, 72, 196, 12);
  ctx.fillStyle = '#38BDF8';
  ctx.fillRect(70, 114, 360, 6);
  const tex = new THREE.CanvasTexture(c);
  tex.mapping = THREE.EquirectangularReflectionMapping;
  const pmrem = new THREE.PMREMGenerator(renderer);
  const envRT = pmrem.fromEquirectangular(tex);
  tex.dispose();
  pmrem.dispose();
  return envRT.texture;
}

// Lower body beltline with true recessed wheel-arch cutouts
function buildFD3SLowerBody() {
  const s = new THREE.Shape();
  const rCut = 0.45; // shrinks by bevelSize 0.05 -> 0.40 clean wheel opening
  const cy = 0.35;
  const dy = cy - 0.22;
  const dx = Math.sqrt(rCut * rCut - dy * dy);
  const aStart = Math.PI + Math.asin(dy / rCut);
  const aEnd = -Math.asin(dy / rCut);

  s.moveTo(-2.08, 0.22);
  s.lineTo(-1.28 - dx, 0.22);
  for (let i = 1; i <= 20; i++) {
    const a = lerp(aStart, aEnd, i / 20);
    s.lineTo(-1.28 + rCut * Math.cos(a), cy + rCut * Math.sin(a));
  }
  s.lineTo(1.30 - dx, 0.22);
  for (let i = 1; i <= 20; i++) {
    const a = lerp(aStart, aEnd, i / 20);
    s.lineTo(1.30 + rCut * Math.cos(a), cy + rCut * Math.sin(a));
  }
  s.lineTo(2.06, 0.22);
  s.bezierCurveTo(2.18, 0.27, 2.20, 0.43, 2.04, 0.51); // sculpted bumper nose
  s.bezierCurveTo(1.68, 0.59, 1.25, 0.65, 0.72, 0.68); // low hood line
  s.lineTo(-0.55, 0.68); // beltline under side windows
  s.bezierCurveTo(-1.15, 0.72, -1.70, 0.71, -2.06, 0.65); // muscular rear haunch
  s.bezierCurveTo(-2.14, 0.56, -2.14, 0.36, -2.08, 0.22);

  const geo = new THREE.ExtrudeGeometry(s, {
    depth: 1.56,
    bevelEnabled: true,
    bevelThickness: 0.11,
    bevelSize: 0.05,
    bevelSegments: 4,
    curveSegments: 24,
  });
  geo.translate(0, 0, -0.78);
  geo.rotateY(-Math.PI / 2);
  return geo;
}

function buildWheelWellTubGeometry() {
  const s = new THREE.Shape();
  const r = 0.405;
  const yBot = -0.175; // relative to center y=0.35 -> world y=0.175 (above asphalt)
  const dx = Math.sqrt(r * r - yBot * yBot);
  const a0 = Math.asin(yBot / r);
  const a1 = Math.PI - a0;
  s.moveTo(-dx, yBot);
  s.lineTo(dx, yBot);
  for (let i = 1; i <= 20; i++) {
    const a = lerp(a0, a1, i / 20);
    s.lineTo(r * Math.cos(a), r * Math.sin(a));
  }
  const geo = new THREE.ExtrudeGeometry(s, { depth: 0.26, bevelEnabled: false });
  geo.translate(0, 0, -0.13);
  geo.rotateY(Math.PI / 2);
  return geo;
}

function buildMazdaBadge(chromeMat, darkMat) {
  const g = new THREE.Group();
  const backing = new THREE.Mesh(new THREE.CylinderGeometry(0.044, 0.044, 0.008, 18).rotateX(Math.PI / 2), darkMat);
  backing.scale.set(1.28, 0.94, 1);
  g.add(backing);
  const outer = new THREE.Mesh(new THREE.TorusGeometry(0.042, 0.0065, 8, 24), chromeMat);
  outer.scale.set(1.28, 0.94, 1);
  outer.position.z = 0.004;
  g.add(outer);
  for (const sx of [-1, 1]) {
    const wing = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.007, 0.007), chromeMat);
    wing.position.set(sx * 0.017, 0.005, 0.006);
    wing.rotation.z = sx * 0.62;
    g.add(wing);
  }
  return g;
}

function buildHelicalSpringGeometry(coilRadius = 0.125, wireRadius = 0.021, height = 0.56, turns = 5.5) {
  const pts = [];
  const segs = 72;
  for (let i = 0; i <= segs; i++) {
    const u = i / segs;
    const a = u * turns * Math.PI * 2;
    pts.push(new THREE.Vector3(coilRadius * Math.cos(a), u * height, coilRadius * Math.sin(a)));
  }
  const curve = new THREE.CatmullRomCurve3(pts);
  return new THREE.TubeGeometry(curve, segs, wireRadius, 8, false);
}

function buildExhaustHeaderGeometry() {
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0.56, 2.72, 0.0),
    new THREE.Vector3(1.06, 2.74, 0.0),
    new THREE.Vector3(1.42, 2.58, 0.08),
    new THREE.Vector3(1.64, 2.24, 0.16),
    new THREE.Vector3(1.74, 1.90, 0.22),
  ]);
  return new THREE.TubeGeometry(curve, 32, 0.19, 14, false);
}

// Closed exterior bitangent loop around 3 pulleys (crank -> inCam -> exCam -> crank)
function buildTimingBeltData(pulleys) {
  const segs = [];
  const tangents = [];
  for (let i = 0; i < pulleys.length; i++) {
    const p1 = pulleys[i];
    const p2 = pulleys[(i + 1) % pulleys.length];
    const dx = p2.x - p1.x;
    const dy = p2.y - p1.y;
    const dist = Math.hypot(dx, dy);
    const phi = Math.atan2(dy, dx);
    const alpha = Math.acos(clamp((p1.r - p2.r) / dist, -1, 1));
    const nAngle = phi + alpha; // left outer normal for clockwise pulley sequence
    const nx = Math.cos(nAngle);
    const ny = Math.sin(nAngle);
    tangents.push({
      p1x: p1.x + p1.r * nx, p1y: p1.y + p1.r * ny, a1: nAngle,
      p2x: p2.x + p2.r * nx, p2y: p2.y + p2.r * ny, a2: nAngle,
      len: Math.hypot((p2.x + p2.r * nx) - (p1.x + p1.r * nx), (p2.y + p2.r * ny) - (p1.y + p1.r * ny)),
    });
  }

  let totalLen = 0;
  for (let i = 0; i < pulleys.length; i++) {
    const tCurr = tangents[i];
    const tPrev = tangents[(i + pulleys.length - 1) % pulleys.length];
    const pul = pulleys[i];
    let arcStart = tPrev.a2;
    let arcEnd = tCurr.a1;
    while (arcEnd > arcStart) arcEnd -= Math.PI * 2;
    while (arcStart - arcEnd > Math.PI * 2) arcEnd += Math.PI * 2;
    const arcAng = arcStart - arcEnd;
    const arcLen = pul.r * arcAng;
    segs.push({ type: 'arc', cx: pul.x, cy: pul.y, r: pul.r, a0: arcStart, a1: arcEnd, len: arcLen, s0: totalLen });
    totalLen += arcLen;
    segs.push({ type: 'line', x0: tCurr.p1x, y0: tCurr.p1y, x1: tCurr.p2x, y1: tCurr.p2y, len: tCurr.len, s0: totalLen });
    totalLen += tCurr.len;
  }

  const sampleAt = (s, radiusOffset = 0) => {
    const d = ((s % totalLen) + totalLen) % totalLen;
    for (const seg of segs) {
      if (d <= seg.s0 + seg.len + 1e-6) {
        const u = clamp((d - seg.s0) / Math.max(1e-5, seg.len), 0, 1);
        if (seg.type === 'arc') {
          const a = lerp(seg.a0, seg.a1, u);
          const rr = seg.r + radiusOffset;
          return { x: seg.cx + rr * Math.cos(a), y: seg.cy + rr * Math.sin(a), angle: a - Math.PI / 2 };
        }
        const ldx = seg.x1 - seg.x0;
        const ldy = seg.y1 - seg.y0;
        const ll = Math.hypot(ldx, ldy);
        const nx = -ldy / ll;
        const ny = ldx / ll;
        return {
          x: lerp(seg.x0, seg.x1, u) + radiusOffset * nx,
          y: lerp(seg.y0, seg.y1, u) + radiusOffset * ny,
          angle: Math.atan2(ldy, ldx),
        };
      }
    }
    return { x: 0, y: 0, angle: 0 };
  };

  const outerShape = new THREE.Shape();
  const innerHole = new THREE.Path();
  const samples = 120;
  for (let i = 0; i <= samples; i++) {
    const dist = (i / samples) * totalLen;
    const po = sampleAt(dist, 0.058);
    const pi = sampleAt(dist, 0.0);
    if (i === 0) {
      outerShape.moveTo(po.x, po.y);
      innerHole.moveTo(pi.x, pi.y);
    } else {
      outerShape.lineTo(po.x, po.y);
      innerHole.lineTo(pi.x, pi.y);
    }
  }
  outerShape.holes.push(innerHole);
  const geo = new THREE.ExtrudeGeometry(outerShape, { depth: 0.16, bevelEnabled: true, bevelThickness: 0.01, bevelSize: 0.008, bevelSegments: 1 });
  geo.translate(0, 0, -0.08);
  return { geo, totalLen, sampleAt };
}

const WATER_JACKET_RANGES = [
  [-1.25, -0.92], [-0.82, -0.49], [-0.39, -0.06], [0.04, 0.37], [0.47, 0.80],
  [2.08, 2.41], [2.51, 2.84], [2.94, 3.27], [3.37, 3.70], [3.80, 4.13],
];

function makeEpitrochoidSlotPath(R, e, rIn, rOut, tStart, tEnd, steps = 14) {
  const p = new THREE.Path();
  const rMid = (rIn + rOut) * 0.5;
  const rCap = (rOut - rIn) * 0.5;
  for (let i = 0; i <= steps; i++) {
    const t = lerp(tStart, tEnd, i / steps);
    const x = e * Math.cos(3 * t) + rOut * Math.cos(t);
    const y = e * Math.sin(3 * t) + rOut * Math.sin(t);
    if (i === 0) p.moveTo(x, y);
    else p.lineTo(x, y);
  }
  const endMidX = e * Math.cos(3 * tEnd) + rMid * Math.cos(tEnd);
  const endMidY = e * Math.sin(3 * tEnd) + rMid * Math.sin(tEnd);
  p.lineTo(endMidX + rCap * 0.35 * -Math.sin(tEnd), endMidY + rCap * 0.35 * Math.cos(tEnd));
  for (let i = steps; i >= 0; i--) {
    const t = lerp(tStart, tEnd, i / steps);
    p.lineTo(e * Math.cos(3 * t) + rIn * Math.cos(t), e * Math.sin(3 * t) + rIn * Math.sin(t));
  }
  const startMidX = e * Math.cos(3 * tStart) + rMid * Math.cos(tStart);
  const startMidY = e * Math.sin(3 * tStart) + rMid * Math.sin(tStart);
  p.lineTo(startMidX - rCap * 0.35 * -Math.sin(tStart), startMidY - rCap * 0.35 * Math.cos(tStart));
  p.closePath();
  return p;
}

function buildEpitrochoidGeometry(R = 1.68, e = 0.28, depth = 0.78, wall = 0.34, withWaterJackets = false) {
  const outer = new THREE.Shape();
  const inner = new THREE.Path();
  const steps = 128;
  for (let i = 0; i <= steps; i++) {
    const t = (i / steps) * Math.PI * 2;
    const ix = e * Math.cos(3 * t) + R * Math.cos(t);
    const iy = e * Math.sin(3 * t) + R * Math.sin(t);
    const ox = e * Math.cos(3 * t) + (R + wall) * Math.cos(t);
    const oy = e * Math.sin(3 * t) + (R + wall) * Math.sin(t);
    if (i === 0) {
      outer.moveTo(ox, oy);
      inner.moveTo(ix, iy);
    } else {
      outer.lineTo(ox, oy);
      inner.lineTo(ix, iy);
    }
  }
  outer.holes.push(inner);

  if (withWaterJackets) {
    const rIn = R + 0.11;
    const rOut = R + wall - 0.10;
    for (const [t0, t1] of WATER_JACKET_RANGES) {
      outer.holes.push(makeEpitrochoidSlotPath(R, e, rIn, rOut, t0, t1));
    }
  }

  const geo = new THREE.ExtrudeGeometry(outer, {
    depth,
    bevelEnabled: true,
    bevelThickness: withWaterJackets ? 0.025 : 0.04,
    bevelSize: withWaterJackets ? 0.022 : 0.04,
    bevelSegments: 2,
  });
  geo.translate(0, 0, -depth / 2);
  return geo;
}

function buildWaterJacketInserts(R = 1.68, e = 0.28, wall = 0.44, depth = 0.56, mat) {
  const group = new THREE.Group();
  const rIn = R + 0.135;
  const rOut = R + wall - 0.125;
  for (const [t0, t1] of WATER_JACKET_RANGES) {
    const s = new THREE.Shape();
    const steps = 12;
    for (let i = 0; i <= steps; i++) {
      const t = lerp(t0 + 0.02, t1 - 0.02, i / steps);
      const x = e * Math.cos(3 * t) + rOut * Math.cos(t);
      const y = e * Math.sin(3 * t) + rOut * Math.sin(t);
      if (i === 0) s.moveTo(x, y);
      else s.lineTo(x, y);
    }
    for (let i = steps; i >= 0; i--) {
      const t = lerp(t0 + 0.02, t1 - 0.02, i / steps);
      s.lineTo(e * Math.cos(3 * t) + rIn * Math.cos(t), e * Math.sin(3 * t) + rIn * Math.sin(t));
    }
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false });
    g.translate(0, 0, -depth / 2);
    group.add(new THREE.Mesh(g, mat));
  }
  return group;
}

function buildRotorGeometry(R = 1.64, depth = 0.68, boreRadius = 0.86, ctrlRatio = 0.80) {
  const shape = new THREE.Shape();
  const v = [0, (2 * Math.PI) / 3, (4 * Math.PI) / 3];
  const pts = v.map((a) => new THREE.Vector2(R * Math.cos(a), R * Math.sin(a)));
  shape.moveTo(pts[0].x, pts[0].y);
  for (let i = 0; i < 3; i++) {
    const b = pts[(i + 1) % 3];
    const midAngle = v[i] + Math.PI / 3;
    const ctrlR = R * ctrlRatio;
    shape.quadraticCurveTo(ctrlR * Math.cos(midAngle), ctrlR * Math.sin(midAngle), b.x, b.y);
  }
  const hole = new THREE.Path();
  hole.absarc(0, 0, boreRadius, 0, Math.PI * 2, true);
  shape.holes.push(hole);
  const geo = new THREE.ExtrudeGeometry(shape, { depth, bevelEnabled: true, bevelThickness: 0.03, bevelSize: 0.03, bevelSegments: 2 });
  geo.translate(0, 0, -depth / 2);
  return geo;
}

function buildGear(radius, teeth, depth, mat, innerHole = false, boreRadius = 0) {
  const g = new THREE.Group();
  let bodyGeo;
  if (boreRadius > 0) {
    const s = new THREE.Shape();
    s.absarc(0, 0, radius, 0, Math.PI * 2, false);
    const h = new THREE.Path();
    h.absarc(0, 0, boreRadius, 0, Math.PI * 2, true);
    s.holes.push(h);
    bodyGeo = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 24 });
    bodyGeo.translate(0, 0, -depth / 2);
  } else {
    bodyGeo = new THREE.CylinderGeometry(radius, radius, depth, 24, 1, innerHole).rotateX(Math.PI / 2);
  }
  g.add(new THREE.Mesh(bodyGeo, mat));
  const toothH = radius * 0.14;
  const toothW = Math.max(0.035, (2 * Math.PI * radius / teeth) * 0.44);
  const toothGeo = new THREE.BoxGeometry(toothH, toothW, depth * 0.94);
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2;
    const t = new THREE.Mesh(toothGeo, mat);
    const tr = innerHole ? radius - toothH * 0.45 : radius + toothH * 0.42;
    t.position.set(Math.cos(a) * tr, Math.sin(a) * tr, 0);
    t.rotation.z = a;
    g.add(t);
  }
  return g;
}

function buildInternalRingGear(pitchRadius, outerRadius, teeth, depth, mat) {
  const g = new THREE.Group();
  const s = new THREE.Shape();
  s.absarc(0, 0, outerRadius, 0, Math.PI * 2, false);
  const h = new THREE.Path();
  h.absarc(0, 0, pitchRadius + 0.03, 0, Math.PI * 2, true);
  s.holes.push(h);
  const bodyGeo = new THREE.ExtrudeGeometry(s, { depth, bevelEnabled: false, curveSegments: 32 });
  bodyGeo.translate(0, 0, -depth / 2);
  g.add(new THREE.Mesh(bodyGeo, mat));
  const toothH = 0.068;
  const toothW = (2 * Math.PI * pitchRadius / teeth) * 0.42;
  const toothGeo = new THREE.BoxGeometry(toothH, toothW, depth * 0.94);
  for (let i = 0; i < teeth; i++) {
    const a = (i / teeth) * Math.PI * 2;
    const t = new THREE.Mesh(toothGeo, mat);
    t.position.set(Math.cos(a) * pitchRadius, Math.sin(a) * pitchRadius, 0);
    t.rotation.z = a;
    g.add(t);
  }
  return g;
}

export function RX7RotaryStage({ sec }) {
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
    renderer.toneMappingExposure = 1.15;
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    renderer.domElement.style.imageRendering = 'pixelated';
    container.innerHTML = '';
    container.appendChild(renderer.domElement);

    const nightSky = makeNightSkyTexture();
    const bpTex = makeBlueprintTexture();
    const softFireTex = makeSoftGlowTexture('fire');
    const softCyanTex = makeSoftGlowTexture('cyan');
    const softAmberTex = makeSoftGlowTexture('amber');
    const softBlueFlameTex = makeSoftGlowTexture('blueflame');
    const softSparkTex = makeSoftGlowTexture('spark');
    const sodiumPoolTex = makeSodiumPoolTexture('rgba(253,186,116,0.84)', 'rgba(245,158,11,0.54)', 'rgba(234,88,12,0.0)');
    const headPoolTex = makeSodiumPoolTexture('rgba(254,249,195,0.48)', 'rgba(253,224,71,0.22)', 'rgba(250,204,21,0.0)');
    const tailPoolTex = makeSodiumPoolTexture('rgba(239,68,68,0.45)', 'rgba(220,38,38,0.18)', 'rgba(185,28,28,0.0)');
    const intercoolerTex = makeIntercoolerTexture();
    const envTex = makeStudioEnvTexture(renderer);

    const scene = new THREE.Scene();
    scene.background = nightSky;
    scene.environment = envTex;
    scene.fog = new THREE.Fog('#090E1C', 36, 115);

    const camera = new THREE.PerspectiveCamera(52, W / H, 0.1, 240);

    // True Moody Night Touge + Studio PBR Lighting
    scene.add(new THREE.HemisphereLight('#475569', '#04060A', 0.56));
    const moonKey = new THREE.DirectionalLight('#E0F2FE', 1.48);
    moonKey.position.set(10, 16, 12);
    moonKey.castShadow = true;
    moonKey.shadow.mapSize.set(1024, 1024);
    moonKey.shadow.bias = -0.0004;
    scene.add(moonKey);

    const neonRim = new THREE.DirectionalLight('#38BDF8', 1.55);
    neonRim.position.set(-10, 8, -10);
    scene.add(neonRim);

    const sodiumWarm = new THREE.PointLight('#F59E0B', 11.5, 22, 1.4);
    sodiumWarm.position.set(-3.0, 4.3, 2.0);
    scene.add(sodiumWarm);

    const sodiumWarm2 = new THREE.PointLight('#FB923C', 9.5, 22, 1.4);
    sodiumWarm2.position.set(-3.0, 4.3, -8.0);
    scene.add(sodiumWarm2);

    const chamberSpot = new THREE.PointLight('#F59E0B', 3.4, 14);
    scene.add(chamberSpot);

    const carbon = new THREE.MeshStandardMaterial({ color: '#0F172A', metalness: 0.35, roughness: 0.42 });
    const extTrimMat = new THREE.MeshStandardMaterial({ color: '#0F172A', metalness: 0.35, roughness: 0.42 });
    const extAmberGlow = new THREE.MeshBasicMaterial({ color: '#F59E0B' });
    const extRedGlow = new THREE.MeshBasicMaterial({ color: '#EF4444' });
    const extYellowGlow = new THREE.MeshBasicMaterial({ color: '#FEF9C3' });
    const extChrome = new THREE.MeshStandardMaterial({ color: '#F8FAFC', metalness: 0.96, roughness: 0.08 });
    const tireMat = new THREE.MeshStandardMaterial({ color: '#090C11', metalness: 0.08, roughness: 0.86 });
    const wheelWellMat = new THREE.MeshStandardMaterial({ color: '#040609', metalness: 0.04, roughness: 0.96 });
    const shutlineMat = new THREE.MeshStandardMaterial({ color: '#07090E', metalness: 0.15, roughness: 0.72 });
    const chrome = new THREE.MeshStandardMaterial({ color: '#F8FAFC', metalness: 0.96, roughness: 0.08 });
    const darkAlloy = new THREE.MeshStandardMaterial({ color: '#334155', metalness: 0.86, roughness: 0.22 });
    const brushedSteel = new THREE.MeshStandardMaterial({ color: '#64748B', metalness: 0.72, roughness: 0.38 });
    const finAlloy = new THREE.MeshStandardMaterial({ color: '#94A3B8', metalness: 0.88, roughness: 0.22, envMapIntensity: 1.65 });
    const gearSteel = new THREE.MeshStandardMaterial({ color: '#64748B', metalness: 0.90, roughness: 0.18 });
    const rx7RotorMat = new THREE.MeshStandardMaterial({
      color: '#E2E8F0', emissive: '#0284C7', emissiveIntensity: 0.24, metalness: 0.86, roughness: 0.22,
    });
    const bronzeMat = new THREE.MeshStandardMaterial({ color: '#A16207', metalness: 0.84, roughness: 0.22 });
    const amberMat = new THREE.MeshStandardMaterial({ color: '#F59E0B', metalness: 0.45, roughness: 0.25 });
    const cyanMat = new THREE.MeshStandardMaterial({ color: '#38BDF8', metalness: 0.4, roughness: 0.25 });
    const coolantMat = new THREE.MeshStandardMaterial({
      color: '#0EA5E9', emissive: '#0284C7', emissiveIntensity: 0.85,
      metalness: 0.2, roughness: 0.22, transparent: true, opacity: 0.72,
    });
    const exHeaderMat = new THREE.MeshStandardMaterial({
      color: '#D97706', emissive: '#EA580C', emissiveIntensity: 0.3,
      metalness: 0.72, roughness: 0.26,
    });
    const fmicCoreMat = new THREE.MeshStandardMaterial({
      map: intercoolerTex, color: '#E2E8F0', metalness: 0.90, roughness: 0.22, envMapIntensity: 1.4,
    });
    const redMat = new THREE.MeshStandardMaterial({ color: '#DC2626', roughness: 0.45 });
    const redGlow = new THREE.MeshBasicMaterial({ color: '#EF4444' });
    const yellowGlow = new THREE.MeshBasicMaterial({ color: '#FEF9C3' });
    const amberGlow = new THREE.MeshBasicMaterial({ color: '#F59E0B' });
    const glassMat = new THREE.MeshPhysicalMaterial({
      color: '#090D16', metalness: 0.18, roughness: 0.04, clearcoat: 1.0, transparent: true, opacity: 0.56, envMapIntensity: 1.35,
    });
    const housingGlass = new THREE.MeshPhysicalMaterial({
      color: '#93C5FD', metalness: 0.34, roughness: 0.12, transparent: true, opacity: 0.42, depthWrite: false, envMapIntensity: 1.2,
    });
    const fdYellow = new THREE.MeshPhysicalMaterial({
      color: '#FACC15', metalness: 0.46, roughness: 0.12, clearcoat: 1.0, clearcoatRoughness: 0.04,
      envMapIntensity: 1.75, transparent: true, opacity: 1.0,
    });

    // ========================================================================
    // ZONE 1 (0, 0, 0): NIGHT TOUGE HIGHWAY + AUTHENTIC MAZDA RX-7 FD3S
    // ========================================================================
    const roadWorld = new THREE.Group();
    const asphaltTex = makeNightAsphaltTexture();
    const road = new THREE.Mesh(
      new THREE.PlaneGeometry(11.6, 180),
      new THREE.MeshStandardMaterial({
        map: asphaltTex, color: '#334155', roughness: 0.48, metalness: 0.30, envMapIntensity: 0.62,
      })
    );
    road.rotation.x = -Math.PI / 2;
    road.receiveShadow = true;
    roadWorld.add(road);

    for (const gx of [-5.9, 5.9]) {
      const rail = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.55, 160), darkAlloy);
      rail.position.set(gx, 0.35, -20);
      roadWorld.add(rail);
    }
    const sodiumPoolMat = new THREE.MeshBasicMaterial({
      map: sodiumPoolTex, transparent: true, opacity: 0.92, blending: THREE.AdditiveBlending, depthWrite: false,
    });
    const lamps = [];
    const lampHalos = [];
    for (let i = 0; i < 10; i++) {
      const pole = new THREE.Group();
      const post = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.1, 4.5, 8), darkAlloy);
      post.position.set(-5.8, 2.25, 0);
      pole.add(post);
      const arm = new THREE.Mesh(new THREE.BoxGeometry(2.4, 0.1, 0.12), darkAlloy);
      arm.position.set(-4.7, 4.42, 0);
      pole.add(arm);
      const bulb = new THREE.Mesh(new THREE.BoxGeometry(0.48, 0.08, 0.24), amberGlow);
      bulb.position.set(-3.7, 4.35, 0);
      pole.add(bulb);
      const haloMat = new THREE.SpriteMaterial({
        map: softAmberTex, transparent: true, opacity: 0.40, blending: THREE.AdditiveBlending, depthWrite: false,
      });
      const lampHalo = new THREE.Sprite(haloMat);
      lampHalo.position.set(-3.7, 4.28, 0);
      lampHalo.scale.set(1.15, 0.85, 1);
      pole.add(lampHalo);
      // Warm sodium-vapor light pool projected onto dark wet asphalt road
      const roadPool = new THREE.Mesh(new THREE.PlaneGeometry(9.6, 10.2), sodiumPoolMat);
      roadPool.rotation.x = -Math.PI / 2;
      roadPool.position.set(-0.9, 0.014, 0);
      pole.add(roadPool);

      pole.position.z = 12 - i * 12;
      roadWorld.add(pole);
      lamps.push(pole);
      lampHalos.push({ pole, haloMat, lampHalo });
    }

    const rx7 = new THREE.Group();
    const xrayHideMeshes = [];

    // Sculpted Lower Body (hood to tail, with true wheel-arch cutouts & open greenhouse)
    const fdLower = new THREE.Mesh(buildFD3SLowerBody(), fdYellow);
    fdLower.castShadow = true;
    fdLower.receiveShadow = true;
    rx7.add(fdLower);

    // Distinct Greenhouse Cabin: Roof + A/B/C Pillars + Tinted Glass + Red Bucket Seats
    const fdRoof = new THREE.Mesh(new THREE.BoxGeometry(1.24, 0.07, 0.96), fdYellow);
    fdRoof.position.set(0, 1.04, -0.34);
    fdRoof.castShadow = true;
    rx7.add(fdRoof);

    const windshield = new THREE.Mesh(new THREE.BoxGeometry(1.26, 0.04, 0.92), glassMat);
    windshield.position.set(0, 0.85, 0.38);
    windshield.rotation.x = 0.48;
    rx7.add(windshield);

    const rearGlass = new THREE.Mesh(new THREE.BoxGeometry(1.22, 0.04, 1.05), glassMat);
    rearGlass.position.set(0, 0.86, -1.16);
    rearGlass.rotation.x = -0.36;
    rx7.add(rearGlass);

    for (const sx of [-1, 1]) {
      const aPillar = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.06, 0.92), extTrimMat);
      aPillar.position.set(sx * 0.62, 0.86, 0.38);
      aPillar.rotation.x = 0.48;
      rx7.add(aPillar);

      const cPillar = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.07, 1.02), fdYellow);
      cPillar.position.set(sx * 0.62, 0.87, -1.14);
      cPillar.rotation.x = -0.36;
      rx7.add(cPillar);

      const sideGlass = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.30, 1.06), glassMat);
      sideGlass.position.set(sx * 0.68, 0.84, -0.32);
      sideGlass.rotation.z = sx * -0.24;
      rx7.add(sideGlass);

      // Red Spirit-R Bucket Seats visible inside greenhouse
      const seat = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.44, 0.14), redMat);
      seat.position.set(sx * 0.32, 0.72, -0.34);
      seat.rotation.x = -0.18;
      rx7.add(seat);
      xrayHideMeshes.push(seat);

      // Teardrop Side Mirrors
      const mirror = new THREE.Mesh(new THREE.SphereGeometry(0.085, 12, 10), fdYellow);
      mirror.scale.set(1.2, 0.75, 1.4);
      mirror.position.set(sx * 0.86, 0.73, 0.46);
      rx7.add(mirror);

      // Razor-Crisp Door Shutline Seams + Flush Aero Door Handle + Hood Panel Seams
      const frontDoorSeam = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.40, 0.008), shutlineMat);
      frontDoorSeam.position.set(sx * 0.891, 0.44, 0.72);
      rx7.add(frontDoorSeam);

      const rearDoorSeam = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.40, 0.008), shutlineMat);
      rearDoorSeam.position.set(sx * 0.891, 0.44, -0.62);
      rearDoorSeam.rotation.x = 0.14;
      rx7.add(rearDoorSeam);

      const sillSeam = new THREE.Mesh(new THREE.BoxGeometry(0.008, 0.007, 1.36), shutlineMat);
      sillSeam.position.set(sx * 0.891, 0.25, 0.06);
      rx7.add(sillSeam);

      const doorHandle = new THREE.Mesh(new THREE.BoxGeometry(0.016, 0.032, 0.12), shutlineMat);
      doorHandle.position.set(sx * 0.891, 0.60, -0.44);
      rx7.add(doorHandle);

      const hoodSeam = new THREE.Mesh(new THREE.BoxGeometry(0.007, 0.007, 0.96), shutlineMat);
      hoodSeam.position.set(sx * 0.40, 0.682, 1.24);
      hoodSeam.rotation.x = 0.08;
      rx7.add(hoodSeam);

      // Side Amber Front Marker, Fender Repeater & Rear Red Side Marker Lights
      const frontSideMarkerBezel = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.036, 0.105), shutlineMat);
      frontSideMarkerBezel.position.set(sx * 0.891, 0.37, 1.80);
      rx7.add(frontSideMarkerBezel);
      const frontSideMarker = new THREE.Mesh(new THREE.BoxGeometry(0.020, 0.024, 0.088), extAmberGlow);
      frontSideMarker.position.set(sx * 0.893, 0.37, 1.80);
      rx7.add(frontSideMarker);

      const fenderRepeater = new THREE.Mesh(new THREE.BoxGeometry(0.018, 0.022, 0.055), extAmberGlow);
      fenderRepeater.position.set(sx * 0.893, 0.48, 0.79);
      rx7.add(fenderRepeater);

      const rearSideMarkerBezel = new THREE.Mesh(new THREE.BoxGeometry(0.014, 0.036, 0.10), shutlineMat);
      rearSideMarkerBezel.position.set(sx * 0.891, 0.43, -1.78);
      rx7.add(rearSideMarkerBezel);
      const rearSideMarker = new THREE.Mesh(new THREE.BoxGeometry(0.020, 0.024, 0.082), extRedGlow);
      rearSideMarker.position.set(sx * 0.893, 0.43, -1.78);
      rx7.add(rearSideMarker);
    }

    // Flared Wheel Arch Fenders
    const archGeo = new THREE.TorusGeometry(0.41, 0.05, 10, 20, Math.PI).rotateY(Math.PI / 2);
    for (const [ax, az] of [[-0.86, 1.30], [0.86, 1.30], [-0.86, -1.28], [0.86, -1.28]]) {
      const arch = new THREE.Mesh(archGeo, fdYellow);
      arch.position.set(ax, 0.35, az);
      rx7.add(arch);
    }

    // Carbon Front Splitter + Recessed Grille Mouth + Visible Aluminum FMIC Core + Mazda Badge
    const frontLip = new THREE.Mesh(new THREE.BoxGeometry(1.74, 0.06, 0.22), extTrimMat);
    frontLip.position.set(0, 0.18, 2.08);
    rx7.add(frontLip);

    // Dark recessed bumper mouth surround tucked flush into front nose
    const grilleBack = new THREE.Mesh(new THREE.BoxGeometry(0.78, 0.145, 0.05), wheelWellMat);
    grilleBack.position.set(0, 0.285, 2.13);
    rx7.add(grilleBack);
    for (const gy of [0.218, 0.352]) {
      const gRim = new THREE.Mesh(new THREE.BoxGeometry(0.80, 0.020, 0.08), extTrimMat);
      gRim.position.set(0, gy, 2.155);
      rx7.add(gRim);
    }
    for (const gx of [-0.39, 0.39]) {
      const gSide = new THREE.Mesh(new THREE.BoxGeometry(0.024, 0.145, 0.08), extTrimMat);
      gSide.position.set(gx, 0.285, 2.155);
      rx7.add(gSide);
    }
    // Visible Aluminum Front-Mount Intercooler (FMIC) Core + End-Tanks + Grille Mesh Bar
    const fmicCore = new THREE.Mesh(new THREE.BoxGeometry(0.64, 0.118, 0.042), fmicCoreMat);
    fmicCore.position.set(0, 0.285, 2.155);
    rx7.add(fmicCore);
    for (const sx of [-1, 1]) {
      const endTank = new THREE.Mesh(new THREE.BoxGeometry(0.055, 0.125, 0.052), extChrome);
      endTank.position.set(sx * 0.345, 0.285, 2.155);
      rx7.add(endTank);
    }
    const grilleCrossbar = new THREE.Mesh(new THREE.BoxGeometry(0.76, 0.012, 0.014), extTrimMat);
    grilleCrossbar.position.set(0, 0.285, 2.188);
    rx7.add(grilleCrossbar);

    // Winged Chrome Mazda Badge proudly mounted on Front Nose
    const mazdaBadge = buildMazdaBadge(chrome, carbon);
    mazdaBadge.scale.set(1.18, 1.18, 1.18);
    mazdaBadge.position.set(0, 0.580, 1.985);
    mazdaBadge.rotation.x = -Math.PI / 2 + 0.25;
    rx7.add(mazdaBadge);

    for (const sx of [-1, 1]) {
      const oilDuct = new THREE.Mesh(new THREE.BoxGeometry(0.28, 0.12, 0.12), extTrimMat);
      oilDuct.position.set(sx * 0.62, 0.28, 2.10);
      rx7.add(oilDuct);

      const turnPod = new THREE.Mesh(new THREE.BoxGeometry(0.26, 0.065, 0.10), extAmberGlow);
      turnPod.position.set(sx * 0.62, 0.41, 2.12);
      rx7.add(turnPod);

      const sideVent = new THREE.Mesh(new THREE.BoxGeometry(0.05, 0.16, 0.22), extTrimMat);
      sideVent.position.set(sx * 0.88, 0.34, -0.78);
      rx7.add(sideVent);
    }

    // REALISTIC POP-UP PROJECTOR HEADLIGHTS + CRISP VOLUMETRIC LIGHT BEAMS + ROAD POOL
    for (const sx of [-1, 1]) {
      const pod = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.18, 0.30), fdYellow);
      pod.position.set(sx * 0.56, 0.64, 1.82);
      pod.rotation.x = -0.14;
      rx7.add(pod);

      const bezel = new THREE.Mesh(new THREE.BoxGeometry(0.32, 0.14, 0.05), extTrimMat);
      bezel.position.set(sx * 0.56, 0.64, 1.97);
      rx7.add(bezel);

      const refl = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.05, 16).rotateX(Math.PI / 2), extChrome);
      refl.position.set(sx * 0.56, 0.64, 1.98);
      rx7.add(refl);
      const lens = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.06, 16).rotateX(Math.PI / 2), extYellowGlow);
      lens.position.set(sx * 0.56, 0.64, 1.99);
      rx7.add(lens);

      const outerConeGeo = new THREE.ConeGeometry(1.05, 5.8, 16, 1, true);
      outerConeGeo.translate(0, -2.9, 0);
      outerConeGeo.rotateX(-Math.PI / 2 + 0.11);
      const outerConeMat = new THREE.MeshBasicMaterial({
        color: '#FEF08A', transparent: true, opacity: 0.065, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false,
      });
      const outerCone = new THREE.Mesh(outerConeGeo, outerConeMat);
      outerCone.position.set(sx * 0.56, 0.62, 2.02);
      rx7.add(outerCone);

      const innerConeGeo = new THREE.ConeGeometry(0.46, 5.4, 14, 1, true);
      innerConeGeo.translate(0, -2.7, 0);
      innerConeGeo.rotateX(-Math.PI / 2 + 0.12);
      const innerConeMat = new THREE.MeshBasicMaterial({
        color: '#FEF9C3', transparent: true, opacity: 0.135, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false,
      });
      const innerCone = new THREE.Mesh(innerConeGeo, innerConeMat);
      innerCone.position.set(sx * 0.56, 0.62, 2.02);
      rx7.add(innerCone);
      xrayHideMeshes.push(refl, lens, outerCone, innerCone);
    }
    const headRoadPool = new THREE.Mesh(
      new THREE.PlaneGeometry(3.4, 6.2),
      new THREE.MeshBasicMaterial({
        map: headPoolTex, transparent: true, opacity: 0.46, blending: THREE.AdditiveBlending, depthWrite: false,
      })
    );
    headRoadPool.rotation.x = -Math.PI / 2;
    headRoadPool.position.set(0, 0.015, 5.1);
    rx7.add(headRoadPool);
    xrayHideMeshes.push(headRoadPool);

    const headSpot = new THREE.SpotLight('#FEF9C3', 9.0, 26, 0.50, 0.55);
    headSpot.position.set(0, 0.64, 2.02);
    headSpot.target.position.set(0, 0, 10);
    rx7.add(headSpot, headSpot.target);

    // FD3S Curved Rear Wing + Endplates + Quad Red Taillights + Titanium N1 Exhaust
    const wingBlade = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.05, 0.26), fdYellow);
    wingBlade.position.set(0, 0.86, -1.98);
    rx7.add(wingBlade);
    for (const sx of [-1, 1]) {
      const endplate = new THREE.Mesh(new THREE.BoxGeometry(0.07, 0.24, 0.34), fdYellow);
      endplate.position.set(sx * 0.77, 0.78, -1.96);
      rx7.add(endplate);
    }

    const tailBar = new THREE.Mesh(new THREE.BoxGeometry(1.56, 0.13, 0.07), extTrimMat);
    tailBar.position.set(0, 0.50, -2.14);
    rx7.add(tailBar);
    for (const sx of [-1, 1]) {
      for (const ox of [-0.14, 0.14]) {
        const ring = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.055, 0.08, 12).rotateX(Math.PI / 2), extRedGlow);
        ring.position.set(sx * 0.54 + ox, 0.50, -2.15);
        rx7.add(ring);
      }
    }
    const tailRoadPool = new THREE.Mesh(
      new THREE.PlaneGeometry(2.4, 2.2),
      new THREE.MeshBasicMaterial({
        map: tailPoolTex, transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, depthWrite: false,
      })
    );
    tailRoadPool.rotation.x = -Math.PI / 2;
    tailRoadPool.position.set(0, 0.014, -2.85);
    rx7.add(tailRoadPool);

    const rxExhaust = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.26, 16).rotateX(Math.PI / 2), extChrome);
    rxExhaust.position.set(0.56, 0.22, -2.18);
    rx7.add(rxExhaust);
    xrayHideMeshes.push(tailRoadPool, rxExhaust);

    // Dark Recessed Wheel Wells + 6-Spoke Bronze Volk TE37 Wheels + Cross-Drilled Brake Discs
    const rx7Wheels = [];
    const wellTubGeo = buildWheelWellTubGeometry();
    const wTire = new THREE.CylinderGeometry(0.35, 0.35, 0.26, 28).rotateZ(Math.PI / 2);
    const wRim = new THREE.TorusGeometry(0.24, 0.028, 10, 24).rotateY(Math.PI / 2);
    const wSpoke = new THREE.BoxGeometry(0.036, 0.46, 0.052);
    const wHub = new THREE.CylinderGeometry(0.07, 0.07, 0.28, 14).rotateZ(Math.PI / 2);
    const wDisc = new THREE.CylinderGeometry(0.20, 0.20, 0.04, 18).rotateZ(Math.PI / 2);
    for (const [wx, wz] of [[-0.93, 1.30], [0.93, 1.30], [-0.93, -1.28], [0.93, -1.28]]) {
      const sx = Math.sign(wx);
      const wellTub = new THREE.Mesh(wellTubGeo, wheelWellMat);
      wellTub.position.set(sx * 0.76, 0.35, wz);
      rx7.add(wellTub);

      const caliper = new THREE.Mesh(new THREE.BoxGeometry(0.06, 0.12, 0.10), redGlow);
      caliper.position.set(wx * 0.94, 0.35, wz - 0.12);
      rx7.add(caliper);

      const w = new THREE.Mesh(wTire, tireMat);
      w.position.set(wx, 0.35, wz);
      w.castShadow = true;
      const rim = new THREE.Mesh(wRim, bronzeMat);
      rim.position.x = wx > 0 ? 0.12 : -0.12;
      w.add(rim);
      for (let s = 0; s < 3; s++) {
        const sp = new THREE.Mesh(wSpoke, bronzeMat);
        sp.position.x = wx > 0 ? 0.13 : -0.13;
        sp.rotation.x = (s * Math.PI) / 3;
        w.add(sp);
      }
      w.add(new THREE.Mesh(wHub, bronzeMat));
      const disc = new THREE.Mesh(wDisc, chrome);
      disc.position.x = wx > 0 ? 0.04 : -0.04;
      w.add(disc);
      rx7.add(w);
      rx7Wheels.push(w);
      xrayHideMeshes.push(wellTub, caliper, w);
    }

    // 13B-REW TWIN-ROTOR + SEQUENTIAL TWIN-TURBO ASSEMBLY (Scenes 10 & 11)
    const engine13B = new THREE.Group();
    engine13B.position.set(0, 0.52, 0.95);
    engine13B.scale.set(0.30, 0.30, 0.30);
    engine13B.visible = false;
    const epiGeoSmall = buildEpitrochoidGeometry(1.42, 0.22, 0.65, 0.36, false);
    const rotGeoSmall = buildRotorGeometry(1.22, 0.46, 0.42, 0.80);
    const rx7Rotors = [];
    for (const rz of [-0.50, 0.50]) {
      const h = new THREE.Mesh(epiGeoSmall, housingGlass);
      h.position.z = rz;
      h.renderOrder = 3;
      engine13B.add(h);

      const rGrp = new THREE.Group();
      rGrp.position.z = rz;
      const rMesh = new THREE.Mesh(rotGeoSmall, rx7RotorMat);
      rMesh.renderOrder = 1;
      rGrp.add(rMesh);
      for (let s = 0; s < 3; s++) {
        const a = (s * 2 * Math.PI) / 3;
        const seal = new THREE.Mesh(new THREE.BoxGeometry(0.08, 0.08, 0.46), amberMat);
        seal.position.set(1.22 * Math.cos(a), 1.22 * Math.sin(a), 0);
        seal.rotation.z = a;
        rGrp.add(seal);
      }
      engine13B.add(rGrp);
      rx7Rotors.push(rGrp);
    }
    engine13B.add(new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 2.2, 14).rotateX(Math.PI / 2), chrome));

    const turboWheels = [];
    for (let tIdx = 0; tIdx < 2; tIdx++) {
      const tz = tIdx === 0 ? -0.56 : 0.56;
      const isPrimary = tIdx === 0;
      const flowMat = isPrimary ? cyanMat : amberMat;
      const spoolTex = isPrimary ? softCyanTex : softAmberTex;

      const compHousing = new THREE.Mesh(new THREE.TorusGeometry(0.30, 0.12, 12, 20), chrome);
      compHousing.position.set(1.95, 0.18, tz);
      compHousing.rotation.y = Math.PI / 2;
      engine13B.add(compHousing);

      const turbHousing = new THREE.Mesh(new THREE.TorusGeometry(0.26, 0.10, 12, 20), isPrimary ? gearSteel : amberMat);
      turbHousing.position.set(1.56, 0.18, tz);
      turbHousing.rotation.y = Math.PI / 2;
      engine13B.add(turbHousing);

      const chra = new THREE.Mesh(new THREE.CylinderGeometry(0.11, 0.11, 0.38, 12).rotateZ(Math.PI / 2), darkAlloy);
      chra.position.set(1.75, 0.18, tz);
      engine13B.add(chra);

      const noseCone = new THREE.Mesh(new THREE.ConeGeometry(0.10, 0.22, 12).rotateZ(-Math.PI / 2), chrome);
      noseCone.position.set(2.08, 0.18, tz);
      engine13B.add(noseCone);

      const wheel = new THREE.Group();
      wheel.position.set(1.98, 0.18, tz);
      for (let b = 0; b < 6; b++) {
        const blade = new THREE.Mesh(new THREE.BoxGeometry(0.025, 0.34, 0.045), flowMat);
        blade.rotation.x = (b * Math.PI) / 6;
        wheel.add(blade);
      }
      engine13B.add(wheel);
      turboWheels.push(wheel);

      const spoolGlow = new THREE.Sprite(new THREE.SpriteMaterial({
        map: spoolTex, transparent: true, blending: THREE.AdditiveBlending, opacity: 0.72, depthWrite: false,
      }));
      spoolGlow.position.set(2.14, 0.18, tz);
      spoolGlow.scale.set(0.66, 0.66, 1);
      engine13B.add(spoolGlow);

      const riserCurve = new THREE.CatmullRomCurve3([
        new THREE.Vector3(1.95, 0.48, tz),
        new THREE.Vector3(1.95, 0.78, tz),
        new THREE.Vector3(1.75, 0.96, tz * 0.5),
        new THREE.Vector3(1.55, 0.96, 0),
      ]);
      engine13B.add(new THREE.Mesh(new THREE.TubeGeometry(riserCurve, 14, 0.085, 10, false), isPrimary ? cyanMat : amberMat));
    }
    const chargeCurve = new THREE.CatmullRomCurve3([
      new THREE.Vector3(1.55, 0.96, 0),
      new THREE.Vector3(0.95, 1.10, 0),
      new THREE.Vector3(0.15, 0.96, 0),
    ]);
    engine13B.add(new THREE.Mesh(new THREE.TubeGeometry(chargeCurve, 14, 0.11, 12, false), chrome));
    rx7.add(engine13B);

    // Crisp tapered blue/cyan-core + amber-outer exhaust flame cone (no blocky sprite blobs!)
    const rxJetGroup = new THREE.Group();
    rxJetGroup.position.set(0.56, 0.22, -2.30);
    rxJetGroup.rotation.x = -Math.PI / 2;
    const rxCoreMat = new THREE.MeshBasicMaterial({
      color: '#38BDF8', transparent: true, opacity: 0.85, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false,
    });
    const rxOuterMat = new THREE.MeshBasicMaterial({
      color: '#F59E0B', transparent: true, opacity: 0.42, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false,
    });
    const rxJetCore = new THREE.Mesh(new THREE.ConeGeometry(0.068, 0.72, 14, 1, true).translate(0, 0.36, 0), rxCoreMat);
    const rxJetOuter = new THREE.Mesh(new THREE.ConeGeometry(0.125, 1.15, 14, 1, true).translate(0, 0.57, 0), rxOuterMat);
    const rxSoftGlowMat = new THREE.SpriteMaterial({
      map: softBlueFlameTex, transparent: true, blending: THREE.AdditiveBlending, opacity: 0.38, depthWrite: false,
    });
    const rxSoftGlow = new THREE.Sprite(rxSoftGlowMat);
    rxSoftGlow.position.set(0, 0.25, 0);
    rxSoftGlow.scale.set(0.55, 0.55, 1);
    rxJetGroup.add(rxJetOuter, rxJetCore, rxSoftGlow);
    rx7.add(rxJetGroup);

    roadWorld.add(rx7);
    scene.add(roadWorld);

    // ========================================================================
    // ZONE 2 (-65, 22, -45): FULL DOHC 4-STROKE PISTON ENGINE
    // (Coiled Valve Springs + Timing Belt + Glowing Header + 4-Stage Combustion)
    // ========================================================================
    const pistonWorld = new THREE.Group();
    pistonWorld.position.set(-65, 22, -45);

    const pistonChamberLight = new THREE.PointLight('#38BDF8', 0.0, 9);
    pistonChamberLight.position.set(0, 2.15, 0.35);
    const pistonLowerLight = new THREE.PointLight('#E2E8F0', 3.6, 10);
    pistonLowerLight.position.set(0, -0.8, 3.5);
    pistonWorld.add(pistonChamberLight, pistonLowerLight);

    // Finned Cylinder Block + Transparent Bore Sleeve
    const pCyl = new THREE.Mesh(new THREE.CylinderGeometry(0.96, 0.96, 2.8, 28, 1, true), housingGlass);
    pCyl.position.y = 1.15;
    pCyl.renderOrder = 3;
    pistonWorld.add(pCyl);
    for (let cy = 0.2; cy <= 2.2; cy += 0.4) {
      const fin = new THREE.Mesh(new THREE.TorusGeometry(1.06, 0.03, 6, 28).rotateX(Math.PI / 2), darkAlloy);
      fin.position.y = cy;
      pistonWorld.add(fin);
    }

    // Cutaway Cylinder Head (Open Front Window so Valves, Springs & Cam Lobes are crystal clear)
    const headDeck = new THREE.Mesh(new THREE.BoxGeometry(2.34, 0.14, 1.85), darkAlloy);
    headDeck.position.set(0, 2.60, -0.05);
    pistonWorld.add(headDeck);
    const headRearWall = new THREE.Mesh(new THREE.BoxGeometry(2.34, 0.86, 0.72), darkAlloy);
    headRearWall.position.set(0, 3.04, -0.62);
    pistonWorld.add(headRearWall);
    for (const sx of [-1, 1]) {
      const camTower = new THREE.Mesh(new THREE.BoxGeometry(0.24, 0.94, 0.96), darkAlloy);
      camTower.position.set(sx * 0.98, 3.08, 0.0);
      pistonWorld.add(camTower);
    }
    const headCutGlass = new THREE.Mesh(new THREE.BoxGeometry(1.80, 0.84, 0.04), housingGlass);
    headCutGlass.position.set(0, 3.08, 0.38);
    headCutGlass.renderOrder = 3;
    pistonWorld.add(headCutGlass);

    // DOHC Camshafts + Cam Gears + Synchronized Cam Lobes
    const inCamGear = buildGear(0.48, 20, 0.16, cyanMat, false, 0.08);
    inCamGear.position.set(-0.48, 3.45, 0.65);
    const exCamGear = buildGear(0.48, 20, 0.16, amberMat, false, 0.08);
    exCamGear.position.set(0.48, 3.45, 0.65);
    pistonWorld.add(inCamGear, exCamGear);

    const buildCamAssembly = (xPos, lobeAngle, mat) => {
      const grp = new THREE.Group();
      grp.position.set(xPos, 3.45, 0);
      const shaft = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 1.32, 12).rotateX(Math.PI / 2), chrome);
      shaft.position.z = 0.05;
      grp.add(shaft);
      const baseLobe = new THREE.Mesh(new THREE.CylinderGeometry(0.14, 0.14, 0.18, 14).rotateX(Math.PI / 2), mat);
      grp.add(baseLobe);
      const lobeTip = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.13, 0.20, 12), mat);
      lobeTip.scale.set(1.0, 1.0, 0.85);
      lobeTip.position.set(Math.cos(lobeAngle) * 0.12, Math.sin(lobeAngle) * 0.12, 0);
      lobeTip.rotation.z = lobeAngle - Math.PI / 2;
      grp.add(lobeTip);
      return grp;
    };
    const inCamAsm = buildCamAssembly(-0.48, -Math.PI * 0.75, cyanMat);
    const exCamAsm = buildCamAssembly(0.48, -Math.PI * 0.25, amberMat);
    pistonWorld.add(inCamAsm, exCamAsm);

    // Center Spark Plug + Ceramic Insulator + Electrode Tip
    const pPlug = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.76, 12), chrome);
    pPlug.position.set(0, 2.94, 0);
    const pPlugCeramic = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.28, 12), new THREE.MeshStandardMaterial({ color: '#F8FAFC', roughness: 0.2 }));
    pPlugCeramic.position.set(0, 3.38, 0);
    pistonWorld.add(pPlug, pPlugCeramic);

    // Intake Manifold Runner (Left, Cyan) & Sweeping Glowing Exhaust Header (Right)
    const inRunner = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 1.35, 14).rotateZ(Math.PI / 2), cyanMat);
    inRunner.position.set(-1.55, 2.75, 0);
    pistonWorld.add(inRunner);

    const exFlange = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.54, 0.54), darkAlloy);
    exFlange.position.set(1.02, 2.72, 0);
    pistonWorld.add(exFlange);
    const exHeader = new THREE.Mesh(buildExhaustHeaderGeometry(), exHeaderMat);
    pistonWorld.add(exHeader);
    const exCollector = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.20, 0.16, 16), chrome);
    exCollector.position.set(1.74, 1.90, 0.22);
    exCollector.rotation.z = -0.35;
    exCollector.rotation.x = 0.18;
    pistonWorld.add(exCollector);

    // Intake & Exhaust Poppet Valves + Helical Coiled Valve Springs + Retainers
    const buildValveGroup = (mat) => {
      const vg = new THREE.Group();
      const stem = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.042, 0.94, 12), chrome);
      stem.position.y = 0.44;
      const tulip = new THREE.Mesh(new THREE.CylinderGeometry(0.045, 0.22, 0.16, 16), mat);
      tulip.position.y = -0.02;
      const retainer = new THREE.Mesh(new THREE.CylinderGeometry(0.15, 0.13, 0.06, 16), darkAlloy);
      retainer.position.y = 0.72;
      vg.add(stem, tulip, retainer);
      return vg;
    };
    const intakeValve = buildValveGroup(cyanMat);
    intakeValve.position.set(-0.48, 2.53, 0);
    const exhaustValve = buildValveGroup(amberMat);
    exhaustValve.position.set(0.48, 2.53, 0);
    pistonWorld.add(intakeValve, exhaustValve);

    const valveSpringGeo = buildHelicalSpringGeometry(0.125, 0.022, 0.56, 5.5);
    const intakeSpring = new THREE.Mesh(valveSpringGeo, chrome);
    intakeSpring.position.set(-0.48, 2.67, 0);
    const exhaustSpring = new THREE.Mesh(valveSpringGeo, chrome);
    exhaustSpring.position.set(0.48, 2.67, 0);
    pistonWorld.add(intakeSpring, exhaustSpring);

    // Forged Piston + 3 Compression Rings + Wrist Pin
    const pHead = new THREE.Group();
    pHead.add(new THREE.Mesh(new THREE.CylinderGeometry(0.86, 0.86, 0.68, 24), chrome));
    for (const ry of [0.16, 0.06, -0.04]) {
      const ring = new THREE.Mesh(new THREE.TorusGeometry(0.87, 0.022, 8, 28).rotateX(Math.PI / 2), amberMat);
      ring.position.y = ry;
      pHead.add(ring);
    }
    pistonWorld.add(pHead);

    // H-Beam Articulated Connecting Rod
    const pRod = new THREE.Mesh(new THREE.BoxGeometry(0.20, 1.55, 0.20), brushedSteel);
    pistonWorld.add(pRod);

    // True Forged Crankshaft Assembly + Crankshaft Timing Gear
    const pCrank = new THREE.Group();
    pCrank.position.y = -0.95;
    const crankMain = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 2.4, 16).rotateX(Math.PI / 2), chrome);
    const crankWeb1 = new THREE.Mesh(new THREE.BoxGeometry(0.85, 1.45, 0.22), brushedSteel);
    crankWeb1.position.set(0, -0.18, -0.35);
    const crankWeb2 = crankWeb1.clone();
    crankWeb2.position.z = 0.35;
    const crankPin = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.65, 16).rotateX(Math.PI / 2), amberMat);
    crankPin.position.y = 0.72;
    const flywheel = buildGear(1.05, 22, 0.18, brushedSteel);
    flywheel.position.z = -0.95;
    const crankTimingGear = buildGear(0.24, 10, 0.16, chrome, false, 0.08);
    crankTimingGear.position.z = 0.65;
    pCrank.add(crankMain, crankWeb1, crankWeb2, crankPin, flywheel, crankTimingGear);
    pistonWorld.add(pCrank);

    // Visible Timing Belt Loop + Animated Belt Ribs + Idler Tensioner
    const beltData = buildTimingBeltData([
      { x: 0, y: -0.95, r: 0.25 },
      { x: -0.48, y: 3.45, r: 0.49 },
      { x: 0.48, y: 3.45, r: 0.49 },
    ]);
    const timingBeltMat = new THREE.MeshStandardMaterial({ color: '#111827', metalness: 0.15, roughness: 0.78 });
    const timingBeltMesh = new THREE.Mesh(beltData.geo, timingBeltMat);
    timingBeltMesh.position.z = 0.65;
    pistonWorld.add(timingBeltMesh);

    const tensioner = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.18, 16).rotateX(Math.PI / 2), chrome);
    tensioner.position.set(-0.37, 1.15, 0.65);
    pistonWorld.add(tensioner);

    const beltRibs = [];
    const beltRibGeo = new THREE.BoxGeometry(0.085, 0.042, 0.195);
    const ribCount = 34;
    for (let i = 0; i < ribCount; i++) {
      const rib = new THREE.Mesh(beltRibGeo, i % 6 === 0 ? cyanMat : gearSteel);
      rib.position.z = 0.65;
      pistonWorld.add(rib);
      beltRibs.push(rib);
    }

    // Dynamic Volumetric Combustion Chamber Gas Cylinder + Core + 4-Stage Sprites + Exhaust Jet
    const chamberGasMat = new THREE.MeshBasicMaterial({
      color: '#38BDF8', transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false,
    });
    const chamberGasMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.84, 0.84, 1, 24), chamberGasMat);
    chamberGasMesh.renderOrder = 1;
    const chamberCoreMat = new THREE.MeshBasicMaterial({
      color: '#FFFFFF', transparent: true, opacity: 0.0, blending: THREE.AdditiveBlending, depthWrite: false,
    });
    const chamberCoreMesh = new THREE.Mesh(new THREE.CylinderGeometry(0.56, 0.56, 0.88, 20), chamberCoreMat);
    chamberCoreMesh.renderOrder = 1;
    chamberGasMesh.add(chamberCoreMesh);
    pistonWorld.add(chamberGasMesh);

    const pIntakeMist = new THREE.Sprite(new THREE.SpriteMaterial({ map: softCyanTex, transparent: true, blending: THREE.AdditiveBlending, opacity: 0.92, depthWrite: false }));
    pIntakeMist.position.set(-0.28, 2.02, 0.54);
    pIntakeMist.scale.set(1.02, 1.02, 1);

    const pIntakeSwirl = new THREE.Sprite(new THREE.SpriteMaterial({ map: softCyanTex, transparent: true, blending: THREE.AdditiveBlending, opacity: 0.86, depthWrite: false }));
    pIntakeSwirl.position.set(0.14, 1.48, 0.54);
    pIntakeSwirl.scale.set(0.96, 0.96, 1);

    const pCompGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: softAmberTex, transparent: true, blending: THREE.AdditiveBlending, opacity: 0.94, depthWrite: false }));
    pCompGlow.position.set(0, 2.22, 0.54);
    pCompGlow.scale.set(1.02, 0.52, 1);

    const pIgniteSpark = new THREE.Sprite(new THREE.SpriteMaterial({ map: softSparkTex, transparent: true, blending: THREE.AdditiveBlending, opacity: 1.0, depthWrite: false }));
    pIgniteSpark.position.set(0, 2.34, 0.56);
    pIgniteSpark.scale.set(0.72, 0.72, 1);

    const pPowerFire = new THREE.Sprite(new THREE.SpriteMaterial({ map: softFireTex, transparent: true, blending: THREE.AdditiveBlending, opacity: 0.94, depthWrite: false }));
    pPowerFire.position.set(0, 1.98, 0.54);
    pPowerFire.scale.set(1.04, 0.92, 1);

    // Multi-layered Exhaust Flame Jet exiting the collector tip inside viewport
    const exJetGroup = new THREE.Group();
    exJetGroup.position.set(1.76, 1.88, 0.22);
    exJetGroup.rotation.z = -Math.PI + 0.34;
    exJetGroup.rotation.x = 0.16;
    const exCoreMat = new THREE.MeshBasicMaterial({
      color: '#FEF9C3', transparent: true, opacity: 0.95, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false,
    });
    const exOuterMat = new THREE.MeshBasicMaterial({
      color: '#EA580C', transparent: true, opacity: 0.82, blending: THREE.AdditiveBlending, side: THREE.DoubleSide, depthWrite: false,
    });
    const exJetCore = new THREE.Mesh(new THREE.ConeGeometry(0.15, 0.95, 14, 1, true).translate(0, 0.47, 0), exCoreMat);
    const exJetOuter = new THREE.Mesh(new THREE.ConeGeometry(0.28, 1.45, 14, 1, true).translate(0, 0.72, 0), exOuterMat);
    exJetGroup.add(exJetOuter, exJetCore);
    const exJetSprites = [];
    for (let j = 0; j < 4; j++) {
      const jsMat = new THREE.SpriteMaterial({ map: softFireTex, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false });
      const js = new THREE.Sprite(jsMat);
      exJetGroup.add(js);
      exJetSprites.push({ js, jsMat, idx: j });
    }
    pistonWorld.add(exJetGroup);

    // Vivid pulsing Red/Amber TDC & BDC 0-MPH Stop Ring around piston crown (Scene 3)
    const stopRingGroup = new THREE.Group();
    const stopOuterMat = new THREE.MeshBasicMaterial({ color: '#EF4444', transparent: true, opacity: 0.95 });
    const stopInnerMat = new THREE.MeshBasicMaterial({ color: '#F59E0B', transparent: true, opacity: 0.95 });
    const stopOuterRing = new THREE.Mesh(new THREE.TorusGeometry(0.92, 0.056, 10, 32).rotateX(Math.PI / 2), stopOuterMat);
    const stopInnerRing = new THREE.Mesh(new THREE.TorusGeometry(0.76, 0.036, 8, 28).rotateX(Math.PI / 2), stopInnerMat);
    stopRingGroup.add(stopOuterRing, stopInnerRing);
    stopRingGroup.visible = false;
    pistonWorld.add(pIntakeMist, pIntakeSwirl, pCompGlow, pIgniteSpark, pPowerFire, stopRingGroup);
    scene.add(pistonWorld);

    // ========================================================================
    // ZONE 3 (40, 12, -25): HERO WANKEL ROTARY CUTAWAY (Scenes 4 - 9)
    // (Water-Jacket Cooling Slots + Crisp 3:1 Gear Mesh + 4-Stroke Gas/Flame)
    // ========================================================================
    const rotaryWorld = new THREE.Group();
    rotaryWorld.position.set(40, 12, -25);

    const rotaryAccentLight = new THREE.PointLight('#38BDF8', 2.4, 9);
    rotaryAccentLight.position.set(0, 0, 1.6);
    rotaryWorld.add(rotaryAccentLight);

    const rotaryRimLightA = new THREE.PointLight('#E0F2FE', 5.2, 12);
    rotaryRimLightA.position.set(-3.2, 2.8, -1.6);
    const rotaryRimLightB = new THREE.PointLight('#7DD3FC', 4.2, 12);
    rotaryRimLightB.position.set(3.2, -2.6, -1.6);
    rotaryWorld.add(rotaryRimLightA, rotaryRimLightB);

    // Rotate core housing + gears + rotor +90deg so pinched minor waists sit at +X (plugs) and -X (ports)
    const rotaryMech = new THREE.Group();
    rotaryMech.rotation.z = Math.PI / 2;
    rotaryWorld.add(rotaryMech);

    const epiGeo = buildEpitrochoidGeometry(1.68, 0.28, 0.78, 0.44, true);
    const rotorGeo = buildRotorGeometry(1.64, 0.68, 0.86, 0.80);

    const housing = new THREE.Mesh(epiGeo, housingGlass);
    housing.renderOrder = 3;
    rotaryMech.add(housing);

    const waterJackets = buildWaterJacketInserts(1.68, 0.28, 0.44, 0.56, coolantMat);
    rotaryMech.add(waterJackets);

    for (let f = 0; f < 16; f++) {
      const a = (f / 16) * Math.PI * 2;
      const rx = 0.28 * Math.cos(3 * a) + 2.16 * Math.cos(a);
      const ry = 0.28 * Math.sin(3 * a) + 2.16 * Math.sin(a);
      const fin = new THREE.Mesh(new THREE.BoxGeometry(0.22, 0.07, 0.82), finAlloy);
      fin.position.set(rx, ry, 0);
      fin.rotation.z = a;
      rotaryMech.add(fin);
    }

    // Crisp 3:1 (2:3 tooth ratio, r_s = 0.56, r_r = 0.84, r_r - r_s = 0.28 = e) Gear Meshing
    const statGear = buildGear(0.56, 16, 0.22, gearSteel, false, 0.21);
    statGear.position.z = 0.20;
    rotaryMech.add(statGear);

    const eShaft = new THREE.Group();
    const shaftBar = new THREE.Mesh(new THREE.CylinderGeometry(0.17, 0.17, 2.4, 16).rotateX(Math.PI / 2), chrome);
    const eLobe = new THREE.Mesh(new THREE.CylinderGeometry(0.40, 0.40, 0.36, 20).rotateX(Math.PI / 2), amberMat);
    eLobe.position.set(0.28, 0, -0.15);
    eShaft.add(shaftBar, eLobe);
    rotaryMech.add(eShaft);

    const rotorGroup = new THREE.Group();
    const rotorMesh = new THREE.Mesh(rotorGeo, new THREE.MeshStandardMaterial({ color: '#CBD5E1', metalness: 0.88, roughness: 0.22 }));
    rotorGroup.add(rotorMesh);

    // Internal rotor bearing hub behind the front gear plane (no collision with statGear)
    const bearingShape = new THREE.Shape();
    bearingShape.absarc(0, 0, 0.87, 0, Math.PI * 2, false);
    const bearingHole = new THREE.Path();
    bearingHole.absarc(0, 0, 0.41, 0, Math.PI * 2, true);
    bearingShape.holes.push(bearingHole);
    const bearingGeo = new THREE.ExtrudeGeometry(bearingShape, { depth: 0.32, bevelEnabled: false, curveSegments: 24 });
    bearingGeo.translate(0, 0, -0.32);
    rotorGroup.add(new THREE.Mesh(bearingGeo, darkAlloy));

    const ringGear = buildInternalRingGear(0.84, 0.92, 24, 0.22, bronzeMat);
    ringGear.position.z = 0.18;
    ringGear.rotation.z = Math.PI / 24; // align valley with statGear tooth at PI
    rotorGroup.add(ringGear);

    for (let i = 0; i < 3; i++) {
      const a = (i * 2 * Math.PI) / 3;
      const seal = new THREE.Mesh(new THREE.BoxGeometry(0.13, 0.13, 0.76), amberMat);
      seal.position.set(1.64 * Math.cos(a), 1.64 * Math.sin(a), 0);
      seal.rotation.z = a;
      rotorGroup.add(seal);

      const midA = a + Math.PI / 3;
      const pocket = new THREE.Mesh(new THREE.BoxGeometry(0.55, 0.08, 0.44), darkAlloy);
      pocket.position.set(1.01 * Math.cos(midA), 1.01 * Math.sin(midA), 0);
      pocket.rotation.z = midA + Math.PI / 2;
      rotorGroup.add(pocket);
    }
    rotaryMech.add(rotorGroup);

    // Twin Spark Plugs on compressed +X waist
    for (const sy of [-0.42, 0.42]) {
      const plug = new THREE.Mesh(new THREE.CylinderGeometry(0.08, 0.08, 0.62, 10).rotateZ(Math.PI / 2), chrome);
      plug.position.set(1.74, sy, 0);
      const ceramic = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.25, 10).rotateZ(Math.PI / 2), new THREE.MeshStandardMaterial({ color: '#F8FAFC' }));
      ceramic.position.set(2.04, sy, 0);
      rotaryWorld.add(plug, ceramic);
    }

    const intakePort = new THREE.Mesh(new THREE.CylinderGeometry(0.22, 0.22, 0.68, 12).rotateZ(Math.PI / 2), cyanMat);
    intakePort.position.set(-1.78, 0.68, 0);
    rotaryWorld.add(intakePort);

    const exhaustPort = new THREE.Mesh(new THREE.CylinderGeometry(0.24, 0.24, 0.68, 12).rotateZ(Math.PI / 2), amberMat);
    exhaustPort.position.set(-1.78, -0.68, 0);
    rotaryWorld.add(exhaustPort);

    // Chamber Gas & Flame Sprites at front cutaway face (z=0.44) with rich non-blown-out colors
    const intakeGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: softCyanTex, transparent: true, blending: THREE.AdditiveBlending, opacity: 0.50, depthWrite: false }));
    intakeGlow.scale.set(1.06, 1.06, 1);

    const compGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: softAmberTex, transparent: true, blending: THREE.AdditiveBlending, opacity: 0.54, depthWrite: false }));
    compGlow.scale.set(0.98, 0.98, 1);

    const sparkArcLead = new THREE.Sprite(new THREE.SpriteMaterial({ map: softSparkTex, transparent: true, blending: THREE.AdditiveBlending, opacity: 0.54, depthWrite: false }));
    sparkArcLead.position.set(1.38, -0.42, 0.44);
    sparkArcLead.scale.set(0.48, 0.48, 1);

    const sparkArcTrail = new THREE.Sprite(new THREE.SpriteMaterial({ map: softSparkTex, transparent: true, blending: THREE.AdditiveBlending, opacity: 0.54, depthWrite: false }));
    sparkArcTrail.position.set(1.38, 0.42, 0.44);
    sparkArcTrail.scale.set(0.48, 0.48, 1);

    const sparkGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: softFireTex, transparent: true, blending: THREE.AdditiveBlending, opacity: 0.48, depthWrite: false }));
    sparkGlow.scale.set(0.78, 0.78, 1);

    const exhaustGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: softFireTex, transparent: true, blending: THREE.AdditiveBlending, opacity: 0.58, depthWrite: false }));
    exhaustGlow.scale.set(1.02, 1.02, 1);

    const rotaryExPlume = new THREE.Sprite(new THREE.SpriteMaterial({ map: softFireTex, transparent: true, blending: THREE.AdditiveBlending, opacity: 0.62, depthWrite: false }));
    rotaryExPlume.position.set(-2.18, -0.68, 0.44);
    rotaryExPlume.scale.set(1.02, 1.02, 1);

    rotaryWorld.add(intakeGlow, compGlow, sparkArcLead, sparkArcTrail, sparkGlow, exhaustGlow, rotaryExPlume);
    scene.add(rotaryWorld);

    // ========================================================================
    // 12-SCENE CAMERA CHOREOGRAPHY (60.0s, 5s per scene)
    // ========================================================================
    function getCameraPose(t) {
      const p1 = clamp(t / 4.8, 0, 1);
      const a1 = lerp(0.48, 0.98, p1);
      const s1Pos = new THREE.Vector3(Math.sin(a1) * 9.6, lerp(1.75, 1.45, p1), 0.15 + Math.cos(a1) * 9.6);
      const s1Look = new THREE.Vector3(0, 0.45, 0.15);

      const p2 = clamp((t - 5.0) / 5.0, 0, 1);
      const a2 = lerp(-0.48, 0.48, p2);
      const s2Pos = new THREE.Vector3(-65 + Math.sin(a2) * 11.0, 22 + lerp(1.8, 1.2, p2), -45 + Math.cos(a2) * 11.0);
      const s2Look = new THREE.Vector3(-65 + 0.12, 22 + 1.05, -45);

      const p3 = clamp((t - 10.0) / 5.0, 0, 1);
      const s3Pos = new THREE.Vector3(-65 + Math.sin(p3 * 1.0) * 11.0, 22 + 1.2, -45 + Math.cos(p3 * 1.0) * 11.0);
      const s3Look = new THREE.Vector3(-65 + 0.12, 22 + 1.05, -45);

      const p4 = clamp((t - 15.0) / 5.0, 0, 1);
      const a4 = lerp(-0.60, 0.60, p4);
      const s4Pos = new THREE.Vector3(40 + Math.sin(a4) * 9.9, 11.62 + 0.75, -25 + Math.cos(a4) * 9.9);
      const s4Look = new THREE.Vector3(40, 11.62, -25);

      const p5 = clamp((t - 20.0) / 5.0, 0, 1);
      const s5Pos = new THREE.Vector3(40 + Math.sin(p5 * 0.85) * 9.9, 11.62 + lerp(0.25, 0.85, p5), -25 + Math.cos(p5 * 0.85) * 9.9);
      const s5Look = new THREE.Vector3(40, 11.62, -25);

      const p6 = clamp((t - 25.0) / 5.0, 0, 1);
      const s6Pos = new THREE.Vector3(40 - 0.75 + p6 * 0.40, 11.62 + 0.40, -25 + 9.9);
      const s6Look = new THREE.Vector3(40 - 0.20, 11.62, -25);

      const p7 = clamp((t - 30.0) / 5.0, 0, 1);
      const s7Pos = new THREE.Vector3(40 + lerp(-0.20, 0.55, p7), 11.62 + 0.40, -25 + 9.9);
      const s7Look = new THREE.Vector3(40 + 0.15, 11.62, -25);

      const p8 = clamp((t - 35.0) / 5.0, 0, 1);
      const s8Pos = new THREE.Vector3(40 + 0.65 - p8 * 0.30, 11.62 + 0.15, -25 + 9.9);
      const s8Look = new THREE.Vector3(40 + 0.25, 11.62, -25);

      const p9 = clamp((t - 40.0) / 5.0, 0, 1);
      const a9 = lerp(-0.35, 0.55, p9);
      const s9Pos = new THREE.Vector3(39.8 + Math.sin(a9) * 10.2, 11.62 + 0.40, -25 + Math.cos(a9) * 10.2);
      const s9Look = new THREE.Vector3(39.8, 11.62, -25);

      const p10 = clamp((t - 45.0) / 5.0, 0, 1);
      const s10Pos = new THREE.Vector3(lerp(-1.45, -1.25, p10), lerp(1.50, 1.40, p10), lerp(3.15, 2.95, p10));
      const s10Look = new THREE.Vector3(0, 0.50, 0.95);

      const p11 = clamp((t - 50.0) / 5.0, 0, 1);
      const s11Pos = new THREE.Vector3(lerp(1.65, 2.02, p11), lerp(1.22, 1.08, p11), lerp(2.22, 1.38, p11));
      const s11Look = new THREE.Vector3(0.36, 0.56, 0.95);

      const p12 = clamp((t - 55.0) / 5.0, 0, 1);
      const s12Pos = new THREE.Vector3(lerp(5.2, 7.6, p12), lerp(1.65, 2.0, p12), lerp(-6.2, -8.8, p12));
      const s12Look = new THREE.Vector3(0, 0.48, -0.1);

      if (t < 4.5) return { pos: s1Pos, look: s1Look, bg: nightSky, rxX: 1.0, fov: 52 };
      if (t < 5.5) {
        const k = easeInOut(t - 4.5);
        return { pos: s1Pos.lerp(s2Pos, k), look: s1Look.lerp(s2Look, k), bg: k > 0.45 ? bpTex : nightSky, rxX: 1.0, fov: lerp(52, 50, k) + Math.sin(k * Math.PI) * 6 };
      }
      if (t < 10.0) return { pos: s2Pos, look: s2Look, bg: bpTex, rxX: 1.0, fov: 50 };
      if (t < 14.5) return { pos: s3Pos, look: s3Look, bg: bpTex, rxX: 1.0, fov: 50 };
      if (t < 15.5) {
        const k = easeInOut(t - 14.5);
        return { pos: s3Pos.lerp(s4Pos, k), look: s3Look.lerp(s4Look, k), bg: bpTex, rxX: 1.0, fov: 50 + Math.sin(k * Math.PI) * 6 };
      }
      if (t < 20.0) return { pos: s4Pos, look: s4Look, bg: bpTex, rxX: 1.0, fov: 50 };
      if (t < 25.0) return { pos: s5Pos, look: s5Look, bg: bpTex, rxX: 1.0, fov: 50 };
      if (t < 30.0) return { pos: s6Pos, look: s6Look, bg: bpTex, rxX: 1.0, fov: 50 };
      if (t < 35.0) return { pos: s7Pos, look: s7Look, bg: bpTex, rxX: 1.0, fov: 50 };
      if (t < 40.0) return { pos: s8Pos, look: s8Look, bg: bpTex, rxX: 1.0, fov: 50 };
      if (t < 44.5) return { pos: s9Pos, look: s9Look, bg: bpTex, rxX: 1.0, fov: lerp(50, 53, p9) };
      if (t < 45.5) {
        const k = easeInOut(t - 44.5);
        return { pos: s9Pos.lerp(s10Pos, k), look: s9Look.lerp(s10Look, k), bg: k > 0.45 ? nightSky : bpTex, rxX: lerp(1.0, 0.07, k), fov: lerp(53, 46, k) + Math.sin(k * Math.PI) * 6 };
      }
      if (t < 54.5) return { pos: t < 50.0 ? s10Pos : s11Pos, look: t < 50.0 ? s10Look : s11Look, bg: nightSky, rxX: 0.07, fov: 46 };
      if (t < 55.5) {
        const k = easeInOut(t - 54.5);
        return { pos: s11Pos.lerp(s12Pos, k), look: s11Look.lerp(s12Look, k), bg: nightSky, rxX: lerp(0.07, 1.0, k), fov: lerp(46, 52, k) + Math.sin(k * Math.PI) * 5 };
      }
      return { pos: s12Pos, look: s12Look, bg: nightSky, rxX: 1.0, fov: 52 };
    }

    let rafId = 0;
    const renderLoop = () => {
      const t = stateRef.current.sec;
      const { pos, look, bg, rxX, fov } = getCameraPose(t);
      const beatFrac = (t * (132.0 / 60.0)) % 1.0;
      const beatKick = Math.pow(1.0 - beatFrac, 3.0);
      const beatFov = fov + beatKick * (t >= 35.0 ? 1.8 : 0.7);
      scene.background = bg;
      scene.fog.color.set(bg === bpTex ? '#050810' : '#090E1C');
      if (Math.abs(camera.fov - beatFov) > 0.05) {
        camera.fov = beatFov;
        camera.updateProjectionMatrix();
      }
      camera.position.copy(pos);
      camera.lookAt(look);
      camera.updateMatrixWorld();

      roadWorld.visible = t < 5.7 || t >= 44.3;
      pistonWorld.visible = t >= 4.3 && t <= 15.7;
      rotaryWorld.visible = t >= 14.3 && t <= 45.7;

      fdYellow.opacity = rxX;
      mazdaBadge.visible = rxX >= 0.8;
      const showWheelSeats = rxX >= 0.25;
      for (const m of xrayHideMeshes) m.visible = showWheelSeats;
      const isXray = rxX < 0.99;
      wheelWellMat.transparent = isXray;
      wheelWellMat.opacity = showWheelSeats ? rxX : 0.0;
      for (const m of [shutlineMat, extTrimMat, extChrome, extAmberGlow, extRedGlow, extYellowGlow, tireMat, bronzeMat]) {
        m.transparent = isXray;
        m.opacity = rxX;
      }
      headSpot.intensity = 9.0 * rxX;
      const roadDim = lerp(0.14, 1.0, rxX);
      sodiumPoolMat.opacity = 0.92 * roadDim;
      sodiumWarm.intensity = 11.5 * roadDim;
      sodiumWarm2.intensity = 9.5 * roadDim;
      engine13B.visible = rxX < 0.90;
      chamberSpot.position.set(look.x, look.y + 1.2, look.z + 2.0);

      asphaltTex.offset.y = -(t * 5.2) % 1;
      let nearestA = 999, nearestZ1 = 2.0, nearestB = 999, nearestZ2 = -8.0;
      const lampNdc = new THREE.Vector3();
      lamps.forEach((lp, i) => {
        const lz = 16 - ((t * 28 + i * 12) % 120);
        lp.position.z = lz;
        const d = Math.abs(lz);
        if (d < nearestA) {
          nearestB = nearestA; nearestZ2 = nearestZ1;
          nearestA = d; nearestZ1 = lz;
        } else if (d < nearestB) {
          nearestB = d; nearestZ2 = lz;
        }
        // Fade out streetlamp halo if its projected screen Y enters #hud-top zone
        lampNdc.set(-3.7, 4.28, lz).project(camera);
        const topFade = lampNdc.z > 1 || lampNdc.z < -1 ? 0 : clamp((0.30 - lampNdc.y) / 0.24, 0, 1);
        lampHalos[i].haloMat.opacity = 0.40 * topFade * roadDim;
      });
      sodiumWarm.position.set(-2.4, 4.3, nearestZ1);
      sodiumWarm2.position.set(-2.4, 4.3, nearestZ2);
      rx7Wheels.forEach((w) => { w.rotation.x = t * 30; });
      rx7.position.y = Math.sin(t * 44) * 0.004;

      // Exact 4-Stroke Piston Engine locked to 132 BPM (1 full 720-deg cycle every 4 beats)
      const pPhase = t * (Math.PI * (132.0 / 60.0));
      const cycle720 = ((pPhase % (Math.PI * 4)) + Math.PI * 4) % (Math.PI * 4);
      const rCrank = 0.72;
      const lRod = 1.55;
      const pinX = -rCrank * Math.sin(pPhase);
      const pinY = -0.95 + rCrank * Math.cos(pPhase);
      const wristY = pinY + Math.sqrt(Math.max(0.01, lRod * lRod - pinX * pinX));
      pHead.position.y = wristY + 0.35;
      pCrank.rotation.z = pPhase;
      pRod.position.set(pinX * 0.5, (pinY + wristY) * 0.5, 0);
      pRod.rotation.z = Math.atan2(pinX, wristY - pinY);
      inCamGear.rotation.z = pPhase * 0.5;
      exCamGear.rotation.z = pPhase * 0.5;
      inCamAsm.rotation.z = pPhase * 0.5;
      exCamAsm.rotation.z = pPhase * 0.5;
      tensioner.rotation.z = pPhase * 1.4;

      // Synced Timing Belt Ribs (tangent travel distance = crankRadius * crankAngle)
      const beltOffset = -pPhase * 0.25;
      for (let i = 0; i < ribCount; i++) {
        const pt = beltData.sampleAt(beltOffset + (i / ribCount) * beltData.totalLen, 0.052);
        beltRibs[i].position.set(pt.x, pt.y, 0.65);
        beltRibs[i].rotation.z = pt.angle;
      }

      // 4-Stroke Timing:
      // 0..PI = Intake, PI..2PI = Compression, 2PI..3PI = Power, 3PI..4PI = Exhaust
      const isIntake = cycle720 < Math.PI;
      const isComp = cycle720 >= Math.PI && cycle720 < Math.PI * 2;
      const isPower = cycle720 >= Math.PI * 2 && cycle720 < Math.PI * 3;
      const isExhaust = cycle720 >= Math.PI * 3;

      const inLift = isIntake ? Math.sin(cycle720) * 0.28 : 0;
      const exLift = isExhaust ? Math.sin(cycle720 - Math.PI * 3) * 0.28 : 0;
      intakeValve.position.y = 2.53 - inLift;
      exhaustValve.position.y = 2.53 - exLift;
      intakeSpring.scale.y = (0.56 - inLift) / 0.56;
      exhaustSpring.scale.y = (0.56 - exLift) / 0.56;

      // Dynamic volumetric combustion chamber gas fill strictly inside [crownY .. 2.52]
      const crownY = pHead.position.y + 0.34;
      const chamberH = Math.max(0.06, 2.52 - crownY);
      const chamberMidY = crownY + chamberH * 0.5;
      chamberGasMesh.scale.y = chamberH;
      chamberGasMesh.position.y = chamberMidY;

      if (isIntake) {
        const u = Math.sin(cycle720);
        chamberGasMat.color.set('#0EA5E9');
        chamberGasMat.opacity = 0.34 + u * 0.30;
        chamberCoreMat.color.set('#38BDF8');
        chamberCoreMat.opacity = 0.28 + u * 0.28;
        pistonChamberLight.color.set('#38BDF8');
        pistonChamberLight.intensity = 3.0 + u * 1.8;
      } else if (isComp) {
        const u = (cycle720 - Math.PI) / Math.PI;
        chamberGasMat.color.set(u > 0.35 ? '#F59E0B' : '#0284C7');
        chamberGasMat.opacity = 0.34 + u * 0.50;
        chamberCoreMat.color.set(u > 0.35 ? '#FDE047' : '#38BDF8');
        chamberCoreMat.opacity = 0.28 + u * 0.48;
        pistonChamberLight.color.set('#F59E0B');
        pistonChamberLight.intensity = 2.0 + u * 4.8;
      } else if (isPower) {
        const u = (cycle720 - Math.PI * 2) / Math.PI;
        chamberGasMat.color.set(u < 0.34 ? '#FDE047' : '#EA580C');
        chamberGasMat.opacity = Math.max(0.28, 0.78 - u * 0.44);
        chamberCoreMat.color.set(u < 0.30 ? '#FEF08A' : '#F59E0B');
        chamberCoreMat.opacity = Math.max(0.22, 0.80 - u * 0.56);
        pistonChamberLight.color.set(u < 0.28 ? '#FEF08A' : '#F97316');
        pistonChamberLight.intensity = u < 0.28 ? 8.5 : 5.0 * (1 - u * 0.55);
      } else {
        const u = (cycle720 - Math.PI * 3) / Math.PI;
        chamberGasMat.color.set('#EA580C');
        chamberGasMat.opacity = 0.52 * (1 - u * 0.72);
        chamberCoreMat.color.set('#F59E0B');
        chamberCoreMat.opacity = 0.36 * (1 - u * 0.75);
        pistonChamberLight.color.set('#EA580C');
        pistonChamberLight.intensity = 3.0 * (1 - u * 0.6);
      }

      pIntakeMist.visible = isIntake;
      pIntakeSwirl.visible = isIntake && cycle720 > 0.35;
      if (isIntake) {
        pIntakeMist.position.y = Math.min(2.14, chamberMidY + chamberH * 0.16);
        pIntakeSwirl.position.y = Math.max(crownY + 0.26, chamberMidY - chamberH * 0.16);
      }
      pCompGlow.visible = isComp && cycle720 > Math.PI * 1.25;
      if (pCompGlow.visible) {
        pCompGlow.position.y = chamberMidY;
        pCompGlow.scale.set(1.02, Math.min(0.56, chamberH * 0.88), 1);
      }
      pIgniteSpark.visible = isPower && cycle720 < Math.PI * 2.28;
      pPowerFire.visible = isPower && cycle720 < Math.PI * 2.85;
      if (pPowerFire.visible) {
        pPowerFire.position.y = chamberMidY;
        pPowerFire.scale.set(1.04, clamp(chamberH * 0.92, 0.54, 1.04), 1);
      }

      // Glowing Exhaust Header & Dynamic Exhaust Flame Jet
      const exPulse = isExhaust ? Math.sin(cycle720 - Math.PI * 3) : 0;
      const residualHeat = isPower ? 0.55 : isIntake ? 0.22 : 0.16;
      exHeaderMat.emissiveIntensity = residualHeat + exPulse * 1.45;
      exJetGroup.visible = isExhaust && exPulse > 0.06;
      if (exJetGroup.visible) {
        const flutter = 0.88 + 0.24 * Math.sin(t * 58);
        exJetGroup.scale.set(0.75 + exPulse * 0.55, (0.60 + exPulse * 0.90) * flutter, 0.75 + exPulse * 0.55);
        exCoreMat.opacity = 0.55 + exPulse * 0.42;
        exOuterMat.opacity = 0.35 + exPulse * 0.45;
        exJetSprites.forEach(({ js, jsMat, idx }) => {
          const ph = (t * 14 + idx * 0.25) % 1;
          js.position.set(Math.sin(t * 25 + idx) * 0.05, 0.32 + ph * 1.15, 0);
          const s = 0.42 + ph * 0.62;
          js.scale.set(s, s, 1);
          jsMat.opacity = (1 - ph) * exPulse * 0.88;
        });
      }

      // Scene 3: vivid Red/Amber pulsing TDC & BDC stop ring around piston crown
      const stopStrength = Math.abs(Math.cos(pPhase));
      const isStopping = t >= 9.5 && t <= 15.6 && stopStrength > 0.85;
      stopRingGroup.visible = isStopping;
      if (isStopping) {
        stopRingGroup.position.set(0, crownY + 0.02, 0);
        const pulse = 1.0 + 0.07 * Math.sin(t * 28);
        stopRingGroup.scale.set(pulse, 1, pulse);
        const kStop = clamp((stopStrength - 0.85) / 0.15, 0, 1);
        stopOuterMat.opacity = 0.55 + 0.45 * kStop;
        stopInnerMat.opacity = 0.55 + 0.45 * kStop;
      }

      // Smooth C1-continuous Wankel Kinematics (flank aligns cleanly at twin spark plugs at t=37.0s)
      let shaftAngle;
      if (t <= 40.0) {
        shaftAngle = -4.2 * t - 3.36;
      } else {
        const dt = t - 40.0;
        const u = clamp(dt / 5.0, 0, 1);
        const extra = dt <= 5.0
          ? (4.2 * dt + 23.8 * (dt * u * u / 3.0))
          : (4.2 * 5.0 + 23.8 * (5.0 / 3.0) + 28.0 * (dt - 5.0));
        shaftAngle = -4.2 * 40.0 - 3.36 - extra;
      }
      const rotorAngle = shaftAngle / 3.0;
      const e = 0.28;
      eShaft.rotation.z = shaftAngle;
      rotorGroup.position.set(e * Math.cos(shaftAngle), e * Math.sin(shaftAngle), 0);
      rotorGroup.rotation.z = rotorAngle;

      // Exact geometric midpoint between rotor flank and epitrochoid wall, placed at front cutaway z=0.44
      const shaftWorldAngle = shaftAngle + Math.PI / 2;
      const rotCx = e * Math.cos(shaftWorldAngle);
      const rotCy = e * Math.sin(shaftWorldAngle);
      let inPos = null, cmpPos = null, pwrPos = null, exPos = null;
      let cmpLevel = 0, igniteFlash = 0, exLevel = 0;
      for (let k = 0; k < 3; k++) {
        const wAngle = Math.atan2(
          Math.sin(Math.PI / 2 + rotorAngle + k * (2 * Math.PI / 3) + Math.PI / 3),
          Math.cos(Math.PI / 2 + rotorAngle + k * (2 * Math.PI / 3) + Math.PI / 3)
        );
        const fx = rotCx + 1.07 * Math.cos(wAngle);
        const fy = rotCy + 1.07 * Math.sin(wAngle);
        const tLoc = wAngle - Math.PI / 2;
        const hxLoc = e * Math.cos(3 * tLoc) + 1.68 * Math.cos(tLoc);
        const hyLoc = e * Math.sin(3 * tLoc) + 1.68 * Math.sin(tLoc);
        const cx = (fx - hyLoc) * 0.5;
        const cy = (fy + hxLoc) * 0.5;

        if (wAngle >= 0.65 && wAngle <= 2.76) {
          inPos = { x: cx, y: cy };
        }
        if (wAngle >= -0.18 && wAngle < 0.88) {
          cmpPos = { x: cx, y: cy };
          cmpLevel = clamp(1 - (wAngle + 0.18) / 1.06, 0.25, 1.0);
        }
        if (wAngle >= -1.55 && wAngle <= 0.35) {
          pwrPos = { x: cx, y: cy };
          igniteFlash = Math.exp(-Math.pow((wAngle + 0.08) / 0.55, 2));
        }
        if (wAngle >= -2.96 && wAngle <= -0.84) {
          exPos = { x: cx, y: cy };
          exLevel = clamp(1 - Math.abs(wAngle + 2.05) / 1.15, 0.35, 1.0);
        }
      }

      intakeGlow.visible = t >= 25.0 && inPos !== null;
      if (inPos) intakeGlow.position.set(inPos.x, inPos.y, 0.44);

      compGlow.visible = t >= 30.0 && cmpPos !== null;
      if (cmpPos) {
        compGlow.position.set(cmpPos.x, cmpPos.y, 0.44);
        const cs = 0.88 + cmpLevel * 0.28;
        compGlow.scale.set(cs, cs, 1);
      }

      const fireBeat = igniteFlash > 0.32;
      sparkArcLead.visible = t >= 35.0 && igniteFlash > 0.38;
      sparkArcTrail.visible = t >= 35.0 && igniteFlash > 0.32;
      sparkGlow.visible = t >= 35.0 && fireBeat && pwrPos !== null;
      if (pwrPos) {
        sparkGlow.position.set(pwrPos.x, pwrPos.y, 0.44);
        const ps = 0.70 + igniteFlash * 0.12;
        sparkGlow.scale.set(ps, ps, 1);
      }

      exhaustGlow.visible = t >= 40.0 && exPos !== null;
      if (exPos) exhaustGlow.position.set(exPos.x, exPos.y, 0.44);
      rotaryExPlume.visible = t >= 40.0 && exLevel > 0.32;
      if (rotaryExPlume.visible) {
        const es = 0.86 + exLevel * 0.28 + Math.sin(t * 48) * 0.08;
        rotaryExPlume.scale.set(es, es, 1);
      }

      // Dynamic chamber illumination across Scenes 4-9 (capped <= 2.6 warm gold to prevent white blowout)
      if (t >= 35.0 && igniteFlash > 0.35) {
        rotaryAccentLight.color.set('#F59E0B');
        rotaryAccentLight.intensity = Math.min(2.6, 1.8 + igniteFlash * 0.8);
      } else if (t >= 30.0 && t < 35.0) {
        rotaryAccentLight.color.set('#F59E0B');
        rotaryAccentLight.intensity = 1.9 + cmpLevel * 0.6;
      } else {
        rotaryAccentLight.color.set('#38BDF8');
        rotaryAccentLight.intensity = 1.8;
      }

      rx7Rotors.forEach((r, idx) => {
        const sa = t * 24.0 + idx * Math.PI;
        r.position.x = 0.22 * Math.cos(sa);
        r.position.y = 0.22 * Math.sin(sa);
        r.rotation.z = sa / 3.0;
      });
      turboWheels.forEach((tw, idx) => { tw.rotation.x = t * (45 + idx * 12); });

      const showFlames = t >= 54.5;
      rxJetGroup.visible = showFlames;
      if (showFlames) {
        const pulse = 0.92 + 0.18 * Math.sin(t * 48);
        rxJetGroup.scale.set(0.95 + 0.10 * Math.cos(t * 32), pulse, 0.95 + 0.10 * Math.cos(t * 32));
        rxCoreMat.opacity = 0.72 + 0.14 * Math.sin(t * 52);
        rxOuterMat.opacity = 0.34 + 0.10 * Math.sin(t * 44);
        rxSoftGlowMat.opacity = 0.36;
      }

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
