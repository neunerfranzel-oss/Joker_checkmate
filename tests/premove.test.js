// Prüft die Vorzug-Geometrie (Premoves) wie bei chess.com.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { Chess } = require('../vendor/chess.js');
const P = require('../assets/premove.js');

test('Vorzüge: Springer, Bauer, Läufer durch Blockaden, keine eigenen Felder', () => {
    const b = new Chess().board();
    assert.deepEqual(P.targets(b, 'g1', 'w').sort(), ['f3', 'h3']);
    assert.deepEqual(P.targets(b, 'e2', 'w').sort(), ['d3', 'e3', 'e4', 'f3']);
    assert.ok(P.targets(b, 'f1', 'w').includes('a6'));          // Läufer „durch“ den e2-Bauern
    assert.deepEqual(P.targets(b, 'e7', 'w'), []);                // fremde Figur
});

test('Vorzüge hintereinander und Rochade', () => {
    const c = new Chess('r3k2r/8/8/8/8/8/8/R3K2R w KQkq - 0 1');
    const b = c.board();
    assert.ok(P.targets(b, 'e1', 'w').includes('g1'));
    const after = P.apply(b, 'e1', 'g1');
    assert.equal(after[7][6].type, 'k');
    assert.equal(after[7][5].type, 'r');
    const chain = P.applyAll(new Chess().board(), [{ from: 'e2', to: 'e4' }, { from: 'e4', to: 'e5' }]);
    assert.equal(chain[3][4].type, 'p');
});
