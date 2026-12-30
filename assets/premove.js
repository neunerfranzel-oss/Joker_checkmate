/**
 * Joker_checkmate.com – Vorzüge (Premoves) wie auf chess.com.
 *
 * Während der Gegner am Zug ist, darf man Züge vormerken – auch mehrere hintereinander.
 * Erlaubt sind alle Felder, die die Figur geometrisch erreichen könnte (Blockaden spielen keine
 * Rolle, denn der Gegner kann bis dahin noch ziehen); nur Felder mit eigener Figur sind tabu.
 * Ausgeführt wird erst, wenn man am Zug ist: ist der vorgemerkte Zug dann legal, wird er sofort
 * gespielt, sonst verfallen alle Vorzüge.
 *
 * Brett-Format wie chess.js board(): matrix[0] = 8. Reihe, matrix[7] = 1. Reihe; Feld = {type, color} oder null.
 */
(function (global) {
    'use strict';

    const FILES = 'abcdefgh';
    const rc = sq => [8 - parseInt(sq[1], 10), FILES.indexOf(sq[0])];
    const sqOf = (r, c) => FILES[c] + (8 - r);
    const inside = (r, c) => r >= 0 && r < 8 && c >= 0 && c < 8;

    /** Mögliche Zielfelder für einen Vorzug der Figur auf sq. */
    function targets(matrix, sq, color) {
        const [r, c] = rc(sq);
        const piece = matrix[r] && matrix[r][c];
        if (!piece || piece.color !== color) return [];
        const out = [];
        const add = (rr, cc) => {
            if (!inside(rr, cc)) return;
            const p = matrix[rr][cc];
            if (p && p.color === color) return;
            out.push(sqOf(rr, cc));
        };
        const ray = (dr, dc) => {
            for (let i = 1; i < 8; i++) add(r + dr * i, c + dc * i);
        };
        switch (piece.type) {
            case 'p': {
                const dir = color === 'w' ? -1 : 1;
                const startRow = color === 'w' ? 6 : 1;
                add(r + dir, c);
                if (r === startRow) add(r + 2 * dir, c);
                add(r + dir, c - 1);
                add(r + dir, c + 1);
                break;
            }
            case 'n':
                [[1, 2], [2, 1], [-1, 2], [-2, 1], [1, -2], [2, -1], [-1, -2], [-2, -1]].forEach(([a, b]) => add(r + a, c + b));
                break;
            case 'b':
                [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([a, b]) => ray(a, b));
                break;
            case 'r':
                [[1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([a, b]) => ray(a, b));
                break;
            case 'q':
                [[1, 1], [1, -1], [-1, 1], [-1, -1], [1, 0], [-1, 0], [0, 1], [0, -1]].forEach(([a, b]) => ray(a, b));
                break;
            case 'k': {
                for (let a = -1; a <= 1; a++) for (let b = -1; b <= 1; b++) if (a || b) add(r + a, c + b);
                const home = color === 'w' ? 7 : 0;
                if (r === home && c === 4) {          // Rochade vormerken
                    if (!matrix[home][5] && !matrix[home][6]) out.push(sqOf(home, 6));
                    if (!matrix[home][3] && !matrix[home][2] && !matrix[home][1]) out.push(sqOf(home, 2));
                }
                break;
            }
            default:
                break;
        }
        return out;
    }

    /** Brett nach dem vorgemerkten Zug (für die Anzeige weiterer Vorzüge). */
    function apply(matrix, from, to) {
        const m = matrix.map(row => row.map(p => (p ? { ...p } : null)));
        const [fr, fc] = rc(from);
        const [tr, tc] = rc(to);
        const piece = m[fr][fc];
        if (!piece) return m;
        m[tr][tc] = piece;
        m[fr][fc] = null;
        if (piece.type === 'k' && Math.abs(tc - fc) === 2) {   // Rochade: Turm mitziehen
            const rookFrom = tc > fc ? 7 : 0;
            const rookTo = tc > fc ? 5 : 3;
            if (m[tr][rookFrom] && m[tr][rookFrom].type === 'r') {
                m[tr][rookTo] = m[tr][rookFrom];
                m[tr][rookFrom] = null;
            }
        }
        if (piece.type === 'p' && (tr === 0 || tr === 7)) m[tr][tc] = { type: 'q', color: piece.color };
        return m;
    }

    /** Brett mit allen Vorzügen der Liste. */
    function applyAll(matrix, list) {
        return list.reduce((acc, pm) => apply(acc, pm.from, pm.to), matrix);
    }

    const api = { targets, apply, applyAll };
    global.JokerPremove = api;
    if (typeof module !== 'undefined') module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
