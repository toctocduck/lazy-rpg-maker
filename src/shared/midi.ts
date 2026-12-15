// Standard MIDI File (SMF) reading and writing, in pure TypeScript with no
// dependencies, so the tests run it in Node and the exported HTML game carries
// it whole. One file, no samples, no network.
//
// The grid: a row is a sixteenth of a beat, so with PPQ 96 one row is 24 ticks
// exactly, on every metre. Export writes SMF format 1 — a tempo track plus one
// MIDI track per song track. Import reads format 0 and 1.

import {
  MAX_BARS,
  MAX_PATTERNS,
  MAX_TRACKS,
  MAX_VOLUME,
  MIN_TRACKS,
  MIN_BPM,
  MAX_BPM,
  SIGNATURES,
  emptySong,
  emptyTrack,
  rowsPerBar,
  type DrumId,
  type InstrumentId,
  type Note,
  type Pattern,
  type SignatureId,
  type Song,
  type Track
} from './music'

/** Pulses per quarter note: 24 ticks per row, exact on every supported metre. */
export const MIDI_PPQ = 96
export const TICKS_PER_ROW = MIDI_PPQ / 4

/** General MIDI percussion on channel 10, keyed by our drum names. */
export const GM_DRUM: Record<DrumId, number> = {
  kick: 36,
  snare: 38,
  hat: 42,
  openhat: 46,
  tom: 45,
  clap: 39,
  shaker: 70,
  crash: 49
}

const GM_DRUM_BY_KEY: Record<number, DrumId> = Object.fromEntries(
  Object.entries(GM_DRUM).map(([drum, key]) => [key, drum as DrumId])
)

/**
 * The General MIDI program each of our instruments is closest to, used on
 * export as a program change. It is a heuristic by ear, not a claim of equality.
 */
const GM_PROGRAM: Record<string, number> = {
  pulse: 80, // Lead 1 (square)
  triangle: 19, // Drawbar organ
  saw: 81, // Lead 2 (sawtooth)
  sine: 73, // Flute
  noise: 40, // Violin, as the nearest sustained stand-in
  fm: 88 // Pad 1 (new age), the nearest sustained stand-in
}

/** The GM program closest to each voice of the built-in bank, by ear. */
const VOICE_PROGRAM: Record<string, number> = {
  ocarina: 79, // Ocarina
  strings: 48, // String Ensemble 1
  harp: 46, // Orchestral Harp
  timpani: 47, // Timpani
  brass: 62, // Synth Brass 1
  choir: 52, // Choir Aahs
  flute: 73, // Flute
  bell: 14, // Tubular Bells
  organ: 19, // Drawbar Organ
  pluck: 45 // Pizzicato Strings
}

/** The inverse: a GM program back to one of our instruments. */
const INSTRUMENT_BY_PROGRAM: Record<number, InstrumentId> = {
  14: 'sine',
  19: 'triangle',
  46: 'sine',
  47: 'triangle',
  48: 'saw',
  52: 'saw',
  62: 'saw',
  73: 'sine',
  79: 'sine',
  80: 'pulse',
  81: 'saw'
}

/** Thrown on a file that is not MIDI or is truncated: the caller shows the message. */
export class MidiError extends Error {}

// ------------------------------- varlen --------------------------------------

function writeVarlen(out: number[], value: number): void {
  let buffer = value & 0x7f
  let v = value
  while ((v >>= 7) > 0) {
    buffer <<= 8
    buffer |= (v & 0x7f) | 0x80
  }
  for (;;) {
    out.push(buffer & 0xff)
    if (buffer & 0x80) buffer >>= 8
    else break
  }
}

function readVarlen(bytes: Uint8Array, pos: number): { value: number; pos: number } {
  let value = 0
  for (let i = 0; i < 4; i++) {
    if (pos >= bytes.length) throw new MidiError('The MIDI file ends in the middle of a number.')
    const byte = bytes[pos++]
    value = (value << 7) | (byte & 0x7f)
    if (!(byte & 0x80)) return { value, pos }
  }
  throw new MidiError('A MIDI number is too long.')
}

// ------------------------------- parsing -------------------------------------

export interface MidiNote {
  start: number
  end: number
  pitch: number
  velocity: number
  channel: number
}

export interface MidiTrack {
  name: string
  channel: number
  program: number | null
  signature: SignatureId | null
  notes: MidiNote[]
}

export interface MidiTrackInfo {
  index: number
  name: string
  channel: number
  drum: boolean
  notes: number
}

export interface MidiFile {
  format: number
  division: number
  /** Beats per minute: the first tempo found. */
  bpm: number
  warnings: string[]
  tracks: MidiTrack[]
}

function readUint16(bytes: Uint8Array, pos: number): number {
  return (bytes[pos] << 8) | bytes[pos + 1]
}

function readUint32(bytes: Uint8Array, pos: number): number {
  return ((bytes[pos] << 24) | (bytes[pos + 1] << 16) | (bytes[pos + 2] << 8) | bytes[pos + 3]) >>> 0
}

function ascii(bytes: Uint8Array, pos: number, length: number): string {
  let out = ''
  for (let i = 0; i < length; i++) out += String.fromCharCode(bytes[pos + i])
  return out
}

/**
 * Reads a standard MIDI file, format 0 or 1. Throws MidiError with a readable
 * message on anything that is not a whole MIDI file; the project is never
 * touched by a failed read.
 */
export function parseMidi(bytes: Uint8Array): MidiFile {
  if (bytes.length < 14) throw new MidiError('The file is too short to be a MIDI file.')
  if (ascii(bytes, 0, 4) !== 'MThd') throw new MidiError('The file does not start with "MThd": it is not a MIDI file.')
  const headerLength = readUint32(bytes, 4)
  if (headerLength < 6 || bytes.length < 8 + headerLength) {
    throw new MidiError('The MIDI header is truncated.')
  }
  const format = readUint16(bytes, 8)
  const trackCount = readUint16(bytes, 10)
  const division = readUint16(bytes, 12)
  if (format > 2) throw new MidiError(`MIDI format ${format} is not supported (0, 1 and 2 are).`)
  if (division & 0x8000) throw new MidiError('SMPTE time division is not supported; the file must use ticks per quarter note.')
  if (division <= 0) throw new MidiError('The MIDI file has a zero time division.')

  const warnings: string[] = []
  const tempos: number[] = []
  const tracks: MidiTrack[] = []
  let pos = 8 + headerLength
  for (let t = 0; t < trackCount; t++) {
    if (pos + 8 > bytes.length) throw new MidiError(`Track ${t + 1} is missing: the file is truncated.`)
    if (ascii(bytes, pos, 4) !== 'MTrk') throw new MidiError(`Track ${t + 1} does not start with "MTrk": the file is corrupt.`)
    const trackLength = readUint32(bytes, pos + 4)
    pos += 8
    if (pos + trackLength > bytes.length) throw new MidiError(`Track ${t + 1} is truncated: the file ends inside it.`)
    const end = pos + trackLength
    const track: MidiTrack = { name: `Track ${t + 1}`, channel: -1, program: null, signature: null, notes: [] }
    const open = new Map<string, MidiNote>()
    let tick = 0
    let running = 0
    let channel = -1
    while (pos < end) {
      const delta = readVarlen(bytes, pos)
      tick += delta.value
      pos = delta.pos
      let status = bytes[pos]
      if (status < 0x80) {
        if (!running) throw new MidiError('A MIDI event has no status byte: the file is corrupt.')
        status = running
      } else {
        pos++
        if (status < 0xf0) running = status
      }
      if (status === 0xff) {
        const meta = bytes[pos++]
        const length = readVarlen(bytes, pos)
        pos = length.pos
        const data = bytes.subarray(pos, pos + length.value)
        if (pos + length.value > end) throw new MidiError('A meta event runs past the end of its track.')
        pos += length.value
        if (meta === 0x51 && length.value === 3) {
          tempos.push(Math.round(60000000 / ((data[0] << 16) | (data[1] << 8) | data[2])))
        } else if (meta === 0x58 && length.value >= 2) {
          const beats = data[0]
          const unit = 1 << data[1]
          const id = `${beats}/${unit}`
          if ((SIGNATURES as string[]).includes(id)) track.signature = id as SignatureId
          else warnings.push(`The metre ${id} of "${track.name}" is not one this maker draws; 4/4 was used.`)
        } else if (meta === 0x03 && length.value > 0) {
          track.name = ascii(bytes, pos - length.value, length.value).trim() || track.name
        } else if (meta === 0x2f) {
          break
        }
        continue
      }
      if (status === 0xf0 || status === 0xf7) {
        const length = readVarlen(bytes, pos)
        pos = length.pos + length.value
        if (pos > end) throw new MidiError('A system message runs past the end of its track.')
        continue
      }
      const kind = status & 0xf0
      const ch = status & 0x0f
      if (kind === 0x90 || kind === 0x80) {
        if (pos + 2 > end) throw new MidiError('A note event is truncated.')
        const pitch = bytes[pos]
        const velocity = bytes[pos + 1]
        pos += 2
        channel = ch
        if (kind === 0x90 && velocity > 0) {
          open.set(`${ch}:${pitch}`, { start: tick, end: tick, pitch, velocity, channel: ch })
        } else {
          const note = open.get(`${ch}:${pitch}`)
          if (note) {
            note.end = Math.max(tick, note.start + 1)
            track.notes.push(note)
            open.delete(`${ch}:${pitch}`)
          }
        }
      } else if (kind === 0xc0) {
        if (pos + 1 > end) throw new MidiError('A program change is truncated.')
        track.program = bytes[pos]
        channel = ch
        pos += 1
      } else {
        // Two-data-byte events (0xA0, 0xB0, 0xE0) and one-data-byte (0xD0): skip.
        pos += kind === 0xd0 ? 1 : 2
        if (pos > end) throw new MidiError('An event runs past the end of its track.')
        channel = ch
      }
    }
    // Notes left open at the end of the track are closed where the track ends.
    for (const note of open.values()) {
      note.end = Math.max(tick, note.start + 1)
      track.notes.push(note)
    }
    track.notes.sort((a, b) => a.start - b.start || a.pitch - b.pitch)
    if (channel >= 0) track.channel = channel
    tracks.push(track)
    pos = end
  }

  const bpm = tempos.length ? Math.max(MIN_BPM, Math.min(MAX_BPM, tempos[0])) : 120
  if (tempos.length > 1 && tempos.some((one) => one !== tempos[0])) {
    warnings.push(`The file has ${tempos.length} tempo changes; the first (${bpm} BPM) was used for the whole song.`)
  }
  if (!tempos.length) warnings.push('The file has no tempo event; 120 BPM was used.')
  return { format, division, bpm, warnings, tracks }
}

/** What the picker shows when a file has more tracks than a song can hold. */
export function midiTrackInfos(file: MidiFile): MidiTrackInfo[] {
  return file.tracks.map((track, index) => ({
    index,
    name: track.name,
    channel: track.channel,
    drum: track.notes.length > 0 && track.notes.every((note) => note.channel === 9),
    notes: track.notes.length
  }))
}

// ------------------------------- writing -------------------------------------

interface MidiEvent {
  tick: number
  /** Meta and program first, then note offs, then note ons, at the same tick. */
  order: number
  bytes: number[]
}

function pushMeta(events: MidiEvent[], tick: number, type: number, data: number[]): void {
  events.push({ tick, order: 0, bytes: [0xff, type, data.length, ...data] })
}

function timeSignatureBytes(signature: SignatureId): number[] {
  const [beats, unit] = signature.split('/').map(Number)
  return [beats, Math.round(Math.log2(unit)), 24, 8]
}

function programOf(track: Track): number {
  // A voice of a bank names the closest GM program; a bare wave falls back to
  // its own.
  return (track.voice && VOICE_PROGRAM[track.voice]) || GM_PROGRAM[track.instrument] || 0
}

function barTicks(track: Track): number {
  const [beats, unit] = track.signature.split('/').map(Number)
  return Math.round((beats * MIDI_PPQ * 4) / unit)
}

/** The number of ticks a track is written for: its patterns play once, in
 *  order, exactly as the game loops each lane on its own. */
function trackTicks(track: Track): number {
  const oneBar = barTicks(track)
  let total = 0
  for (const pattern of track.patterns) total += pattern.bars * oneBar
  return Math.max(1, total)
}

/** Writes a song as a standard MIDI file, format 1: a tempo track, then one
 *  track per song track, each playing its patterns once in play order (the
 *  game loops every lane independently, so no cross-track repetition).
 *  Silent tracks write no notes. */
export function songToMidi(song: Song): Uint8Array {
  const total = Math.max(...song.tracks.map(trackTicks))
  const tracks: number[][] = []

  // Track 0: the tempo, and nothing else.
  const tempo: MidiEvent[] = []
  pushMeta(tempo, 0, 0x51, [
    Math.floor(60000000 / song.bpm) >> 16 & 0xff,
    Math.floor(60000000 / song.bpm) >> 8 & 0xff,
    Math.floor(60000000 / song.bpm) & 0xff
  ])
  tempo.push({ tick: total, order: 9, bytes: [0xff, 0x2f, 0x00] })
  tracks.push(writeTrack(tempo))

  song.tracks.forEach((track, index) => {
    const channel = track.role === 'rhythm' ? 9 : index
    const events: MidiEvent[] = []
    const name = `${track.role} ${index + 1}`
    const nameBytes: number[] = []
    for (let i = 0; i < name.length; i++) nameBytes.push(name.charCodeAt(i) & 0x7f)
    pushMeta(events, 0, 0x03, nameBytes)
    pushMeta(events, 0, 0x58, timeSignatureBytes(track.signature))
    if (track.role !== 'rhythm') {
      events.push({ tick: 0, order: 0, bytes: [0xc0 | channel, programOf(track)] })
    }
    const length = trackTicks(track)
    if (track.role !== 'silent' && track.volume > 0) {
      const velocity = Math.max(1, Math.min(127, Math.round((track.volume / MAX_VOLUME) * 127)))
      const oneBar = barTicks(track)
      let cursor = 0
      for (const pattern of track.patterns) {
        const patternTicks = pattern.bars * oneBar
        for (const note of pattern.notes) {
          const at = cursor + note.row * TICKS_PER_ROW
          if (at >= length) continue
          const off = Math.min(length, at + Math.max(1, note.length) * TICKS_PER_ROW)
          if (track.role === 'rhythm') {
            const key = GM_DRUM[note.drum ?? 'kick']
            events.push({ tick: at, order: 2, bytes: [0x90 | channel, key, velocity] })
            events.push({ tick: off, order: 1, bytes: [0x80 | channel, key, 0] })
          } else {
            const pitch = Math.max(0, Math.min(127, Math.round(note.pitch)))
            events.push({ tick: at, order: 2, bytes: [0x90 | channel, pitch, velocity] })
            events.push({ tick: off, order: 1, bytes: [0x80 | channel, pitch, 0] })
          }
        }
        cursor += patternTicks
      }
    }
    events.push({ tick: length, order: 9, bytes: [0xff, 0x2f, 0x00] })
    tracks.push(writeTrack(events))
  })

  const out: number[] = []
  pushAscii(out, 'MThd')
  push32(out, 6)
  push16(out, 1)
  push16(out, tracks.length)
  push16(out, MIDI_PPQ)
  for (const track of tracks) {
    pushAscii(out, 'MTrk')
    push32(out, track.length)
    for (const byte of track) out.push(byte)
  }
  return new Uint8Array(out)
}

function writeTrack(events: MidiEvent[]): number[] {
  const sorted = [...events].sort((a, b) => a.tick - b.tick || a.order - b.order)
  const out: number[] = []
  let last = 0
  for (const event of sorted) {
    writeVarlen(out, Math.max(0, event.tick - last))
    last = event.tick
    for (const byte of event.bytes) out.push(byte)
  }
  return out
}

function pushAscii(out: number[], text: string): void {
  for (let i = 0; i < text.length; i++) out.push(text.charCodeAt(i))
}

function push16(out: number[], value: number): void {
  out.push((value >> 8) & 0xff, value & 0xff)
}

function push32(out: number[], value: number): void {
  out.push((value >> 24) & 0xff, (value >> 16) & 0xff, (value >> 8) & 0xff, value & 0xff)
}

// ------------------------------- importing -----------------------------------

export interface MidiImport {
  song: Song
  warnings: string[]
}

/**
 * Turns the chosen tracks of a parsed MIDI file into a song. Monophonic melody
 * tracks keep the highest note of an overlap; every note is quantised to the
 * row grid and a too-short one still holds one row; a track longer than four
 * patterns of eight bars is truncated, with a warning, not an error.
 */
export function midiToSong(file: MidiFile, chosen: number[]): MidiImport {
  const warnings: string[] = [...file.warnings]
  const picks = chosen.slice(0, MAX_TRACKS)
  while (picks.length < MIN_TRACKS) picks.push(-1)

  const song = emptySong('m1', 'Imported song')
  song.bpm = file.bpm
  song.tracks = []
  const ticksPerRow = file.division / 4

  picks.forEach((index, slot) => {
    const parsed = index >= 0 ? file.tracks[index] : null
    const track = emptyTrack('melody', 12)
    song.tracks[slot] = track
    if (!parsed) {
      track.role = 'silent'
      return
    }
    // The metre: this track's own time signature when the file has one we draw,
    // otherwise 4/4 (a warning for the unsupported ones is already in the file).
    if (parsed.signature) track.signature = parsed.signature
    const bar = rowsPerBar(track.signature)
    const patternRows = MAX_BARS * bar

    // Monophony first (melody only), then quantise every note to the row grid:
    // nothing is lost, and a too-short note still holds one row.
    //
    // What makes a drum is the channel of the note, not the channel the track
    // happened to end on: a format 0 file keeps every instrument of the file in
    // one track, and reading the whole track as drums turned a melody into hats.
    const drumNotes = parsed.notes.filter((note) => note.channel === 9)
    const melodyNotes = parsed.notes.filter((note) => note.channel !== 9)
    const onlyDrums = drumNotes.length > 0 && melodyNotes.length === 0
    let source = melodyNotes
    if (!onlyDrums) {
      const kept = monophonic(melodyNotes)
      source = kept.notes
      warnings.push(...kept.warnings)
      if (drumNotes.length > 0) {
        warnings.push(
          `${drumNotes.length} percussion notes share a track with the melodies: pick the track of the drums on its own to keep them.`
        )
      }
    }
    const pairs = (onlyDrums ? drumNotes : source).map((note) => ({ note, drum: onlyDrums }))
    let moved = 0
    let unknownDrums = 0
    const quantised: Note[] = []
    for (const { note, drum: isDrum } of pairs) {
      const row = Math.round(note.start / ticksPerRow)
      const length = Math.max(1, Math.round((note.end - note.start) / ticksPerRow))
      if (row !== note.start / ticksPerRow || length !== (note.end - note.start) / ticksPerRow) moved++
      if (isDrum) {
        const drum = GM_DRUM_BY_KEY[note.pitch]
        if (!drum) unknownDrums++
        // A key with no equivalent becomes a closed hat, the nearest noise voice.
        quantised.push({ row, length, pitch: note.pitch, drum: drum ?? 'hat' })
      } else {
        quantised.push({
          row,
          length,
          pitch: Math.max(36, Math.min(107, Math.round(note.pitch))),
          drum: null
        })
      }
    }
    if (moved) warnings.push(`${moved} notes were moved to the grid of sixteenth rows.`)
    if (unknownDrums) {
      warnings.push(`${unknownDrums} percussion notes had no equivalent drum and became closed hats.`)
    }

    if (onlyDrums) {
      track.role = 'rhythm'
      track.instrument = 'noise'
    } else {
      track.role = 'melody'
      track.instrument = (parsed.program !== null && INSTRUMENT_BY_PROGRAM[parsed.program]) || 'pulse'
    }
    track.volume = velocityToVolume(onlyDrums ? drumNotes : source)

    // Split into patterns of at most eight bars; more than four patterns truncates.
    let truncated = 0
    const byPattern: Note[][] = [[], [], [], []]
    for (const note of quantised) {
      const patternIndex = Math.floor(note.row / patternRows)
      if (patternIndex >= MAX_PATTERNS) {
        truncated++
        continue
      }
      byPattern[patternIndex].push({ ...note, row: note.row % patternRows })
    }
    if (truncated) {
      warnings.push(`${truncated} notes past four patterns of eight bars were cut, so the song fits the maker.`)
    }
    const patterns: Pattern[] = []
    for (let p = 0; p < MAX_PATTERNS; p++) {
      const inPattern = byPattern[p]
      if (!inPattern.length) break
      const rowsUsed = inPattern.reduce((max, note) => Math.max(max, note.row + note.length), 0)
      const bars = Math.max(1, Math.min(MAX_BARS, Math.ceil(rowsUsed / bar)))
      patterns.push({ id: `p${p + 1}`, bars, notes: inPattern })
    }
    if (!patterns.length) patterns.push({ id: 'p1', bars: 1, notes: [] })
    track.patterns = patterns
  })

  return { song, warnings }
}

/** Melody tracks are monophonic: of two overlapping notes the higher one is
 *  kept, and the dropped ones are counted in a warning. */
function monophonic(notes: MidiNote[]): { notes: MidiNote[]; warnings: string[] } {
  const sorted = [...notes].sort((a, b) => a.start - b.start || b.pitch - a.pitch)
  const kept: MidiNote[] = []
  let dropped = 0
  for (const note of sorted) {
    const previous = kept[kept.length - 1]
    if (previous && note.start < previous.end) {
      // Overlap: the higher pitch wins, the lower note is dropped whole.
      if (note.pitch > previous.pitch) {
        kept.pop()
        kept.push(note)
      }
      dropped++
      continue
    }
    kept.push(note)
  }
  const warnings = dropped ? [`${dropped} notes overlapped another and the lower ones were dropped: a melody lane holds one note at a time.`] : []
  return { notes: kept, warnings }
}

function velocityToVolume(notes: MidiNote[]): number {
  if (!notes.length) return 12
  const average = notes.reduce((total, note) => total + note.velocity, 0) / notes.length
  return Math.max(1, Math.min(MAX_VOLUME, Math.round((average / 127) * MAX_VOLUME)))
}
