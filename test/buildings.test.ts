// The building presets: what the palette stamps onto the map, and the two doors
// that come with it, one on each side.

import { describe, expect, it } from 'vitest'

import {
  CHARACTERS,
  KIND_CATEGORY,
  TILE_INDEX,
  here,
  placeCharacter,
  portalAt,
  setTile,
  tileAt,
  type CharacterKind
} from '../src/shared/doc'
import {
  BUILDING_PRESETS,
  canStamp,
  doorOffset,
  findBuilding,
  stampBuilding
} from '../src/shared/buildings'
import { createProjectOfSize } from '../src/shared/starter-world'

function world(): ReturnType<typeof createProjectOfSize> {
  return createProjectOfSize({ name: 'Town', cols: 30, rows: 20, menu: true })
}

describe('asset categories', () => {
  it('puts every placeable kind on a shelf', () => {
    for (const kind of Object.keys(CHARACTERS) as CharacterKind[]) {
      expect(KIND_CATEGORY[kind]).toBeTruthy()
    }
    expect(KIND_CATEGORY.hero).toBe('character')
    expect(KIND_CATEGORY.chest).toBe('prop')
    expect(KIND_CATEGORY.boat).toBe('vehicle')
  })
})

describe('canStamp', () => {
  it('accepts empty grass and refuses the edge of the map', () => {
    const project = world()
    expect(canStamp(project, 'house', 15, 15)).toBe('ok')
    // The house door sits on the click, so the footprint hangs over the top.
    expect(canStamp(project, 'house', 15, 1)).toBe('outside')
    expect(canStamp(project, 'house', 1, 15)).toBe('outside')
  })

  it('refuses water, a standing character and an existing portal', () => {
    const project = world()
    setTile(here(project).map, 14, 14, TILE_INDEX.water)
    expect(canStamp(project, 'house', 15, 15)).toBe('blocked')

    const other = world()
    placeCharacter(other, 'cat', 14, 14)
    expect(canStamp(other, 'house', 15, 15)).toBe('blocked')

    const third = world()
    stampBuilding(third, 'house', 15, 15)
    expect(canStamp(third, 'house', 15, 15)).toBe('blocked')
  })
})

describe('stampBuilding', () => {
  it('paints the outside around the clicked door and leaves the door walkable', () => {
    const project = world()
    stampBuilding(project, 'house', 15, 15)
    const map = here(project).map
    // House is 5x4, door bottom centre: the footprint is (13,12)..(17,15).
    expect(tileAt(map, 13, 12)).toBe(TILE_INDEX.roof)
    expect(tileAt(map, 17, 13)).toBe(TILE_INDEX.roof)
    expect(tileAt(map, 13, 14)).toBe(TILE_INDEX.path)
    expect(tileAt(map, 13, 15)).toBe(TILE_INDEX.wall)
    expect(tileAt(map, 15, 15)).toBe(TILE_INDEX.grass)
    expect(portalAt(project, 15, 15)?.kind).toBe('door')
  })

  it('builds the inside as a scene of its own with a door on each side', () => {
    const project = world()
    const outside = here(project)
    const stamped = stampBuilding(project, 'house', 15, 15)
    expect(project.places).toHaveLength(2)

    const inside = project.places.find((place) => place.id === stamped.placeId)
    expect(inside).toBeTruthy()
    // The way back out: the inside door leads to the clicked cell.
    const back = inside?.portals[0]
    expect(back?.placeId).toBe(outside.id)
    expect(back?.toCol).toBe(15)
    expect(back?.toRow).toBe(15)

    const inDoor = outside.portals.find((portal) => portal.col === 15 && portal.row === 15)
    expect(inDoor?.placeId).toBe(stamped.placeId)
    // You come out in front of the inside door, not inside the wall.
    expect(inDoor?.toCol).toBe(back?.col)
    expect(inDoor?.toRow).toBe((back?.row ?? 0) - 1)
  })

  it('opens a cave with a cave portal, not a door', () => {
    const project = world()
    stampBuilding(project, 'cave', 15, 15)
    expect(portalAt(project, 15, 15)?.kind).toBe('cave')
  })

  it('gives every preset a door inside its own footprint', () => {
    for (const preset of BUILDING_PRESETS) {
      expect(preset.cols).toBeGreaterThan(0)
      const door = doorOffset(preset)
      expect(door.col).toBeGreaterThanOrEqual(0)
      expect(door.col).toBeLessThan(preset.cols)
      expect(door.row).toBe(preset.rows - 1)
      expect(findBuilding(preset.id)?.id).toBe(preset.id)
    }
  })

  it('refuses to stamp over the hero standing in the footprint', () => {
    const project = world()
    const hero = here(project).characters.find((one) => one.kind === 'hero')
    expect(hero).toBeTruthy()
    if (!hero) return
    expect(canStamp(project, 'house', hero.x, hero.y)).toBe('blocked')
    expect(project.places).toHaveLength(1)
  })
})
