// The game as a cartridge: a file a handheld library can hold.
//
// RetroArch does not run HTML, so this is the same engine wrapped the way a
// libretro core wants it: a folder with an entry script, the project as JSON
// beside it, a package.json that names the entry, and an empty `.jsg` marker so
// ES-DE lists one file per game. Zipped, that folder is a `.jsgame`, which is
// what a frontend accepts as content.

import type { Project } from './doc'
import { safeFileName } from './export-html'
import { zip, type ZipEntry } from './zip'

/** The picture the cartridge draws at: 20 by 18 tiles of 16 pixels, one pixel each. */
export const CARTRIDGE_WIDTH = 320
export const CARTRIDGE_HEIGHT = 288

const encoder = new TextEncoder()

function text(content: string): Uint8Array {
  return encoder.encode(content)
}

const README = `Reading a cartridge
====================

This folder is a game made with Lazy RPG Maker, packed for a libretro
frontend: RetroArch, or EmulationStation with the jsgame-libretro core.

  index.js     the game (the engine and nothing else; the world is in game.json)
  game.json    the world: maps, characters, dialogues, songs, the rules
  package.json names index.js as the entry, and the size of the picture
  *.jsg        an empty marker, so a frontend can list one file per game

Put the folder, or the .jsgame this came from, where your frontends look for
content and refresh the list:

  RetroArch      Main Menu > Load Content > the folder, or the .jsgame
  ES-DE, Batocera, Knulli, ROCKNIX
                 roms/jsgames/ then "Update Gamelists"

The game saves in its own menu. A handheld cannot snapshot a running JavaScript
engine, so there are no save states and no rewind: the save is the one the game
writes, and the frontend keeps it with the rest of the save RAM.
`

export interface Cartridge {
  /** The files of the folder, in the order they belong in the archive. */
  files: ZipEntry[]
  /** The same files as one `.jsgame`, which is what a frontend is given. */
  archive: Uint8Array
  /** The name the archive should be saved under. */
  fileName: string
}

/**
 * Packs a project and the bundled cartridge engine into a cartridge.
 *
 * `runtime` is `out/runtime/cartridge.js`; it becomes `index.js` here, unchanged,
 * so the game a handheld runs is the game a browser runs.
 */
export function buildCartridge(project: Project, runtime: string): Cartridge {
  const slug = safeFileName(project.name).toLowerCase()
  const json = JSON.stringify(project)
  const files: ZipEntry[] = [
    {
      name: 'package.json',
      data: text(
        `${JSON.stringify(
          {
            name: slug,
            version: '1.0.0',
            private: true,
            description: `${project.name}, made with Lazy RPG Maker`,
            main: 'index.js',
            jsgame: { width: CARTRIDGE_WIDTH, height: CARTRIDGE_HEIGHT }
          },
          null,
          2
        )}\n`
      )
    },
    { name: 'index.js', data: text(runtime) },
    { name: 'game.json', data: text(json) },
    // An empty marker is all a frontend needs to scan one file per game.
    { name: `${slug}.jsg`, data: text('') },
    { name: 'README.txt', data: text(README) }
  ]

  return {
    files,
    archive: zip(files),
    fileName: `${safeFileName(project.name)}.jsgame`
  }
}
