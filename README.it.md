# Lazy RPG Maker

Un piccolo creatore di giochi di ruolo visti dall'alto, che si apre già su un
mondo giocabile. Dipingi il terreno, posa qualche personaggio, scrivi cosa dice,
premi Gioca. Quando ti piace, esporti tutto il gioco in **un solo file HTML** da
mandare a qualcuno: fai doppio clic e sta giocando, senza installare niente e
senza internet.

Niente procedura guidata. Niente pulsante Salva. Niente asset da preparare: ogni
tile e ogni personaggio viene disegnato dal programma, quattro colori alla volta.
E quando vuoi mettere la tua grafica c'è un formato solo da rispettare, senza
metadati da riempire.

![L'editor, con il villaggio iniziale](screenshots/editor.png)

## Cosa c'è

- **13 terreni** da dipingere con pennello o secchio, dall'erba all'acqua, dai
  tetti ai sassi.
- **6 personaggi** da posare: eroe, contadino, maga, gatto, cartello e tesoro.
  Ognuno ha già qualcosa da dire, quindi il primo Gioca funziona prima ancora che
  tu scriva una parola.
- **Portali**: porte, scale su e giù, grotte, tunnel, ascensori, cerchi di
  teletrasporto. Due clic l'uno: dove entri e dove esci. Ogni tipo ha il suo
  disegno e la sua piccola animazione.
- **Stanze**: un rettangolo della mappa a cui la telecamera si blocca, così
  l'interno di una casa è davvero un interno e non un prato visto da un buco nel
  muro.
- **Scene**: cutscene fatte di passi (una battuta, uno che compare, uno che
  cammina, una dissolvenza, una scossa, la telecamera che guarda altrove), ognuno
  con la sua durata, e una transizione propria.
- **Fogli di sprite tuoi**: due misure accettate, decise dal file stesso. Vedi
  [docs/ASSET-FORMAT.md](docs/ASSET-FORMAT.md) (in inglese).
- **Gioca nella finestra** con F5, e torni con Esc.
- **Esporti un file solo**: `game.html` contiene il motore, la mappa e i
  dialoghi. Gira in qualsiasi browser, offline, anche sul telefono.
- **Annulla, ripeti, salvataggio automatico.** Il pulsante Salva non c'è perché
  non c'è niente da decidere: il lavoro finisce su disco mentre lavori e torna
  quando riapri.
- **Interfaccia bilingue**, italiano e inglese, scelta dalla lingua di sistema.

![Il villaggio iniziale, giocato](screenshots/play.png)

## Come si avvia

Serve Node 22 o più recente.

```bash
npm install
npm run dev        # sviluppo, con ricarica
./run.sh           # compila una volta e apre l'app come un programma normale
```

Per creare i pacchetti Linux (AppImage e `.deb`):

```bash
./build-installer.sh
```

Tutto finisce in `dist/`. L'AppImage è un file unico da copiare dove vuoi.

## Comandi

La mappa si usa col mouse, con la tastiera, o con una mano sulla tastiera e
l'altra sul panino.

| Cosa | Mouse | Tastiera | Controller |
| --- | --- | --- | --- |
| Dipingi | trascina sulla mappa | le frecce muovono il cursore, `spazio` dipinge | — |
| Cancella | tasto destro | `X` | — |
| Riempi un'area | strumento Riempi, poi clic | `G`, poi `spazio` | — |
| Scegli un terreno | clic nella tavolozza | `1`–`9`, `Tab` / `Shift+Tab` | — |
| Posa un personaggio | scegli, poi clic sulla mappa | `Invio` | — |
| Sposta un personaggio | trascinalo | `Invio` per prenderlo, frecce, `Invio` per lasciarlo | — |
| Posa un portale | scegli il tipo, clic dentro, clic fuori | `P`, poi `Invio` due volte | — |
| Togli un portale | tasto destro con lo strumento portale | `Esc` annulla | — |
| Mondo, stanze, dimensione | il pulsante Mondo | — | — |
| Scene | il pulsante Scene | — | — |
| Gioca | il pulsante Gioca | `F5` | — |
| Cammina | — | frecce o `WASD` | croce direzionale o levetta sinistra |
| Parla | — | `Invio` o `Spazio` | `A` o `Start` |
| Torna all'editor | — | `Esc` | — |

## Com'è fatto

```
src/shared/     tutto il cervello, senza finestre
  doc.ts          il modello: mappa, terreni, personaggi, portali, stanze, scene,
                  lettura tollerante
  assets.ts       il formato dei fogli di sprite, come codice
  sheets.ts       importare e decodificare un PNG
  game.ts         movimento, dialoghi, telecamera, portali, cutscene
  collision.ts    quali pixel bloccano
  palette.ts      i colori, e la regola dei quattro per disegno
  art.ts          i disegni, fatti di rettangoli e cerchi, portali compresi
  render.ts       una funzione che disegna il gioco, usata da entrambi gli host
  gamepad.ts      i controller, uniti alla tastiera
  export-html.ts  il progetto cucito dentro un file HTML
src/main/       Electron: finestra, menu, file su disco
src/preload/    il ponte stretto tra i due
src/renderer/   l'editor: tela, pannelli, schede, finestre Mondo e Scene
src/web/        il gioco come gira dentro l'HTML esportato
docs/           i formati, messi per iscritto
```

`src/shared` non ha codice DOM se non in `art.ts` e `render.ts`: è per questo che
modello, motore, collisioni, palette ed esportatore si possono provare in Node
senza aprire una finestra.

## Le due regole che decidono tutto

**Quattro colori per disegno.** Un tile di sfondo del Game Boy Color usava quattro
colori da un insieme fisso, e quella disciplina è buona parte del motivo per cui
quei giochi si riconoscono. Qui la tavolozza è più grande, ma ogni singolo disegno
ne sceglie al massimo quattro. Non è una nota in una guida di stile: c'è un test
che legge `art.ts` e fallisce se un disegno usa un quinto colore, o se un colore
viene scritto a mano.

**Collisioni per pixel, non per caselle.** Cammini contro un albero e ti fermi
sull'albero: chioma e tronco hanno una forma, e solo quei pixel bloccano. Lo stesso
per un sasso, un cespuglio, il palo di un cartello. Le forme stanno in
`collision.ts` e `art.ts` disegna con quegli stessi numeri, così un albero non può
sembrare una cosa e bloccarne un'altra. L'eroe collide con i piedi: è quello che ti
permette di stare con la testa sopra la casella davanti, come nei giochi di
quell'epoca.

## Portali, stanze e cutscene

**Una mappa, tanti posti.** La mappa è una sola, e una stanza è un rettangolo di
quella mappa in cui la telecamera resta (`Stanze`, nella finestra Mondo). Attraversi
una porta e l'eroe viene spostato in un'altra casella della stessa mappa, con lo
schermo che sfuma nel mezzo; poi la telecamera si blocca sulla stanza, quindi il
prato fuori non si vede. È così che quei giochi lo facevano spesso: un tavolo
grande, una telecamera con una regola, e nessun caricamento. Vuol dire anche che un
portale è un salto e non un cambio di mondo, e che non può mancare niente.

Un portale ha un tipo (che decide disegno, animazione e durata del viaggio), un
punto di entrata, uno di uscita, una direzione in cui guardare all'arrivo, una
transizione propria se vuoi, e una scena da suonare quando arrivi. Un portale non
scatta due volte di fila: appena sei arrivato su uno resta zitto finché non ne
scendi, altrimenti due porte una davanti all'altra ti farebbero rimbalzare per
sempre.

**Le scene** sono le cutscene. Una scena è un elenco di passi eseguiti in ordine,
ognuno con la sua durata in secondi:

| Passo | Cosa fa |
| --- | --- |
| Dice | apre il riquadro del dialogo; il giocatore legge col suo ritmo |
| Compare | fa entrare un personaggio: dissolvenza, entrata da un lato, crescita |
| Scompare | lo fa uscire: dissolvenza, via di lato, rimpicciolimento |
| Cammina fino a | porta un personaggio su una casella, e ce lo lascia |
| Guarda | gira un personaggio verso una direzione |
| Attesa | non fa niente, per un po' |
| Dissolvenza dello schermo | al nero o al bianco, di quanto vuoi |
| Scossa dello schermo | muove il mondo |
| Muovi la telecamera | prende in prestito la telecamera, per mostrare altro |

Una scena non riscrive mai il mondo: quello che fa comparire, sparire o crescere
torna com'era quando finisce. Il cammino è l'eccezione, perché un cammino serve
proprio a cambiare dove sta qualcuno. Le transizioni si impostano per il mondo (la
predefinita), per una scena e per un singolo portale, in quest'ordine di
specificità: nessuna transizione, dissolvenza al nero, dissolvenza al bianco, e
quattro tendine.

## Portare i propri sprite

Due forme, una regola, nessun metadato:

- un **personaggio che cammina** è un PNG **48 × 96**: tre colonne (fermo, passo
  A, passo B) e quattro righe (giù, sinistra, destra, su);
- una **cosa che sta ferma** è un PNG **16 × 24**: un fotogramma, nessuna
  direzione.

Qualunque altra misura viene rifiutata con un messaggio che dice cosa è stato
trovato e cosa ci si aspettava: è quello che tiene un progetto lontano dai
personaggi che guardano solo avanti e dai bauli con quattro rotazioni inutili. I
piedi che bloccano il cammino vengono misurati dalla figura stessa. La
specifica completa, con disegni e una lista di controllo, è in
[docs/ASSET-FORMAT.md](docs/ASSET-FORMAT.md).

## Non è un fork di RPG Paper Maker

Questo progetto è nato da una richiesta di forkare
[RPG Paper Maker](https://github.com/RPG-Paper-Maker/RPG-Paper-Maker). La sua
licenza è un contratto d'uso, non una licenza open source: vieta la
ridistribuzione in tutto o in parte e le opere derivate per scopo commerciale.
Quindi questa è un'implementazione indipendente, scritta da zero: nessun codice,
nessun asset, nessun dato di quel progetto. Le idee non sono soggette a copyright,
l'espressione sì, e l'espressione qui è originale. La licenza sotto è MIT.

## Test

```bash
npm run typecheck    # TypeScript severo, zero errori ammessi
npm test             # 81 test automatici
npm run test:e2e     # guida l'app vera, in inglese e in italiano
```

Il giro end-to-end apre l'app, dipinge, riempie, annulla, posa un personaggio,
scrive cosa dice, posa un portale con due clic e lo toglie, aggiunge un passo alla
cutscene iniziale, apre la finestra Mondo, controlla il file di salvataggio, entra
dalla porta in modalità Gioca per vedere la stanza e la cutscene, poi costruisce un
file di gioco dall'esportazione e gioca *quello*: la promessa "un file che
funziona" viene verificata, non data per buona. Gli screenshot finiscono in
`/tmp/lazy-rpg-maker-shots`.

I test automatici coprono le cose che si rompono in silenzio: le misure dei fogli
di sprite e i rifiuti, la lettura dell'intestazione PNG, un viaggio fra portali e
la regola che evita il rimbalzo, la telecamera della stanza e i suoi muri, ogni
tipo di passo di una scena, le transizioni, il ridimensionamento della mappa e la
lettura di un progetto salvato con la versione 1.

## Licenza

MIT. Fanne quello che vuoi.
