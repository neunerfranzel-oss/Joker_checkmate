// Prüft die Lernaufgaben: 10 Stufen à 20 Aufgaben, alle Züge legal, Matt-Aufgaben enden matt,
// Schwierigkeit steigt von Stufe zu Stufe.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { Chess } = require('../vendor/chess.js');
const { PUZZLE_LEVELS } = require('../assets/puzzles.data.js');
const I18N = require('../assets/i18n.js');

test('10 Stufen mit je 20 Aufgaben, eindeutige IDs', () => {
    assert.equal(PUZZLE_LEVELS.length, 10);
    const ids = new Set();
    for (const lvl of PUZZLE_LEVELS) {
        assert.equal(lvl.puzzles.length, 20, lvl.id);
        lvl.puzzles.forEach(p => { assert.ok(!ids.has(p.id), p.id); ids.add(p.id); });
    }
});

test('alle Lösungszüge sind legal, Matt-Aufgaben enden matt', () => {
    for (const lvl of PUZZLE_LEVELS) {
        for (const p of lvl.puzzles) {
            const c = new Chess();
            assert.ok(c.load(p.fen), `${p.id}: FEN`);
            for (const u of p.moves.split(' ')) {
                const m = c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
                assert.ok(m, `${p.id}: ${u} illegal`);
            }
            assert.equal(p.moves.split(' ').length % 2, 0, `${p.id}: Zuganzahl`);
            if (p.themes.split(' ').includes('mate')) assert.ok(c.in_checkmate(), `${p.id}: kein Matt`);
        }
    }
});

test('Schwierigkeit steigt mit jeder Stufe', () => {
    const avg = l => l.puzzles.reduce((s, p) => s + p.rating, 0) / l.puzzles.length;
    for (let i = 1; i < PUZZLE_LEVELS.length; i++) {
        assert.ok(avg(PUZZLE_LEVELS[i]) > avg(PUZZLE_LEVELS[i - 1]), PUZZLE_LEVELS[i].id);
    }
});

test('Stufennamen und Motive sind übersetzt', () => {
    for (const lvl of PUZZLE_LEVELS) assert.ok(I18N.STRINGS.de['lvl.' + lvl.id], lvl.id);
    const generic = new Set('advantage crushing short long veryLong middlegame endgame opening master masterVsMaster oneMove mate mateIn1 mateIn2 mateIn3 mateIn4 mateIn5 equality'.split(' '));
    for (const lvl of PUZZLE_LEVELS) for (const p of lvl.puzzles) for (const th of p.themes.split(' ')) {
        if (!generic.has(th) || ['middlegame', 'endgame', 'opening'].includes(th)) assert.ok(I18N.STRINGS.de['th.' + th], th);
    }
});
