// @vitest-environment happy-dom
//
// The panels taken out of the column: the spot they are remembered at, and the
// promise that a panel is never lost — it is in the column, or it is in front of
// the map, and the pin goes both ways.

import { beforeEach, describe, expect, it } from 'vitest'

import {
  DEFAULT_PANEL,
  MAX_PANEL,
  MIN_PANEL,
  normalizePanels,
  normalizePrefs,
  type PanelSpot
} from '../src/shared/prefs'
import { floatingIds, floatOf, wireFloats } from '../src/renderer/src/floats'

function buildPalette(): void {
  document.body.innerHTML = `
    <section class="body" data-view="scene">
      <aside class="palette">
        <div class="group" data-panel="paint"><h2>Paint</h2><div id="tiles"></div></div>
        <div class="group" data-panel="tools"><h2>Tools</h2><div class="tools"></div></div>
      </aside>
      <main class="stage"></main>
    </section>
  `
}

beforeEach(() => {
  buildPalette()
})

describe('the spots of the panels', () => {
  it('is an empty map when nobody ever dragged one', () => {
    expect(normalizePanels(undefined)).toEqual({})
    expect(normalizePanels({ paint: { docked: true, x: 10, y: 10 } })).toEqual({})
    expect(normalizePrefs(null).panels).toEqual({})
  })

  it('keeps a panel that is out, with the corner it was left in', () => {
    const spots = normalizePanels({
      paint: { docked: false, x: 120, y: 90, w: 340, h: 500 }
    })
    expect(spots.paint).toEqual({ docked: false, x: 120, y: 90, w: 340, h: 500 })
  })

  it('grows a window dragged to nothing back to something a hand can hold', () => {
    const spots = normalizePanels({ paint: { docked: false, x: 0, y: 0, w: 4, h: 2 } })
    expect(spots.paint.w).toBe(MIN_PANEL.w)
    expect(spots.paint.h).toBe(MIN_PANEL.h)
    const huge = normalizePanels({ paint: { docked: false, x: 0, y: 0, w: 9000, h: 9000 } })
    expect(huge.paint.w).toBe(MAX_PANEL.w)
    expect(huge.paint.h).toBe(MAX_PANEL.h)
  })

  it('forgets a panel this version does not have, and rubbish numbers', () => {
    const spots = normalizePanels({
      'a-panel-from-the-future': { docked: false, x: 40, y: 40 },
      paint: { docked: false, x: 'left', y: null, w: 300, h: 400 }
    })
    expect(Object.keys(spots)).toEqual(['paint'])
    expect(spots.paint).toEqual({ docked: false, x: DEFAULT_PANEL.x, y: DEFAULT_PANEL.y, w: 300, h: 400 })
  })
})

describe('a panel taken out of the column', () => {
  it('is moved in front of the map, and comes back where it was', () => {
    const told: Array<{ id: string; spot: PanelSpot }> = []
    wireFloats({}, { remember: (id, spot) => told.push({ id, spot }) })
    const paint = floatOf('paint')
    expect(paint).toBeTruthy()
    const aside = document.querySelector('.palette')
    const before = [...aside!.children]

    const pin = document.querySelector<HTMLButtonElement>('.pin[data-pin="paint"]')!
    pin.click()
    expect(paint!.classList.contains('floating')).toBe(true)
    expect(paint!.parentElement?.id).toBe('floats')
    expect(paint!.querySelector('.group-body')).toBeTruthy()
    expect(paint!.querySelector('.float-grip')).toBeTruthy()
    expect(told.at(-1)?.spot.docked).toBe(false)

    // The same press, the other way: back in the column, in its own place.
    pin.click()
    expect(paint!.classList.contains('floating')).toBe(false)
    expect(paint!.parentElement).toBe(aside)
    expect([...aside!.children]).toEqual(before)
    expect(paint!.querySelector('.group-body')).toBeNull()
    expect(paint!.querySelector('.float-grip')).toBeNull()
    expect(told.at(-1)?.spot.docked).toBe(true)
    // The content of the panel is still the panel's: taking it out and putting it
    // back must not cost the ground its buttons.
    expect(paint!.querySelector('#tiles')).toBeTruthy()
  })

  it('comes back out where it was left, on the next boot', () => {
    const spots = { tools: { docked: false, x: 200, y: 120, w: 360, h: 480 } }
    wireFloats(spots, { remember: () => {} })
    const tools = floatOf('tools')
    expect(tools!.classList.contains('floating')).toBe(true)
    expect(tools!.style.left).toBe('200px')
    expect(tools!.style.top).toBe('120px')
    expect(tools!.style.width).toBe('360px')
    expect(floatingIds()).toEqual(['tools'])
  })

  it('is put back in the column by a double click on its title', () => {
    wireFloats({}, { remember: () => {} })
    const tools = floatOf('tools')
    document.querySelector<HTMLButtonElement>('.pin[data-pin="tools"]')!.click()
    expect(tools!.classList.contains('floating')).toBe(true)
    tools!.querySelector('.group-head')!.dispatchEvent(new MouseEvent('dblclick', { bubbles: true }))
    expect(tools!.classList.contains('floating')).toBe(false)
    expect(tools!.parentElement?.classList.contains('palette')).toBe(true)
  })
})
