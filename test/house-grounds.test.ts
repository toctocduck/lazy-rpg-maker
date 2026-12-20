// The grounds of a house and of a yard: sixteen of them, appended after every
// ground that came before. What is proved here is what a saved map depends on —
// the numbers of the old grounds do not move — and what the palette depends on:
// every ground has a drawing, no two grounds share a name, a ground paints every
// pixel of its cell (a ground is one picture and cannot borrow the floor beneath
// it, so a hole in the drawing would show the black behind the map), and the new
// walls and furniture stop the way in every pixel of their cell.
//
// There is no canvas in this environment, so the drawing is recorded: every
// fillRect lands in a list, and the list is replayed into a grid of colours.

import { describe, expect, it } from 'vitest'

import { TILES } from '../src/shared/doc'
import { TILE_DRAWINGS, TILE_VARIANTS, tileImage } from '../src/shared/art'
import { blockedPixels, tileMask } from '../src/shared/collision'
import { PALETTE } from '../src/shared/palette'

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

const indexOf = (name: string): number => {
  const index = TILES.findIndex((tile) => tile.name === name)
  expect(index, name).toBeGreaterThan(-1)
  return index
}

const pictureOf = (name: string, variant = 0): string =>
  JSON.stringify((tileImage(indexOf(name), variant, 0, 'spring') as unknown as Recorded).ops)

/** The pixels of the cell a drawing actually paints, edges of the cell excluded. */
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

// The twenty-six grounds the palette had before this one grew, in the order their
// numbers were written into every saved map. Written out by hand on purpose: a
// list read back out of TILES would prove nothing.
const BEFORE: Array<[string, number]> = [
  ['Grass', 0],
  ['Tall grass', 1],
  ['Path', 2],
  ['Sand', 3],
  ['Water', 4],
  ['Stone', 5],
  ['Wall', 6],
  ['Tree', 7],
  ['Flowers', 8],
  ['Roof', 9],
  ['Bridge', 10],
  ['Bush', 11],
  ['Rock', 12],
  ['Soil', 13],
  ['Asphalt', 14],
  ['Sidewalk', 15],
  ['Wall 2', 16],
  ['Brown rock', 17],
  ['Dark rock', 18],
  ['White rock', 19],
  ['Railing start', 20],
  ['Railing middle', 21],
  ['Railing end', 22],
  ['Cliff face', 23],
  ['Cliff with bones', 24],
  ['Cliff with fossils', 25]
]

const NEW: Array<[string, number, boolean]> = [
  ['Wood floor', 26, false],
  ['Tile floor', 27, false],
  ['Carpet', 28, false],
  ['Brick wall', 29, true],
  ['Plaster wall', 30, true],
  ['Window wall', 31, true],
  ['Bed', 32, true],
  ['Table', 33, true],
  ['Shelf', 34, true],
  ['Counter', 35, true],
  ['Chair', 36, false],
  ['Fireplace', 37, true],
  ['Cobbles', 38, false],
  ['Gravel', 39, false],
  ['Hedge', 40, true],
  ['Fence', 41, true]
]

// The signature grounds of a scenario, appended after the yard: the fire of the
// inferno and its aftermath, the winter, the castle, the machine, the dream, the
// river and the infernal room. They have a test file of their own; what matters
// here is that they are after the yard and that they moved nothing.
const APPENDED: Array<[string, number]> = [
  ['Lava', 42],
  ['Embers', 43],
  ['Scorched ground', 44],
  ['Ash', 45],
  ['Ice', 46],
  ['Snow field', 47],
  ['Crystal floor', 48],
  ['Circuit floor', 49],
  ['Cloud floor', 50],
  ['Marsh', 51],
  ['Reeds', 52],
  ['Flesh floor', 53]
]

/** The floors: the walkable grounds a map is painted over in areas. */
const FLOORS = ['Wood floor', 'Tile floor', 'Carpet', 'Cobbles', 'Gravel']

describe('the grounds of a house and of a yard', () => {
  it('are sixteen, after every ground that came before them', () => {
    expect(TILES.length).toBe(BEFORE.length + NEW.length + APPENDED.length)
    for (const [name, index, solid] of NEW) {
      expect(indexOf(name), name).toBe(index)
      expect(TILES[index].solid, name).toBe(solid)
    }
  })

  it('leaves the number of every older ground where it was', () => {
    for (const [name, index] of BEFORE) {
      expect(TILES[index]?.name, `${name} at ${index}`).toBe(name)
    }
  })

  it('has a drawing for every ground, and no two grounds share a name', () => {
    expect(new Set(TILES.map((tile) => tile.name)).size).toBe(TILES.length)
    expect(TILE_DRAWINGS.length).toBe(TILES.length)
    TILES.forEach((tile, index) => {
      expect(typeof TILE_DRAWINGS[index], tile.name).toBe('function')
    })
  })

  it('paints every pixel of the cell, so no ground shows the black behind the map', () => {
    installRecordingCanvas()
    for (const [name] of NEW) {
      expect(paintedPixels(name).size, name).toBe(TILE * TILE)
    }
  })

  it('fills the cell with the mask of every new solid, and leaves the walkable ones free', () => {
    for (const [name, , solid] of NEW) {
      const blocked = blockedPixels(tileMask(indexOf(name)))
      if (solid) expect(blocked, name).toBe(TILE * TILE)
      else expect(blocked, name).toBe(0)
    }
  })

  it('gives every floor more than one drawing, so two hundred cells are not one stamp', () => {
    installRecordingCanvas()
    expect(TILE_VARIANTS).toBeGreaterThan(1)
    for (const name of [...FLOORS, 'Chair']) {
      const pictures = new Set<string>()
      for (let variant = 0; variant < TILE_VARIANTS; variant++) pictures.add(pictureOf(name, variant))
      expect(pictures.size, name).toBeGreaterThan(1)
    }
  })

  it('draws the two plaster walls as different walls, and the window as a window', () => {
    installRecordingCanvas()
    const pictures = ['Plaster wall', 'Window wall', 'Wall', 'Wall 2'].map((name) => pictureOf(name))
    expect(new Set(pictures).size).toBe(4)
  })

  // A fireplace is built out of the same brick as a brick wall — that is what
  // makes the two read as one house — and neither of them is the red of a roof.
  it('builds the fireplace out of the brick of the wall, and not out of the roof', () => {
    installRecordingCanvas()
    const coloursOf = (name: string): Set<string> =>
      new Set(
        (tileImage(indexOf(name), 0, 0, 'spring') as unknown as Recorded).ops.map((op) => op.colour)
      )
    const wall = coloursOf('Brick wall')
    const fire = coloursOf('Fireplace')
    expect(wall.has(PALETTE.brick), 'the brick of the wall').toBe(true)
    expect(fire.has(PALETTE.brick), 'the brick of the fireplace').toBe(true)
    expect(wall.has(PALETTE.roof), 'the red of the roof in the wall').toBe(false)
    expect(fire.has(PALETTE.roof), 'the red of the roof in the fireplace').toBe(false)
  })
})
