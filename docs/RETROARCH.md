# Running a game on a handheld: RetroArch, ES-DE and the like

What it would take to play an exported game the way people play a handheld ROM,
and what of it is true today. Short version: the input is already there, the
packaging is not, and the whole thing is one release of work rather than a
switch.

## What exists today

An exported game is **one HTML file**: the project JSON in a `<script>` block,
the engine in an inline `gioco.js`, the frame drawn on a `<canvas>`. Double
click it, or host it, and it runs in any browser, with no install and no network.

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

## What an export for it would have to be

Not the single HTML: the core never parses HTML and never runs inline scripts.
The same engine, wrapped differently:

| Today | For the core |
| --- | --- |
| `index.html` with `<script type="application/json" id="project">` | `game.json`, fetched at start |
| `gioco.js` pasted inline, starts on `DOMContentLoaded` | `index.js`, starts at the end of the module |
| `#game` canvas written in the exported HTML | a canvas the runtime creates if the page has none |
| one file to double click | a folder, plus a `.jsgame` zip for distribution |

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

## What it would cost, and in which order

1. **The second entry point** (`src/web/core.ts`): half a day. Same loop, no
   DOM assumptions, a canvas it makes itself, project from `game.json`.
2. **The export target**: writing the folder, then a zip. The zip is the only
   fiddly part: either a small writer of our own (about a hundred lines, no
   dependency) or the folder alone and let the player zip it.
3. **A real check**: installing the core in RetroArch on a Linux desktop
   (AppImage or the libretro buildbot build), loading the folder, checking
   picture, sound, d-pad, saves. Nothing here can be tested on this machine: the
   core needs libnode and a native toolchain.
4. **A handheld**: Knulli, Batocera, ROCKNIX or muOS with the core installed,
   a `.jsgame` in `roms/jsgames`, and the game lists itself after "Update
   Gamelists".

Two days of work plus the hardware check, and no risk to what exists: the HTML
export stays the default, the folder export is one more button.

## If the goal is only "play it on the tablet"

Then none of this is needed. The exported HTML already runs in the tablet's
browser, full screen, with the pad on the glass and a real controller through
the Gamepad API. The RetroArch road matters for a device with buttons and no
touch screen, or for living inside a library that already has ES-DE and a shelf
of cartridges.
