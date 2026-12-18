// A line of ground, painted in one gesture.
//
// The brush is right for drawing and wrong for a wall: a road, a row of railing or
// the wall of a cave is a line, and forty presses for one is the work this program
// exists to remove. The stroke is chosen by dragging, so it has to be able to take
// back the line it drew a moment ago and draw another one instead.

import { describe, expect, it } from 'vitest'

import { createMap, TILE_INDEX, tileAt } from '../src/shared/doc'
import { beginLine, lineCells, lineTo } from '../src/shared/stroke'

describe('the cells of a line', () => {
  it('includes both ends, and no more than it needs', () => {
    expect(lineCells({ col: 2, row: 3 }, { col: 5, row: 3 })).toEqual([
      { col: 2, row: 3 },
      { col: 3, row: 3 },
      { col: 4, row: 3 },
      { col: 5, row: 3 }
    ])
  })

  it('is the same line read from either end', () => {
    const there = lineCells({ col: 2, row: 7 }, { col: 9, row: 2 })
    const back = lineCells({ col: 9, row: 2 }, { col: 2, row: 7 })
    expect(back).toEqual([...there].reverse())
  })

  it('steps one cell at a time, diagonally as well', () => {
    const cells = lineCells({ col: 0, row: 0 }, { col: 3, row: 3 })
    expect(cells).toEqual([
      { col: 0, row: 0 },
      { col: 1, row: 1 },
      { col: 2, row: 2 },
      { col: 3, row: 3 }
    ])
    // Every step is a neighbour: no gaps to fall through.
    for (let i = 1; i < cells.length; i++) {
      const stepCol = Math.abs(cells[i].col - cells[i - 1].col)
      const stepRow = Math.abs(cells[i].row - cells[i - 1].row)
      expect(Math.max(stepCol, stepRow)).toBe(1)
    }
  })

  it('is one cell when the drag did not move', () => {
    expect(lineCells({ col: 4, row: 4 }, { col: 4, row: 4 })).toEqual([{ col: 4, row: 4 }])
  })
})

describe('a stroke of ground', () => {
  it('paints the line it was dragged along', () => {
    const map = createMap(12, 8)
    const stroke = beginLine({ col: 2, row: 3 }, TILE_INDEX.wall)
    lineTo(map, stroke, { col: 6, row: 3 })
    for (let col = 2; col <= 6; col++) expect(tileAt(map, col, 3), `col ${col}`).toBe(TILE_INDEX.wall)
    expect(tileAt(map, 7, 3)).toBe(0)
  })

  it('puts back what the last try painted, so a stroke leaves no trail', () => {
    const map = createMap(12, 8)
    const stroke = beginLine({ col: 2, row: 3 }, TILE_INDEX.wall)
    lineTo(map, stroke, { col: 8, row: 3 })
    // The pointer turns down: the row it drew a moment ago is ground again.
    lineTo(map, stroke, { col: 2, row: 6 })
    for (let col = 3; col <= 8; col++) expect(tileAt(map, col, 3), `col ${col}`).toBe(0)
    for (let row = 3; row <= 6; row++) expect(tileAt(map, 2, row), `row ${row}`).toBe(TILE_INDEX.wall)
  })

  it('keeps the ground outside the map out of it', () => {
    const map = createMap(6, 4)
    const stroke = beginLine({ col: 1, row: 1 }, TILE_INDEX.stone)
    lineTo(map, stroke, { col: 40, row: 1 })
    // Everything that landed on the map is stone, and nothing was written outside.
    for (let col = 1; col < 6; col++) expect(tileAt(map, col, 1)).toBe(TILE_INDEX.stone)
    expect(map.ground.length).toBe(6 * 4)
  })

  it('paints over one ground and back to it, with the same stroke', () => {
    const map = createMap(8, 6)
    const stroke = beginLine({ col: 0, row: 5 }, TILE_INDEX.path)
    lineTo(map, stroke, { col: 7, row: 5 })
    lineTo(map, stroke, { col: 0, row: 5 })
    expect(tileAt(map, 5, 5)).toBe(0)
    expect(tileAt(map, 0, 5)).toBe(TILE_INDEX.path)
  })
})
