// The languages of the window: the file, the reader, the fallback and the count.
//
// What is asked here is what a translator can break: a phrase with a variable in
// it, a file with an entry nobody uses any more, a language that says nothing at
// all. None of these may reach a screen as a broken line.

import { describe, expect, it } from 'vitest'

import {
  LOCALE_SECTIONS,
  catalogOf,
  compareLocale,
  countOf,
  emptyLocale,
  isLanguageCode,
  parseLocale,
  placeholdersOf,
  writeLocale,
  type LocaleFile
} from '../src/shared/locales'
import { languageNow, languages, registerLanguage, setLanguage, t } from '../src/shared/i18n'
import { SHIPPED_LOCALES } from '../src/shared/locales-data'
import { normalizePrefs } from '../src/shared/prefs'

function file(code: string, name: string, editor: Array<[string, string]>): LocaleFile {
  return {
    code,
    name,
    glossary: [],
    sections: { editor: editor.map(([key, text]) => ({ key, where: '', text })), game: [] }
  }
}

describe('a file of translations', () => {
  it('comes back from its own writing, phrase for phrase', () => {
    const written = writeLocale(
      file('it', 'Italiano', [
        ['Save', 'Salva'],
        ['A line with “quotes” and <angle> brackets & an ampersand', 'Una riga con “virgolette”'],
        ['Step {n}', 'Passo {n}']
      ])
    )
    const read = parseLocale(written)
    expect(read.code).toBe('it')
    expect(read.name).toBe('Italiano')
    expect(read.sections.editor).toEqual([
      { key: 'Save', where: '', text: 'Salva' },
      { key: 'A line with “quotes” and <angle> brackets & an ampersand', where: '', text: 'Una riga con “virgolette”' },
      { key: 'Step {n}', where: '', text: 'Passo {n}' }
    ])
  })

  it('keeps the place of every phrase, so a translator knows where it is seen', () => {
    const written = writeLocale({
      code: 'de',
      name: 'Deutsch',
      glossary: [['scene', 'die Karte']],
      sections: {
        editor: [{ key: 'Save', where: 'top bar', text: 'Speichern' }],
        game: []
      }
    })
    const read = parseLocale(written)
    expect(read.sections.editor[0].where).toBe('top bar')
    expect(read.glossary).toEqual([['scene', 'die Karte']])
  })

  it('says nothing about a file it cannot read, instead of breaking', () => {
    const read = parseLocale('this is not a language file at all')
    expect(read.code).toBe('')
    expect(read.sections.editor).toEqual([])
    expect(parseLocale('').sections.game).toEqual([])
  })

  it('gives an empty entry as no translation, not as an empty line', () => {
    const read = parseLocale(writeLocale(file('it', 'Italiano', [['Save', ''], ['Play', 'Gioca']])))
    const catalog = catalogOf(read)
    expect(catalog.has('Save')).toBe(false)
    expect(catalog.get('Play')).toBe('Gioca')
  })
})

describe('the variables of a phrase', () => {
  it('are read by name, in a fixed order', () => {
    expect(placeholdersOf('{count} of {total}')).toEqual(['count', 'total'])
    expect(placeholdersOf('{n} then {n} again')).toEqual(['n'])
    expect(placeholdersOf('nothing here')).toEqual([])
  })

  it('are what a translation has to keep', () => {
    const english = file('en', 'English', [
      ['Step {n}', ''],
      ['{count} mushrooms', '']
    ])
    const italian = file('it', 'Italiano', [
      ['Step {n}', 'Passo {passo}'],
      ['{count} mushrooms', '{count} funghi']
    ])
    const report = compareLocale(english, italian)
    expect(report.mismatched).toEqual([{ key: 'Step {n}', wanted: ['n'], found: ['passo'] }])
    expect(report.missing).toEqual([])
  })

  it('leave a phrase English does not have as a line nobody shows', () => {
    const english = file('en', 'English', [['Save', '']])
    const italian = file('it', 'Italiano', [
      ['Save', 'Salva'],
      ['An old phrase', 'Una frase vecchia']
    ])
    const report = compareLocale(english, italian)
    expect(report.extra).toEqual(['An old phrase'])
    expect(report.missing).toEqual([])
  })

  it('count a language as far as it has got', () => {
    expect(countOf(file('it', 'Italiano', [['Save', 'Salva'], ['Play', '']]))).toEqual({
      total: 2,
      done: 1
    })
  })
})

describe('the window speaks', () => {
  it('English, and only English, until another language is registered', () => {
    setLanguage('en')
    expect(t('Save')).toBe('Save')
    expect(languageNow()).toBe('en')
  })

  it('the language it was given, with English for what it does not say', () => {
    registerLanguage('xx', 'Testish', new Map([['Save', 'Conserva']]))
    setLanguage('xx')
    expect(t('Save')).toBe('Conserva')
    expect(t('Play')).toBe('Play')
    expect(languages().map((one) => one.code)).toContain('xx')
    expect(languages()[0].code).toBe('en')
    setLanguage('en')
  })

  it('fills the variables of a translated phrase', () => {
    registerLanguage('yy', 'Other', new Map([['Step {n}', 'Passo {n}']]))
    setLanguage('yy')
    expect(t('Step {n}', { n: 3 })).toBe('Passo 3')
    setLanguage('en')
  })

  it('English when the code is a language nobody registered', () => {
    setLanguage('nope')
    expect(languageNow()).toBe('en')
    expect(t('Save')).toBe('Save')
  })
})

describe('the languages the program brings', () => {
  it('are English first, then the files in locales/', () => {
    expect(SHIPPED_LOCALES.length).toBeGreaterThan(0)
    expect(SHIPPED_LOCALES.map((one) => one.code)).toContain('en')
    expect(SHIPPED_LOCALES.map((one) => one.code)).toContain('it')
  })

  it('have no phrase with the wrong variables in them', () => {
    const english = parseLocale(SHIPPED_LOCALES.find((one) => one.code === 'en')!.xml)
    for (const shipped of SHIPPED_LOCALES) {
      if (shipped.code === 'en') continue
      const report = compareLocale(english, parseLocale(shipped.xml))
      expect({ code: shipped.code, mismatched: report.mismatched }).toEqual({
        code: shipped.code,
        mismatched: []
      })
      // A phrase that left the code must leave the translation too: an entry
      // nobody shows is a line a translator works on for nothing.
      expect({ code: shipped.code, extra: report.extra }).toEqual({ code: shipped.code, extra: [] })
    }
  })

  it('are listed in every section of the file', () => {
    for (const code of LOCALE_SECTIONS) expect(['editor', 'game']).toContain(code)
  })
})

describe('a language that does not exist yet', () => {
  it('has a code that looks like one, and nothing else becomes a file name', () => {
    for (const good of ['de', 'it', 'pt-br', 'fil']) expect([good, isLanguageCode(good)]).toEqual([good, true])
    for (const bad of ['', 'd', 'abcd', 'Deutsch', 'de_DE', 'de-', '../en'])
      expect([bad, isLanguageCode(bad)]).toEqual([bad, false])
  })

  it('opens as an English skeleton with every phrase still empty', () => {
    const english = file('en', 'English', [
      ['Save', ''],
      ['Play', '']
    ])
    english.glossary = [['scene', 'the map']]
    const fresh = emptyLocale('de', 'Deutsch', english)
    expect(fresh.code).toBe('de')
    expect(fresh.name).toBe('Deutsch')
    expect(countOf(fresh)).toEqual({ total: 2, done: 0 })
    expect(fresh.sections.editor.map((one) => one.key)).toEqual(['Save', 'Play'])
    // The glossary is the words already chosen: a new language starts with it
    // rather than inventing its own names for the map and the quest.
    expect(fresh.glossary).toEqual([['scene', 'the map']])
  })
})

describe('the preference of the language', () => {
  it('is English when nothing was chosen, and remembers a code that was', () => {
    expect(normalizePrefs(null).language).toBe('en')
    expect(normalizePrefs({ language: 'it' }).language).toBe('it')
  })

  it('is English when the file says something that is not a language', () => {
    expect(normalizePrefs({ language: 7 }).language).toBe('en')
    expect(normalizePrefs({ language: '' }).language).toBe('en')
  })
})
