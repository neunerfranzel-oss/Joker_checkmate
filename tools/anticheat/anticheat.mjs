#!/usr/bin/env node
/**
 * Joker_checkmate.com – Anti-Cheat-KI.
 *
 * Läuft alle 15 Minuten als GitHub Action (.github/workflows/anticheat.yml):
 *   1. holt beendete, noch nicht geprüfte Online-Partien aus Supabase,
 *   2. analysiert jeden Zug mit Stockfish (Engine-Bestzug und Verlust),
 *   3. sperrt Konten mit Engine-Spiel: 1. Mal 7 Tage, 2. Mal dauerhaft,
 *   4. gibt den Gegnern verlorene Elo-Punkte zurück und speichert einen Bericht.
 *
 * Umgebung: SUPABASE_URL, SUPABASE_SERVICE_ROLE_KEY (GitHub-Secrets), STOCKFISH (Pfad, Standard „stockfish“).
 * Test ohne Datenbank: node tools/anticheat/anticheat.mjs --selftest
 */
import { spawn } from 'node:child_process';
import { createRequire } from 'node:module';
import * as R from './rules.mjs';

const require = createRequire(import.meta.url);
const { Chess } = require('../../vendor/chess.js');

const DEPTH = parseInt(process.env.ANTICHEAT_DEPTH || '14', 10);
const BATCH = parseInt(process.env.ANTICHEAT_BATCH || '15', 10);

/* ------------------------------------------------------------------ Stockfish (UCI) */
class Engine {
    constructor(path) {
        this.proc = spawn(path, [], { stdio: ['pipe', 'pipe', 'inherit'] });
        this.buf = '';
        this.waiters = [];
        this.proc.stdout.on('data', d => {
            this.buf += d.toString();
            let i;
            while ((i = this.buf.indexOf('\n')) >= 0) {
                const line = this.buf.slice(0, i).trim();
                this.buf = this.buf.slice(i + 1);
                this.waiters.forEach(w => w(line));
            }
        });
    }
    send(cmd) { this.proc.stdin.write(cmd + '\n'); }
    waitFor(pred, onLine) {
        return new Promise(resolve => {
            const w = line => {
                if (onLine) onLine(line);
                if (pred(line)) { this.waiters = this.waiters.filter(x => x !== w); resolve(line); }
            };
            this.waiters.push(w);
        });
    }
    async init() {
        this.send('uci');
        await this.waitFor(l => l === 'uciok');
        this.send('setoption name Threads value 2');
        this.send('setoption name Hash value 64');
        this.send('isready');
        await this.waitFor(l => l === 'readyok');
    }
    /** Bewertung aus Sicht der Seite am Zug (Hundertstel-Bauern) und bester Zug. */
    async evaluate(fen) {
        let score = 0;
        this.send(`position fen ${fen}`);
        this.send(`go depth ${DEPTH}`);
        const last = await this.waitFor(l => l.startsWith('bestmove'), line => {
            const cp = line.match(/ score cp (-?\d+)/);
            const mate = line.match(/ score mate (-?\d+)/);
            if (cp) score = parseInt(cp[1], 10);
            if (mate) score = parseInt(mate[1], 10) > 0 ? 10000 : -10000;
        });
        const best = last.split(' ')[1];
        return { score, best: best === '(none)' ? null : best };
    }
    quit() { this.send('quit'); }
}

/** Analysiert eine Partie; gibt Kennzahlen für Weiss und Schwarz zurück. */
export async function analyseGame(engine, movesUci) {
    const c = new Chess();
    const per = { w: [], b: [] };
    const list = movesUci ? movesUci.split(' ') : [];
    for (let i = 0; i < list.length; i++) {
        const u = list[i];
        const mover = c.turn();
        const legalCount = c.moves().length;
        if (i >= R.RULES.skipPlies) {
            const before = await engine.evaluate(c.fen());
            const played = c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
            if (!played) break;
            let playedScore = before.score;
            if (u !== before.best) {
                if (c.in_checkmate()) playedScore = 10000;
                else if (c.game_over()) playedScore = 0;
                else playedScore = -(await engine.evaluate(c.fen())).score;
            }
            per[mover].push(R.moveVerdict(before.score, playedScore, before.best, u, legalCount));
        } else if (!c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] })) {
            break;
        }
    }
    return { w: R.metrics(per.w), b: R.metrics(per.b) };
}

/* ------------------------------------------------------------------ Supabase (REST mit Service-Rolle) */
function db() {
    const url = process.env.SUPABASE_URL;
    const key = process.env.SUPABASE_SERVICE_ROLE_KEY;
    if (!url || !key) return null;
    const headers = { apikey: key, Authorization: `Bearer ${key}`, 'Content-Type': 'application/json', Prefer: 'return=representation' };
    const call = async (method, path, body) => {
        const res = await fetch(`${url}/rest/v1/${path}`, { method, headers, body: body ? JSON.stringify(body) : undefined });
        if (!res.ok) throw new Error(`${method} ${path}: ${res.status} ${await res.text()}`);
        const text = await res.text();
        return text ? JSON.parse(text) : null;
    };
    return {
        get: p => call('GET', p),
        patch: (p, b) => call('PATCH', p, b),
        post: (p, b) => call('POST', p, b)
    };
}

async function run() {
    const api = db();
    if (!api) {
        console.log('SUPABASE_URL / SUPABASE_SERVICE_ROLE_KEY fehlen – nichts zu tun.');
        return;
    }
    // Abgebrochene Partien brauchen keine Prüfung
    await api.patch('games?status=eq.finished&analyzed=eq.false&result=eq.*', { analyzed: true });
    const games = await api.get(`games?status=eq.finished&analyzed=eq.false&order=created_at.asc&limit=${BATCH}` +
        '&select=id,white,black,moves,ply,white_diff,black_diff');
    if (!games.length) { console.log('Keine neuen Partien.'); return; }

    const engine = new Engine(process.env.STOCKFISH || 'stockfish');
    await engine.init();
    for (const g of games) {
        try {
            if (g.ply >= R.RULES.skipPlies + 2 * R.RULES.minMoves) {
                const m = await analyseGame(engine, g.moves);
                for (const [color, userId] of [['w', g.white], ['b', g.black]]) {
                    if (!userId || !R.suspicious(m[color])) continue;
                    const [profile] = await api.get(`profiles?id=eq.${userId}&select=id,username,elo,ban_count,ban_permanent,banned_until`);
                    const ban = R.decideBan(profile, Date.now());
                    if (!ban) continue;
                    await api.patch(`profiles?id=eq.${userId}`, ban.update);
                    await api.post('cheat_reports', { user_id: userId, game_id: g.id, moves: m[color].n, acpl: m[color].acpl, match_rate: m[color].match, action: ban.action });
                    for (const r of R.refunds(g, userId)) {
                        const [p] = await api.get(`profiles?id=eq.${r.id}&select=elo`);
                        if (p) await api.patch(`profiles?id=eq.${r.id}`, { elo: Math.max(0, p.elo + r.delta) });
                    }
                    console.log(`Gesperrt (${ban.action}): ${profile.username} – Partie ${g.id}, ${m[color].n} Züge, ACPL ${m[color].acpl}, Treffer ${Math.round(m[color].match * 100)} %`);
                }
            }
            await api.patch(`games?id=eq.${g.id}`, { analyzed: true });
        } catch (e) {
            console.error(`Partie ${g.id}:`, e.message);
        }
    }
    engine.quit();
    console.log(`${games.length} Partien geprüft.`);
}

/** Selbsttest ohne Datenbank: Engine erreichbar, Matt in 1 erkannt, Analyse läuft durch. */
async function selftest() {
    const engine = new Engine(process.env.STOCKFISH || 'stockfish');
    await engine.init();
    const mate = await engine.evaluate('6k1/5ppp/8/8/8/8/8/R5K1 w - - 0 1');
    if (mate.best !== 'a1a8') throw new Error(`Matt in 1 nicht gefunden: ${mate.best}`);
    // Kurze Partie mit absichtlich schwachen Zügen: darf NICHT als verdächtig gelten.
    const weak = 'e2e4 e7e5 g1f3 b8c6 f1c4 g8f6 d2d3 f8c5 c2c3 d7d6 b1d2 a7a6 h2h3 h7h6 a2a4 a6a5 ' +
        'e1g1 e8g8 f1e1 c8e6 c4e6 f7e6 d2f1 d8e8 f1g3 e8g6 d1e2 c5b6 c1e3 b6e3 e2e3 g8h7 a1d1 a8d8 ' +
        'd3d4 e5d4 c3d4 d6d5 e4e5 f6e4 g3e4 d5e4 f3d2 c6b4 d2e4 b4c2 e3c3 c2e1 d1e1 f8f4';
    const m = await analyseGame(engine, weak);
    console.log('Selbsttest Kennzahlen:', JSON.stringify(m));
    if (R.suspicious(m.w) || R.suspicious(m.b)) throw new Error('Normale Partie fälschlich als verdächtig erkannt');
    engine.quit();
    console.log('Selbsttest OK');
}

const main = process.argv.includes('--selftest') ? selftest : run;
main().then(() => process.exit(0)).catch(e => { console.error(e); process.exit(1); });
