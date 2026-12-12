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
  'Click a placed character to change their words.':
    'Clicca un personaggio posato per cambiargli le parole.',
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
  '{cols}×{rows} tiles · {painted} painted · {characters} characters':
    '{cols}×{rows} tile · {painted} dipinti · {characters} personaggi',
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
  'The lazy village': 'Il villaggio dei pigri'
}
