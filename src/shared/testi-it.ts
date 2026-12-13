// Le traduzioni italiane.
//
// La chiave è la frase inglese che trovi nel codice: se una frase manca qui,
// resta in inglese (e il test lo dice subito). L'ordine segue l'app: prima le
// voci di menu, poi il pannello, poi il resto.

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
  'Could not save: {reason}': 'Non sono riuscito a salvare: {reason}',
  'Could not save the game: {reason}': 'Non sono riuscito a salvare il gioco: {reason}',
  'Could not read the file: {reason}': 'Non sono riuscito a leggere il file: {reason}',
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
  Paint: 'Dipingi',
  Tools: 'Strumenti',
  Brush: 'Pennello',
  Fill: 'Riempi',
  'Brush (B)': 'Pennello (B)',
  'Fill an area (G)': 'Riempi un\'area (G)',
  Characters: 'Personaggi',
  'Drag to paint': 'Trascina per dipingere',
  'Right click to erase': 'Tasto destro per cancellare',
  'Wheel to zoom': 'Rotella per lo zoom',
  'Drag a character to move it': 'Trascina un personaggio per spostarlo',

  // La scheda di destra
  'Nothing selected.': 'Niente selezionato.',
  'Pick a ground on the left and drag on the map.':
    'Scegli un terreno a sinistra e trascina sulla mappa.',
  'Pick a character and click the map.': 'Scegli un personaggio e clicca la mappa.',
  'Press Play to test. There is no save button: the project saves itself.':
    'Premi Gioca per provare. Non serve salvare: il progetto si salva da solo.',
  'Start over': 'Ricomincia da zero',
  'Starter village': 'Il villaggio iniziale',
  'This is the character you walk around with.': 'È il personaggio con cui cammini.',
  'What they say': 'Cosa dice',
  'One sentence per line.': 'Una frase per riga.',
  'One sentence per line, at most {max}.': 'Una frase per riga, al massimo {max}.',
  'Remove from the world': 'Toglilo dal mondo',
  'Show what a player could still reach': 'Mostra cosa può ancora raggiungere il giocatore',
  'Pretend these flags hold': 'Fingi che queste bandiere valgano',
  'Pretend these errands are': 'Fingi che queste missioni siano',
  'M, F or N: the shoulders, the hips, or neither. Nothing else changes.':
    'M, F o N: le spalle, i fianchi, o nessuno dei due. Non cambia altro.',
  Duplicate: 'Duplica',
  'Four steps': 'Quattro passi',
  Character: 'Personaggio',
  'New character': 'Nuovo personaggio',
  'Who is here': "Chi c'è",
  'The look': 'Aspetto',
  'The cell': 'La casella',
  'Nobody in this scene yet.': "In questa scena non c'è ancora nessuno.",
  'Somebody new stands beside the hero, and you move them afterwards.':
    "Chi arriva si mette accanto all'eroe, e poi lo sposti tu.",
  'A doll is drawn by the maker: nothing to import, nothing to keep in step.':
    'La bambola la disegna il programma: niente da importare, niente da tenere allineato.',
  'Standing at {col}, {row} in {scene}.': 'Si trova a {col}, {row} in {scene}.',
  'Put it beside the hero': "Mettilo accanto all'eroe",
  'Close this window and drag it on the map to put it anywhere else. It is already in the scene.':
    "Chiudi questa finestra e trascinalo sulla mappa per metterlo altrove. Nella scena c'è già.",
  'Same look and the same talk, to change here.':
    'Stesso aspetto e stessa conversazione, da ritoccare qui.',
  'New empty world. Undo restores the previous one.':
    'Mondo vuoto nuovo. Annulla riporta quello di prima.',
  'The starter village is back.': 'Il villaggio iniziale è tornato.',
  'Project loaded: {name}': 'Progetto caricato: {name}',
  'That file does not look like a project.': 'Quel file non sembra un progetto.',

  // Barra di stato e salvataggio
  '{cols}×{rows} tiles · {painted} painted · {characters} characters · portals {portals} · cutscenes {scenes}':
    '{cols}×{rows} caselle · {painted} dipinte · {characters} personaggi · portali {portals} · cutscene {scenes}',
  'Saving…': 'Sto salvando…',
  Saved: 'Salvato',
  'Could not save': 'Non riesco a salvare',
  'Work in progress restored': 'Lavoro in corso recuperato',

  // Modalità Gioca
  'Arrows, WASD or a controller': 'Frecce, WASD o il controller',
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
  Flowers: 'Fiori',
  Roof: 'Tetto',
  Bridge: 'Ponte',
  Bush: 'Cespuglio',
  Rock: 'Sasso',

  // I personaggi
  Hero: 'Eroe',
  Farmer: 'Contadino',
  Mage: 'Maga',
  Cat: 'Gatto',
  Sign: 'Cartello',
  Chest: 'Tesoro',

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

  // Il mondo, le stanze, le transizioni
  World: 'Mondo',
  'Map size': 'Dimensione della mappa',
  Resize: 'Ridimensiona',
  Columns: 'Colonne',
  Rows: 'Righe',
  Transitions: 'Transizioni',
  'Default transition': 'Transizione predefinita',
  'A portal or a scene can set its own. This is the default.':
    'Un portale o una scena possono sceglierla. Questa è quella predefinita.',
  Rooms: 'Stanze',
  'Add a room': 'Aggiungi una stanza',
  'Drag on the map to draw a room, and click one to change it. A room is where the camera stops.':
    'Trascina sulla mappa per disegnare una stanza, e cliccane una per cambiarla. Una stanza è il punto in cui la telecamera si ferma.',
  'Show it': 'Mostrala',
  'A map holds forty rooms.':
    'Una mappa tiene quaranta stanze.',
  'Room {n}': 'Stanza {n}',
  Name: 'Nome',
  Remove: 'Rimuovi',
  'The world is now {cols}×{rows} tiles.': 'Adesso il mondo è {cols}×{rows} caselle.',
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
  Width: 'Larghezza',
  Height: 'Altezza',
  Up: 'Su',
  Down: 'Giù',
  Left: 'Sinistra',
  Right: 'Destra',
  'Looks towards': 'Guarda verso',
  'You come out looking': 'Esci guardando',
  'From {from} to {to}.': 'Da {from} a {to}.',
  'Arrives in the room: {name}': 'Arriva nella stanza: {name}',
  'Arrives in the open world.': 'Arriva allo scoperto.',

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
  'The bus rattles on to the next stop.': "L'autobus sferraglia fino alla fermata dopo.",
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
  'The zones of this scene': 'Le zone di questa scena',
  'No zone yet.': 'Ancora nessuna zona.',
  'Drag on the map to mark one: its name comes up when the hero walks in.':
    "Trascina sulla mappa per segnarne una: il suo nome compare quando l'eroe ci entra.",
  'Click a zone to name it, and drag on the map to mark another one.':
    'Clicca una zona per darle un nome, e trascina sulla mappa per segnarne un\'altra.',
  '{count} zones is the most a scene holds.': 'Una scena arriva a {count} zone.',
  '{cols}×{rows} cells from {col},{row}': '{cols}×{rows} caselle da {col},{row}',
  '{cols}×{rows} cells from {col},{row}.': '{cols}×{rows} caselle da {col},{row}.',
  'The colour on the map': 'Il colore sulla mappa',
  'All the zones': 'Tutte le zone',
  'Remove this zone': 'Togli questa zona',
  Zones: 'Zone',
  'The name on screen': 'Il nome a schermo',
  'Not shown': 'Non mostrato',
  'Shown at the top of the screen': 'Mostrato in alto sullo schermo',
  'Seconds on screen': 'Secondi a schermo',
  'The zones are drawn with the Zone tool, in the Scene view.':
    'Le zone si disegnano con lo strumento Zona, nella vista Scena.',
  '{second} covers the same cells as {first}, so it never comes up.':
    '{second} copre le stesse caselle di {first}, quindi non compare mai.',
  'The name of the zone is on, and no zone has been marked on the map.':
    'Il nome della zona è attivo, e sulla mappa non è segnata nessuna zona.',
  'The village green': 'Il prato del villaggio',
  'The pond': 'Lo stagno',
  'The east wood': 'Il bosco a est',

  // Dove può camminare un personaggio o un veicolo
  'Where it can walk': 'Dove può camminare',
  'Only on land': 'Solo sulla terraferma',
  'Only in the water': "Solo nell'acqua",
  'It never moves': 'Non si muove',
  'Wherever the world allows': 'Dove lo permette il mondo',
  'Water is a wall for this one, whatever the water rule says.':
    "L'acqua per questo qui è un muro, qualunque cosa dica la regola dell'acqua.",
  'Dry ground is a wall for this one.': 'La terraferma per questo qui è un muro.',
  'Nobody can ride it, and no scene can walk it about.':
    'Nessuno ci può salire, e nessuna scena può farlo camminare.',
  'On land and in the water: the rule of the world decides.':
    "Sulla terra e nell'acqua: decide la regola del mondo.",
  'Where this one can walk: land (water is impassable), water (dry ground is impassable), wherever the world allows (the water rule decides), or nowhere (it is scenery, not a character).':
    'Dove può camminare: sulla terra (l\'acqua è un ostacolo), sull\'acqua (la terra è un ostacolo), dove permette il mondo (decide la regola dell\'acqua), oppure mai (è scenario, non un personaggio).',

  // Il menu del gioco e i salvataggi
  'The menu of the game': 'Il menu del gioco',
  'How the menu opens': 'Come si apre il menu',
  'A panel on the side': 'Un riquadro di lato',
  'The whole screen': 'Tutto lo schermo',
  'M or Start: bag, journal, save, load.': 'M o Start: borsa, diario, salva, carica.',
  'M for the menu': 'M per il menu',
  Menu: 'Menu',
  'Save game': 'Salva',
  'Load a game': 'Carica',
  'Load a save': 'Carica un salvataggio',
  'Back to the game': 'Torna al gioco',
  'Enter: choose · Esc: back': 'Invio: scegli · Esc: indietro',
  'SAVE GAME': 'SALVA LA PARTITA',
  'LOAD A GAME': 'CARICA UNA PARTITA',
  'Slot {n}': 'Posto {n}',
  'Slot {n}: empty': 'Posto {n}: vuoto',
  'Write a save file…': 'Scrivi un file di salvataggio…',
  'Read a save file…': 'Leggi un file di salvataggio…',
  'The game is saved.': 'Partita salvata.',
  'The game could not be saved.': 'Non è stato possibile salvare.',
  'That slot is empty.': 'Quel posto è vuoto.',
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
  'No scene': 'Nessuna scena',
  'Pick the cell, then where the portal comes out.':
    'Scegli la casella, poi dove esce il portale.',
  'Pick a kind, then a cell: the wizard asks where it comes out.':
    'Scegli un tipo, poi una cella: la procedura guidata chiede dove esce.',
  'Scene on arrival': 'Scena all\'arrivo',
  'Remove the portal': 'Togli il portale',

  // Le scene
  Scenes: 'Le scene',
  Scene: 'Scenario',
  'Scene {n}': 'Scenario {n}',
  'A scene is a cutscene: what happens, in order, while the player watches.':
    'Una scena è una cutscene: cosa succede, in ordine, mentre il giocatore guarda.',
  'New scene': 'Nuovo scenario',
  'The name': 'Il nome',
  'A new scene': 'Un nuovo scenario',
  'Delete the scene': 'Elimina la scena',
  'Transition of the scene': 'Transizione della scena',
  'No scenes yet. A scene is a cutscene: steps played in order.':
    'Nessuna scena. Una scena è una cutscene: passi giocati in ordine.',
  'Add a step': 'Aggiungi un passo',
  'Step {n}': 'Passo {n}',
  'Move up': 'Sposta su',
  'Move down': 'Sposta giù',
  'Remove the step': 'Togli il passo',
  'What happens': 'Cosa succede',
  Say: 'Dice',
  Appear: 'Compare',
  Disappear: 'Scompare',
  'Walk to': 'Cammina fino a',
  Look: 'Guarda',
  Wait: 'Attesa',
  'Fade the screen': 'Dissolvenza dello schermo',
  'Shake the screen': 'Scossa dello schermo',
  'Move the camera': 'Muovi la telecamera',
  'Who is talking': 'Chi parla',
  'Name on the box': 'Nome sul riquadro',
  'What is said': 'Cosa dice',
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
  'Edit the scenes': 'Modifica le scene',

  // Gli sprite importati
  'Import a sprite…': 'Importa uno sprite…',
  'Imported sprite': 'Sprite importato',
  'Imported {name}: {kind}.': 'Importato {name}: {kind}.',
  'a character who walks': 'un personaggio che cammina',
  'a thing that stays put': 'una cosa che sta ferma',
  Sprite: 'Sprite',
  'Drawing included': 'Disegno incluso',
  'That file is not a PNG.': 'Quel file non è un PNG.',
  'That PNG could not be read.': 'Quel PNG non si riesce a leggere.',
  '{width}×{height} is not a size a sprite can be. A sheet is 48×96 pixels (a character who walks) or 16×24 (a thing that stays put).':
    '{width}×{height} non è una misura da sprite. Un foglio di sprite è 48×96 pixel (un personaggio che cammina) oppure 16×24 (una cosa che sta ferma).',
  'That file could not be opened.': 'Quel file non si riesce ad aprire.',

  // Il mondo pronto
  'The storeroom': 'La dispensa',
  'The treasure': 'Il tesoro',
  'The chest was here all along.': 'Il forziere era qui fin dall\'inizio.',

  // Gli oggetti e la borsa
  'Things you can carry': 'Le cose che puoi portare',
  'An item is a name, a drawing and what happens when it is used. The bag counts kinds, not weight.':
    'Un oggetto è un nome, un disegno e cosa succede quando lo si usa. La borsa conta i tipi, non il peso.',
  Icon: 'Icona',
  'Where it lives': 'Dove sta',
  'When used': 'Se lo usi',
  'How many at the start': 'Quanti all\'inizio',
  'What it says': 'Cosa dice',
  'Add an item': 'Aggiungi un oggetto',
  'The bag': 'La borsa',
  'How it looks': 'Come si vede',
  'How many kinds fit': 'Quanti tipi ci stanno',
  'Quest items take no space and cannot be dropped.':
    'Gli oggetti di missione non occupano posto e non si possono buttare.',
  Money: 'Soldi',
  'This world uses coins': 'Questo mondo usa le monete',
  'Any number of currencies, kept in one purse.':
    'Quante valute vuoi, tutte nello stesso portafoglio.',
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
    'Si dà una volta sola. Dopo è solo qualcosa con cui parlare.',

  'Quest, and never dropped': 'Di missione, e non si butta',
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
  'Bag and money': 'Borsa e soldi',
  'Nothing in the bag.': 'Nella borsa non c\'è niente.',
  'Enter: use · X: drop · I: close': 'Invio: usa · X: butta · I: chiudi',
  'You feel better.': 'Ti senti meglio.',
  'You cannot swim.': 'Non sai nuotare.',
  'You cannot go into the water.': "Nell'acqua non ci puoi entrare.",
  'You cannot leave the water.': "Dall'acqua non puoi uscire.",
  'This one does not move.': 'Questo qui non si muove.',
  'The water is too deep.': 'L\'acqua è troppo profonda.',
  'You found {name}.': 'Hai trovato {name}.',
  'You found {count} × {name}.': 'Hai trovato {count} × {name}.',
  'You found {count} {name}.': 'Hai trovato {count} {name}.',
  'You dropped {name}.': 'Hai buttato {name}.',
  'Nothing happens.': 'Non succede niente.',
  'Your bag is full.': 'La borsa è piena.',
  'You cannot use it now.': 'Non puoi usarlo ora.',
  'You do not need it.': 'Non ne hai bisogno.',
  'You cannot drop that.': 'Non puoi buttarlo.',
  'Old key': 'Vecchia chiave',
  'It has to open into something.': 'Deve aprirsi in qualcosa.',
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
    'La pagina non si può mostrare qui. Si apre nel browser.',
  'Free, and it does not keep a profile of you': 'Gratis, e non tiene un profilo di te',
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
  'Looking': 'Direzione',
  'The path arrives on a solid cell. Paint ground there, or the hero ends up inside a wall.':
    'Il sentiero arriva su una casella solida. Dipingi il terreno lì, altrimenti l\'eroe finisce dentro un muro.',
  'That cell is solid. The hero would arrive inside a wall.':
    'Quella casella è solida. L\'eroe arriverebbe dentro un muro.',
  'A portal that comes out where it starts goes nowhere.':
    'Un portale che esce dove entra non porta da nessuna parte.',
  'There is already a portal on this cell.': 'C\'è già un portale su questa cella.',
  Cancel: 'Annulla',
  'Create the portal': 'Crea il portale',


  'The engine that reads a line aloud. The voices of the system are already here; Kokoro is one model, downloaded once, and reads English.':
    "Il motore che legge una riga ad alta voce. Le voci del sistema ci sono già; Kokoro è un modello, scaricato una volta, e legge l'inglese.",
  'The Kokoro voice for a character marked F: a woman of England.':
    'La voce Kokoro per un personaggio marcato F: una donna inglese.',
  'The Kokoro voice for a character marked M. The letter N reads with the voice of F.':
    'La voce Kokoro per un personaggio marcato M. La lettera N legge con la voce di F.',
  // Il motore vocale
  'Voice engine':
    'Motore vocale',
  'The voices of the system':
    'Le voci del sistema',
  'Kokoro, on this computer':
    'Kokoro, su questo computer',
  'The voices of the system are always there: nothing is downloaded.':
    'Le voci del sistema ci sono sempre: non si scarica nulla.',
  'This window has no voice engine to load.':
    'Questa finestra non ha un motore vocale da caricare.',
  'Looking for the model...':
    'Ricerca del modello...',
  'Download the model':
    'Scarica il modello',
  'Remove the model':
    'Rimuovi il modello',
  'Hear a sample':
    'Ascolta un esempio',
  'The model is loaded: {mb} MB on the disk.':
    'Modello caricato: {mb} MB su disco.',
  'The model is on the disk: {mb} MB, not loaded yet.':
    'Il modello è su disco: {mb} MB, non ancora caricato.',
  'The model is not here yet: about 92 MB, downloaded once.':
    'Il modello non c\'è ancora: circa 92 MB, scaricati una volta sola.',
  'The model cannot be reached on this computer.':
    'Il modello non è raggiungibile su questo computer.',
  'Downloading: {percent}%':
    'Download: {percent}%',
  'Loading the model...':
    'Caricamento del modello...',
  'The model could not be loaded: {message}':
    'Impossibile caricare il modello: {message}',
  'The mill stands past the two oaks, and the well is behind it.':
    'Il mulino sta oltre le due querce, e il pozzo è dietro.',
  'Voice for F characters':
    'Voce per i personaggi F',
  'Voice for M characters':
    'Voce per i personaggi M',
  'Kokoro reads English. A line in Italian goes back to the voice of the system.':
    'Kokoro legge l\'inglese. Una riga in italiano torna alla voce del sistema.',
  'Nothing here reaches the exported game, which keeps the voices of the system.':
    'Niente di questo arriva al gioco esportato, che usa le voci del sistema.',
  'Emma, England':
    'Emma, Inghilterra',
  'George, England':
    'George, Inghilterra',
  'Isabella, England':
    'Isabella, Inghilterra',
  'Lewis, England':
    'Lewis, Inghilterra',
  'Alice, England':
    'Alice, Inghilterra',
  'Fable, England':
    'Fable, Inghilterra',


  // Le banche di suoni
  'General MIDI': 'General MIDI',
  'Bells': 'Campanelle',
  'The sampled bank is not here: the oscillators play.':
    'La banca campionata non c\'è: suonano gli oscillatori.',
  'Download the General MIDI bank': 'Scarica la banca General MIDI',
  'The bank did not arrive: {reason}': 'La banca non è arrivata: {reason}',
  'General MIDI is arriving...': 'General MIDI in arrivo...',
  'General MIDI is here: the sampled voices play.':
    'General MIDI c\'è: suonano le voci campionate.',
  'Remove the sampled bank': 'Rimuovi la banca campionata',
  'Oscillators': 'Oscillatori',
  'N64 palette': 'Palette N64',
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
  'How the words look': 'Come appaiono le parole',
  'Dialogue box': 'Riquadro dei dialoghi',
  Font: 'Carattere',
  'Text colour': 'Colore del testo',
  Checks: 'Verifiche',
  'No problems found.': 'Nessun problema trovato.',
  'Rounded and dark': 'Arrotondato e scuro',
  'Plain and dark': 'Semplice e scuro',
  'Light, like a handheld': 'Chiaro, come su una console portatile',
  Parchment: 'Pergamena',
  System: 'Sistema',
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
    'Niente in questo mondo può ferire l\'eroe, quindi i cuori non scendono mai.',
  'Drowning sends the hero back to the start, wherever they were.':
    'L\'annegamento riporta l\'eroe al punto di partenza, dovunque fosse.',
  'The scene {name} is not used by any portal.':
    'La scena {name} non è usata da nessun portale.',

  // Il combattimento: le quindici meccaniche e le scene che si portano dietro
  'Battle':
    'Battaglia',
  'What kind of scene':
    'Che tipo di scena',
  'A battle scene starts when the hero talks to a foe. Choose it in the character card, under Fight scene.':
    'La scena di battaglia parte quando l\'eroe parla con un nemico. Sceglila nella scheda del personaggio, sotto Scena di lotta.',
  '{name} plays in a battle scene, and there is none yet.':
    '{name} si gioca in una scena di battaglia, e non ce n\'è ancora una.',
  '{name} is a battle scene, but this world has no fighting.':
    '{name} è una scena di battaglia, ma in questo mondo non si combatte.',
  '{name} needs something that can hurt the hero, but health is off.':
    '{name} ha bisogno di qualcosa che possa ferire l\'eroe, ma i cuori sono spenti.',
  'The battle scene {name} has no characters in it.':
    'La scena di battaglia {name} non ha personaggi.',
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
    'La lotta si gioca nella scena {name}. La modifichi nella finestra Scene.',
  'This mechanic plays out in a scene, not on the map.':
    'Questa meccanica si gioca in una scena, non sulla mappa.',
  'Make the battle scene':
    'Crea la scena di battaglia',
  'No battle scene: the fight happens on the map.':
    'Nessuna scena di battaglia: si combatte sulla mappa.',
  '{name} is saved in the Scenes window.': '{name} è salvata nella finestra Scene.',
  'Combat sprite':
    'Sprite di combattimento',
  'No fight: this one talks':
    'Nessuno scontro: questo parla',
  'Fight scene':
    'Scena di scontro',
  'Talking to this one starts the fight instead of a conversation.':
    'Parlare con questo fa partire lo scontro invece di un discorso.',
  'It gives its item first, then it fights.': 'Prima dà il suo oggetto, poi combatte.',
  'No battle scene yet. Create one in the Rules window.':
    'Non c\'è ancora una scena di battaglia. Creala nella finestra Regole.',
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

  // Le righe che una scena di battaglia si porta dietro appena creata
  'A fight starts.': 'Uno scontro comincia.',
  'The fight is over.': 'Lo scontro è finito.',
  'Here it comes.': 'Eccolo che arriva.',
  'It is over.': 'È finita.',
  'Ready?': 'Pronti?',

  // L'apertura: le card, il menu e il salvataggio
  'A card of words': 'Una scritta a tutto schermo',
  'The words on the card': 'Le parole sullo schermo',
  '{name} is a second opening scene. Only the first one plays.':
    '{name} è una seconda scena d\'apertura. Si gioca solo la prima.',
  'Made with Lazy RPG Maker': 'Fatto con Lazy RPG Maker',
  Continue: 'Continua',
  'New game': 'Nuova partita',
  Opening: 'Apertura',
  'The opening plays before the menu. Only the first one counts.':
    'L\'apertura va prima del menu. Conta solo la prima.',
  'How the game opens': 'Come si apre il gioco',
  'Straight into the world': 'Dritto nel mondo',
  'The menu: new game or continue': 'Il menu: nuova partita o continua',
  'After a new game': 'Dopo una nuova partita',
  'Nothing: the game begins': 'Niente: comincia il gioco',
  'The opening scene is {name}. Edit it in the Scenes window.':
    'La scena d\'apertura è {name}. La modifichi nella finestra Scene.',
  'No opening scene: the game starts directly.':
    'Nessuna scena d\'apertura: il gioco parte subito.',
  'Make the opening scene': "Crea la scena d'apertura",

  // Le missioni
  'The quest {name} has no dialogue. Write what the giver asks for.':
    'La missione {name} non ha battute. Scrivi cosa chiede chi la dà.',
  '{name} gives two quests, but only {other} is offered.':
    '{name} dà due missioni, ma ne viene offerta solo {other}.',
  'The quest {name} asks to beat {target}, who has no battle scene.':
    'La missione {name} chiede di battere {target}, che non ha una scena di battaglia.',
  'Nothing gives {item}, so the quest {name} cannot be finished.':
    'Niente dà {item}, quindi la missione {name} non si può finire.',
  'Thank you.': 'Grazie.',
  'Who asks for what': 'Chi chiede cosa',
  'A quest has a giver, an errand and three lines: the offer, the reminder while it is open, and the thanks. The game picks the line.':
    'Una missione ha chi la dà, un incarico e tre battute: l\'offerta, il promemoria mentre è aperta e il ringraziamento. Il gioco sceglie la battuta.',
  'No quests yet.': 'Nessuna missione, per ora.',
  'Given by': 'La dà',
  'At the end:': 'Alla fine:',
  'When they ask': 'Quando la chiede',
  'While you are at it': 'Mentre ci sei dietro',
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

  'Which thing': 'Quale cosa',
  'Destination cell. The map is {cols} × {rows} cells.':
    'Casella di arrivo. La mappa è {cols} × {rows} caselle.',
  'Three lines, one per stage. Empty is allowed.':
    'Tre battute, una per fase. Vuoto è ammesso.',
  'Nothing: a thank you': 'Niente: un grazie',
  Item: 'Oggetto',
  Coins: 'Monete',
  'What they give': 'Cosa dà',
  Back: 'Indietro',
  Next: 'Avanti',
  'Make the quest': 'Crea la missione',
  '{name} is saved in the Quests window.': '{name} è salvata nella finestra Missioni.',
  Quests: 'Missioni',

  // La missione del villaggio iniziale
  'The old key': 'La vecchia chiave',
  'The old key is in that chest, past the water.':
    'La vecchia chiave è in quel baule, oltre l\'acqua.',
  'Bring me the key and you will be paid.': 'Portami la chiave e sarai pagato.',
  'The chest is across the bridge.': 'Il baule è oltre il ponte.',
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
    "all'eroe basta averlo: nessun incarico, niente da riconsegnare.",
  'Reach a place': 'Raggiungi un posto',
  'Walk to a cell of the map, then come back and tell them.':
    'Cammina fino a una casella della mappa, poi torna a dirlo.',
  'already gives a quest': 'dà già una missione',
  'Beat somebody': 'Batti qualcuno',
  'A foe with a battle scene: play the scene, then report back.':
    'Un nemico con una scena di battaglia: gioca la scena, poi torna a riferire.',

  // L'ora del mondo e il diario
  'The hour, and the journal': "L'ora, e il diario",
  // Le preferenze del programma (non del progetto)
  Preferences: 'Preferenze',
  'These belong to the editor, not to the game you are making.':
    "Sono dell'editor, non del gioco che stai facendo.",
  'The language of the system': 'La lingua del sistema',
  English: 'Inglese',
  Italiano: 'Italiano',
  Language: 'Lingua',
  Theme: 'Tema',
  'Changing the language reopens the window.': 'Cambiando lingua la finestra si riapre.',
  'The helper in the corner': "L'aiutante nell'angolo",
  'Show the helper': "Mostra l'aiutante",
  'No helper': "Niente aiutante",
  'The well-known palettes: colours only.': 'Le palette più note: solo colori.',

  // Le schede della finestra Regole
  'How the day goes by': 'Come passa la giornata',
  'No clock: always day': 'Nessun orologio: sempre giorno',
  'The clock of the machine': "L'orologio della macchina",
  "The game's own clock": "L'orologio del gioco",
  'Morning 4:00 to 9:59, day 10:00 to 17:59, night 18:00 to 3:59.':
    'Mattina 4:00–9:59, giorno 10:00–17:59, notte 18:00–3:59.',
  'The hour a new game starts at': "L'ora in cui comincia una partita nuova",
  'Seconds for a whole day': 'Secondi per un giorno intero',
  'Change the light with the hour': "Cambia la luce con l'ora",
  'Yes: night is darker': 'Sì: la notte è più scura',
  'No: the light never changes': 'No: la luce non cambia mai',
  'The journal': 'Il diario',
  'Yes: a page with the quests': 'Sì: una pagina con le missioni',
  'No journal': 'Nessun diario',
  'The player opens it with J: done, waiting, behind.':
    'Chi gioca lo apre con J: fatto, in attesa, alle spalle.',
  Journal: 'Diario',
  'Nothing to do yet.': 'Ancora niente da fare.',
  'J: close': 'J: chiudi',
  Morning: 'Mattina',
  Day: 'Giorno',
  Night: 'Notte',
  'Not taken yet': 'Non ancora preso',
  'In progress': 'In corso',
  Ready: 'Pronto',
  Done: 'Fatto',
  'Text size': 'Dimensione del testo',
  'Hello! How are you?': 'Ciao! Come va?',
  'Three of the pixel faces are drawn by the maker; the fourth, Unscii, is public domain. No file to download, and the credit is in the README.':
    'Tre facce pixel le disegna il maker; la quarta, Unscii, è di pubblico dominio. Nessun file da scaricare, e il credito è nel README.',
  'Unscii, cartridge': 'Unscii, da cartuccia',
  'Pocket, thin': 'Pocket, sottile',
  'Pocket, bold': 'Pocket, grasso',
  'Pocket, round': 'Pocket, arrotondato',
  Small: 'Piccolo',
  Large: 'Grande',
  Normal: 'Normale',
  'Keep its button in the corner': "Tieni il suo pulsante nell'angolo",
  'Hide the button too': 'Nascondi anche il pulsante',
  'Read the notes aloud': 'Leggi le note ad alta voce',
  'Only when I ask': 'Solo quando lo chiedo io',
  'The first voice of the system': 'La prima voce del sistema',
  'Its button': 'Il suo pulsante',
  'Its voice': 'La sua voce',
  'Its tone': 'Il suo tono',
  Picture: 'Immagine',
  'A picture': "Un'immagine",
  'No picture': 'Nessuna immagine',
  'How it fills the frame': 'Come riempie il riquadro',
  'Fit inside the frame': 'Entra intera nel riquadro',
  'Fill the frame, cropping the edges': 'Riempie il riquadro, tagliando i bordi',
  'Stretch to the frame': 'Si stira sul riquadro',
  'Import a PNG': 'Importa un PNG',
  'Imported picture': 'Immagine importata',
  'Imported {name}: {width}×{height}.': 'Importata {name}: {width}×{height}.',
  'The name, typed': 'Il nome, scritto',
  'The title of the menu': 'Il titolo del menu',
  'The scene {name} has a picture card with no picture in it.':
    "La scena {name} ha una card immagine senza nessuna immagine dentro.",
  'The title uses a logo that is no longer in this world.':
    'Il titolo usa un logo che non è più in questo mondo.',
  'That picture is {width}×{height}. The limit is 4096 pixels per side.':
    'Quell\'immagine è {width}×{height}. Il limite è 4096 pixel per lato.',
  'Finish of the screen': 'Finitura dello schermo',
  'Eight colours, like a Color screen': 'Otto colori, come uno schermo Color',
  'Four greens, like a Game Boy': 'Quattro verdi, come un Game Boy',
  'Clean, as drawn': 'Pulita, come disegnata',
  'The finish is applied to every frame the game draws. Eight colours keep the hues and dither the shades between them; four greens turn the picture into a Game Boy screen. Clean draws the picture as it is.':
    'La finitura si applica a ogni fotogramma del gioco. Otto colori tengono le tinte e retinano le sfumature; quattro verdi trasformano il quadro in uno schermo Game Boy. Pulita lascia il disegno com\'è.',
  'This project already has {count} pictures, the maximum.':
    'Questo progetto ha già {count} immagini, il massimo.',
  'The hero the world drew': 'L\'eroe disegnato dal mondo',
  'The player chooses who walks in': 'Chi gioca sceglie chi entra in scena',
  'Hero builder': 'Creatore dell\'eroe',
  'A new game starts with the hero builder. The recipe is kept in the save.':
    'Una partita nuova comincia con il creatore dell\'eroe. La ricetta resta nel salvataggio.',

  Nothing: 'Niente',
  'Skin {n}': 'Carnagione {n}',
  'Colour {n}': 'Colore {n}',
  'On the body': 'Sul busto',
  'Its colour': 'Il suo colore',
  'On the legs': 'Sulle gambe',
  'Another one, at random': 'Un altro, a caso',
  'Begin the story': 'Comincia la storia',
  'Who walks in this story?': 'Chi cammina in questa storia?',
  'Enter: choose · Up and down: the other rows': 'Invio: scegli · Su e giù: le altre righe',
  'Left and right: the choice · Enter: the next row':
    'Sinistra e destra: la scelta · Invio: la riga dopo',
  Speaking: 'La voce',
  Voice: 'Voce',
  'As the body says': 'Come dice il corpo',
  'M: deeper': 'M: più profonda',
  'F: lighter': 'F: più acuta',
  'N: neutral': 'N: neutra',
  'Voice: on': 'Voce: sì',
  'Voice: off': 'Voce: no',
  'Voices in the game': 'Voci nel gioco',
  'Silent: text only': 'Silenzioso: solo testo',
  'Voices: the game reads its lines aloud': 'Voci: il gioco legge le sue battute ad alta voce',
  'Each character speaks with the voice of its letter: M deeper, F lighter, N neutral. The player can turn voices off in the menu of the game.':
    'Ogni personaggio parla con la voce della sua lettera: M più profonda, F più chiara, N neutra. Chi gioca può spegnere le voci dal menu del gioco.',
  'Voices come from the system: nothing is downloaded or packed into the game.':
    'Le voci sono quelle del sistema: niente viene scaricato o messo nel gioco.',
  'A choice from a list.':
    'Una scelta da un elenco.',
  'A number.':
    'Un numero.',
  'A line of text.':
    'Una riga di testo.',
  'A button.':
    'Un pulsante.',
  'No note for this field yet.':
    'Nessuna nota per questo campo.',
  'No match. Try a shorter word.':
    'Nessun risultato. Prova una parola più corta.',
  'Type the name of a field or a scene to reach it. Select a field to read what it is for.':
    'Scrivi il nome di un campo o di una scena per raggiungerlo. Seleziona un campo per leggere a cosa serve.',
  '×': '×',
  '♪': '♪',
  'Ask an AI instead': "Chiedi piuttosto a un'AI",
  'The helper': "L'aiutante",
  'Put it away': 'Mettilo via',
  'Ask about a field': 'Cerca un campo',
  'Search a field': 'Cerca un campo',
  // La bambola: una persona fatta a strati
  'Create an item in the Bag window first.': 'Prima crea un oggetto nella finestra Borsa.',
  Body: 'Corpo',

  Bald: 'Calvo',
  Short: 'Corti',
  Long: 'Lunghi',
  'A bun': 'Uno chignon',
  'A cap': 'Un berretto',
  'Nothing at all': 'Niente',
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
  Ginger: 'Rosso',
  Blue: 'Blu',
  Green: 'Verde',
  Red: 'Rosso',
  Purple: 'Viola',
  Orange: 'Arancione',
  Slate: 'Ardesia',
  'How this one looks': 'Come appare',
  'Built-in drawing': 'Disegno incluso',
  'A person shaped here': 'Una persona composta qui',
  Appearance: 'Aspetto',
  'An imported sprite takes precedence. Set Sprite back to the built-in drawing to shape this person.':
    'Uno sprite importato ha la precedenza. Riporta Sprite al disegno incluso per comporre questa persona.',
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
  'Read it aloud': 'Leggilo ad alta voce',

  // Vehicles: what the hero climbs on, and what that changes
  'Horse': 'Cavallo',
  'Boat': 'Barca',
  Scooter: 'Monopattino',
  'E-bike': 'E-bike',
  'An electric scooter, on its stand.': 'Un monopattino elettrico, sul cavalletto.',
  'A courier bike, the delivery bag still on the rack.':
    'Una bici da rider, con la borsa termica ancora sul portapacchi.',
  'A patient horse, saddled and waiting.': 'Un cavallo paziente, sellato e fermo.',
  'A little boat, tied to the bank.': 'Una barchetta legata alla riva.',
  'Somebody left this here for you.': 'Qualcuno ha lasciato questo qui per te.',
  'Ten coins, and no note.': 'Dieci monete, e nessun biglietto.',
  'The hero can ride this': 'L\'eroe può cavalcare questo',
  'Off: this one only talks.': 'Spento: questo parla e basta.',
  'Speed while riding': 'Velocità in groppa',
  'It floats: water stops nothing': "Galleggia: l'acqua non ferma niente",
  'While riding, the water rules do not apply.':
    'Mentre cavalchi, le regole sull\'acqua non valgono.',
  'It moves faster. The water rules still apply.':
    'Va più veloce. Le regole sull\'acqua valgono ancora.',
  'You climb on.': 'Sali in groppa.',
  'You climb aboard.': 'Sali a bordo.',
  'Want to get on?': 'Vuoi salire?',
  'You get off.': 'Scendi.',
  'There is no room to get off here.': "Qui non c'è spazio per scendere.",
  '{name} can be ridden and also holds an item. The action key mounts, so the item never comes out.':
    '{name} si può cavalcare e tiene anche un oggetto. Il tasto azione fa salire, quindi l\'oggetto non esce mai.',
  '{name} floats, but this world has no water.': '{name} galleggia, ma in questo mondo non c\'è acqua.',

  // Quando una cosa è sulla mappa, e quando non c'è ancora
  'Appears when': 'Compare quando',
  '{name} can only walk in the water, and it is standing on dry land.':
    '{name} può stare solo nell\'acqua, e invece è sulla terraferma.',
  '{name} can only walk on land, and it is standing on water.':
    '{name} può stare solo sulla terraferma, e invece è sull\'acqua.',
  '{name} never moves, so nobody can ride it anywhere.':
    '{name} non si muove, quindi nessuno ci può andare da nessuna parte.',
  'The hero is set to never move: the player could not take a step.':
    'L\'eroe è impostato su «non si muove»: chi gioca non potrebbe fare un passo.',
  'The hero can only walk in the water, and the water rule stops anybody from entering it.':
    'L\'eroe può camminare solo nell\'acqua, e la regola dell\'acqua non lascia entrare nessuno.',
  'The hero cannot walk on water, so the rule for water has nothing to work on.':
    'L\'eroe non può camminare sull\'acqua, quindi la regola dell\'acqua non ha niente su cui agire.',
  'This one needs water under it.': "Questo qui vuole l'acqua sotto.",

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
    'Il gioco comincia da un menu: nuova partita, e continua',
  '+ New scene': '+ Nuovo scenario',
  'Which scene': 'In quale scenario',
  'The scene it stands in': 'Lo scenario in cui si trova',
  '{name} is a new scene: paint it, then a door to reach it.':
    '{name} è un nuovo scenario: dipingilo, poi aggiungi una porta che ci porti.',
  'The village': 'Il villaggio',
  'A demo project that comes with the app: a mage, an errand and a chest.':
    'Un progetto di prova che arriva con il programma: una maga, un incarico e un tesoro.',
  Start: 'Comincia',
  'Until then it is not on the map: it cannot be seen, walked into or talked to.':
    'Fino ad allora non è sulla mappa: non si vede, non blocca il passo e non ci si parla.',
  'Always on the map. Give it a condition to hide it until the story says so.':
    'Sempre sulla mappa. Dagli una condizione per nasconderlo finché la storia non lo tira fuori.',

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
  'Loop': 'Ripete',
  'Round and round': 'Gira e rigira',
  'Once, then stop': 'Una volta, poi basta',
  'Tap': 'Batti',
  'Tap the speed four times': 'Batti il tempo quattro volte',
  '{bpm} beats a minute, one row is {row} seconds. {seconds} seconds long.':
    '{bpm} battiti al minuto, una riga dura {row} secondi. Il brano dura {seconds} secondi.',
  'Medium': 'Supporto',
  'No songs yet. Make one: a melody, a drum line, or both.':
    'Ancora nessun brano. Fanne uno: una melodia, una batteria, o tutte e due.',
  '{seconds} seconds': '{seconds} secondi',
  'Hear it': 'Ascoltalo',
  'Stop': 'Ferma',
  'Download a wave file': 'Scarica un file wave',
  'Note length: {rows}': 'Lunghezza della nota: {rows}',
  'Shorter notes': 'Note più corte',
  'Longer notes': 'Note più lunghe',
  'Writing the file…': 'Sto scrivendo il file…',
  'That did not work': 'Non ha funzionato',
  '{name} again': '{name} di nuovo',

  // La traccia che ha il cursore
  'Channel {n} of 4': 'Canale {n} di 4',
  'This channel is': 'Questo canale è',
  'Melody': 'Melodia',
  'Drums': 'Batteria',
  'Silent': 'Silenzioso',
  'Pulse': 'Quadra',
  'Triangle': 'Triangolo',
  'Saw': 'Dente di sega',
  'Sine': 'Sinusoide',
  'Noise': 'Rumore',
  'Instrument': 'Strumento',
  'Wave': 'Onda',
  'Key of the scale': 'Tonalità',
  'Scale': 'Scala',
  'Signature': 'Misura',
  'Volume': 'Volume',
  'Volume, from 0 to 15': 'Volume, da 0 a 15',
  'Effects of this channel': 'Effetti di questo canale',
  'Tone': 'Tono',
  'Movement': 'Movimento',
  'Echo': 'Eco',
  'Pattern {n}': 'Frase {n}',
  'Bars in this pattern': 'Battute di questa frase',
  'Copy the pattern': 'Copia la frase',
  'Paste it here': 'Incolla qui',
  'Copied from channel {n}.': 'Copiato dal canale {n}.',
  'Bars: {n}': 'Battute: {n}',
  'Drag to make this pattern longer or shorter':
    'Trascina per allungare o accorciare questa frase',
  'The pattern starts here: the strip begins where the one before it ends.':
    'La frase comincia qui: la striscia parte da dove finisce quella prima.',
  'The strip over the grid is the pattern: drag its right end to make it longer.':
    'La striscia sopra la griglia è la frase: trascina la sua estremità destra per allungarla.',
  'Remove the pattern': 'Togli la frase',
  'Another pattern for this channel': "Un'altra frase per questo canale",
  'Eight drums': 'Otto tamburi',
  'Fit': 'Inquadra',
  'Show the notes of this channel': 'Mostra le note di questo canale',
  'An octave lower': "Un'ottava sotto",
  'An octave higher': "Un'ottava sopra",
  'Click a cell to write; drag to the right to make it longer; click it again to take it away. Arrows move, Enter writes, Page Up and Down change channel.':
    'Clicca una casella per scrivere; trascina a destra per allungare la nota; clicca di nuovo per toglierla. Le frecce spostano, Invio scrive, Pagina su e giù cambiano canale.',
  'The grid dims the notes outside the scale, and a click outside lands on the nearest one.':
    'La griglia spegne le note fuori scala, e un clic fuori cade su quella più vicina.',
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
  'Closed hat': 'Charley chiuso',
  'Open hat': 'Charley aperto',
  'Tom': 'Tom',
  'Clap': 'Battito',
  'Shaker': 'Shaker',
  'Crash': 'Crash',

  // Gli effetti
  'Off': 'Spento',
  'Warm': 'Caldo',
  'Bright': 'Brillante',
  'Thin': 'Sottile',
  'Vibrato': 'Vibrato',
  'Tremolo': 'Tremolo',
  'Chorus': 'Coro',
  'A little': "Un po'",
  'A lot': 'Parecchio',
  'Drive': 'Spinta',
  'Crush': 'Sgranata',
  'Tape': 'Nastro',
  'Radio': 'Radio',
  'Vinyl': 'Vinile',

  // La musica di una scena, e il brano che apre una partita
  'The music plays on': 'La musica continua',
  'Music of the scene': 'Musica della scena',
  'Browse': 'Sfoglia',
  'Hear the songs before choosing one': 'Ascolta i brani prima di sceglierne uno',
  'Which song does this scene bring in?': 'Quale brano entra con questa scena?',
  'A scene with no song of its own keeps the one playing. That is how music continues from one scene to the next.':
    'Una scena senza un brano proprio lascia suonare quello già in corso. È così che la musica continua da una scena all\'altra.',
  'Let the music play on': 'Lascia suonare la musica',
  'Which song does a new game start with?': 'Con quale brano comincia una partita nuova?',
  'The scene music overrides it, and a scene without music keeps it playing.':
    'La musica della scena ha la precedenza, e una scena senza musica lascia suonare questa.',
  'Which song?': 'Quale brano?',
  'Choose': 'Scegli',
  'This world has no songs yet: the music window makes the first one.':
    'Questo mondo non ha ancora brani: il primo lo fa la finestra Musica.',
  'Four tracks, and each one keeps its own time: a melody of pulses, a drum line, a walking bass, a track left silent. Write a pattern, hear it, keep it in the world.':
    "Quattro tracce, e ognuna tiene il suo tempo: una melodia di quadre, una batteria, un basso che cammina, una traccia lasciata muta. Scrivi una frase, ascoltala, tienila nel mondo.",
  'Music in the game': 'Musica nel gioco',
  'Silent: no music': 'Silenzio: niente musica',
  'Music: the songs of the world': 'Musica: i brani del mondo',
  'Nothing in particular': 'Nessuno in particolare',
  'The song a new game starts with': 'Il brano con cui comincia una partita nuova',
  'Open the music window': 'Apri la finestra Musica',
  'A song is four channels, as many as a handheld had: two pulse, one triangle, one noise. Write it in the music window, then let the world play it, or a scene with a step.':
    'Un brano ha quattro tracce: una melodia, una batteria, e quello che ci vuoi mettere. Si scrive nella finestra Musica, poi lo suona il mondo, oppure una scena.',
  'This world has no songs yet. The music window makes the first one.':
    'Questo mondo non ha ancora brani. Il primo lo fa la finestra Musica.',
  'Change the music': 'Cambia la musica',
  'Which song': 'Quale brano',
  'Silence': 'Silenzio',
  'There are no songs yet: the music window makes the first one.':
    "Non c'è ancora nessun brano: il primo lo fa la finestra Musica.",

  // La storia: bandiere, scelte e conversazioni
  'The flag {name} is never read, so nothing depends on it.':
    'La flag {name} non viene letta da nessuno, quindi niente dipende da lei.',
  '{first} and {second} stand in the same cell, {cell}.':
    '{first} e {second} stanno nella stessa cella, {cell}.',
  'The hero is always on the map: a condition on the hero does nothing.':
    "L'eroe è sempre sulla mappa: una condizione sull'eroe non fa niente.",
  'The flag {name} is never set, so it keeps its starting value.':
    'La flag {name} non viene mai impostata, quindi resta al valore iniziale.',
  'The flag {name} is asked for a number, and it holds yes or no.':
    'Alla flag {name} viene chiesto un numero, ma contiene sì o no.',
  '{name} has a node nobody jumps to: {node}.':
    '{name} ha un nodo a cui nessuno salta: {node}.',
  'A favour from the mage': 'Un favore dal mago',
  "The mage's favour": 'Il favore del mago',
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
  'Remove this line': 'Togli questa battuta',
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
  'Delete this node': 'Cancella questo nodo',
  'What the player answers': 'Cosa risponde il giocatore',
  'Remove this answer': 'Togli questa risposta',
  'The conversation ends': 'La conversazione finisce',
  'Only once': 'Una volta sola',
  'Offered when': 'Si offre quando',
  'Nothing to check means always offered.': 'Niente da controllare vuol dire sempre offerta.',
  'What it changes': 'Cosa cambia',
  'Nothing to ask yet: a flag or an errand is made in the Rules window.':
    "Non c'è ancora niente da chiedere: una flag o una missione si creano nelle Regole.",
  'One more condition': "Un'altra condizione",
  'All of them': 'Tutte quante',
  'Any of them': 'Almeno una',
  'All or any': 'Tutte o una',
  is: 'è',
  'is not': 'non è',
  'at least': 'almeno',
  'at most': 'al massimo',
  'Remove this condition': 'Togli questa condizione',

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
    'Dà quello che tiene una volta sola, al primo tocco. Nient\'altro cambia.',
  'Holds {name}': 'Tiene {name}',
  'A prop of the scene': 'Un oggetto della scena',
  'Sets a flag': 'Imposta una flag',
  'Gives an item': 'Dà un oggetto',
  'Takes an item': 'Toglie un oggetto',
  'Moves a quest': 'Muove una missione',
  'Plays a scene': 'Fa partire una scena',
  'Adds money': 'Aggiunge monete',
  'One more effect': 'Un altro effetto',
  'Nothing to change yet: make a flag, an item or a quest first.':
    "Non c'è ancora niente da cambiare: prima crea una flag, un oggetto o una missione.",
  'An answer can also change nothing at all.': 'Una risposta può anche non cambiare niente.',
  'Remove this effect': 'Togli questo effetto',
  becomes: 'diventa',
  adds: 'aggiunge',
  'is cleared': 'si azzera',
  'starts it': 'la fa partire',
  'moves it on': 'la fa avanzare',
  'closes it': 'la chiude',

  // Le bandiere, nella scheda delle regole
  'A number': 'Un numero',
  'A word': 'Una parola',
  'Yes or no': 'Sì o no',
  Yes: 'Sì',
  No: 'No',
  'Remove this flag': 'Rimuovi questa flag',
  Holds: 'Tiene',
  'Starts as': 'Parte da',
  'A flag is one thing the game remembers: a door that was opened, a purse that was filled, a name that was learned. Write the questions in the conversation of whoever asks them.':
    'Una flag è un valore che il gioco ricorda: una porta aperta, una borsa riempita, un nome imparato. Le condizioni si scrivono nella conversazione di chi le fa.',
  'Add a flag': 'Aggiungi una flag',
  'No flags yet. A world without flags remembers nothing.':
    'Ancora nessuna flag. Un mondo senza flag non ricorda niente.',
  'Flag {n}': 'Bandiera {n}',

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
  about: 'riguardo',
  '{n} steps': '{n} passi',
  'offers it': 'lo offre',

  // La finestra delle trame
  'The threads of the story': 'Le trame della storia',
  Story: 'Storia',
  'The map': 'La mappa',
  Cutscenes: 'Cutscene',
  'Back to the scene': 'Torna alla scena',
  'Only what changes something': 'Solo quello che cambia qualcosa',
  'Fit the picture': 'Inquadra',
  'Back to seeing everything': 'Torna a vedere tutto',
  Untitled: 'Senza titolo',
  'Nothing: this one only moves the story along.':
    'Niente: questa fa solo proseguire la storia.',
  'The errand itself: its reward and its three speeches are on the ground, not here.':
    "L'incarico stesso: il premio e le sue tre battute stanno sul terreno, non qui.",
  'Who reads it': 'Chi lo legge',
  'Nobody yet: what depends on it is still to be written.':
    'Ancora nessuno: quello che ne dipende è da scrivere.',
  'this same card': 'questa stessa scheda',
  'The thread': 'Il filone',
  'Open where it is written': 'Apri dove è scritto',
  'There are no flags to try.': 'Non ci sono bandiere da provare.',
  'The threads': 'Le catene',
  'the story goes on': 'la storia va avanti',
  'it writes something': 'scrive qualcosa',
  'it asks about something': 'chiede qualcosa',
  'A thread is a plot line: a name and a colour. Cards take the colour of their thread; a card without one is grey.':
    'Un filone è una linea della storia: un nome e un colore. Le schede prendono il colore del loro filone; una scheda senza filone è grigia.',
  'Remove this thread': 'Rimuovi questo filone',
  'Add a thread': 'Aggiungi un filone',
  'Thread {n}': 'Catena {n}',
  'Pick a card to see what it changes, and to put it in a thread.':
    'Scegli una scheda per vedere cosa cambia e per metterla in un filone.',
  Amber: 'Ambra',
  Sky: 'Cielo',
  Moss: 'Muschio',
  Lemon: 'Limone',
  Rose: 'Rosa',
  Clay: 'Terra',
  Violet: 'Viola',
  Teal: 'Verde acqua',
  Olive: 'Oliva',

  // Le note dell'aiutante sulla mappa

  // Le note dell\'assistente sui campi nuovi

  // Cosa dice l'assistente quando il cursore entra in un campo della musica
  'The title of the game. It appears in the window, in the introduction and in the name of the exported file.':
    'Il titolo del gioco. Compare nella finestra, nell\'introduzione e nel nome del file esportato.',
  'What happens when the hero walks into water. The rule covers the whole game: every water tile behaves this way.':
    'Cosa succede quando l\'eroe entra in acqua. La regola vale per tutto il gioco: ogni casella d\'acqua si comporta così.',
  'Where the hero reappears after drowning or dying. One place for the whole game.':
    'Dove ricompare l\'eroe dopo un annegamento o una morte. Un solo posto per tutto il gioco.',
  'The mechanic used in every fight. It decides what the player does in battle and which battle sprites the scenes need.':
    'La meccanica usata in ogni scontro. Decide cosa fa il giocatore in battaglia e quali sprite di combattimento servono alle scene.',
  'Turns music on or off for the whole game. Off: no song plays, not even in a scene that names one.':
    'Accende o spegne la musica per tutto il gioco. Spenta: nessun brano suona, neanche in una scena che ne indica uno.',
  'The song a new game plays and the one a loaded save comes back to. A cutscene step can change it.':
    'Il brano che suona a inizio partita e quello a cui torna un salvataggio caricato. Un passo di una scena può cambiarlo.',
  'The name of this song in the lists, and the one a scene shows when it picks its music.':
    'Il nome di questo brano negli elenchi e quello che una scena mostra quando sceglie la musica.',
  'Tempo in beats per minute, one beat being a quarter note. A row of the grid is a sixteenth, so 4/4 is sixteen rows. Tap counts from four taps.':
    'Tempo in battiti al minuto, un battito per semiminima. Una riga della griglia è un sedicesimo, quindi 4/4 sono sedici righe. Tap lo conta da quattro battiti.',
  'On: the song starts again from the first bar. Off: it plays once and stops.':
    'On: il brano riparte dalla prima battuta. Off: suona una volta e si ferma.',
  'A finish applied to the whole song: warm, driven or crushed. Off leaves it clean.':
    'Una finitura applicata a tutto il brano: caldo, spinto o compresso. Off lo lascia pulito.',
  'What the song sounds recorded on: tape, radio or vinyl. It adds wobble and hiss.':
    'Su cosa sembra inciso il brano: nastro, radio o vinile. Aggiunge ondeggiamento e fruscio.',
  'What this track plays: a melody from a scale, drums on eight lines, or nothing. A silent track keeps the notes already written on it.':
    'Cosa suona questa traccia: una melodia da una scala, la batteria su otto righe, oppure niente. Una traccia silenziosa conserva le note già scritte.',
  'The voice of a melody: pulse, triangle, saw, sine or noise. Triangle is rounder and suits a bass; saw is sharper.':
    'La voce di una melodia: onda quadra, triangolo, dente di sega, sinusoide o rumore. Il triangolo è più rotondo e adatto al basso, il dente di sega più aspro.',
  'The duty of a pulse wave: narrower sounds more nasal, fifty percent is hollow. Two melodies with different duties stay apart in the mix.':
    'Il duty di un\'onda quadra: più stretta suona più nasale, al cinquanta per cento è vuota. Due melodie con duty diversi restano distinte nel mix.',
  'The note the melody is built on. Changing it moves the whole grid, the dimmed notes included.':
    'La nota su cui è costruita la melodia. Cambiandola si sposta tutta la griglia, comprese le note in grigio.',
  'The notes this melody may use. The others are dimmed; a click outside lands on the nearest note inside.':
    'Le note che questa melodia può usare. Le altre sono in grigio; un clic fuori cade sulla nota più vicina.',
  'The metre of this track. Tracks can differ: 3/4 over drums in 4/4 is polymeter.':
    'La metrica di questa traccia. Le tracce possono differire: 3/4 su una batteria in 4/4 è polimetria.',
  'Level of this track against the others, from 0 to 15. Two melodies at the same level tend to cover each other.':
    'Il livello di questa traccia rispetto alle altre, da 0 a 15. Due melodie allo stesso livello tendono a coprirsi.',
  'A filter on this track: warm, bright or thin. Off leaves it unchanged.':
    'Un filtro su questa traccia: caldo, brillante o sottile. Off la lascia com\'è.',
  'A modulation on this track: vibrato on pitch, tremolo on volume, chorus doubling it slightly late.':
    'Una modulazione su questa traccia: vibrato sull\'intonazione, tremolo sul volume, chorus che la raddoppia in leggero ritardo.',
  'How much of this track goes to the echo. Little for a lead, more for a cave, none for a bass.':
    'Quanta parte di questa traccia va nell\'eco. Poca per una linea melodica, di più per una caverna, nessuna per un basso.',
  'Length of this pattern in bars, counted in the metre of this track. A track plays its patterns in order and then starts again.':
    'Lunghezza di questo pattern in battute, contate nella metrica della traccia. Una traccia suona i suoi pattern in ordine e poi riparte.',
  'The song this scene brings in. Empty keeps the song already playing. Every song can be listened to before it is chosen.':
    'Il brano che porta questa scena. Vuoto: continua quello già in riproduzione. Ogni brano si può ascoltare prima di sceglierlo.',
  'A page of quests, opened with J in the game. It is built from the quests of the project.':
    'Una pagina delle missioni, aperta con J nel gioco. È costruita dalle missioni del progetto.',
  'A panel at the top of the screen showing the name of the zone the hero has just entered. Off: names are never shown. Zones are drawn with the Zone tool.':
    'Un pannello in alto con il nome della zona in cui l\'eroe è appena entrato. Off: i nomi non compaiono. Le zone si disegnano con lo strumento Zona.',
  'The name of this zone, written on the map in its colour. It comes up on screen when the hero enters, if that rule is on.':
    'Il nome di questa zona, scritto sulla mappa nel suo colore. Compare a video quando l\'eroe entra, se la regola è attiva.',
  'How long the name of a zone stays on screen, from 1 to 5 seconds.':
    'Per quanti secondi resta a video il nome della zona, da 1 a 5.',
  'The menu of the game: bag, journal, save. A panel at the side or the whole screen.':
    'Il menu del gioco: zaino, diario, salvataggio. Un pannello laterale o tutto lo schermo.',
  'The frame around every line of dialogue. A change here reaches every scene of the game.':
    'La cornice di ogni riga di dialogo. Una modifica qui si vede in tutte le scene del gioco.',
  'The typeface of the game. The pixel faces are drawn by the maker: no font file and no licence to observe.':
    'Il carattere del gioco. I caratteri pixel sono disegnati dal programma: nessun file di font e nessuna licenza da rispettare.',
  'Three sizes, so titles, dialogues and menus stay in proportion. Pixel faces stay on whole pixels.':
    'Tre misure, perché titoli, dialoghi e menu restino proporzionati. I caratteri pixel restano su pixel interi.',
  'Colour of the letters inside the box. Pixel faces have no outline, so a dark box needs a light colour.':
    'Colore delle lettere dentro il riquadro. I caratteri pixel non hanno contorno: su un riquadro scuro serve un colore chiaro.',
  'One sentence per line. A few lines are enough for most characters; the conversation window is for whoever asks questions and remembers the answers.':
    'Una frase per riga. Per la maggior parte dei personaggi bastano poche righe; la finestra conversazione serve a chi fa domande e ricorda le risposte.',
  'The cell this character stands on. Drag it on the map to move it.':
    'La casella su cui sta il personaggio. Trascinalo sulla mappa per spostarlo.',
  'The four steps in order: who is already here, how the new one looks, what they say, and the cell they stand on.':
    'I quattro passi in ordine: chi c\'è già, che aspetto ha il nuovo, cosa dice e su quale casella sta.',
  'The letter that reads this character aloud: M deeper, F lighter, N neutral. Empty follows its body.':
    'La lettera con cui questo personaggio viene letto ad alta voce: M più grave, F più acuta, N neutra. Vuoto segue il corpo del personaggio.',
  'Whether the game reads dialogue aloud with the voices of the system. Nothing is downloaded and nothing is exported.':
    'Se il gioco legge i dialoghi ad alta voce con le voci del sistema. Non si scarica e non si esporta nulla.',
  'The letter the helper speaks with: M deeper, F lighter, N in the middle.':
    'La lettera con cui parla l\'assistente: M più grave, F più acuta, N intermedia.',
  'Shows or hides the small button that opens the helper.':
    'Mostra o nasconde il pulsante che apre l\'assistente.',
  'The voice of the system the helper speaks with. The list shows the voices installed on this computer.':
    'La voce del sistema con cui parla l\'assistente. L\'elenco mostra le voci installate su questo computer.',
  'Whether the helper reads its notes aloud when it opens.':
    'Se l\'assistente legge ad alta voce le sue note quando si apre.',
  'The language of the editor. The game has its own language for its texts.':
    'La lingua dell\'editor. Il gioco ha una lingua propria per i suoi testi.',
  'The colours of the editor window. Palettes do not reach the game.':
    'I colori della finestra dell\'editor. Le palette non arrivano al gioco.',
  'The helper. Hide it and the corner is free; hide its button too and it can be brought back only from here.':
    'L\'assistente. Nascondilo e l\'angolo resta libero; nascondi anche il suo pulsante e si può riaprire solo da qui.',
  'Reads this note with a voice of the system. Nothing is downloaded.':
    'Legge questa nota con una voce del sistema. Non si scarica nulla.',
  'Opens the list of web assistants, when the note is not enough. The helper never calls a server.':
    'Apre l\'elenco degli assistenti web, quando la nota non basta. L\'assistente non chiama nessun server.',
  'The name of the flag in the windows that read it. Name it after what happened (the mage owes you a favour), so it still means something later.':
    'Il nome della flag nelle finestre che la leggono. Nominala secondo l\'evento (il mago ti deve un favore), perché significhi ancora qualcosa più avanti.',
  'What the flag holds: yes or no, a number, a word. Changing the kind keeps the values already written.':
    'Cosa contiene la flag: sì o no, un numero, una parola. Cambiando il tipo, i valori già scritti restano.',
  'The value a new game begins with. A flag that starts true records something that happened before the first screen.':
    'Il valore con cui inizia una nuova partita. Una flag che parte vera registra qualcosa accaduto prima della prima schermata.',
  'What the condition tests: a flag, or a quest in one of its states.':
    'Cosa verifica la condizione: una flag, oppure una missione in uno dei suoi stati.',
  'The state the quest must be in. Not offered yet comes before anyone hands it out.':
    'Lo stato in cui deve essere la missione. Non ancora proposta viene prima che qualcuno la assegni.',
  'Equal, different, at least, at most. The last two need a number.':
    'Uguale, diverso, almeno, al massimo. Gli ultimi due richiedono un numero.',
  'Set overwrites the value, add counts up and down, clear resets it.':
    'Imposta sovrascrive il valore, somma conta in su e in giù, azzera lo riporta a zero.',
  'The value compared or written, typed as the flag holds it. Words that differ by a capital letter are different words.':
    'Il valore confrontato o scritto, digitato come lo contiene la flag. Parole che differiscono per una maiuscola sono parole diverse.',
  'With more than one test: all must hold, or one is enough.':
    'Con più di una prova: devono valere tutte, oppure ne basta una.',
  'What the player says. Keep it short: three answers share the width of the box.':
    'Cosa dice il giocatore. Tienila breve: tre risposte si dividono la larghezza del riquadro.',
  'The node this answer jumps to. Empty closes the conversation.':
    'Il nodo a cui salta questa risposta. Vuoto chiude la conversazione.',
  'Where the conversation goes when there is nothing to answer. Empty closes it. A node that goes nowhere and asks nothing interrupts the flow.':
    'Dove va la conversazione quando non c\'è nulla a cui rispondere. Vuoto la chiude. Un nodo che non porta da nessuna parte e non chiede nulla interrompe il flusso.',
  'The answer disappears once it has been chosen. Use it when the answer gives something.':
    'La risposta sparisce dopo essere stata scelta. Usalo quando la risposta dà qualcosa.',
  'What happens to the quest: offer it, tick its next step, close it.':
    'Cosa succede alla missione: proporla, segnare il passo successivo, chiuderla.',
  'The kind of change: a flag, an item, a quest, a cutscene, money. With nothing here the answer only moves the conversation on.':
    'Il tipo di cambiamento: una flag, un oggetto, una missione, una scena, denaro. Con niente qui la risposta fa solo proseguire la conversazione.',
  'Which item of the world. The list is the bag, written in the items window.':
    'Quale oggetto del mondo. L\'elenco è lo zaino, descritto nella finestra degli oggetti.',
  'How many of it: one is usual, more is a stack, for what a shop would sell.':
    'Quanti: uno è la norma, di più è una pila, per quello che venderebbe un negozio.',
  'The quest this answer touches. It must already have its giver and its steps.':
    'La missione toccata da questa risposta. Deve già avere chi la assegna e i suoi passi.',
  'The cutscene that plays here. It takes the screen for a moment.':
    'La scena che viene riprodotta qui. Prende lo schermo per un momento.',
  'Which currency. With two currencies the game never mixes them.':
    'Quale valuta. Con due valute il gioco non le mescola mai.',
  'How many coins appear or vanish. A purse never goes below zero, so a price that cannot be paid does not go through.':
    'Quante monete compaiono o spariscono. La borsa non scende sotto zero: un prezzo che non si può pagare non viene addebitato.',
  'The thread of the story this card belongs to. A thread is a name and a colour.':
    'Il filone della storia a cui appartiene questa scheda. Un filone è un nome e un colore.',
  'Hides the cards where nothing happens, leaving the choices that matter.':
    'Nasconde le schede in cui non succede nulla e lascia le scelte che contano.',
  'A value to pretend a flag has. The map then fades every card a player could no longer reach.':
    'Un valore da dare temporaneamente a una flag. La mappa attenua le schede che il giocatore non potrebbe più raggiungere.',
  'The name of this thread on the map and on the cards. Two threads need colours that stay apart.':
    'Il nome di questo filone sulla mappa e sulle schede. Due filoni hanno bisogno di colori ben distinti.',
  'The hero walks over water as over grass. Suits a map where water is only scenery.':
    'L\'eroe cammina sull\'acqua come sull\'erba. Adatto a una mappa in cui l\'acqua è solo paesaggio.',
  'The hero swims. It needs a second sprite of the hero in the water.':
    'L\'eroe nuota. Serve un secondo sprite dell\'eroe in acqua.',
  'The hero stops at the shoreline. Nothing is said.':
    'L\'eroe si ferma sulla riva e non viene detto nulla.',
  'The hero stops at the shoreline, and the action key says one line you write.':
    'L\'eroe si ferma sulla riva e il tasto azione mostra una riga scritta da te.',
  'The hero drowns and comes back where the rule says. Pair it with hearts and a place to respawn.':
    'L\'eroe affoga e torna dove dice la regola. Da abbinare ai cuori e a un punto di ritorno.',
  'Nothing can hurt the hero. There can still be fights, but nobody dies.':
    'Nulla può ferire l\'eroe. Ci possono essere comunque scontri, ma nessuno muore.',
  'Hearts, damage and death. The world needs a respawn point.':
    'Cuori, danni e morte. Il mondo ha bisogno di un punto di ritorno.',
  'A fall sends the hero back to the room where the game began.':
    'L\'eroe torna alla scena in cui è iniziato il gioco.',
  'A fall sends the hero back to the last dry ground.':
    'L\'eroe torna all\'ultimo terreno asciutto.',
  'Width of the map in cells, sixteen pixels each.':
    'Larghezza della mappa in caselle, sedici pixel ciascuna.',
  'Height of the map in cells from the top edge down, sixteen pixels each.':
    'Altezza della mappa in caselle dall\'alto verso il basso, sedici pixel ciascuna.',
  'The transition a scene uses when it does not choose one. A portal can choose its own.':
    'La transizione usata da una scena che non ne sceglie una. Un portale può sceglierne una propria.',
  'The scene a portal opens into. Staying in the same scene makes a stair or a corridor.':
    'La scena in cui si apre il portale. Restare nella stessa scena crea una scala o un corridoio.',
  'Whether a new game opens on a menu with new game and continue. Off: Play drops the player straight into the world.':
    'Se una nuova partita si apre su un menu con nuova partita e continua. Off: Gioca porta il giocatore direttamente nel mondo.',
  'How big the first scene is: one screen, a scene to walk about in, or a wide one. It can be resized later.':
    'Quanto è grande la prima scena: una schermata, una scena in cui camminare, oppure ampia. Si può ridimensionare dopo.',
  'The recipe of a body: sex, skin, hair, clothes and colours. The maker draws it, so it adds nothing to the size of the project.':
    'La ricetta di un corpo: sesso, carnagione, capelli, vestiti e colori. La disegna il programma, quindi non pesa sul progetto.',
  'Whether the player builds the hero before the game begins. Off: the hero of the world is used.':
    'Se il giocatore crea l\'eroe prima dell\'inizio. Off: si usa l\'eroe del mondo.',
  'A PNG from the folder of the project, fitted into the box. A big picture is reduced, not stretched.':
    'Un PNG dalla cartella del progetto, adattato al riquadro. Un\'immagine grande viene ridotta, non allungata.',
  'A picture shown instead of the written name. Empty uses the name of the game.':
    'Un\'immagine mostrata al posto del nome scritto. Vuoto usa il nome del gioco.',
  'The palette and the dithering of the whole picture. It changes what a player sees, not what the game does.':
    'La palette e il dithering di tutta l\'immagine. Cambia ciò che il giocatore vede, non ciò che il gioco fa.',
  'Frames the notes this track already holds, so nothing stays outside the window.':
    'Inquadra le note già presenti in questa traccia, perché nulla resti fuori dalla finestra.',
  'Whether the hero can get on this one with the action key. A mount is a character of its own.':
    'Se l\'eroe può salirci con il tasto azione. Una cavalcatura è un personaggio a sé.',
  'How fast the hero moves on it, in walking paces: two is twice as fast.':
    'Quanto veloce va l\'eroe sopra, in passi: due significa il doppio.',
  'Whether it goes on water and nowhere else: a boat yes, a horse no.':
    'Se va sull\'acqua e da nessun\'altra parte: una barca sì, un cavallo no.',
  Combat: 'Combattimento',
  Time: 'Tempo',
  Text: 'Testi',
  'Nobody fights. The game is walking, reading and looking around.':
    'Nessuno combatte. Il gioco è camminare, leggere e guardarsi intorno.',
  'The hero never takes damage.':
    'L\'eroe non subisce mai danni.',
  'No battle scene, no hearts, no foe.':
    'Nessuna scena di battaglia, nessun cuore, nessun nemico.',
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
    'Non c\'è nessun nemico: la sfida sono l\'orologio e la fatica, e la giornata finisce quando l\'eroe è spento.',
  'Harvest Moon GBC 2 — Game Boy Color, 1999':
    'Harvest Moon GBC 2 — Game Boy Color, 1999',
  'Every job costs stamina, and a night of sleep gives it back.':
    'Ogni lavoro costa energia, e una notte di sonno la restituisce.',
  'The day has hours, the week has days, the year has seasons.':
    'La giornata ha ore, la settimana ha giorni, l\'anno ha stagioni.',
  'Working past the last of the stamina sends the hero to bed, not to a game over.':
    'Lavorare oltre l\'ultima energia manda l\'eroe a letto, non a un game over.',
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
  'Where the look of this person comes from: the drawing provided with the program, or a body built here from parts.':
    'Da dove viene l\'aspetto di questa persona: il disegno fornito con il programma, oppure un corpo composto qui da più parti.',
  'The frame of the body: shoulders, hips, or neither. The letter is saved with the project; the drawing is what the letter means.':
    'La struttura del corpo: spalle, fianchi o nessuno dei due. La lettera viene salvata nel progetto; il disegno è ciò che la lettera significa.',
  'The colour of the skin, from the palette of the project. At this size a face is one flat colour.':
    'Il colore della pelle, dalla palette del progetto. A questa dimensione il viso è un colore piatto.',
  'The shape of the hair, drawn on the head pixel by pixel, so it turns with the person.':
    'La forma dei capelli, disegnata pixel per pixel sulla testa, così ruota insieme alla persona.',
  'The colour of the hair. Two people with the same head are told apart by this and by what they wear.':
    'Il colore dei capelli. Due persone con la stessa testa si distinguono per questo e per i vestiti.',
  'The top: a shirt, a robe, a jacket, nothing. It is drawn on the body, so the arms move under it.':
    'Il capo sopra: camicia, tunica, giacca, niente. È disegnato sul corpo, quindi le braccia si muovono sotto.',
  'The legs: trousers, a skirt, a robe. The walk is drawn frame by frame, so the cloth moves with the steps.':
    'Le gambe: pantaloni, gonna, tunica. Il cammino è disegnato fotogramma per fotogramma, quindi il tessuto segue i passi.',
  'The colour of the top, from the palette of the project.':
    'Il colore del capo sopra, dalla palette del progetto.',
  'The colour of the legs, from the palette of the project.':
    'Il colore delle gambe, dalla palette del progetto.',
  'The scene a new game opens on: the title with its logo and its menu. Empty drops the player straight into the world.':
    'La scena su cui si apre una nuova partita: il titolo con il logo e il menu. Vuoto porta il giocatore direttamente nel mondo.',
  'The scene that plays after New game and before the world: the logos, the story, the setup. Empty goes straight in.':
    'La scena che parte dopo Nuova partita e prima del mondo: loghi, storia, preparazione. Vuoto entra subito.',
  'What the title screen shows: the name typed in the font of the game, or a PNG from the pictures of the project.':
    'Cosa mostra la schermata del titolo: il nome scritto nel carattere del gioco, oppure un PNG dalle immagini del progetto.',
  'How big the first scene of a new project is. One screen is a room; the wide ones suit a village. Any scene can be resized later.':
    'Quanto è grande la prima scena di un nuovo progetto. Una schermata è una stanza; le più ampie vanno bene per un villaggio. Ogni scena si può ridimensionare dopo.',
  'What the hour follows: nothing (always day), the clock of the machine, or a clock of the game that turns a whole day in the seconds you choose.':
    'Cosa segue l\'ora: niente (sempre giorno), l\'orologio del computer, oppure un orologio del gioco che compie un giorno intero nei secondi scelti.',
  'The hour of the first morning. With a clock on, the light and the phase of the day start from here.':
    'L\'ora del primo mattino. Con l\'orologio attivo, la luce e la fase del giorno partono da qui.',
  'How long a whole day lasts on the clock of the game. Ninety seconds is a short day; ten minutes is a slow one.':
    'Quanto dura un giorno intero sull\'orologio del gioco. Novanta secondi è un giorno corto, dieci minuti uno lento.',
  'Whether the screen takes the colour of the hour: a cold blue at night, a warm one at dusk.':
    'Se lo schermo prende il colore dell\'ora: blu freddo di notte, caldo al tramonto.',
  'Whether the hero can be hurt. Without hearts nothing can kill the hero: there are no hit points.':
    'Se l\'eroe può subire danni. Senza cuori nulla può ucciderlo: non ci sono punti vita.',
  'How much damage the hero takes before falling. Three is the usual value; nine suits a long game.':
    'Quanti danni sopporta l\'eroe prima di cadere. Tre è il valore abituale, nove vanno bene per una partita lunga.',
  'The kind of step: words, a card, a picture, a fade, a shake, a person moving or appearing, a song, a pause. The fields under it change with it.':
    'Il tipo di passo: parole, una scheda, un\'immagine, una dissolvenza, una scossa, una persona che si muove o compare, un brano, una pausa. I campi sotto cambiano di conseguenza.',
  'The name on the dialogue box while these lines are up. Empty shows the lines with no name on them.':
    'Il nome mostrato sul riquadro del dialogo mentre ci sono queste righe. Vuoto mostra le righe senza nome.',
  'The lines of this step, one per line. The box wraps long lines; shorter lines read better.':
    'Le righe di questo passo, una per riga. Il riquadro manda a capo le righe lunghe; le righe brevi si leggono meglio.',
  'The words of this card, drawn in the title font. Keep it short: it is a title, not a paragraph.':
    'Le parole di questa scheda, disegnate nel carattere dei titoli. Tienile brevi: è un titolo, non un paragrafo.',
  'How long this step lasts. A tenth of a second is the smallest value the window accepts.':
    'Quanto dura questo passo. Un decimo di secondo è il valore minimo accettato dalla finestra.',
  'Contain keeps the whole picture inside the frame; cover fills the frame and cuts the edges. A logo usually wants contain.':
    'Contain tiene tutta l\'immagine dentro il riquadro; cover riempie il riquadro e taglia i bordi. Un logo di solito vuole contain.',
  'The colour the screen goes to: black for a cut, white for a flash.':
    'Il colore verso cui va lo schermo: nero per uno stacco, bianco per un lampo.',
  'From 0 to 10. Ten is a solid screen; five leaves the picture visible.':
    'Da 0 a 10. Dieci è uno schermo pieno, cinque lascia visibile l\'immagine.',
  'How hard the screen shakes, one to eight. Past four the picture stops being readable.':
    'Quanto forte trema lo schermo, da uno a otto. Oltre quattro l\'immagine diventa difficile da leggere.',
  'How the person arrives or leaves: a fade, a slide from one side, a grow, a shrink. It is a step of the cutscene, not a sprite.':
    'Come la persona entra o esce: dissolvenza, scorrimento da un lato, ingrandimento, rimpicciolimento. È un passo della scena, non uno sprite.',
  'The direction the person faces when the step ends.':
    'La direzione in cui guarda la persona alla fine del passo.',
  'The column of the cell, counted from the left of the scene: 0 is the first.':
    'La colonna della casella, contata da sinistra della scena: 0 è la prima.',
  'The row of the cell, counted from the top of the scene: 0 is the first.':
    'La riga della casella, contata dall\'alto della scena: 0 è la prima.',
  'The person this step is about. Only characters of the open scene are offered: a step cannot act on another scene.':
    'La persona a cui si riferisce questo passo. Si offrono solo i personaggi della scena aperta: un passo non può agire in un\'altra scena.',
  'The song this step starts. Silence stops whatever is playing.':
    'Il brano che avvia questo passo. Silenzio ferma quello in riproduzione.',
  'The direction the arrival faces. A door should not leave the hero facing a wall.':
    'La direzione in cui guarda chi arriva. Una porta non dovrebbe lasciare l\'eroe rivolto verso un muro.',
  'What the scene is for: a place to walk in, a title, a cutscene, a battle. The fields under it change with it.':
    'A cosa serve la scena: un luogo in cui camminare, un titolo, una scena filmata, una battaglia. I campi sotto cambiano di conseguenza.',
  'How this scene comes in from the one before. Empty uses the default of the project; a portal can choose its own.':
    'Come entra questa scena rispetto alla precedente. Vuoto usa il valore predefinito del progetto; un portale può sceglierne una propria.',
  'How the change looks: a fade, a wipe, a curtain, nothing. Empty uses the default of the project.':
    'Che aspetto ha il cambio: dissolvenza, tendina, sipario, niente. Vuoto usa il valore predefinito del progetto.',
  'The cutscene that plays when the player arrives, before they can move. Empty: the player arrives and can move at once.':
    'La scena che parte all\'arrivo del giocatore, prima che possa muoversi. Vuoto: il giocatore arriva e si muove subito.',
  'What this door is: a door, a stair, a cave, a tunnel, a lift, a teleport, a train, a ship. Each kind has its own sprite and its own way of working.':
    'Che cosa è questo passaggio: porta, scala, grotta, tunnel, ascensore, teletrasporto, treno, nave. Ogni tipo ha il suo sprite e il suo comportamento.',
  'The scene this path continues into. The path comes out of the opposite border, at the same distance along it.':
    'La scena in cui continua questo sentiero. Esce dal bordo opposto, alla stessa distanza lungo il bordo.',
  'The shape of the errand: fetch, find, talk, fight, deliver. The fields below follow it and the checks know what it needs.':
    'La forma della missione: recupera, trova, parla, combatti, consegna. I campi sotto la seguono e le verifiche sanno cosa serve.',
  'The person who hands out the quest. The offer is written in their conversation.':
    'Il personaggio che assegna la missione. L\'offerta si scrive nella sua conversazione.',
  'Who the errand is about: who to find, to talk to, or to beat. It cannot be the giver.':
    'Di chi parla la missione: chi trovare, con chi parlare o chi battere. Non può essere chi la assegna.',
  'The item the errand asks for. It must already exist in the bag window.':
    'L\'oggetto richiesto dalla missione. Deve già esistere nella finestra degli oggetti.',
  'What the giver hands over at the end: an item, some coins, or nothing. Nothing is an errand that only opens a door.':
    'Cosa consegna chi assegna alla fine: un oggetto, monete o niente. Niente significa che la missione apre solo una strada.',
  'The drawing of this item in the bag: a potion, a key, a letter, a gem, a leaf, a ring. The maker draws them; nothing to import.':
    'Il disegno di questo oggetto nello zaino: pozione, chiave, lettera, gemma, foglia, anello. Li disegna il programma: non c\'è nulla da importare.',
  'The pocket of the bag that holds it. Quest items take no space and cannot be dropped.':
    'La tasca dello zaino che lo contiene. Gli oggetti di missione non occupano spazio e non si possono buttare.',
  'What the action key does with this item from the bag: heal, show a line, or nothing.':
    'Cosa fa il tasto azione con questo oggetto dallo zaino: cura, mostra una riga, oppure niente.',
  'How many are in the bag when a new game begins. Zero means the world has to give it.':
    'Quanti ce ne sono nello zaino all\'inizio di una nuova partita. Zero significa che deve arrivare dal mondo.',
  'What the hero says when the item is used. One line, and a second one for what happens next.':
    'Cosa dice l\'eroe quando usa l\'oggetto: una riga, e una seconda per quello che succede dopo.',
  'The sign beside the amount, one or two characters: a coin, a gem, a ticket.':
    'Il segno accanto alla cifra, uno o due caratteri: una moneta, una gemma, un gettone.',
  'The shape of the bag: a plain list, a shelf of boxes, or pockets with a count on each.':
    'La forma dello zaino: elenco semplice, ripiano a caselle, oppure tasche con il conteggio.',
  'How many kinds of thing the bag holds, not how many of each. Quest items have a pocket of their own.':
    'Quanti tipi di oggetto entrano nello zaino, non quante copie. Gli oggetti di missione hanno una tasca propria.',
  'The name in the bar above the map, in the lists of portals and in the checks.':
    'Il nome mostrato sopra la mappa, negli elenchi dei portali e nelle verifiche.',
  'The name of this currency in the bag, in the checks and in what an answer gives.':
    'Il nome di questa valuta nello zaino, nelle verifiche e in ciò che dà una risposta.',
  'The name in the journal and in the quest list: what the giver calls it.':
    'Il nome nel diario e nell\'elenco delle missioni: come la chiama chi la assegna.',
  'How many of these the purse holds when a new game begins.':
    'Quante di queste monete ci sono nella borsa all\'inizio di una nuova partita.',
  'What is wrong': 'Cosa non va',
  'View': 'Vista',
  'Opened: {name}.': 'Aperta: {name}.',
  'No issues found in this project.':
    'Nessun problema trovato nel progetto.',
  'One issue.':
    'Un problema.',
  '{count} issues.':
    '{count} problemi.',
  '{count} more: open Checks.':
    'Altri {count}: apri Verifiche.',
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
