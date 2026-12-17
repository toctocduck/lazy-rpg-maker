// A rectangle of cells taken from one part of a map and put down in another.
//
// A selection is not a new kind of thing in the project: it is a way of moving
// what is already there — ground, people and doors — the way a paint program
// moves a block of pixels. The hero is never moved: there is one, and a second
// would be a copy of the player.

import {
  cloneCharacter,
  clonePortal,
  GRASS,
  here,
  inMap,
  nextId,
  nextPortalId,
  setTile,
  tileAt,
  type Character,
  type Place,
  type Portal,
  type Project
} from './doc'

export interface GridCell {
  col: number
  row: number
}

/** A rectangle of cells: the selection, and the answer of every question here. */
export interface Box {
  col: number
  row: number
  cols: number
  rows: number
}

/** What a selection carries: the ground, and whatever stands on it. */
export interface Region {
  cols: number
  rows: number
  ground: number[]
  characters: Array<{ x: number; y: number; character: Character }>
  portals: Array<{ x: number; y: number; portal: Portal }>
}

/** The box two corners make, kept inside the map. */
export function boxOf(place: Place, from: GridCell, to: GridCell): Box {
  const left = Math.max(0, Math.min(from.col, to.col))
  const top = Math.max(0, Math.min(from.row, to.row))
  const right = Math.min(place.map.cols - 1, Math.max(from.col, to.col))
  const bottom = Math.min(place.map.rows - 1, Math.max(from.row, to.row))
  return {
    col: left,
    row: top,
    cols: Math.max(0, right - left + 1),
    rows: Math.max(0, bottom - top + 1)
  }
}

/** True when the box holds no cell at all. */
export function isBoxEmpty(box: Box): boolean {
  return box.cols <= 0 || box.rows <= 0
}

/** Copies what the box holds. The people and the doors keep their cards. */
export function copyRegion(place: Place, box: Box): Region {
  const region: Region = { cols: box.cols, rows: box.rows, ground: [], characters: [], portals: [] }
  if (isBoxEmpty(box)) return region
  for (let row = 0; row < box.rows; row += 1) {
    for (let col = 0; col < box.cols; col += 1) {
      region.ground.push(tileAt(place.map, box.col + col, box.row + row))
    }
  }
  for (const character of place.characters) {
    if (character.kind === 'hero') continue
    const x = character.x - box.col
    const y = character.y - box.row
    if (x < 0 || y < 0 || x >= box.cols || y >= box.rows) continue
    region.characters.push({ x, y, character: cloneCharacter(character) })
  }
  for (const portal of place.portals) {
    const x = portal.col - box.col
    const y = portal.row - box.row
    if (x < 0 || y < 0 || x >= box.cols || y >= box.rows) continue
    region.portals.push({ x, y, portal: clonePortal(portal) })
  }
  return region
}

/**
 * Puts a region back with its first cell on (col, row). What falls outside the
 * map is dropped, not refused: a block pasted at the edge keeps what fits.
 * Returns how many cells were written.
 */
export function pasteRegion(project: Project, region: Region, col: number, row: number): number {
  const place = here(project)
  let written = 0
  for (let y = 0; y < region.rows; y += 1) {
    for (let x = 0; x < region.cols; x += 1) {
      const target = { col: col + x, row: row + y }
      if (!inMap(place.map, target.col, target.row)) continue
      setTile(place.map, target.col, target.row, region.ground[y * region.cols + x] ?? GRASS)
      written += 1
    }
  }
  for (const entry of region.characters) {
    const target = { col: col + entry.x, row: row + entry.y }
    if (!inMap(place.map, target.col, target.row)) continue
    place.characters.push({
      ...cloneCharacter(entry.character),
      id: nextId(project),
      x: target.col,
      y: target.row
    })
  }
  for (const entry of region.portals) {
    const target = { col: col + entry.x, row: row + entry.y }
    if (!inMap(place.map, target.col, target.row)) continue
    place.portals.push({
      ...clonePortal(entry.portal),
      id: nextPortalId(project),
      col: target.col,
      row: target.row
    })
  }
  return written
}

/**
 * Empties the box: the ground back to grass, the people and the doors gone. The
 * hero stays where the hero was.
 */
export function clearRegion(project: Project, box: Box): number {
  if (isBoxEmpty(box)) return 0
  const place = here(project)
  let cleared = 0
  for (let row = box.row; row < box.row + box.rows; row += 1) {
    for (let col = box.col; col < box.col + box.cols; col += 1) {
      if (!inMap(place.map, col, row)) continue
      setTile(place.map, col, row, GRASS)
      cleared += 1
    }
  }
  const inside = (col: number, row: number): boolean =>
    col >= box.col && row >= box.row && col < box.col + box.cols && row < box.row + box.rows
  place.characters = place.characters.filter(
    (character) => character.kind === 'hero' || !inside(character.x, character.y)
  )
  place.portals = place.portals.filter((portal) => !inside(portal.col, portal.row))
  return cleared
}
