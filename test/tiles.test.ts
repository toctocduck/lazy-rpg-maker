// Grounds are painted over whole maps. Twenty cells of the same ground side by
// side have to read as one surface: a line that leaves a cell and carries on into
// the next one draws the grid of the map over the picture, and a floor made of a
// lattice is the one thing a player notices before anything else.
//
// There is no canvas in this environment, so the drawing is recorded: every
// fillRect lands in a list, and the list is replayed into a grid of colours.

import { describe, expect, it } from 'vitest'

import { TILES } from '../src/shared/doc'
import { tileImage, tileVariantAt } from '../src/shared/art'

interface Op {
  x: number
  y: number
  w: number
  h: number
  colour: string
}

interface Recorded {
  ops: Op[]
  getContext: () => unknown
}

const TILE = 16
const COLS = 6
const ROWS = 6

function installRecordingCanvas(): void {
  const world = globalThis as unknown as { document?: unknown }
  world.document = {
    createElement: (): Recorded => {
      const canvas: Recorded = { ops: [], getContext: () => undefined }
      const ctx = {
        imageSmoothingEnabled: false,
        fillStyle: '#000000',
        fillRect(x: number, y: number, w: number, h: number): void {
          canvas.ops.push({ x, y, w, h, colour: String(ctx.fillStyle) })
        },
        getImageData: () => ({ data: new Uint8ClampedArray(0) }),
        putImageData: () => undefined
      }
      canvas.getContext = () => ctx
      return canvas
    }
  }
}

/** A field of one ground, painted the way `drawGround` paints a map. */
function field(value: number): string[][] {
  const pixels: string[][] = Array.from({ length: ROWS * TILE }, () =>
    Array.from({ length: COLS * TILE }, () => '')
  )
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const image = tileImage(value, tileVariantAt(col, row), 0, 'spring') as unknown as Recorded
      const left = col * TILE
      const top = row * TILE
      for (const op of image.ops) {
        for (let y = 0; y < op.h; y++) {
          for (let x = 0; x < op.w; x++) {
            pixels[top + op.y + y][left + op.x + x] = op.colour
          }
        }
      }
    }
  }
  return pixels
}

function commonest(pixels: string[][]): string {
  const count = new Map<string, number>()
  for (const row of pixels) {
    for (const colour of row) count.set(colour, (count.get(colour) ?? 0) + 1)
  }
  let best = ''
  let most = -1
  for (const [colour, n] of count) {
    if (n > most) {
      most = n
      best = colour
    }
  }
  return best
}

/** The longest run of one colour down a column or across a row, base excluded. */
function longestLine(pixels: string[][]): { length: number; colour: string; where: string } {
  const base = commonest(pixels)
  let best = { length: 0, colour: '', where: '' }
  const walk = (line: string[], where: string): void => {
    let run = 0
    let colour = ''
    line.forEach((pixel, i) => {
      if (pixel === colour && pixel !== base) {
        run++
      } else {
        run = 1
        colour = pixel
      }
      if (pixel !== base && run > best.length) best = { length: run, colour: pixel, where: `${where} ${i}` }
    })
  }
  for (let x = 0; x < COLS * TILE; x++) walk(pixels.map((row) => row[x]), `column ${x}`)
  for (let y = 0; y < ROWS * TILE; y++) walk(pixels[y], `row ${y}`)
  return best
}

/**
 * The grounds, by the names of the palette: the ones a map is painted with. A
 * wall, a roof and a bridge carry their own courses on purpose, and a tree or a
 * rock is one cell of scenery, not a floor.
 */
const PAINTED = ['Grass', 'Tall grass', 'Path', 'Sand', 'Water', 'Stone', 'Flowers', 'Soil', 'Asphalt', 'Sidewalk']

const GROUNDS: Array<[string, number]> = TILES.map((tile, index) => [tile.name, index] as [string, number]).filter(
  ([name]) => PAINTED.includes(name)
)

/** Two cells in a row of one colour: the point where a mark becomes a line. */
const LONGEST_ALLOWED = TILE * 2

describe('a ground painted over a map', () => {
  it('has no line running from one cell into the next', () => {
    installRecordingCanvas()
    const offenders: string[] = []
    for (const [name, value] of GROUNDS) {
      const line = longestLine(field(value))
      if (line.length >= LONGEST_ALLOWED) {
        offenders.push(`${name}: ${line.length} pixels of ${line.colour} at ${line.where}`)
      }
    }
    expect(offenders).toEqual([])
  })
})
