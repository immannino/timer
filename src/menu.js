import './theme.js';
import { registerVisuals, VISUALS } from './visuals.js';
import { themeGroups, themePalette, themePatch, hasDarkVariant, isDark, APPEARANCES, FRAMES, LAYOUTS, FONTS, loadSettings, saveSettings, resetSettings, applyTheme } from './settings.js';

import { formatTime } from './time.js';

const DEMO_MS = 3 * 60 * 1000 + 25 * 1000;
const { createApp } = Vue;

const app = createApp({
    data() {
        return {
            s: loadSettings(),
            groups: themeGroups(),
            appearances: APPEARANCES,
            layouts: LAYOUTS,
            frames: FRAMES,
            fonts: FONTS,
            saved: false,
            colorFields: [
                ['background', 'Background'],
                ['text', 'Text'],
                ['accent', 'Buttons'],
                ['accentText', 'Button text'],
                ['danger', 'Stop / danger'],
            ],
            visuals: VISUALS,
            demoMs: 0,
            demoStatus: 'running',
        };
    },
    computed: {
        demo() { return formatTime(this.demoMs); },
    },
    mounted() {
        this.mq = window.matchMedia?.('(prefers-color-scheme: dark)');
        this.mq?.addEventListener('change', this.onAppearance);
        // Looping fake countdown so every visualization can be previewed.
        const start = Date.now();
        this._demo = setInterval(() => {
            this.demoMs = DEMO_MS - ((Date.now() - start) % DEMO_MS);
        }, 100);
    },
    beforeUnmount() {
        clearInterval(this._demo);
        this.mq?.removeEventListener('change', this.onAppearance);
    },
    watch: {
        s: {
            deep: true,
            handler(val) {
                applyTheme(val);
                saveSettings(val);
                this.saved = true;
                clearTimeout(this._t);
                this._t = setTimeout(() => { this.saved = false; }, 1200);
            },
        },
    },
    methods: {
        pickPreset(key) {
            this.s = { ...this.s, ...themePatch(key, isDark(this.s)) };
        },
        cardStyle(key) {
            const p = themePalette(key, isDark(this.s));
            return { background: p.background, color: p.text, borderColor: p.text };
        },
        swatch(key) { return themePalette(key, isDark(this.s)).accent; },
        // Appearance changed: swap in the matching palette when the theme has one.
        onAppearance() {
            if (hasDarkVariant(this.s.preset)) this.s = { ...this.s, ...themePatch(this.s.preset, isDark(this.s)) };
        },
        markCustom() { this.s.preset = 'custom'; },
        reset() {
            this.s = resetSettings();
            applyTheme(this.s);
        },
        testSound() {
            const a = this.$refs.audio;
            a.volume = this.s.volume;
            a.currentTime = 0;
            a.play().catch(() => {});
        },
    },
});
registerVisuals(app);
app.mount('#app');
