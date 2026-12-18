// @vitest-environment happy-dom
//
// The list of themes is two lists: the colours of an editor and the desks of the
// programs these games were made in. The difference is not taste — a scheme may
// paint the window and nothing else, a familiar desk carries its corners — so the
// window says which is which instead of leaving fifteen names in one column.

import { beforeEach, describe, expect, it } from 'vitest'

import { buildPrefs, type PrefsHandlers } from '../src/renderer/src/dialogs'
import { DEFAULT_PREFS, FAMILIAR, SCHEMES } from '../src/shared/prefs'

const picked: Array<[string, unknown]> = []

const handlers: PrefsHandlers = {
  set: (key, value) => {
    picked.push([String(key), value])
  },
  close: () => undefined,
  editLanguage: () => undefined,
  addLanguage: () => undefined
}

function themeSelect(): HTMLSelectElement {
  const select = document.getElementById('prefs-theme')
  expect(select).not.toBeNull()
  return select as HTMLSelectElement
}

function legendRows(): HTMLElement[] {
  return [...document.querySelectorAll<HTMLElement>('#prefs-body .theme-swatch')]
}

function dotsOf(row: HTMLElement): HTMLElement[] {
  return [...row.querySelectorAll<HTMLElement>('.dot')]
}

beforeEach(() => {
  document.body.replaceChildren()
  const body = document.createElement('div')
  body.id = 'prefs-body'
  document.body.append(body)
  picked.length = 0
  buildPrefs(DEFAULT_PREFS, handlers)
})

describe('the list of themes', () => {
  it('is two groups, the colours first and the desks after them', () => {
    const select = themeSelect()
    const groups = [...select.querySelectorAll('optgroup')]
    expect(groups.map((group) => group.label)).toEqual(['Schemes', 'Familiar'])
    expect(groups[0].children.length).toBe(SCHEMES.length)
    expect(groups[1].children.length).toBe(FAMILIAR.length)
    // Every theme is in the list once, in the order the two families give it.
    expect([...select.options].map((option) => option.value)).toEqual(
      [...SCHEMES, ...FAMILIAR].map((theme) => theme.id)
    )
    expect(select.value).toBe(DEFAULT_PREFS.theme)
  })

  it('is named under the list, a row for each family', () => {
    const rows = legendRows()
    expect(rows.map((row) => row.dataset.family)).toEqual(['scheme', 'familiar'])
    expect(rows.map((row) => row.querySelector('.swatch-name')?.textContent)).toEqual([
      'Schemes',
      'Familiar'
    ])
    expect(dotsOf(rows[0])).toHaveLength(SCHEMES.length)
    expect(dotsOf(rows[1])).toHaveLength(FAMILIAR.length)
  })

  it('shows the corners of a familiar desk, and leaves a scheme round', () => {
    const [schemes, familiar] = legendRows()
    for (const dot of dotsOf(familiar)) expect(dot.style.borderRadius).toMatch(/^\d+px$/)
    // A scheme says nothing about corners, so the stylesheet's circle stands.
    for (const dot of dotsOf(schemes)) expect(dot.style.borderRadius).toBe('')
  })

  it('picking a familiar desk is still one choice of theme', () => {
    const select = themeSelect()
    select.value = 'game-boy'
    select.dispatchEvent(new Event('change'))
    expect(picked).toEqual([['theme', 'game-boy']])
  })
})
