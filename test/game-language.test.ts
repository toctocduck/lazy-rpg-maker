// The language of the game.
//
// The Italian file that ships with the program must answer every phrase the
// game itself can show — the battle first, but the bag, the menu, the saves and
// the maker of heroes too — and an exported game must carry its language inside
// the file the player opens, so nobody hunts through the editor's preferences.

import { afterEach, describe, expect, it } from 'vitest'

import { catalogOf, parseLocale, placeholdersOf } from '../src/shared/locales'
import { registerLanguage, setLanguage, t } from '../src/shared/i18n'
import { SHIPPED_LOCALES } from '../src/shared/locales-data'
import { buildGameHtml, localeForGame } from '../src/shared/export-html'
import { buildCartridge } from '../src/shared/cartridge'
import { createEmptyProject } from '../src/shared/starter-world'

const RUNTIME = '/* the engine */'

/** The file of a shipped language, as the program reads it. */
function shipped(code: string) {
  const found = SHIPPED_LOCALES.find((one) => one.code === code)
  if (!found) throw new Error(`no shipped locale ${code}`)
  return found
}

afterEach(() => {
  // The language of the program is a global: leave it English for the next test.
  setLanguage('en')
})

describe('the Italian game speaks Italian', () => {
  it('answers the battle phrases in Italian, not with the English fallback', () => {
    const italian = shipped('it')
    registerLanguage(italian.code, italian.name, catalogOf(parseLocale(italian.xml)))
    setLanguage('it')
    expect(t('Run')).toBe('Scappa')
    expect(t('What will you do?')).toBe('Cosa farai?')
    expect(t('The foe loses {n} HP.', { n: 6 })).toBe('Il nemico perde 6 PS.')
    expect(t('The hero loses {n} HP.', { n: 6 })).toBe('L’eroe perde 6 PS.')
    expect(t('{name} uses {move}.', { name: 'Brise', move: 'Sassata' })).toBe('Brise usa Sassata.')
    expect(t('{move} missed!', { move: 'Sassata' })).toBe('Sassata non colpisce!')
    expect(t('{name} wants to fight!', { name: 'Brise' })).toBe('Brise vuole lottare!')
    expect(t('A wild {name} appears!', { name: 'Slime' })).toBe('Appare un Slime selvatico!')
    expect(t('Got away safely!')).toBe('La fuga è riuscita!')
    expect(t('The hero faints…')).toBe('L’eroe è esausto…')
    expect(t('{name} faints!', { name: 'Brise' })).toBe('Brise è esausto!')
    expect(t('Lv {n}', { n: 5 })).toBe('Liv. 5')
    expect(t('HP')).toBe('PS')
    expect(t('It is super effective!')).toBe('È super efficace!')
    expect(t('A critical hit!')).toBe('Un colpo critico!')
  })

  it('answers the phrases of the bag, the menu, the saves and the title too', () => {
    const italian = shipped('it')
    registerLanguage(italian.code, italian.name, catalogOf(parseLocale(italian.xml)))
    setLanguage('it')
    expect(t('Bag')).toBe('Borsa')
    expect(t('Nothing in the bag.')).toBe('Niente nella borsa.')
    expect(t('Menu')).toBe('Menu')
    expect(t('Save game')).toBe('Salva partita')
    expect(t('Load a game')).toBe('Carica una partita')
    expect(t('Resume')).toBe('Riprendi')
    expect(t('New game')).toBe('Nuova partita')
    expect(t('Continue')).toBe('Continua')
    expect(t('The game is saved.')).toBe('Il gioco è salvato.')
    expect(t('Who walks in this story?')).toBe('Chi cammina in questa storia?')
    expect(t('Yes')).toBe('Sì')
    expect(t('No')).toBe('No')
  })

  it('has a translation for every phrase the English game section lists', () => {
    const english = parseLocale(shipped('en').xml)
    const italian = parseLocale(shipped('it').xml)
    const translated = new Map(italian.sections.game.map((entry) => [entry.key, entry.text]))
    const untranslated: string[] = []
    for (const entry of english.sections.game) {
      const text = translated.get(entry.key)
      if (!text) {
        untranslated.push(entry.key)
        continue
      }
      // The variables of a phrase are filled by name: they must be the same.
      expect(placeholdersOf(text).sort()).toEqual(placeholdersOf(entry.key).sort())
    }
    expect(untranslated).toEqual([])
  })
})

describe('the language an exported game speaks', () => {
  it('the project names a language, and that choice wins over the preference', () => {
    const project = createEmptyProject()
    project.language = 'it'
    expect(localeForGame(project, 'en')?.code).toBe('it')
    expect(localeForGame(project, 'de')?.code).toBe('it')
  })

  it('a project without a choice speaks the language of the workshop', () => {
    const project = createEmptyProject()
    expect(project.language).toBe('')
    expect(localeForGame(project, 'it')?.code).toBe('it')
  })

  it('English needs no file, and a code nobody translated falls back to it', () => {
    const project = createEmptyProject()
    expect(localeForGame(project, 'en')).toBeNull()
    expect(localeForGame(project, '')).toBeNull()
    expect(localeForGame(project, 'xx')).toBeNull()
    project.language = 'xx'
    expect(localeForGame(project, 'it')).toBeNull()
  })

  it('the page carries the language beside the project', () => {
    const project = createEmptyProject()
    const locale = localeForGame(project, 'it')
    const html = buildGameHtml(project, RUNTIME, { locale })
    expect(html).toContain('<html lang="it"')
    const match = html.match(/<script type="application\/json" id="locale">([\s\S]*?)<\/script>/)
    expect(match).not.toBeNull()
    const given = JSON.parse((match as RegExpMatchArray)[1]) as { code: string; xml: string }
    expect(given.code).toBe('it')
    // The file in the page is the file a translator wrote, readable as ever.
    expect(parseLocale(given.xml).code).toBe('it')
    expect(catalogOf(parseLocale(given.xml)).get('Run')).toBe('Scappa')
  })

  it('a page exported in English carries no language file', () => {
    const html = buildGameHtml(createEmptyProject(), RUNTIME, { locale: null })
    expect(html).toContain('<html lang="en"')
    expect(html).not.toContain('id="locale"')
  })

  it('a cartridge carries the language as locale.json', () => {
    const project = createEmptyProject()
    const locale = localeForGame(project, 'it')
    const packed = buildCartridge(project, RUNTIME, { locale })
    const names = packed.files.map((one) => one.name)
    expect(names).toContain('locale.json')
    const entry = packed.files.find((one) => one.name === 'locale.json')
    const given = JSON.parse(new TextDecoder().decode(entry?.data)) as { code: string }
    expect(given.code).toBe('it')
  })

  it('a cartridge exported in English carries no language file', () => {
    const packed = buildCartridge(createEmptyProject(), RUNTIME, { locale: null })
    expect(packed.files.map((one) => one.name)).not.toContain('locale.json')
  })
})
