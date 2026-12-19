// The loop that runs a game, written once.
//
// Two hosts run games: the exported HTML page, and the cartridge a handheld
// loads through a libretro frontend. They differ in how the picture is made and
// how big it is; everything that decides what happens — the input, the menus,
// the save, the frame — is here, so a game cannot behave differently in the
// two, and a fix lands in both at once.

import type { Project } from '../shared/doc'
import {
  advance,
  bagKey,
  closeBag,
  closeDossier,
  closeJournal,
  dossierKey,
  createState,
  creatorKey,
  menuConfirm,
  menuEntries,
  journalKey,
  menuMove,
  openBag,
  openDossier,
  openJournal,
  openPause,
  pauseKey,
  pickKey,
  resumeFrom,
  startOpening,
  pressKey,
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
import { musicTick, stopMusic } from '../shared/sound'
import { drawScene, menuHitTest, sceneHeight, sceneWidth, type Viewport } from '../shared/render'

const TALK_KEYS = new Set(['Enter', 'NumpadEnter', 'Space', 'KeyE'])
const BAG_KEYS = new Set(['KeyI'])
const JOURNAL_KEYS = new Set(['KeyJ'])
const DOSSIER_KEYS = new Set(['KeyC'])
const UP_KEYS = new Set(['ArrowUp', 'KeyW'])
const DOWN_KEYS = new Set(['ArrowDown', 'KeyS'])

/** The part of a canvas the loop touches: enough for a browser, enough for a core. */
export interface LoopCanvas {
  width: number
  height: number
  style?: { width?: string; height?: string }
  getContext(id: '2d'): CanvasRenderingContext2D | null
}

export interface LoopOptions {
  /**
   * True when the host can hand a file to the player and read one back. A
   * handheld cannot: there the game saves in its own slots.
   */
  files?: boolean
}

export class GameLoop {
  private readonly controller = new Controller()
  private readonly state: GameState
  private talkQueued = false
  private bagQueued = false
  private journalQueued = false
  private dossierQueued = false
  private menuQueued = false
  private previous = 0
  private cols = 20
  private rows = 18
  private scale = 1

  constructor(
    private readonly project: Project,
    private readonly canvas: LoopCanvas,
    private readonly options: LoopOptions = {}
  ) {
    this.state = createState(
      project,
      localStore(saveKey(project), browserStorage()),
      localSlots(saveKey(project), browserStorage())
    )
    startOpening(this.state, project)
  }

  /** The world as it stands, for a host that wants to look. */
  get current(): GameState {
    return this.state
  }

  /**
   * The window the world is seen through. The stage says how many tiles fit,
   * how big a world pixel is drawn, and how big the picture is on the screen:
   * the last two differ on a phone, where the frame is fitted to the glass
   * instead of sitting in it at a whole zoom.
   */
  setViewport(stage: Viewport & { cssWidth?: number; cssHeight?: number }): void {
    const { cols, rows, scale } = stage
    this.cols = cols
    this.rows = rows
    this.scale = scale
    const options = { cols, rows, scale, now: 0 }
    this.canvas.width = sceneWidth(options)
    this.canvas.height = sceneHeight(options)
    if (this.canvas.style) {
      this.canvas.style.width = `${stage.cssWidth ?? this.canvas.width}px`
      this.canvas.style.height = `${stage.cssHeight ?? this.canvas.height}px`
    }
  }

  start(): void {
    this.previous = 0
    requestAnimationFrame(this.frame)
  }

  /** Leaving the page is the last moment a save can be written. */
  leave(): void {
    saveNow(this.state)
    // A closed tab is a silent one: no fade to wait for.
    stopMusic()
  }

  /**
   * A tap on the picture chooses an entry of a menu, because a phone has no
   * arrow keys. Returns true when it landed on something.
   */
  tapMenu(
    clientX: number,
    clientY: number,
    box: { left: number; top: number; width: number; height: number }
  ): boolean {
    const state = this.state
    const run = state.menu
    if (!run) return false
    // A tap arrives in the page's pixels: back to the world's own.
    const x = ((clientX - box.left) / box.width) * (this.canvas.width / this.scale)
    const y = ((clientY - box.top) / box.height) * (this.canvas.height / this.scale)
    const choice = menuHitTest(state, { cols: this.cols, rows: this.rows }, x, y)
    if (!choice) return false
    menuMove(state, menuEntries(state).indexOf(choice) - run.index)
    menuConfirm(state, this.project)
    return true
  }

  onKeyDown = (event: KeyboardEvent): void => {
    const state = this.state
    const project = this.project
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
    if (state.dossierOpen) {
      event.preventDefault()
      if (!event.repeat) dossierKey(state, project, event.code)
      return
    }
    if (BAG_KEYS.has(event.code)) {
      event.preventDefault()
      if (!event.repeat) this.bagQueued = true
      return
    }
    // In a page of its own there is nothing Escape could close but a menu, so
    // both it and M open the menu; in the editor Escape still means "go back".
    if (event.code === 'KeyM' || event.code === 'Escape') {
      event.preventDefault()
      if (!event.repeat) this.menuQueued = true
      return
    }
    if (JOURNAL_KEYS.has(event.code) && project.journal.enabled) {
      event.preventDefault()
      if (!event.repeat) this.journalQueued = true
      return
    }
    if (DOSSIER_KEYS.has(event.code)) {
      event.preventDefault()
      if (!event.repeat) this.dossierQueued = true
      return
    }
    if (TALK_KEYS.has(event.code)) {
      event.preventDefault()
      if (!event.repeat) this.talkQueued = true
      return
    }
    if (this.controller.key(event.code, true)) event.preventDefault()
  }

  onKeyUp = (event: KeyboardEvent): void => {
    this.controller.key(event.code, false)
  }

  private frame = (now: number): void => {
    const context = this.canvas.getContext('2d')
    if (!context) return
    const state = this.state
    const project = this.project

    const seconds = this.previous ? (now - this.previous) / 1000 : 0
    this.previous = now

    const sample = this.controller.sample()
    if (this.menuQueued) {
      this.menuQueued = false
      openPause(state, project)
    }
    // Writing and reading a file are the only things the engine cannot do by
    // itself: it asked, and here the page answers. A cartridge has no page to
    // ask, so the request is dropped rather than left hanging.
    if (state.fileTask) {
      if (this.options.files === false) {
        state.fileTask = null
      } else if (state.fileTask === 'save') {
        state.fileTask = null
        downloadSave(project, captureSave(state))
      } else if (state.fileTask === 'load') {
        state.fileTask = null
        void askForSaveFile().then((data) => {
          if (data) resumeFrom(state, project, data)
        })
      }
    }
    if (sample.menu) openPause(state, project)
    if (this.bagQueued || sample.bag) {
      this.bagQueued = false
      if (state.bagOpen) closeBag(state)
      else openBag(state)
    }
    if (this.journalQueued) {
      this.journalQueued = false
      if (state.journalOpen) closeJournal(state)
      else openJournal(state, project)
    }
    if (this.dossierQueued) {
      this.dossierQueued = false
      if (state.dossierOpen) closeDossier(state)
      else openDossier(state, project)
    }
    if (this.talkQueued) {
      this.talkQueued = false
      talk(state, project)
    }
    // A controller has one button for all of it, and no keyboard to reach the
    // windows with: the open window takes the press first.
    if (sample.talk) pressKey(state, project, 'act')
    if (sample.back) pressKey(state, project, 'back')
    advance(state, project, sample.input, seconds)
    drawScene(context, project, state, {
      cols: this.cols,
      rows: this.rows,
      scale: this.scale,
      now
    })
    musicTick(state, project)
    requestAnimationFrame(this.frame)
  }
}
