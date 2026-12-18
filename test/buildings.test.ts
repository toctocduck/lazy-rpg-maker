// The building presets: what the palette stamps onto the map, and the two doors
// that come with it, one on each side.

import { describe, expect, it } from 'vitest'

import {
  CHARACTERS,
  KIND_CATEGORY,
  TILE_INDEX,
  canPlaceCharacter,
  checkProject,
  groundRepair,
  holeInBuilding,
  here,
  placeCharacter,
  placeCode,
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

  it('makes the stamped inside a sub-scene of the map, with a nested hex code', () => {
    const project = world()
    const home = here(project)
    const stamped = stampBuilding(project, 'house', 15, 15)
    const inner = project.places.find((place) => place.id === stamped.placeId)
    expect(inner?.parentId).toBe(home.id)
    expect(placeCode(project, home)).toBe('0001')
    expect(placeCode(project, inner!)).toBe('00010001')
    // A second building in the same map gets the next nested code.
    const second = stampBuilding(project, 'shop', 22, 15)
    const inner2 = project.places.find((place) => place.id === second.placeId)
    expect(placeCode(project, inner2!)).toBe('00010002')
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

  it('furnishes the default inside: a house opens onto windows, cabinet, TV, table and chairs', () => {
    const project = world()
    const stamped = stampBuilding(project, 'house', 15, 15)
    const inside = project.places.find((place) => place.id === stamped.placeId)
    const kinds = (inside?.characters ?? []).map((one) => one.kind)
    for (const expected of ['window', 'window', 'cabinet', 'tv', 'table', 'chair', 'chair']) {
      expect(kinds).toContain(expected)
    }
    // The windows hang on wall cells of the inside.
    const windowChar = inside?.characters.find((one) => one.kind === 'window')
    expect(windowChar).toBeTruthy()
    if (windowChar) {
      expect(tileAt(inside!.map, windowChar.x, windowChar.y)).toBe(TILE_INDEX.wall)
    }
  })
})

describe('where a decoration may be placed', () => {
  it('lets a tree stand on grass and refuse the water', () => {
    const project = world()
    setTile(here(project).map, 5, 5, TILE_INDEX.water)
    expect(canPlaceCharacter(project, 'tree', 10, 10)).toBe('ok')
    expect(canPlaceCharacter(project, 'tree', 5, 5)).toBe('land')
    expect(canPlaceCharacter(project, 'tree', 0, 0)).toBe('ok')
    setTile(here(project).map, 0, 0, TILE_INDEX.wall)
    expect(canPlaceCharacter(project, 'tree', 0, 0)).toBe('land')
  })

  it('lets a reef stand only in the water', () => {
    const project = world()
    setTile(here(project).map, 5, 5, TILE_INDEX.water)
    expect(canPlaceCharacter(project, 'reef', 5, 5)).toBe('ok')
    expect(canPlaceCharacter(project, 'reef', 10, 10)).toBe('water')
  })

  it('lets a window stand only on a wall or roof', () => {
    const project = world()
    setTile(here(project).map, 5, 5, TILE_INDEX.wall)
    setTile(here(project).map, 6, 5, TILE_INDEX.roof)
    expect(canPlaceCharacter(project, 'window', 5, 5)).toBe('ok')
    expect(canPlaceCharacter(project, 'window', 6, 5)).toBe('ok')
    expect(canPlaceCharacter(project, 'window', 10, 10)).toBe('building')
  })

  it('follows the moves rule: fish in water, horse on land, never the other way round', () => {
    const project = world()
    setTile(here(project).map, 5, 5, TILE_INDEX.water)
    // A fish on the lawn is refused, and a fish in the pond is fine.
    expect(canPlaceCharacter(project, 'fish', 10, 10)).toBe('water')
    expect(canPlaceCharacter(project, 'fish', 5, 5)).toBe('ok')
    // A horse on water is refused; a boat on the lawn is refused.
    expect(canPlaceCharacter(project, 'horse', 5, 5)).toBe('land')
    expect(canPlaceCharacter(project, 'boat', 10, 10)).toBe('water')
    expect(canPlaceCharacter(project, 'boat', 5, 5)).toBe('ok')
    // Nailed-down props stay on land; a 'both' person goes anywhere.
    expect(canPlaceCharacter(project, 'table', 5, 5)).toBe('land')
    expect(canPlaceCharacter(project, 'farmer', 5, 5)).toBe('ok')
  })
})

describe('the rules of the shelves, in the checks', () => {
  it('flags a vehicle that talks', () => {
    const project = world()
    const horse = placeCharacter(project, 'horse', 10, 10)
    horse.lines = ['Hello.']
    const keys = checkProject(project).map((issue) => issue.key)
    expect(keys).toContain('vehicle-talks')
  })

  it('flags an NPC that is ridden and a water vehicle that does not float', () => {
    const project = world()
    const farmer = placeCharacter(project, 'farmer', 10, 10)
    farmer.ride = { speed: 2, floats: false }
    const boat = placeCharacter(project, 'boat', 12, 12)
    boat.ride = { speed: 2, floats: false }
    const keys = checkProject(project).map((issue) => issue.key)
    expect(keys).toContain('npc-ridden')
    expect(keys).toContain('vehicle-sinks')
  })

  it('flags a decoration standing on the wrong ground', () => {
    const project = world()
    setTile(here(project).map, 5, 5, TILE_INDEX.water)
    placeCharacter(project, 'tree', 5, 5)
    const keys = checkProject(project).map((issue) => issue.key)
    expect(keys).toContain('decoration-wrong-ground')
  })

  it('flags a tree painted inside a building, and says where the hole is', () => {
    const project = world()
    // A house is roof on top and wall at the bottom: a tree in the middle of the
    // roof leaves the lawn it grows on showing through.
    stampBuilding(project, 'house', 15, 15)
    setTile(here(project).map, 15, 12, TILE_INDEX.tree)
    const issue = checkProject(project).find((one) => one.key === 'scenery-in-building')
    expect(issue).toBeTruthy()
    expect(issue?.values.name).toBe('Tree')
    expect(issue?.at).toEqual({ placeId: here(project).id, col: 15, row: 12 })
  })

  it('leaves a tree standing beside a wall alone', () => {
    const project = world()
    stampBuilding(project, 'house', 15, 15)
    // One side against the wall is a tree in a garden, not a hole in a house.
    setTile(here(project).map, 18, 13, TILE_INDEX.bush)
    const keys = checkProject(project).map((one) => one.key)
    expect(keys).not.toContain('scenery-in-building')
  })

  it('mends a hole in a building with the ground it took the place of', () => {
    const project = world()
    stampBuilding(project, 'house', 15, 15)
    setTile(here(project).map, 15, 12, TILE_INDEX.tree)
    const issue = checkProject(project).find((one) => one.key === 'scenery-in-building')
    const repair = issue ? groundRepair(project, issue) : null
    expect(repair).toEqual({ placeId: here(project).id, col: 15, row: 12, ground: TILE_INDEX.roof })
    if (repair) setTile(here(project).map, repair.col, repair.row, repair.ground)
    const keys = checkProject(project).map((one) => one.key)
    expect(keys).not.toContain('scenery-in-building')
  })

  it('reads a hole the same way twice, so the repair and its sentence agree', () => {
    const project = world()
    const map = here(project).map
    // A hole between a wall and a roof: three sides against a building, two of
    // them roof.
    setTile(map, 4, 4, TILE_INDEX.roof)
    setTile(map, 6, 4, TILE_INDEX.roof)
    setTile(map, 5, 3, TILE_INDEX.wall)
    setTile(map, 5, 4, TILE_INDEX.flowers)
    expect(holeInBuilding(map, 5, 4)).toBe(TILE_INDEX.roof)
  })

  it('keeps vehicles silent out of the box', () => {
    for (const kind of ['horse', 'boat', 'scooter', 'ebike'] as CharacterKind[]) {
      expect(CHARACTERS[kind].lines).toEqual([])
      expect(KIND_CATEGORY[kind]).toBe('vehicle')
    }
  })

  it('says when something stands on a door', () => {
    const project = world()
    const house = stampBuilding(project, 'house', 10, 10)
    // The inside is the active scene while the door is checked: the way out is
    // the one at the bottom of it.
    project.activePlaceId = house.placeId
    placeCharacter(project, 'window', 5, 7)
    const issue = checkProject(project).find((one) => one.key === 'door-covered')
    expect(issue).toBeDefined()
    expect(issue?.values.cell).toBe('5,7')
    expect(issue?.level).toBe('info')
    // A line that knows where it is: the checks window jumps there.
    expect(issue?.at).toEqual({ placeId: house.placeId, col: 5, row: 7 })
    // A cabinet is solid, so the door is shut rather than merely decorated.
    expect(checkProject(project).some((one) => one.level === 'error')).toBe(false)
    placeCharacter(project, 'cabinet', 5, 7)
    const shut = checkProject(project).filter((one) => one.key === 'door-covered')
    expect(shut.some((one) => one.level === 'error')).toBe(true)
  })

  it('leaves the way out of a stamped building clear', () => {
    const project = world()
    const house = stampBuilding(project, 'house', 10, 10)
    const inside = project.places.find((one) => one.id === house.placeId)
    expect(inside).toBeDefined()
    const door = inside?.portals[0]
    expect(door).toBeDefined()
    const blocked = inside?.characters.filter(
      (one) => one.x === door?.col && (one.y === door.row || one.y === door.row - 1)
    )
    expect(blocked).toEqual([])
  })
})
