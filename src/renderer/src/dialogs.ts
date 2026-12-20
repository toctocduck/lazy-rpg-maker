// The windows: world, scenes, rules, quests, items, preferences.
// Plain forms: they read the project and report changes, they draw nothing.

import {
  FAMILIAR,
  LAYOUTS,
  SCHEMES,
  type AppPrefs,
  type ThemeDefinition,
  type ThemeKind
} from '../../shared/prefs'
import { RECIPES, buildRecipe, recipeOf } from './recipes'
import {
  here,
  placeById,
  placeCode,
  type Place,
  ASSET_CATEGORIES,
  CATEGORY_LABELS,
  KIND_CATEGORY,
  sheetItem,
  ACTOR_EFFECTS,
  BOX_STYLES,
  COMBAT_KINDS,
  COMBAT_SYSTEMS,
  INVENTORY_STYLES,
  ITEM_ICONS,
  MAX_CURRENCIES,
  MAX_ITEMS,
  MAX_CAPACITY,
  MIN_CAPACITY,
  POCKETS,
  USE_EFFECTS,
  FEET_IN_CELL,
  CHARACTERS,
  type CharacterKind,
  FOE_KINDS,
  DIRECTIONS,
  FONT_STYLES,
  MAX_FLAGS,
  MAX_QUESTS,
  ZONE_CARD_SECONDS,
  MENU_STYLES,
  MAX_STEPS,
  QUEST_KINDS,
  QUEST_KIND_LIST,
  PORTALS,
  PORTAL_KINDS,
  SCENE_KINDS,
  STEP_KINDS,
  EMOTE_SIGNS,
  TEXT_SIZES,
  TEXT_TONES,
  TIME_MODES,
  WATER_RULES,
  checkProject,
  stepAtPath,
  edgeFraction,
  edgeSideOf,
  freeEdgeCell,
  mapBox,
  onBoxBorder,
  oppositeSide,
  sideDirection,
  findPicture,
  nameOf,
  nextQuestId,
  openingScene,
  PICTURE_FITS,
  isSolidTile,
  tileAt,
  type ActorEffect,
  type BoxStyle,
  type CombatKind,
  type CombatSprite,
  type Direction,
  type Effect,
  type Flag,
  type FlagValue,
  type FontStyle,
  type BagConfig,
  type Currency,
  type PictureFit,
  type PlayerDollRule,
  type HealthRule,
  type InventoryStyle,
  type Issue,
  type Item,
  type ItemIcon,
  type Portal,
  type PortalKind,
  type Project,
  type Pocket,
  type Quest,
  type QuestKind,
  type QuestReward,
  type MenuStyle,
  type TimeConfig,
  type TimeMode,
  type RespawnRule,
  type Rules,
  type Scene,
  type SceneKind,
  type SceneStep,
  type SceneStepKind,
  type EmoteSign,
  type Style,
  type TextSize,
  type TextTone,
  type TitleConfig,
  type PlaceLook,
  type Weather,
  WEATHERS,
  weatherOf,
  type TransitionId,
  type UseEffect,
  type WaterRule,
  type SightRule,
  type FarmConfig,
  type JournalConfig,
  type ItemJob,
  ITEM_JOBS,
  ITEM_JOB_NAMES,
  type Season,
  MAX_ENERGY,
  MAX_SEASON_DAYS,
  MIN_SEASON_DAYS,
  SEASONS,
  SEASON_NAMES,
  ruleLocks,
  type LockField,
  type RuleLock,
  ENCOUNTER_TERRAINS,
  MAX_ENCOUNTER_SLOTS,
  gen1Table,
  terrainName,
  type EncounterSlot,
  type EncounterTable,
  type EncounterTerrain
} from '../../shared/doc'
import { portalExitDirection } from '../../shared/doc'
import { resolveFightData } from '../../shared/fight'
import { RULE_PRESETS } from '../../shared/presets'
import { AI_SITES, DEFAULT_AI } from '../../shared/ai'
import { combatDemo } from './combat-demo'
import {
  ART_TILE,
  CHARACTER_HEIGHT,
  itemImage,
  portalImage,
  tileImage
} from '../../shared/art'
import { FINISHES, finishName, type FinishId } from '../../shared/look'
import { drawCharacterSprite, drawTextPreview } from '../../shared/render'
import { englishOf, languages, t } from '../../shared/i18n'
import { desktopNote } from './desktop-note'
import { isLanguageCode } from '../../shared/locales'
import {
  defaultQuestLines,
  defaultQuestName,
  parseQuestLine,
  questRepair,
  sentenceOf
} from '../../shared/quest-line'
import { aiLink, transitionOptions, transitionName } from './panels'
import { valueControl } from './conditions'
import { closeContextMenu } from './menu'

function el(id: string): HTMLElement {
  const found = document.getElementById(id)
  if (!found) throw new Error(`Missing element: ${id}`)
  return found
}

function make<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className = '',
  text = ''
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag)
  if (className) node.className = className
  if (text) node.textContent = text
  return node
}

function button(className: string, label: string): HTMLButtonElement {
  const node = make('button', className, label)
  node.type = 'button'
  return node
}

/**
 * A labelled field. The English text also goes on the control, so a field can be
 * asked for by name whatever language is on screen; the visible label is
 * translated as always.
 */
function field(text: string, control: HTMLElement, key?: string): HTMLLabelElement {
  const wrapper = make('label', 'field')
  if (text) control.dataset.field = key ?? englishOf(text)
  wrapper.append(make('span', '', text), control)
  return wrapper
}

function numberInput(value: number, min: number, max: number): HTMLInputElement {
  const node = make('input')
  node.type = 'number'
  node.min = String(min)
  node.max = String(max)
  node.value = String(Math.round(value))
  return node
}

function textInput(value: string): HTMLInputElement {
  const node = make('input')
  node.type = 'text'
  node.value = value
  node.spellcheck = false
  return node
}

function selectOf(
  options: Array<{ value: string; label: string }>,
  value: string
): HTMLSelectElement {
  const node = make('select')
  for (const option of options) {
    const entry = make('option', '', option.label)
    entry.value = option.value
    node.append(entry)
  }
  node.value = value
  return node
}

function directionName(direction: Direction): string {
  if (direction === 'up') return t('Up')
  if (direction === 'down') return t('Down')
  if (direction === 'left') return t('Left')
  return t('Right')
}

export function effectName(effect: ActorEffect): string {
  switch (effect) {
    case 'fade':
      return t('Fade')
    case 'slide-left':
      return t('Slide from the left')
    case 'slide-right':
      return t('Slide from the right')
    case 'slide-up':
      return t('Slide from above')
    case 'slide-down':
      return t('Slide from below')
    case 'grow':
      return t('Grow in')
    case 'shrink':
      return t('Shrink out')
    default:
      return effect
  }
}

/**
 * The four signs of an emote, in the words of the window. The glyph is what the
 * player sees; the word is what the maker chooses between.
 */
export function emoteName(sign: EmoteSign): string {
  switch (sign) {
    case '?':
      return t('A question')
    case 'heart':
      return t('Affection')
    case 'dots':
      return t('A silence')
    case '!':
    default:
      return t('Surprise')
  }
}

/** The glyph a sign wears in the window: the same the player sees, in a letter. */
export function emoteGlyph(sign: EmoteSign): string {
  if (sign === 'heart') return '♥'
  if (sign === 'dots') return '…'
  return sign
}

/** How a picture fills its frame, in words a maker can choose between. */
export function fitName(fit: PictureFit): string {
  if (fit === 'cover') return t('Fill the frame, cropping the edges')
  if (fit === 'stretch') return t('Stretch to the frame')
  return t('Fit inside the frame')
}

export function stepName(kind: SceneStepKind): string {
  switch (kind) {
    case 'say':
      return t('Say')
    case 'logo':
      return t('A card of words')
    case 'picture':
      return t('A picture')
    case 'appear':
      return t('Appear')
    case 'disappear':
      return t('Disappear')
    case 'move':
      return t('Walk to')
    case 'face':
      return t('Look')
    case 'play-as':
      return t('Play as')
    case 'join':
      return t('Joins you')
    case 'leave':
      return t('Leaves you')
    case 'emote':
      return t('A sign over the head')
    case 'fight':
      return t('A fight')
    case 'wait':
      return t('Wait')
    case 'fade':
      return t('Fade the screen')
    case 'shake':
      return t('Shake the screen')
    case 'look':
      return t('Move the camera')
    case 'music':
      return t('Change the music')
    case 'effect':
      return t('Change the story')
    case 'group':
      return t('A group of steps')
    default:
      return kind
  }
}

function findCharacterAnywhere(project: Project, id: string) {
  for (const place of project.places) {
    const found = place.characters.find((c) => c.id === id)
    if (found) return found
  }
  return undefined
}

function characterOptions(project: Project): Array<{ value: string; label: string }> {
  return here(project).characters.map((character) => ({
    value: character.id,
    label: nameOf(project, character)
  }))
}

// ---------------------------------- world ----------------------------------

export interface WorldHandlers {
  resizeMap(cols: number, rows: number): void
  setTransition(id: TransitionId): void
  /** Opens a scene on the editor: the node clicked on the plane. */
  selectPlace(id: string): void
  /** The song of a place: a song id, '' for silence, null to keep what plays. */
  setPlaceSong(placeId: string, song: string | null): void
  /** La luce di una scena: com'è dipinta, o il grigio di un noir. */
  setPlaceLook(placeId: string, look: PlaceLook): void
  /** Il tempo di una scena: niente, o la pioggia. */
  setPlaceWeather(placeId: string, weather: Weather): void
}

/**
 * The name of a weather on the control that chooses it.
 *
 * The switch has no `default` on purpose: the day a fourth sky is written into
 * `Weather`, this stops compiling, and the maker never gets a list with a hole
 * in it. The list itself is `WEATHERS`, so the window offers exactly the skies
 * the file understands.
 */
function weatherLabel(weather: Weather): string {
  switch (weather) {
    case 'none':
      return t('Clear sky')
    case 'rain':
      return t('Rain')
    case 'snow':
      return t('Snow')
  }
}

export function buildWorld(project: Project, handlers: WorldHandlers): void {
  const body = el('world-body')
  body.replaceChildren()
  const place = here(project)

  body.append(sceneIndex(project, handlers))
  body.append(planeOfScenes(project, handlers))

  const layout = make('div', 'world-layout')
  const mapPile = make('div', 'world-map')
  const side = make('div', 'world-side')

  mapPile.append(mapView(project, place))

  // ---- the size of the map
  const cols = numberInput(place.map.cols, 5, 120)
  const rows = numberInput(place.map.rows, 5, 120)
  cols.dataset.field = 'Columns'
  rows.dataset.field = 'Rows'
  const apply = button('ghost small', t('Resize'))
  apply.addEventListener('click', () => handlers.resizeMap(Number(cols.value), Number(rows.value)))
  const sizeRow = make('div', 'triple')
  sizeRow.append(field(t('Columns'), cols), field(t('Rows'), rows), apply)
  side.append(make('h3', '', t('Map size')), sizeRow)

  // ---- the transition the whole game uses
  const transition = selectOf(transitionOptions(), project.transition)
  transition.dataset.field = 'Default transition'
  transition.addEventListener('change', () =>
    handlers.setTransition((transition.value || 'none') as TransitionId)
  )
  side.append(
    make('h3', '', t('Transitions')),
    field(t('Default transition'), transition),
    make('p', 'muted small-text', t('A portal or a scene can set its own. This is the default.'))
  )

  // ---- the music of this scene: a song, silence, or keep what plays
  const song = selectOf(
    [
      { value: 'keep', label: t('The music plays on') },
      { value: 'silence', label: t('Silence') },
      ...project.music.songs.map((one) => ({ value: one.id, label: one.name }))
    ],
    place.song === null ? 'keep' : place.song === '' ? 'silence' : place.song
  )
  song.dataset.field = 'Music of the scene'
  song.addEventListener('change', () =>
    handlers.setPlaceSong(
      place.id,
      song.value === 'keep' ? null : song.value === 'silence' ? '' : song.value
    )
  )
  side.append(
    make('h3', '', t('Music')),
    field(t('Music of this scene'), song),
    make(
      'p',
      'muted small-text',
      t(
        'A song set here starts when the hero enters this scene, and plays until another scene sets its own.'
      )
    )
  )

  // ---- la luce e il tempo di questa scena
  const look = selectOf(
    [
      { value: 'none', label: t('As it is painted') },
      { value: 'noir', label: t('Black and white, like a noir') },
      { value: 'mars', label: t('Red, like Mars') }
    ],
    place.look ?? 'none'
  )
  look.dataset.field = 'Look of the scene'
  look.addEventListener('change', () =>
    handlers.setPlaceLook(place.id, look.value === 'noir' ? 'noir' : look.value === 'mars' ? 'mars' : 'none')
  )
  const weather = selectOf(
    WEATHERS.map((one) => ({ value: one, label: weatherLabel(one) })),
    place.weather ?? 'none'
  )
  weather.dataset.field = 'Weather of the scene'
  // A word that is no weather is a clear sky: the list of the window and the
  // list of the file are read through the same `weatherOf`.
  weather.addEventListener('change', () =>
    handlers.setPlaceWeather(place.id, weatherOf(weather.value))
  )
  side.append(
    make('h3', '', t('Light and weather')),
    field(t('Look'), look),
    field(t('Weather'), weather),
    make(
      'p',
      'muted small-text',
      t(
        'The grey of a noir, the rain and the snow cover the whole window while the hero is in this scene, and only in this scene.'
      )
    )
  )

  layout.append(mapPile, side)
  body.append(layout)
}

function sceneIndex(project: Project, handlers: WorldHandlers): HTMLElement {
  const wrap = make('div', 'scene-index')
  wrap.append(make('h3', '', t('Scene index')))
  const search = make('input')
  search.type = 'search'
  search.placeholder = t('Search a scene by name or code…')
  search.dataset.field = 'Search scenes'
  const list = make('div', 'scene-index-list')

  const render = (): void => {
    list.replaceChildren()
    const query = search.value.trim().toLowerCase()
    for (const place of project.places) {
      const code = placeCode(project, place)
      if (query && !place.name.toLowerCase().includes(query) && !code.includes(query)) continue
      const row = button(
        'scene-row' +
          (place.id === project.activePlaceId ? ' active' : '') +
          (place.parentId ? ' child' : ''),
        ''
      )
      row.dataset.place = place.id
      row.dataset.code = code
      row.append(make('span', 'code', code), make('span', 'name', place.name))
      row.addEventListener('click', () => handlers.selectPlace(place.id))
      row.addEventListener('dblclick', () => openSceneWindow(project, place))
      list.append(row)
    }
    if (!list.children.length) list.append(make('p', 'muted small-text', t('No scene matches.')))
  }
  search.addEventListener('input', render)
  render()
  wrap.append(search, list)
  return wrap
}

/** Opens one scene alone in its own window: the "only this scene" view. */
export function openSceneWindow(project: Project, place: Place): void {
  el('scene-window-title').textContent = `${placeCode(project, place)} · ${place.name}`
  const body = el('scene-window-body')
  body.replaceChildren()
  body.append(mapView(project, place))
  openDialog('scene-overlay')
}

function planeOfScenes(project: Project, handlers: WorldHandlers): HTMLElement {
  const wrap = make('div', 'plane-wrap')
  wrap.append(make('h3', '', t('All the scenes, on one plane')))
  const plane = make('div', 'world-plane')
  wrap.append(plane)

  const SCALE = 4
  const GAP = 30
  const LABEL = 16
  const COLS = 3
  const maxCols = Math.max(...project.places.map((one) => one.map.cols), 1)
  const maxRows = Math.max(...project.places.map((one) => one.map.rows), 1)
  const cellW = maxCols * SCALE + GAP
  const cellH = maxRows * SCALE + LABEL + GAP
  plane.style.width = `${COLS * cellW}px`
  plane.style.height = `${Math.ceil(project.places.length / COLS) * cellH}px`

  const spots = new Map<string, { x: number; y: number }>()
  project.places.forEach((one, i) => {
    const x = (i % COLS) * cellW
    const y = Math.floor(i / COLS) * cellH
    spots.set(one.id, { x, y })

    const node = make('div', `place-node${one.id === project.activePlaceId ? ' active' : ''}`)
    node.style.left = `${x}px`
    node.style.top = `${y}px`
    node.title = one.name
    node.addEventListener('click', () => handlers.selectPlace(one.id))

    const canvas = make('canvas', 'place-thumb')
    canvas.width = one.map.cols * SCALE
    canvas.height = one.map.rows * SCALE
    const ctx = canvas.getContext('2d')
    if (ctx) {
      ctx.imageSmoothingEnabled = false
      for (let row = 0; row < one.map.rows; row++) {
        for (let col = 0; col < one.map.cols; col++) {
          ctx.drawImage(
            tileImage(tileAt(one.map, col, row), 0),
            col * SCALE,
            row * SCALE,
            SCALE,
            SCALE
          )
        }
      }
      const ring = (col: number, row: number, colour: string): void => {
        ctx.strokeStyle = colour
        ctx.lineWidth = 1.5
        ctx.beginPath()
        ctx.arc((col + 0.5) * SCALE, (row + 0.5) * SCALE, SCALE * 0.95, 0, Math.PI * 2)
        ctx.stroke()
      }
      for (const from of project.places) {
        for (const portal of from.portals) {
          const destId = portal.placeId ?? from.id
          if (destId === one.id) ring(portal.toCol, portal.toRow, '#e8c451')
        }
      }
      const hero = one.characters.find((character) => character.kind === 'hero')
      if (hero) ring(Math.floor(hero.x), Math.floor(hero.y), '#7ec8a0')
    }
    node.append(canvas)
    const label = make('div', 'place-name', `${placeCode(project, one)} · ${one.name}`)
    node.append(label)
    plane.append(node)
  })

  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  svg.setAttribute('class', 'plane-links')
  svg.setAttribute('width', String(COLS * cellW))
  svg.setAttribute('height', String(Math.ceil(project.places.length / COLS) * cellH))
  for (const from of project.places) {
    const origin = spots.get(from.id)
    if (!origin) continue
    for (const portal of from.portals) {
      const target = portal.placeId && portal.placeId !== from.id ? spots.get(portal.placeId) : null
      if (!target) continue
      const line = document.createElementNS('http://www.w3.org/2000/svg', 'line')
      line.setAttribute('x1', String(origin.x + (portal.col + 0.5) * SCALE))
      line.setAttribute('y1', String(origin.y + (portal.row + 0.5) * SCALE))
      line.setAttribute('x2', String(target.x + (portal.toCol + 0.5) * SCALE))
      line.setAttribute('y2', String(target.y + (portal.toRow + 0.5) * SCALE))
      svg.append(line)
    }
  }
  plane.append(svg)
  return wrap
}

/**
 * A whole scene, ground and all: the view of the world tab and of the window a
 * scene opens in on its own. Doors and people are drawn too — a scene seen
 * without them hides exactly the thing that is in the way.
 */
function mapView(project: Project, place: Place): HTMLCanvasElement {
  const canvas = make('canvas', 'world-canvas')
  // A person's picture is taller than the cell they stand on, so the top of the
  // map gets the room the head of the first row needs.
  const head = CHARACTER_HEIGHT - Math.round(FEET_IN_CELL * ART_TILE)
  canvas.width = place.map.cols * ART_TILE
  canvas.height = place.map.rows * ART_TILE + head
  const ctx = canvas.getContext('2d')
  if (!ctx) return canvas
  ctx.imageSmoothingEnabled = false
  for (let row = 0; row < place.map.rows; row++) {
    for (let col = 0; col < place.map.cols; col++) {
      ctx.drawImage(
        tileImage(tileAt(place.map, col, row), 0),
        col * ART_TILE,
        head + row * ART_TILE
      )
    }
  }
  for (const portal of place.portals) {
    // The arrow of a way out points out of the scene, so the picture of the place
    // shows which side of it the road leaves from.
    const image = portalImage(portal.kind, 0, portalExitDirection(project, portal, place))
    ctx.drawImage(image, portal.col * ART_TILE, head + portal.row * ART_TILE)
  }
  // Lower people last, the way the game itself stacks them.
  const standing = [...place.characters].sort((a, b) => a.y - b.y)
  for (const character of standing) {
    drawCharacterSprite(ctx, project, character, {
      direction: character.direction,
      step: 0,
      x: (character.x + 0.5) * ART_TILE,
      y: head + (character.y + FEET_IN_CELL) * ART_TILE
    })
  }
  return canvas
}

// ---------------------------------- scenes ---------------------------------

export type StepPath = number[]

export interface SceneHandlers {
  addScene(): void
  setSceneKind(id: string, kind: SceneKind): void
  askAi(): void
  removeScene(id: string): void
  renameScene(id: string, name: string): void
  setSceneTransition(id: string, transition: TransitionId | null): void
  setSceneSong(id: string, song: string | null): void
  pickSceneSong(id: string): void
  addStep(sceneId: string): void
  /** Appends the steps a recipe wrote, as ordinary steps of the scene. */
  addRecipe(sceneId: string, steps: SceneStep[]): void
  addGroup(sceneId: string): void
  addStepToGroup(sceneId: string, groupPath: StepPath): void
  removeStep(sceneId: string, path: StepPath): void
  moveStep(sceneId: string, path: StepPath, delta: number): void
  changeStep(sceneId: string, path: StepPath, step: SceneStep): void
  copyStep(sceneId: string, path: StepPath): void
  pasteSteps(sceneId: string, after: StepPath): void
  importPicture(): void
}

let openSceneId: string | null = null
let openPath: StepPath = [0]

const folded = new Set<string>()
let stepClipboard: SceneStep[] = []

export function setStepClipboard(steps: SceneStep[]): void {
  stepClipboard = steps
}

export function getStepClipboard(): SceneStep[] {
  return stepClipboard
}

function samePath(a: StepPath, b: StepPath): boolean {
  return a.length === b.length && a.every((value, index) => value === b[index])
}

function clampPath(steps: SceneStep[], path: StepPath): StepPath {
  let list = steps
  const out: StepPath = []
  for (const index of path) {
    const step = list[index]
    if (!step) break
    out.push(index)
    if (step.kind === 'group') list = step.steps
    else break
  }
  return out.length ? out : [0]
}

export function currentStep(): { sceneId: string; path: StepPath } | null {
  if (!openSceneId) return null
  return { sceneId: openSceneId, path: [...openPath] }
}

function summary(project: Project, step: SceneStep): string {
  const who = (id: string): string => {
    const character =
      here(project).characters.find((entry) => entry.id === id) ??
      findCharacterAnywhere(project, id)
    return character ? nameOf(project, character) : t('somebody who is gone')
  }
  switch (step.kind) {
    case 'say':
      return `${t('Say')}: ${step.lines[0] ?? ''}`
    case 'logo':
      return `${t('A card of words')}: ${step.text} · ${step.duration}s`
    case 'picture': {
      const picture = findPicture(project, step.pictureId)
      return `${t('A picture')}: ${picture ? picture.name : '?'} · ${step.duration}s`
    }
    case 'appear':
      return `${t('Appear')}: ${who(step.characterId)} · ${effectName(step.effect)} · ${step.duration}s`
    case 'disappear':
      return `${t('Disappear')}: ${who(step.characterId)} · ${effectName(step.effect)} · ${step.duration}s`
    case 'move':
      return `${t('Walk to')}: ${who(step.characterId)} → ${step.col}, ${step.row} · ${step.duration}s`
    case 'face':
      return `${t('Look')}: ${who(step.characterId)} · ${directionName(step.direction)}`
    case 'play-as':
      return `${t('Play as')}: ${who(step.characterId)}`
    case 'join':
      return t('{name} joins you', { name: who(step.characterId) })
    case 'leave':
      return t('{name} leaves you', { name: who(step.characterId) })
    case 'emote':
      return `${t('A sign over the head')}: ${who(step.characterId)} · ${emoteName(step.sign)} · ${step.duration}s`
    case 'fight':
      return `${t('A fight')}: ${who(step.characterId)}`
    case 'wait':
      return `${t('Wait')} ${step.duration}s`
    case 'fade':
      return `${t('Fade the screen')}: ${step.colour === 'white' ? t('White') : t('Black')} ${step.alpha} · ${step.duration}s`
    case 'shake':
      return `${t('Shake the screen')} ${step.strength} · ${step.duration}s`
    case 'look':
      return `${t('Move the camera')}: ${step.col}, ${step.row} · ${step.duration}s`
    case 'music': {
      const song = project.music.songs.find((one) => one.id === step.songId)
      return `${t('Change the music')}: ${song ? song.name : t('Silence')}`
    }
    case 'effect': {
      // What it writes, in the words the answers window uses for the same effect.
      const effect = step.effect
      if (effect.kind === 'flag') {
        const flag = project.flags.find((one) => one.id === effect.flagId)
        const name = flag?.name ?? effect.flagId
        if (effect.op === 'unset') return `${t('Clear')}: ${name}`
        if (effect.op === 'add') return `${t('Nudge')}: ${name}`
        const value =
          effect.value === true
            ? t('yes')
            : effect.value === false
              ? t('no')
              : String(effect.value)
        return `${t('Set a flag')}: ${name} = ${value}`
      }
      if (effect.kind === 'give' || effect.kind === 'take') {
        const item = project.items.find((one) => one.id === effect.itemId)
        const name = item?.name ?? effect.itemId
        return effect.kind === 'give'
          ? t('You find {count} × {name}.', { count: effect.count, name })
          : t('Give {count} × {name}.', { count: effect.count, name })
      }
      if (effect.kind === 'quest') {
        const quest = project.quests.find((one) => one.id === effect.questId)
        return `${t('The errand')}: ${quest?.name ?? effect.questId} · ${effect.step}`
      }
      if (effect.kind === 'money') return t('The purse: {n}', { n: effect.delta })
      const scene = project.scenes.find((one) => one.id === effect.sceneId)
      return `${t('A scene')}: ${scene?.name ?? effect.sceneId}`
    }
    case 'group':
      return `${step.name || t('Group')} · ${t('{n} steps', { n: String(step.steps.length) })}`
    default:
      return ''
  }
}

/**
 * A brand-new effect of one kind, from the lists the project has: what a maker
 * gets when they say "the scene changes the story" and then pick what it writes.
 */
function freshEffect(project: Project, kind: string): Effect {
  if (kind === 'give' || kind === 'take') {
    return { kind, itemId: project.items[0]?.id ?? '', count: 1 }
  }
  if (kind === 'quest') {
    return { kind: 'quest', questId: project.quests[0]?.id ?? '', step: 'offer' }
  }
  if (kind === 'money') {
    return {
      kind: 'money',
      currencyId: project.coins.currencies[0]?.id ?? '',
      delta: 1
    }
  }
  if (kind === 'scene') return { kind: 'scene', sceneId: project.scenes[0]?.id ?? '' }
  const flag = project.flags[0]
  return {
    kind: 'flag',
    flagId: flag?.id ?? '',
    op: 'set',
    value: flag?.kind === 'number' ? 1 : true
  }
}

function stepEditor(
  project: Project,
  scene: Scene,
  path: StepPath,
  step: SceneStep,
  handlers: SceneHandlers
): HTMLElement {
  const box = make('div', 'step-editor')
  const change = (next: SceneStep): void => handlers.changeStep(scene.id, path, next)

  const kind = selectOf(
    STEP_KINDS.map((entry) => ({ value: entry, label: stepName(entry) })),
    step.kind
  )
  kind.addEventListener('change', () => {
    const chosen = kind.value as SceneStepKind
    const fallback: SceneStep =
      chosen === 'say'
        ? { kind: 'say', speaker: '', lines: [''] }
        : chosen === 'logo'
          ? { kind: 'logo', text: project.name, duration: 1.4 }
          : chosen === 'picture'
            ? {
                kind: 'picture',
                pictureId: project.pictures[0]?.id ?? '',
                fit: 'contain',
                duration: 2
              }
            : chosen === 'face'
              ? {
                  kind: 'face',
                  characterId: here(project).characters[0]?.id ?? '',
                  direction: 'down'
                }
              : chosen === 'join' || chosen === 'leave'
                ? { kind: chosen, characterId: here(project).characters[0]?.id ?? '' }
              : chosen === 'move'
                ? {
                    kind: 'move',
                    characterId: here(project).characters[0]?.id ?? '',
                    col: 0,
                    row: 0,
                    duration: 0.8
                  }
                : chosen === 'appear' || chosen === 'disappear'
                  ? {
                      kind: chosen,
                      characterId: here(project).characters[0]?.id ?? '',
                      effect: 'fade',
                      duration: 0.6
                    }
                  : chosen === 'fade'
                    ? { kind: 'fade', colour: 'black', alpha: 1, duration: 0.5 }
                    : chosen === 'shake'
                      ? { kind: 'shake', strength: 3, duration: 0.4 }
                      : chosen === 'look'
                        ? { kind: 'look', col: 0, row: 0, duration: 0.8 }
                        : chosen === 'music'
                          ? { kind: 'music', songId: project.music.songs[0]?.id ?? null }
                          : chosen === 'group'
                            ? { kind: 'group', name: t('New group'), steps: [] }
                            : chosen === 'emote'
                              ? {
                                  kind: 'emote',
                                  characterId: here(project).characters[0]?.id ?? '',
                                  sign: '!',
                                  duration: 1.2
                                }
                              : chosen === 'fight'
                                ? {
                                    kind: 'fight',
                                    characterId: here(project).characters[0]?.id ?? ''
                                  }
                                : chosen === 'effect'
                                  ? {
                                      kind: 'effect',
                                      effect: {
                                        kind: 'flag',
                                        flagId: project.flags[0]?.id ?? '',
                                        op: 'set',
                                        value: project.flags[0]?.kind === 'number' ? 1 : true
                                      }
                                    }
                                  : chosen === 'play-as'
                                  ? {
                                      kind: 'play-as',
                                      // The hero is the body in play already: the
                                      // step offers the first person who is not
                                      // them, which is the whole point of it.
                                      characterId:
                                        (here(project).characters.find(
                                          (one) => one.kind !== 'hero'
                                        ) ?? here(project).characters[0])?.id ?? ''
                                    }
                                  : { kind: 'wait', duration: 0.5 }
    change(fallback)
  })
  box.append(field(t('What happens'), kind))

  if (step.kind === 'say') {
    const speaker = textInput(step.speaker)
    speaker.placeholder = t('Who is talking')
    speaker.addEventListener('change', () => change({ ...step, speaker: speaker.value.trim() }))
    const lines = make('textarea')
    lines.value = step.lines.join('\n')
    lines.spellcheck = false
    lines.placeholder = t('One sentence per line.')
    lines.addEventListener('change', () =>
      change({
        ...step,
        lines: lines.value
          .split('\n')
          .map((line) => line.trim())
          .filter((line) => line.length > 0)
      })
    )
    box.append(field(t('Name on the box'), speaker), field(t('What is said'), lines))
    box.append(aiLink(handlers))
    return box
  }

  if (step.kind === 'logo') {
    const text = textInput(step.text)
    text.placeholder = t('The words on the card')
    text.addEventListener('change', () => change({ ...step, text: text.value.trim() }))
    const duration = numberInput(step.duration, 0.1, 20)
    duration.step = '0.1'
    duration.value = String(step.duration)
    duration.addEventListener('change', () =>
      change({ ...step, duration: Math.max(0.1, Number(duration.value) || 0.5) })
    )
    box.append(field(t('The words on the card'), text), field(t('Seconds'), duration))
    return box
  }

  if (step.kind === 'picture') {
    const picture = selectOf(
      [
        { value: '', label: t('No picture') },
        ...project.pictures.map((one) => ({
          value: one.id,
          label: `${one.name} (${one.width}×${one.height})`
        }))
      ],
      step.pictureId
    )
    picture.dataset.field = 'Picture'
    picture.addEventListener('change', () => change({ ...step, pictureId: picture.value }))
    const fit = selectOf(
      PICTURE_FITS.map((one) => ({ value: one, label: fitName(one) })),
      step.fit
    )
    fit.dataset.field = 'Fit'
    fit.addEventListener('change', () => change({ ...step, fit: fit.value as PictureFit }))
    const duration = numberInput(step.duration, 0.1, 20)
    duration.step = '0.1'
    duration.value = String(step.duration)
    duration.addEventListener('change', () =>
      change({ ...step, duration: Math.max(0.1, Number(duration.value) || 0.5) })
    )
    box.append(
      field(t('Picture'), picture),
      field(t('How it fills the frame'), fit),
      field(t('Seconds'), duration)
    )
    const importButton = button('ghost small import-picture', t('Import a PNG'))
    importButton.addEventListener('click', () => handlers.importPicture())
    box.append(importButton)
    return box
  }

  if (step.kind === 'wait') {
    const duration = numberInput(step.duration, 0.1, 20)
    duration.step = '0.1'
    duration.value = String(step.duration)
    duration.addEventListener('change', () =>
      change({ ...step, duration: Math.max(0.1, Number(duration.value) || 0.5) })
    )
    box.append(field(t('Seconds'), duration))
    return box
  }

  if (step.kind === 'fade') {
    const colour = selectOf(
      [
        { value: 'black', label: t('Black') },
        { value: 'white', label: t('White') }
      ],
      step.colour
    )
    colour.addEventListener('change', () =>
      change({ ...step, colour: colour.value === 'white' ? 'white' : 'black' })
    )
    const alpha = numberInput(step.alpha * 10, 0, 10)
    alpha.addEventListener('change', () =>
      change({ ...step, alpha: Math.min(1, Math.max(0, Number(alpha.value) / 10)) })
    )
    const duration = numberInput(step.duration, 0.1, 20)
    duration.step = '0.1'
    duration.value = String(step.duration)
    duration.addEventListener('change', () =>
      change({ ...step, duration: Math.max(0.1, Number(duration.value) || 0.5) })
    )
    box.append(
      field(t('Colour'), colour),
      field(t('How dark'), alpha),
      field(t('Seconds'), duration)
    )
    return box
  }

  if (step.kind === 'shake') {
    const strength = numberInput(step.strength, 1, 8)
    strength.addEventListener('change', () =>
      change({ ...step, strength: Math.max(1, Number(strength.value) || 1) })
    )
    const duration = numberInput(step.duration, 0.1, 20)
    duration.step = '0.1'
    duration.value = String(step.duration)
    duration.addEventListener('change', () =>
      change({ ...step, duration: Math.max(0.1, Number(duration.value) || 0.5) })
    )
    box.append(field(t('Strength'), strength), field(t('Seconds'), duration))
    return box
  }

  if (step.kind === 'look') {
    const col = numberInput(step.col, 0, here(project).map.cols - 1)
    const row = numberInput(step.row, 0, here(project).map.rows - 1)
    const duration = numberInput(step.duration, 0.1, 20)
    duration.step = '0.1'
    duration.value = String(step.duration)
    col.addEventListener('change', () => change({ ...step, col: Number(col.value) }))
    row.addEventListener('change', () => change({ ...step, row: Number(row.value) }))
    duration.addEventListener('change', () =>
      change({ ...step, duration: Math.max(0.1, Number(duration.value) || 0.5) })
    )
    box.append(field(t('Column'), col), field(t('Row'), row), field(t('Seconds'), duration))
    return box
  }

  if (step.kind === 'music') {
    const song = selectOf(
      [
        { value: '', label: t('Silence') },
        ...project.music.songs.map((one) => ({ value: one.id, label: one.name }))
      ],
      step.songId ?? ''
    )
    song.addEventListener('change', () => change({ ...step, songId: song.value || null }))
    box.append(field(t('Which song'), song))
    if (!project.music.songs.length) {
      box.append(
        make('p', 'muted', t('No songs yet. The Music window makes the first one.'))
      )
    }
    return box
  }

  if (step.kind === 'effect') {
    // The very card an answer uses to say what it changes: one list of effects,
    // one editor, so a scene and a conversation cannot drift apart.
    const effect = step.effect
    const what = selectOf(
      [
        { value: 'flag', label: t('A flag') },
        { value: 'give', label: t('Give a thing') },
        { value: 'take', label: t('Take a thing') },
        { value: 'quest', label: t('Move an errand') },
        { value: 'money', label: t('The purse') },
        { value: 'scene', label: t('Start a scene') }
      ],
      effect.kind
    )
    what.addEventListener('change', () =>
      change({ ...step, effect: freshEffect(project, what.value) })
    )
    box.append(field(t('What it changes'), what))

    if (effect.kind === 'flag') {
      const flag = project.flags.find((one) => one.id === effect.flagId)
      const which = selectOf(
        project.flags.length
          ? project.flags.map((one) => ({ value: one.id, label: one.name }))
          : [{ value: '', label: t('No flag yet') }],
        effect.flagId
      )
      which.addEventListener('change', () =>
        change({ ...step, effect: { ...effect, flagId: which.value } })
      )
      const op = selectOf(
        [
          { value: 'set', label: t('to') },
          { value: 'add', label: t('add') },
          { value: 'unset', label: t('clear') }
        ],
        effect.op
      )
      op.addEventListener('change', () =>
        change({
          ...step,
          effect: {
            ...effect,
            op: op.value === 'add' ? 'add' : op.value === 'unset' ? 'unset' : 'set'
          }
        })
      )
      box.append(field(t('The flag'), which), field(t('What happens to it'), op))
      if (effect.op !== 'unset') {
        const value = valueControl(flag, effect.value, (next) =>
          change({ ...step, effect: { ...effect, value: next } })
        )
        value.dataset.field = 'The value'
        box.append(field(t('The value'), value))
      }
      if (!project.flags.length) {
        box.append(make('p', 'muted', t('No flags yet. The Rules window makes the first one.')))
      }
      return box
    }

    if (effect.kind === 'give' || effect.kind === 'take') {
      const which = selectOf(
        project.items.length
          ? project.items.map((one) => ({ value: one.id, label: one.name }))
          : [{ value: '', label: t('No thing yet') }],
        effect.itemId
      )
      which.addEventListener('change', () =>
        change({ ...step, effect: { ...effect, itemId: which.value } })
      )
      const count = numberInput(effect.count, 1, 999)
      count.addEventListener('change', () =>
        change({
          ...step,
          effect: { ...effect, count: Math.max(1, Math.round(Number(count.value) || 1)) }
        })
      )
      box.append(field(t('Which thing'), which), field(t('How many'), count))
      return box
    }

    if (effect.kind === 'quest') {
      const which = selectOf(
        project.quests.length
          ? project.quests.map((one) => ({ value: one.id, label: one.name }))
          : [{ value: '', label: t('No errand yet') }],
        effect.questId
      )
      which.addEventListener('change', () =>
        change({ ...step, effect: { ...effect, questId: which.value } })
      )
      const move = selectOf(
        [
          { value: 'offer', label: t('Offer it') },
          { value: 'advance', label: t('Ready to close') },
          { value: 'finish', label: t('Done') }
        ],
        effect.step
      )
      move.addEventListener('change', () =>
        change({
          ...step,
          effect: {
            ...effect,
            step: move.value === 'advance' ? 'advance' : move.value === 'finish' ? 'finish' : 'offer'
          }
        })
      )
      box.append(field(t('Which errand'), which), field(t('Where it moves'), move))
      return box
    }

    if (effect.kind === 'money') {
      const which = selectOf(
        project.coins.currencies.length
          ? project.coins.currencies.map((one) => ({ value: one.id, label: one.name }))
          : [{ value: '', label: t('No coin yet') }],
        effect.currencyId
      )
      which.addEventListener('change', () =>
        change({ ...step, effect: { ...effect, currencyId: which.value } })
      )
      const delta = numberInput(effect.delta, -999999, 999999)
      delta.addEventListener('change', () =>
        change({ ...step, effect: { ...effect, delta: Math.round(Number(delta.value) || 0) } })
      )
      box.append(field(t('Which coin'), which), field(t('How much'), delta))
      return box
    }

    const which = selectOf(
      project.scenes.length
        ? project.scenes.map((one) => ({ value: one.id, label: one.name }))
        : [{ value: '', label: t('No scene yet') }],
      effect.sceneId
    )
    which.addEventListener('change', () =>
      change({ ...step, effect: { ...effect, sceneId: which.value } })
    )
    box.append(field(t('Which scene'), which))
    return box
  }

  if (step.kind === 'group') {
    const name = textInput(step.name)
    name.placeholder = t('Name of the group')
    name.addEventListener('change', () => change({ ...step, name: name.value.trim() }))
    box.append(field(t('Name of the group'), name))
    box.append(
      make(
        'p',
        'muted',
        t(
          'The steps inside the group are listed under it. Fold the group in the list to hide them.'
        )
      )
    )
    return box
  }

  if (
    step.kind !== 'appear' &&
    step.kind !== 'disappear' &&
    step.kind !== 'move' &&
    step.kind !== 'face' &&
    step.kind !== 'play-as' &&
    step.kind !== 'join' &&
    step.kind !== 'leave' &&
    step.kind !== 'emote' &&
    step.kind !== 'fight'
  ) {
    return box
  }
  const who = selectOf(characterOptions(project), step.characterId)
  who.addEventListener('change', () => change({ ...step, characterId: who.value }))
  box.append(field(t('Who'), who))

  if (step.kind === 'join' || step.kind === 'leave') {
    // Two steps, one word each and one picker: what the line does with the
    // person is the whole of it, and there is nothing else to ask.
    box.append(
      make(
        'p',
        'muted',
        step.kind === 'join'
          ? t(
              'The person walks behind the hero from this step on, and is not drawn in the scene while they walk with you.'
            )
          : t('The person stays where the line was standing, and is a body of the scene again.')
      )
    )
    return box
  }

  if (step.kind === 'appear' || step.kind === 'disappear') {
    const effect = selectOf(
      ACTOR_EFFECTS.map((entry) => ({ value: entry, label: effectName(entry) })),
      step.effect
    )
    effect.addEventListener('change', () =>
      change({ ...step, effect: effect.value as ActorEffect })
    )
    const duration = numberInput(step.duration, 0.1, 20)
    duration.step = '0.1'
    duration.value = String(step.duration)
    duration.addEventListener('change', () =>
      change({ ...step, duration: Math.max(0.1, Number(duration.value) || 0.5) })
    )
    box.append(field(t('Effect'), effect), field(t('Seconds'), duration))
    return box
  }

  if (step.kind === 'move') {
    const col = numberInput(step.col, 0, here(project).map.cols - 1)
    const row = numberInput(step.row, 0, here(project).map.rows - 1)
    const duration = numberInput(step.duration, 0.1, 20)
    duration.step = '0.1'
    duration.value = String(step.duration)
    col.addEventListener('change', () => change({ ...step, col: Number(col.value) }))
    row.addEventListener('change', () => change({ ...step, row: Number(row.value) }))
    duration.addEventListener('change', () =>
      change({ ...step, duration: Math.max(0.1, Number(duration.value) || 0.5) })
    )
    box.append(field(t('Column'), col), field(t('Row'), row), field(t('Seconds'), duration))
    return box
  }

  if (step.kind === 'fight') {
    // The foe is the one the world has, and what it fights with is the battle
    // scene of its own card: there is nothing else to ask here.
    if (!here(project).characters.some((one) => one.battleSceneId)) {
      box.append(
        make(
          'p',
          'muted',
          t('Nobody in this scene can fight yet: give one of them a battle scene in its card.')
        )
      )
    }
    return box
  }

  if (step.kind === 'emote') {
    const sign = selectOf(
      EMOTE_SIGNS.map((entry) => ({
        value: entry,
        label: `${emoteGlyph(entry)} · ${emoteName(entry)}`
      })),
      step.sign
    )
    sign.dataset.field = 'The sign'
    sign.addEventListener('change', () => change({ ...step, sign: sign.value as EmoteSign }))
    const duration = numberInput(step.duration, 0.1, 20)
    duration.step = '0.1'
    duration.value = String(step.duration)
    duration.addEventListener('change', () =>
      change({ ...step, duration: Math.max(0.1, Number(duration.value) || 0.5) })
    )
    box.append(field(t('The sign'), sign), field(t('Seconds'), duration))
    return box
  }

  if (step.kind === 'play-as') {
    // The body is the whole of the step: there is no length and no direction to
    // ask for. The list above is the people of this scene.
    box.append(
      make(
        'p',
        'muted',
        t(
          'From this step on the player walks as that person, with their name and their drawing. Somebody who is not in this scene changes nothing.'
        )
      )
    )
    return box
  }

  const direction = selectOf(
    DIRECTIONS.map((entry) => ({ value: entry, label: directionName(entry) })),
    step.direction
  )
  direction.addEventListener('change', () =>
    change({ ...step, direction: direction.value as Direction })
  )
  box.append(field(t('Towards'), direction))
  return box
}

/**
 * The recipes beside the steps: a list, the two fields the chosen one asks for,
 * and a press that writes its steps into the scene. What it writes are ordinary
 * steps from that moment on, and every one of them can be changed.
 */
function recipeBox(project: Project, scene: Scene, handlers: SceneHandlers): HTMLElement {
  const box = make('div', 'recipe-box')
  const fields = make('div', 'recipe-fields')
  let chosen = RECIPES[0]

  const pick = selectOf(
    RECIPES.map((one) => ({ value: one.id, label: t(one.name) })),
    chosen.id
  )
  pick.dataset.recipe = 'pick'
  // A recipe is about somebody else: the hero is the audience, not the subject.
  const subject =
    here(project).characters.find((one) => one.kind !== 'hero') ?? here(project).characters[0]
  const who = selectOf(characterOptions(project), subject?.id ?? '')
  const words = textInput('')
  words.placeholder = t('Empty: the recipe writes its own words')
  const sign = selectOf(
    EMOTE_SIGNS.map((entry) => ({
      value: entry,
      label: `${emoteGlyph(entry)} · ${emoteName(entry)}`
    })),
    chosen.sign
  )

  const draw = (): void => {
    fields.replaceChildren()
    for (const one of chosen.fields) {
      if (one === 'who') fields.append(field(t('Who'), who))
      else if (one === 'words') fields.append(field(t('The words'), words))
      else fields.append(field(t('The sign'), sign))
    }
  }

  pick.addEventListener('change', () => {
    chosen = recipeOf(pick.value) ?? RECIPES[0]
    draw()
  })

  const add = button('ghost small add-recipe', t('Write the steps'))
  add.disabled = scene.steps.length >= MAX_STEPS
  add.addEventListener('click', () => {
    handlers.addRecipe(
      scene.id,
      buildRecipe(project, chosen.id, {
        who: who.value,
        words: words.value,
        sign: sign.value as EmoteSign
      })
    )
  })

  draw()
  box.append(field(t('A recipe'), pick), fields, add)
  return box
}

export function buildScenes(project: Project, handlers: SceneHandlers): void {
  const list = el('scene-list')
  const detail = el('scene-steps')
  list.replaceChildren()
  detail.replaceChildren()

  if (!project.scenes.some((scene) => scene.id === openSceneId)) {
    openSceneId = project.scenes[0]?.id ?? null
    openPath = [0]
  }

  for (const scene of project.scenes) {
    const node = button(`scene${scene.id === openSceneId ? ' active' : ''}`, scene.name)
    if (scene.kind === 'battle') node.append(make('span', 'tag', t('Battle')))
    if (scene.kind === 'title') node.append(make('span', 'tag', t('Opening')))
    node.addEventListener('click', () => {
      openSceneId = scene.id
      openPath = [0]
      buildScenes(project, handlers)
    })
    list.append(node)
  }

  const add = button('ghost small', t('New cutscene'))
  add.addEventListener('click', handlers.addScene)
  list.append(add)

  const scene = project.scenes.find((entry) => entry.id === openSceneId)
  if (!scene) {
    detail.append(
      make('p', 'muted', t('No cutscenes yet: a cutscene is the steps played in order.'))
    )
    return
  }

  const name = textInput(scene.name)
  name.addEventListener('change', () =>
    handlers.renameScene(scene.id, name.value.trim() || scene.id)
  )

  const transition = selectOf(transitionOptions(), scene.transition ?? '')
  transition.addEventListener('change', () =>
    handlers.setSceneTransition(scene.id, (transition.value || null) as TransitionId | null)
  )

  const tune = project.music.songs.find((song) => song.id === scene.song)
  const song = button('ghost small', `${tune ? tune.name : t('The music plays on')} ▾`)
  song.dataset.act = 'pick-scene-song'
  song.addEventListener('click', () => handlers.pickSceneSong(scene.id))

  const remove = button('danger small', t('Delete the cutscene'))
  remove.addEventListener('click', () => handlers.removeScene(scene.id))

  const kind = selectOf(
    SCENE_KINDS.map((entry) => ({ value: entry, label: sceneKindName(entry) })),
    scene.kind
  )
  kind.addEventListener('change', () => handlers.setSceneKind(scene.id, kind.value as SceneKind))

  detail.append(
    field(t('Name'), name, 'The name of the cutscene'),
    field(t('What kind of cutscene'), kind),
    field(t('The transition'), transition),
    field(t('The music'), song),
    remove
  )
  if (scene.kind === 'battle') {
    detail.append(
      make(
        'p',
        'muted',
        t(
          'A battle cutscene starts when the hero talks to a foe. Choose it in the character card, under Fight cutscene.'
        )
      )
    )
  }
  if (scene.kind === 'title') {
    detail.append(
      make('p', 'muted', t('The opening plays before the menu. Only the first one counts.'))
    )
  }

  openPath = clampPath(scene.steps, openPath)

  const stepsBox = make('div', 'steps')
  const renderRows = (rowsList: SceneStep[], base: StepPath): void => {
    rowsList.forEach((step, index) => {
      const path = [...base, index]
      const row = make('div', `step${samePath(path, openPath) ? ' active' : ''}`)
      row.dataset.depth = String(base.length)
      if (base.length) row.style.paddingLeft = `${base.length * 16}px`
      if (step.kind === 'group') {
        const key = path.join('.')
        const isFolded = folded.has(key)
        const fold = button('tiny fold', isFolded ? '▸' : '▾')
        fold.title = isFolded ? t('Open the group') : t('Fold the group')
        fold.addEventListener('click', () => {
          if (isFolded) folded.delete(key)
          else folded.add(key)
          buildScenes(project, handlers)
        })
        row.append(fold)
      }
      const pick = button(
        'step-title',
        `${path.map((one) => one + 1).join('.')}. ${summary(project, step)}`
      )
      pick.addEventListener('click', () => {
        openPath = path
        buildScenes(project, handlers)
      })
      const copy = button('tiny copy', t('Copy'))
      copy.title = t(
        'Copy this step — a whole group, when it is one — to paste it in any scene'
      )
      copy.addEventListener('click', () => handlers.copyStep(scene.id, path))
      const up = button('tiny', '↑')
      up.disabled = index === 0
      up.title = t('Move up')
      up.addEventListener('click', () => handlers.moveStep(scene.id, path, -1))
      const down = button('tiny', '↓')
      down.disabled = index === rowsList.length - 1
      down.title = t('Move down')
      down.addEventListener('click', () => handlers.moveStep(scene.id, path, 1))
      const cut = button('tiny danger', '×')
      cut.title = t('Remove the step')
      cut.addEventListener('click', () => handlers.removeStep(scene.id, path))
      row.append(pick, copy, up, down, cut)
      if (step.kind === 'group') {
        const inside = button('tiny add-inside', '+')
        inside.title = t('Add a step inside the group')
        inside.addEventListener('click', () => handlers.addStepToGroup(scene.id, path))
        row.append(inside)
        stepsBox.append(row)
        if (!folded.has(path.join('.'))) renderRows(step.steps, path)
        return
      }
      stepsBox.append(row)
    })
  }
  renderRows(scene.steps, [])
  detail.append(stepsBox)

  const addStep = button('ghost small add-step', t('Add a step'))
  addStep.disabled = scene.steps.length >= MAX_STEPS
  addStep.addEventListener('click', () => handlers.addStep(scene.id))
  const addGroup = button('ghost small add-group', t('New group'))
  addGroup.disabled = scene.steps.length >= MAX_STEPS
  addGroup.addEventListener('click', () => handlers.addGroup(scene.id))
  detail.append(addStep, addGroup, recipeBox(project, scene, handlers))

  const clip = getStepClipboard()
  if (clip.length) {
    const paste = button('ghost small paste-steps', t('Paste {n} steps', { n: clip.length }))
    paste.title = t('Paste the copied steps after the selected one, at the same level')
    paste.addEventListener('click', () => handlers.pasteSteps(scene.id, openPath))
    detail.append(paste)
  }

  const current = stepAtPath(scene.steps, openPath)
  if (current) {
    detail.append(
      make('h3', '', t('Step {n}', { n: openPath.map((one) => one + 1).join('.') })),
      stepEditor(project, scene, openPath, current, handlers)
    )
  }

  detail.append(
    make(
      'p',
      'muted',
      t(
        'A cutscene never edits the world: what it makes appear or disappear is put back when it ends. A walk, on the other hand, does move the character.'
      )
    )
  )
}

export function openDialog(id: string): void {
  const view = viewOfDialog(id)
  if (view) {
    showView(view)
    return
  }
  el(id).classList.remove('hidden')
}

export function closeDialog(id: string): void {
  const view = viewOfDialog(id)
  if (view) {
    if (currentView === view) showView('scene')
    return
  }
  el(id).classList.add('hidden')
}

export function isDialogOpen(id: string): boolean {
  const view = viewOfDialog(id)
  if (view) return currentView === view
  return !el(id).classList.contains('hidden')
}

// ----------------------------------- views ----------------------------------

export type ViewId = 'scene' | 'trame' | 'world' | 'scenes' | 'quests' | 'music' | 'rules' | 'bag'

const DIALOG_OF_VIEW: Record<ViewId, string | null> = {
  scene: null,
  trame: 'trame-overlay',
  world: 'world-overlay',
  scenes: 'scenes-overlay',
  quests: 'quest-overlay',
  music: 'music-overlay',
  rules: 'rules-overlay',
  bag: 'bag-overlay'
}

let currentView: ViewId = 'scene'
const leaveHooks = new Map<ViewId, () => void>()
const enterHooks = new Map<ViewId, () => void>()

function viewOfDialog(id: string): ViewId | null {
  for (const view of Object.keys(DIALOG_OF_VIEW) as ViewId[]) {
    if (DIALOG_OF_VIEW[view] === id) return view
  }
  return null
}

export function currentViewId(): ViewId {
  return currentView
}

export function onLeaveView(view: ViewId, hook: () => void): void {
  leaveHooks.set(view, hook)
}

export function onEnterView(view: ViewId, hook: () => void): void {
  enterHooks.set(view, hook)
}

export function showView(view: ViewId): void {
  if (view === currentView) return
  closeContextMenu()
  const leaving = currentView
  currentView = view
  leaveHooks.get(leaving)?.()
  for (const section of document.querySelectorAll<HTMLElement>('.view[data-view]')) {
    section.classList.toggle('hidden', section.dataset.view !== view)
  }
  for (const tab of document.querySelectorAll<HTMLElement>('.view-tab[data-view]')) {
    const active = tab.dataset.view === view
    tab.classList.toggle('active', active)
    tab.setAttribute('aria-current', active ? 'page' : 'false')
  }
  // A view that lives behind the More button lights that button up, so the bar
  // still says where the maker is. The two that are on the bar need nothing.
  const more = document.getElementById('more-views')
  if (more) more.classList.toggle('active', view !== 'scene' && view !== 'quests')
  enterHooks.get(view)?.()
}

export function showStep(path: StepPath): void {
  openPath = [...path]
}

export function shownScene(): string | null {
  return openSceneId
}

export function resetShownScene(): void {
  openSceneId = null
  openPath = [0]
}

export function allStepNames(): string[] {
  return STEP_KINDS.map((kind) => stepName(kind))
}

export { transitionName }

// ------------------------------- portal wizard -------------------------------

let draft: {
  kind: PortalKind
  toCol: number
  toRow: number
  toDirection: Direction
  transition: TransitionId | null
  sceneId: string | null
  placeId: string | null
  /** What a door that does not open says, one line per press. */
  lines: string[]
} | null = null

export interface PortalWizardHandlers {
  create(portal: Omit<Portal, 'id'>): void
  cancel(): void
  buildInside?(kind: PortalKind): { placeId: string; col: number; row: number } | null
}

function edgeTarget(
  project: Project,
  start: { col: number; row: number },
  target: Place
): { placeId: string; col: number; row: number; toDirection: Direction } {
  const from = mapBox(here(project).map)
  const side = oppositeSide(edgeSideOf(from, start.col, start.row))
  const cell = freeEdgeCell(target, side, edgeFraction(from, start.col, start.row))
  return {
    placeId: target.id,
    col: cell.col,
    row: cell.row,
    toDirection: sideDirection(oppositeSide(side))
  }
}

/** The first free cell around a point on a given place, so a portal is not born in a wall. */
function freeCellNearPlace(
  place: Place,
  col: number,
  row: number,
  allowSameCell = false
): { col: number; row: number } {
  if (
    allowSameCell &&
    col >= 0 &&
    row >= 0 &&
    col < place.map.cols &&
    row < place.map.rows &&
    !isSolidTile(tileAt(place.map, col, row))
  ) {
    return { col, row }
  }
  for (let radius = 1; radius <= 8; radius++) {
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        const c = col + dx
        const r = row + dy
        if (c < 0 || r < 0 || c >= place.map.cols || r >= place.map.rows) continue
        if (!allowSameCell && c === col && r === row) continue
        if (!isSolidTile(tileAt(place.map, c, r))) return { col: c, row: r }
      }
    }
  }
  return {
    col: Math.max(0, Math.min(place.map.cols - 1, col)),
    row: Math.max(0, Math.min(place.map.rows - 1, row))
  }
}

export function openPortalWizard(
  project: Project,
  start: { col: number; row: number },
  kind: PortalKind,
  handlers: PortalWizardHandlers
): void {
  const free = freeCellNearPlace(here(project), start.col, start.row, false)
  draft = {
    kind,
    toCol: free.col,
    toRow: free.row,
    toDirection: 'down',
    transition: null,
    sceneId: null,
    placeId: null,
    lines: []
  }
  if (kind === 'edge') {
    const next = project.places.find((place) => place.id !== here(project).id) ?? here(project)
    const dest = edgeTarget(project, start, next)
    draft.placeId = dest.placeId
    draft.toCol = dest.col
    draft.toRow = dest.row
    draft.toDirection = dest.toDirection
  }
  if (kind !== 'edge' && kind !== 'teleport' && kind !== 'ship') {
    const next = project.places.find((place) => place.id !== here(project).id)
    if (next) {
      draft.placeId = next.id
      const centre = freeCellNearPlace(
        next,
        Math.floor(next.map.cols / 2),
        Math.floor(next.map.rows / 2),
        true
      )
      draft.toCol = centre.col
      draft.toRow = centre.row
    }
  }
  drawer = () => drawPortalWizard(project, start, handlers)
  drawer()
  openDialog('portal-overlay')
}

let drawer: (() => void) | null = null

function redrawWizard(): void {
  drawer?.()
}

function drawPortalWizard(
  project: Project,
  start: { col: number; row: number },
  handlers: PortalWizardHandlers
): void {
  const body = el('portal-body')
  body.replaceChildren()
  if (!draft) return

  const header = make(
    'p',
    'muted',
    t('From {col},{row} of {scene}', {
      col: start.col,
      row: start.row,
      scene: here(project).name
    })
  )
  body.append(header)

  // 1. What kind of way out.
  const kind = selectOf(
    PORTAL_KINDS.map((entry) => ({ value: entry, label: t(PORTALS[entry].name) })),
    draft.kind
  )
  kind.addEventListener('change', () => {
    if (!draft) return
    draft.kind = kind.value as PortalKind
    draft.transition = PORTALS[draft.kind].transition
    if (draft.kind === 'edge') {
      const next = project.places.find((place) => place.id !== here(project).id) ?? here(project)
      const dest = edgeTarget(project, start, next)
      draft.placeId = dest.placeId
      draft.toCol = dest.col
      draft.toRow = dest.row
      draft.toDirection = dest.toDirection
    } else if (draft.kind === 'teleport') {
      draft.placeId = null
      const free = freeCellNearPlace(here(project), start.col, start.row, false)
      draft.toCol = free.col
      draft.toRow = free.row
    }
    redrawWizard()
  })
  body.append(field(t('Kind of way out'), kind))

  const definition = PORTALS[draft.kind]
  if (definition.card) {
    body.append(make('p', 'muted', t(definition.card)))
  }
  if (!definition.indoor && draft.kind !== 'edge') {
    body.append(
      make(
        'p',
        'muted',
        t('Transport: the player boards, the trip plays, the player arrives.')
      )
    )
  }

  // 2. A door that does not open says why: no destination, one line per press.
  if (draft.kind === 'shut') {
    const lines = make('textarea', 'lines') as HTMLTextAreaElement
    lines.rows = 4
    lines.value = draft.lines.join('\n')
    lines.placeholder = t('Chiusa, nessuno in casa.')
    lines.addEventListener('input', () => {
      if (!draft) return
      draft.lines = lines.value
        .split('\n')
        .map((one) => one.trim())
        .filter((one) => one.length > 0)
      create.disabled = draft.lines.length === 0
    })
    body.append(field(t('What it says, one line per press'), lines))
    body.append(
      make(
        'p',
        'muted',
        t('A door that does not open is a door in a wall: the hero walks into it, reads a line, and stays where he is.')
      )
    )
    const row = make('div', 'row end')
    const cancel = button('ghost', t('Cancel'))
    cancel.addEventListener('click', () => handlers.cancel())
    const create = button('primary', t('Create the portal'))
    create.disabled = draft.lines.length === 0
    create.addEventListener('click', () => {
      if (!draft) return
      handlers.create({
        kind: draft.kind,
        col: start.col,
        row: start.row,
        toCol: start.col,
        toRow: start.row,
        toDirection: draft.toDirection,
        transition: 'none',
        sceneId: null,
        placeId: null,
        lines: [...draft.lines]
      })
    })
    row.append(cancel, create)
    body.append(row)
    return
  }

  // 3. Edge portals
  if (draft.kind === 'edge') {
    const from = mapBox(here(project).map)
    if (!onBoxBorder(from, start.col, start.row)) {
      body.append(
        make(
          'p',
          'muted',
          t('A path leaves from the edge of the scene. This cell is not on the edge.')
        )
      )
    }
    const chosen = placeById(project, draft.placeId)
    const current = chosen ?? here(project)
    if (!chosen) {
      const dest = edgeTarget(project, start, current)
      draft.placeId = dest.placeId
      draft.toCol = dest.col
      draft.toRow = dest.row
      draft.toDirection = dest.toDirection
    }
    const targetSelect = selectOf(
      project.places.map((place) => ({ value: place.id, label: place.name })),
      current.id
    )
    targetSelect.addEventListener('change', () => {
      if (!draft) return
      const place = project.places.find((entry) => entry.id === targetSelect.value)
      if (!place) return
      const dest = edgeTarget(project, start, place)
      draft.placeId = dest.placeId
      draft.toCol = dest.col
      draft.toRow = dest.row
      draft.toDirection = dest.toDirection
      redrawWizard()
    })
    body.append(field(t('Continues into'), targetSelect))
    body.append(
      make(
        'p',
        'muted',
        t(
          'It comes out at the opposite border, at the same distance along it, facing back into the scene.'
        )
      )
    )
    body.append(
      make(
        'p',
        'muted',
        t('Comes out at {col},{row} of {scene}, facing {direction}.', {
          col: draft.toCol,
          row: draft.toRow,
          scene: current.name,
          direction: directionName(draft.toDirection)
        })
      )
    )
  }

  // 3. Where it comes out
  const target = placeById(project, draft.placeId)
  const sameScene = target.id === here(project).id
  if (draft.kind !== 'edge') {
    const preview = mapPreview(target, sameScene ? start : null, (col, row) => {
      if (!draft) return
      draft.toCol = col
      draft.toRow = row
      redrawWizard()
    })
    body.append(
      make('h3', '', t('Where it comes out')),
      make('p', 'muted', t('Click the map, or type the numbers below.')),
      preview
    )

    const coords = make('div', 'triple')
    const toCol = numberInput(draft.toCol, 0, target.map.cols - 1)
    const toRow = numberInput(draft.toRow, 0, target.map.rows - 1)
    toCol.addEventListener('change', () => {
      if (draft) {
        draft.toCol = Math.max(0, Math.min(target.map.cols - 1, Number(toCol.value) || 0))
      }
      redrawWizard()
    })
    toRow.addEventListener('change', () => {
      if (draft) {
        draft.toRow = Math.max(0, Math.min(target.map.rows - 1, Number(toRow.value) || 0))
      }
      redrawWizard()
    })
    const facing = selectOf(
      DIRECTIONS.map((entry) => ({ value: entry, label: directionName(entry) })),
      draft.toDirection
    )
    facing.addEventListener('change', () => {
      if (draft) draft.toDirection = facing.value as Direction
    })
    coords.append(field(t('Column'), toCol), field(t('Row'), toRow), field(t('Looking'), facing))
    body.append(coords)
  }

  // 3b. Indoor scene builder (ship)
  if (definition.indoor) {
    body.append(make('h3', '', t('The inside')))
    const inside = placeById(project, draft.placeId)
    if (draft.placeId && inside.id !== here(project).id) {
      body.append(make('p', 'muted', t('It opens into the scene {name}.', { name: inside.name })))
    } else {
      body.append(
        make(
          'p',
          'warning',
          t('A ship has an inside of its own. This way in opens onto the scene the ship stands in.')
        )
      )
      if (handlers.buildInside) {
        const build = button('ghost small', t('Make the inside of the ship'))
        build.addEventListener('click', () => {
          const spot = handlers.buildInside?.(draft?.kind ?? 'ship') ?? null
          if (!draft || !spot) return
          draft.placeId = spot.placeId
          draft.toCol = spot.col
          draft.toRow = spot.row
          draft.toDirection = 'up'
          redrawWizard()
        })
        body.append(build)
      }
    }
  }

  // 4. Destination scene selector
  if (project.places.length > 1 && draft.kind !== 'edge') {
    const where = selectOf(
      [
        ...(draft.kind === 'teleport' ? [{ value: '', label: t('The scene it stands in') }] : []),
        ...project.places
          .filter((place) => place.id !== project.activePlaceId)
          .map((place) => ({ value: place.id, label: place.name }))
      ],
      draft.placeId ?? ''
    )
    where.dataset.field = 'Which scene'
    where.addEventListener('change', () => {
      if (!draft) return
      draft.placeId = where.value || null
      const destPlace = placeById(project, draft.placeId)
      const free = freeCellNearPlace(
        destPlace,
        Math.floor(destPlace.map.cols / 2),
        Math.floor(destPlace.map.rows / 2),
        destPlace.id !== here(project).id
      )
      draft.toCol = free.col
      draft.toRow = free.row
      drawer?.()
    })
    body.append(field(t('Which scene'), where))
  }

  const transition = selectOf(transitionOptions(), draft.transition ?? '')
  transition.addEventListener('change', () => {
    if (draft) draft.transition = (transition.value || null) as TransitionId | null
  })
  body.append(field(t('Transition'), transition))

  const scene = selectOf(
    [
      { value: '', label: t('No scene') },
      ...project.scenes.map((entry) => ({ value: entry.id, label: entry.name }))
    ],
    draft.sceneId ?? ''
  )
  scene.addEventListener('change', () => {
    if (draft) draft.sceneId = scene.value || null
  })
  body.append(field(t('Scene on arrival'), scene))

  // 5. Validation
  const problems: string[] = []
  if (isSolidTile(tileAt(target.map, draft.toCol, draft.toRow))) {
    if (draft.kind === 'edge') {
      body.append(
        make(
          'p',
          'muted',
          t(
            'The path arrives on a solid cell. Paint ground there, or the hero ends up inside a wall.'
          )
        )
      )
    } else {
      problems.push(t('That cell is solid. The hero would arrive inside a wall.'))
    }
  }
  if (sameScene && draft.toCol === start.col && draft.toRow === start.row) {
    problems.push(t('A portal that comes out where it starts goes nowhere.'))
  }
  if (here(project).portals.some((p) => p.col === start.col && p.row === start.row)) {
    problems.push(t('There is already a portal on this cell.'))
  }
  if (definition.indoor && (draft.placeId === null || draft.placeId === here(project).id)) {
    problems.push(t('A ship needs a scene to open into: its inside.'))
  }
  for (const problem of problems) body.append(make('p', 'warning', problem))

  const row = make('div', 'row end')
  const cancel = button('ghost', t('Cancel'))
  cancel.addEventListener('click', () => handlers.cancel())
  const create = button('primary', t('Create the portal'))
  create.disabled = problems.length > 0
  create.addEventListener('click', () => {
    if (!draft) return
    handlers.create({
      kind: draft.kind,
      col: start.col,
      row: start.row,
      toCol: draft.toCol,
      toRow: draft.toRow,
      toDirection: draft.toDirection,
      transition: draft.transition,
      sceneId: draft.sceneId,
      placeId: draft.placeId,
      lines: []
    })
  })
  row.append(cancel, create)
  body.append(row)
}

/** The arrival scene, small enough to click, using its own dimensions (not the origin map's). */
function mapPreview(
  place: Place,
  startInSamePlace: { col: number; row: number } | null,
  onPick: (col: number, row: number) => void
): HTMLCanvasElement {
  const scale = Math.min(5, Math.max(2, Math.floor(300 / place.map.cols)))
  const canvas = make('canvas', 'preview')
  canvas.width = place.map.cols * scale
  canvas.height = place.map.rows * scale
  canvas.style.width = `${canvas.width}px`
  canvas.style.height = `${canvas.height}px`
  const ctx = canvas.getContext('2d')
  if (!ctx) return canvas
  ctx.imageSmoothingEnabled = false
  for (let row = 0; row < place.map.rows; row++) {
    for (let col = 0; col < place.map.cols; col++) {
      ctx.drawImage(
        tileImage(tileAt(place.map, col, row), 0),
        col * scale,
        row * scale,
        scale,
        scale
      )
    }
  }
  const mark = (col: number, row: number, colour: string): void => {
    ctx.fillStyle = colour
    ctx.fillRect(col * scale - 1, row * scale - 1, scale + 2, scale + 2)
    ctx.fillStyle = 'rgba(0,0,0,0.45)'
    ctx.fillRect(col * scale + 1, row * scale + 1, scale - 2, scale - 2)
  }
  if (startInSamePlace) mark(startInSamePlace.col, startInSamePlace.row, '#e8c451')
  if (draft) mark(draft.toCol, draft.toRow, '#7ec8a0')
  canvas.addEventListener('click', (event) => {
    const rect = canvas.getBoundingClientRect()
    const col = Math.floor(((event.clientX - rect.left) / rect.width) * place.map.cols)
    const row = Math.floor(((event.clientY - rect.top) / rect.height) * place.map.rows)
    if (col < 0 || row < 0 || col >= place.map.cols || row >= place.map.rows) return
    onPick(col, row)
  })
  return canvas
}

// --------------------------------- the rules ---------------------------------

export interface RulesHandlers {
  applyPreset(id: string): void
  setRule<K extends keyof Rules>(key: K, value: Rules[K]): void
  setStyle<K extends keyof Style>(key: K, value: Style[K]): void
  setCombat(kind: CombatKind): void
  makeBattleScene(kind: CombatKind): void
  setEncounters(chance: number, foes: CharacterKind[]): void
  setEncounterTables(tables: EncounterTable[]): void
  setSight(patch: Partial<SightRule>): void
  setTitle<K extends keyof TitleConfig>(key: K, value: TitleConfig[K]): void
  makeOpeningScene(): void
  importLogo(): void
  setTime<K extends keyof TimeConfig>(key: K, value: TimeConfig[K]): void
  setFarm<K extends keyof FarmConfig>(key: K, value: FarmConfig[K]): void
  setJournal<K extends keyof JournalConfig>(key: K, value: JournalConfig[K]): void
  setMenu(style: MenuStyle): void
  setMusic(enabled: boolean): void
  setDefaultSong(id: string | null): void
  openMusic(): void
  pickDefaultSong(): void
  addFlag(): void
  changeFlag(id: string, patch: Partial<Flag>): void
  removeFlag(id: string): void
  /** Takes the maker to a cell of the map, from a line of the checks. */
  gotoCell(placeId: string, col: number, row: number): void
  /** Mends a line of the checks where the mending is the only answer. */
  mend(issue: Issue): void
}

export function waterName(rule: WaterRule): string {
  switch (rule) {
    case 'walk':
      return t('Walk on it')
    case 'swim':
      return t('Swim, and change sprite')
    case 'block':
      return t('Blocked at the edge')
    case 'warn':
      return t('Blocked, with a message')
    default:
      return t('Drown and go back')
  }
}

export function issueText(issue: Issue): string {
  switch (issue.key) {
    case 'portal-in-wall':
      return t('A {kind} lands on solid ground at {col},{row}.', issue.values)
    case 'portal-same-cell':
      return t('A {kind} lands where it starts.', issue.values)
    case 'portal-twice':
      return t(
        'Two ways out share the cell {cell}, a {first} and a {second}: only the first can be stepped on.',
        issue.values
      )
    case 'edge-not-on-border':
      return t('A {kind} leaves the scene, and it is not on the edge of the map.', issue.values)
    case 'portal-no-interior':
      return t(
        'A {kind} opens onto the scene it stands in. A way in with an inside needs a scene of its own.',
        issue.values
      )
    case 'portal-orphan-gate':
      return t(
        'The {kind} at {cell} waits for “{name}”, which is not in the world: it can never open.',
        issue.values
      )
    case 'water-walk':
      return t('The hero can walk on water.')
    case 'zone-twice':
      return t('{second} covers the same cells as {first}, so it never comes up.', issue.values)
    case 'chapter-twice':
      return t(
        'Two chapters are called “{name}”, and the line that writes one finds a chapter by its name.',
        issue.values
      )
    case 'chapter-no-place':
      return t('“{name}” asks something and happens nowhere: add “@ The storeroom”.', issue.values)
    case 'chapter-no-goal':
      return t(
        '“{name}” happens in {place} and asks nothing: a chapter with no sentence has no end.',
        issue.values
      )
    case 'chapter-order':
      return t(
        '“{name}” ends when “{other}” is done, and that errand belongs to chapter {later}: the gate opens after the door.',
        issue.values
      )
    case 'walk-outside':
      return t(
        '{name} walks about in {zone} and stands outside it: this one never takes a step.',
        issue.values
      )
    case 'zone-card-no-zones':
      return t('The name of the zone is on, and no zone has been marked on the map.')
    case 'hearts-no-danger':
      return t('Nothing in this world can hurt the hero, so hearts never go down.')
    case 'drown-back-to-start':
      return t('Drowning sends the hero back to the start, wherever they were.')
    case 'scene-unused':
      return t('The scene {name} is not used by any portal.', issue.values)
    case 'combat-no-scene':
      return t('{name} plays in a battle cutscene, and there is none yet.', issue.values)
    case 'combat-none-with-battle-scene':
      return t('{name} is a battle cutscene, but this world has no fighting.', issue.values)
    case 'combat-without-hearts':
      return t('{name} needs something that can hurt the hero, but health is off.', issue.values)
    case 'encounters-not-playable':
      return t(
        'Wild encounters are set, but only the turn-based fighting plays them: pick "Turns, types and capture", or turn the encounters off.'
      )
    case 'encounters-no-grass':
      return t('Wild encounters are on, but no scene has tall grass to hide in.')
    case 'encounters-no-ground':
      return t('An encounter table waits for {ground}, and no scene of this world has any.', issue.values)
    case 'encounters-unknown-place':
      return t(
        'An encounter table belongs to the place {name}, which this world does not have.',
        issue.values
      )
    case 'encounters-unknown-fighter':
      return t(
        'The beast {name} of an encounter table is not in the fight data, so it is skipped: write it in combat.gen1.fighters.',
        issue.values
      )
    case 'sight-not-playable':
      return t(
        'Trainer sightlines are on, but only the turn-based fighting plays them: pick "Turns, types and capture", or turn the sightlines off.'
      )
    case 'sight-no-trainers':
      return t('Trainer sightlines are on, but no character has a battle cutscene to start.')
    case 'battle-without-fighters':
      return t('The battle cutscene {name} has no characters in it.', issue.values)
    case 'battle-sprite-missing':
      return t('{name} fights in {scene} and has no combat sprite.', issue.values)
    case 'title-twice':
      return t('{name} is a second opening scene. Only the first one plays.', issue.values)
    case 'quest-no-lines':
      return t('The quest {name} has no dialogue. Write what the giver asks for.', issue.values)
    case 'quest-no-giver':
      return t('The quest {name} is offered by nobody: the person who gives it is gone.', issue.values)
    case 'quest-no-target':
      return t('The quest {name} is about somebody who is not in this world.', issue.values)
    case 'quest-no-item':
      return t('The quest {name} asks for something that is not in the item list.', issue.values)
    case 'quest-same-giver':
      return t('{name} gives two quests, but only {other} is offered.', issue.values)
    case 'picture-missing':
      return t('The scene {name} has a picture card with no picture in it.', issue.values)
    case 'title-logo-missing':
      return t('The title uses a logo that is no longer in this world.')
    case 'quest-no-fight':
      return t('The quest {name} asks to beat {target}, who has no battle scene.', issue.values)
    case 'ride-gives':
      return t(
        '{name} can be ridden and also holds an item. The action key mounts, so the item never comes out.',
        issue.values
      )
    case 'float-without-water':
      return t('{name} floats, but this world has no water.', issue.values)
    case 'two-in-a-cell':
      return t('{first} and {second} stand in the same cell, {cell}.', issue.values)
    case 'door-covered':
      return t('{name} stands on the door at {cell} in {place}.', issue.values)
    case 'ground-forbidden':
      return issue.values.where === 'water'
        ? t('{name} can only walk on land, and it is standing on water.', issue.values)
        : t('{name} can only walk in the water, and it is standing on dry land.', issue.values)
    case 'still-with-ride':
      return t('{name} never moves, so nobody can ride it anywhere.', issue.values)
    case 'vehicle-talks':
      return t(
        '{name} is a vehicle, and vehicles do not talk: remove its lines and its conversation.',
        issue.values
      )
    case 'vehicle-sinks':
      return t('{name} goes in the water but does not float, so it would sink.', issue.values)
    case 'npc-ridden':
      return t('{name} is not a vehicle, so nobody can ride it: remove the ride.', issue.values)
    case 'decoration-wrong-ground':
      return issue.values.where === 'water'
        ? t('{name} belongs in the water, and it is standing somewhere else.', issue.values)
        : issue.values.where === 'building'
          ? t(
              '{name} belongs on a wall of a building, and it is hanging somewhere else.',
              issue.values
            )
          : t('{name} belongs on land, and it is standing somewhere else.', issue.values)
    case 'scenery-in-building':
      return t(
        '{name} is painted inside a building: the lawn under it leaves a hole in the wall.',
        issue.values
      )
    case 'hero-never-moves':
      return t('The hero is set to never move: the player could not take a step.')
    case 'hero-water-clash':
      return issue.values.mode === 'water'
        ? t(
            'The hero can only walk in the water, and the water rule stops anybody from entering it.'
          )
        : t('The hero cannot walk on water, so the rule for water has nothing to work on.')
    case 'hero-hidden':
      return t('The hero is always on the map: a condition on the hero does nothing.')
    case 'flag-unread':
      return t('The flag {name} is never read, so nothing depends on it.', issue.values)
    case 'flag-unwritten':
      return t('The flag {name} is never set, so it keeps its starting value.', issue.values)
    case 'flag-not-number':
      return t('The flag {name} is asked for a number, and it holds yes or no.', issue.values)
    case 'flags-too-many':
      return t(
        'This world has {count} flags and the workshop makes {max}: cut {over} of them, so that every one of them fits in the list.',
        issue.values
      )
    case 'node-unreachable':
      return t('Line {n} of {name} cannot be reached: nothing leads to it.', issue.values)
    case 'quest-nowhere':
      return t('Nothing gives {item}, so the quest {name} cannot be finished.', issue.values)
    case 'quest-visit-anywhere':
      return t(
        'The quest {name} is a walk to a cell in no scene: it ends in whichever scene the player is in.',
        issue.values
      )
    case 'quest-visit-nowhere':
      return t('The quest {name} is a walk in a scene that is no longer in this world.', issue.values)
    case 'quest-visit-outside':
      return t('The quest {name} ends on a cell that {scene} does not have.', issue.values)
    case 'quest-reward-gone':
      return t(
        'The reward of the quest {name} is no longer in this world: the player would be paid nothing.',
        issue.values
      )
    case 'farm-seed-empty':
      return t(
        'The seed {name} does not say what it grows into, or what it names is not in the bag list.',
        issue.values
      )
    case 'farm-no-tools':
      return t('Farming is on, and no item has a job: nothing can till, plant, water or pick.')
    case 'farm-no-bed':
      return t('Farming is on and there is no bed: the hero has nowhere to sleep the night off.')
    case 'fighter-not-played':
      return t(
        'A character is set to fight in the open, and this style does not fight there: the mark does nothing.'
      )
    case 'open-without-fighters':
      return t(
        'This style fights on the map, and no character is set to fight in the open: the world has no fight at all.'
      )
    case 'animal-no-feed':
      return t(
        'There is an animal and nothing to feed it with: give an item the Feed job in the Bag window.'
      )
    case 'feed-no-animal':
      return t(
        '"{name}" is feed, and no animal eats it: place a cow or a chicken, or set the item back to Nothing.'
      )
    case 'calm-no-farm':
      return t(
        'This style is played by the farm, and Farming is off: there is no clock, no stamina and no field. Turn it on in the Farm tab, or pick another style.'
      )
    default:
      return ''
  }
}

export function sceneKindName(kind: SceneKind): string {
  if (kind === 'battle') return t('A fight')
  if (kind === 'title') return t('Opening')
  return t('A story beat')
}

export function combatName(kind: CombatKind): string {
  return t(COMBAT_SYSTEMS[kind].name)
}

export function spriteNeedName(sprite: CombatSprite): string {
  if (sprite === 'creature') return t('A battle sheet for each creature')
  if (sprite === 'weapon') return t('A battle sheet for each weapon and each foe')
  if (sprite === 'arena') return t('A battle sheet for the arena pieces')
  return t('No extra art needed')
}

export type RulesTab =
  | 'base'
  | 'water'
  | 'combat'
  | 'opening'
  | 'time'
  | 'farm'
  | 'menu'
  | 'words'
  | 'music'
  | 'story'
  | 'checks'

let activeTab: RulesTab = 'base'

/**
 * The fine numbers of a tab - the days of a season, the cost of a swing, the
 * seconds of a day - are folded away until somebody asks for them. A world is
 * built out of answers, not out of arithmetic, and a person who never opens this
 * never has to read a number they did not want.
 */
let moreNumbers = false

export function showRulesTab(tab: RulesTab): void {
  activeTab = tab
}

/**
 * The button that unfolds the numbers of the window it is in, and folds them
 * again. One state for the whole program: a person who asked to see the numbers
 * once does not have to ask in every window.
 */
function numbersToggle(rebuild: () => void): HTMLButtonElement {
  const toggle = button('ghost small numbers-toggle', moreNumbers ? t('Fewer numbers') : t('More numbers'))
  toggle.dataset.act = 'numbers'
  toggle.addEventListener('click', () => {
    moreNumbers = !moreNumbers
    rebuild()
  })
  return toggle
}

/** The tabs of the rules window, in the order they are read. */
export const RULES_TAB_ORDER: Array<{ id: RulesTab; label: string }> = [
  { id: 'base', label: 'Base' },
  { id: 'water', label: 'Water' },
  { id: 'combat', label: 'Combat' },
  { id: 'opening', label: 'Opening' },
  { id: 'time', label: 'Time' },
  { id: 'farm', label: 'Farm' },
  { id: 'menu', label: 'Menu' },
  { id: 'words', label: 'Text' },
  { id: 'music', label: 'Music' },
  { id: 'story', label: 'Story' },
  { id: 'checks', label: 'Checks' }
]

function rulesTabs(body: HTMLElement): Record<RulesTab, HTMLElement> {
  const order = RULES_TAB_ORDER
  const bar = make('div', 'rules-tabs')
  const panels = {} as Record<RulesTab, HTMLElement>
  const buttons: HTMLButtonElement[] = []

  const show = (id: RulesTab): void => {
    activeTab = id
    for (const entry of order) {
      const chosen = entry.id === id
      panels[entry.id].hidden = !chosen
      const node = buttons[order.indexOf(entry)]
      node.classList.toggle('active', chosen)
      node.setAttribute('aria-selected', chosen ? 'true' : 'false')
    }
  }

  for (const entry of order) {
    const tabButton = button('ghost small tab tab-' + entry.id, entry.label)
    tabButton.type = 'button'
    tabButton.dataset.tab = entry.id
    tabButton.setAttribute('role', 'tab')
    tabButton.addEventListener('click', () => show(entry.id))
    bar.append(tabButton)
    buttons.push(tabButton)

    const panel = make('div', 'rules-panel')
    panel.dataset.tab = entry.id
    panel.hidden = true
    body.append(panel)
    panels[entry.id] = panel
  }
  body.prepend(bar)
  show(activeTab)
  return panels
}

function flagKindName(kind: Flag['kind']): string {
  if (kind === 'number') return t('A number')
  if (kind === 'text') return t('A word')
  return t('Yes or no')
}

function startControl(flag: Flag, onChange: (value: FlagValue) => void): HTMLElement {
  if (flag.kind === 'number') {
    const input = numberInput(typeof flag.start === 'number' ? flag.start : 0, -999, 999)
    input.addEventListener('change', () => onChange(Math.round(Number(input.value) || 0)))
    return input
  }
  if (flag.kind === 'text') {
    const input = textInput(typeof flag.start === 'string' ? flag.start : '')
    input.maxLength = 40
    input.addEventListener('change', () => onChange(input.value.trim()))
    return input
  }
  const select = selectOf(
    [
      { value: 'yes', label: t('Yes') },
      { value: 'no', label: t('No') }
    ],
    flag.start === true || flag.start === 'yes' ? 'yes' : 'no'
  )
  select.addEventListener('change', () => onChange(select.value === 'yes'))
  return select
}

function flagRow(flag: Flag, handlers: RulesHandlers): HTMLElement {
  const row = make('div', 'flag-row')
  const name = textInput(flag.name)
  name.maxLength = 30
  name.addEventListener('change', () =>
    handlers.changeFlag(flag.id, { name: name.value.trim() || flag.id })
  )
  const kind = selectOf(
    (['on', 'number', 'text'] as const).map((value) => ({ value, label: flagKindName(value) })),
    flag.kind
  )
  kind.addEventListener('change', () =>
    handlers.changeFlag(flag.id, { kind: kind.value as Flag['kind'] })
  )
  const start = startControl(flag, (value) => handlers.changeFlag(flag.id, { start: value }))
  const cut = button('tiny danger', '×')
  cut.title = t('Remove this flag')
  cut.addEventListener('click', () => handlers.removeFlag(flag.id))
  const nameField = field(t('Name'), name, 'Flag name')
  row.append(nameField, field(t('Holds'), kind), field(t('Starts as'), start), cut)
  return row
}

export function buildRules(project: Project, handlers: RulesHandlers): void {
  const body = el('rules-body')
  body.replaceChildren()

  const panels = rulesTabs(body)
  let panel = panels.base

  // The sets, and what the world is standing on right now. A set is a shortcut
  // that writes a handful of answers: everything that describes how a world
  // feels stays where the author put it.
  panel.append(make('h3', '', t('Start from a set')))
  panel.append(
    make(
      'p',
      'muted',
      t(
        'A set writes only what that kind of game needs: the clock, the music, the text, the coins, the bag and the zone card are never touched. "Nothing yet" also puts the journal back to off. Undo restores the previous rules in one step.'
      )
    )
  )
  for (const preset of RULE_PRESETS) {
    const row = make('button', 'preset-row')
    row.type = 'button'
    row.dataset.preset = preset.id
    row.append(make('strong', '', t(preset.name)))
    row.append(make('span', 'muted', t(preset.pitch)))
    row.addEventListener('click', () => handlers.applyPreset(preset.id))
    panel.append(row)
  }
  panel.append(make('h3', '', t('This world, as it stands')))
  const answers: Array<[string, string]> = [
    [t('The fight'), combatName(project.combat.kind)],
    [
      t('Hearts'),
      project.rules.health === 'hearts'
        ? t('{n} hearts', { n: project.rules.hearts })
        : t('None')
    ],
    [t('Water'), waterName(project.rules.water)],
    [t('The day'), timeName(project.time.mode)],
    [t('Farming'), project.farm.enabled ? t('On') : t('Off')],
    [t('Journal'), project.journal.enabled ? t('On') : t('Off')]
  ]
  const summary = make('dl', 'rules-summary')
  for (const [name, value] of answers) {
    summary.append(make('dt', '', name))
    summary.append(make('dd', '', value))
  }
  panel.append(summary)

  // The four things that are decided for a whole world, and that a world can do
  // without. They begin off, and each one is a button that says where it stands:
  // a maker who never touches them never has to know they exist.
  panel.append(make('h3', '', t('Modules')))
  panel.append(
    make(
      'p',
      'muted',
      t(
        'A world starts with none of them on: nobody fights, nothing is farmed, the day does not move, there is no music. Switch on what the game needs.'
      )
    )
  )
  const modules = make('div', 'row')
  const moduleButton = (label: string, on: boolean, flip: () => void): HTMLButtonElement => {
    const node = button('ghost small', on ? t('{name}: on', { name: label }) : t('{name}: off', { name: label }))
    node.dataset.act = 'module'
    node.addEventListener('click', flip)
    return node
  }
  modules.append(
    moduleButton(t('Fights'), project.combat.kind !== 'none', () =>
      handlers.setCombat(project.combat.kind === 'none' ? 'turn-types' : 'none')
    ),
    moduleButton(t('Farming'), project.farm.enabled, () =>
      handlers.setFarm('enabled', !project.farm.enabled)
    ),
    moduleButton(t('The clock'), project.time.mode !== 'off', () =>
      handlers.setTime('mode', project.time.mode === 'off' ? 'game' : 'off')
    ),
    moduleButton(t('Music'), project.music.enabled, () =>
      handlers.setMusic(!project.music.enabled)
    )
  )
  panel.append(modules)
  panel.append(
    make(
      'p',
      'muted',
      t('The other tabs are the same answers, one at a time, with everything else a world can decide.')
    )
  )

  panel = panels.water

  // The rules that hold another rule up. A control that cannot move is disabled
  // and says why underneath, so nobody is left guessing at a dead switch.
  const locks = ruleLocks(project)
  const heldBy = (field: LockField): RuleLock | null =>
    locks.find((one) => one.field === field) ?? null
  const hold = (control: HTMLSelectElement | HTMLInputElement, field: LockField): void => {
    const lock = heldBy(field)
    if (!lock) return
    control.disabled = true
    control.title = lockText(lock)
  }
  const holdNote = (target: HTMLElement, field: LockField): void => {
    const lock = heldBy(field)
    if (lock) target.append(make('p', 'muted', lockText(lock)))
  }
  /** The button that unfolds the numbers of this tab, and folds them again. */
  const numbersButton = (target: HTMLElement): void => {
    target.append(numbersToggle(() => buildRules(project, handlers)))
  }

  const water = selectOf(
    WATER_RULES.map((rule) => ({ value: rule, label: waterName(rule) })),
    project.rules.water
  )
  water.addEventListener('change', () => handlers.setRule('water', water.value as WaterRule))
  panel.append(field(t('When the hero walks into water'), water))

  panel = panels.water
  panel.append(make('h3', '', t('Health and coming back')))
  const health = selectOf(
    [
      { value: 'none', label: t('No hearts: pure exploration') },
      { value: 'hearts', label: t('Hearts, and danger') }
    ],
    project.rules.health
  )
  health.addEventListener('change', () => handlers.setRule('health', health.value as HealthRule))
  const hearts = numberInput(project.rules.hearts, 1, 9)
  hearts.addEventListener('change', () =>
    handlers.setRule('hearts', Math.min(9, Math.max(1, Math.round(Number(hearts.value) || 3))))
  )
  const respawn = selectOf(
    [
      { value: 'start', label: t('Back to where the game began') },
      { value: 'safe', label: t('Back to the last dry ground') }
    ],
    project.rules.respawn
  )
  respawn.addEventListener('change', () =>
    handlers.setRule('respawn', respawn.value as RespawnRule)
  )
  panel.append(field(t('Health'), health))
  if (project.rules.health === 'hearts') {
    panel.append(field(t('How many hearts'), hearts))
  }
  if (project.rules.water === 'drown') {
    panel.append(field(t('After a drowning or a death'), respawn))
  }

  panel = panels.combat
  panel.append(make('h3', '', t('How this world fights')))
  const system = COMBAT_SYSTEMS[project.combat.kind]
  const combat = selectOf(
    COMBAT_KINDS.map((kind) => ({ value: kind, label: combatName(kind) })),
    project.combat.kind
  )
  combat.addEventListener('change', () => handlers.setCombat(combat.value as CombatKind))
  panel.append(field(t('Fighting style'), combat))
  // A world with no fighting has nothing to wire to the keys: there is no
  // mechanic missing, and the warning would be about a fight nobody asked for.
  if (!system.playable && project.combat.kind !== 'none') {
    panel.append(
      make(
        'p',
        'warning',
        t('Not playable yet: the game plays its battle scene, without a fight.')
      )
    )
  }
  if (system.game) {
    panel.append(make('p', 'combat-game', t(system.game)))
  }
  const picture = make('div', 'combat-picture')
  picture.append(combatDemo(project.combat.kind))
  panel.append(picture)
  panel.append(make('p', 'muted', t(system.pitch)))
  if (system.how.length) {
    const how = make('ol', 'how')
    for (const line of system.how) how.append(make('li', '', t(line)))
    panel.append(how)
  }
  if (system.parts.length) {
    panel.append(make('p', 'muted', t('What it needs:')))
    const parts = make('ul', 'parts')
    for (const part of system.parts) parts.append(make('li', '', t(part)))
    panel.append(parts)
  }
  if (system.sprite !== 'none') {
    panel.append(make('p', 'muted', spriteNeedName(system.sprite)))
  }
  if (system.scene) {
    const battles = project.scenes.filter((scene) => scene.kind === 'battle')
    const hint = make('div', 'note')
    if (battles.length) {
      hint.append(
        make(
          'p',
          'muted',
          t('The fight plays in the cutscene {name}. Edit it in the Cutscenes window.', {
            name: battles[0].name
          })
        )
      )
    } else {
      hint.append(make('p', 'muted', t('This mechanic plays out in a scene, not on the map.')))
      const makeScene = button('ghost small', t('Make the battle scene'))
      makeScene.addEventListener('click', () => handlers.makeBattleScene(project.combat.kind))
      hint.append(makeScene)
    }
    panel.append(hint)
  } else if (system.family === 'calm') {
    // The calm style is played by the farm, so the window offers the switch
    // instead of a scene: without the farm rules there is no loop at all.
    const hint = make('div', 'note')
    if (project.farm.enabled) {
      hint.append(
        make(
          'p',
          'muted',
          t('The loop is the farm: the clock, the stamina and the field, set in the Farm tab.')
        )
      )
    } else {
      hint.append(
        make(
          'p',
          'muted',
          t('The farm rules are off, so there is no clock, no stamina and no field to work.')
        )
      )
      const turnFarmOn = button('ghost small', t('Turn the farm rules on'))
      turnFarmOn.addEventListener('click', () => handlers.setFarm('enabled', true))
      hint.append(turnFarmOn)
    }
    panel.append(hint)
  } else if (system.family !== 'none') {
    panel.append(make('p', 'muted', t('No battle scene: the fight happens on the map.')))
  }

  // ---- wild encounters: the flat rule of an old world, then the weighted tables
  panel.append(make('h3', '', t('Wild encounters')))
  const enc = project.combat.encounters
  const chance = numberInput(enc.chance, 0, 100)
  chance.addEventListener('change', () =>
    handlers.setEncounters(
      Math.max(0, Math.min(100, Number(chance.value) || 0)),
      project.combat.encounters.foes
    )
  )
  panel.append(
    field(t('Chance per step, in percent'), chance, 'Encounter chance per step, percent')
  )
  const foeList = make('div', 'foe-list')
  for (const kind of FOE_KINDS) {
    const box = make('input') as HTMLInputElement
    box.type = 'checkbox'
    box.checked = enc.foes.includes(kind)
    box.dataset.field = `Wild foe: ${kind}`
    box.addEventListener('change', () => {
      const checks = [...foeList.querySelectorAll('input')] as HTMLInputElement[]
      handlers.setEncounters(
        project.combat.encounters.chance,
        FOE_KINDS.filter((_one, i) => checks[i]?.checked)
      )
    })
    box.dataset.kind = kind
    const lab = make('label', 'check')
    lab.append(box, make('span', '', t(CHARACTERS[kind].name)))
    foeList.append(lab)
  }
  panel.append(foeList)
  panel.append(
    make(
      'p',
      'muted small-text',
      t(
        'A step onto tall grass can start a fight with one of these. Only the turn-based style plays wild encounters.'
      )
    )
  )

  // The weighted tables: one ground of one place, ten slots, and the shares are
  // read in order. A table covers the steps of its own ground; the chance and the
  // beasts above are what every other step of tall grass still rolls.
  panel.append(make('h3', '', t('Encounter tables')))
  const tables = enc.tables ?? []
  if (tables.length) {
    const foeRule = project.combat.encounters
    if (foeRule.chance > 0 && foeRule.foes.length) {
      panel.append(
        make(
          'p',
          'muted small-text',
          t('The chance and the beasts above are what a step of tall grass rolls where no table covers it.')
        )
      )
    }
  }
  const fightData = resolveFightData(project.combat.gen1)
  const fighterIds = Object.keys(fightData.fighters)
  const fighterName = (id: string): string => fightData.fighters[id]?.name ?? id
  const fighterOptions = (current: string): Array<{ value: string; label: string }> => {
    const options = fighterIds.map((id) => ({ value: id, label: fighterName(id) }))
    // A slot written by hand may name a fighter this world does not have: the
    // select shows it rather than quietly becoming somebody else, and the checks
    // say what to write.
    if (current && !fighterIds.includes(current)) options.push({ value: current, label: current })
    return options
  }
  const setTables = (next: EncounterTable[]): void => handlers.setEncounterTables(next)
  if (!tables.length) {
    panel.append(
      make(
        'p',
        'muted',
        t(
          'No table yet: ten slots, each with a beast and a band of levels, and the weights adding up to 256. A ground with a table rolls the table instead of the chance above.'
        )
      )
    )
  }
  const tableList = make('div', 'encounter-tables')
  tables.forEach((table, index) => {
    const box = make('div', 'encounter-table')
    const where = selectOf(
      [
        { value: '', label: t('Every place') },
        ...project.places.map((place) => ({ value: place.id, label: place.name }))
      ],
      table.placeId ?? ''
    )
    where.dataset.field = 'Encounter table place'
    where.addEventListener('change', () => {
      const placeId = where.value || null
      const next = tables
        .map((one, i) => (i === index ? { ...one, placeId } : one))
        .filter((one, i) => i === index || `${one.placeId ?? '*'}:${one.terrain}` !== `${placeId ?? '*'}:${table.terrain}`)
      setTables(next)
    })
    const ground = selectOf(
      ENCOUNTER_TERRAINS.map((one) => ({ value: one, label: terrainName(one) })),
      table.terrain
    )
    ground.dataset.field = 'Encounter table ground'
    ground.addEventListener('change', () => {
      const terrain = ground.value as EncounterTerrain
      const next = tables
        .map((one, i) => (i === index ? { ...one, terrain } : one))
        .filter((one, i) => i === index || `${one.placeId ?? '*'}:${one.terrain}` !== `${table.placeId ?? '*'}:${terrain}`)
      setTables(next)
    })
    const rate = numberInput(table.rate, 0, 256)
    rate.addEventListener('change', () =>
      setTables(
        tables.map((one, i) =>
          i === index
            ? { ...one, rate: Math.max(0, Math.min(256, Math.round(Number(rate.value) || 0))) }
            : one
        )
      )
    )
    const head = make('div', 'row')
    head.append(where, ground)
    box.append(head)
    box.append(
      field(t('A fight per step, in 256ths'), rate, 'Encounter rate per step, in 256ths')
    )
    const rows = make('ol', 'slot-list')
    table.slots.forEach((slot, slotIndex) => {
      const row = make('li', 'slot')
      const foe = selectOf(fighterOptions(slot.foe), slot.foe)
      foe.dataset.field = `Slot ${slotIndex + 1} beast`
      const low = numberInput(slot.minLevel, 1, 100)
      low.dataset.field = `Slot ${slotIndex + 1} lowest level`
      const high = numberInput(slot.maxLevel, 1, 100)
      high.dataset.field = `Slot ${slotIndex + 1} highest level`
      const edit = (patch: Partial<EncounterSlot>): void => {
        const slots = table.slots.map((one, i) => (i === slotIndex ? { ...one, ...patch } : one))
        setTables(tables.map((one, i) => (i === index ? { ...one, slots } : one)))
      }
      foe.addEventListener('change', () => edit({ foe: foe.value }))
      low.addEventListener('change', () => {
        const minLevel = Math.max(1, Math.min(100, Math.round(Number(low.value) || 1)))
        edit({ minLevel, maxLevel: Math.max(minLevel, slot.maxLevel) })
      })
      high.addEventListener('change', () => {
        const maxLevel = Math.max(slot.minLevel, Math.min(100, Math.round(Number(high.value) || slot.minLevel)))
        edit({ maxLevel })
      })
      row.append(
        make('span', 'slot-number', String(slotIndex + 1)),
        foe,
        low,
        high,
        make('span', 'muted small-text', t('{weight} of 256', { weight: slot.weight }))
      )
      rows.append(row)
    })
    box.append(rows)
    box.append(
      make(
        'p',
        'muted small-text',
        t('The slots are read in order: the same beast in two slots comes out twice as often.')
      )
    )
    const remove = button('ghost small', t('Remove this table'))
    remove.dataset.act = 'encounter-table-remove'
    remove.addEventListener('click', () => setTables(tables.filter((_one, i) => i !== index)))
    box.append(remove)
    tableList.append(box)
  })
  panel.append(tableList)
  const addTable = button('ghost small', t('Make a ten-slot table for this place'))
  addTable.dataset.act = 'encounter-table-add'
  // The grounds of this place that have no table of their own yet.
  const freeGrounds = ENCOUNTER_TERRAINS.filter(
    (one) => !tables.some((table) => table.placeId === project.activePlaceId && table.terrain === one)
  )
  addTable.addEventListener('click', () => {
    // The beasts the maker already chose for the grass are the ones the table
    // starts from, even when the fight data has none of them yet: a slot naming a
    // beast nobody wrote is skipped by the game and named by the checks, and
    // writing it is one line of the file. Only a world that chose no beast at all
    // falls back on the fighters it does have, minus the player and the easter egg.
    const pool = enc.foes.length ? [...enc.foes] : fighterIds.filter((id) => id !== 'hero' && id !== 'grisbino')
    if (!freeGrounds.length) return
    setTables([
      ...tables,
      gen1Table({
        placeId: project.activePlaceId,
        terrain: freeGrounds[0],
        foes: (pool.length ? pool : ['stray']).slice(0, MAX_ENCOUNTER_SLOTS)
      })
    ])
  })
  // A button that can only do nothing says so instead of doing nothing in silence.
  if (!freeGrounds.length) addTable.disabled = true
  panel.append(addTable)

  // ---- trainers with a line of sight: an optional rule, off by default
  panel.append(make('h3', '', t('Trainers with a line of sight')))
  const sight = project.combat.sight
  const sightOn = make('input') as HTMLInputElement
  sightOn.type = 'checkbox'
  sightOn.checked = sight.on
  sightOn.dataset.field = 'Trainer sightlines on'
  const sightOnLabel = make('label', 'check')
  sightOnLabel.append(sightOn, make('span', '', t('A trainer who sees the hero starts its fight')))
  sightOn.addEventListener('change', () => handlers.setSight({ on: sightOn.checked }))
  panel.append(sightOnLabel)
  const sightTiles = numberInput(sight.tiles, 1, 10)
  sightTiles.dataset.field = 'Sight length in tiles'
  sightTiles.addEventListener('change', () =>
    handlers.setSight({ tiles: Math.max(1, Math.min(10, Number(sightTiles.value) || 4)) })
  )
  const sightMode = selectOf(
    [
      { value: 'front', label: t('Only where the trainer faces') },
      { value: 'circle', label: t('All around') }
    ],
    sight.fullCircle ? 'circle' : 'front'
  )
  sightMode.dataset.field = 'Sight direction'
  sightMode.addEventListener('change', () =>
    handlers.setSight({ fullCircle: sightMode.value === 'circle' })
  )
  const sightWalls = make('input') as HTMLInputElement
  sightWalls.type = 'checkbox'
  sightWalls.checked = sight.wallsBlock
  sightWalls.dataset.field = 'Walls block the sight'
  const sightWallsLabel = make('label', 'check')
  sightWallsLabel.append(sightWalls, make('span', '', t('Walls and solid things block the sight')))
  sightWalls.addEventListener('change', () => handlers.setSight({ wallsBlock: sightWalls.checked }))
  const sightRow = make('div', 'pair')
  sightRow.append(
    field(t('Sight length, in tiles'), sightTiles, 'Sight length in tiles'),
    field(t('The trainer sees'), sightMode, 'Sight direction')
  )
  panel.append(sightRow, sightWallsLabel)
  panel.append(
    make(
      'p',
      'muted small-text',
      t(
        'Off by default. A character with a battle scene counts as a trainer. A beaten trainer is gone, and does not spot the hero again.'
      )
    )
  )

  panel = panels.opening
  panel.append(make('h3', '', t('How the game opens')))
  const menu = selectOf(
    [
      { value: 'off', label: t('Straight into the world') },
      { value: 'on', label: t('The menu: new game or continue') }
    ],
    project.title.menu ? 'on' : 'off'
  )
  menu.addEventListener('change', () => handlers.setTitle('menu', menu.value === 'on'))
  const intro = selectOf(
    [
      { value: '', label: t('Nothing: the game begins') },
      ...project.scenes
        .filter((scene) => scene.kind === 'story')
        .map((scene) => ({ value: scene.id, label: scene.name }))
    ],
    project.title.introSceneId ?? ''
  )
  intro.addEventListener('change', () => handlers.setTitle('introSceneId', intro.value || null))

  const logo = selectOf(
    [
      { value: '', label: t('The name, typed') },
      ...project.pictures.map((picture) => ({ value: picture.id, label: picture.name }))
    ],
    project.title.logoPictureId ?? ''
  )
  logo.dataset.field = 'Title logo'
  logo.addEventListener('change', () => handlers.setTitle('logoPictureId', logo.value || null))
  const importLogo = button('ghost small import-picture', t('Import a PNG'))
  importLogo.addEventListener('click', () => handlers.importLogo())
  const logoRow = make('div', 'inline-row')
  logoRow.append(logo, importLogo)
  panel.append(field(t('At the start'), menu, 'The scene the game opens on'))
  panel.append(field(t('After a new game'), intro))

  const opening = openingScene(project)
  if (opening) {
    panel.append(
      make(
        'p',
        'muted',
        t('The opening cutscene is {name}. Edit it in the Cutscenes window.', {
          name: opening.name
        })
      )
    )
  } else {
    panel.append(make('p', 'muted', t('No opening scene: the game starts directly.')))
    const makeOpening = button('ghost small', t('Make the opening scene'))
    makeOpening.dataset.act = 'make-opening'
    makeOpening.addEventListener('click', () => handlers.makeOpeningScene())
    panel.append(makeOpening)
  }

  const maker = selectOf(
    [
      { value: 'off', label: t('The hero the world drew') },
      { value: 'on', label: t('The player chooses who walks in') }
    ],
    project.rules.playerDoll
  )
  maker.dataset.field = 'Hero builder'
  maker.addEventListener('change', () =>
    handlers.setRule('playerDoll', maker.value as PlayerDollRule)
  )
  panel.append(field(t('The title of the menu'), logoRow))
  panel.append(field(t('Hero builder'), maker))
  if (project.rules.playerDoll === 'on') {
    panel.append(
      make('p', 'muted', t('A new game opens with the hero builder. The hero is kept in the save.'))
    )
  }

  panel = panels.time
  panel.append(make('h3', '', t('The clock')))
  const time = selectOf(
    TIME_MODES.map((mode) => ({ value: mode, label: timeName(mode) })),
    project.time.mode
  )
  time.addEventListener('change', () => handlers.setTime('mode', time.value as TimeMode))
  if (heldBy('time.mode')) {
    const never = [...time.options].find((option) => option.value === 'off')
    if (never) never.disabled = true
  }
  panel.append(field(t('How the day goes by'), time))
  holdNote(panel, 'time.mode')
  if (project.time.mode !== 'off') {
    panel.append(
      make('p', 'muted', t('Morning 4:00 to 9:59, day 10:00 to 17:59, night 18:00 to 3:59.'))
    )
    const hour = selectOf(
      Array.from({ length: 24 }, (_, value) => ({
        value: String(value),
        label: `${value < 10 ? '0' : ''}${value}:00`
      })),
      String(project.time.startHour)
    )
    hour.addEventListener('change', () => handlers.setTime('startHour', Number(hour.value)))
    panel.append(field(t('The hour a new game starts at'), hour))
    if (project.time.mode === 'game' && moreNumbers) {
      const day = numberInput(project.time.daySeconds, 30, 3600)
      day.addEventListener('change', () =>
        handlers.setTime('daySeconds', Math.min(3600, Math.max(30, Number(day.value) || 300)))
      )
      panel.append(field(t('Seconds for a whole day'), day))
    }
    const tint = selectOf(
      [
        { value: 'on', label: t('Yes: night is darker') },
        { value: 'off', label: t('No: the light never changes') }
      ],
      project.time.tint ? 'on' : 'off'
    )
    tint.addEventListener('change', () => handlers.setTime('tint', tint.value === 'on'))
    panel.append(field(t('Change the light with the hour'), tint))
    if (project.time.mode === 'game') numbersButton(panel)
  }
  panel.append(make('h3', '', t('The journal')))
  const journal = selectOf(
    [
      { value: 'on', label: t('Yes: a page with the quests') },
      { value: 'off', label: t('No journal') }
    ],
    project.journal.enabled ? 'on' : 'off'
  )
  journal.addEventListener('change', () => handlers.setJournal('enabled', journal.value === 'on'))
  panel.append(field(t('The journal'), journal))
  if (project.journal.enabled) {
    panel.append(make('p', 'muted', t('Opened with J. Each errand shows what is still to be done.')))
    // The badge is the author's permission and not a consequence of the journal
    // being on: a game that never writes a page should not promise one.
    const badge = selectOf(
      [
        { value: 'on', label: t('Yes: a book with a star when there is news') },
        { value: 'off', label: t('No badge') }
      ],
      project.journal.badge ? 'on' : 'off'
    )
    badge.addEventListener('change', () => handlers.setJournal('badge', badge.value === 'on'))
    panel.append(field(t('The badge'), badge))
    // The pages of the book are written in the file, not painted here: what the
    // window can say is how many there are, so a maker opening a world from
    // somebody else knows the journal is not only a list of errands.
    const pages = (project.journal.pages ?? []).length
    if (pages) {
      panel.append(make('p', 'muted', t('Pages in the book: {n}', { n: pages })))
    }
  }

  // -------------------------------- the farm --------------------------------
  panel = panels.farm
  const onFarm = selectOf(
    [
      { value: 'off', label: t('No: no days, no field') },
      { value: 'on', label: t('Yes: days, seasons and a field') }
    ],
    project.farm.enabled ? 'on' : 'off'
  )
  onFarm.addEventListener('change', () => handlers.setFarm('enabled', onFarm.value === 'on'))
  hold(onFarm, 'farm.enabled')
  panel.append(field(t('Farming'), onFarm))
  holdNote(panel, 'farm.enabled')
  panel.append(
    make(
      'p',
      'muted',
      t(
        'A seed, a watering can and a hoe are items with a job, set in the Bag window. Soil is a ground of the palette; while playing, a hoe turns grass into it.'
      )
    )
  )

  // The two halves of the quiet games that hang on the day: an animal eats and
  // gives by it, and a friendship counts the mornings. Both are shown even when
  // the farm is off, so the mechanic is visible where a person would look.
  const animalsHeld = heldBy('farm.animals')
  const animals = selectOf(
    [
      { value: 'on', label: t('Yes: they eat the feed, and give the morning after') },
      { value: 'off', label: t('No: a cow and a hen are scenery') }
    ],
    project.farm.animals && !animalsHeld ? 'on' : 'off'
  )
  animals.addEventListener('change', () => handlers.setFarm('animals', animals.value === 'on'))
  hold(animals, 'farm.animals')
  panel.append(field(t('Animals'), animals))
  holdNote(panel, 'farm.animals')
  panel.append(
    make(
      'p',
      'muted',
      t('An animal gives what its card says it holds. Feed is a job of an item, set in the Bag window.')
    )
  )
  const friendsHeld = heldBy('farm.friends')
  const friends = selectOf(
    [
      { value: 'on', label: t('Yes: one conversation a day, and five makes a friend') },
      { value: 'off', label: t('No: a conversation is only a conversation') }
    ],
    project.farm.friends && !friendsHeld ? 'on' : 'off'
  )
  friends.addEventListener('change', () => handlers.setFarm('friends', friends.value === 'on'))
  hold(friends, 'farm.friends')
  panel.append(field(t('Friends'), friends))
  holdNote(panel, 'farm.friends')

  if (project.farm.enabled) {
    panel.append(make('h3', '', t('The calendar')))
    const seasons = selectOf(
      [
        { value: 'on', label: t('Yes: four seasons, each with its own colours') },
        { value: 'off', label: t('No: one endless spring, and plain days') }
      ],
      project.farm.seasons ? 'on' : 'off'
    )
    seasons.addEventListener('change', () => handlers.setFarm('seasons', seasons.value === 'on'))
    panel.append(field(t('The year has seasons'), seasons))
    if (!project.farm.seasons) {
      panel.append(
        make(
          'p',
          'muted',
          t('The calendar still counts days, and the menu shows them as "Day 12".')
        )
      )
    }
    if (project.farm.seasons) {
      const startSeason = selectOf(
        SEASONS.map((season) => ({ value: season, label: t(SEASON_NAMES[season]) })),
        project.farm.startSeason
      )
      startSeason.addEventListener('change', () =>
        handlers.setFarm('startSeason', startSeason.value as Season)
      )
      panel.append(field(t('The season a new game starts in'), startSeason))
      if (moreNumbers) {
        const seasonDays = numberInput(project.farm.seasonDays, MIN_SEASON_DAYS, MAX_SEASON_DAYS)
        seasonDays.addEventListener('change', () =>
          handlers.setFarm(
            'seasonDays',
            Math.min(MAX_SEASON_DAYS, Math.max(MIN_SEASON_DAYS, Math.round(Number(seasonDays.value) || 10)))
          )
        )
        panel.append(field(t('Days in a season'), seasonDays))
      }
      panel.append(
        make(
          'p',
          'muted',
          t('Lawn and leaves follow the season. Water, rocks, buildings and people keep their colours.')
        )
      )
    }

    const water = selectOf(
      [
        { value: 'on', label: t('Yes: water it every day or it stops') },
        { value: 'off', label: t('No: it grows on its own') }
      ],
      project.farm.water ? 'on' : 'off'
    )
    water.addEventListener('change', () => handlers.setFarm('water', water.value === 'on'))
    panel.append(make('h3', '', t('Water')))
    panel.append(field(t('A crop needs water to grow'), water))

    panel.append(make('h3', '', t('Energy and nights')))
    if (moreNumbers) {
      const energy = numberInput(project.farm.energy, 0, MAX_ENERGY)
      energy.addEventListener('change', () =>
        handlers.setFarm('energy', Math.min(MAX_ENERGY, Math.max(0, Math.round(Number(energy.value) || 0))))
      )
      panel.append(field(t('Energy of a full day'), energy))
      panel.append(
        make(
          'p',
          'muted',
          t(
            'Zero turns energy off: work costs nothing. At zero energy the hero faints, and wakes at home in the morning.'
          )
        )
      )
      if (project.farm.energy > 0) {
        const costs: Array<[keyof FarmConfig, string]> = [
          ['hoeCost', t('Turning the soil')],
          ['waterCost', t('Watering')],
          ['harvestCost', t('Picking')]
        ]
        for (const [key, label] of costs) {
          const cost = numberInput(project.farm[key] as number, 0, 10)
          cost.addEventListener('change', () =>
            handlers.setFarm(key, Math.min(10, Math.max(0, Math.round(Number(cost.value) || 0))) as never)
          )
          panel.append(field(label, cost))
        }
      }
    } else {
      panel.append(
        make(
          'p',
          'muted',
          t('How long a season is and what a day of work costs are numbers: they are under More numbers.')
        )
      )
    }
    panel.append(make('h3', '', t('The night')))
    const bed = selectOf(
      [
        { value: 'on', label: t('Yes: a bed ends the day and becomes home') },
        { value: 'off', label: t('No: a bed is furniture like the rest') }
      ],
      project.farm.bed ? 'on' : 'off'
    )
    bed.addEventListener('change', () => handlers.setFarm('bed', bed.value === 'on'))
    hold(bed, 'farm.bed')
    panel.append(field(t('A bed ends the day'), bed))
    holdNote(panel, 'farm.bed')
    const midnight = selectOf(
      [
        { value: 'on', label: t('Yes: the day turns, with half the energy back') },
        { value: 'off', label: t('No: the hours pass and the day stays') }
      ],
      project.farm.midnight ? 'on' : 'off'
    )
    midnight.addEventListener('change', () =>
      handlers.setFarm('midnight', midnight.value === 'on')
    )
    hold(midnight, 'farm.midnight')
    panel.append(field(t('Midnight ends the day'), midnight))
    holdNote(panel, 'farm.midnight')
    panel.append(
      make(
        'p',
        'muted',
        t('Midnight needs the clock. With no clock, only a bed ends a day.')
      )
    )
    numbersButton(panel)
  }


  panel = panels.menu
  panel.append(make('h3', '', t('The menu of the game')))
  const menuStyle = selectOf(
    MENU_STYLES.map((style) => ({ value: style, label: menuStyleName(style) })),
    project.menu.style
  )
  menuStyle.addEventListener('change', () => handlers.setMenu(menuStyle.value as MenuStyle))
  panel.append(field(t('How the menu opens'), menuStyle))
  panel.append(make('p', 'muted', t('Opened with M or Start: bag, journal, save, load.')))

  panel.append(make('h3', '', t('Zones')))
  const zoneCard = selectOf(
    [
      { value: 'off', label: t('Not shown') },
      { value: 'on', label: t('Shown at the top of the screen') }
    ],
    project.rules.zoneCard.enabled ? 'on' : 'off'
  )
  zoneCard.dataset.field = 'The name on screen'
  zoneCard.addEventListener('change', () =>
    handlers.setRule('zoneCard', {
      ...project.rules.zoneCard,
      enabled: zoneCard.value === 'on'
    })
  )
  panel.append(field(t('The name on screen'), zoneCard))
  if (project.rules.zoneCard.enabled) {
    const seconds = numberInput(
      project.rules.zoneCard.seconds,
      ZONE_CARD_SECONDS.min,
      ZONE_CARD_SECONDS.max
    )
    seconds.dataset.field = 'Seconds on screen'
    seconds.addEventListener('change', () =>
      handlers.setRule('zoneCard', {
        ...project.rules.zoneCard,
        seconds: Math.min(
          ZONE_CARD_SECONDS.max,
          Math.max(ZONE_CARD_SECONDS.min, Math.round(Number(seconds.value) || 3))
        )
      })
    )
    panel.append(field(t('Seconds on screen'), seconds))
    panel.append(make('p', 'muted', t('The zones are drawn with the Zone tool, in the Scene view.')))
  }

  panel = panels.words
  panel.append(make('h3', '', t('How the words look')))
  const box = selectOf(
    BOX_STYLES.map((style) => ({ value: style, label: boxName(style) })),
    project.style.box
  )
  box.addEventListener('change', () => handlers.setStyle('box', box.value as BoxStyle))
  const font = selectOf(
    FONT_STYLES.map((style) => ({ value: style, label: fontName(style) })),
    project.style.font
  )
  font.addEventListener('change', () => handlers.setStyle('font', font.value as FontStyle))
  const text = selectOf(
    TEXT_TONES.map((tone) => ({ value: tone, label: toneName(tone) })),
    project.style.text
  )
  text.addEventListener('change', () => handlers.setStyle('text', text.value as TextTone))
  const size = selectOf(
    TEXT_SIZES.map((value) => ({ value, label: sizeName(value) })),
    project.style.size
  )
  size.addEventListener('change', () => handlers.setStyle('size', size.value as TextSize))
  panel.append(
    field(t('Dialogue box'), box),
    field(t('Font'), font),
    field(t('Text size'), size),
    field(t('Text colour'), text)
  )

  const strip = document.createElement('canvas')
  strip.className = 'text-preview'
  strip.width = 320
  strip.height = 56
  const ink = strip.getContext('2d')
  if (ink) drawTextPreview(ink, project, t('Hello! How are you?'), 320, 56)
  panel.append(
    strip,
    make(
      'p',
      'muted',
      t(
        'Three pixel faces are drawn by the maker; Unscii is public domain. No font file is needed. The credits are in the README.'
      )
    )
  )

  const finish = selectOf(
    FINISHES.map((id) => ({ value: id, label: finishName(id) })),
    project.rules.finish
  )
  finish.dataset.field = 'Finish of the screen'
  finish.addEventListener('change', () => handlers.setRule('finish', finish.value as FinishId))
  panel.append(field(t('Finish of the screen'), finish))
  panel.append(
    make(
      'p',
      'muted',
      t(
        'The finish is applied to every frame the game draws: eight colours keep the hues and dither the shades between them, four greens give a Game Boy screen, sixteen a SNES screen, the whole palette a GBA screen. Clean draws the picture as it is.'
      )
    )
  )

  panel = panels.music
  const music = selectOf(
    [
      { value: 'off', label: t('Silent: no music') },
      { value: 'on', label: t('Music: the songs of the world') }
    ],
    project.music.enabled ? 'on' : 'off'
  )
  music.addEventListener('change', () => handlers.setMusic(music.value === 'on'))
  panel.append(field(t('Music in the game'), music))

  const songs = project.music.songs.map((song) => ({ value: song.id, label: song.name }))
  const theme = selectOf(
    [{ value: '', label: t('Nothing in particular') }, ...songs],
    project.music.defaultSongId ?? ''
  )
  theme.addEventListener('change', () => handlers.setDefaultSong(theme.value || null))
  const browse = button('ghost small', t('Browse'))
  browse.dataset.act = 'browse-song'
  browse.title = t('Hear the songs before choosing one')
  browse.addEventListener('click', () => handlers.pickDefaultSong())
  const choose = make('div', 'pair with-button')
  choose.append(field(t('The song a new game starts with'), theme), browse)
  panel.append(choose)

  const open = button('ghost small', t('Open the music window'))
  open.addEventListener('click', () => handlers.openMusic())
  panel.append(open)

  panel.append(
    make(
      'p',
      'muted',
      t(
        'A song has four channels: two pulse, one triangle, one noise. Write it in the Music window, then set it as the song of the world, or as a step of a scene.'
      )
    )
  )
  if (!project.music.songs.length) {
    panel.append(
      make('p', 'warning', t('This world has no songs yet. The Music window makes the first one.'))
    )
  }

  const issues = checkProject(project)
  panel = panels.story
  panel.append(
    make(
      'p',
      'muted',
      t(
        'A flag is one value the game remembers: yes or no, a number, or a word. The questions that read it are written in the conversations.'
      )
    )
  )
  const flags = make('div', 'flag-list')
  for (const flag of project.flags) {
    flags.append(flagRow(flag, handlers))
  }
  panel.append(flags)
  if (project.flags.length < MAX_FLAGS) {
    const add = button('ghost small', t('Add a flag'))
    add.dataset.act = 'add-flag'
    add.addEventListener('click', () => handlers.addFlag())
    panel.append(add)
  }
  if (!project.flags.length) {
    panel.append(
      make('p', 'muted small-text', t('No flags yet.'))
    )
  }

  panel = panels.checks
  if (!issues.length) {
    panel.append(make('p', 'muted', t('No problems found.')))
  } else {
    const list = make('ul', 'issues')
    for (const issue of issues) {
      const item = make('li', issue.level === 'error' ? 'error' : 'info')
      if (issue.at) {
        const at = issue.at
        const jump = make('button', 'issue-link', issueText(issue))
        jump.type = 'button'
        jump.title = t('Go to the cell')
        jump.addEventListener('click', () => handlers.gotoCell(at.placeId, at.col, at.row))
        item.append(jump)
      } else {
        item.textContent = issueText(issue)
      }
      // A line that can be mended where it stands carries the button that does
      // it. What cannot be mended without a choice keeps only its sentence.
      const mendTitle =
        issue.key === 'scenery-in-building'
          ? t('Put the wall or the roof of this cell back.')
          : questRepair(project, issue)
            ? t('Write the three lines this errand would have been made with.')
            : null
      if (mendTitle) {
        const mend = button('ghost small fix', t('Fix it'))
        mend.title = mendTitle
        mend.addEventListener('click', () => handlers.mend(issue))
        item.append(mend)
      }
      list.append(item)
    }
    panel.append(list)
  }
}

/**
 * Why a control is held still: one sentence, read by the person who just tried to
 * move it. The reasons live here with the rest of the window's words, not in the
 * data.
 */
export function lockText(lock: RuleLock): string {
  switch (lock.field) {
    case 'farm.enabled':
      return t('This style is played by the farm: while it is chosen, the farm rules stay on.')
    case 'farm.animals':
      return t('An animal eats and gives by the farm day, and Farming is off: turn it on to use this.')
    case 'farm.friends':
      return t('A friendship counts the mornings, and nothing turns the day over: turn Farming on, or give the world a clock.')
    case 'farm.bed':
      return t('The clock is off, so a bed is the only thing that ends a day.')
    case 'farm.midnight':
      return t('The bed is off, so midnight is the only thing that ends a day.')
    case 'time.mode':
      return t('The farm has no bed, so the clock has to run: midnight is the only thing that ends a day.')
  }
}

export function timeName(mode: TimeMode): string {
  if (mode === 'real') return t('The clock of the machine')
  if (mode === 'game') return t("The game's own clock")
  return t('No clock: always day')
}

// ------------------------------- preferences ---------------------------------

export interface PrefsHandlers {
  set<K extends keyof AppPrefs>(key: K, value: AppPrefs[K]): void
  close(): void
  /** Opens the page where the texts of one language are written. */
  editLanguage(code: string): void
  /**
   * A language that is not on the list yet: a name, a code, and the page of its
   * translations, empty. The file itself is made by the program.
   */
  addLanguage(name: string, code: string): void
}

/** What the window is showing, so that a step back can draw it again. */
let latestPrefs: AppPrefs | null = null

/** The two families of themes, in the order the window shows them. */
function themeGroups(): Array<{ kind: ThemeKind; title: string; themes: ThemeDefinition[] }> {
  return [
    { kind: 'scheme', title: 'Schemes', themes: SCHEMES },
    { kind: 'familiar', title: 'Familiar', themes: FAMILIAR }
  ]
}

/** A pencil: the way into the texts of a language. */
function pencilIcon(): SVGSVGElement {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg')
  svg.setAttribute('viewBox', '0 0 24 24')
  svg.setAttribute('aria-hidden', 'true')
  const path = document.createElementNS('http://www.w3.org/2000/svg', 'path')
  path.setAttribute('d', 'M4 19h4L19 8l-3-3L5 16z M15 20h5')
  path.setAttribute('fill', 'none')
  path.setAttribute('stroke', 'currentColor')
  path.setAttribute('stroke-width', '1.6')
  path.setAttribute('stroke-linecap', 'round')
  svg.append(path)
  return svg
}

export function buildPrefs(prefs: AppPrefs, handlers: PrefsHandlers): void {
  const body = el('prefs-body')
  latestPrefs = prefs
  body.replaceChildren()

  // The desk first: where the tools live is a bigger answer than what colour they
  // are, and it is the one a person coming from another maker looks for.
  const layout = selectOf(
    LAYOUTS.map((entry) => ({ value: entry.id, label: t(entry.name) })),
    prefs.layout
  )
  layout.id = 'prefs-layout'
  layout.addEventListener('change', () =>
    handlers.set('layout', layout.value as AppPrefs['layout'])
  )

  // The colours and the desks are one list with two families in it: a scheme is
  // a manner of painting, a familiar one is the whole manner of a program of the
  // era, corners included, and the two are chosen by different people.
  const theme = make('select')
  theme.id = 'prefs-theme'
  for (const group of themeGroups()) {
    const block = make('optgroup')
    block.label = t(group.title)
    for (const entry of group.themes) {
      const option = make('option', '', entry.name)
      option.value = entry.id
      block.append(option)
    }
    theme.append(block)
  }
  theme.value = prefs.theme
  theme.addEventListener('change', () => handlers.set('theme', theme.value as AppPrefs['theme']))
  const legend = make('div', 'theme-legend')
  for (const group of themeGroups()) {
    const row = make('div', 'theme-swatch')
    row.dataset.family = group.kind
    row.append(make('span', 'swatch-name', t(group.title)))
    for (const entry of group.themes) {
      const dot = make('span', 'dot')
      dot.style.background = entry.vars['--mint'] ?? '#7ec8a0'
      dot.title = entry.name
      // The corners are half of what a familiar desk is: the dot shows them.
      const radius = entry.vars['--radius']
      if (group.kind === 'familiar' && radius) dot.style.borderRadius = radius
      row.append(dot)
    }
    legend.append(row)
  }

  // The language of the window, and the way into its texts beside it: a list of
  // languages is only half an answer without a place to write them.
  const language = selectOf(
    [
      ...languages().map((one) => ({ value: one.code, label: one.name })),
      { value: '', label: t('Add translation…') }
    ],
    prefs.language
  )
  language.id = 'prefs-language'
  language.addEventListener('change', () => {
    // The last row is not a language, it is the way to make one.
    if (!language.value) {
      language.value = prefs.language
      openAddLanguage(handlers)
      return
    }
    handlers.set('language', language.value)
  })
  const pencil = make('button', 'icon pencil')
  pencil.type = 'button'
  pencil.id = 'prefs-language-edit'
  const chosenName = languages().find((one) => one.code === prefs.language)?.name ?? prefs.language
  // English is the language the phrases are written in: there is nothing to write
  // on that side, so the pencil says what to do instead of opening an empty page.
  pencil.title =
    prefs.language === 'en'
      ? t('English is written in the code: pick another language, or add one, to write its texts.')
      : t('Open the texts of {name} and write them.', { name: chosenName })
  pencil.setAttribute('aria-label', pencil.title)
  pencil.append(pencilIcon())
  pencil.disabled = prefs.language === 'en'
  pencil.addEventListener('click', () => handlers.editLanguage(prefs.language))
  const languageRow = make('div', 'row language-row')
  languageRow.append(language, pencil)

  body.append(
    field(t('The layout of the desk'), layout),
    make(
      'p',
      'muted',
      t('Column keeps the palette at the left, Panels puts it in windows over the map, and Minimal gives the map the whole width, with the palette a press away in the header.')
    ),
    field(t('Theme'), theme),
    legend,
    make(
      'p',
      'muted',
      t('A scheme changes the colours of the window. A familiar desk is the whole look of a program of the era, corners included. Neither moves the layout.')
    ),
    field(t('Language'), languageRow),
    make(
      'p',
      'muted',
      t('The phrases are written in English, and a language that says nothing shows them as they are.')
    )
  )
  // The browser keeps the work in this browser, and there is no folder beside the
  // program to write a language into. Said here, once, where a person looks for
  // the settings of the program they are using.
  const limit = desktopNote(
    t('This is the browser version: your work stays in this browser, and a translation is a file to download.')
  )
  if (limit) body.append(limit)
}

/**
 * The window that asks for a language that is not there yet: what it is called and
 * the two or three letters its file will be named by. Both are asked, because
 * neither can be guessed: Portuguese is `pt`, and `pt-BR` is another country.
 */
function openAddLanguage(handlers: PrefsHandlers): void {
  const body = el('prefs-body')
  const name = make('input', 'text')
  name.type = 'text'
  name.id = 'add-language-name'
  name.placeholder = t('Italiano, Deutsch, Português')
  const code = make('input', 'text')
  code.type = 'text'
  code.id = 'add-language-code'
  code.placeholder = 'it'
  code.maxLength = 12
  const say = make('p', 'muted')
  const go = button('primary', t('Make the language'))
  go.id = 'add-language-go'
  go.disabled = true
  const check = (): void => {
    const clean = code.value.trim().toLowerCase()
    const known = languages().some((one) => one.code === clean)
    go.disabled = !(name.value.trim() && isLanguageCode(clean) && !known)
    say.textContent = !clean
      ? t('Then the pencil opens its page, and the file is written as you type.')
      : !isLanguageCode(clean)
        ? t('The code is two or three letters, and a country after a dash: it, de, pt-BR.')
        : known
          ? t('That language is already in the list: pick it and use the pencil.')
          : t('Then the pencil opens its page, and the file is written as you type.')
  }
  name.addEventListener('input', check)
  code.addEventListener('input', check)
  go.addEventListener('click', () => handlers.addLanguage(name.value.trim(), code.value.trim().toLowerCase()))
  const back = button('ghost', t('Back'))
  back.id = 'add-language-back'
  back.addEventListener('click', () => {
    if (latestPrefs) buildPrefs(latestPrefs, handlers)
  })
  const row = make('div', 'row end')
  row.append(back, go)
  check()

  body.replaceChildren(
    field(t('What the language is called'), name),
    field(t('Its code'), code),
    say,
    row
  )
}

export interface MoveCharacterHandlers {
  /** Carries the person to this scene, and says whether they fitted. */
  move(placeId: string): void
  cancel(): void
}

/**
 * The window that asks where a person goes.
 *
 * A right click on somebody offers it, because a shopkeeper may be wanted in the
 * square and in the shop of the next town, and making them again there would
 * leave two of them with two conversations to keep in step. This asks the one
 * question a person cannot answer by dragging: which scene. The cell is the
 * first free one of that scene, and the map in hand opens on them, so the card
 * is where the last two steps happen.
 */
export function openMoveCharacter(
  project: Project,
  characterId: string,
  handlers: MoveCharacterHandlers
): void {
  const body = el('move-body')
  body.replaceChildren()
  const from = project.places.find((place) => place.characters.some((one) => one.id === characterId))
  const who = from?.characters.find((one) => one.id === characterId)
  if (!from || !who) return
  const others = project.places.filter((place) => place.id !== from.id)
  if (!others.length) {
    const back = button('ghost', t('Close'))
    back.id = 'move-cancel'
    back.addEventListener('click', () => handlers.cancel())
    const row = make('div', 'row end')
    row.append(back)
    body.append(
      make('p', 'muted', t('This world has one scene: there is nowhere else to go yet.')),
      row
    )
    openDialog('move-overlay')
    return
  }

  const where = selectOf(
    others.map((place) => ({ value: place.id, label: place.name })),
    others[0].id
  )
  where.id = 'move-scene'
  const go = button('primary', t('Move them'))
  go.id = 'move-go'
  go.addEventListener('click', () => handlers.move(where.value))
  const back = button('ghost', t('Cancel'))
  back.id = 'move-cancel'
  back.addEventListener('click', () => handlers.cancel())
  const row = make('div', 'row end')
  row.append(back, go)

  body.append(
    make('p', 'muted', t('Carry {name} to another scene.', { name: nameOf(project, who) })),
    field(t('The scene they go to'), where, 'The scene they go to'),
    make(
      'p',
      'muted',
      t(
        'They keep their name, their talk and their sprite: it is the same person, listed in another scene. The area they walked in belongs to this one, so the card of the new scene is where another is given.'
      )
    ),
    row
  )
  openDialog('move-overlay')
}

export function menuStyleName(style: MenuStyle): string {
  return style === 'full' ? t('The whole screen') : t('A panel on the side')
}

export function boxName(style: BoxStyle): string {
  if (style === 'gba') return t('Light, like a handheld')
  if (style === 'parchment') return t('Parchment')
  if (style === 'plain') return t('Plain and dark')
  return t('Rounded and dark')
}

export function fontName(style: FontStyle): string {
  if (style === 'mono') return t('Typewriter')
  if (style === 'serif') return t('Book')
  if (style === 'wide') return t('Spaced out')
  if (style === 'unscii') return t('Unscii, cartridge')
  if (style === 'pocket') return t('Pocket, thin')
  if (style === 'pocket-bold') return t('Pocket, bold')
  if (style === 'pocket-round') return t('Pocket, round')
  return t('System')
}

export function sizeName(size: TextSize): string {
  if (size === 'small') return t('Small')
  if (size === 'large') return t('Large')
  return t('Normal')
}

export function toneName(tone: TextTone): string {
  if (tone === 'white') return t('White')
  if (tone === 'ink') return t('Ink')
  return t('Cream')
}

export function closePortalWizard(): void {
  draft = null
  drawer = null
}

// -------------------------------- the bag window ------------------------------

export interface BagHandlers {
  addItem(): void
  removeItem(id: string): void
  changeItem(id: string, patch: Partial<Item>): void
  changeBag(patch: Partial<BagConfig>): void
  addCurrency(): void
  removeCurrency(id: string): void
  changeCurrency(id: string, patch: Partial<Currency>): void
  toggleCoins(enabled: boolean): void
}

export function pocketName(pocket: Pocket): string {
  return pocket === 'quest' ? t('Quest, and never dropped') : t('In the bag')
}

export function effectNameOf(effect: UseEffect): string {
  if (effect === 'heal') return t('Gives a heart back')
  if (effect === 'message') return t('Says something')
  return t('Nothing, for now')
}

export function bagStyleName(style: InventoryStyle): string {
  if (style === 'red') return t('Red: one plain list')
  if (style === 'slots') return t('Slots: a shelf of boxes')
  return t('Emerald: pockets and counts')
}

function iconName(icon: ItemIcon): string {
  switch (icon) {
    case 'key':
      return t('Key')
    case 'letter':
      return t('Letter')
    case 'gem':
      return t('Gem')
    case 'leaf':
      return t('Leaf')
    case 'ring':
      return t('Ring')
    default:
      return t('Potion')
  }
}

function iconPreview(icon: ItemIcon): HTMLCanvasElement {
  const canvas = make('canvas', 'icon')
  canvas.width = 18
  canvas.height = 18
  const ctx = canvas.getContext('2d')
  if (ctx) {
    ctx.imageSmoothingEnabled = false
    ctx.drawImage(itemImage(icon), 0, 0, 18, 18)
  }
  return canvas
}

export function buildBag(project: Project, handlers: BagHandlers): void {
  const body = el('bag-body')
  body.replaceChildren()

  body.append(make('h3', '', t('Things you can carry')))
  body.append(
    make(
      'p',
      'muted',
      t(
        'An item is a name, a drawing and what happens when it is used. The bag counts kinds, not weight.'
      )
    )
  )

  for (const item of project.items) {
    const card = make('div', 'item-card')
    const head = make('div', 'item-head')
    head.append(iconPreview(item.icon))
    const name = textInput(item.name)
    name.addEventListener('change', () =>
      handlers.changeItem(item.id, { name: name.value.trim() || item.id })
    )
    head.append(name)
    const remove = button('danger small', t('Remove'))
    remove.addEventListener('click', () => handlers.removeItem(item.id))
    head.append(remove)

    const row = make('div', 'triple')
    const icon = selectOf(
      ITEM_ICONS.map((entry) => ({ value: entry, label: iconName(entry) })),
      item.icon
    )
    icon.addEventListener('change', () =>
      handlers.changeItem(item.id, { icon: icon.value as ItemIcon })
    )
    const pocket = selectOf(
      POCKETS.map((entry) => ({ value: entry, label: pocketName(entry) })),
      item.pocket
    )
    pocket.addEventListener('change', () =>
      handlers.changeItem(item.id, { pocket: pocket.value as Pocket })
    )
    const effect = selectOf(
      USE_EFFECTS.map((entry) => ({ value: entry, label: effectNameOf(entry) })),
      item.effect
    )
    effect.addEventListener('change', () =>
      handlers.changeItem(item.id, { effect: effect.value as UseEffect })
    )
    row.append(
      field(t('Icon'), icon),
      field(t('Where it lives'), pocket),
      field(t('When used'), effect)
    )

    const start = numberInput(item.start, 0, 99)
    start.addEventListener('change', () =>
      handlers.changeItem(item.id, {
        start: Math.min(99, Math.max(0, Math.round(Number(start.value) || 0)))
      })
    )

    const lines = make('textarea')
    lines.value = item.lines.join('\n')
    lines.spellcheck = false
    lines.placeholder = t('One sentence per line.')
    lines.addEventListener('change', () =>
      handlers.changeItem(item.id, {
        lines: lines.value
          .split('\n')
          .map((line) => line.trim())
          .filter((line) => line.length > 0)
      })
    )

    card.append(
      head,
      row,
      field(t('How many at the start'), start),
      field(t('What it says'), lines)
    )

    // A job in a field, for a world that has one. Every item can carry these:
    // a seed is the only one that also says what it grows into.
    const job = selectOf(
      ITEM_JOBS.map((entry) => ({ value: entry, label: t(ITEM_JOB_NAMES[entry]) })),
      item.job
    )
    job.addEventListener('change', () =>
      handlers.changeItem(item.id, { job: job.value as ItemJob })
    )
    const fieldRow = make('div', 'triple')
    fieldRow.append(field(t('What it does on the farm'), job))
    if (item.job === 'seed') {
      const plants = selectOf(
        [
          { value: '', label: t('Nothing yet') },
          ...project.items
            .filter((other) => other.id !== item.id)
            .map((other) => ({ value: other.id, label: other.name }))
        ],
        item.plants ?? ''
      )
      plants.addEventListener('change', () =>
        handlers.changeItem(item.id, { plants: plants.value || null })
      )
      const days = numberInput(item.days, 1, MAX_SEASON_DAYS)
      days.addEventListener('change', () =>
        handlers.changeItem(item.id, {
          days: Math.min(MAX_SEASON_DAYS, Math.max(1, Math.round(Number(days.value) || 1)))
        })
      )
      fieldRow.append(field(t('It grows into'), plants), field(t('Days to ripen'), days))
      if (!item.plants) {
        card.append(
          make('p', 'muted', t('A seed with nothing to grow into is planted and lost.'))
        )
      }
    } else if (item.job === 'none') {
      const price = numberInput(item.price, 0, 9999)
      price.addEventListener('change', () =>
        handlers.changeItem(item.id, {
          price: Math.min(9999, Math.max(0, Math.round(Number(price.value) || 0)))
        })
      )
      fieldRow.append(field(t('What the market pays'), price))
    }
    card.append(fieldRow)
    body.append(card)
  }

  const add = button('ghost small', t('Add an item'))
  add.disabled = project.items.length >= MAX_ITEMS
  add.addEventListener('click', handlers.addItem)
  body.append(add)

  body.append(make('h3', '', t('The bag')))
  const style = selectOf(
    INVENTORY_STYLES.map((entry) => ({ value: entry, label: bagStyleName(entry) })),
    project.bag.style
  )
  style.addEventListener('change', () =>
    handlers.changeBag({ style: style.value as InventoryStyle })
  )
  const capacity = numberInput(project.bag.capacity, MIN_CAPACITY, MAX_CAPACITY)
  capacity.addEventListener('change', () =>
    handlers.changeBag({
      capacity: Math.min(
        MAX_CAPACITY,
        Math.max(MIN_CAPACITY, Math.round(Number(capacity.value) || MIN_CAPACITY))
      )
    })
  )
  body.append(field(t('How it looks'), style))
  if (moreNumbers) {
    body.append(field(t('How many kinds fit'), capacity))
  }
  body.append(make('p', 'muted', t('Quest items take no space and cannot be dropped.')))
  body.append(numbersToggle(() => buildBag(project, handlers)))

  body.append(make('h3', '', t('Money')))
  const enabled = make('input') as HTMLInputElement
  enabled.type = 'checkbox'
  enabled.checked = project.coins.enabled
  enabled.addEventListener('change', () => handlers.toggleCoins(enabled.checked))
  const enableRow = make('label', 'check')
  enableRow.append(enabled, make('span', '', t('This world uses coins')))
  body.append(enableRow)

  if (project.coins.enabled) {
    body.append(make('p', 'muted', t('Any number of currencies, kept in one purse.')))
    for (const currency of project.coins.currencies) {
      const card = make('div', 'currency-card')
      const row = make('div', 'triple')
      const coinName = textInput(currency.name)
      coinName.addEventListener('change', () =>
        handlers.changeCurrency(currency.id, { name: coinName.value.trim() || currency.id })
      )
      const symbol = textInput(currency.symbol)
      symbol.maxLength = 2
      symbol.addEventListener('change', () =>
        handlers.changeCurrency(currency.id, { symbol: symbol.value.trim() || '\u00a4' })
      )
      const start = numberInput(currency.start, 0, 999999)
      start.addEventListener('change', () =>
        handlers.changeCurrency(currency.id, {
          start: Math.min(999999, Math.max(0, Math.round(Number(start.value) || 0)))
        })
      )
      row.append(
        field(t('Name'), coinName, 'The name of the coin'),
        field(t('Symbol'), symbol),
        field(t('At the start'), start, 'How many coins at the start')
      )
      const remove = button('danger small', t('Remove'))
      remove.addEventListener('click', () => handlers.removeCurrency(currency.id))
      card.append(row, remove)
      body.append(card)
    }
    const addCoin = button('ghost small', t('Add a kind of coin'))
    addCoin.disabled = project.coins.currencies.length >= MAX_CURRENCIES
    addCoin.addEventListener('click', handlers.addCurrency)
    body.append(addCoin)
  }
}

// ---------------------------------- asking an AI -------------------------------

export interface AiHandlers {
  open(id: string): void
}

let chosenAi = DEFAULT_AI

export function buildAiPicker(handlers: AiHandlers): void {
  const body = el('ai-body')
  body.replaceChildren()

  body.append(
    make(
      'p',
      'muted',
      t(
        'The helper opens at the bottom of the window: ask for a line, then copy it back into the box.'
      )
    )
  )

  const list = make('div', 'ai-list')
  for (const site of AI_SITES) {
    const row = button('ai-row', '')
    row.append(make('span', 'ai-name', site.name), make('span', 'ai-note', t(site.note)))
    row.classList.toggle('chosen', site.id === chosenAi)
    row.setAttribute('aria-pressed', String(site.id === chosenAi))
    row.addEventListener('click', () => {
      chosenAi = site.id
      for (const other of list.children) other.classList.toggle('chosen', other === row)
      for (const other of list.children) {
        other.setAttribute('aria-pressed', String(other === row))
      }
    })
    list.append(row)
  }
  body.append(list)

  const actions = make('div', 'row end')
  const cancel = button('ghost', t('Cancel'))
  cancel.addEventListener('click', () => closeDialog('ai-overlay'))
  const open = button('primary', t('Open it'))
  open.addEventListener('click', () => handlers.open(chosenAi))
  actions.append(cancel, open)
  body.append(actions)
}

// ---------------------------------- Quests -----------------------------------

export function questKindName(kind: QuestKind): string {
  return t(QUEST_KINDS[kind].name)
}

export function questTargetName(project: Project, quest: Quest): string {
  const who = (id: string): string => {
    const found =
      here(project).characters.find((character) => character.id === id) ??
      findCharacterAnywhere(project, id)
    if (!found) return t('somebody who is gone')
    return nameOf(project, found)
  }
  if (quest.kind === 'talk' || quest.kind === 'fight') return who(quest.targetId)
  if (quest.kind === 'fetch' || quest.kind === 'find') {
    const item = project.items.find((one) => one.id === quest.itemId)
    const name = item ? item.name : t('a thing that is gone')
    return quest.count > 1 ? `${quest.count} × ${name}` : name
  }
  return `${quest.col}, ${quest.row}`
}

/**
 * The cursor into the line, with what is there already selected: opening the
 * errands is opening the field where one is written.
 */
export function focusQuestLine(): void {
  const line = document.querySelector<HTMLInputElement>('#quest-body .triple input')
  if (!line) return
  line.focus()
  line.select()
}

export interface QuestHandlers {
  create(quest: Quest): void
  remove(id: string): void
  change(id: string, patch: Partial<Quest>): void
  openWizard(): void
  /** Makes the people, the things and the money a line asked for and did not find. */
  makeMissing(what: Array<{ kind: 'character' | 'item' | 'currency'; name: string }>): void
}

function rewardName(project: Project, reward: QuestReward | null): string {
  if (!reward) return ''
  if (reward.itemId) {
    const item = project.items.find((one) => one.id === reward.itemId)
    const name = item ? item.name : reward.itemId
    return reward.count > 1 ? `${reward.count} × ${name}` : name
  }
  if (reward.currencyId) {
    const currency = project.coins.currencies.find((one) => one.id === reward.currencyId)
    const name = currency ? currency.name : reward.currencyId
    return `${reward.count} ${name}`
  }
  return ''
}

/**
 * The line as it was typed. The view is rebuilt whenever the world changes — a
 * person made from the sentence, an errand added — and the words a maker is in
 * the middle of writing must not go with it.
 */
let questLineText = ''

/** The kind the list of errands shows, remembered across the rebuilds. */
let questVerb: QuestKind = 'fetch'

/**
 * The kinds in the order the list offers them: the delivery first, because that
 * is the errand most worlds have, then the rest of the catalogue.
 */
const QUEST_VERB_ORDER: QuestKind[] = ['fetch', 'find', 'talk', 'fight', 'visit']

/** The example the field shows, in the words of the kind chosen. */
function restExample(kind: QuestKind): string {
  switch (kind) {
    case 'fetch':
      return t('3 mushrooms to Nonna -> 10 coins')
    case 'find':
      return t('3 mushrooms -> 10 coins')
    case 'talk':
      return t('Nonna -> 10 coins')
    case 'fight':
      return t('the goblin -> 10 coins')
    default:
      return t('4, 7 -> 10 coins')
  }
}

export function buildQuests(project: Project, handlers: QuestHandlers): void {
  const body = el('quest-body')
  body.replaceChildren()

  body.append(make('h3', '', t('Who asks for what')))
  body.append(
    make(
      'p',
      'muted',
      t(
        'A quest has a giver, an errand and three lines: the offer, the reminder while it is open, and the thanks. The game picks the line.'
      )
    )
  )

  // The kind is a list and the rest is a sentence: nobody has to remember that
  // "find" and "raccogli" are errands, and the two together are the line the
  // parser reads — it says what it could not place instead of guessing, and what
  // the errand it did place would become.
  const verbPick = selectOf(
    QUEST_VERB_ORDER.map((kind) => ({ value: kind, label: t(QUEST_KINDS[kind].verb) })),
    questVerb
  )
  verbPick.id = 'quest-verb'
  verbPick.addEventListener('change', () => {
    questVerb = verbPick.value as QuestKind
    lineInput.placeholder = restExample(questVerb)
    readIt()
    lineInput.focus()
  })
  const lineInput = textInput(questLineText)
  lineInput.id = 'quest-line'
  lineInput.placeholder = restExample(questVerb)
  const preview = make('div', 'quest-preview')
  const makeIt = button('primary small', t('Make it'))

  const sentence = (): string => sentenceOf(questVerb, lineInput.value)

  const readIt = (): void => {
    preview.replaceChildren()
    const typed = sentence()
    if (!typed) {
      preview.append(
        make(
          'p',
          'muted small-text',
          t(
            'Pick the kind, then write the rest: how many, what, and to whom. After -> what the hero walks away with.'
          )
        )
      )
      makeIt.disabled = true
      return
    }
    const read = parseQuestLine(typed, project, freeGiverId(project))
    const built = read.quest
    if (!built) {
      // What the line asked for and the world does not have yet is made here, in
      // one click: a person reads the three complaints once and answers them
      // together, not three times.
      const missing: Array<{ kind: 'character' | 'item' | 'currency'; name: string }> = []
      for (const problem of read.problems) {
        preview.append(make('p', 'error small-text', problem.text))
        if (problem.makes) missing.push(problem.makes)
      }
      if (missing.length) {
        const names = missing.map((one) => one.name)
        const asks = make('div', 'quest-makes')
        asks.append(make('p', 'muted small-text', t('The world is missing {names}.', { names: names.join(', ') })))
        const create = button(
          'ghost small fix',
          missing.length === 1
            ? t('Create “{name}”', { name: names[0] })
            : t('Create all ({n})', { n: missing.length })
        )
        // The view comes back with the line still in it, read again.
        create.addEventListener('click', () => handlers.makeMissing(missing))
        asks.append(create)
        preview.append(asks)
      }
      makeIt.disabled = true
      return
    }
    const giver =
      here(project).characters.find((one) => one.id === built.giverId) ??
      findCharacterAnywhere(project, built.giverId)
    preview.append(
      make(
        'p',
        'small-text',
        `${questKindName(built.kind)} · ${t('Given by')} ${
          giver ? nameOf(project, giver) : t('somebody who is gone')
        } · ${questTargetName(project, built)}${
          built.reward ? ` · ${t('At the end:')} ${rewardName(project, built.reward)}` : ''
        }`
      )
    )
    for (const issue of read.issues) {
      preview.append(
        make(
          'p',
          issue.level === 'error' ? 'error small-text' : 'muted small-text',
          issueText(issue)
        )
      )
    }
    makeIt.disabled =
      project.quests.length >= MAX_QUESTS ||
      read.issues.some((issue) => issue.level === 'error')
  }

  const makeFromLine = (): void => {
    if (makeIt.disabled) return
    const read = parseQuestLine(sentence(), project, freeGiverId(project))
    if (!read.quest) return
    questLineText = ''
    lineInput.value = ''
    handlers.create(read.quest)
  }

  lineInput.addEventListener('input', () => {
    questLineText = lineInput.value
    readIt()
  })
  lineInput.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter') return
    event.preventDefault()
    makeFromLine()
  })
  makeIt.addEventListener('click', makeFromLine)

  const verbField = field(t('An errand'), verbPick)
  verbField.classList.add('narrow')
  const lineRow = make('div', 'triple')
  lineRow.append(verbField, field(t('The rest of the sentence'), lineInput), makeIt)
  body.append(lineRow, preview)
  readIt()

  if (!project.quests.length) {
    body.append(make('p', 'muted', t('No quests yet.')))
  }

  for (const quest of project.quests) {
    const card = make('div', 'quest-card')
    const head = make('div', 'quest-head')
    const name = textInput(quest.name)
    name.addEventListener('change', () =>
      handlers.change(quest.id, { name: name.value.trim() || quest.id })
    )
    head.append(name)
    const remove = button('danger small', t('Remove'))
    remove.addEventListener('click', () => handlers.remove(quest.id))
    head.append(remove)
    card.append(head)

    const giver =
      here(project).characters.find((character) => character.id === quest.giverId) ??
      findCharacterAnywhere(project, quest.giverId)
    const giverLine = make(
      'p',
      'muted',
      `${questKindName(quest.kind)} · ${t('Given by')} ${
        giver ? nameOf(project, giver) : t('somebody who is gone')
      } · ${questTargetName(project, quest)}`
    )
    card.append(giverLine)
    if (quest.reward) {
      card.append(make('p', 'muted', `${t('At the end:')} ${rewardName(project, quest.reward)}`))
    }

    const editLines = (key: 'offer' | 'remind' | 'done', title: string): HTMLElement => {
      const area = make('textarea')
      area.spellcheck = false
      area.value = quest[key].join('\n')
      area.placeholder = t('One sentence per line.')
      area.addEventListener('change', () =>
        handlers.change(quest.id, {
          [key]: area.value
            .split('\n')
            .map((line) => line.trim())
            .filter((line) => line.length > 0)
        } as Partial<Quest>)
      )
      return field(title, area)
    }
    card.append(
      editLines('offer', t('When they ask')),
      editLines('remind', t('While you are at it')),
      editLines('done', t('When you bring it back'))
    )
    body.append(card)
  }

  const nonHeroes = project.places.flatMap((p) => p.characters).filter((c) => c.kind !== 'hero')
  const add = button('ghost small', t('New quest'))
  add.disabled = project.quests.length >= MAX_QUESTS || nonHeroes.length < 1
  add.addEventListener('click', handlers.openWizard)
  body.append(add)
  if (nonHeroes.length < 1) {
    body.append(make('p', 'muted', t('A quest needs someone to give it. Place a character first.')))
  }
}

// ------------------------------ the errand panel -----------------------------
//
// One screen and two answers. The archetypes are the buttons at the top; the
// name, the three lines and the reward are already written, and are read only by
// a maker who wants to change them. What comes out is the same Quest it always
// was: nothing about a saved world changes.

interface QuestDraft {
  kind: QuestKind
  name: string
  giverId: string
  targetId: string
  itemId: string
  count: number
  /** The scene a walk happens in: the one in hand until the maker says otherwise. */
  placeId: string
  col: number
  row: number
  offer: string
  remind: string
  done: string
  /** The fields the maker has written in: their words are never replaced. */
  written: Record<'name' | 'offer' | 'remind' | 'done', boolean>
  reward: string
  rewardCount: number
}

let questDraft: QuestDraft | null = null

function giversOf(project: Project): Array<{ value: string; label: string }> {
  const active = here(project)
  const list = [
    ...active.characters.filter((c) => c.kind !== 'hero'),
    ...project.places
      .filter((p) => p.id !== active.id)
      .flatMap((p) => p.characters.filter((c) => c.kind !== 'hero'))
  ]
  return list.map((character) => {
    const busy = project.quests.some((quest) => quest.giverId === character.id)
    // Somebody in another scene is named with the scene, so that two people with
    // the same name can still be told apart without an id.
    const name = nameOf(project, character)
    const where = project.places.find((p) => p.characters.some((c) => c.id === character.id))
    const inScene = where && where.id !== active.id ? `${name} · ${where.name}` : name
    return {
      value: character.id,
      label: busy ? `${inScene} · ${t('already gives a quest')}` : inScene
    }
  })
}

export function closeQuestWizard(): void {
  questDraft = null
}

/** Who would give the next errand: the first person with none of their own. */
function freeGiverId(project: Project): string {
  const givers = giversOf(project)
  return (
    givers.find((one) => !project.quests.some((quest) => quest.giverId === one.value))?.value ??
    givers[0]?.value ??
    ''
  )
}

/** What the panel would make right now, for the lines and the name as it is typed. */
function draftQuest(draft: QuestDraft): Quest {
  const info = QUEST_KINDS[draft.kind]
  return {
    id: 'draft',
    name: draft.name,
    kind: draft.kind,
    giverId: draft.giverId,
    targetId: info.target === 'character' ? draft.targetId : draft.giverId,
    itemId: info.target === 'item' ? draft.itemId || null : null,
    count: Math.max(1, draft.count),
    placeId: info.target === 'cell' ? draft.placeId : null,
    col: draft.col,
    row: draft.row,
    offer: [],
    remind: [],
    done: [],
    reward: rewardOf(draft),
    chainId: null
  }
}

function rewardOf(draft: QuestDraft): QuestReward | null {
  const [type, id] = draft.reward.split(':')
  if (!id) return null
  if (type === 'item') {
    return { itemId: id, currencyId: null, count: Math.max(1, draft.rewardCount) }
  }
  if (type === 'coin') {
    return { itemId: null, currencyId: id, count: Math.max(1, draft.rewardCount) }
  }
  return null
}

/** Fills in what the maker has not written: the name and the three lines. */
function fillDraft(project: Project, draft: QuestDraft): void {
  const errand = draftQuest(draft)
  const lines = defaultQuestLines(project, errand)
  if (!draft.written.offer) draft.offer = lines.offer.join('\n')
  if (!draft.written.remind) draft.remind = lines.remind.join('\n')
  if (!draft.written.done) draft.done = lines.done.join('\n')
  if (!draft.written.name) draft.name = defaultQuestName(project, errand)
}

/**
 * Opens the panel. `giverId` is who the maker came from: the character on the
 * map, or nobody at all when the button in the Quests view was pressed.
 */
export function openQuestWizard(project: Project, handlers: QuestHandlers, giverId = ''): void {
  const givers = giversOf(project)
  const free = givers.find((one) => !project.quests.some((quest) => quest.giverId === one.value))
  const draft: QuestDraft = {
    // The delivery is the errand most worlds start with, and the one whose two
    // answers cannot be guessed: the thing, and who it is about.
    kind: project.items.length ? 'fetch' : 'talk',
    name: '',
    giverId: giverId || free?.value || givers[0]?.value || '',
    targetId: '',
    itemId: project.items[0]?.id ?? '',
    count: 1,
    placeId: here(project).id,
    col: 0,
    row: 0,
    offer: '',
    remind: '',
    done: '',
    written: { name: false, offer: false, remind: false, done: false },
    reward: '',
    rewardCount: 1
  }
  const others = givers.filter((one) => one.value !== draft.giverId)
  draft.targetId = others[0]?.value ?? ''
  questDraft = draft
  fillDraft(project, draft)
  drawQuestPanel(project, handlers)
  openDialog('quest-wizard-overlay')
}

function drawQuestPanel(project: Project, handlers: QuestHandlers): void {
  const body = el('quest-wizard-body')
  body.replaceChildren()
  const draft = questDraft
  if (!draft) return
  const info = QUEST_KINDS[draft.kind]
  const redraw = (): void => drawQuestPanel(project, handlers)

  // 1. The archetype: one click, and the fields below change with it.
  const kinds = make('div', 'quest-kinds')
  for (const kind of QUEST_KIND_LIST) {
    const chip = button(`small${kind === draft.kind ? ' active' : ''}`, questKindName(kind))
    chip.title = t(QUEST_KINDS[kind].pitch)
    chip.addEventListener('click', () => {
      if (!questDraft) return
      questDraft.kind = kind
      fillDraft(project, questDraft)
      redraw()
    })
    kinds.append(chip)
  }
  body.append(kinds, make('p', 'muted', t(info.pitch)))

  // 2. Who gives it.
  const giver = selectOf(giversOf(project), draft.giverId)
  giver.addEventListener('change', () => {
    if (!questDraft) return
    questDraft.giverId = giver.value
    const others = giversOf(project).filter((one) => one.value !== giver.value)
    if (questDraft.targetId === giver.value) questDraft.targetId = others[0]?.value ?? ''
    fillDraft(project, questDraft)
    redraw()
  })
  body.append(field(t('Who gives it'), giver))

  // 3. What it is about: the second answer, and the last one that is asked for.
  if (info.target === 'item') {
    if (!project.items.length) {
      body.append(make('p', 'muted', t('Create an item in the Bag window first.')))
    } else {
      if (!draft.itemId) draft.itemId = project.items[0].id
      const item = selectOf(
        project.items.map((one) => ({ value: one.id, label: one.name })),
        draft.itemId
      )
      item.addEventListener('change', () => {
        if (!questDraft) return
        questDraft.itemId = item.value
        fillDraft(project, questDraft)
        redraw()
      })
      const count = numberInput(draft.count, 1, 99)
      count.addEventListener('change', () => {
        if (!questDraft) return
        questDraft.count = Math.max(1, Math.round(Number(count.value) || 1))
        fillDraft(project, questDraft)
        redraw()
      })
      body.append(field(t('Which thing'), item), field(t('How many'), count))
    }
  } else if (info.target === 'character') {
    const options = giversOf(project).filter((one) => one.value !== draft.giverId)
    if (!options.length) {
      body.append(make('p', 'muted', t('This needs two characters in the world.')))
    } else {
      if (!options.some((one) => one.value === draft.targetId)) draft.targetId = options[0].value
      const who = selectOf(options, draft.targetId)
      who.addEventListener('change', () => {
        if (!questDraft) return
        questDraft.targetId = who.value
        fillDraft(project, questDraft)
        redraw()
      })
      body.append(field(t('Who it is about'), who))
    }
  } else {
    // A walk happens somewhere: the scene comes first, and the two numbers are
    // cells of that scene, so the same cell of another map completes nothing.
    const placeOptions = project.places.map((one) => ({ value: one.id, label: one.name }))
    const scene = selectOf(placeOptions, draft.placeId)
    scene.addEventListener('change', () => {
      if (!questDraft) return
      questDraft.placeId = scene.value
      const chosen = placeById(project, questDraft.placeId)
      questDraft.col = Math.min(questDraft.col, chosen.map.cols - 1)
      questDraft.row = Math.min(questDraft.row, chosen.map.rows - 1)
      fillDraft(project, questDraft)
      redraw()
    })
    body.append(field(t('Where the walk happens'), scene))
    const where = placeById(project, draft.placeId)
    const col = numberInput(draft.col, 0, where.map.cols - 1)
    const row = numberInput(draft.row, 0, where.map.rows - 1)
    col.addEventListener('change', () => {
      if (!questDraft) return
      questDraft.col = Math.max(0, Math.round(Number(col.value) || 0))
      fillDraft(project, questDraft)
      redraw()
    })
    row.addEventListener('change', () => {
      if (!questDraft) return
      questDraft.row = Math.max(0, Math.round(Number(row.value) || 0))
      fillDraft(project, questDraft)
      redraw()
    })
    body.append(
      make(
        'p',
        'muted',
        t('Destination cell. The scene is {cols} × {rows} cells.', {
          cols: where.map.cols,
          rows: where.map.rows
        })
      ),
      field(t('Column'), col),
      field(t('Row'), row)
    )
  }

  // 4. The name it will have in the journal, already there.
  const name = textInput(draft.name)
  name.addEventListener('input', () => {
    if (!questDraft) return
    questDraft.name = name.value
    questDraft.written.name = true
  })
  body.append(field(t('Name'), name))

  // 5. What they give.
  const rewards = [{ value: '', label: t('Nothing: a thank you') }]
  for (const item of project.items) {
    rewards.push({ value: `item:${item.id}`, label: `${t('Item')}: ${item.name}` })
  }
  if (project.coins.enabled) {
    for (const currency of project.coins.currencies) {
      rewards.push({ value: `coin:${currency.id}`, label: `${t('Coins')}: ${currency.name}` })
    }
  }
  const reward = selectOf(rewards, draft.reward)
  const rewardCount = numberInput(draft.rewardCount, 1, 99)
  reward.addEventListener('change', () => {
    if (!questDraft) return
    questDraft.reward = reward.value
    fillDraft(project, questDraft)
    redraw()
  })
  rewardCount.addEventListener('change', () => {
    if (!questDraft) return
    questDraft.rewardCount = Math.max(1, Math.round(Number(rewardCount.value) || 1))
    fillDraft(project, questDraft)
  })
  body.append(field(t('What they give'), reward), field(t('How many'), rewardCount))

  // 6. What they say: three lines, there before the maker asks for them.
  const stage = (key: 'offer' | 'remind' | 'done', title: string): HTMLElement => {
    const box = make('textarea')
    box.spellcheck = false
    box.value = draft[key]
    box.placeholder = t('One sentence per line.')
    box.addEventListener('input', () => {
      if (!questDraft) return
      questDraft[key] = box.value
      questDraft.written[key] = true
    })
    return field(title, box)
  }
  body.append(
    make(
      'p',
      'muted',
      t('A line for each moment. They are written already; change them if you want.')
    ),
    stage('offer', t('When they ask')),
    stage('remind', t('While you are at it')),
    stage('done', t('When you bring it back'))
  )

  // 7. The two ways out: cancel, or the errand.
  const row = make('div', 'row end')
  const cancel = button('ghost', t('Cancel'))
  cancel.addEventListener('click', () => {
    closeDialog('quest-wizard-overlay')
    closeQuestWizard()
  })
  const finish = button('primary', t('Make the quest'))
  finish.disabled =
    (info.target === 'character' && !draft.targetId) || (info.target === 'item' && !draft.itemId)
  finish.addEventListener('click', () => {
    const made = finishQuest(project, questDraft)
    if (!made) return
    handlers.create(made)
    closeDialog('quest-wizard-overlay')
    closeQuestWizard()
  })
  row.append(cancel, finish)
  body.append(row)
}

function finishQuest(project: Project, draft: QuestDraft | null): Quest | null {
  if (!draft) return null
  const clean = (text: string): string[] =>
    text
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.length > 0)
  const errand = draftQuest(draft)
  return {
    ...errand,
    id: nextQuestId(project),
    name: (draft.name.trim() || defaultQuestName(project, errand)).slice(0, 60),
    offer: clean(draft.offer),
    remind: clean(draft.remind),
    done: clean(draft.done)
  }
}

// ------------------------------- A shelf of one's own ------------------------

/**
 * The window where a shelf of the maker's own is filled: everything the palette
 * can place, one press each, and it stays open while several are picked. A shelf
 * built out of things you have to go and find is a shelf nobody builds.
 *
 * The buildings are not here: they are stamped from a preset rather than placed,
 * and a shelf of stamps would promise a gesture the palette does not have.
 */
export function openGroupPicker(
  project: Project,
  groupId: string,
  handlers: { toggle(item: string): void }
): void {
  const group = project.assetGroups.find((one) => one.id === groupId)
  if (!group) return
  el('shelf-title').textContent = group.name
  el('shelf-note').textContent = t(
    'Press a thing to put it on this shelf, and again to take it off.'
  )

  const body = el('shelf-body')
  const draw = (wanted: string): void => {
    const shelf = project.assetGroups.find((one) => one.id === groupId)
    if (!shelf) return
    body.replaceChildren()
    const filter = make('input', 'asset-find') as HTMLInputElement
    filter.type = 'search'
    filter.id = 'shelf-filter'
    filter.value = wanted
    filter.placeholder = t('Filter the palette')
    filter.setAttribute('aria-label', t('Filter the palette'))
    filter.addEventListener('input', () => draw(filter.value))
    body.append(filter)

    const says = (text: string): boolean => !wanted || text.toLowerCase().includes(wanted.toLowerCase())
    const rowOf = (item: string, label: string): HTMLButtonElement => {
      const row = button(`pick-row${shelf.items.includes(item) ? ' active' : ''}`, label)
      row.dataset.item = item
      row.title = shelf.items.includes(item) ? t('Take it off this shelf') : t('Put it on this shelf')
      row.addEventListener('click', () => {
        handlers.toggle(item)
        draw(wanted)
      })
      return row
    }

    const kinds = Object.keys(CHARACTERS) as CharacterKind[]
    let shown = 0
    for (const category of ASSET_CATEGORIES) {
      const inside = kinds.filter(
        (kind) => KIND_CATEGORY[kind] === category && says(t(CHARACTERS[kind].name))
      )
      if (!inside.length) continue
      body.append(make('h3', 'palette-heading', t(CATEGORY_LABELS[category])))
      for (const kind of inside) {
        body.append(rowOf(kind, t(CHARACTERS[kind].name)))
        shown += 1
      }
    }
    const sheets = project.assets.filter((sheet) => says(sheet.name))
    if (sheets.length) {
      body.append(make('h3', 'palette-heading', t('Imported sprites')))
      for (const sheet of sheets) {
        body.append(rowOf(sheetItem(sheet.id), sheet.name))
        shown += 1
      }
    }
    if (!shown) body.append(make('p', 'muted', t('Nothing matches.')))
    // The field is put back where the hand left it: a filter that loses the
    // cursor on every press is a filter nobody uses twice.
    if (wanted) {
      filter.focus()
      filter.setSelectionRange(wanted.length, wanted.length)
    }
  }
  draw('')
  el('shelf-done').onclick = () => closeDialog('shelf-overlay')
}
