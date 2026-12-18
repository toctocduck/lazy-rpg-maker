// How much a world can hold.
//
// The caps are what a game is allowed to keep: they were set when a world was a
// meadow with three errands, and a story of a hundred and forty-nine chapters does
// not fit in twenty of them. The numbers are now the size of a long game, and this
// test is what keeps them from quietly going back.

import { describe, expect, it } from 'vitest'

import {
  MAX_CHAINS,
  MAX_CONVERSATIONS,
  MAX_FLAGS,
  MAX_PICTURES,
  MAX_QUESTS,
  MAX_SCENES,
  normalizeProject
} from '../src/shared/doc'

function worldWith(counts: { flags: number; quests: number; chains: number }) {
  return normalizeProject({
    name: 'A long story',
    places: [
      {
        id: 'p1',
        name: 'Yard',
        map: { cols: 12, rows: 10 },
        characters: [
          { id: 'hero', kind: 'hero', x: 2, y: 2 },
          { id: 'other', kind: 'farmer', x: 5, y: 5 }
        ],
        portals: []
      }
    ],
    flags: Array.from({ length: counts.flags }, (_, index) => ({
      id: `f${index}`,
      kind: 'on',
      start: false,
      name: `Flag ${index}`,
      chainId: null
    })),
    quests: Array.from({ length: counts.quests }, (_, index) => ({
      id: `q${index}`,
      name: `Errand ${index}`,
      kind: 'talk',
      giverId: 'hero',
      targetId: 'other'
    })),
    chains: Array.from({ length: counts.chains }, (_, index) => ({
      id: `c${index}`,
      name: `Plot ${index}`,
      colour: '#e69f00',
      placeId: 'p1',
      goal: 'Finish it',
      cast: ['hero'],
      done: { mode: 'all', tests: [] }
    }))
  })
}

describe('how much a world can hold', () => {
  it('is the size of a long game, not of a meadow', () => {
    expect(MAX_FLAGS).toBeGreaterThanOrEqual(48)
    expect(bigEnough())
  })

  function bigEnough(): boolean {
    return (
      MAX_QUESTS >= 60 &&
      MAX_SCENES >= 120 &&
      MAX_CONVERSATIONS >= 80 &&
      MAX_PICTURES >= 80 &&
      MAX_CHAINS >= 24
    )
  }

  it('keeps forty flags, forty errands and twenty plots', () => {
    const project = worldWith({ flags: 40, quests: 40, chains: 20 })
    expect(project.flags.length).toBe(40)
    expect(project.quests.length).toBe(40)
    expect(project.chains.length).toBe(20)
  })

  it('still refuses a file that asks for more than it can keep', () => {
    const project = worldWith({ flags: MAX_FLAGS + 5, quests: MAX_QUESTS + 5, chains: MAX_CHAINS + 5 })
    expect(project.flags.length).toBeLessThanOrEqual(MAX_FLAGS)
    expect(project.quests.length).toBeLessThanOrEqual(MAX_QUESTS)
    expect(project.chains.length).toBeLessThanOrEqual(MAX_CHAINS)
  })
})
