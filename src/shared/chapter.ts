// A chapter of the story, written in one line.
//
// The map groups its cards by chain: a name and a colour. A chapter is that
// thread said as a sentence — the place it happens in, the thing it asks, the
// people in it — and this is what reads the sentence that writes one, in the same
// spirit as the line that writes an errand: a grammar small enough to explain, a
// problem for every word it could not place, and no guessing anywhere.
//
// What a chapter asks is read by the errand grammar when the sentence opens with
// one of its verbs, and kept as prose when it does not: a chapter about the sky
// is still a chapter. Nothing here writes to the project. The line says what the
// chapter would be, and the window decides what to do with it.

import { MAX_CHAIN_NAME, type Project, type Quest } from './doc'
import { t } from './i18n'
import { errandVerbOf, loose, parseQuestLine, type QuestLineProblem } from './quest-line'

/** A chapter as the line describes it, before anything is written down. */
export interface ChapterDraft {
  /** The name the map shows, and the title of the chapter. */
  name: string
  /** Where it happens, or null when the line names no place. */
  placeId: string | null
  /** What it asks, in the maker's own words. */
  goal: string
  /** Who is in it: the people the sentence names, and nobody else. */
  cast: string[]
  /** The errand the goal describes, when the goal describes one. */
  quest: Quest | null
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

/**
 * Reads one line — "The old key @ The farm: bring 3 mushrooms to Nonna" — into a
 * chapter.
 *
 * The name is what comes before the place, the place is what comes after the
 * `@`, and what comes after the `:` is what the chapter asks. Nothing else is
 * punctuation: a sentence with no `@` is a chapter that happens nowhere in
 * particular, and a goal is allowed to be a plain sentence.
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
      errand: null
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
      errand: null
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

  if (problems.length) return { chapter: null, problems, errand }

  const quest = errand?.quest ?? null
  return {
    chapter: {
      name,
      placeId,
      goal,
      cast: quest ? castOf(quest) : [],
      quest
    },
    problems: [],
    errand
  }
}
