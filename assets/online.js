/**
 * Joker_checkmate.com – Online-Modus: Google-Login, Spielername, Gegnersuche (Bullet/Blitz/Rapid),
 * Einladung per Link, Online-Partien mit Schachuhr, Chat-Sätze, Rangliste, Partiearchiv,
 * Fortschritt auf allen Geräten.
 *
 * Server: Supabase (siehe supabase/ und docs/ONLINE-SETUP.md). Alle Züge werden auf dem Server
 * geprüft (Edge Function "play"); der Browser zeigt nur an und sendet Aktionen.
 * Aktiv, sobald SITE_CONFIG.supabaseUrl und SITE_CONFIG.supabaseAnonKey gesetzt sind.
 */
(function () {
    'use strict';

    const $ = id => document.getElementById(id);
    const t = (k, v) => window.JC.t(k, v);
    const CHAT_CODES = 10;
    const TCS = ['bullet', 'blitz', 'rapid'];
    const cfg = typeof SITE_CONFIG !== 'undefined' ? SITE_CONFIG : {};
    const configured = !!(cfg.supabaseUrl && cfg.supabaseAnonKey && window.supabase);

    let sb = null;
    let session = null;
    let profile = null;
    let pendingInvite = null;       // Partie-ID aus Einladungslink
    let started = false;
    let screen = 'login';           // notconfigured | login | name | lobby | searching | invite | game
    let game = null;                // aktuelle Partie (Zeile aus games)
    let names = {};                 // Benutzer-ID → Profil (Name, Elo)
    let channel = null;
    let pingTimer = null;
    let clockTimer = null;
    let timeoutSent = false;
    let serverOffset = 0;           // Serverzeit − lokale Zeit
    let chat = [];
    let selected = null;
    let promo = null;               // { from, to } wartet auf Figurenwahl
    let lobbyTab = 'ranking';
    let progressTimer = null;
    let busy = false;

    /* ------------------------------------------------------------------ Hilfen */
    function setStatus(key, vars, tone) {
        const el = $('on-status');
        if (!el) return;
        el.textContent = key ? t(key, vars) : '';
        el.className = 'text-sm rounded-md px-3 py-2 border ' + (!key ? 'hidden' :
            tone === 'bad' ? 'bg-rose-500/10 border-rose-500/50 text-rose-200' :
            tone === 'good' ? 'bg-emerald-500/10 border-emerald-500/50 text-emerald-200' :
            'bg-ui-800 border-zinc-700/60 text-zinc-200');
    }

    async function api(action, payload = {}) {
        const { data, error } = await sb.functions.invoke('play', { body: { action, ...payload } });
        let body = data;
        if (error) {
            try { body = await error.context.json(); } catch (e) { body = { error: 'network' }; }
        }
        if (body && body.now) serverOffset = body.now - Date.now();
        return body || { error: 'network' };
    }

    const me = () => (session ? session.user.id : null);
    const myColor = () => (game ? (game.white === me() ? 'w' : game.black === me() ? 'b' : null) : null);
    const nameOf = id => (names[id] ? names[id].username : '…');

    async function loadNames(ids) {
        const missing = [...new Set(ids.filter(id => id && !names[id]))];
        if (!missing.length) return;
        const { data } = await sb.from('profiles').select('id, username, elo, games').in('id', missing);
        (data || []).forEach(p => { names[p.id] = p; });
    }

    async function loadProfile() {
        if (!me()) { profile = null; return; }
        const { data } = await sb.from('profiles').select('*').eq('id', me()).maybeSingle();
        profile = data;
        if (profile) names[profile.id] = profile;
    }

    function show(next) {
        screen = next;
        ['notconfigured', 'login', 'name', 'lobby', 'game'].forEach(s => {
            const el = $('on-' + s);
            if (el) el.classList.toggle('hidden', !(s === next || (s === 'lobby' && (next === 'searching' || next === 'invite'))));
        });
        $('on-searching').classList.toggle('hidden', next !== 'searching');
        $('on-invite').classList.toggle('hidden', next !== 'invite');
        $('on-seek-buttons').classList.toggle('hidden', next === 'searching' || next === 'invite');
        render();
    }

    /* ------------------------------------------------------------------ Start */
    async function init() {
        if (started) return;
        started = true;
        if (!configured) { show('notconfigured'); return; }
        sb = window.supabase.createClient(cfg.supabaseUrl, cfg.supabaseAnonKey, {
            auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: 'pkce' }
        });
        try { pendingInvite = pendingInvite || sessionStorage.getItem('jc_invite'); } catch (e) { /* ignorieren */ }
        const { data } = await sb.auth.getSession();
        session = data.session;
        sb.auth.onAuthStateChange((_ev, s) => {
            const changed = (s && s.user.id) !== (session && session.user.id);
            session = s;
            if (changed) afterLogin();
        });
        await afterLogin();
    }

    async function afterLogin() {
        if (!session) { profile = null; show('login'); loadRanking(); return; }
        await loadProfile();
        if (!profile) { setStatus('on.errProfile', null, 'bad'); show('login'); return; }
        syncProgress();
        if (!profile.username_set) { show('name'); return; }
        if (pendingInvite) {
            const id = pendingInvite;
            pendingInvite = null;
            try { sessionStorage.removeItem('jc_invite'); } catch (e) { /* ignorieren */ }
            await joinInvite(id);
            return;
        }
        await resumeRunning();
    }

    async function resumeRunning() {
        const { data } = await sb.from('games').select('*').eq('status', 'active')
            .or(`white.eq.${me()},black.eq.${me()}`).order('created_at', { ascending: false }).limit(1);
        if (data && data.length) { await enterGame(data[0]); return; }
        show('lobby');
        loadLobbyLists();
    }

    /* ------------------------------------------------------------------ Login & Konto */
    async function login() {
        if (!sb) return;
        try { if (pendingInvite) sessionStorage.setItem('jc_invite', pendingInvite); } catch (e) { /* ignorieren */ }
        const redirectTo = location.origin + location.pathname + '#online';
        const { error } = await sb.auth.signInWithOAuth({ provider: 'google', options: { redirectTo } });
        if (error) setStatus('on.errLogin', null, 'bad');
    }

    async function logout() {
        await leaveChannel();
        await sb.auth.signOut();
        session = null;
        profile = null;
        show('login');
    }

    async function saveName(e) {
        if (e) e.preventDefault();
        const name = $('on-name-input').value.trim();
        const res = await api('set_username', { username: name });
        if (res.error) {
            setStatus(res.error === 'taken' ? 'on.nameTaken' : 'on.nameBad', null, 'bad');
            return;
        }
        setStatus('');
        await loadProfile();
        await afterLogin();
    }

    async function deleteAccount() {
        if (!window.confirm(t('on.deleteConfirm'))) return;
        const res = await api('delete_account');
        if (res.error) { setStatus('on.errGeneric', null, 'bad'); return; }
        await sb.auth.signOut();
        session = null;
        profile = null;
        setStatus('on.deleted', null, 'good');
        show('login');
    }

    /* ------------------------------------------------------------------ Fortschritt-Sync */
    async function syncProgress() {
        if (!me()) return;
        const { data } = await sb.from('progress').select('data').eq('user_id', me()).maybeSingle();
        if (data && data.data) window.JC.mergeProgress(data.data);
        await pushProgress();
    }

    async function pushProgress() {
        if (!me()) return;
        await sb.from('progress').upsert({ user_id: me(), data: window.JC.getProgress(), updated_at: new Date().toISOString() });
    }

    function progressChanged() {
        if (!sb || !me()) return;
        clearTimeout(progressTimer);
        progressTimer = setTimeout(pushProgress, 1500);
    }

    /* ------------------------------------------------------------------ Gegnersuche & Einladung */
    async function seek(tc) {
        if (busy) return;
        busy = true;
        const res = await api('seek', { tc });
        busy = false;
        if (res.error || !res.game) { setStatus('on.errGeneric', null, 'bad'); return; }
        setStatus('');
        if (res.game.status === 'active') { await enterGame(res.game); return; }
        game = res.game;
        show('searching');
        $('on-searching-tc').textContent = t('tc.' + tc);
        await watchGame(game.id);
        clearInterval(pingTimer);
        pingTimer = setInterval(() => api('ping_seek', { game: game.id }), 15000);
    }

    async function cancelWait() {
        clearInterval(pingTimer);
        if (game && game.status === 'waiting') await api('abort', { game: game.id });
        await leaveChannel();
        game = null;
        show('lobby');
    }

    async function invite(tc) {
        const res = await api('challenge', { tc });
        if (res.error || !res.game) { setStatus('on.errGeneric', null, 'bad'); return; }
        game = res.game;
        const link = location.origin + location.pathname + '#online/' + game.id;
        $('on-invite-link').value = link;
        $('on-invite-tc').textContent = t('tc.' + tc);
        show('invite');
        await watchGame(game.id);
    }

    async function copyInvite() {
        const input = $('on-invite-link');
        try { await navigator.clipboard.writeText(input.value); setStatus('on.copied', null, 'good'); }
        catch (e) { input.select(); }
    }

    async function joinInvite(id) {
        if (!/^[0-9a-f-]{36}$/i.test(id)) { show('lobby'); return; }
        const res = await api('join', { game: id });
        if (res.error) {
            const key = res.error === 'own_game' ? 'on.inviteOwn' : res.error === 'not_waiting' ? 'on.inviteGone' : 'on.inviteGone';
            if (res.error === 'own_game') {
                const { data } = await sb.from('games').select('*').eq('id', id).maybeSingle();
                if (data && data.status === 'waiting') {
                    game = data;
                    $('on-invite-link').value = location.origin + location.pathname + '#online/' + id;
                    $('on-invite-tc').textContent = t('tc.' + data.tc);
                    show('invite');
                    await watchGame(id);
                    return;
                }
            }
            setStatus(key, null, 'bad');
            await resumeRunning();
            return;
        }
        await enterGame(res.game);
    }

    /* ------------------------------------------------------------------ Partie */
    async function watchGame(id) {
        await leaveChannel();
        chat = [];
        channel = sb.channel('game-' + id)
            .on('postgres_changes', { event: 'UPDATE', schema: 'public', table: 'games', filter: `id=eq.${id}` }, p => onGameUpdate(p.new))
            .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'game_chat', filter: `game_id=eq.${id}` }, p => onChat(p.new))
            .subscribe();
    }

    async function leaveChannel() {
        if (channel) { await sb.removeChannel(channel); channel = null; }
        clearInterval(pingTimer);
        clearInterval(clockTimer);
    }

    async function onGameUpdate(row) {
        if (!row || (game && row.id !== game.id)) return;
        const wasWaiting = game && game.status === 'waiting';
        const prevPly = game ? game.ply : 0;
        const wasActive = game && game.status === 'active';
        game = row;
        if (wasWaiting && row.status === 'active') { await enterGame(row); return; }
        if (screen !== 'game') return;
        if (row.ply !== prevPly) window.JC.playTone('move');
        if (wasActive && row.status === 'finished') { window.JC.playTone('done'); await loadNames([row.white, row.black]); }
        timeoutSent = false;
        renderGame();
    }

    function onChat(msg) {
        if (!msg || !game || msg.game_id !== game.id) return;
        if (chat.some(c => c.id === msg.id)) return;
        chat.push(msg);
        renderChat();
    }

    async function enterGame(row) {
        game = row;
        selected = null;
        promo = null;
        timeoutSent = false;
        history.replaceState(null, '', '#online');
        await loadNames([row.white, row.black]);
        await watchGame(row.id);
        const { data } = await sb.from('game_chat').select('*').eq('game_id', row.id).order('created_at');
        chat = data || [];
        show('game');
        window.JC.playTone('done');
        clearInterval(clockTimer);
        clockTimer = setInterval(tickClocks, 100);
        renderGame();
    }

    function localChess() {
        const c = new Chess();
        for (const u of game.moves ? game.moves.split(' ') : []) {
            c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
        }
        return c;
    }

    async function sendMove(from, to, promotion) {
        const c = localChess();
        const m = c.move({ from, to, promotion: promotion || 'q' });
        selected = null;
        if (!m) { renderBoard(); return; }
        // Sofort anzeigen; der Server bestätigt (oder korrigiert) über Realtime bzw. Antwort.
        const optimistic = { ...game, fen: c.fen(), moves: (game.moves ? game.moves + ' ' : '') + m.from + m.to + (m.promotion || ''), ply: game.ply + 1 };
        const before = game;
        game = optimistic;
        window.JC.playTone(m.captured ? 'capture' : 'move');
        renderGame();
        const res = await api('move', { game: before.id, uci: m.from + m.to + (m.promotion || '') });
        if (res.game && (!game || res.game.ply >= game.ply)) game = res.game;
        if (res.error) {
            if (res.game) game = res.game; else game = before;
            setStatus(res.error === 'not_your_turn' ? 'on.notYourTurn' : 'on.errMove', null, 'bad');
        }
        renderGame();
    }

    async function gameAction(action) {
        if (!game) return;
        if (action === 'resign' && !window.confirm(t('on.resignConfirm'))) return;
        const res = await api(action, { game: game.id });
        if (res.game) game = res.game;
        if (res.error && res.error !== 'conflict') setStatus('on.errGeneric', null, 'bad');
        renderGame();
    }

    async function sendChat(code) {
        if (!game || !me()) return;
        const { data, error } = await sb.from('game_chat').insert({ game_id: game.id, user_id: me(), code }).select('*').single();
        if (error) { setStatus('on.chatLimit', null, 'bad'); return; }
        onChat(data);
    }

    async function backToLobby() {
        await leaveChannel();
        game = null;
        setStatus('');
        await loadProfile();
        show('lobby');
        loadLobbyLists();
    }

    /* ------------------------------------------------------------------ Uhr */
    function clocksNow() {
        if (!game) return { w: 0, b: 0 };
        let w = game.white_ms;
        let b = game.black_ms;
        if (game.status === 'active' && game.turn_started_at && game.ply >= 2) {   // Uhr läuft ab dem 2. Halbzug
            const elapsed = Math.max(0, Date.now() + serverOffset - Date.parse(game.turn_started_at));
            if (game.fen.split(' ')[1] === 'w') w -= elapsed; else b -= elapsed;
        }
        return { w: Math.max(0, w), b: Math.max(0, b) };
    }

    function fmt(ms) {
        const m = Math.floor(ms / 60000);
        const s = Math.floor((ms % 60000) / 1000);
        if (ms < 10000) return `${s}.${Math.floor((ms % 1000) / 100)}`;
        return `${m}:${String(s).padStart(2, '0')}`;
    }

    function tickClocks() {
        if (!game || screen !== 'game') return;
        const c = clocksNow();
        const mine = myColor() || 'w';
        const opp = mine === 'w' ? 'b' : 'w';
        const turn = game.fen.split(' ')[1];
        [['on-clock-bottom', mine], ['on-clock-top', opp]].forEach(([id, col]) => {
            const el = $(id);
            if (!el) return;
            el.textContent = fmt(c[col]);
            const active = game.status === 'active' && turn === col;
            el.className = 'font-mono font-bold text-base px-2.5 py-1 rounded border ' + (active
                ? (c[col] < 20000 ? 'bg-rose-500/20 text-rose-200 border-rose-500/60' : 'bg-accent text-ui-900 border-accent')
                : 'bg-ui-800 text-zinc-300 border-zinc-700/60');
        });
        if (game.status === 'active' && c[turn] <= 0 && !timeoutSent) {
            timeoutSent = true;
            gameAction('timeout');
        }
    }

    /* ------------------------------------------------------------------ Darstellung */
    function render() {
        if (!$('view-online')) return;
        if (profile) {
            $('on-me-name').textContent = profile.username;
            $('on-me-elo').textContent = t('on.elo', { elo: profile.elo });
            $('on-me-stats').textContent = t('on.stats', { w: profile.wins, d: profile.draws, l: profile.losses });
        }
        if (screen === 'game') renderGame();
        if (screen === 'lobby' || screen === 'searching' || screen === 'invite') renderLobbyTabs();
    }

    function renderGame() {
        if (!game || screen !== 'game') return;
        const mine = myColor() || 'w';
        const oppId = mine === 'w' ? game.black : game.white;
        const opp = names[oppId];
        $('on-opp-name').textContent = opp ? opp.username : t('on.deletedPlayer');
        $('on-opp-elo').textContent = opp ? `(${opp.elo})` : '';
        $('on-my-name').textContent = profile ? profile.username : '';
        $('on-my-elo').textContent = profile ? `(${profile.elo})` : '';
        $('on-game-tc').textContent = t('tc.' + game.tc);

        const turn = game.fen.split(' ')[1];
        const active = game.status === 'active';
        const iOffered = game.draw_offer === me();
        const theyOffered = game.draw_offer && !iOffered;
        $('on-abort').classList.toggle('hidden', !(active && game.ply < 2));
        $('on-resign').classList.toggle('hidden', !(active && game.ply >= 2));
        $('on-draw').classList.toggle('hidden', !(active && game.ply >= 2 && !theyOffered));
        $('on-draw').disabled = iOffered;
        $('on-draw').textContent = t(iOffered ? 'on.drawOffered' : 'on.offerDraw');
        $('on-draw-offer').classList.toggle('hidden', !(active && theyOffered));
        $('on-back').classList.toggle('hidden', active);

        const banner = $('on-result');
        if (game.status === 'finished') {
            const won = (game.result === '1-0' && mine === 'w') || (game.result === '0-1' && mine === 'b');
            const lost = (game.result === '1-0' && mine === 'b') || (game.result === '0-1' && mine === 'w');
            const diff = mine === 'w' ? game.white_diff : game.black_diff;
            banner.textContent = (game.result === '*' ? t('on.aborted') : t(won ? 'on.won' : lost ? 'on.lost' : 'on.draw')) +
                (game.reason && game.result !== '*' ? ` · ${t('on.reason.' + game.reason)}` : '') +
                (typeof diff === 'number' ? ` · Elo ${diff >= 0 ? '+' : ''}${diff}` : '');
            banner.className = 'rounded-md px-3 py-2 text-sm font-semibold border ' + (won
                ? 'bg-emerald-500/10 border-emerald-500/50 text-emerald-200'
                : lost ? 'bg-rose-500/10 border-rose-500/50 text-rose-200' : 'bg-ui-800 border-zinc-700/60 text-zinc-200');
        } else {
            banner.textContent = active ? t(turn === mine ? 'on.yourMove' : 'on.theirMove') : '';
            banner.className = 'rounded-md px-3 py-2 text-sm border bg-ui-800 border-zinc-700/60 text-zinc-200';
        }
        renderNotation();
        renderChat();
        renderBoard();
        tickClocks();
    }

    function renderNotation() {
        const box = $('on-moves');
        const c = new Chess();
        const sans = [];
        for (const u of game.moves ? game.moves.split(' ') : []) {
            const m = c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
            if (m) sans.push(window.JC.toDeSan(m.san));
        }
        const parts = [];
        for (let i = 0; i < sans.length; i += 2) parts.push(`${i / 2 + 1}. ${sans[i]}${sans[i + 1] ? ' ' + sans[i + 1] : ''}`);
        box.textContent = parts.join('  ') || t('pr.noMoves');
        box.scrollTop = box.scrollHeight;
    }

    function renderChat() {
        const box = $('on-chat-log');
        if (!box) return;
        box.innerHTML = '';
        chat.slice(-30).forEach(m => {
            const line = document.createElement('div');
            const who = document.createElement('span');
            who.className = m.user_id === me() ? 'text-accent font-semibold' : 'text-zinc-300 font-semibold';
            who.textContent = (m.user_id === me() ? t('on.you') : nameOf(m.user_id)) + ': ';
            line.append(who, document.createTextNode(t('chat.' + m.code)));
            box.appendChild(line);
        });
        box.scrollTop = box.scrollHeight;
        const btns = $('on-chat-buttons');
        if (!btns.childElementCount) {
            for (let i = 1; i <= CHAT_CODES; i++) {
                const b = document.createElement('button');
                b.type = 'button';
                b.dataset.code = String(i);
                b.className = 'px-2 py-1 rounded-md bg-ui-800 hover:bg-ui-700 border border-zinc-700/60 text-xs text-zinc-200';
                b.onclick = () => sendChat(i);
                btns.appendChild(b);
            }
        }
        btns.querySelectorAll('button').forEach(b => { b.textContent = t('chat.' + b.dataset.code); });
    }

    function renderBoard() {
        const grid = $('on-grid');
        if (!grid || !game) return;
        grid.innerHTML = '';
        const c = localChess();
        const mine = myColor() || 'w';
        const myTurn = game.status === 'active' && c.turn() === mine;
        const hist = c.history({ verbose: true });
        const last = hist[hist.length - 1];
        const targets = selected ? c.moves({ square: selected, verbose: true }) : [];
        const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
        const ranks = ['8', '7', '6', '5', '4', '3', '2', '1'];
        const dr = mine === 'w' ? ranks : [...ranks].reverse();
        const df = mine === 'w' ? files : [...files].reverse();
        const board = c.board();
        dr.forEach((r, ri) => df.forEach((f, fi) => {
            const sq = f + r;
            const row = 8 - parseInt(r, 10);
            const col = files.indexOf(f);
            const cell = document.createElement('div');
            cell.className = `sq ${(row + col) % 2 === 0 ? 'light' : 'dark'}`;
            if (selected === sq) cell.classList.add('selected');
            if (last && (last.from === sq || last.to === sq)) cell.classList.add('last-move');
            const p = board[row][col];
            if (p && p.type === 'k' && p.color === c.turn() && c.in_check()) cell.classList.add('in-check');
            if (fi === 0) { const l = document.createElement('span'); l.className = 'coord-rank'; l.textContent = r; cell.appendChild(l); }
            if (ri === 7) { const l = document.createElement('span'); l.className = 'coord-file'; l.textContent = f; cell.appendChild(l); }
            if (targets.some(m => m.to === sq)) {
                const mk = document.createElement('div');
                mk.className = p ? 'legal-ring' : 'legal-dot';
                cell.appendChild(mk);
            }
            if (p) {
                const el = document.createElement('div');
                el.className = `piece-img piece-${p.color}`;
                el.innerHTML = window.JC.pieceSvg(p.color, p.type);
                el.draggable = myTurn && p.color === mine;
                el.addEventListener('dragstart', e => {
                    if (!myTurn || p.color !== mine) { e.preventDefault(); return; }
                    e.dataTransfer.setData('text/plain', sq);
                    setTimeout(() => { selected = sq; renderBoard(); }, 0);
                });
                cell.appendChild(el);
            }
            cell.addEventListener('dragover', e => e.preventDefault());
            cell.addEventListener('drop', e => {
                e.preventDefault();
                const from = e.dataTransfer.getData('text/plain');
                if (from && from !== sq) attempt(c, from, sq);
            });
            cell.addEventListener('click', () => {
                if (!myTurn) return;
                if (selected && selected !== sq) {
                    const q = c.get(sq);
                    if (q && q.color === mine) { selected = sq; renderBoard(); return; }
                    attempt(c, selected, sq);
                    return;
                }
                selected = selected === sq ? null : (p && p.color === mine ? sq : null);
                renderBoard();
            });
            grid.appendChild(cell);
        }));
    }

    function attempt(c, from, to) {
        const legal = c.moves({ square: from, verbose: true }).filter(m => m.to === to);
        if (!legal.length) { selected = null; renderBoard(); return; }
        if (legal.some(m => m.promotion)) {
            promo = { from, to };
            const box = $('on-promo-options');
            box.innerHTML = '';
            const color = myColor() || 'w';
            ['q', 'r', 'b', 'n'].forEach(pc => {
                const b = document.createElement('button');
                b.type = 'button';
                b.className = 'w-14 h-14 rounded-md bg-ui-700 hover:bg-ui-600 p-1';
                b.innerHTML = window.JC.pieceSvg(color, pc);
                b.onclick = () => { $('on-promo').classList.add('hidden'); const pr = promo; promo = null; sendMove(pr.from, pr.to, pc); };
                box.appendChild(b);
            });
            $('on-promo').classList.remove('hidden');
            return;
        }
        sendMove(from, to);
    }

    /* ------------------------------------------------------------------ Lobby: Rangliste & Archiv */
    function setLobbyTab(tab) {
        lobbyTab = tab;
        renderLobbyTabs();
        loadLobbyLists();
    }

    function renderLobbyTabs() {
        ['ranking', 'archive'].forEach(tab => {
            const b = $('on-tab-' + tab);
            if (b) b.className = 'px-3 py-1.5 rounded-md text-xs font-semibold transition ' +
                (lobbyTab === tab ? 'bg-accent text-ui-900' : 'bg-ui-800 text-zinc-300 hover:bg-ui-700');
        });
        $('on-ranking').classList.toggle('hidden', lobbyTab !== 'ranking');
        $('on-archive').classList.toggle('hidden', lobbyTab !== 'archive');
    }

    async function loadLobbyLists() {
        if (lobbyTab === 'ranking') return loadRanking();
        return loadArchive();
    }

    async function loadRanking() {
        if (!sb) return;
        const box = $('on-ranking-list');
        const box2 = $('on-ranking-list-public');
        const { data } = await sb.from('profiles').select('id, username, elo, games, wins, draws, losses')
            .gt('games', 0).order('elo', { ascending: false }).limit(50);
        [box, box2].forEach(target => {
            if (!target) return;
            target.innerHTML = '';
            if (!data || !data.length) { target.textContent = t('on.noRanking'); return; }
            data.forEach((p, i) => {
                const row = document.createElement('div');
                row.className = 'flex items-center gap-3 px-3 py-1.5 rounded ' + (p.id === me() ? 'bg-accent/15' : i % 2 ? '' : 'bg-ui-800/60');
                row.innerHTML = '<span class="w-7 text-right text-zinc-500 font-mono"></span><span class="flex-1 text-white font-semibold truncate"></span>' +
                    '<span class="text-xs text-zinc-400"></span><span class="w-12 text-right font-mono text-accent font-bold"></span>';
                const s = row.querySelectorAll('span');
                s[0].textContent = String(i + 1);
                s[1].textContent = p.username;
                s[2].textContent = t('on.stats', { w: p.wins, d: p.draws, l: p.losses });
                s[3].textContent = String(p.elo);
                target.appendChild(row);
            });
        });
    }

    async function loadArchive() {
        if (!me()) return;
        const box = $('on-archive-list');
        const { data } = await sb.from('games').select('id, tc, white, black, result, reason, white_diff, black_diff, created_at, moves')
            .eq('status', 'finished').neq('result', '*').or(`white.eq.${me()},black.eq.${me()}`)
            .order('created_at', { ascending: false }).limit(20);
        box.innerHTML = '';
        if (!data || !data.length) { box.textContent = t('on.noGames'); return; }
        await loadNames(data.flatMap(g => [g.white, g.black]));
        data.forEach(g => {
            const mine = g.white === me() ? 'w' : 'b';
            const oppId = mine === 'w' ? g.black : g.white;
            const won = (g.result === '1-0' && mine === 'w') || (g.result === '0-1' && mine === 'b');
            const lost = (g.result === '1-0' && mine === 'b') || (g.result === '0-1' && mine === 'w');
            const diff = mine === 'w' ? g.white_diff : g.black_diff;
            const det = document.createElement('details');
            det.className = 'rounded bg-ui-800/60 px-3 py-2';
            const sum = document.createElement('summary');
            sum.className = 'cursor-pointer text-sm flex flex-wrap items-center gap-x-3';
            sum.innerHTML = '<span class="font-bold"></span><span class="text-white"></span><span class="text-xs text-zinc-400"></span><span class="text-xs font-mono"></span>';
            const s = sum.querySelectorAll('span');
            s[0].textContent = won ? t('on.won') : lost ? t('on.lost') : t('on.draw');
            s[0].className = 'font-bold ' + (won ? 'text-emerald-300' : lost ? 'text-rose-300' : 'text-zinc-300');
            s[1].textContent = t('on.vs', { name: names[oppId] ? names[oppId].username : t('on.deletedPlayer') });
            s[2].textContent = `${t('tc.' + g.tc)} · ${new Date(g.created_at).toLocaleDateString(document.documentElement.lang || undefined)} · ${t('on.reason.' + g.reason)}`;
            s[3].textContent = typeof diff === 'number' ? `${diff >= 0 ? '+' : ''}${diff}` : '';
            const body = document.createElement('p');
            body.className = 'mt-2 font-mono text-xs text-zinc-300 leading-relaxed';
            const c = new Chess();
            const sans = [];
            for (const u of g.moves ? g.moves.split(' ') : []) {
                const m = c.move({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] });
                if (m) sans.push(window.JC.toDeSan(m.san));
            }
            body.textContent = sans.map((x, i) => (i % 2 === 0 ? `${i / 2 + 1}. ` : '') + x).join(' ');
            det.append(sum, body);
            box.appendChild(det);
        });
    }

    /* ------------------------------------------------------------------ Öffentliche Schnittstelle */
    window.JCOnline = {
        open(inviteId) {
            if (inviteId) pendingInvite = inviteId;
            if (!started) { init(); return; }
            if (inviteId && session && profile && profile.username_set) {
                pendingInvite = null;
                joinInvite(inviteId);
                return;
            }
            render();
        },
        refresh() { if (started) render(); },
        progressChanged,
        login, logout, saveName, deleteAccount, seek, invite, copyInvite, cancelWait,
        resign: () => gameAction('resign'),
        abort: () => gameAction('abort'),
        offerDraw: () => gameAction('offer_draw'),
        acceptDraw: () => gameAction('accept_draw'),
        declineDraw: () => gameAction('decline_draw'),
        backToLobby, setLobbyTab, TCS
    };
})();
