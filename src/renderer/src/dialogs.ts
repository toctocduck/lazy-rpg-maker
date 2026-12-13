// The windows: world and rooms, scenes, rules, quests, items, preferences.
// Plain forms: they read the project and report changes, they draw nothing.

import { LANGUAGE_CHOICES, THEMES, type AppPrefs } from '../../shared/prefs'
import {
  here,
  placeById,
  type Place,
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
  CHARACTERS,
  DIRECTIONS,
  FONT_STYLES,
  MAX_FLAGS,
  MAX_QUESTS,
  MAX_ROOMS,
  ZONE_CARD_SECONDS,
  MENU_STYLES,
  MAX_STEPS,
  QUEST_KINDS,
  QUEST_KIND_LIST,
  PORTALS,
  PORTAL_KINDS,
  SCENE_KINDS,
  STEP_KINDS,
  TEXT_SIZES,
  TEXT_TONES,
  TIME_MODES,
  WATER_RULES,
  checkProject,
  edgeFraction,
  edgeSideOf,
  freeEdgeCell,
  mapBox,
  onBoxBorder,
  oppositeSide,
  sideDirection,
  findPicture,
  nextQuestId,
  openingScene,
  PICTURE_FITS,
  isSolidTile,
  roomAt,
  tileAt,
  type ActorEffect,
  type BoxStyle,
  type CombatKind,
  type CombatSprite,
  type Direction,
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
  type Room,
  type Rules,
  type Scene,
  type SceneKind,
  type SceneStep,
  type SceneStepKind,
  type Style,
  type TextSize,
  type TextTone,
  type TitleConfig,
  type TransitionId,
  type UseEffect,
  voiceName,
  type VoiceRule,
  type WaterRule
} from '../../shared/doc'
import { AI_SITES, DEFAULT_AI } from '../../shared/ai'
import { combatDemo } from './combat-demo'
import { ART_TILE, itemImage, tileImage } from '../../shared/art'
import { DOLL_BODIES, type DollBody } from '../../shared/doll'
import { FINISHES, finishName, type FinishId } from '../../shared/look'
import { drawTextPreview } from '../../shared/render'

/** A cell of the map, the way the map of the rooms talks about it. */
type Cell = { col: number; row: number }
import { englishOf, t } from '../../shared/i18n'
import { KOKORO_VOICES } from '../../shared/voice'
import type { LazyApi, VoiceStatus } from '../../shared/api'
import { aiLink, transitionOptions, transitionName } from './panels'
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
 * A labelled field. The English text also goes on the control, so the helper in
 * the corner and the tests can ask for a field by name whatever language is on
 * screen; the visible label is translated as always.
 */
function field(text: string, control: HTMLElement, key?: string): HTMLLabelElement {
  const wrapper = make('label', 'field')
  // "Name" labels six different things in this window: the third argument names
  // the one this is, so the helper can keep a note for each.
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
    default:
      return kind
  }
}

function characterOptions(project: Project): Array<{ value: string; label: string }> {
  return here(project).characters.map((character) => ({
    value: character.id,
    label: `${character.id} · ${t(CHARACTERS[character.kind].name)}`
  }))
}

// ---------------------------------- world ----------------------------------
//
// The map of the scene comes first and takes the room it needs: this is the view
// where a room is drawn, so the map is the thing you look at and the settings sit
// beside it, not the other way round.

export interface WorldHandlers {
  resizeMap(cols: number, rows: number): void
  setTransition(id: TransitionId): void
  /** A new rectangle of the camera, or one in the default corner when none is given. */
  addRoom(box?: { col: number; row: number; cols: number; rows: number }): void
  changeRoom(id: string, patch: Partial<Room>): void
  removeRoom(id: string): void
}

/** The room the map is pointing at, kept across a rebuild of the view. */
let shownRoomId: string | null = null

/** Picks a room from the outside, after it has been added. */
export function selectRoom(id: string | null): void {
  shownRoomId = id
}

export function buildWorld(project: Project, handlers: WorldHandlers): void {
  const body = el('world-body')
  body.replaceChildren()
  const place = here(project)
  if (!place.rooms.some((room) => room.id === shownRoomId)) shownRoomId = null

  const layout = make('div', 'world-layout')
  const mapPile = make('div', 'world-map')
  const side = make('div', 'world-side')

  mapPile.append(
    mapWithRooms(project, place, handlers),
    make(
      'p',
      'muted small-text',
      t('Drag on the map to draw a room, and click one to change it. A room is where the camera stops.')
    )
  )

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

  // ---- the rooms, one card each
  side.append(make('h3', '', t('Rooms')))
  for (const room of place.rooms) {
    const card = make('div', `room-card${room.id === shownRoomId ? ' selected' : ''}`)
    const head = make('div', 'room-head')
    const name = textInput(room.name)
    name.addEventListener('change', () =>
      handlers.changeRoom(room.id, { name: name.value.trim() || room.id })
    )
    const mark = button('ghost small', t('Show it'))
    mark.addEventListener('click', () => {
      shownRoomId = room.id
      buildWorld(project, handlers)
    })
    head.append(name, mark)
    const coords = make('div', 'quad')
    const numbers: Array<[keyof Room, number, number]> = [
      ['col', 0, place.map.cols - 1],
      ['row', 0, place.map.rows - 1],
      ['cols', 4, place.map.cols],
      ['rows', 4, place.map.rows]
    ]
    for (const [key, min, max] of numbers) {
      const input = numberInput(room[key] as number, min, max)
      input.addEventListener('change', () =>
        handlers.changeRoom(room.id, { [key]: Number(input.value) } as Partial<Room>)
      )
      coords.append(field(t(roomFieldLabel(key)), input))
    }
    const remove = button('danger small', t('Remove'))
    remove.addEventListener('click', () => handlers.removeRoom(room.id))
    card.append(head, coords, remove)
    side.append(card)
  }

  const add = button('ghost small', t('Add a room'))
  add.disabled = place.rooms.length >= MAX_ROOMS
  add.addEventListener('click', () => handlers.addRoom())
  side.append(add)
  if (place.rooms.length >= MAX_ROOMS) {
    side.append(make('p', 'muted small-text', t('A map holds forty rooms.')))
  }

  layout.append(mapPile, side)
  body.append(layout)
}

function roomFieldLabel(key: keyof Room): string {
  if (key === 'col') return t('Column')
  if (key === 'row') return t('Row')
  if (key === 'cols') return t('Width')
  return t('Height')
}

/**
 * The scene drawn whole, with its rooms on it. Dragging draws a new room, a click
 * picks one: this is the view where the rectangles are made, so the map is drawn
 * as large as the window allows and every pixel of it is a cell you can hit.
 */
function mapWithRooms(project: Project, place: Place, handlers: WorldHandlers): HTMLCanvasElement {
  const canvas = make('canvas', 'world-canvas')
  canvas.width = place.map.cols * ART_TILE
  canvas.height = place.map.rows * ART_TILE
  const ctx = canvas.getContext('2d')

  const draw = (drag: { from: Cell; to: Cell } | null): void => {
    if (!ctx) return
    ctx.imageSmoothingEnabled = false
    ctx.clearRect(0, 0, canvas.width, canvas.height)
    for (let row = 0; row < place.map.rows; row++) {
      for (let col = 0; col < place.map.cols; col++) {
        ctx.drawImage(tileImage(tileAt(place.map, col, row), 0), col * ART_TILE, row * ART_TILE)
      }
    }
    for (const room of place.rooms) {
      const chosen = room.id === shownRoomId
      ctx.fillStyle = chosen ? 'rgba(126, 200, 160, 0.22)' : 'rgba(86, 180, 233, 0.12)'
      ctx.fillRect(room.col * ART_TILE, room.row * ART_TILE, room.cols * ART_TILE, room.rows * ART_TILE)
      ctx.strokeStyle = chosen ? '#7ec8a0' : 'rgba(160, 190, 220, 0.7)'
      ctx.lineWidth = chosen ? 3 : 1.5
      ctx.strokeRect(room.col * ART_TILE + 0.5, room.row * ART_TILE + 0.5, room.cols * ART_TILE - 1, room.rows * ART_TILE - 1)
    }
    if (drag) {
      const box = boxOf(drag.from, drag.to)
      ctx.fillStyle = 'rgba(232, 196, 81, 0.18)'
      ctx.fillRect(box.col * ART_TILE, box.row * ART_TILE, box.cols * ART_TILE, box.rows * ART_TILE)
      ctx.strokeStyle = '#e8c451'
      ctx.lineWidth = 2
      ctx.strokeRect(box.col * ART_TILE + 1, box.row * ART_TILE + 1, box.cols * ART_TILE - 2, box.rows * ART_TILE - 2)
    }
  }

  // The canvas is stretched to the box it is given, so a cell is found through the
  // letterboxed picture and not through the element's own rectangle.
  const cellAt = (clientX: number, clientY: number): Cell | null => {
    const rect = canvas.getBoundingClientRect()
    const scale = Math.min(rect.width / canvas.width, rect.height / canvas.height)
    const width = canvas.width * scale
    const height = canvas.height * scale
    const left = rect.left + (rect.width - width) / 2
    const top = rect.top + (rect.height - height) / 2
    const col = Math.floor((clientX - left) / scale / ART_TILE)
    const row = Math.floor((clientY - top) / scale / ART_TILE)
    if (col < 0 || row < 0 || col >= place.map.cols || row >= place.map.rows) return null
    return { col, row }
  }

  let from: Cell | null = null
  let dragging = false

  canvas.addEventListener('pointerdown', (event) => {
    const cell = cellAt(event.clientX, event.clientY)
    if (!cell) return
    from = cell
    dragging = true
    canvas.setPointerCapture(event.pointerId)
    draw({ from: cell, to: cell })
  })
  canvas.addEventListener('pointermove', (event) => {
    if (!dragging || !from) return
    const cell = cellAt(event.clientX, event.clientY)
    if (cell) draw({ from, to: cell })
  })
  canvas.addEventListener('pointerup', (event) => {
    if (!dragging || !from) return
    dragging = false
    const to = cellAt(event.clientX, event.clientY) ?? from
    const box = boxOf(from, to)
    from = null
    draw(null)
    if (box.cols < 4 || box.rows < 4) {
      // A click, not a drag: pick the room under the cursor, if there is one.
      const hit = place.rooms.find(
        (room) =>
          to.col >= room.col && to.col < room.col + room.cols && to.row >= room.row && to.row < room.row + room.rows
      )
      shownRoomId = hit ? hit.id : null
      buildWorld(project, handlers)
      return
    }
    handlers.addRoom(box)
  })
  canvas.addEventListener('pointercancel', () => {
    dragging = false
    from = null
    draw(null)
  })

  draw(null)
  return canvas
}

/** The rectangle two cells describe, the way a drag reads on the map. */
function boxOf(from: Cell, to: Cell): { col: number; row: number; cols: number; rows: number } {
  const col = Math.min(from.col, to.col)
  const row = Math.min(from.row, to.row)
  return {
    col,
    row,
    cols: Math.abs(from.col - to.col) + 1,
    rows: Math.abs(from.row - to.row) + 1
  }
}

// ---------------------------------- scenes ---------------------------------

export interface SceneHandlers {
  addScene(): void
  /** A scene is a story beat or a fight: the kind decides how it is checked. */
  setSceneKind(id: string, kind: SceneKind): void
  /** The "ask an AI" link, next to the lines of a scene. */
  askAi(): void
  removeScene(id: string): void
  renameScene(id: string, name: string): void
  setSceneTransition(id: string, transition: TransitionId | null): void
  /** The song a scene starts, or null to let the one playing play on. */
  setSceneSong(id: string, song: string | null): void
  /** Opens the list of songs for the scene being edited. */
  pickSceneSong(id: string): void
  addStep(sceneId: string): void
  removeStep(sceneId: string, index: number): void
  moveStep(sceneId: string, index: number, delta: number): void
  changeStep(sceneId: string, index: number, step: SceneStep): void
  /** Opens the file picker for a picture: it lands in the scene being edited. */
  importPicture(): void
}

/** Which scene and which step the window is showing. It survives a rebuild. */
let openSceneId: string | null = null
let openStep = 0

/** The step the window is on, for a file that arrives from the picker. */
export function currentStep(): { sceneId: string; step: number } | null {
  return openSceneId ? { sceneId: openSceneId, step: openStep } : null
}

function summary(project: Project, step: SceneStep): string {
  const who = (id: string): string => {
    const character = here(project).characters.find((entry) => entry.id === id)
    return character ? `${id} · ${t(CHARACTERS[character.kind].name)}` : `${id} (?)`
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
    default:
      return ''
  }
}

function stepEditor(
  project: Project,
  scene: Scene,
  index: number,
  step: SceneStep,
  handlers: SceneHandlers
): HTMLElement {
  const box = make('div', 'step-editor')
  const change = (next: SceneStep): void => handlers.changeStep(scene.id, index, next)

  const kind = selectOf(
    STEP_KINDS.map((entry) => ({ value: entry, label: stepName(entry) })),
    step.kind
  )
  kind.addEventListener('change', () => {
    const chosen = kind.value as SceneStepKind
    const fallback: SceneStep = chosen === 'say'
      ? { kind: 'say', speaker: '', lines: [''] }
      : chosen === 'logo'
        ? { kind: 'logo', text: project.name, duration: 1.4 }
      : chosen === 'picture'
        ? { kind: 'picture', pictureId: project.pictures[0]?.id ?? '', fit: 'contain', duration: 2 }

      : chosen === 'face'
        ? { kind: 'face', characterId: here(project).characters[0]?.id ?? '', direction: 'down' }
        : chosen === 'move'
          ? { kind: 'move', characterId: here(project).characters[0]?.id ?? '', col: 0, row: 0, duration: 0.8 }
          : chosen === 'appear' || chosen === 'disappear'
            ? { kind: chosen, characterId: here(project).characters[0]?.id ?? '', effect: 'fade', duration: 0.6 }
            : chosen === 'fade'
              ? { kind: 'fade', colour: 'black', alpha: 1, duration: 0.5 }
              : chosen === 'shake'
                ? { kind: 'shake', strength: 3, duration: 0.4 }
                : chosen === 'look'
                  ? { kind: 'look', col: 0, row: 0, duration: 0.8 }
                  : chosen === 'music'
                    ? { kind: 'music', songId: project.music.songs[0]?.id ?? null }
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
    duration.addEventListener('change', () => change({ ...step, duration: Number(duration.value) }))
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
    // The browser of the assets is this list: it shows what a world has, with
    // the size of each file, and the import button beside it adds another.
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
    duration.addEventListener('change', () => change({ ...step, duration: Number(duration.value) }))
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
    duration.addEventListener('change', () => change({ ...step, duration: Number(duration.value) }))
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
    alpha.addEventListener('change', () => change({ ...step, alpha: Number(alpha.value) / 10 }))
    const duration = numberInput(step.duration, 0.1, 20)
    duration.step = '0.1'
    duration.addEventListener('change', () => change({ ...step, duration: Number(duration.value) }))
    box.append(field(t('Colour'), colour), field(t('How dark'), alpha), field(t('Seconds'), duration))
    return box
  }

  if (step.kind === 'shake') {
    const strength = numberInput(step.strength, 1, 8)
    strength.addEventListener('change', () => change({ ...step, strength: Number(strength.value) }))
    const duration = numberInput(step.duration, 0.1, 20)
    duration.step = '0.1'
    duration.addEventListener('change', () => change({ ...step, duration: Number(duration.value) }))
    box.append(field(t('Strength'), strength), field(t('Seconds'), duration))
    return box
  }

  if (step.kind === 'look') {
    const col = numberInput(step.col, 0, here(project).map.cols - 1)
    const row = numberInput(step.row, 0, here(project).map.rows - 1)
    const duration = numberInput(step.duration, 0.1, 20)
    duration.step = '0.1'
    col.addEventListener('change', () => change({ ...step, col: Number(col.value) }))
    row.addEventListener('change', () => change({ ...step, row: Number(row.value) }))
    duration.addEventListener('change', () => change({ ...step, duration: Number(duration.value) }))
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
      box.append(make('p', 'muted', t('There are no songs yet: the music window makes the first one.')))
    }
    return box
  }

  // Everything left has a character in it.
  if (step.kind !== 'appear' && step.kind !== 'disappear' && step.kind !== 'move' && step.kind !== 'face') {
    return box
  }
  const who = selectOf(characterOptions(project), step.characterId)
  who.addEventListener('change', () => change({ ...step, characterId: who.value }))
  box.append(field(t('Who'), who))

  if (step.kind === 'appear' || step.kind === 'disappear') {
    const effect = selectOf(
      ACTOR_EFFECTS.map((entry) => ({ value: entry, label: t(effectName(entry)) })),
      step.effect
    )
    effect.addEventListener('change', () =>
      change({ ...step, effect: effect.value as ActorEffect })
    )
    const duration = numberInput(step.duration, 0.1, 20)
    duration.step = '0.1'
    duration.addEventListener('change', () => change({ ...step, duration: Number(duration.value) }))
    box.append(field(t('Effect'), effect), field(t('Seconds'), duration))
    return box
  }

  if (step.kind === 'move') {
    const col = numberInput(step.col, 0, here(project).map.cols - 1)
    const row = numberInput(step.row, 0, here(project).map.rows - 1)
    const duration = numberInput(step.duration, 0.1, 20)
    duration.step = '0.1'
    col.addEventListener('change', () => change({ ...step, col: Number(col.value) }))
    row.addEventListener('change', () => change({ ...step, row: Number(row.value) }))
    duration.addEventListener('change', () => change({ ...step, duration: Number(duration.value) }))
    box.append(field(t('Column'), col), field(t('Row'), row), field(t('Seconds'), duration))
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

export function buildScenes(project: Project, handlers: SceneHandlers): void {
  const list = el('scene-list')
  const detail = el('scene-steps')
  list.replaceChildren()
  detail.replaceChildren()

  if (!project.scenes.some((scene) => scene.id === openSceneId)) {
    openSceneId = project.scenes[0]?.id ?? null
    openStep = 0
  }

  for (const scene of project.scenes) {
    const node = button(`scene${scene.id === openSceneId ? ' active' : ''}`, scene.name)
    if (scene.kind === 'battle') node.append(make('span', 'tag', t('Battle')))
    if (scene.kind === 'title') node.append(make('span', 'tag', t('Opening')))
    node.addEventListener('click', () => {
      openSceneId = scene.id
      openStep = 0
      buildScenes(project, handlers)
    })
    list.append(node)
  }

  const add = button('ghost small', t('New scene'))
  add.addEventListener('click', handlers.addScene)
  list.append(add)

  const scene = project.scenes.find((entry) => entry.id === openSceneId)
  if (!scene) {
    detail.append(make('p', 'muted', t('No scenes yet. A scene is a cutscene: steps played in order.')))
    return
  }

  const name = textInput(scene.name)
  name.addEventListener('change', () => handlers.renameScene(scene.id, name.value.trim() || scene.id))

  const transition = selectOf(transitionOptions(), scene.transition ?? '')
  transition.addEventListener('change', () =>
    handlers.setSceneTransition(scene.id, (transition.value || null) as TransitionId | null)
  )

  // The music of the scene, shown as the one line that matters: which song, or
  // that nothing changes. The list itself is a window of its own.
  const tune = project.music.songs.find((song) => song.id === scene.song)
  const song = button(
    'ghost small',
    `${tune ? tune.name : t('The music plays on')} ▾`
  )
  song.dataset.act = 'pick-scene-song'
  song.addEventListener('click', () => handlers.pickSceneSong(scene.id))

  const remove = button('danger small', t('Delete the scene'))
  remove.addEventListener('click', () => handlers.removeScene(scene.id))

  const kind = selectOf(
    SCENE_KINDS.map((entry) => ({ value: entry, label: sceneKindName(entry) })),
    scene.kind
  )
  kind.addEventListener('change', () => handlers.setSceneKind(scene.id, kind.value as SceneKind))

  detail.append(
    field(t('Name'), name, 'The name of the scene'),
    field(t('What kind of scene'), kind),
    field(t('Transition of the scene'), transition),
    field(t('Music of the scene'), song),
    remove
  )
  if (scene.kind === 'battle') {
    detail.append(
      make(
        'p',
        'muted',
        t('A battle scene starts when the hero talks to a foe. Choose it in the character card, under Fight scene.')
      )
    )
  }
  if (scene.kind === 'title') {
    detail.append(
      make(
        'p',
        'muted',
        t('The opening plays before the menu. Only the first one counts.')
      )
    )
  }

  openStep = Math.min(openStep, Math.max(0, scene.steps.length - 1))

  const steps = make('div', 'steps')
  scene.steps.forEach((step, index) => {
    const row = make('div', `step${index === openStep ? ' active' : ''}`)
    const pick = button('step-title', `${index + 1}. ${summary(project, step)}`)
    pick.addEventListener('click', () => {
      openStep = index
      buildScenes(project, handlers)
    })
    const up = button('tiny', '↑')
    up.disabled = index === 0
    up.title = t('Move up')
    up.addEventListener('click', () => handlers.moveStep(scene.id, index, -1))
    const down = button('tiny', '↓')
    down.disabled = index === scene.steps.length - 1
    down.title = t('Move down')
    down.addEventListener('click', () => handlers.moveStep(scene.id, index, 1))
    const cut = button('tiny danger', '×')
    cut.title = t('Remove the step')
    cut.addEventListener('click', () => handlers.removeStep(scene.id, index))
    row.append(pick, up, down, cut)
    steps.append(row)
  })
  detail.append(steps)

  const addStep = button('ghost small add-step', t('Add a step'))
  addStep.disabled = scene.steps.length >= MAX_STEPS
  addStep.addEventListener('click', () => handlers.addStep(scene.id))
  detail.append(addStep)

  const current = scene.steps[openStep]
  if (current) {
    detail.append(
      make('h3', '', t('Step {n}', { n: openStep + 1 })),
      stepEditor(project, scene, openStep, current, handlers)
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

/** Opens a window and remembers what is inside it. */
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
//
// The work is a handful of views of the same game — the scene you paint, the map
// of the story, the music, the rules — and they are all the same size on the
// screen, one at a time, from a single bar. A window that used to be an overlay
// now answers through the same three functions, so every caller stayed as it was.

/** The views: the scene, and the windows that were overlays and are now peers. */
export type ViewId = 'scene' | 'trame' | 'world' | 'scenes' | 'quests' | 'music' | 'rules' | 'bag'

/** The dialog id each view used to have. */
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

/** Which view the window is showing. The scene, unless somebody asked for more. */
export function currentViewId(): ViewId {
  return currentView
}

/**
 * Something to do when a view is left: the music stops playing, a window puts
 * its cursor away. Registered once, by whoever owns the sound.
 */
export function onLeaveView(view: ViewId, hook: () => void): void {
  leaveHooks.set(view, hook)
}

/** Something to do once a view is on screen: the canvas measures itself again. */
export function onEnterView(view: ViewId, hook: () => void): void {
  enterHooks.set(view, hook)
}

/** Shows one view and hides the rest, and moves the bar with it. */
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
  // The canvas was hidden while the view was elsewhere: it has to measure itself
  // again before the next frame, or the grid lands somewhere else.
  enterHooks.get(view)?.()
}

/** Picks which step the window is showing, after adding or moving one. */
export function showStep(index: number): void {
  openStep = Math.max(0, index)
}

/** The scene the window is showing, for the "play this scene" button. */
export function shownScene(): string | null {
  return openSceneId
}

export function resetShownScene(): void {
  openSceneId = null
  openStep = 0
}

/** Only used by the tests to be sure a step is never drawn without its name. */
export function allStepNames(): string[] {
  return STEP_KINDS.map((kind) => stepName(kind))
}

export { transitionName }

// ------------------------------- portal wizard -------------------------------

/** What the wizard is filling in, while it is open. */
let draft: {
  kind: PortalKind
  toCol: number
  toRow: number
  toDirection: Direction
  transition: TransitionId | null
  sceneId: string | null
  placeId: string | null
} | null = null

export interface PortalWizardHandlers {
  create(portal: Omit<Portal, 'id'>): void
  cancel(): void
  /**
   * Builds the inside of a place that is also a way in — a ship's deck — as a
   * scene of its own, and says which scene it is and where the hero lands.
   */
  buildInside?(kind: PortalKind): { placeId: string; col: number; row: number } | null
}

/**
 * The other end of a path: the opposite border of another scene, at the same
 * distance along it, nudged to the nearest cell the hero can stand on.
 */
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

/** The first free cell around a point, so a new portal is not born in a wall. */
function freeCellNear(
  project: Project,
  col: number,
  row: number
): { col: number; row: number } {
  for (let radius = 1; radius <= 8; radius++) {
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        const c = col + dx
        const r = row + dy
        if (c < 0 || r < 0 || c >= here(project).map.cols || r >= here(project).map.rows) continue
        if (c === col && r === row) continue
        if (!isSolidTile(tileAt(here(project).map, c, r))) return { col: c, row: r }
      }
    }
  }
  return { col, row }
}

export function openPortalWizard(
  project: Project,
  start: { col: number; row: number },
  kind: PortalKind,
  handlers: PortalWizardHandlers
): void {
  const free = freeCellNear(project, start.col, start.row)
  draft = {
    kind,
    toCol: free.col,
    toRow: free.row,
    toDirection: 'down',
    transition: null,
    sceneId: null,
    placeId: null
  }
  // A path has its other end by definition: the opposite border of another
  // scene, at the same distance along it. The wizard opens with that already
  // written, so the maker is not asked a question with one answer.
  if (kind === 'edge') {
    const next = project.places.find((place) => place.id !== here(project).id) ?? here(project)
    const dest = edgeTarget(project, start, next)
    draft.placeId = dest.placeId
    draft.toCol = dest.col
    draft.toRow = dest.row
    draft.toDirection = dest.toDirection
  }
  drawer = () => drawPortalWizard(project, start, handlers)
  drawer()
  openDialog('portal-overlay')
}

/** Rebuilt on every change: a wizard with a hidden state is a trap. */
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
      // A path continues into another scene, and the other end is the opposite
      // border, at the same distance along it.
      const next = project.places.find((place) => place.id !== here(project).id) ?? here(project)
      const dest = edgeTarget(project, start, next)
      draft.placeId = dest.placeId
      draft.toCol = dest.col
      draft.toRow = dest.row
      draft.toDirection = dest.toDirection
    }
    redrawWizard()
  })
  body.append(field(t('Kind of way out'), kind))

  // What this kind of way out does, in its own words: a train only carries you,
  // and a ship is a place. The author should not have to remember which is which.
  const definition = PORTALS[draft.kind]
  if (definition.card) {
    body.append(make('p', 'muted', t(definition.card)))
  }
  if (!definition.indoor && draft.kind !== 'edge') {
    body.append(
      make(
        'p',
        'muted',
        t('A means of transport: the player boards, the trip plays, the player arrives.')
      )
    )
  }

  // 2. A path continues into another scene: the other end is the opposite border,
  // at the same distance along it, so the road reads as one road.
  if (draft.kind === 'edge') {
    const from = mapBox(here(project).map)
    if (!onBoxBorder(from, start.col, start.row)) {
      body.append(
        make(
          'p',
          'muted',
          t('A path leaves the picture at the edge of the scene. This cell is inside it.')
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
    const target = selectOf(
      project.places.map((place) => ({ value: place.id, label: place.name })),
      current.id
    )
    target.addEventListener('change', () => {
      if (!draft) return
      const place = project.places.find((entry) => entry.id === target.value)
      if (!place) return
      const dest = edgeTarget(project, start, place)
      draft.placeId = dest.placeId
      draft.toCol = dest.col
      draft.toRow = dest.row
      draft.toDirection = dest.toDirection
      redrawWizard()
    })
    body.append(field(t('Continues into'), target))
    body.append(
      make(
        'p',
        'muted',
        t('It comes out at the opposite border, at the same distance along it, facing back into the scene.')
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

  // 3. Where it comes out: the scene of arrival, and a map to click. A path has
  // no numbers to type: its other end is the opposite border, and it is computed.
  const target = placeById(project, draft.placeId)
  if (draft.kind !== 'edge') {
    const preview = mapPreview(project, target, start, (col, row) => {
      if (!draft) return
      draft.toCol = col
      draft.toRow = row
      redrawWizard()
    })
    body.append(
      make('h3', '', t('Where it comes out')),
      make('p', 'muted', t('Click on the map, or type the numbers below.')),
      preview
    )

    const coords = make('div', 'triple')
    const toCol = numberInput(draft.toCol, 0, target.map.cols - 1)
    const toRow = numberInput(draft.toRow, 0, target.map.rows - 1)
    toCol.addEventListener('change', () => {
      if (draft) draft.toCol = Number(toCol.value)
      redrawWizard()
    })
    toRow.addEventListener('change', () => {
      if (draft) draft.toRow = Number(toRow.value)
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

  // 3b. A way in with an inside: a scene of its own, and if there is none yet the
  // wizard builds the deck for you.
  if (definition.indoor) {
    body.append(make('h3', '', t('The inside')))
    const inside = placeById(project, draft.placeId)
    if (inside && inside.id !== here(project).id) {
      body.append(make('p', 'muted', t('It opens into the scene {name}.', { name: inside.name })))
    } else {
      body.append(
        make('p', 'warning', t('A ship has an inside of its own. This way in opens onto the scene it stands in.'))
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

  // 4. How it looks going there, and what happens on arrival.
  // Which scene: the door of a house opens into the house, and this is where a
  // maker says so. One scene means one choice, so the field only appears when
  // there is something to choose.
  if (project.places.length > 1 && draft.kind !== 'edge') {
    const where = selectOf(
      [
        { value: '', label: t('The scene it stands in') },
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
      // The cell of arrival belongs to the scene of arrival: start from its
      // middle rather than from a coordinate of another map.
      const target = placeById(project, draft.placeId)
      draft.toCol = Math.floor(target.map.cols / 2)
      draft.toRow = Math.floor(target.map.rows / 2)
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

  // 5. What would go wrong, before it goes wrong.
  const problems: string[] = []
  if (isSolidTile(tileAt(target.map, draft.toCol, draft.toRow))) {
    if (draft.kind === 'edge') {
      // The other end of a path is computed, not chosen: a scene whose border is
      // solid all the way is painted wrong, and the maker should hear it without
      // the wizard refusing to make the portal they asked for.
      body.append(
        make(
          'p',
          'muted',
          t('The path arrives on a solid cell. Paint ground there, or the hero ends up inside a wall.')
        )
      )
    } else {
      problems.push(t('That cell is solid. The hero would arrive inside a wall.'))
    }
  }
  if (draft.toCol === start.col && draft.toRow === start.row) {
    problems.push(t('A portal that comes out where it starts goes nowhere.'))
  }
  if (here(project).portals.some((p) => p.col === start.col && p.row === start.row)) {
    problems.push(t('There is already a portal on this cell.'))
  }
  if (definition.indoor && draft.placeId === null) {
    problems.push(t('A ship needs a scene to open into: its inside.'))
  }
  const room = roomAt(project, draft.toCol, draft.toRow, target)
  if (room && !definition.indoor) {
    body.append(make('p', 'muted', t('Arrives in the room: {name}', { name: room.name })))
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
      roomId: roomAt(project, draft.toCol, draft.toRow, target)?.id ?? null,
      placeId: draft.placeId
    })
  })
  row.append(cancel, create)
  body.append(row)
}

/** The whole scene, small enough to click, with both ends marked. */
function mapPreview(
  project: Project,
  place: Place,
  start: { col: number; row: number },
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
  for (const room of here(project).rooms) {
    ctx.strokeStyle = 'rgba(126, 200, 160, 0.8)'
    ctx.lineWidth = 1
    ctx.strokeRect(
      room.col * scale + 0.5,
      room.row * scale + 0.5,
      room.cols * scale - 1,
      room.rows * scale - 1
    )
  }
  const mark = (col: number, row: number, colour: string): void => {
    ctx.fillStyle = colour
    ctx.fillRect(col * scale - 1, row * scale - 1, scale + 2, scale + 2)
    ctx.fillStyle = 'rgba(0,0,0,0.45)'
    ctx.fillRect(col * scale + 1, row * scale + 1, scale - 2, scale - 2)
  }
  mark(start.col, start.row, '#e8c451')
  if (draft) mark(draft.toCol, draft.toRow, '#7ec8a0')
  canvas.addEventListener('click', (event) => {
    const rect = canvas.getBoundingClientRect()
    const col = Math.floor(((event.clientX - rect.left) / rect.width) * here(project).map.cols)
    const row = Math.floor(((event.clientY - rect.top) / rect.height) * here(project).map.rows)
    if (col < 0 || row < 0 || col >= here(project).map.cols || row >= here(project).map.rows) return
    onPick(col, row)
  })
  return canvas
}

// --------------------------------- the rules ---------------------------------

export interface RulesHandlers {
  setRule<K extends keyof Rules>(key: K, value: Rules[K]): void
  setStyle<K extends keyof Style>(key: K, value: Style[K]): void
  /** The combat mechanic of the world, and the scene that comes with it. */
  setCombat(kind: CombatKind): void
  makeBattleScene(kind: CombatKind): void
  /** How the game opens: the menu, and the introduction after a new game. */
  setTitle<K extends keyof TitleConfig>(key: K, value: TitleConfig[K]): void
  makeOpeningScene(): void
  /** Opens the picker for the logo standing in for the typed title. */
  importLogo(): void
  /** The clock, and the journal the player can open. */
  setTime<K extends keyof TimeConfig>(key: K, value: TimeConfig[K]): void
  setJournal(enabled: boolean): void
  /** How the menu of the game looks. */
  setMenu(style: MenuStyle): void
  /** The songs of the world: whether they play, and which one starts. */
  setMusic(enabled: boolean): void
  setDefaultSong(id: string | null): void
  /** Opens the window where the songs are written. */
  openMusic(): void
  /** Opens the list of songs, to hear one before making it the theme. */
  pickDefaultSong(): void
  /** The flags: what the story remembers between one scene and the next. */
  addFlag(): void
  changeFlag(id: string, patch: Partial<Flag>): void
  removeFlag(id: string): void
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

/** One line for each thing the checks found. */
export function issueText(issue: Issue): string {
  switch (issue.key) {
    case 'portal-in-wall':
      return t('Portal {id} lands on solid ground at {col},{row}.', issue.values)
    case 'portal-same-cell':
      return t('Portal {id} lands where it starts.', issue.values)
    case 'portal-twice':
      return t('Two portals share the cell {cell}: {first} and {second}.', issue.values)
    case 'edge-not-on-border':
      return t('The path {id} does not leave from the edge of the scene.', issue.values)
    case 'portal-no-interior':
      return t(
        'The ship {id} opens onto the scene it stands in. A ship has an inside of its own.',
        issue.values
      )
    case 'water-walk':
      return t('The hero can walk on water.')
    case 'zone-twice':
      return t('{second} covers the same cells as {first}, so it never comes up.', issue.values)
    case 'zone-card-no-zones':
      return t('The name of the zone is on, and no zone has been marked on the map.')
    case 'hearts-no-danger':
      return t('Nothing in this world can hurt the hero, so hearts never go down.')
    case 'drown-back-to-start':
      return t('Drowning sends the hero back to the start, wherever they were.')
    case 'scene-unused':
      return t('The scene {name} is not used by any portal.', issue.values)
    case 'combat-no-scene':
      return t('{name} plays in a battle scene, and there is none yet.', issue.values)
    case 'combat-none-with-battle-scene':
      return t('{name} is a battle scene, but this world has no fighting.', issue.values)
    case 'combat-without-hearts':
      return t('{name} needs something that can hurt the hero, but health is off.', issue.values)
    case 'battle-without-fighters':
      return t('The battle scene {name} has no characters in it.', issue.values)
    case 'battle-sprite-missing':
      return t('{name} fights in {scene} and has no combat sprite.', issue.values)
    case 'title-twice':
      return t('{name} is a second opening scene. Only the first one plays.', issue.values)
    case 'quest-no-lines':
      return t('The quest {name} has no dialogue. Write what the giver asks for.', issue.values)
    case 'quest-same-giver':
      return t('{name} gives two quests, but only {other} is offered.', issue.values)
    case 'picture-missing':
      return t('The scene {name} has a picture card with no picture in it.', issue.values)
    case 'title-logo-missing':
      return t('The title uses a logo that is no longer in this world.')
    case 'quest-no-fight':
      return t('The quest {name} asks to beat {target}, who has no battle scene.', issue.values)
    case 'ride-gives':
      return t('{name} can be ridden and also holds an item. The action key mounts, so the item never comes out.', issue.values)
    case 'float-without-water':
      return t('{name} floats, but this world has no water.', issue.values)
    case 'two-in-a-cell':
      return t('{first} and {second} stand in the same cell, {cell}.', issue.values)
    case 'ground-forbidden':
      return issue.values.where === 'water'
        ? t('{name} can only walk on land, and it is standing on water.', issue.values)
        : t('{name} can only walk in the water, and it is standing on dry land.', issue.values)
    case 'still-with-ride':
      return t('{name} never moves, so nobody can ride it anywhere.', issue.values)
    case 'hero-never-moves':
      return t('The hero is set to never move: the player could not take a step.')
    case 'hero-water-clash':
      return issue.values.mode === 'water'
        ? t('The hero can only walk in the water, and the water rule stops anybody from entering it.')
        : t('The hero cannot walk on water, so the rule for water has nothing to work on.')
    case 'hero-hidden':
      return t('The hero is always on the map: a condition on the hero does nothing.')
    case 'flag-unread':
      return t('The flag {name} is never read, so nothing depends on it.', issue.values)
    case 'flag-unwritten':
      return t('The flag {name} is never set, so it keeps its starting value.', issue.values)
    case 'flag-not-number':
      return t('The flag {name} is asked for a number, and it holds yes or no.', issue.values)
    case 'node-unreachable':
      return t('{name} has a node nobody jumps to: {node}.', issue.values)
    case 'quest-nowhere':
      return t('Nothing gives {item}, so the quest {name} cannot be finished.', issue.values)
    default:
      return ''
  }
}

export function sceneKindName(kind: SceneKind): string {
  if (kind === 'battle') return t('A fight')
  if (kind === 'title') return t('Opening')
  return t('A story beat')
}

/**
 * The name of a combat mechanic. The catalogue keeps the English; t() turns it
 * into the language the author is reading.
 */
export function combatName(kind: CombatKind): string {
  return t(COMBAT_SYSTEMS[kind].name)
}

/** The extra art a mechanic asks for, said plainly. */
export function spriteNeedName(sprite: CombatSprite): string {
  if (sprite === 'creature') return t('A battle sheet for each creature')
  if (sprite === 'weapon') return t('A battle sheet for each weapon and each foe')
  if (sprite === 'arena') return t('A battle sheet for the arena pieces')
  return t('No extra art needed')
}

/** The tab bar of the rules window: one panel per group, all of them in the page. */
export type RulesTab =
  | 'water'
  | 'combat'
  | 'opening'
  | 'time'
  | 'menu'
  | 'words'
  | 'music'
  | 'story'
  | 'checks'

/** The tab that is open: a setting may rebuild the window, and it must stay put. */
let activeTab: RulesTab = 'water'

/** Opens the rules on a tab of somebody else's choosing: the map, the helper. */
export function showRulesTab(tab: RulesTab): void {
  activeTab = tab
}

function rulesTabs(body: HTMLElement): Record<RulesTab, HTMLElement> {
  const order: Array<{ id: RulesTab; label: string }> = [
    { id: 'water', label: t('Water') },
    { id: 'combat', label: t('Combat') },
    { id: 'opening', label: t('Opening') },
    { id: 'time', label: t('Time') },
    { id: 'menu', label: t('Menu') },
    { id: 'words', label: t('Text') },
    { id: 'music', label: t('Music') },
    { id: 'story', label: t('Story') },
    { id: 'checks', label: t('Checks') }
  ]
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

/** What a flag holds, in the words of a maker rather than of a programmer. */
function flagKindName(kind: Flag['kind']): string {
  if (kind === 'number') return t('A number')
  if (kind === 'text') return t('A word')
  return t('Yes or no')
}

/** The starting value, typed as the flag it belongs to. */
function startControl(
  flag: Flag,
  onChange: (value: FlagValue) => void
): HTMLElement {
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

/** One flag: what it is called, what it holds, and where it starts. */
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
  // "Name" labels five different things in this window, so the note that
  // explains this one is kept under a name of its own.
  const nameField = field(t('Name'), name, 'Flag name')
  row.append(nameField, field(t('Holds'), kind), field(t('Starts as'), start), cut)
  return row
}

export function buildRules(project: Project, handlers: RulesHandlers): void {
  const body = el('rules-body')
  body.replaceChildren()

  // Too many settings for one scroll: they live in tabs, and every panel stays
  // in the page so a search or a test finds it.
  const panels = rulesTabs(body)
  let panel = panels.water

  panel.append(make('h3', '', t('Water')))
  const water = selectOf(
    WATER_RULES.map((rule) => ({ value: rule, label: waterName(rule) })),
    project.rules.water
  )
  water.addEventListener('change', () =>
    handlers.setRule('water', water.value as WaterRule)
  )
  panel.append(field(t('When the hero walks into water'), water))

  panel = panels.water
  panel.append(make('h3', '', t('Life and coming back')))
  const health = selectOf(
    [
      { value: 'none', label: t('No hearts: pure exploration') },
      { value: 'hearts', label: t('Hearts, and danger') }
    ],
    project.rules.health
  )
  health.addEventListener('change', () =>
    handlers.setRule('health', health.value as HealthRule)
  )
  const hearts = numberInput(project.rules.hearts, 1, 9)
  hearts.addEventListener('change', () => handlers.setRule('hearts', Number(hearts.value)))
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
  // Only ask what does not apply: a number of hearts with no hearts is noise,
  // and a respawn point in a world where nothing can go wrong is a riddle.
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
  if (system.game) {
    // The game it comes from, under the name: a maker who has played it knows
    // what the fight feels like, and a name alone has never said that.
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
    panel.append(make('p', 'muted', t('What it needs from you:')))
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
          t('The fight plays in the scene {name}. Edit it in the Scenes window.', {
            name: battles[0].name
          })
        )
      )
    } else {
      hint.append(
        make('p', 'muted', t('This mechanic plays out in a scene, not on the map.'))
      )
      const makeScene = button('ghost small', t('Make the battle scene'))
      makeScene.addEventListener('click', () => handlers.makeBattleScene(project.combat.kind))
      hint.append(makeScene)
    }
    panel.append(hint)
  } else if (system.family !== 'none') {
    panel.append(make('p', 'muted', t('No battle scene: the fight happens on the map.')))
  }

  panel = panels.opening
  panel.append(make('h3', '', t('How the game opens')))
  const menu = selectOf(
    [
      { value: 'off', label: t('Straight into the world') },
      { value: 'on', label: t('The menu: new game or continue') }
    ],
    project.title.menu ? 'on' : 'off'
  )
  menu.addEventListener('change', () =>
    handlers.setTitle('menu', menu.value === 'on')
  )
  const intro = selectOf(
    [
      { value: '', label: t('Nothing: the game begins') },
      ...project.scenes
        .filter((scene) => scene.kind === 'story')
        .map((scene) => ({ value: scene.id, label: scene.name }))
    ],
    project.title.introSceneId ?? ''
  )
  intro.addEventListener('change', () =>
    handlers.setTitle('introSceneId', intro.value || null)
  )
  // Who the hero is: drawn in the editor, or chosen by the player at the top of
  // a new game. It changes what the first minute of the game looks like, so it
  // lives with the opening.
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
  panel.append(field(t('Hero builder'), maker))
  if (project.rules.playerDoll === 'on') {
    panel.append(
      make(
        'p',
        'muted',
        t('A new game starts with the hero builder. The recipe is kept in the save.')
      )
    )
  }

  // A logo instead of the typed name: the browser of the pictures is here too,
  // and the import button puts a new one straight into the title.
  const logo = selectOf(
    [
      { value: '', label: t('The name, typed') },
      ...project.pictures.map((picture) => ({ value: picture.id, label: picture.name }))
    ],
    project.title.logoPictureId ?? ''
  )
  logo.dataset.field = 'Title logo'
  logo.addEventListener('change', () =>
    handlers.setTitle('logoPictureId', logo.value || null)
  )
  const importLogo = button('ghost small import-picture', t('Import a PNG'))
  importLogo.addEventListener('click', () => handlers.importLogo())
  const logoRow = make('div', 'inline-row')
  logoRow.append(logo, importLogo)
  panel.append(field(t('At the start'), menu, 'The scene the game opens on'))
  panel.append(field(t('After a new game'), intro))
  panel.append(field(t('The title of the menu'), logoRow))

  const opening = openingScene(project)
  if (opening) {
    panel.append(
      make(
        'p',
        'muted',
        t('The opening scene is {name}. Edit it in the Scenes window.', {
          name: opening.name
        })
      )
    )
  } else {
    panel.append(
      make('p', 'muted', t('No opening scene: the game starts directly.'))
    )
    const makeOpening = button('ghost small', t('Make the opening scene'))
    makeOpening.addEventListener('click', () => handlers.makeOpeningScene())
    panel.append(makeOpening)
  }

  panel = panels.time
  panel.append(make('h3', '', t('The hour, and the journal')))
  const time = selectOf(
    TIME_MODES.map((mode) => ({ value: mode, label: timeName(mode) })),
    project.time.mode
  )
  time.addEventListener('change', () => handlers.setTime('mode', time.value as TimeMode))
  panel.append(field(t('How the day goes by'), time))
  if (project.time.mode !== 'off') {
    // The three parts of a day are the same as the handhelds of the era, so the
    // maker says where they are instead of inventing new ones.
    panel.append(
      make(
        'p',
        'muted',
        t('Morning 4:00 to 9:59, day 10:00 to 17:59, night 18:00 to 3:59.')
      )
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
    if (project.time.mode === 'game') {
      const day = numberInput(project.time.daySeconds, 30, 3600)
      day.addEventListener('change', () => handlers.setTime('daySeconds', Number(day.value)))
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
  }
  const journal = selectOf(
    [
      { value: 'on', label: t('Yes: a page with the quests') },
      { value: 'off', label: t('No journal') }
    ],
    project.journal.enabled ? 'on' : 'off'
  )
  journal.addEventListener('change', () => handlers.setJournal(journal.value === 'on'))
  panel.append(field(t('The journal'), journal))
  if (project.journal.enabled) {
    panel.append(
      make('p', 'muted', t('The player opens it with J: done, waiting, behind.'))
    )
  }

  panel = panels.menu
  panel.append(make('h3', '', t('The menu of the game')))
  const menuStyle = selectOf(
    MENU_STYLES.map((style) => ({ value: style, label: menuStyleName(style) })),
    project.menu.style
  )
  menuStyle.addEventListener('change', () => handlers.setMenu(menuStyle.value as MenuStyle))
  panel.append(field(t('How the menu opens'), menuStyle))
  panel.append(
    make(
      'p',
      'muted',
      t('M or Start: bag, journal, save, load.')
    )
  )

  // ---- the name of the zone, on screen
  //
  // It is not a dialogue and not a message: it is the game saying where you are,
  // and it says it in a panel of its own, at the top of the screen.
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
    panel.append(
      make(
        'p',
        'muted',
        t('The zones are drawn with the Zone tool, in the Scene view.')
      )
    )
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
  // Short on purpose: the strip shows the face and the size, and a long line
  // would be cut in the middle of a letter at the largest size.
  if (ink) drawTextPreview(ink, project, t('Hello! How are you?'), 320, 56)
  panel.append(
    strip,
    make(
      'p',
      'muted',
      t('Three of the pixel faces are drawn by the maker; the fourth, Unscii, is public domain. No file to download, and the credit is in the README.')
    )
  )

  // The finish of the picture: a post card over the whole frame, menus included,
  // so it must be chosen looking at the game and not at a list.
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
      t('The finish is applied to every frame the game draws. Eight colours keep the hues and dither the shades between them; four greens turn the picture into a Game Boy screen. Clean draws the picture as it is.')
    )
  )

  // Voices: the system reads the box, shaped by one letter per character. It is
  // a switch, not a download, so it costs the game no memory.
  const voice = selectOf(
    [
      { value: 'off', label: t('Silent: text only') },
      { value: 'on', label: t('Voices: the game reads its lines aloud') }
    ],
    project.rules.voice
  )
  voice.addEventListener('change', () => handlers.setRule('voice', voice.value as VoiceRule))
  panel.append(field(t('Voices in the game'), voice))
  if (project.rules.voice === 'on') {
    panel.append(
      make(
        'p',
        'muted',
        t('Each character speaks with the voice of its letter: M deeper, F lighter, N neutral. The player can turn voices off in the menu of the game.')
      )
    )
  } else {
    panel.append(
      make(
        'p',
        'muted',
        t('Voices come from the system: nothing is downloaded or packed into the game.')
      )
    )
  }

  // Music: four channels of a handheld, written in the music window. A scene can
  // change the song with a step, so this is only where the world's own tune is
  // chosen.
  panel = panels.music
  panel.append(make('h3', '', t('Music')))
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
        'A song is four channels, as many as a handheld had: two pulse, one triangle, one noise. Write it in the music window, then let the world play it, or a scene with a step.'
      )
    )
  )
  if (!project.music.songs.length) {
    panel.append(
      make('p', 'warning', t('This world has no songs yet. The music window makes the first one.'))
    )
  }

  const issues = checkProject(project)
  panel = panels.story
  panel.append(make('h3', '', t('Story')))
  panel.append(
    make(
      'p',
      'muted',
      t(
        'A flag is one thing the game remembers: a door that was opened, a purse that was filled, a name that was learned. Write the questions in the conversation of whoever asks them.'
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
      make('p', 'muted small-text', t('No flags yet. A world without flags remembers nothing.'))
    )
  }

  panel = panels.checks
  panel.append(make('h3', '', t('Checks')))
  if (!issues.length) {
    panel.append(make('p', 'muted', t('No problems found.')))
  } else {
    const list = make('ul', 'issues')
    for (const issue of issues) {
      const item = make('li', issue.level === 'error' ? 'error' : 'info', issueText(issue))
      list.append(item)
    }
    panel.append(list)
  }
}

/** How a clock is kept, in words a maker can choose between. */
export function timeName(mode: TimeMode): string {
  if (mode === 'real') return t('The clock of the machine')
  if (mode === 'game') return t("The game's own clock")
  return t('No clock: always day')
}

/** The two ways the menu of the game can look. */
// ------------------------------- preferences ---------------------------------
// The preferences of the editor itself, not of the game being made: the language
// it speaks and the palette it wears.

export interface PrefsHandlers {
  set<K extends keyof AppPrefs>(key: K, value: AppPrefs[K]): void
  close(): void
}

/** The three answers to "which language": the system, English, Italian. */
function languageName(choice: string): string {
  if (choice === 'en') return t('English')
  if (choice === 'it') return t('Italiano')
  return t('The language of the system')
}

export interface VoiceChoice {
  name: string
  lang: string
}

export function buildPrefs(
  prefs: AppPrefs,
  handlers: PrefsHandlers,
  voices: VoiceChoice[] = []
): void {
  const body = el('prefs-body')
  body.replaceChildren()

  const language = selectOf(
    LANGUAGE_CHOICES.map((choice) => ({ value: choice, label: languageName(choice) })),
    prefs.language
  )
  language.addEventListener('change', () =>
    handlers.set('language', language.value as AppPrefs['language'])
  )

  // The themes go by their own names: Monokai is Monokai everywhere. A small
  // swatch of each shows what it does to the window.
  const theme = selectOf(
    THEMES.map((entry) => ({ value: entry.id, label: entry.name })),
    prefs.theme
  )
  theme.addEventListener('change', () => handlers.set('theme', theme.value as AppPrefs['theme']))
  const swatch = make('div', 'theme-swatch')
  for (const entry of THEMES) {
    const dot = make('span', 'dot')
    dot.style.background = entry.vars['--mint'] ?? '#7ec8a0'
    dot.title = entry.name
    swatch.append(dot)
  }

  const mascot = selectOf(
    [
      { value: 'on', label: t('Show the helper') },
      { value: 'off', label: t('No helper') }
    ],
    prefs.mascot ? 'on' : 'off'
  )
  mascot.addEventListener('change', () => handlers.set('mascot', mascot.value === 'on'))

  const mascotButton = selectOf(
    [
      { value: 'on', label: t('Keep its button in the corner') },
      { value: 'off', label: t('Hide the button too') }
    ],
    prefs.mascotButton ? 'on' : 'off'
  )
  mascotButton.addEventListener('change', () =>
    handlers.set('mascotButton', mascotButton.value === 'on')
  )

  const speak = selectOf(
    [
      { value: 'on', label: t('Read the notes aloud') },
      { value: 'off', label: t('Only when I ask') }
    ],
    prefs.speak ? 'on' : 'off'
  )
  speak.addEventListener('change', () => handlers.set('speak', speak.value === 'on'))

  // The voices are the ones the operating system already has: nothing is
  // downloaded, and a system without an Italian voice simply has none.
  const voice = selectOf(
    [
      { value: '', label: t('The first voice of the system') },
      ...voices.map((entry) => ({ value: entry.name, label: `${entry.name} (${entry.lang})` }))
    ],
    prefs.voice ?? ''
  )
  voice.addEventListener('change', () => handlers.set('voice', voice.value || null))

  // The same three letters the characters use, so the helper can be a woman, a
  // man, or a machine, without a file being downloaded for it.
  const tone = selectOf(
    DOLL_BODIES.map((body) => ({ value: body, label: voiceName(body) })),
    prefs.voiceBody
  )
  tone.dataset.field = 'Its tone'
  tone.addEventListener('change', () => handlers.set('voiceBody', tone.value as DollBody))

  body.append(
    field(t('Language'), language),
    make('p', 'muted', t('Changing the language reopens the window.')),
    field(t('Theme'), theme),
    swatch,
    field(t('The helper in the corner'), mascot),
    field(t('Its button'), mascotButton),
    field(t('Its voice'), voice),
    field(t('Its tone'), tone),
    field(t('Speaking'), speak),
    make('p', 'muted', t('The voices of the system are always there: nothing is downloaded.'))
  )

  // The engine that has to be downloaded: Kokoro, one model, English only. The
  // section is built here and not in a window of its own, because a preference
  // that hides half of its own choices behind a button is a preference nobody
  // finds.
  const bridge = typeof window === 'undefined' ? undefined : window.lazy?.voice
  const engine = selectOf(
    [
      { value: 'system', label: t('The voices of the system') },
      { value: 'kokoro', label: t('Kokoro, on this computer') }
    ],
    prefs.voiceEngine
  )
  engine.addEventListener('change', () =>
    handlers.set('voiceEngine', engine.value as AppPrefs['voiceEngine'])
  )
  body.append(field(t('Voice engine'), engine))

  if (prefs.voiceEngine === 'kokoro') {
    if (!bridge) {
      body.append(make('p', 'muted', t('This window has no voice engine to load.')))
    } else {
      body.append(...kokoroSection(prefs, handlers, bridge))
    }
  }

  body.append(make('p', 'muted', t('The well-known palettes: colours only.')))
}

/** The names the model gives its voices, in the words of the window. */
export function kokoroVoiceName(id: string): string {
  if (id === 'bf_emma') return t('Emma, England')
  if (id === 'bm_george') return t('George, England')
  if (id === 'bf_isabella') return t('Isabella, England')
  if (id === 'bm_lewis') return t('Lewis, England')
  if (id === 'bf_alice') return t('Alice, England')
  if (id === 'bm_fable') return t('Fable, England')
  return id
}

/**
 * The model on the disk, the bar while it arrives, the two voices, and a line to
 * hear. Everything here is local: the window asks the main process, which owns
 * the file and the engine.
 */
function kokoroSection(
  prefs: AppPrefs,
  handlers: PrefsHandlers,
  bridge: NonNullable<LazyApi['voice']>
): HTMLElement[] {
  const nodes: HTMLElement[] = []
  const state = make('p', 'muted', t('Looking for the model...'))
  nodes.push(state)

  const bar = make('progress', 'voice-bar')
  bar.max = 1000
  bar.value = 0
  bar.classList.add('hidden')
  nodes.push(bar)

  const download = button('primary', t('Download the model'))
  const remove = button('ghost', t('Remove the model'))
  const sample = button('ghost', t('Hear a sample'))
  const row = make('div', 'row')
  row.append(download, remove, sample)
  nodes.push(row)

  const say = (status: VoiceStatus): void => {
    const mb = Math.round(status.bytes / (1024 * 1024))
    if (status.ready) state.textContent = t('The model is loaded: {mb} MB on the disk.', { mb })
    else if (status.cached) state.textContent = t('The model is on the disk: {mb} MB, not loaded yet.', { mb })
    else state.textContent = t('The model is not here yet: about 92 MB, downloaded once.')
    download.disabled = status.cached || status.busy
    remove.disabled = !status.cached
    sample.disabled = !status.cached
  }

  void bridge.status().then(say).catch(() => {
    state.textContent = t('The model cannot be reached on this computer.')
  })

  let stop: (() => void) | null = null
  download.addEventListener('click', () => {
    stop?.()
    bar.classList.remove('hidden')
    bar.value = 0
    stop = bridge.listen((progress) => {
      if (progress.status === 'download' && progress.total) {
        bar.value = Math.round((progress.loaded ?? 0) / progress.total * 1000)
        state.textContent = t('Downloading: {percent}%', {
          percent: Math.round(((progress.loaded ?? 0) / progress.total) * 100)
        })
      } else if (progress.status === 'load') {
        state.textContent = t('Loading the model...')
      } else if (progress.status === 'ready') {
        bar.classList.add('hidden')
        void bridge.status().then(say)
      } else if (progress.status === 'error') {
        bar.classList.add('hidden')
        state.textContent = t('The model could not be loaded: {message}', {
          message: progress.message ?? ''
        })
      }
    })
    download.disabled = true
    void bridge.load().then(say).catch(() => {
      download.disabled = false
    })
  })

  remove.addEventListener('click', () => {
    void bridge.remove().then(say)
  })

  sample.addEventListener('click', () => {
    void bridge
      .say({
        text: t('The mill stands past the two oaks, and the well is behind it.'),
        voice: prefs.kokoroVoice,
        language: 'en'
      })
      .then((wav) => {
        if (!wav) return
        void new Audio(`data:audio/wav;base64,${wav}`).play().catch(() => undefined)
      })
  })

  const voiceF = selectOf(
    KOKORO_VOICES.map((id) => ({ value: id, label: kokoroVoiceName(id) })),
    prefs.kokoroVoice
  )
  voiceF.addEventListener('change', () => handlers.set('kokoroVoice', voiceF.value))
  nodes.push(field(t('Voice for F characters'), voiceF))

  const voiceM = selectOf(
    KOKORO_VOICES.map((id) => ({ value: id, label: kokoroVoiceName(id) })),
    prefs.kokoroVoiceM
  )
  voiceM.addEventListener('change', () => handlers.set('kokoroVoiceM', voiceM.value))
  nodes.push(field(t('Voice for M characters'), voiceM))

  nodes.push(
    make(
      'p',
      'muted',
      t('Kokoro reads English. A line in Italian goes back to the voice of the system.')
    ),
    make('p', 'muted', t('Nothing here reaches the exported game, which keeps the voices of the system.'))
  )
  return nodes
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

/** Closes the wizard and forgets what was in it. */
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

/** The name of a pocket, in the language of the maker. */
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

/** A small canvas with an item icon, for the list. */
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

/**
 * Everything the hero can carry, and what it does. A window, not a page of
 * settings: add a thing, say where it lives and what it does, and it is in the
 * game, in the bag and in the export.
 */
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
      handlers.changeItem(item.id, { start: Number(start.value) })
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
    handlers.changeBag({ capacity: Number(capacity.value) })
  )
  body.append(
    field(t('How it looks'), style),
    field(t('How many kinds fit'), capacity),
    make(
      'p',
      'muted',
      t('Quest items take no space and cannot be dropped.')
    )
  )

  body.append(make('h3', '', t('Money')))
  const enabled = make('input') as HTMLInputElement
  enabled.type = 'checkbox'
  enabled.checked = project.coins.enabled
  enabled.addEventListener('change', () => handlers.toggleCoins(enabled.checked))
  const enableRow = make('label', 'check')
  enableRow.append(enabled, make('span', '', t('This world uses coins')))
  body.append(enableRow)

  if (project.coins.enabled) {
    body.append(
      make('p', 'muted', t('Any number of currencies, kept in one purse.'))
    )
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
        handlers.changeCurrency(currency.id, { start: Number(start.value) })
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
  /** Opens that site in the panel at the bottom of the window. */
  open(id: string): void
}

/** The last site chosen: reopening the picker shows what you used last. */
let chosenAi = DEFAULT_AI

/**
 * The list of helpers you can ask about a line of dialogue. It is a dialog and
 * not a menu on purpose: it explains itself the first time you see it.
 */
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

/** The one line that says what an errand wants, for the list and the wizard. */
export function questTargetName(project: Project, quest: Quest): string {
  const who = (id: string): string => {
    const found = here(project).characters.find((character) => character.id === id)
    if (!found) return `${id} (?)`
    return `${id} · ${t(CHARACTERS[found.kind].name)}`
  }
  if (quest.kind === 'talk' || quest.kind === 'fight') return who(quest.targetId)
  if (quest.kind === 'fetch' || quest.kind === 'find') {
    const item = project.items.find((one) => one.id === quest.itemId)
    const name = item ? item.name : `${quest.itemId ?? '?'} (?)`
    return quest.count > 1 ? `${quest.count} × ${name}` : name
  }
  return `${quest.col}, ${quest.row}`
}

export interface QuestHandlers {
  create(quest: Quest): void
  remove(id: string): void
  change(id: string, patch: Partial<Quest>): void
  openWizard(): void
}

/** What a giver hands over at the end, in words. */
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
 * The errands of the world, in one window: who gives them, what they want, the
 * three things they say, and what they hand over at the end. The lines are
 * editable here because they are the quest: everything else is a pointer.
 */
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

    const giver = here(project).characters.find((character) => character.id === quest.giverId)
    const giverLine = make(
      'p',
      'muted',
      `${questKindName(quest.kind)} · ${t('Given by')} ${
        giver ? `${giver.id} · ${t(CHARACTERS[giver.kind].name)}` : quest.giverId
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

  const add = button('ghost small', t('New quest'))
  add.disabled = project.quests.length >= MAX_QUESTS || here(project).characters.length < 2
  add.addEventListener('click', handlers.openWizard)
  body.append(add)
  if (here(project).characters.length < 2) {
    body.append(make('p', 'muted', t('A quest needs someone to give it. Place a character first.')))
  }
}

// ------------------------------- the quest wizard ----------------------------

interface QuestDraft {
  step: number
  name: string
  kind: QuestKind
  giverId: string
  targetId: string
  itemId: string
  count: number
  col: number
  row: number
  offer: string
  remind: string
  done: string
  reward: string
  rewardCount: number
}

let questDraft: QuestDraft | null = null

/**
 * Characters that can hand out an errand: everybody but the hero. Somebody who
 * already gives one says so, because only the first errand of a giver is played.
 */
function giversOf(project: Project): Array<{ value: string; label: string }> {
  return here(project).characters
    .filter((character) => character.kind !== 'hero')
    .map((character) => {
      const busy = project.quests.some((quest) => quest.giverId === character.id)
      const name = `${character.id} · ${t(CHARACTERS[character.kind].name)}`
      return {
        value: character.id,
        label: busy ? `${name} · ${t('already gives a quest')}` : name
      }
    })
}

export function closeQuestWizard(): void {
  questDraft = null
}

/**
 * The guided way to make an errand: what it is and who gives it, what everybody
 * says, and what the hero gets. Three steps, because a form with twenty fields on
 * one page is not a maker, it is a tax form.
 */
export function openQuestWizard(project: Project, handlers: QuestHandlers): void {
  const givers = giversOf(project)
  // Start from somebody who has no errand yet: the first giver of a quest is the
  // only one who is heard.
  const free = givers.find(
    (one) => !project.quests.some((quest) => quest.giverId === one.value)
  )
  const giverId = free?.value ?? givers[0]?.value ?? ''
  const targets = givers.filter((one) => one.value !== giverId)
  questDraft = {
    step: 0,
    name: t('The errand'),
    kind: 'talk',
    giverId,
    targetId: targets[0]?.value ?? '',
    itemId: project.items[0]?.id ?? '',
    count: 1,
    col: 0,
    row: 0,
    offer: '',
    remind: '',
    done: '',
    reward: '',
    rewardCount: 1
  }
  drawQuestWizard(project, handlers)
  openDialog('quest-wizard-overlay')
}

function drawQuestWizard(project: Project, handlers: QuestHandlers): void {
  const body = el('quest-wizard-body')
  body.replaceChildren()
  const draft = questDraft
  if (!draft) return

  body.append(
    make('p', 'muted', t('Step {n} of 3', { n: draft.step + 1 }))
  )

  if (draft.step === 0) {
    const name = textInput(draft.name)
    name.addEventListener('input', () => {
      if (questDraft) questDraft.name = name.value
    })
    const kind = selectOf(
      QUEST_KIND_LIST.map((entry) => ({ value: entry, label: questKindName(entry) })),
      draft.kind
    )
    body.append(field(t('What kind of errand'), kind), make('p', 'muted', t(QUEST_KINDS[draft.kind].pitch)))

    const giver = selectOf(giversOf(project), draft.giverId)
    body.append(field(t('Who gives it'), giver), field(t('Name'), name, 'The name of the quest'))

    const target = make('div')
    body.append(target)
    const drawTarget = (): void => {
      target.replaceChildren()
      const info = QUEST_KINDS[draft.kind]
      if (info.target === 'character') {
        const options = giversOf(project).filter((one) => one.value !== draft.giverId)
        if (!options.length) {
          target.append(make('p', 'muted', t('This needs two characters in the world.')))
          return
        }
        const select = selectOf(options, draft.targetId || options[0].value)
        questDraft!.targetId = select.value
        select.addEventListener('change', () => {
          questDraft!.targetId = select.value
        })
        target.append(field(t('Who it is about'), select))
        return
      }
      if (info.target === 'item') {
        if (!project.items.length) {
          target.append(make('p', 'muted', t('Create an item in the Bag window first.')))
          return
        }
        const select = selectOf(
          project.items.map((item) => ({ value: item.id, label: item.name })),
          draft.itemId || project.items[0].id
        )
        questDraft!.itemId = select.value
        select.addEventListener('change', () => {
          questDraft!.itemId = select.value
        })
        const count = numberInput(draft.count, 1, 99)
        count.addEventListener('change', () => {
          questDraft!.count = Math.max(1, Math.round(Number(count.value)))
        })
        target.append(field(t('Which thing'), select), field(t('How many'), count))
        return
      }
      const col = numberInput(draft.col, 0, here(project).map.cols - 1)
      const row = numberInput(draft.row, 0, here(project).map.rows - 1)
      col.addEventListener('change', () => {
        questDraft!.col = Math.max(0, Math.round(Number(col.value)))
      })
      row.addEventListener('change', () => {
        questDraft!.row = Math.max(0, Math.round(Number(row.value)))
      })
      target.append(
        make('p', 'muted', t('Destination cell. The map is {cols} × {rows} cells.', {
          cols: here(project).map.cols,
          rows: here(project).map.rows
        })),
        field(t('Column'), col),
        field(t('Row'), row)
      )
    }
    drawTarget()

    kind.addEventListener('change', () => {
      if (!questDraft) return
      questDraft.kind = kind.value as QuestKind
      drawQuestWizard(project, handlers)
    })
    giver.addEventListener('change', () => {
      if (!questDraft) return
      questDraft.giverId = giver.value
      const others = giversOf(project).filter((one) => one.value !== giver.value)
      questDraft.targetId = others[0]?.value ?? ''
      drawQuestWizard(project, handlers)
    })
  } else if (draft.step === 1) {
    const area = (title: string, value: string, set: (text: string) => void): HTMLElement => {
      const box = make('textarea')
      box.spellcheck = false
      box.value = value
      box.placeholder = t('One sentence per line.')
      box.addEventListener('input', () => set(box.value))
      return field(title, box)
    }
    body.append(
      make('p', 'muted', t('Three lines, one per stage. Empty is allowed.')),
      area(t('When they ask'), draft.offer, (text) => {
        if (questDraft) questDraft.offer = text
      }),
      area(t('While you are at it'), draft.remind, (text) => {
        if (questDraft) questDraft.remind = text
      }),
      area(t('When you bring it back'), draft.done, (text) => {
        if (questDraft) questDraft.done = text
      })
    )
  } else {
    const options = [{ value: '', label: t('Nothing: a thank you') }]
    for (const item of project.items) {
      options.push({ value: `item:${item.id}`, label: `${t('Item')}: ${item.name}` })
    }
    if (project.coins.enabled) {
      for (const currency of project.coins.currencies) {
        options.push({ value: `coin:${currency.id}`, label: `${t('Coins')}: ${currency.name}` })
      }
    }
    const reward = selectOf(options, draft.reward)
    const count = numberInput(draft.rewardCount, 1, 99)
    reward.addEventListener('change', () => {
      if (questDraft) questDraft.reward = reward.value
    })
    count.addEventListener('change', () => {
      if (questDraft) questDraft.rewardCount = Math.max(1, Math.round(Number(count.value)))
    })
    body.append(
      make('p', 'muted', `${questKindName(draft.kind)} · ${questTargetName(project, {
        id: 'draft',
        name: draft.name,
        kind: draft.kind,
        giverId: draft.giverId,
        chainId: null,
        targetId: draft.targetId,
        itemId: draft.itemId || null,
        count: draft.count,
        col: draft.col,
        row: draft.row,
        offer: [],
        remind: [],
        done: [],
        reward: null
      })}`),
      field(t('What they give'), reward),
      field(t('How many'), count)
    )
  }

  const row = make('div', 'row end')
  const cancel = button('ghost', t('Cancel'))
  cancel.addEventListener('click', () => {
    closeDialog('quest-wizard-overlay')
    closeQuestWizard()
  })
  row.append(cancel)

  if (draft.step > 0) {
    const back = button('ghost', t('Back'))
    back.addEventListener('click', () => {
      if (!questDraft) return
      questDraft.step -= 1
      drawQuestWizard(project, handlers)
    })
    row.append(back)
  }

  if (draft.step < 2) {
    const next = button('primary', t('Next'))
    next.addEventListener('click', () => {
      if (!questDraft) return
      questDraft.step += 1
      drawQuestWizard(project, handlers)
    })
    row.append(next)
  } else {
    const finish = button('primary', t('Make the quest'))
    finish.addEventListener('click', () => {
      const made = finishQuest(project)
      if (!made) return
      handlers.create(made)
      closeDialog('quest-wizard-overlay')
      closeQuestWizard()
    })
    row.append(finish)
  }
  body.append(row)
}

/** Turns the draft into a quest, or null when there is nothing to make. */
function finishQuest(project: Project): Quest | null {
  const draft = questDraft
  if (!draft) return null
  const info = QUEST_KINDS[draft.kind]
  const clean = (text: string): string[] =>
    text
      .split('\n')
      .map((line) => line.trim())
      .filter((line) => line.length > 0)

  let reward: QuestReward | null = null
  const [type, id] = draft.reward.split(':')
  if (id && type === 'item') {
    reward = { itemId: id, currencyId: null, count: draft.rewardCount }
  } else if (id && type === 'coin') {
    reward = { itemId: null, currencyId: id, count: draft.rewardCount }
  }

  return {
    id: nextQuestId(project),
    name: draft.name.trim() || t('The errand'),
    kind: draft.kind,
    giverId: draft.giverId,
    targetId: info.target === 'character' ? draft.targetId : '',
    itemId: info.target === 'item' ? draft.itemId || null : null,
    count: Math.max(1, draft.count),
    col: draft.col,
    row: draft.row,
    chainId: null,
    offer: clean(draft.offer),
    remind: clean(draft.remind),
    done: clean(draft.done),
    reward
  }
}
