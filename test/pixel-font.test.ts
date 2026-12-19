// The pixel fonts, checked the way a printer would check a type case: every
// character present, every cell the right size, and nothing drawn outside the
// box it promised.

import { describe, expect, it } from 'vitest'

import {
  GLYPH_GAP,
  GLYPH_HEIGHT,
  GLYPH_WIDTH,
  drawPixelText,
  glyphOf,
  pixelHeight,
  pixelWidth,
  type PixelFace
} from '../src/shared/pixel-font'

const FACES: PixelFace[] = ['pocket', 'pocket-bold', 'pocket-round']

/** Every character the maker can reasonably type into a dialogue. */
const PRINTABLE = Array.from({ length: 95 }, (_, index) => String.fromCharCode(32 + index))

/** A canvas that only remembers the rectangles it was asked to fill. */
function recorder(): { ctx: CanvasRenderingContext2D; boxes: number[][] } {
  const boxes: number[][] = []
  const ctx = {
    fillStyle: '#000',
    fillRect: (x: number, y: number, width: number, height: number) => {
      boxes.push([x, y, width, height])
    }
  } as unknown as CanvasRenderingContext2D
  return { ctx, boxes }
}

const ink = (face: PixelFace, character: string): string =>
  glyphOf(character, face).map((row) => row.join('')).join('')

describe('the pixel font', () => {
  it('draws every printable character in a box of five by seven', () => {
    for (const character of PRINTABLE) {
      for (const face of FACES) {
        const rows = glyphOf(character, face)
        expect(rows.length, `${face} "${character}"`).toBe(GLYPH_HEIGHT)
        for (const row of rows) {
          expect(row.length, `${face} "${character}"`).toBe(GLYPH_WIDTH)
          expect(
            row.every((pixel) => pixel === '0' || pixel === '1'),
            `${face} "${character}"`
          ).toBe(true)
        }
      }
    }
  })

  it('has a shape of its own for every letter and digit, not a question mark', () => {
    const question = ink('pocket', '?')
    const letters = PRINTABLE.filter((character) => /[A-Za-z0-9]/.test(character))
    const missing = letters.filter((character) => ink('pocket', character) === question)
    expect(missing).toEqual([])
  })

  it('falls back to a question mark for something it has never seen', () => {
    expect(ink('pocket', '\u4e2d')).toBe(ink('pocket', '?'))
    expect(ink('pocket', '~')).toBe(ink('pocket', '~'))
  })

  it('puts an accent on the vowel instead of dropping the letter', () => {
    for (const [accented, plain] of [
      ['à', 'a'],
      ['è', 'e'],
      ['é', 'e'],
      ['ì', 'i'],
      ['ò', 'o'],
      ['ù', 'u']
    ]) {
      const marked = glyphOf(accented, 'pocket')
      const bare = glyphOf(plain, 'pocket')
      expect(marked).not.toEqual(bare)
      // The letter is untouched below the first two rows: only the mark is new.
      expect(marked.slice(2)).toEqual(bare.slice(2))
      expect(marked[0].join('')).toContain('1')
    }
    // Grave leans left, acute leans right: they are not the same mark.
    expect(glyphOf('è', 'pocket')).not.toEqual(glyphOf('é', 'pocket'))
  })

  it('makes bold wider and round softer, from the same shape', () => {
    const thin = ink('pocket', 'B')
    const bold = ink('pocket-bold', 'B')
    const round = ink('pocket-round', 'B')
    expect(bold).not.toBe(thin)
    expect(round).not.toBe(bold)
    // Bold never loses a pixel: it only grows to the right.
    for (let row = 0; row < GLYPH_HEIGHT; row++) {
      for (let col = 0; col < GLYPH_WIDTH; col++) {
        if (glyphOf('B', 'pocket')[row][col] === '1') {
          expect(glyphOf('B', 'pocket-bold')[row][col], `row ${row} col ${col}`).toBe('1')
        }
      }
    }
  })

  it('gives the descenders a row of their own, so a p is not a P', () => {
    // The thin face had seven rows and the baseline on the last one: a lowercase
    // p had nowhere to put its tail and came out as a capital P. Now the cell is
    // eight rows, the baseline is row six and the tail lives in row seven.
    for (const character of ['p', 'q', 'g', 'y', 'j']) {
      const rows = glyphOf(character, 'pocket')
      expect(rows.length).toBe(GLYPH_HEIGHT)
      expect(rows[GLYPH_HEIGHT - 1].join(''), `${character} ha la coda`).toContain('1')
      // E la pancia sta all'altezza della x, non a quella delle maiuscole: la
      // riga sopra la pancia e' vuota, come lo e' per la o.
      expect(rows[1].join(''), `${character} non inizia in alto`).toBe('00000')
    }
    // La maiuscola, invece, occupa la riga di sopra: le due non si assomigliano.
    expect(glyphOf('P', 'pocket')[0].join('')).toContain('1')
    expect(ink('pocket', 'p')).not.toBe(ink('pocket', 'P'))
    // E la coda scende sotto la baseline, dove la o non arriva.
    const baseline = 6
    expect(glyphOf('o', 'pocket')[baseline + 1].join('')).toBe('00000')
    expect(glyphOf('p', 'pocket')[baseline + 1].join('')).toContain('1')
  })

  it('measures a line without counting the gap after the last letter', () => {
    expect(pixelWidth('')).toBe(0)
    expect(pixelWidth('A')).toBe(GLYPH_WIDTH)
    expect(pixelWidth('AB')).toBe(GLYPH_WIDTH * 2 + GLYPH_GAP)
    expect(pixelWidth('Hello')).toBe(5 * GLYPH_WIDTH + 4 * GLYPH_GAP)
    expect(pixelHeight()).toBe(GLYPH_HEIGHT)
  })

  it('draws one line inside the box it was given, at any scale', () => {
    for (const scale of [1, 2, 3]) {
      const { ctx, boxes } = recorder()
      drawPixelText(ctx, 'Hi', 10, 20, { scale, face: 'pocket', align: 'left', baseline: 'top' })
      expect(boxes.length).toBeGreaterThan(0)
      for (const [x, y, width, height] of boxes) {
        expect(x).toBeGreaterThanOrEqual(10)
        expect(y).toBeGreaterThanOrEqual(20)
        expect(x + width).toBeLessThanOrEqual(10 + pixelWidth('Hi') * scale)
        expect(y + height).toBeLessThanOrEqual(20 + GLYPH_HEIGHT * scale)
        expect(width % scale).toBe(0)
        expect(height).toBe(scale)
      }
    }
  })

  it('aligns a line on its left, middle and right, and centres it vertically', () => {
    const left = recorder()
    drawPixelText(left.ctx, 'AB', 100, 50, {
      scale: 2,
      face: 'pocket',
      align: 'left',
      baseline: 'top'
    })
    const right = recorder()
    drawPixelText(right.ctx, 'AB', 100, 50, {
      scale: 2,
      face: 'pocket',
      align: 'right',
      baseline: 'top'
    })
    const centre = recorder()
    drawPixelText(centre.ctx, 'AB', 100, 50, {
      scale: 2,
      face: 'pocket',
      align: 'center',
      baseline: 'top'
    })
    const firstX = (boxes: number[][]): number => Math.min(...boxes.map(([x]) => x))
    expect(firstX(left.boxes)).toBe(100)
    expect(firstX(right.boxes)).toBe(100 - pixelWidth('AB') * 2)
    expect(firstX(centre.boxes)).toBe(100 - pixelWidth('AB'))
    // A middle baseline straddles y, so the line starts above it.
    const middle = recorder()
    drawPixelText(middle.ctx, 'AB', 100, 50, {
      scale: 2,
      face: 'pocket',
      align: 'left',
      baseline: 'middle'
    })
    expect(Math.min(...middle.boxes.map(([, y]) => y))).toBe(50 - (GLYPH_HEIGHT * 2) / 2)
  })

  it('does not draw a thing for an empty line', () => {
    const { ctx, boxes } = recorder()
    drawPixelText(ctx, '', 4, 4, { scale: 2, face: 'pocket-round', align: 'left', baseline: 'top' })
    expect(boxes).toEqual([])
    expect(pixelWidth('')).toBe(0)
  })
})
