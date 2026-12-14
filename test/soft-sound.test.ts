// The soft retro sound: every track goes through a gentle lowpass by default,
// notes start with a soft attack and end with a long release, and sit a little
// lower in the mix. The tracker and the songs do not change — only the voice.

import { describe, expect, it } from 'vitest'

import { emptySong } from '../src/shared/music'
import { TONES, gainOf, schedulePattern } from '../src/shared/sound'

interface Ramp {
  kind: string
  value: number
  time: number
}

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

describe('the soft retro voice', () => {
  it('puts a gentle lowpass on every track by default', () => {
    expect(TONES.off.type).toBe('lowpass')
    expect(TONES.off.frequency).toBeGreaterThan(1000)
    expect(TONES.off.frequency).toBeLessThanOrEqual(8000)
  })

  it('starts a note with a soft attack, not a click', () => {
    const song = emptySong('m1', 'T')
    const track = song.tracks[0]
    track.patterns[0].notes = [{ row: 0, length: 4, pitch: 60, drum: null }]
    const { ctx, ramps } = recordingContext()
    schedulePattern(ctx, ctx.createGain() as AudioNode, song, track, track.patterns[0], 0)
    const linears = ramps.filter((ramp) => ramp.kind === 'linear')
    expect(linears[0].time).toBeGreaterThanOrEqual(0.01)
    expect(linears[0].value).toBeCloseTo(gainOf(12) * 0.5, 5)
  })

  it('lets the note fade out over a long release instead of stopping', () => {
    const song = emptySong('m1', 'T')
    const track = song.tracks[0]
    track.patterns[0].notes = [{ row: 0, length: 4, pitch: 60, drum: null }]
    const { ctx, ramps } = recordingContext()
    schedulePattern(ctx, ctx.createGain() as AudioNode, song, track, track.patterns[0], 0)
    // Four rows at 120 bpm last 0.5 s; the release ends well after that.
    const last = ramps[ramps.length - 1]
    expect(last.kind).toBe('linear')
    expect(last.value).toBe(0)
    expect(last.time).toBeGreaterThanOrEqual(0.5 + 0.05)
  })
})
