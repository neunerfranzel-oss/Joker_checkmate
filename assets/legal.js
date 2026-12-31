/**
 * Joker_checkmate.com – Rechtliche Seiten: Datenschutz, Kontakt/Impressum, Lizenzen, Namensrichtlinie.
 * Massgebend ist die deutsche Fassung; Englisch und Dänisch sind Übersetzungen.
 * Betreiberangaben kommen aus assets/site-config.js (SITE_CONFIG).
 */
(function (global) {
    'use strict';

    const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
    const link = (href, text) => `<a href="${esc(href)}" target="_blank" rel="noopener noreferrer" class="text-accent hover:underline">${text}</a>`;
    const local = (href, text) => `<a href="${esc(href)}" target="_blank" rel="noopener" class="text-accent hover:underline">${text}</a>`;
    const h = text => `<h3 class="font-bold text-white mt-4 mb-1">${text}</h3>`;
    const p = text => `<p class="mb-2">${text}</p>`;
    const ul = items => `<ul class="list-disc list-inside space-y-1 mb-2">${items.map(i => `<li>${i}</li>`).join('')}</ul>`;

    const GITHUB_PRIVACY = 'https://docs.github.com/site-policy/privacy-policies/github-general-privacy-statement';
    const GOOGLE_PRIVACY = 'https://policies.google.com/privacy';
    const EDOEB = 'https://www.edoeb.admin.ch';
    const SUPA = 'https://supabase.com/privacy';

    /** Betreiberblock – ohne ausgefüllte Angaben wird ehrlich auf das GitHub-Konto verwiesen. */
    function operatorBlock(cfg, L) {
        const lines = [];
        if (cfg.operatorName) lines.push(`<strong>${esc(cfg.operatorName)}</strong>`);
        else lines.push(L.operatorFallback(link(`https://github.com/${cfg.githubUser}`, esc(cfg.githubUser))));
        if (cfg.location) lines.push(esc(cfg.location));
        if (cfg.email) lines.push(`${L.email}: <a href="mailto:${esc(cfg.email)}" class="text-accent hover:underline">${esc(cfg.email)}</a>`);
        else lines.push(`${L.contactVia} ${link(`${cfg.repoUrl}/issues`, 'GitHub Issues')}`);
        return `<p class="mb-2 bg-ui-800 border border-zinc-700/60 rounded-md p-3">${lines.join('<br>')}</p>`;
    }

    /* ---------------------------------------------------------------- Deutsch */
    const de = {
        tabs: { privacy: 'Datenschutz', imprint: 'Kontakt & Impressum', licenses: 'Lizenzen & Quellen', names: 'Namensrichtlinie' },
        email: 'E-Mail',
        contactVia: 'Kontakt über',
        operatorFallback: acc => `Betreiber des GitHub-Kontos ${acc}`,
        names: () => [
            p('Dein Spielername ist öffentlich sichtbar (Rangliste, Profil, Online-Partien). Damit sich alle wohlfühlen, gelten diese Regeln. Stand: 31.12.2026.'),
            h('1. Format'),
            ul(['3–20 Zeichen: Buchstaben A–Z, Ziffern 0–9 und Unterstrich _.', 'Keine Leerzeichen, Umlaute, Emojis oder Sonderzeichen.']),
            h('2. Jeder Name gibt es nur einmal'),
            ul(['Wer einen Namen zuerst wählt, behält ihn.', 'Auch fast gleiche Varianten sind gesperrt: Gross-/Kleinschreibung, Unterstriche und Ersatzziffern zählen nicht (0 = o, 1 = l, 3 = e, 4 = a, 5 = s). Ist <strong>Joker_checkmate</strong> vergeben, gehen auch <strong>jokercheckmate</strong>, <strong>JOKER_CHECKMATE</strong> oder <strong>J0ker_checkmate</strong> nicht mehr.', 'Ein Name wird erst wieder frei, wenn das Konto gelöscht wird.']),
            h('3. Nicht erlaubt'),
            ul(['Beleidigungen, Schimpfwörter, Drohungen.', 'Rassistische, sexistische, diskriminierende, sexuelle oder gewaltverherrlichende Namen.', 'Namen, die sich als jemand anderes ausgeben: echte Personen, bekannte Spielerinnen und Spieler, andere Mitglieder, das Team oder die Bots (z. B. chess_joker, Admin, Moderator, Support, Offiziell).', 'Werbung, Webadressen, Social-Media-Handles oder Aufrufe, woanders hinzugehen.', 'Namen, die auf Betrug, Cheats oder verbotene Inhalte hinweisen.']),
            h('4. Deine Sicherheit'),
            ul(['Verwende nicht deinen vollen echten Namen, deine Adresse, Telefonnummer, E-Mail oder dein Alter.', 'Besonders Kinder und Jugendliche sollten einen Fantasienamen wählen.']),
            h('5. Was passiert bei Verstössen'),
            ul(['Ein Teil der verbotenen Wörter wird automatisch abgelehnt.', 'Der Betreiber kann unpassende Namen jederzeit ändern (z. B. in „Spieler123456“) oder das Konto bei wiederholten Verstössen sperren.', 'Unpassende Namen kannst du über die Kontaktstelle (siehe „Kontakt & Impressum“) melden.'])
        ].join(''),
        privacy: cfg => [
            p(`Diese Erklärung informiert gemäss Schweizer Datenschutzgesetz (DSG) und – soweit anwendbar – EU-Datenschutz-Grundverordnung (DSGVO) darüber, welche Personendaten beim Besuch von <strong>Joker_checkmate.com</strong> bearbeitet werden. Stand: ${esc(cfg.lastUpdated)}.`),
            h('1. Verantwortlich'),
            operatorBlock(cfg, de),
            h('2. Das Wichtigste in Kürze'),
            ul([
                'Ein Konto ist freiwillig und nur für den Online-Modus nötig (Anmeldung mit Google).',
                'Keine Cookies, kein Tracking, keine Analyse- oder Werbedienste, keine externen Schriften.',
                'Die Schach-Engine (Stockfish) läuft vollständig in deinem Browser – deine Züge werden nirgends hin übertragen.',
                'YouTube-Videos werden erst geladen, nachdem du ausdrücklich zugestimmt hast.'
            ]),
            h('3. Hosting über GitHub Pages'),
            p(`Die Website wird von GitHub Pages bereitgestellt (GitHub, Inc., USA, eine Tochter von Microsoft). Beim Aufruf übermittelt dein Browser technisch notwendige Daten an GitHub, insbesondere IP-Adresse, Datum und Uhrzeit, angeforderte Datei und Browser-Kennung. GitHub speichert laut eigenen Angaben die IP-Adressen der Besucher zu Sicherheitszwecken. Der Betreiber dieser Website hat keinen Zugriff auf diese Daten und erhält keine Besucherstatistiken. Dabei werden Daten in die USA übermittelt; GitHub ist nach dem EU-U.S. bzw. Swiss-U.S. Data Privacy Framework zertifiziert. Zweck ist die sichere Auslieferung der Website (berechtigtes Interesse, Art. 6 Abs. 1 lit. f DSGVO). Details: ${link(GITHUB_PRIVACY, 'Datenschutzerklärung von GitHub')}.`),
            h('4. Lokale Speicherung auf deinem Gerät'),
            p('Damit die App funktioniert, speichert sie im <em>localStorage</em> deines Browsers: Sprache, Design, Brett- und Figurenwahl, gelernte Lektionen, Fortschritt bei den Lernaufgaben, zuletzt geöffnete Lektion, Bot- und Coach-Niveau sowie – falls gewählt – deine YouTube-Freigabe. Diese Daten verlassen dein Gerät nicht und sind für die von dir gewünschte Funktion erforderlich. Du kannst sie jederzeit unten mit „Lokale Daten löschen“ oder über die Browser-Einstellungen entfernen. Selbst gewählte Videodateien werden nur lokal abgespielt und nicht hochgeladen.'),
            h('5. YouTube-Videos'),
            p(`Für Erklärvideos (u. a. vom Kanal ChessPage1) wird der Player von YouTube eingebunden (Google Ireland Limited, Irland, bzw. Google LLC, USA). Der Player wird <strong>erst nach deiner Zustimmung</strong> geladen, und zwar über die Domain youtube-nocookie.com. Ab dann werden Daten wie deine IP-Adresse und Geräteinformationen an Google übermittelt, möglicherweise auch in die USA, und Google kann Cookies oder ähnliche Technologien einsetzen. Rechtsgrundlage ist deine Einwilligung (Art. 6 Abs. 1 lit. a DSGVO). Du kannst sie jederzeit unten widerrufen. Details: ${link(GOOGLE_PRIVACY, 'Datenschutzerklärung von Google')}.`),
            h('6. Online-Modus und Konto (freiwillig)'),
            p(`Nur wenn du dich anmeldest, werden Daten auf einem Server gespeichert. Dafür nutzen wir Supabase (Supabase, Inc., USA) als Auftragsverarbeiter; die Datenbank liegt in der EU (Frankfurt). Die Anmeldung erfolgt über Google (Google Ireland Limited bzw. Google LLC): Dabei erhalten wir von Google deine E-Mail-Adresse, deinen Namen und dein Profilbild. Diese Angaben speichert Supabase für die Anmeldung; sie sind für andere nie sichtbar und werden nicht weiter verwendet.`),
            ul([
                'Öffentlich sichtbar (Rangliste): dein selbst gewählter Spielername, Elo-Wertung und Anzahl Siege/Remis/Niederlagen.',
                'Öffentlich sichtbar (Profil): deine beendeten, gewerteten Partien mit Zügen, Gegner, Ergebnis und Elo-Änderung sowie ein Hinweis, falls dein Konto gesperrt ist.',
                'Nur für die beteiligten Spieler: laufende Partien und die gesendeten Chat-Sätze (nur vorgegebene Sätze, kein freier Text).',
                'Nur für dich: dein Lernfortschritt (Lektionen, Lernaufgaben), damit er auf allen Geräten gleich ist.',
                'Technisch: Supabase speichert Zugriffsprotokolle (z. B. IP-Adresse) zur Sicherheit; im Browser wird die Anmeldung im localStorage gespeichert.'
            ]),
            p(`Rechtsgrundlage ist die Nutzung des von dir gewünschten Kontos (Art. 6 Abs. 1 lit. b DSGVO). Die Daten bleiben gespeichert, bis du dein Konto löschst – mit „Konto löschen“ im Online-Bereich werden Profil, Chat-Sätze und Fortschritt sofort gelöscht; in den Partien deiner Gegner erscheinst du danach nur noch als „gelöschter Spieler“. Kinder und Jugendliche unter 16 Jahren dürfen ein Konto nur mit Zustimmung ihrer Eltern eröffnen. Details: ${link(SUPA, 'Datenschutzerklärung von Supabase')}, ${link(GOOGLE_PRIVACY, 'Datenschutzerklärung von Google')}.`),
            h('7. Externe Links'),
            p('Links zu YouTube, GitHub, Wikimedia und anderen Seiten öffnen sich in einem neuen Tab. Erst mit dem Klick verlässt du diese Website; dort gelten die Datenschutzbestimmungen des jeweiligen Anbieters.'),
            h('8. Deine Rechte'),
            p(`Du hast das Recht auf Auskunft, Berichtigung, Löschung, Einschränkung der Bearbeitung, Widerspruch und Datenherausgabe sowie das Recht, eine Einwilligung zu widerrufen. Wende dich dafür an die oben genannte Kontaktstelle. Du kannst dich ausserdem bei einer Aufsichtsbehörde beschweren, in der Schweiz beim ${link(EDOEB, 'Eidgenössischen Datenschutz- und Öffentlichkeitsbeauftragten (EDÖB)')}, in der EU bei der Behörde deines Wohnsitzlandes.`),
            h('9. Änderungen'),
            p('Diese Erklärung wird angepasst, wenn sich die Website ändert. Es gilt die jeweils hier veröffentlichte Fassung.')
        ].join(''),
        imprint: cfg => [
            h('Betreiber & Kontakt'),
            operatorBlock(cfg, de),
            p('Joker_checkmate.com ist ein privates, nicht-kommerzielles Lernprojekt: keine Werbung, keine Verkäufe, keine kostenpflichtigen Leistungen. „Joker_checkmate.com“ ist der Projektname; die Website ist derzeit unter der oben genannten GitHub-Pages-Adresse erreichbar.'),
            h('Haftungsausschluss'),
            p('Die Inhalte wurden mit Sorgfalt erstellt. Für Richtigkeit, Vollständigkeit und Aktualität der Eröffnungs-Analysen, Engine-Bewertungen und Erklärungen wird keine Gewähr übernommen. Die Nutzung erfolgt auf eigenes Risiko.'),
            p('Für Inhalte verlinkter oder eingebetteter fremder Angebote (insbesondere YouTube-Videos) sind ausschliesslich deren Anbieter verantwortlich. Zum Zeitpunkt der Verlinkung waren keine rechtswidrigen Inhalte erkennbar; bei Hinweisen auf Rechtsverletzungen werden entsprechende Links umgehend entfernt.'),
            h('Keine Verbindung zu anderen Plattformen'),
            p('Joker_checkmate.com ist ein unabhängiges Projekt und steht in keiner Verbindung zu Chess.com, Lichess, YouTube/Google oder ChessPage1. Genannte Namen und Marken gehören ihren jeweiligen Inhabern und dienen nur der Beschreibung. Die eingebetteten Videos sind Werke ihrer Urheber und werden ausschliesslich über den offiziellen YouTube-Player abgespielt.'),
            h('Urheberrecht'),
            p(`Eigener Programmcode und Lerntexte: MIT-Lizenz (siehe „Lizenzen &amp; Quellen“). Logo: Joker_checkmate.com. Hinweise auf mögliche Rechtsverletzungen bitte an die oben genannte Kontaktstelle.`)
        ].join(''),
        licenses: cfg => licensesHtml(cfg, {
            intro: 'Diese Website besteht aus eigenem Code und freier Software. Alle Lizenztexte liegen im Repository bei:',
            cols: ['Komponente', 'Lizenz', 'Dateien / Quelle'],
            own: 'Eigener Code, Lerntexte, Designs',
            engine: 'Schach-Engine Stockfish 18 lite (WebAssembly, unverändert)',
            rules: 'Schachregeln chess.js 0.10.3',
            pieces: 'Schachfiguren „Cburnett“ von Colin M. L. Burnett',
            puzzles: 'Lernaufgaben (200 Aufgaben, unverändert übernommen)',
            css: 'Tailwind CSS (kompiliert)',
            videos: 'Erklärvideos ChessPage1 und weitere',
            videosLicense: 'Rechte bei den Urhebern',
            videosSource: 'nur eingebettet über den YouTube-Player, nicht kopiert',
            gpl: `<strong>Hinweis zu Stockfish (GPLv3):</strong> Die Engine wird unverändert als eigenständiges Programm ausgeliefert. Der vollständige Quellcode genau dieser Version liegt dem Repository bei (${local('vendor/stockfish/source/stockfish.js-v18.0.8-source.zip', 'Quellcode als ZIP')}) und ist auch bei ${link('https://github.com/nmrugg/stockfish.js/tree/v18.0.8', 'stockfish.js v18.0.8')} und ${link('https://github.com/official-stockfish/Stockfish', 'official-stockfish/Stockfish')} erhältlich. Du darfst die Engine gemäss GPLv3 nutzen, weitergeben und verändern.`,
            repo: 'Gesamter Quellcode'
        })
    };

    /* ---------------------------------------------------------------- English */
    const en = {
        tabs: { privacy: 'Privacy', imprint: 'Contact & legal notice', licenses: 'Licences & sources', names: 'Name policy' },
        email: 'E-mail',
        contactVia: 'Contact via',
        operatorFallback: acc => `Owner of the GitHub account ${acc}`,
        names: () => [
            p('Your player name is public (leaderboard, profile, online games). These rules help everyone feel welcome. Last updated: 31.12.2026.'),
            h('1. Format'),
            ul(['3–20 characters: letters A–Z, digits 0–9 and underscore _.', 'No spaces, accents, emojis or special characters.']),
            h('2. Every name exists only once'),
            ul(['Whoever picks a name first keeps it.', 'Near-identical variants are blocked too: upper/lower case, underscores and look-alike digits do not count (0 = o, 1 = l, 3 = e, 4 = a, 5 = s). If <strong>Joker_checkmate</strong> is taken, <strong>jokercheckmate</strong>, <strong>JOKER_CHECKMATE</strong> or <strong>J0ker_checkmate</strong> are not available either.', 'A name only becomes free again when the account is deleted.']),
            h('3. Not allowed'),
            ul(['Insults, swear words, threats.', 'Racist, sexist, discriminatory, sexual or violent names.', 'Names that pretend to be someone else: real people, well-known players, other members, the team or the bots (e.g. chess_joker, Admin, Moderator, Support, Official).', 'Advertising, web addresses, social-media handles or calls to go elsewhere.', 'Names referring to fraud, cheats or prohibited content.']),
            h('4. Your safety'),
            ul(['Do not use your full real name, address, phone number, e-mail or age.', 'Children and teenagers in particular should choose a made-up name.']),
            h('5. What happens with violations'),
            ul(['Some prohibited words are rejected automatically.', 'The operator may change unsuitable names at any time (e.g. to “Spieler123456”) or block the account after repeated violations.', 'You can report unsuitable names via the contact point (see “Contact & legal notice”).'])
        ].join(''),
        privacy: cfg => [
            p(`This notice explains, in line with the Swiss Federal Act on Data Protection (FADP) and – where applicable – the EU General Data Protection Regulation (GDPR), which personal data is processed when you visit <strong>Joker_checkmate.com</strong>. Last updated: ${esc(cfg.lastUpdated)}. The German version is authoritative.`),
            h('1. Controller'),
            operatorBlock(cfg, en),
            h('2. In short'),
            ul([
                'An account is optional and only needed for online play (sign-in with Google).',
                'No cookies, no tracking, no analytics or advertising services, no external fonts.',
                'The chess engine (Stockfish) runs entirely in your browser – your moves are not sent anywhere.',
                'YouTube videos are only loaded after you have explicitly agreed.'
            ]),
            h('3. Hosting on GitHub Pages'),
            p(`The website is served by GitHub Pages (GitHub, Inc., USA, a Microsoft subsidiary). When you visit it, your browser sends technically necessary data to GitHub, in particular your IP address, date and time, the requested file and your browser identifier. According to GitHub, visitor IP addresses are logged for security purposes. The operator of this website has no access to these logs and receives no visitor statistics. Data is transferred to the USA; GitHub is certified under the EU-U.S. and Swiss-U.S. Data Privacy Framework. The purpose is the secure delivery of the website (legitimate interest, Art. 6(1)(f) GDPR). Details: ${link(GITHUB_PRIVACY, 'GitHub Privacy Statement')}.`),
            h('4. Local storage on your device'),
            p('To work, the app stores the following in your browser\'s <em>localStorage</em>: language, design, board and piece choice, learned lessons, puzzle progress, last opened lesson, bot and coach level and – if chosen – your YouTube permission. This data never leaves your device and is required for the functions you use. You can remove it at any time with “Delete local data” below or in your browser settings. Video files you pick are only played locally and never uploaded.'),
            h('5. YouTube videos'),
            p(`For explanation videos (including from the ChessPage1 channel) the YouTube player is embedded (Google Ireland Limited, Ireland, or Google LLC, USA). The player is <strong>only loaded after your consent</strong>, via the youtube-nocookie.com domain. From then on, data such as your IP address and device information is sent to Google, possibly also to the USA, and Google may use cookies or similar technologies. The legal basis is your consent (Art. 6(1)(a) GDPR). You can withdraw it at any time below. Details: ${link(GOOGLE_PRIVACY, 'Google Privacy Policy')}.`),
            h('6. Online mode and account (optional)'),
            p(`Data is only stored on a server if you sign in. For this we use Supabase (Supabase, Inc., USA) as a processor; the database is located in the EU (Frankfurt). Sign-in works via Google (Google Ireland Limited or Google LLC): Google gives us your e-mail address, your name and your profile picture. Supabase stores these for sign-in; they are never visible to others and are not used for anything else.`),
            ul([
                'Publicly visible (leaderboard): your self-chosen player name, Elo rating and number of wins/draws/losses.',
                'Publicly visible (profile): your finished, rated games with moves, opponent, result and Elo change, plus a notice if your account is banned.',
                'Only for the players involved: running games and the chat phrases sent (preset phrases only, no free text).',
                'Only for you: your learning progress (lessons, puzzles), so it is the same on all devices.',
                'Technical: Supabase keeps access logs (e.g. IP address) for security; your browser stores the sign-in in localStorage.'
            ]),
            p(`The legal basis is the use of the account you asked for (Art. 6(1)(b) GDPR). The data is kept until you delete your account – “Delete account” in the online area deletes profile, chat phrases and progress immediately; in your opponents’ games you then only appear as “deleted player”. Children and teenagers under 16 may only open an account with their parents’ consent. Details: ${link(SUPA, 'Supabase Privacy Policy')}, ${link(GOOGLE_PRIVACY, 'Google Privacy Policy')}.`),
            h('7. External links'),
            p('Links to YouTube, GitHub, Wikimedia and other sites open in a new tab. Only when you click do you leave this website; the privacy policy of that provider then applies.'),
            h('8. Your rights'),
            p(`You have the right to access, rectification, erasure, restriction of processing, objection and data portability, and the right to withdraw consent. Please use the contact above. You may also lodge a complaint with a supervisory authority – in Switzerland the ${link(EDOEB, 'Federal Data Protection and Information Commissioner (FDPIC)')}, in the EU the authority of your country of residence.`),
            h('9. Changes'),
            p('This notice is updated when the website changes. The version published here applies.')
        ].join(''),
        imprint: cfg => [
            h('Operator & contact'),
            operatorBlock(cfg, en),
            p('Joker_checkmate.com is a private, non-commercial learning project: no advertising, no sales, no paid services. “Joker_checkmate.com” is the project name; the website is currently available at the GitHub Pages address above.'),
            h('Disclaimer'),
            p('The content has been prepared with care. No guarantee is given for the accuracy, completeness or timeliness of opening analyses, engine evaluations and explanations. Use is at your own risk.'),
            p('The providers of linked or embedded third-party content (in particular YouTube videos) are solely responsible for it. No unlawful content was apparent at the time of linking; links will be removed promptly if any infringement is reported.'),
            h('No affiliation'),
            p('Joker_checkmate.com is an independent project and is not affiliated with Chess.com, Lichess, YouTube/Google or ChessPage1. Names and trademarks mentioned belong to their respective owners and are used for description only. Embedded videos are the works of their creators and are played exclusively through the official YouTube player.'),
            h('Copyright'),
            p('Own program code and learning texts: MIT licence (see “Licences &amp; sources”). Logo: Joker_checkmate.com. Please report possible infringements to the contact above.')
        ].join(''),
        licenses: cfg => licensesHtml(cfg, {
            intro: 'This website consists of its own code and free software. All licence texts are included in the repository:',
            cols: ['Component', 'Licence', 'Files / source'],
            own: 'Own code, learning texts, designs',
            engine: 'Chess engine Stockfish 18 lite (WebAssembly, unmodified)',
            rules: 'Chess rules chess.js 0.10.3',
            pieces: '“Cburnett” chess pieces by Colin M. L. Burnett',
            puzzles: 'Puzzles (200 puzzles, taken over unchanged)',
            css: 'Tailwind CSS (compiled)',
            videos: 'Explanation videos by ChessPage1 and others',
            videosLicense: 'Rights remain with the creators',
            videosSource: 'only embedded via the YouTube player, not copied',
            gpl: `<strong>Note on Stockfish (GPLv3):</strong> the engine is distributed unmodified as a separate program. The complete source code of exactly this version is included in the repository (${local('vendor/stockfish/source/stockfish.js-v18.0.8-source.zip', 'source code as ZIP')}) and is also available at ${link('https://github.com/nmrugg/stockfish.js/tree/v18.0.8', 'stockfish.js v18.0.8')} and ${link('https://github.com/official-stockfish/Stockfish', 'official-stockfish/Stockfish')}. You may use, share and modify the engine under the GPLv3.`,
            repo: 'Complete source code'
        })
    };

    /* ---------------------------------------------------------------- Dansk */
    const da = {
        tabs: { privacy: 'Privatliv', imprint: 'Kontakt & kolofon', licenses: 'Licenser & kilder', names: 'Navneregler' },
        email: 'E-mail',
        contactVia: 'Kontakt via',
        operatorFallback: acc => `Ejeren af GitHub-kontoen ${acc}`,
        names: () => [
            p('Dit spillernavn er offentligt (rangliste, profil, online-partier). Disse regler hjælper alle til at føle sig velkomne. Opdateret: 31.12.2026.'),
            h('1. Format'),
            ul(['3–20 tegn: bogstaverne A–Z, tallene 0–9 og understregning _.', 'Ingen mellemrum, æ/ø/å, emojis eller specialtegn.']),
            h('2. Hvert navn findes kun én gang'),
            ul(['Den, der vælger et navn først, beholder det.', 'Næsten ens varianter er også spærret: store/små bogstaver, understregninger og tal der ligner bogstaver tæller ikke (0 = o, 1 = l, 3 = e, 4 = a, 5 = s). Er <strong>Joker_checkmate</strong> taget, kan <strong>jokercheckmate</strong>, <strong>JOKER_CHECKMATE</strong> eller <strong>J0ker_checkmate</strong> heller ikke bruges.', 'Et navn bliver først ledigt igen, når kontoen slettes.']),
            h('3. Ikke tilladt'),
            ul(['Fornærmelser, bandeord, trusler.', 'Racistiske, sexistiske, diskriminerende, seksuelle eller voldsforherligende navne.', 'Navne, der udgiver sig for at være en anden: virkelige personer, kendte spillere, andre medlemmer, holdet eller bots (fx chess_joker, Admin, Moderator, Support, Officiel).', 'Reklame, webadresser, sociale medier-navne eller opfordringer til at gå andre steder hen.', 'Navne, der henviser til svindel, snyd eller forbudt indhold.']),
            h('4. Din sikkerhed'),
            ul(['Brug ikke dit fulde rigtige navn, adresse, telefonnummer, e-mail eller alder.', 'Især børn og unge bør vælge et opdigtet navn.']),
            h('5. Hvad sker der ved overtrædelser'),
            ul(['Nogle forbudte ord afvises automatisk.', 'Operatøren kan til enhver tid ændre upassende navne (fx til „Spieler123456“) eller spærre kontoen ved gentagne overtrædelser.', 'Du kan anmelde upassende navne via kontaktpunktet (se „Kontakt & kolofon“).'])
        ].join(''),
        privacy: cfg => [
            p(`Denne erklæring oplyser i henhold til den schweiziske databeskyttelseslov (DSG) og – hvor relevant – EU's databeskyttelsesforordning (GDPR), hvilke personoplysninger der behandles, når du besøger <strong>Joker_checkmate.com</strong>. Senest opdateret: ${esc(cfg.lastUpdated)}. Den tyske version er gældende.`),
            h('1. Dataansvarlig'),
            operatorBlock(cfg, da),
            h('2. Kort fortalt'),
            ul([
                'En konto er frivillig og kun nødvendig for onlinespil (log ind med Google).',
                'Ingen cookies, ingen sporing, ingen analyse- eller reklametjenester, ingen eksterne skrifttyper.',
                'Skakmotoren (Stockfish) kører helt i din browser – dine træk sendes ingen steder hen.',
                'YouTube-videoer indlæses først, når du udtrykkeligt har givet samtykke.'
            ]),
            h('3. Hosting via GitHub Pages'),
            p(`Websitet leveres af GitHub Pages (GitHub, Inc., USA, et datterselskab af Microsoft). Når du besøger det, sender din browser teknisk nødvendige data til GitHub, især IP-adresse, dato og klokkeslæt, den anmodede fil og browser-id. Ifølge GitHub logges besøgendes IP-adresser af sikkerhedshensyn. Operatøren af dette websted har ikke adgang til disse logs og modtager ingen besøgsstatistik. Data overføres til USA; GitHub er certificeret under EU-U.S. og Swiss-U.S. Data Privacy Framework. Formålet er sikker levering af websitet (legitim interesse, art. 6, stk. 1, litra f, GDPR). Detaljer: ${link(GITHUB_PRIVACY, 'GitHubs privatlivspolitik')}.`),
            h('4. Lokal lagring på din enhed'),
            p('For at fungere gemmer appen følgende i din browsers <em>localStorage</em>: sprog, design, valg af bræt og brikker, lærte lektioner, fremskridt i opgaverne, senest åbnede lektion, bot- og træner-niveau samt – hvis valgt – din YouTube-tilladelse. Disse data forlader aldrig din enhed og er nødvendige for de funktioner, du bruger. Du kan til enhver tid slette dem med „Slet lokale data“ nedenfor eller i browserens indstillinger. Videofiler, du vælger, afspilles kun lokalt og uploades aldrig.'),
            h('5. YouTube-videoer'),
            p(`Til forklaringsvideoer (bl.a. fra kanalen ChessPage1) indlejres YouTube-afspilleren (Google Ireland Limited, Irland, eller Google LLC, USA). Afspilleren indlæses <strong>først efter dit samtykke</strong> via domænet youtube-nocookie.com. Derefter sendes data som din IP-adresse og enhedsoplysninger til Google, muligvis også til USA, og Google kan bruge cookies eller lignende teknologier. Retsgrundlaget er dit samtykke (art. 6, stk. 1, litra a, GDPR). Du kan til enhver tid trække det tilbage nedenfor. Detaljer: ${link(GOOGLE_PRIVACY, 'Googles privatlivspolitik')}.`),
            h('6. Online-tilstand og konto (frivillig)'),
            p(`Kun hvis du logger ind, gemmes data på en server. Til det bruger vi Supabase (Supabase, Inc., USA) som databehandler; databasen ligger i EU (Frankfurt). Login sker via Google (Google Ireland Limited eller Google LLC): Google giver os din e-mailadresse, dit navn og dit profilbillede. Supabase gemmer dem til login; de er aldrig synlige for andre og bruges ikke til andet.`),
            ul([
                'Offentligt synligt (rangliste): dit selvvalgte spillernavn, Elo-rating og antal sejre/remis/nederlag.',
                'Offentligt synligt (profil): dine afsluttede, ratede partier med træk, modstander, resultat og Elo-ændring samt en besked, hvis din konto er spærret.',
                'Kun for de involverede spillere: igangværende partier og de sendte chatsætninger (kun faste sætninger, ingen fri tekst).',
                'Kun for dig: dit læringsfremskridt (lektioner, opgaver), så det er ens på alle enheder.',
                'Teknisk: Supabase gemmer adgangslogs (fx IP-adresse) af sikkerhedshensyn; browseren gemmer login i localStorage.'
            ]),
            p(`Retsgrundlaget er brugen af den konto, du har ønsket (art. 6, stk. 1, litra b, GDPR). Data gemmes, indtil du sletter din konto – „Slet konto“ i online-området sletter profil, chatsætninger og fremskridt med det samme; i dine modstanderes partier vises du derefter kun som „slettet spiller“. Børn og unge under 16 må kun oprette en konto med forældrenes samtykke. Detaljer: ${link(SUPA, 'Supabases privatlivspolitik')}, ${link(GOOGLE_PRIVACY, 'Googles privatlivspolitik')}.`),
            h('7. Eksterne links'),
            p('Links til YouTube, GitHub, Wikimedia og andre sider åbnes i en ny fane. Først når du klikker, forlader du dette websted; derefter gælder den pågældende udbyders privatlivspolitik.'),
            h('8. Dine rettigheder'),
            p(`Du har ret til indsigt, berigtigelse, sletning, begrænsning af behandling, indsigelse og dataportabilitet samt ret til at trække et samtykke tilbage. Brug kontakten ovenfor. Du kan også klage til en tilsynsmyndighed – i Schweiz ${link(EDOEB, 'den føderale databeskyttelsesmyndighed (EDÖB)')}, i Danmark Datatilsynet eller myndigheden i dit bopælsland.`),
            h('9. Ændringer'),
            p('Erklæringen opdateres, når websitet ændres. Den her offentliggjorte version gælder.')
        ].join(''),
        imprint: cfg => [
            h('Operatør & kontakt'),
            operatorBlock(cfg, da),
            p('Joker_checkmate.com er et privat, ikke-kommercielt læringsprojekt: ingen reklamer, intet salg, ingen betalte ydelser. „Joker_checkmate.com“ er projektnavnet; websitet er i øjeblikket tilgængeligt på GitHub Pages-adressen ovenfor.'),
            h('Ansvarsfraskrivelse'),
            p('Indholdet er udarbejdet omhyggeligt. Der gives ingen garanti for, at åbningsanalyser, motorvurderinger og forklaringer er korrekte, fuldstændige eller aktuelle. Brug sker på egen risiko.'),
            p('Udbyderne af linket eller indlejret tredjepartsindhold (især YouTube-videoer) er alene ansvarlige for det. Der var ikke synligt ulovligt indhold på tidspunktet for linkningen; links fjernes straks, hvis der anmeldes en krænkelse.'),
            h('Ingen tilknytning'),
            p('Joker_checkmate.com er et uafhængigt projekt og har ingen tilknytning til Chess.com, Lichess, YouTube/Google eller ChessPage1. Nævnte navne og varemærker tilhører deres respektive ejere og bruges kun beskrivende. Indlejrede videoer er deres skaberes værker og afspilles udelukkende via den officielle YouTube-afspiller.'),
            h('Ophavsret'),
            p('Egen programkode og læringstekster: MIT-licens (se „Licenser &amp; kilder“). Logo: Joker_checkmate.com. Mulige krænkelser bedes anmeldt til kontakten ovenfor.')
        ].join(''),
        licenses: cfg => licensesHtml(cfg, {
            intro: 'Dette websted består af egen kode og fri software. Alle licenstekster ligger i repositoriet:',
            cols: ['Komponent', 'Licens', 'Filer / kilde'],
            own: 'Egen kode, læringstekster, designs',
            engine: 'Skakmotor Stockfish 18 lite (WebAssembly, uændret)',
            rules: 'Skakregler chess.js 0.10.3',
            pieces: '„Cburnett“-skakbrikker af Colin M. L. Burnett',
            puzzles: 'Opgaver (200 opgaver, overtaget uændret)',
            css: 'Tailwind CSS (kompileret)',
            videos: 'Forklaringsvideoer fra ChessPage1 m.fl.',
            videosLicense: 'Rettighederne tilhører skaberne',
            videosSource: 'kun indlejret via YouTube-afspilleren, ikke kopieret',
            gpl: `<strong>Om Stockfish (GPLv3):</strong> motoren distribueres uændret som et selvstændigt program. Den komplette kildekode til præcis denne version ligger i repositoriet (${local('vendor/stockfish/source/stockfish.js-v18.0.8-source.zip', 'kildekode som ZIP')}) og findes også på ${link('https://github.com/nmrugg/stockfish.js/tree/v18.0.8', 'stockfish.js v18.0.8')} og ${link('https://github.com/official-stockfish/Stockfish', 'official-stockfish/Stockfish')}. Du må bruge, dele og ændre motoren i henhold til GPLv3.`,
            repo: 'Komplet kildekode'
        })
    };

    function licensesHtml(cfg, L) {
        const row = (a, b, c) => `<tr class="border-t border-zinc-700/60 align-top"><td class="py-1.5 pr-3">${a}</td><td class="py-1.5 pr-3 whitespace-nowrap">${b}</td><td class="py-1.5">${c}</td></tr>`;
        return [
            p(L.intro),
            '<div class="overflow-x-auto mb-3"><table class="w-full text-left text-xs">',
            `<thead><tr class="text-zinc-400">${L.cols.map(c => `<th class="py-1.5 pr-3 font-semibold">${c}</th>`).join('')}</tr></thead><tbody>`,
            row(L.own, 'MIT', local('LICENSE', 'LICENSE')),
            row(L.engine, 'GPL-3.0', `${local('vendor/stockfish/LICENSE-GPL-3.0.txt', 'LICENSE-GPL-3.0.txt')} · ${local('vendor/stockfish/README.md', 'README')}`),
            row(L.rules, 'BSD-2-Clause', `${local('vendor/chess.js.LICENSE', 'chess.js.LICENSE')} · ${link('https://github.com/jhlywa/chess.js', 'jhlywa/chess.js')}`),
            row(L.pieces, 'BSD (GFDL/GPL)', `${local('vendor/LICENSE-cburnett-pieces.txt', 'LICENSE-cburnett-pieces.txt')} · ${link('https://commons.wikimedia.org/wiki/Category:SVG_chess_pieces', 'Wikimedia Commons')}`),
            row(L.puzzles, 'CC0 1.0', `${local('assets/puzzles.data.js', 'puzzles.data.js')} · ${link('https://database.lichess.org/#puzzles', 'Lichess Puzzle DB')}`),
            row('supabase-js (Online-Modus)', 'MIT', `${local('vendor/supabase/LICENSE', 'LICENSE')} · ${link('https://github.com/supabase/supabase-js', 'supabase/supabase-js')}`),
            row(L.css, 'MIT', link('https://tailwindcss.com', 'tailwindcss.com')),
            row(L.videos, L.videosLicense, `${L.videosSource} · ${link('https://www.youtube.com/@chesspage1real', 'ChessPage1')}`),
            '</tbody></table></div>',
            p(L.gpl),
            p(`${L.repo}: ${link(cfg.repoUrl, esc(cfg.repoUrl.replace('https://', '')))}`)
        ].join('');
    }

    const TEXT = { de, en, da };

    /** HTML eines Abschnitts ('privacy' | 'imprint' | 'licenses') in der gewünschten Sprache. */
    function render(lang, section, cfg) {
        const base = String(lang || 'de').slice(0, 2);
        const L = TEXT[base] || de;
        let html = L[section](cfg);
        if (lang === 'en-US' && global.I18N) html = global.I18N.toUsSpelling(html);
        return html;
    }

    function tabLabel(lang, section) {
        const base = String(lang || 'de').slice(0, 2);
        let s = (TEXT[base] || de).tabs[section];
        if (lang === 'en-US' && global.I18N) s = global.I18N.toUsSpelling(s);
        return s;
    }

    global.LEGAL = { render, tabLabel, SECTIONS: ['privacy', 'imprint', 'licenses', 'names'] };
})(typeof window !== 'undefined' ? window : globalThis);

if (typeof module !== 'undefined') module.exports = globalThis.LEGAL;
