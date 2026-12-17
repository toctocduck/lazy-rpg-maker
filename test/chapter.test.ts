// A chapter, and the line that says it.
//
// The map of the story is the place where the outline of a game is read: a
// chapter is a thread with a place, a sentence it asks and the people in it. What
// the line means is decided here, once, so the pane that shows it and the checks
// that will judge it cannot disagree.

import { describe, expect, it } from 'vitest'

import {
  CHAIN_COLOURS,
  chapterFacts,
  chapterLine,
  chapterNumber,
  endsOn,
  here,
  normalizeProject,
  placeCharacter,
  validateChapter,
  type Item,
  type Project
} from '../src/shared/doc'
import { parseChapterLine } from '../src/shared/chapter'
import { createState, openChapter } from '../src/shared/game'
import { errandVerbOf } from '../src/shared/quest-line'
import { createProjectOfSize } from '../src/shared/starter-world'

/** A world with one place called The farm, a hero, a farmer and nothing else. */
function farm(): { project: Project; nonna: string } {
  const project = createProjectOfSize({ name: 'A meadow', cols: 12, rows: 10, menu: false })
  here(project).name = 'The farm'
  placeCharacter(project, 'hero', 1, 1)
  const nonna = placeCharacter(project, 'farmer', 3, 3)
  // A farmer with a name, because the line finds people by what they are called.
  nonna.name = 'Nonna'
  return { project, nonna: nonna.id }
}

function item(id: string, name: string): Item {
  return {
    id,
    name,
    icon: 'leaf',
    pocket: 'bag',
    effect: 'nothing',
    lines: [],
    start: 0,
    job: 'none',
    plants: null,
    days: 1,
    price: 0
  }
}

describe('the line of one chapter', () => {
  it('reads the name, the place and what it asks into one chapter', () => {
    const { project, nonna } = farm()
    project.items.push(item('funghi', 'Mushrooms'))

    const read = parseChapterLine(project, 'The old key @ The farm: bring 3 mushrooms to Nonna')

    expect(read.problems).toEqual([])
    expect(read.chapter?.name).toBe('The old key')
    expect(read.chapter?.placeId).toBe(here(project).id)
    expect(read.chapter?.goal).toBe('bring 3 mushrooms to Nonna')
    // The errand is the goal, read by the errand grammar: three mushrooms, and
    // Nonna is both the one who asks and the one who takes them.
    expect(read.chapter?.quest?.kind).toBe('fetch')
    expect(read.chapter?.quest?.count).toBe(3)
    expect(read.chapter?.cast).toEqual([nonna])
  })

  it('finds the place whatever the capitals, and by the name of the file too', () => {
    const { project } = farm()
    expect(parseChapterLine(project, 'The old key @ THE FARM: look around').chapter?.placeId).toBe(
      here(project).id
    )
    expect(parseChapterLine(project, 'The old key @ p1: look around').chapter?.placeId).toBe(
      here(project).id
    )
  })

  it('says which places there are when the line names one that is not here', () => {
    const { project } = farm()
    const read = parseChapterLine(project, 'The old key @ The cellar: look around')

    expect(read.chapter).toBeNull()
    expect(read.problems).toHaveLength(1)
    expect(read.problems[0].text).toBe(
      'There is no place called “The cellar”. This world has The farm.'
    )
  })

  it('keeps a goal that is not an errand as a sentence of the story', () => {
    const { project } = farm()
    const read = parseChapterLine(project, 'The long night @ The farm: count the stars')

    expect(read.errand).toBeNull()
    expect(read.chapter?.goal).toBe('count the stars')
    expect(read.chapter?.quest).toBeNull()
    expect(read.chapter?.cast).toEqual([])
  })

  it('holds a chapter whose errand cannot be made yet, and says what is missing', () => {
    const { project } = farm()
    // No mushrooms in this world: the chapter still stands, and the errand it
    // asks for is the thing the pane refuses.
    const read = parseChapterLine(project, 'The old key @ The farm: bring 3 mushrooms to Nonna')

    expect(read.chapter?.name).toBe('The old key')
    expect(read.chapter?.quest).toBeNull()
    expect(read.errand?.quest).toBeNull()
    expect(read.errand?.problems.map((one) => one.text)).toEqual([
      'There is no “mushrooms” among the items of this world.'
    ])
  })

  it('has a chapter without a place, because not every chapter happens somewhere', () => {
    const { project } = farm()
    const read = parseChapterLine(project, 'The long night: count the stars')

    expect(read.problems).toEqual([])
    expect(read.chapter?.placeId).toBeNull()
  })

  it('asks for the name, the place and the goal in the order the line reads them', () => {
    const { project } = farm()

    expect(parseChapterLine(project, '').problems[0].text).toMatch(/^Write the chapter first/)
    expect(parseChapterLine(project, 'The old key').problems[0].text).toMatch(/after a “:”/)
    expect(parseChapterLine(project, ': bring 3 mushrooms').problems[0].text).toBe(
      'Give the chapter a name: it is the title the map shows.'
    )
    expect(parseChapterLine(project, 'The old key @ : look around').problems[0].text).toBe(
      'The line opens a place with “@”, and names none.'
    )
    expect(parseChapterLine(project, 'The old key @ The farm:').problems[0].text).toBe(
      'Say what the chapter asks: it is the sentence the next one waits on.'
    )
  })

  it('says a name that is too long instead of cutting it in silence', () => {
    const { project } = farm()
    const long = 'a'.repeat(31)
    const read = parseChapterLine(project, `${long} @ The farm: look around`)

    expect(read.chapter).toBeNull()
    expect(read.problems[0].text).toBe('The name is 31 letters long: 30 at most.')
  })

  it('reads an Italian goal the way it reads an English one', () => {
    const { project } = farm()
    project.items.push(item('funghi', 'Funghi'))

    expect(errandVerbOf('porta 3 funghi a Nonna')).toBe('fetch')
    const read = parseChapterLine(project, 'La chiave @ The farm: porta 3 funghi a Nonna')
    expect(read.chapter?.quest?.kind).toBe('fetch')
    expect(read.chapter?.quest?.itemId).toBe('funghi')
  })
})

describe('the chapter a name already belongs to', () => {
  it('finds the chapter it edits instead of making a second one', () => {
    const { project } = farm()
    const line = 'The old key @ The farm: count the stars'
    const first = parseChapterLine(project, line).chapter
    project.chains.push({ ...first!, id: 'k1', colour: CHAIN_COLOURS[0] })

    const again = parseChapterLine(project, 'the OLD key @ The farm: count the stars')

    expect(again.chapter?.id).toBe('k1')
    expect(project.chains).toHaveLength(1)
    expect(validateChapter(project, again.chapter!)).toEqual([])
  })

  it('ends on the errand this world already has, and does not make a twin', () => {
    const { project } = farm()
    project.items.push(item('funghi', 'Mushrooms'))
    const line = 'The old key @ The farm: bring 3 mushrooms to Nonna'
    const first = parseChapterLine(project, line).chapter!
    project.chains.push({ ...first, id: 'k1', colour: CHAIN_COLOURS[0] })
    project.quests.push({ ...first.quest!, chainId: 'k1' })

    const again = parseChapterLine(project, line).chapter!

    expect(again.link?.id).toBe(first.quest!.id)
    expect(again.done).toEqual(endsOn(first.quest!.id))
    expect(again.done.tests).toHaveLength(1)
  })
})

describe('the chapter in the file', () => {
  it('keeps the place, the goal, the people and the gate across a save', () => {
    const { project, nonna } = farm()
    const placeId = here(project).id
    // A real errand, so the gate it names survives the reading of the file: one
    // that points at nothing is dropped, and the test below says so.
    const hero = here(project).characters.find((one) => one.kind === 'hero')
    project.quests.push({
      id: 'q9',
      name: 'Three mushrooms',
      kind: 'talk',
      giverId: nonna,
      targetId: hero ? hero.id : nonna,
      itemId: null,
      count: 1,
      placeId: null,
      col: 0,
      row: 0,
      offer: ['Mushrooms?'],
      remind: ['Still mushrooms.'],
      done: ['Thank you.'],
      reward: null,
      chainId: null
    })
    project.chains.push({
      id: 'k1',
      name: 'The old key',
      colour: CHAIN_COLOURS[0],
      placeId,
      goal: 'count the stars',
      cast: [nonna, 'nobody-at-all'],
      done: endsOn('q9')
    })

    const kept = normalizeProject(JSON.parse(JSON.stringify(project)) as Project)
    const one = kept.chains[0]

    expect(one.placeId).toBe(placeId)
    expect(one.goal).toBe('count the stars')
    // A person who is not in this world is not part of the chapter that names them.
    expect(one.cast).toEqual([nonna])
    expect(one.done?.tests).toEqual([{ kind: 'quest', questId: 'q9', state: 'done' }])
  })

  it('drops the gate of a chapter that waits for an errand the file does not have', () => {
    const { project } = farm()
    project.chains.push({
      id: 'k1',
      name: 'The old key',
      colour: CHAIN_COLOURS[0],
      placeId: null,
      goal: '',
      cast: [],
      done: endsOn('q-that-is-gone')
    })

    const kept = normalizeProject(JSON.parse(JSON.stringify(project)) as Project)

    expect(kept.chains[0].done?.tests).toEqual([])
  })

  it('opens a file written before chapters existed as the threads it had', () => {
    const { project } = farm()
    const raw = JSON.parse(JSON.stringify(project)) as Project
    raw.chains = [{ id: 'k1', name: 'The old key', colour: CHAIN_COLOURS[0] } as never]

    const kept = normalizeProject(raw)

    expect(chapterFacts(kept.chains[0])).toEqual({
      id: 'k1',
      name: 'The old key',
      placeId: null,
      goal: '',
      cast: [],
      done: { mode: 'all', tests: [] }
    })
  })

  it('drops the place of a chapter that names a place which is not there', () => {
    const { project } = farm()
    const raw = JSON.parse(JSON.stringify(project)) as Project
    raw.chains = [
      { id: 'k1', name: 'The old key', colour: CHAIN_COLOURS[0], placeId: 'p404', goal: 'x' } as never
    ]

    expect(normalizeProject(raw).chains[0].placeId).toBeNull()
  })
})

describe('the checks of a chapter', () => {
  it('says a name twice, in whatever capitals', () => {
    const { project } = farm()
    project.chains.push(
      { id: 'k1', name: 'The old key', colour: CHAIN_COLOURS[0] },
      { id: 'k2', name: 'the OLD key', colour: CHAIN_COLOURS[1] }
    )

    const issues = validateChapter(project, chapterFacts(project.chains[0]))
    expect(issues.map((one) => one.key)).toEqual(['chapter-twice'])
  })

  it('asks a chapter that asks something for the place it happens in', () => {
    const { project } = farm()
    project.chains.push({ id: 'k1', name: 'The old key', colour: CHAIN_COLOURS[0], goal: 'count the stars' })

    const issues = validateChapter(project, chapterFacts(project.chains[0]))
    expect(issues.map((one) => one.key)).toEqual(['chapter-no-place'])
  })

  it('asks a chapter that happens somewhere for the sentence it asks', () => {
    const { project } = farm()
    project.chains.push({
      id: 'k1',
      name: 'The old key',
      colour: CHAIN_COLOURS[0],
      placeId: here(project).id
    })

    expect(validateChapter(project, chapterFacts(project.chains[0])).map((one) => one.key)).toEqual([
      'chapter-no-goal'
    ])
  })

  it('says a chapter that ends on an errand of a chapter further on', () => {
    const { project } = farm()
    project.chains.push(
      { id: 'k1', name: 'The old key', colour: CHAIN_COLOURS[0], done: endsOn('q1') },
      { id: 'k2', name: 'The long night', colour: CHAIN_COLOURS[1] }
    )
    project.quests.push({
      id: 'q1',
      name: 'Three mushrooms',
      kind: 'fetch',
      giverId: null,
      targetId: null,
      itemId: null,
      count: 0,
      reward: null,
      lines: [],
      chainId: 'k2'
    } as never)

    const issues = validateChapter(project, chapterFacts(project.chains[0]))
    expect(issues.map((one) => one.key)).toEqual(['chapter-order'])
    expect(issues[0].values).toEqual({ name: 'The old key', other: 'Three mushrooms', later: 2 })
  })

  it('says nothing about a thread that is only a name and a colour', () => {
    const { project } = farm()
    project.chains.push({ id: 'k1', name: 'The old key', colour: CHAIN_COLOURS[0] })

    expect(validateChapter(project, chapterFacts(project.chains[0]))).toEqual([])
  })
})

describe('a chapter read back into its line', () => {
  it('writes the same line it was read from', () => {
    const { project } = farm()
    const line = 'The old key @ The farm: count the stars'
    const chapter = parseChapterLine(project, line).chapter!

    expect(chapterLine(project, chapter)).toBe(line)
  })

  it('is numbered by where it sits in the story, and one not there yet comes last', () => {
    const { project } = farm()
    project.chains.push(
      { id: 'k1', name: 'The old key', colour: CHAIN_COLOURS[0] },
      { id: 'k2', name: 'The long night', colour: CHAIN_COLOURS[1] }
    )
    const draft = parseChapterLine(project, 'A third one: look around').chapter!

    expect(chapterNumber(project, chapterFacts(project.chains[1]))).toBe(2)
    expect(chapterNumber(project, draft)).toBe(3)
  })
})

describe('the chapter the player is in', () => {
  /** A world of three chapters: the first ends on an errand, the others on nothing. */
  function story(): { project: Project; nonna: string } {
    const { project, nonna } = farm()
    const hero = here(project).characters.find((one) => one.kind === 'hero')
    project.quests.push({
      id: 'q9',
      name: 'Three mushrooms',
      kind: 'talk',
      giverId: nonna,
      targetId: hero ? hero.id : nonna,
      itemId: null,
      count: 1,
      placeId: null,
      col: 0,
      row: 0,
      offer: ['Mushrooms?'],
      remind: ['Still mushrooms.'],
      done: ['Thank you.'],
      reward: null,
      chainId: 'k1'
    })
    project.chains.push(
      {
        id: 'k1',
        name: 'The key',
        colour: CHAIN_COLOURS[0],
        placeId: null,
        goal: '',
        cast: [],
        done: endsOn('q9')
      },
      {
        id: 'k2',
        name: 'The door',
        colour: CHAIN_COLOURS[1],
        placeId: null,
        goal: '',
        cast: [],
        done: { mode: 'all', tests: [] }
      },
      {
        id: 'k3',
        name: 'The far shore',
        colour: CHAIN_COLOURS[2],
        placeId: null,
        goal: '',
        cast: [],
        done: { mode: 'all', tests: [] }
      }
    )
    return { project, nonna }
  }

  it('is the first one while the first one has not ended', () => {
    const { project } = story()
    const state = createState(project)

    expect(openChapter(state, project)?.id).toBe('k1')
  })

  it('moves on when the chapter before it ends', () => {
    const { project } = story()
    const state = createState(project)
    state.quests.q9 = 'done'

    // The second and the third end on nothing, so the story is as far as it goes.
    expect(openChapter(state, project)?.id).toBe('k3')
  })

  it('answers nothing in a world with no chapters', () => {
    const { project } = farm()
    const state = createState(project)

    expect(openChapter(state, project)).toBeNull()
  })
})
