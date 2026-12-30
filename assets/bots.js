/* ==========================================================================
 * Joker_checkmate.com – Bot-Charaktere
 * 30 Bots (100–3000 Elo) mit eigenem Gesicht (SVG, selbst gezeichnet),
 * Namen, Kurzbeschreibung und Sprüchen (de / en / da).
 * window.JokerBots = { list, get(elo), name(elo), faceSvg(elo), say(elo, kind, lang) }
 * kind: 'tag' | 'hello' | 'move' | 'win' | 'lose' | 'draw'
 * ======================================================================== */
(function () {
    'use strict';

    // face: skin, hair (none|short|spiky|long|bun|curly|mohawk|side|pony), hc = Haarfarbe,
    //       eyes (dot|happy|sleepy|glasses|shades|monocle|wink|robot|closed),
    //       mouth (smile|grin|o|flat|smirk|tongue|teeth),
    //       acc (cap|crown|wizard|beret|headband|bow|beard|mustache|tophat|helmet|chef|witch|pilot|antenna|tiara|hood|halo|bandana|none),
    //       bg  = Hintergrundfarbe
    const BOTS = [
        { elo: 100, name: 'Benny', face: { skin: '#f6d3b3', hair: 'spiky', hc: '#e8b04b', eyes: 'happy', mouth: 'grin', acc: 'cap', bg: '#7cc7f0' },
            de: { tag: 'Kindergartenkind. Freut sich über jeden Zug – auch über deine.', hello: 'Juhuu, Schach! Welche Figur ist nochmal das Pferd?', move: ['Ich hab das Pferdchen hüpfen lassen!', 'Ups, war das gut?', 'Meine Mama sagt, ich bin ein Profi.'], win: 'ICH HAB GEWONNEN?! Ich sag’s allen!', lose: 'Oh… nochmal? Bitte bitte!' },
            en: { tag: 'Kindergarten kid. Happy about every move – yours too.', hello: 'Yaaay, chess! Which one is the horsey again?', move: ['I made the horsey jump!', 'Oops, was that good?', 'My mum says I’m a pro.'], win: 'I WON?! I’m telling everyone!', lose: 'Oh… again? Pleeease!' },
            da: { tag: 'Børnehavebarn. Glæder sig over hvert træk – også dine.', hello: 'Juhuu, skak! Hvilken brik var hesten nu?', move: ['Jeg fik hesten til at hoppe!', 'Ups, var det godt?', 'Min mor siger, jeg er en pro.'], win: 'JEG VANDT?! Det fortæller jeg alle!', lose: 'Åh… en gang til? Plliiis!' } },
        { elo: 200, name: 'Lotti', face: { skin: '#f3c9a8', hair: 'pony', hc: '#c0623b', eyes: 'sleepy', mouth: 'smile', acc: 'bow', bg: '#f5b3d0' },
            de: { tag: 'Träumerin. Zählt lieber Wolken als Felder.', hello: 'Oh, hallo. Ich hab gerade eine Wolke gesehen, die aussah wie ein Turm.', move: ['Hm? Ach so, ich bin dran.', 'Der Läufer ist so hübsch schräg.', 'Ich zieh einfach dahin, wo’s schön aussieht.'], win: 'Oh! Hab ich gewonnen? Wie schön.', lose: 'Macht nichts. Die Wolken sind trotzdem da.' },
            en: { tag: 'Daydreamer. Would rather count clouds than squares.', hello: 'Oh, hi. I just saw a cloud shaped like a rook.', move: ['Hm? Oh right, my turn.', 'The bishop looks so pretty going diagonally.', 'I just move where it looks nice.'], win: 'Oh! Did I win? How lovely.', lose: 'Never mind. The clouds are still there.' },
            da: { tag: 'Dagdrømmer. Tæller hellere skyer end felter.', hello: 'Åh, hej. Jeg så lige en sky, der lignede et tårn.', move: ['Hm? Nå ja, det er min tur.', 'Løberen er så pæn på skrå.', 'Jeg flytter bare derhen, hvor det ser pænt ud.'], win: 'Åh! Vandt jeg? Hvor dejligt.', lose: 'Gør ikke noget. Skyerne er der stadig.' } },
        { elo: 300, name: 'Hauswart Kurt', face: { skin: '#e9bf98', hair: 'side', hc: '#6b6b6b', eyes: 'dot', mouth: 'flat', acc: 'mustache', bg: '#9fb3a6' },
            de: { tag: 'Hauswart. Will eigentlich nur Feierabend.', hello: 'Na gut, eine Partie. Aber dann ist Feierabend.', move: ['Zack, erledigt.', 'Wer hat hier schon wieder die Figuren verschoben?', 'Kaffeepause gibt’s erst nach dem Matt.'], win: 'So. Brett abräumen, Licht aus.', lose: 'Ich hab eh noch Treppenhaus putzen müssen.' },
            en: { tag: 'Caretaker. Really just wants to clock off.', hello: 'Fine, one game. Then I’m off.', move: ['There, done.', 'Who moved the pieces around again?', 'Coffee break comes after checkmate.'], win: 'Right. Clear the board, lights out.', lose: 'I had to mop the stairs anyway.' },
            da: { tag: 'Vicevært. Vil egentlig bare have fri.', hello: 'Nå okay, ét parti. Så er det fyraften.', move: ['Sådan, klaret.', 'Hvem har nu flyttet rundt på brikkerne?', 'Kaffepause først efter mat.'], win: 'Så. Ryd brættet, sluk lyset.', lose: 'Jeg skulle alligevel vaske trappen.' } },
        { elo: 400, name: 'Mia', face: { skin: '#d9a57c', hair: 'long', hc: '#2f2a28', eyes: 'happy', mouth: 'smile', acc: 'headband', bg: '#ffd166' },
            de: { tag: 'Schülerin im Schachclub. Hat gerade die Rochade gelernt.', hello: 'Hi! Ich hab gestern die Rochade gelernt – pass auf!', move: ['Erst entwickeln, sagt unser Trainer.', 'Hihi, das hab ich im Club gelernt.', 'Darf ich jetzt rochieren? Ich rochiere!'], win: 'Yes! Das erzähle ich morgen im Club!', lose: 'Okay, du warst besser. Zeigst du mir, wie das ging?' },
            en: { tag: 'Chess-club pupil. Just learned castling.', hello: 'Hi! I learned castling yesterday – watch out!', move: ['Develop first, says our coach.', 'Hehe, I learned that at club.', 'Can I castle now? I’m castling!'], win: 'Yes! I’m telling the club tomorrow!', lose: 'Okay, you were better. Will you show me how?' },
            da: { tag: 'Elev i skakklubben. Har lige lært rokade.', hello: 'Hej! Jeg lærte rokade i går – pas på!', move: ['Først udvikle, siger vores træner.', 'Hihi, det lærte jeg i klubben.', 'Må jeg rokere nu? Jeg rokerer!'], win: 'Ja! Det fortæller jeg i klubben i morgen!', lose: 'Okay, du var bedre. Viser du mig, hvordan?' } },
        { elo: 500, name: 'Opa Fritz', face: { skin: '#efc7a3', hair: 'side', hc: '#e6e6e6', eyes: 'glasses', mouth: 'smile', acc: 'beard', bg: '#c9a27e' },
            de: { tag: 'Gemütlicher Rentner. Spielt seit 60 Jahren – meistens im Park.', hello: 'Setz dich, Kind. Kaffee? Nein? Dann eben Schach.', move: ['Früher hatten wir noch Holzfiguren.', 'Langsam, langsam. Die Figuren laufen nicht weg.', 'Das hat mir mein Vater beigebracht.'], win: 'Siehst du, Erfahrung schlägt Jugend.', lose: 'Gut gespielt! Du erinnerst mich an mich – vor 60 Jahren.' },
            en: { tag: 'Cosy pensioner. Has played for 60 years – mostly in the park.', hello: 'Sit down, young one. Coffee? No? Chess then.', move: ['Back in my day we had wooden pieces.', 'Slowly, slowly. The pieces won’t run away.', 'My father taught me that one.'], win: 'See, experience beats youth.', lose: 'Well played! You remind me of me – 60 years ago.' },
            da: { tag: 'Hyggelig pensionist. Har spillet i 60 år – mest i parken.', hello: 'Sæt dig, barn. Kaffe? Nej? Så skak.', move: ['I gamle dage havde vi træbrikker.', 'Langsomt, langsomt. Brikkerne løber ikke væk.', 'Det lærte min far mig.'], win: 'Se, erfaring slår ungdom.', lose: 'Godt spillet! Du minder mig om mig selv – for 60 år siden.' } },
        { elo: 600, name: 'Jonas', face: { skin: '#f1cdb0', hair: 'short', hc: '#4a3426', eyes: 'dot', mouth: 'smirk', acc: 'cap', bg: '#8e7cf0' },
            de: { tag: 'Gamer. Spielt Schach wie ein Ranked-Match.', hello: 'GLHF! Mal sehen, ob du carryst.', move: ['Easy.', 'Das war ein Big-Brain-Move.', 'Lag! Das zählt nicht… doch, zählt.'], win: 'GG EZ. Nein Spass, GG WP.', lose: 'GG. Meine Maus hat gesponnen.' },
            en: { tag: 'Gamer. Plays chess like a ranked match.', hello: 'GLHF! Let’s see if you can carry.', move: ['Easy.', 'Big-brain move right there.', 'Lag! That doesn’t count… okay, it counts.'], win: 'GG EZ. Kidding, GG WP.', lose: 'GG. My mouse was acting up.' },
            da: { tag: 'Gamer. Spiller skak som en ranked kamp.', hello: 'GLHF! Lad os se, om du kan carry.', move: ['Easy.', 'Det var et big-brain-træk.', 'Lag! Det tæller ikke… jo, det tæller.'], win: 'GG EZ. Sjov, GG WP.', lose: 'GG. Min mus drillede.' } },
        { elo: 700, name: 'Sofia', face: { skin: '#f4d6c0', hair: 'bun', hc: '#1f1b1a', eyes: 'closed', mouth: 'smile', acc: 'tiara', bg: '#f7c6d9' },
            de: { tag: 'Ballerina. Ihre Figuren tanzen übers Brett.', hello: 'Bereit für einen kleinen Tanz auf 64 Feldern?', move: ['Und eine elegante Drehung …', 'Mein Springer macht eine Pirouette.', 'Grazie ist alles.'], win: 'Verbeugung, Vorhang, Applaus!', lose: 'Ein wunderschönes Duett. Danke für den Tanz.' },
            en: { tag: 'Ballerina. Her pieces dance across the board.', hello: 'Ready for a little dance on 64 squares?', move: ['And an elegant turn …', 'My knight does a pirouette.', 'Grace is everything.'], win: 'Bow, curtain, applause!', lose: 'A beautiful duet. Thank you for the dance.' },
            da: { tag: 'Ballerina. Hendes brikker danser over brættet.', hello: 'Klar til en lille dans på 64 felter?', move: ['Og en elegant drejning …', 'Min springer laver en piruette.', 'Ynde er alt.'], win: 'Buk, tæppe, bifald!', lose: 'En smuk duet. Tak for dansen.' } },
        { elo: 800, name: 'Bruno', face: { skin: '#d79e74', hair: 'none', hc: '#000', eyes: 'dot', mouth: 'grin', acc: 'helmet', bg: '#f2a541' },
            de: { tag: 'Bauarbeiter. Baut Bauernketten wie Mauern.', hello: 'Schach ist wie Bauen: erst das Fundament, dann das Dach.', move: ['Stein auf Stein.', 'Diese Bauernkette hält bombenfest.', 'Hier wird gerade umgebaut.'], win: 'Rohbau fertig – und du bist eingemauert.', lose: 'Okay, da war ein Statikfehler drin.' },
            en: { tag: 'Builder. Builds pawn chains like walls.', hello: 'Chess is like building: foundation first, then the roof.', move: ['Brick by brick.', 'This pawn chain is rock solid.', 'Renovation in progress.'], win: 'Shell finished – and you’re walled in.', lose: 'Okay, there was a structural flaw.' },
            da: { tag: 'Bygningsarbejder. Bygger bondekæder som mure.', hello: 'Skak er som at bygge: først fundamentet, så taget.', move: ['Sten på sten.', 'Den her bondekæde holder bombesikkert.', 'Her bygges der om.'], win: 'Råhuset er færdigt – og du er muret inde.', lose: 'Okay, der var en statikfejl.' } },
        { elo: 900, name: 'Lea', face: { skin: '#f0c9a6', hair: 'curly', hc: '#8a4b2a', eyes: 'glasses', mouth: 'smile', acc: 'none', bg: '#a7d8b8' },
            de: { tag: 'Studentin. Hat jedes Schachbuch der Bibliothek ausgeliehen.', hello: 'Laut Kapitel 3 sollte ich jetzt das Zentrum besetzen.', move: ['Das steht so auf Seite 112.', 'Interessant – das kenne ich aus einem Buch.', 'Theoretisch ist das stark.'], win: 'Das Buch hatte recht!', lose: 'Das Kapitel muss ich nochmal lesen.' },
            en: { tag: 'Student. Has borrowed every chess book in the library.', hello: 'According to chapter 3 I should take the centre now.', move: ['That’s on page 112.', 'Interesting – I know this from a book.', 'In theory this is strong.'], win: 'The book was right!', lose: 'I need to reread that chapter.' },
            da: { tag: 'Studerende. Har lånt alle skakbøger på biblioteket.', hello: 'Ifølge kapitel 3 skal jeg nu besætte centrum.', move: ['Det står på side 112.', 'Interessant – det kender jeg fra en bog.', 'Teoretisk er det stærkt.'], win: 'Bogen havde ret!', lose: 'Det kapitel må jeg læse igen.' } },
        { elo: 1000, name: 'Chef Marco', face: { skin: '#e7b993', hair: 'short', hc: '#2b2020', eyes: 'happy', mouth: 'grin', acc: 'chef', bg: '#f08a6c' },
            de: { tag: 'Koch. Kocht seine Gegner langsam weich.', hello: 'Heute auf der Karte: Schachmatt à la Marco!', move: ['Eine Prise Druck auf f7 …', 'Das Zentrum muss noch etwas köcheln.', 'Mamma mia, was für ein Zug!'], win: 'Serviert! Buon appetito.', lose: 'Angebrannt. Das passiert den Besten.' },
            en: { tag: 'Chef. Slowly simmers his opponents.', hello: 'On today’s menu: checkmate à la Marco!', move: ['A pinch of pressure on f7 …', 'The centre needs to simmer a bit.', 'Mamma mia, what a move!'], win: 'Served! Buon appetito.', lose: 'Burnt. Happens to the best of us.' },
            da: { tag: 'Kok. Simrer langsomt sine modstandere mørre.', hello: 'Dagens menu: skakmat à la Marco!', move: ['En knivspids pres på f7 …', 'Centrum skal lige simre lidt.', 'Mamma mia, sikke et træk!'], win: 'Serveret! Buon appetito.', lose: 'Brændt på. Det sker for de bedste.' } },
        { elo: 1100, name: 'Tante Erna', face: { skin: '#f2cfb4', hair: 'bun', hc: '#b8b8c0', eyes: 'glasses', mouth: 'flat', acc: 'none', bg: '#c3a6d8' },
            de: { tag: 'Strenge Tante. Strickt während der Partie.', hello: 'Setz dich gerade hin. Und Ellbogen vom Tisch.', move: ['Masche für Masche.', 'Das hättest du besser decken sollen, mein Kind.', 'Tsss. Unordentlich, diese Stellung.'], win: 'Siehst du. Ordnung muss sein.', lose: 'Na gut. Aber nur, weil ich eine Masche fallen liess.' },
            en: { tag: 'Strict auntie. Knits during the game.', hello: 'Sit up straight. And elbows off the table.', move: ['Stitch by stitch.', 'You should have guarded that, dear.', 'Tsk. Such an untidy position.'], win: 'You see. Order matters.', lose: 'Fine. But only because I dropped a stitch.' },
            da: { tag: 'Streng tante. Strikker under partiet.', hello: 'Sid ordentligt. Og albuerne væk fra bordet.', move: ['Maske for maske.', 'Det burde du have dækket bedre, min ven.', 'Tsk. Sikke en rodet stilling.'], win: 'Ser du. Orden skal der være.', lose: 'Nå godt. Men kun fordi jeg tabte en maske.' } },
        { elo: 1200, name: 'Kapitän Sven', face: { skin: '#e2ad85', hair: 'side', hc: '#d9d2c5', eyes: 'dot', mouth: 'smile', acc: 'beard', bg: '#5fa8d3' },
            de: { tag: 'Alter Seebär. Segelt mit seinen Türmen über offene Linien.', hello: 'Ahoi! Leinen los zur Partie!', move: ['Volle Fahrt voraus!', 'Die Türme segeln auf die offene Linie.', 'Ich rieche Sturm auf deinem Königsflügel.'], win: 'Dein König ist versenkt. Ahoi!', lose: 'Schiffbruch. Aber ein Seemann gibt nie auf.' },
            en: { tag: 'Old sea dog. Sails his rooks down open files.', hello: 'Ahoy! Cast off for the game!', move: ['Full speed ahead!', 'The rooks are sailing the open file.', 'I smell a storm on your kingside.'], win: 'Your king is sunk. Ahoy!', lose: 'Shipwrecked. But a sailor never gives up.' },
            da: { tag: 'Gammel søulk. Sejler med tårnene ad åbne linjer.', hello: 'Ohøj! Kast los til partiet!', move: ['Fuld kraft frem!', 'Tårnene sejler ad den åbne linje.', 'Jeg lugter storm på din kongefløj.'], win: 'Din konge er sænket. Ohøj!', lose: 'Skibbrud. Men en sømand giver aldrig op.' } },
        { elo: 1300, name: 'Detektivin Nina', face: { skin: '#f1cbb0', hair: 'long', hc: '#b5442f', eyes: 'monocle', mouth: 'smirk', acc: 'beret', bg: '#6c7a89' },
            de: { tag: 'Detektivin. Findet jede Schwäche in deiner Stellung.', hello: 'Interessant … ich spüre schon Spuren einer Schwäche.', move: ['Elementar.', 'Der Täter ist dein ungedeckter Läufer.', 'Alle Hinweise führen zu f7.'], win: 'Fall gelöst. Der Mörder war die Dame.', lose: 'Diesen Fall hast du gelöst. Respekt.' },
            en: { tag: 'Detective. Finds every weakness in your position.', hello: 'Interesting … I already sense traces of a weakness.', move: ['Elementary.', 'The culprit is your loose bishop.', 'All clues lead to f7.'], win: 'Case closed. The queen did it.', lose: 'You solved this case. Respect.' },
            da: { tag: 'Detektiv. Finder enhver svaghed i din stilling.', hello: 'Interessant … jeg fornemmer allerede spor af en svaghed.', move: ['Elementært.', 'Gerningsmanden er din udækkede løber.', 'Alle spor fører til f7.'], win: 'Sagen er opklaret. Det var dronningen.', lose: 'Den sag opklarede du. Respekt.' } },
        { elo: 1400, name: 'Rocky', face: { skin: '#c98d63', hair: 'none', hc: '#000', eyes: 'dot', mouth: 'teeth', acc: 'bandana', bg: '#e05656' },
            de: { tag: 'Boxer. Spielt aggressiv und geht immer auf den König.', hello: 'Handschuhe an! Ich geh direkt auf deinen König.', move: ['Linke Gerade auf h7!', 'Bumm! Noch einer.', 'Ich weiche nicht zurück.'], win: 'K.o. in der Runde, die ich wollte!', lose: 'Gute Deckung. Ich komm zurück.' },
            en: { tag: 'Boxer. Plays aggressively and always goes for the king.', hello: 'Gloves on! I’m going straight for your king.', move: ['Left jab on h7!', 'Boom! Another one.', 'I never step back.'], win: 'Knockout in the round I wanted!', lose: 'Good guard. I’ll be back.' },
            da: { tag: 'Bokser. Spiller aggressivt og går altid efter kongen.', hello: 'Handskerne på! Jeg går direkte efter din konge.', move: ['Venstre lige på h7!', 'Bum! En til.', 'Jeg viger ikke.'], win: 'Knockout i den runde, jeg ville!', lose: 'God dækning. Jeg kommer igen.' } },
        { elo: 1500, name: 'Professor Klug', face: { skin: '#efc6a2', hair: 'side', hc: '#9a9a9a', eyes: 'glasses', mouth: 'flat', acc: 'mustache', bg: '#8aa0c8' },
            de: { tag: 'Lehrer. Erklärt dir jeden Fehler – ob du willst oder nicht.', hello: 'Guten Tag. Heute lernen wir: Bauernstrukturen.', move: ['Merke: Springer am Rand bringt Kummer und Schand.', 'Das gibt eine Notiz ins Klassenbuch.', 'Wer kann mir sagen, warum dieser Zug gut ist?'], win: 'Prüfung nicht bestanden. Nachsitzen!', lose: 'Ausgezeichnet. Eine glatte Sechs!' },
            en: { tag: 'Teacher. Explains every mistake – whether you like it or not.', hello: 'Good day. Today’s topic: pawn structures.', move: ['Remember: a knight on the rim is dim.', 'That goes in the class register.', 'Who can tell me why this move is good?'], win: 'Exam failed. Detention!', lose: 'Excellent. Top marks!' },
            da: { tag: 'Lærer. Forklarer hver fejl – om du vil eller ej.', hello: 'Goddag. I dag lærer vi: bondestrukturer.', move: ['Husk: en springer på kanten er en skam.', 'Det kommer i protokollen.', 'Hvem kan sige, hvorfor det træk er godt?'], win: 'Eksamen ikke bestået. Eftersidning!', lose: 'Fremragende. Topkarakter!' } },
        { elo: 1600, name: 'Luna', face: { skin: '#e8d2c8', hair: 'long', hc: '#5b3d8c', eyes: 'wink', mouth: 'smirk', acc: 'witch', bg: '#3c2f5c' },
            de: { tag: 'Mystikerin. Liest deine Züge in den Sternen.', hello: 'Die Sterne sagen … du verlierst in 30 Zügen.', move: ['Ich sah diesen Zug in meiner Kristallkugel.', 'Der Mond steht günstig für meinen Läufer.', 'Abrakadabra – Fesselung!'], win: 'Die Sterne lügen nie.', lose: 'Seltsam … die Sterne waren heute bewölkt.' },
            en: { tag: 'Mystic. Reads your moves in the stars.', hello: 'The stars say … you lose in 30 moves.', move: ['I saw this move in my crystal ball.', 'The moon favours my bishop.', 'Abracadabra – pin!'], win: 'The stars never lie.', lose: 'Strange … the stars were cloudy today.' },
            da: { tag: 'Mystiker. Læser dine træk i stjernerne.', hello: 'Stjernerne siger … du taber om 30 træk.', move: ['Jeg så det træk i min krystalkugle.', 'Månen står gunstigt for min løber.', 'Abrakadabra – binding!'], win: 'Stjernerne lyver aldrig.', lose: 'Mærkeligt … stjernerne var skjult i dag.' } },
        { elo: 1700, name: 'Ritter Roland', face: { skin: '#eebd97', hair: 'none', hc: '#000', eyes: 'dot', mouth: 'flat', acc: 'helmet', bg: '#9aa4ad' },
            de: { tag: 'Ritter. Kämpft ehrenhaft – und mit vielen Springerzügen.', hello: 'Ich fordere Euch zum Duell! Möge der Bessere siegen.', move: ['Für König und Krone!', 'Mein Ross springt, wo keiner es erwartet.', 'Ein Ritter weicht nie.'], win: 'Der Sieg gehört der Ehre!', lose: 'Ihr habt ritterlich gekämpft. Ich verneige mich.' },
            en: { tag: 'Knight. Fights honourably – with lots of knight moves.', hello: 'I challenge thee to a duel! May the better one win.', move: ['For king and crown!', 'My steed leaps where none expect it.', 'A knight never retreats.'], win: 'Victory belongs to honour!', lose: 'Thou hast fought nobly. I bow.' },
            da: { tag: 'Ridder. Kæmper ærefuldt – med mange springertræk.', hello: 'Jeg udfordrer Dem til duel! Må den bedste vinde.', move: ['For konge og krone!', 'Min hest springer, hvor ingen venter det.', 'En ridder viger aldrig.'], win: 'Sejren tilhører æren!', lose: 'I kæmpede ridderligt. Jeg bukker.' } },
        { elo: 1800, name: 'Dr. Zug', face: { skin: '#d7a27c', hair: 'pony', hc: '#1c1c1c', eyes: 'glasses', mouth: 'smile', acc: 'headband', bg: '#7fd1c7' },
            de: { tag: 'Ärztin. Stellt präzise Diagnosen deiner Stellung.', hello: 'Bitte frei machen – ich untersuche deine Stellung.', move: ['Diagnose: chronisch schwaches Feld d5.', 'Das tut jetzt kurz weh.', 'Puls des Königs: kritisch.'], win: 'Therapie erfolgreich – für mich.', lose: 'Gesund und munter, deine Stellung. Gratuliere.' },
            en: { tag: 'Doctor. Makes precise diagnoses of your position.', hello: 'Please lie down – I’ll examine your position.', move: ['Diagnosis: chronic weakness on d5.', 'This will sting for a second.', 'King’s pulse: critical.'], win: 'Treatment successful – for me.', lose: 'Your position is healthy and well. Congratulations.' },
            da: { tag: 'Læge. Stiller præcise diagnoser af din stilling.', hello: 'Læg dig venligst – jeg undersøger din stilling.', move: ['Diagnose: kronisk svagt felt på d5.', 'Det her gør lige lidt ondt.', 'Kongens puls: kritisk.'], win: 'Behandlingen lykkedes – for mig.', lose: 'Din stilling er sund og rask. Tillykke.' } },
        { elo: 1900, name: 'Ken', face: { skin: '#eac9a0', hair: 'bun', hc: '#111', eyes: 'closed', mouth: 'flat', acc: 'headband', bg: '#c94c4c' },
            de: { tag: 'Samurai. Ruhig, diszipliniert, ein Schnitt genügt.', hello: 'Ich verneige mich. Möge die Klinge entscheiden.', move: ['Ein Schnitt.', 'Geduld ist die schärfste Waffe.', 'Der Wind dreht sich.'], win: 'Der Kampf ist vorbei, bevor er begann.', lose: 'Du hast meinen Respekt verdient.' },
            en: { tag: 'Samurai. Calm, disciplined, one cut is enough.', hello: 'I bow. Let the blade decide.', move: ['One cut.', 'Patience is the sharpest weapon.', 'The wind is turning.'], win: 'The fight was over before it began.', lose: 'You have earned my respect.' },
            da: { tag: 'Samurai. Rolig, disciplineret, ét snit er nok.', hello: 'Jeg bukker. Lad klingen afgøre det.', move: ['Ét snit.', 'Tålmodighed er det skarpeste våben.', 'Vinden vender.'], win: 'Kampen var forbi, før den begyndte.', lose: 'Du har fortjent min respekt.' } },
        { elo: 2000, name: 'Gräfin Viktoria', face: { skin: '#f6dcc8', hair: 'curly', hc: '#e9d08a', eyes: 'sleepy', mouth: 'smirk', acc: 'tiara', bg: '#b28fd6' },
            de: { tag: 'Aristokratin. Findet Bauernopfer unter ihrer Würde.', hello: 'Wie reizend. Ein neuer Gegner für meinen Salon.', move: ['Bauern sind zum Opfern da, Liebes.', 'Wie bürgerlich, dieser Zug.', 'Tee? Ich habe Zeit.'], win: 'Man gewinnt mit Stil, Darling.', lose: 'Wie … ungewöhnlich. Ich gratuliere.' },
            en: { tag: 'Aristocrat. Finds pawn sacrifices beneath her.', hello: 'How charming. A new opponent for my salon.', move: ['Pawns are for sacrificing, darling.', 'How common, that move.', 'Tea? I have time.'], win: 'One wins with style, darling.', lose: 'How … unusual. Congratulations.' },
            da: { tag: 'Aristokrat. Synes bondeofre er under hendes værdighed.', hello: 'Hvor yndigt. En ny modstander til min salon.', move: ['Bønder er til at ofre, skat.', 'Hvor borgerligt, det træk.', 'Te? Jeg har tid.'], win: 'Man vinder med stil, skat.', lose: 'Hvor … usædvanligt. Tillykke.' } },
        { elo: 2100, name: 'Max Turbo', face: { skin: '#f0c4a0', hair: 'spiky', hc: '#e04848', eyes: 'shades', mouth: 'grin', acc: 'none', bg: '#ffb703' },
            de: { tag: 'Rennfahrer. Zieht schneller, als du denken kannst.', hello: 'Motor an! Wer zuerst matt setzt, gewinnt.', move: ['Vollgas!', 'Überholmanöver auf der a-Linie!', 'Boxenstopp? Nicht nötig.'], win: 'Zielflagge! Erster!', lose: 'Reifenschaden. Nächstes Rennen gehört mir.' },
            en: { tag: 'Racing driver. Moves faster than you can think.', hello: 'Engines on! First to checkmate wins.', move: ['Full throttle!', 'Overtaking on the a-file!', 'Pit stop? Not needed.'], win: 'Chequered flag! First place!', lose: 'Puncture. The next race is mine.' },
            da: { tag: 'Racerkører. Trækker hurtigere, end du kan tænke.', hello: 'Motoren i gang! Den, der sætter mat først, vinder.', move: ['Fuld gas!', 'Overhaling på a-linjen!', 'Pitstop? Ikke nødvendigt.'], win: 'Ternet flag! Førsteplads!', lose: 'Punktering. Næste løb er mit.' } },
        { elo: 2200, name: 'Zara', face: { skin: '#a86f4d', hair: 'curly', hc: '#1a1210', eyes: 'shades', mouth: 'smile', acc: 'pilot', bg: '#6fb3e0' },
            de: { tag: 'Pilotin. Behält immer den Überblick von oben.', hello: 'Hier spricht Ihre Kapitänin. Wir starten zur Partie.', move: ['Steigflug über den Damenflügel.', 'Leichte Turbulenzen auf e5.', 'Kurs auf deinen König gesetzt.'], win: 'Sanfte Landung. Danke, dass Sie mit mir geflogen sind.', lose: 'Notlandung. Gut geflogen, Co-Pilot.' },
            en: { tag: 'Pilot. Always keeps the overview from above.', hello: 'This is your captain speaking. Taking off for the game.', move: ['Climbing over the queenside.', 'Slight turbulence on e5.', 'Course set for your king.'], win: 'Smooth landing. Thanks for flying with me.', lose: 'Emergency landing. Well flown, co-pilot.' },
            da: { tag: 'Pilot. Har altid overblikket fra oven.', hello: 'Det er kaptajnen, der taler. Vi letter til partiet.', move: ['Stigning over dronningefløjen.', 'Let turbulens på e5.', 'Kurs sat mod din konge.'], win: 'Blød landing. Tak fordi du fløj med mig.', lose: 'Nødlanding. Godt fløjet, andenpilot.' } },
        { elo: 2300, name: 'Magier Orlin', face: { skin: '#efd2b8', hair: 'long', hc: '#f2f2f2', eyes: 'dot', mouth: 'smile', acc: 'wizard', bg: '#4d5bd1' },
            de: { tag: 'Uralter Zauberer. Verwandelt Bauern in Damen.', hello: 'Ah, ein Lehrling! Zeig mir deine Magie.', move: ['Hokuspokus – Abzugsschach!', 'Dieser Bauer wird bald eine Dame.', 'Ich zaubere eine Fesselung.'], win: 'Der Zauber ist vollbracht.', lose: 'Der Lehrling übertrifft den Meister!' },
            en: { tag: 'Ancient wizard. Turns pawns into queens.', hello: 'Ah, an apprentice! Show me your magic.', move: ['Hocus pocus – discovered check!', 'This pawn will soon be a queen.', 'I conjure a pin.'], win: 'The spell is complete.', lose: 'The apprentice surpasses the master!' },
            da: { tag: 'Ældgammel troldmand. Forvandler bønder til dronninger.', hello: 'Ah, en lærling! Vis mig din magi.', move: ['Hokus pokus – afdækkerskak!', 'Denne bonde bliver snart dronning.', 'Jeg tryller en binding.'], win: 'Fortryllelsen er fuldbragt.', lose: 'Lærlingen overgår mesteren!' } },
        { elo: 2400, name: 'Agentin Null', face: { skin: '#e3b897', hair: 'side', hc: '#0f0f0f', eyes: 'shades', mouth: 'flat', acc: 'none', bg: '#2f3640' },
            de: { tag: 'Geheimagentin. Verrät nie ihren Plan.', hello: 'Diese Partie ist streng geheim.', move: ['Mission läuft.', 'Du hast nichts gesehen.', 'Zielperson: König auf g1.'], win: 'Mission erfüllt. Diese Nachricht zerstört sich selbst.', lose: 'Tarnung aufgeflogen. Gut gemacht.' },
            en: { tag: 'Secret agent. Never reveals her plan.', hello: 'This game is top secret.', move: ['Mission in progress.', 'You saw nothing.', 'Target: king on g1.'], win: 'Mission accomplished. This message will self-destruct.', lose: 'Cover blown. Well done.' },
            da: { tag: 'Hemmelig agent. Afslører aldrig sin plan.', hello: 'Dette parti er tophemmeligt.', move: ['Missionen er i gang.', 'Du så ingenting.', 'Mål: kongen på g1.'], win: 'Mission fuldført. Denne besked destruerer sig selv.', lose: 'Dækket afsløret. Godt gået.' } },
        { elo: 2500, name: 'Robo-7', face: { skin: '#b9c3cc', hair: 'none', hc: '#000', eyes: 'robot', mouth: 'teeth', acc: 'antenna', bg: '#45c4b0' },
            de: { tag: 'Roboter. Rechnet, piept, gewinnt.', hello: 'PIEP. GEGNER ERKANNT. PARTIE WIRD GESTARTET.', move: ['BERECHNUNG ABGESCHLOSSEN.', 'WAHRSCHEINLICHKEIT FÜR SIEG: STEIGEND.', 'BIEP BOOP. SCHACH.'], win: 'SIEG BESTÄTIGT. MENSCH: 0, MASCHINE: 1.', lose: 'FEHLER 404: SIEG NICHT GEFUNDEN.' },
            en: { tag: 'Robot. Calculates, beeps, wins.', hello: 'BEEP. OPPONENT DETECTED. STARTING GAME.', move: ['CALCULATION COMPLETE.', 'PROBABILITY OF VICTORY: RISING.', 'BEEP BOOP. CHECK.'], win: 'VICTORY CONFIRMED. HUMAN: 0, MACHINE: 1.', lose: 'ERROR 404: VICTORY NOT FOUND.' },
            da: { tag: 'Robot. Regner, bipper, vinder.', hello: 'BIP. MODSTANDER FUNDET. PARTIET STARTER.', move: ['BEREGNING FÆRDIG.', 'SANDSYNLIGHED FOR SEJR: STIGENDE.', 'BIP BOP. SKAK.'], win: 'SEJR BEKRÆFTET. MENNESKE: 0, MASKINE: 1.', lose: 'FEJL 404: SEJR IKKE FUNDET.' } },
        { elo: 2600, name: 'Meisterin Hana', face: { skin: '#f1d3b5', hair: 'bun', hc: '#202020', eyes: 'closed', mouth: 'smile', acc: 'none', bg: '#9ccfa0' },
            de: { tag: 'Zen-Meisterin. Atmet ruhig, spielt tödlich.', hello: 'Atme ein. Atme aus. Und nun: spiel.', move: ['Der Fluss findet seinen Weg.', 'Leere den Geist. Fülle das Zentrum.', 'Stille ist auch ein Zug.'], win: 'Alles ist im Gleichgewicht – ausser deinem König.', lose: 'Du hast den Weg gefunden. Wunderschön.' },
            en: { tag: 'Zen master. Breathes calmly, plays deadly.', hello: 'Breathe in. Breathe out. Now: play.', move: ['The river finds its way.', 'Empty the mind. Fill the centre.', 'Stillness is also a move.'], win: 'Everything is in balance – except your king.', lose: 'You found the way. Beautiful.' },
            da: { tag: 'Zen-mester. Ånder roligt, spiller dødbringende.', hello: 'Ånd ind. Ånd ud. Og nu: spil.', move: ['Floden finder sin vej.', 'Tøm sindet. Fyld centrum.', 'Stilhed er også et træk.'], win: 'Alt er i balance – undtagen din konge.', lose: 'Du fandt vejen. Smukt.' } },
        { elo: 2700, name: 'König Leo', face: { skin: '#e6b48c', hair: 'curly', hc: '#d08a2c', eyes: 'dot', mouth: 'smirk', acc: 'crown', bg: '#d4a82f' },
            de: { tag: 'König. Duldet keinen Widerspruch auf seinem Brett.', hello: 'Knie nieder! Du stehst vor dem König des Brettes.', move: ['So befehle ich es.', 'Meine Untertanen marschieren.', 'Ein König zieht nur einmal – aber richtig.'], win: 'Lang lebe der König!', lose: 'Ich … danke ab. Für heute.' },
            en: { tag: 'King. Tolerates no objection on his board.', hello: 'Kneel! You stand before the king of the board.', move: ['So I command.', 'My subjects march.', 'A king moves once – but properly.'], win: 'Long live the king!', lose: 'I … abdicate. For today.' },
            da: { tag: 'Konge. Tåler ingen modsigelse på sit bræt.', hello: 'Knæl! Du står foran brættets konge.', move: ['Således befaler jeg.', 'Mine undersåtter marcherer.', 'En konge flytter én gang – men rigtigt.'], win: 'Længe leve kongen!', lose: 'Jeg … abdicerer. For i dag.' } },
        { elo: 2800, name: 'Königin Ada', face: { skin: '#f3d6c1', hair: 'long', hc: '#2b1d3a', eyes: 'sleepy', mouth: 'smirk', acc: 'crown', bg: '#8c4fd1' },
            de: { tag: 'Königin. Die stärkste Figur auf dem Brett – und sie weiss es.', hello: 'Die Dame bewegt sich, wohin sie will. Du auch?', move: ['Ich bin überall gleichzeitig.', 'Wer hat dir erlaubt, dich zu bewegen?', 'Eine Königin wartet nicht.'], win: 'Die Dame regiert. Immer.', lose: 'Beeindruckend. Du darfst meine Hand küssen.' },
            en: { tag: 'Queen. The strongest piece on the board – and she knows it.', hello: 'The queen goes wherever she pleases. Do you?', move: ['I am everywhere at once.', 'Who allowed you to move?', 'A queen does not wait.'], win: 'The queen rules. Always.', lose: 'Impressive. You may kiss my hand.' },
            da: { tag: 'Dronning. Den stærkeste brik på brættet – og det ved hun.', hello: 'Dronningen går, hvorhen hun vil. Gør du?', move: ['Jeg er overalt på én gang.', 'Hvem gav dig lov til at flytte?', 'En dronning venter ikke.'], win: 'Dronningen regerer. Altid.', lose: 'Imponerende. Du må kysse min hånd.' } },
        { elo: 2900, name: 'Der Schatten', face: { skin: '#5a5a6e', hair: 'none', hc: '#000', eyes: 'robot', mouth: 'flat', acc: 'hood', bg: '#16161d' },
            de: { tag: 'Niemand kennt sein Gesicht. Er spielt fast fehlerlos.', hello: '…', move: ['…', 'Du siehst mich nicht kommen.', 'Die Dunkelheit hat Geduld.'], win: 'Und wieder verschwindet ein König im Schatten.', lose: 'Unmöglich … du hast mich gesehen.' },
            en: { tag: 'No one knows his face. He plays almost flawlessly.', hello: '…', move: ['…', 'You won’t see me coming.', 'The darkness is patient.'], win: 'Another king vanishes into the shadows.', lose: 'Impossible … you saw me.' },
            da: { tag: 'Ingen kender hans ansigt. Han spiller næsten fejlfrit.', hello: '…', move: ['…', 'Du ser mig ikke komme.', 'Mørket er tålmodigt.'], win: 'Endnu en konge forsvinder i skyggen.', lose: 'Umuligt … du så mig.' } },
        { elo: 3000, name: 'Titan', face: { skin: '#7d8fb3', hair: 'none', hc: '#000', eyes: 'robot', mouth: 'teeth', acc: 'halo', bg: '#0e2a4d' },
            de: { tag: 'Der letzte Wächter vor dem Joker. Fast unbesiegbar.', hello: 'Du willst zum Joker? Dann musst du an mir vorbei.', move: ['Ich bin der Berg. Du bist der Wind.', 'Jeder Zug ist ein Erdbeben.', 'Kaum jemand kommt so weit.'], win: 'Der Weg zum Joker bleibt dir verschlossen.', lose: 'Du bist würdig. Der Joker erwartet dich.' },
            en: { tag: 'The last guardian before the Joker. Nearly unbeatable.', hello: 'You want the Joker? Then get past me.', move: ['I am the mountain. You are the wind.', 'Every move is an earthquake.', 'Few ever get this far.'], win: 'The road to the Joker stays closed to you.', lose: 'You are worthy. The Joker awaits you.' },
            da: { tag: 'Den sidste vogter før Jokeren. Næsten ubesejrelig.', hello: 'Vil du til Jokeren? Så må du forbi mig.', move: ['Jeg er bjerget. Du er vinden.', 'Hvert træk er et jordskælv.', 'Næsten ingen når så langt.'], win: 'Vejen til Jokeren forbliver lukket for dig.', lose: 'Du er værdig. Jokeren venter på dig.' } }
    ];

    const DRAW = { de: 'Remis. Fair geteilt.', en: 'A draw. Fairly shared.', da: 'Remis. Retfærdigt delt.' };
    const byElo = new Map(BOTS.map(b => [b.elo, b]));

    function langKey(lang) {
        const l = String(lang || 'de').toLowerCase();
        return l.startsWith('da') ? 'da' : l.startsWith('en') ? 'en' : 'de';
    }

    function say(elo, kind, lang) {
        const b = byElo.get(elo);
        if (!b) return '';
        const L = b[langKey(lang)];
        if (kind === 'draw') return DRAW[langKey(lang)];
        const v = L[kind];
        return Array.isArray(v) ? v[Math.floor(Math.random() * v.length)] : (v || '');
    }

    /* ---------------- Gesichter (eigene SVG-Zeichnungen) ---------------- */
    function eyes(type) {
        const L = 25, R = 39, Y = 33;
        switch (type) {
            case 'happy': return `<path d="M${L - 3} ${Y + 1}q3-4 6 0M${R - 3} ${Y + 1}q3-4 6 0" stroke="#2b2b2b" stroke-width="2" fill="none" stroke-linecap="round"/>`;
            case 'sleepy': return `<path d="M${L - 3} ${Y}h6M${R - 3} ${Y}h6" stroke="#2b2b2b" stroke-width="2" stroke-linecap="round"/><path d="M${L - 3} ${Y}q3 3 6 0M${R - 3} ${Y}q3 3 6 0" fill="#2b2b2b"/>`;
            case 'closed': return `<path d="M${L - 3} ${Y}q3 3 6 0M${R - 3} ${Y}q3 3 6 0" stroke="#2b2b2b" stroke-width="2" fill="none" stroke-linecap="round"/>`;
            case 'wink': return `<circle cx="${L}" cy="${Y}" r="2.4" fill="#2b2b2b"/><path d="M${R - 3} ${Y}q3 3 6 0" stroke="#2b2b2b" stroke-width="2" fill="none" stroke-linecap="round"/>`;
            case 'glasses': return `<circle cx="${L}" cy="${Y}" r="5" fill="#ffffff55" stroke="#2b2b2b" stroke-width="1.8"/><circle cx="${R}" cy="${Y}" r="5" fill="#ffffff55" stroke="#2b2b2b" stroke-width="1.8"/><path d="M${L + 5} ${Y}h4" stroke="#2b2b2b" stroke-width="1.8"/><circle cx="${L}" cy="${Y}" r="1.8" fill="#2b2b2b"/><circle cx="${R}" cy="${Y}" r="1.8" fill="#2b2b2b"/>`;
            case 'shades': return `<path d="M${L - 7} ${Y - 3}h${R - L + 14}v3q0 5-6 5h-2q-4 0-5-4h-2q-1 4-5 4h-2q-6 0-6-5z" fill="#141414"/><path d="M${L - 4} ${Y - 1}h3" stroke="#ffffff88" stroke-width="1.2"/>`;
            case 'monocle': return `<circle cx="${L}" cy="${Y}" r="2.4" fill="#2b2b2b"/><circle cx="${R}" cy="${Y}" r="2.4" fill="#2b2b2b"/><circle cx="${R}" cy="${Y}" r="5.5" fill="none" stroke="#c9a227" stroke-width="1.8"/><path d="M${R + 5} ${Y + 2}q3 8 0 14" stroke="#c9a227" stroke-width="1" fill="none"/>`;
            case 'robot': return `<rect x="${L - 4}" y="${Y - 3}" width="8" height="6" rx="2" fill="#7df9ff"/><rect x="${R - 4}" y="${Y - 3}" width="8" height="6" rx="2" fill="#7df9ff"/>`;
            default: return `<circle cx="${L}" cy="${Y}" r="2.4" fill="#2b2b2b"/><circle cx="${R}" cy="${Y}" r="2.4" fill="#2b2b2b"/>`;
        }
    }
    function mouth(type) {
        switch (type) {
            case 'grin': return '<path d="M24 42q8 9 16 0z" fill="#7a2f2f"/><path d="M26 42.5h12" stroke="#fff" stroke-width="2"/>';
            case 'o': return '<ellipse cx="32" cy="44" rx="3" ry="3.5" fill="#7a2f2f"/>';
            case 'flat': return '<path d="M27 44h10" stroke="#5a2b2b" stroke-width="2" stroke-linecap="round"/>';
            case 'smirk': return '<path d="M26 44q6 3 11-2" stroke="#5a2b2b" stroke-width="2" fill="none" stroke-linecap="round"/>';
            case 'tongue': return '<path d="M25 42q7 7 14 0z" fill="#7a2f2f"/><ellipse cx="32" cy="46" rx="3" ry="2" fill="#e57373"/>';
            case 'teeth': return '<rect x="25" y="41" width="14" height="6" rx="2" fill="#fff" stroke="#3a3a3a" stroke-width="1.2"/><path d="M29.5 41v6M34.5 41v6" stroke="#3a3a3a" stroke-width="1"/>';
            default: return '<path d="M26 42q6 6 12 0" stroke="#5a2b2b" stroke-width="2" fill="none" stroke-linecap="round"/>';
        }
    }
    function hairBack(type, c) {
        if (type === 'long') return `<path d="M14 30q0-18 18-18t18 18v20q-4 4-8 2v-18H22v18q-4 2-8-2z" fill="${c}"/>`;
        if (type === 'curly') return `<g fill="${c}"><circle cx="16" cy="30" r="6"/><circle cx="48" cy="30" r="6"/><circle cx="15" cy="40" r="5"/><circle cx="49" cy="40" r="5"/></g>`;
        return '';
    }
    function hairFront(type, c) {
        switch (type) {
            case 'short': return `<path d="M17 29q0-15 15-15t15 15q-6-7-15-7t-15 7z" fill="${c}"/>`;
            case 'spiky': return `<path d="M17 28l2-9 4 4 3-9 4 7 4-9 3 8 5-6 1 8 4-2q0-3-1 8-7-6-15-6t-14 6z" fill="${c}"/>`;
            case 'long': return `<path d="M17 30q0-16 15-16t15 16q-5-9-15-9t-15 9z" fill="${c}"/>`;
            case 'bun': return `<circle cx="32" cy="11" r="6" fill="${c}"/><path d="M17 29q0-15 15-15t15 15q-6-6-15-6t-15 6z" fill="${c}"/>`;
            case 'curly': return `<g fill="${c}"><circle cx="20" cy="22" r="6"/><circle cx="28" cy="17" r="6"/><circle cx="36" cy="17" r="6"/><circle cx="44" cy="22" r="6"/></g>`;
            case 'mohawk': return `<path d="M28 26l1-16h6l1 16z" fill="${c}"/>`;
            case 'side': return `<path d="M17 30q-1-15 15-15t15 13q-12-8-30 2z" fill="${c}"/>`;
            case 'pony': return `<path d="M46 22q10 6 6 20-4-8-8-10z" fill="${c}"/><path d="M17 29q0-15 15-15t15 15q-6-6-15-6t-15 6z" fill="${c}"/>`;
            default: return '';
        }
    }
    function accessory(type) {
        switch (type) {
            case 'cap': return '<path d="M16 24q2-12 16-12t16 12z" fill="#e63946"/><path d="M40 22h14q-2 4-14 3z" fill="#c1121f"/><circle cx="32" cy="12.5" r="1.5" fill="#fff"/>';
            case 'crown': return '<path d="M18 22l2-12 6 6 6-9 6 9 6-6 2 12z" fill="#f4c430" stroke="#b8860b" stroke-width="1"/><circle cx="32" cy="16" r="1.8" fill="#e63946"/><circle cx="24" cy="18" r="1.3" fill="#4cc9f0"/><circle cx="40" cy="18" r="1.3" fill="#4cc9f0"/>';
            case 'wizard': return '<path d="M15 22q17 4 34 0L34 0z" fill="#3a0ca3"/><path d="M15 22q17 4 34 0" stroke="#7209b7" stroke-width="3" fill="none"/><path d="M30 10l1.2 2.5 2.6.3-2 1.7.6 2.6-2.4-1.4-2.3 1.4.6-2.6-2-1.7 2.6-.3z" fill="#ffd60a"/>';
            case 'beret': return '<ellipse cx="30" cy="17" rx="16" ry="6" fill="#2b2d42"/><circle cx="30" cy="11" r="1.6" fill="#2b2d42"/>';
            case 'headband': return '<path d="M17 25q15-6 30 0v4q-15-6-30 0z" fill="#ef476f"/>';
            case 'bow': return '<path d="M38 14l6-5v10zM38 14l-6-5v10z" fill="#ff4d8d"/><circle cx="38" cy="14" r="2" fill="#c9184a"/>';
            case 'beard': return '<path d="M18 38q2 18 14 18t14-18q-3 5-6 5-2-3-8-3t-8 3q-3 0-6-5z" fill="#d9d9d9" opacity=".95"/>';
            case 'mustache': return '<path d="M24 40q4-3 8 0 4-3 8 0-3 3-8 1-5 2-8-1z" fill="#5b4636"/>';
            case 'tophat': return '<rect x="21" y="2" width="22" height="14" rx="1" fill="#1b1b1b"/><rect x="15" y="15" width="34" height="4" rx="2" fill="#1b1b1b"/><rect x="21" y="12" width="22" height="3" fill="#9d0208"/>';
            case 'helmet': return '<path d="M15 26q0-16 17-16t17 16z" fill="#ffb703"/><rect x="13" y="24" width="38" height="4" rx="2" fill="#fb8500"/>';
            case 'chef': return '<path d="M18 22v-6q-6-2-3-8t9-3q2-5 8-5t8 5q6-3 9 3t-3 8v6z" fill="#fff" stroke="#ddd"/>';
            case 'witch': return '<path d="M12 22q20 5 40 0L36 0q-6 10-8 12z" fill="#2d1b4e"/><path d="M12 22q20 5 40 0" stroke="#7b2cbf" stroke-width="3" fill="none"/>';
            case 'pilot': return '<path d="M16 26q0-14 16-14t16 14z" fill="#264653"/><rect x="18" y="18" width="28" height="5" rx="2.5" fill="#e9c46a"/>';
            case 'antenna': return '<path d="M32 13V3" stroke="#555" stroke-width="2"/><circle cx="32" cy="3" r="2.6" fill="#ff006e"/>';
            case 'tiara': return '<path d="M20 20l4-6 4 4 4-7 4 7 4-4 4 6z" fill="#e0e0ff" stroke="#9fa8da" stroke-width="1"/><circle cx="32" cy="13" r="1.6" fill="#ff4d8d"/>';
            case 'hood': return '<path d="M8 60q0-52 24-52t24 52h-8q0-38-16-38T16 60z" fill="#0b0b10"/>';
            case 'halo': return '<ellipse cx="32" cy="9" rx="13" ry="3.5" fill="none" stroke="#ffd166" stroke-width="2.5"/>';
            case 'bandana': return '<path d="M16 25q16-9 32 0v3q-16-7-32 0z" fill="#d00000"/><path d="M48 25l7 2-5 4z" fill="#d00000"/>';
            default: return '';
        }
    }

    const faceCache = new Map();
    function faceSvg(elo) {
        if (faceCache.has(elo)) return faceCache.get(elo);
        const b = byElo.get(elo);
        if (!b) return '';
        const f = b.face;
        const cheeks = f.eyes === 'robot' ? '' : '<circle cx="21" cy="40" r="2.6" fill="#ff8fa3" opacity=".35"/><circle cx="43" cy="40" r="2.6" fill="#ff8fa3" opacity=".35"/>';
        const svg = `<svg viewBox="0 0 64 64" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="${b.name}">`
            + `<rect width="64" height="64" rx="10" fill="${f.bg}"/>`
            + `<path d="M12 64q4-14 20-14t20 14z" fill="${f.eyes === 'robot' ? '#6c757d' : '#3d405b'}"/>`
            + hairBack(f.hair, f.hc)
            + `<ellipse cx="32" cy="34" rx="15" ry="17" fill="${f.skin}"/>`
            + `<ellipse cx="16.5" cy="35" rx="2.5" ry="3.5" fill="${f.skin}"/><ellipse cx="47.5" cy="35" rx="2.5" ry="3.5" fill="${f.skin}"/>`
            + cheeks + eyes(f.eyes) + mouth(f.mouth) + hairFront(f.hair, f.hc) + accessory(f.acc)
            + '</svg>';
        faceCache.set(elo, svg);
        return svg;
    }

    window.JokerBots = {
        list: BOTS,
        get: elo => byElo.get(elo),
        name: elo => (byElo.get(elo) || {}).name || '',
        faceSvg,
        say
    };
})();
