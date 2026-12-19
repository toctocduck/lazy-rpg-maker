// The fight through the keys: how a battle opens, what the menu offers, how it
// ends — won, lost or fled, for there is no ball — and what each ending does to
// the world. The rules of the Gen-1 pipeline itself are tested in
// gen1-fight.test.ts; the sliding mark of the cursor kind is tested at the bottom.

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
import {
  advance,
  createState,
  fightConfirm,
  playableFight,
  talk,
  type GameState
} from '../src/shared/game'
import {
  CURSOR_ZONE,
  advanceCursor,
  createFight,
  cursorAt,
  cursorGrade,
  cursorSpeedOf,
  fightChoices,
  playCursorTurn,
  type Fight
} from '../src/shared/fight'

function fightProject(
  kind: 'turn-types' | 'cursor-timing' | 'grid-3x3' = 'turn-types'
): Project {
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

describe('a fight played through the keys', () => {
  it('starts on the action key, and winning plays the scene and clears the foe', () => {
    // The mock goes on before the fight opens: the seed of the battle is drawn
    // from it, so the whole fight is deterministic.
    vi.spyOn(Math, 'random').mockReturnValue(0.5)
    const project = fightProject()
    const { state, fight } = fightAgainst(project)
    expect(fight.foeName).toBe(CHARACTERS.mage.name)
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

  it('runs away without anybody being hurt and without a scene', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.5)
    const project = fightProject()
    const { state, fight } = fightAgainst(project)
    const startX = state.hero.x
    const startY = state.hero.y
    const foeHp = fight.battle?.foe.hp
    // Run is the last choice: choose it and the fight ends without a scene.
    fight.index = fightChoices(fight).length - 1
    fightConfirm(state, project)
    expect(state.fight?.phase).toBe('ran')
    expect(fight.battle?.foe.hp).toBe(foeHp)
    fightConfirm(state, project)
    vi.restoreAllMocks()
    expect(state.fight).toBeNull()
    expect(state.cutscene).toBeNull()
    expect(state.hero.x).toBe(startX)
    expect(state.hero.y).toBe(startY)
  })

  it('losing puts the hero back where the game began, with hearts again', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.5)
    const project = fightProject()
    const { state, fight } = fightAgainst(project)
    const startX = state.hero.x
    const startY = state.hero.y
    // One hit point left: the answer of the foe puts the hero down.
    fight.battle!.player.hp = 1
    fightConfirm(state, project)
    expect(state.fight?.phase).toBe('lost')
    fightConfirm(state, project)
    vi.restoreAllMocks()
    expect(state.fight).toBeNull()
    expect(state.hp).toBe(9)
    expect(state.hero.x).toBe(startX)
    expect(state.hero.y).toBe(startY)
  })

  it('a world with a mechanic that is not played plays the scene instead', () => {
    const project = fightProject('grid-3x3')
    here(project).characters[0].direction = 'right'
    const state = createState(project)
    expect(talk(state, project)).toBe(true)
    expect(state.fight).toBeNull()
    expect(state.cutscene?.sceneId).toBe('s1')
  })
})

describe('the Gen-1 battle behind the keys', () => {
  it('opens with the stats of the data files, at the levels of the encounter', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.5)
    const project = fightProject()
    const { fight } = fightAgainst(project)
    vi.restoreAllMocks()
    const battle = fight.battle!
    // The default encounter is f1: Grisbino at 8 against a Stray at 6 (§6.4).
    expect(battle.encounterId).toBe('f1')
    expect(battle.player.level).toBe(8)
    expect(battle.player.maxHp).toBe(28)
    expect(battle.foe.level).toBe(6)
    expect(battle.foe.maxHp).toBe(21)
    expect(battle.foe.types).toEqual(['NORMAL'])
  })

  it('offers the four moves with their PP and a way out, and no ball', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.5)
    const project = fightProject()
    const { fight } = fightAgainst(project)
    vi.restoreAllMocks()
    const choices = fightChoices(fight)
    expect(choices).toHaveLength(5)
    expect(choices[0]).toBe('Scratch 10/10')
    expect(choices[4]).toBe('Run')
    expect(choices.join(' ')).not.toContain('Ball')
  })

  it('spends PP when a move is used', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.5)
    const project = fightProject()
    const { state, fight } = fightAgainst(project)
    fightConfirm(state, project)
    vi.restoreAllMocks()
    expect(fight.battle!.player.moves[0].pp).toBe(9)
  })

  it('lets the project document override the fight data', () => {
    vi.spyOn(Math, 'random').mockReturnValue(0.5)
    const project = fightProject()
    // The mage fights the third encounter of the design instead of the first.
    project.combat.gen1 = { foes: { mage: 'f3' } }
    const { fight } = fightAgainst(project)
    vi.restoreAllMocks()
    expect(fight.battle!.encounterId).toBe('f3')
    expect(fight.battle!.foe.fighterId).toBe('keeper')
    expect(fight.battle!.foe.level).toBe(12)
    expect(fight.battle!.foe.types).toEqual(['ROCK'])
  })
})

describe('which mechanics are playable', () => {
  it('three are played, and the rest are described', () => {
    const playable = COMBAT_KINDS.filter((kind) => COMBAT_SYSTEMS[kind].playable)
    expect(playable).toEqual(['turn-types', 'action-items', 'time-energy', 'cursor-timing'])
    // Two styles have no battle screen at all: the farm and the open.
    expect(playableFight('time-energy')).toBe(false)
    expect(playableFight('action-items')).toBe(false)
    for (const kind of COMBAT_KINDS) {
      if (playable.includes(kind)) continue
      expect(COMBAT_SYSTEMS[kind].playable).toBe(false)
    }
  })
})

describe('the opening of a fight', () => {
  it('closes the screen in a circle, not in a slow fade', () => {
    const project = fightProject()
    here(project).characters[0].direction = 'right'
    const state = createState(project)
    expect(talk(state, project)).toBe(true)
    expect(state.transition?.transition).toBe('iris')
  })

  it('starts the battle song as soon as the fight begins', () => {
    const project = fightProject()
    project.music = {
      enabled: true,
      songs: [
        {
          id: 'battle-song',
          name: 'Battle',
          bpm: 120,
          colour: 'warm',
          media: 'tape',
          loop: true,
          tracks: []
        }
      ],
      defaultSongId: null
    }
    project.scenes[0].song = 'battle-song'
    here(project).characters[0].direction = 'right'
    const state = createState(project)
    expect(talk(state, project)).toBe(true)
    // The transition has not run a single frame yet, and the music is already
    // the battle's: the cut is the moment of the engagement.
    expect(state.song).toBe('battle-song')
  })
})

describe('the fight of the sliding mark', () => {
  function cursorFight(): Fight {
    return createFight({
      foeId: 'f1',
      sceneId: null,
      foeName: 'Mage',
      heroName: 'Hero',
      foeKind: 'mage',
      mode: 'cursor',
      log: [],
      mark: { foeHp: 6, foeMax: 6, heroHp: 9, heroMax: 9, heroHeart: true, at: 0.5, way: 1 }
    })
  }

  it('moves the mark with the clock, and bounces off the two ends', () => {
    const fight = cursorFight()
    advanceCursor(fight, 0.1)
    expect(cursorAt(fight)).toBeCloseTo(0.59, 2)
    // Long enough to reach the end and come back: never past it.
    advanceCursor(fight, 5)
    expect(cursorAt(fight)).toBeGreaterThanOrEqual(0)
    expect(cursorAt(fight)).toBeLessThanOrEqual(1)
    // A fight that is over does not move any more.
    fight.phase = 'won'
    const stopped = cursorAt(fight)
    advanceCursor(fight, 1)
    expect(cursorAt(fight)).toBe(stopped)
  })

  it('gets faster on every turn, up to a limit', () => {
    const fight = cursorFight()
    const first = cursorSpeedOf(fight)
    fight.turn = 3
    expect(cursorSpeedOf(fight)).toBeGreaterThan(first)
    fight.turn = 40
    expect(cursorSpeedOf(fight)).toBeLessThanOrEqual(1.6)
  })

  it('reads the press: the middle is a clean hit, the window a hit, the rest a miss', () => {
    const fight = cursorFight()
    fight.mark!.at = 0.5
    expect(cursorGrade(fight)).toBe('perfect')
    fight.mark!.at = 0.5 + CURSOR_ZONE * 0.6
    expect(cursorGrade(fight)).toBe('hit')
    fight.mark!.at = 0.9
    expect(cursorGrade(fight)).toBe('miss')
  })

  it('hurts the foe on a hit and never the hero, and kills it in two clean hits', () => {
    const fight = cursorFight()
    fight.mark!.at = 0.5
    const first = playCursorTurn(fight, 0.5)
    expect(first[0]).toEqual({ kind: 'marker', grade: 'perfect' })
    expect(fight.mark!.foeHp).toBe(3)
    expect(fight.mark!.heroHp).toBe(9)
    expect(fight.turn).toBe(2)
    playCursorTurn(fight, 0.5)
    expect(fight.mark!.foeHp).toBe(0)
    expect(fight.phase).toBe('won')
  })

  it('lets the foe answer a miss, and loses the fight when the hearts run out', () => {
    const fight = cursorFight()
    fight.mark!.heroHp = 1
    fight.mark!.at = 1
    const events = playCursorTurn(fight, 0.5)
    expect(events.map((event) => event.kind)).toEqual(['marker', 'move', 'damage', 'faint', 'lost'])
    expect(fight.mark!.heroHp).toBe(0)
    expect(fight.phase).toBe('lost')
  })

  it('is started by a foe in a world that chose it, and played with the action key', () => {
    const project = fightProject('cursor-timing')
    const { state } = fightAgainst(project)
    const fight = state.fight as Fight
    expect(fight.mode).toBe('cursor')
    expect(cursorAt(fight)).toBe(0.5)
    // A press on the middle lands: the foe loses three of its six points.
    fightConfirm(state, project)
    expect(fight.mark!.foeHp).toBe(3)
    expect(fight.log.join(' ')).toContain('A clean hit on the middle!')
    // The mark wanders as the clock of the world moves, once the hit-stop of
    // the press is over.
    const before = cursorAt(fight)
    const still = { up: false, down: false, left: false, right: false }
    for (let i = 0; i < 6; i += 1) advance(state, project, still, 0.05)
    expect(cursorAt(fight)).not.toBe(before)
  })
})
