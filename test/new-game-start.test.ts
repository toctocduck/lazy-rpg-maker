// A new game begins where the hero is drawn, every time: the scene the editor
// had open (activePlaceId) is a window, not a beginning, so "new game" must not
// start there when the hero stands somewhere else. Only "Play from here" names
// a place and starts in it.

import { describe, expect, it } from 'vitest'

import { FEET_IN_CELL, normalizeProject, type Project } from '../src/shared/doc'
import { createState, menuConfirm, startWorld } from '../src/shared/game'

/** Two meadows: the hero is drawn in the second, the editor has the first open. */
function worldWithHeroAway(): Project {
  return normalizeProject({
    name: 'Two meadows',
    activePlaceId: 'p1',
    title: { menu: true },
    places: [
      { id: 'p1', name: 'First', map: { cols: 10, rows: 10 }, characters: [] },
      {
        id: 'p2',
        name: 'Second',
        map: { cols: 12, rows: 8 },
        characters: [{ id: 'hero', kind: 'hero', x: 6, y: 4, direction: 'up' }]
      }
    ]
  })
}

describe('a new game starts at the beginning', () => {
  it('createState begins in the place of the hero, not in activePlaceId', () => {
    const project = worldWithHeroAway()
    expect(project.activePlaceId).toBe('p1')
    const state = createState(project)
    expect(state.placeId).toBe('p2')
    expect(project.activePlaceId).toBe('p2')
    expect(state.hero.x).toBe(6.5)
    expect(state.hero.y).toBe(4 + FEET_IN_CELL)
    expect(state.hero.direction).toBe('up')
    expect(state.start).toEqual({ x: 6.5, y: 4 + FEET_IN_CELL, direction: 'up' })
  })

  it('a named start place wins, for Play from here', () => {
    const project = worldWithHeroAway()
    const state = createState(project, null, null, 'p1')
    expect(state.placeId).toBe('p1')
    // No hero in p1: the player stands in the middle of it, as the world's hero.
    expect(state.hero.x).toBe(5)
    expect(state.hero.y).toBe(5)
    expect(state.heroId).toBe('hero')
  })

  it('startWorld (New game from the menu) begins at the hero again', () => {
    const project = worldWithHeroAway()
    const state = createState(project)
    // The player wanders off to the first meadow and the menu is opened again.
    project.activePlaceId = 'p1'
    state.placeId = 'p1'
    startWorld(state, project)
    expect(state.placeId).toBe('p2')
    expect(project.activePlaceId).toBe('p2')
    expect(state.hero.x).toBe(6.5)
  })

  it('menuConfirm on "new" always begins at the beginning', () => {
    const project = worldWithHeroAway()
    const state = createState(project)
    state.menu = { index: 0 }
    state.placeId = 'p1'
    project.activePlaceId = 'p1'
    expect(menuConfirm(state, project)).toBe(true)
    expect(state.menu).toBeNull()
    expect(state.placeId).toBe('p2')
    expect(state.hero.x).toBe(6.5)
    expect(state.flags).toEqual(createState(worldWithHeroAway()).flags)
  })

  it('a world without a hero falls back to the first place', () => {
    const project = normalizeProject({
      name: 'No hero',
      activePlaceId: 'p2',
      places: [
        { id: 'p1', name: 'First', map: { cols: 10, rows: 10 }, characters: [] },
        { id: 'p2', name: 'Second', map: { cols: 12, rows: 8 }, characters: [] }
      ]
    })
    const state = createState(project)
    // normalizeProject draws a hero in the first place when none exists.
    expect(state.placeId).toBe('p1')
    expect(state.heroId).not.toBeNull()
  })
})
