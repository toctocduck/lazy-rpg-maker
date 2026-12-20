# Lazy RPG Maker — manual

This is the manual of the program: how it is installed, how a game is made from
the first scene to the exported file, and what every window asks for. It is
written to be read in order the first time and consulted later.

If you only want to run the program, read [Installing](#2-installing) and
[The start window](#3-the-start-window). The reference chapters — rules,
formats, shortcuts — are the ones you come back to.

## Contents

1. [What this program is](#1-what-this-program-is)
2. [Installing](#2-installing)
3. [The start window](#3-the-start-window)
4. [The views](#4-the-views)
5. [Scenes](#5-scenes)
6. [Painting a scene](#6-painting-a-scene)
7. [Characters, vehicles and decorations](#7-characters-vehicles-and-decorations)
8. [Portals](#8-portals)
9. [Cutscenes](#9-cutscenes)
10. [Quests](#10-quests)
11. [Flags and the story map](#11-flags-and-the-story-map)
12. [The opening, the menu and saves](#12-the-opening-the-menu-and-saves)
13. [Time, light and the journal](#13-time-light-and-the-journal)
14. [The farm](#14-the-farm)
15. [Combat](#15-combat)
16. [The bag, items and coins](#16-the-bag-items-and-coins)
17. [Text: box, font, size](#17-text-box-font-size)
18. [The finish of the picture](#18-the-finish-of-the-picture)
19. [Music](#19-music)
20. [The Rules window and the checks](#20-the-rules-window-and-the-checks)
21. [Preferences](#21-preferences)
22. [Dolls: the hero the player makes](#22-dolls-the-hero-the-player-makes)
23. [Your own sprites and pictures](#23-your-own-sprites-and-pictures)
24. [Files and formats](#24-files-and-formats)
25. [Keyboard, controller and touch](#25-keyboard-controller-and-touch)
26. [Problems and their answers](#26-problems-and-their-answers)
27. [How it is built, and how it is tested](#27-how-it-is-built-and-how-it-is-tested)
28. [Licence and credits](#28-licence-and-credits)

## 1. What this program is

Lazy RPG Maker builds top-down role playing games in the style of the Game Boy
Color and of the 16-bit machines after it: a grid of tiles, four directions,
characters of a few pixels, dialogue in a box.

A game is a list of **scenes** — the village, the meadow, the cave, the deck of a
ship — and each scene has its own map, its own people, its own doors and its own
named areas. There is no single open world to paint: a wide scene with roads in
it is allowed, and so is a game of thirty small ones.

The whole game leaves the program as one file (or as a cartridge, see
[Exports](#24-files-and-formats)): no install, no server, no internet.

The interface of the program is in English only. The games you make carry the
language you write in them, at the level of every line, name, item and menu.

## 2. Installing

### 2.1 From the source

Needs Node 22 or newer.

```bash
npm install
npm run dev        # development, reloads on change
./run.sh           # build once, then open it like a normal program
```

### 2.2 Desktop packages

```bash
npm run dist:linux   # AppImage and .deb
npm run dist:win     # NSIS installer and portable exe
npm run dist         # both
```

Everything lands in `dist/`. The AppImage and the portable exe are single files
you can copy anywhere.

### 2.3 Android

The editor runs on Android as an app: the same page inside a WebView. A tablet
gets the three columns in landscape and a stacked map over the palette in
portrait; painting, pinching and erasing work with fingers. The build script
installs the Java SDK if it is missing, then builds the APK:

```bash
./scripts/build-android.sh   # the APK lands in android/app/build/outputs/
npm run android:open         # or open it in Android Studio, Build > Generate APK
```

Details are in [ANDROID.md](ANDROID.md).

### 2.4 The game you export

An exported game runs in any browser, on any system, without an install and
without a connection. On a phone or a tablet it draws its own pad on the glass —
a d-pad, A, B and the menu button — and a real controller plugged into the same
device works at the same time through the Gamepad API.

## 3. The start window

The program opens on a window with three ways in:

| Row | What it does |
| --- | --- |
| **New project** | makes a world at once: an empty scene of 32 × 22, the hero in the middle, the menu on |
| **Open project…** | reads a `.json` project file from the disk |
| **Create from template…** | opens the list of ready projects |

Under them, when there is something to show, are **Continue** — the work in
progress from the last time the program was open — and the list of **recent
projects**, newest first, with the file each one lives in. The work in progress is
already open behind the start window: **Continue** puts it on screen, and a row
opens the project file it names.

**New project** asks nothing. The world it makes is the one a game usually starts
as: an empty scene of 32 × 22 cells, all grass, the hero in the middle, the menu
on, and the name *My game* in the field at the top of the window, where it takes
a second to change. The two things the panel used to ask are where a person looks
for them anyway: the size of the map is **Map size** in *The map*, and whether the
game begins with a menu is *Rules → Opening → How the game opens*.

**File → New project** (Ctrl+N) makes the same world while a project is in hand.
It replaces what is open; the work in progress is the **Continue** row of the
start window, which brings it back.

### 3.1 Templates

**Create from template…** lists the starting projects. Each one is a normal
project: change anything in it.

| Template | What is inside |
| --- | --- |
| **The lazy village** | the demo world: a mage with a conversation, an errand, a chest, a pond, a storeroom behind the front door |
| **Combat Beasts** | the first hour of a monster-taming game: a town with a lab, a route of tall grass with four wild beasts and a trainer, turn fights with types and capture, an errand from the professor, its own beast sprite sheet |
| **Cozy Farm** | a fenced field with crops, a pond, a barn, a cow and a chicken with hay to feed them, a cat and a horse, a clock of the game's own, two errands, and the style where the days are the challenge |
| **Cardteller of the Year** | the same village in two ages, joined by glowing stones, a chest that exists only in the past, a golem that two blows of the blade put down on the road, a song per age |

## 4. The views

Everything the maker does is a view of the same game. Making a world and playing
it needs two of them, and those are the two on the bar under the title:

| On the bar | What it is for |
| --- | --- |
| **Scene** | the map in hand: the canvas, the palette of grounds and assets, the card of what is selected |
| **Quests** | the errands of the world, the list and the line that write one — with the cursor already in the line — and the panel behind it |
| **More** | one button that opens the rest |

Everything else lives behind **More**, unchanged and reachable in two clicks:

| Behind More | What it is for |
| --- | --- |
| **The map** | the scenes on one plane, with the links between them, the scene index and the settings of the scene in hand |
| **Cutscenes** | the list of scenes — cutscenes and battles — and their steps |
| **Story** | the map of the story: people, answers, flags, errands and scenes as a graph |
| **Bag** | items, coins, the look of the bag |
| **Rules** | the settings of the world, the modules and the checks |
| **Music** | the tracker and piano roll, the songs of the project |

A view that lives behind More lights that button up, so the bar still says where
the maker is. Eight tabs became two and a door, and no function was taken away.
The two on the bar open where a person would put their hands: the scene on the
map, the errands on the line.

Inside *Rules*, the world begins with four modules off — fights, farming, the
clock, music — and the first tab says so in four buttons: *Fights: off*,
*Farming: off*, *The clock: off*, *Music: off*. One click turns one on. A world
without them is a complete world, which is why they are not part of the bar and
why nothing asks about them until they are on.

Escape comes back to the scene. The keys of the map belong to the scene: while
another view is on screen the arrows do nothing. A few jobs still open a window on
top — a portal, a quest, a conversation, a new character with its four steps, the
song picker, the AI helper — because each is a guided sequence with a beginning and
an end.

### 4.1 The find box

**Ctrl+K**, or the magnifier in the header, opens one field over a short list. It
reaches everything from anywhere, a field with the cursor in it included:

- every view, behind More included;
- every scene, by its code or by its name — `0001`, or `store`;
- everything the palette can place, and the five buildings;
- the rules, tab by tab (`rules checks` is two words and a keystroke);
- the commands: Play, Play from here, Copy this scene, New character, Export,
  Checks.

Type a few letters, move with the arrows, press Enter. Escape puts it away. It is
built when it opens, so it always shows the project as it stands.

### 4.2 The line of next steps

Above the status bar there is one line of what the project is missing, and a button
for each: a scene with no way out, a world with no characters in it, music turned on
with no song, a fight that cannot open because there is no battle scene, checks that
do not add up. Each button does the thing it names — *Add a door* puts one beside the
hero — so an empty project is a list of three clicks, not a search through tabs.

The line disappears when there is nothing left to say, and comes back the moment
there is. It is not a tutorial: it reads the project, not the person.

A scene can also be opened in a window of its own: double-click its row in the
scene index of *The map* view. That window shows the scene at full size — the
ground, the doors and the people standing on it — to be studied on its own;
painting still happens on the canvas of the Scene view.

## 5. Scenes

### 5.1 One scene, one place

A scene has a map of its own — grounds, characters, portals, zones — and a size
of its own. An interior is a scene, not a rectangle cut out of the meadow: it has
its own four walls and its own people, and the door that leads into it points
back at the doorstep.

The bar over the canvas says which scene is in hand, renames it, and adds
another. A new scene is an empty 20 × 15 place with nothing in it but its ground.

### 5.2 Codes and nesting

Every scene has a code: the first is `0001`, the second `0002`. A scene that is
nested inside another — a house interior, the deck of a ship — takes its
parent's code plus its own ordinal: `00010001`, `00010002`. Codes show in the
scene index, on the map plane and in the title of the window a double-click
opens.

### 5.3 The map plane and the scene index

*The map* view shows all the scenes at once, as a small picture of each map. A
click selects a scene; a double-click on a row of the scene index opens that scene
in a window of its own.

- the links between scenes are **dashed lines**, one per portal, from its cell to
  the cell of arrival;
- the **spawn points are circles**: gold where a portal drops the hero, mint where
  the hero starts;
- the **scene index** lists every scene with its code and name, searchable by
  either; nesting is shown by indentation.

The picture of the scene in hand is the whole scene: the ground, the doors and the
people standing on it. The same picture fills the window a double-click opens, so
a window left on a doorstep is visible in the view before Play makes it a
surprise. A thing standing on a door is also named by the checks (see
[the checks](#20-the-rules-window-and-the-checks)).

The same view holds the settings of the scene in hand: its size, the music that
starts when the hero enters it (see [Music](#19-music)), and the transition the
whole world uses — a scene has no transition of its own.

### 5.4 Zones

A zone is a rectangle of the map with a label on it: a road, a wood, a square.
Walk in and the game announces it on a small panel at the top, the way a route
card slides in on a handheld. One zone can sit inside another: the smallest one
is the name you get.

The panel is off by default. *Rules → Menu* turns it on, and the length is one to
five seconds.

### 5.5 Adding and renaming a scene

The bar over the canvas says which scene is in hand, renames it, and adds another
with *New scene*. A new scene is an empty place with its own ground; its people,
its doors and its zones are added one at a time, as on any other map.

*Copy scene* — or **Copy this scene** in the find box — makes a second scene with the
same ground, the same people, the same doors and the same areas, named `<the name>
(copy)` and placed right after the one it came from. The copy is independent: what is
painted on one is not painted on the other. It is one step of the undo history, so
**Ctrl+Z** takes it back.

A scene is not removed from here: a portal, a zone or a quest that still names it
would be left pointing at nothing. Empty it instead, or leave it unreachable — the
checks say when a scene cannot be reached.

### 5.1 The light and the weather of a scene

A scene can be seen two ways. **As it is painted** is the ordinary one. **Black and
white, like a noir** puts the whole window through a grey filter while the hero is
in that scene: the colours of the palette become the inks of a detective film,
with the middling tones pressed apart so that what was pale stays pale and what
was dark becomes a line. It is a property of the scene, not of the game, so a grey
city can sit next to a meadow in colour and neither borrows the other's light.

The weather is the second property, and it is drawn **over everything**: over the
map, over the boxes, over the titles. **Rain** is two frames of a hundred short
dashes, a pixel wide, falling at a slant and changing places every fifth of a
second — enough for the eye to read water, and cheap enough for a handheld.
**Snow** is the other sky, and it is drawn differently: a cold blue veil over the
whole window, and white flakes two pixels square that fall three times slower than
the rain and drift sideways as they go, with a few nearer ones bigger and paler.
A winter epilogue is a scene with snow on it, and no prop pretending to be a
blizzard. With no weather the scene is as dry as it was.

Both are set in the *Scenes* tab, under **Light and weather**, where the list of
skies is the list of the file: a clear sky, the rain, the snow. Both are saved
with the scene. Neither touches the desk: the editor goes on painting the ground
it is painting, because a maker choosing a colour must see the colour.

## 6. Painting a scene

The canvas is the map. What you can put on it comes from the palette on the left,
and the border between the two is a grip: drag it and the column is as wide as your
list of characters wants, double click it and the column is the window's again. The
window remembers the width, because it is a preference of the workshop and not a
part of the game. The palette can also be windows over the map, or a drawer behind
a button of the header: [the layout of the desk](#211-the-layout-of-the-desk).

The wheel zooms on the cell under the pointer. **Ctrl** and the wheel move the map
sideways, **Shift** and the wheel move it up and down, and the zoom stays where it
is; **Ctrl+0** fits the whole scene in the window again, which is the way back from
a hand that went too far.

### 6.1 Grounds

Fifty-four grounds: grass, tall grass, path, sand, water, stone, wall, tree,
flowers, roof, bridge, bush, rock, soil for a field, asphalt, sidewalk, a second
wall with no band at its foot, brown rock, dark rock, white rock, a railing in
three pieces, a mountain of raw rock in three faces, then the sixteen grounds
of a house and of a yard — wood floor, tile floor, carpet, brick wall, plaster
wall, window wall, bed, table, shelf, counter, chair, fireplace, cobbles, gravel,
hedge, fence — and then the twelve that give a scenario its signature: lava,
embers, scorched ground, ash, ice, snow field, crystal floor, circuit floor,
cloud floor, marsh, reeds and flesh floor. Water, both walls, tree, roof, bush,
rock, the three faces of block, the three of the mountain, the three pieces of
railing, the walls of a room, the furniture in it but the chair, the hedge, the
fence, the lava and the reeds block the way; the rest can be walked on. The brush
paints the ground under the pointer, the bucket fills a connected area of the same
ground, the eraser puts back grass.

**The grounds of a house** are the floors, the walls and the furniture a room is
made of, and they are grounds like any other: you paint them with the brush, and a
wall painted with the brush is a wall the hero cannot cross.

- **Wood floor** is warm boards eight pixels wide, with the grain in them and a
  joint here and there. It is drawn in its own plank tones, lighter and warmer than
  the wood of a table: a floor is the quiet part of a room, and the furniture has to
  read against it.
- **Tile floor** is a checkerboard of pale cool squares, for a kitchen or a
  hospital. **Carpet** is a dark red rug with the weave showing.
- **Brick wall** is brick in two courses to the cell, with the joints half a brick
  out of step from course to course. **Plaster wall** is light plaster with a timber
  baseboard along its bottom edge: the baseboard is the side the floor is on, so a
  room reads as a room and not as a grey box. **Window wall** is the same wall with
  a lit window in the middle — frame, glass, glazing bars — so the north side of a
  room reads as a wall with windows.
- **Bed**, **table**, **shelf**, **counter** and **fireplace** are the furniture,
  seen from above and filling their cell: a bed with its pillow and its blanket, a
  table with two plates, a bookcase with books in two colours, a counter with a light
  top, a fireplace with the fire lit. **Chair** is the one piece you can walk
  through — a room full of solid chairs is a room nobody can cross.

**The grounds of a yard** are **cobbles** (round stones, warm where the stone floor
is cold), **gravel** (pale chips), **hedge** (a clipped block of the dark green, with
the light on every tuft) and **fence** (two rails and a post every eight pixels, drawn
on a lawn of its own).

**The grounds that give a scenario its signature** are the twelve that turn a map
into a place. **Lava** is a lake of fire: the melt as the base, so the lake runs on
from cell to cell, and the cooled crust floating on it as plates of their own size,
with the hot of the melt shifting a pixel between the two frames. It blocks the way —
a lake of fire is crossed on a bridge, which is what a bridge is for — and it draws
its own dark rim where it meets a dry ground, the way water draws a bank. **Embers**
is the cinder field a fire leaves: warm charcoal with the sparks still in it, and the
sparks swap between the frames. **Scorched ground** is the same fire after the rain:
charred earth with the cracks of the heat in it and the dust of the ash. **Ash** is
the pale grey that settles on it, in soft drifts with the light on their top edge.
**Ice** is a lake that stopped — the pale blue over the deeper blue of the water it
was, with the depth showing in a patch or two of every cell — and **snow field** is
the ground the snow weather falls on: nearly white, with the blue of the shadow under
every drift. **Crystal floor** is the
floor of a wizard's castle: a dark bed of rock with the facets of the crystal set in
it as diamonds, each one lit on its top left. **Circuit floor** is the board of a
machine — near-black teal, a neon trace with a pad at each end of it, turned a
different way from cell to cell. **Cloud floor** is the floor of a dream: a lavender
so pale it is almost paper, with a swirl of its shadow and one sparkle of gold.
**Marsh** is the flooded field of a river: an olive ground with the pools of the mud
in it, the scum standing in blades and one sheen of water. **Reeds** is the bed along
the water — the stems in the two greens of the season, the head of the seed in the
brown of the wood — drawn on the water it grows out of, and it blocks the way like
the hedge. **Flesh floor** is the greasy floor of an infernal room: a warm meat-red,
marbled with the pale of the fat and creased where the dark runs through it.

Lava, marsh and water are the three grounds that behave like a liquid at their edge: a
lake of fire, a flooded field and a pond each lay their own dark along the side where
they meet another ground, and a field of one of them has no seams at all.

A piece of furniture fills its cell, and the fence is drawn on grass, for the same
reason the railing is drawn on stone: **a ground is one picture and cannot borrow the
ground beneath it**. Paint the floor first and the furniture over it, and remember
that a table painted on a carpet brings its own patch of floor with it. If you want a
piece of furniture standing on the floor you have already painted, place the asset of
the same name instead — a table, a bed and a chair are also characters, and a
character is drawn over the ground rather than instead of it.

**Brown rock** and **dark rock** are the faces of a cliff and of a cave, cut in two
courses that run from one cell into the next; **white rock** is dressed stone, for
the wall of a castle. All three are walls: a window hangs on them, and a bush with
three of them around it is a hole in a building.

**Cliff face** is the mountain the cut stone was taken from: rock as it broke, with
no courses and no joints, in six faces that change from cell to cell, so a wall of
forty cells is one mountainside and not forty stamps. **Cliff with bones** carries
the bones of what was buried in it, a bone half out of the stone and a chip of a
second one; **Cliff with fossils** carries the spiral of an ammonite and the print
of a leaf. The three are walls, like the cut stone, and they are the faces to paint
a cave, a quarry or the wall of an old mountain path with.

**Railing start**, **Railing middle** and **Railing end** are one row of a
balustrade, painted left to right: the first carries the post at its left, the
middle the rail and its balusters, the last the post that closes the row. A row is
start, middle as many times as it is long, end. A railing is drawn on a stone
floor of its own — a ground is one picture and cannot borrow the ground beneath
it — so it reads as a terrace rail, and it blocks the way like the wall it is.

Every ground is a floor: a wall or a roof painted with the brush is a wall or a
roof the hero cannot cross, which is what makes them useful as a barrier and
useless as scenery. A house seen from outside is a building, not paint (see
[6.3](#63-buildings)).

Grounds with the **animated** flag — grass, tall grass, flowers, water, lava,
embers and the cloud floor — switch between two frames; stone, asphalt, sidewalk and
buildings stand still.

A floor is a surface, not a lattice. No ground draws a line that leaves one cell
and carries on into the cell beside it: twenty of them together would draw the
grid of the map over the picture, which is the one thing a player sees before
anything else. A test paints six cells by six of every ground and fails when a
line of one colour runs two cells long. Walls, roofs, bridges and the plank floor
keep their courses on purpose: they are a face or a deck, not a floor, and their
courses are eight pixels apart, so they run on from cell to cell without ever
drawing the edge of a cell. The mountain is the
other way round — it keeps a pixel from every edge of its cell, because a cliff
that lines up with its neighbour is a wall of blocks and not a cliff.

The board of the grounds is written by `npm run screenshots` into
`screenshots/tiles.png`: every ground at eight times its size, a field of four by
four cells of each floor, and a room painted with the new ones. It is the picture
to judge a sixteen pixel drawing by.

### 6.2 Assets

Fifty-three assets, grouped by what they are:

| Group | Examples | What it does |
| --- | --- | --- |
| **Characters** | hero, farmer, mage, cat, cow, chicken, dog, sheep, pig, warden, trainer, nurse, doctor, seller, slime, moth, lizard, fish, bird, golem, robot, ghost, bat, spider, skeleton, eye | they walk and they talk |
| **Props** | sign, chest, crate, gem, crop, table, bed, chair, cabinet, TV, guitar | they stand still and give what they hold |
| **Vehicles** | horse, boat, scooter, e-bike | the action key climbs on |
| **Decorations** | tree, bush, rock, reef, lighthouse, fence, cone, window, fountain in stone or marble, statue in stone or gold | scenery, with a place they belong to |

A field over the shelves keeps what matches the word you type, people and
buildings together: `dog` leaves one button. Under it, **Last used** holds the
last four things you put down — a square needs twenty trees, and hunting for the
tree button every time is the slow way round.

Every person, and most props, already has something to say, so the first press of
Play works before you write a word. Plain furniture — table, chair, cabinet, TV —
says nothing until a line is written for it. Vehicles do not talk: the action key
mounts them.
Each decoration carries where it may be placed — on land, in the water, or on the
wall of a building — and placement refuses the wrong ground with a message
(`A fish belongs in the water.`). A window is the wall one: it fills the cell of
the wall it hangs on, frame and sill inside it, and it is never drawn over the roof
or over the row above. Nothing at all can be placed on a cell that already holds a
door: the way out stays a way out (`A door stands here. Pick another cell.`).

Assets with the **ANIMATED** flag (living things, vehicles, trees, bushes, the gem)
idle on two frames 0.6 s apart, with the legs going up and down; a rock or a
lighthouse does not animate.

### 6.3 Buildings

The building presets are a house, a shop, an inn, a tower and a cave. Pick one and
click where the door goes: the building is stamped with its roof and walls, its
inside is built as a scene of its own, and a door portal is placed on each side.
The inside arrives furnished for its trade: the house with windows, a cabinet with
a TV, a table and chairs; the shop with two cabinets and crates; the tower and the
cave with a gem, and the cave with a rock as well. The ghost
under the pointer is green when the building fits and red when something is in the
way.

### 6.4 Selecting and editing what is on the map

The tools are seven buttons — Brush, Fill, Zone, Erase, Select, Line, Pick — and
each one is a picture with its name on hover: **B**, **G**, **Z**, **E**, **M**,
**L** and **I** pick it from the keyboard. An eighth, Stamp, has no button of its
own, because a building is what arms it. A character is picked with
any of them: a click on it selects it. A portal is picked with the portal tool, a zone
with the zone tool. The card on the right shows the fields of what is selected, and
everything it holds is edited there — no second window for a line or a speed.

**Line** draws a straight stroke of the picked ground: press on a cell, drag, and
the line is painted while it is chosen — the ground of the row it drew a moment ago
is put back as the pointer turns, so what is left is the line the hand ends on, one
press and one undo step. It is the tool for a road, a wall of rock, a row of
railing and the rim of a pond, which the brush would draw a cell at a time.

**Pick** takes the ground of the cell under the pointer as the brush, and the
palette follows it: the stone of a road you like is one click away, and the next
press with the brush paints with it. It only reads the ground — a character
standing on the cell is not what it picks.

A selected character can be dragged to another cell. A portal can be selected and
removed. A zone is dragged out with the zone tool, and its card renames it, colours
it on the map and removes it. A building is placed with the stamp tool, and once
placed it is ordinary ground and a door.

A thing can also be carried straight to the map: drag a ground, a person, an
imported sprite or a building from the palette, and let it go on the cell. The map
outlines itself while the thing hangs over it, and the drop is exactly the press
it would have been: one ground painted, one person placed, one building stamped.
Picking a thing and then pressing the cell stays the ordinary way, and the only
way with a finger.

**Select** — the arrow, or the key **M** — takes a rectangle of the map instead of
one thing. Drag a corner to the opposite one, or press **Enter** on a cell and move
the cursor with the arrows, then **Enter** again: the rectangle is the block between
the two. Its card shows how many cells it holds and three buttons:

| Button | What it does |
| --- | --- |
| **Copy** (**Ctrl+C**) | keeps the ground, the people and the doors of the block |
| **Paste here** (**Ctrl+V**) | puts the copy down with the first cell of the block on the marked cell, new names for the people and the doors |
| **Delete** | empties the block: the ground back to grass, the people and the doors gone |

The hero is never part of a block: a copy of the player is not a copy of a thing.
What falls outside the map when a block is pasted at the edge is dropped, not
refused, and the program says how many cells it wrote.

### 6.5 Undo, with names

**Ctrl+Z** takes back the last change and **Ctrl+Shift+Z** puts it back. Every step
has a name — *Painted a stroke*, *Stamped a building*, *Pasted a block*, *Opened The
lazy village* — and the button in the header says which one it would take back when
the cursor rests on it.

A right click on the undo button lists the last ten steps from the newest down.
Choosing a row takes that step back and every step after it, in one go: it is the
fast way out of ten minutes of painting that went the wrong way. Steps that changed
nothing are not kept, so the list holds work and not clicks.

### 6.6 The edge of the map

The edge of the map is the edge of the picture. A person or a door left past it —
a scene made smaller after they were put down leaves them there — is not drawn in
the game and cannot be walked to: the game shows the edge of the map, not what is
beyond it. The desk still draws them, on the dark beside the map, because that is
where they are dragged back in; and a person cannot be dropped outside the map in
the first place.

## 7. Characters, vehicles and decorations

A character is one object with one card. The card is the same for a person, a
prop, a vehicle and a decoration: the fields that do not apply are not drawn,
because a field that does nothing is a lie.

### 7.1 The fields of a character

| Field | What it decides |
| --- | --- |
| **Name** | what the card, the errands and the story map call them; empty means the name of the sprite sheet, or of the kind |
| **Sprite** | the built-in drawing, an imported sheet, or a doll you shape here |
| **What they say** | what it says when the hero talks to it |
| **Where it can walk** | only on land, only in the water, wherever the world allows, or *it never moves* |
| **Walks about in** | the area of the map it strolls in, or *it stands where it was put* |
| **The hero can ride this** | the vehicle fields: speed, and whether it floats |
| **What it holds** | an item or a handful of coins, given once |
| **Appears when** | a gate on a flag or on an errand |
| **When the hero comes up to it** | a scene that plays once, the first time the action key is pressed on this one; after it, the talk |
| **Fight scene** | a battle scene starts instead of the dialogue |
| **Combat sprite** | the sheet the fight draws, when the chosen mechanic asks for one |
| **Write the conversation** | the branching dialogue; the button says *The conversation* once one exists |
| **How this one looks** | the doll (see [Dolls](#22-dolls-the-hero-the-player-makes)) |
| **Looks towards** | which of the four sides it faces: a person, an animal, a vehicle — and a chair |

**When the hero comes up to it** is the meeting a maker writes: a scene that plays
the first time the hero speaks to this person — the mage who was waiting for you,
the guard who explains the door — and never again. After it the card speaks for
itself: the lines, or the conversation, or the fight. The scene plays before the
fight too, because a scene that introduces a foe belongs before the noise. A save
remembers the meetings that have happened, and a person whose scene is taken off
the card goes back to being somebody to meet for the first time.

A name is worth giving to anybody an errand or a chapter names: a sentence of the
errand grammar finds a person by it, and the box of a dialogue shows it over the
words. A character left without one is called by the name of the sheet it wears, and
then by the name of its kind.

A world has one hero. The player is a single body wherever they walk, so placing
the hero in another scene moves them there instead of drawing a second one, and a
scene that does not list them still shows the same person walking in, with the
same look, the same walk and the same bag. It follows that no two people in a
world answer to the same name, in two different scenes either: an errand, the cast
of a cutscene and a save all name somebody without saying which scene they meant.

### 7.1.1 A person on a chair

A chair is the one piece of furniture with a facing, because somebody sits on it.
Its **Looks towards** is the way the person who sits in it looks, so the chair is
drawn in the four views: facing the room with its back to the wall, seen from
behind, and in profile with the backrest on one side (`art.ts` draws three of the
four and mirrors the last, like every other character).

Put somebody on a cell that already holds a chair and they sit down: the chair
decides which way they face, the legs are cut away at the seat — a chair with a
pair of standing legs in it is a person standing in a chair — and the body is
drawn after the chair, so the back of it is behind their shoulders. Nothing else
has to be done: it is the same press that places them, and moving them off the
chair stands them up again. Furniture does not sit on furniture, and a vehicle is
not a sitter.

### 7.2 Where a thing may walk

The rule belongs to the character, not to the world:

- **only on land**: water is a wall for it, whatever the water rule says;
- **only in the water**: dry ground is a wall — a fish, a raft, a frog;
- **wherever the world allows**: the default, the water rule decides;
- **it never moves**: a sign, a chest — furniture, not a character.

A horse does not swim in a world where people do, because the rule of the mount
is the one that walks while you are riding it. The checks point out a body
standing on ground it cannot walk on, and a hero whose own rule and the world's
water rule cannot both hold.

### 7.2.1 A neighbour that walks about

A card that may walk can also be given an area to walk in, and then the neighbour
strolls about inside it. The area is one of the ones already marked on the map:
the pen of a villager is a thing you draw, name and drag, not a number in a field.

The walk is the one of the villages we grew up in: one tile at a time, the same
way kept until something is in the way — a wall, a pond, another body, the edge
of the area — and then a turn, and on again. Nobody follows a path and nobody
runs after the hero, so a neighbour can never walk into a cut-scene it was not
part of. The step is about a second, the same for everybody: a village where each
person strolls at their own speed is a village of settings.

The checks say when a walker stands outside its own area, which is what happens
after the area is dragged away from it: the picture looks right and this one never
takes a step.

### 7.2.2 A person in another scene

A shopkeeper is sometimes wanted in the square and in the shop of the next town,
and a program that only offers *Duplicate* answers that with two people — two
conversations to keep in step, two cards, and a save that remembers the wrong one.

A right click on a person offers **Move to another scene…**: pick the scene, press
**Move them**, and it is the same person there, with the same name, the same talk,
the same sprite and the same errand. The scene they left no longer lists them, and
the move is one step of the undo history, so **Ctrl+Z** brings them back.

Two things are worth knowing. They land on the first free cell of the new scene,
near its hero when it has one, and the window follows them there with the card
open: drag them where they belong. And the **area they walked in** stays behind,
because an area belongs to the map it was drawn on — a number from the old scene
would point at whatever area of the new one happened to carry it. The card of the
new scene is where another area is given.

The hero is not carried this way: there is one body in the world, and where the
player starts is the business of a portal that walks them in.

### 7.3 Vehicles

The horse, the boat, the electric scooter and the courier e-bike are vehicles.
Face one and press the action key: a question asks whether you want to get on,
and a yes puts the hero on the mount.

- the hero stands on the mount's cell and is drawn on its back: one body, one
  picture, no second collider;
- the speed is a field of the character, and the field offers 1.5×, 2×, 3× and 4×
  a walking pace: the scooter and the e-bike arrive at 4×, which is why the list
  goes that far;
- the action key again gets you off where there is room: the mount keeps the cell
  and the hero steps to the first free neighbour, forward first. If there is no
  room, the game says so instead of putting you inside a wall;
- a mount that **floats** goes on water and nowhere else: the hull has to be over
  water, so a lake is a road and a meadow is a wall. Water rules have nothing to
  say while you are in it, and it cannot drown you. A boat standing on the grass
  cannot be boarded, and the checks point it out;
- a portal, a respawn and a dead end leave the mount behind: a door is a door for
  the hero on foot.

Any character can be given these fields, not only the four that come with the
program: import a 16 × 24 sheet and a cart, a bike, a camel or a raft is yours.

### 7.4 What a thing holds

A chest, a crate or a gem gives an item or a handful of coins, once. The card says
which, and after the gift the thing is only something to talk to.

**Comes back after (hours)** turns the same field into something that grows back.
The hours are hours of the world, so they run at the speed the project set in
*Time*: with a day of five minutes, six hours are seventy five seconds. A crop, a
berry bush or a mine that refills all work this way, and the field says nothing
about what is inside: the item is the author's business. While a plant has nothing
for the hero it falls back to its own lines, so the sentence *A turnip is growing
here* is what the player reads, and the test world uses exactly that.

### 7.5 Appears when

Every character can wait for a condition: a rock that is only there after the
errand starts, a crack in the wall that appears once you have the hammer, a pile
of leaves with something inside.

| The gate asks about | The tests |
| --- | --- |
| nothing | the thing is always on the map, which is the default |
| a flag | *is*, *is not*, *at least*, *at most* — for the three kinds of flag |
| an errand | not offered yet, started, ready to be closed, done |

Up to three tests, all of them or any one. While the gate is shut the thing is not
drawn, does not block the way, and there is nothing in front of the hero to talk
to: the four questions — is it drawn, does it stop me, can I use it, does it give
— are answered by the same gate.

A cutscene is the exception: while a scene plays, the scene decides what is on
screen, so a dream can show a door before it exists.

The editor draws a thing that is waiting faint, with a dotted cell, so a prop
nobody can see yet is still a prop you can find and edit.

### 7.6 Conversations

A list of lines is enough for a neighbour. A character who matters gets a
conversation, and every card has the button that opens it.

The name under the box is **the name of the person**: the one written in the
card of the character, or the name of the sheet they wear, and only when neither
exists the name of the kind of thing they are — a farmer, a cat, a chest. It is
the same name in a conversation, in a line, and in an errand: five people in a
piazza are five names, not five times "Farmer".

The action key works from any of the four sides of a thing that has something to
say: standing beside it and facing away from it is enough, so nobody has to walk
around a sign to read it. Only things that answer count — a person, a chest, a bed,
a prop with a line. A silent tree beside the hero does not stand between the hero
and the water.

The four corners count as well, and so does the cell of a **hat**: every drawing is
a tile and a half tall, so the head of a neighbour reaches into the cell above his
feet, and a hero standing beside that head is standing beside him. The order is
fixed — the cell in front, then the four sides, then the corners and the bodies —
so a thing in front always wins, and the key never picks at random between two
neighbours.

A conversation is a list of **nodes**. A node is what is said — two lines at most,
because the box holds two — and what can be answered under it: up to three
answers, each a card with four things.

| On the card | What it decides |
| --- | --- |
| **What the player answers** | what the player reads in the box |
| **Goes to** | the node it jumps to, or the end of the conversation |
| **Offered when** | a gate of up to three tests on the flags of the world |
| **What it changes** | up to three effects: a flag, an item given or taken, a quest, a scene, coins |

An answer marked **only once** disappears after it has been taken: that is how a
gift is given once and a question is asked once, without writing a condition.

A conversation with no nodes offers two buttons instead of an empty window — **Two
lines** and **A question, two answers**. They write the ordinary shape of a talk, so
the window opens with something in it to change rather than with a node to invent
from nothing.

In play the box reads the lines first, then the answers take the room under them;
the d-pad moves the cursor and the action key takes the answer. Whatever the
answer changes happens on the spot, before the next node is read, so a scene
opened by an answer plays before anybody says another word.

The checks watch the story too: a flag nobody reads, a flag nobody writes, a
number asked of a flag that holds yes or no, a node nobody jumps to. They are
warnings, not refusals — a flag written for a chapter you have not built yet is
not a mistake.

The shape of all of this inside the project file is in
[STORY-FORMAT.md](STORY-FORMAT.md).

## 8. Portals

A portal is a way from one cell of one scene to a cell of another scene. The
wizard asks for the way in, the way out, and everything between them; the map of
the scene of arrival is on screen, so the other side is always chosen by hand.

### 8.1 The kinds

Fourteen, and they are not all the same sort of thing:

| Kind | What it is |
| --- | --- |
| **Door** | a way in; the walk goes on straight away in the scene of arrival |
| **Stairs up**, **stairs down** | a way in, with a wipe that follows the direction |
| **Cave**, **tunnel** | a way in, with its own art and timing |
| **Elevator** | a way in, slower, with a fade |
| **Teleport circle** | a way in; the only kind that may land in the map it stands in |
| **Edge of the map** | a path into another scene: it leaves at the border and comes back in through the opposite border, at the same distance along it. It is drawn as an arrow and nothing else, so the ground shows through |
| **Train**, **ferry**, **bus**, **taxi** | transport only: you step in, the trip happens as a line on the black, you step out |
| **Ship** | a place as well as a way in: it opens into a scene of its own, with the cabins as doors inside it |
| **A door that does not open** | a door in a wall that leads nowhere and says why: it is asked for a few lines, and it reads one of them at each press, in order |

**A door in a wall.** A portal may stand on a cell the hero cannot walk on: the
mouth of a cave cut into a **Cliff face**, a gate in **Brown rock**, a door in the
side of a house. Those cells are solid, so the hero never stands on the portal —
walking into it is the whole gesture, and the trip starts on the bump. The same
rule has no second setting and no switch to find: a portal on open ground keeps
working the way it always did, by being stepped on, and a wall without a door on
it still stops the hero and says nothing.

**A door that does not open.** Every house on a map has a door, and most of them
are nobody's business. This kind is drawn as a door with a board nailed across it,
it stands in a wall like any other, and walking into it costs nothing: the hero
stays where he is and reads one line. Write two or three — *"Chiusa, nessuno in
casa"*, *"Casa occupata, meglio andare"*, *"Meglio non fingersi un carabiniere"* —
and the presses go through them one after the other. A door of this kind has no
arrival to choose and no scene to play; the wizard asks only for the lines.

The far end of such a door may stand in a wall too, which is how a cave mouth
leads to a cave mouth. Landing inside the rock would bury the hero, so the trip
ends on the first free cell beside it — the one in front of the door first, in the
direction the hero is meant to face — and the hero is never left inside a wall.

**A door that waits for something.** Any way out but a shut door has a gate:
*Opens when*, on its card, asks the same question a prop asks before it appears.
A door with nothing to check is open, which is what every door was before this
was written. A door with a gate is a gate that is data and not a fake solid
character standing in the way: while the condition is false the hero does not
travel, and the door says why.

The three things a gate can ask are the three the whole program asks — the story
advances by flags and errands, and a thing in the bag is what a door is usually
waiting for:

| What | Reads |
| --- | --- |
| **A flag** | is, is not, at least, at most — a switch, a count, a word |
| **An errand** | not offered yet, started, ready to be closed, done |
| **A thing in the bag** | how many of it the hero is carrying, by the same four comparisons |

A refusal is free and quiet: nothing is taken from the bag, nothing is set, no
ride is lost, no arrival scene plays, and the hero never leaves the cell they are
standing on. What it costs is a line: the same `lines` a shut door reads, one per
press in the order they were written, with *"It does not open."* standing in when
none were written. The card has the box for them — *What it says when it does not
open*.

An **edge** portal and a door in a wall refuse in exactly the same words, because
they are the same gate: a path between two areas is a way out like any other, and
an area that is joined to another one can wait for the story as well. A path that
refuses does not move the hero off the border, so nobody is stranded on the wrong
side of a scene.

**A place that writes on arrival.** The state of the world — a flag set, an errand
opened, a thing given or taken — used to need a scene with no words in it, played
by the door of arrival. A place can now carry an `onEnter` list of effects in the
file, and the game applies it the moment the hero arrives: once per entry, with a
fade and without one, and also when a new game begins in that place. A door stays
a door — it carries nothing, and the writing belongs to the place it opens onto.
The window does not paint this list: it is written in the file, and
*STORY-FORMAT.md* says how. It is the same `Effect` an answer offers, and the
checks count a flag written there as written.

The ship nests the way the S.S. Anne did: the gangway opens onto a **deck**, the
deck is a scene, and the cabins are doors inside that scene. The wizard builds the
deck when there is none — a 10 × 8 scene with a stone floor, a wall around it, a
door in its bottom wall back to the harbour, and room for a cabin — so the first
one takes a click and the rest is ordinary scene work.

### 8.2 The wizard

The window opens on the cell you clicked — the line at the top says *From 12,7 of
The village*, and the way in is that cell, since it is the one you chose. Then:

1. the **kind of way out**;
2. **where it comes out**: a small map of the scene of arrival, a click or three
   numbers, and the direction the hero faces;
3. **which scene**, for every kind but a path, which asks *Continues into* instead
   and works out the far border by itself;
4. an optional **transition** of its own, and an optional **scene on arrival**.

The card of a portal on the right says which scene it opens into and lets you
change it; the cell of arrival is then measured on that scene's map.

A portal does not fire twice in a row: after you land on one, it stays quiet until
you step off it, so two doors facing each other do not bounce you for ever.

### 8.3 A path between two scenes

An edge portal used to continue inside the same map, which put a road's other end
in the same field. It now continues into a scene, and the two ends are the two
opposite borders at the same distance along them: leave halfway down the right
side of a scene and you come in halfway down the left side of the next one,
facing inwards, whatever the two scenes' sizes are.

The wizard writes that end for you and offers the scenes of the project. If the
cell is a wall or a lake, the end slides along the same border to the nearest cell
the hero can stand on.

A path is not painted on the ground: the cell keeps the grass, the road or the
water it already had, and on top of it sits an arrow pointing off the map — up,
down, left or right, whichever border is nearest. So the same portal reads right
on sand and on grass, and there is no colour to choose and no direction to set:
put it down and the arrow already points the way out.

While the hero is a few pixels from an edge portal, a small blinking arrow shows
which border is a way out.

### 8.4 Transitions

A transition is set in two places: for the world, in *Rules*, and for a single
portal, whose own choice wins over the world's. A scene has none of its own. The
answers are: no transition, fade to black, fade to white, four wipes (from the
left, the right, the top, the bottom), and five shapes borrowed from video
editing: a pinwheel, a closing circle, a checkerboard, two barn doors and a set of
blinds. Fades and wipes thicken or grow; the five shapes keep a hard edge and
sweep across the screen the same way a cut does in an editor.

A fight opens on the closing circle, whatever the default of the world is, and
its song starts with the cut rather than when the battle screen has arrived.

## 9. Cutscenes

*Cutscenes* is the list of cutscenes. A cutscene is a list of steps played in
order, each with its own length in seconds.

| Step | What it does |
| --- | --- |
| **Say** | opens the dialogue box; the player reads at their own pace |
| **Appear** | brings a character in: fade, slide from a side, grow in place |
| **Disappear** | takes it out: fade, slide away, shrink |
| **Walk to** | walks a character to a cell, and it stays there |
| **Look** | turns a character towards a direction |
| **Play as** | makes somebody of the scene the body the player walks as, from this step on |
| **Joins you** | adds a character to the party, which walks behind the hero (see [below](#94-a-party-behind-the-hero)) |
| **Leaves you** | takes a character out of the party, standing where the line had them |
| **A sign over the head** | a sign above a character for a moment: surprise, a question, affection, or a silence |
| **A fight** | a battle against a character of the scene; the script waits, and goes on when it is over |
| **Wait** | does nothing, for a while |
| **Fade the screen** | to black or white, by any amount |
| **Shake the screen** | moves the world about |
| **Move the camera** | borrows the camera, to show something else |
| **A card of words** | a line of text, big and centred, fading in and out on its own length |
| **A picture** | a PNG of the project, filling the frame (see [below](#93-pictures)) |
| **Change the music** | changes the song from this step on |
| **Change the story** | writes what an answer writes: a flag, a thing given or taken, an errand moved on, the purse, another scene |

**A fight** is the middle of the trade: a mage who challenges the hero, a foe that
turns up in a scene of its own. The step names *Who*, and the battle that follows
is the one the foe's card already describes — the scene it fights in, the style of
the world, its hit points. When the battle is over the script carries on with the
next step, won or lost. The battle scene of the foe does not play afterwards: in a
script, what happens next is written in the script, and two endings arguing over
the same picture is one too many. A foe that cannot fight — no battle scene in its
card, or a world whose style of combat the game does not play — costs the step
nothing: the scene walks past it, as if it were a wait of no length.

**Play as** changes who the player is. It names somebody standing in the scene,
and from that step on the player walks as them: the body is taken where it stands,
with its cell and its facing, and from there the drawing is that body's doll or
sheet, the name under the box is its name, and the walk obeys the rule written on
its card — a body of dry land stops at the water even in a world where the hero
swims. Riding is dropped, because a saddle is not a body: whoever was under the
player stays where they were. It is the step that lets a chapter hand the player
another person, the way the games of the trade change the hero between chapters.

The body the player left is still a person of the scene and stays where it stood:
**Disappear** it if the story says they went, or let it stand there and be somebody
else. Somebody who is not in the scene changes nothing and says nothing — a script
is read as it is, never refused — and a name that no scene of the world has is
dropped from the file when the game is read. The body travels in the save, so a
chapter is not undone by closing the window, and a save written before this step
existed brings back the hero the world drew.

A sign over a head is the short way to say what a line would take a paragraph to
say: **Surprise** (`!`), **A question** (`?`), **Affection** (a heart) and **A
silence** (three dots). The step names *Who* wears it and how many seconds it
stays; the bubble rises a couple of pixels while it shows, and fades at the end.
It is the sign the games of this trade put over a head when the monster notices
the hero, and it needs no picture of its own: it is drawn by the program.

**Change the story** is how a scene writes the story: it carries one of the same
effects an answer carries — a flag set, counted or cleared, a thing given or taken,
an errand offered, moved on or finished, the purse, another scene — and it is read
by the same code, so a scene and a conversation can never disagree about what a
write means. It is what makes "the scene showed the bridge, and now she is there"
expressible without a question and an answer in between.

A cutscene never rewrites the world: what it makes appear, disappear or grow is
put back when it ends. A walk is the exception, because a walk is meant to change
where someone is. The music comes back with it: a cutscene borrows the tune, and
when it ends the place the player is standing in plays its own song again — a place
with no song of its own gets back the one that was playing before the cutscene, and
a place that asked for silence stays silent. A battle is the case that shows it: the
battle music belongs to the engagement, and the room is itself again afterwards.

Steps can be grouped and folded, and copied from one cutscene to another.

### 9.1 The recipes

A scene does not have to be written a step at a time. Under the list of its
steps there is a **recipe**: two fields, everything else pre-filled, and a press
that writes the steps into the scene. What it writes are ordinary steps from
that moment — change them, move them, throw them away.

| Recipe | The two fields | What it writes |
| --- | --- | --- |
| **Fight** | who, the words | a line, the battle against that person, and a word after it |
| **Encounter** | who, the sign | the sign over a head, a line, and the battle |
| **Conversation** | who, the words | the person, the hero, and the person again |
| **Arrival** | the words, who | a card of words, and somebody walking in |
| **Gift** | who, the words | the words of the gift, and a heart over the head |

The words left empty are the words of the recipe, so a scene can be made in two
presses and written afterwards. On the card of a character that can fight, **Make
the fight** does the whole thing: it writes the fight recipe for that person and
gives the scene to them as the scene of a first meeting — the hero comes up, the
words are said, the battle happens (see [the fields of a
character](#71-the-fields-of-a-character)).

### 9.2 Kinds of cutscene

A cutscene has a kind, and the window says which:

| Kind | When it plays |
| --- | --- |
| **A story beat** | when a portal, an answer or an errand asks for it |
| **A fight** | when a fight starts |
| **Opening** | before the menu, on a new game |

The same three are written as *story*, *battle* and *title* in the project file.

### 9.3 Pictures

A cutscene can be made of pictures: PNG files of any size, imported from the disk
and carried inside the project as data, so the exported game is still one file.

- a world holds up to a hundred and twenty pictures; the import measures the file
  from its own bytes, so nothing has to be typed;
- a step of the kind **A picture** browses them, with the name and the size of
  each, and chooses how it fills the frame: *fit inside* (the whole picture,
  centred, black around it), *fill the frame* (cropping the edges) or *stretch*;
- the drawing is nearest-neighbour: a one-pixel line stays one pixel at every
  size, which is what a black and white logo wants;
- the card fades in and out on its own length, exactly like a card of words.

A picture is capped at 4096 pixels a side and a few megabytes, so a runaway file
cannot end up in every autosave.

### 9.4 A party behind the hero

A story can give the hero company. Two steps do it: **Joins you** and **Leaves
you**, with a *Who* and nothing else.

- the person who joins walks behind the hero from that step on. They stop being a
  body of the scene: they are not drawn where they stood, they do not block the
  way, and the action key does not talk to them;
- the person who leaves is put back in the scene, standing in the cell the line
  had them in;
- a step that names somebody the world does not have is dropped when the file is
  read, as a step that names a flag nobody wrote is.

The line is a tail, one cell behind the other: each follower steps into the cell
the one in front of it has just left, one cell per beat, and the beat is the cell
of the hero. So a corner is turned on the corner cell, the way the body of a snake
turns it, and a follower is only ever where the hero has just been — which is why
nobody in the line can end up inside a wall, and why nobody in it ever blocks the
hero or is drawn on top of it. When the hero doubles back over its own tail, the
row is put back together behind the hero rather than standing on it.

The party is written in the save, so a chapter that handed you three people hands
them back when the game is loaded. Where they were standing at that moment is not
written: a loaded game puts the line in a row behind the hero, on the first cells
behind them that a body may stand on.

A follower is drawn from its own card, like anybody else: its own doll or sprite
sheet, its own facing, its own walk, sorted with the rest of the scene and under
the boxes. What it does not do is act: it follows the cells of the hero, so a
party of riders, of swimmers, or of people in the middle of a scene of their own is
not something this step knows about.

## 10. Quests

*Quests* lists the errands of the world with their three speeches, editable in
place. A world holds two hundred of them, two hundred and forty conversations,
four hundred scenes, a hundred and twenty-eight flags, sixty-four plots and two
hundred and forty pictures: numbers chosen for a story told one chapter at a time
— a hundred and forty-nine chapters, each its own scene — not for a meadow with
three errands. A file that asks for more keeps the first of each and lets the
rest go, as it always did. A new one is made in two ways, and both of them end with the same errand.

**In one line.** The top of the tab is a list and a field that together read one
sentence as it is typed: the list is the verb, the field is everything after it.

```
Bring    |  3 mushrooms to Nonna -> 10 coins
```

The list is the kind — *Bring*, *Find*, *Talk to*, *Beat*, *Reach* — and it writes
the first word for you. The field is the rest: how many, what, and to whom, then
the arrow and what the hero walks away with, some coins or an item. The line under
them says what the sentence means before Enter makes it, and every word it could
not place is said in plain words: an item this world does not have, a person who
does not live here, two people with the same name, money turned off. Nothing is
guessed.

What you write wins over what you pick: a field that already opens with a verb is
read as it stands and the list is left alone, so a finished sentence pasted from
somewhere else makes the errand all the same. That is also how the same errand in
Italian is read: *porta*, *raccogli*, *parla con*, *uccidi*, with *a* or *al*
before the person. That is a tolerance of the parser, not a second way of working:
every window says *bring*.

**In the panel.** `+ New quest` opens one screen: the five archetypes are buttons
at the top, who gives it and what it is about are the two answers it waits for,
and the name, the three speeches and the reward arrive already written. Change
what you want; a speech you have typed in is never overwritten.

The shortest way of all: right-click a person on the map and choose *Give them an
errand*, and the panel opens already knowing who asks.

### 10.1 The kinds

| Kind | What finishes it |
| --- | --- |
| **Talk to somebody** | a word with a chosen character |
| **Bring something to somebody** | a number of an item in the bag, handed over at the end — it leaves the bag |
| **Find something** | the thing is in the bag; no errand and no handing back |
| **Reach a place** | walking onto a chosen cell of a chosen scene |
| **Beat somebody** | the fight is over: their battle scene has played out, or they fell in the open |

### 10.2 The three speeches

Three lines are the whole dialogue, and the game picks the right one:

- **when they ask** — the offer, and the errand starts;
- **while you are at it** — the reminder;
- **when you bring it back** — the thanks, the reward, and the errand closes.

A giver with a finished errand goes back to its ordinary lines, so nothing is ever
locked.

The reward is an item, a handful of coins, or a simple thank you. If the bag is
full the reward waits and the errand stays open, with a notice saying why; the
things a *Bring something* errand asked for are spent all the same, since they were
handed over.

*Reach a place* asks for a scene and a cell of it: the same cell of another map
finishes nothing. An errand written before the scene was a field names none, and is
finished by that cell in whichever scene the player is in, as it always was — the
checks say so, and choosing a scene is one click.

The checks say when an errand cannot be finished — nothing in the world gives the
thing it asks for — when it has nothing to say, when two errands start from the
same person, and when a fight is asked of somebody who is neither a battle scene
nor a fighter. They also say when an errand names a person or a thing that is not
there any more, which is what a file written elsewhere can bring in, when a reward
is something the world no longer has, and when a walk names a scene or a cell that
is not there.

Two of those lines carry a button, where there is one way to mend them and nothing
is lost. An errand with no dialogue gets *Fix it*, which writes the three speeches
it would have been made with; a tree or a bush painted where a house stands gets
back the wall or the roof of that cell. Nothing else has a button, because
everything else is a choice and not a repair.

Whether an errand is sound — its shape, its giver, the people and things it
names — is asked of one function, `validateQuest`, and it is the same answer
wherever the errand came from: the panel, the one line, the checks window, and a
quest read from a file of somebody else's making.

## 11. Flags and the story map

### 11.1 Flags

Flags are what the game remembers: a door that was opened, a purse that was
filled, a name that was learned. They live in *Rules → Story*, and they come in
three kinds — yes or no, a number, a word.

A test asks whether a flag *is*, *is not*, *is at least* or *is at most* a value;
a gate with three tests can require all of them or just one. An empty gate is an
open gate, so a conversation written before the flags existed keeps working.

The workshop makes two hundred and fifty-six flags, and the button that adds one
stops there. A file that arrives with more keeps all of them — none is dropped on
the way in — and *Checks* says out loud how many there are over the ceiling, so a
story never loses a flag and never finds out too late.

### 11.2 The story map

*Story* draws the world as cards with arrows between them: people, what they say,
what the world remembers, the errands and the scenes.

| Arrow | Means |
| --- | --- |
| solid | the story goes on: this answer leads to that card |
| dashed mint | this card writes something: a flag, an errand, a scene |
| dotted amber | this card asks about something another card wrote |

Pick a card and the panel says what it changes and **who reads it** — every node
whose gate depends on what this one wrote — with a button that opens the window
where that card is written.

**Chapters** are the plot lines, and the map's own outline of the story. A chapter
is a name, a colour, the place it happens in, the sentence it asks and the people
that sentence names — and all of it is written in one line, in the panel of the
map:

```
The old key @ The farm: bring 3 mushrooms to Nonna
```

The name is what comes before the `@`, the place is what comes after it, what the
chapter asks is what comes after the `:`. The place has to be one of this world's.
The pane under the line says what the line means before anything is written — the
chapter number, the place it found, the people it names, the gate it opens with and
the gate it unlocks — and the four things the checks would say about it. *Make it*
writes the chapter.

The name is the key of the line: a name this world already has is that chapter
written again, in its own place in the story and its own colour, while a new name
adds a chapter at the end. The order of the list is the order of the story, so a
chapter opens when the one before it ends and there is no second field to keep in
step.

When the goal opens with the verb of an errand — *bring*, *find*, *talk to*,
*beat* — the line can make the errand too: **Make it and the errand (2)** writes
both, and the errand wears the colour of its chapter. A goal that names an errand
this world already has ends on that one, and no second errand is made. An errand
made from a chapter is a delivery, because a line that says who receives what has
said who asks for it; anything else is written in the errands window, where the
giver is a field.

Everything above is optional, so a file written before chapters existed opens as
the threads it had: a name and a colour, and nothing said about where or what.
Whether a chapter is sound is asked in one place, `validateChapter`, and the answer
is four lines: two chapters with the same name (*error*), a chapter that asks
something but happens nowhere, a chapter that happens somewhere but asks nothing,
and a chapter that ends on an errand belonging to a chapter further on.

The field in the bar, **Find a word in the words**, searches every line of the world
at once: what people say, and what is said in the nodes of every conversation. The
panel on the right lists where the word is written — who says it, and the line — and
a click on a line opens the window where it is written, on the scene or in the
conversation. Two letters are enough; the search is not a filter of the picture, so
the map stays where it is.

Two filters help in a grown story: **only what changes something** hides the cards
where nothing happens, and the chips in the bar show or hide a whole chapter or a
whole kind of card. **Show what a player could still reach** gives a flag a pretend
value — *Pretend these flags hold* — and fades every card a player could no longer
reach.

The same story always gives the same picture: the layout has no randomness, which
is what makes it testable. The picture is SVG, so every card can be reached with
the keyboard, the wheel zooms, and *Fit the picture* brings the whole story back
into view.

### 11.3 A scene that changes its ground

A town is one scene: one list of people, one set of doors, one map. What the story
changes is the ground under all of it. A scene can carry other grounds — a list of
overrides in the project file, `groundOverrides` — and each one is the ground of
the day while its own condition holds:

```json
"groundOverrides": [
  {
    "when": { "mode": "all", "tests": [{ "kind": "flag", "flagId": "bruciata", "op": "is", "value": true }] },
    "ground": [0, 0, 6, 0]
  }
]
```

`when` is the same `Condition` every other gate in the program uses — the one of a
door, an answer, a prop that appears or a chapter — so there is no second way to ask
the story a question. `ground` is the terrain cell by cell, row by row, the way the
map itself is written (the four numbers above are a two by two map: grass, grass, a
wall, grass). A cell it does not name keeps the ground painted underneath, which is
why a scene can grow by ten columns without losing the chapter that changed it.

The list is read in order and the **last** override whose condition holds wins, so a
small exception can be laid over a big chapter: the ruined town, and the one square
the masons have already rebuilt. With no override, or with none holding, the scene
is exactly the map it is painted on — every world written before this existed is
read as it always was.

The ground is one ground for everything: the hero walks on it, the doors land on
it, the wild grass of it decides what fights, a trainer's line of sight is stopped
by its walls, and the picture draws it. A chapter that builds a wall builds it in
both, because all of them read a cell through `placeMap`. What does not move is the
desk: the editor goes on painting the ground it is painting, so a maker choosing a
colour always sees the colour.

The overrides are gates like any other: a flag that only a ground override reads is
a flag somebody reads, and a ground waiting for a flag the world does not have is
dropped when the file is read, the way a door waiting for it is.

## 12. The opening, the menu and saves

### 12.1 The opening

A game can begin before the world does. *Rules → Opening* holds a **menu** with
*new game* and *continue*, an optional **introduction** scene played when a new
game starts, and one button — *Make the opening scene* — that writes a scene of
kind **Opening**. That scene is a cutscene like the others, played before the menu
appears: it is where the logos go, as cards of words or pictures.

### 12.2 The menu of the game

In play, **M** (or Start on a controller) opens the menu: bag, journal, *Save
game*, *Load a game*, back to the game. Its look is a project setting: a panel on
the side, the way a handheld opened a box in the corner, or the whole screen.

### 12.3 Saves

Two layers, answering two different questions.

**Where was I?** The game writes one save by itself every time the hero lands
somewhere new — after a portal, a door, a stair — and every time the page is left
or hidden. *Continue* puts the hero back there with its hearts, its bag, its
coins, the hour of the world and the chests it has already emptied. *New game*
forgets all of it and plays the introduction.

**Let me keep this one.** *Save game* asks which of **three slots** to write, and
says the hour of the world and the day it was written next to each. *Load a game*
reads one back into the running game — a mistake at the end of a dungeon is not a
reason to lose the evening. The title menu also offers *Load a save*, but only
when a slot has something in it.

The automatic save is never touched by the slots, so *Continue* keeps working
whatever the player does with them.

A save keeps the place, the position, the bag, the coins, the flags, the errands
taken on and the chests already emptied. With farming on it also keeps the day,
the energy, the crops in the ground with how far along they are, the cells turned
to soil, and the bed the hero calls home.

### 12.4 Save files

A save can leave the browser: *Write a save file…* downloads a JSON named after
the game and the moment (`harbour-town-20240506-090705.json`), and *Read a save
file…* puts one back. That is the backup, the way to move a game to another
machine, and the way to keep a run worth remembering.

The save lives in the storage of the browser, under the name of the game, so the
exported file keeps working when it is opened again tomorrow on the same machine.
When the browser refuses to keep anything — a private window, a locked-down phone
— the game keeps the save in memory for the session instead of showing an error.
Nothing is uploaded and nothing is shared.

## 13. Time, light and the journal

*Rules → Time* chooses how the world keeps the hour:

- **No clock**: always day, nothing changes. The default.
- **The clock of the machine**: the world follows the computer it runs on.
- **The game's own clock**: a whole day lasts the seconds you say (ten minutes by
  default, under *More numbers*), day and night in one sitting.

The hours are the ones the old cartridges used: **morning from 4 to 10, day until
18, night for the rest**. The same tab chooses the hour a new game starts at and
whether the light changes with the hour: night is a dark wash, morning a warm one,
and it stops well before the map becomes unreadable. The interface of the program
is never tinted; only the game is.

The **journal** is off by default. When it is on, **J** opens a page over the game:
the errands taken on and waiting to be closed come first, then the ones behind,
each with its state in one word. What has not been offered yet is not the player's
business. It is a list of what you promised, with no compass and no markers.

After the errands come the **pages of the book**, if the world has any: a page is
there when its gate holds, and the list keeps the order the file writes. **Enter**
opens the page under the cursor; the arrows — or Enter — turn its text a page at a
time, **Esc** goes back to the list and **J** closes the journal. A passage longer
than the box is read a page at a time and never runs behind the strip at the top
or past the footer: it has the same ceiling, and the same pagination, as a long
dialogue. Where the file writes a page is in *STORY-FORMAT.md*; the window shows
how many pages a world carries, under *Rules → Time*.

The **badge** is a second permission, off by default: when it is on and the
journal has an entry nobody has read, a small **book with a gold star** appears at
the right end of the strip at the top, never over the hearts. Opening the journal
marks what it shows as read, so the star goes away and does not come back for an
entry already read; a page whose gate opens later brings it back. It is never the
way the story is delivered — the text is in the journal, the badge only says that
there is something to read. A world with the badge on has the strip even when its
rules show no hearts, so the world does not move when the star comes and goes.

When the story has chapters, the page also says which chapter is open — *Chapter 2:
The old key* — under the title. A chapter is open when the ones before it have
ended, and a chapter ends on what its gate asks: an errand, a flag. A thread that
asks nothing ends at once, and the chapter after it is open from the first minute.

The hour travels in the save when the game keeps it itself; with the clock of the
machine a save means *now*.

### 13.1 The album of the characters

The **album** is the other page of the same book: a card for each person the
story has introduced, the way the games of the trade keep a dossier of everybody
they meet. **C** opens it over the game, and **C** or **Esc** closes it. The
arrows — or `A` and `D` — turn from one card to the next: one card fills the
window, because a card is read and not scanned.

A card is a portrait on the left and the words on the right:

- the **name** of the person, as the box says it — their own, then the name of
  their sheet, and only then the kind of thing they are;
- the **note**: who they are, on two lines at most. What does not fit is cut,
  because the card is a frame and the words may not leave it;
- the **notes** the story has unlocked so far, one under the other.

Somebody is in the album once the hero has **met** them, and not before: talking
to them, a scene that makes them **appear**, or simply walking up to them — the
cells the action key already reaches are the cells of a meeting. The cards keep
the order the meetings happened, and the people still to meet come after them as
a grey **question mark** with `???` for a name: the book says how many are still
to be introduced, and says nothing about who they are. The hero is not in it —
they are the one reading.

It opens in the world and nowhere else: not during a scene, not under a fight,
not on top of the bag or the journal. It travels in the save, in the order it was
written, so the album a game closed with is the album it opens with.

Who a person is, what the story will say about them, and the face of the card are
written on their character, in the file — the window for them is still to come:

```json
{
  "id": "nonna",
  "kind": "mage",
  "name": "Nonna",
  "note": "She keeps the key, and never says where.",
  "notes": [
    {
      "text": "She lent the old key.",
      "when": { "mode": "all", "tests": [
        { "kind": "flag", "flagId": "f-key", "op": "is", "value": true } ] }
    },
    {
      "text": "She never came back.",
      "when": { "mode": "all", "tests": [
        { "kind": "flag", "flagId": "f-end", "op": "is", "value": true } ] }
    }
  ],
  "portraitPictureId": "g1"
}
```

`note` is two lines at most; `notes` is eight at most, and each one is behind a
gate of the usual shape — a flag, an errand — so the line appears the moment the
gate opens. A note whose gate names something this world no longer has is dropped
by the file reader: the tests that are gone would leave a gate that is always
open, and a line written to wait for chapter nine would be there on the first
morning.

`portraitPictureId` names one of the **pictures** of the world (§23): the card
draws it in whole pixels, without smoothing, 48 to 64 pixels a side — the half
bust of a portable, the shape a portrait of the trade has. Without it the card
draws the person big, from their doll or their sheet, which is what a world that
never heard of portraits gets by itself.

The name and every unlocked line **wrap** inside the card, two lines each: a
long name is not cut in the middle of a word, and a sentence keeps its end.

`albumId` is who that person *is*, when the same one stands in twenty chapters
with an id of their own in each: two bodies that name the same `albumId` are one
card, with one face, one note and one set of pages. Without it the card is the
body's own, which is what a world where everybody stands in one place wants.

`inAlbum` decides whether that person is in the book at all. A village of a
thousand people is not a book of a thousand pages: a crowd that only walks by is
written `"inAlbum": false` and the number at the foot of the album counts the
people it is about, not everybody who happens to stand in a field. Absent means
in, so a world written before this field keeps the book it had.

## 14. The farm

*Rules → Farm*. Farming is off in every new project: a world without it has no
days, no seasons and no energy. Turning it on gives the game four things at once:
a calendar, a field, a set of tools and a bed. Each of them has its own switch, so
a world can take the calendar and leave the energy, or keep the field and turn the
seasons off.

The switches are:

| Rule | On | Off |
| --- | --- | --- |
| **Farming** | soil, crops, tools, days | nothing of the farm exists |
| **The year has seasons** | spring, summer, autumn, winter, each with its own greens | one endless spring, and the calendar counts plain days |
| **A crop needs water to grow** | one watering a day, or the crop waits | every morning feeds it |
| **Energy of a full day** | work costs energy, and zero faints | zero, and work costs nothing |
| **A bed ends the day** | sleeping ends the day, and the bed becomes home | a bed is furniture like the rest |
| **Midnight ends the day** | a new day at 00:00, with half the energy | the hours pass and the calendar stays |

A template that needs the farm — Cozy Farm — arrives with all of them on. Nothing
else in the program turns them on by itself.

### 14.1 The calendar

- **Days in a season**: from 1 to 28, ten by default, under *More numbers*. Four
  seasons in turn — spring, summer, autumn, winter — and then the year starts
  again.
- **The season a new game starts in**.

The lawn and the leaves take the colours of the season: summer is a deeper green,
autumn turns yellow, winter is grey. Water, rock, roofs, fences and people keep
their own colours. There is no snow and no second map: it is the same scene in
another month.

While farming is on, the menu of the game shows the date above the list, in two
short lines: `Autumn 3` and `Energy 24/30`. With the seasons off it says
`Day 12` instead, because there is no month to name.

### 14.2 The field

Soil is one of the grounds of the palette, so a field is painted like any other
part of the map. While playing, a hoe turns one cell of grass into soil at a
time, in the cell the hero is facing.

A crop has three states: a sprout, a grown plant, and the fruit on it. The seed
says what it grows into and how many days that takes. A crop advances on the
morning after a day it was watered; a day without water is a day lost, not a dead
plant.

Picking puts one item in the bag and leaves the soil bare, ready for the next
seed. When the bag is full the crop waits where it is.

### 14.3 The tools are items

A tool is an ordinary item with a job, set in the *Bag* window:

| Job | What it does |
| --- | --- |
| **Nothing to do with a field** | an ordinary item |
| **A seed: plant it in tilled soil** | plants what it grows into, in the days you set |
| **A watering can: it waters a crop** | waters the crop in front of the hero |
| **A hoe: it turns grass into soil** | tills the cell in front of the hero |
| **Feed: an animal eats it and gives its own thing the next day** | one armful for a cow or a chicken |

The action key does the right thing with what the bag holds, wherever the item
sits in the pockets: on grass a hoe tills, on soil a seed plants, on a crop a can
waters, and a ripe crop is picked. There is no tool to select and no key to
remember.

A seed also names **what it grows into** and how many days that takes. The item
that grows out of it carries **what the market pays**, in coins: a figure kept for
the shop a game may add later, since the maker itself has no counter. A seed with
nothing to grow into is planted and lost, and the checks say so.

### 14.4 The animals

A cow and a chicken are two characters of the palette, and **Animals** in *Rules →
Farm* decides whether they are part of the world or part of the scenery. It is
held off while Farming is off: an animal eats and gives by the farm day.

The action key works in this order:

- **It gives what the animal has to give**, if the animal ate the day before and
  has not given today: milk from the cow, an egg from the hen. What it gives is
  the *What it holds* field of its card, the same field a chest uses.
- **It feeds the animal**, if the bag holds an item with the **Feed** job: one
  item is taken and the animal has eaten for the day.
- **Fed today, it has nothing to give**: it says so, and the day goes on. An
  animal with no feed in the bag says that instead.

Feed every morning and the animal gives every morning; a day without feed is a
day without milk or eggs. Two checks look after this: an animal with nothing to
eat anywhere, and feed with no animal to eat it.

### 14.5 Friends

Every person of the palette can become a friend, while **Friends** in *Rules →
Farm* is on. A conversation a day raises the bond by one, up to ten; at five the
hero is told that they are friends, and the menu shows how many there are. There
are no gifts to buy and no birthdays to remember: one word a day.

A friendship is counted in mornings, so it needs a day that turns over: the farm,
or a clock of its own. With neither, the switch is held off.

### 14.6 Energy and the night

- **Energy of a full day**: 30 by default, up to 100. Zero turns energy off and
  work costs nothing; the three costs are hidden while it is zero.
- **The cost of turning the soil, watering and picking**: 0 to 10 each. Walking
  and reading are free.
- At zero energy the hero faints: the screen fades, the day ends, and the hero
  wakes where they fell, or at home once a bed has been slept in, with a full day
  in front of them.

A night ends in two ways:

- **A bed** — a character of kind *bed* placed on the map. The hero sleeps and the
  floor beside the bed becomes home for the following mornings.
- **Midnight**, when the clock is on: the day turns where the hero stands, and
  half of the energy comes back.

One of the two is always left standing, because a day that never ends is a field
that never grows. With the clock off the bed is held on; with the bed off,
midnight is held on and the clock cannot be turned off. Section 20.5 has the
whole list.

Both write the save, and both carry every crop one morning forward.

### 14.7 What the checks say

The checks catch the farms that cannot work: a seed that grows into nothing, a
bag where no item has a job, a farm with no bed anywhere, an animal with nothing
to eat, and feed that no animal eats. They are listed in
*Rules → Checks*, with everything else.

## 15. Combat

*Rules → Combat* chooses how a world fights, or that it does not fight at all.
Six mechanics, each one shipped by a Game Boy or Game Boy Color game, named with
the game and the year so you can play it before choosing.

| Mechanic | The game it comes from | In one line | Playable today |
| --- | --- | --- | --- |
| **No fighting at all** | — | walking, reading, looking around | nothing to play |
| **Turns, types and status** | Pokémon Red / Blue (GB, 1998) | one against one, four moves with PP, seven types, stages and status; won, lost or fled | yes |
| **Action on the map, a blade and a shield** | The Legend of Zelda: Link's Awakening (GB, 1993) | the action key swings, standing still shields | yes |
| **Days, stamina and no enemies** | Harvest Moon GBC 2 (GBC, 1999) | the clock, the fatigue and the field are the challenge | yes |
| **Nine slots on a grid** | Lufia: The Legend Returns (GBC, 2001) | nine fighters, the row decides who strikes, elements combine | described |
| **One shared time bar** | Grandia: Parallel Trippers (GBC, 2000) | everyone walks one bar, a timed hit cancels a move | described |
| **A cursor, one press** | Resident Evil Gaiden (GBC, 2001) | a bar slides over the foe, and the middle of it hits hardest | yes |

The mechanics marked *described* are explained in the window and marked as not
playable, so nobody builds a game around a fight that does nothing. A project
written with a mechanic that is no longer offered opens on the nearest one that
is, and nothing else moves.

### 15.1 The turn battle, generation one

The turn-based mechanic plays the battle pipeline of the first generation, scaled
to a short chapter: seven types (normal, fire, water, grass, electric, rock,
flying) with no immunity, so a fight can never stall on a matchup; four moves
with PP each, and Struggle when all four are dry; stat stages from −6 to +6;
burn, poison, paralysis and sleep; and one seeded random, stored in the battle,
so a fight replays identically. All the arithmetic is integer, as the cartridge
of 1998 did it. There is no ball: a fight is won, lost or fled.

None of this arithmetic is invented here. It is the cartridge's, rebuilt from its
documented behaviour and read against [PokeVerse](https://github.com/KishoreMuruganantham/PokeVerse-The-Complete-Open-Source-Pokemon-Development-Kit),
an open-source kit of the same generation. Nothing of that kit is in this program —
not a line of its code, not one of its creatures, not one of its names: what was
taken is the shape of the rules, and `CREDITS.md` says so.

The moves, the fighters and the encounters are data, not code. The program
defaults are the three encounters of the design (a Stray at 6, a Heron at 10, a
Keeper at 12, against the hero at 8, 10 and 12), and every kind of character
fights the gentle first one unless the project says otherwise. One of the
default fighters is an easter egg — Grisbino, the cat of the first game made
with this program — which a maker may use in their own data or ignore: no
default encounter ever plays as him. A project carries its own data in
`combat.gen1` of the project file: `moves`, `fighters` and `encounters`, merged
over the defaults by key, and `foes`, which names the encounter a character
fights. The key `wild` is the one exception to the rule of ids and kinds: it
names the encounter a wild beast of a table is played as. The editor draws the
encounter tables and nothing else of this; the rest is written in the file, and a
file without it plays the defaults.

The keys of `foes` are character ids or character kinds, and both work: the id
of the card is tried first, so `"foes": { "c04-bris": "f3", "farmer": "f1" }`
makes the farmer called `c04-bris` fight the third encounter while every other
farmer fights the first. A game scales chapter by chapter this way — name the
ids of one chapter's foes for the harder lines, and leave the kind key for
everybody else. A wild beast has no card, so only the kind key reaches it.

### 15.2 What the window does when you choose one

The tab names the game, draws the mechanic in a small screen that moves while you
watch it, lists the loop in the order it happens, what it needs and which art it
wants. For the mechanics played in a scene it also offers *Make the battle
scene*: a real scene of kind **Battle**, whose steps already fit that family of
mechanic, to be edited step by step like any other.

### 15.3 Wild encounters

With the turn-based mechanic also on: a chance per step, in percent, and the beasts
that can appear. Stepping onto a tall grass cell rolls the dice, and a wild beast
that is not on the map fights you. Winning removes nothing from the world, and the
battle scene plays afterwards. The checks warn when encounters are set but no
scene has tall grass, or the chosen mechanic cannot play them.

That is the flat rule, and it is what a world written before encounter tables keeps
playing: one list of kinds, one chance, one level per kind, drawn uniformly. A world
with a table plays the table instead, on the ground the table names.

#### The table: ten slots, 256 bytes, one rate

A table belongs to one place and one ground: tall grass, the cave floor, the water,
the sand or the flowers. A table with `"placeId": null` is the one every place
without a table of its own plays, so a whole game can be ruled with one table and a
route can have its own.

Each slot is a beast of the fight data (`combat.gen1.fighters`), a band of levels
and a weight in 256ths. The weights add up to 256, because the game draws one random
byte and walks the slots with it, exactly as the cartridge did: the first slot takes
the low bytes, and the last takes the few that are left. The ten shares of a route
are 51, 51, 39, 25, 25, 25, 13, 13, 11 and 3 — the common beast about one step in
five, the rarest one in eighty — and a beast written in two slots comes out twice as
often. The rate is a byte of its own: 25 is about one step in ten, 256 fights on
every step, 0 keeps that ground quiet on purpose.

```json
"combat": {
  "kind": "turn-types",
  "encounters": {
    "chance": 0,
    "foes": [],
    "tables": [
      {
        "placeId": "p2",
        "terrain": "tall-grass",
        "rate": 25,
        "slots": [
          { "foe": "cinghiale", "minLevel": 2, "maxLevel": 3, "weight": 51 },
          { "foe": "zanzara",   "minLevel": 2, "maxLevel": 3, "weight": 51 },
          { "foe": "gallina",   "minLevel": 3, "maxLevel": 4, "weight": 39 },
          { "foe": "cinghiale", "minLevel": 4, "maxLevel": 5, "weight": 25 },
          { "foe": "zanzara",   "minLevel": 4, "maxLevel": 5, "weight": 25 },
          { "foe": "capra",     "minLevel": 4, "maxLevel": 5, "weight": 25 },
          { "foe": "cinghiale", "minLevel": 6, "maxLevel": 6, "weight": 13 },
          { "foe": "gallina",   "minLevel": 6, "maxLevel": 6, "weight": 13 },
          { "foe": "capra",     "minLevel": 6, "maxLevel": 7, "weight": 11 },
          { "foe": "cinghiale", "minLevel": 8, "maxLevel": 8, "weight": 3 }
        ]
      }
    ]
  },
  "gen1": {
    "fighters": {
      "cinghiale": { "name": "Cinghiale", "types": ["NORMAL"], "base": [45, 45, 40, 30, 45], "moves": ["TACKLE", "GROWL", "HARDEN"] }
    }
  }
}
```

The three other beasts of the sample are three more entries of the same shape. The
`foe` is a fighter id and not a kind: the beast's types, stats and moves are its
own, and only the slot says when it comes out. A fighter named after a kind of the
palette is drawn as that kind — any kind, from the slime to the dog, the bat and the
raviolo, because the drawing of a table is not the flat rule's business — and any
other name is drawn as the kind the slot carries in `kind`, and as a slime when it
carries none. The kinds the flat rule offers are `FOE_KINDS`: every creature on the
character shelf that is not a person, derived from `CHARACTERS` and `KIND_CATEGORY`
rather than written out, so a creature drawn tomorrow is a foe the day it exists. A slot naming a fighter the world does not
have is skipped, and the checks say which one to write.

The player side of a wild fight is the encounter named `wild` in `foes` — who the
player is and how the beast cycles its moves — and the gentle first encounter when
the game names none.

The weights of a table written by hand are scaled to 256 in integers, so a maker who
wrote 10, 10, 10 gets the same proportions without having to add anything up. The
tables are read in the order of the list, one per place and ground; a duplicate is
ignored. A step that no table covers falls back to the flat rule of the paragraph
above, on tall grass alone.

The seed of the wilds lives in the game state and in the save, the way a battle keeps
its own seed: the same seed gives the same beasts in the same levels, in the same
order, and the seed the encounter leaves is the seed the battle starts from. A maker
tests a route by setting that one number.

*Rules → Combat* draws every table of the world as a list: the place and the ground,
the rate, and the ten slots with their beast, their band and their share of 256. The
button under the list makes a ten-slot table for the place in hand, in the Gen-1
shape, and a table can be removed from there. The beasts and the levels are written
in the project file, which is where the fight data lives anyway.

### 15.4 A foe is a conversation that starts a fight

In the card of a walker there is a *Fight scene* field. Pick a battle scene there
and talking to that character starts the scene instead of opening the dialogue;
leave it empty and it is back to talking. No conditions, no scripts.

When the mechanic asks for one, the card grows a *Combat sprite* slot next to the
walking one — creature, weapon or arena, as the catalogue says. A world where
nobody fights does not show the field at all.

The checks say when the parts do not add up: a mechanic played in a scene with no
battle scene, a battle scene in a world with no fighting, a fight in a world
without hearts, a battle scene with nobody in it, a fighter with no combat sprite.

### 15.5 The fight of the sliding mark

Choose *A cursor, one press* and a battle scene is played with one key. The lower
right corner holds a bar with a gold window in its middle and a white mark that
crosses it from one end to the other.

- **One press ends the turn.** Press when the mark is in the gold window: the
  middle half of the window takes 3 of the foe's hit points, the rest of the
  window takes 2.
- **A press outside the window** does nothing to the foe, and the foe answers.
- **The mark quickens by a little at every turn**, and stops quickening at 1.6
  bars per second.

There is no menu, no bag and no running away: this fight is a hand and a single
key. It needs a foe with a battle scene, as section 15.4 says.

### 15.6 The days are the fight

Choose *Days, stamina and no enemies* and there is no battle screen, no battle
scene and nothing to strike. The game is the farm: a clock that moves, stamina
that work spends, seasons that change the colours, and crops that grow one
morning for each day they are watered. A night in a bed gives the whole stamina
back, midnight gives half, and spending the last of it sends the hero to bed
instead of to a game over.

The style is played by the farm rules, so the window offers **Turn the farm
rules on** when they are off, and one click is all it takes. The ordinary farm
fields — the seasons, the water, the energy costs, the bed — stay in the Farm tab.
The whole of the original game is here: the field, the clock, the stamina, cows
and chickens to feed, and the people of the village to befriend one word a day.
Sections 14.4 and 14.5 have the two.

With the farm rules off, the style has no clock, no stamina and no field, so the
checks say so plainly and the world plays like a world with no fighting at all.

### 15.7 The fight in the open

Choose *Action on the map, a blade and a shield* and nothing takes the hero to
another screen. A creature marked as a fighter stands where it was put, and the
fight is played in the same cells the hero walks in:

- **The action key swings the blade** at the cell in front. Two blows bring a
  creature down, and a press that comes while the blade is still out does
  nothing.
- **Walking past a fighter costs a heart.** It strikes the cell it looks at,
  once every second or so, and never from behind.
- **Standing still holds the shield up.** A blow met while the hero stands is
  turned away: a spark, and the creature steps back. The glint in front of the
  hero shows the shield is up.
- **A fallen creature leaves its cell free**, and stays down until the world is
  reloaded or the hero falls.
- **The last heart is not the end**: the hearts come back whole, the hero wakes
  where the game began, and the fighters come back with them.

Which creatures fight is a field of the character card: **Fights in the open**,
with the answers *No: this one talks* and *Yes: met in the open, with a blade*.
It only appears in this style, and the field *Fight scene* disappears with it,
because no scene is played here.

A fighter marked in a world with any other style does nothing, and the checks say
so; a world of this style with no fighter at all has no fight in it, and they say
that too.

An errand about beating somebody ends on the last blow, since there is no scene
to end: the game marks it ready by itself, and the giver can be talked to straight
away. The Cardteller of the Year template works this way, from start to finish.

What this maker does not have, and the game it comes from does: a second item
held on a second key and a shield that is raised by hand. Here the shield is
standing still, which is also the only shield a finger on a tablet can hold.

### 15.8 Trainers who see you

The last rule of the Combat tab, off by default: **A trainer who sees the hero
starts its fight**. Any character with a battle scene counts as a trainer, and the
rule adds four answers:

- **Sight length, in tiles**: one to ten, four by default;
- **The trainer sees**: *only where the trainer faces*, or *all around*;
- **Walls and solid things block the sight**: on by default, so a hedge is a
  hiding place;
- a beaten trainer stays away: winning its fight takes it off the map for the rest
  of the game.

That last answer is a memory of the session and not of the save: what the world holds
is not written into a save file, so a trainer beaten before lunch is back after the
window is closed for lunch. The way to make a beating stick is the story, and all of
it exists already:

1. a flag for it, say `beaten-bris`;
2. a step of kind **Change the story** (`effect`) in the battle scene of that trainer, setting
   the flag — the battle scene only plays when the fight is won, so the flag means
   what it says;
3. the condition of the trainer (its card, *Visible when*) reading that flag: while
   it is set, the trainer is not in the world. It is not drawn, cannot be talked to,
   and is not seen — a line of sight walks past what is not there.

One flag and one battle scene per trainer, since the flag is written by the scene.
A world that wants a single flag for a whole gang gives all of them the same battle
scene instead, and loses the ability to tell them apart.

It is the only rule of the tab that belongs to no mechanic in particular: it works
while the fights are played in a scene, and the checks say when it is on in a world
where no fight happens at all.

## 16. The bag, items and coins

*Bag* is where the world decides its economy.

### 16.1 Items

An item is a name, one of eight little drawings, a pocket, what happens when you use
it — nothing yet, a line, or a heart back — and how many you begin with. Nothing
has a weight: the number that matters is how many *kinds* fit in the bag, which is
a setting under *More numbers*, because "thirty places" is a design decision and
not a simulation.

With farming on, an item also has a **job on the farm** — nothing, a seed, a can,
a hoe or feed — and a seed names what it grows into. Section 14.3 has the details.

### 16.2 Two pockets

Ordinary things take a place and can be dropped. Quest things never take a place,
cannot be dropped, and answer *you cannot use it now* when there is nothing to use
them on: the game never silently swallows an action.

### 16.3 Three bags

| Style | Look |
| --- | --- |
| **Emerald** | one list with counts, a strip of colour for the story things, and a dark cursor |
| **Red** | the same list, with a white cursor |
| **Slots** | a shelf of boxes |

The style changes the look of the bag screen; the data is the same, so a game can
change its mind without losing anything.

### 16.4 Coins

Coins are optional, and up to five kinds fit in one world — money and arcade tokens
in one purse. A chest or a crate can hold twenty of them instead of an item, and the bag
screen shows the purse along the top.

### 16.5 In play

**I** (or Y on a controller) opens the bag: arrows move, Enter uses, X throws away,
I or Escape closes. Escape closes the bag before it closes the game.

## 17. Text: box, font, size

The look of the words is a project setting, in *Rules → Text*, not a per-line
chore.

| Setting | Options |
| --- | --- |
| **Box** | rounded, plain, light like a handheld, parchment |
| **Font** | Pocket thin, Pocket bold, Pocket round, Unscii, and the four faces of the system: System, Typewriter, Book, Spaced out |
| **Size** | small, normal, large |
| **Colour of the text** | cream, white, ink |

Menus, dialogue, titles and the play window all follow it, and the tab shows a
strip of the real thing while you choose. A box is solid: what stands behind it
stops at its border, because a meadow read through a line of text is a line of
text somebody has to guess at.

The default of every project is **Pocket thin** at normal size, in a rounded box.

A project made with an older version of this program opens with a different face,
the first default it ever had, and is brought up to Pocket the first time it is
opened. Nothing is lost by the change: the old face is still in the list, and a
project of the current version that chose it on purpose keeps it.

The four pixel faces carry their own bits: three are drawn by this program, one
pixel at a time — Pocket thin, Pocket bold, Pocket round, the last one aiming at
the chunky, soft menus of a 1992 handheld — and one is **Unscii** by Viznut
(Ville-Matias Heikkilä), which is in the public domain. No font file travels with
a game: the glyphs are bits in the source (five by eight for the drawn ones, eight
by eight for Unscii), so they cost nothing to ship, work in the exported single
file, and there is nothing to licence. Accents are there too, so a game written in
any language that uses them renders them. Sizes are a short set, and the pixel
faces are drawn at whole scales, so a square stays a square.

The three drawn faces sit on a cell of five by **eight** pixels: seven rows of
letter and one of descender, with the baseline on the seventh row. The extra row
is what lets a lowercase p, q, g, y and j put their tail below the baseline
instead of borrowing the height of a capital — without it, a thin face writes
"Per" in the middle of a sentence and nobody can tell why it looks wrong.

`fonts/unscii-8.hex` is the original file, and `node scripts/crea-font.mjs` turns
the code points the maker needs into `src/shared/font-unscii.ts`.

### 17.1 Nothing is cut off

A dialogue box is not a fixed window with text falling out of the bottom: it
measures the words first and grows to hold them, upward from where it always
stood. The three boxes that write something — the dialogue, the question with two
answers and the short message of the world — are measured against the free area of
the frame: the room inside the window, under the strip of the hearts, with the
margin the box always kept. A box is never taller than that room, never crosses the
bar of the hearts and never leaves the screen.

A text that does not fit the room is read a page at a time, with `2/3` in the
corner, and the action key turns the page before it turns the line. The question
with two answers is read the same way: the action key turns its pages and only
answers on the last one, while a no is a no at once. The short message of the
world turns its own pages on the clock — every page stays up for as long as a
short message would, so a message of two hundred lines is sixteen pages that all
get read — and the action key turns them faster.

The same rule holds everywhere a word is drawn: the title of the game, the name of
an item in the bag, a line of a save slot, a card of the opening. A line too wide
for its box is made smaller, and if even the smallest size does not fit it ends
with a line of dots instead of running off the edge.

**A title is never cut.** The cards that hold a title — the card of a chapter, the
card of a place, the opening — are measured on more than one line: the text is set
in the biggest size that still fits the lines the card can hold, and the card grows
to hold them. A chapter called "La banda e i tre plettri di Borgotrebbia" is a
chapter called that, on two lines, never "La banda e i tre…". A break the writer
wrote in the text is kept as a break, so a two-line title can be written as one.

The bottom of a panel is measured, not guessed: every row that sits against the
lower border of the menu, of the slots, of the journal and of a dialogue is placed
from the height of the letters that were actually drawn. The strip of keys at the
bottom of the play window has a line of its own, and the picture is measured on
what is left, so the bar cannot cover the last line of a box.

### 17.2 Ask an AI for help

When a line does not come, the dialogue card has an **Ask an AI** link. It opens a
short list — Duck.ai first, because it is free and keeps no profile of you, then
Mistral, Claude, Gemini and ChatGPT — and the chosen page opens in a panel at the
bottom of the window. It is somebody else's page: it gets no bridge, no Node, no
files, and only `https`. If the page cannot be shown, it opens in your browser
instead. Nothing is sent anywhere by the maker itself.

## 18. The finish of the picture

*Rules → Text* also holds the select that changes every frame of the game: the
finish of the screen. What you drew is what you get, unless you ask otherwise.

| Finish | What it does |
| --- | --- |
| **Clean, as drawn** | nothing at all |
| **Eight colours, like a Color screen** | every pixel becomes one of eight inks of the house palette — two greens, a blue, a sand, a brick, a cream, a white, an ink — with an ordered dither over the shades in between |
| **Four greens, like a Game Boy** | the same, down a ramp of brightness, in the four greens of the first Game Boy |
| **Sixteen colours, like a SNES screen** | the palette cut to sixteen inks, nearest colour in RGB with a small ordered dither |
| **The whole palette, like a GBA screen** | every ink the maker drew with, a 15-bit screen with almost no dithering |

It is done to the picture, not to the monitor: the world is drawn at its own size,
320 × 288, every pixel is asked which ink it belongs to, and only then is the
result blown up to the window with hard edges. The dither is ordered (a four by
four Bayer table), not random, so the same frame always comes out the same way and
a walking sprite does not crawl or sparkle. The spread is measured, not guessed:
it is as wide as the closest pair of inks allows, so a flat colour lands on its
ink and stays solid — a white wall is not allowed to arrive as a confetti of
white and cream — and only the shades between two inks become a pattern.

The inks each finish can show are quoted from the palette by name, so a screen
never shows the meadow of an older palette over the one you are painting with.

The finish never touches the source art. The sprites, the tiles and the palettes
in the project are exactly what you saved; the pass happens on the finished frame,
so a project can be finished one way today and another way tomorrow, and turning
it off gives back the drawing pixel for pixel. The exported game carries the same
code.

These effects were tried and are not in the program, because they do not suit a
game drawn at this size: five inks (the hero's shirt and the meadow land on the
same ink and the hero disappears), the grid of an LCD, the scanlines of a
television, a vignette, the curved corners of a tube (they cover half the pixels,
the meadow becomes a moiré and the dialogue box becomes unreadable), and anything
that needs a real shader program — it would not work in the single exported file.

## 19. Music

### 19.1 The window

The tracker and the piano roll are the same picture: **time runs left to right,
pitch bottom to top**, one lane per track, the lanes stacked so a bar reads down
the page.

A song holds **2 to 8 tracks** — the buttons next to the channel name add and
remove them — and a new song starts with the 4 of a Game Boy; the ceiling is the 8
of an SNES.

### 19.2 Tracks, metres, patterns

A track says what it plays: **a melody, drums, or nothing**.

- a melody picks an instrument and reads its notes from a scale;
- a drum track is eight lines instead of twelve semitones: kick, snare, closed and
  open hat, tom, clap, shaker, crash, each on a line of its own;
- a silent track keeps what is written on it without making a sound.

Each track counts in **its own metre** — 2/4, 3/4, 4/4, 5/4, 6/4, 7/4, 3/8, 6/8,
12/8 — and the grids are drawn accordingly, so a melody in three-four can run
against drums in four-four. The speed is one number for the whole song, in beats a
minute, with the length of a row written under it in seconds. **Tap** reads the
tempo out of four taps of your finger.

A track holds up to four patterns of one to eight bars, plays them in order and
starts again, so a two-bar phrase against a four-bar one meets itself every four
bars — polymeter on purpose.

**The strip over the grid is the pattern**: drag its right end and the pattern
grows or shrinks a bar at a time, the notes past the new end are cut, and the strip
says how many bars it holds. A pattern starts
where the previous one stops, so only the right end is a grip.

**Copy takes the pattern of the lane you are on, paste writes it into the lane you
are on**: that is how a drum figure becomes a melody, or a phrase moves up an
octave. What travels is the rows, not the bars — a bar is a different length in
every metre, so a three-four figure pasted into four-four keeps its rhythm and
gains a bar.

### 19.3 Scales and writing notes

The scales are the twelve a person uses: major, minor, the modes, the two
pentatonics, the blues, and all twelve notes for anybody who wants no help. The
grid **dims the notes outside the scale** and a click lands on the nearest note
inside it, ties going up. It is a hand on the shoulder, not a lock.

You do not have to find the notes with the mouse. Click a cell and the track has a
cursor: arrows move it, `Enter` writes and takes away, `Page Up` and `Page Down`
change track, and the head of the lane says which note and which row you are on.
`Fit` moves the window of a track onto the notes it already holds, and the octave
buttons move it by twelve. When notes are left above or below the visible octave
the lane says so (`↑2`).

### 19.4 Effects

Three on a track — **tone** (a filter), **movement** (vibrato, tremolo, chorus)
and **echo** — and two on the whole song: **colour** (warm, drive, crush) and
**medium** (tape, radio, vinyl). Five knobs and no more.

### 19.5 Instruments

A melody track wears the voice of a **set**. The one that ships with the maker is
the N64 palette: an ocarina, strings, a harp, timpani, brass, a choir, a flute, a
bell, an organ and a pluck. None of it is sampled: each voice is a recipe of two
oscillators, an envelope, a breath of noise and a wobble, written in
`src/shared/banks.ts`. A sampled set arrives with a download; a project that names
an instrument nobody downloaded falls back on the oscillator under it instead of
going silent. A voice is written in the project by its name, so a song keeps its
instrument when the window is closed and opened again.

### 19.6 Listening and rendering

**Play** starts the song on the spot and a playhead walks every lane on its own
metre. The same window renders the song to a **stereo wave file**: it is done off
the audio clock, so it works with the sound switched off and gives the same bytes
on any machine. Each channel sits where the mix puts it — a **pan** per track,
automatic by default (the melodies fan out, the drums stay in the middle),
editable with a slider — and the wave file keeps the same placement.

### 19.7 MIDI

**Export MIDI** writes the song as a standard MIDI file: format 1, one track per
lane, drums on channel 10, 96 PPQ. **Import MIDI** reads one back: files with more
than eight tracks ask which to keep, melody lanes come in monophonic, and
everything is quantised to the row grid, with a note of what changed. There is no
sound effect editor. The shape of a song inside the project file is in
[MUSIC-FORMAT.md](MUSIC-FORMAT.md).

### 19.8 Which song plays

In the game the songs belong to the world. *Rules → Music* turns music on or off
and chooses the tune a new game starts with, from a list that plays each song
before you choose it.

**The title is silent.** The menu, the slots of a saved game and the maker of
heroes are screens, not the game: no tune plays over them, whatever the first
scene asks for. The music begins at the moment the player begins — on *New game*
and on *Continue* alike — with the song of the place the hero stands in, or the
theme of the world. A world that wants music before the player presses anything
gives its opening scene a **Change the music** step: the tune plays while the
cards of the opening do, and the room after them keeps the music of the place it
lands in.

A scene brings in a song of its own, and a scene without one lets the music play
on: that is how a theme carries from room to room. A song a scene brought in lasts
as long as the scene: when it ends, the music of the place returns, and the same is
true of a fight, whose battle song stops with the battle. A scene of the map does the
same: *The map* view has a *Music of this scene* selector — pick a song and it
starts when the hero enters, pick *Silence* for a quiet cave, pick *The music
plays on* to let the previous tune continue, which is the default.

Songs travel inside the project file and inside the exported file: they are
numbers, not recordings.


## 20. The Rules window and the checks

*Rules* holds what belongs to the **project**: how the world behaves, once, instead
of in every corner of the map. It is ten tabs and a list of checks, so no single
scroll is longer than a screen.

| Tab | What is in it |
| --- | --- |
| **Base** | six starting points, and the answers this world gives today |
| **Water** | what a hero on foot does when it meets water; hearts; where a death puts you back |
| **Combat** | the mechanic of the world, wild encounters, the trainers on the lookout, the battle scenes |
| **Opening** | the menu, the introduction scene, the logo of the title, who makes the hero |
| **Time** | the clock, the hour a new game starts at, the light, the journal |
| **Farm** | farming on or off, the animals and the friendships, the calendar, water, energy, the night |
| **Menu** | the look of the menu of the game, side panel or whole screen; the name of a zone on screen and for how long |
| **Text** | box, font, size and colour; the finish of the picture |
| **Music** | music on or off, the tune a new game starts with, and the button that opens the music window |
| **Story** | the flags of the world, and their kinds |
| **Checks** | everything that does not add up, listed; a line that knows where it is takes you there |

The number beside **Checks** in the header is everything the checks have to say,
counted: red when something is broken, grey when they are only notes. A click opens
the tab. A line about a cell — a fish out of water, a decoration on the wrong
ground, something standing on a door — is a button: it closes the window, opens the
scene, selects what is there and puts the cursor on it.

The fine numbers of a window — the days of a season, the cost of a swing, the
seconds of a whole day, how many kinds fit in the bag — are folded under **More
numbers**, at the bottom of the tab that owns them, closed until somebody asks.
One fold serves the whole program: opened in the bag, it is open in *Rules* too,
and it stays where it was put while the program runs, so a value can be typed
without the numbers jumping away.

### 20.1 The starting points

The first tab answers the question every world begins with: what kind of game is
this? Six sets, each one a few answers — the fight, the hearts, the water, the
field — and a line of text saying what that kind of game is.

| Set | What it writes |
| --- | --- |
| **Nothing yet** | no fight, no hearts, water that blocks, no farm, no encounters, journal off |
| **A world to explore** | no fight, no hearts, water that blocks |
| **A small adventure** | the blade on the map, three hearts, back to dry land, water to swim |
| **Monster hunt** | turn fights with types and capture, three hearts, creatures waiting in the grass |
| **A story in turns** | turn fights on the author's battle scenes, three hearts, nothing in the grass |
| **The quiet farm** | the calm style, the farm with its bed, animals and friends, no hearts |

A set is a shortcut, not a mode: it writes its answers and stops. The clock, the
music, the text, the coins, the bag and the zone card are never touched, so a hunt
can keep its night and a farm can keep its font. Only **Nothing yet** also turns
the journal off, because that is its first value. Every set is one step of the
undo history.

Under the sets, the tab lists the answers the world gives right now — the fight,
the hearts, the water, the day, the farm, the journal — so a glance says whether
this is still the world you meant. Every answer is also in its own tab, one at a
time, with everything else that tab decides.

### 20.2 Water

Five answers, and they are the oldest question of the genre:

- **walk on it**, as if it were ground;
- **swim**, with a sprite that loses its legs and two ripples;
- a **wall** at the edge, with no explanation;
- a **wall with a message**, when the hero pushes against it;
- **drown**, which fades out and puts you back on dry land.

### 20.3 Hearts and respawn

Hearts are optional. With no hearts the game is pure exploration: nothing can hurt
you and nothing pretends to. With hearts, two things take them: deep water, and a
fight that goes wrong. A death is not a game over: you come back where the game
began, or on the last dry ground, with the hearts full again.

The hearts live in a bar at the top of the picture, one tile of the twenty by
eighteen the game is seen through: the world is drawn under it, so the bar is
never a thing lying over the map. The bar takes its colours from the boxes, and
with no hearts there is no bar at all.

### 20.4 The checks

The last tab lists the combinations that would produce a broken or pointless game,
before they bite: a portal that comes out inside a wall, two portals on one cell,
an edge portal that is not on an edge, hearts in a world where nothing can cause
them, drowning that sends you back to the start of the map however far you had
walked, a scene no portal can reach, a tree painted where a house stands, whose
lawn shows through the wall as a hole.

A check never stops you: it tells you, and you decide. The Rules button grows a
red dot when there is an error.

### 20.5 What cannot be turned off

A few rules hold another one up. Where one setting would leave another with
nothing to work with, the window keeps it still: the control is greyed, and the
line under it says which rule is holding it.

| Held | While | Because |
| --- | --- | --- |
| **Farming** | the style is *Days, stamina and no enemies* | that style is played by the farm |
| **Animals** | Farming is off | an animal eats and gives by the farm day |
| **Friends** | Farming is off and the clock is off | nothing turns the day over, and a friendship counts mornings |
| **A bed ends the day** | the clock is off | sleeping is the only way a day ends |
| **Midnight ends the day** | the bed is off, and a clock runs | midnight is the only way a day ends |
| **The clock** (its answer *off*) | the farm has no bed | the clock has to run for midnight to come |

A world that arrives without them — saved by an older version, or written by hand
— is put back on its feet when it is opened: a farm with no clock keeps its bed,
and a farm with no bed keeps midnight.

## 21. Preferences

The gear in the corner opens the **preferences**, which belong to you and not to
the game: the window says so on its first line, *These belong to the editor, not to
the game you are making*. A rule, on the other side, speaks about the game only.

### 21.1 The layout of the desk

The first choice in the window is **The layout of the desk**, and the three answers
are three ways of putting the same four groups — Paint, Tools, Assets, Portals —
around the map. They are furniture of the workshop: the game you export knows
nothing of them.

**Column** is the desk the program opens on. The palette stands at the left of
the map, one group under the other, and the border between them is a grip: drag
it and the column is as wide as your list of characters wants, double click it and
the column is the window's width again. The card of what you picked is at the
right. A group taken out with its pin (the ⇱ in its heading) stays out while the
column is the desk in use: the column respects the pins, because that is what a
pin is for.

**Panels** takes the four groups out of the column at once and lays them over the
map as a mosaic of windows, two columns, with a strip of map left uncovered at the
bottom, and the bar with the scene's name clear above them. A column shares its
height by what its windows hold, so the Tools panel is the short row it is and the
grounds take the rest; an even share would leave a hand's width of nothing under
five pictures. Each window is dragged by its title and resized by its corner, like
the single panel of a pin; where you leave them is remembered, and the window
opens on them again there. The pins are not in the headings on this desk: a window
has no column to go back to, and the way back to a column is this very line of the
Preferences.

![The desk in the Panels layout: four windows over the map](../screenshots/desk-panels.png)

**Minimal** gives the map the whole width of the window: no column, no windows,
nothing but the scene and the card. The palette is a drawer behind the button in
the header (the one that looks like a list beside a frame), and the drawer closes
on a press outside it or on **Escape**, since it covers what you are painting.

![The desk in the Minimal layout, with the palette as a drawer](../screenshots/desk-minimal.png)

The drawer of the minimal desk, and the mosaic of the panels, are on the web and
on Android too: nothing in this chapter needs the desktop program.

The choice is written down with the other preferences, so the window opens on the
desk you left it on. Changing the layout moves the groups the layout is about: a
desk chosen in this window docks what was out, and then arranges what it needs.

### 21.2 The themes

The **themes** are the palettes people already know, listed in the window in two
families, because choosing a colour and choosing a desk are two questions.

**Schemes** are the colours of an editor: Midnight, Monokai, Tokyo Night,
Everforest, Gruvbox, Nord, Solarized light. A scheme paints the window and may not
move anything — not a corner, not a border — because the shape of the workshop is
not a matter of taste.

**Familiar** are the desks of the programs these games were made in: **Maker MV**
(the blue of the program, square corners), **Millennium** (the grey of the windows
of 1999), **Game Boy** (the four greens), **Famicom** (red on grey) and **Super
Famicom** (lavender). A familiar desk brings its corners with its colours: under
the list, its dot is as square as the window will be. It is copied from the program
it comes from, not from the theme beside it in the file, and a test refuses a new
theme that is another one's ten colours under another name.

None of them ever reaches the game you are making: a theme is furniture of the
workshop, and a game exported from it knows nothing about it.

## 22. Dolls: the hero the player makes

### 22.1 A character shaped instead of drawn

The hero, the farmer and the mage can be **shaped**: pick a character on the map,
and under its sprite there is *How this one looks*. Turn it from *Built-in drawing*
to *A person shaped here* and the whole 48 × 96 walk is drawn for you, layer by
layer:

- a **body**, as one letter: **M** (a straight shape), **F** (the same shoulders and
  hips with a narrower waist, and a thinner side view) or **N** (a plain, narrow
  shape, for a machine or a suit of armour). The template underneath is plain on
  purpose: a head, a neck, shoulders, two arms, a torso, two legs. There is no
  anatomy to be seen in a doll that is not wearing anything, and there never
  will be;
- a **skin tone**, one of four;
- **hair** — bald, short, long, a bun, a cap — in one of six colours;
- what covers the **body**: nothing, a shirt, a tunic, a robe, a coat;
- what covers the **legs**: nothing, trousers, shorts, a skirt;
- the **colour of the garment** and of the trousers;
- a **profile** for the two side views: the head moves forward, one eye, a nose,
  an ear, one arm, and one foot lifts at a time with the step. The drawings that
  come with the maker do the same, so walking left looks like walking left and not
  like a front with an eye missing.

A person is a recipe in the project file, not an image, so a world with two hundred
of them is not a byte heavier, and the exported game draws them itself. *Surprise
me* invents one; *Back to the drawing* hands the character back to the art that
came with the app. An imported sprite, when there is one, wins over the doll, and
the note says so. A doll blocks the way with its feet, exactly like the hero, and
walks with its own legs.

### 22.2 The player chooses who walks in

A world can hand the hero to the person playing it. *Rules → Opening → Hero
builder*: *The hero the world drew*, or *The player chooses who walks in*.

With the second one, a new game opens with the maker of heroes before the
introduction. It comes with the title menu: turn the menu off and a new game goes
straight to the world, so the choice is never asked.

The maker has ten rows: body, skin, hair and its colour, what goes on the body, what
goes on the legs, the two colours, *Surprise me* for a hero nobody drew by hand, and
*Done* to begin. The arrows move and change, Enter goes on.

The recipe travels inside the save, so the hero you made is still there when you
come back. A save written before this existed simply brings the world's hero back.
The recipe comes second: a card that names a sprite sheet keeps it, in the field
and in the battle, because a drawing somebody imported is the last word on how a
body looks. With no sheet of its own, the hero's card wears the person the player
asked to be, over the doll the world gave it.

## 23. Your own sprites and pictures

### 23.1 Sprite sheets

Two shapes, one rule, no metadata:

| What | The file |
| --- | --- |
| a **character that walks** | a 48 × 96 PNG: three columns (still, step A, step B) and four rows (down, left, right, up) |
| a **thing that stays put** | a 16 × 24 PNG: one frame, no directions |

Anything else is refused with a message saying what was found and what was
expected, which is what keeps a project free of front-only villagers and chests
with four useless rotations. The feet that block the way are measured from the
picture itself. The whole specification, with diagrams and a checklist, is in
[ASSET-FORMAT.md](ASSET-FORMAT.md).

Once a sheet is in the project, click it in the palette: its card lets you
**rename** it, **duplicate** it — a copy with a new name and the same pixels, to
retouch one version and keep the other — and **remove** it. Characters wearing a
removed sheet fall back to the built-in drawing, and the card says how many were
using it.

### 23.2 The title as a logo

*Rules → Opening → The title of the menu*: pick a picture, or import one on the
spot. With no logo the name is drawn in the pixel face of the world; with one, the
menu shows your logo. A logo that goes missing — a file edited by hand, a project
carried over on its own — brings the name back without a word.

## 24. Files and formats

### 24.1 What the editor keeps

| File | Where | What it is |
| --- | --- | --- |
| the draft | the user data folder of the program (`draft.json`) | the work in progress, written as you go |
| the projects | wherever you save them | one `.lazyrpg` file per project, written by *File → Export project…*; a `.json` opens as well |
| the preferences | the user data folder of the program (`prefs.json`) | the theme of the editor |
| the recent projects | the user data folder of the program (`recent.json`) | the rows of the start window |

There is no Save button because there is nothing to decide: the work is written to
disk as you go, and restored on launch. **Undo** and **redo** cover the editing.

### 24.2 What an exported game is

| Export | File | For |
| --- | --- | --- |
| **A web page for a computer** | `<the game>.html` | one file with the engine, the map and the dialogue; double click it, or put it on a site |
| **A web page for a phone** | `<the game>-phone.html` | the same game with no zooming or scrolling and the pad on the glass |
| **A cartridge** | `<the game>.jsgame` | one file for RetroArch through the [jsgame-libretro](https://github.com/monteslu/jsgame-libretro) core, and for ES-DE, Batocera, Knulli and ROCKNIX, which list it in `roms/jsgames/` |

A handheld cannot snapshot a running JavaScript engine, so a cartridge has no save
states: the game saves in its own menu. Details are in
[RETROARCH.md](RETROARCH.md).

The language of an exported game travels inside the export: the page carries the
file of the language beside the project, and a cartridge carries it as
`locale.json`. Which language that is, is decided when the game is exported: the
project file may name one in its `language` field (the code of a file in
`locales/`, as in `"language": "it"`), and that choice always wins; a project
without the field exports in the language the maker's workshop was set to at
that moment (Preferences → Language). A player never opens a preference: the
game simply speaks the language it was exported in. English needs no file, and a
code with no translation falls back to English. The editor does not draw the
`language` field; it is written in the project file.

### 24.3 The formats, written down

| Document | What it describes |
| --- | --- |
| [ASSET-FORMAT.md](ASSET-FORMAT.md) | sprite sheets and pictures |
| [MUSIC-FORMAT.md](MUSIC-FORMAT.md) | a song inside the project file |
| [STORY-FORMAT.md](STORY-FORMAT.md) | conversations, flags, quests and the story map |
| [RETROARCH.md](RETROARCH.md) | the cartridge and the cores that run it |
| [ANDROID.md](ANDROID.md) | the editor on a tablet, and the games exported from it |

## 25. Keyboard, controller and touch

The map is usable with a mouse, a keyboard, or a controller in play.

| What | Mouse | Keyboard | Controller | Pad on the glass |
| --- | --- | --- | --- | --- |
| Paint | drag on the map | arrows move the cursor, `space` paints | — | — |
| Erase | right click, or the Erase tool | `X` erases under the cursor, `E` takes the Erase tool | — | — |
| Fill an area | Fill tool, then click | `G`, then `space` | — | — |
| Pick a ground | click it in the palette | `1`–`9`, `Tab` / `Shift+Tab` | — | — |
| Pick the ground of a cell | the Pick tool, then click the cell | `I`, then `space` | — | — |
| Draw a line of the picked ground | the Line tool: press, drag, let go | `L`; `space` paints the one cell under the cursor | — | — |
| Place a character | click it, then click the map — or drag it there | `Enter` | — | — |
| Carry a ground, a person, a sprite or a building to the map | drag it from the palette and let it go | — | — | — |
| Move a character | drag it | — | — | — |
| Move a character to another scene | right click them, then *Move to another scene…* | — | — | — |
| The menu of a character | right click them | — | — | — |
| Place a portal | pick a kind, then click the cell | `P`, then `Enter` | — | — |
| Remove a portal | right click it with the portal tool | `Esc` cancels | — | — |
| The size of the map, the transition | *The map* view | — | — | — |
| Cutscenes, quests, music, rules, bag | the bar of the views | — | — | — |
| Play: a new game from the beginning, in the scene the hero is drawn in, with title and introduction | the Play button | `F5` | — | — |
| Play from here: the scene in hand, no title, no introduction | right click on the map | `F6` | — | — |
| Find a scene, a thing, a rule or a command | the magnifier in the header | `Ctrl+K` | — | — |
| Walk | — | arrows or `WASD` | d-pad or left stick | d-pad |
| Talk | — | `Enter` or `Space` | `A` | `A` |
| Open the bag | — | `I` | `Y` or `Select` | `B` |
| In the bag: use, drop, close | — | `Enter`, `X`, `I` or `Esc` | `A` uses, `B` closes, `Y` closes too (dropping needs the keyboard) | `A`, `B` |
| Open the journal | — | `J` | — | — |
| Open the album of the characters | — | `C` | — | — |
| The menu of the game | — | `M` | `Start` | the menu button |
| In the menu: choose, back | — | `Enter`, `Esc` | `A` chooses, `B` closes | `A` chooses, `B` or the menu button closes |
| Back to the editor | — | `Esc` | — | the button in the corner |

A field owns the keyboard while you are in it: typing `wasd` in the box of the game
name writes four letters instead of walking the camera away, and `Esc` puts the
field down. Every shortcut above is asleep until the field is left.

The pad on the glass appears in a game running on a phone or a tablet, and in the
exported page for a phone. A gamepad plugged into the same device works at the
same time.

### 25.1 How big the picture is

The game is always seen through the same window of twenty by eighteen tiles, so a
scene looks the same on every machine. What changes is how big that window is
drawn. A world with hearts keeps the first of those eighteen tiles for the bar,
and the map is looked at through the seventeen under it.

**On a monitor** the picture keeps a whole-number zoom — two world pixels are
exactly two pixels — and floats in its frame in the middle of the screen, even
when that leaves a wide backdrop around it. That is the crisp picture, and the
one a desk is for.

**On a phone or a tablet** the picture is fitted instead: as big as the glass
allows, in both directions, and drawn at a zoom high enough that the browser only
ever shrinks it. Nothing is cropped and nothing is stretched: it fills the height
when the screen is wider than it is tall, and the width when it is not. The frame,
the shadow and the bar of keys go with it, and only the way out stays. The pad of
the game keeps to the dark bands beside the picture, and takes a strip at the
bottom when there are no bands.

What makes a screen a small one is either its size — narrower than 900 pixels or
shorter than 600 — or its **main pointer being a finger**. A phone and a monitor
of the same width are told apart that way, so a desktop with a touch screen keeps
the framed picture of a desktop.

## 26. Problems and their answers

**A window looks wrong, or a panel is empty.** The layout follows the size of the
window: make it larger, or use a view at a time. Nothing is cut off at any size,
but a very small window shows fewer things at once.

**The game does not start from the start window.** *Play* runs the project in
hand, whatever view is on screen. If the project is empty, the hero is on an empty
meadow — that is a project, not a fault.

**A line is too long for the box.** It is not cut: the box grows, or the line is
read a page at a time. A box never grows past the room under the bar of the
hearts, so a very long line is simply more pages. If a line ends with dots, the
text is wider than any size the box can hold at the smallest size — shorten the
line.

**A sprite is refused.** The message says the size that was found and the size
that was expected: 48 × 96 for a walker, 16 × 24 for anything that stays put.

**A song does not play.** A new project has no song at all, and the example
village is silent by design: the window opens with a *New song* button. A project
that names an instrument of a set nobody downloaded falls back on the oscillator
under it instead of going silent.

**The save is not there the next day.** In a private window, or on a device whose
browser refuses storage, a save lives only for the session. *Write a save file…*
puts it on the disk and *Read a save file…* brings it back.

**The checks list something I do not understand.** The tab is a plain list, in two
colours: red for what breaks the game and grey for what only looks wrong. Nothing
is blocked while a warning is on screen: a warning is a warning.

**An old project opens differently.** A file written by an older version is read
as well as it can be: what no longer exists falls back to the nearest thing that
does, in silence. Open the Checks tab to see whether anything still does not add
up.

**The Android build stops.** The script needs the Java SDK and the Android SDK; it
installs them when they are missing. The full sequence, including the environment
variables, is in [ANDROID.md](ANDROID.md).

## 27. How it is built, and how it is tested

```
src/shared/     the whole brain, no windows anywhere
  doc.ts          the project model: map, grounds, characters, portals, scenes,
                  forgiving loading
  assets.ts       the sprite sheet format, as code
  sheets.ts       importing and decoding a PNG
  game.ts         movement, talking, camera, portals, cutscenes, the menu, quests
  save.ts         what survives a closed window, and where it is kept
  collision.ts    which pixels block you
  palette.ts      the colours, and the four-per-drawing rule
  art.ts          the drawings, made of rectangles and circles
  render.ts       one function that draws the game, used by both hosts
  gamepad.ts      controllers, merged with the keyboard
  pad.ts          the pad on the glass, which is the keyboard again
  export-html.ts  the project sewn into one HTML file, quiet or for a phone
  cartridge.ts    the same game as a folder for a libretro core, and its zip
  zip.ts          a zip written by hand, because a cartridge is one file
src/main/       Electron: window, menu, files on disk
src/preload/    the narrow bridge between the two
src/renderer/   the editor: canvas, panels, cards, the windows
src/web/        the game as it runs inside the exported file, and the same loop
                wrapped as a cartridge
docs/           the formats, written down
```

The model, the engine, the collision, the palette and the exporter in `src/shared`
carry no DOM code, which is why they can be tested in Node without a window. The
drawing and the few things only a page can do live beside them: `render.ts` and
`art.ts` draw, `doll.ts` and `sheets.ts` build canvases, `pad.ts` reads the glass,
`sound.ts` opens the audio, `save-file.ts` hands a file to the browser.

**Four colours per drawing.** A Game Boy Color background tile had four colours out
of a fixed set. Here the master palette is bigger, but every single drawing still
picks four at most, and a test reads `art.ts` and fails if any drawing uses a fifth
colour or writes a colour by hand. The light comes from the top left everywhere.

**Nothing stands in the air.** Every character and prop lays a small pixel shadow
at its feet, drawn first, and the tile below tints it, so one shape works on grass,
sand and stone. Where two grounds meet, the ground gets a rim, so the two do not
butt together as a drawing of a grid.

**Collision by pixels, not by squares.** Walk into a tree and you stop at the tree:
its canopy and trunk have a shape, and only those pixels block you. The shapes live
in `collision.ts` and `art.ts` draws from those very numbers, so a tree cannot look
like one thing and block like another. The hero collides with its feet, which is
what lets you stand with your head over the tile in front of you.

### 27.1 The tests

```bash
npm run typecheck    # strict TypeScript, no errors allowed
npm test             # the unit tests
npm run test:e2e     # drives the real app
npm run test:web     # the editor as a page, and a game exported from it
npm run test:responsive  # the layout at the size of a phone and of a tablet
npm run test:cartridge   # a cartridge played with nothing but a canvas
npm run test:phone       # the exported page for a phone, on a phone
```

The unit tests cover the things that break quietly: the sprite sheet sizes and
refusals, the PNG header reader, a portal trip and its no-bounce rule, a door that
leaves for another scene and the save that remembers which one, an old file that
opens as a single scene, the road that leaves one scene and comes back from the far
side of the next one, every water rule and the drowning clock, the hearts and the
two ways back, the horse you climb on and the boat that floats over water the rules
would not let a walker cross, the step off that needs room, the save that remembers
what you were riding, the checks themselves, the box styles and the fonts, the
camera that follows the hero, the party that walks behind it cell for cell and the
save that brings it back, every kind of scene step, the transitions, the map
resize, the bag and its pockets, the gift a chest gives once, the purse and its
currencies, the combat mechanics and the battle scene each family produces, the
foe that starts a fight instead of a conversation, the five kinds of errand, the
three parts of a day and its two clocks, the journal and its key, the hour that
travels in a save, the thirteen kinds of portal and the deck a ship builds for
itself, the slots, the file name of a save, the menu that freezes the world, the
opening cards, the glyphs of the pixel fonts and their accents, a doll that fits
its box, a save that comes back with its bag and its emptied chests, a save refused
by the storage, a project saved by version 1, the finish of the picture, and the
music: a melody that stays monophonic, a kick and a snare that sound together, a
note cut instead of dropped when a pattern is shortened, the rows a bar holds in
every metre, a 3/4 track against a 4/4 one, a click that snaps onto the scale, and
the events a silent track does not produce.

The end-to-end run opens the app, goes through the start window and a template,
paints, fills, undoes, places a character and writes its lines, types `wasd` in the
name of the game to watch the letters land instead of the camera moving, places a
portal through the wizard, makes a quest, sets a clock and a journal, walks into a
door in Play mode, writes a song, exports a game file and plays that file — so the
promise "one file that works" is checked, not assumed.

## 28. Licence and credits

MIT: do what you like with it.

The program is written from scratch. It was born from a request to fork
[RPG Paper Maker](https://github.com/RPG-Paper-Maker/RPG-Paper-Maker), whose licence
is an end user agreement that forbids redistribution, so this is an independent
implementation: no code, no assets and no data from that project.

The works whose code or art is in this program, and the works that were read while
building it, are listed with their licences in [CREDITS.md](../CREDITS.md). The
licence texts that travel with the program are in `LICENSES/`.
