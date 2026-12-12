// The people made of layers: a recipe that cannot be broken by a typo, and a
// drawing that always fits its box.

import { describe, expect, it } from 'vitest'

import { shapeFor } from '../src/shared/assets'
import { CHARACTER_HEIGHT, TILE_SIZE, type Direction } from '../src/shared/doc'
import {
  CLOTH,
  DEFAULT_DOLL,
  canWearDoll,
  DOLL_BOTTOMS,
  DOLL_FEET,
  DOLL_HAIRS,
  DOLL_HEIGHT,
  DOLL_ROWS,
  DOLL_SEXES,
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
  { ...DEFAULT_DOLL, sex: 'man' },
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
      sex: 'elf',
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
      { sex: 'man' },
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
        (box) => box.colour === PALETTE.ink && box.w === 1 && box.h === 1 && box.y === 7
      ).length
    expect(eyes('down')).toBe(2)
    expect(eyes('left')).toBe(1)
    expect(eyes('up')).toBe(0)
  })

  it('walks: the two steps move the legs, and they move differently', () => {
    const legs = (step: number): number[] =>
      dollPlan(DEFAULT_DOLL, 'down', step)
        .filter((box) => box.y === 18 && box.h === 5)
        .map((box) => box.x)
    expect(legs(0)).toEqual([5, 9])
    expect(legs(1)).toEqual([4, 9])
    expect(legs(2)).toEqual([5, 10])
  })

  it('gives the same drawing for the same recipe, and a different one for another', () => {
    expect(dollKey(DEFAULT_DOLL)).toBe(dollKey({ ...DEFAULT_DOLL }))
    expect(dollKey({ ...DEFAULT_DOLL, skin: 1 })).not.toBe(dollKey(DEFAULT_DOLL))
    expect(dollPlan(DEFAULT_DOLL, 'down', 2)).toEqual(dollPlan({ ...DEFAULT_DOLL }, 'down', 2))
  })

  it('invents a person nobody designed, and keeps to the lists', () => {
    for (const seed of [1, 7, 42, 1000, 99991]) {
      const doll = randomDoll(seed)
      expect(DOLL_SEXES).toContain(doll.sex)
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
