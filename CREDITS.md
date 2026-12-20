# Credits

Lazy RPG Maker is MIT, and it is an independent implementation: it was born from
a request to fork [RPG Paper Maker](https://github.com/RPG-Paper-Maker/RPG-Paper-Maker),
whose licence is an end user agreement that forbids redistribution in whole or in
part. No code, no asset and no data of that project is here.

This file has two parts, because two different things are owed.

- **Code and assets reused** are works whose pixels, glyphs or algorithms are in
  this program. Their licences travel with the program in `LICENSES/`.
- **Inspiration and thanks** are works that were read, played or looked at while
  building this one. They are named because a licence or a plain sense of fairness
  asks for it, not because a line of them is here.

## Code and assets reused

### RetroChips.js — MIT

The FM voice. The wiring of the eight algorithms and the ADSR shape of an operator
are adapted from [RetroChips.js](https://github.com/jarivas/retrochips), in
`src/lib/retrochips/chips/ym2612.ts` and `presets.ts`, into `src/shared/fm.ts` and
`src/shared/sound.ts`. The MIT licence text is in
`LICENSES/retrochips-MIT.txt`, with the list of what was taken.

What is ours: booking a voice on the audio clock, the scheduler, the effects, the
mix and the wave renderer.

### Unscii — public domain

The eight by eight bitmap face a project can set as its font. Unscii is by Viznut
(Ville-Matias Heikkilä) and is in the public domain. The file is kept whole in
`fonts/unscii-8.hex`; `node scripts/crea-font.mjs` turns the code points this
program needs into `src/shared/font-unscii.ts`, so the glyphs travel inside the
code and a game carries its letters with it.

### FluidR3 General MIDI — MIT

The optional sampled instruments, downloaded on request and never bundled. FluidR3
is by Frank Wen, distributed under the MIT licence, and the files are read from the
[midi-js-soundfonts](https://github.com/gleitz/midi-js-soundfonts) project, which
publishes one instrument per file. `src/main/bank.ts` reads them into
`userData/banks/gm`; a project that names an instrument nobody downloaded falls
back on the oscillator under it.

### The pixel fonts of the games — ours

Pocket, Pocket bold and Pocket round are drawn for this program one pixel at a
time, so they carry no licence and need no credit. The four system faces of a game
(mono, serif, wide, system) are the fonts the machine already has.

### Nothing was taken from these

- **"Pokemon 8bit Style Asset Pack" by ApoloA4 (itch.io)**: its page states no
  licence, so not one of its files or pixels is in this project. The trainer,
  nurse, doctor, seller and the six creatures of the palette are original drawings
  made for this maker after looking at its 16-pixel grid. The idea of a small
  monochrome overworld sheet was the only thing taken.
- **RPG Paper Maker**: see above. Ideas are not copyrightable; the expression here
  is original.
- **Twine** (GPL-3.0) and **demake-synth** (GPL-3.0): looked at and rewritten,
  never copied. No line of either is in this project.

## Inspiration and thanks

### The tools

- **GB Studio** (MIT, Chris Maltby): a game as a list of scenes rather than one open
  world, and the discipline of four channels of sound.
- **RPG Maker**: the vocabulary of the trade — the event, the switch, the quest —
  and the wish to spare a maker the parts that are only bookkeeping.
- **RPGReactor** (MIT): folding blocks of steps and copying them between scenes.
- **Bosca Ceoil** (FreeBSD, Terry Cavanagh): a tracker a person can learn in an
  evening.
- **BeepBox** (MIT, John Nesky): what a chiptune instrument is made of.
- **TinyMusic** (MIT, Kevin Ennis): the shape of a small scheduler over WebAudio —
  a clock, a lookahead, notes booked ahead of it.
- **demake-synth**, the FM-1 firmware by Iñigo Hernández (GPL-3.0): the layout of a
  small synthesizer — a character per patch, a movement on it, then a colour and a
  medium over the whole mix — and the names of the last two. No code, sample,
  preset or parameter was copied.
- **ymfm** (BSD-3-Clause), **Plaits/Braids** (MIT, Mutable Instruments),
  **TinyMidiLoader** (MIT): read for the shape of an FM operator and of a standard
  MIDI file. The Standard MIDI reader and writer in `src/shared/midi.ts` are
  written for this project.
- **Pan Docs**: the four duty cycles, the noise channel as a shift register, the
  volume from zero to fifteen. The facts of a machine are not owned by anybody.
- **Yarn Spinner** (MIT) and **ink**, with its editor **Inky** (MIT, inkle): a story
  told as a graph of nodes with gates between them.
- **Dialogic 2** (MIT, for Godot): characters, choices and effects in one window.
- **dagre** (MIT), **Cytoscape.js** (MIT), **Graphology** (MIT): the vocabulary of a
  layered layout — ranks, barycentres, crossing reduction. The layout in
  `src/shared/graph.ts` is written for this project and depends on none of them.
- **melonJS** (MIT) and **devshareacademy/monster-tamer** (MIT): read for a tilemap
  camera and for the shape of game states, dialogues and inventory. This maker
  embeds no engine, so nothing was copied; the freeze on a hit is here since 0.62.0.
- **jsgame-libretro** (MIT, monteslu): the core that runs a cartridge in RetroArch.
- **Electron**, **Vite** and **TypeScript**: the ground everything stands on.
- **PokeVerse — The Complete Open Source Pokémon Development Kit** (MIT,
  KishoreMuruganantham): read for two things only — the order of the steps of a
  first-generation damage roll, and the shape of a weighted encounter table (ten
  slots in 256ths, each with its level band). Both were rebuilt as integer
  arithmetic written for this project, in `src/shared/fight.ts` and in
  `src/shared/doc.ts` (`GEN1_SLOT_WEIGHTS`, `GEN1_GRASS_RATE`), and checked against
  worked examples in the tests. No line of its Ruby, no map, no creature, no name
  and no data of it is here. Its code is MIT; the creatures and the names inside it
  are not its to give, which is one more reason nothing of them travelled.

### The games

Named because they are what a mechanic, a screen or an hour of this program is
trying to be. No asset, no map, no sound and no code of theirs is in this project.

- **Pokémon Rosso / Blu / Giallo / Oro / Argento / Cristallo**: the four-colour
  overworld, the bag with its pockets, the route card, the day that turns, the
  turn fight with types and capture.
- **The Legend of Zelda: Link's Awakening**, **Oracle of Ages / Oracle of Seasons**:
  the map as one continuous place, two items on two keys, and the trick of two ages
  joined on the same cells.
- **Harvest Moon GBC**: a day, a stamina bar and no enemies.
- **Lufia: The Legend Returns**, **Grandia: Parallel Trippers**, **Resident Evil
  Gaiden**: three of the six fights of this maker come from their mechanics.
- **Stardew Valley**: the farm that opens before the adventure does.
- **The Elder Scrolls: Oblivion / Skyrim**: the journal of promises, and the two
  ways to keep a save.
- **Baldur's Gate** and **Neverwinter Nights**: a person as layers — body, skin,
  hair, what covers it — so twenty villagers come out of one drawing.
- **The S.S. Anne**: a ship that is a place, with the cabins as doors inside it.
- **GB Studio, RPG Maker and the makers who use them**: the complaints about their
  windows are the reason several windows here are tabs and not boxes.

### The palettes of the editor

The themes of the preferences carry the names and the colours of schemes other
people published: Midnight, Monokai, Tokyo Night, Everforest, Gruvbox, Nord,
Solarized. The names are theirs; nothing of them reaches the games you make.

## Licence of this program

MIT. See [LICENSE](../LICENSE) for the text, and `LICENSES/` for the licences of
the works listed above.
