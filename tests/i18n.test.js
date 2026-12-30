// Prüft, dass alle Sprachen vollständig übersetzt sind und alle verwendeten Schlüssel existieren.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const I18N = require('../assets/i18n.js');
const { LESSONS } = require('../assets/lessons.js');
const { LESSON_TEXT } = require('../assets/lessons.i18n.js');

const root = path.join(__dirname, '..');
const de = I18N.STRINGS.de;

test('alle Sprachen haben dieselben Schlüssel wie Deutsch', () => {
    for (const code of ['da', 'en-GB', 'en-US']) {
        const dict = I18N.STRINGS[code];
        const missing = Object.keys(de).filter(k => !(k in dict));
        const extra = Object.keys(dict).filter(k => !(k in de));
        assert.deepEqual(missing, [], `${code}: fehlende Schlüssel`);
        assert.deepEqual(extra, [], `${code}: überzählige Schlüssel`);
    }
});

test('Platzhalter stimmen in allen Sprachen überein', () => {
    const ph = s => (s.match(/\{\w+\}/g) || []).sort().join(',');
    for (const code of ['da', 'en-GB', 'en-US']) {
        for (const k of Object.keys(de)) {
            assert.equal(ph(I18N.STRINGS[code][k]), ph(de[k]), `${code}: ${k}`);
        }
    }
});

test('alle in index.html und app.js verwendeten Schlüssel existieren', () => {
    const html = fs.readFileSync(path.join(root, 'index.html'), 'utf8');
    const js = fs.readFileSync(path.join(root, 'assets/app.js'), 'utf8') + fs.readFileSync(path.join(root, 'assets/online.js'), 'utf8');
    const keys = new Set();
    for (const m of html.matchAll(/data-i18n(?:-html|-title|-aria|-placeholder|-alt)?="([^"]+)"/g)) keys.add(m[1]);
    for (const m of js.matchAll(/\bt\('([a-z][\w.]+)'/g)) keys.add(m[1]);
    for (const m of js.matchAll(/(?:updatePracticeText|setMoveBadge|showCoachAlert|showBotUi|setEngineStatus)\('([a-z][\w.]+)'/g)) keys.add(m[1]);
    for (const m of js.matchAll(/label: '([a-z][\w.]+)'/g)) keys.add(m[1]);
    const missing = [...keys].filter(k => !k.endsWith('.') && !(k in de));   // 'lvl.' + id usw. sind dynamische Präfixe
    assert.deepEqual(missing, []);
});

test('Lektionen sind auf Englisch und Dänisch vollständig übersetzt', () => {
    for (const base of ['en', 'da']) {
        for (const l of LESSONS) {
            const tr = LESSON_TEXT[base][l.id];
            assert.ok(tr, `${base}: ${l.id} fehlt`);
            for (const f of ['name', 'summary', 'idea', 'plan']) assert.ok(tr[f], `${base}: ${l.id}.${f}`);
            assert.equal(tr.notes.length, l.moves.length, `${base}: ${l.id} Anzahl Zugkommentare`);
        }
    }
});

test('US-Englisch verwendet amerikanische Schreibweise', () => {
    assert.equal(I18N.toUsSpelling('Sicilian Defence in the centre'), 'Sicilian Defense in the center');
    I18N.setLanguage('en-US');
    assert.match(I18N.t('settings.designHint'), /color/);
    I18N.setLanguage('en-GB');
    assert.match(I18N.t('settings.designHint'), /colour/);
    I18N.setLanguage('de');
});
