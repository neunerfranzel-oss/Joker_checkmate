/**
 * Joker_checkmate.com – Übersetzungen der Lektionen (Englisch/britisch und Dänisch).
 * Deutsch steht in assets/lessons.js. Englisch (US) wird automatisch aus en-GB abgeleitet.
 * Pro Lektion: name, summary, idea, plan, notes (gleiche Reihenfolge wie die Züge).
 * Figurenkürzel im Fliesstext: Englisch K/Q/R/B/N, Dänisch wie Deutsch (K/D/T/L/S).
 */
const LESSON_TEXT = {
    en: {
        italian: {
            name: 'Italian Game',
            summary: 'Classical open start with central control and an eye on f7.',
            idea: 'White occupies the centre with e4, develops the minor pieces quickly and aims the bishop on c4 at the weak f7 square.',
            plan: 'Castle short, build a strong pawn centre with c2-c3 and d2-d4 and bring the knight into play via d2-f1-g3. Beware of quick counterplay in the centre.',
            notes: ['Occupies the centre and opens lines for the bishop and queen.', 'Black also claims the centre.', 'Develops the knight and attacks the pawn on e5.', 'Black defends e5 and develops a piece.', 'Aims at f7 and prepares short castling.', 'Black develops the bishop actively.', 'Prepares the d2-d4 advance.']
        },
        ruy_lopez: {
            name: 'Ruy Lopez (Spanish Game)',
            summary: 'Long-term pressure on the centre with the bishop on b5.',
            idea: 'With Bb5 White puts pressure on the knight on c6, which defends the e5 pawn, without capturing straight away.',
            plan: 'After a6 retreat the bishop to a4, castle short and build long-term pressure in the centre with c2-c3 and d2-d4.',
            notes: ['Occupies the centre.', 'Symmetrical reply by Black.', 'Attacks e5.', 'Defends e5.', 'Puts pressure on the defender of e5.', 'Questions the bishop immediately.', 'Keeps the tension on the diagonal.', 'Now attacks the white pawn on e4.', 'Brings the king to safety.']
        },
        sicilian: {
            name: 'Sicilian Defence',
            summary: 'Asymmetrical fight with c5 against White’s centre.',
            idea: 'Black fights asymmetrically with c5 against e4 and, in the Open Sicilian, trades a wing pawn for White’s d-pawn.',
            plan: 'Develop with d6, Nf6, a6 or g6, use the half-open c-file and look for counterplay on the queenside.',
            notes: ['White opens in the centre.', 'Controls d4 from the flank.', 'Prepares d2-d4.', 'Controls the e5 square.', 'White opens the centre.', 'Black trades the c-pawn for the d-pawn.', 'White recaptures with the knight.', 'Attacks e4 and develops a piece.', 'White defends e4.', 'Controls b5 and prepares b5 or e5.']
        },
        french: {
            name: 'French Defence',
            summary: 'Compact pawn chain with a counterstrike against d4.',
            idea: 'With e6 Black supports the d5 advance and builds a compact, resilient centre.',
            plan: 'Put White’s centre under pressure with c7-c5 and f7-f6 and activate the queen’s bishop via d7.',
            notes: ['White occupies the centre.', 'Prepares d7-d5.', 'White builds a strong pawn centre.', 'Attacks White’s centre immediately.', 'Defends e4 and develops a piece.', 'Increases the pressure on e4.', 'White pins the knight on f6.']
        },
        caro_kann: {
            name: 'Caro-Kann Defence',
            summary: 'Solid structure with an open diagonal for the queen’s bishop.',
            idea: 'With c6 Black supports d5 but keeps the diagonal open for the bishop on c8.',
            plan: 'Develop the bishop to f5 or g4, play e6, bring the knight to d7 and build up without weaknesses.',
            notes: ['White opens.', 'Supports d5 and keeps the queen’s bishop free.', 'White occupies the centre.', 'Challenges the centre.', 'Defends e4.', 'Releases the tension in the centre.', 'White recaptures.', 'Develops the bishop actively before e6.']
        },
        queens_gambit: {
            name: 'Queen’s Gambit',
            summary: 'Classical queen’s pawn set-up with pressure on d5.',
            idea: 'With c4 White attacks Black’s pawn on d5 to gain space and pressure in the centre.',
            plan: 'Develop Nc3, Nf3, Bg5, e3 and Bd3 and build pressure on d5 and along the c-file.',
            notes: ['Occupies the centre.', 'Black holds firm.', 'Attacks d5 from the side.', 'Black supports d5 solidly.', 'Increases the pressure on d5.', 'Defends d5 once more.', 'Pins the knight on f6.']
        },
        kings_indian: {
            name: 'King’s Indian Defence',
            summary: 'Fianchetto on g7 with a dynamic kingside attack.',
            idea: 'Black fianchettoes the bishop to g7 and prepares a counterstrike with e7-e5 and f7-f5.',
            plan: 'Play Bg7, castle short, play d6 and attack with e5 and a pawn storm on the kingside.',
            notes: ['White opens.', 'Controls e4.', 'Gains space on the queenside.', 'Prepares the fianchetto on g7.', 'White develops a piece.', 'The bishop controls the long diagonal.', 'White builds a big pawn centre.', 'Prepares e7-e5 and castling.']
        },
        london_system: {
            name: 'London System',
            summary: 'Flexible system with an early bishop on f4 and a solid centre.',
            idea: 'White develops the bishop to f4 early and builds a stable foundation with d4, e3 and c3.',
            plan: 'Play Bf4 before e3, then Nf3, Bd3 and castle short; afterwards play flexibly in the centre or on the kingside.',
            notes: ['First move of the London System.', 'Black occupies the centre.', 'Develops the bishop actively before e3.', 'Black develops the knight.', 'Supports d4 and opens the way for the bishop on f1.', 'Black attacks d4.', 'Secures the centre and supports d4.']
        },
        english_opening: {
            name: 'English Opening',
            summary: 'Flank set-up with 1. c4 to control d5.',
            idea: 'With 1. c4 White controls the d5 square from the flank, often combined with g3 and Bg2.',
            plan: 'Develop Nc3, g3, Bg2 and Nf3, castle short and build space and pressure on the queenside.',
            notes: ['Controls d5 from the flank.', 'Black occupies the centre.', 'Strengthens control over d5.', 'Black develops the knight.', 'Prepares Bg2 on the long diagonal.', 'Black strikes in the centre.', 'White trades the wing pawn for d5.', 'Black recaptures with the knight.', 'The bishop attacks the knight on d5 at once.']
        },
        scotch_game: {
            name: 'Scotch Game',
            summary: 'Early central break with 3. d4 for open piece play.',
            idea: 'White opens the centre on move 3 with d4 to gain open lines quickly and an active knight on d4.',
            plan: 'After exd4 recapture with Nxd4, develop Nc3 and Be3 and make use of the extra space in the centre.',
            notes: ['Occupies the centre.', 'Symmetrical reply.', 'Attacks e5.', 'Defends e5.', 'Breaks open the centre immediately.', 'Black captures on d4.', 'White regains the pawn with the knight.']
        },
        scandinavian: {
            name: 'Scandinavian Defence',
            summary: 'Direct counterattack against 1. e4 on the very first move.',
            idea: 'Black attacks 1. e4 immediately with 1... d5, opens the centre and develops the pieces compactly.',
            plan: 'After exd5 Qxd5 the queen usually goes to a5 after Nc3; then follow c6, Bf5/Bg4, e6 and Nf6.',
            notes: ['White opens in the centre.', 'Attacks e4 on the very first move.', 'White captures the pawn.', 'The queen regains the pawn.', 'White develops a piece with tempo.', 'Secures the queen and keeps active lines.']
        },
        vienna_game: {
            name: 'Vienna Game',
            summary: 'Flexible set-up with 2. Nc3 and the option of f2-f4.',
            idea: 'White first defends e4 with 2. Nc3, keeps the f-file free and can start a dynamic King’s Gambit with f4.',
            plan: 'Build up with Bc4, d3 and f4, or develop calmly and react to counterstrikes in the centre.',
            notes: ['Occupies the centre.', 'Symmetrical reply.', 'Defends e4 and keeps the f-pawn free.', 'Black attacks e4.', 'Attacks the centre from the flank.', 'Black counters in the centre.', 'White attacks the knight on f6.']
        },
        kings_gambit: {
            name: 'King’s Gambit',
            summary: 'Classical pawn sacrifice with 2. f4 for the centre and the f-file.',
            idea: 'On move 2 White sacrifices the f-pawn to open the centre and gain the f-file for the rook.',
            plan: 'Play Nf3 (prevents Qh4+), develop Bc4 and d4, castle and attack the f7 point. Beware of central counterstrikes.',
            notes: ['Occupies the centre.', 'Classical reply.', 'Gambit sacrifice: gives up f4 for the centre and the f-file.', 'Black accepts the pawn.', 'Develops the knight and prevents Qh4+.', 'Black tries to keep the extra pawn.', 'Aims at f7 and prepares castling.']
        },
        evans_gambit: {
            name: 'Evans Gambit',
            summary: 'Flank sacrifice 4. b4 in the Italian Game for tempo and the centre.',
            idea: 'White sacrifices b4 to deflect the bishop on c5 and build a strong centre with tempo using c3 and d4.',
            plan: 'After Bxb4 take over the centre with c3 and d4, develop quickly and attack the black king.',
            notes: ['Occupies the centre.', 'Symmetrical reply.', 'Attacks e5.', 'Defends e5.', 'Aims at f7.', 'Develops the bishop actively.', 'Gambit sacrifice: gives up b4 for tempo and the centre.', 'Black takes the pawn.', 'Drives the bishop away and prepares d4.', 'The bishop stays on the diagonal.', 'White takes over the centre.']
        },
        scotch_gambit: {
            name: 'Scotch Gambit',
            summary: 'Fast piece initiative after 3. d4 exd4 4. Bc4.',
            idea: 'White leaves the d4 pawn and quickly develops pieces against f7 and the centre.',
            plan: 'Play Bc4, castle short, build up with c3 or Nc3 and use the lead in development.',
            notes: ['Occupies the centre.', 'Symmetrical reply.', 'Attacks e5.', 'Defends e5.', 'Opens the centre.', 'Black captures on d4.', 'Gambit move: rapid development instead of recapturing.']
        },
        smith_morra_gambit: {
            name: 'Smith-Morra Gambit',
            summary: 'Attacking gambit against the Sicilian with d4 and c3.',
            idea: 'Against the Sicilian White sacrifices pawns for a strong centre, fast play and open lines.',
            plan: 'Develop Nc3, Bc4 and Nf3, castle and build active attacking play.',
            notes: ['Occupies the centre.', 'Sicilian Defence.', 'Opens the centre against the Sicilian.', 'Black takes the pawn.', 'Gambit sacrifice: offers the c-pawn for development and open lines.', 'Black takes this pawn too.', 'White develops the knight actively.']
        },
        budapest_gambit: {
            name: 'Budapest Gambit',
            summary: 'Active countergambit with 2... e5 against 1. d4 Nf6 2. c4.',
            idea: 'Black sacrifices e5 to liven up the position and bring the knight actively to g4.',
            plan: 'Play Ng4, develop Nc6 and Bc5 and build tactical pressure against e5 and f2.',
            notes: ['White opens.', 'Controls e4.', 'Gains space.', 'Gambit sacrifice: gives up e5 for active play.', 'White accepts.', 'Attacks e5 again at once.']
        },
        benko_gambit: {
            name: 'Benko Gambit',
            summary: 'Queenside gambit with 3... b5 for lasting pressure along the files.',
            idea: 'Black sacrifices the b-pawn to open the a- and b-files for the rooks and the bishop on g7.',
            plan: 'Play g6, Bg7 and a6 and exert lasting pressure on White’s queenside.',
            notes: ['White opens.', 'Develops the knight.', 'Gains space.', 'Attacks d4.', 'White gains space.', 'Gambit sacrifice: gives up b5 for open files.', 'White takes the pawn.', 'Opens the a-file after bxa6.']
        },
        englund_gambit: {
            name: 'Englund Gambit',
            summary: 'Immediate counterattack with 1... e5 against 1. d4.',
            idea: 'With 1... e5 Black strikes at 1. d4 immediately and looks for quick tactical counterplay.',
            plan: 'Play Nc6, attack e5 again and look for active piece placement with Bc5 and Qe7.',
            notes: ['White opens.', 'Gambit sacrifice: immediate counterattack against d4.', 'White captures the pawn.', 'Attacks e5 and develops a piece.', 'White develops the knight.', 'Attacks e5 again.']
        },
        albin_countergambit: {
            name: 'Albin Countergambit',
            summary: 'Counterthrust with 2... e5 against the Queen’s Gambit.',
            idea: 'On move 2 Black sacrifices e5 to deflect White’s d-pawn and build pressure with d7-d4 and Bc5/Qg5.',
            plan: 'After dxe5 play d4, develop Bc5 and Nc6 and look for dangerous attacks on the white king.',
            notes: ['White opens.', 'Central reply.', 'Queen’s Gambit.', 'Gambit sacrifice: Albin Countergambit in the centre.', 'White captures the pawn.', 'Cramps White’s game and gains space.']
        },
        latvian_gambit: {
            name: 'Latvian Gambit',
            summary: 'Sharp countergambit with 2... f5 against 1. e4 e5 2. Nf3.',
            idea: 'Black sacrifices f5 to attack e4 and open the f-file for the rook.',
            plan: 'Develop Nf6, Nc6 and Bc5 and look for a quick attack on White’s kingside. Beware of undefended squares.',
            notes: ['White opens.', 'Central reply.', 'Attacks e5.', 'Gambit sacrifice: gives up f5 to attack e4 and open the f-file.', 'White takes the pawn on e5 and threatens Qh5+.', 'Attacks the knight and prevents Qh5+.', 'Supports the knight on e5.', 'Drives the knight away.', 'The knight retreats actively.', 'Black regains the pawn and opens the f-file.']
        },
        stafford_gambit: {
            name: 'Stafford Gambit',
            summary: 'Tactical gambit in the Petrov Defence with 3... Nc6.',
            idea: 'After 3. Nxe5 Black sacrifices a pawn with 3... Nc6 to develop Bc5, Ng4 and Qg5 quickly against f2.',
            plan: 'Build pressure on f2 and the a7-g1 diagonal with Bc5, Ng4 and Qg5.',
            notes: ['White opens.', 'Central reply.', 'Attacks e5.', 'Petrov (Russian) Defence.', 'White captures the pawn.', 'Gambit sacrifice: Stafford Gambit for rapid development.', 'White captures the knight.', 'Opens lines for the bishop and queen.']
        }
    },

    da: {
        italian: {
            name: 'Italiensk parti',
            summary: 'Klassisk åben start med kontrol over centrum og blik for f7.',
            idea: 'Hvid besætter centrum med e4, udvikler hurtigt de lette officerer og retter løberen på c4 mod det svage felt f7.',
            plan: 'Rokér kort, opbyg et stærkt bondecentrum med c2-c3 og d2-d4, og bring springeren i spil via d2-f1-g3. Pas på hurtigt modspil i centrum.',
            notes: ['Besætter centrum og åbner veje for løber og dronning.', 'Sort gør også krav på centrum.', 'Udvikler springeren og angriber bonden på e5.', 'Sort dækker e5 og udvikler en brik.', 'Sigter mod f7 og forbereder kort rokade.', 'Sort udvikler sin løber aktivt.', 'Forbereder fremstødet d2-d4.']
        },
        ruy_lopez: {
            name: 'Spansk parti',
            summary: 'Langsigtet pres på centrum med løberen på b5.',
            idea: 'Med Lb5 lægger Hvid pres på springeren på c6, som forsvarer bonden på e5 – uden at slå med det samme.',
            plan: 'Efter a6 trækkes løberen til a4, man rokerer kort og opbygger langsigtet pres i centrum med c2-c3 og d2-d4.',
            notes: ['Besætter centrum.', 'Symmetrisk svar fra Sort.', 'Angriber e5.', 'Dækker e5.', 'Lægger pres på forsvareren af e5.', 'Stiller straks løberen spørgsmålet.', 'Holder spændingen på diagonalen.', 'Angriber nu den hvide bonde på e4.', 'Bringer kongen i sikkerhed.']
        },
        sicilian: {
            name: 'Siciliansk forsvar',
            summary: 'Asymmetrisk kamp med c5 mod Hvids centrum.',
            idea: 'Sort kæmper asymmetrisk med c5 mod e4 og bytter i åben siciliansk en fløjbonde for Hvids d-bonde.',
            plan: 'Udvikl med d6, Sf6, a6 eller g6, udnyt den halvåbne c-linje og søg modspil på dronningefløjen.',
            notes: ['Hvid åbner i centrum.', 'Kontrollerer d4 fra fløjen.', 'Forbereder d2-d4.', 'Kontrollerer feltet e5.', 'Hvid åbner centrum.', 'Sort bytter c-bonden for d-bonden.', 'Hvid slår tilbage med springeren.', 'Angriber e4 og udvikler en brik.', 'Hvid dækker e4.', 'Kontrollerer b5 og forbereder b5 eller e5.']
        },
        french: {
            name: 'Fransk forsvar',
            summary: 'Kompakt bondekæde med modstød mod d4.',
            idea: 'Med e6 støtter Sort fremstødet d5 og opbygger et kompakt, modstandsdygtigt centrum.',
            plan: 'Læg pres på Hvids centrum med c7-c5 og f7-f6, og aktivér dronningeløberen via d7.',
            notes: ['Hvid besætter centrum.', 'Forbereder d7-d5.', 'Hvid opbygger et stærkt bondecentrum.', 'Angriber straks Hvids centrum.', 'Dækker e4 og udvikler en brik.', 'Øger presset på e4.', 'Hvid binder springeren på f6.']
        },
        caro_kann: {
            name: 'Caro-Kann-forsvar',
            summary: 'Solid struktur med fri diagonal til dronningeløberen.',
            idea: 'Med c6 støtter Sort d5, men holder diagonalen åben for løberen på c8.',
            plan: 'Udvikl løberen til f5 eller g4, spil e6, bring springeren til d7, og byg op uden svagheder.',
            notes: ['Hvid åbner.', 'Støtter d5 og holder dronningeløberen fri.', 'Hvid besætter centrum.', 'Udfordrer centrum.', 'Dækker e4.', 'Udløser spændingen i centrum.', 'Hvid slår tilbage.', 'Udvikler løberen aktivt før e6.']
        },
        queens_gambit: {
            name: 'Dronninggambit',
            summary: 'Klassisk dronningebondeopstilling med pres på d5.',
            idea: 'Med c4 angriber Hvid den sorte bonde på d5 for at vinde plads og pres i centrum.',
            plan: 'Udvikl Sc3, Sf3, Lg5, e3 og Ld3, og opbyg pres på d5 og langs c-linjen.',
            notes: ['Besætter centrum.', 'Sort holder stand.', 'Angriber d5 fra siden.', 'Sort støtter d5 solidt.', 'Øger presset på d5.', 'Dækker d5 en gang til.', 'Binder springeren på f6.']
        },
        kings_indian: {
            name: 'Kongeindisk forsvar',
            summary: 'Fianchetto på g7 med dynamisk angreb på kongefløjen.',
            idea: 'Sort fianchetterer løberen til g7 og forbereder et modstød med e7-e5 og f7-f5.',
            plan: 'Spil Lg7, rokér kort, spil d6, og angrib med e5 og et bondefremstød på kongefløjen.',
            notes: ['Hvid åbner.', 'Kontrollerer e4.', 'Vinder plads på dronningefløjen.', 'Forbereder fianchettoen på g7.', 'Hvid udvikler en brik.', 'Løberen kontrollerer den lange diagonal.', 'Hvid opbygger et stort bondecentrum.', 'Forbereder e7-e5 og rokaden.']
        },
        london_system: {
            name: 'London-systemet',
            summary: 'Fleksibelt system med tidlig løber på f4 og fast centrum.',
            idea: 'Hvid sætter tidligt løberen på f4 og opbygger et stabilt fundament med d4, e3 og c3.',
            plan: 'Spil Lf4 før e3, derefter Sf3, Ld3 og kort rokade; spil så fleksibelt i centrum eller på kongefløjen.',
            notes: ['Første træk i London-systemet.', 'Sort besætter centrum.', 'Udvikler løberen aktivt før e3.', 'Sort udvikler springeren.', 'Støtter d4 og åbner vejen for løberen på f1.', 'Sort angriber d4.', 'Sikrer centrum og støtter d4.']
        },
        english_opening: {
            name: 'Engelsk åbning',
            summary: 'Fløjopstilling med 1. c4 for at kontrollere d5.',
            idea: 'Med 1. c4 kontrollerer Hvid feltet d5 fra fløjen, ofte kombineret med g3 og Lg2.',
            plan: 'Udvikl Sc3, g3, Lg2 og Sf3, rokér kort, og opbyg plads og pres på dronningefløjen.',
            notes: ['Kontrollerer d5 fra fløjen.', 'Sort besætter centrum.', 'Styrker kontrollen over d5.', 'Sort udvikler springeren.', 'Forbereder Lg2 på den lange diagonal.', 'Sort slår til i centrum.', 'Hvid bytter fløjbonden for d5.', 'Sort slår tilbage med springeren.', 'Løberen angriber straks springeren på d5.']
        },
        scotch_game: {
            name: 'Skotsk parti',
            summary: 'Tidligt centrumbrud med 3. d4 for åbent brikspil.',
            idea: 'Hvid åbner centrum i 3. træk med d4 for at få hurtige åbne linjer og en aktiv springer på d4.',
            plan: 'Slå tilbage med Sxd4 efter exd4, udvikl Sc3 og Le3, og udnyt pladsfordelen i centrum.',
            notes: ['Besætter centrum.', 'Symmetrisk svar.', 'Angriber e5.', 'Dækker e5.', 'Bryder straks centrum op.', 'Sort slår på d4.', 'Hvid generobrer bonden med springeren.']
        },
        scandinavian: {
            name: 'Skandinavisk forsvar',
            summary: 'Direkte modangreb på 1. e4 allerede i første træk.',
            idea: 'Sort angriber straks 1. e4 med 1... d5, åbner centrum og udvikler brikkerne kompakt.',
            plan: 'Efter exd5 Dxd5 går dronningen efter Sc3 oftest til a5; derefter følger c6, Lf5/Lg4, e6 og Sf6.',
            notes: ['Hvid åbner i centrum.', 'Angriber e4 allerede i første træk.', 'Hvid slår bonden.', 'Dronningen generobrer bonden.', 'Hvid udvikler en brik med tempo.', 'Sikrer dronningen og holder aktive linjer.']
        },
        vienna_game: {
            name: 'Wienerparti',
            summary: 'Fleksibel opstilling med 2. Sc3 og muligheden f2-f4.',
            idea: 'Hvid dækker først e4 med 2. Sc3, holder f-linjen fri og kan indlede en dynamisk kongegambit med f4.',
            plan: 'Byg op med Lc4, d3 og f4, eller udvikl roligt og reagér på modstød i centrum.',
            notes: ['Besætter centrum.', 'Symmetrisk svar.', 'Dækker e4 og holder f-bonden fri.', 'Sort angriber e4.', 'Angriber centrum fra fløjen.', 'Sort kontrer i centrum.', 'Hvid angriber springeren på f6.']
        },
        kings_gambit: {
            name: 'Kongegambit',
            summary: 'Klassisk bondeoffer med 2. f4 for centrum og f-linjen.',
            idea: 'I 2. træk ofrer Hvid f-bonden for at åbne centrum og vinde f-linjen til tårnet.',
            plan: 'Spil Sf3 (forhindrer Dh4+), udvikl Lc4 og d4, rokér, og angrib punktet f7. Pas på modstød i midten.',
            notes: ['Besætter centrum.', 'Klassisk svar.', 'Gambitoffer: giver f4 for centrum og f-linjen.', 'Sort tager imod bonden.', 'Udvikler springeren og forhindrer Dh4+.', 'Sort prøver at beholde merbonden.', 'Sigter mod f7 og forbereder rokaden.']
        },
        evans_gambit: {
            name: 'Evans-gambit',
            summary: 'Fløjoffer 4. b4 i italiensk parti for tempo og centrum.',
            idea: 'Hvid ofrer b4 for at aflede løberen på c5 og opbygge et stærkt centrum med tempo via c3 og d4.',
            plan: 'Overtag centrum med c3 og d4 efter Lxb4, udvikl hurtigt, og angrib den sorte konge.',
            notes: ['Besætter centrum.', 'Symmetrisk svar.', 'Angriber e5.', 'Dækker e5.', 'Sigter mod f7.', 'Udvikler løberen aktivt.', 'Gambitoffer: ofrer b4 for tempo og centrum.', 'Sort slår bonden.', 'Driver løberen væk og forbereder d4.', 'Løberen bliver på diagonalen.', 'Hvid overtager centrum.']
        },
        scotch_gambit: {
            name: 'Skotsk gambit',
            summary: 'Hurtigt brikinitiativ efter 3. d4 exd4 4. Lc4.',
            idea: 'Hvid lader d4-bonden ligge og udvikler hurtigt brikker mod f7 og centrum.',
            plan: 'Spil Lc4, rokér kort, byg op med c3 eller Sc3, og udnyt udviklingsforspringet.',
            notes: ['Besætter centrum.', 'Symmetrisk svar.', 'Angriber e5.', 'Dækker e5.', 'Åbner centrum.', 'Sort slår på d4.', 'Gambittræk: hurtig udvikling i stedet for at slå tilbage.']
        },
        smith_morra_gambit: {
            name: 'Smith-Morra-gambit',
            summary: 'Angrebsgambit mod siciliansk med d4 og c3.',
            idea: 'Mod siciliansk ofrer Hvid bønder for et stærkt centrum, hurtigt spil og åbne linjer.',
            plan: 'Udvikl Sc3, Lc4 og Sf3, rokér, og opbyg aktivt angrebsspil.',
            notes: ['Besætter centrum.', 'Siciliansk forsvar.', 'Åbner centrum mod siciliansk.', 'Sort tager bonden.', 'Gambitoffer: tilbyder c-bonden for udvikling og åbne linjer.', 'Sort tager også denne bonde.', 'Hvid udvikler springeren aktivt.']
        },
        budapest_gambit: {
            name: 'Budapest-gambit',
            summary: 'Aktiv modgambit med 2... e5 mod 1. d4 Sf6 2. c4.',
            idea: 'Sort ofrer e5 for at skabe liv i stillingen og føre springeren aktivt til g4.',
            plan: 'Spil Sg4, udvikl Sc6 og Lc5, og opbyg taktisk pres mod e5 og f2.',
            notes: ['Hvid åbner.', 'Kontrollerer e4.', 'Vinder plads.', 'Gambitoffer: ofrer e5 for aktivt spil.', 'Hvid tager imod.', 'Angriber straks e5 igen.']
        },
        benko_gambit: {
            name: 'Benko-gambit',
            summary: 'Dronningefløjsgambit med 3... b5 for varigt pres på linjerne.',
            idea: 'Sort ofrer b-bonden for at åbne a- og b-linjen for tårnene og løberen på g7.',
            plan: 'Spil g6, Lg7 og a6, og læg varigt pres på Hvids dronningefløj.',
            notes: ['Hvid åbner.', 'Udvikler springeren.', 'Vinder plads.', 'Angriber d4.', 'Hvid vinder plads.', 'Gambitoffer: ofrer b5 for åbne linjer.', 'Hvid tager bonden.', 'Åbner a-linjen efter bxa6.']
        },
        englund_gambit: {
            name: 'Englund-gambit',
            summary: 'Øjeblikkeligt modangreb med 1... e5 mod 1. d4.',
            idea: 'Med 1... e5 slår Sort straks til mod 1. d4 og søger hurtigt taktisk modspil.',
            plan: 'Spil Sc6, angrib e5 igen, og søg aktive brikplaceringer med Lc5 og De7.',
            notes: ['Hvid åbner.', 'Gambitoffer: øjeblikkeligt modangreb på d4.', 'Hvid slår bonden.', 'Angriber e5 og udvikler en brik.', 'Hvid udvikler springeren.', 'Angriber e5 igen.']
        },
        albin_countergambit: {
            name: 'Albins modgambit',
            summary: 'Modstød med 2... e5 mod dronninggambitten.',
            idea: 'I 2. træk ofrer Sort e5 for at aflede Hvids d-bonde og opbygge pres med d7-d4 og Lc5/Dg5.',
            plan: 'Spil d4 efter dxe5, udvikl Lc5 og Sc6, og søg farlige angreb på den hvide konge.',
            notes: ['Hvid åbner.', 'Centrumsvar.', 'Dronninggambit.', 'Gambitoffer: Albins modgambit i centrum.', 'Hvid slår bonden.', 'Kiler Hvids spil inde og vinder plads.']
        },
        latvian_gambit: {
            name: 'Lettisk gambit',
            summary: 'Skarp modgambit med 2... f5 mod 1. e4 e5 2. Sf3.',
            idea: 'Sort ofrer f5 for at angribe e4 og åbne f-linjen for tårnet.',
            plan: 'Udvikl Sf6, Sc6 og Lc5, og søg et hurtigt angreb på Hvids kongefløj. Pas på udækkede felter.',
            notes: ['Hvid åbner.', 'Centrumsvar.', 'Angriber e5.', 'Gambitoffer: ofrer f5 for at angribe e4 og åbne f-linjen.', 'Hvid tager bonden på e5 og truer Dh5+.', 'Angriber springeren og forhindrer Dh5+.', 'Støtter springeren på e5.', 'Driver springeren væk.', 'Springeren trækker sig aktivt tilbage.', 'Sort generobrer bonden og åbner f-linjen.']
        },
        stafford_gambit: {
            name: 'Stafford-gambit',
            summary: 'Taktisk gambit i russisk forsvar med 3... Sc6.',
            idea: 'Efter 3. Sxe5 ofrer Sort en bonde med 3... Sc6 for hurtigt at udvikle Lc5, Sg4 og Dg5 mod f2.',
            plan: 'Opbyg pres på f2 og diagonalen a7-g1 med Lc5, Sg4 og Dg5.',
            notes: ['Hvid åbner.', 'Centrumsvar.', 'Angriber e5.', 'Russisk forsvar.', 'Hvid slår bonden.', 'Gambitoffer: Stafford-gambit for hurtig udvikling.', 'Hvid slår springeren.', 'Åbner linjer for løber og dronning.']
        }
    }
};

if (typeof module !== 'undefined') module.exports = { LESSON_TEXT };
