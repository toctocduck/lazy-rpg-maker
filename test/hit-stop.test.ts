// Hit-stop: when a hit lands, the world freezes for a breath while the page
// keeps drawing. The clock stops with it, so the walk animation freezes too,
// and a fight cursor cannot move while the freeze lasts.

import { describe, expect, it, vi } from 'vitest'

import {
  DEFAULT_RULES,
  FEET_IN_CELL,
  TILE_INDEX,
  createPlace,
  here,
  placeCharacter,
  setTile,
  type Project
} from '../src/shared/doc'
import {
  DROWN_SECONDS,
  HIT_STOP_SECONDS,
  advance,
  createState,
  fightConfirm,
  talk,
  type Input
} from '../src/shared/game'
import type { Fight } from '../src/shared/fight'

const STILL: Input = { up: false, down: false, left: false, right: false }
const RIGHT: Input = { up: false, down: false, left: false, right: true }
const DOWN: Input = { up: false, down: true, left: false, right: false }

function world(): Project {
  const project = {
    format: 'lazy-rpg-maker',
    version: 13,
    name: 'Hit',
    transition: 'none',
    rules: { ...DEFAULT_RULES, health: 'hearts', hearts: 9 },
    style: {},
    places: [createPlace('One', 10, 10)],
    activePlaceId: 'p1',
    assets: [],
    pictures: [],
    scenes: [
      {
        id: 's1',
        name: 'The fight',
        kind: 'battle',
        transition: null,
        song: null,
        steps: [{ kind: 'say', speaker: '', lines: ['It is over.'] }]
      }
    ],
    items: [],
    bag: { style: 'emerald', capacity: 30 },
    coins: { enabled: false, currencies: [] },
    combat: { kind: 'turn-types', encounters: { chance: 0, foes: [] } },
    title: {},
    flags: [],
    conversations: [],
    time: { mode: 'off', startHour: 9, daySeconds: 600, tint: true },
    journal: { enabled: false },
    menu: {},
    music: { enabled: false, songs: [] },
    quests: [],
    chains: []
  } as unknown as Project
  project.places[0].id = 'p1'
  project.activePlaceId = 'p1'
  placeCharacter(project, 'hero', 2, 2)
  return project
}

/** A state with a fight against the mage standing in front of the hero. */
function fightState(project: Project) {
  const mage = placeCharacter(project, 'mage', 3, 2)
  mage.battleSceneId = 's1'
  here(project).characters[0].direction = 'right'
  const state = createState(project)
  expect(talk(state, project)).toBe(true)
  // The fight opens on the black of a transition: let the screen come back.
  for (let i = 0; i < 20 && state.transition; i += 1) advance(state, project, STILL, 0.1)
  expect(state.fight).not.toBeNull()
  return state
}

describe('hit-stop', () => {
  it('freezes the world while it lasts, then lets it move again', () => {
    const project = world()
    const state = createState(project)
    state.hitStop = { left: HIT_STOP_SECONDS, who: 'hero' }
    const x0 = state.hero.x
    const clock0 = state.clock

    advance(state, project, RIGHT, 0.05)
    expect(state.hero.x).toBe(x0)
    expect(state.clock).toBe(clock0)
    expect(state.hitStop.left).toBeGreaterThan(0)
    expect(state.hitStop.left).toBeLessThan(HIT_STOP_SECONDS)

    // The frame that empties the freeze still waits; the next one moves.
    advance(state, project, RIGHT, 0.2)
    expect(state.hitStop.left).toBe(0)
    expect(state.hero.x).toBe(x0)
    advance(state, project, RIGHT, 0.1)
    expect(state.hero.x).toBeGreaterThan(x0)
  })

  it('stops the world when the move of the hero lands, and shakes the foe', () => {
    // The mock goes on before the fight opens: the seed of the battle is drawn
    // from it, so the whole round is deterministic.
    const spy = vi.spyOn(Math, 'random').mockReturnValue(0.5)
    const project = world()
    const state = fightState(project)
    const fight = state.fight as Fight
    fight.battle!.foe.hp = 1 // the scratch knocks the mage out
    fightConfirm(state, project)
    spy.mockRestore()
    expect(state.hitStop.left).toBe(HIT_STOP_SECONDS)
    // The one that shakes is the one that lost the points: the foe.
    expect(state.hitStop.who).toBe('foe')
    expect(fight.phase).toBe('won')
  })

  it('stops the world when the foe answers, and the fight cursor waits', () => {
    const spy = vi.spyOn(Math, 'random').mockReturnValue(0.5)
    const project = world()
    const state = fightState(project)
    fightConfirm(state, project)
    spy.mockRestore()
    // The mage survives the scratch and answers: the last hit is the foe's, so
    // the one that shakes is the hero.
    expect(state.hitStop.left).toBe(HIT_STOP_SECONDS)
    expect(state.hitStop.who).toBe('hero')

    const fight = state.fight as Fight
    const index = fight.index
    const clock0 = state.clock
    advance(state, project, DOWN, 0.05)
    expect(fight.index).toBe(index)
    expect(state.clock).toBe(clock0)
  })

  it('stops the world when the hero goes under', () => {
    const project = world()
    project.rules = { ...project.rules, water: 'drown' }
    for (let col = 0; col < 10; col++) setTile(here(project).map, col, 3, TILE_INDEX.water)
    const state = createState(project)
    state.hero.x = 2.5
    state.hero.y = 3 + FEET_IN_CELL
    let drowned = false
    for (let i = 0; i < Math.ceil(DROWN_SECONDS / 0.1) + 4 && !drowned; i++) {
      advance(state, project, STILL, 0.1)
      drowned = state.transition !== null
    }
    expect(drowned).toBe(true)
    expect(state.hp).toBe(8)
    expect(state.hitStop.left).toBeGreaterThan(0)
    expect(state.hitStop.who).toBe('hero')
  })
})
