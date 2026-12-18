// Finding the sprites inside one picture.
//
// A sheet bought or borrowed is often a single PNG with many sprites side by
// side, separated by a pixel or two of transparency — not one of the two sizes
// this program accepts. The way to read it is to cut the picture along the empty
// lines: columns first, then rows, then columns again, until a piece has no empty
// line left in it. What remains is one sprite, and its bounding box is measured
// from its own pixels, never assumed.
//
// Nothing here touches a canvas: the caller reads the alpha, the functions say
// where the sprites are.

import { CHARACTER_HEIGHT, TILE_SIZE } from './doc'

export interface SpriteRect {
  x: number
  y: number
  w: number
  h: number
}

/** Reads the alpha of one pixel: 0 is nothing, 255 is solid. */
export type AlphaAt = (x: number, y: number) => number

/** Above this alpha a pixel is part of a sprite; below it is a breath of dust. */
export const SPRITE_ALPHA = 24

/** A single pixel of dust is not a sprite. */
export const MIN_SPRITE = 2

/** How deep the cutting may go before a piece is taken as it is. */
const MAX_DEPTH = 24

interface Rect {
  x: number
  y: number
  w: number
  h: number
}

/**
 * The bands one rect falls into when it is cut along the empty lines of one axis,
 * or null when no line is empty (the piece is whole as far as this axis knows).
 */
function cutAxis(alphaAt: AlphaAt, rect: Rect, axis: 0 | 1): Rect[] | null {
  const lines = axis === 0 ? rect.w : rect.h
  const span = axis === 0 ? rect.h : rect.w
  const bands: Rect[] = []
  let start = -1
  for (let step = 0; step < lines; step++) {
    const line = (axis === 0 ? rect.x : rect.y) + step
    let empty = true
    for (let other = 0; other < span; other++) {
      const x = axis === 0 ? line : rect.x + other
      const y = axis === 0 ? rect.y + other : line
      if (alphaAt(x, y) > SPRITE_ALPHA) {
        empty = false
        break
      }
    }
    if (empty) {
      if (start >= 0) {
        bands.push(
          axis === 0
            ? { x: rect.x + start, y: rect.y, w: step - start, h: rect.h }
            : { x: rect.x, y: rect.y + start, w: rect.w, h: step - start }
        )
        start = -1
      }
    } else if (start < 0) {
      start = step
    }
  }
  if (start >= 0) {
    bands.push(
      axis === 0
        ? { x: rect.x + start, y: rect.y, w: lines - start, h: rect.h }
        : { x: rect.x, y: rect.y + start, w: rect.w, h: lines - start }
    )
  }
  return bands.length > 1 ? bands : null
}

/** Cuts a piece along both axes, in turn, for as long as a line is empty. */
function slice(alphaAt: AlphaAt, rect: Rect, axis: 0 | 1, depth: number): Rect[] {
  if (depth > MAX_DEPTH) return [rect]
  const parts = cutAxis(alphaAt, rect, axis)
  if (parts) {
    const out: Rect[] = []
    for (const part of parts) out.push(...slice(alphaAt, part, axis === 0 ? 1 : 0, depth + 1))
    return out
  }
  // Nothing to cut this way: try the other one before calling the piece whole.
  const across = cutAxis(alphaAt, rect, axis === 0 ? 1 : 0)
  if (!across) return [rect]
  const out: Rect[] = []
  for (const part of across) out.push(...slice(alphaAt, part, axis, depth + 1))
  return out
}

/** The box of the pixels that actually carry colour inside a piece. */
function trim(alphaAt: AlphaAt, rect: Rect): Rect | null {
  let minX = rect.x + rect.w
  let minY = rect.y + rect.h
  let maxX = -1
  let maxY = -1
  for (let y = rect.y; y < rect.y + rect.h; y++) {
    for (let x = rect.x; x < rect.x + rect.w; x++) {
      if (alphaAt(x, y) <= SPRITE_ALPHA) continue
      if (x < minX) minX = x
      if (y < minY) minY = y
      if (x > maxX) maxX = x
      if (y > maxY) maxY = y
    }
  }
  if (maxX < 0) return null
  return { x: minX, y: minY, w: maxX - minX + 1, h: maxY - minY + 1 }
}

/**
 * Every sprite in the picture, in reading order: top to bottom, then left to
 * right. Sprites separated by any number of empty pixels are found one by one,
 * whether they sit in a neat grid or in rows of different heights.
 */
export function detectSprites(alphaAt: AlphaAt, width: number, height: number): SpriteRect[] {
  if (width < 1 || height < 1) return []
  const sprites: SpriteRect[] = []
  for (const piece of slice(alphaAt, { x: 0, y: 0, w: width, h: height }, 0, 0)) {
    const box = trim(alphaAt, piece)
    if (!box) continue
    if (box.w < MIN_SPRITE && box.h < MIN_SPRITE) continue
    sprites.push(box)
  }
  sprites.sort((a, b) => a.y - b.y || a.x - b.x)
  return sprites
}

export interface SpriteFit {
  /** The whole number of times the sprite is shrunk to stand in a cell. */
  scale: number
  width: number
  height: number
}

/**
 * The smallest whole number of times a sprite has to be shrunk to stand in a
 * cell of the map: art drawn at 2x comes down exactly to 16 x 24, and stays
 * pixel-perfect because the division is exact. Null when no whole number fits,
 * which is when the sprite is not this program's shape.
 */
export function fitScale(width: number, height: number): SpriteFit | null {
  for (let scale = 1; scale <= 16; scale++) {
    if (width % scale !== 0 || height % scale !== 0) continue
    const w = width / scale
    const h = height / scale
    if (w > 0 && h > 0 && w <= TILE_SIZE && h <= CHARACTER_HEIGHT) {
      return { scale, width: w, height: h }
    }
  }
  return null
}
