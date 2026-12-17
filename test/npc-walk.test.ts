// The neighbours walking about, in the area they were given.
//
// One tile at a time, keeping the way they are going, turning at a wall, at a
// pond, at somebody else and at the edge of their area: the walk of the villages
// we grew up in. The tests give the clock a big step and a fixed roll, so what
// happens is decided by the rule and not by the machine.

import { describe, expect, it } from 'vitest'

import {
  TILES,
  here,
  normalizeProject,
  placeCharacter,
  removeZone,
  setTile,
  checkProject,
  type Character,
  type Project
} from '../src/shared/doc'
import { createState, walkNpcs } from '../src/shared/game'
import { createProjectOfSize } from '../src/shared/starter-world'

/** A yard with a hero in the corner and a farmer in a line of three cells. */
function yard(): { project: Project; farmer: Character } {
  const project = createProjectOfSize({ name: 'A yard', cols: 12, rows: 10, menu: false })
  const hero = here(project).characters.find((one) => one.kind === 'hero')
  if (hero) {
    hero.x = 1
    hero.y = 1
  }
  const farmer = placeCharacter(project, 'farmer', 2, 4)
  farmer.walkZoneId = 'z1'
  here(project).zones.push({ id: 'z1', name: 'The yard', col: 2, row: 4, cols: 3, rows: 1, ink: 0 })
  return { project, farmer }
}

/** Gives everybody a beat to walk on: one call, one step at most. */
function walk(project: Project, times: number, roll = () => 0): void {
  const state = createState(project)
  for (let beat = 0; beat < times; beat += 1) walkNpcs(state, project, 2, roll)
}

function cells(project: Project, who: Character, beats = 12, roll = () => 0): string[] {
  const state = createState(project)
  const seen: string[] = []
  for (let beat = 0; beat < beats; beat += 1) {
    walkNpcs(state, project, 2, roll)
    seen.push(`${Math.floor(who.x)},${Math.floor(who.y)}`)
  }
  return seen
}

describe('a neighbour walking about', () => {
  it('takes one tile at a time and never leaves its area', () => {
    const { project, farmer } = yard()
    const seen = cells(project, farmer)

    // The line is three cells wide and one tall: the walk goes up and down it.
    expect(new Set(seen)).toEqual(new Set(['3,4', '4,4', '2,4']))
    expect(seen.every((cell) => cell.endsWith(',4'))).toBe(true)
  })

  it('turns at the end of the area instead of leaving it', () => {
    const { project, farmer } = yard()
    const state = createState(project)
    const order: string[] = []
    for (let beat = 0; beat < 10; beat += 1) {
      walkNpcs(state, project, 2, () => 0)
      order.push(String(Math.floor(farmer.x)))
    }

    // At the far end there is nowhere to go but back: the walk comes home.
    expect(order.includes('4')).toBe(true)
    expect(order.lastIndexOf('2')).toBeGreaterThan(order.indexOf('4'))
  })

  it('stands where it was put when it has no area', () => {
    const { project, farmer } = yard()
    farmer.walkZoneId = null
    const before = `${farmer.x},${farmer.y}`

    walk(project, 10)

    expect(`${farmer.x},${farmer.y}`).toBe(before)
  })

  it('does not walk while it is hidden by its gate', () => {
    const { project, farmer } = yard()
    project.flags.push({ id: 'f1', name: 'Seen once', kind: 'on', start: false, chainId: null })
    farmer.visibleIf = { mode: 'all', tests: [{ kind: 'flag', flagId: 'f1', op: 'is', value: true }] }

    const hidden = createState(project)
    for (let beat = 0; beat < 10; beat += 1) walkNpcs(hidden, project, 2, () => 0)
    expect(Math.floor(farmer.x)).toBe(2)

    // The gate opens, and the same one starts walking.
    hidden.flags.f1 = true
    for (let beat = 0; beat < 10; beat += 1) walkNpcs(hidden, project, 2, () => 0)
    expect(Math.floor(farmer.x)).toBeGreaterThan(2)
  })

  it('never steps on the cell where the player stands', () => {
    const { project, farmer } = yard()
    const state = createState(project)
    state.hero.x = 3 + 0.5
    state.hero.y = 4 + 0.7

    const seen: string[] = []
    for (let beat = 0; beat < 14; beat += 1) {
      walkNpcs(state, project, 2, () => 0)
      seen.push(`${Math.floor(farmer.x)},${Math.floor(farmer.y)}`)
    }

    expect(seen).not.toContain('3,4')
  })

  it('stops at a wall, which is the same rule as the hero', () => {
    const { project, farmer } = yard()
    const wall = TILES.findIndex((tile) => tile.name === 'Wall')
    setTile(here(project).map, 3, 4, wall)

    // The farmer faces right, into the wall, and nowhere else in the area is free.
    farmer.direction = 'right'
    walk(project, 10)

    expect(`${Math.floor(farmer.x)},${Math.floor(farmer.y)}`).toBe('2,4')
  })

  it('walks about in a square without ever coming out of it', () => {
    const { project, farmer } = yard()
    here(project).zones[0] = { id: 'z1', name: 'The yard', col: 2, row: 2, cols: 3, rows: 3, ink: 0 }
    farmer.x = 3
    farmer.y = 3

    const seen = cells(project, farmer, 24)
    for (const cell of seen) {
      const [col, row] = cell.split(',').map(Number)
      expect(col >= 2 && col <= 4).toBe(true)
      expect(row >= 2 && row <= 4).toBe(true)
    }
  })

  it('is left standing when its area is taken away', () => {
    const { project, farmer } = yard()

    expect(removeZone(project, 'z1')).toBe(true)
    expect(farmer.walkZoneId).toBeNull()
  })

  it('keeps the area across a save, and drops one that is not there', () => {
    const { project } = yard()
    const raw = JSON.parse(JSON.stringify(project)) as Project
    const kept = normalizeProject(raw)
    expect(kept.places[0].characters.some((one) => one.walkZoneId === 'z1')).toBe(true)

    // An area of another place is not an area of this one.
    const elsewhere = JSON.parse(JSON.stringify(project)) as Project
    elsewhere.places[0].characters[1].walkZoneId = 'z9'
    const dropped = normalizeProject(elsewhere)
    expect(dropped.places[0].characters[1].walkZoneId).toBeNull()
  })

  it('says so when the one that walks is not standing in its area', () => {
    const { project, farmer } = yard()
    const said = (): string[] =>
      checkProject(project)
        .filter((issue) => issue.key === 'walk-outside')
        .map((issue) => String(issue.values.zone))

    expect(said()).toEqual([])

    farmer.y = 8
    expect(said()).toEqual(['The yard'])
  })
})
