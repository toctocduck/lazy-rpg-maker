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
import { dockAllPanels, floatingIds, floatOf, openAllPanels, refreshShelfFloats, wireFloats } from '../src/renderer/src/floats'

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

  it('reads the layout of the desk, and answers Column when it is missing', () => {
    expect(normalizePrefs(null).layout).toBe('column')
    expect(normalizePrefs({ layout: 'panels' }).layout).toBe('panels')
    expect(normalizePrefs({ layout: 'minimal' }).layout).toBe('minimal')
    expect(normalizePrefs({ layout: 'a-desk-from-the-future' }).layout).toBe('column')
  })

  it('keeps the spot of a single shelf, and forgets a shelf-shaped lie', () => {
    const spots = normalizePanels({
      'shelf:cat:prop': { docked: false, x: 300, y: 200, w: 260, h: 380 },
      'shelf:group:g1': { docked: false, x: 500, y: 200, w: 260, h: 380 },
      'shelf:not a shelf at all!': { docked: false, x: 1, y: 1 },
      'shelves': { docked: false, x: 1, y: 1 }
    })
    expect(Object.keys(spots).sort()).toEqual(['shelf:cat:prop', 'shelf:group:g1'])
    expect(spots['shelf:cat:prop']).toEqual({ docked: false, x: 300, y: 200, w: 260, h: 380 })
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

  // Five pictures in a row are not a column of grounds: a window the height of a
  // shelf is a window of empty space, and a pin that opens one is a pin a person
  // has to resize before they can use it.
  it('opens the row of tools in a short window, and a shelf in a tall one', () => {
    wireFloats({}, { remember: () => {} })
    document.querySelector<HTMLButtonElement>('.pin[data-pin="tools"]')!.click()
    document.querySelector<HTMLButtonElement>('.pin[data-pin="paint"]')!.click()
    const heightOf = (id: string): number => Number.parseInt(floatOf(id)!.style.height, 10)
    expect(heightOf('tools')).toBeLessThan(200)
    expect(heightOf('paint')).toBeGreaterThan(300)
    // Neither is smaller than a hand can hold, whatever the rule becomes.
    expect(heightOf('tools')).toBeGreaterThanOrEqual(MIN_PANEL.h)
  })
})

describe('a single shelf taken out on its own', () => {
  function buildPaletteWithShelves(): void {
    document.body.innerHTML = `
      <section class="body" data-view="scene">
        <aside class="palette">
          <div class="group" data-panel="assets">
            <div class="group-head"><h2>Assets</h2></div>
            <div class="shelves" id="characters">
              <div class="shelf" data-shelf="shelf:cat:prop">
                <h3 class="palette-heading shelf-head"><span class="shelf-title">Props</span></h3>
                <div class="shelf-body characters"><button class="character" data-kind="tree">Tree</button></div>
              </div>
              <div class="shelf" data-shelf="shelf:buildings">
                <h3 class="palette-heading shelf-head"><span class="shelf-title">Buildings</span></h3>
                <div class="shelf-body characters"><button class="character building" data-building="house">House</button></div>
              </div>
            </div>
          </div>
        </aside>
        <main class="stage"></main>
      </section>
    `
  }

  it('comes out of the group alone, and the group stays in the column', () => {
    buildPaletteWithShelves()
    const told: Array<{ id: string; spot: PanelSpot }> = []
    wireFloats({}, { remember: (id, spot) => told.push({ id, spot }) })

    const props = floatOf('shelf:cat:prop')!
    const assets = floatOf('assets')!
    expect(props).toBeTruthy()
    expect(assets.classList.contains('floating')).toBe(false)

    document.querySelector<HTMLButtonElement>('.pin[data-pin="shelf:cat:prop"]')!.click()
    expect(props.classList.contains('floating')).toBe(true)
    expect(props.parentElement?.id).toBe('floats')
    // The whole group did not come along: it is still in the column.
    expect(assets.classList.contains('floating')).toBe(false)
    expect(assets.parentElement?.classList.contains('palette')).toBe(true)
    // The other shelf is untouched, and the button survived inside its own body.
    expect(floatOf('shelf:buildings')!.classList.contains('floating')).toBe(false)
    expect(props.querySelector('.character[data-kind="tree"]')).toBeTruthy()
    expect(told.at(-1)?.id).toBe('shelf:cat:prop')
    expect(told.at(-1)?.spot.docked).toBe(false)

    // And back in, alone again.
    document.querySelector<HTMLButtonElement>('.pin[data-pin="shelf:cat:prop"]')!.click()
    expect(props.classList.contains('floating')).toBe(false)
    expect(props.closest('.group[data-panel="assets"]')).toBeTruthy()
  })

  it('is wired when a rebuild of the assets adds it, and comes out where it was left', () => {
    buildPaletteWithShelves()
    wireFloats({ 'shelf:group:g1': { docked: false, x: 420, y: 140, w: 300, h: 400 } }, { remember: () => {} })
    expect(floatOf('shelf:group:g1')).toBeNull()

    // The rebuild adds the shelf of the maker's own, after boot.
    const shelves = document.getElementById('characters')!
    const root = document.createElement('div')
    root.className = 'shelf'
    root.dataset.shelf = 'shelf:group:g1'
    root.innerHTML = '<h3 class="palette-heading shelf-head"><span class="shelf-title">My shelf</span></h3><div class="shelf-body characters"></div>'
    shelves.append(root)
    refreshShelfFloats(shelves)

    const own = floatOf('shelf:group:g1')!
    expect(own.classList.contains('floating')).toBe(true)
    expect(own.style.left).toBe('420px')
    expect(floatingIds()).toEqual(['shelf:group:g1'])
  })

  it('is forgotten when its shelf is deleted while floating', () => {
    buildPaletteWithShelves()
    wireFloats({}, { remember: () => {} })
    const props = floatOf('shelf:cat:prop')!
    document.querySelector<HTMLButtonElement>('.pin[data-pin="shelf:cat:prop"]')!.click()
    expect(props.classList.contains('floating')).toBe(true)
    props.remove()
    refreshShelfFloats(document.querySelector('.palette')!)
    expect(floatingIds()).toEqual([])
    expect(floatOf('shelf:cat:prop')).toBeNull()
  })
})

describe('the desk laid out as a whole', () => {
  it('takes every panel out at once, and puts them all back', () => {
    wireFloats({}, { remember: () => {} })
    const paint = floatOf('paint')!
    const tools = floatOf('tools')!

    openAllPanels()
    expect(paint.classList.contains('floating')).toBe(true)
    expect(tools.classList.contains('floating')).toBe(true)
    expect(floatingIds()).toEqual(['paint', 'tools'])

    dockAllPanels()
    expect(paint.classList.contains('floating')).toBe(false)
    expect(tools.classList.contains('floating')).toBe(false)
    expect(paint.parentElement?.classList.contains('palette')).toBe(true)
    expect(floatingIds()).toEqual([])
  })

  // A mosaic of four windows of the same size put a row of five pictures in a
  // window as tall as a wall of grounds. The share each one gets follows what it
  // holds, and no window is laid on top of another to pay for it.
  it('shares the mosaic by what a panel holds, not by how many there are', () => {
    document.body.innerHTML = `
      <section class="body" data-view="scene">
        <aside class="palette">
          <div class="group" data-panel="paint"><h2>Paint</h2><div id="tiles"></div></div>
          <div class="group" data-panel="tools"><h2>Tools</h2><div class="tools"></div></div>
          <div class="group" data-panel="assets"><h2>Assets</h2></div>
          <div class="group" data-panel="portals"><h2>Portals</h2></div>
        </aside>
        <main id="map"></main>
      </section>
    `
    const map = document.getElementById('map')!
    map.getBoundingClientRect = () => ({ left: 0, top: 0, width: 1000, height: 700 }) as DOMRect
    wireFloats({}, { remember: () => {} })
    openAllPanels()

    const spotOf = (id: string): { top: number; left: number; height: number } => {
      const style = floatOf(id)!.style
      return {
        top: Number.parseInt(style.top, 10),
        left: Number.parseInt(style.left, 10),
        height: Number.parseInt(style.height, 10)
      }
    }
    const paint = spotOf('paint')
    const assets = spotOf('assets')
    const tools = spotOf('tools')
    const portals = spotOf('portals')

    expect(tools.height).toBeLessThan(paint.height)
    // Down a column, and never over the window above it.
    expect(assets.left).toBe(paint.left)
    expect(assets.top).toBeGreaterThanOrEqual(paint.top + paint.height)
    expect(portals.left).toBe(tools.left)
    expect(portals.top).toBeGreaterThanOrEqual(tools.top + tools.height)
    // The two columns share the same top, and the map keeps its strip below.
    expect(tools.top).toBe(paint.top)
    expect(paint.top + paint.height + assets.height).toBeLessThanOrEqual(700 - 96)
  })
})
