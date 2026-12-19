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
            // A canvas clips what falls outside it; the recording has to do the
            // same, or a drawing that deliberately runs over the edge of its cell
            // — a cobble that goes on into the cell beside it — would write into
            // a row that does not exist.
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

/**
 * The grounds, by the names of the palette: the ones a map is painted with. A
 * wall, a roof and a bridge carry their own courses on purpose, and a tree or a
 * rock is one cell of scenery, not a floor. The plank floor is with the bridge —
 * a deck keeps its boards, eight pixels apart, and eight divides sixteen — so it
 * is not in this list either; the tile floor, the carpet, the cobbles and the
 * gravel are, and they are built out of short marks to pass it.
 */
const PAINTED = [
  'Grass',
  'Tall grass',
  'Path',
  'Sand',
  'Water',
  'Stone',
  'Flowers',
  'Soil',
  'Asphalt',
  'Sidewalk',
  'Tile floor',
  'Carpet',
  'Cobbles',
  'Gravel'
]

const GROUNDS: Array<[string, number]> = TILES.map((tile, index) => [tile.name, index] as [string, number]).filter(
  ([name]) => PAINTED.includes(name)
)

/** Two cells in a row of one colour: the point where a mark becomes a line. */
const LONGEST_ALLOWED = TILE * 2

describe('the rock and the railing', () => {
  const NAMES = ['Brown rock', 'Dark rock', 'White rock', 'Railing start', 'Railing middle', 'Railing end']

  const indexOf = (name: string): number => {
    const index = TILES.findIndex((tile) => tile.name === name)
    expect(index, name).toBeGreaterThan(-1)
    return index
  }

  /** The picture of one ground, as the list of rectangles that painted it. */
  const pictureOf = (name: string): string =>
    JSON.stringify((tileImage(indexOf(name), 0, 0, 'spring') as unknown as Recorded).ops)

  it('are six solid grounds, after every ground that came before them', () => {
    const last = indexOf('Wall 2')
    for (const name of NAMES) {
      expect(indexOf(name), name).toBeGreaterThan(last)
      expect(TILES[indexOf(name)].solid, name).toBe(true)
    }
  })

  it('fill the cell they stand in, so nothing of the map shows through', () => {
    installRecordingCanvas()
    for (const name of NAMES) {
      const covered = new Set<string>()
      for (const op of (tileImage(indexOf(name), 0, 0, 'spring') as unknown as Recorded).ops) {
        for (let y = 0; y < op.h; y++) {
          for (let x = 0; x < op.w; x++) covered.add(`${op.x + x},${op.y + y}`)
        }
      }
      expect(covered.size, name).toBe(TILE * TILE)
    }
  })

  // The three pieces of a railing are one row: the post at one end, the rail in
  // the middle, the post that closes it. One picture repeated is a fence with a
  // post every sixteen pixels, which is not a fence.
  it('draws three different pieces of railing', () => {
    installRecordingCanvas()
    const pieces = ['Railing start', 'Railing middle', 'Railing end'].map(pictureOf)
    expect(new Set(pieces).size).toBe(3)
  })

  // Two rock faces that paint the cell the same colour are one material in two
  // names: the brown cliff, the grey of the cave and the white of the castle
  // have to arrive as three different stones.
  it('keeps the three faces of rock apart in colour', () => {
    installRecordingCanvas()
    const bases = ['Brown rock', 'Dark rock', 'White rock'].map((name) => commonest(field(indexOf(name))))
    expect(new Set(bases).size).toBe(3)
  })
})

// The mountain is the other half of the rock: not a wall of blocks but a face
// that broke where it broke. It has the three jobs the bricks do not — it must
// fill the cell, it must not repeat, and it must not draw the grid of the map,
// which is the one thing the courses of a block do on purpose.
describe('the mountain of rock', () => {
  const NAMES = ['Cliff face', 'Cliff with bones', 'Cliff with fossils']

  const indexOf = (name: string): number => {
    const index = TILES.findIndex((tile) => tile.name === name)
    expect(index, name).toBeGreaterThan(-1)
    return index
  }

  it('is three solid grounds after the railing, and they fill the cell', () => {
    const last = indexOf('Railing end')
    for (const name of NAMES) {
      expect(indexOf(name), name).toBeGreaterThan(last)
      expect(TILES[indexOf(name)].solid, name).toBe(true)
    }
    installRecordingCanvas()
    for (const name of NAMES) {
      const covered = new Set<string>()
      for (const op of (tileImage(indexOf(name), 0, 0, 'spring') as unknown as Recorded).ops) {
        for (let y = 0; y < op.h; y++) {
          for (let x = 0; x < op.w; x++) covered.add(`${op.x + x},${op.y + y}`)
        }
      }
      expect(covered.size, name).toBe(TILE * TILE)
    }
  })

  it('is one cliff with two marks in it, so the three are three pictures', () => {
    installRecordingCanvas()
    const pictures = NAMES.map(
      (name) => JSON.stringify((tileImage(indexOf(name), 0, 0, 'spring') as unknown as Recorded).ops)
    )
    expect(new Set(pictures).size).toBe(3)
    // The two with something in them are the plain face plus a few marks: not
    // two other materials painted in the same brown.
    const plain = (tileImage(indexOf('Cliff face'), 0, 0, 'spring') as unknown as Recorded).ops.length
    for (const name of NAMES.slice(1)) {
      const ops = (tileImage(indexOf(name), 0, 0, 'spring') as unknown as Recorded).ops
      expect(ops.length, name).toBeGreaterThan(plain)
      expect(ops.length - plain, name).toBeLessThan(20)
    }
  })

  it('draws no line from one cell into the next, unlike a wall of blocks', () => {
    installRecordingCanvas()
    for (const name of NAMES) {
      const line = longestLine(field(indexOf(name)))
      expect(line.length, `${name}: ${line.length} pixels of ${line.colour} at ${line.where}`).toBeLessThan(
        LONGEST_ALLOWED
      )
    }
  })

  it('differs from a cell to its neighbour, so a mountainside is not a stamp', () => {
    installRecordingCanvas()
    const value = indexOf('Cliff face')
    const faces = new Set<string>()
    for (let variant = 0; variant < 6; variant++) {
      const image = tileImage(value, variant, 0, 'spring') as unknown as Recorded
      faces.add(JSON.stringify(image.ops))
    }
    expect(faces.size).toBe(6)
  })
})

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
