# Eigene Domain: joker-checkmate.com

Ein Unterstrich ist in Domainnamen nicht erlaubt, darum heisst die Adresse **joker-checkmate.com** (mit Bindestrich). Der Name der Seite bleibt „Joker_checkmate“.
Stand 1.1.2027: Die Domain war laut der .com-Registry (Verisign RDAP) noch nicht registriert.

## Überblick

| Teil | Wer | Kosten |
|---|---|---|
| Domain kaufen | du | ca. CHF 10–20 pro Jahr |
| Leeres Repository `joker-checkmate-web` anlegen | du (1 Minute) | gratis |
| Kopie hochladen, Domain verbinden, HTTPS | Claude | gratis (GitHub Pages) |

## 1. Domain kaufen

Bei einem Anbieter deiner Wahl (z. B. Infomaniak, Hostpoint, Cloudflare, Namecheap) `joker-checkmate.com` registrieren.
Tipp: WHOIS-Datenschutz (Privacy) einschalten, damit Name und Adresse nicht öffentlich im WHOIS stehen.

## 2. DNS-Einträge beim Domain-Anbieter

| Typ | Name | Wert |
|---|---|---|
| A | @ | 185.199.108.153 |
| A | @ | 185.199.109.153 |
| A | @ | 185.199.110.153 |
| A | @ | 185.199.111.153 |
| AAAA | @ | 2606:50c0:8000::153 |
| AAAA | @ | 2606:50c0:8001::153 |
| AAAA | @ | 2606:50c0:8002::153 |
| AAAA | @ | 2606:50c0:8003::153 |
| CNAME | www | neunerfranzel-oss.github.io |

(Die Werte sind die offiziellen GitHub-Pages-Adressen. Die Umstellung kann bis zu 24 Stunden dauern.)

## 3. Leeres Repository anlegen

Auf <https://github.com/new>:
- Name: `joker-checkmate-web`
- Public
- **Nichts** ankreuzen (kein README, keine .gitignore, keine Lizenz)

## 4. Den Rest macht Claude

- Kopie von `Joker_checkmate` in `joker-checkmate-web` hochladen (mit Datei `CNAME` = `joker-checkmate.com`)
- GitHub Pages aktivieren, eigene Domain eintragen, „Enforce HTTPS“ einschalten
- `siteUrl` in `assets/site-config.js` auf `https://joker-checkmate.com/` setzen
- Datenschutz/Impressum auf die neue Adresse anpassen

Das Original `Joker_checkmate` bleibt unverändert als Entwicklungsversion bestehen.

## 5. Falls der Online-Modus eingerichtet ist (Supabase)

- Authentication → URL Configuration: Site URL `https://joker-checkmate.com/`, Redirect URLs zusätzlich `https://joker-checkmate.com/**` und `https://www.joker-checkmate.com/**`
- Die Server-Funktion `play` erlaubt `joker-checkmate.com` bereits (Standardliste in `supabase/functions/play/index.ts`).
- Google Cloud: beim OAuth-Zustimmungsbildschirm die Domain `joker-checkmate.com` unter „Authorized domains“ ergänzen.
