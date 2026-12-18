// The languages of the workshop, as files a person can read and edit.
//
// One file per language, in `locales/`, in a form of XML so small that this
// module can be both the reader and the writer: an element per phrase, the
// English text as the key, the translation as the text. Written this way, a
// translation is a file a person can hand to somebody else, and the program can
// write it back without ever producing something it cannot read.
//
// The English sentence is the key on purpose. There is no id to invent and none
// to keep in step with the code: `t('Save')` asks for `Save`, so a phrase that
// leaves the code leaves the catalogue on its own.

/** One phrase: the English it stands for, where it is seen, and its translation. */
export interface LocaleEntry {
  key: string
  /** Where the phrase appears, for the person translating it. */
  where: string
  /** The translation. Empty means "not translated yet": the English is shown. */
  text: string
}

/** What a language is, as one section of the workshop or of a game. */
export type LocaleSection = 'editor' | 'game'

export interface LocaleFile {
  code: string
  /** The name of the language in itself: Italiano, Deutsch, Português. */
  name: string
  /** One line about how the phrases are to be read: the glossary of the file. */
  glossary: Array<[string, string]>
  sections: Record<LocaleSection, LocaleEntry[]>
}

/** The two halves of every file: the window the maker works in, and the game. */
export const LOCALE_SECTIONS: LocaleSection[] = ['editor', 'game']

/**
 * The variables of a phrase, in the order they appear: `Step {n}` gives `n`.
 *
 * Two translations of one phrase have to name the same variables, spelled the
 * same way, because the code fills them by name and not by place. A translation
 * that renames `{n}` is a line that would show a brace to a player.
 */
export function placeholdersOf(text: string): string[] {
  const found: string[] = []
  for (const match of text.matchAll(/\{(\w+)\}/g)) {
    if (!found.includes(match[1])) found.push(match[1])
  }
  return found.sort()
}

function escapeXml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/\n/g, '&#10;')
}

function unescapeXml(text: string): string {
  return text
    .replace(/&#10;/g, '\n')
    .replace(/&quot;/g, '"')
    .replace(/&lt;/g, '<')
    .replace(/&gt;/g, '>')
    .replace(/&amp;/g, '&')
}

function attribute(tag: string, name: string): string {
  const match = tag.match(new RegExp(`\\s${name}\\s*=\\s*"([^"]*)"`))
  return match ? unescapeXml(match[1]) : ''
}

/**
 * Reads a language file.
 *
 * The format is not XML in general: it is this one shape of XML, which is why a
 * reader of forty lines is enough and no library comes with the program. A file
 * that does not open this way is a file somebody edited by hand: what can be
 * read is read, and the rest is left as English rather than breaking the window.
 */
export function parseLocale(xml: string): LocaleFile {
  const file: LocaleFile = {
    code: '',
    name: '',
    glossary: [],
    sections: { editor: [], game: [] }
  }
  const open = xml.match(/<locale\b[^>]*>/)
  if (open) {
    file.code = attribute(open[0], 'code')
    file.name = attribute(open[0], 'name')
  }
  for (const term of xml.matchAll(/<term\s+key="([^"]*)"\s*>([\s\S]*?)<\/term>/g)) {
    file.glossary.push([unescapeXml(term[1]), unescapeXml(term[2].trim())])
  }
  for (const section of LOCALE_SECTIONS) {
    const block = xml.match(
      new RegExp(`<section\\s+name="${section}"[^>]*>([\\s\\S]*?)</section>`)
    )
    if (!block) continue
    for (const entry of block[1].matchAll(/<entry\b([^>]*)>([\s\S]*?)<\/entry>/g)) {
      const key = attribute(entry[1], 'key')
      if (!key) continue
      // A file written by the program carries no entity for the letters of the
      // text, but an editor of somebody else's making might: both are read.
      file.sections[section].push({
        key,
        where: attribute(entry[1], 'where'),
        text: unescapeXml(entry[2].trim())
      })
    }
  }
  return file
}

function linesOf(file: LocaleFile): string[] {
  const lines: string[] = ['<?xml version="1.0" encoding="utf-8"?>']
  const glossed = file.glossary.length
    ? file.glossary.map(([key, text]) => `    <term key="${escapeXml(key)}">${escapeXml(text)}</term>`)
    : []
  lines.push(
    `<locale code="${escapeXml(file.code)}" name="${escapeXml(file.name)}">`,
    '  <!-- One entry per phrase. The key is the English text: change it and the',
    '       translation is lost, because a phrase is found by the words it is',
    '       written with. Empty text means "not translated yet". -->',
    '  <glossary>',
    ...glossed,
    '  </glossary>'
  )
  for (const section of LOCALE_SECTIONS) {
    const entries = file.sections[section]
    lines.push(`  <section name="${section}">`)
    for (const entry of entries) {
      const where = entry.where ? ` where="${escapeXml(entry.where)}"` : ''
      lines.push(`    <entry key="${escapeXml(entry.key)}"${where}>${escapeXml(entry.text)}</entry>`)
    }
    lines.push('  </section>')
  }
  lines.push('</locale>', '')
  return lines
}

/**
 * Writes a language file.
 *
 * Every phrase of the language goes in, translated or not, because the file is
 * also the list the editor shows: an empty entry is a question still open, and a
 * line that is not in the file at all is a line nobody knows about.
 */
export function writeLocale(file: LocaleFile): string {
  return linesOf(file).join('\n')
}

/** The catalogue a language gives the window: phrases translated, the rest English. */
export function catalogOf(file: LocaleFile): Map<string, string> {
  const catalog = new Map<string, string>()
  for (const section of LOCALE_SECTIONS) {
    for (const entry of file.sections[section]) {
      if (entry.text) catalog.set(entry.key, entry.text)
    }
  }
  return catalog
}

export interface LocaleReport {
  /** In English and not in this language: still shown in English. */
  missing: string[]
  /** In this language and not in English: a phrase that left the code. */
  extra: string[]
  /** Translated with different variables: the line would show a brace. */
  mismatched: Array<{ key: string; wanted: string[]; found: string[] }>
}

/**
 * What is wrong with one language, measured against the English it translates.
 *
 * This is the whole of the rule, and it is one function so that the check of the
 * command line and the count the editor shows in its page agree: two answers to
 * "is this translation whole" are one answer too many.
 */
export function compareLocale(english: LocaleFile, other: LocaleFile): LocaleReport {
  const englishKeys = new Set<string>()
  for (const section of LOCALE_SECTIONS) {
    for (const entry of english.sections[section]) englishKeys.add(entry.key)
  }
  const otherKeys = new Set<string>()
  const mismatched: LocaleReport['mismatched'] = []
  for (const section of LOCALE_SECTIONS) {
    for (const entry of other.sections[section]) {
      otherKeys.add(entry.key)
      const wanted = placeholdersOf(entry.key)
      const found = placeholdersOf(entry.text)
      if (wanted.join(',') !== found.join(',')) mismatched.push({ key: entry.key, wanted, found })
    }
  }
  return {
    missing: [...englishKeys].filter((key) => !otherKeys.has(key)),
    extra: [...otherKeys].filter((key) => !englishKeys.has(key)),
    mismatched
  }
}

/**
 * The letters a language is named by: two or three, and a country after a dash.
 *
 * One rule, used by the window that makes a language, by the page that writes it
 * and by the program that saves the file: a code is also a file name, and a file
 * name that a folder cannot hold is a language nobody can open again.
 */
export function isLanguageCode(code: string): boolean {
  return /^[a-z]{2,3}(-[a-z]{2})?$/.test(code)
}

/** A language with nothing translated yet: the page of its texts, empty. */
export function emptyLocale(code: string, name: string, english: LocaleFile): LocaleFile {
  const file: LocaleFile = {
    code,
    name,
    glossary: english.glossary.map(([key, text]) => [key, text] as [string, string]),
    sections: { editor: [], game: [] }
  }
  // Every phrase of English is in the new file, with no text: the list is the
  // work to do, and an entry nobody wrote is a question still open.
  for (const section of LOCALE_SECTIONS) {
    file.sections[section] = english.sections[section].map((entry) => ({
      key: entry.key,
      where: entry.where,
      text: ''
    }))
  }
  return file
}

/** How many phrases a language has, and how many of those are translated. */
export function countOf(file: LocaleFile): { total: number; done: number } {
  let total = 0
  let done = 0
  for (const section of LOCALE_SECTIONS) {
    for (const entry of file.sections[section]) {
      total += 1
      if (entry.text) done += 1
    }
  }
  return { total, done }
}
