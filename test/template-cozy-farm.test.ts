// The Cozy Farm template: a farm with a fenced field, a pond, a barn, a cat
// and a horse, a clock of the game's own, and two errands from two different
// people. The point of the test is that the template is born clean: no check
// has anything to say about it.

import { describe, expect, it } from 'vitest'

import {
  checkProject,
  findHero,
  normalizeProject,
  placeCode,
  TILES,
  type Project
} from '../src/shared/doc'
import { createCozyFarmProject } from '../src/shared/template-cozy-farm'
import { TEMPLATES } from '../src/shared/starter-world'

function world(): Project {
  return createCozyFarmProject()
}

describe('Cozy Farm template', () => {
  it('is registered in the template picker as ready', () => {
    const entry = TEMPLATES.find((one) => one.id === 'cozy-farm')
    expect(entry).toBeDefined()
    expect(entry?.soon).toBe(false)
    expect(typeof entry?.make).toBe('function')
  })

  it('builds a calm world: no fighting, a game clock, two places', () => {
    const project = world()
    expect(project.name).toBe('Cozy Farm')
    expect(project.combat.kind).toBe('time-energy')
    expect(project.rules.health).toBe('none')
    expect(project.time.mode).toBe('game')
    expect(project.time.tint).toBe(true)
    expect(project.journal.enabled).toBe(true)
    expect(project.places.map((place) => place.name)).toEqual(['The farm', 'The farmhouse'])
    // The farmhouse is a sub-scene of the farm: its code nests under the farm's.
    expect(placeCode(project, project.places[0])).toBe('0001')
    expect(placeCode(project, project.places[1])).toBe('00010001')
    expect(project.places[1].parentId).toBe('p1')
  })

  it('has no issues at all, and survives a save/load round trip', () => {
    const project = world()
    expect(checkProject(project)).toEqual([])
    const back = normalizeProject(JSON.parse(JSON.stringify(project)))
    expect(checkProject(back)).toEqual([])
    expect(back.time.mode).toBe('game')
    expect(back.places).toHaveLength(2)
  })

  it('fences the field with one gate, on a field of turned earth', () => {
    const project = world()
    const farm = project.places[0]
    const soil = TILES.findIndex((tile) => tile.name === 'Soil')
    const inside = farm.map.ground[6 * farm.map.cols + 24]
    expect(inside).toBe(soil)
    const fences = farm.characters.filter((one) => one.kind === 'fence')
    // The ring is complete except for the gate cell.
    const gateTaken = fences.some((one) => one.x === 27 && one.y === 14)
    expect(gateTaken).toBe(false)
    expect(fences.length).toBe(51)
    // Every fence stands on grass (land), which the checks verify too.
    for (const fence of fences) {
      const tile = farm.map.ground[fence.y * farm.map.cols + fence.x]
      expect(tile).toBe(0) // Grass
    }
    // Nothing is planted in the project: the field is work, not scenery.
    expect(farm.characters.filter((one) => one.id.startsWith('c-crop')).length).toBe(0)
  })

  it('gives the hero a hoe, a can and seeds, and puts a bed in the house', () => {
    const project = world()
    const jobs = project.items.map((item) => [item.job, item.plants, item.days] as const)
    expect(jobs).toContainEqual(['hoe', null, 1])
    expect(jobs).toContainEqual(['can', null, 1])
    expect(jobs).toContainEqual(['seed', 'i1', 2])
    expect(project.items.find((item) => item.id === 'i1')?.price).toBe(8)
    const house = project.places[1]
    expect(house.characters.some((one) => one.kind === 'bed')).toBe(true)
    expect(project.farm.enabled).toBe(true)
    expect(project.farm.water).toBe(true)
    expect(project.farm.energy).toBe(30)
  })

  it('has two errands from two different givers, both finishable', () => {
    const project = world()
    expect(project.quests).toHaveLength(2)
    const givers = new Set(project.quests.map((quest) => quest.giverId))
    expect(givers.size).toBe(2)
    const fetch = project.quests.find((quest) => quest.kind === 'fetch')
    expect(fetch?.itemId).toBe('i1')
    expect(fetch?.count).toBe(3)
    // The turnips are grown: a seed in the bag is what makes the errand
    // finishable, and the checks know that.
    const seed = project.items.find((item) => item.job === 'seed' && item.plants === 'i1')
    expect(seed).toBeDefined()
    expect(seed?.start).toBeGreaterThanOrEqual(3)
    const visit = project.quests.find((quest) => quest.kind === 'visit')
    expect(visit?.col).toBe(9)
    expect(visit?.row).toBe(17)
  })

  it('has a hero, a horse, a cat and named zones', () => {
    const project = world()
    expect(findHero(project)).not.toBeNull()
    const kinds = project.places[0].characters.map((one) => one.kind)
    expect(kinds).toContain('horse')
    expect(kinds).toContain('cat')
    expect(kinds).toContain('farmer')
    expect(kinds).toContain('seller')
    expect(project.places[0].zones.map((zone) => zone.name)).toEqual([
      'The farm',
      'The field',
      'The pond'
    ])
    expect(project.rules.zoneCard.enabled).toBe(true)
  })

  it('has one calm song as the default music', () => {
    const project = world()
    expect(project.music.enabled).toBe(true)
    expect(project.music.defaultSongId).toBe('song-farm')
    expect(project.music.songs).toHaveLength(1)
    const song = project.music.songs[0]
    expect(song.tracks).toHaveLength(4)
    expect(song.tracks[0].patterns[0].notes.length).toBeGreaterThan(0)
  })

  it('reads the flag in the farmer conversation, so the story map has a thread', () => {
    const project = world()
    const farmer = project.places[0].characters.find((one) => one.kind === 'farmer')
    const talk = project.conversations.find((one) => one.id === farmer?.conversationId)
    expect(talk).toBeDefined()
    expect(JSON.stringify(talk)).toContain('f1')
    expect(project.flags[0].chainId).toBe('k1')
  })
})
