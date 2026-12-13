// A small moving picture of a fight, one per mechanic.
//
// The panel of the rules window says what a mechanic is; this says what it looks
// like while it plays, which is the part a sentence cannot carry. Every picture
// is drawn in the four greens of a handheld screen, at a fixed size, one pixel
// at a time: no image file, no asset to keep in step with the catalogue.

import type { CombatKind } from '../../shared/doc'

/** The four inks of the little screens, the ones this maker draws with. */
const INK = '#0f380f'
const DEEP = '#306230'
const MID = '#8bac0f'
const LIGHT = '#9bbc0f'

const WIDTH = 112
const HEIGHT = 64

type Ctx = CanvasRenderingContext2D
type Frame = (ctx: Ctx, time: number) => void

function box(ctx: Ctx, x: number, y: number, w: number, h: number, colour: string): void {
  ctx.fillStyle = colour
  ctx.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h))
}

/** A blob with two eyes: a creature, or a person, at this size it is the same. */
function blob(
  ctx: Ctx,
  x: number,
  y: number,
  w: number,
  h: number,
  look: number = 0,
  body: string = DEEP
): void {
  box(ctx, x + 2, y, w - 4, h, body)
  box(ctx, x, y + 3, w, h - 6, body)
  box(ctx, x + 4, y + 3, 2, 2, LIGHT)
  box(ctx, x + w - 6 + look, y + 3, 2, 2, LIGHT)
}

function bar(ctx: Ctx, x: number, y: number, w: number, h: number): void {
  box(ctx, x, y, w, h, INK)
  box(ctx, x + 1, y + 1, w - 2, h - 2, DEEP)
}

const SCENES: Record<CombatKind, Frame> = {
  // Nothing to fight: the hero walks, the screen is a meadow.
  none: (ctx, time) => {
    for (let x = 0; x < WIDTH; x += 8) box(ctx, x, HEIGHT - 6, 4, 1, MID)
    const step = Math.floor(time / 0.4) % 2
    blob(ctx, 44, 26 + step, 12, 16)
    box(ctx, 40, 42, 6, 3, DEEP)
    box(ctx, 54, 42, 6, 3, DEEP)
  },

  // Two creatures, four moves, and a bar that decides how much is left.
  'turn-types': (ctx, time) => {
    const bob = Math.sin(time * 2) > 0 ? 0 : 1
    blob(ctx, 14, 18 + bob, 18, 22)
    blob(ctx, 80, 16 - bob, 20, 24, 1, MID)
    bar(ctx, 8, 8, 24, 5)
    bar(ctx, 80, 6, 24, 5)
    box(ctx, 9, 9, 12 + Math.round(6 * Math.sin(time)), 3, LIGHT)
    box(ctx, 81, 7, 18, 3, LIGHT)
    // The menu: four moves, the first one with the cursor on it.
    box(ctx, 4, 46, 104, 14, INK)
    box(ctx, 6, 48, 100, 10, DEEP)
    for (let i = 0; i < 4; i++) box(ctx, 10 + i * 24, 51, 18, 4, MID)
    const blink = Math.floor(time * 2) % 2 === 0
    if (blink) box(ctx, 6, 51, 3, 4, LIGHT)
  },

  // On the map: a sword, a shield, and two items waiting on two keys.
  'action-items': (ctx, time) => {
    for (let x = 0; x < WIDTH; x += 16) box(ctx, x, 34, 8, 1, MID)
    blob(ctx, 30, 24, 12, 16)
    box(ctx, 42, 28, 10, 1, LIGHT) // the sword, out to the right
    const foe = 78 - (Math.floor(time * 2) % 12)
    blob(ctx, foe, 26, 12, 14, 1, MID)
    box(ctx, 26, 22, 8, 3, LIGHT) // the shield, over the hero
    box(ctx, 4, 50, 20, 10, INK)
    box(ctx, 6, 52, 16, 6, DEEP)
    box(ctx, 10, 54, 8, 2, LIGHT)
    box(ctx, 88, 50, 20, 10, INK)
    box(ctx, 90, 52, 16, 6, DEEP)
    box(ctx, 96, 54, 4, 2, MID)
  },

  // No enemy: a clock, a bar of stamina, and a day that ends.
  'time-energy': (ctx, time) => {
    // A clock, with a hand that goes round.
    const cx = 30
    const cy = 28
    for (let a = 0; a < 360; a += 6) {
      const r = 20
      const x = cx + Math.cos((a * Math.PI) / 180) * r
      const y = cy + Math.sin((a * Math.PI) / 180) * r
      box(ctx, x, y, 1, 1, DEEP)
    }
    const hand = (time % 6) / 6
    for (let i = 0; i < 15; i++) {
      const x = cx + Math.cos(hand * Math.PI * 2) * i
      const y = cy + Math.sin(hand * Math.PI * 2) * i
      box(ctx, x - 1, y - 1, 2, 2, INK)
    }
    box(ctx, cx - 1, cy - 1, 3, 3, INK)
    // Stamina going down, and coming back when it is empty.
    const spent = (time % 5) / 5
    box(ctx, 66, 16, 40, 6, INK)
    box(ctx, 67, 17, 38, 4, DEEP)
    box(ctx, 67, 17, 38 - Math.round(38 * spent), 4, MID)
  },

  // Nine slots: the row decides who strikes, two elements side by side combine.
  'grid-3x3': (ctx, time) => {
    const cell = 16
    const left = 34
    const top = 12
    for (let r = 0; r < 3; r++) {
      for (let c = 0; c < 3; c++) {
        box(ctx, left + c * cell, top + r * cell, cell - 2, cell - 2, DEEP)
        box(ctx, left + c * cell + 5, top + r * cell + 5, 4, 4, MID)
      }
    }
    // The fighter whose turn it is: the cell turns bright and its dot goes dark.
    const which = Math.floor(time) % 3
    box(ctx, left + which * cell, top + cell, cell - 2, cell - 2, MID)
    box(ctx, left + which * cell + 5, top + cell + 5, 4, 4, INK)
    // Two elements side by side on the back row: the pair that combines.
    const pair = Math.floor(time / 2) % 2
    box(ctx, left + pair * cell + 6, top + 2 * cell + 6, 2, 2, INK)
    box(ctx, left + (pair + 1) * cell + 6, top + 2 * cell + 6, 2, 2, INK)
  },

  // One bar for everybody, and a hit that takes a turn away.
  timebar: (ctx, time) => {
    // The track, and the end of it where somebody gets to act.
    box(ctx, 6, 28, 100, 8, INK)
    box(ctx, 7, 29, 98, 6, DEEP)
    box(ctx, 96, 24, 8, 16, MID)
    // Three fighters walking the same bar at three speeds.
    const one = 8 + ((time * 22) % 84)
    const two = 8 + ((time * 14 + 30) % 84)
    const three = 8 + ((time * 9 + 55) % 84)
    const rider = (x: number, colour: string, up: boolean): void => {
      const y = up ? 8 : 40
      box(ctx, x, y, 8, 8, DEEP)
      box(ctx, x + 1, y + 2, 2, 2, colour)
      box(ctx, x + 5, y + 2, 2, 2, colour)
      box(ctx, x + 3, y + (up ? 6 : 0), 2, 2, colour)
    }
    rider(one, LIGHT, true)
    rider(two, MID, false)
    rider(three, LIGHT, true)
    box(ctx, one + 3, 26, 2, 4, LIGHT)
    box(ctx, two + 3, 34, 2, 4, MID)
    // The interrupt: the one who was charging gets a flash across its turn.
    if (Math.floor(time * 3) % 5 === 0) {
      box(ctx, two - 1, 39, 10, 2, LIGHT)
      box(ctx, two + 3, 35, 2, 10, LIGHT)
    }
  },

  // A first person view, a cursor, and one press.
  'cursor-timing': (ctx, time) => {
    box(ctx, 4, 4, 104, 56, INK)
    box(ctx, 5, 5, 102, 54, DEEP)
    // The foe, in the middle of the view.
    box(ctx, 44, 18, 24, 26, MID)
    box(ctx, 50, 24, 4, 4, INK)
    box(ctx, 59, 24, 4, 4, INK)
    box(ctx, 52, 34, 9, 2, INK)
    // The cursor sweeps across, and the middle is the good part.
    const sweep = (Math.sin(time * 2) + 1) / 2
    const x = 12 + sweep * 88
    box(ctx, x, 8, 2, 48, LIGHT)
    box(ctx, 52, 6, 8, 1, MID)
    if (Math.abs(x - 56) < 6) box(ctx, 46, 16, 20, 30, LIGHT)
  }
}

/**
 * The picture of a mechanic, at a size a panel can hold. The animation runs only
 * while the canvas is on the page, so a closed window stops paying for it.
 */
export function combatDemo(kind: CombatKind): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.className = 'combat-demo'
  canvas.width = WIDTH
  canvas.height = HEIGHT
  canvas.setAttribute('aria-hidden', 'true')
  const ctx = canvas.getContext('2d')
  if (!ctx) return canvas
  // Patterns of the frame are drawn without smoothing: a pixel stays a square.
  ctx.imageSmoothingEnabled = false
  box(ctx, 0, 0, WIDTH, HEIGHT, LIGHT)

  const draw = SCENES[kind] ?? SCENES.none
  const started = performance.now()
  const tick = (now: number): void => {
    if (!canvas.isConnected) return
    box(ctx, 0, 0, WIDTH, HEIGHT, LIGHT)
    draw(ctx, (now - started) / 1000)
    requestAnimationFrame(tick)
  }
  requestAnimationFrame(tick)
  return canvas
}
