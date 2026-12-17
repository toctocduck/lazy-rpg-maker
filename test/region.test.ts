// A rectangle of the map: copied, pasted and emptied. The hero is never part of
// it — there is one hero, and a copy of the player is not a copy of a thing.

import { describe, expect, it } from 'vitest'

import {
  TILE_INDEX,
  characterAt,
  duplicatePlace,
  here,
  placeCharacter,
  portalAt,
  setTile,
  tileAt
} from '../src/shared/doc'
import { boxOf, clearRegion, copyRegion, pasteRegion } from '../src/shared/region'
import { createProjectOfSize } from '../src/shared/starter-world'

function town(): ReturnType<typeof createProjectOfSize> {
  return createProjectOfSize({ name: 'Town', cols: 20, rows: 15, menu: false })
}

describe('a rectangle of the map', () => {
  it('keeps itself inside the map, whichever corners were dragged', () => {
    const project = town()
    const box = boxOf(here(project), { col: -3, row: 12 }, { col: 4, row: 30 })
    expect(box).toEqual({ col: 0, row: 12, cols: 5, rows: 3 })
  })

  it('carries the ground, the people and the doors', () => {
    const project = town()
    const place = here(project)
    setTile(place.map, 2, 2, TILE_INDEX.stone)
    setTile(place.map, 3, 2, TILE_INDEX.path)
    placeCharacter(project, 'cat', 2, 2)
    place.portals.push({
      id: 'g1',
      kind: 'door',
      col: 3,
      row: 2,
      toCol: 8,
      toRow: 8,
      toDirection: 'down',
      transition: null,
      sceneId: null,
      placeId: null
    })

    const region = copyRegion(place, { col: 2, row: 2, cols: 2, rows: 1 })
    expect(region.ground).toEqual([TILE_INDEX.stone, TILE_INDEX.path])
    expect(region.characters).toHaveLength(1)
    expect(region.characters[0].character.kind).toBe('cat')
    expect(region.portals).toHaveLength(1)
    // The hero standing in the middle of the map is not part of any copy.
    expect(region.characters.some((one) => one.character.kind === 'hero')).toBe(false)
  })

  it('puts the copy down with new names, and the doors lead where they led', () => {
    const project = town()
    const place = here(project)
    setTile(place.map, 2, 2, TILE_INDEX.stone)
    const cat = placeCharacter(project, 'cat', 2, 2)
    place.portals.push({
      id: 'g1',
      kind: 'door',
      col: 2,
      row: 2,
      toCol: 8,
      toRow: 8,
      toDirection: 'down',
      transition: null,
      sceneId: null,
      placeId: 'p9'
    })

    const region = copyRegion(place, { col: 2, row: 2, cols: 1, rows: 1 })
    pasteRegion(project, region, 10, 10)

    expect(tileAt(place.map, 10, 10)).toBe(TILE_INDEX.stone)
    const pasted = characterAt(project, 10, 10)
    expect(pasted?.kind).toBe('cat')
    expect(pasted?.id).not.toBe(cat.id)
    const door = portalAt(project, 10, 10)
    expect(door?.id).not.toBe('g1')
    expect(door?.placeId).toBe('p9')
    expect(door?.toCol).toBe(8)
    // Nothing leaked: the cat in the copy is its own cat.
    expect(place.characters.filter((one) => one.kind === 'cat')).toHaveLength(2)
    expect(pasted).not.toBe(cat)
  })

  it('keeps what fits when the block lands on the edge of the map', () => {
    const project = town()
    const place = here(project)
    const region = copyRegion(place, { col: 1, row: 1, cols: 3, rows: 3 })
    const written = pasteRegion(project, region, 19, 14)
    expect(written).toBe(1)
  })

  it('empties a rectangle back to grass, and leaves the hero alone', () => {
    const project = town()
    const place = here(project)
    setTile(place.map, 5, 5, TILE_INDEX.stone)
    placeCharacter(project, 'cat', 5, 5)
    place.portals.push({
      id: 'g1',
      kind: 'door',
      col: 5,
      row: 5,
      toCol: 1,
      toRow: 1,
      toDirection: 'down',
      transition: null,
      sceneId: null,
      placeId: null
    })
    const hero = place.characters.find((one) => one.kind === 'hero')

    clearRegion(project, { col: 4, row: 4, cols: 3, rows: 3 })

    expect(tileAt(place.map, 5, 5)).toBe(0)
    expect(characterAt(project, 5, 5)).toBeNull()
    expect(portalAt(project, 5, 5)).toBeNull()
    expect(place.characters.some((one) => one.id === hero?.id)).toBe(true)
  })
})

describe('a copy of a scene', () => {
  it('brings its people and doors, with names of its own', () => {
    const project = town()
    const source = here(project)
    source.name = 'The house'
    setTile(source.map, 3, 3, TILE_INDEX.stone)
    const cat = placeCharacter(project, 'cat', 3, 3)
    source.portals.push({
      id: 'g1',
      kind: 'door',
      col: 4,
      row: 4,
      toCol: 1,
      toRow: 1,
      toDirection: 'down',
      transition: null,
      sceneId: null,
      placeId: null
    })

    const copy = duplicatePlace(project, source.id)
    expect(copy).not.toBeNull()
    expect(copy?.id).not.toBe(source.id)
    expect(copy?.name).toContain('The house')
    expect(copy?.name).toContain('copy')
    expect(tileAt(copy!.map, 3, 3)).toBe(TILE_INDEX.stone)
    expect(copy?.characters.some((one) => one.kind === 'hero')).toBe(true)
    const copiedCat = copy?.characters.find((one) => one.kind === 'cat')
    expect(copiedCat?.id).not.toBe(cat.id)
    expect(copy?.portals[0].id).not.toBe('g1')
    // The copy lands right after the scene it came from.
    const order = project.places.map((one) => one.id)
    expect(order.indexOf(copy!.id)).toBe(order.indexOf(source.id) + 1)
    // Two scenes, two lives: painting the copy does not paint the original.
    setTile(copy!.map, 3, 3, TILE_INDEX.water)
    expect(tileAt(source.map, 3, 3)).toBe(TILE_INDEX.stone)
  })
})
