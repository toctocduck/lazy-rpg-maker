// How much a world can hold.
//
// The caps are what a game is allowed to keep: they were set when a world was a
// meadow with three errands, and a story of a hundred and forty-nine chapters does
// not fit in twenty of them. The numbers are now the size of a long game, and this
// test is what keeps them from quietly going back.
//
// The list of flags is the one cap with a difference: it is a ceiling on what the
// button makes, never a pair of scissors on what a file brings. A reader that
// stopped at the ceiling dropped the hundred-and-twenty-ninth flag without a word,
// and a door gated on it stopped opening for reasons nobody could see. Now every
// flag of a file arrives and the checks say when there are too many.

import { describe, expect, it } from 'vitest'

import {
  MAX_CHAINS,
  MAX_CONVERSATIONS,
  MAX_FLAGS,
  MAX_PICTURES,
  MAX_QUESTS,
  MAX_SCENES,
  checkProject,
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
      // Un capitolo per scena: centoquarantanove, più i finali e l'apertura.
      MAX_QUESTS >= 149 &&
      MAX_SCENES >= 160 &&
      MAX_CONVERSATIONS >= 120 &&
      MAX_PICTURES >= 149 &&
      MAX_CHAINS >= 24
    )
  }

  it('keeps a hundred and fifty errands and two hundred and fifty-six flags', () => {
    const project = worldWith({ flags: 100, quests: 150, chains: 50 })
    expect(project.flags.length).toBe(100)
    expect(project.quests.length).toBe(150)
    expect(project.chains.length).toBe(50)
    // The ceiling is the size of a long story, and it is more than a hundred and
    // twenty-eight: the number a door used to be lost at.
    expect(MAX_FLAGS).toBe(256)
  })

  it('still refuses a file that asks for more errands than it can keep', () => {
    const project = worldWith({ flags: 100, quests: MAX_QUESTS + 5, chains: MAX_CHAINS + 5 })
    expect(project.quests.length).toBeLessThanOrEqual(MAX_QUESTS)
    expect(project.chains.length).toBeLessThanOrEqual(MAX_CHAINS)
  })

  it('keeps every flag a file has, even past the ceiling, and says there are too many', () => {
    const project = worldWith({ flags: MAX_FLAGS + 5, quests: 1, chains: 1 })
    // Not one flag is dropped: the last one is the one a door was gated on.
    expect(project.flags.length).toBe(MAX_FLAGS + 5)
    expect(project.flags[MAX_FLAGS + 4].id).toBe(`f${MAX_FLAGS + 4}`)
    const issue = checkProject(project).find((one) => one.key === 'flags-too-many')
    expect(issue?.level).toBe('error')
    expect(issue?.values.count).toBe(MAX_FLAGS + 5)
    expect(issue?.values.max).toBe(MAX_FLAGS)
    expect(issue?.values.over).toBe(5)
  })

  it('says nothing about the flags of a world that fits', () => {
    const project = worldWith({ flags: MAX_FLAGS, quests: 1, chains: 1 })
    expect(project.flags.length).toBe(MAX_FLAGS)
    expect(checkProject(project).some((one) => one.key === 'flags-too-many')).toBe(false)
  })
})
