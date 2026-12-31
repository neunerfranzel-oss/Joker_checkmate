/**
 * Joker_checkmate.com – Anwendungslogik
 * Benötigt: vendor/chess.js (0.10.3), assets/pieces.js, assets/lessons.js
 */
(function () {
    'use strict';

    const STORAGE_KEY = 'chess_n9_repo_learned_v1';
    const PIECE_VALUES = { p: 100, n: 320, b: 330, r: 500, q: 900, k: 0 };
    const MATE_SCORE = 99999;
    const OPPONENT_DELAY_MS = 450;
    const AI_DELAY_MS = 300;

    /* ========================================================================
     * 1. SOUND
     * ===================================================================== */
    let soundOn = true;
    let ctxAudio = null;

    function playTone(kind) {
        if (!soundOn) return;
        try {
            if (!ctxAudio) ctxAudio = new (window.AudioContext || window.webkitAudioContext)();
            if (ctxAudio.state === 'suspended') ctxAudio.resume();
            const now = ctxAudio.currentTime;

            const beep = (type, f1, f2, vol, dur, start = 0, linear = false) => {
                const osc = ctxAudio.createOscillator();
                const gain = ctxAudio.createGain();
                osc.type = type;
                osc.connect(gain);
                gain.connect(ctxAudio.destination);
                osc.frequency.setValueAtTime(f1, now + start);
                gain.gain.setValueAtTime(vol, now + start);
                if (linear) {
                    osc.frequency.linearRampToValueAtTime(f2, now + start + dur);
                    gain.gain.linearRampToValueAtTime(0.01, now + start + dur);
                } else {
                    osc.frequency.exponentialRampToValueAtTime(f2, now + start + dur);
                    gain.gain.exponentialRampToValueAtTime(0.01, now + start + dur);
                }
                osc.start(now + start);
                osc.stop(now + start + dur);
            };

            if (kind === 'move') beep('triangle', 220, 110, 0.18, 0.07);
            else if (kind === 'capture') beep('sawtooth', 160, 75, 0.22, 0.11);
            else if (kind === 'wrong') beep('sawtooth', 135, 95, 0.18, 0.18, 0, true);
            else if (kind === 'done') {
                [523.25, 659.25, 783.99].forEach((f, i) => beep('sine', f, f, 0.14, 0.22, i * 0.08));
            }
        } catch (e) { /* Audio nicht verfügbar – stumm weiterlaufen */ }
    }

    function toggleSound() {
        soundOn = !soundOn;
        const btn = document.getElementById('sound-toggle');
        btn.textContent = soundOn ? '🔊' : '🔇';
        btn.setAttribute('aria-pressed', String(!soundOn));
    }

    /* ========================================================================
     * 2. ZUSTAND & PERSISTENZ
     * ===================================================================== */
    const chess = new Chess();
    let currentLesson = LESSONS[0];
    let stepIndex = 0;          // Anzahl bereits gespielter Hauptlinien-Züge
    let isAiMode = false;
    let playerColor = 'w';      // Seite des Lernenden (unabhängig von der Brettdrehung)
    let orientation = 'w';      // Ansicht des Bretts
    let selectedSquare = null;
    let legalTargets = [];
    let hintMove = null;
    let listFilter = 'all';
    let pendingTimer = null;    // ausstehender Buchzug des Gegners
    let busy = false;           // Bot denkt / Coach analysiert
    let gameToken = 0;          // wird bei Reset/Zurück erhöht → veraltete Async-Antworten verwerfen
    let offBook = false;        // Lektion verlassen (eigene Variante)
    let coachPending = null;    // Coach wartet auf deine Entscheidung

    const SETTINGS_KEY = 'chess_n9_settings_v1';
    const LAST_LESSON_KEY = 'chess_n9_last_lesson_v1';
    let botElo = 800;
    let coachOn = true;
    let coachElo = 1500;

    let vidStep = 0;
    let vidTimer = null;
    let vidPlaying = false;
    let localVideoUrl = null;

    function loadLearned() {
        try {
            const raw = JSON.parse(localStorage.getItem(STORAGE_KEY) || '[]');
            return new Set(Array.isArray(raw) ? raw : []);
        } catch (e) {
            return new Set();
        }
    }

    function saveLearned() {
        try {
            localStorage.setItem(STORAGE_KEY, JSON.stringify([...learnedSet]));
        } catch (e) { /* z. B. privater Modus – Fortschritt nur für diese Sitzung */ }
        if (window.JCOnline) window.JCOnline.progressChanged();
    }

    const learnedSet = loadLearned();

    /* ========================================================================
     * 3. HILFSFUNKTIONEN
     * ===================================================================== */
    const $ = id => document.getElementById(id);

    /* ---------- Sprache ---------- */
    const t = (key, vars) => I18N.t(key, vars);
    const langBase = () => (I18N.getLanguage().startsWith('en') ? 'en' : I18N.getLanguage());

    /** Zug in der Notation der aktiven Sprache (Deutsch/Dänisch: S L T D, Englisch: N B R Q). */
    function toDeSan(san) {
        if (langBase() === 'en') return san;
        return san
            .replace(/^N/, 'S').replace(/^B/, 'L').replace(/^R/, 'T').replace(/^Q/, 'D')
            .replace(/=N/, '=S').replace(/=B/, '=L').replace(/=R/, '=T').replace(/=Q/, '=D');
    }

    /** Lektionstext (name, summary, idea, plan) in der aktiven Sprache, Fallback Deutsch. */
    function lx(lesson, field) {
        const base = langBase();
        if (base === 'de') return lesson[field];
        const tr = LESSON_TEXT[base] && LESSON_TEXT[base][lesson.id];
        const v = tr && tr[field] ? tr[field] : lesson[field];
        return I18N.getLanguage() === 'en-US' ? I18N.toUsSpelling(v) : v;
    }

    /** Zugkommentar Nr. idx der Lektion in der aktiven Sprache. */
    function noteOf(lesson, idx) {
        const base = langBase();
        if (base === 'de') return lesson.moves[idx].note;
        const tr = LESSON_TEXT[base] && LESSON_TEXT[base][lesson.id];
        const v = tr && tr.notes && tr.notes[idx] ? tr.notes[idx] : lesson.moves[idx].note;
        return I18N.getLanguage() === 'en-US' ? I18N.toUsSpelling(v) : v;
    }

    function fmtPawns(cp) {
        return (cp / 100).toLocaleString(I18N.getLanguage(), { minimumFractionDigits: 1, maximumFractionDigits: 1 });
    }

    function clearPending() {
        if (ponder) { ponder = null; nextPonder = null; if (typeof botEngine !== 'undefined') botEngine.stop(); }
        premoves = [];
        pmSelected = null;
        pmTargets = [];
        clearTimeout(pendingTimer);
        pendingTimer = null;
        gameToken++;
        busy = false;
        coachPending = null;
        const alert = document.getElementById('coach-alert');
        if (alert) alert.classList.add('hidden');
    }

    let lastBadge = { key: 'badge.book', style: 'good' };
    let lastFeedback = { key: 'fb.firstMove', vars: null };

    /** Badge über Sprachschlüssel setzen (wird beim Sprachwechsel neu übersetzt). */
    function setMoveBadge(key, styleType) {
        lastBadge = { key, style: styleType };
        const badge = $('move-badge');
        badge.textContent = t(key);
        const styles = {
            gambit: 'bg-amber-500/20 text-amber-300 border border-amber-500/40',
            good: 'bg-accent/20 text-accent border border-accent/40',
            mistake: 'bg-rose-500/20 text-rose-300 border border-rose-500/40',
            info: 'bg-sky-500/20 text-sky-300 border border-sky-500/40'
        };
        badge.className = 'text-xs font-bold px-2.5 py-0.5 rounded ' + (styles[styleType] || styles.info);
    }

    function setBookBadge(moveItem) {
        if (moveItem && moveItem.sac) setMoveBadge('badge.gambit', 'gambit');
        else setMoveBadge('badge.book', 'good');
    }

    /** Coach-/Statusmeldung über Sprachschlüssel (Funktionswerte werden beim Sprachwechsel neu ausgewertet). */
    function updatePracticeText(key, vars = null) {
        lastFeedback = { key, vars };
        $('practice-feedback').textContent = t(key, vars);
    }

    function updatePracticeProgress() {
        $('practice-progress').textContent = t('pr.progress', { n: stepIndex, total: currentLesson.moves.length });
    }

    function refreshBoardUi() {
        syncClock();
        renderBoard();
        updateAdvantageBar();
        updateTurnLabels();
        renderNotation();
    }

    /* ========================================================================
     * 4. NAVIGATION, FILTER & INFO-DIALOG
     * ===================================================================== */
    function openRepoModal() {
        $('repo-modal').classList.remove('hidden');
    }

    function closeRepoModal() {
        $('repo-modal').classList.add('hidden');
    }

    function updateProgress() {
        $('learned-count').textContent = learnedSet.size;
        $('total-count').textContent = LESSONS.length;
        $('lesson-status-badge').classList.toggle('hidden', !learnedSet.has(currentLesson.id));
        renderStartPage();
    }

    const NAV_ACTIVE = 'px-3 py-1.5 rounded text-xs sm:text-sm font-semibold bg-accent text-ui-900 transition';
    const NAV_IDLE = 'px-3 py-1.5 rounded text-xs sm:text-sm font-semibold text-zinc-300 hover:text-white transition';

    function selectMode(mode) {
        showView('trainer');
        $('nav-openings').className = mode === 'openings' ? NAV_ACTIVE : NAV_IDLE;
        $('nav-gambits').className = mode === 'gambits' ? NAV_ACTIVE : NAV_IDLE;
        const type = mode === 'gambits' ? 'gambit' : 'opening';
        setListFilter(mode);
        if (currentLesson.type !== type) {
            const first = LESSONS.find(l => l.type === type);
            if (first) loadLesson(first.id);
        }
    }

    function setListFilter(filter) {
        listFilter = filter;
        ['all', 'openings', 'gambits', 'w', 'b'].forEach(f => {
            const btn = $(`filter-${f}`);
            if (!btn) return;
            btn.className = f === filter
                ? 'px-3 py-1 rounded text-xs font-semibold bg-ui-700 text-white transition'
                : 'px-3 py-1 rounded text-xs font-semibold text-zinc-400 hover:text-white transition';
        });
        renderLessonSelector();
    }

    function renderLessonSelector() {
        const box = $('lesson-selector-grid');
        const query = $('search-input').value.toLowerCase().trim();
        box.innerHTML = '';

        const items = LESSONS.filter(item => {
            if (listFilter === 'openings' && item.type !== 'opening') return false;
            if (listFilter === 'gambits' && item.type !== 'gambit') return false;
            if (listFilter === 'w' && item.color !== 'w') return false;
            if (listFilter === 'b' && item.color !== 'b') return false;
            if (query) {
                return lx(item, 'name').toLowerCase().includes(query) ||
                    item.name.toLowerCase().includes(query) ||
                    item.eco.toLowerCase().includes(query) ||
                    lx(item, 'summary').toLowerCase().includes(query);
            }
            return true;
        });

        if (items.length === 0) {
            const empty = document.createElement('div');
            empty.className = 'col-span-full text-xs text-zinc-400 py-4 text-center';
            empty.textContent = t('list.empty');
            box.appendChild(empty);
            return;
        }

        items.forEach(item => {
            const active = item.id === currentLesson.id;
            const done = learnedSet.has(item.id);
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.onclick = () => loadLesson(item.id);
            btn.className = 'text-left px-3 py-2 rounded-md border text-xs transition flex items-center justify-between gap-2 ' +
                (active
                    ? 'bg-accent/15 border-accent text-white font-semibold'
                    : 'bg-ui-800 border-zinc-700/50 text-zinc-300 hover:bg-ui-700');
            if (active) btn.setAttribute('aria-current', 'true');

            const name = document.createElement('span');
            name.className = 'truncate';
            name.textContent = lx(item, 'name');
            const tag = document.createElement('span');
            tag.className = 'shrink-0 text-[11px] ' + (done ? 'text-accent font-bold' : 'text-zinc-500');
            tag.textContent = done ? '✓' : item.eco;
            btn.append(name, tag);
            box.appendChild(btn);
        });
    }

    function setCardTab(tab) {
        if (tab !== 'video') stopVideo();
        ['explain', 'practice', 'video'].forEach(t => {
            const btn = $(`ctab-${t}`);
            btn.className = t === tab
                ? 'py-2.5 text-center border-b-2 border-accent text-white transition'
                : 'py-2.5 text-center border-b-2 border-transparent text-zinc-400 hover:text-white transition';
            btn.setAttribute('aria-selected', String(t === tab));
            $(`cpanel-${t}`).classList.toggle('hidden', t !== tab);
        });
        if (tab === 'video') renderVideoBoard();
        if (tab === 'practice') scheduleOpponentIfNeeded();
    }

    /* ========================================================================
     * 4b. STARTSEITE & ANSICHTEN
     * ===================================================================== */
    let currentView = 'start';
    let lastLeaderboardLoad = 0;

    /** Wechselt zwischen Startseite und Trainer (mit Browser-Verlauf über #start / #training). */
    const VIEW_HASH = { start: '#start', trainer: '#training', puzzles: '#aufgaben', online: '#online' };

    function viewFromHash() {
        if (location.hash.startsWith('#online/')) return 'online';   // Einladungslink #online/<Partie-ID>
        return Object.keys(VIEW_HASH).find(v => VIEW_HASH[v] === location.hash) || 'start';
    }

    function showView(view, updateHash = true) {
        currentView = VIEW_HASH[view] ? view : 'start';
        $('view-start').classList.toggle('hidden', currentView !== 'start');
        $('view-trainer').classList.toggle('hidden', currentView !== 'trainer');
        $('view-puzzles').classList.toggle('hidden', currentView !== 'puzzles');
        $('view-online').classList.toggle('hidden', currentView !== 'online');
        $('nav-start').className = currentView === 'start' ? NAV_ACTIVE : NAV_IDLE;
        $('nav-puzzles').className = currentView === 'puzzles' ? NAV_ACTIVE : NAV_IDLE;
        $('nav-online').className = currentView === 'online' ? NAV_ACTIVE : NAV_IDLE;
        if (currentView !== 'trainer') {
            $('nav-openings').className = NAV_IDLE;
            $('nav-gambits').className = NAV_IDLE;
            stopVideo();
        }
        if (currentView === 'start') renderStartPage();
        if (currentView === 'puzzles') openPuzzles();
        const inviteHash = location.hash.startsWith('#online/') ? location.hash : null;
        if (currentView === 'online' && window.JCOnline) window.JCOnline.open(inviteHash ? inviteHash.slice(8) : null);
        const hash = currentView === 'online' && inviteHash && !updateHash ? inviteHash : VIEW_HASH[currentView];
        if (updateHash && location.hash !== hash) history.pushState(null, '', hash);
        window.scrollTo({ top: 0 });
    }

    function goToMode(mode) {
        selectMode(mode);
    }

    function continueLearning() {
        showView('trainer');
        const mode = currentLesson.type === 'gambit' ? 'gambits' : 'openings';
        $('nav-openings').className = mode === 'openings' ? NAV_ACTIVE : NAV_IDLE;
        $('nav-gambits').className = mode === 'gambits' ? NAV_ACTIVE : NAV_IDLE;
    }

    function openLessonFromStart(id) {
        loadLesson(id);
        continueLearning();
    }

    function startQuickGame(tc = null) {
        const elo = parseInt($('start-bot-elo').value, 10);
        if (BOT_CHOICES.includes(elo)) {
            botElo = elo;
            $('bot-elo').value = String(elo);
            saveSettings();
        }
        let color = $('start-color').value;
        if (color === 'r') color = Math.random() < 0.5 ? 'w' : 'b';
        orientation = color;
        continueLearning();
        startNewBotGame(tc);
    }

    function renderStartPage() {
        if (!$('view-start')) return;
        const total = LESSONS.length;
        const openings = LESSONS.filter(l => l.type === 'opening');
        const gambits = LESSONS.filter(l => l.type === 'gambit');
        const done = l => learnedSet.has(l.id);
        const pct = Math.round((learnedSet.size / total) * 100);
        $('start-learned').textContent = learnedSet.size;
        $('start-total').textContent = total;
        $('start-progress').style.width = `${pct}%`;
        $('start-progressbar').setAttribute('aria-valuenow', String(pct));
        $('start-open').textContent = `${openings.filter(done).length} / ${openings.length}`;
        $('start-gambit').textContent = `${gambits.filter(done).length} / ${gambits.length}`;

        let lastId = null;
        try { lastId = localStorage.getItem(LAST_LESSON_KEY); } catch (e) { /* ignorieren */ }
        const last = LESSONS.find(l => l.id === lastId);
        const cont = $('start-continue');
        cont.classList.toggle('hidden', !last);
        if (last) cont.textContent = t('start.continue', { name: lx(last, 'name') });
        $('start-last').textContent = last ? t('start.last', { name: lx(last, 'name'), eco: last.eco }) : t('start.none');

        [['start-list-openings', openings], ['start-list-gambits', gambits]].forEach(([boxId, list]) => {
            const box = $(boxId);
            box.innerHTML = '';
            list.forEach(l => {
                const b = document.createElement('button');
                b.type = 'button';
                b.onclick = () => openLessonFromStart(l.id);
                b.className = 'px-2.5 py-1.5 rounded-md text-xs border transition ' + (done(l)
                    ? 'bg-accent/15 border-accent/60 text-white'
                    : 'bg-ui-800 border-zinc-700/60 text-zinc-300 hover:bg-ui-700');
                b.textContent = (done(l) ? '✓ ' : '') + lx(l, 'name');
                b.title = `${l.eco} · ${lx(l, 'summary')}`;
                box.appendChild(b);
            });
        });

        renderStartPuzzles();
        if (window.JCOnline && Date.now() - lastLeaderboardLoad > 15000) {
            lastLeaderboardLoad = Date.now();
            window.JCOnline.renderStartLeaderboard();
        }

        const sel = $('start-bot-elo');
        if (!sel.options.length && typeof BOT_ELOS !== 'undefined') {
            BOT_CHOICES.forEach(elo => sel.add(new Option(botName(elo), elo)));
        }
        if (sel.options.length) sel.value = String(botElo);
    }

    /* ========================================================================
     * 4c. LERNAUFGABEN (Puzzles, 10 Stufen à 20 Aufgaben)
     * ===================================================================== */
    // Daten: assets/puzzles.data.js (Lichess-Puzzle-Datenbank, CC0).
    // Ablauf wie üblich bei Taktikaufgaben: Der 1. Zug gehört dem Gegner, danach
    // spielt man die Lösung; Gegnerantworten kommen automatisch.
    const PUZZLE_KEY = 'chess_n9_puzzles_v1';
    const pzChess = new Chess();
    let pzStarted = false;
    let pzState = { level: 0, index: 0, done: {} };   // done[id] = 2 (ohne Hilfe) | 1 (mit Hilfe)
    let pzMoves = [];
    let pzStep = 0;            // Index des nächsten erwarteten Zuges in pzMoves
    let pzPlayer = 'w';
    let pzOrientation = 'w';
    let pzSelected = null;
    let pzHintSq = null;
    let pzHelped = false;
    let pzBusy = false;
    let pzFinished = false;
    let pzTimer = null;
    let pzLast = null;         // { from, to }
    let pzFeedback = { key: '', vars: null, tone: '' };

    function loadPuzzleState() {
        try {
            const raw = JSON.parse(localStorage.getItem(PUZZLE_KEY) || '{}');
            pzState.done = raw.done && typeof raw.done === 'object' ? raw.done : {};
            pzState.level = Number.isInteger(raw.level) && PUZZLE_LEVELS[raw.level] ? raw.level : 0;
            pzState.index = Number.isInteger(raw.index) && raw.index >= 0 && raw.index < 20 ? raw.index : 0;
        } catch (e) { /* ignorieren */ }
    }

    function savePuzzleState() {
        try { localStorage.setItem(PUZZLE_KEY, JSON.stringify(pzState)); } catch (e) { /* ignorieren */ }
        if (window.JCOnline) window.JCOnline.progressChanged();
    }

    const pzLevel = () => PUZZLE_LEVELS[pzState.level];
    const pzPuzzle = () => pzLevel().puzzles[pzState.index];
    const levelSolved = lvl => lvl.puzzles.filter(p => pzState.done[p.id]).length;
    const uciOf = m => m.from + m.to + (m.promotion || '');
    const parseUci = u => ({ from: u.slice(0, 2), to: u.slice(2, 4), promotion: u[4] || undefined });

    function openPuzzles() {
        if (!pzStarted) {
            pzStarted = true;
            loadPuzzle(pzState.level, pzState.index);
        } else {
            renderPuzzleUi();
        }
    }

    function firstOpenIndex(level) {
        const i = PUZZLE_LEVELS[level].puzzles.findIndex(p => !pzState.done[p.id]);
        return i < 0 ? 0 : i;
    }

    function openPuzzleLevel(level) {
        showView('puzzles');
        loadPuzzle(level, firstOpenIndex(level));
    }

    function loadPuzzle(level, index) {
        clearTimeout(pzTimer);
        pzState.level = level;
        pzState.index = index;
        savePuzzleState();
        const p = pzPuzzle();
        pzMoves = p.moves.split(' ');
        pzChess.load(p.fen);
        pzPlayer = pzChess.turn() === 'w' ? 'b' : 'w';   // Spieler ist die Seite NACH dem Gegnerzug
        pzOrientation = pzPlayer;
        pzStep = 0;
        pzSelected = null;
        pzHintSq = null;
        pzHelped = false;
        pzFinished = false;
        pzLast = null;
        pzBusy = true;
        setPzFeedback('pz.opponent', null, '');
        renderPuzzleUi();
        pzTimer = setTimeout(() => {
            playPuzzleMove(pzMoves[0]);
            pzStep = 1;
            pzBusy = false;
            setPzFeedback(pzPlayer === 'w' ? 'pz.toMoveW' : 'pz.toMoveB', null, '');
            renderPuzzleUi();
        }, 600);
    }

    function playPuzzleMove(uci) {
        const m = pzChess.move(parseUci(uci));
        if (m) {
            pzLast = { from: m.from, to: m.to };
            playTone(m.captured ? 'capture' : 'move');
        }
        return m;
    }

    function setPzFeedback(key, vars, tone) {
        pzFeedback = { key, vars, tone };
        renderPzFeedback();
    }

    function renderPzFeedback() {
        const box = $('pz-feedback');
        if (!box) return;
        box.textContent = pzFeedback.key ? t(pzFeedback.key, pzFeedback.vars || undefined) : '';
        box.className = 'min-h-[3rem] rounded-md px-3 py-2 text-sm border ' + (
            pzFeedback.tone === 'good' ? 'bg-emerald-500/10 border-emerald-500/50 text-emerald-200' :
            pzFeedback.tone === 'bad' ? 'bg-rose-500/10 border-rose-500/50 text-rose-200' :
            'bg-ui-800 border-zinc-700/60 text-zinc-200');
    }

    function puzzleTryMove(from, to) {
        if (pzBusy || pzFinished) return;
        const piece = pzChess.get(from);
        if (!piece || piece.color !== pzPlayer) return;
        const expected = parseUci(pzMoves[pzStep]);
        let promotion;
        if (piece.type === 'p' && (to[1] === '8' || to[1] === '1')) {
            promotion = expected.from === from && expected.to === to && expected.promotion ? expected.promotion : 'q';
        }
        const m = pzChess.move({ from, to, promotion });
        pzSelected = null;
        if (!m) { renderPuzzleBoard(); return; }
        pzLast = { from: m.from, to: m.to };
        pzHintSq = null;
        // Richtig ist der Lösungszug – oder jeder andere Zug, der sofort mattsetzt.
        const correct = uciOf(m) === pzMoves[pzStep] || pzChess.in_checkmate();
        if (!correct) {
            pzHelped = true;
            playTone('wrong');
            setPzFeedback('pz.wrong', null, 'bad');
            pzBusy = true;
            renderPuzzleBoard();
            pzTimer = setTimeout(() => {
                pzChess.undo();
                const h = pzChess.history({ verbose: true });
                const prev = h[h.length - 1];
                pzLast = prev ? { from: prev.from, to: prev.to } : null;
                pzBusy = false;
                renderPuzzleBoard();
            }, 700);
            return;
        }
        playTone(m.captured ? 'capture' : 'move');
        pzStep++;
        if (pzStep >= pzMoves.length || pzChess.in_checkmate()) { puzzleSolved(); return; }
        setPzFeedback('pz.correct', null, 'good');
        pzBusy = true;
        renderPuzzleBoard();
        pzTimer = setTimeout(() => {
            playPuzzleMove(pzMoves[pzStep]);
            pzStep++;
            pzBusy = false;
            renderPuzzleBoard();
        }, 500);
    }

    function puzzleSolved() {
        pzFinished = true;
        pzBusy = false;
        const id = pzPuzzle().id;
        const score = pzHelped ? 1 : 2;
        pzState.done[id] = Math.max(pzState.done[id] || 0, score);
        savePuzzleState();
        playTone('done');
        setPzFeedback(pzHelped ? 'pz.solvedHelp' : 'pz.solved', null, 'good');
        renderPuzzleUi();
    }

    function puzzleHint() {
        if (pzBusy || pzFinished || pzStep >= pzMoves.length) return;
        pzHelped = true;
        pzHintSq = pzMoves[pzStep].slice(0, 2);
        setPzFeedback('pz.hintText', null, '');
        renderPuzzleBoard();
    }

    function puzzleShowSolution() {
        if (pzFinished) return;
        clearTimeout(pzTimer);
        pzHelped = true;
        pzBusy = true;
        pzSelected = null;
        pzHintSq = null;
        const sanList = [];
        const step = () => {
            if (pzStep >= pzMoves.length) {
                pzFinished = true;
                pzBusy = false;
                const id = pzPuzzle().id;
                pzState.done[id] = Math.max(pzState.done[id] || 0, 1);
                savePuzzleState();
                setPzFeedback('pz.solutionText', { moves: () => sanList.join(' ') }, '');
                renderPuzzleUi();
                return;
            }
            const m = playPuzzleMove(pzMoves[pzStep]);
            if (m) sanList.push(toDeSan(m.san));
            pzStep++;
            renderPuzzleBoard();
            pzTimer = setTimeout(step, 750);
        };
        step();
    }

    function puzzleRetry() { loadPuzzle(pzState.level, pzState.index); }

    function puzzleFlip() {
        pzOrientation = pzOrientation === 'w' ? 'b' : 'w';
        renderPuzzleBoard();
    }

    function puzzleStep(dir) {
        let level = pzState.level;
        let index = pzState.index + dir;
        if (index >= 20) { index = 0; level = Math.min(level + 1, PUZZLE_LEVELS.length - 1); }
        if (index < 0) { index = level > 0 ? 19 : 0; level = Math.max(level - 1, 0); }
        loadPuzzle(level, index);
    }

    function puzzleNextLevel() {
        const level = Math.min(pzState.level + 1, PUZZLE_LEVELS.length - 1);
        loadPuzzle(level, firstOpenIndex(level));
    }

    function puzzleResetLevel() {
        pzLevel().puzzles.forEach(p => { delete pzState.done[p.id]; });
        savePuzzleState();
        loadPuzzle(pzState.level, 0);
    }

    function onPuzzleSquareClick(sq) {
        if (pzBusy || pzFinished) return;
        const piece = pzChess.get(sq);
        if (pzSelected && pzSelected !== sq) {
            if (piece && piece.color === pzPlayer) { pzSelected = sq; renderPuzzleBoard(); return; }
            puzzleTryMove(pzSelected, sq);
            return;
        }
        pzSelected = pzSelected === sq ? null : (piece && piece.color === pzPlayer ? sq : null);
        renderPuzzleBoard();
    }

    function renderPuzzleBoard() {
        const grid = $('pz-grid');
        if (!grid) return;
        grid.innerHTML = '';
        const matrix = pzChess.board();
        const turn = pzChess.turn();
        const inCheck = pzChess.in_check();
        const targets = pzSelected ? pzChess.moves({ square: pzSelected, verbose: true }) : [];
        const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
        const ranks = ['8', '7', '6', '5', '4', '3', '2', '1'];
        const dRanks = pzOrientation === 'w' ? ranks : [...ranks].reverse();
        const dFiles = pzOrientation === 'w' ? files : [...files].reverse();
        dRanks.forEach((r, rIdx) => {
            dFiles.forEach((f, fIdx) => {
                const sq = f + r;
                const row = 8 - parseInt(r, 10);
                const col = files.indexOf(f);
                const cell = document.createElement('div');
                cell.className = `sq ${(row + col) % 2 === 0 ? 'light' : 'dark'}`;
                cell.dataset.square = sq;
                if (pzSelected === sq || pzHintSq === sq) cell.classList.add('selected');
                if (pzLast && (pzLast.from === sq || pzLast.to === sq)) cell.classList.add('last-move');
                const piece = matrix[row][col];
                if (piece && piece.type === 'k' && piece.color === turn && inCheck) cell.classList.add('in-check');
                if (fIdx === 0) {
                    const l = document.createElement('span');
                    l.className = 'coord-rank';
                    l.textContent = r;
                    cell.appendChild(l);
                }
                if (rIdx === 7) {
                    const l = document.createElement('span');
                    l.className = 'coord-file';
                    l.textContent = f;
                    cell.appendChild(l);
                }
                if (targets.some(m => m.to === sq)) {
                    const mk = document.createElement('div');
                    mk.className = piece ? 'legal-ring' : 'legal-dot';
                    cell.appendChild(mk);
                }
                if (piece) {
                    const pEl = document.createElement('div');
                    pEl.className = `piece-img piece-${piece.color}`;
                    pEl.innerHTML = pieceSvg(piece.color, piece.type);
                    pEl.draggable = piece.color === pzPlayer;
                    pEl.addEventListener('dragstart', e => {
                        if (pzBusy || pzFinished || piece.color !== pzPlayer) { e.preventDefault(); return; }
                        e.dataTransfer.setData('text/plain', sq);
                        e.dataTransfer.effectAllowed = 'move';
                        setTimeout(() => { pzSelected = sq; renderPuzzleBoard(); }, 0);
                    });
                    cell.appendChild(pEl);
                }
                cell.addEventListener('dragover', e => e.preventDefault());
                cell.addEventListener('drop', e => {
                    e.preventDefault();
                    const fromSq = e.dataTransfer.getData('text/plain');
                    if (fromSq && fromSq !== sq) puzzleTryMove(fromSq, sq);
                });
                cell.addEventListener('click', () => onPuzzleSquareClick(sq));
                grid.appendChild(cell);
            });
        });
        $('pz-turn').textContent = t(pzPlayer === 'w' ? 'pz.toMoveW' : 'pz.toMoveB');
    }

    function renderPuzzleUi() {
        if (!$('view-puzzles')) return;
        const lvl = pzLevel();
        const p = pzPuzzle();
        $('pz-level-name').textContent = t('lvl.' + lvl.id);
        $('pz-level-elo').textContent = t('pz.eloRange', { elo: lvl.elo });
        $('pz-number').textContent = t('pz.puzzleOf', { n: pzState.index + 1, total: lvl.puzzles.length });
        $('pz-rating').textContent = t('pz.rating', { r: p.rating });
        const themes = p.themes.split(' ');
        const mate = themes.find(x => /^mateIn\d$/.test(x));
        $('pz-mate').classList.toggle('hidden', !mate);
        if (mate) $('pz-mate').textContent = t('pz.mateIn', { n: mate.slice(-1) });

        const tbox = $('pz-themes');
        tbox.innerHTML = '';
        if (!pzFinished) {
            tbox.textContent = t('pz.themesHidden');
        } else {
            themes.filter(x => I18N.STRINGS.de['th.' + x]).forEach(x => {
                const chip = document.createElement('span');
                chip.className = 'px-2 py-0.5 rounded-full bg-ui-800 border border-zinc-700/60 text-zinc-300';
                chip.textContent = t('th.' + x);
                tbox.appendChild(chip);
            });
        }

        const nums = $('pz-grid-nums');
        nums.innerHTML = '';
        lvl.puzzles.forEach((q, i) => {
            const b = document.createElement('button');
            b.type = 'button';
            const st = pzState.done[q.id] || 0;
            b.textContent = st === 2 ? '★' : st === 1 ? '✓' : String(i + 1);
            b.title = t('pz.puzzleOf', { n: i + 1, total: lvl.puzzles.length });
            b.setAttribute('aria-label', b.title);
            if (i === pzState.index) b.setAttribute('aria-current', 'true');
            b.className = 'h-8 rounded text-xs font-bold border transition ' + (i === pzState.index
                ? 'bg-accent text-ui-900 border-accent'
                : st ? 'bg-accent/15 border-accent/50 text-white hover:bg-accent/25'
                    : 'bg-ui-800 border-zinc-700/60 text-zinc-300 hover:bg-ui-700');
            b.onclick = () => loadPuzzle(pzState.level, i);
            nums.appendChild(b);
        });

        const lbox = $('pz-levels');
        lbox.innerHTML = '';
        PUZZLE_LEVELS.forEach((l, i) => {
            const n = levelSolved(l);
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'w-full text-left px-3 py-2 rounded-md border transition ' + (i === pzState.level
                ? 'bg-accent/15 border-accent/60' : 'bg-ui-800 border-zinc-700/60 hover:bg-ui-700');
            if (i === pzState.level) b.setAttribute('aria-current', 'true');
            b.innerHTML = `<div class="flex items-baseline justify-between gap-2"><span class="text-sm font-semibold text-white"></span>` +
                `<span class="text-[11px] text-zinc-400"></span></div>` +
                `<div class="mt-1 h-1.5 rounded bg-ui-700 overflow-hidden"><div class="h-full bg-accent" style="width:${n * 5}%"></div></div>`;
            b.querySelector('span').textContent = `${i + 1}. ${t('lvl.' + l.id)}`;
            b.querySelectorAll('span')[1].textContent = `${t('pz.eloRange', { elo: l.elo })} · ${n}/${l.puzzles.length}`;
            b.onclick = () => loadPuzzle(i, firstOpenIndex(i));
            lbox.appendChild(b);
        });

        $('pz-level-done').classList.toggle('hidden',
            !(levelSolved(lvl) === lvl.puzzles.length && pzState.level < PUZZLE_LEVELS.length - 1 && pzFinished));
        $('pz-hint-btn').disabled = pzFinished;
        $('pz-solution-btn').disabled = pzFinished;
        renderPzFeedback();
        renderPuzzleBoard();
    }

    function renderStartPuzzles() {
        const box = $('start-list-puzzles');
        if (!box || typeof PUZZLE_LEVELS === 'undefined') return;
        box.innerHTML = '';
        PUZZLE_LEVELS.forEach((l, i) => {
            const n = levelSolved(l);
            const b = document.createElement('button');
            b.type = 'button';
            b.className = 'text-left px-3 py-2 rounded-md border transition ' + (n === l.puzzles.length
                ? 'bg-accent/15 border-accent/60' : 'bg-ui-800 border-zinc-700/60 hover:bg-ui-700');
            b.innerHTML = '<div class="text-xs font-semibold text-white"></div><div class="text-[11px] text-zinc-400"></div>';
            b.firstChild.textContent = `${i + 1}. ${t('lvl.' + l.id)}`;
            b.lastChild.textContent = `${t('pz.eloRange', { elo: l.elo })} · ${n}/${l.puzzles.length}`;
            b.onclick = () => openPuzzleLevel(i);
            box.appendChild(b);
        });
    }

    window.addEventListener('popstate', () => {
        const legal = legalFromHash();
        if (legal) { openLegal(legal, false); return; }
        closeLegal();
        showView(viewFromHash(), false);
    });

    /* ========================================================================
     * 5. LEKTION LADEN & ERKLÄRUNG
     * ===================================================================== */
    function loadLesson(id, remember = true) {
        const found = LESSONS.find(l => l.id === id);
        if (!found) return;
        clearPending();
        clearClock();
        stopVideo();
        currentLesson = found;
        if (remember) {
            try { localStorage.setItem(LAST_LESSON_KEY, found.id); } catch (e) { /* ignorieren */ }
        }
        playerColor = found.color;
        orientation = found.color;

        renderLessonCard();
        $('yt-container').classList.add('hidden');
        $('yt-container').innerHTML = '';
        $('yt-input').value = '';

        vidStep = 0;
        renderLessonVideos();
        updateProgress();
        renderLessonSelector();
        resetLessonBoard();
        renderVideoBoard();
    }

    /** Texte der Lernkarte (sprachabhängig) für die aktuelle Lektion. */
    function renderLessonCard() {
        const found = currentLesson;
        $('lesson-type-label').textContent = t(found.type === 'gambit' ? 'card.gambit' : 'card.opening');
        $('lesson-eco').textContent = found.eco;
        $('lesson-side-label').textContent = t(found.color === 'w' ? 'card.side.w' : 'card.side.b');
        $('lesson-title').textContent = lx(found, 'name');
        $('lesson-summary').textContent = lx(found, 'summary');
        $('explain-idea').textContent = lx(found, 'idea');
        $('explain-plan').textContent = lx(found, 'plan');

        const movesWrap = $('explain-moves');
        movesWrap.innerHTML = '';
        found.moves.forEach((m, idx) => {
            const moveNo = idx % 2 === 0 ? `${Math.floor(idx / 2) + 1}. ` : '';
            const chip = document.createElement('button');
            chip.type = 'button';
            chip.onclick = () => previewMoveOnBoard(idx);
            chip.className = 'px-2 py-1 rounded bg-ui-800 hover:bg-ui-700 border border-zinc-700/60 text-zinc-200 transition';
            chip.textContent = `${moveNo}${toDeSan(m.san)}`;
            movesWrap.appendChild(chip);
        });

        const query = langBase() === 'de' ? found.ytSearch : `${lx(found, 'name')} ${t('vid.searchSuffix')}`;
        $('yt-search-btn').href = `https://www.youtube.com/results?search_query=${encodeURIComponent(query)}`;
    }

    function previewMoveOnBoard(targetIdx) {
        clearPending();
        isAiMode = false;
        offBook = false;
        showLessonUi();
        chess.reset();
        for (let i = 0; i <= targetIdx; i++) chess.move(currentLesson.moves[i].san);
        stepIndex = targetIdx + 1;
        selectedSquare = null;
        legalTargets = [];
        hintMove = null;
        const item = currentLesson.moves[targetIdx];
        const next = currentLesson.moves[targetIdx + 1];
        // Vorschau-Pfeil: nächster Zug der Hauptlinie
        hintMove = next ? moveArrowFromSan(chess.fen(), next.san) : null;
        setBookBadge(item);
        refreshBoardUi();
        updatePracticeProgress();
        const lesson = currentLesson;
        const noteFn = () => noteOf(lesson, targetIdx);
        if (stepIndex >= lesson.moves.length) updatePracticeText('fb.previewEnd', { note: noteFn });
        else updatePracticeText('fb.previewNext', { note: noteFn, move: () => toDeSan(next.san) });
    }

    /* ========================================================================
     * 6. ÜBEN (HAUPTLINIE), BOTS & COACH
     * ===================================================================== */
    const BOT_ELOS = Array.from({ length: 30 }, (_, i) => (i + 1) * 100);   // 100 … 3000
    const JOKER_ELO = 9999;                             // chess_joker: Stockfish ohne Begrenzung
    const BOT_CHOICES = [...BOT_ELOS, JOKER_ELO];
    const isJoker = () => botElo === JOKER_ELO;
    const botEngine = new ChessEngine.UciEngine();     // spielt mit begrenzter Stärke
    const coachEngine = new ChessEngine.UciEngine();   // analysiert mit voller Stärke
    const sleep = ms => new Promise(r => setTimeout(r, ms));

    function botName(elo) {
        if (elo === JOKER_ELO) return 'chess_joker 🃏';
        const persona = window.JokerBots && JokerBots.get(elo);
        return persona ? `${persona.name} (${elo})` : `Bot ${elo / 100} (${elo} Elo)`;
    }

    let engineStatusKey = 'pr.engineIdle';
    function setEngineStatus(key) {
        engineStatusKey = key;
        $('engine-status').textContent = t(key);
    }

    function watchEngine(engine) {
        engine.init()
            .then(() => setEngineStatus('pr.engineReady'))
            .catch(() => setEngineStatus('pr.engineFail'));
    }

    /**
     * Stärkeprofil eines Bots.
     * Ab 1400 Elo: Stockfish mit offizieller Elo-Begrenzung (UCI_Elo).
     * Darunter: niedrigste Stockfish-Stufen plus gezielt eingestreute Zufallszüge,
     * damit z. B. Bot 1 (100 Elo) wirklich wie ein Anfänger spielt.
     */
    function botProfile(elo) {
        if (elo === JOKER_ELO) {
            // Volle Stärke: keine Elo-Begrenzung, höchste Spielstufe, mehr Bedenkzeit.
            return {
                randomRate: 0,
                options: [['UCI_LimitStrength', 'false'], ['Skill Level', 20]],
                go: 'movetime 2500',
                fallbackDepth: 4
            };
        }
        if (elo >= 1400) {
            return {
                randomRate: 0,
                options: [['UCI_LimitStrength', 'true'], ['UCI_Elo', elo]],
                go: `movetime ${300 + Math.round((elo / 3000) * 700)}`,
                fallbackDepth: elo >= 2200 ? 3 : 2
            };
        }
        const t = (1400 - elo) / 1300;                    // 1 bei 100 Elo … 0.08 bei 1300 Elo
        return {
            randomRate: 0.75 * t,
            options: [['UCI_LimitStrength', 'false'], ['Skill Level', Math.max(0, Math.round(((elo - 100) / 1300) * 5))]],
            go: `depth ${1 + Math.floor((elo - 100) / 325)}`,
            fallbackDepth: elo >= 800 ? 2 : 1
        };
    }

    function uciToMove(uci) {
        return { from: uci.slice(0, 2), to: uci.slice(2, 4), promotion: uci.length > 4 ? uci[4] : undefined };
    }

    async function chooseBotMove(fen, elo) {
        const profile = botProfile(elo);
        const legal = chess.moves({ verbose: true });
        if (Math.random() < profile.randomRate) {
            const m = legal[Math.floor(Math.random() * legal.length)];
            return { from: m.from, to: m.to, promotion: m.promotion };
        }
        try {
            let go = profile.go;
            // Auf Zeit: nie mehr als ~1/30 der Restzeit pro Zug verbrauchen.
            if (clock && /^movetime /.test(go)) {
                const budget = Math.max(120, Math.floor(clock[chess.turn()] / 30));
                go = `movetime ${Math.min(parseInt(go.slice(9), 10), budget)}`;
            }
            // chess_joker hat in deiner Bedenkzeit schon vorausgerechnet: hast du den erwarteten Zug gespielt?
            if (isJoker() && ponder && ponder.fen === fen) {
                const pre = await ponder.promise;
                ponder = null;
                if (pre && pre.bestmove) {
                    ponderHit = true;
                    nextPonder = pre.ponder;
                    return uciToMove(pre.bestmove);
                }
            }
            await cancelPonder();
            const res = await botEngine.search(fen, { options: profile.options, go });
            nextPonder = res.ponder;
            if (res.bestmove) return uciToMove(res.bestmove);
        } catch (e) { /* Engine nicht verfügbar → Ersatz-KI */ }
        return pickAiMove(profile.fallbackDepth);
    }

    /* ---------- chess_joker rechnet in deiner Bedenkzeit voraus („Pondern“) ---------- */
    let ponder = null;        // { fen, promise } – Stellung nach deinem erwarteten Zug
    let nextPonder = null;    // von Stockfish erwartete Antwort (UCI)
    let ponderHit = false;

    /** Nach dem Joker-Zug: deinen wahrscheinlichsten Zug annehmen und die Antwort schon ausrechnen. */
    function startPonder() {
        const uci = nextPonder;
        nextPonder = null;
        if (!isJoker() || !uci || chess.game_over()) return;
        const c = new Chess(chess.fen());
        if (!c.move(uciToMove(uci))) return;
        const profile = botProfile(JOKER_ELO);
        let go = profile.go;
        if (clock) go = `movetime ${Math.max(150, Math.min(4000, Math.floor(clock[chess.turn() === 'w' ? 'b' : 'w'] / 25)))}`;
        else go = 'movetime 4000';   // keine Gnade: in deiner Bedenkzeit rechnet er länger als sonst
        ponder = { uci, fen: c.fen(), promise: botEngine.search(c.fen(), { options: profile.options, go }).catch(() => null) };
    }

    async function cancelPonder() {
        if (!ponder) return;
        const p = ponder;
        ponder = null;
        botEngine.stop();
        await p.promise;
    }

    /** Der Bot zieht, falls er am Zug ist. Abbruchsicher über gameToken. */
    async function botTurn() {
        if (!isAiMode || chess.game_over() || chess.turn() === playerColor || busy || coachPending) return;
        if (clock && clock.flagged) return;
        const token = gameToken;
        busy = true;
        updatePracticeText('fb.botThinks', { bot: botName(botElo) });
        if (isJoker()) setJokerState('thinking');
        ponderHit = false;
        const started = Date.now();
        let mv = null;
        try {
            mv = await chooseBotMove(chess.fen(), botElo);
        } catch (e) {
            mv = null;
        }
        await sleep(Math.max(0, 350 - (Date.now() - started)));
        if (token !== gameToken) return;
        busy = false;
        let res = mv ? chess.move(mv) : null;
        if (!res) {
            const legal = chess.moves();
            if (!legal.length) return;
            res = chess.move(legal[Math.floor(Math.random() * legal.length)]);
        }
        hintMove = null;
        playTone(res.captured ? 'capture' : 'move');
        refreshBoardUi();
        const san = res.san;
        if (checkEnd()) return;
        if (isJoker()) {
            const quip = ponderHit ? `joker.predicted${1 + Math.floor(Math.random() * 3)}` : jokerQuip(res);
            updatePracticeText('fb.jokerPlayed', { move: () => toDeSan(san), quip: () => t(quip) });
            setJokerState('juggling');
            if (ponderHit || Math.random() < 0.6) jokerSay(quip);
            startPonder();
        } else {
            updatePracticeText('fb.botPlayed', { bot: botName(botElo), move: () => toDeSan(san) });
            if (Math.random() < 0.4) botSay('move');
        }
        runPremove();
    }

    /* ---------- Schachuhr: Bullet 1 min, Blitz 3 min, Rapid 10 min ---------- */
    const TIME_CONTROLS = { bullet: 60000, blitz: 180000, rapid: 600000 };
    let clock = null;   // { tc, w, b, running, last, timer, flagged }

    function startClock(tc) {
        clearClock();
        clock = { tc, w: TIME_CONTROLS[tc], b: TIME_CONTROLS[tc], running: chess.turn(), last: performance.now(), timer: null, flagged: null };
        clock.timer = setInterval(tickClock, 100);
        renderClocks();
    }

    function stopClock() {
        if (!clock) return;
        tickClock();
        clearInterval(clock.timer);
        clock.timer = null;
        clock.running = null;
        renderClocks();
    }

    function clearClock() {
        if (clock) clearInterval(clock.timer);
        clock = null;
        renderClocks();
    }

    function tickClock() {
        if (!clock || !clock.running) return;
        const now = performance.now();
        clock[clock.running] -= now - clock.last;
        clock.last = now;
        if (clock[clock.running] <= 0) {
            clock[clock.running] = 0;
            onFlag(clock.running);
            return;
        }
        renderClocks();
    }

    /** Nach jedem Zug: Uhr der Seite am Zug starten. */
    function syncClock() {
        if (!clock || !clock.timer || chess.game_over()) return;
        if (clock.running !== chess.turn()) {
            tickClock();
            if (!clock || !clock.timer) return;
            clock.running = chess.turn();
            clock.last = performance.now();
        }
    }

    /** Zeit abgelaufen: verloren – ausser der Gegner hat nur noch den König (dann remis). */
    function onFlag(color) {
        clock.flagged = color;
        clearInterval(clock.timer);
        clock.timer = null;
        clock.running = null;
        clearPending();
        const winner = color === 'w' ? 'b' : 'w';
        const winnerHasMaterial = chess.board().some(row => row.some(p => p && p.color === winner && p.type !== 'k'));
        playTone('done');
        if (!winnerHasMaterial) {
            setMoveBadge('badge.newGame', 'info');
            updatePracticeText('fb.timeoutDraw');
        } else if (color === playerColor) {
            setMoveBadge('badge.mated', 'mistake');
            updatePracticeText(isJoker() ? 'joker.timeWin' : 'fb.timeoutLoss', { bot: () => botName(botElo) });
        } else {
            setMoveBadge('badge.mate', 'good');
            updatePracticeText('fb.timeoutWin', { bot: () => botName(botElo) });
        }
        renderClocks();
        renderBoard();
        if (isAiMode) finishBotGame(!winnerHasMaterial ? 0.5 : color === playerColor ? 0 : 1, 'timeout');
    }

    function fmtClock(ms) {
        const total = Math.max(0, ms);
        const m = Math.floor(total / 60000);
        const sec = Math.floor((total % 60000) / 1000);
        if (total < 10000) return `${sec}.${Math.floor((total % 1000) / 100)}`;   // unter 10 s mit Zehnteln
        return `${m}:${String(sec).padStart(2, '0')}`;
    }

    function renderClocks() {
        const top = $('clock-top');
        const bottom = $('clock-bottom');
        if (!top || !bottom) return;
        top.classList.toggle('hidden', !clock);
        bottom.classList.toggle('hidden', !clock);
        if (!clock) return;
        const bottomColor = orientation;
        const topColor = bottomColor === 'w' ? 'b' : 'w';
        [[top, topColor], [bottom, bottomColor]].forEach(([el, c]) => {
            el.textContent = fmtClock(clock[c]);
            const active = clock.running === c;
            const low = clock[c] < 20000;
            el.className = 'clock' + (clock.flagged === c ? ' clock-flag' : active ? (low ? ' clock-active clock-low' : ' clock-active') : '');
        });
    }

    /* ---------- Vorzüge (Premoves) wie auf chess.com ---------- */
    let premoves = [];        // vorgemerkte Züge { from, to }
    let pmSelected = null;
    let pmTargets = [];

    /** Darf gerade vorgemerkt werden? (Bot-Partie, Gegner am Zug, Einstellung an) */
    function premoveActive() {
        return uiPremoves && isAiMode && !chess.game_over() && !(clock && clock.flagged) &&
            chess.turn() !== playerColor && !coachPending;
    }

    const pmBoard = () => JokerPremove.applyAll(chess.board(), premoves);

    function pmSelect(sq) {
        const board = pmBoard();
        const [r, c] = [8 - parseInt(sq[1], 10), 'abcdefgh'.indexOf(sq[0])];
        const p = board[r][c];
        if (!p || p.color !== playerColor) { pmSelected = null; pmTargets = []; renderBoard(); return; }
        pmSelected = sq;
        pmTargets = JokerPremove.targets(board, sq, playerColor);
        renderBoard();
    }

    function pmTarget(sq) {
        if (pmSelected && pmTargets.includes(sq)) {
            premoves.push({ from: pmSelected, to: sq });
            pmSelected = null;
            pmTargets = [];
            playTone('move');
            renderBoard();
            return true;
        }
        return false;
    }

    function premoveClick(sq) {
        if (pmTarget(sq)) return;
        const board = pmBoard();
        const p = board[8 - parseInt(sq[1], 10)]['abcdefgh'.indexOf(sq[0])];
        if (p && p.color === playerColor && pmSelected !== sq) { pmSelect(sq); return; }
        // Klick ins Leere: Auswahl bzw. alle Vorzüge löschen (wie chess.com)
        if (pmSelected) { pmSelected = null; pmTargets = []; renderBoard(); return; }
        clearPremoves();
    }

    function clearPremoves() {
        if (!premoves.length && !pmSelected) return;
        premoves = [];
        pmSelected = null;
        pmTargets = [];
        renderBoard();
    }

    /** Sobald man am Zug ist: ersten Vorzug spielen, falls legal – sonst verfallen alle. */
    function runPremove() {
        pmSelected = null;
        pmTargets = [];
        if (!premoves.length) return;
        if (chess.turn() !== playerColor || chess.game_over()) return;
        const pm = premoves.shift();
        const legal = chess.moves({ verbose: true }).find(m => m.from === pm.from && m.to === pm.to);
        if (!legal) {
            premoves = [];
            renderBoard();
            return;
        }
        setTimeout(() => tryMove(pm.from, pm.to, legal.promotion ? 'q' : null), 60);
    }

    /* ---------- Eigene Elo gegen Bots (Start 100, Stufen aus assets/elo.js) ---------- */
    const MY_ELO_KEY = 'chess_n9_elo_v1';
    const ELO_RESET_KEY = 'jc_elo_reset_20261231';
    const JOKER_RATING = 3200;   // Wertung von chess_joker für die Elo-Berechnung
    let ratedGame = false;
    let myElo = loadMyElo();

    function loadMyElo() {
        // Einmaliger Reset auf 100 (Bots sind seit 31.12.2026 ungewertet)
        try {
            if (!localStorage.getItem(ELO_RESET_KEY)) {
                const fresh = { elo: JokerElo.START_ELO, games: 0, wins: 0, draws: 0, losses: 0 };
                localStorage.setItem(MY_ELO_KEY, JSON.stringify(fresh));
                localStorage.setItem(ELO_RESET_KEY, '1');
                return fresh;
            }
        } catch (e) { /* ignorieren */ }
        try {
            const raw = JSON.parse(localStorage.getItem(MY_ELO_KEY) || 'null');
            if (raw && Number.isInteger(raw.elo)) return { games: 0, wins: 0, draws: 0, losses: 0, ...raw };
        } catch (e) { /* ignorieren */ }
        return { elo: JokerElo.START_ELO, games: 0, wins: 0, draws: 0, losses: 0 };
    }

    function saveMyElo() {
        try { localStorage.setItem(MY_ELO_KEY, JSON.stringify(myElo)); } catch (e) { /* ignorieren */ }
        renderMyElo();
        if (window.JCOnline) window.JCOnline.progressChanged();
    }

    function renderMyElo() {
        document.querySelectorAll('.my-elo').forEach(el => { el.textContent = t('botsUnrated'); });
    }

    /** Partie gegen Bot beendet: Elo anpassen (falls gewertet) und Ergebnisfenster zeigen. */
    function finishBotGame(score, reason) {
        if (!isAiMode) return;
        if (isJoker()) {
            setJokerState(score === 1 ? 'lost' : score === 0 ? 'won' : 'juggling-stop');
            jokerSay(score === 1 ? 'joker.bubbleLost' : score === 0 ? 'joker.bubbleWon' : 'joker.bubbleDraw', 6000);
        } else {
            botSay(score === 1 ? 'lose' : score === 0 ? 'win' : 'draw', 7000);
        }
        const before = myElo.elo;
        let after = before;
        const wasRated = ratedGame;
        if (ratedGame) {
            ratedGame = false;
            const opp = isJoker() ? JOKER_RATING : botElo;
            const [d] = JokerElo.change(myElo.elo, opp, score);
            after = Math.max(0, myElo.elo + d);
            myElo.elo = after;
            myElo.games++;
            if (score === 1) myElo.wins++; else if (score === 0) myElo.losses++; else myElo.draws++;
            saveMyElo();
        }
        showResult({
            score, reason,
            opponent: botName(botElo),
            before: wasRated ? before : null,
            after: wasRated ? after : null,
            onNew: () => startNewBotGame(clockTcForRematch)
        });
    }

    let clockTcForRematch = null;
    let resultState = null;

    /** Ergebnisfenster (auch für Online-Partien über window.JC.showResult). Das Brett bleibt stehen. */
    function showResult(r) {
        resultState = r;
        renderResult();
        $('result-modal').classList.remove('hidden');
        if (r.score === 1) playTone('done');
    }

    function renderResult() {
        const r = resultState;
        if (!r) return;
        const title = r.score === 1 ? 'res.won' : r.score === 0 ? 'res.lost' : r.score === 0.5 ? 'res.drawn' : 'res.aborted';
        $('result-icon').textContent = r.score === 1 ? '🏆' : r.score === 0 ? '♚' : '🤝';
        $('result-title').textContent = t(title);
        $('result-reason').textContent = [r.reason ? t('on.reason.' + r.reason) : '', r.opponent ? t('on.vs', { name: r.opponent }) : '']
            .filter(Boolean).join(' · ');
        const eloBox = $('result-elo');
        if (r.pending) {
            eloBox.textContent = t('res.eloPending');
            eloBox.className = 'text-sm text-zinc-400';
        } else if (r.before === null || r.before === undefined) {
            eloBox.textContent = t('res.unrated');
            eloBox.className = 'text-sm text-zinc-400';
        } else {
            const d = r.after - r.before;
            eloBox.innerHTML = '<div class="text-4xl font-extrabold"></div><div class="text-sm text-zinc-300 mt-1"></div>';
            eloBox.firstChild.textContent = `${d > 0 ? '+' : ''}${d} Elo`;
            eloBox.firstChild.className = 'text-4xl font-extrabold ' + (d > 0 ? 'text-emerald-300' : d < 0 ? 'text-rose-300' : 'text-zinc-200');
            eloBox.lastChild.textContent = t('res.elo', { before: r.before, after: r.after });
            eloBox.className = 'py-2';
        }
        $('result-new').classList.toggle('hidden', !r.onNew);
    }

    function hideResult() {
        resultState = null;
        const m = $('result-modal');
        if (m) m.classList.add('hidden');
    }

    function resultNew() {
        const r = resultState;
        hideResult();
        if (r && r.onNew) r.onNew();
    }

    /* ---------- chess_joker als animierte Figur ---------- */
    let jokerState = 'hidden';
    let jugglingSince = 0;
    let jokerTimer = null;
    let bubbleTimer = null;
    let lastBubble = null;

    /** hidden | juggling (du überlegst) | thinking (Joker rechnet) | won | lost | juggling-stop */
    function setJokerState(state) {
        const stage = $('joker-stage');
        if (!stage) return;
        jokerState = state;
        stage.classList.toggle('hidden', state === 'hidden');
        ['juggling', 'thinking', 'won', 'lost'].forEach(c => stage.classList.toggle(c, state === c));
        clearInterval(jokerTimer);
        if (state === 'hidden') { hideBubble(); return; }
        if (state === 'juggling') {
            jugglingSince = Date.now();
            let nextQuip = Date.now() + 9000 + Math.random() * 6000;
            setBalls(3);
            jokerTimer = setInterval(() => {
                const secs = (Date.now() - jugglingSince) / 1000;
                setBalls(secs > 16 ? 5 : secs > 8 ? 4 : 3);   // je länger du überlegst, desto mehr Bälle
                if (Date.now() > nextQuip) {
                    jokerSay(`joker.jug${1 + Math.floor(Math.random() * 8)}`);
                    nextQuip = Date.now() + 10000 + Math.random() * 7000;
                }
            }, 500);
        }
        if (state === 'thinking' && Math.random() < 0.35) jokerSay(`joker.think${1 + Math.floor(Math.random() * 3)}`, 2200);
    }

    function setBalls(n) {
        const balls = document.querySelectorAll('#joker-stage .jball');
        const current = [...balls].filter(b => b.classList.contains('on')).length;
        if (current === n) return;
        const period = 1.6;
        balls.forEach((b, i) => {
            b.classList.toggle('on', i < n);
            const delay = `${(-i * period / n).toFixed(3)}s`;
            b.style.setProperty('--jd', delay);
            // Animation neu starten, damit die Bälle gleichmässig verteilt bleiben
            b.style.animation = 'none';
            b.firstElementChild.style.animation = 'none';
            void b.offsetWidth;
            b.style.animation = '';
            b.firstElementChild.style.animation = '';
        });
    }

    /** Sprechblase (Text über Sprachschlüssel, wird beim Sprachwechsel neu übersetzt). */
    function jokerSay(key, ms = 3800) {
        const bubble = $('joker-bubble');
        if (!bubble || jokerState === 'hidden') return;
        lastBubble = key;
        bubble.textContent = t(key);
        bubble.classList.add('show');
        clearTimeout(bubbleTimer);
        bubbleTimer = setTimeout(hideBubble, ms);
    }

    /* ---------- Account-Fenster: Anmelden / Konto ---------- */
    function renderAccount() {
        const st = window.JCOnline ? JCOnline.accountState() : { configured: false };
        const box = $('acc-body');
        const name = st.loggedIn && st.name ? st.name : null;
        $('account-btn-label').textContent = name || t('acc.title');
        if (!box) return;
        if (!st.configured) {
            box.innerHTML = `<p class="text-sm text-zinc-300"></p><button type="button" class="acc-google" disabled></button>`;
            box.querySelector('p').textContent = t('acc.notReady');
            box.querySelector('button').textContent = t('acc.google');
        } else if (!st.loggedIn) {
            box.innerHTML = `<p class="text-sm text-zinc-300"></p><button type="button" class="acc-google"></button><p class="text-xs text-zinc-500"></p>`;
            const [p1, p2] = box.querySelectorAll('p');
            p1.textContent = t('acc.intro');
            p2.textContent = t('acc.privacy') + ' ';
            const pol = document.createElement('a');
            pol.href = '#namensrichtlinie';
            pol.className = 'text-accent underline';
            pol.textContent = t('foot.names');
            pol.onclick = e => { e.preventDefault(); closeAccount(); openLegal('names'); };
            p2.appendChild(pol);
            const btn = box.querySelector('button');
            btn.textContent = t('acc.google');
            btn.onclick = () => { closeAccount(); showView('online'); JCOnline.login(); };
        } else {
            box.innerHTML = `<div class="acc-me"><span class="acc-avatar"></span><span class="flex flex-col"><span class="acc-name"></span><span class="acc-elo"></span></span></div>
                <div class="grid grid-cols-2 gap-2"><button type="button" data-a="profile" class="px-3 py-2 rounded-md bg-ui-700 hover:bg-ui-600 text-white text-sm font-semibold"></button><button type="button" data-a="online" class="px-3 py-2 rounded-md bg-accent hover:bg-accent-dark text-ui-900 text-sm font-bold"></button></div>
                <button type="button" data-a="logout" class="w-full px-3 py-2 rounded-md bg-ui-800 hover:bg-ui-700 text-zinc-300 text-sm font-semibold"></button>`;
            box.querySelector('.acc-avatar').textContent = (st.name || '?').slice(0, 1).toUpperCase();
            box.querySelector('.acc-name').textContent = st.name || t('acc.noName');
            box.querySelector('.acc-elo').textContent = st.elo != null ? t('on.elo', { elo: st.elo }) : '';
            const labels = { profile: ['on.myProfile', 'user'], online: ['hub.online', 'online'], logout: ['on.logout', 'logout'] };
            box.querySelectorAll('button[data-a]').forEach(b => {
                const [key, ico] = labels[b.dataset.a];
                b.textContent = t(key);
                b.dataset.ico = ico;
                b.onclick = () => {
                    closeAccount();
                    if (b.dataset.a === 'logout') JCOnline.logout();
                    else { showView('online'); if (b.dataset.a === 'profile') setTimeout(() => JCOnline.myProfile(), 300); }
                };
            });
        }
    }
    function openAccount() {
        if (window.JCOnline) JCOnline.start();
        renderAccount();
        $('account-modal').classList.remove('hidden');
    }
    function closeAccount() { $('account-modal').classList.add('hidden'); }

    /* ---------- Sprechblase der Bot-Charaktere (bots.js) ---------- */
    let botBubbleTimer = null;
    function botSay(kind, ms = 4200) {
        const el = $('bot-bubble');
        if (!el || !isAiMode || isJoker() || !window.JokerBots) return;
        const text = JokerBots.say(botElo, kind, I18N.getLanguage());
        if (!text) return;
        el.textContent = text;
        el.classList.add('show');
        clearTimeout(botBubbleTimer);
        botBubbleTimer = setTimeout(hideBotBubble, ms);
    }
    function hideBotBubble() {
        clearTimeout(botBubbleTimer);
        const el = $('bot-bubble');
        if (el) el.classList.remove('show');
    }

    /* ---------- Spielen-Übersicht: Bots, chess_joker, Coach, Lernen, Aufgaben, Online ---------- */
    const hub = { elo: null, color: 'w', tc: '' };
    function hubCardHtml(elo) {
        const joker = elo === JOKER_ELO;
        const face = joker ? '<img src="assets/chess-joker.svg" alt="">' : JokerBots.faceSvg(elo);
        const name = joker ? 'chess_joker' : JokerBots.name(elo);
        const rating = joker ? '∞' : elo;
        return `<button type="button" class="hub-bot${joker ? ' hub-bot-joker' : ''}${hub.elo === elo ? ' sel' : ''}" data-elo="${elo}">`
            + `<span class="hub-bot-face">${face}</span><span class="hub-bot-name">${name}</span><span class="hub-bot-elo">${rating}</span></button>`;
    }
    function renderHub() {
        if (!window.JokerBots) return;
        $('hub-bots').innerHTML = BOT_CHOICES.map(hubCardHtml).join('');
        const elo = hub.elo;
        let face, name, tag, quote;
        if (elo === JOKER_ELO) {
            face = '<img src="assets/chess-joker.svg" alt="">';
            name = 'chess_joker';
            tag = t('joker.intro');
            quote = t('joker.hello');
        } else {
            face = JokerBots.faceSvg(elo);
            name = `${JokerBots.name(elo)} · ${elo} Elo`;
            tag = JokerBots.say(elo, 'tag', I18N.getLanguage());
            quote = JokerBots.get(elo)[I18N.getLanguage().startsWith('da') ? 'da' : I18N.getLanguage().startsWith('en') ? 'en' : 'de'].hello;
        }
        const sel = $('hub-selected');
        sel.innerHTML = `<span class="hub-sel-face">${face}</span><span class="hub-sel-info"><span class="hub-sel-name"></span><span class="hub-sel-tag"></span><span class="hub-sel-quote"></span></span>`;
        sel.querySelector('.hub-sel-name').textContent = name;
        sel.querySelector('.hub-sel-tag').textContent = tag;
        sel.querySelector('.hub-sel-quote').textContent = `«${quote}»`;
        ['hub-color', 'hub-tc'].forEach(id => {
            const v = id === 'hub-color' ? hub.color : hub.tc;
            $(id).querySelectorAll('button').forEach(b => b.classList.toggle('on', b.dataset.v === v));
        });
    }
    function openPlayHub() {
        if (hub.elo === null) hub.elo = BOT_CHOICES.includes(botElo) ? botElo : BOT_ELOS[0];
        renderHub();
        $('play-hub').classList.remove('hidden');
        $('play-hub').querySelector('.hub-panel').scrollTop = 0;
    }
    function closePlayHub() { $('play-hub').classList.add('hidden'); }
    function hubStart() {
        closePlayHub();
        botElo = hub.elo;
        $('bot-elo').value = String(botElo);
        saveSettings();
        orientation = hub.color === 'r' ? (Math.random() < 0.5 ? 'w' : 'b') : hub.color;
        continueLearning();
        startNewBotGame(hub.tc || null);
        if (isJoker()) { updatePracticeText('fb.jokerHello'); jokerSay('joker.hello', 5000); }
    }
    function hubGo(where) {
        closePlayHub();
        if (where === 'coach') {
            coachOn = true;
            $('coach-on').checked = true;
            saveSettings();
            updateCoachHint();
            continueLearning();
            setCardTab('practice');
        } else if (where === 'openings' || where === 'gambits') {
            showView('trainer');
            goToMode(where);
        } else showView(where);
    }
    function initPlayHub() {
        $('hub-bots').addEventListener('click', e => {
            const b = e.target.closest('.hub-bot');
            if (!b) return;
            hub.elo = parseInt(b.dataset.elo, 10);
            renderHub();
        });
        $('hub-bots').addEventListener('dblclick', e => { if (e.target.closest('.hub-bot')) hubStart(); });
        $('hub-color').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { hub.color = b.dataset.v; renderHub(); } });
        $('hub-tc').addEventListener('click', e => { const b = e.target.closest('button'); if (b) { hub.tc = b.dataset.v; renderHub(); } });
    }
    function updateBotPickFace() {
        const el = $('bot-pick-face');
        if (!el || !window.JokerBots) return;
        el.innerHTML = isJoker() ? '<img src="assets/chess-joker.svg" alt="">' : JokerBots.faceSvg(botElo);
    }

    /* ---------- Kleine Symbole auf den Knöpfen (wie auf grossen Schachseiten) ---------- */
    const BUTTON_ICONS = {
        'start.btnOpenings': 'learn', 'start.btnGambits': 'gambit', 'start.btnPuzzles': 'puzzle', 'start.btnOnline': 'online',
        'start.play': 'play', 'joker.play': 'play', 'card.practiceNow': 'learn', 'card.watchVideo': 'video',
        'ctrl.back': 'back', 'ctrl.reset': 'reset', 'ctrl.flip': 'flip', 'ctrl.hint': 'hint', 'ctrl.continueBot': 'bot',
        'ctrl.clearMarks': 'trash', 'pr.newBotGame': 'plus', 'pr.again': 'reset', 'pr.takeBack': 'back',
        'pr.continueAnyway': 'play', 'tc.bullet': 'bullet', 'tc.blitz': 'blitz', 'tc.rapid': 'clock',
        'pz.hint': 'hint', 'pz.solution': 'eye', 'pz.retry': 'reset', 'pz.flip': 'flip', 'pz.next': 'next', 'pz.prev': 'back',
        'pz.nextLevel': 'next', 'pz.resetLevel': 'trash', 'res.newGame': 'plus', 'res.close': 'eye',
        'vid.load': 'video', 'vid.back': 'back', 'vid.next': 'next', 'tab.explain': 'learn', 'tab.practice': 'bot', 'tab.video': 'video',
        'on.resign': 'flag', 'on.offerDraw': 'handshake', 'on.myProfile': 'user', 'on.ranking': 'trophy', 'on.archive': 'list',
        'on.logout': 'logout', 'on.copy': 'copy', 'on.backLobby': 'back', 'on.profileBack': 'back', 'hub.allBots': 'bot',
        'lb.more': 'trophy', 'cc.no': 'back'
    };
    function initButtonIcons() {
        document.querySelectorAll('button[data-i18n], a[data-i18n]').forEach(el => {
            const ico = BUTTON_ICONS[el.dataset.i18n];
            if (ico && !el.dataset.ico) el.dataset.ico = ico;
        });
        const byId = { 'start-continue': 'learn', 'play-joker': 'play', 'test-skill': 'external' };
        Object.entries(byId).forEach(([id, ico]) => { const el = $(id); if (el) el.dataset.ico = ico; });
    }

    function hideBubble() {
        const bubble = $('joker-bubble');
        if (bubble) bubble.classList.remove('show');
        lastBubble = null;
    }

    /** Spruch von chess_joker passend zum eigenen Zug. */
    function jokerQuip(res) {
        const pick = (prefix, n) => `${prefix}${1 + Math.floor(Math.random() * n)}`;
        if (res.san.includes('+')) return pick('joker.check', 3);
        if (res.captured) return pick('joker.capture', 3);
        if (res.flags.includes('k') || res.flags.includes('q')) return 'joker.castle';
        return pick('joker.quiet', 4);
    }

    /** Startseite: «Play Joker» – neue Partie gegen chess_joker mit Weiss. */
    function playJoker() {
        botElo = JOKER_ELO;
        $('bot-elo').value = String(JOKER_ELO);
        saveSettings();
        orientation = 'w';
        continueLearning();
        startNewBotGame();
        updatePracticeText('fb.jokerHello');
        jokerSay('joker.hello', 5000);
    }

    /* ---------- Coach ---------- */

    /** Ab welchem Verlust (Centipawns) meldet sich der Coach? 100 Elo: nur grobe Fehler, 3000 Elo: auch Feinheiten. */
    function coachThreshold(elo) {
        return Math.round(350 - ((elo - 100) / 2900) * 320);   // 350 … 30
    }

    function coachDepth(elo) {
        return 6 + Math.round(((elo - 100) / 2900) * 8);          // 6 … 14 Halbzüge
    }

    function updateCoachHint() {
        const hint = $('coach-level-hint');
        if (!coachOn) {
            hint.textContent = t('coach.off');
            return;
        }
        hint.textContent = t('coach.on', { elo: coachElo, pawns: fmtPawns(coachThreshold(coachElo)), depth: coachDepth(coachElo) });
    }

    function classifyLoss(loss) {
        if (loss <= 15) return { label: 'badge.best', style: 'good' };
        if (loss <= 40) return { label: 'badge.excellent', style: 'good' };
        if (loss <= 80) return { label: 'badge.good', style: 'info' };
        if (loss <= 180) return { label: 'badge.inaccuracy', style: 'mistake' };
        if (loss <= 350) return { label: 'badge.mistake', style: 'mistake' };
        return { label: 'badge.blunder', style: 'mistake' };
    }

    const clampScore = s => Math.max(-2000, Math.min(2000, s));

    /**
     * Bewertet den gespielten Zug: Verlust in Centipawns gegenüber dem besten Zug.
     * Nutzt Stockfish; ohne Engine die eingebaute Bewertung.
     */
    async function analyseMove(fenBefore, playedSan) {
        const before = new Chess(fenBefore);
        const played = before.move(playedSan);
        const playedUci = played.from + played.to + (played.promotion || '');
        const fenAfter = before.fen();
        const opts = { options: [['UCI_LimitStrength', 'false'], ['Skill Level', 20]], go: `depth ${coachDepth(coachElo)}` };

        try {
            const r1 = await coachEngine.search(fenBefore, opts);
            if (!r1.bestmove || !r1.lines.length) throw new Error('keine Analyse');
            const best = clampScore(r1.lines[0].score);
            const bestSan = new Chess(fenBefore).move(uciToMove(r1.bestmove)).san;
            if (r1.bestmove === playedUci) return { loss: 0, bestSan, bestUci: r1.bestmove };

            let playedScore;
            if (before.in_checkmate()) playedScore = 2000;
            else if (before.game_over()) playedScore = 0;
            else {
                const r2 = await coachEngine.search(fenAfter, opts);
                playedScore = r2.lines.length ? -clampScore(r2.lines[0].score) : 0;
            }
            return { loss: Math.max(0, best - playedScore), bestSan, bestUci: r1.bestmove };
        } catch (e) {
            // Ersatz: eingebaute Bewertung (1 Halbzug Gegenantwort)
            const pos = new Chess(fenBefore);
            const color = pos.turn();
            let bestVal = -Infinity;
            let bestSan = null;
            let playedVal = -Infinity;
            for (const m of pos.moves()) {
                pos.move(m);
                const v = scoreAfterReply(pos, color);
                pos.undo();
                if (v > bestVal) { bestVal = v; bestSan = m; }
                if (m === playedSan) playedVal = v;
            }
            return { loss: Math.max(0, bestVal - playedVal), bestSan, bestUci: null };
        }
    }

    let lastAlert = null;
    function showCoachAlert(key, vars, onContinue) {
        coachPending = { onContinue };
        lastAlert = { key, vars };
        $('coach-alert-text').textContent = t(key, vars);
        $('coach-alert').classList.remove('hidden');
        updatePracticeText('fb.coachHasHint');
    }

    function hideCoachAlert() {
        coachPending = null;
        $('coach-alert').classList.add('hidden');
    }

    function coachContinue() {
        const pending = coachPending;
        hideCoachAlert();
        if (pending && pending.onContinue) pending.onContinue();
    }

    function coachTakeBack() {
        if (!coachPending) return;
        hideCoachAlert();
        gameToken++;
        busy = false;
        chess.undo();
        // Der Vorschlagspfeil (besserer Zug / Hauptlinie) bleibt nach dem Zurücknehmen sichtbar.
        syncLessonState();
        setMoveBadge('badge.takenBack', 'info');
        refreshBoardUi();
        updatePracticeText('fb.takenBackTurn');
    }

    /** Nach Zurücknehmen: Ist die Stellung wieder auf der Hauptlinie, geht es im Lernmodus weiter. */
    function syncLessonState() {
        if (!offBook) return;
        const hist = chess.history();
        const main = currentLesson.moves.map(m => m.san);
        if (hist.length <= main.length && hist.every((san, i) => san === main[i])) {
            offBook = false;
            isAiMode = false;
            stepIndex = hist.length;
            showLessonUi();
            updatePracticeProgress();
        }
    }

    /* ---------- Modi ---------- */

    function showLessonUi() {
        $('joker-badge').classList.add('hidden');
        setJokerState('hidden');
        modeTag = { key: 'pr.modeLearn' };
        $('practice-mode-tag').textContent = t('pr.modeLearn');
    }

    let modeTag = { key: 'pr.modeLearn' };
    /** Modus-Anzeige im Bot-Spiel; key optional (z. B. 'pr.modeOffBook'). */
    function showBotUi(key) {
        modeTag = key ? { key } : clock
            ? { key: 'pr.modeTimed', vars: { bot: () => botName(botElo), tc: () => t('tc.' + clock.tc) } }
            : { key: 'pr.modeBot', vars: { bot: () => botName(botElo) } };
        $('joker-badge').classList.toggle('hidden', !isJoker());
        if (!isJoker()) setJokerState('hidden');
        $('practice-mode-tag').textContent = t(modeTag.key, modeTag.vars);
        $('practice-progress').textContent = t(offBook ? 'pr.ownLine' : 'pr.free');
    }

    function resetLessonBoard() {
        clearPending();
        clearClock();
        ratedGame = false;
        hideResult();
        isAiMode = false;
        offBook = false;
        playerColor = currentLesson.color;
        orientation = currentLesson.color;
        chess.reset();
        stepIndex = 0;
        selectedSquare = null;
        legalTargets = [];
        hintMove = null;

        $('practice-complete-box').classList.add('hidden');
        clearUserAnnotations();
        showLessonUi();
        setMoveBadge('badge.book', 'good');
        refreshBoardUi();
        updatePracticeProgress();

        if (playerColor === 'b') {
            updatePracticeText('fb.oppFirst');
            pendingTimer = setTimeout(playOpponentStep, OPPONENT_DELAY_MS);
        } else {
            updatePracticeText('fb.firstMove');
        }
    }

    /** Lässt den Gegner ziehen, falls er am Zug ist (Lernmodus: Buchzug, sonst Bot). */
    function scheduleOpponentIfNeeded() {
        if (pendingTimer || busy || coachPending || chess.game_over()) return;
        if (chess.turn() === playerColor) return;
        if (isAiMode) {
            botTurn();
            return;
        }
        if (stepIndex >= currentLesson.moves.length) return;
        pendingTimer = setTimeout(playOpponentStep, OPPONENT_DELAY_MS);
    }

    function playOpponentStep() {
        pendingTimer = null;
        if (isAiMode || stepIndex >= currentLesson.moves.length) return;
        if (chess.turn() === playerColor) return;
        const moveItem = currentLesson.moves[stepIndex];
        const res = chess.move(moveItem.san);
        if (!res) return;
        hintMove = null;
        playTone(res.captured ? 'capture' : 'move');
        stepIndex++;
        setBookBadge(moveItem);
        refreshBoardUi();
        updatePracticeProgress();

        const lesson = currentLesson;
        const idx = stepIndex - 1;
        if (stepIndex >= lesson.moves.length) completeLesson();
        else updatePracticeText('fb.yourTurnNote', { note: () => noteOf(lesson, idx) });
    }

    function completeLesson() {
        playTone('done');
        learnedSet.add(currentLesson.id);
        saveLearned();
        updateProgress();
        renderLessonSelector();
        setMoveBadge('badge.lineDone', 'good');
        updatePracticeText('fb.lineDone');
        $('practice-complete-box').classList.remove('hidden');
        if (currentLesson.type === 'gambit') setTimeout(openRealGameModal, 900);
    }

    /* ---------- Nach gelerntem Gambit: echte Partie auf chess.com? ---------- */
    function openRealGameModal() {
        $('realgame-text').textContent = t('cc.modalText', { name: lx(currentLesson, 'name') });
        $('realgame-modal').classList.remove('hidden');
    }
    /** Ja → chess.com öffnet sich (Link, neuer Tab); Nein → zurück zur Startseite. */
    function realGameAnswer(yes) {
        $('realgame-modal').classList.add('hidden');
        if (!yes) showView('start');
    }
    window.realGameAnswer = realGameAnswer;

    /** Ab der aktuellen Stellung gegen den gewählten Bot weiterspielen. */
    function startAiContinuation() {
        clearPending();
        clearClock();
        ratedGame = false;
        isAiMode = true;
        setCardTab('practice');
        $('practice-complete-box').classList.add('hidden');
        showBotUi();
        setMoveBadge('badge.free', 'info');
        hintMove = null;
        renderBoard();
        updateTurnLabels();
        watchEngine(botEngine);

        if (checkEnd()) return;
        if (chess.turn() !== playerColor) botTurn();
        else updatePracticeText('fb.nowVsBot', { bot: botName(botElo) });
    }

    /** Neue Partie ab Grundstellung; du spielst die Farbe, die unten steht. */
    function startNewBotGame(tc = null) {
        clearPending();
        clearClock();
        hideResult();
        ratedGame = false;   // Partien gegen Bots sind nie gewertet – Elo gibt es nur online
        chess.reset();
        isAiMode = true;
        offBook = false;
        stepIndex = 0;
        playerColor = orientation;
        selectedSquare = null;
        legalTargets = [];
        hintMove = null;
        clearUserAnnotations();
        setCardTab('practice');
        $('practice-complete-box').classList.add('hidden');
        clockTcForRematch = TIME_CONTROLS[tc] ? tc : null;
        if (TIME_CONTROLS[tc]) startClock(tc);
        showBotUi();
        setMoveBadge('badge.newGame', 'info');
        refreshBoardUi();
        watchEngine(botEngine);
        if (isJoker()) setJokerState(playerColor === 'b' ? 'thinking' : 'juggling');
        else botSay('hello', 5000);
        if (playerColor === 'b') botTurn();
        else updatePracticeText('fb.newGame', { bot: botName(botElo), color: () => t('color.w') });
    }

    /* ========================================================================
     * 7. BRETT, EINGABE, TIPP & ZURÜCK
     * ===================================================================== */
    /** Darf der Lernende gerade eine Figur dieser Farbe bewegen? */
    function canPlayerMove(pieceColor) {
        if (chess.game_over() || pendingTimer || busy || coachPending) return false;
        if (clock && clock.flagged) return false;
        if (chess.turn() !== playerColor) return false;
        if (pieceColor && pieceColor !== playerColor) return false;
        if (!isAiMode && stepIndex >= currentLesson.moves.length) return false;
        return true;
    }

    function renderBoard() {
        const grid = $('chess-grid');
        grid.innerHTML = '';

        const matrix = premoves.length ? JokerPremove.applyAll(chess.board(), premoves) : chess.board();
        const hist = chess.history({ verbose: true });
        const last = hist.length ? hist[hist.length - 1] : null;
        const inCheck = chess.in_check();
        const turn = chess.turn();

        const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
        const ranks = ['8', '7', '6', '5', '4', '3', '2', '1'];
        const dispRanks = orientation === 'w' ? ranks : [...ranks].reverse();
        const dispFiles = orientation === 'w' ? files : [...files].reverse();
        // Rochade auch per Klick/Ziehen auf den eigenen Turm: Turmfelder mitmarkieren.
        const castleRookSquares = new Set(legalTargets
            .filter(m => m.flags.includes('k') || m.flags.includes('q'))
            .map(m => (m.flags.includes('k') ? 'h' : 'a') + m.from[1]));

        dispRanks.forEach((r, rIdx) => {
            dispFiles.forEach((f, fIdx) => {
                const sq = f + r;
                const row = 8 - parseInt(r, 10);
                const col = files.indexOf(f);
                const light = (row + col) % 2 === 0;

                const cell = document.createElement('div');
                cell.className = `sq ${light ? 'light' : 'dark'}`;
                cell.dataset.square = sq;

                if (selectedSquare === sq || pmSelected === sq) cell.classList.add('selected');
                if (premoves.some(pm => pm.from === sq || pm.to === sq)) cell.classList.add('premove');
                if (last && (last.from === sq || last.to === sq)) cell.classList.add('last-move');

                const piece = matrix[row][col];
                if (piece && piece.type === 'k' && piece.color === turn && inCheck) cell.classList.add('in-check');

                if (fIdx === 0) {
                    const rLabel = document.createElement('span');
                    rLabel.className = 'coord-rank';
                    rLabel.textContent = r;
                    cell.appendChild(rLabel);
                }
                if (rIdx === 7) {
                    const fLabel = document.createElement('span');
                    fLabel.className = 'coord-file';
                    fLabel.textContent = f;
                    cell.appendChild(fLabel);
                }

                const legal = legalTargets.find(m => m.to === sq) ||
                    (castleRookSquares.has(sq) ? { flags: '' } : null) ||
                    (pmTargets.includes(sq) ? { flags: '' } : null);
                if (legal) {
                    const marker = document.createElement('div');
                    marker.className = piece || legal.flags.includes('e') ? 'legal-ring' : 'legal-dot';
                    cell.appendChild(marker);
                }

                if (piece) {
                    const pEl = document.createElement('div');
                    pEl.className = `piece-img piece-${piece.color}`;
                    pEl.innerHTML = pieceSvg(piece.color, piece.type);
                    pEl.draggable = !drawMode;
                    pEl.addEventListener('dragstart', e => {
                        if (!drawMode && premoveActive() && piece.color === playerColor) {
                            e.dataTransfer.setData('text/plain', sq);
                            setTimeout(() => { pmSelect(sq); }, 0);
                            return;
                        }
                        if (drawMode || !canPlayerMove(piece.color)) {
                            e.preventDefault();
                            return;
                        }
                        e.dataTransfer.setData('text/plain', sq);
                        e.dataTransfer.effectAllowed = 'move';
                        // Neu zeichnen erst nach Drag-Start, sonst bricht der Browser das Ziehen ab.
                        setTimeout(() => chooseSquare(sq, true), 0);
                    });
                    cell.appendChild(pEl);
                }

                cell.addEventListener('dragover', e => e.preventDefault());
                cell.addEventListener('drop', e => {
                    e.preventDefault();
                    const fromSq = e.dataTransfer.getData('text/plain');
                    if (fromSq && fromSq !== sq && premoveActive()) { pmTarget(sq); return; }
                    const p = fromSq ? chess.get(fromSq) : null;
                    if (fromSq && fromSq !== sq && p && canPlayerMove(p.color)) tryMove(fromSq, castleTarget(fromSq, sq) || sq);
                });
                cell.addEventListener('click', () => onSquareClick(sq));
                grid.appendChild(cell);
            });
        });
        renderAnnotations();
        renderCastleRights();
    }

    /** König auf eigenen Turm geklickt/gezogen → passendes Rochade-Zielfeld (g- bzw. c-Linie). */
    function castleTarget(from, to) {
        const king = chess.get(from);
        const rook = chess.get(to);
        if (!king || !rook || king.type !== 'k' || rook.type !== 'r' || king.color !== rook.color) return null;
        const flag = to[0] === 'h' ? 'k' : to[0] === 'a' ? 'q' : null;
        if (!flag) return null;
        const m = chess.moves({ square: from, verbose: true }).find(x => x.flags.includes(flag));
        return m ? m.to : null;
    }

    function renderCastleRights() {
        const field = chess.fen().split(' ')[2];
        const side = (k, q) => {
            const r = [];
            if (field.includes(k)) r.push(t('board.castleShort'));
            if (field.includes(q)) r.push(t('board.castleLong'));
            return r.length ? r.join(' + ') : '–';
        };
        $('castle-rights').textContent = t('board.castle', { w: side('K', 'Q'), b: side('k', 'q') });
    }

    /* ---------- Markierungen & Pfeile (Zug-Vorauswahl) ---------- */
    // Eigene Umsetzung (SVG-Overlay), keine fremde Brett-Bibliothek.
    const ANNO_COLORS = { violet: '#7c3aed', blue: '#2563eb', amber: '#d97706' };
    const SUGGEST_COLOR = '#06b6d4';   // Vorschläge von Coach, Tipp und Hauptlinie
    let userArrows = [];               // { from, to, color }
    let userMarks = [];                // { sq, color }
    let drawMode = false;
    let drawColor = 'violet';
    let annoStart = null;

    /** Mittelpunkt eines Feldes im 8×8-Koordinatensystem des Overlays (berücksichtigt Brettdrehung). */
    function squareXY(sq) {
        const f = sq.charCodeAt(0) - 97;
        const r = parseInt(sq[1], 10);
        const col = orientation === 'w' ? f : 7 - f;
        const row = orientation === 'w' ? 8 - r : r - 1;
        return [col + 0.5, row + 0.5];
    }

    function squareFromPoint(clientX, clientY) {
        const rect = $('chess-grid').getBoundingClientRect();
        const col = Math.floor(((clientX - rect.left) / rect.width) * 8);
        const row = Math.floor(((clientY - rect.top) / rect.height) * 8);
        if (col < 0 || col > 7 || row < 0 || row > 7) return null;
        const f = orientation === 'w' ? col : 7 - col;
        const r = orientation === 'w' ? 8 - row : row + 1;
        return String.fromCharCode(97 + f) + r;
    }

    /** Punkte eines Pfeils; Springerzüge als L (erst die lange, dann die kurze Strecke). */
    function arrowPoints(from, to) {
        const [x0, y0] = squareXY(from);
        const [x1, y1] = squareXY(to);
        const dx = Math.abs(x1 - x0);
        const dy = Math.abs(y1 - y0);
        const pts = [[x0, y0]];
        if ((dx === 1 && dy === 2) || (dx === 2 && dy === 1)) {
            pts.push(dy === 2 ? [x0, y1] : [x1, y0]);
        }
        pts.push([x1, y1]);
        // Anfang leicht vom Figurenzentrum weg, Ende kurz vor der Feldmitte (Spitze ragt hinein).
        const shift = (a, b, d) => {
            const len = Math.hypot(b[0] - a[0], b[1] - a[1]) || 1;
            return [a[0] + ((b[0] - a[0]) / len) * d, a[1] + ((b[1] - a[1]) / len) * d];
        };
        pts[0] = shift(pts[0], pts[1], 0.28);
        const n = pts.length - 1;
        pts[n] = shift(pts[n], pts[n - 1], 0.3);
        return pts.map(p => p.map(v => v.toFixed(3)).join(',')).join(' ');
    }

    function renderAnnotations() {
        const svg = $('board-annotations');
        if (!svg) return;
        const colors = { ...ANNO_COLORS, suggest: SUGGEST_COLOR };
        let out = '<defs>';
        Object.entries(colors).forEach(([name, c]) => {
            out += `<marker id="anno-head-${name}" viewBox="0 0 10 10" refX="2" refY="5" markerWidth="3.2" markerHeight="3.2" orient="auto-start-reverse">` +
                `<path d="M0,0 L10,5 L0,10 L2.5,5 z" fill="${c}"/></marker>`;
        });
        out += '</defs>';

        userMarks.forEach(m => {
            const [cx, cy] = squareXY(m.sq);
            const c = ANNO_COLORS[m.color];
            out += `<rect x="${cx - 0.44}" y="${cy - 0.44}" width="0.88" height="0.88" rx="0.16" fill="${c}" fill-opacity="0.28" stroke="${c}" stroke-width="0.07" stroke-opacity="0.9"/>`;
        });

        const drawArrow = (a, colorName, dashed) => {
            const c = colors[colorName];
            out += `<polyline points="${arrowPoints(a.from, a.to)}" fill="none" stroke="${c}" stroke-width="0.15" ` +
                `stroke-linecap="round" stroke-linejoin="round" stroke-opacity="0.88"${dashed ? ' stroke-dasharray="0.3 0.17"' : ''} ` +
                `marker-end="url(#anno-head-${colorName})"/>`;
        };
        userArrows.forEach(a => drawArrow(a, a.color, false));
        if (hintMove) drawArrow(hintMove, 'suggest', true);
        svg.innerHTML = out;
    }

    function toggleArrow(from, to, color) {
        const i = userArrows.findIndex(a => a.from === from && a.to === to);
        if (i >= 0 && userArrows[i].color === color) userArrows.splice(i, 1);
        else if (i >= 0) userArrows[i].color = color;
        else userArrows.push({ from, to, color });
    }

    function toggleMark(sq, color) {
        const i = userMarks.findIndex(m => m.sq === sq);
        if (i >= 0 && userMarks[i].color === color) userMarks.splice(i, 1);
        else if (i >= 0) userMarks[i].color = color;
        else userMarks.push({ sq, color });
    }

    function clearUserAnnotations() {
        userArrows = [];
        userMarks = [];
    }

    function clearAnnotations() {
        clearUserAnnotations();
        hintMove = null;
        renderAnnotations();
    }

    function setDrawColor(color) {
        drawColor = color;
        document.querySelectorAll('.anno-swatch').forEach(b => {
            b.setAttribute('role', 'radio');
            b.setAttribute('aria-checked', String(b.dataset.color === color));
        });
    }

    function toggleDrawMode() {
        drawMode = !drawMode;
        $('btn-draw').setAttribute('aria-pressed', String(drawMode));
        $('btn-draw').classList.toggle('bg-[#7c3aed]', drawMode);
        $('board-box').classList.toggle('draw-mode', drawMode);
        selectedSquare = null;
        legalTargets = [];
        renderBoard();
    }

    function annoColorFromEvent(e) {
        if (e.shiftKey) return 'blue';
        if (e.altKey) return 'amber';
        return drawColor;
    }

    function initAnnotationInput() {
        const box = $('board-box');
        box.addEventListener('contextmenu', e => e.preventDefault());
        box.addEventListener('pointerdown', e => {
            if (e.target.closest('#promo-modal')) return;
            const sq = squareFromPoint(e.clientX, e.clientY);
            if (!sq) return;
            if (e.button === 2 && (premoves.length || pmSelected)) {   // wie chess.com: Rechtsklick löscht Vorzüge
                clearPremoves();
                e.preventDefault();
                return;
            }
            if (e.button === 2 || (drawMode && e.button === 0)) {
                annoStart = { sq, color: annoColorFromEvent(e) };
                e.preventDefault();
                return;
            }
            // Normaler Linksklick räumt eigene Markierungen weg (Vorschläge bleiben stehen).
            if (e.button === 0 && (userArrows.length || userMarks.length)) {
                clearUserAnnotations();
                renderAnnotations();
            }
        });
        window.addEventListener('pointerup', e => {
            if (!annoStart) return;
            const end = squareFromPoint(e.clientX, e.clientY) || annoStart.sq;
            if (end === annoStart.sq) toggleMark(end, annoStart.color);
            else toggleArrow(annoStart.sq, end, annoStart.color);
            annoStart = null;
            renderAnnotations();
        });
        window.addEventListener('pointercancel', () => { annoStart = null; });
        document.querySelectorAll('.anno-swatch').forEach(b => b.addEventListener('click', () => setDrawColor(b.dataset.color)));
        setDrawColor(drawColor);
    }

    /** Pfeil für einen Zug in SAN aus einer Stellung (für Coach- und Hauptlinien-Vorschläge). */
    function moveArrowFromSan(fen, san) {
        try {
            const m = new Chess(fen).move(san);
            return m ? { from: m.from, to: m.to } : null;
        } catch (e) {
            return null;
        }
    }

    function onSquareClick(sq) {
        if (!drawMode && premoveActive()) { premoveClick(sq); return; }
        if (drawMode || !canPlayerMove()) return;
        if (selectedSquare && legalTargets.some(m => m.to === sq)) {
            tryMove(selectedSquare, sq);
            return;
        }
        const castleTo = selectedSquare && castleTarget(selectedSquare, sq);
        if (castleTo) {
            tryMove(selectedSquare, castleTo);
            return;
        }
        chooseSquare(sq, false);
    }

    function chooseSquare(sq, fromDrag) {
        const p = chess.get(sq);
        if (!p || !canPlayerMove(p.color)) {
            selectedSquare = null;
            legalTargets = [];
            renderBoard();
            return;
        }
        if (!fromDrag && selectedSquare === sq) {
            selectedSquare = null;
            legalTargets = [];
        } else {
            selectedSquare = sq;
            legalTargets = chess.moves({ square: sq, verbose: true });
        }
        renderBoard();
    }

    /**
     * Coach-Bewertung: vergleicht den gespielten Zug mit dem besten Zug der Stellung.
     * Jeder Kandidat wird mit der besten Antwort des Gegners (1 Halbzug) bewertet –
     * so werden auch hängende Figuren erkannt, nicht nur sofortiger Materialverlust.
     */
    function scoreAfterReply(pos, color) {
        const sign = color === 'w' ? 1 : -1;
        const replies = pos.moves();
        if (!replies.length) return pos.in_check() ? MATE_SCORE : 0; // Matt gesetzt bzw. Patt
        let worst = Infinity;
        for (const reply of replies) {
            pos.move(reply);
            worst = Math.min(worst, sign * materialScore(pos));
            pos.undo();
        }
        return worst;
    }

    function tryMove(from, to, promo = null) {
        const piece = chess.get(from);
        const needsPromo = piece && piece.type === 'p' &&
            ((piece.color === 'w' && to[1] === '8') || (piece.color === 'b' && to[1] === '1'));

        if (needsPromo && !promo) {
            const promos = chess.moves({ square: from, verbose: true }).filter(m => m.to === to);
            if (promos.length > 0) {
                showPromotionModal(from, to, piece.color);
                return;
            }
        }

        // Zug zuerst auf Legalität prüfen (ohne den Zustand zu verändern).
        const candidate = chess.moves({ square: from, verbose: true })
            .find(m => m.to === to && (!m.promotion || m.promotion === (promo || 'q')));
        selectedSquare = null;
        legalTargets = [];

        if (!candidate) {
            renderBoard();
            return;
        }

        const fenBefore = chess.fen();
        clearUserAnnotations();   // Planung ist mit dem gespielten Zug erledigt

        if (!isAiMode) {
            const expected = currentLesson.moves[stepIndex];
            if (!expected) {
                renderBoard();
                return;
            }

            if (candidate.san === expected.san) {
                const moveObj = chess.move(candidate.san);
                hintMove = null;
                playTone(moveObj.captured ? 'capture' : 'move');
                stepIndex++;
                setBookBadge(expected);
                refreshBoardUi();
                updatePracticeProgress();
                if (stepIndex >= currentLesson.moves.length) {
                    completeLesson();
                } else {
                    const lesson = currentLesson;
                    const idx = stepIndex - 1;
                    updatePracticeText('fb.oppReplies', { note: () => noteOf(lesson, idx) });
                    pendingTimer = setTimeout(playOpponentStep, OPPONENT_DELAY_MS);
                }
                return;
            }

            // Abweichung: Der Zug wird gespielt – der Coach erinnert nur an die Hauptlinie.
            const moveObj = chess.move(candidate.san);
            hintMove = null;
            playTone(moveObj.captured ? 'capture' : 'move');
            offBook = true;
            isAiMode = true;
            showBotUi('pr.modeOffBook');
            setMoveBadge('badge.notMain', 'mistake');
            refreshBoardUi();
            if (checkEnd()) return;
            remindMainLine(fenBefore, moveObj, expected);
            return;
        }

        // Freies Spiel gegen Bot
        const moveObj = chess.move(candidate.san);
        hintMove = null;
        playTone(moveObj.captured ? 'capture' : 'move');
        refreshBoardUi();
        if (checkEnd()) return;
        reviewMoveThenBot(fenBefore, moveObj);
    }

    /** Lernmodus: Erinnerung an die Hauptlinie (plus Engine-Einschätzung, falls Coach aktiv). */
    async function remindMainLine(fenBefore, moveObj, expected) {
        hintMove = moveArrowFromSan(fenBefore, expected.san);
        renderAnnotations();
        const lesson = currentLesson;
        const idx = lesson.moves.indexOf(expected);
        const moveFn = () => toDeSan(expected.san);
        const noteFn = () => noteOf(lesson, idx).replace(/[.!]\s*$/, '');
        if (!coachOn) {
            updatePracticeText('fb.offBookNoCoach', { move: moveFn, bot: botName(botElo) });
            watchEngine(botEngine);
            botTurn();
            return;
        }
        const token = gameToken;
        busy = true;
        updatePracticeText('fb.coachChecking');
        watchEngine(coachEngine);
        const res = await analyseMove(fenBefore, moveObj.san);
        if (token !== gameToken) return;
        busy = false;
        let verdict = () => '';
        if (res) {
            const loss = res.loss;
            verdict = loss < coachThreshold(coachElo)
                ? () => t('fb.verdictOk')
                : () => t('fb.verdictBad', { loss: fmtPawns(loss) });
        }
        showCoachAlert('fb.remind', { move: moveFn, note: noteFn, verdict, bot: botName(botElo) },
            () => { watchEngine(botEngine); botTurn(); });
    }

    /** Bot-Modus: Coach prüft den Zug; bei einem Fehler erinnert er, ansonsten zieht der Bot. */
    async function reviewMoveThenBot(fenBefore, moveObj) {
        if (!coachOn || clock) {   // Auf Zeit: kein Coach (die Uhr würde weiterlaufen)
            setMoveBadge('badge.played', 'info');
            botTurn();
            return;
        }
        const token = gameToken;
        busy = true;
        updatePracticeText('fb.coachChecking');
        watchEngine(coachEngine);
        const res = await analyseMove(fenBefore, moveObj.san);
        if (token !== gameToken) return;
        busy = false;
        const verdict = classifyLoss(res.loss);
        const warn = res.loss >= coachThreshold(coachElo) && res.bestSan && res.bestSan !== moveObj.san;
        // Meldet sich der Coach, zeigt das Badge mindestens „Ungenauigkeit“ (sonst widersprüchlich).
        if (warn && verdict.style !== 'mistake') setMoveBadge('badge.inaccuracy', 'mistake');
        else setMoveBadge(verdict.label, verdict.style);
        if (warn) {
            hintMove = moveArrowFromSan(fenBefore, res.bestSan);
            renderAnnotations();
            const playedSan = moveObj.san;
            const bestSan = res.bestSan;
            const loss = res.loss;
            showCoachAlert('fb.warn',
                { move: () => toDeSan(playedSan), best: () => toDeSan(bestSan), loss: () => fmtPawns(loss) },
                () => botTurn());
            return;
        }
        botTurn();
    }

    function showPromotionModal(from, to, color) {
        const modal = $('promo-modal');
        const opts = $('promo-options');
        opts.innerHTML = '';
        const names = { q: t('piece.q'), r: t('piece.r'), b: t('piece.b'), n: t('piece.n') };
        ['q', 'r', 'b', 'n'].forEach(t => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.title = names[t];
            btn.setAttribute('aria-label', names[t]);
            btn.className = 'w-12 h-12 rounded bg-ui-800 hover:bg-accent p-1 transition';
            btn.classList.add(`piece-${color}`);
            btn.innerHTML = pieceSvg(color, t);
            btn.onclick = () => {
                modal.classList.add('hidden');
                tryMove(from, to, t);
            };
            opts.appendChild(btn);
        });
        modal.classList.remove('hidden');
    }

    async function showHint() {
        if (!canPlayerMove()) return;
        if (!isAiMode) {
            const expected = currentLesson.moves[stepIndex];
            if (!expected) return;
            const match = chess.moves({ verbose: true }).find(m => m.san === expected.san);
            if (match) {
                hintMove = { from: match.from, to: match.to };
                setMoveBadge('badge.hint', 'info');
                renderBoard();
                const san = expected.san;
                updatePracticeText('fb.hintLesson', { from: match.from, to: match.to, move: () => toDeSan(san) });
            }
            return;
        }
        // Bot-Modus: Coach-Engine schlägt den besten Zug vor.
        const token = gameToken;
        busy = true;
        updatePracticeText('fb.hintSearching');
        watchEngine(coachEngine);
        let move = null;
        try {
            const res = await coachEngine.search(chess.fen(), {
                options: [['UCI_LimitStrength', 'false'], ['Skill Level', 20]],
                go: `depth ${coachDepth(coachElo)}`
            });
            if (res.bestmove) move = uciToMove(res.bestmove);
        } catch (e) {
            const san = pickAiMove(2);
            const v = san && chess.moves({ verbose: true }).find(m => m.san === san);
            if (v) move = { from: v.from, to: v.to };
        }
        if (token !== gameToken) return;
        busy = false;
        if (!move) return;
        const v = chess.moves({ verbose: true }).find(m => m.from === move.from && m.to === move.to);
        hintMove = { from: move.from, to: move.to };
        setMoveBadge('badge.hint', 'info');
        renderBoard();
        const hintSan = v ? v.san : null;
        updatePracticeText('fb.hintCoach', { move: () => (hintSan ? toDeSan(hintSan) : `${move.from}-${move.to}`), from: move.from, to: move.to });
    }

    function undoLastMove() {
        if (clock) { updatePracticeText('fb.noUndoTimed'); return; }
        if (ratedGame && chess.history().length) ratedGame = false;   // Zurücknehmen = ungewertet
        clearPending();
        hintMove = null;
        selectedSquare = null;
        legalTargets = [];

        if (chess.history().length === 0) return;

        // Mindestens einen Halbzug zurück, dann so weit, bis der Lernende wieder am Zug ist.
        do {
            chess.undo();
        } while (chess.history().length > 0 && chess.turn() !== playerColor);

        if (isAiMode) {
            syncLessonState();
        } else {
            stepIndex = chess.history().length;
        }
        if (!isAiMode) {
            $('practice-complete-box').classList.add('hidden');
            updatePracticeProgress();
            setMoveBadge('badge.book', 'good');
        }
        updatePracticeText('fb.takenBack');
        refreshBoardUi();
        // Beim Schwarz-Training steht nach dem Zurücknehmen evtl. wieder Weiss am Zug.
        scheduleOpponentIfNeeded();
    }

    function flipBoard() {
        orientation = orientation === 'w' ? 'b' : 'w';
        renderClocks();
        updateTurnLabels();
        renderBoard();
        renderVideoBoard();
    }

    function updateTurnLabels() {
        $('turn-label').textContent = t(chess.turn() === 'w' ? 'board.turn.w' : 'board.turn.b');
        const you = t(playerColor === 'w' ? 'color.w' : 'color.b');
        const opp = t(playerColor === 'w' ? 'color.b' : 'color.w');
        // Unten steht immer die Seite, aus deren Sicht das Brett gezeigt wird.
        const bottomIsPlayer = orientation === playerColor;
        const youTxt = t('board.you', { color: you });
        const oppTxt = isAiMode ? `${botName(botElo)} · ${opp}` : t('board.opponent', { color: opp });
        $('player-label').textContent = bottomIsPlayer ? youTxt : oppTxt;
        $('opponent-label').textContent = bottomIsPlayer ? oppTxt : youTxt;
        // Avatare in den Spielerleisten (Figur in der jeweiligen Farbe, chess_joker mit Narrenkappe)
        const bottomColor = orientation, topColor = orientation === 'w' ? 'b' : 'w';
        const setAv = (id, color, isOpp) => {
            const el = $(id);
            if (!el) return;
            const joker = isOpp && isAiMode && isJoker();
            el.dataset.color = color;
            el.classList.toggle('pbar-joker', joker);
            const face = isOpp && isAiMode && !joker && window.JokerBots ? JokerBots.faceSvg(botElo) : '';
            el.classList.toggle('pbar-face', !!face);
            el.innerHTML = joker ? '<img src="assets/chess-joker.svg" alt="">' : face || pieceSvg(color, 'k');
        };
        setAv('avatar-bottom', bottomColor, !bottomIsPlayer);
        setAv('avatar-top', topColor, bottomIsPlayer);
    }

    function renderNotation() {
        const box = $('practice-notation');
        const hist = chess.history();
        if (!hist.length) {
            box.textContent = t('pr.noMoves');
            return;
        }
        // Zugliste wie auf grossen Schachseiten: Nummer | Weiss | Schwarz, letzter Zug hervorgehoben
        const last = hist.length - 1;
        const cell = i => i < hist.length
            ? `<span class="ml-move${i === last ? ' ml-last' : ''}">${toDeSan(hist[i])}</span>` : '<span></span>';
        let html = '';
        for (let i = 0; i < hist.length; i += 2) {
            html += `<div class="ml-row"><span class="ml-num">${i / 2 + 1}.</span>${cell(i)}${cell(i + 1)}</div>`;
        }
        box.innerHTML = html;
        box.scrollTop = box.scrollHeight;
    }

    /* ========================================================================
     * 8. BEWERTUNG & KI (MINIMAX + ALPHA-BETA)
     * ===================================================================== */
    
    /*
     * Figuren-Feld-Tabellen (vereinfachte Bewertungsfunktion nach T. Michniewski),
     * aus Sicht von Weiß, Zeile 0 = 8. Reihe. Für Schwarz wird die Tabelle gespiegelt.
     */
    const PST = {
        p: [0, 0, 0, 0, 0, 0, 0, 0, 50, 50, 50, 50, 50, 50, 50, 50, 10, 10, 20, 30, 30, 20, 10, 10, 5, 5, 10, 25, 25, 10, 5, 5,
            0, 0, 0, 20, 20, 0, 0, 0, 5, -5, -10, 0, 0, -10, -5, 5, 5, 10, 10, -20, -20, 10, 10, 5, 0, 0, 0, 0, 0, 0, 0, 0],
        n: [-50, -40, -30, -30, -30, -30, -40, -50, -40, -20, 0, 0, 0, 0, -20, -40, -30, 0, 10, 15, 15, 10, 0, -30, -30, 5, 15, 20, 20, 15, 5, -30,
            -30, 0, 15, 20, 20, 15, 0, -30, -30, 5, 10, 15, 15, 10, 5, -30, -40, -20, 0, 5, 5, 0, -20, -40, -50, -40, -30, -30, -30, -30, -40, -50],
        b: [-20, -10, -10, -10, -10, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 10, 10, 5, 0, -10, -10, 5, 5, 10, 10, 5, 5, -10,
            -10, 0, 10, 10, 10, 10, 0, -10, -10, 10, 10, 10, 10, 10, 10, -10, -10, 5, 0, 0, 0, 0, 5, -10, -20, -10, -10, -10, -10, -10, -10, -20],
        r: [0, 0, 0, 0, 0, 0, 0, 0, 5, 10, 10, 10, 10, 10, 10, 5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5,
            -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, 0, 0, 0, 5, 5, 0, 0, 0],
        q: [-20, -10, -10, -5, -5, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 5, 5, 5, 0, -10, -5, 0, 5, 5, 5, 5, 0, -5,
            0, 0, 5, 5, 5, 5, 0, -5, -10, 5, 5, 5, 5, 5, 0, -10, -10, 0, 5, 0, 0, 0, 0, -10, -20, -10, -10, -5, -5, -10, -10, -20],
        k: [-30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30,
            -20, -30, -30, -40, -40, -30, -30, -20, -10, -20, -20, -20, -20, -20, -20, -10, 20, 20, 0, 0, 0, 0, 20, 20, 20, 30, 10, 0, 0, 10, 30, 20]
    };

    /** Material + Figurenstellung in Centipawns aus Sicht von Weiß (schnell, für die Suche). */
    function materialScore(pos) {
        let score = 0;
        const b = pos.board();
        for (let r = 0; r < 8; r++) {
            for (let c = 0; c < 8; c++) {
                const p = b[r][c];
                if (!p) continue;
                if (p.color === 'w') score += PIECE_VALUES[p.type] + PST[p.type][r * 8 + c];
                else score -= PIECE_VALUES[p.type] + PST[p.type][(7 - r) * 8 + c];
            }
        }
        return score;
    }

    /** Vollständige Bewertung inkl. Matt/Remis (für Anzeige – nicht in der Suche verwenden). */
    function evaluateBoard(pos) {
        if (pos.in_checkmate()) return pos.turn() === 'w' ? -MATE_SCORE : MATE_SCORE;
        if (pos.in_draw()) return 0;
        return materialScore(pos);
    }

    /** Schlagzüge zuerst – verbessert das Alpha-Beta-Abschneiden deutlich. */
    function orderedMoves(pos) {
        const moves = pos.moves();
        return moves.filter(m => m.includes('x')).concat(moves.filter(m => !m.includes('x')));
    }

    function updateAdvantageBar() {
        const cp = evaluateBoard(chess);
        const bar = $('adv-white');
        if (Math.abs(cp) >= MATE_SCORE) {
            bar.style.height = cp > 0 ? '100%' : '0%';
            $('adv-text').textContent = t(cp > 0 ? 'board.mateW' : 'board.mateB');
            return;
        }
        const pawns = cp / 100;
        const bounded = Math.max(-8, Math.min(8, pawns));
        bar.style.height = `${Math.round(((bounded + 8) / 16) * 100)}%`;
        $('adv-text').textContent = `${pawns > 0 ? '+' : ''}${pawns.toFixed(1)}`;
        $('adv-text').title = t('board.evalTitle');
    }

    /**
     * Minimax mit Alpha-Beta. Matt wird über „keine legalen Züge + Schach“ erkannt,
     * Patt über „keine legalen Züge ohne Schach“. Teure Wiederholungsprüfungen
     * von chess.js werden in der Suche bewusst vermieden.
     */
    function minimax(pos, depth, alpha, beta, maximizing, ply = 1) {
        if (depth === 0) return materialScore(pos);
        const moves = orderedMoves(pos);
        if (!moves.length) {
            if (!pos.in_check()) return 0;
            return maximizing ? -MATE_SCORE + ply : MATE_SCORE - ply;
        }
        if (maximizing) {
            let best = -Infinity;
            for (const m of moves) {
                pos.move(m);
                best = Math.max(best, minimax(pos, depth - 1, alpha, beta, false, ply + 1));
                pos.undo();
                alpha = Math.max(alpha, best);
                if (beta <= alpha) break;
            }
            return best;
        }
        let best = Infinity;
        for (const m of moves) {
            pos.move(m);
            best = Math.min(best, minimax(pos, depth - 1, alpha, beta, true, ply + 1));
            pos.undo();
            beta = Math.min(beta, best);
            if (beta <= alpha) break;
        }
        return best;
    }

    function pickAiMove(depth) {
        const moves = chess.moves();
        if (!moves.length) return null;
        const maximizing = chess.turn() === 'w';
        // Zufällige Reihenfolge = Abwechslung bei gleich guten Zügen (Fisher-Yates).
        for (let i = moves.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [moves[i], moves[j]] = [moves[j], moves[i]];
        }
        let chosen = moves[0];
        let bestScore = maximizing ? -Infinity : Infinity;
        for (const m of moves) {
            chess.move(m);
            if (chess.in_checkmate()) {   // Matt in 1 immer spielen – auch auf der leichtesten Stufe
                chess.undo();
                return m;
            }
            const val = minimax(chess, depth - 1, -Infinity, Infinity, !maximizing);
            chess.undo();
            if (maximizing ? val > bestScore : val < bestScore) {
                bestScore = val;
                chosen = m;
            }
        }
        return chosen;
    }

    function checkEnd() {
        if (!chess.game_over()) return false;
        stopClock();
        if (isAiMode) {
            const reason = chess.in_checkmate() ? 'mate' : chess.in_stalemate() ? 'stalemate'
                : chess.in_threefold_repetition() ? 'repetition' : chess.insufficient_material() ? 'material' : 'fifty';
            const score = chess.in_checkmate() ? (chess.turn() !== playerColor ? 1 : 0) : 0.5;
            setTimeout(() => finishBotGame(score, reason), 350);   // kurz das Matt-Bild zeigen
        }
        playTone('done');
        if (chess.in_checkmate()) {
            const winnerKey = chess.turn() === 'w' ? 'color.b' : 'color.w';
            const youWon = chess.turn() !== playerColor;
            setMoveBadge(youWon ? 'badge.mate' : 'badge.mated', youWon ? 'good' : 'mistake');
            if (isAiMode && isJoker()) updatePracticeText(youWon ? 'joker.lost' : 'joker.won');
            else updatePracticeText('fb.mate', { winner: () => t(winnerKey) });
        } else if (chess.in_stalemate()) {
            updatePracticeText('fb.stalemate');
        } else if (chess.in_threefold_repetition()) {
            updatePracticeText('fb.threefold');
        } else if (chess.insufficient_material()) {
            updatePracticeText('fb.material');
        } else {
            updatePracticeText('fb.fifty');
        }
        return true;
    }

    /* ========================================================================
     * 9. VIDEO: ANIMIERTES BRETT, YOUTUBE & LOKALES VIDEO
     * ===================================================================== */
    function renderVideoBoard() {
        const grid = $('video-grid');
        grid.innerHTML = '';
        const temp = new Chess();
        for (let i = 0; i < vidStep; i++) temp.move(currentLesson.moves[i].san);
        const matrix = temp.board();
        const hist = temp.history({ verbose: true });
        const last = hist.length ? hist[hist.length - 1] : null;

        const files = ['a', 'b', 'c', 'd', 'e', 'f', 'g', 'h'];
        const ranks = ['8', '7', '6', '5', '4', '3', '2', '1'];
        const dispRanks = orientation === 'w' ? ranks : [...ranks].reverse();
        const dispFiles = orientation === 'w' ? files : [...files].reverse();

        dispRanks.forEach(r => {
            dispFiles.forEach(f => {
                const sq = f + r;
                const row = 8 - parseInt(r, 10);
                const col = files.indexOf(f);
                const cell = document.createElement('div');
                cell.className = `sq ${(row + col) % 2 === 0 ? 'light' : 'dark'}`;
                if (last && (last.from === sq || last.to === sq)) cell.classList.add('last-move');
                const piece = matrix[row][col];
                if (piece) {
                    const pEl = document.createElement('div');
                    pEl.className = `piece-img piece-${piece.color}`;
                    pEl.innerHTML = pieceSvg(piece.color, piece.type);
                    cell.appendChild(pEl);
                }
                grid.appendChild(cell);
            });
        });

        $('video-step-label').textContent = t('vid.step', { n: vidStep, total: currentLesson.moves.length });
        if (vidStep === 0) {
            $('video-move-label').textContent = t('vid.start');
            $('video-caption').textContent = lx(currentLesson, 'idea');
        } else {
            const m = currentLesson.moves[vidStep - 1];
            const moveNo = Math.floor((vidStep - 1) / 2) + 1;
            const prefix = (vidStep - 1) % 2 === 0 ? `${moveNo}. ` : `${moveNo}... `;
            $('video-move-label').textContent = `${prefix}${toDeSan(m.san)}`;
            $('video-caption').textContent = noteOf(currentLesson, vidStep - 1);
        }
    }

    function stepVideo(delta) {
        stopVideo();
        const next = vidStep + delta;
        if (next >= 0 && next <= currentLesson.moves.length) {
            vidStep = next;
            renderVideoBoard();
        }
    }

    function stopVideo() {
        vidPlaying = false;
        clearInterval(vidTimer);
        $('btn-video-play').textContent = t('vid.play');
    }

    function toggleVideoPlay() {
        if (vidPlaying) {
            stopVideo();
            return;
        }
        if (vidStep >= currentLesson.moves.length) {
            vidStep = 0;
            renderVideoBoard();
        }
        vidPlaying = true;
        $('btn-video-play').textContent = t('vid.pause');
        vidTimer = setInterval(() => {
            if (vidStep < currentLesson.moves.length) {
                vidStep++;
                renderVideoBoard();
            } else {
                stopVideo();
            }
        }, 1200);
    }

    /* ---------- Erklärvideos (ChessPage1) ---------- */
    function formatTime(sec) {
        return `${Math.floor(sec / 60)}:${String(sec % 60).padStart(2, '0')}`;
    }

    function renderLessonVideos() {
        const box = $('lesson-videos');
        const player = $('lesson-video-player');
        box.innerHTML = '';
        player.innerHTML = '';
        player.classList.add('hidden');
        const videos = currentLesson.videos || [];

        if (!videos.length) {
            const p = document.createElement('p');
            p.className = 'text-xs text-zinc-400 leading-relaxed';
            p.textContent = t('vid.none', { name: lx(currentLesson, 'name') });
            const a = document.createElement('a');
            a.href = CHANNEL.searchUrl(langBase() === 'de' ? currentLesson.name : lx(currentLesson, 'name'));
            a.target = '_blank';
            a.rel = 'noopener noreferrer';
            a.className = 'font-semibold text-accent hover:underline';
            a.textContent = t('vid.searchChannel');
            p.appendChild(a);
            box.appendChild(p);
            return;
        }

        videos.forEach(v => {
            const row = document.createElement('div');
            row.className = 'flex items-center gap-2';
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'flex-1 text-left px-3 py-2 rounded-md bg-ui-800 hover:bg-ui-700 border border-zinc-700/60 transition flex items-center gap-2.5';
            btn.onclick = () => playLessonVideo(v);
            const icon = document.createElement('span');
            icon.className = 'shrink-0 w-8 h-8 rounded bg-accent text-ui-900 font-bold flex items-center justify-center';
            icon.textContent = '▶';
            const text = document.createElement('span');
            text.className = 'min-w-0';
            const title = document.createElement('span');
            title.className = 'block text-xs font-semibold text-white truncate';
            title.textContent = v.chapter ? `${v.title} – ${t('vid.chapter', { chapter: v.chapter })}` : v.title;
            const meta = document.createElement('span');
            meta.className = 'block text-[11px] text-zinc-400';
            meta.textContent = `${CHANNEL.name} · ${t(v.lang === 'de' ? 'vid.lang.de' : 'vid.lang.en')}${v.start ? ` · ${t('vid.from', { time: formatTime(v.start) })}` : ''}`;
            text.append(title, meta);
            btn.append(icon, text);
            const ext = document.createElement('a');
            ext.href = `https://www.youtube.com/watch?v=${v.id}${v.start ? `&t=${v.start}s` : ''}`;
            ext.target = '_blank';
            ext.rel = 'noopener noreferrer';
            ext.title = t('vid.openYt');
            ext.setAttribute('aria-label', `${t('vid.openYt')}: ${v.title}`);
            ext.className = 'shrink-0 px-2.5 py-2 rounded-md bg-ui-800 hover:bg-ui-700 border border-zinc-700/60 text-xs text-accent';
            ext.textContent = '↗';
            row.append(btn, ext);
            box.appendChild(row);
        });
    }

    /** Lädt das Video erst auf Klick (datenschutzfreundlich, youtube-nocookie.com). */
    function playLessonVideo(v) {
        if (!/^[A-Za-z0-9_-]{11}$/.test(v.id)) return;
        const player = $('lesson-video-player');
        withYouTubeConsent(player, () => embedLessonVideo(player, v));
    }

    function embedLessonVideo(player, v) {
        player.innerHTML = '';
        player.classList.remove('yt-consent-box');
        const iframe = document.createElement('iframe');
        iframe.className = 'w-full h-full';
        iframe.src = `https://www.youtube-nocookie.com/embed/${v.id}?rel=0${v.start ? `&start=${v.start}` : ''}`;
        iframe.title = v.title;
        iframe.allow = 'accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen';
        iframe.referrerPolicy = 'strict-origin-when-cross-origin';
        iframe.allowFullscreen = true;
        player.appendChild(iframe);
        player.classList.remove('hidden');
    }

    /* ---------- Zwei-Klick-Lösung: YouTube erst nach Zustimmung laden ---------- */
    let uiYtConsent = false;
    let uiPremoves = true;

    /** Zeigt vor dem ersten Laden einen Hinweis; erst nach Klick wird eine Verbindung zu YouTube aufgebaut. */
    function withYouTubeConsent(container, load) {
        if (uiYtConsent) { load(); return; }
        container.innerHTML = '';
        container.classList.add('yt-consent-box');
        container.classList.remove('hidden');
        const card = document.createElement('div');
        card.className = 'h-full w-full flex flex-col items-center justify-center gap-2.5 p-4 text-center bg-ui-800';
        const title = document.createElement('div');
        title.className = 'text-sm font-bold text-white';
        title.textContent = t('yt.consentTitle');
        const text = document.createElement('p');
        text.className = 'text-xs text-zinc-300 leading-relaxed max-w-md';
        text.textContent = t('yt.consentText') + ' ';
        const privacy = document.createElement('a');
        privacy.href = '#datenschutz';
        privacy.className = 'text-accent hover:underline';
        privacy.textContent = t('yt.consentPrivacy');
        privacy.onclick = e => { e.preventDefault(); openLegal('privacy'); };
        text.appendChild(privacy);
        const label = document.createElement('label');
        label.className = 'flex items-center gap-2 text-xs text-zinc-300 cursor-pointer';
        const remember = document.createElement('input');
        remember.type = 'checkbox';
        remember.className = 'accent-accent';
        label.append(remember, document.createTextNode(t('yt.consentRemember')));
        const btn = document.createElement('button');
        btn.type = 'button';
        btn.className = 'px-4 py-2 rounded-md bg-accent hover:bg-accent-dark text-ui-900 text-xs font-bold transition';
        btn.textContent = '▶ ' + t('yt.consentLoad');
        btn.onclick = () => {
            if (remember.checked) { uiYtConsent = true; saveUiSettings(); }
            load();
        };
        card.append(title, text, label, btn);
        container.appendChild(card);
    }

    function revokeYouTubeConsent() {
        uiYtConsent = false;
        saveUiSettings();
        ['lesson-video-player', 'yt-container'].forEach(id => {
            const el = $(id);
            el.innerHTML = '';
            el.classList.add('hidden');
            el.classList.remove('yt-consent-box');
        });
        renderLegalDataState(t('legal.revokeDone'));
    }

    function clearLocalData() {
        if (!window.confirm(t('legal.clearConfirm'))) return;
        try {
            Object.keys(localStorage).filter(k => k.startsWith('chess_n9_')).forEach(k => localStorage.removeItem(k));
        } catch (e) { /* ignorieren */ }
        location.hash = '';
        location.reload();
    }

    /* ---------- Rechtliches: Datenschutz, Kontakt/Impressum, Lizenzen ---------- */
    const LEGAL_HASH = { privacy: '#datenschutz', imprint: '#impressum', licenses: '#lizenzen', names: '#namensrichtlinie' };
    let legalSection = null;

    function renderLegalDataState(note) {
        $('legal-yt-state').textContent = note || t(uiYtConsent ? 'legal.ytAllowed' : 'legal.ytAsk');
    }

    function renderLegal() {
        if (!legalSection) return;
        const lang = I18N.getLanguage();
        const tabs = $('legal-tabs');
        tabs.innerHTML = '';
        LEGAL.SECTIONS.forEach(sec => {
            const b = document.createElement('button');
            b.type = 'button';
            b.setAttribute('role', 'tab');
            b.setAttribute('aria-selected', String(sec === legalSection));
            b.className = sec === legalSection
                ? 'px-3 py-1.5 rounded-md bg-accent text-ui-900 text-xs font-bold'
                : 'px-3 py-1.5 rounded-md bg-ui-800 hover:bg-ui-700 text-zinc-300 text-xs font-semibold';
            b.textContent = LEGAL.tabLabel(lang, sec);
            b.onclick = () => openLegal(sec);
            tabs.appendChild(b);
        });
        $('legal-body').innerHTML = LEGAL.render(lang, legalSection, SITE_CONFIG);
        $('legal-body').scrollTop = 0;
        $('legal-data').classList.toggle('hidden', legalSection !== 'privacy');
        renderLegalDataState();
    }

    function openLegal(section, updateHash = true) {
        legalSection = LEGAL.SECTIONS.includes(section) ? section : 'privacy';
        renderLegal();
        $('legal-modal').classList.remove('hidden');
        if (updateHash && location.hash !== LEGAL_HASH[legalSection]) history.replaceState(null, '', LEGAL_HASH[legalSection]);
    }

    function closeLegal() {
        if (!legalSection) return;
        legalSection = null;
        $('legal-modal').classList.add('hidden');
        if (Object.values(LEGAL_HASH).includes(location.hash)) {
            history.replaceState(null, '', VIEW_HASH[currentView] || '#start');
        }
    }

    function legalFromHash() {
        return Object.keys(LEGAL_HASH).find(k => LEGAL_HASH[k] === location.hash) || null;
    }

    /** Liefert die 11-stellige Video-ID oder null. Nur gültige ID-Zeichen werden akzeptiert. */
    function parseYouTubeId(input) {
        const s = (input || '').trim();
        if (/^[A-Za-z0-9_-]{11}$/.test(s)) return s;
        let url;
        try {
            url = new URL(s);
        } catch (e) {
            return null;
        }
        const host = url.hostname.replace(/^www\.|^m\./, '');
        let id = null;
        if (host === 'youtu.be') id = url.pathname.slice(1).split('/')[0];
        else if (host === 'youtube.com' || host === 'youtube-nocookie.com') {
            id = url.searchParams.get('v');
            const m = url.pathname.match(/^\/(?:embed|shorts|live|v)\/([^/?#]+)/);
            if (!id && m) id = m[1];
        }
        return id && /^[A-Za-z0-9_-]{11}$/.test(id) ? id : null;
    }

    function loadYouTubeEmbed() {
        const id = parseYouTubeId($('yt-input').value);
        const box = $('yt-container');
        if (!id) {
            $('yt-input').classList.add('border-rose-500');
            $('yt-input').setAttribute('aria-invalid', 'true');
            return;
        }
        $('yt-input').classList.remove('border-rose-500');
        $('yt-input').removeAttribute('aria-invalid');
        withYouTubeConsent(box, () => embedCustomVideo(box, id));
    }

    function embedCustomVideo(box, id) {
        box.innerHTML = '';
        box.classList.remove('yt-consent-box');
        const iframe = document.createElement('iframe');
        iframe.className = 'w-full h-full';
        // youtube-nocookie.com: setzt erst beim Abspielen Cookies (datenschutzfreundlicher).
        iframe.src = `https://www.youtube-nocookie.com/embed/${id}`;
        iframe.title = 'YouTube-Video';
        iframe.allow = 'accelerometer; encrypted-media; gyroscope; picture-in-picture; fullscreen';
        iframe.referrerPolicy = 'strict-origin-when-cross-origin';
        iframe.allowFullscreen = true;
        box.appendChild(iframe);
        box.classList.remove('hidden');
    }

    function loadLocalVideo(ev) {
        const file = ev.target.files && ev.target.files[0];
        if (!file) return;
        const player = $('local-video');
        if (localVideoUrl) URL.revokeObjectURL(localVideoUrl);
        localVideoUrl = URL.createObjectURL(file);
        player.src = localVideoUrl;
        player.classList.remove('hidden');
        player.play().catch(() => {});
    }

    /* ========================================================================
     * 10. START & ÖFFENTLICHE HANDLER (für onclick-Attribute im HTML)
     * ===================================================================== */
    /** Schnittstelle für assets/online.js (Online-Partien und Fortschritt-Sync). */
    window.JC = {
        t, pieceSvg, playTone, toDeSan, showView, showResult, hideResult,
        premovesEnabled: () => uiPremoves,
        jokerPrediction: () => (ponder ? ponder.uci : null),   // für Tests: erwarteter Zug
        accountChanged: renderAccount,
        getMyElo: () => ({ ...myElo }),
        getProgress() {
            return { learned: [...learnedSet], puzzles: { ...pzState.done }, botElo: { ...myElo } };
        },
        mergeProgress(data) {
            if (!data || typeof data !== 'object') return;
            (Array.isArray(data.learned) ? data.learned : []).forEach(id => {
                if (LESSONS.some(l => l.id === id)) learnedSet.add(id);
            });
            // Bot-Elo wird nicht mehr übernommen (Bots sind ungewertet, Elo wurde auf 100 zurückgesetzt)
            Object.entries(data.puzzles || {}).forEach(([id, v]) => {
                if ((v === 1 || v === 2) && v > (pzState.done[id] || 0)) pzState.done[id] = v;
            });
            try {
                localStorage.setItem(STORAGE_KEY, JSON.stringify([...learnedSet]));
                localStorage.setItem(PUZZLE_KEY, JSON.stringify(pzState));
            } catch (e) { /* ignorieren */ }
            updateProgress();
            renderLessonSelector();
            if (pzStarted) renderPuzzleUi();
        }
    };

    Object.assign(window, {
        selectMode, setListFilter, renderLessonSelector, setCardTab,
        openRepoModal, closeRepoModal, toggleSound,
        undoLastMove, resetLessonBoard, flipBoard, showHint, startAiContinuation,
        startNewBotGame, coachContinue, coachTakeBack,
        showView, goToMode, continueLearning, startQuickGame,
        toggleDrawMode, clearAnnotations, openSettings, closeSettings,
        toggleVideoPlay, stepVideo, loadYouTubeEmbed, loadLocalVideo,
        resultNew, hideResult, playJoker, puzzleHint, puzzleShowSolution, puzzleRetry, puzzleFlip, puzzleStep, puzzleNextLevel, puzzleResetLevel,
        openLegal, closeLegal, revokeYouTubeConsent, clearLocalData,
        openPlayHub, closePlayHub, hubStart, hubGo, openAccount, closeAccount
    });

    document.addEventListener('keydown', e => {
        if (e.key === 'Escape') {
            closeRepoModal();
            closeSettings();
            closeLegal();
            closePlayHub();
            closeAccount();
            $('promo-modal').classList.add('hidden');
        }
    });
    $('legal-modal').addEventListener('click', e => {
        if (e.target.id === 'legal-modal') closeLegal();
    });
    $('repo-modal').addEventListener('click', e => {
        if (e.target.id === 'repo-modal') closeRepoModal();
    });
    $('yt-input').addEventListener('keydown', e => {
        if (e.key === 'Enter') loadYouTubeEmbed();
    });

    /* ---------- Sprache & Design (Einstellungen) ---------- */
    const UI_KEY = 'chess_n9_ui_v1';
    const THEMES = ['classic', 'pink', 'green', 'blue', 'red'];
    const THEME_COLORS = { pink: '#ec4899', green: '#22c55e', blue: '#3b82f6', red: '#ef4444' };
    const THEME_BG = { pink: '#1f1a26', green: '#161f1a', blue: '#161b26', red: '#24181a' };
    let uiTheme = 'classic';
    const BACKGROUNDS = ['theme', 'midnight', 'aurora', 'neon', 'carbon', 'custom'];
    const BOARD_STYLES = ['theme', 'wood', 'marble', 'ice', 'slate', 'candy', 'neon'];
    const PIECE_STYLES = ['classic', 'neon', 'gold', 'pastel', 'flat', 'letters'];
    let uiBg = 'theme';
    let uiBgColor = '#2a2433';
    let uiBoard = 'theme';
    let uiPieces = 'classic';

    /** Figur als SVG – je nach Figuren-Design Cburnett-Grafik oder Buchstaben-Figur. */
    function pieceSvg(color, type, set = uiPieces) {
        if (set !== 'letters') return PIECES[color + type.toUpperCase()];
        const letters = t('piece.letters');                       // Reihenfolge K Q R B N P
        const letter = letters['kqrbnp'.indexOf(type)] || type.toUpperCase();
        const white = color === 'w';
        return `<svg viewBox="0 0 45 45" class="letter-piece"><circle cx="22.5" cy="22.5" r="17" fill="${white ? '#f8fafc' : '#1f2937'}" ` +
            `stroke="${white ? '#111827' : '#e5e7eb'}" stroke-width="2"/><text x="22.5" y="23.5" text-anchor="middle" dominant-baseline="central" ` +
            `font-size="${type === 'k' || type === 'q' ? 21 : 19}" fill="${white ? '#111827' : '#f8fafc'}">${letter}</text></svg>`;
    }

    function loadUiSettings() {
        let raw = {};
        try { raw = JSON.parse(localStorage.getItem(UI_KEY) || '{}'); } catch (e) { raw = {}; }
        I18N.setLanguage(raw.lang || I18N.detectLanguage());
        uiTheme = THEMES.includes(raw.theme) ? raw.theme : 'classic';
        uiBg = BACKGROUNDS.includes(raw.bg) ? raw.bg : 'theme';
        uiBgColor = /^#[0-9a-f]{6}$/i.test(raw.bgColor || '') ? raw.bgColor : '#2a2433';
        uiBoard = BOARD_STYLES.includes(raw.board) ? raw.board : 'theme';
        uiPieces = PIECE_STYLES.includes(raw.pieces) ? raw.pieces : 'classic';
        uiYtConsent = raw.ytConsent === true;
        uiPremoves = raw.premoves !== false;
    }

    function saveUiSettings() {
        try {
            localStorage.setItem(UI_KEY, JSON.stringify({
                lang: I18N.getLanguage(), theme: uiTheme, bg: uiBg, bgColor: uiBgColor, board: uiBoard, pieces: uiPieces,
                ytConsent: uiYtConsent,
                premoves: uiPremoves
            }));
        } catch (e) { /* ignorieren */ }
    }

    /** Statische Texte im HTML (data-i18n, data-i18n-html, data-i18n-title/-aria/-placeholder/-alt). */
    function applyStaticI18n() {
        document.querySelectorAll('[data-i18n]').forEach(el => { el.textContent = t(el.dataset.i18n); });
        document.querySelectorAll('[data-i18n-html]').forEach(el => { el.innerHTML = t(el.dataset.i18nHtml); });
        document.querySelectorAll('[data-i18n-title]').forEach(el => { el.title = t(el.dataset.i18nTitle); });
        document.querySelectorAll('[data-i18n-aria]').forEach(el => { el.setAttribute('aria-label', t(el.dataset.i18nAria)); });
        document.querySelectorAll('[data-i18n-placeholder]').forEach(el => { el.placeholder = t(el.dataset.i18nPlaceholder); });
        document.querySelectorAll('[data-i18n-alt]').forEach(el => { el.alt = t(el.dataset.i18nAlt); });
        const lang = I18N.LANGUAGES.find(l => l.code === I18N.getLanguage());
        document.documentElement.lang = lang ? lang.html : 'de';
        document.title = `${I18N.APP} — ${t('modal.subtitle')}`;
        $('filter-all').textContent = t('list.all', { n: LESSONS.length });
    }

    /** Alle dynamischen Texte in der neuen Sprache neu aufbauen – ohne die laufende Partie zu verändern. */
    function refreshLanguage() {
        buildStyleOptions();
        hideBotBubble();
        renderAccount();
        if (!$('play-hub').classList.contains('hidden')) renderHub();
        applyStaticI18n();
        renderLessonCard();
        renderLessonSelector();
        renderLessonVideos();
        renderVideoBoard();
        updateTurnLabels();
        renderNotation();
        renderBoard();
        updateAdvantageBar();
        updateCoachHint();
        renderStartPage();
        renderLegal();
        if (pzStarted) renderPuzzleUi();
        if (window.JCOnline) window.JCOnline.refresh();
        renderResult();
        renderMyElo();
        if (lastBubble) $('joker-bubble').textContent = t(lastBubble);
        setEngineStatus(engineStatusKey);
        $('btn-video-play').textContent = t(vidPlaying ? 'vid.pause' : 'vid.play');
        $('move-badge').textContent = t(lastBadge.key);
        $('practice-feedback').textContent = t(lastFeedback.key, lastFeedback.vars);
        if (lastAlert && coachPending) $('coach-alert-text').textContent = t(lastAlert.key, lastAlert.vars);
        $('practice-mode-tag').textContent = t(modeTag.key, modeTag.vars);
        if (isAiMode) $('practice-progress').textContent = t(offBook ? 'pr.ownLine' : 'pr.free');
        else updatePracticeProgress();
    }

    function applyTheme(theme) {
        uiTheme = THEMES.includes(theme) ? theme : 'classic';
        document.documentElement.dataset.theme = uiTheme;
        document.querySelectorAll('.theme-option').forEach(b => {
            b.setAttribute('role', 'radio');
            b.setAttribute('aria-checked', String(b.dataset.themeValue === uiTheme));
        });
        const meta = document.querySelector('meta[name="theme-color"]');
        if (meta) meta.setAttribute('content', THEME_BG[uiTheme]);
        const icon = document.querySelector('link[rel="icon"]');
        if (icon) {
            const svg = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32"><rect width="32" height="32" rx="6" fill="${THEME_COLORS[uiTheme]}"/><text x="16" y="24" font-size="22" text-anchor="middle" fill="#111" font-family="serif">♞</text></svg>`;
            icon.href = 'data:image/svg+xml,' + encodeURIComponent(svg);
        }
    }

    /* ---------- Hintergrund, Brett- und Figuren-Design ---------- */
    const BG_PREVIEW = {
        theme: () => `rgb(${getComputedStyle(document.documentElement).getPropertyValue('--c-ui-800').trim().split(/\s+/).join(',')})`,
        midnight: () => 'linear-gradient(160deg, #0f1630, #0b0f1a)',
        aurora: () => 'radial-gradient(circle at 15% 0%, rgba(236,72,153,.55), transparent 60%), radial-gradient(circle at 100% 0%, rgba(56,189,248,.45), transparent 60%), #1a1622',
        neon: () => 'linear-gradient(rgba(236,72,153,.35) 1px, transparent 1px) 0 0 / 8px 8px, linear-gradient(90deg, rgba(236,72,153,.35) 1px, transparent 1px) 0 0 / 8px 8px, #0b0910',
        carbon: () => 'radial-gradient(circle, rgba(255,255,255,.08) 1px, transparent 1.5px) 0 0 / 4px 4px, #111113',
        custom: () => `linear-gradient(160deg, ${uiBgColor}, #000)`
    };

    function applyBackground() {
        document.documentElement.dataset.bg = uiBg;
        document.documentElement.style.setProperty('--custom-bg', uiBgColor);
        $('custom-bg-row').classList.toggle('hidden', uiBg !== 'custom');
        $('custom-bg').value = uiBgColor;
        markChecked('#bg-options', uiBg);
    }

    /** Brett- und Figuren-Design auf alle Bretter (Haupt-, Video-Brett, Umwandlung) anwenden. */
    function applyBoardAndPieces() {
        [$('board-box'), $('pz-board-box'), document.querySelector('.video-board-box')].forEach(el => {
            if (!el) return;
            if (uiBoard === 'theme') el.removeAttribute('data-board'); else el.dataset.board = uiBoard;
            if (uiPieces === 'classic') el.removeAttribute('data-pieces'); else el.dataset.pieces = uiPieces;
        });
        markChecked('#board-options', uiBoard);
        markChecked('#piece-options', uiPieces);
    }

    function markChecked(containerSel, value) {
        document.querySelectorAll(`${containerSel} [data-value]`).forEach(b => {
            b.setAttribute('role', 'radio');
            b.setAttribute('aria-checked', String(b.dataset.value === value));
        });
    }

    function optionButton(value, labelKey, previewEl, onPick) {
        const b = document.createElement('button');
        b.type = 'button';
        b.className = 'style-option';
        b.dataset.value = value;
        const label = document.createElement('span');
        label.dataset.i18n = labelKey;
        label.textContent = t(labelKey);
        b.append(previewEl, label);
        b.addEventListener('click', () => onPick(value));
        return b;
    }

    /** Auswahl-Kacheln (mit Vorschau) für Hintergrund, Brett und Figuren aufbauen. */
    function buildStyleOptions() {
        const bgBox = $('bg-options');
        bgBox.innerHTML = '';
        BACKGROUNDS.forEach(v => {
            const pv = document.createElement('div');
            pv.className = 'bg-preview';
            pv.style.background = BG_PREVIEW[v]();
            bgBox.appendChild(optionButton(v, `bg.${v}`, pv, val => {
                uiBg = val; saveUiSettings(); applyBackground();
            }));
        });

        const boardBox = $('board-options');
        boardBox.innerHTML = '';
        BOARD_STYLES.forEach(v => {
            const pv = document.createElement('div');
            pv.className = 'style-preview';
            if (v !== 'theme') pv.dataset.board = v;
            pv.innerHTML = '<div class="sq light"></div><div class="sq dark"></div>';
            boardBox.appendChild(optionButton(v, `boardStyle.${v}`, pv, val => {
                uiBoard = val; saveUiSettings(); applyBoardAndPieces();
            }));
        });

        const pieceBox = $('piece-options');
        pieceBox.innerHTML = '';
        PIECE_STYLES.forEach(v => {
            const pv = document.createElement('div');
            pv.className = 'piece-preview';
            if (v !== 'classic') pv.dataset.pieces = v;
            pv.innerHTML = `<div class="piece-img piece-w">${pieceSvg('w', 'k', v)}</div><div class="piece-img piece-b">${pieceSvg('b', 'n', v)}</div>`;
            pieceBox.appendChild(optionButton(v, `pieceStyle.${v}`, pv, val => {
                uiPieces = val; saveUiSettings(); applyBoardAndPieces(); renderBoard(); renderVideoBoard();
            }));
        });
        applyBackground();
        applyBoardAndPieces();
    }

    function openSettings() {
        $('settings-modal').classList.remove('hidden');
        $('language-select').focus();
    }

    function closeSettings() {
        $('settings-modal').classList.add('hidden');
    }

    function initUiSettings() {
        const sel = $('language-select');
        I18N.LANGUAGES.forEach(l => sel.add(new Option(l.label, l.code, false, l.code === I18N.getLanguage())));
        sel.addEventListener('change', () => {
            I18N.setLanguage(sel.value);
            saveUiSettings();
            refreshLanguage();
        });
        document.querySelectorAll('.theme-option').forEach(b => b.addEventListener('click', () => {
            applyTheme(b.dataset.themeValue);
            saveUiSettings();
            buildStyleOptions();
        }));
        $('settings-modal').addEventListener('click', e => {
            if (e.target.id === 'settings-modal') closeSettings();
        });
        $('custom-bg').addEventListener('input', e => {
            uiBgColor = e.target.value;
            uiBg = 'custom';
            saveUiSettings();
            applyBackground();
            const pv = document.querySelector('#bg-options [data-value="custom"] .bg-preview');
            if (pv) pv.style.background = BG_PREVIEW.custom();
        });
        const pmToggle = $('premove-toggle');
        pmToggle.checked = uiPremoves;
        pmToggle.addEventListener('change', () => {
            uiPremoves = pmToggle.checked;
            saveUiSettings();
            if (!uiPremoves) clearPremoves();
        });
        applyTheme(uiTheme);
        buildStyleOptions();
        applyStaticI18n();
    }

    /* ---------- Einstellungen (Bot & Coach) ---------- */
    function loadSettings() {
        try {
            const raw = JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}');
            if (BOT_CHOICES.includes(raw.botElo)) botElo = raw.botElo;
            if (BOT_ELOS.includes(raw.coachElo)) coachElo = raw.coachElo;
            if (typeof raw.coachOn === 'boolean') coachOn = raw.coachOn;
        } catch (e) { /* Standardwerte */ }
    }

    function saveSettings() {
        updateBotPickFace();
        try {
            localStorage.setItem(SETTINGS_KEY, JSON.stringify({ botElo, coachOn, coachElo }));
        } catch (e) { /* ignorieren */ }
    }

    function initSettingsUi() {
        loadSettings();
        const botSel = $('bot-elo');
        const coachSel = $('coach-elo');
        BOT_ELOS.forEach(elo => {
            botSel.add(new Option(botName(elo), elo, false, elo === botElo));
            coachSel.add(new Option(`${elo} Elo`, elo, false, elo === coachElo));
        });
        botSel.add(new Option(botName(JOKER_ELO), JOKER_ELO, false, isJoker()));
        $('coach-on').checked = coachOn;
        botSel.addEventListener('change', () => {
            botElo = parseInt(botSel.value, 10);
            hub.elo = botElo;
            updateBotPickFace();
            saveSettings();
            if (isAiMode) showBotUi(offBook ? 'pr.modeOffBook' : undefined);
        });
        coachSel.addEventListener('change', () => {
            coachElo = parseInt(coachSel.value, 10);
            saveSettings();
            updateCoachHint();
        });
        $('coach-on').addEventListener('change', e => {
            coachOn = e.target.checked;
            saveSettings();
            updateCoachHint();
        });
        updateCoachHint();
    }

    loadUiSettings();
    initUiSettings();
    initSettingsUi();
    initPlayHub();
    renderAccount();
    updateBotPickFace();
    initButtonIcons();
    initAnnotationInput();
    $('total-count').textContent = LESSONS.length;

    let initialLesson = LESSONS[0].id;
    try {
        const last = localStorage.getItem(LAST_LESSON_KEY);
        if (LESSONS.some(l => l.id === last)) initialLesson = last;
    } catch (e) { /* ignorieren */ }
    loadLesson(initialLesson, false);
    loadPuzzleState();
    renderMyElo();
    const initialLegal = legalFromHash();
    showView(viewFromHash(), false);
    if (initialLegal) openLegal(initialLegal, false);
})();
