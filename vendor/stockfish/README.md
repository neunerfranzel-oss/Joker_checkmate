# Stockfish 18 lite (WebAssembly)

- Dateien: `stockfish-18-lite-single.js`, `stockfish-18-lite-single.wasm`
- Herkunft: npm-Paket [`stockfish`](https://www.npmjs.com/package/stockfish) Version **18.0.8** (Stockfish.js von Nathan Rugg / Chess.com, basierend auf [Stockfish](https://github.com/official-stockfish/Stockfish))
- Lizenz: **GNU General Public License v3** – Wortlaut in `LICENSE-GPL-3.0.txt`
- Unverändert übernommen.

## Quellcode (GPLv3 „Corresponding Source“)

Der vollständige Quellcode genau dieser Version liegt diesem Repository bei:

- `source/stockfish.js-v18.0.8-source.zip` (Stand Git-Tag `v18.0.8`, Commit `93c994592dcf3b4b21052ab925e9b534df9c0918`)

Zusätzlich online: https://github.com/nmrugg/stockfish.js/tree/v18.0.8 und https://github.com/official-stockfish/Stockfish

Die Engine läuft als eigenständiges Programm in einem Web Worker und kommuniziert mit der übrigen App ausschliesslich über UCI-Textbefehle.
