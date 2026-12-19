// A place that changes its ground with the story.
//
// A town is one place: one list of people, one set of doors, one map. What the
// story changes is the ground under all of it. `Place.groundOverrides` is a list
// of other grounds, each good while its own condition holds, and `placeMap` is
// the one way a ground is ever asked for — so the hero walks on the ground that
// is drawn, and a chapter that builds a wall builds it in both.
//
// What is proved here is the four things a maker can see: with nothing holding
// the painted map comes back untouched, with one holding the new ground is what
// is read, the whole thing survives being written and read again, and the checks
// see the gate the way they see every other gate.

import { describe, expect, it } from 'vitest'

import {
  GRASS,
  TILE_INDEX,
  checkProject,
  clonePlace,
  forEachGate,
  here,
  normalizeProject,
  placeMap,
  placeTileAt,
  resizePlaceMap,
  type Condition,
  type GroundOverride,
  type Project
} from '../src/shared/doc'
import { advance, createState, gateHolds, type GameState } from '../src/shared/game'
import { createProjectOfSize, createStarterProject } from '../src/shared/starter-world'

const still = { up: false, down: false, left: false, right: false }
const SIDE = 10

/** The gate of a chapter: "the town is in ruins". */
function ruined(flagId = 'bruciata'): Condition {
  return { mode: 'all', tests: [{ kind: 'flag', flagId, op: 'is', value: true }] }
}

/**
 * A ten by ten meadow with one chapter in it: while `bruciata` holds, the whole
 * sixth column is a wall. The flag is the only thing any test changes.
 */
function world(): Project {
  const project = createProjectOfSize({ name: 'The town', cols: SIDE, rows: SIDE, menu: false })
  project.flags.push({
    id: 'bruciata',
    name: 'The town is in ruins',
    kind: 'on',
    start: false,
    chainId: null
  })
  const place = here(project)
  const ground = [...place.map.ground]
  // A wall down the sixth column: the way east closes when the chapter turns.
  for (let row = 0; row < SIDE; row += 1) ground[row * SIDE + 6] = TILE_INDEX.wall
  place.groundOverrides = [{ when: ruined(), ground }]
  return project
}

/** The story as it stands, for asking the ground who it is. */
function holds(state: GameState) {
  return (when: Condition): boolean => gateHolds(state, when)
}

function ruinedNow(state: GameState, value = true): void {
  state.flags.bruciata = value
}

describe('a place that changes its ground', () => {
  it('reads the painted ground when no override holds', () => {
    const project = world()
    const place = here(project)
    const state = createState(project)
    ruinedNow(state, false)
    expect(placeTileAt(place, holds(state), 6, 3)).toBe(GRASS)
    expect(placeTileAt(place, holds(state), 6, 3)).toBe(place.map.ground[3 * SIDE + 6])
    // Not another map: the very map the place was painted on, to the same object.
    expect(placeMap(place, holds(state))).toBe(place.map)
  })

  it('reads the new ground while its condition holds', () => {
    const project = world()
    const place = here(project)
    const state = createState(project)
    ruinedNow(state, true)
    expect(placeTileAt(place, holds(state), 6, 3)).toBe(TILE_INDEX.wall)
    // The cells the override does not name keep what was painted there.
    expect(placeTileAt(place, holds(state), 2, 3)).toBe(GRASS)
    // And the painted map itself is never written by a chapter.
    expect(place.map.ground[3 * SIDE + 6]).toBe(GRASS)
  })

  it('walks into the wall the chapter built, and through it when it is not there', () => {
    const project = world()
    const state = createState(project)
    const startX = state.hero.x
    // With the story as it starts, the meadow is open and the hero goes east.
    for (let index = 0; index < 40; index += 1) {
      advance(state, project, { ...still, right: true }, 0.05)
    }
    const walked = state.hero.x
    expect(walked).toBeGreaterThan(startX + 1)

    // The same walk in the ruined town: the wall of the sixth column stops it.
    const after = world()
    const ruinedState = createState(after)
    ruinedNow(ruinedState, true)
    for (let index = 0; index < 40; index += 1) {
      advance(ruinedState, after, { ...still, right: true }, 0.05)
    }
    expect(ruinedState.hero.x).toBeLessThan(6)
    // The wall of a chapter is solid, so it is a wall and not a picture of one:
    // a step east finds the sixth column already against the hero's feet.
    expect(ruinedState.hero.x).toBe(startX)
  })

  it('comes back from a save and a load, ground and gate alike', () => {
    const project = world()
    const raw = JSON.parse(JSON.stringify(project))
    const loaded = normalizeProject(raw)
    const place = here(loaded)
    expect(place.groundOverrides?.length).toBe(1)
    const override = place.groundOverrides?.[0] as GroundOverride
    // The gate is the gate that was written: the same three questions of every
    // other gate of the program, and not a second format of its own.
    expect(override.when).toEqual(ruined())
    expect(override.ground.length).toBe(SIDE * SIDE)
    const state = createState(loaded)
    ruinedNow(state, true)
    expect(placeTileAt(place, holds(state), 6, 3)).toBe(TILE_INDEX.wall)
    expect(placeTileAt(place, holds(state), 6, 3)).toBe(override.ground[3 * SIDE + 6])
  })

  it('leaves a place without overrides exactly as it was', () => {
    const raw = JSON.parse(JSON.stringify(createStarterProject()))
    const loaded = normalizeProject(raw)
    expect('groundOverrides' in here(loaded)).toBe(false)
    expect(here(loaded).groundOverrides).toBeUndefined()
  })

  it('is a gate the checks visit', () => {
    const project = world()
    const override = here(project).groundOverrides?.[0] as GroundOverride
    const gates: Condition[] = []
    forEachGate(project, (gate) => gates.push(gate))
    expect(gates).toContain(override.when)
    // Because the walk of the gates is the walk of the checks, the flag of a
    // chapter is a flag somebody reads: it is never reported as one nobody wants.
    const unread = checkProject(project).filter((issue) => issue.key === 'flag-unread')
    expect(unread.some((issue) => issue.values.name === 'The town is in ruins')).toBe(false)
  })

  it('drops a chapter that waits for a flag the world does not have', () => {
    const raw = JSON.parse(JSON.stringify(world()))
    raw.places[0].groundOverrides[0].when.tests[0].flagId = 'mai-scritta'
    const loaded = normalizeProject(raw)
    // A condition naming a stranger is pruned, and an override with no condition
    // left is not another ground: it is the map, said twice.
    expect(here(loaded).groundOverrides).toBeUndefined()
  })

  it('grows with the map, cell for cell', () => {
    const project = resizePlaceMap(world(), here(world()).id, 12, 12)
    const place = here(project)
    const override = place.groundOverrides?.[0] as GroundOverride
    expect(override.ground.length).toBe(12 * 12)
    const state = createState(project)
    ruinedNow(state, true)
    // The same cell on the wider map: the chapter did not slide with the resize.
    expect(placeTileAt(place, holds(state), 6, 3)).toBe(TILE_INDEX.wall)
  })

  it('is copied with the scene, and the copy is its own', () => {
    const project = world()
    const place = here(project)
    const copy = clonePlace(place)
    expect(copy.groundOverrides?.length).toBe(1)
    const original = place.groundOverrides?.[0] as GroundOverride
    const copied = copy.groundOverrides?.[0] as GroundOverride
    expect(copied.ground).toEqual(original.ground)
    expect(copied).not.toBe(original)
    copied.ground[3 * SIDE + 2] = TILE_INDEX.wall
    expect(original.ground[3 * SIDE + 2]).toBe(GRASS)
  })
})
