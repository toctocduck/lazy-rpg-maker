# Lazy RPG Maker

A tiny top-down role playing game maker that opens on a world you can already
play. Paint the ground, drop in a few characters, write what they say, press
Play. When you like it, export the whole game as **one HTML file** you can send
to someone: they double click it and they are playing, with no install and no
internet.

No project wizard. No save button. No assets to prepare: every tile and every
character is drawn by the program itself, four colours at a time.

![The editor, with the starter village](screenshots/editor.png)

## What it does

- **13 grounds** to paint with a brush or a bucket, from grass to water, roofs
  and boulders.
- **6 characters** to place: a hero, a farmer, a mage, a cat, a sign and a
  chest. Each one already has something to say, so the first press of Play
  works before you write a word.
- **Play in the window** with F5, and come back with Escape.
- **Export one file**: `game.html` contains the engine, the map and the
  dialogue. It runs in any browser, offline, on a phone too.
- **Undo, redo, autosave.** There is no Save button because there is nothing to
  decide: your work is written to disk as you go, and restored on launch.
- **Bilingual** interface, English and Italian, chosen from the system language.

![Playing the starter village](screenshots/play.png)

## Run it

Needs Node 22 or newer.

```bash
npm install
npm run dev        # development, with reload
./run.sh           # build once, then open it like a normal program
```

To build the Linux packages (AppImage and `.deb`):

```bash
./build-installer.sh
```

Everything lands in `dist/`. The AppImage is a single file you can copy
anywhere.

## Controls

The map is usable with a mouse, a keyboard, or one hand on the keyboard and the
other on a sandwich.

| What | Mouse | Keyboard | Controller |
| --- | --- | --- | --- |
| Paint | drag on the map | arrows move the cursor, `space` paints | — |
| Erase | right click | `X` | — |
| Fill an area | Fill tool, then click | `G`, then `space` | — |
| Pick a ground | click it in the palette | `1`–`9`, `Tab` / `Shift+Tab` | — |
| Place a character | click it, then click the map | `Enter` | — |
| Move a character | drag it | `Enter` to pick, arrows, `Enter` to drop | — |
| Play | the Play button | `F5` | — |
| Walk | — | arrows or `WASD` | d-pad or left stick |
| Talk | — | `Enter` or `Space` | `A` or `Start` |
| Back to the editor | — | `Esc` | — |

## How it is built

```
src/shared/     the whole brain, no windows anywhere
  doc.ts          the project model: map, grounds, characters, forgiving loading
  game.ts         movement, talking, camera
  collision.ts    which pixels block you
  palette.ts      the colours, and the four-per-drawing rule
  art.ts          the drawings, made of rectangles and circles
  render.ts       one function that draws the game, used by both hosts
  gamepad.ts      controllers, merged with the keyboard
  export-html.ts  the project sewn into one HTML file
src/main/       Electron: window, menu, files on disk
src/preload/    the narrow bridge between the two
src/renderer/   the editor: canvas, panels, keyboard cursor
src/web/        the game as it runs inside the exported HTML file
```

`src/shared` has no DOM code except in `art.ts` and `render.ts`, which is why the
model, the engine, the collision, the palette and the exporter can all be tested
in Node without a window.

## The two rules that shape everything

**Four colours per drawing.** A Game Boy Color background tile had four colours
out of a fixed set, and that discipline is most of why those games look like
themselves. Here the master palette is bigger, but every single drawing still
picks four at most. It is not a comment in a style guide: a test reads `art.ts`
and fails if any drawing uses a fifth colour, or writes a colour by hand.

**Collision by pixels, not by squares.** Walk into a tree and you stop at the
tree: its canopy and trunk have a shape, and only those pixels block you. Same
for a boulder, a bush, a sign post. The shapes live in `collision.ts` and
`art.ts` draws from those very numbers, so a tree cannot look like one thing and
block like another. The hero collides with its feet, which is what lets you stand
with your head over the tile in front of you, like the games of that era.

## Not a fork of RPG Paper Maker

This project was born from a request to fork
[RPG Paper Maker](https://github.com/RPG-Paper-Maker/RPG-Paper-Maker). Its licence
is an end user agreement, not an open source one: it forbids redistribution in
whole or in part, and derivative works for commercial purposes. So this is an
independent implementation, written from scratch — no code, no assets, no data
from that project. Ideas are not copyrightable; the expression is, and the
expression here is original. The licence below is MIT.

## Tests

```bash
npm run typecheck    # strict TypeScript, no errors allowed
npm test             # 53 unit tests
npm run test:e2e     # drives the real app, in English and in Italian
```

The end-to-end run opens the app, paints, fills, undoes, places a character,
writes its lines, checks the autosave file, opens Play, then builds a game file
from the export and plays *that* — so the promise "one file that works" is
checked, not assumed. Screenshots land in `/tmp/lazy-rpg-maker-shots`.

## Licence

MIT. Do what you like with it.
