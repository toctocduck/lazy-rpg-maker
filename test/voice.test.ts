// The voices: which engine reads a line, and in which language it may.
//
// The model on this computer is English only, and that is a fact of the model,
// not a preference: a test keeps the window from promising Italian with it.

import { describe, expect, it } from 'vitest'
import { KOKORO_VOICES, kokoroSpeaks, setVoiceEngine, speakLine } from '../src/shared/voice'
import { DEFAULT_PREFS, normalizePrefs } from '../src/shared/prefs'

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
