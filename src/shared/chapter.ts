// A chapter of the story, written in one line.
//
// The map groups its cards by chain, and a chapter is that chain with four more
// things said about it: the place it happens in, the sentence it asks, the people
// in it, and what has to be true for the one after it to open. This is what reads
// the sentence that says them, in the same spirit as the line that writes an
// errand: a grammar small enough to explain, a problem for every word it could
// not place, and no guessing anywhere.
//
// What a chapter asks is read by the errand grammar when the sentence opens with
// one of its verbs, and kept as prose when it does not: a chapter about the sky
// is still a chapter. Nothing here writes to the project. The line says what the
// chapter would be, and the window decides what to do with it.
//
// The judgement of a chapter — is the name free, is there a place, does it end on
// something — lives in validateChapter in doc.ts, so the line, the checks window
// and any file that brings chapters from outside ask the same questions.

import {
  MAX_CHAIN_NAME,
  endsOn,
  loose,
  validateChapter,
  type ChapterFacts,
  type Issue,
  type Project,
  type Quest
} from './doc'
import { t } from './i18n'
import { errandVerbOf, parseQuestLine, type QuestLineProblem } from './quest-line'

/** A chapter as the line describes it, before anything is written down. */
export interface ChapterDraft extends ChapterFacts {
  /** The errand the goal describes, when the goal describes one. */
  quest: Quest | null
  /** An errand this world already has that says the same thing, when it has one. */
  link: Quest | null
}

/** A word the line could not place, said the way a person reads it. */
export interface ChapterProblem {
  text: string
}

/** What one line produced: a chapter, or the reasons there is none. */
export interface ChapterRead {
  chapter: ChapterDraft | null
  /** What the line got wrong, in the order the line reads. */
  problems: ChapterProblem[]
  /**
   * The errand the goal is, when it opens with one of the verbs: what it would
   * make, or why it cannot be made yet. A goal that is prose leaves this null,
   * and a goal that is an errand it cannot finish still makes a chapter.
   */
  errand: { quest: Quest | null; problems: QuestLineProblem[] } | null
  /**
   * What the checks would say about the chapter this line makes: the same
   * function the window of the checks runs, so the two can never disagree.
   */
  issues: Issue[]
}

/** The places of the world as a list a person reads out loud. */
function placeNames(project: Project): string {
  const names = project.places.map((place) => place.name)
  if (!names.length) return t('none')
  if (names.length === 1) return names[0]
  return `${names.slice(0, -1).join(', ')} ${t('and')} ${names[names.length - 1]}`
}

/** Who is in an errand: the one who asks, and the one it is about. */
function castOf(quest: Quest): string[] {
  const ids: string[] = []
  for (const id of [quest.giverId, quest.targetId]) {
    if (id && !ids.includes(id)) ids.push(id)
  }
  return ids
}

/** The errand of this world that says the same thing as this one, if there is one. */
function sameErrand(project: Project, quest: Quest): Quest | null {
  return (
    project.quests.find(
      (one) =>
        one.kind === quest.kind &&
        one.giverId === quest.giverId &&
        one.targetId === quest.targetId &&
        one.itemId === quest.itemId &&
        one.count === quest.count
    ) ?? null
  )
}

/**
 * Reads one line — "The old key @ The farm: bring 3 mushrooms to Nonna" — into a
 * chapter.
 *
 * The name is what comes before the place, the place is what comes after the
 * `@`, and what comes after the `:` is what the chapter asks. Nothing else is
 * punctuation: a sentence with no `@` is a chapter that happens nowhere in
 * particular, and a goal is allowed to be a plain sentence.
 *
 * A name this world already has is not a second chapter: it is the chapter the
 * line edits, which is how one field both writes and rewrites.
 */
export function parseChapterLine(project: Project, line: string): ChapterRead {
  const text = line.replace(/\s+/g, ' ').trim()
  if (!text) {
    return {
      chapter: null,
      problems: [
        {
          text: t(
            'Write the chapter first, as in “The old key @ The farm: bring 3 mushrooms to Nonna”.'
          )
        }
      ],
      errand: null,
      issues: []
    }
  }

  const colon = text.indexOf(':')
  if (colon < 0) {
    return {
      chapter: null,
      problems: [
        {
          text: t(
            'A chapter says what it asks after a “:”, as in “The old key @ The farm: bring 3 mushrooms to Nonna”.'
          )
        }
      ],
      errand: null,
      issues: []
    }
  }

  const head = text.slice(0, colon).trim()
  const goal = text.slice(colon + 1).trim()
  const at = head.indexOf('@')
  const name = (at < 0 ? head : head.slice(0, at)).trim()
  const placeText = at < 0 ? '' : head.slice(at + 1).trim()

  const problems: ChapterProblem[] = []
  if (!name) {
    problems.push({ text: t('Give the chapter a name: it is the title the map shows.') })
  } else if (name.length > MAX_CHAIN_NAME) {
    problems.push({
      text: t('The name is {long} letters long: {max} at most.', {
        long: name.length,
        max: MAX_CHAIN_NAME
      })
    })
  }

  let placeId: string | null = null
  if (at >= 0 && !placeText) {
    problems.push({ text: t('The line opens a place with “@”, and names none.') })
  } else if (placeText) {
    const wanted = loose(placeText)
    const found =
      project.places.find((place) => loose(place.name) === wanted) ??
      project.places.find((place) => loose(place.id) === wanted) ??
      null
    if (!found) {
      problems.push({
        text: t('There is no place called “{name}”. This world has {places}.', {
          name: placeText,
          places: placeNames(project)
        })
      })
    } else {
      placeId = found.id
    }
  }

  if (!goal) {
    problems.push({
      text: t('Say what the chapter asks: it is the sentence the next one waits on.')
    })
  }

  // The goal is read by the errand grammar only when it opens with one of its
  // verbs. A goal it cannot finish is still a goal: the chapter stands, and the
  // preview says what the errand would be missing.
  let errand: ChapterRead['errand'] = null
  if (goal && errandVerbOf(goal)) {
    const read = parseQuestLine(goal, project, '')
    errand = { quest: read.quest, problems: read.problems }
  }

  if (problems.length) return { chapter: null, problems, errand, issues: [] }

  const quest = errand?.quest ?? null
  // A chapter with this name is the chapter this line edits, not a second one
  // beside it: the name is how the line finds what it is talking about.
  const twin = project.chains.find((one) => loose(one.name) === loose(name)) ?? null
  const link = quest ? sameErrand(project, quest) : null
  const ended = link ?? quest
  const chapter: ChapterDraft = {
    ...(twin ? { id: twin.id } : {}),
    name,
    placeId,
    goal,
    cast: ended ? castOf(ended) : [],
    done: ended ? endsOn(ended.id) : { mode: 'all', tests: [] },
    quest,
    link
  }
  return { chapter, problems: [], errand, issues: validateChapter(project, chapter) }
}

