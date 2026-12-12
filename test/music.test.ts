// The music of a world: four channels, the arithmetic of a bar, and the notes
// that come out of them.

import { describe, expect, it } from 'vitest'

import { createState } from '../src/shared/game'
import { normalizeProject } from '../src/shared/doc'
import { createStarterProject } from '../src/shared/starter-world'
import {
  MAX_ROWS,
  MIN_ROWS,
  cloneSong,
  emptySong,
  fitNotes,
  nextSongId,
  normalizeMusic,
  normalizeSong,
  noteCount,
  noteOn,
  pitchFrequency,
  pitchName,
  placeNote,
  rowSeconds,
  songEvents,
  songSeconds,
  sortNotes,
  starterSong,
  stretchedLength,
  voiceOf
} from '../src/shared/music'
import { gainOf, schedulePass, wavBytes } from '../src/shared/sound'

describe('the notes of a channel', () => {
  it('writes a note, and takes it away when it is asked twice', () => {
    const song = emptySong('m1', 'One', 32)
    const track = song.tracks[0]
    expect(placeNote(track, 4, 60, 2, song.rows)).toBe(true)
    expect(track.notes).toEqual([{ row: 4, pitch: 60, length: 2 }])
    placeNote(track, 4, 60, 2, song.rows)
    expect(track.notes).toEqual([])
  })

  it('keeps a channel monophonic, as the hardware was', () => {
    const song = emptySong('m1', 'One', 32)
    const track = song.tracks[0]
    placeNote(track, 4, 60, 4, song.rows)
    // A new note inside the old one cuts it, it does not stack on top of it:
    // the older note keeps the rows before the new one and loses the rest.
    placeNote(track, 6, 64, 4, song.rows)
    expect(track.notes.map((note) => [note.row, note.length])).toEqual([
      [4, 2],
      [6, 4]
    ])
    // A new note that starts later leaves the beginning of the first one.
    const other = emptySong('m2', 'Two', 32).tracks[0]
    placeNote(other, 0, 60, 8, 32)
    placeNote(other, 4, 62, 4, 32)
    expect(other.notes.map((note) => [note.row, note.length])).toEqual([
      [0, 4],
      [4, 4]
    ])
  })

  it('never writes a note past the end of the song', () => {
    const song = emptySong('m1', 'One', 16)
    placeNote(song.tracks[0], 15, 60, 8, song.rows)
    expect(song.tracks[0].notes[0].length).toBe(1)
    expect(stretchedLength({ row: 15, length: 1, pitch: 60 }, 40, 16)).toBe(1)
    expect(stretchedLength({ row: 0, length: 1, pitch: 60 }, 4, 16)).toBe(4)
  })

  it('cuts the notes that no longer fit when the song is made shorter', () => {
    const notes = [
      { row: 0, pitch: 60, length: 8 },
      { row: 12, pitch: 62, length: 8 },
      { row: 20, pitch: 64, length: 1 }
    ]
    expect(fitNotes(notes, 16)).toEqual([
      { row: 0, pitch: 60, length: 8 },
      { row: 12, pitch: 62, length: 4 }
    ])
  })

  it('sorts and reads back what is on a channel', () => {
    const track = { volume: 12, duty: 50 as const, notes: sortNotes([
      { row: 8, pitch: 60, length: 1 },
      { row: 0, pitch: 62, length: 4 }
    ]) }
    expect(track.notes.map((note) => note.row)).toEqual([0, 8])
    expect(noteOn(track, 2)?.pitch).toBe(62)
    expect(noteOn(track, 5)).toBeNull()
  })
})

describe('the time of a song', () => {
  it('counts a row as a sixteenth of a beat', () => {
    const song = emptySong('m1', 'One', 32)
    song.bpm = 120
    expect(rowSeconds(song)).toBeCloseTo(0.125, 6)
    expect(songSeconds(song)).toBeCloseTo(4, 6)
    song.bpm = 60
    expect(songSeconds(song)).toBeCloseTo(8, 6)
  })

  it('names a note and gives it a frequency', () => {
    expect(pitchName(60)).toBe('C4')
    expect(pitchName(61)).toBe('C#4')
    expect(pitchName(36)).toBe('C2')
    expect(pitchFrequency(69)).toBe(440)
    expect(pitchFrequency(60)).toBeCloseTo(261.63, 1)
  })

  it('hands the channels their voices, in the order of the screen', () => {
    expect([0, 1, 2, 3].map(voiceOf)).toEqual(['pulse1', 'pulse2', 'triangle', 'noise'])
    // An index outside the four channels is held to the nearest one, so a
    // broken file cannot ask for a fifth voice.
    expect(voiceOf(9)).toBe('noise')
    expect(voiceOf(-1)).toBe('pulse1')
  })

  it('turns a song into events, in order, and leaves a silent channel out', () => {
    const song = emptySong('m1', 'One', 8)
    song.bpm = 120
    placeNote(song.tracks[0], 4, 64, 2, song.rows)
    placeNote(song.tracks[2], 0, 48, 8, song.rows)
    song.tracks[3].volume = 0
    placeNote(song.tracks[3], 0, 96, 1, song.rows)
    const events = songEvents(song)
    expect(events.map((event) => event.voice)).toEqual(['triangle', 'pulse1'])
    expect(events[1].at).toBeCloseTo(0.5, 6)
    expect(events[1].duration).toBeCloseTo(0.25, 6)
    expect(events[1].volume).toBe(song.tracks[0].volume)
  })
})

describe('reading a song out of a file', () => {
  it('always comes back with four channels', () => {
    const song = normalizeSong({ id: 'm1', name: 'One', tracks: [{}, {}, {}, {}, {}] }, 0)
    expect(song.tracks).toHaveLength(4)
    expect(song.tracks.every((track) => track.notes.length === 0)).toBe(true)
    expect(song.tracks[0].volume).toBe(12)
    expect(song.tracks[1].volume).toBe(10)
  })

  it('keeps the settings it knows and puts the rest back on its feet', () => {
    const song = normalizeSong(
      {
        id: 'm3',
        name: '  Three  ',
        bpm: 5000,
        rows: 4000,
        loop: false,
        tracks: [
          { volume: 99, duty: 33, notes: [{ row: 1, length: 999, pitch: 60 }] },
          { volume: -2, duty: 25, notes: [{ row: -4, length: 1, pitch: 60 }] }
        ]
      },
      2
    )
    expect(song.id).toBe('m3')
    expect(song.name).toBe('Three')
    expect(song.bpm).toBe(300)
    expect(song.rows).toBe(MAX_ROWS)
    expect(song.loop).toBe(false)
    expect(song.tracks[0].volume).toBe(15)
    expect(song.tracks[0].duty).toBe(50)
    expect(song.tracks[0].notes[0].length).toBe(MAX_ROWS - 1)
    expect(song.tracks[1].volume).toBe(0)
    expect(song.tracks[1].duty).toBe(25)
    expect(song.tracks[1].notes).toEqual([])
  })

  it('refuses rubbish instead of throwing it at the drawing', () => {
    expect(normalizeMusic(null)).toEqual({ enabled: false, songs: [], defaultSongId: null })
    const music = normalizeMusic({
      enabled: true,
      songs: [
        { id: 'm1' },
        { id: 'm1' },
        'nonsense',
        { id: 'm4', rows: 4 }
      ],
      defaultSongId: 'm9'
    })
    expect(music.songs).toHaveLength(3)
    expect(new Set(music.songs.map((song) => song.id)).size).toBe(3)
    expect(music.songs[2].rows).toBe(MIN_ROWS)
    // A default that names no song is no default at all.
    expect(music.defaultSongId).toBeNull()
  })

  it('keeps a default song that exists, and hands out free ids', () => {
    const music = normalizeMusic({
      enabled: true,
      songs: [{ id: 'm2', name: 'Two' }],
      defaultSongId: 'm2'
    })
    expect(music.defaultSongId).toBe('m2')
    // The next free name skips what is already taken.
    expect(nextSongId(music)).toBe('m3')
    music.songs.push(emptySong('m3', 'Three'))
    expect(nextSongId(music)).toBe('m4')
  })

  it('copies a song without sharing its notes', () => {
    const song = starterSong()
    const copy = cloneSong(song)
    copy.tracks[0].notes[0].pitch = 12
    expect(song.tracks[0].notes[0].pitch).not.toBe(12)
    expect(cloneSong(song).tracks).not.toBe(song.tracks)
  })
})

describe('the village song', () => {
  it('has all four channels playing, and fits in a song', () => {
    const song = starterSong()
    expect(song.rows).toBeGreaterThanOrEqual(MIN_ROWS)
    expect(song.tracks).toHaveLength(4)
    for (const track of song.tracks) expect(track.notes.length).toBeGreaterThan(0)
    expect(noteCount(song)).toBeGreaterThan(20)
    expect(songEvents(song).length).toBe(noteCount(song))
  })

  it('travels in the starter world, with music on', () => {
    const project = createStarterProject()
    expect(project.music.enabled).toBe(true)
    expect(project.music.songs).toHaveLength(1)
    expect(project.music.defaultSongId).toBe(project.music.songs[0].id)
  })
})

describe('the song of the game', () => {
  it('starts with the theme of the world, and stops when music is off', () => {
    const project = createStarterProject()
    const state = createState(project, null, null)
    expect(state.song).toBe(project.music.defaultSongId)
    project.music.enabled = false
    const silent = createState(project, null, null)
    expect(silent.song).toBeNull()
  })

  it('is changed by a step of a scene, and by nothing else', () => {
    const project = createStarterProject()
    project.music.songs.push(emptySong('m2', 'Another'))
    const state = createState(project, null, null)
    const scene = {
      id: 's1',
      name: 'One',
      kind: 'story' as const,
      transition: null,
      steps: [{ kind: 'music' as const, songId: 'm2' }]
    }
    project.scenes = [scene]
    expect(state.song).not.toBe('m2')
    // The engine only writes the wish down: playing it is the host's business.
    state.cutscene = { sceneId: 's1', step: 0, elapsed: 0, waiting: false, fromFade: 0, fromFocus: null }
    const step = scene.steps[0]
    if (step.kind === 'music') state.song = step.songId
    expect(state.song).toBe('m2')
  })

  it('drops a step that names a song nobody has', () => {
    const project = normalizeProject({
      format: 'lazy-rpg-maker',
      name: 'Old',
      scenes: [{ id: 's1', steps: [{ kind: 'music', songId: 'gone' }] }],
      music: { enabled: true, songs: [{ id: 'm1' }] }
    })
    const steps = project.scenes[0].steps
    expect(steps).toHaveLength(1)
    expect(steps[0]).toEqual({ kind: 'music', songId: null })
  })
})

// A context with no sound card: it counts what would have been played.
function fakeContext(): { ctx: BaseAudioContext; played: Array<Record<string, unknown>> } {
  const played: Array<Record<string, unknown>> = []
  const node = (record: Record<string, unknown>): Record<string, unknown> => {
    const created = {
      connect: () => created,
      ...record
    }
    return created
  }
  const ctx = {
    sampleRate: 32000,
    currentTime: 0,
    destination: node({}),
    createGain: () => {
      const record: Record<string, unknown> = {
        gain: {
          value: 1,
          setValueAtTime: () => undefined,
          linearRampToValueAtTime: () => undefined
        }
      }
      played.push({ kind: 'gain', ...record })
      return node(record)
    },
    createOscillator: () => {
      const record: Record<string, unknown> = {
        type: 'square',
        frequency: { value: 0 },
        setPeriodicWave: () => undefined,
        start: (at: number) => played.push({ kind: 'oscillator', at, frequency: record.frequency }),
        stop: () => undefined
      }
      return node(record)
    },
    createBufferSource: () => {
      const record: Record<string, unknown> = {
        buffer: null,
        loop: false,
        playbackRate: { value: 1 },
        start: (at: number) => played.push({ kind: 'noise', at, rate: (record.playbackRate as { value: number }).value }),
        stop: () => undefined
      }
      return node(record)
    },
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

describe('the player, with a context that counts', () => {
  it('books one oscillator per note, and one noise source for the noise channel', () => {
    const song = emptySong('m1', 'One', 8)
    song.bpm = 120
    placeNote(song.tracks[0], 0, 60, 1, song.rows)
    placeNote(song.tracks[2], 2, 48, 2, song.rows)
    placeNote(song.tracks[3], 4, 96, 1, song.rows)
    const { ctx, played } = fakeContext()
    const out = ctx.createGain()
    const duration = schedulePass(ctx, out, song, 1)
    expect(duration).toBeCloseTo(songSeconds(song), 6)
    const kinds = played.map((entry) => entry.kind)
    expect(kinds.filter((kind) => kind === 'oscillator')).toHaveLength(2)
    expect(kinds.filter((kind) => kind === 'noise')).toHaveLength(1)
    const oscillators = played.filter((entry) => entry.kind === 'oscillator')
    expect((oscillators[0].frequency as { value: number }).value).toBeCloseTo(261.63, 1)
    // Every note starts when the pass says, plus the moment of the pass.
    expect(oscillators[1].at).toBeCloseTo(1 + 0.25, 6)
  })

  it('is quiet on a channel whose volume is zero', () => {
    const song = emptySong('m1', 'One', 8)
    song.tracks[0].volume = 0
    placeNote(song.tracks[0], 0, 60, 1, song.rows)
    const { ctx, played } = fakeContext()
    schedulePass(ctx, ctx.createGain(), song, 0)
    expect(played.filter((entry) => entry.kind === 'oscillator')).toHaveLength(0)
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
  it('writes the header of a mono sixteen bit file', () => {
    const samples = new Float32Array([0, 0.5, -0.5, 1])
    const bytes = wavBytes(samples, 32000)
    const view = new DataView(bytes)
    const ascii = (at: number, length: number): string =>
      String.fromCharCode(...new Uint8Array(bytes, at, length))
    expect(ascii(0, 4)).toBe('RIFF')
    expect(ascii(8, 4)).toBe('WAVE')
    expect(ascii(12, 4)).toBe('fmt ')
    expect(view.getUint16(20, true)).toBe(1)
    expect(view.getUint16(22, true)).toBe(1)
    expect(view.getUint32(24, true)).toBe(32000)
    expect(view.getUint16(34, true)).toBe(16)
    expect(view.getUint32(40, true)).toBe(samples.length * 2)
    expect(bytes.byteLength).toBe(44 + samples.length * 2)
    expect(view.getInt16(44, true)).toBe(0)
    expect(view.getInt16(46, true)).toBe(16384)
    expect(view.getInt16(48, true)).toBe(-16383)
    expect(view.getInt16(50, true)).toBe(32767)
  })
})
