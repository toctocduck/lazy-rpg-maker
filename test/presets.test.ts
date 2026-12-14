// The instrument presets: named recipes over a track's own fields. A preset
// is a starting point — applying it writes wave, duty, envelope and movement,
// and every field stays editable, at which point the track is "custom" again.

import { describe, expect, it } from 'vitest'

import {
  DUTIES,
  INSTRUMENTS,
  MOTIONS,
  PRESETS,
  applyPreset,
  emptyTrack,
  presetOf,
  type Preset
} from '../src/shared/music'

describe('the instrument presets', () => {
  it('are all valid recipes over the fields a track has', () => {
    const ids = new Set<string>()
    for (const preset of PRESETS) {
      expect(ids.has(preset.id)).toBe(false)
      ids.add(preset.id)
      expect(INSTRUMENTS).toContain(preset.instrument)
      expect(preset.instrument).not.toBe('noise')
      expect(DUTIES).toContain(preset.duty)
      expect(MOTIONS).toContain(preset.motion)
      expect(preset.envelope.start).toBeGreaterThanOrEqual(0)
      expect(preset.envelope.start).toBeLessThanOrEqual(15)
      expect(preset.envelope.length).toBeGreaterThanOrEqual(0)
      expect(preset.envelope.length).toBeLessThanOrEqual(7)
      expect(['up', 'down']).toContain(preset.envelope.direction)
      expect(typeof preset.envelope.on).toBe('boolean')
    }
  })

  it('a fresh track is custom, a worn preset is recognised, a tweak is custom again', () => {
    const track = emptyTrack('melody')
    expect(presetOf(track)).toBeNull()
    const bell = PRESETS.find((preset) => preset.id === 'bell') as Preset
    applyPreset(track, bell)
    expect(presetOf(track)?.id).toBe('bell')
    track.duty = 75
    expect(presetOf(track)).toBeNull()
  })

  it('applying a preset clears the bank voice and copies the envelope by value', () => {
    const track = emptyTrack('melody')
    track.voice = 'ocarina'
    const pad = PRESETS.find((preset) => preset.id === 'pad') as Preset
    applyPreset(track, pad)
    expect(track.voice).toBeNull()
    expect(track.instrument).toBe(pad.instrument)
    expect(track.motion).toBe(pad.motion)
    expect(track.envelope).toEqual(pad.envelope)
    track.envelope.start = 1
    expect(pad.envelope.start).not.toBe(1)
    expect(presetOf(track)).toBeNull()
  })
})
