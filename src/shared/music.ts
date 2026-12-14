// The music of a world: four tracks, and each one is a decision.
//
// A track is a melody, a drum kit or silence. A melody picks an instrument, a
// scale (so a wrong note is hard to write on purpose) and its own time
// signature; a drum kit picks its sounds one step at a time. A track can have
// several patterns and plays them one after the other, so two tracks can walk
// in different metres and meet again where they started.
//
// Two things live here: the data, and the arithmetic that turns it into
// seconds. The WebAudio part is in sound.ts, so this file can be walked by a
// test with no audio device at all.
//
// A row is a sixteenth of a beat, as in every tracker of the trade.

import { t } from './i18n'
import { voiceOf } from './banks'
import { cloneFm, fmEquals, normalizeFm, type FmPatch } from './fm'

/** Rows per beat: four, so a row is a sixteenth. */
export const ROWS_PER_BEAT = 4

export const MIN_BPM = 40
export const MAX_BPM = 300
export const MAX_SONGS = 8
export const MAX_PATTERNS = 4
export const MAX_BARS = 8
/** How many notes a pattern may hold, so a file cannot ask for a million. */
export const MAX_NOTES = 512
/** Four tracks, always: two hands, a bass and a drum. */
export const TRACK_COUNT = 4
export const MIN_PITCH = 36
export const MAX_PITCH = 107
export const MAX_VOLUME = 15

/** What a track does. */
export type TrackRole = 'melody' | 'rhythm' | 'silent'

export const ROLES: TrackRole[] = ['melody', 'rhythm', 'silent']

/** How a melody sounds. */
export type InstrumentId = 'pulse' | 'triangle' | 'saw' | 'sine' | 'noise' | 'fm'

export const INSTRUMENTS: InstrumentId[] = ['pulse', 'triangle', 'saw', 'sine', 'noise', 'fm']

/** Duty cycles of a pulse channel, in percent. */
export type Duty = 12 | 25 | 50 | 75

export const DUTIES: Duty[] = [12, 25, 50, 75]

/** The drums of the kit, in the order they sit on the grid. */
export type DrumId = 'kick' | 'snare' | 'hat' | 'openhat' | 'tom' | 'clap' | 'shaker' | 'crash'

export const DRUMS: DrumId[] = ['kick', 'snare', 'hat', 'openhat', 'tom', 'clap', 'shaker', 'crash']

/**
 * The scales a melody can be written in. Chromatic is "all twelve", which is
 * the same as turning the help off.
 */
export type ScaleId =
  | 'chromatic'
  | 'major'
  | 'minor'
  | 'harmonic'
  | 'dorian'
  | 'phrygian'
  | 'lydian'
  | 'mixolydian'
  | 'locrian'
  | 'pentatonic-major'
  | 'pentatonic-minor'
  | 'blues'

export const SCALES: ScaleId[] = [
  'chromatic',
  'major',
  'minor',
  'harmonic',
  'dorian',
  'phrygian',
  'lydian',
  'mixolydian',
  'locrian',
  'pentatonic-major',
  'pentatonic-minor',
  'blues'
]

/** The twelve names, in the order the key of a scale counts them. */
export const NOTE_NAMES = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']

/** Semitones above the root, for every scale of the table. */
export const SCALE_STEPS: Record<ScaleId, number[]> = {
  chromatic: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
  major: [0, 2, 4, 5, 7, 9, 11],
  minor: [0, 2, 3, 5, 7, 8, 10],
  harmonic: [0, 2, 3, 5, 7, 8, 11],
  dorian: [0, 2, 3, 5, 7, 9, 10],
  phrygian: [0, 1, 3, 5, 7, 8, 10],
  lydian: [0, 2, 4, 6, 7, 9, 11],
  mixolydian: [0, 2, 4, 5, 7, 9, 10],
  locrian: [0, 1, 3, 5, 6, 8, 10],
  'pentatonic-major': [0, 2, 4, 7, 9],
  'pentatonic-minor': [0, 3, 5, 7, 10],
  blues: [0, 3, 5, 6, 7, 10]
}

/** The time signatures a track can be written in. */
export type SignatureId =
  | '2/4'
  | '3/4'
  | '4/4'
  | '5/4'
  | '6/4'
  | '7/4'
  | '3/8'
  | '6/8'
  | '12/8'

export const SIGNATURES: SignatureId[] = ['2/4', '3/4', '4/4', '5/4', '6/4', '7/4', '3/8', '6/8', '12/8']

export const DEFAULT_SIGNATURE: SignatureId = '4/4'

/** The tone of a track: one filter, four answers. */
export type ToneId = 'off' | 'warm' | 'bright' | 'thin'

export const TONES: ToneId[] = ['off', 'warm', 'bright', 'thin']

/** Movement: the small life a track can have. */
export type MotionId = 'off' | 'vibrato' | 'tremolo' | 'chorus'

export const MOTIONS: MotionId[] = ['off', 'vibrato', 'tremolo', 'chorus']

/** How much of the track is sent to the echo. */
export type EchoId = 'off' | 'little' | 'much'

export const ECHOES: EchoId[] = ['off', 'little', 'much']

export type EnvelopeDirection = 'up' | 'down'

export const MAX_ENVELOPE_LENGTH = 7

/**
 * The volume envelope of every note of a track, like the APU of the handheld:
 * each note starts at `start` and then sweeps up or down over `length` steps,
 * each step a fixed slice of time. Off means the plain held note.
 */
export interface Envelope {
  on: boolean
  /** Start volume, 0 to 15. */
  start: number
  direction: EnvelopeDirection
  /** Sweep steps, 0 to 7. */
  length: number
}

export const DEFAULT_ENVELOPE: Envelope = { on: false, start: 15, direction: 'down', length: 3 }

/**
 * A named recipe over a track's own fields: picking one sets the wave, the
 * duty, the volume envelope and the movement at once, and every field stays
 * editable afterwards, so a preset is a starting point and not a cage. The
 * names follow the categories small synths are sold in — keys, bass, brass,
 * bells, pads; the parameters are this maker's own, written by ear.
 */
export interface Preset {
  id: string
  name: string
  instrument: InstrumentId
  duty: Duty
  envelope: Envelope
  motion: MotionId
  /** The FM patch, when the preset wears the FM voice. */
  fm: FmPatch | null
}

export const PRESETS: Preset[] = [
  { id: 'epiano', name: 'E. Piano', instrument: 'pulse', duty: 25, envelope: { on: true, start: 15, direction: 'down', length: 2 }, motion: 'off', fm: null },
  { id: 'organ', name: 'Organ', instrument: 'triangle', duty: 50, envelope: { ...DEFAULT_ENVELOPE }, motion: 'off', fm: null },
  { id: 'bass', name: 'FM Bass', instrument: 'sine', duty: 50, envelope: { on: true, start: 15, direction: 'down', length: 4 }, motion: 'off', fm: null },
  { id: 'brass', name: 'Brass', instrument: 'saw', duty: 50, envelope: { on: true, start: 15, direction: 'up', length: 2 }, motion: 'off', fm: null },
  { id: 'bell', name: 'Bell', instrument: 'sine', duty: 50, envelope: { on: true, start: 15, direction: 'down', length: 7 }, motion: 'off', fm: null },
  { id: 'pad', name: 'Pad', instrument: 'saw', duty: 50, envelope: { on: true, start: 8, direction: 'up', length: 5 }, motion: 'chorus', fm: null },
  { id: 'pluck', name: 'Pluck', instrument: 'pulse', duty: 12, envelope: { on: true, start: 15, direction: 'down', length: 3 }, motion: 'off', fm: null },
  { id: 'lead', name: 'Lead', instrument: 'pulse', duty: 25, envelope: { ...DEFAULT_ENVELOPE }, motion: 'vibrato', fm: null },
  { id: 'strings', name: 'Strings', instrument: 'triangle', duty: 50, envelope: { on: true, start: 10, direction: 'up', length: 4 }, motion: 'chorus', fm: null },
  { id: 'flute', name: 'Flute', instrument: 'sine', duty: 50, envelope: { on: true, start: 12, direction: 'up', length: 2 }, motion: 'vibrato', fm: null },
  // The three YM2612 patches below are copied from RetroChips.js (MIT,
  // jarivas/retrochips, presets.ts); the license text is in
  // LICENSES/retrochips-MIT.txt. The last two are this maker's own.
  {
    id: 'fm-slap-bass',
    name: 'Sega Slap Bass',
    instrument: 'fm',
    duty: 50,
    envelope: { ...DEFAULT_ENVELOPE },
    motion: 'off',
    fm: {
      algorithm: 4,
      feedback: 6,
      operators: [
        { mul: 1.0, tl: 0.15, ar: 0.005, dr: 0.18, sl: 0.2, rr: 0.15, detune: 0 },
        { mul: 2.0, tl: 0.25, ar: 0.01, dr: 0.22, sl: 0.3, rr: 0.1, detune: 2 },
        { mul: 1.0, tl: 0.2, ar: 0.005, dr: 0.15, sl: 0.4, rr: 0.15, detune: -2 },
        { mul: 1.0, tl: 0.0, ar: 0.005, dr: 0.35, sl: 0.5, rr: 0.2, detune: 0 }
      ]
    }
  },
  {
    id: 'fm-power-lead',
    name: 'Power Lead (FM)',
    instrument: 'fm',
    duty: 50,
    envelope: { ...DEFAULT_ENVELOPE },
    motion: 'vibrato',
    fm: {
      algorithm: 2,
      feedback: 7,
      operators: [
        { mul: 2.0, tl: 0.1, ar: 0.01, dr: 0.3, sl: 0.7, rr: 0.25, detune: 4 },
        { mul: 1.0, tl: 0.15, ar: 0.01, dr: 0.25, sl: 0.6, rr: 0.2, detune: 0 },
        { mul: 3.0, tl: 0.2, ar: 0.02, dr: 0.3, sl: 0.5, rr: 0.25, detune: -3 },
        { mul: 1.0, tl: 0.0, ar: 0.01, dr: 0.4, sl: 0.8, rr: 0.3, detune: 0 }
      ]
    }
  },
  {
    id: 'fm-bell',
    name: 'FM Bell',
    instrument: 'fm',
    duty: 50,
    envelope: { ...DEFAULT_ENVELOPE },
    motion: 'off',
    fm: {
      algorithm: 7,
      feedback: 2,
      operators: [
        { mul: 1.0, tl: 0.0, ar: 0.005, dr: 0.6, sl: 0.1, rr: 0.4, detune: 0 },
        { mul: 3.5, tl: 0.15, ar: 0.005, dr: 0.4, sl: 0.05, rr: 0.3, detune: 3 },
        { mul: 5.0, tl: 0.3, ar: 0.005, dr: 0.3, sl: 0.0, rr: 0.2, detune: -2 },
        { mul: 7.0, tl: 0.45, ar: 0.005, dr: 0.2, sl: 0.0, rr: 0.15, detune: 5 }
      ]
    }
  },
  // The five soft FM patches below are this maker's own, in the DX7 style:
  // sine operators only, simple ratios (1:1, 2:1, 1:2), a low modulation
  // index (the modulator sits at a high total level), moderate feedback, and
  // a modulator envelope faster than the carrier's — that is the pluck.
  {
    id: 'fm-epiano',
    name: 'FM E. Piano (DX7)',
    instrument: 'fm',
    duty: 50,
    envelope: { ...DEFAULT_ENVELOPE },
    motion: 'off',
    fm: {
      algorithm: 7,
      feedback: 2,
      operators: [
        { mul: 1, tl: 0, ar: 0.004, dr: 0.45, sl: 0.05, rr: 0.3, detune: 0 },
        { mul: 2, tl: 0.4, ar: 0.004, dr: 0.18, sl: 0, rr: 0.2, detune: 2 },
        { mul: 1, tl: 0.55, ar: 0.004, dr: 0.3, sl: 0, rr: 0.25, detune: -2 },
        { mul: 0.5, tl: 0.65, ar: 0.004, dr: 0.22, sl: 0, rr: 0.25, detune: 0 }
      ]
    }
  },
  {
    id: 'fm-pluck',
    name: 'FM Pluck/Bell',
    instrument: 'fm',
    duty: 50,
    envelope: { ...DEFAULT_ENVELOPE },
    motion: 'off',
    fm: {
      algorithm: 4,
      feedback: 3,
      operators: [
        { mul: 1, tl: 0.5, ar: 0.004, dr: 0.12, sl: 0, rr: 0.15, detune: 0 },
        { mul: 1, tl: 0, ar: 0.004, dr: 0.7, sl: 0.25, rr: 0.45, detune: 0 },
        { mul: 2, tl: 0.55, ar: 0.004, dr: 0.1, sl: 0, rr: 0.15, detune: 3 },
        { mul: 1, tl: 0.15, ar: 0.004, dr: 0.5, sl: 0.1, rr: 0.4, detune: -3 }
      ]
    }
  },
  {
    id: 'fm-pad',
    name: 'FM Pad (soft)',
    instrument: 'fm',
    duty: 50,
    envelope: { on: true, start: 6, direction: 'up', length: 5 },
    motion: 'chorus',
    fm: {
      algorithm: 7,
      feedback: 1,
      operators: [
        { mul: 1, tl: 0.15, ar: 0.09, dr: 0.5, sl: 0.85, rr: 0.5, detune: 0 },
        { mul: 1, tl: 0.18, ar: 0.1, dr: 0.5, sl: 0.85, rr: 0.5, detune: 5 },
        { mul: 2, tl: 0.35, ar: 0.09, dr: 0.5, sl: 0.8, rr: 0.5, detune: -5 },
        { mul: 0.5, tl: 0.4, ar: 0.08, dr: 0.5, sl: 0.8, rr: 0.5, detune: 0 }
      ]
    }
  },
  {
    id: 'fm-bass',
    name: 'FM Bass (DX7)',
    instrument: 'fm',
    duty: 50,
    envelope: { ...DEFAULT_ENVELOPE },
    motion: 'off',
    fm: {
      algorithm: 4,
      feedback: 4,
      operators: [
        { mul: 1, tl: 0.35, ar: 0.004, dr: 0.15, sl: 0.1, rr: 0.15, detune: 0 },
        { mul: 1, tl: 0, ar: 0.004, dr: 0.35, sl: 0.35, rr: 0.2, detune: 0 },
        { mul: 2, tl: 0.6, ar: 0.004, dr: 0.1, sl: 0, rr: 0.12, detune: 2 },
        { mul: 0.5, tl: 0.5, ar: 0.004, dr: 0.25, sl: 0.2, rr: 0.2, detune: -2 }
      ]
    }
  },
  {
    id: 'fm-marimba',
    name: 'FM Marimba',
    instrument: 'fm',
    duty: 50,
    envelope: { ...DEFAULT_ENVELOPE },
    motion: 'off',
    fm: {
      algorithm: 7,
      feedback: 1,
      operators: [
        { mul: 1, tl: 0, ar: 0.004, dr: 0.3, sl: 0, rr: 0.25, detune: 0 },
        { mul: 2, tl: 0.45, ar: 0.004, dr: 0.12, sl: 0, rr: 0.15, detune: 1 },
        { mul: 1, tl: 0.6, ar: 0.004, dr: 0.2, sl: 0, rr: 0.2, detune: -1 },
        { mul: 0.5, tl: 0.7, ar: 0.004, dr: 0.15, sl: 0, rr: 0.2, detune: 0 }
      ]
    }
  }
]

function sameEnvelope(a: Envelope, b: Envelope): boolean {
  return a.on === b.on && a.start === b.start && a.direction === b.direction && a.length === b.length
}

/** The preset a track's fields match exactly, or null when they are custom. */
export function presetOf(track: Track): Preset | null {
  if (track.voice) return null
  return (
    PRESETS.find(
      (preset) =>
        preset.instrument === track.instrument &&
        preset.duty === track.duty &&
        preset.motion === track.motion &&
        sameEnvelope(preset.envelope, track.envelope) &&
        fmEquals(preset.fm, track.fm)
    ) ?? null
  )
}

/** Writes a preset into a track: the wave, the duty, the envelope, the movement. */
export function applyPreset(track: Track, preset: Preset): void {
  track.voice = null
  track.instrument = preset.instrument
  track.duty = preset.duty
  track.envelope = { ...preset.envelope }
  track.motion = preset.motion
  track.fm = preset.fm ? cloneFm(preset.fm) : null
}

/** The colour of the whole mix, from clean to ruined. */
export type ColourId = 'off' | 'warm' | 'drive' | 'crush'

export const COLOURS: ColourId[] = ['off', 'warm', 'drive', 'crush']

/** The medium the whole mix was recorded on. */
export type MediaId = 'off' | 'tape' | 'radio' | 'vinyl'

export const MEDIAS: MediaId[] = ['off', 'tape', 'radio', 'vinyl']

export interface Note {
  /** Where it starts, in rows from the beginning of its pattern. */
  row: number
  /** How long it sounds, in rows. At least one. */
  length: number
  /** Melody: a MIDI note (60 is the C in the middle of a piano). */
  pitch: number
  /** Rhythm: which drum. A melody note has none. */
  drum: DrumId | null
}

export interface Pattern {
  id: string
  /** How many bars of this track's own signature the pattern holds. */
  bars: number
  notes: Note[]
}

export interface Track {
  role: TrackRole
  /** Melody only. "fm" is the four-operator FM voice (YM2612 style). */
  instrument: InstrumentId
  /** The FM patch, when the instrument is "fm". Null means the default patch. */
  fm: FmPatch | null
  /**
   * Melody only: a voice of a bank, such as the ocarina or the strings. Null
   * means the plain oscillator named above.
   */
  voice: string | null
  duty: Duty
  /** Zero to fifteen. Zero is a silent track. */
  volume: number
  /** Melody only: the key of the scale, as a pitch class (0 is C). */
  scaleRoot: number
  scale: ScaleId
  /** Rhythm: which drums are loud enough; melody: the tone filter. */
  tone: ToneId
  motion: MotionId
  echo: EchoId
  /**
   * The volume envelope of every note of this track. It shapes the plain
   * oscillators; a voice from a bank keeps its own shape.
   */
  envelope: Envelope
  /** The metre this track counts in. */
  signature: SignatureId
  patterns: Pattern[]
}

export interface Song {
  id: string
  name: string
  /** Beats per minute, one beat being a quarter note. */
  bpm: number
  /** The finish of the whole mix. */
  colour: ColourId
  /** The medium of the whole mix. */
  media: MediaId
  loop: boolean
  /** Exactly four, in the order of the screen. */
  tracks: Track[]
}

export interface MusicConfig {
  /** Whether the world has music at all. Off means silence everywhere. */
  enabled: boolean
  songs: Song[]
  /** The song that starts with a new game, if any. */
  defaultSongId: string | null
}

export const DEFAULT_MUSIC: MusicConfig = {
  enabled: false,
  songs: [],
  defaultSongId: null
}

// ---------------------------------- time -------------------------------------

/** How long a row lasts, in seconds. */
export function rowSeconds(song: Song): number {
  return 60 / song.bpm / ROWS_PER_BEAT
}

/** The beats and the unit of a signature, read from its name. */
export function signatureOf(id: SignatureId): { beats: number; unit: number } {
  const [beats, unit] = id.split('/').map((part) => Number(part))
  return { beats: Number.isFinite(beats) ? beats : 4, unit: Number.isFinite(unit) ? unit : 4 }
}

/**
 * The rows of one bar in a given signature. A bar of 4/4 holds sixteen rows: one
 * row is a sixteenth, so it takes four of them to a beat. A bar of 6/8 holds
 * twelve: six eighths are three beats.
 */
export function rowsPerBar(signature: SignatureId): number {
  const { beats, unit } = signatureOf(signature)
  const rows = (beats * ROWS_PER_BEAT * 4) / unit
  return Math.max(1, Math.round(rows))
}

/** How many rows a pattern is: its bars, in its track's own metre. */
export function patternRows(track: Track, pattern: Pattern): number {
  return Math.max(1, Math.round(pattern.bars)) * rowsPerBar(track.signature)
}

/** How many rows a track plays before it starts again. */
export function trackRows(track: Track): number {
  return track.patterns.reduce((total, pattern) => total + patternRows(track, pattern), 0)
}

/** How long a track takes to come round again, in seconds. */
export function trackSeconds(song: Song, track: Track): number {
  return trackRows(track) * rowSeconds(song)
}

/**
 * How long a song is: the longest track, because the tracks come round on their
 * own lengths. Two tracks of different metres meet again at the least common
 * multiple, which is not what a player hears as "the song".
 */
export function songSeconds(song: Song): number {
  return song.tracks.reduce((longest, track) => Math.max(longest, trackSeconds(song, track)), 0)
}

/** The length of one pattern, in seconds. */
export function patternSeconds(song: Song, track: Track, pattern: Pattern): number {
  return patternRows(track, pattern) * rowSeconds(song)
}

/** When a note starts inside its pattern, in seconds. */
export function noteStart(song: Song, note: Note): number {
  return note.row * rowSeconds(song)
}

/** How long a note sounds, in seconds. */
export function noteSeconds(song: Song, note: Note): number {
  return note.length * rowSeconds(song)
}

/** The name of a note as a person reads it: C4, F#3, and so on. */
export function pitchName(pitch: number): string {
  const rounded = Math.round(pitch)
  const name = NOTE_NAMES[((rounded % 12) + 12) % 12]
  return `${name}${Math.floor(rounded / 12) - 1}`
}

/** The frequency of a note, with A above the middle C at 440. */
export function pitchFrequency(pitch: number): number {
  return 440 * Math.pow(2, (pitch - 69) / 12)
}

// --------------------------------- the scales --------------------------------

/** Every pitch class of a scale, from its root. */
export function scaleNotes(scale: ScaleId, root: number): number[] {
  const steps = SCALE_STEPS[scale] ?? SCALE_STEPS.major
  const key = ((Math.round(root) % 12) + 12) % 12
  return steps.map((step) => (step + key) % 12)
}

/** True when a note belongs to the scale of the track. */
export function inScale(pitch: number, scale: ScaleId, root: number): boolean {
  if (scale === 'chromatic') return true
  const classes = scaleNotes(scale, root)
  return classes.includes(((Math.round(pitch) % 12) + 12) % 12)
}

/**
 * The note of the scale nearest to a pitch. A click two rows outside the scale
 * lands on the scale, so a track written in C major stays in C major: ties go
 * up, which is the direction a singer takes.
 */
export function snapToScale(pitch: number, scale: ScaleId, root: number): number {
  if (inScale(pitch, scale, root)) return Math.round(pitch)
  for (let distance = 1; distance <= 6; distance++) {
    const up = Math.round(pitch) + distance
    if (inScale(up, scale, root)) return up
    const down = Math.round(pitch) - distance
    if (inScale(down, scale, root)) return down
  }
  return Math.round(pitch)
}

/** The name of a scale, for a window that has to list them. */
export function scaleName(scale: ScaleId): string {
  switch (scale) {
    case 'chromatic':
      return t('All twelve notes')
    case 'major':
      return t('Major')
    case 'minor':
      return t('Minor')
    case 'harmonic':
      return t('Harmonic minor')
    case 'dorian':
      return t('Dorian')
    case 'phrygian':
      return t('Phrygian')
    case 'lydian':
      return t('Lydian')
    case 'mixolydian':
      return t('Mixolydian')
    case 'locrian':
      return t('Locrian')
    case 'pentatonic-major':
      return t('Major pentatonic')
    case 'pentatonic-minor':
      return t('Minor pentatonic')
    case 'blues':
      return t('Blues')
    default:
      return scale
  }
}

/** The name of a drum, for a window that has to list them. */
export function drumName(drum: DrumId): string {
  switch (drum) {
    case 'kick':
      return t('Kick')
    case 'snare':
      return t('Snare')
    case 'hat':
      return t('Closed hat')
    case 'openhat':
      return t('Open hat')
    case 'tom':
      return t('Tom')
    case 'clap':
      return t('Clap')
    case 'shaker':
      return t('Shaker')
    case 'crash':
      return t('Crash')
    default:
      return drum
  }
}

/** The name of a role, for a window that has to list them. */
export function roleName(role: TrackRole): string {
  if (role === 'melody') return t('Melody')
  if (role === 'rhythm') return t('Drums')
  return t('Silent')
}

/** The name of an instrument, for a window that has to list them. */
export function instrumentName(instrument: InstrumentId): string {
  if (instrument === 'fm') return t('FM voice (4 operators)')
  switch (instrument) {
    case 'pulse':
      return t('Pulse')
    case 'triangle':
      return t('Triangle')
    case 'saw':
      return t('Saw')
    case 'sine':
      return t('Sine')
    case 'noise':
      return t('Noise')
    default:
      return instrument
  }
}

/** The drum at a row of a rhythm pattern, whatever its length. */
export function drumAt(pattern: Pattern, row: number, drum: DrumId): Note | null {
  return (
    pattern.notes.find((note) => note.drum === drum && note.row === row) ?? null
  )
}

// -------------------------------- the notes ----------------------------------

/** Notes in the order they are played, which is also how they are drawn. */
export function sortNotes(notes: Note[]): Note[] {
  return [...notes].sort(
    (a, b) => a.row - b.row || (b.drum ?? '').localeCompare(a.drum ?? '') || a.pitch - b.pitch
  )
}

/** True when two notes of the same voice share a row. */
function overlaps(a: Note, b: Note): boolean {
  return a.row < b.row + b.length && b.row < a.row + a.length
}

/**
 * Puts a note in a pattern, or takes the one that is already there away.
 *
 * A melody track plays one note at a time and a drum track is a grid of steps,
 * so a new note cuts whatever it runs into on its own line: the grid can never
 * hold two notes that no instrument could have played. Returns true when the
 * pattern changed.
 */
export function placeNote(
  pattern: Pattern,
  note: { row: number; pitch?: number; drum?: DrumId | null; length?: number },
  rows: number
): boolean {
  const start = Math.max(0, Math.min(rows - 1, Math.round(note.row)))
  const length = Math.max(1, Math.min(rows - start, Math.round(note.length ?? 1)))
  const drum = note.drum ?? null
  const pitch = Math.round(note.pitch ?? 60)
  const same = pattern.notes.findIndex(
    (one) => one.row === start && one.drum === drum && (drum !== null || one.pitch === pitch)
  )
  if (same >= 0) {
    pattern.notes.splice(same, 1)
    return true
  }
  const fresh: Note = { row: start, length, pitch, drum }
  const kept: Note[] = []
  for (const other of pattern.notes) {
    // Only notes on the same line (same drum, or melody against melody) collide.
    if (other.drum !== drum) {
      kept.push(other)
      continue
    }
    if (!overlaps(other, fresh)) {
      kept.push(other)
      continue
    }
    if (other.row < start) kept.push({ ...other, length: start - other.row })
  }
  kept.push(fresh)
  pattern.notes = sortNotes(kept).slice(0, MAX_NOTES)
  return true
}

/** The melody note under a row and a pitch, if the pattern holds one. */
export function noteAt(pattern: Pattern, row: number, pitch: number): Note | null {
  return (
    pattern.notes.find(
      (one) => one.drum === null && one.row === row && one.pitch === Math.round(pitch)
    ) ?? null
  )
}

/** The melody note sounding at a row: a channel plays one at a time. */
export function noteOn(pattern: Pattern, row: number): Note | null {
  return (
    pattern.notes.find(
      (one) => one.drum === null && row >= one.row && row < one.row + one.length
    ) ?? null
  )
}

/**
 * Growing a pattern keeps the notes that still fit and cuts the ones that ran
 * past the end. Shrinking never deletes a note: it is cut, not dropped.
 */
export function fitNotes(notes: Note[], rows: number): Note[] {
  const kept: Note[] = []
  for (const note of notes) {
    if (note.row >= rows) continue
    kept.push({ ...note, length: Math.max(1, Math.min(note.length, rows - note.row)) })
  }
  return sortNotes(kept)
}

/** How many rows a note would be if it were stretched to a point. */
export function stretchedLength(note: Note, toRow: number, rows: number): number {
  return Math.max(1, Math.min(rows - note.row, Math.round(toRow) - note.row))
}

/** A pattern taken out of a track, ready to be written into another one. */
export interface PatternClip {
  /** How long it was, in rows of the track it came from. */
  rows: number
  notes: Note[]
}

/**
 * Takes a pattern away: its notes and its length in rows, not in bars, because
 * a bar means a different number of rows in a track in three four.
 */
export function clipOf(track: Track, pattern: Pattern): PatternClip {
  return { rows: patternRows(track, pattern), notes: pattern.notes.map((note) => ({ ...note })) }
}

/**
 * Writes a pattern taken elsewhere into this one.
 *
 * The notes keep their place in time — a sixteenth is a sixteenth in every
 * metre — and the bars are rounded up to hold them, because a pattern is a
 * whole number of bars of the track it now lives in. Notes that would fall past
 * the longest pattern the app allows are cut, not kept as a promise.
 */
export function pasteInto(track: Track, pattern: Pattern, clip: PatternClip): Pattern {
  const bar = rowsPerBar(track.signature)
  const notes = fitNotes(clip.notes, MAX_BARS * bar)
  const last = notes.reduce((end, note) => Math.max(end, note.row + note.length), 0)
  const bars = Math.max(1, Math.min(MAX_BARS, Math.ceil(Math.max(clip.rows, last) / bar)))
  const rows = bars * bar
  pattern.bars = bars
  pattern.notes = fitNotes(notes, rows)
  return pattern
}

// -------------------------------- building -----------------------------------

export function emptyPattern(id: string, bars = 2): Pattern {
  return { id, bars, notes: [] }
}

export function emptyTrack(role: TrackRole, volume = 12): Track {
  return {
    role,
    instrument: role === 'rhythm' ? 'noise' : 'pulse',
    fm: null,
    voice: null,
    duty: 50,
    volume,
    scaleRoot: 0,
    scale: role === 'rhythm' ? 'chromatic' : 'major',
    tone: 'off',
    motion: 'off',
    echo: 'off',
    envelope: { ...DEFAULT_ENVELOPE },
    signature: DEFAULT_SIGNATURE,
    patterns: [emptyPattern('p1')]
  }
}

export function emptySong(id: string, name: string): Song {
  return {
    id,
    name,
    bpm: 120,
    colour: 'off',
    media: 'off',
    loop: true,
    tracks: [
      emptyTrack('melody', 12),
      emptyTrack('melody', 8),
      emptyTrack('melody', 11),
      emptyTrack('rhythm', 9)
    ]
  }
}

// ------------------------------- normalizing ---------------------------------

function wholeNumber(value: unknown, fallback: number, min: number, max: number): number {
  const number = typeof value === 'number' ? value : Number(value)
  if (!Number.isFinite(number)) return fallback
  return Math.max(min, Math.min(max, Math.round(number)))
}

function isDuty(value: unknown): value is Duty {
  return typeof value === 'number' && (DUTIES as number[]).includes(value)
}

function pick<T extends string>(value: unknown, list: readonly T[], fallback: T): T {
  return typeof value === 'string' && (list as readonly string[]).includes(value)
    ? (value as T)
    : fallback
}

function isDrum(value: unknown): value is DrumId {
  return typeof value === 'string' && (DRUMS as string[]).includes(value)
}

function normalizeEnvelope(data: unknown): Envelope {
  const raw = (data ?? {}) as Partial<Envelope>
  return {
    on: raw.on === true,
    start: wholeNumber(raw.start, DEFAULT_ENVELOPE.start, 0, MAX_VOLUME),
    direction: raw.direction === 'up' ? 'up' : 'down',
    length: wholeNumber(raw.length, DEFAULT_ENVELOPE.length, 0, MAX_ENVELOPE_LENGTH)
  }
}

/** Reads the notes of a pattern, dropping what could not be played. */
function normalizeNotes(data: unknown, rows: number): Note[] {
  const notes: Note[] = []
  if (!Array.isArray(data)) return notes
  for (const entry of data) {
    if (!entry || typeof entry !== 'object') continue
    const raw = entry as Partial<Note>
    const start = Number(raw.row)
    if (!Number.isFinite(start) || start < 0) continue
    const row = Math.min(rows - 1, Math.round(start))
    const drum = isDrum(raw.drum) ? raw.drum : null
    notes.push({
      row,
      length: wholeNumber(raw.length, 1, 1, rows - row),
      pitch: wholeNumber(raw.pitch, 60, MIN_PITCH, MAX_PITCH),
      drum
    })
    if (notes.length >= MAX_NOTES) break
  }
  return sortNotes(notes)
}

/**
 * Reads a track. A song written by the first version of the maker has one list
 * of notes and a length in rows: it becomes one pattern, and nothing is lost.
 */
export function normalizeTrack(data: unknown, index: number, legacyRows = 0): Track {
  const raw = (data ?? {}) as Partial<Track> & { notes?: unknown[] }
  const signature = pick(raw.signature, SIGNATURES, DEFAULT_SIGNATURE)
  const bar = rowsPerBar(signature)
  const patterns: Pattern[] = []
  if (Array.isArray(raw.patterns)) {
    for (const entry of raw.patterns) {
      if (!entry || typeof entry !== 'object') continue
      const pattern = entry as Partial<Pattern>
      const bars = wholeNumber(pattern.bars, 2, 1, MAX_BARS)
      const id =
        typeof pattern.id === 'string' && pattern.id.trim()
          ? pattern.id.trim().slice(0, 8)
          : `p${patterns.length + 1}`
      patterns.push({
        id,
        bars,
        notes: normalizeNotes(pattern.notes, bars * bar)
      })
      if (patterns.length >= MAX_PATTERNS) break
    }
  } else if (Array.isArray(raw.notes)) {
    const rows = Math.max(bar, legacyRows)
    const bars = Math.max(1, Math.min(MAX_BARS, Math.ceil(rows / bar)))
    const migrated = normalizeNotes(raw.notes, bars * bar)
    const rhythmic = migrated.some((note) => note.drum !== null)
    patterns.push({ id: 'p1', bars, notes: migrated.map((note) => (rhythmic ? { ...note, drum: note.drum ?? 'kick' } : note)) })
  }
  if (!patterns.length) patterns.push(emptyPattern('p1'))

  const hasDrums = patterns.some((pattern) => pattern.notes.some((note) => note.drum !== null))
  const role = pick<TrackRole>(
    raw.role,
    ROLES,
    hasDrums ? 'rhythm' : raw.role === 'silent' ? 'silent' : 'melody'
  )
  return {
    role,
    instrument: pick(raw.instrument, INSTRUMENTS, role === 'rhythm' ? 'noise' : 'pulse'),
    fm: raw.fm === undefined || raw.fm === null ? null : normalizeFm(raw.fm),
    // A voice the project names and this maker no longer knows — a bank that was
    // taken away — falls back on the plain oscillator instead of going silent.
    voice: role === 'rhythm' ? null : voiceOf(String(raw.voice ?? ''))?.id ?? null,
    duty: isDuty(raw.duty) ? raw.duty : 50,
    volume: wholeNumber(raw.volume, index === 0 ? 12 : 10, 0, MAX_VOLUME),
    scaleRoot: wholeNumber(raw.scaleRoot, 0, 0, 11),
    scale: pick(raw.scale, SCALES, role === 'rhythm' ? 'chromatic' : 'major'),
    tone: pick(raw.tone, TONES, 'off'),
    motion: pick(raw.motion, MOTIONS, 'off'),
    echo: pick(raw.echo, ECHOES, 'off'),
    envelope: normalizeEnvelope(raw.envelope),
    signature,
    patterns
  }
}

/** Reads a song. Four tracks, always: a missing one is an empty melody. */
export function normalizeSong(data: unknown, index: number): Song {
  const raw = (data ?? {}) as Partial<Song> & { rows?: number }
  const legacyRows = raw.rows === undefined ? 0 : wholeNumber(raw.rows, 0, 0, 512)
  const tracks: Track[] = []
  const source = Array.isArray(raw.tracks) ? raw.tracks : []
  for (let track = 0; track < TRACK_COUNT; track++) {
    tracks.push(normalizeTrack(source[track], track, legacyRows))
  }
  const id =
    typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim().slice(0, 20) : `m${index + 1}`
  const name =
    typeof raw.name === 'string' && raw.name.trim()
      ? raw.name.trim().slice(0, 40)
      : `Song ${index + 1}`
  return {
    id,
    name,
    bpm: wholeNumber(raw.bpm, 120, MIN_BPM, MAX_BPM),
    colour: pick(raw.colour, COLOURS, 'off'),
    media: pick(raw.media, MEDIAS, 'off'),
    loop: raw.loop !== false,
    tracks
  }
}

export function normalizeMusic(data: unknown): MusicConfig {
  const raw = (data ?? {}) as Partial<MusicConfig>
  const songs: Song[] = []
  if (Array.isArray(raw.songs)) {
    for (const entry of raw.songs) {
      // A song is an object: a string in the list is corruption, not a song.
      if (!entry || typeof entry !== 'object') continue
      const song = normalizeSong(entry, songs.length)
      if (songs.some((one) => one.id === song.id)) song.id = `m${songs.length + 1}`
      songs.push(song)
      if (songs.length >= MAX_SONGS) break
    }
  }
  const wanted = typeof raw.defaultSongId === 'string' ? raw.defaultSongId : null
  const defaultSongId = songs.some((song) => song.id === wanted) ? wanted : null
  return { enabled: raw.enabled === true, songs, defaultSongId }
}

export function cloneSong(song: Song): Song {
  return {
    ...song,
    tracks: song.tracks.map((track) => ({
      ...track,
      envelope: { ...track.envelope },
      fm: track.fm ? cloneFm(track.fm) : null,
      patterns: track.patterns.map((pattern) => ({
        ...pattern,
        notes: pattern.notes.map((note) => ({ ...note }))
      }))
    }))
  }
}

/** The next free name for a song id: m1, m2, and so on. */
export function nextSongId(music: MusicConfig): string {
  let number = music.songs.length + 1
  while (music.songs.some((song) => song.id === `m${number}`)) number += 1
  return `m${number}`
}

/** The next free name for a pattern of a track: p1, p2, and so on. */
export function nextPatternId(track: Track): string {
  let number = track.patterns.length + 1
  while (track.patterns.some((pattern) => pattern.id === `p${number}`)) number += 1
  return `p${number}`
}

// -------------------------------- the events ---------------------------------

/** A note ready for a synthesizer: absolute time, and everything it needs. */
export interface MusicEvent {
  /** Seconds from the beginning of the pattern. */
  at: number
  /** Seconds it lasts. */
  duration: number
  pitch: number
  drum: DrumId | null
  /** Zero to fifteen, as the track was set. */
  volume: number
  instrument: InstrumentId
  duty: Duty
  /** The scale the track is written in: a drum track has none. */
  scale: ScaleId
  scaleRoot: number
}

/** Every note of one pattern of one track, in time order. */
export function patternEvents(song: Song, track: Track, pattern: Pattern): MusicEvent[] {
  if (track.role === 'silent' || track.volume <= 0) return []
  const events: MusicEvent[] = []
  for (const note of pattern.notes) {
    events.push({
      at: noteStart(song, note),
      duration: noteSeconds(song, note),
      pitch: note.pitch,
      drum: track.role === 'rhythm' ? note.drum ?? 'kick' : null,
      volume: track.volume,
      instrument: track.role === 'rhythm' ? 'noise' : track.instrument,
      duty: track.duty,
      scale: track.scale,
      scaleRoot: track.scaleRoot
    })
  }
  return events.sort((a, b) => a.at - b.at)
}

/** How many notes a song holds altogether, for the window and for the checks. */
export function noteCount(song: Song): number {
  return song.tracks.reduce(
    (total, track) =>
      total + track.patterns.reduce((one, pattern) => one + pattern.notes.length, 0),
    0
  )
}
