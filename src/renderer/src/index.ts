// Wiring: this file glues the buttons to the canvas and the project.
//
// There are no drawings and no calculations here: only connections. Everything
// that can be tested on its own lives in src/shared.

import {
  here,
  tileAt,
  placeById,
  nameOf,
  CHARACTERS,
  canPlaceCharacter,
  characterAt,
  portalAt,
  freeCellBesideHero,
  moveCharacter,
  placeCharacter,
  createPlace,
  nextPlaceId,
  GRASS,
  MAX_LINES,
  MAX_ZONES,
  TILES,
  battleSceneSteps,
  checkProject,
  groundRepair,
  duplicateCharacter,
  moveCharacterToPlace,
  openingSteps,
  buildInsideScene,
  addZone,
  removeZone,
  findZone,
  nextPortalId,
  MAX_ASSETS,
  MAX_PICTURES,
  nextPictureId,
  nextSceneId,
  nextSheetId,
  findSheet,
  duplicateSheet,
  removeSheet,
  addAssetGroup,
  renameAssetGroup,
  removeAssetGroup,
  toggleGroupItem,
  sheetItem,
  MAX_ASSET_GROUPS,
  MAX_GROUP_ITEMS,
  GROUP_NAME_MAX,
  normalizeProject,
  settleRules,
  removeCharacter,
  removePortal,
  removeScene,
  resizePlaceMap,
  removeFlag,
  removeQuest,
  removeItem,
  removeCurrency,
  retuneFlag,
  cloneStep,
  duplicatePlace,
  listAtPath,
  stepAtPath,
  MAX_STEPS,
  type Character,
  type CharacterKind,
  type Picture,
  type Portal,
  type PortalKind,
  type Project,
  type Scene,
  type SceneStep,
  type TransitionId,
  placeCode
} from '../../shared/doc'
import { applyPreset as applyRulePreset, presetById } from '../../shared/presets'
import { BUILDING_PRESETS } from '../../shared/buildings'
import { clearRegion, copyRegion, pasteRegion, type Region } from '../../shared/region'
import { playableFight } from '../../shared/game'
import {
  MAX_SONGS,
  cloneSong,
  emptySong,
  nextSongId
} from '../../shared/music'
import { checkSheet, pngSize, type SheetProblem } from '../../shared/assets'
import { canStamp, stampBuilding } from '../../shared/buildings'
import { importSheet } from '../../shared/sheets'
import { MAX_SPRITE_SHEET_SIDE, splitSpriteSheet } from './sprite-sheet'
import { buildSpriteSplit } from './sprite-split'
import { languageNow, registerLanguage, setLanguage, t } from '../../shared/i18n'
import { catalogOf, emptyLocale, parseLocale, writeLocale, type LocaleFile } from '../../shared/locales'
import { SHIPPED_LOCALES } from '../../shared/locales-data'
import { questRepair } from '../../shared/quest-line'
import { History } from '../../shared/history'
import {
  MAX_PALETTE,
  MIN_PALETTE,
  THEMES,
  findTheme,
  normalizePrefs,
  type AppPrefs
} from '../../shared/prefs'
import {
  createEmptyProject,
  createProjectOfSize,
  createStarterProject,
  TEMPLATES
} from '../../shared/starter-world'
import {
  NEW_PROJECT,
  openTemplatePicker,
  type TemplateHandlers
} from './welcome'
import { openStart } from './start'
import { showSplash } from './splash'
import type { RecentProject } from '../../shared/recent'
import { cachedDrawings } from '../../shared/art'
import type { GameTarget, MenuAction } from '../../shared/api'
import { MapEditor, type Tool } from './editor'
import { PlayMode } from './play'
import {
  buildCharacters,
  buildPortals,
  buildRecent,
  buildSheets,
  buildTiles,
  markBuildings,
  markCharacters,
  markPortals,
  markSheets,
  markTiles,
  markTools,
  renderCard,
  renderSelection,
  renderZones,
  type PanelHandlers
} from './panels'
import { findAi } from '../../shared/ai'
import { isElectron } from './runtime'
import { desktopBadge, desktopNote } from './desktop-note'
import { setSamplePlayer } from '../../shared/sound'
import { playSample } from './sampled'
import { buildMusic, musicKeys, stopMusicWindow, type MusicHandlers } from './music'
import { cancelSongPick, confirmSongPick, openSongPicker } from './songs'
import { buildTalk, openTalk, type TalkHandlers } from './talks'
import { dockAllPanels, openAllPanels, wireFloats } from './floats'
import { closeContextMenu, isContextMenuOpen, openContextMenu, type MenuItem } from './menu'
import { closePalette, isPaletteOpen, openPalette, wirePalette, type PaletteEntry } from './palette'
import { closeCharacterSteps, openCharacterSteps, renderCharacterSteps, setCharacterStepsProject } from './steps'
import { buildTrame, openTrame, type TrameHandlers } from './trame'
import type { StoryPlace } from '../../shared/trame'
import {
  buildAiPicker,
  buildBag,
  buildPrefs,
  buildQuests,
  buildRules,
  buildScenes,
  currentStep,
  getStepClipboard,
  setStepClipboard,
  buildWorld,
  RULES_TAB_ORDER,
  closeDialog,
  closePortalWizard,
  closeQuestWizard,
  currentViewId,
  focusQuestLine,
  isDialogOpen,
  onEnterView,
  onLeaveView,
  openDialog,
  showView,
  openMoveCharacter,
  openPortalWizard,
  openQuestWizard,
  showRulesTab,
  showStep,
  openGroupPicker,
  type BagHandlers,
  type MoveCharacterHandlers,
  type PrefsHandlers,
  type QuestHandlers,
  type RulesHandlers,
  type SceneHandlers,
  type WorldHandlers
} from './dialogs'
import { buildRecipe } from './recipes'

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
  /** The sprite sheet picked in the palette, or null for the app's drawing. */
  sheet: string | null
  /** The kind of portal the palette is going to place. */
  portalKind: PortalKind
  /** The building the stamp tool is going to put down, or null. */
  building: string | null
  /** The first click of a portal, waiting for the second. */
  portalStart: { col: number; row: number } | null
  selectedId: string | null
  selectedPortalId: string | null
  /** The area in hand in the zone tool, or null. */
  selectedZoneId: string | null
  /** What the field over the palette is asking for. */
  assetFilter: string
  /** The last things put down, newest first: four at most. */
  recent: CharacterKind[]
  /** The block of map the Select tool has copied, ready to paste anywhere. */
  clipboard: Region | null
  history: History
}

/** The words a stroke is remembered by, from the tool that made it. */
function toolLabel(tool: Tool): string {
  switch (tool) {
    case 'fill':
      return t('Filled an area')
    case 'erase':
      return t('Erased a stroke')
    case 'character':
      return t('Moved a thing')
    case 'stamp':
      return t('Stamped a building')
    case 'select':
      return t('Selected cells')
    default:
      return t('Painted a stroke')
  }
}

/**
 * Opens a step of the undo history, with the words the list will show it by. A
 * change with no label is still undoable; it is simply called a change.
 */
function begin(label = ''): void {
  state.history.begin(state.project, label)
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

function hideToast(): void {
  element('toast').classList.add('hidden')
  window.clearTimeout(toastTimer)
}

/** The English catalogue, read once: the list of what there is to translate. */
let englishCache: LocaleFile | null = null

function englishFile(): LocaleFile {
  if (!englishCache) {
    const shipped = SHIPPED_LOCALES.find((one) => one.code === 'en')
    englishCache = parseLocale(shipped ? shipped.xml : '')
  }
  return englishCache
}

/**
 * The languages the program speaks: the files in `locales/`, read once, and then
 * the ones a person made, which shadow a shipped language of the same code.
 * English needs no file, because English is the words the code is written in.
 */
async function registerShippedLanguages(): Promise<void> {
  for (const one of SHIPPED_LOCALES) {
    if (one.code === 'en') continue
    registerLanguage(one.code, one.name, catalogOf(parseLocale(one.xml)))
  }
  for (const made of await window.lazy.i18n.list()) {
    const xml = await window.lazy.i18n.read(made.code)
    registerLanguage(made.code, made.name, xml ? catalogOf(parseLocale(xml)) : new Map())
  }
}

/**
 * Puts the chosen language on the window: the page first, then every panel that is
 * drawn from the data, because those were written when the language was another.
 */
function applyLanguage(): void {
  setLanguage(prefs.language)
  translatePage()
  syncPlaces()
  syncPanels()
  syncStatus()
  renderCardNow()
  syncNextSteps()
}

function translatePage(): void {
  document.documentElement.lang = languageNow()
  for (const node of document.querySelectorAll<HTMLElement>('[data-i18n]')) {
    const text = node.textContent?.trim() ?? ''
    if (text) node.textContent = t(text)
  }
  for (const node of document.querySelectorAll<HTMLElement>('[data-i18n-title]')) {
    node.title = t(node.title)
  }
  for (const node of document.querySelectorAll<HTMLInputElement>('[data-i18n-placeholder]')) {
    if (node.placeholder) node.placeholder = t(node.placeholder)
  }
}

// ---------------------------------- panels ----------------------------------

/** A whole new project: history, panels, camera, autosave. */
function applyProject(next: Project, label = ''): void {
  begin(label)
  state.project = next
  state.history.commit(next)
  state.selectedId = null
  state.selectedPortalId = null
  state.selectedZoneId = null
  projectReplaced()
}

function sheetProblemText(problem: SheetProblem): string {
  if (problem.reason === 'not-png') return t('That file is not a PNG.')
  if (problem.reason === 'unreadable') return t('That PNG could not be read.')
  return t(
    '{width}×{height} is not a size a sprite can be. A sheet is 48×96 pixels (a character who walks) or 16×24 (a thing that stays put).',
    { width: problem.width, height: problem.height }
  )
}

/**
 * What to do with the next picture imported: the scene step or the title that
 * opened the browser. The file input is shared, so this is the note it carries.
 */
let wantPicture: ((picture: Picture) => void) | null = null

async function importPictureFile(file: File): Promise<void> {
  try {
    if (state.project.pictures.length >= MAX_PICTURES) {
      showToast(t('This project already has {count} pictures, the maximum.', { count: MAX_PICTURES }))
      return
    }
    const png = await readAsDataUrl(file)
    const size = pngSize(png)
    if (!size) {
      showToast(t('That file is not a PNG.'))
      return
    }
    if (size.width > 4096 || size.height > 4096) {
      showToast(t('That picture is {width}×{height}. The limit is 4096 pixels per side.', { width: size.width, height: size.height }))
      return
    }
    begin(t('Imported a picture'))
    const picture: Picture = {
      id: nextPictureId(state.project),
      name: file.name.replace(/\.png$/i, '').slice(0, 40) || t('Imported picture'),
      png,
      width: size.width,
      height: size.height
    }
    state.project.pictures.push(picture)
    state.history.commit(state.project)
    const then = wantPicture
    wantPicture = null
    then?.(picture)
    scheduleSave()
    showToast(t('Imported {name}: {width}×{height}.', { name: picture.name, width: picture.width, height: picture.height }))
  } catch {
    showToast(t('That file could not be opened.'))
  }
}

function readAsDataUrl(file: File): Promise<string> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(String(reader.result))
    reader.onerror = () => reject(new Error('unreadable'))
    reader.readAsDataURL(file)
  })
}

/** The name a file gives its sprites: "trees.png" becomes "trees". */
function spriteBaseName(fileName: string): string {
  return fileName.replace(/\.png$/i, '').trim().slice(0, GROUP_NAME_MAX) || t('Sprites')
}

/**
 * A PNG can be one sheet, or a sheet of many sprites. The size tells the first
 * apart; a picture that fits neither shape is cut along its empty lines, and
 * each sprite found is asked where it goes — an existing shelf, or a new one
 * with a name of its own.
 */
async function importManySprites(png: string, fileName: string): Promise<void> {
  const split = await splitSpriteSheet(png)
  if (split.problem === 'huge') {
    showToast(
      t('That picture is larger than {side} × {side} pixels: it is a scene, not a sheet.', {
        side: MAX_SPRITE_SHEET_SIDE
      })
    )
    return
  }
  if (split.problem === 'unreadable') {
    showToast(t('That file could not be opened.'))
    return
  }
  if (!split.sprites.length) {
    showToast(
      split.skipped > 0
        ? t('{skipped} sprites were found, but none fits a cell of the map (16 × 24).', {
            skipped: split.skipped
          })
        : t('No sprites were found in that picture.')
    )
    return
  }

  const base = spriteBaseName(fileName)
  const choice = await buildSpriteSplit({
    found: split.sprites.length,
    width: split.width,
    height: split.height,
    skipped: split.skipped,
    previews: split.sprites.slice(0, 12).map((one) => one.png),
    shelves: state.project.assetGroups,
    suggestedName: base
  })
  if (!choice) return

  begin(t('Imported a sprite sheet'))
  const group = choice.id
    ? (state.project.assetGroups.find((one) => one.id === choice.id) ?? null)
    : addAssetGroup(state.project, choice.name)
  if (!group) {
    showToast(
      t('This project already has {count} shelves, the maximum.', { count: MAX_ASSET_GROUPS })
    )
    return
  }
  let added = 0
  let first: string | null = null
  for (const sprite of split.sprites) {
    if (state.project.assets.length >= MAX_ASSETS) break
    if (group.items.length >= MAX_GROUP_ITEMS) break
    const sheet = {
      id: nextSheetId(state.project),
      name: `${base} ${added + 1}`.slice(0, 40),
      kind: 'prop' as const,
      png: sprite.png,
      feet: sprite.feet
    }
    state.project.assets.push(sheet)
    // The shelf is where the things are reached for; the sheet itself lives in
    // the project with the others.
    toggleGroupItem(state.project, group.id, sheetItem(sheet.id))
    first ??= sheet.id
    added++
  }
  if (!added) {
    showToast(t('There was no room for more sprite sheets.'))
    return
  }
  state.history.commit(state.project)
  state.sheet = first
  state.tool = 'character'
  buildSheets(element('sheets'), state.project, state.sheet, handlers)
  buildCharacters(element('characters'), state.project, handlers, state.assetFilter)
  syncPanels()
  scheduleSave()
  const left = split.sprites.length - added
  showToast(
    left > 0
      ? t('Loaded {n} sprites into “{shelf}”; {left} did not fit.', {
          n: added,
          shelf: group.name,
          left
        })
      : t('Loaded {n} sprites into “{shelf}”.', { n: added, shelf: group.name })
  )
}

async function importSpriteFile(file: File): Promise<void> {
  try {
    if (state.project.assets.length >= MAX_ASSETS) {
      showToast(t('This project already has {count} sprite sheets, the maximum.', { count: MAX_ASSETS }))
      return
    }
    const png = await readAsDataUrl(file)
    // The two sizes this program knows come first: a sheet that fits one is
    // imported as it always was, and the cutting is for everything else.
    if (!checkSheet(png).ok) {
      await importManySprites(png, file.name)
      return
    }
    const result = await importSheet(png)
    if (!result.ok) {
      showToast(sheetProblemText(result.problem))
      return
    }
    begin(t('Imported a sprite sheet'))
    const sheet = {
      id: nextSheetId(state.project),
      name: file.name.replace(/\.png$/i, '').slice(0, 40) || t('Imported sprite'),
      kind: result.sheet.kind,
      png,
      feet: result.sheet.feet
    }
    state.project.assets.push(sheet)
    state.history.commit(state.project)
    state.sheet = sheet.id
    state.tool = 'character'
    buildSheets(element('sheets'), state.project, state.sheet, handlers)
    syncPanels()
    scheduleSave()
    showToast(t('Imported {name}: {kind}.', {
      name: sheet.name,
      kind:
        sheet.kind === 'walker' ? t('a character who walks') : t('a thing that stays put')
    }))
  } catch {
    showToast(t('That file could not be opened.'))
  }
}

const bagHandlers: BagHandlers = {
  addItem() {
    begin(t('Changed the bag'))
    const project = state.project
    let n = project.items.length + 1
    while (project.items.some((item) => item.id === `i${n}`)) n += 1
    project.items.push({
      id: `i${n}`,
      name: t('Item {n}', { n }),
      icon: 'gem',
      pocket: 'bag',
      effect: 'message',
      lines: [t('It is what it is.')],
      start: 0,
      job: 'none',
      plants: null,
      days: 1,
      price: 0
    })
    state.history.commit(state.project)
    syncPanels()
    buildBag(project, bagHandlers)
    renderCardNow()
    scheduleSave()
  },
  removeItem(id) {
    begin(t('Changed the bag'))
    // A chest that held it must not point into the void, in this scene or any
    // other: the rule lives with the document.
    removeItem(state.project, id)
    state.history.commit(state.project)
    syncPanels()
    buildBag(state.project, bagHandlers)
    renderCardNow()
    scheduleSave()
  },
  changeItem(id, patch) {
    const item = state.project.items.find((entry) => entry.id === id)
    if (!item) return
    begin(t('Changed the bag'))
    Object.assign(item, patch)
    state.history.commit(state.project)
    syncPanels()
    buildBag(state.project, bagHandlers)
    renderCardNow()
    scheduleSave()
  },
  changeBag(patch) {
    begin(t('Changed the bag'))
    Object.assign(state.project.bag, patch)
    state.history.commit(state.project)
    syncPanels()
    buildBag(state.project, bagHandlers)
    scheduleSave()
  },
  toggleCoins(enabled) {
    begin(t('Changed the bag'))
    state.project.coins.enabled = enabled
    state.history.commit(state.project)
    syncPanels()
    buildBag(state.project, bagHandlers)
    renderCardNow()
    scheduleSave()
  },
  addCurrency() {
    const project = state.project
    let n = project.coins.currencies.length + 1
    while (project.coins.currencies.some((entry) => entry.id === `c${n}`)) n += 1
    begin(t('Changed the bag'))
    project.coins.currencies.push({
      id: `c${n}`,
      name: t('Coin {n}', { n }),
      symbol: '\u00a4',
      start: 0
    })
    state.history.commit(state.project)
    syncPanels()
    buildBag(project, bagHandlers)
    scheduleSave()
  },
  removeCurrency(id) {
    begin(t('Changed the bag'))
    removeCurrency(state.project, id)
    state.history.commit(state.project)
    syncPanels()
    buildBag(state.project, bagHandlers)
    renderCardNow()
    scheduleSave()
  },
  changeCurrency(id, patch) {
    const currency = state.project.coins.currencies.find((entry) => entry.id === id)
    if (!currency) return
    begin(t('Changed the bag'))
    Object.assign(currency, patch)
    state.history.commit(state.project)
    syncPanels()
    buildBag(state.project, bagHandlers)
    renderCardNow()
    scheduleSave()
  }
}

function openBagWindow(): void {
  buildBag(state.project, bagHandlers)
  openDialog('bag-overlay')
}

const questHandlers: QuestHandlers = {
  create(quest) {
    begin(t('Changed an errand'))
    state.project.quests.push(quest)
    state.history.commit(state.project)
    syncPanels()
    buildQuests(state.project, questHandlers)
    scheduleSave()
    showToast(t('{name} is saved in the Quests window.', { name: quest.name }))
  },
  remove(id) {
    const project = state.project
    state.history.begin(project)
    removeQuest(project, id)
    state.history.commit(project)
    buildQuests(state.project, questHandlers)
    scheduleSave()
  },
  change(id, patch) {
    const quest = state.project.quests.find((entry) => entry.id === id)
    if (!quest) return
    begin(t('Changed an errand'))
    Object.assign(quest, patch)
    state.history.commit(state.project)
    syncPanels()
    scheduleSave()
  },
  openWizard() {
    openQuestWizard(state.project, questHandlers)
  },
  makeMissing(list) {
    const project = state.project
    if (!list.length) return
    // One step, whatever the sentence asked for: what it named is made together,
    // so one undo takes it all back.
    begin(t('Made {n} things', { n: list.length }))
    const made: string[] = []
    let person: string | null = null
    for (const what of list) {
      const name = what.name.trim().slice(0, 40)
      if (what.kind === 'item') {
        // The thing the sentence asked for, with the plain shape of a thing: an
        // icon, a line when it is used, nothing when it is picked up.
        let n = project.items.length + 1
        while (project.items.some((item) => item.id === `i${n}`)) n += 1
        const shown = name || t('Item {n}', { n })
        project.items.push({
          id: `i${n}`,
          name: shown,
          icon: 'leaf',
          pocket: 'bag',
          effect: 'nothing',
          lines: [],
          start: 0,
          job: 'none',
          plants: null,
          days: 1,
          price: 0
        })
        made.push(shown)
      } else if (what.kind === 'currency') {
        // Money, switched on by the sentence that pays in it.
        let n = project.coins.currencies.length + 1
        while (project.coins.currencies.some((entry) => entry.id === `c${n}`)) n += 1
        const shown = name || t('Coin {n}', { n })
        project.coins.enabled = true
        project.coins.currencies.push({
          id: `c${n}`,
          name: shown,
          symbol: (name || '¤').slice(0, 1).toUpperCase(),
          start: 0
        })
        made.push(shown)
      } else {
        // Somebody with that name, beside the hero: the sentence named them, so
        // the world gets them. A farmer is the plain person of this app.
        const cell = freeCellBesideHero(project)
        const created = placeCharacter(project, 'farmer', cell.col, cell.row)
        created.name = name
        person = created.id
        made.push(created.name)
      }
    }
    state.history.commit(project)
    if (person) select(person)
    syncStatus()
    editor.requestDraw()
    buildQuests(project, questHandlers)
    scheduleSave()
    const last = made[made.length - 1]
    const words = made.length === 1 ? last : `${made.slice(0, -1).join(', ')} and ${last}`
    showToast(
      made.length === 1
        ? t('{name} is in the world. Go on with the line.', { name: words })
        : t('{names} are in the world. Go on with the line.', { names: words })
    )
  }
}

const musicHandlers: MusicHandlers = {
  begin() {
    begin(t('Changed the music'))
  },
  commit() {
    if (state.history.commit(state.project)) scheduleSave()
  },
  notice(text) {
    showToast(text)
  },
  addSong() {
    const project = state.project
    if (project.music.songs.length >= MAX_SONGS) return
    state.history.begin(project)
    const song = emptySong(
      nextSongId(project.music),
      t('Song {n}', { n: project.music.songs.length + 1 })
    )
    project.music.songs.push(song)
    // The first song is also the one a new game hums: a world with music and
    // nothing chosen would be a world with music nobody hears.
    if (!project.music.defaultSongId) project.music.defaultSongId = song.id
    // A world with songs has music: choosing a song is choosing to hear it.
    project.music.enabled = true
    state.history.commit(project)
    scheduleSave()
    buildMusic(project, musicHandlers)
  },
  duplicateSong(id) {
    const project = state.project
    const source = project.music.songs.find((song) => song.id === id)
    if (!source || project.music.songs.length >= MAX_SONGS) return
    state.history.begin(project)
    const copy = cloneSong(source)
    copy.id = nextSongId(project.music)
    copy.name = t('{name} again', { name: source.name }).slice(0, 40)
    project.music.songs.push(copy)
    state.history.commit(project)
    scheduleSave()
    buildMusic(project, musicHandlers)
  },
  removeSong(id) {
    const project = state.project
    state.history.begin(project)
    project.music.songs = project.music.songs.filter((song) => song.id !== id)
    if (project.music.defaultSongId === id) {
      project.music.defaultSongId = project.music.songs[0]?.id ?? null
    }
    state.history.commit(project)
    scheduleSave()
    buildMusic(project, musicHandlers)
  }
}

/**
 * The conversation of one character: what it says, what can be answered, and
 * what every answer sets in motion. Closing it puts the card back in step.
 */
const trameHandlers: TrameHandlers = {
  begin() {
    begin(t('Changed the story'))
  },
  commit() {
    state.history.commit(state.project)
    syncPanels()
    scheduleSave()
  },
  open(place) {
    openStoryPlace(place)
  }
}

const talkHandlers: TalkHandlers = {
  begin() {
    begin(t('Changed a conversation'))
  },
  commit() {
    state.history.commit(state.project)
    scheduleSave()
  }
}

function openConversation(id: string): void {
  openTalk(state.project, id, talkHandlers)
  openDialog('talk-overlay')
}

function closeConversation(): void {
  closeDialog('talk-overlay')
  renderCardNow()
  editor.requestDraw()
}

/**
 * Asks which song, in a window that lets every one of them be heard first.
 * One list for the scenes and for the tune a new game starts with.
 */
function pickSong(options: {
  title: string
  note: string
  none: string | null
  current: string | null
  onPick(id: string | null): void
}): void {
  openSongPicker(state.project, options)
  openDialog('song-overlay')
}

function openMusicWindow(): void {
  buildMusic(state.project, musicHandlers)
  openDialog('music-overlay')
}

function openQuestsWindow(): void {
  buildQuests(state.project, questHandlers)
  openDialog('quest-overlay')
}

function openScenesWindow(): void {
  buildScenes(state.project, sceneHandlers)
  openDialog('scenes-overlay')
}

function openWorldWindow(): void {
  buildWorld(state.project, worldHandlers)
  openDialog('world-overlay')
}

const handlers: PanelHandlers = {
  askAi: () => openAiPicker(),
  openTalk: (id) => openConversation(id),
  setGives(id, gives) {
    const character = here(state.project).characters.find((entry) => entry.id === id)
    if (!character) return
    begin(t('Changed the card'))
    character.gives = gives
    state.history.commit(state.project)
    renderCardNow()
    scheduleSave()
  },
  setRegrow(id, hours) {
    const character = here(state.project).characters.find((entry) => entry.id === id)
    if (!character) return
    begin(t('Changed the card'))
    character.regrow = hours
    state.history.commit(state.project)
    renderCardNow()
    scheduleSave()
  },
  setRide(id, ride) {
    const character = here(state.project).characters.find((entry) => entry.id === id)
    if (!character) return
    begin(t('Changed the card'))
    character.ride = ride
    state.history.commit(state.project)
    renderCardNow()
    scheduleSave()
  },
  setMoves(id, moves) {
    const character = here(state.project).characters.find((entry) => entry.id === id)
    if (!character || character.moves === moves) return
    begin(t('Changed the card'))
    character.moves = moves
    state.history.commit(state.project)
    renderCardNow()
    scheduleSave()
  },
  setWalkZone(id, zoneId) {
    const character = here(state.project).characters.find((entry) => entry.id === id)
    if (!character || (character.walkZoneId ?? null) === zoneId) return
    begin(t('Changed the card'))
    character.walkZoneId = zoneId
    state.history.commit(state.project)
    renderCardNow()
    scheduleSave()
  },
  setVisibleIf(id, condition) {
    const character = here(state.project).characters.find((entry) => entry.id === id)
    if (!character) return
    begin(t('Changed the card'))
    character.visibleIf = condition
    state.history.commit(state.project)
    renderCardNow()
    scheduleSave()
  },
  pickTile(index) {
    state.tile = index
    state.tool = 'brush'
    state.portalStart = null
    syncPanels()
  },
  pickKind(kind) {
    state.kind = kind
    state.sheet = null
    state.tool = 'character'
    state.portalStart = null
    // Newest first, no copies: the row is a short memory, not a history.
    state.recent = [kind, ...state.recent.filter((one) => one !== kind)].slice(0, 4)
    buildRecent(element('recent'), state.recent, handlers)
    syncPanels()
  },
  pickSheet(sheetId) {
    state.sheet = sheetId
    state.tool = 'character'
    state.portalStart = null
    // Picking a sprite from the palette is a new intent: the card shows the
    // sheet, not the character that was selected before.
    state.selectedId = null
    state.selectedPortalId = null
    syncPanels()
    renderCardNow()
  },
  renameSheet(sheetId, name) {
    const sheet = findSheet(state.project, sheetId)
    if (!sheet) return
    begin(t('Changed the card'))
    sheet.name = name.slice(0, 40)
    state.history.commit(state.project)
    buildSheets(element('sheets'), state.project, state.sheet, handlers)
    renderCardNow()
    scheduleSave()
  },
  duplicateSheet(sheetId) {
    begin(t('Duplicated a sprite sheet'))
    const copy = duplicateSheet(state.project, sheetId)
    state.history.commit(state.project)
    if (!copy) {
      showToast(t('This project already has {n} sprite sheets.', { n: String(MAX_ASSETS) }))
      return
    }
    state.sheet = copy.id
    buildSheets(element('sheets'), state.project, state.sheet, handlers)
    renderCardNow()
    syncPanels()
    scheduleSave()
    showToast(t('Copied: {name}.', { name: copy.name }))
  },
  removeSheet(sheetId) {
    begin(t('Changed the card'))
    removeSheet(state.project, sheetId)
    state.history.commit(state.project)
    if (state.sheet === sheetId) state.sheet = null
    buildSheets(element('sheets'), state.project, state.sheet, handlers)
    renderCardNow()
    syncPanels()
    scheduleSave()
    showToast(t('The sprite sheet is removed.'))
  },
  addGroup() {
    if (state.project.assetGroups.length >= MAX_ASSET_GROUPS) return
    begin(t('Changed the shelves'))
    const group = addAssetGroup(state.project, t('My shelf'))
    if (!group) return
    state.history.commit(state.project)
    buildCharacters(element('characters'), state.project, handlers, state.assetFilter)
    markCharacters(element('characters'), state.kind, state.tool)
    syncPanels()
    scheduleSave()
    // The shelf is made empty, and the window to fill it opens at once: a shelf
    // with nothing in it is a question, and the answer is two presses away.
    handlers.editGroup(group.id)
  },
  renameGroup(id, name) {
    const group = state.project.assetGroups.find((one) => one.id === id)
    if (!group || group.name === name.trim()) {
      buildCharacters(element('characters'), state.project, handlers, state.assetFilter)
      return
    }
    begin(t('Changed the shelves'))
    renameAssetGroup(state.project, id, name)
    state.history.commit(state.project)
    buildCharacters(element('characters'), state.project, handlers, state.assetFilter)
    syncPanels()
    scheduleSave()
  },
  removeGroup(id) {
    const group = state.project.assetGroups.find((one) => one.id === id)
    if (!group) return
    begin(t('Changed the shelves'))
    removeAssetGroup(state.project, id)
    state.history.commit(state.project)
    buildCharacters(element('characters'), state.project, handlers, state.assetFilter)
    syncPanels()
    scheduleSave()
    // The things that were on the shelf are still in the palette: the shelf is a
    // way of reaching them, never the place they live.
    showToast(t('{name} is gone. Its things are still in the palette.', { name: group.name }))
  },
  editGroup(id) {
    openGroupPicker(state.project, id, {
      toggle(item) {
        begin(t('Changed the shelves'))
        toggleGroupItem(state.project, id, item)
        state.history.commit(state.project)
        buildCharacters(element('characters'), state.project, handlers, state.assetFilter)
        syncPanels()
        scheduleSave()
      }
    })
    openDialog('shelf-overlay')
  },
  pickPortal(kind) {
    state.portalKind = kind
    state.tool = 'portal'
    state.portalStart = null
    syncPanels()
    showToast(t('Click where the portal starts, then where it comes out.'))
  },
  pickBuilding(presetId) {
    state.building = presetId
    state.tool = 'stamp'
    state.portalStart = null
    syncPanels()
    editor.requestDraw()
    showToast(t('Click the map where the door goes: the building grows upward from it.'))
  },
  setTool(tool) {
    state.tool = tool
    if (tool !== 'portal') state.portalStart = null
    syncPanels()
    // The card belongs to the tool: the zone tool opens the list of the areas,
    // and every other tool goes back to what was selected on the map.
    renderCardNow()
    editor.requestDraw()
  },
  setName(id, name) {
    const character = here(state.project).characters.find((c) => c.id === id)
    if (!character) return
    const clean = name.trim().slice(0, 40)
    if ((character.name ?? '') === clean) return
    begin(t('Changed the card'))
    // An empty name is no name at all: the drawing and the kind stand in, which
    // is what every world written before this field did.
    if (clean) character.name = clean
    else delete character.name
    state.history.commit(state.project)
    scheduleSave()
    renderCardNow()
  },
  setLines(id, text) {
    const character = here(state.project).characters.find((c) => c.id === id)
    if (!character) return
    begin(t('Changed the card'))
    character.lines = text
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.length > 0)
      .slice(0, MAX_LINES)
    state.history.commit(state.project)
    scheduleSave()
    syncStatus()
  },
  setFacing(id, direction) {
    const character = here(state.project).characters.find((c) => c.id === id)
    if (!character || character.direction === direction) return
    begin(t('Changed the card'))
    character.direction = direction
    state.history.commit(state.project)
    editor.requestDraw()
    scheduleSave()
  },
  setCharacterSheet(id, sheetId) {
    const character = here(state.project).characters.find((c) => c.id === id)
    if (!character) return
    begin(t('Changed the card'))
    character.sheetId = sheetId
    state.history.commit(state.project)
    renderCardNow()
    editor.requestDraw()
    scheduleSave()
  },
  setDoll(id, doll) {
    const character = here(state.project).characters.find((c) => c.id === id)
    if (!character) return
    begin(t('Changed the card'))
    character.doll = doll
    state.history.commit(state.project)
    renderCardNow()
    editor.requestDraw()
    scheduleSave()
  },
  setCombatSheet(id, sheetId) {
    const character = here(state.project).characters.find((c) => c.id === id)
    if (!character) return
    begin(t('Changed the card'))
    character.combatSheetId = sheetId
    state.history.commit(state.project)
    scheduleSave()
  },
  setBattleScene(id, sceneId) {
    const character = here(state.project).characters.find((c) => c.id === id)
    if (!character) return
    begin(t('Changed the card'))
    character.battleSceneId = sceneId
    state.history.commit(state.project)
    renderCardNow()
    scheduleSave()
  },
  makeFight(id) {
    const character = here(state.project).characters.find((c) => c.id === id)
    if (!character) return
    begin(t('Changed a cutscene'))
    const scene: Scene = {
      id: nextSceneId(state.project),
      name: t('The fight with {name}', { name: nameOf(state.project, character) }),
      chainId: null,
      steps: buildRecipe(state.project, 'fight', { who: id, words: '', sign: '!' }),
      transition: null,
      kind: 'story',
      song: null
    }
    state.project.scenes.push(scene)
    // A fight the maker asked for is the meeting of that character: the hero
    // comes up to it, the words are said, the battle happens.
    character.faceSceneId = scene.id
    state.history.commit(state.project)
    renderCardNow()
    scheduleSave()
  },
  setFaceScene(id, sceneId) {
    const character = here(state.project).characters.find((c) => c.id === id)
    if (!character) return
    begin(t('Changed the card'))
    character.faceSceneId = sceneId
    state.history.commit(state.project)
    renderCardNow()
    scheduleSave()
  },
  setFighter(id, value) {
    const character = here(state.project).characters.find((c) => c.id === id)
    if (!character) return
    begin(t('Changed the card'))
    character.fighter = value
    state.history.commit(state.project)
    renderCardNow()
    scheduleSave()
  },
  createCharacter(kind) {
    begin(t('Added {name}', { name: t(CHARACTERS[kind].name) }))
    const cell = freeCellBesideHero(state.project)
    const created = placeCharacter(state.project, kind, cell.col, cell.row)
    state.history.commit(state.project)
    select(created.id)
    syncStatus()
    editor.requestDraw()
    scheduleSave()
    return created.id
  },
  pickCharacter(id) {
    select(id)
  },
  placeNextToHero(id) {
    const cell = freeCellBesideHero(state.project)
    begin(t('Changed the card'))
    if (!moveCharacter(state.project, id, cell.col, cell.row)) return
    state.history.commit(state.project)
    renderCardNow()
    editor.requestDraw()
    scheduleSave()
  },
  pickZone(id) {
    state.selectedZoneId = id
    renderCardNow()
    editor.requestDraw()
  },
  renameZone(id, name) {
    const zone = findZone(state.project, id)
    if (!zone || zone.name === name) return
    begin(t('Changed the card'))
    zone.name = name.slice(0, 40)
    state.history.commit(state.project)
    renderCardNow()
    editor.requestDraw()
    scheduleSave()
  },
  setZoneInk(id, ink) {
    const zone = findZone(state.project, id)
    if (!zone || zone.ink === ink) return
    begin(t('Changed the card'))
    zone.ink = ink
    state.history.commit(state.project)
    renderCardNow()
    editor.requestDraw()
    scheduleSave()
  },
  removeZone(id) {
    if (!here(state.project).zones.some((zone) => zone.id === id)) return
    begin(t('Changed the card'))
    removeZone(state.project, id)
    state.history.commit(state.project)
    state.selectedZoneId = null
    renderCardNow()
    editor.requestDraw()
    scheduleSave()
  },
  openSteps(id) {
    openCharacterSteps(state.project, handlers, id, () => renderCardNow())
    openDialog('steps-overlay')
    renderCharacterSteps()
  },
  duplicateCharacter(id) {
    begin(t('Duplicated a character'))
    const copy = duplicateCharacter(state.project, id)
    if (!copy) return
    state.history.commit(state.project)
    select(copy.id)
    syncStatus()
    editor.requestDraw()
    scheduleSave()
  },
  removeSelected() {
    if (state.tool === 'zone' && state.selectedZoneId) {
      handlers.removeZone(state.selectedZoneId)
      return
    }
    // With a rectangle in hand, Delete empties the rectangle rather than the one
    // thing that happens to be selected.
    if (state.tool === 'select' && editor.selection) {
      handlers.clearSelection()
      return
    }
    if (!state.selectedId) return
    const going = here(state.project).characters.find((one) => one.id === state.selectedId)
    begin(going ? t('Removed {name}', { name: nameOf(state.project, going) }) : t('Removed a thing'))
    if (removeCharacter(state.project, state.selectedId)) {
      state.history.commit(state.project)
      select(null)
      // The count in the status bar is part of removing somebody: it used to
      // stay one high until the next change on the map.
      syncStatus()
      scheduleSave()
    }
  },
  copySelection() {
    const box = editor.selection
    if (!box) {
      showToast(t('Mark a rectangle on the map first.'))
      return
    }
    state.clipboard = copyRegion(here(state.project), box)
    renderCardNow()
    showToast(
      box.cols === 1 && box.rows === 1
        ? t('Copied the cell.')
        : t('Copied {cols} × {rows} cells.', { cols: box.cols, rows: box.rows })
    )
  },
  pasteSelection() {
    const region = state.clipboard
    if (!region) {
      showToast(t('Nothing is copied yet.'))
      return
    }
    const box = editor.selection
    const col = box ? box.col : 0
    const row = box ? box.row : 0
    begin(t('Pasted a block'))
    const written = pasteRegion(state.project, region, col, row)
    state.history.commit(state.project)
    state.selectedId = null
    syncPanels()
    syncStatus()
    renderCardNow()
    scheduleSave()
    editor.requestDraw()
    showToast(t('Pasted {count} cells.', { count: written }))
  },
  clearSelection() {
    const box = editor.selection
    if (!box) return
    begin(t('Emptied a block'))
    clearRegion(state.project, box)
    state.history.commit(state.project)
    state.selectedId = null
    state.selectedPortalId = null
    syncPanels()
    syncStatus()
    renderCardNow()
    scheduleSave()
    editor.requestDraw()
    showToast(t('{count} cells back to grass.', { count: box.cols * box.rows }))
  },
  removePortal(id) {
    if (!here(state.project).portals.some((portal) => portal.id === id)) return
    begin(t('Changed the card'))
    if (removePortal(state.project, id)) {
      state.history.commit(state.project)
      if (state.selectedPortalId === id) state.selectedPortalId = null
      renderCardNow()
      editor.requestDraw()
      scheduleSave()
    }
  },
  changePortal(id, patch) {
    const portal = here(state.project).portals.find((entry) => entry.id === id)
    if (!portal) return
    begin(t('Changed the card'))
    Object.assign(portal, patch)
    // A door that changes scene lands in the middle of the new one: the cell it
    // was pointing at belongs to a map that is no longer the one it arrives in.
    if (patch.placeId !== undefined) {
      const arrival = placeById(state.project, portal.placeId)
      portal.toCol = Math.floor(arrival.map.cols / 2)
      portal.toRow = Math.floor(arrival.map.rows / 2)
    }
    state.history.commit(state.project)
    renderCardNow()
    editor.requestDraw()
    scheduleSave()
  },
  openScenes() {
    openScenesWindow()
  },
  newWorld() {
    replaceProject(createEmptyProject(), t('Emptied the world'))
    showToast(t('New empty world. Undo restores the previous one.'))
  },
  starterWorld() {
    replaceProject(createStarterProject(), t('Opened the lazy village'))
    showToast(t('The starter village is back.'))
  }
}

const sceneHandlers: SceneHandlers = {
  askAi: () => openAiPicker(),
  addScene() {
    begin(t('Changed a cutscene'))
    state.project.scenes.push({
      id: nextSceneId(state.project),
      name: t('Cutscene {n}', { n: state.project.scenes.length + 1 }),
      chainId: null,
      steps: [],
      transition: null,
      kind: 'story',
      song: null
    })
    state.history.commit(state.project)
    buildScenes(state.project, sceneHandlers)
    scheduleSave()
  },
  removeScene(id) {
    begin(t('Changed a cutscene'))
    if (removeScene(state.project, id)) {
      state.history.commit(state.project)
      buildScenes(state.project, sceneHandlers)
      renderCardNow()
      scheduleSave()
    }
  },
  renameScene(id, name) {
    const scene = state.project.scenes.find((entry) => entry.id === id)
    if (!scene || scene.name === name) return
    begin(t('Changed a cutscene'))
    scene.name = name.slice(0, 40)
    state.history.commit(state.project)
    buildScenes(state.project, sceneHandlers)
    scheduleSave()
  },
  setSceneSong(id, song) {
    const scene = state.project.scenes.find((entry) => entry.id === id)
    if (!scene) return
    begin(t('Changed a cutscene'))
    scene.song = song
    state.history.commit(state.project)
    buildScenes(state.project, sceneHandlers)
    scheduleSave()
  },
  pickSceneSong(id) {
    const scene = state.project.scenes.find((entry) => entry.id === id)
    if (!scene) return
    pickSong({
      title: t('Which song does this scene bring in?'),
      note: t(
        'A scene with no song of its own keeps the one playing. That is how music continues from one scene to the next.'
      ),
      none: t('Let the music play on'),
      current: scene.song,
      onPick: (chosen) => sceneHandlers.setSceneSong(id, chosen)
    })
  },
  setSceneTransition(id, transition) {
    const scene = state.project.scenes.find((entry) => entry.id === id)
    if (!scene) return
    begin(t('Changed a cutscene'))
    scene.transition = transition
    state.history.commit(state.project)
    scheduleSave()
  },
  setSceneKind(id, kind) {
    const scene = state.project.scenes.find((entry) => entry.id === id)
    if (!scene || scene.kind === kind) return
    begin(t('Changed a cutscene'))
    scene.kind = kind
    state.history.commit(state.project)
    renderCardNow()
    scheduleSave()
  },
  addStep(sceneId) {
    const scene = state.project.scenes.find((entry) => entry.id === sceneId)
    if (!scene || scene.steps.length >= MAX_STEPS) return
    begin(t('Changed a cutscene'))
    scene.steps.push({ kind: 'wait', duration: 0.5 })
    state.history.commit(state.project)
    showStep([scene.steps.length - 1])
    buildScenes(state.project, sceneHandlers)
    scheduleSave()
  },
  addRecipe(sceneId, steps) {
    const scene = state.project.scenes.find((entry) => entry.id === sceneId)
    if (!scene || !steps.length) return
    const room = MAX_STEPS - scene.steps.length
    if (room <= 0) return
    begin(t('Changed a cutscene'))
    scene.steps.push(...steps.slice(0, room).map((step) => cloneStep(step)))
    state.history.commit(state.project)
    showStep([scene.steps.length - 1])
    buildScenes(state.project, sceneHandlers)
    scheduleSave()
  },
  addGroup(sceneId) {
    const scene = state.project.scenes.find((entry) => entry.id === sceneId)
    if (!scene || scene.steps.length >= MAX_STEPS) return
    begin(t('Changed a cutscene'))
    scene.steps.push({ kind: 'group', name: t('New group'), steps: [] })
    state.history.commit(state.project)
    showStep([scene.steps.length - 1])
    buildScenes(state.project, sceneHandlers)
    scheduleSave()
  },
  addStepToGroup(sceneId, groupPath) {
    const scene = state.project.scenes.find((entry) => entry.id === sceneId)
    if (!scene) return
    const group = stepAtPath(scene.steps, groupPath)
    if (!group || group.kind !== 'group' || group.steps.length >= MAX_STEPS) return
    begin(t('Changed a cutscene'))
    group.steps.push({ kind: 'wait', duration: 0.5 })
    state.history.commit(state.project)
    showStep([...groupPath, group.steps.length - 1])
    buildScenes(state.project, sceneHandlers)
    scheduleSave()
  },
  removeStep(sceneId, path) {
    const scene = state.project.scenes.find((entry) => entry.id === sceneId)
    if (!scene) return
    const list = listAtPath(scene.steps, path)
    const index = path[path.length - 1]
    if (!list[index]) return
    begin(t('Changed a cutscene'))
    list.splice(index, 1)
    state.history.commit(state.project)
    showStep([...path.slice(0, -1), Math.max(0, Math.min(index, list.length - 1))])
    buildScenes(state.project, sceneHandlers)
    scheduleSave()
  },
  moveStep(sceneId, path, delta) {
    const scene = state.project.scenes.find((entry) => entry.id === sceneId)
    if (!scene) return
    const list = listAtPath(scene.steps, path)
    const index = path[path.length - 1]
    const target = index + delta
    if (!list[index] || target < 0 || target >= list.length) return
    begin(t('Changed a cutscene'))
    const moved: SceneStep = list[index]
    list.splice(index, 1)
    list.splice(target, 0, moved)
    state.history.commit(state.project)
    showStep([...path.slice(0, -1), target])
    buildScenes(state.project, sceneHandlers)
    scheduleSave()
  },
  copyStep(sceneId, path) {
    const scene = state.project.scenes.find((entry) => entry.id === sceneId)
    if (!scene) return
    const step = stepAtPath(scene.steps, path)
    if (!step) return
    setStepClipboard([cloneStep(step)])
    showToast(t('Copied. Paste it after any step, in any scene.'))
    buildScenes(state.project, sceneHandlers)
  },
  pasteSteps(sceneId, after) {
    const scene = state.project.scenes.find((entry) => entry.id === sceneId)
    if (!scene) return
    const clip = getStepClipboard()
    if (!clip.length) return
    const list = listAtPath(scene.steps, after)
    const at = after[after.length - 1] + 1
    if (list.length + clip.length > MAX_STEPS) {
      showToast(t('Too many steps in one list: the limit is {n}.', { n: MAX_STEPS }))
      return
    }
    begin(t('Changed a cutscene'))
    list.splice(at, 0, ...clip.map(cloneStep))
    state.history.commit(state.project)
    showStep([...after.slice(0, -1), at])
    buildScenes(state.project, sceneHandlers)
    scheduleSave()
    showToast(t('Pasted {n} steps.', { n: clip.length }))
  },
  importPicture() {
    const where = currentStep()
    if (!where) return
    // The new picture goes straight into the step that asked for it: an import
    // that lands in a list somewhere else is a chore, not a tool.
    wantPicture = (picture) => {
      sceneHandlers.changeStep(where.sceneId, where.path, { kind: 'picture', pictureId: picture.id, fit: 'contain', duration: 2 })
    }
    element<HTMLInputElement>('picture-file').click()
  },
  changeStep(sceneId, path, step) {
    const scene = state.project.scenes.find((entry) => entry.id === sceneId)
    if (!scene) return
    const list = listAtPath(scene.steps, path)
    if (!list[path[path.length - 1]]) return
    begin(t('Changed a cutscene'))
    list[path[path.length - 1]] = step
    state.history.commit(state.project)
    buildScenes(state.project, sceneHandlers)
    scheduleSave()
  }
}

const worldHandlers: WorldHandlers = {
  resizeMap(cols, rows) {
    const active = here(state.project)
    if (cols === active.map.cols && rows === active.map.rows) return
    // The ground of a scene lives in that scene, not at the top of the file.
    applyProject(
      normalizeProject(resizePlaceMap(state.project, active.id, cols, rows)),
      t('Resized a scene')
    )
    buildWorld(state.project, worldHandlers)
    showToast(t('The world is now {cols}×{rows} tiles.', { cols, rows }))
  },
  setTransition(id: TransitionId) {
    if (state.project.transition === id) return
    begin(t('Changed the world'))
    state.project.transition = id
    state.history.commit(state.project)
    scheduleSave()
  },
  selectPlace(id) {
    switchPlace(id)
  },
  setPlaceSong(placeId, song) {
    const place = placeById(state.project, placeId)
    if (!place || place.song === song) return
    begin(t('Changed the world'))
    place.song = song
    state.history.commit(state.project)
    buildWorld(state.project, worldHandlers)
    scheduleSave()
  },
  setPlaceLook(placeId, look) {
    const place = placeById(state.project, placeId)
    if (!place || (place.look ?? 'none') === look) return
    begin(t('Changed the world'))
    place.look = look
    state.history.commit(state.project)
    buildWorld(state.project, worldHandlers)
    scheduleSave()
    editor.requestDraw()
  },
  setPlaceWeather(placeId, weather) {
    const place = placeById(state.project, placeId)
    if (!place || (place.weather ?? 'none') === weather) return
    begin(t('Changed the world'))
    place.weather = weather
    state.history.commit(state.project)
    buildWorld(state.project, worldHandlers)
    scheduleSave()
    editor.requestDraw()
  },
}

const rulesHandlers: RulesHandlers = {
  applyPreset(id) {
    const preset = presetById(id)
    if (!preset) return
    begin(t('Changed a rule'))
    applyRulePreset(state.project, id)
    state.history.commit(state.project)
    buildRules(state.project, rulesHandlers)
    renderCardNow()
    scheduleSave()
    showToast(t('The rules of {name} are in place.', { name: t(preset.name) }))
  },
  setRule(key, value) {
    begin(t('Changed a rule'))
    state.project.rules[key] = value
    state.history.commit(state.project)
    buildRules(state.project, rulesHandlers)
    syncPanels()
    scheduleSave()
  },
  setStyle(key, value) {
    begin(t('Changed a rule'))
    state.project.style[key] = value
    state.history.commit(state.project)
    buildRules(state.project, rulesHandlers)
    scheduleSave()
  },
  setCombat(kind) {
    if (state.project.combat.kind === kind) return
    begin(t('Changed a rule'))
    state.project.combat.kind = kind
    settleRules(state.project)
    state.history.commit(state.project)
    buildRules(state.project, rulesHandlers)
    renderCardNow()
    scheduleSave()
  },
  setEncounters(chance, foes) {
    const enc = state.project.combat.encounters
    if (enc.chance === chance && enc.foes.join() === foes.join()) return
    begin(t('Changed a rule'))
    // The weighted tables are a list of their own: moving the flat rule never
    // throws them away, or a maker would lose a route by touching a slider.
    state.project.combat.encounters = { ...enc, chance, foes: [...foes] }
    state.history.commit(state.project)
    buildRules(state.project, rulesHandlers)
    scheduleSave()
  },
  setEncounterTables(tables) {
    const enc = state.project.combat.encounters
    if (JSON.stringify(enc.tables ?? []) === JSON.stringify(tables)) return
    begin(t('Changed a rule'))
    state.project.combat.encounters = tables.length ? { ...enc, tables } : { chance: enc.chance, foes: [...enc.foes] }
    state.history.commit(state.project)
    buildRules(state.project, rulesHandlers)
    scheduleSave()
  },
  setSight(patch) {
    const sight = state.project.combat.sight
    if (Object.entries(patch).every(([key, value]) => sight[key as keyof typeof sight] === value)) return
    begin(t('Changed a rule'))
    state.project.combat.sight = { ...sight, ...patch }
    state.history.commit(state.project)
    buildRules(state.project, rulesHandlers)
    scheduleSave()
  },
  importLogo() {
    wantPicture = (picture) => rulesHandlers.setTitle('logoPictureId', picture.id)
    element<HTMLInputElement>('picture-file').click()
  },
  setTitle(key, value) {
    begin(t('Changed a rule'))
    state.project.title[key] = value
    state.history.commit(state.project)
    buildRules(state.project, rulesHandlers)
    scheduleSave()
  },
  setTime(key, value) {
    begin(t('Changed a rule'))
    state.project.time[key] = value
    // Two rules that cancel each other out are put back on their feet before the
    // change is written: see settleRules.
    settleRules(state.project)
    state.history.commit(state.project)
    buildRules(state.project, rulesHandlers)
    scheduleSave()
  },
  setFarm(key, value) {
    begin(t('Changed a rule'))
    state.project.farm[key] = value
    settleRules(state.project)
    state.history.commit(state.project)
    buildRules(state.project, rulesHandlers)
    scheduleSave()
  },
  setJournal(enabled) {
    begin(t('Changed a rule'))
    state.project.journal.enabled = enabled
    state.history.commit(state.project)
    buildRules(state.project, rulesHandlers)
    scheduleSave()
  },
  setMenu(style) {
    begin(t('Changed a rule'))
    state.project.menu.style = style
    state.history.commit(state.project)
    buildRules(state.project, rulesHandlers)
    scheduleSave()
  },
  setMusic(enabled) {
    begin(t('Changed a rule'))
    state.project.music.enabled = enabled
    state.history.commit(state.project)
    buildRules(state.project, rulesHandlers)
    scheduleSave()
  },
  setDefaultSong(id) {
    begin(t('Changed a rule'))
    state.project.music.defaultSongId = id
    state.history.commit(state.project)
    buildRules(state.project, rulesHandlers)
    scheduleSave()
  },
  pickDefaultSong() {
    pickSong({
      title: t('Which song does a new game start with?'),
      note: t('The scene music overrides it, and a scene without music keeps it playing.'),
      none: t('Nothing in particular'),
      current: state.project.music.defaultSongId,
      onPick: (chosen) => rulesHandlers.setDefaultSong(chosen)
    })
  },
  openMusic() {
    closeDialog('rules-overlay')
    openMusicWindow()
  },
  addFlag() {
    const project = state.project
    let number = project.flags.length + 1
    while (project.flags.some((flag) => flag.id === `f${number}`)) number += 1
    state.history.begin(project)
    project.flags.push({
      id: `f${number}`,
      name: t('Flag {n}', { n: number }),
      kind: 'on',
      start: false,
      chainId: null
    })
    state.history.commit(project)
    buildRules(project, rulesHandlers)
    scheduleSave()
  },
  changeFlag(id, patch) {
    const flag = state.project.flags.find((one) => one.id === id)
    if (!flag) return
    begin(t('Changed a rule'))
    const wasKind = flag.kind
    Object.assign(flag, patch)
    // A flag that changes kind drags its old values into the new kind: a word
    // where a number belongs is a question that can never be answered.
    if (patch.kind && patch.kind !== wasKind) retuneFlag(state.project, id)
    state.history.commit(state.project)
    buildRules(state.project, rulesHandlers)
    scheduleSave()
  },
  gotoCell(placeId, col, row) {
    if (!placeById(state.project, placeId)) return
    closeDialog('rules-overlay')
    showView('scene')
    if (state.project.activePlaceId !== placeId) switchPlace(placeId)
    const who = characterAt(state.project, col, row)
    select(who ? who.id : null)
    editor.focusCell(col, row)
  },
  mend(issue) {
    const project = state.project
    // A hole in a building is mended on the map, and the maker is taken to the
    // cell: a wall put back where nobody is looking is a change nobody saw.
    const hole = groundRepair(project, issue)
    if (hole) {
      rulesHandlers.gotoCell(hole.placeId, hole.col, hole.row)
      editor.paintCell(hole.col, hole.row, hole.ground)
      // The window is built again so the line the maker just mended is not left
      // in a list that no longer agrees with the map.
      buildRules(project, rulesHandlers)
      return
    }
    const repair = questRepair(project, issue)
    if (!repair) return
    const quest = project.quests.find((one) => one.id === repair.questId)
    if (!quest) return
    begin(t('Changed a rule'))
    Object.assign(quest, repair.patch)
    state.history.commit(project)
    buildRules(project, rulesHandlers)
    scheduleSave()
  },
  removeFlag(id) {
    const project = state.project
    state.history.begin(project)
    removeFlag(project, id)
    state.history.commit(project)
    buildRules(project, rulesHandlers)
    scheduleSave()
  },
  makeOpeningScene() {
    const project = state.project
    state.history.begin(project)
    const scene: Scene = {
      id: nextSceneId(project),
      name: t('Opening'),
      steps: openingSteps(project),
      transition: null,
      kind: 'title',
      song: null,
      chainId: null
    }
    project.scenes.push(scene)
    // An opening that hands over to nothing would be two cards and then the
    // game: the button makes the pair, because that is what an opening is for.
    project.title.menu = true
    state.history.commit(project)
    buildRules(project, rulesHandlers)
    renderCardNow()
    scheduleSave()
    showToast(t('{name} is saved in the Cutscenes window.', { name: scene.name }))
  },
  makeBattleScene(kind) {
    const project = state.project
    state.history.begin(project)
    const scene: Scene = {
      id: nextSceneId(project),
      name: t('Combat'),
      steps: battleSceneSteps(project, kind),
      transition: null,
      kind: 'battle',
      song: null,
      chainId: null
    }
    project.scenes.push(scene)
    state.history.commit(project)
    buildRules(project, rulesHandlers)
    renderCardNow()
    scheduleSave()
    showToast(t('{name} is saved in the Cutscenes window.', { name: scene.name }))
  }
}

function openRulesWindow(): void {
  buildRules(state.project, rulesHandlers)
  openDialog('rules-overlay')
}

/** The find box: the same key opens it and puts it away. */
function openFind(): void {
  if (isPaletteOpen()) closePalette()
  else openPalette(paletteEntries())
}

/** The game from the cell the maker is looking at: no title, no introduction. */
function playFromHere(): void {
  hideToast()
  play.start(state.project, { here: true })
}

/**
 * Everything the find box can reach, built when it opens: the views, every scene
 * by its code, everything the palette can place, the rules tab by tab, and the
 * commands. It is a picture of the project as it stands, so it cannot go stale.
 */
function paletteEntries(): PaletteEntry[] {
  const project = state.project
  const entries: PaletteEntry[] = []

  const views: Array<{ label: string; open: () => void }> = [
    { label: t('Scene'), open: () => showView('scene') },
    { label: t('Story'), open: () => openStoryMap() },
    { label: t('The map'), open: () => openWorldWindow() },
    { label: t('Cutscenes'), open: () => openScenesWindow() },
    { label: t('Quests'), open: () => openQuestsWindow() },
    { label: t('Music'), open: () => openMusicWindow() },
    { label: t('Rules'), open: () => openRulesWindow() },
    { label: t('Bag'), open: () => openBagWindow() }
  ]
  for (const view of views) entries.push({ label: view.label, group: t('View'), run: view.open })

  for (const place of project.places) {
    const code = placeCode(project, place)
    entries.push({
      label: `${code} · ${place.name}`,
      group: t('Scene'),
      hint: t('Open it on the map'),
      run: () => {
        showView('scene')
        switchPlace(place.id)
      }
    })
  }

  for (const kind of Object.keys(CHARACTERS) as CharacterKind[]) {
    if (kind === 'hero') continue
    entries.push({
      label: t(CHARACTERS[kind].name),
      group: t('Place'),
      hint: t('Pick it, then click the map'),
      run: () => {
        showView('scene')
        handlers.pickKind(kind)
      }
    })
  }

  for (const preset of BUILDING_PRESETS) {
    entries.push({
      label: t(preset.name),
      group: t('Building'),
      hint: t('Pick it, then click where the door goes'),
      run: () => {
        showView('scene')
        handlers.pickBuilding(preset.id)
      }
    })
  }

  for (const tab of RULES_TAB_ORDER) {
    entries.push({
      label: `${t('Rules')}: ${t(tab.label)}`,
      group: t('Rule'),
      run: () => {
        showRulesTab(tab.id)
        openRulesWindow()
      }
    })
  }

  entries.push({
    label: t('Play'),
    group: t('Command'),
    hint: t('F5'),
    run: () => {
      hideToast()
      play.start(project)
    }
  })
  entries.push({
    label: t('Play from here'),
    group: t('Command'),
    hint: t('F6 · the scene in hand, without the title'),
    run: () => playFromHere()
  })
  entries.push({
    label: t('Copy this scene'),
    group: t('Command'),
    hint: t('With its people, its doors and its areas'),
    run: () => duplicateCurrentPlace()
  })
  entries.push({
    label: t('New character'),
    group: t('Command'),
    hint: t('The list, the look, the talk, the cell'),
    run: () => handlers.openSteps(null)
  })
  entries.push({
    label: t('Export game…'),
    group: t('Command'),
    run: () => openExportWindow()
  })
  entries.push({
    label: t('Checks'),
    group: t('Command'),
    hint: t('Everything that does not add up'),
    run: () => {
      showRulesTab('checks')
      openRulesWindow()
    }
  })

  return entries
}

/** The map of the story: people, answers, flags, errands and scenes. */
function openStoryMap(): void {
  // The window is opened first: the picture measures itself to fit, and a hidden
  // window measures zero.
  openDialog('trame-overlay')
  openTrame(state.project, trameHandlers)
}

function closeStoryMap(): void {
  closeDialog('trame-overlay')
  editor.requestDraw()
}

/**
 * A card of the map knows where it is written: this is the way back to it, so a
 * person can read the story and then change it without hunting for the window.
 */
function openStoryPlace(place: StoryPlace): void {
  closeStoryMap()
  if (place.conversationId && place.characterId) {
    openConversation(place.characterId)
    return
  }
  // A prop has no window of its own: it is a thing on the map, and its card is
  // where it is written. So the map is brought to it and the card opened —
  // including when the line was found in a scene the maker was not looking at.
  if (place.characterId) {
    let home = here(state.project)
    let character = home.characters.find((one) => one.id === place.characterId) ?? null
    if (!character) {
      const elsewhere = state.project.places.find((one) =>
        one.characters.some((c) => c.id === place.characterId)
      )
      if (elsewhere) {
        showView('scene')
        switchPlace(elsewhere.id)
        home = here(state.project)
        character = home.characters.find((one) => one.id === place.characterId) ?? null
      }
    }
    if (character) {
      showView('scene')
      select(character.id)
      editor.focusCell(character.x, character.y)
      return
    }
  }
  if (place.flagId) {
    showRulesTab('story')
    openRulesWindow()
    return
  }
  if (place.questId) {
    openQuestsWindow()
    return
  }
  if (place.sceneId) {
    openScenesWindow()
  }
}

function openPrefsWindow(): void {
  buildPrefs(prefs, prefsHandlers)
  openDialog('prefs-overlay')
}

/** Which page is in the panel at the bottom, so it is not reloaded twice. */
let shownAi: string | null = null

function openAiPicker(): void {
  buildAiPicker({
    open(id) {
      closeDialog('ai-overlay')
      showAiDock(id)
    }
  })
  openDialog('ai-overlay')
}

/**
 * The AI helper, docked at the bottom. It is a webview: the page is somebody
 * else's, and it gets no bridge and no files. If the page cannot be shown, it
 * opens in the browser instead, which is still a fine place to write dialogue.
 */
function showAiDock(id: string): void {
  const site = findAi(id)
  shownAi = site.id
  element('ai-name').textContent = site.name
  element('ai-dock').classList.remove('hidden')

  const page = element('ai-page')
  page.replaceChildren()
  if (isElectron) {
    const view = document.createElement('webview') as HTMLElement
    view.setAttribute('src', site.url)
    view.setAttribute('partition', 'persist:ai-helper')

    let fellBack = false
    const fallback = (): void => {
      if (fellBack) return
      fellBack = true
      hideAiDock()
      void window.lazy.system.openLink(site.url)
      showToast(t('The page cannot be shown here. It opens in your browser.'))
    }
    view.addEventListener('did-fail-load', fallback)
    view.addEventListener('render-process-gone', fallback)

    page.append(view)
  } else {
    // Nobody's page can be docked in a page: the sites that write dialogue refuse
    // to be framed, and an empty rectangle is worse than the truth. The desktop
    // version docks it; here the window says so and hands over the browser.
    element('ai-open').classList.remove('hidden')
    const note = desktopNote(
      t('The helper is docked in the desktop version. Here it opens in a tab of its own.')
    )
    if (note) page.append(note)
  }
}

function hideAiDock(): void {
  shownAi = null
  element('ai-page').replaceChildren()
  element('ai-dock').classList.add('hidden')
  element('ai-open').classList.add('hidden')
}

function cancelPortal(): void {
  state.portalStart = null
  closePortalWizard()
  closeDialog('portal-overlay')
  editor.requestDraw()
}

/**
 * The bar above the map: which scene is in hand, what it is called, and the
 * button that makes another. One line, because a scene is a place and not a
 * window.
 */
function syncPlaces(): void {
  const select = element<HTMLSelectElement>('places')
  const project = state.project
  select.replaceChildren()
  for (const place of project.places) {
    const option = document.createElement('option')
    option.value = place.id
    option.textContent = place.name
    select.append(option)
  }
  select.value = project.activePlaceId
  const name = element<HTMLInputElement>('place-name')
  if (document.activeElement !== name) name.value = here(project).name
}

function switchPlace(id: string): void {
  // A rectangle belongs to the scene it was drawn on; the copy travels.
  editor.clearSelection()
  if (!state.project.places.some((place) => place.id === id)) return
  if (state.project.activePlaceId === id) return
  // Looking at another scene is not an edit: it is where the maker is standing.
  // Recording it would put a step called "a change" in the list of every undo,
  // and Ctrl+Z would walk back through doors instead of through work.
  state.project.activePlaceId = id
  // The card in hand belongs to the scene that is no longer open.
  state.selectedId = null
  state.selectedPortalId = null
  projectReplaced()
}

/** A new scene, empty and of a size that fits a small house, with a name to change. */
function addPlace(): void {
  const project = state.project
  state.history.begin(project)
  const id = nextPlaceId(project)
  const place = createPlace(t('Scene {n}', { n: String(project.places.length + 1) }), 20, 15)
  place.id = id
  project.places.push(place)
  project.activePlaceId = id
  state.history.commit(project)
  state.selectedId = null
  state.selectedPortalId = null
  projectReplaced()
  element<HTMLSelectElement>('places').focus()
  showToast(t('{name} is a new scene. Paint it, then add a door.', { name: place.name }))
}

/**
 * The scene in hand, copied with its ground, its people, its doors and its
 * areas: the second house of a street is the first one with two things changed.
 */
function duplicateCurrentPlace(): void {
  const project = state.project
  const source = here(project)
  begin(t('Copied {name}', { name: source.name }))
  const copy = duplicatePlace(project, source.id)
  if (!copy) {
    state.history.commit(project)
    return
  }
  project.activePlaceId = copy.id
  state.history.commit(project)
  state.selectedId = null
  state.selectedPortalId = null
  projectReplaced()
  showToast(t('{name} is a copy of {from}.', { name: copy.name, from: source.name }))
}

function syncPanels(): void {
  syncPlaces()
  markTiles(element('tiles'), state.tile, state.tool)
  markCharacters(element('characters'), state.kind, state.tool)
  markBuildings(element('characters'), state.building, state.tool)
  markSheets(element('sheets'), state.sheet)
  markPortals(element('portals'), state.portalKind, state.tool)
  markTools(document.body, state.tool)
  // One pass of the checks feeds both the tab and the number in the header:
  // the second is what makes the first ever get looked at.
  const issues = checkProject(state.project)
  const trouble = issues.filter((issue) => issue.level === 'error').length
  // The number is everything worth reading; the colour says whether it is on
  // fire. A note that nobody sees is a note nobody acts on.
  const notes = issues.length - trouble
  const badge = element('checks-count')
  badge.textContent = String(trouble + notes)
  badge.classList.toggle('hidden', trouble + notes === 0)
  badge.classList.toggle('quiet', trouble === 0)
  element('checks').title =
    trouble > 0
      ? t('{count} problems to fix', { count: trouble })
      : notes > 0
        ? t('{count} notes to read', { count: notes })
        : t('No problems found')
  syncHistoryButtons()
  syncNextSteps()
}

function syncStatus(): void {
  const { map, characters } = here(state.project)
  const painted = map.ground.filter((value) => value !== 0).length
  const portals = here(state.project).portals.length
  const scenes = state.project.scenes.length
  countsLabel.textContent = t(
    '{cols}×{rows} tiles · {painted} painted · {characters} characters · portals {portals} · cutscenes {scenes}',
    {
      cols: map.cols,
      rows: map.rows,
      painted,
      characters: characters.length,
      portals,
      scenes
    }
  )
  syncHistoryButtons()
}

/**
 * The three things the program can see are missing, each with the button that
 * does it. Not a mascot and not a tour: one line above the status bar, and only
 * what the project itself says is missing.
 */
function nextSteps(): Array<{ label: string; action: string; run: () => void }> {
  const project = state.project
  const steps: Array<{ label: string; action: string; run: () => void }> = []
  const trouble = checkProject(project).filter((issue) => issue.level === 'error').length
  if (trouble > 0) {
    steps.push({
      label: t('{count} things do not add up.', { count: trouble }),
      action: t('Open the checks'),
      run: () => {
        showRulesTab('checks')
        openRulesWindow()
      }
    })
  }
  if (!here(project).portals.length) {
    steps.push({
      label: t('This scene has no way out.'),
      action: t('Add a door'),
      run: () => addDoorNearTheHero()
    })
  }
  if (project.music.enabled && !project.music.songs.length) {
    steps.push({
      label: t('The music is on and there is no song.'),
      action: t('Open the music'),
      run: () => openMusicWindow()
    })
  }
  const playable = playableFight(project.combat.kind)
  if (playable && !project.scenes.some((scene) => scene.kind === 'battle')) {
    steps.push({
      label: t('A fight cannot open: there is no battle scene.'),
      action: t('Make one'),
      run: () => {
        showRulesTab('combat')
        openRulesWindow()
      }
    })
  }
  const people = project.places.flatMap((place) => place.characters).filter((one) => one.kind !== 'hero')
  if (!people.length) {
    steps.push({
      label: t('Nobody lives in this world yet.'),
      action: t('New character'),
      run: () => handlers.openSteps(null)
    })
  }
  if (!steps.length) {
    steps.push({
      label: t('Nothing is missing.'),
      action: t('Play'),
      run: () => {
        hideToast()
        play.start(state.project)
      }
    })
  }
  return steps.slice(0, 3)
}

/** Opens the wizard of a door on the first free cell beside the hero. */
function addDoorNearTheHero(): void {
  handlers.pickPortal('door')
  openPortalWizardAt(freeCellBesideHero(state.project))
}

/** Draws the line of the next steps, above the status bar. */
function syncNextSteps(): void {
  const bar = element('next-steps')
  const steps = nextSteps()
  bar.replaceChildren()
  bar.classList.toggle('hidden', steps.length === 0)
  for (const step of steps) {
    const row = document.createElement('div')
    row.className = 'next-step'
    const label = document.createElement('span')
    label.className = 'next-label'
    label.textContent = step.label
    const go = document.createElement('button')
    go.type = 'button'
    go.className = 'ghost small'
    go.textContent = step.action
    go.addEventListener('click', () => step.run())
    row.append(label, go)
    bar.append(row)
  }
}

/** The two arrows, with the name of the step they would take. */
function syncHistoryButtons(): void {
  undoButton.disabled = !state.history.canUndo
  redoButton.disabled = !state.history.canRedo
  const back = state.history.undoLabel
  const again = state.history.redoLabel
  undoButton.title = back ? t('Undo {what} (Ctrl+Z)', { what: back }) : t('Undo (Ctrl+Z)')
  redoButton.title = again ? t('Redo {what} (Ctrl+Shift+Z)', { what: again }) : t('Redo (Ctrl+Shift+Z)')
}

function renderCardNow(): void {
  // The four steps window holds the project it was opened on, and an undo or an
  // import hands the editor a new object: it is pointed at the one in hand, so
  // the two windows never tell different stories.
  setCharacterStepsProject(state.project)
  if (state.tool === 'select') {
    renderSelection(element('card'), editor.selection, state.clipboard, handlers)
    return
  }
  if (state.tool === 'zone') {
    renderZones(element('card'), state.project, state.selectedZoneId, handlers)
    renderCharacterSteps()
    return
  }
  renderCard(element('card'), state.project, state.selectedId, state.selectedPortalId, state.sheet, handlers)
  // The four steps show the same character: one change, two windows.
  renderCharacterSteps()
}

function select(id: string | null): void {
  state.selectedId = id
  if (id) state.selectedPortalId = null
  renderCardNow()
  editor.requestDraw()
}

function selectPortal(id: string | null): void {
  state.selectedPortalId = id
  if (id) state.selectedId = null
  renderCardNow()
  editor.requestDraw()
}

/**
 * What can be done to this character, right where it stands: the same commands
 * the card offers, without going to the card to find them.
 */
/** The wizard of a door: the one place that knows where a portal is written. */
function openPortalWizardAt(cell: { col: number; row: number }): void {
  openPortalWizard(state.project, cell, state.portalKind, {
    create(portal) {
      begin(t('Added a door'))
      const created: Portal = { ...portal, id: nextPortalId(state.project) }
      here(state.project).portals.push(created)
      state.history.commit(state.project)
      state.selectedPortalId = created.id
      state.selectedId = null
      state.portalStart = null
      closePortalWizard()
      closeDialog('portal-overlay')
      renderCardNow()
      syncPanels()
      scheduleSave()
      editor.requestDraw()
    },
    cancel() {
      state.portalStart = null
      closePortalWizard()
      closeDialog('portal-overlay')
      editor.requestDraw()
    },
    buildInside() {
      const project = state.project
      state.history.begin(project)
      const spot = buildInsideScene(
        project,
        state.portalStart ?? { col: 0, row: 0 },
        t('The deck')
      )
      if (!spot) return null
      state.history.commit(project)
      buildWorld(state.project, worldHandlers)
      syncPanels()
      scheduleSave()
      editor.requestDraw()
      return spot
    }
  })
}

/**
 * What the window of a move reports back: carry the person, or leave the world
 * as it was. The move is one step of the undo history, and the scene in hand
 * follows it, so the maker sees where the person landed.
 */
function moveHandlers(who: Character): MoveCharacterHandlers {
  const id = who.id
  return {
    move(placeId: string) {
      const project = state.project
      const target = project.places.find((place) => place.id === placeId)
      if (!target) return
      const name = nameOf(project, who)
      begin(t('Moved {name} to {scene}', { name, scene: target.name }))
      const spot = moveCharacterToPlace(project, id, placeId)
      closeDialog('move-overlay')
      state.history.commit(project)
      if (!spot) {
        showToast(
          t('{scene} has no free cell for {name}: clear one, or paint a floor.', {
            scene: target.name,
            name
          })
        )
        return
      }
      switchPlace(placeId)
      select(id)
      syncPanels()
      scheduleSave()
      showToast(t('{name} is in {scene} now.', { name, scene: target.name }))
    },
    cancel() {
      closeDialog('move-overlay')
    }
  }
}

function openCharacterMenu(who: Character, at: { x: number; y: number }): void {
  const title = nameOf(state.project, who)
  const items: MenuItem[] = []

  if (who.kind !== 'hero') {
    // An errand starts at the person it belongs to: the panel opens already
    // knowing who asks.
    const errand = state.project.quests.find((quest) => quest.giverId === who.id)
    items.push({
      label: errand ? t('Their errand') : t('Give them an errand'),
      hint: errand
        ? t('{name} already gives one; another would never be heard.', { name: errand.name })
        : t('Two answers, and it is made.'),
      run: () => openQuestWizard(state.project, questHandlers, who.id)
    })
    items.push({
      label: who.conversationId ? t('The conversation') : t('Write the conversation'),
      run: () => openConversation(who.id)
    })
    items.push({
      label: t('Duplicate'),
      hint: t('Same look and the same talk, to change here.'),
      run: () => handlers.duplicateCharacter(who.id)
    })
    // A person can be needed in two scenes, and one of them is where they are
    // not: carrying them is the answer, making a second one only looks like it.
    if (state.project.places.length > 1) {
      items.push({
        label: t('Move to another scene…'),
        hint: t('The same person, with their name, their talk and their sprite.'),
        run: () => openMoveCharacter(state.project, who.id, moveHandlers(who))
      })
    }
  }
  items.push({
    label: t('Remove from the world'),
    run: () => {
      select(who.id)
      handlers.removeSelected()
    }
  })

  openContextMenu(at, items, title)
}

/** Everything that has to happen when the project changes as a whole. */
function projectReplaced(): void {
  // The menu belonged to a character of the project that just went away.
  closeContextMenu()
  gameName.value = state.project.name
  state.selectedId = null
  state.selectedPortalId = null
  state.selectedZoneId = null
  state.portalStart = null
  state.sheet = null
  buildSheets(element('sheets'), state.project, state.sheet, handlers)
  buildCharacters(element('characters'), state.project, handlers, state.assetFilter)
  buildRecent(element('recent'), state.recent, handlers)
  renderCardNow()
  syncPanels()
  syncStatus()
  // The window may still be settling — a panel closing, a scrollbar going away —
  // and a fit measured on a moving layout puts the map a cell or two off. Next
  // frame it is the layout a person is looking at.
  if (editor) requestAnimationFrame(() => editor.fit())
  scheduleSave()
}

function replaceProject(project: Project, label = ''): void {
  begin(label)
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

/**
 * Writes the game as the player chose: one page, one page for a phone, or a
 * cartridge for a handheld library. In a browser and on Android the file is
 * handed over (a download, or the share sheet), so there is no folder to show.
 */
async function exportGame(target: GameTarget): Promise<void> {
  const result = await window.lazy.game.exportGame(
    target,
    JSON.stringify(state.project),
    state.project.name
  )
  closeDialog('export-overlay')
  if (result.path) {
    if (isElectron) {
      showToast(result.message ?? t('Game saved.'), t('Show in folder'), () => {
        void window.lazy.system.showFile(result.path as string)
      })
    } else {
      showToast(result.message ?? t('Game saved.'))
    }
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
    // A folder to show is a thing only the desktop has: a download has none.
    if (isElectron) {
      showToast(result.message ?? t('Project saved.'), t('Show in folder'), () => {
        void window.lazy.system.showFile(result.path as string)
      })
    } else {
      showToast(result.message ?? t('Project saved.'))
    }
  } else if (result.message) {
    showToast(result.message)
  }
}

/** Puts a project read from a file on screen. False when the file is not one. */
function loadProjectText(content: string): boolean {
  try {
    const loaded = normalizeProject(JSON.parse(content))
    begin(t('Opened a project'))
    state.project = loaded
    state.history.commit(loaded)
    state.history.clear()
    projectReplaced()
    showToast(t('Project loaded: {name}', { name: loaded.name }))
    return true
  } catch {
    showToast(t('That file does not look like a project.'))
    return false
  }
}

async function importProject(): Promise<boolean> {
  const result = await window.lazy.project.importJson()
  if (!result.content) {
    if (result.message) showToast(result.message)
    return false
  }
  return loadProjectText(result.content)
}

/** Opens a project from the list of the ones opened lately. */
async function openRecentProject(path: string): Promise<void> {
  const result = await window.lazy.project.openRecent(path)
  if (!result.content) {
    if (result.message) showToast(result.message)
    return
  }
  if (loadProjectText(result.content)) closeDialog('start-overlay')
}

/** The window the program opens on: where to begin. */
async function openStartWindow(): Promise<void> {
  let recent: RecentProject[] = []
  try {
    recent = await window.lazy.project.recent()
  } catch {
    // A list that cannot be read is a list with nothing in it.
  }
  openStart(
    {
      create() {
        newProject()
      },
      open() {
        void importProject()
      },
      template() {
        // A template keeps its own name: the name on screen belongs to the work
        // in progress, which this is not.
        openTemplatePicker(templateHandlers(), restoredFromDraft ? '' : state.project.name)
      },
      recent(path) {
        void openRecentProject(path)
      }
    },
    { draft: restoredFromDraft ? state.project.name : null, recent }
  )
}

// ---------------------------------- about ----------------------------------

/** The three shapes a game can leave in. */
function openExportWindow(): void {
  // A page cannot ask where to put a file: it downloads it. Said once, above the
  // button that cancels, and only where it is true.
  const note = element('export-note')
  note.replaceChildren()
  const limit = desktopNote(
    t('In the browser the game arrives as a download. The desktop version asks you where to put it.')
  )
  if (limit) note.append(limit)
  openDialog('export-overlay')
}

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
  element('play').addEventListener('click', () => {
    hideToast()
    play.start(state.project)
  })
  element('ai-close').addEventListener('click', () => hideAiDock())
  // The bar of the views: one button each, and the same functions the old
  // buttons called. The scene is the one everything else comes back to.
  element('scene-view').addEventListener('click', () => showView('scene'))
  element('find').addEventListener('click', () => openFind())
  element('checks').addEventListener('click', () => {
    showRulesTab('checks')
    openRulesWindow()
  })
  wirePalette()
  // A character, in four steps: the list, the look, the talk, the cell.
  element('character-new').addEventListener('click', () =>
    handlers.openSteps(state.selectedId ?? null)
  )
  element('group-new').addEventListener('click', () => handlers.addGroup())
  element('quests').addEventListener('click', () => openQuestsWindow())
  // The views that are not part of making a world and playing it are behind one
  // button, and the menu it opens calls them: there are no hidden tabs to click.
  element('more-views').addEventListener('click', (event) => {
    const at = (event.currentTarget as HTMLElement).getBoundingClientRect()
    openContextMenu(
      { x: at.left, y: at.bottom + 4 },
      [
        { label: t('The map'), action: 'world', run: () => openWorldWindow() },
        { label: t('Cutscenes'), action: 'scenes', run: () => openScenesWindow() },
        { label: t('Story'), action: 'story', run: () => openStoryMap() },
        { label: t('Bag and money'), action: 'bag', run: () => openBagWindow() },
        { label: t('Rules'), action: 'rules', run: () => openRulesWindow() },
        { label: t('Music'), action: 'music', run: () => openMusicWindow() }
      ],
      t('Everything else')
    )
  })
  for (const back of document.querySelectorAll<HTMLElement>('.view-back')) {
    back.addEventListener('click', () => showView('scene'))
  }
  // What a view owns goes with it: the song stops when the music is left, and
  // the canvas measures itself again when the scene comes back.
  onLeaveView('music', stopMusicWindow)
  onLeaveView('trame', closeStoryMap)
  // Coming back to the scene keeps the zoom the maker had: only the drawing is
  // asked for again, because the canvas was hidden while the view was elsewhere.
  onEnterView('scene', () => editor.requestDraw())
  // The errands view opens with the cursor in the line: a maker who pressed
  // Quests came to write one, and the sentence is the whole errand.
  onEnterView('quests', () => focusQuestLine())
  element('quest-wizard-overlay').addEventListener('click', (event) => {
    if (event.target !== event.currentTarget) return
    closeDialog('quest-wizard-overlay')
    closeQuestWizard()
  })
  element('song-use').addEventListener('click', () => confirmSongPick())
  element('talk-close').addEventListener('click', () => closeConversation())
  element('talk-overlay').addEventListener('click', (event) => {
    if (event.target === event.currentTarget) closeConversation()
  })
  element('song-cancel').addEventListener('click', () => cancelSongPick())
  element('song-overlay').addEventListener('click', (event) => {
    if (event.target === event.currentTarget) cancelSongPick()
  })
  element<HTMLInputElement>('sprite-file').addEventListener('change', (event) => {
    const input = event.target as HTMLInputElement
    const file = input.files?.[0]
    input.value = ''
    if (file) void importSpriteFile(file)
  })
  element<HTMLInputElement>('picture-file').addEventListener('change', (event) => {
    const input = event.target as HTMLInputElement
    const file = input.files?.[0]
    input.value = ''
    if (file) void importPictureFile(file)
  })
  element('export').addEventListener('click', () => openExportWindow())
  element('export-html').addEventListener('click', () => void exportGame('html'))
  element('export-mobile').addEventListener('click', () => void exportGame('mobile'))
  element('export-cartridge').addEventListener('click', () => void exportGame('cartridge'))
  element('export-close').addEventListener('click', () => closeDialog('export-overlay'))
  element('about').addEventListener('click', () => void showAbout())
  element('about-close').addEventListener('click', () => {
    element('about-overlay').classList.add('hidden')
  })
  element('prefs').addEventListener('click', () => openPrefsWindow())
  element('prefs-close').addEventListener('click', () => prefsHandlers.close())
  element('play-exit').addEventListener('click', () => play.stop())
  undoButton.addEventListener('click', () => undo())
  redoButton.addEventListener('click', () => redo())
  // The list of steps, on the arrow that undoes them: a right click opens it and
  // any line takes that step and the ones after it back.
  undoButton.addEventListener('contextmenu', (event) => {
    event.preventDefault()
    const steps = state.history.list
    if (!steps.length) return
    const items: MenuItem[] = steps
      .map((step, index) => ({ step, index }))
      .slice(-10)
      .reverse()
      .map(({ step, index }) => ({
        label: step.label || t('A change'),
        hint:
          index === steps.length - 1
            ? t('Take this one back')
            : t('Take this one and the ones after it back'),
        run: () => undoTo(index)
      }))
    openContextMenu({ x: event.clientX, y: event.clientY }, items, t('The last steps'))
  })

  // On the web there is no application menu: the hamburger holds the actions
  // Electron sends through lazyMenu. In Electron the button stays hidden.
  const webMenu = element('web-menu')
  const webMenuPanel = element('web-menu-panel')
  if (isElectron) {
    webMenu.classList.add('hidden')
  } else {
    webMenu.addEventListener('click', (event) => {
      event.stopPropagation()
      const box = webMenu.getBoundingClientRect()
      webMenuPanel.style.left = `${Math.max(8, box.right - 220)}px`
      webMenuPanel.style.top = `${box.bottom + 6}px`
      webMenuPanel.classList.toggle('hidden')
    })
    document.addEventListener('click', () => webMenuPanel.classList.add('hidden'))
    for (const item of webMenuPanel.querySelectorAll<HTMLButtonElement>('button[data-action]')) {
      item.addEventListener('click', () => {
        webMenuPanel.classList.add('hidden')
        onMenu(item.dataset.action as MenuAction)
      })
    }
  }
  element('ai-open').addEventListener('click', () => {
    const site = shownAi ? findAi(shownAi) : null
    if (site) void window.lazy.system.openLink(site.url)
  })

  for (const button of document.querySelectorAll<HTMLButtonElement>('.tool')) {
    button.addEventListener('click', () => {
      handlers.setTool((button.dataset.tool as Tool) ?? 'brush')
    })
  }

  gameName.addEventListener('input', () => {
    const name = gameName.value.trim() || 'My game'
    if (name === state.project.name) return
    begin(t('Renamed the game'))
    state.project.name = name.slice(0, 60)
    state.history.commit(state.project)
    scheduleSave()
  })
}

/** Puts the maker back to a step of the history, whatever it was. */
function undo(quiet = false): void {
  const what = state.history.undoLabel
  const previous = state.history.undo(state.project)
  if (!previous) return
  state.project = previous
  state.selectedId = here(state.project).characters.some((c) => c.id === state.selectedId)
    ? state.selectedId
    : null
  renderCardNow()
  syncPanels()
  syncStatus()
  editor.requestDraw()
  // A window that shows the project by reference would keep showing the world
  // it was opened on: the snapshot is a different object.
  if (isDialogOpen('talk-overlay')) buildTalk(state.project, talkHandlers)
  if (isDialogOpen('trame-overlay')) buildTrame(state.project)
  scheduleSave()
  // The program says what it took back, so the step is not a leap of faith.
  if (!quiet) showToast(what ? t('Undone: {what}', { what }) : t('Undone.'))
}

/** Takes back several steps at once, from the list of the undo button. */
function undoTo(index: number): void {
  const target = Math.max(0, Math.min(index, state.history.steps - 1))
  const what = state.history.list[target]?.label ?? ''
  let left = state.history.steps - target
  while (left > 0 && state.history.canUndo) {
    left -= 1
    undo(true)
  }
  showToast(what ? t('Back to before: {what}', { what }) : t('Steps taken back.'))
}

function redo(): void {
  const what = state.history.redoLabel
  const next = state.history.redo(state.project)
  if (!next) return
  state.project = next
  state.selectedId = here(state.project).characters.some((c) => c.id === state.selectedId)
    ? state.selectedId
    : null
  renderCardNow()
  syncPanels()
  syncStatus()
  editor.requestDraw()
  // A window that shows the project by reference would keep showing the world
  // it was opened on: the snapshot is a different object.
  if (isDialogOpen('talk-overlay')) buildTalk(state.project, talkHandlers)
  if (isDialogOpen('trame-overlay')) buildTrame(state.project)
  scheduleSave()
  showToast(what ? t('Redone: {what}', { what }) : t('Redone.'))
}

/**
 * A new project, made at once: an empty scene of the size a world usually is, the
 * menu on, and a name the field in the header changes in a second. Asking the
 * three questions first cost a click and taught nothing that the world does not
 * already show.
 */
function newProject(): void {
  const project = createProjectOfSize({
    name: createEmptyProject().name,
    cols: NEW_PROJECT.cols,
    rows: NEW_PROJECT.rows,
    menu: NEW_PROJECT.menu
  })
  replaceProject(project, t('Opened {name}', { name: project.name }))
  showToast(t('{name} is a new project.', { name: project.name }))
}

/** What the window of the templates does once a row is chosen. */
function templateHandlers(): TemplateHandlers {
  return {
    template(templateId, name) {
      const template = TEMPLATES.find((one) => one.id === templateId)
      if (!template?.make) return
      const project = template.make()
      // A name someone typed wins; otherwise the template keeps its own.
      const typed = name.trim()
      if (typed && typed !== createEmptyProject().name) project.name = typed
      replaceProject(project, t('Opened {name}', { name: project.name }))
      showToast(t('{name} is open.', { name: project.name }))
    }
  }
}

function onMenu(action: MenuAction): void {
  if (action === 'play') {
    hideToast()
    play.start(state.project)
  }
  else if (action === 'undo') undo()
  else if (action === 'redo') redo()
  else if (action === 'export-game') openExportWindow()
  else if (action === 'export-project') void exportProject()
  else if (action === 'import-project') void importProject()
  else if (action === 'new-project') newProject()
  else if (action === 'example-village') {
    replaceProject(createStarterProject(), t('Opened the lazy village'))
    showToast(t('The lazy village is open.'))
  }
  else if (action === 'about') void showAbout()
}

/** Where the keyboard cursor starts: on the hero, or in the middle. */
function ensureCursor(): { col: number; row: number } {
  const existing = editor.cursor
  if (existing) return existing
  const hero = here(state.project).characters.find((character) => character.kind === 'hero')
  const col = hero ? Math.floor(hero.x) : Math.floor(here(state.project).map.cols / 2)
  const row = hero ? Math.floor(hero.y) : Math.floor(here(state.project).map.rows / 2)
  editor.setCursor(col, row)
  return { col, row }
}

function bindKeys(): void {
  window.addEventListener('keydown', (event) => {
    if (play.running) return
    // A menu owns the keys while it is up: the map stays still under it, and
    // Escape is the menu's to close.
    if (isContextMenuOpen()) return
    // The find box answers from anywhere, a field included: looking for a scene
    // must not first mean putting the cursor down.
    if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === 'k') {
      event.preventDefault()
      openFind()
      return
    }
    // A field with the cursor in it owns the keyboard: typing "wasd" in the name
    // of the game must write four letters, not walk the camera round the map.
    const target = event.target as HTMLElement | null
    const typing =
      target instanceof HTMLInputElement ||
      target instanceof HTMLTextAreaElement ||
      target instanceof HTMLSelectElement ||
      target?.isContentEditable === true
    if (typing) {
      // Escape is the way out of a field, since the arrows mean nothing there.
      if (event.key === 'Escape') {
        target.blur()
        event.preventDefault()
      }
      return
    }
    // The grid of the music window owns the arrows and the page keys while one
    // of its channels has the cursor: a note is written there, not on the map.
    if (
      isDialogOpen('music-overlay') &&
      target &&
      !event.ctrlKey &&
      !event.metaKey &&
      musicKeys(event, target)
    ) {
      event.preventDefault()
      return
    }
    const control = event.ctrlKey || event.metaKey

    // Another view has the screen: Escape is the way back, and the keys of the
    // map mean nothing while the map is not the thing in front of you.
    if (currentViewId() !== 'scene') {
      if (event.key === 'Escape') {
        event.preventDefault()
        showView('scene')
      }
      return
    }

    if (event.key === 'F5') {
      event.preventDefault()
      hideToast()
      play.start(state.project)
      return
    }
    if (event.key === 'F6') {
      event.preventDefault()
      playFromHere()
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
    if (control && event.key.toLowerCase() === 'c') {
      event.preventDefault()
      handlers.copySelection()
      return
    }
    if (control && event.key.toLowerCase() === 'v') {
      event.preventDefault()
      handlers.pasteSelection()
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
      if (state.tool === 'zone') editor.placeOrSelect(cell.col, cell.row)
      else if (state.tool === 'fill') editor.fillCell(cell.col, cell.row, state.tile)
      // The eraser is a tool, so the keyboard honours it as the hand does.
      else if (state.tool === 'erase') editor.paintCell(cell.col, cell.row, GRASS)
      // A pick with the keyboard takes the ground under the cursor, as a click does.
      else if (state.tool === 'pick') handlers.pickTile(tileAt(here(state.project).map, cell.col, cell.row))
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

    // Without a mouse: the menu of whatever sits under the cursor.
    if (event.code === 'F10' && event.shiftKey) {
      event.preventDefault()
      const cell = ensureCursor()
      const who = characterAt(state.project, cell.col, cell.row)
      if (!who) return
      select(who.id)
      openCharacterMenu(who, editor.screenPointOf(cell.col, cell.row))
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
    else if (event.key === 'p' || event.key === 'P') handlers.pickPortal(state.portalKind)
    else if (event.key === 'z' || event.key === 'Z') handlers.setTool('zone')
    else if (event.key === 'l' || event.key === 'L') handlers.setTool('line')
    else if (event.key === 'i' || event.key === 'I') handlers.setTool('pick')
    else if (event.key === 'e' || event.key === 'E') handlers.setTool('erase')
    else if (event.key === 'm' || event.key === 'M') handlers.setTool('select')
    else if (event.key === 'Escape') {
      // The drawer of the minimal desk is the first thing Escape puts away: it
      // covers the map, and closing it changes nothing in the project.
      if (document.body.classList.contains('palette-open')) document.body.classList.remove('palette-open')
      else if (isDialogOpen('steps-overlay')) closeCharacterSteps()
      else if (isDialogOpen('trame-overlay')) closeStoryMap()
      else if (isDialogOpen('talk-overlay')) closeConversation()
      else if (isDialogOpen('song-overlay')) cancelSongPick()
      else if (isDialogOpen('portal-overlay')) cancelPortal()
      else if (isDialogOpen('ai-overlay')) closeDialog('ai-overlay')
      else if (shownAi) hideAiDock()
      else if (isDialogOpen('scenes-overlay')) closeDialog('scenes-overlay')
      else if (isDialogOpen('rules-overlay')) closeDialog('rules-overlay')
      else if (isDialogOpen('bag-overlay')) closeDialog('bag-overlay')
      else if (isDialogOpen('world-overlay')) closeDialog('world-overlay')
      else if (isDialogOpen('music-overlay')) {
        closeDialog('music-overlay')
        stopMusicWindow()
      }
      else if (state.selectedZoneId) {
        state.selectedZoneId = null
        renderCardNow()
        editor.requestDraw()
      } else if (state.portalStart) {
        state.portalStart = null
        editor.requestDraw()
      } else {
        select(null)
        selectPortal(null)
        editor.clearCursor()
      }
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

/** The preferences of the editor: language and palette. */
let prefs: AppPrefs = normalizePrefs(null)

/**
 * The desk as the preferences ask for it. Column respects the pins of the panels
 * (that is what a pin is for), while the other two lay the desk out as a whole:
 * everything out in windows, or everything back while the map keeps the width.
 * A change made in the Preferences window docks what the layout left out, so
 * the two ways of choosing a desk do not argue with each other.
 */
function applyLayout(pull: boolean): void {
  document.body.classList.toggle('layout-panels', prefs.layout === 'panels')
  document.body.classList.toggle('layout-minimal', prefs.layout === 'minimal')
  document.body.classList.remove('palette-open')
  if (prefs.layout === 'panels') openAllPanels()
  else if (prefs.layout === 'minimal') dockAllPanels()
  else if (pull) dockAllPanels()
}

/** The palette as a drawer of the minimal desk: opened by the header, closed by the map. */
function wirePaletteToggle(): void {
  const toggle = element('palette-toggle')
  toggle.addEventListener('click', (event) => {
    event.stopPropagation()
    document.body.classList.toggle('palette-open')
  })
  document.addEventListener('click', (event) => {
    if (!document.body.classList.contains('palette-open')) return
    const palette = document.querySelector('aside.palette')
    if (palette?.contains(event.target as Node)) return
    document.body.classList.remove('palette-open')
  })
}

/** Puts the chosen palette on the window: the CSS reads these variables. */
function applyTheme(): void {
  const theme = findTheme(prefs.theme) ?? THEMES[0]
  const root = document.documentElement.style
  for (const [name, value] of Object.entries(theme.vars)) root.setProperty(name, value)
  // The corners belong to the desk, not to the colours: a palette that says
  // nothing about them leaves the window with the ones it has.
  root.setProperty('--radius', theme.vars['--radius'] ?? '8px')
  document.documentElement.dataset.theme = theme.id
}

async function savePrefs(): Promise<void> {
  try {
    await window.lazy.prefs.write(JSON.stringify(prefs))
  } catch {
    // A preference that cannot be written is a preference for this session.
  }
}

/**
 * Puts the width of the palette on the window: null leaves the column the width
 * the window suggests, which is what a window nobody has dragged wants.
 */
function applyPaletteWidth(): void {
  const body = document.querySelector<HTMLElement>('.body[data-view="scene"]')
  if (!body) return
  if (prefs.leftWidth === null) body.style.removeProperty('--left')
  else body.style.setProperty('--left', `${prefs.leftWidth}px`)
}

/**
 * A picture dropped on the window is a sheet, never a page to open. Left alone,
 * the browser replaces the workshop with the file — and a folder with the list
 * of the files inside it, which looks like the program has come undone.
 */
function wireFileDrops(): void {
  const carriesFiles = (event: DragEvent): boolean =>
    event.dataTransfer?.types.includes('Files') === true
  window.addEventListener('dragover', (event) => {
    if (!carriesFiles(event)) return
    event.preventDefault()
    if (event.dataTransfer) event.dataTransfer.dropEffect = 'copy'
  })
  window.addEventListener('drop', (event) => {
    if (!carriesFiles(event)) return
    event.preventDefault()
    const transfer = event.dataTransfer
    if (!transfer) return
    const folders = [...transfer.items].some(
      (item) => item.kind === 'file' && item.webkitGetAsEntry?.()?.isDirectory === true
    )
    if (folders) {
      showToast(t('A folder is not a sheet: drop a PNG, or use Import a sprite…'))
      return
    }
    const pictures = [...transfer.files].filter(
      (file) => file.type === 'image/png' || /\.png$/i.test(file.name)
    )
    if (!pictures.length) {
      showToast(t('Only PNG pictures can be dropped here.'))
      return
    }
    void (async () => {
      for (const picture of pictures) await importSpriteFile(picture)
    })()
  })
}

/**
 * The grip between the palette and the map: dragging it widens or narrows the
 * column, letting go writes the width into the preferences and a double click
 * gives the column back to the window. The two ends are the whole safeguard
 * worth having: a palette wider than the window is a map nobody can see.
 */
function wirePaletteGrip(): void {
  const grip = document.getElementById('palette-grip')
  const body = document.querySelector<HTMLElement>('.body[data-view="scene"]')
  if (!grip || !body) return
  let width = prefs.leftWidth
  const set = (next: number): void => {
    width = Math.min(MAX_PALETTE, Math.max(MIN_PALETTE, Math.round(next)))
    body.style.setProperty('--left', `${width}px`)
    // The map is a canvas whose size comes from the column: it is drawn again.
    editor?.requestDraw()
  }
  grip.addEventListener('pointerdown', (event) => {
    event.preventDefault()
    grip.setPointerCapture(event.pointerId)
    grip.dataset.dragging = 'true'
  })
  grip.addEventListener('pointermove', (event) => {
    if (grip.dataset.dragging !== 'true') return
    set(event.clientX - body.getBoundingClientRect().left)
  })
  const release = (): void => {
    if (grip.dataset.dragging !== 'true') return
    delete grip.dataset.dragging
    if (width === null || width === prefs.leftWidth) return
    prefs = { ...prefs, leftWidth: width }
    void savePrefs()
  }
  grip.addEventListener('pointerup', release)
  grip.addEventListener('pointercancel', release)
  grip.addEventListener('dblclick', () => {
    width = null
    prefs = { ...prefs, leftWidth: null }
    body.style.removeProperty('--left')
    editor?.requestDraw()
    void savePrefs()
  })
}

async function loadPrefs(): Promise<void> {
  try {
    const raw = await window.lazy.prefs.read()
    prefs = normalizePrefs(raw ? JSON.parse(raw) : null)
  } catch {
    prefs = normalizePrefs(null)
  }
  applyTheme()
  applyPaletteWidth()
  // The panels are put where the preferences say they were left, and every move
  // afterwards writes the new spot back: the desk belongs to the person.
  wireFloats(prefs.panels, {
    remember(id, spot) {
      prefs = { ...prefs, panels: { ...prefs.panels, [id]: spot } }
      void savePrefs()
    }
  })
}

const prefsHandlers: PrefsHandlers = {
  set(key, value) {
    prefs = { ...prefs, [key]: value }
    applyTheme()
    if (key === 'layout') applyLayout(true)
    if (key === 'language') applyLanguage()
    void savePrefs()
    buildPrefs(prefs, prefsHandlers)
  },
  editLanguage(code) {
    // A page of the program, not a window of it: the whole screen, a search box
    // and a thousand phrases want their own room.
    if (code === 'en') return
    void window.lazy.i18n.open(code)
  },
  addLanguage(name, code) {
    void (async () => {
      // A new language is the English list with nothing written: making it means
      // writing that empty file, so the page opens on a file that exists.
      const file = emptyLocale(code, name, englishFile())
      await window.lazy.i18n.write(code, writeLocale(file))
      registerLanguage(code, name, new Map())
      prefs = { ...prefs, language: code }
      applyLanguage()
      await savePrefs()
      buildPrefs(prefs, prefsHandlers)
      void window.lazy.i18n.open(code)
    })()
  },
  close() {
    closeDialog('prefs-overlay')
  }
}

async function boot(): Promise<void> {
  await loadPrefs()
  await registerShippedLanguages()
  setLanguage(prefs.language)
  translatePage()

  state = {
    project: createEmptyProject(),
    tool: 'brush',
    tile: 0,
    kind: 'farmer',
    sheet: null,
    building: null,
    portalKind: 'door',
    portalStart: null,
    selectedId: null,
    selectedPortalId: null,
    selectedZoneId: null,
    assetFilter: '',
    recent: [],
    clipboard: null,
    history: new History()
  }

  await loadStarterOrDraft()
  // In a browser the program opens on the cartridge screen first: it is the only
  // place a player can be told that a page is about to become a maker, and the
  // click that closes it is the gesture an audio context asks for anyway. The
  // screen stays up until the window with the ways in is drawn under it, then it
  // fades: the editor is never on screen for a frame before that window.
  const splash = isElectron ? null : showSplash()
  if (splash) await splash.asked
  // Then a way to begin, never whatever was open last time: that work is one of
  // the rows, a click away.
  await openStartWindow()
  if (splash) await splash.hide()

  wirePaletteGrip()
  wireFileDrops()
  wirePaletteToggle()
  applyLayout(false)

  // The mark of the desktop version, in the header and never on the desktop:
  // one glyph that links to the program which can do the rest.
  const badge = desktopBadge(
    t('Files you choose, pages inside the window and translations beside the program belong to the desktop version.')
  )
  if (badge) document.querySelector('.top-actions')?.append(badge)
  const canvas = element<HTMLCanvasElement>('map')
  editor = new MapEditor(canvas, {
    project: () => state.project,
    tool: () => state.tool,
    pickedTile: () => state.tile,
    // The picker of the tools: the ground of the cell becomes the brush, and the
    // palette follows it, so what is painted next is what was just pointed at.
    pickGroundAt: (cell) => handlers.pickTile(tileAt(here(state.project).map, cell.col, cell.row)),
    pickedKind: () => state.kind,
    pickedSheet: () => state.sheet,
    pickedBuilding: () => state.building,
    // A thing let go on the map: the palette picks it and the canvas presses the
    // cell, so a drag and a press-then-press end in exactly the same place.
    dropItem: (item) => {
      if (item.what === 'tile') handlers.pickTile(item.value)
      else if (item.what === 'kind') handlers.pickKind(item.value)
      else if (item.what === 'sheet') handlers.pickSheet(item.value)
      else handlers.pickBuilding(item.value)
    },
    placeAt: (cell) => {
      const kind = state.kind
      // A door is the way out: a decoration dropped on it would cover it and
      // send the player's feet into a conversation with a window.
      if (portalAt(state.project, cell.col, cell.row)) {
        showToast(t('A door stands here. Pick another cell.'))
        editor.requestDraw()
        return
      }
      // A decoration checks the ground before the history opens: a tree in the
      // pond is refused with a word, not half placed.
      const need = canPlaceCharacter(state.project, kind, cell.col, cell.row)
      if (need !== 'ok') {
        const name = t(CHARACTERS[kind].name)
        const message =
          need === 'water'
            ? t('{name} belongs in the water.', { name })
            : need === 'building'
              ? t('{name} belongs on a wall of a building.', { name })
              : t('{name} belongs on land.', { name })
        showToast(message)
        editor.requestDraw()
        return
      }
      begin(t('Placed {name}', { name: t(CHARACTERS[kind].name) }))
      const created = placeCharacter(state.project, kind, cell.col, cell.row, state.sheet)
      select(created.id)
      state.history.commit(state.project)
      syncPanels()
      syncStatus()
      scheduleSave()
      editor.requestDraw()
    },
    stampAt: (cell) => {
      const presetId = state.building
      if (!presetId) return
      // The check runs before the history opens, so a refused stamp is not an
      // empty undo step.
      const verdict = canStamp(state.project, presetId, cell.col, cell.row)
      if (verdict !== 'ok') {
        const message =
          verdict === 'outside'
            ? t('That building does not fit there: it would hang over the edge of the map.')
            : t('Something is in the way there: the building needs empty ground.')
        showToast(message)
        editor.requestDraw()
        return
      }
      begin(t('Stamped a building'))
      stampBuilding(state.project, presetId, cell.col, cell.row)
      state.history.commit(state.project)
      state.selectedId = null
      buildWorld(state.project, worldHandlers)
      syncPanels()
      syncStatus()
      scheduleSave()
      editor.requestDraw()
    },
    closePortal: () => closePortalWizard(),
    portalStart: () => state.portalStart,
    setPortalStart: (cell) => {
      state.portalStart = cell
      editor.requestDraw()
    },
    openPortalWizard: (cell) => openPortalWizardAt(cell),
    selectedPortalId: () => state.selectedPortalId,
    selectPortal: (id) => selectPortal(id),
    selectedId: () => state.selectedId,
    select: (id) => select(id),
    selectedZoneId: () => state.selectedZoneId,
    selectZone: (id) => {
      state.selectedZoneId = id
      renderCardNow()
      editor.requestDraw()
    },
    addZone: (from, to) => {
      // The limit is looked at before the history is touched: a snapshot opened
      // and never closed would swallow the next change into the same step.
      if (here(state.project).zones.length >= MAX_ZONES) {
        showToast(t('{count} zones is the most a scene holds.', { count: MAX_ZONES }))
        return
      }
      begin(t('Marked a zone'))
      const created = addZone(state.project, from, to)
      if (!created) {
        state.history.commit(state.project)
        return
      }
      state.history.commit(state.project)
      state.selectedZoneId = created.id
      renderCardNow()
      syncStatus()
      scheduleSave()
      editor.requestDraw()
    },
    contextMenu: (at) => {
      const who = characterAt(state.project, at.col, at.row)
      if (who) {
        openCharacterMenu(who, { x: at.x, y: at.y })
        return
      }
      // Empty ground: the two things a maker wants from the map itself, without
      // walking to the header for them.
      openContextMenu(
        { x: at.x, y: at.y },
        [
          {
            label: t('Play from here'),
            hint: t('F6 · this scene, without the title'),
            run: () => playFromHere()
          },
          {
            label: t('The checks'),
            hint: t('What does not add up'),
            run: () => {
              showRulesTab('checks')
              openRulesWindow()
            }
          }
        ],
        t('The map')
      )
    },
    begin: () => begin(toolLabel(state.tool)),
    end: () => {
      if (state.history.commit(state.project)) {
        syncPanels()
        scheduleSave()
      }
      syncStatus()
    },
    changed: () => {
      syncStatus()
      // The card of a rectangle grows as the rectangle does. The card of a
      // character is not rebuilt on every painted cell: it has nothing to say
      // about paint.
      if (state.tool === 'select') renderCardNow()
      scheduleSave()
    },
    cursor: (col, row) => {
      const { cols, rows } = here(state.project).map
      const inside = col >= 0 && row >= 0 && col < cols && row < rows
      cursorLabel.textContent = inside ? `${col}, ${row}` : ''
    }
  })
  // The tests click cells by world coordinates, not by screen offsets.
  ;(window as unknown as { lazyEditor: MapEditor }).lazyEditor = editor
  // The same handle for the game in the preview: a test can ask whether the
  // title opened, without reading a picture.
  ;(window as unknown as { lazyPlay: PlayMode }).lazyPlay = play

  play = new PlayMode(element('play-overlay'), element<HTMLCanvasElement>('play-canvas'), () =>
    canvas.focus()
  )

  buildTiles(element('tiles'), handlers)
  buildCharacters(element('characters'), state.project, handlers)
  buildRecent(element('recent'), state.recent, handlers)
  buildSheets(element('sheets'), state.project, state.sheet, handlers)
  buildPortals(element('portals'), handlers)
  renderCardNow()
  gameName.value = state.project.name
  syncPanels()
  syncStatus()
  setSaved(restoredFromDraft ? t('Work in progress restored') : t('Saved'))

  const filter = element<HTMLInputElement>('asset-filter')
  filter.addEventListener('input', () => {
    state.assetFilter = filter.value
    buildCharacters(element('characters'), state.project, handlers, state.assetFilter)
    markCharacters(element('characters'), state.kind, state.tool)
    markBuildings(element('characters'), state.building, state.tool)
  })

  const placesSelect = element<HTMLSelectElement>('places')
  placesSelect.addEventListener('change', () => switchPlace(placesSelect.value))
  element('scene-window-close').addEventListener('click', () => closeDialog('scene-overlay'))
  element('place-add').addEventListener('click', () => addPlace())
  element('place-copy').addEventListener('click', () => duplicateCurrentPlace())
  const placeName = element<HTMLInputElement>('place-name')
  placeName.addEventListener('change', () => {
    const place = here(state.project)
    const name = placeName.value.trim().slice(0, 40) || place.name
    if (name === place.name) return
    begin(t('Renamed a scene'))
    place.name = name
    state.history.commit(state.project)
    syncPlaces()
    renderCardNow()
    scheduleSave()
  })

  bindButtons()
  bindKeys()
  window.lazyMenu.listen(onMenu)

  // The window is the only thing that knows how to read a sampled bank; the
  // exported game leaves this empty and sounds like a console, as it should.
  setSamplePlayer({ play: (ask) => playSample(ask) })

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
