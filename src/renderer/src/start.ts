// The window that greets you when the program starts: where to begin.
//
// Three ways in — a new project, a project file from the disk, a template — and
// under them the work in progress and the projects opened lately, the way an
// editor offers them. Nothing opens by itself: what was open last time appears
// here as a row, and it takes a click to go back to it.

import { t } from '../../shared/i18n'
import type { RecentProject } from '../../shared/recent'
import { closeDialog, openDialog } from './dialogs'
import { desktopNote } from './desktop-note'

export interface StartHandlers {
  /** Makes a new, empty project at once: the name and the size are fields of it. */
  create(): void
  /** Asks for a project file on the disk. */
  open(): void
  /** Opens the list of templates. */
  template(): void
  /** Opens one of the projects opened lately, by path. */
  recent(path: string): void
}

export interface StartOptions {
  /** The name of the work in progress, or null when there is none. */
  draft: string | null
  /** What was opened lately, newest first. */
  recent: RecentProject[]
}

function element(id: string): HTMLElement {
  const found = document.getElementById(id)
  if (!found) throw new Error(`missing element ${id}`)
  return found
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

/** One way in: a title, a line saying where it leads, and the button itself. */
function option(id: string, title: string, blurb: string, onClick: () => void): HTMLButtonElement {
  const row = make('button', 'start-option')
  row.id = id
  row.type = 'button'
  row.append(make('strong', '', title), make('span', 'muted', blurb))
  row.addEventListener('click', onClick)
  return row
}

/** A project from the list: its name, and the file it lives in. */
function recentRow(entry: RecentProject, onPick: () => void): HTMLButtonElement {
  const row = make('button', 'start-row')
  row.type = 'button'
  row.dataset.path = entry.path
  row.title = entry.path
  row.append(make('strong', '', entry.name), make('span', 'muted', entry.path))
  row.addEventListener('click', onPick)
  return row
}

/** Opens the window. `options.draft` is the work in progress, if any. */
export function openStart(handlers: StartHandlers, options: StartOptions): void {
  const body = element('start-body')
  body.replaceChildren()

  const ways = make('div', 'start-ways')
  if (options.draft) {
    ways.append(
      option(
        'start-continue',
        t('Continue: {name}', { name: options.draft }),
        t('The work in progress from the last time you had the program open.'),
        // Nothing to load: the program already put that work on screen, and the
        // row is only in the way of it.
        () => closeDialog('start-overlay')
      )
    )
  }
  ways.append(
    option('start-new', t('New project'), t('An empty scene, to paint and name as you go.'), () => {
      closeDialog('start-overlay')
      handlers.create()
    }),
    option(
      'start-open',
      t('Open project…'),
      t('A project file from this computer.'),
      () => {
        closeDialog('start-overlay')
        handlers.open()
      }
    ),
    option(
      'start-template',
      t('Create from template…'),
      t('A finished world to start from and change.'),
      () => {
        closeDialog('start-overlay')
        handlers.template()
      }
    )
  )
  body.append(ways)

  // The projects opened lately are a shortcut, so an empty list is simply not
  // there: no heading over nothing. In the browser the list is always empty, and
  // the silence is filled by the one line that says why.
  if (!options.recent.length) {
    const limit = desktopNote(t('The projects you opened lately live in the desktop version.'))
    if (limit) body.append(limit)
  }
  if (options.recent.length > 0) {
    const list = make('div', 'start-recent')
    list.append(make('h3', '', t('Recent projects')))
    for (const entry of options.recent) {
      list.append(recentRow(entry, () => handlers.recent(entry.path)))
    }
    body.append(list)
  }

  openDialog('start-overlay')
  // The keyboard goes to the first way in, so Enter takes it.
  body.querySelector<HTMLButtonElement>('.start-option')?.focus()
}
