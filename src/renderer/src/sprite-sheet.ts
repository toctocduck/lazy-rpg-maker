// Cutting a picture of many sprites into the sheets this program can use.
//
// The detection itself is in shared/sprite-grid.ts; this file is the half that
// touches a canvas: read the pixels, ask where the sprites are, and paint each
// one into a 16 x 24 cell of its own, standing on the bottom of it. A sprite that
// no whole number can shrink into that cell is not this program's shape, and is
// counted rather than stretched.

import { CHARACTER_HEIGHT, TILE_SIZE, type Box } from '../../shared/doc'
import { feetFromPixels } from '../../shared/sheets'
import { detectSprites, fitScale } from '../../shared/sprite-grid'

/** One sprite cut out of the picture, as a sheet of its own. */
export interface FoundSprite {
  png: string
  feet: Box
}

export interface SheetSplit {
  width: number
  height: number
  sprites: FoundSprite[]
  /** Sprites that were found but cannot stand in a cell of the map. */
  skipped: number
  /** Why the picture could not be read at all, when it could not. */
  problem: 'unreadable' | 'huge' | null
}

/** A picture of many sprites may be larger than a single sheet, but not endless. */
export const MAX_SPRITE_SHEET_SIDE = 2048

function loadImage(png: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => resolve(null)
    image.src = png
  })
}

/**
 * Reads a PNG, finds the sprites in it, and returns each one already standing in
 * a cell: the same 16 x 24 prop a single import would have made, so everything
 * that works for a sheet works for these.
 */
export async function splitSpriteSheet(png: string): Promise<SheetSplit> {
  const image = await loadImage(png)
  if (!image) return { width: 0, height: 0, sprites: [], skipped: 0, problem: 'unreadable' }
  const width = image.naturalWidth
  const height = image.naturalHeight
  if (!width || !height) return { width, height, sprites: [], skipped: 0, problem: 'unreadable' }
  if (width > MAX_SPRITE_SHEET_SIDE || height > MAX_SPRITE_SHEET_SIDE) {
    return { width, height, sprites: [], skipped: 0, problem: 'huge' }
  }

  const source = document.createElement('canvas')
  source.width = width
  source.height = height
  const sourceCtx = source.getContext('2d')
  if (!sourceCtx) return { width, height, sprites: [], skipped: 0, problem: 'unreadable' }
  sourceCtx.imageSmoothingEnabled = false
  sourceCtx.drawImage(image, 0, 0)
  const data = sourceCtx.getImageData(0, 0, width, height).data
  const alphaAt = (x: number, y: number): number => data[(y * width + x) * 4 + 3]

  const sprites: FoundSprite[] = []
  let skipped = 0
  for (const rect of detectSprites(alphaAt, width, height)) {
    const fit = fitScale(rect.w, rect.h)
    if (!fit) {
      skipped++
      continue
    }
    const cell = document.createElement('canvas')
    cell.width = TILE_SIZE
    cell.height = CHARACTER_HEIGHT
    const ctx = cell.getContext('2d')
    if (!ctx) {
      skipped++
      continue
    }
    ctx.imageSmoothingEnabled = false
    // A sprite stands on the ground of its cell: the feet are at the bottom,
    // and what is left over keeps it in the middle of the width.
    ctx.drawImage(
      source,
      rect.x,
      rect.y,
      rect.w,
      rect.h,
      Math.floor((TILE_SIZE - fit.width) / 2),
      CHARACTER_HEIGHT - fit.height,
      fit.width,
      fit.height
    )
    const pixels = ctx.getImageData(0, 0, TILE_SIZE, CHARACTER_HEIGHT)
    sprites.push({ png: cell.toDataURL('image/png'), feet: feetFromPixels(pixels, 'prop') })
  }

  return { width, height, sprites, skipped, problem: null }
}
