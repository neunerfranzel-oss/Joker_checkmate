# chess.n9 ♞

**Schach-Eröffnungen und Gambits interaktiv lernen – direkt im Browser, ohne Konto, Server oder Tracking.**

▶ **Live:** <https://neunerfranzel-oss.github.io/Joker_checkmate/>

chess.n9 bringt dir 12 klassische Eröffnungen und 10 Gambits bei: erst verstehen, dann geführt nachspielen, danach gegen eine eingebaute Schach-KI weiterspielen.

## Funktionen

| Bereich | Inhalt |
|---|---|
| **Erklärung** | Idee, Kernplan, typische Pläne & Fallen, anklickbare Zugfolge mit Brett-Vorschau |
| **Üben** | Hauptlinie per Klick oder Drag & Drop nachspielen, Gegnerzüge laufen automatisch, Tipp-Funktion, Zurück/Reset/Brett drehen |
| **Gegen KI** | Ab jeder Stellung weiterspielen – Minimax mit Alpha-Beta, 3 Stärkestufen, Coach-Bewertung deiner Züge |
| **Video** | Animierter Zug-Abspieler, YouTube-Suche/-Einbettung (datenschutzfreundlich über youtube-nocookie.com), lokale Videodateien |
| **Fortschritt** | „Gelernt“-Status pro Lektion, nur lokal im Browser gespeichert (`localStorage`) |

**Eröffnungen:** Italienisch, Spanisch, Sizilianisch, Französisch, Caro-Kann, Damengambit, Königsindisch, Londoner System, Englisch, Schottisch, Skandinavisch, Wiener Partie
**Gambits:** Königsgambit, Evans, Schottisches Gambit, Smith-Morra, Budapester, Benko, Englund, Albin-Gegengambit, Lettisches, Stafford

## Schnellstart

Die App ist rein statisch. Zum lokalen Ausprobieren:

```bash
# Variante A: Python
python3 -m http.server 8080
# Variante B: Node
npm run serve
```

Dann <http://localhost:8080> öffnen. (Ein Doppelklick auf `index.html` funktioniert ebenfalls in den meisten Browsern.)

## Veröffentlichen mit GitHub Pages

1. Repository auf GitHub pushen (Branch `main`).
2. **Settings → Pages → Build and deployment → Source: „Deploy from a branch“**, Branch `main`, Ordner `/ (root)`.
3. Nach ca. 1 Minute ist die App unter `https://<benutzername>.github.io/<repo-name>/` erreichbar.

## Projektstruktur

```
index.html              Oberfläche (Markup)
assets/
  app.js                Anwendungslogik (Brett, Übungsmodus, KI, Video)
  lessons.js            Lektionsdatenbank – hier neue Eröffnungen ergänzen
  pieces.js             SVG-Schachfiguren
  app.css               eigene Styles
  tailwind.css          kompiliertes Tailwind-CSS (generiert, wird committet)
  favicon.svg
vendor/chess.js         Schachregeln (chess.js 0.10.3, lokal statt CDN)
src/tailwind.input.css  Tailwind-Quelle
tests/lessons.test.js   prüft alle Zugfolgen gegen die Schachregeln
docs/CODE-REVIEW.md     Prüfbericht zur Ursprungsversion
```

## Entwicklung

```bash
npm install          # einmalig (nur für Tailwind und Tests nötig)
npm run build:css    # nach Änderungen an Klassen in index.html / assets/*.js
npm test             # prüft alle 22 Lektionen auf legale Züge & Gambit-Markierung
```

Die GitHub-Action (`.github/workflows/ci.yml`) führt die Tests bei jedem Push aus und meldet, wenn `assets/tailwind.css` nicht neu gebaut wurde.

### Neue Lektion hinzufügen

In `assets/lessons.js` ein Objekt ergänzen. Züge in **englischer SAN** angeben (`Nf3`, `Bc4`, `O-O`) – die Anzeige wird automatisch auf deutsche Notation (`Sf3`, `Lc4`) umgestellt. Den eigentlichen Opferzug eines Gambits mit `sac: true` markieren. Danach `npm test` ausführen.

## Bekannte Grenzen

- Die KI bewertet Material und Figurenstellung, kennt aber keine Eröffnungsbibliothek und keine Taktik jenseits ihrer Suchtiefe. Stufe „Stark“ rechnet 3 Halbzüge und kann im Mittelspiel einige Sekunden denken.
- Drag & Drop funktioniert mit der Maus; auf Touch-Geräten wird per Antippen gezogen (Figur antippen, dann Zielfeld).
- Die Hauptlinien sind kurze Lernvarianten, keine vollständige Theorie.

## Lizenzen

- Quellcode: [MIT](LICENSE)
- [chess.js](https://github.com/jhlywa/chess.js) 0.10.3 © Jeff Hlywa – BSD-2-Clause (`vendor/chess.js.LICENSE`)
- Schachfiguren „Cburnett“ von Colin M. L. Burnett, [Wikimedia Commons](https://commons.wikimedia.org/wiki/Category:SVG_chess_pieces) – GPLv2+ / BSD / GFDL

Ursprünglich mit Google Gemini (Canvas) erstellt, anschliessend überarbeitet und getestet.
