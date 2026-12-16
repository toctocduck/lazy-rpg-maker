# Running a game on a handheld: RetroArch, ES-DE and the like

How a game made here ends up on a handheld, the way a cartridge ends up in a
slot. Short version: **Export → A cartridge for a handheld** writes one
`.jsgame` file which RetroArch (through the jsgame-libretro core) and ES-DE,
Batocera, Knulli and ROCKNIX load like any other game; the engine inside is the
one the browser page runs, wrapped differently.

## What exists today

A game leaves the maker in three shapes, all of them from **Export**: a page for
a computer, a page for a phone, and a cartridge. The first two are **one HTML
file** — the project JSON in a `<script>` block, the engine inline, the frame
drawn on a `<canvas>` — which runs with no install and no network.

Input already goes further than a keyboard. `src/shared/gamepad.ts` reads
`navigator.getGamepads()` and maps the standard layout — d-pad buttons 12–15,
A (0), Y or Select (8), Start (9) — onto the same four directions and the same
three actions the keys produce. On glass, `src/shared/pad.ts` draws the pad and
turns every button into the key press the keyboard would have made. The engine
never learns where the input came from.

## The libretro question

RetroArch runs **cores**, not web pages: a core is a native library that is
handed a framebuffer, an input state and an audio buffer, frame after frame.
There is no core for "any HTML file", and there cannot be one in general,
because an HTML file carries the browser with it.

There is, however, a core for **web games as folders**:
[jsgame-libretro](https://github.com/monteslu/jsgame-libretro) (sibling of
jsgamelauncher). It embeds Node/V8, implements the browser APIs on top of the
libretro interface — Canvas 2D via Skia, WebAudio, a **standard Gamepad API**
fed from the RetroPad, `localStorage` backed by save RAM, `fetch` and `Image`
from the game folder, keyboard events — and runs a game **folder**:

```
my-game/
  package.json        { "main": "index.js" }
  index.js            the game: a module that starts itself
  game.json           data files the game fetches
  my-game.jsg         optional empty marker, so ES-DE lists one file per game
```

The same content zipped is a `.jsgame`, which frontends accept as a cartridge.
It is early software, but it runs unmodified 2D games today on Linux, Windows,
macOS and Android, and it is the one realistic road from this maker to an
Anbernic or a Retroid.

## The cartridge

A core never parses HTML and never runs inline scripts, so the cartridge is not
the single page: it is the same engine, wrapped differently.

| The page | The cartridge |
| --- | --- |
| `<script type="application/json" id="project">` | `game.json`, fetched at start |
| `engine.js` pasted inline, starts on `DOMContentLoaded` | `index.js`, starts by itself |
| `#game` canvas written in the page | the canvas the frontend hands over |
| the window decides the size | 320 by 288, and the frontend scales it |
| one file to double click | a folder, zipped into one `.jsgame` |

Concretely, one more entry point beside `src/web/index.ts` — the same
`createState` / `advance` / `drawScene` loop, reading `game.json` instead of a
DOM block and creating its own canvas — plus an export target in the main
process that writes the folder and zips it.

What carries over untouched: the engine, the render rules, the palette, the
songs (`WebAudio` is implemented), the saves (localStorage becomes save RAM, and
RetroArch writes it to an `.srm`), the gamepad mapping, and the on-screen pad
(useless on a handheld with buttons, harmless anywhere else).

What does not carry over: **save states and rewind** — a V8 heap is not
serialisable, so the frontend cannot snapshot a running game. The game saves
through its own menu, exactly as it does in a browser. Also gone: the single
file. The game becomes a folder, which is how every other emulated system
already works.

## What was built

- `src/web/game-loop.ts`: the loop, once. The page and the cartridge both use
  it, so a game cannot behave one way in a browser and another on a handheld,
  and a fix lands in both.
- `src/web/core.ts`: the cartridge entry. The project comes from `game.json`
  fetched beside the script, the canvas comes from the frontend, the picture is
  320 by 288 (20 by 18 tiles, one pixel each) and the frontend scales it.
  File saves are off — there is no page to open a picker — and the game saves in
  its own slots, which the core keeps with the save RAM.
- `src/shared/cartridge.ts`: the five files of the folder (`package.json`,
  `index.js`, `game.json`, `<game>.jsg`, `README.txt`) and the archive they go
  in. `src/shared/zip.ts` writes that archive by hand, stored and dated 1980, so
  the same game always produces the same bytes.
- `vite.cartridge.config.mts`: the second bundle, `out/runtime/cartridge.js`,
  built by `npm run build` beside `engine.js`.
- The export window offers the three shapes; the phone page sets
  `data-pad="always"` so the pad appears whatever the browser reports.

## How to put a cartridge in a library

RetroArch, on a computer:

1. Install the core: *Main Menu → Online Updater → Core Downloader*, or drop a
   jsgame-libretro build into `~/.config/retroarch/cores/`.
2. *Main Menu → Load Content* and pick the `.jsgame`, or the folder it unzips to.

A handheld — Knulli, Batocera, ROCKNIX, muOS:

1. Copy the `.jsgame` into `roms/jsgames/` (or `/userdata/roms/jsgames/`).
2. Run "Update Gamelists" in the frontend, and the game appears on the shelf.

Saves live where every other save lives: RetroArch writes them as `.srm` beside
the content when the core asks for save RAM.

## What it cannot do

Save states and rewind. A V8 heap is not serialisable, so the frontend cannot
snapshot a running game; the save is the one the game writes through its own
menu. Everything else travels: the songs (WebAudio), the input (the core turns
the RetroPad into a standard Gamepad API, which `gamepad.ts` already reads), the
saves, the rules, the whole project.

The game is a folder, not a file, which is how every other emulated system
already works — the `.jsgame` is just that folder in one file.
