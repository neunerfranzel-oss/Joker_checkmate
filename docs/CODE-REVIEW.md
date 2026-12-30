# Code-Review: chess.n9 (Gemini-Canvas-Version → Repository-Version)

Geprüft wurde die aus Gemini exportierte Einzeldatei `chess_n9.html` (≈ 208 KB). Die Repository-Version wurde mit Unit-Tests (34 Fälle) und einem automatisierten Browser-Test (Chromium, Desktop & Mobil) geprüft.

## 1. Kritisch – vor der Veröffentlichung behoben

| # | Problem | Auswirkung | Lösung |
|---|---|---|---|
| 1 | **Gemini-Fremdcode im Export.** Die Download-Funktion speichert das *laufende* DOM, darin enthalten: 12 von Gemini injizierte Skripte (Screenshot-Bridge, Firebase-Auth-Bridge, Konsolen-Weiterleitung an `window.parent`, WebSocket-/Mikrofon-Abfangung) samt Firebase-Konfiguration des Gemini-Projekts. | Fremder, unnötiger Code und fremde Projekt-Schlüssel im öffentlichen Repo. | Entfernt; Quelltext sauber neu aufgebaut. Download-Funktion entfernt (das Repo ist jetzt die Quelle). |
| 2 | **Info-Dialog beim Start offen.** Im Export fehlte `hidden` am Dialog (er war beim Speichern geöffnet). | Jeder Besucher sieht zuerst ein Overlay. | Standardmässig ausgeblendet; schliessbar per Esc / Klick daneben. |
| 3 | **Lettisches Gambit falsch.** Zugfolge war `1.e4 f5 2.exf5` (= Duras-/„Fred“-Eröffnung), die Beschreibung sprach aber von `1.e4 e5 2.Sf3 f5`. | Falscher Lehrinhalt. | Korrigiert: `1.e4 e5 2.Sf3 f5 3.Sxe5 Df6 4.d4 d6 5.Sc4 fxe4`. |
| 4 | **Französisch: Brett nach Lektionsende bedienbar.** Endet die Linie mit einem Gegnerzug, durfte man weiterziehen; der Zug wurde intern ausgeführt, aber nicht angezeigt. | Brett und interner Zustand laufen auseinander. | Eingabe nach Lektionsende gesperrt; Züge werden erst nach Legalitäts- und Hauptlinienprüfung ausgeführt. |
| 5 | **Figur des Gegners per Drag & Drop ziehbar** (in den 450 ms, in denen der Gegnerzug aussteht). | Gegnerzug doppelt/Lektion durcheinander. | Zentrale Prüfung `canPlayerMove()` für Klick *und* Drop. |
| 6 | **„Brett drehen“ im KI-Modus tauschte die Seiten.** Die Spielerfarbe hing an der Brettausrichtung. | Nach dem Drehen spielte man plötzlich die Farbe der KI. | Spielerfarbe (`playerColor`) von der Ansicht (`orientation`) getrennt. |
| 7 | **„Zurück“ blockierte Schwarz-Lektionen.** Nach dem Zurücknehmen bis zum Anfang zog der Gegner (Weiss) nicht mehr. | Lektion hing fest. | Zurück bis der Lernende wieder am Zug ist; Gegnerzug wird automatisch nachgeholt. |

## 2. Mittel – behoben

| # | Problem | Lösung |
|---|---|---|
| 8 | KI unnötig langsam: In jedem Suchknoten liefen `game_over()`/`in_draw()` von chess.js, die für die Stellungswiederholung jedes Mal die ganze bisherige Partie nachspielen – je länger die Partie, desto langsamer. | Suche ohne diese Aufrufe, Matt/Patt über „keine legalen Züge“, Schlagzüge zuerst. Gemessen in einer Mittelspielstellung auf Stufe 3: ca. 40 % schneller; der Abstand wächst mit der Partielänge. |
| 9 | KI rein materialbasiert → planlose Züge (z. B. frühes `Df3`). | Figuren-Feld-Tabellen ergänzt; Matt-in-1 wird auf jeder Stufe gespielt. |
| 10 | Coach-Bewertung verglich nur Material *direkt nach* dem Zug – eine eingestellte Figur galt als „Ausgezeichnet“. | Bewertung gegen den besten Zug der Stellung, inkl. bester Gegnerantwort. |
| 11 | Gambit-Badge per Textsuche (`note` enthält „gambit“): Beim Albin-Gegengambit wurde 3.c4 („Damengambit.“) als Gambit-Opfer markiert; beim Smith-Morra der falsche Zug (d4 statt c3). | Explizites Feld `sac: true` je Lektion; Test prüft genau einen Opferzug pro Gambit durch die richtige Seite. |
| 12 | Drag & Drop: Brett wurde im `dragstart` neu gezeichnet → in einigen Browsern bricht das Ziehen ab. | Neuzeichnen nach dem Drag-Start. |
| 13 | Abhängigkeit von `cdn.tailwindcss.com` (laut Tailwind nicht für Produktion) und chess.js-CDN; der im Kommentar versprochene „Legal-Move-Fallback“ existierte nicht → ohne CDN keine App. | Tailwind lokal kompiliert (15 KB statt ~300 KB Laufzeit-Compiler), chess.js lokal unter `vendor/`. |
| 14 | Google Fonts eingebunden (Übertragung der IP-Adresse an Google, DSGVO/DSG-Thema). | Entfernt; System-Schriftstapel mit Inter, falls installiert. |
| 15 | YouTube-Einbettung: Regex liess beliebige Zeichen in der ID zu (Self-XSS), `youtube.com` setzt sofort Cookies. | Strikte ID-Prüfung (`[A-Za-z0-9_-]{11}`), Einbettung über `youtube-nocookie.com`, Shorts/Embed/youtu.be-Links unterstützt, ungültige Eingabe markiert. |
| 16 | `localStorage` ohne Fehlerbehandlung (privater Modus / defekter Eintrag → App startet nicht). | `try/catch` beim Lesen und Schreiben. |
| 17 | Objekt-URLs lokaler Videos wurden nie freigegeben. | Alte URL wird beim Laden eines neuen Videos freigegeben. |

## 3. Kosmetik / Barrierefreiheit – behoben

- Zoom auf Mobilgeräten war gesperrt (`maximum-scale=1, user-scalable=no`) → entfernt.
- Gesamte Seite war nicht markierbar (`user-select: none` auf `body`) → nur noch Brett und Buttons.
- ARIA-Rollen für Tabs und Dialoge, `aria-live` für Coach-Feedback, Labels für Eingabefelder, sichtbarer Fokusrahmen, `type="button"` überall.
- Remis-Gründe (Patt, Wiederholung, Material, 50 Züge) werden einzeln benannt; Matt im Vorteilsbalken korrekt dargestellt.
- Markenbezug „Chess.com“ aus der Oberfläche entfernt (Markenrecht).
- Lizenzhinweise für chess.js und die Cburnett-Figuren ergänzt (beide verlangen Namensnennung).

## 4. Bewusst nicht geändert

- **chess.js 0.10.3** bleibt (stabil, alle Funktionen vorhanden). Ein Upgrade auf 1.x würde die API ändern (`game_over` → `isGameOver` usw.).
- **Deutsche Rechtschreibung mit „ß“** (wie von Gemini erzeugt) – bei Wunsch auf Schweizer Schreibweise umstellbar.
- Inhaltliche Vertiefung der Lektionen (längere Theorie, Nebenvarianten) – Datenstruktur ist dafür vorbereitet.

## 5. Erweiterung Dezember 2026: Bots, Coach, Erklärvideos

- **30 Bots (100–3000 Elo):** Stockfish 18 lite als Web Worker (`assets/engine.js`). Ab 1400 Elo offizielle `UCI_Elo`-Begrenzung, darunter niedrigste Stufe plus Zufallszüge. Ersatz-KI, falls die Engine nicht lädt. Asynchrone Antworten werden über einen Spiel-Zähler verworfen, wenn inzwischen zurückgenommen oder neu gestartet wurde.
- **Coach:** Ein falscher Zug wird nicht mehr abgelehnt, sondern ausgeführt. Der Coach erinnert an die Hauptlinie bzw. nennt den besseren Zug samt Verlust in Bauern. „Zug zurücknehmen“ führt zurück in den Lernmodus, „Trotzdem weiterspielen“ lässt den Bot antworten. Das Coach-Niveau (100–3000 Elo) steuert die Meldeschwelle (3,5 → 0,3 Bauern) und die Rechentiefe (6 → 14 Halbzüge). „Tipp“ funktioniert jetzt auch gegen Bots.
- **Erklärvideos ChessPage1:** pro Lektion geprüfte Zuordnung mit Kapitel-Startzeit; Einbettung erst auf Klick (youtube-nocookie.com).
- **Getestet:** 37 Unit-Tests; Browser-Test u. a. für Abweichung → Erinnerung → Zurücknehmen/Weiterspielen, Coach-Warnung bei 1.f3 (Coach 3000), Bot 30 antwortet in ca. 1 s, Einstellungen bleiben nach Neuladen erhalten.

## 6. Erweiterung Dezember 2026: Zug-Vorauswahl, Rochade-Komfort, eigene Gestaltung

- **Abgrenzung zu bestehenden Plattformen:** Die von Gemini übernommenen, als „Chess.com-inspiriert“ bezeichneten Hintergrundfarben (#262421 / #312e2b / #3d3a36) wurden durch eine eigene violett-graue Palette ersetzt (#1f1a26 / #2a2433 / #3a3245), die warmen Grautöne durch neutrale. Zusammen mit Brett weiss/pink ergibt das ein eigenständiges Gesamtbild.
- **Zug-Vorauswahl:** Eigenentwicklung als SVG-Overlay über dem Brett (bewusst keine GPL-Brettbibliothek wie Chessground, damit der eigene Code MIT bleibt). Rechte Maustaste: Pfeil ziehen bzw. Feld markieren, Umschalt/Alt für weitere Farben, Linksklick räumt auf, eigener Zug löscht die Planung. Stift-Modus für Touch. Springerpfeile im L-Weg, korrekt bei gedrehtem Brett. Eigene Darstellung (violett/blau/orange, abgerundete Linien, eingerückte Spitze, Feldmarkierung als abgerundetes Quadrat).
- **Vorschlagspfeile (türkis, gestrichelt):** „Tipp“ (Lern- und Bot-Modus), Coach-Warnung „Besser wäre …“, Abweichen von der Hauptlinie und Klick auf einen Zug der Zugfolge (nächster Hauptlinienzug). Der Pfeil bleibt nach „Zug zurücknehmen“ stehen.
- **Rochade:** war bereits vollständig vorhanden (chess.js prüft alle Regeln). Neu: König auf eigenen Turm klicken oder ziehen; Turmfeld wird als Ziel markiert; Anzeige der Rochaderechte unter dem Brett.
- **Getestet:** Pfeile/Markierungen inkl. Umschalten und Löschen, gedrehtes Brett, Stift-Modus mit Maus und Touch-Emulation (Pixel 7), Rochade per Turm-Klick, Vorschlagspfeile; Regressionstest für Bots/Coach.

## 7. Erweiterung Dezember 2026: Einstellungen, Sprachen, Farbdesigns, neuer Name

- **Name:** App heisst jetzt „Joker_checkmate.com“ (Kopfzeile, Titel, Info, Fusszeile, Lizenz). Logo ohne „N9“ (Königsfuss symmetrisch ergänzt).
- **Einstellungen (⚙️ oben rechts):** Sprache und Design, sofort wirksam, im Browser gespeichert; Startwert der Sprache aus den Browsereinstellungen.
- **Sprachen:** Deutsch, Dänisch, Englisch (UK), Englisch (US, automatisch aus UK abgeleitet: Defense, center, color …). Übersetzt sind alle statischen Texte, alle Meldungen von Coach und Bots, Badges, Video-Bereich, Startseite und alle 22 Lektionen (Name, Kurztext, Idee, Plan, jeder Zugkommentar). Zugnotation passt sich an (S/L/T/D bzw. N/B/R/Q). Sprachwechsel lässt eine laufende Partie unverändert; auch die aktuell angezeigte Coach-Meldung wird neu übersetzt.
- **Farbdesigns Pink/Grün/Blau/Rot:** alle Farben über CSS-Variablen (Tailwind-Theme `accent`/`ui`); Brett, Markierungen, Hintergrund, Knöpfe, Favicon und – per Farbtonverschiebung – das Logo folgen dem Design.
- **Tests:** zusätzlicher Test `tests/i18n.test.js` (gleiche Schlüssel in allen Sprachen, gleiche Platzhalter, alle verwendeten Schlüssel vorhanden, Lektionen vollständig übersetzt, US-Schreibweise).

## 8. Erweiterung Dezember 2026: Hintergrund, Brett- und Figuren-Designs

- **Hintergrund:** 5 Vorlagen (Standard, Mitternacht, Polarlicht, Neon-Raster, Carbon) plus eigene Farbe per Farbwähler (Verlauf zur dunkleren Variante).
- **Schachbrett:** 7 Designs (folgt Farbdesign, Holz, Marmor, Eis, Schiefer, Candy, Neon) über CSS-Variablen am Brett-Element; Markierungen, letzter Zug und Koordinaten passen sich an.
- **Figuren:** 6 Designs. Neon, Gold & Silber, Pastell und Flach färben den Cburnett-Satz per CSS um (keine fremden Grafiken), Buchstaben-Figuren sind eigene SVGs mit sprachabhängigen Kürzeln.
- **Einstellungen:** Kacheln mit Live-Vorschau; alles wird gespeichert und beim Laden ohne Aufblitzen angewendet.
- **Zwischenspeicher:** Alle JS/CSS-Dateien tragen einen Versionsparameter (`?v=…`), damit nach Updates keine alte Programmdatei mit einer neuen Seite kombiniert wird (Ursache des nicht reagierenden Einstellungs-Knopfs).

## 9. Veröffentlichung: Datenschutz, Impressum, Lizenzen (Dezember 2026)

- **Datenschutzerklärung** (DSG Art. 19 / DSGVO Art. 13) in Deutsch, Englisch, Dänisch: Verantwortlicher, Hosting GitHub Pages (IP-Logs bei GitHub, USA, Data Privacy Framework), localStorage-Inhalte, lokale Engine, YouTube, externe Links, Betroffenenrechte, EDÖB.
- **Zwei-Klick-Lösung für YouTube:** Kein Player und keine Verbindung zu Google, bevor man „Video laden“ klickt; optional „künftig ohne Nachfrage“. Widerruf und „Lokale Daten löschen“ direkt in der Datenschutzerklärung. Getestet: Beim Seitenaufruf und im Video-Tab bis zum Klick keine Anfrage an fremde Hosts.
- **Kontakt & Impressum:** privates, nicht-kommerzielles Projekt (keine Impressumspflicht nach UWG Art. 3 Abs. 1 lit. s, da kein Geschäftsverkehr), Haftungsausschluss, Hinweis auf fehlende Verbindung zu Chess.com, Lichess, YouTube, ChessPage1.
- **Lizenzen:** GPLv3-Quellcode von Stockfish.js 18.0.8 liegt als ZIP bei (`vendor/stockfish/source/`), Cburnett-Figuren mit BSD-Lizenztext (`vendor/LICENSE-cburnett-pieces.txt`), Übersicht aller Komponenten auf der Website.
- **Offen:** Betreiberangaben in `assets/site-config.js` (Name, E-Mail, Ort). Bis dahin Verweis auf GitHub-Konto und Issues.

## 10. Lernaufgaben (Dezember 2026)

- 200 Aufgaben aus der Lichess-Puzzle-Datenbank (CC0), je 20 pro Stufe nach Lichess-Wertung (Basics ≈ 470–635 bis Grossmeister ≈ 2750–2950), bevorzugt beliebte Aufgaben mit vielen Spielen und gemischten Motiven.
- Ablauf: Gegnerzug, dann Lösung; jeder sofort mattsetzende Zug zählt ebenfalls als richtig. Fortschritt in `chess_n9_puzzles_v1` (localStorage, wird von „Lokale Daten löschen“ erfasst).
- Tests: alle Züge legal, Matt-Aufgaben enden matt, durchschnittliche Wertung steigt je Stufe, Stufen und Motive in allen Sprachen übersetzt.

## 11. Online-Modus (Dezember 2026)

- Architektur: statische Seite (GitHub Pages) + Supabase (Postgres mit Row Level Security, Realtime, Google-Login) + Edge Function `play`. Clients haben nur Lesezugriff auf Profile/Partien; Schreiben ausschliesslich über die Funktion (Service-Rolle). Eigener Fortschritt und Chat-Sätze dürfen Clients direkt schreiben (RLS: nur eigene Zeilen, nur Codes 1–10, max. 60 pro Partie).
- Server prüft Züge mit chess.js (Neuaufbau aus der Zugliste, dadurch auch Dreifach-Wiederholung), Uhr serverseitig (läuft ab dem 2. Halbzug), Zeitanspruch nur bei tatsächlich 0, Remis bei Zeitüberschreitung ohne Mattmaterial, Elo (K 40/20). Optimistische Sperre über `ply` + `status` gegen doppelte Züge.
- Gegnersuche atomar in SQL (`FOR UPDATE SKIP LOCKED`), Suchen ohne Ping > 30 s werden übergangen. Einladung per Link (`#online/<id>`).
- Kinderschutz: keine freien Texte, Spielername statt Klarname, Hinweis „unter 16 nur mit Erlaubnis der Eltern“, Konto löschbar.
- Tests: `tests/online.test.js` (Logik + Schema in PGlite inkl. RLS), Browser-Test mit nachgebautem Supabase-Client (zwei Spieler: Suche, Züge, Chat, Remis, Elo, Archiv, Rangliste, Einladung, Abbruch). Die Edge Function ist mit `deno check` typgeprüft.
- Einrichtung: docs/ONLINE-SETUP.md.

## 12. Elo-Stufen, Vorzüge, Ergebnisfenster, Profile, Anti-Cheat (Dezember 2026)

- Elo nach Vorgabe des Betreibers (assets/elo.js, identisch in logic.mjs; tests/elo.test.js vergleicht beide): Start 100, Überraschungssieg 10/50/60/70/80/90/100 nach Unterschied, Favoritensieg 10/8/6/4/2/1, Remis ab 10 Unterschied ¼ des Überraschungswerts, Untergrenze 0, Gewinn = Verlust.
- Vorzüge (assets/premove.js): geometrische Ziele, mehrere hintereinander, Ausführung sobald am Zug, sonst verfallen alle; Rechtsklick/Klick ins Leere löscht. Bots und Online.
- Ergebnisfenster für Bots und Online, Brett bleibt stehen; Bot-Elo lokal (ungewertet nach Zurücknehmen/Lektion).
- Profile: öffentliche beendete Partien (RLS), Spielverlauf, Elo-Verlauf aus white/black_elo + diff; Rangliste über View ohne gesperrte Konten.
- Anti-Cheat: GitHub Action alle 15 min, Stockfish Tiefe 14, ACPL ≤ 12 und ≥ 85 % Bestzüge über ≥ 20 Züge (ohne Eröffnung, entschiedene und erzwungene Züge); Sperre 7 Tage / dauerhaft, Elo-Rückerstattung, Bericht in cheat_reports; Server verweigert gesperrten Konten neue Partien. Selbsttest in der CI. Recht auf menschliche Überprüfung in der Datenschutzerklärung.

## 13. Anti-Cheat deaktiviert (Dezember 2026)

Auf Wunsch abgeschaltet: geplante Action `anticheat.yml` und CI-Selbsttest entfernt, Hinweis in der Datenschutzerklärung gestrichen, Sperrtexte ohne Verweis auf die KI. Code und Tests in `tools/anticheat/` bleiben erhalten, werden aber nicht ausgeführt. Manuelle Sperren über `profiles.banned_until` / `ban_permanent` wirken weiterhin.
