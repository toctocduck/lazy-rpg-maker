// The people made of layers: a recipe that cannot be broken by a typo, and a
// drawing that always fits its box.

import { describe, expect, it } from 'vitest'

import { shapeFor } from '../src/shared/assets'
import {
  CHARACTER_HEIGHT,
  TILE_SIZE,
  normalizeProject,
  type Direction
} from '../src/shared/doc'
import {
  CLOTH,
  DEFAULT_DOLL,
  DOLL_BODIES,
  canWearDoll,
  DOLL_BOTTOMS,
  DOLL_FEET,
  DOLL_HAIRS,
  DOLL_HEIGHT,
  DOLL_ROWS,
  DOLL_STEPS,
  DOLL_TOPS,
  DOLL_WIDTH,
  HAIRS,
  SKINS,
  dollKey,
  dollPlan,
  normalizeDoll,
  randomDoll,
  type Doll
} from '../src/shared/doll'
import { PALETTE } from '../src/shared/palette'

/** A few people to walk the drawing with: every corner of the recipe. */
const PEOPLE: Doll[] = [
  DEFAULT_DOLL,
  { ...DEFAULT_DOLL, body: 'M' },
  { ...DEFAULT_DOLL, body: 'N' },
  { ...DEFAULT_DOLL, hair: 'long', hairColour: 5 },
  { ...DEFAULT_DOLL, hair: 'cap', top: 'robe', bottom: 'skirt' },
  { ...DEFAULT_DOLL, hair: 'bald', top: 'bare', bottom: 'bare', skin: 3 },
  { ...DEFAULT_DOLL, top: 'coat', bottom: 'shorts', topColour: 0, bottomColour: 6 }
]

const DIRECTIONS: Direction[] = ['down', 'left', 'up']

describe('the doll', () => {
  it('stands in the same box as every character of the app', () => {
    expect(DOLL_WIDTH).toBe(TILE_SIZE)
    expect(DOLL_HEIGHT).toBe(CHARACTER_HEIGHT)
    // The feet end on the last row: a person does not float.
    expect(DOLL_FEET.y + DOLL_FEET.h).toBe(DOLL_HEIGHT)
    expect(DOLL_FEET.x + DOLL_FEET.w).toBeLessThanOrEqual(DOLL_WIDTH)
    // The walk is a sheet the app already knows how to cut: 3 by 4.
    const walker = shapeFor('walker')
    expect(DOLL_STEPS).toBe(walker.cols)
    expect(DOLL_ROWS.length).toBe(walker.rows)
    expect(DOLL_ROWS).toEqual(['down', 'left', 'right', 'up'])
  })

  it('reads a recipe from a file and refuses everything else', () => {
    expect(normalizeDoll(null)).toEqual(DEFAULT_DOLL)
    expect(normalizeDoll('a person')).toEqual(DEFAULT_DOLL)
    const odd = normalizeDoll({
      body: 'elf',
      skin: 99,
      hair: 'mohawk',
      hairColour: -3,
      top: 'armour',
      topColour: 42,
      bottom: 'tutu',
      bottomColour: 3
    })
    // The one value that could be read is read; the rest falls back.
    expect(odd).toEqual({ ...DEFAULT_DOLL, bottomColour: 3 })
    for (const key of ['skin', 'hairColour', 'topColour', 'bottomColour'] as const) {
      expect(normalizeDoll({ [key]: 1.5 })[key]).toBe(DEFAULT_DOLL[key])
    }
  })

  it('only lets a person wear a doll', () => {
    expect(canWearDoll('hero')).toBe(true)
    expect(canWearDoll('farmer')).toBe(true)
    expect(canWearDoll('mage')).toBe(true)
    for (const kind of ['cat', 'sign', 'chest', 'crate', 'gem']) {
      expect(canWearDoll(kind)).toBe(false)
    }
  })

  it('draws every frame inside the frame, in whole pixels', () => {
    for (const doll of PEOPLE) {
      for (const direction of DIRECTIONS) {
        for (let step = 0; step < DOLL_STEPS; step++) {
          const plan = dollPlan(doll, direction, step)
          expect(plan.length, `${dollKey(doll)} ${direction} ${step}`).toBeGreaterThan(4)
          for (const box of plan) {
            expect(Number.isInteger(box.x + box.y + box.w + box.h)).toBe(true)
            expect(box.x).toBeGreaterThanOrEqual(0)
            expect(box.y).toBeGreaterThanOrEqual(0)
            expect(box.x + box.w).toBeLessThanOrEqual(DOLL_WIDTH)
            expect(box.y + box.h).toBeLessThanOrEqual(DOLL_HEIGHT)
            expect(box.w).toBeGreaterThan(0)
            expect(box.h).toBeGreaterThan(0)
          }
        }
      }
    }
  })

  it('uses five colours at most, one of which is the ink of the app', () => {
    for (const doll of PEOPLE) {
      const colours = new Set(dollPlan(doll, 'down', 0).map((box) => box.colour))
      expect(colours.size, `${dollKey(doll)}`).toBeLessThanOrEqual(5)
      expect(colours.has(PALETTE.ink)).toBe(true)
      for (const colour of colours) {
        const known =
          colour === PALETTE.ink ||
          SKINS.includes(colour) ||
          HAIRS.includes(colour) ||
          CLOTH.includes(colour)
        expect(known, colour).toBe(true)
      }
    }
  })

  it('changes the drawing when any part of the recipe changes', () => {
    const base = JSON.stringify(dollPlan(DEFAULT_DOLL, 'down', 0))
    const variants: Array<Partial<Doll>> = [
      { body: 'M' },
      { body: 'N' },
      { skin: 3 },
      { hair: 'bun' },
      { hairColour: 4 },
      { top: 'robe' },
      { topColour: 6 },
      { bottom: 'skirt' },
      { bottomColour: 0 }
    ]
    for (const patch of variants) {
      const changed = JSON.stringify(dollPlan({ ...DEFAULT_DOLL, ...patch }, 'down', 0))
      expect(changed, JSON.stringify(patch)).not.toBe(base)
    }
  })

  it('shows a face from the front, one eye in profile, and none from behind', () => {
    const eyes = (direction: Direction): number =>
      dollPlan(DEFAULT_DOLL, direction, 0).filter(
        (box) => box.colour === PALETTE.ink && box.w === 1 && box.h === 1 && box.y === 6
      ).length
    expect(eyes('down')).toBe(2)
    expect(eyes('left')).toBe(1)
    expect(eyes('up')).toBe(0)
  })

  it('turns the head for a profile instead of taking an eye off the front', () => {
    const head = (direction: Direction): number =>
      dollPlan(DEFAULT_DOLL, direction, 0).find((box) => box.y === 3 && box.h === 6)?.w ?? 0
    // Edge on a head is narrower, and it stands a pixel further forward.
    expect(head('down')).toBe(6)
    expect(head('left')).toBe(5)
    const leftmost = (direction: Direction): number =>
      Math.min(
        ...dollPlan(DEFAULT_DOLL, direction, 0)
          .filter((box) => box.y >= 3 && box.y <= 8)
          .map((box) => box.x)
      )
    expect(leftmost('left')).toBe(3)
    expect(leftmost('down')).toBe(4)
  })

  it('shows one arm from the side, where two are one behind the other', () => {
    const arms = (direction: Direction): number =>
      dollPlan(DEFAULT_DOLL, direction, 0).filter((box) => box.y === 11 && box.w === 2).length
    expect(arms('down')).toBe(2)
    expect(arms('left')).toBe(1)
  })

  it('walks: the two steps lift the legs up and down, never sideways', () => {
    const legs = (step: number): Array<[number, number]> =>
      dollPlan(DEFAULT_DOLL, 'down', step)
        .filter((box) => box.h === 5 && box.w === 2 && box.y >= 17)
        .map((box) => [box.x, box.y])
    // The legs stay at x 5 and 9; the step lifts one foot, then the other.
    expect(legs(0)).toEqual([[5, 18], [9, 18]])
    expect(legs(1)).toEqual([[5, 17], [9, 18]])
    expect(legs(2)).toEqual([[5, 18], [9, 17]])
  })

  it('gives the same drawing for the same recipe, and a different one for another', () => {
    expect(dollKey(DEFAULT_DOLL)).toBe(dollKey({ ...DEFAULT_DOLL }))
    expect(dollKey({ ...DEFAULT_DOLL, skin: 1 })).not.toBe(dollKey(DEFAULT_DOLL))
    expect(dollPlan(DEFAULT_DOLL, 'down', 2)).toEqual(dollPlan({ ...DEFAULT_DOLL }, 'down', 2))
  })

  it('changes only the silhouette between the three bodies', () => {
    const widthAt = (doll: Doll, row: number): number => {
      const box = dollPlan(doll, 'down', 0).find(
        (one) => one.y <= row && row < one.y + one.h && one.x >= 4 && one.x + one.w <= 12
      )
      return box ? box.w : 0
    }
    const man = { ...DEFAULT_DOLL, body: 'M' as const }
    const woman = { ...DEFAULT_DOLL, body: 'F' as const }
    const machine = { ...DEFAULT_DOLL, body: 'N' as const }
    // A straight body: shoulders, waist and hips are the same width.
    expect(widthAt(man, 11)).toBe(widthAt(man, 15))
    expect(widthAt(man, 15)).toBe(widthAt(man, 17))
    // A woman: the waist narrower than the hips, which are as wide as the
    // shoulders.
    expect(widthAt(woman, 15)).toBeLessThan(widthAt(woman, 11))
    expect(widthAt(woman, 17)).toBe(widthAt(woman, 11))
    // A machine: narrower than a man, and with no waist at all.
    expect(widthAt(machine, 11)).toBeLessThan(widthAt(man, 11))
    expect(widthAt(machine, 15)).toBe(widthAt(machine, 11))
    // Nothing but the outline of a person: no extra shapes hide in a body.
    for (const doll of [man, woman, machine]) {
      const bare = { ...doll, top: 'bare' as const, bottom: 'bare' as const, hair: 'bald' as const }
      const colours = new Set(dollPlan(bare, 'down', 0).map((box) => box.colour))
      expect([...colours].sort()).toEqual([SKINS[bare.skin], PALETTE.ink].sort())
      // Head, neck, body, two arms, two legs, two boots: a template, not a person.
      expect(dollPlan(bare, 'down', 0).length).toBeLessThanOrEqual(13)
    }
  })

  it('invents a person nobody designed, and keeps to the lists', () => {
    for (const seed of [1, 7, 42, 1000, 99991]) {
      const doll = randomDoll(seed)
      expect(DOLL_BODIES).toContain(doll.body)
      expect(DOLL_HAIRS).toContain(doll.hair)
      expect(DOLL_TOPS).toContain(doll.top)
      expect(DOLL_BOTTOMS).toContain(doll.bottom)
      expect(SKINS[doll.skin]).toBeDefined()
      expect(HAIRS[doll.hairColour]).toBeDefined()
      expect(CLOTH[doll.topColour]).toBeDefined()
      expect(CLOTH[doll.bottomColour]).toBeDefined()
      // A surprise never hands back a naked stranger.
      expect(doll.top).not.toBe('bare')
      expect(doll.bottom).not.toBe('bare')
      // Same seed, same person: a button that can be pressed twice.
      expect(randomDoll(seed)).toEqual(doll)
    }
    expect(randomDoll(1)).not.toEqual(randomDoll(2))
  })
})

// --------------------------------- text that fits -----------------------------
// The box grows with the text, and a line too long for the window is read a page
// at a time: nothing is ever cut off the bottom of a dialogue.

import { advanceDialogue, type Dialogue } from '../src/shared/game'
import { wrapLines } from '../src/shared/render'

/** A canvas that measures six pixels per letter and nothing else. */
function measurer(): CanvasRenderingContext2D {
  return {
    measureText: (text: string) => ({ width: text.length * 6 })
  } as unknown as CanvasRenderingContext2D
}

describe('text in a box', () => {
  it('breaks a line where the box ends, and keeps every word', () => {
    const lines = wrapLines(measurer(), 'one two three four five six', 60)
    expect(lines.length).toBeGreaterThan(1)
    for (const line of lines) expect(line.length * 6).toBeLessThanOrEqual(60)
    expect(lines.join(' ').replace(/\s+/g, ' ')).toBe('one two three four five six')
  })

  it('breaks a word with no spaces instead of running past the edge', () => {
    const lines = wrapLines(measurer(), 'supercalifragilisticexpialidocious', 60)
    expect(lines.length).toBeGreaterThan(1)
    for (const line of lines) expect(line.length).toBeLessThanOrEqual(10)
    expect(lines.join('')).toBe('supercalifragilisticexpialidocious')
  })

  it('keeps the paragraphs a maker typed', () => {
    expect(wrapLines(measurer(), 'first\nsecond', 200)).toEqual(['first', 'second'])
    expect(wrapLines(measurer(), '', 200)).toEqual([''])
    // An empty paragraph is a line of its own, not a vanished one.
    expect(wrapLines(measurer(), 'a\n\nb', 200)).toEqual(['a', '', 'b'])
  })

  it('reads a long line a page at a time before going on', () => {
    const state = {
      dialogue: {
        speaker: 'Farmer',
        kind: 'farmer',
        lines: ['a long one', 'a short one'],
        index: 0,
        page: 0,
        pages: 3
      } as Dialogue
    } as unknown as Parameters<typeof advanceDialogue>[0]
    // A world with no conversations: these calls are about pages and lines.
    const empty = normalizeProject({ format: 'lazy-rpg-maker', name: 'Test' })
    advanceDialogue(state, empty)
    expect(state.dialogue?.page).toBe(1)
    expect(state.dialogue?.index).toBe(0)
    advanceDialogue(state, empty)
    expect(state.dialogue?.page).toBe(2)
    advanceDialogue(state, empty)
    // The third press leaves the line; the next one starts at its first page and
    // does not trust the page count of the line before.
    expect(state.dialogue?.index).toBe(1)
    expect(state.dialogue?.page).toBe(0)
    expect(state.dialogue?.pages).toBeUndefined()
    advanceDialogue(state, empty)
    expect(state.dialogue).toBeNull()
  })

  it('does not stop on a page that does not exist', () => {
    const state = {
      dialogue: {
        speaker: '',
        kind: 'hero',
        lines: ['only'],
        index: 0,
        page: 4,
        pages: 1
      } as Dialogue
    } as unknown as Parameters<typeof advanceDialogue>[0]
    // A world with no conversations: these calls are about pages and lines.
    const empty = normalizeProject({ format: 'lazy-rpg-maker', name: 'Test' })
    advanceDialogue(state, empty)
    expect(state.dialogue).toBeNull()
  })
})

describe('a doll seen from the two sides', () => {
  /** A box written down as text, mirrored around the middle of the frame. */
  const mirror = (box: { x: number; y: number; w: number; h: number; colour: string }): string =>
    `${DOLL_WIDTH - box.x - box.w},${box.y},${box.w},${box.h},${box.colour}`

  const written = (boxes: Array<{ x: number; y: number; w: number; h: number; colour: string }>): string[] =>
    boxes.map((box) => `${box.x},${box.y},${box.w},${box.h},${box.colour}`).sort()

  it('draws the right-hand view as the mirror of the left-hand one', () => {
    for (const doll of PEOPLE) {
      for (const step of [0, 1, 2]) {
        const left = dollPlan(doll, 'left', step)
        const right = dollPlan(doll, 'right', step)
        expect(right.length).toBe(left.length)
        expect(written(right)).toEqual(left.map(mirror).sort())
      }
    }
  })

  it('looks left in the left-hand view: the nose is on the leading edge', () => {
    const skin = SKINS[DEFAULT_DOLL.skin] ?? SKINS[0]
    const left = dollPlan(DEFAULT_DOLL, 'left', 0)
    expect(left.some((box) => box.colour === skin && box.x === 3 && box.y === 6)).toBe(true)
    // And the right-hand view carries the same nose on the other side.
    const right = dollPlan(DEFAULT_DOLL, 'right', 0)
    expect(right.some((box) => box.colour === skin && box.x === DOLL_WIDTH - 3 - 1 && box.y === 6)).toBe(
      true
    )
  })
})
