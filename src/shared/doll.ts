// The doll: a person made of layers instead of a file.
//
// The games this maker borrows from had a trick: one naked body, then clothes
// drawn on top, so a hundred villagers came out of a dozen drawings. That is what
// this file is. A person here is a recipe — sex, a skin tone, a haircut, a garment
// for the body, one for the legs, and the colours of all of them — and the drawing
// is built from the recipe every time it is needed. Nothing is downloaded, nothing
// is imported, and a project that uses a thousand dolls is not one byte bigger.
//
// How it stays in the style:
// - the frame is 16 by 24, the same as every character that comes with the app,
//   so a doll stands on the ground exactly like the hero does;
// - a doll uses five colours: skin, hair, the garment, the trousers, and the ink
//   of the eyes and the boots. The ink is the same ink as everywhere else.
//
// The drawing is split in two: `dollPlan` decides the rectangles, `dollFrame` puts
// them on a canvas. The plan is a plain array, so the tests can walk the drawing
// without a canvas, and the order of the array is the order of the layers.

import type { Direction } from './doc'
import { PALETTE } from './palette'

/** How wide a doll frame is: one tile, like every character of the app. */
export const DOLL_WIDTH = 16
/**
 * How tall a doll frame is, feet included. It is the height of every character of
 * the app; the number is written here rather than imported so this file does not
 * have to reach back into doc.ts, which reaches into this one. A test keeps the
 * two together.
 */
export const DOLL_HEIGHT = 24

/** The pixels a doll stands on. A doll is always a person, so it never changes. */
export const DOLL_FEET = { x: 5, y: 18, w: 6, h: 6 }

export type DollSex = 'woman' | 'man'
export type DollHair = 'bald' | 'short' | 'long' | 'bun' | 'cap'
export type DollTop = 'bare' | 'shirt' | 'tunic' | 'robe' | 'coat'
export type DollBottom = 'bare' | 'trousers' | 'shorts' | 'skirt'

export const DOLL_SEXES: DollSex[] = ['woman', 'man']
export const DOLL_HAIRS: DollHair[] = ['bald', 'short', 'long', 'bun', 'cap']
export const DOLL_TOPS: DollTop[] = ['bare', 'shirt', 'tunic', 'robe', 'coat']
export const DOLL_BOTTOMS: DollBottom[] = ['bare', 'trousers', 'shorts', 'skirt']

/**
 * The colours a maker can pick. Four skins and six hairs are a Game Boy Colour
 * set, not a spectrum: enough to tell people apart, few enough that they look
 * like they belong to the same world.
 */
export const SKINS = ['#f2c9a0', '#dfa87a', '#b87b4f', '#7d4f31']
export const HAIRS = [
  PALETTE.ink,
  PALETTE.woodDark,
  '#8c5a2b',
  PALETTE.gold,
  PALETTE.stoneLit,
  '#b8542b'
]
/** The colours of a garment. Shirts and trousers pick from the same set. */
export const CLOTH = [
  '#3f6fd0',
  '#4f9b46',
  '#bf5b45',
  '#7b4bb5',
  '#d9be86',
  '#f2e7cd',
  '#e08a3c',
  '#4a4f63'
]

/** One person, as a recipe. Every number is an index into the lists above. */
export interface Doll {
  sex: DollSex
  skin: number
  hair: DollHair
  hairColour: number
  top: DollTop
  topColour: number
  bottom: DollBottom
  bottomColour: number
}

/** What a new doll looks like: the villager next door, not a stranger. */
export const DEFAULT_DOLL: Doll = {
  sex: 'woman',
  skin: 0,
  hair: 'short',
  hairColour: 1,
  top: 'shirt',
  topColour: 1,
  bottom: 'trousers',
  bottomColour: 7
}

/** Which kinds of character can wear a doll: the people, not the furniture. */
export function canWearDoll(kind: string): boolean {
  return kind === 'hero' || kind === 'farmer' || kind === 'mage'
}

function index(value: unknown, list: readonly unknown[], fallback: number): number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 0 && value < list.length
    ? value
    : fallback
}

function oneOf<T extends string>(value: unknown, list: readonly T[], fallback: T): T {
  return typeof value === 'string' && (list as readonly string[]).includes(value)
    ? (value as T)
    : fallback
}

/** Reads a recipe from a file: anything missing or odd comes back as the default. */
export function normalizeDoll(raw: unknown): Doll {
  const data = (raw ?? {}) as Partial<Doll>
  return {
    sex: oneOf(data.sex, DOLL_SEXES, DEFAULT_DOLL.sex),
    skin: index(data.skin, SKINS, DEFAULT_DOLL.skin),
    hair: oneOf(data.hair, DOLL_HAIRS, DEFAULT_DOLL.hair),
    hairColour: index(data.hairColour, HAIRS, DEFAULT_DOLL.hairColour),
    top: oneOf(data.top, DOLL_TOPS, DEFAULT_DOLL.top),
    topColour: index(data.topColour, CLOTH, DEFAULT_DOLL.topColour),
    bottom: oneOf(data.bottom, DOLL_BOTTOMS, DEFAULT_DOLL.bottom),
    bottomColour: index(data.bottomColour, CLOTH, DEFAULT_DOLL.bottomColour)
  }
}

/** A name for the recipe, used to keep the drawn frames in a drawer. */
export function dollKey(doll: Doll): string {
  return [
    doll.sex,
    doll.skin,
    doll.hair,
    doll.hairColour,
    doll.top,
    doll.topColour,
    doll.bottom,
    doll.bottomColour
  ].join(':')
}

/** A doll nobody designed: the "surprise me" button, seeded so it repeats. */
export function randomDoll(seed: number): Doll {
  let state = Math.floor(Math.abs(seed)) % 2147483647
  if (state <= 0) state += 2147483646
  const next = (): number => {
    state = (state * 16807) % 2147483647
    return state / 2147483647
  }
  const pick = <T>(list: readonly T[]): T => list[Math.floor(next() * list.length)]
  return {
    sex: pick(DOLL_SEXES),
    skin: Math.floor(next() * SKINS.length),
    hair: pick(DOLL_HAIRS),
    hairColour: Math.floor(next() * HAIRS.length),
    top: pick(DOLL_TOPS.filter((top) => top !== 'bare')),
    topColour: Math.floor(next() * CLOTH.length),
    bottom: pick(DOLL_BOTTOMS.filter((bottom) => bottom !== 'bare')),
    bottomColour: Math.floor(next() * CLOTH.length)
  }
}

// ---------------------------------- the plan ---------------------------------

/** One rectangle of the drawing, in frame pixels. */
export interface DollRect {
  x: number
  y: number
  w: number
  h: number
  colour: string
}

/**
 * The rectangles of one frame, back to front.
 *
 * Three directions are planned — down, left, up — because facing right is the
 * drawing of facing left, mirrored, which is how a handheld did it and how the
 * rest of this app does it.
 */
export function dollPlan(doll: Doll, direction: Direction, step: number): DollRect[] {
  const skin = SKINS[doll.skin] ?? SKINS[0]
  const hair = HAIRS[doll.hairColour] ?? HAIRS[0]
  const top = CLOTH[doll.topColour] ?? CLOTH[0]
  const bottom = CLOTH[doll.bottomColour] ?? CLOTH[0]
  const ink = PALETTE.ink
  const rect = (x: number, y: number, w: number, h: number, colour: string): DollRect => ({
    x,
    y,
    w,
    h,
    colour
  })
  const plan: DollRect[] = []

  const woman = doll.sex === 'woman'
  // A woman is a little narrower at the waist and stands with the arms closer.
  const torso = (y: number, h: number): DollRect =>
    woman && y >= 14
      ? rect(5, y, 6, h, top === 'bare' ? skin : top)
      : rect(4, y, 8, h, top === 'bare' ? skin : top)
  const armX = woman ? { left: 3, right: 11 } : { left: 2, right: 12 }
  const stepLeft = step === 1 ? -1 : 0
  const stepRight = step === 2 ? 1 : 0
  const legLeft = 5 + stepLeft
  const legRight = 9 + stepRight

  // Hair that hangs behind the face is the first thing drawn: everything else
  // covers the middle of it, and what is left is the hair around the head.
  if (doll.hair === 'long') plan.push(rect(4, 3, 8, direction === 'up' ? 8 : 9, hair))
  if (doll.hair === 'bun') plan.push(rect(6, 0, 4, 4, hair))

  // Legs and what covers them. A skirt is a shape of its own, drawn over them.
  const legColour = doll.bottom === 'trousers' ? bottom : skin
  plan.push(rect(legLeft, 18, 2, 5, legColour), rect(legRight, 18, 2, 5, legColour))
  if (doll.bottom === 'shorts') {
    plan.push(rect(legLeft, 18, 2, 2, bottom), rect(legRight, 18, 2, 2, bottom))
  }
  if (doll.bottom === 'skirt') {
    plan.push(rect(4, 17, 8, 4, bottom), rect(5, 16, 6, 1, bottom))
    plan.push(rect(4, 20, 8, 1, ink))
  }
  // Boots: two pixels of ink at the bottom, and the line that separates the legs.
  plan.push(rect(legLeft, 22, 2, 2, ink), rect(legRight, 22, 2, 2, ink))

  // The body, from the shoulders to the waist, and the belt when there is one.
  if (woman) {
    plan.push(torso(10, 4), torso(14, 4))
  } else {
    plan.push(torso(10, 8))
  }
  if (doll.top === 'shirt' || doll.top === 'tunic' || doll.top === 'coat') {
    plan.push(rect(4, 17, 8, 1, ink))
  }

  // A long garment goes over the legs: that is what makes a robe a robe.
  if (doll.top === 'robe') {
    plan.push(rect(4, 17, 8, 3, top), rect(3, 19, 10, 2, top), rect(3, 20, 10, 1, ink))
  } else if (doll.top === 'coat') {
    plan.push(rect(4, 17, 8, 2, top), rect(4, 19, 8, 1, ink))
  }

  // Arms: a sleeve covers the top of the arm, the hand below it is skin. A shirt
  // has no sleeve at all, which is also what keeps the silhouette readable: a
  // band of skin between the body and the air.
  const sleeve = doll.top === 'bare' ? skin : top
  const sleeveRows =
    doll.top === 'robe' || doll.top === 'coat' ? 5 : doll.top === 'tunic' ? 2 : 0
  for (const side of ['left', 'right'] as const) {
    const x = armX[side]
    if (sleeveRows > 0 && doll.top !== 'bare') {
      plan.push(rect(x, 11, 2, sleeveRows, sleeve))
    }
    if (sleeveRows < 5) plan.push(rect(x, 11 + sleeveRows, 2, 5 - sleeveRows, skin))
  }

  // The head, and the face when it is turned towards us.
  plan.push(rect(5, 4, 6, 6, skin))
  if (direction === 'down') {
    plan.push(rect(6, 7, 1, 1, ink), rect(9, 7, 1, 1, ink))
  } else if (direction === 'left') {
    plan.push(rect(6, 7, 1, 1, ink))
  }

  // Hair over the head. From behind it covers everything: that is the point.
  if (direction === 'up') {
    // From behind the hair covers the head and nothing else: the neck and the
    // shoulders have to stay, or the person turns into a ball.
    if (doll.hair !== 'bald') plan.push(rect(4, 2, 8, 8, hair))
    if (doll.hair === 'cap') plan.push(rect(3, 4, 10, 2, hair))
  } else if (doll.hair === 'cap') {
    plan.push(rect(3, 4, 10, 1, hair), rect(4, 1, 8, 3, hair))
  } else if (doll.hair !== 'bald') {
    // The crown, a fringe on the forehead, and a little at the sides.
    plan.push(rect(4, 2, 8, 3, hair), rect(5, 4, 6, 1, hair))
    plan.push(rect(4, 5, 1, 3, hair), rect(11, 5, 1, 3, hair))
  }

  return plan
}

// -------------------------------- the drawing --------------------------------

const frames = new Map<string, HTMLCanvasElement>()

function canvasOf(width: number, height: number): HTMLCanvasElement {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas not available')
  ctx.imageSmoothingEnabled = false
  return canvas
}

function paint(ctx: CanvasRenderingContext2D, plan: DollRect[]): void {
  for (const box of plan) {
    ctx.fillStyle = box.colour
    ctx.fillRect(box.x, box.y, box.w, box.h)
  }
}

/** One frame of a doll: 16 by 24, feet on the last row. */
export function dollFrame(
  doll: Doll,
  direction: Direction = 'down',
  step = 0
): HTMLCanvasElement {
  const turned = direction === 'right' ? 'left' : direction
  const key = `${dollKey(doll)}|${turned}|${step % 3}`
  const ready = frames.get(key)
  if (ready) return ready
  const canvas = canvasOf(DOLL_WIDTH, DOLL_HEIGHT)
  const ctx = canvas.getContext('2d')
  if (ctx) {
    paint(ctx, dollPlan(doll, turned, step % 3))
    if (direction === 'right') {
      // Mirrored the way every other character is: one drawing less to keep.
      const flipped = canvasOf(DOLL_WIDTH, DOLL_HEIGHT)
      const ink = flipped.getContext('2d')
      if (ink) {
        ink.translate(DOLL_WIDTH, 0)
        ink.scale(-1, 1)
        ink.drawImage(canvas, 0, 0)
      }
      frames.set(key, flipped)
      return flipped
    }
  }
  frames.set(key, canvas)
  return canvas
}

/** The steps and the directions of a walker sheet, in the order the files use. */
export const DOLL_STEPS = 3
export const DOLL_ROWS: Direction[] = ['down', 'left', 'right', 'up']

/**
 * The whole doll as a sheet, 48 by 96: three steps across, four directions down.
 * The same shape a spritesheet has, so a doll could be handed over as a file.
 */
export function dollSheet(doll: Doll): HTMLCanvasElement {
  const canvas = canvasOf(DOLL_WIDTH * DOLL_STEPS, DOLL_HEIGHT * DOLL_ROWS.length)
  const ctx = canvas.getContext('2d')
  if (!ctx) return canvas
  DOLL_ROWS.forEach((direction, row) => {
    for (let step = 0; step < DOLL_STEPS; step++) {
      ctx.drawImage(dollFrame(doll, direction, step), step * DOLL_WIDTH, row * DOLL_HEIGHT)
    }
  })
  return canvas
}

/** Forgets the drawn frames: only a reload and the tests need it. */
export function forgetDolls(): void {
  frames.clear()
}
