// A door that does not open.
//
// Every house on a map has a door, and most of them are nobody's business: the
// hero walks into one, and the house answers. It is a door in a wall, so the bump
// is the gesture, and it says one line per press and lets the hero stay put.

import { describe, expect, it } from 'vitest'

import {
  TILE_INDEX,
  normalizeProject,
  setTile,
  type Project
} from '../src/shared/doc'
import { advance, createState, startTrip } from '../src/shared/game'

const still = { up: false, down: false, left: false, right: false }

/** A yard with a house on the fourth column and a shut door in its wall. */
function world(lines: string[]): Project {
  const project = normalizeProject({
    name: 'The houses',
    places: [
      {
        id: 'p1',
        name: 'Yard',
        map: { cols: 12, rows: 10 },
        characters: [{ id: 'hero', kind: 'hero', x: 4, y: 3, direction: 'down' }],
        portals: [
          {
            id: 's1',
            kind: 'shut',
            col: 4,
            row: 4,
            toCol: 4,
            toRow: 4,
            toDirection: 'down',
            transition: 'none',
            sceneId: null,
            placeId: null,
            lines
          }
        ]
      }
    ]
  })
  // The wall the door stands in.
  setTile(project.places[0].map, 4, 4, TILE_INDEX.wall)
  return project
}

/** Walking into the door until it answers, and never past it. */
function press(project: Project, steps = 0): ReturnType<typeof createState> {
  const state = createState(project)
  state.hero.x = 4.5
  state.hero.y = 3.75
  state.hero.direction = 'down'
  state.hero.steps = steps
  state.notice = null
  for (let index = 0; index < 60 && !state.notice; index += 1) {
    advance(state, project, { ...still, down: true }, 0.05)
  }
  return state
}

describe('a door that does not open', () => {
  it('says its line and lets the hero stay where he is', () => {
    const project = world(['Chiusa, nessuno in casa.'])
    const state = press(project)
    expect(state.placeId).toBe('p1')
    // Still on his own cell: the wall stopped him, and the door did not move him.
    expect(Math.floor(state.hero.y)).toBe(3)
    expect(state.notice?.text).toBe('Chiusa, nessuno in casa.')
  })

  it('goes through its lines, one for each step the hero had taken', () => {
    const project = world(['Chiusa, nessuno in casa.', 'Casa occupata. Meglio andare.'])
    expect(press(project, 0).notice?.text).toBe('Chiusa, nessuno in casa.')
    expect(press(project, 1).notice?.text).toBe('Casa occupata. Meglio andare.')
    expect(press(project, 2).notice?.text).toBe('Chiusa, nessuno in casa.')
  })

  it('keeps its lines when the file is read back', () => {
    const project = world(['Non risponde nessuno.', 'Sarà al mercato.'])
    const portal = project.places[0].portals[0]
    expect(portal.kind).toBe('shut')
    expect(portal.lines).toEqual(['Non risponde nessuno.', 'Sarà al mercato.'])
  })

  it('says something even when nobody wrote a line', () => {
    const project = world([])
    const state = createState(project)
    startTrip(state, project, project.places[0].portals[0])
    expect(state.notice?.text).toBe('It does not open.')
  })
})
