// The drawings of the characters, seen from the side: a character facing right
// must be the same character as facing left, mirrored, and the front of a vehicle
// must be at the front. There is no canvas in this environment, so the drawing is
// recorded: every fillRect lands in a list, and a mirrored context records the
// mirrored boxes.

import { beforeAll, describe, expect, it } from 'vitest'

import { DEFAULT_DOLL, DOLL_WIDTH, dollFrame } from '../src/shared/doll'
import { PALETTE } from '../src/shared/palette'
import { CHARACTERS, isAnimated, type CharacterKind } from '../src/shared/doc'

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
