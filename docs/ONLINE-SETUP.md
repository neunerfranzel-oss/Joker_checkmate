# Online-Modus einrichten (Supabase + Google-Login)

Die Website selbst bleibt auf GitHub Pages. Für Konten, Online-Partien, Rangliste, Chat-Sätze und Fortschritt-Sync kommt **Supabase** dazu (Gratis-Stufe genügt für den Anfang). Solange die Schritte unten nicht erledigt sind, zeigt der Bereich „Online“ nur „Online-Modus wird gerade eingerichtet“ – alles andere funktioniert wie bisher.

Dauer: etwa 30–45 Minuten. Die Konten bei Supabase und Google musst du selbst eröffnen.

## 1. Supabase-Projekt anlegen

1. Auf [supabase.com](https://supabase.com) ein Konto erstellen und **New project** wählen.
2. Name: `joker-checkmate`, Datenbank-Passwort sicher aufbewahren, **Region: Central EU (Frankfurt)** (wichtig für den Datenschutz).
3. Nach dem Erstellen unter **Project Settings → API** notieren:
   - **Project URL** (z. B. `https://abcd1234.supabase.co`)
   - **anon public** Key (lang, beginnt mit `eyJ…`). Dieser Key ist öffentlich gedacht.
   - Den **service_role** Key niemals weitergeben oder in die Website schreiben.

## 2. Datenbank anlegen

1. Im Dashboard **SQL Editor → New query** öffnen.
2. Den ganzen Inhalt von [`supabase/schema.sql`](../supabase/schema.sql) einfügen und **Run** klicken.
3. Kontrolle: Unter **Table Editor** gibt es jetzt `profiles`, `games`, `game_chat`, `progress`, `cheat_reports` und die Ansicht `leaderboard`.

## 3. Server-Funktion „play“ bereitstellen

Variante A – im Browser:

1. **Edge Functions → Deploy a new function → Via Editor**.
2. Name: `play`.
3. Zwei Dateien anlegen und den Inhalt aus dem Repository einfügen:
   - `index.ts` ← [`supabase/functions/play/index.ts`](../supabase/functions/play/index.ts)
   - `logic.mjs` ← [`supabase/functions/play/logic.mjs`](../supabase/functions/play/logic.mjs)
4. **Deploy** klicken.

Variante B – mit der Kommandozeile (im Repository-Ordner):

```bash
npx supabase login
npx supabase link --project-ref <deine-projekt-ref>
npx supabase functions deploy play
```

Optional: Unter **Edge Functions → Secrets** `ALLOWED_ORIGINS` setzen, falls die Seite später unter einer eigenen Domain läuft (z. B. `https://neunerfranzel-oss.github.io,https://joker-checkmate.com`).

## 4. Anmeldung mit Google

1. In der [Google Cloud Console](https://console.cloud.google.com/) ein Projekt anlegen.
2. **APIs & Services → OAuth consent screen**: Typ *External*, App-Name `Joker_checkmate`, Support-E-Mail, Link zur Datenschutzerklärung (`https://neunerfranzel-oss.github.io/Joker_checkmate/#datenschutz`). Als Bereiche reichen `email`, `profile`, `openid`.
3. **Credentials → Create credentials → OAuth client ID** → *Web application*.
   - **Authorized redirect URI**: `https://<deine-projekt-ref>.supabase.co/auth/v1/callback`
4. Client-ID und Client-Secret kopieren.
5. In Supabase: **Authentication → Sign In / Providers → Google** aktivieren, Client-ID und Secret einfügen, speichern.
6. In Supabase: **Authentication → URL Configuration**:
   - **Site URL**: `https://neunerfranzel-oss.github.io/Joker_checkmate/`
   - **Redirect URLs**: `https://neunerfranzel-oss.github.io/Joker_checkmate/**`

## 5. Website verbinden

In [`assets/site-config.js`](../assets/site-config.js) eintragen:

```js
supabaseUrl: 'https://abcd1234.supabase.co',
supabaseAnonKey: 'eyJ…',
```

Ausserdem `operatorName` und `email` ausfüllen: Mit Konten werden Personendaten bearbeitet, die Datenschutzerklärung braucht dann einen erreichbaren Verantwortlichen.

Committen und pushen – nach 1–2 Minuten ist der Online-Modus live.

## 6. Anti-Cheat-KI aktivieren

Die Prüfung läuft als GitHub Action alle 15 Minuten (`.github/workflows/anticheat.yml`) und braucht zwei Repository-Secrets:

1. Auf GitHub im Repository **Settings → Secrets and variables → Actions → New repository secret**.
2. `SUPABASE_URL` = Project URL (wie oben).
3. `SUPABASE_SERVICE_ROLE_KEY` = **service_role** Key aus Supabase (Project Settings → API). Nur hier eintragen – nie in die Website.
4. Unter **Actions → Anti-Cheat → Run workflow** einmal von Hand starten und im Protokoll prüfen, dass „Keine neuen Partien“ oder „… Partien geprüft“ erscheint.

Regeln (in `tools/anticheat/rules.mjs`): Gewertet werden Partien mit mindestens 20 eigenen Zügen nach der Eröffnung. Verdächtig ist ein Spieler nur, wenn er im Schnitt höchstens 0,12 Bauern pro Zug verliert **und** mindestens 85 % Engine-Bestzüge spielt – das schaffen Menschen praktisch nie. Folge: 1. Mal 7 Tage Sperre, 2. Mal dauerhaft; die Gegner bekommen verlorene Elo zurück. Jede Sperre steht in der Tabelle `cheat_reports` (im Supabase-Dashboard einsehbar). Eine Sperre aufheben: in `profiles` bei dem Konto `banned_until` leeren bzw. `ban_permanent` auf `false` setzen.

Hinweis: GitHub pausiert geplante Actions, wenn im Repository 60 Tage lang nichts passiert – dann unter **Actions** wieder aktivieren.

## Was wo passiert

| Teil | Datei | Aufgabe |
|---|---|---|
| Datenbank | `supabase/schema.sql` | Tabellen, Zugriffsregeln (RLS), Gegnersuche, Einladung, Realtime |
| Server | `supabase/functions/play/index.ts` | prüft jeden Zug, die Uhr, Remis/Aufgabe/Zeit, berechnet Elo, löscht Konten |
| Spiellogik | `supabase/functions/play/logic.mjs` | reine Funktionen, getestet in `tests/online.test.js` |
| Browser | `assets/online.js` | Login, Lobby, Brett, Uhren, Vorzüge, Chat-Sätze, Rangliste, Profile, Spielverlauf, Ergebnisfenster, Fortschritt-Sync |
| Anti-Cheat | `tools/anticheat/` | Stockfish-Analyse beendeter Partien, Sperren, Elo-Ausgleich |

Sicherheit: Clients können Profile, Elo und Partien nicht direkt ändern – nur die Server-Funktion mit der Service-Rolle. Der Chat erlaubt nur 10 vorgegebene Sätze (Schutz von Kindern). Spielernamen werden geprüft (3–20 Zeichen, einfache Sperrliste); echte Namen und E-Mails sind nie öffentlich.

## Kosten

Die Gratis-Stufe von Supabase reicht für einige hundert aktive Spieler. Inaktive Gratis-Projekte werden nach einer Woche ohne Zugriffe pausiert und lassen sich im Dashboard wieder starten.
