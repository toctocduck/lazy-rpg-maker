// The drawings of the characters, seen from the side: a character facing right
// must be the same character as facing left, mirrored, and the front of a vehicle
// must be at the front. There is no canvas in this environment, so the drawing is
// recorded: every fillRect lands in a list, and a mirrored context records the
// mirrored boxes.

import { beforeAll, describe, expect, it } from 'vitest'

import { DEFAULT_DOLL, DOLL_WIDTH, dollFrame } from '../src/shared/doll'
import { PALETTE } from '../src/shared/palette'
import { CHARACTERS, KIND_CATEGORY, isAnimated, type CharacterKind } from '../src/shared/doc'

interface Op {
  x: number
  y: number
  w: number
  h: number
  colour: string
}

interface Recorded {
  width: number
  height: number
  ops: Op[]
  getContext: () => unknown
}

const recorded: Recorded[] = []

/**
 * A canvas that paints nothing and remembers everything. The mirror that
 * `characterImage` applies for the right-hand view is a translate and a scale, so
 * both are kept here as a small transform and the recorded boxes come out already
 * flipped.
 */
function installRecordingCanvas(): void {
  const world = globalThis as unknown as { document?: unknown }
  world.document = {
    createElement: (): Recorded => {
      const canvas: Recorded = {
        width: 0,
        height: 0,
        ops: [],
        getContext: () => undefined
      }
      let scaleX = 1
      let shift = 0
      const ctx = {
        imageSmoothingEnabled: false,
        fillStyle: '#000000',
        fillRect(x: number, y: number, w: number, h: number): void {
          const left = scaleX === 1 ? x + shift : shift - x - w
          canvas.ops.push({ x: left, y, w, h, colour: String(ctx.fillStyle) })
        },
        translate(x: number): void {
          shift += x * scaleX
        },
        scale(x: number): void {
          scaleX *= x
        }
      }
      canvas.getContext = () => ctx
      recorded.push(canvas)
      return canvas
    }
  }
}

type CharacterImage = (
  kind: string,
  direction?: 'down' | 'left' | 'right' | 'up',
  step?: number
) => Recorded

type PortalImage = (
  kind: string,
  frame?: number,
  direction?: 'down' | 'left' | 'right' | 'up'
) => Recorded

let characterImage: CharacterImage
let portalImage: PortalImage
let seatLine: number

beforeAll(async () => {
  installRecordingCanvas()
  const art = await import('../src/shared/art')
  characterImage = art.characterImage as unknown as CharacterImage
  portalImage = art.portalImage as unknown as PortalImage
  seatLine = art.SEAT_LINE
})

/** The key of a box in one list, and the key the mirrored box takes in the other. */
function boxKey(op: Op, mirrored: boolean): string {
  const x = mirrored ? 16 - op.x - op.w : op.x
  return `${x},${op.y},${op.w},${op.h},${op.colour}`
}

function census(ops: Op[], mirrored: boolean): string[] {
  return ops.map((op) => boxKey(op, mirrored)).sort()
}

const KINDS = ['hero', 'farmer', 'mage', 'horse', 'scooter', 'ebike']

describe('a character seen from the two sides', () => {
  it('draws the right-hand view as the mirror of the left-hand one', () => {
    for (const kind of KINDS) {
      const left = characterImage(kind, 'left', 0)
      const right = characterImage(kind, 'right', 0)
      expect(left.ops.length).toBeGreaterThan(6)
      // Every box of the right view is a box of the left view, flipped.
      expect(census(right.ops, false), kind).toEqual(census(left.ops, true))
    }
  })

  it('keeps the three steps of a walk apart', () => {
    // The people and the horse walk; a scooter and a bike have nothing to move in
    // a side view, and their steps are the same drawing on purpose.
    for (const kind of ['hero', 'farmer', 'mage', 'horse']) {
      const still = census(characterImage(kind, 'left', 0).ops, false)
      const first = characterImage(kind, 'left', 1)
      expect(first.ops.length).toBeGreaterThan(0)
      expect(census(first.ops, false), kind).not.toEqual(still)
      // A second call is the same frame, from the cache of the drawings.
      expect(characterImage(kind, 'left', 1)).toBe(first)
    }
  })
})

/** How much of the cell a drawing paints, in pixels. */
function painted(ops: Op[]): number {
  return ops.reduce((sum, op) => sum + op.w * op.h, 0)
}

/** The widest box of a drawing: the head of an arrow, on the side it points to. */
function widest(ops: Op[]): Op {
  return ops.reduce((one, other) => (other.w * other.h > one.w * one.h ? other : one))
}

describe('the way out of the picture', () => {
  it('paints an arrow and no ground under it', () => {
    const arrow = portalImage('edge')
    // The ground the maker painted stays visible: a tile of sand under the hero's
    // feet said something false about the scene.
    expect(painted(arrow.ops)).toBeLessThan((16 * 16) / 2)
    expect(arrow.ops.some((one) => one.w >= 16 && one.h >= 16)).toBe(false)
  })

  it('points out of the map, on the side the portal sits on', () => {
    const up = widest(portalImage('edge', 0, 'up').ops)
    const down = widest(portalImage('edge', 0, 'down').ops)
    const left = widest(portalImage('edge', 0, 'left').ops)
    const right = widest(portalImage('edge', 0, 'right').ops)
    expect(up.y).toBeLessThan(8)
    expect(down.y).toBeGreaterThan(8)
    expect(left.x).toBeLessThan(8)
    expect(right.x).toBeGreaterThan(8)
    // And it stays in the middle of the cell across the way it points.
    expect(Math.abs(up.x + up.w / 2 - 8)).toBeLessThan(1)
    expect(Math.abs(left.y + left.h / 2 - 8)).toBeLessThan(1)
  })

  it('keeps the four arrows apart, and gives the same door back', () => {
    expect(portalImage('edge', 0, 'up')).not.toBe(portalImage('edge', 0, 'down'))
    expect(portalImage('edge', 0, 'up')).toBe(portalImage('edge', 0, 'up'))
    // A door is the same drawing whichever way it is walked through.
    expect(portalImage('door', 0, 'up')).toBe(portalImage('door', 0, 'left'))
  })
})

describe('a chair, in the four ways it can be turned', () => {
  // A chair is the one piece of furniture with a facing, because somebody sits on
  // it: the direction of the chair is the way the sitter looks, so the four views
  // are three drawings and a mirror.
  it('is drawn three times, and the right-hand view is the mirror of the left', () => {
    const down = census(characterImage('chair', 'down').ops, false).join('|')
    const up = census(characterImage('chair', 'up').ops, false).join('|')
    const left = census(characterImage('chair', 'left').ops, false).join('|')
    expect(new Set([down, up, left]).size).toBe(3)
    const right = census(characterImage('chair', 'right').ops, false)
    expect(right).toEqual(census(characterImage('chair', 'left').ops, true))
    expect(right.join('|')).not.toBe(left)
  })

  it('keeps the seat at the line the sitter is cut at, in every view', () => {
    // A chair with nothing at the seat line is a chair nobody sits on: some wood
    // of every view has to cross it, which is where the legs of the sitter stop.
    for (const direction of ['down', 'up', 'left'] as const) {
      const crosses = characterImage('chair', direction).ops.some(
        (op) => op.y < seatLine && op.y + op.h >= seatLine
      )
      expect(crosses, direction).toBe(true)
    }
  })
})

describe('a window on a wall', () => {
  it('fills the cell it hangs on and never the row above', () => {
    // The canvas is taller than a cell, because a walker stands on his feet: the
    // window is the one drawing that must stay inside the bottom sixteen rows,
    // or it hangs over the roof of the house it is nailed to.
    const drawing = characterImage('window', 'down', 0)
    const top = Math.min(...drawing.ops.map((op) => op.y))
    const bottom = Math.max(...drawing.ops.map((op) => op.y + op.h))
    expect(top).toBeGreaterThanOrEqual(8)
    expect(bottom).toBeLessThanOrEqual(24)
  })

  it('lays no shadow on the ground, and is not animated', () => {
    const still = census(characterImage('window', 'down', 0).ops, false)
    const second = census(characterImage('window', 'down', 1).ops, false)
    expect(second).toEqual(still)
  })
})

describe('the ANIMATED flag', () => {
  it('gives every animated kind two idle frames, and the others one', () => {
    for (const kind of Object.keys(CHARACTERS) as CharacterKind[]) {
      const still = census(characterImage(kind, 'down', 0).ops, false)
      const second = census(characterImage(kind, 'down', 1).ops, false)
      if (isAnimated(kind)) {
        expect(second, `${kind}: animated but frame 1 equals frame 0`).not.toEqual(still)
      } else {
        expect(second, `${kind}: not animated but frame 1 differs`).toEqual(still)
      }
    }
  })

  it('keeps rock, reef and lighthouse still, and animates the living things', () => {
    for (const kind of ['rock', 'reef', 'lighthouse', 'sign', 'chest', 'tv'] as CharacterKind[]) {
      expect(isAnimated(kind)).toBe(false)
    }
    for (const kind of ['hero', 'cat', 'horse', 'boat', 'tree', 'gem', 'slime'] as CharacterKind[]) {
      expect(isAnimated(kind)).toBe(true)
    }
  })
})

describe('the animated grounds', () => {
  it('moves grass, tall grass, flowers and water between the two frames, and leaves stone still', async () => {
    const art = await import('../src/shared/art')
    const tileImage = art.tileImage as unknown as (
      value: number,
      variant?: number,
      frame?: number
    ) => Recorded
    const censusOf = (ops: Op[]): string[] => ops.map((op) => `${op.x},${op.y},${op.w},${op.h},${op.colour}`).sort()
    for (const tile of [0, 1, 8, 4]) {
      const still = censusOf(tileImage(tile, 0, 0).ops)
      const second = censusOf(tileImage(tile, 0, 1).ops)
      expect(second, `tile ${tile}: frame 1 should differ from frame 0`).not.toEqual(still)
    }
    const stone0 = censusOf(tileImage(5, 0, 0).ops)
    expect(censusOf(tileImage(5, 0, 1).ops)).toEqual(stone0)
  })
})

describe('the front of a vehicle is at the front', () => {
  /** Where the boxes of one colour sit, left edge and right edge together. */
  function span(kind: string, colour: string, rows: [number, number]): [number, number] {
    const ops = characterImage(kind, 'left', 0).ops.filter(
      (op) => op.colour === colour && op.y >= rows[0] && op.y <= rows[1]
    )
    expect(ops.length, `${kind}: no ${colour} in rows ${rows[0]} to ${rows[1]}`).toBeGreaterThan(0)
    const left = Math.min(...ops.map((op) => op.x))
    const right = Math.max(...ops.map((op) => op.x + op.w - 1))
    return [left, right]
  }

  it('puts the handlebar of the scooter in front of the rider', () => {
    // The bar is ink, and the rider faces left: it must sit in the left half.
    const [left, right] = span('scooter', PALETTE.ink, [6, 9])
    expect(left).toBeLessThanOrEqual(2)
    expect(right).toBeLessThanOrEqual(7)
  })

  it('puts the bag of the courier behind the rider', () => {
    // The band of the bag is gold, and a bag is carried on the rack: right half.
    const [left] = span('ebike', PALETTE.gold, [11, 16])
    expect(left).toBeGreaterThanOrEqual(8)
  })
})

describe('a doll, drawn frame by frame', () => {
  it('keeps the two sides as two drawings and not one', () => {
    // The left frame is drawn first on purpose: the right one used to be cached
    // under the same key, so this exact order handed out the left frame twice and
    // the hero walked right while facing left.
    const left = dollFrame(DEFAULT_DOLL, 'left', 0) as unknown as Recorded
    const right = dollFrame(DEFAULT_DOLL, 'right', 0) as unknown as Recorded
    expect(right).not.toBe(left)
    expect(census(right.ops, false)).toEqual(census(left.ops, true))
  })

  it('hands the same drawing back for the same side', () => {
    const first = dollFrame(DEFAULT_DOLL, 'right', 1)
    expect(dollFrame(DEFAULT_DOLL, 'right', 1)).toBe(first)
    expect((first as unknown as Recorded).ops.length).toBeGreaterThan(4)
    // Nothing is drawn past the frame it was given.
    for (const op of (first as unknown as Recorded).ops) {
      expect(op.x).toBeGreaterThanOrEqual(0)
      expect(op.x + op.w).toBeLessThanOrEqual(DOLL_WIDTH)
    }
  })
})

describe('a prop, standing where the hero can reach it', () => {
  it('keeps the signpost inside the cell it is placed on', () => {
    // Every drawing is twenty-four rows tall, and the bottom sixteen are the cell
    // the thing stands on. A board painted above them is a board the hero cannot
    // reach with the action key from the two sides.
    const sign = characterImage('sign', 'down', 0)
    expect(sign.ops.length).toBeGreaterThan(2)
    for (const op of sign.ops) expect(op.y).toBeGreaterThanOrEqual(8)
    // And it still stands on the ground of its own cell.
    expect(Math.max(...sign.ops.map((op) => op.y + op.h))).toBe(24)
  })
})

/**
 * The six things an errand can be about. A plectrum used to be drawn as a gem and
 * a tray of almonds as a table: a thing drawn as another thing is a thing the
 * player does not recognise. Each of them is its own drawing now, and these are
 * the reasons it reads as itself and not as the farmer who stands in for a kind
 * with no drawing of its own.
 */
const ERRANDS: CharacterKind[] = [
  'plectrum',
  'witch-gem',
  'sugared-almond',
  'raviolo',
  'sheet-music',
  'magic-mushroom'
]

/** The colour of every pixel of a drawing, by "x,y". */
function pixelsOf(ops: Op[]): Map<string, string> {
  const pixels = new Map<string, string>()
  for (const op of ops) {
    for (let y = op.y; y < op.y + op.h; y++) {
      for (let x = op.x; x < op.x + op.w; x++) pixels.set(`${x},${y}`, op.colour)
    }
  }
  return pixels
}

/** The left and right edge of the drawing on one row of the sprite. */
function rowSpan(ops: Op[], row: number): [number, number] | null {
  const boxes = ops.filter((op) => row >= op.y && row < op.y + op.h)
  if (!boxes.length) return null
  return [
    Math.min(...boxes.map((op) => op.x)),
    Math.max(...boxes.map((op) => op.x + op.w))
  ]
}

describe('the things an errand is about', () => {
  it('are characters of the palette, one drawing for each', () => {
    for (const kind of ERRANDS) {
      expect(CHARACTERS[kind], kind).toBeTruthy()
      expect(CHARACTERS[kind].name.trim(), kind).not.toBe('')
      expect(KIND_CATEGORY[kind], kind).toBe('prop')
      // Lying about, not walking: an errand object stays where it was put.
      expect(CHARACTERS[kind].moves, kind).toBe('still')
    }
  })

  it('draws itself, and not the farmer a missing drawing falls back to', () => {
    const fallback = census(characterImage('farmer', 'down', 0).ops, false)
    for (const kind of ERRANDS) {
      const drawing = characterImage(kind, 'down', 0)
      expect(drawing.ops.length, `${kind}: nothing drawn`).toBeGreaterThan(24)
      expect(census(drawing.ops, false), `${kind}: the farmer, not the thing`).not.toEqual(fallback)
    }
  })

  it('draws six different things, and none of them the blue crystal', () => {
    const seen = new Map<string, string>()
    const all: CharacterKind[] = [...ERRANDS, 'gem']
    for (const kind of all) {
      const key = census(characterImage(kind, 'down', 0).ops, false).join('|')
      const twin = seen.get(key)
      expect(twin ? `${kind} is drawn as ${twin}` : '', kind).toBe('')
      seen.set(key, kind)
    }
  })

  it('lies on the floor of its cell, inside the cell it stands on', () => {
    // Twenty-four rows, of which the bottom sixteen are the cell: an object painted
    // above them is an object the hero cannot reach with the action key.
    for (const kind of ERRANDS) {
      const drawing = characterImage(kind, 'down', 0)
      const top = Math.min(...drawing.ops.map((op) => op.y))
      const bottom = Math.max(...drawing.ops.map((op) => op.y + op.h))
      expect(top, kind).toBeGreaterThanOrEqual(8)
      expect(bottom, kind).toBeLessThanOrEqual(24)
      // And it does stand on the floor, not float: every one of them reaches it.
      expect(bottom, kind).toBeGreaterThanOrEqual(23)
    }
  })

  it('gives the plectrum the shape of a pick, with the hole to hold it by', () => {
    const plectrum = characterImage('plectrum', 'down', 0).ops
    const pixels = pixelsOf(plectrum)
    const rows = [...new Set(plectrum.map((op) => op.y))].sort((a, b) => a - b)
    const widths = rows.map((row) => {
      const span = rowSpan(plectrum, row)
      return span ? span[1] - span[0] : 0
    })
    const widest = Math.max(...widths)
    // A pick is a teardrop: broad at the shoulder, and two pixels of point at the
    // bottom. Broad at the bottom would be a pebble.
    expect(widths[0]).toBeLessThan(widest)
    expect(widths[widths.length - 1]).toBeLessThanOrEqual(2)
    expect(widths[widths.length - 2]).toBeLessThan(widest / 2)
    // The hole: a short run of ink with the shell of the pick on both sides of it,
    // on a row of its own. Ink on the rim would have the background beside it.
    let hole = false
    for (const y of rows) {
      const line = [...Array(16).keys()].map((x) => pixels.get(`${x},${y}`) ?? '')
      for (let x = 1; x < line.length - 1 && !hole; x++) {
        if (line[x] !== PALETTE.ink) continue
        let end = x
        while (line[end + 1] === PALETTE.ink) end++
        hole = line[x - 1] === PALETTE.cream && line[end + 1] === PALETTE.cream
        x = end
      }
      if (hole) break
    }
    expect(hole, 'no hole in the plectrum').toBe(true)
  })

  it('cuts the gem of the witch in facets, with a point at the bottom', () => {
    const gem = characterImage('witch-gem', 'down', 0).ops
    const colours = new Set(gem.map((op) => op.colour))
    expect(colours.has(PALETTE.robe)).toBe(true)
    expect(colours.has(PALETTE.robeLit)).toBe(true)
    // The girdle is the wide band; the drawing comes to a point under it.
    const rows = [...new Set(gem.map((op) => op.y))].sort((a, b) => a - b)
    const first = rowSpan(gem, rows[0])!
    const last = rowSpan(gem, rows[rows.length - 1])!
    expect(last[1] - last[0]).toBeLessThanOrEqual(2)
    expect(first[1] - first[0]).toBeGreaterThan(last[1] - last[0])
  })

  it('sugars the almond white and pink, and gives it two points', () => {
    const almond = characterImage('sugared-almond', 'down', 0).ops
    const colours = new Set(almond.map((op) => op.colour))
    expect(colours.has(PALETTE.white)).toBe(true)
    expect(colours.has(PALETTE.petalPink)).toBe(true)
    // An almond is pointed at both ends: the rows of the ends are the narrow ones.
    const rows = [...new Set(almond.map((op) => op.y))].sort((a, b) => a - b)
    const width = (row: number): number => {
      const span = rowSpan(almond, row)!
      return span[1] - span[0]
    }
    const middle = width(rows[Math.floor(rows.length / 2)])
    expect(width(rows[0])).toBeLessThan(middle / 2)
    expect(width(rows[rows.length - 1])).toBeLessThan(middle / 2)
  })

  it('bakes the raviolo as a half moon, wider at the crimp than at the top', () => {
    const raviolo = characterImage('raviolo', 'down', 0).ops
    const colours = new Set(raviolo.map((op) => op.colour))
    expect(colours.has(PALETTE.sand)).toBe(true)
    expect(colours.has(PALETTE.sandLit)).toBe(true)
    expect(colours.has(PALETTE.sandDark)).toBe(true)
    const rows = [...new Set(raviolo.map((op) => op.y))].sort((a, b) => a - b)
    const spanOf = (row: number): number => {
      const span = rowSpan(raviolo, row)!
      return span[1] - span[0]
    }
    // A dome: four pixels of dome on top and the whole twelve of the crimp below.
    expect(spanOf(rows[0])).toBeLessThanOrEqual(4)
    expect(spanOf(rows[rows.length - 1])).toBeGreaterThanOrEqual(10)
    // The crimp: the edge of the dough is not one straight line, it is pressed in
    // lobes, which is what tells a raviolo from a pie dish.
    const lastRow = rows[rows.length - 1]
    const pixels = pixelsOf(raviolo)
    const inkRuns = (row: number): number => {
      const line = [...Array(16).keys()].map((x) => pixels.get(`${x},${row}`) ?? '')
      let runs = 0
      for (let x = 0; x < line.length; x++) {
        if (line[x] !== PALETTE.ink) continue
        runs++
        while (line[x + 1] === PALETTE.ink) x++
      }
      return runs
    }
    expect(inkRuns(lastRow), 'the crimp of the raviolo is one straight line').toBeGreaterThan(2)
    expect(inkRuns(rows[rows.length - 2])).toBeGreaterThan(1)
  })

  it('writes the sheet music as a page, with a staff and a note on it', () => {
    const page = characterImage('sheet-music', 'down', 0).ops
    const colours = new Set(page.map((op) => op.colour))
    expect(colours.has(PALETTE.white)).toBe(true)
    // The staff: three rules of the same colour across the page, and the note in ink.
    const staff = page.filter((op) => op.colour === PALETTE.sandDark)
    expect(new Set(staff.map((op) => op.y)).size).toBeGreaterThanOrEqual(3)
    expect(colours.has(PALETTE.ink)).toBe(true)
  })

  it('gives the mushroom a blue cap over a pale stem', () => {
    const mushroom = characterImage('magic-mushroom', 'down', 0).ops
    const colours = new Set(mushroom.map((op) => op.colour))
    expect(colours.has(PALETTE.water)).toBe(true)
    expect(colours.has(PALETTE.waterLit)).toBe(true)
    expect(colours.has(PALETTE.white)).toBe(true)
    // A cap is wider than the stem, and it is the top half of the drawing.
    const rows = [...new Set(mushroom.map((op) => op.y))].sort((a, b) => a - b)
    const width = (row: number): number => {
      const span = rowSpan(mushroom, row)!
      return span[1] - span[0]
    }
    expect(Math.max(...rows.map(width))).toBeGreaterThan(width(rows[rows.length - 2]))
  })
})
