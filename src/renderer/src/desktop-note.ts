// What the browser cannot do, said once, where it cannot be done.
//
// The page is the whole maker except for the things a page has no way to do: a
// folder to keep a list of files in, a dialog that asks where to save, a place
// beside the program to write a translation. None of that is hidden — a person
// who looks for their recent projects should find the reason they are not there,
// and the one link that fixes it.

import { t } from '../../shared/i18n'
import { isElectron } from './runtime'

/** Where the desktop version lives: the release page of the project. */
export const DESKTOP_DOWNLOAD = 'https://github.com/toctocduck/lazy-rpg-maker/releases/latest'

/**
 * A line that says what this page cannot do, and the link to the program that can.
 *
 * Returns null on the desktop, where the sentence would describe a limitation that
 * is not there. The caller appends it when it is there, and appends nothing
 * otherwise: no window has to ask where it is running.
 */
export function desktopNote(what: string): HTMLElement | null {
  if (isElectron) return null
  const note = document.createElement('p')
  note.className = 'desktop-note'
  note.append(document.createTextNode(`${what} `))
  note.append(desktopLink(t('Get the desktop version')))
  return note
}

/** The one link, with the guard that keeps the page from being replaced by it. */
function desktopLink(label: string): HTMLAnchorElement {
  const link = document.createElement('a')
  link.href = DESKTOP_DOWNLOAD
  link.textContent = label
  link.title = t('It saves into files you choose, keeps your recent projects, and writes translations where they belong.')
  link.addEventListener('click', (event) => {
    // A link in the page's own frame would replace the maker with a shop window.
    event.preventDefault()
    void window.lazy.system.openLink(DESKTOP_DOWNLOAD)
  })
  return link
}

/**
 * The same truth in the width of one glyph: the mark of the desktop version,
 * where a paragraph would not fit — a header, a button, a corner of a window.
 * It returns null on the desktop, like the note: there is nothing to mark there.
 */
export function desktopBadge(what: string): HTMLElement | null {
  if (isElectron) return null
  const badge = desktopLink('⤓')
  badge.classList.add('desktop-badge')
  badge.title = `${what} ${t('This is the browser version: get the desktop one.')}`
  badge.setAttribute('aria-label', badge.title)
  return badge
}
