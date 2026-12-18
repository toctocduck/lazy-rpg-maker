// Importing and drawing sprite sheets.
//
// This is the only place that touches an Image, so everything that can be kept
// free of the browser is. The rule stays the one written in assets.ts: the size
// of the file decides what it is, and a sheet that does not fit is refused with
// the numbers it does have.

import { checkSheet, defaultFeet, shapeFor, type SheetProblem } from './assets'
import {
  CHARACTER_HEIGHT,
  TILE_SIZE,
  type Box,
  type SheetKind
} from './doc'

/** What an imported file turned out to be. */
export interface ImportedSheet {
  kind: SheetKind
  width: number
  height: number
  /** The pixels that touch the ground, measured from the picture itself. */
  feet: Box
}

export type ImportResult =
  | { ok: true; sheet: ImportedSheet }
  | { ok: false; problem: SheetProblem }

const images = new Map<string, HTMLImageElement>()
const broken = new Set<string>()

function keyOf(id: string, png: string): string {
  // The id alone is not enough: a sheet can be replaced by another with the
  // same name while the project stays open.
  return `${id}:${png.length}:${png.slice(-24)}`
}

/** Loads one PNG. Resolves even on failure: a broken sheet must not stop a game. */
function loadImage(png: string): Promise<HTMLImageElement | null> {
  return new Promise((resolve) => {
    const image = new Image()
    image.onload = () => resolve(image)
    image.onerror = () => resolve(null)
    image.src = png
  })
}

/** Draws one frame onto a canvas, then reads the pixels. */
function framePixels(image: HTMLImageElement, kind: SheetKind): ImageData | null {
  const shape = shapeFor(kind)
  const canvas = document.createElement('canvas')
  canvas.width = shape.cellWidth
  canvas.height = shape.cellHeight
  const ctx = canvas.getContext('2d')
  if (!ctx) return null
  ctx.imageSmoothingEnabled = false
  // Frame 0 is the character standing still, facing the player.
  ctx.drawImage(image, 0, 0, shape.cellWidth, shape.cellHeight, 0, 0, shape.cellWidth, shape.cellHeight)
  return ctx.getImageData(0, 0, shape.cellWidth, shape.cellHeight)
}

/**
 * The feet box, taken from the picture: the lowest rows that are not empty,
 * narrowed to the pixels that actually carry colour. A wide cart blocks like a
 * cart, a thin broom like a broom, without anyone typing a number.
 */
export function feetFromPixels(pixels: ImageData, kind: SheetKind): Box {
  const { width, height, data } = pixels
  const alphaAt = (x: number, y: number): number => data[(y * width + x) * 4 + 3]

  // Start from the bottom and climb until a row has colour in it.
  let bottom = -1
  for (let y = height - 1; y >= 0; y--) {
    let found = false
    for (let x = 0; x < width; x++) {
      if (alphaAt(x, y) > 24) {
        found = true
        break
      }
    }
    if (found) {
      bottom = y
      break
    }
  }
  if (bottom < 0) return defaultFeet(kind)

  // The rows above the lowest one that still belong to the base of the shape:
  // the bottom fifth of the cell, never more than the whole thing.
  const band = Math.max(2, Math.round(height / 6))
  const top = Math.max(0, bottom - band + 1)

  let left = width
  let right = -1
  for (let y = top; y <= bottom; y++) {
    for (let x = 0; x < width; x++) {
      if (alphaAt(x, y) > 24) {
        if (x < left) left = x
        if (x > right) right = x
      }
    }
  }
  if (right < 0) return defaultFeet(kind)

  const box: Box = {
    x: left,
    y: top,
    w: Math.max(1, right - left + 1),
    h: Math.max(1, bottom - top + 1)
  }
  // A box that fills the whole cell blocks like a wall: trim it a little.
  box.w = Math.min(box.w, TILE_SIZE)
  box.h = Math.min(box.h, CHARACTER_HEIGHT)
  return box
}

/** Reads a PNG, decides what it is, and measures how it stands. */
export async function importSheet(png: string): Promise<ImportResult> {
  const check = checkSheet(png)
  if (!check.ok) return { ok: false, problem: check.problem }
  const image = await loadImage(png)
  if (!image) return { ok: false, problem: { reason: 'unreadable' } }
  const pixels = framePixels(image, check.shape.kind)
  const feet = pixels ? feetFromPixels(pixels, check.shape.kind) : defaultFeet(check.shape.kind)
  const result: ImportedSheet = {
    kind: check.shape.kind,
    width: check.shape.width,
    height: check.shape.height,
    feet
  }
  return { ok: true, sheet: result }
}

/** The decoded picture of a sheet, or null while it is still loading. */
export function sheetImage(id: string, png: string): HTMLImageElement | null {
  const key = keyOf(id, png)
  if (broken.has(key)) return null
  const ready = images.get(key)
  if (ready) return ready.complete && ready.naturalWidth > 0 ? ready : null
  const image = new Image()
  image.onload = () => images.set(key, image)
  image.onerror = () => broken.add(key)
  image.src = png
  return null
}

/**
 * Calls back once the picture is decoded — today, if it already is. A sheet has
 * just been imported when it has no picture yet, and a button that stays an
 * empty square until the palette is rebuilt is a sheet somebody thinks is lost.
 */
export function whenSheetImage(
  id: string,
  png: string,
  ready: (image: HTMLImageElement) => void
): void {
  const key = keyOf(id, png)
  if (broken.has(key)) return
  const known = images.get(key)
  if (known) {
    if (known.complete && known.naturalWidth > 0) ready(known)
    return
  }
  const image = new Image()
  image.onload = () => {
    images.set(key, image)
    ready(image)
  }
  image.onerror = () => broken.add(key)
  image.src = png
}

/**
 * A picture is a PNG of any size and it shares the cache with the sheets: the
 * same lazy load, the same refusal to try a broken file twice.
 */
export function pictureImage(picture: { id: string; png: string }): HTMLImageElement | null {
  return sheetImage(picture.id, picture.png)
}

/** Loads every sheet of a project before the first frame is drawn. */
export async function preloadSheets(sheets: Array<{ id: string; png: string }>): Promise<void> {
  await Promise.all(
    sheets.map(async (sheet) => {
      const key = keyOf(sheet.id, sheet.png)
      if (images.has(key) || broken.has(key)) return
      const image = await loadImage(sheet.png)
      if (image) images.set(key, image)
      else broken.add(key)
    })
  )
}

/** Forgets everything: only the tests and a full reload need this. */
export function forgetSheets(): void {
  images.clear()
  broken.clear()
}
