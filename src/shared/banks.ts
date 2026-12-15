// The sets of sounds: the instruments a melody track can wear.
//
// The makers of the sixteen-bit consoles built their instruments out of two or
// three oscillators and an envelope, and the games of the following generation
// were the same idea with a little more memory: an ocarina is a sine with a
// breath of noise and a wobble, strings are two saws a few cents apart. Nothing
// here is sampled, so a bank weighs a few hundred bytes and travels inside the
// exported game; the banks that are sampled — the General MIDI one — arrive with
// a download and are kept apart, because a page that carries a hundred megabytes
// of strings is a page nobody can send to a friend.
//
// A voice is a recipe, and the recipe is read by sound.ts when a note is booked.

import type { Duty, InstrumentId } from './music'

/** What a note does between the moment it starts and the moment it stops. */
export interface VoiceShape {
  /** The oscillator the voice starts from. */
  wave: InstrumentId
  /** The duty of a pulse wave, when the voice is a pulse. */
  duty?: Duty
  /** How long it takes to reach full level, in seconds. */
  attack: number
  /** How long it takes to fall from full level to the level it holds. */
  fall: number
  /** The level it holds, from 0 to 1. */
  hold: number
  /** A wobble on the pitch: how many cents, and how many times a second. */
  vibrato?: { cents: number; rate: number }
  /** A breath of noise under the note, from 0 (none) to 1 (a lot). */
  breath?: number
  /** A second oscillator, this many cents away: what makes two saws a string. */
  detune?: number
  /**
   * A sampled voice: which instrument of the sampled bank it is. Null on every
   * recipe of the palette, which is played with oscillators.
   */
  sample?: string
}

export interface BankVoice {
  /** The name the song keeps: it travels with the project, so it never changes. */
  id: string
  name: string
  shape: VoiceShape
  /** A sampled voice: the instrument to ask the player of the bank for. */
  sample?: string
}

export interface SoundBank {
  id: string
  name: string
  /** One line for the window: what this bank is and what it costs. */
  note: string
  /** A bank that has to be downloaded says so, and is listed but not offered. */
  downloaded: boolean
  voices: BankVoice[]
}

/** The bank that is always here: oscillators and envelopes, no samples. */
export const BUILT_IN_BANK: SoundBank = {
  id: 'n64',
  name: 'N64 set',
  note: 'Oscillators and envelopes, modelled on the console with four channels and no samples. Nothing to download.',
  downloaded: true,
  voices: [
    {
      id: 'ocarina',
      name: 'Ocarina',
      shape: {
        wave: 'sine',
        attack: 0.02,
        fall: 0.16,
        hold: 0.85,
        vibrato: { cents: 14, rate: 5.2 },
        breath: 0.05
      }
    },
    {
      id: 'strings',
      name: 'Strings',
      shape: {
        wave: 'saw',
        attack: 0.14,
        fall: 0.3,
        hold: 0.8,
        vibrato: { cents: 7, rate: 5.6 },
        detune: 9
      }
    },
    {
      id: 'harp',
      name: 'Harp',
      shape: { wave: 'triangle', attack: 0.004, fall: 0.55, hold: 0.22 }
    },
    {
      id: 'timpani',
      name: 'Timpani',
      shape: { wave: 'sine', attack: 0.004, fall: 0.34, hold: 0.12, breath: 0.08 }
    },
    {
      id: 'brass',
      name: 'Brass',
      shape: { wave: 'saw', attack: 0.06, fall: 0.2, hold: 0.76, detune: 4 }
    },
    {
      id: 'choir',
      name: 'Choir',
      shape: {
        wave: 'triangle',
        attack: 0.26,
        fall: 0.4,
        hold: 0.9,
        vibrato: { cents: 18, rate: 4.4 },
        detune: 12,
        breath: 0.03
      }
    },
    {
      id: 'flute',
      name: 'Flute',
      shape: {
        wave: 'sine',
        attack: 0.05,
        fall: 0.1,
        hold: 0.9,
        vibrato: { cents: 9, rate: 6 },
        breath: 0.09
      }
    },
    {
      id: 'bell',
      name: 'Bell',
      shape: { wave: 'sine', attack: 0.002, fall: 0.9, hold: 0.04, detune: 7 }
    },
    {
      id: 'organ',
      name: 'Organ',
      shape: { wave: 'pulse', duty: 50, attack: 0.01, fall: 0.1, hold: 0.9, detune: 3 }
    },
    {
      id: 'pluck',
      name: 'Pluck',
      shape: { wave: 'pulse', duty: 12, attack: 0.002, fall: 0.24, hold: 0.1 }
    }
  ]
}

/**
 * The sampled bank: FluidR3 General MIDI, the free soundfont (MIT) that every
 * player of MIDI files already has. It is not in the application: the eight
 * instruments below arrive with a download, one file each, and until then the
 * oscillator under each voice plays instead.
 */
export const SAMPLED_BANK: SoundBank = {
  id: 'gm',
  name: 'General MIDI',
  note: 'Sampled instruments of the free FluidR3 soundfont. About 22 MB, downloaded once.',
  downloaded: false,
  voices: [
    { id: 'gm-ocarina', name: 'Ocarina', sample: 'ocarina', shape: { sample: 'ocarina', wave: 'sine', attack: 0.02, fall: 0.16, hold: 0.85 } },
    { id: 'gm-strings', name: 'Strings', sample: 'string_ensemble_1', shape: { sample: 'string_ensemble_1', wave: 'saw', attack: 0.1, fall: 0.3, hold: 0.8 } },
    { id: 'gm-harp', name: 'Harp', sample: 'orchestral_harp', shape: { sample: 'orchestral_harp', wave: 'triangle', attack: 0.004, fall: 0.5, hold: 0.25 } },
    { id: 'gm-timpani', name: 'Timpani', sample: 'timpani', shape: { sample: 'timpani', wave: 'sine', attack: 0.004, fall: 0.3, hold: 0.15 } },
    { id: 'gm-brass', name: 'Brass', sample: 'brass_section', shape: { sample: 'brass_section', wave: 'saw', attack: 0.05, fall: 0.2, hold: 0.75 } },
    { id: 'gm-choir', name: 'Choir', sample: 'choir_aahs', shape: { sample: 'choir_aahs', wave: 'triangle', attack: 0.2, fall: 0.3, hold: 0.9 } },
    { id: 'gm-flute', name: 'Flute', sample: 'flute', shape: { sample: 'flute', wave: 'sine', attack: 0.04, fall: 0.1, hold: 0.9 } },
    { id: 'gm-bells', name: 'Bells', sample: 'tubular_bells', shape: { sample: 'tubular_bells', wave: 'sine', attack: 0.002, fall: 0.9, hold: 0.05 } }
  ]
}

/** Every bank the window lists: the one that is here, and the one that arrives. */
export const BANKS: SoundBank[] = [BUILT_IN_BANK, SAMPLED_BANK]

/** The instruments of the sampled bank, as the files of the soundfont name them. */
export const SAMPLED_INSTRUMENTS = SAMPLED_BANK.voices
  .map((voice) => voice.sample)
  .filter((one): one is string => Boolean(one))

/**
 * Where the files of the sampled bank are published, one per instrument. The
 * desktop app downloads them to disk, the web editor to IndexedDB: same files.
 */
export const BANK_BASE_URL =
  'https://cdn.jsdelivr.net/gh/gleitz/midi-js-soundfonts@gh-pages/FluidR3_GM'

/** The voice of a song, by the name the project keeps. Null is an oscillator. */
export function voiceOf(id: string | null | undefined): BankVoice | null {
  if (!id) return null
  for (const bank of BANKS) {
    const voice = bank.voices.find((one) => one.id === id)
    if (voice) return voice
  }
  return null
}

/** The name of a voice in the window: its own, or the one of the oscillator. */
export function voiceName(id: string): string {
  const voice = voiceOf(id)
  return voice ? voice.name : id
}
