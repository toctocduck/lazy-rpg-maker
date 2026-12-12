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
  Place: 'Posiziona',
  'Drag to paint': 'Trascina per dipingere',
  'Right click to erase': 'Tasto destro per cancellare',
  'Wheel to zoom': 'Rotella per lo zoom',
  'Drag a character to move it': 'Trascina un personaggio per spostarlo',

  // La scheda di destra
  'Nothing selected.': 'Niente selezionato.',
  'Pick a ground on the left and drag on the map.':
    'Scegli un terreno a sinistra e trascina sulla mappa.',
  'Pick a character and click: they already have something to say.':
    'Scegli un personaggio e fai clic: ha già qualcosa da dire.',
  'Press Play whenever you want. There is no save button: it saves itself.':
    'Premi Gioca quando vuoi. Non c\'è il pulsante Salva: si salva da solo.',
  'Start over': 'Ricomincia da zero',
  'Starter village': 'Il villaggio iniziale',
  'This is the character you walk around with.': 'È il personaggio con cui cammini.',
  'What they say': 'Cosa dice',
  'One sentence per line.': 'Una frase per riga.',
  'One sentence per line, at most {max}.': 'Una frase per riga, al massimo {max}.',
  'Remove from the world': 'Toglilo dal mondo',
  'New empty world. Undo brings the old one back.':
    'Mondo nuovo e vuoto. Con Annulla torni a quello di prima.',
  'The starter village is back.': 'Il villaggio iniziale è tornato.',
  'Project loaded: {name}': 'Progetto caricato: {name}',
  'That file does not look like a project.': 'Quel file non sembra un progetto.',

  // Barra di stato e salvataggio
  '{cols}×{rows} tiles · {painted} painted · {characters} characters · portals {portals} · scenes {scenes}':
    '{cols}×{rows} caselle · {painted} dipinte · {characters} personaggi · portali {portals} · scene {scenes}',
  'Saving…': 'Sto salvando…',
  Saved: 'Salvato',
  'Could not save': 'Non riesco a salvare',
  'Restored what you were doing': 'Ho ripreso da dove eri rimasto',

  // Modalità Gioca
  'Arrows, WASD or a controller': 'Frecce, WASD o il controller',
  'Enter or A to talk, and to choose': 'Invio o A: parla e sceglie',
  'Without a mouse: arrows move the cursor, space paints, X erases.':
    'Senza mouse: le frecce muovono il cursore, spazio dipinge, X cancella.',
  'Back to the editor': 'Torna all\'editor',

  // Informazioni
  'A tiny role playing game maker for people who cannot be bothered.':
    'Un piccolo creatore di giochi di ruolo per chi non ha voglia.',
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
  'A portal or a scene can pick its own; this is what they use when they do not.':
    'Un portale o una scena possono sceglierne una propria; questa è quella che usano quando non lo fanno.',
  Rooms: 'Stanze',
  'A room is a rectangle of the map where the camera stays: the inside of a house, a cave, a shop. Reach it with a portal.':
    'Una stanza è un rettangolo della mappa dove resta la telecamera: l\'interno di una casa, una grotta, un negozio. Ci si arriva con un portale.',
  'Add a room': 'Aggiungi una stanza',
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
  'The train carries you away, and the fields go by.':
    'Il treno ti porta via, e i campi scorrono.',
  'The ferry rocks all the way across the water.': 'Il traghetto dondola per tutta la traversata.',
  'The bus rattles on to the next stop.': "L'autobus sferraglia fino alla fermata dopo.",
  'The taxi takes the shortest way there.': 'Il taxi prende la strada più corta.',
  'All aboard.': 'Tutti a bordo.',
  'A way of travelling, not a place: the player gets in, the trip goes by, the player gets out.':
    'Un modo di viaggiare, non un posto: il giocatore sale, il viaggio passa, il giocatore scende.',
  'The inside': "L'interno",
  'It opens into the room {name}.': 'Si apre nella stanza {name}.',
  'Cabins are more rooms: place a door inside this one and point it at them.':
    'Le cabine sono altre stanze: metti una porta dentro questa e puntala verso di loro.',
  'A ship opens into a room of its own: this cell is in the open world.':
    'Una nave si apre in una stanza sua: questa casella è nel mondo aperto.',
  'Make the inside of the ship': "Crea l'interno della nave",
  'A ship needs a room to open into.': 'Una nave ha bisogno di una stanza in cui aprirsi.',
  'The deck': 'Il ponte',

  // Il menu del gioco e i salvataggi
  'The menu of the game': 'Il menu del gioco',
  'How the menu opens': 'Come si apre il menu',
  'A panel on the side': 'Un riquadro di lato',
  'The whole screen': 'Tutto lo schermo',
  'M or Start opens it: the bag, the journal, saving and loading.':
    'Si apre con M o Start: la borsa, il diario, salvare e caricare.',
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
  'A portal is a wizard: pick the cell, then where it comes out.':
    'Un portale è una procedura guidata: scegli la cella, poi dove esce.',
  'Pick a kind, then a cell: the wizard asks where it comes out.':
    'Scegli un tipo, poi una cella: la procedura guidata chiede dove esce.',
  'Scene on arrival': 'Scena all\'arrivo',
  'Remove the portal': 'Togli il portale',

  // Le scene
  Scenes: 'Scene',
  'Scene {n}': 'Scena {n}',
  'A scene is a cutscene: what happens, in order, while the player watches.':
    'Una scena è una cutscene: cosa succede, in ordine, mentre il giocatore guarda.',
  'New scene': 'Nuova scena',
  'Delete the scene': 'Elimina la scena',
  'Transition of the scene': 'Transizione della scena',
  'No scenes yet. A scene is a cutscene: a list of things that happen, one after the other.':
    'Nessuna scena. Una scena è una cutscene: un elenco di cose che succedono, una dopo l\'altra.',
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
  'A scene never edits the world: what it makes appear or disappear is put back when it ends. A walk, on the other hand, does move the character.':
    'Una scena non modifica il mondo: quello che fa comparire o scomparire torna com\'era quando finisce. Un cammino, invece, sposta davvero il personaggio.',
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
  'An item is a name, a drawing and what happens when you use it. Nothing weighs anything: the bag counts kinds, not kilos.':
    'Un oggetto è un nome, un disegno e quello che succede quando lo usi. Niente pesa: la borsa conta i tipi, non i chili.',
  'Looks like': 'Sembra',
  'Where it lives': 'Dove sta',
  'When used': 'Se lo usi',
  'How many at the start': 'Quanti all\'inizio',
  'What it says': 'Cosa dice',
  'Add an item': 'Aggiungi un oggetto',
  'The bag': 'La borsa',
  'How it looks': 'Come si vede',
  'How many kinds fit': 'Quanti tipi ci stanno',
  'Quest things never take a place and never leave the bag, however full it is.':
    'Le cose di missione non occupano posto e non escono mai dalla borsa, per quanto sia piena.',
  Money: 'Soldi',
  'This world uses coins': 'Questo mondo usa le monete',
  'As many kinds of coin as you like: money and tokens, in one purse.':
    'Quanti tipi di moneta vuoi: soldi e gettoni, in una borsa sola.',
  Symbol: 'Simbolo',
  'At the start': 'All\'inizio',
  'Add a kind of coin': 'Aggiungi un tipo di moneta',
  'Item {n}': 'Oggetto {n}',
  'It is what it is.': 'È quello che è.',
  'Coin {n}': 'Moneta {n}',
  'Nothing: just something to talk to': 'Niente: solo qualcosa con cui parlare',
  'Coins: {name}': 'Monete: {name}',
  'What it holds': 'Cosa contiene',
  'How many': 'Quanti',
  'It is given once: after that, it is just a thing to talk to.':
    'Viene dato una volta sola: dopo è solo una cosa con cui parlare.',
  'Add an item in the Bag window to put something in here.':
    'Aggiungi un oggetto nella finestra Borsa per metterci qualcosa dentro.',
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
  'It must open something, somewhere.': 'Dovrà pur aprire qualcosa, da qualche parte.',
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
  'The page cannot be shown here: it opens in your browser.':
    'Qui la pagina non si può mostrare: si apre nel browser.',
  'Free, and it does not keep a profile of you': 'Gratis, e non tiene un profilo di te',
  'By Mistral AI': 'Di Mistral AI',
  'By Anthropic': 'Di Anthropic',
  'By Google': 'Di Google',
  'By OpenAI': 'Di OpenAI',

  // Il portale guidato
  'New portal': 'Nuovo portale',
  'Kind of way out': 'Tipo di uscita',
  'Edge of the map': 'Bordo della mappa',
  'From {col},{row}: {where}': 'Da {col},{row}: {where}',
  'the open world': 'il mondo aperto',
  'An edge portal has to sit on the border of a room: this cell is in the open world.':
    'Un portale di bordo deve stare sul bordo di una stanza: questa cella è nel mondo aperto.',
  'There is no other room to continue into yet.': 'Non c\'è ancora un\'altra stanza in cui continuare.',
  'Continues into': 'Continua in',
  'Where it comes out': 'Dove esce',
  'Click on the map, or type the numbers below.': 'Clicca sulla mappa, oppure scrivi i numeri qui sotto.',
  'Looking': 'Direzione',
  'It comes out at {col},{row} of {room}, looking {direction}.':
    'Esce a {col},{row} di {room}, guardando verso {direction}.',
  'That cell is solid: you would arrive inside a wall.': 'Quella cella è solida: arriveresti dentro un muro.',
  'A portal that comes out where it starts goes nowhere.': 'Un portale che esce dove entra non porta da nessuna parte.',
  'There is already a portal on this cell.': 'C\'è già un portale su questa cella.',
  Cancel: 'Annulla',
  'Create the portal': 'Crea il portale',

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
  Checks: 'Controlli',
  'Nothing to report: the world is consistent.': 'Niente da segnalare: il mondo è coerente.',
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
  'Portal {id} comes out on solid ground at {col},{row}.':
    'Il portale {id} esce su terreno solido a {col},{row}.',
  'Portal {id} comes out where it starts.': 'Il portale {id} esce dove entra.',
  'Two portals sit on the same cell ({cell}): {first} and {second}.':
    'Due portali stanno sulla stessa cella ({cell}): {first} e {second}.',
  'The edge portal {id} is not on the border of a room.': 'Il portale di bordo {id} non è sul bordo di una stanza.',
  'The hero walks on water. Make sure that is what you want.': 'L\'eroe cammina sull\'acqua. Assicurati che sia quello che vuoi.',
  'Nothing in this world can hurt the hero, so the hearts will never go down.':
    'Niente in questo mondo può ferire l\'eroe, quindi i cuori non scenderanno mai.',
  'Drowning sends the hero back to the start, however far they had walked.':
    'L\'annegamento riporta l\'eroe all\'inizio, per quanta strada abbia fatto.',
  'The scene {name} is not used by any portal.': 'La scena {name} non è usata da nessun portale.',

  // Il combattimento: le quindici meccaniche e le scene che si portano dietro
  'Battle':
    'Battaglia',
  'What kind of scene':
    'Che tipo di scena',
  'A battle scene is played by talking to a foe. Pick it in the character card, under Fight scene.':
    'Una scena di battaglia parte quando si parla con un nemico. La scegli nella scheda del personaggio, sotto Scena di scontro.',
  '{name} is played out in a battle scene, and there is none yet.':
    'Si gioca in una scena di battaglia, e non ce n\'è ancora una: {name}.',
  '{name} is a battle scene, but this world has no fighting.':
    '{name} è una scena di battaglia, ma in questo mondo non si combatte.',
  '{name} needs something that can hurt the hero, but health is off.':
    '{name} ha bisogno di qualcosa che possa ferire l\'eroe, ma i cuori sono spenti.',
  'The battle scene {name} has nobody in it.':
    'La scena di battaglia {name} non ha nessuno dentro.',
  '{name} fights in {scene} and has no combat sprite.':
    '{name} combatte in {scene} e non ha uno sprite di combattimento.',
  'A fight':
    'Uno scontro',
  'A story beat':
    'Un momento di storia',
  'A battle sheet for every creature that fights':
    'Un foglio di battaglia per ogni creatura che combatte',
  'A battle sheet for every weapon and every foe':
    'Un foglio di battaglia per ogni arma e per ogni nemico',
  'A battle sheet for the arena and what moves inside it':
    'Un foglio di battaglia per l\'arena e per ciò che si muove dentro',
  'No extra art: no fight needs a sprite of its own':
    'Nessuna arte in più: nessuno scontro vuole uno sprite tutto suo',
  'How this world fights':
    'Come si combatte in questo mondo',
  'Fighting style':
    'Stile di combattimento',
  'What it needs from you:':
    'Cosa chiede a te:',
  'The fight is played in the scene {name}. It is a scene like the others: edit it in the Scenes window.':
    'Lo scontro si gioca nella scena {name}. È una scena come le altre: la modifichi dalla finestra Scene.',
  'This mechanic plays out in a scene, not on the map.':
    'Questa meccanica si gioca in una scena, non sulla mappa.',
  'Make the battle scene':
    'Crea la scena di battaglia',
  'No battle scene: this fight happens on the map itself.':
    'Nessuna scena di battaglia: questo scontro avviene sulla mappa stessa.',
  'The fight':
    'Lo scontro',
  '{name} is ready: it is in the Scenes window.':
    'Fatto: {name} è nella finestra Scene.',
  'Combat sprite':
    'Sprite di combattimento',
  'No fight: this one talks':
    'Nessuno scontro: questo parla',
  'Fight scene':
    'Scena di scontro',
  'Talking to this one starts the fight instead of a conversation.':
    'Parlare con questo fa partire lo scontro invece di un discorso.',
  'First it hands over what it holds, then it fights.':
    'Prima consegna quello che ha dentro, poi combatte.',
  'No battle scene yet: make one in the Rules window, then come back.':
    'Non c\'è ancora una scena di battaglia: creala nella finestra Regole e poi torna qui.',
  'No fighting at all':
    'Nessun combattimento',
  'Nobody fights: the game is walking, reading and looking around.':
    'Nessuno combatte: il gioco è camminare, leggere e guardarsi intorno.',
  'Turns, types and capture':
    'Turni, tipi e cattura',
  'One against one, weaknesses and resistances, four moves each, and a weakened foe can be kept instead of beaten.':
    'Uno contro uno, debolezze e resistenze, quattro mosse a testa, e un nemico indebolito si può tenere invece di batterlo.',
  'Types and weaknesses':
    'Tipi e debolezze',
  'Four moves per creature':
    'Quattro mosse per creatura',
  'Status changes':
    'Alterazioni di stato',
  'Capture a weakened foe':
    'Catturare un nemico indebolito',
  'Action with two items on keys':
    'Azione con due oggetti sui tasti',
  'The fight happens on the map: position, a shield to push blows back, and two items on two keys.':
    'Lo scontro avviene sulla mappa: posizione, uno scudo per respingere i colpi e due oggetti su due tasti.',
  'A shield':
    'Uno scudo',
  'Two items on two keys':
    'Due oggetti su due tasti',
  'A tool for each kind of foe':
    'Un attrezzo per ogni tipo di nemico',
  'Days, stamina and no enemies':
    'Giorni, stanchezza e nessun nemico',
  'The challenge is the clock and the fatigue, not a monster.':
    'La sfida è l\'orologio e la fatica, non un mostro.',
  'Stamina':
    'Stanchezza',
  'Days and seasons':
    'Giorni e stagioni',
  'Crops and animals':
    'Colture e animali',
  'Billiard physics':
    'Fisica da biliardo',
  'A closed arena where the hero is the ball: aim, charge, bounce.':
    'Un\'arena chiusa dove l\'eroe è la biglia: mira, carica, rimbalza.',
  'Aim and power':
    'Mira e potenza',
  'A closed arena':
    'Un\'arena chiusa',
  'Bounces and traps':
    'Rimbalzi e trappole',
  'Cards on a shared time bar':
    'Carte su una barra del tempo condivisa',
  'Moves come from a hand of cards, and the shared bar can be read to cut an enemy attack in half.':
    'Le mosse vengono da una mano di carte, e la barra condivisa si può leggere per spezzare a metà l\'attacco di un nemico.',
  'A hand of cards':
    'Una mano di carte',
  'A shared time bar':
    'Una barra del tempo condivisa',
  'Interruptions':
    'Interruzioni',
  'Tactical steps, organic growth':
    'Passi tattici, crescita organica',
  'Move inside a small area to aim your spells; no experience points, you grow by doing the thing.':
    'Ti muovi in un\'area ristretta per mirare le magie; niente punti esperienza, si cresce facendo la cosa.',
  'A bounded arena':
    'Un\'arena delimitata',
  'Spell range':
    'Raggio delle magie',
  'Growth by action':
    'Crescere con le azioni',
  'Talk, recruit, fuse':
    'Parla, recluta, fondi',
  'Two lines of fighters, monsters you can talk into joining, and allies that fuse instead of levelling.':
    'Due file di combattenti, mostri da convincere a unirsi e alleati che si fondono invece di salire di livello.',
  'Two lines':
    'Due file',
  'Talk to the foe':
    'Parlare al nemico',
  'Fuse two allies':
    'Fondere due alleati',
  'Nine slots and synergies':
    'Nove posti e sinergie',
  'Nine fighters on a 3x3 grid: the position decides who strikes and which elements combine.':
    'Nove combattenti su una griglia 3x3: la posizione decide chi colpisce e quali elementi si combinano.',
  'A 3x3 grid':
    'Una griglia 3x3',
  'Nine fighters':
    'Nove combattenti',
  'Element combos':
    'Combinazioni di elementi',
  'Every key does one thing':
    'Ogni tasto fa una cosa',
  'No menus: attack, dodge and spells sit on the keys, and it is about reflexes.':
    'Niente menu: attacco, schivata e magie stanno sui tasti, e conta il riflesso.',
  'Attack on a key':
    'Attacco su un tasto',
  'Dodge on a key':
    'Schivata su un tasto',
  'Spells on keys':
    'Magie sui tasti',
  'A moving cursor, one press':
    'Un cursore che scorre, una pressione',
  'A first person bar slides over the foe: press at the right moment, and the distance decides the reward.':
    'Una barra in prima persona scorre sul nemico: premi al momento giusto, e la distanza decide la ricompensa.',
  'A first person view':
    'Una vista in prima persona',
  'A sliding cursor':
    'Un cursore che scorre',
  'Distance as reward':
    'La distanza come ricompensa',
  'Walking, then a brawl':
    'Prima si cammina, poi si mena',
  'Exploration, then a locked arena where you punch your way through a wave.':
    'Esplorazione, poi un\'arena chiusa dove ti apri la strada a pugni tra un\'ondata.',
  'A locked arena':
    'Un\'arena chiusa',
  'Punches':
    'Pugni',
  'Waves of foes':
    'Ondate di nemici',
  'Every step moves everyone':
    'Ogni passo muove tutti',
  'Turn by turn, but the world moves with you: one step, and every enemy takes one too.':
    'Un turno alla volta, ma il mondo si muove con te: un passo, e ogni nemico ne fa uno.',
  'Steps as turns':
    'I passi come turni',
  'Enemies that answer':
    'Nemici che rispondono',
  'A sport with statistics':
    'Uno sport con le statistiche',
  'A match played like a battle, with power, spin and speed growing with experience.':
    'Una partita giocata come una battaglia, con potenza, effetto e velocità che crescono con l’esperienza.',
  'A match':
    'Una partita',
  'Power, spin and speed':
    'Potenza, effetto e velocità',
  'Special shots':
    'Colpi speciali',
  'Swords that are also keys':
    'Spade che sono anche chiavi',
  'Charged strikes and elemental blades that open the way as much as they cut.':
    'Colpi caricati e lame elementali che aprono la strada oltre a tagliare.',
  'Charged strikes':
    'Colpi caricati',
  'Elemental blades':
    'Lame elementali',
  'Blades that open doors':
    'Lame che aprono porte',

  // Le righe che una scena di battaglia si porta dietro appena creata
  'A fight starts.': 'Uno scontro comincia.',
  'The fight is over.': 'Lo scontro è finito.',
  'Here it comes.': 'Eccolo che arriva.',
  'It is over.': 'È finita.',
  'Ready?': 'Pronti?',

  // L'apertura: le card, il menu e il salvataggio
  'A card of words': 'Una scritta a tutto schermo',
  'The words on the card': 'Le parole sullo schermo',
  '{name} is a second opening scene, and only the first one is played.':
    '{name} è una seconda scena di apertura, e si gioca solo la prima.',
  'Made with Lazy RPG Maker': 'Fatto con Lazy RPG Maker',
  Continue: 'Continua',
  'New game': 'Nuova partita',
  Opening: 'Apertura',
  'The opening': "L'apertura",
  'The opening is played before the menu: logos, title cards, a thank you. Only the first one counts.':
    "L'apertura si gioca prima del menu: loghi, scritte, un grazie. Conta solo la prima.",
  'How the game opens': 'Come si apre il gioco',
  'Straight into the world': 'Dritto nel mondo',
  'The menu: new game or continue': 'Il menu: nuova partita o continua',
  'After a new game': 'Dopo una nuova partita',
  'Nothing: the game begins': 'Niente: comincia il gioco',
  'It opens with {name}: logos and cards, edited in the Scenes window.':
    "Si apre con {name}: loghi e scritte, da modificare nella finestra Scene.",
  'No opening scene: the game begins without a card first.':
    'Nessuna scena di apertura: il gioco comincia senza una scritta prima.',
  'Make the opening scene': "Crea la scena d'apertura",

  // Le missioni
  'The quest {name} has nothing to say: write what the giver asks for.':
    'La missione {name} non ha niente da dire: scrivi cosa chiede chi la offre.',
  '{name} hands out two quests: only {other} will be offered.':
    '{name} offre due missioni: verrà offerta solo {other}.',
  'The quest {name} asks to beat {target}, who has no battle scene.':
    'La missione {name} chiede di battere {target}, che non ha una scena di battaglia.',
  'Nothing in this world gives {item}, so the quest {name} cannot be finished.':
    'Niente in questo mondo dà {item}, quindi la missione {name} non si può finire.',
  'Thank you.': 'Grazie.',
  'Who asks for what': 'Chi chiede cosa',
  'A quest is a giver, an errand and three lines: the offer, the reminder while it is open, and the thanks. The game picks the right line by itself.':
    'Una missione è un incaricato, un compito e tre battute: la proposta, il promemoria mentre è aperta, e il ringraziamento. Il gioco sceglie la battuta giusta da solo.',
  'No quests yet.': 'Nessuna missione, per ora.',
  'Given by': 'La dà',
  'At the end:': 'Alla fine:',
  'When they ask': 'Quando la chiede',
  'While you are at it': 'Mentre ci sei dietro',
  'When you bring it back': 'Quando la riporti',
  'New quest': 'Nuova missione',
  'A quest needs somebody to give it: place a character first.':
    'Una missione ha bisogno di qualcuno che la dia: prima posa un personaggio.',
  'The errand': "L'incarico",
  'Step {n} of 3': 'Passo {n} di 3',
  'What kind of errand': 'Che tipo di incarico',
  'Who gives it': 'Chi la dà',
  'This needs a second character in the world.': 'Serve un secondo personaggio nel mondo.',
  'Who it is about': 'Di chi si tratta',
  'This needs an item in the bag window first.': 'Serve prima un oggetto nella finestra Borsa.',
  'Which thing': 'Quale cosa',
  'The cell to reach: the map is {cols} × {rows} cells.':
    'La casella da raggiungere: la mappa è {cols} × {rows} caselle.',
  'Three moments, three little speeches. Empty is allowed.':
    'Tre momenti, tre battute. Vuoto va bene.',
  'Nothing: a thank you': 'Niente: un grazie',
  Item: 'Oggetto',
  Coins: 'Monete',
  'What they give': 'Cosa dà',
  Back: 'Indietro',
  Next: 'Avanti',
  'Make the quest': 'Crea la missione',
  '{name} is ready: it is in the Quests window.': '{name} è pronta: la trovi nella finestra Missioni.',
  Quests: 'Missioni',

  // La missione del villaggio iniziale
  'The old key': 'La vecchia chiave',
  'The old key is still in that chest, somewhere past the water.':
    "La vecchia chiave è ancora in quel baule, da qualche parte oltre l'acqua.",
  'Bring it to me and I will pay you.': 'Portamela e ti pago.',
  'Past the bridge, in the meadow. The chest is there.':
    'Oltre il ponte, nel prato. Il baule è lì.',
  'That is the one. Here, for your trouble.': 'È proprio quella. Tieni, per il disturbo.',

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
  'A language change reopens the window, so every corner speaks it.':
    'Cambiando lingua la finestra si riapre, così ogni angolo la parla.',
  'The helper in the corner': "L'aiutante nell'angolo",
  'Show the helper': "Mostra l'aiutante",
  'No helper': "Niente aiutante",
  'The palettes are the well known schemes; the values are colours, and nothing else comes with them.':
    "Le palette sono gli schemi che tutti conoscono; i valori sono colori, e non arriva nient'altro con loro.",

  // Le schede della finestra Regole
  'Water and life': 'Acqua e vita',
  'The hour': "L'ora",
  'The menu': 'Il menu',
  'The words': 'Le parole',
  'How the day goes by': 'Come passa la giornata',
  'No clock: always day': 'Nessun orologio: sempre giorno',
  'The clock of the machine': "L'orologio della macchina",
  "The game's own clock": "L'orologio del gioco",
  'Morning from 4 to 10, day until 18, night for the rest: the same hours the little cartridges kept.':
    'Mattina dalle 4 alle 10, giorno fino alle 18, notte per il resto: le stesse ore che tenevano le cartucce.',
  'The hour a new game starts at': "L'ora in cui comincia una partita nuova",
  'Seconds for a whole day': 'Secondi per un giorno intero',
  'Change the light with the hour': "Cambia la luce con l'ora",
  'Yes: night is darker': 'Sì: la notte è più scura',
  'No: the light never changes': 'No: la luce non cambia mai',
  'The journal': 'Il diario',
  'Yes: a page with the errands in it': 'Sì: una pagina con gli incarichi',
  'No journal': 'Nessun diario',
  'The player opens it with J: what is done, what is waiting, what is behind.':
    'Il giocatore lo apre con J: cosa è fatto, cosa aspetta, cosa è passato.',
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
  'The pixel faces are drawn by the maker itself: no files, nothing to license, nothing to credit.':
    'I caratteri pixel sono disegnati dal maker stesso: nessun file, niente da licenziare, niente da citare.',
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
  'The title points at a logo that is not in this world any more.':
    'Il titolo punta a un logo che non è più in questo mondo.',
  'That picture is {width}×{height}: the most a scene can hold is 4096 pixels a side.':
    "Quell'immagine è {width}×{height}: il massimo che una scena tiene è 4096 pixel per lato.",
  'Finish of the screen': 'Finitura dello schermo',
  'Eight colours, like a Color screen': 'Otto colori, come uno schermo Color',
  'Four greens, like a Game Boy': 'Quattro verdi, come un Game Boy',
  'Clean, as drawn': 'Pulita, come disegnata',
  'A finish is a card laid over every frame the game draws: the eight colours keep the hues and dither the shades between them, the four greens turn it into a Game Boy. Clean, nothing is between you and the drawing.':
    'La finitura è una carta appoggiata su ogni fotogramma del gioco: gli otto colori tengono le tinte e retinano le sfumature fra loro, i quattro verdi lo trasformano in un Game Boy. Pulita, fra te e il disegno non c\'è niente.',
  'This world already carries {count} pictures: that is the most a project holds.':
    'Questo mondo porta già {count} immagini: è il massimo che un progetto tiene.',
  'The hero the world drew': 'L\'eroe disegnato dal mondo',
  'The player chooses who walks in': 'Chi gioca sceglie chi entra in scena',
  'Who makes the hero': 'Chi fa l\'eroe',
  'A new game opens with the maker of heroes: body, skin, hair, clothes, and a recipe that stays in the save.':
    'Una nuova partita si apre con il creatore di eroi: corpo, carnagione, capelli, vestiti, e una ricetta che resta nel salvataggio.',
  'M · broad shoulders': 'M · spalle larghe',
  'F · narrow waist, wide hips': 'F · vita stretta, fianchi larghi',
  'N · a machine, or a suit of armour': 'N · una macchina, o un\'armatura',
  Nothing: 'Niente',
  'Skin {n}': 'Carnagione {n}',
  'Colour {n}': 'Colore {n}',
  'On the body': 'Sul busto',
  'Its colour': 'Il suo colore',
  'On the legs': 'Sulle gambe',
  'Another one, at random': 'Un altro, a caso',
  'Begin the story': 'Comincia la storia',
  'Who is walking into this story?': 'Chi entra in questa storia?',
  'Enter: choose · Up and down: the other rows': 'Invio: scegli · Su e giù: le altre righe',
  'Left and right: the choice · Enter: the next row': 'Sinistra e destra: la scelta · Invio: la riga dopo',
  Speaking: 'La voce',
  Voice: 'Voce',
  'As the body says': 'Come dice il corpo',
  'M — deeper': 'M — più profonda',
  'F — lighter': 'F — più acuta',
  'N — neutral': 'N — neutra',
  'Voice: on': 'Voce: sì',
  'Voice: off': 'Voce: no',
  'Voices in the game': 'Voci nel gioco',
  'Silent: the box is read, not spoken': 'Muta: il riquadro si legge, non si ascolta',
  'Voices: the game reads its lines aloud': 'Voci: il gioco legge le sue battute ad alta voce',
  'Every character speaks with the voice their letter gives them: M deeper, F lighter, N neutral. The player can turn them off in the menu of the game.':
    'Ogni personaggio parla con la voce che gli dà la sua lettera: M più profonda, F più acuta, N neutra. Chi gioca può spegnerle dal menu di gioco.',
  'The voices are the ones the system already has: nothing is downloaded, and nothing is packed into the game.':
    'Le voci sono quelle che il sistema ha già: non si scarica nulla e nulla viene impacchettato nel gioco.',
  'Which of the three letters reads this character aloud: M deeper, F lighter, N neutral. Empty means the body they wear decides, and a character without a doll follows their kind.':
    'Quale delle tre lettere legge ad alta voce questo personaggio: M più profonda, F più acuta, N neutra. Vuoto significa che decide il corpo che indossa, e un personaggio senza bambola segue il suo tipo.',
  'Whether the game reads the box aloud with the voices the system already has. Nothing is downloaded and nothing is exported with the game; the player can turn them off from the menu of the game.':
    "Se il gioco legge il riquadro ad alta voce con le voci che il sistema ha già. Non si scarica nulla e nulla viene esportato col gioco; chi gioca può spegnerle dal menu di gioco.",
  'The letter the helper speaks with: the same three the characters use. M deeper, F lighter, N in the middle, like a small machine.':
    "La lettera con cui parla l'aiutante: le stesse tre dei personaggi. M più profonda, F più acuta, N in mezzo, come una piccola macchina.",
  'The voices are the ones your system already has: nothing is downloaded and nothing leaves the machine.':
    'Le voci sono quelle che il sistema ha già: non si scarica nulla e nulla esce dalla macchina.',
  'The title of the game: it is the first thing a player reads, the name of the screen and the name of the file you export.':
    'Il titolo del gioco: è la prima cosa che legge chi gioca, il nome della schermata e il nome del file che esporti.',
  'Water is only a tile painted on the map; what it means is a rule of the whole project, chosen here. Pick what happens when the hero touches it, then paint water freely.':
    "L'acqua è solo una tessera dipinta sulla mappa; quello che significa è una regola di tutto il progetto, scelta qui. Decidi cosa succede quando l'eroe la tocca, poi dipingi acqua liberamente.",
  'Where a hero who fell comes back to: the start of the map, a bed, a save point of yours. A game that kills twice is a game that lies, so choose one place and keep it.':
    "Dove torna un eroe che è caduto: l'inizio della mappa, un letto, un punto di salvataggio tuo. Un gioco che uccide due volte è un gioco che mente: scegli un posto e tienilo.",
  'The mechanic of every fight in this world. It changes what you have to draw, what the player does with their fingers, and the panels of the game: choose it before the creatures, not after.':
    'La meccanica di ogni scontro in questo mondo. Cambia cosa devi disegnare, cosa fa chi gioca con le dita e i pannelli del gioco: sceglila prima delle creature, non dopo.',
  'A page of errands, opened with J. It is built from the quests you wrote, so nothing has to be kept twice.':
    'Una pagina di incarichi, che si apre con J. È costruita dalle missioni che hai scritto, così niente va tenuto due volte.',
  'The menu of the game: the bag, the journal, the save. A panel on the side is quieter; the whole screen is how a handheld did it in 1998.':
    'Il menu del gioco: lo zaino, il diario, il salvataggio. Un pannello di lato è più discreto; tutto lo schermo è come faceva una console portatile nel 1998.',
  'The box around every line of dialogue. It is the surface a player looks at the most, so it is worth the one minute it takes.':
    'Il riquadro intorno a ogni battuta. È la superficie che chi gioca guarda di più: vale il minuto che costa.',
  'The typeface of the whole game. The three pixel faces are drawn by this maker, one pixel at a time: no file, no licence, nothing to credit, and they survive the export.':
    "Il carattere di tutto il gioco. I tre caratteri pixel sono disegnati da questo maker, pixel per pixel: nessun file, nessuna licenza, niente da citare, e sopravvivono all'esportazione.",
  'A small set of sizes, so titles, dialogues and menus stay in proportion. The pixel faces are drawn at whole scales: the size is rounded to the nearest one that keeps squares square.':
    'Un piccolo set di dimensioni, perché titoli, dialoghi e menu restino in proporzione. I caratteri pixel sono disegnati a scale intere: la dimensione viene arrotondata a quella che tiene quadrati i quadrati.',
  'The colour of the words inside the box. Read your own dialogue on the box before you paint twelve scenes with it.':
    'Il colore delle parole dentro il riquadro. Leggi un tuo dialogo sul riquadro prima di dipingere dodici scene con quel colore.',
  'The language of the editor only. Each project has its own language for its texts, and a game can be in English while the workshop is in Italian.':
    "Solo la lingua dell'editor. Ogni progetto ha la sua lingua per i testi, e un gioco può essere in inglese mentre l'officina è in italiano.",
  'The colours of the window you work in. It is your taste and nothing else: palettes are named after the schemes they come from, and none of them reaches the game.':
    'I colori della finestra in cui lavori. È solo questione di gusto: le palette portano il nome dello schema da cui vengono e nessuna arriva al gioco.',
  'This wisp. Hide it and the corner is yours; the button can hide as well, and then the helper is gone until you come back here.':
    "Questo fuoco fatuo. Nascondilo e l'angolo è tuo; anche il pulsante può sparire, e allora l'aiutante resta via finché non torni qui.",
  'Reads this note with a voice of your operating system: nothing is downloaded. If the list has no voice for your language, the note stays quiet.':
    "Legge questa nota con una voce del tuo sistema operativo: non si scarica nulla. Se l'elenco non ha una voce per la tua lingua, la nota resta muta.",
  'When the note is not enough: it opens the panel of the assistants. The helper itself never calls a server.':
    "Quando la nota non basta: apre il pannello degli assistenti. L'aiutante in sé non chiama mai un server.",
  'The hero walks over the water as over grass: cheap, odd, and fine for a city of canals that is not about water.':
    "L'eroe cammina sull'acqua come sull'erba: costa poco, è strano, e va benissimo per una città di canali che non parla d'acqua.",
  'The hero swims, and the game asks for a second sprite of them in the water. Use it when the sea is a road you want the player to take.':
    "L'eroe nuota, e il gioco chiede un secondo sprite di lui in acqua. Usalo quando il mare è una strada che vuoi far prendere.",
  'Water is a wall with a nice picture: the hero stops at the shoreline and nothing is said about it.':
    "L'acqua è un muro con un bel disegno: l'eroe si ferma sulla riva e non viene detto niente.",
  'A wall that answers: pressing the action key at the shoreline says one line you write yourself. Good for a ferry that is not running yet.':
    'Un muro che risponde: premendo il tasto azione sulla riva esce una battuta che scrivi tu. Buono per un traghetto che non parte ancora.',
  'The water kills, and the game says where you come back. It is a rule with teeth: pair it with hearts and a place to respawn, or the player learns nothing.':
    "L'acqua uccide, e il gioco dice dove torni. È una regola con i denti: abbinala ai cuori e a un punto di ritorno, o chi gioca non impara niente.",
  'Nothing can hurt the hero: there are fights, if you want them, but nobody dies. The safest way to ship a first game.':
    "Niente può ferire l'eroe: ci sono scontri, se li vuoi, ma nessuno muore. Il modo più sicuro di pubblicare un primo gioco.",
  'Hearts, damage and death. The world needs a place to come back to, and the player needs a reason to care about the hearts.':
    'Cuori, danni e morte. Il mondo ha bisogno di un posto dove tornare, e chi gioca di un motivo per tenere ai cuori.',
  'A fall takes the hero back to the first room of the game, as if the game had just been opened.':
    "Una caduta riporta l'eroe nella prima stanza del gioco, come se il gioco fosse appena stato aperto.",
  'A fall takes the hero to the last ground where they stood dry: kinder, and the one most games of 1998 used.':
    "Una caduta riporta l'eroe sull'ultimo terreno asciutto dove stava: più gentile, e la scelta della maggior parte dei giochi del 1998.",
  'A list of choices: one of them is chosen, and the note beside it says what the choice you are looking at does.':
    'Un elenco di scelte: una è quella attiva, e la nota accanto dice cosa fa la scelta che stai guardando.',
  'A number. It has a smallest and a largest value, and the maker will not let a world break by typing past them.':
    'Un numero. Ha un valore minimo e uno massimo, e il maker non lascia rompere un mondo scrivendo fuori dai limiti.',
  'A line of text. Keep it short: a box of dialogue on a handheld has room for about forty characters before it has to wrap.':
    'Una riga di testo. Tienila corta: un riquadro di dialogo da portatile ha spazio per circa quaranta caratteri prima di andare a capo.',
  'A button. The helper will not press it for you: it can only take you to the field and tell you what it is for.':
    "Un pulsante. L'aiutante non lo preme per te: può solo portarti al campo e dirti a cosa serve.",
  '{name}: {what}': '{name}: {what}',
  'I have nothing on this one yet. Search the window, or ask an AI from the panel at the bottom.':
    "Su questo non ho ancora niente. Cerca nella finestra, o chiedi a un'AI dal pannello in basso.",
  'Nothing of that name in the window. Try a shorter word, or ask an AI.':
    "Niente con quel nome nella finestra. Prova una parola più corta, o chiedi a un'AI.",
  'Touch a field and I will tell you what it does. Type in the box to find one, anywhere in the window.':
    'Tocca un campo e ti dico cosa fa. Scrivi nella casella per trovarne uno, ovunque nella finestra.',
  '×': '×',
  '♪': '♪',
  'Ask an AI instead': "Chiedi piuttosto a un'AI",
  'The helper': "L'aiutante",
  'Put it away': 'Mettilo via',
  'Ask about a field': 'Cerca un campo',
  'Search a field': 'Cerca un campo',
  'This field': 'Questo campo',
  // La bambola: una persona fatta a strati
  Body: 'Corpo',
  'M: the shoulders wider': 'M: le spalle più larghe',
  'F: the waist narrower, the hips wider': 'F: la vita più stretta, i fianchi più larghi',
  'N: no shoulders, no hips — a machine, or a suit of armour':
    'N: senza spalle né fianchi — una macchina, o un\'armatura',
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
  'The drawing that comes with the app': 'Il disegno che dà il programma',
  'A person I shape here': 'Una persona che compongo qui',
  Appearance: 'Aspetto',
  'An imported sprite wins over this: set Sprite back to the drawing of the app to shape a person here.':
    'Uno sprite importato vince su questo: rimetti Sprite sul disegno del programma per comporre qui una persona.',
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
  'A person is a recipe, not a file: the drawing is made here every time, and the export carries it as it is — {cols} by {rows} pixels of walk, like a sprite sheet.':
    'Una persona è una ricetta, non un file: il disegno si fa qui ogni volta, e l\'esportazione se lo porta com\'è — {cols} per {rows} pixel di camminata, come un foglio di sprite.',
  'Read it aloud': 'Leggilo ad alta voce',

  // Vehicles: what the hero climbs on, and what that changes
  'Horse': 'Cavallo',
  'Boat': 'Barca',
  'A patient horse, saddled and waiting.': 'Un cavallo paziente, sellato e fermo.',
  'A little boat, tied to the bank.': 'Una barchetta legata alla riva.',
  'The hero can ride this one': "L'eroe può cavalcarlo",
  'Off: talking to this one says what it says, and nothing else.':
    'Spento: parlandoci senti solo quello che dice.',
  'Speed while riding': 'Velocità in groppa',
  'It floats: water stops nothing': "Galleggia: l'acqua non ferma niente",
  'Ride it and the rules about water have nothing to say: that is how a lake gets crossed.':
    "Cavalcalo e le regole sull'acqua non hanno più niente da dire: è così che si attraversa un lago.",
  'It goes faster, and the water rules still apply to the ground under it.':
    "Va più veloce, e le regole sull'acqua valgono ancora per il terreno che ha sotto.",
  'You climb on.': 'Sali in groppa.',
  'You climb aboard.': 'Sali a bordo.',
  'You get off.': 'Scendi.',
  'There is no room to get off here.': "Qui non c'è spazio per scendere.",
  '{name} can be ridden and also holds something: the action key climbs on, so what it holds never comes out.':
    '{name} si può cavalcare e tiene anche qualcosa: il tasto azione fa salire in groppa, quindi quello che tiene non esce mai.',
  '{name} floats, and this world has no water to float on.':
    "{name} galleggia, e in questo mondo non c'è acqua su cui galleggiare."
}
