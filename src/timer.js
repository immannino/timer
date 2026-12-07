// Shared timer app used by index.html (classic) and minimal.html.
import './theme.js';
import { toMs, formatTime, progress } from './time.js';
import { loadSettings, saveSettings, applyTheme, themePatch, hasDarkVariant, isDark } from './settings.js';
import { registerVisuals } from './visuals.js';

const STATE_KEY = 'timer.active.v1';
const TICK_MS = 100;
const BASE_TITLE = 'timer | spaghet';

const { createApp } = Vue;

const app = createApp({
    data() {
        return {
            settings: loadSettings(),
            activeForm: 'Enter Duration',
            form: { hours: null, minutes: null, seconds: null },
            // idle | running | paused | ended
            status: 'idle',
            durationMs: 0,
            remainingMs: 0,
            endAt: 0,
            handle: null,
        };
    },
    computed: {
        isTimerActive() { return this.status !== 'idle'; },
        isMinimal() { return this.settings.layout === 'minimal'; },
        isPaused() { return this.status === 'paused'; },
        isTimerEnded() { return this.status === 'ended'; },
        timerStateText() { return this.isPaused ? 'RESUME' : 'PAUSE'; },
        prettyTime() { return formatTime(this.remainingMs); },
        progressPct() { return progress(this.durationMs, this.remainingMs) * 100; },
        formMs() { return toMs(this.form.hours, this.form.minutes, this.form.seconds); },
        isFormValid() { return this.formMs > 0; },
        formEndTime() {
            return this.isFormValid ? new Date(Date.now() + this.formMs).toLocaleTimeString() : null;
        },
        endTimeText() {
            return this.status === 'running' ? new Date(this.endAt).toLocaleTimeString() : null;
        },
    },
    mounted() {
        this.restore();
        window.addEventListener('storage', this.onStorage);
        this.mq = window.matchMedia?.('(prefers-color-scheme: dark)');
        this.mq?.addEventListener('change', this.reapplyTheme);
        document.addEventListener('visibilitychange', this.tick);
    },
    beforeUnmount() {
        this.clearTick();
        window.removeEventListener('storage', this.onStorage);
        this.mq?.removeEventListener('change', this.reapplyTheme);
        document.removeEventListener('visibilitychange', this.tick);
    },
    methods: {
        // ---- lifecycle -------------------------------------------------
        start(ms) {
            if (ms <= 0) return;
            this.stopAlarm();
            this.requestNotifications();
            this.durationMs = ms;
            this.remainingMs = ms;
            this.endAt = Date.now() + ms;
            this.status = 'running';
            this.startTick();
            this.persist();
        },
        createTimer() {
            this.start(this.formMs);
        },
        quickTimer(h, m, s) {
            this.form = { hours: h, minutes: m, seconds: s };
            this.start(toMs(h, m, s));
        },
        repeatTimer() {
            this.start(this.durationMs);
        },
        playPause() {
            if (this.status === 'running') {
                this.clearTick();
                this.remainingMs = Math.max(0, this.endAt - Date.now());
                this.status = 'paused';
            } else if (this.status === 'paused') {
                this.endAt = Date.now() + this.remainingMs;
                this.status = 'running';
                this.startTick();
            }
            this.persist();
        },
        cancel() {
            this.clearTick();
            this.stopAlarm();
            this.status = 'idle';
            this.activeForm = 'Enter Duration';
            document.title = BASE_TITLE;
            this.persist();
        },

        // ---- ticking ---------------------------------------------------
        startTick() {
            this.clearTick();
            this.handle = setInterval(this.tick, TICK_MS);
            this.tick();
        },
        clearTick() {
            if (this.handle !== null) clearInterval(this.handle);
            this.handle = null;
        },
        tick() {
            if (this.status !== 'running') return;
            this.remainingMs = Math.max(0, this.endAt - Date.now());
            if (this.remainingMs === 0) {
                this.finish();
            } else {
                document.title = `${this.prettyTime} | timer`;
            }
        },
        finish() {
            this.clearTick();
            this.status = 'ended';
            document.title = 'TIMER ENDED | spaghet';
            this.persist();
            this.alert();
        },

        // ---- alerts ----------------------------------------------------
        alert() {
            if (this.settings.notifications && 'Notification' in window && Notification.permission === 'granted') {
                try { new Notification('Timer done', { icon: 'assets/Logo.png' }); } catch { /* some mobile browsers only allow SW notifications */ }
            }
            if (this.settings.sound) {
                const audio = this.$refs.audio;
                audio.volume = this.settings.volume;
                audio.currentTime = 0;
                audio.play().catch(() => { /* autoplay blocked; the visual alert still shows */ });
            }
        },
        stopAlarm() {
            const audio = this.$refs.audio;
            if (audio) { audio.pause(); audio.currentTime = 0; }
        },
        requestNotifications() {
            // Asked on a user gesture (starting a timer) rather than on page load.
            if (this.settings.notifications && 'Notification' in window && Notification.permission === 'default') {
                Notification.requestPermission().catch(() => {});
            }
        },
        toggleSound() {
            this.settings.sound = !this.settings.sound;
            saveSettings(this.settings);
        },

        // ---- themes ----------------------------------------------------
        // System light/dark changed: re-apply the current theme's matching palette.
        reapplyTheme() {
            const key = this.settings.preset;
            if (this.settings.appearance === 'auto' && hasDarkVariant(key)) {
                this.settings = { ...this.settings, ...themePatch(key, isDark(this.settings)) };
                applyTheme(this.settings);
                saveSettings(this.settings);
            }
        },

        // ---- persistence (survive refresh) -----------------------------
        persist() {
            try {
                if (this.status === 'idle') return localStorage.removeItem(STATE_KEY);
                localStorage.setItem(STATE_KEY, JSON.stringify({
                    status: this.status, durationMs: this.durationMs,
                    remainingMs: this.remainingMs, endAt: this.endAt,
                }));
            } catch { /* storage unavailable */ }
        },
        restore() {
            let saved;
            try { saved = JSON.parse(localStorage.getItem(STATE_KEY)); } catch { return; }
            if (!saved || !saved.durationMs) return;
            this.durationMs = saved.durationMs;
            this.remainingMs = saved.remainingMs;
            this.endAt = saved.endAt;
            if (saved.status === 'running') {
                this.status = 'running';
                this.startTick();
            } else if (saved.status === 'paused' || saved.status === 'ended') {
                this.status = saved.status;
            }
        },
        onStorage(e) {
            // Another tab changed settings; pick them up.
            if (e.key === 'timer.settings.v1') {
                this.settings = loadSettings();
                applyTheme(this.settings);
            }
        },

        // ---- form ------------------------------------------------------
        clampField(field, max) {
            const v = Number(this.form[field]);
            if (this.form[field] !== null && this.form[field] !== '' && (v > max || v < 0)) {
                this.form[field] = Math.min(max, Math.max(0, v));
            }
        },
    },
});
registerVisuals(app);
app.mount('#app');

// Register the service worker (production builds only).
if ('serviceWorker' in navigator && location.protocol === 'https:') {
    window.addEventListener('load', () => {
        navigator.serviceWorker
            .register(new URL('../serviceworker.js', import.meta.url))
            .catch((e) => console.warn('SW registration failed', e));
    });
}
