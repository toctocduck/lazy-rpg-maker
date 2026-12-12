// The music of a world: four channels, a grid of rows, and nothing else.
//
// A Game Boy had four voices and four only: two pulse channels, a triangle and
// a noise generator. A song here is written for those four, one track each, so
// what the maker plays in the editor is what the game plays, and what a band of
// four could actually have played in 1998. There is no MIDI import and no file
// format to learn: a song is a recipe in the project, like a doll is.
//
// Two things live here: the data (a song is rows, tracks, notes) and the
// arithmetic that turns it into seconds. The WebAudio part is in sound.ts, so
// this file can be walked by a test with no audio device at all.

/** The four channels, in the order they sit on the screen. */
export type VoiceId = 'pulse1' | 'pulse2' | 'triangle' | 'noise'

export const VOICES: VoiceId[] = ['pulse1', 'pulse2', 'triangle', 'noise']

/** Duty cycles of a Game Boy pulse channel, in percent. */
export type Duty = 12 | 25 | 50 | 75

export const DUTIES: Duty[] = [12, 25, 50, 75]

/** A row is a sixteenth of a beat: four rows to the beat, like a tracker. */
export const ROWS_PER_BEAT = 4

export const MIN_BPM = 40
export const MAX_BPM = 300
export const MIN_ROWS = 8
export const MAX_ROWS = 128
export const MAX_SONGS = 8
/** The lowest and highest note a reader can put on the grid: C2 to B7. */
export const MIN_PITCH = 36
export const MAX_PITCH = 107
/** The volume of a channel is a number a Game Boy knew: zero to fifteen. */
export const MAX_VOLUME = 15

export interface Note {
  /** Where it starts, in rows from the beginning of the song. */
  row: number
  /** How long it sounds, in rows. At least one. */
  length: number
  /** MIDI note: 60 is the C in the middle of a piano. */
  pitch: number
}

export interface Track {
  /** How loud this channel is, zero to fifteen. Zero is a silent channel. */
  volume: number
  /** Only for the two pulse channels: the shape of the wave. */
  duty: Duty
  notes: Note[]
}

export interface Song {
  id: string
  name: string
  /** Beats per minute, one beat being a quarter note. */
  bpm: number
  /** How many rows one pass lasts. */
  rows: number
  loop: boolean
  /** Exactly four, one per channel, in the order of VOICES. */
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

/** How long one pass of the song lasts, in seconds. */
export function songSeconds(song: Song): number {
  return song.rows * rowSeconds(song)
}

/** When a note starts, in seconds from the beginning of the song. */
export function noteStart(song: Song, note: Note): number {
  return note.row * rowSeconds(song)
}

/** How long a note sounds, in seconds. */
export function noteSeconds(song: Song, note: Note): number {
  return note.length * rowSeconds(song)
}

/** The name of a note as a person reads it: C4, F#3, and so on. */
export function pitchName(pitch: number): string {
  const names = ['C', 'C#', 'D', 'D#', 'E', 'F', 'F#', 'G', 'G#', 'A', 'A#', 'B']
  const rounded = Math.round(pitch)
  const name = names[((rounded % 12) + 12) % 12]
  const octave = Math.floor(rounded / 12) - 1
  return `${name}${octave}`
}

/** The frequency of a note, with A above the middle C at 440. */
export function pitchFrequency(pitch: number): number {
  return 440 * Math.pow(2, (pitch - 69) / 12)
}

/** The voice a track speaks with, by its place in the song. */
export function voiceOf(trackIndex: number): VoiceId {
  const index = Math.max(0, Math.min(VOICES.length - 1, trackIndex))
  return VOICES[index] ?? 'pulse1'
}

// -------------------------------- the notes ----------------------------------

/** True when two notes share a row, whatever their pitch. */
function overlaps(a: Note, b: Note): boolean {
  return a.row < b.row + b.length && b.row < a.row + a.length
}

/**
 * Puts a note on a track, or takes the one that is already there away.
 *
 * A channel of a Game Boy plays one note at a time, so a new note also cuts
 * whatever it runs into: the grid can never hold a chord on one channel, which
 * would sound like a mistake and look like one too. Returns true when the track
 * changed.
 */
export function placeNote(
  track: Track,
  row: number,
  pitch: number,
  length: number,
  rows: number
): boolean {
  const start = Math.max(0, Math.min(rows - 1, Math.round(row)))
  const width = Math.max(1, Math.min(rows - start, Math.round(length)))
  const note = { row: start, length: width, pitch: Math.round(pitch) }
  const same = track.notes.findIndex((one) => one.row === note.row && one.pitch === note.pitch)
  if (same >= 0) {
    track.notes.splice(same, 1)
    return true
  }
  const kept: Note[] = []
  for (const other of track.notes) {
    if (!overlaps(other, note)) {
      kept.push(other)
      continue
    }
    // A note that starts before the new one keeps the rows before it, if any.
    if (other.row < note.row) kept.push({ ...other, length: note.row - other.row })
  }
  kept.push(note)
  track.notes = sortNotes(kept)
  return true
}

/** Notes in the order they are played, which is also how they are drawn. */
export function sortNotes(notes: Note[]): Note[] {
  return [...notes].sort((a, b) => a.row - b.row || a.pitch - b.pitch)
}

/**
 * How many rows the note under a point would be if it were stretched to it.
 * Used while dragging the end of a note with the mouse.
 */
export function stretchedLength(note: Note, toRow: number, rows: number): number {
  return Math.max(1, Math.min(rows - note.row, Math.round(toRow) - note.row))
}

/** The note under a row and a pitch, if the grid holds one. */
export function noteAt(track: Track, row: number, pitch: number): Note | null {
  return (
    track.notes.find(
      (one) => one.row === row && one.pitch === Math.round(pitch)
    ) ?? null
  )
}

/** The note sounding at a row, whatever its pitch: a channel plays one. */
export function noteOn(track: Track, row: number): Note | null {
  return (
    track.notes.find((one) => row >= one.row && row < one.row + one.length) ?? null
  )
}

/**
 * Growing a song keeps the notes that still fit and cuts the ones that ran past
 * the end. Shrinking never deletes a note: it is cut, not dropped.
 */
export function fitNotes(notes: Note[], rows: number): Note[] {
  const kept: Note[] = []
  for (const note of notes) {
    if (note.row >= rows) continue
    kept.push({ ...note, length: Math.max(1, Math.min(note.length, rows - note.row)) })
  }
  return sortNotes(kept)
}

// -------------------------------- building -----------------------------------

/** A channel with nothing on it, at the given volume. */
export function emptyTrack(volume = 12): Track {
  return { volume, duty: 50, notes: [] }
}

export function emptySong(id: string, name: string, rows = 32): Song {
  return {
    id,
    name,
    bpm: 120,
    rows,
    loop: true,
    tracks: [emptyTrack(12), emptyTrack(10), emptyTrack(11), emptyTrack(9)]
  }
}

/** A note down a channel, used by the starter songs. */
function line(
  track: Track,
  notes: Array<[row: number, pitch: number, length?: number]>
): Track {
  track.notes = sortNotes(
    notes.map(([row, pitch, length]) => ({ row, pitch, length: length ?? 1 }))
  )
  return track
}

/**
 * The song the starter village hums: a small tune in C, an answer a third above
 * it, a walking bass and a tick of noise where a drummer would have been. Two
 * bars at 108: long enough to be a loop, short enough to read in the grid.
 */
export function starterSong(): Song {
  const song = emptySong('m1', 'The village', 32)
  song.bpm = 108
  const pulse = emptyTrack(12)
  const answer = emptyTrack(8)
  const bass = emptyTrack(11)
  const drums = emptyTrack(7)
  line(pulse, [
    [0, 72, 2], [2, 76, 2], [4, 79, 2], [6, 76, 2],
    [8, 74, 2], [10, 77, 2], [12, 81, 4],
    [16, 72, 2], [18, 76, 2], [20, 79, 2], [22, 84, 2],
    [24, 81, 2], [26, 77, 2], [28, 74, 4]
  ])
  line(answer, [
    [2, 64, 4], [8, 65, 4], [12, 69, 4], [18, 64, 4], [24, 65, 4], [28, 62, 4]
  ])
  line(bass, [
    [0, 48, 4], [8, 43, 4], [16, 48, 4], [24, 43, 4]
  ])
  line(drums, [
    [0, 96, 1], [4, 100, 1], [8, 96, 1], [12, 100, 1],
    [16, 96, 1], [20, 100, 1], [24, 96, 1], [28, 100, 1]
  ])
  song.tracks = [pulse, answer, bass, drums]
  return song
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

/** Reads a track out of whatever the file said. */
export function normalizeTrack(data: unknown, rows: number, fallbackVolume: number): Track {
  const raw = (data ?? {}) as Partial<Track>
  const notes: Note[] = []
  if (Array.isArray(raw.notes)) {
    for (const entry of raw.notes) {
      const note = (entry ?? {}) as Partial<Note>
      // A row before the beginning is not a note: it is a broken file.
      const start = Number(note.row)
      if (!Number.isFinite(start) || start < 0) continue
      const row = Math.min(rows - 1, Math.round(start))
      notes.push({
        row,
        length: wholeNumber(note.length, 1, 1, rows - row),
        pitch: wholeNumber(note.pitch, 60, MIN_PITCH, MAX_PITCH)
      })
    }
  }
  return {
    volume: wholeNumber(raw.volume, fallbackVolume, 0, MAX_VOLUME),
    duty: isDuty(raw.duty) ? raw.duty : 50,
    notes: fitNotes(notes, rows)
  }
}

/** Reads a song. Four tracks, always: a missing channel is an empty one. */
export function normalizeSong(data: unknown, index: number): Song {
  const raw = (data ?? {}) as Partial<Song>
  const rows = wholeNumber(raw.rows, 32, MIN_ROWS, MAX_ROWS)
  const tracks: Track[] = []
  const source = Array.isArray(raw.tracks) ? raw.tracks : []
  for (let track = 0; track < VOICES.length; track++) {
    tracks.push(normalizeTrack(source[track], rows, track === 0 ? 12 : 10))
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
    rows,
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
    tracks: song.tracks.map((track) => ({ ...track, notes: track.notes.map((note) => ({ ...note })) }))
  }
}

/** The next free name for a song id: m1, m2, and so on. */
export function nextSongId(music: MusicConfig): string {
  let number = music.songs.length + 1
  while (music.songs.some((song) => song.id === `m${number}`)) number += 1
  return `m${number}`
}

// -------------------------------- the events ---------------------------------

/** A note ready for a synthesizer: absolute time, and everything it needs. */
export interface MusicEvent {
  voice: VoiceId
  /** Seconds from the beginning of the pass. */
  at: number
  /** Seconds it lasts. */
  duration: number
  pitch: number
  /** Zero to fifteen, as the channel was set. */
  volume: number
  duty: Duty
}

/**
 * Every note of one pass, in time order. A silent channel has no events at all,
 * which is also how a song with no notes on it stays quiet instead of breaking.
 */
export function songEvents(song: Song): MusicEvent[] {
  const events: MusicEvent[] = []
  song.tracks.forEach((track, index) => {
    if (track.volume <= 0) return
    for (const note of track.notes) {
      events.push({
        voice: voiceOf(index),
        at: noteStart(song, note),
        duration: noteSeconds(song, note),
        pitch: note.pitch,
        volume: track.volume,
        duty: track.duty
      })
    }
  })
  return events.sort((a, b) => a.at - b.at)
}

/** How many notes a song holds altogether, for the window and for the checks. */
export function noteCount(song: Song): number {
  return song.tracks.reduce((total, track) => total + track.notes.length, 0)
}
