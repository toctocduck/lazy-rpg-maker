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
  closeJournal,
  createState,
  creatorKey,
  menuConfirm,
  menuEntries,
  journalKey,
  menuMove,
  openBag,
  openJournal,
  openPause,
  pauseKey,
  pickKey,
  resumeFrom,
  startOpening,
  talk,
  type GameState
} from '../shared/game'
import {
  browserStorage,
  captureSave,
  localSlots,
  localStore,
  saveKey,
  saveNow
} from '../shared/save'
import { askForSaveFile, downloadSave } from '../shared/save-file'
import { Controller } from '../shared/gamepad'
import { createOnScreenPad, touchOnly } from '../shared/pad'
import { musicTick, stopMusic } from '../shared/sound'
import {
  chooseViewport,
  drawScene,
  menuHitTest,
  sceneHeight,
  sceneWidth
} from '../shared/render'

const TALK_KEYS = new Set(['Enter', 'NumpadEnter', 'Space', 'KeyE'])
const BAG_KEYS = new Set(['KeyI'])
const JOURNAL_KEYS = new Set(['KeyJ'])
const UP_KEYS = new Set(['ArrowUp', 'KeyW'])
const DOWN_KEYS = new Set(['ArrowDown', 'KeyS'])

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

  // The save lives in this browser, under the name of this game: open the file
  // twice and the menu offers to carry on where the last game was left.
  const state: GameState = createState(
    project,
    localStore(saveKey(project), browserStorage()),
    localSlots(saveKey(project), browserStorage())
  )
  startOpening(state, project)
  const controller = new Controller()
  let talkQueued = false
  let bagQueued = false
  let journalQueued = false
  let menuQueued = false
  let previous = 0
  let scale = 1
  let cols = 20
  let rows = 14

  // A phone has no arrow keys: the pad on the glass turns a finger into the
  // keys the engine already listens for.
  const pad = createOnScreenPad()
  if (touchOnly()) {
    pad.show()
    // The picture is fitted above the pad, not under it.
    document.body.style.paddingBottom = `${pad.reserve()}px`
    document.body.style.boxSizing = 'border-box'
  }

  function resize(): void {
    const room = pad.reserve()
    const viewport = chooseViewport(window.innerWidth, Math.max(160, window.innerHeight - room))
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
    if (menuQueued) {
      menuQueued = false
      openPause(state, project)
    }
    // The engine cannot touch a disk: it asks, and the page answers.
    if (state.fileTask === 'save') {
      state.fileTask = null
      downloadSave(project, captureSave(state))
    } else if (state.fileTask === 'load') {
      state.fileTask = null
      void askForSaveFile().then((data) => {
        if (data) resumeFrom(state, project, data)
      })
    }
    if (sample.menu) openPause(state, project)
    if (bagQueued || sample.bag) {
      bagQueued = false
      if (state.bagOpen) closeBag(state)
      else openBag(state)
    }
    if (journalQueued) {
      journalQueued = false
      if (state.journalOpen) closeJournal(state)
      else openJournal(state, project)
    }
    if (talkQueued || sample.talk) {
      talkQueued = false
      talk(state, project)
    }
    advance(state, project, sample.input, seconds)
    drawScene(context, project, state, { cols, rows, scale, now })
    musicTick(state, project)
    requestAnimationFrame(frame)
  }

  window.addEventListener('resize', resize)
  // A phone has no arrow keys: the menu is the one screen it can use, so a tap
  // on a door chooses it.
  canvas.addEventListener('pointerdown', (event) => {
    const run = state.menu
    if (!run) return
    const box = canvas.getBoundingClientRect()
    // A tap arrives in the page's pixels: back to the world's own.
    const x = ((event.clientX - box.left) / box.width) * (canvas.width / scale)
    const y = ((event.clientY - box.top) / box.height) * (canvas.height / scale)
    const choice = menuHitTest(state, { cols, rows }, x, y)
    if (!choice) return
    menuMove(state, menuEntries(state).indexOf(choice) - run.index)
    menuConfirm(state, project)
  })
  // Leaving the page is the last moment a save can be written, and on a phone
  // it is often the only one worth having.
  window.addEventListener('pagehide', () => {
    saveNow(state)
    // A closed tab is a silent one: no fade to wait for.
    stopMusic()
  })
  window.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') saveNow(state)
  })
  window.addEventListener('keydown', (event) => {
    // The maker of heroes is a screen of its own: every key belongs to it.
    if (state.creator) {
      event.preventDefault()
      if (!event.repeat) creatorKey(state, project, event.code)
      return
    }
    if (state.pick) {
      event.preventDefault()
      if (!event.repeat) pickKey(state, project, event.code)
      return
    }
    if (state.pause) {
      event.preventDefault()
      if (!event.repeat) pauseKey(state, project, event.code)
      return
    }
    if (state.menu) {
      event.preventDefault()
      if (event.repeat) return
      if (UP_KEYS.has(event.code)) menuMove(state, -1)
      else if (DOWN_KEYS.has(event.code)) menuMove(state, 1)
      else if (TALK_KEYS.has(event.code)) menuConfirm(state, project)
      return
    }
    if (state.bagOpen) {
      event.preventDefault()
      if (!event.repeat) bagKey(state, project, event.code)
      return
    }
    if (state.journalOpen) {
      event.preventDefault()
      if (!event.repeat) journalKey(state, project, event.code)
      return
    }
    if (BAG_KEYS.has(event.code)) {
      event.preventDefault()
      if (!event.repeat) bagQueued = true
      return
    }
    // In a page of its own there is nothing Escape could close but a menu, so
    // both it and M open the menu; in the editor Escape still means "go back".
    if (event.code === 'KeyM' || event.code === 'Escape') {
      event.preventDefault()
      if (!event.repeat) menuQueued = true
      return
    }
    if (JOURNAL_KEYS.has(event.code) && project.journal.enabled) {
      event.preventDefault()
      if (!event.repeat) journalQueued = true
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
