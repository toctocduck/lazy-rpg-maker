// The rules of a fight, as the handheld games played them: two on the stage, a
// menu of moves, bars of hit points, and a worn foe that can be caught instead of
// beaten. Everything here is pure: no state, no world, only the fight and the
// numbers — game.ts wires it to the keys, the screen and the save.

import { t } from './i18n'
import type { CharacterKind } from './doc'

export type FightType = 'normal' | 'fire' | 'water' | 'grass' | 'spark'

export interface FightMove {
  name: string
  type: FightType
  power: number
}

/**
 * How much a move of one type hurts a foe of another: twice, half, or the same.
 * The keys are the types, so the table is the whole type chart.
 */
export const EFFECTIVE: Record<FightType, Partial<Record<FightType, number>>> = {
  fire: { grass: 2, water: 0.5, fire: 0.5 },
  water: { fire: 2, grass: 0.5, water: 0.5 },
  grass: { water: 2, fire: 0.5, grass: 0.5 },
  spark: { water: 2, grass: 0.5, spark: 0.5 },
  normal: {}
}

export function effectiveness(move: FightType, foe: FightType): number {
  return EFFECTIVE[move]?.[foe] ?? 1
}

/** The four moves of the hero: one plain, three of a type, like a starter's set. */
export const HERO_MOVES: FightMove[] = [
  { name: 'Tackle', type: 'normal', power: 2 },
  { name: 'Ember', type: 'fire', power: 3 },
  { name: 'Water gun', type: 'water', power: 3 },
  { name: 'Vine whip', type: 'grass', power: 3 }
]

/** The type of a foe, from the thing it is: a mage burns, a boat is water. */
export function foeTypeOf(kind: CharacterKind): FightType {
  switch (kind) {
    case 'mage':
      return 'fire'
    case 'boat':
      return 'water'
    case 'farmer':
      return 'grass'
    case 'scooter':
    case 'ebike':
      return 'spark'
    default:
      return 'normal'
  }
}

/** The move a foe answers with: its own type, a little stronger than plain. */
export function foeMoveOf(type: FightType): FightMove {
  const names: Record<FightType, string> = {
    fire: 'Fire breath',
    water: 'Bubble',
    grass: 'Razor leaf',
    spark: 'Spark',
    normal: 'Bump'
  }
  return { name: names[type], type, power: type === 'normal' ? 2 : 3 }
}

/** How many hit points a foe starts with: small numbers, a fight is three turns. */
export function foeHpOf(kind: CharacterKind): number {
  switch (kind) {
    case 'mage':
    case 'horse':
      return 6
    case 'cat':
    case 'sign':
      return 3
    default:
      return 5
  }
}

export type FightPhase = 'menu' | 'won' | 'lost' | 'caught' | 'ran'

export interface Fight {
  /** The character being fought, by id. "wild" for a wild encounter. */
  foeId: string
  /** The battle scene that plays when the fight is won or the foe is caught. */
  sceneId: string | null
  foeName: string
  foeKind: CharacterKind
  foeType: FightType
  foeHp: number
  foeMax: number
  /** The hero's hit points while fighting: hearts when the world has them. */
  heroHp: number
  heroMax: number
  /** True when the hero's points are hearts: a foe's hit costs one heart. */
  heroHeart: boolean
  moves: FightMove[]
  /** Where the cursor is in the menu. */
  index: number
  /** Null while the fight runs; set when it is over and waits for one more key. */
  phase: FightPhase | null
  /** The last lines of the fight, read above the menu. */
  log: string[]
  turn: number
  /** The keys as they were last read, so a held key moves the cursor once. */
  pressed: { up: boolean; down: boolean }
}

/** The menu under a fight: the four moves, a ball, and running away. */
export function fightChoices(fight: Fight): string[] {
  return [...fight.moves.map((move) => move.name), t('Ball'), t('Run')]
}

/** The cursor moves one row per press and wraps, like every menu in the game. */
export function fightMoveCursor(fight: Fight, delta: number): void {
  if (fight.phase) return
  const count = fightChoices(fight).length
  fight.index = (((fight.index + delta) % count) + count) % count
}

/** Damage of a move on a foe: power times type, a little luck, never below one. */
export function damageOf(move: FightMove, foeType: FightType, roll: number): number {
  const factor = effectiveness(move.type, foeType)
  if (factor === 0) return 0
  return Math.max(1, Math.round(move.power * factor * (0.85 + roll * 0.3)))
}

/** The chance a ball has on a foe: the lower its bar, the better the chance. */
export function catchChance(fight: Fight): number {
  return 0.25 + 0.75 * (1 - fight.foeHp / fight.foeMax)
}

export type FightEvent =
  | { kind: 'hero'; move: FightMove; hurt: number; note: string | null }
  | { kind: 'foe'; move: FightMove; hurt: number }
  | { kind: 'caught' }
  | { kind: 'broke' }
  | { kind: 'ran' }
  | { kind: 'won' }
  | { kind: 'lost' }

/**
 * Plays one turn of the fight and says what happened, in order. The caller turns
 * the events into words and into changes of the world.
 */
export function playTurn(fight: Fight, roll: number): FightEvent[] {
  const choices = fightChoices(fight)
  const picked = choices[fight.index] ?? choices[0]
  const move = fight.moves.find((one) => one.name === picked)
  const events: FightEvent[] = []

  if (move) {
    const factor = effectiveness(move.type, fight.foeType)
    const hurt = damageOf(move, fight.foeType, roll)
    fight.foeHp = Math.max(0, fight.foeHp - hurt)
    events.push({
      kind: 'hero',
      move,
      hurt,
      note:
        hurt > 0 && factor > 1
          ? t('It is super effective!')
          : hurt > 0 && factor < 1
            ? t('It is not very effective…')
            : null
    })
    if (fight.foeHp <= 0) {
      fight.phase = 'won'
      events.push({ kind: 'won' })
      return events
    }
  } else if (picked === t('Ball')) {
    if (roll < catchChance(fight)) {
      fight.phase = 'caught'
      events.push({ kind: 'caught' })
      return events
    }
    events.push({ kind: 'broke' })
  } else {
    fight.phase = 'ran'
    events.push({ kind: 'ran' })
    return events
  }

  const answer = foeMoveOf(fight.foeType)
  const hurt = fight.heroHeart ? 1 : damageOf(answer, 'normal', roll)
  fight.heroHp = Math.max(0, fight.heroHp - hurt)
  events.push({ kind: 'foe', move: answer, hurt })
  if (fight.heroHp <= 0) {
    fight.phase = 'lost'
    events.push({ kind: 'lost' })
  } else {
    fight.turn += 1
  }
  return events
}
