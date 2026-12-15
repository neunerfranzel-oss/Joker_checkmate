// Prüft die Rechtsseiten: alle Sprachen vorhanden, Pflichtinhalte enthalten, Lizenzdateien existieren.
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
require('../assets/i18n.js');
const LEGAL = require('../assets/legal.js');
const { SITE_CONFIG } = require('../assets/site-config.js');

const root = path.join(__dirname, '..');
const LANGS = ['de', 'da', 'en-GB', 'en-US'];

test('alle Abschnitte existieren in allen Sprachen', () => {
    for (const lang of LANGS) {
        for (const sec of LEGAL.SECTIONS) {
            const html = LEGAL.render(lang, sec, SITE_CONFIG);
            assert.ok(html.length > 400, `${lang}/${sec} zu kurz`);
            assert.ok(LEGAL.tabLabel(lang, sec), `${lang}/${sec} Tab-Name`);
        }
    }
});

test('Datenschutz nennt Hosting, YouTube, lokale Speicherung und Aufsichtsbehörde', () => {
    for (const lang of LANGS) {
        const html = LEGAL.render(lang, 'privacy', SITE_CONFIG);
        for (const needle of ['GitHub', 'youtube-nocookie.com', 'localStorage', 'edoeb.admin.ch', 'policies.google.com']) {
            assert.ok(html.includes(needle), `${lang}: ${needle} fehlt`);
        }
    }
});

test('Betreiberangaben werden übernommen und maskiert', () => {
    const cfg = { ...SITE_CONFIG, operatorName: 'Erika <Muster>', email: 'info@example.ch', location: 'Luzern, Schweiz' };
    const html = LEGAL.render('de', 'imprint', cfg);
    assert.ok(html.includes('Erika &lt;Muster&gt;'));
    assert.ok(html.includes('mailto:info@example.ch'));
    assert.ok(html.includes('Luzern, Schweiz'));
});

test('alle verlinkten lokalen Lizenz- und Quelldateien existieren', () => {
    const html = LEGAL.SECTIONS.map(sec => LEGAL.render('de', sec, SITE_CONFIG)).join('');
    const local = [...html.matchAll(/href="([^"#:]+)"/g)].map(m => m[1]);
    assert.ok(local.length >= 5);
    for (const f of local) assert.ok(fs.existsSync(path.join(root, f)), `fehlt: ${f}`);
});

test('US-Englisch: license statt licence', () => {
    const html = LEGAL.render('en-US', 'licenses', SITE_CONFIG);
    assert.ok(!/[Ll]icence/.test(html));
});
