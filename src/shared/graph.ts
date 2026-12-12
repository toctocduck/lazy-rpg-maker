// Where the cards go on the map of a story.
//
// A layered layout, written here because the map of a small game is small: put
// every node in a column by how far it is from the beginning, then order the
// columns so the lines cross as little as possible. No forces, no randomness, no
// library: the same graph always gives the same picture, which is what makes a
// layout testable and a screenshot worth comparing.

export interface GraphEdge {
  from: string
  to: string
}

export interface GraphPlace {
  col: number
  row: number
}

export interface GraphLayout {
  /** Where each node sits, in columns and rows of a grid. */
  at: Record<string, GraphPlace>
  cols: number
  rows: number
}

/** How many times the columns are reordered. Four is enough to settle. */
const SWEEPS = 4

/**
 * Places the nodes: `ids` in the order a person wants to see them, `edges` as
 * pairs. Nodes nobody points at are roots, and a node in a loop keeps the place
 * its shortest honest path gives it, so a cycle cannot make the layout spin.
 */
export function layoutGraph(ids: string[], edges: GraphEdge[]): GraphLayout {
  const known = new Set(ids)
  const links = edges.filter((edge) => known.has(edge.from) && known.has(edge.to))
  const next = new Map<string, string[]>()
  const before = new Map<string, string[]>()
  for (const id of ids) {
    next.set(id, [])
    before.set(id, [])
  }
  for (const edge of links) {
    if (edge.from === edge.to) continue
    next.get(edge.from)?.push(edge.to)
    before.get(edge.to)?.push(edge.from)
  }

  // A loop is a loop: one arrow of it is cut, so the ranks below are ranks of a
  // graph that goes one way. The arrow is drawn all the same, it just does not
  // decide where the cards go.
  const cut = new Set<number>()
  const colour = new Map<string, 1 | 2>()
  for (const start of ids) {
    if (colour.has(start)) continue
    colour.set(start, 1)
    const stack: Array<{ id: string; at: number }> = [{ id: start, at: 0 }]
    while (stack.length) {
      const frame = stack[stack.length - 1]
      const near = next.get(frame.id) ?? []
      if (frame.at >= near.length) {
        colour.set(frame.id, 2)
        stack.pop()
        continue
      }
      const to = near[frame.at]
      frame.at += 1
      const mark = colour.get(to)
      if (mark === 1) {
        // Back to a node we are still inside: this arrow closes the loop.
        const index = links.findIndex((edge) => edge.from === frame.id && edge.to === to)
        if (index >= 0) cut.add(index)
        continue
      }
      if (mark === 2) continue
      colour.set(to, 1)
      stack.push({ id: to, at: 0 })
    }
  }

  // Ranks: the longest path from a root, found by relaxing until nothing moves.
  const rank = new Map<string, number>(ids.map((id) => [id, 0]))
  for (let round = 0; round < ids.length; round++) {
    let moved = false
    links.forEach((edge, index) => {
      if (cut.has(index) || edge.from === edge.to) return
      const from = rank.get(edge.from) ?? 0
      const to = rank.get(edge.to) ?? 0
      if (to < from + 1) {
        rank.set(edge.to, from + 1)
        moved = true
      }
    })
    if (!moved) break
  }

  // Columns, and within a column the order a person wrote them in.
  const cols = Math.max(1, ...[...rank.values()].map((value) => value + 1))
  const columns: string[][] = Array.from({ length: cols }, () => [])
  for (const id of ids) columns[rank.get(id) ?? 0].push(id)

  // Barycentre sweeps: each column is sorted by the average row of the nodes it
  // is connected to in the column beside it. Ties keep their order, so the
  // result never depends on how a sort happens to be implemented.
  for (let sweep = 0; sweep < SWEEPS; sweep++) {
    const down = sweep % 2 === 0
    const order = down ? [...columns.keys()] : [...columns.keys()].reverse()
    for (const col of order) {
      const from = down ? before : next
      const neighbourRow = new Map<string, number>()
      const side = down ? col - 1 : col + 1
      if (!columns[side]) continue
      columns[side].forEach((id, row) => neighbourRow.set(id, row))
      const weight = new Map<string, number>()
      columns[col].forEach((id, index) => {
        const near = (from.get(id) ?? []).filter((one) => neighbourRow.has(one))
        const sum = near.reduce((total, one) => total + (neighbourRow.get(one) ?? 0), 0)
        // A node with nothing beside it keeps the place it already had.
        weight.set(id, near.length ? sum / near.length : index)
      })
      columns[col].sort((a, b) => (weight.get(a) ?? 0) - (weight.get(b) ?? 0))
    }
  }

  const at: Record<string, GraphPlace> = {}
  let rows = 1
  columns.forEach((column, col) => {
    column.forEach((id, row) => {
      at[id] = { col, row }
    })
    rows = Math.max(rows, column.length)
  })
  return { at, cols, rows }
}
