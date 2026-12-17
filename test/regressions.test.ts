// The defects that were found by reading the code, one test each, so they stay
// fixed. Every one of them was reproduced before it was mended: a save that
// forgot its scene, a door whose arrival cell was cut down to the wrong map, an
// errand counted in the wrong grid, a horse nobody could get on.

import { describe, expect, it } from 'vitest'

import {
  FEET_IN_CELL,
  TILE_INDEX,
  createPlace,
  heroOfWorld,
  here,
  normalizeProject,
  placeCharacter,
  setTile,
  type Project
} from '../src/shared/doc'
import { advance, createState, startTrip, talk } from '../src/shared/game'
import { DEFAULT_DOLL } from '../src/shared/doll'
import { applySave, captureSave, readSave } from '../src/shared/save'
import { createProjectOfSize } from '../src/shared/starter-world'

/** A world of two scenes: a meadow of twelve by ten and a cave of the same. */
function twoScenes(): Project {
  const project = createProjectOfSize({ name: 'Two scenes', cols: 12, rows: 10, menu: false })
  const cave = createPlace('A cave', 12, 10)
  cave.id = 'p2'
  project.places.push(cave)
  return project
}

describe('a save written in a scene of its own', () => {
  it('brings back the scene the hero was in, and the hero the player made', () => {
    const project = twoScenes()
    const state = createState(project)
    project.activePlaceId = 'p2'
    state.placeId = 'p2'
    state.hero.x = 3.5
    state.hero.y = 4 + FEET_IN_CELL
    state.heroDoll = { ...DEFAULT_DOLL, hair: 'long' }

    const read = readSave(JSON.parse(JSON.stringify(captureSave(state))))
    expect(read?.placeId).toBe('p2')
    expect(read?.heroDoll?.hair).toBe('long')

    project.activePlaceId = 'p1'
    const fresh = createState(project)
    expect(applySave(fresh, project, read)).toBe(true)
    expect(fresh.placeId).toBe('p2')
    expect(project.activePlaceId).toBe('p2')
    expect(fresh.heroDoll?.hair).toBe('long')
    expect(fresh.hero.x).toBeCloseTo(3.5, 5)
  })

  it('keeps a chest emptied in another scene empty', () => {
    const project = twoScenes()
    project.items.push({
      id: 'i1',
      name: 'Potion',
      icon: 'gem',
      pocket: 'bag',
      effect: 'message',
      lines: ['Glug.'],
      start: 0,
      job: 'none' as const,
      plants: null,
      days: 1,
      price: 0
    })
    project.activePlaceId = 'p2'
    const chest = placeCharacter(project, 'chest', 2, 2)
    chest.gives = { itemId: 'i1', currencyId: null, count: 1 }
    project.activePlaceId = 'p1'

    const state = createState(project)
    state.opened = [chest.id]
    const read = readSave(JSON.parse(JSON.stringify(captureSave(state))))

    const fresh = createState(project)
    expect(applySave(fresh, project, read)).toBe(true)
    // The list belongs to the world, not to the scene the hero happens to be in.
    expect(fresh.opened).toEqual([chest.id])
  })
})

describe('a cell that belongs to another scene', () => {
  it('a door into a bigger scene keeps the arrival cell it was given', () => {
    const project = normalizeProject({
      name: 'Doors',
      places: [
        {
          id: 'p1',
          name: 'Yard',
          map: { cols: 10, rows: 10 },
          characters: [{ id: 'hero', kind: 'hero', x: 1, y: 1 }],
          portals: [
            {
              id: 'g1',
              kind: 'teleport',
              col: 0,
              row: 5,
              toCol: 30,
              toRow: 20,
              toDirection: 'down',
              placeId: 'p2'
            }
          ]
        },
        { id: 'p2', name: 'Hall', map: { cols: 40, rows: 25 }, characters: [] }
      ]
    })
    const door = project.places[0].portals[0]
    expect([door.toCol, door.toRow]).toEqual([30, 20])
  })

  it('a cutscene cell of a bigger scene is not pulled into the first map', () => {
    const project = normalizeProject({
      name: 'Wide',
      places: [
        { id: 'p1', name: 'Small', map: { cols: 12, rows: 10 }, characters: [{ id: 'hero', kind: 'hero', x: 1, y: 1 }] },
        { id: 'p2', name: 'Big', map: { cols: 40, rows: 25 }, characters: [] }
      ],
      scenes: [
        {
          id: 's1',
          name: 'Up the valley',
          steps: [
            { kind: 'look', col: 30, row: 20, duration: 1 },
            { kind: 'move', characterId: 'hero', col: 31, row: 21, duration: 1 }
          ]
        }
      ]
    })
    expect(project.scenes[0].steps[0]).toMatchObject({ col: 30, row: 20 })
    expect(project.scenes[0].steps[1]).toMatchObject({ col: 31, row: 21 })
  })

  it('a "reach a place" errand is counted in the cells it names', () => {
    const project = normalizeProject({
      name: 'Errands',
      places: [
        { id: 'p1', name: 'Small', map: { cols: 12, rows: 10 }, characters: [{ id: 'hero', kind: 'hero', x: 1, y: 1 }] },
        { id: 'p2', name: 'Big', map: { cols: 40, rows: 25 }, characters: [] }
      ],
      quests: [{ id: 'q1', name: 'Walk', kind: 'visit', giverId: 'hero', col: 30, row: 20 }]
    })
    expect(project.quests[0]).toMatchObject({ col: 30, row: 20 })
  })
})

describe('the action key', () => {
  it('answers the question it opened, so a horse can be ridden', () => {
    const project = createProjectOfSize({ name: 'Ride', cols: 12, rows: 10, menu: false })
    const horse = placeCharacter(project, 'horse', 5, 5)
    const hero = project.places[0].characters.find((one) => one.kind === 'hero')
    if (!hero) throw new Error('the world has no hero')
    hero.x = 4
    hero.y = 5
    hero.direction = 'right'

    const state = createState(project)
    state.hero = { ...hero, x: 4.5, y: 5 + FEET_IN_CELL, steps: 0, direction: 'right' }

    // The first press asks, the second one answers: an exported game never calls
    // answerAsk itself, so the engine has to read the question here.
    expect(talk(state, project)).toBe(true)
    expect(state.ask?.mountId).toBe(horse.id)
    expect(state.riding).toBeNull()

    expect(talk(state, project)).toBe(true)
    expect(state.ask).toBeNull()
    expect(state.riding).toBe(horse.id)
  })
})

describe('where the hero may walk', () => {
  it('obeys the hero card in a scene that does not list the hero', () => {
    const project = twoScenes()
    const hero = project.places[0].characters.find((one) => one.kind === 'hero')
    if (!hero) throw new Error('the world has no hero')
    hero.moves = 'land'
    // The world itself lets anybody walk on water: what stops this hero is the
    // rule written on their own card.
    project.rules.water = 'walk'

    // A river down the second scene, which has no hero card of its own.
    const cave = project.places[1]
    for (let row = 0; row < cave.map.rows; row++) setTile(cave.map, 6, row, TILE_INDEX.water)

    const state = createState(project)
    project.activePlaceId = 'p2'
    state.placeId = 'p2'
    state.hero.x = 5.5
    state.hero.y = 5 + FEET_IN_CELL
    state.hero.direction = 'right'

    const right = { up: false, down: false, left: false, right: true }
    for (let step = 0; step < 20; step++) advance(state, project, right, 0.1)

    // A hero who may not walk on water stops at the bank, in every scene.
    expect(state.hero.x).toBeLessThan(6)
  })
})

describe('two people never share a name', () => {
  // A file as the app used to write it: every scene counted its people from one,
  // so the wardens of the second scene were handed the names the hero of the
  // first one carried. The hero is recognised by that name in whichever scene
  // they are drawn, so the player walked into the wood and came out a warden,
  // while a warden stood about wearing the player's face.
  function fileOfTwoScenes(dollInVillage = true): unknown {
    const villageHero = dollInVillage
      ? { id: 'p2', kind: 'hero', x: 6, y: 6, doll: { ...DEFAULT_DOLL, hair: 'long' } }
      : { id: 'p2', kind: 'hero', x: 6, y: 6 }
    return {
      name: 'Two',
      activePlaceId: 'p1',
      places: [
        {
          id: 'p1',
          name: 'The village',
          map: { cols: 12, rows: 10 },
          characters: [{ id: 'p3', kind: 'warden', x: 3, y: 3 }, villageHero],
          portals: [
            { id: 'g1', kind: 'door', col: 8, row: 8, placeId: 'p2', toCol: 6, toRow: 6, transition: 'none' }
          ]
        },
        {
          id: 'p2',
          name: 'The wood',
          map: { cols: 12, rows: 10 },
          characters: [
            { id: 'p1', kind: 'hero', x: 6, y: 6, doll: { ...DEFAULT_DOLL, hair: 'short' } },
            { id: 'p2', kind: 'warden', x: 2, y: 2 },
            { id: 'p3', kind: 'warden', x: 4, y: 4 }
          ]
        }
      ]
    }
  }

  it('gives the people of a second scene names of their own', () => {
    const project = normalizeProject(fileOfTwoScenes())
    const names = project.places.flatMap((place) => place.characters).map((one) => one.id)
    expect(new Set(names).size).toBe(names.length)
  })

  it('keeps the hero on the name they came with, since saves and errands leave it in writing', () => {
    const project = normalizeProject(fileOfTwoScenes())
    expect(heroOfWorld(project)?.id).toBe('p2')
    // One body, drawn once: the player drawn in the second scene is the same
    // person, so it is not a second person standing about.
    const heroes = project.places.flatMap((place) =>
      place.characters.filter((one) => one.kind === 'hero')
    )
    expect(heroes).toHaveLength(1)
  })

  it('keeps the face of the player drawn in the scene that had a drawing of them', () => {
    // The village never drew the player; the wood did. The one body keeps the
    // look, so nothing the maker drew goes lost with the second card.
    const project = normalizeProject(fileOfTwoScenes(false))
    expect(heroOfWorld(project)?.doll?.hair).toBe('short')
  })

  it('walks the player through a door as the player, however many wardens wait there', () => {
    const project = normalizeProject(fileOfTwoScenes())
    const state = createState(project)
    expect(state.heroId).toBe('p2')

    // The wood is two wardens now: nobody there answers to the hero's name, so
    // the player walks in as themselves.
    const wood = project.places[1]
    expect(wood.characters.map((one) => one.kind)).toEqual(['warden', 'warden'])
    expect(wood.characters.some((one) => one.id === state.heroId)).toBe(false)
  })

  it('walks through the door of the village and into the wood as the player', () => {
    const project = normalizeProject(fileOfTwoScenes())
    const state = createState(project)
    startTrip(state, project, here(project).portals[0])

    expect(state.placeId).toBe('p2')
    expect(here(project).characters.map((one) => one.kind)).toEqual(['warden', 'warden'])
    // The body the player moves is the hero the world drew, still, and it is
    // drawn with its own face in a scene that never drew it.
    expect(heroOfWorld(project)?.id).toBe(state.heroId)
    expect(here(project).characters.some((one) => one.id === state.heroId)).toBe(false)
  })

  it('moves the one hero instead of drawing a second when the hero is placed again', () => {
    const project = normalizeProject(fileOfTwoScenes())
    const before = heroOfWorld(project)
    if (!before) throw new Error('the world has no hero')
    project.activePlaceId = 'p2'
    const placed = placeCharacter(project, 'hero', 5, 5)

    expect(placed.id).toBe(before.id)
    expect(project.places[0].characters.some((one) => one.kind === 'hero')).toBe(false)
    expect(project.places[1].characters).toContain(placed)
    expect(
      project.places.flatMap((place) => place.characters).filter((one) => one.kind === 'hero')
    ).toHaveLength(1)
  })
})
