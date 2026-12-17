// @vitest-environment happy-dom
//
// The editor says names, never ids.
//
// "Given by p3" is a sentence only the file understands: the maker sees a farmer
// they placed, and a door on the map. Every window that names a person, a way out
// or a line of a conversation asks the project for the name, and this test is what
// keeps it that way — it reads the sentences the windows would show and refuses an
// id in any of them.

import { describe, expect, it } from 'vitest'

import {
  checkProject,
  here,
  nameOf,
  nextQuestId,
  placeCharacter,
  setTile,
  TILE_INDEX,
  validateQuest,
  type Portal,
  type Project,
  type Quest
} from '../src/shared/doc'
import { createProjectOfSize, createStarterProject } from '../src/shared/starter-world'
import { issueText, questTargetName } from '../src/renderer/src/dialogs'

/** The shapes an id comes in: p3 for a person, q9 for an errand, c1 for a coin. */
const AN_ID = /\b[pcifqs]\d+\b/

function world(): Project {
  return createProjectOfSize({ name: 'A meadow', cols: 12, rows: 10, menu: false })
}

function errand(project: Project, patch: Partial<Quest>): Quest {
  const giver = here(project).characters[0]?.id ?? ''
  return {
    id: nextQuestId(project),
    name: 'The errand',
    kind: 'talk',
    giverId: giver,
    targetId: giver,
    itemId: null,
    count: 1,
    placeId: null,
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

function portal(id: string, col: number, row: number, toCol: number, toRow: number): Portal {
  return {
    id,
    kind: 'door',
    col,
    row,
    toCol,
    toRow,
    toDirection: 'down',
    transition: 'none',
    sceneId: null,
    placeId: null
  }
}

describe('what the windows say', () => {
  it('names the person an errand is about, and the one who gives it', () => {
    const project = world()
    const nonna = placeCharacter(project, 'farmer', 3, 3)
    nonna.name = 'Nonna'

    const about = errand(project, { kind: 'talk', giverId: nonna.id, targetId: nonna.id })
    project.quests.push(about)
    expect(questTargetName(project, about)).toBe('Nonna')

    // A second errand from the same person: the line says who, by name.
    const second = errand(project, { giverId: nonna.id, targetId: nonna.id })
    project.quests.push(second)
    const issue = validateQuest(project, second).find((one) => one.key === 'quest-same-giver')
    expect(issue).toBeDefined()
    expect(issueText(issue!)).toBe('Nonna gives two quests, but only The errand is offered.')
  })

  it('says somebody is gone instead of printing the id that is gone', () => {
    const project = world()
    const nonna = placeCharacter(project, 'farmer', 3, 3)
    nonna.name = 'Nonna'
    const about = errand(project, { kind: 'talk', giverId: nonna.id, targetId: 'p99' })
    project.quests.push(about)
    expect(questTargetName(project, about)).toBe('somebody who is gone')

    const missing = validateQuest(project, about).find((one) => one.key === 'quest-no-target')
    expect(missing).toBeDefined()
    expect(issueText(missing!)).not.toMatch(AN_ID)
  })

  it('names a way out by what it looks like, and two of them by their kinds', () => {
    const project = world()
    setTile(here(project).map, 6, 6, TILE_INDEX.wall)
    here(project).portals.push(portal('p1', 2, 2, 6, 6))
    const wall = checkProject(project).find((one) => one.key === 'portal-in-wall')
    expect(wall).toBeDefined()
    expect(issueText(wall!)).toBe('A Door lands on solid ground at 6,6.')

    const project2 = world()
    here(project2).portals.push(portal('p1', 2, 2, 3, 3), portal('p2', 2, 2, 4, 4))
    const twice = checkProject(project2).find((one) => one.key === 'portal-twice')
    expect(twice).toBeDefined()
    expect(issueText(twice!)).toBe(
      'Two ways out share the cell 2,2, a Door and a Door: only the first can be stepped on.'
    )
  })

  it('counts a line of a conversation instead of naming its node', () => {
    const project = world()
    const nonna = placeCharacter(project, 'farmer', 3, 3)
    nonna.name = 'Nonna'
    const talk = {
      id: 't1',
      name: 'Nonna',
      ownerId: nonna.id,
      chainId: null,
      nodes: [
        { id: 'n1', lines: ['One'], choices: [], next: null, when: { mode: 'all' as const, tests: [] } },
        { id: 'n2', lines: ['Two'], choices: [], next: null, when: { mode: 'all' as const, tests: [] } }
      ]
    }
    nonna.conversationId = talk.id
    project.conversations.push(talk)
    nonna.lines = []
    const orphan = checkProject(project).find((one) => one.key === 'node-unreachable')
    expect(orphan).toBeDefined()
    expect(issueText(orphan!)).toBe('Line 2 of Nonna cannot be reached: nothing leads to it.')
  })

  it('shows no id at all in what the lazy village has to say', () => {
    const project = createStarterProject()
    // Break it in every way that used to print an id: a giver with a second
    // errand, a door in a wall, a thing the world no longer has, a conversation
    // nobody reaches.
    const farmer = here(project).characters.find((one) => one.kind === 'farmer')!
    for (const quest of project.quests) quest.giverId = farmer.id
    here(project).portals.push(portal('p7', 2, 2, 1, 1))
    setTile(here(project).map, 1, 1, TILE_INDEX.wall)
    project.items.push({
      id: 'i9',
      name: 'A thing',
      icon: 'leaf',
      pocket: 'bag',
      effect: 'nothing',
      lines: [],
      start: 0,
      job: 'none',
      plants: null,
      days: 1,
      price: 0
    })
    project.quests.push(
      errand(project, { name: 'About nothing', kind: 'fetch', itemId: 'i9', count: 1 })
    )
    project.quests.push(errand(project, { name: 'About a ghost', kind: 'talk', targetId: 'p42' }))

    const lines = checkProject(project).map((issue) => issueText(issue))
    expect(lines.length).toBeGreaterThan(3)
    for (const line of lines) expect(line).not.toMatch(AN_ID)

    // And the names a maker sees are the ones they gave.
    expect(nameOf(project, farmer)).toBe('Farmer')
  })
})
