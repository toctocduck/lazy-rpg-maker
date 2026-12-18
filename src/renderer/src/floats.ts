// The panels of the palette, taken out of the column and put where the maker
// wants them.
//
// A column has one width, and the ground, the people and the doors do not want
// the same one: the way a drawing program answers this is to let a panel be a
// window of its own, dragged by its title and remembered where it was left. What
// is taken out can always be put back, and nothing is hidden: a panel is either
// in the column or in front of the map.
//
// The spots live in the preferences, not in the project: where a person keeps
// their tools is not a fact about the game they are making.

import { DEFAULT_PANEL, MAX_PANEL, MIN_PANEL, type PanelSpot } from '../../shared/prefs'
import { t } from '../../shared/i18n'

interface FloatEntry {
  id: string
  /** The `.group` of the palette, or the `.shelf` inside one, this panel is. */
  group: HTMLElement
  /** The header, which is the handle. */
  head: HTMLElement
  /** Where the panel goes back to: the column, and the place in it. */
  home: { parent: Element; next: ChildNode | null }
  spot: PanelSpot
  pin: HTMLButtonElement
  grip: HTMLElement | null
  body: HTMLElement | null
  /** True when wrapBody made the scrolling wrapper; a shelf already has one. */
  ownsBody: boolean
}

export interface FloatHandlers {
  /** Writes a spot into the preferences: the caller decides how to save it. */
  remember(id: string, spot: PanelSpot): void
}

let entries: FloatEntry[] = []
let layer: HTMLElement | null = null
let handlers: FloatHandlers = { remember: () => {} }
/** The spots read at boot: a shelf built later still finds where it was left. */
let bootSpots: Record<string, PanelSpot> = {}
/** The elements already wired, so a rebuild wires a shelf only once. */
const wired = new Set<HTMLElement>()

/** A panel taken out lands here the first time: at the right of the map, clear of
 *  the card. One row of five pictures is not a column of grounds, so the tools ask
 *  for a window as short as they are, and the shelves for one a list fits in. */
function freshSpot(id: string): PanelSpot {
  return {
    docked: false,
    x: Math.max(12, window.innerWidth - 380),
    y: 96,
    w: 320,
    // The tools are five pictures to a row and two rows of them: the panel opens
    // as tall as that, and the maker resizes it like any other.
    h: id === 'tools' ? MIN_PANEL.h + 38 : 460
  }
}

function clamp(value: number, low: number, high: number): number {
  return Math.round(Math.min(high, Math.max(low, value)))
}

/**
 * Puts the panel where its spot says, and never half out of the window. A panel
 * dragged past the edge on a wide screen would arrive missing on a narrow one, and
 * a window whose handle has gone is a window lost: the whole of it stays in reach.
 */
function place(entry: FloatEntry): void {
  const w = clamp(entry.spot.w, MIN_PANEL.w, Math.min(MAX_PANEL.w, Math.max(MIN_PANEL.w, window.innerWidth - 24)))
  const h = clamp(entry.spot.h, MIN_PANEL.h, Math.min(MAX_PANEL.h, Math.max(MIN_PANEL.h, window.innerHeight - 24)))
  const x = clamp(entry.spot.x, 0, Math.max(0, window.innerWidth - w))
  const y = clamp(entry.spot.y, 0, Math.max(0, window.innerHeight - h))
  entry.spot = { ...entry.spot, x, y, w, h }
  const style = entry.group.style
  style.left = `${x}px`
  style.top = `${y}px`
  style.width = `${w}px`
  style.height = `${h}px`
}

/** The title of the pin says what the next press does, which is the whole manual. */
function sayPin(entry: FloatEntry): void {
  const floating = entry.group.classList.contains('floating')
  entry.pin.textContent = floating ? '⌂' : '⇱'
  entry.pin.classList.toggle('on', floating)
  entry.pin.title = floating
    ? t('Put this panel back in the column')
    : t('Take this panel out, and drag it where you want it')
  entry.pin.setAttribute('aria-label', entry.pin.title)
}

/**
 * The content of a floating panel scrolls on its own, under a header that stays
 * put: without the wrapper the header scrolls away with the list, and a window
 * whose handle has gone is a window that cannot be moved.
 */
function wrapBody(entry: FloatEntry): void {
  // A shelf already scrolls in its own body; a group gets one made around its.
  const existing = entry.group.querySelector<HTMLElement>(':scope > .shelf-body')
  if (existing) {
    entry.body = existing
    entry.ownsBody = false
    return
  }
  const body = document.createElement('div')
  body.className = 'group-body'
  for (const child of [...entry.group.children]) {
    if (child === entry.head) continue
    body.append(child)
  }
  entry.group.append(body)
  entry.body = body
  entry.ownsBody = true
}

function unwrapBody(entry: FloatEntry): void {
  if (!entry.body || !entry.ownsBody) {
    entry.body = null
    return
  }
  for (const child of [...entry.body.children]) entry.group.append(child)
  entry.body.remove()
  entry.body = null
}

function detach(entry: FloatEntry): void {
  if (!layer || entry.group.classList.contains('floating')) return
  entry.home = { parent: entry.group.parentElement!, next: entry.group.nextSibling }
  layer.append(entry.group)
  entry.group.classList.add('floating')
  // The first time out, the spot is the one the window suggests; after that it is
  // where the maker left it, and a panel that keeps coming back elsewhere is a
  // panel somebody has to move twice.
  if (entry.spot.docked) entry.spot = freshSpot(entry.id)
  place(entry)
  wrapBody(entry)
  if (!entry.grip) {
    entry.grip = document.createElement('div')
    entry.grip.className = 'float-grip'
    entry.grip.title = t('Drag the corner to resize this panel')
    entry.grip.dataset.grip = entry.id
    wireResize(entry, entry.grip)
  }
  entry.group.append(entry.grip)
  sayPin(entry)
}

function dock(entry: FloatEntry): void {
  if (!entry.group.classList.contains('floating')) return
  unwrapBody(entry)
  entry.grip?.remove()
  entry.group.classList.remove('floating')
  entry.group.removeAttribute('style')
  const { parent, next } = entry.home
  if (next && next.parentNode === parent) parent.insertBefore(entry.group, next)
  else parent.append(entry.group)
  entry.spot = { ...entry.spot, docked: true }
  sayPin(entry)
}

/** Dragging the header: the panel follows the hand, a pixel for a pixel. */
function wireDrag(entry: FloatEntry): void {
  entry.head.addEventListener('pointerdown', (event) => {
    if (!entry.group.classList.contains('floating')) return
    // A button in the header is pressed, not dragged.
    if ((event.target as HTMLElement).closest('button, input, select')) return
    event.preventDefault()
    try {
      entry.head.setPointerCapture(event.pointerId)
    } catch {
      /* a synthetic event in a test may carry no pointer */
    }
    const grab = { x: event.clientX - entry.spot.x, y: event.clientY - entry.spot.y }
    const move = (one: PointerEvent): void => {
      entry.spot = { ...entry.spot, x: one.clientX - grab.x, y: one.clientY - grab.y }
      place(entry)
    }
    const up = (): void => {
      entry.head.removeEventListener('pointermove', move)
      entry.head.removeEventListener('pointerup', up)
      entry.head.removeEventListener('pointercancel', up)
      delete entry.group.dataset.dragging
      handlers.remember(entry.id, entry.spot)
    }
    entry.group.dataset.dragging = 'true'
    entry.head.addEventListener('pointermove', move)
    entry.head.addEventListener('pointerup', up)
    entry.head.addEventListener('pointercancel', up)
  })
  // The other way to be rid of a floating panel: the same one a title bar of a
  // window has had for forty years. A double press on a button in the header is
  // that button pressed twice, and is left alone.
  entry.head.addEventListener('dblclick', (event) => {
    if (!entry.group.classList.contains('floating')) return
    if ((event.target as HTMLElement).closest('button, input, select')) return
    dock(entry)
    handlers.remember(entry.id, entry.spot)
  })
}

/** Dragging the corner. The two ends are the smallest and the largest a panel can be. */
function wireResize(entry: FloatEntry, grip: HTMLElement): void {
  grip.addEventListener('pointerdown', (event) => {
    event.preventDefault()
    event.stopPropagation()
    try {
      grip.setPointerCapture(event.pointerId)
    } catch {
      /* a synthetic event in a test may carry no pointer */
    }
    const corner = { x: event.clientX, y: event.clientY, w: entry.spot.w, h: entry.spot.h }
    const move = (one: PointerEvent): void => {
      entry.spot = {
        ...entry.spot,
        w: corner.w + (one.clientX - corner.x),
        h: corner.h + (one.clientY - corner.y)
      }
      place(entry)
    }
    const up = (): void => {
      grip.removeEventListener('pointermove', move)
      grip.removeEventListener('pointerup', up)
      grip.removeEventListener('pointercancel', up)
      handlers.remember(entry.id, entry.spot)
    }
    grip.addEventListener('pointermove', move)
    grip.addEventListener('pointerup', up)
    grip.addEventListener('pointercancel', up)
  })
}

/**
 * Wires the panels once, at boot, and puts up the ones the preferences say were
 * taken out. Called with the spots of the person using the program, so reopening
 * the workshop finds the desk as it was left.
 */
/**
 * Wires one panel — a whole group of the column, or a single shelf inside one —
 * with its pin, its drag and the spot it is remembered at.
 */
function wireEntry(el: HTMLElement, id: string, head: HTMLElement, spot: PanelSpot): void {
  const pin = document.createElement('button')
  pin.type = 'button'
  pin.className = 'pin'
  pin.dataset.pin = id
  head.append(pin)

  const entry: FloatEntry = {
    id,
    group: el,
    head,
    home: { parent: el.parentElement!, next: el.nextSibling },
    spot,
    pin,
    grip: null,
    body: null,
    ownsBody: false
  }
  entries.push(entry)
  wired.add(el)
  sayPin(entry)
  wireDrag(entry)
  pin.addEventListener('click', () => {
    if (entry.group.classList.contains('floating')) dock(entry)
    else detach(entry)
    handlers.remember(entry.id, entry.spot)
  })
  if (spot.docked === false) detach(entry)
}

/**
 * Wires the shelves of the palette that are not wired yet — the ones a rebuild of
 * the asset list just made — and drops the entries of the shelves that are gone.
 * Called by the palette after every rebuild, so a shelf taken out stays out even
 * while its contents are redrawn.
 */
export function refreshShelfFloats(root: HTMLElement): void {
  for (const shelf of [...root.querySelectorAll<HTMLElement>('[data-shelf]')]) {
    if (wired.has(shelf)) continue
    const id = shelf.dataset.shelf ?? ''
    const head = shelf.querySelector<HTMLElement>(':scope > .shelf-head')
    if (!id || !head) continue
    wireEntry(shelf, id, head, bootSpots[id] ?? { docked: true, x: 0, y: 0, w: 320, h: 460 })
  }
  // A shelf whose element left the page is a shelf the maker deleted: its entry
  // goes with it, and a spot left behind is read by nobody.
  entries = entries.filter((entry) => document.contains(entry.group))
}

/** Removes a floating shelf for good: called when its shelf is deleted. */
export function forgetFloat(el: HTMLElement): void {
  el.remove()
  entries = entries.filter((entry) => entry.group !== el)
  wired.delete(el)
}

export function wireFloats(spots: Record<string, PanelSpot>, told: FloatHandlers): void {
  handlers = told
  bootSpots = spots
  const body = document.querySelector<HTMLElement>('.body[data-view="scene"]')
  const palette = body?.querySelector<HTMLElement>('.palette')
  if (!body || !palette) return

  layer = document.createElement('div')
  layer.id = 'floats'
  layer.className = 'floats'
  body.append(layer)

  entries = []
  for (const group of [...palette.querySelectorAll<HTMLElement>('.group[data-panel]')]) {
    const id = group.dataset.panel ?? ''
    if (!id) continue
    // The header of a group that never had one gets one now: the pin has to sit
    // somewhere, and a heading with a button beside it is all a handle is.
    let head = group.querySelector<HTMLElement>(':scope > .group-head')
    if (!head) {
      head = document.createElement('div')
      head.className = 'group-head'
      const title = group.querySelector('h2')
      if (title) {
        group.insertBefore(head, title)
        head.append(title)
      } else {
        group.prepend(head)
      }
    }
    wireEntry(group, id, head, spots[id] ?? { docked: true, x: 0, y: 0, w: 320, h: 460 })
  }
  refreshShelfFloats(palette)

  // A window that changes size is a window whose panels may have to move in: the
  // ones that would fall outside are pulled back, and nothing else is touched.
  window.addEventListener('resize', () => {
    for (const entry of entries) {
      if (entry.group.classList.contains('floating')) place(entry)
    }
  })
}

/**
 * Takes every panel of the column out at once: the layout of the desk, not a pin.
 * They land as a mosaic over the map — two columns, filled down one and then the
 * other — instead of all on the same spot, which would hide all but one. A strip
 * of the map is left at the bottom, so the desk still shows what it edits.
 *
 * A column shares its height by what its panels hold, not by how many they are:
 * a row of five pictures and a wall of grounds do not want the same window, and
 * an even share would leave a hand's width of nothing under the pictures.
 */
export function openAllPanels(): void {
  const out = entries.filter((entry) => entry.group.dataset.panel && !entry.group.classList.contains('floating'))
  for (const entry of out) detach(entry)
  if (!out.length) return
  const stage = document.getElementById('map') ?? document.querySelector<HTMLElement>('.stage')
  const box = stage?.getBoundingClientRect() ?? { left: 0, top: 0, width: window.innerWidth, height: window.innerHeight }
  // The bar with the scene's name lies over the map: the mosaic starts under it,
  // so the four windows do not bury the scene they are painting.
  const bar = document.querySelector('.place-bar')?.getBoundingClientRect().bottom
  const top = Math.max(box.top, Math.round(bar ?? box.top))
  const gap = 14
  // A strip of the map stays uncovered at the bottom: the desk still shows the
  // thing it edits.
  const kept = 96
  const cols = box.width > 760 ? 2 : 1
  const w = Math.round(Math.min(MAX_PANEL.w, 400, (box.width - gap * (cols + 1)) / cols))
  const room = box.top + box.height - top
  const left = Math.round(box.left + Math.max(gap, (box.width - (cols * w + (cols - 1) * gap)) / 2))
  const columns: FloatEntry[][] = Array.from({ length: cols }, () => [])
  out.forEach((entry, index) => columns[index % cols].push(entry))
  columns.forEach((column, c) => {
    if (!column.length) return
    // How tall a panel wants to be, the row of tools being the one that says so.
    const want = (entry: FloatEntry): number => (entry.id === 'tools' ? 0.38 : 1)
    const wanted = column.reduce((sum, entry) => sum + want(entry), 0)
    const available = room - kept - gap * (column.length + 1)
    const total = Math.min(DEFAULT_PANEL.h * column.length, Math.max(0, available))
    let y = Math.round(top + gap)
    let used = 0
    column.forEach((entry, index) => {
      // The last one takes what is left, so a column ends on the same line
      // whatever the rounding did on the way down.
      const h =
        index === column.length - 1
          ? Math.max(MIN_PANEL.h, total - used)
          : Math.max(MIN_PANEL.h, Math.round((total * want(entry)) / wanted))
      entry.spot = { docked: false, x: left + c * (w + gap), y, w, h }
      place(entry)
      y += h + gap
      used += h
    })
  })
}

/** Puts every panel back in the column, the shelves included: a clean desk. */
export function dockAllPanels(): void {
  for (const entry of entries) {
    if (entry.group.classList.contains('floating')) dock(entry)
  }
}

/** The panel that is out, by id, for the tests and for the commands of the palette. */
export function floatOf(id: string): HTMLElement | null {
  return entries.find((entry) => entry.id === id)?.group ?? null
}

/** The ids of the panels taken out of the column, in the order they were wired. */
export function floatingIds(): string[] {
  return entries.filter((entry) => entry.group.classList.contains('floating')).map((one) => one.id)
}
