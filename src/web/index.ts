// The game, as it runs inside the exported HTML file.
//
// Everything it needs is on the page: the project data in a JSON block, the
// drawing code in shared/render.ts, the movement in shared/game.ts and the
// controller handling in shared/gamepad.ts. Build this file once with
// `npm run build` and it is pasted into every game you export.

import { normalizeProject, type Project } from '../shared/doc'
import {
  advance,
  bagKey,
  closeBag,
  createState,
  openBag,
  talk,
  type GameState
} from '../shared/game'
import { Controller } from '../shared/gamepad'
import { chooseViewport, drawScene, sceneHeight, sceneWidth } from '../shared/render'

const TALK_KEYS = new Set(['Enter', 'NumpadEnter', 'Space', 'KeyE'])
const BAG_KEYS = new Set(['KeyI'])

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
  const project: Project = loaded

  const foundContext = canvas.getContext('2d')
  if (!foundContext) return
  const context: CanvasRenderingContext2D = foundContext

  const state: GameState = createState(project)
  const controller = new Controller()
  let talkQueued = false
  let bagQueued = false
  let previous = 0
  let scale = 1
  let cols = 20
  let rows = 14

  function resize(): void {
    const viewport = chooseViewport(window.innerWidth, window.innerHeight)
    scale = viewport.scale
    cols = viewport.cols
    rows = viewport.rows

    const options = { cols, rows, scale, now: 0 }
    canvas.width = sceneWidth(options)
    canvas.height = sceneHeight(options)
    canvas.style.width = `${canvas.width}px`
    canvas.style.height = `${canvas.height}px`
  }

  function frame(now: number): void {
    const seconds = previous ? (now - previous) / 1000 : 0
    previous = now

    const sample = controller.sample()
    if (bagQueued || sample.bag) {
      bagQueued = false
      if (state.bagOpen) closeBag(state)
      else openBag(state)
    }
    if (talkQueued || sample.talk) {
      talkQueued = false
      talk(state, project)
    }
    advance(state, project, sample.input, seconds)
    drawScene(context, project, state, { cols, rows, scale, now })
    requestAnimationFrame(frame)
  }

  window.addEventListener('resize', resize)
  window.addEventListener('keydown', (event) => {
    if (state.bagOpen) {
      event.preventDefault()
      if (!event.repeat) bagKey(state, project, event.code)
      return
    }
    if (BAG_KEYS.has(event.code)) {
      event.preventDefault()
      if (!event.repeat) bagQueued = true
      return
    }
    if (TALK_KEYS.has(event.code)) {
      event.preventDefault()
      if (!event.repeat) talkQueued = true
      return
    }
    if (controller.key(event.code, true)) event.preventDefault()
  })
  window.addEventListener('keyup', (event) => {
    controller.key(event.code, false)
  })

  resize()
  requestAnimationFrame(frame)
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', start)
} else {
  start()
}
