// The name under the box is the name of the person, not the name of the kind of
// thing they are. A piazza where everybody is called "Farmer" is a piazza of
// nobody, and it was what the box said: the engine read the drawing and forgot
// the name the maker had given.

import { describe, expect, it } from 'vitest'

import { normalizeProject, type Project } from '../src/shared/doc'
import { createState, talk } from '../src/shared/game'

/** A meadow with one neighbour, named or not, standing below the hero. */
function world(name: string | null, conversation = false): Project {
  return normalizeProject({
    name: 'The yard',
    places: [
      {
        id: 'p1',
        name: 'Yard',
        map: { cols: 10, rows: 10 },
        characters: [
          { id: 'hero', kind: 'hero', x: 4, y: 2 },
          {
            id: 'alex',
            kind: 'farmer',
            ...(name === null ? {} : { name }),
            x: 4,
            y: 3,
            direction: 'up',
            lines: conversation ? [] : ['Buongiorno.'],
            conversationId: conversation ? 'cv-alex' : null
          }
        ],
        portals: []
      }
    ],
    conversations: conversation
      ? [
          {
            id: 'cv-alex',
            ownerId: 'alex',
            chainId: null,
            nodes: [{ id: 'start', lines: ['Buongiorno, gatto.'], choices: [], next: null }]
          }
        ]
      : []
  })
}

/** The hero in front of the neighbour, one press of the action key. */
function pressed(project: Project): ReturnType<typeof createState> {
  const state = createState(project)
  state.hero.x = 4.5
  state.hero.y = 2.75
  state.hero.direction = 'down'
  expect(talk(state, project)).toBe(true)
  return state
}

describe('the name under the box', () => {
  it('is the name the maker gave, not the kind of thing', () => {
    const state = pressed(world('Alex'))
    expect(state.dialogue?.speaker).toBe('Alex')
    expect(state.dialogue?.lines).toEqual(['Buongiorno.'])
  })

  it('is the name of the person in a conversation too', () => {
    const state = pressed(world('Alex', true))
    expect(state.dialogue?.speaker).toBe('Alex')
    expect(state.dialogue?.lines).toEqual(['Buongiorno, gatto.'])
  })

  it('falls back to the kind when nobody gave a name', () => {
    const state = pressed(world(null))
    expect(state.dialogue?.speaker).toBe('Farmer')
  })

  it('says the name of an errand the same way', () => {
    const project = world('Alex')
    project.quests.push({
      id: 'q1',
      name: 'Il plettro',
      kind: 'fetch',
      giverId: 'alex',
      targetId: null,
      itemId: null,
      placeId: null,
      col: 0,
      row: 0,
      count: 1,
      chains: [],
      offer: ['Me ne serve uno.'],
      remind: ['Ne serve uno, dicevo.'],
      done: [],
      reward: null,
      choice: null
    })
    const state = pressed(project)
    expect(state.dialogue?.speaker).toBe('Alex')
    expect(state.dialogue?.lines).toEqual(['Me ne serve uno.'])
  })
})
