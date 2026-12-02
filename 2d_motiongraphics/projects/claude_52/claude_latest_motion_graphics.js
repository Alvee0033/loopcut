import React from 'react';

// ============================================================================
// CLAUDE 5.2 & 5.5 — TRUE 3D CAMERA + KURZGESAGT LIGHTING ENGINE (15 × 4.0s)
// Real CSS 3D Perspective Planes • Directional Rim/Shadow Crescents • 4-pt FX
// ============================================================================

export const SCENE_DURATION = 4.0;
export const TOTAL_DURATION = 60.0;
export const TRANSITION_DURATION = 0.42;

export const SCENES = [
  { id: 1,  start: 0.0,  end: 4.0,  title: 'BIG LAUNCH',         accent: '#F97316', cam: 'dollyIn',   trans: 'none',       subtitle: 'Two giant Claude 5.2 upgrades just dropped.' },
  { id: 2,  start: 4.0,  end: 8.0,  title: 'ONE BRAIN, TWO JOBS',accent: '#EA580C', cam: 'orbitRight',trans: 'zoomScreen', subtitle: 'Same powerhouse brain. Two very different jobs.' },
  { id: 3,  start: 8.0,  end: 12.0, title: 'OPEN TO EVERYONE',   accent: '#0D9488', cam: 'truckLeft', trans: 'whipLeft',   subtitle: 'Fable 5.2 is open to everyone.' },
  { id: 4,  start: 12.0, end: 16.0, title: 'SECURITY VAULT',     accent: '#DC2626', cam: 'dollyIn',   trans: 'curtain',    subtitle: 'Mythos 5.2 stays locked for trusted defenders.' },
  { id: 5,  start: 16.0, end: 20.0, title: 'STOPPING HACKERS',   accent: '#E11D48', cam: 'orbitLeft', trans: 'whipRight',  subtitle: 'Finds hidden flaws before hackers do.' },
  { id: 6,  start: 20.0, end: 24.0, title: 'SMARTER CODING',     accent: '#4F46E5', cam: 'lowTiltUp', trans: 'tiltUp',     subtitle: 'Hits 69.9% on real coding tests.' },
  { id: 7,  start: 24.0, end: 28.0, title: 'FULL REBUILDS',      accent: '#7C3AED', cam: 'pullBack',  trans: 'iris',       subtitle: 'Rewrites whole apps from start to finish.' },
  { id: 8,  start: 28.0, end: 32.0, title: '20% LOWER PRICE',    accent: '#059669', cam: 'truckLeft', trans: 'whipLeft',   subtitle: '20% cheaper—just $8 per million words.' },
  { id: 9,  start: 32.0, end: 36.0, title: 'HUGE MEMORY',        accent: '#0284C7', cam: 'dollyIn',   trans: 'curtain',    subtitle: 'Reads a million tokens at once.' },
  { id: 10, start: 36.0, end: 40.0, title: '2.5x FASTER',        accent: '#0EA5E9', cam: 'orbitRight',trans: 'whipLeft',   subtitle: 'Fast Mode runs 2.5× faster.' },
  { id: 11, start: 40.0, end: 44.0, title: 'FIXES ITS OWN BUGS', accent: '#16A34A', cam: 'dollyIn',   trans: 'iris',       subtitle: 'Tests and fixes bugs on autopilot.' },
  { id: 12, start: 44.0, end: 48.0, title: 'REMEMBERS YOUR WORK',accent: '#0D9488', cam: 'orbitLeft', trans: 'whipRight',  subtitle: 'Plugs into your tools and remembers.' },
  { id: 13, start: 48.0, end: 52.0, title: 'TINY HELPER BOTS',   accent: '#0284C7', cam: 'truckLeft', trans: 'curtain',    subtitle: 'Haiku 5.5 handles quick tasks instantly.' },
  { id: 14, start: 52.0, end: 56.0, title: 'FASTER EVERYDAY AI', accent: '#9333EA', cam: 'lowTiltUp', trans: 'tiltUp',     subtitle: 'Opus & Sonnet 5.5 run 30% faster.' },
  { id: 15, start: 56.0, end: 60.0, title: 'BUILD WITH CLAUDE',  accent: '#EA580C', cam: 'pullBack',  trans: 'iris',       subtitle: 'AI now builds alongside you.' },
];

export const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
export const lerp = (a, b, t) => a + (b - a) * clamp(t, 0, 1);
export const easeOutCubic = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
export const easeInOutCubic = (t) => {
  const x = clamp(t, 0, 1);
  return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};
export const spring = (t) => {
  const x = clamp(t, 0, 1);
  if (x === 0 || x === 1) return x;
  return Math.pow(2, -10 * x) * Math.sin((x * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1;
};

const h = React.createElement;
const INK = '#1E1B4B';

export function getSceneAtTime(sec) {
  const t = ((sec % TOTAL_DURATION) + TOTAL_DURATION) % TOTAL_DURATION;
  const idx = Math.min(SCENES.length - 1, Math.floor(t / SCENE_DURATION));
  return { scene: SCENES[idx], index: idx, localTime: t - idx * SCENE_DURATION, globalTime: t };
}

// ============================================================================
// TRUE 3D CINEMATIC CAMERA RIG (CSS PERSPECTIVE + ROTATE X/Y + DOLLY Z)
// ============================================================================

function get3DCameraStyle(scene, localTime) {
  const p = easeInOutCubic(clamp(localTime / SCENE_DURATION, 0, 1));
  let rx = 0, ry = 0, tx = 0, ty = 0, tz = 0;

  if (scene.cam === 'dollyIn') {
    tz = lerp(-30, 85, p);
    rx = lerp(3, -2, p);
  } else if (scene.cam === 'pullBack') {
    tz = lerp(95, -15, p);
    rx = lerp(-3, 2, p);
  } else if (scene.cam === 'orbitRight') {
    ry = lerp(-9, 9, p);
    tx = lerp(18, -18, p);
    tz = 35;
  } else if (scene.cam === 'orbitLeft') {
    ry = lerp(9, -9, p);
    tx = lerp(-18, 18, p);
    tz = 35;
  } else if (scene.cam === 'truckLeft') {
    tx = lerp(-26, 26, p);
    ry = lerp(5, -5, p);
    tz = 25;
  } else if (scene.cam === 'lowTiltUp') {
    rx = lerp(10, -4, p);
    ty = lerp(24, -22, p);
    tz = 40;
  }

  return {
    width: '100%',
    height: '100%',
    transformStyle: 'preserve-3d',
    transform: `perspective(950px) scale(1.16) translate3d(${tx}px, ${ty}px, ${tz}px) rotateX(${rx}deg) rotateY(${ry}deg)`,
    willChange: 'transform',
  };
}

// ============================================================================
// DEFS: KURZGESAGT HALOS, DIRECTIONAL LIGHTING & MATERIAL GRADIENTS
// ============================================================================

function SharedDefs() {
  return h(
    'defs',
    null,
    h('filter', { id: 'softShadow', x: '-25%', y: '-25%', width: '150%', height: '150%' },
      h('feDropShadow', { dx: -4, dy: 10, stdDeviation: 8, floodColor: '#0F172A', floodOpacity: 0.22 })
    ),
    h('filter', { id: 'haloGlow', x: '-60%', y: '-60%', width: '220%', height: '220%' },
      h('feGaussianBlur', { stdDeviation: 14 })
    ),
    h('filter', { id: 'neonGlow', x: '-40%', y: '-40%', width: '180%', height: '180%' },
      h('feGaussianBlur', { stdDeviation: 5, result: 'blur' }),
      h('feMerge', null, h('feMergeNode', { in: 'blur' }), h('feMergeNode', { in: 'SourceGraphic' }))
    ),
    h('linearGradient', { id: 'sunBeam', x1: '0', y1: '0', x2: '0', y2: '1' },
      h('stop', { offset: '0%', stopColor: '#FEF08A', stopOpacity: 0.48 }),
      h('stop', { offset: '100%', stopColor: '#FEF08A', stopOpacity: 0.0 })
    ),
    h('linearGradient', { id: 'claudeGrad', x1: '1', y1: '0', x2: '0', y2: '1' },
      h('stop', { offset: '0%', stopColor: '#FDBA74' }),
      h('stop', { offset: '45%', stopColor: '#EA580C' }),
      h('stop', { offset: '100%', stopColor: '#9A3412' })
    ),
    h('linearGradient', { id: 'metalGrad', x1: '1', y1: '0', x2: '0', y2: '1' },
      h('stop', { offset: '0%', stopColor: '#F8FAFC' }),
      h('stop', { offset: '55%', stopColor: '#CBD5E1' }),
      h('stop', { offset: '100%', stopColor: '#64748B' })
    ),
    h('linearGradient', { id: 'goldGrad', x1: '1', y1: '0', x2: '0', y2: '1' },
      h('stop', { offset: '0%', stopColor: '#FEF9C3' }),
      h('stop', { offset: '50%', stopColor: '#F59E0B' }),
      h('stop', { offset: '100%', stopColor: '#B45309' })
    ),
    h('linearGradient', { id: 'skinGrad', x1: '1', y1: '0', x2: '0', y2: '1' },
      h('stop', { offset: '0%', stopColor: '#FFEDD5' }),
      h('stop', { offset: '100%', stopColor: '#FDBA74' })
    ),
    h('linearGradient', { id: 'hoodieGrad', x1: '1', y1: '0', x2: '0', y2: '1' },
      h('stop', { offset: '0%', stopColor: '#60A5FA' }),
      h('stop', { offset: '50%', stopColor: '#2563EB' }),
      h('stop', { offset: '100%', stopColor: '#1E3A8A' })
    ),
    h('linearGradient', { id: 'skyWarm', x1: '0', y1: '0', x2: '0', y2: '1' },
      h('stop', { offset: '0%', stopColor: '#FEF3C7' }),
      h('stop', { offset: '55%', stopColor: '#FFFBEB' }),
      h('stop', { offset: '100%', stopColor: '#FED7AA' })
    ),
    h('linearGradient', { id: 'skyTeal', x1: '0', y1: '0', x2: '0', y2: '1' },
      h('stop', { offset: '0%', stopColor: '#BAE6FD' }),
      h('stop', { offset: '60%', stopColor: '#E0F2FE' }),
      h('stop', { offset: '100%', stopColor: '#CCFBF1' })
    ),
    h('linearGradient', { id: 'skyVault', x1: '0', y1: '0', x2: '0', y2: '1' },
      h('stop', { offset: '0%', stopColor: '#FFE4E6' }),
      h('stop', { offset: '60%', stopColor: '#FFF1F2' }),
      h('stop', { offset: '100%', stopColor: '#FECDD3' })
    ),
    h('linearGradient', { id: 'skyCity', x1: '0', y1: '0', x2: '0', y2: '1' },
      h('stop', { offset: '0%', stopColor: '#C7D2FE' }),
      h('stop', { offset: '60%', stopColor: '#EEF2FF' }),
      h('stop', { offset: '100%', stopColor: '#DDD6FE' })
    )
  );
}

function FourPointSparkles({ t, color = '#F97316', count = 12 }) {
  return h(
    'g',
    { pointerEvents: 'none' },
    Array.from({ length: count }).map((_, i) => {
      const x = ((i * 97 + t * (14 + (i % 3) * 8)) % 500) + 20;
      const y = 90 + ((i * 137 - t * (18 + (i % 4) * 6)) % 760 + 760) % 760;
      const s = 5 + 5 * Math.abs(Math.sin(t * 3.5 + i));
      const op = 0.35 + 0.55 * Math.abs(Math.sin(t * 3.5 + i));
      return h('path', {
        key: i,
        d: `M ${x} ${y - s} Q ${x} ${y} ${x + s} ${y} Q ${x} ${y} ${x} ${y + s} Q ${x} ${y} ${x - s} ${y} Q ${x} ${y} ${x} ${y - s} Z`,
        fill: color,
        opacity: op,
      });
    })
  );
}

function ClaudeStarburst({ x = 0, y = 0, r = 24, spin = 0, color = '#F97316' }) {
  return h(
    'g',
    { transform: `translate(${x}, ${y}) rotate(${spin})` },
    [0, 36, 72, 108, 144].map((a) =>
      h('rect', { key: a, x: -r * 0.14, y: -r, width: r * 0.28, height: r * 2, rx: r * 0.14, fill: color, transform: `rotate(${a})` })
    )
  );
}

function SpeechBubble({ x, y, text, accent = '#EA580C' }) {
  const w = Math.max(96, text.length * 9.5 + 26);
  return h(
    'g',
    { transform: `translate(${x}, ${y})`, filter: 'url(#softShadow)' },
    h('rect', { x: -w / 2, y: -22, width: w, height: 34, rx: 16, fill: '#FFFFFF', stroke: accent, strokeWidth: 2.5 }),
    h('path', { d: 'M -8 12 L 0 22 L 8 12 Z', fill: '#FFFFFF', stroke: accent, strokeWidth: 2.5 }),
    h('rect', { x: -10, y: 9, width: 20, height: 5, fill: '#FFFFFF' }),
    h('text', { x: 0, y: 0, textAnchor: 'middle', fill: INK, fontSize: 13, fontWeight: 800, fontFamily: 'sans-serif' }, text)
  );
}

// ============================================================================
// KURZGESAGT-SHADED ORB / PLANET COMPONENT (LIT FROM RIGHT + HALO + CRESCENT)
// ============================================================================

function LitOrb({ cx, cy, r, baseColor, bandColor, label, sub, id }) {
  const clipId = `orb-clip-${id}`;
  return h(
    'g',
    { transform: `translate(${cx}, ${cy})`, filter: 'url(#softShadow)' },
    h('clipPath', { id: clipId }, h('circle', { cx: 0, cy: 0, r })),
    // Blurred Outer Halo
    h('circle', { cx: 0, cy: 0, r: r * 1.18, fill: baseColor, opacity: 0.45, filter: 'url(#haloGlow)' }),
    h('g', { clipPath: `url(#${clipId})` },
      h('circle', { cx: 0, cy: 0, r, fill: baseColor }),
      // Atmospheric bands
      h('rect', { x: -r, y: -r * 0.45, width: r * 2, height: r * 0.22, fill: bandColor, opacity: 0.55 }),
      h('rect', { x: -r, y: r * 0.15, width: r * 2, height: r * 0.18, fill: bandColor, opacity: 0.45 }),
      // Left-side Night Shadow Crescent (lit from right!)
      h('ellipse', { cx: -r * 0.58, cy: 0, rx: r * 0.98, ry: r * 1.25, fill: '#0F172A', opacity: 0.34 }),
      // Right-side Rim Specular Highlight
      h('ellipse', { cx: r * 0.52, cy: -r * 0.36, rx: r * 0.16, ry: r * 0.28, fill: '#FFFFFF', opacity: 0.35, transform: 'rotate(-20)' })
    ),
    h('circle', { cx: 0, cy: 0, r, fill: 'none', stroke: INK, strokeWidth: 3 }),
    label && h('text', { x: 0, y: -4, textAnchor: 'middle', fill: '#FFF', fontSize: 22, fontWeight: 900, fontFamily: 'sans-serif' }, label),
    sub && h('text', { x: 0, y: 20, textAnchor: 'middle', fill: '#F8FAFC', fontSize: 12, fontWeight: 800, fontFamily: 'sans-serif' }, sub)
  );
}

// ============================================================================
// DETAILED CHARACTERS
// ============================================================================

function ClaudeBot({ x, y, scale = 1, t = 0, facing = 1, mood = 'happy', lArm = -25, rArm = 25, say = null }) {
  const floatY = Math.sin(t * 4.5) * 6;
  const spin = t * 75;
  const blink = (t % 3.0) > 2.86 ? 0.15 : 1;
  const jet = 0.75 + 0.25 * Math.sin(t * 24);

  return h(
    'g',
    { transform: `translate(${x}, ${y + floatY})` },
    say && h(SpeechBubble, { x: 0, y: -132, text: say, accent: '#EA580C' }),
    h('g', { transform: `scale(${scale * facing}, ${scale})`, filter: 'url(#softShadow)' },
      h('ellipse', { cx: 0, cy: 102 - floatY * 0.6, rx: 40, ry: 8, fill: 'rgba(15,23,42,0.22)' }),
      h('path', { d: `M -15 62 L 0 ${86 + jet * 14} L 15 62 Z`, fill: '#38BDF8', opacity: 0.75, filter: 'url(#neonGlow)' }),
      h('path', { d: `M -8 62 L 0 ${78 + jet * 9} L 8 62 Z`, fill: '#E0F2FE' }),
      h('g', { transform: `translate(-42, 6) rotate(${lArm + Math.sin(t * 5) * 6})` },
        h('circle', { cx: 0, cy: 0, r: 8, fill: 'url(#metalGrad)', stroke: INK, strokeWidth: 2 }),
        h('rect', { x: -7, y: 2, width: 14, height: 22, rx: 7, fill: 'url(#claudeGrad)', stroke: INK, strokeWidth: 2.2 }),
        h('circle', { cx: 0, cy: 25, r: 6, fill: 'url(#metalGrad)', stroke: INK, strokeWidth: 2 }),
        h('rect', { x: -6, y: 26, width: 12, height: 16, rx: 6, fill: '#FFF7ED', stroke: INK, strokeWidth: 2.2 })
      ),
      h('g', { transform: `translate(42, 6) rotate(${rArm - Math.sin(t * 5) * 6})` },
        h('circle', { cx: 0, cy: 0, r: 8, fill: 'url(#metalGrad)', stroke: INK, strokeWidth: 2 }),
        h('rect', { x: -7, y: 2, width: 14, height: 22, rx: 7, fill: 'url(#claudeGrad)', stroke: INK, strokeWidth: 2.2 }),
        h('circle', { cx: 0, cy: 25, r: 6, fill: 'url(#metalGrad)', stroke: INK, strokeWidth: 2 }),
        h('rect', { x: -6, y: 26, width: 12, height: 16, rx: 6, fill: '#FFF7ED', stroke: INK, strokeWidth: 2.2 })
      ),
      h('rect', { x: -38, y: -8, width: 76, height: 72, rx: 24, fill: 'url(#claudeGrad)', stroke: INK, strokeWidth: 2.8 }),
      h('rect', { x: -24, y: 8, width: 48, height: 42, rx: 13, fill: '#FFF7ED', stroke: INK, strokeWidth: 2.2 }),
      h(ClaudeStarburst, { x: 0, y: 29, r: 15, spin: spin * 0.4 }),
      h('rect', { x: -16, y: -14, width: 32, height: 8, rx: 4, fill: 'url(#metalGrad)', stroke: INK, strokeWidth: 2 }),
      h('line', { x1: 0, y1: -58, x2: 0, y2: -78, stroke: INK, strokeWidth: 3.5 }),
      h(ClaudeStarburst, { x: 0, y: -84, r: 13, spin }),
      h('rect', { x: -50, y: -40, width: 10, height: 24, rx: 5, fill: 'url(#metalGrad)', stroke: INK, strokeWidth: 2 }),
      h('rect', { x: 40, y: -40, width: 10, height: 24, rx: 5, fill: 'url(#metalGrad)', stroke: INK, strokeWidth: 2 }),
      h('rect', { x: -45, y: -60, width: 90, height: 58, rx: 22, fill: '#FDBA74', stroke: INK, strokeWidth: 2.8 }),
      h('rect', { x: -35, y: -49, width: 70, height: 36, rx: 13, fill: '#0F172A', stroke: '#38BDF8', strokeWidth: 1.5 }),
      h('path', { d: 'M -29 -45 L 22 -45 L 12 -35 L -29 -35 Z', fill: '#FFFFFF', opacity: 0.16 }),
      mood === 'alert'
        ? h('g', null,
            h('path', { d: 'M -21 -36 L -10 -31 L -21 -26', fill: 'none', stroke: '#F87171', strokeWidth: 3.4, strokeLinecap: 'round' }),
            h('path', { d: 'M 21 -36 L 10 -31 L 21 -26', fill: 'none', stroke: '#F87171', strokeWidth: 3.4, strokeLinecap: 'round' })
          )
        : h('g', null,
            h('ellipse', { cx: -15, cy: -31, rx: 6.5, ry: 7.5 * blink, fill: '#38BDF8', filter: 'url(#neonGlow)' }),
            h('ellipse', { cx: 15, cy: -31, rx: 6.5, ry: 7.5 * blink, fill: '#38BDF8', filter: 'url(#neonGlow)' }),
            h('circle', { cx: -13, cy: -33, r: 2.2, fill: '#FFFFFF' }),
            h('circle', { cx: 17, cy: -33, r: 2.2, fill: '#FFFFFF' }),
            h('path', { d: 'M -9 -20 Q 0 -13, 9 -20', fill: 'none', stroke: '#FDE68A', strokeWidth: 2.6, strokeLinecap: 'round' })
          )
    )
  );
}

function DevCharacter({ x, y, scale = 1, t = 0, facing = 1, pose = 'walk', say = null }) {
  const blink = (t % 3.2) > 3.06 ? 0.1 : 1;
  const spd = pose === 'run' ? 13 : 8;
  const c = pose === 'walk' || pose === 'run' ? Math.sin(t * spd) : 0;
  const lLeg = c * 28, rLeg = -c * 28, bob = Math.abs(c) * -7;
  const lArm = pose === 'cheer' ? -135 : -c * 34;
  const rArm = pose === 'cheer' ? 135 : pose === 'point' ? -105 : c * 34;

  return h(
    'g',
    { transform: `translate(${x}, ${y + bob})` },
    say && h(SpeechBubble, { x: 0, y: -132, text: say, accent: '#2563EB' }),
    h('g', { transform: `scale(${scale * facing}, ${scale})`, filter: 'url(#softShadow)' },
      h('ellipse', { cx: 0, cy: 98 - bob * 0.5, rx: 36, ry: 7, fill: 'rgba(15,23,42,0.2)' }),
      h('g', { transform: `translate(-11, 30) rotate(${lLeg})` },
        h('rect', { x: -8, y: 0, width: 17, height: 52, rx: 8, fill: '#1E293B', stroke: INK, strokeWidth: 2.5 }),
        h('rect', { x: -9, y: 48, width: 24, height: 12, rx: 6, fill: '#FFFFFF', stroke: INK, strokeWidth: 2.4 }),
        h('line', { x1: -8, y1: 56, x2: 14, y2: 56, stroke: '#3B82F6', strokeWidth: 2.5 })
      ),
      h('g', { transform: `translate(11, 30) rotate(${rLeg})` },
        h('rect', { x: -8, y: 0, width: 17, height: 52, rx: 8, fill: '#334155', stroke: INK, strokeWidth: 2.5 }),
        h('rect', { x: -9, y: 48, width: 24, height: 12, rx: 6, fill: '#FFFFFF', stroke: INK, strokeWidth: 2.4 }),
        h('line', { x1: -8, y1: 56, x2: 14, y2: 56, stroke: '#3B82F6', strokeWidth: 2.5 })
      ),
      h('g', { transform: `translate(0, 28)` },
        h('g', { transform: `translate(-25, -50) rotate(${lArm})` },
          h('rect', { x: -7, y: 0, width: 15, height: 42, rx: 7, fill: 'url(#hoodieGrad)', stroke: INK, strokeWidth: 2.4 }),
          h('circle', { cx: 0, cy: 44, r: 7, fill: 'url(#skinGrad)', stroke: INK, strokeWidth: 2 })
        ),
        h('rect', { x: -28, y: -58, width: 56, height: 64, rx: 16, fill: 'url(#hoodieGrad)', stroke: INK, strokeWidth: 2.8 }),
        h('path', { d: 'M -18 -58 Q 0 -44, 18 -58', fill: '#1E40AF', stroke: INK, strokeWidth: 2 }),
        h('rect', { x: -16, y: -22, width: 32, height: 18, rx: 6, fill: '#1D4ED8', stroke: INK, strokeWidth: 1.8 }),
        h('line', { x1: -5, y1: -50, x2: -5, y2: -28, stroke: '#FFFFFF', strokeWidth: 2, strokeLinecap: 'round' }),
        h('line', { x1: 5, y1: -50, x2: 5, y2: -28, stroke: '#FFFFFF', strokeWidth: 2, strokeLinecap: 'round' }),
        h('g', { transform: 'translate(0, -64)' },
          h('circle', { cx: 0, cy: -28, r: 26, fill: 'url(#skinGrad)', stroke: INK, strokeWidth: 2.5 }),
          h('ellipse', { cx: -14, cy: -21, rx: 4, ry: 2.2, fill: '#FB7185', opacity: 0.45 }),
          h('ellipse', { cx: 14, cy: -21, rx: 4, ry: 2.2, fill: '#FB7185', opacity: 0.45 }),
          h('path', { d: 'M -27 -30 C -30 -60, 22 -64, 27 -33 C 15 -48, -10 -48, -27 -30 Z', fill: INK }),
          h('ellipse', { cx: -8, cy: -30, rx: 3.2, ry: 3.6 * blink, fill: INK }),
          h('ellipse', { cx: 8, cy: -30, rx: 3.2, ry: 3.6 * blink, fill: INK }),
          h('circle', { cx: -8, cy: -30, r: 8.5, fill: 'rgba(255,255,255,0.25)', stroke: INK, strokeWidth: 2.2 }),
          h('circle', { cx: 8, cy: -30, r: 8.5, fill: 'rgba(255,255,255,0.25)', stroke: INK, strokeWidth: 2.2 }),
          h('path', { d: 'M -6 -16 Q 0 -10, 7 -16', fill: 'none', stroke: INK, strokeWidth: 2.4, strokeLinecap: 'round' })
        ),
        h('g', { transform: `translate(25, -50) rotate(${rArm})` },
          h('rect', { x: -7, y: 0, width: 15, height: 42, rx: 7, fill: 'url(#hoodieGrad)', stroke: INK, strokeWidth: 2.4 }),
          h('circle', { cx: 0, cy: 44, r: 7, fill: 'url(#skinGrad)', stroke: INK, strokeWidth: 2 })
        )
      )
    )
  );
}

function CyberAgent({ x, y, scale = 1, t = 0, facing = -1, say = null }) {
  const scanX = Math.sin(t * 6) * 10;
  return h(
    'g',
    { transform: `translate(${x}, ${y})` },
    say && h(SpeechBubble, { x: 0, y: -128, text: say, accent: '#EF4444' }),
    h('g', { transform: `scale(${scale * facing}, ${scale})`, filter: 'url(#softShadow)' },
      h('ellipse', { cx: 0, cy: 96, rx: 34, ry: 7, fill: 'rgba(15,23,42,0.22)' }),
      h('rect', { x: -20, y: 30, width: 16, height: 58, rx: 8, fill: '#0F172A', stroke: INK, strokeWidth: 2.5 }),
      h('rect', { x: 4, y: 30, width: 16, height: 58, rx: 8, fill: '#1E293B', stroke: INK, strokeWidth: 2.5 }),
      h('path', { d: 'M -34 -30 L 34 -30 L 28 38 L -28 38 Z', fill: '#1E293B', stroke: '#EF4444', strokeWidth: 2.8 }),
      h('ellipse', { cx: -28, cy: -28, rx: 12, ry: 8, fill: '#334155', stroke: '#EF4444', strokeWidth: 2 }),
      h('ellipse', { cx: 28, cy: -28, rx: 12, ry: 8, fill: '#334155', stroke: '#EF4444', strokeWidth: 2 }),
      h('path', { d: 'M 0 -14 L 14 -8 L 11 9 L 0 18 L -11 9 L -14 -8 Z', fill: '#EF4444', filter: 'url(#neonGlow)' }),
      h('circle', { cx: 0, cy: -58, r: 24, fill: '#334155', stroke: INK, strokeWidth: 2.5 }),
      h('rect', { x: -20, y: -66, width: 40, height: 14, rx: 6, fill: '#09090B', stroke: '#EF4444', strokeWidth: 2 }),
      h('circle', { cx: scanX, cy: -59, r: 4.5, fill: '#EF4444', filter: 'url(#neonGlow)' })
    )
  );
}

function HaikuDrone({ x, y, t, idx = 0 }) {
  const bob = Math.sin(t * 8 + idx * 2) * 7;
  const rotor = 18 + Math.sin(t * 45 + idx) * 6;
  return h(
    'g',
    { transform: `translate(${x}, ${y + bob})`, filter: 'url(#softShadow)' },
    h('ellipse', { cx: -18, cy: -15, rx: rotor, ry: 3.5, fill: '#BAE6FD', opacity: 0.75 }),
    h('ellipse', { cx: 18, cy: -15, rx: rotor, ry: 3.5, fill: '#BAE6FD', opacity: 0.75 }),
    h('ellipse', { cx: 0, cy: 0, rx: 25, ry: 15, fill: '#0EA5E9', stroke: INK, strokeWidth: 2.5 }),
    h('rect', { x: -15, y: -6, width: 30, height: 12, rx: 6, fill: '#0F172A' }),
    h('circle', { cx: -6, cy: 0, r: 3.5, fill: '#38BDF8', filter: 'url(#neonGlow)' }),
    h('circle', { cx: 6, cy: 0, r: 3.5, fill: '#38BDF8', filter: 'url(#neonGlow)' })
  );
}

// ============================================================================
// 15 BESPOKE SCENES WITH KURZGESAGT LIGHTING & 3D MOTION
// ============================================================================

function renderSceneVisuals(scene, localTime, globalTime) {
  const e = easeOutCubic(clamp(localTime / 1.3, 0, 1));
  const s = spring(localTime / 0.6);

  switch (scene.id) {
    case 1: {
      const zoomPush = localTime > 2.5 ? lerp(1, 2.35, easeInOutCubic((localTime - 2.5) / 1.5)) : 1;
      return h('g', { transform: `translate(270, 380) scale(${zoomPush}) translate(-270, -380)` },
        h('rect', { x: 0, y: 0, width: 540, height: 960, fill: 'url(#skyWarm)' }),
        h('polygon', { points: '90,190 155,190 360,660 20,660', fill: 'url(#sunBeam)' }),
        h('path', { d: 'M 65 640 L 65 230 Q 65 185, 115 185', fill: 'none', stroke: INK, strokeWidth: 7, strokeLinecap: 'round' }),
        h('polygon', { points: '85,180 160,180 140,210 105,210', fill: '#F97316', stroke: INK, strokeWidth: 2.5 }),
        h('polygon', { points: '0,640 540,640 540,960 0,960', fill: '#FDE68A', stroke: INK, strokeWidth: 3 }),
        h('rect', { x: 245, y: 540, width: 50, height: 105, fill: 'url(#metalGrad)', stroke: INK, strokeWidth: 2.5 }),
        h('rect', { x: 185, y: 635, width: 170, height: 18, rx: 6, fill: 'url(#metalGrad)', stroke: INK, strokeWidth: 2.5 }),
        h('rect', { x: 58, y: 208, width: 436, height: 342, rx: 22, fill: '#334155', stroke: INK, strokeWidth: 3 }),
        h('rect', { x: 50, y: 200, width: 440, height: 340, rx: 22, fill: '#0F172A', stroke: INK, strokeWidth: 3, filter: 'url(#softShadow)' }),
        h('rect', { x: 70, y: 220, width: 400, height: 300, rx: 12, fill: '#FFF7ED' }),
        h(ClaudeStarburst, { x: 270, y: 330, r: 50 * s, spin: globalTime * 45 }),
        h('text', { x: 270, y: 425, textAnchor: 'middle', fill: INK, fontSize: 34, fontWeight: 900, fontFamily: 'sans-serif' }, 'CLAUDE 5.2'),
        h('text', { x: 270, y: 460, textAnchor: 'middle', fill: '#EA580C', fontSize: 16, fontWeight: 800, fontFamily: 'sans-serif' }, 'NOV 9, 2026'),
        h('polygon', { points: '150,675 390,675 415,720 125,720', fill: '#F8FAFC', stroke: INK, strokeWidth: 2.5 }),
        h('rect', { x: 430, y: 600, width: 44, height: 48, rx: 8, fill: '#FFFFFF', stroke: INK, strokeWidth: 2.5 }),
        h(FourPointSparkles, { t: globalTime, color: '#F97316', count: 10 })
      );
    }

    case 2: {
      const gap = e * 128;
      return h('g', null,
        h('rect', { x: 0, y: 0, width: 540, height: 960, fill: 'url(#skyWarm)' }),
        h('g', { transform: `translate(270, 385) rotate(${globalTime * 35})` },
          h('ellipse', { cx: 0, cy: 0, rx: 205, ry: 80, fill: 'none', stroke: '#F97316', strokeWidth: 3, strokeDasharray: '14 10' })
        ),
        h(LitOrb, { cx: 270 - gap, cy: 385, r: 80, baseColor: '#10B981', bandColor: '#059669', label: 'FABLE', sub: 'FOR ALL', id: 'fable' }),
        h(LitOrb, { cx: 270 + gap, cy: 385, r: 80, baseColor: '#EF4444', bandColor: '#B91C1C', label: 'MYTHOS', sub: 'SECURITY', id: 'mythos' }),
        h(ClaudeBot, { x: 270, y: 635, scale: 1.15, t: globalTime, lArm: -95, rArm: 95, say: 'Same Brain!' }),
        h(FourPointSparkles, { t: globalTime, color: '#EA580C', count: 12 })
      );
    }

    case 3: {
      const devX = lerp(40, 200, e);
      return h('g', null,
        h('rect', { x: 0, y: 0, width: 540, height: 960, fill: 'url(#skyTeal)' }),
        h('rect', { x: 20, y: 170, width: 225, height: 510, fill: '#FFE4E6', stroke: '#FDA4AF', strokeWidth: 2.5 }),
        h('rect', { x: 55, y: 345, width: 155, height: 120, rx: 10, fill: '#E0F2FE', stroke: INK, strokeWidth: 2.5 }),
        h('line', { x1: 132, y1: 345, x2: 132, y2: 465, stroke: INK, strokeWidth: 2 }),
        [0, 1, 2, 3, 4, 5, 6].map((i) => h('rect', { key: i, x: 16 + i * 33, y: 255, width: 33, height: 52, rx: 7, fill: i % 2 === 0 ? '#EF4444' : '#FFF', stroke: INK, strokeWidth: 1.5 })),
        h('rect', { x: 430, y: 500, width: 22, height: 180, fill: '#92400E', stroke: INK, strokeWidth: 2.5 }),
        h('circle', { cx: 441, cy: 465, r: 58, fill: '#22C55E', stroke: INK, strokeWidth: 2.5 }),
        h('circle', { cx: 412, cy: 485, r: 36, fill: '#4ADE80' }),
        h('rect', { x: 0, y: 680, width: 540, height: 280, fill: '#E2E8F0' }),
        h('line', { x1: 0, y1: 680, x2: 540, y2: 680, stroke: INK, strokeWidth: 3 }),
        h(DevCharacter, { x: devX, y: 585, scale: 1.15, t: globalTime, facing: 1, pose: 'walk', say: 'Open to all!' }),
        h(ClaudeBot, { x: 390, y: 555, scale: 1.1, t: globalTime, facing: -1 }),
        h(FourPointSparkles, { t: globalTime, color: '#0D9488', count: 10 })
      );
    }

    case 4: {
      const wheelRot = lerp(0, 180, e);
      const agentX = lerp(520, 355, e);
      return h('g', null,
        h('rect', { x: 0, y: 0, width: 540, height: 960, fill: 'url(#skyVault)' }),
        h('rect', { x: 0, y: 680, width: 540, height: 280, fill: '#CBD5E1' }),
        h('line', { x1: 0, y1: 680, x2: 540, y2: 680, stroke: INK, strokeWidth: 3 }),
        h('g', { transform: 'translate(220, 390)', filter: 'url(#softShadow)' },
          h('circle', { cx: 0, cy: 0, r: 158, fill: 'url(#metalGrad)', stroke: INK, strokeWidth: 4 }),
          h('circle', { cx: 0, cy: 0, r: 126, fill: '#334155', stroke: '#94A3B8', strokeWidth: 3 }),
          h('g', { transform: `rotate(${wheelRot})` },
            [0, 60, 120].map((a) => h('rect', { key: a, x: -8, y: -72, width: 16, height: 144, rx: 6, fill: '#EF4444', stroke: INK, strokeWidth: 2, transform: `rotate(${a})` })),
            h('circle', { cx: 0, cy: 0, r: 24, fill: 'url(#metalGrad)', stroke: INK, strokeWidth: 3 })
          )
        ),
        h(CyberAgent, { x: agentX, y: 585, scale: 1.18, t: globalTime, facing: -1, say: 'Locked Tight!' }),
        h(FourPointSparkles, { t: globalTime, color: '#DC2626', count: 8 })
      );
    }

    case 5: {
      const sweep = (globalTime * 110) % 360;
      return h('g', null,
        h('rect', { x: 0, y: 0, width: 540, height: 960, fill: 'url(#skyVault)' }),
        h('rect', { x: 0, y: 680, width: 540, height: 280, fill: '#CBD5E1' }),
        h('g', { transform: 'translate(270, 380)', filter: 'url(#softShadow)' },
          h('circle', { cx: 0, cy: 0, r: 165, fill: '#0F172A', stroke: '#E11D48', strokeWidth: 4 }),
          h('circle', { cx: 0, cy: 0, r: 110, fill: 'none', stroke: '#334155', strokeWidth: 2 }),
          h('circle', { cx: 0, cy: 0, r: 55, fill: 'none', stroke: '#334155', strokeWidth: 2 }),
          h('g', { transform: `rotate(${sweep})` },
            h('path', { d: 'M 0 0 L 0 -160 A 160 160 0 0 1 95 -128 Z', fill: '#E11D48', opacity: 0.4 })
          ),
          h('circle', { cx: -65, cy: -50, r: 12, fill: '#10B981', filter: 'url(#neonGlow)' }),
          h('circle', { cx: 75, cy: 40, r: 12, fill: '#EF4444', filter: 'url(#neonGlow)' })
        ),
        h(CyberAgent, { x: 160, y: 585, scale: 1.15, t: globalTime, facing: 1, say: 'Flaw Fixed!' }),
        h(HaikuDrone, { x: 395, y: 510, t: globalTime, idx: 0 })
      );
    }

    case 6: {
      const g6 = easeOutCubic(clamp(localTime / 1.2, 0, 1));
      return h('g', null,
        h('rect', { x: 0, y: 0, width: 540, height: 960, fill: 'url(#skyCity)' }),
        h('rect', { x: 0, y: 680, width: 540, height: 280, fill: '#E2E8F0' }),
        h('line', { x1: 0, y1: 680, x2: 540, y2: 680, stroke: INK, strokeWidth: 3 }),
        h('rect', { x: 115, y: 680 - g6 * 270, width: 110, height: g6 * 270, fill: '#94A3B8', stroke: INK, strokeWidth: 3 }),
        h('polygon', { points: `225,${680 - g6 * 270} 255,${660 - g6 * 270} 255,660 225,680`, fill: '#64748B', stroke: INK, strokeWidth: 2 }),
        h('text', { x: 170, y: 660 - g6 * 270, textAnchor: 'middle', fill: INK, fontSize: 28, fontWeight: 900, fontFamily: 'sans-serif' }, `${(62.3 * g6).toFixed(1)}%`),
        h('rect', { x: 300, y: 680 - g6 * 365, width: 120, height: g6 * 365, fill: '#4F46E5', stroke: INK, strokeWidth: 3 }),
        h('polygon', { points: `420,${680 - g6 * 365} 452,${660 - g6 * 365} 452,660 420,680`, fill: '#3730A3', stroke: INK, strokeWidth: 2 }),
        h('text', { x: 360, y: 655 - g6 * 365, textAnchor: 'middle', fill: '#4F46E5', fontSize: 34, fontWeight: 900, fontFamily: 'sans-serif' }, `${(69.9 * g6).toFixed(1)}%`),
        h(ClaudeBot, { x: 360, y: 625 - g6 * 365 - 75, scale: 0.9, t: globalTime, lArm: -130, rArm: 130, say: 'New Record!' }),
        h(FourPointSparkles, { t: globalTime, color: '#4F46E5', count: 12 })
      );
    }

    case 7: {
      const snap = easeOutCubic(clamp(localTime / 1.5, 0, 1));
      return h('g', null,
        h('rect', { x: 0, y: 0, width: 540, height: 960, fill: 'url(#skyCity)' }),
        h('rect', { x: 0, y: 680, width: 540, height: 280, fill: '#E2E8F0' }),
        [
          { dx: lerp(-120, -52, snap), dy: lerp(-110, -52, snap), c: '#7C3AED', label: 'UI' },
          { dx: lerp(120, 52, snap), dy: lerp(-110, -52, snap), c: '#4F46E5', label: 'API' },
          { dx: lerp(-120, -52, snap), dy: lerp(110, 52, snap), c: '#0EA5E9', label: 'DB' },
          { dx: lerp(120, 52, snap), dy: lerp(110, 52, snap), c: '#10B981', label: 'TESTS' },
        ].map((b, i) =>
          h('g', { key: i, transform: `translate(${270 + b.dx}, ${380 + b.dy})`, filter: 'url(#softShadow)' },
            h('rect', { x: -46, y: -46, width: 92, height: 92, rx: 16, fill: b.c, stroke: INK, strokeWidth: 3 }),
            h('text', { x: 0, y: 8, textAnchor: 'middle', fill: '#FFF', fontSize: 20, fontWeight: 900, fontFamily: 'sans-serif' }, b.label)
          )
        ),
        h(HaikuDrone, { x: 110, y: 240, t: globalTime, idx: 0 }),
        h(HaikuDrone, { x: 430, y: 240, t: globalTime, idx: 1 }),
        h(FourPointSparkles, { t: globalTime, color: '#7C3AED', count: 10 })
      );
    }

    case 8: {
      const coinY = lerp(-80, 560, easeOutCubic(clamp(localTime / 1.4, 0, 1)));
      return h('g', null,
        h('rect', { x: 0, y: 0, width: 540, height: 960, fill: 'url(#skyTeal)' }),
        h('rect', { x: 0, y: 680, width: 540, height: 280, fill: '#E2E8F0' }),
        [140, 270, 400].map((cx, i) =>
          h('g', { key: cx, transform: `translate(${cx}, ${coinY - i * 45})`, filter: 'url(#softShadow)' },
            h('circle', { cx: 0, cy: 0, r: 36, fill: 'url(#goldGrad)', stroke: INK, strokeWidth: 3 }),
            h('text', { x: 0, y: 12, textAnchor: 'middle', fill: INK, fontSize: 32, fontWeight: 900, fontFamily: 'sans-serif' }, '$')
          )
        ),
        h('g', { transform: `translate(270, 290) scale(${s})`, filter: 'url(#softShadow)' },
          h('rect', { x: -145, y: -55, width: 290, height: 110, rx: 24, fill: '#059669', stroke: INK, strokeWidth: 3 }),
          h('text', { x: 0, y: -8, textAnchor: 'middle', fill: '#D1FAE5', fontSize: 20, fontWeight: 800, fontFamily: 'sans-serif' }, '20% CHEAPER'),
          h('text', { x: 0, y: 34, textAnchor: 'middle', fill: '#FFF', fontSize: 36, fontWeight: 900, fontFamily: 'sans-serif' }, '$8 / MTok')
        ),
        h(DevCharacter, { x: 185, y: 585, scale: 1.15, t: globalTime, facing: 1, pose: 'cheer', say: '20% Off!' })
      );
    }

    case 9: {
      return h('g', null,
        h('rect', { x: 0, y: 0, width: 540, height: 960, fill: 'url(#skyTeal)' }),
        h('rect', { x: 0, y: 680, width: 540, height: 280, fill: '#FDE68A' }),
        [0, 1, 2, 3, 4].map((b) =>
          h('rect', { key: b, x: 90 + (b % 2) * 12, y: 625 - b * 44, width: 170, height: 40, rx: 8, fill: b % 2 === 0 ? '#0284C7' : '#38BDF8', stroke: INK, strokeWidth: 2.5 })
        ),
        h('text', { x: 375, y: 360, textAnchor: 'middle', fill: INK, fontSize: 64, fontWeight: 900, fontFamily: 'sans-serif' }, '1M'),
        h('text', { x: 375, y: 400, textAnchor: 'middle', fill: '#0284C7', fontSize: 20, fontWeight: 800, fontFamily: 'sans-serif' }, 'TOKENS'),
        h(ClaudeBot, { x: 375, y: 560, scale: 1.15, t: globalTime, say: 'Whole Books!' })
      );
    }

    case 10: {
      const rocketX = lerp(-120, 420, easeOutCubic(clamp(localTime / 2.2, 0, 1)));
      return h('g', null,
        h('rect', { x: 0, y: 0, width: 540, height: 960, fill: 'url(#skyTeal)' }),
        [0, 1, 2, 3, 4, 5].map((i) =>
          h('rect', { key: i, x: 540 - ((globalTime * 600 + i * 110) % 660), y: 200 + i * 75, width: 110, height: 6, rx: 3, fill: '#0EA5E9', opacity: 0.5 })
        ),
        h('g', { transform: `translate(${rocketX}, 440)`, filter: 'url(#softShadow)' },
          h('path', { d: 'M -110 0 L -60 -28 L 70 -28 L 120 0 L 70 28 L -60 28 Z', fill: 'url(#claudeGrad)', stroke: INK, strokeWidth: 3 }),
          h('polygon', { points: '-110,-15 -165,0 -110,15', fill: '#FDE047', filter: 'url(#neonGlow)' }),
          h(ClaudeBot, { x: -10, y: -55, scale: 0.85, t: globalTime, facing: 1, say: '2.5× Fast!' })
        )
      );
    }

    case 11: {
      const rot = globalTime * 65;
      return h('g', null,
        h('rect', { x: 0, y: 0, width: 540, height: 960, fill: 'url(#skyWarm)' }),
        h('rect', { x: 0, y: 680, width: 540, height: 280, fill: '#E2E8F0' }),
        h('g', { transform: `translate(200, 340) rotate(${rot})`, filter: 'url(#softShadow)' },
          h('circle', { cx: 0, cy: 0, r: 85, fill: '#16A34A', stroke: INK, strokeWidth: 3 }),
          [0, 45, 90, 135].map((a) => h('rect', { key: a, x: -14, y: -105, width: 28, height: 210, rx: 6, fill: '#16A34A', stroke: INK, strokeWidth: 2, transform: `rotate(${a})` })),
          h('circle', { cx: 0, cy: 0, r: 34, fill: '#FFF', stroke: INK, strokeWidth: 3 })
        ),
        h('g', { transform: `translate(365, 445) rotate(${-rot})`, filter: 'url(#softShadow)' },
          h('circle', { cx: 0, cy: 0, r: 60, fill: '#22C55E', stroke: INK, strokeWidth: 3 }),
          [0, 60, 120].map((a) => h('rect', { key: a, x: -12, y: -76, width: 24, height: 152, rx: 5, fill: '#22C55E', stroke: INK, strokeWidth: 2, transform: `rotate(${a})` })),
          h('circle', { cx: 0, cy: 0, r: 22, fill: '#FFF', stroke: INK, strokeWidth: 3 })
        ),
        h(ClaudeBot, { x: 165, y: 575, scale: 1.1, t: globalTime, say: 'Auto-Fixed!' })
      );
    }

    case 12: {
      const plugDist = lerp(120, 0, e);
      return h('g', null,
        h('rect', { x: 0, y: 0, width: 540, height: 960, fill: 'url(#skyTeal)' }),
        h('rect', { x: 0, y: 680, width: 540, height: 280, fill: '#E2E8F0' }),
        h('polygon', { points: '270,220 350,350 270,480 190,350', fill: '#0D9488', stroke: INK, strokeWidth: 3, filter: 'url(#softShadow)' }),
        h('polygon', { points: '270,220 350,350 270,350', fill: '#2DD4BF', opacity: 0.7 }),
        h('rect', { x: 40 - plugDist, y: 338, width: 150, height: 24, rx: 8, fill: '#F97316', stroke: INK, strokeWidth: 2.5 }),
        h('rect', { x: 350 + plugDist, y: 338, width: 150, height: 24, rx: 8, fill: '#3B82F6', stroke: INK, strokeWidth: 2.5 }),
        h(ClaudeBot, { x: 270, y: 585, scale: 1.1, t: globalTime, say: 'Connected!' })
      );
    }

    case 13: {
      const shift = lerp(-90, 120, e);
      return h('g', null,
        h('rect', { x: 0, y: 0, width: 540, height: 960, fill: 'url(#skyWarm)' }),
        h('path', { d: 'M 0 680 Q 180 560, 360 660 T 540 640 L 540 960 L 0 960 Z', fill: '#86EFAC', stroke: INK, strokeWidth: 3 }),
        h(HaikuDrone, { x: 130 + shift, y: 270, t: globalTime, idx: 0 }),
        h(HaikuDrone, { x: 260 + shift, y: 230, t: globalTime, idx: 1 }),
        h(HaikuDrone, { x: 380 + shift, y: 285, t: globalTime, idx: 2 }),
        h(DevCharacter, { x: 270, y: 595, scale: 1.15, t: globalTime, facing: 1, pose: 'point', say: 'So quick!' }),
        h(FourPointSparkles, { t: globalTime, color: '#0284C7', count: 10 })
      );
    }

    case 14: {
      return h('g', null,
        h('rect', { x: 0, y: 0, width: 540, height: 960, fill: 'url(#skyCity)' }),
        h('rect', { x: 0, y: 680, width: 540, height: 280, fill: '#E2E8F0' }),
        h('rect', { x: 95, y: 470, width: 160, height: 210, fill: '#9333EA', stroke: INK, strokeWidth: 3 }),
        h('text', { x: 175, y: 445, textAnchor: 'middle', fill: INK, fontSize: 24, fontWeight: 900, fontFamily: 'sans-serif' }, 'OPUS 5.5'),
        h('text', { x: 175, y: 545, textAnchor: 'middle', fill: '#FFF', fontSize: 34, fontWeight: 900, fontFamily: 'sans-serif' }, '66.4%'),
        h('rect', { x: 285, y: 515, width: 160, height: 165, fill: '#4F46E5', stroke: INK, strokeWidth: 3 }),
        h('text', { x: 365, y: 490, textAnchor: 'middle', fill: INK, fontSize: 22, fontWeight: 900, fontFamily: 'sans-serif' }, 'SONNET 5.5'),
        h('text', { x: 365, y: 585, textAnchor: 'middle', fill: '#FFF', fontSize: 34, fontWeight: 900, fontFamily: 'sans-serif' }, '+30%'),
        h(ClaudeBot, { x: 175, y: 355, scale: 0.95, t: globalTime, lArm: -120, rArm: 120 })
      );
    }

    default: {
      const devX = lerp(40, 125, e);
      const agentX = lerp(500, 415, e);
      return h('g', null,
        h('rect', { x: 0, y: 0, width: 540, height: 960, fill: 'url(#skyWarm)' }),
        h('path', { d: 'M 0 680 Q 180 570, 360 660 T 540 640 L 540 960 L 0 960 Z', fill: '#BBF7D0', stroke: INK, strokeWidth: 3 }),
        h(ClaudeStarburst, { x: 270, y: 265, r: 72 * s, spin: globalTime * 35 }),
        h(HaikuDrone, { x: 110, y: 340, t: globalTime, idx: 0 }),
        h(HaikuDrone, { x: 430, y: 340, t: globalTime, idx: 1 }),
        h(DevCharacter, { x: devX, y: 590, scale: 1.08, t: globalTime, facing: 1, pose: 'cheer' }),
        h(ClaudeBot, { x: 270, y: 560, scale: 1.22, t: globalTime, lArm: -120, rArm: 120, say: 'Let’s build!' }),
        h(CyberAgent, { x: agentX, y: 590, scale: 1.08, t: globalTime, facing: -1 }),
        h(FourPointSparkles, { t: globalTime, color: '#EA580C', count: 14 })
      );
    }
  }
}

export function ClaudeMotionStage({ sec }) {
  const { scene, index, localTime, globalTime } = getSceneAtTime(sec);
  const prevScene = SCENES[(index - 1 + SCENES.length) % SCENES.length];
  const isTrans = index > 0 && localTime < TRANSITION_DURATION;
  const p = isTrans ? easeInOutCubic(localTime / TRANSITION_DURATION) : 1;

  let curTransform = '';
  let prevTransform = '';
  let clipId = null;

  if (isTrans) {
    if (scene.trans === 'whipLeft') {
      curTransform = `translate(${(1 - p) * 540}, 0)`;
      prevTransform = `translate(${-p * 540}, 0)`;
    } else if (scene.trans === 'whipRight') {
      curTransform = `translate(${-(1 - p) * 540}, 0)`;
      prevTransform = `translate(${p * 540}, 0)`;
    } else if (scene.trans === 'tiltUp') {
      curTransform = `translate(0, ${(1 - p) * 960})`;
      prevTransform = `translate(0, ${-p * 960})`;
    } else if (scene.trans === 'iris') {
      clipId = 'iris-clip';
    } else if (scene.trans === 'curtain') {
      clipId = 'curtain-clip';
    } else if (scene.trans === 'zoomScreen') {
      curTransform = `translate(270, 480) scale(${lerp(0.65, 1, p)}) translate(-270, -480)`;
    }
  }

  return h(
    'div',
    { style: { width: '100%', height: '100%', overflow: 'hidden', background: '#FEF3C7' } },
    h(
      'div',
      { style: get3DCameraStyle(scene, localTime) },
      h(
        'svg',
        { viewBox: '0 0 540 960', preserveAspectRatio: 'xMidYMid slice', style: { width: '100%', height: '100%', display: 'block' } },
        h(SharedDefs, null),
        h('defs', null,
          h('clipPath', { id: 'iris-clip' }, h('circle', { cx: 270, cy: 480, r: p * 650 })),
          h('clipPath', { id: 'curtain-clip' }, h('rect', { x: 270 - p * 270, y: 0, width: p * 540, height: 960 }))
        ),
        isTrans &&
          h('g', { transform: prevTransform, opacity: scene.trans === 'zoomScreen' ? 1 - p : 1 },
            renderSceneVisuals(prevScene, SCENE_DURATION - 0.02, globalTime)
          ),
        h('g', { transform: curTransform, clipPath: clipId ? `url(#${clipId})` : undefined },
          renderSceneVisuals(scene, localTime, globalTime)
        )
      )
    )
  );
}
