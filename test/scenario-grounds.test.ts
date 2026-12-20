// The signature grounds of a scenario: the fire of the inferno, the aftermath of it,
// the winter, the castle, the machine, the dream, the river and the infernal room.
// Twelve of them, appended after every ground that came before.
//
// What is proved here is what a saved map depends on — the numbers of the old grounds
// do not move, and the new ones are 42 to 53 — and what a floor depends on: a ground
// paints every pixel of its cell (a ground is one picture and cannot borrow the floor
// beneath it), a ground that blocks fills the cell of its mask and the one you walk on
// blocks nothing, and no floor draws a line from one cell into the next.
//
// There is no canvas in this environment, so the drawing is recorded: every fillRect
// lands in a list, and the list is replayed into a grid of colours.

import { describe, expect, it } from 'vitest'

import { TILE_INDEX, TILES } from '../src/shared/doc'
import { TILE_DRAWINGS, TILE_VARIANTS, tileImage, tileVariantAt } from '../src/shared/art'
import { MASK_AREA, blockedPixels, tileMask } from '../src/shared/collision'

const TILE = 16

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

/** The twelve grounds, by hand, in the order their numbers were written. */
const NEW: Array<[string, number, boolean]> = [
  ['Lava', 42, true],
  ['Embers', 43, false],
  ['Scorched ground', 44, false],
  ['Ash', 45, false],
  ['Ice', 46, false],
  ['Snow field', 47, false],
  ['Crystal floor', 48, false],
  ['Circuit floor', 49, false],
  ['Cloud floor', 50, false],
  ['Marsh', 51, false],
  ['Reeds', 52, true],
  ['Flesh floor', 53, false]
]

const indexOf = (name: string): number => {
  const index = TILES.findIndex((tile) => tile.name === name)
  expect(index, name).toBeGreaterThan(-1)
  return index
}

/** The pixels of the cell a drawing actually paints, the edges included. */
function paintedPixels(name: string): Set<string> {
  const covered = new Set<string>()
  for (const op of (tileImage(indexOf(name), 0, 0, 'spring') as unknown as Recorded).ops) {
    for (let y = 0; y < op.h; y++) {
      for (let x = 0; x < op.w; x++) {
        const px = op.x + x
        const py = op.y + y
        if (px < 0 || py < 0 || px >= TILE || py >= TILE) continue
        covered.add(`${px},${py}`)
      }
    }
  }
  return covered
}

// The field of cells the lattice test paints, in cells.
const COLS = 6
const ROWS = 6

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
            const row = top + op.y + y
            const col = left + op.x + x
            if (row < 0 || col < 0 || row >= ROWS * TILE || col >= COLS * TILE) continue
            pixels[row][col] = op.colour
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

/** Two cells in a row of one colour: the point where a mark becomes a line. */
const LONGEST_ALLOWED = TILE * 2

describe('the grounds that give a scenario its signature', () => {
  it('are twelve, from 42 to 53, and the grounds before them keep their numbers', () => {
    expect(TILES.length).toBe(54)
    for (const [name, index, solid] of NEW) {
      expect(TILES[index]?.name, `${name} at ${index}`).toBe(name)
      expect(TILES[index].solid, name).toBe(solid)
    }
    // The first ground is the lawn it always was and the last of the yard is still
    // forty-one: every map painted before today reads the same.
    expect(TILES[0].name).toBe('Grass')
    expect(TILES[41].name).toBe('Fence')
  })

  it('has a name of its own, a drawing for every ground, and a number in TILE_INDEX', () => {
    expect(new Set(TILES.map((tile) => tile.name)).size).toBe(TILES.length)
    expect(TILE_DRAWINGS.length).toBe(TILES.length)
    TILES.forEach((tile, index) => {
      expect(typeof TILE_DRAWINGS[index], tile.name).toBe('function')
    })
    const named: Array<[keyof typeof TILE_INDEX, string]> = [
      ['lava', 'Lava'],
      ['embers', 'Embers'],
      ['scorched', 'Scorched ground'],
      ['ash', 'Ash'],
      ['ice', 'Ice'],
      ['snow', 'Snow field'],
      ['crystal', 'Crystal floor'],
      ['circuit', 'Circuit floor'],
      ['cloud', 'Cloud floor'],
      ['marsh', 'Marsh'],
      ['reeds', 'Reeds'],
      ['flesh', 'Flesh floor']
    ]
    for (const [key, name] of named) {
      expect(TILES[TILE_INDEX[key]]?.name, key).toBe(name)
      expect(TILE_INDEX[key], key).toBe(indexOf(name))
    }
  })

  it('paints every pixel of its cell, so no ground shows the black behind the map', () => {
    installRecordingCanvas()
    for (const [name] of NEW) {
      expect(paintedPixels(name).size, name).toBe(TILE * TILE)
    }
  })

  it('blocks with the whole cell when it is solid, and with nothing when it is not', () => {
    for (const [name, index, solid] of NEW) {
      const blocked = blockedPixels(tileMask(index))
      if (solid) expect(blocked, name).toBe(MASK_AREA)
      else expect(blocked, name).toBe(0)
    }
  })

  // A floor is a surface, not a lattice: twenty cells of a ground with a line across
  // them draw the grid of the map over the picture. The fire and the reeds fill their
  // cell, so a field of them has no base to run a line beside — the test measures the
  // marks that are not the commonest colour, and a plate of crust is a plate.
  it('is a surface and not a lattice: no mark runs from one cell into the next', () => {
    installRecordingCanvas()
    const offenders: string[] = []
    for (const [name] of NEW) {
      const line = longestLine(field(indexOf(name)))
      if (line.length >= LONGEST_ALLOWED) {
        offenders.push(`${name}: ${line.length} pixels of ${line.colour} at ${line.where}`)
      }
    }
    expect(offenders).toEqual([])
  })

  // A field of forty cells of one drawing is a stamp. Every one of these grounds asks
  // the variant for its own marks, so two cells side by side are not the same cell.
  it('gives a field more than one drawing, so forty cells are not one stamp', () => {
    installRecordingCanvas()
    expect(TILE_VARIANTS).toBeGreaterThan(1)
    for (const [name] of NEW) {
      const pictures = new Set<string>()
      for (let variant = 0; variant < TILE_VARIANTS; variant++) {
        pictures.add(JSON.stringify((tileImage(indexOf(name), variant, 0, 'spring') as unknown as Recorded).ops))
      }
      expect(pictures.size, name).toBeGreaterThan(1)
    }
  })
})
