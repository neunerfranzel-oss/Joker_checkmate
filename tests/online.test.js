// Prüft die Server-Logik der Online-Partien (Züge, Uhr, Zeitüberschreitung, Elo, Remis, Namen)
// und das Datenbankschema (Gegnersuche, Einladung, Zugriffsregeln) in einer echten Postgres-Instanz (PGlite).
const { test } = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const { Chess } = require('../vendor/chess.js');

const load = () => import('../supabase/functions/play/logic.mjs');
const W = 'u-white', B = 'u-black';
const START = 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1';
const AFTER2 = 'rnbqkbnr/pppp1ppp/8/4p3/4P3/8/PPPP1PPP/RNBQKBNR w KQkq - 0 2';
const game = (o = {}) => ({ id: 'g', status: 'active', white: W, black: B, fen: AFTER2, moves: 'e2e4 e7e5', ply: 2,
    white_ms: 60000, black_ms: 60000, turn_started_at: new Date(1000000).toISOString(), ...o });

test('legaler Zug wird ausgeführt, Uhr wird abgezogen', async () => {
    const L = await load();
    const r = L.applyMove(game(), W, 'g1f3', 1000000 + 5000, Chess);
    assert.ok(r.update);
    assert.equal(r.update.moves, 'e2e4 e7e5 g1f3');
    assert.equal(r.update.ply, 3);
    assert.equal(r.update.white_ms, 55000);
    assert.equal(r.update.black_ms, 60000);
    assert.match(r.update.fen, / b /);
});

test('illegale Züge, falscher Spieler und falsche Seite werden abgelehnt', async () => {
    const L = await load();
    assert.equal(L.applyMove(game(), W, 'e4e6', 1000100, Chess).error, 'illegal');
    assert.equal(L.applyMove(game(), B, 'd7d5', 1000100, Chess).error, 'not_your_turn');
    assert.equal(L.applyMove(game(), 'fremd', 'e2e4', 1000100, Chess).error, 'not_player');
    assert.equal(L.applyMove(game(), W, 'xx', 1000100, Chess).error, 'bad_move');
    assert.equal(L.applyMove(game({ status: 'finished' }), W, 'e2e4', 1000100, Chess).error, 'not_active');
});

test('Matt beendet die Partie (Narrenmatt)', async () => {
    const L = await load();
    let g = game({ fen: START, moves: '', ply: 0 });
    let t = 1000000;
    for (const [u, mv] of [[W, 'f2f3'], [B, 'e7e5'], [W, 'g2g4'], [B, 'd8h4']]) {
        t += 1000;
        const r = L.applyMove(g, u, mv, t, Chess);
        assert.ok(r.update, mv);
        g = { ...g, ...r.update };
    }
    assert.equal(g.status, 'finished');
    assert.equal(g.result, '0-1');
    assert.equal(g.reason, 'mate');
});

test('Zug nach abgelaufener Zeit = Zeitverlust; Zeitanspruch nur bei 0', async () => {
    const L = await load();
    const r = L.applyMove(game(), W, 'g1f3', 1000000 + 61000, Chess);
    assert.equal(r.update.result, '0-1');
    assert.equal(r.update.reason, 'timeout');
    assert.equal(L.claimTimeout(game(), B, 1000000 + 30000).error, 'not_flagged');
    assert.equal(L.claimTimeout(game(), B, 1000000 + 60001).update.result, '0-1');
});

test('Uhr läuft erst ab dem zweiten Halbzug', async () => {
    const L = await load();
    const r = L.applyMove(game({ fen: START, moves: '', ply: 0 }), W, 'e2e4', 1000000 + 90000, Chess);
    assert.equal(r.update.white_ms, 60000);
    assert.equal(r.update.status, undefined);
});

test('Zeitüberschreitung gegen blanken König = Remis', async () => {
    const L = await load();
    const g = game({ fen: '8/8/8/4k3/8/8/4P3/4K3 w - - 0 1', ply: 40 });   // Schwarz hat nur den König
    assert.equal(L.claimTimeout(g, B, 1000000 + 61000).update.result, '1/2-1/2');
});

test('Aufgeben, Abbrechen und Remisangebote', async () => {
    const L = await load();
    assert.equal(L.resign(game(), W, 1000500).update.result, '0-1');
    assert.equal(L.abort(game({ ply: 1 }), B).update.result, '*');
    assert.equal(L.abort(game(), B).error, 'too_late');
    const offered = { ...game(), ...L.offerDraw(game(), W).update };
    assert.equal(offered.draw_offer, W);
    assert.equal(L.acceptDraw(offered, W).error, 'no_offer');
    assert.equal(L.acceptDraw(offered, B).update.result, '1/2-1/2');
    assert.equal(L.offerDraw(offered, B).update.result, '1/2-1/2');
});

test('Elo-Stufen: Überraschung bringt viel, Favoritensieg wenig', async () => {
    const L = await load();
    assert.deepEqual(L.eloChange(100, 100, 1), [10, -10]);
    assert.deepEqual(L.eloChange(100, 120, 1), [50, -50]);      // 20 Elo weniger und gewonnen
    assert.deepEqual(L.eloChange(120, 100, 1), [8, -8]);        // Favorit gewinnt
    assert.deepEqual(L.eloChange(500, 1600, 1), [100, -100]);   // 1100 Unterschied
    assert.deepEqual(L.eloChange(1600, 500, 0), [-100, 100]);
    assert.deepEqual(L.eloChange(5, 100, 0), [-5, 5]);          // nie unter 0
    const ch = L.ratingChanges('1-0', { elo: 100, games: 0, wins: 0 }, { elo: 100, games: 0, losses: 0 });
    assert.equal(ch.white.elo, 110); assert.equal(ch.black.elo, 90);
    assert.equal(ch.white.wins, 1); assert.equal(ch.black.losses, 1);
    assert.equal(L.ratingChanges('*', {}, {}), null);
});

test('Spielernamen werden geprüft', async () => {
    const L = await load();
    assert.ok(L.validUsername('Joker_42'));
    // Namen können nicht kopiert werden: gleiche Schlüssel für Varianten
    const k = L.usernameKey('joker_checkmate');
    for (const v of ['Joker_Checkmate', 'jokercheckmate', 'J0KER_CHECKMATE', 'joker__check_mate', 'j0k3r_ch3ckmat3']) {
        assert.equal(L.usernameKey(v), k, v);
    }
    assert.notEqual(L.usernameKey('joker_checkmate2'), k);
    assert.ok(!L.validUsername('chess_joker'));
    assert.ok(!L.validUsername('Chess_J0ker'));
    assert.ok(!L.validUsername('Admin'));
    assert.ok(!L.validUsername('ab'));
    assert.ok(!L.validUsername('Max Muster'));
    assert.ok(!L.validUsername('admin123'));
});

test('Datenbank: Gegnersuche, Einladung, Zugriffsregeln (PGlite)', async () => {
    const { PGlite } = await import('@electric-sql/pglite');
    const db = new PGlite();
    // Minimaler Ersatz für die Supabase-Umgebung
    await db.exec(`
        create role anon; create role authenticated; create role service_role;
        create schema auth;
        create table auth.users (id uuid primary key default gen_random_uuid());
        create function auth.uid() returns uuid language sql stable as $$ select nullif(current_setting('request.jwt.claim.sub', true), '')::uuid $$;
        create publication supabase_realtime;
        grant usage on schema public to anon, authenticated;
    `);
    await db.exec(fs.readFileSync(path.join(__dirname, '../supabase/schema.sql'), 'utf8'));
    await db.exec('grant select on all tables in schema public to anon, authenticated; grant insert on public.game_chat, public.progress to authenticated; grant update on public.progress to authenticated;');

    const u1 = (await db.query('insert into auth.users default values returning id')).rows[0].id;
    const u2 = (await db.query('insert into auth.users default values returning id')).rows[0].id;
    const profiles = (await db.query('select username from public.profiles')).rows;
    assert.equal(profiles.length, 2);
    assert.match(profiles[0].username, /^Spieler\d{6}$/);

    // Spielernamen sind kopiergeschützt: Varianten desselben Namens werden von der Datenbank abgelehnt
    await db.query(`update public.profiles set username = 'Joker_Checkmate', username_set = true where id = $1`, [u1]);
    for (const copy of ['joker_checkmate', 'JokerCheckmate', 'J0ker_Checkmate', 'j0k3r_ch3ckmat3']) {
        await assert.rejects(db.query(`update public.profiles set username = $1 where id = $2`, [copy, u2]), copy);
    }
    await db.query(`update public.profiles set username = 'Joker_Checkmate_2' where id = $1`, [u2]);
    const keys = (await db.query('select username_key from public.profiles order by username')).rows.map(r => r.username_key);
    assert.deepEqual(keys, ['jokercheckmate', 'jokercheckmate2']);

    // Erste Suche legt wartende Partie an, zweite Suche tritt bei
    const g1 = (await db.query(`select public.match_seek($1, 'blitz', 180000) as id`, [u1])).rows[0].id;
    let g = (await db.query('select * from public.games where id = $1', [g1])).rows[0];
    assert.equal(g.status, 'waiting');
    const g2 = (await db.query(`select public.match_seek($1, 'blitz', 180000) as id`, [u2])).rows[0].id;
    assert.equal(g2, g1);
    g = (await db.query('select * from public.games where id = $1', [g1])).rows[0];
    assert.equal(g.status, 'active');
    assert.deepEqual([g.white, g.black].sort(), [u1, u2].sort());

    // Andere Bedenkzeit findet keinen Gegner
    const g3 = (await db.query(`select public.match_seek($1, 'bullet', 60000) as id`, [u1])).rows[0].id;
    assert.notEqual(g3, g1);

    // Einladung per Link
    const ch = (await db.query(`insert into public.games (tc, private, created_by, white_ms, black_ms) values ('rapid', true, $1, 600000, 600000) returning id`, [u1])).rows[0].id;
    assert.equal((await db.query('select public.join_challenge($1, $2) as r', [u1, ch])).rows[0].r, 'own_game');
    assert.equal((await db.query('select public.join_challenge($1, $2) as r', [u2, ch])).rows[0].r, 'ok');
    assert.equal((await db.query('select public.join_challenge($1, $2) as r', [u2, ch])).rows[0].r, 'not_waiting');

    // Zugriffsregeln als angemeldeter Benutzer u1
    const asUser = async (uid, sql, params) => {
        await db.exec(`set role authenticated; select set_config('request.jwt.claim.sub', '${uid}', false);`);
        try { return await db.query(sql, params); } finally { await db.exec('reset role;'); }
    };
    await assert.rejects(asUser(u1, `update public.profiles set elo = 3000 where id = $1`, [u1]));
    await assert.rejects(asUser(u1, `update public.games set result = '1-0' where id = $1`, [g1]));
    await asUser(u1, 'insert into public.game_chat (game_id, user_id, code) values ($1, $2, 3)', [g1, u1]);
    await assert.rejects(asUser(u1, 'insert into public.game_chat (game_id, user_id, code) values ($1, $2, 11)', [g1, u1]));
    await assert.rejects(asUser(u1, 'insert into public.game_chat (game_id, user_id, code) values ($1, $2, 1)', [g1, u2]));
    await asUser(u1, `insert into public.progress (user_id, data) values ($1, '{"x":1}')`, [u1]);
    const foreign = await asUser(u2, 'select * from public.progress');
    assert.equal(foreign.rows.length, 0);
    const third = (await db.query('insert into auth.users default values returning id')).rows[0].id;
    const visible = await asUser(third, 'select * from public.games where id = $1', [g1]);
    assert.equal(visible.rows.length, 0);
    const chatVisible = await asUser(third, 'select * from public.game_chat');
    assert.equal(chatVisible.rows.length, 0);

    // Beendete Partien sind öffentlich (Profil-Spielverlauf), Chat und Berichte nicht
    await db.query(`update public.games set status = 'finished', result = '1-0', reason = 'mate' where id = $1`, [g1]);
    assert.equal((await asUser(third, 'select id from public.games where id = $1', [g1])).rows.length, 1);
    await db.exec('set role anon;');
    assert.equal((await db.query('select id from public.games where id = $1', [g1])).rows.length, 1);
    await db.exec('reset role;');
    assert.equal((await asUser(third, 'select * from public.cheat_reports')).rows.length, 0);

    // Rangliste ohne gesperrte Konten
    await db.query('update public.profiles set games = 3, elo = 500 where id = $1', [u1]);
    await db.query(`update public.profiles set games = 3, elo = 900, banned_until = now() + interval '7 days' where id = $1`, [u2]);
    const board = (await db.query('select id from public.leaderboard')).rows.map(r => r.id);
    assert.deepEqual(board, [u1]);
    await db.close();
});

test('Zugzeiten werden für die Anti-Cheat-Prüfung mitgeschrieben; Sperrstatus', async () => {
    const L = await load();
    const r = L.applyMove(game({ move_times: '0 0' }), W, 'g1f3', 1000000 + 4200, Chess);
    assert.equal(r.update.move_times, '0 0 4200');
    assert.equal(L.banStatus({ ban_permanent: true }, 0).permanent, true);
    assert.ok(L.banStatus({ banned_until: new Date(5000).toISOString() }, 1000).until);
    assert.equal(L.banStatus({ banned_until: new Date(5000).toISOString() }, 9000), null);
});
