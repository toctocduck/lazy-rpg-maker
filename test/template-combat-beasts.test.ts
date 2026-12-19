// The Combat Beasts template: a town, a route of tall grass with wild beasts,
// a lab with the professor, and the turn-fight combat wired to all of it. The
// point of the test is that the template is born clean: no check has anything
// to say about it.

import { describe, expect, it } from 'vitest'

import { checkSheet } from '../src/shared/assets'
import { BEAST_SHEET_PNG } from '../src/shared/beast-sheet'
import {
  checkProject,
  findHero,
  normalizeProject,
  placeCode,
  portalAt,
  type Project
} from '../src/shared/doc'
import { createCombatBeastsProject } from '../src/shared/template-combat-beasts'
import { TEMPLATES } from '../src/shared/starter-world'

function world(): Project {
  return createCombatBeastsProject()
}

describe('Combat Beasts template', () => {
  it('is registered in the template picker as ready', () => {
    const entry = TEMPLATES.find((one) => one.id === 'combat-beasts')
    expect(entry).toBeDefined()
    expect(entry?.soon).toBe(false)
    expect(typeof entry?.make).toBe('function')
  })

  it('builds a turn-fight world with hearts, three places and wild encounters', () => {
    const project = world()
    expect(project.name).toBe('Combat Beasts')
    expect(project.combat.kind).toBe('turn-types')
    const encounters = project.combat.encounters
    expect(encounters.chance).toBe(12)
    expect(encounters.foes).toEqual(['slime', 'moth', 'bird'])
    // The route's tall grass is ruled by a ten-slot table of its own.
    expect(encounters.tables).toHaveLength(1)
    const table = encounters.tables?.[0]
    expect(table?.placeId).toBe('p2')
    expect(table?.terrain).toBe('tall-grass')
    expect(table?.slots).toHaveLength(10)
    expect(table?.slots.reduce((sum, slot) => sum + slot.weight, 0)).toBe(256)
    expect(project.rules.health).toBe('hearts')
    expect(project.places.map((place) => place.name)).toEqual(['The town', 'The route', 'The lab'])
    // The lab is a sub-scene of the town: its code nests under the town's.
    expect(placeCode(project, project.places[0])).toBe('0001')
    expect(placeCode(project, project.places[1])).toBe('0002')
    expect(placeCode(project, project.places[2])).toBe('00010001')
    expect(project.places[2].parentId).toBe('p1')
  })

  it('has no issues at all, and survives a save/load round trip', () => {
    const project = world()
    expect(checkProject(project)).toEqual([])
    const back = normalizeProject(JSON.parse(JSON.stringify(project)))
    expect(checkProject(back)).toEqual([])
    expect(back.combat.kind).toBe('turn-types')
    expect(back.places).toHaveLength(3)
  })

  it('wires every beast on the route to the battle scene and the beast sheet', () => {
    const project = world()
    const route = project.places[1]
    const beasts = route.characters.filter((one) => one.battleSceneId)
    expect(beasts.length).toBe(5)
    for (const beast of beasts) {
      expect(beast.battleSceneId).toBe('battle1')
      expect(beast.combatSheetId).toBe('sheet-beast')
    }
    const scene = project.scenes.find((one) => one.id === 'battle1')
    expect(scene?.kind).toBe('battle')
    expect(scene?.song).toBe('song-battle')
    // The cast of the battle scene is the trainer, and it has its sprite.
    const cast = new Set(scene?.steps.filter((s) => 'characterId' in s).map((s) => (s as { characterId: string }).characterId))
    expect(cast.size).toBe(1)
    const trainer = project.places[1].characters.find((one) => one.id === [...cast][0])
    expect(trainer?.kind).toBe('trainer')
    expect(trainer?.combatSheetId).toBe('sheet-beast')
  })

  it('carries a valid walker sheet as the beast combat sprite', () => {
    const project = world()
    const sheet = project.assets.find((one) => one.id === 'sheet-beast')
    expect(sheet?.kind).toBe('walker')
    expect(sheet?.png).toBe(BEAST_SHEET_PNG)
    const check = checkSheet(BEAST_SHEET_PNG)
    expect(check.ok).toBe(true)
    if (check.ok) expect(check.shape.kind).toBe('walker')
  })

  it('has a fight errand from the professor targeting a beast', () => {
    const project = world()
    const quest = project.quests[0]
    expect(quest?.kind).toBe('fight')
    const doctor = project.places[2].characters.find((one) => one.kind === 'doctor')
    expect(quest?.giverId).toBe(doctor?.id)
    const target = project.places[1].characters.find((one) => one.id === quest?.targetId)
    expect(target?.kind).toBe('slime')
    expect(target?.battleSceneId).toBe('battle1')
    expect(quest?.reward?.itemId).toBe('i1')
    expect(quest?.reward?.count).toBe(5)
  })

  it('links the town to the route and the lab with portals that land on standable cells', () => {
    const project = world()
    const town = project.places[0]
    const route = project.places[1]
    const lab = project.places[2]
    expect(portalAt(project, 15, 0)?.placeId).toBe('p2')
    const south = route.portals[0]
    expect(south.kind).toBe('edge')
    expect(south.placeId).toBe('p1')
    expect(lab.portals[0].placeId).toBe('p1')
    expect(town.portals.find((p) => p.kind === 'door')?.placeId).toBe('p3')
    // Arrival cells exist and are inside their maps.
    for (const place of project.places) {
      for (const portal of place.portals) {
        if (!portal.placeId) continue
        const target = project.places.find((one) => one.id === portal.placeId)
        expect(target).toBeDefined()
        expect(portal.toCol).toBeGreaterThanOrEqual(0)
        expect(portal.toRow).toBeGreaterThanOrEqual(0)
        expect(portal.toCol).toBeLessThan(target?.map.cols ?? 0)
        expect(portal.toRow).toBeLessThan(target?.map.rows ?? 0)
      }
    }
  })

  it('has a hero in the town and two songs, route as the default', () => {
    const project = world()
    const hero = findHero(project)
    expect(hero).not.toBeNull()
    const town = project.places[0]
    expect(town.characters.some((one) => one.kind === 'hero')).toBe(true)
    expect(project.music.enabled).toBe(true)
    expect(project.music.defaultSongId).toBe('song-route')
    expect(project.music.songs.map((s) => s.id)).toEqual(['song-route', 'song-battle'])
    for (const song of project.music.songs) {
      expect(song.tracks).toHaveLength(4)
      expect(song.tracks[0].patterns[0].notes.length).toBeGreaterThan(0)
    }
  })

  it('reads the flag in the conversation, so the story map has a thread', () => {
    const project = world()
    const doctor = project.places[2].characters.find((one) => one.kind === 'doctor')
    const talk = project.conversations.find((one) => one.id === doctor?.conversationId)
    expect(talk).toBeDefined()
    const read = JSON.stringify(talk)
    expect(read).toContain('f1')
    const flag = project.flags.find((one) => one.id === 'f1')
    expect(flag?.chainId).toBe('k1')
    expect(project.chains.map((c) => c.id)).toContain('k1')
  })
})
