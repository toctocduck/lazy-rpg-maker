// The FM voice (YM2612 style): patch model, presets, and the four operators
// booked on the clock. The algorithm wiring is adapted from RetroChips.js
// (MIT) — see LICENSES/retrochips-MIT.txt.

import { describe, expect, it } from 'vitest'

import { DEFAULT_FM, cloneFm, fmEquals, normalizeFm, type FmPatch } from '../src/shared/fm'
import {
  PRESETS,
  applyPreset,
  emptyTrack,
  normalizeTrack,
  presetOf,
  type Preset
} from '../src/shared/music'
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

describe('the FM presets', () => {
  it('wear the FM voice with a four-operator patch', () => {
    const fmPresets = PRESETS.filter((preset) => preset.instrument === 'fm')
    expect(fmPresets.length).toBeGreaterThanOrEqual(3)
    for (const preset of fmPresets) {
      expect(preset.fm).not.toBeNull()
      expect(preset.fm?.operators).toHaveLength(4)
      expect(preset.fm?.algorithm).toBeGreaterThanOrEqual(0)
      expect(preset.fm?.algorithm).toBeLessThanOrEqual(7)
    }
  })

  it('apply and recognise like the other presets, and a tweak is custom', () => {
    const track = emptyTrack('melody')
    const bell = PRESETS.find((preset) => preset.id === 'fm-bell') as Preset
    applyPreset(track, bell)
    expect(track.instrument).toBe('fm')
    expect(presetOf(track)?.id).toBe('fm-bell')
    ;(track.fm as FmPatch).operators[0].mul = 2
    expect(presetOf(track)).toBeNull()
  })
})

describe('the soft DX7-style FM presets', () => {
  const SOFT = ['fm-epiano', 'fm-pluck', 'fm-pad', 'fm-bass', 'fm-marimba']

  it('exist, wear the FM voice, and use simple ratios only', () => {
    for (const id of SOFT) {
      const preset = PRESETS.find((one) => one.id === id)
      expect(preset, id).toBeDefined()
      expect(preset?.instrument).toBe('fm')
      expect(preset?.fm?.operators).toHaveLength(4)
      for (const op of preset?.fm?.operators ?? []) {
        // 1:1, 2:1, 1:2 — nothing inharmonic, nothing buzzy.
        expect([0.5, 1, 2]).toContain(op.mul)
        // Short but real attack ramp on every operator: no clicks.
        expect(op.ar).toBeGreaterThanOrEqual(0.004)
      }
      // Moderate feedback, never the chip's max.
      expect(preset?.fm?.feedback).toBeGreaterThanOrEqual(1)
      expect(preset?.fm?.feedback).toBeLessThanOrEqual(4)
    }
  })

  it('have a modulator envelope faster than the carrier envelope (the pluck)', () => {
    for (const id of ['fm-pluck', 'fm-bass']) {
      const preset = PRESETS.find((one) => one.id === id)
      const ops = preset?.fm?.operators ?? []
      // Algorithm 4 wires op1 into op2: op1 is the modulator, op2 the carrier.
      expect(preset?.fm?.algorithm).toBe(4)
      expect(ops[0].dr).toBeLessThan(ops[1].dr)
    }
  })
})

describe('booking an FM voice', () => {
  it('starts four operators at the multiplied frequencies, and stops after the release', () => {
    const bell = PRESETS.find((preset) => preset.id === 'fm-bell')?.fm as FmPatch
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
