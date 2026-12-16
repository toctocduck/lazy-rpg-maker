// The rules that cannot be moved: a farm whose clock has stopped needs a bed, a
// farm with no bed needs midnight, an animal needs the farm, and a friendship
// needs a morning. The window holds those switches still, and the data puts the
// world back on its feet when a file arrives without them.

import { describe, expect, it } from 'vitest'

import {
  DEFAULT_COMBAT,
  DEFAULT_FARM,
  DEFAULT_RULES,
  clockRuns,
  createPlace,
  daysTurn,
  farmOf,
  normalizeProject,
  placeCharacter,
  ruleLocks,
  type FarmConfig,
  type Project,
  type TimeMode
} from '../src/shared/doc'
import {
  advanceClock,
  createState,
  friendshipRuns,
  talk,
  type GameState
} from '../src/shared/game'

function world(options: {
  farm?: Partial<FarmConfig>
  time?: TimeMode
  combat?: string
} = {}): Project {
  const project = {
    format: 'lazy-rpg-maker',
    version: 14,
    name: 'Locks',
    transition: 'none',
    rules: { ...DEFAULT_RULES, health: 'none' },
    style: {},
    places: [createPlace('Yard', 12, 9)],
    activePlaceId: 'p1',
    assets: [],
    pictures: [],
    scenes: [],
    items: [
      {
        id: 'hay',
        name: 'Hay',
        icon: 'leaf',
        pocket: 'bag',
        effect: 'message',
        lines: [],
        start: 3,
        job: 'feed',
        plants: null,
        days: 1,
        price: 0
      }
    ],
    bag: { style: 'emerald', capacity: 20 },
    coins: { enabled: false, currencies: [] },
    combat: { ...DEFAULT_COMBAT, kind: options.combat ?? 'none' },
    farm: { ...DEFAULT_FARM, enabled: true, ...options.farm },
    title: {},
    flags: [],
    conversations: [],
    time: { mode: options.time ?? 'off', startHour: 9, daySeconds: 600, tint: false },
    journal: { enabled: false },
    menu: {},
    music: { enabled: false, songs: [] },
    quests: [],
    chains: []
  } as unknown as Project
  return project
}

const fields = (project: Project): string[] => ruleLocks(project).map((one) => `${one.field}:${one.value}`)

describe('what a farm cannot turn off', () => {
  it('keeps a bed when the clock has stopped', () => {
    const project = world({ time: 'off', farm: { bed: false, midnight: true } })
    // The rule says it out loud before anything is drawn.
    expect(fields(project)).toContain('farm.bed:on')
    const settled = normalizeProject(project)
    expect(farmOf(settled).bed).toBe(true)
  })

  it('keeps midnight when there is no bed and a clock to reach it', () => {
    const project = world({ time: 'game', farm: { bed: false, midnight: false } })
    expect(fields(project)).toContain('farm.midnight:on')
    const settled = normalizeProject(project)
    expect(farmOf(settled).midnight).toBe(true)
    // A farm with no bed needs the clock, so "off" is out of reach.
    expect(fields(project)).toContain('time.mode:on')
  })

  it('says nothing about a farm that can end a day either way', () => {
    const day = world({ time: 'game', farm: { bed: true, midnight: true } })
    expect(fields(day)).toEqual([])
    // A bed alone is enough, so midnight may be turned off.
    const noMidnight = world({ time: 'game', farm: { bed: true, midnight: false } })
    expect(fields(noMidnight)).toEqual([])
  })

  it('holds a bed on, even when it is already on, while the clock is off', () => {
    // The switch is still shown as held: it says why it cannot be turned off.
    const night = world({ time: 'off', farm: { bed: true, midnight: false } })
    expect(fields(night)).toEqual(['farm.bed:on'])
  })

  it('holds the farm on while the calm style is chosen', () => {
    expect(fields(world({ time: 'game', combat: 'time-energy' }))).toContain('farm.enabled:on')
    // With the farm off the switch stays free, or the style could never be put
    // on its feet: the window offers it, and the check says why.
    const off = world({ time: 'off', combat: 'time-energy', farm: { enabled: false } })
    expect(fields(off)).not.toContain('farm.enabled:on')
  })

  it('puts a bed under a farm that came from a file with no clock', () => {
    const project = normalizeProject({
      name: 'Old farm',
      map: { cols: 10, rows: 10, ground: new Array(100).fill(0) },
      farm: { enabled: true, bed: false, midnight: true },
      characters: [{ id: 'hero', kind: 'hero', x: 2, y: 2, lines: [] }],
      items: []
    })
    expect(project.farm.bed).toBe(true)
    expect(daysTurn(project)).toBe(true)
  })
})

describe('the two halves of the quiet games', () => {
  it('an animal does nothing when its switch is off', () => {
    const project = world({ time: 'game', farm: { animals: false } })
    placeCharacter(project, 'hero', 4, 4)
    placeCharacter(project, 'cow', 5, 4)
    project.places[0].characters[0].direction = 'right'
    const state: GameState = createState(project)
    talk(state, project)
    expect(state.fed).toEqual({})
    expect(state.bag.find((entry) => entry.id === 'hay')?.count).toBe(3)
  })

  it('an animal eats when the switch is on', () => {
    const project = world({ time: 'game' })
    placeCharacter(project, 'hero', 4, 4)
    const cow = placeCharacter(project, 'cow', 5, 4)
    project.places[0].characters[0].direction = 'right'
    const state: GameState = createState(project)
    talk(state, project)
    expect(state.fed[cow.id]).toBe(1)
  })

  it('an animal stays scenery when the farm is off, whatever its switch says', () => {
    const project = world({ time: 'game', farm: { enabled: false, animals: true } })
    expect(fields(project)).toContain('farm.animals:off')
    placeCharacter(project, 'hero', 4, 4)
    const cow = placeCharacter(project, 'cow', 5, 4)
    project.places[0].characters[0].direction = 'right'
    const state: GameState = createState(project)
    talk(state, project)
    expect(state.fed[cow.id]).toBeUndefined()
  })

  it('counts a friendship only when there is a morning to count', () => {
    const withClock = world({ time: 'game' })
    expect(friendshipRuns(withClock)).toBe(true)
    const noClock = world({ time: 'off', farm: { enabled: false } })
    expect(friendshipRuns(noClock)).toBe(false)
    expect(fields(noClock)).toContain('farm.friends:off')
    const switchedOff = world({ time: 'game', farm: { friends: false } })
    expect(friendshipRuns(switchedOff)).toBe(false)
  })

  it('raises a bond only when the switch is on', () => {
    const project = world({ time: 'game', farm: { friends: false } })
    const farmer = placeCharacter(project, 'farmer', 4, 5)
    farmer.direction = 'up'
    farmer.lines = ['Morning.']
    project.places[0].characters[0].direction = 'down'
    const state = createState(project)
    talk(state, project)
    expect(state.bonds[farmer.id]).toBeUndefined()
  })
})

describe('a world with no farm still counts its days', () => {
  it('turns the day at midnight when a clock runs', () => {
    const project = world({ time: 'game', farm: { enabled: false } })
    project.time = { ...project.time, startHour: 23, daySeconds: 60 }
    const state = createState(project)
    advanceClock(state, project, 120)
    expect(state.day).toBe(2)
    expect(clockRuns(project)).toBe(true)
  })

  it('leaves the day alone when the clock is off', () => {
    const project = world({ time: 'off', farm: { enabled: false } })
    const state = createState(project)
    advanceClock(state, project, 120)
    expect(state.day).toBe(1)
    expect(daysTurn(project)).toBe(false)
  })
})
