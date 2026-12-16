// The animals of the farm and the friends of the hero: the two pieces of the
// quiet games that were missing. An animal eats once a day and gives the morning
// after; a neighbour who is spoken to once a day becomes a friend.

import { describe, expect, it } from 'vitest'

import {
  DEFAULT_COMBAT,
  DEFAULT_FARM,
  DEFAULT_RULES,
  checkProject,
  createPlace,
  here,
  normalizeProject,
  placeCharacter,
  type Project
} from '../src/shared/doc'
import {
  BOND_FRIEND,
  BOND_MAX,
  advance,
  createState,
  friendsCount,
  talk,
  type GameState
} from '../src/shared/game'
import { applySave, captureSave } from '../src/shared/save'

function world(): Project {
  const project = {
    format: 'lazy-rpg-maker',
    version: 14,
    name: 'Barn',
    transition: 'none',
    rules: { ...DEFAULT_RULES, health: 'hearts', hearts: 3 },
    style: {},
    places: [createPlace('Yard', 14, 10)],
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
        lines: ['Dry and sweet.'],
        start: 3,
        job: 'feed',
        plants: null,
        days: 1,
        price: 0
      },
      {
        id: 'milk',
        name: 'Milk',
        icon: 'potion',
        pocket: 'bag',
        effect: 'heal',
        lines: ['Warm.'],
        start: 0,
        job: 'none',
        plants: null,
        days: 1,
        price: 6
      }
    ],
    bag: { style: 'emerald', capacity: 20 },
    coins: { enabled: false, currencies: [] },
    combat: { ...DEFAULT_COMBAT, kind: 'none' },
    farm: { ...DEFAULT_FARM, enabled: true },
    title: {},
    flags: [],
    conversations: [],
    time: { mode: 'off', startHour: 9, daySeconds: 600, tint: false },
    journal: { enabled: false },
    menu: {},
    music: { enabled: false, songs: [] },
    quests: [],
    chains: []
  } as unknown as Project
  placeCharacter(project, 'hero', 4, 4)
  const cow = placeCharacter(project, 'cow', 5, 4)
  cow.gives = { itemId: 'milk', currencyId: null, count: 1 }
  here(project).characters[0].direction = 'right'
  return project
}

function barn(project: Project): { state: GameState; cowId: string } {
  const cow = here(project).characters.find((who) => who.kind === 'cow')
  if (!cow) throw new Error('no cow')
  return { state: createState(project), cowId: cow.id }
}

/** The morning after: the same world, a day later, and the hero still there. */
function nextMorning(state: GameState, project: Project): void {
  state.day += 1
  const still = { up: false, down: false, left: false, right: false }
  for (let i = 0; i < 4; i += 1) advance(state, project, still, 0.05)
}

describe('the animals of the farm', () => {
  it('eats the feed the hero carries, once a day', () => {
    const project = world()
    const { state, cowId } = barn(project)
    const hay = state.bag.find((entry) => entry.id === 'hay')
    expect(hay?.count).toBe(3)
    expect(talk(state, project)).toBe(true)
    expect(hay?.count).toBe(2)
    expect(state.fed[cowId]).toBe(1)
    // The same morning it will not eat again.
    expect(talk(state, project)).toBe(true)
    expect(hay?.count).toBe(2)
  })

  it('gives its own thing the morning after a meal, once a day', () => {
    const project = world()
    const { state, cowId } = barn(project)
    talk(state, project)
    // Fed today, nothing to take yet: the cow says so.
    expect(talk(state, project)).toBe(true)
    expect(state.notice?.text).toBe('Cow has nothing more today.')
    expect(state.bag.some((entry) => entry.id === 'milk')).toBe(false)
    nextMorning(state, project)
    state.dialogue = null
    expect(talk(state, project)).toBe(true)
    expect(state.bag.find((entry) => entry.id === 'milk')?.count).toBe(1)
    expect(state.gathered[cowId]).toBe(2)
    // A second press the same day gives nothing.
    expect(talk(state, project)).toBe(true)
    expect(state.bag.find((entry) => entry.id === 'milk')?.count).toBe(1)
  })

  it('says there is nothing to eat, instead of a key that does nothing', () => {
    const project = world()
    project.items = project.items.filter((item) => item.id !== 'hay')
    const state = createState(project)
    expect(talk(state, project)).toBe(true)
    expect(state.notice?.text).toBe('Cow has nothing to eat.')
  })

  it('keeps the belly and the pail across a save', () => {
    const project = world()
    const { state, cowId } = barn(project)
    talk(state, project)
    nextMorning(state, project)
    state.dialogue = null
    talk(state, project)
    const data = captureSave(state)
    const back = createState(project)
    applySave(back, project, data)
    expect(back.fed[cowId]).toBe(1)
    expect(back.gathered[cowId]).toBe(2)
    expect(back.bag.find((entry) => entry.id === 'milk')?.count).toBe(1)
  })
})

describe('the friends of the hero', () => {
  it('counts one word a day, and no more', () => {
    const project = world()
    const farmer = placeCharacter(project, 'farmer', 4, 5)
    farmer.direction = 'up'
    farmer.lines = ['Nice weather today.']
    here(project).characters[0].direction = 'down'
    const state = createState(project)
    expect(talk(state, project)).toBe(true)
    expect(state.bonds[farmer.id]).toBe(1)
    // Out of the conversation, and back in: the same morning, the same word.
    state.dialogue = null
    expect(talk(state, project)).toBe(true)
    expect(state.bonds[farmer.id]).toBe(1)
    state.dialogue = null
    nextMorning(state, project)
    expect(talk(state, project)).toBe(true)
    expect(state.bonds[farmer.id]).toBe(2)
  })

  it('becomes a friend at five mornings and stops at ten', () => {
    const project = world()
    const mage = placeCharacter(project, 'mage', 4, 5)
    mage.direction = 'up'
    mage.lines = ['Mm.']
    here(project).characters[0].direction = 'down'
    const state = createState(project)
    for (let day = 1; day <= BOND_FRIEND; day += 1) {
      state.day = day
      state.dialogue = null
      talk(state, project)
    }
    expect(state.bonds[mage.id]).toBe(BOND_FRIEND)
    expect(friendsCount(state)).toBe(1)
    for (let day = BOND_FRIEND + 1; day <= BOND_MAX + 5; day += 1) {
      state.day = day
      state.dialogue = null
      talk(state, project)
    }
    expect(state.bonds[mage.id]).toBe(BOND_MAX)
  })

  it('does not make a friend of a chest or a cow', () => {
    const project = world()
    const chest = placeCharacter(project, 'chest', 4, 3)
    chest.direction = 'down'
    here(project).characters[0].direction = 'up'
    const state = createState(project)
    talk(state, project)
    expect(state.bonds[chest.id]).toBeUndefined()
  })
})

describe('the checks of a farm with animals', () => {
  it('says when an animal has nothing to eat', () => {
    const project = world()
    project.items = project.items.filter((item) => item.id !== 'hay')
    expect(checkProject(project).map((one) => one.key)).toContain('animal-no-feed')
  })

  it('says when the feed has nobody to eat it', () => {
    const project = world()
    here(project).characters = here(project).characters.filter((who) => who.kind !== 'cow')
    expect(checkProject(project).map((one) => one.key)).toContain('feed-no-animal')
    const good = world()
    const keys = checkProject(good).map((one) => one.key)
    expect(keys).not.toContain('animal-no-feed')
    expect(keys).not.toContain('feed-no-animal')
  })
})

describe('the face of an old project', () => {
  it('is lifted to the thin one, and a project of today keeps what it chose', () => {
    const old = normalizeProject({ format: 'lazy-rpg-maker', version: 3, style: { font: 'mono' } })
    expect(old.style.font).toBe('pocket')
    const today = normalizeProject({
      format: 'lazy-rpg-maker',
      version: 14,
      style: { font: 'mono' }
    })
    expect(today.style.font).toBe('mono')
  })
})
