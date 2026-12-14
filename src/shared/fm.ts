// FM synthesis in the style of the Yamaha YM2612 (the chip of the Mega Drive):
// four operators, eight algorithms, feedback on operator one. The wiring of
// the algorithms and the ADSR shape of an operator are adapted from
// RetroChips.js — MIT, https://github.com/jarivas/retrochips
// (src/lib/retrochips/chips/ym2612.ts and presets.ts). The license text is kept
// in LICENSES/retrochips-MIT.txt. Booking the voice on the audio clock, and
// everything around it, is this maker's own.

/** One operator of an FM patch: a sine with its own ADSR and a multiplier. */
export interface FmOperator {
  /** Frequency multiplier, 0.5 to 15 (0 means 0.5 on the real chip). */
  mul: number
  /** Total level, 0 to 1: 0 is loudest, 1 is silent. */
  tl: number
  /** Attack time, seconds. */
  ar: number
  /** Decay time, seconds. */
  dr: number
  /** Sustain level, 0 to 1. */
  sl: number
  /** Release time, seconds. */
  rr: number
  /** Detune, cents. */
  detune: number
}

/** A whole FM instrument: the algorithm, the feedback, four operators. */
export interface FmPatch {
  /** 0 to 7: how the four operators feed each other. 7 is four parallel carriers. */
  algorithm: number
  /** Feedback on operator one, 0 to 7: the gritty edge of a Genesis bass. */
  feedback: number
  operators: FmOperator[]
}

/** Four plain carriers: an organ-ish default when a track has no patch. */
export const DEFAULT_FM: FmPatch = {
  algorithm: 7,
  feedback: 0,
  operators: [
    { mul: 1, tl: 0, ar: 0.005, dr: 0.3, sl: 0.7, rr: 0.2, detune: 0 },
    { mul: 2, tl: 0.3, ar: 0.005, dr: 0.3, sl: 0.7, rr: 0.2, detune: 0 },
    { mul: 3, tl: 0.5, ar: 0.005, dr: 0.3, sl: 0.7, rr: 0.2, detune: 0 },
    { mul: 4, tl: 0.65, ar: 0.005, dr: 0.3, sl: 0.7, rr: 0.2, detune: 0 }
  ]
}

function clamp(value: unknown, fallback: number, min: number, max: number): number {
  const number = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(number)) return fallback
  return Math.max(min, Math.min(max, number))
}

function normalizeOperator(data: unknown, fallback: FmOperator): FmOperator {
  const raw = (data ?? {}) as Partial<FmOperator>
  return {
    mul: clamp(raw.mul, fallback.mul, 0.5, 15),
    tl: clamp(raw.tl, fallback.tl, 0, 1),
    ar: clamp(raw.ar, fallback.ar, 0, 2),
    dr: clamp(raw.dr, fallback.dr, 0, 2),
    sl: clamp(raw.sl, fallback.sl, 0, 1),
    rr: clamp(raw.rr, fallback.rr, 0, 2),
    detune: clamp(raw.detune, fallback.detune, -50, 50)
  }
}

/** Reads a patch, clamping every value into the range the chip allows. */
export function normalizeFm(data: unknown): FmPatch {
  const raw = (data ?? {}) as Partial<FmPatch>
  const operators: FmOperator[] = []
  const source = Array.isArray(raw.operators) ? raw.operators : []
  for (let index = 0; index < 4; index++) {
    operators.push(normalizeOperator(source[index], DEFAULT_FM.operators[index]))
  }
  return {
    algorithm: Math.round(clamp(raw.algorithm, DEFAULT_FM.algorithm, 0, 7)),
    feedback: Math.round(clamp(raw.feedback, DEFAULT_FM.feedback, 0, 7)),
    operators
  }
}

/** A deep copy of a patch: a track never shares operators with a preset. */
export function cloneFm(patch: FmPatch): FmPatch {
  return {
    algorithm: patch.algorithm,
    feedback: patch.feedback,
    operators: patch.operators.map((operator) => ({ ...operator }))
  }
}

/** Whether two patches are the same, operator by operator. */
export function fmEquals(a: FmPatch | null, b: FmPatch | null): boolean {
  if (!a || !b) return a === b
  if (a.algorithm !== b.algorithm || a.feedback !== b.feedback) return false
  return a.operators.every(
    (one, index) =>
      one.mul === b.operators[index].mul &&
      one.tl === b.operators[index].tl &&
      one.ar === b.operators[index].ar &&
      one.dr === b.operators[index].dr &&
      one.sl === b.operators[index].sl &&
      one.rr === b.operators[index].rr &&
      one.detune === b.operators[index].detune
  )
}
