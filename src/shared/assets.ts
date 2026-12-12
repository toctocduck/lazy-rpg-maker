// The sprite sheet format, as code.
//
// One file, one shape, no metadata to fill in: the size of the PNG says
// everything. A sheet that walks is 48x96 (three columns, four rows) and a sheet
// that stands still is 16x24 (one column, one row). Anything else is refused
// before it can reach the map, which is how a project never ends up with a
// villager who only faces south or a chest with four useless rotations.
//
// The written version of this file is docs/ASSET-FORMAT.md: keep the two in step.

import {
  CHARACTER_HEIGHT,
  DIRECTIONS,
  TILE_SIZE,
  type Box,
  type Direction,
  type SheetKind
} from './doc'

export interface SheetShape {
  kind: SheetKind
  /** Frames of the walk cycle: still, step A, step B. */
  cols: number
  /** One row per direction, in the order of DIRECTIONS. */
  rows: number
  cellWidth: number
  cellHeight: number
  width: number
  height: number
}

/** A character that walks: three frames per direction, four directions. */
export const WALKER: SheetShape = {
  kind: 'walker',
  cols: 3,
  rows: 4,
  cellWidth: TILE_SIZE,
  cellHeight: CHARACTER_HEIGHT,
  width: TILE_SIZE * 3,
  height: CHARACTER_HEIGHT * 4
}

/** A thing that stays put: one frame, no directions. */
export const PROP: SheetShape = {
  kind: 'prop',
  cols: 1,
  rows: 1,
  cellWidth: TILE_SIZE,
  cellHeight: CHARACTER_HEIGHT,
  width: TILE_SIZE,
  height: CHARACTER_HEIGHT
}

export const SHAPES: SheetShape[] = [WALKER, PROP]

/** The largest sheet we accept, in pixels. Beyond this it is not a sprite. */
export const MAX_SHEET_SIDE = 512

/** The shape a PNG of this size must have, or null when it fits none. */
export function classifySheet(width: number, height: number): SheetShape | null {
  for (const shape of SHAPES) {
    if (shape.width === width && shape.height === height) return shape
  }
  return null
}

/** "48 x 96 px (3 columns, 4 rows)" — used in the messages and in the docs. */
export function describeShape(shape: SheetShape): string {
  const frames = shape.cols * shape.rows
  const piece = frames === 1 ? '1 frame' : `${frames} frames`
  return `${shape.width} x ${shape.height} px (${shape.cols} columns, ${shape.rows} rows, ${piece})`
}

/**
 * Why a file was refused, in a form the interface can translate. `size` is the
 * only one that is the user's fault, and it carries the numbers we found.
 */
export type SheetProblem =
  | { reason: 'not-png' }
  | { reason: 'unreadable' }
  | { reason: 'size'; width: number; height: number }
  | { reason: 'huge'; width: number; height: number }

export type SheetCheck = { ok: true; shape: SheetShape } | { ok: false; problem: SheetProblem }

/** The width and height written in a PNG header, or null if this is not a PNG. */
export function pngSize(png: string): { width: number; height: number } | null {
  const comma = png.indexOf(',')
  const base64 = png.startsWith('data:') && comma >= 0 ? png.slice(comma + 1) : png
  if (!/^[A-Za-z0-9+/=\s]+$/.test(base64)) return null
  let bytes: Uint8Array
  try {
    const binary = atob(base64.replace(/\s/g, ''))
    bytes = new Uint8Array(binary.length)
    for (let i = 0; i < binary.length; i++) bytes[i] = binary.charCodeAt(i)
  } catch {
    return null
  }
  // The eight byte signature every PNG starts with.
  const signature = [0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]
  if (bytes.length < 24) return null
  for (let i = 0; i < signature.length; i++) {
    if (bytes[i] !== signature[i]) return null
  }
  // The first chunk is always IHDR: length, "IHDR", width, height, both big endian.
  if (
    bytes[12] !== 0x49 ||
    bytes[13] !== 0x48 ||
    bytes[14] !== 0x44 ||
    bytes[15] !== 0x52
  ) {
    return null
  }
  const width = ((bytes[16] << 24) | (bytes[17] << 16) | (bytes[18] << 8) | bytes[19]) >>> 0
  const height = ((bytes[20] << 24) | (bytes[21] << 16) | (bytes[22] << 8) | bytes[23]) >>> 0
  if (!width || !height) return null
  return { width, height }
}

/** Reads a PNG and says whether it can be used, and as what. */
export function checkSheet(png: string): SheetCheck {
  const size = pngSize(png)
  if (!size) {
    return { ok: false, problem: { reason: png.startsWith('data:image/png') ? 'unreadable' : 'not-png' } }
  }
  const shape = classifySheet(size.width, size.height)
  if (!shape) {
    const reason = size.width > MAX_SHEET_SIDE || size.height > MAX_SHEET_SIDE ? 'huge' : 'size'
    return { ok: false, problem: { reason, width: size.width, height: size.height } }
  }
  return { ok: true, shape }
}

/**
 * Where the pixels of one frame sit inside the sheet. `step` is the column:
 * 0 is standing still, 1 and 2 are the two halves of a step.
 */
export function frameBox(shape: SheetShape, row: number, step: number): Box {
  const safeRow = Math.min(shape.rows - 1, Math.max(0, Math.round(row)))
  const safeStep = Math.min(shape.cols - 1, Math.max(0, Math.round(step)))
  return {
    x: safeStep * shape.cellWidth,
    y: safeRow * shape.cellHeight,
    w: shape.cellWidth,
    h: shape.cellHeight
  }
}

/** Which row of a walker sheet belongs to a direction. */
export function directionRow(direction: Direction): number {
  const row = DIRECTIONS.indexOf(direction)
  return row < 0 ? 0 : row
}

/**
 * The pixels that touch the ground, used when the real silhouette cannot be
 * measured. A walking character stands on its two feet, a prop on its base.
 */
export function defaultFeet(kind: SheetKind): Box {
  return kind === 'walker' ? { x: 5, y: 18, w: 6, h: 6 } : { x: 3, y: 12, w: 10, h: 12 }
}

/** The shape of a sheet we already know the kind of, for drawing. */
export function shapeFor(kind: SheetKind): SheetShape {
  return kind === 'walker' ? WALKER : PROP
}
