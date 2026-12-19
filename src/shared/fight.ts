// The rules of a fight, as the first generation of the handheld monster games
// played them, scaled to a ten-minute chapter: seven types with no immunity,
// four moves with PP each, stat stages, four status conditions, and one seeded
// random, so a fight replays identically. The pipeline is the one of
// design/combat.md §6, verbatim and all integer: no floats anywhere in it.
// game.ts wires it to the keys, the screen and the save; render.ts draws it.
//
// The data of a fight — moves, fighters, encounters — is data, not code. The
// program defaults below are the chapter of the design (§6.2), and a project
// carries its own over them in `combat.gen1` of the project document (see
// Gen1Config), so a game made here ships its own fighters and encounters. The
// type chart is fixed: seven types, chosen because no pair of them is an
// immunity, so a short fight can never soft-lock (§6.1).
//
// Beside it, at the bottom, the sliding-mark minigame of the cursor-timing
// combat kind keeps its own small arithmetic: it is a timing bar, not the
// Gen-1 pipeline, and nothing of §6 applies to it. There is no ball anywhere:
// a fight is won, lost or fled (§6).

import { t } from './i18n'
import type { CharacterKind } from './doc'

// ------------------------------ 1. The seven types (§6.1) ------------------------------

export const FIGHT_TYPES = [
  'NORMAL',
  'FIRE',
  'WATER',
  'GRASS',
  'ELECTRIC',
  'ROCK',
  'FLYING'
] as const

export type FightType = (typeof FIGHT_TYPES)[number]

/**
 * The chart of §6.1, in tenths: the ROM multiplies by m ∈ {5, 10, 20} and
 * divides by 10, once per defender type, truncating each time (§1.1 step 10).
 * What the table does not say is neutral (10). No entry is 0: no immunities.
 */
export const TYPE_CHART: Record<FightType, Partial<Record<FightType, number>>> = {
  NORMAL: { ROCK: 5 },
  FIRE: { GRASS: 20, FIRE: 5, WATER: 5, ROCK: 5 },
  WATER: { FIRE: 20, ROCK: 20, WATER: 5, GRASS: 5 },
  GRASS: { WATER: 20, ROCK: 20, FIRE: 5, GRASS: 5, FLYING: 5 },
  ELECTRIC: { WATER: 20, FLYING: 20, ELECTRIC: 5, GRASS: 5 },
  ROCK: { FIRE: 20, FLYING: 20, WATER: 5, GRASS: 5 },
  FLYING: { GRASS: 20, ELECTRIC: 5, ROCK: 5 }
}

/** The multiplier of one attacking type against one defending type, in tenths. */
export function typeTenths(move: FightType, defender: FightType): number {
  return TYPE_CHART[move]?.[defender] ?? 10
}

// ------------------------------ 2. The data files (§6.2) ------------------------------

export type MoveCategory = 'phys' | 'spec'
export type StatusKind = 'BRN' | 'PSN' | 'PAR' | 'SLP'
export type StageStat = 'atk' | 'def' | 'spd' | 'spc' | 'acc' | 'eva'

export interface MoveData {
  type: FightType
  /** The Gen-1 split: physical moves use Attack/Defense, special ones Special (§1.4). */
  cat: MoveCategory
  power: number
  /** Accuracy in percent; the hit test turns it into 255ths (§1.5). */
  acc: number
  pp: number
  prio: number
  /** A side effect: the status and its chance in 256ths (10 % -> 26, §4.1). */
  status?: { kind: StatusKind; num: number }
  /** A stat stage change: which stat, by how much, on whom (§3.2). */
  stage?: { stat: StageStat; delta: number; target: 'self' | 'foe' }
  /** 'half': the user takes half the damage dealt (Struggle, §6.3). */
  recoil?: 'half'
  /** The name on the menu. Display only; the id is the key of the record. */
  name?: string
}

export interface FighterData {
  types: FightType[]
  /** Base stats [hp, atk, def, spd, spc]; DV is fixed at 8, StatExp at 0 (§6.3). */
  base: [number, number, number, number, number]
  /** The ids of the moves, up to four. */
  moves: string[]
  /** The name on the cards. Display only. */
  name?: string
}

export interface EncounterData {
  player: string
  playerLevel: number
  enemy: string
  enemyLevel: number
  /** Enemy move slot per round, cycling; slots at 0 PP are skipped (§6.2). */
  script: number[]
}

export interface FightData {
  moves: Record<string, MoveData>
  fighters: Record<string, FighterData>
  encounters: Record<string, EncounterData>
}

/** The moves of the program defaults: §6.2 verbatim, plus a display name each. */
export const DEFAULT_MOVES: Record<string, MoveData> = {
  SCRATCH: { name: 'Scratch', type: 'NORMAL', cat: 'phys', power: 40, acc: 100, pp: 10, prio: 0 },
  WATERGUN: { name: 'Water Gun', type: 'WATER', cat: 'spec', power: 40, acc: 100, pp: 5, prio: 0 },
  EMBER: {
    name: 'Ember',
    type: 'FIRE',
    cat: 'spec',
    power: 40,
    acc: 100,
    pp: 4,
    prio: 0,
    status: { kind: 'BRN', num: 26 }
  },
  GROWL: {
    name: 'Growl',
    type: 'NORMAL',
    cat: 'phys',
    power: 0,
    acc: 100,
    pp: 4,
    prio: 0,
    stage: { stat: 'atk', delta: -1, target: 'foe' }
  },
  TACKLE: { name: 'Tackle', type: 'NORMAL', cat: 'phys', power: 35, acc: 95, pp: 25, prio: 0 },
  VINEWHIP: { name: 'Vine Whip', type: 'GRASS', cat: 'spec', power: 35, acc: 100, pp: 25, prio: 0 },
  LEAFDART: { name: 'Leaf Dart', type: 'GRASS', cat: 'spec', power: 45, acc: 100, pp: 20, prio: 0 },
  HARDEN: {
    name: 'Harden',
    type: 'NORMAL',
    cat: 'phys',
    power: 0,
    acc: 100,
    pp: 3,
    prio: 0,
    stage: { stat: 'def', delta: 1, target: 'self' }
  },
  ROCKTHROW: { name: 'Rock Throw', type: 'ROCK', cat: 'phys', power: 50, acc: 65, pp: 10, prio: 0 },
  SANDA: {
    name: 'Sand-Attack',
    type: 'NORMAL',
    cat: 'phys',
    power: 0,
    acc: 100,
    pp: 1,
    prio: 0,
    stage: { stat: 'acc', delta: -1, target: 'foe' }
  },
  SLEEPPOWDER: {
    name: 'Sleep Powder',
    type: 'GRASS',
    cat: 'spec',
    power: 0,
    acc: 75,
    pp: 1,
    prio: 0,
    status: { kind: 'SLP', num: 255 }
  },
  STRUGGLE: { name: 'Struggle', type: 'NORMAL', cat: 'phys', power: 50, acc: 100, pp: 99, prio: 0, recoil: 'half' }
}

/**
 * The fighters of the program defaults: §6.2 verbatim, plus a display name each.
 *
 * `hero` is the player of every default encounter: nobody in particular, with
 * the shape §6.2 gives a fighter, so a game that never opens its fight data
 * still fights as somebody neutral.
 */
export const DEFAULT_FIGHTERS: Record<string, FighterData> = {
  hero: {
    name: 'Hero',
    types: ['NORMAL'],
    base: [60, 50, 50, 60, 45],
    moves: ['SCRATCH', 'WATERGUN', 'EMBER', 'GROWL']
  },
  // An easter egg, not the player: Grisbino is the cat of the first game made
  // with this program. He is kept here as a fighter a maker may name in the
  // project's own `combat.gen1.fighters` and use, or leave alone and ignore. No
  // default encounter names him, and no default fight is ever played as him.
  grisbino: {
    name: 'Grisbino',
    types: ['NORMAL'],
    base: [60, 50, 50, 60, 45],
    moves: ['SCRATCH', 'WATERGUN', 'EMBER', 'GROWL']
  },
  stray: {
    name: 'Stray',
    types: ['NORMAL'],
    base: [40, 45, 40, 50, 35],
    moves: ['TACKLE', 'TACKLE', 'TACKLE', 'TACKLE']
  },
  heron: {
    name: 'Heron',
    types: ['GRASS'],
    base: [70, 65, 70, 45, 45],
    moves: ['VINEWHIP', 'LEAFDART', 'HARDEN', 'SLEEPPOWDER']
  },
  keeper: {
    name: 'Keeper',
    types: ['ROCK'],
    base: [80, 65, 70, 40, 40],
    moves: ['TACKLE', 'ROCKTHROW', 'HARDEN', 'SANDA']
  }
}

/** The encounters of the program defaults: §6.2 verbatim, all three played as `hero`. */
export const DEFAULT_ENCOUNTERS: Record<string, EncounterData> = {
  f1: { player: 'hero', playerLevel: 8, enemy: 'stray', enemyLevel: 6, script: [0] },
  f2: { player: 'hero', playerLevel: 10, enemy: 'heron', enemyLevel: 10, script: [0, 1, 3, 1, 0, 2] },
  f3: { player: 'hero', playerLevel: 12, enemy: 'keeper', enemyLevel: 12, script: [0, 1, 0, 3, 1] }
}

export const DEFAULT_FIGHT_DATA: FightData = {
  moves: DEFAULT_MOVES,
  fighters: DEFAULT_FIGHTERS,
  encounters: DEFAULT_ENCOUNTERS
}

/** The move a fighter falls back on when every slot is dry (§6.3). */
export const STRUGGLE_ID = 'STRUGGLE'

/**
 * The encounter a kind of character fights when the project does not say.
 * It is the gentle first one of the design — the line a player wins by mashing
 * the first move (§6.5) — so a game that never opens its fight data still has
 * fights that can be won; a project that wants the harder lines names them in
 * `combat.gen1.foes`.
 */
export const DEFAULT_FOE_ENCOUNTER = 'f1'

// ------------------------------ 3. The project override ------------------------------

/**
 * The per-project override, carried in the project document as `combat.gen1`.
 * Each record is merged over the program defaults by key (resolveFightData), so
 * a game ships only what it changes; `foes` says which encounter a character
 * fights. The editor does not draw these fields: they are written in the
 * cartridge file, and a file without them plays the defaults.
 */
export interface Gen1Config {
  moves?: Record<string, MoveData>
  fighters?: Record<string, FighterData>
  encounters?: Record<string, EncounterData>
  /**
   * Which encounter a character fights. The keys are character ids or character
   * kinds, and both stay valid: the id of the card is tried first, so
   * `foes["c04-bris"]` wins over `foes["farmer"]`, and the kind is the fallback
   * for every card of that kind without a line of its own. A game scales
   * chapter by chapter by naming the ids of one chapter's foes. The key `wild`
   * is not a card and not a kind: it names the encounter a beast of an encounter
   * table is played as — who the player is, at what level, and how the beast
   * cycles its moves (see EncounterTable in doc.ts).
   */
  foes?: Record<string, string>
}

/** The data of a fight: the program defaults, with the project override over them by key. */
export function resolveFightData(config?: Gen1Config): FightData {
  return {
    moves: { ...DEFAULT_MOVES, ...(config?.moves ?? {}) },
    fighters: { ...DEFAULT_FIGHTERS, ...(config?.fighters ?? {}) },
    encounters: { ...DEFAULT_ENCOUNTERS, ...(config?.encounters ?? {}) }
  }
}

const STATUS_KINDS: StatusKind[] = ['BRN', 'PSN', 'PAR', 'SLP']
const STAGE_STATS: StageStat[] = ['atk', 'def', 'spd', 'spc', 'acc', 'eva']

function whole(input: unknown, fallback: number, min: number, max: number): number {
  return typeof input === 'number' && isFinite(input)
    ? Math.max(min, Math.min(max, Math.round(input)))
    : fallback
}

function recordOf(input: unknown): Record<string, unknown> | null {
  return input && typeof input === 'object' && !Array.isArray(input)
    ? (input as Record<string, unknown>)
    : null
}

function isType(input: unknown): input is FightType {
  return typeof input === 'string' && (FIGHT_TYPES as readonly string[]).includes(input)
}

/**
 * Reads the override of a project document, dropping what is not valid, so a
 * hand-edited cartridge cannot crash a fight. What is missing stays missing:
 * the program defaults fill it (resolveFightData).
 */
export function normalizeGen1Config(raw: unknown): Gen1Config | undefined {
  const root = recordOf(raw)
  if (!root) return undefined
  const config: Gen1Config = {}

  const movesRaw = recordOf(root.moves)
  if (movesRaw) {
    const moves: Record<string, MoveData> = {}
    for (const [id, value] of Object.entries(movesRaw)) {
      const one = recordOf(value)
      if (!one || !isType(one.type)) continue
      const move: MoveData = {
        type: one.type,
        cat: one.cat === 'spec' ? 'spec' : 'phys',
        power: whole(one.power, 0, 0, 999),
        acc: whole(one.acc, 100, 0, 100),
        pp: whole(one.pp, 1, 0, 99),
        prio: whole(one.prio, 0, -128, 127)
      }
      if (typeof one.name === 'string' && one.name) move.name = one.name
      const status = recordOf(one.status)
      if (status && typeof status.kind === 'string' && (STATUS_KINDS as string[]).includes(status.kind)) {
        move.status = { kind: status.kind as StatusKind, num: whole(status.num, 255, 0, 255) }
      }
      const stage = recordOf(one.stage)
      if (stage && typeof stage.stat === 'string' && (STAGE_STATS as string[]).includes(stage.stat)) {
        move.stage = {
          stat: stage.stat as StageStat,
          delta: whole(stage.delta, 0, -6, 6),
          target: stage.target === 'self' ? 'self' : 'foe'
        }
      }
      if (one.recoil === 'half') move.recoil = 'half'
      moves[id] = move
    }
    if (Object.keys(moves).length) config.moves = moves
  }

  const fightersRaw = recordOf(root.fighters)
  if (fightersRaw) {
    const fighters: Record<string, FighterData> = {}
    for (const [id, value] of Object.entries(fightersRaw)) {
      const one = recordOf(value)
      if (!one) continue
      const types: FightType[] = []
      if (Array.isArray(one.types)) {
        for (const type of one.types) {
          if (isType(type) && !types.includes(type) && types.length < 2) types.push(type)
        }
      }
      if (!types.length) continue
      if (
        !Array.isArray(one.base) ||
        one.base.length !== 5 ||
        !one.base.every((n) => typeof n === 'number' && isFinite(n))
      ) {
        continue
      }
      const base = one.base.map((n) => whole(n, 1, 1, 999)) as [number, number, number, number, number]
      const moves: string[] = []
      if (Array.isArray(one.moves)) {
        for (const move of one.moves) {
          if (typeof move === 'string' && move && moves.length < 4) moves.push(move)
        }
      }
      if (!moves.length) continue
      const fighter: FighterData = { types, base, moves }
      if (typeof one.name === 'string' && one.name) fighter.name = one.name
      fighters[id] = fighter
    }
    if (Object.keys(fighters).length) config.fighters = fighters
  }

  const encountersRaw = recordOf(root.encounters)
  if (encountersRaw) {
    const encounters: Record<string, EncounterData> = {}
    for (const [id, value] of Object.entries(encountersRaw)) {
      const one = recordOf(value)
      if (!one || typeof one.player !== 'string' || typeof one.enemy !== 'string') continue
      const script: number[] = []
      if (Array.isArray(one.script)) {
        for (const slot of one.script) {
          if (typeof slot === 'number' && isFinite(slot)) script.push(whole(slot, 0, 0, 3))
        }
      }
      encounters[id] = {
        player: one.player,
        playerLevel: whole(one.playerLevel, 5, 1, 100),
        enemy: one.enemy,
        enemyLevel: whole(one.enemyLevel, 5, 1, 100),
        script: script.length ? script : [0]
      }
    }
    if (Object.keys(encounters).length) config.encounters = encounters
  }

  const foesRaw = recordOf(root.foes)
  if (foesRaw) {
    const foes: Record<string, string> = {}
    for (const [kind, id] of Object.entries(foesRaw)) {
      if (typeof id === 'string' && id) foes[kind] = id
    }
    if (Object.keys(foes).length) config.foes = foes
  }

  return Object.keys(config).length ? config : undefined
}

// ------------------------------ 4. The random (§6.3) ------------------------------

/**
 * One xorshift32 for the whole fight; every draw is the low byte of the next
 * state. All integer, as §6.3 asks.
 */
export function xorshift32(state: number): number {
  let x = state >>> 0
  x = (x ^ (x << 13)) >>> 0
  x = (x ^ (x >>> 17)) >>> 0
  x = (x ^ (x << 5)) >>> 0
  return x
}

/** A seed of 0 would stick at 0 forever: it is remapped to a constant. */
export function seedOf(seed: number): number {
  return (seed >>> 0) || 0x9e3779b9
}

// ------------------------------ 5. The stats (§5.2, DV 8, StatExp 0) ------------------------------

export interface Stats {
  hp: number
  atk: number
  def: number
  spd: number
  spc: number
}

/**
 * The five stats of a fighter at a level: the §5.2 formula with DV = 8 and
 * StatExp = 0, so the StatExp term is 0 and every block is a constant of the
 * base and the level. HP gets + Level + 10, the others + 5.
 */
export function statsOf(base: [number, number, number, number, number], level: number): Stats {
  const dv = 8
  const core = (b: number): number => Math.floor(((b + dv) * 2 * level) / 100)
  return {
    hp: core(base[0]) + level + 10,
    atk: core(base[1]) + 5,
    def: core(base[2]) + 5,
    spd: core(base[3]) + 5,
    spc: core(base[4]) + 5
  }
}

// ------------------------------ 6. The stages (§3.2, §3.3) ------------------------------

/** The 13 num/den pairs of §3.2, index 0 = stage −6. Never floats. */
export const STAGE_TABLE: [number, number][] = [
  [25, 100],
  [28, 100],
  [33, 100],
  [40, 100],
  [50, 100],
  [66, 100],
  [1, 1],
  [15, 10],
  [2, 1],
  [25, 10],
  [3, 1],
  [35, 10],
  [4, 1]
]

export function clampStage(stage: number): number {
  return Math.max(-6, Math.min(6, Math.round(stage)))
}

/**
 * The stat a stage gives, recomputed from the unmodified value and clamped to
 * [1, 999] (§3.3): a stage never compounds, it re-reads the base every time.
 */
export function applyStage(base: number, stage: number): number {
  const [num, den] = STAGE_TABLE[clampStage(stage) + 6]
  return Math.max(1, Math.min(999, Math.floor((base * num) / den)))
}

// ------------------------------ 7. Hit, crit, damage (§1, §3.1) ------------------------------

/**
 * The hit chance of a move, §3.1 verbatim: the percent turned into 255ths, the
 * attacker's accuracy stage, the target's evasion read at the mirrored row,
 * clamped to [1, 255]. A move always misses on r ≥ A, so even a 100 % move can
 * miss once in 256.
 */
export function hitChance(move: MoveData, accStage: number, evaStage: number): number {
  let a = Math.floor((move.acc * 255) / 100)
  const [accNum, accDen] = STAGE_TABLE[clampStage(accStage) + 6]
  a = Math.floor((a * accNum) / accDen)
  // The evasion of the target is read at the mirrored row: +1 evasion reads −1.
  const [evaNum, evaDen] = STAGE_TABLE[clampStage(-evaStage) + 6]
  a = Math.floor((a * evaNum) / evaDen)
  return Math.max(1, Math.min(255, a))
}

/** The hit test: a draw r in 0…255 hits iff r < A (§3.1). */
export function hits(chance: number, roll: number): boolean {
  return roll < chance
}

/** The crit threshold: T = baseSpeed div 2, on the species base Speed (§1.2). */
export function critThreshold(baseSpeed: number): number {
  return Math.floor(baseSpeed / 2)
}

/** The crit test: crit iff r < T (§1.2). */
export function isCrit(baseSpeed: number, roll: number): boolean {
  return roll < critThreshold(baseSpeed)
}

export interface DamageRoll {
  level: number
  move: MoveData
  /** The attacker's A and the defender's D, already effective — or unmodified on a crit. */
  attack: number
  defense: number
  /** True when the move's type is one of the user's types (STAB, §1.3). */
  stab: boolean
  defenderTypes: FightType[]
  crit: boolean
  /** The draw for the random factor: R = 217 + (byte mod 39), in 217…255 (§1.1 step 11). */
  byte: number
}

/**
 * The damage pipeline of §1.1, steps 0–12 verbatim, all integer. The +2 of
 * step 8 sits BEFORE stab and type, unlike every later generation. Returns the
 * hit points the target loses; the caller applies min(t, HP) (step 12).
 */
export function damageOf(roll: DamageRoll): number {
  const { move } = roll
  if (move.power === 0) return 0 // step 0: a move with no power does no damage
  let a = roll.attack
  let d = roll.defense
  if (a > 255 || d > 255) {
    // step 2: both are divided by 4. The ROM hangs on D = 0; we refuse it (§6.6).
    a = Math.floor(a / 4)
    d = Math.max(1, Math.floor(d / 4))
  }
  const critical = roll.crit ? 2 : 1
  let t = Math.floor((2 * roll.level * critical) / 5) + 2 // step 3
  t = t * move.power // step 4
  t = t * a // step 5
  t = Math.floor(t / d) // step 6
  t = Math.floor(t / 50) // step 7
  t = t + 2 // step 8: the +2 before stab and type
  if (t > 999) t = 999
  if (roll.stab) t = t + Math.floor(t / 2) // step 9: STAB is +⌊t/2⌋, not ×1.5
  for (const type of roll.defenderTypes) {
    // step 10: once per defender type, in order, truncated per type
    t = Math.floor((t * typeTenths(move.type, type)) / 10)
  }
  if (t <= 1) return t // step 11 leaves a 0 or a 1 alone
  const r = 217 + (roll.byte % 39)
  return Math.floor((t * r) / 255)
}

/** The note a hit earns: super effective, not very effective, or nothing (§2). */
export function effectivenessNote(move: MoveData, defenderTypes: FightType[]): 'super' | 'not' | null {
  let product = 1
  for (const type of defenderTypes) product *= typeTenths(move.type, type)
  const neutral = defenderTypes.length > 1 ? 100 : 10
  if (product > neutral) return 'super'
  if (product < neutral) return 'not'
  return null
}

// ------------------------------ 8. The state of a fight ------------------------------

export interface MoveInstance {
  id: string
  name: string
  move: MoveData
  /** The PP left; 0 means the slot is unselectable (§6.3). */
  pp: number
}

export interface FighterState {
  fighterId: string
  name: string
  level: number
  types: FightType[]
  /** The five stats, calculated once from the base and the level (§5.2). */
  stats: Stats
  /** The species base Speed: the crit threshold is baseSpeed div 2 (§1.2). */
  baseSpeed: number
  hp: number
  maxHp: number
  /** The stat stages, −6…+6, all 0 at the start (§3.2). */
  stages: Record<StageStat, number>
  /** The one major status, if any (§4.1). Freeze is deliberately not here (§6.3). */
  status: StatusKind | null
  /** The sleep counter; 0 for every other status (§4.1, §6.3). */
  statusCounter: number
  moves: MoveInstance[]
}

export interface BattleState {
  /** The seed the fight started from: same seed and same choices replay identically. */
  seed: number
  /** The live xorshift32 state; every draw is its low byte. */
  rng: number
  encounterId: string
  round: number
  /** The enemy script: a move slot per round, cycling; dry slots are skipped. */
  script: number[]
  scriptIndex: number
  player: FighterState
  foe: FighterState
  /** The move both sides fall back on when every slot is dry (§6.3). */
  struggle: MoveInstance
  /** Set when the battle is decided; the fight phase mirrors it. */
  result: 'won' | 'lost' | null
}

/** Creates the state of a fighter from the data files, at a level. */
export function createFighter(fighterId: string, level: number, data: FightData): FighterState {
  const definition = data.fighters[fighterId] ?? data.fighters.stray ?? DEFAULT_FIGHTERS.stray
  const stats = statsOf(definition.base, level)
  const moves: MoveInstance[] = []
  for (const moveId of definition.moves.slice(0, 4)) {
    const move = data.moves[moveId]
    if (move) moves.push({ id: moveId, name: move.name ?? moveId, move, pp: move.pp })
  }
  if (!moves.length) {
    // A fighter whose moves are all unknown still fights: with a Tackle.
    const tackle = data.moves.TACKLE ?? DEFAULT_MOVES.TACKLE
    moves.push({ id: 'TACKLE', name: tackle.name ?? 'Tackle', move: tackle, pp: tackle.pp })
  }
  return {
    fighterId,
    name: definition.name ?? fighterId,
    level,
    types: [...definition.types],
    stats,
    baseSpeed: definition.base[3],
    hp: stats.hp,
    maxHp: stats.hp,
    stages: { atk: 0, def: 0, spd: 0, spc: 0, acc: 0, eva: 0 },
    status: null,
    statusCounter: 0,
    moves
  }
}

/** Creates the state of a battle from an encounter of the data files. */
export function createBattle(options: {
  encounterId: string
  encounter: EncounterData
  seed: number
  data: FightData
}): BattleState {
  const { data, encounter } = options
  const seed = seedOf(options.seed)
  const struggleData = data.moves[STRUGGLE_ID] ?? DEFAULT_MOVES[STRUGGLE_ID]
  return {
    seed,
    rng: seed,
    encounterId: options.encounterId,
    round: 1,
    script: [...encounter.script],
    scriptIndex: 0,
    player: createFighter(encounter.player, encounter.playerLevel, data),
    foe: createFighter(encounter.enemy, encounter.enemyLevel, data),
    struggle: {
      id: STRUGGLE_ID,
      name: struggleData.name ?? 'Struggle',
      move: struggleData,
      pp: struggleData.pp
    },
    result: null
  }
}

export type FightPhase = 'won' | 'lost' | 'ran'

/**
 * How the fight is played. `turns` is the Gen-1 battle of §6; `cursor` is the
 * first-person bar of the cursor-timing combat kind, kept as its own minigame.
 */
export type FightMode = 'turns' | 'cursor'

/** The state of the sliding-mark minigame, when the fight is one. */
export interface MarkFight {
  foeHp: number
  foeMax: number
  heroHp: number
  heroMax: number
  /** True when the hero's points are hearts: a hit costs one heart. */
  heroHeart: boolean
  /** Where the mark is, from 0 to 1 of the bar. */
  at: number
  /** Which way the mark is going. */
  way: 1 | -1
}

export interface Fight {
  /** The character being fought, by id. "wild" for a wild encounter. */
  foeId: string
  /** The battle scene that plays when the fight is won. */
  sceneId: string | null
  foeName: string
  /**
   * The name of the body the player is walking as, written on the hero's card:
   * a chapter that changes the hero fights under that person's name.
   */
  heroName: string
  foeKind: CharacterKind
  /** Where the cursor is in the menu. */
  index: number
  /** Null while the fight runs; set when it is over and waits for one more key. */
  phase: FightPhase | null
  /** The last lines of the fight, read above the menu. */
  log: string[]
  turn: number
  /** The keys as they were last read, so a held key moves the cursor once. */
  pressed: { up: boolean; down: boolean }
  /** How this one is played. */
  mode: FightMode
  /** The Gen-1 battle, when the fight is played in turns; null in the minigame. */
  battle: BattleState | null
  /** The sliding mark, when the fight is the cursor minigame; null in turns. */
  mark: MarkFight | null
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

/** Builds the session wrapper of a fight around a battle or a mark. */
export function createFight(options: {
  foeId: string
  sceneId: string | null
  foeName: string
  heroName: string
  foeKind: CharacterKind
  mode: FightMode
  log: string[]
  battle?: BattleState | null
  mark?: MarkFight | null
  scripted?: boolean
}): Fight {
  return {
    foeId: options.foeId,
    sceneId: options.sceneId,
    foeName: options.foeName,
    heroName: options.heroName,
    foeKind: options.foeKind,
    mode: options.mode,
    log: options.log,
    battle: options.battle ?? null,
    mark: options.mark ?? null,
    scripted: options.scripted,
    index: 0,
    phase: null,
    turn: 1,
    pressed: { up: false, down: false }
  }
}

// ------------------------------ 9. The events of a round ------------------------------

export type Side = 'hero' | 'foe'

/**
 * What happened in a round, in order. `side` is the fighter the event is
 * about: the user for move/miss/damage (damage.hurt is what the target lost),
 * the affected fighter for stage/status/residual/recoil/cannotAct/faint.
 */
export type FightEvent =
  | { kind: 'marker'; grade: CursorGrade }
  | { kind: 'move'; side: Side; move: string }
  | { kind: 'miss'; side: Side; move: string }
  | { kind: 'damage'; side: Side; move: string; hurt: number; crit: boolean; note: 'super' | 'not' | null }
  | { kind: 'stage'; side: Side; stat: StageStat; delta: number }
  | { kind: 'status'; side: Side; status: StatusKind }
  | { kind: 'residual'; side: Side; hurt: number }
  | { kind: 'recoil'; side: Side; hurt: number }
  | { kind: 'cannotAct'; side: Side; reason: 'SLP' | 'PAR' | 'woke' }
  | { kind: 'faint'; side: Side }
  | { kind: 'ran' }
  | { kind: 'won' }
  | { kind: 'lost' }

/** The events that take hit points away, for the hit-stop of the screen. */
export type HurtEvent = Extract<FightEvent, { kind: 'damage' | 'residual' | 'recoil' }>

// ------------------------------ 10. The round loop (§4, §6.3) ------------------------------

/** Draws the low byte of the next xorshift32 state of the fight. */
function draw(battle: BattleState): number {
  battle.rng = xorshift32(battle.rng)
  return battle.rng & 0xff
}

function other(side: Side): Side {
  return side === 'hero' ? 'foe' : 'hero'
}

/**
 * The effective stat: the stage multiplier first, then the status penalty —
 * burn halves Attack, paralysis quarters Speed — applied to the modified stat
 * (§3.3, §4.1). A crit does not come here: it reads the unmodified stats.
 */
export function effectiveStat(fighter: FighterState, stat: 'atk' | 'def' | 'spd' | 'spc'): number {
  const value = applyStage(fighter.stats[stat], fighter.stages[stat])
  if (stat === 'atk' && fighter.status === 'BRN') return Math.max(1, Math.floor(value / 2))
  if (stat === 'spd' && fighter.status === 'PAR') return Math.max(1, Math.floor(value / 4))
  return value
}

/**
 * Who acts first: priority, then effective Speed, then the coin flip —
 * tieByte < 128 gives the player the turn, exactly 50/50 (§4.3, §6.3).
 */
export function firstSide(
  playerPrio: number,
  foePrio: number,
  playerSpeed: number,
  foeSpeed: number,
  tieByte: number
): Side {
  if (playerPrio !== foePrio) return playerPrio > foePrio ? 'hero' : 'foe'
  if (playerSpeed !== foeSpeed) return playerSpeed > foeSpeed ? 'hero' : 'foe'
  return tieByte < 128 ? 'hero' : 'foe'
}

/** The move the player's choice lands on: the slot, or Struggle when all PP are gone (§6.3). */
function playerMoveOf(battle: BattleState, choice: number): MoveInstance {
  const moves = battle.player.moves
  const picked = moves[choice]
  if (picked && picked.pp > 0) return picked
  // A slot at 0 PP is unselectable, so the menu never lands here; if it does,
  // the first move with PP left answers, and only none left means Struggle.
  return moves.find((one) => one.pp > 0) ?? battle.struggle
}

/** The move the enemy script gives this round: dry slots are skipped, cycling (§6.2). */
function scriptedMoveOf(battle: BattleState): MoveInstance {
  const script = battle.script.length ? battle.script : [0]
  for (let step = 0; step < script.length; step += 1) {
    const at = (battle.scriptIndex + step) % script.length
    const instance = battle.foe.moves[script[at]]
    if (instance && instance.pp > 0) {
      battle.scriptIndex = (at + 1) % script.length
      return instance
    }
  }
  // Every scripted slot is dry: Struggle, as for the player (§6.3).
  battle.scriptIndex = (battle.scriptIndex + 1) % script.length
  return battle.struggle
}

/**
 * The status checks before a side acts (§4.3): the sleep counter first — at 0
 * it wakes and still loses that turn — then the paralysis roll, 63/256 (§4.1).
 * Returns true when the side loses its turn.
 */
function losesTurn(battle: BattleState, side: FighterState, who: Side, events: FightEvent[]): boolean {
  if (side.status === 'SLP') {
    side.statusCounter -= 1
    if (side.statusCounter <= 0) {
      side.status = null
      side.statusCounter = 0
      events.push({ kind: 'cannotAct', side: who, reason: 'woke' })
    } else {
      events.push({ kind: 'cannotAct', side: who, reason: 'SLP' })
    }
    return true
  }
  if (side.status === 'PAR' && draw(battle) < 63) {
    events.push({ kind: 'cannotAct', side: who, reason: 'PAR' })
    return true
  }
  return false
}

/** Inflicts the status of a move, under the Gen-1 rules (§4.1, §6.3). */
function tryStatus(
  battle: BattleState,
  target: FighterState,
  who: Side,
  move: MoveData,
  events: FightEvent[]
): void {
  const spec = move.status
  if (!spec) return
  if (target.status) return // one major status at a time
  // The Gen-1 immunity: a status move cannot inflict on a target of its own type.
  if (target.types.includes(move.type)) return
  if (draw(battle) >= spec.num) return // the chance, in 256ths
  target.status = spec.kind
  // Sleep lasts 1…3 turns in a ten-minute chapter, not 1…7 (§6.3).
  target.statusCounter = spec.kind === 'SLP' ? 1 + (draw(battle) % 3) : 0
  events.push({ kind: 'status', side: who, status: spec.kind })
}

/** Applies the stage change of a move, recomputed from the base value (§3.2, §3.3). */
function applyStageChange(
  attacker: FighterState,
  defender: FighterState,
  who: Side,
  move: MoveData,
  events: FightEvent[]
): void {
  const change = move.stage
  if (!change) return
  const self = change.target === 'self'
  const target = self ? attacker : defender
  const before = target.stages[change.stat]
  const after = clampStage(before + change.delta)
  target.stages[change.stat] = after
  // A change that would leave [−6, +6] does nothing (§3.3): delta 0 says so.
  events.push({ kind: 'stage', side: self ? who : other(who), stat: change.stat, delta: after - before })
}

/** A fighter at 0 HP faints, and the battle ends there, mid-round (§4.2). */
function checkFaint(battle: BattleState, side: FighterState, who: Side, events: FightEvent[]): boolean {
  if (side.hp > 0 || battle.result) return false
  events.push({ kind: 'faint', side: who })
  battle.result = who === 'foe' ? 'won' : 'lost'
  events.push(battle.result === 'won' ? { kind: 'won' } : { kind: 'lost' })
  return true
}

/**
 * The residual of burn and poison — max(1, maxHP div 16) — right after the
 * affected fighter acts, inside the round, not at the end of it (§4.2). It
 * ticks even when the fighter lost its turn: poison does not care about sleep.
 */
function residualTick(battle: BattleState, side: FighterState, who: Side, events: FightEvent[]): void {
  if (side.status !== 'BRN' && side.status !== 'PSN') return
  const hurt = Math.max(1, Math.floor(side.maxHp / 16))
  const applied = Math.min(hurt, side.hp)
  side.hp = Math.max(0, side.hp - hurt)
  events.push({ kind: 'residual', side: who, hurt: applied })
  checkFaint(battle, side, who, events)
}

/** One move, from the PP to the hit test to the damage to the side effects (§1, §3, §4). */
function performMove(
  battle: BattleState,
  attacker: FighterState,
  defender: FighterState,
  who: Side,
  instance: MoveInstance,
  events: FightEvent[]
): void {
  const move = instance.move
  const target: Side = other(who)
  // PP is decremented on use, even when the move misses (§6.3); Struggle is not a slot.
  if (instance !== battle.struggle) instance.pp = Math.max(0, instance.pp - 1)
  events.push({ kind: 'move', side: who, move: instance.name })

  // The hit test comes before any of the damage (§1.5, §3.1).
  const chance = hitChance(move, attacker.stages.acc, defender.stages.eva)
  if (!hits(chance, draw(battle))) {
    events.push({ kind: 'miss', side: who, move: instance.name })
    return
  }

  if (move.power > 0) {
    // The crit draw (§1.2), then the random factor of the damage (§1.1 step 11).
    const crit = isCrit(attacker.baseSpeed, draw(battle))
    const byte = draw(battle)
    const atkStat = move.cat === 'phys' ? 'atk' : 'spc'
    const defStat = move.cat === 'phys' ? 'def' : 'spc'
    // A crit ignores stages and the burn halving: the unmodified stats (§1.2).
    const attack = crit ? attacker.stats[atkStat] : effectiveStat(attacker, atkStat)
    const defense = crit ? defender.stats[defStat] : effectiveStat(defender, defStat)
    const hurt = damageOf({
      level: attacker.level,
      move,
      attack,
      defense,
      stab: attacker.types.includes(move.type),
      defenderTypes: defender.types,
      crit,
      byte
    })
    if (hurt <= 0) {
      // A hit the chart truncates to 0 is reported as a miss (§1.1 step 10).
      events.push({ kind: 'miss', side: who, move: instance.name })
      return
    }
    const applied = Math.min(hurt, defender.hp)
    defender.hp = Math.max(0, defender.hp - hurt)
    events.push({
      kind: 'damage',
      side: who,
      move: instance.name,
      hurt: applied,
      crit,
      note: effectivenessNote(move, defender.types)
    })
    if (move.recoil === 'half') {
      // Struggle: the user takes half the damage dealt (§6.3).
      const recoil = Math.floor(applied / 2)
      if (recoil > 0) {
        const back = Math.min(recoil, attacker.hp)
        attacker.hp = Math.max(0, attacker.hp - recoil)
        events.push({ kind: 'recoil', side: who, hurt: back })
        if (checkFaint(battle, attacker, who, events)) return
      }
    }
    if (checkFaint(battle, defender, target, events)) return
  }

  applyStageChange(attacker, defender, who, move, events)
  tryStatus(battle, defender, target, move, events)
}

/**
 * Plays one round of the Gen-1 battle and says what happened, in order. The
 * caller turns the events into words; the fight state carries the result. The
 * last entry of the menu is running away: a fight is won, lost or fled (§6).
 */
export function playTurn(fight: Fight): FightEvent[] {
  const battle = fight.battle
  if (!battle || fight.phase) return []
  if (fight.index >= battle.player.moves.length) {
    fight.phase = 'ran'
    return [{ kind: 'ran' }]
  }
  const events: FightEvent[] = []
  const playerMove = playerMoveOf(battle, fight.index)
  const foeMove = scriptedMoveOf(battle)

  // Turn order: priority, then effective Speed, then the coin flip (§4.3).
  const playerSpeed = effectiveStat(battle.player, 'spd')
  const foeSpeed = effectiveStat(battle.foe, 'spd')
  const tied = playerMove.move.prio === foeMove.move.prio && playerSpeed === foeSpeed
  const first = firstSide(
    playerMove.move.prio,
    foeMove.move.prio,
    playerSpeed,
    foeSpeed,
    tied ? draw(battle) : 0
  )

  const order: [Side, FighterState, FighterState, MoveInstance][] =
    first === 'hero'
      ? [
          ['hero', battle.player, battle.foe, playerMove],
          ['foe', battle.foe, battle.player, foeMove]
        ]
      : [
          ['foe', battle.foe, battle.player, foeMove],
          ['hero', battle.player, battle.foe, playerMove]
        ]

  for (const [who, attacker, defender, instance] of order) {
    if (battle.result) break // a faint ends the round there (§4.2)
    if (!losesTurn(battle, attacker, who, events)) {
      performMove(battle, attacker, defender, who, instance, events)
    }
    if (battle.result) break
    residualTick(battle, attacker, who, events)
  }

  if (battle.result) {
    fight.phase = battle.result
  } else {
    battle.round += 1
    fight.turn += 1
  }
  return events
}

// ------------------------------ 11. The menu ------------------------------

/**
 * The menu under a fight: the moves with the PP left of each, and running
 * away. There is no ball: a chapter fight is won, lost or fled (§6).
 */
export function fightChoices(fight: Fight): string[] {
  const battle = fight.battle
  if (!battle) return [t('Run')]
  return [...battle.player.moves.map((one) => `${one.name} ${one.pp}/${one.move.pp}`), t('Run')]
}

/**
 * The cursor moves one row per press and wraps, like every menu in the game. A
 * move at 0 PP is skipped (§6.3); when all four are dry the cursor may land on
 * them, because any of them means Struggle.
 */
export function fightMoveCursor(fight: Fight, delta: number): void {
  if (fight.phase) return
  const battle = fight.battle
  if (!battle) return // the sliding mark has no menu
  const count = fightChoices(fight).length
  const moves = battle.player.moves
  const anyUsable = moves.some((one) => one.pp > 0)
  let index = fight.index
  for (let step = 0; step < count; step += 1) {
    index = (((index + delta) % count) + count) % count
    if (index >= moves.length) break // running away is always selectable
    if (!anyUsable || moves[index].pp > 0) break
  }
  fight.index = index
}

// ------------------------------ 12. The sliding mark ------------------------------
// The cursor-timing combat kind: one press, and where the mark was. The window
// sits on the middle of the bar and the mark crosses it faster with every turn,
// so a fight that drags on asks for a steadier hand. A hit costs the foe two
// points, a hit on the middle three, and a miss lets the foe answer. This is
// not the Gen-1 pipeline — a timing bar has no types or PP — and it keeps its
// own small arithmetic, floats and all.

/** The middle of the bar: the best place to press. */
export const CURSOR_MIDDLE = 0.5
/** Half the width of the window, as a share of the bar. */
export const CURSOR_ZONE = 0.16
/** How fast the mark crosses the bar, in bars per second, on the first turn. */
const CURSOR_SPEED = 0.9
/** How much faster it goes on each turn after the first, and the most it goes. */
const CURSOR_STEP = 0.12
const CURSOR_TOP = 1.6

export function cursorSpeedOf(fight: Fight): number {
  return Math.min(CURSOR_TOP, CURSOR_SPEED + CURSOR_STEP * Math.max(0, fight.turn - 1))
}

/** Where the mark is: the middle of the bar until the fight moves it. */
export function cursorAt(fight: Fight): number {
  return fight.mark?.at ?? CURSOR_MIDDLE
}

/** Moves the mark for the time that passed, bouncing off the two ends. */
export function advanceCursor(fight: Fight, seconds: number): void {
  if (fight.mode !== 'cursor' || fight.phase || !fight.mark) return
  const mark = fight.mark
  let at = mark.at + mark.way * cursorSpeedOf(fight) * seconds
  let way: 1 | -1 = mark.way
  if (at > 1) {
    at = 2 - at
    way = -1
  } else if (at < 0) {
    at = -at
    way = 1
  }
  mark.at = Math.min(1, Math.max(0, at))
  mark.way = way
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

/** How many hit points the foe of the minigame starts with, by its kind. */
export function cursorFoeHpOf(kind: CharacterKind): number {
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

/** The move the foe of the minigame answers with, by the kind of character it is. */
export function cursorFoeMoveOf(kind: CharacterKind): { name: string; power: number } {
  switch (kind) {
    case 'mage':
      return { name: 'Fire breath', power: 3 }
    case 'boat':
      return { name: 'Bubble', power: 3 }
    case 'farmer':
      return { name: 'Razor leaf', power: 3 }
    case 'scooter':
    case 'ebike':
      return { name: 'Spark', power: 3 }
    default:
      return { name: 'Bump', power: 2 }
  }
}

/**
 * Plays the one press of a cursor fight and says what happened. The caller
 * turns the events into words, exactly as it does for a round.
 */
export function playCursorTurn(fight: Fight, roll: number): FightEvent[] {
  const mark = fight.mark
  if (!mark || fight.phase) return []
  const grade = cursorGrade(fight)
  const events: FightEvent[] = [{ kind: 'marker', grade }]
  if (grade === 'miss') {
    const answer = cursorFoeMoveOf(fight.foeKind)
    const hurt = mark.heroHeart ? 1 : Math.max(1, Math.round(answer.power * (0.85 + roll * 0.3)))
    mark.heroHp = Math.max(0, mark.heroHp - hurt)
    events.push({ kind: 'move', side: 'foe', move: answer.name })
    events.push({ kind: 'damage', side: 'foe', move: answer.name, hurt, crit: false, note: null })
    if (mark.heroHp <= 0) {
      fight.phase = 'lost'
      events.push({ kind: 'faint', side: 'hero' }, { kind: 'lost' })
    } else {
      fight.turn += 1
    }
    return events
  }
  const hurt = grade === 'perfect' ? 3 : 2
  mark.foeHp = Math.max(0, mark.foeHp - hurt)
  const name = grade === 'perfect' ? 'Clean hit' : 'Hit'
  events.push({ kind: 'move', side: 'hero', move: name })
  events.push({ kind: 'damage', side: 'hero', move: name, hurt, crit: false, note: null })
  if (mark.foeHp <= 0) {
    fight.phase = 'won'
    events.push({ kind: 'faint', side: 'foe' }, { kind: 'won' })
  } else {
    fight.turn += 1
  }
  return events
}
