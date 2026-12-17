// One line, read into an errand.
//
// Making a quest used to take eleven fields and three screens. The common ones
// say everything in a sentence — "Bring 3 mushrooms to Nonna -> 10 coins" — and
// this is what reads it: no AI, no guessing, a grammar small enough to explain
// and a problem for every word it could not place. What the line cannot know
// (is that item in the world? does that person live here?) is asked of
// validateQuest, the one function the checks window uses too.
//
// The verbs the workshop shows are the English ones. The Italian ones are read
// as well, quietly, because a maker who thinks in it types them without asking:
// porta, raccogli, parla con, uccidi. Nothing in the windows says so except the
// manual, and nothing in the windows shows an Italian sentence.

import {
  CHARACTERS,
  QUEST_KINDS,
  nameOf,
  nextQuestId,
  validateQuest,
  type Character,
  type Issue,
  type Project,
  type Quest,
  type QuestKind,
  type QuestReward
} from './doc'
import { t } from './i18n'

/**
 * Something the line could not place, and what would place it. The name is kept
 * so the window can offer to make the thing on the spot instead of sending the
 * maker to another tab.
 */
export interface QuestLineProblem {
  text: string
  makes?: { kind: 'character' | 'item' | 'currency'; name: string }
}

/** What one line produced: an errand, or the reasons there is none. */
export interface QuestLine {
  quest: Quest | null
  /** The sentence itself: the words that could not be placed. */
  problems: QuestLineProblem[]
  /**
   * What the errand it describes is worth, from the same function the checks
   * window asks. An error here stops the errand being made; a note is only read.
   */
  issues: Issue[]
}

/** The three lines a new errand says when the maker has not written any. */
export interface QuestLines {
  offer: string[]
  remind: string[]
  done: string[]
}

/**
 * The verbs, in both languages, longest first so that "talk to" is read before
 * "talk". Accents are not part of the verbs, which keeps the matched length
 * usable as an index into the line the maker typed.
 */
const VERBS: Array<{ kind: QuestKind; word: string }> = ([
  { kind: 'talk', word: 'parlare con' },
  { kind: 'talk', word: 'parla con' },
  { kind: 'fight', word: 'sconfiggere' },
  { kind: 'fight', word: 'sconfiggi' },
  { kind: 'fight', word: 'affrontare' },
  { kind: 'fight', word: 'affronta' },
  { kind: 'fight', word: 'uccidere' },
  { kind: 'fight', word: 'uccidi' },
  { kind: 'fetch', word: 'consegnare' },
  { kind: 'fetch', word: 'consegna' },
  { kind: 'fetch', word: 'riportare' },
  { kind: 'fetch', word: 'riporta' },
  { kind: 'fetch', word: 'portare' },
  { kind: 'fetch', word: 'porta' },
  { kind: 'find', word: 'raccogliere' },
  { kind: 'find', word: 'raccogli' },
  { kind: 'find', word: 'trovare' },
  { kind: 'find', word: 'trova' },
  // English is the language of the workshop, so it is the one the windows show.
  // The errands either language makes are the same ones.
  { kind: 'talk', word: 'talk to' },
  { kind: 'talk', word: 'speak to' },
  { kind: 'fight', word: 'defeat' },
  { kind: 'fight', word: 'beat' },
  { kind: 'fight', word: 'kill' },
  { kind: 'fetch', word: 'deliver' },
  { kind: 'fetch', word: 'bring' },
  { kind: 'fetch', word: 'take' },
  { kind: 'find', word: 'gather' },
  { kind: 'find', word: 'collect' },
  { kind: 'find', word: 'find' }
] as Array<{ kind: QuestKind; word: string }>).sort((a, b) => b.word.length - a.word.length)

/** The words that hand something over to somebody, and where they end. */
const TO_SOMEONE = [' a ', ' al ', ' alla ', ' allo ', ' ai ', ' alle ', ' per ', ' to ', ' for ']

const ARTICLES = [
  'the ',
  'a ',
  'an ',
  'il ',
  'lo ',
  'la ',
  'i ',
  'gli ',
  'le ',
  "l'",
  'un ',
  'uno ',
  'una ',
  'dei ',
  'delle '
]

/** A phrase as the eye reads it: lowercase, one space, no accents. */
export function loose(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
}

function withoutArticle(text: string): string {
  const low = loose(text)
  for (const article of ARTICLES) {
    if (low.startsWith(article)) return low.slice(article.length).trim()
  }
  return low
}

/** Everybody an errand can be about: the hero asks, and does not give. */
function peopleOf(project: Project): Character[] {
  return project.places.flatMap((place) => place.characters.filter((one) => one.kind !== 'hero'))
}

/**
 * The person a name means. Three names are accepted because three are what the
 * maker sees: what the sprite sheet is called, what the kind is called, and the
 * number the editor prints beside it.
 */
function findPerson(
  project: Project,
  text: string
): { character: Character | null; problems: QuestLineProblem[] } {
  const wanted = withoutArticle(text)
  if (!wanted) return { character: null, problems: [{ text: t('The line does not say who.') }] }
  const people = peopleOf(project)
  const byId = people.filter((one) => loose(one.id) === wanted)
  if (byId.length === 1) return { character: byId[0], problems: [] }
  const named = people.filter(
    (one) => loose(nameOf(project, one)) === wanted || loose(CHARACTERS[one.kind].name) === wanted
  )
  if (named.length === 1) return { character: named[0], problems: [] }
  if (!named.length) {
    // Nobody is called that: the window offers to make somebody with that name,
    // because a sentence about Nonna is how a world gets a Nonna.
    const wanted = text.trim()
    return {
      character: null,
      problems: [
        {
          text: t('Nobody here is called “{name}”.', { name: wanted }),
          makes: { kind: 'character', name: wanted }
        }
      ]
    }
  }
  // Two people wear the same name: the number is the only thing that tells them
  // apart, so the line has to say which one.
  return {
    character: null,
    problems: [
      {
        text: t('{count} people are called “{name}”: write one of {ids}.', {
          count: named.length,
          name: text.trim(),
          ids: named.map((one) => one.id).join(', ')
        })
      }
    ]
  }
}

/** The thing a name means, by its name or by its id. */
function findItem(project: Project, text: string) {
  const wanted = loose(text)
  if (!wanted) return null
  return (
    project.items.find((one) => loose(one.id) === wanted) ??
    project.items.find((one) => loose(one.name) === wanted) ??
    null
  )
}

function findCurrency(project: Project, text: string) {
  const wanted = loose(text)
  if (!wanted) return null
  return (
    project.coins.currencies.find((one) => loose(one.id) === wanted) ??
    project.coins.currencies.find((one) => loose(one.name) === wanted) ??
    null
  )
}

/** A count, when the line starts with one: "3", or "un". */
function leadingCount(text: string): { count: number; rest: string } {
  const digits = /^(\d+)\s+(.+)$/.exec(text)
  if (digits) return { count: Math.max(1, Number(digits[1])), rest: digits[2].trim() }
  const one = /^(un|uno|una|one|a|an)\s+(.+)$/i.exec(text)
  if (one) return { count: 1, rest: one[2].trim() }
  return { count: 1, rest: text.trim() }
}

/** What an errand is called until the maker renames it. */
export function defaultQuestName(project: Project, quest: Quest): string {
  const item = project.items.find((one) => one.id === quest.itemId)
  const who = peopleOf(project).find((one) => one.id === quest.targetId)
  const name = who ? nameOf(project, who) : ''
  const what = item ? item.name : ''
  const cut = (text: string) => text.slice(0, 60)
  switch (quest.kind) {
    case 'fetch':
      return cut(t('{count} × {item} for {name}', { count: quest.count, item: what, name }))
    case 'find':
      return cut(t('{count} × {item}', { count: quest.count, item: what }))
    case 'talk':
      return cut(t('A word with {name}', { name }))
    case 'fight':
      return cut(t('Deal with {name}', { name }))
    case 'visit':
      return cut(t('A walk to {col}, {row}', { col: quest.col, row: quest.row }))
  }
}

/**
 * The three lines a new errand says, written once so that every way of making
 * one — the line, the panel, the fix in the checks window — starts from the same
 * words. They name the thing and the person, and the maker edits them.
 */
export function defaultQuestLines(project: Project, quest: Quest): QuestLines {
  const item = project.items.find((one) => one.id === quest.itemId)
  const who = peopleOf(project).find((one) => one.id === quest.targetId)
  const name = who ? nameOf(project, who) : ''
  const what = item ? item.name : ''
  const values = { count: quest.count, item: what, name, col: quest.col, row: quest.row }
  const thanks = quest.reward ? t('Thank you. Take this, it is yours.') : t('Thank you.')
  switch (quest.kind) {
    case 'fetch':
      return {
        offer: [t('Have you got {count} × {item} for me?', values)],
        remind: [t('Still {count} × {item}, please.', values)],
        done: [thanks]
      }
    case 'find':
      return {
        offer: [t('Find {count} × {item}, and come back when you have them.', values)],
        remind: [t('Have you got {count} × {item} yet?', values)],
        done: [thanks]
      }
    case 'talk':
      return {
        offer: [t('Go and talk to {name}, please.', values)],
        remind: [t('Have you talked to {name} yet?', values)],
        done: [thanks]
      }
    case 'fight':
      return {
        offer: [t('{name} is a problem. Put a stop to it.', values)],
        remind: [t('{name} is still out there.', values)],
        done: [thanks]
      }
    case 'visit':
      return {
        offer: [t('Go and look at {col}, {row} yourself.', values)],
        remind: [t('Get to {col}, {row}, and come back.', values)],
        done: [thanks]
      }
  }
}

/**
 * The sentence a verb and the words after it make: what the list of errands and
 * the field beside it hand to the parser.
 *
 * What the maker typed wins over what the list says. A pasted sentence keeps the
 * verb it was written with, and so does an Italian one — the line is read, not
 * corrected.
 */
export function sentenceOf(kind: QuestKind, rest: string): string {
  const text = rest.replace(/\s+/g, ' ').trim()
  if (!text) return ''
  const low = text.toLowerCase()
  const spelled = VERBS.some((one) => low === one.word || low.startsWith(`${one.word} `))
  if (spelled) return text
  return `${t(QUEST_KINDS[kind].verb)} ${text}`
}

/**
 * The kind of errand a sentence opens with, or null when it opens with prose.
 * One place reads the verbs, so the line that writes an errand and the line that
 * writes a chapter always agree on what "bring" and "raccogli" are.
 */
/** The verb a sentence opens with, in either language. */
function verbOf(text: string): { kind: QuestKind; word: string } | null {
  const low = text.trim().toLowerCase()
  return VERBS.find((one) => low === one.word || low.startsWith(`${one.word} `)) ?? null
}

export function errandVerbOf(text: string): QuestKind | null {
  return verbOf(text)?.kind ?? null
}

/**
 * Reads one line — "Bring 3 mushrooms to Nonna -> 10 coins" — into an errand.
 *
 * `giverId` is who the maker opened the panel on: it is who asks, unless the
 * line names somebody to bring the things to, because things are handed over to
 * the one who asked for them.
 */
export function parseQuestLine(line: string, project: Project, giverId = ''): QuestLine {
  const text = line.replace(/\s+/g, ' ').trim()
  if (!text) {
    return {
      quest: null,
      problems: [
        { text: t('Write the errand first, as in “Bring 3 mushrooms to Nonna -> 10 coins”.') }
      ],
      issues: []
    }
  }

  const parts = text.split(/\s*(?:->|→|=>)\s*/)
  if (parts.length > 2) {
    return {
      quest: null,
      problems: [{ text: t('One reward only: there is more than one “->”.') }],
      issues: []
    }
  }
  const head = parts[0].trim()
  const rewardText = parts.length === 2 ? parts[1].trim() : ''

  const verb = verbOf(head)
  if (!verb) {
    return {
      quest: null,
      problems: [
        {
          text: t('Start with the kind of errand: bring, find, talk to, beat.')
        }
      ],
      issues: []
    }
  }
  const body = head.slice(verb.word.length).trim()
  if (!body) {
    return {
      quest: null,
      problems: [{ text: t('The line says what to do, but not to what or to whom.') }],
      issues: []
    }
  }

  const problems: QuestLineProblem[] = []
  const people = peopleOf(project)
  let giver = giverId
  let target: Character | null = null
  let itemId: string | null = null
  let count = 1
  let reward: QuestReward | null = null

  if (verb.kind === 'talk' || verb.kind === 'fight') {
    const person = findPerson(project, body)
    problems.push(...person.problems)
    target = person.character
  } else {
    const numbered = leadingCount(body)
    count = numbered.count
    // "3 funghi a Nonna": the split is taken from the right, and only where the
    // left part is a thing this world has. A thing called "pane a fette" keeps
    // its own " a ".
    let itemPhrase = numbered.rest
    let whoPhrase = ''
    const cuts: Array<{ at: number; joiner: string }> = []
    for (const joiner of TO_SOMEONE) {
      let at = numbered.rest.lastIndexOf(joiner)
      while (at > 0) {
        cuts.push({ at, joiner })
        at = numbered.rest.lastIndexOf(joiner, at - 1)
      }
    }
    cuts.sort((a, b) => b.at - a.at)
    const parts = cuts.map((cut) => ({
      left: numbered.rest.slice(0, cut.at).trim(),
      right: numbered.rest.slice(cut.at + cut.joiner.length).trim()
    }))
    // A word that hands something over is a split where the left part is a thing
    // this world has. Failing that, a whole phrase that is itself a thing is the
    // whole thing, name included: "pane a fette". And failing that too — nothing
    // here resolves, because the world is new — the last one is taken as the
    // split, and both halves are offered as things that could be made.
    const known = parts.find((one) => findItem(project, one.left))
    if (known) {
      itemPhrase = known.left
      whoPhrase = known.right
    } else if (!findItem(project, numbered.rest) && parts.length) {
      itemPhrase = parts[0].left
      whoPhrase = parts[0].right
    }
    const item = findItem(project, itemPhrase)
    if (!item) {
      problems.push({
        text: t('There is no “{name}” among the items of this world.', { name: itemPhrase }),
        makes: { kind: 'item', name: itemPhrase }
      })
    } else {
      itemId = item.id
    }
    if (verb.kind === 'fetch') {
      const who = whoPhrase
        ? findPerson(project, whoPhrase)
        : { character: people.find((one) => one.id === giver) ?? null, problems: [] }
      problems.push(...who.problems)
      if (who.character) {
        giver = who.character.id
        target = who.character
      }
    } else if (whoPhrase) {
      problems.push({
        text: t('Nothing is handed over in a find: take “{name}” out of the line.', { name: whoPhrase })
      })
    }
  }

  if (!giver) {
    problems.push({
      text: people.length
        ? t('Say who hands this errand out.')
        : t('Put somebody on the map first: an errand needs a giver.')
    })
  }

  if (rewardText) {
    const numbered = leadingCount(rewardText)
    const currency = findCurrency(project, numbered.rest)
    if (currency && !project.coins.enabled) {
      problems.push({
        text: t('Money is turned off in this world, so {name} cannot be the reward.', {
          name: numbered.rest
        }),
        makes: { kind: 'currency', name: numbered.rest }
      })
    } else if (currency) {
      reward = { itemId: null, currencyId: currency.id, count: numbered.count }
    } else {
      const rewardItem = findItem(project, numbered.rest)
      if (rewardItem) {
        reward = { itemId: rewardItem.id, currencyId: null, count: numbered.count }
      } else if (!project.coins.enabled) {
        // No money in this world yet, so the reward reads as money: it is what a
        // number in front of a name usually is.
        problems.push({
          text: t('This world has no money yet, so “{name}” cannot be the reward.', {
            name: numbered.rest
          }),
          makes: { kind: 'currency', name: numbered.rest }
        })
      } else {
        problems.push({
          text: t('“{name}” is neither an item nor money, so it cannot be the reward.', {
            name: numbered.rest
          }),
          makes: { kind: 'item', name: numbered.rest }
        })
      }
    }
  }

  if (problems.length) return { quest: null, problems, issues: [] }

  const quest: Quest = {
    id: nextQuestId(project),
    name: '',
    kind: verb.kind,
    giverId: giver,
    // The person the errand is about: the one to talk to or beat, or the one who
    // receives what is brought, which is the one who asked for it.
    targetId: target ? target.id : giver,
    itemId,
    count,
    col: 0,
    row: 0,
    offer: [],
    remind: [],
    done: [],
    reward,
    chainId: null
  }
  quest.name = defaultQuestName(project, quest)
  const lines = defaultQuestLines(project, quest)
  quest.offer = lines.offer
  quest.remind = lines.remind
  quest.done = lines.done
  return { quest, problems: [], issues: validateQuest(project, quest) }
}

/**
 * The repair a line of the checks can make by itself.
 *
 * Only one kind of answer qualifies: where there is a single way to mend it and
 * nothing is lost. An errand that says nothing gets the three lines it would have
 * been made with. The rest — a second giver, a foe with no fight in it — is a
 * choice, and a choice made for the maker is worse than a line that asks.
 */
export function questRepair(
  project: Project,
  issue: Issue
): { questId: string; patch: Pick<Quest, 'offer' | 'remind' | 'done'> } | null {
  if (issue.key !== 'quest-no-lines') return null
  const quest = project.quests.find((one) => one.id === issue.values.id)
  if (!quest) return null
  const lines = defaultQuestLines(project, quest)
  return {
    questId: quest.id,
    patch: { offer: lines.offer, remind: lines.remind, done: lines.done }
  }
}
