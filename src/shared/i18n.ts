// The interface language: English is the main one, Italian the translation.
//
// How it works, simple on purpose:
// - the English text stays written where it is needed, in the code and in the
//   HTML, so a missing translation is never a broken screen;
// - here there is only the Italian table, in testi-it.ts;
// - t() takes the English phrase and, when the language is Italian, returns the
//   translated one. A missing translation falls back to English.
//
// Variable parts are written with braces: t('Step {n}', { n: 3 }).

import { ITALIAN } from './testi-it'

export type Language = 'en' | 'it'

/**
 * Picks the language from the system code: Italian when it starts with "it",
 * English in every other case (including when the code is missing).
 */
export function languageFromSystem(code: string | null | undefined): Language {
  const clean = String(code ?? '').trim().toLowerCase()
  return clean.startsWith('it') ? 'it' : 'en'
}

let current: Language = 'en'

export function setLanguage(next: Language): void {
  current = next === 'it' ? 'it' : 'en'
}

export function currentLanguage(): Language {
  return current
}

function fill(text: string, values: Record<string, string | number> | undefined): string {
  if (!values) return text
  return text.replace(/\{(\w+)\}/g, (whole, name: string) => {
    const value = values[name]
    return value === undefined ? whole : String(value)
  })
}

/**
 * Translates a phrase. In English it returns the phrase as it is, in Italian it
 * looks it up in the table and falls back to English when it is missing.
 */
export function t(phrase: string, values?: Record<string, string | number>): string {
  if (current === 'en') return fill(phrase, values)
  return fill(ITALIAN[phrase] ?? phrase, values)
}

/**
 * The English phrase a translation came from. The helper in the corner writes
 * notes keyed by the English label of a field, so it has to be able to walk back
 * from what is written on screen; an unknown phrase comes back unchanged.
 */
export function englishOf(phrase: string): string {
  if (Object.prototype.hasOwnProperty.call(ITALIAN, phrase)) return phrase
  return reverseTable().get(phrase) ?? phrase
}

let reverse: Map<string, string> | null = null

function reverseTable(): Map<string, string> {
  if (!reverse) {
    reverse = new Map()
    for (const [english, italian] of Object.entries(ITALIAN)) {
      if (!reverse.has(italian)) reverse.set(italian, english)
    }
  }
  return reverse
}

/** How many phrases are translated: the about box and the tests use it. */
export function translationCount(): number {
  return Object.keys(ITALIAN).length
}
