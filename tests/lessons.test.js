// Prüft die Lektionsdatenbank gegen die echten Schachregeln (chess.js).
// Ausführen: npm test
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { Chess } = require('../vendor/chess.js');
const { LESSONS } = require('../assets/lessons.js');

test('es gibt 12 Eröffnungen und 10 Gambits', () => {
    assert.equal(LESSONS.filter(l => l.type === 'opening').length, 12);
    assert.equal(LESSONS.filter(l => l.type === 'gambit').length, 10);
});

test('IDs sind eindeutig', () => {
    const ids = LESSONS.map(l => l.id);
    assert.equal(new Set(ids).size, ids.length);
});

for (const lesson of LESSONS) {
    test(`${lesson.name}: Pflichtfelder und legale Zugfolge`, () => {
        for (const key of ['id', 'type', 'eco', 'name', 'color', 'ytSearch', 'summary', 'idea', 'plan']) {
            assert.ok(lesson[key], `Feld "${key}" fehlt`);
        }
        assert.match(lesson.eco, /^[A-E]\d\d$/);
        assert.ok(['w', 'b'].includes(lesson.color));
        assert.ok(lesson.moves.length >= 2);

        const chess = new Chess();
        lesson.moves.forEach((m, i) => {
            assert.ok(m.note, `Zug ${i + 1} ohne Kommentar`);
            assert.ok(chess.move(m.san), `Zug ${i + 1} (${m.san}) ist illegal`);
        });
    });

    if (lesson.type === 'gambit') {
        test(`${lesson.name}: genau ein Gambit-Zug, gespielt von der Seite des Lernenden`, () => {
            const sacs = lesson.moves.map((m, i) => ({ m, i })).filter(x => x.m.sac);
            assert.equal(sacs.length, 1);
            const side = sacs[0].i % 2 === 0 ? 'w' : 'b';
            assert.equal(side, lesson.color);
        });
    }
}
