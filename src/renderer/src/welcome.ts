// The panel that starts a project: a name, how big the first place is, and
// whether the game begins with a menu. Three answers and a button, because a
// maker who has just opened the app wants to draw something, not to configure.
//
// The example village is one click away, in the corner, for whoever prefers to
// look at a finished thing before writing their own.

import { createProjectOfSize } from '../../shared/starter-world'
import { DEFAULT_TITLE } from '../../shared/doc'
import { t } from '../../shared/i18n'
import { closeDialog, openDialog } from './dialogs'

export interface PlaceSize {
  id: string
  cols: number
  rows: number
}

/** The three sizes a first place can have, said in words and not in numbers. */
export const PLACE_SIZES: PlaceSize[] = [
  { id: 'small', cols: 20, rows: 15 },
  { id: 'classic', cols: 32, rows: 22 },
  { id: 'large', cols: 60, rows: 40 }
]

export function placeSizeName(size: PlaceSize): string {
  if (size.id === 'small') return t('One screen: a room, a cave, a shop')
  if (size.id === 'large') return t('A wide place: a village, a wood, a field')
  return t('A place to walk about in')
}

export interface WelcomeHandlers {
  /** Starts the project the panel describes. */
  create(project: ReturnType<typeof createProjectOfSize>): void
  /** Loads the village that comes with the app, to look at or to keep. */
  example(): void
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
        ? t('An empty world, and the first place to fill. You can change all of this later, and nothing here is forever.')
        : t('This replaces what is open now. The autosave follows the new project, so keep what you like before you go on.')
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
  sizes.dataset.field = 'The size of the first place'
  for (const size of PLACE_SIZES) {
    const option = make('option', '', placeSizeName(size))
    option.value = size.id
    sizes.append(option)
  }
  sizes.value = 'classic'
  body.append(field(t('The first place'), sizes))
  body.append(
    make(
      'p',
      'muted small-text',
      t('Small is one screen with no camera to move, which is what a room wants. Large is a place you walk across.')
    )
  )

  const menu = make('input')
  menu.type = 'checkbox'
  menu.id = 'welcome-menu'
  menu.checked = options.menu
  menu.dataset.field = 'The game starts with a menu'
  const menuField = make('label', 'check')
  menuField.append(menu, make('span', '', t('The game starts with a menu: new game, and continue')))
  body.append(menuField)
  body.append(
    make(
      'p',
      'muted small-text',
      t('On, playing opens on the title with new game and continue. Off, it drops the player straight into the world.')
    )
  )

  const row = make('div', 'row end')
  const example = make('button', 'ghost', t('The example village'))
  example.id = 'welcome-example'
  example.title = t('The village that comes with the app: a map, a mage, an errand and a chest.')
  example.addEventListener('click', () => {
    closeDialog('welcome-overlay')
    handlers.example()
  })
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
  row.append(example, create)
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
