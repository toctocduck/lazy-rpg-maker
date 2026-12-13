// The voices: which engine reads a line, and in which language it may.
//
// The model on this computer is English only, and that is a fact of the model,
// not a preference: a test keeps the window from promising Italian with it.

import { describe, expect, it } from 'vitest'
import { KOKORO_VOICES, kokoroSpeaks, setVoiceEngine, speakLine } from '../src/shared/voice'
import { DEFAULT_PREFS, normalizePrefs } from '../src/shared/prefs'
import { BANKS, BUILT_IN_BANK, voiceOf } from '../src/shared/banks'
import { normalizeTrack } from '../src/shared/music'

describe('the voice engine', () => {
  it('reads English, and only English', () => {
    expect(kokoroSpeaks('en')).toBe(true)
    expect(kokoroSpeaks('en-GB')).toBe(true)
    expect(kokoroSpeaks('it')).toBe(false)
    expect(kokoroSpeaks('it-IT')).toBe(false)
    expect(kokoroSpeaks('fr')).toBe(false)
  })

  it('offers British voices, four letters and six names', () => {
    expect(KOKORO_VOICES.length).toBe(6)
    expect(KOKORO_VOICES.every((one) => /^b[f|m]_/.test(one))).toBe(true)
    expect(new Set(KOKORO_VOICES).size).toBe(KOKORO_VOICES.length)
  })

  it('starts on the voices of the system, which are always there', () => {
    expect(DEFAULT_PREFS.voiceEngine).toBe('system')
    expect(DEFAULT_PREFS.kokoroVoice.startsWith('bf_')).toBe(true)
    expect(DEFAULT_PREFS.kokoroVoiceM.startsWith('bm_')).toBe(true)
  })

  it('keeps a chosen engine and voice, and refuses a made-up one', () => {
    const chosen = normalizePrefs({ voiceEngine: 'kokoro', kokoroVoice: 'bm_lewis' })
    expect(chosen.voiceEngine).toBe('kokoro')
    expect(chosen.kokoroVoice).toBe('bm_lewis')
    expect(normalizePrefs({ voiceEngine: 'parrot' }).voiceEngine).toBe('system')
    expect(normalizePrefs({ voiceEngine: 'system' }).kokoroVoice).toBe(DEFAULT_PREFS.kokoroVoice)
  })

  // A page with no bridge — the exported game — has no model and no business
  // asking for one: it says nothing and the caller keeps the system voice.
  it('says nothing when there is no engine behind the window', () => {
    setVoiceEngine({ engine: 'kokoro', voice: 'bf_emma', voiceM: 'bm_george' })
    expect(speakLine('The road is long.', { body: 'N', language: 'en' })).toBe(false)
    setVoiceEngine({ engine: 'system', voice: 'bf_emma', voiceM: 'bm_george' })
    expect(speakLine('', { body: 'N' })).toBe(false)
  })
})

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
    expect(lost.voice).toBeNull()
    // A drum track has no melody voice: the noise channel is its instrument.
    expect(normalizeTrack({ role: 'rhythm', voice: 'ocarina' }, 1).voice).toBeNull()
  })
})
