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
  'Enter or A to talk': 'Invio o A per parlare',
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
  'The scene {name} is not used by any portal.': 'La scena {name} non è usata da nessun portale.'
}
