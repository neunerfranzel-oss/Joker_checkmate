/**
 * Joker_checkmate.com – Regeln der Anti-Cheat-KI (reine Funktionen, getestet in tests/anticheat.test.js).
 *
 * Idee: Wer heimlich eine Engine benutzt, spielt über viele Züge fast nur Engine-Bestzüge und
 * verliert dabei kaum etwas. Menschen – auch Grossmeister im Blitz – machen deutlich mehr
 * Ungenauigkeiten. Die Schwellen sind bewusst streng, damit keine ehrlichen Spieler gesperrt werden.
 */

export const RULES = {
    skipPlies: 16,          // Eröffnung (je 8 Züge) nicht werten – die kennt man auswendig
    minMoves: 20,           // mindestens 20 gewertete eigene Züge
    decidedCp: 500,         // Stellungen, die schon entschieden sind (±5 Bauern), nicht werten
    maxAcpl: 12,            // durchschnittlicher Verlust höchstens 0,12 Bauern …
    minMatch: 0.85,         // … UND mindestens 85 % Engine-Bestzüge
    banDays: 7
};

/**
 * Kennzahlen eines Spielers aus der Zuganalyse.
 * moves: [{ loss, match, decided, forced }] – loss in Hundertstel-Bauern (≥ 0)
 */
export function metrics(moves) {
    const counted = moves.filter(m => !m.decided && !m.forced);
    if (!counted.length) return { n: 0, acpl: 0, match: 0 };
    const acpl = counted.reduce((s, m) => s + Math.min(m.loss, 1000), 0) / counted.length;
    const match = counted.filter(m => m.match).length / counted.length;
    return { n: counted.length, acpl: Math.round(acpl * 10) / 10, match: Math.round(match * 1000) / 1000 };
}

export function suspicious(m) {
    return m.n >= RULES.minMoves && m.acpl <= RULES.maxAcpl && m.match >= RULES.minMatch;
}

/** Sperre festlegen: 1. Verstoss 7 Tage, ab dem 2. dauerhaft. */
export function decideBan(profile, now) {
    if (!profile || profile.ban_permanent) return null;
    if ((profile.ban_count || 0) >= 1) {
        return { action: 'ban_permanent', update: { ban_permanent: true, ban_count: (profile.ban_count || 0) + 1 } };
    }
    return {
        action: 'ban_week',
        update: { banned_until: new Date(now + RULES.banDays * 86400000).toISOString(), ban_count: 1 }
    };
}

/** Elo-Ausgleich für eine Partie mit Betrug: Gegner bekommt Verlust zurück, Betrüger verliert den Gewinn. */
export function refunds(game, cheaterId) {
    const cheaterIsWhite = game.white === cheaterId;
    const cheaterDiff = cheaterIsWhite ? game.white_diff : game.black_diff;
    const oppDiff = cheaterIsWhite ? game.black_diff : game.white_diff;
    const oppId = cheaterIsWhite ? game.black : game.white;
    const out = [];
    if (typeof oppDiff === 'number' && oppDiff < 0 && oppId) out.push({ id: oppId, delta: -oppDiff });
    if (typeof cheaterDiff === 'number' && cheaterDiff > 0) out.push({ id: cheaterId, delta: -cheaterDiff });
    return out;
}

/** Bewertung eines Zuges aus zwei Engine-Ergebnissen (Sicht des ziehenden Spielers). */
export function moveVerdict(bestScore, playedScore, bestMove, playedMove, legalCount) {
    const clamp = v => Math.max(-1000, Math.min(1000, v));
    return {
        loss: Math.max(0, clamp(bestScore) - clamp(playedScore)),
        match: bestMove === playedMove,
        decided: Math.abs(bestScore) >= RULES.decidedCp,
        forced: legalCount <= 1
    };
}
