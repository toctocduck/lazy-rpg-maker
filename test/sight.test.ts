// Trainers with a line of sight: an optional rule, off by default. A character
// with a battle scene sees the hero along its facing (or all around), walls can
// block the sight, and a trainer who sees the hero starts its fight.

import { describe, expect, it } from 'vitest'

import {
  TILE_INDEX,
  checkProject,
  normalizeProject,
  setTile,
  here,
  type Character,
  type Project
} from '../src/shared/doc'
import { advance, createState, maybeSightFight, seesHero } from '../src/shared/game'
import { createProjectOfSize } from '../src/shared/starter-world'

function world(): { project: Project; trainer: Character } {
  const project = createProjectOfSize({ name: 'Route', cols: 20, rows: 15, menu: true })
  project.combat.kind = 'turn-types'
  project.combat.sight = { on: true, tiles: 4, fullCircle: false, wallsBlock: true }
  project.rules.health = 'hearts'
  project.rules.hearts = 3
  project.scenes.push({
    id: 'battle1',
    name: 'A fight',
    transition: null,
    kind: 'battle',
    song: null,
    chainId: null,
    steps: [{ kind: 'say', speaker: '', lines: ['Over.'] }]
  })
  // Open grass in front of the trainer: the starter world has trees and walls.
  for (let row = 6; row <= 9; row++) setTile(here(project).map, 5, row, TILE_INDEX.grass)
  const base = here(project).characters[0]
  const trainer: Character = {
    ...base,
    id: 'p-trainer',
    kind: 'trainer',
    x: 5,
    y: 5,
    direction: 'down',
    battleSceneId: 'battle1'
  }
  here(project).characters.push(trainer)
  return { project, trainer }
}

describe('the line of sight of a trainer', () => {
  it('is off by default: nobody sees anything', () => {
    const { project, trainer } = world()
    project.combat.sight.on = false
    expect(seesHero(project, here(project), trainer, 5, 8)).toBe(false)
  })

  it('sees along the facing direction, up to the chosen tiles', () => {
    const { project, trainer } = world()
    const scene = here(project)
    expect(seesHero(project, scene, trainer, 5, 8)).toBe(true) // 3 ahead
    expect(seesHero(project, scene, trainer, 5, 9)).toBe(true) // 4 ahead: the limit
    expect(seesHero(project, scene, trainer, 5, 10)).toBe(false) // 5 ahead: too far
    expect(seesHero(project, scene, trainer, 5, 2)).toBe(false) // behind
    expect(seesHero(project, scene, trainer, 6, 5)).toBe(false) // beside
    expect(seesHero(project, scene, trainer, 5, 5)).toBe(false) // on the same cell
  })

  it('sees all around when the rule says so', () => {
    const { project, trainer } = world()
    project.combat.sight.fullCircle = true
    const scene = here(project)
    expect(seesHero(project, scene, trainer, 7, 7)).toBe(true) // diagonal, 2 away
    expect(seesHero(project, scene, trainer, 2, 5)).toBe(true) // behind, 3 away
    expect(seesHero(project, scene, trainer, 9, 9)).toBe(true) // Chebyshev 4 is the limit
    expect(seesHero(project, scene, trainer, 10, 10)).toBe(false) // Chebyshev 5: too far
  })

  it('lets walls block the sight, unless the rule says otherwise', () => {
    const { project, trainer } = world()
    const scene = here(project)
    setTile(scene.map, 5, 6, TILE_INDEX.wall)
    expect(seesHero(project, scene, trainer, 5, 8)).toBe(false)
    project.combat.sight.wallsBlock = false
    expect(seesHero(project, scene, trainer, 5, 8)).toBe(true)
  })

  it('plays only in the turn-based fighting', () => {
    const { project, trainer } = world()
    project.combat.kind = 'none'
    expect(seesHero(project, here(project), trainer, 5, 8)).toBe(false)
  })

  it('a trainer who sees the hero starts its fight', () => {
    const { project } = world()
    const state = createState(project)
    state.hero.x = 5
    state.hero.y = 8
    maybeSightFight(state, project)
    // The fight opens on the black of a transition: let the screen come back.
    const still = { up: false, down: false, left: false, right: false }
    for (let i = 0; i < 20 && state.transition; i += 1) advance(state, project, still, 0.1)
    expect(state.fight).not.toBeNull()
    expect(state.fight?.foeId).toBe('p-trainer')
    expect(state.fight?.sceneId).toBe('battle1')
  })

  it('nobody sees anything while the rule is off', () => {
    const { project } = world()
    project.combat.sight.on = false
    const state = createState(project)
    state.hero.x = 5
    state.hero.y = 8
    maybeSightFight(state, project)
    expect(state.fight).toBeNull()
  })
})

describe('the sight rule in a file', () => {
  it('is off by default, and the tiles are clamped to 1..10', () => {
    const plain = normalizeProject({ name: 'P' })
    expect(plain.combat.sight).toEqual({ on: false, tiles: 4, fullCircle: false, wallsBlock: true })
    const wild = normalizeProject({ name: 'P', combat: { sight: { on: true, tiles: 99, fullCircle: true, wallsBlock: false } } })
    expect(wild.combat.sight).toEqual({ on: true, tiles: 10, fullCircle: true, wallsBlock: false })
  })

  it('the checks say when the rule has no trainer to work with', () => {
    const { project } = world()
    project.combat.sight.on = true
    const withTrainer = checkProject(project).filter((issue) => issue.key.startsWith('sight'))
    expect(withTrainer).toHaveLength(0)
    here(project).characters = here(project).characters.filter((one) => one.id !== 'p-trainer')
    const keys = checkProject(project).map((issue) => issue.key)
    expect(keys).toContain('sight-no-trainers')
    project.combat.kind = 'none'
    expect(checkProject(project).map((issue) => issue.key)).toContain('sight-not-playable')
  })
})
