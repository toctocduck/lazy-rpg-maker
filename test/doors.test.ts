// A door can stand in a wall: the mouth of a cave cut into a cliff, a gate in
// the rock, a door in the side of a house. The wall is not a floor, so the hero
// never stands on those portals — walking into them is the whole gesture, and a
// cave mouth that leads to a cave mouth must not bury the hero in the rock.

import { describe, expect, it } from 'vitest'

import {
  FEET_IN_CELL,
  TILE_INDEX,
  here,
  normalizeProject,
  portalAt,
  setTile,
  type Project
} from '../src/shared/doc'
import { advance, createState, startTrip, type GameState } from '../src/shared/game'

const still = { up: false, down: false, left: false, right: false }
const push = (way: 'left' | 'right' | 'up' | 'down') => ({ ...still, [way]: true })

/** A meadow of ten by ten with a wall of cliff down the fourth column. */
function worldWithCliff(door: { col: number; row: number; toCol: number; toRow: number }): Project {
  const project = normalizeProject({
    name: 'The cliff',
    places: [
      {
        id: 'p1',
        name: 'Yard',
        map: { cols: 10, rows: 10 },
        characters: [{ id: 'hero', kind: 'hero', x: 2, y: 2 }],
        portals: [
          {
            id: 'g1',
            kind: 'cave',
            col: door.col,
            row: door.row,
            toCol: door.toCol,
            toRow: door.toRow,
            toDirection: 'down',
            placeId: 'p2'
          }
        ]
      },
      { id: 'p2', name: 'Cave', map: { cols: 10, rows: 10 }, characters: [] }
    ]
  })
  for (let row = 0; row < 10; row += 1) setTile(here(project).map, 4, row, TILE_INDEX.cliffFace)
  return project
}

/** Runs the world for a while, and says whether a trip was ever on screen. */
function walk(
  state: GameState,
  project: Project,
  way: 'left' | 'right' | 'up' | 'down',
  frames = 20
): boolean {
  let trip = false
  for (let i = 0; i < frames; i += 1) {
    advance(state, project, push(way), 0.05)
    if (state.transition) trip = true
  }
  return trip
}

describe('a door that stands in a wall', () => {
  it('opens when the hero walks into it', () => {
    const project = worldWithCliff({ col: 4, row: 2, toCol: 5, toRow: 5 })
    const state = createState(project)
    let trip = false
    let where = 0
    for (let i = 0; i < 20 && !trip; i += 1) {
      advance(state, project, push('right'), 0.05)
      where = state.hero.x
      trip = state.transition !== null
    }
    expect(trip).toBe(true)
    // The wall is still a wall: the door took the step, not the feet.
    expect(where).toBeLessThan(4)
  })

  it('carries the hero to where it leads', () => {
    const project = worldWithCliff({ col: 4, row: 2, toCol: 5, toRow: 5 })
    const state = createState(project)
    walk(state, project, 'right', 8)
    for (let i = 0; i < 40 && state.transition; i += 1) advance(state, project, still, 0.05)
    expect(state.placeId).toBe('p2')
    expect(project.activePlaceId).toBe('p2')
    expect(Math.floor(state.hero.x)).toBe(5)
    expect(Math.floor(state.hero.y)).toBe(5)
  })

  it('a wall with no door in it just stops the hero, and says nothing', () => {
    const project = worldWithCliff({ col: 4, row: 8, toCol: 5, toRow: 5 })
    const state = createState(project)
    expect(walk(state, project, 'right')).toBe(false)
    expect(state.transition).toBeNull()
    expect(state.notice).toBeNull()
    expect(state.placeId).toBe('p1')
  })

  it('a door on open ground still opens by being stepped on', () => {
    const project = worldWithCliff({ col: 4, row: 2, toCol: 5, toRow: 5 })
    for (let row = 0; row < 10; row += 1) setTile(here(project).map, 4, row, TILE_INDEX.path)
    const state = createState(project)
    expect(walk(state, project, 'right')).toBe(true)
    // Stepping on it means the feet were on the door's cell first.
    expect(state.transition).not.toBeNull()
  })
})

describe('the far end of a door', () => {
  it('is the cell the door names, when a hero can stand on it', () => {
    const project = worldWithCliff({ col: 4, row: 2, toCol: 6, toRow: 3 })
    const state = createState(project)
    startTrip(state, project, portalAt(project, 4, 2)!)
    for (let i = 0; i < 40 && state.transition; i += 1) advance(state, project, still, 0.05)
    expect(state.placeId).toBe('p2')
    expect(Math.floor(state.hero.x)).toBe(6)
    expect(state.hero.y).toBeCloseTo(3 + FEET_IN_CELL, 5)
  })

  it('steps out in front of the door when it lands in the rock', () => {
    // A cave mouth in the cliff of the first scene, leading to the cave mouth of
    // the second: both ends stand in a wall, which is how a cave works.
    const project = worldWithCliff({ col: 4, row: 2, toCol: 5, toRow: 5 })
    project.activePlaceId = 'p2'
    // The cliff of the cave runs across the scene, and the way in is cut into it.
    for (let col = 0; col < 10; col += 1) setTile(here(project).map, col, 5, TILE_INDEX.cliffFace)
    project.activePlaceId = 'p1'
    const state = createState(project)

    startTrip(state, project, portalAt(project, 4, 2)!)
    for (let i = 0; i < 40 && state.transition; i += 1) advance(state, project, still, 0.05)
    // Facing down, so the free cell in front of the door is the one below it.
    expect(state.placeId).toBe('p2')
    expect(Math.floor(state.hero.x)).toBe(5)
    expect(Math.floor(state.hero.y)).toBe(6)
    expect(state.start).toMatchObject({ x: 5.5, y: 6 + FEET_IN_CELL })
  })
})
