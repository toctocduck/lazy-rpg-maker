// The language of the window and of the game.
//
// Every phrase is written in the code in English, and that sentence is also its
// key: `t('Save')` asks the catalogue for `Save`, and if the catalogue has nothing
// to say the English goes on the screen. A missing translation is therefore never
// a broken window, and no id has to be kept in step with the words.
//
// A phrase that is only partly written — with a variable in it — keeps the
// variable: `t('Step {n}', { n: 3 })` is filled last, after the translation has
// been found, so a translation may put the number where its own language puts it.
//
// Variable parts are written with braces: t('Step {n}', { n: 3 }).

export interface Language {
  code: string
  /** The name of the language in itself: Italiano, Deutsch, Português. */
  name: string
}

function fill(text: string, values: Record<string, string | number> | undefined): string {
  if (!values) return text
  return text.replace(/\{(\w+)\}/g, (whole, name: string) => {
    const value = values[name]
    return value === undefined ? whole : String(value)
  })
}

/** Every language that has been registered, English first. */
const catalogs = new Map<string, Map<string, string>>()
const names = new Map<string, string>([['en', 'English']])
let language = 'en'

/**
 * Makes a language known to the program.
 *
 * The dictionary arrives as pairs — English in, this language out — because that
 * is what a file of translations is once it has been read. Registering English is
 * allowed and does nothing: English is the code itself.
 */
export function registerLanguage(code: string, name: string, catalog: Map<string, string>): void {
  if (!code || code === 'en') {
    if (name) names.set('en', name)
    return
  }
  names.set(code, name || code)
  catalogs.set(code, catalog)
}

/** The languages the program can speak right now, English first, then by name. */
export function languages(): Language[] {
  return [...names.entries()]
    .map(([code, name]) => ({ code, name }))
    .sort((a, b) => (a.code === 'en' ? -1 : b.code === 'en' ? 1 : a.name.localeCompare(b.name)))
}

/**
 * Chooses the language of the window. A code nobody registered is English: the
 * program says so by showing English, not by failing to open.
 */
export function setLanguage(code: string): void {
  language = catalogs.has(code) ? code : 'en'
}

export function languageNow(): string {
  return language
}

/** Returns the phrase in the chosen language, with its variables filled in. */
export function t(phrase: string, values?: Record<string, string | number>): string {
  const catalog = language === 'en' ? undefined : catalogs.get(language)
  return fill((catalog && catalog.get(phrase)) || phrase, values)
}

/**
 * The phrase a field is named by on its control: the English text itself, since
 * that is the key of every entry and the thing the page of translations shows.
 */
export function englishOf(phrase: string): string {
  return phrase
}
