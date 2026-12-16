// Controllers, without caring which one is plugged in.
//
// The Gamepad API hands over axes and buttons; this turns them into the same
// four directions and the same single action the keyboard produces, so the
// engine never learns where the input came from.
//
// The same class is used by the editor's Play mode and by the exported game, so
// a controller behaves identically in both.

import type { Input } from './game'

/** Just the part of a Gamepad we read: easy to fake in a test. */
export interface PadLike {
  readonly axes: ReadonlyArray<number>
  readonly buttons: ReadonlyArray<{ pressed: boolean }>
}

export interface PadReading {
  up: boolean
  down: boolean
  left: boolean
  right: boolean
  talk: boolean
  /** Y, or Select: the bag. A second face button, because one is not enough. */
  bag: boolean
  /** Start: the menu of the game, the way a handheld opened it. */
  menu: boolean
  /** B: go back, or shut the window that is open. */
  back: boolean
}

/** How far a stick has to move before it counts: thumbsticks wobble. */
export const DEAD_ZONE = 0.4

// Standard gamepad layout. Only the handful we use.
const BUTTON_A = 0
const BUTTON_B = 1
const BUTTON_Y = 3
const BUTTON_SELECT = 8
const BUTTON_START = 9
const DPAD_UP = 12
const DPAD_DOWN = 13
const DPAD_LEFT = 14
const DPAD_RIGHT = 15

const IDLE: PadReading = {
  up: false,
  down: false,
  left: false,
  right: false,
  talk: false,
  bag: false,
  menu: false,
  back: false
}

/** What one controller is asking for, this instant. */
export function readPad(pad: PadLike | null | undefined): PadReading {
  if (!pad) return IDLE
  const pressed = (index: number): boolean => pad.buttons[index]?.pressed === true
  const axisX = pad.axes[0] ?? 0
  const axisY = pad.axes[1] ?? 0

  return {
    up: pressed(DPAD_UP) || axisY < -DEAD_ZONE,
    down: pressed(DPAD_DOWN) || axisY > DEAD_ZONE,
    left: pressed(DPAD_LEFT) || axisX < -DEAD_ZONE,
    right: pressed(DPAD_RIGHT) || axisX > DEAD_ZONE,
    talk: pressed(BUTTON_A),
    bag: pressed(BUTTON_Y) || pressed(BUTTON_SELECT),
    menu: pressed(BUTTON_START),
    back: pressed(BUTTON_B)
  }
}

/** The pads the browser knows about. Empty when there is no browser to ask. */
function browserPads(): ReadonlyArray<PadLike | null> {
  if (typeof navigator === 'undefined') return []
  const reader = navigator.getGamepads
  if (typeof reader !== 'function') return []
  return Array.from(reader.call(navigator))
}

/**
 * Keyboard and controller, merged into one answer.
 *
 * Directions are held states, so keys and stick simply add up. Talking is an
 * edge: holding A must not skip through a conversation line by line.
 */
export class Controller {
  private readonly keys: Input = { up: false, down: false, left: false, right: false }
  private padTalkHeld = false
  private padBagHeld = false
  private padMenuHeld = false
  private padBackHeld = false

  constructor(private readonly pads: () => ReadonlyArray<PadLike | null> = browserPads) {}

  /** Feeds a keyboard event. Returns true when the key was one we use. */
  key(code: string, down: boolean): boolean {
    switch (code) {
      case 'ArrowUp':
      case 'KeyW':
        this.keys.up = down
        return true
      case 'ArrowDown':
      case 'KeyS':
        this.keys.down = down
        return true
      case 'ArrowLeft':
      case 'KeyA':
        this.keys.left = down
        return true
      case 'ArrowRight':
      case 'KeyD':
        this.keys.right = down
        return true
      default:
        return false
    }
  }

  /** What to hand to advance() this frame, and whether talk was just pressed. */
  sample(): { input: Input; talk: boolean; bag: boolean; menu: boolean; back: boolean } {
    const pad = readPad(this.firstPad())
    const talk = pad.talk && !this.padTalkHeld
    this.padTalkHeld = pad.talk
    const bag = pad.bag && !this.padBagHeld
    this.padBagHeld = pad.bag
    const menu = pad.menu && !this.padMenuHeld
    this.padMenuHeld = pad.menu
    const back = pad.back && !this.padBackHeld
    this.padBackHeld = pad.back
    return {
      bag,
      menu,
      back,
      input: {
        up: this.keys.up || pad.up,
        down: this.keys.down || pad.down,
        left: this.keys.left || pad.left,
        right: this.keys.right || pad.right
      },
      talk
    }
  }

  /** True when a controller is plugged in: the UI can say so. */
  get connected(): boolean {
    return this.firstPad() !== null
  }

  reset(): void {
    this.keys.up = false
    this.keys.down = false
    this.keys.left = false
    this.keys.right = false
    this.padTalkHeld = false
    this.padBagHeld = false
    this.padMenuHeld = false
    this.padBackHeld = false
  }

  private firstPad(): PadLike | null {
    for (const pad of this.pads()) {
      if (pad) return pad
    }
    return null
  }
}
