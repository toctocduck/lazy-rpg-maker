// An errand, and the questions the program asks about it.
//
// The same answers have to come from wherever the quest came from: the checks
// window walking the project, the field that reads one line of Italian, and one
// day a file somebody wrote elsewhere.

import { describe, expect, it } from 'vitest'

import {
  checkProject,
  createPlace,
  nameOf,
  nextQuestId,
  placeCharacter,
  validateQuest,
  type Item,
  type Project,
  type Quest
} from '../src/shared/doc'
import { createState, refreshQuests } from '../src/shared/game'
import { parseQuestLine, questRepair, sentenceOf } from '../src/shared/quest-line'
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

  it('points at a stranger, in the quest and in the thing it asks for', () => {
    const { project, nonna } = twoPeople()
    const stranger = quest(project, { giverId: 'c99', targetId: 'c99' })
    project.quests.push(stranger)
    expect(validateQuest(project, stranger).map((issue) => issue.key)).toEqual([
      'quest-no-giver',
      'quest-no-target'
    ])

    const ghost = quest(project, { giverId: nonna, kind: 'fetch', itemId: 'ghost', count: 2 })
    project.quests.push(ghost)
    expect(validateQuest(project, ghost).map((issue) => issue.key)).toEqual(['quest-no-item'])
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

/** A kitchen: Nonna by her sprite sheet, mushrooms and a ring in the bag list. */
function kitchen(): { project: Project; nonna: string; cat: string } {
  const project = world()
  placeCharacter(project, 'hero', 1, 1)
  project.assets.push({
    id: 's-nonna',
    name: 'Nonna',
    kind: 'walker',
    png: '',
    feet: { x: 0, y: 0, w: 1, h: 1 }
  })
  const nonna = placeCharacter(project, 'farmer', 3, 3, 's-nonna').id
  project.assets.push({
    id: 's-gatto',
    name: 'Gatto',
    kind: 'walker',
    png: '',
    feet: { x: 0, y: 0, w: 1, h: 1 }
  })
  const cat = placeCharacter(project, 'cat', 5, 5, 's-gatto').id
  project.items.push(item('funghi', 'Funghi'))
  project.items.push(item('anello', 'Anello'))
  project.coins = {
    enabled: true,
    currencies: [{ id: 'monete', name: 'Monete', symbol: 'm', start: 0 }]
  }
  return { project, nonna, cat }
}

describe('the repair of an errand that says nothing', () => {
  it('writes the three lines it would have been made with, and the line goes', () => {
    const { project, nonna } = twoPeople()
    const silent = quest(project, { giverId: nonna, targetId: nonna, offer: [], done: [] })
    project.quests.push(silent)
    const issue = validateQuest(project, silent)[0]
    expect(issue.key).toBe('quest-no-lines')

    const repair = questRepair(project, issue)
    expect(repair?.questId).toBe(silent.id)
    Object.assign(silent, repair?.patch)
    expect(silent.offer.length).toBe(1)
    expect(silent.remind.length).toBe(1)
    expect(silent.done.length).toBe(1)
    expect(validateQuest(project, silent)).toEqual([])
  })

  it('mends nothing else: a choice is not a repair', () => {
    const { project, nonna } = twoPeople()
    const twice = quest(project, { giverId: nonna, targetId: nonna })
    project.quests.push(twice)
    const second = quest(project, { giverId: nonna, targetId: nonna })
    project.quests.push(second)
    const issue = validateQuest(project, second).find((one) => one.key === 'quest-same-giver')
    expect(issue).toBeDefined()
    expect(questRepair(project, issue!)).toBeNull()

    // A line whose errand is no longer there mends nothing either.
    const vanished = { ...issue!, key: 'quest-no-lines' as const, values: { name: 'x', id: 'q9' } }
    expect(questRepair(project, vanished)).toBeNull()
  })
})

describe('one line, read as an errand', () => {
  it('reads a delivery, and a reward of money', () => {
    const { project, nonna, cat: from } = kitchen()
    const read = parseQuestLine('Porta 3 funghi a Nonna -> 10 monete', project, from)
    expect(read.problems).toEqual([])
    const quest = read.quest
    expect(quest).not.toBeNull()
    expect(quest?.kind).toBe('fetch')
    expect(quest?.count).toBe(3)
    expect(quest?.itemId).toBe('funghi')
    // Bringing them is done at the person who asked for them.
    expect(quest?.giverId).toBe(nonna)
    expect(quest?.reward).toEqual({ itemId: null, currencyId: 'monete', count: 10 })
    // The three lines are there, so the errand is not created silent.
    expect(quest?.offer.length).toBe(1)
    expect(quest?.remind.length).toBe(1)
    expect(quest?.done.length).toBe(1)
    expect(quest?.name).toContain('3')
    // Nothing gives mushrooms yet: the one reusable check says so, as a note.
    expect(read.issues.map((issue) => issue.key)).toEqual(['quest-nowhere'])
    expect(read.issues[0].level).toBe('info')
  })

  it('reads a gathering, a reward of one thing, and who asks', () => {
    const { project, cat: byKind } = kitchen()
    const read = parseQuestLine('Raccogli 2 funghi -> 1 anello', project, byKind)
    expect(read.problems).toEqual([])
    expect(read.quest?.kind).toBe('find')
    expect(read.quest?.count).toBe(2)
    expect(read.quest?.giverId).toBe(byKind)
    expect(read.quest?.reward).toEqual({ itemId: 'anello', currencyId: null, count: 1 })
  })

  it('reads a word to say and a foe to beat, by the name on the sprite sheet', () => {
    const { project, nonna, cat } = kitchen()
    const talk = parseQuestLine('Parla con nonna', project, nonna)
    expect(talk.problems).toEqual([])
    expect(talk.quest?.kind).toBe('talk')
    expect(talk.quest?.targetId).toBe(nonna)

    const fight = parseQuestLine('Uccidi il Gatto', project, nonna)
    expect(fight.problems).toEqual([])
    expect(fight.quest?.kind).toBe('fight')
    expect(fight.quest?.targetId).toBe(cat)
  })

  it('says what it could not read, in words the maker can act on', () => {
    const { project, nonna } = kitchen()
    const ask = (line: string) => parseQuestLine(line, project, nonna)

    expect(ask('').problems[0].text).toContain('Bring 3 mushrooms to Nonna')
    expect(ask('Compra il pane').problems[0].text).toContain('bring')
    expect(ask('Porta 3 sassi a Nonna').problems[0].text).toContain('sassi')
    expect(ask('Porta 3 funghi a Nessuno').problems[0].text).toContain('Nessuno')
    expect(ask('Porta 3 funghi a Nonna -> 10 gemme').problems[0].text).toContain('gemme')
    expect(ask('Raccogli 2 funghi a Nonna').problems[0].text).toContain('Nonna')
    expect(ask('Porta 3 funghi a Nonna -> 1 anello -> 2 monete').problems.length).toBe(1)
    // A line with a problem makes no errand at all: half a quest is worse.
    expect(ask('Porta 3 sassi a Nonna').quest).toBeNull()
  })

  it('makes one sentence of the kind picked and the words after it', () => {
    // The list of errands and the field beside it are one thing: what comes out
    // is the sentence the parser already reads.
    expect(sentenceOf('find', '3 mushrooms')).toBe('Find 3 mushrooms')
    expect(sentenceOf('fetch', '3 mushrooms to Nonna -> 10 coins')).toBe(
      'Bring 3 mushrooms to Nonna -> 10 coins'
    )
    expect(sentenceOf('talk', 'Nonna')).toBe('Talk to Nonna')
    // A sentence that brings its own verb keeps it: a pasted line, or one typed
    // in Italian, is read and not corrected.
    expect(sentenceOf('fetch', 'Bring 1 Old key to Mage')).toBe('Bring 1 Old key to Mage')
    expect(sentenceOf('fetch', 'Porta 3 funghi a Nonna -> 10 monete')).toBe(
      'Porta 3 funghi a Nonna -> 10 monete'
    )
    expect(sentenceOf('find', 'Raccogli 3 funghi')).toBe('Raccogli 3 funghi')
    // Nothing typed is nothing to read.
    expect(sentenceOf('find', '   ')).toBe('')
  })

  it('reads the sentence the list and the field make into the kind picked', () => {
    const { project, cat } = kitchen()
    const find = parseQuestLine(sentenceOf('find', '2 Funghi'), project, cat)
    expect(find.quest?.kind).toBe('find')
    expect(find.quest?.count).toBe(2)
  })

  it('says it in the language of the workshop, and shows a line it reads', () => {
    const { project, nonna } = kitchen()
    // The Italian verbs are read, but the windows never show one: what a person
    // reads is the sentence they can type.
    const italian = /(porta|portare|riporta|riportare|raccogli|raccogliere|consegna|consegnare|uccidi|uccidere|sconfiggi|parla con|parlare con)/i
    for (const line of ['', 'Compra il pane']) {
      expect(parseQuestLine(line, project, nonna).problems[0].text).not.toMatch(italian)
    }
    // And the sentence it shows as an example parses: the only complaints are
    // about a world that has no mushrooms, none about the words.
    const example = parseQuestLine('Bring 3 mushrooms to Nonna -> 10 coins', project, nonna)
    expect(example.problems.every((one) => !/Start with the kind/.test(one.text))).toBe(true)
  })

  it('says when the money it pays in is turned off', () => {
    const { project, nonna } = kitchen()
    project.coins.enabled = false
    const read = parseQuestLine('Porta 3 funghi a Nonna -> 10 monete', project, nonna)
    expect(read.quest).toBeNull()
    expect(read.problems[0].text).toContain('monete')
  })

  it('asks which person is meant when two are called the same', () => {
    const { project, nonna } = kitchen()
    placeCharacter(project, 'farmer', 7, 7, 's-nonna')
    const read = parseQuestLine('Parla con Nonna', project, nonna)
    expect(read.quest).toBeNull()
    expect(read.problems[0].text).toMatch(/[a-z]\d/)
  })

  it('wants somebody to give the errand, and says so when there is nobody', () => {
    const empty = world()
    placeCharacter(empty, 'hero', 1, 1)
    empty.items.push(item('funghi', 'Funghi'))
    const read = parseQuestLine('Raccogli 3 funghi', empty)
    expect(read.quest).toBeNull()
    expect(read.problems[0].text).toContain('map')
  })

  it('keeps an item whose own name holds the word that hands it over', () => {
    const { project, nonna } = kitchen()
    project.items.push(item('pane-a-fette', 'Pane a fette'))
    const read = parseQuestLine('Porta 2 pane a fette a Nonna', project, nonna)
    expect(read.problems).toEqual([])
    expect(read.quest?.itemId).toBe('pane-a-fette')
    expect(read.quest?.count).toBe(2)
    expect(read.quest?.giverId).toBe(nonna)
  })

  it('understands the same errand in the language the workshop speaks', () => {
    const { project, nonna, cat } = kitchen()
    const bring = parseQuestLine('Bring 2 Funghi to Nonna -> 1 Anello', project, cat)
    expect(bring.problems).toEqual([])
    expect(bring.quest?.kind).toBe('fetch')
    expect(bring.quest?.count).toBe(2)
    expect(bring.quest?.giverId).toBe(nonna)
    expect(bring.quest?.reward?.itemId).toBe('anello')

    const find = parseQuestLine('Find 2 Funghi', project, cat)
    expect(find.problems).toEqual([])
    expect(find.quest?.kind).toBe('find')

    const talk = parseQuestLine('Talk to Nonna', project, nonna)
    expect(talk.problems).toEqual([])
    expect(talk.quest?.targetId).toBe(nonna)

    const fight = parseQuestLine('Beat the Gatto', project, nonna)
    expect(fight.problems).toEqual([])
    expect(fight.quest?.targetId).toBe(cat)
  })

  it('offers to make the person the sentence names and the world does not have', () => {
    const { project } = kitchen()
    const read = parseQuestLine('Porta 3 funghi a Zia', project, '')
    expect(read.quest).toBeNull()
    const problem = read.problems[0]
    // The mushrooms are found and the aunt is not: the split still happens, so
    // the problem is about the person and not about the whole sentence.
    expect(problem.text).toContain('Zia')
    expect(problem.makes).toEqual({ kind: 'character', name: 'Zia' })
  })

  it('finds a person by the name the maker gave them', () => {
    const { project, cat } = kitchen()
    const nonna = project.places[0].characters.find((one) => one.kind === 'farmer')
    expect(nonna).toBeDefined()
    expect(nameOf(project, nonna!)).toBe('Nonna')

    // A name wins over the drawing and over the kind.
    nonna!.name = 'Grandma'
    expect(nameOf(project, nonna!)).toBe('Grandma')
    const talk = parseQuestLine('Parla con Grandma', project, cat)
    expect(talk.problems).toEqual([])
    expect(talk.quest?.targetId).toBe(nonna!.id)

    // And an empty name is no name: the drawing speaks again.
    nonna!.name = '   '
    expect(nameOf(project, nonna!)).toBe('Nonna')
  })

  it('offers the thing and the money a line names and the world does not have', () => {
    const empty = world()
    placeCharacter(empty, 'hero', 1, 1)
    const read = parseQuestLine('Porta 3 funghi a Nonna -> 10 monete', empty, '')
    // Nothing in this world resolves: the sentence still splits, and every half
    // is offered as something the maker can make with one click.
    expect(read.quest).toBeNull()
    const offers = read.problems.map((one) => one.makes).filter(Boolean)
    expect(offers).toEqual([
      { kind: 'item', name: 'funghi' },
      { kind: 'character', name: 'Nonna' },
      { kind: 'currency', name: 'monete' }
    ])
  })

  it('reads the whole thing as the item when no word hands it over', () => {
    const { project, nonna } = kitchen()
    project.items.push(item('pane-a-fette', 'Pane a fette'))
    const read = parseQuestLine('Raccogli 2 pane a fette', project, nonna)
    expect(read.problems).toEqual([])
    expect(read.quest?.itemId).toBe('pane-a-fette')
    expect(read.quest?.count).toBe(2)
  })

  it('asks which one when two people wear the same name, and offers no guess', () => {
    const { project, nonna } = kitchen()
    placeCharacter(project, 'farmer', 7, 7, 's-nonna')
    const read = parseQuestLine('Parla con Nonna', project, nonna)
    const problem = read.problems[0]
    expect(read.quest).toBeNull()
    expect(problem.text).toMatch(/[a-z]\d/)
    expect(problem.makes).toBeUndefined()
  })

  it('reads the same line the same way twice', () => {
    const { project, nonna } = kitchen()
    const once = parseQuestLine('Porta 3 funghi a Nonna', project, nonna).quest
    const twice = parseQuestLine('Porta 3 funghi a Nonna', project, nonna).quest
    expect(once).toEqual(twice)
  })
})

describe('a walk that happens in a scene', () => {
  /** A world of two scenes, and a walk to the cell 4, 4 of the second one. */
  function twoScenes(): { project: Project; errand: Quest } {
    const project = world()
    const cave = createPlace('A cave', 12, 10)
    cave.id = 'p2'
    project.places.push(cave)
    const giver = project.places[0].characters.find((one) => one.kind !== 'hero')
    const errand: Quest = {
      id: 'q-walk',
      name: 'See the cave',
      kind: 'visit',
      giverId: giver ? giver.id : '',
      targetId: '',
      itemId: null,
      count: 1,
      placeId: 'p2',
      col: 4,
      row: 4,
      offer: ['Go and look.'],
      remind: ['Still there?'],
      done: ['Thank you.'],
      reward: null,
      chainId: null
    }
    project.quests = [errand]
    return { project, errand }
  }

  it('is finished on the cell of its own scene, and nowhere else', () => {
    const { project, errand } = twoScenes()
    const state = createState(project)
    state.quests[errand.id] = 'active'
    // The same cell of the scene the player starts in.
    state.hero.x = 4.5
    state.hero.y = 4.5

    refreshQuests(state, project)
    expect(state.quests[errand.id]).toBe('active')

    state.placeId = 'p2'
    refreshQuests(state, project)
    expect(state.quests[errand.id]).toBe('ready')
  })

  it('is finished anywhere when it names no scene, as a file written before the field', () => {
    const { project, errand } = twoScenes()
    errand.placeId = null
    const state = createState(project)
    state.quests[errand.id] = 'active'
    state.hero.x = 4.5
    state.hero.y = 4.5

    refreshQuests(state, project)
    expect(state.quests[errand.id]).toBe('ready')
  })

  it('says so in the checks when it names no scene', () => {
    const { project, errand } = twoScenes()
    errand.placeId = null

    const keys = validateQuest(project, errand).map((issue) => issue.key)
    expect(keys).toContain('quest-visit-anywhere')
  })

  it('says so when the cell is not in the scene it names', () => {
    const { project, errand } = twoScenes()
    errand.col = 40

    const keys = validateQuest(project, errand).map((issue) => issue.key)
    expect(keys).toContain('quest-visit-outside')
  })
})
