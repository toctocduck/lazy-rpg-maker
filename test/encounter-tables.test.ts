// Wild encounters the way the first generation had them: a table of ten slots
// per place and ground, each slot a beast and a band of levels, the weights in
// 256ths and a rate per step of its own. A random byte walks the running total,
// so the first slot is common and the last is rare; the seed that draws them
// lives in the state and in the save, so a sequence can be replayed.
//
// The old flat shape — a percent and a list of kinds — must keep playing exactly
// as it did, which is what the last group of tests is about.

import { describe, expect, it } from 'vitest'

import {
  CHARACTERS,
  ENCOUNTER_TERRAINS,
  FOE_KINDS,
  GEN1_SLOT_WEIGHTS,
  KIND_CATEGORY,
  TILE_INDEX,
  checkProject,
  encounterTableFor,
  gen1Table,
  here,
  isPerson,
  levelOfSlot,
  normalizeProject,
  setTile,
  shareTo256,
  slotOfTable,
  terrainOfTile,
  type Character,
  type CharacterKind,
  type EncounterTable,
  type Project
} from '../src/shared/doc'
import { createState, maybeEncounter, maybeSightFight, talk } from '../src/shared/game'
import { xorshift32, seedOf, type FighterData } from '../src/shared/fight'
import { applySave, captureSave, readSave } from '../src/shared/save'
import { createProjectOfSize } from '../src/shared/starter-world'

/** A route with a patch of every ground the tables know, and a battle scene. */
function world(): Project {
  const project = createProjectOfSize({ name: 'Route', cols: 20, rows: 15, menu: true })
  project.combat.kind = 'turn-types'
  project.rules.health = 'hearts'
  project.rules.hearts = 3
  setTile(here(project).map, 5, 5, TILE_INDEX.tallGrass)
  setTile(here(project).map, 6, 5, TILE_INDEX.tallGrass)
  setTile(here(project).map, 7, 5, TILE_INDEX.stone)
  setTile(here(project).map, 8, 5, TILE_INDEX.sand)
  setTile(here(project).map, 9, 5, TILE_INDEX.flowers)
  project.scenes.push({
    id: 'battle1',
    name: 'A fight',
    transition: null,
    kind: 'battle',
    song: null,
    chainId: null,
    steps: [{ kind: 'say', speaker: '', lines: ['Over.'] }]
  })
  return project
}

/**
 * A table whose ten slots each have their own level, so the level of the beast
 * that came out says which slot the byte landed in: slot one is level 2, slot ten
 * is level 11. One fighter is enough to read the shape.
 */
function ladderTable(placeId: string | null = null): EncounterTable {
  return {
    placeId,
    terrain: 'tall-grass',
    rate: 256,
    slots: GEN1_SLOT_WEIGHTS.map((weight, index) => ({
      foe: 'stray',
      minLevel: index + 2,
      maxLevel: index + 2,
      weight
    }))
  }
}

/** The fight a step has just started, read before the transition has finished. */
function fightOf(state: ReturnType<typeof createState>) {
  return state.transition?.fight ?? state.fight
}

describe('the shape of a table', () => {
  it('carries ten slots whose weights add up to 256, the way the cartridge read one byte', () => {
    const table = ladderTable()
    expect(table.slots).toHaveLength(10)
    expect(table.slots.map((slot) => slot.weight)).toEqual([51, 51, 39, 25, 25, 25, 13, 13, 11, 3])
    expect(table.slots.reduce((sum, slot) => sum + slot.weight, 0)).toBe(256)
    // The tenth slot is a byte of its own out of 256: about one step in eighty.
    expect(table.slots[9].weight / 256).toBeLessThan(0.02)
  })

  it('walks the running total with the byte, so the first slot is the common one', () => {
    const table = ladderTable()
    // 51, 102, 141, 166, 191, 216, 229, 242, 253, 256: the thresholds of the
    // ten slots of a route in the handhelds.
    const first = [0, 1, 50, 51, 101, 102, 140, 141, 165, 166, 190, 191, 215, 216, 228, 229, 241, 242, 252, 253, 255]
    expect(first.map((byte) => slotOfTable(table, byte)?.minLevel)).toEqual([
      2, 2, 2, 3, 3, 4, 4, 5, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10, 10, 11, 11
    ])
  })

  it('gives every one of the 256 bytes exactly to its slot', () => {
    const table = ladderTable()
    const counts = new Map<number, number>()
    for (let byte = 0; byte < 256; byte += 1) {
      const slot = slotOfTable(table, byte)
      const level = slot?.minLevel ?? 0
      counts.set(level, (counts.get(level) ?? 0) + 1)
    }
    expect([...counts.entries()].sort((a, b) => a[0] - b[0])).toEqual(
      GEN1_SLOT_WEIGHTS.map((weight, index) => [index + 2, weight])
    )
  })

  it('skips a beast the world does not have, and the rest keep their shape', () => {
    const table: EncounterTable = {
      placeId: null,
      terrain: 'tall-grass',
      rate: 256,
      slots: [
        { foe: 'ghost', minLevel: 1, maxLevel: 1, weight: 128 },
        { foe: 'stray', minLevel: 5, maxLevel: 5, weight: 128 }
      ]
    }
    const kept = (slot: { foe: string }): boolean => slot.foe !== 'ghost'
    expect(slotOfTable(table, 0, kept)?.foe).toBe('stray')
    expect(slotOfTable(table, 255, kept)?.foe).toBe('stray')
    expect(slotOfTable(table, 0)?.foe).toBe('ghost')
    expect(slotOfTable(table, 0, () => false)).toBeNull()
  })

  it('draws the level inside the band, both ends included, and wraps a byte', () => {
    const slot = { foe: 'stray', minLevel: 4, maxLevel: 6, weight: 256 }
    expect(levelOfSlot(slot, 0)).toBe(4)
    expect(levelOfSlot(slot, 1)).toBe(5)
    expect(levelOfSlot(slot, 2)).toBe(6)
    expect(levelOfSlot(slot, 3)).toBe(4)
    expect(levelOfSlot(slot, 255)).toBe(4) // 255 % 3 is 0: the low end again
    // A band of one level is that level, whatever the byte says.
    expect(levelOfSlot({ foe: 'stray', minLevel: 7, maxLevel: 7, weight: 256 }, 99)).toBe(7)
  })

  it('reads the ground of a tile, and nothing of the kitchen floor', () => {
    expect(terrainOfTile(TILE_INDEX.tallGrass)).toBe('tall-grass')
    expect(terrainOfTile(TILE_INDEX.stone)).toBe('cave')
    expect(terrainOfTile(TILE_INDEX.water)).toBe('water')
    expect(terrainOfTile(TILE_INDEX.sand)).toBe('sand')
    expect(terrainOfTile(TILE_INDEX.flowers)).toBe('flowers')
    expect(terrainOfTile(TILE_INDEX.grass)).toBeNull()
    expect(terrainOfTile(TILE_INDEX.woodFloor)).toBeNull()
    expect(ENCOUNTER_TERRAINS).toHaveLength(5)
  })

  it('resolves the table of the place first, then the one that names no place', () => {
    const project = world()
    const place = here(project).id
    const shared = ladderTable(null)
    project.combat.encounters = { chance: 0, foes: [], tables: [shared] }
    expect(encounterTableFor(project, place, 'tall-grass')).toBe(shared)
    expect(encounterTableFor(project, place, 'cave')).toBeNull()

    const own = ladderTable(place)
    project.combat.encounters.tables = [shared, own]
    expect(encounterTableFor(project, place, 'tall-grass')).toBe(own)
    expect(encounterTableFor(project, 'p-nowhere', 'tall-grass')).toBe(shared)
  })

  it('builds a ten-slot table from a list of beasts, in the Gen-1 shape', () => {
    const table = gen1Table({ placeId: 'p2', terrain: 'tall-grass', foes: ['slime', 'moth'], minLevel: 2, maxLevel: 4 })
    expect(table.placeId).toBe('p2')
    expect(table.terrain).toBe('tall-grass')
    expect(table.rate).toBe(25)
    expect(table.slots.map((slot) => slot.weight)).toEqual([...GEN1_SLOT_WEIGHTS])
    // Two beasts take the ten slots in turn, and the band is the one asked for.
    expect(table.slots.map((slot) => slot.foe).slice(0, 4)).toEqual(['slime', 'moth', 'slime', 'moth'])
    expect(table.slots.every((slot) => slot.minLevel === 2 && slot.maxLevel === 4)).toBe(true)
  })
})

describe('a table in the project file', () => {
  it('comes back from its own writing, slot for slot', () => {
    const project = world()
    project.combat.encounters = {
      chance: 0,
      foes: [],
      tables: [ladderTable(here(project).id)]
    }
    const back = normalizeProject(JSON.parse(JSON.stringify(project)))
    const table = back.combat.encounters.tables?.[0]
    expect(table).toEqual(ladderTable(here(project).id))
  })

  it('is left exactly as it was when the old flat shape is what the file holds', () => {
    const project = world()
    project.combat.encounters = { chance: 50, foes: ['slime', 'moth'] }
    const back = normalizeProject(JSON.parse(JSON.stringify(project)))
    // No empty list, no new key: a world written before tables existed is the
    // same document it was, byte for byte.
    expect(back.combat.encounters).toEqual({ chance: 50, foes: ['slime', 'moth'] })
    expect('tables' in back.combat.encounters).toBe(false)
    // A file with a table keeps it, and drops an empty one on the way in.
    const empty = JSON.parse(JSON.stringify(project))
    empty.combat.encounters.tables = []
    expect('tables' in normalizeProject(empty).combat.encounters).toBe(false)
  })

  it('is cleaned of what cannot be played, and its weights are made to add up', () => {
    const back = normalizeProject({
      name: 'Cleaned',
      combat: {
        kind: 'turn-types',
        encounters: {
          chance: 0,
          foes: [],
          tables: [
            {
              placeId: 'p1',
              terrain: 'tall-grass',
              rate: 900,
              slots: [
                { foe: 'stray', minLevel: 9, maxLevel: 3, weight: 10 },
                { foe: 'heron', minLevel: 2, maxLevel: 4, weight: 10 },
                { foe: 'keeper', minLevel: 2, maxLevel: 4, weight: 0 },
                { foe: '', minLevel: 2, maxLevel: 4, weight: 5 },
                'rubbish'
              ]
            },
            { placeId: 'p1', terrain: 'tall-grass', rate: 0, slots: [{ foe: 'stray', minLevel: 1, maxLevel: 1, weight: 256 }] },
            { placeId: null, terrain: 'lava', rate: 0, slots: [{ foe: 'stray', minLevel: 1, maxLevel: 1, weight: 256 }] },
            { placeId: null, terrain: 'cave', rate: -3, slots: [{ foe: 'stray', minLevel: 1, maxLevel: 100, weight: 1 }] }
          ]
        }
      }
    })
    const tables = back.combat.encounters.tables ?? []
    // The second table of the same place and ground is a duplicate and goes; the
    // ground nobody knows goes; the empty slot and the nameless one go with them.
    expect(tables).toHaveLength(2)
    const grass = tables[0]
    expect(grass.rate).toBe(256)
    expect(grass.slots).toHaveLength(2)
    expect(grass.slots.map((slot) => slot.weight)).toEqual([128, 128])
    // A band written upside down becomes one band, the right way up.
    expect(grass.slots[0]).toMatchObject({ foe: 'stray', minLevel: 3, maxLevel: 9 })
    // A rate under zero is a quiet ground, not a negative chance.
    expect(tables[1]).toMatchObject({ terrain: 'cave', rate: 0 })
    expect(tables[1].slots[0]).toMatchObject({ minLevel: 1, maxLevel: 100 })
  })

  it('never keeps more than ten slots, whatever the file says', () => {
    const slots = Array.from({ length: 14 }, (_one, index) => ({
      foe: 'stray',
      minLevel: index + 1,
      maxLevel: index + 1,
      weight: 10
    }))
    const back = normalizeProject({
      name: 'Long',
      combat: { kind: 'turn-types', encounters: { chance: 0, foes: [], tables: [{ placeId: null, terrain: 'tall-grass', rate: 10, slots }] } }
    })
    const table = back.combat.encounters.tables?.[0]
    expect(table?.slots).toHaveLength(10)
    expect(table?.slots.reduce((sum, slot) => sum + slot.weight, 0)).toBe(256)
  })

  it('scales hand-written weights to 256 without losing their proportions', () => {
    expect(shareTo256([1, 1, 1, 1])).toEqual([64, 64, 64, 64])
    expect(shareTo256([3, 1])).toEqual([192, 64])
    expect(shareTo256([1, 1, 1])).toEqual([86, 85, 85])
    expect(shareTo256([1, 1, 1]).reduce((sum, one) => sum + one, 0)).toBe(256)
    // Zero and rubbish are no share at all, and a table of nothing stays nothing.
    expect(shareTo256([0, 0])).toEqual([0, 0])
    expect(shareTo256([10, 0, 10])).toEqual([128, 0, 128])
    // 256ths stay 256ths: the canonical ten slots are not touched at all.
    expect(shareTo256([...GEN1_SLOT_WEIGHTS])).toEqual([...GEN1_SLOT_WEIGHTS])
  })

  it('the checks say when a table waits for a ground or a beast that are not here', () => {
    const project = world()
    const table: EncounterTable = {
      placeId: 'p-nowhere',
      terrain: 'water',
      rate: 25,
      slots: [{ foe: 'ghost', minLevel: 1, maxLevel: 2, weight: 256 }]
    }
    project.combat.encounters = { chance: 0, foes: [], tables: [table] }
    const keys = checkProject(project).map((issue) => issue.key)
    expect(keys).toContain('encounters-no-ground')
    expect(keys).toContain('encounters-unknown-place')
    expect(keys).toContain('encounters-unknown-fighter')
    // The defaults do have a stray, so a table of strays is a clean table.
    project.combat.encounters.tables = [
      { placeId: here(project).id, terrain: 'tall-grass', rate: 25, slots: [{ foe: 'stray', minLevel: 2, maxLevel: 3, weight: 256 }] }
    ]
    const clean = checkProject(project).filter((issue) => issue.key.startsWith('encounters'))
    expect(clean).toEqual([])
  })
})

describe('a step onto a ground with a table', () => {
  it('draws the slot and the level of the band, and fights the beast of the data', () => {
    const project = world()
    const table: EncounterTable = {
      placeId: here(project).id,
      terrain: 'tall-grass',
      rate: 256,
      slots: [
        { foe: 'stray', minLevel: 2, maxLevel: 2, weight: 255 },
        { foe: 'heron', minLevel: 7, maxLevel: 7, weight: 1 }
      ]
    }
    project.combat.encounters = { chance: 0, foes: [], tables: [table] }
    const state = createState(project)
    state.hero.x = 5.5
    state.hero.y = 5
    state.lastCell = null
    state.wildSeed = 12345
    maybeEncounter(state, project, 0)
    const fight = fightOf(state)
    expect(fight?.foeId).toBe('wild')
    expect(fight?.battle?.foe.fighterId).toBe('stray')
    expect(fight?.battle?.foe.level).toBe(2)
    expect(fight?.battle?.foe.name).toBe('Stray')
    // The battle carries the seed the encounter left, so it replays with it.
    expect(fight?.battle?.seed).toBe(state.wildSeed)
  })

  it('rolls its own ground, and only its own: the cave is quiet without a table', () => {
    const project = world()
    project.combat.encounters = {
      chance: 100,
      foes: ['slime'],
      tables: [{ placeId: here(project).id, terrain: 'tall-grass', rate: 256, slots: [{ foe: 'stray', minLevel: 2, maxLevel: 2, weight: 256 }] }]
    }
    const state = createState(project)
    state.hero.x = 7.5 // the stone cell: a cave floor, with no table of its own
    state.hero.y = 5
    state.lastCell = null
    maybeEncounter(state, project, 0)
    expect(fightOf(state)).toBeNull()
    // The same step on the grass of the table does fight.
    state.hero.x = 5.5
    state.lastCell = null
    maybeEncounter(state, project, 0)
    expect(fightOf(state)?.battle?.foe.fighterId).toBe('stray')
  })

  it('a rate of zero keeps a ground quiet on purpose', () => {
    const project = world()
    project.combat.encounters = {
      // The old flat rule would fight on tall grass: the table says no.
      chance: 100,
      foes: ['slime'],
      tables: [{ placeId: here(project).id, terrain: 'tall-grass', rate: 0, slots: [{ foe: 'stray', minLevel: 2, maxLevel: 2, weight: 256 }] }]
    }
    const state = createState(project)
    state.hero.x = 5.5
    state.hero.y = 5
    state.lastCell = null
    maybeEncounter(state, project, 0)
    expect(fightOf(state)).toBeNull()
  })

  it('rolls the rate in 256ths: a quarter of the steps fight at 64', () => {
    const project = world()
    project.combat.encounters = {
      chance: 0,
      foes: [],
      tables: [{ placeId: here(project).id, terrain: 'tall-grass', rate: 64, slots: [{ foe: 'stray', minLevel: 2, maxLevel: 2, weight: 256 }] }]
    }
    const state = createState(project)
    state.hero.x = 5.5
    state.hero.y = 5
    state.lastCell = null
    maybeEncounter(state, project, 0.24) // under a quarter: a fight
    expect(fightOf(state)).not.toBeNull()
    state.transition = null
    state.lastCell = null
    maybeEncounter(state, project, 0.25) // on the edge: no fight
    expect(fightOf(state)).toBeNull()
  })

  it('a beast of the water or the sand comes out where the ground says', () => {
    const project = world()
    project.combat.encounters = {
      chance: 0,
      foes: [],
      tables: [
        { placeId: here(project).id, terrain: 'sand', rate: 256, slots: [{ foe: 'heron', minLevel: 3, maxLevel: 3, weight: 256 }] },
        { placeId: here(project).id, terrain: 'flowers', rate: 256, slots: [{ foe: 'keeper', minLevel: 4, maxLevel: 4, weight: 256 }] }
      ]
    }
    const state = createState(project)
    state.hero.x = 8.5
    state.hero.y = 5
    state.lastCell = null
    maybeEncounter(state, project, 0)
    expect(fightOf(state)?.battle?.foe.fighterId).toBe('heron')
    // A new fight: the last cell is forgotten, as if the hero had walked on.
    state.transition = null
    state.fight = null
    state.hero.x = 9.5
    state.lastCell = null
    maybeEncounter(state, project, 0)
    expect(fightOf(state)?.battle?.foe.fighterId).toBe('keeper')
  })

  it('keeps the flat rule when no table covers the ground, exactly as before', () => {
    const project = world()
    project.combat.encounters = { chance: 50, foes: ['slime', 'moth'] }
    const state = createState(project)
    state.hero.x = 5.5
    state.hero.y = 5
    state.lastCell = null
    maybeEncounter(state, project, 0.4) // 40 % < 50 %
    expect(fightOf(state)).not.toBeNull()
    // The old rule is tall grass alone: a cave, a beach or a flower bed is quiet.
    for (const [col, tile] of [
      [7, TILE_INDEX.stone],
      [8, TILE_INDEX.sand],
      [9, TILE_INDEX.flowers]
    ] as const) {
      setTile(here(project).map, col, 5, tile)
      state.transition = null
      state.hero.x = col + 0.5
      state.lastCell = null
      maybeEncounter(state, project, 0)
      expect(fightOf(state)).toBeNull()
    }
  })
})

describe('the seed of the wilds', () => {
  /** Ten encounters in a row, from one state, as a list of what came out. */
  function sequence(project: Project, seed: number): string[] {
    const state = createState(project)
    state.wildSeed = seed
    const found: string[] = []
    for (let step = 0; step < 10; step += 1) {
      state.transition = null
      state.fight = null
      state.hero.x = 5.5
      state.hero.y = 5
      state.lastCell = `walking-${step}`
      maybeEncounter(state, project, 0)
      const fight = fightOf(state)
      const foe = fight?.battle?.foe
      const battleSeed = fight?.battle?.seed
      found.push(`${foe?.fighterId ?? 'none'}@${foe?.level ?? 0}#${battleSeed ?? 0}`)
    }
    return found
  }

  function seeded(): Project {
    const project = world()
    project.combat.encounters = {
      chance: 0,
      foes: [],
      tables: [
        {
          placeId: here(project).id,
          terrain: 'tall-grass',
          rate: 256,
          slots: [
            { foe: 'stray', minLevel: 2, maxLevel: 3, weight: 51 },
            { foe: 'heron', minLevel: 3, maxLevel: 4, weight: 51 },
            { foe: 'keeper', minLevel: 4, maxLevel: 5, weight: 39 },
            { foe: 'stray', minLevel: 5, maxLevel: 6, weight: 25 },
            { foe: 'heron', minLevel: 6, maxLevel: 7, weight: 25 },
            { foe: 'keeper', minLevel: 7, maxLevel: 8, weight: 25 },
            { foe: 'stray', minLevel: 9, maxLevel: 9, weight: 13 },
            { foe: 'heron', minLevel: 10, maxLevel: 10, weight: 13 },
            { foe: 'keeper', minLevel: 11, maxLevel: 11, weight: 11 },
            { foe: 'stray', minLevel: 12, maxLevel: 12, weight: 3 }
          ]
        }
      ]
    }
    return project
  }

  it('the same seed gives the same ten encounters, byte for byte', () => {
    const project = seeded()
    const one = sequence(project, 0x1234abcd)
    const two = sequence(project, 0x1234abcd)
    expect(one).toEqual(two)
    // Not a stuck sequence: ten of them, and not one beast.
    expect(new Set(one).size).toBeGreaterThan(1)
  })

  it('another seed gives another hunt', () => {
    const project = seeded()
    expect(sequence(project, 0x1234abcd)).not.toEqual(sequence(project, 0x00c0ffee))
  })

  it('travels in the save, so a game goes on where it left off', () => {
    const project = seeded()
    const state = createState(project)
    state.wildSeed = 0x0badf00d
    const kept = captureSave(state)
    expect(kept.wildSeed).toBe(0x0badf00d)
    const read = readSave(JSON.parse(JSON.stringify(kept)))
    const back = createState(project)
    expect(applySave(back, project, read)).toBe(true)
    expect(back.wildSeed).toBe(0x0badf00d)
    // A save written before the tables existed names no seed, and the generator
    // the new game drew stays: nothing to migrate, and nothing lost.
    const older = JSON.parse(JSON.stringify(kept)) as { wildSeed?: number }
    delete older.wildSeed
    const fresh = createState(project)
    const drawn = fresh.wildSeed
    applySave(fresh, project, readSave(older))
    expect(fresh.wildSeed).toBe(drawn)
    // The generator itself never sticks: a seed of zero is remapped.
    expect(seedOf(0)).not.toBe(0)
    expect(xorshift32(seedOf(state.wildSeed))).not.toBe(0)
  })
})

describe('the distribution of the ten slots', () => {
  it('lands on each slot in proportion, over thousands of seeds', () => {
    const table = ladderTable()
    const counts = new Map<number, number>()
    const seeds = 8192
    for (let seed = 1; seed <= seeds; seed += 1) {
      // One draw of the generator, as the game makes it on a step: the low byte
      // of the next state, walked over the slots.
      const byte = xorshift32(seedOf(seed)) & 0xff
      const slot = slotOfTable(table, byte)
      const level = slot?.minLevel ?? 0
      counts.set(level, (counts.get(level) ?? 0) + 1)
    }
    const shares = GEN1_SLOT_WEIGHTS.map((weight, index) => ({
      level: index + 2,
      share: (counts.get(index + 2) ?? 0) / seeds,
      wanted: weight / 256
    }))
    for (const one of shares) {
      expect(Math.abs(one.share - one.wanted)).toBeLessThan(0.015)
    }
    // The shape a player feels: the common beast is common, the last is rare.
    expect(shares[0].share).toBeGreaterThan(shares[9].share * 8)
    expect(shares[0].share).toBeGreaterThan(0.1)
    expect(shares[9].share).toBeLessThan(0.04)
  })

  it('every level of a band comes out, and no level outside it ever does', () => {
    const project = world()
    project.combat.encounters = {
      chance: 0,
      foes: [],
      tables: [
        {
          placeId: here(project).id,
          terrain: 'tall-grass',
          rate: 256,
          slots: [{ foe: 'stray', minLevel: 4, maxLevel: 7, weight: 256 }]
        }
      ]
    }
    const levels = new Set<number>()
    for (let seed = 1; seed <= 240; seed += 1) {
      const state = createState(project)
      state.wildSeed = seed
      state.hero.x = 5.5
      state.hero.y = 5
      state.lastCell = null
      maybeEncounter(state, project, 0)
      const level = fightOf(state)?.battle?.foe.level
      expect(level).toBeGreaterThanOrEqual(4)
      expect(level).toBeLessThanOrEqual(7)
      if (level !== undefined) levels.add(level)
    }
    expect([...levels].sort()).toEqual([4, 5, 6, 7])
  })
})

describe('a trainer, which is a character and not a table', () => {
  function trainerWorld(): { project: Project; trainer: Character } {
    const project = world()
    project.combat.sight = { on: true, tiles: 4, fullCircle: false, wallsBlock: true }
    project.flags.push({
      id: 'beaten',
      name: 'Beaten',
      kind: 'on',
      start: false,
      chainId: null
    })
    for (let row = 6; row <= 9; row += 1) setTile(here(project).map, 5, row, TILE_INDEX.grass)
    const base = here(project).characters[0]
    const trainer: Character = {
      ...base,
      id: 'p-trainer',
      kind: 'trainer',
      x: 5,
      y: 5,
      direction: 'down',
      battleSceneId: 'battle1',
      // The only way a beaten trainer stays beaten across a save: the flag its
      // own battle scene writes, read by its own condition.
      visibleIf: {
        mode: 'all',
        tests: [{ kind: 'flag', flagId: 'beaten', op: 'not', value: true }]
      }
    }
    here(project).characters.push(trainer)
    return { project, trainer }
  }

  it('is not seen where it is not standing, so a beaten one never fights again', () => {
    const { project } = trainerWorld()
    const state = createState(project)
    state.hero.x = 5
    state.hero.y = 8
    maybeSightFight(state, project)
    expect(fightOf(state)).not.toBeNull()
    // The battle was won, its scene wrote the flag, and the trainer is gone as
    // far as the world is concerned: sight walks past it.
    state.transition = null
    state.fight = null
    state.flags.beaten = true
    maybeSightFight(state, project)
    expect(fightOf(state)).toBeNull()
    // And there is nothing to talk to either: the card is not in the world.
    state.hero.x = 5
    state.hero.y = 6
    state.hero.direction = 'up'
    expect(talk(state, project)).toBe(false)
  })
})

// A table names a beast by the id of a fighter, and the battle draws a frame of the
// palette: the body comes from the slot. A game of fifty-four beasts using twenty-eight
// drawings must show the dog as a dog and the raviolo as a raviolo, and the only thing
// that may fall back on the green slime is a fighter the palette never drew at all.
describe('the body a beast of a table is drawn as', () => {
  /** One fighter, in the shape of a §6.2 one, for the tables below. */
  const FIGHTER: FighterData = {
    types: ['NORMAL'],
    base: [40, 45, 40, 50, 35],
    moves: ['TACKLE']
  }

  /** A step onto the tall grass with one table, and the state it left. */
  function stepInto(project: Project, slots: EncounterTable['slots']) {
    project.combat.encounters = {
      chance: 0,
      foes: [],
      tables: [{ placeId: here(project).id, terrain: 'tall-grass', rate: 256, slots }]
    }
    const state = createState(project)
    state.hero.x = 5.5
    state.hero.y = 5
    state.lastCell = null
    state.wildSeed = 12345
    maybeEncounter(state, project, 0)
    return state
  }

  it('is every creature of the palette, and no person, prop or vehicle', () => {
    expect(FOE_KINDS).toContain('slime')
    expect(FOE_KINDS).toContain('dog')
    expect(FOE_KINDS).toContain('spider')
    expect(FOE_KINDS).toContain('robot')
    expect(FOE_KINDS).not.toContain('hero')
    expect(FOE_KINDS).not.toContain('sign')
    expect(FOE_KINDS).not.toContain('table')
    expect(FOE_KINDS).not.toContain('horse')
    // Derived from the shelf and from the people, not written out a second time: a
    // creature drawn tomorrow is a foe the day it exists, and no list goes stale.
    const shelf = (Object.keys(CHARACTERS) as CharacterKind[]).filter(
      (kind) => KIND_CATEGORY[kind] === 'character' && !isPerson(kind)
    )
    expect(FOE_KINDS).toEqual(shelf)
  })

  it('keeps any kind of the palette as the body of a slot, whatever shelf it sits on', () => {
    for (const kind of Object.keys(CHARACTERS) as CharacterKind[]) {
      const back = normalizeProject({
        name: 'Bodies',
        combat: {
          kind: 'turn-types',
          encounters: {
            chance: 0,
            foes: [],
            tables: [
              {
                placeId: null,
                terrain: 'tall-grass',
                rate: 10,
                slots: [{ foe: 'bestia', kind, minLevel: 2, maxLevel: 2, weight: 256 }]
              }
            ]
          }
        }
      })
      expect(back.combat.encounters.tables?.[0]?.slots[0]?.kind, kind).toBe(kind)
    }
  })

  it('fights a slot named after a kind of the palette as that kind', () => {
    for (const foe of ['sheep', 'raviolo', 'dog'] as CharacterKind[]) {
      const project = world()
      project.combat.gen1 = { fighters: { [foe]: FIGHTER } }
      const state = stepInto(project, [{ foe, minLevel: 2, maxLevel: 2, weight: 256 }])
      expect(fightOf(state)?.foeKind, foe).toBe(foe)
      expect(fightOf(state)?.battle?.foe.fighterId).toBe(foe)
    }
  })

  it('draws the body a slot names even when the fighter is a name of its own', () => {
    const project = world()
    project.combat.gen1 = { fighters: { cinghiale: FIGHTER, albero: FIGHTER } }
    const pig = stepInto(project, [
      { foe: 'cinghiale', kind: 'pig', minLevel: 2, maxLevel: 2, weight: 256 }
    ])
    expect(fightOf(pig)?.foeKind).toBe('pig')
    const tree = stepInto(project, [
      { foe: 'albero', kind: 'tree', minLevel: 2, maxLevel: 2, weight: 256 }
    ])
    expect(fightOf(tree)?.foeKind).toBe('tree')
    // ...and the kind is still there after the file has been through the reader: the
    // slime used to come back the moment a project with a dog in it was saved.
    const back = normalizeProject(JSON.parse(JSON.stringify(project)))
    expect(back.combat.encounters.tables?.[0]?.slots[0]?.kind).toBe('tree')
  })

  it('falls back on the slime only for a fighter the palette never drew', () => {
    const project = world()
    project.combat.gen1 = { fighters: { bestia: FIGHTER } }
    const state = stepInto(project, [{ foe: 'bestia', minLevel: 2, maxLevel: 2, weight: 256 }])
    expect(fightOf(state)?.foeKind).toBe('slime')
  })
})
