// A chapter, and the line that says it.
//
// The map of the story is the place where the outline of a game is read: a
// chapter is a thread with a place, a sentence it asks and the people in it. What
// the line means is decided here, once, so the pane that shows it and the checks
// that will judge it cannot disagree.

import { describe, expect, it } from 'vitest'

import { here, placeCharacter, type Item, type Project } from '../src/shared/doc'
import { parseChapterLine } from '../src/shared/chapter'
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
