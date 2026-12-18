// @vitest-environment happy-dom
//
// A thing let go on the map is a left press on the cell it landed on: no second
// gesture, and the stroke is closed before it begins.

import { describe, expect, it } from 'vitest'

import { MapEditor, type EditorHost, type Tool } from '../src/renderer/src/editor'
import { createEmptyProject } from '../src/shared/starter-world'
import { here, tileAt, type Project } from '../src/shared/doc'

interface Recorded {
  placed: Array<{ col: number; row: number }>
  began: number
  ended: number
  changed: number
  dropped: string[]
  picked: string[]
}

function makeHost(project: Project, tool: Tool, picked: number): { host: EditorHost; calls: Recorded } {
  const calls: Recorded = { placed: [], began: 0, ended: 0, changed: 0, dropped: [], picked: [] }
  const host: EditorHost = {
    project: () => project,
    tool: () => tool,
    pickedTile: () => picked,
    pickGroundAt: (cell) => calls.picked.push(`${cell.col},${cell.row}`),
    pickedKind: () => 'farmer',
    pickedBuilding: () => null,
    stampAt: () => {},
    placeAt: (cell) => calls.placed.push(cell),
    dropItem: (item) => calls.dropped.push(item.what),
    pickedSheet: () => null,
    portalStart: () => null,
    setPortalStart: () => {},
    openPortalWizard: () => {},
    closePortal: () => {},
    selectedPortalId: () => null,
    selectPortal: () => {},
    selectedZoneId: () => null,
    selectZone: () => {},
    addZone: () => {},
    selectedId: () => null,
    select: () => {},
    contextMenu: () => {},
    begin: () => {
      calls.began++
    },
    end: () => {
      calls.ended++
    },
    changed: () => {
      calls.changed++
    },
    cursor: () => {}
  }
  return { host, calls }
}

function makeEditor(host: EditorHost): MapEditor {
  const canvas = document.createElement('canvas')
  document.body.append(canvas)
  return new MapEditor(canvas, host)
}

describe('a thing let go on the map', () => {
  it('is a left press on the cell under the point', () => {
    const project = createEmptyProject()
    const { host, calls } = makeHost(project, 'character', 1)
    const editor = makeEditor(host)

    // No fit, no zoom, no offset: a point is world pixels over 16.
    const cell = editor.dropAt(24, 40)
    expect(cell).toEqual({ col: 1, row: 2 })
    expect(calls.placed).toEqual([{ col: 1, row: 2 }])
    // Placing a character is a whole step of its own: no stroke left open.
    expect(calls.ended).toBe(0)
  })

  it('paints the ground when a ground is what was carried', () => {
    const project = createEmptyProject()
    const { host, calls } = makeHost(project, 'brush', 3)
    const editor = makeEditor(host)

    editor.dropAt(24, 40)
    expect(calls.began).toBe(1)
    // The stroke a drop opens is closed at once: one undo step, not half of one.
    expect(calls.ended).toBe(1)
    expect(tileAt(here(project).map, 1, 2)).toBe(3)
  })

  it('does nothing when it lands outside the map', () => {
    const project = createEmptyProject()
    const { host, calls } = makeHost(project, 'character', 1)
    const editor = makeEditor(host)

    const cell = editor.dropAt(100000, 100000)
    expect(cell.col).toBeGreaterThan(1000)
    expect(calls.placed).toEqual([])
    expect(calls.began).toBe(0)
  })
})

// The two tools that came later: the picker and the line. Both are the same press
// the drop makes, so the same harness holds them.
describe('the picker and the line', () => {
  it('takes the ground of the cell as the brush, and paints nothing', () => {
    const project = createEmptyProject()
    const { host, calls } = makeHost(project, 'pick', 9)
    const editor = makeEditor(host)

    editor.dropAt(24, 40)
    expect(calls.picked).toEqual(['1,2'])
    expect(calls.began).toBe(0)
    expect(tileAt(here(project).map, 1, 2)).toBe(0)
  })

  it('opens and closes one stroke when the line is a single cell', () => {
    const project = createEmptyProject()
    const { host, calls } = makeHost(project, 'line', 3)
    const editor = makeEditor(host)

    editor.dropAt(48, 24)
    expect(calls.began).toBe(1)
    expect(calls.ended).toBe(1)
    expect(tileAt(here(project).map, 3, 1)).toBe(3)
  })
})
