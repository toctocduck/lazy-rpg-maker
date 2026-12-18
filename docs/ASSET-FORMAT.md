# The sprite sheet format

Every sprite you import has to be one of two things: **a character that walks**
or **a thing that stays put**. That is the whole format, and it is decided by the
size of the PNG. Nothing to fill in, no metadata file, no options screen.

The reason is the two ways a sprite set goes wrong: a villager who only has a
front view and looks frozen when they turn, and a chest that arrives with four
identical rotations nobody will ever see. Here the first cannot happen (a walker
must bring all four directions) and the second cannot happen either (a prop has
exactly one frame).

The numbers live in `src/shared/assets.ts`, and the tests check them. If this
document and that file ever disagree, the file is right.

## The two shapes

| Kind | Size | Grid | What it is |
| --- | --- | --- | --- |
| `walker` | **48 × 96 px** | 3 columns × 4 rows | anything that moves: the hero, villagers, creatures, animals |
| `prop` | **16 × 24 px** | 1 column × 1 row | anything that stays: signs, chests, pots, statues, bushes you place |

Both are drawn on the same 16 × 16 tile grid the map uses, and both are 24 px
tall, because a character is taller than the tile it stands on: the extra pixels
above the cell are the head, and a head is not an obstacle.

```text
walker: 48 x 96                     prop: 16 x 24

+--------+--------+--------+        +--------+
| still  | step A | step B |  down  |        |
+--------+--------+--------+        |  one   |
| still  | step A | step B |  left  | frame, |
+--------+--------+--------+        |  any   |
| still  | step A | step B |  right | time   |
+--------+--------+--------+        |        |
| still  | step A | step B |  up    +--------+
+--------+--------+--------+
  16 px    16 px    16 px
```

Each cell is 16 × 24. The rows are, in this order: **down, left, right, up**.
The columns are, in this order: **standing still, step A, step B**. The walk
cycle the game plays is still → A → still → B, so the first column is the one you
see when nothing is happening.

## Why those numbers and nothing else

Because a sheet that does not fit is refused with a message that says what was
found and what was expected. A file of 32 × 96 is not "close enough": it is
refused. That is the point of having a format. Accepting everything means
guessing, and guessing is how you end up with a villager whose legs are on
backwards.

The only two sizes accepted are **48 × 96** and **16 × 24**. Everything else is
rejected, including 16 × 16 (the head would be cut off) and 64 × 96 (a fifth
column nobody would draw).

## The file itself

- **PNG**, RGBA, always.
- Transparent background: anything with an alpha of 0 is not drawn and not
  touched.
- Alpha under 24 (out of 255) counts as empty when the program measures the feet.
- No interlacing tricks, no 16-bit channels needed: an ordinary 8-bit RGBA PNG
  is what every pixel editor writes by default.
- Draw at **1×**. The game scales whole pixels by an integer, so a sprite drawn
  at 4× and then shrunk will be soft, and there is nothing to scale it back.

The palette is yours, but the app's own art keeps to four colours per drawing
and it is worth staying close: a sprite with forty colours will look pasted onto
a Game Boy screen. The app does not recolour imported art, and does not count
your colours either.

## The feet, and why you do not have to think about them

A character blocks the way with its feet, not with its hat. When a sheet is
imported, the program reads the pixels of the first frame and measures the base
of the shape: the lowest row that has colour, and the rows just above it (a
sixth of the cell), narrowed to the columns that are actually painted. That
rectangle becomes the feet box, and it is what the hero bumps into.

So a wide cart blocks like a cart, a thin broom like a broom, and a cat blocks
like a cat instead of like a wardrobe. There is no number to type and no option
to find.

If the measurement is impossible (an empty frame, say), a sensible box is used
instead: 6 × 6 px for a walker, 10 × 12 px for a prop.

## What is inside the project

An imported sheet is stored **inside the project**, as a data URL, together with
its kind and its measured feet box:

```json
{
  "id": "a1",
  "name": "Lantern seller",
  "kind": "walker",
  "png": "data:image/png;base64,iVBORw0KGgo…",
  "feet": { "x": 5, "y": 18, "w": 6, "h": 6 }
}
```

That is why a project file or an exported game never depends on a folder of
images that stayed on someone else's disk. It also means a 48 × 96 sheet costs
about a kilobyte or two in the project file: cheap enough to carry a whole
village.

## Using a sheet

1. `Import a sprite…` in the palette, and pick a PNG.
2. If the size is right, it appears in the palette with its own thumbnail and
   the app says what it understood: *a character who walks* or *a thing that
   stays put*.
3. Pick it, click on the map: it is placed, and from then on it can be given
   lines, a direction and a walk like anything else.
4. A character drawn by the app can also be given an imported sheet in its card,
   and an imported one can go back to the drawing included with the app.

## A picture that carries many sprites

Sprite sets are often one PNG with many sprites side by side, separated by a
pixel or two of transparency — not one of the two sizes above. That picture is
not refused: the app cuts it along the empty lines (columns, then rows, then
columns again, until a piece has no empty line left in it), and every sprite it
finds gets a window that says how many there are, shows a few of them, and asks
the only question left: **which shelf they go to**, an existing one or a new one
with a name of its own.

Each sprite becomes a `prop` sheet of its own, standing on the bottom of its
16 × 24 cell. Art drawn at 2× or 3× comes down by exactly that whole number, so
it stays pixel-perfect; a sprite that no whole number brings into the cell is
counted and left out, with the number said in the window. The detection lives in
`src/shared/sprite-grid.ts` and is tested without a browser.

An exported animation is often pressed edge to edge, with no transparent line
between one frame and the next (Aseprite writes its sheets that way). When the
picture cannot be cut, the same detector looks for the step at which its alpha
repeats — the width of one frame — and cuts there, taking every cell whole so the
frames of one animation stay lined up. A picture that repeats *exactly*, every
cell identical, is wallpaper and not animation, and stays one sprite.

A PNG can also be dropped on the window: the same import runs, and the drop never
replaces the workshop with the file. A folder is refused with a word, because a
folder is a list of files, not a sheet.

## The third source: a doll

A sprite can also arrive as **a recipe** instead of a file. The hero, the farmer
and the mage have a *How this one looks* corner in their card: body, skin, hair,
garment, trousers and their colours. That recipe is drawn into exactly the sheet
above — **48 × 96, three steps by four directions** — and into single frames of
16 × 24, so a doll is not a format of its own: it is another way of producing the
`walker` sheet, and everything that works for a sheet works for it.

Two consequences worth knowing:

- a doll weighs nothing in the project file (the recipe is eight numbers), and the
  game draws it itself, so the exported HTML does not grow;
- an imported sheet still wins: if you picked one for that character, the doll is
  kept but not shown, and the card says so.

The layers, in the order they are drawn: hair that hangs behind the face, legs,
boots, body, arms and sleeves, head and eyes, hair in front. A doll uses five
colours — skin, hair, garment, trousers, and the ink of the eyes and the boots.

### The letter a voice used to have

Every character may carry one letter, `voice`, as `"M"`, `"F"`, `"N"` or absent.
The speech it named is gone: nothing reads it, and a project that carries it loads
and exports exactly like one that does not. The field stays in the format because
the files written before it was removed still have it, and the loader keeps the
value, so a round trip through the editor does not lose it.

```json
{ "id": "p2", "kind": "farmer", "x": 6, "y": 4, "lines": ["Good day."],
  "doll": { "body": "F", "hair": "long" }, "voice": "F" }
```

## Pictures: any size, fitted

A **picture** is a PNG that is not a sprite: a logo, a title card, a map of the
kingdom. It has no grid and no frames, so the format is short.

| what | rule |
| --- | --- |
| file | PNG, RGBA, 8 bit, not interlaced |
| size | any, up to 4096 pixels a side |
| weight | under about 6 MB of file |
| how many | 40 per project |

The size is read from the file's own header when it is imported — nobody types
numbers, and the drawing is fitted from the real pixels. In a scene a picture is
drawn inside the frame in one of three ways:

- **contain** — the whole picture, centred, the same shape it was drawn in;
- **cover** — it fills the frame and the edges are cropped, with no black bands;
- **stretch** — it takes the frame and changes shape; use it only when you mean it.

Nothing is ever smoothed (`imageSmoothingEnabled = false`), so a one pixel line in a
small logo stays one pixel when the picture grows to fill a handheld's screen. The
same PNG becomes the logo of the title screen: Rules → the opening → *The title of
the menu*.

A picture travels inside the project file as a data URL, the way a sprite sheet
does, so an exported game is still one HTML file and a project opened on another
machine is still complete.

## Ground and other art

Ground tiles are not imported: they are drawn by the program, one function per
ground in `src/shared/art.ts`, and adding one means adding a definition to
`TILES` and a drawing next to the others. That is deliberate: a ground tile is
not just a picture, it is also a collision shape, and the two must come from the
same numbers.

## A mount is a sheet like any other

A vehicle is the same 16 × 24 sheet as a chest: nothing new to learn. What the
sheet cannot say is **how high the rider sits on it**, because that is a number
about the drawing, not about the file. The two mounts that come with the app carry
their own: the horse at ten pixels above the floor, the boat at two.

An imported mount puts the rider at ground level — standing on the roof, in other
words. The cure is to draw the saddle where the ground would be, or to use a
drawing whose bottom edge is the top of the back; the maker does not guess, because
a wrong guess is worse than an obvious one.

The rest of a mount is ordinary: it blocks the way with its feet box, it is placed
and moved like a villager, and the ride — speed, floats — is data on the character,
so it survives a save and costs nothing in the project file.

## The finish does not touch your art

The rules can put the whole game through a finish — eight colours like a Color
screen, four greens like a Game Boy — and it is worth knowing where that happens,
because it decides what you are allowed to draw.

The pass runs on the **finished frame**, on its way to the window: the world is
drawn at 320 × 224, each pixel is matched to the nearest ink, and the result is
scaled up. Your PNG is never rewritten, never re-saved, never quantised on import.
A sheet you think is too subtle for a palette still looks subtle when the finish
is off, and when it is on you are seeing what a player with that finish would see —
which makes it a check you can run on purpose, not a trap.

Two practical consequences. Draw as you like while the finish is **Clean**: the
maker does not punish a hundred shades. And if you intend to ship with a finish,
look at your art with it on before you commit to it — a colour that sits between
two inks dithers, and a colour that sits on one ink merges with whatever shares it.

The finish is per project, not per sheet: there is no way for one sprite to opt
out, so a graphic that only works unfiltered is a graphic that needs the finish
turned off for the whole game.

## Checklist

- [ ] PNG, RGBA, 8 bit, not interlaced.
- [ ] 48 × 96 for anything that walks, 16 × 24 for anything that stays.
- [ ] Four rows in the order down, left, right, up; three columns still, A, B.
- [ ] Feet on the bottom edge of the cell, head above it.
- [ ] Drawn at 1×, no anti-aliasing on the outline.
- [ ] Transparent background, nothing hidden outside the cells.
