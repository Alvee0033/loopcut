import React, { useState, useEffect, useRef, useCallback } from 'react';
// ============================================================================
// CONSTANTS & 15-SCENE STORY TIMELINE (4.2s per scene, 63.0s seamless loop)
// ============================================================================
const SCENE_DURATION = 4.2;
const SCENE_COUNT = 15;
const TOTAL_DURATION = SCENE_DURATION * SCENE_COUNT; // 63.0 seconds
const CROSSFADE_DURATION = 0.36;
const INK = '#231F20';
const SCENES = [
    {
        id: 1,
        code: '01',
        title: 'THE AI KING',
        subtitle: 'For 33 years, Jensen Huang reigned as the untouchable king of artificial intelligence.',
        sfx: 'chime',
        accent: '#F59E0B',
    },
    {
        id: 2,
        code: '02',
        title: 'BUILDING AN EMPIRE',
        subtitle: 'He grew Nvidia from a gaming startup into a multi-trillion-dollar AI powerhouse.',
        sfx: 'whoosh',
        accent: '#22C55E',
    },
    {
        id: 3,
        code: '03',
        title: 'THE $1.59T SHOCK',
        subtitle: 'Then in fourteen days of November 2026, he resigned as $1.59 trillion vanished.',
        sfx: 'shock',
        accent: '#EF4444',
    },
    {
        id: 4,
        code: '04',
        title: 'SHADOW IN SINGAPORE',
        subtitle: 'It began with Megaspeed, a Singapore cloud firm whose assets jumped from $33M to $3B.',
        sfx: 'inflate',
        accent: '#14B8A6',
    },
    {
        id: 5,
        code: '05',
        title: 'THE RESTRICTED ROUTE',
        subtitle: 'Investigators suspected its Malaysian arm was funneling restricted Nvidia AI chips to China.',
        sfx: 'whoosh',
        accent: '#F97316',
    },
    {
        id: 6,
        code: '06',
        title: 'MEET ALICE HUANG',
        subtitle: "Behind the firm stood executive Alice Huang, who grew close to Nvidia's CEO.",
        sfx: 'chime',
        accent: '#F43F5E',
    },
    {
        id: 7,
        code: '07',
        title: 'THE INTELLIGENCE ALERT',
        subtitle: 'U.S. intelligence concluded she was a suspected Chinese asset sending secrets to Beijing.',
        sfx: 'stamp',
        accent: '#6366F1',
    },
    {
        id: 8,
        code: '08',
        title: 'THE SECRET MEMO',
        subtitle: 'Secretary of State Marco Rubio drafted a May 2026 warning memo briefing the White House.',
        sfx: 'paper',
        accent: '#D97706',
    },
    {
        id: 9,
        code: '09',
        title: 'NO WARNING GIVEN',
        subtitle: 'Yet Washington never warned Jensen, even as he lobbied to ease China chip exports.',
        sfx: 'whoosh',
        accent: '#EF4444',
    },
    {
        id: 10,
        code: '10',
        title: 'OCT 29: THE LEAK',
        subtitle: 'On October 29, The New York Times exposed the link. Nvidia called them routine meetings.',
        sfx: 'paper',
        accent: '#E11D48',
    },
    {
        id: 11,
        code: '11',
        title: 'NOV 5: CONGRESS STEPS IN',
        subtitle: 'By November 5, House committee chairs demanded a closed-door national security briefing.',
        sfx: 'gavel',
        accent: '#DC2626',
    },
    {
        id: 12,
        code: '12',
        title: 'NOV 8: THE CONFESSION',
        subtitle: 'On November 8, Jensen admitted the affair. Shockingly, the board still stood behind him.',
        sfx: 'shield',
        accent: '#10B981',
    },
    {
        id: 13,
        code: '13',
        title: 'NOV 11: SHIELD SHATTERED',
        subtitle: 'Then November 11 broke everything: reports revealed affairs with a Nvidia VP and another staffer.',
        sfx: 'shatter',
        accent: '#EF4444',
    },
    {
        id: 14,
        code: '14',
        title: 'NOV 12: THE EXIT',
        subtitle: 'Within hours, corporate governance won out. On November 12, Jensen Huang resigned.',
        sfx: 'softChime',
        accent: '#94A3B8',
    },
    {
        id: 15,
        code: '15',
        title: 'THE KINGDOM CONTINUES',
        subtitle: 'Interim CEO Colette Kress posted doubled revenue, yet the real test without its king has just begun.',
        sfx: 'chime',
        accent: '#22C55E',
    },
];
// ============================================================================
// ANIMATION MATH & EASING UTILITIES
// ============================================================================
const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const lerp = (a, b, t) => a + (b - a) * clamp(t, 0, 1);
const easeOutCubic = (t) => 1 - Math.pow(1 - clamp(t, 0, 1), 3);
const easeInOutCubic = (t) => {
    const x = clamp(t, 0, 1);
    return x < 0.5 ? 4 * x * x * x : 1 - Math.pow(-2 * x + 2, 3) / 2;
};
const easeOutBack = (t) => {
    const x = clamp(t, 0, 1);
    const c1 = 1.70158;
    const c3 = c1 + 1;
    return 1 + c3 * Math.pow(x - 1, 3) + c1 * Math.pow(x - 1, 2);
};
const easeOutElastic = (t) => {
    const x = clamp(t, 0, 1);
    if (x === 0 || x === 1)
        return x;
    return Math.pow(2, -9 * x) * Math.sin((x * 10 - 0.75) * ((2 * Math.PI) / 3)) + 1;
};
// Natural blink generator + interactive click blink override
const getBlinkScale = (t, offset = 0, reactionPulse = 0) => {
    if (reactionPulse > 0.35 && reactionPulse < 0.78) {
        const bp = (reactionPulse - 0.35) / 0.43;
        return 1 - Math.sin(bp * Math.PI) * 0.9;
    }
    const cycle = (t + offset) % 3.2;
    if (cycle > 3.04 && cycle < 3.19) {
        const p = (cycle - 3.04) / 0.15;
        return 1 - Math.sin(p * Math.PI) * 0.92;
    }
    return 1;
};
// ============================================================================
// SILENTLY UNLOCKED PROCEDURAL WEB AUDIO CARTOON SFX ENGINE
// ============================================================================
class SubtleAudioEngine {
    constructor() {
        this.ctx = null;
        this.unlocked = false;
    }
    unlock() {
        try {
            if (!this.ctx) {
                const AudioCtx = window.AudioContext || window.webkitAudioContext;
                if (!AudioCtx)
                    return;
                this.ctx = new AudioCtx();
            }
            if (this.ctx.state === 'suspended') {
                this.ctx.resume();
            }
            this.unlocked = true;
        }
        catch {
            // Silently ignore browser audio policies
        }
    }
    play(type) {
        if (!this.unlocked || !this.ctx || this.ctx.state !== 'running')
            return;
        const ctx = this.ctx;
        const now = ctx.currentTime;
        try {
            switch (type) {
                case 'sparkle': {
                    [880, 1174.66, 1567.98].forEach((freq, i) => {
                        const osc = ctx.createOscillator();
                        const gain = ctx.createGain();
                        osc.type = 'sine';
                        const st = now + i * 0.035;
                        osc.frequency.setValueAtTime(freq, st);
                        gain.gain.setValueAtTime(0.001, st);
                        gain.gain.linearRampToValueAtTime(0.08, st + 0.01);
                        gain.gain.exponentialRampToValueAtTime(0.001, st + 0.22);
                        osc.connect(gain);
                        gain.connect(ctx.destination);
                        osc.start(st);
                        osc.stop(st + 0.24);
                    });
                    break;
                }
                case 'chime': {
                    [523.25, 659.25, 783.99].forEach((freq, i) => {
                        const osc = ctx.createOscillator();
                        const gain = ctx.createGain();
                        osc.type = 'triangle';
                        const st = now + i * 0.06;
                        osc.frequency.setValueAtTime(freq, st);
                        gain.gain.setValueAtTime(0.001, st);
                        gain.gain.linearRampToValueAtTime(0.09, st + 0.015);
                        gain.gain.exponentialRampToValueAtTime(0.001, st + 0.34);
                        osc.connect(gain);
                        gain.connect(ctx.destination);
                        osc.start(st);
                        osc.stop(st + 0.36);
                    });
                    break;
                }
                case 'softChime': {
                    [440, 392].forEach((freq, i) => {
                        const osc = ctx.createOscillator();
                        const gain = ctx.createGain();
                        osc.type = 'sine';
                        const st = now + i * 0.16;
                        osc.frequency.setValueAtTime(freq, st);
                        gain.gain.setValueAtTime(0.001, st);
                        gain.gain.linearRampToValueAtTime(0.08, st + 0.02);
                        gain.gain.exponentialRampToValueAtTime(0.001, st + 0.48);
                        osc.connect(gain);
                        gain.connect(ctx.destination);
                        osc.start(st);
                        osc.stop(st + 0.5);
                    });
                    break;
                }
                case 'whoosh': {
                    const len = Math.floor(ctx.sampleRate * 0.22);
                    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
                    const data = buf.getChannelData(0);
                    for (let i = 0; i < len; i++) {
                        data[i] = (Math.random() * 2 - 1) * Math.sin((i / len) * Math.PI);
                    }
                    const src = ctx.createBufferSource();
                    src.buffer = buf;
                    const bp = ctx.createBiquadFilter();
                    bp.type = 'bandpass';
                    bp.frequency.setValueAtTime(420, now);
                    bp.frequency.exponentialRampToValueAtTime(1400, now + 0.12);
                    bp.frequency.exponentialRampToValueAtTime(480, now + 0.21);
                    const gain = ctx.createGain();
                    gain.gain.setValueAtTime(0.09, now);
                    src.connect(bp);
                    bp.connect(gain);
                    gain.connect(ctx.destination);
                    src.start(now);
                    break;
                }
                case 'paper': {
                    const len = Math.floor(ctx.sampleRate * 0.11);
                    const buf = ctx.createBuffer(1, len, ctx.sampleRate);
                    const data = buf.getChannelData(0);
                    for (let i = 0; i < len; i++) {
                        data[i] = (Math.random() * 2 - 1) * Math.exp(-i / (len * 0.35));
                    }
                    const src = ctx.createBufferSource();
                    src.buffer = buf;
                    const hp = ctx.createBiquadFilter();
                    hp.type = 'highpass';
                    hp.frequency.setValueAtTime(1900, now);
                    const gain = ctx.createGain();
                    gain.gain.setValueAtTime(0.11, now);
                    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.11);
                    src.connect(hp);
                    hp.connect(gain);
                    gain.connect(ctx.destination);
                    src.start(now);
                    break;
                }
                case 'gavel': {
                    [340, 560].forEach((freq, i) => {
                        const osc = ctx.createOscillator();
                        const gain = ctx.createGain();
                        osc.type = 'triangle';
                        osc.frequency.setValueAtTime(freq, now);
                        osc.frequency.exponentialRampToValueAtTime(freq * 0.65, now + 0.085);
                        gain.gain.setValueAtTime(i === 0 ? 0.15 : 0.08, now);
                        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.1);
                        osc.connect(gain);
                        gain.connect(ctx.destination);
                        osc.start(now);
                        osc.stop(now + 0.11);
                    });
                    break;
                }
                case 'stamp':
                case 'shock': {
                    const osc = ctx.createOscillator();
                    const gain = ctx.createGain();
                    osc.type = 'sine';
                    osc.frequency.setValueAtTime(type === 'shock' ? 260 : 185, now);
                    osc.frequency.exponentialRampToValueAtTime(62, now + 0.16);
                    gain.gain.setValueAtTime(0.16, now);
                    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.2);
                    osc.connect(gain);
                    gain.connect(ctx.destination);
                    osc.start(now);
                    osc.stop(now + 0.22);
                    break;
                }
                case 'inflate': {
                    const osc = ctx.createOscillator();
                    const gain = ctx.createGain();
                    osc.type = 'sine';
                    osc.frequency.setValueAtTime(220, now);
                    osc.frequency.exponentialRampToValueAtTime(640, now + 0.24);
                    gain.gain.setValueAtTime(0.001, now);
                    gain.gain.linearRampToValueAtTime(0.1, now + 0.03);
                    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.26);
                    osc.connect(gain);
                    gain.connect(ctx.destination);
                    osc.start(now);
                    osc.stop(now + 0.28);
                    break;
                }
                case 'shield': {
                    [440, 659.25].forEach((freq, i) => {
                        const osc = ctx.createOscillator();
                        const gain = ctx.createGain();
                        osc.type = 'sine';
                        osc.frequency.setValueAtTime(freq, now + i * 0.05);
                        gain.gain.setValueAtTime(0.08, now + i * 0.05);
                        gain.gain.exponentialRampToValueAtTime(0.001, now + 0.35);
                        osc.connect(gain);
                        gain.connect(ctx.destination);
                        osc.start(now + i * 0.05);
                        osc.stop(now + 0.36);
                    });
                    break;
                }
                case 'shatter': {
                    [1320, 990, 740, 520].forEach((freq, i) => {
                        const osc = ctx.createOscillator();
                        const gain = ctx.createGain();
                        osc.type = 'triangle';
                        const st = now + i * 0.03;
                        osc.frequency.setValueAtTime(freq, st);
                        osc.frequency.exponentialRampToValueAtTime(freq * 0.72, st + 0.14);
                        gain.gain.setValueAtTime(0.09, st);
                        gain.gain.exponentialRampToValueAtTime(0.001, st + 0.16);
                        osc.connect(gain);
                        gain.connect(ctx.destination);
                        osc.start(st);
                        osc.stop(st + 0.18);
                    });
                    break;
                }
                default:
                    break;
            }
        }
        catch {
            // Ignore audio errors
        }
    }
}
// ============================================================================
// SHARED STORYBOOK VECTOR PROPS & DECORATIONS
// ============================================================================
const FourPointStar = ({ x, y, size = 14, t = 0, phase = 0, color = '#FEF08A', stroke = '#F59E0B' }) => {
    const s = 0.72 + Math.sin(t * 3.8 + phase) * 0.32;
    const r = Math.sin(t * 1.4 + phase) * 8;
    return (React.createElement("g", { transform: `translate(${x}, ${y}) rotate(${r}) scale(${s})` },
        React.createElement("path", { d: `M 0 ${-size} Q ${size * 0.22} ${-size * 0.22} ${size} 0 Q ${size * 0.22} ${size * 0.22} 0 ${size} Q ${-size * 0.22} ${size * 0.22} ${-size} 0 Q ${-size * 0.22} ${-size * 0.22} 0 ${-size} Z`, fill: color, stroke: stroke, strokeWidth: "1.2" })));
};
const AmbientLightMotes = ({ t, color = '#FEF3C7', count = 9 }) => {
    const motes = [
        { x: 58, y: 120, r: 4, spd: 18, ph: 0.2 },
        { x: 472, y: 165, r: 5, spd: 14, ph: 1.4 },
        { x: 112, y: 310, r: 3.5, spd: 21, ph: 2.5 },
        { x: 432, y: 360, r: 4.5, spd: 16, ph: 0.9 },
        { x: 74, y: 520, r: 3.5, spd: 19, ph: 3.1 },
        { x: 488, y: 510, r: 4, spd: 15, ph: 4.0 },
        { x: 245, y: 92, r: 3.2, spd: 22, ph: 1.8 },
        { x: 348, y: 230, r: 3.8, spd: 17, ph: 2.9 },
        { x: 182, y: 635, r: 4.2, spd: 13, ph: 0.6 },
    ];
    return (React.createElement("g", { pointerEvents: "none" }, motes.slice(0, count).map((m, idx) => {
        const yy = ((m.y - t * m.spd) % 720 + 720) % 720;
        const xx = m.x + Math.sin(t * 1.6 + m.ph) * 14;
        const op = 0.22 + (Math.sin(t * 2.8 + m.ph) + 1) * 0.22;
        return React.createElement("circle", { key: idx, cx: xx, cy: yy, r: m.r, fill: color, opacity: op });
    })));
};
const RoundedSkyWindow = ({ idPrefix, x, y, width, height, t, skyTop = '#7DD3FC', skyBottom = '#E0F2FE', children }) => {
    const c1 = ((t * 16) % (width + 90)) - 45;
    const c2 = ((t * 10 + width * 0.55) % (width + 90)) - 45;
    return (React.createElement("g", { transform: `translate(${x}, ${y})` },
        React.createElement("defs", null,
            React.createElement("clipPath", { id: `${idPrefix}-wclip` },
                React.createElement("rect", { x: "8", y: "8", width: width - 16, height: height - 16, rx: "14" })),
            React.createElement("linearGradient", { id: `${idPrefix}-wsky`, x1: "0", y1: "0", x2: "0", y2: "1" },
                React.createElement("stop", { offset: "0%", stopColor: skyTop }),
                React.createElement("stop", { offset: "100%", stopColor: skyBottom }))),
        React.createElement("rect", { x: "4", y: "7", width: width, height: height, rx: "20", fill: "#7C5238", opacity: "0.2" }),
        React.createElement("rect", { x: "0", y: "0", width: width, height: height, rx: "20", fill: "#4FA3F7", stroke: INK, strokeWidth: "2.8" }),
        React.createElement("rect", { x: "8", y: "8", width: width - 16, height: height - 16, rx: "13", fill: `url(#${idPrefix}-wsky)`, stroke: "#2B72B8", strokeWidth: "1.6" }),
        React.createElement("g", { clipPath: `url(#${idPrefix}-wclip)` },
            React.createElement("circle", { cx: width - 44, cy: "40", r: "22", fill: "#FEF08A", opacity: "0.4" }),
            React.createElement("circle", { cx: width - 44, cy: "40", r: "14", fill: "#FBBF24", stroke: "#EA580C", strokeWidth: "1.6" }),
            React.createElement("g", { transform: `translate(${c1}, 46)` },
                React.createElement("path", { d: "M -24 8 Q -24 -5 -10 -5 Q -4 -16 12 -11 Q 24 -13 26 0 Q 34 0 34 8 Z", fill: "#FFFFFF", opacity: "0.94" })),
            React.createElement("g", { transform: `translate(${c2}, 82) scale(0.78)` },
                React.createElement("path", { d: "M -24 8 Q -24 -5 -10 -5 Q -4 -16 12 -11 Q 24 -13 26 0 Q 34 0 34 8 Z", fill: "#FFFFFF", opacity: "0.86" })),
            children),
        React.createElement("line", { x1: width / 2, y1: "8", x2: width / 2, y2: height - 8, stroke: "#FFFFFF", strokeWidth: "4.5", opacity: "0.9" }),
        React.createElement("line", { x1: "8", y1: height * 0.56, x2: width - 8, y2: height * 0.56, stroke: "#FFFFFF", strokeWidth: "4.5", opacity: "0.9" }),
        React.createElement("rect", { x: "-7", y: height - 9, width: width + 14, height: "14", rx: "7", fill: "#7CC0FF", stroke: INK, strokeWidth: "2.6" })));
};
const TearOffCalendar = ({ x, y, month, day, scale = 1, tearProgress = 0 }) => (React.createElement("g", { transform: `translate(${x}, ${y}) scale(${scale})` },
    React.createElement("rect", { x: "4", y: "6", width: "76", height: "84", rx: "12", fill: "#5A3926", opacity: "0.22" }),
    React.createElement("rect", { x: "0", y: "0", width: "76", height: "84", rx: "12", fill: "#FFFDF9", stroke: INK, strokeWidth: "2.6" }),
    React.createElement("path", { d: "M 1.5 12 Q 1.5 1.5 12 1.5 L 64 1.5 Q 74.5 1.5 74.5 12 L 74.5 27 L 1.5 27 Z", fill: "#E63946", stroke: INK, strokeWidth: "2.4" }),
    React.createElement("rect", { x: "16", y: "-7", width: "8", height: "16", rx: "4", fill: "#CBD5E1", stroke: INK, strokeWidth: "2.2" }),
    React.createElement("rect", { x: "52", y: "-7", width: "8", height: "16", rx: "4", fill: "#CBD5E1", stroke: INK, strokeWidth: "2.2" }),
    React.createElement("text", { x: "38", y: "19", textAnchor: "middle", fill: "#FFFFFF", fontSize: "12.5", fontWeight: "900", letterSpacing: "1" }, month),
    React.createElement("text", { x: "38", y: "65", textAnchor: "middle", fill: INK, fontSize: day.length > 2 ? '23' : '32', fontWeight: "900" }, day),
    tearProgress > 0.04 && tearProgress < 0.96 && (React.createElement("g", { transform: `translate(${tearProgress * 95}, ${tearProgress * 105}) rotate(${tearProgress * 58})`, opacity: 1 - tearProgress },
        React.createElement("rect", { x: "3", y: "27", width: "70", height: "54", rx: "6", fill: "#FFFFFF", stroke: INK, strokeWidth: "2" }),
        React.createElement("line", { x1: "16", y1: "45", x2: "60", y2: "45", stroke: "#CBD5E1", strokeWidth: "3.5", strokeLinecap: "round" }),
        React.createElement("line", { x1: "16", y1: "59", x2: "48", y2: "59", stroke: "#E2E8F0", strokeWidth: "3.5", strokeLinecap: "round" })))));
const GlowingAiChip = ({ x = 0, y = 0, scale = 1, t = 0 }) => {
    const pulse = 0.85 + Math.sin(t * 5.2) * 0.15;
    return (React.createElement("g", { transform: `translate(${x}, ${y}) scale(${scale})` },
        React.createElement("circle", { cx: "0", cy: "0", r: "36", fill: "#4ADE80", opacity: 0.34 * pulse }),
        React.createElement("circle", { cx: "0", cy: "0", r: "26", fill: "#86EFAC", opacity: 0.45 * pulse }),
        [-13, -4.5, 4.5, 13].map((p) => (React.createElement("g", { key: p, stroke: "#F59E0B", strokeWidth: "3.2", strokeLinecap: "round" },
            React.createElement("line", { x1: p, y1: "-24", x2: p, y2: "-18" }),
            React.createElement("line", { x1: p, y1: "18", x2: p, y2: "24" }),
            React.createElement("line", { x1: "-24", y1: p, x2: "-18", y2: p }),
            React.createElement("line", { x1: "18", y1: p, x2: "24", y2: p })))),
        React.createElement("rect", { x: "-19", y: "-19", width: "38", height: "38", rx: "8", fill: "#16A34A", stroke: INK, strokeWidth: "2.6" }),
        React.createElement("rect", { x: "-11", y: "-11", width: "22", height: "22", rx: "4.5", fill: "#86EFAC", stroke: "#14532D", strokeWidth: "1.6" }),
        React.createElement("text", { x: "0", y: "4", textAnchor: "middle", fill: "#14532D", fontSize: "11", fontWeight: "900" }, "AI"),
        React.createElement(FourPointStar, { x: 24, y: -23, size: 9, t: t }),
        React.createElement(FourPointStar, { x: -23, y: 20, size: 6, t: t, phase: 1.7 })));
};
const EmptyExecutiveChair = ({ x = 350, y = 520, scale = 1 }) => (React.createElement("g", { transform: `translate(${x}, ${y}) scale(${scale})` },
    React.createElement("ellipse", { cx: "0", cy: "128", rx: "64", ry: "12", fill: "#231F20", opacity: "0.2" }),
    React.createElement("rect", { x: "-7", y: "58", width: "14", height: "52", fill: "#64748B", stroke: INK, strokeWidth: "2.4" }),
    React.createElement("path", { d: "M -48 118 L 0 102 L 48 118", fill: "none", stroke: "#475569", strokeWidth: "7", strokeLinecap: "round" }),
    React.createElement("circle", { cx: "-48", cy: "121", r: "6", fill: "#1E293B", stroke: INK, strokeWidth: "2" }),
    React.createElement("circle", { cx: "0", cy: "122", r: "6", fill: "#1E293B", stroke: INK, strokeWidth: "2" }),
    React.createElement("circle", { cx: "48", cy: "121", r: "6", fill: "#1E293B", stroke: INK, strokeWidth: "2" }),
    React.createElement("rect", { x: "-54", y: "44", width: "108", height: "18", rx: "8", fill: "#B57B4C", stroke: INK, strokeWidth: "2.6" }),
    React.createElement("rect", { x: "-62", y: "14", width: "15", height: "36", rx: "7", fill: "#9A6338", stroke: INK, strokeWidth: "2.4" }),
    React.createElement("rect", { x: "47", y: "14", width: "15", height: "36", rx: "7", fill: "#9A6338", stroke: INK, strokeWidth: "2.4" }),
    React.createElement("rect", { x: "-46", y: "-76", width: "92", height: "124", rx: "20", fill: "#C98D5B", stroke: INK, strokeWidth: "2.8" }),
    React.createElement("g", null,
        React.createElement("path", { d: "M -48 -58 Q -68 -10 -60 44 Q -48 50 -40 40 L -36 -20 Z", fill: "#1F232B", stroke: INK, strokeWidth: "2.6" }),
        React.createElement("path", { d: "M 48 -58 Q 68 -10 60 44 Q 48 50 40 40 L 36 -20 Z", fill: "#1F232B", stroke: INK, strokeWidth: "2.6" }),
        React.createElement("path", { d: "M -48 -60 Q -26 -76 0 -70 Q 26 -76 48 -60 L 54 44 Q 30 52 14 42 L 8 -14 L -8 -14 L -14 42 Q -30 52 -54 44 Z", fill: "#2C313C", stroke: INK, strokeWidth: "2.8", strokeLinejoin: "round" }),
        React.createElement("path", { d: "M -24 -68 L -35 -38 L -13 -24 L -15 -65 Z", fill: "#3F4654", stroke: INK, strokeWidth: "2" }),
        React.createElement("path", { d: "M 24 -68 L 35 -38 L 13 -24 L 15 -65 Z", fill: "#3F4654", stroke: INK, strokeWidth: "2" }),
        React.createElement("circle", { cx: "-28", cy: "-41", r: "3", fill: "#E2E8F0" }),
        React.createElement("circle", { cx: "28", cy: "-41", r: "3", fill: "#E2E8F0" }),
        React.createElement("line", { x1: "23", y1: "-24", x2: "29", y2: "39", stroke: "#CBD5E1", strokeWidth: "3", strokeDasharray: "3.5 2.5" }))));
// ============================================================================
// EXPRESSIVE MOUTH RENDERER (LIP-SYNC & 5 MOODS)
// ============================================================================
const CharacterMouth = ({ x = 0, y = 0, mood = 'confident', isTalking = false, t = 0 }) => {
    if (isTalking) {
        const phase = Math.floor((t * 11) % 4);
        if (phase === 1) {
            return (React.createElement("g", { transform: `translate(${x}, ${y})` },
                React.createElement("path", { d: "M -11 -2 Q 0 11 11 -2 Q 0 -4 -11 -2 Z", fill: "#7D282E", stroke: INK, strokeWidth: "2.2" }),
                React.createElement("path", { d: "M -7 -1 Q 0 1.5 7 -1", stroke: "#FFFFFF", strokeWidth: "2.5", strokeLinecap: "round", fill: "none" })));
        }
        if (phase === 2) {
            return (React.createElement("g", { transform: `translate(${x}, ${y})` },
                React.createElement("ellipse", { cx: "0", cy: "3", rx: "7.5", ry: "6.5", fill: "#7D282E", stroke: INK, strokeWidth: "2.2" }),
                React.createElement("ellipse", { cx: "0", cy: "7", rx: "4", ry: "2", fill: "#F472B6" })));
        }
        if (phase === 3) {
            return (React.createElement("path", { d: `M ${x - 9} ${y} Q ${x} ${y + 7} ${x + 9} ${y}`, fill: "#7D282E", stroke: INK, strokeWidth: "2.4", strokeLinecap: "round" }));
        }
    }
    switch (mood) {
        case 'shocked':
            return React.createElement("ellipse", { cx: x, cy: y + 4, rx: "8", ry: "10.5", fill: "#732026", stroke: INK, strokeWidth: "2.4" });
        case 'worried':
            return (React.createElement("path", { d: `M ${x - 11} ${y + 5} Q ${x - 5} ${y - 1} ${x} ${y + 4} Q ${x + 5} ${y + 8} ${x + 11} ${y + 2}`, fill: "none", stroke: INK, strokeWidth: "2.6", strokeLinecap: "round" }));
        case 'somber':
            return (React.createElement("path", { d: `M ${x - 9} ${y + 5} Q ${x} ${y} ${x + 9} ${y + 5}`, fill: "none", stroke: INK, strokeWidth: "2.6", strokeLinecap: "round" }));
        case 'joyful':
            return (React.createElement("g", { transform: `translate(${x}, ${y})` },
                React.createElement("path", { d: "M -13 -1 Q 0 13 13 -1 Z", fill: "#FFFFFF", stroke: INK, strokeWidth: "2.3", strokeLinejoin: "round" })));
        case 'confident':
        default:
            return (React.createElement("path", { d: `M ${x - 10} ${y} Q ${x} ${y + 9} ${x + 10} ${y - 1}`, fill: "none", stroke: INK, strokeWidth: "2.6", strokeLinecap: "round" }));
    }
};
// ============================================================================
// HIERARCHICAL 60FPS SVG CHARACTER RIGS
// ============================================================================
const JensenRig = ({ x = 270, y = 480, scale = 1, facing = 1, pose = 'idle', mood = 'confident', isTalking = false, sweat = false, showLegs = true, reactionPulse = 0, t = 0, }) => {
    const breatheY = Math.sin(t * 2.8) * 2.4;
    const walkCycle = pose === 'walk' ? Math.sin(t * 8.6) : 0;
    const walkBounce = pose === 'walk' ? Math.abs(Math.sin(t * 8.6)) * -10 : 0;
    const reactionHop = -Math.sin(reactionPulse * Math.PI) * 14;
    const panicJitter = pose === 'shocked' || pose === 'stagger' ? Math.sin(t * 24) * 1.8 : 0;
    let headRot = Math.sin(t * 2.3) * 2.5 + Math.sin(reactionPulse * Math.PI * 2) * 5;
    if (isTalking)
        headRot += Math.sin(t * 7.2) * 3;
    if (pose === 'shocked' || pose === 'stagger')
        headRot = -7 + Math.sin(t * 16) * 2.5;
    if (pose === 'holdMemo' || pose === 'deskLean')
        headRot = 7 + Math.sin(t * 3.5) * 2;
    if (pose === 'waveGoodbye')
        headRot = 5 + Math.sin(t * 3.2) * 3;
    if (pose === 'walk')
        headRot = Math.sin(t * 8.6) * 3.2;
    const leftLegRot = pose === 'walk' ? walkCycle * 27 : pose === 'stagger' ? -14 : 0;
    const rightLegRot = pose === 'walk' ? -walkCycle * 27 : pose === 'stagger' ? 16 : 0;
    let lShoulder = 12 + Math.sin(t * 2.5) * 3;
    let lElbow = -14;
    let rShoulder = -12 - Math.sin(t * 2.5) * 3;
    let rElbow = 14;
    let rHand = 'open';
    if (pose === 'presentChip') {
        lShoulder = 22 + Math.sin(t * 3.2) * 6;
        lElbow = -38;
        rShoulder = -78 + Math.sin(t * 2.8) * 4;
        rElbow = -58 + Math.sin(t * 2.8) * 4;
        rHand = 'chip';
    }
    else if (pose === 'lobbyPoint') {
        lShoulder = 16 + Math.sin(t * 3.5) * 5;
        lElbow = -28;
        rShoulder = -68 + Math.sin(t * 5.2) * 5;
        rElbow = -92 + Math.sin(t * 5.2) * 6;
        rHand = 'pointUp';
    }
    else if (pose === 'shocked' || pose === 'stagger') {
        lShoulder = 104 + Math.sin(t * 16) * 6;
        lElbow = 52;
        rShoulder = -104 - Math.sin(t * 16) * 6;
        rElbow = -52;
    }
    else if (pose === 'holdMemo') {
        lShoulder = -18 + Math.sin(t * 6) * 2;
        lElbow = -56;
        rShoulder = 18 - Math.sin(t * 6) * 2;
        rElbow = 56;
    }
    else if (pose === 'deskLean') {
        lShoulder = 28;
        lElbow = -44;
        rShoulder = -28;
        rElbow = 44;
    }
    else if (pose === 'waveGoodbye') {
        lShoulder = 14;
        lElbow = -16;
        rShoulder = -120 + Math.sin(t * 7.2) * 10;
        rElbow = -44 + Math.sin(t * 7.2) * 22;
        rHand = 'wave';
    }
    else if (pose === 'walk') {
        lShoulder = -walkCycle * 30;
        lElbow = -16 - Math.max(0, walkCycle) * 18;
        rShoulder = walkCycle * 30;
        rElbow = 16 + Math.max(0, -walkCycle) * 18;
    }
    const blinkY = getBlinkScale(t, 0.25, reactionPulse);
    const browLift = mood === 'shocked' ? -7 : mood === 'worried' ? -2 : mood === 'joyful' ? -3 : 0;
    const browTilt = mood === 'worried' ? 14 : mood === 'somber' ? 11 : mood === 'shocked' ? -9 : 0;
    const sweatPhase = (t * 1.25) % 1;
    const sweatY = -98 + sweatPhase * 38;
    const sweatOp = sweatPhase < 0.78 ? 1 : (1 - sweatPhase) / 0.22;
    return (React.createElement("g", { transform: `translate(${x + panicJitter}, ${y + walkBounce + reactionHop}) scale(${scale * facing}, ${scale})` },
        showLegs && (React.createElement("ellipse", { cx: "0", cy: "148", rx: pose === 'walk' ? 46 : 56, ry: "11", fill: "#231F20", opacity: "0.2" })),
        showLegs && (React.createElement("g", { transform: "translate(0, 58)" },
            React.createElement("g", { transform: `translate(-18, 0) rotate(${leftLegRot})` },
                React.createElement("rect", { x: "-13", y: "0", width: "26", height: "76", rx: "12", fill: "#292E3A", stroke: INK, strokeWidth: "2.8" }),
                React.createElement("path", { d: "M -14 70 L 18 70 Q 27 70 27 83 L -14 83 Q -19 83 -19 76 Z", fill: "#1C1F26", stroke: INK, strokeWidth: "2.6" }),
                React.createElement("line", { x1: "-15", y1: "80", x2: "24", y2: "80", stroke: "#E2E8F0", strokeWidth: "2.5", strokeLinecap: "round" })),
            React.createElement("g", { transform: `translate(18, 0) rotate(${rightLegRot})` },
                React.createElement("rect", { x: "-13", y: "0", width: "26", height: "76", rx: "12", fill: "#222630", stroke: INK, strokeWidth: "2.8" }),
                React.createElement("path", { d: "M -14 70 L 18 70 Q 27 70 27 83 L -14 83 Q -19 83 -19 76 Z", fill: "#1C1F26", stroke: INK, strokeWidth: "2.6" }),
                React.createElement("line", { x1: "-15", y1: "80", x2: "24", y2: "80", stroke: "#E2E8F0", strokeWidth: "2.5", strokeLinecap: "round" })))),
        React.createElement("g", { transform: `translate(0, ${breatheY})` },
            React.createElement("g", { transform: `translate(-44, -22) rotate(${lShoulder})` },
                React.createElement("rect", { x: "-14", y: "-6", width: "26", height: "54", rx: "13", fill: "#2B2F39", stroke: INK, strokeWidth: "2.8" }),
                React.createElement("g", { transform: `translate(-1, 42) rotate(${lElbow})` },
                    React.createElement("rect", { x: "-12", y: "-4", width: "24", height: "48", rx: "12", fill: "#252932", stroke: INK, strokeWidth: "2.8" }),
                    React.createElement("g", { transform: "translate(0, 44)" },
                        React.createElement("circle", { cx: "0", cy: "4", r: "12", fill: "#F6C5A2", stroke: INK, strokeWidth: "2.4" }),
                        React.createElement("ellipse", { cx: "9", cy: "-1", rx: "4.5", ry: "6.5", transform: "rotate(28 9 -1)", fill: "#F6C5A2", stroke: INK, strokeWidth: "2.2" })))),
            React.createElement("g", { transform: `translate(44, -22) rotate(${rShoulder})` },
                React.createElement("rect", { x: "-12", y: "-6", width: "26", height: "54", rx: "13", fill: "#2B2F39", stroke: INK, strokeWidth: "2.8" }),
                React.createElement("g", { transform: `translate(1, 42) rotate(${rElbow})` },
                    React.createElement("rect", { x: "-12", y: "-4", width: "24", height: "48", rx: "12", fill: "#252932", stroke: INK, strokeWidth: "2.8" }),
                    React.createElement("g", { transform: "translate(0, 44)" }, rHand === 'pointUp' ? (React.createElement("g", { transform: "rotate(158)" },
                        React.createElement("circle", { cx: "0", cy: "2", r: "11", fill: "#F6C5A2", stroke: INK, strokeWidth: "2.4" }),
                        React.createElement("rect", { x: "-4", y: "-24", width: "8.5", height: "23", rx: "4.2", fill: "#F6C5A2", stroke: INK, strokeWidth: "2.2" }),
                        React.createElement("ellipse", { cx: "-8", cy: "2", rx: "4.5", ry: "6", fill: "#F6C5A2", stroke: INK, strokeWidth: "2" }))) : rHand === 'chip' ? (React.createElement("g", null,
                        React.createElement("circle", { cx: "0", cy: "4", r: "12", fill: "#F6C5A2", stroke: INK, strokeWidth: "2.4" }),
                        React.createElement("g", { transform: "translate(15, 18) rotate(134)" },
                            React.createElement(GlowingAiChip, { x: 0, y: 0, scale: 1.12, t: t })))) : rHand === 'wave' ? (React.createElement("g", { transform: "rotate(165)" },
                        React.createElement("circle", { cx: "0", cy: "3", r: "12", fill: "#F6C5A2", stroke: INK, strokeWidth: "2.4" }),
                        [-9, -3, 3, 9].map((fx, idx) => (React.createElement("rect", { key: idx, x: fx - 2.6, y: idx === 0 || idx === 3 ? -12 : -17, width: "5.2", height: "15", rx: "2.6", fill: "#F6C5A2", stroke: INK, strokeWidth: "1.9" }))))) : (React.createElement("g", null,
                        React.createElement("circle", { cx: "0", cy: "4", r: "12", fill: "#F6C5A2", stroke: INK, strokeWidth: "2.4" }),
                        React.createElement("ellipse", { cx: "-9", cy: "-1", rx: "4.5", ry: "6.5", transform: "rotate(-28 -9 -1)", fill: "#F6C5A2", stroke: INK, strokeWidth: "2.2" })))))),
            React.createElement("path", { d: "M -46 -26 Q -44 -42 -16 -44 L 16 -44 Q 44 -42 46 -26 L 52 68 Q 52 76 42 76 L -42 76 Q -52 76 -52 68 Z", fill: "#2D323E", stroke: INK, strokeWidth: "3", strokeLinejoin: "round" }),
            React.createElement("path", { d: "M -40 -22 Q -38 -36 -18 -38 L -24 68 L -44 68 Z", fill: "#404757", opacity: "0.68" }),
            React.createElement("path", { d: "M -17 -43 L 0 -2 L 17 -43 Z", fill: "#1A1D24", stroke: INK, strokeWidth: "2.2" }),
            React.createElement("path", { d: "M -17 -43 L -35 -18 L -8 -4 L -13 -42 Z", fill: "#3B4251", stroke: INK, strokeWidth: "2.4", strokeLinejoin: "round" }),
            React.createElement("path", { d: "M 17 -43 L 35 -18 L 8 -4 L 13 -42 Z", fill: "#353B48", stroke: INK, strokeWidth: "2.4", strokeLinejoin: "round" }),
            React.createElement("circle", { cx: "-25", cy: "-19", r: "3.2", fill: "#E2E8F0", stroke: INK, strokeWidth: "1.6" }),
            React.createElement("circle", { cx: "25", cy: "-19", r: "3.2", fill: "#E2E8F0", stroke: INK, strokeWidth: "1.6" }),
            React.createElement("line", { x1: "9", y1: "-4", x2: "6", y2: "74", stroke: "#CBD5E1", strokeWidth: "3.4", strokeDasharray: "3.5 2.5" }),
            React.createElement("rect", { x: "6", y: "1", width: "6.5", height: "10.5", rx: "2.5", fill: "#F1F5F9", stroke: INK, strokeWidth: "1.6" }),
            React.createElement("line", { x1: "18", y1: "14", x2: "38", y2: "9", stroke: "#CBD5E1", strokeWidth: "2.8", strokeLinecap: "round" }),
            pose === 'holdMemo' && (React.createElement("g", { transform: `translate(-58, 8) rotate(${Math.sin(t * 4) * 2})` },
                React.createElement("rect", { width: "116", height: "68", rx: "7", fill: "#FFFBEB", stroke: INK, strokeWidth: "2.6" }),
                React.createElement("text", { x: "58", y: "25", textAnchor: "middle", fill: "#DC2626", fontSize: "10.5", fontWeight: "900", letterSpacing: "0.3" }, "I WAS UNFAITHFUL"),
                React.createElement("line", { x1: "14", y1: "39", x2: "102", y2: "39", stroke: "#94A3B8", strokeWidth: "2.6", strokeLinecap: "round" }),
                React.createElement("line", { x1: "14", y1: "51", x2: "84", y2: "51", stroke: "#CBD5E1", strokeWidth: "2.6", strokeLinecap: "round" }))),
            React.createElement("g", { transform: `translate(0, -48) rotate(${headRot})` },
                React.createElement("rect", { x: "-12", y: "-12", width: "24", height: "24", rx: "8", fill: "#E3AA84", stroke: INK, strokeWidth: "2.6" }),
                React.createElement("circle", { cx: "-46", cy: "-48", r: "10", fill: "#F4C19D", stroke: INK, strokeWidth: "2.6" }),
                React.createElement("circle", { cx: "46", cy: "-48", r: "10", fill: "#F4C19D", stroke: INK, strokeWidth: "2.6" }),
                React.createElement("rect", { x: "-45", y: "-98", width: "90", height: "92", rx: "42", fill: "#F8CAA8", stroke: INK, strokeWidth: "3" }),
                React.createElement("ellipse", { cx: "-27", cy: "-37", rx: "9.5", ry: "5.5", fill: "#F27874", opacity: "0.5" }),
                React.createElement("ellipse", { cx: "27", cy: "-37", rx: "9.5", ry: "5.5", fill: "#F27874", opacity: "0.5" }),
                React.createElement("path", { d: "M -2 -48 Q 3 -43 -2 -40", fill: "none", stroke: "#C58862", strokeWidth: "2.5", strokeLinecap: "round" }),
                React.createElement("g", { transform: `translate(-20, ${-67 + browLift}) rotate(${-browTilt})` },
                    React.createElement("path", { d: "M -10 2 Q 0 -4 10 2", fill: "none", stroke: "#64748B", strokeWidth: "3.8", strokeLinecap: "round" })),
                React.createElement("g", { transform: `translate(20, ${-67 + browLift}) rotate(${browTilt})` },
                    React.createElement("path", { d: "M -10 2 Q 0 -4 10 2", fill: "none", stroke: "#64748B", strokeWidth: "3.8", strokeLinecap: "round" })),
                React.createElement("g", { transform: `translate(-19, -52) scale(1, ${blinkY})` },
                    React.createElement("circle", { cx: "0", cy: "0", r: mood === 'shocked' ? 6.6 : 5.6, fill: INK }),
                    React.createElement("circle", { cx: "-2", cy: "-2", r: "2.2", fill: "#FFFFFF" })),
                React.createElement("g", { transform: `translate(19, -52) scale(1, ${blinkY})` },
                    React.createElement("circle", { cx: "0", cy: "0", r: mood === 'shocked' ? 6.6 : 5.6, fill: INK }),
                    React.createElement("circle", { cx: "-2", cy: "-2", r: "2.2", fill: "#FFFFFF" })),
                React.createElement("g", null,
                    React.createElement("circle", { cx: "-19", cy: "-52", r: "14.5", fill: "#E0F2FE", fillOpacity: "0.28", stroke: "#334155", strokeWidth: "2.6" }),
                    React.createElement("circle", { cx: "19", cy: "-52", r: "14.5", fill: "#E0F2FE", fillOpacity: "0.28", stroke: "#334155", strokeWidth: "2.6" }),
                    React.createElement("path", { d: "M -4.5 -52 Q 0 -55 4.5 -52", fill: "none", stroke: "#334155", strokeWidth: "2.5" }),
                    React.createElement("line", { x1: "-33.5", y1: "-53", x2: "-44", y2: "-51", stroke: "#334155", strokeWidth: "2.4" }),
                    React.createElement("line", { x1: "33.5", y1: "-53", x2: "44", y2: "-51", stroke: "#334155", strokeWidth: "2.4" }),
                    React.createElement("line", { x1: "-26", y1: "-59", x2: "-21", y2: "-54", stroke: "#FFFFFF", strokeWidth: "2.5", strokeLinecap: "round", opacity: "0.88" }),
                    React.createElement("line", { x1: "12", y1: "-59", x2: "17", y2: "-54", stroke: "#FFFFFF", strokeWidth: "2.5", strokeLinecap: "round", opacity: "0.88" })),
                React.createElement(CharacterMouth, { x: 0, y: -28, mood: mood, isTalking: isTalking, t: t }),
                React.createElement("path", { d: "M -46 -56 Q -52 -96 -22 -112 Q 8 -124 38 -106 Q 55 -94 46 -54 Q 41 -76 26 -82 Q 2 -90 -24 -80 Q -40 -75 -46 -56 Z", fill: "#C7D0DC", stroke: INK, strokeWidth: "2.8", strokeLinejoin: "round" }),
                React.createElement("path", { d: "M -30 -94 Q 0 -112 32 -95 Q 16 -96 -8 -94 Q -22 -92 -30 -94 Z", fill: "#F1F5F9", opacity: "0.92" }),
                sweat && (React.createElement("g", { transform: `translate(37, ${sweatY})`, opacity: sweatOp },
                    React.createElement("path", { d: "M 0 -10 Q 7.5 2 0 9 Q -7.5 2 0 -10 Z", fill: "#38BDF8", stroke: "#0369A1", strokeWidth: "1.8" }),
                    React.createElement("circle", { cx: "-1.8", cy: "1", r: "1.7", fill: "#FFFFFF", opacity: "0.92" })))))));
};
const AliceRig = ({ x = 270, y = 480, scale = 1, walking = true, isTalking = false, reactionPulse = 0, t = 0 }) => {
    const breathe = Math.sin(t * 2.6 + 1) * 2.2;
    const walkCycle = walking ? Math.sin(t * 7.8) : 0;
    const walkBounce = walking ? Math.abs(Math.sin(t * 7.8)) * -8 : 0;
    const hop = -Math.sin(reactionPulse * Math.PI) * 12;
    const headTilt = Math.sin(t * 2.4) * 3 + Math.sin(reactionPulse * Math.PI * 2) * 4;
    const blinkY = getBlinkScale(t, 1.3, reactionPulse);
    const glanceX = Math.sin(t * 1.9) > 0.15 ? 3.2 : -1.4;
    return (React.createElement("g", { transform: `translate(${x}, ${y + walkBounce + hop}) scale(${scale})` },
        React.createElement("ellipse", { cx: "0", cy: "146", rx: "46", ry: "10", fill: "#231F20", opacity: "0.2" }),
        React.createElement("g", { transform: "translate(0, 62)" },
            React.createElement("g", { transform: `translate(-15, 0) rotate(${walkCycle * 24})` },
                React.createElement("rect", { x: "-11", y: "0", width: "22", height: "72", rx: "10", fill: "#2A2630", stroke: INK, strokeWidth: "2.6" }),
                React.createElement("path", { d: "M -12 68 L 16 68 Q 22 68 22 79 L -12 79 Z", fill: "#1C1921", stroke: INK, strokeWidth: "2.4" })),
            React.createElement("g", { transform: `translate(15, 0) rotate(${-walkCycle * 24})` },
                React.createElement("rect", { x: "-11", y: "0", width: "22", height: "72", rx: "10", fill: "#221E28", stroke: INK, strokeWidth: "2.6" }),
                React.createElement("path", { d: "M -12 68 L 16 68 Q 22 68 22 79 L -12 79 Z", fill: "#1C1921", stroke: INK, strokeWidth: "2.4" }))),
        React.createElement("g", { transform: `translate(0, ${breathe})` },
            React.createElement("path", { d: "M -46 -116 Q -54 -60 -42 -28 L 42 -28 Q 54 -60 46 -116 Z", fill: "#261E24", stroke: INK, strokeWidth: "2.8" }),
            React.createElement("g", { transform: `translate(-40, -18) rotate(${walking ? -walkCycle * 20 + 8 : 10})` },
                React.createElement("rect", { x: "-11", y: "-4", width: "22", height: "58", rx: "11", fill: "#F0645E", stroke: INK, strokeWidth: "2.6" }),
                React.createElement("circle", { cx: "0", cy: "56", r: "10.5", fill: "#F9CAA7", stroke: INK, strokeWidth: "2.4" }),
                React.createElement("g", { transform: "translate(-28, 56)" },
                    React.createElement("path", { d: "M 18 0 L 18 -9 L 38 -9 L 38 0", fill: "none", stroke: INK, strokeWidth: "2.6" }),
                    React.createElement("rect", { width: "56", height: "38", rx: "7", fill: "#CBD5E1", stroke: INK, strokeWidth: "2.6" }),
                    React.createElement("rect", { x: "6", y: "6", width: "44", height: "26", rx: "4", fill: "#E2E8F0" }),
                    React.createElement("rect", { x: "23", y: "15", width: "10", height: "7", rx: "2", fill: "#475569", stroke: INK, strokeWidth: "1.5" }))),
            React.createElement("g", { transform: `translate(40, -18) rotate(${walking ? walkCycle * 26 - 12 : -22 + Math.sin(t * 4) * 10})` },
                React.createElement("rect", { x: "-11", y: "-4", width: "22", height: "52", rx: "11", fill: "#F0645E", stroke: INK, strokeWidth: "2.6" }),
                React.createElement("g", { transform: "translate(0, 46) rotate(-24)" },
                    React.createElement("rect", { x: "-10", y: "-4", width: "20", height: "42", rx: "10", fill: "#E2544E", stroke: INK, strokeWidth: "2.6" }),
                    React.createElement("circle", { cx: "0", cy: "40", r: "10.5", fill: "#F9CAA7", stroke: INK, strokeWidth: "2.4" }))),
            React.createElement("path", { d: "M -41 -22 Q -38 -38 -14 -40 L 14 -40 Q 38 -38 41 -22 L 47 74 L -47 74 Z", fill: "#F0645E", stroke: INK, strokeWidth: "2.8", strokeLinejoin: "round" }),
            React.createElement("path", { d: "M -16 -40 L 0 4 L 16 -40 Z", fill: "#FFF7ED", stroke: INK, strokeWidth: "2.2" }),
            React.createElement("path", { d: "M -16 -40 L -28 -14 L -6 -2 Z", fill: "#FA7B75", stroke: INK, strokeWidth: "2.2" }),
            React.createElement("path", { d: "M 16 -40 L 28 -14 L 6 -2 Z", fill: "#FA7B75", stroke: INK, strokeWidth: "2.2" }),
            React.createElement("g", { transform: `translate(0, -46) rotate(${headTilt})` },
                React.createElement("rect", { x: "-10", y: "-12", width: "20", height: "22", rx: "8", fill: "#E6AE89", stroke: INK, strokeWidth: "2.4" }),
                React.createElement("circle", { cx: "-41", cy: "-46", r: "8.5", fill: "#F9CAA7", stroke: INK, strokeWidth: "2.4" }),
                React.createElement("circle", { cx: "41", cy: "-46", r: "8.5", fill: "#F9CAA7", stroke: INK, strokeWidth: "2.4" }),
                React.createElement("circle", { cx: "-41", cy: "-36", r: "3.4", fill: "#FBBF24", stroke: INK, strokeWidth: "1.5" }),
                React.createElement("circle", { cx: "41", cy: "-36", r: "3.4", fill: "#FBBF24", stroke: INK, strokeWidth: "1.5" }),
                React.createElement("rect", { x: "-41", y: "-92", width: "82", height: "86", rx: "39", fill: "#FAD0B0", stroke: INK, strokeWidth: "2.8" }),
                React.createElement("ellipse", { cx: "-24", cy: "-35", rx: "8.5", ry: "5", fill: "#F47A76", opacity: "0.52" }),
                React.createElement("ellipse", { cx: "24", cy: "-35", rx: "8.5", ry: "5", fill: "#F47A76", opacity: "0.52" }),
                React.createElement("g", { transform: `translate(-16, -50) scale(1, ${blinkY})` },
                    React.createElement("circle", { cx: glanceX, cy: "0", r: "5.2", fill: INK }),
                    React.createElement("circle", { cx: glanceX - 1.6, cy: "-1.8", r: "1.9", fill: "#FFFFFF" })),
                React.createElement("g", { transform: `translate(16, -50) scale(1, ${blinkY})` },
                    React.createElement("circle", { cx: glanceX, cy: "0", r: "5.2", fill: INK }),
                    React.createElement("circle", { cx: glanceX - 1.6, cy: "-1.8", r: "1.9", fill: "#FFFFFF" })),
                React.createElement("path", { d: "M -24 -62 Q -16 -66 -8 -62", fill: "none", stroke: INK, strokeWidth: "2.8", strokeLinecap: "round" }),
                React.createElement("path", { d: "M 8 -62 Q 16 -66 24 -62", fill: "none", stroke: INK, strokeWidth: "2.8", strokeLinecap: "round" }),
                React.createElement(CharacterMouth, { x: 0, y: -28, mood: "confident", isTalking: isTalking, t: t + 0.5 }),
                React.createElement("path", { d: "M -44 -56 Q -44 -104 0 -106 Q 44 -104 44 -56 Q 34 -78 14 -82 Q -12 -74 -44 -56 Z", fill: "#261E24", stroke: INK, strokeWidth: "2.8" }),
                React.createElement("path", { d: "M -24 -94 Q 0 -102 24 -92", fill: "none", stroke: "#574752", strokeWidth: "3.5", strokeLinecap: "round" })))));
};
const OfficialRig = ({ x = 270, y = 510, scale = 1, isTalking = false, reactionPulse = 0, t = 0 }) => {
    const breathe = Math.sin(t * 2.8) * 2;
    const hop = -Math.sin(reactionPulse * Math.PI) * 10;
    const headNod = -3 + Math.sin(t * 4.8) * 3.5 + Math.sin(reactionPulse * Math.PI * 2) * 4;
    const blinkY = getBlinkScale(t, 2.0, reactionPulse);
    const pointBob = Math.sin(t * 6.2) * 6;
    return (React.createElement("g", { transform: `translate(${x}, ${y + breathe + hop}) scale(${scale})` },
        React.createElement("g", { transform: `translate(-44, -18) rotate(${18 + Math.sin(t * 2.5) * 4})` },
            React.createElement("rect", { x: "-12", y: "-4", width: "24", height: "52", rx: "12", fill: "#23395B", stroke: INK, strokeWidth: "2.8" }),
            React.createElement("g", { transform: "translate(0, 44) rotate(-65)" },
                React.createElement("rect", { x: "-11", y: "-4", width: "22", height: "44", rx: "11", fill: "#1C2E4A", stroke: INK, strokeWidth: "2.8" }),
                React.createElement("g", { transform: "translate(-40, 18) rotate(48)" },
                    React.createElement("path", { d: "M 6 0 L 36 0 L 42 9 L 6 9 Z", fill: "#D97706", stroke: INK, strokeWidth: "2.2" }),
                    React.createElement("rect", { y: "8", width: "80", height: "56", rx: "5", fill: "#FDE68A", stroke: INK, strokeWidth: "2.6" }),
                    React.createElement("rect", { x: "8", y: "21", width: "64", height: "17", rx: "3", fill: "#DC2626" }),
                    React.createElement("text", { x: "40", y: "33", textAnchor: "middle", fill: "#FFFFFF", fontSize: "9", fontWeight: "900" }, "TOP SECRET"),
                    React.createElement("line", { x1: "12", y1: "47", x2: "68", y2: "47", stroke: "#B45309", strokeWidth: "2.5", strokeLinecap: "round" })),
                React.createElement("circle", { cx: "0", cy: "40", r: "11", fill: "#F6C5A2", stroke: INK, strokeWidth: "2.4" }))),
        React.createElement("g", { transform: `translate(44, -20) rotate(${-66 + pointBob})` },
            React.createElement("rect", { x: "-12", y: "-4", width: "24", height: "50", rx: "12", fill: "#23395B", stroke: INK, strokeWidth: "2.8" }),
            React.createElement("g", { transform: "translate(0, 44) rotate(-94)" },
                React.createElement("rect", { x: "-11", y: "-4", width: "22", height: "44", rx: "11", fill: "#1C2E4A", stroke: INK, strokeWidth: "2.8" }),
                React.createElement("g", { transform: "translate(0, 42) rotate(156)" },
                    React.createElement("circle", { cx: "0", cy: "2", r: "11", fill: "#F6C5A2", stroke: INK, strokeWidth: "2.4" }),
                    React.createElement("rect", { x: "-4", y: "-25", width: "8.5", height: "24", rx: "4.2", fill: "#F6C5A2", stroke: INK, strokeWidth: "2.2" }),
                    React.createElement("ellipse", { cx: "-8", cy: "2", rx: "4.5", ry: "6", fill: "#F6C5A2", stroke: INK, strokeWidth: "2" })))),
        React.createElement("path", { d: "M -44 -24 Q -42 -40 -16 -42 L 16 -42 Q 42 -40 44 -24 L 50 86 L -50 86 Z", fill: "#23395B", stroke: INK, strokeWidth: "3", strokeLinejoin: "round" }),
        React.createElement("path", { d: "M -18 -42 L 0 20 L 18 -42 Z", fill: "#FFFFFF", stroke: INK, strokeWidth: "2.3" }),
        React.createElement("polygon", { points: "0,-38 -7,-23 0,18 7,-23", fill: "#DC2626", stroke: INK, strokeWidth: "2", strokeLinejoin: "round" }),
        React.createElement("g", { transform: `translate(0, -48) rotate(${headNod})` },
            React.createElement("rect", { x: "-11", y: "-12", width: "22", height: "22", rx: "8", fill: "#E3AA84", stroke: INK, strokeWidth: "2.4" }),
            React.createElement("circle", { cx: "-43", cy: "-46", r: "9", fill: "#F6C5A2", stroke: INK, strokeWidth: "2.4" }),
            React.createElement("circle", { cx: "43", cy: "-46", r: "9", fill: "#F6C5A2", stroke: INK, strokeWidth: "2.4" }),
            React.createElement("rect", { x: "-43", y: "-94", width: "86", height: "88", rx: "40", fill: "#F8CAA8", stroke: INK, strokeWidth: "2.8" }),
            React.createElement("ellipse", { cx: "-25", cy: "-35", rx: "8.5", ry: "5", fill: "#F47A76", opacity: "0.45" }),
            React.createElement("ellipse", { cx: "25", cy: "-35", rx: "8.5", ry: "5", fill: "#F47A76", opacity: "0.45" }),
            React.createElement("path", { d: "M -27 -66 Q -18 -70 -9 -64", fill: "none", stroke: "#3B2F2F", strokeWidth: "3.4", strokeLinecap: "round" }),
            React.createElement("path", { d: "M 9 -64 Q 18 -70 27 -66", fill: "none", stroke: "#3B2F2F", strokeWidth: "3.4", strokeLinecap: "round" }),
            React.createElement("g", { transform: `translate(-18, -51) scale(1, ${blinkY})` },
                React.createElement("circle", { cx: "0", cy: "0", r: "5.2", fill: INK }),
                React.createElement("circle", { cx: "-1.6", cy: "-1.6", r: "1.9", fill: "#FFFFFF" })),
            React.createElement("g", { transform: `translate(18, -51) scale(1, ${blinkY})` },
                React.createElement("circle", { cx: "0", cy: "0", r: "5.2", fill: INK }),
                React.createElement("circle", { cx: "-1.6", cy: "-1.6", r: "1.9", fill: "#FFFFFF" })),
            React.createElement("rect", { x: "-32", y: "-61", width: "27", height: "19", rx: "5", fill: "#E0F2FE", fillOpacity: "0.26", stroke: INK, strokeWidth: "2.6" }),
            React.createElement("rect", { x: "5", y: "-61", width: "27", height: "19", rx: "5", fill: "#E0F2FE", fillOpacity: "0.26", stroke: INK, strokeWidth: "2.6" }),
            React.createElement("line", { x1: "-5", y1: "-52", x2: "5", y2: "-52", stroke: INK, strokeWidth: "2.6" }),
            React.createElement(CharacterMouth, { x: 0, y: -27, mood: "worried", isTalking: isTalking, t: t + 0.7 }),
            React.createElement("path", { d: "M -44 -58 Q -46 -104 0 -108 Q 46 -104 44 -58 Q 36 -80 14 -82 Q -20 -86 -44 -58 Z", fill: "#352B28", stroke: INK, strokeWidth: "2.8" }),
            React.createElement("path", { d: "M -24 -94 Q 4 -102 28 -90", fill: "none", stroke: "#5E4D47", strokeWidth: "3", strokeLinecap: "round" }))));
};
const ColetteRig = ({ x = 180, y = 515, scale = 1, isTalking = false, reactionPulse = 0, t = 0 }) => {
    const breathe = Math.sin(t * 2.6) * 2.2;
    const hop = -Math.sin(reactionPulse * Math.PI) * 12;
    const headNod = Math.sin(t * 3.8) * 3 + Math.sin(reactionPulse * Math.PI * 2) * 4;
    const blinkY = getBlinkScale(t, 0.85, reactionPulse);
    const pointUpRot = -70 + Math.sin(t * 5) * 6;
    return (React.createElement("g", { transform: `translate(${x}, ${y + breathe + hop}) scale(${scale})` },
        React.createElement("path", { d: "M -47 -112 Q -56 -60 -45 -24 L 45 -24 Q 56 -60 47 -112 Z", fill: "#9A6B41", stroke: INK, strokeWidth: "2.8" }),
        React.createElement("g", { transform: `translate(-41, -18) rotate(${14 + Math.sin(t * 2.4) * 4})` },
            React.createElement("rect", { x: "-11", y: "-4", width: "22", height: "56", rx: "11", fill: "#17858A", stroke: INK, strokeWidth: "2.6" }),
            React.createElement("circle", { cx: "0", cy: "54", r: "10.5", fill: "#F9CAA7", stroke: INK, strokeWidth: "2.4" })),
        React.createElement("g", { transform: `translate(41, -20) rotate(${pointUpRot})` },
            React.createElement("rect", { x: "-11", y: "-4", width: "22", height: "48", rx: "11", fill: "#17858A", stroke: INK, strokeWidth: "2.6" }),
            React.createElement("g", { transform: "translate(0, 42) rotate(-84)" },
                React.createElement("rect", { x: "-10", y: "-4", width: "20", height: "42", rx: "10", fill: "#126D71", stroke: INK, strokeWidth: "2.6" }),
                React.createElement("g", { transform: "translate(0, 40) rotate(156)" },
                    React.createElement("circle", { cx: "0", cy: "2", r: "10.5", fill: "#F9CAA7", stroke: INK, strokeWidth: "2.4" }),
                    React.createElement("rect", { x: "-3.8", y: "-23", width: "8", height: "22", rx: "4", fill: "#F9CAA7", stroke: INK, strokeWidth: "2.2" })))),
        React.createElement("path", { d: "M -42 -22 Q -40 -38 -14 -40 L 14 -40 Q 40 -38 42 -22 L 48 84 L -48 84 Z", fill: "#17858A", stroke: INK, strokeWidth: "2.8", strokeLinejoin: "round" }),
        React.createElement("path", { d: "M -17 -40 L 0 5 L 17 -40 Z", fill: "#FFFBEB", stroke: INK, strokeWidth: "2.2" }),
        [-12, -6, 0, 6, 12].map((px, i) => (React.createElement("circle", { key: i, cx: px, cy: -28 + Math.cos((px / 14) * 1.1) * 8, r: "3.4", fill: "#FFFFFF", stroke: INK, strokeWidth: "1.3" }))),
        React.createElement("g", { transform: `translate(0, -46) rotate(${headNod})` },
            React.createElement("rect", { x: "-10", y: "-12", width: "20", height: "22", rx: "8", fill: "#E6AE89", stroke: INK, strokeWidth: "2.4" }),
            React.createElement("circle", { cx: "-41", cy: "-46", r: "8.5", fill: "#F9CAA7", stroke: INK, strokeWidth: "2.4" }),
            React.createElement("circle", { cx: "41", cy: "-46", r: "8.5", fill: "#F9CAA7", stroke: INK, strokeWidth: "2.4" }),
            React.createElement("rect", { x: "-41", y: "-92", width: "82", height: "86", rx: "39", fill: "#FAD0B0", stroke: INK, strokeWidth: "2.8" }),
            React.createElement("ellipse", { cx: "-24", cy: "-35", rx: "8.5", ry: "5", fill: "#F47A76", opacity: "0.5" }),
            React.createElement("ellipse", { cx: "24", cy: "-35", rx: "8.5", ry: "5", fill: "#F47A76", opacity: "0.5" }),
            React.createElement("g", { transform: `translate(-16, -50) scale(1, ${blinkY})` },
                React.createElement("circle", { cx: "0", cy: "0", r: "5.2", fill: INK }),
                React.createElement("circle", { cx: "-1.6", cy: "-1.8", r: "1.9", fill: "#FFFFFF" })),
            React.createElement("g", { transform: `translate(16, -50) scale(1, ${blinkY})` },
                React.createElement("circle", { cx: "0", cy: "0", r: "5.2", fill: INK }),
                React.createElement("circle", { cx: "-1.6", cy: "-1.8", r: "1.9", fill: "#FFFFFF" })),
            React.createElement("path", { d: "M -24 -62 Q -16 -66 -8 -62", fill: "none", stroke: "#6E4726", strokeWidth: "2.8", strokeLinecap: "round" }),
            React.createElement("path", { d: "M 8 -62 Q 16 -66 24 -62", fill: "none", stroke: "#6E4726", strokeWidth: "2.8", strokeLinecap: "round" }),
            React.createElement(CharacterMouth, { x: 0, y: -28, mood: "confident", isTalking: isTalking, t: t }),
            React.createElement("path", { d: "M -45 -58 Q -45 -105 0 -107 Q 45 -105 45 -58 Q 32 -80 8 -82 Q -20 -82 -45 -58 Z", fill: "#B68452", stroke: INK, strokeWidth: "2.8" }),
            React.createElement("path", { d: "M -22 -95 Q 4 -103 26 -91", fill: "none", stroke: "#E2B986", strokeWidth: "3.5", strokeLinecap: "round" }))));
};
// ============================================================================
// 15 DISTINCT STORYBOOK SCENES (Strictly framed within 540x756 stage zone)
// ============================================================================
// SCENE 1: THE AI KING
const Scene01AiKing = ({ localTime, parallax, reactionPulse }) => {
    const pushIn = 1 + easeInOutCubic(localTime / SCENE_DURATION) * 0.045;
    const beamRot = (localTime * 14) % 360;
    const badgeScale = easeOutBack(localTime / 0.55);
    return (React.createElement("g", { transform: `translate(270, 378) scale(${pushIn}) translate(-270, -378)` },
        React.createElement("defs", null,
            React.createElement("linearGradient", { id: "sc01-sky", x1: "0", y1: "0", x2: "0", y2: "1" },
                React.createElement("stop", { offset: "0%", stopColor: "#1E2448" }),
                React.createElement("stop", { offset: "52%", stopColor: "#5C4D72" }),
                React.createElement("stop", { offset: "100%", stopColor: "#F5B86E" })),
            React.createElement("radialGradient", { id: "sc01-halo", cx: "50%", cy: "50%", r: "50%" },
                React.createElement("stop", { offset: "0%", stopColor: "#FFFBEB" }),
                React.createElement("stop", { offset: "58%", stopColor: "#FCD34D" }),
                React.createElement("stop", { offset: "100%", stopColor: "#F59E0B", stopOpacity: "0.1" }))),
        React.createElement("g", { transform: `translate(${parallax.x * -10}, ${parallax.y * -8})` },
            React.createElement("rect", { x: "-30", y: "-30", width: "600", height: "820", fill: "url(#sc01-sky)" }),
            React.createElement("g", { transform: `translate(270, 340) rotate(${beamRot})`, opacity: "0.28" }, [0, 30, 60, 90, 120, 150, 180, 210, 240, 270, 300, 330].map((d) => (React.createElement("polygon", { key: d, points: "0,0 -24,-390 24,-390", fill: "#FEF08A", transform: `rotate(${d})` })))),
            React.createElement("g", { transform: "translate(270, 340)" },
                React.createElement("circle", { r: "196", fill: "url(#sc01-halo)" }),
                React.createElement("circle", { r: "160", fill: "#FDE68A", fillOpacity: "0.72", stroke: "#F59E0B", strokeWidth: "3.5" })),
            React.createElement(FourPointStar, { x: 82, y: 120, size: 17, t: localTime, phase: 0.2 }),
            React.createElement(FourPointStar, { x: 464, y: 145, size: 19, t: localTime, phase: 1.5 }),
            React.createElement(FourPointStar, { x: 108, y: 248, size: 11, t: localTime, phase: 2.7 }),
            React.createElement(FourPointStar, { x: 432, y: 266, size: 12, t: localTime, phase: 0.9 })),
        React.createElement("g", { transform: `translate(${parallax.x * 6}, ${parallax.y * 5})` },
            React.createElement("path", { d: "M -30 620 Q 52 562 135 595 Q 218 552 308 592 Q 395 554 475 598 Q 528 574 580 618 L 580 780 L -30 780 Z", fill: "#E5D9EA", stroke: INK, strokeWidth: "2.8" }),
            React.createElement("g", { transform: `translate(270, 94) scale(${badgeScale})` },
                React.createElement("rect", { x: "-126", y: "-22", width: "252", height: "44", rx: "22", fill: "#FFFBEB", stroke: INK, strokeWidth: "2.8" }),
                React.createElement("text", { x: "0", y: "6", textAnchor: "middle", fill: INK, fontSize: "16", fontWeight: "900", letterSpacing: "1.6" }, "33 YEARS OF DOMINANCE")),
            React.createElement(JensenRig, { x: 270, y: 492, scale: 1.36, pose: "presentChip", mood: "joyful", isTalking: localTime > 0.3 && localTime < 3.8, reactionPulse: reactionPulse, t: localTime })),
        React.createElement("g", { transform: `translate(${parallax.x * 14}, ${parallax.y * 10})` },
            React.createElement("path", { d: "M -30 688 Q 75 636 175 668 Q 275 628 380 670 Q 470 636 580 682 L 580 790 L -30 790 Z", fill: "#CBD5E1", stroke: INK, strokeWidth: "2.8" }),
            React.createElement(AmbientLightMotes, { t: localTime, color: "#FEF08A" }))));
};
// SCENE 2: BUILDING AN EMPIRE
const Scene02Empire = ({ localTime, parallax, reactionPulse }) => {
    const walkX = lerp(95, 410, easeInOutCubic(localTime / SCENE_DURATION));
    const grow = easeOutElastic((localTime - 0.3) / 2.2);
    return (React.createElement("g", null,
        React.createElement("defs", null,
            React.createElement("linearGradient", { id: "sc02-wall", x1: "0", y1: "0", x2: "0", y2: "1" },
                React.createElement("stop", { offset: "0%", stopColor: "#FFF5E4" }),
                React.createElement("stop", { offset: "100%", stopColor: "#FCDCC0" }))),
        React.createElement("g", { transform: `translate(${parallax.x * -10}, ${parallax.y * -7})` },
            React.createElement("rect", { x: "-30", y: "-30", width: "600", height: "820", fill: "url(#sc02-wall)" }),
            React.createElement(RoundedSkyWindow, { idPrefix: "sc02", x: 40, y: 66, width: 224, height: 162, t: localTime }),
            React.createElement("g", { transform: "translate(292, 66)" },
                React.createElement("rect", { width: "208", height: "162", rx: "18", fill: "#FFFDF9", stroke: INK, strokeWidth: "2.8" }),
                React.createElement("text", { x: "104", y: "30", textAnchor: "middle", fill: "#15803D", fontSize: "13", fontWeight: "900", letterSpacing: "1" }, "AI EMPIRE GROWTH"),
                [32, 52, 76, 102].map((h, i) => {
                    const hh = h * clamp(grow - i * 0.08, 0, 1.06);
                    return (React.createElement("rect", { key: i, x: 26 + i * 42, y: 142 - hh, width: "28", height: hh, rx: "6", fill: i === 3 ? '#16A34A' : '#4ADE80', stroke: INK, strokeWidth: "2.2" }));
                }))),
        React.createElement("g", { transform: `translate(${parallax.x * 6}, ${parallax.y * 4})` },
            React.createElement("rect", { x: "-30", y: "548", width: "600", height: "230", fill: "#E6BA95", stroke: INK, strokeWidth: "3" }),
            [
                { x: 64, h: 110, label: '1993' },
                { x: 176, h: 168, label: '2016' },
                { x: 288, h: 226, label: '2024' },
                { x: 400, h: 284, label: '$4T+' },
            ].map((b, i) => {
                const curH = b.h * clamp(easeOutBack((localTime - i * 0.28) / 1.1), 0, 1.04);
                return (React.createElement("g", { key: i, transform: `translate(${b.x}, 548)` },
                    React.createElement("rect", { x: "0", y: -curH, width: "74", height: curH, rx: "12", fill: i === 3 ? '#16A34A' : i === 2 ? '#22C55E' : '#4ADE80', stroke: INK, strokeWidth: "2.6" }),
                    curH > 38 && (React.createElement("text", { x: "37", y: -curH + 26, textAnchor: "middle", fill: "#FFFFFF", fontSize: "14", fontWeight: "900" }, b.label))));
            }),
            React.createElement(JensenRig, { x: walkX, y: 482, scale: 1.24, pose: "walk", mood: "joyful", isTalking: localTime > 0.2 && localTime < 3.9, reactionPulse: reactionPulse, t: localTime })),
        React.createElement("g", { transform: `translate(${parallax.x * 14}, ${parallax.y * 9})` },
            React.createElement(AmbientLightMotes, { t: localTime, color: "#86EFAC", count: 7 }))));
};
// SCENE 3: THE $1.59T SHOCK
const Scene03Shock = ({ localTime, parallax, reactionPulse }) => {
    const plunge = easeOutCubic(localTime / 1.8);
    const shakeX = localTime < 0.7 ? Math.sin(localTime * 48) * (1 - localTime / 0.7) * 9 : 0;
    const counterVal = (plunge * 1.59).toFixed(2);
    const badgePop = easeOutElastic((localTime - 0.15) / 0.85);
    return (React.createElement("g", { transform: `translate(${shakeX}, 0)` },
        React.createElement("defs", null,
            React.createElement("linearGradient", { id: "sc03-sky", x1: "0", y1: "0", x2: "0", y2: "1" },
                React.createElement("stop", { offset: "0%", stopColor: "#3B101E" }),
                React.createElement("stop", { offset: "55%", stopColor: "#7C1D2D" }),
                React.createElement("stop", { offset: "100%", stopColor: "#DC4C46" }))),
        React.createElement("g", { transform: `translate(${parallax.x * -10}, ${parallax.y * -8})` },
            React.createElement("rect", { x: "-30", y: "-30", width: "600", height: "820", fill: "url(#sc03-sky)" }),
            React.createElement("g", { transform: "translate(270, 380)", opacity: "0.22" }, [0, 20, 40, 60, 80, 100, 120, 140, 160, 180, 200, 220, 240, 260, 280, 300, 320, 340].map((d) => (React.createElement("polygon", { key: d, points: "0,0 -10,-460 10,-460", fill: "#FCA5A5", transform: `rotate(${d})` })))),
            React.createElement("g", { transform: `translate(270, 186) scale(${clamp(badgePop, 0, 1.05)})` },
                React.createElement("rect", { x: "-218", y: "-114", width: "436", height: "226", rx: "22", fill: "#FFFDF9", stroke: INK, strokeWidth: "3.2" }),
                React.createElement("text", { x: "-188", y: "-76", fill: "#64748B", fontSize: "13", fontWeight: "900", letterSpacing: "1.2" }, "PEAK MARKET VALUE ERASED"),
                React.createElement("text", { x: "-188", y: "-24", fill: "#DC2626", fontSize: "50", fontWeight: "900" },
                    "-$",
                    counterVal,
                    "T"),
                React.createElement("rect", { x: "-188", y: "-2", width: "166", height: "28", rx: "14", fill: "#FEE2E2", stroke: "#EF4444", strokeWidth: "2" }),
                React.createElement("text", { x: "-105", y: "16", textAnchor: "middle", fill: "#B91C1C", fontSize: "12", fontWeight: "900" }, "14 DAYS \u2022 NOV 2026"),
                React.createElement("g", { transform: "translate(10, -82)" },
                    React.createElement("rect", { width: "184", height: "156", rx: "14", fill: "#FEF2F2", stroke: "#FECACA", strokeWidth: "2.2" }),
                    React.createElement("line", { x1: "16", y1: "42", x2: "168", y2: "42", stroke: "#FECACA", strokeWidth: "1.5", strokeDasharray: "4 4" }),
                    React.createElement("line", { x1: "16", y1: "88", x2: "168", y2: "88", stroke: "#FECACA", strokeWidth: "1.5", strokeDasharray: "4 4" }),
                    React.createElement("path", { d: `M 18 32 L 62 26 L 106 ${30 + plunge * 48} L 162 ${30 + plunge * 106}`, fill: "none", stroke: "#DC2626", strokeWidth: "6", strokeLinecap: "round", strokeLinejoin: "round" }),
                    React.createElement("circle", { cx: "162", cy: 30 + plunge * 106, r: "8", fill: "#DC2626", stroke: "#FFFFFF", strokeWidth: "2.5" })))),
        React.createElement("g", { transform: `translate(${parallax.x * 7}, ${parallax.y * 5})` },
            React.createElement("path", { d: "M -30 638 Q 90 594 210 624 Q 345 588 465 628 Q 525 608 580 638 L 580 790 L -30 790 Z", fill: "#4A1D29", stroke: INK, strokeWidth: "2.8" }),
            React.createElement(JensenRig, { x: 270, y: 510, scale: 1.34, pose: "shocked", mood: "shocked", sweat: true, isTalking: false, reactionPulse: reactionPulse, t: localTime }))));
};
// SCENE 4: SHADOW IN SINGAPORE
const Scene04Singapore = ({ localTime, parallax, reactionPulse }) => {
    const inflateT = clamp((localTime - 0.75) / 1.5, 0, 1);
    const elastic = easeOutElastic(inflateT);
    const towerH = lerp(92, 416, clamp(elastic, 0, 1.12));
    const squashX = 1 + Math.sin(clamp(inflateT, 0, 1) * Math.PI * 3) * 0.12 * (1 - inflateT);
    const isBillion = localTime > 1.2;
    const reactBounce = Math.sin(reactionPulse * Math.PI) * 0.08;
    return (React.createElement("g", null,
        React.createElement("defs", null,
            React.createElement("linearGradient", { id: "sc04-sky", x1: "0", y1: "0", x2: "0", y2: "1" },
                React.createElement("stop", { offset: "0%", stopColor: "#134E5E" }),
                React.createElement("stop", { offset: "55%", stopColor: "#2B7A78" }),
                React.createElement("stop", { offset: "100%", stopColor: "#F6BD60" }))),
        React.createElement("g", { transform: `translate(${parallax.x * -10}, ${parallax.y * -7})` },
            React.createElement("rect", { x: "-30", y: "-30", width: "600", height: "820", fill: "url(#sc04-sky)" }),
            React.createElement("circle", { cx: "426", cy: "180", r: "82", fill: "#FDE68A", opacity: "0.34" }),
            React.createElement("circle", { cx: "426", cy: "180", r: "56", fill: "#FBBF24", stroke: "#EA580C", strokeWidth: "2.4" }),
            React.createElement(FourPointStar, { x: 92, y: 108, size: 14, t: localTime }),
            React.createElement(FourPointStar, { x: 476, y: 96, size: 11, t: localTime, phase: 1.3 }),
            React.createElement("g", { opacity: "0.72", fill: "#1C5A62", stroke: INK, strokeWidth: "2.4" },
                React.createElement("rect", { x: "26", y: "420", width: "54", height: "190", rx: "6" }),
                React.createElement("rect", { x: "90", y: "458", width: "48", height: "152", rx: "6" }),
                React.createElement("rect", { x: "394", y: "438", width: "52", height: "172", rx: "6" }),
                React.createElement("rect", { x: "456", y: "468", width: "60", height: "142", rx: "6" }),
                React.createElement("rect", { x: "386", y: "394", width: "128", height: "22", rx: "11", fill: "#2A7478" }))),
        React.createElement("g", { transform: `translate(${parallax.x * 6}, ${parallax.y * 4})` },
            React.createElement("g", { transform: `translate(270, 610) scale(${squashX + reactBounce}, ${1 + reactBounce})` },
                React.createElement("rect", { x: "-76", y: -towerH, width: "152", height: towerH, rx: "16", fill: isBillion ? '#F59E0B' : '#38BDF8', stroke: INK, strokeWidth: "3.2" }),
                React.createElement("rect", { x: "-64", y: -towerH + 12, width: "24", height: Math.max(16, towerH - 24), rx: "8", fill: "#FFFFFF", opacity: "0.22" }),
                [0, 1, 2, 3, 4, 5, 6, 7].map((row) => towerH > 62 + row * 44 && (React.createElement("g", { key: row },
                    React.createElement("rect", { x: "-48", y: -towerH + 28 + row * 44, width: "26", height: "22", rx: "5", fill: "#FEF9C3", stroke: INK, strokeWidth: "1.8" }),
                    React.createElement("rect", { x: "-13", y: -towerH + 28 + row * 44, width: "26", height: "22", rx: "5", fill: "#FEF9C3", stroke: INK, strokeWidth: "1.8" }),
                    React.createElement("rect", { x: "22", y: -towerH + 28 + row * 44, width: "26", height: "22", rx: "5", fill: "#FEF9C3", stroke: INK, strokeWidth: "1.8" })))),
                React.createElement("g", { transform: `translate(0, ${-towerH - 42})` },
                    React.createElement("rect", { x: "-112", y: "-26", width: "224", height: "54", rx: "16", fill: "#FFFDF9", stroke: isBillion ? '#DC2626' : INK, strokeWidth: "3" }),
                    React.createElement("text", { x: "0", y: "-4", textAnchor: "middle", fill: "#475569", fontSize: "11.5", fontWeight: "900", letterSpacing: "1.2" }, "MEGASPEED SINGAPORE"),
                    React.createElement("text", { x: "0", y: "19", textAnchor: "middle", fill: isBillion ? '#DC2626' : '#0284C7', fontSize: "22", fontWeight: "900" }, isBillion ? '$3 BILLION' : '$33 MILLION')))),
        React.createElement("g", { transform: `translate(${parallax.x * 14}, ${parallax.y * 8})` },
            React.createElement("rect", { x: "-30", y: "604", width: "600", height: "180", fill: "#164E63", stroke: INK, strokeWidth: "3" }),
            [0, 1, 2].map((i) => {
                const wx = 70 + i * 165 + Math.sin(localTime * 2.4 + i) * 18;
                return (React.createElement("line", { key: i, x1: wx, y1: 648 + i * 24, x2: wx + 72, y2: 648 + i * 24, stroke: "#67E8F9", strokeWidth: "4", strokeLinecap: "round", opacity: "0.45" }));
            }))));
};
// SCENE 5: THE RESTRICTED ROUTE
const Scene05Route = ({ localTime, parallax, reactionPulse }) => {
    const crateT1 = (localTime * 0.45) % 1;
    const crateT2 = ((localTime + 1.1) * 0.45) % 1;
    // Quadratic Bezier California (85, 420) -> Singapore (245, 585)
    const q1 = (t) => ({
        x: (1 - t) * (1 - t) * 85 + 2 * (1 - t) * t * 130 + t * t * 245,
        y: (1 - t) * (1 - t) * 420 + 2 * (1 - t) * t * 565 + t * t * 585,
    });
    // Quadratic Bezier Malaysia (275, 520) -> Beijing (432, 212)
    const q2 = (t) => ({
        x: (1 - t) * (1 - t) * 275 + 2 * (1 - t) * t * 405 + t * t * 432,
        y: (1 - t) * (1 - t) * 520 + 2 * (1 - t) * t * 385 + t * t * 212,
    });
    const p1 = q1(crateT1);
    const p2 = q2(crateT2);
    const ringPulse = (localTime * 1.4) % 1;
    return (React.createElement("g", null,
        React.createElement("defs", null,
            React.createElement("linearGradient", { id: "sc05-sea", x1: "0", y1: "0", x2: "0", y2: "1" },
                React.createElement("stop", { offset: "0%", stopColor: "#1E3A5F" }),
                React.createElement("stop", { offset: "100%", stopColor: "#2B5876" }))),
        React.createElement("g", { transform: `translate(${parallax.x * -8}, ${parallax.y * -6})` },
            React.createElement("rect", { x: "-30", y: "-30", width: "600", height: "820", fill: "url(#sc05-sea)" }),
            [140, 280, 420, 560, 700].map((gy) => (React.createElement("line", { key: gy, x1: "0", y1: gy, x2: "540", y2: gy, stroke: "#93C5FD", strokeWidth: "1.2", opacity: "0.18" }))),
            [110, 220, 330, 440].map((gx) => (React.createElement("line", { key: gx, x1: gx, y1: "0", x2: gx, y2: "756", stroke: "#93C5FD", strokeWidth: "1.2", opacity: "0.18" }))),
            React.createElement("path", { d: "M -20 280 Q 64 295 104 375 Q 118 450 68 515 L -20 530 Z", fill: "#F3D5A5", stroke: INK, strokeWidth: "2.8" }),
            React.createElement("path", { d: "M 310 74 Q 445 55 565 118 L 565 340 Q 465 362 385 322 Q 315 268 310 175 Z", fill: "#F7C59F", stroke: INK, strokeWidth: "2.8" }),
            React.createElement("path", { d: "M 218 470 Q 285 458 315 516 Q 312 588 262 612 Q 214 592 218 470 Z", fill: "#E9C46A", stroke: INK, strokeWidth: "2.8" })),
        React.createElement("g", { transform: `translate(${parallax.x * 6}, ${parallax.y * 5})` },
            React.createElement("g", { transform: "translate(270, 74)" },
                React.createElement("rect", { x: "-152", y: "-22", width: "304", height: "44", rx: "22", fill: "#FFFDF9", stroke: INK, strokeWidth: "2.8" }),
                React.createElement("text", { x: "0", y: "5", textAnchor: "middle", fill: INK, fontSize: "14.5", fontWeight: "900", letterSpacing: "1.2" }, "AI CHIP SUPPLY TRAIL")),
            React.createElement("path", { d: "M 85 420 Q 130 565 245 585", fill: "none", stroke: "#4ADE80", strokeWidth: "5.5", strokeDasharray: "10 10", strokeDashoffset: -localTime * 48, strokeLinecap: "round" }),
            React.createElement("path", { d: "M 275 520 Q 405 385 432 212", fill: "none", stroke: "#EF4444", strokeWidth: "6", strokeDasharray: "11 10", strokeDashoffset: -localTime * 62, strokeLinecap: "round" }),
            React.createElement("g", { transform: "translate(432, 212)" },
                React.createElement("circle", { r: 18 + ringPulse * 62, fill: "none", stroke: "#EF4444", strokeWidth: "4", opacity: 1 - ringPulse }),
                React.createElement("circle", { r: 18 + ((ringPulse + 0.5) % 1) * 62, fill: "none", stroke: "#FCA5A5", strokeWidth: "3", opacity: 1 - ((ringPulse + 0.5) % 1) }),
                React.createElement("circle", { r: "13", fill: "#DC2626", stroke: "#FFFFFF", strokeWidth: "3" })),
            [
                { x: 85, y: 420, label: 'CALIFORNIA', bg: '#DCFCE7', fg: '#15803D', dy: -34 },
                { x: 245, y: 585, label: 'SINGAPORE', bg: '#FEF9C3', fg: '#854D0E', dy: 38 },
                { x: 275, y: 520, label: 'MALAYSIA', bg: '#FFEDD5', fg: '#9A3412', dy: -32 },
                { x: 432, y: 212, label: 'BEIJING', bg: '#FEE2E2', fg: '#B91C1C', dy: -36 },
            ].map((n, idx) => (React.createElement("g", { key: idx, transform: `translate(${n.x}, ${n.y})` },
                React.createElement("circle", { r: "9", fill: "#FFFFFF", stroke: INK, strokeWidth: "2.8" }),
                React.createElement("g", { transform: `translate(0, ${n.dy})` },
                    React.createElement("rect", { x: "-56", y: "-15", width: "112", height: "30", rx: "15", fill: n.bg, stroke: INK, strokeWidth: "2.2" }),
                    React.createElement("text", { x: "0", y: "5", textAnchor: "middle", fill: n.fg, fontSize: "11.5", fontWeight: "900" }, n.label))))),
            [p1, p2].map((pt, i) => (React.createElement("g", { key: i, transform: `translate(${pt.x}, ${pt.y}) scale(${1 + Math.sin(reactionPulse * Math.PI) * 0.16})` },
                React.createElement("rect", { x: "-24", y: "-17", width: "48", height: "34", rx: "7", fill: "#16A34A", stroke: INK, strokeWidth: "2.5" }),
                React.createElement("rect", { x: "-18", y: "-11", width: "36", height: "22", rx: "4", fill: "#4ADE80" }),
                React.createElement("text", { x: "0", y: "4", textAnchor: "middle", fill: "#14532D", fontSize: "10", fontWeight: "900" }, "GPU")))))));
};
// SCENE 6: MEET ALICE HUANG
const Scene06Alice = ({ localTime, parallax, reactionPulse }) => {
    const walkT = clamp(localTime / 2.2, 0, 1);
    const aliceX = lerp(-90, 270, easeOutCubic(walkT));
    const isWalking = walkT < 0.96;
    return (React.createElement("g", null,
        React.createElement("defs", null,
            React.createElement("linearGradient", { id: "sc06-wall", x1: "0", y1: "0", x2: "0", y2: "1" },
                React.createElement("stop", { offset: "0%", stopColor: "#3B232B" }),
                React.createElement("stop", { offset: "55%", stopColor: "#7C453E" }),
                React.createElement("stop", { offset: "100%", stopColor: "#E69D6C" }))),
        React.createElement("g", { transform: `translate(${parallax.x * -10}, ${parallax.y * -7})` },
            React.createElement("rect", { x: "-30", y: "-30", width: "600", height: "820", fill: "url(#sc06-wall)" }),
            [128, 270, 412].map((lx, i) => (React.createElement("g", { key: i, transform: `translate(${lx}, 0)` },
                React.createElement("line", { x1: "0", y1: "0", x2: "0", y2: 76 + (i === 1 ? 18 : 0), stroke: INK, strokeWidth: "3" }),
                React.createElement("circle", { cx: "0", cy: 104 + (i === 1 ? 18 : 0), r: "58", fill: "#FDE68A", opacity: "0.2" }),
                React.createElement("path", { d: `M -26 ${86 + (i === 1 ? 18 : 0)} Q 0 ${62 + (i === 1 ? 18 : 0)} 26 ${86 + (i === 1 ? 18 : 0)} Z`, fill: "#F59E0B", stroke: INK, strokeWidth: "2.6" }),
                React.createElement("circle", { cx: "0", cy: 88 + (i === 1 ? 18 : 0), r: "8", fill: "#FEF9C3" })))),
            [
                { x: 108, y: 245, rot: -10, label: 'SINGAPORE', delay: 0.45 },
                { x: 432, y: 238, rot: 9, label: 'TAIPEI', delay: 1.05 },
                { x: 422, y: 392, rot: -6, label: 'LATE DINNER', delay: 1.65 },
            ].map((p, idx) => {
                const sc = easeOutBack((localTime - p.delay) / 0.55);
                return (React.createElement("g", { key: idx, transform: `translate(${p.x}, ${p.y}) rotate(${p.rot}) scale(${clamp(sc, 0, 1.05)})` },
                    React.createElement("rect", { x: "-56", y: "-62", width: "112", height: "128", rx: "6", fill: "#FFFDF9", stroke: INK, strokeWidth: "2.6" }),
                    React.createElement("rect", { x: "-46", y: "-50", width: "92", height: "78", rx: "4", fill: "#FDE68A", stroke: INK, strokeWidth: "1.8" }),
                    React.createElement("circle", { cx: "-14", cy: "-14", r: "14", fill: "#475569", opacity: "0.7" }),
                    React.createElement("circle", { cx: "16", cy: "-10", r: "12", fill: "#E11D48", opacity: "0.7" }),
                    React.createElement("circle", { cx: "0", cy: "-58", r: "5.5", fill: "#EF4444", stroke: INK, strokeWidth: "1.8" }),
                    React.createElement("text", { x: "0", y: "51", textAnchor: "middle", fill: INK, fontSize: "10.5", fontWeight: "900" }, p.label)));
            })),
        React.createElement("g", { transform: `translate(${parallax.x * 6}, ${parallax.y * 4})` },
            React.createElement("rect", { x: "-30", y: "592", width: "600", height: "185", fill: "#63372C", stroke: INK, strokeWidth: "3" }),
            React.createElement(AliceRig, { x: aliceX, y: 498, scale: 1.32, walking: isWalking, isTalking: !isWalking && localTime < 3.9, reactionPulse: reactionPulse, t: localTime }),
            React.createElement("g", { transform: "translate(270, 686)" },
                React.createElement("rect", { x: "-112", y: "-20", width: "224", height: "40", rx: "20", fill: "#FFF7ED", stroke: INK, strokeWidth: "2.6" }),
                React.createElement("text", { x: "0", y: "6", textAnchor: "middle", fill: INK, fontSize: "14", fontWeight: "900", letterSpacing: "1" }, "ALICE HUANG \u2022 MEGASPEED")))));
};
// SCENE 7: THE INTELLIGENCE ALERT
const Scene07IntelAlert = ({ localTime, parallax, reactionPulse }) => {
    const stampPop = easeOutElastic((localTime - 0.65) / 0.8);
    const scanX = ((localTime * 110) % 360) - 180;
    return (React.createElement("g", null,
        React.createElement("defs", null,
            React.createElement("linearGradient", { id: "sc07-bg", x1: "0", y1: "0", x2: "0", y2: "1" },
                React.createElement("stop", { offset: "0%", stopColor: "#141B3A" }),
                React.createElement("stop", { offset: "100%", stopColor: "#263363" }))),
        React.createElement("g", { transform: `translate(${parallax.x * -10}, ${parallax.y * -7})` },
            React.createElement("rect", { x: "-30", y: "-30", width: "600", height: "820", fill: "url(#sc07-bg)" }),
            React.createElement("g", { transform: "translate(54, 62)" },
                React.createElement("rect", { width: "432", height: "278", rx: "20", fill: "#0F172A", stroke: "#60A5FA", strokeWidth: "3" }),
                [55, 110, 165, 220].map((ly) => (React.createElement("line", { key: ly, x1: "18", y1: ly, x2: "414", y2: ly, stroke: "#38BDF8", strokeWidth: "1", opacity: "0.2" }))),
                React.createElement("line", { x1: 216 + scanX, y1: "12", x2: 216 + scanX, y2: "266", stroke: "#38BDF8", strokeWidth: "2.5", opacity: "0.32" }),
                React.createElement("g", { transform: "translate(216, 138)" },
                    React.createElement("rect", { x: "-152", y: "-92", width: "304", height: "184", rx: "14", fill: "#FFFBEB", stroke: INK, strokeWidth: "2.8" }),
                    React.createElement("rect", { x: "-132", y: "-72", width: "84", height: "96", rx: "8", fill: "#FDE68A", stroke: INK, strokeWidth: "2.2" }),
                    React.createElement("circle", { cx: "-90", cy: "-38", r: "18", fill: "#334155" }),
                    React.createElement("path", { d: "M -118 24 Q -118 -8 -90 -8 Q -62 -8 -62 24 Z", fill: "#334155" }),
                    React.createElement("text", { x: "-32", y: "-50", fill: "#64748B", fontSize: "11", fontWeight: "900" }, "SUBJECT PROFILE"),
                    React.createElement("text", { x: "-32", y: "-26", fill: INK, fontSize: "17", fontWeight: "900" }, "ALICE HUANG"),
                    React.createElement("line", { x1: "-32", y1: "-8", x2: "128", y2: "-8", stroke: "#94A3B8", strokeWidth: "4", strokeLinecap: "round" }),
                    React.createElement("line", { x1: "-32", y1: "10", x2: "108", y2: "10", stroke: "#CBD5E1", strokeWidth: "4", strokeLinecap: "round" }),
                    React.createElement("g", { transform: `translate(28, 46) rotate(-7) scale(${clamp(stampPop, 0, 1.08)})` },
                        React.createElement("rect", { x: "-92", y: "-22", width: "184", height: "44", rx: "8", fill: "#FEF2F2", stroke: "#DC2626", strokeWidth: "4.2" }),
                        React.createElement("text", { x: "0", y: "7", textAnchor: "middle", fill: "#DC2626", fontSize: "20", fontWeight: "900", letterSpacing: "1.8" }, "INTEL ASSET"))))),
        React.createElement("g", { transform: `translate(${parallax.x * 7}, ${parallax.y * 5})` },
            React.createElement(OfficialRig, { x: 272, y: 536, scale: 1.34, isTalking: localTime > 0.25 && localTime < 3.9, reactionPulse: reactionPulse, t: localTime }),
            React.createElement("rect", { x: "-20", y: "622", width: "580", height: "24", rx: "8", fill: "#9E6236", stroke: INK, strokeWidth: "3" }),
            React.createElement("rect", { x: "-20", y: "646", width: "580", height: "130", fill: "#6F4121", stroke: INK, strokeWidth: "2.8" }))));
};
// SCENE 8: THE SECRET MEMO
const Scene08SecretMemo = ({ localTime, parallax, reactionPulse }) => {
    const slideIn = easeOutCubic(localTime / 1.15);
    const folderX = lerp(-240, 270, slideIn);
    const magX = 165 + Math.sin(localTime * 2.2) * 86;
    const magY = 448 + Math.cos(localTime * 2.8) * 32;
    return (React.createElement("g", null,
        React.createElement("defs", null,
            React.createElement("linearGradient", { id: "sc08-wall", x1: "0", y1: "0", x2: "0", y2: "1" },
                React.createElement("stop", { offset: "0%", stopColor: "#FBE0C3" }),
                React.createElement("stop", { offset: "100%", stopColor: "#E6B287" })),
            React.createElement("linearGradient", { id: "sc08-sunset", x1: "0", y1: "0", x2: "0", y2: "1" },
                React.createElement("stop", { offset: "0%", stopColor: "#F97316" }),
                React.createElement("stop", { offset: "55%", stopColor: "#FBBF24" }),
                React.createElement("stop", { offset: "100%", stopColor: "#FEF08A" }))),
        React.createElement("g", { transform: `translate(${parallax.x * -10}, ${parallax.y * -7})` },
            React.createElement("rect", { x: "-30", y: "-30", width: "600", height: "820", fill: "url(#sc08-wall)" }),
            React.createElement("g", { transform: "translate(115, 42)" },
                React.createElement("path", { d: "M 0 155 A 155 155 0 0 1 310 155 L 310 296 L 0 296 Z", fill: "#FFF7ED", stroke: INK, strokeWidth: "3.2" }),
                React.createElement("path", { d: "M 16 155 A 139 139 0 0 1 294 155 L 294 282 L 16 282 Z", fill: "url(#sc08-sunset)", stroke: INK, strokeWidth: "2.2" }),
                React.createElement("circle", { cx: "155", cy: "182", r: "46", fill: "#FFFBEB", opacity: "0.85" }),
                React.createElement("line", { x1: "155", y1: "16", x2: "155", y2: "282", stroke: "#FFF7ED", strokeWidth: "7" }),
                React.createElement("line", { x1: "16", y1: "166", x2: "294", y2: "166", stroke: "#FFF7ED", strokeWidth: "7" }))),
        React.createElement("g", { transform: `translate(${parallax.x * 6}, ${parallax.y * 4})` },
            React.createElement("path", { d: "M -20 336 L 560 336 L 580 776 L -40 776 Z", fill: "#7C3F23", stroke: INK, strokeWidth: "3.2" }),
            React.createElement("rect", { x: "-20", y: "328", width: "580", height: "22", fill: "#A15633", stroke: INK, strokeWidth: "2.8" }),
            React.createElement("g", { transform: `translate(${folderX}, 498) rotate(${lerp(-14, -3, slideIn)})` },
                React.createElement("g", { transform: `translate(${lerp(-165, -245, clamp((localTime - 1.2) / 0.8, 0, 1))}, 24)` },
                    React.createElement("rect", { x: "-150", y: "-22", width: "132", height: "44", rx: "14", fill: "#23395B", stroke: INK, strokeWidth: "2.8" }),
                    React.createElement("rect", { x: "-28", y: "-20", width: "16", height: "40", rx: "4", fill: "#FFFFFF", stroke: INK, strokeWidth: "2.2" }),
                    React.createElement("circle", { cx: "-4", cy: "0", r: "20", fill: "#F6C5A2", stroke: INK, strokeWidth: "2.6" })),
                React.createElement("path", { d: "M -154 -116 L -54 -116 L -38 -94 L -154 -94 Z", fill: "#EAB308", stroke: INK, strokeWidth: "2.8" }),
                React.createElement("rect", { x: "-158", y: "-96", width: "316", height: "224", rx: "12", fill: "#FDE68A", stroke: INK, strokeWidth: "3.2" }),
                React.createElement("rect", { x: "-136", y: "-76", width: "272", height: "184", rx: "8", fill: "#FFFDF9", stroke: INK, strokeWidth: "2.4" }),
                React.createElement("rect", { x: "-116", y: "-58", width: "232", height: "32", rx: "6", fill: "#DC2626" }),
                React.createElement("text", { x: "0", y: "-37", textAnchor: "middle", fill: "#FFFFFF", fontSize: "15.5", fontWeight: "900", letterSpacing: "1.4" }, "MAY 2026 MEMO"),
                React.createElement("text", { x: "0", y: "-6", textAnchor: "middle", fill: "#475569", fontSize: "11.5", fontWeight: "900" }, "STATE DEPT. WARNING \u2022 WHITE HOUSE"),
                React.createElement("rect", { x: "-112", y: "12", width: "224", height: "14", rx: "4", fill: INK }),
                React.createElement("rect", { x: "-112", y: "38", width: "168", height: "14", rx: "4", fill: INK }),
                React.createElement("rect", { x: "-112", y: "64", width: "196", height: "14", rx: "4", fill: "#94A3B8" }))),
        React.createElement("g", { transform: `translate(${magX + parallax.x * 14}, ${magY + parallax.y * 10}) rotate(-18) scale(${1 + Math.sin(reactionPulse * Math.PI) * 0.12})` },
            React.createElement("rect", { x: "-9", y: "54", width: "18", height: "74", rx: "9", fill: "#9A5B2C", stroke: INK, strokeWidth: "3" }),
            React.createElement("circle", { cx: "0", cy: "0", r: "56", fill: "#BAE6FD", fillOpacity: "0.34", stroke: "#475569", strokeWidth: "9" }),
            React.createElement("circle", { cx: "0", cy: "0", r: "56", fill: "none", stroke: INK, strokeWidth: "2.6" }),
            React.createElement("path", { d: "M -32 -20 A 38 38 0 0 1 -8 -36", fill: "none", stroke: "#FFFFFF", strokeWidth: "5.5", strokeLinecap: "round", opacity: "0.88" }))));
};
// SCENE 9: NO WARNING GIVEN
const Scene09NoWarning = ({ localTime, parallax, reactionPulse }) => {
    const radarPulse = (localTime * 1.5) % 1;
    const targetRot = (localTime * 36) % 360;
    return (React.createElement("g", null,
        React.createElement("defs", null,
            React.createElement("linearGradient", { id: "sc09-bright", x1: "0", y1: "0", x2: "0", y2: "1" },
                React.createElement("stop", { offset: "0%", stopColor: "#FEF3C7" }),
                React.createElement("stop", { offset: "100%", stopColor: "#FCD34D" })),
            React.createElement("linearGradient", { id: "sc09-shadow", x1: "0", y1: "0", x2: "0", y2: "1" },
                React.createElement("stop", { offset: "0%", stopColor: "#1E1B2E" }),
                React.createElement("stop", { offset: "100%", stopColor: "#3B1D36" }))),
        React.createElement("g", { transform: `translate(${parallax.x * -10}, ${parallax.y * -7})` },
            React.createElement("rect", { x: "-30", y: "-30", width: "335", height: "820", fill: "url(#sc09-bright)" }),
            React.createElement("rect", { x: "305", y: "-30", width: "270", height: "820", fill: "url(#sc09-shadow)" }),
            React.createElement("path", { d: "M 296 -10 Q 324 185 302 385 Q 326 585 304 776 L 352 776 Q 372 585 348 385 Q 368 185 346 -10 Z", fill: "#6B1D34", stroke: INK, strokeWidth: "3" }),
            React.createElement("g", { transform: "translate(432, 270)" },
                React.createElement("circle", { r: 28 + radarPulse * 78, fill: "none", stroke: "#EF4444", strokeWidth: "4", opacity: 1 - radarPulse }),
                React.createElement("circle", { r: "58", fill: "#EF4444", fillOpacity: "0.16", stroke: "#EF4444", strokeWidth: "3.5" }),
                React.createElement("circle", { r: "32", fill: "none", stroke: "#FCA5A5", strokeWidth: "2.8" }),
                React.createElement("g", { transform: `rotate(${targetRot})` },
                    React.createElement("line", { x1: "-70", y1: "0", x2: "-18", y2: "0", stroke: "#EF4444", strokeWidth: "4", strokeLinecap: "round" }),
                    React.createElement("line", { x1: "18", y1: "0", x2: "70", y2: "0", stroke: "#EF4444", strokeWidth: "4", strokeLinecap: "round" }),
                    React.createElement("line", { x1: "0", y1: "-70", x2: "0", y2: "-18", stroke: "#EF4444", strokeWidth: "4", strokeLinecap: "round" }),
                    React.createElement("line", { x1: "0", y1: "18", x2: "0", y2: "70", stroke: "#EF4444", strokeWidth: "4", strokeLinecap: "round" })),
                React.createElement("circle", { r: "7", fill: "#EF4444" }),
                React.createElement("rect", { x: "-76", y: "88", width: "152", height: "32", rx: "16", fill: "#FEE2E2", stroke: "#DC2626", strokeWidth: "2.4" }),
                React.createElement("text", { x: "0", y: "109", textAnchor: "middle", fill: "#B91C1C", fontSize: "11.5", fontWeight: "900" }, "UNWARNED TARGET")),
            React.createElement("polygon", { points: "168,-10 38,680 302,680", fill: "#FFFBEB", opacity: "0.34" })),
        React.createElement("g", { transform: `translate(${parallax.x * 6}, ${parallax.y * 4})` },
            React.createElement(JensenRig, { x: 178, y: 484, scale: 1.26, pose: "lobbyPoint", mood: "joyful", isTalking: localTime > 0.2 && localTime < 3.9, showLegs: false, reactionPulse: reactionPulse, t: localTime }),
            React.createElement("g", { transform: "translate(88, 548)" },
                React.createElement("rect", { x: "-12", y: "0", width: "204", height: "22", rx: "8", fill: "#B57544", stroke: INK, strokeWidth: "2.8" }),
                React.createElement("path", { d: "M 10 22 L 170 22 L 154 216 L 26 216 Z", fill: "#8C532B", stroke: INK, strokeWidth: "2.8" }),
                React.createElement("rect", { x: "34", y: "54", width: "112", height: "34", rx: "10", fill: "#FFFBEB", stroke: INK, strokeWidth: "2.2" }),
                React.createElement("text", { x: "90", y: "76", textAnchor: "middle", fill: INK, fontSize: "12", fontWeight: "900" }, "EXPORT TALKS"),
                React.createElement("path", { d: "M 150 0 Q 152 -32 128 -40", fill: "none", stroke: INK, strokeWidth: "3.5", strokeLinecap: "round" }),
                React.createElement("ellipse", { cx: "122", cy: "-42", rx: "9", ry: "6", fill: "#334155", stroke: INK, strokeWidth: "2" })))));
};
// SCENE 10: OCT 29: THE LEAK
const Scene10Oct29 = ({ localTime, parallax, reactionPulse }) => {
    const newsPop = easeOutBack((localTime - 0.55) / 0.7);
    const newsSpin = (1 - easeOutCubic((localTime - 0.55) / 0.7)) * 360 - 7;
    const tear = clamp((localTime - 0.15) / 0.8, 0, 1);
    return (React.createElement("g", null,
        React.createElement("defs", null,
            React.createElement("linearGradient", { id: "sc10-wall", x1: "0", y1: "0", x2: "0", y2: "1" },
                React.createElement("stop", { offset: "0%", stopColor: "#FFEAD5" }),
                React.createElement("stop", { offset: "100%", stopColor: "#F9C9A6" }))),
        React.createElement("g", { transform: `translate(${parallax.x * -10}, ${parallax.y * -7})` },
            React.createElement("rect", { x: "-30", y: "-30", width: "600", height: "820", fill: "url(#sc10-wall)" }),
            React.createElement(RoundedSkyWindow, { idPrefix: "sc10", x: 36, y: 62, width: 220, height: 154, t: localTime }),
            React.createElement(TearOffCalendar, { x: 342, y: 76, month: "OCT", day: "29", scale: 1.52, tearProgress: tear })),
        React.createElement("g", { transform: `translate(${parallax.x * 6}, ${parallax.y * 4})` },
            React.createElement(JensenRig, { x: 270, y: 512, scale: 1.3, pose: "deskLean", mood: "worried", sweat: true, showLegs: false, isTalking: localTime > 1.8 && localTime < 3.9, reactionPulse: reactionPulse, t: localTime }),
            React.createElement("rect", { x: "-20", y: "592", width: "580", height: "24", rx: "8", fill: "#C48451", stroke: INK, strokeWidth: "3" }),
            React.createElement("rect", { x: "-20", y: "616", width: "580", height: "160", fill: "#9E6236", stroke: INK, strokeWidth: "2.8" })),
        localTime >= 0.5 && (React.createElement("g", { transform: `translate(${270 + parallax.x * 14}, ${304 + parallax.y * 10}) scale(${clamp(newsPop, 0, 1.05)}) rotate(${newsSpin})` },
            React.createElement("rect", { x: "-152", y: "-66", width: "304", height: "132", rx: "12", fill: "#FFFDF9", stroke: INK, strokeWidth: "3.2" }),
            React.createElement("rect", { x: "-138", y: "-54", width: "276", height: "28", rx: "5", fill: "#1E293B" }),
            React.createElement("text", { x: "0", y: "-35", textAnchor: "middle", fill: "#FFFFFF", fontSize: "13.5", fontWeight: "900", letterSpacing: "2" }, "NYT REPORT \u2022 OCT 29"),
            React.createElement("text", { x: "0", y: "4", textAnchor: "middle", fill: "#DC2626", fontSize: "22", fontWeight: "900" }, "SPY LINK EXPOSED"),
            React.createElement("line", { x1: "-124", y1: "26", x2: "124", y2: "26", stroke: "#94A3B8", strokeWidth: "4", strokeLinecap: "round" }),
            React.createElement("line", { x1: "-96", y1: "44", x2: "96", y2: "44", stroke: "#CBD5E1", strokeWidth: "4", strokeLinecap: "round" })))));
};
// SCENE 11: NOV 5: CONGRESS STEPS IN
const Scene11Congress = ({ localTime, parallax, reactionPulse }) => {
    const colRise = easeOutBack((localTime - 0.25) / 0.85);
    const slamT = clamp((localTime - 0.95) / 0.55, 0, 1);
    const gavelRot = localTime < 0.95 ? -54 : -54 + easeOutElastic(slamT) * 62;
    const hitAge = Math.max(0, localTime - 1.15);
    return (React.createElement("g", null,
        React.createElement("defs", null,
            React.createElement("linearGradient", { id: "sc11-sky", x1: "0", y1: "0", x2: "0", y2: "1" },
                React.createElement("stop", { offset: "0%", stopColor: "#FCD8C1" }),
                React.createElement("stop", { offset: "65%", stopColor: "#E4B7A0" }),
                React.createElement("stop", { offset: "100%", stopColor: "#64748B" }))),
        React.createElement("g", { transform: `translate(${parallax.x * -10}, ${parallax.y * -7})` },
            React.createElement("rect", { x: "-30", y: "-30", width: "600", height: "820", fill: "url(#sc11-sky)" }),
            React.createElement(TearOffCalendar, { x: 38, y: 54, month: "NOV", day: "5", scale: 1.16 }),
            React.createElement("g", { transform: "translate(270, 298)" },
                React.createElement("rect", { x: "-14", y: "-164", width: "28", height: "28", rx: "6", fill: "#F8FAFC", stroke: INK, strokeWidth: "2.6" }),
                React.createElement("path", { d: "M -98 -44 A 98 106 0 0 1 98 -44 Z", fill: "#F8FAFC", stroke: INK, strokeWidth: "3" }),
                React.createElement("rect", { x: "-112", y: "-44", width: "224", height: "44", rx: "6", fill: "#E2E8F0", stroke: INK, strokeWidth: "2.8" }),
                React.createElement("rect", { x: "-184", y: "0", width: "368", height: "128", rx: "8", fill: "#F1F5F9", stroke: INK, strokeWidth: "3" }),
                [-145, -95, -45, 5, 55, 105, 145].map((cx) => (React.createElement("rect", { key: cx, x: cx - 9, y: "16", width: "18", height: "96", rx: "4", fill: "#CBD5E1", stroke: INK, strokeWidth: "2" }))))),
        React.createElement("g", { transform: `translate(${parallax.x * 6}, ${parallax.y * 4})` },
            [-134, 0, 134].map((ox, i) => {
                const h = 152 * clamp(colRise - i * 0.12, 0, 1.05);
                return (React.createElement("g", { key: i, transform: `translate(${270 + ox}, 574)` },
                    React.createElement("rect", { x: "-42", y: -h, width: "84", height: h, rx: "12", fill: "#DC2626", stroke: INK, strokeWidth: "3" }),
                    React.createElement("rect", { x: "-26", y: -h + 16, width: "52", height: Math.max(12, h - 32), rx: "6", fill: "#EF4444" })));
            }),
            React.createElement("rect", { x: "-20", y: "572", width: "580", height: "26", rx: "8", fill: "#A16236", stroke: INK, strokeWidth: "3" }),
            React.createElement("rect", { x: "-20", y: "598", width: "580", height: "180", fill: "#784422", stroke: INK, strokeWidth: "2.8" })),
        React.createElement("g", { transform: `translate(${270 + parallax.x * 14}, ${562 + parallax.y * 8})` },
            React.createElement("rect", { x: "-66", y: "-8", width: "132", height: "22", rx: "7", fill: "#D97706", stroke: INK, strokeWidth: "3" }),
            hitAge > 0 && hitAge < 1.8 && (React.createElement("g", null, [0, 0.25].map((off, idx) => {
                const p = clamp((hitAge - off) / 0.9, 0, 1);
                return (React.createElement("ellipse", { key: idx, cx: "0", cy: "-6", rx: 32 + p * 155, ry: 10 + p * 38, fill: "none", stroke: "#FEF08A", strokeWidth: "5", opacity: 1 - p }));
            }))),
            React.createElement("g", { transform: `translate(115, -32) rotate(${gavelRot + Math.sin(reactionPulse * Math.PI) * -14})` },
                React.createElement("rect", { x: "-156", y: "-11", width: "164", height: "22", rx: "11", fill: "#D97706", stroke: INK, strokeWidth: "3" }),
                React.createElement("rect", { x: "-176", y: "-44", width: "54", height: "88", rx: "14", fill: "#B45309", stroke: INK, strokeWidth: "3.2" }),
                React.createElement("rect", { x: "-166", y: "-34", width: "14", height: "68", rx: "6", fill: "#F59E0B", opacity: "0.6" })),
            React.createElement("g", { transform: "translate(0, 76)" },
                React.createElement("rect", { x: "-168", y: "-22", width: "336", height: "44", rx: "22", fill: "#FFFDF9", stroke: "#DC2626", strokeWidth: "2.8" }),
                React.createElement("text", { x: "0", y: "6", textAnchor: "middle", fill: "#B91C1C", fontSize: "14.5", fontWeight: "900", letterSpacing: "1.1" }, "HOUSE SECURITY BRIEFING DEMANDED")))));
};
// SCENE 12: NOV 8: THE CONFESSION
const Scene12Confession = ({ localTime, parallax, reactionPulse }) => {
    const shieldScale = easeOutElastic((localTime - 0.85) / 0.95);
    const shieldGlow = 0.8 + Math.sin(localTime * 4.5) * 0.2;
    return (React.createElement("g", null,
        React.createElement("defs", null,
            React.createElement("linearGradient", { id: "sc12-wall", x1: "0", y1: "0", x2: "0", y2: "1" },
                React.createElement("stop", { offset: "0%", stopColor: "#FDE7C8" }),
                React.createElement("stop", { offset: "100%", stopColor: "#EBC299" }))),
        React.createElement("g", { transform: `translate(${parallax.x * -10}, ${parallax.y * -7})` },
            React.createElement("rect", { x: "-30", y: "-30", width: "600", height: "820", fill: "url(#sc12-wall)" }),
            React.createElement(TearOffCalendar, { x: 392, y: 56, month: "NOV", day: "8", scale: 1.25, tearProgress: clamp(localTime / 0.7, 0, 1) })),
        React.createElement("g", { transform: `translate(${parallax.x * 6}, ${parallax.y * 4})` },
            React.createElement("rect", { x: "-30", y: "608", width: "600", height: "170", fill: "#D5A67E", stroke: INK, strokeWidth: "3" }),
            React.createElement(JensenRig, { x: 270, y: 496, scale: 1.32, pose: "holdMemo", mood: "somber", isTalking: localTime > 0.25 && localTime < 2.4, reactionPulse: reactionPulse, t: localTime })),
        localTime >= 0.8 && (React.createElement("g", { transform: `translate(${270 + parallax.x * 13}, ${458 + parallax.y * 9}) scale(${clamp(shieldScale, 0, 1.05)})` },
            React.createElement("polygon", { points: "0,-188 164,-94 164,94 0,188 -164,94 -164,-94", fill: "#4ADE80", fillOpacity: 0.2 * shieldGlow, stroke: "#16A34A", strokeWidth: "6", strokeLinejoin: "round" }),
            React.createElement("polygon", { points: "0,-168 146,-84 146,84 0,168 -146,84 -146,-84", fill: "none", stroke: "#86EFAC", strokeWidth: "2.8", strokeDasharray: "10 8" }),
            React.createElement("g", { transform: "translate(0, -196)" },
                React.createElement("rect", { x: "-112", y: "-20", width: "224", height: "40", rx: "20", fill: "#DCFCE7", stroke: "#15803D", strokeWidth: "2.8" }),
                React.createElement("text", { x: "0", y: "6", textAnchor: "middle", fill: "#14532D", fontSize: "14.5", fontWeight: "900", letterSpacing: "1.2" }, "BOARD SUPPORT HOLDS"))))));
};
// SCENE 13: NOV 11: SHIELD SHATTERED
const Scene13Shattered = ({ localTime, parallax, reactionPulse }) => {
    const d1Rot = easeInOutCubic((localTime - 0.35) / 0.55) * 64;
    const d2Rot = easeInOutCubic((localTime - 0.78) / 0.55) * 68;
    const shattered = localTime >= 1.25;
    const breakAge = Math.max(0, localTime - 1.25);
    const staggerX = shattered ? lerp(270, 326, easeOutCubic(breakAge / 0.7)) : 270;
    return (React.createElement("g", null,
        React.createElement("defs", null,
            React.createElement("linearGradient", { id: "sc13-bg", x1: "0", y1: "0", x2: "0", y2: "1" },
                React.createElement("stop", { offset: "0%", stopColor: "#31121F" }),
                React.createElement("stop", { offset: "100%", stopColor: "#7A2431" }))),
        React.createElement("g", { transform: `translate(${parallax.x * -10}, ${parallax.y * -7})` },
            React.createElement("rect", { x: "-30", y: "-30", width: "600", height: "820", fill: "url(#sc13-bg)" }),
            React.createElement(TearOffCalendar, { x: 392, y: 52, month: "NOV", day: "11", scale: 1.25, tearProgress: clamp(localTime / 0.5, 0, 1) })),
        React.createElement("g", { transform: `translate(${parallax.x * 6}, ${parallax.y * 4})` },
            React.createElement("rect", { x: "-30", y: "616", width: "600", height: "165", fill: "#4A1A26", stroke: INK, strokeWidth: "3" }),
            React.createElement(JensenRig, { x: staggerX, y: 506, scale: 1.26, pose: shattered ? 'stagger' : 'shocked', mood: "shocked", sweat: true, reactionPulse: reactionPulse, t: localTime }),
            !shattered && (React.createElement("polygon", { points: "270,308 408,386 408,542 270,620 132,542 132,386", fill: "#4ADE80", fillOpacity: "0.22", stroke: "#22C55E", strokeWidth: "5.5" })),
            shattered && (React.createElement("g", { transform: "translate(270, 464)" }, [
                { dx: -150, dy: -135, r: -95, pts: '0,-34 38,8 -28,24' },
                { dx: 165, dy: -110, r: 120, pts: '0,-28 42,16 -22,30' },
                { dx: -125, dy: 110, r: -140, pts: '-26,-20 34,-12 12,32' },
                { dx: 155, dy: 96, r: 135, pts: '-30,-16 32,-22 18,28' },
                { dx: 20, dy: -185, r: 85, pts: '-22,-22 26,-10 -8,28' },
                { dx: 10, dy: 145, r: -75, pts: '-24,-18 28,12 -14,26' },
            ].map((sh, i) => (React.createElement("polygon", { key: i, points: sh.pts, fill: "#4ADE80", stroke: "#15803D", strokeWidth: "2.6", opacity: clamp(1 - breakAge / 2.2, 0, 1), transform: `translate(${sh.dx * breakAge * 0.9}, ${sh.dy * breakAge * 0.8 + breakAge * breakAge * 75}) rotate(${sh.r * breakAge * 1.4})` }))))),
            React.createElement("g", { transform: `translate(76, 616) rotate(${d1Rot})` },
                React.createElement("rect", { x: "-26", y: "-212", width: "52", height: "212", rx: "10", fill: "#DC2626", stroke: INK, strokeWidth: "3.2" }),
                React.createElement("line", { x1: "-18", y1: "-106", x2: "18", y2: "-106", stroke: "#FCA5A5", strokeWidth: "3" }),
                React.createElement("text", { x: "0", y: "-138", textAnchor: "middle", fill: "#FFFFFF", fontSize: "12", fontWeight: "900", transform: "rotate(-90 0 -138)" }, "3RD REPORT")),
            React.createElement("g", { transform: `translate(154, 616) rotate(${d2Rot})` },
                React.createElement("rect", { x: "-26", y: "-228", width: "52", height: "228", rx: "10", fill: "#B91C1C", stroke: INK, strokeWidth: "3.2" }),
                React.createElement("line", { x1: "-18", y1: "-114", x2: "18", y2: "-114", stroke: "#FCA5A5", strokeWidth: "3" }),
                React.createElement("text", { x: "0", y: "-144", textAnchor: "middle", fill: "#FFFFFF", fontSize: "13", fontWeight: "900", transform: "rotate(-90 0 -144)" }, "VP AFFAIR")))));
};
// SCENE 14: NOV 12: THE EXIT
const Scene14Exit = ({ localTime, parallax, reactionPulse }) => {
    const isWalking = localTime >= 1.35;
    const walkT = clamp((localTime - 1.35) / 2.6, 0, 1);
    const jensenX = lerp(215, 620, easeInOutCubic(walkT));
    return (React.createElement("g", null,
        React.createElement("defs", null,
            React.createElement("linearGradient", { id: "sc14-twilight", x1: "0", y1: "0", x2: "0", y2: "1" },
                React.createElement("stop", { offset: "0%", stopColor: "#1B2340" }),
                React.createElement("stop", { offset: "60%", stopColor: "#43476A" }),
                React.createElement("stop", { offset: "100%", stopColor: "#947B86" }))),
        React.createElement("g", { transform: `translate(${parallax.x * -10}, ${parallax.y * -7})` },
            React.createElement("rect", { x: "-30", y: "-30", width: "600", height: "820", fill: "#2A2D3E" }),
            React.createElement("g", { transform: "translate(36, 48)" },
                React.createElement("rect", { width: "468", height: "320", rx: "20", fill: "url(#sc14-twilight)", stroke: INK, strokeWidth: "3.2" }),
                React.createElement("g", { fill: "#191F36", opacity: "0.88" },
                    React.createElement("rect", { x: "26", y: "198", width: "54", height: "120", rx: "4" }),
                    React.createElement("rect", { x: "92", y: "156", width: "66", height: "162", rx: "4" }),
                    React.createElement("rect", { x: "172", y: "210", width: "52", height: "108", rx: "4" }),
                    React.createElement("rect", { x: "240", y: "138", width: "76", height: "180", rx: "4" }),
                    React.createElement("rect", { x: "332", y: "182", width: "58", height: "136", rx: "4" }),
                    React.createElement("rect", { x: "402", y: "216", width: "48", height: "102", rx: "4" })),
                React.createElement(FourPointStar, { x: 82, y: 76, size: 10, t: localTime }),
                React.createElement(FourPointStar, { x: 386, y: 92, size: 12, t: localTime, phase: 1.4 }),
                React.createElement("line", { x1: "156", y1: "0", x2: "156", y2: "320", stroke: "#475569", strokeWidth: "5" }),
                React.createElement("line", { x1: "312", y1: "0", x2: "312", y2: "320", stroke: "#475569", strokeWidth: "5" })),
            React.createElement(TearOffCalendar, { x: 42, y: 64, month: "NOV", day: "12", scale: 1.12 })),
        React.createElement("g", { transform: `translate(${parallax.x * 6}, ${parallax.y * 4})` },
            React.createElement("rect", { x: "-30", y: "576", width: "600", height: "200", fill: "#524654", stroke: INK, strokeWidth: "3" }),
            React.createElement(EmptyExecutiveChair, { x: 358, y: 508, scale: 1.18 }),
            jensenX < 610 && (React.createElement(JensenRig, { x: jensenX, y: 496, scale: 1.26, pose: isWalking ? 'walk' : 'waveGoodbye', mood: "somber", isTalking: false, reactionPulse: reactionPulse, t: localTime })))));
};
// SCENE 15: THE KINGDOM CONTINUES
const Scene15Kingdom = ({ localTime, parallax, reactionPulse }) => {
    const barGrow = easeOutElastic((localTime - 0.35) / 1.6);
    const cloudDrift = Math.sin(localTime * 1.8) * 18;
    const coletteSlide = easeOutCubic(localTime / 0.85);
    const coletteX = lerp(-80, 154, coletteSlide);
    return (React.createElement("g", null,
        React.createElement("defs", null,
            React.createElement("linearGradient", { id: "sc15-horizon", x1: "0", y1: "0", x2: "0", y2: "1" },
                React.createElement("stop", { offset: "0%", stopColor: "#8BD3FF" }),
                React.createElement("stop", { offset: "58%", stopColor: "#FDE68A" }),
                React.createElement("stop", { offset: "100%", stopColor: "#FDBA74" }))),
        React.createElement("g", { transform: `translate(${parallax.x * -10}, ${parallax.y * -7})` },
            React.createElement("rect", { x: "-30", y: "-30", width: "600", height: "820", fill: "#FFF4E4" }),
            React.createElement("g", { transform: "translate(32, 44)" },
                React.createElement("rect", { width: "476", height: "254", rx: "22", fill: "url(#sc15-horizon)", stroke: INK, strokeWidth: "3.2" }),
                React.createElement("circle", { cx: "238", cy: "212", r: "76", fill: "#FFFBEB", opacity: "0.6" }),
                React.createElement(FourPointStar, { x: 74, y: 62, size: 11, t: localTime }),
                React.createElement(FourPointStar, { x: 412, y: 58, size: 12, t: localTime, phase: 1.3 }),
                React.createElement("g", { transform: `translate(${128 + cloudDrift}, 88)` },
                    React.createElement("path", { d: "M -48 16 Q -52 -6 -26 -8 Q -14 -28 16 -22 Q 42 -24 46 -2 Q 60 0 56 16 Z", fill: "#94A3B8", stroke: INK, strokeWidth: "2.6" }),
                    React.createElement("text", { x: "4", y: "9", textAnchor: "middle", fill: "#FFFFFF", fontSize: "14", fontWeight: "900" }, "SEC")),
                React.createElement("g", { transform: `translate(${342 - cloudDrift}, 110)` },
                    React.createElement("path", { d: "M -56 16 Q -60 -6 -30 -8 Q -16 -28 18 -22 Q 48 -24 52 -2 Q 66 0 62 16 Z", fill: "#64748B", stroke: INK, strokeWidth: "2.6" }),
                    React.createElement("text", { x: "4", y: "9", textAnchor: "middle", fill: "#FFFFFF", fontSize: "13.5", fontWeight: "900" }, "CONGRESS")))),
        React.createElement("g", { transform: `translate(${parallax.x * 6}, ${parallax.y * 4})` },
            React.createElement("g", { transform: "translate(364, 412)" },
                React.createElement("rect", { x: "-126", y: "-82", width: "252", height: "164", rx: "20", fill: "#FFFDF9", stroke: INK, strokeWidth: "3" }),
                React.createElement("text", { x: "0", y: "-48", textAnchor: "middle", fill: "#15803D", fontSize: "16", fontWeight: "900", letterSpacing: "1" }, "2X REVENUE"),
                [32, 50, 68, 96].map((h, i) => {
                    const hh = h * clamp(barGrow - i * 0.08, 0, 1.06);
                    return (React.createElement("rect", { key: i, x: -88 + i * 48, y: 62 - hh, width: "32", height: hh, rx: "6", fill: i === 3 ? '#16A34A' : '#4ADE80', stroke: INK, strokeWidth: "2.4" }));
                })),
            React.createElement(ColetteRig, { x: coletteX, y: 520, scale: 1.26, isTalking: localTime > 0.3 && localTime < 3.9, reactionPulse: reactionPulse, t: localTime })),
        React.createElement("g", { transform: `translate(${parallax.x * 13}, ${parallax.y * 8})` },
            React.createElement("path", { d: "M -20 608 L 560 608 L 580 778 L -40 778 Z", fill: "#2A2433", stroke: INK, strokeWidth: "3.2" }),
            [0, 1, 2, 3, 4, 5].map((col) => [0, 1, 2].map((row) => {
                const isLight = (col + row) % 2 === 0;
                const yTop = 622 + row * 44;
                const xOff = (col - 2.5) * (76 + row * 12) + 270;
                return (React.createElement("rect", { key: `${col}-${row}`, x: xOff - 34, y: yTop, width: "68", height: "36", rx: "4", fill: isLight ? '#433852' : '#1E1926', stroke: "#64748B", strokeWidth: "1", opacity: "0.9" }));
            })),
            React.createElement(GlowingAiChip, { x: 270, y: 678, scale: 1.18, t: localTime }))));
};
// Scene Router Helper
const renderSceneById = (id, props) => {
    switch (id) {
        case 1:
            return React.createElement(Scene01AiKing, { ...props });
        case 2:
            return React.createElement(Scene02Empire, { ...props });
        case 3:
            return React.createElement(Scene03Shock, { ...props });
        case 4:
            return React.createElement(Scene04Singapore, { ...props });
        case 5:
            return React.createElement(Scene05Route, { ...props });
        case 6:
            return React.createElement(Scene06Alice, { ...props });
        case 7:
            return React.createElement(Scene07IntelAlert, { ...props });
        case 8:
            return React.createElement(Scene08SecretMemo, { ...props });
        case 9:
            return React.createElement(Scene09NoWarning, { ...props });
        case 10:
            return React.createElement(Scene10Oct29, { ...props });
        case 11:
            return React.createElement(Scene11Congress, { ...props });
        case 12:
            return React.createElement(Scene12Confession, { ...props });
        case 13:
            return React.createElement(Scene13Shattered, { ...props });
        case 14:
            return React.createElement(Scene14Exit, { ...props });
        case 15:
        default:
            return React.createElement(Scene15Kingdom, { ...props });
    }
};
// ============================================================================
// MAIN STANDALONE PORTRAIT VIDEO COMPONENT (ZERO CONTROLS, PURE 9:16 PREVIEW)
// ============================================================================
export default function App() {
    const [elapsed, setElapsed] = useState(0);
    const [parallax, setParallax] = useState({ x: 0, y: 0 });
    const [sparkles, setSparkles] = useState([]);
    const [reactionPulse, setReactionPulse] = useState(0);
    const stageSvgRef = useRef(null);
    const audioRef = useRef(null);
    const targetParallaxRef = useRef({ x: 0, y: 0 });
    const currentParallaxRef = useRef({ x: 0, y: 0 });
    const reactionStartRef = useRef(-10);
    const lastSceneIdRef = useRef(1);
    if (!audioRef.current) {
        audioRef.current = new SubtleAudioEngine();
    }
    // Smooth 60fps continuous auto-playing loop + parallax interpolation + reaction pulse
    useEffect(() => {
        let rafId;
        const startTime = performance.now();
        const tick = (now) => {
            const sec = ((now - startTime) / 1000) % TOTAL_DURATION;
            setElapsed(sec);
            // Smoothly lerp pointer parallax
            const cp = currentParallaxRef.current;
            const tp = targetParallaxRef.current;
            cp.x += (tp.x - cp.x) * 0.085;
            cp.y += (tp.y - cp.y) * 0.085;
            setParallax({ x: cp.x, y: cp.y });
            // Update click reaction pulse (0 -> 1 over 0.45s)
            const sinceReaction = (now - reactionStartRef.current) / 1000;
            if (sinceReaction >= 0 && sinceReaction <= 0.45) {
                setReactionPulse(sinceReaction / 0.45);
            }
            else {
                setReactionPulse(0);
            }
            // Prune completed sparkle bursts
            setSparkles((prev) => (prev.length > 0 ? prev.filter((sp) => now - sp.born < 650) : prev));
            rafId = requestAnimationFrame(tick);
        };
        rafId = requestAnimationFrame(tick);
        return () => cancelAnimationFrame(rafId);
    }, []);
    // Derive active scene index, local time, and crossfade blend with previous scene
    const sceneIndex = Math.min(SCENE_COUNT - 1, Math.floor(elapsed / SCENE_DURATION));
    const activeScene = SCENES[sceneIndex];
    const localTime = elapsed - sceneIndex * SCENE_DURATION;
    const prevScene = SCENES[(sceneIndex - 1 + SCENE_COUNT) % SCENE_COUNT];
    const isCrossfading = localTime < CROSSFADE_DURATION;
    const crossfadeAlpha = isCrossfading ? easeInOutCubic(localTime / CROSSFADE_DURATION) : 1;
    // Trigger subtle procedural SFX on scene transitions (once silently unlocked by click)
    useEffect(() => {
        if (activeScene.id !== lastSceneIdRef.current) {
            lastSceneIdRef.current = activeScene.id;
            audioRef.current?.play(activeScene.sfx);
        }
    }, [activeScene]);
    // Pointer parallax handler over the portrait video
    const handlePointerMove = useCallback((e) => {
        const rect = e.currentTarget.getBoundingClientRect();
        const nx = ((e.clientX - rect.left) / rect.width) * 2 - 1;
        const ny = ((e.clientY - rect.top) / rect.height) * 2 - 1;
        targetParallaxRef.current = { x: clamp(nx, -1, 1), y: clamp(ny, -1, 1) };
    }, []);
    const handlePointerLeave = useCallback(() => {
        targetParallaxRef.current = { x: 0, y: 0 };
    }, []);
    // Interactive click inside stage: golden sparkle burst + character reaction + unlock audio
    const handleStageClick = useCallback((e) => {
        audioRef.current?.unlock();
        audioRef.current?.play('sparkle');
        reactionStartRef.current = performance.now();
        if (!stageSvgRef.current)
            return;
        const rect = stageSvgRef.current.getBoundingClientRect();
        const svgX = clamp(((e.clientX - rect.left) / rect.width) * 540, 20, 520);
        const svgY = clamp(((e.clientY - rect.top) / rect.height) * 756, 20, 736);
        const id = `${Date.now()}-${Math.random()}`;
        setSparkles((prev) => [...prev.slice(-5), { id, x: svgX, y: svgY, born: performance.now() }]);
    }, []);
    // Subtitle smooth entry fade/slide
    const subEnter = easeOutCubic(clamp(localTime / 0.34, 0, 1));
    const subExit = localTime > SCENE_DURATION - 0.25 ? clamp((SCENE_DURATION - localTime) / 0.25, 0, 1) : 1;
    const subOpacity = subEnter * subExit;
    const subTranslateY = (1 - subEnter) * 10;
    const sceneProgressPct = clamp((localTime / SCENE_DURATION) * 100, 0, 100);
    const nowMs = performance.now();
    return (React.createElement("div", { className: "w-screen h-screen flex items-center justify-center overflow-hidden select-none", style: { backgroundColor: '#0E0D10' } },
        React.createElement("div", { onPointerMove: handlePointerMove, onPointerLeave: handlePointerLeave, className: "relative flex flex-col overflow-hidden", style: {
                height: 'min(94vh, 960px)',
                maxWidth: '94vw',
                aspectRatio: '9 / 16',
                borderRadius: '26px',
                backgroundColor: '#161318',
                boxShadow: '0 30px 90px rgba(0, 0, 0, 0.72), 0 0 0 1px rgba(255, 240, 214, 0.1)',
            } },
            React.createElement("div", { onClick: handleStageClick, className: "relative w-full overflow-hidden cursor-pointer", style: { height: '78.75%' } },
                React.createElement("svg", { ref: stageSvgRef, viewBox: "0 0 540 756", preserveAspectRatio: "xMidYMid slice", className: "w-full h-full block" },
                    React.createElement("defs", null,
                        React.createElement("clipPath", { id: "strict-stage-clip" },
                            React.createElement("rect", { x: "0", y: "0", width: "540", height: "756" }))),
                    React.createElement("g", { clipPath: "url(#strict-stage-clip)" },
                        isCrossfading && (React.createElement("g", { opacity: 1 - crossfadeAlpha }, renderSceneById(prevScene.id, {
                            localTime: SCENE_DURATION - 0.02,
                            parallax,
                            reactionPulse: 0,
                        }))),
                        React.createElement("g", { opacity: crossfadeAlpha }, renderSceneById(activeScene.id, {
                            localTime,
                            parallax,
                            reactionPulse,
                        })),
                        sparkles.map((sp) => {
                            const age = clamp((nowMs - sp.born) / 650, 0, 1);
                            const ease = easeOutCubic(age);
                            return (React.createElement("g", { key: sp.id, transform: `translate(${sp.x}, ${sp.y})`, pointerEvents: "none" },
                                React.createElement("circle", { r: 10 + ease * 46, fill: "none", stroke: "#FDE047", strokeWidth: "3", opacity: 1 - age }),
                                [0, 45, 90, 135, 180, 225, 270, 315].map((deg, idx) => {
                                    const rad = (deg * Math.PI) / 180;
                                    const dist = 10 + ease * (idx % 2 === 0 ? 54 : 38);
                                    const sx = Math.cos(rad) * dist;
                                    const sy = Math.sin(rad) * dist;
                                    const sz = (1 - age) * (idx % 2 === 0 ? 9 : 6);
                                    return (React.createElement("path", { key: deg, d: `M ${sx} ${sy - sz} Q ${sx + sz * 0.25} ${sy - sz * 0.25} ${sx + sz} ${sy} Q ${sx + sz * 0.25} ${sy + sz * 0.25} ${sx} ${sy + sz} Q ${sx - sz * 0.25} ${sy + sz * 0.25} ${sx - sz} ${sy} Q ${sx - sz * 0.25} ${sy - sz * 0.25} ${sx} ${sy - sz} Z`, fill: idx % 2 === 0 ? '#FEF08A' : '#F59E0B', opacity: 1 - age }));
                                })));
                        })))),
            React.createElement("div", { className: "relative w-full flex flex-col justify-center items-center px-6 text-center", style: {
                    height: '21.25%',
                    backgroundColor: '#161318',
                    borderTop: '1px solid rgba(245, 190, 95, 0.26)',
                } },
                React.createElement("div", { className: "absolute top-0 left-0 h-[2px]", style: {
                        width: `${sceneProgressPct}%`,
                        background: `linear-gradient(90deg, #F59E0B, ${activeScene.accent})`,
                    } }),
                React.createElement("div", { className: "flex flex-col items-center justify-center w-full", style: {
                        opacity: subOpacity,
                        transform: `translateY(${subTranslateY}px)`,
                    } },
                    React.createElement("div", { className: "uppercase font-extrabold tracking-[0.18em] mb-2", style: {
                            fontSize: 'clamp(9px, 1.15vh, 11px)',
                            color: '#F5B959',
                        } },
                        "SCENE ",
                        activeScene.code,
                        " / 15 \u2014 ",
                        activeScene.title),
                    React.createElement("p", { className: "font-bold leading-snug max-w-[94%]", style: {
                            fontSize: 'clamp(13px, 1.95vh, 19px)',
                            color: '#FBF7F0',
                            letterSpacing: '-0.01em',
                        } }, activeScene.subtitle))))));
}
