// User customisation: stored in localStorage and applied as CSS variables.

import { LIFTED_THEMES } from './themes.generated.js';

const KEY = 'timer.settings.v1';

// A theme bundles colors, fonts and the visual style. Choosing one overwrites those fields only
// (sound, volume and notification preferences are left alone).
const CORE_THEMES = {
    classic:  { label: 'Classic',  group: 'Timer', layout: 'classic', visual: 'none',      font: 'system',  timeFont: 'mono',    timeSize: 5, background: '#ffff00', text: '#000000', accent: '#0000ff', accentText: '#ffffff', danger: '#ff0000' },
    minimal:  { label: 'Minimal',  group: 'Timer', layout: 'minimal', visual: 'none',      font: 'mono',    timeFont: 'mono',    timeSize: 4, background: '#ffff00', text: '#000000', accent: '#0000ff', accentText: '#ffffff', danger: '#ff0000' },
    dark:     { label: 'Stopwatch', group: 'Timer', layout: 'classic', visual: 'stopwatch', font: 'system', timeFont: 'mono',    timeSize: 4, background: '#121212', text: '#f2f2f2', accent: '#3b82f6', accentText: '#ffffff', danger: '#ef4444' },
    terminal: { label: 'Terminal', group: 'Timer', layout: 'classic', visual: 'dots',      font: 'mono',    timeFont: 'mono',    timeSize: 4, background: '#001b00', text: '#33ff33', accent: '#33ff33', accentText: '#001b00', danger: '#ff5555' },
    paper:    { label: 'Paper',    group: 'Timer', layout: 'classic', visual: 'rings',     font: 'serif',   timeFont: 'serif',   timeSize: 4, background: '#fafafa', text: '#1a1a1a', accent: '#111111', accentText: '#ffffff', danger: '#d62828' },
    ocean:    { label: 'Ocean',    group: 'Timer', layout: 'classic', visual: 'wave',      font: 'rounded', timeFont: 'rounded', timeSize: 5, background: '#0b3954', text: '#e0f4ff', accent: '#4cc9f0', accentText: '#04202f', danger: '#ff6b6b' },
    sand:     { label: 'Sand',     group: 'Timer', layout: 'classic', visual: 'hourglass', font: 'serif',   timeFont: 'serif',   timeSize: 4, background: '#f4e4c1', text: '#3d2b1f', accent: '#c8832b', accentText: '#ffffff', danger: '#9d0208' },
    sunset:   { label: 'Sunset',   group: 'Timer', layout: 'classic', visual: 'fill',      font: 'system',  timeFont: 'mono',    timeSize: 5, background: '#ff9a62', text: '#2b0f2e', accent: '#7b2cbf', accentText: '#ffffff', danger: '#9d0208' },
};

// Core themes first, then the palettes lifted from yearn.css and barn.app (see scripts/lift-themes.py).
export const THEMES = { ...CORE_THEMES, ...LIFTED_THEMES };

/** Themes grouped for display, in declaration order. */
export function themeGroups() {
    const groups = new Map();
    for (const [key, t] of Object.entries(THEMES)) {
        if (!groups.has(t.group)) groups.set(t.group, []);
        groups.get(t.group).push([key, t]);
    }
    return [...groups].map(([name, items]) => ({ name, items }));
}

export const APPEARANCES = { auto: 'Auto', light: 'Light', dark: 'Dark' };

export function prefersDark() {
    return typeof matchMedia === 'function' && matchMedia('(prefers-color-scheme: dark)').matches;
}

export function isDark(settings) {
    return settings.appearance === 'dark' || (settings.appearance === 'auto' && prefersDark());
}

/** Colors of a theme for light or dark mode (themes without a dark variant look the same in both). */
export function themePalette(key, dark = false) {
    const { label, group, dark: darkVariant, ...base } = THEMES[key];
    const merged = dark && darkVariant ? { ...base, ...darkVariant } : base;
    return { ...STYLE_DEFAULTS, frameColor: merged.text, ...merged };
}

/** The fields a theme overwrites on the user's settings. */
export function themePatch(key, dark = false) {
    return { ...themePalette(key, dark), preset: key };
}

export function hasDarkVariant(key) {
    return !!THEMES[key]?.dark;
}

/** Black or white, whichever reads better on `hex`. */
export function readableOn(hex) {
    const n = parseInt(hex.slice(1), 16);
    const lin = [16, 8, 0].map((sh) => {
        const c = ((n >> sh) & 255) / 255;
        return c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
    });
    const l = 0.2126 * lin[0] + 0.7152 * lin[1] + 0.0722 * lin[2];
    return l > 0.179 ? '#000000' : '#ffffff';
}

// Style effects a theme can carry beyond colors and fonts.
export const FRAMES = { none: 'None', line: 'Line', double: 'Double', thick: 'Thick' };
export const STYLE_DEFAULTS = { scanlines: 0, glow: 0, uppercase: false, frame: 'none', corner: 0, hardShadow: false };

export const LAYOUTS = { classic: 'Classic', minimal: 'Minimal (full-page fill)' };

export const FONTS = {
    system: { label: 'System',     stack: "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', sans-serif" },
    mono:   { label: 'Monospace',  stack: "ui-monospace, 'SF Mono', Menlo, Consolas, monospace" },
    serif:  { label: 'Serif',      stack: "Georgia, 'Times New Roman', serif" },
    vt323:  { label: 'VT323 (terminal)',  stack: "'VT323', ui-monospace, Menlo, Consolas, monospace" },
    pixel:  { label: 'Press Start 2P (pixel)', stack: "'Press Start 2P', ui-monospace, Menlo, monospace" },
    rounded:{ label: 'Rounded',    stack: "ui-rounded, 'Nunito', 'Trebuchet MS', sans-serif" },
};

export const DEFAULTS = {
    ...themePatch('classic'),
    font: 'system',
    timeFont: 'mono',
    appearance: 'auto',
    ...STYLE_DEFAULTS,
    frameColor: '#000000',
    showEndTime: true,
    sound: true,
    volume: 1,            // 0..1
    notifications: true,
};

const HEX = /^#[0-9a-f]{6}$/i;

/** Merge stored values over defaults, discarding anything malformed. */
export function sanitize(raw) {
    const out = { ...DEFAULTS };
    if (!raw || typeof raw !== 'object') return out;
    for (const k of ['background', 'text', 'accent', 'accentText', 'danger']) {
        if (typeof raw[k] === 'string' && HEX.test(raw[k])) out[k] = raw[k];
    }
    if (raw.preset === 'custom' || raw.preset in THEMES) out.preset = raw.preset;
    if (raw.font in FONTS) out.font = raw.font;
    if (raw.timeFont in FONTS) out.timeFont = raw.timeFont;
    if (['none','stopwatch','rings','hourglass','dots','wave','fill'].includes(raw.visual)) out.visual = raw.visual;
    for (const k of ['scanlines', 'glow']) {
        const n = Number(raw[k]);
        if (Number.isFinite(n)) out[k] = Math.min(1, Math.max(0, n));
    }
    const corner = Number(raw.corner);
    if (Number.isFinite(corner)) out.corner = Math.min(24, Math.max(0, corner));
    if (raw.frame in FRAMES) out.frame = raw.frame;
    if (typeof raw.frameColor === 'string' && HEX.test(raw.frameColor)) out.frameColor = raw.frameColor;
    for (const k of ['uppercase', 'hardShadow']) {
        if (typeof raw[k] === 'boolean') out[k] = raw[k];
    }
    if (raw.appearance in APPEARANCES) out.appearance = raw.appearance;
    if (raw.layout in LAYOUTS) out.layout = raw.layout;
    const size = Number(raw.timeSize);
    if (Number.isFinite(size)) out.timeSize = Math.min(10, Math.max(2, size));
    const vol = Number(raw.volume);
    if (Number.isFinite(vol)) out.volume = Math.min(1, Math.max(0, vol));
    for (const k of ['showEndTime', 'sound', 'notifications']) {
        if (typeof raw[k] === 'boolean') out[k] = raw[k];
    }
    return out;
}

export function loadSettings() {
    try {
        return sanitize(JSON.parse(localStorage.getItem(KEY)));
    } catch {
        return { ...DEFAULTS };
    }
}

export function saveSettings(settings) {
    try {
        localStorage.setItem(KEY, JSON.stringify(settings));
    } catch { /* storage unavailable (private mode); settings last for this visit only */ }
}

export function resetSettings() {
    try { localStorage.removeItem(KEY); } catch { /* ignore */ }
    return { ...DEFAULTS };
}

export function applyTheme(s) {
    const root = document.documentElement.style;
    root.setProperty('--background', s.background);
    root.setProperty('--text-color', s.text);
    root.setProperty('--alt-color', s.background);
    root.setProperty('--action-color', s.accent);
    root.setProperty('--action-text', s.accentText);
    root.setProperty('--danger-color', s.danger);
    root.setProperty('--danger-text', readableOn(s.danger));
    // The sound icons are black SVGs; invert them when the text color is light.
    const n = parseInt(s.text.slice(1), 16);
    const lum = (0.299 * (n >> 16) + 0.587 * ((n >> 8) & 255) + 0.114 * (n & 255)) / 255;
    root.setProperty('--icon-filter', lum > 0.5 ? 'invert(1)' : 'none');
    const frames = { none: 'none', line: '1px solid', double: '3px double', thick: '4px solid' };
    root.setProperty('--frame', s.frame === 'none' ? 'none' : `${frames[s.frame]} ${s.frameColor}`);
    root.setProperty('--hard-shadow', s.hardShadow ? `4px 4px 0 ${s.frameColor}` : 'none');
    root.setProperty('--corner', `${s.corner}px`);
    root.setProperty('--scanlines', s.scanlines);
    root.setProperty('--glow', s.glow);
    root.setProperty('--uppercase', s.uppercase ? 'uppercase' : 'none');
    root.setProperty('--font', FONTS[s.font].stack);
    root.setProperty('--time-font', FONTS[s.timeFont].stack);
    root.setProperty('--time-size', `${s.timeSize}rem`);
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', s.background);
}
