// The action key is not a game of hunt the square. A neighbour is a drawing a
// tile and a half tall, so his hat is in the cell above his feet: a hero who
// stands beside the hat, or on a corner of the cell, is beside him, and the key
// says good morning there too.

import { describe, expect, it } from 'vitest'

import { normalizeProject, type Character, type Project } from '../src/shared/doc'
import { createState, nearbyOf, talk, type GameState } from '../src/shared/game'

/** A meadow with one neighbour at 4,4 and a hero somewhere near him. */
function world(extra: Array<Partial<Character>> = []): Project {
  return normalizeProject({
    name: 'The yard',
    places: [
      {
        id: 'p1',
        name: 'Yard',
        map: { cols: 10, rows: 10 },
        characters: [
          { id: 'hero', kind: 'hero', x: 2, y: 2 },
          {
            id: 'nonna',
            kind: 'farmer',
            x: 4,
            y: 4,
            direction: 'down',
            lines: ['Buongiorno, gatto.']
          },
          ...extra
        ],
        portals: []
      }
    ]
  })
}

/** The hero standing on one cell, looking one way. */
function heroAt(project: Project, col: number, row: number, direction: string): GameState {
  const state = createState(project)
  state.hero.x = col + 0.5
  state.hero.y = row + 0.75
  state.hero.direction = direction as GameState['hero']['direction']
  return state
}

describe('talking from anywhere next to someone', () => {
  it('answers from the four sides, as it always did', () => {
    for (const [col, row, direction] of [
      [3, 4, 'right'],
      [5, 4, 'left'],
      [4, 5, 'up'],
      [4, 3, 'down']
    ] as const) {
      const project = world()
      const state = heroAt(project, col, row, direction)
      expect(talk(state, project)).toBe(true)
      expect(state.dialogue?.speaker).toBe('Farmer')
    }
  })

  it('answers from the four corners too', () => {
    for (const [col, row, direction] of [
      [3, 3, 'right'],
      [5, 3, 'left'],
      [3, 5, 'right'],
      [5, 5, 'left']
    ] as const) {
      const project = world()
      const state = heroAt(project, col, row, direction)
      expect(talk(state, project)).toBe(true)
      expect(state.dialogue?.lines).toEqual(['Buongiorno, gatto.'])
    }
  })

  it('answers from the cell of the hat, which is half a cell above the feet', () => {
    // The hero stands on the cell above the neighbour's own and looks sideways:
    // the body of the neighbour reaches that cell, so the drawing beside the hero
    // is the neighbour, and he answers.
    const project = world()
    // From the side, on the row of the feet, the neighbour is the usual side.
    expect(nearbyOf(project, { x: 3.5, y: 4.75, direction: 'right', steps: 0 })?.id).toBe('nonna')
    // From the corner above, only his hat is beside the hero, and the hat counts.
    const state = heroAt(project, 3, 3, 'right')
    expect(talk(state, project)).toBe(true)
    expect(state.dialogue?.speaker).toBe('Farmer')
  })

  it('never lets a corner win over a side', () => {
    const project = world([
      { id: 'gatto', kind: 'cat', x: 4, y: 5, direction: 'up', lines: ['Miao.'] }
    ])
    const state = heroAt(project, 3, 4, 'right')
    expect(talk(state, project)).toBe(true)
    expect(state.dialogue?.speaker).toBe('Farmer')
  })

  it('does not answer for someone the world is hiding', () => {
    const project = world()
    const nonna = project.places[0].characters[1]
    nonna.visibleIf = {
      mode: 'all',
      tests: [{ kind: 'flag', flagId: 'arrivata', op: 'is', value: true }]
    }
    project.flags.push({ id: 'arrivata', kind: 'on', start: false, name: 'Arrivata', chainId: null })
    const state = heroAt(project, 3, 3, 'right')
    expect(talk(state, project)).toBe(false)
    expect(state.dialogue).toBeNull()
  })

  it('still says nothing when the hero is alone', () => {
    const project = normalizeProject({
      name: 'Empty',
      places: [
        {
          id: 'p1',
          name: 'Field',
          map: { cols: 10, rows: 10 },
          characters: [{ id: 'hero', kind: 'hero', x: 4, y: 4 }],
          portals: []
        }
      ]
    })
    const state = createState(project)
    state.hero.x = 4.5
    state.hero.y = 4.75
    expect(talk(state, project)).toBe(false)
  })
})
