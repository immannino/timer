import { test } from 'node:test';
import assert from 'node:assert/strict';
import { toMs, formatTime, progress } from '../src/time.js';
import { sanitize, DEFAULTS } from '../src/settings.js';

test('toMs handles blanks, strings and negatives', () => {
    assert.equal(toMs(null, '', undefined), 0);
    assert.equal(toMs(1, 2, 3), 3723000);
    assert.equal(toMs('0', '1', '30'), 90000);
    assert.equal(toMs(-5, 0, 10), 10000);
});

test('formatTime rounds up and pads', () => {
    assert.equal(formatTime(30000), '00:00:30');
    assert.equal(formatTime(29001), '00:00:30');
    assert.equal(formatTime(0), '00:00:00');
    assert.equal(formatTime(-50), '00:00:00');
    assert.equal(formatTime(26 * 3600 * 1000), '26:00:00');
});

test('progress is clamped', () => {
    assert.equal(progress(0, 0), 0);
    assert.equal(progress(1000, 1000), 0);
    assert.equal(progress(1000, 250), 0.75);
    assert.equal(progress(1000, -5), 1);
});

test('sanitize rejects bad stored values', () => {
    assert.deepEqual(sanitize(null), DEFAULTS);
    const s = sanitize({ background: 'red', accent: '#123456', font: 'nope', timeSize: 99, volume: -1, sound: 'yes' });
    assert.equal(s.background, DEFAULTS.background);
    assert.equal(s.accent, '#123456');
    assert.equal(s.font, DEFAULTS.font);
    assert.equal(s.timeSize, 10);
    assert.equal(s.volume, 0);
    assert.equal(s.sound, DEFAULTS.sound);
});
