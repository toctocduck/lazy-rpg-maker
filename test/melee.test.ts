// The fight in the open: no screen, no transition. A creature marked as a
// fighter stands on the map, the action key swings at the cell in front, walking
// past it costs a heart, and standing still turns the blow away.

import { describe, expect, it } from 'vitest'

import {
  DEFAULT_COMBAT,
  DEFAULT_FARM,
  DEFAULT_RULES,
  checkProject,
  createPlace,
  here,
  placeCharacter,
  type Character,
  type Direction,
  type Project
} from '../src/shared/doc'
import {
  FOE_POINTS,
  HURT_SECONDS,
  SWING_WAIT,
  advance,
  canStand,
  createState,
  foeOf,
  meleeStep,
  talk,
  type GameState
} from '../src/shared/game'

const still = { up: false, down: false, left: false, right: false }

function open(
  options: {
    health?: 'hearts' | 'none'
    hearts?: number
    kind?: 'action-items' | 'turn-types'
    facing?: Direction
    creature?: 'right' | 'above' | 'behind'
  } = {}
): Project {
  const project = {
    format: 'lazy-rpg-maker',
    version: 14,
    name: 'Open',
    transition: 'none',
    rules: { ...DEFAULT_RULES, health: options.health ?? 'hearts', hearts: options.hearts ?? 3 },
    style: {},
    places: [createPlace('Field', 12, 10)],
    activePlaceId: 'p1',
    assets: [],
    pictures: [],
    scenes: [],
    items: [],
    bag: { style: 'emerald', capacity: 30 },
    coins: { enabled: false, currencies: [] },
    combat: { ...DEFAULT_COMBAT, kind: options.kind ?? 'action-items' },
    title: {},
    flags: [],
    conversations: [],
    time: { mode: 'off', startHour: 9, daySeconds: 600, tint: true },
    journal: { enabled: false },
    menu: {},
    music: { enabled: false, songs: [] },
    quests: [],
    chains: [],
    farm: { ...DEFAULT_FARM }
  } as unknown as Project
  placeCharacter(project, 'hero', 4, 4)
  const hero = here(project).characters[0]
  hero.direction = options.facing ?? 'right'
  // The creature looks back along the row: its blow lands on the cell in front
  // of it, which is where the hero stands.
  const slime = placeCharacter(project, 'slime', 5, 4)
  slime.direction = 'left'
  slime.fighter = true
  if (options.creature === 'above') {
    slime.x = 4
    slime.y = 3
    slime.direction = 'down'
  }
  if (options.creature === 'behind') {
    // The same cell next to the hero, but looking away: it cannot reach him.
    slime.x = 3
    slime.y = 4
    slime.direction = 'left'
  }
  return project
}

function creature(project: Project): Character {
  const found = here(project).characters.find((who) => who.kind === 'slime')
  if (!found) throw new Error('no creature')
  return found
}

/** A state with the creature ready to blow, and the hero standing in front. */
function ready(project: Project): GameState {
  const state = createState(project)
  const foe = foeOf(state, creature(project).id)
  foe.wait = 0
  return state
}

describe('the fight in the open', () => {
  it('swings at the cell in front and fells a creature in two blows', () => {
    const project = open()
    const state = createState(project)
    const slime = creature(project)
    expect(talk(state, project)).toBe(true)
    expect(state.swing).toBeGreaterThan(0)
    expect(foeOf(state, slime.id).points).toBe(FOE_POINTS - 1)
    expect(state.fight).toBeNull()
    // A second press in the same breath is not a second blow.
    expect(talk(state, project)).toBe(true)
    expect(foeOf(state, slime.id).points).toBe(FOE_POINTS - 1)
    // Wait out the swing, then strike again: the creature falls.
    meleeStep(state, project, SWING_WAIT + 0.01, false)
    expect(talk(state, project)).toBe(true)
    expect(foeOf(state, slime.id).fallen).toBe(true)
    expect(foeOf(state, slime.id).points).toBe(0)
  })

  it('closes a fight errand the moment the fighter falls', () => {
    const project = open()
    const slime = creature(project)
    project.quests = [
      {
        id: 'q1',
        name: 'The slime in the field',
        kind: 'fight',
        giverId: 'c-farmer',
        targetId: slime.id,
        itemId: null,
        count: 1,
        placeId: null,
        col: 0,
        row: 0,
        offer: [],
        remind: [],
        done: [],
        reward: null,
        chainId: null
      }
    ]
    // No battle scene played and no end of scene: the last blow is the end of
    // the errand, the way it is in the games this style comes from.
    const taken = createState(project)
    taken.quests.q1 = 'active'
    foeOf(taken, slime.id).points = 1
    talk(taken, project)
    expect(taken.quests.q1).toBe('ready')

    // An errand still waiting to be offered is not touched by a stray blow.
    const waiting = createState(project)
    foeOf(waiting, slime.id).points = 1
    talk(waiting, project)
    expect(waiting.quests.q1).toBeUndefined()
  })

  it('frees the cell of a fallen creature, and leaves the others alone', () => {
    const project = open()
    const state = createState(project)
    const slime = creature(project)
    expect(canStand(project, 5.5, 4.5, 'hero', false, state)).toBe(false)
    const foe = foeOf(state, slime.id)
    foe.points = 1
    talk(state, project)
    expect(foe.fallen).toBe(true)
    expect(canStand(project, 5.5, 4.5, 'hero', false, state)).toBe(true)
  })

  it('hurts a hero who walks past, and spares one who stands still', () => {
    const project = open()
    const walking = ready(project)
    meleeStep(walking, project, 0.1, true)
    expect(walking.hp).toBe(2)
    expect(walking.hurt).toBeGreaterThan(0)
    expect(walking.standing).toBe(false)

    const standing = ready(project)
    meleeStep(standing, project, 0.1, false)
    expect(standing.hp).toBe(3)
    expect(standing.standing).toBe(true)
    // The blow met the shield: a spark, and the creature steps back.
    expect(standing.spark).not.toBeNull()
    expect(foeOf(standing, creature(project).id).shove).toBeGreaterThan(0)
  })

  it('cannot be hurt twice in the blink that follows a blow', () => {
    const project = open()
    const state = ready(project)
    meleeStep(state, project, 0.1, true)
    expect(state.hp).toBe(2)
    const foe = foeOf(state, creature(project).id)
    foe.wait = 0
    meleeStep(state, project, 0.1, true)
    expect(state.hp).toBe(2)
    // Once the blink is over the creature can reach the hero again.
    meleeStep(state, project, HURT_SECONDS, true)
    foe.wait = 0
    meleeStep(state, project, 0.1, true)
    expect(state.hp).toBe(1)
  })

  it('only strikes the cell the creature looks at', () => {
    const behind = open({ creature: 'behind' })
    const state = ready(behind)
    meleeStep(state, behind, 0.1, true)
    expect(state.hp).toBe(3)
    expect(state.spark).toBeNull()

    const above = open({ creature: 'above', facing: 'up' })
    const up = ready(above)
    meleeStep(up, above, 0.1, true)
    expect(up.hp).toBe(2)
  })

  it('takes no hearts in a world that has none', () => {
    const project = open({ health: 'none' })
    const state = ready(project)
    meleeStep(state, project, 0.1, true)
    expect(state.hp).toBe(0)
    expect(state.hurt).toBe(0)
  })

  it('brings the hero and the creatures back when the hearts run out', () => {
    const project = open({ hearts: 1 })
    const state = ready(project)
    meleeStep(state, project, 0.1, true)
    expect(state.hp).toBe(1)
    expect(state.transition).not.toBeNull()
    expect(state.foes).toEqual({})
  })

  it('is played through the clock of the world, standing or walking', () => {
    const project = open()
    const state = ready(project)
    // Standing in front of it: the shield holds, the heart stays.
    advance(state, project, still, 0.05)
    expect(state.hp).toBe(3)
    // The same frame, but walking: the blow lands and the hero blinks.
    const walking = ready(project)
    advance(walking, project, { ...still, left: true }, 0.05)
    expect(walking.hp).toBe(2)
    expect(walking.hurt).toBeGreaterThan(0)
  })

  it('fells a creature from the clock of the world, a breath between blows', () => {
    const project = open()
    const state = createState(project)
    const slime = creature(project)
    expect(talk(state, project)).toBe(true)
    // The blade is out for a moment: the world has to turn before it can come
    // out again, or a held key would fell the creature in one frame.
    for (let i = 0; i < 12; i += 1) advance(state, project, still, 0.05)
    expect(talk(state, project)).toBe(true)
    expect(foeOf(state, slime.id).fallen).toBe(true)
  })

  it('leaves the other styles exactly as they were', () => {
    const project = open({ kind: 'turn-types' })
    // In the other styles a fight is a scene, started by the field of the card.
    const slime = creature(project)
    slime.battleSceneId = 'battle'
    project.scenes.push({
      id: 'battle',
      name: 'The fight',
      kind: 'battle',
      transition: null,
      song: null,
      steps: [{ kind: 'say', speaker: '', lines: ['It is over.'] }]
    } as never)
    const state = createState(project)
    expect(talk(state, project)).toBe(true)
    // The turn-based style opens its own screen, behind its fade: no blade, no
    // points taken, no creature of the open.
    for (let i = 0; i < 20 && state.transition; i += 1) advance(state, project, still, 0.1)
    expect(state.fight).not.toBeNull()
    expect(state.swing).toBe(0)
    expect(state.foes).toEqual({})
  })

  it('says when the mark of a fighter is not used by the style, and when nobody fights', () => {
    const elsewhere = open({ kind: 'turn-types' })
    expect(checkProject(elsewhere).map((one) => one.key)).toContain('fighter-not-played')

    const empty = open()
    creature(empty).fighter = false
    expect(checkProject(empty).map((one) => one.key)).toContain('open-without-fighters')

    const good = open()
    const keys = checkProject(good).map((one) => one.key)
    expect(keys).not.toContain('fighter-not-played')
    expect(keys).not.toContain('open-without-fighters')
  })

  it('keeps the action key for the neighbours who are not fighters', () => {
    const project = open()
    const farmer = placeCharacter(project, 'farmer', 4, 5)
    farmer.direction = 'up'
    farmer.lines = ['Nice weather today.']
    here(project).characters[0].direction = 'down'
    const state = createState(project)
    expect(talk(state, project)).toBe(true)
    expect(state.dialogue).not.toBeNull()
    expect(state.swing).toBe(0)
    expect(foeOf(state, farmer.id).points).toBe(FOE_POINTS)
  })
})
