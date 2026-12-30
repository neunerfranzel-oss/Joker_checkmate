// Prüft die Elo-Stufen (Start 100) und dass Browser (assets/elo.js) und Server (logic.mjs) gleich rechnen.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const E = require('../assets/elo.js');

test('Stufen nach Vorgabe: 1–9 → 10, 10–30 → 50, ab 1001 → 100', () => {
    assert.equal(E.START_ELO, 100);
    assert.deepEqual(E.change(100, 105, 1), [10, -10]);
    assert.deepEqual(E.change(100, 130, 1), [50, -50]);
    assert.deepEqual(E.change(100, 1200, 1), [100, -100]);
    assert.deepEqual(E.change(1200, 100, 0), [-100, 100]);
});

test('Wer mehr Elo hat und verliert, verliert mehr als bei einem Sieg gewonnen wird', () => {
    const [, lossFav] = E.change(100, 400, 1);   // Favorit (400) verliert
    const [winFav] = E.change(400, 100, 1);      // Favorit gewinnt
    assert.ok(-lossFav > winFav);
});

test('Remis: Schwächerer gewinnt etwas, nie unter 0', () => {
    assert.deepEqual(E.change(100, 100, 0.5), [0, 0]);
    const [a, b] = E.change(100, 300, 0.5);
    assert.ok(a > 0 && b === -a);
    assert.deepEqual(E.change(3, 50, 0), [-3, 3]);
    assert.deepEqual(E.change(50, 3, 1), [3, -3]);
});

test('Browser und Server rechnen identisch', async () => {
    const L = await import('../supabase/functions/play/logic.mjs');
    for (const ra of [0, 5, 100, 109, 130, 400, 1100, 2500]) {
        for (const rb of [0, 7, 100, 111, 131, 401, 1101, 3000]) {
            for (const s of [0, 0.5, 1]) assert.deepEqual(L.eloChange(ra, rb, s), E.change(ra, rb, s), `${ra}/${rb}/${s}`);
        }
    }
});
