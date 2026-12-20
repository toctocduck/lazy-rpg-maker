// Play mode: the game, in the window, without leaving the editor.
//
// Press Escape (or the button) and you are back where you were. The drawing
// lives in shared/render.ts and the input in shared/gamepad.ts, so this file is
// only the loop around them.

import { cloneProject, type Project } from '../../shared/doc'
import { closeContextMenu } from './menu'
import {
  advance,
  answerAsk,
  bagKey,
  chooseDialogue,
  closeBag,
  closeDossier,
  closeJournal,
  dossierKey,
  createState,
  creatorKey,
  menuConfirm,
  moveAsk,
  journalKey,
  menuMove,
  openBag,
  openDossier,
  openJournal,
  openPause,
  pauseKey,
  pickKey,
  placeSong,
  resumeFrom,
  startOpening,
  pressKey,
  talk,
  type GameState
} from '../../shared/game'
import {
  browserStorage,
  captureSave,
  localSlots,
  localStore,
  saveKey
} from '../../shared/save'
import { askForSaveFile, downloadSave } from '../../shared/save-file'
import { Controller } from '../../shared/gamepad'
import { createOnScreenPad, fingerFirst, touchOnly, type OnScreenPad } from '../../shared/pad'
import { drawScene, fitStage, sceneHeight, sceneWidth } from '../../shared/render'
import { forgetMusic, musicTick } from '../../shared/sound'

const TALK_KEYS = new Set(['Enter', 'NumpadEnter', 'Space', 'KeyE'])
const BAG_KEYS = new Set(['KeyI'])
const JOURNAL_KEYS = new Set(['KeyJ'])
const DOSSIER_KEYS = new Set(['KeyC'])
const UP_KEYS = new Set(['ArrowUp', 'KeyW'])
const DOWN_KEYS = new Set(['ArrowDown', 'KeyS'])

export class PlayMode {
  private state: GameState | null = null
  private project: Project | null = null
  private readonly controller = new Controller()
  private talkQueued = false
  private bagQueued = false
  private journalQueued = false
  private dossierQueued = false
  private menuQueued = false
  private previous = 0
  private animation = 0
  private scale = 1
  private cols = 20
  private rows = 14
  /** The buttons on the glass, for the windows that have no keyboard. */
  private readonly pad: OnScreenPad

  constructor(
    private readonly overlay: HTMLElement,
    private readonly canvas: HTMLCanvasElement,
    private readonly onExit: () => void
  ) {
    this.pad = createOnScreenPad({ host: overlay })
    window.addEventListener('keydown', this.onKeyDown)
    window.addEventListener('keyup', this.onKeyUp)
    window.addEventListener('resize', () => {
      if (this.state) this.resize()
    })
  }

  get running(): boolean {
    return this.state !== null
  }

  /** The game in hand, for the tests and for the maker's own console. */
  get game(): GameState | null {
    return this.state
  }

  /**
   * Opens the game. `here` starts it in the scene in hand, at the cell of the
   * hero, without the title and without the introduction: the maker asked to see
   * this door, not to play the game from the beginning again.
   */
  start(project: Project, options: { here?: boolean } = {}): void {
    closeContextMenu()
    // A copy: a cutscene can move characters around, and Play must never
    // rearrange the world you are editing.
    this.project = cloneProject(project)
    // Play mode keeps its own save, in this window: the same key the exported
    // game uses, so the menu can offer "continue" here too.
    const store = localStore(saveKey(this.project), browserStorage())
    const slots = localSlots(saveKey(this.project), browserStorage())
    // "Play from here" starts in the scene in hand; a full Play starts where
    // the hero is drawn, so a new game always begins at the beginning.
    this.state = createState(
      this.project,
      store,
      slots,
      options.here ? this.project.activePlaceId : undefined
    )
    // A new session starts with a quiet room, whatever was playing before.
    forgetMusic()
    if (options.here) {
      // Play from here skips the title and the menu, so the scene in hand is
      // already the game: it brings its tune at once.
      this.state.song = placeSong(this.project)
    } else {
      startOpening(this.state, this.project)
    }
    this.previous = 0
    this.talkQueued = false
    this.bagQueued = false
    this.menuQueued = false
    this.dossierQueued = false
    this.controller.reset()
    this.overlay.classList.remove('hidden')
    if (touchOnly()) {
      this.pad.show()
      // The bar of keys becomes one button in a corner: on a tablet it is a
      // list of keys nobody has, and the pad would sit on top of it.
      this.overlay.classList.add('thumbed')
    }
    this.resize()
    ;(window as unknown as { lazyPlay: PlayMode }).lazyPlay = this
    this.animation = requestAnimationFrame(this.frame)
  }

  stop(): void {
    if (this.animation) cancelAnimationFrame(this.animation)
    this.animation = 0
    // Leaving the game stops its band.
    forgetMusic()
    this.state = null
    this.project = null
    this.pad.hide()
    this.overlay.classList.remove('thumbed')
    this.overlay.classList.add('hidden')
    this.onExit()
  }

  /** The overlay fills the window: the frame is fixed, only its zoom is worked out. */
  private resize(): void {
    // The room around the picture is plain: a pattern behind a game reads as a
    // grid over it, and the picture is what a player is looking at.
    // The bar of keys takes its room from the picture, not from the picture's
    // bottom edge: the canvas is measured on what is left.
    const bar = this.overlay.querySelector<HTMLElement>('.play-hint')
    // With a finger the bar of keys leaves the flow and becomes one button in a
    // corner, so it takes no room from the picture; what the pad asks for is
    // nothing when the window is wide enough to keep it beside the game.
    const floating = this.overlay.classList.contains('thumbed')
    // A window wider than it is tall has dark bands beside the picture, and the
    // pads stand there: the game keeps the whole height of the screen. A
    // portrait window has no such bands, so the pads take a strip at the bottom
    // and the picture is fitted above them.
    const wide = window.innerWidth > window.innerHeight * 1.15
    const padRoom = wide ? 0 : this.pad.reserve()
    const taken = floating || !bar ? 0 : bar.offsetHeight + 24
    // A tablet or a phone gets the picture fitted to the window, and the frame
    // around it disappears: on a small screen a border is the biggest thing in
    // the picture.
    const stage = fitStage(
      window.innerWidth,
      Math.max(160, window.innerHeight - taken - padRoom),
      window.devicePixelRatio || 1,
      fingerFirst()
    )
    this.scale = stage.scale
    this.cols = stage.cols
    this.rows = stage.rows
    this.overlay.classList.toggle('fitted', stage.edgeToEdge)

    const options = { cols: this.cols, rows: this.rows, scale: this.scale, now: 0 }
    this.canvas.width = sceneWidth(options)
    this.canvas.height = sceneHeight(options)
    this.canvas.style.width = `${stage.cssWidth}px`
    this.canvas.style.height = `${stage.cssHeight}px`
  }

  private frame = (now: number): void => {
    const state = this.state
    const project = this.project
    const context = this.canvas.getContext('2d')
    if (!state || !project || !context) return

    const seconds = this.previous ? (now - this.previous) / 1000 : 0
    this.previous = now

    const sample = this.controller.sample()
    if (this.menuQueued) {
      this.menuQueued = false
      openPause(state, project)
    }
    // Writing and reading a file are the only things the engine cannot do by
    // itself: it asked, and here the page answers.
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
    // The engine writes down a song id; this is where it becomes sound. The
    // song the music window was previewing stops with the first frame of Play.
    musicTick(state, project)

    this.animation = requestAnimationFrame(this.frame)
  }

  private onKeyDown = (event: KeyboardEvent): void => {
    if (!this.state) return
    const project = this.project
    // The maker of heroes is a screen of its own: every key belongs to it.
    if (this.state.creator) {
      event.preventDefault()
      if (!event.repeat) creatorKey(this.state, project ?? this.project!, event.code)
      return
    }
    if (this.state.menu) {
      event.preventDefault()
      if (event.repeat) return
      if (UP_KEYS.has(event.code)) menuMove(this.state, -1)
      else if (DOWN_KEYS.has(event.code)) menuMove(this.state, 1)
      else if (TALK_KEYS.has(event.code) && project) menuConfirm(this.state, project)
      else if (event.code === 'Escape') this.stop()
      return
    }
    if (this.project && this.state.bagOpen) {
      event.preventDefault()
      if (!event.repeat) bagKey(this.state, this.project, event.code)
      return
    }
    if (this.project && this.state.pick) {
      event.preventDefault()
      if (!event.repeat) pickKey(this.state, this.project, event.code)
      return
    }
    if (this.project && this.state.pause) {
      event.preventDefault()
      if (!event.repeat) pauseKey(this.state, this.project, event.code)
      return
    }
    if (this.project && this.state.journalOpen) {
      event.preventDefault()
      if (!event.repeat) journalKey(this.state, this.project, event.code)
      return
    }
    if (this.project && this.state.dossierOpen) {
      event.preventDefault()
      if (!event.repeat) dossierKey(this.state, this.project, event.code)
      return
    }
    // A question with two answers: the cross picks, the action confirms, and
    // Escape is a no. The world is waiting, so nothing else gets the keys.
    if (this.project && this.state.ask) {
      event.preventDefault()
      if (event.repeat) return
      if (UP_KEYS.has(event.code) || DOWN_KEYS.has(event.code)) {
        moveAsk(this.state, UP_KEYS.has(event.code) ? -1 : 1)
        return
      }
      if (event.code === 'Escape') {
        answerAsk(this.state, this.project, false)
        return
      }
      if (TALK_KEYS.has(event.code)) {
        answerAsk(this.state, this.project, this.state.ask?.yes !== false)
      }
      return
    }
    // The answers of a conversation: the cross picks, the action confirms.
    if (this.state.dialogue?.awaiting) {
      if (UP_KEYS.has(event.code) || DOWN_KEYS.has(event.code)) {
        event.preventDefault()
        if (!event.repeat) chooseDialogue(this.state, UP_KEYS.has(event.code) ? -1 : 1)
        return
      }
    }
    if (event.code === 'Escape') {
      event.preventDefault()
      this.stop()
      return
    }
    if (BAG_KEYS.has(event.code)) {
      event.preventDefault()
      if (!event.repeat) this.bagQueued = true
      return
    }
    if (event.code === 'KeyM') {
      event.preventDefault()
      if (!event.repeat) this.menuQueued = true
      return
    }
    if (JOURNAL_KEYS.has(event.code) && project?.journal.enabled) {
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

  private onKeyUp = (event: KeyboardEvent): void => {
    if (!this.state) return
    this.controller.key(event.code, false)
  }
}
