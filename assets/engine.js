/**
 * chess.n9 – Anbindung der Schach-Engine (Stockfish 18 lite, WebAssembly, als Web Worker)
 *
 * Kommunikation über das UCI-Protokoll (Textbefehle). Alle Anfragen laufen über eine
 * Warteschlange, damit sich Bot- und Analyseaufträge nicht überschneiden.
 * Stockfish.js: (c) Chess.com / Stockfish-Team, GPLv3 – siehe vendor/stockfish/.
 */
(function (global) {
    'use strict';

    const ENGINE_URL = 'vendor/stockfish/stockfish-18-lite-single.js';
    const MATE_CP = 10000;

    /** Wertet eine UCI-„info“-Zeile aus. Score immer aus Sicht der Seite am Zug. */
    function parseInfo(line) {
        if (!line.startsWith('info ') || !line.includes(' pv ')) return null;
        const num = key => {
            const m = line.match(new RegExp(` ${key} (-?\\d+)`));
            return m ? parseInt(m[1], 10) : null;
        };
        const cp = num('score cp');
        const mate = num('score mate');
        if (cp === null && mate === null) return null;
        const pv = line.split(' pv ')[1].trim().split(/\s+/);
        return {
            depth: num('depth'),
            multipv: num('multipv') || 1,
            mate,
            // Matt in n wird als sehr hoher Wert abgebildet (schnelleres Matt = höher).
            score: mate !== null ? (mate > 0 ? MATE_CP - mate : -MATE_CP - mate) : cp,
            pv
        };
    }

    class UciEngine {
        constructor(url = ENGINE_URL) {
            this.url = url;
            this.worker = null;
            this.ready = null;
            this.listeners = [];
            this.queue = Promise.resolve();
            this.failed = false;
        }

        init() {
            if (this.ready) return this.ready;
            this.ready = new Promise((resolve, reject) => {
                if (typeof Worker === 'undefined') {
                    reject(new Error('Web Worker nicht verfügbar'));
                    return;
                }
                try {
                    this.worker = new Worker(this.url);
                } catch (e) {
                    reject(e);
                    return;
                }
                const timer = setTimeout(() => reject(new Error('Engine-Start Zeitüberschreitung')), 20000);
                this.worker.onmessage = e => {
                    const line = typeof e.data === 'string' ? e.data : String(e.data);
                    this.listeners.slice().forEach(l => l(line));
                    if (line === 'uciok') {
                        clearTimeout(timer);
                        resolve();
                    }
                };
                this.worker.onerror = err => {
                    clearTimeout(timer);
                    reject(err instanceof Error ? err : new Error('Engine konnte nicht geladen werden'));
                };
                this.worker.postMessage('uci');
            }).catch(err => {
                this.failed = true;
                throw err;
            });
            return this.ready;
        }

        send(cmd) {
            this.worker.postMessage(cmd);
        }

        waitFor(predicate, onLine) {
            return new Promise(resolve => {
                const listener = line => {
                    if (onLine) onLine(line);
                    if (predicate(line)) {
                        this.listeners = this.listeners.filter(l => l !== listener);
                        resolve(line);
                    }
                };
                this.listeners.push(listener);
            });
        }

        /** Laufende Suche sofort beenden (liefert dann ihr bisher bestes Ergebnis). */
        stop() {
            if (this.worker) this.send('stop');
        }

        /** Reiht einen Auftrag ein; Fehler blockieren die Warteschlange nicht. */
        enqueue(job) {
            const p = this.queue.then(() => this.init()).then(job);
            this.queue = p.catch(() => {});
            return p;
        }

        /**
         * Sucht in der Stellung `fen`.
         * @param {object} o  { options: [[name, value]...], go: 'depth 10' | 'movetime 500', multipv }
         * @returns {Promise<{bestmove: string|null, lines: object[]}>}
         */
        search(fen, o) {
            return this.enqueue(async () => {
                const options = (o.options || []).concat([['MultiPV', o.multipv || 1]]);
                options.forEach(([name, value]) => this.send(`setoption name ${name} value ${value}`));
                this.send('isready');
                await this.waitFor(l => l === 'readyok');
                this.send(`position fen ${fen}`);
                const lines = {};
                const done = this.waitFor(l => l.startsWith('bestmove'), l => {
                    const info = parseInfo(l);
                    if (info) lines[info.multipv] = info;
                });
                this.send(`go ${o.go}`);
                const best = await done;
                const parts = best.split(/\s+/);
                const move = parts[1];
                return {
                    bestmove: move && move !== '(none)' ? move : null,
                    ponder: parts[2] === 'ponder' && parts[3] ? parts[3] : null,   // erwartete Antwort des Gegners
                    lines: Object.keys(lines).sort((a, b) => a - b).map(k => lines[k])
                };
            });
        }
    }

    global.ChessEngine = { UciEngine, parseInfo, MATE_CP };
})(typeof window !== 'undefined' ? window : globalThis);

if (typeof module !== 'undefined') module.exports = globalThis.ChessEngine;
