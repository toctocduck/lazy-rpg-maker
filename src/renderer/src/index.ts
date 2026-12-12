// Wiring: this file glues the buttons to the canvas and the project.
//
// There are no drawings and no calculations here: only connections. Everything
// that can be tested on its own lives in src/shared.

import {
  GRASS,
  MAX_LINES,
  TILES,
  normalizeProject,
  removeCharacter,
  type CharacterKind,
  type Project
} from '../../shared/doc'
import {
  currentLanguage,
  languageFromSystem,
  setLanguage,
  t,
  translationCount
} from '../../shared/i18n'
import { History } from '../../shared/history'
import { createEmptyProject, createStarterProject } from '../../shared/starter-world'
import { cachedDrawings } from '../../shared/art'
import type { MenuAction } from '../../shared/api'
import { MapEditor, type Tool } from './editor'
import { PlayMode } from './play'
import {
  buildCharacters,
  buildTiles,
  markCharacters,
  markTiles,
  markTools,
  renderCard,
  type PanelHandlers
} from './panels'

const element = <T extends HTMLElement>(id: string): T => {
  const found = document.getElementById(id)
  if (!found) throw new Error(`Missing element: ${id}`)
  return found as T
}

interface AppState {
  project: Project
  tool: Tool
  tile: number
  kind: CharacterKind
  selectedId: string | null
  history: History
}

/**
 * Built in boot(), after the language is known: the starter world's name and
 * the characters' first lines are translated when they are created, so making
 * it earlier would leave an Italian user with an English village.
 */
let state: AppState

let editor: MapEditor
let play: PlayMode
let saveTimer = 0
let toastTimer = 0

// ---------------------------------- chrome ----------------------------------

const savedLabel = element('saved')
const cursorLabel = element('cursor')
const countsLabel = element('counts')
const gameName = element<HTMLInputElement>('game-name')
const undoButton = element<HTMLButtonElement>('undo')
const redoButton = element<HTMLButtonElement>('redo')

function setSaved(text: string, error = false): void {
  savedLabel.textContent = text
  savedLabel.classList.toggle('error', error)
}

function showToast(text: string, actionLabel?: string, action?: () => void): void {
  const toast = element('toast')
  const label = element('toast-text')
  const button = element<HTMLButtonElement>('toast-action')
  label.textContent = text

  if (actionLabel && action) {
    button.textContent = actionLabel
    button.classList.remove('hidden')
    button.onclick = () => {
      action()
      toast.classList.add('hidden')
    }
  } else {
    button.classList.add('hidden')
    button.onclick = null
  }

  toast.classList.remove('hidden')
  window.clearTimeout(toastTimer)
  toastTimer = window.setTimeout(() => toast.classList.add('hidden'), 7000)
}

function translatePage(): void {
  document.documentElement.lang = currentLanguage()
  for (const node of document.querySelectorAll<HTMLElement>('[data-i18n]')) {
    const text = node.textContent?.trim() ?? ''
    if (text) node.textContent = t(text)
  }
  for (const node of document.querySelectorAll<HTMLElement>('[data-i18n-title]')) {
    node.title = t(node.title)
  }
}

// ---------------------------------- panels ----------------------------------

const handlers: PanelHandlers = {
  pickTile(index) {
    state.tile = index
    state.tool = 'brush'
    syncPanels()
  },
  pickKind(kind) {
    state.kind = kind
    state.tool = 'character'
    syncPanels()
  },
  setTool(tool) {
    state.tool = tool
    syncPanels()
  },
  setLines(id, text) {
    const character = state.project.characters.find((c) => c.id === id)
    if (!character) return
    state.history.begin(state.project)
    character.lines = text
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.length > 0)
      .slice(0, MAX_LINES)
    state.history.commit(state.project)
    scheduleSave()
    syncStatus()
  },
  removeSelected() {
    if (!state.selectedId) return
    state.history.begin(state.project)
    if (removeCharacter(state.project, state.selectedId)) {
      state.history.commit(state.project)
      select(null)
      scheduleSave()
    }
  },
  newWorld() {
    replaceProject(createEmptyProject())
    showToast(t('New empty world. Undo brings the old one back.'))
  },
  starterWorld() {
    replaceProject(createStarterProject())
    showToast(t('The starter village is back.'))
  }
}

function syncPanels(): void {
  markTiles(element('tiles'), state.tile, state.tool)
  markCharacters(element('characters'), state.kind, state.tool)
  markTools(document.body, state.tool)
  undoButton.disabled = !state.history.canUndo
  redoButton.disabled = !state.history.canRedo
}

function syncStatus(): void {
  const { map, characters } = state.project
  const painted = map.ground.filter((value) => value !== 0).length
  countsLabel.textContent = t('{cols}×{rows} tiles · {painted} painted · {characters} characters', {
    cols: map.cols,
    rows: map.rows,
    painted,
    characters: characters.length
  })
  undoButton.disabled = !state.history.canUndo
  redoButton.disabled = !state.history.canRedo
}

function renderCardNow(): void {
  renderCard(element('card'), state.project, state.selectedId, handlers)
}

function select(id: string | null): void {
  state.selectedId = id
  renderCardNow()
  editor.requestDraw()
}

/** Everything that has to happen when the project changes as a whole. */
function projectReplaced(): void {
  gameName.value = state.project.name
  select(null)
  syncPanels()
  syncStatus()
  editor.fit()
  scheduleSave()
}

function replaceProject(project: Project): void {
  state.history.begin(state.project)
  state.project = project
  state.history.commit(project)
  projectReplaced()
}

// --------------------------------- autosave ---------------------------------

function scheduleSave(): void {
  setSaved(t('Saving…'))
  window.clearTimeout(saveTimer)
  saveTimer = window.setTimeout(() => void save(), 350)
}

async function save(): Promise<void> {
  try {
    await window.lazy.autosave.write(JSON.stringify(state.project))
    setSaved(t('Saved'))
  } catch {
    setSaved(t('Could not save'), true)
  }
}

// ---------------------------------- export ----------------------------------

async function exportGame(): Promise<void> {
  const result = await window.lazy.game.exportHtml(
    JSON.stringify(state.project),
    state.project.name
  )
  if (result.path) {
    showToast(result.message ?? t('Game saved.'), t('Show in folder'), () => {
      void window.lazy.system.showFile(result.path as string)
    })
  } else if (result.message) {
    showToast(result.message)
  }
}

async function exportProject(): Promise<void> {
  const result = await window.lazy.project.exportJson(
    JSON.stringify(state.project, null, 1),
    state.project.name
  )
  if (result.path) {
    showToast(result.message ?? t('Project saved.'), t('Show in folder'), () => {
      void window.lazy.system.showFile(result.path as string)
    })
  } else if (result.message) {
    showToast(result.message)
  }
}

async function importProject(): Promise<void> {
  const result = await window.lazy.project.importJson()
  if (!result.content) {
    if (result.message) showToast(result.message)
    return
  }
  try {
    const loaded = normalizeProject(JSON.parse(result.content))
    state.history.begin(state.project)
    state.project = loaded
    state.history.commit(loaded)
    state.history.clear()
    projectReplaced()
    showToast(t('Project loaded: {name}', { name: loaded.name }))
  } catch {
    showToast(t('That file does not look like a project.'))
  }
}

// ---------------------------------- about ----------------------------------

async function showAbout(): Promise<void> {
  const info = await window.lazy.system.info()
  const list = element('about-info')
  list.replaceChildren()
  const rows: Array<[string, string]> = [
    [t('Version'), info.version],
    [t('Electron'), info.electron],
    [t('Chrome'), info.chrome],
    [t('Node'), info.node],
    [t('Platform'), `${info.platform} ${info.arch}`],
    [t('Translated phrases'), String(translationCount())],
    [t('Drawings ready'), String(cachedDrawings())]
  ]
  for (const [key, value] of rows) {
    const term = document.createElement('dt')
    term.textContent = key
    const definition = document.createElement('dd')
    definition.textContent = value
    list.append(term, definition)
  }
  element('about-overlay').classList.remove('hidden')
}

// ---------------------------------- boot ----------------------------------

function bindButtons(): void {
  element('play').addEventListener('click', () => play.start(state.project))
  element('export').addEventListener('click', () => void exportGame())
  element('about').addEventListener('click', () => void showAbout())
  element('about-close').addEventListener('click', () => {
    element('about-overlay').classList.add('hidden')
  })
  element('play-exit').addEventListener('click', () => play.stop())
  undoButton.addEventListener('click', () => undo())
  redoButton.addEventListener('click', () => redo())

  for (const button of document.querySelectorAll<HTMLButtonElement>('.tool')) {
    button.addEventListener('click', () => {
      handlers.setTool((button.dataset.tool as Tool) ?? 'brush')
    })
  }

  gameName.addEventListener('input', () => {
    const name = gameName.value.trim() || 'My game'
    if (name === state.project.name) return
    state.history.begin(state.project)
    state.project.name = name.slice(0, 60)
    state.history.commit(state.project)
    scheduleSave()
  })
}

function undo(): void {
  const previous = state.history.undo(state.project)
  if (!previous) return
  state.project = previous
  state.selectedId = state.project.characters.some((c) => c.id === state.selectedId)
    ? state.selectedId
    : null
  renderCardNow()
  syncPanels()
  syncStatus()
  editor.requestDraw()
  scheduleSave()
}

function redo(): void {
  const next = state.history.redo(state.project)
  if (!next) return
  state.project = next
  state.selectedId = state.project.characters.some((c) => c.id === state.selectedId)
    ? state.selectedId
    : null
  renderCardNow()
  syncPanels()
  syncStatus()
  editor.requestDraw()
  scheduleSave()
}

function onMenu(action: MenuAction): void {
  if (action === 'play') play.start(state.project)
  else if (action === 'undo') undo()
  else if (action === 'redo') redo()
  else if (action === 'export-game') void exportGame()
  else if (action === 'export-project') void exportProject()
  else if (action === 'import-project') void importProject()
  else if (action === 'about') void showAbout()
}

/** Where the keyboard cursor starts: on the hero, or in the middle. */
function ensureCursor(): { col: number; row: number } {
  const existing = editor.cursor
  if (existing) return existing
  const hero = state.project.characters.find((character) => character.kind === 'hero')
  const col = hero ? Math.floor(hero.x) : Math.floor(state.project.map.cols / 2)
  const row = hero ? Math.floor(hero.y) : Math.floor(state.project.map.rows / 2)
  editor.setCursor(col, row)
  return { col, row }
}

function bindKeys(): void {
  window.addEventListener('keydown', (event) => {
    if (play.running) return
    const control = event.ctrlKey || event.metaKey

    if (event.key === 'F5') {
      event.preventDefault()
      play.start(state.project)
      return
    }
    if (control && event.key.toLowerCase() === 'z') {
      event.preventDefault()
      if (event.shiftKey) redo()
      else undo()
      return
    }
    if (control && event.key.toLowerCase() === 'y') {
      event.preventDefault()
      redo()
      return
    }
    if (control && event.key === '0') {
      event.preventDefault()
      editor.fit()
      return
    }
    if (control && (event.key === '+' || event.key === '=')) {
      event.preventDefault()
      editor.zoomBy(1.15)
      return
    }
    if (control && event.key === '-') {
      event.preventDefault()
      editor.zoomBy(1 / 1.15)
      return
    }
    if (control) return

    // Painting without a mouse: the arrows move a cursor, space draws there.
    const steps: Record<string, [number, number]> = {
      ArrowUp: [0, -1],
      ArrowDown: [0, 1],
      ArrowLeft: [-1, 0],
      ArrowRight: [1, 0],
      KeyW: [0, -1],
      KeyS: [0, 1],
      KeyA: [-1, 0],
      KeyD: [1, 0]
    }

    const step = steps[event.code]
    if (step) {
      event.preventDefault()
      if (editor.cursor) editor.moveCursor(step[0], step[1])
      else ensureCursor()
      return
    }

    if (event.code === 'Space') {
      event.preventDefault()
      const cell = ensureCursor()
      if (state.tool === 'fill') editor.fillCell(cell.col, cell.row, state.tile)
      else editor.paintCell(cell.col, cell.row, state.tile)
      return
    }

    if (event.code === 'KeyX') {
      event.preventDefault()
      const cell = ensureCursor()
      editor.paintCell(cell.col, cell.row, GRASS)
      return
    }

    if (event.code === 'Enter' || event.code === 'NumpadEnter') {
      event.preventDefault()
      const cell = ensureCursor()
      editor.placeOrSelect(cell.col, cell.row)
      return
    }

    if (event.code === 'Tab') {
      event.preventDefault()
      const next = (state.tile + (event.shiftKey ? TILES.length - 1 : 1)) % TILES.length
      handlers.pickTile(next)
      return
    }

    if (/^Digit[1-9]$/.test(event.code)) {
      const index = Number(event.code.slice(5)) - 1
      if (index < TILES.length) handlers.pickTile(index)
      return
    }

    if (event.key === 'b' || event.key === 'B') handlers.setTool('brush')
    else if (event.key === 'g' || event.key === 'G') handlers.setTool('fill')
    else if (event.key === 'Delete' || event.key === 'Backspace') handlers.removeSelected()
    else if (event.key === 'Escape') {
      select(null)
      editor.clearCursor()
    }
  })
}

let restoredFromDraft = false

async function loadStarterOrDraft(): Promise<void> {
  try {
    const draft = await window.lazy.autosave.read()
    if (!draft) return
    const parsed: unknown = JSON.parse(draft)
    const candidate = parsed as { format?: string }
    if (candidate.format === 'lazy-rpg-maker') {
      state.project = normalizeProject(parsed)
      restoredFromDraft = true
    }
  } catch {
    // A broken draft must never stop the app from opening.
  }
}

async function boot(): Promise<void> {
  try {
    const systemLanguage = await window.lazy.system.language()
    setLanguage(languageFromSystem(systemLanguage))
  } catch {
    setLanguage('en')
  }

  translatePage()

  state = {
    project: createStarterProject(),
    tool: 'brush',
    tile: 0,
    kind: 'farmer',
    selectedId: null,
    history: new History()
  }

  await loadStarterOrDraft()

  const canvas = element<HTMLCanvasElement>('map')
  editor = new MapEditor(canvas, {
    project: () => state.project,
    tool: () => state.tool,
    pickedTile: () => state.tile,
    pickedKind: () => state.kind,
    selectedId: () => state.selectedId,
    select: (id) => select(id),
    begin: () => state.history.begin(state.project),
    end: () => {
      if (state.history.commit(state.project)) {
        syncPanels()
        scheduleSave()
      }
      syncStatus()
    },
    changed: () => {
      syncStatus()
      scheduleSave()
    },
    cursor: (col, row) => {
      const { cols, rows } = state.project.map
      const inside = col >= 0 && row >= 0 && col < cols && row < rows
      cursorLabel.textContent = inside ? `${col}, ${row}` : ''
    }
  })

  play = new PlayMode(element('play-overlay'), element<HTMLCanvasElement>('play-canvas'), () =>
    canvas.focus()
  )

  buildTiles(element('tiles'), handlers)
  buildCharacters(element('characters'), handlers)
  renderCardNow()
  gameName.value = state.project.name
  syncPanels()
  syncStatus()
  setSaved(restoredFromDraft ? t('Restored what you were doing') : t('Saved'))

  bindButtons()
  bindKeys()
  window.lazyMenu.listen(onMenu)

  // Saving waits a moment so that a drag is one write, not forty. If the window
  // loses focus in the meantime, write straight away: a closed laptop lid must
  // not cost the last stroke.
  window.addEventListener('blur', () => void save())
  document.addEventListener('visibilitychange', () => {
    if (document.visibilityState === 'hidden') void save()
  })

  // Wait a frame: the canvas has no size until the layout is done.
  requestAnimationFrame(() => editor.fit())
}

void boot()
