// The game model: the map, the ground types, the characters.
//
// No drawing and no windows here, only data and arithmetic. That is why the
// unit tests can check it, and why the editor, play mode and the exported HTML
// game all read the very same model.

import { t } from './i18n'

/** Side of one tile, in pixels. 16 is the size the art was drawn for. */
export const TILE_SIZE = 16

/**
 * Characters are drawn taller than a tile, with their feet on the bottom edge.
 * The extra pixels above the tile are the head, and they do not block anything.
 */
export const CHARACTER_HEIGHT = 24

/**
 * Where a character's feet sit inside its cell, measured from the top as a
 * fraction of the cell. Not 0.5: standing exactly in the middle makes a sprite
 * look like it is hovering above the floor.
 */
export const FEET_IN_CELL = 0.75

/** How big a brand new world is, in tiles. */
export const DEFAULT_COLS = 40
export const DEFAULT_ROWS = 25

export interface TileDefinition {
  /** The name shown in the palette. */
  name: string
  /** True when you cannot walk on it. */
  solid: boolean
}

/**
 * The available grounds, in order: the position in this list is the number
 * stored in the map. Appending a new one never breaks saved projects.
 */
export const TILES: TileDefinition[] = [
  { name: 'Grass', solid: false },
  { name: 'Tall grass', solid: false },
  { name: 'Path', solid: false },
  { name: 'Sand', solid: false },
  { name: 'Water', solid: true },
  { name: 'Stone', solid: false },
  { name: 'Wall', solid: true },
  { name: 'Tree', solid: true },
  { name: 'Flowers', solid: false },
  { name: 'Roof', solid: true },
  { name: 'Bridge', solid: false },
  { name: 'Bush', solid: true },
  { name: 'Rock', solid: true }
]

/** The default ground: when nothing is chosen, it is always grass. */
export const GRASS = 0

export type CharacterKind = 'hero' | 'farmer' | 'mage' | 'cat' | 'sign' | 'chest'

export interface CharacterDefinition {
  /** The name shown in the palette. */
  name: string
  /** True when the character blocks the way. */
  solid: boolean
  /** What they say out of the box: you can play before writing a word. */
  lines: string[]
}

/**
 * Who can be placed on the map. Everyone comes with a ready line, which is the
 * reason a freshly made world is already playable.
 */
export const CHARACTERS: Record<CharacterKind, CharacterDefinition> = {
  hero: { name: 'Hero', solid: true, lines: [] },
  farmer: {
    name: 'Farmer',
    solid: true,
    lines: ['Nice weather today.', 'If you are after the treasure, look behind the houses.']
  },
  mage: { name: 'Mage', solid: true, lines: ['Were you looking for something?'] },
  cat: { name: 'Cat', solid: true, lines: ['Meow.'] },
  sign: { name: 'Sign', solid: true, lines: ['You can write a notice here.'] },
  chest: { name: 'Chest', solid: true, lines: ['You found the treasure!'] }
}

/**
 * What a character of this kind says before you write anything.
 * It goes through t() so the starter world speaks the language of the app.
 */
export function defaultLines(kind: CharacterKind): string[] {
  return CHARACTERS[kind].lines.map((line) => t(line))
}

/** The maximum number of lines one character can say. */
export const MAX_LINES = 12

/** How big a world can be, in tiles. Bigger than this helps nobody. */
const MIN_SIDE = 5
const MAX_SIDE = 120

export interface GameMap {
  cols: number
  rows: number
  /** One number per tile, row by row: the position in TILES. */
  ground: number[]
}

export interface Character {
  id: string
  kind: CharacterKind
  /** Position in tiles: standing in the middle of a tile is fine. */
  x: number
  y: number
  /** What they say, one sentence per entry. Empty means they stay quiet. */
  lines: string[]
}

export interface Project {
  format: 'lazy-rpg-maker'
  version: number
  name: string
  map: GameMap
  characters: Character[]
}

export const FORMAT = 'lazy-rpg-maker'
export const FORMAT_VERSION = 1

/** An empty world: all grass, hero in the middle. */
export function createMap(cols = DEFAULT_COLS, rows = DEFAULT_ROWS): GameMap {
  return {
    cols,
    rows,
    ground: new Array(cols * rows).fill(GRASS)
  }
}

export function inMap(map: GameMap, col: number, row: number): boolean {
  return col >= 0 && row >= 0 && col < map.cols && row < map.rows
}

/** The ground of a cell. Outside the map it is grass, so nothing breaks. */
export function tileAt(map: GameMap, col: number, row: number): number {
  if (!inMap(map, col, row)) return GRASS
  return map.ground[row * map.cols + col]
}

/** Writes a ground. Returns true when something actually changed. */
export function setTile(map: GameMap, col: number, row: number, value: number): boolean {
  if (!inMap(map, col, row)) return false
  const index = row * map.cols + col
  if (map.ground[index] === value) return false
  map.ground[index] = value
  return true
}

/** True when the ground blocks the way. An unknown number counts as grass. */
export function isSolidTile(value: number): boolean {
  const tile = TILES[value]
  return tile ? tile.solid : false
}

/** Who stands on a cell. `ignore` lets the hero avoid colliding with itself. */
export function characterAt(
  project: Project,
  col: number,
  row: number,
  ignore?: string
): Character | null {
  for (const character of project.characters) {
    if (character.id === ignore) continue
    if (Math.floor(character.x) === col && Math.floor(character.y) === row) return character
  }
  return null
}

/** True when a cell is taken by solid ground or by a character. */
export function isSolidAt(
  project: Project,
  col: number,
  row: number,
  ignore?: string
): boolean {
  if (!inMap(project.map, col, row)) return true
  if (isSolidTile(tileAt(project.map, col, row))) return true
  const character = characterAt(project, col, row, ignore)
  return character !== null && CHARACTERS[character.kind].solid
}

export function findHero(project: Project): Character | null {
  return project.characters.find((c) => c.kind === 'hero') ?? null
}

/** A name never used before, so two characters never share an id. */
export function nextId(project: Project): string {
  let n = 1
  const used = new Set(project.characters.map((c) => c.id))
  while (used.has(`p${n}`)) n += 1
  return `p${n}`
}

/**
 * Places a character on a cell. Placing the hero twice moves the existing one
 * instead of creating a second: a game has one hero.
 */
export function placeCharacter(
  project: Project,
  kind: CharacterKind,
  col: number,
  row: number
): Character {
  const existing = kind === 'hero' ? findHero(project) : null
  if (existing) {
    existing.x = col
    existing.y = row
    return existing
  }
  const created: Character = {
    id: nextId(project),
    kind,
    x: col,
    y: row,
    lines: defaultLines(kind)
  }
  project.characters.push(created)
  return created
}

export function moveCharacter(
  project: Project,
  id: string,
  col: number,
  row: number
): boolean {
  const character = project.characters.find((c) => c.id === id)
  if (!character) return false
  if (character.x === col && character.y === row) return false
  character.x = col
  character.y = row
  return true
}

export function removeCharacter(project: Project, id: string): boolean {
  const before = project.characters.length
  project.characters = project.characters.filter((c) => c.id !== id)
  return project.characters.length !== before
}

/** An independent copy, for undo and for saving. */
export function cloneProject(project: Project): Project {
  return {
    format: FORMAT,
    version: FORMAT_VERSION,
    name: project.name,
    map: {
      cols: project.map.cols,
      rows: project.map.rows,
      ground: [...project.map.ground]
    },
    characters: project.characters.map((c) => ({ ...c, lines: [...c.lines] }))
  }
}

/** Are two projects the same? It keeps pointless undo steps out of the history. */
export function projectsEqual(a: Project, b: Project): boolean {
  if (a.name !== b.name) return false
  if (a.map.cols !== b.map.cols || a.map.rows !== b.map.rows) return false
  if (a.map.ground.length !== b.map.ground.length) return false
  for (let i = 0; i < a.map.ground.length; i++) {
    if (a.map.ground[i] !== b.map.ground[i]) return false
  }
  if (a.characters.length !== b.characters.length) return false
  for (let i = 0; i < a.characters.length; i++) {
    const x = a.characters[i]
    const y = b.characters[i]
    if (x.id !== y.id || x.kind !== y.kind || x.x !== y.x || x.y !== y.y) return false
    if (x.lines.length !== y.lines.length) return false
    for (let j = 0; j < x.lines.length; j++) {
      if (x.lines[j] !== y.lines[j]) return false
    }
  }
  return true
}

// ------------------------------ Forgiving loading ------------------------------
// A project file can come from an older version, from a half-written backup, or
// from someone editing it by hand. Nothing here throws: we keep what we can read
// and fill the rest with sensible values.

function wholeNumber(value: unknown, fallback: number, min: number, max: number): number {
  const n = typeof value === 'number' ? Math.round(value) : Number.NaN
  if (!Number.isFinite(n)) return fallback
  return Math.min(max, Math.max(min, n))
}

function decimalNumber(value: unknown, fallback: number): number {
  const n = typeof value === 'number' ? value : Number.NaN
  if (!Number.isFinite(n)) return fallback
  return n
}

function isCharacterKind(value: unknown): value is CharacterKind {
  return typeof value === 'string' && value in CHARACTERS
}

function normalizeMap(data: unknown): GameMap {
  const raw = (data ?? {}) as Partial<GameMap>
  const cols = wholeNumber(raw.cols, DEFAULT_COLS, MIN_SIDE, MAX_SIDE)
  const rows = wholeNumber(raw.rows, DEFAULT_ROWS, MIN_SIDE, MAX_SIDE)
  const map = createMap(cols, rows)
  const ground = Array.isArray(raw.ground) ? raw.ground : []
  const count = Math.min(ground.length, map.ground.length)
  for (let i = 0; i < count; i++) {
    map.ground[i] = wholeNumber(ground[i], GRASS, 0, TILES.length - 1)
  }
  return map
}

function normalizeLines(data: unknown): string[] {
  if (!Array.isArray(data)) return []
  return data
    .filter((line): line is string => typeof line === 'string')
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .slice(0, MAX_LINES)
}

function normalizeCharacters(data: unknown, map: GameMap): Character[] {
  if (!Array.isArray(data)) return []
  const seen = new Set<string>()
  const characters: Character[] = []
  let heroAlready = false

  for (const entry of data) {
    const raw = (entry ?? {}) as Partial<Character>
    if (!isCharacterKind(raw.kind)) continue
    let kind: CharacterKind = raw.kind
    // One hero per world: any extra one becomes a villager.
    if (kind === 'hero') {
      if (heroAlready) kind = 'farmer'
      else heroAlready = true
    }
    let id = typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : ''
    if (!id || seen.has(id)) {
      let n = characters.length + 1
      while (seen.has(`p${n}`)) n += 1
      id = `p${n}`
    }
    seen.add(id)
    characters.push({
      id,
      kind,
      x: wholeNumber(decimalNumber(raw.x, 0), 0, 0, map.cols - 1),
      y: wholeNumber(decimalNumber(raw.y, 0), 0, 0, map.rows - 1),
      lines: normalizeLines(raw.lines)
    })
  }
  return characters
}

/** Turns any data into a valid project. It never fails. */
export function normalizeProject(data: unknown): Project {
  const raw = (data ?? {}) as Partial<Project>
  const map = normalizeMap(raw.map)
  const characters = normalizeCharacters(raw.characters, map)
  const name =
    typeof raw.name === 'string' && raw.name.trim()
      ? raw.name.trim().slice(0, 60)
      : 'My game'

  // Without a hero there is nothing to play: put one in the middle.
  if (!characters.some((c) => c.kind === 'hero')) {
    characters.unshift({
      id: 'hero',
      kind: 'hero',
      x: Math.floor(map.cols / 2),
      y: Math.floor(map.rows / 2),
      lines: []
    })
  }

  return { format: FORMAT, version: FORMAT_VERSION, name, map, characters }
}
