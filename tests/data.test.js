// Prüft Video-Zuordnungen und den UCI-Parser der Engine-Anbindung.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const { LESSONS, LESSON_VIDEOS, CHANNEL } = require('../assets/lessons.js');
const { parseInfo, MATE_CP } = require('../assets/engine.js');

test('Video-Zuordnungen verweisen auf existierende Lektionen und gültige IDs', () => {
    const ids = new Set(LESSONS.map(l => l.id));
    for (const [lessonId, videos] of Object.entries(LESSON_VIDEOS)) {
        assert.ok(ids.has(lessonId), `unbekannte Lektion ${lessonId}`);
        for (const v of videos) {
            assert.match(v.id, /^[A-Za-z0-9_-]{11}$/);
            assert.ok(Number.isInteger(v.start) && v.start >= 0);
            assert.ok(['de', 'en'].includes(v.lang));
            assert.ok(v.title);
        }
    }
    assert.ok(CHANNEL.url.includes('@chesspage1real'));
});

test('jede Lektion hat ein videos-Array', () => {
    for (const l of LESSONS) assert.ok(Array.isArray(l.videos));
});

test('parseInfo liest Centipawn- und Matt-Bewertungen', () => {
    const a = parseInfo('info depth 12 seldepth 18 multipv 1 score cp 34 nodes 1000 nps 1 pv e2e4 e7e5 g1f3');
    assert.equal(a.score, 34);
    assert.equal(a.depth, 12);
    assert.deepEqual(a.pv.slice(0, 2), ['e2e4', 'e7e5']);
    const b = parseInfo('info depth 20 multipv 1 score mate 3 pv d1h5');
    assert.equal(b.score, MATE_CP - 3);
    const c = parseInfo('info depth 20 multipv 1 score mate -2 pv e1e2');
    assert.equal(c.score, -MATE_CP + 2);
    assert.equal(parseInfo('info string NNUE evaluation enabled'), null);
});
