// Prüft die Regeln der Anti-Cheat-KI: strenge Schwellen, 7 Tage beim 1. Mal, dauerhaft beim 2. Mal, Elo-Ausgleich.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const load = () => import('../tools/anticheat/rules.mjs');
const mv = (loss, match) => ({ loss, match, decided: false, forced: false });

test('Engine-Spiel über viele Züge ist verdächtig, menschliches Spiel nicht', async () => {
    const R = await load();
    const engine = Array.from({ length: 30 }, (_, i) => mv(i % 10 === 0 ? 30 : 0, i % 10 !== 0));
    assert.ok(R.suspicious(R.metrics(engine)));
    const human = Array.from({ length: 30 }, (_, i) => mv(i % 3 === 0 ? 60 : 5, i % 3 !== 0));
    assert.ok(!R.suspicious(R.metrics(human)));
    const short = Array.from({ length: 12 }, () => mv(0, true));
    assert.ok(!R.suspicious(R.metrics(short)), 'zu wenige Züge');
});

test('Entschiedene Stellungen und erzwungene Züge zählen nicht', async () => {
    const R = await load();
    const v = R.moveVerdict(800, 750, 'a1a2', 'a1a3', 20);
    assert.equal(v.decided, true);
    assert.equal(R.moveVerdict(10, 10, 'e2e4', 'e2e4', 1).forced, true);
    assert.equal(R.metrics([{ ...mv(0, true), decided: true }]).n, 0);
});

test('Sperre: 1. Mal 7 Tage, 2. Mal dauerhaft', async () => {
    const R = await load();
    const now = Date.UTC(2027, 0, 1);
    const first = R.decideBan({ ban_count: 0 }, now);
    assert.equal(first.action, 'ban_week');
    assert.equal(Date.parse(first.update.banned_until) - now, 7 * 86400000);
    const second = R.decideBan({ ban_count: 1 }, now);
    assert.equal(second.action, 'ban_permanent');
    assert.equal(second.update.ban_permanent, true);
    assert.equal(R.decideBan({ ban_permanent: true }, now), null);
});

test('Elo-Ausgleich: Gegner bekommt Verlust zurück, Betrüger verliert den Gewinn', async () => {
    const R = await load();
    const r = R.refunds({ white: 'cheat', black: 'opp', white_diff: 50, black_diff: -50 }, 'cheat');
    assert.deepEqual(r, [{ id: 'opp', delta: 50 }, { id: 'cheat', delta: -50 }]);
});
