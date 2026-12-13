/**
 * chess.n9 – Anwendungslogik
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
    }

    const learnedSet = loadLearned();

    /* ========================================================================
     * 3. HILFSFUNKTIONEN
     * ===================================================================== */
    const $ = id => document.getElementById(id);

    function toDeSan(san) {
        return san
            .replace(/^N/, 'S').replace(/^B/, 'L').replace(/^R/, 'T').replace(/^Q/, 'D')
            .replace(/=N/, '=S').replace(/=B/, '=L').replace(/=R/, '=T').replace(/=Q/, '=D');
    }

    function clearPending() {
        clearTimeout(pendingTimer);
        pendingTimer = null;
        gameToken++;
        busy = false;
        coachPending = null;
        const alert = document.getElementById('coach-alert');
        if (alert) alert.classList.add('hidden');
    }

    function setMoveBadge(label, styleType) {
        const badge = $('move-badge');
        badge.textContent = label;
        const styles = {
            gambit: 'bg-amber-500/20 text-amber-300 border border-amber-500/40',
            good: 'bg-[#ec4899]/20 text-[#ec4899] border border-[#ec4899]/40',
            mistake: 'bg-rose-500/20 text-rose-300 border border-rose-500/40',
            info: 'bg-sky-500/20 text-sky-300 border border-sky-500/40'
        };
        badge.className = 'text-xs font-bold px-2.5 py-0.5 rounded ' + (styles[styleType] || styles.info);
    }

    function setBookBadge(moveItem) {
        if (moveItem && moveItem.sac) setMoveBadge('⚔️ GAMBIT-OPFER', 'gambit');
        else setMoveBadge('★ BUCHZUG', 'good');
    }

    function updatePracticeText(msg) {
        $('practice-feedback').textContent = msg;
    }

    function updatePracticeProgress() {
        $('practice-progress').textContent = `Zug ${stepIndex} von ${currentLesson.moves.length}`;
    }

    function refreshBoardUi() {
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

    const NAV_ACTIVE = 'px-3 py-1.5 rounded text-xs sm:text-sm font-semibold bg-[#ec4899] text-[#1f1a26] transition';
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
                ? 'px-3 py-1 rounded text-xs font-semibold bg-[#3a3245] text-white transition'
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
                return item.name.toLowerCase().includes(query) ||
                    item.eco.toLowerCase().includes(query) ||
                    item.summary.toLowerCase().includes(query);
            }
            return true;
        });

        if (items.length === 0) {
            const empty = document.createElement('div');
            empty.className = 'col-span-full text-xs text-zinc-400 py-4 text-center';
            empty.textContent = 'Keine passenden Einträge gefunden.';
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
                    ? 'bg-[#ec4899]/15 border-[#ec4899] text-white font-semibold'
                    : 'bg-[#2a2433] border-zinc-700/50 text-zinc-300 hover:bg-[#3a3245]');
            if (active) btn.setAttribute('aria-current', 'true');

            const name = document.createElement('span');
            name.className = 'truncate';
            name.textContent = item.name;
            const tag = document.createElement('span');
            tag.className = 'shrink-0 text-[11px] ' + (done ? 'text-[#ec4899] font-bold' : 'text-zinc-500');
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
                ? 'py-2.5 text-center border-b-2 border-[#ec4899] text-white transition'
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

    /** Wechselt zwischen Startseite und Trainer (mit Browser-Verlauf über #start / #training). */
    function showView(view, updateHash = true) {
        currentView = view === 'trainer' ? 'trainer' : 'start';
        $('view-start').classList.toggle('hidden', currentView !== 'start');
        $('view-trainer').classList.toggle('hidden', currentView !== 'trainer');
        $('nav-start').className = currentView === 'start' ? NAV_ACTIVE : NAV_IDLE;
        if (currentView === 'start') {
            $('nav-openings').className = NAV_IDLE;
            $('nav-gambits').className = NAV_IDLE;
            stopVideo();
            renderStartPage();
        }
        const hash = currentView === 'start' ? '#start' : '#training';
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

    function startQuickGame() {
        const elo = parseInt($('start-bot-elo').value, 10);
        if (BOT_ELOS.includes(elo)) {
            botElo = elo;
            $('bot-elo').value = String(elo);
            saveSettings();
        }
        let color = $('start-color').value;
        if (color === 'r') color = Math.random() < 0.5 ? 'w' : 'b';
        orientation = color;
        continueLearning();
        startNewBotGame();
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
        if (last) cont.textContent = `Weiterlernen: ${last.name}`;
        $('start-last').textContent = last ? `Zuletzt geöffnet: ${last.name} (${last.eco})` : 'Noch keine Lektion geöffnet – starte mit einer Eröffnung oder einem Gambit.';

        [['start-list-openings', openings], ['start-list-gambits', gambits]].forEach(([boxId, list]) => {
            const box = $(boxId);
            box.innerHTML = '';
            list.forEach(l => {
                const b = document.createElement('button');
                b.type = 'button';
                b.onclick = () => openLessonFromStart(l.id);
                b.className = 'px-2.5 py-1.5 rounded-md text-xs border transition ' + (done(l)
                    ? 'bg-[#ec4899]/15 border-[#ec4899]/60 text-white'
                    : 'bg-[#2a2433] border-zinc-700/60 text-zinc-300 hover:bg-[#3a3245]');
                b.textContent = (done(l) ? '✓ ' : '') + l.name;
                b.title = `${l.eco} · ${l.summary}`;
                box.appendChild(b);
            });
        });

        const sel = $('start-bot-elo');
        if (!sel.options.length && typeof BOT_ELOS !== 'undefined') {
            BOT_ELOS.forEach(elo => sel.add(new Option(botName(elo), elo)));
        }
        if (sel.options.length) sel.value = String(botElo);
    }

    window.addEventListener('popstate', () => {
        showView(location.hash === '#training' ? 'trainer' : 'start', false);
    });

    /* ========================================================================
     * 5. LEKTION LADEN & ERKLÄRUNG
     * ===================================================================== */
    function loadLesson(id, remember = true) {
        const found = LESSONS.find(l => l.id === id);
        if (!found) return;
        clearPending();
        stopVideo();
        currentLesson = found;
        if (remember) {
            try { localStorage.setItem(LAST_LESSON_KEY, found.id); } catch (e) { /* ignorieren */ }
        }
        playerColor = found.color;
        orientation = found.color;

        $('lesson-type-label').textContent = found.type === 'gambit' ? 'Gambit' : 'Eröffnung';
        $('lesson-eco').textContent = found.eco;
        $('lesson-side-label').textContent = found.color === 'w' ? 'Du spielst Weiß' : 'Du spielst Schwarz';
        $('lesson-title').textContent = found.name;
        $('lesson-summary').textContent = found.summary;
        $('explain-idea').textContent = found.idea;
        $('explain-plan').textContent = found.plan;

        const movesWrap = $('explain-moves');
        movesWrap.innerHTML = '';
        found.moves.forEach((m, idx) => {
            const moveNo = idx % 2 === 0 ? `${Math.floor(idx / 2) + 1}. ` : '';
            const chip = document.createElement('button');
            chip.type = 'button';
            chip.onclick = () => previewMoveOnBoard(idx);
            chip.className = 'px-2 py-1 rounded bg-[#2a2433] hover:bg-[#3a3245] border border-zinc-700/60 text-zinc-200 transition';
            chip.textContent = `${moveNo}${toDeSan(m.san)}`;
            movesWrap.appendChild(chip);
        });

        $('yt-search-btn').href = `https://www.youtube.com/results?search_query=${encodeURIComponent(found.ytSearch)}`;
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
        updatePracticeText(stepIndex >= currentLesson.moves.length
            ? `${item.note} Ende der Hauptlinie – „Reset“ zum Üben oder gegen einen Bot weiterspielen.`
            : `${item.note} Nächster Hauptlinienzug: ${toDeSan(next.san)} (türkiser Pfeil).`);
    }

    /* ========================================================================
     * 6. ÜBEN (HAUPTLINIE), BOTS & COACH
     * ===================================================================== */
    const BOT_ELOS = Array.from({ length: 30 }, (_, i) => (i + 1) * 100);   // 100 … 3000
    const botEngine = new ChessEngine.UciEngine();     // spielt mit begrenzter Stärke
    const coachEngine = new ChessEngine.UciEngine();   // analysiert mit voller Stärke
    const sleep = ms => new Promise(r => setTimeout(r, ms));

    function botName(elo) {
        return `Bot ${elo / 100} (${elo} Elo)`;
    }

    function setEngineStatus(text) {
        $('engine-status').textContent = text;
    }

    function watchEngine(engine) {
        engine.init()
            .then(() => setEngineStatus('Engine: Stockfish 18 lite bereit'))
            .catch(() => setEngineStatus('Engine nicht verfügbar – eingebaute Ersatz-KI aktiv'));
    }

    /**
     * Stärkeprofil eines Bots.
     * Ab 1400 Elo: Stockfish mit offizieller Elo-Begrenzung (UCI_Elo).
     * Darunter: niedrigste Stockfish-Stufen plus gezielt eingestreute Zufallszüge,
     * damit z. B. Bot 1 (100 Elo) wirklich wie ein Anfänger spielt.
     */
    function botProfile(elo) {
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
            const res = await botEngine.search(fen, { options: profile.options, go: profile.go });
            if (res.bestmove) return uciToMove(res.bestmove);
        } catch (e) { /* Engine nicht verfügbar → Ersatz-KI */ }
        return pickAiMove(profile.fallbackDepth);
    }

    /** Der Bot zieht, falls er am Zug ist. Abbruchsicher über gameToken. */
    async function botTurn() {
        if (!isAiMode || chess.game_over() || chess.turn() === playerColor || busy || coachPending) return;
        const token = gameToken;
        busy = true;
        updatePracticeText(`${botName(botElo)} überlegt...`);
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
        if (!checkEnd()) updatePracticeText(`${botName(botElo)} spielte ${toDeSan(res.san)}. Du bist am Zug.`);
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
            hint.textContent = 'Coach ist aus: keine Hinweise, der Bot antwortet sofort.';
            return;
        }
        hint.textContent = `Coach ${coachElo} Elo: meldet sich ab ca. ${(coachThreshold(coachElo) / 100).toFixed(1)} Bauern Verlust ` +
            `und rechnet ${coachDepth(coachElo)} Halbzüge tief. Er erinnert nur – du entscheidest.`;
    }

    function classifyLoss(loss) {
        if (loss <= 15) return { label: '★ BESTER ZUG', style: 'good' };
        if (loss <= 40) return { label: '✓ AUSGEZEICHNET', style: 'good' };
        if (loss <= 80) return { label: '● GUT', style: 'info' };
        if (loss <= 180) return { label: '?! UNGENAUIGKEIT', style: 'mistake' };
        if (loss <= 350) return { label: '? FEHLER', style: 'mistake' };
        return { label: '?? GROBER FEHLER', style: 'mistake' };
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

    function showCoachAlert(text, onContinue) {
        coachPending = { onContinue };
        $('coach-alert-text').textContent = text;
        $('coach-alert').classList.remove('hidden');
        updatePracticeText('Der Coach hat einen Hinweis für dich.');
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
        setMoveBadge('↺ ZURÜCKGENOMMEN', 'info');
        refreshBoardUi();
        updatePracticeText('Zug zurückgenommen – du bist wieder am Zug.');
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
        $('practice-mode-tag').textContent = 'Lernmodus';
    }

    function showBotUi(label) {
        $('practice-mode-tag').textContent = label || `Gegen ${botName(botElo)}`;
        $('practice-progress').textContent = offBook ? 'Eigene Variante' : 'Freies Spiel';
    }

    function resetLessonBoard() {
        clearPending();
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
        setMoveBadge('★ BUCHZUG', 'good');
        refreshBoardUi();
        updatePracticeProgress();

        if (playerColor === 'b') {
            updatePracticeText('Der Gegner zieht den ersten Zug für Weiß...');
            pendingTimer = setTimeout(playOpponentStep, OPPONENT_DELAY_MS);
        } else {
            updatePracticeText('Führe den ersten Zug auf dem Brett aus.');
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

        if (stepIndex >= currentLesson.moves.length) completeLesson();
        else updatePracticeText(`${moveItem.note} Du bist am Zug.`);
    }

    function completeLesson() {
        playTone('done');
        learnedSet.add(currentLesson.id);
        saveLearned();
        updateProgress();
        renderLessonSelector();
        setMoveBadge('★ LINIE GEMEISTERT', 'good');
        updatePracticeText('Zugfolge abgeschlossen. Du kannst jetzt gegen einen Bot weiterspielen oder erneut üben.');
        $('practice-complete-box').classList.remove('hidden');
    }

    /** Ab der aktuellen Stellung gegen den gewählten Bot weiterspielen. */
    function startAiContinuation() {
        clearPending();
        isAiMode = true;
        setCardTab('practice');
        $('practice-complete-box').classList.add('hidden');
        showBotUi();
        setMoveBadge('● FREIES SPIEL', 'info');
        hintMove = null;
        renderBoard();
        updateTurnLabels();
        watchEngine(botEngine);

        if (checkEnd()) return;
        if (chess.turn() !== playerColor) botTurn();
        else updatePracticeText(`Du spielst jetzt gegen ${botName(botElo)} weiter.`);
    }

    /** Neue Partie ab Grundstellung; du spielst die Farbe, die unten steht. */
    function startNewBotGame() {
        clearPending();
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
        showBotUi();
        setMoveBadge('● NEUE PARTIE', 'info');
        refreshBoardUi();
        watchEngine(botEngine);
        if (playerColor === 'b') botTurn();
        else updatePracticeText(`Neue Partie gegen ${botName(botElo)} – du spielst Weiß.`);
    }

    /* ========================================================================
     * 7. BRETT, EINGABE, TIPP & ZURÜCK
     * ===================================================================== */
    /** Darf der Lernende gerade eine Figur dieser Farbe bewegen? */
    function canPlayerMove(pieceColor) {
        if (chess.game_over() || pendingTimer || busy || coachPending) return false;
        if (chess.turn() !== playerColor) return false;
        if (pieceColor && pieceColor !== playerColor) return false;
        if (!isAiMode && stepIndex >= currentLesson.moves.length) return false;
        return true;
    }

    function renderBoard() {
        const grid = $('chess-grid');
        grid.innerHTML = '';

        const matrix = chess.board();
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

                if (selectedSquare === sq) cell.classList.add('selected');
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
                    (castleRookSquares.has(sq) ? { flags: '' } : null);
                if (legal) {
                    const marker = document.createElement('div');
                    marker.className = piece || legal.flags.includes('e') ? 'legal-ring' : 'legal-dot';
                    cell.appendChild(marker);
                }

                if (piece) {
                    const pEl = document.createElement('div');
                    pEl.className = 'piece-img';
                    pEl.innerHTML = PIECES[piece.color + piece.type.toUpperCase()];
                    pEl.draggable = !drawMode;
                    pEl.addEventListener('dragstart', e => {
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
            if (field.includes(k)) r.push('kurz');
            if (field.includes(q)) r.push('lang');
            return r.length ? r.join(' + ') : '–';
        };
        $('castle-rights').textContent = `Rochaderechte: Weiss ${side('K', 'Q')} · Schwarz ${side('k', 'q')}`;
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
                    updatePracticeText(`${expected.note} Der Gegner antwortet...`);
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
            showBotUi('Abseits der Hauptlinie');
            setMoveBadge('? NICHT DIE HAUPTLINIE', 'mistake');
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
        const reminder = `Erinnerung: In der Hauptlinie spielt man hier ${toDeSan(expected.san)} – ${expected.note.replace(/[.!]\s*$/, '')}`;
        if (!coachOn) {
            updatePracticeText(`Du hast die Hauptlinie verlassen (sie ginge mit ${toDeSan(expected.san)} weiter). ${botName(botElo)} übernimmt.`);
            watchEngine(botEngine);
            botTurn();
            return;
        }
        const token = gameToken;
        busy = true;
        updatePracticeText('Coach prüft deinen Zug...');
        watchEngine(coachEngine);
        const res = await analyseMove(fenBefore, moveObj.san);
        if (token !== gameToken) return;
        busy = false;
        let verdict = '';
        if (res) {
            verdict = res.loss < coachThreshold(coachElo)
                ? ' Laut Engine ist dein Zug aber spielbar.'
                : ` Laut Engine verlierst du damit etwa ${(res.loss / 100).toFixed(1)} Bauern.`;
        }
        showCoachAlert(`${reminder}.${verdict} Zurücknehmen oder mit eigener Variante gegen ${botName(botElo)} weiterspielen?`,
            () => { watchEngine(botEngine); botTurn(); });
    }

    /** Bot-Modus: Coach prüft den Zug; bei einem Fehler erinnert er, ansonsten zieht der Bot. */
    async function reviewMoveThenBot(fenBefore, moveObj) {
        if (!coachOn) {
            setMoveBadge('● GESPIELT', 'info');
            botTurn();
            return;
        }
        const token = gameToken;
        busy = true;
        updatePracticeText('Coach prüft deinen Zug...');
        watchEngine(coachEngine);
        const res = await analyseMove(fenBefore, moveObj.san);
        if (token !== gameToken) return;
        busy = false;
        const verdict = classifyLoss(res.loss);
        const warn = res.loss >= coachThreshold(coachElo) && res.bestSan && res.bestSan !== moveObj.san;
        // Meldet sich der Coach, zeigt das Badge mindestens „Ungenauigkeit“ (sonst widersprüchlich).
        if (warn && verdict.style !== 'mistake') setMoveBadge('?! UNGENAUIGKEIT', 'mistake');
        else setMoveBadge(verdict.label, verdict.style);
        if (warn) {
            hintMove = moveArrowFromSan(fenBefore, res.bestSan);
            renderAnnotations();
            showCoachAlert(
                `Achtung: ${toDeSan(moveObj.san)} kostet etwa ${(res.loss / 100).toFixed(1)} Bauern. ` +
                `Besser wäre ${toDeSan(res.bestSan)}. Du kannst zurücknehmen oder trotzdem weiterspielen.`,
                () => botTurn());
            return;
        }
        botTurn();
    }

    function showPromotionModal(from, to, color) {
        const modal = $('promo-modal');
        const opts = $('promo-options');
        opts.innerHTML = '';
        const names = { q: 'Dame', r: 'Turm', b: 'Läufer', n: 'Springer' };
        ['q', 'r', 'b', 'n'].forEach(t => {
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.title = names[t];
            btn.setAttribute('aria-label', names[t]);
            btn.className = 'w-12 h-12 rounded bg-[#2a2433] hover:bg-[#ec4899] p-1 transition';
            btn.innerHTML = PIECES[color + t.toUpperCase()];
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
                setMoveBadge('💡 TIPP', 'info');
                renderBoard();
                updatePracticeText(`Tipp: Ziehe von ${match.from} nach ${match.to} (${toDeSan(expected.san)}).`);
            }
            return;
        }
        // Bot-Modus: Coach-Engine schlägt den besten Zug vor.
        const token = gameToken;
        busy = true;
        updatePracticeText('Coach sucht einen guten Zug...');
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
        setMoveBadge('💡 TIPP', 'info');
        renderBoard();
        updatePracticeText(`Tipp vom Coach: ${v ? toDeSan(v.san) : move.from + '-' + move.to} (${move.from} → ${move.to}).`);
    }

    function undoLastMove() {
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
            setMoveBadge('★ BUCHZUG', 'good');
        }
        updatePracticeText('Zug zurückgenommen.');
        refreshBoardUi();
        // Beim Schwarz-Training steht nach dem Zurücknehmen evtl. wieder Weiss am Zug.
        scheduleOpponentIfNeeded();
    }

    function flipBoard() {
        orientation = orientation === 'w' ? 'b' : 'w';
        updateTurnLabels();
        renderBoard();
        renderVideoBoard();
    }

    function updateTurnLabels() {
        $('turn-label').textContent = chess.turn() === 'w' ? 'Weiß am Zug' : 'Schwarz am Zug';
        const you = playerColor === 'w' ? 'Weiß' : 'Schwarz';
        const opp = playerColor === 'w' ? 'Schwarz' : 'Weiß';
        // Unten steht immer die Seite, aus deren Sicht das Brett gezeigt wird.
        const bottomIsPlayer = orientation === playerColor;
        $('player-label').textContent = bottomIsPlayer ? `Du (${you})` : `Gegner (${opp})`;
        $('opponent-label').textContent = bottomIsPlayer ? `Gegner (${opp})` : `Du (${you})`;
    }

    function renderNotation() {
        const box = $('practice-notation');
        const hist = chess.history();
        if (!hist.length) {
            box.textContent = 'Noch keine Züge gespielt.';
            return;
        }
        const parts = [];
        for (let i = 0; i < hist.length; i += 2) {
            const n = Math.floor(i / 2) + 1;
            const w = toDeSan(hist[i]);
            const b = hist[i + 1] ? ` ${toDeSan(hist[i + 1])}` : '';
            parts.push(`${n}. ${w}${b}`);
        }
        box.textContent = parts.join('   ');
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
            $('adv-text').textContent = cp > 0 ? 'Matt (Weiß)' : 'Matt (Schwarz)';
            return;
        }
        const pawns = cp / 100;
        const bounded = Math.max(-8, Math.min(8, pawns));
        bar.style.height = `${Math.round(((bounded + 8) / 16) * 100)}%`;
        $('adv-text').textContent = `${pawns > 0 ? '+' : ''}${pawns.toFixed(1)}`;
        $('adv-text').title = 'Bewertung (Material + Figurenstellung) in Bauerneinheiten';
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
        playTone('done');
        if (chess.in_checkmate()) {
            const winner = chess.turn() === 'w' ? 'Schwarz' : 'Weiß';
            const youWon = chess.turn() !== playerColor;
            setMoveBadge(youWon ? '★ SCHACHMATT' : '✗ MATT', youWon ? 'good' : 'mistake');
            updatePracticeText(`Schachmatt — ${winner} gewinnt.`);
        } else if (chess.in_stalemate()) {
            updatePracticeText('Patt — die Partie endet remis.');
        } else if (chess.in_threefold_repetition()) {
            updatePracticeText('Dreifache Stellungswiederholung — remis.');
        } else if (chess.insufficient_material()) {
            updatePracticeText('Ungenügendes Material — remis.');
        } else {
            updatePracticeText('Partie endet remis (50-Züge-Regel).');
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
                    pEl.className = 'piece-img';
                    pEl.innerHTML = PIECES[piece.color + piece.type.toUpperCase()];
                    cell.appendChild(pEl);
                }
                grid.appendChild(cell);
            });
        });

        $('video-step-label').textContent = `Schritt ${vidStep} / ${currentLesson.moves.length}`;
        if (vidStep === 0) {
            $('video-move-label').textContent = 'Ausgangsstellung';
            $('video-caption').textContent = currentLesson.idea;
        } else {
            const m = currentLesson.moves[vidStep - 1];
            const moveNo = Math.floor((vidStep - 1) / 2) + 1;
            const prefix = (vidStep - 1) % 2 === 0 ? `${moveNo}. ` : `${moveNo}... `;
            $('video-move-label').textContent = `${prefix}${toDeSan(m.san)}`;
            $('video-caption').textContent = m.note;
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
        $('btn-video-play').textContent = 'Abspielen';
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
        $('btn-video-play').textContent = 'Pause';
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
            p.textContent = `Zu „${currentLesson.name}“ hat ${CHANNEL.name} (noch) kein eigenes Erklärvideo. `;
            const a = document.createElement('a');
            a.href = CHANNEL.searchUrl(currentLesson.name);
            a.target = '_blank';
            a.rel = 'noopener noreferrer';
            a.className = 'font-semibold text-[#ec4899] hover:underline';
            a.textContent = 'Auf dem Kanal suchen ↗';
            p.appendChild(a);
            box.appendChild(p);
            return;
        }

        videos.forEach(v => {
            const row = document.createElement('div');
            row.className = 'flex items-center gap-2';
            const btn = document.createElement('button');
            btn.type = 'button';
            btn.className = 'flex-1 text-left px-3 py-2 rounded-md bg-[#2a2433] hover:bg-[#3a3245] border border-zinc-700/60 transition flex items-center gap-2.5';
            btn.onclick = () => playLessonVideo(v);
            const icon = document.createElement('span');
            icon.className = 'shrink-0 w-8 h-8 rounded bg-[#ec4899] text-[#1f1a26] font-bold flex items-center justify-center';
            icon.textContent = '▶';
            const text = document.createElement('span');
            text.className = 'min-w-0';
            const title = document.createElement('span');
            title.className = 'block text-xs font-semibold text-white truncate';
            title.textContent = v.title;
            const meta = document.createElement('span');
            meta.className = 'block text-[11px] text-zinc-400';
            meta.textContent = `${CHANNEL.name} · ${v.lang === 'de' ? 'Deutsch' : 'Englisch'}${v.start ? ` · ab ${formatTime(v.start)}` : ''}`;
            text.append(title, meta);
            btn.append(icon, text);
            const ext = document.createElement('a');
            ext.href = `https://www.youtube.com/watch?v=${v.id}${v.start ? `&t=${v.start}s` : ''}`;
            ext.target = '_blank';
            ext.rel = 'noopener noreferrer';
            ext.title = 'Auf YouTube öffnen';
            ext.setAttribute('aria-label', `${v.title} auf YouTube öffnen`);
            ext.className = 'shrink-0 px-2.5 py-2 rounded-md bg-[#2a2433] hover:bg-[#3a3245] border border-zinc-700/60 text-xs text-[#ec4899]';
            ext.textContent = '↗';
            row.append(btn, ext);
            box.appendChild(row);
        });
    }

    /** Lädt das Video erst auf Klick (datenschutzfreundlich, youtube-nocookie.com). */
    function playLessonVideo(v) {
        if (!/^[A-Za-z0-9_-]{11}$/.test(v.id)) return;
        const player = $('lesson-video-player');
        player.innerHTML = '';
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
        box.innerHTML = '';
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
    Object.assign(window, {
        selectMode, setListFilter, renderLessonSelector, setCardTab,
        openRepoModal, closeRepoModal, toggleSound,
        undoLastMove, resetLessonBoard, flipBoard, showHint, startAiContinuation,
        startNewBotGame, coachContinue, coachTakeBack,
        showView, goToMode, continueLearning, startQuickGame,
        toggleDrawMode, clearAnnotations,
        toggleVideoPlay, stepVideo, loadYouTubeEmbed, loadLocalVideo
    });

    document.addEventListener('keydown', e => {
        if (e.key === 'Escape') {
            closeRepoModal();
            $('promo-modal').classList.add('hidden');
        }
    });
    $('repo-modal').addEventListener('click', e => {
        if (e.target.id === 'repo-modal') closeRepoModal();
    });
    $('yt-input').addEventListener('keydown', e => {
        if (e.key === 'Enter') loadYouTubeEmbed();
    });

    /* ---------- Einstellungen (Bot & Coach) ---------- */
    function loadSettings() {
        try {
            const raw = JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}');
            if (BOT_ELOS.includes(raw.botElo)) botElo = raw.botElo;
            if (BOT_ELOS.includes(raw.coachElo)) coachElo = raw.coachElo;
            if (typeof raw.coachOn === 'boolean') coachOn = raw.coachOn;
        } catch (e) { /* Standardwerte */ }
    }

    function saveSettings() {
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
        $('coach-on').checked = coachOn;
        botSel.addEventListener('change', () => {
            botElo = parseInt(botSel.value, 10);
            saveSettings();
            if (isAiMode) showBotUi(offBook ? 'Abseits der Hauptlinie' : undefined);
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

    initSettingsUi();
    initAnnotationInput();
    $('total-count').textContent = LESSONS.length;
    $('filter-all').textContent = `Alle (${LESSONS.length})`;
    let initialLesson = LESSONS[0].id;
    try {
        const last = localStorage.getItem(LAST_LESSON_KEY);
        if (LESSONS.some(l => l.id === last)) initialLesson = last;
    } catch (e) { /* ignorieren */ }
    loadLesson(initialLesson, false);
    showView(location.hash === '#training' ? 'trainer' : 'start', false);
})();
