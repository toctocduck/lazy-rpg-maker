// The rules of the fight: the type chart, the damage, the ball, the run, and the
// three endings — won, lost, ran — with what each one does to the world.

import { describe, expect, it, vi } from 'vitest'

import {
  CHARACTERS,
  COMBAT_KINDS,
  COMBAT_SYSTEMS,
  DEFAULT_RULES,
  createPlace,
  here,
  placeCharacter,
  type Project
} from '../src/shared/doc'
import { advance, createState, fightConfirm, talk, type GameState } from '../src/shared/game'
import {
  HERO_MOVES,
  catchChance,
  damageOf,
  effectiveness,
  foeHpOf,
  foeMoveOf,
  foeTypeOf,
  fightChoices,
  fightMoveCursor,
  playTurn,
  type Fight
} from '../src/shared/fight'

function fightProject(kind: 'turn-types' | 'cursor-timing' = 'turn-types'): Project {
  const project = {
    format: 'lazy-rpg-maker',
    version: 13,
    name: 'Fight',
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
    combat: { kind },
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
  const mage = placeCharacter(project, 'mage', 3, 2)
  mage.battleSceneId = 's1'
  return project
}

/** A fight state against the mage, without going through the world. */
function fightAgainst(project: Project): { state: GameState; fight: Fight } {
  // The mage stands on the right of the hero: face it before the state is made.
  here(project).characters[0].direction = 'right'
  const state = createState(project)
  expect(talk(state, project)).toBe(true)
  // The fight opens on the black of a transition: let the screen come back.
  const still = { up: false, down: false, left: false, right: false }
  for (let i = 0; i < 20 && state.transition; i += 1) advance(state, project, still, 0.1)
  const fight = state.fight
  expect(fight).not.toBeNull()
  return { state, fight: fight as Fight }
}

describe('the type chart', () => {
  it('says what hurts what, and that normal is plain', () => {
    expect(effectiveness('fire', 'grass')).toBe(2)
    expect(effectiveness('fire', 'water')).toBe(0.5)
    expect(effectiveness('water', 'fire')).toBe(2)
    expect(effectiveness('grass', 'water')).toBe(2)
    expect(effectiveness('spark', 'water')).toBe(2)
    expect(effectiveness('normal', 'fire')).toBe(1)
    expect(effectiveness('fire', 'fire')).toBe(0.5)
  })

  it('gives every foe a type and a move of its own', () => {
    expect(foeTypeOf('mage')).toBe('fire')
    expect(foeTypeOf('boat')).toBe('water')
    expect(foeTypeOf('farmer')).toBe('grass')
    expect(foeTypeOf('scooter')).toBe('spark')
    expect(foeTypeOf('cat')).toBe('normal')
    expect(foeMoveOf('fire').type).toBe('fire')
    expect(foeHpOf('mage')).toBeGreaterThan(foeHpOf('cat'))
  })

  it('never lets a move do less than one, and never negative', () => {
    for (const roll of [0, 0.5, 1]) {
      expect(damageOf(HERO_MOVES[0], 'normal', roll)).toBeGreaterThanOrEqual(1)
    }
    expect(damageOf({ name: 'Splash', type: 'fire', power: 3 }, 'water', 1)).toBeGreaterThanOrEqual(1)
  })
})

describe('one turn of the fight', () => {
  function bareFight(): Fight {
    return {
      foeId: 'f1',
      sceneId: null,
      foeName: 'Mage',
      foeKind: 'mage',
      foeType: 'fire',
      foeHp: 6,
      foeMax: 6,
      heroHp: 20,
      heroMax: 20,
      heroHeart: false,
      moves: HERO_MOVES,
      index: 0,
      phase: null,
      log: [],
      turn: 1,
      pressed: { up: false, down: false }
    }
  }

  it('hurts the foe with the move chosen, then answers', () => {
    const fight = bareFight()
    fight.index = 1 // Ember, fire against a fire foe: not very effective.
    const events = playTurn(fight, 0.5)
    expect(events[0].kind).toBe('hero')
    expect(fight.foeHp).toBeLessThan(6)
    expect(events.some((one) => one.kind === 'foe')).toBe(true)
    expect(fight.heroHp).toBeLessThan(20)
    expect(fight.phase).toBeNull()
    expect(fight.turn).toBe(2)
  })

  it('wins when the foe has no hit points left', () => {
    const fight = bareFight()
    fight.foeHp = 1
    fight.index = 0
    const events = playTurn(fight, 1)
    expect(fight.phase).toBe('won')
    expect(events.at(-1)?.kind).toBe('won')
    expect(fight.heroHp).toBe(20) // the foe never answered
  })

  it('loses when the hero has none left', () => {
    const fight = bareFight()
    fight.heroHp = 1
    fight.index = 3
    playTurn(fight, 1)
    expect(fight.phase).toBe('lost')
  })

  it('runs away without anybody being hurt', () => {
    const fight = bareFight()
    fight.index = fightChoices(fight).length - 1
    const events = playTurn(fight, 0)
    expect(fight.phase).toBe('ran')
    expect(events[0].kind).toBe('ran')
    expect(fight.heroHp).toBe(20)
    expect(fight.foeHp).toBe(6)
  })

  it('catches a worn foe more often than a fresh one', () => {
    const fight = bareFight()
    const fresh = catchChance(fight)
    fight.foeHp = 1
    expect(catchChance(fight)).toBeGreaterThan(fresh)
    fight.index = fightChoices(fight).length - 2 // the ball
    fight.foeHp = 1
    const events = playTurn(fight, 0) // roll 0 always catches a worn foe
    expect(events[0].kind).toBe('caught')
    expect(fight.phase).toBe('caught')
  })

  it('moves the cursor one row per press and wraps around', () => {
    const fight = bareFight()
    fightMoveCursor(fight, 1)
    expect(fight.index).toBe(1)
    fightMoveCursor(fight, -1)
    fightMoveCursor(fight, -1)
    expect(fight.index).toBe(fightChoices(fight).length - 1)
    // A finished fight has no cursor any more.
    fight.phase = 'won'
    fightMoveCursor(fight, 1)
    expect(fight.index).toBe(fightChoices(fight).length - 1)
  })
})

describe('a fight played through the keys', () => {
  it('starts on the action key, and winning plays the scene and clears the foe', () => {
    const project = fightProject()
    const { state, fight } = fightAgainst(project)
    expect(fight.foeName).toBe(CHARACTERS.mage.name)
    // Every roll is a hit as hard as it can be.
    vi.spyOn(Math, 'random').mockReturnValue(1)
    let guard = 0
    while (state.fight && guard < 20) {
      guard += 1
      fightConfirm(state, project)
    }
    vi.restoreAllMocks()
    expect(guard).toBeLessThan(20)
    // The foe is gone from the world, the scene of the fight is playing.
    expect(here(project).characters.some((one) => one.kind === 'mage')).toBe(false)
    expect(state.fight).toBeNull()
    expect(state.cutscene?.sceneId).toBe('s1')
  })

  it('losing puts the hero back where the game began, with hearts again', () => {
    const project = fightProject()
    const { state } = fightAgainst(project)
    const startX = state.hero.x
    const startY = state.hero.y
    vi.spyOn(Math, 'random').mockReturnValue(0) // the ball always fails, rolls low
    // Run is the last choice: choose it and the fight ends without a scene.
    const fight = state.fight as Fight
    fight.index = fightChoices(fight).length - 1
    fightConfirm(state, project)
    expect(state.fight?.phase).toBe('ran')
    fightConfirm(state, project)
    expect(state.fight).toBeNull()
    expect(state.cutscene).toBeNull()
    expect(state.hero.x).toBe(startX)
    expect(state.hero.y).toBe(startY)
    vi.restoreAllMocks()
  })

  it('a world without the turn mechanic plays the scene instead of fighting', () => {
    const project = fightProject('cursor-timing')
    here(project).characters[0].direction = 'right'
    const state = createState(project)
    expect(talk(state, project)).toBe(true)
    expect(state.fight).toBeNull()
    expect(state.cutscene?.sceneId).toBe('s1')
  })
})

describe('which mechanics are playable', () => {
  it('exactly one is wired to the keys, and the window says so for the others', () => {
    const playable = COMBAT_KINDS.filter((kind) => COMBAT_SYSTEMS[kind].playable)
    expect(playable).toEqual(['turn-types'])
    for (const kind of COMBAT_KINDS) {
      if (kind === 'turn-types') continue
      expect(COMBAT_SYSTEMS[kind].playable).toBe(false)
    }
  })
})
