// The starting points of a world: six sets of rules, each one the smallest set
// of answers that makes a kind of game work.
//
// A set is a shortcut, not a mode. It writes a handful of values and nothing
// else: the clock, the music, the text, the coins, the bag and the zone card are
// never touched, because they describe how a world feels, not what kind of game
// it is. Only the reset also turns the journal off, which is its first value. A
// set is one step of the undo history.

import {
  DEFAULT_FARM,
  type CombatKind,
  type EncounterRule,
  type FarmConfig,
  type HealthRule,
  type Project,
  type RespawnRule,
  type WaterRule,
  settleRules
} from './doc'

/** What a set writes. Only the keys that are named are touched. */
export interface PresetPatch {
  combat?: CombatKind
  health?: HealthRule
  hearts?: number
  respawn?: RespawnRule
  water?: WaterRule
  farm?: Partial<FarmConfig>
  journal?: boolean
  encounters?: EncounterRule
}

export interface RulePreset {
  id: string
  /** The name, wrapped for translation like every other name of the app. */
  name: string
  /** One line, in the window, saying what kind of game this is. */
  pitch: string
  patch: PresetPatch
}

/**
 * The six sets. Between them they are the shapes this maker is made for: nothing
 * at all, a map to walk, a small adventure, creatures in the grass, a story told
 * in turns, and a farm.
 */
export const RULE_PRESETS: RulePreset[] = [
  {
    id: 'blank',
    name: 'Nothing yet',
    pitch: 'No fight, no hearts, no field: every answer back to its first value.',
    patch: {
      combat: 'none',
      health: 'none',
      water: 'block',
      farm: { enabled: false },
      journal: false,
      encounters: { chance: 0, foes: [] }
    }
  },
  {
    id: 'explore',
    name: 'A world to explore',
    pitch: 'No hearts and no fights: the map is the game.',
    patch: { combat: 'none', health: 'none', water: 'block' }
  },
  {
    id: 'small-adventure',
    name: 'A small adventure',
    pitch: 'A blade, a shield and three hearts, the way a handheld did it.',
    patch: { combat: 'action-items', health: 'hearts', hearts: 3, respawn: 'safe', water: 'swim' }
  },
  {
    id: 'monster-hunt',
    name: 'Monster hunt',
    pitch: 'Turn fights with types and capture, and creatures waiting in tall grass.',
    patch: {
      combat: 'turn-types',
      health: 'hearts',
      hearts: 3,
      water: 'block',
      encounters: { chance: 10, foes: ['slime', 'moth', 'lizard'] }
    }
  },
  {
    id: 'told-story',
    name: 'A story in turns',
    pitch: 'Turn fights on the battle scenes the author builds, and nothing in the grass.',
    patch: {
      combat: 'turn-types',
      health: 'hearts',
      hearts: 3,
      water: 'block',
      encounters: { chance: 0, foes: [] }
    }
  },
  {
    id: 'quiet-farm',
    name: 'The quiet farm',
    pitch: 'Days, seasons, a field, a bed, and the animals and the neighbours that go with them.',
    patch: {
      combat: 'time-energy',
      health: 'none',
      water: 'block',
      farm: { enabled: true, bed: true, midnight: true, animals: true, friends: true }
    }
  }
]

/** The set with this id, or null. */
export function presetById(id: string): RulePreset | null {
  return RULE_PRESETS.find((one) => one.id === id) ?? null
}

/**
 * Writes a set into a world. The rules that hold each other up are settled
 * afterwards, so a set can never leave a farm with no way to end its day.
 * False when the id is not one of ours.
 */
export function applyPreset(project: Project, id: string): boolean {
  const preset = presetById(id)
  if (!preset) return false
  const patch = preset.patch
  if (patch.combat !== undefined) project.combat.kind = patch.combat
  if (patch.encounters !== undefined) project.combat.encounters = { ...patch.encounters, foes: [...patch.encounters.foes] }
  if (patch.health !== undefined) project.rules.health = patch.health
  if (patch.hearts !== undefined) project.rules.hearts = patch.hearts
  if (patch.respawn !== undefined) project.rules.respawn = patch.respawn
  if (patch.water !== undefined) project.rules.water = patch.water
  if (patch.journal !== undefined) project.journal.enabled = patch.journal
  if (patch.farm !== undefined) project.farm = { ...DEFAULT_FARM, ...project.farm, ...patch.farm }
  settleRules(project)
  return true
}
