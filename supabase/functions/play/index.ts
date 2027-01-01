// Joker_checkmate.com – Edge Function "play": alle schreibenden Aktionen für Online-Partien.
// Der Client schickt { action, ... } mit seinem Login-Token; die Funktion prüft alles
// (Spieler, Zug, Uhr) und schreibt mit der Service-Rolle in die Datenbank.
// Bereitstellen: siehe docs/ONLINE-SETUP.md

import { createClient } from 'npm:@supabase/supabase-js@2';
import { Chess } from 'npm:chess.js@0.10.3';
import * as L from './logic.mjs';

const ALLOWED_ORIGINS = (Deno.env.get('ALLOWED_ORIGINS') ||
    'https://neunerfranzel-oss.github.io,https://joker-checkmate.com,https://www.joker-checkmate.com,http://localhost:8080').split(',');

function cors(req: Request) {
    const origin = req.headers.get('Origin') || '';
    return {
        'Access-Control-Allow-Origin': ALLOWED_ORIGINS.includes(origin) ? origin : ALLOWED_ORIGINS[0],
        'Access-Control-Allow-Headers': 'authorization, x-client-info, apikey, content-type',
        'Access-Control-Allow-Methods': 'POST, OPTIONS',
        'Vary': 'Origin'
    };
}

const admin = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false }
});

type Game = Record<string, any>;

async function loadGame(id: string): Promise<Game | null> {
    const { data } = await admin.from('games').select('*').eq('id', id).maybeSingle();
    return data;
}

/** Schreibt eine Änderung nur, wenn die Partie seit dem Lesen unverändert ist (ply + status). */
async function saveGame(game: Game, update: Game) {
    const { data, error } = await admin.from('games')
        .update({ ...update, updated_at: new Date().toISOString() })
        .eq('id', game.id).eq('ply', game.ply).eq('status', game.status)
        .select('*').maybeSingle();
    if (error) throw error;
    if (!data) return { error: 'conflict' };
    if (data.status === 'finished' && game.status === 'active') await rate(data);
    return { game: data };
}

/** Elo nach Partieende für beide Spieler setzen (abgebrochene Partien zählen nicht). */
async function rate(game: Game) {
    if (!game.white || !game.black) return;
    const { data: players } = await admin.from('profiles').select('*').in('id', [game.white, game.black]);
    const white = players?.find(p => p.id === game.white);
    const black = players?.find(p => p.id === game.black);
    if (!white || !black) return;
    const ch = L.ratingChanges(game.result, white, black);
    if (!ch) return;
    await admin.from('profiles').update(ch.white).eq('id', white.id);
    await admin.from('profiles').update(ch.black).eq('id', black.id);
    await admin.from('games').update({
        white_elo: white.elo, black_elo: black.elo, white_diff: ch.diff.white, black_diff: ch.diff.black
    }).eq('id', game.id);
}

Deno.serve(async (req) => {
    const headers = { ...cors(req), 'Content-Type': 'application/json' };
    if (req.method === 'OPTIONS') return new Response('ok', { headers });
    const reply = (body: unknown, status = 200) => new Response(JSON.stringify({ ...(body as object), now: Date.now() }), { status, headers });

    try {
        const jwt = (req.headers.get('Authorization') || '').replace(/^Bearer /, '');
        const { data: { user } } = await admin.auth.getUser(jwt);
        if (!user) return reply({ error: 'unauthorized' }, 401);
        const body = await req.json().catch(() => ({}));
        const now = Date.now();

        // Gesperrte Konten (Fair Play) dürfen keine neuen Partien beginnen.
        if (['seek', 'challenge', 'join'].includes(body.action)) {
            const { data: me } = await admin.from('profiles').select('ban_permanent, banned_until').eq('id', user.id).maybeSingle();
            const ban = L.banStatus(me, now);
            if (ban) return reply({ error: 'banned', ban }, 403);
        }

        switch (body.action) {
            case 'seek': {
                const ms = L.TIME_CONTROLS[body.tc as keyof typeof L.TIME_CONTROLS];
                if (!ms) return reply({ error: 'bad_tc' }, 400);
                const { data, error } = await admin.rpc('match_seek', { p_user: user.id, p_tc: body.tc, p_ms: ms });
                if (error) throw error;
                return reply({ game: await loadGame(data) });
            }
            case 'ping_seek': {
                await admin.from('games').update({ seek_ping: new Date().toISOString() })
                    .eq('id', body.game).eq('created_by', user.id).eq('status', 'waiting');
                return reply({ ok: true });
            }
            case 'challenge': {
                const ms = L.TIME_CONTROLS[body.tc as keyof typeof L.TIME_CONTROLS];
                if (!ms) return reply({ error: 'bad_tc' }, 400);
                const { data, error } = await admin.from('games')
                    .insert({ tc: body.tc, private: true, created_by: user.id, white_ms: ms, black_ms: ms })
                    .select('*').single();
                if (error) throw error;
                return reply({ game: data });
            }
            case 'join': {
                const { data, error } = await admin.rpc('join_challenge', { p_user: user.id, p_game: body.game });
                if (error) throw error;
                if (data !== 'ok') return reply({ error: data }, 400);
                return reply({ game: await loadGame(body.game) });
            }
            case 'move': case 'resign': case 'timeout': case 'abort':
            case 'offer_draw': case 'accept_draw': case 'decline_draw': {
                const game = await loadGame(body.game);
                if (!game) return reply({ error: 'not_found' }, 404);
                const res =
                    body.action === 'move' ? L.applyMove(game, user.id, body.uci, now, Chess) :
                    body.action === 'resign' ? L.resign(game, user.id, now) :
                    body.action === 'timeout' ? L.claimTimeout(game, user.id, now) :
                    body.action === 'abort' ? L.abort(game, user.id) :
                    body.action === 'offer_draw' ? L.offerDraw(game, user.id) :
                    body.action === 'accept_draw' ? L.acceptDraw(game, user.id) :
                    L.declineDraw(game, user.id);
                if ('error' in res && res.error) return reply({ error: res.error, game }, 400);
                const saved = await saveGame(game, (res as { update: Game }).update);
                if ('error' in saved) return reply({ error: saved.error, game: await loadGame(game.id) }, 409);
                return reply({ game: saved.game });
            }
            case 'set_username': {
                if (!L.validUsername(body.username)) return reply({ error: 'bad_username' }, 400);
                const { error } = await admin.from('profiles')
                    .update({ username: body.username, username_set: true }).eq('id', user.id);
                if (error) return reply({ error: error.code === '23505' ? 'taken' : 'failed' }, 400);
                return reply({ ok: true });
            }
            case 'delete_account': {
                // Laufende Partien aufgeben, dann Konto löschen (Profil, Chat und Fortschritt werden mitgelöscht).
                const { data: running } = await admin.from('games').select('*').eq('status', 'active')
                    .or(`white.eq.${user.id},black.eq.${user.id}`);
                for (const g of running || []) {
                    const r = L.resign(g, user.id, now);
                    if ('update' in r && r.update) await saveGame(g, r.update);
                }
                const { error } = await admin.auth.admin.deleteUser(user.id);
                if (error) throw error;
                return reply({ ok: true });
            }
            default:
                return reply({ error: 'unknown_action' }, 400);
        }
    } catch (e) {
        console.error(e);
        return reply({ error: 'server_error' }, 500);
    }
});
