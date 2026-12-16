// The pad on the glass: four directions, A and B, and the menu.
//
// A tablet has no arrow keys and no controller, so the game was unplayable with
// a finger. This draws the buttons over the picture and turns each one into the
// key press the keyboard would have made, which means the engine, the menus, the
// pause screen and the maker of heroes all work without knowing this exists.
//
// The same file is used by Play inside the editor and by the exported game, so
// the two cannot drift apart.

export type PadAction = 'up' | 'down' | 'left' | 'right' | 'a' | 'b' | 'menu'

export interface OnScreenPad {
  readonly element: HTMLElement
  readonly shown: boolean
  show(): void
  hide(): void
  /** The room the pad wants at the bottom of the window, in pixels. */
  reserve(): number
}

interface KeyPress {
  code: string
  key: string
}

/** What each button sends: the same keys the keyboard sends. */
const PRESS: Record<PadAction, KeyPress> = {
  up: { code: 'ArrowUp', key: 'ArrowUp' },
  down: { code: 'ArrowDown', key: 'ArrowDown' },
  left: { code: 'ArrowLeft', key: 'ArrowLeft' },
  right: { code: 'ArrowRight', key: 'ArrowRight' },
  a: { code: 'Enter', key: 'Enter' },
  b: { code: 'KeyI', key: 'i' },
  menu: { code: 'KeyM', key: 'm' }
}

const TRIANGLE = {
  up: 'M12 5.5l6.5 8h-13z',
  down: 'M12 18.5l6.5-8h-13z',
  left: 'M5.5 12l8-6.5v13z',
  right: 'M18.5 12l-8 6.5v-13z'
} as const

const ICON: Record<PadAction, string> = {
  up: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${TRIANGLE.up}"/></svg>`,
  down: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${TRIANGLE.down}"/></svg>`,
  left: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${TRIANGLE.left}"/></svg>`,
  right: `<svg viewBox="0 0 24 24" aria-hidden="true"><path d="${TRIANGLE.right}"/></svg>`,
  a: 'A',
  b: 'B',
  menu: '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 7h14M5 12h14M5 17h14" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"/></svg>'
}

const LABEL: Record<PadAction, string> = {
  up: 'Up',
  down: 'Down',
  left: 'Left',
  right: 'Right',
  a: 'A: talk and choose',
  b: 'B: the bag',
  menu: 'Menu'
}

/**
 * True when the main way of pointing is a finger. A laptop with a touch screen
 * answers yes as well, which is right: the pad does no harm there and the
 * keyboard keeps working.
 */
export function touchOnly(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false
  return window.matchMedia('(any-pointer: coarse)').matches
}

/**
 * True when the main way of pointing is a finger, which is what tells a tablet
 * from a monitor of the same size: a laptop with a touch screen answers no,
 * because its pointer is the trackpad.
 */
export function fingerFirst(): boolean {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') return false
  return window.matchMedia('(pointer: coarse)').matches
}

const STYLE = `
#lazy-pad {
  position: fixed;
  inset: 0;
  z-index: 60;
  pointer-events: none;
  touch-action: none;
  user-select: none;
  -webkit-user-select: none;
  -webkit-tap-highlight-color: transparent;
}
#lazy-pad.hidden { display: none; }
#lazy-pad .lazy-pad-side {
  position: absolute;
  bottom: calc(14px + env(safe-area-inset-bottom, 0px));
  display: grid;
  gap: 8px;
  --pad-button: clamp(44px, 8.5vmin, 58px);
}
#lazy-pad .lazy-pad-dpad {
  left: calc(14px + env(safe-area-inset-left, 0px));
  grid-template-columns: repeat(3, var(--pad-button));
  grid-template-rows: repeat(2, var(--pad-button));
  grid-template-areas: ". up ." "left down right";
}
#lazy-pad .lazy-pad-actions {
  right: calc(14px + env(safe-area-inset-right, 0px));
  grid-template-columns: repeat(2, var(--pad-button));
  grid-template-rows: var(--pad-button) var(--pad-button);
  justify-items: end;
  align-items: end;
}
#lazy-pad button {
  pointer-events: auto;
  box-sizing: border-box;
  width: 100%;
  height: 100%;
  margin: 0;
  padding: 0;
  display: grid;
  place-items: center;
  border: 2px solid rgba(255, 255, 255, 0.32);
  border-radius: 16px;
  background: rgba(15, 17, 22, 0.46);
  color: rgba(255, 255, 255, 0.94);
  font: 600 17px/1 system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
  box-shadow: 0 2px 10px rgba(0, 0, 0, 0.28);
  -webkit-backdrop-filter: blur(4px);
  backdrop-filter: blur(4px);
  touch-action: none;
  cursor: pointer;
}
#lazy-pad button svg {
  width: 52%;
  height: 52%;
  fill: currentColor;
  display: block;
}
#lazy-pad button.pressed {
  background: rgba(126, 200, 160, 0.62);
  border-color: #d9f2e5;
  color: #0f1116;
}
#lazy-pad [data-pad='up'] { grid-area: up; }
#lazy-pad [data-pad='down'] { grid-area: down; }
#lazy-pad [data-pad='left'] { grid-area: left; }
#lazy-pad [data-pad='right'] { grid-area: right; }
#lazy-pad [data-pad='menu'] {
  grid-row: 1;
  grid-column: 1;
  width: calc(var(--pad-button) * 0.78);
  height: calc(var(--pad-button) * 0.78);
  align-self: start;
  border-radius: 12px;
}
#lazy-pad [data-pad='b'] { grid-row: 2; grid-column: 1; border-radius: 50%; }
#lazy-pad [data-pad='a'] { grid-row: 2; grid-column: 2; border-radius: 50%; }
`

function ensureStyle(doc: Document): void {
  if (doc.getElementById('lazy-pad-style')) return
  const style = doc.createElement('style')
  style.id = 'lazy-pad-style'
  style.textContent = STYLE
  const head = doc.head ?? doc.body ?? doc.documentElement
  head.append(style)
}

/** One key press, as the keyboard would have made it. */
function send(doc: Document, press: KeyPress, down: boolean): void {
  const view = doc.defaultView
  const target = view ?? undefined
  if (!target) return
  const event = new target.KeyboardEvent(down ? 'keydown' : 'keyup', {
    code: press.code,
    key: press.key,
    bubbles: true,
    cancelable: true
  })
  target.dispatchEvent(event)
}

/**
 * Builds the pad. It starts hidden: the caller decides when to show it, so the
 * editor can keep it for Play and the exported game for a finger.
 */
export function createOnScreenPad(options: { host?: HTMLElement } = {}): OnScreenPad {
  const doc = options.host?.ownerDocument ?? document
  ensureStyle(doc)

  const root = doc.createElement('div')
  root.id = 'lazy-pad'
  root.className = 'hidden'
  root.setAttribute('role', 'group')
  root.setAttribute('aria-label', 'On-screen controls')

  const pad = doc.createElement('div')
  pad.className = 'lazy-pad-side lazy-pad-dpad'
  const actions = doc.createElement('div')
  actions.className = 'lazy-pad-side lazy-pad-actions'

  /** The buttons held down, so that hiding the pad never leaves a key stuck. */
  const held = new Set<PadAction>()

  const release = (action: PadAction, button: HTMLButtonElement): void => {
    if (!held.delete(action)) return
    button.classList.remove('pressed')
    send(doc, PRESS[action], false)
  }

  const build = (parent: HTMLElement, action: PadAction): HTMLButtonElement => {
    const button = doc.createElement('button')
    button.type = 'button'
    button.dataset.pad = action
    button.setAttribute('tabindex', '-1')
    button.setAttribute('aria-label', LABEL[action])
    button.innerHTML = ICON[action]

    button.addEventListener('pointerdown', (event) => {
      event.preventDefault()
      try {
        button.setPointerCapture((event as PointerEvent).pointerId)
      } catch {
        /* a synthetic event in a test carries no pointer id */
      }
      if (held.has(action)) return
      held.add(action)
      button.classList.add('pressed')
      send(doc, PRESS[action], true)
    })
    const up = (event: Event): void => {
      event.preventDefault()
      release(action, button)
    }
    button.addEventListener('pointerup', up)
    button.addEventListener('pointercancel', up)
    button.addEventListener('pointerleave', up)
    button.addEventListener('contextmenu', (event) => event.preventDefault())
    parent.append(button)
    return button
  }

  for (const action of ['up', 'down', 'left', 'right'] as const) build(pad, action)
  build(actions, 'menu')
  build(actions, 'b')
  build(actions, 'a')
  root.append(pad, actions)

  const host = options.host ?? doc.body ?? doc.documentElement
  host.append(root)

  const api: OnScreenPad = {
    element: root,
    get shown() {
      return !root.classList.contains('hidden')
    },
    show() {
      root.classList.remove('hidden')
    },
    hide() {
      for (const action of [...held]) {
        const button = root.querySelector<HTMLButtonElement>(`[data-pad='${action}']`)
        if (button) release(action, button)
      }
      root.classList.add('hidden')
    },
    reserve() {
      if (root.classList.contains('hidden')) return 0
      const side = pad.getBoundingClientRect().height
      return side > 0 ? Math.round(side + 28) : 0
    }
  }
  return api
}
