// Wild encounters in tall grass: a percent per step and a list of beasts, only
// played by the turn-based mechanic. The roll is a parameter of maybeEncounter,
// so the tests decide it instead of hoping for chance.

import { describe, expect, it } from 'vitest'

import {
  TILE_INDEX,
  checkProject,
  normalizeProject,
  setTile,
  here,
  type Project
} from '../src/shared/doc'
import { advance, createState, maybeEncounter } from '../src/shared/game'
import { createProjectOfSize } from '../src/shared/starter-world'

function world(): Project {
  const project = createProjectOfSize({ name: 'Route', cols: 20, rows: 15, menu: true })
  project.combat.kind = 'turn-types'
  project.combat.encounters = { chance: 50, foes: ['slime', 'moth'] }
  project.rules.health = 'hearts'
  project.rules.hearts = 3
  // A patch of tall grass and the hero standing next to it.
  setTile(here(project).map, 5, 5, TILE_INDEX.tallGrass)
  setTile(here(project).map, 6, 5, TILE_INDEX.tallGrass)
  const hero = here(project).characters.find((one) => one.kind === 'hero')
  if (hero) {
    hero.x = 4
    hero.y = 5
  }
  project.scenes.push({
    id: 'battle1',
    name: 'A fight',
    transition: null,
    kind: 'battle',
    song: null,
    chainId: null,
    steps: [{ kind: 'say', speaker: '', lines: ['Over.'] }]
  })
  return project
}

describe('wild encounters in tall grass', () => {
  it('a roll under the chance starts a fight with a beast from the list', () => {
    const project = world()
    const state = createState(project)
    state.hero.x = 5.5 // step onto the tall grass cell
    state.hero.y = 5
    state.lastCell = '4,5'
    maybeEncounter(state, project, 0.4) // 40% < 50%
    // The fight opens on the black of a transition: let the screen come back.
    const still = { up: false, down: false, left: false, right: false }
    for (let i = 0; i < 20 && state.transition; i += 1) advance(state, project, still, 0.1)
    expect(state.fight).not.toBeNull()
    expect(state.fight?.foeId).toBe('wild')
    expect(['slime', 'moth']).toContain(state.fight?.foeKind)
    expect(state.fight?.sceneId).toBe('battle1')
    expect(state.fight?.log[0]).toContain('wild')
  })

  it('a roll over the chance leaves the world alone', () => {
    const project = world()
    const state = createState(project)
    state.hero.x = 5.5
    state.hero.y = 5
    state.lastCell = '4,5'
    maybeEncounter(state, project, 0.6) // 60% >= 50%
    expect(state.fight).toBeNull()
  })

  it('the same cell does not roll twice', () => {
    const project = world()
    project.combat.encounters.chance = 100
    const state = createState(project)
    state.hero.x = 5.5
    state.hero.y = 5
    state.lastCell = null
    maybeEncounter(state, project, 0) // enters the cell: fight
    // The fight opens on the black of a transition: let the screen come back.
    const still = { up: false, down: false, left: false, right: false }
    for (let i = 0; i < 20 && state.transition; i += 1) advance(state, project, still, 0.1)
    expect(state.fight).not.toBeNull()
    state.fight = null
    state.transition = null
    maybeEncounter(state, project, 0) // same cell again: no roll
    expect(state.fight).toBeNull()
  })

  it('plain grass never triggers, and neither does a mechanic that cannot play them', () => {
    const project = world()
    project.combat.encounters.chance = 100
    const state = createState(project)
    state.hero.x = 2.5 // plain grass
    state.hero.y = 2
    state.lastCell = null
    maybeEncounter(state, project, 0)
    expect(state.fight).toBeNull()
    // turn the mechanic off: even tall grass stays quiet
    project.combat.kind = 'none'
    state.hero.x = 5.5
    state.hero.y = 5
    state.lastCell = '2,2'
    maybeEncounter(state, project, 0)
    expect(state.fight).toBeNull()
  })

  it('no fight while a dialogue, a cutscene or a transition runs', () => {
    const project = world()
    project.combat.encounters.chance = 100
    const state = createState(project)
    state.hero.x = 5.5
    state.hero.y = 5
    state.lastCell = null
    state.dialogue = { who: null, lines: ['Hi.'], page: 0, pages: 1, awaiting: false } as never
    maybeEncounter(state, project, 0)
    expect(state.fight).toBeNull()
  })

  it('normalize keeps a valid rule and cleans a messy one', () => {
    const project = world()
    const raw = JSON.parse(JSON.stringify(project))
    raw.combat = { kind: 'turn-types', encounters: { chance: 250, foes: ['slime', 'slime', 'dragon', 7] } }
    const back = normalizeProject(raw)
    expect(back.combat.encounters.chance).toBe(100)
    expect(back.combat.encounters.foes).toEqual(['slime'])
    // a file from before encounters existed gets the default
    const old = JSON.parse(JSON.stringify(project))
    delete old.combat.encounters
    expect(normalizeProject(old).combat.encounters).toEqual({ chance: 0, foes: [] })
  })

  it('the checks say when encounters cannot play or there is no grass', () => {
    const project = world()
    expect(checkProject(project).some((i) => i.key.startsWith('encounters'))).toBe(false)
    project.combat.kind = 'none'
    expect(checkProject(project).some((i) => i.key === 'encounters-not-playable')).toBe(true)
    const bare = createProjectOfSize({ name: 'Plain', cols: 10, rows: 10, menu: true })
    bare.combat.kind = 'turn-types'
    bare.combat.encounters = { chance: 20, foes: ['slime'] }
    expect(checkProject(bare).some((i) => i.key === 'encounters-no-grass')).toBe(true)
  })
})
