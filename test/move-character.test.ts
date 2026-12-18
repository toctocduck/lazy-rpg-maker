// @vitest-environment happy-dom
//
// A person is not a thing of one map. The shopkeeper of the square is wanted
// again in the shop of the next town, and making them again there would leave
// two of them: two conversations, two cards, and a save that remembers the wrong
// one. Carrying them is the answer, and what a maker would expect of a program
// is that the person arrives whole — the same id, the same name, the same talk.

import { beforeEach, describe, expect, it } from 'vitest'

import {
  createPlace,
  here,
  moveCharacter,
  moveCharacterToPlace,
  nameOf,
  placeCharacter,
  setTile,
  tileAt,
  TILE_INDEX,
  isSolidTile,
  type Project
} from '../src/shared/doc'
import { createProjectOfSize } from '../src/shared/starter-world'
import { openMoveCharacter } from '../src/renderer/src/dialogs'

/** A meadow with a farmer, and a cave next door. */
function twoScenes(): Project {
  const project = createProjectOfSize({ name: 'Two scenes', cols: 20, rows: 15, menu: false })
  const cave = createPlace('The cave', 12, 10)
  cave.id = 'p2'
  project.places.push(cave)
  project.activePlaceId = project.places[0].id
  return project
}

function farmerIn(project: Project): { id: string; name: string } {
  const farmer = placeCharacter(project, 'farmer', 2, 2)
  farmer.name = 'Nonna'
  farmer.lines = ['Supper is nearly ready.']
  return { id: farmer.id, name: farmer.name }
}

describe('moving a person to another scene', () => {
  it('carries them whole, and leaves the scene they came from', () => {
    const project = twoScenes()
    const farmer = farmerIn(project)
    const before = here(project).characters.length

    const spot = moveCharacterToPlace(project, farmer.id, 'p2')
    expect(spot?.placeId).toBe('p2')
    expect(here(project).characters.length).toBe(before - 1)

    const cave = project.places.find((place) => place.id === 'p2')!
    const arrived = cave.characters.find((one) => one.id === farmer.id)
    expect(arrived).toBeTruthy()
    // The card is the same card, and the name is still the name.
    expect(arrived?.name).toBe('Nonna')
    expect(arrived?.lines).toEqual(['Supper is nearly ready.'])
    expect(nameOf(project, arrived!)).toBe('Nonna')
    expect([arrived?.x, arrived?.y]).toEqual([spot?.col, spot?.row])
    // And they stand somewhere a person can stand: no wall, nobody else there.
    expect(isSolidTile(tileAt(cave.map, spot!.col, spot!.row))).toBe(false)
    const there = cave.characters.filter(
      (one) => Math.abs(one.x - spot!.col) < 1 && Math.abs(one.y - spot!.row) < 1
    )
    expect(there).toHaveLength(1)
  })

  it('lands near the hero of the scene that takes them in', () => {
    const project = twoScenes()
    const farmer = farmerIn(project)
    // The hero moves to the cave: the person carried over lands beside them,
    // which is where the player will walk in.
    project.activePlaceId = 'p2'
    placeCharacter(project, 'hero', 4, 3)
    project.activePlaceId = project.places[0].id

    const spot = moveCharacterToPlace(project, farmer.id, 'p2')
    expect(spot).toBeTruthy()
    expect(Math.abs(spot!.col - 4)).toBeLessThanOrEqual(1)
    expect(Math.abs(spot!.row - 3)).toBeLessThanOrEqual(1)
  })

  it('leaves the area they walked in behind, because an area belongs to a map', () => {
    const project = twoScenes()
    const farmer = farmerIn(project)
    here(project).zones = [{ id: 'z1', name: 'The square', col: 1, row: 1, cols: 4, rows: 4, ink: 0 }]
    here(project).characters.find((one) => one.id === farmer.id)!.walkZoneId = 'z1'

    moveCharacterToPlace(project, farmer.id, 'p2')
    const cave = project.places.find((place) => place.id === 'p2')!
    expect(cave.characters.find((one) => one.id === farmer.id)?.walkZoneId).toBeNull()
  })

  it('refuses the hero, the scene they are already in, and a scene that is not there', () => {
    const project = twoScenes()
    const farmer = farmerIn(project)
    const hero = project.places[0].characters.find((one) => one.kind === 'hero')!

    expect(moveCharacterToPlace(project, hero.id, 'p2')).toBeNull()
    expect(moveCharacterToPlace(project, farmer.id, project.places[0].id)).toBeNull()
    expect(moveCharacterToPlace(project, farmer.id, 'a-scene-from-the-future')).toBeNull()
    // Nothing moved: the three refusals left the world as it was.
    expect(project.places[0].characters.some((one) => one.id === farmer.id)).toBe(true)
    expect(project.places[1].characters).toHaveLength(0)
  })

  it('says no when the scene that would take them has no room', () => {
    const project = twoScenes()
    const farmer = farmerIn(project)
    const cave = project.places.find((place) => place.id === 'p2')!
    // Every cell of the cave is a wall: there is nowhere to put a person, and a
    // move that dropped them anyway would be a person inside the rock.
    for (let row = 0; row < cave.map.rows; row++) {
      for (let col = 0; col < cave.map.cols; col++) setTile(cave.map, col, row, TILE_INDEX.wall)
    }

    expect(moveCharacterToPlace(project, farmer.id, 'p2')).toBeNull()
    expect(project.places[0].characters.some((one) => one.id === farmer.id)).toBe(true)
    expect(cave.characters).toHaveLength(0)
  })
})

describe('the window that asks the scene', () => {
  beforeEach(() => {
    document.body.innerHTML = `
      <div id="move-overlay" class="overlay hidden">
        <div id="move-body"></div>
      </div>
    `
  })

  it('names the person, lists the scenes they are not in, and moves them', () => {
    const project = twoScenes()
    const farmer = farmerIn(project)
    const moved: string[] = []
    let cancelled = 0
    openMoveCharacter(project, farmer.id, {
      move: (placeId) => moved.push(placeId),
      cancel: () => {
        cancelled += 1
      }
    })

    const body = document.getElementById('move-body')!
    expect(body.textContent).toContain('Nonna')
    const select = document.getElementById('move-scene') as HTMLSelectElement
    expect(select).toBeTruthy()
    expect([...select.options].map((option) => option.value)).toEqual(['p2'])
    expect([...select.options].map((option) => option.textContent)).toEqual(['The cave'])

    document.getElementById('move-go')!.click()
    expect(moved).toEqual(['p2'])
    document.getElementById('move-cancel')!.click()
    expect(cancelled).toBe(1)
  })

  it('says there is nowhere to go when the world has one scene', () => {
    const project = createProjectOfSize({ name: 'One scene', cols: 12, rows: 10, menu: false })
    const farmer = placeCharacter(project, 'farmer', 2, 2)
    let cancelled = 0
    openMoveCharacter(project, farmer.id, { move: () => undefined, cancel: () => (cancelled += 1) })

    const body = document.getElementById('move-body')!
    expect(body.textContent).toContain('one scene')
    expect(document.getElementById('move-scene')).toBeNull()
    document.getElementById('move-cancel')!.click()
    expect(cancelled).toBe(1)
  })
})

describe('carrying a person by the cell', () => {
  it('refuses a cell outside the map, so nobody is left past the edge', () => {
    const project = twoScenes()
    const farmer = farmerIn(project)
    const map = here(project).map
    // The scene is 20 by 15: the four cells just outside it are not cells.
    expect(moveCharacter(project, farmer.id, -1, 2)).toBe(false)
    expect(moveCharacter(project, farmer.id, 2, -1)).toBe(false)
    expect(moveCharacter(project, farmer.id, map.cols, 2)).toBe(false)
    expect(moveCharacter(project, farmer.id, 2, map.rows)).toBe(false)
    const who = here(project).characters.find((one) => one.id === farmer.id)!
    expect([who.x, who.y]).toEqual([2, 2])
    // The last cell of the map is a cell.
    expect(moveCharacter(project, farmer.id, map.cols - 1, map.rows - 1)).toBe(true)
    expect([who.x, who.y]).toEqual([map.cols - 1, map.rows - 1])
  })
})
