/**
 * =============================================================================
 * NOVA by Bridgeye (runnova.ai) — Bespoke 2D Motion Graphics Visual Engine
 * =============================================================================
 * Target: 1080x1920 Portrait | 60.0s (1800 frames @ 30fps)
 * Theme:  Architectural Ivory Drafting Studio (#FAF7F0 / #F3EDE2)
 * Ink:    #0F172A | Slate: #475569 | Amber: #EA580C -> #F58A2C | Emerald: #059669
 *
 * Staging Rules:
 * - Upright, centered After Effects composition in 1080x1920 (no crooked tilts)
 * - >= 76px safe margins on all settled scenes, scale clamped <= 1.05x
 * - Unobstructed real product screenshots (nova_hero, nova_features, nova_cli, nova_pricing)
 * - Continuous spring/cubic + secondary living motion on every frame
 * - Zero emojis; crisp custom SVG + DOM motion rigs
 * =============================================================================
 */
'use strict';

(function () {
  const e = React.createElement;
  const { useState, useEffect, useRef, useMemo } = React;

  const W = 1080;
  const H = 1920;
  const TOTAL_DUR = 60.0;

  const PAL = {
    IVORY:       '#FAF7F0',
    CREAM:       '#F3EDE2',
    CARD:        '#FFFFFF',
    INK:         '#0F172A',
    SLATE:       '#475569',
    MUTED:       '#64748B',
    AMBER:       '#EA580C',
    AMBER_WARM:  '#F58A2C',
    AMBER_SOFT:  'rgba(234, 88, 12, 0.11)',
    EMERALD:     '#059669',
    EMERALD_LT:  'rgba(5, 150, 105, 0.12)',
    BORDER:      'rgba(15, 23, 42, 0.12)',
    GRID_MINOR:  'rgba(15, 23, 42, 0.048)',
    GRID_MAJOR:  'rgba(15, 23, 42, 0.095)',
  };

  const FONT_SERIF = '"Instrument Serif", Georgia, serif';
  const FONT_SANS  = '"Plus Jakarta Sans", -apple-system, sans-serif';
  const FONT_MONO  = '"JetBrains Mono", Menlo, monospace';

  const VO_BEATS = [
    { start: 0.0,  end: 5.0,  text: 'Most AI builders stop at a preview. NOVA ships the real thing.' },
    { start: 5.0,  end: 10.0, text: 'Launched on Product Hunt, NOVA turns plain English into full-stack apps.' },
    { start: 10.0, end: 15.0, text: 'Route across one hundred sixty AI models from a single prompt.' },
    { start: 15.0, end: 20.0, text: 'Watch code stream in split view, tested live before you ship.' },
    { start: 20.0, end: 25.0, text: 'Hit Make Live for instant hosting and custom HTTPS.' },
    { start: 25.0, end: 30.0, text: 'Built-in SEO and GEO scan metadata so search engines cite you.' },
    { start: 30.0, end: 35.0, text: 'Track your AI visibility score and apply one-click fixes.' },
    { start: 35.0, end: 40.0, text: 'Rewind any snapshot in milliseconds, or edit live with your team.' },
    { start: 40.0, end: 45.0, text: 'Run nova pull in your terminal, edit locally, then nova push live.' },
    { start: 45.0, end: 50.0, text: 'Plug Claude Code, Cursor, and VS Code into NOVA MCP.' },
    { start: 50.0, end: 55.0, text: 'Start free with forty daily credits and zero surprise overages.' },
    { start: 55.0, end: 60.0, text: 'Go beyond the preview. Build and rank today at runnova.ai.' },
  ];

  // Safe upright camera stations (gentle drift, zoom clamped <= 1.035x so >= 76px margins stay safe)
  const CAMERA_STATIONS = [
    { t: 0.0,  x:   0, y:   0, z: 1.00 },
    { t: 5.0,  x:  16, y: -10, z: 1.02 },
    { t: 10.0, x: -16, y:  10, z: 1.01 },
    { t: 15.0, x:  14, y:   8, z: 1.025 },
    { t: 20.0, x: -14, y: -10, z: 1.015 },
    { t: 25.0, x:  16, y:  -8, z: 1.025 },
    { t: 30.0, x: -12, y:  10, z: 1.01 },
    { t: 35.0, x:  12, y:  12, z: 1.02 },
    { t: 40.0, x: -16, y:  -8, z: 1.025 },
    { t: 45.0, x:  14, y:  -8, z: 1.015 },
    { t: 50.0, x: -10, y:   8, z: 1.02 },
    { t: 55.0, x:   0, y:   0, z: 1.015 },
    { t: 60.0, x:   0, y:   0, z: 1.00 },
  ];

  // ---------------------------------------------------------------------------
  // MATH & MOTION PRIMITIVES
  // ---------------------------------------------------------------------------
  const clamp = (v, a = 0, b = 1) => Math.max(a, Math.min(b, v));
  const lerp = (a, b, t) => a + (b - a) * t;
  const invLerp = (a, b, v) => clamp((v - a) / (b - a || 1), 0, 1);

  const easeOutCubic = (x) => 1 - Math.pow(1 - clamp(x), 3);
  const easeOutQuint = (x) => 1 - Math.pow(1 - clamp(x), 5);
  const easeInOutCubic = (x) => {
    const t = clamp(x);
    return t < 0.5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;
  };
  const spring = (x, damp = 6.2, freq = 10.8) => {
    const t = clamp(x);
    if (t <= 0) return 0;
    if (t >= 1) return 1;
    return 1 - Math.exp(-damp * t) * Math.cos(freq * t);
  };

  function getCameraState(t) {
    let i = 0;
    while (i < CAMERA_STATIONS.length - 2 && t >= CAMERA_STATIONS[i + 1].t) i++;
    const a = CAMERA_STATIONS[i];
    const b = CAMERA_STATIONS[i + 1];
    const transStart = Math.max(a.t, b.t - 0.65);
    const u = easeInOutCubic(invLerp(transStart, b.t, t));
    // 96 BPM Hip-Hop / Synthwave beat pulse & left-right 2.5D parallax sway
    const beatSec = 60.0 / 96.0;
    const beatPhase = (t % beatSec) / beatSec;
    const beatKick = Math.exp(-beatPhase * 5.8) * 0.012;
    const lrSway = Math.sin(t * Math.PI / (beatSec * 2)) * 12;
    const x = lerp(a.x, b.x, u) + lrSway;
    const y = lerp(a.y, b.y, u) + Math.cos(t * 0.9) * 4;
    const z = clamp(lerp(a.z, b.z, u) + beatKick, 1.0, 1.038);
    const dt = 0.04;
    const u2 = easeInOutCubic(invLerp(transStart, b.t, clamp(t + dt, 0, TOTAL_DUR)));
    const vx = Math.abs(lerp(a.x, b.x, u2) - lerp(a.x, b.x, u)) / dt;
    const vy = Math.abs(lerp(a.y, b.y, u2) - lerp(a.y, b.y, u)) / dt;
    const speed = Math.hypot(vx, vy);
    const blurPx = clamp((speed - 14) * 0.045, 0, 2.8);
    return { x, y, z, blurPx };
  }

  function beatWindow(t, start, end) {
    if (t < start - 0.35 || t > end + 0.35) return null;
    const enter = start === 0 ? 1 : easeInOutCubic(invLerp(start - 0.16, start + 0.36, t));
    const exit = end >= TOTAL_DUR ? 0 : easeInOutCubic(invLerp(end - 0.32, end + 0.18, t));
    const op = clamp(Math.min(enter * 1.45, (1 - exit) * 1.45), 0, 1);
    if (op <= 0.005) return null;
    const dir = Math.round(start / 5) % 2 === 0 ? 1 : -1;
    const uIn = easeOutQuint(invLerp(start - 0.14, start + 0.48, t));
    const slideInX = start === 0 ? 0 : (1 - uIn) * 68 * dir;
    const slideOutX = end >= TOTAL_DUR ? 0 : exit * -54 * dir;
    const rotY = (start === 0 ? 0 : (1 - uIn) * 5.5 * dir) + (end >= TOTAL_DUR ? 0 : exit * -4.5 * dir);
    const slideIn = start === 0 ? 0 : (1 - uIn) * 26;
    const slideOut = end >= TOTAL_DUR ? 0 : exit * -20;
    const scaleIn = start === 0 ? 1 : lerp(0.97, 1.0, easeOutCubic(invLerp(start - 0.14, start + 0.45, t)));
    return {
      op,
      x: slideInX + slideOutX,
      rotY,
      y: slideIn + slideOut,
      scale: scaleIn,
      localT: Math.max(0, t - start),
    };
  }

  function sceneShellStyle(win) {
    return {
      position: 'absolute',
      inset: 0,
      padding: '82px 76px 176px',
      display: 'flex',
      flexDirection: 'column',
      justifyContent: 'space-between',
      opacity: win.op,
      transform: `perspective(1600px) translate3d(${win.x.toFixed(1)}px, ${win.y.toFixed(1)}px, 0) rotateY(${win.rotY.toFixed(2)}deg) scale(${win.scale.toFixed(4)})`,
      transformOrigin: '50% 48%',
    };
  }

  // ---------------------------------------------------------------------------
  // SHARED BESPOKE COMPONENTS & RIGS
  // ---------------------------------------------------------------------------

  // Architectural Ivory Drafting Grid with subtle parallax drift & coordinate ticks
  function DraftingGridBg({ t, camX, camY }) {
    const ox = ((-camX * 0.55) % 192 + 192) % 192;
    const oy = ((-camY * 0.55 + t * 8) % 192 + 192) % 192;
    const dashPulse = (t * 28) % 400;

    return e('div', {
      style: {
        position: 'absolute',
        inset: 0,
        pointerEvents: 'none',
        overflow: 'hidden',
      }
    },
      e('svg', {
        width: W,
        height: H,
        viewBox: `0 0 ${W} ${H}`,
        style: { position: 'absolute', inset: 0 },
      },
        e('defs', null,
          e('pattern', {
            id: 'nova-grid-minor',
            width: 48, height: 48,
            patternUnits: 'userSpaceOnUse',
            patternTransform: `translate(${ox.toFixed(1)} ${oy.toFixed(1)})`,
          },
            e('path', {
              d: 'M 48 0 L 0 0 0 48',
              fill: 'none',
              stroke: PAL.GRID_MINOR,
              strokeWidth: 1,
            })
          ),
          e('pattern', {
            id: 'nova-grid-major',
            width: 192, height: 192,
            patternUnits: 'userSpaceOnUse',
            patternTransform: `translate(${ox.toFixed(1)} ${oy.toFixed(1)})`,
          },
            e('path', {
              d: 'M 192 0 L 0 0 0 192',
              fill: 'none',
              stroke: PAL.GRID_MAJOR,
              strokeWidth: 1.25,
            }),
            e('path', {
              d: 'M -5 0 L 5 0 M 0 -5 L 0 5',
              fill: 'none',
              stroke: 'rgba(234, 88, 12, 0.24)',
              strokeWidth: 1.5,
            })
          )
        ),
        e('rect', { width: W, height: H, fill: 'url(#nova-grid-minor)' }),
        e('rect', { width: W, height: H, fill: 'url(#nova-grid-major)' }),
        // Subtle architectural framing hairlines (at 44px margin, well outside 76px content safe zone)
        e('rect', {
          x: 42, y: 42, width: W - 84, height: H - 84, rx: 28,
          fill: 'none',
          stroke: 'rgba(15, 23, 42, 0.075)',
          strokeWidth: 1.25,
        }),
        // Traveling amber blueprint trace along top/bottom frame border
        e('path', {
          d: `M 76 42 H ${W - 76}`,
          fill: 'none',
          stroke: PAL.AMBER,
          strokeWidth: 2,
          strokeOpacity: 0.28,
          strokeDasharray: '120 880',
          strokeDashoffset: -dashPulse,
        })
      )
    );
  }

  // Top Header Strip (consistent architectural eyebrow across all 12 scenes)
  function SceneHeader({ indexStr, tag, rightTag, accent = PAL.AMBER }) {
    return e('div', {
      style: {
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'space-between',
        width: '100%',
      }
    },
      e('div', {
        className: 'mono',
        style: {
          display: 'inline-flex',
          alignItems: 'center',
          gap: 10,
          padding: '8px 16px',
          borderRadius: 999,
          background: '#FFFFFF',
          border: `1.5px solid ${PAL.BORDER}`,
          boxShadow: '0 4px 12px rgba(15, 23, 42, 0.04)',
          fontSize: 13,
          fontWeight: 700,
          color: PAL.INK,
          letterSpacing: '0.06em',
        }
      },
        e('span', { style: { width: 8, height: 8, borderRadius: '50%', background: accent } }),
        `${indexStr} · ${tag}`
      ),
      rightTag && e('div', {
        className: 'mono',
        style: {
          padding: '8px 15px',
          borderRadius: 999,
          background: accent === PAL.EMERALD ? PAL.EMERALD_LT : PAL.AMBER_SOFT,
          color: accent,
          fontSize: 13,
          fontWeight: 700,
          letterSpacing: '0.03em',
        }
      }, rightTag)
    );
  }

  // Unobstructed Light-Editorial Browser Frame for Real Product Screenshots
  function ScreenshotFrame({ src, urlLabel, badgeText, badgeColor = PAL.AMBER, t = 0, maxH = 540, style = {} }) {
    const floatY = Math.sin(t * 2.1) * 2.5;
    return e('div', {
      className: 'editorial-card',
      style: {
        borderRadius: 22,
        overflow: 'hidden',
        width: '100%',
        transform: `translate3d(0, ${floatY.toFixed(1)}px, 0)`,
        ...style,
      }
    },
      // Browser Chrome Header
      e('div', {
        style: {
          height: 44,
          background: '#F7F3EA',
          borderBottom: `1px solid ${PAL.BORDER}`,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '0 18px',
        }
      },
        e('div', { style: { display: 'flex', alignItems: 'center', gap: 7 } },
          e('span', { style: { width: 10, height: 10, borderRadius: '50%', background: '#E2D9C8' } }),
          e('span', { style: { width: 10, height: 10, borderRadius: '50%', background: '#E2D9C8' } }),
          e('span', { style: { width: 10, height: 10, borderRadius: '50%', background: '#E2D9C8' } })
        ),
        e('div', {
          className: 'mono',
          style: {
            fontSize: 12.5,
            fontWeight: 600,
            color: PAL.SLATE,
            background: '#FFFFFF',
            border: `1px solid ${PAL.BORDER}`,
            borderRadius: 8,
            padding: '4px 14px',
          }
        }, urlLabel),
        e('div', {
          className: 'mono',
          style: {
            fontSize: 11.5,
            fontWeight: 700,
            color: badgeColor,
            background: badgeColor === PAL.EMERALD ? PAL.EMERALD_LT : PAL.AMBER_SOFT,
            padding: '4px 10px',
            borderRadius: 999,
          }
        }, badgeText)
      ),
      // Crisp 100% Unobstructed Screenshot Container
      e('div', {
        style: {
          width: '100%',
          background: '#FFFFFF',
          lineHeight: 0,
        }
      },
        e('img', {
          src,
          alt: urlLabel,
          style: {
            width: '100%',
            height: 'auto',
            maxHeight: maxH,
            objectFit: 'contain',
            display: 'block',
          }
        })
      )
    );
  }

  // Tactile Pointer Cursor Rig with Click Ripple Ring (0 -> 44px)
  function PointerCursor({ x, y, clickT = -1, t, color = PAL.INK }) {
    const dt = clickT >= 0 ? t - clickT : -1;
    const isClicking = dt >= 0 && dt <= 0.45;
    const pressScale = isClicking ? lerp(0.84, 1.0, spring(dt / 0.25)) : 1.0;
    const rippleP = dt >= 0 && dt <= 0.55 ? easeOutCubic(dt / 0.55) : 0;
    const rippleOp = dt >= 0 && dt <= 0.55 ? (1 - rippleP) * 0.85 : 0;

    return e('div', {
      style: {
        position: 'absolute',
        left: x,
        top: y,
        pointerEvents: 'none',
        zIndex: 60,
        transform: `translate(-4px, -4px) scale(${pressScale.toFixed(3)})`,
      }
    },
      rippleOp > 0.01 && e('div', {
        style: {
          position: 'absolute',
          left: 4 - rippleP * 24,
          top: 4 - rippleP * 24,
          width: 8 + rippleP * 48,
          height: 8 + rippleP * 48,
          borderRadius: '50%',
          border: `2.5px solid ${PAL.AMBER}`,
          opacity: rippleOp,
        }
      }),
      e('svg', { width: 32, height: 34, viewBox: '0 0 32 34', style: { filter: 'drop-shadow(0 6px 10px rgba(15,23,42,0.22))' } },
        e('path', {
          d: 'M4 3 L26 15 L15 18 L11 29 Z',
          fill: color,
          stroke: '#FFFFFF',
          strokeWidth: 2.2,
          strokeLinejoin: 'round',
        })
      )
    );
  }

  // Multi-layered 2.5D Builder / Architect Character Rig (Zero Emojis)
  function ArchitectCharacterRig({ t, lt, clickAt }) {
    const breathY = Math.sin(t * 2.4) * 3.2;
    const headTilt = Math.sin(t * 1.8) * 1.4;
    const isTyping = lt < clickAt;
    const typingOsc = isTyping ? Math.sin(t * 16.0) * 6.5 : 0;
    const armAngle = isTyping
      ? -8 + typingOsc
      : lerp(-8, -22, easeOutCubic(invLerp(clickAt, clickAt + 0.45, lt))) + Math.sin(t * 2.6) * 2.0;

    return e('div', {
      style: {
        width: 172,
        height: 178,
        flexShrink: 0,
        position: 'relative',
        transform: `perspective(900px) translateZ(18px) translate3d(0, ${(breathY * 0.45).toFixed(2)}px, 0)`,
        transformStyle: 'preserve-3d',
      }
    },
      e('svg', {
        width: 172,
        height: 178,
        viewBox: '0 0 180 186',
        style: { overflow: 'visible', filter: 'drop-shadow(0 14px 24px rgba(15, 23, 42, 0.10))' }
      },
        // Ground contact shadow
        e('ellipse', { cx: 88, cy: 174, rx: 52, ry: 8, fill: 'rgba(15, 23, 42, 0.11)' }),

        // Rounded Slate Torso (#0F172A)
        e('path', {
          d: 'M42 168 C42 124 58 106 88 106 C118 106 134 124 134 168 Z',
          fill: PAL.INK,
        }),
        // Subtle architectural lapel / chest panel
        e('path', {
          d: 'M58 168 L68 122 H108 L118 168 Z',
          fill: '#1E293B',
        }),
        // Warm Amber Collar Accent (#EA580C)
        e('path', {
          d: 'M71 106 L88 130 L105 106 L96 102 L88 114 L80 102 Z',
          fill: PAL.AMBER,
        }),
        e('circle', { cx: 88, cy: 141, r: 4, fill: PAL.AMBER_WARM }),

        // Articulated Head with Breathing Bob
        e('g', {
          transform: `translate(0, ${breathY.toFixed(2)}) rotate(${headTilt.toFixed(2)} 88 74)`,
        },
          // Neck
          e('rect', { x: 78, y: 92, width: 20, height: 18, rx: 8, fill: '#E7BF9E' }),
          // Ears
          e('circle', { cx: 56, cy: 70, r: 7, fill: '#E7BF9E' }),
          e('circle', { cx: 120, cy: 70, r: 7, fill: '#E7BF9E' }),
          // Head shape
          e('rect', { x: 58, y: 36, width: 60, height: 64, rx: 28, fill: '#F4D3B6' }),
          // Hair cap
          e('path', {
            d: 'M57 62 C57 38 72 28 90 28 C108 28 120 40 120 58 C111 47 98 44 82 47 C70 49 62 54 57 62 Z',
            fill: PAL.INK,
          }),
          // Amber rim highlight on hair
          e('path', {
            d: 'M72 34 C84 30 98 31 108 38',
            fill: 'none', stroke: PAL.AMBER_WARM, strokeWidth: 2.5, strokeLinecap: 'round', strokeOpacity: 0.75,
          }),
          // Glasses Rim
          e('g', { stroke: PAL.INK, strokeWidth: 2.8, fill: 'rgba(255, 255, 255, 0.32)' },
            e('rect', { x: 64, y: 58, width: 20, height: 15, rx: 5 }),
            e('rect', { x: 92, y: 58, width: 20, height: 15, rx: 5 }),
            e('path', { d: 'M84 65 H92', fill: 'none' }),
            e('path', { d: 'M58 64 H64 M112 64 H118', fill: 'none', strokeWidth: 2.2 })
          ),
          // Eyes
          e('circle', { cx: 74, cy: 66, r: 2.5, fill: PAL.INK }),
          e('circle', { cx: 102, cy: 66, r: 2.5, fill: PAL.INK }),
          // Confident subtle smile
          e('path', {
            d: 'M81 82 Q88 87 95 82',
            fill: 'none', stroke: PAL.INK, strokeWidth: 2.4, strokeLinecap: 'round',
          })
        ),

        // Animated Typing / Pointing Forearm Rig
        e('g', {
          transform: `translate(124, 128) rotate(${armAngle.toFixed(2)})`,
        },
          // Sleeve
          e('rect', { x: -8, y: -10, width: 42, height: 18, rx: 9, fill: PAL.INK }),
          // Amber cuff
          e('rect', { x: 26, y: -10, width: 8, height: 18, rx: 3, fill: PAL.AMBER }),
          // Hand / stylus pointer
          e('circle', { cx: 40, cy: -1, r: 8, fill: '#F4D3B6' }),
          e('path', {
            d: 'M44 -3 L56 -8',
            stroke: PAL.AMBER, strokeWidth: 3.5, strokeLinecap: 'round',
          })
        )
      )
    );
  }

  // ---------------------------------------------------------------------------
  // SCENE 01 (0.0 - 5.0s): Preview vs. Real Ship
  // ---------------------------------------------------------------------------
  function Scene01({ t }) {
    const win = beatWindow(t, 0.0, 5.0);
    if (!win) return null;
    const lt = win.localT;

    const promptStr = 'Build a full-stack SaaS with auth & billing';
    const typedCount = Math.floor(clamp(invLerp(0.15, 1.45, lt)) * promptStr.length);
    const typedText = promptStr.slice(0, typedCount);

    const clickAt = 1.65;
    const clickDt = lt - clickAt;
    const btnSquash = (clickDt >= 0 && clickDt < 0.35)
      ? `scaleX(${lerp(1.07, 1.0, spring(clickDt / 0.35)).toFixed(3)}) scaleY(${lerp(0.92, 1.0, spring(clickDt / 0.35)).toFixed(3)})`
      : 'scale(1)';

    const cursorX = lerp(520, 618, easeInOutCubic(invLerp(0.8, 1.55, lt)));
    const cursorY = lerp(130, 86, easeInOutCubic(invLerp(0.8, 1.55, lt)));

    const heroReveal = easeOutQuint(invLerp(1.80, 2.55, lt));
    const badgeReveal = spring(invLerp(2.4, 3.2, lt));

    return e('div', { style: sceneShellStyle(win) },
      e(SceneHeader, { indexStr: '01 / 12', tag: 'NOVA BY BRIDGEYE', rightTag: 'RUNNOVA.AI' }),

      // Editorial Headline
      e('div', { style: { marginTop: 12 } },
        e('div', {
          className: 'serif',
          style: {
            fontSize: 64,
            lineHeight: 1.04,
            color: PAL.SLATE,
            letterSpacing: '-0.02em',
          }
        }, 'Most AI builders stop at a ', e('span', { style: { fontStyle: 'italic', textDecoration: 'line-through', textDecorationColor: PAL.AMBER } }, 'preview'), '.'),
        e('div', {
          style: {
            fontSize: 56,
            fontWeight: 800,
            lineHeight: 1.08,
            color: PAL.INK,
            letterSpacing: '-0.03em',
            marginTop: 8,
          }
        }, 'NOVA ships the ', e('span', { style: { color: PAL.AMBER } }, 'real thing.'))
      ),

      // 2.5D Architect Character Rig beside Interactive Prompt Composer Card
      e('div', {
        style: {
          display: 'flex',
          alignItems: 'center',
          gap: 20,
          width: '100%',
          transformStyle: 'preserve-3d',
        }
      },
        e(ArchitectCharacterRig, { t, lt, clickAt }),

        e('div', {
          className: 'editorial-card',
          style: {
            flex: 1,
            minWidth: 0,
            borderRadius: 22,
            padding: '20px 22px',
            position: 'relative',
          }
        },
          e('div', {
            className: 'mono',
            style: { fontSize: 12, fontWeight: 700, color: PAL.SLATE, letterSpacing: '0.06em', marginBottom: 10 }
          }, 'PROMPT COMPOSER · PLAIN ENGLISH'),
          e('div', {
            style: {
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              gap: 12,
              background: '#FAF7F0',
              border: `1.5px solid ${PAL.BORDER}`,
              borderRadius: 14,
              padding: '14px 16px',
            }
          },
            e('div', {
              className: 'mono',
              style: { fontSize: 15.5, fontWeight: 500, color: PAL.INK, minHeight: 24, lineHeight: 1.35 }
            },
              typedText,
              e('span', {
                style: {
                  display: 'inline-block',
                  width: 2.5,
                  height: 18,
                  background: PAL.AMBER,
                  marginLeft: 3,
                  verticalAlign: 'middle',
                  opacity: Math.sin(t * 9) > 0 ? 1 : 0.15,
                }
              })
            ),
            e('div', {
              style: {
                padding: '11px 18px',
                borderRadius: 11,
                background: lt >= clickAt ? PAL.EMERALD : `linear-gradient(135deg, ${PAL.AMBER}, ${PAL.AMBER_WARM})`,
                color: '#FFFFFF',
                fontSize: 15,
                fontWeight: 800,
                whiteSpace: 'nowrap',
                flexShrink: 0,
                transform: btnSquash,
                boxShadow: '0 8px 20px rgba(234, 88, 12, 0.25)',
              }
            }, lt >= clickAt ? 'Building...' : 'Build now')
          ),
          lt >= 0.7 && lt <= 2.3 && e(PointerCursor, { x: cursorX, y: cursorY, clickT: clickAt, t: lt })
        )
      ),

      // Unobstructed Real Screenshot Reveal
      e('div', {
        style: {
          opacity: lerp(0.28, 1.0, heroReveal),
          transform: `translate3d(0, ${((1 - heroReveal) * 26).toFixed(1)}px, 0) scale(${lerp(0.96, 1.0, heroReveal).toFixed(4)})`,
        }
      },
        e(ScreenshotFrame, {
          src: 'assets/nova_hero.png',
          urlLabel: 'runnova.ai · Full-Stack Builder',
          badgeText: 'LIVE WORKSPACE',
          badgeColor: PAL.EMERALD,
          t,
          maxH: 575,
        })
      ),

      // Bottom Status Strip
      e('div', {
        className: 'cream-card',
        style: {
          borderRadius: 16,
          padding: '16px 22px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          opacity: badgeReveal,
          transform: `translate3d(0, ${((1 - badgeReveal) * 14).toFixed(1)}px, 0)`,
        }
      },
        e('div', { className: 'mono', style: { fontSize: 14, fontWeight: 700, color: PAL.INK } }, 'INPUT: Plain English'),
        e('div', { style: { width: 1, height: 18, background: PAL.BORDER } }),
        e('div', { className: 'mono', style: { fontSize: 14, fontWeight: 700, color: PAL.AMBER } }, 'OUTPUT: Full-Stack App'),
        e('div', { style: { width: 1, height: 18, background: PAL.BORDER } }),
        e('div', { className: 'mono', style: { fontSize: 14, fontWeight: 700, color: PAL.EMERALD } }, 'SHIP: Ready')
      )
    );
  }

  // ---------------------------------------------------------------------------
  // SCENE 02 (5.0 - 10.0s): Product Hunt Nov 28 Launch & Ownership
  // ---------------------------------------------------------------------------
  function Scene02({ t }) {
    const win = beatWindow(t, 5.0, 10.0);
    if (!win) return null;
    const lt = win.localT;

    const upvotes = Math.round(lerp(0, 105, easeOutQuint(invLerp(0.15, 1.35, lt))));
    const frameReveal = easeOutQuint(invLerp(0.2, 0.9, lt));

    const pillars = [
      { title: 'Real code you own', desc: 'Clean TypeScript & React export with zero lock-in.', tag: 'OWNERSHIP' },
      { title: 'Tested first', desc: 'Automated end-to-end checks run before every deploy.', tag: 'VERIFIED' },
      { title: 'Easy to change', desc: 'Modular architecture built for humans and AI alike.', tag: 'MODULAR' },
    ];

    return e('div', { style: sceneShellStyle(win) },
      e(SceneHeader, { indexStr: '02 / 12', tag: 'PRODUCT HUNT LAUNCH', rightTag: 'NOV 28, 2026' }),

      // Product Hunt Badge + Headline
      e('div', { style: { display: 'flex', flexDirection: 'column', gap: 14 } },
        e('div', {
          className: 'editorial-card',
          style: {
            alignSelf: 'flex-start',
            borderRadius: 16,
            padding: '12px 20px',
            display: 'inline-flex',
            alignItems: 'center',
            gap: 16,
          }
        },
          e('div', {
            style: {
              width: 38, height: 38, borderRadius: 10,
              background: '#DA552F', color: '#FFFFFF',
              display: 'flex', alignItems: 'center', justifyContent: 'center',
              fontWeight: 800, fontSize: 20,
            }
          }, 'P'),
          e('div', null,
            e('div', { className: 'mono', style: { fontSize: 11.5, fontWeight: 700, color: PAL.SLATE } }, 'LAUNCHED NOV 28, 2026'),
            e('div', { style: { fontSize: 17, fontWeight: 800, color: PAL.INK } }, 'NOVA by Bridgeye')
          ),
          e('div', {
            style: {
              display: 'flex', alignItems: 'center', gap: 8,
              padding: '8px 14px', borderRadius: 10,
              background: PAL.AMBER_SOFT, color: PAL.AMBER,
              fontWeight: 800, fontSize: 18,
            },
            className: 'tabular mono',
          },
            e('svg', { width: 14, height: 14, viewBox: '0 0 14 14' },
              e('path', { d: 'M7 2 L13 11 H1 Z', fill: PAL.AMBER })
            ),
            upvotes
          )
        ),
        e('div', {
          style: { fontSize: 54, fontWeight: 800, lineHeight: 1.06, letterSpacing: '-0.03em', color: PAL.INK }
        }, 'Plain English to ', e('span', { className: 'serif', style: { fontStyle: 'italic', fontWeight: 400, color: PAL.AMBER, fontSize: 62 } }, 'Full-Stack Apps.'))
      ),

      // Unobstructed nova_features.png
      e('div', {
        style: {
          opacity: frameReveal,
          transform: `translate3d(0, ${((1 - frameReveal) * 24).toFixed(1)}px, 0)`,
        }
      },
        e(ScreenshotFrame, {
          src: 'assets/nova_features.png',
          urlLabel: 'runnova.ai/architecture',
          badgeText: 'FULL-STACK CODE',
          badgeColor: PAL.AMBER,
          t,
          maxH: 560,
        })
      ),

      // 3 Staggered Ownership Pillar Cards
      e('div', { style: { display: 'flex', flexDirection: 'column', gap: 14 } },
        pillars.map((p, idx) => {
          const pProg = spring(invLerp(0.65 + idx * 0.25, 1.35 + idx * 0.25, lt));
          return e('div', {
            key: p.title,
            className: 'editorial-card',
            style: {
              borderRadius: 16,
              padding: '18px 22px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              opacity: pProg,
              transform: `translate3d(0, ${((1 - pProg) * 18).toFixed(1)}px, 0)`,
            }
          },
            e('div', null,
              e('div', { style: { fontSize: 21, fontWeight: 800, color: PAL.INK } }, p.title),
              e('div', { style: { fontSize: 15.5, color: PAL.SLATE, marginTop: 3 } }, p.desc)
            ),
            e('div', {
              className: 'mono',
              style: {
                fontSize: 12, fontWeight: 700, color: PAL.EMERALD,
                background: PAL.EMERALD_LT, padding: '6px 12px', borderRadius: 999,
              }
            }, p.tag)
          );
        })
      )
    );
  }

  // ---------------------------------------------------------------------------
  // SCENE 03 (10.0 - 15.0s): 160+ AI Models Orbital Router
  // ---------------------------------------------------------------------------
  function Scene03({ t }) {
    const win = beatWindow(t, 10.0, 15.0);
    if (!win) return null;
    const lt = win.localT;

    const modelCount = Math.round(lerp(0, 160, easeOutQuint(invLerp(0.1, 1.4, lt))));
    const models = ['Claude', 'GPT-4o', 'Gemini', 'DeepSeek', 'Llama 3', 'Mistral', 'Qwen', 'Grok'];
    const stacks = [
      { name: 'Postgres + Auth', sub: 'Schema, migrations & RLS policies', badge: 'DATA' },
      { name: 'Typed API', sub: 'Validated REST & RPC endpoints', badge: 'LOGIC' },
      { name: 'React UI', sub: 'Accessible responsive components', badge: 'CLIENT' },
    ];

    const cx = 464;
    const cy = 275;
    const rx = 310;
    const ry = 175;

    return e('div', { style: sceneShellStyle(win) },
      e(SceneHeader, { indexStr: '03 / 12', tag: 'MULTI-MODEL ROUTER', rightTag: '160+ MODELS' }),

      e('div', null,
        e('div', {
          style: { fontSize: 54, fontWeight: 800, lineHeight: 1.06, letterSpacing: '-0.03em', color: PAL.INK }
        }, '160+ AI Models. ', e('span', { className: 'serif', style: { fontStyle: 'italic', fontWeight: 400, color: PAL.AMBER, fontSize: 62 } }, 'One Router.'))
      ),

      // Custom SVG/DOM Orbital Router Core Rig
      e('div', {
        className: 'editorial-card',
        style: {
          borderRadius: 24,
          height: 550,
          position: 'relative',
          overflow: 'hidden',
        }
      },
        e('svg', { width: 928, height: 550, viewBox: '0 0 928 550', style: { position: 'absolute', inset: 0 } },
          // Outer & Inner Dashed Orbital Rings
          e('ellipse', {
            cx, cy, rx, ry,
            fill: 'none',
            stroke: PAL.GRID_MAJOR,
            strokeWidth: 2,
            strokeDasharray: '10 10',
            strokeDashoffset: -(t * 36),
          }),
          e('ellipse', {
            cx, cy, rx: 195, ry: 112,
            fill: 'none',
            stroke: PAL.AMBER,
            strokeOpacity: 0.35,
            strokeWidth: 2,
            strokeDasharray: '8 12',
            strokeDashoffset: t * 44,
          }),
          // Live Bezier Data Pulses from Satellites to Core
          models.map((m, idx) => {
            const ang = (idx / models.length) * Math.PI * 2 + lt * 0.42;
            const mx = cx + Math.cos(ang) * rx;
            const my = cy + Math.sin(ang) * ry;
            return e('line', {
              key: `beam-${m}`,
              x1: mx, y1: my, x2: cx, y2: cy,
              stroke: PAL.AMBER,
              strokeOpacity: 0.35,
              strokeWidth: 2,
              strokeDasharray: '14 26',
              strokeDashoffset: -(t * 110 + idx * 18),
            });
          }),
          // Downward Routing Bus into Stack Modules
          [200, 464, 728].map((tx, idx) =>
            e('path', {
              key: `bus-${idx}`,
              d: `M ${cx} ${cy + 64} C ${cx} ${cy + 140}, ${tx} ${cy + 120}, ${tx} 546`,
              fill: 'none',
              stroke: PAL.EMERALD,
              strokeOpacity: 0.55,
              strokeWidth: 2.5,
              strokeDasharray: '12 18',
              strokeDashoffset: -(t * 95 + idx * 25),
            })
          )
        ),

        // Central 160+ Core Badge
        e('div', {
          style: {
            position: 'absolute',
            left: cx - 88,
            top: cy - 88,
            width: 176,
            height: 176,
            borderRadius: '50%',
            background: `linear-gradient(145deg, ${PAL.AMBER}, ${PAL.AMBER_WARM})`,
            boxShadow: '0 20px 44px rgba(234, 88, 12, 0.32), inset 0 2px 4px rgba(255,255,255,0.4)',
            display: 'flex',
            flexDirection: 'column',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#FFFFFF',
            transform: `scale(${(1 + Math.sin(t * 3.2) * 0.025).toFixed(4)})`,
          }
        },
          e('div', { className: 'tabular', style: { fontSize: 48, fontWeight: 800, lineHeight: 1 } }, `${modelCount}+`),
          e('div', { className: 'mono', style: { fontSize: 12, fontWeight: 700, letterSpacing: '0.08em', marginTop: 4 } }, 'AI MODELS')
        ),

        // 8 Orbiting Model Satellite Pills
        models.map((m, idx) => {
          const ang = (idx / models.length) * Math.PI * 2 + lt * 0.42;
          const mx = cx + Math.cos(ang) * rx;
          const my = cy + Math.sin(ang) * ry;
          const active = Math.floor(lt * 2.5) % models.length === idx;
          return e('div', {
            key: m,
            className: 'mono',
            style: {
              position: 'absolute',
              left: mx - 62,
              top: my - 20,
              width: 124,
              height: 40,
              borderRadius: 999,
              background: active ? PAL.INK : '#FFFFFF',
              color: active ? '#FFFFFF' : PAL.INK,
              border: `1.5px solid ${active ? PAL.INK : PAL.BORDER}`,
              boxShadow: '0 10px 24px rgba(15, 23, 42, 0.10)',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
              fontSize: 13.5,
              fontWeight: 700,
            }
          }, m);
        })
      ),

      // 3 Live Stack Output Modules
      e('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 16 } },
        stacks.map((s, idx) => {
          const sProg = spring(invLerp(0.8 + idx * 0.25, 1.5 + idx * 0.25, lt));
          return e('div', {
            key: s.name,
            className: 'editorial-card',
            style: {
              borderRadius: 18,
              padding: '20px 18px',
              opacity: sProg,
              transform: `translate3d(0, ${((1 - sProg) * 18).toFixed(1)}px, 0)`,
            }
          },
            e('div', {
              className: 'mono',
              style: {
                display: 'inline-block', fontSize: 11, fontWeight: 700,
                color: PAL.EMERALD, background: PAL.EMERALD_LT,
                padding: '4px 10px', borderRadius: 999, marginBottom: 10,
              }
            }, s.badge),
            e('div', { style: { fontSize: 20, fontWeight: 800, color: PAL.INK } }, s.name),
            e('div', { style: { fontSize: 14.5, color: PAL.SLATE, marginTop: 6, lineHeight: 1.35 } }, s.sub)
          );
        })
      )
    );
  }

  // ---------------------------------------------------------------------------
  // SCENE 04 (15.0 - 20.0s): Live Split View + In-Browser Testing
  // ---------------------------------------------------------------------------
  function Scene04({ t }) {
    const win = beatWindow(t, 15.0, 20.0);
    if (!win) return null;
    const lt = win.localT;

    const steps = ['01 Describe it', '02 Architect', '03 Test live', '04 Make it live'];
    const activeStep = Math.min(3, Math.floor(invLerp(0.2, 3.6, lt) * 4));
    const tests = [
      { file: 'auth.session.spec.ts', time: '6ms', threshold: 1.0 },
      { file: 'billing.webhook.spec.ts', time: '7ms', threshold: 1.6 },
      { file: 'api.health.spec.ts', time: '5ms', threshold: 2.2 },
    ];
    const passCount = Math.min(12, Math.floor(invLerp(0.8, 2.7, lt) * 13));

    return e('div', { style: sceneShellStyle(win) },
      e(SceneHeader, { indexStr: '04 / 12', tag: 'SPLIT VIEW & TESTING', rightTag: 'TESTED FIRST', accent: PAL.EMERALD }),

      e('div', null,
        e('div', {
          style: { fontSize: 52, fontWeight: 800, lineHeight: 1.06, letterSpacing: '-0.03em', color: PAL.INK }
        }, 'Live Split View & ', e('span', { className: 'serif', style: { fontStyle: 'italic', fontWeight: 400, color: PAL.AMBER, fontSize: 60 } }, 'In-Browser Testing.'))
      ),

      // 4-Step Pipeline Bar
      e('div', {
        className: 'cream-card',
        style: {
          borderRadius: 16,
          padding: '14px 16px',
          display: 'grid',
          gridTemplateColumns: 'repeat(4, 1fr)',
          gap: 10,
        }
      },
        steps.map((st, idx) => {
          const isDone = idx <= activeStep;
          return e('div', {
            key: st,
            className: 'mono',
            style: {
              padding: '10px 8px',
              borderRadius: 11,
              textAlign: 'center',
              fontSize: 13,
              fontWeight: 700,
              background: isDone ? (idx === 3 ? PAL.EMERALD : PAL.INK) : '#FFFFFF',
              color: isDone ? '#FFFFFF' : PAL.SLATE,
              border: `1px solid ${isDone ? 'transparent' : PAL.BORDER}`,
            }
          }, st);
        })
      ),

      // Unobstructed nova_cli.png in Split View Frame
      e(ScreenshotFrame, {
        src: 'assets/nova_cli.png',
        urlLabel: 'Chat  |  Split View  |  Live Preview',
        badgeText: 'STREAMING CODE',
        badgeColor: PAL.AMBER,
        t,
        maxH: 520,
      }),

      // In-Browser Live Test Runner Card
      e('div', {
        className: 'editorial-card',
        style: {
          borderRadius: 20,
          padding: '20px 24px',
          position: 'relative',
        }
      },
        e('div', {
          style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 14 }
        },
          e('div', { className: 'mono', style: { fontSize: 13.5, fontWeight: 700, color: PAL.INK } }, 'IN-BROWSER TEST RUNNER'),
          e('div', {
            className: 'mono tabular',
            style: {
              fontSize: 13.5, fontWeight: 800,
              color: passCount === 12 ? PAL.EMERALD : PAL.AMBER,
              background: passCount === 12 ? PAL.EMERALD_LT : PAL.AMBER_SOFT,
              padding: '5px 12px', borderRadius: 999,
            }
          }, `${passCount}/12 PASSED · 18ms`)
        ),
        e('div', { style: { display: 'flex', flexDirection: 'column', gap: 10 } },
          tests.map((tst) => {
            const passed = lt >= tst.threshold;
            return e('div', {
              key: tst.file,
              style: {
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                padding: '10px 14px', borderRadius: 11,
                background: '#FAF7F0', border: `1px solid ${PAL.BORDER}`,
              }
            },
              e('div', { className: 'mono', style: { fontSize: 14.5, fontWeight: 600, color: PAL.INK } }, tst.file),
              e('div', { style: { display: 'flex', alignItems: 'center', gap: 12 } },
                e('span', { className: 'mono tabular', style: { fontSize: 13, color: PAL.SLATE } }, tst.time),
                e('span', {
                  className: 'mono',
                  style: {
                    fontSize: 12, fontWeight: 800,
                    color: passed ? PAL.EMERALD : PAL.AMBER,
                  }
                }, passed ? 'PASS' : 'RUNNING')
              )
            );
          })
        )
      )
    );
  }

  // ---------------------------------------------------------------------------
  // SCENE 05 (20.0 - 25.0s): One-Click Hosting & Custom HTTPS
  // ---------------------------------------------------------------------------
  function Scene05({ t }) {
    const win = beatWindow(t, 20.0, 25.0);
    if (!win) return null;
    const lt = win.localT;

    const btnClickAt = 1.0;
    const clicked = lt >= btnClickAt;
    const lockAt = 2.5; // 22.5s absolute
    const lockProg = spring(invLerp(lockAt - 0.15, lockAt + 0.45, lt));
    const shackleY = lerp(-14, 0, lockProg);
    const isLocked = lt >= lockAt;

    const btnDt = lt - btnClickAt;
    const btnScale = (btnDt >= 0 && btnDt < 0.35)
      ? `scaleX(${lerp(1.06, 1.0, spring(btnDt / 0.35)).toFixed(3)}) scaleY(${lerp(0.93, 1.0, spring(btnDt / 0.35)).toFixed(3)})`
      : 'scale(1)';

    const edgeNodes = [
      { name: 'US-East (iad)', lat: '14ms', x: 180, y: 120 },
      { name: 'EU-West (fra)', lat: '21ms', x: 464, y: 76 },
      { name: 'AP-South (sin)', lat: '28ms', x: 748, y: 120 },
    ];

    return e('div', { style: sceneShellStyle(win) },
      e(SceneHeader, { indexStr: '05 / 12', tag: 'INSTANT HOSTING', rightTag: 'TLS 1.3 · HTTPS', accent: PAL.EMERALD }),

      e('div', null,
        e('div', {
          style: { fontSize: 54, fontWeight: 800, lineHeight: 1.06, letterSpacing: '-0.03em', color: PAL.INK }
        }, 'One-Click Hosting & ', e('span', { className: 'serif', style: { fontStyle: 'italic', fontWeight: 400, color: PAL.EMERALD, fontSize: 62 } }, 'Custom HTTPS.'))
      ),

      // Interactive Make Live Trigger + Articulated SVG Padlock Rig
      e('div', {
        className: 'editorial-card',
        style: {
          borderRadius: 24,
          padding: '32px 28px',
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 24,
          position: 'relative',
        }
      },
        // Make Live Button
        e('div', {
          style: {
            padding: '16px 42px',
            borderRadius: 14,
            background: clicked ? PAL.EMERALD : `linear-gradient(135deg, ${PAL.AMBER}, ${PAL.AMBER_WARM})`,
            color: '#FFFFFF',
            fontSize: 22,
            fontWeight: 800,
            boxShadow: clicked ? '0 14px 30px rgba(5, 150, 105, 0.28)' : '0 14px 30px rgba(234, 88, 12, 0.28)',
            transform: btnScale,
          }
        }, clicked ? 'Live on Edge' : 'Make Live'),

        // Articulated SVG Padlock + Domain Pill
        e('div', {
          style: {
            display: 'flex',
            alignItems: 'center',
            gap: 22,
            background: '#FAF7F0',
            border: `2px solid ${isLocked ? PAL.EMERALD : PAL.BORDER}`,
            borderRadius: 18,
            padding: '20px 28px',
            width: '100%',
            justifyContent: 'space-between',
          }
        },
          e('div', { style: { display: 'flex', alignItems: 'center', gap: 18 } },
            e('svg', { width: 54, height: 60, viewBox: '0 0 54 60' },
              // Articulated Shackle
              e('path', {
                d: 'M16 26 V17 C16 9.5, 38 9.5, 38 17 V26',
                fill: 'none',
                stroke: isLocked ? PAL.EMERALD : PAL.SLATE,
                strokeWidth: 4.5,
                strokeLinecap: 'round',
                transform: `translate(0, ${shackleY.toFixed(1)})`,
              }),
              // Padlock Body
              e('rect', {
                x: 10, y: 26, width: 34, height: 26, rx: 7,
                fill: isLocked ? PAL.EMERALD : PAL.INK,
              }),
              e('circle', { cx: 27, cy: 38, r: 3.5, fill: '#FFFFFF' }),
              e('rect', { x: 25.5, y: 39, width: 3, height: 6, rx: 1.5, fill: '#FFFFFF' })
            ),
            e('div', null,
              e('div', { className: 'mono', style: { fontSize: 12, fontWeight: 700, color: PAL.SLATE } }, 'CUSTOM DOMAIN'),
              e('div', { className: 'mono', style: { fontSize: 22, fontWeight: 700, color: PAL.INK, marginTop: 2 } }, 'https://app.yourdomain.com')
            )
          ),
          e('div', {
            className: 'mono',
            style: {
              padding: '8px 14px', borderRadius: 999,
              background: isLocked ? PAL.EMERALD_LT : PAL.AMBER_SOFT,
              color: isLocked ? PAL.EMERALD : PAL.AMBER,
              fontSize: 13.5, fontWeight: 800,
            }
          }, isLocked ? '200 OK' : 'PROVISIONING')
        ),

        lt < 1.6 && e(PointerCursor, {
          x: lerp(260, 480, easeInOutCubic(invLerp(0.1, 0.9, lt))),
          y: lerp(140, 58, easeInOutCubic(invLerp(0.1, 0.9, lt))),
          clickT: btnClickAt,
          t: lt,
        })
      ),

      // Global Edge Routing Map SVG Rig
      e('div', {
        className: 'editorial-card',
        style: {
          borderRadius: 22,
          padding: '22px 24px',
          height: 310,
          position: 'relative',
        }
      },
        e('div', { className: 'mono', style: { fontSize: 13, fontWeight: 700, color: PAL.SLATE, marginBottom: 8 } }, 'GLOBAL EDGE SSL DISTRIBUTION'),
        e('svg', { width: 880, height: 220, viewBox: '0 0 928 220' },
          // Connecting Edge Arcs
          e('path', {
            d: 'M 180 120 Q 322 30 464 76',
            fill: 'none', stroke: PAL.EMERALD, strokeWidth: 2.5,
            strokeDasharray: '10 10', strokeDashoffset: -(t * 60),
          }),
          e('path', {
            d: 'M 464 76 Q 606 30 748 120',
            fill: 'none', stroke: PAL.EMERALD, strokeWidth: 2.5,
            strokeDasharray: '10 10', strokeDashoffset: -(t * 60),
          }),
          e('path', {
            d: 'M 180 120 Q 464 200 748 120',
            fill: 'none', stroke: PAL.AMBER, strokeOpacity: 0.45, strokeWidth: 2,
            strokeDasharray: '8 12', strokeDashoffset: t * 50,
          }),
          edgeNodes.map((n, idx) =>
            e('g', { key: n.name, transform: `translate(${n.x}, ${n.y})` },
              e('circle', { r: 16 + Math.sin(t * 4 + idx) * 3, fill: PAL.EMERALD_LT }),
              e('circle', { r: 7, fill: PAL.EMERALD }),
              e('text', {
                y: 34, textAnchor: 'middle',
                style: { fontFamily: FONT_MONO, fontSize: 14, fontWeight: 700, fill: PAL.INK }
              }, n.name),
              e('text', {
                y: 54, textAnchor: 'middle',
                style: { fontFamily: FONT_MONO, fontSize: 13, fontWeight: 700, fill: PAL.EMERALD }
              }, n.lat)
            )
          )
        )
      )
    );
  }

  // ---------------------------------------------------------------------------
  // SCENE 06 (25.0 - 30.0s): Built-in SEO & GEO Metadata Scanner
  // ---------------------------------------------------------------------------
  function Scene06({ t }) {
    const win = beatWindow(t, 25.0, 30.0);
    if (!win) return null;
    const lt = win.localT;

    const scanY = lerp(18, 252, easeInOutCubic(invLerp(0.3, 2.8, lt)));
    const rows = [
      { key: 'JSON-LD', val: 'SoftwareApplication · @context', threshold: 0.7 },
      { key: 'OpenGraph', val: 'og:title, og:image, twitter:card', threshold: 1.3 },
      { key: 'llms.txt', val: 'AI Crawler Semantic Index', threshold: 1.9 },
      { key: 'Canonical', val: 'https://app.yourdomain.com/', threshold: 2.5 },
    ];
    const engines = ['ChatGPT Search', 'Perplexity', 'Google AI Overview'];

    return e('div', { style: sceneShellStyle(win) },
      e(SceneHeader, { indexStr: '06 / 12', tag: 'SEO & GEO ENGINE', rightTag: 'AI CITATION READY' }),

      e('div', null,
        e('div', {
          style: { fontSize: 54, fontWeight: 800, lineHeight: 1.06, letterSpacing: '-0.03em', color: PAL.INK }
        }, 'Built-in ', e('span', { style: { color: PAL.AMBER } }, 'SEO & GEO'), ' Metadata.')
      ),

      // Laser SEO/GEO Scanner Rig
      e('div', {
        className: 'editorial-card',
        style: {
          borderRadius: 22,
          padding: '22px 24px',
          position: 'relative',
          overflow: 'hidden',
        }
      },
        // Animated Laser Beam
        e('div', {
          style: {
            position: 'absolute',
            left: 16,
            right: 16,
            top: scanY,
            height: 3,
            background: `linear-gradient(90deg, transparent, ${PAL.AMBER}, ${PAL.EMERALD}, transparent)`,
            boxShadow: '0 0 16px rgba(234, 88, 12, 0.55)',
            zIndex: 5,
            opacity: lt < 3.2 ? 1 : 0,
          }
        }),
        e('div', { style: { display: 'flex', flexDirection: 'column', gap: 11 } },
          rows.map((r) => {
            const ok = lt >= r.threshold;
            return e('div', {
              key: r.key,
              style: {
                display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                padding: '13px 16px', borderRadius: 12,
                background: ok ? 'rgba(5, 150, 105, 0.055)' : '#FAF7F0',
                border: `1.5px solid ${ok ? 'rgba(5, 150, 105, 0.35)' : PAL.BORDER}`,
              }
            },
              e('div', { style: { display: 'flex', alignItems: 'center', gap: 14 } },
                e('span', { className: 'mono', style: { fontSize: 15, fontWeight: 800, color: PAL.INK, minWidth: 108 } }, r.key),
                e('span', { className: 'mono', style: { fontSize: 14, color: PAL.SLATE } }, r.val)
              ),
              e('span', {
                className: 'mono',
                style: {
                  fontSize: 12, fontWeight: 800,
                  color: ok ? PAL.EMERALD : PAL.AMBER,
                }
              }, ok ? 'VERIFIED' : 'SCANNING')
            );
          })
        )
      ),

      // 3 AI Citation Engine Cards
      e('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 14 } },
        engines.map((eng, idx) => {
          const cited = lt >= 1.8 + idx * 0.35;
          return e('div', {
            key: eng,
            className: 'cream-card',
            style: {
              borderRadius: 16,
              padding: '16px 16px',
              display: 'flex',
              flexDirection: 'column',
              gap: 8,
            }
          },
            e('div', { style: { fontSize: 17, fontWeight: 800, color: PAL.INK } }, eng),
            e('div', {
              className: 'mono',
              style: {
                fontSize: 12, fontWeight: 700,
                color: cited ? PAL.EMERALD : PAL.SLATE,
              }
            }, cited ? 'CITED SOURCE' : 'INDEXING...')
          );
        })
      ),

      // Unobstructed nova_features.png
      e(ScreenshotFrame, {
        src: 'assets/nova_features.png',
        urlLabel: 'runnova.ai · Structured SEO & GEO',
        badgeText: 'SCHEMA READY',
        badgeColor: PAL.EMERALD,
        t,
        maxH: 390,
      })
    );
  }

  // ---------------------------------------------------------------------------
  // SCENE 07 (30.0 - 35.0s): AI Visibility Score (0 -> 98) & 1-Click Fixes
  // ---------------------------------------------------------------------------
  function Scene07({ t }) {
    const win = beatWindow(t, 30.0, 35.0);
    if (!win) return null;
    const lt = win.localT;

    const fixes = [
      { label: 'Schema Markup', pts: '+24 pts', add: 24, clickAt: 1.0 },
      { label: 'Semantic H1', pts: '+18 pts', add: 18, clickAt: 1.9 },
      { label: 'GEO FAQ', pts: '+22 pts', add: 22, clickAt: 2.8 },
    ];

    // Sync gauge score strictly with baseline (34) + each applied 1-Click Fix (+24, +18, +22 => 98)
    const baseScore = lerp(0, 34, easeOutCubic(invLerp(0.15, 0.75, lt)));
    const fixScore = fixes.reduce(
      (acc, f) => acc + f.add * easeOutCubic(invLerp(f.clickAt, f.clickAt + 0.38, lt)),
      0
    );
    const score = Math.round(baseScore + fixScore);
    const radius = 102;
    const circ = 2 * Math.PI * radius;
    const dashOffset = circ * (1 - score / 100);

    // Smooth cursor hop across the 3 fix cards
    let cx = 760, cy = 820, activeClick = 1.0;
    if (lt < 1.5) {
      cx = 760; cy = 825; activeClick = 1.0;
    } else if (lt < 2.4) {
      const u = easeInOutCubic(invLerp(1.5, 1.85, lt));
      cx = 760; cy = lerp(825, 920, u); activeClick = 1.9;
    } else {
      const u = easeInOutCubic(invLerp(2.4, 2.75, lt));
      cx = 760; cy = lerp(920, 1015, u); activeClick = 2.8;
    }

    return e('div', { style: { ...sceneShellStyle(win), position: 'relative' } },
      e(SceneHeader, { indexStr: '07 / 12', tag: 'AI VISIBILITY SCORE', rightTag: '1-CLICK FIXES', accent: PAL.EMERALD }),

      e('div', null,
        e('div', {
          style: { fontSize: 54, fontWeight: 800, lineHeight: 1.06, letterSpacing: '-0.03em', color: PAL.INK }
        }, 'AI Visibility ', e('span', { className: 'serif', style: { fontStyle: 'italic', fontWeight: 400, color: PAL.EMERALD, fontSize: 62 } }, '0 to 98.'))
      ),

      // 240px Circular Radial SVG Gauge Card
      e('div', {
        className: 'editorial-card',
        style: {
          borderRadius: 24,
          padding: '30px 28px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-around',
        }
      },
        e('div', { style: { position: 'relative', width: 240, height: 240 } },
          e('svg', { width: 240, height: 240, viewBox: '0 0 240 240' },
            e('circle', {
              cx: 120, cy: 120, r: radius,
              fill: 'none', stroke: PAL.CREAM, strokeWidth: 18,
            }),
            e('circle', {
              cx: 120, cy: 120, r: radius,
              fill: 'none',
              stroke: score >= 85 ? PAL.EMERALD : PAL.AMBER,
              strokeWidth: 18,
              strokeLinecap: 'round',
              strokeDasharray: circ,
              strokeDashoffset: dashOffset,
              transform: 'rotate(-90 120 120)',
            })
          ),
          e('div', {
            style: {
              position: 'absolute', inset: 0,
              display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
            }
          },
            e('div', { className: 'tabular', style: { fontSize: 68, fontWeight: 800, color: PAL.INK, lineHeight: 1 } }, score),
            e('div', { className: 'mono', style: { fontSize: 13, fontWeight: 700, color: PAL.SLATE, marginTop: 4 } }, '/ 100 SCORE')
          )
        ),
        e('div', { style: { maxWidth: 380 } },
          e('div', { className: 'mono', style: { fontSize: 13, fontWeight: 700, color: PAL.EMERALD, marginBottom: 8 } }, 'LIVE GEO AUDIT'),
          e('div', { style: { fontSize: 28, fontWeight: 800, color: PAL.INK, lineHeight: 1.2 } }, 'Ranked for AI Search & Citations'),
          e('div', { style: { fontSize: 16, color: PAL.SLATE, marginTop: 10, lineHeight: 1.45 } }, 'Apply automated schema, heading, and FAQ fixes in a single click.')
        )
      ),

      // 3 Interactive 1-Click Fix Cards
      e('div', { style: { display: 'flex', flexDirection: 'column', gap: 14 } },
        fixes.map((f) => {
          const applied = lt >= f.clickAt;
          return e('div', {
            key: f.label,
            className: 'editorial-card',
            style: {
              borderRadius: 18,
              padding: '20px 24px',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              borderColor: applied ? 'rgba(5, 150, 105, 0.35)' : PAL.BORDER,
            }
          },
            e('div', null,
              e('div', { style: { fontSize: 22, fontWeight: 800, color: PAL.INK } }, f.label),
              e('div', { className: 'mono', style: { fontSize: 13.5, color: PAL.SLATE, marginTop: 2 } }, f.pts)
            ),
            e('div', {
              className: 'mono',
              style: {
                padding: '10px 20px',
                borderRadius: 11,
                background: applied ? PAL.EMERALD_LT : PAL.AMBER,
                color: applied ? PAL.EMERALD : '#FFFFFF',
                fontSize: 14,
                fontWeight: 800,
              }
            }, applied ? 'Applied' : '1-Click Fix')
          );
        })
      ),

      lt <= 3.6 && e(PointerCursor, { x: cx, y: cy, clickT: activeClick, t: lt })
    );
  }

  // ---------------------------------------------------------------------------
  // SCENE 08 (35.0 - 40.0s): Instant Version Rollbacks & Live Team Cursors
  // ---------------------------------------------------------------------------
  function Scene08({ t }) {
    const win = beatWindow(t, 35.0, 40.0);
    if (!win) return null;
    const lt = win.localT;

    const versions = ['v1', 'v2', 'v3', 'v4'];
    const rewindU = easeInOutCubic(invLerp(0.8, 2.3, lt));
    const activeNodeX = lerp(740, 310, rewindU);

    // 3 Multiplayer Team Cursors gliding smoothly
    const team = [
      { name: 'Maya', color: PAL.AMBER, x: 220 + Math.sin(t * 1.9) * 85, y: 120 + Math.cos(t * 2.3) * 45 },
      { name: 'Liam', color: PAL.EMERALD, x: 520 + Math.cos(t * 1.7) * 95, y: 170 + Math.sin(t * 2.1) * 55 },
      { name: 'Sora', color: PAL.INK, x: 690 + Math.sin(t * 2.2) * 70, y: 95 + Math.cos(t * 1.6) * 40 },
    ];

    return e('div', { style: sceneShellStyle(win) },
      e(SceneHeader, { indexStr: '08 / 12', tag: 'ROLLBACKS & MULTIPLAYER', rightTag: '12MS RESTORE' }),

      e('div', null,
        e('div', {
          style: { fontSize: 52, fontWeight: 800, lineHeight: 1.06, letterSpacing: '-0.03em', color: PAL.INK }
        }, 'Instant Rollbacks & ', e('span', { className: 'serif', style: { fontStyle: 'italic', fontWeight: 400, color: PAL.AMBER, fontSize: 60 } }, 'Live Team Cursors.'))
      ),

      // Interactive Version Timeline Scrubber Card
      e('div', {
        className: 'editorial-card',
        style: { borderRadius: 22, padding: '24px 26px' }
      },
        e('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16 } },
          e('div', { className: 'mono', style: { fontSize: 13.5, fontWeight: 700, color: PAL.INK } }, 'SNAPSHOT TIMELINE · REWIND v4 -> v2'),
          e('div', {
            className: 'mono',
            style: { fontSize: 13, fontWeight: 800, color: PAL.EMERALD, background: PAL.EMERALD_LT, padding: '5px 12px', borderRadius: 999 }
          }, rewindU > 0.9 ? 'RESTORED v2 (12ms)' : 'REWINDING...')
        ),
        e('svg', { width: 876, height: 110, viewBox: '0 0 876 110' },
          e('line', { x1: 95, y1: 48, x2: 780, y2: 48, stroke: PAL.CREAM, strokeWidth: 8, strokeLinecap: 'round' }),
          // Rewind Arc
          e('path', {
            d: 'M 740 48 Q 525 6 310 48',
            fill: 'none', stroke: PAL.AMBER, strokeWidth: 3.5,
            strokeDasharray: '10 8', strokeDashoffset: -(t * 70),
          }),
          versions.map((v, idx) => {
            const vx = 95 + idx * 215;
            const isTarget = idx === 1 && rewindU > 0.9;
            return e('g', { key: v, transform: `translate(${vx}, 48)` },
              e('circle', { r: 16, fill: isTarget ? PAL.EMERALD : '#FFFFFF', stroke: isTarget ? PAL.EMERALD : PAL.INK, strokeWidth: 3 }),
              e('text', {
                y: 42, textAnchor: 'middle',
                style: { fontFamily: FONT_MONO, fontSize: 15, fontWeight: 700, fill: PAL.INK }
              }, v)
            );
          }),
          // Scrubber Thumb
          e('circle', { cx: activeNodeX, cy: 48, r: 11, fill: PAL.AMBER })
        ),
        // Diff Preview Strip
        e('div', {
          className: 'mono',
          style: {
            marginTop: 10, padding: '12px 16px', borderRadius: 12,
            background: '#FAF7F0', border: `1px solid ${PAL.BORDER}`,
            fontSize: 13.5, display: 'flex', justifyContent: 'space-between',
          }
        },
          e('span', { style: { color: '#DC2626' } }, '- src/components/old_header.tsx'),
          e('span', { style: { color: PAL.EMERALD, fontWeight: 700 } }, '+ src/components/hero_v2.tsx')
        )
      ),

      // Multiplayer Live UI Blueprint Canvas with 3 Team Cursors
      e('div', {
        className: 'editorial-card',
        style: {
          borderRadius: 22,
          height: 410,
          padding: 24,
          position: 'relative',
          overflow: 'hidden',
        }
      },
        e('div', { className: 'mono', style: { fontSize: 13, fontWeight: 700, color: PAL.SLATE, marginBottom: 16 } }, 'MULTIPLAYER LIVE CANVAS'),
        // Clean UI Blueprint Wireframe Blocks
        e('div', { style: { display: 'grid', gridTemplateColumns: '1.2fr 1fr', gap: 16, height: 290 } },
          e('div', { className: 'cream-card', style: { borderRadius: 16, padding: 20, display: 'flex', flexDirection: 'column', justifyContent: 'space-between' } },
            e('div', { style: { height: 24, width: '65%', borderRadius: 6, background: 'rgba(15,23,42,0.10)' } }),
            e('div', { style: { height: 14, width: '90%', borderRadius: 6, background: 'rgba(15,23,42,0.06)' } }),
            e('div', { style: { height: 14, width: '75%', borderRadius: 6, background: 'rgba(15,23,42,0.06)' } }),
            e('div', { style: { height: 120, borderRadius: 12, background: '#FFFFFF', border: `1.5px dashed ${PAL.AMBER}` } })
          ),
          e('div', { className: 'cream-card', style: { borderRadius: 16, padding: 20, display: 'flex', flexDirection: 'column', gap: 14 } },
            e('div', { style: { height: 76, borderRadius: 12, background: '#FFFFFF', border: `1.5px solid ${PAL.BORDER}` } }),
            e('div', { style: { height: 76, borderRadius: 12, background: '#FFFFFF', border: `1.5px solid ${PAL.BORDER}` } }),
            e('div', { style: { height: 76, borderRadius: 12, background: '#FFFFFF', border: `1.5px solid ${PAL.BORDER}` } })
          )
        ),

        // 3 Sharp Vector Cursors with Name Pills
        team.map((c) =>
          e('div', {
            key: c.name,
            style: {
              position: 'absolute',
              left: c.x,
              top: c.y,
              pointerEvents: 'none',
            }
          },
            e('svg', { width: 24, height: 26, viewBox: '0 0 24 26' },
              e('path', { d: 'M2 2 L20 11 L11 14 L8 23 Z', fill: c.color, stroke: '#FFFFFF', strokeWidth: 2, strokeLinejoin: 'round' })
            ),
            e('div', {
              className: 'mono',
              style: {
                marginLeft: 14,
                marginTop: -4,
                padding: '4px 10px',
                borderRadius: 999,
                background: c.color,
                color: '#FFFFFF',
                fontSize: 12,
                fontWeight: 700,
                boxShadow: '0 6px 14px rgba(15,23,42,0.18)',
              }
            }, c.name)
          )
        )
      )
    );
  }

  // ---------------------------------------------------------------------------
  // SCENE 09 (40.0 - 45.0s): Terminal Handover (nova pull / nova push)
  // ---------------------------------------------------------------------------
  function Scene09({ t }) {
    const win = beatWindow(t, 40.0, 45.0);
    if (!win) return null;
    const lt = win.localT;

    const pullCmd = 'nova pull';
    const pushCmd = 'nova push';
    const pullChars = Math.floor(clamp(invLerp(0.15, 0.95, lt)) * pullCmd.length);
    const showPullOut = lt >= 1.15;
    const pushChars = Math.floor(clamp(invLerp(2.0, 2.8, lt)) * pushCmd.length);
    const showPushOut = lt >= 3.0;

    return e('div', { style: sceneShellStyle(win) },
      e(SceneHeader, { indexStr: '09 / 12', tag: 'TERMINAL HANDOVER', rightTag: 'NOVA CLI' }),

      e('div', null,
        e('div', {
          style: { fontSize: 54, fontWeight: 800, lineHeight: 1.06, letterSpacing: '-0.03em', color: PAL.INK }
        }, 'Terminal Handover. ', e('span', { className: 'serif', style: { fontStyle: 'italic', fontWeight: 400, color: PAL.AMBER, fontSize: 62 } }, 'Zero Lock-In.'))
      ),

      // Framed CLI Terminal Card
      e('div', {
        className: 'editorial-card',
        style: { borderRadius: 22, padding: 10, background: '#FFFFFF' }
      },
        e('div', {
          style: {
            borderRadius: 16,
            background: '#0F172A',
            padding: '22px 26px',
            color: '#FAF7F0',
            minHeight: 280,
          }
        },
          e('div', { style: { display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 18 } },
            e('div', { className: 'mono', style: { fontSize: 13, color: '#94A3B8', fontWeight: 600 } }, '~/projects/my-saas'),
            e('div', { className: 'mono', style: { fontSize: 12, color: PAL.AMBER_WARM, fontWeight: 700 } }, 'zsh · nova-cli')
          ),
          e('div', { className: 'mono', style: { fontSize: 20, lineHeight: 1.75 } },
            e('div', null,
              e('span', { style: { color: PAL.AMBER_WARM, fontWeight: 700 } }, '$ '),
              pullCmd.slice(0, pullChars)
            ),
            showPullOut && e('div', { style: { color: '#94A3B8', fontSize: 16.5, marginBottom: 14 } },
              'Syncing source + AI context... ',
              e('span', { style: { color: '#34D399', fontWeight: 700 } }, 'Done (42 files)')
            ),
            lt >= 1.9 && e('div', null,
              e('span', { style: { color: PAL.AMBER_WARM, fontWeight: 700 } }, '$ '),
              pushCmd.slice(0, pushChars)
            ),
            showPushOut && e('div', { style: { color: '#34D399', fontSize: 16.5, fontWeight: 700 } },
              'Running checks... Deploying to production... Live'
            )
          )
        )
      ),

      // Unobstructed nova_cli.png
      e(ScreenshotFrame, {
        src: 'assets/nova_cli.png',
        urlLabel: 'runnova.ai · CLI & Studio Sync',
        badgeText: 'TWO-WAY SYNC',
        badgeColor: PAL.EMERALD,
        t,
        maxH: 540,
      })
    );
  }

  // ---------------------------------------------------------------------------
  // SCENE 10 (45.0 - 50.0s): NOVA MCP Server (runnova.ai/api/mcp)
  // ---------------------------------------------------------------------------
  function Scene10({ t }) {
    const win = beatWindow(t, 45.0, 50.0);
    if (!win) return null;
    const lt = win.localT;

    const clients = [
      { name: 'Claude Code', role: 'Agentic CLI', x: 185, y: 380 },
      { name: 'Cursor', role: 'AI Code Editor', x: 743, y: 380 },
      { name: 'VS Code', role: 'IDE Extension', x: 185, y: 560 },
      { name: 'Codex', role: 'Cloud Agent', x: 743, y: 560 },
    ];

    return e('div', { style: sceneShellStyle(win) },
      e(SceneHeader, { indexStr: '10 / 12', tag: 'MODEL CONTEXT PROTOCOL', rightTag: 'JSON-RPC 2.0' }),

      e('div', null,
        e('div', {
          style: { fontSize: 54, fontWeight: 800, lineHeight: 1.06, letterSpacing: '-0.03em', color: PAL.INK }
        }, 'NOVA ', e('span', { style: { color: PAL.AMBER } }, 'MCP Server.'))
      ),

      // MCP Hub & 4 IDE Data Bus Rig
      e('div', {
        className: 'editorial-card',
        style: {
          borderRadius: 24,
          height: 700,
          position: 'relative',
          overflow: 'hidden',
        }
      },
        e('svg', { width: 928, height: 700, viewBox: '0 0 928 700', style: { position: 'absolute', inset: 0 } },
          clients.map((c, idx) =>
            e('path', {
              key: c.name,
              d: `M 464 170 C 464 275, ${c.x} 240, ${c.x} ${c.y}`,
              fill: 'none',
              stroke: idx % 2 === 0 ? PAL.AMBER : PAL.EMERALD,
              strokeWidth: 3,
              strokeDasharray: '12 14',
              strokeDashoffset: -(t * 85 + idx * 20),
            })
          )
        ),

        // Central MCP Hub Card
        e('div', {
          style: {
            position: 'absolute',
            left: 194,
            top: 48,
            width: 540,
            padding: '22px 28px',
            borderRadius: 20,
            background: PAL.INK,
            color: '#FFFFFF',
            boxShadow: '0 22px 48px rgba(15, 23, 42, 0.24)',
            textAlign: 'center',
          }
        },
          e('div', { className: 'mono', style: { fontSize: 12.5, fontWeight: 700, color: PAL.AMBER_WARM, letterSpacing: '0.08em' } }, 'MCP ENDPOINT'),
          e('div', { className: 'mono', style: { fontSize: 28, fontWeight: 700, marginTop: 6 } }, 'runnova.ai/api/mcp')
        ),

        // 4 IDE Client Cards
        clients.map((c, idx) => {
          const connected = lt >= 0.7 + idx * 0.3;
          return e('div', {
            key: c.name,
            className: 'editorial-card',
            style: {
              position: 'absolute',
              left: c.x - 150,
              top: c.y - 54,
              width: 300,
              padding: '20px 22px',
              borderRadius: 18,
              borderColor: connected ? 'rgba(5, 150, 105, 0.35)' : PAL.BORDER,
            }
          },
            e('div', { style: { display: 'flex', justifyContent: 'space-between', alignItems: 'center' } },
              e('div', { style: { fontSize: 22, fontWeight: 800, color: PAL.INK } }, c.name),
              e('span', {
                className: 'mono',
                style: {
                  fontSize: 11.5, fontWeight: 800,
                  color: connected ? PAL.EMERALD : PAL.AMBER,
                  background: connected ? PAL.EMERALD_LT : PAL.AMBER_SOFT,
                  padding: '4px 10px', borderRadius: 999,
                }
              }, connected ? 'CONNECTED' : 'SYNCING')
            ),
            e('div', { className: 'mono', style: { fontSize: 13.5, color: PAL.SLATE, marginTop: 6 } }, c.role)
          );
        })
      ),

      // Handshake Footer
      e('div', {
        className: 'cream-card',
        style: {
          borderRadius: 16,
          padding: '16px 24px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }
      },
        e('span', { className: 'mono', style: { fontSize: 15, fontWeight: 700, color: PAL.INK } }, 'tools/list -> 14 NOVA tools ready'),
        e('span', { className: 'mono', style: { fontSize: 14, fontWeight: 800, color: PAL.EMERALD } }, '200 OK · SSE')
      )
    );
  }

  // ---------------------------------------------------------------------------
  // SCENE 11 (50.0 - 55.0s): 40 Daily Free Credits & Pricing
  // ---------------------------------------------------------------------------
  function Scene11({ t }) {
    const win = beatWindow(t, 50.0, 55.0);
    if (!win) return null;
    const lt = win.localT;

    const credits = Math.round(lerp(0, 40, easeOutQuint(invLerp(0.15, 1.45, lt))));
    const tiers = [
      { name: 'FREE', price: '$0/mo', credits: '40/day', highlight: true },
      { name: 'STARTER', price: '$14/mo', credits: '100/day', highlight: false },
      { name: 'PRO', price: '$22/mo', credits: '250/day', highlight: false },
      { name: 'MAX', price: '$120/mo', credits: '1,500/day', highlight: false },
    ];

    return e('div', { style: sceneShellStyle(win) },
      e(SceneHeader, { indexStr: '11 / 12', tag: 'TRANSPARENT PRICING', rightTag: 'ZERO OVERAGES', accent: PAL.EMERALD }),

      // 40 Daily Free Credits Odometer Card
      e('div', {
        className: 'editorial-card',
        style: {
          borderRadius: 22,
          padding: '24px 28px',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
        }
      },
        e('div', null,
          e('div', { className: 'mono', style: { fontSize: 13, fontWeight: 700, color: PAL.EMERALD } }, 'START FREE TODAY'),
          e('div', { style: { fontSize: 42, fontWeight: 800, color: PAL.INK, letterSpacing: '-0.03em', marginTop: 4 } }, '40 Daily Free Credits'),
          e('div', { style: { fontSize: 16, color: PAL.SLATE, marginTop: 4 } }, '$0/month · No surprise overages')
        ),
        e('div', {
          className: 'tabular',
          style: {
            width: 112, height: 112, borderRadius: 22,
            background: `linear-gradient(145deg, ${PAL.AMBER}, ${PAL.AMBER_WARM})`,
            color: '#FFFFFF',
            display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center',
            boxShadow: '0 16px 34px rgba(234, 88, 12, 0.28)',
          }
        },
          e('div', { style: { fontSize: 46, fontWeight: 800, lineHeight: 1 } }, String(credits).padStart(2, '0')),
          e('div', { className: 'mono', style: { fontSize: 11, fontWeight: 700, marginTop: 4 } }, '/ DAY')
        )
      ),

      // Unobstructed nova_pricing.png
      e(ScreenshotFrame, {
        src: 'assets/nova_pricing.png',
        urlLabel: 'runnova.ai/pricing',
        badgeText: '105 UPVOTES',
        badgeColor: PAL.AMBER,
        t,
        maxH: 560,
      }),

      // 4 Verified Pricing Tier Pills
      e('div', { style: { display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: 12 } },
        tiers.map((tr) =>
          e('div', {
            key: tr.name,
            className: tr.highlight ? 'editorial-card' : 'cream-card',
            style: {
              borderRadius: 16,
              padding: '16px 12px',
              textAlign: 'center',
              borderColor: tr.highlight ? PAL.AMBER : PAL.BORDER,
            }
          },
            e('div', { className: 'mono', style: { fontSize: 12, fontWeight: 800, color: tr.highlight ? PAL.AMBER : PAL.SLATE } }, tr.name),
            e('div', { className: 'tabular', style: { fontSize: 23, fontWeight: 800, color: PAL.INK, marginTop: 6 } }, tr.price),
            e('div', { className: 'mono tabular', style: { fontSize: 13, fontWeight: 700, color: PAL.EMERALD, marginTop: 4 } }, tr.credits)
          )
        )
      )
    );
  }

  // ---------------------------------------------------------------------------
  // SCENE 12 (55.0 - 60.0s): Editorial Finale CTA
  // ---------------------------------------------------------------------------
  function Scene12({ t }) {
    const win = beatWindow(t, 55.0, 60.0);
    if (!win) return null;
    const lt = win.localT;

    const ctaClickAt = 2.6; // 57.6s
    const clicked = lt >= ctaClickAt;
    const pulseScale = 1 + Math.sin(t * 4.2) * 0.02;
    const recapReveal = easeOutQuint(invLerp(0.25, 1.05, lt));

    const recapPillars = [
      { title: '160+ AI Models', sub: 'Single-prompt routing', accent: PAL.AMBER, icon: 'M12 3v18M3 12h18M5.6 5.6l12.8 12.8M18.4 5.6L5.6 18.4' },
      { title: 'Full-Stack Code', sub: 'Auth, DB, Stripe & tests', accent: PAL.INK, icon: 'M8 7L3 12l5 5M16 7l5 5-5 5M13 5l-2 14' },
      { title: '1-Click HTTPS', sub: 'Live hosting & rollbacks', accent: PAL.EMERALD, icon: 'M7 11V7a5 5 0 0 1 10 0v4M5 11h14v10H5z' },
      { title: 'SEO & GEO 98/100', sub: 'AI search & MCP server', accent: PAL.AMBER, icon: 'M4 18l5-5 4 4 7-9M16 8h4v4' },
    ];

    return e('div', {
      style: {
        ...sceneShellStyle(win),
        justifyContent: 'space-between',
        alignItems: 'center',
        textAlign: 'center',
        position: 'relative',
      }
    },
      e(SceneHeader, { indexStr: '12 / 12', tag: 'LAUNCH READY', rightTag: 'RUNNOVA.AI', accent: PAL.AMBER }),

      // Hero Emblem + Headline + CTA Cluster
      e('div', {
        style: {
          display: 'flex',
          flexDirection: 'column',
          alignItems: 'center',
          gap: 24,
          width: '100%',
        }
      },
        // Architectural Geometric NOVA Emblem Rig
        e('div', { style: { position: 'relative', width: 156, height: 156 } },
          e('svg', { width: 156, height: 156, viewBox: '0 0 170 170' },
            e('circle', {
              cx: 85, cy: 85, r: 78,
              fill: 'none', stroke: PAL.AMBER, strokeOpacity: 0.45, strokeWidth: 2,
              strokeDasharray: '10 10', strokeDashoffset: -(t * 36),
            }),
            e('circle', { cx: 85, cy: 85, r: 58, fill: PAL.INK }),
            e('path', {
              d: 'M62 110 V60 L108 110 V60',
              fill: 'none', stroke: '#FFFFFF', strokeWidth: 9, strokeLinecap: 'round', strokeLinejoin: 'round',
            }),
            e('circle', { cx: 122, cy: 48, r: 8, fill: PAL.AMBER_WARM })
          )
        ),

        e('div', null,
          e('div', {
            className: 'mono',
            style: { fontSize: 15, fontWeight: 700, color: PAL.AMBER, letterSpacing: '0.14em', marginBottom: 12 }
          }, 'NOVA BY BRIDGEYE · LAUNCHED NOV 28, 2026'),
          e('div', {
            className: 'serif',
            style: { fontSize: 84, lineHeight: 0.98, color: PAL.INK, letterSpacing: '-0.02em' }
          }, 'Go beyond the ', e('span', { style: { fontStyle: 'italic', color: PAL.AMBER } }, 'preview.')),
          e('div', {
            style: { fontSize: 27, fontWeight: 600, color: PAL.SLATE, marginTop: 14 }
          }, 'Build, host, and rank in one place.')
        ),

        // Pulsing runnova.ai CTA Pill with anchored PointerCursor
        e('div', { style: { position: 'relative', display: 'inline-block', marginTop: 4 } },
          e('div', {
            style: {
              padding: '22px 54px',
              borderRadius: 999,
              background: clicked ? PAL.EMERALD : `linear-gradient(135deg, ${PAL.AMBER}, ${PAL.AMBER_WARM})`,
              color: '#FFFFFF',
              fontSize: 34,
              fontWeight: 800,
              letterSpacing: '-0.02em',
              boxShadow: clicked
                ? '0 22px 52px rgba(5, 150, 105, 0.35)'
                : '0 22px 52px rgba(234, 88, 12, 0.35)',
              transform: `scale(${pulseScale.toFixed(4)})`,
            }
          }, clicked ? 'runnova.ai · Ready to Build' : 'runnova.ai'),

          lt >= 1.2 && lt <= 3.6 && e(PointerCursor, {
            x: lerp(250, 185, easeInOutCubic(invLerp(1.2, 2.4, lt))),
            y: lerp(110, 54, easeInOutCubic(invLerp(1.2, 2.4, lt))),
            clickT: ctaClickAt,
            t: lt,
          })
        ),

        e('div', {
          className: 'mono',
          style: { fontSize: 15, fontWeight: 700, color: PAL.SLATE }
        }, '40 DAILY FREE CREDITS · NO CREDIT CARD REQUIRED')
      ),

      // Balanced Editorial Feature Recap Card + Architectural Blueprint Strip
      e('div', {
        style: {
          width: '100%',
          display: 'flex',
          flexDirection: 'column',
          gap: 16,
          textAlign: 'left',
          opacity: recapReveal,
          transform: `translate3d(0, ${((1 - recapReveal) * 24).toFixed(1)}px, 0)`,
        }
      },
        e('div', {
          className: 'editorial-card',
          style: {
            borderRadius: 24,
            padding: '24px 26px',
            width: '100%',
          }
        },
          e('div', {
            style: {
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'space-between',
              marginBottom: 16,
            }
          },
            e('div', {
              className: 'mono',
              style: { fontSize: 13, fontWeight: 700, color: PAL.AMBER, letterSpacing: '0.08em' }
            }, 'PLATFORM RECAP · SHIP TODAY'),
            e('div', {
              className: 'mono',
              style: { fontSize: 12.5, fontWeight: 700, color: PAL.EMERALD }
            }, 'ALL SYSTEMS LIVE')
          ),

          e('div', {
            style: {
              display: 'grid',
              gridTemplateColumns: '1fr 1fr',
              gap: 14,
            }
          },
            recapPillars.map((item) => e('div', {
              key: item.title,
              className: 'cream-card',
              style: {
                borderRadius: 16,
                padding: '16px 18px',
                display: 'flex',
                alignItems: 'center',
                gap: 14,
              }
            },
              e('div', {
                style: {
                  width: 42,
                  height: 42,
                  borderRadius: 12,
                  background: '#FFFFFF',
                  border: `1.5px solid ${PAL.BORDER}`,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                  flexShrink: 0,
                }
              },
                e('svg', { width: 20, height: 20, viewBox: '0 0 24 24', fill: 'none', stroke: item.accent, strokeWidth: 2.2, strokeLinecap: 'round', strokeLinejoin: 'round' },
                  e('path', { d: item.icon })
                )
              ),
              e('div', null,
                e('div', { style: { fontSize: 19, fontWeight: 800, color: PAL.INK, lineHeight: 1.15 } }, item.title),
                e('div', { style: { fontSize: 13.5, fontWeight: 500, color: PAL.SLATE, marginTop: 3 } }, item.sub)
              )
            ))
          )
        ),

        // Architectural Blueprint Footer Strip
        e('div', {
          className: 'cream-card',
          style: {
            borderRadius: 16,
            padding: '15px 22px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
          }
        },
          e('div', { className: 'mono', style: { fontSize: 13.5, fontWeight: 700, color: PAL.INK } }, 'MCP: runnova.ai/api/mcp'),
          e('div', { style: { width: 1, height: 16, background: PAL.BORDER } }),
          e('div', { className: 'mono', style: { fontSize: 13.5, fontWeight: 700, color: PAL.AMBER } }, 'CLI: nova pull / push'),
          e('div', { style: { width: 1, height: 16, background: PAL.BORDER } }),
          e('div', { className: 'mono', style: { fontSize: 13.5, fontWeight: 700, color: PAL.EMERALD } }, 'FREE: $0 / mo')
        )
      )
    );
  }

  // ---------------------------------------------------------------------------
  // MASTER STAGE COMPOSITOR
  // ---------------------------------------------------------------------------
  function NovaStage({ t }) {
    const cam = getCameraState(t);
    const activeBeat = VO_BEATS.find((b) => t >= b.start && t < b.end) || VO_BEATS[VO_BEATS.length - 1];
    const progressPct = clamp((t / TOTAL_DUR) * 100, 0, 100);

    return e('div', { className: 'stage-viewport' },
      e(DraftingGridBg, { t, camX: cam.x, camY: cam.y }),

      // Upright Camera World Container
      e('div', {
        className: 'scene-layer',
        style: {
          transform: `translate3d(${(-cam.x).toFixed(1)}px, ${(-cam.y).toFixed(1)}px, 0) scale(${cam.z.toFixed(4)})`,
          filter: cam.blurPx > 0.15 ? `blur(${cam.blurPx.toFixed(2)}px)` : 'none',
        }
      },
        e(Scene01, { t }),
        e(Scene02, { t }),
        e(Scene03, { t }),
        e(Scene04, { t }),
        e(Scene05, { t }),
        e(Scene06, { t }),
        e(Scene07, { t }),
        e(Scene08, { t }),
        e(Scene09, { t }),
        e(Scene10, { t }),
        e(Scene11, { t }),
        e(Scene12, { t })
      ),

      // Top 5px Warm Amber Progress Bar
      e('div', {
        style: {
          position: 'absolute',
          top: 0,
          left: 0,
          height: 5,
          width: `${progressPct.toFixed(2)}%`,
          background: `linear-gradient(90deg, ${PAL.AMBER}, ${PAL.AMBER_WARM})`,
          zIndex: 90,
        }
      }),

      // Bottom Frosted Ivory Caption Pill
      e('div', {
        className: 'ivory-pill',
        style: {
          position: 'absolute',
          left: 52,
          right: 52,
          bottom: 44,
          padding: '18px 28px',
          borderRadius: 20,
          textAlign: 'center',
          zIndex: 90,
        }
      },
        e('div', {
          style: {
            fontSize: 24,
            fontWeight: 600,
            color: PAL.INK,
            lineHeight: 1.32,
          }
        }, activeBeat.text)
      )
    );
  }

  // ---------------------------------------------------------------------------
  // DETERMINISTIC RENDER HOOK & INTERACTIVE PLAYER
  // ---------------------------------------------------------------------------
  function NovaPlayer() {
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
        const clamped = clamp(Number(tVal) || 0, 0, TOTAL_DUR);
        if (typeof ReactDOM.flushSync === 'function') {
          ReactDOM.flushSync(() => setTime(clamped));
        } else {
          setTime(clamped);
        }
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
        const dt = Math.min(0.05, (now - last) / 1000);
        last = now;
        const a = audioRef.current;
        if (a && !a.paused && !a.ended && a.readyState >= 2) {
          setTime(a.currentTime >= TOTAL_DUR ? 0 : a.currentTime);
        } else {
          setTime((prev) => (prev + dt >= TOTAL_DUR ? 0 : prev + dt));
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
      return e('div', { className: 'stage-shell' }, e(NovaStage, { t: time }));
    }

    return e('div', { style: { display: 'flex', flexDirection: 'column', alignItems: 'center', padding: '14px 0 28px' } },
      e('audio', {
        ref: audioRef,
        src: 'nova_launch_audio.m4a',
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
          boxShadow: '0 24px 80px rgba(15, 23, 42, 0.20)',
        },
      }, e(NovaStage, { t: time })),

      // Interactive Controls Bar
      e('div', {
        className: 'ivory-pill',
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
          style: { flex: 1, accentColor: PAL.AMBER, cursor: 'pointer' },
        }),
        e('span', { className: 'mono tabular', style: { fontSize: 13, color: PAL.SLATE, minWidth: 64, textAlign: 'right' } },
          `${time.toFixed(1)}s`
        )
      )
    );
  }

  const rootEl = document.getElementById('root');
  if (rootEl) {
    if (typeof ReactDOM.createRoot === 'function') {
      ReactDOM.createRoot(rootEl).render(e(NovaPlayer));
    } else {
      ReactDOM.render(e(NovaPlayer), rootEl);
    }
  }
})();
