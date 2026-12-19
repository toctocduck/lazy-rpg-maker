// The battle names people by their names.
//
// The foe is called by the name on its card, not by its kind; the hero's card
// shows the body the player is walking as now, so a chapter that changes the
// hero fights under that person's name; and the encounter a foe fights is
// looked up by the card's own id before its kind, so a game scales chapter by
// chapter. A wild beast has no card and keeps the name of its kind.

import { describe, expect, it } from 'vitest'

import { CHARACTERS, here, placeCharacter, type Character, type Project } from '../src/shared/doc'
import { advance, createState, startScene, talk, type GameState } from '../src/shared/game'
import { createProjectOfSize } from '../src/shared/starter-world'
import type { Fight } from '../src/shared/fight'

const still = { up: false, down: false, left: false, right: false }

/** A world with the turn battle and one battle scene to point a foe at. */
function world(kind: 'turn-types' | 'cursor-timing' = 'turn-types'): Project {
  const project = createProjectOfSize({ name: 'Names', cols: 20, rows: 15, menu: true })
  project.combat.kind = kind
  project.rules.health = 'hearts'
  project.rules.hearts = 9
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

/** The hero of the world, where createState will find them. */
function heroOf(project: Project): Character {
  const hero = here(project).characters.find((one) => one.kind === 'hero')
  if (!hero) throw new Error('no hero')
  return hero
}

/**
 * Talks to the foe in front of the hero: the fight that opens, once the
 * transition has let the screen come back.
 */
function fightAgainst(project: Project, state: GameState): Fight {
  expect(talk(state, project)).toBe(true)
  for (let i = 0; i < 20 && state.transition; i += 1) advance(state, project, still, 0.1)
  expect(state.fight).not.toBeNull()
  return state.fight as Fight
}

/** A foe of the kind, with the card name when one is given, at (3, 2). */
function foeAt(project: Project, kind: 'farmer' | 'mage', name?: string): Character {
  const foe = placeCharacter(project, kind, 3, 2)
  if (name !== undefined) foe.name = name
  foe.battleSceneId = 'battle1'
  return foe
}

/** The hero at (2, 2) looking right, and a fresh state that stands there. */
function heroReady(project: Project): GameState {
  const hero = heroOf(project)
  hero.x = 2
  hero.y = 2
  hero.direction = 'right'
  return createState(project)
}

describe('the foe is named by its card', () => {
  it('uses the name the card carries, not the kind', () => {
    const project = world()
    foeAt(project, 'farmer', 'Brise')
    const fight = fightAgainst(project, heroReady(project))
    expect(fight.foeName).toBe('Brise')
    expect(fight.foeKind).toBe('farmer')
    // The opening line of the log names the person too.
    expect(fight.log[0]).toContain('Brise')
  })

  it('falls back to the kind only when the card has no name', () => {
    const project = world()
    foeAt(project, 'farmer')
    const fight = fightAgainst(project, heroReady(project))
    expect(fight.foeName).toBe(CHARACTERS.farmer.name)
  })

  it('a card whose name is only spaces falls back to the kind', () => {
    const project = world()
    foeAt(project, 'farmer', '   ')
    const fight = fightAgainst(project, heroReady(project))
    expect(fight.foeName).toBe(CHARACTERS.farmer.name)
  })

  it('names the foe by its card in the cursor fight too', () => {
    const project = world('cursor-timing')
    foeAt(project, 'farmer', 'Brise')
    const fight = fightAgainst(project, heroReady(project))
    expect(fight.mode).toBe('cursor')
    expect(fight.foeName).toBe('Brise')
    expect(fight.mark).not.toBeNull()
  })
})

describe('the hero card shows the body being walked', () => {
  it('carries the name of the hero card', () => {
    const project = world()
    heroOf(project).name = 'Grisbino'
    foeAt(project, 'mage', 'Brise')
    const fight = fightAgainst(project, heroReady(project))
    expect(fight.heroName).toBe('Grisbino')
  })

  it('falls back to the kind of the hero when the card has no name', () => {
    const project = world()
    foeAt(project, 'mage')
    const fight = fightAgainst(project, heroReady(project))
    expect(fight.heroName).toBe(CHARACTERS.hero.name)
  })

  it('a chapter that changes the hero changes the name on the card', () => {
    const project = world()
    // Nonna waits at (5, 4) looking right, and the foe stands in front of her.
    const nonna = placeCharacter(project, 'farmer', 5, 4)
    nonna.name = 'Nonna'
    nonna.direction = 'right'
    const foe = placeCharacter(project, 'mage', 6, 4)
    foe.battleSceneId = 'battle1'
    project.scenes.push({
      id: 'intro',
      name: 'The change',
      transition: null,
      kind: 'story',
      song: null,
      chainId: null,
      steps: [{ kind: 'play-as', characterId: nonna.id }]
    })
    const state = createState(project)
    expect(startScene(state, project, 'intro')).toBe(true)
    for (let i = 0; i < 10 && state.cutscene; i += 1) advance(state, project, still, 0.1)
    expect(state.heroId).toBe(nonna.id)
    // The player now stands where Nonna stood, looking the way she looked.
    const fight = fightAgainst(project, state)
    expect(fight.heroName).toBe('Nonna')
    expect(fight.foeName).toBe(CHARACTERS.mage.name)
  })
})

describe('the encounter is looked up by id before kind', () => {
  it('an encounter keyed by the card id beats one keyed by kind', () => {
    const project = world()
    const foe = foeAt(project, 'farmer', 'Brise')
    project.combat.gen1 = { foes: { farmer: 'f1', [foe.id]: 'f3' } }
    const fight = fightAgainst(project, heroReady(project))
    expect(fight.battle?.encounterId).toBe('f3')
  })

  it('another card of the same kind still fights the kind encounter', () => {
    const project = world()
    const brise = foeAt(project, 'farmer', 'Brise')
    // A second farmer gets its own id while both are on the map, and only
    // Brise's id names the hard line.
    const piero = placeCharacter(project, 'farmer', 8, 8)
    piero.name = 'Piero'
    project.combat.gen1 = { foes: { farmer: 'f1', [brise.id]: 'f3' } }
    expect(piero.id).not.toBe(brise.id)
    // Piero takes Brise's place in front of the hero.
    here(project).characters = here(project).characters.filter((one) => one.id !== brise.id)
    piero.x = 3
    piero.y = 2
    piero.battleSceneId = 'battle1'
    const fight = fightAgainst(project, heroReady(project))
    expect(fight.battle?.encounterId).toBe('f1')
  })

  it('a project without gen1 fights the gentle default', () => {
    const project = world()
    foeAt(project, 'farmer', 'Brise')
    const fight = fightAgainst(project, heroReady(project))
    expect(fight.battle?.encounterId).toBe('f1')
  })
})
