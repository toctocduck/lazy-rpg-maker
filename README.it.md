# Lazy RPG Maker

Un piccolo creatore di giochi di ruolo visti dall'alto, che si apre già su un
mondo giocabile. Dipingi il terreno, posa qualche personaggio, scrivi cosa dice,
premi Gioca. Quando ti piace, esporti tutto il gioco in **un solo file HTML** da
mandare a qualcuno: fai doppio clic e sta giocando, senza installare niente e
senza internet.

Niente procedura guidata. Niente pulsante Salva. Niente asset da preparare: ogni
tile e ogni personaggio viene disegnato dal programma, quattro colori alla volta.

![L'editor, con il villaggio iniziale](screenshots/editor.png)

## Cosa c'è

- **13 terreni** da dipingere con pennello o secchio, dall'erba all'acqua, dai
  tetti ai sassi.
- **6 personaggi** da posare: eroe, contadino, maga, gatto, cartello e tesoro.
  Ognuno ha già qualcosa da dire, quindi il primo Gioca funziona prima ancora che
  tu scriva una parola.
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
| Gioca | il pulsante Gioca | `F5` | — |
| Cammina | — | frecce o `WASD` | croce direzionale o levetta sinistra |
| Parla | — | `Invio` o `Spazio` | `A` o `Start` |
| Torna all'editor | — | `Esc` | — |

## Com'è fatto

```
src/shared/     tutto il cervello, senza finestre
  doc.ts          il modello: mappa, terreni, personaggi, lettura tollerante
  game.ts         movimento, dialoghi, telecamera
  collision.ts    quali pixel bloccano
  palette.ts      i colori, e la regola dei quattro per disegno
  art.ts          i disegni, fatti di rettangoli e cerchi
  render.ts       una funzione che disegna il gioco, usata da entrambi gli host
  gamepad.ts      i controller, uniti alla tastiera
  export-html.ts  il progetto cucito dentro un file HTML
src/main/       Electron: finestra, menu, file su disco
src/preload/    il ponte stretto tra i due
src/renderer/   l'editor: tela, pannelli, cursore da tastiera
src/web/        il gioco come gira dentro l'HTML esportato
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
npm test             # 53 test automatici
npm run test:e2e     # guida l'app vera, in inglese e in italiano
```

Il giro end-to-end apre l'app, dipinge, riempie, annulla, posa un personaggio,
scrive cosa dice, controlla il file di salvataggio, apre Gioca, poi costruisce un
file di gioco dall'esportazione e gioca *quello*: la promessa "un file che
funziona" viene verificata, non data per buona. Gli screenshot finiscono in
`/tmp/lazy-rpg-maker-shots`.

## Licenza

MIT. Fanne quello che vuoi.
