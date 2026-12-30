/**
 * Joker_checkmate.com – Elo-Regel (Stufen statt Formel). Start: 100 Elo.
 *
 * Gewinnt der Schwächere (Überraschung), gibt es viele Punkte – je grösser der Unterschied, desto mehr:
 *   Unterschied 0–9: 10 · 10–30: 50 · 31–100: 60 · 101–300: 70 · 301–600: 80 · 601–1000: 90 · ab 1001: 100
 * Gewinnt der Stärkere (Favorit), gibt es wenige Punkte:
 *   Unterschied 0–9: 10 · 10–30: 8 · 31–100: 6 · 101–300: 4 · 301–1000: 2 · ab 1001: 1
 * Remis: ab 10 Punkten Unterschied gewinnt der Schwächere ein Viertel des Überraschungswerts,
 *   der Stärkere verliert gleich viel; darunter ändert sich nichts.
 * Der Gewinner bekommt genau so viel, wie der Verlierer abgibt. Niemand fällt unter 0.
 *
 * Wird im Browser (Bots, Anzeige) und – als Kopie in supabase/functions/play/logic.mjs – auf dem Server
 * verwendet; tests/elo.test.js prüft, dass beide gleich rechnen.
 */
(function (global) {
    'use strict';

    const START_ELO = 100;

    function upsetPoints(diff) {
        if (diff <= 9) return 10;
        if (diff <= 30) return 50;
        if (diff <= 100) return 60;
        if (diff <= 300) return 70;
        if (diff <= 600) return 80;
        if (diff <= 1000) return 90;
        return 100;
    }

    function favouritePoints(diff) {
        if (diff <= 9) return 10;
        if (diff <= 30) return 8;
        if (diff <= 100) return 6;
        if (diff <= 300) return 4;
        if (diff <= 1000) return 2;
        return 1;
    }

    /**
     * Elo-Änderung für Spieler A gegen B. score = 1 (A gewinnt), 0.5 (Remis), 0 (A verliert).
     * Gibt [Änderung A, Änderung B] zurück (B = −A, ausser bei der Untergrenze 0).
     */
    function change(ra, rb, score) {
        const diff = Math.abs(ra - rb);
        let delta;
        if (score === 0.5) {
            const p = diff <= 9 ? 0 : Math.round(upsetPoints(diff) / 4);
            delta = ra < rb ? p : ra > rb ? -p : 0;
        } else {
            const aWins = score === 1;
            const winner = aWins ? ra : rb;
            const loser = aWins ? rb : ra;
            const pts = winner < loser ? upsetPoints(diff) : favouritePoints(diff);
            delta = aWins ? pts : -pts;
        }
        // Untergrenze 0: der Gewinner bekommt nur, was der Verlierer noch abgeben kann.
        delta = delta > 0 ? Math.min(delta, rb) : Math.max(delta, -ra);
        return [delta || 0, -delta || 0];
    }

    const api = { START_ELO, upsetPoints, favouritePoints, change };
    global.JokerElo = api;
    if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
