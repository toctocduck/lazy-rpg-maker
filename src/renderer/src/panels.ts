// The side panels: the palette and the card that describes the selection. Plain
// DOM, rebuilt when the project or the selection changes.

import {
  here,
  placeById,
  ASSET_CATEGORIES,
  CHARACTERS,
  COMBAT_SYSTEMS,
  DIRECTIONS,
  KIND_CATEGORY,
  CATEGORY_LABELS,
  type AssetGroup,
  type Character,
  type Condition,
  type Sheet,
  MAX_LINES,
  MAX_REGROW,
  MAX_ZONES,
  MOVES_RULES,
  PORTALS,
  PORTAL_KINDS,
  TILES,
  TRANSITIONS,
  findSheet,
  nameOf,
  isAnimated,
  sheetOfItem,
  type CharacterKind,
  type Direction,
  type Gift,
  type Ride,
  RIDE_SPEEDS,
  defaultRide,
  type Portal,
  type PortalKind,
  type Project,
  type TransitionId,
  type MovesRule,
  type Zone,
  ZONE_INKS
} from '../../shared/doc'
import { portalExitDirection, portalGate } from '../../shared/doc'
import { BUILDING_PRESETS } from '../../shared/buildings'
import { ART_TILE, CHARACTER_HEIGHT, characterImage, portalImage, tileImage } from '../../shared/art'
import { shapeFor } from '../../shared/assets'
import { sheetImage, whenSheetImage } from '../../shared/sheets'
import { drawCharacterSprite } from '../../shared/render'
import { gateEditor, type GateWorld } from './conditions'
import { forgetFloat, refreshShelfFloats } from './floats'
import { DRAG_TYPE, encodeDrag, type PaletteDrag } from '../../shared/drag'
import { canWearDoll, type Doll } from '../../shared/doll'
import { t } from '../../shared/i18n'
import { buildDollEditor } from './doll-editor'
import type { Box, Region } from '../../shared/region'
import type { Tool } from './editor'

export interface PanelHandlers {
  pickTile(index: number): void
  pickKind(kind: CharacterKind): void
  pickSheet(sheetId: string): void
  /** Renames a sprite sheet. */
  renameSheet(sheetId: string, name: string): void
  /** Copies a sprite sheet, so one version can be retouched and the other kept. */
  duplicateSheet(sheetId: string): void
  /** Removes a sprite sheet; characters wearing it fall back to the built-in art. */
  removeSheet(sheetId: string): void
  /** A shelf of the maker's own, empty, named by the program until it is renamed. */
  addGroup(): void
  renameGroup(id: string, name: string): void
  removeGroup(id: string): void
  /** The window where the things a shelf holds are picked, one press each. */
  editGroup(id: string): void
  pickPortal(kind: PortalKind): void
  /** Arms the stamp tool with this building: the next map click is its door. */
  pickBuilding(presetId: string): void
  setTool(tool: Tool): void
  /** What this one is called, when the drawing's name is not the answer. */
  setName(id: string, name: string): void
  setLines(id: string, text: string): void
  setFacing(id: string, direction: Direction): void
  setCharacterSheet(id: string, sheetId: string | null): void
  /** The recipe of a person, or null for the drawing that comes with the app. */
  setDoll(id: string, doll: Doll | null): void
  /** The sheet used when this character fights, when the mechanic wants art. */
  setCombatSheet(id: string, sheetId: string | null): void
  /** The battle scene a foe starts when the hero talks to it. */
  setBattleScene(id: string, sceneId: string | null): void
  setFaceScene(id: string, sceneId: string | null): void
  /** Writes a cutscene with a fight against this one, as its meeting. */
  makeFight(id: string): void
  setFighter(id: string, value: boolean): void
  removeSelected(): void
  /** Keeps a copy of the rectangle the Select tool has marked. */
  copySelection(): void
  /** Puts the copy down with its corner on the marked cell. */
  pasteSelection(): void
  /** Empties the rectangle: grass, and nobody standing on it. */
  clearSelection(): void
  /** What a chest, a crate or a gem gives the first time it is opened. */
  setGives(id: string, gives: Gift | null): void
  /** The hours a gift takes to come back: zero for a thing that gives once. */
  setRegrow(id: string, hours: number): void
  /** What the hero can climb on, or null for a character that carries nothing. */
  setRide(id: string, ride: Ride | null): void
  /** Where this one may walk: on land, in the water, wherever, or not at all. */
  setMoves(id: string, moves: MovesRule): void
  /** The area this one walks about in, or null for one that stays where it is. */
  setWalkZone(id: string, zoneId: string | null): void
  /** When this one is on the map at all: an empty gate is always. */
  setVisibleIf(id: string, condition: Condition): void
  removePortal(id: string): void
  changePortal(id: string, patch: Partial<Portal>): void
  openScenes(): void
  newWorld(): void
  starterWorld(): void
  /** The "ask an AI" link, next to the lines a character says. */
  askAi(): void
  /** Opens the window where a character's conversation is written. */
  openTalk(id: string): void
  /** Opens the four steps on a character, or on the list when there is none. */
  openSteps(id: string | null): void
  /** Another character like this one, next to it, with a copy of its talk. */
  duplicateCharacter(id: string): void
  /** Somebody new, beside the hero: the id of the one that is now in hand. */
  createCharacter(kind: CharacterKind): string | null
  /** Puts the hand on a character, from a list instead of the map. */
  pickCharacter(id: string): void
  /** Moves a character to the first free cell beside the hero. */
  placeNextToHero(id: string): void
  /** The area in hand, from the list: null goes back to the list. */
  pickZone(id: string | null): void
  renameZone(id: string, name: string): void
  setZoneInk(id: string, ink: number): void
  removeZone(id: string): void
}

/**
 * What a gate may ask about, from the project: the flags, the errands and the
 * things a bag can hold. One function, because a prop, a door and an answer must
 * offer the same three questions.
 */
export function gateWorld(project: Project): GateWorld {
  return { flags: project.flags, quests: project.quests, items: project.items }
}

function smallCanvas(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  return canvas
}

function button(className: string, label: string, title?: string): HTMLButtonElement {
  const node = document.createElement('button')
  node.className = className
  node.type = 'button'
  node.textContent = label
  if (title) node.title = title
  return node
}

/**
 * Makes a button of the palette something that can be carried to the map: the
 * press that picks it stays the ordinary way, and the drag is the same thing in
 * one gesture.
 */
function carry(node: HTMLElement, item: PaletteDrag): void {
  node.draggable = true
  node.addEventListener('dragstart', (event) => {
    const transfer = (event as DragEvent).dataTransfer
    if (!transfer) return
    transfer.effectAllowed = 'copy'
    transfer.setData(DRAG_TYPE, encodeDrag(item))
  })
}

/** A select with a first "nothing chosen" entry. */
function select(
  options: Array<{ value: string; label: string }>,
  value: string
): HTMLSelectElement {
  const node = document.createElement('select')
  for (const option of options) {
    const entry = document.createElement('option')
    entry.value = option.value
    entry.textContent = option.label
    node.append(entry)
  }
  node.value = value
  return node
}

function numberField(value: number, min: number, max: number): HTMLInputElement {
  const node = document.createElement('input')
  node.type = 'number'
  node.min = String(min)
  node.max = String(max)
  node.value = String(Math.round(value))
  return node
}

// ---------------------------------- palette ----------------------------------

/** The grounds, four to a row, each one drawn from its own tile image. */
export function buildTiles(container: HTMLElement, handlers: PanelHandlers): void {
  container.replaceChildren()
  TILES.forEach((definition, index) => {
    const node = button('tile', '', t(definition.name))
    node.dataset.index = String(index)
    // A ground that blocks the way says so on its own button: a wall is a
    // ground you paint, and painting one over a door is a thing people do.
    if (definition.solid) {
      node.classList.add('solid')
      node.title = t('{name} — blocks the way', { name: t(definition.name) })
    }
    node.setAttribute('aria-label', t(definition.name))

    const canvas = smallCanvas(ART_TILE, ART_TILE)
    canvas.getContext('2d')?.drawImage(tileImage(index), 0, 0)
    node.append(canvas)

    node.addEventListener('click', () => handlers.pickTile(index))
    carry(node, { what: 'tile', value: index })
    container.append(node)
  })
}

function paletteHeading(text: string): HTMLHeadingElement {
  const heading = document.createElement('h3')
  heading.className = 'palette-heading'
  heading.textContent = text
  return heading
}

/**
 * The heading of a shelf the maker built: its name, the way to say what it holds,
 * and the way to be rid of it. The heading is made once and filled again on every
 * rebuild: the pin that takes the shelf out of the column sits in it, and a heading
 * rebuilt from zero would lose it under the hand. The name is a button, so renaming
 * is a press and not a dialog: what is one word long is not worth a window.
 */
function fillShelfHead(head: HTMLElement, group: AssetGroup, handlers: PanelHandlers): void {
  let name = head.querySelector<HTMLButtonElement>('.shelf-name')
  if (!name) {
    name = button('shelf-name', group.name)
    name.title = t('Rename this shelf')
    name.addEventListener('click', () => renameShelf(head, group, handlers))
    const add = button('tiny', '+')
    add.title = t('Say what this shelf holds')
    add.addEventListener('click', () => handlers.editGroup(group.id))
    const cut = button('tiny danger', '×')
    cut.title = t('Delete the shelf: the things in it stay where they were')
    cut.addEventListener('click', () => handlers.removeGroup(group.id))
    head.append(name, add, cut)
  } else {
    name.textContent = group.name
  }
}

/** Puts a field where the name was, for as long as it takes to write another. */
function renameShelf(heading: HTMLElement, group: AssetGroup, handlers: PanelHandlers): void {
  const field = document.createElement('input')
  field.className = 'shelf-rename'
  field.value = group.name
  field.maxLength = 24
  field.setAttribute('aria-label', t('Rename this shelf'))
  const name = heading.querySelector<HTMLButtonElement>('.shelf-name')
  if (!name) return
  name.replaceWith(field)
  field.focus()
  field.select()
  let done = false
  const settle = (write: boolean): void => {
    if (done) return
    done = true
    const next = field.value.trim()
    // A name that says nothing is not a name: the shelf keeps the one it had, and
    // the heading is put back as it was rather than left with a field in it.
    if (write && next && next !== group.name) {
      handlers.renameGroup(group.id, next)
      return
    }
    field.replaceWith(name)
  }
  field.addEventListener('keydown', (event) => {
    if (event.key === 'Enter') settle(true)
    if (event.key === 'Escape') settle(false)
  })
  field.addEventListener('blur', () => settle(true))
}

/** One imported sheet, drawn from its own picture: the palette and the card share it. */
function sheetButton(sheet: Sheet, handlers: PanelHandlers): HTMLButtonElement {
  const node = button('character sheet', '', sheet.name)
  node.dataset.sheet = sheet.id
  node.setAttribute('aria-label', sheet.name)

  const canvas = smallCanvas(ART_TILE, CHARACTER_HEIGHT)
  const ctx = canvas.getContext('2d')
  const shape = shapeFor(sheet.kind)
  const paint = (image: HTMLImageElement): void => {
    if (!ctx) return
    ctx.imageSmoothingEnabled = false
    ctx.drawImage(image, 0, 0, shape.cellWidth, shape.cellHeight, 0, 0, ART_TILE, CHARACTER_HEIGHT)
  }
  const image = sheetImage(sheet.id, sheet.png)
  if (image) paint(image)
  // A sheet imported a moment ago has no picture yet: its button fills itself in
  // when the PNG arrives, instead of staying an empty square until the next rebuild.
  else whenSheetImage(sheet.id, sheet.png, paint)
  node.append(canvas)

  node.addEventListener('click', () => handlers.pickSheet(sheet.id))
  carry(node, { what: 'sheet', value: sheet.id })
  return node
}

/** One button of the palette: a thing you can put on the map, drawn as it is. */
function characterButton(kind: CharacterKind, handlers: PanelHandlers): HTMLButtonElement {
  const node = button('character', '', t(CHARACTERS[kind].name))
  node.dataset.kind = kind
  node.setAttribute('aria-label', t(CHARACTERS[kind].name))

  const canvas = smallCanvas(ART_TILE, CHARACTER_HEIGHT)
  canvas.getContext('2d')?.drawImage(characterImage(kind, 'down', 0), 0, 0)
  node.append(canvas)

  node.addEventListener('click', () => handlers.pickKind(kind))
  carry(node, { what: 'kind', value: kind })
  return node
}

/**
 * The last few things the maker put down. A square needs twenty trees, and
 * hunting for the tree button in the shelves every time is the slow way round.
 */
export function buildRecent(
  container: HTMLElement,
  recent: CharacterKind[],
  handlers: PanelHandlers
): void {
  container.replaceChildren()
  container.classList.toggle('hidden', recent.length === 0)
  if (!recent.length) return
  container.append(paletteHeading(t('Last used')))
  for (const kind of recent) container.append(characterButton(kind, handlers))
}

/**
 * The things you can put on the map, grouped by what they are: people, furniture,
 * vehicles, and at the bottom the buildings, which are stamped rather than
 * placed. Three to a row, each one drawn from its own art.
 *
 * The shelves the maker built come first, because they were built to be reached
 * for. An empty one is still drawn: it is a place waiting for things, and a shelf
 * that vanishes when it is empty cannot be filled.
 */
interface ShelfParts {
  root: HTMLElement
  head: HTMLElement
  body: HTMLElement
}

/**
 * The shelf of a kind of thing, found wherever it is — in the column, or floating
 * in front of the map — and made once if it does not exist yet. A shelf taken out
 * must survive the redraw of its contents, so the element is reused, never rebuilt.
 */
function ensureShelf(container: HTMLElement, id: string): ShelfParts {
  for (const root of document.querySelectorAll<HTMLElement>('.shelf')) {
    if (root.dataset.shelf !== id) continue
    const head = root.querySelector<HTMLElement>(':scope > .shelf-head')
    const body = root.querySelector<HTMLElement>(':scope > .shelf-body')
    if (head && body) return { root, head, body }
  }
  const root = document.createElement('div')
  root.className = 'shelf'
  root.dataset.shelf = id
  const head = document.createElement('h3')
  head.className = 'palette-heading shelf-head'
  const title = document.createElement('span')
  title.className = 'shelf-title'
  head.append(title)
  const body = document.createElement('div')
  body.className = 'shelf-body characters'
  root.append(head, body)
  container.append(root)
  return { root, head, body }
}

/** Puts the shelf back in line with the others, unless it is out in front. */
function lineUp(shelf: ShelfParts): void {
  if (!shelf.root.classList.contains('floating') && shelf.root.parentElement) {
    shelf.root.parentElement.append(shelf.root)
  }
}

function shelfTitle(shelf: ShelfParts, text: string): void {
  const title = shelf.head.querySelector('.shelf-title')
  if (title) title.textContent = text
}

export function buildCharacters(
  container: HTMLElement,
  project: Project,
  handlers: PanelHandlers,
  filter = ''
): void {
  const kinds = Object.keys(CHARACTERS) as CharacterKind[]
  // A word, and the shelves keep what matches it: with fifty things to place,
  // reading four shelves to find the dog is the slow way round.
  const wanted = filter.trim().toLowerCase()
  const shown = (kind: CharacterKind): boolean =>
    !wanted ||
    t(CHARACTERS[kind].name).toLowerCase().includes(wanted) ||
    kind.includes(wanted)
  const sheetShown = (kindName: string): boolean => {
    const sheet = findSheet(project, kindName)
    return !!sheet && (!wanted || sheet.name.toLowerCase().includes(wanted))
  }

  // A note left by a filter that has since been cleared is not a thing anymore.
  for (const child of [...container.children]) {
    if (child instanceof HTMLElement && child.classList.contains('muted')) child.remove()
  }

  const seen = new Set<string>()
  let anyContent = false

  for (const group of project.assetGroups) {
    const shelf = ensureShelf(container, `shelf:group:${group.id}`)
    seen.add(shelf.root.dataset.shelf ?? '')
    fillShelfHead(shelf.head, group, handlers)
    lineUp(shelf)
    const body = shelf.body
    body.replaceChildren()
    const inside = group.items.filter((item) => {
      const sheetId = sheetOfItem(item)
      return sheetId === null ? shown(item as CharacterKind) : sheetShown(sheetId)
    })
    if (!inside.length) {
      note(body, wanted ? t('Nothing in this shelf matches.') : t('Empty: press + to say what it holds.'))
      continue
    }
    anyContent = true
    for (const item of inside) {
      const sheetId = sheetOfItem(item)
      const sheet = sheetId === null ? null : findSheet(project, sheetId)
      body.append(sheet ? sheetButton(sheet, handlers) : characterButton(item as CharacterKind, handlers))
    }
  }

  for (const category of ASSET_CATEGORIES) {
    const inShelf = kinds.filter((k) => KIND_CATEGORY[k] === category && shown(k))
    if (!inShelf.length) continue
    const shelf = ensureShelf(container, `shelf:cat:${category}`)
    seen.add(shelf.root.dataset.shelf ?? '')
    shelfTitle(shelf, t(CATEGORY_LABELS[category]))
    lineUp(shelf)
    const body = shelf.body
    body.replaceChildren()
    for (const kind of inShelf) body.append(characterButton(kind, handlers))
    anyContent = true
  }

  const buildings = BUILDING_PRESETS.filter(
    (preset) => !wanted || t(preset.name).toLowerCase().includes(wanted) || preset.id.includes(wanted)
  )
  if (buildings.length) {
    const shelf = ensureShelf(container, 'shelf:buildings')
    seen.add('shelf:buildings')
    shelfTitle(shelf, t('Buildings'))
    lineUp(shelf)
    const body = shelf.body
    body.replaceChildren()
    for (const preset of buildings) {
      const node = button('character building', '', t(preset.name))
      node.dataset.building = preset.id
      node.setAttribute('aria-label', t(preset.name))
      node.title = t('Click the map where the door goes: the building grows upward from it.')

      // The preview is the preset's own paint on a throwaway map, so the picture
      // in the palette is exactly what lands on the map.
      const scale = 3
      const map = {
        cols: preset.cols,
        rows: preset.rows,
        ground: new Array<number>(preset.cols * preset.rows).fill(0)
      }
      preset.paint(map, 0, 0)
      const canvas = smallCanvas(preset.cols * scale, preset.rows * scale)
      const ctx = canvas.getContext('2d')
      if (ctx) {
        ctx.imageSmoothingEnabled = false
        for (let r = 0; r < preset.rows; r += 1) {
          for (let c = 0; c < preset.cols; c += 1) {
            ctx.drawImage(tileImage(map.ground[r * preset.cols + c]), c * scale, r * scale, scale, scale)
          }
        }
      }
      node.append(canvas)

      node.addEventListener('click', () => handlers.pickBuilding(preset.id))
      carry(node, { what: 'building', value: preset.id })
      body.append(node)
    }
    anyContent = true
  }

  if (wanted && !anyContent) note(container, t('Nothing matches.'))

  // A shelf of a group that is gone leaves with it; a floating one goes through
  // the floats, so its pin and its remembered spot go too. The shelves of the
  // program (categories, buildings) are rebuilt every time, so they stay.
  for (const root of [...document.querySelectorAll<HTMLElement>('.shelf[data-shelf]')]) {
    const id = root.dataset.shelf ?? ''
    if (seen.has(id) || !id.startsWith('shelf:group:')) continue
    if (root.classList.contains('floating')) forgetFloat(root)
    else root.remove()
  }
  refreshShelfFloats(container)
}

/** The sprite sheets the world carries, a row of faces you can place. */
export function buildSheets(
  container: HTMLElement,
  project: Project,
  picked: string | null,
  handlers: PanelHandlers
): void {
  container.replaceChildren()
  for (const sheet of project.assets) container.append(sheetButton(sheet, handlers))
  const importButton = button('ghost small wide', t('Import a sprite…'))
  importButton.id = 'import-sprite'
  importButton.addEventListener('click', () => {
    const input = document.getElementById('sprite-file') as HTMLInputElement | null
    input?.click()
  })
  container.append(importButton)
  markSheets(container, picked)
}

/** The ways out of a place, one button each, drawn from their own art. */
export function buildPortals(container: HTMLElement, handlers: PanelHandlers): void {
  container.replaceChildren()
  for (const kind of PORTAL_KINDS) {
    const node = button('portal', '', t(PORTALS[kind].name))
    node.dataset.portal = kind
    node.setAttribute('aria-label', t(PORTALS[kind].name))

    const canvas = smallCanvas(ART_TILE, ART_TILE)
    canvas.getContext('2d')?.drawImage(portalImage(kind, 0), 0, 0)
    node.append(canvas)

    node.addEventListener('click', () => handlers.pickPortal(kind))
    container.append(node)
  }
}

/** Shows which ground and which tool are active. */
export function markTiles(container: HTMLElement, picked: number, tool: Tool): void {
  const painting = tool === 'brush' || tool === 'fill'
  for (const node of container.querySelectorAll<HTMLButtonElement>('.tile')) {
    const index = Number(node.dataset.index)
    node.classList.toggle('active', painting && index === picked)
  }
}

/** Shows which character is going to be placed. */
export function markCharacters(container: HTMLElement, kind: CharacterKind, tool: Tool): void {
  for (const node of container.querySelectorAll<HTMLButtonElement>('.character[data-kind]')) {
    node.classList.toggle('active', tool === 'character' && node.dataset.kind === kind)
  }
}

/** Shows which building the stamp tool is going to put down. */
export function markBuildings(container: HTMLElement, presetId: string | null, tool: Tool): void {
  for (const node of container.querySelectorAll<HTMLButtonElement>('.building')) {
    node.classList.toggle('active', tool === 'stamp' && node.dataset.building === presetId)
  }
}

export function markSheets(container: HTMLElement, picked: string | null): void {
  for (const node of container.querySelectorAll<HTMLButtonElement>('.sheet')) {
    node.classList.toggle('active', node.dataset.sheet === picked)
  }
}

export function markPortals(container: HTMLElement, kind: PortalKind, tool: Tool): void {
  for (const node of container.querySelectorAll<HTMLButtonElement>('.portal')) {
    node.classList.toggle('active', tool === 'portal' && node.dataset.portal === kind)
  }
}

/** Shows which tool is active. */
export function markTools(container: HTMLElement, tool: Tool): void {
  for (const node of container.querySelectorAll<HTMLButtonElement>('.tool')) {
    node.classList.toggle('active', node.dataset.tool === tool)
  }
}

// ----------------------------------- cards -----------------------------------

function spriteFor(
  project: Project,
  kind: CharacterKind,
  sheetId: string | null,
  doll: Doll | null = null
): HTMLCanvasElement {
  const canvas = smallCanvas(ART_TILE, CHARACTER_HEIGHT)
  const ctx = canvas.getContext('2d')
  if (!ctx) return canvas
  const fake = {
    id: '',
    kind,
    x: 0,
    y: 0,
    lines: [],
    conversationId: null,
    direction: 'down' as Direction,
    sheetId,
    gives: null,
    regrow: 0,
    battleSceneId: null,
    faceSceneId: null,
    fighter: false,
    combatSheetId: null,
    doll,
    voice: null,
    ride: null,
    moves: 'both' as const,
    visibleIf: { mode: 'all' as const, tests: [] }
  }
  drawCharacterSprite(ctx, project, fake, {
    direction: 'down',
    step: 0,
    x: ART_TILE / 2,
    y: CHARACTER_HEIGHT
  })
  return canvas
}

/** The face of one character, for a list that has no room for a whole card. */
export function characterFace(project: Project, character: Character): HTMLCanvasElement {
  return spriteFor(project, character.kind, character.sheetId, character.doll)
}

function heading(container: HTMLElement, canvas: HTMLCanvasElement, text: string): void {
  const h3 = document.createElement('h3')
  h3.append(canvas)
  const span = document.createElement('span')
  span.textContent = text
  h3.append(span)
  container.append(h3)
}

function note(container: HTMLElement, text: string): void {
  const node = document.createElement('p')
  node.className = 'muted'
  node.textContent = text
  container.append(node)
}

function label(text: string, control: HTMLElement): HTMLLabelElement {
  const wrapper = document.createElement('label')
  wrapper.className = 'field'
  const span = document.createElement('span')
  span.textContent = text
  wrapper.append(span, control)
  return wrapper
}

export function transitionOptions(): Array<{ value: string; label: string }> {
  return [
    { value: '', label: t('World default') },
    ...TRANSITIONS.map((id: TransitionId) => ({ value: id, label: transitionName(id) }))
  ]
}

export function transitionName(id: TransitionId): string {
  switch (id) {
    case 'none':
      return t('No transition')
    case 'fade-black':
      return t('Fade to black')
    case 'fade-white':
      return t('Fade to white')
    case 'wipe-left':
      return t('Wipe from the left')
    case 'wipe-right':
      return t('Wipe from the right')
    case 'wipe-up':
      return t('Wipe from the bottom')
    case 'wipe-down':
      return t('Wipe from the top')
    case 'pinwheel':
      return t('Pinwheel')
    case 'iris':
      return t('Closing circle')
    case 'checker':
      return t('Checkerboard')
    case 'barn':
      return t('Barn doors')
    case 'blinds':
      return t('Blinds')
    default:
      return id
  }
}

function sheetOptions(project: Project): Array<{ value: string; label: string }> {
  return [
    { value: '', label: t('Drawing included') },
    ...project.assets.map((sheet) => ({ value: sheet.id, label: sheet.name }))
  ]
}

/**
 * How somebody looks: the sprite they wear, the layers of a doll instead, and
 * the way they face. One group, because it is one question, and the card and
 * the four steps both ask it.
 */
export function lookFields(
  container: HTMLElement,
  project: Project,
  selected: Character,
  handlers: PanelHandlers
): void {
  const sheet = findSheet(project, selected.sheetId)

  // The name first: it is what the errand line reads, and what the player sees
  // over the words of the person.
  const name = document.createElement('input')
  name.type = 'text'
  name.maxLength = 40
  name.spellcheck = false
  name.value = selected.name ?? ''
  name.placeholder = nameOf(project, selected)
  name.addEventListener('change', () => handlers.setName(selected.id, name.value))
  container.append(label(t('Name'), name))

  const ownSheet = select(sheetOptions(project), selected.sheetId ?? '')
  ownSheet.addEventListener('change', () =>
    handlers.setCharacterSheet(selected.id, ownSheet.value || null)
  )
  container.append(label(t('Sprite'), ownSheet))

  // A person can be shaped instead of drawn: the layers of a doll, right here.
  if (canWearDoll(selected.kind)) {
    const looks = document.createElement('div')
    looks.className = 'doll-editor'
    buildDollEditor(looks, selected.id, selected.doll, Boolean(sheet), {
      setDoll: (id, doll) => handlers.setDoll(id, doll)
    })
    container.append(looks)
  }

  const facing = select(
    DIRECTIONS.map((direction) => ({ value: direction, label: directionName(direction) })),
    selected.direction
  )
  facing.addEventListener('change', () =>
    handlers.setFacing(selected.id, facing.value as Direction)
  )
  container.append(label(t('Looks towards'), facing))

  // Only a mechanic that draws a fight has a sprite for it: the field would be
  // noise in a world where nobody fights.
  if (COMBAT_SYSTEMS[project.combat.kind].sprite !== 'none') {
    const combatSheet = select(sheetOptions(project), selected.combatSheetId ?? '')
    combatSheet.addEventListener('change', () =>
      handlers.setCombatSheet(selected.id, combatSheet.value || null)
    )
    container.append(label(t('Combat sprite'), combatSheet))
  }
}

/**
 * What somebody says, and everything else that happens when the hero walks up
 * to them: the lines, the conversation that takes over, the item they give, the
 * mount they are, the gate that keeps them off stage, the fight they start.
 *
 * The service is `linesId` because the card owns `#lines`: a second field with
 * the same name in the same window is a trap for whoever reads it by name.
 */
export function talkFields(
  container: HTMLElement,
  project: Project,
  selected: Character,
  handlers: PanelHandlers,
  linesId: string | null
): void {
  const area = document.createElement('textarea')
  if (linesId) area.id = linesId
  area.dataset.field = 'What they say'
  area.spellcheck = false
  area.maxLength = 1200
  area.placeholder = t('One sentence per line.')
  area.value = selected.lines.join('\n')
  area.addEventListener('input', () => handlers.setLines(selected.id, area.value))
  container.append(label(t('What they say'), area))
  note(container, t('One sentence per line, at most {max}.', { max: MAX_LINES }))

  const talks = document.createElement('div')
  talks.className = 'row'
  const talk = button(
    'ghost',
    selected.conversationId ? t('The conversation') : t('Write the conversation')
  )
  talk.dataset.act = 'open-talk'
  talk.addEventListener('click', () => handlers.openTalk(selected.id))
  talks.append(talk)
  container.append(talks)
  if (selected.conversationId) {
    note(container, t('The conversation takes over: the lines above are not read while it exists.'))
  }
  container.append(aiLink(handlers))
  container.append(giftField(project, selected, handlers))
  container.append(movesField(selected, handlers))
  // The hero is walked by the player, and a thing that never moves has nowhere
  // to go: the field is there for the neighbours that can stroll.
  if (selected.kind !== 'hero' && selected.moves !== 'still') {
    container.append(walkField(project, selected, handlers))
  }
  container.append(rideField(selected, handlers))
  container.append(appearsField(project, selected, handlers))

  // A foe is a walker that starts a fight instead of a sentence. In the style
  // that fights on the map there is no scene to start: the question is whether
  // this one is a fighter at all.
  const inTheOpen = project.combat.kind === 'action-items'
  if (inTheOpen) {
    const fighter = select(
      [
        { value: 'no', label: t('No: this one talks') },
        { value: 'yes', label: t('Yes: met in the open, with a blade') }
      ],
      selected.fighter ? 'yes' : 'no'
    )
    fighter.addEventListener('change', () =>
      handlers.setFighter(selected.id, fighter.value === 'yes')
    )
    container.append(label(t('Fights in the open'), fighter))
    if (selected.fighter) {
      note(container, t('The action key swings at this one, and walking past it costs a heart.'))
    }
  }
  const stories = project.scenes.filter((scene) => scene.kind !== 'battle')
  const meeting = select(
    [
      { value: '', label: t('Nothing: it talks, or it fights') },
      ...stories.map((scene) => ({ value: scene.id, label: scene.name }))
    ],
    selected.faceSceneId ?? ''
  )
  meeting.addEventListener('change', () =>
    handlers.setFaceScene(selected.id, meeting.value || null)
  )
  container.append(label(t('When the hero comes up to it'), meeting))
  if (selected.faceSceneId) {
    note(
      container,
      t('Once: the scene plays the first time, and the talk comes after it.')
    )
  }
  // The recipe for a foe, in one press: a scene with a line, the fight, and a
  // word after it, playing when the hero comes up to this one.
  const makeFight = button('ghost small make-fight', t('Make the fight'))
  makeFight.dataset.act = 'make-fight'
  makeFight.title = t(
    'Writes a cutscene with a fight against this one, and lets it play when the hero comes up to it.'
  )
  makeFight.addEventListener('click', () => handlers.makeFight(selected.id))
  container.append(makeFight)

  const battles = project.scenes.filter((scene) => scene.kind === 'battle')
  const fight = select(
    [
      { value: '', label: t('No fight: this one talks') },
      ...battles.map((scene) => ({ value: scene.id, label: scene.name }))
    ],
    selected.battleSceneId ?? ''
  )
  fight.addEventListener('change', () => handlers.setBattleScene(selected.id, fight.value || null))
  if (!inTheOpen) {
    container.append(label(t('Fight cutscene'), fight))
    if (selected.battleSceneId) {
      note(container, t('Talking to this one starts the fight instead of a conversation.'))
    } else if (!battles.length) {
      note(container, t('No battle scene yet. Create one in the Rules window.'))
    }
    if (selected.gives && selected.battleSceneId) {
      note(container, t('It gives its item first, then it fights.'))
    }
  }
}

/** The card of one character: who it is, how it looks, what it says. */
function renderCharacterCard(
  container: HTMLElement,
  project: Project,
  id: string,
  handlers: PanelHandlers
): void {
  const selected = here(project).characters.find((character) => character.id === id)
  if (!selected) return

  heading(
    container,
    spriteFor(project, selected.kind, selected.sheetId, selected.doll),
    nameOf(project, selected)
  )

  // Another one of these, two lines different: the way a crowd is made.
  if (selected.kind !== 'hero') {
    const tools = document.createElement('div')
    tools.className = 'row'
    const again = button('ghost small', t('Duplicate'))
    again.dataset.act = 'duplicate-character'
    again.title = t('Same look and the same talk, to change here.')
    again.addEventListener('click', () => handlers.duplicateCharacter(selected.id))
    tools.append(again)

    const steps = button('ghost small', t('Four steps'))
    steps.dataset.act = 'open-steps'
    steps.addEventListener('click', () => handlers.openSteps(selected.id))
    tools.append(steps)
    container.append(tools)
  }

  lookFields(container, project, selected, handlers)

  if (selected.kind === 'hero') {
    note(container, t('This is the character you walk around with.'))
  } else {
    talkFields(container, project, selected, handlers, 'lines')
  }

  const row = document.createElement('div')
  row.className = 'row'
  const remove = button('danger', t('Remove from the world'))
  remove.addEventListener('click', handlers.removeSelected)
  row.append(remove)
  container.append(row)
}

/**
 * What is inside this thing. Empty for a neighbour, a potion for a chest, a
 * handful of coins for the strongbox: one field, because it is one decision.
 */
function giftField(
  project: Project,
  character: Character,
  handlers: PanelHandlers
): HTMLElement {
  const box = document.createElement('div')
  box.className = 'gift'

  const options: Array<{ value: string; label: string }> = [
    { value: '', label: t('Nothing: only dialogue') }
  ]
  for (const item of project.items) {
    options.push({ value: `item:${item.id}`, label: item.name })
  }
  if (project.coins.enabled) {
    for (const currency of project.coins.currencies) {
      options.push({
        value: `money:${currency.id}`,
        label: t('Coins: {name}', { name: currency.name })
      })
    }
  }

  const current = character.gives
    ? character.gives.itemId
      ? `item:${character.gives.itemId}`
      : `money:${character.gives.currencyId}`
    : ''

  const pick = select(options, current)
  pick.addEventListener('change', () => {
    const value = pick.value
    if (!value) {
      handlers.setGives(character.id, null)
      return
    }
    const [kind, id] = value.split(':')
    handlers.setGives(
      character.id,
      kind === 'money'
        ? { itemId: null, currencyId: id, count: 10 }
        : { itemId: id, currencyId: null, count: 1 }
    )
  })
  box.append(label(t('What it holds'), pick))

  if (character.gives) {
    const count = document.createElement('input')
    count.type = 'number'
    count.min = '1'
    count.max = '99'
    count.value = String(character.gives.count)
    count.addEventListener('change', () => {
      if (!character.gives) return
      handlers.setGives(character.id, {
        ...character.gives,
        count: Math.min(99, Math.max(1, Number(count.value) || 1))
      })
    })
    box.append(label(t('How many'), count))

    const regrow = document.createElement('input')
    regrow.type = 'number'
    regrow.min = '0'
    regrow.max = String(MAX_REGROW)
    regrow.step = '1'
    regrow.value = String(character.regrow)
    regrow.dataset.field = 'Comes back after (hours)'
    regrow.addEventListener('change', () => {
      const hours = Math.min(MAX_REGROW, Math.max(0, Math.round(Number(regrow.value) || 0)))
      regrow.value = String(hours)
      handlers.setRegrow(character.id, hours)
    })
    box.append(label(t('Comes back after (hours)'), regrow))
    note(
      box,
      character.regrow > 0
        ? t('The item is there again after those hours of the world: a field to pick over and over.')
        : t('Given once. After that it is only something to talk to.')
    )
  } else if (!project.items.length) {
    note(box, t('Create an item in the Bag window first.'))
  }

  return box
}

/** The four answers of "where it can walk", in the words of a maker. */
function movesName(rule: MovesRule): string {
  if (rule === 'land') return t('Only on land')
  if (rule === 'water') return t('Only in the water')
  if (rule === 'still') return t('It never moves')
  return t('Wherever the world allows')
}

/** One line of consequence under the choice, and nothing more. */
function movesNote(rule: MovesRule): string {
  if (rule === 'land') return t('Water is a wall for this one, whatever the water rule says.')
  if (rule === 'water') return t('Dry ground is a wall for this one.')
  if (rule === 'still') return t('Nobody can ride it, and no scene can walk it about.')
  return t('On land and in the water: the rule of the world decides.')
}

/**
 * Where this one may walk. It is a property of the thing, not of the world: a
 * fish lives in the water, a sign never moves, and the rule about water stays
 * what it is for everybody who is free to go anywhere.
 */
function movesField(character: Character, handlers: PanelHandlers): HTMLElement {
  const box = document.createElement('div')
  box.className = 'moves'
  const choice = select(
    MOVES_RULES.map((rule) => ({ value: rule, label: movesName(rule) })),
    character.moves
  )
  choice.dataset.field = 'Where it can walk'
  choice.addEventListener('change', () =>
    handlers.setMoves(character.id, choice.value as MovesRule)
  )
  box.append(label(t('Where it can walk'), choice))
  note(box, movesNote(character.moves))
  if (isAnimated(character.kind)) {
    note(box, t('Two idle frames, half a second apart, while it stands still.'))
  }
  return box
}

/**
 * Where this one walks about: a named area of the map, or nowhere at all.
 *
 * An area is drawn on the map and has a name, so the pen of a neighbour is a
 * thing the author can see, drag and colour instead of a number in a field. The
 * walk never leaves it, and the field is listed under the rule that says whether
 * this one can walk at all.
 */
function walkField(project: Project, character: Character, handlers: PanelHandlers): HTMLElement {
  const box = document.createElement('div')
  box.className = 'walks'
  const zones = here(project).zones
  const choice = select(
    [
      { value: '', label: t('It stands where it was put') },
      ...zones.map((zone: Zone) => ({ value: zone.id, label: zone.name }))
    ],
    character.walkZoneId ?? ''
  )
  choice.dataset.field = 'Walks about in'
  choice.addEventListener('change', () =>
    handlers.setWalkZone(character.id, choice.value || null)
  )
  box.append(label(t('Walks about in'), choice))
  if (!zones.length) {
    note(box, t('Mark an area on the map first: the area is the pen this one walks in.'))
  } else if (character.walkZoneId) {
    note(box, t('One tile at a time, turning at the walls and at the edge of the area.'))
  } else {
    note(box, t('A neighbour that stays put. Give it an area and it walks about in it.'))
  }
  return box
}

/**
 * What the hero climbs on. One tick, and two fields that only make sense while
 * it is ticked: how fast it goes, and whether water carries it.
 *
 * A horse and a boat arrive with the tick already on. Everything else is left
 * off, because most of a village is not a vehicle.
 */
function rideField(character: Character, handlers: PanelHandlers): HTMLElement {
  const box = document.createElement('div')
  box.className = 'ride'

  const on = document.createElement('input')
  on.type = 'checkbox'
  on.checked = character.ride !== null
  on.dataset.field = 'Ride'
  on.addEventListener('change', () => {
    // A horse goes like a horse again: the tick starts from what the kind is,
    // so unticking and reticking does not quietly make everything a cart.
    const fresh = defaultRide(character.kind) ?? { speed: 2, floats: false }
    handlers.setRide(character.id, on.checked ? { ...fresh } : null)
  })
  box.append(label(t('The hero can ride this'), on))

  if (!character.ride) {
    note(box, t('Off: this one only talks.'))
    return box
  }

  const speed = select(
    RIDE_SPEEDS.map((value) => ({ value: String(value), label: `${value}×` })),
    String(character.ride.speed)
  )
  speed.dataset.field = 'Ride speed'
  speed.addEventListener('change', () => {
    if (!character.ride) return
    handlers.setRide(character.id, { ...character.ride, speed: Number(speed.value) || 2 })
  })
  box.append(label(t('Speed while riding'), speed))

  const floats = document.createElement('input')
  floats.type = 'checkbox'
  floats.checked = character.ride.floats
  floats.dataset.field = 'Ride floats'
  floats.addEventListener('change', () => {
    if (!character.ride) return
    handlers.setRide(character.id, { ...character.ride, floats: floats.checked })
  })
  box.append(label(t('It floats: water stops nothing'), floats))

  note(
    box,
    character.ride.floats
      ? t('While riding, the water rules do not apply.')
      : t('It moves faster. The water rules still apply.')
  )
  return box
}

/**
 * When this one is on the map. It is the same gate a door or an answer has: a
 * flag, an errand, or nothing at all, which means always.
 */
function appearsField(
  project: Project,
  character: Character,
  handlers: PanelHandlers
): HTMLElement {
  const box = document.createElement('div')
  box.className = 'appears'
  const title = document.createElement('h4')
  title.textContent = t('Appears when')
  box.append(title)
  box.append(
    gateEditor(character.visibleIf, {
      world: gateWorld(project),
      onChange: (next) => handlers.setVisibleIf(character.id, next)
    })
  )
  note(
    box,
    character.visibleIf.tests.length
      ? t('Until then it is not on the map: it cannot be seen, walked into or talked to.')
      : t('Always on the map. Give it a condition to hide it until the story says so.')
  )
  return box
}

/** The way out of a blank page: ask somebody else, and paste the answer. */
export function aiLink(handlers: { askAi(): void }): HTMLButtonElement {
  const link = button('link', t('Ask an AI for help'))
  link.addEventListener('click', () => handlers.askAi())
  return link
}

function directionName(direction: Direction): string {
  switch (direction) {
    case 'up':
      return t('Up')
    case 'down':
      return t('Down')
    case 'left':
      return t('Left')
    default:
      return t('Right')
  }
}

/** The card of a portal: where it goes, how it looks while going there. */
/**
 * The card of a zone, or the list of the zones of the scene while none is in
 * hand. It is the card the zone tool opens, and the tool is the only door into
 * it: a zone is a rectangle on the map, and the map is where they are made.
 */
export function renderZones(
  container: HTMLElement,
  project: Project,
  selectedId: string | null,
  handlers: PanelHandlers
): void {
  container.replaceChildren()
  const zones = here(project).zones
  const zonesInHand = zones.find((zone) => zone.id === selectedId) ?? null
  if (zonesInHand) {
    renderZoneCard(container, zonesInHand, handlers)
    return
  }

  const title = document.createElement('p')
  title.className = 'big'
  title.textContent = zones.length
    ? t('The zones of this scene')
    : t('No zone yet.')
  container.append(title)

  if (!zones.length) {
    note(
      container,
      t('Drag on the map to mark one: its name comes up when the hero walks in.')
    )
  } else {
    const list = document.createElement('div')
    list.className = 'zone-list'
    for (const zone of zones) {
      const node = button('ghost small', zone.name)
      node.dataset.zone = zone.id
      node.title = t('{cols}×{rows} cells from {col},{row}', {
        cols: zone.cols,
        rows: zone.rows,
        col: zone.col,
        row: zone.row
      })
      const swatch = smallCanvas(ART_TILE, ART_TILE)
      const ctx = swatch.getContext('2d')
      if (ctx) {
        ctx.fillStyle = ZONE_INKS[zone.ink] ?? ZONE_INKS[0]
        ctx.fillRect(2, 2, ART_TILE - 4, ART_TILE - 4)
      }
      node.prepend(swatch)
      node.addEventListener('click', () => handlers.pickZone(zone.id))
      list.append(node)
    }
    container.append(list)
    note(container, t('Click a zone to name it, and drag on the map to mark another one.'))
  }

  if (zones.length >= MAX_ZONES) {
    note(container, t('{count} zones is the most a scene holds.', { count: MAX_ZONES }))
  }
}

/** One zone: its name, its colour, the cells it covers. */
function renderZoneCard(container: HTMLElement, zone: Zone, handlers: PanelHandlers): void {
  const swatch = smallCanvas(ART_TILE, ART_TILE)
  const ctx = swatch.getContext('2d')
  if (ctx) {
    ctx.fillStyle = ZONE_INKS[zone.ink] ?? ZONE_INKS[0]
    ctx.fillRect(2, 2, ART_TILE - 4, ART_TILE - 4)
  }
  heading(container, swatch, t('Zone'))

  const name = document.createElement('input')
  name.type = 'text'
  name.maxLength = 40
  name.spellcheck = false
  name.value = zone.name
  name.dataset.field = 'Name of the zone'
  name.addEventListener('change', () =>
    handlers.renameZone(zone.id, name.value.trim() || zone.id)
  )
  container.append(label(t('The name'), name))
  note(
    container,
    t('{cols}×{rows} cells from {col},{row}.', {
      cols: zone.cols,
      rows: zone.rows,
      col: zone.col,
      row: zone.row
    })
  )

  const colours = document.createElement('div')
  colours.className = 'trame-colours'
  ZONE_INKS.forEach((ink, index) => {
    const dot = button(`trame-dot${index === zone.ink ? ' on' : ''}`, '')
    dot.style.background = ink
    dot.title = t('Colour {n}', { n: index + 1 })
    dot.setAttribute('aria-label', t('Colour {n}', { n: index + 1 }))
    dot.addEventListener('click', () => handlers.setZoneInk(zone.id, index))
    colours.append(dot)
  })
  container.append(label(t('The colour on the map'), colours))

  const back = button('ghost small', t('All the zones'))
  back.addEventListener('click', () => handlers.pickZone(null))
  const cut = button('danger small', t('Remove this zone'))
  cut.addEventListener('click', () => handlers.removeZone(zone.id))
  const row = document.createElement('div')
  row.className = 'row'
  row.append(back, cut)
  container.append(row)
}

function renderPortalCard(
  container: HTMLElement,
  project: Project,
  id: string,
  handlers: PanelHandlers
): void {
  const portal = here(project).portals.find((entry) => entry.id === id)
  if (!portal) return

  heading(
    container,
    (() => {
      const canvas = smallCanvas(ART_TILE, ART_TILE)
      const arrow = portalExitDirection(project, portal)
      canvas.getContext('2d')?.drawImage(portalImage(portal.kind, 0, arrow), 0, 0)
      return canvas
    })(),
    t(PORTALS[portal.kind].name)
  )
  // A door that leaves for another scene is drawn and measured there: the map of
  // the scene in hand has nothing to say about where it comes out.
  const arrival = placeById(project, portal.placeId)
  note(
    container,
    t('From {from} to {to}.', {
      from: `${portal.col}, ${portal.row}`,
      to: `${portal.toCol}, ${portal.toRow}`
    })
  )

  if (project.places.length > 1) {
    const where = select(
      [
        ...(portal.kind === 'teleport'
          ? [{ value: '', label: t('The scene it stands in') }]
          : []),
        ...project.places
          .filter((place) => place.id !== project.activePlaceId)
          .map((place) => ({ value: place.id, label: place.name }))
      ],
      portal.placeId ?? ''
    )
    where.addEventListener('change', () => handlers.changePortal(portal.id, { placeId: where.value || null }))
    container.append(label(t('Which scene'), where))
  }

  const transition = select(transitionOptions(), portal.transition ?? '')
  transition.addEventListener('change', () =>
    handlers.changePortal(portal.id, { transition: (transition.value || null) as TransitionId | null })
  )
  container.append(label(t('Transition'), transition))

  const destination = document.createElement('div')
  destination.className = 'triple'
  const toCol = numberField(portal.toCol, 0, arrival.map.cols - 1)
  const toRow = numberField(portal.toRow, 0, arrival.map.rows - 1)
  toCol.addEventListener('change', () => handlers.changePortal(portal.id, { toCol: Number(toCol.value) }))
  toRow.addEventListener('change', () => handlers.changePortal(portal.id, { toRow: Number(toRow.value) }))
  destination.append(label(t('Column'), toCol), label(t('Row'), toRow))
  container.append(destination)

  const facing = select(
    DIRECTIONS.map((direction) => ({ value: direction, label: directionName(direction) })),
    portal.toDirection
  )
  facing.addEventListener('change', () =>
    handlers.changePortal(portal.id, { toDirection: facing.value as Direction })
  )
  container.append(label(t('You come out looking'), facing))

  const scenes = select(
    [
      { value: '', label: t('No scene') },
      ...project.scenes.map((scene) => ({ value: scene.id, label: scene.name }))
    ],
    portal.sceneId ?? ''
  )
  scenes.addEventListener('change', () =>
    handlers.changePortal(portal.id, { sceneId: scenes.value || null })
  )
  container.append(label(t('Scene on arrival'), scenes))

  // When the door opens at all. It is the same gate a prop appears on, so a way
  // out of a map can wait for a flag of the story, for an errand, or for the key
  // in the bag — and a gate that refuses is data, not a solid character standing
  // in the way.
  const opens = document.createElement('div')
  opens.className = 'appears'
  const opensTitle = document.createElement('h4')
  opensTitle.textContent = t('Opens when')
  opens.append(opensTitle)
  opens.append(
    gateEditor(portalGate(portal), {
      world: gateWorld(project),
      onChange: (next) => handlers.changePortal(portal.id, { condition: next })
    })
  )
  container.append(opens)
  note(
    container,
    portalGate(portal).tests.length
      ? t('Until then it says its lines and the hero stays where they are: nothing is taken, nobody is moved.')
      : t('Always open. Give it a condition to keep it shut until the story says so.')
  )

  // What it says when it does not open, one line per press, in order. It is the
  // voice of a shut door, and a gate that refuses speaks with the same voice.
  const says = document.createElement('textarea')
  says.className = 'portal-lines'
  says.spellcheck = false
  says.rows = Math.min(3, Math.max(1, (portal.lines ?? []).length))
  says.value = (portal.lines ?? []).join('\n')
  says.placeholder = t('One line per press, in order.')
  says.addEventListener('change', () =>
    handlers.changePortal(portal.id, {
      lines: says.value
        .split('\n')
        .map((line) => line.trim())
        .filter((line) => line.length > 0)
    })
  )
  container.append(label(t('What it says when it does not open'), says))

  const editScenes = button('ghost small wide', t('Edit the scenes'))
  editScenes.addEventListener('click', handlers.openScenes)
  container.append(editScenes)

  const row = document.createElement('div')
  row.className = 'row'
  const remove = button('danger', t('Remove the portal'))
  remove.addEventListener('click', () => handlers.removePortal(portal.id))
  row.append(remove)
  container.append(row)
}

/**
 * The card on the right: the selected character, the selected portal, or the
 * four lines of help that replace a manual.
 */
/**
 * The card of a sprite sheet in hand: rename it, copy it to retouch one version,
 * or remove it. A sheet that is worn is said so before it goes.
 */
export function renderSheetCard(
  container: HTMLElement,
  project: Project,
  sheetId: string,
  handlers: PanelHandlers
): void {
  const sheet = findSheet(project, sheetId)
  if (!sheet) return
  container.replaceChildren()

  heading(
    container,
    (() => {
      const canvas = smallCanvas(ART_TILE * 2, CHARACTER_HEIGHT * 2)
      const ctx = canvas.getContext('2d')
      const image = sheetImage(sheet.id, sheet.png)
      if (ctx && image) {
        const shape = shapeFor(sheet.kind)
        ctx.imageSmoothingEnabled = false
        ctx.drawImage(image, 0, 0, shape.cellWidth, shape.cellHeight, 0, 0, ART_TILE * 2, CHARACTER_HEIGHT * 2)
      }
      return canvas
    })(),
    sheet.name
  )
  note(
    container,
    sheet.kind === 'walker'
      ? t('A character who walks: three frames by four directions.')
      : t('A thing that stays put: one frame.')
  )

  const name = document.createElement('input')
  name.type = 'text'
  name.maxLength = 40
  name.spellcheck = false
  name.value = sheet.name
  name.dataset.field = 'Sheet name'
  name.addEventListener('change', () => handlers.renameSheet(sheet.id, name.value.trim() || sheet.id))
  container.append(label(t('The name'), name))

  const everyone = project.places.flatMap((place) => place.characters)
  const wearers = everyone.filter((one) => one.sheetId === sheet.id).length
  const fighters = everyone.filter((one) => one.combatSheetId === sheet.id).length
  if (wearers) note(container, t('{n} characters wear it as their look.', { n: String(wearers) }))
  if (fighters) note(container, t('{n} characters use it as a battle sprite.', { n: String(fighters) }))

  const row = document.createElement('div')
  row.className = 'row'
  const copy = button('ghost small', t('Duplicate'))
  copy.dataset.action = 'duplicate-sheet'
  copy.addEventListener('click', () => handlers.duplicateSheet(sheet.id))
  const remove = button('ghost small danger', t('Remove'))
  remove.dataset.action = 'remove-sheet'
  remove.addEventListener('click', () => handlers.removeSheet(sheet.id))
  row.append(copy, remove)
  container.append(row)
}

/**
 * The card of a rectangle of cells: how big it is, the three things a block of
 * map is for, and what the copy holds. It stands in place of the card of a
 * character while the Select tool is the one in hand.
 */
export function renderSelection(
  container: HTMLElement,
  box: Box | null,
  clipboard: Region | null,
  handlers: PanelHandlers
): void {
  container.replaceChildren()
  const title = document.createElement('h2')
  title.className = 'card-title'
  title.textContent = t('Selection')
  container.append(title)

  if (!box) {
    note(container, t('Drag a rectangle on the map, or click a cell to mark the corner a block goes to.'))
  } else {
    note(
      container,
      box.cols === 1 && box.rows === 1
        ? t('One cell, at {col}, {row}.', { col: box.col, row: box.row })
        : t('{cols} × {rows} cells, from {col}, {row}.', {
            cols: box.cols,
            rows: box.rows,
            col: box.col,
            row: box.row
          })
    )
    const row = document.createElement('div')
    row.className = 'row'
    const copy = button('ghost small', t('Copy'))
    copy.dataset.act = 'copy-selection'
    copy.addEventListener('click', () => handlers.copySelection())
    const paste = button('ghost small', t('Paste here'))
    paste.dataset.act = 'paste-selection'
    paste.disabled = clipboard === null
    paste.addEventListener('click', () => handlers.pasteSelection())
    const clear = button('ghost small danger', t('Delete'))
    clear.dataset.act = 'clear-selection'
    clear.addEventListener('click', () => handlers.clearSelection())
    row.append(copy, paste, clear)
    container.append(row)
  }

  note(
    container,
    clipboard
      ? t('The copy holds {cols} × {rows} cells.', { cols: clipboard.cols, rows: clipboard.rows })
      : t('Nothing copied yet. Ctrl+C copies, Ctrl+V pastes, Delete empties the rectangle.')
  )
}

export function renderCard(
  container: HTMLElement,
  project: Project,
  selectedId: string | null,
  selectedPortalId: string | null,
  pickedSheet: string | null,
  handlers: PanelHandlers
): void {
  container.replaceChildren()

  if (selectedPortalId) {
    renderPortalCard(container, project, selectedPortalId, handlers)
    return
  }
  if (selectedId && here(project).characters.some((character) => character.id === selectedId)) {
    renderCharacterCard(container, project, selectedId, handlers)
    return
  }
  if (pickedSheet) {
    renderSheetCard(container, project, pickedSheet, handlers)
    return
  }

  const title = document.createElement('p')
  title.className = 'big'
  title.textContent = t('Nothing selected.')

  const tips = document.createElement('ul')
  tips.className = 'tips'
  for (const tip of [
    t('Pick a ground on the left and drag on the map.'),
    t('Pick a character and click the map.'),
    t('Pick the cell, then where the portal comes out.'),
    t('Press Play to test. There is no save button: the project saves itself.'),
    t('Without a mouse: arrows move the cursor, space paints, X erases.')
  ]) {
    const item = document.createElement('li')
    item.textContent = tip
    tips.append(item)
  }

  const row = document.createElement('div')
  row.className = 'row'

  const scenes = button('ghost small', t('Cutscenes'))
  scenes.addEventListener('click', handlers.openScenes)

  const newWorld = button('ghost small', t('Start over'))
  newWorld.addEventListener('click', handlers.newWorld)

  const starter = button('ghost small', t('Starter village'))
  starter.addEventListener('click', handlers.starterWorld)

  row.append(scenes, newWorld, starter)
  container.append(title, tips, row)
}

/** The scenes of the world, for the "Scene on arrival" picker. */
export function sceneNames(project: Project): string[] {
  return project.scenes.map((scene) => scene.name)
}
