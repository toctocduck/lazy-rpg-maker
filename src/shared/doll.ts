// The doll: a person made of layers instead of a file.
//
// The games this maker borrows from had a trick: one naked body, then clothes
// drawn on top, so a hundred villagers came out of a dozen drawings. That is what
// this file is. A person here is a recipe, a body, a skin tone, a haircut, a
// garment for the body, one for the legs, and the colours of all of them, and the
// drawing is built from the recipe every time it is needed. Nothing is downloaded,
// nothing is imported, and a project that uses a thousand dolls is not one byte
// bigger.
//
// The template underneath is deliberately plain, and stays that way: a head, a
// neck, shoulders, two arms, a torso, two legs. What a body changes is the
// SILHOUETTE and nothing else, how wide the shoulders are, how much the waist
// tapers, how wide the hips are. There is no anatomy to be seen in a doll that is
// not wearing anything, and there never will be: these are three quarters of an
// inch of pixels, and they are meant to be usable by anybody, in any game, at any
// age.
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
import { t } from './i18n'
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

/**
 * The body, as one letter of metadata: M and F for the two human silhouettes, N
 * for a neutral one, a robot, a suit of armour, anything that is not a person.
 */
export type DollBody = 'M' | 'F' | 'N'
export type DollHair = 'bald' | 'short' | 'long' | 'bun' | 'cap'
export type DollTop = 'bare' | 'shirt' | 'tunic' | 'robe' | 'coat'
export type DollBottom = 'bare' | 'trousers' | 'shorts' | 'skirt'

export const DOLL_BODIES: DollBody[] = ['M', 'F', 'N']

/**
 * A body says itself with its letter and nothing else. The letter is metadata:
 * the drawing is the description, and a menu that spells out a silhouette in
 * words is a menu that says more than it needs to.
 */
export function bodyName(body: DollBody): string {
  return body
}

/** The same letter, in one line, for a list that has no room for a sentence. */
export function bodyShort(body: DollBody): string {
  return body
}

/** The names of the layers, in the language of the window. */
export function hairName(hair: DollHair): string {
  if (hair === 'bald') return t('Bald')
  if (hair === 'long') return t('Long')
  if (hair === 'bun') return t('A bun')
  if (hair === 'cap') return t('A cap')
  return t('Short')
}

export function topName(top: DollTop): string {
  if (top === 'bare') return t('Nothing')
  if (top === 'tunic') return t('A tunic')
  if (top === 'robe') return t('A robe')
  if (top === 'coat') return t('A coat')
  return t('A shirt')
}

export function bottomName(bottom: DollBottom): string {
  if (bottom === 'bare') return t('Nothing')
  if (bottom === 'shorts') return t('Shorts')
  if (bottom === 'skirt') return t('A skirt')
  return t('Trousers')
}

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
  body: DollBody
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
  body: 'F',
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
/** The letter of a body, from the letter itself or from the old word for it. */
function readBody(value: unknown): DollBody {
  if (value === 'M' || value === 'F' || value === 'N') return value
  // A project written before the letters existed said "woman" or "man".
  if (value === 'woman') return 'F'
  if (value === 'man') return 'M'
  return DEFAULT_DOLL.body
}

export function normalizeDoll(raw: unknown): Doll {
  const data = (raw ?? {}) as Partial<Doll> & { sex?: unknown }
  return {
    body: readBody(data.body ?? data.sex),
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
    doll.body,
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
    body: pick(DOLL_BODIES),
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
 * Three directions are planned, down, left, up, because facing right is the
 * drawing of facing left, mirrored, which is how a handheld did it and how the
 * rest of this app does it.
 */
/**
 * A person seen from the side. The head is narrower than from the front and sits
 * towards the way they are looking, the face is on the leading edge with one eye
 * and a nose, and the hair covers the back of the head instead of framing it.
 *
 * This is a drawing of its own, not the front one with an eye taken away: that
 * shortcut is what makes a side view look like a mask.
 */
function sidePlan(doll: Doll, step: number): DollRect[] {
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

  // The silhouette from the side: a body is thinner seen edge on, and the body
  // type moves the chest and the hips a pixel, not the whole width.
  const widths: Record<DollBody, { chest: [number, number]; waist: [number, number]; hips: [number, number] }> = {
    M: { chest: [5, 6], waist: [5, 6], hips: [5, 6] },
    F: { chest: [5, 6], waist: [6, 5], hips: [5, 6] },
    N: { chest: [6, 4], waist: [6, 4], hips: [6, 4] }
  }
  const shape = widths[doll.body] ?? widths.F
  const cloth = doll.top === 'bare' ? skin : top

  // Hair that hangs behind the head is the first thing down, as from the front.
  if (doll.hair === 'long') plan.push(rect(7, 3, 3, 10, hair))

  // Legs: the step lifts one foot up and down, not forward and back, like the
  // walk on a cartridge.
  const liftFront = step === 1 ? 1 : 0
  const liftBack = step === 2 ? 1 : 0
  const legFrontX = 6
  const legBackX = 9
  const legColour = doll.bottom === 'trousers' ? bottom : skin
  plan.push(
    rect(legFrontX, 18 - liftFront, 2, 5, legColour),
    rect(legBackX, 18 - liftBack, 2, 5, legColour)
  )
  if (doll.bottom === 'shorts') {
    plan.push(
      rect(legFrontX, 18 - liftFront, 2, 2, bottom),
      rect(legBackX, 18 - liftBack, 2, 2, bottom)
    )
  }
  if (doll.bottom === 'skirt') {
    plan.push(rect(4, 17, 8, 4, bottom), rect(5, 16, 6, 1, bottom))
    plan.push(rect(4, 20, 8, 1, ink))
  }
  plan.push(
    rect(legFrontX, 22 - liftFront, 2, 2, ink),
    rect(legBackX, 22 - liftBack, 2, 2, ink)
  )

  // The body: three bands, one behind the other.
  const band = (part: [number, number], y: number, h: number): DollRect =>
    rect(part[0], y, part[1], h, cloth)
  plan.push(band(shape.chest, 10, 4))
  plan.push(band(shape.waist, 14, 2), band(shape.hips, 16, 2))
  if (doll.top === 'shirt' || doll.top === 'tunic' || doll.top === 'coat') {
    plan.push(rect(shape.hips[0], 17, shape.hips[1], 1, ink))
  }
  if (doll.top === 'robe') {
    plan.push(rect(4, 17, 8, 3, top), rect(3, 19, 10, 2, top), rect(3, 20, 10, 1, ink))
  } else if (doll.top === 'coat') {
    plan.push(rect(4, 17, 8, 2, top), rect(4, 19, 8, 1, ink))
  }

  // One arm, at the front of the body, where a side view can see it.
  const sleeve = doll.top === 'bare' ? skin : top
  const sleeveRows = doll.top === 'robe' || doll.top === 'coat' ? 5 : doll.top === 'tunic' ? 2 : 0
  if (sleeveRows > 0 && doll.top !== 'bare') plan.push(rect(4, 11, 2, sleeveRows, sleeve))
  if (sleeveRows < 5) plan.push(rect(4, 11 + sleeveRows, 2, 5 - sleeveRows, skin))

  // The head: five wide, set forward, with the neck under it.
  plan.push(rect(7, 9, 2, 1, skin))
  plan.push(rect(4, 3, 5, 6, skin))
  // The face is a profile: one eye near the leading edge, a nose, an ear.
  plan.push(rect(5, 6, 1, 1, ink))
  plan.push(rect(3, 6, 1, 1, skin))
  plan.push(rect(7, 6, 1, 1, skin))

  // Hair, from the side: a crown, a fringe at the front, the rest at the back.
  if (doll.hair === 'cap') {
    plan.push(rect(2, 3, 8, 1, hair), rect(4, 0, 6, 3, hair))
  } else if (doll.hair !== 'bald') {
    plan.push(rect(4, 1, 5, 2, hair), rect(4, 3, 3, 1, hair))
    plan.push(rect(7, 3, 2, 4, hair))
    if (doll.hair === 'bun') plan.push(rect(8, 1, 2, 2, hair))
  }
  return plan
}

/**
 * The plan of one frame. A side view is drawn once, facing left, and the right
 * one is the same plan with every box mirrored: the two are guaranteed to be the
 * same person seen from the two sides, and a test can say so without a canvas.
 */
export function dollPlan(doll: Doll, direction: Direction, step: number): DollRect[] {
  if (direction === 'left') return sidePlan(doll, step)
  if (direction === 'right') {
    return sidePlan(doll, step).map((box) => ({ ...box, x: DOLL_WIDTH - box.x - box.w }))
  }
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

  // The three silhouettes, and nothing else about a body: where the shoulders
  // start and end, how much the waist narrows, how wide the hips are, and how far
  // from the middle the arms hang. No anatomy hides in here, and a bare doll is
  // a plain shape: it is meant to be used by anybody, at any age.
  const shapes: Record<DollBody, { shoulders: [number, number]; waist: [number, number]; hips: [number, number]; arms: [number, number] }> = {
    M: { shoulders: [4, 8], waist: [4, 8], hips: [4, 8], arms: [2, 12] },
    F: { shoulders: [4, 8], waist: [5, 6], hips: [4, 8], arms: [3, 11] },
    N: { shoulders: [5, 6], waist: [5, 6], hips: [5, 6], arms: [3, 11] }
  }
  const shape = shapes[doll.body] ?? shapes.F
  const cloth = doll.top === 'bare' ? skin : top
  const torso = (part: [number, number], y: number, h: number): DollRect =>
    rect(part[0], y, part[1], h, cloth)
  const armX = { left: shape.arms[0], right: shape.arms[1] }
  const liftLeft = step === 1 ? 1 : 0
  const liftRight = step === 2 ? 1 : 0
  const legLeftX = 5
  const legRightX = 9

  // Hair that hangs behind the face is the first thing drawn: everything else
  // covers the middle of it, and what is left is the hair around the head.
  if (doll.hair === 'long') plan.push(rect(4, 2, 8, direction === 'up' ? 8 : 9, hair))
  if (doll.hair === 'bun') plan.push(rect(6, 0, 4, 3, hair))

  // Legs and what covers them. A skirt is a shape of its own, drawn over them.
  const legColour = doll.bottom === 'trousers' ? bottom : skin
  plan.push(
    rect(legLeftX, 18 - liftLeft, 2, 5, legColour),
    rect(legRightX, 18 - liftRight, 2, 5, legColour)
  )
  if (doll.bottom === 'shorts') {
    plan.push(
      rect(legLeftX, 18 - liftLeft, 2, 2, bottom),
      rect(legRightX, 18 - liftRight, 2, 2, bottom)
    )
  }
  if (doll.bottom === 'skirt') {
    plan.push(rect(4, 17, 8, 4, bottom), rect(5, 16, 6, 1, bottom))
    plan.push(rect(4, 20, 8, 1, ink))
  }
  // Boots: two pixels of ink at the bottom, and the line that separates the legs.
  plan.push(
    rect(legLeftX, 22 - liftLeft, 2, 2, ink),
    rect(legRightX, 22 - liftRight, 2, 2, ink)
  )

  // The body, in three bands: shoulders, waist, hips. Where the bands are equal
  // they are drawn as one, so a straight body costs one rectangle.
  const same = (a: [number, number], b: [number, number]): boolean =>
    a[0] === b[0] && a[1] === b[1]
  const { shoulders, waist, hips } = shape
  plan.push(torso(shoulders, 10, 4))
  if (same(waist, shoulders) && same(hips, shoulders)) {
    plan.push(torso(shoulders, 14, 4))
  } else {
    plan.push(torso(waist, 14, 2), torso(hips, 16, 2))
  }
  if (doll.top === 'shirt' || doll.top === 'tunic' || doll.top === 'coat') {
    plan.push(rect(hips[0], 17, hips[1], 1, ink))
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

  // The neck, the head, and the face when it is turned towards us. The neck is
  // one row of skin between the chin and the shoulders: it is what makes the
  // silhouette read as a person and not as a box.
  plan.push(rect(7, 9, 2, 1, skin))
  plan.push(rect(5, 3, 6, 6, skin))
  if (direction !== 'up') {
    plan.push(rect(6, 6, 1, 1, ink), rect(9, 6, 1, 1, ink))
  }

  // Hair over the head. From behind it covers everything: that is the point.
  if (direction === 'up') {
    // From behind the hair covers the head and nothing else: the neck and the
    // shoulders have to stay, or the person turns into a ball.
    if (doll.hair !== 'bald') plan.push(rect(4, 1, 8, 8, hair))
    if (doll.hair === 'cap') plan.push(rect(3, 3, 10, 2, hair))
  } else if (doll.hair === 'cap') {
    plan.push(rect(3, 3, 10, 1, hair), rect(4, 0, 8, 3, hair))
  } else if (doll.hair !== 'bald') {
    // The crown, a fringe on the forehead, and a little at the sides.
    plan.push(rect(4, 1, 8, 2, hair), rect(5, 3, 6, 1, hair))
    plan.push(rect(4, 4, 1, 3, hair), rect(11, 4, 1, 3, hair))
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
  // The direction is part of the key: a right frame used to be cached under the
  // key of the left one, so the first one drawn was handed out for both and the
  // hero walked right while facing left.
  const key = `${dollKey(doll)}|${direction}|${step % 3}`
  const ready = frames.get(key)
  if (ready) return ready
  const canvas = canvasOf(DOLL_WIDTH, DOLL_HEIGHT)
  const ctx = canvas.getContext('2d')
  if (ctx) paint(ctx, dollPlan(doll, direction, step % 3))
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
