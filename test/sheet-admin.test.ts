// Managing sprite sheets after the import: rename is a plain field, but
// duplicate and remove are project operations — a copy gets a new id and keeps
// the pixels, and a removed sheet must not leave characters pointing at a hole.

import { describe, expect, it } from 'vitest'

import {
  MAX_ASSETS,
  checkProject,
  duplicateSheet,
  findSheet,
  placeCharacter,
  removeSheet,
  type Project,
  type Sheet
} from '../src/shared/doc'
import { createProjectOfSize } from '../src/shared/starter-world'

const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='

function world(): Project {
  const project = createProjectOfSize({ name: 'Town', cols: 20, rows: 15, menu: true })
  const sheet: Sheet = { id: 'a1', name: 'Blob', kind: 'walker', png: PNG, feet: { x: 5, y: 18, w: 6, h: 6 } }
  project.assets.push(sheet)
  return project
}

describe('sprite sheet admin', () => {
  it('duplicates a sheet: new id, copy in the name, same pixels and shape', () => {
    const project = world()
    const copy = duplicateSheet(project, 'a1')
    expect(copy).not.toBeNull()
    expect(project.assets).toHaveLength(2)
    expect(copy?.id).not.toBe('a1')
    expect(copy?.name).toBe('Blob (copy)')
    expect(copy?.png).toBe(PNG)
    expect(copy?.kind).toBe('walker')
    expect(copy?.feet).toEqual({ x: 5, y: 18, w: 6, h: 6 })
    // The original is untouched, and the copy does not share the feet object.
    expect(findSheet(project, 'a1')?.name).toBe('Blob')
    if (copy) copy.feet.x = 1
    expect(findSheet(project, 'a1')?.feet.x).toBe(5)
  })

  it('refuses to duplicate past the asset limit', () => {
    const project = world()
    while (project.assets.length < MAX_ASSETS) {
      project.assets.push({ id: `x${project.assets.length}`, name: 'x', kind: 'prop', png: PNG, feet: { x: 0, y: 0, w: 1, h: 1 } })
    }
    expect(duplicateSheet(project, 'a1')).toBeNull()
    expect(project.assets).toHaveLength(MAX_ASSETS)
  })

  it('duplicating twice gives two distinct ids', () => {
    const project = world()
    const first = duplicateSheet(project, 'a1')
    const second = duplicateSheet(project, 'a1')
    expect(first?.id).not.toBe(second?.id)
    expect(new Set(project.assets.map((s) => s.id)).size).toBe(project.assets.length)
  })

  it('removing a sheet clears every reference to it', () => {
    const project = world()
    const farmer = placeCharacter(project, 'farmer', 5, 5)
    farmer.sheetId = 'a1'
    farmer.combatSheetId = 'a1'
    const mage = placeCharacter(project, 'mage', 7, 5)
    mage.sheetId = 'a2' // a sheet that does not exist: normalize drops it, removeSheet must not touch it
    removeSheet(project, 'a1')
    expect(project.assets).toHaveLength(0)
    expect(farmer.sheetId).toBeNull()
    expect(farmer.combatSheetId).toBeNull()
    expect(mage.sheetId).toBe('a2')
    expect(checkProject(project).some((issue) => issue.level === 'error')).toBe(false)
  })

  it('removing a sheet nobody wears changes nothing but the list', () => {
    const project = world()
    const farmer = placeCharacter(project, 'farmer', 5, 5)
    removeSheet(project, 'a1')
    expect(project.assets).toHaveLength(0)
    expect(farmer.sheetId).toBeNull()
    expect(checkProject(project)).toEqual([])
  })

  it('duplicating a sheet that does not exist returns null', () => {
    const project = world()
    expect(duplicateSheet(project, 'nope')).toBeNull()
    expect(project.assets).toHaveLength(1)
  })
})
