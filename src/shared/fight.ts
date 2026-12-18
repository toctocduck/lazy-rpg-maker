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

/**
 * How the fight is played. `turns` is the menu of four moves, one against one;
 * `cursor` is the first-person bar: the player presses once, and where the mark
 * is decides the damage.
 */
export type FightMode = 'turns' | 'cursor'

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
  /** How this one is played. A fight written by hand without it is in turns. */
  mode?: FightMode
  /** Where the mark of a cursor fight is, from 0 to 1 of the bar. */
  cursor?: number
  /** Which way the mark is going. */
  cursorWay?: 1 | -1
  /**
   * The song that was playing before the fight took the music, so the end of it
   * can give it back. Never saved: a loaded game starts where the hero stands.
   */
  songBefore?: string | null
  /**
   * True for a fight a script asked for: the steps after it are already waiting,
   * so the battle scene of the foe does not cut in when it is won.
   */
  scripted?: boolean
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
  | { kind: 'marker'; grade: CursorGrade }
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

// ------------------------------ The cursor fight -----------------------------
// One press, and where the mark was. The window sits on the middle of the bar
// and the mark crosses it faster with every turn, so a fight that drags on asks
// for a steadier hand. A hit costs the foe two points, a hit on the middle
// three, and a miss lets the foe answer.

/** The middle of the bar: the best place to press. */
export const CURSOR_MIDDLE = 0.5
/** Half the width of the window, as a share of the bar. */
export const CURSOR_ZONE = 0.16
/** How fast the mark crosses the bar, in bars per second, on the first turn. */
export const CURSOR_SPEED = 0.9
/** How much faster it goes on each turn after the first, and the most it goes. */
const CURSOR_STEP = 0.12
const CURSOR_TOP = 1.6

export function cursorSpeedOf(fight: Fight): number {
  return Math.min(CURSOR_TOP, CURSOR_SPEED + CURSOR_STEP * Math.max(0, fight.turn - 1))
}

/** Where the mark is: the middle of the bar until the fight moves it. */
export function cursorAt(fight: Fight): number {
  return fight.cursor ?? CURSOR_MIDDLE
}

/** Moves the mark for the time that passed, bouncing off the two ends. */
export function advanceCursor(fight: Fight, seconds: number): void {
  if (fight.mode !== 'cursor' || fight.phase) return
  const way = fight.cursorWay ?? 1
  let at = cursorAt(fight) + way * cursorSpeedOf(fight) * seconds
  let next: 1 | -1 = way
  if (at > 1) {
    at = 2 - at
    next = -1
  } else if (at < 0) {
    at = -at
    next = 1
  }
  fight.cursor = Math.min(1, Math.max(0, at))
  fight.cursorWay = next
}

export type CursorGrade = 'perfect' | 'hit' | 'miss'

/** How good the press was, from how far the mark was from the middle. */
export function cursorGrade(fight: Fight): CursorGrade {
  const away = Math.abs(cursorAt(fight) - CURSOR_MIDDLE)
  // The middle half of the window is the clean hit: a press aimed there has a
  // third of a second even when the mark is at its fastest.
  if (away <= CURSOR_ZONE * 0.5) return 'perfect'
  if (away <= CURSOR_ZONE) return 'hit'
  return 'miss'
}

/**
 * Plays the one press of a cursor fight and says what happened. The caller turns
 * the events into words, exactly as it does for a turn.
 */
export function playCursorTurn(fight: Fight, roll: number): FightEvent[] {
  const grade = cursorGrade(fight)
  const events: FightEvent[] = [{ kind: 'marker', grade }]
  if (grade === 'miss') {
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
  const hurt = grade === 'perfect' ? 3 : 2
  fight.foeHp = Math.max(0, fight.foeHp - hurt)
  events.push({
    kind: 'hero',
    move: { name: grade === 'perfect' ? 'Clean hit' : 'Hit', type: 'normal', power: hurt },
    hurt,
    note: null
  })
  if (fight.foeHp <= 0) {
    fight.phase = 'won'
    events.push({ kind: 'won' })
  } else {
    fight.turn += 1
  }
  return events
}
