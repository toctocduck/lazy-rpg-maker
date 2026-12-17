// A menu next to the thing it belongs to, with the commands of that thing.
//
// It replaces the window that used to open instead: right click a character and
// the commands are there, under the pointer, where the person is already
// looking. One menu at a time, and any click that misses it takes it away.

export interface MenuItem {
  label: string
  /** One short line under the label: what the command does. */
  hint?: string
  disabled?: boolean
  /**
   * What the command is, when something outside the menu has to press it without
   * reading its label: a test drives the menu the way a hand does, by the name of
   * the view and not by the words on it.
   */
  action?: string
  run(): void
}

let openNode: HTMLElement | null = null
let listening = false

export function isContextMenuOpen(): boolean {
  return openNode !== null
}

export function closeContextMenu(): void {
  if (openNode) {
    openNode.remove()
    openNode = null
  }
  if (listening) {
    window.removeEventListener('pointerdown', onDown, true)
    window.removeEventListener('resize', closeContextMenu)
    window.removeEventListener('keydown', onKey, true)
    listening = false
  }
}

/** Anything that is not this menu, pressed, puts it away. */
function onDown(event: Event): void {
  if (!openNode) return
  if (event.target instanceof Node && openNode.contains(event.target)) return
  closeContextMenu()
}

function onKey(event: KeyboardEvent): void {
  if (event.key !== 'Escape') return
  // Escape belongs to the menu while it is up: the window below does not also
  // deselect or leave the view.
  event.preventDefault()
  event.stopPropagation()
  closeContextMenu()
}

/**
 * Shows the menu at a point of the window, in the order the commands are given.
 * A point too close to an edge brings the menu back inside: a command nobody
 * can reach is a command that is not there.
 */
export function openContextMenu(
  at: { x: number; y: number },
  items: MenuItem[],
  title?: string
): void {
  closeContextMenu()

  const menu = document.createElement('div')
  menu.className = 'context-menu'
  menu.dataset.menu = 'open'
  menu.setAttribute('role', 'menu')

  if (title) {
    const head = document.createElement('p')
    head.className = 'context-title'
    head.textContent = title
    menu.append(head)
  }

  for (const item of items) {
    const node = document.createElement('button')
    node.className = 'context-item'
    node.type = 'button'
    node.setAttribute('role', 'menuitem')
    if (item.action) node.dataset.action = item.action
    node.textContent = item.label
    if (item.disabled) node.disabled = true
    if (item.hint) {
      const hint = document.createElement('span')
      hint.className = 'context-hint'
      hint.textContent = item.hint
      node.append(hint)
    }
    node.addEventListener('click', () => {
      closeContextMenu()
      item.run()
    })
    menu.append(node)
  }

  menu.style.visibility = 'hidden'
  document.body.append(menu)
  openNode = menu

  // Measured only once it is in the page: a menu is as wide as its longest line.
  const box = menu.getBoundingClientRect()
  const width = window.innerWidth
  const height = window.innerHeight
  const left = Math.max(8, Math.min(at.x, width - box.width - 8))
  const top = Math.max(8, Math.min(at.y, height - box.height - 8))
  menu.style.left = `${Math.round(left)}px`
  menu.style.top = `${Math.round(top)}px`
  menu.style.visibility = 'visible'

  window.addEventListener('pointerdown', onDown, true)
  window.addEventListener('resize', closeContextMenu)
  window.addEventListener('keydown', onKey, true)
  listening = true
}
