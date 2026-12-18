// The window that asks where the sprites of a detected sheet go.
//
// A PNG that carries many sprites is not a sheet of its own: it is a pile of
// them. The window says how many were found, shows a few, and asks the only
// question left — an existing shelf, or a new one with a name of its own.

import { GROUP_NAME_MAX, type AssetGroup } from '../../shared/doc'
import { t } from '../../shared/i18n'
import { closeDialog, openDialog } from './dialogs'

export interface ShelfChoice {
  /** The shelf chosen, or null for the new one. */
  id: string | null
  /** The name of the new shelf, when the new one is chosen. */
  name: string
}

export interface SplitDialogOptions {
  found: number
  width: number
  height: number
  /** Sprites found but too large for a cell: they are said, not hidden. */
  skipped: number
  /** Pictures of the first few sprites, as data URLs. */
  previews: string[]
  shelves: AssetGroup[]
  suggestedName: string
}

function button(className: string, label: string): HTMLButtonElement {
  const node = document.createElement('button')
  node.type = 'button'
  node.className = className
  node.textContent = label
  return node
}

/**
 * Opens the window and resolves with the shelf chosen, or null when the window
 * is closed. One window at a time: the second call replaces the first, whose
 * promise is settled with the cancel of the first.
 */
let pending: ((choice: ShelfChoice | null) => void) | null = null

function settle(choice: ShelfChoice | null): void {
  const done = pending
  pending = null
  closeDialog('sprite-split-overlay')
  done?.(choice)
}

export function buildSpriteSplit(options: SplitDialogOptions): Promise<ShelfChoice | null> {
  // A window left open from before is closed as a cancel, not stacked.
  settle(null)

  return new Promise((resolve) => {
    pending = resolve
    const overlay = document.getElementById('sprite-split-overlay')
    const body = document.getElementById('sprite-split-body')
    const note = document.getElementById('sprite-split-note')
    const previews = document.getElementById('sprite-split-previews')
    if (!overlay || !body || !note || !previews) {
      pending = null
      resolve(null)
      return
    }

    const places = `${options.width} × ${options.height}`
    let text =
      options.found === 1
        ? t('1 sprite in {size} pixels.', { size: places })
        : t('{count} sprites in {size} pixels.', { count: options.found, size: places })
    if (options.skipped > 0) {
      text += ` ${t(
        '{skipped} of them are too large for a cell of the map (16 × 24) and were left out.',
        { skipped: options.skipped }
      )}`
    }
    note.textContent = text

    previews.replaceChildren()
    for (const png of options.previews.slice(0, 12)) {
      const image = document.createElement('img')
      image.src = png
      image.alt = ''
      image.width = 32
      image.height = 48
      previews.append(image)
    }
    if (options.found > options.previews.length) {
      const more = document.createElement('span')
      more.className = 'muted'
      more.textContent = `+${options.found - options.previews.length}`
      previews.append(more)
    }

    body.replaceChildren()
    const list = document.createElement('div')
    list.className = 'shelf-choices'

    // The new shelf comes first: the usual reason to be here is a pile of sprites
    // that belongs nowhere yet.
    const fresh = document.createElement('label')
    fresh.className = 'shelf-choice'
    const freshRadio = document.createElement('input')
    freshRadio.type = 'radio'
    freshRadio.name = 'sprite-shelf'
    freshRadio.value = 'new'
    freshRadio.checked = true
    const freshName = document.createElement('input')
    freshName.type = 'text'
    freshName.className = 'shelf-choice-name'
    freshName.maxLength = GROUP_NAME_MAX
    freshName.spellcheck = false
    freshName.autocomplete = 'off'
    freshName.value = options.suggestedName.slice(0, GROUP_NAME_MAX)
    freshName.setAttribute('aria-label', t('The name of the new shelf'))
    fresh.append(freshRadio, document.createTextNode(` ${t('A new shelf')} `), freshName)
    list.append(fresh)

    for (const shelf of options.shelves) {
      const row = document.createElement('label')
      row.className = 'shelf-choice'
      const radio = document.createElement('input')
      radio.type = 'radio'
      radio.name = 'sprite-shelf'
      radio.value = shelf.id
      row.append(radio, document.createTextNode(` ${shelf.name}`))
      list.append(row)
    }
    body.append(list)

    const actions = document.createElement('div')
    actions.className = 'row end'
    const cancel = button('ghost', t('Cancel'))
    cancel.addEventListener('click', () => settle(null))
    const confirm = button('primary', t('Put them there'))
    confirm.addEventListener('click', () => {
      const chosen = body.querySelector<HTMLInputElement>('input[name="sprite-shelf"]:checked')
      if (!chosen) return
      if (chosen.value === 'new') {
        const name = freshName.value.trim().slice(0, GROUP_NAME_MAX) || options.suggestedName
        settle({ id: null, name })
        return
      }
      settle({ id: chosen.value, name: '' })
    })
    actions.append(cancel, confirm)
    body.append(actions)

    freshName.addEventListener('keydown', (event) => {
      if (event.key === 'Enter') confirm.click()
    })

    overlay.addEventListener('click', (event) => {
      if (event.target === overlay) settle(null)
    })

    openDialog('sprite-split-overlay')
    freshName.focus()
    freshName.select()
  })
}

/** Closes the window from the outside, as a cancel. */
export function closeSpriteSplit(): void {
  settle(null)
}
