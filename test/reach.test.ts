// What the hero can reach: the thing in front of them, whichever way they turn,
// and the ground they leave behind when they get off a ride.

import { describe, expect, it } from 'vitest'

import {
  DEFAULT_RULES,
  FEET_IN_CELL,
  createPlace,
  placeCharacter,
  type Project
} from '../src/shared/doc'
import { answerAsk, cellInFront, createState, inFrontOf, talk } from '../src/shared/game'

/** One open place, ten by ten, with nothing in it. */
function openWorld(name: string): Project {
  const project = {
    format: 'lazy-rpg-maker',
    version: 13,
    name,
    transition: 'none',
    rules: { ...DEFAULT_RULES },
    style: {},
    places: [],
    activePlaceId: '',
    assets: [],
    pictures: [],
    scenes: [],
    items: [],
    bag: { style: 'emerald', capacity: 30 },
    coins: { enabled: false, currencies: [] },
    combat: { kind: 'none' },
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
  const place = createPlace('One', 10, 10)
  project.places = [place]
  project.activePlaceId = place.id
  return project
}

describe('the cell in front of the hero', () => {
  const sides: Array<['left' | 'right' | 'up' | 'down', number, number]> = [
    ['right', 4, 5],
    ['left', 6, 5],
    ['down', 5, 4],
    ['up', 5, 6]
  ]

  it('finds the sign from all four sides, not only from above and below', () => {
    for (const [direction, col, row] of sides) {
      const project = openWorld('Signs')
      const sign = placeCharacter(project, 'sign', 5, 5)
      const hero = placeCharacter(project, 'hero', col, row)
      hero.direction = direction
      const state = createState(project)
      state.hero = { ...hero, x: col + 0.5, y: row + FEET_IN_CELL, steps: 0 }
      expect(cellInFront(state.hero), direction).toEqual([5, 5])
      expect(inFrontOf(project, state.hero, state)?.id, direction).toBe(sign.id)
      // And the action key opens the sign, not a shrug.
      expect(talk(state, project), direction).toBe(true)
      expect(state.dialogue, direction).not.toBeNull()
    }
  })
})

describe('getting off a ride', () => {
  it('does not leave the scooter standing on a doorway', () => {
    const project = openWorld('Doorstep')
    const elsewhere = createPlace('Inside', 10, 10)
    elsewhere.id = 'p2'
    project.places.push(elsewhere)
    // A door on the cell the scooter stands on: the way in must stay usable.
    project.places[0].portals.push({
      id: 'd1',
      kind: 'door',
      col: 2,
      row: 3,
      toCol: 5,
      toRow: 5,
      toDirection: 'down',
      transition: 'none',
      sceneId: null,
      placeId: 'p2'
    })
    placeCharacter(project, 'hero', 2, 2)
    const scooter = placeCharacter(project, 'scooter', 2, 3)
    const state = createState(project)
    // On it, and standing on the door.
    expect(talk(state, project)).toBe(true)
    expect(state.ask?.mountId).toBe(scooter.id)
    expect(answerAsk(state, project, true)).toBe(true)
    expect(state.riding).toBe(scooter.id)
    // Off it: the hero steps aside, the scooter goes somewhere that is not a door.
    expect(talk(state, project)).toBe(true)
    expect(state.riding).toBeNull()
    expect(state.notice?.text).toBe('You get off.')
    expect([scooter.x, scooter.y]).not.toEqual([2, 3])
    const onDoorway = project.places[0].characters.some(
      (one) => Math.floor(one.x) === 2 && Math.floor(one.y) === 3
    )
    expect(onDoorway).toBe(false)
  })
})
