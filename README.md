# Lazy RPG Maker

**English**

A tiny top-down role playing game maker that opens on a world you can already
play. Paint the ground, drop in a few characters, write what they say, press
Play. When you like it, export the whole game as **one HTML file** you can send
to someone: they double click it and they are playing, with no install and no
internet.

No project wizard. No save button. No assets to prepare: every tile and every
character is drawn by the program itself, four colours at a time. And when you do
want your own art, there is one format to respect and no metadata to fill in.

![The editor, with the starter village](screenshots/editor.png)

## Contents

- [What it does](#what-it-does)
- [What you see when you open it](#what-you-see-when-you-open-it)
- [Run it](#run-it)
- [Controls](#controls)
- [How it is built](#how-it-is-built)
- [The two rules that shape everything](#the-two-rules-that-shape-everything)
- [Scenes, portals and cutscenes](#scenes-portals-and-cutscenes)
- [What carries you: a horse, a scooter, and anything you draw](#what-carries-you-a-horse-a-scooter-and-anything-you-draw)
- [Water, hearts and the checks](#water-hearts-and-the-checks)
- [Errands: somebody asks, the hero does, somebody says thank you](#errands-somebody-asks-the-hero-does-somebody-says-thank-you)
- [Choices, flags, and what a conversation remembers](#choices-flags-and-what-a-conversation-remembers)
- [Things that are not there yet](#things-that-are-not-there-yet)
- [The map of the story](#the-map-of-the-story)
- [The opening, the menu, and what survives a closed window](#the-opening-the-menu-and-what-survives-a-closed-window)
- [The hour, the light, and the journal](#the-hour-the-light-and-the-journal)
- [How a world fights](#how-a-world-fights)
- [What you carry, and what it is worth](#what-you-carry-and-what-it-is-worth)
- [The box, the font, and the world outside](#the-box-the-font-and-the-world-outside)
- [Nothing is ever cut off](#nothing-is-ever-cut-off)
- [The finish of the picture](#the-finish-of-the-picture)
- [Two to eight tracks, each one in its own time](#two-to-eight-tracks-each-one-in-its-own-time)
- [The sets of sounds](#the-sets-of-sounds)
- [The preferences of the workshop](#the-preferences-of-the-workshop)
- [Pictures, and a logo instead of a name](#pictures-and-a-logo-instead-of-a-name)
- [The player makes the hero](#the-player-makes-the-hero)
- [People made of layers, like in 1998](#people-made-of-layers-like-in-1998)
- [Bringing your own sprites](#bringing-your-own-sprites)
- [Not a fork of RPG Paper Maker](#not-a-fork-of-rpg-paper-maker)
- [Tests](#tests)
- [Credits](#credits)
- [Licence](#licence)

## What it does

- **Scenes as places**: a game is a list of scenes, the way GB Studio keeps them —
  each with its own map, its own people, its own doors and its own named areas. The
  bar over the canvas says which one you are painting, renames it, and adds another.
  An interior is a scene of its own, and a door names the scene it opens into and
  the cell of arrival, chosen on a small map of that scene. The *World* window also
  shows **all the scenes on one plane** — a small picture of each map, click to
  open it — with the links between scenes as **dashed lines** (one per portal,
  from its cell to the arrival cell) and the **spawn points as circles** on the
  pictures: gold where a portal drops the hero, mint where the hero starts.
  Above the plane, the **scene index** lists every scene with a progressive
  hexadecimal code — `0001`, `0002`, … — and a sub-scene (a house interior,
  a ship deck) nests under its parent: `00010001`, `00010002`. The list is
  searchable by name or code, a click selects the scene, and a **double-click
  opens it in its own window** on top, so a scene can be studied full size
  without leaving the plane.
- **13 grounds** to paint with a brush or a bucket, from grass to water, roofs
  and boulders.
- **34 assets** to place, grouped on the palette by what they are —
  **characters**, **props**, **vehicles**, **decorations**: a hero, a farmer,
  a mage, a cat, plus original people drawn from zero in the house style (trainer,
  nurse, doctor, seller) and original creatures that can be given a battle scene
  to fight (slime, moth, lizard, fish, bird, golem); props (sign, chest, crate,
  gem, table, chair, cabinet, TV); vehicles (horse, boat, electric scooter,
  courier's e-bike); decorations (tree, bush, rock, reef, lighthouse, fence, cone,
  window). Every person and prop already has something to say, so the first
  press of Play works before you write a word; vehicles do not talk — the
  action key mounts them — and each decoration says where it may be placed:
  on land, in the water, or on a building wall — and the placement follows the
  walk rule too: a fish only goes in the water, a horse only on dry land. Assets
  with the **ANIMATED** flag (living things, vehicles, trees, bushes, the gem)
  idle on **two frames 0.6 s apart**, with legs that lift up and down like a
  cartridge walk; the grounds animate too — grass, tall grass, flowers and water
  shift between two frames — while stone and buildings stand still.
- **Building presets**: a house, a shop, an inn, a tower and a cave. Pick one and
  click the map where the door goes: the building is stamped with its roof and
  walls, the inside is built as a scene of its own **pre-furnished** (a small
  house opens onto windows, a cabinet with a TV, a table and chairs — move or
  remove them like anything else), and a door portal is placed on each side.
  The ghost under the pointer shows green when it fits and red when something
  is in the way.
- **Portals**: doors, stairs up and down, caves, tunnels, elevators, teleport
  circles, and **the edge of the map**: a path that leaves the picture and comes
  back in from the far side of the next place, at the same height, with a
  blinking arrow when you are a few steps away. A wizard asks where it comes
  out, with the map in front of you and the problems listed before you create
  it. Every kind has its own art and its own little animation.
- **Zones with a name**: a rectangle of the map with a label on it — a road, a
  wood, a square. Walk in and the game announces it on a small panel at the top,
  the way a route card slides in on a handheld. One zone may sit inside another:
  the smallest one is the name you get. The panel is off until you ask for it,
  and lasts one to five seconds.
- **Scenes**: cutscenes made of steps (a line, someone appears, someone walks,
  a fade, a shake, the camera looks elsewhere), with per-step timing and a
  transition of their own. A scene is a story beat or a fight, and the Cutscenes
  window says which.
- **Six ways to fight**: from turns with types and capture to a fight that
  happens on the map while you walk. Pick one in the Rules window and it lists
  what it needs, says which battle sprites to draw, and builds the battle scene
  for you; pick "no fighting" and the whole thing disappears.
- **An opening, a menu and saves**: title cards for logos, a *new game /
  continue* menu, an optional introduction, and one save written by itself
  whenever the hero lands somewhere new.
- **Errands**: five kinds of quest, made in a three-step wizard, each with the
  three speeches the giver needs and a reward; the game picks the right line for
  the right moment.
- **Conversations that branch**: a character says a node, the player picks one of
  three answers, and every answer can set a flag, give an item, move an errand,
  start a scene or pay coins — once, if you want it once. Flags are remembered in
  the save.
- **A map of the story**: people, answers, flags, errands and scenes drawn as one
  picture, colours per plot line, and a panel that says what a choice changes and
  who reads it.
- **An hour and a journal**: morning, day and night as the old cartridges kept
  them (4 to 10, 10 to 18, then night), a clock that is the machine's or the
  game's own, a light that follows it, and a journal page (J) with the errands
  taken on — on by choice, off by default.
- **A menu of the game** (**M** or Start): bag, journal, *Save game* in one of
  three slots, *Load a game*, back to the game — as a panel on the side or the
  whole screen, chose by the project. Saves can also be written to a named JSON
  file (`harbour-town-20240506-090705.json`) and read back.
- **Sprite sheets you bring**: two accepted sizes, decided by the file itself.
  See [docs/ASSET-FORMAT.md](docs/ASSET-FORMAT.md).
- **Play in the window** with F5, and come back with Escape.
- **Export in three shapes**, from one window: a page for a computer
  (`game.html`, one file with the engine, the map and the dialogue), a page for
  a phone (`game-phone.html`, same game with no zooming or scrolling and the pad
  always on), and a cartridge for a handheld (`game.jsgame`, for RetroArch and
  ES-DE). See [docs/RETROARCH.md](docs/RETROARCH.md).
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
- **Things that are not there yet**: any character can wait for a flag or an
  errand. Until the gate opens it is not drawn, does not block the way and cannot
  be talked to — a rock that hides a coin, a door that appears with the key.
- **An empty start**: the app opens on a panel with three questions, and the
  example village is only loaded when asked for.
- **English-only** interface; the games you make carry whatever language you
  write in them.

![Playing the starter village](screenshots/play.png)

## What you see when you open it

A panel, not somebody else's game. It asks three things and that is the whole
beginning: the name of the game, how big the first scene is — one screen, a scene
to walk about in, or a wide one — and whether the game begins with a menu. Press
**Start** and you have an empty meadow with a hero in the middle, the menu of the
game on, and nothing else decided for you.

**Create from template…** opens a picker with the starting projects: *The lazy
village* (a demo world that comes with the app — a mage, an errand, a chest, a
pond, a storeroom), *Combat Beasts* — the first hour of a monster-taming
game: a town with a lab, a route of tall grass with five wild beasts that fight
when you touch them, turn fights with types and capture, a fight errand from the
professor, and its own beast sprite sheet — and *Cozy Farm*: a fenced field with
crops, a pond, a barn, a cat and a horse, a clock of the game's own with day and
night, two errands from two different people, no fighting at all — and
*Cardteller of the Year*: the same village in the present and long ago, joined
by glowing stones on the same cells of both worlds, a chest that exists only in
the past, a golem to beat there, and a different song for each age. Every
template is a normal project: change anything in it. **File → New project…**
(Ctrl+N) starts again from the panel when the project in hand is done.

A new project starts at its own menu: *new game*, and *continue* when there is
something to resume. Turning that off is a choice of the project, and then Play
drops the player straight into the world.

**Eight views, one bar.** Everything the maker does is a view of the same game, and
they are all the same size: **Scene** (the ground, the palette, the card of what you
picked), **Story** (the story map: quests and dialogue chains as a graph), **The map** (size, default
transition), **Cutscenes**, **Quests**, **Music**, **Rules** and **Bag**. A click on
the bar switches, Escape comes back to the scene, and nothing opens a window on top
of another window any more — only the three wizards (a portal, a quest, a
conversation) are still boxes, because they are a guided job with a beginning and an
end. The keys of the map belong to the scene: while another view is on screen the
arrows do nothing.

## Run it

Needs Node 22 or newer.

```bash
npm install
npm run dev        # development, with reload
./run.sh           # build once, then open it like a normal program
```

To build the desktop packages — Linux (AppImage and `.deb`) and Windows
(installer `.exe` and portable `.exe`):

```bash
./build-installer.sh        # Linux only
npm run dist:linux         # Linux: AppImage and .deb
npm run dist:win           # Windows: NSIS installer and portable exe
npm run dist               # both
```

Everything lands in `dist/`. The AppImage and the portable exe are single
files you can copy anywhere.

On **Android** the editor runs as an app (Capacitor WebView around the same
page): see [docs/ANDROID.md](docs/ANDROID.md). The window decides the layout, so
a tablet gets the three columns in landscape and a stacked map over the palette
in portrait; painting, pinching and erasing all work with fingers. One script
installs Java and the SDK if they are missing, then builds the APK:

```bash
npm run android:build      # the APK lands in android/app/build/outputs/
npm run android:open       # or open it in Android Studio, Build > Generate APK
```

And the exported game is universal by itself: one HTML file that runs in any
browser, on any system, with no install and no internet. On a phone or a tablet
it draws its own pad on the glass — a d-pad, A, B and the menu — because there
are no arrow keys to press; with a real controller plugged in, the Gamepad API
is what talks to the engine, so both work at once.

**Export** offers three shapes of the same game. The third is a cartridge: one
`.jsgame` file holding the engine, the world and a `package.json`, which
RetroArch runs through the
[jsgame-libretro](https://github.com/monteslu/jsgame-libretro) core and
ES-DE, Batocera, Knulli and ROCKNIX list in `roms/jsgames/`. A handheld cannot
snapshot a running JavaScript engine, so there are no save states: the game
saves in its own menu. [docs/RETROARCH.md](docs/RETROARCH.md) has the details.

## Controls

The map is usable with a mouse, a keyboard, or one hand on the keyboard and the
other on a sandwich.

| What | Mouse | Keyboard | Controller | Pad on the glass |
| --- | --- | --- | --- | --- |
| Paint | drag on the map | arrows move the cursor, `space` paints | — | — |
| Erase | right click, or the Erase tool | `X` erases under the cursor, `E` takes the Erase tool | — | — |
| Fill an area | Fill tool, then click | `G`, then `space` | — | — |
| Pick a ground | click it in the palette | `1`–`9`, `Tab` / `Shift+Tab` | — | — |
| Place a character | click it, then click the map | `Enter` | — | — |
| Move a character | drag it | `Enter` to pick, arrows, `Enter` to drop | — | — |
| Place a portal | pick a kind, then click the cell | `P`, then `Enter` | — | — |
| Remove a portal | right click it with the portal tool | `Esc` cancels | — | — |
| The size of the map, the transition | the map view | — | — | — |
| Scenes | the Scenes button | — | — | — |
| Bag, items, coins | the Bag button | — | — | — |
| Play | the Play button | `F5` | — | — |
| Walk | — | arrows or `WASD` | d-pad or left stick | d-pad |
| Talk | — | `Enter` or `Space` | `A` | `A` |
| Open the bag | — | `I` | `Y` or `Select` | `B` |
| In the bag: use, drop, close | — | `Enter`, `X`, `I` or `Esc` | `A`, `B`, `Y` | `A`, `B` |
| Open the journal | — | `J` | — | — |
| The menu of the game | — | `M` | `Start` | the menu button |
| In the menu: choose, back | — | `Enter`, `Esc` | `A`, `B` | `A`, `B` |
| Back to the editor | — | `Esc` | — | the button in the corner |

A field owns the keyboard while you are in it: typing `wasd` in the box of the
game name writes four letters instead of walking the camera away, and `Esc` puts
the field down. Every shortcut above is asleep until the field is left.

## How it is built

```
src/shared/     the whole brain, no windows anywhere
  doc.ts          the project model: map, grounds, characters, portals, scenes,
                  forgiving loading
  assets.ts       the sprite sheet format, as code
  sheets.ts       importing and decoding a PNG
  game.ts         movement, talking, camera, portals, cutscenes, the menu, errands
  save.ts         what survives a closed window, and where it is kept
  collision.ts    which pixels block you
  palette.ts      the colours, and the four-per-drawing rule
  art.ts          the drawings, made of rectangles and circles, portals included
  render.ts       one function that draws the game, used by both hosts
  gamepad.ts      controllers, merged with the keyboard
  pad.ts          the pad on the glass, which is the keyboard again
  export-html.ts  the project sewn into one HTML file, quiet or for a phone
  cartridge.ts    the same game as a folder for a libretro core, and its zip
  zip.ts          a zip written by hand, because a cartridge is one file
src/main/       Electron: window, menu, files on disk
src/preload/    the narrow bridge between the two
src/renderer/   the editor: canvas, panels, cards, the world and scene windows
src/web/        the game as it runs inside the exported HTML file, and the same
                loop wrapped as a cartridge for a handheld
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
and fails if any drawing uses a fifth colour, or writes a colour by hand. The
light comes from the top left everywhere: a shadow falls on the right, and the
same shade is reused as the side of the tunic that faces away from the sun.

**Nothing stands in the air.** Every character and prop lays a small pixel shadow
at its feet, so it sits on the ground instead of floating over it — the shadow is
drawn first, and the tile below tints it, so one shape works on grass, sand and
stone. Where two grounds meet, the ground itself gets a rim: a pond has a darker
edge on the water side, and the lawn that touches the road has a shaded line, so
the two do not butt together as a drawing of a grid. Nothing is placed on a tile
edge, either: the tufts of grass and the pebbles of a path take their place from
the tile's own seed, or a field of forty tiles would repeat the same dot forty
times.

**Collision by pixels, not by squares.** Walk into a tree and you stop at the
tree: its canopy and trunk have a shape, and only those pixels block you. Same
for a boulder, a bush, a sign post. The shapes live in `collision.ts` and
`art.ts` draws from those very numbers, so a tree cannot look like one thing and
block like another. The hero collides with its feet, which is what lets you stand
with your head over the tile in front of you, like the games of that era.

## Scenes, portals and cutscenes

**One scene, one place.** A game is a list of scenes, the way GB Studio keeps them:
the village, the meadow, the cave, the deck of a ship. Each one has its own map,
its own people, its own doors and its own named areas, and the editor paints one
at a time. The bar over the canvas says which scene is in hand, lets you rename
it, and adds a new one — a new scene is an empty twenty by fifteen place with
nothing in it but its own ground. Nothing is decided by where a scene sits on some
larger picture, because there is no larger picture: the world *is* the list.

Every scene also has a **code**: the first scene is `0001`, the second `0002`,
and a scene nested inside another (a house interior, the deck of a ship) gets its
parent's code plus its own ordinal — `00010001`. The codes show in the scene index
of the *World* window, on the nodes of the plane, and in the title of the window
that a double-click opens, so a scene can always be named without ambiguity.

**A door names a scene and a cell.** The wizard asks where the way in is, where it
comes out, and — once the game has more than one scene — **which scene**. That
scene has its own ground, its own people, its own doors and its own areas, and a
save remembers which scene the hero was standing in. The far end is placed on a
small map of the scene of arrival, so the other side of a door is always chosen by
hand and never guessed. A stair or a cellar is not a corner of the same map any
more: it is a scene of its own. The one portal that can land in the map it stands
in is the **teleport circle**, which says so by naming the scene it stands in.

**An interior is a scene.** A house is not a rectangle cut out of the meadow: it is
a scene with its own map, its own four walls, its own floor and its own people, and
a door that points back at the doorstep. Nothing confines the camera either: it
follows the hero, and where the map ends the picture ends — the background shows
through, so a narrow scene in a wide window has a margin instead of invented ground.

**An open world, if you want one,** is a wide scene with roads in it and doors on
its edges that lead to the narrow ones. The maker does not insist either way: twenty
small scenes are a game, and so is one open field.

A portal has a kind (which decides its art, its animation and how long the trip
takes), a way in, a way out, a direction to face on arrival, an optional
transition of its own, and an optional scene to play when you arrive. Its card on
the right says which scene it opens into and lets you change it; the arrival cell
is then measured on that scene's map, and the door starts pointing at its middle.
A portal does not fire twice in a row: after you land on one, it stays quiet until
you step off it, or two doors facing each other would bounce you for ever.

There are **thirteen kinds**, and they are not all the same sort of thing:

| Kind | What it is |
| --- | --- |
| Door, stairs up, stairs down, cave, tunnel, elevator, teleport circle | a way in, where the walk goes on straight away |
| Edge of the map | a **path into another scene**: it leaves at the border and comes back in through the opposite border of the scene it leads to |
| Train, ferry, bus, taxi | **transport only**: you step in, the trip happens, you step out. The journey is a line written on the black ("The train carries you away, and the fields go by.") — no corridor to walk down, because a bus has no rooms |
| Ship | a **place as well as a way in**: it opens into a scene of its own, with the cabins as doors inside it |

The ship is the one that nests, the way the S.S. Anne did: the gangway opens onto
a **deck**, the deck is a scene of its own, and the cabins are doors inside that
scene. The portal wizard builds the deck for you when there is none yet — a ten by
eight scene with a stone floor, a wall around it, a door in its bottom wall that
leads back to the harbour, and twenty by sixteen pixels of room to put a cabin in
— so the first one takes a click and the rest is ordinary scene work. A ship that
opens onto the scene it stands in is reported in the checks, because it would be a
door that looks like a ship.

**A path** is the other kind that had to be put right: it used to continue inside
the same map, which put a road's other end in the same field. It now continues
into a scene, and the two ends are the two opposite borders at the same distance
along them — leave halfway down the right side of a scene and you come in halfway
down the left side of the next one, facing inwards, whatever the two scenes' sizes
are. The wizard writes that end for you and offers the scenes of the project; the
numbers are not a question, because the answer is the definition. If that cell is a
wall or a lake, the end slides along the same border to the nearest cell the hero
can stand on, because a path that comes out inside a rock is not a choice the maker
made.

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

## What carries you: a horse, a scooter, and anything you draw

A **horse**, a **boat**, an electric **scooter** and a courier **e-bike** are in the
palette, and they are not scenery: face one and press the action key, and the hero
climbs on. The scooter and the e-bike are city vehicles, four steps a beat against a
walking pace of three; the e-bike wears the square orange bag with a yellow band
that a rider carries a dinner in. Neither of them floats.

- the hero **stands on the mount's cell** and is drawn on its back — one body, one
  picture, no second collider to keep in step. Which of the two is drawn first
  follows the direction, because it follows where you are looking from: sideways
  the rider is in front of the animal, and facing the camera the animal's head is;
- the ride says **how fast**: 1.5× a cart, 2× a walking pace, 3× a gallop, and the
  field is on the character's card, so one horse can be faster than another;
- pressing the action key again **gets you off** where there is room: the mount
  keeps the cell you were standing on and the hero steps to the first free
  neighbour, forward first, because that is where you are looking. If there is no
  room at all, it says so instead of quietly putting you inside a wall;
- a boat **floats**, and a floating ride goes **on water and nowhere else**: hull
  and all of it has to be over water, so a lake is a road and a meadow is a wall.
  The rules about water have nothing to say while you are in it, and it cannot
  drown you; a boat standing on the grass cannot be boarded — the game says so
  instead of giving you a vehicle that will not move, and the checks point the
  boat out before a player finds it;
- a portal, a respawn and a dead end all **leave the mount behind**: a door is a
  door for the hero on foot.

Any character can be given this, not only the four that come with the app: the card
has *The hero can ride this one*, a speed and *It floats*. Import a 16 × 24 sheet
and a cart, a bike, a camel or a raft is yours; the sheet says nothing about how
high the rider sits, so an imported mount puts the rider at ground level until the
drawing is adjusted — the horse's saddle, at ten pixels above the floor, is the
built-in art's own business.

The checks say the things that would otherwise be silent: a mount that **also
holds an item** (the climb wins, so the gift can never come out), something that
**floats in a world with no water** to float on, and a **saddle on a thing that
never moves**.

**Where a thing may walk** is a field of every character, and it is the
character's, not the world's: *only on land* (water is a wall for it, whatever the
water rule says), *only in the water* (dry ground is a wall — a fish, a raft, a
frog), *wherever the world allows* (the default: the water rule decides, as it
always did) and *it never moves* (a sign, a chest: furniture, not a character). A
horse no longer swims in a world where people do, because the mount's rule is the
one that walks while you are on it. The checks point out a body standing on ground
it cannot walk on, and a hero whose own rule and the world's water rule cannot both
hold.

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

## Errands: somebody asks, the hero does, somebody says thank you

Quests in this maker are one window and one wizard. The **Quests** window lists
the errands of the world with their three speeches, editable in place; the
wizard makes a new one in three steps: what kind of errand it is and who gives
it, what everybody says, and what the hero walks away with.

| Kind | What finishes it |
| --- | --- |
| Talk to somebody | a word with a chosen character |
| Bring something to somebody | a number of an item in the bag, handed over at the end (they leave the bag) |
| Find something | the thing is in the bag, no errand, no handing back |
| Reach a place | walking onto a chosen cell of the map |
| Beat somebody | their battle scene has played out to the end |

Three lines are the whole dialogue, and the game picks the right one: **when they
ask** (the offer, and the errand starts), **while you are at it** (the reminder),
**when you bring it back** (the thanks, the reward, and the errand closes). A
giver with a finished errand goes back to its ordinary lines, so nothing is ever
locked.

The reward is an item or a handful of coins, or a simple thank you. If the bag is
full the reward waits and the errand stays on the table: nothing is lost by
accident, and the notice says why.

The starter village arrives with one errand already written, the farmer and the
old key: it is there to be played once, to see the whole chain work without
opening a window. The checks say when an errand cannot be finished (nothing in
the world gives the thing it asks for), when it has nothing to say, when two
errands start from the same person, and when a fight is asked of somebody who has
no battle scene.

## Choices, flags, and what a conversation remembers

A list of lines is enough for a neighbour. The people who matter need a
**conversation**, and every character card has the button that opens it.

A conversation is a list of **nodes**. A node is what is said — two lines at most,
because the box holds two — and what can be answered underneath: up to three
answers, each one a card with four things on it.

| On the card | What it decides |
| --- | --- |
| The answer | What the player reads in the box |
| Goes to | The node it jumps to, or the end of the conversation |
| Offered when | A gate of up to three tests on the flags of the world |
| What it changes | Up to three effects: a flag, an item given or taken, a quest, a scene, money |

**Flags** are what the game remembers: a door that was opened, a purse that was
filled, a name that was learned. They live in the Rules window, under **The
story**, and they come in three kinds — yes or no, a number, a word — because
that is all a small game needs and more than most use. A test asks whether a flag
*is*, *is not*, *is at least* or *is at most* a value; a node with three tests can
require all of them or just one. An empty gate is an open gate, so a conversation
written before the flags existed keeps working.

An answer marked **only once** disappears after it has been taken. That is how a
gift is given once, and how a question is asked once, without writing a single
condition. The answer that gives the potion in the starter village is exactly
this: take it, and the mage never offers it again — but a third answer, gated on
the flag that the potion sets, appears instead.

In play the box reads the lines first, then the answers take the room under them;
the d-pad moves the cursor and the action key takes the answer. Whatever the
answer changes happens on the spot, before the next node is read, so a scene
opened by an answer plays before anybody says another word.

The checks watch the story too: a flag nobody reads, a flag nobody writes, a
number asked of a flag that holds yes or no, a node nobody jumps to. They are
warnings, not refusals — a flag written for a chapter you have not built yet is
not a mistake.

The shape of all of this inside the project file is written down in
[docs/STORY-FORMAT.md](docs/STORY-FORMAT.md).

## Things that are not there yet

A prop is a character that the story can keep out of sight. The chest, the crate,
the gem, the sign, the boat — everything you can put on a map already gives what
it gives, once. What was missing was the moment: a rock that is only there after
the errand starts, a crack in the wall that appears once you have the hammer, a
pile of leaves with something inside it.

Every character card now ends with **Appears when**, and it is the same gate a
conversation answer has:

| The gate | What it asks |
| --- | --- |
| nothing | the thing is always on the map, which is the default |
| a flag | *is*, *is not*, *at least*, *at most* — the flag kinds and their tests |
| an errand | not offered yet, started, ready to be closed, done |

Up to three tests, all of them or any one. While the gate is shut, the thing is
not drawn, does not block the way, and there is nothing in front of the hero to
talk to: the four questions — is it drawn, does it stop me, can I use it, does it
give — are all answered by the same gate, so a hidden chest is not a chest you
walk through.

A scene is the one exception, and on purpose: while a cutscene plays, the scene
decides what is on screen, so a dream can show a door before it exists. The scene
ends and the door goes back to waiting.

The editor draws a thing that is waiting **faint, with a dotted cell**, so a prop
nobody can see yet is still a prop you can find and edit. And the button that
gives it an item says the rest: what it holds comes out once, and after that it is
only something to talk to.

Two checks joined the list for this: two things standing in the same cell, and a
condition put on the hero — who is always on the map and always in your hands.

## The map of the story

A world with three conversations and two errands is already hard to hold in your
head. **Story map**, in the top bar, draws it: people, what they say, what the
world remembers, the errands and the scenes, as cards with arrows between them.

Three kinds of arrow, and the difference is the whole point:

| Arrow | Means |
| --- | --- |
| solid | the story goes on: this answer leads to that card |
| dashed mint | this card writes something: a flag, an errand, a scene |
| dotted amber | this card asks about something another card wrote |

A choice that sets a flag and a node whose answer is gated on it are therefore two
arrows pointing at the same flag, and the consequence is visible without reading a
line of JSON. Pick a card and the panel on the right says what it changes and
**who reads it** — every node whose gate depends on what this one wrote — with a
button that opens the window where that card is written.

**Threads** are the plot lines. A thread is a name and a colour and nothing else:
conversations, errands, scenes and flags wear it, and a piece without one is grey.
The palette is nine colours picked to stay apart on a dark screen and for an eye
that confuses red and green (Okabe-Ito); choosing one is a click on a dot in the
panel. Threads are made, renamed, recoloured and removed in the same panel, which
makes the map the only window that writes something by itself.

Two filters help in a grown story: **only what changes something** hides the cards
where nothing happens, and the chips in the bar show or hide a whole thread or a
whole kind of card. **What if** is the only simulation in this maker: give a flag a
pretend value and the map fades every card a player could no longer reach, so a
door that opens one way shows itself. It is one walk of the graph, not every
combination of state, because two answers and five flags are already thirty-two
worlds and nobody looks at them.

The drawing is a layered layout written in this project (`src/shared/graph.ts`):
columns by distance from the beginning, then the columns reordered by the centre
of what they connect to, so the lines cross as little as they can. No forces, no
randomness: the same story always gives the same picture, which is what makes it
testable. The picture is SVG, so every card can be reached with the keyboard, the
wheel zooms and Inquadra brings the whole story back into view.

The pieces are drawn in `src/shared/trame.ts`, which is a pure function of the
project and has its own tests: what a choice touches, which node never sees an
answer, and where the cards land.

## The opening, the menu, and what survives a closed window

A game can begin before the world does. The Rules window has a section for it: a
**menu** with *new game* and *continue*, an optional **introduction** scene played
when a new game starts, and one button — *Make the opening scene* — that writes a
scene of kind **Opening**. That scene is a cutscene like the others, played before
the menu appears; it is where the logos go.

**A card of words** is the new step for it: a line of text, big, centred, on black,
fading in and out on its own length. Two of them make a studio name and a title, and
that is the whole of a classic opening sequence. The opening scene is a scene, so it
can also fade, shake, or say something.

**Saves** come in two layers, and the two answer two different questions.

*Where was I?* is answered without asking anything: the game writes one save by
itself every time the hero **lands somewhere new** (after a portal, a door, a
stair) and every time the page is left or hidden — which on a phone is the moment
that matters. *Continue* puts the hero back there, with its hearts, its bag, its
coins, the hour of the world and the chests it has already emptied. *New game*
forgets all of it and plays the introduction.

*Let me keep this one* is answered by the **menu of the game** (**M**, or Start on
a controller): the bag, the journal, *Save game*, *Load a game*, back to the game.
Saving asks which of **three slots** to write, and says the hour of the world and
the day it was written next to each. Loading reads one back into the running game,
which is the point of having it in the menu rather than only on the title screen:
a mistake at the end of a dungeon is not a reason to lose the evening. The title
menu also offers *Load a save*, but only when a slot has something in it.

**Why both a handheld and a bigger game.** Gold and Silver had one save and asked
you to write it from the menu; Skyrim writes by itself and lets you choose from a
list. This maker takes the polite half of each: nothing is ever lost by forgetting
to save, and nothing is ever overwritten without being asked. The automatic save
is never touched by the slots, so *Continue* keeps working whatever the player
does with them.

**Files.** A save can also leave the browser: *Write a save file…* downloads a
JSON named after the game and the moment
(`harbour-town-20240506-090705.json`), and *Read a save file…* puts one back.
That is the backup, the way to move a game to another machine, and the way to keep
a run worth remembering. Nothing is uploaded: a file is the only thing that ever
leaves the device, and only when asked.

The save lives in the browser's own storage, under the name of the game, so the
exported file keeps working when it is opened again tomorrow, on the same machine
and browser. When the browser refuses to keep anything — a private window, a
locked-down phone — the game quietly keeps the save in memory for the session
instead of showing an error. Nothing is uploaded and nothing is shared: a save
never leaves the device.

A phone can use the menu too: a tap on *new game* or *continue* chooses it. Walking
still asks for a keyboard or a controller, which is the honest limit of a game file
that has to run anywhere.

## The hour, the light, and the journal

Gold, Silver and Crystal had a real clock in the cartridge, with a battery: the day
went by while the game was off, morning became day and day became night, and the
light said which one it was. It was **not** a count of the hero's steps — that is a
legend, and the wire is easy to check. This maker keeps the same three parts of the
day, and lets the world choose how it keeps them:

- **No clock**: always day, and nothing changes. The default, so a world that does
  not want to think about time never has to.
- **The clock of the machine**: the world follows the computer it runs on. It is the
  behaviour of the old cartridges, minus the battery.
- **The game's own clock**: a whole day lasts the seconds you say (ten minutes by
  default), day and night in one sitting.

The hours are the ones those games used: **morning from 4 to 10, day until 18, night
for the rest**. In the Rules window you also choose the hour a new game starts at and
whether the light should change with the hour — night is a dark wash, morning a warm
one, and it stops well before the map becomes unreadable. The host is untouched by the
tint: only the world is.

The same window switches on the **journal** (off by default). When it is on, **J**
opens a page over the game: the errands taken on and waiting to be closed come first,
then the ones behind, each with its state in one word. What has not been offered yet
is not the player's business. It is Oblivion's idea cut down to a handheld: no
compass, no markers on the map, just a page that tells you what you promised.

The hour travels in the save when the game keeps it itself. With the clock of the
machine a save means *now*, which is what a world with a clock of that kind wants.

## How a world fights

No maker can be every fighting game at once, and a maker that pretends to be is
a maker that gets one of them wrong. This one offers **six** fights and the
option of no fight at all, each of them a mechanic that a Game Boy or Game Boy
Color game actually shipped, named with the game and the year so that a maker can
go and play it before choosing.

With the turn-based mechanic, *Rules → Combat* also offers **wild encounters in
tall grass**: a chance per step (in percent) and the beasts that can appear.
Stepping onto a tall grass cell rolls the dice, and a wild beast that is not on
the map fights you — winning it removes nothing from the world, and the battle
scene plays afterwards. The checks warn when encounters are set but no scene has
tall grass, or the chosen mechanic cannot play them.

| Mechanic | The game it comes from | In one line | Where it is fought | Playable today |
| --- | --- | --- | --- | --- |
| No fighting at all | — | walking, reading, looking around | nowhere | yes |
| Turns, types and capture | *Pokémon Oro / Argento / Cristallo* (GBC, 1999) | one against one, four moves, a type that hits harder, a weakened foe to catch | a battle screen | **yes** |
| Action on the map, two items on two keys | *The Legend of Zelda: Link's Awakening* (GB, 1993) | position, a shield, two items on two keys | on the map | no, described |
| Days, stamina and no enemies | *Harvest Moon GBC 2* (GBC, 1999) | the clock and the fatigue are the challenge | on the map | no, described |
| Nine slots on a grid | *Lufia: The Legend Returns* (GBC, 2001) | nine fighters, the row decides who strikes, elements combine | a battle scene | no, described |
| One shared time bar | *Grandia: Parallel Trippers* (GBC, 2000) | everyone walks one bar, a timed hit cancels a move | a battle scene | no, described |
| A cursor, one press | *Resident Evil Gaiden* (GBC, 2001) | a bar slides over the foe, and the middle of it hits hardest | a battle scene | no, described |

Six and not fifteen: nine mechanics were taken out because a catalogue nobody can
test is a catalogue that lies about what the maker supports. A project written
with one of them still opens — the kind becomes the nearest one that is still
there, and nothing else moves.

Of the six, **one is played for real today**: turns, types and capture, on its own
battle screen — four moves, the type chart, hit-point bars, a ball for a worn foe,
running away, and the scene that came with the foe playing when the fight is won.
The other five are described in the window and marked as not playable yet, so
nobody builds a game around a fight that does nothing.

**What changes when you choose one.** The Rules window stops being a form and
starts answering: it names the game, **draws the mechanic** in a small green
screen that moves while you watch it — two creatures and a menu of four moves, a
bar with three fighters walking it, a cursor crossing a foe — and then lists the
loop in the order it happens, what the mechanic needs from you, and which art it
wants. For the four mechanics played in a scene it also offers one button, *Make
the battle scene*. That button writes a real scene, of kind
**Battle**, whose steps already fit the family of the mechanic: a fade and a foe
sliding in for a turn-based fight, a shake and a foe growing in place for a
hybrid one. It is not a black box. It is a scene like the others, and you edit it
step by step in the Scenes window, which now marks the battle scenes with a small
tag.

**A foe is a conversation that starts a fight.** In the character card of a walker
there is a *Fight scene* field. Pick a battle scene there and talking to that
character starts the scene instead of opening the dialogue; leave it empty and it
is back to talking. That is the whole wiring: no conditions, no scripts.

**And a battle sprite, when the mechanic asks for one.** Creature, weapon or arena
— the catalogue says which — and the character card grows a *Combat sprite* slot
next to the walking one. A world where nobody fights does not show the field at
all, because a field that does nothing is a lie.

**The checks say when the parts do not add up**: a mechanic played in a scene with
no battle scene; a battle scene in a world with no fighting; a fight in a world
without hearts, where nobody can lose; a battle scene with nobody in it; a fighter
with no combat sprite. Nothing is blocked — you are told, and you decide. And the
first entry in the list is a real answer: a world with no combat at all, which is
the right choice more often than the genre admits.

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
styles (rounded, plain, light like a handheld, parchment), eight fonts and three
sizes and three text colours. Menus, dialogue, titles and the play window all
follow it, and the Rules window shows a strip of the real thing while you choose.
A box is solid: what stands behind it stops at its border, because a meadow read
through a line of text is a line of text somebody has to guess at.

The eight fonts are in two families. Four are the fonts your system has — a
plain sans, a typewriter, a book, a spaced one — so they look like the machine
they run on. The other four are pixel faces that carry their own bits: three are
**drawn by this maker**, one pixel at a time (*Pocket* thin, *Pocket bold*, *Pocket
round*, the last one aiming at the chunky, soft menus of a 1992 handheld), and one
is **Unscii** by Viznut (Ville-Matias Heikkilä), which is in the public domain.
No font file travels with a game: the glyphs are bits in the source (five by seven
for the drawn ones, eight by eight for Unscii), so they cost nothing to ship, work
in the exported single file, and there is nothing to licence. Accents are there
too, so a game written in any language that uses them renders them. Sizes are a
short set — small, normal, large —
and the pixel faces are drawn at whole scales, so a square stays a square.

A game starts in **Unscii**: a real cartridge face, eight by eight, crisp at every
size, and the reason a new project no longer opens in a system sans that looks
like a settings form. `fonts/unscii-8.hex` is the original file, and
`node scripts/crea-font.mjs` turns the code points the maker needs into
`src/shared/font-unscii.ts`.

The rules window is **nine tabs** (water, combat, opening, time, menu, text,
music, story, checks) instead of one long scroll. Every tab stays in the page, so
a search or a test still finds what it wants.

The **menu of the game** has a look of its own as well: *a panel on the side*, the
way a handheld opened a small box in the corner, or *the whole screen*, the way a
bigger game does it. It is in the Rules window, under the hour and the journal,
and it is a project setting like everything else here.

When a line does not come, the dialogue card has an **Ask an AI** link. It opens a
short list — Duck.ai first, because it is free and does not keep a profile of you,
then Mistral, Claude, Gemini and ChatGPT — and the chosen page opens in a panel at
the bottom of the window. It is somebody else's page: it gets no bridge, no Node,
no files, and only `https`. If the page cannot be shown, it opens in your browser
instead. Nothing is sent anywhere by the maker itself.

## Nothing is ever cut off

A dialogue box is not a fixed window with text falling out of the bottom of it: it
**measures the words first** and grows to hold them. If a line is taller than the
game window — a long one, or a small window — it is read a **page at a time**, with
`2/3` in the corner, and the action key turns the page before it turns the line.
Nothing is skipped and nothing is lost.

The same rule holds everywhere a word is drawn: the title of the game, the name of
an item in the bag, a line of a save slot, a card of the opening. A line too wide
for its box is made smaller, and if even the smallest size does not fit, it ends
with a line of dots instead of running off the edge. The pixel faces are drawn at
whole scales, so the smallest size is one pixel per pixel: still readable, still
inside the box.

The bottom of a panel is measured, not guessed. Every row that sits against the
lower border of the menu, of the slots, of the journal and of a dialogue is placed
from the height of the letters that were actually drawn, so changing font or size
never leaves a row of feet standing on the border. The page counter of a long
speech (`1/2`) is written from the right edge inwards, for the same reason. And
the strip of keys at the bottom of the play window has a line of its own: the
picture is measured on what is left, so the bar cannot cover the last line of a
box.

## The finish of the picture

The *words* tab of the rules holds a single select that changes every frame of the
game: **the finish of the screen**. Five answers, and the first one is the truth
of the maker — what you drew is what you get.

| Finish | What it does |
| --- | --- |
| **Clean, as drawn** | nothing at all |
| **Eight colours, like a Color screen** | every pixel becomes one of eight inks — grass, water, sand, stone, roof, cream, ink — with an ordered dither over the shades in between |
| **Four greens, like a Game Boy** | the same, down a ramp of brightness, in the four greens of the first Game Boy |
| **Sixteen colours, like a SNES screen** | the house palette cut to sixteen inks, nearest-colour in RGB with a small ordered dither |
| **The whole palette, like a GBA screen** | every ink the maker drew with, a 15-bit-colour screen with almost no dithering |

It is done to the **picture**, not to the monitor. The world is drawn at its own
size, 320 × 224, every pixel is asked which ink it belongs to, and only then is
the result blown up to the window with hard edges. That is why the dithering is a
pattern of the painting and not a veil over the glass — and why a meadow stays a
meadow instead of turning into a moiré.

The dither is **ordered** (a four by four Bayer table), not random: the same frame
always comes out the same way, and a walking sprite does not crawl or sparkle. The
spread is deliberately small — a flat colour must land on its ink, and only the
shades *between* two inks may become a pattern. Widen it as far as half a band and
the whole screen dithers, which is the difference between a Color game and a
checkerboard.

Honest about what was tried and thrown away, because a look is chosen by looking:

- **five inks** — with so few, the hero's shirt and the meadow land on the same
  ink, and the hero disappears into the grass in the middle of the screen;
- **the grid of an LCD, the scanlines of a television, a vignette, the curved
  corners of a tube** — these are effects of a *screen*, and at the size the game
  is drawn they cover half the pixels. The meadow becomes a moiré and the dialogue
  box becomes unreadable, which is exactly the kind of shader that looks wrong on
  this kind of game;
- **anything with a real shader program** — not needed, and it would not work in
  the single exported file on a machine with nothing but a browser.

Matching by brightness alone on a palette with hues turns a green meadow into
confetti of cream and red, so the eight-colour finish looks for the nearest ink in
three dimensions while the four-green one walks a ramp. Both are one small loop
over seventy thousand pixels: no WebGL, no video memory, nothing that needs more
than the eight gigabytes the maker promises to fit in.

The finish never touches the source art. The sprites, the tiles and the palettes
in the project are exactly what you saved; the pass happens on the finished frame,
on its way to the window — so a project can be finished one way today and another
way tomorrow, and turning it off gives back the drawing pixel for pixel. The
exported game carries the same code, so the file you hand to somebody looks like
the one you tested.

## Two to eight tracks, each one in its own time

The Music window is a tracker and a piano roll at the same time, because that is
how the two trades drew the same thing: **time runs left to right, pitch bottom to
top**, one lane per track, the lanes stacked so a bar reads down the page like
a tracker. A note is a bar you can click, drag longer, and delete by clicking it
again.

A song holds **2 to 8 tracks** — the buttons next to the channel name add and
remove them — and a new song starts with the **4 of a Game Boy**; the ceiling is
the 8 of an SNES, because the maker also makes 16-bit games. A track says what it
plays: **a melody, drums, or nothing**. A melody picks an
instrument (the voices of a set — the built-in palette has an ocarina, strings, a
harp, brass, a choir, a flute, a bell, an organ and a pluck) and reads
its notes from a scale; a drum track is eight lines instead of twelve semitones
(kick, snare, closed and open hat, tom, clap, shaker, crash), and a hat left long is
an open hat. A silent track keeps what is written on it without making a sound.

**Each track counts in its own metre** — 2/4, 3/4, 4/4, 5/4, 6/4, 7/4, 3/8, 6/8,
12/8 — and the grids are drawn accordingly, so a melody in three-four can run
against drums in four-four. The speed is one number for the whole song, beats a
minute, with the length of a row written under it in seconds; **Tap** reads the
tempo out of four taps of your finger. A track holds up to four patterns of one to
eight bars, plays them in order and starts again, so a two-bar phrase against a
four-bar one meets itself every four bars: polymeter, and deliberately not a
mistake. **The strip over the grid is the pattern**: drag its right end and the
pattern grows or shrinks a bar at a time, the notes beyond the new end set aside
rather than thrown away, and the strip says how many bars it holds. A pattern
starts where the previous one stops, so only the right end is a grip.

**Copy takes the pattern of the lane you are on, paste writes it into the lane you
are on** — that is how a drum figure becomes a melody, or a phrase moves up an
octave. What travels is the rows, the time, not the bars: a bar is a different
length in every metre, so a three-four figure pasted into four-four keeps its
rhythm and gains a bar.

The example village ships **silent**: the window opens with no song at all and a
single *New song* button, so nothing plays over a project before its maker has
written a note.

The scales are the twelve a person actually uses — major, minor, the modes, the two
pentatonics, the blues, and all twelve notes for anybody who wants no help. The
grid **dims the notes outside the scale** and a click on one lands on the nearest
note that is inside, ties going up. It is a hand on the shoulder, not a lock.

There are three effects on a track — **tone** (a filter), **movement** (vibrato,
tremolo, chorus) and **echo** — and two on the whole song: **colour** (warm, drive,
crush) and **medium** (tape, radio, vinyl). That is five knobs and no more: this
maker has seen what eighty knobs do to a person who only wants a tune for a village.
The names come from the way a small FM synthesizer is organised; the code is this
maker's own, and the credits say whose reading list it was on.

You do not have to find the notes with the mouse. Click a cell and the track has a
cursor: arrows move it, `Enter` writes and takes away, `Page Up` and `Page Down`
change track, and the head of the lane says which note and which row you are on.
`Fit` moves the window of a track onto the notes it already holds, and the octave
buttons move it by twelve. When notes are left above or below the visible octave
the lane says so (`↑2`), so nothing is lost off the edge of a strip that only shows
one octave.

**Play** starts the song on the spot and a playhead walks **every lane on its own
metre**, which is the quickest way to hear that the patterns do not line up. The
same window renders the song to a **stereo wave file** you can keep or send: it is
done off the audio clock, so it works with the sound switched off and gives the same
bytes on any machine. Each channel sits where the mix puts it — a **pan** per track,
automatic by default (the melodies fan out, the drums stay in the middle), editable
with a slider — and the wave file keeps the same placement.

In the game the songs belong to the world. *Rules → The music* turns music on or
off and chooses the tune a new game starts with, from a list that **plays each song
before you choose it**. A scene brings in a song of its own, and a scene without one
lets the music play on: that is how a theme carries from room to room, and how a
boss theme can start in the corridor before the door. A **place** (a map) can do the
same: *The map* window has a *Music of this scene* selector — pick a song and it
starts when the hero enters that place, pick *Silence* for a quiet cave, pick
*The music plays on* to let the previous tune continue, which is the default. The
songs travel inside the project file and inside the exported HTML: they are
numbers, not recordings, so a song of two bars weighs less than a line of this
README and the single file you send still plays it.

A song can also travel the other way: **Export MIDI** writes it as a standard
MIDI file (format 1, one track per lane, drums on channel 10, 96 PPQ) and
**Import MIDI** reads one back — files with more than eight tracks ask which to
keep, melody lanes come in monophonic, and everything is quantised to the row
grid, with a note of what changed. So a song written here can be finished in any
sequencer, and a sketch made there can be dropped into a scene. What it is not:
there is no sound effect editor. The shape of a song inside the project file is
written down in [docs/MUSIC-FORMAT.md](docs/MUSIC-FORMAT.md).

## The sets of sounds

A melody track wears the voice of a **set**: the instrument list of a lane is
grouped by bank, nothing else. The one that ships with the maker is the **N64
palette** — an ocarina, strings, a harp, timpani, brass, a choir, a flute, a
bell, an organ and a pluck — and none of it is sampled: each voice is a recipe
of two oscillators, an envelope, a breath of noise and a wobble, written in
`src/shared/banks.ts` and read by the same scheduler that plays a note. A bank
of recipes weighs a few hundred bytes, so it travels inside the exported game
without making the file any heavier, and one note of it costs one more
oscillator than a plain wave would have cost.

The sampled sets are the other road, and they arrive with a download: the bank
is listed in the same list with the megabytes it needs, and a project that names an
instrument of a set nobody downloaded falls back on the oscillator under it instead of
going silent. A voice is written in the project by its name, so a song keeps its
instrument when the window is closed and opened again.

## The preferences of the workshop

The Preferences window (the gear in the corner) holds what belongs to **you** and
not to the game: the colours the workshop wears. The two windows say on their
first line which is which — a rule speaks about the game, a preference about the
workshop — and nothing crosses over.

The **themes** are the palettes people already know: Midnight, Monokai, Tokyo
Night, Everforest, Gruvbox, Nord, Solarized light. The values are colours; the
names are the schemes' own names, and none of them ever reaches the game you are
making.

## Pictures, and a logo instead of a name

A scene can be made of **pictures**: PNG files of any size, imported from your disk
and carried inside the project as data, so the exported game is still one HTML file
that opens alone.

- A world holds up to **forty pictures**. The import measures the file from its own
  bytes — the size is written in the PNG header — so nothing has to be typed and
  nothing can be typed wrong.
- In a scene, a step of the kind **A picture** browses them, with the name and the
  size of each, and chooses how it fills the frame: *fit inside* (the whole picture,
  centred, black around it), *fill the frame* (cropping the edges, no bands) or
  *stretch* (for the rare case that asks for it).
- The drawing is nearest-neighbour and never smoothed: a one pixel line stays one
  pixel at every size, which is what a black and white logo wants when it grows to
  fill a handheld screen.
- The card fades in and out on its own length, exactly like a card of words, so the
  two can sit next to each other in an opening without a seam.

**The title can be a logo too.** Rules → the opening → *The title of the menu*: pick
a picture, or import one on the spot. With no logo the name is drawn in the pixel
face of the world, as before; with one, the menu shows your logo. A logo that goes
missing brings the name back, and the Checks tab says what happened.

A picture is capped at 4096 pixels a side and a few megabytes: a runaway file must
not end up in every autosave. Nothing is uploaded, nothing is smoothed, and nothing
stays behind on disk when the project moves to another machine.

## The player makes the hero

A world can hand the hero to the person playing it. Rules → the opening → *Who
makes the hero*: **the hero the world drew**, or **the player chooses who walks
in**. With the second one, a new game opens with the maker of heroes before the
world (and before the introduction): ten rows, the arrows to move and to change,
Enter to go on, *Surprise me* for a hero nobody drew by hand, *Done* to begin.

Everything in that screen is the same recipe the editor paints in a character card
— body **M**, **F** or **N**, skin, hair and its colour, what goes on the body, what
goes on the legs, and both colours — drawn by the maker itself, so there is no file
to ship and the recipe travels inside the save. Come back to the game and the hero
you made is still there; a save written before this existed simply brings the
world's hero back.

The recipe wins over everything else: a sprite sheet or a doll the world gave the
hero steps aside for the person the player asked to be. A world that never turns
the switch on plays exactly as it did.

## People made of layers, like in 1998

The hero, the farmer and the mage can be **shaped instead of drawn**: pick a
character on the map, and under their sprite there is *How this one looks*. Turn
it from *the drawing that comes with the app* to *a person I shape here* and the
whole 48 × 96 walk is drawn for you, layer by layer:

- a **body**, as one letter: **M** (the shoulders wider), **F** (the waist
  narrower, the hips wider) or **N** (no shoulders, no hips — a machine, or a suit
  of armour). The template underneath is plain on purpose: a head, a neck,
  shoulders, two arms, a torso, two legs, and nothing else. There is no anatomy to
  be seen in a doll that is not wearing anything, and there never will be;
- a **skin tone**, one of four;
- **hair** — bald, short, long, a bun, a cap — in one of six colours;
- what covers the **body**: nothing, a shirt, a tunic, a robe, a coat;
- what covers the **legs**: nothing, trousers, shorts, a skirt;
- the **colour of the garment** and of the trousers, eight each;
- a **profile** for the two side views: the head moves forward, one eye, a nose,
  an ear, one arm, and the legs swap places with the step. The three drawings
  that come with the maker do the same, so walking left looks like walking left
  and not like a front with an eye missing.

That is the trick of every role playing game of the late nineties: one naked
body and the clothes on top of it, so twenty villagers come out of one drawing.
It costs nothing — a person is a **recipe in the project file**, not an image, so
a world with two hundred of them is not a byte heavier, and the exported game
draws them itself. *Surprise me* invents one; *Back to the drawing* hands the
character back to the artist who came with the app. An imported sprite, if there
is one, wins over the doll: the note says so instead of pretending otherwise. A
doll blocks the way with its feet, exactly like the hero does, and it walks with
its own legs.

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

Once a sheet is in the project, click it in the palette: its card lets you
**rename** it, **duplicate** it (a copy with a new name and the same pixels, to
retouch one version and keep the other), and **remove** it — the characters
wearing it fall back to the built-in drawing, and the card says how many were
using it before you remove it.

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
npm test             # 417 unit tests
npm run test:e2e     # drives the real app, in English
```

The end-to-end run opens the app, adds a scene, renames it, goes back to the
village, paints, fills, undoes, places a character,
writes its lines, types `wasd` in the name of the game to watch the letters land
instead of the camera moving, opens the AI picker and closes it, places a portal through the
wizard and checks where it comes out, takes it away again, adds a step to the
starter cutscene, opens the world window, changes a rule and reads the check it
provokes, picks a combat mechanic and reads the battle scene the maker builds for
it, makes the opening scene and watches its cards end on the menu in Play mode,
places a horse, reads the ride fields on its card, takes the ride away and gives it
back, takes the horse out of the world again, puts the scooter and the e-bike of a
courier on the meadow,
opens the quests window and makes a quest with the wizard, checks the autosave file, sets a clock and a journal and sees the journal
cover the screen in Play mode, walks into the front door in Play mode to see the
storeroom and its cutscene, opens the music window, finds the village silent and makes the first
song, writes a note on the grid with the mouse and takes it back, gives a track a second pattern and a metre of its own,
watches a click outside the scale land on it, plays the song and stops it, turns
music off in the
rules and on again, picks the tune of a new game from a list, gives a scene a step
that changes the music and the scene a song of its own, then builds a game file from
the export
and plays *that* — so the promise "one file that works" is checked, not assumed.
There are 253 checks, in English. Screenshots land in
`/tmp/lazy-rpg-maker-shots`.

The unit tests cover the things that break quietly: the sprite sheet sizes and
refusals, the PNG header reader, a portal trip and its no-bounce rule, a door that
leaves for another scene and the save that remembers which one, an old file that
opens as a single scene, the road
that leaves one scene and comes back from the far side of the next one, every
water rule and the drowning clock, the hearts and the two ways back, the horse you
climb on and the boat that floats over water the rules would not let a walker
cross, the step off that needs room, the save that remembers what you were riding,
the checks
themselves, the four box styles and fonts, the camera that follows the hero and
lets the map end where it ends, every kind of scene step, the transitions, the map
resize, the bag and its two pockets,
the gift a chest gives once, the purse and its currencies, the six combat
mechanics and the battle scene each family produces, the foe that starts a fight
instead of a conversation, the five kinds of errand and the three speeches a
giver plays, the three parts of a day and its two clocks, the journal's order and
its key, the hour that travels in a save, the thirteen kinds of portal and the
deck a ship builds for itself, the slots, the file name of a save, the menu that
freezes the world and the title that only offers what exists, the opening cards
and the menu, the glyphs of the four pixel fonts and the accents they carry, the way
every frame of a doll inside
its sixteen by twenty-four box and the five colours it is allowed, a save that comes back
with its bag and its emptied chests, a save that is refused by the storage and
falls back to memory, the reading of a project saved by version 1, and the finish
of the picture: that a flat colour lands on one ink, that the eight inks and the
four greens are the only colours left, and that a project asking for a finish this
version does not have falls back to the drawing instead of to a blank screen; and
the music: a melody that stays monophonic whatever is written on it, a kick and a
snare that sound together while two kicks do not, a note cut instead of dropped when
a pattern is made shorter, the rows a bar holds in every metre, a 3/4 track against a
4/4 one, a click that snaps onto the scale with the ties going up, the default tracks a
broken file asks for and gets anyway, a song of the first version turned into
patterns without losing a note, the events a silent track does not produce, the
oscillators and the noise a pass books on a context that counts them, the header of
a wave file, and the song a scene brings in or lets play on.

## Credits

The maker is written from scratch; the only third-party code it carries is the
FM voice noted below. These are the works that were read while building the
parts that are hard to get right, and what was taken from each. Naming them costs
a paragraph and is the honest thing to do.

- **Unscii** (public domain, Viznut — Ville-Matias Heikkilä): the eight by eight
  bitmap face a new game opens in. The file is kept whole in `fonts/unscii-8.hex`,
  the glyphs this maker needs are generated from it by `scripts/crea-font.mjs`, and
  the bits travel inside the code, so a game carries its letters with it.
- **TinyMusic** (MIT, Kevin Ennis): the shape of a small scheduler over WebAudio —
  a clock, a lookahead, notes booked ahead of it. The one here is a few dozen lines
  written for this project, but it was written after reading that one.
- **BeepBox** (MIT, John Nesky): what a chiptune instrument is made of, and how
  much a browser can do with a handful of oscillators. No code, no tuning tables
  and no instrument presets were copied.
- **Bosca Ceoil** (FreeBSD, Terry Cavanagh) and the GBT player of **GB Studio**
  (MIT, Chris Maltby): the grid of a tracker — one lane per channel, time across,
  rows down — and the discipline of four channels and no more.
- **Pan Docs**, the public documentation of the handheld: the four duty cycles,
  the noise channel as a shift register, the volume from zero to fifteen. The
  facts of a machine are not owned by anybody.
- **demake-synth**, the FM-1 firmware by Iñigo Hernández (GPL-3.0): the way a small
  synthesizer is laid out — a character per patch, a movement on it, then a colour
  and a medium over the whole mix — and the names of the last two. No code,
  sample, preset or parameter was copied: a licence is not a suggestion, and
  the idea is what was needed.
- **RetroChips.js** (MIT, jarivas/retrochips): the YM2612-style FM voice — the
  wiring of the eight algorithms and the ADSR of an operator — adapted into
  `src/shared/fm.ts`. The MIT license text and the list of what was taken are
  in `LICENSES/retrochips-MIT.txt`.
- **ymfm** (BSD-3-Clause), **Plaits/Braids** (MIT, Mutable Instruments) and
  **TinyMidiLoader** (MIT): read for the shape of an FM operator and of a standard
  MIDI file. The SMF reader and writer in `src/shared/midi.ts` are written for
  this project; no code was copied from any of them.
- **Yarn Spinner** (MIT) and **ink**, with its editor **Inky** (MIT, inkle): a
  story told as a graph of nodes with gates between them, and the habit of looking
  at that graph from above instead of reading it as a script. The shapes of the
  nodes and effects here are this project's own.
- **Twine** (GPL-3.0, Chris Klimas and the Twine contributors): the map of cards
  with lines between them, and colours per group. GPL means it was looked at and
  rewritten, never copied: no line of Twine is in this project.
- **Dialogic 2** (MIT, for Godot): characters, choices and effects in one window,
  which is the shape the conversation window has.
- **dagre** (MIT) and **Cytoscape.js** / **Graphology** (MIT): the vocabulary of a
  layered layout — ranks, barycentres, crossing reduction — and of nodes and edges
  with attributes. The layout in `src/shared/graph.ts` is written for this project
  and depends on none of them; they were the map of the ground.
- The **pixel fonts** are drawn by this maker, one pixel at a time, so they carry
  no licence and need no credit.
- **"Pokemon 8bit Style Asset Pack" by ApoloA4 (itch.io)**: its page states no
  licence, so not one of its files or pixels is in this project. The trainer,
  nurse, doctor, seller and the six creatures in the palette are original
  drawings made for this maker after looking at its 16-pixel grid; the idea of
  a small monochrome overworld sheet was the only thing taken.
- Read for ideas only, no code taken: **levy-street/pokemon-claude-red** (no
  licence stated — its 320×180 framebuffer idea was already this maker's),
  **blackscythe123/FireRed-RPG** (no licence stated — its tall-grass random
  encounters are here since 0.61.0; its trainer sightlines are here since
  0.72.0 as an optional per-project rule, off by default),
  **jamescastells/pokemonHTML** (no licence stated — warps and ledges were
  already edge portals here; its per-location `music` line is now the song of a
  scene in the World window), **akaiHuang/canvas-8bit-game-engine** (the
  repository does not exist; the closest project by that author is a pixel-art
  studio, not an engine — nothing was taken),
  **roblouie/gameboy-emulator** (no licence stated — the 160×144, four-colour,
  four-channel facts were already the shape of the screen and the sound).
  **MIT** and read but not copied, because this maker embeds no engine: **melonJS**
  (tilemap and pixel-perfect camera are already the shape here; its freeze/hit-stop on a hit is here since 0.62.0)
  and **devshareacademy/monster-tamer** (game states, dialogs, inventory — the
  state object here already has that shape). **RPGReactor** (MIT) was read for
  its collapsible event blocks: grouping of the cutscene steps and
  copy-paste between scenes are here since 0.62.0.

Those are the works that were read, and they are named here because a licence or a
plain sense of fairness asks for it. The application carries no runtime dependency
of theirs. The licence of this maker stays MIT, and the exported game carries none
of them: it is one HTML file with the code written for it.

## Licence

MIT. Do what you like with it.
