// The Cardteller of the Year template: the same village in two ages, joined by
// glowing stones on the same cells, a chest that exists only in the past, and
// a golem that walks only in the past. Born clean: no check has anything to
// say about it.

import { describe, expect, it } from 'vitest'

import {
  checkProject,
  findHero,
  normalizeProject,
  placeCode,
  type Project
} from '../src/shared/doc'
import { createCardtellerProject } from '../src/shared/template-vuvuzela'
import { TEMPLATES } from '../src/shared/starter-world'

function world(): Project {
  return createCardtellerProject()
}

describe('Cardteller of the Year template', () => {
  it('is registered in the template picker as ready, under its new name', () => {
    const entry = TEMPLATES.find((one) => one.id === 'vuvuzela-of-ages')
    expect(entry).toBeDefined()
    expect(entry?.name).toBe('Cardteller of the Year')
    expect(entry?.soon).toBe(false)
    expect(typeof entry?.make).toBe('function')
  })

  it('builds two ages of one village plus a cottage, with nested codes', () => {
    const project = world()
    expect(project.name).toBe('Cardteller of the Year')
    expect(project.places.map((place) => place.name)).toEqual([
      'The village, now',
      'The village, long ago',
      'The cottage'
    ])
    expect(project.places[0].map.cols).toBe(project.places[1].map.cols)
    expect(project.places[0].map.rows).toBe(project.places[1].map.rows)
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
    expect(back.places).toHaveLength(3)
  })

  it('links the two ages with stones on the same cells, each with its shift scene', () => {
    const project = world()
    const now = project.places[0].portals.filter((p) => p.kind === 'teleport')
    const past = project.places[1].portals.filter((p) => p.kind === 'teleport')
    expect(now).toHaveLength(2)
    expect(past).toHaveLength(2)
    for (const stone of now) {
      expect(stone.placeId).toBe('p2')
      expect(stone.toCol).toBe(stone.col)
      expect(stone.toRow).toBe(stone.row)
      expect(stone.sceneId).toBe('shift-past')
    }
    for (const stone of past) {
      expect(stone.placeId).toBe('p1')
      expect(stone.toCol).toBe(stone.col)
      expect(stone.toRow).toBe(stone.row)
      expect(stone.sceneId).toBe('shift-present')
    }
    // The two ages have their stones on the same cells.
    const nowCells = now.map((p) => `${p.col},${p.row}`).sort()
    const pastCells = past.map((p) => `${p.col},${p.row}`).sort()
    expect(nowCells).toEqual(pastCells)
    // Each age carries its own song on the place: entering it starts the tune.
    expect(project.places[0].song).toBe('song-present')
    expect(project.places[1].song).toBe('song-past')
    // The shift scenes only say the words now; the music belongs to the places.
    const shiftPast = project.scenes.find((s) => s.id === 'shift-past')
    expect(JSON.stringify(shiftPast?.steps)).not.toContain('song-')
  })

  it('keeps the old key only in the past, and the golem only there too', () => {
    const project = world()
    const past = project.places[1]
    const chest = past.characters.find((one) => one.kind === 'chest')
    expect(chest?.gives?.itemId).toBe('i1')
    // The same cell in the present is plain ground: no chest there.
    const now = project.places[0]
    expect(now.characters.some((one) => one.kind === 'chest')).toBe(false)
    const golem = past.characters.find((one) => one.kind === 'golem')
    expect(golem?.battleSceneId).toBe('battle1')
    expect(golem?.combatSheetId).toBe('sheet-beast')
    expect(project.assets[0].png.startsWith('data:image/png;base64,')).toBe(true)
  })

  it('has two errands from two givers: fetch the key, beat the golem', () => {
    const project = world()
    expect(project.quests).toHaveLength(2)
    expect(new Set(project.quests.map((q) => q.giverId)).size).toBe(2)
    const fetch = project.quests.find((q) => q.kind === 'fetch')
    expect(fetch?.itemId).toBe('i1')
    expect(fetch?.reward?.currencyId).toBe('c1')
    const fight = project.quests.find((q) => q.kind === 'fight')
    expect(fight?.targetId).toBe('c-golem')
    expect(fight?.reward?.itemId).toBe('i2')
  })

  it('wires the golem to the battle scene, which has a cast with a sprite', () => {
    const project = world()
    const battle = project.scenes.find((s) => s.id === 'battle1')
    expect(battle?.kind).toBe('battle')
    expect(battle?.song).toBe('song-battle')
    const cast = new Set(
      battle?.steps.filter((s) => 'characterId' in s).map((s) => (s as { characterId: string }).characterId)
    )
    expect([...cast]).toEqual(['c-golem'])
  })

  it('has three songs: present, past and battle, with the present as default', () => {
    const project = world()
    expect(project.music.defaultSongId).toBe('song-present')
    expect(project.music.songs.map((s) => s.id)).toEqual(['song-present', 'song-past', 'song-battle'])
    expect(project.music.songs[1].tracks[0].scale).toBe('minor')
    expect(findHero(project)).not.toBeNull()
    expect(project.combat.kind).toBe('turn-types')
    expect(project.rules.health).toBe('hearts')
  })

  it('gates the crate in the present on the flag the mage conversation sets', () => {
    const project = world()
    const crate = project.places[0].characters.find((one) => one.id === 'c-crate')
    expect(JSON.stringify(crate?.visibleIf)).toContain('f1')
    const mage = project.places[0].characters.find((one) => one.id === 'c-mage')
    const talk = project.conversations.find((one) => one.id === mage?.conversationId)
    expect(JSON.stringify(talk)).toContain('f1')
    expect(project.flags[0].chainId).toBe('k1')
  })
})
