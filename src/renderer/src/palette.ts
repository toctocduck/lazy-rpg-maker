// The one box that reaches everything: a scene, a thing to place, a rule, a
// command. Typed at from any view with Ctrl+K, because looking for a shelf in a
// bar of eight views is the slow way round.
//
// The list is built by the caller every time it opens: it is a picture of the
// project as it stands, not a copy that can go stale.

export interface PaletteEntry {
  /** What the line says. */
  label: string
  /** The shelf it sits on, on the right of the line. */
  group: string
  /** What it does, under the label. */
  hint?: string
  run: () => void
}

/** How many lines are shown at once: more than this and nobody reads them. */
const MAX_HITS = 40

let entries: PaletteEntry[] = []
let shown: PaletteEntry[] = []
let active = 0

function el(id: string): HTMLElement {
  const found = document.getElementById(id)
  if (!found) throw new Error(`Missing element: ${id}`)
  return found
}

function matches(entry: PaletteEntry, words: string[]): boolean {
  const hay = `${entry.label} ${entry.group} ${entry.hint ?? ''}`.toLowerCase()
  return words.every((word) => hay.includes(word))
}

function render(): void {
  const list = el('palette-list')
  list.replaceChildren()
  const empty = el('palette-empty')
  empty.classList.toggle('hidden', shown.length > 0)

  shown.forEach((entry, index) => {
    const row = document.createElement('button')
    row.type = 'button'
    row.className = `palette-item${index === active ? ' active' : ''}`
    row.dataset.index = String(index)
    row.setAttribute('role', 'option')
    row.setAttribute('aria-selected', index === active ? 'true' : 'false')

    const who = document.createElement('span')
    who.className = 'who'
    who.textContent = entry.label
    if (entry.hint) {
      const hint = document.createElement('span')
      hint.className = 'where'
      hint.textContent = entry.hint
      who.append(hint)
    }

    const group = document.createElement('span')
    group.className = 'shelf'
    group.textContent = entry.group

    row.append(who, group)
    row.addEventListener('click', () => runAt(index))
    list.append(row)
  })

  const current = list.querySelector('.palette-item.active')
  current?.scrollIntoView({ block: 'nearest' })
}

function runAt(index: number): void {
  const entry = shown[index]
  if (!entry) return
  closePalette()
  entry.run()
}

function filter(): void {
  const box = el('palette-input') as HTMLInputElement
  const words = box.value.trim().toLowerCase().split(/\s+/).filter(Boolean)
  shown = entries.filter((entry) => matches(entry, words)).slice(0, MAX_HITS)
  active = 0
  render()
}

function onKey(event: KeyboardEvent): void {
  if (event.key === 'ArrowDown') {
    event.preventDefault()
    active = Math.min(active + 1, Math.max(0, shown.length - 1))
    render()
    return
  }
  if (event.key === 'ArrowUp') {
    event.preventDefault()
    active = Math.max(0, active - 1)
    render()
    return
  }
  if (event.key === 'Enter') {
    event.preventDefault()
    runAt(active)
    return
  }
  if (event.key === 'Escape') {
    event.preventDefault()
    event.stopPropagation()
    closePalette()
  }
}

export function openPalette(list: PaletteEntry[]): void {
  entries = list
  shown = entries.slice(0, MAX_HITS)
  active = 0
  const box = el('palette-input') as HTMLInputElement
  box.value = ''
  el('palette-overlay').classList.remove('hidden')
  render()
  box.focus()
}

export function closePalette(): void {
  el('palette-overlay').classList.add('hidden')
  const box = el('palette-input') as HTMLInputElement
  if (document.activeElement === box) box.blur()
}

export function isPaletteOpen(): boolean {
  return !el('palette-overlay').classList.contains('hidden')
}

/** Wires the box once, at boot. */
export function wirePalette(): void {
  const box = el('palette-input')
  box.addEventListener('input', filter)
  box.addEventListener('keydown', onKey)
  // A click on the dark around the box puts it away, the way every other
  // window of the program does.
  el('palette-overlay').addEventListener('click', (event) => {
    if (event.target === event.currentTarget) closePalette()
  })
}
