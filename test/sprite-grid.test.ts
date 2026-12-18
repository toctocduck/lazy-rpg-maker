// The sprites inside a picture: the cutting along the empty lines, and the
// whole number of times a sprite has to shrink to stand in a cell.

import { describe, expect, it } from 'vitest'

import { detectSprites, fitScale, type AlphaAt } from '../src/shared/sprite-grid'

/** A picture written as text: `#` is a pixel, `.` is nothing. */
function picture(rows: string[]): { alphaAt: AlphaAt; width: number; height: number } {
  const width = Math.max(...rows.map((row) => row.length))
  const height = rows.length
  const alphaAt: AlphaAt = (x, y) => (rows[y]?.[x] === '#' ? 255 : 0)
  return { alphaAt, width, height }
}

describe('finding the sprites in a picture', () => {
  it('cuts two sprites apart at the transparent column between them', () => {
    const { alphaAt, width, height } = picture([
      '##.##',
      '##.##',
      '##.##'
    ])
    expect(detectSprites(alphaAt, width, height)).toEqual([
      { x: 0, y: 0, w: 2, h: 3 },
      { x: 3, y: 0, w: 2, h: 3 }
    ])
  })

  it('cuts a grid of sprites row by row and column by column', () => {
    const { alphaAt, width, height } = picture([
      '##.##',
      '##.##',
      '.....',
      '##.##',
      '##.##'
    ])
    expect(detectSprites(alphaAt, width, height)).toEqual([
      { x: 0, y: 0, w: 2, h: 2 },
      { x: 3, y: 0, w: 2, h: 2 },
      { x: 0, y: 3, w: 2, h: 2 },
      { x: 3, y: 3, w: 2, h: 2 }
    ])
  })

  it('keeps sprites of different sizes, each in its own box', () => {
    const { alphaAt, width, height } = picture([
      '...####',
      '#..#..#',
      '#..####'
    ])
    expect(detectSprites(alphaAt, width, height)).toEqual([
      { x: 3, y: 0, w: 4, h: 3 },
      { x: 0, y: 1, w: 1, h: 2 }
    ])
  })

  it('keeps a sprite with a hole in it together', () => {
    const { alphaAt, width, height } = picture([
      '###.###',
      '#.#.#.#',
      '###.###'
    ])
    // The hole is inside the sprite, not a cut through it: two sprites, not four.
    expect(detectSprites(alphaAt, width, height)).toEqual([
      { x: 0, y: 0, w: 3, h: 3 },
      { x: 4, y: 0, w: 3, h: 3 }
    ])
  })

  it('reads one sprite with no empty lines as one sprite', () => {
    const { alphaAt, width, height } = picture(['###', '#.#', '###'])
    expect(detectSprites(alphaAt, width, height)).toEqual([{ x: 0, y: 0, w: 3, h: 3 }])
  })

  it('leaves a single pixel of dust behind, and keeps a thin line', () => {
    const { alphaAt, width, height } = picture([
      '#....#',
      '.....#',
      '.....'
    ])
    expect(detectSprites(alphaAt, width, height)).toEqual([{ x: 5, y: 0, w: 1, h: 2 }])
  })

  it('finds nothing in a picture of nothing', () => {
    const { alphaAt, width, height } = picture(['...', '...'])
    expect(detectSprites(alphaAt, width, height)).toEqual([])
    expect(detectSprites(() => 0, 0, 0)).toEqual([])
  })
})

describe('the whole number of times a sprite shrinks into a cell', () => {
  it('takes art already drawn at the size of a cell as it is', () => {
    expect(fitScale(16, 24)).toEqual({ scale: 1, width: 16, height: 24 })
    expect(fitScale(16, 16)).toEqual({ scale: 1, width: 16, height: 16 })
    expect(fitScale(9, 20)).toEqual({ scale: 1, width: 9, height: 20 })
  })

  it('brings 2x and 3x art down exactly', () => {
    expect(fitScale(32, 32)).toEqual({ scale: 2, width: 16, height: 16 })
    expect(fitScale(32, 48)).toEqual({ scale: 2, width: 16, height: 24 })
    expect(fitScale(48, 48)).toEqual({ scale: 3, width: 16, height: 16 })
    expect(fitScale(24, 32)).toEqual({ scale: 2, width: 12, height: 16 })
  })

  it('refuses a size no whole number can bring into the cell', () => {
    expect(fitScale(17, 17)).toBeNull()
    expect(fitScale(17, 24)).toBeNull()
    expect(fitScale(200, 200)).toBeNull()
    expect(fitScale(0, 16)).toBeNull()
  })
})
