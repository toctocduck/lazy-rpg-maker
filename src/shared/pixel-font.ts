// Pixel fonts, drawn in code.
//
// A Game Boy could not afford a real typeface: it had five by seven pixels per
// glyph and a fixed grid, and that is exactly what makes those games look like
// themselves. Here there is no font file to download, to license or to ship:
// every character is a small grid of bits written in this file, so the same
// text is drawn in the editor, in Play mode and in the exported game, and the
// whole thing stays ours, MIT, nothing to credit, nothing to fetch.
//
// One set of shapes, four faces:
// - POCKET: the thin one, five by seven, the patient workhorse;
// - POCKET BOLD: the same shapes, every pixel given a neighbour, for titles that
//   have to hold at a distance;
// - POCKET ROUND: bold with its corners taken off, the chunky soft look of the
//   Kirby menus of 1992.
//
// A face is drawn at a whole scale (1, 2, 3, 4): pixels stay square, which is the
// only rule a pixel font cannot break.

export type PixelFace = 'pocket' | 'pocket-bold' | 'pocket-round' | 'unscii'

/** How wide a glyph is, in its own pixels, and how tall. */
export const GLYPH_WIDTH = 5
export const GLYPH_HEIGHT = 7
/** One pixel of air between two glyphs. */
export const GLYPH_GAP = 1

/**
 * Every face has its own grid. The drawn ones are five by seven with a pixel of
 * air between letters; Unscii is eight by eight and carries its own air, so two
 * faces of the same size still take different widths on the line.
 */
export interface FaceMetrics {
  width: number
  height: number
  gap: number
}

const DRAWN: FaceMetrics = { width: GLYPH_WIDTH, height: GLYPH_HEIGHT, gap: GLYPH_GAP }
const UNS_CII: FaceMetrics = { width: 8, height: 8, gap: 0 }

const METRICS: Record<PixelFace, FaceMetrics> = {
  pocket: DRAWN,
  'pocket-bold': DRAWN,
  'pocket-round': DRAWN,
  unscii: UNS_CII
}

/** The grid a face is drawn on. */
export function faceMetrics(face: PixelFace): FaceMetrics {
  return METRICS[face] ?? DRAWN
}

// ---------------------------------- shapes -----------------------------------
// One string per glyph: seven rows, five columns each, '1' is ink.

import { UNSCII } from './font-unscii'

const SHAPES: Record<string, string> = {
  ' ': '00000/00000/00000/00000/00000/00000/00000',
  A: '01110/10001/10001/11111/10001/10001/10001',
  B: '11110/10001/10001/11110/10001/10001/11110',
  C: '01110/10001/10000/10000/10000/10001/01110',
  D: '11110/10001/10001/10001/10001/10001/11110',
  E: '11111/10000/10000/11110/10000/10000/11111',
  F: '11111/10000/10000/11110/10000/10000/10000',
  G: '01110/10001/10000/10111/10001/10001/01110',
  H: '10001/10001/10001/11111/10001/10001/10001',
  I: '01110/00100/00100/00100/00100/00100/01110',
  J: '00111/00010/00010/00010/00010/10010/01100',
  K: '10001/10010/10100/11000/10100/10010/10001',
  L: '10000/10000/10000/10000/10000/10000/11111',
  M: '10001/11011/10101/10101/10001/10001/10001',
  N: '10001/11001/10101/10011/10001/10001/10001',
  O: '01110/10001/10001/10001/10001/10001/01110',
  P: '11110/10001/10001/11110/10000/10000/10000',
  Q: '01110/10001/10001/10001/10101/10010/01101',
  R: '11110/10001/10001/11110/10100/10010/10001',
  S: '01111/10000/10000/01110/00001/00001/11110',
  T: '11111/00100/00100/00100/00100/00100/00100',
  U: '10001/10001/10001/10001/10001/10001/01110',
  V: '10001/10001/10001/10001/10001/01010/00100',
  W: '10001/10001/10001/10101/10101/11011/10001',
  X: '10001/10001/01010/00100/01010/10001/10001',
  Y: '10001/10001/01010/00100/00100/00100/00100',
  Z: '11111/00001/00010/00100/01000/10000/11111',
  a: '00000/00000/01110/00001/01111/10001/01111',
  b: '10000/10000/11110/10001/10001/10001/11110',
  c: '00000/00000/01110/10000/10000/10001/01110',
  d: '00001/00001/01111/10001/10001/10001/01111',
  e: '00000/00000/01110/10001/11111/10000/01110',
  f: '00110/01001/01000/11100/01000/01000/01000',
  g: '00000/01111/10001/10001/01111/00001/01110',
  h: '10000/10000/11110/10001/10001/10001/10001',
  i: '00100/00000/01100/00100/00100/00100/01110',
  j: '00010/00000/00110/00010/00010/10010/01100',
  k: '10000/10000/10010/10100/11000/10100/10010',
  l: '01100/00100/00100/00100/00100/00100/01110',
  m: '00000/00000/11010/10101/10101/10101/10101',
  n: '00000/00000/11110/10001/10001/10001/10001',
  o: '00000/00000/01110/10001/10001/10001/01110',
  p: '00000/11110/10001/10001/11110/10000/10000',
  q: '00000/01111/10001/10001/01111/00001/00001',
  r: '00000/00000/10110/11001/10000/10000/10000',
  s: '00000/00000/01111/10000/01110/00001/11110',
  t: '01000/01000/11100/01000/01000/01001/00110',
  u: '00000/00000/10001/10001/10001/10011/01101',
  v: '00000/00000/10001/10001/10001/01010/00100',
  w: '00000/00000/10001/10101/10101/10101/01010',
  x: '00000/00000/10001/01010/00100/01010/10001',
  y: '00000/10001/10001/10001/01111/00001/01110',
  z: '00000/00000/11111/00010/00100/01000/11111',
  '0': '01110/10011/10101/10101/10101/11001/01110',
  '1': '00100/01100/00100/00100/00100/00100/01110',
  '2': '01110/10001/00001/00110/01000/10000/11111',
  '3': '11110/00001/00001/01110/00001/00001/11110',
  '4': '00010/00110/01010/10010/11111/00010/00010',
  '5': '11111/10000/11110/00001/00001/10001/01110',
  '6': '00110/01000/10000/11110/10001/10001/01110',
  '7': '11111/00001/00010/00100/01000/01000/01000',
  '8': '01110/10001/10001/01110/10001/10001/01110',
  '9': '01110/10001/10001/01111/00001/00010/01100',
  '.': '00000/00000/00000/00000/00000/00110/00110',
  ',': '00000/00000/00000/00110/00110/01100/00000',
  ':': '00000/00110/00110/00000/00110/00110/00000',
  ';': '00000/00110/00110/00000/00110/01100/00000',
  '!': '00100/00100/00100/00100/00100/00000/00100',
  '?': '01110/10001/00001/00110/00100/00000/00100',
  "'": '00100/00100/00000/00000/00000/00000/00000',
  '"': '01010/01010/00000/00000/00000/00000/00000',
  '-': '00000/00000/00000/01110/00000/00000/00000',
  '—': '00000/00000/00000/11111/00000/00000/00000',
  '(': '00010/00100/01000/01000/01000/00100/00010',
  ')': '01000/00100/00010/00010/00010/00100/01000',
  '/': '00001/00010/00010/00100/01000/01000/10000',
  '·': '00000/00000/00000/00100/00000/00000/00000',
  '×': '00000/10001/01010/00100/01010/10001/00000',
  '+': '00000/00100/00100/11111/00100/00100/00000',
  '%': '11001/11010/00010/00100/01000/01011/10011',
  '#': '01010/01010/11111/01010/11111/01010/01010',
  '*': '00000/10101/01110/11111/01110/10101/00000',
  '<': '00010/00100/01000/10000/01000/00100/00010',
  '>': '01000/00100/00010/00001/00010/00100/01000',
  '=': '00000/00000/11111/00000/11111/00000/00000',
  '&': '01100/10010/10100/01000/10101/10010/01101',
  '@': '01110/10001/10111/10101/10111/10000/01110',
  '…': '00000/00000/00000/00000/00000/00000/10101',
  '«': '00000/00101/01010/10100/01010/00101/00000',
  '»': '00000/10100/01010/00101/01010/10100/00000'
}

/** Vowels with a mark on top: the Italian text needs them, and so does "café". */
const ACCENTS: Record<string, { base: string; mark: 'grave' | 'acute' }> = {
  à: { base: 'a', mark: 'grave' },
  è: { base: 'e', mark: 'grave' },
  é: { base: 'e', mark: 'acute' },
  ì: { base: 'i', mark: 'grave' },
  ò: { base: 'o', mark: 'grave' },
  ó: { base: 'o', mark: 'acute' },
  ù: { base: 'u', mark: 'grave' },
  À: { base: 'A', mark: 'grave' },
  È: { base: 'E', mark: 'grave' },
  É: { base: 'E', mark: 'acute' },
  Ì: { base: 'I', mark: 'grave' },
  Ò: { base: 'O', mark: 'grave' },
  Ù: { base: 'U', mark: 'grave' }
}

type Grid = string[][]

const cache = new Map<string, Grid>()

/**
 * The rows of a character, already widened or softened for the face: seven
 * strings of five '0' and '1'. A character the font does not know comes back as
 * a question mark rather than as a hole, and this is what the tests walk.
 */
export function glyphOf(character: string, face: PixelFace): Grid {
  const key = `${face}:${character}`
  const kept = cache.get(key)
  if (kept) return kept

  if (face === 'unscii') {
    const source = UNSCII[character] ?? UNSCII[character.toUpperCase()] ?? UNSCII['?']
    const unscii = source.split('/').map((row) => row.split(''))
    cache.set(key, unscii)
    return unscii
  }

  const accent = ACCENTS[character]
  const source = accent ? SHAPES[accent.base] : SHAPES[character]
  const base = source ?? SHAPES[character.toUpperCase()] ?? SHAPES['?']
  let rows = base.split('/').map((row) => row.split(''))

  if (accent) {
    // One pixel of ink where the mark goes, over the letter: rows 0 and 1.
    const middle = 2
    rows[0][middle] = '1'
    rows[1][accent.mark === 'grave' ? middle - 1 : middle + 1] = '1'
  }

  if (face === 'pocket-bold' || face === 'pocket-round') {
    // Widening is the whole trick of a bold pixel face: every pixel gets a
    // neighbour on its right.
    rows = rows.map((row) => {
      const wide: string[] = []
      for (let i = 0; i < GLYPH_WIDTH; i++) {
        wide.push(row[i] === '1' || (i > 0 && row[i - 1] === '1') ? '1' : '0')
      }
      return wide
    })
  }

  if (face === 'pocket-round') {
    // Take the four corners off the box: it reads as a soft, chunky face at
    // small sizes, which is the look of the menus we are imitating.
    const corners: Array<[number, number]> = [
      [0, 0],
      [0, GLYPH_WIDTH - 1],
      [GLYPH_HEIGHT - 1, 0],
      [GLYPH_HEIGHT - 1, GLYPH_WIDTH - 1]
    ]
    for (const [row, col] of corners) rows[row][col] = '0'
  }

  cache.set(key, rows)
  return rows
}

/** How wide a line is, in its own pixels, before the scale. */
export function pixelWidth(text: string, face: PixelFace = 'pocket'): number {
  if (!text.length) return 0
  const metrics = faceMetrics(face)
  return text.length * (metrics.width + metrics.gap) - metrics.gap
}

/** How tall a line is, in its own pixels, before the scale. */
export function pixelHeight(face: PixelFace = 'pocket'): number {
  return faceMetrics(face).height
}

export interface PixelOptions {
  scale: number
  face: PixelFace
  align: 'left' | 'center' | 'right'
  /** Where y points: the top of the line, or its middle. */
  baseline: 'top' | 'middle'
}

/**
 * Draws one line of pixel text. Consecutive pixels of a row go out as a single
 * rectangle: a line of dialogue is a few dozen fills, not a few hundred.
 */
export function drawPixelText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  options: PixelOptions
): void {
  const scale = Math.max(1, Math.round(options.scale))
  const metrics = faceMetrics(options.face)
  const width = pixelWidth(text, options.face) * scale
  let left = x
  if (options.align === 'center') left = x - width / 2
  else if (options.align === 'right') left = x - width
  const top = options.baseline === 'middle' ? y - (metrics.height * scale) / 2 : y
  const startX = Math.round(left)
  const startY = Math.round(top)

  let cursor = 0
  for (const character of text) {
    const rows = glyphOf(character, options.face)
    if (rows) {
      for (let row = 0; row < metrics.height; row++) {
        let run = 0
        for (let col = 0; col <= metrics.width; col++) {
          const ink = col < metrics.width && rows[row][col] === '1'
          if (ink) {
            run += 1
            continue
          }
          if (run > 0) {
            ctx.fillRect(
              startX + (cursor + col - run) * scale,
              startY + row * scale,
              run * scale,
              scale
            )
            run = 0
          }
        }
      }
    }
    cursor += metrics.width + metrics.gap
  }
}
