// The panel that starts a project: a name, how big the first scene is, and
// whether the game begins with a menu. Three answers and a button, because a
// maker who has just opened the app wants to draw something, not to configure.
//
// The example village is one click away, in the corner, for whoever prefers to
// look at a finished thing before writing their own.

import { TEMPLATES, createProjectOfSize } from '../../shared/starter-world'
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

/** "Small · 20 × 15": one word for the kind, the numbers for the size. */
export function placeSizeName(size: PlaceSize): string {
  const name = size.id === 'small' ? t('Small') : size.id === 'large' ? t('Large') : t('Classic')
  return `${name} · ${size.cols} × ${size.rows}`
}

export interface WelcomeHandlers {
  /** Starts the project the panel describes. */
  create(project: ReturnType<typeof createProjectOfSize>): void
  /** Loads a template chosen in the picker, under the name the panel gives it. */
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

function field(text: string, control: HTMLElement): HTMLLabelElement {
  const wrapper = make('label', 'field')
  wrapper.append(make('span', '', text), control)
  return wrapper
}

/**
 * The template picker: one row per template, the announced ones greyed with a
 * "coming soon" tag. Choosing one lights the Create button; Create closes both
 * windows and hands the template to the caller with the name from the panel.
 */
export function openTemplatePicker(handlers: WelcomeHandlers, gameName: string): void {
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
    closeDialog('welcome-overlay')
    handlers.template(picked, gameName)
  }
  openDialog('template-overlay')
}

/** Opens the panel. `firstRun` only changes the sentence at the top. */
export function openWelcome(
  handlers: WelcomeHandlers,
  options: { firstRun: boolean; name: string; menu: boolean }
): void {
  const body = element('welcome-body')
  body.replaceChildren()

  body.append(
    make(
      'p',
      'muted',
      options.firstRun
        ? t('The project is empty. Choose the size of the first scene: every setting can be changed later.')
        : t('This replaces the open project. Save what you want to keep before going on.')
    )
  )

  const name = make('input')
  name.type = 'text'
  name.id = 'welcome-name'
  name.maxLength = 60
  name.spellcheck = false
  name.value = options.name
  name.dataset.field = 'Game name'
  body.append(field(t('Game name'), name))

  const sizes = make('select')
  sizes.id = 'welcome-size'
  sizes.dataset.field = 'The size of the first scene'
  for (const size of PLACE_SIZES) {
    const option = make('option', '', placeSizeName(size))
    option.value = size.id
    sizes.append(option)
  }
  sizes.value = 'classic'
  body.append(field(t('The first scene'), sizes))

  const menu = make('input')
  menu.type = 'checkbox'
  menu.id = 'welcome-menu'
  menu.checked = options.menu
  menu.dataset.field = 'The game starts with a menu'
  const menuField = make('label', 'check')
  menuField.append(menu, make('span', '', t('The game starts with a menu: new game, and continue')))
  body.append(menuField)

  const row = make('div', 'row end')
  // The templates live in their own window: a list to pick from, not a button
  // that hides which one it loads.
  const templates = make('button', 'ghost', t('Create from template…'))
  templates.id = 'welcome-template'
  templates.addEventListener('click', () => openTemplatePicker(handlers, name.value))
  const create = make('button', 'primary', t('Start'))
  create.id = 'welcome-create'
  create.addEventListener('click', () => {
    const chosen = PLACE_SIZES.find((one) => one.id === sizes.value) ?? PLACE_SIZES[1]
    closeDialog('welcome-overlay')
    handlers.create(
      createProjectOfSize({
        name: name.value,
        cols: chosen.cols,
        rows: chosen.rows,
        menu: menu.checked
      })
    )
  })
  row.append(templates, create)
  body.append(row)

  // The keyboard goes where a person would put the cursor.
  openDialog('welcome-overlay')
  name.focus()
  name.select()
}

/** What the panel offers when nothing has been chosen: the classic place. */
export const WELCOME_DEFAULTS = {
  cols: PLACE_SIZES[1].cols,
  rows: PLACE_SIZES[1].rows,
  menu: DEFAULT_TITLE.menu
}
