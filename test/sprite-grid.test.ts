// The sprites inside a picture: the cutting along the empty lines, and the
// whole number of times a sprite has to shrink to stand in a cell.

import { describe, expect, it } from 'vitest'

import { detectSprites, fitScale, guessGrid, type AlphaAt } from '../src/shared/sprite-grid'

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

/** A sheet of frames pressed edge to edge: no transparent line anywhere. */
function framed(cols: number, rows: number, cell: number): { alphaAt: AlphaAt; width: number; height: number } {
  const width = cols * cell
  const height = rows * cell
  const alphaAt: AlphaAt = (x, y) => {
    const fx = x % cell
    const fy = y % cell
    const index = Math.floor(y / cell) * cols + Math.floor(x / cell)
    // Every frame is a full cell with one transparent pixel, in a place that
    // belongs to the frame: frames differ, so this is animation and not paper.
    const notchX = index % cell
    const notchY = Math.floor(index / cols) % cell
    return fx === notchX && fy === notchY ? 0 : 255
  }
  return { alphaAt, width, height }
}

describe('a sheet of frames with no empty line at all', () => {
  it('is read as a grid of frames, at the step where the picture repeats', () => {
    const { alphaAt, width, height } = framed(4, 4, 8)
    expect(guessGrid(alphaAt, width, height)).toEqual({
      cols: 4,
      rows: 4,
      cellWidth: 8,
      cellHeight: 8
    })
  })

  it('is cut into its frames by the detector, cells whole and in reading order', () => {
    const { alphaAt, width, height } = framed(4, 4, 8)
    const sprites = detectSprites(alphaAt, width, height)
    expect(sprites).toHaveLength(16)
    expect(sprites[0]).toEqual({ x: 0, y: 0, w: 8, h: 8 })
    expect(sprites[5]).toEqual({ x: 8, y: 8, w: 8, h: 8 })
    expect(sprites[15]).toEqual({ x: 24, y: 24, w: 8, h: 8 })
  })

  it('is not a grid when every cell is the same pixel over and over', () => {
    const cell = 8
    const size = 32
    const alphaAt: AlphaAt = (x, y) => (x % cell === 0 && y % cell === 0 ? 0 : 255)
    expect(guessGrid(alphaAt, size, size)).toBeNull()
  })

  it('is not a grid when the picture does not repeat', () => {
    const { alphaAt } = picture([
      '........',
      '.####...',
      '.#..#...',
      '.####...',
      '........',
      '...##...',
      '...#....',
      '..#..#..'
    ])
    expect(guessGrid(alphaAt, 8, 8)).toBeNull()
  })
})
