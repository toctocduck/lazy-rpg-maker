// What a project starts as, and the window that lists the templates.
//
// A new project is made at once, with the numbers below: an empty scene of 32 by
// 22, the menu on, and a name that the field in the header changes in a second.
// Nothing is asked, because everything the panel used to ask is a field of the
// world already: the size in the scene, the menu in the rules.
//
// The templates keep their own window, with one row each, because a list is what
// a person can read without a manual.

import { TEMPLATES } from '../../shared/starter-world'
import { DEFAULT_TITLE } from '../../shared/doc'
import { t } from '../../shared/i18n'
import { closeDialog, openDialog } from './dialogs'

export interface PlaceSize {
  id: string
  cols: number
  rows: number
}

export const PLACE_SIZES: PlaceSize[] = [
  { id: 'small', cols: 20, rows: 15 },
  { id: 'classic', cols: 32, rows: 22 },
  { id: 'large', cols: 60, rows: 40 }
]

export interface TemplateHandlers {
  /** Loads a template chosen in the picker, under the given name. */
  template(templateId: string, name: string): void
}

function make<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className = '',
  text = ''
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag)
  if (className) node.className = className
  if (text) node.textContent = text
  return node
}

function element<T extends HTMLElement>(id: string): T {
  const found = document.getElementById(id)
  if (!found) throw new Error(`missing element ${id}`)
  return found as T
}

/**
 * The template picker: one row per template, the announced ones greyed with a
 * "coming soon" tag. Choosing one lights the Create button, and Create hands the
 * template to the caller with the name it is given.
 */
export function openTemplatePicker(handlers: TemplateHandlers, gameName: string): void {
  const body = element('template-body')
  body.replaceChildren()
  const use = element<HTMLButtonElement>('template-use')
  use.disabled = true
  let picked: string | null = null

  for (const template of TEMPLATES) {
    const row = make('button', 'template-row' + (template.soon ? ' soon' : ''))
    row.dataset.template = template.id
    row.disabled = template.soon
    const text = make('span', 'template-text')
    text.append(make('strong', '', template.name), make('span', 'muted', template.blurb))
    row.append(text)
    if (template.soon) row.append(make('span', 'tag', t('Coming soon')))
    row.addEventListener('click', () => {
      picked = template.id
      for (const node of body.querySelectorAll<HTMLButtonElement>('.template-row')) {
        node.classList.toggle('active', node.dataset.template === picked)
      }
      use.disabled = false
    })
    body.append(row)
  }

  element('template-cancel').onclick = () => closeDialog('template-overlay')
  use.onclick = () => {
    if (!picked) return
    closeDialog('template-overlay')
    handlers.template(picked, gameName)
  }
  openDialog('template-overlay')
}

/** What a new project comes as: the classic place, and a menu to open it. */
export const NEW_PROJECT = {
  cols: PLACE_SIZES[1].cols,
  rows: PLACE_SIZES[1].rows,
  menu: DEFAULT_TITLE.menu
}
