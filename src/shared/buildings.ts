// Building presets: ready-made houses, shops and towers that stamp themselves
// onto the map, with the inside built as a scene of its own and a door on each
// side. The maker paints the outside; the inside comes from buildInsideScene,
// the same hall a ship gets, so a building never becomes a hole in the field.

import { t } from './i18n'
import {
  TILE_INDEX,
  buildInsideScene,
  characterAt,
  here,
  inMap,
  isSolidTile,
  nextPortalId,
  placeCharacter,
  portalAt,
  setTile,
  tileAt,
  type CharacterKind,
  type GameMap,
  type PortalKind,
  type Project
} from './doc'

export interface BuildingPreset {
  id: string
  /** The name shown in the palette. */
  name: string
  /** Width of the outside, in tiles. */
  cols: number
  /** Height of the outside, in tiles. */
  rows: number
  /** The portal kind of the door: a cave opens with a cave, a house with a door. */
  portal: PortalKind
  /**
   * Paints the outside into the map, top left at (col, row). The door cell is
   * left as walkable ground: the portal stands on it, and the hero has to be
   * able to step on it to go in.
   */
  paint(map: GameMap, col: number, row: number): void
  /**
   * The default inside: furniture and windows placed in the new interior
   * scene, as (kind, col, row) in that scene's coordinates. Every building
   * opens into a furnished room, and the maker can move or remove what is
   * there like anything else.
   */
  furnish: Array<[CharacterKind, number, number]>
}

/** Where the door sits inside the footprint, for every preset: bottom centre. */
export function doorOffset(preset: { cols: number; rows: number }): { col: number; row: number } {
  return { col: Math.floor(preset.cols / 2), row: preset.rows - 1 }
}

/**
 * The common shape of a house: a roof block on top, wall rows under it, and
 * a door in the middle of the bottom row. `porch` turns the row above the
 * door into walkable path, a shopfront or a doorstep.
 */
function houseShape(
  preset: Pick<BuildingPreset, 'id' | 'name' | 'cols' | 'rows' | 'portal'> & {
    furnish: Array<[CharacterKind, number, number]>
  },
  roofRows: number,
  porch: boolean
): BuildingPreset {
  return {
    ...preset,
    paint(map, col, row) {
      const door = doorOffset(preset)
      for (let r = 0; r < preset.rows; r += 1) {
        for (let c = 0; c < preset.cols; c += 1) {
          if (c === door.col && r === door.row) continue
          let tile: number = TILE_INDEX.roof
          if (r >= roofRows) {
            tile =
              r === preset.rows - 1 || !(porch && r === preset.rows - 2)
                ? TILE_INDEX.wall
                : TILE_INDEX.path
          }
          setTile(map, col + c, row + r, tile)
        }
      }
    }
  }
}

/**
 * The buildings the palette offers. Like the characters, each one comes with a
 * name that travels through t(), so the palette speaks the language of the app.
 */
// The default interiors, in the 10x8 hall buildInsideScene makes: walls on the
// rim, the door at the bottom centre (5,7), floor elsewhere. Windows hang on
// the top wall; furniture stands on the floor.
const HOUSE_INSIDE: Array<[CharacterKind, number, number]> = [
  ['window', 3, 0],
  ['window', 6, 0],
  ['cabinet', 1, 1],
  ['tv', 2, 1],
  ['table', 4, 3],
  ['chair', 3, 3],
  ['chair', 5, 3]
]
const SHOP_INSIDE: Array<[CharacterKind, number, number]> = [
  ['window', 3, 0],
  ['window', 6, 0],
  ['cabinet', 1, 1],
  ['cabinet', 8, 1],
  ['crate', 4, 2],
  ['crate', 5, 2]
]
const INN_INSIDE: Array<[CharacterKind, number, number]> = [
  ...HOUSE_INSIDE,
  ['chair', 4, 2]
]
const TOWER_INSIDE: Array<[CharacterKind, number, number]> = [
  ['crate', 2, 2],
  ['crate', 2, 3],
  ['gem', 7, 5]
]
const CAVE_INSIDE: Array<[CharacterKind, number, number]> = [
  ['gem', 4, 3],
  ['rock', 7, 5]
]

export const BUILDING_PRESETS: BuildingPreset[] = [
  houseShape({ id: 'house', name: 'House', cols: 5, rows: 4, portal: 'door', furnish: HOUSE_INSIDE }, 2, true),
  houseShape({ id: 'shop', name: 'Shop', cols: 6, rows: 4, portal: 'door', furnish: SHOP_INSIDE }, 1, true),
  houseShape({ id: 'inn', name: 'Inn', cols: 7, rows: 5, portal: 'door', furnish: INN_INSIDE }, 3, false),
  houseShape({ id: 'tower', name: 'Tower', cols: 3, rows: 5, portal: 'door', furnish: TOWER_INSIDE }, 1, false),
  {
    id: 'cave',
    name: 'Cave',
    cols: 5,
    rows: 3,
    portal: 'cave',
    furnish: CAVE_INSIDE,
    paint(map, col, row) {
      const door = { col: 2, row: 2 }
      for (let r = 0; r < 3; r += 1) {
        for (let c = 0; c < 5; c += 1) {
          if (c === door.col && r === door.row) continue
          setTile(map, col + c, row + r, TILE_INDEX.wall)
        }
      }
    }
  }
]

export function findBuilding(id: string | null): BuildingPreset | null {
  if (!id) return null
  return BUILDING_PRESETS.find((preset) => preset.id === id) ?? null
}

export type StampVerdict = 'ok' | 'outside' | 'blocked'

/**
 * Whether a building can be stamped with its door on (col, row): the whole
 * footprint has to sit inside the map, on ground a person can walk on, with
 * nobody standing there and no portal already on it. Checked before anything
 * is written, so a refused stamp leaves no half house behind.
 */
export function canStamp(project: Project, presetId: string, col: number, row: number): StampVerdict {
  const preset = findBuilding(presetId)
  if (!preset) return 'outside'
  const place = here(project)
  const door = doorOffset(preset)
  const col0 = col - door.col
  const row0 = row - door.row
  for (let r = 0; r < preset.rows; r += 1) {
    for (let c = 0; c < preset.cols; c += 1) {
      const x = col0 + c
      const y = row0 + r
      if (!inMap(place.map, x, y)) return 'outside'
      if (isSolidTile(tileAt(place.map, x, y))) return 'blocked'
      if (characterAt(project, x, y)) return 'blocked'
      if (portalAt(project, x, y)) return 'blocked'
    }
  }
  return 'ok'
}

/**
 * Stamps a building with its door on (col, row): paints the outside, builds the
 * inside as a new scene, and puts a door portal on each side so the hero can
 * walk in and out. The caller checks canStamp first and wraps the call in
 * history, the same as every other change to the world.
 */
export function stampBuilding(
  project: Project,
  presetId: string,
  col: number,
  row: number
): { placeId: string } {
  const preset = findBuilding(presetId)
  if (!preset) throw new Error(`Unknown building preset: ${presetId}`)
  const place = here(project)
  const door = doorOffset(preset)
  const col0 = col - door.col
  const row0 = row - door.row
  preset.paint(place.map, col0, row0)
  const inside = buildInsideScene(project, { col, row }, `${t(preset.name)} · ${t('Inside')}`)
  if (!inside) throw new Error('The inside scene could not be built')
  // The inside is a sub-scene of the map the building was stamped in.
  const inner = project.places.find((one) => one.id === inside.placeId)
  if (inner) inner.parentId = place.id
  // The default inside: furniture and windows, placed in the new scene. The
  // active place is switched for the duration because placeCharacter works on
  // the place in hand.
  const active = project.activePlaceId
  project.activePlaceId = inside.placeId
  // The way out stays clear: a chair in front of the door turns leaving into a
  // conversation with a chair.
  for (const [kind, x, y] of preset.furnish) {
    if (x === inside.col && (y === inside.row || y === inside.row + 1)) continue
    placeCharacter(project, kind, x, y)
  }
  project.activePlaceId = active
  place.portals.push({
    id: nextPortalId(project),
    kind: preset.portal,
    col,
    row,
    toCol: inside.col,
    toRow: inside.row,
    toDirection: 'up',
    transition: null,
    sceneId: null,
    placeId: inside.placeId
  })
  return { placeId: inside.placeId }
}
