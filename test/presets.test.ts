// The six sets of the Base tab: what each one writes, and — the point of the
// whole thing — what none of them touches. A set is a shortcut, not a mode: the
// clock, the music, the text, the coins, the bag and the zone card are the
// author's, and they survive every set.

import { describe, expect, it } from 'vitest'

import {
  DEFAULT_COMBAT,
  DEFAULT_FARM,
  DEFAULT_RULES,
  createPlace,
  farmOf,
  ruleLocks
} from '../src/shared/doc'
import { RULE_PRESETS, applyPreset, presetById } from '../src/shared/presets'
import type { Project } from '../src/shared/doc'

function world(): Project {
  return {
    format: 'lazy-rpg-maker',
    version: 14,
    name: 'Sets',
    transition: 'none',
    rules: { ...DEFAULT_RULES, health: 'none' },
    style: {},
    places: [createPlace('Yard', 12, 9)],
    activePlaceId: 'p1',
    assets: [],
    pictures: [],
    scenes: [],
    items: [],
    bag: { style: 'morrowind', capacity: 30 },
    coins: { enabled: true, currencies: [] },
    combat: { ...DEFAULT_COMBAT, kind: 'none' },
    farm: { ...DEFAULT_FARM, enabled: false },
    title: {},
    flags: [],
    conversations: [],
    time: { mode: 'game', startHour: 7, daySeconds: 240, tint: false },
    journal: { enabled: true },
    menu: { style: 'full' },
    music: { enabled: true, songs: [] },
    quests: [],
    chains: []
  } as unknown as Project
}

const GENRE_SETS = ['explore', 'small-adventure', 'monster-hunt', 'told-story', 'quiet-farm']

describe('the sets of the Base tab', () => {
  it('are six, each with its own id and a line to read', () => {
    expect(RULE_PRESETS).toHaveLength(6)
    expect(new Set(RULE_PRESETS.map((one) => one.id)).size).toBe(6)
    for (const preset of RULE_PRESETS) {
      expect(preset.name.length).toBeGreaterThan(3)
      expect(preset.pitch.length).toBeGreaterThan(10)
      expect(presetById(preset.id)).toBe(preset)
    }
  })

  it('never touch the clock, the music, the text, the coins, the bag or the zone card', () => {
    for (const preset of RULE_PRESETS) {
      const project = world()
      const before = {
        time: { ...project.time },
        music: project.music.enabled,
        style: { ...project.style },
        coins: project.coins.enabled,
        bag: { ...project.bag },
        zoneCard: { ...project.rules.zoneCard },
        menu: project.menu.style
      }
      expect(applyPreset(project, preset.id)).toBe(true)
      expect(project.time).toEqual(before.time)
      expect(project.music.enabled).toBe(before.music)
      expect(project.style).toEqual(before.style)
      expect(project.coins.enabled).toBe(before.coins)
      expect(project.bag).toEqual(before.bag)
      expect(project.rules.zoneCard).toEqual(before.zoneCard)
      expect(project.menu.style).toBe(before.menu)
    }
  })

  it('let the hunt keep its night, exactly as the author set it', () => {
    // The worry that started the whole tab: a hunt does not decide the hour.
    const project = world()
    project.time = { ...project.time, mode: 'off' }
    applyPreset(project, 'monster-hunt')
    expect(project.time.mode).toBe('off')
    expect(project.combat.kind).toBe('turn-types')
    expect(project.combat.encounters.foes.length).toBeGreaterThan(0)
    expect(project.rules.health).toBe('hearts')

    const lit = world()
    lit.time = { ...lit.time, mode: 'real' }
    applyPreset(lit, 'monster-hunt')
    expect(lit.time.mode).toBe('real')
  })

  it('leave the journal alone, except the set that puts everything back', () => {
    for (const id of GENRE_SETS) {
      const project = world()
      applyPreset(project, id)
      expect(project.journal.enabled, id).toBe(true)
    }
    const clean = world()
    applyPreset(clean, 'blank')
    expect(clean.journal.enabled).toBe(false)
  })

  it('give the farm a day to end, whatever the clock says', () => {
    for (const mode of ['off', 'game', 'real'] as const) {
      const project = world()
      project.time = { ...project.time, mode }
      applyPreset(project, 'quiet-farm')
      const farm = farmOf(project)
      expect(farm.enabled).toBe(true)
      expect(farm.animals).toBe(true)
      expect(farm.friends).toBe(true)
      expect(farm.bed || (farm.midnight && mode !== 'off')).toBe(true)
      // Two controls can be held: the farm itself, because the calm style is
      // played by it, and the bed, because with no clock it is the one that ends
      // the day. Nothing else is left half-written by the set.
      const held = ruleLocks(project)
        .map((one) => one.field)
        .filter((field) => field !== 'farm.enabled')
      expect(held).toEqual(mode === 'off' ? ['farm.bed'] : [])
    }
  })

  it('write the same thing twice, and nothing for a name they do not know', () => {
    const once = world()
    applyPreset(once, 'small-adventure')
    const twice = world()
    applyPreset(twice, 'small-adventure')
    applyPreset(twice, 'small-adventure')
    expect(twice).toMatchObject({ combat: once.combat, rules: once.rules })

    const untouched = world()
    expect(applyPreset(untouched, 'a name from nowhere')).toBe(false)
    expect(untouched.combat.kind).toBe('none')
    expect(untouched.rules.health).toBe('none')
  })
})
