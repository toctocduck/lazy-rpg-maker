// The shelves a maker builds out of the palette: what is kept, what is dropped
// when it is read back, and what happens to a shelf when a thing leaves the world.
//
// A shelf is a way of reaching things, never the place they live: the tests below
// hold that line, because a drawer that owns its contents loses them twice.

import { describe, expect, it } from 'vitest'

import {
  MAX_ASSET_GROUPS,
  MAX_GROUP_ITEMS,
  addAssetGroup,
  cloneProject,
  normalizeProject,
  projectsEqual,
  removeAssetGroup,
  removeSheet,
  renameAssetGroup,
  sheetItem,
  sheetOfItem,
  toggleGroupItem,
  type Project
} from '../src/shared/doc'

const PNG = 'data:image/png;base64,iVBORw0KGgoAAAANSUhEUg=='

/** A world with one imported sheet called Beast, which the shelves can hold. */
function world(extra: Record<string, unknown> = {}): Project {
  return normalizeProject({
    format: 'lazy-rpg-maker',
    name: 'Shelves',
    assets: [{ id: 'sheet1', name: 'Beast', kind: 'walker', png: PNG }],
    ...extra
  })
}

describe('a world written before there were shelves', () => {
  it('opens with none, and nothing to migrate', () => {
    const project = world()
    expect(project.assetGroups).toEqual([])
  })

  it('keeps the shelves it is given, name and things, in the order they want', () => {
    const project = world({
      assetGroups: [
        { id: 'grp1', name: 'Mushrooms', items: ['gem', sheetItem('sheet1')] },
        { id: 'grp2', name: 'Wood', items: ['tree'] }
      ]
    })
    expect(project.assetGroups.map((group) => group.name)).toEqual(['Mushrooms', 'Wood'])
    expect(project.assetGroups[0].items).toEqual(['gem', 'sheet:sheet1'])
  })
})

describe('what a shelf holds', () => {
  it('is a kind of character, or a sheet of the project', () => {
    expect(sheetOfItem(sheetItem('a1'))).toBe('a1')
    expect(sheetOfItem('gem')).toBeNull()
  })

  it('drops a kind the program no longer has, and a sheet that left the world', () => {
    const project = world({
      assetGroups: [
        {
          id: 'grp1',
          name: 'Mixed',
          items: ['gem', 'unicorn', sheetItem('sheet1'), sheetItem('sheet-gone')]
        }
      ]
    })
    expect(project.assetGroups[0].items).toEqual(['gem', 'sheet:sheet1'])
  })

  it('does not keep the same thing twice', () => {
    const project = world({
      assetGroups: [{ id: 'grp1', name: 'Twice', items: ['gem', 'gem', sheetItem('sheet1'), sheetItem('sheet1')] }]
    })
    expect(project.assetGroups[0].items).toEqual(['gem', 'sheet:sheet1'])
  })

  it('is a heading with no name is not read at all', () => {
    const project = world({
      assetGroups: [
        { id: 'grp1', name: '   ', items: ['gem'] },
        { id: 'grp2', name: 'Wood', items: [] }
      ]
    })
    expect(project.assetGroups.map((group) => group.name)).toEqual(['Wood'])
    // An empty shelf that does have a name is kept: it is a place waiting for
    // things, and a shelf that disappears when it is empty cannot be filled.
    expect(project.assetGroups[0].items).toEqual([])
  })

  it('gives two shelves the same id two different ones', () => {
    const project = world({
      assetGroups: [
        { id: 'same', name: 'One', items: [] },
        { id: 'same', name: 'Two', items: [] }
      ]
    })
    const ids = project.assetGroups.map((group) => group.id)
    expect(new Set(ids).size).toBe(2)
    expect(ids[1]).not.toBe('same')
  })
})

describe('the maker builds a shelf', () => {
  it('makes it empty, then the presses fill it', () => {
    const project = world()
    const group = addAssetGroup(project, '  Mushrooms  ')
    expect(group).not.toBeNull()
    expect(group?.name).toBe('Mushrooms')
    expect(group?.items).toEqual([])

    toggleGroupItem(project, group!.id, 'gem')
    toggleGroupItem(project, group!.id, sheetItem('sheet1'))
    expect(project.assetGroups[0].items).toEqual(['gem', 'sheet:sheet1'])
  })

  it('takes a thing off with the second press', () => {
    const project = world()
    const group = addAssetGroup(project, 'Mushrooms')!
    toggleGroupItem(project, group.id, 'gem')
    toggleGroupItem(project, group.id, 'gem')
    expect(project.assetGroups[0].items).toEqual([])
  })

  it('renames it, and a name of nothing leaves the old one', () => {
    const project = world()
    const group = addAssetGroup(project, 'Mushrooms')!
    renameAssetGroup(project, group.id, 'The wood')
    expect(project.assetGroups[0].name).toBe('The wood')
    renameAssetGroup(project, group.id, '   ')
    expect(project.assetGroups[0].name).toBe('The wood')
  })

  it('deletes it, and the things it held stay where they were', () => {
    const project = world()
    const group = addAssetGroup(project, 'Mushrooms')!
    toggleGroupItem(project, group.id, 'gem')
    removeAssetGroup(project, group.id)
    expect(project.assetGroups).toEqual([])
    // The gem is still a thing the palette places: the shelf was a reach, not a home.
    expect(project.assets.map((sheet) => sheet.id)).toEqual(['sheet1'])
  })

  it('stops at the number of shelves a column can show', () => {
    const project = world()
    for (let i = 0; i < MAX_ASSET_GROUPS; i += 1) expect(addAssetGroup(project, `Shelf ${i}`)).not.toBeNull()
    expect(addAssetGroup(project, 'One too many')).toBeNull()
    expect(project.assetGroups.length).toBe(MAX_ASSET_GROUPS)
  })

  it('stops filling a shelf at the number of things it can hold', () => {
    const project = world()
    const group = addAssetGroup(project, 'Everything')!
    const items = Array.from({ length: MAX_GROUP_ITEMS + 5 }, (_, i) => `kind-${i}`)
    // Only things that exist can go on a shelf: the count is held by the press,
    // and the reading back is what drops the rest.
    toggleGroupItem(project, group.id, 'gem')
    for (const item of items) toggleGroupItem(project, group.id, item)
    expect(project.assetGroups[0].items.length).toBeLessThanOrEqual(MAX_GROUP_ITEMS)
  })
})

describe('a shelf and the world around it', () => {
  it('is copied, not shared, so an undo does not reach into the shelf', () => {
    const project = world()
    const group = addAssetGroup(project, 'Mushrooms')!
    toggleGroupItem(project, group.id, 'gem')
    const copy = cloneProject(project)
    copy.assetGroups[0].items.push('tree')
    expect(project.assetGroups[0].items).toEqual(['gem'])
  })

  it('is a step of history when it changes', () => {
    const project = world()
    const before = cloneProject(project)
    addAssetGroup(project, 'Mushrooms')
    expect(projectsEqual(before, project)).toBe(false)
    expect(projectsEqual(project, cloneProject(project))).toBe(true)
  })

  it('loses the sprite that a deleted sheet was', () => {
    const project = world()
    const group = addAssetGroup(project, 'Mixed')!
    toggleGroupItem(project, group.id, 'gem')
    toggleGroupItem(project, group.id, sheetItem('sheet1'))
    removeSheet(project, 'sheet1')
    expect(project.assetGroups[0].items).toEqual(['gem'])
  })

  it('is written into the file and read back the same', () => {
    const project = world()
    const group = addAssetGroup(project, 'Mushrooms')!
    toggleGroupItem(project, group.id, sheetItem('sheet1'))
    const round = normalizeProject(JSON.parse(JSON.stringify(project)))
    expect(round.assetGroups).toEqual(project.assetGroups)
  })
})
