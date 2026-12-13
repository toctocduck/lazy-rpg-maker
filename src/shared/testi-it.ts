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
  'A map holds forty rooms. That is already a lot of house.':
    'Una mappa tiene quaranta stanze. È già parecchia casa.',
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
  'The train carries you away, and the fields go by.':
    'Il treno ti porta via, e i campi scorrono.',
  'The ferry rocks all the way across the water.':
    'Il traghetto dondola per tutta la traversata.',
  'The bus rattles on to the next stop.': "L'autobus sferraglia fino alla fermata dopo.",
  'The taxi takes the shortest way there.': 'Il taxi prende la strada più corta.',
  'All aboard.': 'Tutti a bordo.',
  'A means of transport: the player boards, the trip plays, the player arrives.':
    'Un mezzo di trasporto: si sale, il viaggio scorre, si arriva.',
  'The inside': "L'interno",
  'It opens into the room {name}.': 'Si apre nella stanza {name}.',
  'The cabins are separate rooms. Put a door inside this one and point it at them.':
    'Le cabine sono stanze a parte. Metti una porta dentro questa e puntala verso di loro.',
  'The ship opens into its own room. This cell is in the open world.':
    'La nave si apre in una stanza propria. Questa casella è nel mondo aperto.',
  'Make the inside of the ship': "Crea l'interno della nave",
  'A ship needs a room to open into.': 'Una nave ha bisogno di una stanza in cui aprirsi.',
  'The deck': 'Il ponte',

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
  'From {col},{row}: {where}': 'Da {col},{row}: {where}',
  'the open world': 'il mondo aperto',
  'An edge portal must sit on a room border. This cell is in the open world.':
    'Un portale di bordo deve stare sul bordo di una stanza. Questa casella è nel mondo aperto.',
  'There is no other room to continue into.': 'Non c\'è un\'altra stanza in cui continuare.',
  'Continues into': 'Continua in',
  'Where it comes out': 'Dove esce',
  'Click on the map, or type the numbers below.':
    'Clicca sulla mappa, oppure scrivi i numeri qui sotto.',
  'Looking': 'Direzione',
  'Comes out at {col},{row} of {room}, facing {direction}.':
    'Esce a {col},{row} di {room}, rivolto a {direction}.',
  'That cell is solid. The hero would arrive inside a wall.':
    'Quella casella è solida. L\'eroe arriverebbe dentro un muro.',
  'A portal that comes out where it starts goes nowhere.':
    'Un portale che esce dove entra non porta da nessuna parte.',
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
  'Edge portal {id} is not on a room border.':
    'Il portale di bordo {id} non è sul bordo di una stanza.',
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
  'The fight':
    'Lo scontro',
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
  '{name} is a second opening scene. Only the first one plays.':
    '{name} è una seconda scena d\'apertura. Si gioca solo la prima.',
  'Made with Lazy RPG Maker': 'Fatto con Lazy RPG Maker',
  Continue: 'Continua',
  'New game': 'Nuova partita',
  Opening: 'Apertura',
  'The opening': "L'apertura",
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
  'A quest is a giver, an errand and three lines: the offer, the reminder while it is open, and the thanks. The game picks the right line by itself.':
    'Una missione è un incaricato, un compito e tre battute: la proposta, il promemoria mentre è aperta, e il ringraziamento. Il gioco sceglie la battuta giusta da solo.',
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
  'Water and life': 'Acqua e vita',
  'The hour': "L'ora",
  'The menu': 'Il menu',
  'The words': 'Le parole',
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
  'Three of the pixel faces are drawn by the maker and one, Unscii, is public domain: no file to download, and the credit is in the README.':
    'Tre dei caratteri pixel li disegna il maker e uno, Unscii, è di pubblico dominio: niente da scaricare, e il credito sta nel README.',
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
  'M · broad shoulders': 'M · spalle larghe',
  'F: narrow waist, wide hips': 'F: vita stretta, fianchi larghi',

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
  'Each character speaks with the voice its letter gives: M lower, F higher, N neutral. The player can turn voices off in the game menu.':
    'Ogni personaggio parla con la voce che gli dà la sua lettera: M più bassa, F più acuta, N neutra. Chi gioca può spegnere le voci dal menu del gioco.',
  'Voices come from the system: nothing is downloaded or packed into the game.':
    'Le voci sono quelle del sistema: niente viene scaricato o messo nel gioco.',
  'Which of the three letters reads this character aloud: M deeper, F lighter, N neutral. Empty means the body they wear decides, and a character without a doll follows their kind.':
    'Quale delle tre lettere legge ad alta voce questo personaggio: M più profonda, F più acuta, N neutra. Vuoto significa che decide il corpo che indossa, e un personaggio senza bambola segue il suo tipo.',
  'Whether the game reads the box aloud with the voices the system already has. Nothing is downloaded and nothing is exported with the game; the player can turn them off from the menu of the game.':
    "Se il gioco legge il riquadro ad alta voce con le voci che il sistema ha già. Non si scarica nulla e nulla viene esportato col gioco; chi gioca può spegnerle dal menu di gioco.",
  'The letter the helper speaks with: the same three the characters use. M deeper, F lighter, N in the middle, like a small machine.':
    "La lettera con cui parla l'aiutante: le stesse tre dei personaggi. M più profonda, F più acuta, N in mezzo, come una piccola macchina.",
  'Voices come from the system: nothing is downloaded and nothing leaves the machine.':
    'Le voci sono quelle del sistema: niente viene scaricato e niente esce dalla macchina.',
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
  'Colour of the text inside the box.': 'Colore del testo dentro il riquadro.',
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
  'The hero stops at the shoreline. Nothing is said.':
    'L\'eroe si ferma sulla riva. Non viene detto niente.',
  'A wall that answers: pressing the action key at the shoreline says one line you write yourself. Good for a ferry that is not running yet.':
    'Un muro che risponde: premendo il tasto azione sulla riva esce una battuta che scrivi tu. Buono per un traghetto che non parte ancora.',
  'The water kills, and the game says where you come back. It is a rule with teeth: pair it with hearts and a place to respawn, or the player learns nothing.':
    "L'acqua uccide, e il gioco dice dove torni. È una regola con i denti: abbinala ai cuori e a un punto di ritorno, o chi gioca non impara niente.",
  'Nothing can hurt the hero: there are fights, if you want them, but nobody dies. The safest way to ship a first game.':
    "Niente può ferire l'eroe: ci sono scontri, se li vuoi, ma nessuno muore. Il modo più sicuro di pubblicare un primo gioco.",
  'Hearts, damage and death. The world needs a place to come back to, and the player needs a reason to care about the hearts.':
    'Cuori, danni e morte. Il mondo ha bisogno di un posto dove tornare, e chi gioca di un motivo per tenere ai cuori.',
  'A fall sends the hero back to the room where the game began.':
    'Una caduta riporta l\'eroe nella stanza dove è cominciata la partita.',
  'A fall sends the hero back to the last dry ground.':
    'Una caduta riporta l\'eroe sull\'ultimo terreno asciutto.',
  'A list of choices. The note below explains the one under the cursor.':
    'Un elenco di scelte. La nota sotto spiega quella col cursore.',
  'A number, between a minimum and a maximum.': 'Un numero, fra un minimo e un massimo.',
  'A line of text. Keep it short: a box of dialogue on a handheld has room for about forty characters before it has to wrap.':
    'Una riga di testo. Tienila corta: un riquadro di dialogo da portatile ha spazio per circa quaranta caratteri prima di andare a capo.',
  'A button. The helper will not press it for you: it can only take you to the field and tell you what it is for.':
    "Un pulsante. L'aiutante non lo preme per te: può solo portarti al campo e dirti a cosa serve.",
  '{name}: {what}': '{name}: {what}',
  'Nothing on this field yet. Search the window or use the AI panel below.':
    'Su questo campo non c\'è ancora niente. Cerca nella finestra o usa il pannello AI qui sotto.',
  'Nothing with that name. Try a shorter word or ask an AI.':
    'Niente con quel nome. Prova una parola più corta o chiedi a una AI.',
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
  'Create an item in the Bag window first.': 'Prima crea un oggetto nella finestra Borsa.',
  'N: no shoulders or hips (machine, armour)':
    'N: senza spalle né fianchi (macchina, armatura)',
  Body: 'Corpo',
  'M: the shoulders wider': 'M: le spalle più larghe',
  'F: the waist narrower, the hips wider': 'F: la vita più stretta, i fianchi più larghi',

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
  'You get off.': 'Scendi.',
  'There is no room to get off here.': "Qui non c'è spazio per scendere.",
  '{name} can be ridden and also holds an item. The action key mounts, so the item never comes out.':
    '{name} si può cavalcare e tiene anche un oggetto. Il tasto azione fa salire, quindi l\'oggetto non esce mai.',
  '{name} floats, but this world has no water.': '{name} galleggia, ma in questo mondo non c\'è acqua.',

  // Quando una cosa è sulla mappa, e quando non c'è ancora
  'Appears when': 'Compare quando',
  '{name} floats, and it is beached on dry ground: put it on water.':
    '{name} galleggia, ed è arenata sull\'asciutto: mettila sull\'acqua.',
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
  'The music': 'La musica',
  'The village tune': 'Il motivo del villaggio',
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
  'A scene with no song of its own leaves the one playing alone: that is how a tune carries from room to room.':
    "Una scena senza un brano suo lascia suonare quello che c'è: è così che un motivo passa di stanza in stanza.",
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
  'Music is a rule of the project, like water: off here means silence everywhere, even in a world that has songs. The songs themselves are written in the music window.':
    "La musica è una regola del progetto, come l'acqua: spenta qui significa silenzio ovunque, anche in un mondo che ha dei brani. I brani si scrivono nella finestra Musica.",
  'The tune that plays when a new game begins, and the one a loaded save goes back to. A scene can change it with a step, and silence is always one of the options.':
    'Il motivo che suona quando comincia una partita nuova, e quello a cui torna un salvataggio caricato. Una scena può cambiarlo con un passo, e il silenzio è sempre una delle opzioni.',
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
    'La bandiera {name} non viene letta da nessuno, quindi non dipende niente da lei.',
  '{first} and {second} stand in the same cell, {cell}.':
    '{first} e {second} stanno nella stessa cella, {cell}.',
  'The hero is always on the map: a condition on the hero does nothing.':
    "L'eroe è sempre sulla mappa: una condizione sull'eroe non fa niente.",
  'The flag {name} is never set, so it keeps the value it was born with.':
    'La bandiera {name} non viene mai impostata, quindi resta al valore con cui è nata.',
  'The flag {name} is asked for a number, and it holds yes or no.':
    'Alla bandiera {name} si chiede un numero, e lei tiene sì o no.',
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
  'A plain list of lines is enough for most neighbours. A conversation is for the ones who ask something and remember the answer.':
    'Un semplice elenco di battute basta per quasi tutti i vicini. Una conversazione serve a chi chiede qualcosa e si ricorda la risposta.',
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
  'An answer is a fork: the player picks it, the story changes. Three at most, or the box cannot hold them.':
    'Una risposta è un bivio: il giocatore la sceglie e la storia cambia. Tre al massimo, o il riquadro non le tiene.',
  'Delete this node': 'Cancella questo nodo',
  'What the player answers': 'Cosa risponde il giocatore',
  'Remove this answer': 'Togli questa risposta',
  'The conversation ends': 'La conversazione finisce',
  'Only once': 'Una volta sola',
  'Offered when': 'Si offre quando',
  'Nothing to check means always offered.': 'Niente da controllare vuol dire sempre offerta.',
  'What it changes': 'Cosa cambia',
  'Nothing to ask yet: a flag or an errand is made in the Rules window.':
    "Non c'è ancora niente da chiedere: una bandiera o una missione si creano nelle Regole.",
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
  'It gives what it holds, once, at the first touch: that is the whole of what it changes.':
    'Dà quello che tiene, una volta, al primo tocco: è tutto quello che cambia.',
  'What if the errands were': 'E se le missioni fossero',
  'Holds {name}': 'Tiene {name}',
  'A prop of the scene': 'Un oggetto della scena',
  'Sets a flag': 'Imposta una bandiera',
  'Gives an item': 'Dà un oggetto',
  'Takes an item': 'Toglie un oggetto',
  'Moves a quest': 'Muove una missione',
  'Plays a scene': 'Fa partire una scena',
  'Adds money': 'Aggiunge monete',
  'One more effect': 'Un altro effetto',
  'Nothing to change yet: make a flag, an item or a quest first.':
    "Non c'è ancora niente da cambiare: prima crea una bandiera, un oggetto o una missione.",
  'An answer can also change nothing at all.': 'Una risposta può anche non cambiare niente.',
  'Remove this effect': 'Togli questo effetto',
  becomes: 'diventa',
  adds: 'aggiunge',
  'is cleared': 'si azzera',
  'starts it': 'la fa partire',
  'moves it on': 'la fa avanzare',
  'closes it': 'la chiude',

  // Le bandiere, nella scheda delle regole
  'The story': 'La storia',
  'A number': 'Un numero',
  'A word': 'Una parola',
  'Yes or no': 'Sì o no',
  Yes: 'Sì',
  No: 'No',
  'Remove this flag': 'Togli questa bandiera',
  Holds: 'Tiene',
  'Starts as': 'Parte da',
  'A flag is one thing the game remembers: a door that was opened, a purse that was filled, a name that was learned. Write the questions in the conversation of whoever asks them.':
    'Una bandiera è una cosa che il gioco ricorda: una porta che è stata aperta, una borsa che è stata riempita, un nome che è stato imparato. Le domande si scrivono nella conversazione di chi le fa.',
  'Add a flag': 'Aggiungi una bandiera',
  'No flags yet. A world without them is a world without a memory.':
    'Ancora nessuna bandiera. Un mondo senza è un mondo senza memoria.',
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
  'What if': 'E se',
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
  'The chain': 'La catena',
  'Open where it is written': 'Apri dove è scritto',
  'What if the flags were': 'E se le bandiere fossero',
  'There are no flags to try.': 'Non ci sono bandiere da provare.',
  'The threads': 'Le catene',
  'the story goes on': 'la storia va avanti',
  'it writes something': 'scrive qualcosa',
  'it asks about something': 'chiede qualcosa',
  'A thread is a plot line: a name and a colour, nothing more. Cards wear the colour of their thread, and a card without one is grey.':
    'Una catena è una linea narrativa: un nome e un colore, niente di più. Le schede portano il colore della loro catena, e una scheda senza è grigia.',
  'Remove this thread': 'Togli questa catena',
  'Add a thread': 'Aggiungi una catena',
  'Thread {n}': 'Catena {n}',
  'Pick a card to see what it changes, and to put it in a thread.':
    'Scegli una scheda per vedere cosa cambia e per metterla in una catena.',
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
  'The plot line this card belongs to. A card is in one thread at a time, and a thread is only a name and a colour, so moving one never breaks anything.':
    "La linea narrativa a cui appartiene questa scheda. Una scheda sta in una catena alla volta, e una catena è solo un nome e un colore, quindi spostarla non rompe niente.",
  'Hides the cards where nothing happens: people who only talk, flags nobody writes. It is how you find the choices that matter in a story that has grown.':
    'Nasconde le schede dove non succede niente: la gente che parla e basta, le bandiere che nessuno scrive. È così che si trovano le scelte che contano in una storia cresciuta.',
  'A pretend value for a flag. The map then fades every card a player could no longer reach, so a door that only opens one way shows itself.':
    'Un valore finto per una bandiera. La mappa allora sbiadisce ogni scheda che il giocatore non potrebbe più raggiungere, così una porta che si apre in un senso solo si vede.',
  'What this plot line is called on the map and on the cards. Two threads want colours that stay apart: the palette is chosen for that, not for taste.':
    'Come si chiama questa linea narrativa sulla mappa e sulle schede. Due catene vogliono colori che restino distinti: la tavolozza è scelta per questo, non per gusto.',

  // Le note dell\'assistente sui campi nuovi
  'What this flag is called in the windows that read it. Name it after what happened, not after a number: "the mage owes you" will still mean something in a month.':
    "Come si chiama questa bandiera nelle finestre che la leggono. Daglielo dal fatto, non da un numero: «il mago ti deve un favore» vorrà dire qualcosa anche fra un mese.",
  'What the flag keeps: yes or no, a number, a word. Changing it carries the old values into the new kind, so nothing is left asking a question that cannot be answered.':
    "Cosa tiene la bandiera: sì o no, un numero, una parola. Cambiandolo i valori già scritti passano al nuovo tipo, così non resta niente a fare una domanda senza risposta.",
  'The value a new game begins with. A flag born true means something happened before the first screen, which is a promise the introduction has to keep.':
    "Il valore con cui comincia una partita nuova. Una bandiera che nasce vera vuol dire che qualcosa è successo prima della prima schermata, ed è una promessa che l'introduzione deve mantenere.",
  'What the condition asks about: a flag the story remembers, or an errand in one of its states. Both lists are the ones the project has, made in the Rules window.':
    'Cosa chiede la condizione: una bandiera che la storia ricorda, oppure una missione in uno dei suoi stati. Entrambi gli elenchi sono quelli del progetto, e si creano nelle Regole.',
  'Where the errand has to be for the condition to hold. Not offered yet is the state before anybody hands it out, so a door that asks for it is shut at the start of a game.':
    'Dove deve stare la missione perché la condizione regga. Non ancora offerta è lo stato di prima che qualcuno la affidi, quindi una porta che la chiede resta chiusa a inizio partita.',
  'Equal, different, at least, at most. The last two only make sense on a counted flag, and the checks say so when they do not.':
    'Uguale, diverso, almeno, al massimo. Gli ultimi due hanno senso solo su una bandiera contata, e i controlli lo dicono quando non lo è.',
  'Set writes over whatever was there, add counts up (a negative number counts down), clear wipes it. An answer that only adds is safer: it cannot undo another scene.':
    "«Diventa» scrive sopra quello che c'era, «aggiunge» conta (un numero negativo sottrae), «si azzera» la svuota. Una risposta che si limita ad aggiungere è più sicura: non può disfare quello che ha fatto un'altra scena.",
  'The value being compared, or written. It is typed as the flag is: yes or no, a number, a word. Two words that differ by a capital letter are two different words.':
    'Il valore confrontato, o scritto. Si digita come è la bandiera: sì o no, un numero, una parola. Due parole che differiscono per una maiuscola sono due parole diverse.',
  'With more than one test: every one has to hold, or one is enough. "Any" is how a door opens with either of two keys.':
    'Con più di una prova: devono valere tutte, oppure ne basta una. «Almeno una» è il modo in cui una porta si apre con due chiavi diverse.',
  'What the player says. Keep it short: three answers share the width of the box, and a line that runs past the edge pushes the others out of sight.':
    'Cosa dice il giocatore. Tienila corta: tre risposte si dividono la larghezza del riquadro, e una riga che corre oltre il bordo spinge le altre fuori dalla vista.',
  'The node this answer jumps to. Empty closes the conversation, which is the right end for most answers: a neighbour who keeps talking is a neighbour you stop visiting.':
    'Il nodo in cui salta questa risposta. Vuoto chiude la conversazione, che è la fine giusta per quasi tutte: un vicino che continua a parlare è un vicino che smetti di andare a trovare.',
  'Where the conversation goes when there is nothing to answer. Empty ends it after these lines. A node that goes nowhere and asks nothing is a dead end the checks point out.':
    "Dove va la conversazione quando non c'è niente da rispondere. Vuoto la chiude dopo queste battute. Un nodo che non va da nessuna parte e non chiede niente è un vicolo cieco, e i controlli lo segnalano.",
  'The answer disappears after it has been taken: the player asked, got the potion, and cannot ask for a second one. Use it whenever an answer gives something.':
    'La risposta sparisce dopo essere stata presa: il giocatore ha chiesto, ha avuto la pozione, e non può chiederne una seconda. Usala ogni volta che una risposta dà qualcosa.',
  'Offer puts the quest in the journal, move on ticks the next step, close finishes it. The steps themselves are written in the quest window.':
    '«La fa partire» mette la missione nel diario, «la fa avanzare» spunta il passo successivo, «la chiude» la finisce. I passi si scrivono nella finestra delle missioni.',
  'The kind of change: a flag, an item given or taken, a quest, a scene, money. An answer with nothing here only moves the conversation along, which is often all a question needs.':
    'Il tipo di cambiamento: una bandiera, un oggetto dato o tolto, una missione, una scena, monete. Una risposta che qui non ha niente fa solo proseguire la conversazione, che spesso è tutto quello che serve a una domanda.',
  'Which item of this world. The list is the bag, and the bag is written in the window of the items: an item made there shows up here without any other step.':
    "Quale oggetto di questo mondo. L'elenco è la borsa, e la borsa si scrive nella finestra degli oggetti: un oggetto fatto lì compare qui senza altri passaggi.",
  'How many of it. One is the usual; a stack is fine for something a shop would sell. What the hero cannot carry is a limit you set in the bag, not here.':
    "Quanti. Uno è il caso normale; una pila va bene per qualcosa che venderebbe un negozio. Quello che l'eroe non può portare è un limite che imposti nella borsa, non qui.",
  'The errand this answer touches. A quest offered here needs its giver and its steps written already, or the journal will show an empty page.':
    'La missione che questa risposta tocca. Una missione offerta qui deve avere già chi la dà e i suoi passi scritti, o il diario mostrerà una pagina vuota.',
  'The cutscene that plays. It takes the screen for a moment, so use it for something worth stopping the conversation for: a dream, a door that opens on its own.':
    'La cutscene che parte. Si prende lo schermo per un momento, quindi usala per qualcosa che valga la pena di fermare la conversazione: un sogno, una porta che si apre da sola.',
  'Which purse. With two currencies coins and tokens are two different things, and the game never mixes them: what the ticket machine wants is not what the shop wants.':
    'Quale borsa. Con due valute monete e gettoni sono due cose diverse, e il gioco non le mescola mai: quello che vuole la macchinetta dei biglietti non è quello che vuole il negozio.',
  'How many coins appear or vanish. A negative number takes them away, and a purse never goes below zero, so a price the hero cannot pay simply does not go through.':
    "Quante monete compaiono o spariscono. Un numero negativo le toglie, e una borsa non scende mai sotto zero, quindi un prezzo che l'eroe non può pagare semplicemente non passa.",

  // Cosa dice l'assistente quando il cursore entra in un campo della musica
  'What this song is called in the lists. Rename it once it is more than a test: the list a scene shows is made of these names and nothing else.':
    "Come si chiama questo brano negli elenchi. Dagli un nome vero appena è più di una prova: l'elenco che vede una scena è fatto di questi nomi e di nient'altro.",
  'The tempo in beats a minute, a beat being a quarter note. One row of the grid is a sixteenth, so a bar of four-four is sixteen rows. Tap sets it for you: press it with the rhythm in your head, four times.':
    'Il tempo in battiti al minuto, dove un battito è un quarto. Una riga della griglia è un sedicesimo, quindi una battuta in quattro quarti sono sedici righe. Batti lo imposta da solo: premilo col ritmo in testa, quattro volte.',
  'Round and round until something stops it, or one pass and silence. A game usually wants the loop: a song that stops in the middle of a dungeon is a song somebody forgot to finish.':
    'Gira e rigira finché qualcosa non lo ferma, oppure una passata e poi silenzio. Un gioco di solito vuole il giro: un brano che si ferma a metà dungeon è un brano che qualcuno ha dimenticato di finire.',
  'The finish of the whole song: warm like a tape, driven like a small amp, or crushed into a few steps. Off is the cleanest. Try it after the notes are written, never before.':
    'La finitura di tutto il brano: calda come un nastro, spinta come un piccolo amplificatore, o sgranata in pochi gradini. Spento è il più pulito. Provala dopo aver scritto le note, mai prima.',
  'What the song was recorded on: a tape, a radio, a vinyl record. It adds wobble and hiss to everything. One medium is usually enough.':
    'Su cosa è stato registrato il brano: un nastro, una radio, un disco di vinile. Aggiunge ondeggio e fruscio a tutto. Un supporto di solito basta.',
  'What this track plays. A melody reads notes from a scale; drums are eight hits on a grid; silent keeps the track out of the way without losing what is written on it.':
    "Cosa suona questa traccia. Una melodia legge le note da una scala; la batteria sono otto colpi su una griglia; silenzioso mette la traccia da parte senza perdere quello che c'è scritto.",
  'The voice of the melody. Pulse is the square wave a handheld had, triangle is rounder and fits a bass, saw is sharp, sine is soft, noise is breath.':
    "La voce della melodia. La quadra è l'onda di una console portatile, il triangolo è più tondo e sta bene sul basso, il dente di sega è tagliente, la sinusoide è morbida, il rumore è fiato.",
  'The duty of a pulse wave: thinner sounds nasal, fifty percent is hollow. Two melodies in different duties stay apart without any mixing.':
    "La forma dell'onda quadra: più sottile suona nasale, al cinquanta per cento è cava. Due melodie con forme diverse restano distinte senza doverle miscelare.",
  'The root of the scale: the note the melody is built around. Changing the key moves the whole grid, dimmed notes included.':
    'La radice della scala: la nota attorno a cui è costruita la melodia. Cambiare il tono sposta tutta la griglia, comprese le note spente.',
  'Which notes belong in this melody. The grid dims the others, and a click outside lands on the nearest note of the scale, so a wrong note is hard to write by accident.':
    'Quali note stanno in questa melodia. La griglia spegne le altre, e un clic fuori cade sulla nota più vicina della scala, così una nota sbagliata è difficile da scrivere per sbaglio.',
  'The metre of this track, and it may differ from the other tracks: three-four against four-four is a waltz against a march. A bar is as many rows as the metre says.':
    'La misura di questa traccia, e può essere diversa da quella delle altre: tre quarti contro quattro quarti è un valzer contro una marcia. Una battuta è lunga tante righe quante ne dice la misura.',
  'How loud this track sits against the others, from nothing to fifteen. Two melodies at the same volume fight: give one ten and the other twelve.':
    "Quanto forte sta questa traccia rispetto alle altre, da niente a quindici. Due melodie allo stesso volume si danno battaglia: dà dieci a una e dodici all'altra.",
  'A filter on this track alone: warm takes the edge off, bright takes the body, thin keeps only the middle. It is a colour, not a cure for a bad note.':
    "Un filtro su questa sola traccia: caldo toglie lo spigolo, brillante toglie il corpo, sottile tiene solo il centro. È un colore, non la cura di una nota storta.",
  'A small life on this track: vibrato moves the pitch, tremolo the volume, chorus doubles it slightly late. Subtle is the whole point.':
    "Un po' di vita su questa traccia: il vibrato muove l'intonazione, il tremolo il volume, il coro la raddoppia in leggero ritardo. Il punto è che sia discreto.",
  'How much of this track goes to the echo. A little suits a lead, a lot suits a cave, off suits a bass: low notes in an echo turn to mud.':
    "Quanta parte di questa traccia finisce nell'eco. Un po' sta bene a una voce solista, parecchio a una caverna, spento a un basso: le note basse nell'eco diventano fango.",
  "How long this pattern is, in bars of this track's own metre. A track plays its patterns in order and starts again, so a two bar pattern against a four bar one meets itself every four bars.":
    'Quanto è lunga questa frase, in battute della misura di questa traccia. Una traccia suona le sue frasi in ordine e ricomincia, quindi una frase di due battute contro una di quattro si ritrova ogni quattro battute.',
  'The song this scene brings in. Empty means the music plays on, which is how one tune carries from a room to the next. The list plays each song before you choose it.':
    "Il brano che porta con sé questa scena. Vuoto significa che la musica continua, ed è così che un motivo passa da una stanza all'altra. L'elenco fa sentire ogni brano prima di sceglierlo.",
}
