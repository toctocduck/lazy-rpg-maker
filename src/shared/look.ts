// The finish of the screen: the whole frame is reduced to a small palette with
// an ordered dither, either the eight colours of the house palette or the four
// greens of a DMG.
//
// Tried and rejected after looking at the result: five inks (the hero's shirt
// and the meadow land on the same colour), LCD grids, scanlines, vignetting and
// tube corners (effects of a screen rather than a picture: at 320x224 they cover
// half the pixels), and real shader programs (not needed, and they do not run in
// the single exported file).

import { t } from './i18n'
import { PALETTE } from './palette'

export type FinishId = 'none' | 'gbc' | 'gameboy' | 'snes' | 'gba'

export const FINISHES: FinishId[] = ['none', 'gbc', 'gameboy', 'snes', 'gba']

/** Sixteen inks for the SNES screen: the house palette cut down to half. */
const SNES_INKS = [
  '#14141f',
  '#2f6b32',
  '#5fa34b',
  '#86c463',
  '#2a5c9c',
  '#3f86cf',
  '#79b8ea',
  '#b99a63',
  '#7d8496',
  '#4a4f63',
  '#aeb6c6',
  '#9a6a3f',
  '#6b4326',
  '#bf5b45',
  '#f2e7cd',
  '#fffdf5'
]

export interface FinishSpec {
  /** The inks the frame is reduced to, darkest first. Empty leaves the colours. */
  colours: string[]
  /**
   * How far the dithering pushes a pixel towards the next ink. Small on purpose:
   * a flat colour must land on its ink, and only the shades *between* two inks
   * may turn into a pattern. A spread as wide as half a band dithers the whole
   * screen, and a meadow becomes a checkerboard.
   */
  spread: number
  /**
   * How a pixel chooses its ink. `luma` walks a ramp of brightness, which is
   * what a monochrome screen did; `rgb` looks for the nearest colour in the three
   * dimensions, which is what a palette with hues needs, by brightness alone a
   * green meadow would dither between cream and red.
   */
  mode: 'luma' | 'rgb'
}

const NONE: FinishSpec = { colours: [], spread: 0, mode: 'luma' }

export const FINISH_SPECS: Record<FinishId, FinishSpec> = {
  none: NONE,
  // Eight colours taken from this house's own palette, which is what a Game Boy
  // Color screen did with a tile: grass, water, sand, stone, roof, cream, ink.
  gbc: {
    colours: ['#14141f', '#2f6b32', '#5fa34b', '#3f86cf', '#d9be86', '#bf5b45', '#f2e7cd', '#fffdf5'],
    spread: 34,
    mode: 'rgb'
  },
  // The four greens of the first Game Boy: no colour at all, all shape.
  gameboy: {
    colours: ['#0f380f', '#306230', '#8bac0f', '#9bbc0f'],
    spread: 14,
    mode: 'luma'
  },
  // Sixteen colours, like a SNES background tile in 4bpp mode.
  snes: {
    colours: SNES_INKS,
    spread: 24,
    mode: 'rgb'
  },
  // The whole house palette, like a GBA screen in 15-bit colour: every ink the
  // maker drew with, no dithering worth the name.
  gba: {
    colours: Object.values(PALETTE),
    spread: 10,
    mode: 'rgb'
  }
}

/** The four by four pattern every ordered dither of the world is made of. */
export const BAYER = [
  [0, 8, 2, 10],
  [12, 4, 14, 6],
  [3, 11, 1, 9],
  [15, 7, 13, 5]
]

export function finishName(id: FinishId): string {
  if (id === 'gbc') return t('Eight colours, like a Color screen')
  if (id === 'gameboy') return t('Four greens, like a Game Boy')
  if (id === 'snes') return t('Sixteen colours, like a SNES screen')
  if (id === 'gba') return t('The whole palette, like a GBA screen')
  return t('Clean, as drawn')
}

/** A colour of the palette as three numbers, once. */
function rgbOf(hex: string): [number, number, number] {
  const value = hex.replace('#', '')
  return [
    parseInt(value.slice(0, 2), 16),
    parseInt(value.slice(2, 4), 16),
    parseInt(value.slice(4, 6), 16)
  ]
}

const RAMPS = new Map<FinishId, { colours: Array<[number, number, number]>; lumas: number[] }>()
const NONE_RAMP = { colours: [] as Array<[number, number, number]>, lumas: [] as number[] }

function rampOf(id: FinishId): { colours: Array<[number, number, number]>; lumas: number[] } {
  const known = RAMPS.get(id)
  if (known) return known
  const spec = FINISH_SPECS[id]
  if (!spec.colours.length) {
    RAMPS.set(id, NONE_RAMP)
    return NONE_RAMP
  }
  const colours = spec.colours.map(rgbOf)
  // Sorted by brightness: the banding and the dithering both work along this one
  // line, which is why a five ink picture still reads as a picture.
  colours.sort(
    (a, b) => 0.299 * a[0] + 0.587 * a[1] + 0.114 * a[2] - (0.299 * b[0] + 0.587 * b[1] + 0.114 * b[2])
  )
  const lumas = colours.map(([r, g, b]) => 0.299 * r + 0.587 * g + 0.114 * b)
  const ramp = { colours, lumas }
  RAMPS.set(id, ramp)
  return ramp
}

/** The ink nearest to a colour in the three dimensions, for a palette with hues. */
function nearestColour(
  colours: Array<[number, number, number]>,
  r: number,
  g: number,
  b: number
): number {
  let best = 0
  let distance = Infinity
  for (let i = 0; i < colours.length; i++) {
    const [cr, cg, cb] = colours[i]
    const gap = (cr - r) * (cr - r) + (cg - g) * (cg - g) + (cb - b) * (cb - b)
    if (gap >= distance) continue
    distance = gap
    best = i
  }
  return best
}

/** The ink nearest to a brightness, in the ramp of this finish. */
function inkFor(ramp: { lumas: number[] }, luma: number): number {
  let best = 0
  let distance = Infinity
  for (let i = 0; i < ramp.lumas.length; i++) {
    const gap = Math.abs(ramp.lumas[i] - luma)
    if (gap >= distance) continue
    distance = gap
    best = i
  }
  return best
}

/**
 * Puts a frame through a finish, in place. `data` is the RGBA of a frame that is
 * already at the size of the world, 320 by 224, so this is arithmetic over
 * seventy thousand pixels, not over a screen.
 */
export function finishPixels(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  id: FinishId
): void {
  const spec = FINISH_SPECS[id] ?? NONE
  if (id === 'none' || !spec.colours.length) return
  const ramp = rampOf(id)

  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const at = (y * width + x) * 4
      // A steady pattern, not a coin: the same frame always dithers the same
      // way, and a moving sprite does not crawl.
      const push = (BAYER[y % 4][x % 4] / 16 - 0.5) * spec.spread
      const ink =
        spec.mode === 'rgb'
          ? nearestColour(ramp.colours, data[at] + push, data[at + 1] + push, data[at + 2] + push)
          : inkFor(
              ramp,
              0.299 * data[at] + 0.587 * data[at + 1] + 0.114 * data[at + 2] + push
            )
      const [r, g, b] = ramp.colours[ink]
      data[at] = r
      data[at + 1] = g
      data[at + 2] = b
    }
  }
}
