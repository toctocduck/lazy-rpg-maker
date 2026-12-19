// The game as a cartridge: the same loop as the exported page, but the project
// comes from a file beside the script instead of a block in the page, and there
// is no page to measure — a handheld has one screen and RetroArch scales it.
//
// This is what `index.js` in a `.jsgame` folder is. The frontend provides the
// canvas, the frame clock, the sound, the keys and a Gamepad API fed from the
// RetroPad; nothing here knows that a core is underneath.

import { normalizeProject, type Project } from '../shared/doc'
import { chooseViewport } from '../shared/render'
import { registerLanguage, setLanguage } from '../shared/i18n'
import { catalogOf, parseLocale } from '../shared/locales'
import { GameLoop } from './game-loop'

/** The size the game is drawn at: 20 by 18 tiles of 16 pixels, one pixel each. */
const CORE_WIDTH = 320
const CORE_HEIGHT = 288

async function readProject(): Promise<Project | null> {
  try {
    const response = await fetch('game.json')
    if (!response.ok) return null
    return normalizeProject(await response.json())
  } catch {
    return null
  }
}

/**
 * The language of the game, when the cartridge carries one: `locale.json` sits
 * beside `game.json`, and a cartridge without it speaks English.
 */
async function speakCartridgeLanguage(): Promise<void> {
  try {
    const response = await fetch('locale.json')
    if (!response.ok) return
    const given = (await response.json()) as { code?: string; name?: string; xml?: string }
    if (!given.code || !given.xml) return
    registerLanguage(given.code, given.name ?? given.code, catalogOf(parseLocale(given.xml)))
    setLanguage(given.code)
  } catch {
    // A broken language file is a game that speaks English, not one that stops.
  }
}

async function start(): Promise<void> {
  // In a core every id answers with the display canvas: asking for "game" is
  // how a game finds the screen it is allowed to draw on.
  const canvas = document.getElementById('game') as unknown as HTMLCanvasElement | null
  if (!canvas) return

  const project = await readProject()
  if (!project) {
    console.error('The cartridge is broken: game.json is missing or unreadable.')
    return
  }
  await speakCartridgeLanguage()

  const loop = new GameLoop(project, canvas, { files: false })
  // The cartridge core draws at a fixed size: the frontend scales the frame.
  loop.setViewport(chooseViewport(CORE_WIDTH, CORE_HEIGHT))
  window.addEventListener('keydown', loop.onKeyDown)
  window.addEventListener('keyup', loop.onKeyUp)
  loop.start()
}

void start()
