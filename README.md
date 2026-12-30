# Joker_checkmate.com ♞

**Schach-Eröffnungen und Gambits interaktiv lernen – direkt im Browser, ohne Konto, Server oder Tracking.**

▶ **Live:** <https://neunerfranzel-oss.github.io/Joker_checkmate/>

Joker_checkmate.com bringt dir 12 klassische Eröffnungen und 10 Gambits bei: erst verstehen und Erklärvideos schauen, dann geführt nachspielen, danach gegen einen von 30 Bots (100–3000 Elo) weiterspielen – mit einem Coach, der dich auf Fehler aufmerksam macht.

## Funktionen

| Bereich | Inhalt |
|---|---|
| **Einstellungen** (⚙️ oben rechts) | **Sprache:** Deutsch, Dansk, English (UK), English (US) – gilt für die ganze Oberfläche, alle Coach-/Bot-Meldungen, alle 22 Lektionen und die Zugnotation (Deutsch/Dänisch S·L·T·D, Englisch N·B·R·Q). **Design:** Pink, Grün, Blau oder Rot – Brett, Logo, Knöpfe und Hintergrund im gewählten Farbton. **Hintergrund:** Standard, Mitternacht, Polarlicht, Neon-Raster, Carbon oder eigene Farbe (Farbwähler). **Schachbrett:** Design-Farbe, Holz, Marmor, Eis, Schiefer, Candy, Neon. **Figuren:** Klassisch, Neon, Gold & Silber, Pastell, Flach, Buchstaben (sprachabhängig: K D T L S B bzw. K Q R B N P). Alles wird im Browser gespeichert |
| **Startseite** | Logo, Einstieg zu Eröffnungen/Gambits, „Weiterlernen“ bei der zuletzt geöffneten Lektion, Lernfortschritt, schnelle Partie gegen einen Bot (Elo und Farbe wählbar), Übersicht aller 22 Lektionen |
| **Erklärung** | Idee, Kernplan, typische Pläne & Fallen, anklickbare Zugfolge mit Brett-Vorschau |
| **Üben** | Hauptlinie per Klick oder Drag & Drop nachspielen, Gegnerzüge laufen automatisch, Tipp-Funktion, Zurück/Reset/Brett drehen |
| **Zug-Vorauswahl** | Eigene Pfeile und Feldmarkierungen zum Planen: rechte Maustaste ziehen = Pfeil, rechte Maustaste klicken = Feld (Umschalt = blau, Alt = orange). Auf Touch-Geräten über „✏️ Markieren“. Springerzüge als L-Pfeil. Vorschläge von Coach, Tipp und Hauptlinie erscheinen als gestrichelte türkise Pfeile |
| **Rochade** | Kurz und lang, per Klick/Ziehen des Königs aufs Zielfeld **oder auf den eigenen Turm**; Rochaderechte werden unter dem Brett angezeigt |
| **Bots** | 30 Gegner von **100 bis 3000 Elo** in 100er-Schritten (Bot 1 = 100 Elo … Bot 30 = 3000 Elo), ab jeder Stellung oder als neue Partie |
| **Coach** | Erinnert dich bei einem Abweichen von der Hauptlinie oder einem schwachen Zug und zeigt den besseren Zug – **zwingt aber nicht**: du kannst zurücknehmen oder weiterspielen. Coach-Niveau 100–3000 Elo einstellbar, abschaltbar |
| **Video** | Erklärvideos von [ChessPage1](https://www.youtube.com/@chesspage1real) direkt bei der passenden Lektion (mit Startzeit), animierter Zug-Abspieler, eigene YouTube-Links, lokale Videodateien |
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
  app.js                Anwendungslogik (Brett, Übungsmodus, Bots, Coach, Video, Einstellungen)
  i18n.js               Übersetzungen der Oberfläche (de, da, en-GB; en-US wird abgeleitet)
  lessons.i18n.js       Übersetzte Lektionstexte (Englisch, Dänisch)
  lessons.js            Lektionsdatenbank – hier neue Eröffnungen ergänzen
  engine.js             Anbindung an Stockfish (UCI über Web Worker)
  puzzles.data.js       200 Lernaufgaben in 10 Stufen (Lichess, CC0)
  online.js             Online-Modus: Login, Lobby, Online-Brett, Chat-Sätze, Rangliste, Archiv
  legal.js              Datenschutz, Kontakt/Impressum, Lizenzen (de, en, da)
  site-config.js        Betreiberangaben (Name, E-Mail, Ort) – hier ausfüllen
  pieces.js             SVG-Schachfiguren
  app.css               eigene Styles
  tailwind.css          kompiliertes Tailwind-CSS (generiert, wird committet)
  favicon.svg
  logo.jpg              Logo (Startseite)
vendor/chess.js         Schachregeln (chess.js 0.10.3, lokal statt CDN)
vendor/stockfish/       Stockfish 18 lite (WebAssembly) + GPLv3-Lizenz + Quellcode (source/)
vendor/LICENSE-cburnett-pieces.txt  Lizenz der Schachfiguren
src/tailwind.input.css  Tailwind-Quelle
tests/                  prüft Zugfolgen, Video-Zuordnungen, UCI-Parser, Übersetzungen und Rechtsseiten
docs/CODE-REVIEW.md     Prüfbericht zur Ursprungsversion
```

## Entwicklung

```bash
npm install          # einmalig (nur für Tailwind und Tests nötig)
npm run build:css    # nach Änderungen an Klassen in index.html / assets/*.js
npm test             # Zugfolgen, Gambit-Markierung, Video-IDs, UCI-Parser, Übersetzungen
```

Die GitHub-Action (`.github/workflows/ci.yml`) führt die Tests bei jedem Push aus und meldet, wenn `assets/tailwind.css` nicht neu gebaut wurde.

### Neue Sprache oder Texte

Alle Oberflächentexte stehen in `assets/i18n.js` (ein Objekt pro Sprache), die Lektionstexte in `assets/lessons.i18n.js`. `npm test` meldet fehlende Schlüssel, abweichende Platzhalter und unvollständige Lektionsübersetzungen. Die Farbdesigns sind in `assets/app.css` als CSS-Variablen definiert (`html[data-theme=…]`).

### Neue Lektion hinzufügen

In `assets/lessons.js` ein Objekt ergänzen. Züge in **englischer SAN** angeben (`Nf3`, `Bc4`, `O-O`) – die Anzeige wird automatisch auf deutsche Notation (`Sf3`, `Lc4`) umgestellt. Den eigentlichen Opferzug eines Gambits mit `sac: true` markieren. Danach `npm test` ausführen.

## Bots, Coach und Engine

- **Engine:** Stockfish 18 lite (WebAssembly, ca. 7 MB) läuft als Web Worker komplett im Browser. Sie wird erst geladen, wenn du gegen einen Bot spielst oder der Coach gebraucht wird. Ist sie nicht verfügbar, springt eine eingebaute Ersatz-KI ein.
- **Bots ab 1400 Elo** nutzen die offizielle Stärkebegrenzung von Stockfish (`UCI_Elo`).
- **Bots unter 1400 Elo:** Stockfish auf niedrigster Stufe plus gezielt eingestreute Zufallszüge (Bot 1: ca. 75 % Zufallszüge, Bot 13: ca. 6 %). Die Elo-Angaben sind hier Richtwerte, keine gemessenen Wertungen.
- **Coach-Niveau:** Bestimmt, ab welchem Verlust sich der Coach meldet (100 Elo: erst ab ca. 3,5 Bauern, 3000 Elo: schon ab ca. 0,3 Bauern) und wie tief er rechnet (6–14 Halbzüge).

## Erklärvideos (ChessPage1)

Zugeordnet sind nur Videos, die die jeweilige Eröffnung nachweislich behandeln (Titel bzw. Videokapitel geprüft), teils mit Startzeit des passenden Kapitels. Für Königsgambit, Schottisches Gambit, Smith-Morra, Budapester, Benko, Englund, Albin, Stafford, Englisch und Schottisch hat der Kanal (Stand Dezember 2026) kein eigenes Video – dort führt ein Link zur Kanalsuche. Neue Videos lassen sich in `assets/lessons.js` unter `LESSON_VIDEOS` eintragen. Die Videos werden nicht im Repo gespeichert, sondern beim Klick über youtube-nocookie.com eingebettet.

## Gestaltung und Abgrenzung

Joker_checkmate.com verwendet eine eigene Gestaltung (vier Farbdesigns Pink/Grün/Blau/Rot mit passender Oberfläche, eigene Pfeil- und Markierungsdarstellung) und eigenen Programmcode für Brett, Pfeile und Coach. Es werden keine Grafiken, Icons, Sounds oder Bibliotheken anderer Schachplattformen verwendet. Funktionen wie Pfeile, Feldmarkierungen, Bots oder Zugbewertungen sind allgemein übliche Schachfunktionen.

## Online spielen (Konten, Elo, Rangliste)

Unter **Online** (`#online`) spielt man mit einem Konto (Anmeldung mit Google) gegen andere Menschen:

- Gegnersuche für Bullet (1 min), Blitz (3 min) und Rapid (10 min) oder Einladung eines Freundes per Link
- Elo nach Stufen (Start 100; siehe `assets/elo.js`), Joker_checkmate-Rangliste (auch auf der Startseite), Profile mit Spielverlauf und Elo-Verlauf
- Vorzüge (Premoves) wie auf chess.com – abschaltbar in den Einstellungen; Ergebnisfenster mit Elo-Änderung, das Brett bleibt stehen
- Konten lassen sich von Hand sperren (die automatische Anti-Cheat-KI in `tools/anticheat/` ist deaktiviert)
- Remis anbieten, aufgeben, abbrechen (vor dem 2. Zug), Zeitüberschreitung
- Chat mit 10 vorgegebenen Sätzen (kein freier Text – auch Kinder spielen mit)
- Lernfortschritt (Lektionen und Lernaufgaben) wird auf allen Geräten synchronisiert
- Konto jederzeit löschbar

Technik: Supabase (Datenbank in der EU, Realtime, Login) plus Edge Function, die jeden Zug und die Uhr prüft. Einrichtung Schritt für Schritt: [docs/ONLINE-SETUP.md](docs/ONLINE-SETUP.md). Ohne Einrichtung zeigt der Bereich nur einen Hinweis; alles andere bleibt unverändert.

## Elo gegen Bots

Partien gegen die Bots und chess_joker zählen für eine eigene Elo (Start 100, gespeichert im Browser, bei Anmeldung auf allen Geräten). Gewinnt der Schwächere, gibt es viele Punkte (Unterschied 1–9: 10, 10–30: 50, … ab 1001: 100), gewinnt der Stärkere, wenige. Zurücknehmen macht die Partie ungewertet. Nach Matt erscheint ein Ergebnisfenster mit der Elo-Änderung; das Brett bleibt stehen.

## Partien auf Zeit & Weltranglisten

- **Auf Zeit spielen:** Bullet (1 min), Blitz (3 min) und Rapid (10 min) – auf der Startseite (mit dem dort gewählten Gegner und der Farbe) oder im Üben-Tab. Schachuhren neben dem Brett, unter 10 Sekunden mit Zehnteln; wer die Zeit überschreitet, verliert (Remis, wenn der Gegner nur noch den König hat). Coach und Zurücknehmen sind bei Partien auf Zeit aus; die Bots teilen sich ihre Bedenkzeit ein.
- **Weltranglisten:** Link-Knöpfe auf der Startseite zu den FIDE-Toplisten (klassisch, Frauen, Junioren, Schnellschach, Blitz), zu Live-Ratings (2700chess), Chess.com, Lichess und zur Engine-Rangliste CCRL. Sie öffnen sich in einem neuen Tab; beim Laden der Seite wird keine Verbindung zu diesen Seiten aufgebaut.

## chess_joker

Der Knopf **Play Joker** auf der Startseite startet eine Partie gegen **chess_joker**: Stockfish 18 ohne Elo-Begrenzung (Skill Level 20, 2,5 s Bedenkzeit pro Zug) – die stärkste Stufe, die im Browser möglich ist. chess_joker kommentiert seine Züge mit Sprüchen und ist auch im Bot-Menü wählbar. Er ist so stark wie Stockfish im Browser, nicht stärker (Einzelkern-WebAssembly mit kleinem Netz; die Desktop-Version von Stockfish ist deutlich stärker).

Gegen chess_joker steht eine animierte Joker-Figur über dem Brett: Solange du überlegst, jongliert sie 3–5 Bälle (je länger du denkst, desto mehr) und kommentiert in einer Sprechblase. chess_joker rechnet in deiner Bedenkzeit voraus (Stockfish-Zugvorhersage, „Pondern“): Spielst du den erwarteten Zug, antwortet er sofort.

Das Bild `assets/chess-joker.svg` ist eine eigene Zeichnung (Hofnarr als Spielkarte); die Schachfiguren darin sind die Cburnett-Figuren (BSD).

## Lernaufgaben

Über **Lernaufgaben** (Navigation, Startseite oder `#aufgaben`) gibt es 10 Stufen mit je 20 Taktikaufgaben, sortiert nach Schwierigkeit:

| Stufe | Elo | Stufe | Elo |
|---|---|---|---|
| 1. Basics | 100–500 | 6. Meister | ≈ 2200+ |
| 2. Beginner | 600–900 | 7. FIDE-Meister | ≈ 2300+ |
| 3. Anfänger | 1000–1500 | 8. Woman Grandmaster | ≈ 2350+ |
| 4. Fortgeschritten | 1600–2000 | 9. Internationaler Meister | ≈ 2400+ |
| 5. Fortgeschritten 2 | 2100–2200 | 10. Grossmeister | ≈ 2500+ |

Der Gegner macht den ersten Zug, danach findet man die Lösung; Gegenzüge kommen automatisch. Falsche Züge werden zurückgenommen, dazu gibt es Tipp, Lösung und Motive (Gabel, Fesselung, Grundreihenmatt …). Der Fortschritt (★ ohne Hilfe, ✓ mit Hilfe) wird lokal gespeichert.

Die Aufgaben stammen aus der [Lichess-Puzzle-Datenbank](https://database.lichess.org/#puzzles) (CC0, gemeinfrei) und sind nach deren Aufgabenwertung den Stufen zugeordnet (`assets/puzzles.data.js`). Jede Aufgabe wird von `tests/puzzles.test.js` gegen die Schachregeln geprüft.

## Rechtliches und Datenschutz

Die Website enthält im Fussbereich **Datenschutz**, **Kontakt & Impressum** und **Lizenzen & Quellen** (Deutsch massgebend, dazu Englisch und Dänisch; direkt erreichbar über `#datenschutz`, `#impressum`, `#lizenzen`).

- Beim Seitenaufruf werden keine Verbindungen zu Dritten aufgebaut: keine Cookies, kein Tracking, keine externen Schriften oder CDNs. Nur GitHub Pages als Hoster erhält technisch bedingt die IP-Adresse.
- YouTube-Videos laden erst nach ausdrücklicher Zustimmung (Zwei-Klick-Lösung, youtube-nocookie.com). Die Zustimmung lässt sich in der Datenschutzerklärung widerrufen; dort können auch alle lokal gespeicherten Daten gelöscht werden.
- **Betreiberangaben** (Name, E-Mail, Ort) stehen zentral in `assets/site-config.js`. Solange sie leer sind, verweist die Seite auf das GitHub-Konto und GitHub Issues. Das Schweizer DSG (Art. 19) und die DSGVO verlangen die Identität und Kontaktdaten des Verantwortlichen – die Felder sollten deshalb vor einer breiteren Veröffentlichung ausgefüllt werden.

Die Texte sind eine sorgfältige Vorlage, aber keine Rechtsberatung.

## Bekannte Grenzen
- Drag & Drop funktioniert mit der Maus; auf Touch-Geräten wird per Antippen gezogen (Figur antippen, dann Zielfeld).
- Die Hauptlinien sind kurze Lernvarianten, keine vollständige Theorie.

## Lizenzen

- Quellcode: [MIT](LICENSE)
- [chess.js](https://github.com/jhlywa/chess.js) 0.10.3 © Jeff Hlywa – BSD-2-Clause (`vendor/chess.js.LICENSE`)
- [Stockfish](https://github.com/official-stockfish/Stockfish) 18 / [Stockfish.js](https://github.com/nmrugg/stockfish.js) 18.0.8 – **GPLv3** (`vendor/stockfish/LICENSE-GPL-3.0.txt`). Unverändert übernommen; der vollständige Quellcode dieser Version liegt in `vendor/stockfish/source/` bei. Die Engine läuft als eigenständiges Programm im Web Worker und kommuniziert nur über UCI-Textbefehle.
- Erklärvideos: © ChessPage1, eingebettet über YouTube (nicht Teil dieses Repos)
- Schachfiguren „Cburnett“ von Colin M. L. Burnett, [Wikimedia Commons](https://commons.wikimedia.org/wiki/Category:SVG_chess_pieces) – verwendet unter der BSD-Lizenz (`vendor/LICENSE-cburnett-pieces.txt`; alternativ GPL/GFDL). Die Figuren-Designs Neon, Gold & Silber, Pastell und Flach sind per CSS umgefärbte Varianten dieses Satzes; die Buchstaben-Figuren sind eine Eigenentwicklung

Ursprünglich mit Google Gemini (Canvas) erstellt, anschliessend überarbeitet und getestet.

### Versionsnummer bei Änderungen

In `index.html` tragen alle eingebundenen Dateien den Zusatz `?v=…`. Nach Änderungen an JS/CSS diesen Wert erhöhen, damit Browser nicht eine alte, zwischengespeicherte Datei mit einer neuen Seite kombinieren.


## Look & chess.com

- Standard-Design „Klassik“ (grün/graphit) mit Seitenleiste links (Desktop) bzw. Navigationsleiste unten (Handy), Spielerleisten mit Avatar und Uhr, 3D-Knöpfen und Zugliste. Pink/Grün/Blau/Rot bleiben in den Einstellungen wählbar.
- Startseite: Knopf „Test your skill“ → chess.com (externer Link, neuer Tab).
- Nach einem gelernten Gambit erscheint „Wanna test in a real game?“: Ja öffnet chess.com, Nein führt zur Startseite.

## Spielen-Übersicht & Bot-Charaktere

- Grosser „Spielen“-Knopf in der Navigation (Handy: Mitte der unteren Leiste, Desktop: Seitenleiste) öffnet eine Übersicht mit Coach, Eröffnungen, Gambits, Lernaufgaben, Online, chess.com und allen Bots inkl. chess_joker (Farbe und Bedenkzeit wählbar).
- `assets/bots.js`: 30 Bot-Charaktere (100–3000 Elo) mit eigenem, selbst gezeichnetem SVG-Gesicht, Namen, Kurzbeschreibung und Sprüchen (de/en/da) – Begrüssung, gelegentlich nach Zügen, bei Sieg/Niederlage/Remis in einer Sprechblase am Brett.
- Kleine Linien-Symbole auf den Knöpfen (CSS-Masken, `data-ico`).
