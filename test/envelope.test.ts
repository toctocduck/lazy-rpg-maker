// The volume envelope of a track, APU style: every note starts at a level and
// sweeps up or down. Off by default, saved with the song, clamped on load.

import { describe, expect, it } from 'vitest'

import {
  DEFAULT_ENVELOPE,
  cloneSong,
  emptySong,
  normalizeTrack,
  type Envelope
} from '../src/shared/music'
import { gainOf, schedulePattern } from '../src/shared/sound'

interface Ramp {
  kind: string
  value: number
  time: number
}

/** A context with no sound card that records every ramp booked on a gain. */
function recordingContext(): { ctx: BaseAudioContext; ramps: Ramp[] } {
  const ramps: Ramp[] = []
  const param = (value = 0): Record<string, unknown> => ({
    value,
    setValueAtTime: (v: number, t: number) => ramps.push({ kind: 'set', value: v, time: t }),
    linearRampToValueAtTime: (v: number, t: number) => ramps.push({ kind: 'linear', value: v, time: t }),
    exponentialRampToValueAtTime: (v: number, t: number) => ramps.push({ kind: 'exp', value: v, time: t }),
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
    createGain: () => node({ gain: param(1) }),
    createOscillator: () =>
      node({
        type: 'square',
        frequency: param(0),
        detune: param(0),
        setPeriodicWave: () => undefined,
        start: () => undefined,
        stop: () => undefined
      }),
    createBufferSource: () =>
      node({ buffer: null, loop: false, playbackRate: param(1), start: () => undefined, stop: () => undefined }),
    createBiquadFilter: () => node({ type: 'lowpass', frequency: param(1000), Q: param(1) }),
    createPeriodicWave: () => ({}),
    createBuffer: (channels: number, length: number, rate: number) => ({
      length,
      sampleRate: rate,
      numberOfChannels: channels,
      getChannelData: () => new Float32Array(length)
    })
  }
  return { ctx: ctx as unknown as BaseAudioContext, ramps }
}

function oneNote(envelope: Envelope): Ramp[] {
  const song = emptySong('m1', 'T')
  const track = song.tracks[0]
  track.voice = null
  track.envelope = envelope
  track.patterns[0].notes = [{ row: 0, length: 4, pitch: 60, drum: null }]
  const { ctx, ramps } = recordingContext()
  schedulePattern(ctx, ctx.createGain() as AudioNode, song, track, track.patterns[0], 0)
  return ramps
}

describe('the envelope in the model', () => {
  it('is off by default, and a saved one comes back whole', () => {
    expect(normalizeTrack({}, 0).envelope).toEqual(DEFAULT_ENVELOPE)
    const loaded = normalizeTrack(
      JSON.parse(JSON.stringify({ envelope: { on: true, start: 9, direction: 'up', length: 5 } })),
      0
    )
    expect(loaded.envelope).toEqual({ on: true, start: 9, direction: 'up', length: 5 })
  })

  it('clamps the values it reads', () => {
    const track = normalizeTrack(
      { envelope: { on: 1, start: 99, direction: 'sideways', length: -3 } },
      0
    )
    expect(track.envelope).toEqual({ on: false, start: 15, direction: 'down', length: 0 })
  })

  it('is copied by value when a song is cloned', () => {
    const song = emptySong('m1', 'T')
    song.tracks[0].envelope = { on: true, start: 7, direction: 'up', length: 2 }
    const copy = cloneSong(song)
    expect(copy.tracks[0].envelope).toEqual(song.tracks[0].envelope)
    copy.tracks[0].envelope.start = 1
    expect(song.tracks[0].envelope.start).toBe(7)
  })
})

describe('scheduling a note with an envelope', () => {
  const level = gainOf(12) * 0.5

  it('sweeps down to silence when the direction is down', () => {
    const linears = oneNote({ on: true, start: 15, direction: 'down', length: 3 }).filter(
      (ramp) => ramp.kind === 'linear'
    )
    expect(linears[0].value).toBeCloseTo(level, 5)
    expect(linears.some((ramp) => ramp.value === 0 && ramp.time > 0.1)).toBe(true)
  })

  it('sweeps up from the start level when the direction is up', () => {
    const linears = oneNote({ on: true, start: 8, direction: 'up', length: 3 }).filter(
      (ramp) => ramp.kind === 'linear'
    )
    expect(linears[0].value).toBeCloseTo((level * 8) / 15, 5)
    expect(linears.some((ramp) => ramp.value > level * 0.9 && ramp.time > 0.1)).toBe(true)
  })

  it('sweeps even when the channel has a voice of its own', () => {
    // Every melody channel of a real project carries a voice, so an envelope that
    // only shaped "plain oscillators" never shaped anything at all.
    const song = emptySong('m1', 'T')
    const track = song.tracks[0]
    track.voice = 'ocarina'
    track.envelope = { on: true, start: 15, direction: 'down', length: 3 }
    track.patterns[0].notes = [{ row: 0, length: 4, pitch: 60, drum: null }]
    const { ctx, ramps } = recordingContext()
    schedulePattern(ctx, ctx.createGain() as AudioNode, song, track, track.patterns[0], 0)
    const linears = ramps.filter((ramp) => ramp.kind === 'linear')
    expect(linears[0].value).toBeCloseTo(level, 5)
    // The sweep reaches silence inside the note (0.22 s), not only at the release
    // that follows it (0.57 s), which is the only 0 a voice leaves behind.
    expect(linears.some((ramp) => ramp.value === 0 && ramp.time < 0.4)).toBe(true)
  })

  it('holds the note softly when the envelope is off', () => {
    const linears = oneNote({ on: false, start: 15, direction: 'down', length: 3 }).filter(
      (ramp) => ramp.kind === 'linear'
    )
    expect(linears[0].value).toBeCloseTo(level, 5)
    expect(linears.some((ramp) => Math.abs(ramp.value - level * 0.8) < 1e-9)).toBe(true)
  })
})
