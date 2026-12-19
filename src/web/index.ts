// The game, as it runs inside the exported HTML file.
//
// Everything it needs is on the page: the project data in a JSON block, the
// drawing code in shared/render.ts, the movement in shared/game.ts and the
// controller handling in shared/gamepad.ts. The frame itself is the loop in
// ./game-loop.ts, which the cartridge shares. Build this file once with
// `npm run build` and it is pasted into every game you export.

import { normalizeProject, type Project } from '../shared/doc'
import { fitStage } from '../shared/render'
import { createOnScreenPad, fingerFirst, touchOnly } from '../shared/pad'
import { registerLanguage, setLanguage } from '../shared/i18n'
import { catalogOf, parseLocale } from '../shared/locales'
import { GameLoop } from './game-loop'

/** The project travels in a JSON block, so the game is one self-contained file. */
function readProject(): Project | null {
  const block = document.getElementById('project')
  const raw = block?.textContent?.trim()
  if (!raw) return null
  try {
    return normalizeProject(JSON.parse(raw))
  } catch {
    return null
  }
}

/**
 * The language of the game, when the export carried one: the file a translator
 * wrote travels in a JSON block beside the project, and the game speaks it
 * without the player opening any preference. A page without the block speaks
 * English, which is the language the phrases are written in.
 */
function speakPageLanguage(): void {
  const block = document.getElementById('locale')
  const raw = block?.textContent?.trim()
  if (!raw) return
  try {
    const given = JSON.parse(raw) as { code?: string; name?: string; xml?: string }
    if (!given.code || !given.xml) return
    registerLanguage(given.code, given.name ?? given.code, catalogOf(parseLocale(given.xml)))
    setLanguage(given.code)
    document.documentElement.lang = given.code
  } catch {
    // A broken language block is a game that speaks English, not a game that
    // does not open.
  }
}

function start(): void {
  const found = document.getElementById('game')
  if (!(found instanceof HTMLCanvasElement)) {
    document.body.textContent = 'This game file is broken: the canvas is missing.'
    return
  }
  const canvas: HTMLCanvasElement = found

  const loaded = readProject()
  if (!loaded) {
    document.body.textContent = 'This game file is broken: the project data is missing.'
    return
  }

  // The language is chosen before the first frame is drawn, so no phrase is
  // ever shown in the wrong tongue.
  speakPageLanguage()

  // A phone has no arrow keys: the pad on the glass turns a finger into the
  // keys the engine already listens for.
  const pad = createOnScreenPad()
  // A page exported for a phone asks for the pad whatever the browser reports:
  // a tablet with a mouse plugged in still has thumbs.
  const wanted = document.documentElement.dataset.pad === 'always' || touchOnly()
  if (wanted) {
    pad.show()
    // The picture is fitted above the pad, not under it.
    document.body.style.paddingBottom = `${pad.reserve()}px`
    document.body.style.boxSizing = 'border-box'
  }

  const loop = new GameLoop(loaded, canvas)

  function resize(): void {
    // A wide page keeps its pads beside the picture, in the dark: a portrait
    // one gives them a strip at the bottom.
    const wide = window.innerWidth > window.innerHeight * 1.15
    const room = wide ? 0 : pad.reserve()
    if (wanted) {
      document.body.style.paddingBottom = wide ? '0px' : `${pad.reserve()}px`
    }
    // The picture is fitted to the screen: on a phone a whole zoom would leave
    // it in a box, and a box is not a game.
    const stage = fitStage(
      window.innerWidth,
      Math.max(160, window.innerHeight - room),
      window.devicePixelRatio || 1,
      // The picture follows the machine it is opened on, not the export it
      // came from: a phone page on a desk monitor is still a monitor.
      fingerFirst()
    )
    loop.setViewport(stage)
  }

  window.addEventListener('resize', resize)
  window.addEventListener('keydown', loop.onKeyDown)
  window.addEventListener('keyup', loop.onKeyUp)
  // A phone has no arrow keys either: a tap on a menu entry chooses it.
  canvas.addEventListener('pointerdown', (event) => {
    loop.tapMenu(event.clientX, event.clientY, canvas.getBoundingClientRect())
  })
  // Leaving the page is the last moment a save can be written, and on a phone
  // it is often the only one worth having.
  window.addEventListener('pagehide', () => loop.leave())
  window.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') loop.leave()
  })

  resize()
  loop.start()
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', start)
} else {
  start()
}
