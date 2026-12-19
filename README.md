# Lazy RPG Maker

A top-down role playing game maker in the style of the Game Boy Color and of the
16-bit machines after it. It runs on Linux, Windows and Android, it works offline,
and the games it makes are single files that run in a browser or on a handheld.

The editor also runs in a browser, with nothing to install:
**<https://toctocduck.github.io/lazy-rpg-maker/>**

![The editor, with the lazy village open](screenshots/editor.png)

## What a game is made of

A game is a list of **scenes**: the village, the meadow, the cave, the deck of a
ship. Each scene has its own map, its own people, its own doors and its own named
areas, and the editor paints one at a time, the way GB Studio keeps its scenes.

On a map you paint one of twenty-six grounds — the lawn and the street, the walls
of a cave and of a castle, a mountain of raw rock with its bones and its fossils, a
railing in its three pieces — place characters,
vehicles, props and decorations, and connect scenes with **portals** — doors,
stairs, caves, tunnels, elevators, teleport circles, the edge of the map, trains,
ferries, buses, taxis and ships with their own deck. A portal asks for the scene and
the cell it comes out in, on a map of that scene.

The editor is one window whose bar has two buttons — **Scene**, the map you paint,
and **Quests**, the errands you write — with the six other views behind **More**.
There is a palette you can filter, five tools that are five pictures in a row —
**B**, **G**, **Z**, **E**, **M**, each named on hover and holding no width of its
own — a **Checks** button in the header that counts
what the checks found, a rectangle tool that copies a block of the map with its
people and its doors, an undo that says what it is about to take back — and Ctrl+K,
one field that reaches a scene, a thing to place, a rule or a command without
leaving the one you are on.

An errand is a list and a sentence: pick *Bring*, write *3 mushrooms to Nonna -> 10
coins*. The line is read as it is typed — whatever it cannot find, it offers to make
on the spot — and the same checks the **Checks** button runs say whether the errand
can be finished.

![The errands, written in one line](screenshots/quests.png)

The story itself is written the same way, one line per chapter: *The key in the chest
@ The village: bring 1 Old key to Mage*. The place after the `@` is one of your
scenes and what comes after the `:` is what the chapter asks; the panel says what the
line means before anything is written, and the name is the key, so a name the world
already has is that chapter said differently. One more click writes the errand the
sentence describes, and a chapter opens when the one before it ends: the journal of
the game names the chapter the player is in.

![The chapters, written in one line](screenshots/chapters.png)

A character has lines, or a whole **conversation** with answers, gates and
consequences; give a neighbour one of the areas of the map and it **walks about**
in it, one tile at a time, the way the villagers of the games we grew up in do.
The world can hold **flags**, **quests** with their three speeches
and a reward, an **inventory** with items and coins, **cutscenes** built step by
step, an **opening** with cards of words and pictures, a **menu** with three save
slots, a clock with day and night, a journal, a **farm** with seasons, crops and
energy, and one of six **combat** mechanics taken from games of the era.

Every drawing is made by the program, four colours at a time, so a project needs no
assets to start. Your own sprite sheets and pictures can be imported in the two
sizes described in [docs/ASSET-FORMAT.md](docs/ASSET-FORMAT.md) — and a PNG that
carries *many* sprites side by side is cut along its transparent gaps: the app
finds each sprite, shows a preview, and asks which shelf it belongs to (or the
name of a new one).

![Playing the lazy village](screenshots/play.png)

## Run it

Needs Node 22 or newer.

```bash
npm install
npm run dev        # development, reloads on change
./run.sh           # build once, then open it like a normal program
```

Packages for the desktop:

```bash
npm run dist:linux   # AppImage and .deb
npm run dist:win     # installer and portable exe
```

The editor also runs on an Android tablet: `./scripts/build-android.sh` builds the
APK, and [docs/ANDROID.md](docs/ANDROID.md) has the details.

## Export a game

*Export game* writes the whole project as one of three files:

| Export | File | For |
| --- | --- | --- |
| A web page for a computer | `game.html` | one file to double click or to put on a site |
| A web page for a phone | `game-phone.html` | the same game, no zooming, the pad on the glass |
| A cartridge for a handheld | `game.jsgame` | RetroArch through the jsgame-libretro core, ES-DE, Batocera, Knulli, ROCKNIX |

No install and no internet are needed to play any of them. Saves live in the
browser, and a save can also be written to a JSON file. See
[docs/RETROARCH.md](docs/RETROARCH.md) for the cartridge.

## To do

The work that has been agreed and is not in yet, in the order it was agreed. Each
line is one commit, or a short series of them, and each one is judged by the same
question: does a person who has never read anything get there on their own?

**The panels of the palette**

- [x] A shelf of the maker's own: a group of assets kept under the hand, beside the
      four that come with the program.
- [x] A panel taken out of the column, dragged by its title, resized by its corner,
      and remembered where it was left.
- [x] A single shelf taken out on its own (the four, the buildings, the imported
      sprites, the shelves of one's own): the pin in each shelf's heading takes
      that shelf out alone, and its place is remembered like a panel's.
- [x] Dragging a thing from a shelf onto the map. Pressing it and then pressing the
      cell stays the ordinary way: a drop is that same press, in one gesture.
- [x] Three layouts to choose from in the Preferences — *Column* (today), *Panels*
      and *Minimal* — so a person coming from another maker finds their desk.
      *Panels* takes the four groups out of the column and lays them as a mosaic of
      windows over the map, each one where it is dragged and sized afterward;
      *Minimal* gives the map the whole width and keeps the palette as a drawer
      behind a button in the header, which also closes on a press outside it.
      The choice is written down with the other preferences and is there when the
      window opens again.
- [x] The chapter of `docs/MANUAL.md` that covers all of it, with screenshots.
      *21.1 The layout of the desk* (§21.1, linked from the chapter on painting)
      tells the three desks in words and shows *Panels* and *Minimal* as the
      program drew them: `scripts/screenshots.mjs` writes the two pictures with
      the same run that refreshes the ones in this file, by choosing the layout
      in the window like a person would. The manual had no pictures before this
      chapter: these two are the first.

**Sets of cutscenes**

- [x] An `emote` step: a sign over a head for a moment — `!`, `?`, `♥`, `…` — which
      is the whole of the "the monster noticed you" of the games this one is shaped
      after. The sign is drawn in `shared/art.ts` as a bubble of paper with the
      mark in ink inside it, hung from the top of the head of the character it
      names, with a rise through the step and a fade at the end of it.
- [x] A `fight` step: a battle in the middle of a script, which resumes when the
      battle ends. It *adds to* the worlds that exist: talking to a foe that has no
      script still starts the fight the way it does today. A scripted battle is not
      followed by the battle scene of the foe, because the script is already saying
      what happens next; and a foe that cannot fight costs the step nothing.
- [x] A new optional field on a character: the scene that plays when the hero faces
      it. Read as absent when missing, so nothing is migrated. It plays once, the
      first time the hero presses the action key on that character, and after it
      the card's own talk is what the key does; a save remembers the meetings that
      have happened, and forgets the ones of people who no longer have a scene.
- [x] A `play-as` step: from that step on the player walks as somebody of the
      scene, the way Max Payne 2 hands the player another body for a chapter. The
      body is taken where it stands — its cell and its facing — and the drawing,
      the name and the feet are its own, because the hero is drawn from the card
      its id names; the walk obeys that card, so a body of dry land stops at the
      water. A ride is dropped, a saddle being no body. Somebody who is not in the
      scene changes nothing and says nothing, and a name no scene of the world has
      is dropped when the file is read. The body travels in the save, so a chapter
      is not undone by closing the window: `heroId`, in `shared/save.ts`.
      `test/play-as.test.ts` holds the new body, its walk, the save that carries
      it, the step that names a stranger, and the old behaviour where no step is
      there; the step is in the list of a scene with that scene's people to choose
      from, and it is named there.
- [x] Five recipes made of steps, two fields each, the rest pre-filled: *Fight*,
      *Encounter*, *Conversation*, *Arrival*, *Gift*. Reachable from a scene, under the
      list of its steps, and from a **Make the fight** button on the character, which
      writes the fight and gives it to that person as the scene of a first meeting.
      They live in `renderer/src/recipes.ts` and write ordinary steps, so a recipe is
      a starting point and nothing more.

**The party**

- [x] `state.party`: the people who walk with the hero, in the order they walk,
      the hero first. It is the player's and not the world's — a scene changes it
      and a place cannot — and it travels in the save as `SaveData.party`.
- [x] Two steps of a cutscene, `join` and `leave`, with a *Who* and nothing else.
      A join puts the person behind the hero and takes them out of the place: not
      drawn twice, not in the way, not talked to. A leave puts them back in the
      cell the line had them in. A step that names a body the world no longer has
      is dropped by the file reader, groups and all, the way a gate that names a
      flag nobody wrote is dropped.
- [x] The line itself, cell for cell, in `state.line`: the queue of the cells the
      hero has just left, most recent first. Each follower stands on one of them,
      so it steps into the cell the one in front of it has just left, one cell per
      beat — the beat being the cell of the hero. A corner is turned on the corner
      cell like the body of a snake, nobody in the line is ever inside a wall or on
      the hero, and a hero who doubles back over its own tail puts the row behind
      itself again instead of walking through it.
- [x] The drawing: `partyLine` answers who walks where, and `shared/render.ts`
      draws each of them from its own card — its doll or its sheet, its facing, its
      walk — y-sorted with the rest of the scene, under the hero, inside the cut of
      the world and so under every box of the game.
- [x] A save written in the middle of a walk comes back with the same party, and
      the line is rebuilt in a straight row behind the hero, skipping the cells a
      body may not stand on. `test/party.test.ts` asks the six things the feature
      promises: the join and the place it empties, the cells the followers walk in,
      the corner, the walls, the save in the middle, and the stranger.

**Themes**

- [x] Five familiar palettes, each a tint the window does not have today: *Maker MV*
      (blue, square corners), *Millennium* (the grey of the windows of 1999), *Game
      Boy* (four greens), *Famicom* (red on grey), *Super Famicom* (lavender). They
      carry the corners too: a theme may say `--radius`, the dialogs, the windows,
      the tabs and the tiles read it, and a palette that says nothing about corners
      leaves the window with its own.
- [x] The list of themes split in *Schemes* and *Familiar*, and a test that fails a
      new theme that only copies an old one. The list in the Preferences is two
      `optgroup`s, and under it a legend of two rows: the seven schemes as circles,
      and the five familiar desks as dots wearing their own corners, because a desk
      is known by its corners too. `prefs.ts` says which family each theme is in and
      exports the two lists; `test/theme-list.test.ts` asks the window for the two
      groups, their names and their dots, and `test/logic.test.ts` refuses a second
      theme with another one's ten colours — the same promise, kept where a theme is
      added.

**The tools of the palette**

- [x] Two more pictures beside the five: **Line** paints a straight stroke of the
      picked ground while it is chosen — a road, a wall of rock, a row of railing in
      one press — and **Pick** takes the ground of a cell as the brush, so the stone
      of a road you like is one click away. `shared/stroke.ts` holds the line, so a
      drag that changes its mind takes back what it drew instead of leaving a trail.

**The picture of the game**

- [x] The hearts in a bar of their own: one tile at the top of the window, painted
      in the colours of the boxes, with the world drawn under it. Nothing of the map
      lies under the health of the hero any more, and a camera that walks past the
      top of a map cannot paint over the strip either. With no hearts there is no
      bar, and the map keeps the whole window.
- [x] The edge of the map as the edge of the picture: a person or a door left past
      it — a scene made smaller after they were put down — is not drawn, and a
      person cannot be dropped there, so a desk that lost its size cannot leave
      furniture floating in the dark.
- [x] A chair with four views, and the person who sits in it: the four views are
      one picture facing the room, one seen from behind and the two profiles, and
      the sitter takes the facing of the seat, loses the legs at the seat line and
      is drawn after the chair, in the game and on the desk alike.
- [x] A door that stands in a wall: the mouth of a cave cut into a cliff, a gate in
      the rock, a door in the side of a house. Those cells are solid, so the hero
      never stands on the portal — walking into it is the whole gesture. The far end
      may stand in a wall too, and the trip then ends on the first free cell beside
      it, in front of the door, so a cave mouth that leads to a cave mouth cannot
      bury the hero in the stone. `test/doors.test.ts` holds the six cases.
- [x] A mountain of raw rock, which the palette could not paint: **Cliff face** is
      rock as it broke, in six faces placed by the seed, with no courses and a
      pixel of clearance from every edge of the cell; **Cliff with bones** and
      **Cliff with fossils** are the same mountain with a bone half out of the
      stone and the spiral of an ammonite in it. The three fill their cell and
      block the way, like the cut stone beside them.

- [x] The light and the weather of a scene: **black and white, like a noir** puts
      the whole window through a grey filter while the hero is there, and **rain**
      falls over everything in two frames of short dashes. Both belong to the
      scene and not to the game, both are set in the Scenes tab, and both are
      chosen with a word — `look: 'noir'`, `weather: 'rain'` — so a city in grey
      can stand beside a meadow in colour. `test/noir.test.ts` holds the greys and
      the two frames.

- [x] The action key of a neighbour, on every cell he touches: the four corners
      count as well as the four sides, and so does the cell of his hat, because
      every drawing is a tile and a half tall. `nearbyOf` in `shared/game.ts` asks
      the eight cells around the hero after the cell in front, so a thing in front
      still wins. `test/talk-sides.test.ts` holds the sides, the corners, the hat
      and the neighbour a flag is hiding.

- [x] The name under the box is the name of the person: their own, then the name
      of their sheet, and only then the kind of thing they are. A piazza of five
      people called "Farmer" was what the engine said, because it read the drawing
      and forgot the card. `nameOf` was already the answer and the engine was not
      asking it; now it does, in a line, in a conversation and in an errand.
      `test/speaker-name.test.ts` holds the four cases.

- [x] A title is never cut: the card of a chapter, the card of a place and the
      opening measure their words on more than one line, in the biggest size that
      fits the lines the card can hold, and the card grows to hold them. A break
      written in the text is kept as a break. `titleBlock` in `shared/render.ts`,
      manual 17.1, and `test/title-wrap.test.ts`.

- [x] A world holds a chapter at a time: four hundred scenes, two hundred errands,
      two hundred and forty conversations and pictures, a hundred and twenty-eight
      flags, sixty-four plots. A story of a hundred and forty-nine chapters told
      **one chapter per scene** needs every one of them.
- [x] A world holds the size of a long game: a hundred errands, a hundred and
      twenty conversations and pictures, two hundred scenes, sixty-four flags and
      forty plots. The numbers were the size of a meadow with three errands, which
      a story of a hundred and forty-nine chapters cannot fit into. `test/caps.test.ts`
      holds the new numbers and the rule that an oversized file keeps the first of
      each.

- [x] A door that does not open: a new kind of portal, drawn as a door with a
      board nailed across it, which stands in a wall, costs no trip and says one
      of its lines at each press — "Chiusa, nessuno in casa", "Casa occupata,
      meglio andare". Every house on a map can have a door now, and the ones that
      are nobody's business answer instead of being a blank wall. The wizard asks
      only for the lines; `test/shut-door.test.ts` holds the bump, the lines in
      order and the door that says something even when nobody wrote a line.

**The people of the story**

- [x] An album of the characters, the pokédex of a story told in a hundred and
      forty-nine chapters: **C** opens a card over the game — a portrait on the
      left and the words on the right — and the arrows turn from one person to
      the next. A card appears when the hero **meets** somebody: a word, a scene
      that makes them appear, or simply walking up to them. The people still to
      meet stand as grey question marks, so the book says how many are left and
      not who they are, and the cards keep the order the meetings happened. The
      portrait is a picture of the world drawn big in whole pixels, 48 to 64 a
      side, with the person itself drawn instead when there is none; the notes
      are gates like every other, so a card fills up as the story goes, and a
      note whose gate names nothing is dropped by the file reader. The album
      travels in the save. `test/dossier.test.ts` holds the meeting, the question
      mark, the unlocked line, the broken gate, the two lines of the note and
      the save; the album is among the screens `test/render.test.ts` keeps inside
      the frame, and manual 13.1 tells it in words.

**The checks**

- [ ] The four finishes of the screen want a pass of their own. Today each one
      quantises every pixel to the inks of a portable with an ordered dither and
      no eye for what a pixel belongs to, so the outline of a sprite can take an
      ink of the grass behind it and a red roof can come out the colour of the
      wall under it. A finish has to keep the shape: dither inside a band, never
      across an edge, and let the ink of a thing be the ink of that thing. Until
      then a game is played with `finish: 'none'`, which is what the grey of a
      noir and the rain already assume.
- [ ] A check for the finish of the screen (GBC, Game Boy, SNES, GBA) that says when
      two things on the map have become the same colour, with a **Fix it** that
      changes the finish or clears the cell.

**Languages**

- [ ] `locales/it.xml` is at 30 phrases of 1580. The page writes them (the pencil
      beside the language in the Preferences); `npm run i18n:check -- --strict` goes
      green the day it is complete.
- [ ] The export does not carry the `game` section (45 phrases: "The bag is full",
      "Gotcha!"): an HTML game, a phone game and a `.jsgame` speak English only.
- [ ] The desktop side of the page of the texts is covered by the typecheck alone,
      because the end-to-end test drives the web build. It wants one run by hand:
      the pencil opens a window, Save writes `userData/locales/<code>.xml`, and
      reopening the program finds the language there.

## Documentation

| Document | What it covers |
| --- | --- |
| [docs/MANUAL.md](docs/MANUAL.md) | the manual: every window, every field, the controls, the formats, the problems |
| [docs/ASSET-FORMAT.md](docs/ASSET-FORMAT.md) | sprite sheets and pictures |
| [docs/MUSIC-FORMAT.md](docs/MUSIC-FORMAT.md) | a song inside the project file |
| [docs/STORY-FORMAT.md](docs/STORY-FORMAT.md) | conversations, flags, quests and the story map |
| [docs/RETROARCH.md](docs/RETROARCH.md) | the cartridge and the cores that run it |
| [docs/ANDROID.md](docs/ANDROID.md) | the editor on a tablet |
| [docs/PAGES.md](docs/PAGES.md) | the version in a browser, how it is published and what the host allows |
| [CREDITS.md](CREDITS.md) | the code and art reused, with their licences, and the works that inspired this one |

## Tests

```bash
npm run typecheck    # strict TypeScript
npm test             # unit tests
npm run test:e2e     # drives the real application
```

## Licence

MIT. See [LICENSE](LICENSE). The licence texts of the works this program reuses are
in `LICENSES/`, and what was taken from each is in [CREDITS.md](CREDITS.md).

This is not a fork of [RPG Paper Maker](https://github.com/RPG-Paper-Maker/RPG-Paper-Maker):
that licence forbids redistribution, so this is an independent implementation, with
no code, asset or data from it.
