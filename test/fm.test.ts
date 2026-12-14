// The FM voice (YM2612 style): patch model and the four operators booked on
// the clock. The algorithm wiring is adapted from RetroChips.js (MIT) — see
// LICENSES/retrochips-MIT.txt.

import { describe, expect, it } from 'vitest'

import { DEFAULT_FM, cloneFm, fmEquals, normalizeFm, type FmPatch } from '../src/shared/fm'
import { normalizeTrack } from '../src/shared/music'
import { scheduleFm } from '../src/shared/sound'

interface OscRecord {
  frequencies: number[]
  detunes: number[]
  started: number[]
  stopped: number[]
}

function fakeFmContext(): { ctx: BaseAudioContext; oscs: OscRecord[] } {
  const oscs: OscRecord[] = []
  const param = (record: number[], value = 0): Record<string, unknown> => ({
    value,
    setValueAtTime: (v: number) => record.push(v),
    linearRampToValueAtTime: () => undefined,
    exponentialRampToValueAtTime: () => undefined,
    cancelScheduledValues: () => undefined
  })
  const node = (record: Record<string, unknown>): Record<string, unknown> => {
    const created = { connect: () => created, disconnect: () => undefined, ...record }
    return created
  }
  const ctx = {
    sampleRate: 32000,
    currentTime: 0,
    destination: node({}),
    createGain: () => node({ gain: param([], 1) }),
    createOscillator: () => {
      const record: OscRecord = { frequencies: [], detunes: [], started: [], stopped: [] }
      oscs.push(record)
      return node({
        type: 'sine',
        frequency: param(record.frequencies, 0),
        detune: param(record.detunes, 0),
        setPeriodicWave: () => undefined,
        start: (at: number) => record.started.push(at),
        stop: (at: number) => record.stopped.push(at)
      })
    },
    createBufferSource: () =>
      node({ buffer: null, loop: false, playbackRate: param([], 1), start: () => undefined, stop: () => undefined }),
    createBiquadFilter: () => node({ type: 'lowpass', frequency: param([], 1000), Q: param([], 1) }),
    createPeriodicWave: () => ({}),
    createBuffer: (channels: number, length: number, rate: number) => ({
      length,
      sampleRate: rate,
      numberOfChannels: channels,
      getChannelData: () => new Float32Array(length)
    })
  }
  return { ctx: ctx as unknown as BaseAudioContext, oscs }
}

describe('the FM patch model', () => {
  it('reads garbage as the default patch, and clamps everything', () => {
    expect(normalizeFm(null)).toEqual(DEFAULT_FM)
    const wild = normalizeFm({
      algorithm: 99,
      feedback: -3,
      operators: [
        { mul: 0, tl: 2, ar: -1, dr: 99, sl: 5, rr: -2, detune: 999 },
        { mul: 99 }
      ]
    })
    expect(wild.algorithm).toBe(7)
    expect(wild.feedback).toBe(0)
    expect(wild.operators).toHaveLength(4)
    expect(wild.operators[0].mul).toBe(0.5)
    expect(wild.operators[0].tl).toBe(1)
    expect(wild.operators[0].detune).toBe(50)
    expect(wild.operators[1].mul).toBe(15)
    // Missing fields fall back to the default operator, not to zero.
    expect(wild.operators[1].tl).toBe(DEFAULT_FM.operators[1].tl)
  })

  it('clones deeply and compares operator by operator', () => {
    const copy = cloneFm(DEFAULT_FM)
    expect(fmEquals(copy, DEFAULT_FM)).toBe(true)
    copy.operators[0].mul = 9
    expect(fmEquals(copy, DEFAULT_FM)).toBe(false)
    expect(fmEquals(null, null)).toBe(true)
    expect(fmEquals(null, DEFAULT_FM)).toBe(false)
  })

  it('is saved with the track, clamped on load', () => {
    const track = normalizeTrack({ instrument: 'fm', fm: { algorithm: 4, feedback: 6, operators: [] } }, 0)
    expect(track.instrument).toBe('fm')
    expect(track.fm?.algorithm).toBe(4)
    expect(track.fm?.operators).toHaveLength(4)
    const plain = normalizeTrack({}, 0)
    expect(plain.fm).toBeNull()
  })
})

describe('booking an FM voice', () => {
  it('starts four operators at the multiplied frequencies, and stops after the release', () => {
    // A bell-shaped patch of our own: four operators at 1, 3.5, 5 and 7 times
    // the fundamental, algorithm 7 (everyone modulates everyone).
    const bell: FmPatch = {
      algorithm: 7,
      feedback: 2,
      operators: [
        { mul: 1.0, tl: 0.0, ar: 0.005, dr: 0.6, sl: 0.1, rr: 0.4, detune: 0 },
        { mul: 3.5, tl: 0.15, ar: 0.005, dr: 0.4, sl: 0.05, rr: 0.3, detune: 3 },
        { mul: 5.0, tl: 0.3, ar: 0.005, dr: 0.3, sl: 0.0, rr: 0.2, detune: -2 },
        { mul: 7.0, tl: 0.45, ar: 0.005, dr: 0.2, sl: 0.0, rr: 0.15, detune: 5 }
      ]
    }
    const { ctx, oscs } = fakeFmContext()
    scheduleFm(ctx, ctx.createGain() as AudioNode, 60, 1, 0.5, 12, bell)
    expect(oscs).toHaveLength(4)
    const f0 = 440 * Math.pow(2, (60 - 69) / 12)
    expect(oscs[0].frequencies[0]).toBeCloseTo(f0 * 1.0, 3)
    expect(oscs[1].frequencies[0]).toBeCloseTo(f0 * 3.5, 3)
    expect(oscs[2].frequencies[0]).toBeCloseTo(f0 * 5.0, 3)
    expect(oscs[3].frequencies[0]).toBeCloseTo(f0 * 7.0, 3)
    expect(oscs[1].detunes[0]).toBe(3)
    for (const osc of oscs) {
      expect(osc.started[0]).toBe(1)
      expect(osc.stopped[0]).toBeGreaterThan(1.5)
    }
  })
})
