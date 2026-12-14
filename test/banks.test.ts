// The banks of sounds: the recipes a note is built from, and the files of the
// sampled set. No speech here: a voice of a bank is an instrument.

import { describe, expect, it } from 'vitest'
import { BANKS, BUILT_IN_BANK, voiceOf } from '../src/shared/banks'
import { defaultVoiceId, normalizeTrack } from '../src/shared/music'

describe('the banks of sounds', () => {
  it('names every voice once, and says which banks are here', () => {
    const ids = BANKS.flatMap((bank) => bank.voices.map((voice) => voice.id))
    expect(new Set(ids).size).toBe(ids.length)
    expect(BUILT_IN_BANK.downloaded).toBe(true)
    expect(BUILT_IN_BANK.voices.length).toBeGreaterThan(8)
  })

  // A recipe that attacks for two seconds or holds at zero is a recipe for a
  // note nobody hears: the numbers are checked here, not in the ear.
  it('keeps a plausible envelope on every voice', () => {
    for (const bank of BANKS) {
      for (const voice of bank.voices) {
        const shape = voice.shape
        expect(shape.attack).toBeGreaterThanOrEqual(0)
        expect(shape.attack).toBeLessThanOrEqual(1)
        expect(shape.fall).toBeGreaterThanOrEqual(0)
        expect(shape.fall).toBeLessThanOrEqual(2)
        expect(shape.hold).toBeGreaterThan(0)
        expect(shape.hold).toBeLessThanOrEqual(1)
        if (shape.vibrato) {
          expect(shape.vibrato.cents).toBeLessThanOrEqual(50)
          expect(shape.vibrato.rate).toBeLessThanOrEqual(9)
        }
        if (shape.detune) expect(shape.detune).toBeLessThanOrEqual(30)
      }
    }
  })

  it('finds a voice by name, and refuses one that is not there', () => {
    expect(voiceOf('ocarina')?.name).toBe('Ocarina')
    expect(voiceOf('ocarina')?.shape.wave).toBe('sine')
    expect(voiceOf('theremin-of-doom')).toBeNull()
    expect(voiceOf(null)).toBeNull()
  })

  it('keeps the voice of a track, and lets an unknown one fall back', () => {
    const kept = normalizeTrack({ role: 'melody', voice: 'strings' }, 0)
    expect(kept.voice).toBe('strings')
    const lost = normalizeTrack({ role: 'melody', voice: 'a-bank-that-went-away' }, 0)
    expect(lost.voice).toBe(defaultVoiceId())
    // A drum track has no melody voice: the noise channel is its instrument.
    expect(normalizeTrack({ role: 'rhythm', voice: 'ocarina' }, 1).voice).toBeNull()
  })
})
