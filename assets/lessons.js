/**
 * chess.n9 – Lektionsdatenbank (12 Eröffnungen + 10 Gambits)
 *
 * Felder je Lektion:
 *   id, type ('opening' | 'gambit'), eco, name, color ('w' | 'b' = Seite des Lernenden),
 *   ytSearch, summary, idea, plan, moves[{ san (englische SAN für chess.js), note, sac? }]
 * `sac: true` markiert den eigentlichen Gambit-Zug (Badge „GAMBIT-OPFER“).
 */
const LESSONS = [
    // --- SCHACHERÖFFNUNGEN (12) ---
    {
        id: 'italian',
        type: 'opening',
        eco: 'C50',
        name: 'Italienische Partie',
        color: 'w',
        ytSearch: 'Italienische Partie Schach Eröffnung',
        summary: 'Klassischer offener Auftakt mit Zentrumskontrolle und Blick auf f7.',
        idea: 'Weiß besetzt mit e4 das Zentrum, entwickelt rasch Leichtfiguren und zielt mit dem Läufer auf c4 auf das schwache Feld f7.',
        plan: 'Kurz rochieren, mit c2-c3 und d2-d4 ein starkes Bauernzentrum aufbauen und den Springer über d2-f1-g3 ins Spiel bringen. Vorsicht vor schnellem Gegenspiel im Zentrum.',
        moves: [
            { san: 'e4', note: 'Besetzt das Zentrum und öffnet Wege für Läufer und Dame.' },
            { san: 'e5', note: 'Schwarz beansprucht ebenfalls das Zentrum.' },
            { san: 'Nf3', note: 'Entwickelt den Springer und greift den Bauern auf e5 an.' },
            { san: 'Nc6', note: 'Schwarz deckt e5 und entwickelt eine Figur.' },
            { san: 'Bc4', note: 'Zielt auf f7 und bereitet die kurze Rochade vor.' },
            { san: 'Bc5', note: 'Schwarz entwickelt seinen Läufer aktiv.' },
            { san: 'c3', note: 'Bereitet den Vorstoß d2-d4 vor.' }
        ]
    },
    {
        id: 'ruy_lopez',
        type: 'opening',
        eco: 'C60',
        name: 'Spanische Partie',
        color: 'w',
        ytSearch: 'Spanische Partie Schach Eröffnung',
        summary: 'Langfristiger Druck auf das Zentrum durch den Läufer auf b5.',
        idea: 'Mit Lb5 setzt Weiß den Springer auf c6 unter Druck, der den Bauern e5 verteidigt, ohne sofort zu schlagen.',
        plan: 'Nach a6 den Läufer nach a4 ziehen, kurz rochieren und mit c2-c3 sowie d2-d4 langfristigen Druck im Zentrum aufbauen.',
        moves: [
            { san: 'e4', note: 'Besetzt das Zentrum.' },
            { san: 'e5', note: 'Symmetrische Antwort von Schwarz.' },
            { san: 'Nf3', note: 'Greift e5 an.' },
            { san: 'Nc6', note: 'Deckt e5.' },
            { san: 'Bb5', note: 'Setzt den Verteidiger von e5 unter Druck.' },
            { san: 'a6', note: 'Befragt den Läufer sofort.' },
            { san: 'Ba4', note: 'Hält die Spannung auf der Diagonale.' },
            { san: 'Nf6', note: 'Greift nun den weißen Bauern auf e4 an.' },
            { san: 'O-O', note: 'Bringt den König in Sicherheit.' }
        ]
    },
    {
        id: 'sicilian',
        type: 'opening',
        eco: 'B20',
        name: 'Sizilianische Verteidigung',
        color: 'b',
        ytSearch: 'Sizilianische Verteidigung Schach',
        summary: 'Asymmetrischer Kampf mit c5 gegen das weiße Zentrum.',
        idea: 'Schwarz kämpft asymmetrisch mit c5 gegen e4 und tauscht im offenen Sizilianer einen Flügelbauern gegen den weißen d-Bauern.',
        plan: 'Mit d6, Sf6, a6 oder g6 entwickeln, die halboffene c-Linie nutzen und am Damenflügel Gegenspiel suchen.',
        moves: [
            { san: 'e4', note: 'Weiß eröffnet im Zentrum.' },
            { san: 'c5', note: 'Kontrolliert d4 von der Flanke.' },
            { san: 'Nf3', note: 'Bereitet d2-d4 vor.' },
            { san: 'd6', note: 'Kontrolliert das Feld e5.' },
            { san: 'd4', note: 'Weiß öffnet das Zentrum.' },
            { san: 'cxd4', note: 'Schwarz tauscht c gegen d.' },
            { san: 'Nxd4', note: 'Weiß nimmt mit dem Springer zurück.' },
            { san: 'Nf6', note: 'Greift e4 an und entwickelt eine Figur.' },
            { san: 'Nc3', note: 'Weiß deckt e4.' },
            { san: 'a6', note: 'Kontrolliert b5 und bereitet b5 oder e5 vor.' }
        ]
    },
    {
        id: 'french',
        type: 'opening',
        eco: 'C00',
        name: 'Französische Verteidigung',
        color: 'b',
        ytSearch: 'Französische Verteidigung Schach',
        summary: 'Kompaktes Bauernbollwerk mit Gegenschlag auf d4.',
        idea: 'Schwarz stützt mit e6 den Vorstoß d5 und baut ein kompaktes, widerstandsfähiges Zentrum auf.',
        plan: 'Das weiße Zentrum mit c7-c5 und f7-f6 unter Druck setzen und den Damenläufer über d7 aktivieren.',
        moves: [
            { san: 'e4', note: 'Weiß besetzt das Zentrum.' },
            { san: 'e6', note: 'Bereitet d7-d5 vor.' },
            { san: 'd4', note: 'Weiß baut ein starkes Bauernzentrum auf.' },
            { san: 'd5', note: 'Greift das weiße Zentrum sofort an.' },
            { san: 'Nc3', note: 'Deckt e4 und entwickelt eine Figur.' },
            { san: 'Nf6', note: 'Erhöht den Druck auf e4.' },
            { san: 'Bg5', note: 'Weiß fesselt den Springer auf f6.' }
        ]
    },
    {
        id: 'caro_kann',
        type: 'opening',
        eco: 'B10',
        name: 'Caro-Kann-Verteidigung',
        color: 'b',
        ytSearch: 'Caro Kann Verteidigung Schach',
        summary: 'Solide Struktur mit freier Diagonale für den Damenläufer.',
        idea: 'Mit c6 unterstützt Schwarz d5, hält aber die Diagonale für den Läufer auf c8 offen.',
        plan: 'Den Läufer nach f5 oder g4 entwickeln, e6 spielen, Sbd7 ziehen und ohne Schwächen aufbauen.',
        moves: [
            { san: 'e4', note: 'Weiß eröffnet.' },
            { san: 'c6', note: 'Stützt d5 und lässt den Damenläufer frei.' },
            { san: 'd4', note: 'Weiß besetzt das Zentrum.' },
            { san: 'd5', note: 'Fordert das Zentrum heraus.' },
            { san: 'Nc3', note: 'Deckt e4.' },
            { san: 'dxe4', note: 'Löst die Spannung im Zentrum.' },
            { san: 'Nxe4', note: 'Weiß schlägt zurück.' },
            { san: 'Bf5', note: 'Entwickelt den Läufer aktiv vor e6.' }
        ]
    },
    {
        id: 'queens_gambit',
        type: 'opening',
        eco: 'D30',
        name: 'Damengambit',
        color: 'w',
        ytSearch: 'Damengambit Schach Eröffnung',
        summary: 'Klassischer Damenbauern-Aufbau mit Druck auf d5.',
        idea: 'Weiß greift mit c4 den schwarzen Bauern auf d5 an, um Raum und Druck im Zentrum zu gewinnen.',
        plan: 'Sc3, Sf3, Lg5, e3 und Ld3 entwickeln und Druck auf d5 sowie die c-Linie aufbauen.',
        moves: [
            { san: 'd4', note: 'Besetzt das Zentrum.' },
            { san: 'd5', note: 'Schwarz hält dagegen.' },
            { san: 'c4', note: 'Greift d5 von der Seite an.' },
            { san: 'e6', note: 'Schwarz stützt d5 solid.' },
            { san: 'Nc3', note: 'Erhöht den Druck auf d5.' },
            { san: 'Nf6', note: 'Deckt d5 zusätzlich.' },
            { san: 'Bg5', note: 'Fesselt den Springer auf f6.' }
        ]
    },
    {
        id: 'kings_indian',
        type: 'opening',
        eco: 'E60',
        name: 'Königsindische Verteidigung',
        color: 'b',
        ytSearch: 'Königsindische Verteidigung Schach',
        summary: 'Fianchetto auf g7 mit dynamischem Angriff am Königsflügel.',
        idea: 'Schwarz fianchettiert den Läufer nach g7 und bereitet einen Gegenstoß mit e7-e5 und f7-f5 vor.',
        plan: 'Lg7, kurz rochieren, d6 spielen und mit e5 sowie einem Bauernvorstoß am Königsflügel angreifen.',
        moves: [
            { san: 'd4', note: 'Weiß eröffnet.' },
            { san: 'Nf6', note: 'Kontrolliert e4.' },
            { san: 'c4', note: 'Gewinnt Raum am Damenflügel.' },
            { san: 'g6', note: 'Bereitet das Fianchetto auf g7 vor.' },
            { san: 'Nc3', note: 'Weiß entwickelt eine Figur.' },
            { san: 'Bg7', note: 'Der Läufer kontrolliert die lange Diagonale.' },
            { san: 'e4', note: 'Weiß baut ein großes Bauernzentrum auf.' },
            { san: 'd6', note: 'Bereitet e7-e5 und die Rochade vor.' }
        ]
    },
    {
        id: 'london_system',
        type: 'opening',
        eco: 'D02',
        name: 'Londoner System',
        color: 'w',
        ytSearch: 'Londoner System Schach',
        summary: 'Flexibles System mit frühem Läufer auf f4 und festem Zentrum.',
        idea: 'Weiß stellt den Läufer früh nach f4 und baut mit d4, e3 und c3 ein stabiles Fundament auf.',
        plan: 'Lf4 vor e3 ziehen, Sf3, Ld3 und kurz rochieren, danach flexibel im Zentrum oder am Königsflügel spielen.',
        moves: [
            { san: 'd4', note: 'Startzug des Londoner Systems.' },
            { san: 'd5', note: 'Schwarz besetzt das Zentrum.' },
            { san: 'Bf4', note: 'Entwickelt den Läufer aktiv vor e3.' },
            { san: 'Nf6', note: 'Schwarz entwickelt den Springer.' },
            { san: 'e3', note: 'Stützt d4 und öffnet dem Läufer auf f1 den Weg.' },
            { san: 'c5', note: 'Schwarz greift d4 an.' },
            { san: 'c3', note: 'Sichert das Zentrum und stützt d4.' }
        ]
    },
    {
        id: 'english_opening',
        type: 'opening',
        eco: 'A20',
        name: 'Englische Eröffnung',
        color: 'w',
        ytSearch: 'Englische Eröffnung Schach',
        summary: 'Flankenaufbau mit 1. c4 zur Kontrolle von d5.',
        idea: 'Weiß kontrolliert mit 1. c4 das Feld d5 von der Flanke und kombiniert dies häufig mit g3 und Lg2.',
        plan: 'Sc3, g3, Lg2 und Sf3 entwickeln, kurz rochieren und am Damenflügel Raum sowie Druck aufbauen.',
        moves: [
            { san: 'c4', note: 'Kontrolliert d5 von der Flanke.' },
            { san: 'e5', note: 'Schwarz besetzt das Zentrum.' },
            { san: 'Nc3', note: 'Verstärkt die Kontrolle über d5.' },
            { san: 'Nf6', note: 'Schwarz entwickelt den Springer.' },
            { san: 'g3', note: 'Bereitet Lg2 auf der langen Diagonale vor.' },
            { san: 'd5', note: 'Schwarz greift im Zentrum an.' },
            { san: 'cxd5', note: 'Weiß tauscht den Flügelbauern gegen d5.' },
            { san: 'Nxd5', note: 'Schwarz nimmt mit dem Springer zurück.' },
            { san: 'Bg2', note: 'Der Läufer greift den Springer auf d5 sofort an.' }
        ]
    },
    {
        id: 'scotch_game',
        type: 'opening',
        eco: 'C45',
        name: 'Schottische Partie',
        color: 'w',
        ytSearch: 'Schottische Partie Schach',
        summary: 'Frühe Zentrumssprengung mit 3. d4 für offenes Figurenspiel.',
        idea: 'Weiß öffnet das Zentrum im 3. Zug mit d4, um schnelle Linienöffnung und einen aktiven Springer auf d4 zu erhalten.',
        plan: 'Nach exd4 mit Sxd4 zurückschlagen, Sc3 und Le3 entwickeln und den Raumvorteil im Zentrum ausspielen.',
        moves: [
            { san: 'e4', note: 'Besetzt das Zentrum.' },
            { san: 'e5', note: 'Symmetrische Antwort.' },
            { san: 'Nf3', note: 'Greift e5 an.' },
            { san: 'Nc6', note: 'Deckt e5.' },
            { san: 'd4', note: 'Sprengt das Zentrum sofort auf.' },
            { san: 'exd4', note: 'Schwarz schlägt auf d4.' },
            { san: 'Nxd4', note: 'Weiß erobert den Bauern mit dem Springer zurück.' }
        ]
    },
    {
        id: 'scandinavian',
        type: 'opening',
        eco: 'B01',
        name: 'Skandinavische Verteidigung',
        color: 'b',
        ytSearch: 'Skandinavische Verteidigung Schach',
        summary: 'Direkter Gegenangriff auf 1. e4 schon im ersten Zug.',
        idea: 'Schwarz greift 1. e4 sofort mit 1... d5 an, öffnet das Zentrum und entwickelt die Figuren kompakt.',
        plan: 'Nach exd5 Dxd5 zieht die Dame nach Sc3 meist nach a5; danach folgen c6, Lf5/Lg4, e6 und Sf6.',
        moves: [
            { san: 'e4', note: 'Weiß eröffnet im Zentrum.' },
            { san: 'd5', note: 'Greift e4 sofort im ersten Zug an.' },
            { san: 'exd5', note: 'Weiß schlägt den Bauern.' },
            { san: 'Qxd5', note: 'Die Dame erobert den Bauern zurück.' },
            { san: 'Nc3', note: 'Weiß entwickelt eine Figur mit Tempo.' },
            { san: 'Qa5', note: 'Sichert die Dame und hält aktive Linien.' }
        ]
    },
    {
        id: 'vienna_game',
        type: 'opening',
        eco: 'C25',
        name: 'Wiener Partie',
        color: 'w',
        ytSearch: 'Wiener Partie Schach',
        summary: 'Flexibler Aufbau mit 2. Sc3 und Option auf f2-f4.',
        idea: 'Weiß deckt e4 zuerst mit 2. Sc3, hält die f-Linie frei und kann mit f4 ein dynamisches Königsgambit einleiten.',
        plan: 'Mit Lc4, d3 und f4 aufbauen oder ruhig entwickeln und auf Gegenschläge im Zentrum reagieren.',
        moves: [
            { san: 'e4', note: 'Besetzt das Zentrum.' },
            { san: 'e5', note: 'Symmetrische Antwort.' },
            { san: 'Nc3', note: 'Deckt e4 und hält den f-Bauern frei.' },
            { san: 'Nf6', note: 'Schwarz greift e4 an.' },
            { san: 'f4', note: 'Greift das Zentrum von der Flanke an.' },
            { san: 'd5', note: 'Schwarz kontert im Zentrum.' },
            { san: 'fxe5', note: 'Weiß greift den Springer auf f6 an.' }
        ]
    },

    // --- GAMBITS (10) ---
    {
        id: 'kings_gambit',
        type: 'gambit',
        eco: 'C30',
        name: 'Königsgambit',
        color: 'w',
        ytSearch: 'Königsgambit Schach',
        summary: 'Klassisches Bauernopfer mit 2. f4 für Zentrum und f-Linie.',
        idea: 'Weiß opfert im 2. Zug den f-Bauern, um das Zentrum zu öffnen und die f-Linie für den Turm zu gewinnen.',
        plan: 'Sf3 spielen (verhindert Dh4+), Lc4 und d4 entwickeln, rochieren und den Punkt f7 angreifen. Vorsicht vor Gegenstößen in der Mitte.',
        moves: [
            { san: 'e4', note: 'Besetzt das Zentrum.' },
            { san: 'e5', note: 'Klassische Antwort.' },
            { san: 'f4', note: 'Gambit-Opfer: Gibt f4 für Zentrum und f-Linie.', sac: true },
            { san: 'exf4', note: 'Schwarz nimmt den Bauern an.' },
            { san: 'Nf3', note: 'Entwickelt den Springer und verhindert Dh4+.' },
            { san: 'g5', note: 'Schwarz versucht, den Mehrbauern zu halten.' },
            { san: 'Bc4', note: 'Zielt auf f7 und bereitet die Rochade vor.' }
        ]
    },
    {
        id: 'evans_gambit',
        type: 'gambit',
        eco: 'C51',
        name: 'Evans-Gambit',
        color: 'w',
        ytSearch: 'Evans Gambit Schach',
        summary: 'Flankenopfer 4. b4 in der Italienischen Partie für Tempo und Zentrum.',
        idea: 'Weiß opfert b4, um den Läufer auf c5 abzulenken und mit c3 sowie d4 ein starkes Zentrum mit Tempo aufzubauen.',
        plan: 'Nach Lxb4 mit c3 und d4 das Zentrum übernehmen, Figuren schnell entwickeln und den schwarzen König angreifen.',
        moves: [
            { san: 'e4', note: 'Besetzt das Zentrum.' },
            { san: 'e5', note: 'Symmetrische Antwort.' },
            { san: 'Nf3', note: 'Greift e5 an.' },
            { san: 'Nc6', note: 'Deckt e5.' },
            { san: 'Bc4', note: 'Zielt auf f7.' },
            { san: 'Bc5', note: 'Entwickelt den Läufer aktiv.' },
            { san: 'b4', note: 'Gambit-Opfer: Opfert b4 für Tempo und Zentrum.', sac: true },
            { san: 'Bxb4', note: 'Schwarz schlägt den Bauern.' },
            { san: 'c3', note: 'Vertreibt den Läufer und bereitet d4 vor.' },
            { san: 'Ba5', note: 'Der Läufer bleibt auf der Diagonale.' },
            { san: 'd4', note: 'Weiß übernimmt das Zentrum.' }
        ]
    },
    {
        id: 'scotch_gambit',
        type: 'gambit',
        eco: 'C44',
        name: 'Schottisches Gambit',
        color: 'w',
        ytSearch: 'Schottisches Gambit Schach',
        summary: 'Schnelle Figuren-Initiative nach 3. d4 exd4 4. Lc4.',
        idea: 'Weiß lässt den d4-Bauern liegen und entwickelt schnell Figuren gegen f7 und das Zentrum.',
        plan: 'Lc4 spielen, kurz rochieren, mit c3 oder Sc3 aufbauen und den Entwicklungsvorsprung nutzen.',
        moves: [
            { san: 'e4', note: 'Besetzt das Zentrum.' },
            { san: 'e5', note: 'Symmetrische Antwort.' },
            { san: 'Nf3', note: 'Greift e5 an.' },
            { san: 'Nc6', note: 'Deckt e5.' },
            { san: 'd4', note: 'Öffnet das Zentrum.' },
            { san: 'exd4', note: 'Schwarz schlägt auf d4.' },
            { san: 'Bc4', note: 'Gambit-Zug: Schnelle Entwicklung statt Rücknahme.', sac: true }
        ]
    },
    {
        id: 'smith_morra_gambit',
        type: 'gambit',
        eco: 'B21',
        name: 'Smith-Morra-Gambit',
        color: 'w',
        ytSearch: 'Smith Morra Gambit Schach',
        summary: 'Angriffsgambit gegen Sizilianisch mit d4 und c3.',
        idea: 'Gegen Sizilianisch opfert Weiß Bauern für ein starkes Zentrum, schnelles Spiel und offene Linien.',
        plan: 'Sc3, Lc4 und Sf3 entwickeln, rochieren und aktives Angriffsspiel aufbauen.',
        moves: [
            { san: 'e4', note: 'Besetzt das Zentrum.' },
            { san: 'c5', note: 'Sizilianische Verteidigung.' },
            { san: 'd4', note: 'Öffnet das Zentrum gegen Sizilianisch.' },
            { san: 'cxd4', note: 'Schwarz nimmt den Bauern.' },
            { san: 'c3', note: 'Gambit-Opfer: Bietet den c-Bauern für Entwicklung und offene Linien an.', sac: true },
            { san: 'dxc3', note: 'Schwarz nimmt auch diesen Bauern.' },
            { san: 'Nxc3', note: 'Weiß entwickelt den Springer aktiv.' }
        ]
    },
    {
        id: 'budapest_gambit',
        type: 'gambit',
        eco: 'A51',
        name: 'Budapest-Gambit',
        color: 'b',
        ytSearch: 'Budapest Gambit Schach',
        summary: 'Aktives Gegengambit mit 2... e5 gegen 1. d4 Sf6 2. c4.',
        idea: 'Schwarz opfert e5, um die weiße Stellung zu beleben und den Springer aktiv nach g4 zu ziehen.',
        plan: 'Sg4 spielen, Sc6 und Lc5 entwickeln und taktischen Druck gegen e5 und f2 aufbauen.',
        moves: [
            { san: 'd4', note: 'Weiß eröffnet.' },
            { san: 'Nf6', note: 'Kontrolliert e4.' },
            { san: 'c4', note: 'Gewinnt Raum.' },
            { san: 'e5', note: 'Gambit-Opfer: Opfert e5 für aktives Spiel.', sac: true },
            { san: 'dxe5', note: 'Weiß nimmt an.' },
            { san: 'Ng4', note: 'Greift e5 sofort wieder an.' }
        ]
    },
    {
        id: 'benko_gambit',
        type: 'gambit',
        eco: 'A57',
        name: 'Benko-Gambit',
        color: 'b',
        ytSearch: 'Benko Gambit Schach',
        summary: 'Damenflügel-Gambit mit 3... b5 für dauerhaften Liniendruck.',
        idea: 'Schwarz opfert den b-Bauern, um die a- und b-Linie für Türme und den Läufer auf g7 zu öffnen.',
        plan: 'g6, Lg7, a6 spielen und dauerhaften Druck auf den weißen Damenflügel ausüben.',
        moves: [
            { san: 'd4', note: 'Weiß eröffnet.' },
            { san: 'Nf6', note: 'Entwickelt den Springer.' },
            { san: 'c4', note: 'Gewinnt Raum.' },
            { san: 'c5', note: 'Greift d4 an.' },
            { san: 'd5', note: 'Weiß gewinnt Raum.' },
            { san: 'b5', note: 'Gambit-Opfer: Opfert b5 für offene Linien.', sac: true },
            { san: 'cxb5', note: 'Weiß nimmt den Bauern.' },
            { san: 'a6', note: 'Öffnet die a-Linie nach bxa6.' }
        ]
    },
    {
        id: 'englund_gambit',
        type: 'gambit',
        eco: 'A40',
        name: 'Englund-Gambit',
        color: 'b',
        ytSearch: 'Englund Gambit Schach',
        summary: 'Sofortiger Gegenangriff mit 1... e5 gegen 1. d4.',
        idea: 'Schwarz greift mit 1... e5 sofort gegen 1. d4 an und sucht schnelles taktisches Gegenspiel.',
        plan: 'Sc6 spielen, e5 wieder angreifen und mit Lc5 sowie De7 aktive Figurenstellungen suchen.',
        moves: [
            { san: 'd4', note: 'Weiß eröffnet.' },
            { san: 'e5', note: 'Gambit-Opfer: Sofortiger Gegenangriff auf d4.', sac: true },
            { san: 'dxe5', note: 'Weiß schlägt den Bauern.' },
            { san: 'Nc6', note: 'Greift e5 an und entwickelt eine Figur.' },
            { san: 'Nf3', note: 'Weiß entwickelt den Springer.' },
            { san: 'Qe7', note: 'Greift e5 erneut an.' }
        ]
    },
    {
        id: 'albin_countergambit',
        type: 'gambit',
        eco: 'D08',
        name: 'Albin-Gegengambit',
        color: 'b',
        ytSearch: 'Albin Gegengambit Schach',
        summary: 'Gegenstoß mit 2... e5 im Damengambit.',
        idea: 'Schwarz opfert im 2. Zug e5, um den weißen d-Bauern abzulenken und mit d7-d4 sowie Lc5/Dg5 Druck aufzubauen.',
        plan: 'Nach dxe5 d4 spielen, Lc5 und Sc6 entwickeln und gefährliche Angriffe auf den weißen König suchen.',
        moves: [
            { san: 'd4', note: 'Weiß eröffnet.' },
            { san: 'd5', note: 'Zentrumsantwort.' },
            { san: 'c4', note: 'Damengambit.' },
            { san: 'e5', note: 'Gambit-Opfer: Albin-Gegengambit im Zentrum.', sac: true },
            { san: 'dxe5', note: 'Weiß schlägt den Bauern.' },
            { san: 'd4', note: 'Keilt das weiße Spiel ein und gewinnt Raum.' }
        ]
    },
    {
        id: 'latvian_gambit',
        type: 'gambit',
        eco: 'C40',
        name: 'Lettisches Gambit',
        color: 'b',
        ytSearch: 'Lettisches Gambit Schach',
        summary: 'Scharfes Gegengambit mit 2... f5 gegen 1. e4 e5 2. Sf3.',
        idea: 'Schwarz opfert f5, um e4 anzugreifen und die f-Linie für den Turm zu öffnen.',
        plan: 'Sf6, Sc6 und Lc5 entwickeln und raschen Angriff auf den weißen Königsflügel suchen. Vorsicht vor ungedeckten Feldern.',
        moves: [
            { san: 'e4', note: 'Weiß eröffnet.' },
            { san: 'e5', note: 'Zentrumsantwort.' },
            { san: 'Nf3', note: 'Greift e5 an.' },
            { san: 'f5', note: 'Gambit-Opfer: Opfert f5 für Angriff auf e4 und die f-Linie.', sac: true },
            { san: 'Nxe5', note: 'Weiß nimmt den Bauern auf e5 und droht Dh5+.' },
            { san: 'Qf6', note: 'Greift den Springer an und verhindert Dh5+.' },
            { san: 'd4', note: 'Stützt den Springer auf e5.' },
            { san: 'd6', note: 'Vertreibt den Springer.' },
            { san: 'Nc4', note: 'Der Springer zieht sich aktiv zurück.' },
            { san: 'fxe4', note: 'Schwarz erobert den Bauern zurück und öffnet die f-Linie.' }
        ]
    },
    {
        id: 'stafford_gambit',
        type: 'gambit',
        eco: 'C42',
        name: 'Stafford-Gambit',
        color: 'b',
        ytSearch: 'Stafford Gambit Schach',
        summary: 'Taktisches Gambit in der Russischen Verteidigung mit 3... Sc6.',
        idea: 'Nach 3. Sxe5 opfert Schwarz mit 3... Sc6 einen Bauern, um rasch Lc5, Sg4 und Dg5 gegen f2 zu entwickeln.',
        plan: 'Mit Lc5, Sg4 und Dg5 Druck auf f2 und die Diagonale a7-g1 aufbauen.',
        moves: [
            { san: 'e4', note: 'Weiß eröffnet.' },
            { san: 'e5', note: 'Zentrumsantwort.' },
            { san: 'Nf3', note: 'Greift e5 an.' },
            { san: 'Nf6', note: 'Russische Verteidigung.' },
            { san: 'Nxe5', note: 'Weiß schlägt den Bauern.' },
            { san: 'Nc6', note: 'Gambit-Opfer: Stafford-Gambit für schnelle Entwicklung.', sac: true },
            { san: 'Nxc6', note: 'Weiß schlägt den Springer.' },
            { san: 'dxc6', note: 'Öffnet Linien für Läufer und Dame.' }
        ]
    }
];

/**
 * Erklärvideos des YouTube-Kanals ChessPage1 (https://www.youtube.com/@chesspage1real).
 * Nur Videos, die die jeweilige Eröffnung nachweislich behandeln (Titel bzw. Kapitel geprüft).
 * title = Originaltitel, chapter = Originalname des Kapitels (optional), start = Startzeit in Sekunden, lang = Sprache des Videos.
 * Lektionen ohne passendes Video zeigen stattdessen eine Kanalsuche.
 */
const CHANNEL = {
    name: 'ChessPage1',
    url: 'https://www.youtube.com/@chesspage1real',
    searchUrl: q => `https://www.youtube.com/@chesspage1real/search?query=${encodeURIComponent(q)}`
};

const LESSON_VIDEOS = {
    // Gambits
    evans_gambit: [
        { id: 'SbezffGhdV4', start: 27, lang: 'en', title: 'Learn the Perfect Opening invented by AI', chapter: 'The Evans Gambit opening' },
        { id: 'uuYvBmYqONw', start: 0, lang: 'en', title: 'Anyone can DOMINATE: Best Openings', chapter: 'The Evans Gambit' }
    ],
    latvian_gambit: [
        { id: 'BDpzZtV8XyE', start: 433, lang: 'de', title: 'Die BESTEN Eröffnungen für Schwarz', chapter: 'Latvian Gambit' }
    ],
    // Eröffnungen
    vienna_game: [
        { id: '4wX14c3obCQ', start: 0, lang: 'de', title: 'Lerne das Wiener Gambit in 9 Minuten' }
    ],
    queens_gambit: [
        { id: 'lwPRqMI5YZI', start: 0, lang: 'en', title: 'How to Play The Queen’s Gambit' }
    ],
    ruy_lopez: [
        { id: 'csJKauwbYFk', start: 0, lang: 'en', title: 'Magnus Carlsen’s favorite Opening: Ruy Lopez' }
    ],
    sicilian: [
        { id: '0iAyyKxh3zc', start: 0, lang: 'de', title: 'DOMINIEREN Sie als Schwarzer mit der Sizilianischen Verteidigung' }
    ],
    caro_kann: [
        { id: '0p_881Nwoo4', start: 0, lang: 'en', title: 'Learn the Caro-Kann in 8 Minutes' }
    ],
    french: [
        { id: 'BDpzZtV8XyE', start: 250, lang: 'de', title: 'Die BESTEN Eröffnungen für Schwarz', chapter: 'Grunfeld and French' }
    ],
    kings_indian: [
        { id: '5XyayUs6J1M', start: 0, lang: 'en', title: 'The ONLY Opening you need as Black', chapter: 'Introduction to King’s Indian' }
    ],
    london_system: [
        { id: 'dksvHyyI_Vo', start: 0, lang: 'en', title: 'London System: One Opening against anything' }
    ],
    scandinavian: [
        { id: 'uuYvBmYqONw', start: 211, lang: 'en', title: 'Anyone can DOMINATE: Best Openings', chapter: 'Scandinavian Defense' }
    ],
    italian: [
        { id: 'Ra7rMXzUCOI', start: 0, lang: 'de', title: 'Gebratene Leber Attacke | Funktioniert am besten unter 1000 Elo' }
    ]
};

LESSONS.forEach(l => { l.videos = LESSON_VIDEOS[l.id] || []; });

if (typeof module !== 'undefined') module.exports = { LESSONS, CHANNEL, LESSON_VIDEOS };
