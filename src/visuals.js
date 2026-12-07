// Visualizations that react to the remaining time. Registered as <timer-visual>.
import { frac } from './time.js';

export const VISUALS = {
    none:      'Digits only',
    stopwatch: 'Stopwatch',
    rings:     'Rings',
    hourglass: 'Hourglass',
    dots:      'Dots',
    wave:      'Waves (page)',
    fill:      'Fill (page)',
};

const polar = (cx, cy, r, deg) => {
    const a = (deg - 90) * Math.PI / 180;
    return { x: cx + r * Math.cos(a), y: cy + r * Math.sin(a) };
};

const TEMPLATES = {
    stopwatch: `
    <svg class="v-stopwatch" :class="{ ended: status === 'ended' }" viewBox="0 0 200 220" role="img" :aria-label="'Stopwatch'">
        <rect x="90" y="2" width="20" height="14" rx="2" class="v-fill-text"/>
        <rect x="94" y="14" width="12" height="8" class="v-fill-text"/>
        <g transform="translate(0 20)">
            <circle cx="100" cy="100" r="92" class="v-stroke-text" stroke-width="6" fill="none"/>
            <line v-for="t in ticks" :key="t.i" :x1="t.x1" :y1="t.y1" :x2="t.x2" :y2="t.y2"
                  class="v-stroke-text" :stroke-width="t.major ? 3 : 1"/>
            <g class="hand" :style="{ transform: 'rotate(' + hourDeg + 'deg)' }"><line x1="100" y1="100" x2="100" y2="58" class="v-stroke-text" stroke-width="6" stroke-linecap="round"/></g>
            <g class="hand" :style="{ transform: 'rotate(' + minDeg + 'deg)' }"><line x1="100" y1="100" x2="100" y2="38" class="v-stroke-text" stroke-width="4" stroke-linecap="round"/></g>
            <g class="hand" :style="{ transform: 'rotate(' + secDeg + 'deg)' }">
                <line x1="100" y1="116" x2="100" y2="26" class="v-stroke-danger" stroke-width="2"/>
                <circle cx="100" cy="100" r="5" class="v-fill-danger"/>
            </g>
        </g>
    </svg>`,

    rings: `
    <svg class="v-rings" :class="{ ended: status === 'ended' }" viewBox="0 0 200 200" role="img" aria-label="Progress rings">
        <g v-for="r in rings" :key="r.r" transform="rotate(-90 100 100)">
            <circle cx="100" cy="100" :r="r.r" fill="none" class="v-stroke-text" stroke-width="12" opacity=".15"/>
            <circle cx="100" cy="100" :r="r.r" fill="none" :class="r.cls" stroke-width="12" stroke-linecap="round"
                    :stroke-dasharray="r.c" :style="r.style"/>
        </g>
    </svg>`,

    dots: `
    <svg class="v-dots" :class="{ ended: status === 'ended' }" viewBox="0 0 200 200" role="img" aria-label="Dot rings">
        <circle v-for="d in dotList" :key="d.key" :cx="d.x" :cy="d.y" :r="d.r" :class="d.lit ? d.cls : 'v-fill-text'" :opacity="d.lit ? 1 : .15"/>
    </svg>`,

    hourglass: `
    <svg class="v-hourglass" :class="{ running: status === 'running', ended: status === 'ended' }" viewBox="0 0 200 260" role="img" aria-label="Hourglass">
        <defs><clipPath id="v-glass"><path :d="glass"/></clipPath></defs>
        <g clip-path="url(#v-glass)">
            <rect x="0" y="10" width="200" height="120" class="v-fill-accent sand" :style="{ transform: 'translateY(' + (1 - remainingFrac) * 120 + 'px)' }"/>
            <rect x="0" y="130" width="200" height="120" class="v-fill-accent sand" :style="{ transform: 'translateY(' + remainingFrac * 120 + 'px)' }"/>
            <line v-if="status === 'running' && remainingFrac > 0" x1="100" y1="124" x2="100" y2="250" class="v-stroke-accent stream" stroke-width="3"/>
        </g>
        <path :d="glass" fill="none" class="v-stroke-text" stroke-width="6" stroke-linejoin="round"/>
        <rect x="30" y="2" width="140" height="10" rx="3" class="v-fill-text"/>
        <rect x="30" y="248" width="140" height="10" rx="3" class="v-fill-text"/>
    </svg>`,

    // Page-level layers: sit behind the whole page.
    wave: `
    <div class="page-layer" :style="{ height: remainingFrac * 100 + '%' }" aria-hidden="true">
        <svg class="wave" viewBox="0 0 1200 40" preserveAspectRatio="none"><path d="M0 20 Q150 0 300 20 T600 20 T900 20 T1200 20 V40 H0Z"/></svg>
        <svg class="wave back" viewBox="0 0 1200 40" preserveAspectRatio="none"><path d="M0 20 Q150 40 300 20 T600 20 T900 20 T1200 20 V40 H0Z"/></svg>
    </div>`,

    fill: `<div class="page-layer fill" :style="{ height: (1 - remainingFrac) * 100 + '%' }" aria-hidden="true"></div>`,
};

export function registerVisuals(app) {
    app.component('timer-visual', {
        props: { kind: String, remainingMs: Number, durationMs: Number, status: String },
        template: `<div class="visual" :class="'visual-' + kind"><template v-if="kind === 'stopwatch'">${TEMPLATES.stopwatch}</template>
            <template v-if="kind === 'rings'">${TEMPLATES.rings}</template>
            <template v-if="kind === 'dots'">${TEMPLATES.dots}</template>
            <template v-if="kind === 'hourglass'">${TEMPLATES.hourglass}</template>
            <template v-if="kind === 'wave'">${TEMPLATES.wave}</template>
            <template v-if="kind === 'fill'">${TEMPLATES.fill}</template>
        </div>`,
        data() {
            const ticks = [];
            for (let i = 0; i < 60; i++) {
                const major = i % 5 === 0;
                const a = polar(100, 100, 74, i * 6);
                const b = polar(100, 100, major ? 64 : 69, i * 6);
                ticks.push({ i, major, x1: a.x, y1: a.y, x2: b.x, y2: b.y });
            }
            return {
                ticks,
                C: 2 * Math.PI * 80,
                glass: 'M40 10 H160 C160 70 110 100 106 125 V135 C110 160 160 190 160 250 H40 C40 190 90 160 94 135 V125 C90 100 40 70 40 10 Z',
                prevRing: {},
            };
        },
        computed: {
            remainingSec() { return this.remainingMs / 1000; },
            remainingFrac() { return this.durationMs ? frac(this.remainingMs / this.durationMs) : 0; },
            // Unbounded angles that only ever decrease, so hands never spin backwards at a wrap.
            secDeg() { return this.remainingSec * 6; },
            minDeg() { return this.remainingSec / 60 * 6; },
            hourDeg() { return this.remainingSec / 3600 * 30; },
            rings() {
                const rs = this.remainingSec;
                const hourSpan = Math.max(1, Math.ceil(this.durationMs / 3600000));
                const defs = [
                    { r: 88, f: rs / 3600 / hourSpan, cls: 'v-stroke-danger' },
                    { r: 68, f: (rs % 3600) / 3600,   cls: 'v-stroke-text' },
                    { r: 48, f: (rs % 60) / 60,       cls: 'v-stroke-accent' },
                ];
                return defs.map((d, i) => {
                    const c = 2 * Math.PI * d.r;
                    // Skip the animation when a ring wraps from empty back to full.
                    const wrapped = d.f > (this.prevRing[i] ?? d.f) + 0.02;
                    this.prevRing[i] = d.f;
                    return {
                        r: d.r, c, cls: d.cls,
                        style: { strokeDashoffset: c * (1 - d.f), transition: wrapped ? 'none' : undefined },
                    };
                });
            },
            dotList() {
                const rs = Math.ceil(this.remainingSec);
                const secs = rs % 60 === 0 && rs > 0 ? 60 : rs % 60;
                const mins = Math.min(60, Math.floor(rs / 60) % 60);
                const hrs = Math.min(24, Math.floor(rs / 3600));
                const out = [];
                const ring = (n, lit, radius, size, cls, key) => {
                    for (let i = 0; i < n; i++) {
                        const p = polar(100, 100, radius, i * 360 / n);
                        out.push({ key: key + i, x: p.x, y: p.y, r: size, lit: i < lit, cls });
                    }
                };
                ring(60, secs, 90, 2.6, 'v-fill-accent', 's');
                ring(60, mins, 74, 2.6, 'v-fill-text', 'm');
                ring(24, hrs, 56, 3.4, 'v-fill-danger', 'h');
                return out;
            },
        },
    });
}
