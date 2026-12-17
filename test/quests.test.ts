// An errand, and the questions the program asks about it.
//
// The same answers have to come from wherever the quest came from: the checks
// window walking the project, the field that reads one line of Italian, and one
// day a file somebody wrote elsewhere.

import { describe, expect, it } from 'vitest'

import {
  checkProject,
  nextQuestId,
  placeCharacter,
  validateQuest,
  type Item,
  type Project,
  type Quest
} from '../src/shared/doc'
import { createProjectOfSize } from '../src/shared/starter-world'

function world(): Project {
  return createProjectOfSize({ name: 'A meadow', cols: 12, rows: 10, menu: false })
}

function item(id: string, name: string, start = 0): Item {
  return {
    id,
    name,
    icon: 'leaf',
    pocket: 'bag',
    effect: 'nothing',
    lines: [],
    start,
    job: 'none',
    plants: null,
    days: 1,
    price: 0
  }
}

function quest(project: Project, patch: Partial<Quest>): Quest {
  return {
    id: nextQuestId(project),
    name: 'The errand',
    kind: 'talk',
    giverId: project.places[0].characters[0]?.id ?? '',
    targetId: project.places[0].characters[0]?.id ?? '',
    itemId: null,
    count: 1,
    col: 0,
    row: 0,
    offer: ['One line'],
    remind: ['One line'],
    done: ['One line'],
    reward: null,
    chainId: null,
    ...patch
  }
}

/** A world with two people, the first of them the one who gives errands. */
function twoPeople(): { project: Project; nonna: string; hero: string } {
  const project = world()
  const hero = placeCharacter(project, 'hero', 1, 1).id
  const nonna = placeCharacter(project, 'farmer', 3, 3).id
  return { project, nonna, hero }
}

describe('the checks of one errand', () => {
  it('is silent about an errand that can be taken and finished', () => {
    const { project, nonna } = twoPeople()
    const errand = quest(project, { giverId: nonna, targetId: nonna })
    project.quests.push(errand)
    expect(validateQuest(project, errand)).toEqual([])
  })

  it('says so when the giver has nothing to say', () => {
    const { project, nonna } = twoPeople()
    const errand = quest(project, { giverId: nonna, targetId: nonna, offer: [], done: [] })
    project.quests.push(errand)
    expect(validateQuest(project, errand).map((issue) => issue.key)).toEqual(['quest-no-lines'])
  })

  it('flags the second errand of a giver, and not the first', () => {
    const { project, nonna } = twoPeople()
    const first = quest(project, { giverId: nonna, targetId: nonna, name: 'The mushrooms' })
    project.quests.push(first)
    const second = quest(project, { giverId: nonna, targetId: nonna, name: 'The bread' })
    project.quests.push(second)
    expect(validateQuest(project, first)).toEqual([])
    expect(validateQuest(project, second).map((issue) => issue.key)).toEqual(['quest-same-giver'])
    expect(validateQuest(project, second)[0].values.other).toBe('The mushrooms')
  })

  it('holds an errand that is not in the project yet against the ones that are', () => {
    const { project, nonna } = twoPeople()
    project.quests.push(quest(project, { giverId: nonna, targetId: nonna }))
    const preview = quest(project, { id: 'q9', giverId: nonna, targetId: nonna })
    expect(validateQuest(project, preview).map((issue) => issue.key)).toEqual(['quest-same-giver'])
  })

  it('asks where a fetched thing could come from', () => {
    const { project, nonna } = twoPeople()
    project.items.push(item('funghi', 'Mushrooms'))
    const errand = quest(project, {
      giverId: nonna,
      kind: 'fetch',
      itemId: 'funghi',
      count: 3
    })
    project.quests.push(errand)
    expect(validateQuest(project, errand).map((issue) => issue.key)).toEqual(['quest-nowhere'])

    // Three in the bag at the start is three the hero already has.
    project.items[0].start = 3
    expect(validateQuest(project, errand)).toEqual([])
  })

  it('asks what a fight is fought against', () => {
    const { project, nonna } = twoPeople()
    const errand = quest(project, { giverId: nonna, kind: 'fight', targetId: nonna })
    project.quests.push(errand)
    expect(validateQuest(project, errand).map((issue) => issue.key)).toEqual(['quest-no-fight'])
  })

  it('is the same answer the checks window gives for the whole project', () => {
    const { project, nonna } = twoPeople()
    const empty = quest(project, { giverId: nonna, targetId: nonna, offer: [], done: [] })
    project.quests.push(empty)
    const again = quest(project, { giverId: nonna, targetId: nonna })
    project.quests.push(again)
    const whole = checkProject(project).filter((issue) => issue.key.startsWith('quest-'))
    expect(whole).toEqual([...validateQuest(project, empty), ...validateQuest(project, again)])
  })
})
