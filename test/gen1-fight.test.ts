// The Gen-1 battle pipeline of design/combat.md §6, tested rule by rule: the
// stats, the type chart, the damage pipeline of §1.1 verbatim, the hit test of
// §3.1, the crits of §1.2, the stages of §3.2, the status of §4, the PP and
// Struggle, the turn order, and the seeded replay. Every number here is an
// integer, as §6.3 demands.

import { describe, expect, it } from 'vitest'

import {
  DEFAULT_ENCOUNTERS,
  DEFAULT_FIGHTERS,
  DEFAULT_FIGHT_DATA,
  DEFAULT_MOVES,
  FIGHT_TYPES,
  STRUGGLE_ID,
  applyStage,
  clampStage,
  createBattle,
  createFight,
  createFighter,
  critThreshold,
  damageOf,
  effectiveStat,
  effectivenessNote,
  fightMoveCursor,
  firstSide,
  hitChance,
  hits,
  isCrit,
  normalizeGen1Config,
  playTurn,
  resolveFightData,
  seedOf,
  statsOf,
  typeTenths,
  xorshift32,
  type EncounterData,
  type Fight,
  type FightData,
  type FightEvent,
  type MoveData
} from '../src/shared/fight'

// ------------------------------ helpers ------------------------------

const SCRATCH = DEFAULT_MOVES.SCRATCH
const EMBER = DEFAULT_MOVES.EMBER
const WATERGUN = DEFAULT_MOVES.WATERGUN
const GROWL = DEFAULT_MOVES.GROWL
const TACKLE = DEFAULT_MOVES.TACKLE
const ROCKTHROW = DEFAULT_MOVES.ROCKTHROW
const STRUGGLE = DEFAULT_MOVES.STRUGGLE

/** A fight wrapper around a battle of the default data. */
function fightOf(encounterId: string, seed: number, data: FightData = DEFAULT_FIGHT_DATA): Fight {
  const encounter = data.encounters[encounterId] ?? DEFAULT_ENCOUNTERS[encounterId]
  return createFight({
    foeId: 'foe',
    sceneId: null,
    foeName: 'Foe',
    heroName: 'Hero',
    foeKind: 'mage',
    mode: 'turns',
    log: [],
    battle: createBattle({ encounterId, encounter, seed, data })
  })
}

/** A fight wrapper around a hand-written encounter. */
function fightWith(encounter: EncounterData, seed: number, data: FightData = DEFAULT_FIGHT_DATA): Fight {
  return createFight({
    foeId: 'foe',
    sceneId: null,
    foeName: 'Foe',
    heroName: 'Hero',
    foeKind: 'mage',
    mode: 'turns',
    log: [],
    battle: createBattle({ encounterId: 'custom', encounter, seed, data })
  })
}

/**
 * Finds a seed whose first draws satisfy the given predicates, so a round can
 * be rigged: a hit, a crit, a miss, a status. The draws are the low bytes of
 * the xorshift32 states, exactly as the fight draws them.
 */
function seedWith(predicates: ((byte: number) => boolean)[]): number {
  for (let seed = 1; seed < 500000; seed += 1) {
    let state = seed
    let ok = true
    for (const predicate of predicates) {
      state = xorshift32(state)
      if (!predicate(state & 0xff)) {
        ok = false
        break
      }
    }
    if (ok) return seed
  }
  throw new Error('no seed satisfies the draws')
}

const ANY = () => true
const HIT = (byte: number) => byte < 255
const NO_CRIT_HERO = (byte: number) => byte >= 30 // hero: T = 60 div 2

function eventsOf(fight: Fight, choice: number): FightEvent[] {
  fight.index = choice
  return playTurn(fight)
}

function kinds(events: FightEvent[]): string[] {
  return events.map((event) => event.kind)
}

// ------------------------------ the stats (§5.2) ------------------------------

describe('the stats, DV 8 and StatExp 0', () => {
  it('reproduces the stat blocks of the design §6.4', () => {
    expect(statsOf([60, 50, 50, 60, 45], 8)).toEqual({ hp: 28, atk: 14, def: 14, spd: 15, spc: 13 })
    expect(statsOf([40, 45, 40, 50, 35], 6)).toEqual({ hp: 21, atk: 11, def: 10, spd: 11, spc: 10 })
    expect(statsOf([70, 65, 70, 45, 45], 10)).toEqual({ hp: 35, atk: 19, def: 20, spd: 15, spc: 15 })
    expect(statsOf([80, 65, 70, 40, 40], 12)).toEqual({ hp: 43, atk: 22, def: 23, spd: 16, spc: 16 })
  })

  it('gives HP the + level + 10 and the other stats the + 5', () => {
    const stats = statsOf([50, 50, 50, 50, 50], 10)
    expect(stats.hp - stats.atk).toBe(10 + 5) // level + 10 against 5
  })
})

// ------------------------------ the type chart (§6.1) ------------------------------

describe('the seven types', () => {
  it('has seven types and no immunity anywhere, so a fight cannot soft-lock', () => {
    expect(FIGHT_TYPES).toHaveLength(7)
    for (const attack of FIGHT_TYPES) {
      for (const defend of FIGHT_TYPES) {
        expect(typeTenths(attack, defend)).toBeGreaterThan(0)
      }
    }
  })

  it('says what hurts what, in tenths', () => {
    expect(typeTenths('FIRE', 'GRASS')).toBe(20)
    expect(typeTenths('FIRE', 'WATER')).toBe(5)
    expect(typeTenths('WATER', 'ROCK')).toBe(20)
    expect(typeTenths('WATER', 'GRASS')).toBe(5)
    expect(typeTenths('ELECTRIC', 'FLYING')).toBe(20)
    expect(typeTenths('GRASS', 'FLYING')).toBe(5)
    expect(typeTenths('ROCK', 'FIRE')).toBe(20)
    expect(typeTenths('FLYING', 'GRASS')).toBe(20)
    expect(typeTenths('NORMAL', 'ROCK')).toBe(5)
    expect(typeTenths('NORMAL', 'NORMAL')).toBe(10)
    expect(typeTenths('ELECTRIC', 'NORMAL')).toBe(10)
  })
})

// ------------------------------ the damage pipeline (§1.1) ------------------------------

describe('the damage pipeline, steps 0-12 verbatim', () => {
  it('reproduces the worked example of §1.1: 12 hit points', () => {
    // L12, power 40, A 18, D 23, STAB, 2×, no crit, R = 235 (byte 18).
    const hurt = damageOf({
      level: 12,
      move: { ...EMBER, power: 40 },
      attack: 18,
      defense: 23,
      stab: true,
      defenderTypes: ['GRASS'],
      crit: false,
      byte: 18
    })
    expect(hurt).toBe(12)
  })

  it('reproduces the per-hit lines of §6.4 at the extremes of the random factor', () => {
    const roll = (move: MoveData, level: number, attack: number, defense: number, stab: boolean, types: never[], byte: number) =>
      damageOf({ level, move, attack, defense, stab, defenderTypes: types, crit: false, byte })
    // F1: Scratch 40 STAB against the Stray: 8–10.
    expect(roll(SCRATCH, 8, 14, 10, true, ['NORMAL'] as never[], 0)).toBe(8)
    expect(roll(SCRATCH, 8, 14, 10, true, ['NORMAL'] as never[], 38)).toBe(10)
    // F2: Ember 2× against the Heron: 10–12; Water Gun ½×: 2–3.
    expect(roll(EMBER, 10, 15, 15, false, ['GRASS'] as never[], 0)).toBe(10)
    expect(roll(EMBER, 10, 15, 15, false, ['GRASS'] as never[], 38)).toBe(12)
    expect(roll(WATERGUN, 10, 15, 15, false, ['GRASS'] as never[], 0)).toBe(2)
    expect(roll(WATERGUN, 10, 15, 15, false, ['GRASS'] as never[], 38)).toBe(3)
    // F3: Rock Throw STAB against the hero: 11–13.
    expect(roll(ROCKTHROW, 12, 22, 18, true, ['NORMAL'] as never[], 0)).toBe(11)
    expect(roll(ROCKTHROW, 12, 22, 18, true, ['NORMAL'] as never[], 38)).toBe(13)
  })

  it('keeps the +2 before STAB, so a resisted hit still does 2, not 0', () => {
    // Water Gun into a Grass type: the weakest line of §6.4, and never nothing.
    for (let byte = 0; byte < 256; byte += 1) {
      const hurt = damageOf({
        level: 10,
        move: WATERGUN,
        attack: 15,
        defense: 15,
        stab: false,
        defenderTypes: ['GRASS'],
        crit: false,
        byte
      })
      expect(hurt).toBeGreaterThanOrEqual(2)
    }
  })

  it('does no damage at all with a move of power 0 (step 0)', () => {
    expect(
      damageOf({ level: 8, move: GROWL, attack: 14, defense: 10, stab: true, defenderTypes: ['NORMAL'], crit: false, byte: 0 })
    ).toBe(0)
  })

  it('doubles the level term on a crit, and caps the base at 999 (step 8)', () => {
    const base = { move: SCRATCH, attack: 14, defense: 10, stab: true, defenderTypes: ['NORMAL'] as never[], byte: 0 }
    expect(damageOf({ ...base, level: 8, crit: false })).toBe(8)
    expect(damageOf({ ...base, level: 8, crit: true })).toBe(12)
    const capped = damageOf({
      level: 100,
      move: { ...SCRATCH, power: 999 },
      attack: 999,
      defense: 1,
      stab: false,
      defenderTypes: ['NORMAL'],
      crit: true,
      byte: 38
    })
    expect(capped).toBe(999)
  })

  it('divides both stats by 4 when one is over 255, and never divides by 0 (step 2)', () => {
    const over = damageOf({
      level: 8,
      move: SCRATCH,
      attack: 300,
      defense: 3,
      stab: true,
      defenderTypes: ['NORMAL'],
      crit: false,
      byte: 0
    })
    const divided = damageOf({
      level: 8,
      move: SCRATCH,
      attack: 75,
      defense: 1,
      stab: true,
      defenderTypes: ['NORMAL'],
      crit: false,
      byte: 0
    })
    expect(over).toBe(divided)
    expect(Number.isFinite(over)).toBe(true)
  })

  it('truncates once per defender type, not once for the pair (§2)', () => {
    // A 2×/2× pair runs t·20 div 10 · 20 div 10, with two truncations.
    const move: MoveData = { ...WATERGUN, type: 'WATER' }
    const dual = damageOf({
      level: 10,
      move,
      attack: 15,
      defense: 15,
      stab: false,
      defenderTypes: ['FIRE', 'ROCK'],
      crit: false,
      byte: 38
    })
    // One 4× step would give a different number than two truncated 2× steps.
    const single = damageOf({
      level: 10,
      move: { ...move, power: move.power * 4 },
      attack: 15,
      defense: 15,
      stab: false,
      defenderTypes: ['NORMAL'],
      crit: false,
      byte: 38
    })
    expect(dual).not.toBe(single)
    expect(effectivenessNote(move, ['FIRE', 'ROCK'])).toBe('super')
    expect(effectivenessNote(move, ['WATER', 'GRASS'])).toBe('not')
    expect(effectivenessNote(move, ['NORMAL'])).toBeNull()
  })
})

// ------------------------------ the hit test (§3.1) ------------------------------

describe('the hit test', () => {
  it('turns the percent into 255ths, so a 100 % move misses once in 256', () => {
    expect(hitChance(SCRATCH, 0, 0)).toBe(255)
    expect(hitChance(TACKLE, 0, 0)).toBe(242) // 95 %
    expect(hitChance(ROCKTHROW, 0, 0)).toBe(165) // 65 %
    expect(hits(255, 254)).toBe(true)
    expect(hits(255, 255)).toBe(false) // the 1/256 miss
    expect(hits(1, 0)).toBe(true)
    expect(hits(1, 1)).toBe(false)
  })

  it('applies the accuracy stage and the mirrored evasion row (§3.1)', () => {
    expect(hitChance(SCRATCH, -1, 0)).toBe(168) // 255 · 66 div 100
    expect(hitChance(SCRATCH, 0, 1)).toBe(168) // +1 evasion reads the −1 row
    expect(hitChance(SCRATCH, -1, 1)).toBe(110) // both: 66/100 × 66/100
    expect(hitChance(SCRATCH, 2, 0)).toBe(255) // clamped at 255
  })

  it('never goes below 1, so every move can hit (§3.1 clamp)', () => {
    const tiny: MoveData = { ...SCRATCH, acc: 1 }
    expect(hitChance(tiny, -6, 6)).toBe(1)
  })
})

// ------------------------------ the crits (§1.2) ------------------------------

describe('the critical hits', () => {
  it('uses T = baseSpeed div 2 on the species base Speed', () => {
    expect(critThreshold(60)).toBe(30) // Hero
    expect(critThreshold(50)).toBe(25) // Stray
    expect(critThreshold(45)).toBe(22) // Heron
    expect(critThreshold(40)).toBe(20) // Keeper
    expect(isCrit(60, 29)).toBe(true)
    expect(isCrit(60, 30)).toBe(false)
  })

  it('ignores the stages: a crit reads the unmodified stats (§1.2)', () => {
    const fight = fightOf('f1', seedWith([HIT, (b) => b < 30, (b) => b === 0]))
    const battle = fight.battle!
    battle.player.stages.atk = -6 // would drop the Attack from 14 to 3
    const events = eventsOf(fight, 0)
    const damage = events.find((event) => event.kind === 'damage')
    expect(damage).toMatchObject({ kind: 'damage', crit: true, hurt: 12 })
    // 12 is the crit damage with the UNMODIFIED Attack of 14, not with 3.
    expect(battle.foe.hp).toBe(21 - 12)
  })

  it('halves the physical Attack of a burnt fighter, and not the Special (§4.1)', () => {
    const fighter = createFighter('hero', 8, DEFAULT_FIGHT_DATA)
    fighter.status = 'BRN'
    expect(effectiveStat(fighter, 'atk')).toBe(7) // max(1, 14 div 2)
    expect(effectiveStat(fighter, 'spc')).toBe(13) // burn does not touch Special
    fighter.status = 'PAR'
    expect(effectiveStat(fighter, 'spd')).toBe(3) // max(1, 15 div 4)
    expect(effectiveStat(fighter, 'atk')).toBe(14)

    // And in a fight: a burnt Scratch does 5, not 8.
    const fight = fightOf('f1', seedWith([HIT, NO_CRIT_HERO, (b) => b === 0]))
    fight.battle!.player.status = 'BRN'
    const events = eventsOf(fight, 0)
    expect(events.find((event) => event.kind === 'damage')).toMatchObject({ hurt: 5, crit: false })
  })
})

// ------------------------------ the stages (§3.2, §3.3) ------------------------------

describe('the stat stages', () => {
  it('uses the 13 integer pairs of §3.2, truncated', () => {
    expect(applyStage(21, 1)).toBe(31) // 21 · 15 div 10 = 31, not 31.5
    expect(applyStage(100, -6)).toBe(25)
    expect(applyStage(100, -1)).toBe(66)
    expect(applyStage(100, 0)).toBe(100)
    expect(applyStage(100, 6)).toBe(400)
    expect(applyStage(14, 1)).toBe(21)
  })

  it('clamps the result to [1, 999] and the stage to [−6, +6]', () => {
    expect(applyStage(1, -6)).toBe(1)
    expect(applyStage(999, 6)).toBe(999)
    expect(clampStage(7)).toBe(6)
    expect(clampStage(-7)).toBe(-6)
  })

  it('lowers the foe with Growl, recomputed from the base value', () => {
    const fight = fightOf('f1', seedWith([HIT]))
    const events = eventsOf(fight, 3) // Growl
    expect(events).toContainEqual({ kind: 'stage', side: 'foe', stat: 'atk', delta: -1 })
    expect(fight.battle!.foe.stages.atk).toBe(-1)
    expect(effectiveStat(fight.battle!.foe, 'atk')).toBe(7) // 11 · 66 div 100
  })

  it('does nothing when the stage would leave [−6, +6] (§3.3)', () => {
    const fight = fightOf('f1', seedWith([HIT]))
    fight.battle!.foe.stages.atk = -6
    const events = eventsOf(fight, 3)
    expect(events).toContainEqual({ kind: 'stage', side: 'foe', stat: 'atk', delta: 0 })
    expect(fight.battle!.foe.stages.atk).toBe(-6)
  })

  it('raises the user with a self-targeted stage move (Harden)', () => {
    // The Heron opens with Harden: slot 2 of its set.
    const encounter: EncounterData = { player: 'hero', playerLevel: 8, enemy: 'heron', enemyLevel: 10, script: [2] }
    // Both sides are at Speed 15: the tie draw comes first, then the moves.
    const fight = fightWith(encounter, seedWith([ANY, HIT, HIT, ANY, ANY, ANY]))
    const events = eventsOf(fight, 0)
    expect(events).toContainEqual({ kind: 'stage', side: 'foe', stat: 'def', delta: 1 })
    expect(fight.battle!.foe.stages.def).toBe(1)
  })
})

// ------------------------------ the status (§4, §6.3) ------------------------------

describe('the status conditions', () => {
  it('inflicts a burn with the side-effect chance in 256ths (Ember, 26/256)', () => {
    const fight = fightOf('f1', seedWith([HIT, ANY, ANY, (b) => b < 26]))
    const events = eventsOf(fight, 2) // Ember
    expect(events).toContainEqual({ kind: 'status', side: 'foe', status: 'BRN' })
    expect(fight.battle!.foe.status).toBe('BRN')
  })

  it('respects the Gen-1 immunity: a status move cannot inflict on its own type', () => {
    const data = resolveFightData({
      fighters: { emberling: { types: ['FIRE'], base: [40, 45, 40, 50, 35], moves: ['TACKLE'] } },
      encounters: { fx: { player: 'hero', playerLevel: 8, enemy: 'emberling', enemyLevel: 6, script: [0] } }
    })
    const fight = fightOf('fx', seedWith([HIT, ANY, ANY, (b) => b < 26]), data)
    eventsOf(fight, 2) // Ember into a Fire type
    expect(fight.battle!.foe.status).toBeNull()
  })

  it('allows only one major status at a time (§4.1)', () => {
    const fight = fightOf('f1', seedWith([HIT, ANY, ANY, (b) => b < 26]))
    fight.battle!.foe.status = 'PSN'
    eventsOf(fight, 2)
    expect(fight.battle!.foe.status).toBe('PSN')
  })

  it('ticks burn and poison right after the affected fighter acts (§4.2)', () => {
    const fight = fightOf('f1', seedWith([HIT, ANY, ANY]))
    fight.battle!.player.status = 'PSN'
    const events = eventsOf(fight, 0)
    const residual = events.findIndex((event) => event.kind === 'residual')
    const foeMove = events.findIndex((event) => event.kind === 'move' && event.side === 'foe')
    expect(residual).toBeGreaterThanOrEqual(0)
    expect(events[residual]).toEqual({ kind: 'residual', side: 'hero', hurt: 1 }) // 28 div 16 = 1
    // The tick runs inside the round, before the foe answers, not at its end.
    expect(residual).toBeLessThan(foeMove)
  })

  it('ends the fight when the residual faints the foe, mid-round (§4.2)', () => {
    // The hero misses on purpose (byte 255 against A = 255); the burnt foe at
    // 1 HP ticks after its own action and faints: the hero wins.
    const fight = fightOf('f1', seedWith([(b) => b === 255]))
    fight.battle!.foe.hp = 1
    fight.battle!.foe.status = 'BRN'
    const events = eventsOf(fight, 0)
    expect(kinds(events)).toContain('residual')
    expect(events).toContainEqual({ kind: 'faint', side: 'foe' })
    expect(fight.phase).toBe('won')
  })

  it('puts a fighter to sleep for 1…3 of its own turns, and it still loses the waking turn', () => {
    const fight = fightOf('f1', 7)
    fight.battle!.player.status = 'SLP'
    fight.battle!.player.statusCounter = 2
    const first = eventsOf(fight, 0)
    expect(first).toContainEqual({ kind: 'cannotAct', side: 'hero', reason: 'SLP' })
    expect(fight.battle!.player.moves[0].pp).toBe(10) // no move used, no PP spent
    const second = eventsOf(fight, 0)
    expect(second).toContainEqual({ kind: 'cannotAct', side: 'hero', reason: 'woke' })
    expect(fight.battle!.player.status).toBeNull()
    expect(fight.battle!.player.moves[0].pp).toBe(10) // the waking turn is lost too
    const third = eventsOf(fight, 0)
    expect(kinds(third)).toContain('move')
    expect(fight.battle!.player.moves[0].pp).toBe(9)
  })

  it('sets the sleep counter to 1 + (draw mod 3) on infliction (§6.3)', () => {
    const data = resolveFightData({
      moves: {
        TESTSLEEP: { name: 'Test Sleep', type: 'NORMAL', cat: 'phys', power: 0, acc: 100, pp: 5, prio: 0, status: { kind: 'SLP', num: 255 } }
      },
      fighters: { hero: { types: ['NORMAL'], base: [60, 50, 50, 60, 45], moves: ['TESTSLEEP', 'SCRATCH', 'WATERGUN', 'EMBER'] } }
    })
    for (const seed of [3, 11, 42]) {
      const fight = fightOf('f1', seed, data)
      fight.index = 0
      playTurn(fight)
      const foe = fight.battle!.foe
      if (foe.status === 'SLP') {
        expect(foe.statusCounter).toBeGreaterThanOrEqual(1)
        expect(foe.statusCounter).toBeLessThanOrEqual(3)
      }
    }
  })

  it('can cost a paralysed fighter its turn, 63/256 of the time (§4.1)', () => {
    const fight = fightOf('f1', seedWith([HIT, ANY, ANY, (b) => b < 63]))
    fight.battle!.foe.status = 'PAR'
    const events = eventsOf(fight, 0)
    expect(events).toContainEqual({ kind: 'cannotAct', side: 'foe', reason: 'PAR' })
    expect(kinds(events)).not.toContain('miss')
    expect(events.some((event) => event.kind === 'move' && event.side === 'foe')).toBe(false)
    expect(fight.battle!.foe.moves[0].pp).toBe(25) // no move used, no PP spent
  })
})

// ------------------------------ PP and Struggle (§6.3) ------------------------------

describe('PP and Struggle', () => {
  it('decrements PP on use, even when the move misses', () => {
    const fight = fightOf('f1', seedWith([(b) => b === 255])) // a miss against A = 255
    const events = eventsOf(fight, 0)
    expect(events).toContainEqual({ kind: 'miss', side: 'hero', move: 'Scratch' })
    expect(fight.battle!.player.moves[0].pp).toBe(9)
  })

  it('falls back on Struggle when all four moves are dry, with half recoil', () => {
    const fight = fightOf('f1', seedWith([HIT, ANY, ANY]))
    for (const move of fight.battle!.player.moves) move.pp = 0
    const events = eventsOf(fight, 0)
    expect(events).toContainEqual({ kind: 'move', side: 'hero', move: 'Struggle' })
    const damage = events.find((event) => event.kind === 'damage')
    const recoil = events.find((event) => event.kind === 'recoil')
    expect(damage).toBeDefined()
    expect(recoil).toEqual({ kind: 'recoil', side: 'hero', hurt: Math.floor((damage as { hurt: number }).hurt / 2) })
    expect(fight.battle!.struggle.pp).toBe(STRUGGLE.pp) // Struggle spends nothing
    expect(fight.battle!.player.moves.every((move) => move.pp === 0)).toBe(true)
  })

  it('can lose the fight on the recoil of Struggle', () => {
    const fight = fightOf('f1', seedWith([HIT, ANY, ANY]))
    for (const move of fight.battle!.player.moves) move.pp = 0
    fight.battle!.player.hp = 1
    const events = eventsOf(fight, 0)
    expect(events).toContainEqual({ kind: 'faint', side: 'hero' })
    expect(fight.phase).toBe('lost')
  })

  it('skips a dry slot in the menu, unless all four are dry', () => {
    const fight = fightOf('f1', 5)
    fight.battle!.player.moves[1].pp = 0
    fight.index = 0
    fightMoveCursor(fight, 1)
    expect(fight.index).toBe(2) // slot 1 is dry: skipped
    fightMoveCursor(fight, -1)
    expect(fight.index).toBe(0)
    fightMoveCursor(fight, -1)
    expect(fight.index).toBe(4) // Run is always selectable
    // All four dry: the cursor may land on them, because any means Struggle.
    for (const move of fight.battle!.player.moves) move.pp = 0
    fight.index = 0
    fightMoveCursor(fight, 1)
    expect(fight.index).toBe(1)
  })

  it('skips the dry slots of the enemy script, cycling (§6.2)', () => {
    // The Heron script is [0, 1, 3, 1, 0, 2]: slot 3 is Sleep Powder, 1 PP.
    const fight = fightOf('f2', seedWith([ANY, HIT, ANY, ANY, ANY, ANY, ANY, ANY]))
    fight.battle!.foe.moves[3].pp = 0 // the powder is spent before the fight
    const seen: string[] = []
    for (let round = 0; round < 6 && !fight.phase; round += 1) {
      fight.index = 3 // Growl: harmless, and never KOs
      const events = playTurn(fight)
      const move = events.find((event) => event.kind === 'move' && event.side === 'foe')
      if (move && move.kind === 'move') seen.push(move.move)
    }
    expect(seen).not.toContain('Sleep Powder')
    expect(seen.length).toBeGreaterThan(0)
  })
})

// ------------------------------ the turn order (§4.3) ------------------------------

describe('the turn order', () => {
  it('goes by priority, then effective Speed, then the coin flip', () => {
    expect(firstSide(1, 0, 5, 99, 0)).toBe('hero') // priority beats Speed
    expect(firstSide(0, 1, 99, 5, 0)).toBe('foe')
    expect(firstSide(0, 0, 15, 11, 0)).toBe('hero')
    expect(firstSide(0, 0, 11, 15, 0)).toBe('foe')
    expect(firstSide(0, 0, 10, 10, 127)).toBe('hero') // tie: rng < 128
    expect(firstSide(0, 0, 10, 10, 128)).toBe('foe')
  })

  it('lets the faster side act first in a fight', () => {
    const fight = fightOf('f1', 9) // the hero's 15 Speed against the Stray's 11
    const events = eventsOf(fight, 0)
    expect(events[0]).toMatchObject({ kind: 'move', side: 'hero' })
  })

  it('flips a coin on equal Speed, and the draw decides', () => {
    // The hero at 8 (Speed 15) against the Heron at 10 (Speed 15): a tie.
    const encounter: EncounterData = { player: 'hero', playerLevel: 8, enemy: 'heron', enemyLevel: 10, script: [0] }
    const heroFirst = fightWith(encounter, seedWith([(b) => b < 128]))
    expect(eventsOf(heroFirst, 0)[0]).toMatchObject({ kind: 'move', side: 'hero' })
    const foeFirst = fightWith(encounter, seedWith([(b) => b >= 128]))
    expect(eventsOf(foeFirst, 0)[0]).toMatchObject({ kind: 'move', side: 'foe' })
  })

  it('counts the paralysis quarter of Speed in the order (§4.1)', () => {
    const fight = fightOf('f1', 9)
    fight.battle!.player.status = 'PAR' // hero Speed 15 -> 3, under the Stray's 11
    const events = eventsOf(fight, 0)
    expect(events[0]).toMatchObject({ kind: 'move', side: 'foe' })
  })
})

// ------------------------------ the random and the replay (§6.3) ------------------------------

describe('the one xorshift32 and the seeded replay', () => {
  it('is a known xorshift32, and a seed of 0 is remapped', () => {
    expect(xorshift32(1)).toBe(270369)
    expect(xorshift32(1) & 0xff).toBe(33)
    expect(xorshift32(0)).toBe(0) // why the remap exists
    expect(seedOf(0)).toBe(0x9e3779b9)
    expect(seedOf(12345)).toBe(12345)
  })

  it('keeps the seed in the battle state', () => {
    const fight = fightOf('f1', 12345)
    expect(fight.battle!.seed).toBe(12345)
    expect(fight.battle!.rng).toBe(12345)
  })

  it('replays identically from the same seed and the same choices', () => {
    const choices = [2, 2, 0, 1, 3, 2, 0]
    const run = () => {
      const fight = fightOf('f2', 12345)
      const log: FightEvent[][] = []
      for (const choice of choices) {
        if (fight.phase) break
        log.push(eventsOf(fight, choice))
      }
      return { log, battle: fight.battle, phase: fight.phase }
    }
    const a = run()
    const b = run()
    expect(JSON.stringify(a.log)).toBe(JSON.stringify(b.log))
    expect(JSON.stringify(a.battle)).toBe(JSON.stringify(b.battle))
    expect(a.phase).toBe(b.phase)
  })

  it('diverges with a different seed', () => {
    const run = (seed: number) => {
      const fight = fightOf('f2', seed)
      const log: FightEvent[][] = []
      for (const choice of [2, 2, 2]) {
        if (fight.phase) break
        log.push(eventsOf(fight, choice))
      }
      return JSON.stringify(log)
    }
    expect(run(1)).not.toBe(run(2))
  })
})

// ------------------------------ the data files and the override (§6.2) ------------------------------

describe('the data files and the project override', () => {
  it('ships the encounters of §6.2 as program defaults', () => {
    expect(DEFAULT_ENCOUNTERS.f1).toEqual({ player: 'hero', playerLevel: 8, enemy: 'stray', enemyLevel: 6, script: [0] })
    expect(DEFAULT_ENCOUNTERS.f2.script).toEqual([0, 1, 3, 1, 0, 2])
    expect(DEFAULT_ENCOUNTERS.f3.script).toEqual([0, 1, 0, 3, 1])
    expect(DEFAULT_FIGHTERS.hero.moves).toEqual(['SCRATCH', 'WATERGUN', 'EMBER', 'GROWL'])
    expect(DEFAULT_MOVES[STRUGGLE_ID].recoil).toBe('half')
  })

  it('never makes the easter-egg fighter the player of a default fight', () => {
    // A generic program must not ship anybody as its player: every default
    // encounter is played as the neutral hero, and none names the easter egg.
    for (const encounter of Object.values(DEFAULT_ENCOUNTERS)) {
      expect(encounter.player).not.toBe('grisbino')
      expect(DEFAULT_FIGHTERS[encounter.player].name).not.toBe('Grisbino')
    }
    expect(DEFAULT_FIGHTERS.hero.name).toBe('Hero')
    // The easter egg is still there for a maker who names it in the project.
    expect(DEFAULT_FIGHTERS.grisbino.name).toBe('Grisbino')
  })

  it('merges the project override over the defaults by key', () => {
    const data = resolveFightData({
      moves: { SCRATCH: { ...DEFAULT_MOVES.SCRATCH, power: 99 } },
      foes: { mage: 'f3' }
    })
    expect(data.moves.SCRATCH.power).toBe(99)
    expect(data.moves.EMBER).toEqual(DEFAULT_MOVES.EMBER) // the rest stays default
    expect(data.encounters.f1).toEqual(DEFAULT_ENCOUNTERS.f1)
    expect(resolveFightData().moves.SCRATCH.power).toBe(40)
  })

  it('reads a project document and drops what is not valid', () => {
    const config = normalizeGen1Config({
      moves: {
        GOOD: { type: 'FIRE', cat: 'spec', power: 40, acc: 100, pp: 5, prio: 0 },
        BAD: { type: 'LAVA', cat: 'spec', power: 40, acc: 100, pp: 5, prio: 0 }
      },
      fighters: {
        GOOD: { types: ['FIRE'], base: [1, 2, 3, 4, 5], moves: ['GOOD'] },
        BAD: { types: ['FIRE'], base: [1, 2], moves: ['GOOD'] }
      },
      foes: { mage: 'f3', bad: 7 }
    })
    expect(config?.moves?.GOOD.type).toBe('FIRE')
    expect(config?.moves?.BAD).toBeUndefined()
    expect(config?.fighters?.GOOD.base).toEqual([1, 2, 3, 4, 5])
    expect(config?.fighters?.BAD).toBeUndefined()
    expect(config?.foes).toEqual({ mage: 'f3' })
    expect(normalizeGen1Config('nonsense')).toBeUndefined()
    expect(normalizeGen1Config({ moves: { BAD: { type: 'LAVA' } } })).toBeUndefined()
  })

  it('falls back on a Stray for an unknown fighter, and skips unknown moves', () => {
    const fighter = createFighter('nobody', 6, DEFAULT_FIGHT_DATA)
    expect(fighter.fighterId).toBe('nobody')
    expect(fighter.maxHp).toBe(21) // the Stray's block at 6
    const data = resolveFightData({
      fighters: { odd: { types: ['NORMAL'], base: [40, 45, 40, 50, 35], moves: ['NOPE'] } }
    })
    const odd = createFighter('odd', 6, data)
    expect(odd.moves[0].id).toBe('TACKLE') // a fighter with no known move still fights
  })
})

// ------------------------------ the shape of a fight (§6.5) ------------------------------

describe('the difficulty curve of §6.5, loosely', () => {
  function winRate(encounterId: string, choice: number, seeds = 150): number {
    let wins = 0
    for (let seed = 1; seed <= seeds; seed += 1) {
      const fight = fightOf(encounterId, seed)
      let guard = 0
      while (!fight.phase && guard < 60) {
        eventsOf(fight, choice)
        guard += 1
      }
      if (fight.phase === 'won') wins += 1
    }
    return wins / seeds
  }

  it('is won by mashing the first move, and lost by mashing it later', () => {
    expect(winRate('f1', 0)).toBeGreaterThan(0.9) // the design: 100 %
    expect(winRate('f2', 0)).toBeLessThan(0.4) // the design: 15.8 %
    expect(winRate('f3', 0)).toBeLessThan(0.3) // the design: 0 %
  })

  it('rewards reading the type chart', () => {
    expect(winRate('f2', 2)).toBeGreaterThan(0.6) // Ember: the design 80.7 %
    expect(winRate('f3', 1)).toBeGreaterThan(0.8) // Water Gun: the design 99.8 %
  })
})
