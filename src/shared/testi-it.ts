// Le traduzioni italiane: la chiave è la frase inglese del codice, il valore è l'italiano.
//
// Glossario: scenario (una scena del gioco: un luogo, una cutscene o uno scontro), mappa,
// area con nome, portale, missione, filone (una catena di eventi), personaggio, scheda (il
// pannello di destra), riquadro (la finestra di dialogo del gioco), salvataggio, schermata,
// comandi, anteprima, elenco; flag è "variabile", cell è "casella".
//
// Registro: italiano professionale e asciutto, mai colloquiale; etichette brevi, all'infinito
// o al sostantivo; frasi di aiuto complete, chiuse dal punto; niente punti esclamativi, emoji
// o "per favore". Restano in inglese giochi e console, formati (JSON, PNG, WAV), nome dell'app, sigle e segnaposto ({n}, …).

export const ITALIAN: Record<string, string> = {
  // Menu e finestre del sistema
  File: 'File',
  Edit: 'Modifica',
  'Import project…': 'Importa progetto…',
  'Export project…': 'Esporta progetto…',
  'Export game…': 'Esporta gioco…',
  Quit: 'Esci',
  Undo: 'Annulla',
  Redo: 'Ripeti',
  Play: 'Gioca',
  Listen: 'Ascolta',
  'Play now': 'Gioca adesso',
  Help: 'Aiuto',
  About: 'Informazioni',
  'Open a project': 'Apri un progetto',
  'Lazy RPG Maker project': 'Progetto Lazy RPG Maker',
  'Where should the game go?': 'Dove salvo il gioco?',
  'Where should the project go?': 'Dove salvo il progetto?',
  'Web page': 'Pagina web',
  'Game saved: double click it to play.': 'Gioco salvato: fai doppio clic per giocare.',
  'Game saved.': 'Gioco salvato.',
  'Project saved.': 'Progetto salvato.',
  'Could not save: {reason}': 'Non è stato possibile salvare: {reason}',
  'Could not save the game: {reason}': 'Non è stato possibile salvare il gioco: {reason}',
  'Could not read the file: {reason}': 'Non è stato possibile leggere il file: {reason}',
  'The project could not be read.': 'Non è stato possibile leggere il progetto.',
  'The game engine is missing: run "npm run build" once and try again.':
    'Manca il motore del gioco: esegui "npm run build" una volta e riprova.',
  'Show in folder': 'Mostra nella cartella',

  // Barra in alto e pannelli
  'Lazy RPG Maker': 'Lazy RPG Maker',
  'Game name': 'Nome del gioco',
  'Export game': 'Esporta gioco',
  'Play (F5)': 'Gioca (F5)',
  'Undo (Ctrl+Z)': 'Annulla (Ctrl+Z)',
  'Redo (Ctrl+Shift+Z)': 'Ripeti (Ctrl+Shift+Z)',
  Paint: 'Tavolozza',
  Tools: 'Strumenti',
  Brush: 'Pennello',
  Fill: 'Riempi',
  'Brush (B)': 'Pennello (B)',
  'Fill an area (G)': 'Riempi un\'area (G)',
  Characters: 'Personaggi',
  'Drag to paint': 'Trascina per dipingere',
  'Right click to erase': 'Clic destro per cancellare',
  'Wheel to zoom': 'Rotella per ingrandire',
  'Drag a character to move it': 'Trascina un personaggio per spostarlo',

  // La scheda di destra
  'Nothing selected.': 'Nessuna selezione.',
  'Pick a ground on the left and drag on the map.':
    'Scegli un terreno a sinistra e trascina sulla mappa.',
  'Pick a character and click the map.': 'Scegli un personaggio e clicca la mappa.',
  'Press Play to test. There is no save button: the project saves itself.':
    'Premi Gioca per provare. Non serve salvare: il progetto si salva da solo.',
  'Start over': 'Ricomincia da zero',
  'Starter village': 'Villaggio iniziale',
  'This is the character you walk around with.': 'È il personaggio con cui cammini.',
  'What they say': 'Cosa dice',
  'One sentence per line.': 'Una frase per riga.',
  'One sentence per line, at most {max}.': 'Una frase per riga, al massimo {max}.',
  'Remove from the world': 'Rimuovi dal mondo',
  'Show what a player could still reach': 'Mostra cosa può ancora raggiungere il giocatore',
  'Pretend these flags hold': 'Supponi che queste variabili abbiano valore',
  'Pretend these errands are': 'Supponi che queste missioni siano in questo stato',
  'M, F or N: the shoulders, the hips, or neither. Nothing else changes.':
    'M, F o N: le spalle, i fianchi, o nessuno dei due. Non cambia altro.',
  Duplicate: 'Duplica',
  'Four steps': 'Quattro passi',
  Character: 'Personaggio',
  'New character': 'Nuovo personaggio',
  'Who is here': "Chi c'è",
  'The look': "L'aspetto",
  'The cell': 'La casella',
  'Nobody in this scene yet.': "In questo scenario non c'è ancora nessuno.",
  'Somebody new stands beside the hero, and you move them afterwards.':
    "Chi arriva si mette accanto all'eroe, e poi lo sposti tu.",
  'A doll is drawn by the maker: nothing to import, nothing to keep in step.':
    'La bambola la disegna il programma: niente da importare, niente da tenere allineato.',
  'Standing at {col}, {row} in {scene}.': 'Si trova a {col}, {row}, nello scenario {scene}.',
  'Put it beside the hero': "Mettilo accanto all'eroe",
  'Close this window and drag it on the map to put it anywhere else. It is already in the scene.':
    "Chiudi questa finestra e trascinalo sulla mappa per metterlo altrove: nello scenario c'è già.",
  'Same look and the same talk, to change here.':
    'Stesso aspetto e stesse battute, da cambiare qui.',
  'New empty world. Undo restores the previous one.':
    'Un mondo nuovo e vuoto. Annulla riporta il precedente.',
  'The starter village is back.': 'Il villaggio iniziale è tornato.',
  'Project loaded: {name}': 'Progetto caricato: {name}',
  'That file does not look like a project.': 'Quel file non sembra un progetto.',

  // Barra di stato e salvataggio
  '{cols}×{rows} tiles · {painted} painted · {characters} characters · portals {portals} · cutscenes {scenes}':
    '{cols}×{rows} caselle · {painted} dipinte · {characters} personaggi · portali {portals} · cutscene {scenes}',
  'Saving…': 'Salvataggio…',
  Saved: 'Salvato',
  'Could not save': 'Salvataggio non riuscito',
  'Work in progress restored': 'Lavoro in corso recuperato',

  // Modalità Gioca
  'Arrows, WASD or a controller': 'Frecce, WASD o un controller',
  'Enter or A to talk, and to choose': 'Invio o A: parla e sceglie',
  'Without a mouse: arrows move the cursor, space paints, X erases.':
    'Senza mouse: le frecce muovono il cursore, spazio dipinge, X cancella.',
  'Back to the editor': 'Torna all\'editor',

  // Informazioni
  Version: 'Versione',
  Electron: 'Electron',
  Node: 'Node',
  Chrome: 'Chrome',
  Platform: 'Sistema',
  'Translated phrases': 'Frasi tradotte',
  'Drawings ready': 'Disegni pronti',
  Close: 'Chiudi',

  // I terreni della tavolozza
  Grass: 'Erba',
  'Tall grass': 'Erba alta',
  Path: 'Sentiero',
  Sand: 'Sabbia',
  Water: 'Acqua',
  Stone: 'Pietra',
  Wall: 'Muro',
  Tree: 'Albero',
  Reef: 'Scogliera',
  Lighthouse: 'Faro',
  Fence: 'Transenna',
  Cone: 'Dissuasore',
  Window: 'Finestra',
  Table: 'Tavolo',
  Chair: 'Sedia',
  Cabinet: 'Mobile',
  TV: 'TV',
  Decorations: 'Decorazioni',
  Flowers: 'Fiori',
  Roof: 'Tetto',
  Bridge: 'Ponte',
  Bush: 'Cespuglio',
  Rock: 'Roccia',

  // I personaggi
  Hero: 'Eroe',
  Farmer: 'Contadino',
  Mage: 'Maga',
  Cat: 'Gatto',
  Sign: 'Cartello',
  Chest: 'Baule',

  // Quello che dicono i personaggi appena posati
  'Nice weather today.': 'Bel tempo, oggi.',
  'If you are after the treasure, look behind the houses.':
    'Se cerchi il tesoro, guarda dietro le case.',
  'Were you looking for something?': 'Cercavi qualcosa?',
  'Meow.': 'Miao.',
  'You can write a notice here.': 'Qui puoi scrivere un avviso.',
  'You found the treasure!': 'Hai trovato il tesoro!',

  // I nomi dei mondi pronti
  'My game': 'Il mio gioco',
  'The lazy village': 'Il villaggio dei pigri',

  // Il mondo e le transizioni
  World: 'Mondo',
  'Map size': 'Dimensione della mappa',
  Resize: 'Ridimensiona',
  Columns: 'Colonne',
  Rows: 'Righe',
  Transitions: 'Transizioni',
  'Default transition': 'Transizione predefinita',
  'A portal or a scene can set its own. This is the default.':
    'Un portale o uno scenario possono avere la propria. Questa è quella predefinita.',
  Name: 'Nome',
  Remove: 'Rimuovi',
  'The world is now {cols}×{rows} tiles.': 'Il mondo ora misura {cols}×{rows} caselle.',
  'No transition': 'Nessuna transizione',
  'Fade to black': 'Dissolvenza al nero',
  'Fade to white': 'Dissolvenza al bianco',
  'Wipe from the left': 'Tendina da sinistra',
  'Wipe from the right': 'Tendina da destra',
  'Wipe from the bottom': 'Tendina dal basso',
  'Wipe from the top': 'Tendina dall\'alto',
  'World default': 'Predefinita del mondo',
  Transition: 'Transizione',
  Column: 'Colonna',
  Row: 'Riga',
  Up: 'Su',
  Down: 'Giù',
  Left: 'Sinistra',
  Right: 'Destra',
  'Looks towards': 'Direzione',
  'You come out looking': 'Direzione di arrivo',
  'From {from} to {to}.': 'Da {from} a {to}.',

  // I portali che portano soltanto: niente interni, solo il viaggio
  Train: 'Treno',
  Ferry: 'Traghetto',
  Bus: 'Autobus',
  Taxi: 'Taxi',
  Ship: 'Nave',
  'The train leaves, and the scenery goes by.':
    'Il treno parte e il paesaggio scorre.',
  'The ferry rocks all the way across the water.':
    'Il traghetto dondola per tutta la traversata.',
  'The bus rattles on to the next stop.': "L'autobus sferraglia fino alla fermata successiva.",
  'The taxi takes the shortest way there.': 'Il taxi prende la strada più corta.',
  'All aboard.': 'Tutti a bordo.',
  'A means of transport: the player boards, the trip plays, the player arrives.':
    'Un mezzo di trasporto: si sale, il viaggio scorre, si arriva.',
  'The inside': "L'interno",
  'Make the inside of the ship': "Crea l'interno della nave",
  'The deck': 'Il ponte',

  // Le zone della mappa: aree con un nome che compare a schermo
  Zone: 'Zona',
  'Mark a zone of the map (Z)': 'Segna una zona della mappa (Z)',
  'Zone {n}': 'Zona {n}',
  'The zones of this scene': 'Le zone di questo scenario',
  'No zone yet.': 'Ancora nessuna zona.',
  'Drag on the map to mark one: its name comes up when the hero walks in.':
    "Trascina sulla mappa per segnarne una: il suo nome compare quando l'eroe ci entra.",
  'Click a zone to name it, and drag on the map to mark another one.':
    "Clicca su una zona per darle un nome, poi trascina sulla mappa per segnarne un'altra.",
  '{count} zones is the most a scene holds.': 'Uno scenario può contenere al massimo {count} zone.',
  '{cols}×{rows} cells from {col},{row}': '{cols}×{rows} caselle da {col},{row}',
  '{cols}×{rows} cells from {col},{row}.': '{cols}×{rows} caselle da {col},{row}.',
  'The colour on the map': 'Il colore sulla mappa',
  'All the zones': 'Tutte le zone',
  'Remove this zone': 'Rimuovi questa zona',
  Zones: 'Zone',
  'The name on screen': 'Il nome sullo schermo',
  'Not shown': 'Non mostrato',
  'Shown at the top of the screen': 'Mostrato in alto sullo schermo',
  'Seconds on screen': 'Secondi sullo schermo',
  'The zones are drawn with the Zone tool, in the Scene view.':
    'Le zone si disegnano con lo strumento Zona, nella vista Scenario.',
  '{second} covers the same cells as {first}, so it never comes up.':
    '{second} copre le stesse caselle di {first}, quindi non compare mai.',
  'The name of the zone is on, and no zone has been marked on the map.':
    'Il nome della zona è attivo, e sulla mappa non è segnata nessuna zona.',
  'The village green': 'Il prato del villaggio',
  'The pond': 'Lo stagno',

  // Dove può camminare un personaggio o un veicolo
  'Where it can walk': 'Dove può camminare',
  'Only on land': 'Solo sulla terraferma',
  'Only in the water': "Solo nell'acqua",
  'It never moves': 'Non si muove mai',
  'Wherever the world allows': 'Dove lo permette il mondo',
  'Water is a wall for this one, whatever the water rule says.':
    "Per questo l'acqua è un muro, qualunque cosa dica la regola dell'acqua.",
  'Dry ground is a wall for this one.': 'Per questo la terraferma è un muro.',
  'Nobody can ride it, and no scene can walk it about.':
    'Nessuno può salirci e nessuno scenario può farlo camminare.',
  'On land and in the water: the rule of the world decides.':
    "Sulla terraferma e nell'acqua: decide la regola del mondo.",
  // Il menu del gioco e i salvataggi
  'The menu of the game': 'Il menu del gioco',
  'How the menu opens': 'Come si apre il menu',
  'A panel on the side': 'Un pannello laterale',
  'The whole screen': 'A tutto schermo',
  'M or Start: bag, journal, save, load.': 'M o Start: borsa, diario, salva, carica.',
  'M for the menu': 'M per il menu',
  Menu: 'Menu',
  'Save game': 'Salva partita',
  'Load a game': 'Carica partita',
  'Load a save': 'Carica un salvataggio',
  'Back to the game': 'Torna al gioco',
  'Enter: choose · Esc: back': 'Invio: scegli · Esc: indietro',
  'SAVE GAME': 'SALVA PARTITA',
  'LOAD A GAME': 'CARICA PARTITA',
  'Slot {n}': 'Slot {n}',
  'Slot {n}: empty': 'Slot {n}: vuoto',
  'Write a save file…': 'Scrivi un file di salvataggio…',
  'Read a save file…': 'Leggi un file di salvataggio…',
  'The game is saved.': 'Partita salvata.',
  'The game could not be saved.': 'Non è stato possibile salvare la partita.',
  'That slot is empty.': 'Quello slot è vuoto.',
  'Loaded.': 'Caricato.',

  // I portali
  Portals: 'Portali',
  'Click where the portal starts, then where it comes out.':
    'Clicca dove parte il portale, poi dove si esce.',
  Door: 'Porta',
  'Stairs up': 'Scale su',
  'Stairs down': 'Scale giù',
  Cave: 'Grotta',
  Tunnel: 'Tunnel',
  Elevator: 'Ascensore',
  'Teleport circle': 'Cerchio di teletrasporto',
  'No scene': 'Nessuno scenario',
  'Pick the cell, then where the portal comes out.':
    'Scegli la casella, poi dove esce il portale.',
  'Pick a kind, then a cell: the wizard asks where it comes out.':
    'Scegli un tipo, poi una casella: la procedura guidata chiede dove esce.',
  'Scene on arrival': 'Scenario di arrivo',
  'Remove the portal': 'Rimuovi il portale',

  // Le scene
  Scenes: 'Scenari',
  Scene: 'Scenario',
  'Scene {n}': 'Scenario {n}',
  'A scene is a cutscene: what happens, in order, while the player watches.':
    'Uno scenario può essere una cutscene: cosa succede, in ordine, mentre il giocatore guarda.',
  'New scene': 'Nuovo scenario',
  'The name': 'Il nome',
  'A new scene': 'Un nuovo scenario',
  'Delete the scene': 'Elimina lo scenario',
  'Transition of the scene': 'Transizione dello scenario',
  'No scenes yet. A scene is a cutscene: steps played in order.':
    'Nessuno scenario. Uno scenario può essere una cutscene: passi eseguiti in ordine.',
  'Add a step': 'Aggiungi un passo',
  'Step {n}': 'Passo {n}',
  'Move up': 'Sposta su',
  'Move down': 'Sposta giù',
  'Remove the step': 'Rimuovi il passo',
  'What happens': 'Cosa succede',
  Say: 'Dice',
  Appear: 'Compare',
  Disappear: 'Scompare',
  'Walk to': 'Cammina fino a',
  Look: 'Guarda',
  Wait: 'Attesa',
  'Fade the screen': 'Dissolvenza dello schermo',
  'Shake the screen': 'Scossa dello schermo',
  'Move the camera': 'Sposta la telecamera',
  'Who is talking': 'Chi parla',
  'Name on the box': 'Nome sul riquadro',
  'What is said': 'La battuta',
  People: 'Personaggi',
  // La lotta a turni
  'This one is described, not playable yet: the game plays the scene, not the fight.':
    'Questa è descritta ma non ancora giocabile: il gioco mostra la scena, non la lotta.',

  Ball: 'Palla',
  Run: 'Fuggi',
  'It is super effective!': 'È superefficace!',
  'It is not very effective…': 'Non è molto efficace…',
  '{name} wants to fight!': '{name} ti sfida!',
  'The hero uses {move}.': 'L\'eroe usa {move}.',
  'The foe loses {n} HP.': 'Il nemico perde {n} PS.',
  '{name} uses {move}.': '{name} usa {move}.',
  'The hero loses {n} HP.': 'L\'eroe perde {n} PS.',
  'Gotcha! {name} was caught!': 'Preso! {name} è stato catturato!',
  'Oh no! {name} broke free!': 'Oh no! {name} si è liberato!',
  'Got away safely!': 'Sei fuggito!',
  '{name} faints!': '{name} sviene!',
  'The hero faints…': 'L\'eroe sviene…',
  'Lv {n}': 'Lv {n}',
  HP: 'PS',
  '…': '…',
  'What will you do?': 'Cosa fai?',

  Flags: 'Variabili',
  Errands: 'Missioni',
  Props: 'Oggetti di scena',
  Vehicles: 'Veicoli',
  Buildings: 'Edifici',
  Assets: 'Risorse',
  House: 'Casa',
  Shop: 'Negozio',
  Inn: 'Locanda',
  Tower: 'Torre',
  Inside: 'Interno',
  'Click the map where the door goes: the building grows upward from it.':
    'Clicca sulla mappa dove va la porta: l\'edificio cresce verso l\'alto da lì.',
  'That building does not fit there: it would hang over the edge of the map.':
    'Quell\'edificio non ci sta: finirebbe fuori dal bordo della mappa.',
  'Something is in the way there: the building needs empty ground.':
    'C\'è qualcosa in mezzo: l\'edificio serve su terreno libero.',

  Seconds: 'Secondi',
  Black: 'Nero',
  White: 'Bianco',
  Colour: 'Colore',
  'How dark': 'Quanto scuro',
  Strength: 'Intensità',
  Who: 'Chi',
  Effect: 'Effetto',
  Towards: 'Verso',
  Fade: 'Dissolvenza',
  'Slide from the left': 'Entra da sinistra',
  'Slide from the right': 'Entra da destra',
  'Slide from above': 'Entra dall\'alto',
  'Slide from below': 'Entra dal basso',
  'Grow in': 'Cresce',
  'Shrink out': 'Si rimpicciolisce',
  'A cutscene never edits the world: what it makes appear or disappear is put back when it ends. A walk, on the other hand, does move the character.':
    'Una cutscene non modifica il mondo: quello che fa comparire o sparire viene rimesso a posto quando finisce. Una camminata invece sposta davvero il personaggio.',
  'Edit the scenes': 'Modifica gli scenari',

  // Gli sprite importati
  'Import a sprite…': 'Importa uno sprite…',
  'Imported sprite': 'Sprite importato',
  'Imported {name}: {kind}.': 'Importato {name}: {kind}.',
  'a character who walks': 'un personaggio che cammina',
  'a thing that stays put': 'un oggetto che non si muove',
  Sprite: 'Sprite',
  'Drawing included': 'Disegno incluso',
  'That file is not a PNG.': 'Quel file non è un PNG.',
  'That PNG could not be read.': 'Non è stato possibile leggere quel PNG.',
  '{width}×{height} is not a size a sprite can be. A sheet is 48×96 pixels (a character who walks) or 16×24 (a thing that stays put).':
    '{width}×{height} non è una dimensione valida per uno sprite. Un foglio di sprite è 48×96 pixel (un personaggio che cammina) oppure 16×24 (un oggetto che non si muove).',
  'That file could not be opened.': 'Non è stato possibile aprire quel file.',

  // Il mondo pronto
  'The storeroom': 'La dispensa',
  'The treasure': 'Il tesoro',
  'The chest was here all along.': "Il baule era qui fin dall'inizio.",

  // Gli oggetti e la borsa
  'Things you can carry': 'Cosa puoi portare',
  'An item is a name, a drawing and what happens when it is used. The bag counts kinds, not weight.':
    'Un oggetto è un nome, un disegno e cosa succede quando lo si usa. La borsa conta i tipi, non il peso.',
  Icon: 'Icona',
  'Where it lives': 'In quale tasca',
  'When used': 'Quando lo usi',
  'How many at the start': 'Quanti all\'inizio',
  'What it says': 'Il messaggio',
  'Add an item': 'Aggiungi un oggetto',
  'The bag': 'La borsa',
  'How it looks': 'Come si presenta',
  'How many kinds fit': 'Quanti tipi entrano',
  'Quest items take no space and cannot be dropped.':
    'Gli oggetti di missione non occupano spazio e non si possono buttare.',
  Money: 'Denaro',
  'This world uses coins': 'Questo mondo usa le monete',
  'Any number of currencies, kept in one purse.':
    'Qualsiasi numero di valute, tutte nello stesso portafoglio.',
  Symbol: 'Simbolo',
  'At the start': 'All\'inizio',
  'Add a kind of coin': 'Aggiungi un tipo di moneta',
  'Item {n}': 'Oggetto {n}',
  'It is what it is.': 'È quello che è.',
  'Coin {n}': 'Moneta {n}',
  'Nothing: only dialogue': 'Niente: solo dialogo',
  'Coins: {name}': 'Monete: {name}',
  'What it holds': 'Cosa contiene',
  'How many': 'Quanti',
  'Given once. After that it is only something to talk to.':
    'Si dà una volta sola: poi resta solo qualcosa con cui parlare.',

  'Quest, and never dropped': 'Di missione, e non si può buttare',
  'In the bag': 'Nella borsa',
  'Gives a heart back': 'Restituisce un cuore',
  'Says something': 'Dice qualcosa',
  'Nothing, for now': 'Niente, per ora',
  'Red: one plain list': 'Rosso: un elenco semplice',
  'Slots: a shelf of boxes': 'A caselle: uno scaffale di riquadri',
  'Emerald: pockets and counts': 'Smeraldo: tasche e conteggi',
  Key: 'Chiave',
  Letter: 'Lettera',
  Gem: 'Gemma',
  Leaf: 'Foglia',
  Ring: 'Anello',
  Potion: 'Pozione',
  Bag: 'Borsa',
  'Bag and money': 'Borsa e denaro',
  'Nothing in the bag.': 'Nella borsa non c\'è nulla.',
  'Enter: use · X: drop · I: close': 'Invio: usa · X: butta · I: chiudi',
  'You feel better.': 'Ti senti meglio.',
  'You cannot swim.': 'Non sai nuotare.',
  'You cannot go into the water.': 'Non puoi entrare in acqua.',
  'You cannot leave the water.': "Dall'acqua non puoi uscire.",
  'This one does not move.': 'Questo non si muove.',
  'The water is too deep.': 'L\'acqua è troppo profonda.',
  'You found {name}.': 'Hai trovato {name}.',
  'You found {count} × {name}.': 'Hai trovato {count} × {name}.',
  'You found {count} {name}.': 'Hai trovato {count} {name}.',
  'You dropped {name}.': 'Hai buttato {name}.',
  'Nothing happens.': 'Non succede nulla.',
  'Your bag is full.': 'La borsa è piena.',
  'You cannot use it now.': 'Non puoi usarlo ora.',
  'You do not need it.': 'Non ne hai bisogno.',
  'You cannot drop that.': 'Non puoi buttarlo.',
  'Old key': 'Vecchia chiave',
  'It has to open into something.': 'Deve aprire qualcosa.',
  Gold: 'Oro',
  Crate: 'Cassa',
  'A wooden crate, nailed shut.': 'Una cassa di legno, chiusa con i chiodi.',
  'A gem, humming faintly.': 'Una gemma che ronza piano.',

  // L'aiuto dell'AI
  'Ask an AI for help': 'Chiedi aiuto a un\'AI',
  'The helper opens at the bottom of the window: ask for a line, then copy it back into the box.':
    'L\'assistente si apre in basso: chiedi una battuta, poi copiala nel riquadro.',
  'Open it': 'Aprilo',
  'Close the helper': 'Chiudi l\'assistente',
  'The page cannot be shown here. It opens in your browser.':
    'La pagina non può essere mostrata qui: si apre nel browser.',
  'Free, and it does not keep a profile of you': 'Gratuito, e non tiene un profilo su di te',
  'By Mistral AI': 'Di Mistral AI',
  'By Anthropic': 'Di Anthropic',
  'By Google': 'Di Google',
  'By OpenAI': 'Di OpenAI',

  // Il portale guidato
  'New portal': 'Nuovo portale',
  'Kind of way out': 'Tipo di uscita',
  'Edge of the map': 'Bordo della mappa',
  'Continues into': 'Continua in',
  'Where it comes out': 'Dove esce',
  'Click on the map, or type the numbers below.':
    'Clicca sulla mappa, oppure scrivi i numeri qui sotto.',
  Looking: 'Direzione di uscita',
  'The path arrives on a solid cell. Paint ground there, or the hero ends up inside a wall.':
    'Il sentiero arriva su una casella solida. Dipingi il terreno lì, altrimenti l\'eroe finisce dentro un muro.',
  'That cell is solid. The hero would arrive inside a wall.':
    'Quella casella è solida. L\'eroe arriverebbe dentro un muro.',
  'A portal that comes out where it starts goes nowhere.':
    'Un portale che esce dove entra non porta da nessuna parte.',
  'There is already a portal on this cell.': "C'è già un portale su questa casella.",
  Cancel: 'Annulla',
  'Create the portal': 'Crea il portale',

  // I set di suoni
  'General MIDI': 'General MIDI',
  'Bells': 'Campanelle',
  'The sampled set is not here: the oscillators play.':
    'Il set campionato non è disponibile: suonano gli oscillatori.',
  'Download the General MIDI set': 'Scarica il set General MIDI',
  'The set did not arrive: {reason}': 'Il set non è stato scaricato: {reason}',
  'General MIDI is arriving...': 'General MIDI in arrivo…',
  'General MIDI is here: the sampled instruments play.':
    'General MIDI è disponibile: suonano gli strumenti campionati.',
  'Remove the sampled set': 'Rimuovi il set campionato',
  'Oscillators': 'Oscillatori',
  'N64 set': 'Set N64',
  'Ocarina': 'Ocarina',
  'Strings': 'Archi',
  'Harp': 'Arpa',
  'Timpani': 'Timpani',
  'Brass': 'Ottoni',
  'Choir': 'Coro',
  'Flute': 'Flauto',
  'Bell': 'Campana',
  'Organ': 'Organo',
  'Pluck': 'Pizzicato',

  // Le regole del mondo
  Rules: 'Regole',
  'When the hero walks into water': 'Quando l\'eroe entra in acqua',
  'Walk on it': 'Ci cammina sopra',
  'Swim, and change sprite': 'Nuota e cambia sprite',
  'Blocked at the edge': 'Bloccato sul bordo',
  'Blocked, with a message': 'Bloccato, con un messaggio',
  'Drown and go back': 'Affoga e torna indietro',
  'Life and coming back': 'Vita e ritorno',
  Health: 'Salute',
  'No hearts: pure exploration': 'Nessun cuore: pura esplorazione',
  'Hearts, and danger': 'Cuori e pericolo',
  'How many hearts': 'Quanti cuori',
  'After a drowning or a death': 'Dopo un annegamento o una morte',
  'Back to where the game began': 'Al punto in cui il gioco è iniziato',
  'Back to the last dry ground': 'All\'ultimo terreno asciutto',
  'How the words look': 'Come appare il testo',
  'Dialogue box': 'Riquadro dei dialoghi',
  Font: 'Carattere',
  'Text colour': 'Colore del testo',
  Checks: 'Verifiche',
  'No problems found.': 'Nessun problema trovato.',
  'Rounded and dark': 'Arrotondato e scuro',
  'Plain and dark': 'Semplice e scuro',
  'Light, like a handheld': 'Chiaro, come su una console portatile',
  Parchment: 'Pergamena',
  System: 'Di sistema',
  Typewriter: 'Macchina da scrivere',
  Book: 'Libro',
  'Spaced out': 'Spaziato',
  Cream: 'Crema',
  Ink: 'Inchiostro',

  // I controlli del progetto
  'Portal {id} lands on solid ground at {col},{row}.':
    'Il portale {id} esce su terreno solido a {col},{row}.',
  'Portal {id} lands where it starts.': 'Il portale {id} esce dove entra.',
  'Two portals share the cell {cell}: {first} and {second}.':
    'Due portali sulla stessa casella ({cell}): {first} e {second}.',
  'The hero can walk on water.': 'L\'eroe può camminare sull\'acqua.',
  'Nothing in this world can hurt the hero, so hearts never go down.':
    "Niente in questo mondo può ferire l'eroe: i cuori non calano mai.",
  'Drowning sends the hero back to the start, wherever they were.':
    'L\'annegamento riporta l\'eroe al punto di partenza, dovunque fosse.',
  'The scene {name} is not used by any portal.': 'Nessun portale porta allo scenario {name}.',

  // Il combattimento: le sei meccaniche e le scene che si portano dietro
  'Battle':
    'Battaglia',
  'What kind of scene': 'Che tipo di scenario',
  'A battle scene starts when the hero talks to a foe. Choose it in the character card, under Fight scene.':
    "Lo scenario di battaglia parte quando l'eroe parla con un nemico. Sceglilo nella scheda del personaggio, sotto Scenario di scontro.",
  '{name} plays in a battle scene, and there is none yet.':
    "{name} si gioca in uno scenario di battaglia, e non ce n'è ancora uno.",
  '{name} is a battle scene, but this world has no fighting.':
    '{name} è uno scenario di battaglia, ma in questo mondo non si combatte.',
  '{name} needs something that can hurt the hero, but health is off.':
    '{name} ha bisogno di qualcosa che possa ferire l\'eroe, ma i cuori sono spenti.',
  'The battle scene {name} has no characters in it.':
    'Lo scenario di battaglia {name} non ha personaggi.',
  '{name} fights in {scene} and has no combat sprite.':
    '{name} combatte in {scene} e non ha uno sprite di combattimento.',
  'A fight':
    'Uno scontro',
  'A story beat':
    'Un momento di storia',
  'A battle sheet for each creature': 'Un foglio di battaglia per ogni creatura',
  'A battle sheet for each weapon and each foe':
    'Un foglio di battaglia per ogni arma e ogni nemico',
  'A battle sheet for the arena pieces': 'Un foglio di battaglia per i pezzi dell\'arena',
  'No extra art needed': 'Nessun disegno in più',
  'How this world fights':
    'Come si combatte in questo mondo',
  'Fighting style':
    'Stile di combattimento',
  'What it needs from you:':
    'Cosa chiede a te:',
  'The fight plays in the scene {name}. Edit it in the Scenes window.':
    'Lo scontro si gioca nello scenario {name}. Lo modifichi nella finestra Scenari.',
  'This mechanic plays out in a scene, not on the map.':
    'Questa meccanica si gioca in uno scenario, non sulla mappa.',
  'Make the battle scene': 'Crea lo scenario di battaglia',
  'No battle scene: the fight happens on the map.':
    'Nessuno scenario di battaglia: si combatte sulla mappa.',
  '{name} is saved in the Scenes window.': '{name} è nella finestra Scenari.',
  'Combat sprite':
    'Sprite di combattimento',
  'No fight: this one talks': 'Nessuno scontro: questo parla soltanto',
  'Fight scene': 'Scenario di scontro',
  'Talking to this one starts the fight instead of a conversation.':
    'Parlargli fa partire lo scontro invece della conversazione.',
  'It gives its item first, then it fights.': 'Prima dà il suo oggetto, poi combatte.',
  'No battle scene yet. Create one in the Rules window.':
    "Non c'è ancora uno scenario di battaglia. Creane uno nella finestra Regole.",
  'No fighting at all':
    'Nessun combattimento',
  'Turns, types and capture':
    'Turni, tipi e cattura',
  'Types and weaknesses':
    'Tipi e debolezze',
  'Four moves per creature':
    'Quattro mosse per creatura',
  'Status changes':
    'Alterazioni di stato',
  'Capture a weakened foe':
    'Catturare un nemico indebolito',
  'A shield':
    'Uno scudo',
  'Two items on two keys':
    'Due oggetti su due tasti',
  'A tool for each kind of foe':
    'Un attrezzo per ogni tipo di nemico',
  'Days, stamina and no enemies':
    'Giorni, stanchezza e nessun nemico',
  'Stamina':
    'Stanchezza',
  'Days and seasons':
    'Giorni e stagioni',
  'Crops and animals':
    'Colture e animali',
  'Nine fighters':
    'Nove combattenti',
  'Element combos':
    'Combinazioni di elementi',
  'A first person view':
    'Una vista in prima persona',
  'A sliding cursor':
    'Un cursore che scorre',
  'Distance as reward':
    'La distanza come ricompensa',

  // Le righe che uno scenario di battaglia si porta dietro appena creato
  'A fight starts.': 'Uno scontro comincia.',
  'The fight is over.': 'Lo scontro è finito.',
  'Here it comes.': 'Eccolo che arriva.',
  'It is over.': 'È finita.',
  'Ready?': 'Pronti?',

  // L'apertura: le card, il menu e il salvataggio
  'A card of words': 'Una scritta a tutto schermo',
  'The words on the card': 'Le parole della scritta',
  '{name} is a second opening scene. Only the first one plays.':
    "{name} è un secondo scenario d'apertura. Si gioca solo il primo.",
  'Made with Lazy RPG Maker': 'Fatto con Lazy RPG Maker',
  Continue: 'Continua',
  'New game': 'Nuova partita',
  Opening: 'Apertura',
  'The opening plays before the menu. Only the first one counts.':
    "L'apertura si gioca prima del menu. Conta solo la prima.",
  'How the game opens': 'Come si apre il gioco',
  'Straight into the world': 'Subito nel mondo',
  'The menu: new game or continue': 'Il menu: nuova partita o continua',
  'After a new game': 'Dopo una nuova partita',
  'Nothing: the game begins': 'Niente: comincia il gioco',
  'The opening scene is {name}. Edit it in the Scenes window.':
    "Lo scenario d'apertura è {name}. Lo modifichi nella finestra Scenari.",
  'No opening scene: the game starts directly.':
    "Nessuno scenario d'apertura: il gioco parte subito.",
  'Make the opening scene': "Crea lo scenario d'apertura",

  // Le missioni
  'The quest {name} has no dialogue. Write what the giver asks for.':
    'La missione {name} non ha battute. Scrivi cosa chiede chi la dà.',
  '{name} gives two quests, but only {other} is offered.':
    '{name} dà due missioni, ma ne viene offerta solo {other}.',
  'The quest {name} asks to beat {target}, who has no battle scene.':
    'La missione {name} chiede di battere {target}, che non ha uno scenario di battaglia.',
  'Nothing gives {item}, so the quest {name} cannot be finished.':
    'Nessuno dà {item}: la missione {name} non si può completare.',
  'Thank you.': 'Grazie.',
  'Who asks for what': 'Chi chiede cosa',
  'A quest has a giver, an errand and three lines: the offer, the reminder while it is open, and the thanks. The game picks the line.':
    'Una missione ha chi la dà, un incarico e tre battute: l\'offerta, il promemoria mentre è aperta e il ringraziamento. Il gioco sceglie la battuta.',
  'No quests yet.': 'Ancora nessuna missione.',
  'Given by': 'La dà',
  'At the end:': 'Alla fine:',
  'When they ask': 'Quando la chiede',
  'While you are at it': 'Nel frattempo',
  'When you bring it back': 'Quando la riporti',
  'New quest': 'Nuova missione',
  'A quest needs someone to give it. Place a character first.':
    'Una missione ha bisogno di chi la dà. Prima posa un personaggio.',
  'The errand': "L'incarico",
  'Step {n} of 3': 'Passo {n} di 3',
  'What kind of errand': 'Che tipo di incarico',
  'Who gives it': 'Chi la dà',
  'This needs two characters in the world.': 'Servono due personaggi nel mondo.',
  'Who it is about': 'Di chi si tratta',

  'Which thing': 'Quale oggetto',
  'Destination cell. The map is {cols} × {rows} cells.':
    'Casella di arrivo. La mappa è {cols} × {rows} caselle.',
  'Three lines, one per stage. Empty is allowed.':
    'Tre battute, una per fase. Si può lasciare vuoto.',
  'Nothing: a thank you': 'Niente: un grazie',
  Item: 'Oggetto',
  Coins: 'Monete',
  'What they give': 'Cosa dà',
  Back: 'Indietro',
  Next: 'Avanti',
  'Make the quest': 'Crea la missione',
  '{name} is saved in the Quests window.': 'La missione {name} è nella finestra Missioni.',
  Quests: 'Missioni',

  // La missione del villaggio iniziale
  'The old key': 'La vecchia chiave',
  'The old key is in the chest of the storeroom.':
    'La vecchia chiave è nel baule della dispensa.',
  'Bring me the key and you will be paid.': 'Portami la chiave e sarai pagato.',
  'The chest is behind the door of the west house.':
    'Il baule è dietro la porta della casa a ovest.',
  'That is the key. Here is your payment.': 'È quella giusta. Ecco il pagamento.',

  // I cinque tipi di incarico
  'Talk to somebody': 'Parla con qualcuno',
  'Find a person and speak to them, then come back and say so.':
    'Trova una persona e parlale, poi torna a dirlo.',
  'Bring something to somebody': 'Porta qualcosa a qualcuno',
  'Collect a number of things and hand them over, and they leave the bag.':
    'Raccogli un certo numero di cose e consegnale: escono dalla borsa.',
  'Find something': 'Trova qualcosa',
  'The hero only has to have it: no errand, no handing back.':
    "All'eroe basta averlo: nessun incarico, niente da riconsegnare.",
  'Reach a place': 'Raggiungi un luogo',
  'Walk to a cell of the map, then come back and tell them.':
    'Cammina fino a una casella della mappa, poi torna a dirlo.',
  'already gives a quest': 'dà già una missione',
  'Beat somebody': 'Batti qualcuno',
  'A foe with a battle scene: play the scene, then report back.':
    'Un nemico con uno scenario di battaglia: gioca lo scenario, poi torna a riferire.',

  // L'ora del mondo e il diario
  'The hour, and the journal': "L'ora, e il diario",
  // Le preferenze del programma (non del progetto)
  Preferences: 'Preferenze',
  'These belong to the editor, not to the game you are making.':
    "Riguardano l'editor, non il gioco che stai facendo.",
  'The language of the system': 'La lingua del sistema',
  English: 'Inglese',
  Italiano: 'Italiano',
  Language: 'Lingua',
  Theme: 'Tema',
  'Changing the language reopens the window.': 'Cambiando lingua, la finestra si riapre.',
  'The well-known palettes: colours only.': 'Le palette più note: solo colori.',

  // Le schede della finestra Regole
  'How the day goes by': 'Come passa la giornata',
  'No clock: always day': 'Nessun orologio: sempre giorno',
  'The clock of the machine': "L'orologio del computer",
  "The game's own clock": "L'orologio del gioco",
  'Morning 4:00 to 9:59, day 10:00 to 17:59, night 18:00 to 3:59.':
    'Mattina 4:00–9:59, giorno 10:00–17:59, notte 18:00–3:59.',
  'The hour a new game starts at': "L'ora di inizio di una nuova partita",
  'Seconds for a whole day': 'Secondi per un giorno intero',
  'Change the light with the hour': "Cambia la luce con l'ora",
  'Yes: night is darker': 'Sì: la notte è più scura',
  'No: the light never changes': 'No: la luce non cambia mai',
  'The journal': 'Il diario',
  'Yes: a page with the quests': 'Sì: una pagina con le missioni',
  'No journal': 'Nessun diario',
  'The player opens it with J: done, waiting, behind.':
    'Il giocatore lo apre con J: concluse, da chiudere, in corso.',
  Journal: 'Diario',
  'Nothing to do yet.': 'Ancora niente da fare.',
  'J: close': 'J: chiudi',
  Morning: 'Mattina',
  Day: 'Giorno',
  Night: 'Notte',
  'Not taken yet': 'Non ancora presa',
  'In progress': 'In corso',
  Ready: 'Pronta',
  Done: 'Fine',
  'Text size': 'Dimensione del testo',
  'Hello! How are you?': 'Ciao! Come va?',
  'Three of the pixel faces are drawn by the maker; the fourth, Unscii, is public domain. No file to download, and the credit is in the README.':
    'Tre dei caratteri pixel li disegna il programma; il quarto, Unscii, è di pubblico dominio. Nessun file da scaricare: il credito è nel README.',
  'Unscii, cartridge': 'Unscii, da cartuccia',
  'Pocket, thin': 'Pocket, sottile',
  'Pocket, bold': 'Pocket, grassetto',
  'Pocket, round': 'Pocket, arrotondato',
  Small: 'Piccolo',
  Large: 'Grande',
  Normal: 'Normale',
  Picture: 'Immagine',
  'A picture': "Un'immagine",
  'No picture': 'Nessuna immagine',
  'How it fills the frame': 'Come riempie il riquadro',
  'Fit inside the frame': 'Entra intera nel riquadro',
  'Fill the frame, cropping the edges': 'Riempie il riquadro, tagliando i bordi',
  'Stretch to the frame': 'Si allunga sul riquadro',
  'Import a PNG': 'Importa un PNG',
  'Imported picture': 'Immagine importata',
  'Imported {name}: {width}×{height}.': 'Importata {name}: {width}×{height}.',
  'The name, typed': 'Il nome, scritto',
  'The title of the menu': 'Il titolo del menu',
  'The scene {name} has a picture card with no picture in it.':
    'Lo scenario {name} è di tipo immagine, ma non ha nessuna immagine.',
  'The title uses a logo that is no longer in this world.':
    'Il titolo usa un logo che non esiste più in questo mondo.',
  'That picture is {width}×{height}. The limit is 4096 pixels per side.':
    'Quell\'immagine è {width}×{height}. Il limite è 4096 pixel per lato.',
  'Finish of the screen': 'Finitura dello schermo',
  'Eight colours, like a Color screen': 'Otto colori, come uno schermo Color',
  'Four greens, like a Game Boy': 'Quattro verdi, come un Game Boy',
  'Sixteen colours, like a SNES screen': 'Sedici colori, come uno schermo SNES',
  'The whole palette, like a GBA screen': 'Tutta la tavolozza, come uno schermo GBA',
  'Clean, as drawn': 'Pulita, come disegnata',
  Trainer: 'Allenatore',
  Nurse: 'Infermiera',
  Doctor: 'Dottore',
  Seller: 'Venditore',
  Slime: 'Melma',
  Moth: 'Falena',
  Lizard: 'Lucertola',
  Fish: 'Pesce',
  Bird: 'Uccello',
  Golem: 'Golem',
  'Let us battle!': 'Combattiamo!',
  'I heal your team.': 'Curo la tua squadra.',
  'Are you feeling well?': 'Ti senti bene?',
  'Take a look at my wares.': "Dai un'occhiata alla mia merce.",
  '...': '...',
  'Flap flap.': 'Flap flap.',
  'Hiss.': 'Sss.',
  'Blub.': 'Blub.',
  'Tweet.': 'Cip.',
  'The finish is applied to every frame the game draws. Eight colours keep the hues and dither the shades between them; four greens turn the picture into a Game Boy screen, sixteen into a SNES one, the whole palette into a GBA one. Clean draws the picture as it is.':
    "La finitura si applica a ogni fotogramma del gioco. Otto colori tengono le tinte e retinano le sfumature; quattro verdi trasformano l'immagine in uno schermo Game Boy, sedici in uno SNES, tutta la tavolozza in uno GBA. Pulita lascia il disegno com'è.",
  'This project already has {count} pictures, the maximum.':
    'Questo progetto ha già {count} immagini, il massimo.',
  'The hero the world drew': 'L\'eroe disegnato dal mondo',
  'The player chooses who walks in': 'Il giocatore sceglie chi entra in scena',
  'Hero builder': 'Creatore dell\'eroe',
  'A new game starts with the hero builder. The recipe is kept in the save.':
    'Una partita nuova comincia con il creatore dell\'eroe. La ricetta resta nel salvataggio.',

  Nothing: 'Niente',
  'Skin {n}': 'Carnagione {n}',
  'Colour {n}': 'Colore {n}',
  'On the body': 'Sul busto',
  'Its colour': 'Il suo colore',
  'On the legs': 'Sulle gambe',
  'Another one, at random': 'Un altro a caso',
  'Begin the story': 'Comincia la storia',
  'Who walks in this story?': 'Chi cammina in questa storia?',
  'Enter: choose · Up and down: the other rows': 'Invio: scegli · Su e giù: le altre righe',
  'Left and right: the choice · Enter: the next row':
    'Sinistra e destra: la scelta · Invio: la riga dopo',
  // La bambola: una persona fatta a strati
  'Create an item in the Bag window first.': 'Prima crea un oggetto nella finestra Borsa.',
  Body: 'Corpo',

  Bald: 'Calvo',
  Short: 'Corti',
  Long: 'Lunghi',
  'A bun': 'Uno chignon',
  'A cap': 'Un berretto',
  'Nothing at all': 'Nessun capo',
  'A shirt': 'Una camicia',
  'A tunic': 'Una tunica',
  'A robe': 'Una veste',
  'A coat': 'Un cappotto',
  Trousers: 'Pantaloni',
  Shorts: 'Pantaloncini',
  'A skirt': 'Una gonna',
  Light: 'Chiara',
  Tan: 'Olivastra',
  Brown: 'Marrone',
  Dark: 'Scura',
  Chestnut: 'Castano',
  Blond: 'Biondo',
  Grey: 'Grigio',
  Ginger: 'Rossiccio',
  Blue: 'Blu',
  Green: 'Verde',
  Red: 'Rosso',
  Purple: 'Viola',
  Orange: 'Arancione',
  Slate: 'Ardesia',
  'How this one looks': 'Come appare',
  'Built-in drawing': 'Disegno predefinito',
  'A person shaped here': 'Una persona composta qui',
  Appearance: 'Aspetto',
  'An imported sprite takes precedence. Set Sprite back to the built-in drawing to shape this person.':
    'Uno sprite importato ha la precedenza. Riporta Sprite al disegno predefinito per comporre questa persona.',
  'Three steps for each of the four directions, as in a sprite sheet.':
    'Tre passi per ognuna delle quattro direzioni, come in un foglio di sprite.',
  Skin: 'Carnagione',
  Hair: 'Capelli',
  'Hair colour': 'Colore dei capelli',
  'What covers the body': 'Cosa copre il busto',
  'What covers the legs': 'Cosa copre le gambe',
  'The colour of the garment': 'Il colore del capo',
  'The colour of the trousers': 'Il colore dei pantaloni',
  'Surprise me': 'Sorprendimi',
  'Back to the drawing': 'Torna al disegno',
  'A person is a recipe, not a file. The walk is drawn here ({cols}×{rows} pixels) and the export carries it like a sprite sheet.':
    'Una persona è una ricetta, non un file. La camminata si disegna qui ({cols}×{rows} pixel) e l\'esportazione la porta con sé come un foglio di sprite.',
  // I veicoli: quello su cui sale l'eroe, e quello che cambia
  'Horse': 'Cavallo',
  'Boat': 'Barca',
  Scooter: 'Monopattino',
  'E-bike': 'E-bike',
  'Somebody left this here for you.': 'Qualcuno ha lasciato questo qui per te.',
  'Ten coins, and no note.': 'Dieci monete, e nessun biglietto.',
  'The hero can ride this': 'L\'eroe può cavalcare questo',
  'Off: this one only talks.': 'No: questo parla e basta.',
  'Speed while riding': 'Velocità quando lo usi',
  'It floats: water stops nothing': "Galleggia: l'acqua non ferma nulla",
  'While riding, the water rules do not apply.': "Mentre lo usi, le regole dell'acqua non valgono.",
  'It moves faster. The water rules still apply.':
    "Va più veloce. Le regole dell'acqua valgono ancora.",
  'You climb on.': 'Sali.',
  'You climb aboard.': 'Sali a bordo.',
  'Want to get on?': 'Vuoi salire?',
  'You get off.': 'Scendi.',
  'There is no room to get off here.': "Qui non c'è spazio per scendere.",
  '{name} can be ridden and also holds an item. The action key mounts, so the item never comes out.':
    '{name} si può cavalcare e tiene anche un oggetto. Il tasto azione fa salire, quindi l\'oggetto non esce mai.',
  '{name} floats, but this world has no water.': '{name} galleggia, ma in questo mondo non c\'è acqua.',
  '{name} is a vehicle, and vehicles do not talk: remove its lines and its conversation.':
    '{name} è un veicolo e i veicoli non parlano: togli le sue battute e la conversazione.',
  '{name} goes in the water but does not float, so it would sink.':
    '{name} va in acqua ma non galleggia, quindi affonderebbe.',
  '{name} is not a vehicle, so nobody can ride it: remove the ride.':
    '{name} non è un veicolo, quindi nessuno può cavalcarlo: togli la cavalcatura.',
  '{name} belongs in the water, and it is standing somewhere else.':
    '{name} va posato in acqua, e invece è da un\'altra parte.',
  '{name} belongs on a wall of a building, and it is hanging somewhere else.':
    '{name} va posato su una parete di un edificio, e invece è appeso da un\'altra parte.',
  '{name} belongs on land, and it is standing somewhere else.':
    '{name} va posato sul terreno, e invece è da un\'altra parte.',
  '{name} belongs in the water.': '{name} va posato in acqua.',
  '{name} belongs on a wall of a building.': '{name} va posato su una parete di un edificio.',
  '{name} belongs on land.': '{name} va posato sul terreno.',

  // Quando una cosa è sulla mappa, e quando non c'è ancora
  'Appears when': 'Compare quando',
  '{name} can only walk in the water, and it is standing on dry land.':
    '{name} può stare solo nell\'acqua, e invece è sulla terraferma.',
  '{name} can only walk on land, and it is standing on water.':
    '{name} può stare solo sulla terraferma, e invece è sull\'acqua.',
  '{name} never moves, so nobody can ride it anywhere.':
    '{name} non si muove, quindi non porta da nessuna parte.',
  'The hero is set to never move: the player could not take a step.':
    "L'eroe è impostato su «non si muove mai»: il giocatore non potrebbe fare un passo.",
  'The hero can only walk in the water, and the water rule stops anybody from entering it.':
    'L\'eroe può camminare solo nell\'acqua, e la regola dell\'acqua non lascia entrare nessuno.',
  'The hero cannot walk on water, so the rule for water has nothing to work on.':
    "L'eroe non può camminare sull'acqua, quindi la regola dell'acqua non ha nulla su cui agire.",
  'This one needs water under it.': "Questo ha bisogno dell'acqua sotto.",

  // Il primo pannello: tre risposte e si comincia
  'Start a world': 'Comincia un mondo',
  'New project…': 'Nuovo progetto…',
  'Open the lazy village': 'Apri il villaggio dei pigri',
  '{name}: a world to fill.': '{name}: un mondo da riempire.',
  'The lazy village is open.': 'Il villaggio dei pigri è aperto.',
  Classic: 'Classico',
  'The first scene': 'Il primo scenario',
  'The project is empty. Choose the size of the first scene: every setting can be changed later.':
    'Il progetto è vuoto. Scegli la dimensione del primo scenario: ogni impostazione si può cambiare dopo.',
  'This replaces the open project. Save what you want to keep before going on.':
    'Questo sostituisce il progetto aperto. Salva quello che vuoi tenere prima di andare avanti.',
  'A top-down role playing game maker in the style of the Game Boy Color.':
    'Un creatore di giochi di ruolo dall\'alto, nello stile del Game Boy Color.',
  'The game starts with a menu: new game, and continue':
    'Il gioco comincia da un menu: nuova partita e continua',
  '+ New scene': '+ Nuovo scenario',
  'Which scene': 'In quale scenario',
  'The scene it stands in': 'Lo scenario in cui si trova',
  '{name} is a new scene: paint it, then a door to reach it.':
    '{name} è un nuovo scenario: dipingilo, poi aggiungi una porta che ci porti.',
  'The village': 'Il villaggio',
  'A demo project that comes with the app: a mage, an errand and a chest.':
    'Un progetto di prova incluso nel programma: una maga, un incarico e un baule.',
  Start: 'Comincia',
  'Until then it is not on the map: it cannot be seen, walked into or talked to.':
    'Fino ad allora non è sulla mappa: non si vede, non blocca il passo e non ci si parla.',
  'Always on the map. Give it a condition to hide it until the story says so.':
    'Sempre sulla mappa. Dagli una condizione per nasconderlo finché la storia non lo richiede.',

  // La musica: brani, tracce, e il tempo di ognuna
  'Music': 'Musica',
  'Songs': 'Brani',
  'Song': 'Brano',
  'Song {n}': 'Brano {n}',
  'Song name': 'Nome del brano',
  'New song': 'Nuovo brano',
  'Copy': 'Copia',
  'Delete': 'Elimina',
  'This one starts with a new game': 'Questo comincia con una partita nuova',
  'Speed': 'Velocità',
  Loop: 'Loop',
  'Round and round': 'Continuo',
  'Once, then stop': 'Una volta sola',
  'Tap': 'Batti',
  'Tap the speed four times': 'Tappa il BPM quattro volte',
  '{bpm} beats a minute, one row is {row} seconds. {seconds} seconds long.':
    '{bpm} BPM, una riga dura {row} secondi. Il brano dura {seconds} secondi.',
  'Medium': 'Supporto',
  'No songs yet. Make one: a melody, a drum line, or both.':
    'Ancora nessun brano. Creane uno: una melodia, una batteria o entrambe.',
  '{seconds} seconds': '{seconds} secondi',
  'Hear it': 'Ascoltalo',
  'Stop': 'Ferma',
  'Download a wave file': 'Scarica un file WAV',
  'Note length: {rows}': 'Lunghezza della nota: {rows}',
  'Shorter notes': 'Note più corte',
  'Longer notes': 'Note più lunghe',
  'Writing the file…': 'Sto scrivendo il file…',
  'That did not work': 'Non ha funzionato',
  '{name} again': '{name} di nuovo',

  // La traccia che ha il cursore
  'Channel {n} of 4': 'Channel {n} di 4',
  'This channel is': 'Questo canale è',
  'Melody': 'Melody',
  'Drums': 'Drums',
  'Silent': 'Silent',
  'Pulse': 'Pulse',
  'Triangle': 'Triangle',
  'Saw': 'Saw',
  'Sine': 'Sine',
  'Noise': 'Noise',
  'Instrument': 'Instrument',
  'Wave': 'Wave',
  'Key of the scale': 'Tonalità',
  'Scale': 'Scale',
  Signature: 'Signature',
  'Volume': 'Volume',
  'Volume, from 0 to 15': 'Volume, da 0 a 15',
  'Effects of this channel': 'Effetti di questo canale',
  'Tone': 'Tono',
  'Movement': 'Movimento',
  'Echo': 'Eco',
  'Pattern {n}': 'Pattern {n}',
  'Bars in this pattern': 'Bar in questo pattern',
  'Copy the pattern': 'Copia il pattern',
  'Paste it here': 'Incolla qui',
  'Copied from channel {n}.': 'Copiato dal canale {n}.',
  'Bars: {n}': 'Bar: {n}',
  'Drag to make this pattern longer or shorter':
    'Trascina per allungare o accorciare questo pattern',
  'The pattern starts here: the strip begins where the one before it ends.':
    'Il pattern começa qui: la striscia parte da dove finisce quello precedente.',
  'The strip over the grid is the pattern: drag its right end to make it longer.':
    'La striscia sopra la griglia è il pattern: trascina la sua estremità destra per allungarla.',
  'Remove the pattern': 'Rimuovi il pattern',
  'Another pattern for this channel': "Un altro pattern per questo channel",
  'Eight drums': 'Eight drums',
  'Fit': 'Inquadra',
  'Show the notes of this channel': 'Mostra le note di questo canale',
  'An octave lower': "Un'ottava sotto",
  'An octave higher': "Un'ottava sopra",
  'Click a cell to write; drag to the right to make it longer; click it again to take it away. Arrows move, Enter writes, Page Up and Down change channel.':
    'Clicca una casella per scrivere; trascina a destra per allungare la nota; clicca di nuovo per toglierla. Le frecce spostano, Invio scrive, Pagina su e Pagina giù cambiano canale.',
  'The grid dims the notes outside the scale, and a click outside lands on the nearest one.':
    'La griglia attenua le note fuori scala; un clic fuori cade su quella più vicina.',
  'This note is outside the scale: a click there would land on {name}.':
    'Questa nota è fuori scala: un clic qui cadrebbe su {name}.',
  '1 note': '1 nota',
  '{count} notes': '{count} note',
  'No notes': 'Nessuna nota',

  // Le scale
  'All twelve notes': 'Tutte e dodici le note',
  'Major': 'Maggiore',
  'Minor': 'Minore',
  'Harmonic minor': 'Minore armonica',
  'Dorian': 'Dorica',
  'Phrygian': 'Frigia',
  'Lydian': 'Lidia',
  'Mixolydian': 'Misolidia',
  'Locrian': 'Locria',
  'Major pentatonic': 'Pentatonica maggiore',
  'Minor pentatonic': 'Pentatonica minore',
  'Blues': 'Blues',

  // I tamburi
  'Kick': 'Cassa',
  'Snare': 'Rullante',
  'Closed hat': 'Hi-hat chiuso',
  'Open hat': 'Hi-hat aperto',
  'Tom': 'Tom',
  Clap: 'Battimani',
  'Shaker': 'Shaker',
  'Crash': 'Crash',

  // Gli effetti
  Off: 'Nessuno',
  'Warm': 'Caldo',
  'Bright': 'Brillante',
  'Thin': 'Sottile',
  'Vibrato': 'Vibrato',
  'Tremolo': 'Tremolo',
  Chorus: 'Chorus',
  'A little': "Un po'",
  'A lot': 'Molto',
  Drive: 'Distorsione',
  Crush: 'Sgranatura',
  'Tape': 'Nastro',
  'Radio': 'Radio',
  'Vinyl': 'Vinile',

  // La musica di uno scenario, e il brano che apre una partita
  'The music plays on': 'La musica continua',
  'Music of the scene': 'Musica dello scenario',
  'Browse': 'Sfoglia',
  'Hear the songs before choosing one': 'Ascolta i brani prima di sceglierne uno',
  'Which song does this scene bring in?': 'Quale brano accompagna questo scenario?',
  'A scene with no song of its own keeps the one playing. That is how music continues from one scene to the next.':
    "Uno scenario senza un brano proprio lascia suonare quello già in corso. È così che la musica continua da uno scenario all'altro.",
  'Let the music play on': 'Lascia suonare la musica',
  'Which song does a new game start with?': 'Con quale brano comincia una partita nuova?',
  'The scene music overrides it, and a scene without music keeps it playing.':
    'La musica dello scenario ha la precedenza; uno scenario senza musica lascia suonare questa.',
  'Which song?': 'Quale brano?',
  'Choose': 'Scegli',
  'This world has no songs yet: the music window makes the first one.':
    'Questo mondo non ha ancora brani: il primo lo fa la finestra Musica.',
  'Four tracks, and each one keeps its own time: a melody of pulses, a drum line, a walking bass, a track left silent. Write a pattern, hear it, keep it in the world.':
    "Quattro tracce, e ognuna tiene il suo tempo: una melodia di onde quadre, una batteria, un basso che cammina, una traccia lasciata muta. Scrivi una frase, ascoltala, tienila nel mondo.",
  'Music in the game': 'Musica nel gioco',
  'Silent: no music': 'Silenzio: niente musica',
  'Music: the songs of the world': 'Musica: i brani del mondo',
  'Nothing in particular': 'Nessuno in particolare',
  'The song a new game starts with': 'Il brano con cui comincia una partita nuova',
  'Open the music window': 'Apri la finestra Musica',
  'A song is four channels, as many as a handheld had: two pulse, one triangle, one noise. Write it in the music window, then let the world play it, or a scene with a step.':
    'Un brano ha quattro canali, come una console portatile: due a onda quadra, uno a triangolo e uno di rumore. Si scrive nella finestra Musica; poi lo suona il mondo, o uno scenario con un passo.',
  'This world has no songs yet. The music window makes the first one.':
    'Questo mondo non ha ancora brani. Il primo lo fa la finestra Musica.',
  'Change the music': 'Cambia la musica',
  'Which song': 'Quale brano',
  'Silence': 'Silenzio',
  'There are no songs yet: the music window makes the first one.':
    "Non c'è ancora nessun brano: il primo lo fa la finestra Musica.",

  // La storia: variabili, scelte e conversazioni
  'The flag {name} is never read, so nothing depends on it.':
    'La variabile {name} non viene mai letta: nulla dipende da lei.',
  '{first} and {second} stand in the same cell, {cell}.':
    '{first} e {second} occupano la stessa casella, {cell}.',
  'The hero is always on the map: a condition on the hero does nothing.':
    "L'eroe è sempre sulla mappa: una condizione sull'eroe non serve a nulla.",
  'The flag {name} is never set, so it keeps its starting value.':
    'La variabile {name} non viene mai impostata: resta al valore iniziale.',
  'The flag {name} is asked for a number, and it holds yes or no.':
    'Alla variabile {name} viene chiesto un numero, ma contiene sì o no.',
  '{name} has a node nobody jumps to: {node}.':
    '{name} ha un nodo a cui nessuno salta: {node}.',
  'A favour from the mage': 'Un favore dalla maga',
  "The mage's favour": 'Il favore della maga',
  'Do you read the sky?': 'Sai leggere il cielo?',
  'A little.': "Un po'.",
  'Not at all.': 'Per niente.',
  'Thank you again.': 'Grazie ancora.',
  'Then take this. You will want it tonight.': 'Allora prendi questa. Ti servirà stanotte.',
  'Keep it for the dark, not for the rain.': 'Tienila per il buio, non per la pioggia.',

  // La finestra della conversazione: nodi, risposte, condizioni, effetti
  'The conversation': 'La conversazione',
  'Write the conversation': 'Scrivi la conversazione',
  'The conversation takes over: the lines above are not read while it exists.':
    'La conversazione ha la precedenza: le battute qui sopra non vengono lette finché esiste.',
  Nobody: 'Nessuno',
  'A link': 'Un passaggio',
  'What {name} says': 'Cosa dice {name}',
  'Nobody is selected. Close this window and pick a character.':
    "Non c'è nessuno selezionato. Chiudi questa finestra e scegli un personaggio.",
  'This conversation has no nodes yet.': 'Questa conversazione non ha ancora nodi.',
  'A list of lines is enough for most people. A conversation is for those who ask something and remember the answer.':
    'Un elenco di battute basta per quasi tutti. Una conversazione serve a chi chiede qualcosa e ricorda la risposta.',
  'Another node': 'Un altro nodo',
  'One sentence.': 'Una frase.',
  'Remove this line': 'Rimuovi questa battuta',
  'One more line': "Un'altra battuta",
  'That is all': 'Tutto qui',
  'Goes to': 'Porta a',
  'Then it goes to': 'Poi va a',
  'With no answers and no next node, the conversation ends here.':
    'Senza risposte e senza un nodo successivo, la conversazione finisce qui.',
  'What can be answered': 'Cosa si può rispondere',
  'One more answer': "Un'altra risposta",
  'An answer is a fork: the player picks it and the story changes. Three at most: the box holds no more.':
    'Una risposta è un bivio: il giocatore la sceglie e la storia cambia. Al massimo tre: il riquadro non ne tiene altre.',
  'Delete this node': 'Elimina questo nodo',
  'What the player answers': 'Cosa risponde il giocatore',
  'Remove this answer': 'Rimuovi questa risposta',
  'The conversation ends': 'La conversazione finisce',
  'Only once': 'Solo una volta',
  'Offered when': 'Si offre quando',
  'Nothing to check means always offered.': "Se non c'è nulla da controllare, è sempre offerta.",
  'What it changes': 'Cosa cambia',
  'Nothing to ask yet: a flag or an errand is made in the Rules window.':
    "Non c'è ancora nulla da chiedere: una variabile o una missione si creano nella finestra Regole.",
  'One more condition': "Un'altra condizione",
  'All of them': 'Tutte',
  'Any of them': 'Almeno una',
  'All or any': 'Tutte o una',
  is: 'è',
  'is not': 'non è',
  'at least': 'almeno',
  'at most': 'al massimo',
  'Remove this condition': 'Rimuovi questa condizione',

  // Come sta una missione, e come una condizione la dice a parole
  started: 'avviata',
  'ready to be closed': 'pronta da chiudere',
  done: 'conclusa',
  'not offered yet': 'non ancora offerta',
  '{name} is {state}': '{name} è {state}',
  '{name} is {value}': '{name} è {value}',
  '{name} is not {value}': '{name} non è {value}',
  '{name} is at least {value}': '{name} è almeno {value}',
  '{name} is at most {value}': '{name} è al massimo {value}',
  or: 'oppure',
  and: 'e',
  'Only when: {words}': 'Solo quando: {words}',
  'It gives what it holds once, at the first touch. Nothing else changes.':
    "Dà quello che contiene una volta sola, al primo tocco. Nient'altro cambia.",
  'Holds {name}': 'Contiene {name}',
  'A prop of the scene': 'Un oggetto dello scenario',
  'Sets a flag': 'Imposta una variabile',
  'Gives an item': 'Dà un oggetto',
  'Takes an item': 'Toglie un oggetto',
  'Moves a quest': 'Fa avanzare una missione',
  'Plays a scene': 'Fa partire uno scenario',
  'Adds money': 'Aggiunge monete',
  'One more effect': 'Un altro effetto',
  'Nothing to change yet: make a flag, an item or a quest first.':
    "Non c'è ancora nulla da cambiare: prima crea una variabile, un oggetto o una missione.",
  'An answer can also change nothing at all.': 'Una risposta può anche non cambiare nulla.',
  'Remove this effect': 'Rimuovi questo effetto',
  becomes: 'diventa',
  adds: 'aggiunge',
  'is cleared': 'si azzera',
  'starts it': 'la fa partire',
  'moves it on': 'la fa avanzare',
  'closes it': 'la chiude',

  // Le variabili, nella scheda delle regole
  'A number': 'Un numero',
  'A word': 'Una parola',
  'Yes or no': 'Sì o no',
  Yes: 'Sì',
  No: 'No',
  'Remove this flag': 'Rimuovi questa variabile',
  Holds: 'Tiene',
  'Starts as': 'Parte da',
  'A flag is one thing the game remembers: a door that was opened, a purse that was filled, a name that was learned. Write the questions in the conversation of whoever asks them.':
    'Una variabile è un valore che il gioco ricorda: una porta aperta, una borsa riempita, un nome imparato. Le domande si scrivono nella conversazione di chi le pone.',
  'Add a flag': 'Aggiungi una variabile',
  'No flags yet. A world without flags remembers nothing.':
    'Ancora nessuna variabile. Un mondo senza variabili non ricorda nulla.',
  'Flag {n}': 'Variabile {n}',

  // La mappa delle storie
  'On its own': 'Per conto suo',
  yes: 'sì',
  no: 'no',
  '{n} nodes': '{n} nodi',
  'Talks without a conversation': 'Parla senza conversazione',
  '{n} answers': '{n} risposte',
  'Says what it has to say': 'Dice quello che ha da dire',
  clears: 'azzera',
  'Yes or no, starts as {value}': 'Sì o no, parte da {value}',
  'A number, starts at {value}': 'Un numero, parte da {value}',
  'A word, starts as "{value}"': 'Una parola, parte da «{value}»',
  'Asked by {name}': 'Chiesta da {name}',
  'An errand': 'Un incarico',
  about: 'riguarda',
  '{n} steps': '{n} passi',
  'offers it': 'lo offre',

  // La finestra dei filoni
  'The threads of the story': 'I filoni della storia',
  Story: 'Storia',
  'The map': 'La mappa',
  Cutscenes: 'Cutscene',
  'Back to the scene': 'Torna allo scenario',
  'Only what changes something': 'Solo quello che cambia qualcosa',
  'Fit the picture': 'Inquadra tutto',
  'Back to seeing everything': 'Torna a vedere tutto',
  Untitled: 'Senza titolo',
  'Nothing: this one only moves the story along.': 'Niente: questo fa solo proseguire la storia.',
  'The errand itself: its reward and its three speeches are on the ground, not here.':
    "L'incarico stesso: il premio e le sue tre battute stanno sulla mappa, non qui.",
  'Who reads it': 'Chi lo legge',
  'Nobody yet: what depends on it is still to be written.':
    'Ancora nessuno: quello che ne dipende è da scrivere.',
  'this same card': 'questa stessa scheda',
  'The thread': 'Il filone',
  'Open where it is written': 'Apri dove è scritto',
  'There are no flags to try.': 'Non ci sono variabili da provare.',
  'The threads': 'I filoni',
  'the story goes on': 'la storia va avanti',
  'it writes something': 'scrive qualcosa',
  'it asks about something': 'chiede qualcosa',
  'A thread is a plot line: a name and a colour. Cards take the colour of their thread; a card without one is grey.':
    'Un filone è una linea della storia: un nome e un colore. Le schede prendono il colore del loro filone; una scheda senza filone è grigia.',
  'Remove this thread': 'Rimuovi questo filone',
  'Add a thread': 'Aggiungi un filone',
  'Thread {n}': 'Filone {n}',
  'Pick a card to see what it changes, and to put it in a thread.':
    'Scegli una scheda per vedere cosa cambia e per metterla in un filone.',
  Amber: 'Ambra',
  Sky: 'Cielo',
  Moss: 'Muschio',
  Lemon: 'Limone',
  Rose: 'Rosa',
  Clay: 'Terra',
  Violet: 'Violetta',
  Teal: 'Verde acqua',
  Olive: 'Oliva',

  // Le schede della finestra Regole, e i nomi delle meccaniche di combattimento
  Combat: 'Combattimento',
  Time: 'Tempo',
  Text: 'Testi',
  'Nobody fights. The game is walking, reading and looking around.':
    'Nessuno combatte. Il gioco è camminare, leggere e guardarsi intorno.',
  'The hero never takes damage.':
    'L\'eroe non subisce mai danni.',
  'No battle scene, no hearts, no foe.':
    'Nessuno scenario di battaglia, nessun cuore, nessun nemico.',
  'One creature against one, turn by turn: four moves each, a type that hurts more than another, and a weakened foe that can be caught instead of beaten.':
    'Una creatura contro una, turno dopo turno: quattro mosse a testa, un tipo che fa più male di un altro e un nemico indebolito che si può catturare invece di battere.',
  'Pokemon Oro / Argento / Cristallo — Game Boy Color, 1999':
    'Pokémon Oro / Argento / Cristallo — Game Boy Color, 1999',
  'You pick a move, your creature uses it, the foe answers.':
    'Scegli una mossa, la tua creatura la usa, il nemico risponde.',
  'A move of the right type against the foe hits harder: the list matters more than the level.':
    'Una mossa del tipo giusto contro quel nemico colpisce più forte: l\'elenco conta più del livello.',
  'Bars show the hit points. When one is low the foe can be caught, and the fight ends without a winner.':
    'Le barre mostrano i punti vita. Quando una è bassa il nemico si può catturare, e lo scontro finisce senza vincitore.',
  'Action on the map, two items on two keys':
    'Azione sulla mappa, due oggetti su due tasti',
  'The fight happens where the hero walks: position, a shield that turns a blow away, and two items on two keys, one of which a given foe cannot stand.':
    'Lo scontro avviene dove cammina l\'eroe: la posizione, uno scudo che devia un colpo e due oggetti su due tasti, uno dei quali un certo nemico non sopporta.',
  'The Legend of Zelda: Link\'s Awakening — Game Boy, 1993':
    'The Legend of Zelda: Link\'s Awakening — Game Boy, 1993',
  'No transition: the enemy walks the same map as the hero.':
    'Nessuna transizione: il nemico cammina sulla stessa mappa dell\'eroe.',
  'Two buttons hold two items; a foe that is immune to one needs the other.':
    'Due pulsanti tengono due oggetti; un nemico immune a uno ha bisogno dell\'altro.',
  'The shield stops a blow; a swing leaves the hero open for a moment.':
    'Lo scudo ferma un colpo; un fendente lascia l\'eroe scoperto per un istante.',
  'There is no enemy: the clock and the fatigue are the challenge, and the day ends when the hero is spent.':
    "Non c'è nessun nemico: la sfida sono l'orologio e la fatica, e la giornata finisce quando l'eroe è esausto.",
  'Harvest Moon GBC 2 — Game Boy Color, 1999':
    'Harvest Moon GBC 2 — Game Boy Color, 1999',
  'Every job costs stamina, and a night of sleep gives it back.':
    'Ogni lavoro fa salire la stanchezza, e una notte di sonno la azzera.',
  'The day has hours, the week has days, the year has seasons.':
    'La giornata ha ore, la settimana ha giorni, l\'anno ha stagioni.',
  'Working past the last of the stamina sends the hero to bed, not to a game over.':
    'Lavorare oltre il limite della stanchezza manda l\'eroe a letto, non al game over.',
  'Nine slots on a grid':
    'Nove posti su una griglia',
  'Nine fighters on a 3 by 3 grid: the row decides who can strike, and the place on the grid decides which elements combine.':
    'Nove combattenti su una griglia 3 per 3: la fila decide chi può colpire, e il posto sulla griglia decide quali elementi si combinano.',
  'Lufia: The Legend Returns — Game Boy Color, 2001':
    'Lufia: The Legend Returns — Game Boy Color, 2001',
  'The front row hits with steel, the back row with magic.':
    'La fila davanti colpisce con l\'acciaio, quella dietro con la magia.',
  'Two elements standing side by side unlock a combined spell.':
    'Due elementi affiancati sbloccano una magia combinata.',
  'A fallen fighter leaves a hole, and the others have to cover it.':
    'Un combattente caduto lascia un buco, e gli altri devono coprirlo.',
  'A 3 by 3 grid':
    'Una griglia 3 per 3',
  'One shared time bar':
    'Una barra del tempo condivisa',
  'Turn by turn, but the turn is a bar: everyone travels along it, and a well timed hit takes away what the foe was about to do.':
    'Turno dopo turno, ma il turno è una barra: tutti la percorrono, e un colpo ben piazzato toglie al nemico quello che stava per fare.',
  'Grandia: Parallel Trippers — Game Boy Color, 2000':
    'Grandia: Parallel Trippers — Game Boy Color, 2000',
  'Each fighter is a token on the same bar; the first token to reach the end acts.':
    'Ogni combattente è un segnalino sulla stessa barra; agisce il primo che arriva in fondo.',
  'A hit landed while a foe is charging cancels its move.':
    'Un colpo messo a segno mentre il nemico carica annulla la sua mossa.',
  'A heavy move lands further back on the bar, and the next turn comes later.':
    'Una mossa pesante ricade più indietro sulla barra, e il turno dopo arriva più tardi.',
  'A shared bar':
    'Una barra condivisa',
  'Attacks that interrupt':
    'Attacchi che interrompono',
  'A delay after a heavy move':
    'Un ritardo dopo una mossa pesante',
  'A cursor, one press':
    'Un cursore, una pressione',
  'A first person bar slides across the foe: one press at the right moment, and how close to the middle decides the damage.':
    'Una barra in prima persona scorre sul nemico: una pressione al momento giusto, e quanto è vicina al centro decide il danno.',
  'Resident Evil Gaiden — Game Boy Color, 2001':
    'Resident Evil Gaiden — Game Boy Color, 2001',
  'Touching a foe on the map opens a first person view.':
    'Toccare un nemico sulla mappa apre una vista in prima persona.',
  'A cursor crosses the foe: press when it is on the target.':
    'Un cursore attraversa il nemico: premi quando è sul bersaglio.',
  'The closer to the middle the harder the hit; pressing at the wrong time costs the turn.':
    'Più vicino al centro, più forte il colpo; premere al momento sbagliato costa il turno.',
  'From {col},{row} of {scene}': 'Da {col},{row} di {scene}',
  'A path leaves the picture at the edge of the scene. This cell is inside it.': 'Un sentiero esce dal bordo dello scenario. Questa casella è all\'interno.',
  'It comes out at the opposite border, at the same distance along it, facing back into the scene.': 'Esce dal bordo opposto, alla stessa distanza lungo il bordo, guardando dentro lo scenario.',
  'Comes out at {col},{row} of {scene}, facing {direction}.': 'Esce a {col},{row} di {scene}, guardando {direction}.',
  'It opens into the scene {name}.': 'Si apre nello scenario {name}.',
  'A ship has an inside of its own. This way in opens onto the scene it stands in.': 'Una nave ha un interno suo. Questa entrata dà sullo scenario in cui si trova.',
  'A ship needs a scene to open into: its inside.': 'Una nave ha bisogno di uno scenario in cui aprirsi: il suo interno.',
  'The path {id} does not leave from the edge of the scene.': 'Il sentiero {id} non esce dal bordo dello scenario.',
  'The ship {id} opens onto the scene it stands in. A ship has an inside of its own.': 'La nave {id} si apre sullo scenario in cui si trova. Una nave ha un interno suo.',
}
