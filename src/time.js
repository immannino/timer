// Pure time helpers (no DOM / Vue) so they can be unit tested.

const clampInt = (value, max) => {
    const n = Math.floor(Number(value));
    if (!Number.isFinite(n) || n < 0) return 0;
    return Math.min(n, max);
};

export const LIMITS = { hours: 99, minutes: 999, seconds: 999 };

/** Convert form values (strings, numbers, null) to milliseconds. */
export function toMs(hours, minutes, seconds) {
    return (
        clampInt(hours, LIMITS.hours) * 3600 +
        clampInt(minutes, LIMITS.minutes) * 60 +
        clampInt(seconds, LIMITS.seconds)
    ) * 1000;
}

const pad = (n) => String(n).padStart(2, '0');

/** Format milliseconds as HH:MM:SS, rounding up so a 30s timer starts at 00:00:30. */
export function formatTime(ms) {
    const total = Math.max(0, Math.ceil(ms / 1000));
    const h = Math.floor(total / 3600);
    const m = Math.floor((total % 3600) / 60);
    const s = total % 60;
    return `${pad(h)}:${pad(m)}:${pad(s)}`;
}

/** Fraction (0..1) of the timer that has elapsed. */
export function progress(durationMs, remainingMs) {
    if (!durationMs) return 0;
    return Math.min(1, Math.max(0, 1 - remainingMs / durationMs));
}

/** Clamp to 0..1. */
export function frac(x) {
    return Math.min(1, Math.max(0, Number.isFinite(x) ? x : 0));
}
