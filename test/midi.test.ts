// Standard MIDI File in and out: the roundtrip export→import keeps notes,
// tempo, metres and drums; import reduces melody to monophony, quantises to
// the row grid, truncates past four patterns, and never crashes on a bad file.

import { describe, expect, it } from 'vitest'

import { emptySong, type Song } from '../src/shared/music'
import {
  GM_DRUM,
  MIDI_PPQ,
  MidiError,
  TICKS_PER_ROW,
  midiToSong,
  midiTrackInfos,
  parseMidi,
  songToMidi
} from '../src/shared/midi'

// --------------------------- a tiny MIDI builder for tests --------------------

function vlq(value: number): number[] {
  let buffer = value & 0x7f
  let v = value
  while ((v >>= 7) > 0) {
    buffer = (buffer << 8) | ((v & 0x7f) | 0x80)
  }
  const out: number[] = []
  for (;;) {
    out.push(buffer & 0xff)
    if (buffer & 0x80) buffer >>= 8
    else break
  }
  return out
}

/** One MTrk chunk from [delta, eventBytes] pairs. */
function trackChunk(events: Array<[number, number[]]>): number[] {
  const out: number[] = []
  for (const [delta, bytes] of events) out.push(...vlq(delta), ...bytes)
  out.push(0, 0xff, 0x2f, 0)
  return out
}

function buildMidi(division: number, tracks: number[][]): Uint8Array {
  const out: number[] = []
  const ascii = (text: string) => {
    for (let i = 0; i < text.length; i++) out.push(text.charCodeAt(i))
  }
  ascii('MThd')
  out.push(0, 0, 0, 6, 0, 1, 0, tracks.length, (division >> 8) & 0xff, division & 0xff)
  for (const track of tracks) {
    ascii('MTrk')
    out.push((track.length >> 24) & 0xff, (track.length >> 16) & 0xff, (track.length >> 8) & 0xff, track.length & 0xff, ...track)
  }
  return new Uint8Array(out)
}

const tempoEvent = (bpm: number): [number, number[]] => [
  0,
  [0xff, 0x51, 0x03, Math.floor(60000000 / bpm) >> 16 & 0xff, Math.floor(60000000 / bpm) >> 8 & 0xff, Math.floor(60000000 / bpm) & 0xff]
]
const timeSig = (beats: number, unitPow: number): [number, number[]] => [0, [0xff, 0x58, 0x04, beats, unitPow, 24, 8]]
const noteOn = (ch: number, pitch: number, vel = 100): number[] => [0x90 | ch, pitch, vel]
const noteOff = (ch: number, pitch: number): number[] => [0x80 | ch, pitch, 0]

function songWith(): Song {
  const song = emptySong('m1', 'Test')
  song.bpm = 120
  const melody = song.tracks[0]
  melody.patterns[0].bars = 2
  melody.patterns[0].notes = [
    { row: 0, length: 4, pitch: 60, drum: null },
    { row: 8, length: 8, pitch: 64, drum: null }
  ]
  song.tracks[1].signature = '3/4'
  const drums = song.tracks[3]
  drums.role = 'rhythm'
  drums.patterns[0].bars = 2
  drums.patterns[0].notes = [
    { row: 0, length: 1, pitch: 0, drum: 'kick' },
    { row: 4, length: 1, pitch: 0, drum: 'snare' },
    { row: 8, length: 2, pitch: 0, drum: 'crash' }
  ]
  return song
}

describe('export then import: the roundtrip', () => {
  it('keeps notes, tempo, metres and drums', () => {
    const song = songWith()
    const bytes = songToMidi(song)
    const file = parseMidi(bytes)
    expect(file.format).toBe(1)
    expect(file.division).toBe(MIDI_PPQ)
    expect(file.bpm).toBe(120)
    // A tempo track plus one per song track.
    expect(file.tracks).toHaveLength(5)

    const { song: back, warnings } = midiToSong(file, [1, 2, 3, 4])
    expect(back.bpm).toBe(120)
    expect(back.tracks[0].patterns.flatMap((p) => p.notes).map((n) => [n.row, n.length, n.pitch])).toEqual([
      [0, 4, 60],
      [8, 8, 64]
    ])
    expect(back.tracks[1].signature).toBe('3/4')
    const drums = back.tracks[3]
    expect(drums.role).toBe('rhythm')
    expect(drums.patterns.flatMap((p) => p.notes).map((n) => n.drum).sort()).toEqual(['crash', 'kick', 'snare'])
    expect(warnings.filter((w) => /tempo/i.test(w))).toEqual([])
  })

  it('writes drums on channel 10 with the GM keys', () => {
    const bytes = songToMidi(songWith())
    const file = parseMidi(bytes)
    const drumTrack = file.tracks[4]
    expect(drumTrack.channel).toBe(9)
    expect(drumTrack.notes.map((n) => n.pitch).sort((a, b) => a - b)).toEqual([GM_DRUM.kick, GM_DRUM.snare, GM_DRUM.crash].sort((a, b) => a - b))
  })

  it('writes a silent track with no notes', () => {
    const song = songWith()
    song.tracks[2].role = 'silent'
    const file = parseMidi(songToMidi(song))
    expect(file.tracks[3].notes).toHaveLength(0)
  })
})

describe('import', () => {
  it('keeps the highest note of an overlap and says how many were dropped', () => {
    const track = trackChunk([
      tempoEvent(100),
      [0, noteOn(0, 60)],
      [TICKS_PER_ROW, noteOn(0, 67)], // overlaps the 60
      [TICKS_PER_ROW * 3, noteOff(0, 60)],
      [TICKS_PER_ROW, noteOff(0, 67)]
    ])
    const file = parseMidi(buildMidi(MIDI_PPQ, [track]))
    const { song, warnings } = midiToSong(file, [0])
    const notes = song.tracks[0].patterns.flatMap((p) => p.notes)
    expect(notes.map((n) => n.pitch)).toEqual([67])
    expect(warnings.some((w) => /dropped/.test(w))).toBe(true)
  })

  it('quantises to the row grid and a short note still holds one row', () => {
    const track = trackChunk([
      tempoEvent(120),
      [0, noteOn(0, 60)],
      [10, noteOff(0, 60)] // 10 ticks: not a whole row
    ])
    const file = parseMidi(buildMidi(MIDI_PPQ, [track]))
    const { song, warnings } = midiToSong(file, [0])
    const notes = song.tracks[0].patterns.flatMap((p) => p.notes)
    expect(notes).toHaveLength(1)
    expect(notes[0].row).toBe(0)
    expect(notes[0].length).toBe(1)
    expect(warnings.some((w) => /moved/.test(w))).toBe(true)
  })

  it('uses the first tempo and warns when there are more', () => {
    const track = trackChunk([tempoEvent(90), [0, noteOn(0, 60)], [480, noteOff(0, 60)]])
    const track2 = trackChunk([tempoEvent(140)])
    const file = parseMidi(buildMidi(MIDI_PPQ, [track, track2]))
    expect(file.bpm).toBe(90)
    expect(file.warnings.some((w) => /tempo/i.test(w))).toBe(true)
  })

  it('respects a supported time signature, and falls back to 4/4 with a warning', () => {
    const withSig = trackChunk([timeSig(3, 2), tempoEvent(120), [0, noteOn(0, 60)], [TICKS_PER_ROW * 12, noteOff(0, 60)]])
    const file = parseMidi(buildMidi(MIDI_PPQ, [withSig]))
    expect(midiToSong(file, [0]).song.tracks[0].signature).toBe('3/4')

    const odd = trackChunk([timeSig(7, 3), tempoEvent(120), [0, noteOn(0, 60)], [100, noteOff(0, 60)]])
    const file2 = parseMidi(buildMidi(MIDI_PPQ, [odd]))
    const { song, warnings } = midiToSong(file2, [0])
    expect(song.tracks[0].signature).toBe('4/4')
    expect(warnings.some((w) => /metre|7\/8/.test(w))).toBe(true)
  })

  it('offers a choice when the file has more tracks than a song can hold', () => {
    const tracks = Array.from({ length: 10 }, (_, i) =>
      trackChunk([tempoEvent(120), [0, noteOn(i % 9, 60 + i)], [100, noteOff(i % 9, 60 + i)]])
    )
    const file = parseMidi(buildMidi(MIDI_PPQ, tracks))
    const infos = midiTrackInfos(file)
    expect(infos).toHaveLength(10)
    // Eight is the ceiling: the first eight chosen tracks become the song.
    const { song } = midiToSong(file, [0, 1, 2, 3, 4, 5, 6, 7, 8, 9])
    expect(song.tracks).toHaveLength(8)
    expect(song.tracks[0].patterns.flatMap((p) => p.notes)).toHaveLength(1)
    // Fewer than the minimum are padded with silent tracks.
    const { song: short } = midiToSong(file, [0])
    expect(short.tracks).toHaveLength(2)
    expect(short.tracks[1].role).toBe('silent')
  })

  it('truncates past four patterns of eight bars, with a warning', () => {
    // One note very far away: row 600 is past 4 patterns of 8 bars (512 rows in 4/4).
    // Deltas are relative, so the early note comes first.
    const track = trackChunk([
      tempoEvent(120),
      [0, noteOn(0, 60)],
      [TICKS_PER_ROW, noteOff(0, 60)],
      [600 * TICKS_PER_ROW - TICKS_PER_ROW, noteOn(0, 62)],
      [TICKS_PER_ROW, noteOff(0, 62)]
    ])
    const file = parseMidi(buildMidi(MIDI_PPQ, [track]))
    const { song, warnings } = midiToSong(file, [0])
    const notes = song.tracks[0].patterns.flatMap((p) => p.notes)
    expect(notes.map((n) => n.pitch)).toEqual([60])
    expect(warnings.some((w) => /cut/.test(w))).toBe(true)
  })

  it('maps an unknown percussion key to a closed hat, with a warning', () => {
    const track = trackChunk([
      tempoEvent(120),
      [0, noteOn(9, 36)], // kick
      [0, noteOn(9, 81)], // unknown
      [TICKS_PER_ROW, noteOff(9, 36)],
      [TICKS_PER_ROW, noteOff(9, 81)]
    ])
    const file = parseMidi(buildMidi(MIDI_PPQ, [track]))
    const { song, warnings } = midiToSong(file, [0])
    const drums = song.tracks[0].patterns.flatMap((p) => p.notes).map((n) => n.drum)
    expect(drums.sort()).toEqual(['hat', 'kick'])
    expect(song.tracks[0].role).toBe('rhythm')
    expect(warnings.some((w) => /closed hats/.test(w))).toBe(true)
  })
})

describe('a format 0 file, which keeps every channel in one track', () => {
  it('reads a drum from the channel of the note, not from the last channel seen', () => {
    // The melody is on channel 1 and the kick on channel 10, in the same track: the
    // whole track used to be read as drums (or as a melody) from one number.
    const track = trackChunk([
      tempoEvent(120),
      [0, noteOn(0, 72)],
      [96, noteOff(0, 72)],
      [0, noteOn(9, 36)],
      [24, noteOff(9, 36)]
    ])
    const file = parseMidi(buildMidi(MIDI_PPQ, [track]))
    const { song, warnings } = midiToSong(file, [0])

    expect(song.tracks[0].role).toBe('melody')
    const notes = song.tracks[0].patterns.flatMap((p) => p.notes)
    expect(notes.map((note) => note.drum)).toEqual([null])
    expect(notes[0].pitch).toBe(72)
    // The drums of the same track are not silently turned into a low melody: the
    // import says where they went.
    expect(warnings.some((one) => /percussion notes share a track/.test(one))).toBe(true)
  })

  it('still makes a rhythm track out of a track that holds drums alone', () => {
    const track = trackChunk([
      tempoEvent(120),
      [0, noteOn(9, 36)],
      [TICKS_PER_ROW, noteOff(9, 36)],
      [0, noteOn(9, 38)],
      [TICKS_PER_ROW, noteOff(9, 38)]
    ])
    const file = parseMidi(buildMidi(MIDI_PPQ, [track]))
    const { song } = midiToSong(file, [0])
    expect(song.tracks[0].role).toBe('rhythm')
    const drums = song.tracks[0].patterns.flatMap((p) => p.notes).map((note) => note.drum)
    expect(drums).toEqual(['kick', 'snare'])
  })
})

describe('a bad file', () => {
  it('is refused with a readable error, and nothing is parsed', () => {
    expect(() => parseMidi(new Uint8Array([1, 2, 3]))).toThrow(MidiError)
    expect(() => parseMidi(new TextEncoder().encode('hello, this is not midi at all'))).toThrow(/not a MIDI file/)
    expect(() => parseMidi(new TextEncoder().encode('MThd\x00\x00\x00\x06\x00\x01\x00\x02\x00\x60\x00\x00'))).toThrow(MidiError)
    // A header promising two tracks but holding none.
    const header = buildMidi(MIDI_PPQ, [])
    header[10] = 0
    header[11] = 2
    expect(() => parseMidi(header)).toThrow(/truncated|missing/i)
  })
})
