# Lazy RPG Maker

[English](README.md) · **Italiano**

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

- **Scenari come posti**: un gioco è un elenco di scenari, come li tiene GB Studio —
  ognuno con la sua mappa, la sua gente, le sue porte e le sue aree con un nome. La
  barra sopra il disegno dice quale stai dipingendo, te lo fa rinominare e ne
  aggiunge un altro. Un interno è uno scenario a sé, e una porta dice in quale
  scenario si apre e in quale casella si arriva, scelta su una piccola mappa di
  quello scenario.
- **13 terreni** da dipingere con pennello o secchio, dall'erba all'acqua, dai
  tetti ai sassi.
- **12 personaggi** da posare: eroe, contadino, maga, gatto, cartello, tesoro,
  cassa, gemma, cavallo, barca, monopattino elettrico e e-bike da rider. Ognuno ha
  già qualcosa da dire — i veicoli compresi — quindi il primo Gioca funziona prima
  che tu scriva una parola.
  Ognuno ha già qualcosa da dire, quindi il primo Gioca funziona prima ancora che
  tu scriva una parola.
- **Portali**: porte, scale su e giù, grotte, tunnel, ascensori, cerchi di
  teletrasporto e **il bordo della mappa**: un sentiero che esce dal quadro e
  rientra dal lato opposto del posto successivo, alla stessa altezza, con una
  freccia lampeggiante quando sei a pochi passi. Una procedura guidata chiede
  dove esce, con la mappa davanti e i problemi elencati prima di crearlo. Ogni
  tipo ha il suo disegno e la sua piccola animazione.
- **Zone con un nome**: un rettangolo della mappa con un'etichetta — una strada, un
  bosco, una piazza. Quando ci si entra il gioco lo annuncia in un riquadro in alto,
  come il cartello di un percorso su una console portatile. Una zona può stare
  dentro un'altra: vince la più piccola. Il riquadro è spento finché non lo si
  accende, e resta da uno a cinque secondi.
- **Scene**: cutscene fatte di passi (una battuta, uno che compare, uno che
  cammina, una dissolvenza, una scossa, la telecamera che guarda altrove), ognuno
  con la sua durata, e una transizione propria. Una scena è un momento di storia
  o uno scontro, e la finestra Scene dice quale.
- **Quindici modi di combattere**: dai turni con tipi e cattura a uno scontro che
  avviene sulla mappa mentre cammini. Ne scegli uno nella finestra Regole e lei
  elenca cosa serve, dice quali sprite di battaglia disegnare e ti costruisce la
  scena di battaglia; scegli "nessun combattimento" e sparisce tutto.
- **Un'apertura, un menu e i salvataggi**: scritte per i loghi, un menu *nuova
  partita / continua*, un'introduzione facoltativa e un salvataggio scritto da solo
  ogni volta che l'eroe arriva in un posto nuovo.
- **Cose che non ci sono ancora**: a qualunque personaggio si può dare una
  condizione — una bandiera o un incarico — e finché non si apre non viene
  disegnato, non blocca il passo e non ci si parla: un sasso che nasconde una
  moneta, una porta che compare con la chiave.
- **Si comincia da zero**: il programma si apre su un pannello con tre domande, e
  il villaggio d'esempio si carica solo se lo chiedi.
- **Conversazioni che si ramificano**: un personaggio dice un nodo, chi gioca
  sceglie una di tre risposte, e ogni risposta può impostare una bandiera, dare un
  oggetto, muovere un incarico, far partire una scena o pagare monete — una volta
  sola, se vuoi. Le bandiere restano nel salvataggio.
- **Una mappa della storia**: persone, risposte, bandiere, incarichi e scene
  disegnati in un'unica figura, con un colore per linea narrativa e un pannello che
  dice cosa cambia una scelta e chi la legge.
- **Un'ora e un diario**: mattina, giorno e notte come li tenevano le vecchie
  cartucce (dalle 4 alle 10, fino alle 18, poi notte), un orologio che può essere
  quello della macchina o quello del gioco, una luce che lo segue e una pagina di
  diario (J) con gli incarichi presi: si accende per scelta, spenta di default.
- **Un menu del gioco** (**M** o Start): borsa, diario, *Salva* in uno di tre posti,
  *Carica*, torna al gioco — come riquadro di lato o a tutto schermo, deciso dal
  progetto. I salvataggi si possono anche scrivere in un file JSON con un nome
  (`harbour-town-20240506-090705.json`) e rileggere.
- **Incarichi**: cinque tipi di missione, creati con una procedura guidata in tre
  passi, ognuno con le tre battute che servono a chi la dà e una ricompensa; il
  gioco sceglie la battuta giusta al momento giusto.
- **Fogli di sprite tuoi**: due misure accettate, decise dal file stesso. Vedi
  [docs/ASSET-FORMAT.md](docs/ASSET-FORMAT.md) (in inglese).
- **Gioca nella finestra** con F5, e torni con Esc.
- **Esporti un file solo**: `game.html` contiene il motore, la mappa e i
  dialoghi. Gira in qualsiasi browser, offline, anche sul telefono.
- **Annulla, ripeti, salvataggio automatico.** Il pulsante Salva non c'è perché
  non c'è niente da decidere: il lavoro finisce su disco mentre lavori e torna
  quando riapri.
- **Regole**: cosa succede in acqua (ci cammini, nuoti con un altro sprite, trovi
  un muro sul bordo, un muro con un messaggio, oppure affoghi), se ci sono i cuori
  e dove ti riporta una morte. La stessa finestra elenca le combinazioni che non
  stanno in piedi.
- **Riquadro e carattere** scelti per tutto il gioco: quattro riquadri, quattro
  caratteri, tre colori del testo.
- **Chiedi a un'AI**: un link sotto le battute apre l'elenco (prima Duck.ai, poi
  Mistral, Claude, Gemini, ChatGPT) e la pagina si apre in un pannello in basso,
  così copi un'idea direttamente nel riquadro.
- **Una borsa con tre aspetti**: le tasche di Smeraldo, l'elenco semplice di
  Rosso, lo scaffale a caselle. Gli oggetti sono tipi, non pesi; le cose di
  missione non occupano posto e non escono mai. Usa, butta, "non puoi usarlo ora".
- **Cose che contengono cose**: bauli, casse e gemme danno un oggetto o una
  manciata di monete, una volta sola. La scheda di un personaggio dice cosa ha
  dentro.
- **Interfaccia bilingue**, italiano e inglese, scelta dalla lingua di sistema.

![Il villaggio iniziale, giocato](screenshots/play.png)

## Cosa vedi quando lo apri

Un pannello, non il gioco di qualcun altro. Chiede tre cose e l'inizio è tutto lì:
il nome del gioco, quanto è grande il primo posto — una schermata, un posto in cui
camminare, o uno largo — e se il gioco comincia da un menu. Premi **Comincia** e hai
un prato vuoto con l'eroe in mezzo, il menu del gioco acceso e nient'altro deciso
al posto tuo.

Il villaggio d'esempio è a un clic, nell'angolo di quel pannello, e **File → Carica
il villaggio d'esempio** lo riporta quando vuoi. **File → Nuovo progetto…** (Ctrl+N)
ricomincia dal pannello quando il progetto che hai in mano è finito.

Un progetto nuovo parte dal suo menu: *nuova partita*, e *continua* quando c'è
qualcosa da riprendere. Spegnerlo è una scelta del progetto, e allora Gioca butta
chi gioca dritto nel mondo.

**Otto viste, una barra.** Tutto quello che il maker fa è una vista dello stesso
gioco, e sono tutte della stessa misura: **Scena** (il terreno, la tavolozza, la
scheda di quello che hai scelto), **Storia** (la mappa delle trame), **La mappa**
(misura, transizione predefinita), **Cutscene**, **Missioni**, **Musica**,
**Regole** e **Borsa**. Si cambia con un clic sulla barra, Escape torna alla scena, e
nessuna finestra si apre più sopra un'altra — restano finestre solo le tre procedure
guidate (un portale, una missione, una conversazione), perché sono un lavoro guidato
con un inizio e una fine. I tasti della mappa appartengono alla scena: mentre c'è
un'altra vista le frecce non fanno niente.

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
| Posa un portale | scegli il tipo, poi clic sulla casella | `P`, poi `Invio` | — |
| Togli un portale | tasto destro con lo strumento portale | `Esc` annulla | — |
| La misura della mappa, la transizione | la vista della mappa | — | — |
| Scene | il pulsante Scene | — | — |
| Borsa, oggetti, monete | il pulsante Borsa | — | — |
| Gioca | il pulsante Gioca | `F5` | — |
| Cammina | — | frecce o `WASD` | croce direzionale o levetta sinistra |
| Parla | — | `Invio` o `Spazio` | `A` |
| Apri la borsa | — | `I` | `Y` o `Select` |
| Nella borsa: usa, butta, chiudi | — | `Invio`, `X`, `I` o `Esc` | `A`, `B`, `Y` |
| Apri il diario | — | `J` | — |
| Il menu del gioco | — | `M` | `Start` |
| Nel menu: scegli, indietro | — | `Invio`, `Esc` | `A`, `B` |
| Torna all'editor | — | `Esc` | — |

Un campo tiene per sé la tastiera finché ci sei dentro: scrivere `wasd` nel
riquadro del nome del gioco scrive quattro lettere invece di portare via la
telecamera, e `Esc` posa il campo. Ogni scorciatoia qui sopra dorme finché il
campo non viene lasciato.

## Com'è fatto

```
src/shared/     tutto il cervello, senza finestre
  doc.ts          il modello: mappa, terreni, personaggi, portali, scene,
                  lettura tollerante
  assets.ts       il formato dei fogli di sprite, come codice
  sheets.ts       importare e decodificare un PNG
  game.ts         movimento, dialoghi, telecamera, portali, cutscene, menu, incarichi
  save.ts         quello che sopravvive a una finestra chiusa, e dove sta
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

## Scenari, portali e cutscene

**Uno scenario, un posto.** Un gioco è un elenco di scenari, come li tiene GB
Studio: il villaggio, il prato, la grotta, il ponte di una nave. Ognuno ha la sua
mappa, la sua gente, le sue porte e le sue aree con un nome, e l'editor ne dipinge
uno alla volta. La barra sopra il disegno dice quale scenario hai in mano, te lo fa
rinominare e ne aggiunge uno nuovo — uno scenario nuovo è un posto vuoto venti per
quindici, con nient'altro che il suo terreno. Niente dipende da dove lo scenario sta
in un quadro più grande, perché un quadro più grande non c'è: il mondo *è* l'elenco.

**Una porta nomina uno scenario e una casella.** La procedura guidata chiede dov'è
l'entrata, dove si esce e — quando il gioco ha più di uno scenario — **in quale
scenario**. Quello scenario ha il suo terreno, la sua gente, le sue porte e le sue
aree, e il salvataggio ricorda in quale scenario stava l'eroe. L'altro capo si
posiziona su una piccola mappa dello scenario d'arrivo, quindi il là di una porta lo
scegli sempre tu. Una scala o una cantina non è più un angolo della stessa mappa: è
uno scenario a sé. L'unico portale che può farti arrivare nella mappa in cui sta è il
**cerchio di teletrasporto**, che lo fa nominando lo scenario in cui si trova.

**Un interno è uno scenario.** Una casa non è un rettangolo ritagliato nel prato: è
uno scenario con la sua mappa, i suoi quattro muri, il suo pavimento e la sua gente, e
una porta che riporta sulla soglia. E niente tiene più ferma la telecamera: segue
l'eroe, e dove finisce la mappa finisce il quadro — lo sfondo si vede, quindi uno
scenario stretto in una finestra larga ha un margine invece di terreno inventato.

**Un mondo aperto, se lo vuoi,** è uno scenario largo con le strade dentro e le porte
ai suoi bordi che portano a quelli stretti. Il maker non obbliga in nessuno dei due
sensi: venti scenari piccoli sono un gioco, e un campo aperto solo anche.

Un portale ha un tipo (che decide disegno, animazione e durata del viaggio), un punto
di entrata, uno di uscita, una direzione in cui guardare all'arrivo, una transizione
propria se vuoi, e una scena da suonare quando arrivi. La sua scheda a destra dice in
quale scenario si apre e te lo fa cambiare; la casella d'arrivo viene poi misurata
sulla mappa di quello scenario, e la porta ricomincia a puntare al suo centro. Un
portale non scatta due volte di fila: appena sei arrivato su uno resta zitto finché
non ne scendi, altrimenti due porte una davanti all'altra ti farebbero rimbalzare per
sempre.

I tipi sono **tredici**, e non sono tutti la stessa cosa:

| Tipo | Cos'è |
| --- | --- |
| Porta, scale su, scale giù, grotta, tunnel, ascensore, cerchio di teletrasporto | un modo di entrare, dove la camminata continua subito |
| Bordo della mappa | un **sentiero verso un altro scenario**: esce dal bordo ed entra dal bordo opposto dello scenario in cui porta |
| Treno, traghetto, autobus, taxi | **solo trasporto**: sali, il viaggio succede, scendi. Il viaggio è una riga scritta sul nero («Il treno ti porta via, e i campi scorrono.») — niente corridoio da percorrere, perché un autobus non ha stanze |
| Nave | una **cosa e anche un posto**: si apre in uno scenario suo, con le cabine come porte dentro |

La nave è quella che si annida, come la M/N Anna: la passerella si apre su un
**ponte**, il ponte è uno scenario suo, e le cabine sono porte dentro quello scenario.
La procedura guidata del portale costruisce il ponte se non c'è — uno scenario dieci
per otto con il pavimento di pietra, un muro intorno, una porta nel muro in basso che
riporta al porto e lo spazio per una cabina — quindi la prima costa un clic e il resto
è normale lavoro sugli scenari. Una nave che si apre nello scenario in cui si trova
finisce nei controlli, perché sarebbe una porta travestita da nave.

**Il sentiero** è l'altro tipo che andava messo a posto: continuava dentro la stessa
mappa, e metteva l'altro capo di una strada nello stesso prato. Adesso continua in uno
scenario, e i due capi sono i due bordi opposti alla stessa distanza lungo il bordo:
esci a metà del lato destro di uno scenario ed entri a metà del lato sinistro del
successivo, guardando dentro, qualunque sia la misura dei due scenari. La procedura
guidata scrive quel capo da sé e offre gli scenari del progetto; i numeri non sono una
domanda, perché la risposta è la definizione. Se quella casella è un muro o un lago,
il capo scorre lungo lo stesso bordo fino alla casella più vicina dove l'eroe può
stare, perché un sentiero che sbuca dentro una roccia non è una scelta di chi lo ha
disegnato.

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

## Quello che ti porta: un cavallo, un monopattino, e qualunque cosa disegni

Un **cavallo**, una **barca**, un **monopattino** elettrico e una **e-bike** da rider
stanno nella tavolozza, e non sono paesaggio: mettiti davanti a uno e premi il tasto
azione, e l'eroe sale. Il monopattino e la e-bike sono mezzi da città, quattro passi
per battito contro i tre del passo d'uomo; la e-bike porta sul portapacchi la borsa
quadrata arancione con la fascia gialla. Nessuno dei due galleggia.

- l'eroe **sta sulla casella della cavalcatura** ed è disegnato sulla sua schiena —
  un corpo solo, un disegno solo, nessun secondo collider da tenere allineato. Chi
  dei due si disegna per primo dipende dalla direzione, perché dipende da dove
  guardi: di fianco il cavaliere è davanti all'animale, di fronte è la testa
  dell'animale a essere davanti;
- la cavalcatura dice **quanto va veloce**: 1,5× un carretto, 2× un passo d'uomo,
  3× un galoppo, e il campo sta sulla scheda del personaggio, così un cavallo può
  essere più rapido di un altro;
- premendo di nuovo il tasto azione si **scende** dove c'è spazio: la cavalcatura
  tiene la casella dove stavi e l'eroe passa al primo vicino libero, davanti per
  primo, perché è lì che stai guardando. Se non c'è spazio in nessuna direzione lo
  dice, invece di metterti dentro un muro;
- una barca **galleggia**, e una cavalcatura che galleggia va **sull'acqua e da
  nessun'altra parte**: scafo e tutto deve stare sopra l'acqua, quindi un lago è una
  strada e un prato è un muro. Le regole sull'acqua non hanno niente da dire finché
  ci sei sopra, e non ti fa annegare; una barca ferma sull'erba non si può
  prendere — il gioco lo dice, invece di darti un mezzo che non si muove, e i
  controlli te la segnalano prima che lo scopra chi gioca;
- un portale, un ritorno dopo la morte e un vicolo cieco **lasciano la cavalcatura
  dov'è**: una porta è una porta per l'eroe a piedi.

Non solo le quattro che arrivano col maker: la scheda ha *L'eroe può cavalcarlo*, una
velocità e *Galleggia*. Importa un foglio 16 × 24 e un carretto, una bici, un
cammello o una zattera sono tuoi; il foglio non dice a che altezza sta chi cavalca,
quindi una cavalcatura importata mette il cavaliere a terra finché il disegno non
viene sistemato — la sella del cavallo, dieci pixel sopra il pavimento, è affare
del disegno che arriva col maker.

I controlli dicono le cose che altrimenti resterebbero mute: una cavalcatura che
**tiene anche un oggetto** (vince il salire, quindi il dono non esce mai), una che
**galleggia in un mondo senza acqua** su cui galleggiare e una **sella su una cosa
che non si muove**.

**Dove può camminare** è un campo di ogni personaggio, e appartiene al personaggio,
non al mondo: *solo sulla terraferma* (l'acqua per lui è un muro, qualunque cosa
dica la regola dell'acqua), *solo nell'acqua* (la terraferma è un muro: un pesce,
una zattera, una rana), *dove lo permette il mondo* (il valore di partenza: decide
la regola dell'acqua, come è sempre stato) e *non si muove* (un cartello, una cassa:
arredamento, non un personaggio). Un cavallo non nuota più in un mondo in cui le
persone nuotano, perché mentre ci sei sopra cammina la regola della cavalcatura. I
controlli segnalano un corpo fermo su un terreno che non può calpestare e un eroe
la cui regola e quella dell'acqua non possono valere insieme.

## Acqua, cuori e controlli

La finestra Regole è dove il mondo decide una volta come si comporta, invece che
in ogni angolo della mappa.

**L'acqua** risponde alla domanda più vecchia del genere. Ci puoi camminare; oppure
nuoti, con uno sprite che perde le gambe e due increspature; oppure trovi un muro
sul bordo; oppure un muro che dice qualcosa quando ci spingi contro; oppure
affoghi, con una dissolvenza che ti riporta sull'asciutto.

**I cuori** sono facoltativi. Senza cuori il gioco è pura esplorazione: niente può
ferirti, e niente finge il contrario. Con i cuori, l'unico pericolo che il motore
conosce oggi è l'acqua profonda, e una morte non è un game over: torni dove è
cominciato il gioco, o sull'ultimo terreno asciutto, con i cuori di nuovo pieni.

La stessa finestra finisce con i **controlli**: le combinazioni che darebbero un
gioco rotto o senza senso, elencate prima che mordano. Un portale che esce dentro
un muro, due portali sulla stessa casella, un portale di bordo che non sta su un
bordo, i cuori in un mondo dove niente può farli scendere, un annegamento che ti
rimanda all'inizio della mappa per quanta strada hai fatto, una scena che nessun
portale può raggiungere. Non viene bloccato niente: ti viene detto, e decidi tu.
Il pulsante Regole prende un pallino rosso quando c'è un errore.

## Gli incarichi: qualcuno chiede, l'eroe fa, qualcuno ringrazia

Le missioni qui sono una finestra e una procedura guidata. La finestra
**Missioni** elenca gli incarichi del mondo con le loro tre battute, modificabili
sul posto; la procedura ne crea una nuova in tre passi: che tipo di incarico è e
chi lo dà, cosa dice ognuno, e cosa si porta a casa l'eroe.

| Tipo | Cosa lo conclude |
| --- | --- |
| Parla con qualcuno | una parola con un personaggio scelto |
| Porta qualcosa a qualcuno | un certo numero di un oggetto nella borsa, consegnato alla fine (escono dalla borsa) |
| Trova qualcosa | la cosa è nella borsa: nessun incarico, niente da riconsegnare |
| Raggiungi un posto | camminare su una casella scelta della mappa |
| Batti qualcuno | la sua scena di battaglia è arrivata alla fine |

Tre battute sono tutto il dialogo, e il gioco sceglie quella giusta: **quando la
chiede** (la proposta, e l'incarico comincia), **mentre ci sei dietro** (il
promemoria), **quando la riporti** (il ringraziamento, la ricompensa, e
l'incarico si chiude). Chi ha già dato la sua missione torna alle sue battute
normali, quindi non resta mai bloccato niente.

La ricompensa è un oggetto o una manciata di monete, oppure un semplice grazie.
Se la borsa è piena la ricompensa aspetta e la missione resta sul tavolo: non si
perde niente per sbaglio, e l'avviso dice perché.

Il villaggio iniziale arriva con una missione già scritta, il contadino e la
vecchia chiave: è lì per essere giocata una volta, per vedere tutta la catena
funzionare senza aprire una finestra. I controlli dicono quando una missione non
si può finire (niente nel mondo dà quello che chiede), quando non ha niente da
dire, quando due missioni partono dalla stessa persona, e quando si chiede di
battere qualcuno che non ha una scena di battaglia.

## Le scelte, le bandiere, e quello che una conversazione ricorda

Un elenco di battute basta per un vicino. Le persone che contano hanno bisogno di
una **conversazione**, e ogni scheda di personaggio ha il pulsante che la apre.

Una conversazione è un elenco di **nodi**. Un nodo è quello che viene detto — due
righe al massimo, perché tanto tiene il riquadro — e quello che si può rispondere
sotto: fino a tre risposte, ognuna una scheda con quattro cose.

| Sulla scheda | Cosa decide |
| --- | --- |
| La risposta | Quello che il giocatore legge nel riquadro |
| Porta a | Il nodo in cui salta, o la fine della conversazione |
| Si offre quando | Una porta di tre prove sulle bandiere del mondo |
| Cosa cambia | Fino a tre effetti: una bandiera, un oggetto dato o tolto, una missione, una scena, monete |

Le **bandiere** sono quello che il gioco ricorda: una porta che è stata aperta, una
borsa che è stata riempita, un nome che è stato imparato. Stanno nelle Regole, sotto
**La storia**, e sono di tre tipi — sì o no, un numero, una parola — perché a un
gioco piccolo serve questo e chi ne usa di più è raro. Una prova chiede se una
bandiera *è*, *non è*, *è almeno* o *è al massimo* un valore; un nodo con tre prove
può volerle tutte o una sola. Una porta vuota è una porta aperta, così una
conversazione scritta prima che le bandiere esistessero continua a funzionare.

Una risposta segnata **una volta sola** sparisce dopo essere stata presa. È così
che un regalo si dà una volta, e una domanda si fa una volta, senza scrivere
nemmeno una condizione. La risposta che dà la pozione nel villaggio d'esempio è
esattamente questa: prendila, e il mago non la offre più — ma al suo posto compare
una terza risposta, legata alla bandiera che la pozione imposta.

In partita il riquadro legge prima le battute, poi le risposte si prendono lo
spazio sotto; la croce direzionale muove il cursore e il tasto azione prende la
risposta. Quello che la risposta cambia succede sul momento, prima che il nodo
successivo sia letto: una scena aperta da una risposta parte prima che qualcuno
dica un'altra parola.

Anche la storia finisce nei controlli: una bandiera che nessuno legge, una che
nessuno scrive, un numero chiesto a una bandiera che tiene sì o no, un nodo in cui
nessuno salta. Sono avvisi, non rifiuti — una bandiera scritta per un capitolo che
non hai ancora costruito non è un errore.

La forma di tutto questo dentro il file del progetto è scritta in
[docs/STORY-FORMAT.md](docs/STORY-FORMAT.md).

## Le cose che non ci sono ancora

Un oggetto di scena è un personaggio che la storia può tenere fuori dalla vista.
Il tesoro, la cassa, la gemma, il cartello, la barca — tutto quello che si posa su
una mappa dà già quello che dà, una volta sola. Quello che mancava era il momento:
un sasso che c'è solo dopo che l'incarico è partito, una crepa nel muro che compare
quando hai il martello, un mucchio di foglie con qualcosa dentro.

Ogni scheda di personaggio finisce con **Compare quando**, ed è la stessa
condizione di una risposta di conversazione:

| La condizione | Cosa chiede |
| --- | --- |
| niente | la cosa è sempre sulla mappa, che è il caso normale |
| una bandiera | *è*, *non è*, *almeno*, *al massimo* — i tipi di bandiera e le loro prove |
| un incarico | non ancora offerto, avviato, pronto da chiudere, concluso |

Fino a tre prove, tutte quante o almeno una. Finché la condizione non regge, la
cosa non si disegna, non blocca il passo e davanti all'eroe non c'è niente con cui
parlare: le quattro domande — si vede, mi ferma, posso usarlo, mi dà qualcosa —
hanno tutte la stessa risposta, quindi un tesoro nascosto non è un tesoro che
attraversi camminando.

Le scene sono l'unica eccezione, e apposta: mentre una cutscene va avanti è la
scena a decidere cosa si vede, così un sogno può mostrare una porta prima che
esista. La scena finisce e la porta torna ad aspettare.

Nell'editor una cosa che aspetta si disegna **sbiadita, con la cella tratteggiata**,
così un oggetto che nessuno vede ancora resta un oggetto che trovi e modifichi. E
il campo che gli dà un oggetto dice il resto: quello che tiene esce una volta sola,
dopo è solo qualcosa con cui parlare.

Ai controlli se ne sono aggiunti due per questo: due cose ferme nella stessa cella,
e una condizione messa sull'eroe — che è sempre sulla mappa e sempre nelle tue mani.

## La mappa della storia

Un mondo con tre conversazioni e due incarichi è già difficile da tenere a mente.
**Le trame**, nella barra in alto, lo disegna: persone, quello che dicono, quello
che il mondo ricorda, gli incarichi e le scene, come schede con frecce in mezzo.

Tre tipi di freccia, e la differenza è tutto:

| Freccia | Vuol dire |
| --- | --- |
| continua | la storia va avanti: questa risposta porta a quella scheda |
| tratteggiata verde | questa scheda scrive qualcosa: una bandiera, un incarico, una scena |
| punteggiata ambra | questa scheda chiede qualcosa che un'altra ha scritto |

Una scelta che imposta una bandiera e un nodo la cui risposta è legata a quella
bandiera sono quindi due frecce che puntano alla stessa bandiera, e la conseguenza
si vede senza leggere una riga di JSON. Scegli una scheda e il pannello a destra
dice cosa cambia e **chi lo legge** — ogni nodo la cui porta dipende da quello che
questa ha scritto — con un pulsante che apre la finestra dove quella scheda è
scritta.

Le **catene** sono le linee narrative. Una catena è un nome e un colore e niente
altro: conversazioni, incarichi, scene e bandiere la portano, e un pezzo senza è
grigio. La tavolozza è di nove colori scelti per restare distinti su uno schermo
scuro e per un occhio che confonde rosso e verde (Okabe-Ito); sceglierne uno è un
clic su un pallino nel pannello. Le catene si creano, si rinominano, si ricolorano e
si tolgono dallo stesso pannello, che rende la mappa l'unica finestra che scrive
qualcosa da sola.

Due filtri aiutano in una storia cresciuta: **solo quello che cambia qualcosa**
nasconde le schede dove non succede niente, e le pastiglie nella barra mostrano o
nascondono un'intera catena o un intero tipo di scheda. **E se** è l'unica
simulazione di questo maker: dai a una bandiera un valore finto e la mappa sbiadisce
ogni scheda che il giocatore non potrebbe più raggiungere, così una porta che si apre
in un senso solo si vede. È un giro del grafo, non tutte le combinazioni di stato,
perché due risposte e cinque bandiere sono già trentadue mondi e nessuno li guarda.

Il disegno è un layout a strati scritto in questo progetto (`src/shared/graph.ts`):
colonne per distanza dall'inizio, poi le colonne riordinate dal centro di quello a
cui si collegano, così le linee si incrociano il meno possibile. Niente forze,
niente casualità: la stessa storia dà sempre la stessa figura, ed è questo che la
rende verificabile. La figura è SVG, quindi ogni scheda si raggiunge da tastiera, la
rotella ingrandisce e Inquadra riporta tutta la storia in vista.

I pezzi sono costruiti in `src/shared/trame.ts`, che è una funzione pura del
progetto e ha i suoi test: cosa tocca una scelta, quale nodo non vede mai una
risposta, e dove finiscono le schede.

## L'apertura, il menu, e quello che sopravvive a una finestra chiusa

Un gioco può cominciare prima del mondo. La finestra Regole ha la sua sezione: un
**menu** con *nuova partita* e *continua*, un'**introduzione** facoltativa che si
gioca quando comincia una nuova partita, e un pulsante — *Crea la scena d'apertura* —
che scrive una scena di tipo **Apertura**. Quella scena è una cutscene come le
altre, si gioca prima che compaia il menu, ed è lì che vanno i loghi.

**Una scritta a tutto schermo** è il passo nuovo: una riga di testo, grande,
centrata, su nero, che entra ed esce nel tempo che le dai. Due fanno il nome dello
studio e il titolo, e una sequenza d'apertura classica è tutta qui. La scena
d'apertura è una scena, quindi può anche fare dissolvenze, scosse o dire qualcosa.

**I salvataggi** sono su due livelli, e i due rispondono a due domande diverse.

*Dov'ero?* Lo dice il gioco senza chiedere niente: scrive da solo un salvataggio ogni
volta che l'eroe **arriva in un posto nuovo** (dopo un portale, una porta, una scala)
e ogni volta che la pagina viene lasciata o nascosta — che sul telefono è il momento
che conta. *Continua* rimette l'eroe lì, con i suoi cuori, la sua borsa, le sue
monete, l'ora del mondo e i bauli che ha già svuotato. *Nuova partita* dimentica
tutto e gioca l'introduzione.

*Fammi tenere questo momento* lo dice il **menu del gioco** (**M**, o Start sul
controller): borsa, diario, *Salva*, *Carica*, torna al gioco. Salvare chiede in
quale dei **tre posti** scrivere, e accanto a ognuno mostra l'ora del mondo e il
giorno in cui è stato scritto. Caricare rilegge un salvataggio dentro la partita in
corso, che è il motivo per cui sta nel menu e non solo nella schermata del titolo: un
errore in fondo a un dungeon non è una buona ragione per perdere la serata. Anche il
menu del titolo offre *Carica un salvataggio*, ma solo quando un posto contiene
qualcosa.

**Perché sia una console portatile sia un gioco più grande.** Oro e Argento avevano
un salvataggio solo e lo facevano scrivere dal menu; Skyrim scrive da solo e ti lascia
scegliere da una lista. Questo maker prende la metà gentile di entrambi: non si perde
mai niente se ti dimentichi di salvare, e non si sovrascrive mai niente senza
chiedere. Il salvataggio automatico non viene mai toccato dagli slot, così *Continua*
funziona comunque, qualunque cosa faccia il giocatore.

**File.** Un salvataggio può anche uscire dal browser: *Scrivi un file di
salvataggio…* scarica un JSON chiamato come il gioco e il momento
(`harbour-town-20240506-090705.json`), e *Leggi un file di salvataggio…* lo rimette
dentro. È il backup, il modo di spostare una partita su un'altra macchina e il modo
di tenere una run che vale la pena ricordare. Non si carica niente da nessuna parte:
il file è l'unica cosa che lascia il dispositivo, e solo quando lo chiedi.

Il salvataggio vive nella memoria del browser, sotto il nome del gioco, così il file
esportato funziona anche domani, sulla stessa macchina e nello stesso browser.
Quando il browser si rifiuta di tenere qualcosa — una finestra privata, un telefono
bloccato — il gioco tiene il salvataggio in memoria per la sessione invece di
mostrare un errore. Non si carica niente e non si condivide niente: un salvataggio
non lascia mai il dispositivo.

Anche un telefono può usare il menu: un tocco su *nuova partita* o *continua* lo
sceglie. Per camminare servono ancora tastiera o controller, che è il limite onesto
di un file di gioco che deve girare ovunque.

## L'ora, la luce e il diario

Oro, Argento e Cristallo avevano un orologio vero dentro la cartuccia, con una
batteria: il giorno passava anche a gioco spento, la mattina diventava giorno e il
giorno diventava notte, e la luce diceva quale dei tre era. **Non** contava i passi
dell'eroe: quella è una leggenda, e il filo si controlla. Questo maker tiene le stesse
tre parti della giornata, e lascia che sia il mondo a scegliere come tenerle:

- **Nessun orologio**: sempre giorno, e nulla cambia. È il default, così un mondo che
  non vuole pensare alle ore non deve farlo.
- **L'orologio della macchina**: il mondo segue il computer su cui gira. È il
  comportamento delle vecchie cartucce, senza la batteria.
- **L'orologio del gioco**: un giorno intero dura i secondi che dici (dieci minuti se
  non tocchi nulla), giorno e notte in una sola sessione.

Le ore sono quelle di quei giochi: **mattina dalle 4 alle 10, giorno fino alle 18,
notte per il resto**. Nella finestra Mondo scegli anche l'ora in cui comincia una
partita nuova e se la luce deve cambiare con l'ora: la notte è una velatura scura, la
mattina una calda, e si ferma molto prima che la mappa diventi illeggibile. Il resto
della finestra non è toccato dalla velatura: solo il mondo.

La stessa finestra accende il **diario** (spento di default). Quando è acceso, **J**
apre una pagina sopra il gioco: prima gli incarichi presi e quelli in attesa di essere
chiusi, poi quelli alle spalle, ognuno con il suo stato in una parola. Quello che non è
ancora stato offerto non sono affari del giocatore. È l'idea di Oblivion ridotta a una
console portatile: niente bussola, niente segnalini sulla mappa, solo una pagina che ti
ricorda cosa hai promesso.

L'ora viaggia nel salvataggio quando è il gioco a tenerla. Con l'orologio della macchina
un salvataggio vuol dire *adesso*, che è esattamente ciò che vuole un mondo con un
orologio di quel tipo.

## Come si combatte in un mondo

Nessun maker può essere tutti i giochi di combattimento insieme, e un maker che
finge di esserlo è un maker che ne sbaglia uno. Questo ne offre **sei**, più la
scelta di non combattere: ognuna è una meccanica che un gioco per Game Boy o Game
Boy Color ha davvero pubblicato, con il gioco e l'anno accanto, così chi fa il gioco
può andarlo a provare prima di scegliere.

| Meccanica | Il gioco da cui viene | In una riga | Dove si combatte |
| --- | --- | --- | --- |
| Nessun combattimento | — | camminare, leggere, guardarsi intorno | da nessuna parte |
| Turni, tipi e cattura | *Pokémon Oro / Argento / Cristallo* (GBC, 1999) | uno contro uno, quattro mosse, un tipo che fa più male, un nemico indebolito da catturare | una scena di battaglia |
| Azione sulla mappa, due oggetti su due tasti | *The Legend of Zelda: Link's Awakening* (GB, 1993) | posizione, scudo, due oggetti su due tasti | sulla mappa |
| Giorni, stanchezza e nessun nemico | *Harvest Moon GBC 2* (GBC, 1999) | la sfida sono l'orologio e la fatica | sulla mappa |
| Nove posti su una griglia | *Lufia: The Legend Returns* (GBC, 2001) | nove combattenti, la fila decide chi colpisce, gli elementi si combinano | una scena di battaglia |
| Una barra del tempo condivisa | *Grandia: Parallel Trippers* (GBC, 2000) | tutti percorrono una barra, un colpo a tempo annulla una mossa | una scena di battaglia |
| Un cursore, una pressione | *Resident Evil Gaiden* (GBC, 2001) | una barra scorre sul nemico, e il centro colpisce più forte | una scena di battaglia |

Sei e non quindici: nove meccaniche sono state tolte perché un catalogo che nessuno
può provare è un catalogo che mente su quello che il maker sa fare. Un progetto
scritto con una di quelle si apre lo stesso — il tipo diventa il più vicino che c'è
ancora, e il resto non si muove.

**Cosa cambia quando ne scegli una.** La finestra Regole smette di essere un
modulo e comincia a rispondere: nomina il gioco, **disegna la meccanica** in un
piccolo schermo verde che si muove mentre lo guardi — due creature e un menu di
quattro mosse, una barra con tre combattenti che la percorrono, un cursore che
attraversa un nemico — e poi elenca il giro nell'ordine in cui succede, cosa la
meccanica chiede a te e che arte vuole. Per le quattro che si giocano in una scena
offre anche un pulsante, *Crea la scena di battaglia*. Quel pulsante scrive una
scena vera, di tipo **Battaglia**, con i passi già adatti alla famiglia della
meccanica: una dissolvenza e un nemico che entra scivolando per uno scontro a
turni, uno scuotimento e un nemico che cresce sul posto per uno ibrido. Non è una
scatola nera: è una scena come le altre, e la modifichi passo per passo dalla
finestra Scene, che ora segna le scene di battaglia con una piccola etichetta.

**Un nemico è una conversazione che fa partire uno scontro.** Nella scheda di un
personaggio che cammina c'è il campo *Scena di scontro*. Scegli lì una scena di
battaglia e parlargli fa partire la scena invece del dialogo; lascialo vuoto e
torna a parlare. È tutto qui: niente condizioni, niente script.

**E uno sprite di combattimento, quando la meccanica lo chiede.** Creatura, arma o
arena — lo dice il catalogo — e la scheda del personaggio prende un campo *Sprite
di combattimento* accanto a quello che cammina. In un mondo dove nessuno combatte
il campo non compare, perché un campo che non fa niente è una bugia.

**I controlli dicono quando i pezzi non tornano**: una meccanica che si gioca in
una scena senza nessuna scena di battaglia; una scena di battaglia in un mondo
dove non si combatte; uno scontro in un mondo senza cuori, dove nessuno può
perdere; una scena di battaglia con nessuno dentro; un combattente senza sprite di
combattimento. Non viene bloccato niente: ti viene detto, e decidi tu. E la prima
voce dell'elenco è una risposta vera: un mondo senza combattimento, che è la
scelta giusta più spesso di quanto il genere ammetta.

## Cosa porti con te, e quanto vale

La finestra Borsa è dove un mondo decide la sua economia, ed è corta apposta.

**Un oggetto** è un nome, uno di sei disegnini, una tasca, cosa succede quando lo
usi (niente per ora, una battuta, oppure un cuore indietro) e quanti ne hai
all'inizio. Niente ha un peso e niente ha un prezzo: il numero che conta è quanti
*tipi* stanno nella borsa, che è un'impostazione, perché "trenta tasche" è una
scelta di design e non una simulazione fisica.

**Due tasche.** Le cose normali occupano un posto e si possono buttare. Le cose di
missione non occupano posto, non si buttano, e dicono "non puoi usarlo ora" quando
non c'è niente su cui usarle: il gioco non inghiotte mai un'azione in silenzio.

**Tre borse.** Smeraldo (tasche, conteggi, una striscia di colore per le cose della
storia), Rosso (un elenco semplice con il cursore), A caselle (uno scaffale di
riquadri). Lo stile cambia l'aspetto della schermata della borsa nel gioco; i dati
sono gli stessi, quindi un gioco può cambiare idea senza perdere niente.

**Le monete** sono facoltative e possono essere quante vuoi — soldi e gettoni del
saladino in una borsa sola, che è esattamente il caso che rendeva la cosa
necessaria. Un baule o una cassa possono contenerne venti invece di un oggetto, e
la borsa mostra il portafoglio in cima.

Nel gioco premi **I** (o Y sul controller) per aprire la borsa: le frecce muovono,
Invio usa, X butta, I o Esc chiude. Esc chiude la borsa *prima* di chiudere il
gioco.

## Il riquadro, il carattere e il mondo fuori

L'aspetto delle parole è un'impostazione del progetto, non una fatica riga per
riga: quattro riquadri (arrotondato, semplice, chiaro come su una console
portatile, pergamena), otto caratteri, tre dimensioni e tre colori del testo.
Menu, dialoghi, titoli e finestra di gioco seguono tutti la stessa scelta, e la
finestra Regole mostra una striscia del risultato vero mentre scegli. Il riquadro
è pieno: quello che sta dietro si ferma al suo bordo, perché un prato letto
attraverso una riga di testo è una riga di testo da indovinare.

Gli otto caratteri sono di due famiglie. Quattro sono quelli che il sistema ha —
un senza-grazie, una macchina da scrivere, un libro, uno spaziato — e quindi
somigliano alla macchina su cui gira. Gli altri quattro sono caratteri pixel che si
portano i propri bit: tre li **disegna questo maker**, un pixel alla volta (*Pocket*
sottile, *Pocket* grasso, *Pocket* arrotondato, quest'ultimo dietro ai menu tondi e
cicciosi di una console portatile del 1992), e uno è **Unscii** di Viznut
(Ville-Matias Heikkilä), che è di pubblico dominio. Nessun file di font viaggia con
un gioco: i glifi sono bit nel codice (cinque per sette quelli disegnati, otto per
otto Unscii), quindi non costano niente da spedire, funzionano nel file unico
esportato e non c'è niente da comprare. Anche le accentate ci sono, perché
l'italiano ne ha bisogno. Le dimensioni sono un set corto — piccola, normale,
grande — e i caratteri pixel si disegnano a scale intere, così un quadrato resta un
quadrato.

Un gioco comincia in **Unscii**: un carattere da cartuccia, otto per otto, nitido a
ogni misura, ed è il motivo per cui un progetto nuovo non si apre più in un
senza-grazie di sistema che sembra un modulo da compilare.
`fonts/unscii-8.hex` è il file originale, e `node scripts/crea-font.mjs` trasforma
i caratteri che servono al maker in `src/shared/font-unscii.ts`.

La finestra Regole ha **nove schede** (acqua, combattimento, apertura, tempo,
menu, testi, musica, storia, verifiche) invece di un unico lungo scorrimento. Ogni
scheda resta nella pagina, così una ricerca o un test trova comunque quello che
cerca.

Anche il **menu del gioco** ha il suo aspetto: *un riquadro di lato*, come la
console portatile che apriva una scatola nell'angolo, o *tutto lo schermo*, come fa
un gioco più grande. È nella finestra Regole, sotto l'ora e il diario, ed è
un'impostazione del progetto come tutto il resto.

Quando una battuta non viene, la scheda del dialogo ha un link **Chiedi aiuto a
un'AI**. Apre un elenco corto — prima Duck.ai, perché è gratis e non tiene un
profilo di te, poi Mistral, Claude, Gemini e ChatGPT — e la pagina scelta si apre
in un pannello in basso. È una pagina di qualcun altro: non ha il ponte, non ha
Node, non ha i file, e solo `https`. Se la pagina non si può mostrare, si apre nel
browser. Il creatore, da solo, non manda niente da nessuna parte.

## Niente viene mai tagliato

Il riquadro del dialogo non è una finestra fissa con il testo che cade fuori dal
basso: **misura prima le parole** e cresce per contenerle. Se una battuta è più
alta della finestra di gioco — una lunga, o una finestra piccola — si legge **una
pagina alla volta**, con `2/3` nell'angolo, e il tasto azione gira la pagina prima
di passare alla battuta dopo. Niente viene saltato e niente va perso.

La stessa regola vale ovunque si disegni una parola: il titolo del gioco, il nome
di un oggetto nello zaino, la riga di uno slot, una card dell'apertura. Una riga
troppo larga per il suo riquadro viene rimpicciolita, e se nemmeno la misura più
piccola basta finisce con dei puntini invece di uscire dal bordo. I caratteri pixel
si disegnano a scale intere, quindi la misura più piccola è un pixel per pixel:
leggibile, e dentro il riquadro.

Il fondo di un riquadro si misura, non si indovina. Ogni riga che sta contro il
bordo basso del menu, degli slot, del diario e del dialogo si posiziona partendo
dall'altezza delle lettere davvero disegnate: cambiare carattere o misura non
lascia mai una riga di piedi appoggiata sul bordo. Il contatore delle pagine di una
battuta lunga (`1/2`) si scrive da destra verso sinistra, per la stessa ragione. E
la striscia dei tasti in fondo alla finestra di gioco ha una riga sua: il quadro si
misura su quello che resta, quindi la barra non può coprire l'ultima riga di un
riquadro.

## La finitura del quadro

La scheda *Le parole* delle regole tiene una tendina sola che cambia ogni
fotogramma del gioco: **la finitura dello schermo**. Tre risposte, e la prima è la verità del
maker — quello che hai disegnato è quello che ottieni.

| Finitura | Cosa fa |
| --- | --- |
| **Pulito, come disegnato** | niente |
| **Otto colori, come uno schermo a colori** | ogni pixel diventa uno di otto inchiostri — erba, acqua, sabbia, pietra, tetto, crema, inchiostro — con un retino ordinato sulle tinte che stanno in mezzo |
| **Quattro verdi, come un Game Boy** | lo stesso, lungo una scala di luminosità, nei quattro verdi del primo Game Boy |

Si fa al **quadro**, non al monitor. Il mondo si disegna alla sua misura, 320 × 224,
si chiede a ogni pixel a quale inchiostro appartiene, e solo dopo il risultato
viene ingrandito alla finestra coi bordi netti. È per questo che il retino è un
disegno della pittura e non un velo sul vetro — ed è per questo che un prato resta
un prato invece di diventare una moiré.

Il retino è **ordinato** (una tabella di Bayer quattro per quattro), non casuale: lo
stesso fotogramma esce sempre allo stesso modo, e uno sprite che cammina non
fruscia né sfavilla. La spinta è volutamente piccola — un colore piatto deve finire
sul suo inchiostro, e solo le tinte *fra* due inchiostri possono diventare un
disegno. Allargala fino a metà banda e tutto lo schermo diventa un retino: è la
differenza fra un gioco a colori e una scacchiera.

Sinceri su quello che è stato provato e buttato, perché un aspetto si sceglie
guardandolo:

- **cinque inchiostri** — con così pochi, la maglia dell'eroe e il prato finiscono
  sullo stesso inchiostro, e l'eroe sparisce nell'erba al centro dello schermo;
- **la griglia di un LCD, le righe di una televisione, una vignettatura, gli angoli
  curvi di un tubo catodico** — sono effetti di uno *schermo*, e alla misura in cui
  il gioco viene disegnato coprono metà dei pixel. Il prato diventa una moiré e il
  riquadro del dialogo diventa illeggibile: esattamente il tipo di shader che su un
  gioco così sta male;
- **qualsiasi cosa con un vero programma di shader** — non serve, e non
  funzionerebbe nel singolo file esportato su una macchina che ha solo un browser.

Confrontare solo per luminosità su una tavolozza che ha tinte diverse trasforma un
prato verde in coriandoli di crema e rosso, quindi la finitura a otto colori cerca
l'inchiostro più vicino nelle tre dimensioni mentre quella a quattro verdi cammina
su una scala. Sono entrambe un piccolo ciclo su settantamila pixel: niente WebGL,
niente memoria video, niente che chieda più degli otto gigabyte in cui il maker
promette di stare.

La finitura non tocca mai l'arte di partenza. Gli sprite, le caselle e le tavolozze
del progetto sono esattamente quelle che hai salvato; il passaggio avviene sul
quadro finito, mentre va verso la finestra — così un progetto si può finire in un
modo oggi e in un altro domani, e spegnendola si riprende il disegno pixel per
pixel. Il gioco esportato porta lo stesso codice, quindi il file che dai a qualcuno
somiglia a quello che hai provato.

## Quattro tracce, e ognuna tiene il suo tempo

La finestra Musica è un tracker e un piano roll insieme, perché è così che i due
mestieri disegnavano la stessa cosa: **il tempo scorre da sinistra a destra, la nota
dal basso verso l'alto**, una corsia per traccia, le quattro corsie impilate così
che una battuta si legga in verticale come su un tracker. Una nota è una barretta
che si clicca, si allunga trascinando e si cancella cliccandola di nuovo.

Il villaggio d'esempio arriva **muto**: la finestra si apre senza nessun brano e con
un solo pulsante *Nuovo brano*, così niente suona sopra un progetto prima che chi lo
fa abbia scritto una nota.

Una traccia dice cosa suona: **una melodia, una batteria, o niente**. La melodia
sceglie uno strumento (la quadra con i suoi quattro duty cycle, il triangolo, il
dente di sega, la sinusoide, il rumore) e legge le note da una scala; una batteria è
otto righe invece di dodici semitoni (cassa, rullante, charley chiuso e aperto, tom,
battito, shaker, crash), e un charley lasciato lungo è un charley aperto. Una
traccia muta tiene quello che c'è scritto senza fare rumore.

**Ogni traccia conta nella sua misura** — 2/4, 3/4, 4/4, 5/4, 6/4, 7/4, 3/8, 6/8,
12/8 — e le griglie si disegnano di conseguenza, quindi una melodia in tre quarti
può correre contro una batteria in quattro quarti. La velocità è un numero solo per
tutto il brano, battiti al minuto, con la durata di una riga scritta sotto in
secondi; **Batti** ricava il tempo da quattro colpi del dito. Una traccia tiene fino
a quattro frasi da una a otto battute, le suona in ordine e ricomincia, quindi una
frase di due battute contro una di quattro si ritrova ogni quattro battute:
polimetria, e per scelta non un errore. **La striscia sopra la griglia è la frase**:
trascina la sua estremità destra e la frase si allunga o si accorcia di una battuta
alla volta, le note oltre il nuovo fondo messe da parte invece che buttate via, e la
striscia dice quante battute tiene. Una frase comincia dove finisce la precedente,
quindi solo il lato destro è una presa.

**Copia prende la frase della corsia su cui sei, incolla la scrive nella corsia su
cui sei** — è così che una figura di batteria diventa una melodia, o che una frase
sale di un'ottava. Viaggiano le righe, il tempo, non le battute: una battuta è lunga
diversa in ogni misura, quindi una figura in tre quarti incollata in quattro quarti
tiene il suo ritmo e guadagna una battuta.

Le scale sono le dodici che si usano davvero — maggiore, minore, i modi, le due
pentatoniche, il blues, e tutte e dodici le note per chi non vuole aiuti. La griglia
**spegne le note fuori scala** e un clic su una cade sulla nota più vicina che sta
dentro, con i pareggi che vanno in su. È una mano sulla spalla, non un lucchetto.

Ci sono tre effetti su una traccia — **tono** (un filtro), **movimento** (vibrato,
tremolo, coro) e **eco** — e due su tutto il brano: **colore** (caldo, spinta,
sgranata) e **supporto** (nastro, radio, vinile). Cinque manopole e non una di più:
questo maker ha visto cosa fanno ottanta manopole a chi vuole solo un motivo per un
villaggio. I nomi vengono da come è organizzato un piccolo sintetizzatore FM; il
codice è di questo maker, e i crediti dicono da quale lettura è nato.

Non serve cercare le note col mouse. Clicca una casella e la traccia ha un cursore:
le frecce lo spostano, `Invio` scrive e toglie, `Pagina su` e `Pagina giù` cambiano
traccia, e la testa della corsia dice su che nota e su che riga sei. `Inquadra`
sposta la finestra della traccia sulle note che ha già, e i pulsanti dell'ottava la
spostano di dodici. Quando restano note sopra o sotto l'ottava visibile la corsia lo
dice (`↑2`), così niente si perde fuori da una striscia che ne mostra una sola.

**Gioca** fa partire il brano sul posto e una riga ambra cammina **su ogni corsia
col suo tempo**, che è il modo più veloce per sentire che le frasi non coincidono. La
stessa finestra rende il brano in un **file wave** da tenere o da mandare: il lavoro
avviene fuori dall'orologio audio, quindi funziona anche con l'audio spento e dà gli
stessi byte su qualunque macchina.

Nel gioco i brani sono del mondo. *Regole → La musica* accende o spegne la musica e
sceglie il motivo con cui comincia una partita nuova, da un elenco che **fa sentire
ogni brano prima di sceglierlo**. Una scena porta un brano suo, e una scena senza
lascia suonare quello che c'è: è così che un tema passa di stanza in stanza, e che un
tema di boss può cominciare nel corridoio prima della porta. I brani viaggiano dentro
il file del progetto e dentro l'HTML esportato: sono numeri, non registrazioni,
quindi un brano di due battute pesa meno di una riga di questo README e il file
singolo che mandi lo suona lo stesso.

Quello che non è: non c'è importazione MIDI e non c'è un editor di effetti sonori. Un
brano si scrive a mano, come si faceva sulle macchine a cui questo maker somiglia. La
forma di un brano dentro il file del progetto è scritta in
[docs/MUSIC-FORMAT.md](docs/MUSIC-FORMAT.md).

## Le preferenze dell'officina, e l'aiutante nell'angolo

La finestra Preferenze (l'ingranaggio nell'angolo) tiene quello che appartiene a
**te** e non al gioco: la lingua dell'editor, i colori che indossa e il piccolo
aiutante. Le due finestre dicono alla prima riga di che cosa si tratta — una
regola parla del gioco, una preferenza dell'officina — e niente passa da una
all'altra.

I **temi** sono le palette che tutti conoscono: Midnight, Monokai, Tokyo Night,
Everforest, Gruvbox, Nord, Solarized light. I valori sono colori; i nomi sono
quelli degli schemi da cui vengono, e nessuno di loro arriva mai al gioco che stai
facendo.

L'**aiutante** è un fuoco fatuo che sta dove lo lasci — trascinalo dalla testa e
ricorda il posto anche dopo un riavvio. Saluta una volta e poi aspetta: la finestra
si apre con un campo già a fuoco, e una nota che nessuno ha chiesto si legge come
un'interruzione. Dal tuo primo clic segue quello che tocchi — ogni campo di ogni
finestra ha una nota sua, una frase su a cosa serve e una sulla scelta selezionata,
quindi non ripiega mai su «una riga di testo». Un test legge il sorgente
dell'interfaccia e fallisce quando un campo viene aggiunto senza nota. Dice una
frase una volta, non due, e la voce la legge una volta. Scrivi nella sua casella
e cerca nella finestra: nomina i campi che corrispondono, apre la finestra e la
scheda che li contiene e ci mette il cursore. Conosce anche gli scenari del
progetto e la barra delle viste, quindi uno scenario col suo nome o *Musica* col
suo nome sono a un clic; ogni risultato dice dove sta, ed è così che due letture
della stessa parola restano distinte. Un pulsante non viene mai offerto: «Elimina
lo scenario» è un pulsante, e un aiutante che lo elenca fra i risultati cancella
uno scenario a chi voleva solo leggerne. Sotto la ricerca c'è **Cosa non va**: la
stessa lista della scheda Verifiche, prima gli errori, le prime tre righe qui, e un
clic su una riga apre le verifiche. Non parla mai con un server. Quando
una nota non basta c'è una sola via onesta: il link *Chiedi aiuto a un'AI*, che
apre lo stesso elenco delle schede del dialogo.

Può leggere una nota ad alta voce con le voci che **il sistema operativo ha già**:
non si scarica nulla, nulla esce dalla macchina, e un sistema senza voce per la
tua lingua semplicemente resta muto. Su Linux il programma chiede a Chromium lo
speech dispatcher per nome, perché lì la sintesi vocale è spenta di default e un
aiutante muto sembra rotto. Uno speech dispatcher costruito su espeak risponde con
ogni lingua incrociata con ogni variante che porta — quasi quindicimila nomi,
quasi tutti *Afrikaans+Adam* — quindi l'elenco nelle Preferenze tiene la voce
semplice di ogni lingua in cui potresti scrivere, e il motore prende da sé la voce
semplice quando l'elenco non viene consultato. Spegnerlo lo nasconde; puoi nascondere anche
il pulsante che lo riporta, e allora sparisce finché non torni nelle Preferenze.
Mentre la modalità Gioco è in corso l'angolo è di chi gioca, e l'aiutante si fa da
parte.

## Immagini, e un logo al posto del nome

Una scena può essere fatta di **immagini**: file PNG di qualunque dimensione,
importati dal disco e portati dentro il progetto come dati, così il gioco esportato
resta un unico file HTML che si apre da solo.

- Un mondo tiene fino a **quaranta immagini**. L'import misura il file dai suoi
  stessi byte — la dimensione è scritta nell'intestazione del PNG — così non c'è
  niente da digitare e niente da sbagliare.
- In una scena, un passo del tipo **Un'immagine** le sfoglia, con nome e dimensione
  di ognuna, e sceglie come riempie il riquadro: *entra intera* (tutta l'immagine,
  centrata, nero intorno), *riempi il riquadro* (tagliando i bordi, senza bande) o
  *stira* (per i rari casi che lo chiedono).
- Il disegno è al pixel più vicino e non viene mai sfumato: una linea di un pixel
  resta di un pixel a ogni dimensione, che è quello che vuole un logo bianco e nero
  quando cresce fino a riempire lo schermo di una console portatile.
- La card entra ed esce sul suo tempo, esattamente come una card di parole, così le
  due possono stare una dopo l'altra in un'apertura senza cuciture.

**Anche il titolo può essere un logo.** Regole → l'apertura → *Il titolo del menu*:
scegli un'immagine, o importane una sul momento. Senza logo il nome viene disegnato
con il carattere pixel del mondo, come prima; con un logo, il menu mostra il tuo.
Un logo che sparisce riporta il nome, e la scheda Controlli dice cos'è successo.

Un'immagine è limitata a 4096 pixel per lato e a pochi megabyte: un file scappato
non deve finire in ogni salvataggio automatico. Non si carica nulla da nessuna
parte, non si sfuma nulla, e non resta niente sul disco quando il progetto si sposta
su un'altra macchina.

## L'eroe lo fa chi gioca

Un mondo può lasciare l'eroe a chi lo gioca. Regole → l'apertura → *Chi fa l'eroe*:
**l'eroe disegnato dal mondo**, oppure **chi gioca sceglie chi entra in scena**. Con
il secondo, una nuova partita si apre con il creatore di eroi prima del mondo (e
prima dell'introduzione): dieci righe, le frecce per muoversi e per cambiare, Invio
per andare avanti, *Un altro, a caso* per un eroe che nessuno ha disegnato a mano,
*Comincia la storia* per iniziare.

Tutto in quella schermata è la stessa ricetta che il maker dipinge nella scheda di
un personaggio — corpo **M**, **F** o **N**, carnagione, capelli e colore, cosa va
sul busto, cosa va sulle gambe e i loro colori — disegnata dal maker stesso, quindi
non c'è nessun file da spedire e la ricetta viaggia dentro il salvataggio. Torni al
gioco e l'eroe che hai fatto è ancora lì; un salvataggio scritto prima che questa
cosa esistesse riporta semplicemente l'eroe del mondo.

La ricetta vince su tutto: un foglio di sprite o una bambola dati dal mondo lasciano
il posto alla persona che chi gioca ha chiesto di essere. Un mondo che non accende
l'interruttore si gioca esattamente come prima.

## Le voci, da tre lettere

Il gioco può leggere i dialoghi ad alta voce, e tutto il sistema sta in una lettera
per personaggio. Si accende nelle Regole, sotto *le parole*: **Voci nel gioco**. Da
quel momento ogni battuta viene letta quando compare, e una battuta che passa alla
seconda pagina non viene ripetuta.

La lettera è la stessa del corpo — **M**, **F**, **N** — e la scheda del personaggio
la mostra come *Voce*: vuoto significa *come dice il corpo*, cioè il corpo di una
bambola quando c'è, e il tipo di cosa quando non c'è (le persone parlano da persone,
un cartello e una cassa con la voce neutra). Sceglierne una delle tre serve a dare a
un gatto una voce profonda o a un piccolo robot una voce acuta.

| lettera | tono | ritmo |
| --- | --- | --- |
| M | 0.75 | 0.95 |
| F | 1.25 | 1.05 |
| N | 1.00 | 1.10 |

**Non si scarica nulla e nulla viene impacchettato nel gioco.** Il motore è quello
che la macchina ha già — la stessa voce di sistema che usa l'aiutante — quindi un
mondo con le voci non costa un megabyte in più, gira su un PC da 8 GB di memoria
senza singhiozzi, e si apre ancora con un doppio clic come un unico file HTML. Un
modello d'epoca come klattsch o vintage-voice suonerebbe più da console del 1992, ma
è un modello da spedire e un motore da avviare per ogni battuta; il maker prende di
proposito l'altra strada, e la tabella qui sopra è il punto in cui quella scelta
vive. Se il sistema non ha una voce per la lingua del gioco, il riquadro resta
zitto invece di leggere l'inglese con la bocca italiana.

Nel gioco chi gioca può spegnere le voci senza uscire: il menu ha una riga che dice
**Voce: sì** o **Voce: no**, e c'è solo nei mondi in cui la regola è accesa. La
scelta vale per la sessione, come il volume di una console.

Anche l'aiutante nell'angolo parla con una lettera, scelta nelle Preferenze come
*il suo tono*: le stesse tre, così può essere una donna, un uomo o una piccola
macchina.

## Persone fatte a strati, come nel 1998

L'eroe, il contadino e il mago si possono **comporre invece che disegnare**: scegli
un personaggio sulla mappa e sotto il suo sprite trovi *Come appare*. Passa da *Il
disegno che dà il programma* a *Una persona che compongo qui* e l'intera camminata
da 48 × 96 viene disegnata per te, strato per strato:

- un **corpo**, come una lettera sola: **M** (le spalle più larghe), **F** (la vita
  più stretta, i fianchi più larghi) oppure **N** (senza spalle né fianchi — una
  macchina, o un'armatura). Il template sotto è semplice di proposito: testa,
  collo, spalle, due braccia, un busto, due gambe, e niente altro. Non c'è
  anatomia da vedere in una bambola senza vestiti, e non ci sarà mai;
- una **carnagione**, una delle quattro;
- **capelli** — calvo, corti, lunghi, chignon, berretto — in uno dei sei colori;
- cosa copre il **busto**: niente, una camicia, una tunica, una veste, un cappotto;
- cosa copre le **gambe**: niente, pantaloni, pantaloncini, gonna;
- il **colore del capo** e quello dei pantaloni, otto per ciascuno;
- un **profilo** per le due viste laterali: la testa si sposta in avanti, un
  occhio, un naso, un orecchio, un braccio solo, e le gambe si scambiano con il
  passo. I tre disegni che vengono col programma fanno lo stesso, così camminare
  a sinistra sembra camminare a sinistra e non un fronte con un occhio in meno.

È il trucco di tutti i giochi di ruolo di fine anni Novanta: un corpo nudo e i
vestiti sopra, così venti abitanti escono da un disegno solo. Non costa niente —
una persona è una **ricetta nel file del progetto**, non un'immagine, quindi un
mondo con duecento persone non pesa un byte di più, e il gioco esportato se le
disegna da solo. *Sorprendimi* ne inventa una; *Torna al disegno* restituisce il
personaggio all'artista che viene col programma. Uno sprite importato, se c'è,
vince sulla bambola: la nota lo dice invece di fingere il contrario. La bambola
blocca il passaggio con i piedi, esattamente come l'eroe, e cammina con le sue
gambe.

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
npm test             # 355 test automatici
npm run test:e2e     # guida l'app vera, in inglese e in italiano
```

Il giro end-to-end apre l'app, aggiunge una scena, la rinomina, torna al villaggio,
dipinge, riempie, annulla, posa un personaggio,
scrive cosa dice, scrive `wasd` nel nome del gioco per vedere arrivare le lettere
invece della telecamera che si sposta, apre l'elenco delle AI e lo chiude, posa un portale con la
procedura guidata e controlla dove esce, lo toglie, aggiunge un passo alla cutscene
iniziale, apre la finestra Mondo, cambia una regola e legge il controllo che ne
nasce, sceglie una meccanica di combattimento e legge la scena di battaglia che il
maker costruisce per lei, crea la scena d'apertura e guarda le sue scritte finire
sul menu in modalità Gioca, apre la finestra Missioni e crea una missione con la
procedura guidata, costruisce l'interno di una nave, controlla il file di
salvataggio, accende un orologio e un diario e guarda il diario coprire lo schermo in
modalità Gioca, apre il menu del gioco e salva in uno slot, chiude e ricarica, posa
un cavallo, legge i campi della cavalcatura sulla sua scheda, toglie il cavalcare e
lo rimette, toglie il cavallo dal mondo, posa il monopattino e la e-bike del rider, entra dalla porta in modalità Gioca per
vedere la dispensa e la cutscene, apre la finestra Musica e la trova senza brani, crea il primo, scrive una nota sulla
griglia col mouse e la toglie, dà a una traccia una seconda frase e una misura sua,
guarda un clic fuori scala cadere sulla nota giusta, controlla che l'aiutante abbia
una nota per ogni campo di quella finestra, fa suonare il brano e lo ferma, spegne e
riaccende la musica
nelle regole, dà a una scena un passo che cambia il motivo, poi costruisce un file
di gioco dall'esportazione e gioca *quello*: la promessa "un file che funziona" viene
verificata, non data per buona. Sono 448 controlli, in inglese e in italiano. Gli
screenshot finiscono in `/tmp/lazy-rpg-maker-shots`.

I test automatici coprono le cose che si rompono in silenzio: le misure dei fogli
di sprite e i rifiuti, la lettura dell'intestazione PNG, un viaggio fra portali e
la regola che evita il rimbalzo, una porta che parte per un'altra scena e il
salvataggio che ricorda quale, un file vecchio che si apre come una scena sola, il sentiero che esce da uno scenario e rientra dal
lato opposto del successivo, ogni regola dell'acqua e l'orologio
dell'annegamento, i cuori e i due ritorni, il cavallo su cui si sale e la barca che
galleggia dove le regole non farebbero passare chi va a piedi, lo scendere che vuole
spazio, il salvataggio che ricorda cosa stavi cavalcando, i controlli stessi, i quattro riquadri
e i sette caratteri, le tre dimensioni del testo e la striscia di anteprima, la
telecamera che segue l'eroe e lascia finire la mappa dove finisce, ogni tipo di passo
di una scena, le transizioni, il ridimensionamento della mappa, la borsa e le sue
due tasche, il dono che un baule fa una volta sola, il portafoglio e le sue monete,
le quindici meccaniche di combattimento e la scena di battaglia che ogni famiglia
produce, il nemico che fa partire uno scontro invece di un discorso, i cinque tipi
di incarico e le tre battute che chi la dà recita, le tre parti della giornata e i
suoi due orologi, l'ordine del diario e il suo tasto, l'ora che viaggia in un
salvataggio, i tredici tipi di portale e il ponte che una nave si costruisce, gli
slot, il nome di un file di salvataggio, il menu che ferma il mondo e il titolo che
offre solo quello che esiste, le scritte d'apertura e il menu,
i glifi dei quattro caratteri pixel e le accentate che portano, il modo in cui una nota
si ritrova partendo dalla sua traduzione italiana, ogni fotogramma di una bambola
dentro i suoi sedici per ventiquattro pixel e i cinque colori che può usare, un
salvataggio che torna con la sua borsa e i suoi bauli già svuotati, un salvataggio rifiutato dalla memoria del browser che ripiega sulla
sessione, la lettura di un progetto salvato con la versione 1, e la finitura del
quadro: che un colore piatto finisca su un inchiostro solo, che gli otto inchiostri
e i quattro verdi siano gli unici colori rimasti, e che un progetto che chiede una
finitura che questa versione non ha ripieghi sul disegno invece che su uno schermo
bianco; e la musica: una melodia che resta monofonica qualunque cosa ci si scriva
sopra, una cassa e un rullante che suonano insieme mentre due casse no, una nota
tagliata invece che buttata quando una frase si accorcia, le righe di una battuta in
ogni misura, una traccia in tre quarti contro una in quattro quarti, un clic che cade
sulla scala coi pareggi in su, le quattro tracce che un file rotto chiede e che
riceve lo stesso, un brano della prima versione diventato frasi senza perdere una
nota, gli eventi che una traccia muta non produce, gli oscillatori e il rumore che
una passata prenota su un contesto che li conta, l'intestazione di un file wave, e il
brano che una scena porta o lascia suonare.

## Crediti

Il maker è scritto da zero e non contiene codice di terzi. Questi sono i lavori
letti mentre si costruivano le parti difficili da azzeccare, e che cosa è stato
preso da ciascuno. Nominarli costa un paragrafo ed è la cosa onesta da fare.

- **Unscii** (pubblico dominio, Viznut — Ville-Matias Heikkilä): il carattere
  bitmap otto per otto con cui si apre un gioco nuovo. Il file è tenuto intero in
  `fonts/unscii-8.hex`, i glifi che servono al maker sono generati da
  `scripts/crea-font.mjs`, e i bit viaggiano dentro il codice, così un gioco si
  porta dietro le sue lettere.
- **TinyMusic** (MIT, Kevin Ennis): la forma di un piccolo scheduler su WebAudio —
  un orologio, un lookahead, le note prenotate in anticipo. Quello che c'è qui sono
  poche decine di righe scritte per questo progetto, ma sono state scritte dopo
  aver letto quello.
- **BeepBox** (MIT, John Nesky): di che cosa è fatto uno strumento chiptune, e
  quanto può fare un browser con una manciata di oscillatori. Non è stato copiato
  codice, né tabelle di accordatura, né preset di strumenti.
- **Bosca Ceoil** (FreeBSD, Terry Cavanagh) e il player GBT di **GB Studio** (MIT,
  Chris Maltby): la griglia di un tracker — una corsia per canale, il tempo in
  orizzontale, le righe in verticale — e la disciplina di quattro canali e non uno
  di più.
- **Pan Docs**, la documentazione pubblica della console portatile: i quattro duty
  cycle, il canale di rumore come registro a scorrimento, il volume da zero a
  quindici. I fatti di una macchina non appartengono a nessuno.
- **demake-synth**, il firmware FM-1 di Iñigo Hernández (GPL-3.0): come è disposto un
  piccolo sintetizzatore — un carattere per suono, un movimento sopra, poi un colore
  e un supporto su tutto il mix — e i nomi degli ultimi due. Non è stato copiato
  codice: una licenza non è un suggerimento, e l'idea era quello che serviva.
- **Yarn Spinner** (MIT) e **ink**, con il suo editor **Inky** (MIT, inkle): una
  storia raccontata come un grafo di nodi con porti in mezzo, e l'abitudine di
  guardare quel grafo dall'alto invece di leggerlo come un copione. Le forme dei
  nodi e degli effetti qui sono di questo progetto.
- **Twine** (GPL-3.0, Chris Klimas e i contributori di Twine): la mappa di schede
  con linee in mezzo, e i colori per gruppo. GPL vuol dire che è stato guardato e
  riscritto, mai copiato: nessuna riga di Twine è in questo progetto.
- **Dialogic 2** (MIT, per Godot): personaggi, scelte ed effetti in una finestra
  sola, che è la forma che ha la finestra della conversazione.
- **dagre** (MIT) e **Cytoscape.js** / **Graphology** (MIT): il vocabolario di un
  layout a strati — ranghi, baricentri, riduzione degli incroci — e di nodi e archi
  con attributi. Il layout in `src/shared/graph.ts` è scritto per questo progetto e
  non dipende da nessuno di loro; sono stati la mappa del terreno.
- I **caratteri pixel** li disegna questo maker, un pixel alla volta, quindi non
  portano licenze e non chiedono crediti; le **voci** sono quelle già installate
  sulla tua macchina.

Niente di tutto questo è una dipendenza: la licenza qui sotto resta MIT, e il gioco
esportato non porta codice preso in prestito.

## Licenza

MIT. Fanne quello che vuoi.
