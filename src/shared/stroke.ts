// A stroke of ground: a straight line of it, painted in one gesture.
//
// The brush paints a cell at a time, which is right for drawing and wrong for a
// wall, a road or a railing: forty presses for one row of stone is the sort of
// work this program exists to remove. The line is drawn while it is chosen, so
// what the maker sees under the pointer is the line they will get, and the cells
// the last try painted are put back before the next one.

import { inMap, setTile, tileAt, type GameMap } from './doc'

export interface Cell {
  col: number
  row: number
}

/** The cells between two of them, both ends included, in whole steps. */
export function lineCells(from: Cell, to: Cell): Cell[] {
  const cells: Cell[] = []
  let col = Math.round(from.col)
  let row = Math.round(from.row)
  const endCol = Math.round(to.col)
  const endRow = Math.round(to.row)
  const spanCol = Math.abs(endCol - col)
  const spanRow = -Math.abs(endRow - row)
  const stepCol = col < endCol ? 1 : -1
  const stepRow = row < endRow ? 1 : -1
  let error = spanCol + spanRow
  // The reckoning of a ruler on squared paper: one step at a time, and the error
  // deciding which way the step goes, so a diagonal is a line and not a stair.
  for (let guard = 0; guard < 4096; guard++) {
    cells.push({ col, row })
    if (col === endCol && row === endRow) break
    const twice = 2 * error
    if (twice >= spanRow) {
      error += spanRow
      col += stepCol
    }
    if (twice <= spanCol) {
      error += spanCol
      row += stepRow
    }
  }
  return cells
}

/** A line being drawn: where it started, what it paints, and what it overwrote. */
export interface LineStroke {
  from: Cell
  value: number
  /** The cells painted by the last try, with the ground they had before it. */
  painted: Array<Cell & { was: number }>
}

/** Starts a stroke of one ground, from one cell. */
export function beginLine(from: Cell, value: number): LineStroke {
  return { from: { col: from.col, row: from.row }, value, painted: [] }
}

/**
 * Paints the line from where the stroke started to this cell, and puts back what
 * the last one painted: a stroke still being chosen must not leave a trail of
 * every direction the pointer took on its way there.
 */
export function lineTo(map: GameMap, stroke: LineStroke, to: Cell): void {
  for (const cell of stroke.painted) setTile(map, cell.col, cell.row, cell.was)
  const painted: Array<Cell & { was: number }> = []
  for (const cell of lineCells(stroke.from, to)) {
    if (!inMap(map, cell.col, cell.row)) continue
    painted.push({ ...cell, was: tileAt(map, cell.col, cell.row) })
  }
  for (const cell of painted) setTile(map, cell.col, cell.row, stroke.value)
  stroke.painted = painted
}
