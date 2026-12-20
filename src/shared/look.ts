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

// The inks of the reduced screens are quoted from the palette by name. Written
// out as numbers they go stale the day a lawn is repainted, and then the screen
// shows the old meadow over the new one — a filter that changes the colours
// instead of a screen that reduces them.
const inkOfPalette = (name: keyof typeof PALETTE): string => PALETTE[name]

/** Eight inks for a Color screen: the house palette cut down to its bones. */
const GBC_INKS = [
  inkOfPalette('ink'),
  inkOfPalette('leafDark'),
  inkOfPalette('grass'),
  inkOfPalette('water'),
  inkOfPalette('sand'),
  inkOfPalette('roof'),
  inkOfPalette('cream'),
  inkOfPalette('white')
]

/** Sixteen inks for a SNES screen: the house palette cut down to half. */
const SNES_INKS = [
  inkOfPalette('ink'),
  inkOfPalette('leafDark'),
  inkOfPalette('grass'),
  inkOfPalette('grassLit'),
  inkOfPalette('waterDark'),
  inkOfPalette('water'),
  inkOfPalette('waterLit'),
  inkOfPalette('sand'),
  inkOfPalette('stoneDark'),
  inkOfPalette('stone'),
  inkOfPalette('stoneLit'),
  inkOfPalette('wood'),
  inkOfPalette('woodDark'),
  inkOfPalette('roof'),
  inkOfPalette('cream'),
  inkOfPalette('white')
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
    colours: GBC_INKS,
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
    // Every ink that is a colour: the soft shadow of the palette is a shade of
    // ink with an alpha in it, and a screen cannot show that.
    colours: Object.values(PALETTE).filter((ink) => /^#[0-9a-f]{6}$/i.test(ink)),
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

interface Ramp {
  colours: Array<[number, number, number]>
  lumas: number[]
  /** How far the dither may push a pixel before an ink stops being itself. */
  spread: number
}

const RAMPS = new Map<FinishId, Ramp>()
const NONE_RAMP: Ramp = { colours: [], lumas: [], spread: 0 }

/**
 * The widest dither a ramp can take, in the same arithmetic the finish does:
 * every pixel is pushed by up to half the spread in each channel, so a spread
 * wider than the gap between two inks lifts a flat colour off itself and paints
 * it as a checkerboard of both. That is how a white wall used to arrive as
 * confetti on a Color screen: the promised spread was wider than the gap
 * between white and cream, and nothing was checking. The gaps belong to the
 * inks, so the answer is found by trying the promised spread and giving way
 * until every ink stays its own colour.
 */
function widestSpread(ramp: Ramp, mode: 'luma' | 'rgb', wanted: number): number {
  const offsets = BAYER.flat().map((value) => value / 16 - 0.5)
  const holds = (spread: number): boolean => {
    for (let ink = 0; ink < ramp.colours.length; ink++) {
      const [r, g, b] = ramp.colours[ink]
      for (const offset of offsets) {
        const push = offset * spread
        const chosen =
          mode === 'rgb'
            ? nearestColour(ramp.colours, r + push, g + push, b + push)
            : inkFor(ramp, ramp.lumas[ink] + push)
        if (chosen !== ink) return false
      }
    }
    return true
  }
  let spread = Math.max(0, Math.floor(wanted))
  while (spread > 0 && !holds(spread)) spread -= 1
  return spread
}

function rampOf(id: FinishId): Ramp {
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
  const bare = { colours, lumas, spread: 0 }
  const ramp = { colours, lumas, spread: widestSpread(bare, spec.mode, spec.spread) }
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
      const push = (BAYER[y % 4][x % 4] / 16 - 0.5) * ramp.spread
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

/**
 * Il bianco e nero del noir, in place: la stessa idea di `finishPixels`, ma una
 * sola cosa da dire — il grigio. La curva stringe i mezzi toni, perché un
 * detective non vede sfumature: quello che era chiaro resta chiaro, quello che
 * era scuro diventa una linea, e i colori spariscono del tutto.
 */
export const NOIR_CONTRAST = 1.18

/**
 * Il rosso di Marte, in place: la stessa idea del noir, ma al posto del grigio
 * c'è una rampa di rossi — il cielo di polvere, la sabbia bruciata, la pietra
 * che resta chiara. Si tinge **solo la mappa**: la barra dei cuori e le caselle
 * si disegnano dopo, e restano i loro colori, perché un mondo rosso non deve
 * rendere illeggibile un cuore.
 *
 * `fromRow` è la prima riga da tingere: la striscia in alto è dell'interfaccia.
 */
export const MARS_RAMP: Array<[number, number, number]> = [
  [22, 7, 5],
  [74, 20, 11],
  [140, 48, 22],
  [196, 96, 48],
  [232, 158, 108],
  [248, 208, 166]
]

export function marsPixels(
  data: Uint8ClampedArray,
  width: number,
  height: number,
  fromRow = 0
): void {
  const last = MARS_RAMP.length - 1
  for (let y = fromRow; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const at = (y * width + x) * 4
      const luma = (0.299 * data[at] + 0.587 * data[at + 1] + 0.114 * data[at + 2]) / 255
      const spot = Math.max(0, Math.min(1, luma)) * last
      const low = Math.floor(spot)
      const high = Math.min(last, low + 1)
      const mix = spot - low
      const a = MARS_RAMP[low]
      const b = MARS_RAMP[high]
      data[at] = a[0] + (b[0] - a[0]) * mix
      data[at + 1] = a[1] + (b[1] - a[1]) * mix
      data[at + 2] = a[2] + (b[2] - a[2]) * mix
    }
  }
}

export function noirPixels(data: Uint8ClampedArray, width: number, height: number): void {
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const at = (y * width + x) * 4
      // La luna del cinema: i pesi veri dell'occhio, non la media dei tre canali.
      const luma = 0.299 * data[at] + 0.587 * data[at + 1] + 0.114 * data[at + 2]
      const pushed = Math.max(0, Math.min(255, (luma - 128) * NOIR_CONTRAST + 128))
      data[at] = pushed
      data[at + 1] = pushed
      data[at + 2] = pushed
    }
  }
}
