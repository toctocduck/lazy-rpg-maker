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

On a map you paint one of seventeen grounds, place characters, vehicles, props and
decorations, and connect scenes with **portals** — doors, stairs, caves, tunnels,
elevators, teleport circles, the edge of the map, trains, ferries, buses, taxis and
ships with their own deck. A portal asks for the scene and the cell it comes out in,
on a map of that scene.

The editor is one window whose bar has two buttons — **Scene**, the map you paint,
and **Quests**, the errands you write — with the six other views behind **More**.
There is a palette you can filter, a **Checks** button in the header that counts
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
assets to start. Your own sprite sheets and pictures can be imported, in two sizes
described in [docs/ASSET-FORMAT.md](docs/ASSET-FORMAT.md).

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
