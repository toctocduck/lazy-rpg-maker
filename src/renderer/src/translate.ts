// The page where the texts of a language are written: the English above, the box
// to write in below, and a bar at the top that never scrolls away.
//
// It is a page and not a window of the maker because translating is the one thing
// a person does with the whole screen and for a long time: a thousand phrases, a
// search box, and a second screen on the other monitor.
//
// What it does not do is invent the format. It reads the language with the same
// reader the program uses, writes it with the same writer, and hands the result to
// the program: on the desktop the file lands in the folder of the languages a
// person made, in a browser it stays in this browser and a copy comes down.

import { emptyLocale, parseLocale, writeLocale, type LocaleEntry, type LocaleSection } from '../../shared/locales'
import { SHIPPED_LOCALES } from '../../shared/locales-data'
import { t } from '../../shared/i18n'
import { isElectron } from './runtime'
import { desktopNote } from './desktop-note'

const SECTION_NAMES: Record<LocaleSection, string> = {
  editor: t('The window of the workshop'),
  game: t('The game a player sees')
}

const english = (() => {
  const shipped = SHIPPED_LOCALES.find((one) => one.code === 'en')
  return parseLocale(shipped ? shipped.xml : '')
})()

const code = (new URLSearchParams(location.search).get('code') ?? 'en').toLowerCase()

interface Row {
  section: LocaleSection
  key: string
  where: string
  box: HTMLTextAreaElement
  line: HTMLElement
}

const rows: Row[] = []
let status = ''
let saving = false

function element<T extends HTMLElement>(id: string): T {
  const node = document.getElementById(id)
  if (!node) throw new Error(`missing #${id}`)
  return node as T
}

function make<K extends keyof HTMLElementTagNameMap>(tag: K, className = '', text = ''): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag)
  if (className) node.className = className
  if (text) node.textContent = text
  return node
}

/** Every phrase of English, in the order of the file, with what is written so far. */
function startFrom(translated: Map<string, string>, name: string): void {
  const body = element('translate-body')
  body.replaceChildren()
  rows.length = 0
  const source = code === 'en' ? english : emptyLocale(code, name, english)
  for (const section of ['editor', 'game'] as LocaleSection[]) {
    const block = make('section', 'translate-section')
    block.dataset.section = section
    block.append(make('h2', '', SECTION_NAMES[section]))
    const list = make('div', 'translate-list')
    for (const entry of source.sections[section]) {
      list.append(rowOf(section, entry, translated.get(entry.key) ?? ''))
    }
    block.append(list)
    body.append(block)
  }
  countNow()
}

function rowOf(section: LocaleSection, entry: LocaleEntry, text: string): HTMLElement {
  const line = make('div', 'translate-phrase')
  line.dataset.section = section
  const original = make('p', 'translate-english', entry.key)
  if (entry.where) original.title = t('Seen in: {where}', { where: entry.where })
  const box = make('textarea', 'translate-box')
  box.value = text
  // No placeholder: the English is already the line above, and an English phrase
  // greyed inside the box is a box that looks written when it is not.
  box.rows = entry.key.length > 90 ? 3 : entry.key.length > 45 ? 2 : 1
  box.spellcheck = true
  box.addEventListener('input', () => {
    line.classList.toggle('done', box.value.trim().length > 0)
    countNow()
  })
  box.addEventListener('keydown', (event) => {
    // Enter in a one-line phrase goes to the next one: a thousand phrases are
    // written with the fingers, not with the mouse.
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault()
      nextBox(box)
    }
  })
  line.classList.toggle('done', text.trim().length > 0)
  line.append(original, box)
  rows.push({ section, key: entry.key, where: entry.where, box, line })
  return line
}

function nextBox(from: HTMLTextAreaElement): void {
  const visible = rows.filter((row) => !row.line.classList.contains('hidden'))
  const at = visible.findIndex((row) => row.box === from)
  const next = visible[at + 1]
  if (next) next.box.focus()
}

/** How much is written, out of how much there is: the number that shows progress. */
function countNow(): void {
  const done = rows.filter((row) => row.box.value.trim().length > 0).length
  const percent = rows.length ? Math.round((done / rows.length) * 100) : 0
  element('translate-count').textContent = t('{done} of {total} written ({percent}%)', {
    done,
    total: rows.length,
    percent
  })
}

function applyFilter(): void {
  const search = element<HTMLInputElement>('translate-search').value.trim().toLowerCase()
  const onlyMissing = element<HTMLInputElement>('translate-only').checked
  for (const row of rows) {
    const written = row.box.value.trim().length > 0
    const hit = !search || row.key.toLowerCase().includes(search) || row.box.value.toLowerCase().includes(search)
    const show = hit && !(onlyMissing && written)
    row.line.classList.toggle('hidden', !show)
  }
  for (const block of document.querySelectorAll<HTMLElement>('.translate-section')) {
    const any = [...block.querySelectorAll('.translate-phrase')].some((one) => !one.classList.contains('hidden'))
    block.classList.toggle('hidden', !any)
  }
}

async function save(): Promise<void> {
  if (saving) return
  saving = true
  const button = element<HTMLButtonElement>('translate-save')
  button.disabled = true
  // What is in the boxes, in the shape of the file: the same writer the program
  // uses, so what comes out of this page is what a translator could have typed.
  const file = emptyLocale(code, nameOf(), english)
  for (const section of ['editor', 'game'] as LocaleSection[]) {
    file.sections[section] = rows
      .filter((row) => row.section === section)
      .map((row) => ({ key: row.key, where: row.where, text: row.box.value.trim() }))
  }
  try {
    const result = await window.lazy.i18n.write(code, writeLocale(file))
    status = result.path
      ? t('Saved in {path}', { path: result.path })
      : result.message ?? t('Saved.')
  } catch (error) {
    status = t('Could not save: {reason}', { reason: String(error) })
  }
  button.disabled = false
  saving = false
  showStatus(status)
}

function showStatus(text: string): void {
  const node = element('translate-status')
  node.textContent = text
  node.classList.toggle('shown', text.length > 0)
}

function nameOf(): string {
  return element('translate-name').dataset.name || code
}

async function boot(): Promise<void> {
  if (code === 'en') {
    element('translate-name').textContent = t('English is written in the code: it cannot be translated here.')
    element('translate-save').toggleAttribute('disabled', true)
    return
  }
  const shipped = SHIPPED_LOCALES.find((one) => one.code === code)
  const own = await window.lazy.i18n.read(code)
  const file = own ? parseLocale(own) : shipped ? parseLocale(shipped.xml) : emptyLocale(code, code, english)
  const name = file.name || code
  const title = element('translate-name')
  title.textContent = t('{name} ({code})', { name, code })
  title.dataset.name = name
  const translated = new Map<string, string>()
  for (const section of ['editor', 'game'] as LocaleSection[]) {
    for (const entry of file.sections[section]) if (entry.text) translated.set(entry.key, entry.text)
  }

  element<HTMLInputElement>('translate-search').placeholder = t('Search a phrase')
  element('translate-only-label').textContent = t('Only what is missing')
  element('translate-save').textContent = t('Save')
  document.documentElement.lang = code

  startFrom(translated, name)

  element('translate-search').addEventListener('input', applyFilter)
  element('translate-only').addEventListener('change', applyFilter)
  element('translate-save').addEventListener('click', () => void save())
  // Nothing is lost by closing the window, but nothing is kept either: the words
  // are in the boxes until somebody presses the only button on the bar.
  window.addEventListener('beforeunload', (event) => {
    const written = rows.some((row) => row.box.value.trim().length > 0)
    if (written && !saving) event.preventDefault()
  })

  if (isElectron) {
    // The words land beside the preferences of this person, in a folder of their
    // own, and the window of the maker reads them back at its next start.
    showStatus(t('Saved in the folder of the program, beside your preferences.'))
  } else {
    const note = desktopNote(
      t('The browser version keeps the translation in this browser and hands you the file. The desktop version writes it beside the program.')
    )
    if (note) element('translate-note').append(note)
  }
}

void boot()
