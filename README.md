# Lazy RPG Maker

A tiny top-down role playing game maker that opens on a world you can already
play. Paint the ground, drop in a few characters, write what they say, press
Play. When you like it, export the whole game as **one HTML file** you can send
to someone: they double click it and they are playing, with no install and no
internet.

No project wizard. No save button. No assets to prepare: every tile and every
character is drawn by the program itself, four colours at a time. And when you do
want your own art, there is one format to respect and no metadata to fill in.

![The editor, with the starter village](screenshots/editor.png)

## What it does

- **13 grounds** to paint with a brush or a bucket, from grass to water, roofs
  and boulders.
- **6 characters** to place: a hero, a farmer, a mage, a cat, a sign and a
  chest. Each one already has something to say, so the first press of Play
  works before you write a word.
- **Portals**: doors, stairs up and down, caves, tunnels, elevators, teleport
  circles, and **the edge of the map**: a path that leaves the picture and comes
  back in from the far side of the next place, at the same height, with a
  blinking arrow when you are a few steps away. A wizard asks where it comes
  out, with the map in front of you and the problems listed before you create
  it. Every kind has its own art and its own little animation.
- **Rooms**: a rectangle of the map the camera locks to, so a house interior is
  really an interior and not a meadow seen through a hole in the wall.
- **Scenes**: cutscenes made of steps (a line, someone appears, someone walks,
  a fade, a shake, the camera looks elsewhere), with per-step timing and a
  transition of their own.
- **Sprite sheets you bring**: two accepted sizes, decided by the file itself.
  See [docs/ASSET-FORMAT.md](docs/ASSET-FORMAT.md).
- **Play in the window** with F5, and come back with Escape.
- **Export one file**: `game.html` contains the engine, the map and the
  dialogue. It runs in any browser, offline, on a phone too.
- **Undo, redo, autosave.** There is no Save button because there is nothing to
  decide: your work is written to disk as you go, and restored on launch.
- **Rules**: what happens in water (walk on it, swim with another sprite, a wall
  at the edge, a wall with a message, or drowning), whether there are hearts and
  where a death puts you back. The window also lists what does not add up.
- **Dialogue box and font** chosen for the whole game: four box styles, four
  fonts, three text colours.
- **Ask an AI**: a link under the lines opens a picker (Duck.ai first, then
  Mistral, Claude, Gemini, ChatGPT) and the page docks at the bottom of the
  window, so you can copy an idea straight into the box.
- **A bag with three looks**: the emerald pockets, the plain red list, the shelf
  of slots. Items are kinds, not weight; quest things never take a place and
  never leave. Use, drop, "you cannot use it now".
- **Things that hold things**: chests, crates and gems give an item or a handful
  of coins, once. The card of a character says what is inside it.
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
| Place a portal | pick a kind, then click the cell | `P`, then `Enter` | — |
| Remove a portal | right click it with the portal tool | `Esc` cancels | — |
| World, rooms, size | the World button | — | — |
| Scenes | the Scenes button | — | — |
| Bag, items, coins | the Bag button | — | — |
| Play | the Play button | `F5` | — |
| Walk | — | arrows or `WASD` | d-pad or left stick |
| Talk | — | `Enter` or `Space` | `A` or `Start` |
| Open the bag | — | `I` | `Y` or `Select` |
| In the bag: use, drop, close | — | `Enter`, `X`, `I` or `Esc` | `A`, `B`, `Y` |
| Back to the editor | — | `Esc` | — |

## How it is built

```
src/shared/     the whole brain, no windows anywhere
  doc.ts          the project model: map, grounds, characters, portals, rooms,
                  scenes, forgiving loading
  assets.ts       the sprite sheet format, as code
  sheets.ts       importing and decoding a PNG
  game.ts         movement, talking, camera, portals, cutscenes
  collision.ts    which pixels block you
  palette.ts      the colours, and the four-per-drawing rule
  art.ts          the drawings, made of rectangles and circles, portals included
  render.ts       one function that draws the game, used by both hosts
  gamepad.ts      controllers, merged with the keyboard
  export-html.ts  the project sewn into one HTML file
src/main/       Electron: window, menu, files on disk
src/preload/    the narrow bridge between the two
src/renderer/   the editor: canvas, panels, cards, the world and scene windows
src/web/        the game as it runs inside the exported HTML file
docs/           the formats, written down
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

## Portals, rooms and cutscenes

**One map, many places.** There is one map, and a room is a rectangle of it the
camera stays inside (`Rooms`, in the World window). Walk through a door and the
hero is moved to another cell of the same map, with the screen fading in
between; the camera is then locked to the room, so the meadow outside is not
visible. This is how the games of that era often did it: one big table, a camera
that follows a rule, and no loading at all. It also means a portal is a jump and
not a change of world, and nothing can ever be "missing".

A portal has a kind (which decides its art, its animation and how long the trip
takes), a way in, a way out, a direction to face on arrival, an optional
transition of its own, and an optional scene to play when you arrive. A portal
does not fire twice in a row: after you land on one, it stays quiet until you
step off it, or two doors facing each other would bounce you for ever.

**Scenes** are the cutscenes. A scene is a list of steps played in order, each
with its own length in seconds:

| Step | What it does |
| --- | --- |
| Say | opens the dialogue box; the player reads it at their own pace |
| Appear | brings a character in: fade, slide from a side, grow in place |
| Disappear | takes it out: fade, slide away, shrink |
| Walk to | walks a character to a cell, and it stays there |
| Look | turns a character towards a direction |
| Wait | does nothing, for a while |
| Fade the screen | to black or white, by any amount |
| Shake the screen | moves the world about |
| Move the camera | borrows the camera, to show something else |

A scene never rewrites the world: what it makes appear, disappear or grow is put
back when it ends. A walk is the exception, because a walk is meant to change
where someone is. Transitions can be set for the world (the default), for a
scene, and for a single portal, in that order of specificity: no transition,
fade to black, fade to white, and four wipes.

## Water, hearts and the checks

The Rules window is where the world decides how it behaves, once, instead of in
every corner of the map.

**Water** answers the oldest question of the genre. You can walk on it; or swim,
with a sprite that loses its legs and two ripples; or find a wall at the edge; or
a wall that says something when you push against it; or drown, which fades out
and puts you back on dry land.

**Hearts** are optional. With no hearts the game is pure exploration: nothing can
hurt you, and nothing pretends to. With hearts, the only danger the engine knows
today is deep water, and a death is not a game over: you come back where the game
began, or on the last dry ground, with the hearts full again.

The same window ends with the **checks**: the combinations that would produce a
broken or pointless game, listed before they bite. A portal that comes out inside
a wall, two portals on one cell, an edge portal that is not on an edge, hearts in
a world where nothing can cause them, drowning that sends you back to the start
of the map however far you had walked, a scene no portal can reach. Nothing is
blocked: you are told, and you decide. The Rules button grows a red dot when
there is an error.

## What you carry, and what it is worth

The Bag window is where a world decides its economy, and it is short on purpose.

**An item** is a name, one of six little drawings, a pocket, what happens when
you use it (nothing yet, a line, or a heart back) and how many you begin with.
Nothing has a weight and nothing has a price: the number that matters is how many
*kinds* fit in the bag, which is a setting, because "thirty pockets" is a design
decision and not a physics simulation.

**Two pockets.** Ordinary things take a place and can be dropped. Quest things
never take a place, cannot be dropped, and say "you cannot use it now" when there
is nothing to use them on: the game never silently swallows an action.

**Three bags.** Emerald (pockets, counts, a strip of colour for the story
things), Red (one plain list with a cursor), Slots (a shelf of boxes). The style
changes the look of the bag screen in the game; the data is the same, so a game
can change its mind without losing anything.

**Coins** are optional and can be as many as you like — money and arcade tokens in
one purse, which is exactly the situation that made this worth doing. A chest or a
crate can hold twenty of them instead of an item, and the bag screen shows the
purse along the top.

Press **I** in the game (or Y on a controller) to open the bag: arrows move, Enter
uses, X throws away, I or Escape closes. Escape closes the bag *before* it closes
the game.

## The box, the font, and the world outside

The look of the words is a project setting, not a per-line chore: four box
styles (rounded, plain, light like a handheld, parchment), four fonts (system,
typewriter, book, spaced out) and three text colours. Menus, dialogue, titles and
the play window all follow it.

When a line does not come, the dialogue card has an **Ask an AI** link. It opens a
short list — Duck.ai first, because it is free and does not keep a profile of you,
then Mistral, Claude, Gemini and ChatGPT — and the chosen page opens in a panel at
the bottom of the window. It is somebody else's page: it gets no bridge, no Node,
no files, and only `https`. If the page cannot be shown, it opens in your browser
instead. Nothing is sent anywhere by the maker itself.

## Bringing your own sprites

Two shapes, one rule, no metadata:

- a **character that walks** is a **48 × 96** PNG: three columns (still, step A,
  step B) and four rows (down, left, right, up);
- a **thing that stays put** is a **16 × 24** PNG: one frame, no directions.

Anything else is refused with a message saying what was found and what was
expected, which is what keeps a project free of front-only villagers and chests
with four useless rotations. The feet that block the way are measured from the
picture itself. The whole specification, with diagrams and a checklist, is in
[docs/ASSET-FORMAT.md](docs/ASSET-FORMAT.md).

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
npm test             # 114 unit tests
npm run test:e2e     # drives the real app, in English and in Italian
```

The end-to-end run opens the app, paints, fills, undoes, places a character,
writes its lines, opens the AI picker and closes it, places a portal through the
wizard and checks where it comes out, takes it away again, adds a step to the
starter cutscene, opens the world window, changes a rule and reads the check it
provokes, checks the autosave file, walks into the front door in Play mode to see
the room and the cutscene, then builds a game file from the export and plays
*that* — so the promise "one file that works" is checked, not assumed. There are
124 checks, in English and in Italian. Screenshots land in
`/tmp/lazy-rpg-maker-shots`.

The unit tests cover the things that break quietly: the sprite sheet sizes and
refusals, the PNG header reader, a portal trip and its no-bounce rule, the road
that leaves one room and comes back from the far side of the next one, every
water rule and the drowning clock, the hearts and the two ways back, the checks
themselves, the four box styles and fonts, the room camera and its walls, every
kind of scene step, the transitions, the map resize, the bag and its two pockets,
the gift a chest gives once, the purse and its currencies, and the reading of a
project saved by version 1.

## Licence

MIT. Do what you like with it.
