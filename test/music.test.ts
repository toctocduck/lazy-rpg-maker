// The music of a world: four tracks that keep their own time, the notes that go
// into them, and what comes out the other end.

import { describe, expect, it } from 'vitest'

import { createState, startScene, startWorld } from '../src/shared/game'
import { normalizeProject } from '../src/shared/doc'
import { createStarterProject } from '../src/shared/starter-world'
import {
  DRUMS,
  MAX_BARS,
  MAX_PATTERNS,
  MAX_SONGS,
  SCALES,
  SIGNATURES,
  clipOf,
  cloneSong,
  drumAt,
  emptySong,
  emptyTrack,
  fitNotes,
  inScale,
  nextPatternId,
  nextSongId,
  noteAt,
  noteCount,
  noteOn,
  normalizeMusic,
  normalizeSong,
  pasteInto,
  patternEvents,
  patternRows,
  pitchFrequency,
  pitchName,
  placeNote,
  rowSeconds,
  rowsPerBar,
  scaleNotes,
  scaleName,
  snapToScale,
  songSeconds,
  sortNotes,
  stretchedLength,
  trackRows,
  trackSeconds,
  autoPan,
  panOfTrack,
  normalizeTrack
} from '../src/shared/music'
import { gainOf, schedulePattern, scheduleTrack, wavBytes } from '../src/shared/sound'

/** A melody track of a song at 120, so a row is an eighth of a second. */
function tune(bars = 2): ReturnType<typeof emptySong> {
  const song = emptySong('m1', 'One')
  song.bpm = 120
  song.tracks[0].patterns[0].bars = bars
  return song
}

describe('the notes of a track', () => {
  it('writes a note, and takes it away when it is asked twice', () => {
    const song = tune()
    const track = song.tracks[0]
    const rows = patternRows(track, track.patterns[0])
    expect(placeNote(track.patterns[0], { row: 4, pitch: 60, length: 2 }, rows)).toBe(true)
    expect(track.patterns[0].notes).toEqual([{ row: 4, pitch: 60, length: 2, drum: null }])
    placeNote(track.patterns[0], { row: 4, pitch: 60, length: 2 }, rows)
    expect(track.patterns[0].notes).toEqual([])
  })

  it('keeps a melody to one note at a time', () => {
    const song = tune()
    const track = song.tracks[0]
    const pattern = track.patterns[0]
    const rows = patternRows(track, pattern)
    placeNote(pattern, { row: 4, pitch: 60, length: 4 }, rows)
    // A note inside the old one cuts it: the older note keeps the rows before
    // the new one and loses the rest, because no instrument plays two notes.
    placeNote(pattern, { row: 6, pitch: 64, length: 4 }, rows)
    expect(pattern.notes.map((note) => [note.row, note.length])).toEqual([
      [4, 2],
      [6, 4]
    ])
    // A note that starts later leaves the beginning of the first one alone.
    const other = tune().tracks[0].patterns[0]
    placeNote(other, { row: 0, pitch: 60, length: 8 }, 32)
    placeNote(other, { row: 4, pitch: 62, length: 4 }, 32)
    expect(other.notes.map((note) => [note.row, note.length])).toEqual([
      [0, 4],
      [4, 4]
    ])
  })

  it('lets the drums of one row sound together, and only the same drum twice', () => {
    const track = emptyTrack('rhythm')
    const pattern = track.patterns[0]
    placeNote(pattern, { row: 0, drum: 'kick' }, 32)
    placeNote(pattern, { row: 0, drum: 'hat' }, 32)
    expect(pattern.notes).toHaveLength(2)
    // The same drum on the same row is the note that was already there.
    placeNote(pattern, { row: 0, drum: 'kick' }, 32)
    expect(pattern.notes.map((note) => note.drum)).toEqual(['hat'])
  })

  it('never writes a note past the end of the pattern', () => {
    const song = tune()
    const track = song.tracks[0]
    const pattern = track.patterns[0]
    placeNote(pattern, { row: 99, pitch: 60, length: 40 }, 32)
    expect(pattern.notes).toHaveLength(1)
    expect(pattern.notes[0].row).toBe(31)
    expect(pattern.notes[0].length).toBe(1)
  })

  it('cuts the notes that no longer fit when a pattern is made shorter', () => {
    const notes = [
      { row: 0, pitch: 60, length: 16, drum: null },
      { row: 20, pitch: 62, length: 8, drum: null },
      { row: 31, pitch: 64, length: 4, drum: null }
    ]
    expect(fitNotes(notes, 24).map((note) => [note.row, note.length])).toEqual([
      [0, 16],
      [20, 4]
    ])
    // Growing a pattern keeps everything: nothing is thrown away for no reason.
    expect(fitNotes(notes, 64)).toHaveLength(3)
  })

  it('sorts what is on a track and reads it back', () => {
    const sorted = sortNotes([
      { row: 8, pitch: 64, length: 1, drum: null },
      { row: 0, pitch: 60, length: 1, drum: null }
    ])
    expect(sorted.map((note) => note.row)).toEqual([0, 8])
    const pattern = { id: 'p1', bars: 2, notes: sorted }
    expect(noteAt(pattern, 8, 64)).not.toBeNull()
    expect(noteAt(pattern, 8, 65)).toBeNull()
    expect(noteOn(pattern, 0)).toEqual({ row: 0, pitch: 60, length: 1, drum: null })
    const drums = emptyTrack('rhythm').patterns[0]
    placeNote(drums, { row: 4, drum: 'snare' }, 32)
    expect(drumAt(drums, 4, 'snare')).not.toBeNull()
    expect(drumAt(drums, 4, 'kick')).toBeNull()
  })

  it('stretches a note to the pointer, and no further', () => {
    const note = { row: 4, pitch: 60, length: 1, drum: null }
    expect(stretchedLength(note, 10, 32)).toBe(6)
    expect(stretchedLength(note, 2, 32)).toBe(1)
    expect(stretchedLength(note, 99, 12)).toBe(8)
  })
})

describe('copying a pattern into another channel', () => {
  it('takes the notes and the length in rows, not in bars', () => {
    const song = tune(2)
    const track = song.tracks[0]
    const pattern = track.patterns[0]
    placeNote(pattern, { row: 4, pitch: 60, length: 2 }, patternRows(track, pattern))
    const clip = clipOf(track, pattern)
    expect(clip.rows).toBe(patternRows(track, pattern))
    expect(clip.notes).toHaveLength(1)
    // A copy, not a hand on the notes it came from.
    clip.notes[0].pitch = 72
    expect(pattern.notes[0].pitch).toBe(60)
  })

  it('writes into another channel, keeping every note where it was in time', () => {
    const song = tune(2)
    const source = song.tracks[0]
    placeNote(source.patterns[0], { row: 6, pitch: 64, length: 3 }, patternRows(source, source.patterns[0]))
    const clip = clipOf(source, source.patterns[0])
    const target = song.tracks[1]
    const there = target.patterns[0]
    pasteInto(target, there, clip)
    expect(there.notes).toEqual([{ row: 6, pitch: 64, length: 3, drum: null }])
    // Two bars of four four are two bars of four four.
    expect(there.bars).toBe(2)
  })

  it('rounds the bars up when the metre of the target is shorter', () => {
    const song = tune(2)
    const source = song.tracks[0]
    const clip = clipOf(source, source.patterns[0])
    const target = song.tracks[1]
    // A bar of three four is twelve rows, so two bars of four four need three.
    target.signature = '3/4'
    const there = target.patterns[0]
    pasteInto(target, there, clip)
    expect(rowsPerBar('3/4')).toBe(12)
    expect(there.bars).toBe(Math.ceil(clip.rows / 12))
  })

  it('cuts what does not fit the longest pattern the app allows', () => {
    const song = tune(MAX_BARS)
    const source = song.tracks[0]
    const rows = patternRows(source, source.patterns[0])
    placeNote(source.patterns[0], { row: rows - 1, pitch: 60, length: 1 }, rows)
    const clip = clipOf(source, source.patterns[0])
    const target = song.tracks[1]
    target.signature = '12/8'
    const there = target.patterns[0]
    pasteInto(target, there, clip)
    expect(there.bars).toBeLessThanOrEqual(MAX_BARS)
    // Nothing sits past the end of the pattern it landed in.
    const end = patternRows(target, there)
    for (const note of there.notes) expect(note.row + note.length).toBeLessThanOrEqual(end)
  })
})

describe('the time of a song', () => {
  it('counts a row as a sixteenth, and a bar as the metre of its track', () => {
    expect(rowsPerBar('4/4')).toBe(16)
    expect(rowsPerBar('2/4')).toBe(8)
    expect(rowsPerBar('3/4')).toBe(12)
    expect(rowsPerBar('5/4')).toBe(20)
    expect(rowsPerBar('6/8')).toBe(12)
    expect(rowsPerBar('3/8')).toBe(6)
    expect(rowsPerBar('12/8')).toBe(24)
  })

  it('gives every signature a sensible number of rows', () => {
    for (const signature of SIGNATURES) {
      const rows = rowsPerBar(signature)
      expect(rows).toBeGreaterThanOrEqual(4)
      expect(rows % 2).toBe(0)
    }
  })

  it('is a sixteenth of a beat at any speed', () => {
    const song = emptySong('m1', 'One')
    song.bpm = 120
    expect(rowSeconds(song)).toBeCloseTo(0.125, 6)
    song.bpm = 60
    expect(rowSeconds(song)).toBeCloseTo(0.25, 6)
  })

  it('mixes metres: a 3/4 track and a 4/4 track are not the same length', () => {
    const song = emptySong('m1', 'One')
    song.bpm = 120
    song.tracks[0].signature = '4/4'
    song.tracks[1].signature = '3/4'
    song.tracks[0].patterns[0].bars = 2
    song.tracks[1].patterns[0].bars = 2
    expect(trackRows(song.tracks[0])).toBe(32)
    expect(trackRows(song.tracks[1])).toBe(24)
    expect(trackSeconds(song, song.tracks[0])).toBeCloseTo(4, 6)
    expect(trackSeconds(song, song.tracks[1])).toBeCloseTo(3, 6)
    // The song is as long as the longest track: where the others come round
    // again is a matter of arithmetic, not of what a player hears.
    expect(songSeconds(song)).toBeCloseTo(4, 6)
  })

  it('adds the patterns of a track one after the other', () => {
    const song = emptySong('m1', 'One')
    song.bpm = 120
    const track = song.tracks[0]
    track.patterns = [
      { id: 'p1', bars: 1, notes: [] },
      { id: 'p2', bars: 2, notes: [] }
    ]
    expect(trackRows(track)).toBe(48)
    expect(trackSeconds(song, track)).toBeCloseTo(6, 6)
  })

  it('names a note and gives it a frequency', () => {
    expect(pitchName(60)).toBe('C4')
    expect(pitchName(69)).toBe('A4')
    expect(pitchName(61)).toBe('C#4')
    expect(pitchFrequency(69)).toBeCloseTo(440, 6)
    expect(pitchFrequency(81)).toBeCloseTo(880, 6)
  })
})

describe('the scales', () => {
  it('offers every scale it names', () => {
    for (const scale of SCALES) {
      expect(scaleName(scale).length).toBeGreaterThan(0)
      expect(scaleNotes(scale, 0).length).toBeGreaterThanOrEqual(5)
    }
    expect(scaleNotes('major', 0)).toEqual([0, 2, 4, 5, 7, 9, 11])
    expect(scaleNotes('minor', 9)).toEqual([9, 11, 0, 2, 4, 5, 7])
    expect(new Set(scaleNotes('chromatic', 0)).size).toBe(12)
  })

  it('knows which notes are inside, and takes a click to the nearest one', () => {
    expect(inScale(60, 'major', 0)).toBe(true)
    expect(inScale(61, 'major', 0)).toBe(false)
    // A tie goes up, which is the direction a singer takes.
    expect(snapToScale(61, 'major', 0)).toBe(62)
    expect(snapToScale(66, 'major', 0)).toBe(67)
    expect(snapToScale(60, 'major', 0)).toBe(60)
    // All twelve notes takes everything as it is.
    expect(snapToScale(61, 'chromatic', 0)).toBe(61)
  })

  it('keeps a transposed scale in its own key', () => {
    // D major holds the F sharp, and not the F.
    expect(inScale(66, 'major', 2)).toBe(true)
    expect(inScale(65, 'major', 2)).toBe(false)
  })
})

describe('reading a song out of a file', () => {
  it('comes back with the default four tracks when it has none', () => {
    const song = normalizeSong({ id: 'm1', name: 'One', tracks: [] }, 0)
    expect(song.tracks).toHaveLength(4)
    expect(song.tracks[3].role).toBe('melody')
    expect(song.tracks.map((track) => track.patterns.length)).toEqual([1, 1, 1, 1])
    expect(song.loop).toBe(true)
  })

  it('keeps two to eight tracks, pads below two and cuts above eight', () => {
    const six = normalizeSong({ tracks: [{}, {}, {}, {}, {}, {}] }, 0)
    expect(six.tracks).toHaveLength(6)
    const one = normalizeSong({ tracks: [{}] }, 0)
    expect(one.tracks).toHaveLength(2)
    const twelve = normalizeSong({ tracks: Array.from({ length: 12 }, () => ({})) }, 0)
    expect(twelve.tracks).toHaveLength(8)
  })

  it('turns a song of the first version into one pattern, and loses nothing', () => {
    const song = normalizeSong(
      {
        id: 'm1',
        name: 'Old',
        bpm: 120,
        rows: 32,
        tracks: [
          {
            volume: 10,
            duty: 50,
            notes: [
              { row: 0, pitch: 60, length: 4 },
              { row: 8, pitch: 64, length: 2 }
            ]
          }
        ]
      },
      0
    )
    const track = song.tracks[0]
    expect(track.patterns).toHaveLength(1)
    expect(track.patterns[0].bars).toBe(2)
    expect(track.patterns[0].notes).toEqual([
      { row: 0, pitch: 60, length: 4, drum: null },
      { row: 8, pitch: 64, length: 2, drum: null }
    ])
    expect(track.role).toBe('melody')
  })

  it('reads a song that already had drums as a rhythm track', () => {
    const song = normalizeSong(
      {
        id: 'm1',
        name: 'Old',
        rows: 16,
        tracks: [{ notes: [{ row: 0, pitch: 60, length: 1, drum: 'snare' }] }]
      },
      0
    )
    expect(song.tracks[0].role).toBe('rhythm')
    expect(song.tracks[0].patterns[0].notes[0].drum).toBe('snare')
  })

  it('keeps the settings it knows and puts the rest back on its feet', () => {
    const song = normalizeSong(
      {
        id: 'm1',
        name: 'Odd',
        bpm: 900,
        colour: 'crush',
        media: 'nonsense',
        loop: false,
        tracks: [
          {
            role: 'rhythm',
            signature: '7/4',
            tone: 'thin',
            motion: 'chorus',
            echo: 'much',
            patterns: [{ id: 'p1', bars: 99, notes: [] }]
          }
        ]
      },
      0
    )
    expect(song.bpm).toBe(300)
    expect(song.colour).toBe('crush')
    expect(song.media).toBe('off')
    expect(song.loop).toBe(false)
    expect(song.tracks[0].signature).toBe('7/4')
    expect(song.tracks[0].tone).toBe('thin')
    expect(song.tracks[0].motion).toBe('chorus')
    expect(song.tracks[0].echo).toBe('much')
    expect(song.tracks[0].patterns[0].bars).toBe(MAX_BARS)
  })

  it('refuses rubbish instead of throwing it at the drawing', () => {
    expect(normalizeMusic(null)).toEqual({ enabled: false, songs: [], defaultSongId: null })
    expect(normalizeMusic({ songs: ['a', 3, null] }).songs).toEqual([])
    const music = normalizeMusic({ songs: [{}, {}] })
    expect(music.songs).toHaveLength(2)
    expect(music.songs[0].name).toBe('Song 1')
    expect(music.songs[1].id).toBe('m2')
  })

  it('keeps a default song that exists, and hands out free ids', () => {
    const music = normalizeMusic({
      enabled: true,
      songs: [{ id: 'm1' }, { id: 'm2' }],
      defaultSongId: 'gone'
    })
    expect(music.defaultSongId).toBeNull()
    expect(nextSongId(music)).toBe('m3')
    expect(nextPatternId(music.songs[0].tracks[0])).toBe('p2')
  })

  it('keeps no more songs than it can show', () => {
    const many = Array.from({ length: MAX_SONGS + 3 }, (_, index) => ({ id: `m${index + 1}` }))
    expect(normalizeMusic({ songs: many }).songs).toHaveLength(MAX_SONGS)
    const track = emptyTrack('melody')
    track.patterns = Array.from({ length: MAX_PATTERNS + 2 }, (_, index) => ({
      id: `p${index + 1}`,
      bars: 1,
      notes: []
    }))
    expect(normalizeSong({ songs: [], tracks: [track] }, 0).tracks[0].patterns).toHaveLength(
      MAX_PATTERNS
    )
  })

  it('copies a song without sharing its notes', () => {
    const song = tune()
    placeNote(song.tracks[0].patterns[0], { row: 0, pitch: 60, length: 1 }, 32)
    const copy = cloneSong(song)
    copy.tracks[0].patterns[0].notes[0].pitch = 72
    expect(song.tracks[0].patterns[0].notes[0].pitch).toBe(60)
    expect(copy.tracks[0].patterns[0].notes).toHaveLength(1)
  })
})

describe('the example village', () => {
  it('comes with no song at all', () => {
    const project = createStarterProject()
    expect(project.music.songs).toEqual([])
    expect(project.music.defaultSongId).toBe(null)
    expect(project.music.enabled).toBe(false)
    expect(project.scenes.every((scene) => !scene.song)).toBe(true)
  })

  it('gives a new song four empty tracks, one of them the drums', () => {
    const song = emptySong('m1', 'One')
    expect(song.tracks).toHaveLength(4)
    expect(song.tracks[3].role).toBe('rhythm')
    expect(noteCount(song)).toBe(0)
  })
})

describe('the song of the game', () => {
  it('starts with the theme of the world, and stops when music is off', () => {
    const project = normalizeProject({
      format: 'lazy-rpg-maker',
      name: 'World',
      music: { enabled: true, songs: [{ id: 'm1' }, { id: 'm2' }], defaultSongId: 'm2' }
    })
    // The title is silent: the theme arrives when the player presses Start.
    expect(createState(project).song).toBeNull()
    const state = createState(project)
    startWorld(state, project)
    expect(state.song).toBe('m2')
    project.music.enabled = false
    const off = createState(project)
    startWorld(off, project)
    expect(off.song).toBeNull()
  })

  it('lets a scene bring in its own music, and a scene without keep it playing', () => {
    const project = normalizeProject({
      format: 'lazy-rpg-maker',
      name: 'World',
      music: { enabled: true, songs: [{ id: 'm1' }, { id: 'm2' }], defaultSongId: 'm1' },
      scenes: [
        { id: 's1', song: 'm2', steps: [{ kind: 'wait', duration: 1 }] },
        { id: 's2', steps: [{ kind: 'wait', duration: 1 }] }
      ]
    })
    const state = createState(project)
    startWorld(state, project)
    expect(state.song).toBe('m1')
    startScene(state, project, 's1')
    expect(state.song).toBe('m2')
    // A scene that hands over to another one does not put the old tune back: the
    // next scene keeps what is playing. Only the end of a scene gives it back.
    startScene(state, project, 's2')
    expect(state.song).toBe('m2')
  })

  it('forgets a scene song that nobody has, and one it cannot play', () => {
    const project = normalizeProject({
      format: 'lazy-rpg-maker',
      name: 'World',
      music: { enabled: false, songs: [{ id: 'm1' }] },
      scenes: [{ id: 's1', song: 'gone' }, { id: 's2', song: 'm1' }]
    })
    expect(project.scenes[0].song).toBeNull()
    const state = createState(project)
    startScene(state, project, 's2')
    expect(state.song).toBeNull()
  })

  it('turns a pattern into events, in order, and leaves a silent track out', () => {
    const song = tune()
    song.tracks[0].instrument = 'pulse'
    placeNote(song.tracks[0].patterns[0], { row: 8, pitch: 64, length: 2 }, 32)
    placeNote(song.tracks[0].patterns[0], { row: 0, pitch: 60, length: 2 }, 32)
    const events = patternEvents(song, song.tracks[0], song.tracks[0].patterns[0])
    expect(events.map((event) => event.pitch)).toEqual([60, 64])
    expect(events[1].at).toBeCloseTo(1, 6)
    song.tracks[1].role = 'silent'
    placeNote(song.tracks[1].patterns[0], { row: 0, pitch: 60, length: 1 }, 32)
    expect(patternEvents(song, song.tracks[1], song.tracks[1].patterns[0])).toEqual([])
    song.tracks[2].volume = 0
    placeNote(song.tracks[2].patterns[0], { row: 0, pitch: 60, length: 1 }, 32)
    expect(patternEvents(song, song.tracks[2], song.tracks[2].patterns[0])).toEqual([])
  })

  it('gives a drum track its drum and its noise, whatever the track said', () => {
    const song = tune()
    const drums = song.tracks[3]
    drums.instrument = 'triangle'
    placeNote(drums.patterns[0], { row: 0, drum: 'kick' }, 32)
    const events = patternEvents(song, drums, drums.patterns[0])
    expect(events[0].drum).toBe('kick')
    expect(events[0].instrument).toBe('noise')
    expect(DRUMS).toContain(events[0].drum)
  })
})

// A context with no sound card: it counts what would have been played.
interface Played {
  kind: 'oscillator' | 'noise' | 'gain'
  at?: number
  frequency?: { value: number }
}

function fakeContext(): { ctx: BaseAudioContext; played: Played[] } {
  const played: Played[] = []
  const param = (value = 0): Record<string, number | (() => void)> => ({
    value,
    setValueAtTime: () => undefined,
    linearRampToValueAtTime: () => undefined,
    exponentialRampToValueAtTime: () => undefined,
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
    createOscillator: () => {
      const record: Record<string, unknown> = {
        type: 'square',
        frequency: param(0),
        detune: param(0),
        setPeriodicWave: () => undefined,
        start: (at: number) => played.push({ kind: 'oscillator', at, frequency: record.frequency as { value: number } }),
        stop: () => undefined
      }
      return node(record)
    },
    createBufferSource: () => {
      const record: Record<string, unknown> = {
        buffer: null,
        loop: false,
        playbackRate: param(1),
        start: (at: number) => played.push({ kind: 'noise', at }),
        stop: () => undefined
      }
      return node(record)
    },
    createBiquadFilter: () => node({ type: 'lowpass', frequency: param(1000), Q: param(1) }),
    createPeriodicWave: () => ({}),
    createBuffer: (channels: number, length: number, rate: number) => ({
      length,
      sampleRate: rate,
      numberOfChannels: channels,
      getChannelData: () => new Float32Array(length)
    })
  }
  return { ctx: ctx as unknown as BaseAudioContext, played }
}

describe('booking the notes on the clock', () => {
  it('books one oscillator per melody note, at the moment it is due', () => {
    const song = tune()
    const track = song.tracks[0]
    track.voice = null
    placeNote(track.patterns[0], { row: 0, pitch: 60, length: 1 }, 32)
    placeNote(track.patterns[0], { row: 4, pitch: 62, length: 1 }, 32)
    const { ctx, played } = fakeContext()
    const length = schedulePattern(ctx, ctx.createGain() as AudioNode, song, track, track.patterns[0], 1)
    expect(length).toBeCloseTo(songSeconds(song), 6)
    const notes = played.filter((entry) => entry.kind === 'oscillator')
    expect(notes).toHaveLength(2)
    expect(notes[0].at).toBeCloseTo(1, 6)
    expect(notes[1].at).toBeCloseTo(1.5, 6)
  })

  it('books a drum with the nodes that make its sound', () => {
    const song = tune()
    const drums = song.tracks[3]
    placeNote(drums.patterns[0], { row: 0, drum: 'kick' }, 32)
    placeNote(drums.patterns[0], { row: 4, drum: 'snare' }, 32)
    const { ctx, played } = fakeContext()
    schedulePattern(ctx, ctx.createGain() as AudioNode, song, drums, drums.patterns[0], 0)
    // A kick is a sine with a fall in it; a snare is a skin over a body.
    expect(played.filter((entry) => entry.kind === 'oscillator')).toHaveLength(2)
    expect(played.filter((entry) => entry.kind === 'noise')).toHaveLength(1)
  })

  it('is quiet on a track that is silent or turned down', () => {
    const song = tune()
    song.tracks[0].volume = 0
    placeNote(song.tracks[0].patterns[0], { row: 0, pitch: 60, length: 1 }, 32)
    song.tracks[1].role = 'silent'
    placeNote(song.tracks[1].patterns[0], { row: 0, pitch: 60, length: 1 }, 32)
    const { ctx, played } = fakeContext()
    for (const track of [song.tracks[0], song.tracks[1]]) {
      schedulePattern(ctx, ctx.createGain() as AudioNode, song, track, track.patterns[0], 0)
    }
    expect(played).toHaveLength(0)
  })

  it('books the patterns of a track one after the other', () => {
    const song = tune()
    const track = song.tracks[0]
    track.voice = null
    track.patterns = [
      { id: 'p1', bars: 1, notes: [{ row: 0, pitch: 60, length: 1, drum: null }] },
      { id: 'p2', bars: 2, notes: [{ row: 0, pitch: 64, length: 1, drum: null }] }
    ]
    const { ctx, played } = fakeContext()
    const length = scheduleTrack(ctx, ctx.createGain() as AudioNode, song, track, 0)
    expect(length).toBeCloseTo(6, 6)
    const notes = played.filter((entry) => entry.kind === 'oscillator')
    expect(notes[0].at).toBeCloseTo(0, 6)
    // The second pattern starts after a bar of 4/4 at 120: two seconds.
    expect(notes[1].at).toBeCloseTo(2, 6)
  })

  it('grows the gain with the volume, and stops at fifteen', () => {
    expect(gainOf(0)).toBe(0)
    expect(gainOf(15)).toBe(1)
    expect(gainOf(8)).toBeLessThan(gainOf(12))
    expect(gainOf(40)).toBe(1)
    expect(gainOf(-3)).toBe(0)
  })
})

describe('a wave file', () => {
  it('writes the header of a stereo sixteen bit file, left and right interleaved', () => {
    const left = new Float32Array([0, 0.5, -0.5, 1])
    const right = new Float32Array([1, -1, 0.25, 0])
    const bytes = wavBytes(left, right, 32000)
    const view = new DataView(bytes)
    const ascii = (at: number, length: number): string =>
      String.fromCharCode(...new Uint8Array(bytes, at, length))
    expect(ascii(0, 4)).toBe('RIFF')
    expect(ascii(8, 4)).toBe('WAVE')
    expect(ascii(12, 4)).toBe('fmt ')
    expect(view.getUint16(20, true)).toBe(1)
    expect(view.getUint16(22, true)).toBe(2)
    expect(view.getUint32(24, true)).toBe(32000)
    expect(view.getUint32(28, true)).toBe(32000 * 4)
    expect(view.getUint16(32, true)).toBe(4)
    expect(view.getUint16(34, true)).toBe(16)
    expect(view.getUint32(40, true)).toBe(left.length * 4)
    expect(bytes.byteLength).toBe(44 + left.length * 4)
    // Interleaved frames: L0 R0 L1 R1 ...
    expect(view.getInt16(44, true)).toBe(0)
    expect(view.getInt16(46, true)).toBe(32767)
    expect(view.getInt16(48, true)).toBe(16384)
    expect(view.getInt16(50, true)).toBe(-32767)
    expect(view.getInt16(52, true)).toBe(-16383)
    expect(view.getInt16(54, true)).toBe(8192)
  })
})

describe('the stereo place of a track', () => {
  it('is automatic by default, and a saved pan is clamped to the field', () => {
    expect(normalizeTrack({}, 0).pan).toBeNull()
    expect(normalizeTrack({ pan: 5 }, 0).pan).toBe(1)
    expect(normalizeTrack({ pan: -5 }, 0).pan).toBe(-1)
    expect(normalizeTrack({ pan: 'left' }, 0).pan).toBeNull()
  })

  it('spreads the melodies and keeps the drums in the middle', () => {
    expect(autoPan(0, 4, 'melody')).toBeCloseTo(-0.7, 2)
    expect(autoPan(3, 4, 'melody')).toBeCloseTo(0.7, 2)
    expect(autoPan(1, 4, 'melody')).toBeCloseTo(-0.23, 2)
    expect(autoPan(3, 4, 'rhythm')).toBe(0)
    expect(autoPan(0, 1, 'melody')).toBe(0)
  })

  it('spreads the melodies among themselves, leaving the drums out of the count', () => {
    const song = emptySong('m1', 'One')
    // Two melodies and two drum lanes: the last lane is the rhythm one by default.
    song.tracks[2].role = 'rhythm'
    expect(panOfTrack(song, 0)).toBeCloseTo(-0.7, 2)
    expect(panOfTrack(song, 1)).toBeCloseTo(0.7, 2)
    expect(panOfTrack(song, 2)).toBe(0)
    expect(panOfTrack(song, 3)).toBe(0)
    // One melody alone is the centre, whatever the drums and the silent lanes do.
    const alone = emptySong('m2', 'Two')
    alone.tracks[0].role = 'melody'
    alone.tracks[1].role = 'silent'
    alone.tracks[2].role = 'silent'
    alone.tracks[3].role = 'rhythm'
    expect(panOfTrack(alone, 0)).toBe(0)
  })
})

describe('songs read from a file', () => {
  it('gives a second song with a borrowed name a name of its own', () => {
    // Handing out "the next number" can land on the name that is being repaired:
    // two songs called m2 must not both keep it.
    const music = normalizeMusic({
      enabled: true,
      songs: [
        { id: 'm2', name: 'One' },
        { id: 'm2', name: 'Two' }
      ]
    })
    expect(music.songs.map((song) => song.id)).toEqual(['m2', 'm3'])
  })
})
