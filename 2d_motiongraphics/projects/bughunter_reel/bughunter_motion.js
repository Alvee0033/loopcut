/**
 * =============================================================================
 * CLAUDE-BUGHUNTER — Warm Light-Editorial 2.5D Continuous-Camera Reels Engine
 * =============================================================================
 * 60.0s | 8 Connected Spatial Stations | 1080x1920 Portrait | React + CSS 3D + SVG
 * Repo: elementalsouls/Claude-BugHunter
 * Zero Emojis — 100% Custom 2.5D Vector Geometry & Editorial Typography
 * =============================================================================
 */

'use strict';

(function () {
  const e = React.createElement;
  const { useState, useEffect, useMemo, useRef } = React;

  // ---------------------------------------------------------------------------
  // 1. DESIGN TOKENS & CONSTANTS
  // ---------------------------------------------------------------------------
  const W = 1080;
  const H = 1920;
  const TOTAL_DUR = 60.0;

  const PAL = {
    CREAM_TOP:  '#F7F4EE',
    CREAM_MID:  '#EFEAE0',
    CREAM_BOT:  '#E8E0D1',
    CARD_BG:    '#FFFFFF',
    CARD_SOFT:  '#FAF8F4',
    INK:        '#12151E',
    INK_SEC:    '#4E5668',
    INK_MUTED:  '#7D8699',
    BORDER:     'rgba(18, 21, 30, 0.09)',
    SHADOW:     'rgba(18, 22, 34, 0.14)',
    ORANGE:     '#F97316',
    CRIMSON:    '#EF4444',
    EMERALD:    '#10B981',
    VIOLET:     '#7C3AED',
    CYAN:       '#0EA5E9',
    SCREEN_BG:  '#0F1420',
    SCREEN_DIM: '#94A3B8',
  };

  const FONT_DISPLAY = '"Inter Display", "Inter", -apple-system, BlinkMacSystemFont, sans-serif';
  const FONT_MONO    = '"JetBrains Mono", "Fira Code", "SF Mono", Menlo, Consolas, monospace';

  const VO_LINES = [
    'You vibe-coded an app in 10 minutes. It works — until someone hacks it.',
    'AI ships fast, but IDOR, exposed API keys, broken auth, and SQLi slip into production.',
    'Meet Claude-BugHunter: it turns Claude Code into an autonomous security hunter.',
    'Nearly 30,000 GitHub stars — trusted by developers and security engineers worldwide.',
    '85+ specialized skills, 15+ slash commands, and 681 real HackerOne report patterns.',
    'Phase 1: Recon. Automated OSINT, subdomain mapping, and stack fingerprinting.',
    'Phase 2: Hunt. Autonomous probes test IDOR, SSRF, XSS, SQLi, and OAuth flows.',
    'Phase 3: Validate & Ship. A 7-question gate, CVSS scoring, and clean reports.',
    'Built-in scope.py guardrails block out-of-scope targets deterministically.',
    'Install directly inside Claude Code with a single plugin command.',
    'Stop shipping blind. Catch critical flaws before your code ever hits production.',
    'Hunt before they do. Star elementalsouls/Claude-BugHunter on GitHub today.',
  ];

  const HUD_TAGS = [
    '01 // THE VIBE CODING TRAP',
    '02 // SILENT PRODUCTION FLAWS',
    '03 // CLAUDE-BUGHUNTER',
    '04 // GITHUB MOMENTUM',
    '05 // SECURITY ARSENAL',
    '06 // PHASE 01: RECON',
    '07 // PHASE 02: HUNT',
    '08 // PHASE 03: VALIDATE & SHIP',
    '09 // SCOPE.PY GUARDRAILS',
    '10 // ONE-COMMAND INSTALL',
    '11 // BEFORE VS AFTER',
    '12 // HUNT BEFORE THEY DO',
  ];

  // Station coordinates in continuous 3D world space
  const STATIONS = [
    { id: 1, x: 0,    y: 0,    z: 0   }, // 0-5s:   Vibe Coding Trap
    { id: 2, x: 1250, y: -80,  z: 10  }, // 5-10s:  Silent Flaws
    { id: 3, x: 2500, y: 55,   z: -10 }, // 10-20s: Claude-BugHunter + 30K Stars
    { id: 4, x: 3750, y: -65,  z: 15  }, // 20-25s: 4 Bento Cards
    { id: 5, x: 5000, y: 70,   z: 0   }, // 25-35s: Phase 1 Recon -> Phase 2 Hunt
    { id: 6, x: 6250, y: -55,  z: 10  }, // 35-45s: Phase 3 Validate & Ship + scope.py
    { id: 7, x: 7500, y: 45,   z: -10 }, // 45-53s: Terminal Install + Before/After
    { id: 8, x: 8750, y: 0,    z: 0   }, // 53-60s: Hunt Before They Do CTA
  ];

  // ---------------------------------------------------------------------------
  // 2. MATH, EASING & CAMERA RIG INTERPOLATION
  // ---------------------------------------------------------------------------
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const lerp  = (a, b, t) => a + (b - a) * t;
  const iLerp = (a, b, v) => clamp((v - a) / (b - a));
  const range = (v, a, b, c, d) => lerp(c, d, iLerp(a, b, v));

  const easeOutCubic   = t => 1 - Math.pow(1 - clamp(t), 3);
  const easeInOutCubic = t => {
    const x = clamp(t);
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
  };
  const easeInOutQuint = t => {
    const x = clamp(t);
    return x < 0.5 ? 16 * x * x * x * x * x : 1 - Math.pow(-2 * x + 2, 5) / 2;
  };
  const easeOutBack = t => {
    const x = clamp(t);
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
  };

  // Camera keyframes across the 60s continuous timeline
  // Keeps camZ conservative (-45..+30) so nothing ever over-zooms or clips.
  const CAM_KEYS = [
    { t: 0.0,  x: 0,    y: 0,   z: -25, rx: 1.5,  ry: -4.0, rz: -0.6 },
    { t: 4.3,  x: 0,    y: -10, z: 12,  rx: -1.0, ry: 3.5,  rz: 0.5  },
    { t: 5.5,  x: 1250, y: -80, z: 8,   rx: 2.2,  ry: -6.5, rz: -0.8 },
    { t: 9.2,  x: 1250, y: -80, z: 22,  rx: -1.2, ry: 5.0,  rz: 0.6  },
    { t: 10.6, x: 2500, y: 55,  z: -15, rx: 2.0,  ry: -7.5, rz: -0.9 },
    { t: 15.0, x: 2500, y: 55,  z: 18,  rx: -1.5, ry: 4.5,  rz: 0.4  },
    { t: 19.2, x: 2500, y: 55,  z: 6,   rx: 1.0,  ry: 7.0,  rz: 0.7  },
    { t: 20.5, x: 3750, y: -65, z: -10, rx: -2.0, ry: -6.0, rz: -0.7 },
    { t: 24.3, x: 3750, y: -65, z: 16,  rx: 1.5,  ry: 5.5,  rz: 0.6  },
    { t: 25.6, x: 5000, y: 70,  z: -12, rx: 2.5,  ry: -7.0, rz: -0.8 },
    { t: 30.0, x: 5000, y: 70,  z: 14,  rx: -1.5, ry: 2.5,  rz: 0.4  },
    { t: 34.3, x: 5000, y: 70,  z: 4,   rx: 1.2,  ry: 6.5,  rz: 0.7  },
    { t: 35.6, x: 6250, y: -55, z: -14, rx: -2.2, ry: -6.5, rz: -0.7 },
    { t: 40.2, x: 6250, y: -55, z: 16,  rx: 1.6,  ry: 3.0,  rz: 0.5  },
    { t: 44.3, x: 6250, y: -55, z: 6,   rx: -1.0, ry: 6.0,  rz: 0.6  },
    { t: 45.6, x: 7500, y: 45,  z: -12, rx: 2.0,  ry: -6.0, rz: -0.7 },
    { t: 49.5, x: 7500, y: 45,  z: 15,  rx: -1.2, ry: 4.0,  rz: 0.5  },
    { t: 52.3, x: 7500, y: 45,  z: 4,   rx: 1.0,  ry: 6.5,  rz: 0.6  },
    { t: 53.6, x: 8750, y: 0,   z: -24, rx: 1.5,  ry: -4.5, rz: -0.5 },
    { t: 60.0, x: 8750, y: 0,   z: 10,  rx: 0.0,  ry: 0.0,  rz: 0.0  },
  ];

  function sampleCamera(t) {
    if (t <= CAM_KEYS[0].t) return { ...CAM_KEYS[0] };
    const last = CAM_KEYS[CAM_KEYS.length - 1];
    if (t >= last.t) return { ...last };
    for (let i = 0; i < CAM_KEYS.length - 1; i++) {
      const a = CAM_KEYS[i];
      const b = CAM_KEYS[i + 1];
      if (t >= a.t && t <= b.t) {
        const u = easeInOutQuint(iLerp(a.t, b.t, t));
        // Subtle organic handheld micro-float
        const floatX = Math.sin(t * 0.9) * 5;
        const floatY = Math.cos(t * 0.75) * 6;
        return {
          x:  lerp(a.x,  b.x,  u) + floatX,
          y:  lerp(a.y,  b.y,  u) + floatY,
          z:  lerp(a.z,  b.z,  u),
          rx: lerp(a.rx, b.rx, u) + Math.sin(t * 0.8) * 0.35,
          ry: lerp(a.ry, b.ry, u) + Math.cos(t * 0.7) * 0.45,
          rz: lerp(a.rz, b.rz, u),
        };
      }
    }
    return { ...last };
  }

  // ---------------------------------------------------------------------------
  // 3. CUSTOM 2.5D VECTOR ICONS & INLINE 3D OBJECTS (ZERO EMOJIS!)
  // ---------------------------------------------------------------------------

  // Inline 3D-Shaded Padlock SVG (Reference Image 1 @frameco style)
  function InlinePadlock3D({ size = 86, locked = false, pulse = 0 }) {
    const shackleOffset = locked ? 0 : -11;
    const lockTop   = locked ? '#34D399' : '#FF9A44';
    const lockColor = locked ? PAL.EMERALD : PAL.CRIMSON;
    const lockDark  = locked ? '#059669' : '#B91C1C';
    const gradId    = locked ? 'padBodyLocked' : 'padBodyOpen';
    return e('svg', {
      width: size, height: size, viewBox: '0 0 100 100',
      style: {
        display: 'inline-block', verticalAlign: 'middle', margin: '0 10px',
        filter: 'drop-shadow(0 12px 18px rgba(18,22,34,0.22))',
        transform: `translateY(${Math.sin(pulse) * 2}px) rotate(-4deg)`,
      },
    },
      e('defs', null,
        e('linearGradient', { id: gradId, x1: '0', y1: '0', x2: '1', y2: '1' },
          e('stop', { offset: '0%', stopColor: lockTop }),
          e('stop', { offset: '55%', stopColor: lockColor }),
          e('stop', { offset: '100%', stopColor: lockDark })
        ),
        e('linearGradient', { id: 'padSteel', x1: '0', y1: '0', x2: '1', y2: '0' },
          e('stop', { offset: '0%', stopColor: '#E2E8F0' }),
          e('stop', { offset: '50%', stopColor: '#94A3B8' }),
          e('stop', { offset: '100%', stopColor: '#475569' })
        )
      ),
      // Shackle
      e('path', {
        d: `M 32 ${46 + shackleOffset} L 32 ${29 + shackleOffset} C 32 16, 68 16, 68 ${29 + shackleOffset} L 68 ${locked ? 46 : 36}`,
        fill: 'none', stroke: 'url(#padSteel)', strokeWidth: 10, strokeLinecap: 'round',
      }),
      // 3D Extruded Side
      e('rect', { x: 24, y: 44, width: 56, height: 44, rx: 12, fill: lockDark }),
      // Front Face
      e('rect', { x: 20, y: 40, width: 56, height: 44, rx: 12, fill: `url(#${gradId})` }),
      // Specular rim
      e('rect', { x: 22, y: 42, width: 52, height: 14, rx: 8, fill: 'rgba(255,255,255,0.24)' }),
      // Keyhole
      e('circle', { cx: 48, cy: 59, r: 5.5, fill: '#12151E' }),
      e('path', { d: 'M 45.5 62 L 50.5 62 L 52 73 L 44 73 Z', fill: '#12151E' })
    );
  }

  // Inline 3D Faceted Star SVG (for 29,840+ GitHub Stars)
  function InlineFacetedStar3D({ size = 56, t = 0 }) {
    const rot = Math.sin(t * 1.4) * 6;
    return e('svg', {
      width: size, height: size, viewBox: '0 0 100 100',
      style: {
        display: 'inline-block', verticalAlign: 'middle',
        filter: 'drop-shadow(0 8px 14px rgba(249,115,22,0.34))',
        transform: `rotate(${rot}deg)`,
      },
    },
      e('polygon', { points: '50,8 62,36 92,38 69,58 76,88 50,72 24,88 31,58 8,38 38,36', fill: '#EA580C' }),
      e('polygon', { points: '50,8 62,36 50,52', fill: '#FDE047' }),
      e('polygon', { points: '50,8 38,36 50,52', fill: '#FBBF24' }),
      e('polygon', { points: '62,36 92,38 50,52', fill: '#F59E0B' }),
      e('polygon', { points: '38,36 8,38 50,52', fill: '#FCD34D' }),
      e('polygon', { points: '92,38 69,58 50,52', fill: '#D97706' }),
      e('polygon', { points: '8,38 31,58 50,52', fill: '#F59E0B' }),
      e('polygon', { points: '69,58 76,88 50,52', fill: '#B45309' }),
      e('polygon', { points: '31,58 24,88 50,52', fill: '#D97706' }),
      e('polygon', { points: '76,88 50,72 50,52', fill: '#92400E' }),
      e('polygon', { points: '24,88 50,72 50,52', fill: '#B45309' })
    );
  }

  // Custom 2D Vector Icons for Bento Cards & Badges
  function VectorIcon({ name, color = PAL.INK, size = 34 }) {
    const common = { width: size, height: size, viewBox: '0 0 36 36', fill: 'none', style: { display: 'block' } };
    if (name === 'skills') {
      return e('svg', common,
        e('rect', { x: 4, y: 4, width: 12, height: 12, rx: 3, stroke: color, strokeWidth: 2.6 }),
        e('rect', { x: 20, y: 4, width: 12, height: 12, rx: 3, fill: color, opacity: 0.2, stroke: color, strokeWidth: 2.6 }),
        e('rect', { x: 4, y: 20, width: 12, height: 12, rx: 3, fill: color, opacity: 0.2, stroke: color, strokeWidth: 2.6 }),
        e('path', { d: 'M20 26H32M26 20V32', stroke: color, strokeWidth: 2.8, strokeLinecap: 'round' })
      );
    }
    if (name === 'terminal') {
      return e('svg', common,
        e('rect', { x: 3, y: 5, width: 30, height: 26, rx: 5, stroke: color, strokeWidth: 2.6 }),
        e('path', { d: 'M10 14L15 18L10 22M18 22H26', stroke: color, strokeWidth: 2.6, strokeLinecap: 'round', strokeLinejoin: 'round' })
      );
    }
    if (name === 'patterns') {
      return e('svg', common,
        e('circle', { cx: 18, cy: 18, r: 13, stroke: color, strokeWidth: 2.4, strokeDasharray: '4 3' }),
        e('circle', { cx: 18, cy: 18, r: 6, fill: color, opacity: 0.22, stroke: color, strokeWidth: 2.4 }),
        e('circle', { cx: 18, cy: 18, r: 2.2, fill: color })
      );
    }
    if (name === 'shield') {
      return e('svg', common,
        e('path', { d: 'M18 3L30 8V17C30 24.5 24.5 30.5 18 33C11.5 30.5 6 24.5 6 17V8L18 3Z', fill: color, opacity: 0.16, stroke: color, strokeWidth: 2.6, strokeLinejoin: 'round' }),
        e('path', { d: 'M13 18L16.5 21.5L23.5 14.5', stroke: color, strokeWidth: 2.8, strokeLinecap: 'round', strokeLinejoin: 'round' })
      );
    }
    // default bug/alert icon
    return e('svg', common,
      e('path', { d: 'M18 5L32 29H4L18 5Z', fill: color, opacity: 0.15, stroke: color, strokeWidth: 2.6, strokeLinejoin: 'round' }),
      e('path', { d: 'M18 14V21', stroke: color, strokeWidth: 2.8, strokeLinecap: 'round' }),
      e('circle', { cx: 18, cy: 25, r: 1.6, fill: color })
    );
  }

  // ---------------------------------------------------------------------------
  // 4. EXPRESSIVE ARTICULATED CHARACTER RIGS (chobi_dao DNA)
  // ---------------------------------------------------------------------------
  function ExpressiveDeveloperSVG({
    t = 0,
    pose = 'typing',       // 'typing' | 'panic' | 'celebrate'
    mood = 'focused',      // 'focused' | 'shocked' | 'happy'
    scale = 1,
  }) {
    // Deterministic blink every 3.2s
    const blinkCycle = t % 3.2;
    const isBlinking = blinkCycle > 3.04;
    const eyeScaleY = isBlinking ? 0.1 : 1;

    // Breathing & bounce
    const breathY = Math.sin(t * 2.8) * 3.5;
    const bounceY = pose === 'celebrate' ? Math.abs(Math.sin(t * 5.2)) * -14 : breathY;
    const shadowScale = 1 - Math.abs(bounceY) * 0.012;

    // Articulated arm kinematics
    const typeL = Math.sin(t * 14) * 5;
    const typeR = Math.cos(t * 14) * 5;

    let leftArmD = `M 82 146 Q 58 175 ${76} ${194 + typeL}`;
    let rightArmD = `M 158 146 Q 182 175 ${164} ${194 + typeR}`;
    let leftHand = { x: 76, y: 194 + typeL };
    let rightHand = { x: 164, y: 194 + typeR };

    if (pose === 'panic') {
      const shake = Math.sin(t * 18) * 5;
      leftArmD = `M 82 146 Q 46 118 ${44 + shake} ${82}`;
      rightArmD = `M 158 146 Q 194 118 ${196 - shake} ${82}`;
      leftHand = { x: 44 + shake, y: 82 };
      rightHand = { x: 196 - shake, y: 82 };
    } else if (pose === 'celebrate') {
      const wave = Math.sin(t * 6) * 8;
      leftArmD = `M 82 146 Q 50 116 ${48} ${76 + wave}`;
      rightArmD = `M 158 146 Q 190 116 ${192} ${76 - wave}`;
      leftHand = { x: 48, y: 76 + wave };
      rightHand = { x: 192, y: 76 - wave };
    }

    const pupilX = mood === 'shocked' ? 0 : 2.5;
    const pupilY = mood === 'focused' ? 2 : 0;

    return e('svg', {
      width: 240 * scale, height: 320 * scale, viewBox: '0 0 240 320',
      style: { overflow: 'visible', display: 'block' },
    },
      // Soft ground shadow
      e('ellipse', {
        cx: 120, cy: 304, rx: 68 * shadowScale, ry: 13 * shadowScale,
        fill: 'rgba(18, 22, 34, 0.16)',
      }),
      e('g', { transform: `translate(0, ${bounceY})` },
        // Legs (two-segment pants + sneakers)
        e('path', { d: 'M 98 228 L 92 288', stroke: '#1E293B', strokeWidth: 20, strokeLinecap: 'round' }),
        e('path', { d: 'M 142 228 L 148 288', stroke: '#1E293B', strokeWidth: 20, strokeLinecap: 'round' }),
        // Sneakers
        e('rect', { x: 74, y: 282, width: 32, height: 15, rx: 7, fill: '#FFFFFF', stroke: '#12151E', strokeWidth: 2.5 }),
        e('rect', { x: 74, y: 291, width: 32, height: 6, rx: 3, fill: PAL.ORANGE }),
        e('rect', { x: 134, y: 282, width: 32, height: 15, rx: 7, fill: '#FFFFFF', stroke: '#12151E', strokeWidth: 2.5 }),
        e('rect', { x: 134, y: 291, width: 32, height: 6, rx: 3, fill: PAL.ORANGE }),

        // Hoodie Torso
        e('path', {
          d: 'M 76 144 C 76 130, 164 130, 164 144 L 160 232 C 160 238, 80 238, 80 232 Z',
          fill: '#232B3D', stroke: '#12151E', strokeWidth: 3,
        }),
        // Hoodie Collar & Orange Drawstrings
        e('path', { d: 'M 96 136 Q 120 152 144 136', fill: 'none', stroke: PAL.ORANGE, strokeWidth: 5, strokeLinecap: 'round' }),
        e('line', { x1: 112, y1: 145, x2: 110, y2: 174, stroke: '#F8FAFC', strokeWidth: 3, strokeLinecap: 'round' }),
        e('line', { x1: 128, y1: 145, x2: 130, y2: 174, stroke: '#F8FAFC', strokeWidth: 3, strokeLinecap: 'round' }),

        // Neck
        e('rect', { x: 109, y: 112, width: 22, height: 24, rx: 8, fill: '#F7C9A9', stroke: '#12151E', strokeWidth: 2.5 }),

        // Ears
        e('circle', { cx: 74, cy: 82, r: 9, fill: '#F2BC97', stroke: '#12151E', strokeWidth: 2.5 }),
        e('circle', { cx: 166, cy: 82, r: 9, fill: '#F2BC97', stroke: '#12151E', strokeWidth: 2.5 }),

        // Head
        e('rect', { x: 76, y: 38, width: 88, height: 82, rx: 38, fill: '#F9D1B3', stroke: '#12151E', strokeWidth: 3 }),

        // Stylized Quiff Hair
        e('path', {
          d: 'M 73 66 C 72 30, 102 18, 134 22 C 158 25, 170 42, 166 66 C 155 48, 130 44, 102 48 C 86 50, 78 58, 73 66 Z',
          fill: '#181C26', stroke: '#12151E', strokeWidth: 2.5,
        }),

        // Expressive Eyes with blinking + catchlights
        e('g', { transform: `translate(102, 78) scale(1, ${eyeScaleY})` },
          e('ellipse', { cx: 0, cy: 0, rx: 7.5, ry: 9, fill: '#FFFFFF', stroke: '#12151E', strokeWidth: 2 }),
          e('circle', { cx: pupilX, cy: pupilY, r: 4.2, fill: '#12151E' }),
          e('circle', { cx: pupilX + 1.5, cy: pupilY - 1.8, r: 1.5, fill: '#FFFFFF' })
        ),
        e('g', { transform: `translate(138, 78) scale(1, ${eyeScaleY})` },
          e('ellipse', { cx: 0, cy: 0, rx: 7.5, ry: 9, fill: '#FFFFFF', stroke: '#12151E', strokeWidth: 2 }),
          e('circle', { cx: pupilX, cy: pupilY, r: 4.2, fill: '#12151E' }),
          e('circle', { cx: pupilX + 1.5, cy: pupilY - 1.8, r: 1.5, fill: '#FFFFFF' })
        ),

        // Animated Eyebrows
        mood === 'shocked'
          ? e('g', null,
              e('path', { d: 'M 92 61 Q 102 54 111 60', fill: 'none', stroke: '#12151E', strokeWidth: 3.2, strokeLinecap: 'round' }),
              e('path', { d: 'M 129 60 Q 138 54 148 61', fill: 'none', stroke: '#12151E', strokeWidth: 3.2, strokeLinecap: 'round' })
            )
          : mood === 'happy'
            ? e('g', null,
                e('path', { d: 'M 93 62 Q 102 57 110 62', fill: 'none', stroke: '#12151E', strokeWidth: 3, strokeLinecap: 'round' }),
                e('path', { d: 'M 130 62 Q 138 57 147 62', fill: 'none', stroke: '#12151E', strokeWidth: 3, strokeLinecap: 'round' })
              )
            : e('g', null,
                e('path', { d: 'M 93 64 L 111 66', fill: 'none', stroke: '#12151E', strokeWidth: 3, strokeLinecap: 'round' }),
                e('path', { d: 'M 129 66 L 147 64', fill: 'none', stroke: '#12151E', strokeWidth: 3, strokeLinecap: 'round' })
              ),

        // Expressive Mouth
        mood === 'shocked'
          ? e('ellipse', { cx: 120, cy: 102, rx: 8, ry: 10, fill: '#7F1D1D', stroke: '#12151E', strokeWidth: 2.5 })
          : mood === 'happy'
            ? e('path', { d: 'M 108 98 Q 120 111 132 98', fill: 'none', stroke: '#12151E', strokeWidth: 3.2, strokeLinecap: 'round' })
            : e('path', { d: 'M 111 101 Q 120 105 129 101', fill: 'none', stroke: '#12151E', strokeWidth: 2.8, strokeLinecap: 'round' }),

        // Articulated Arms + Hands
        e('path', { d: leftArmD, fill: 'none', stroke: '#2B354B', strokeWidth: 16, strokeLinecap: 'round' }),
        e('path', { d: rightArmD, fill: 'none', stroke: '#2B354B', strokeWidth: 16, strokeLinecap: 'round' }),
        e('circle', { cx: leftHand.x, cy: leftHand.y, r: 9, fill: '#F9D1B3', stroke: '#12151E', strokeWidth: 2.5 }),
        e('circle', { cx: rightHand.x, cy: rightHand.y, r: 9, fill: '#F9D1B3', stroke: '#12151E', strokeWidth: 2.5 })
      )
    );
  }

  // Articulated Floating BugHunterBotSVG
  function BugHunterBotSVG({ t = 0, scale = 1, firing = false }) {
    const hoverY = Math.sin(t * 3.1) * 9;
    const tilt = Math.sin(t * 1.8) * 3.5;
    const blink = (t % 2.9) > 2.78 ? 0.15 : 1;
    const armAngle = firing ? -18 + Math.sin(t * 10) * 6 : Math.sin(t * 2.5) * 6;

    return e('svg', {
      width: 170 * scale, height: 170 * scale, viewBox: '0 0 170 170',
      style: { overflow: 'visible', display: 'block' },
    },
      // Hover ground shadow
      e('ellipse', {
        cx: 85, cy: 156, rx: 38 - hoverY * 0.4, ry: 8,
        fill: 'rgba(124, 58, 237, 0.18)',
      }),
      e('g', { transform: `translate(0, ${hoverY}) rotate(${tilt}, 85, 85)` },
        // Thruster flame
        e('path', {
          d: `M 72 122 L 85 ${140 + Math.sin(t * 22) * 5} L 98 122 Z`,
          fill: PAL.EMERALD, opacity: 0.75,
        }),
        // Radar Antenna
        e('line', { x1: 85, y1: 34, x2: 85, y2: 14, stroke: '#4C1D95', strokeWidth: 4, strokeLinecap: 'round' }),
        e('circle', { cx: 85, cy: 12, r: 6, fill: PAL.ORANGE }),
        e('circle', {
          cx: 85, cy: 12, r: 10 + (t * 18) % 10,
          fill: 'none', stroke: PAL.ORANGE, strokeWidth: 2,
          opacity: clamp(1 - ((t * 1.8) % 1)),
        }),

        // Articulated Scanner Arms
        e('g', { transform: `rotate(${armAngle}, 34, 82)` },
          e('path', { d: 'M 38 78 Q 16 86 20 106', fill: 'none', stroke: '#5B21B6', strokeWidth: 9, strokeLinecap: 'round' }),
          e('circle', { cx: 20, cy: 106, r: 6, fill: PAL.EMERALD })
        ),
        e('g', { transform: `rotate(${-armAngle}, 136, 82)` },
          e('path', { d: 'M 132 78 Q 154 86 150 106', fill: 'none', stroke: '#5B21B6', strokeWidth: 9, strokeLinecap: 'round' }),
          e('circle', { cx: 150, cy: 106, r: 6, fill: PAL.EMERALD })
        ),

        // Main Geometric Chassis
        e('rect', { x: 34, y: 34, width: 102, height: 88, rx: 30, fill: PAL.VIOLET, stroke: '#12151E', strokeWidth: 3 }),
        e('rect', { x: 40, y: 38, width: 90, height: 18, rx: 10, fill: 'rgba(255,255,255,0.22)' }),

        // Dark Glass Visor
        e('rect', { x: 46, y: 54, width: 78, height: 42, rx: 16, fill: PAL.SCREEN_BG, stroke: '#312E81', strokeWidth: 2 }),

        // Glowing Expressive LED Eyes
        e('g', { transform: `translate(68, 75) scale(1, ${blink})` },
          e('ellipse', { cx: 0, cy: 0, rx: 7, ry: 9, fill: PAL.EMERALD }),
          e('circle', { cx: 2, cy: -2, r: 2.2, fill: '#FFFFFF' })
        ),
        e('g', { transform: `translate(102, 75) scale(1, ${blink})` },
          e('ellipse', { cx: 0, cy: 0, rx: 7, ry: 9, fill: PAL.EMERALD }),
          e('circle', { cx: 2, cy: -2, r: 2.2, fill: '#FFFFFF' })
        ),

        // Chest Shield Emblem
        e('path', { d: 'M 85 103 L 94 107 V 113 C 94 117 89 120 85 121 C 81 120 76 117 76 113 V 107 Z', fill: PAL.EMERALD })
      )
    );
  }

  // ---------------------------------------------------------------------------
  // 5. PROPER ANIMATED 2.5D DEVICES (MacBook Pro + Smartphone)
  // ---------------------------------------------------------------------------
  function DeviceLaptop25D({ t = 0, lidOpen = 1, mode = 'code', width = 480 }) {
    // lidOpen: 0 (closed) -> 1 (open ~96deg)
    const lidRotateX = lerp(-82, 4, clamp(lidOpen));
    const screenHeight = Math.round(width * 0.62);
    const baseHeight = Math.round(width * 0.42);
    const isAlert = mode === 'alert';
    const isSafe  = mode === 'safe';

    const lines = isAlert
      ? [
          { txt: 'POST /api/v1/user/4821/profile', col: '#F87171' },
          { txt: 'ERR: IDOR — missing owner check', col: '#EF4444' },
          { txt: 'WARN: STRIPE_SK_LIVE exposed in .env', col: '#FBBF24' },
          { txt: 'ALERT: Unauthenticated SQLi /search?q=', col: '#EF4444' },
          { txt: 'STATUS: 4 CRITICAL FLAWS IN PROD', col: '#FCA5A5' },
        ]
      : isSafe
        ? [
            { txt: '$ claude /bughunter scan --all', col: '#34D399' },
            { txt: '[+] 681 HackerOne patterns loaded', col: '#94A3B8' },
            { txt: '[+] 4/4 critical flaws patched', col: '#10B981' },
            { txt: '[+] scope.py guardrails: ENFORCED', col: '#34D399' },
            { txt: 'BUILD VERIFIED — SAFE TO SHIP', col: '#6EE7B7' },
          ]
        : [
            { txt: 'const app = express();', col: '#94A3B8' },
            { txt: 'app.get("/api/user/:id", async (req, res) => {', col: '#38BDF8' },
            { txt: '  const data = await db.find(req.params.id);', col: '#E2E8F0' },
            { txt: '  res.json({ secretKey: process.env.KEY, data });', col: '#FBBF24' },
            { txt: '}); // shipped in 10 mins!', col: '#34D399' },
          ];

    const typedChars = Math.floor((t * 36) % 240);

    return e('div', {
      style: {
        position: 'relative',
        width,
        height: screenHeight + 90,
        transformStyle: 'preserve-3d',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
      },
    },
      // Floor Shadow
      e('div', {
        style: {
          position: 'absolute',
          bottom: 6,
          width: width * 0.96,
          height: 46,
          borderRadius: '50%',
          background: 'radial-gradient(ellipse, rgba(18,22,34,0.22) 0%, rgba(18,22,34,0) 72%)',
          transform: 'translateZ(-20px)',
        },
      }),

      // Hinged Screen Lid (pivots from bottom edge)
      e('div', {
        className: 'device-screen',
        style: {
          width,
          height: screenHeight,
          borderRadius: '18px 18px 6px 6px',
          padding: 14,
          transformOrigin: '50% 100%',
          transform: `rotateX(${lidRotateX}deg)`,
          border: `3px solid ${isAlert ? 'rgba(239,68,68,0.65)' : '#2B3345'}`,
          position: 'relative',
          overflow: 'hidden',
        },
      },
        // Top webcam notch
        e('div', {
          style: {
            position: 'absolute', top: 0, left: '50%', transform: 'translateX(-50%)',
            width: 68, height: 12, borderRadius: '0 0 8px 8px', background: '#1A202E',
          },
        }),
        // Screen Header Bar
        e('div', {
          style: {
            display: 'flex', alignItems: 'center', justifyContent: 'space-between',
            marginTop: 8, marginBottom: 12, paddingBottom: 8,
            borderBottom: '1px solid rgba(255,255,255,0.08)',
          },
        },
          e('div', { style: { display: 'flex', gap: 7 } },
            e('span', { style: { width: 10, height: 10, borderRadius: '50%', background: '#EF4444' } }),
            e('span', { style: { width: 10, height: 10, borderRadius: '50%', background: '#F59E0B' } }),
            e('span', { style: { width: 10, height: 10, borderRadius: '50%', background: '#10B981' } })
          ),
          e('span', {
            className: 'mono',
            style: { fontSize: 13, fontWeight: 700, color: isAlert ? '#FCA5A5' : '#94A3B8' },
          }, isAlert ? 'PROD-BREACH-ALERT' : isSafe ? 'BUGHUNTER-VERIFIED' : 'vibe-app/server.ts')
        ),
        // Code / Alert Lines
        e('div', { className: 'mono', style: { fontSize: 15, lineHeight: 1.68 } },
          lines.map((ln, idx) => {
            const visCount = clamp(typedChars - idx * 14, 0, ln.txt.length);
            const shown = isAlert ? ln.txt : ln.txt.slice(0, visCount || ln.txt.length);
            return e('div', {
              key: idx,
              style: { color: ln.col, whiteSpace: 'nowrap', overflow: 'hidden' },
            }, shown);
          })
        ),
        // Diagonal Specular Glass Sheen
        e('div', {
          style: {
            position: 'absolute', inset: 0, pointerEvents: 'none',
            background: 'linear-gradient(125deg, rgba(255,255,255,0.10) 0%, rgba(255,255,255,0) 42%)',
          },
        })
      ),

      // 2.5D Tilted Aluminum Keyboard Base Deck
      e('div', {
        style: {
          width: width + 24,
          height: baseHeight,
          marginTop: -12,
          borderRadius: '10px 10px 22px 22px',
          background: 'linear-gradient(180deg, #D5DCE6 0%, #B8C2D1 70%, #94A3B8 100%)',
          border: '2px solid #8896AA',
          boxShadow: '0 22px 34px rgba(18, 22, 34, 0.22)',
          transformOrigin: '50% 0%',
          transform: 'rotateX(62deg)',
          padding: '18px 28px',
          display: 'flex',
          flexDirection: 'column',
          justifyContent: 'space-between',
          alignItems: 'center',
        },
      },
        // Keyboard deck inset
        e('div', {
          style: {
            width: '100%', height: '58%', borderRadius: 8,
            background: '#1E2432', padding: 8,
            display: 'grid', gridTemplateRows: 'repeat(4, 1fr)', gap: 5,
          },
        },
          [0, 1, 2, 3].map(r =>
            e('div', {
              key: r,
              style: { display: 'grid', gridTemplateColumns: 'repeat(12, 1fr)', gap: 5 },
            },
              Array.from({ length: 12 }).map((_, c) =>
                e('div', {
                  key: c,
                  style: {
                    borderRadius: 3,
                    background: (r === 2 && c === Math.floor(t * 10) % 12) ? PAL.ORANGE : '#334155',
                  },
                })
              )
            )
          )
        ),
        // Trackpad
        e('div', {
          style: {
            width: '36%', height: '26%', borderRadius: 6,
            background: '#C4CDDA', border: '1px solid #94A3B8',
          },
        })
      )
    );
  }

  // 2.5D Tilted Smartphone (for Phase 3 Validate & Ship)
  function DevicePhone25D({ t = 0, cvss = 7.5 }) {
    const floatY = Math.sin(t * 2.2) * 8;
    const progress = easeOutCubic(clamp((t - 35.4) / 2.2));
    const score = (cvss * progress).toFixed(1);
    const dashOffset = 220 * (1 - (cvss / 10) * progress);

    return e('div', {
      style: {
        width: 340,
        height: 610,
        borderRadius: 42,
        padding: 12,
        background: 'linear-gradient(145deg, #2D3548 0%, #151924 100%)',
        boxShadow: '18px 34px 54px rgba(18, 22, 34, 0.28), -2px -2px 0 rgba(255,255,255,0.2)',
        transform: `translateZ(75px) translateY(${floatY}px) rotateY(-12deg) rotateX(6deg)`,
        transformStyle: 'preserve-3d',
      },
    },
      e('div', {
        className: 'device-screen',
        style: {
          width: '100%', height: '100%', borderRadius: 32,
          padding: '22px 20px', display: 'flex', flexDirection: 'column', gap: 16,
          position: 'relative', overflow: 'hidden',
        },
      },
        // Dynamic Island
        e('div', {
          style: {
            width: 96, height: 22, borderRadius: 12, background: '#05070B',
            margin: '0 auto 4px',
          },
        }),
        e('div', {
          className: 'mono',
          style: { fontSize: 13, fontWeight: 700, color: PAL.EMERALD, letterSpacing: 1.2 },
        }, 'HACKERONE REPORT // READY'),
        e('div', {
          style: { fontSize: 22, fontWeight: 800, color: '#FFFFFF', lineHeight: 1.25 },
        }, 'IDOR on /api/v1/user/:id Exposes PII'),

        // Radial CVSS Gauge
        e('div', {
          style: {
            display: 'flex', alignItems: 'center', gap: 18,
            padding: '14px 16px', borderRadius: 18,
            background: 'rgba(255,255,255,0.05)', border: '1px solid rgba(255,255,255,0.1)',
          },
        },
          e('svg', { width: 86, height: 86, viewBox: '0 0 90 90' },
            e('circle', { cx: 45, cy: 45, r: 35, fill: 'none', stroke: 'rgba(255,255,255,0.1)', strokeWidth: 9 }),
            e('circle', {
              cx: 45, cy: 45, r: 35, fill: 'none', stroke: PAL.ORANGE, strokeWidth: 9,
              strokeDasharray: 220, strokeDashoffset: dashOffset, strokeLinecap: 'round',
              transform: 'rotate(-90 45 45)',
            }),
            e('text', {
              x: 45, y: 52, textAnchor: 'middle', fill: '#FFFFFF',
              fontSize: 22, fontWeight: 800, fontFamily: FONT_DISPLAY,
            }, score)
          ),
          e('div', null,
            e('div', { style: { fontSize: 13, color: PAL.SCREEN_DIM, fontWeight: 600 } }, 'CVSS v3.1 SCORE'),
            e('div', { style: { fontSize: 20, fontWeight: 800, color: PAL.ORANGE } }, 'HIGH SEVERITY'),
            e('div', { className: 'mono', style: { fontSize: 12, color: PAL.EMERALD, marginTop: 2 } }, '7/7 GATES PASSED')
          )
        ),

        // PoC Verification Checklist
        ['Auth bypass reproduced', 'Zero false positives', 'Clean curl PoC attached', 'Remediation diff included'].map((item, i) =>
          e('div', {
            key: i,
            style: {
              display: 'flex', alignItems: 'center', gap: 10,
              padding: '10px 12px', borderRadius: 12,
              background: 'rgba(16, 185, 129, 0.12)',
              border: '1px solid rgba(16, 185, 129, 0.28)',
              fontSize: 15, fontWeight: 600, color: '#ECFDF5',
            },
          },
            e('svg', { width: 18, height: 18, viewBox: '0 0 20 20', fill: 'none' },
              e('circle', { cx: 10, cy: 10, r: 9, fill: PAL.EMERALD }),
              e('path', { d: 'M6 10.5L8.8 13.2L14 7.5', stroke: '#062016', strokeWidth: 2.2, strokeLinecap: 'round', strokeLinejoin: 'round' })
            ),
            item
          )
        )
      )
    );
  }

  // ---------------------------------------------------------------------------
  // 6. WORLD BACKDROP (Z = -200): ARCHITECTURAL GRID + CONNECTING DATA CABLES
  // ---------------------------------------------------------------------------
  function WorldBackdrop({ t }) {
    // Build smooth SVG spline connecting all 8 stations across X=0..8750, routed below desk (y=1460)
    const pathD = STATIONS.map((s, idx) => {
      const cx = s.x + 540;
      const cy = s.y + 1460;
      if (idx === 0) return `M ${cx} ${cy}`;
      const prev = STATIONS[idx - 1];
      const px = prev.x + 540;
      const py = prev.y + 1460;
      const mx = (px + cx) / 2;
      return `C ${mx} ${py}, ${mx} ${cy}, ${cx} ${cy}`;
    }).join(' ');

    const dashOffset = -(t * 110);

    return e('div', {
      className: 'layer-3d',
      style: {
        left: -900, top: -600, width: 11200, height: 3200,
        transform: 'translateZ(-200px)',
      },
    },
      // Subtle Architectural Graph Paper Grid
      e('div', {
        style: {
          position: 'absolute', inset: 0,
          backgroundImage: `
            linear-gradient(to right, rgba(20, 22, 30, 0.048) 1px, transparent 1px),
            linear-gradient(to bottom, rgba(20, 22, 30, 0.048) 1px, transparent 1px)
          `,
          backgroundSize: '72px 72px',
        },
      }),
      // Connecting Vector Spline Cables
      e('svg', {
        width: 11200, height: 3200, viewBox: '-900 -600 11200 3200',
        style: { position: 'absolute', inset: 0, overflow: 'visible' },
      },
        e('defs', null,
          e('linearGradient', { id: 'cableGrad', x1: '0', y1: '0', x2: '1', y2: '0' },
            e('stop', { offset: '0%', stopColor: PAL.CRIMSON }),
            e('stop', { offset: '25%', stopColor: PAL.ORANGE }),
            e('stop', { offset: '55%', stopColor: PAL.VIOLET }),
            e('stop', { offset: '100%', stopColor: PAL.EMERALD })
          )
        ),
        // Soft base cable track
        e('path', {
          d: pathD, fill: 'none', stroke: 'rgba(18, 21, 30, 0.08)', strokeWidth: 16, strokeLinecap: 'round',
        }),
        // Animated dashed data stream
        e('path', {
          d: pathD, fill: 'none', stroke: 'url(#cableGrad)', strokeWidth: 5,
          strokeDasharray: '22 18', strokeDashoffset: dashOffset, strokeLinecap: 'round',
        }),
        // Traveling glowing signal pulse dots along the spline
        [0, 1, 2, 3, 4, 5, 6].map((idx) => {
          const sA = STATIONS[idx];
          const sB = STATIONS[idx + 1];
          const u = ((t * 0.45) + idx * 0.17) % 1;
          const mu = 1 - u;
          const ax = sA.x + 540, ay = sA.y + 1460;
          const bx = sB.x + 540, by = sB.y + 1460;
          const mx = (ax + bx) / 2;
          // Cubic Bezier evaluation for C (mx, ay), (mx, by), (bx, by)
          const px = mu*mu*mu*ax + 3*mu*mu*u*mx + 3*mu*u*u*mx + u*u*u*bx;
          const py = mu*mu*mu*ay + 3*mu*mu*u*ay + 3*mu*u*u*by + u*u*u*by;
          return e('g', { key: `pulse-${idx}`, transform: `translate(${px}, ${py})` },
            e('circle', { r: 16, fill: PAL.ORANGE, opacity: 0.22 }),
            e('circle', { r: 6.5, fill: '#FFFFFF', stroke: PAL.ORANGE, strokeWidth: 3 })
          );
        }),
        // Station junction rings
        STATIONS.map((s) =>
          e('g', { key: s.id, transform: `translate(${s.x + 540}, ${s.y + 1460})` },
            e('circle', { r: 22, fill: '#F7F4EE', stroke: PAL.VIOLET, strokeWidth: 4, opacity: 0.55 }),
            e('circle', { r: 8, fill: PAL.ORANGE, opacity: 0.75 })
          )
        )
      )
    );
  }

  // ---------------------------------------------------------------------------
  // 7. STATION CONTENT COMPONENTS (Each safely inside 900x1360 centered)
  // ---------------------------------------------------------------------------
  function StationShell({ station, children }) {
    return e('div', {
      style: {
        position: 'absolute',
        left: station.x,
        top: station.y,
        width: W,
        height: H,
        transform: `translateZ(${station.z}px)`,
        transformStyle: 'preserve-3d',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        padding: '210px 90px 230px',
      },
    }, children);
  }

  // Cohesive 3/4 Side-by-Side 2.5D Workstation: Full Developer (Left) + Angled MacBook (Right) on Warm-Oak Desk
  function Workstation25D({ t = 0, lidOpen = 1, mode = 'code' }) {
    const isPanic = mode === 'alert';
    const blinkCycle = t % 3.2;
    const eyeScaleY = blinkCycle > 3.04 ? 0.1 : 1;
    const breathY = Math.sin(t * 2.8) * 3;
    const leanRot = isPanic ? -7 : 2;
    const typeL = Math.sin(t * 15) * 6;
    const typeR = Math.cos(t * 15) * 6;
    const screenGlow = isPanic ? 'rgba(239, 68, 68, 0.28)' : 'rgba(56, 189, 248, 0.22)';

    const floatSnippets = isPanic
      ? [
          { txt: 'ERR: IDOR', col: PAL.CRIMSON, x: 40,  y: -18 },
          { txt: 'KEY LEAK',  col: PAL.ORANGE,  x: 255, y: 12  },
        ]
      : [
          { txt: 'POST /api/login', col: PAL.CYAN,    x: 20,  y: -18 },
          { txt: '200 OK',          col: PAL.EMERALD, x: 265, y: 12  },
        ];

    return e('div', {
      style: {
        position: 'relative',
        width: 860,
        height: 490,
        transformStyle: 'preserve-3d',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'flex-end',
      },
    },
      // Subtle Z=-60 background studio depth card behind workstation
      e('div', {
        className: 'editorial-card mono',
        style: {
          position: 'absolute',
          top: -34,
          right: 26,
          padding: '10px 18px',
          borderRadius: 14,
          fontSize: 15,
          fontWeight: 800,
          color: isPanic ? PAL.CRIMSON : PAL.EMERALD,
          transform: 'translateZ(-60px)',
          display: 'flex',
          alignItems: 'center',
          gap: 8,
        },
      },
        e('span', {
          style: {
            width: 9, height: 9, borderRadius: '50%',
            background: isPanic ? PAL.CRIMSON : PAL.EMERALD,
          },
        }),
        isPanic ? 'BREACH DETECTED // 4 CRIT' : 'localhost:3000 // LIVE'
      ),

      // 1. LEFT SIDE (x = -210): Full Expressive Developer seated in chair, facing right toward laptop
      e('div', {
        style: {
          position: 'absolute',
          bottom: 92,
          left: '50%',
          transform: `translateX(calc(-50% - 210px)) translateZ(16px) translateY(${breathY}px) rotate(${leanRot}deg)`,
          pointerEvents: 'none',
        },
      },
        e('svg', { width: 250, height: 320, viewBox: '0 0 250 320', style: { overflow: 'visible' } },
          // Ergonomic Chair Backrest behind developer
          e('rect', { x: 28, y: 112, width: 52, height: 154, rx: 22, fill: '#1E2432', stroke: '#12151E', strokeWidth: 3 }),
          e('rect', { x: 36, y: 126, width: 12, height: 96, rx: 6, fill: 'rgba(255,255,255,0.09)' }),

          // Subtle screen glow on face/chest from right
          e('ellipse', { cx: 150, cy: 118, rx: 72, ry: 66, fill: screenGlow, opacity: 0.72 }),

          // Hoodie Torso (full upper body down to hips, cleanly above desk apron)
          e('path', {
            d: 'M 72 156 C 72 132, 178 132, 178 156 L 184 282 L 66 282 Z',
            fill: '#232B3D', stroke: '#12151E', strokeWidth: 3,
          }),
          e('path', { d: 'M 104 140 Q 132 158 156 140', fill: 'none', stroke: PAL.ORANGE, strokeWidth: 5, strokeLinecap: 'round' }),
          e('line', { x1: 126, y1: 152, x2: 128, y2: 184, stroke: '#F8FAFC', strokeWidth: 3, strokeLinecap: 'round' }),
          e('line', { x1: 142, y1: 152, x2: 144, y2: 184, stroke: '#F8FAFC', strokeWidth: 3, strokeLinecap: 'round' }),

          // Neck & Ear
          e('rect', { x: 112, y: 110, width: 24, height: 26, rx: 8, fill: '#F7C9A9', stroke: '#12151E', strokeWidth: 2.5 }),
          e('circle', { cx: 78, cy: 82, r: 9.5, fill: '#F2BC97', stroke: '#12151E', strokeWidth: 2.5 }),

          // Head (turned slightly right toward MacBook)
          e('rect', { x: 80, y: 34, width: 96, height: 88, rx: 40, fill: '#F9D1B3', stroke: '#12151E', strokeWidth: 3 }),
          // Stylized Quiff Hair
          e('path', {
            d: 'M 76 64 C 75 26, 108 12, 144 16 C 170 20, 182 38, 178 64 C 166 44, 138 40, 108 44 C 90 46, 82 54, 76 64 Z',
            fill: '#181C26', stroke: '#12151E', strokeWidth: 2.5,
          }),

          // Expressive Eyes looking right toward screen
          e('g', { transform: `translate(118, 76) scale(1, ${eyeScaleY})` },
            e('ellipse', { cx: 0, cy: 0, rx: 7.5, ry: 9.2, fill: '#FFFFFF', stroke: '#12151E', strokeWidth: 2 }),
            e('circle', { cx: isPanic ? 1 : 2.8, cy: isPanic ? 0 : 1.5, r: 4.3, fill: '#12151E' }),
            e('circle', { cx: 3.5, cy: -1.8, r: 1.5, fill: '#FFFFFF' })
          ),
          e('g', { transform: `translate(154, 76) scale(1, ${eyeScaleY})` },
            e('ellipse', { cx: 0, cy: 0, rx: 7.5, ry: 9.2, fill: '#FFFFFF', stroke: '#12151E', strokeWidth: 2 }),
            e('circle', { cx: isPanic ? 1 : 2.8, cy: isPanic ? 0 : 1.5, r: 4.3, fill: '#12151E' }),
            e('circle', { cx: 3.5, cy: -1.8, r: 1.5, fill: '#FFFFFF' })
          ),

          // Eyebrows
          isPanic
            ? e('g', null,
                e('path', { d: 'M 106 58 Q 118 50 128 57', fill: 'none', stroke: '#12151E', strokeWidth: 3.2, strokeLinecap: 'round' }),
                e('path', { d: 'M 144 57 Q 154 50 166 58', fill: 'none', stroke: '#12151E', strokeWidth: 3.2, strokeLinecap: 'round' })
              )
            : e('g', null,
                e('path', { d: 'M 107 61 L 128 63', fill: 'none', stroke: '#12151E', strokeWidth: 3, strokeLinecap: 'round' }),
                e('path', { d: 'M 144 63 L 165 61', fill: 'none', stroke: '#12151E', strokeWidth: 3, strokeLinecap: 'round' })
              ),

          // Mouth
          isPanic
            ? e('ellipse', { cx: 138, cy: 103, rx: 8.5, ry: 10.5, fill: '#7F1D1D', stroke: '#12151E', strokeWidth: 2.5 })
            : e('path', { d: 'M 126 102 Q 138 108 149 102', fill: 'none', stroke: '#12151E', strokeWidth: 3, strokeLinecap: 'round' }),

          // Articulated Arms: Reaching forward-right onto MacBook keyboard OR raised in shock
          isPanic
            ? e('g', null,
                e('path', { d: `M 86 164 Q 56 116 ${64 + Math.sin(t * 16) * 5} 72`, fill: 'none', stroke: '#2B354B', strokeWidth: 18, strokeLinecap: 'round' }),
                e('path', { d: `M 168 164 Q 204 116 ${198 - Math.sin(t * 16) * 5} 72`, fill: 'none', stroke: '#2B354B', strokeWidth: 18, strokeLinecap: 'round' }),
                e('circle', { cx: 64 + Math.sin(t * 16) * 5, cy: 72, r: 10, fill: '#F9D1B3', stroke: '#12151E', strokeWidth: 2.5 }),
                e('circle', { cx: 198 - Math.sin(t * 16) * 5, cy: 72, r: 10, fill: '#F9D1B3', stroke: '#12151E', strokeWidth: 2.5 })
              )
            : e('g', null,
                // Back arm reaching toward laptop keyboard
                e('path', { d: `M 164 166 Q 214 216 ${262} ${234 + typeL}`, fill: 'none', stroke: '#1E2536', strokeWidth: 17, strokeLinecap: 'round' }),
                e('ellipse', { cx: 268, cy: 234 + typeL, rx: 13, ry: 9.5, fill: '#F2BC97', stroke: '#12151E', strokeWidth: 2.2 }),
                // Front arm reaching toward laptop keyboard
                e('path', { d: `M 102 170 Q 158 232 ${244} ${244 + typeR}`, fill: 'none', stroke: '#2B354B', strokeWidth: 19, strokeLinecap: 'round' }),
                e('ellipse', { cx: 250, cy: 244 + typeR, rx: 14, ry: 10, fill: '#F9D1B3', stroke: '#12151E', strokeWidth: 2.2 })
              )
        )
      ),

      // 2. DESK SURFACE + CLEAN APRON (NO stick-legs poking underneath!)
      e('div', {
        style: {
          position: 'relative',
          width: 860,
          height: 124,
          borderRadius: '20px 20px 14px 14px',
          background: 'linear-gradient(180deg, #E5D5C0 0%, #D1BC9F 100%)',
          borderTop: '2px solid rgba(255,255,255,0.7)',
          borderBottom: '18px solid #9A8268',
          boxShadow: '0 32px 64px rgba(18, 22, 34, 0.22), 0 8px 18px rgba(18, 22, 34, 0.1)',
          transform: 'translateZ(0px)',
        },
      },
        // Minimalist Ceramic Coffee Mug on Far Right of Desk
        e('svg', {
          width: 72, height: 82, viewBox: '0 0 80 90',
          style: { position: 'absolute', right: 32, top: -36, filter: 'drop-shadow(0 10px 14px rgba(18,22,34,0.18))' },
        },
          e('path', {
            d: `M 28 24 Q ${22 + Math.sin(t * 3) * 4} 14 28 4`,
            fill: 'none', stroke: 'rgba(18,21,30,0.22)', strokeWidth: 2.5, strokeLinecap: 'round',
          }),
          e('path', {
            d: `M 42 22 Q ${48 + Math.cos(t * 3) * 4} 12 42 2`,
            fill: 'none', stroke: 'rgba(18,21,30,0.18)', strokeWidth: 2.5, strokeLinecap: 'round',
          }),
          e('path', { d: 'M 54 40 C 68 40, 68 64, 54 64', fill: 'none', stroke: '#F8FAFC', strokeWidth: 6, strokeLinecap: 'round' }),
          e('rect', { x: 16, y: 32, width: 40, height: 42, rx: 8, fill: '#FFFFFF', stroke: '#CBD5E1', strokeWidth: 2 }),
          e('ellipse', { cx: 36, cy: 33, rx: 19, ry: 5, fill: '#3E2723', stroke: PAL.ORANGE, strokeWidth: 2 })
        )
      ),

      // 3. RIGHT SIDE (x = +145): 2.5D Angled MacBook Pro fully visible on desk
      e('div', {
        style: {
          position: 'absolute',
          bottom: 24,
          left: '50%',
          transform: 'translateX(calc(-50% + 145px)) translateZ(34px) perspective(900px) rotateY(-18deg) rotateX(8deg)',
          transformStyle: 'preserve-3d',
        },
      },
        e(DeviceLaptop25D, { t, lidOpen, mode, width: 440 })
      ),

      // 4. FLOATING CODE / ALERT SNIPPETS ABOVE RIGHT-SIDE MACBOOK
      floatSnippets.map((sn, i) =>
        e('div', {
          key: i,
          className: 'editorial-pill mono',
          style: {
            position: 'absolute',
            top: 48,
            left: '50%',
            transform: `translateX(${sn.x}px) translateY(${sn.y + Math.sin(t * 2.4 + i * 2) * 8}px) translateZ(52px)`,
            padding: '8px 16px',
            borderRadius: 12,
            fontSize: 15,
            fontWeight: 800,
            color: sn.col,
            border: `1.5px solid ${sn.col}44`,
          },
        }, sn.txt)
      )
    );
  }

  // STATION 1 (0–5s): The Vibe Coding Trap
  function Station1VibeTrap({ t }) {
    const lidOpen = easeOutCubic(iLerp(0.3, 2.2, t));
    const cardPop = easeOutBack(iLerp(0.1, 0.9, t));

    return e(StationShell, { station: STATIONS[0] },
      // Editorial Pill Badge
      e('div', {
        className: 'editorial-card',
        style: {
          padding: '10px 22px', borderRadius: 999, marginBottom: 24,
          fontSize: 20, fontWeight: 800, letterSpacing: 1.4, color: PAL.ORANGE,
          transform: `scale(${cardPop})`,
        },
      }, '10-MINUTE AI BUILD'),

      // Inline 3D-Shaded Editorial Typography (@frameco style)
      e('div', {
        style: {
          textAlign: 'center', fontSize: 108, fontWeight: 900, lineHeight: 1.02,
          letterSpacing: -3.5, color: PAL.INK, marginBottom: 12,
          display: 'flex', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap',
        },
      },
        e('span', null, 'vibe'),
        e(InlinePadlock3D, { size: 96, locked: false, pulse: t * 2.4 }),
        e('span', null, 'coding')
      ),
      // Thin vertical editorial stem line
      e('div', {
        style: {
          width: 3, height: 42, background: `linear-gradient(180deg, ${PAL.ORANGE}, transparent)`,
          marginBottom: 14,
        },
      }),
      e('div', {
        style: { fontSize: 32, fontWeight: 600, color: PAL.INK_SEC, textAlign: 'center', marginBottom: 34 },
      }, 'Fast to ship. Invisible to attackers?'),

      // Cohesive 2.5D Workstation (Developer + Desk + MacBook + Reaching Hands)
      e(Workstation25D, { t, lidOpen, mode: 'code' })
    );
  }

  // STATION 2 (5–10s): Silent Production Flaws
  function Station2SilentFlaws({ t }) {
    const vulns = [
      { code: 'IDOR', desc: 'Any user reads any account', sev: 'CRITICAL', rot: -5, z: 32, delay: 5.3 },
      { code: 'EXPOSED KEYS', desc: 'STRIPE_SK leaked in client', sev: 'HIGH', rot: 4, z: 45, delay: 5.7 },
      { code: 'BROKEN AUTH', desc: 'JWT alg=none accepted', sev: 'CRITICAL', rot: -4, z: 24, delay: 6.1 },
      { code: 'SQL INJECTION', desc: 'Unsanitized ?q= payload', sev: 'HIGH', rot: 5, z: 38, delay: 6.5 },
    ];

    return e(StationShell, { station: STATIONS[1] },
      e('div', {
        style: {
          fontSize: 76, fontWeight: 900, letterSpacing: -2.5, lineHeight: 1.04,
          color: PAL.INK, textAlign: 'center', marginBottom: 14,
        },
      },
        'Silent ',
        e('span', { style: { color: PAL.CRIMSON } }, 'Production'),
        ' Flaws'
      ),
      e('div', {
        style: { fontSize: 27, fontWeight: 600, color: PAL.INK_SEC, marginBottom: 24, textAlign: 'center' },
      }, 'Shipped straight to live users without a single warning.'),

      // Cohesive Workstation in Crimson Breach / Panic Mode
      e('div', { style: { transform: 'scale(0.86)', margin: '-28px 0 -10px', transformStyle: 'preserve-3d' } },
        e(Workstation25D, { t, lidOpen: 1, mode: 'alert' })
      ),

      // 4 Tilted 2.5D Vuln Badges popping out in Z-space
      e('div', {
        style: {
          display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 20, width: '100%',
          transformStyle: 'preserve-3d',
        },
      },
        vulns.map((v, idx) => {
          const pop = easeOutBack(iLerp(v.delay, v.delay + 0.55, t));
          return e('div', {
            key: idx,
            className: 'editorial-card',
            style: {
              padding: '20px 22px', borderRadius: 22,
              borderLeft: `6px solid ${PAL.CRIMSON}`,
              transform: `translateZ(${v.z * pop}px) rotate(${v.rot}deg) scale(${pop})`,
              opacity: clamp(pop * 1.4),
            },
          },
            e('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 6 } },
              e('span', { className: 'mono', style: { fontSize: 22, fontWeight: 800, color: PAL.CRIMSON } }, v.code),
              e('span', {
                className: 'mono',
                style: {
                  fontSize: 13, fontWeight: 800, padding: '4px 10px', borderRadius: 999,
                  background: 'rgba(239, 68, 68, 0.12)', color: PAL.CRIMSON,
                },
              }, v.sev)
            ),
            e('div', { style: { fontSize: 19, fontWeight: 600, color: PAL.INK_SEC } }, v.desc)
          );
        })
      )
    );
  }

  // STATION 3 (10–20s): Claude-BugHunter + 2.5D Tilted GitHub Analytics Card
  function Station3BugHunterStars({ t }) {
    const starCount = Math.round(lerp(1240, 29840, easeOutCubic(iLerp(12.2, 17.5, t))));
    const curveProg = easeOutCubic(iLerp(12.8, 18.0, t));

    return e(StationShell, { station: STATIONS[2] },
      e('div', {
        className: 'editorial-card',
        style: {
          padding: '10px 24px', borderRadius: 999, marginBottom: 22,
          fontSize: 19, fontWeight: 800, letterSpacing: 1.5, color: PAL.VIOLET,
        },
      }, 'AUTONOMOUS SECURITY AGENT'),

      e('div', {
        style: {
          fontSize: 82, fontWeight: 900, letterSpacing: -3, lineHeight: 1.02,
          color: PAL.INK, textAlign: 'center', marginBottom: 14,
        },
      },
        'Claude-',
        e('span', { style: { color: PAL.VIOLET } }, 'BugHunter')
      ),
      e('div', {
        style: { fontSize: 28, fontWeight: 600, color: PAL.INK_SEC, textAlign: 'center', marginBottom: 34 },
      }, 'Turns Claude Code into a relentless bug hunter.'),

      // BugHunterBot Hero
      e('div', { style: { marginBottom: 28 } },
        e(BugHunterBotSVG, { t, scale: 1.35, firing: false })
      ),

      // 2.5D Tilted Warm Cream GitHub Analytics Card (Reference Image 3 style!)
      e('div', {
        className: 'editorial-card',
        style: {
          width: '100%', padding: '34px 36px', borderRadius: 32,
          transform: 'rotateY(-7deg) rotateX(4deg) translateZ(24px)',
          boxShadow: '22px 34px 64px rgba(18, 22, 34, 0.16), inset 0 1px 0 #FFFFFF',
        },
      },
        e('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 18 } },
          e('div', null,
            e('div', { className: 'mono', style: { fontSize: 17, fontWeight: 700, color: PAL.INK_MUTED } },
              'GITHUB // ELEMENTALSOULS'
            ),
            e('div', {
              className: 'tabular',
              style: {
                fontSize: 72, fontWeight: 900, letterSpacing: -2.5, color: PAL.INK,
                display: 'flex', alignItems: 'center', gap: 14, marginTop: 4,
              },
            },
              `${starCount.toLocaleString()}+`,
              e(InlineFacetedStar3D, { size: 62, t })
            )
          ),
          e('div', {
            style: {
              padding: '10px 18px', borderRadius: 16,
              background: 'rgba(16, 185, 129, 0.12)', color: PAL.EMERALD,
              fontSize: 20, fontWeight: 800,
            },
          }, '+412% MoM')
        ),

        // Glowing Growth Curve SVG
        e('svg', { width: '100%', height: 150, viewBox: '0 0 760 150', style: { overflow: 'visible' } },
          e('defs', null,
            e('linearGradient', { id: 'starArea', x1: '0', y1: '0', x2: '0', y2: '1' },
              e('stop', { offset: '0%', stopColor: PAL.ORANGE, stopOpacity: 0.28 }),
              e('stop', { offset: '100%', stopColor: PAL.ORANGE, stopOpacity: 0.0 })
            )
          ),
          e('path', {
            d: 'M 10 132 C 160 128, 280 105, 410 74 C 540 43, 640 20, 750 10 L 750 142 L 10 142 Z',
            fill: 'url(#starArea)', opacity: curveProg,
          }),
          e('path', {
            d: 'M 10 132 C 160 128, 280 105, 410 74 C 540 43, 640 20, 750 10',
            fill: 'none', stroke: PAL.ORANGE, strokeWidth: 6, strokeLinecap: 'round',
            strokeDasharray: 820, strokeDashoffset: 820 * (1 - curveProg),
          }),
          e('circle', { cx: 750, cy: 10, r: 9, fill: PAL.ORANGE, opacity: curveProg })
        )
      )
    );
  }

  // STATION 4 (20–25s): 4 Staggered 2.5D Bento Cards
  function Station4Arsenal({ t }) {
    const cards = [
      { num: '85+',  label: 'Security Skills',   sub: 'Auth, SSRF, GraphQL, Cloud', icon: 'skills',   col: PAL.VIOLET,  rot: -3.5, z: 24, delay: 20.3 },
      { num: '15+',  label: 'Slash Commands',    sub: '/recon /hunt /validate /ship', icon: 'terminal', col: PAL.ORANGE,  rot: 3.0,  z: 34, delay: 20.7 },
      { num: '681',  label: 'HackerOne Patterns',sub: 'Real-world disclosed exploits',icon: 'patterns', col: PAL.EMERALD, rot: -2.5, z: 28, delay: 21.1 },
      { num: '24',   label: 'Vuln Classes',      sub: 'OWASP Top 10 + Business Logic',icon: 'shield',  col: PAL.CYAN,    rot: 3.5,  z: 40, delay: 21.5 },
    ];

    return e(StationShell, { station: STATIONS[3] },
      e('div', {
        style: {
          fontSize: 74, fontWeight: 900, letterSpacing: -2.5, lineHeight: 1.04,
          color: PAL.INK, textAlign: 'center', marginBottom: 16,
        },
      }, 'Built-In Security Arsenal'),
      e('div', {
        style: { fontSize: 28, fontWeight: 600, color: PAL.INK_SEC, textAlign: 'center', marginBottom: 44 },
      }, 'Everything a senior AppSec team brings — inside your CLI.'),

      e('div', {
        style: {
          display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 26, width: '100%',
          transformStyle: 'preserve-3d',
        },
      },
        cards.map((c, i) => {
          const pop = easeOutBack(iLerp(c.delay, c.delay + 0.6, t));
          return e('div', {
            key: i,
            className: 'editorial-card',
            style: {
              padding: '32px 28px', borderRadius: 28,
              borderTop: `6px solid ${c.col}`,
              transform: `translateZ(${c.z * pop}px) rotate(${c.rot}deg) scale(${pop})`,
              opacity: clamp(pop * 1.4),
            },
          },
            e('div', {
              style: {
                width: 60, height: 60, borderRadius: 16,
                background: `${c.col}18`, display: 'flex', alignItems: 'center', justifyContent: 'center',
                marginBottom: 20,
              },
            }, e(VectorIcon, { name: c.icon, color: c.col, size: 34 })),
            e('div', { className: 'tabular', style: { fontSize: 64, fontWeight: 900, color: PAL.INK, lineHeight: 1 } }, c.num),
            e('div', { style: { fontSize: 25, fontWeight: 800, color: PAL.INK, marginTop: 10 } }, c.label),
            e('div', { style: { fontSize: 18, fontWeight: 600, color: PAL.INK_SEC, marginTop: 6, lineHeight: 1.35 } }, c.sub)
          );
        })
      )
    );
  }

  // STATION 5 (25–35s): Phase 1 Recon (Radar) -> Phase 2 Hunt (Probes)
  function Station5ReconHunt({ t }) {
    const sweepAngle = (t * 140) % 360;
    const isHunt = t >= 30.0;
    const targets = ['IDOR', 'SSRF', 'XSS', 'SQLi', 'OAuth'];

    return e(StationShell, { station: STATIONS[4] },
      e('div', { style: { display: 'flex', gap: 14, marginBottom: 20 } },
        e('div', {
          className: 'editorial-card',
          style: {
            padding: '10px 22px', borderRadius: 999, fontSize: 18, fontWeight: 800,
            color: !isHunt ? PAL.CYAN : PAL.INK_MUTED,
            border: !isHunt ? `2px solid ${PAL.CYAN}` : `1px solid ${PAL.BORDER}`,
          },
        }, 'PHASE 01: RECON'),
        e('div', {
          className: 'editorial-card',
          style: {
            padding: '10px 22px', borderRadius: 999, fontSize: 18, fontWeight: 800,
            color: isHunt ? PAL.ORANGE : PAL.INK_MUTED,
            border: isHunt ? `2px solid ${PAL.ORANGE}` : `1px solid ${PAL.BORDER}`,
          },
        }, 'PHASE 02: HUNT')
      ),

      e('div', {
        style: {
          fontSize: 70, fontWeight: 900, letterSpacing: -2.2, lineHeight: 1.05,
          color: PAL.INK, textAlign: 'center', marginBottom: 32,
        },
      }, isHunt ? 'Autonomous Exploit Probing' : 'Attack Surface Mapping'),

      // Top Card: Tilted 2.5D Radar Disc
      e('div', {
        className: 'device-screen',
        style: {
          width: '100%', padding: '26px 30px', borderRadius: 28, marginBottom: 26,
          display: 'flex', alignItems: 'center', justifyContent: 'space-between',
          transform: 'rotateX(8deg) rotateY(-4deg)',
        },
      },
        e('svg', { width: 230, height: 230, viewBox: '0 0 220 220' },
          e('circle', { cx: 110, cy: 110, r: 96, fill: 'none', stroke: 'rgba(14,165,233,0.28)', strokeWidth: 2 }),
          e('circle', { cx: 110, cy: 110, r: 64, fill: 'none', stroke: 'rgba(14,165,233,0.22)', strokeWidth: 2 }),
          e('circle', { cx: 110, cy: 110, r: 32, fill: 'none', stroke: 'rgba(14,165,233,0.22)', strokeWidth: 2 }),
          e('line', { x1: 110, y1: 14, x2: 110, y2: 206, stroke: 'rgba(14,165,233,0.18)', strokeWidth: 1.5 }),
          e('line', { x1: 14, y1: 110, x2: 206, y2: 110, stroke: 'rgba(14,165,233,0.18)', strokeWidth: 1.5 }),
          e('g', { transform: `rotate(${sweepAngle} 110 110)` },
            e('path', { d: 'M 110 110 L 110 14 A 96 96 0 0 1 178 42 Z', fill: 'rgba(16, 185, 129, 0.28)' }),
            e('line', { x1: 110, y1: 110, x2: 110, y2: 14, stroke: PAL.EMERALD, strokeWidth: 3 })
          ),
          // Subdomain blips
          [[68, 62], [156, 76], [148, 152], [72, 144]].map(([bx, by], i) =>
            e('circle', { key: i, cx: bx, cy: by, r: 6, fill: PAL.ORANGE })
          )
        ),
        e('div', { style: { flex: 1, paddingLeft: 28 } },
          e('div', { className: 'mono', style: { fontSize: 15, color: PAL.CYAN, fontWeight: 700, marginBottom: 10 } },
            'OSINT + SUBDOMAINS'
          ),
          ['api.target.com  [GraphQL]', 'auth.target.com [OAuth2]', 'admin.target.com [Next.js]', 'dev.target.com  [.env]'].map((sub, i) =>
            e('div', {
              key: i, className: 'mono',
              style: {
                fontSize: 18, color: '#E2E8F0', padding: '7px 12px', marginBottom: 7,
                borderRadius: 10, background: 'rgba(255,255,255,0.06)',
              },
            }, sub)
          )
        )
      ),

      // Bottom Card: BugHunterBot firing probe beams across 5 vuln classes
      e('div', {
        className: 'editorial-card',
        style: {
          width: '100%', padding: '26px 30px', borderRadius: 28,
          display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 16,
        },
      },
        e(BugHunterBotSVG, { t, scale: 0.92, firing: isHunt }),
        e('div', { style: { flex: 1 } },
          e('div', { style: { display: 'flex', flexWrap: 'wrap', gap: 10, marginBottom: 16 } },
            targets.map((tg, i) => {
              const active = isHunt && (Math.floor((t - 30) * 2.2) % targets.length === i);
              return e('div', {
                key: tg, className: 'mono',
                style: {
                  padding: '10px 18px', borderRadius: 12, fontSize: 20, fontWeight: 800,
                  background: active ? PAL.ORANGE : '#F1EDE4',
                  color: active ? '#FFFFFF' : PAL.INK,
                  border: `1.5px solid ${active ? PAL.ORANGE : PAL.BORDER}`,
                },
              }, tg);
            })
          ),
          e('div', {
            className: 'mono',
            style: {
              padding: '12px 16px', borderRadius: 14,
              background: isHunt ? 'rgba(239,68,68,0.12)' : 'rgba(124,58,237,0.09)',
              color: isHunt ? PAL.CRIMSON : PAL.VIOLET,
              fontSize: 19, fontWeight: 800,
            },
          }, isHunt ? 'CONFIRMED: IDOR -> CVSS 7.5 HIGH' : 'READY: 681 EXPLOIT PATTERNS')
        )
      )
    );
  }

  // STATION 6 (35–45s): Phase 3 Validate & Ship (Smartphone) + scope.py Hex Shield
  function Station6ValidateScope({ t }) {
    const packetCycle = (t * 0.9) % 1;
    const redDeflectX = packetCycle < 0.5
      ? lerp(40, 94, packetCycle * 2)
      : lerp(94, 46, (packetCycle - 0.5) * 2);
    const redBounceY  = packetCycle > 0.45 ? lerp(0, 75, (packetCycle - 0.45) * 2) : 0;
    const greenPassX  = lerp(40, 390, packetCycle);

    return e(StationShell, { station: STATIONS[5] },
      e('div', {
        style: {
          fontSize: 68, fontWeight: 900, letterSpacing: -2.2, lineHeight: 1.04,
          color: PAL.INK, textAlign: 'center', marginBottom: 14,
        },
      }, 'Validate & Guardrails'),
      e('div', {
        style: { fontSize: 26, fontWeight: 600, color: PAL.INK_SEC, textAlign: 'center', marginBottom: 30 },
      }, '7-question gate + deterministic scope.py enforcement.'),

      e('div', {
        style: {
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 28, width: '100%',
          transformStyle: 'preserve-3d',
        },
      },
        // 2.5D Smartphone
        e(DevicePhone25D, { t, cvss: 7.5 }),

        // scope.py 3D Hex Shield Card
        e('div', {
          className: 'editorial-card',
          style: {
            width: 480, padding: '28px 26px', borderRadius: 28,
            transform: 'rotateY(8deg) translateZ(20px)',
          },
        },
          e('div', { className: 'mono', style: { fontSize: 16, fontWeight: 800, color: PAL.VIOLET, marginBottom: 8 } },
            'DETERMINISTIC GUARDRAIL'
          ),
          e('div', { style: { fontSize: 32, fontWeight: 900, color: PAL.INK, marginBottom: 18 } },
            'scope.py Firewall'
          ),
          // Animated Shield + Packet Deflection SVG
          e('svg', { width: '100%', height: 220, viewBox: '0 0 420 220' },
            // Hex Shield in center
            e('polygon', {
              points: '210,20 265,50 265,130 210,170 155,130 155,50',
              fill: 'rgba(124, 58, 237, 0.14)', stroke: PAL.VIOLET, strokeWidth: 4,
            }),
            e('text', {
              x: 210, y: 102, textAnchor: 'middle', fill: PAL.VIOLET,
              fontSize: 18, fontWeight: 800, fontFamily: FONT_MONO,
            }, 'scope.py'),

            // Red Out-of-Scope Packet (Deflected!)
            e('g', { transform: `translate(${redDeflectX}, ${54 + redBounceY})` },
              e('rect', { x: -46, y: -16, width: 102, height: 30, rx: 8, fill: PAL.CRIMSON }),
              e('text', { x: 5, y: 4, textAnchor: 'middle', fill: '#FFF', fontSize: 13, fontWeight: 700, fontFamily: FONT_MONO }, 'evil.org')
            ),
            // Green In-Scope Packet (Passes!)
            e('g', { transform: `translate(${greenPassX}, 148)` },
              e('rect', { x: -54, y: -16, width: 120, height: 30, rx: 8, fill: PAL.EMERALD }),
              e('text', { x: 6, y: 4, textAnchor: 'middle', fill: '#FFF', fontSize: 13, fontWeight: 700, fontFamily: FONT_MONO }, '*.target.com')
            )
          ),
          e('div', {
            className: 'mono',
            style: {
              marginTop: 12, padding: '12px 14px', borderRadius: 12,
              background: '#F4F1EA', fontSize: 16, fontWeight: 700, color: PAL.INK_SEC,
            },
          }, 'BLOCKED: 10.0.0.1, evil.org | ALLOWED: *.target.com')
        )
      )
    );
  }

  // STATION 7 (45–53s): Tilted 2.5D Terminal Install + Before vs After
  function Station7InstallCompare({ t }) {
    const cmd1 = '/plugin marketplace add elementalsouls/Claude-BugHunter';
    const cmd2 = '/plugin install bughunter@elementalsouls';
    const chars1 = Math.floor(clamp((t - 45.2) * 32, 0, cmd1.length));
    const chars2 = Math.floor(clamp((t - 47.2) * 32, 0, cmd2.length));

    return e(StationShell, { station: STATIONS[6] },
      e('div', {
        style: {
          fontSize: 72, fontWeight: 900, letterSpacing: -2.4, lineHeight: 1.04,
          color: PAL.INK, textAlign: 'center', marginBottom: 14,
        },
      }, 'One-Command Install'),
      e('div', {
        style: { fontSize: 26, fontWeight: 600, color: PAL.INK_SEC, textAlign: 'center', marginBottom: 32 },
      }, 'Drop it straight into Claude Code in seconds.'),

      // Tilted 2.5D Terminal Window
      e('div', {
        className: 'device-screen',
        style: {
          width: '100%', padding: '26px 30px', borderRadius: 26, marginBottom: 30,
          transform: 'rotateX(6deg) rotateY(-5deg) translateZ(20px)',
        },
      },
        e('div', { style: { display: 'flex', gap: 8, marginBottom: 18 } },
          e('span', { style: { width: 12, height: 12, borderRadius: '50%', background: '#EF4444' } }),
          e('span', { style: { width: 12, height: 12, borderRadius: '50%', background: '#F59E0B' } }),
          e('span', { style: { width: 12, height: 12, borderRadius: '50%', background: '#10B981' } })
        ),
        e('div', { className: 'mono', style: { fontSize: 21, color: '#38BDF8', marginBottom: 12, lineHeight: 1.5 } },
          `> ${cmd1.slice(0, chars1)}`
        ),
        e('div', { className: 'mono', style: { fontSize: 21, color: '#34D399', marginBottom: 14, lineHeight: 1.5 } },
          chars2 > 0 ? `> ${cmd2.slice(0, chars2)}` : ''
        ),
        t > 48.8 && e('div', {
          className: 'mono',
          style: { fontSize: 18, color: '#A7F3D0', paddingTop: 10, borderTop: '1px solid rgba(255,255,255,0.1)' },
        }, '[READY] 85+ skills & 15+ commands active in Claude Code.')
      ),

      // Before vs After Comparison
      e('div', { style: { display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 22, width: '100%' } },
        e('div', {
          className: 'editorial-card',
          style: { padding: '24px 24px', borderRadius: 24, borderTop: `6px solid ${PAL.CRIMSON}` },
        },
          e('div', { className: 'mono', style: { fontSize: 16, fontWeight: 800, color: PAL.CRIMSON, marginBottom: 8 } }, 'BEFORE'),
          e('div', { style: { fontSize: 28, fontWeight: 900, color: PAL.INK, marginBottom: 8 } }, 'Blind Vibe Deploy'),
          e('div', { style: { fontSize: 19, fontWeight: 600, color: PAL.INK_SEC, lineHeight: 1.4 } },
            'Unchecked IDOR, leaked keys, and silent auth bypasses in prod.'
          )
        ),
        e('div', {
          className: 'editorial-card',
          style: { padding: '24px 24px', borderRadius: 24, borderTop: `6px solid ${PAL.EMERALD}` },
        },
          e('div', { className: 'mono', style: { fontSize: 16, fontWeight: 800, color: PAL.EMERALD, marginBottom: 8 } }, 'AFTER'),
          e('div', { style: { fontSize: 28, fontWeight: 900, color: PAL.INK, marginBottom: 8 } }, 'Verified & Hardened'),
          e('div', { style: { fontSize: 19, fontWeight: 600, color: PAL.INK_SEC, lineHeight: 1.4 } },
            'Autonomous recon, PoC validation, and scoped guardrails before push.'
          )
        )
      )
    );
  }

  // STATION 8 (53–60s): Heroic Pull-Back CTA
  function Station8HeroCTA({ t }) {
    const pop = easeOutBack(iLerp(53.4, 54.4, t));

    return e(StationShell, { station: STATIONS[7] },
      e('div', {
        style: {
          display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 22,
          marginBottom: 24,
        },
      },
        e(ExpressiveDeveloperSVG, { t, pose: 'celebrate', mood: 'happy', scale: 0.98 }),
        e(BugHunterBotSVG, { t, scale: 1.15, firing: false })
      ),

      e('div', {
        style: {
          fontSize: 88, fontWeight: 900, letterSpacing: -3.2, lineHeight: 0.98,
          color: PAL.INK, textAlign: 'center', marginBottom: 18,
          display: 'flex', alignItems: 'center', justifyContent: 'center', flexWrap: 'wrap',
        },
      },
        e('span', null, 'HUNT'),
        e(InlinePadlock3D, { size: 84, locked: true, pulse: t * 2.4 }),
        e('span', { style: { color: PAL.EMERALD } }, 'BEFORE'),
        e('span', { style: { width: '100%' } }, 'THEY DO')
      ),

      e('div', {
        style: { fontSize: 28, fontWeight: 600, color: PAL.INK_SEC, textAlign: 'center', marginBottom: 34 },
      }, 'Open-source. Autonomous. Built for Claude Code.'),

      // CTA Pill
      e('div', {
        className: 'editorial-card',
        style: {
          padding: '24px 36px', borderRadius: 26,
          background: PAL.INK, color: '#FFFFFF',
          display: 'flex', alignItems: 'center', gap: 18,
          transform: `scale(${pop})`,
          boxShadow: '0 26px 56px rgba(18, 21, 30, 0.26)',
        },
      },
        e(InlineFacetedStar3D, { size: 48, t }),
        e('div', null,
          e('div', { style: { fontSize: 16, fontWeight: 700, color: PAL.ORANGE, letterSpacing: 1.2 } }, 'STAR ON GITHUB'),
          e('div', { className: 'mono', style: { fontSize: 24, fontWeight: 800, color: '#FFFFFF' } },
            'github.com/elementalsouls/Claude-BugHunter'
          )
        )
      )
    );
  }

  // ---------------------------------------------------------------------------
  // 8. FOREGROUND PARALLAX LAYER (Z = +65)
  // ---------------------------------------------------------------------------
  function ForegroundParallax({ t }) {
    const callouts = [
      { x: 1900, y: 310,  text: '0-DAY RISK',    col: PAL.CRIMSON },
      { x: 3180, y: 340,  text: '30K STARS',     col: PAL.ORANGE },
      { x: 4380, y: 320,  text: '681 PATTERNS',  col: PAL.VIOLET },
      { x: 5640, y: 340,  text: 'CVSS 7.5',      col: PAL.ORANGE },
      { x: 6880, y: 320,  text: 'DETERMINISTIC', col: PAL.VIOLET },
      { x: 8140, y: 330,  text: '1-CMD INSTALL', col: PAL.EMERALD },
      { x: 9380, y: 330,  text: 'SHIP SAFE',     col: PAL.EMERALD },
    ];

    return e('div', {
      className: 'layer-3d',
      style: { transform: 'translateZ(65px)' },
    },
      callouts.map((c, i) =>
        e('div', {
          key: i,
          className: 'editorial-pill mono',
          style: {
            position: 'absolute',
            left: c.x,
            top: c.y + Math.sin(t * 1.8 + i) * 10,
            padding: '8px 18px',
            borderRadius: 999,
            fontSize: 16,
            fontWeight: 800,
            color: c.col,
          },
        }, c.text)
      )
    );
  }

  // ---------------------------------------------------------------------------
  // 9. MAIN STAGE + HUD + CAPTION PILL
  // ---------------------------------------------------------------------------
  function BugHunterStage({ t }) {
    const cam = sampleCamera(t);
    const segIdx = clamp(Math.floor(t / 5.0), 0, VO_LINES.length - 1);
    const progressPct = (t / TOTAL_DUR) * 100;

    return e('div', {
      className: 'stage-viewport',
      style: {
        background: `linear-gradient(165deg, ${PAL.CREAM_TOP} 0%, ${PAL.CREAM_MID} 55%, ${PAL.CREAM_BOT} 100%)`,
      },
    },
      // Warm directional sunlight ambient glow
      e('div', {
        style: {
          position: 'absolute', inset: 0, pointerEvents: 'none',
          background: 'radial-gradient(circle at 22% 14%, rgba(255, 214, 153, 0.34), transparent 52%)',
        },
      }),

      // Single Continuous 2.5D World Camera Rig (pivots cleanly around viewport center 540, 960)
      e('div', {
        className: 'world-3d',
        style: {
          transform: `translate3d(540px, 960px, 0) rotateX(${cam.rx.toFixed(3)}deg) rotateY(${cam.ry.toFixed(3)}deg) rotateZ(${cam.rz.toFixed(3)}deg) translate3d(${(-540 - cam.x).toFixed(2)}px, ${(-960 - cam.y).toFixed(2)}px, ${cam.z.toFixed(2)}px)`,
        },
      },
        e(WorldBackdrop, { t }),
        e(Station1VibeTrap, { t }),
        e(Station2SilentFlaws, { t }),
        e(Station3BugHunterStars, { t }),
        e(Station4Arsenal, { t }),
        e(Station5ReconHunt, { t }),
        e(Station6ValidateScope, { t }),
        e(Station7InstallCompare, { t }),
        e(Station8HeroCTA, { t }),
        e(ForegroundParallax, { t })
      ),

      // Clean Top Progress Bar (zero HUD badges or timer overlays)
      e('div', {
        style: {
          position: 'absolute', top: 0, left: 0, right: 0, height: 5,
          background: 'rgba(18, 21, 30, 0.06)',
        },
      },
        e('div', {
          style: {
            width: `${progressPct.toFixed(2)}%`, height: '100%',
            background: t < 10 ? PAL.CRIMSON : `linear-gradient(90deg, ${PAL.ORANGE}, ${PAL.VIOLET}, ${PAL.EMERALD})`,
          },
        })
      ),

      // Screen-Space Bottom Frosted Caption Pill
      e('div', {
        className: 'editorial-pill',
        style: {
          position: 'absolute', left: 72, right: 72, bottom: 76,
          padding: '24px 34px', borderRadius: 24, textAlign: 'center',
          fontSize: 29, fontWeight: 700, lineHeight: 1.35, color: PAL.INK,
        },
      }, VO_LINES[segIdx])
    );
  }

  // ---------------------------------------------------------------------------
  // 10. PLAYER & DETERMINISTIC RENDER HOOK
  // ---------------------------------------------------------------------------
  function BugHunterPlayer() {
    const params = useMemo(() => new URLSearchParams(window.location.search), []);
    const isRenderMode = params.get('render') === '1';
    const initialT = parseFloat(params.get('t') || '0') || 0;

    const [time, setTime] = useState(initialT);
    const [playing, setPlaying] = useState(false);
    const [scale, setScale] = useState(1);
    const audioRef = useRef(null);

    useEffect(() => {
      window.setRenderTime = (tVal) => {
        setPlaying(false);
        if (audioRef.current) audioRef.current.pause();
        ReactDOM.flushSync(() => {
          setTime(clamp(Number(tVal) || 0, 0, TOTAL_DUR));
        });
      };
    }, []);

    useEffect(() => {
      if (isRenderMode) { setScale(1); return; }
      const updateScale = () => {
        const s = Math.min((window.innerWidth - 24) / W, (window.innerHeight - 96) / H, 1);
        setScale(Math.max(0.25, s));
      };
      updateScale();
      window.addEventListener('resize', updateScale);
      return () => window.removeEventListener('resize', updateScale);
    }, [isRenderMode]);

    useEffect(() => {
      if (!playing || isRenderMode) return;
      let rafId = 0;
      let last = performance.now();
      const tick = (now) => {
        const dt = (now - last) / 1000;
        last = now;
        const a = audioRef.current;
        if (a && !a.paused && !a.ended && a.readyState >= 2) {
          setTime(a.currentTime >= TOTAL_DUR ? 0 : a.currentTime);
        } else {
          setTime(prev => (prev + dt >= TOTAL_DUR ? 0 : prev + dt));
        }
        rafId = requestAnimationFrame(tick);
      };
      rafId = requestAnimationFrame(tick);
      return () => cancelAnimationFrame(rafId);
    }, [playing, isRenderMode]);

    const togglePlay = () => {
      const a = audioRef.current;
      if (!playing) {
        const startT = time >= TOTAL_DUR - 0.1 ? 0 : time;
        if (startT !== time) setTime(startT);
        if (a) {
          a.muted = false;
          a.volume = 1.0;
          a.currentTime = startT;
          a.play().catch(() => {});
        }
        setPlaying(true);
      } else {
        if (a) a.pause();
        setPlaying(false);
      }
    };

    if (isRenderMode) {
      return e('div', { className: 'stage-shell' }, e(BugHunterStage, { t: time }));
    }

    return e('div', { style: { display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '14px 0 28px' } },
      e('audio', {
        ref: audioRef,
        src: 'bughunter_audio.m4a?v=4',
        preload: 'auto',
        loop: false,
        onEnded: () => setPlaying(false),
      }),
      e('div', {
        className: 'stage-shell',
        style: {
          transform: `scale(${scale})`,
          marginBottom: -(H * (1 - scale)) + 16,
          borderRadius: 24,
          boxShadow: '0 24px 80px rgba(18, 22, 34, 0.25)',
        },
      }, e(BugHunterStage, { t: time })),

      // Interactive Controls Bar
      e('div', {
        className: 'editorial-pill',
        style: {
          display: 'flex', alignItems: 'center', gap: 14, padding: '12px 20px',
          borderRadius: 16, width: Math.max(360, W * scale),
        },
      },
        e('button', {
          onClick: togglePlay,
          style: {
            padding: '8px 18px', borderRadius: 10, border: 'none', cursor: 'pointer',
            background: PAL.INK, color: '#FFFFFF', fontWeight: 800, fontSize: 14,
          },
        }, playing ? 'PAUSE' : 'PLAY + AUDIO'),
        e('button', {
          onClick: () => {
            setPlaying(false);
            setTime(0);
            if (audioRef.current) { audioRef.current.pause(); audioRef.current.currentTime = 0; }
          },
          style: {
            padding: '8px 14px', borderRadius: 10, border: `1px solid ${PAL.BORDER}`,
            background: 'transparent', color: PAL.INK, fontWeight: 700, fontSize: 14, cursor: 'pointer',
          },
        }, 'RESET'),
        e('input', {
          type: 'range', min: 0, max: TOTAL_DUR, step: 0.05, value: time,
          onChange: (ev) => {
            const nt = parseFloat(ev.target.value);
            setPlaying(false);
            setTime(nt);
            if (audioRef.current) { audioRef.current.pause(); audioRef.current.currentTime = nt; }
          },
          style: { flex: 1, accentColor: PAL.ORANGE, cursor: 'pointer' },
        }),
        e('span', { className: 'mono tabular', style: { fontSize: 13, color: PAL.INK_SEC, minWidth: 74, textAlign: 'right' } },
          `${time.toFixed(1)}s`
        )
      )
    );
  }

  const rootEl = document.getElementById('root');
  if (rootEl) {
    const root = ReactDOM.createRoot(rootEl);
    root.render(e(BugHunterPlayer));
  }
})();
