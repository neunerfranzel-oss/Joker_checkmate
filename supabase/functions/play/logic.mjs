/**
 * Joker_checkmate.com – Spiellogik für Online-Partien (läuft in der Supabase Edge Function
 * und in den Node-Tests). Keine Datenbank- oder Netzwerkzugriffe: nur reine Funktionen.
 *
 * Eine Partie (Zeile der Tabelle games) hat u. a.:
 *   status: 'waiting' | 'active' | 'finished'
 *   white, black: Benutzer-IDs
 *   moves: UCI-Züge, durch Leerzeichen getrennt
 *   fen: aktuelle Stellung
 *   white_ms, black_ms: Restzeit, Stand bei turn_started_at
 *   turn_started_at: ISO-Zeit, seit wann die Seite am Zug denkt
 */

export const TIME_CONTROLS = { bullet: 60000, blitz: 180000, rapid: 600000 };
export const START_ELO = 1200;
export const CHAT_CODES = 10;          // erlaubte Chat-Sätze 1 … 10 (keine freien Texte)

/** Elo-Änderung. score = Ergebnis aus Sicht von A (1, 0.5, 0). K = 40 für neue Spieler, sonst 20. */
export function eloUpdate(ra, rb, score, gamesA = 30, gamesB = 30) {
    const expA = 1 / (1 + Math.pow(10, (rb - ra) / 400));
    const kA = gamesA < 30 ? 40 : 20;
    const kB = gamesB < 30 ? 40 : 20;
    const da = Math.round(kA * (score - expA));
    const db = Math.round(kB * ((1 - score) - (1 - expA)));
    return [Math.max(100, ra + da), Math.max(100, rb + db)];
}

const colorOf = (game, userId) => (game.white === userId ? 'w' : game.black === userId ? 'b' : null);

/** Restzeit beider Seiten zum Zeitpunkt now (ms seit 1970). */
export function clocksAt(game, now) {
    const w = game.white_ms;
    const b = game.black_ms;
    // Wie üblich läuft die Uhr erst, wenn beide Seiten ihren ersten Zug gemacht haben.
    if (game.status !== 'active' || !game.turn_started_at || (game.ply || 0) < 2) return { w, b };
    const elapsed = Math.max(0, now - Date.parse(game.turn_started_at));
    const turn = game.fen.split(' ')[1];
    return turn === 'w' ? { w: w - elapsed, b } : { w, b: b - elapsed };
}

/** Hat die Seite noch Material zum Mattsetzen? (sonst Remis bei Zeitüberschreitung des Gegners) */
export function canMate(fen, color) {
    const board = fen.split(' ')[0];
    const pieces = [...board].filter(c => /[a-z]/i.test(c) && (color === 'w' ? c === c.toUpperCase() : c === c.toLowerCase()));
    const others = pieces.filter(c => c.toLowerCase() !== 'k');
    if (others.length === 0) return false;
    if (others.length === 1 && /[nb]/i.test(others[0])) return false;   // nur Springer oder Läufer
    return true;
}

function finish(result, reason, extra = {}) {
    return { status: 'finished', result, reason, turn_started_at: null, draw_offer: null, ...extra };
}

function timeoutResult(game, flaggedColor) {
    const winner = flaggedColor === 'w' ? 'b' : 'w';
    if (!canMate(game.fen, winner)) return finish('1/2-1/2', 'timeout');
    return finish(winner === 'w' ? '1-0' : '0-1', 'timeout');
}

/** Spielt die Züge von der Grundstellung nach (für Dreifach-Wiederholung). */
export function replay(Chess, moves) {
    const c = new Chess();
    for (const u of moves ? moves.split(' ') : []) {
        if (!c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] })) throw new Error('corrupt');
    }
    return c;
}

/**
 * Zug prüfen und ausführen. Gibt { error } oder { update } zurück (Felder für die Tabelle games).
 */
export function applyMove(game, userId, uci, now, Chess) {
    if (game.status !== 'active') return { error: 'not_active' };
    const color = colorOf(game, userId);
    if (!color) return { error: 'not_player' };
    const turn = game.fen.split(' ')[1];
    if (turn !== color) return { error: 'not_your_turn' };
    if (!/^[a-h][1-8][a-h][1-8][qrbn]?$/.test(uci || '')) return { error: 'bad_move' };

    const clocks = clocksAt(game, now);
    if (clocks[color] <= 0) return { update: { ...timeoutResult(game, color), white_ms: Math.max(0, clocks.w), black_ms: Math.max(0, clocks.b) } };

    const c = replay(Chess, game.moves);
    const m = c.move({ from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci[4] || 'q' });
    if (!m) return { error: 'illegal' };
    const played = m.from + m.to + (m.promotion || '');
    const moves = game.moves ? `${game.moves} ${played}` : played;
    const update = {
        fen: c.fen(),
        moves,
        ply: (game.ply || 0) + 1,
        white_ms: Math.max(0, clocks.w),
        black_ms: Math.max(0, clocks.b),
        turn_started_at: new Date(now).toISOString(),
        draw_offer: null,
        last_move_at: new Date(now).toISOString()
    };
    if (c.in_checkmate()) return { update: { ...update, ...finish(color === 'w' ? '1-0' : '0-1', 'mate') } };
    if (c.in_stalemate()) return { update: { ...update, ...finish('1/2-1/2', 'stalemate') } };
    if (c.insufficient_material()) return { update: { ...update, ...finish('1/2-1/2', 'material') } };
    if (c.in_threefold_repetition()) return { update: { ...update, ...finish('1/2-1/2', 'repetition') } };
    if (c.in_draw()) return { update: { ...update, ...finish('1/2-1/2', 'fifty') } };
    return { update };
}

/** Zeitüberschreitung beanspruchen (jeder Spieler darf das; der Server prüft die Uhr). */
export function claimTimeout(game, userId, now) {
    if (game.status !== 'active') return { error: 'not_active' };
    if (!colorOf(game, userId)) return { error: 'not_player' };
    const clocks = clocksAt(game, now);
    const turn = game.fen.split(' ')[1];
    if (clocks[turn] > 0) return { error: 'not_flagged', remaining: clocks[turn] };
    return { update: { ...timeoutResult(game, turn), white_ms: Math.max(0, clocks.w), black_ms: Math.max(0, clocks.b) } };
}

export function resign(game, userId, now) {
    if (game.status !== 'active') return { error: 'not_active' };
    const color = colorOf(game, userId);
    if (!color) return { error: 'not_player' };
    const clocks = clocksAt(game, now);
    return { update: { ...finish(color === 'w' ? '0-1' : '1-0', 'resign'), white_ms: Math.max(0, clocks.w), black_ms: Math.max(0, clocks.b) } };
}

/** Abbrechen ist nur möglich, solange noch nicht beide Seiten gezogen haben (ohne Elo-Wertung). */
export function abort(game, userId) {
    if (!colorOf(game, userId) && game.created_by !== userId) return { error: 'not_player' };
    if (game.status === 'waiting') return { update: finish('*', 'abort') };
    if (game.status !== 'active') return { error: 'not_active' };
    if ((game.ply || 0) >= 2) return { error: 'too_late' };
    return { update: finish('*', 'abort') };
}

export function offerDraw(game, userId) {
    if (game.status !== 'active') return { error: 'not_active' };
    if (!colorOf(game, userId)) return { error: 'not_player' };
    if (game.draw_offer && game.draw_offer !== userId) return { update: finish('1/2-1/2', 'agreement') };   // Gegenangebot = annehmen
    return { update: { draw_offer: userId } };
}

export function acceptDraw(game, userId) {
    if (game.status !== 'active') return { error: 'not_active' };
    if (!colorOf(game, userId)) return { error: 'not_player' };
    if (!game.draw_offer || game.draw_offer === userId) return { error: 'no_offer' };
    return { update: finish('1/2-1/2', 'agreement') };
}

export function declineDraw(game, userId) {
    if (!colorOf(game, userId)) return { error: 'not_player' };
    return { update: { draw_offer: null } };
}

/** Neue Elo-Werte nach Partieende, oder null (abgebrochen). */
export function ratingChanges(result, white, black) {
    if (!['1-0', '0-1', '1/2-1/2'].includes(result)) return null;
    const score = result === '1-0' ? 1 : result === '0-1' ? 0 : 0.5;
    const [nw, nb] = eloUpdate(white.elo, black.elo, score, white.games, black.games);
    const stat = s => (s === 1 ? 'wins' : s === 0 ? 'losses' : 'draws');
    return {
        white: { elo: nw, games: white.games + 1, [stat(score)]: (white[stat(score)] || 0) + 1 },
        black: { elo: nb, games: black.games + 1, [stat(1 - score)]: (black[stat(1 - score)] || 0) + 1 },
        diff: { white: nw - white.elo, black: nb - black.elo }
    };
}

/** Spielernamen: 3–20 Zeichen, Buchstaben, Ziffern, Unterstrich; einfache Sperrliste. */
const BLOCKED = ['admin', 'moderator', 'support', 'fuck', 'shit', 'nazi', 'hitler', 'sex', 'porn', 'arsch', 'fick', 'hure', 'nutte', 'wichser', 'fotze', 'nigg', 'schwuchtel'];
export function validUsername(name) {
    if (typeof name !== 'string' || !/^[A-Za-z0-9_]{3,20}$/.test(name)) return false;
    const low = name.toLowerCase();
    return !BLOCKED.some(w => low.includes(w));
}
