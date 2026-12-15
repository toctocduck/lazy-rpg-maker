// The music window: a handful of tracks, a grid each, and one panel that explains the
// track you have selected.
//
// The grid is a piano roll for a melody and a drum grid for a rhythm, because
// those are the two things a person writes: notes over time, and hits over
// steps. Time runs left to right in both, and a bar line is where the track's
// own metre puts it, so a track in 5/4 is drawn five beats wide and a track in
// 4/4 four, in the same window.
//
// Everything is drawn with elements and not on a canvas, because a note has to
// be clickable, draggable and reachable from the keyboard.

import type { Project } from '../../shared/doc'
import { englishOf, t } from '../../shared/i18n'
import {
  DRUMS,
  MAX_BARS,
  MAX_BPM,
  MAX_PATTERNS,
  MAX_PITCH,
  MAX_SONGS,
  MAX_TRACKS,
  MAX_VOLUME,
  MIN_BPM,
  MIN_TRACKS,
  MIN_PITCH,
  NOTE_NAMES,
  ROLES,
  SCALES,
  SIGNATURES,
  COLOURS,
  ECHOES,
  MAX_ENVELOPE_LENGTH,
  MEDIAS,
  MOTIONS,
  TONES,
  panOfTrack,
  clipOf,
  defaultVoiceId,
  drumName,
  emptyPattern,
  emptyTrack,
  fitNotes,
  pasteInto,
  inScale,
  instrumentName,
  nextPatternId,
  patternRows,
  pitchName,
  placeNote,
  roleName,
  scaleName,
  snapToScale,
  songSeconds,
  stretchedLength,
  trackSeconds,
  type ColourId,
  type DrumId,
  type EchoId,
  type EnvelopeDirection,
  type MediaId,
  type MotionId,
  type Note,
  type Pattern,
  type PatternClip,
  type ScaleId,
  type SignatureId,
  type Song,
  type ToneId,
  type Track,
  type TrackRole
} from '../../shared/music'
import { BANKS, voiceName, voiceOf } from '../../shared/banks'
import {
  auditionDrum,
  auditionNote,
  musicPlaying,
  musicPositions,
  pumpMusic,
  renderWav,
  startMusic,
  stopMusic
} from '../../shared/sound'
import {
  MidiError,
  midiToSong,
  midiTrackInfos,
  parseMidi,
  songToMidi,
  type MidiTrackInfo
} from '../../shared/midi'

/** What the window cannot do by itself: history, and the list of songs. */
export interface MusicHandlers {
  begin(): void
  commit(): void
  addSong(): void
  duplicateSong(id: string): void
  removeSong(id: string): void
  notice(text: string): void
}

/** Semitones a melody lane shows at once. */
const VISIBLE = 12
/** Height of a semitone, in pixels. */
const STEP = 9
/** Height of a drum line, in pixels. */
const DRUM_STEP = 12
/** Where each melody lane starts looking, so the lanes do not all show C4. */
const BASES = [60, 48, 36, 84]

let shown: Project | null = null
let handlers: MusicHandlers | null = null
let songId: string | null = null
let trackIndex = 0
let shownPattern: number[] = []
let cursorRow = 0
let cursorPitch = 60
/** How long a note made with a click is, in rows. */
let brush = 1
let bases = [...BASES]
let animation = 0
let dragging: { note: Note; pattern: Pattern; rows: number } | null = null
/** The pattern taken with "Copy", and the channel it came from. */
let clipboard: PatternClip | null = null
let clipboardFrom = 0
/** The clock readings of the tempo knob, for tapping a speed in. */
let taps: number[] = []

// --------------------------------- helpers -----------------------------------

function el(id: string): HTMLElement {
  const found = document.getElementById(id)
  if (!found) throw new Error(`missing element ${id}`)
  return found
}

function make<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className = '',
  text = ''
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag)
  if (className) node.className = className
  if (text) node.textContent = text
  return node
}

function button(className: string, label: string): HTMLButtonElement {
  const node = make('button', className, label)
  node.type = 'button'
  return node
}

/**
 * A labelled field. The English name goes on the control, so a field can be
 * asked for by name in either language.
 */
function field(text: string, control: HTMLElement, key?: string): HTMLLabelElement {
  const label = make('label', 'field')
  control.dataset.field = key ?? englishOf(text)
  label.append(make('span', '', t(text)), control)
  return label
}

function numberInput(value: number, min: number, max: number): HTMLInputElement {
  const input = make('input')
  input.type = 'number'
  input.min = String(min)
  input.max = String(max)
  input.value = String(value)
  return input
}

/** Whether the sampled bank is on the disk: asked once, then kept. */
let sampledReady = false
let sampledAsked = false

function askSampledBank(again: () => void): void {
  if (sampledAsked) return
  sampledAsked = true
  const api = typeof window === 'undefined' ? undefined : window.lazy?.bank
  if (!api) return
  void api.status().then((status) => {
    if (status.cached === sampledReady) return
    sampledReady = status.cached
    again()
  })
}

function selectOf(
  options: Array<{ value: string; label: string; group?: string }>,
  value: string
): HTMLSelectElement {
  const select = make('select')
  const groups = new Map<string, HTMLOptGroupElement>()
  for (const option of options) {
    const node = make('option', '', option.label)
    node.value = option.value
    if (!option.group) {
      select.append(node)
      continue
    }
    // One heading per bank, so a list of fifteen voices reads as two lists of a
    // few.
    let group = groups.get(option.group)
    if (!group) {
      group = document.createElement('optgroup')
      group.label = option.group
      groups.set(option.group, group)
      select.append(group)
    }
    group.append(node)
  }
  select.value = value
  return select
}

/** The song the window is showing, or the first one there is. */
function current(): Song | null {
  if (!shown) return null
  return shown.music.songs.find((song) => song.id === songId) ?? shown.music.songs[0] ?? null
}

/** The pattern of a track that the grid is showing. */
function shownOf(track: Track, index: number): Pattern {
  const at = Math.min(Math.max(0, shownPattern[index] ?? 0), track.patterns.length - 1)
  return track.patterns[at] ?? emptyPattern('p1')
}

function laneRows(track: Track): number {
  return track.role === 'rhythm' ? DRUMS.length : VISIBLE
}

function laneStep(track: Track): number {
  return track.role === 'rhythm' ? DRUM_STEP : STEP
}

function isBlack(pitch: number): boolean {
  return [1, 3, 6, 8, 10].includes(((pitch % 12) + 12) % 12)
}

/** What a channel has to say for itself in one line. */
function trackSummary(track: Track): string {
  if (track.role === 'silent') return t('Silent')
  const notes = track.patterns.reduce((total, pattern) => total + pattern.notes.length, 0)
  const label =
    track.role === 'rhythm'
      ? t('Drums')
      : track.voice
        ? t(voiceName(track.voice))
        : instrumentName(track.instrument)
  if (!notes) return `${label} · ${t('No notes')}`
  return `${label} · ${notes === 1 ? t('1 note') : t('{count} notes', { count: notes })}`
}

// ------------------------------- the window ----------------------------------

/**
 * Makes the view state of the channels match the song: one pattern shown and one
 * window per lane. A channel added, or a whole song imported, otherwise leaves
 * the header reading "Pattern NaN" and a click writing a note at no pitch.
 */
function fitChannels(song: Song): void {
  shownPattern = song.tracks.map((_, index) => shownPattern[index] ?? 0)
  bases = song.tracks.map((_, index) => bases[index] ?? BASES[index % BASES.length])
}

export function buildMusic(project: Project, next: MusicHandlers): void {
  shown = project
  handlers = next
  const song = current()
  songId = song ? song.id : null
  if (song) {
    if (trackIndex < 0 || trackIndex >= song.tracks.length) trackIndex = 0
    const track = song.tracks[trackIndex]
    const pattern = shownOf(track, trackIndex)
    cursorRow = Math.min(cursorRow, Math.max(0, patternRows(track, pattern) - 1))
    fitChannels(song)
    for (let index = 0; index < song.tracks.length; index++) fitOctave(song.tracks[index], index)
  }
  draw()
}

/** The top note of a melody lane's window. */
function topPitch(base: number): number {
  return base + VISIBLE - 1
}

/** Moves a lane's window so the notes it has are on the screen. */
function fitOctave(track: Track, index: number): void {
  if (track.role !== 'melody') return
  const pitches = track.patterns.flatMap((pattern) =>
    pattern.notes.filter((note) => note.drum === null).map((note) => note.pitch)
  )
  if (!pitches.length) return
  const low = Math.min(...pitches)
  const high = Math.max(...pitches)
  if (low >= bases[index] && high <= topPitch(bases[index])) return
  const middle = Math.round((low + high) / 2) - Math.floor(VISIBLE / 2)
  bases[index] = Math.max(MIN_PITCH, Math.min(MAX_PITCH - VISIBLE + 1, middle))
}

function draw(): void {
  const body = el('music-body')
  const song = current()
  body.replaceChildren()
  if (!song) {
    body.append(
      make('p', 'muted', t('No songs yet. Make one: a melody, a drum line, or both.'))
    )
    const add = button('ghost small', t('New song'))
    add.dataset.act = 'add-song'
    add.addEventListener('click', () => handlers?.addSong())
    body.append(add)
    return
  }
  const side = make('aside', 'music-side')
  side.append(songList(), songFields(song), trackPanel(song), noteAboutGrid())
  body.append(side, rolls(song))
  drawNotes()
}

function songList(): HTMLElement {
  const project = shown
  const box = make('div', 'music-songs')
  box.append(make('h3', '', t('Songs')))
  if (!project) return box
  const list = make('div', 'song-list')
  for (const song of project.music.songs) {
    const row = button(`song-row${song.id === current()?.id ? ' active' : ''}`, song.name)
    if (project.music.defaultSongId === song.id) {
      row.append(make('span', 'song-star', '★'))
      row.title = t('This one starts with a new game')
    }
    row.addEventListener('click', () => {
      songId = song.id
      cursorRow = 0
      draw()
    })
    list.append(row)
  }
  box.append(list)

  const actions = make('div', 'row')
  const add = button('ghost small', t('New song'))
  add.dataset.act = 'add-song'
  add.disabled = project.music.songs.length >= MAX_SONGS
  add.addEventListener('click', () => {
    handlers?.addSong()
    showNewest()
  })
  const copy = button('ghost small', t('Copy'))
  copy.disabled = project.music.songs.length >= MAX_SONGS
  copy.addEventListener('click', () => {
    const song = current()
    if (song) handlers?.duplicateSong(song.id)
    showNewest()
  })
  const cut = button('ghost small danger', t('Delete'))
  cut.addEventListener('click', () => {
    const song = current()
    if (song) handlers?.removeSong(song.id)
  })
  actions.append(add, copy, cut)
  box.append(actions)
  return box
}

/** After a song is made, the window shows it: that is the one being written. */
function showNewest(): void {
  const songs = shown?.music.songs ?? []
  const last = songs[songs.length - 1]
  if (!last) return
  songId = last.id
  cursorRow = 0
  draw()
}

function songFields(song: Song): HTMLElement {
  const box = make('div', 'music-fields')
  const name = make('input')
  name.type = 'text'
  name.maxLength = 40
  name.value = song.name
  name.dataset.field = 'Song name'
  name.addEventListener('change', () => {
    handlers?.begin()
    song.name = name.value.trim().slice(0, 40) || t('Song')
    handlers?.commit()
    draw()
  })
  box.append(field(t('Song name'), name))

  // The tempo: beats a minute, which is the unit every tracker of this family
  // uses, with the length of a row written next to it so it means something.
  const speed = numberInput(song.bpm, MIN_BPM, MAX_BPM)
  const tap = button('tiny', t('Tap'))
  tap.dataset.act = 'tap'
  tap.title = t('Tap the speed four times')
  const row = make('div', 'pair')
  const tempo = make('div', 'tempo-row')
  tempo.append(speed, tap)
  speed.addEventListener('change', () => {
    handlers?.begin()
    song.bpm = Math.min(MAX_BPM, Math.max(MIN_BPM, Math.round(Number(speed.value) || 120)))
    speed.value = String(song.bpm)
    handlers?.commit()
    draw()
  })
  tap.addEventListener('click', () => {
    const now = Date.now()
    taps = taps.filter((at) => now - at < 2200)
    taps.push(now)
    if (taps.length > 4) taps.shift()
    if (taps.length < 2) return
    const gaps = taps.slice(1).map((at, index) => at - taps[index])
    const average = gaps.reduce((total, gap) => total + gap, 0) / gaps.length
    const bpm = Math.min(MAX_BPM, Math.max(MIN_BPM, Math.round(60000 / Math.max(120, average))))
    handlers?.begin()
    song.bpm = bpm
    handlers?.commit()
    draw()
  })
  const tempoField = field(t('Speed'), tempo)
  // The name is on the number itself: the line around it is a drawing.
  speed.dataset.field = 'Song speed'
  row.append(tempoField, field(t('Loop'), loopSelect(song)))
  box.append(row)
  box.append(
    make(
      'p',
      'muted small-text',
      t('{bpm} beats a minute, one row is {row} seconds. {seconds} seconds long.', {
        bpm: song.bpm,
        row: (60 / song.bpm / 4).toFixed(3),
        seconds: songSeconds(song).toFixed(1)
      })
    )
  )

  // The finish of the whole mix: the two knobs worth having, and no more.
  const colour = selectOf(
    COLOURS.map((id) => ({ value: id, label: colourName(id) })),
    song.colour
  )
  colour.addEventListener('change', () => {
    handlers?.begin()
    song.colour = colour.value as ColourId
    handlers?.commit()
  })
  const media = selectOf(
    MEDIAS.map((id) => ({ value: id, label: mediaName(id) })),
    song.media
  )
  media.addEventListener('change', () => {
    handlers?.begin()
    song.media = media.value as MediaId
    handlers?.commit()
  })
  const finishes = make('div', 'pair')
  finishes.append(
    field(t('Colour'), colour, 'Colour of the mix'),
    field(t('Medium'), media, 'Medium of the mix')
  )
  box.append(finishes)
  return box
}

function loopSelect(song: Song): HTMLSelectElement {
  const loop = selectOf(
    [
      { value: 'on', label: t('Round and round') },
      { value: 'off', label: t('Once, then stop') }
    ],
    song.loop ? 'on' : 'off'
  )
  loop.dataset.field = 'Loop'
  loop.addEventListener('change', () => {
    handlers?.begin()
    song.loop = loop.value === 'on'
    handlers?.commit()
  })
  return loop
}

/** The panel of the track that has the cursor: everything about it, in order. */
function trackPanel(song: Song): HTMLElement {
  const box = make('div', 'music-track')
  const track = song.tracks[trackIndex]
  const pattern = shownOf(track, trackIndex)
  const head = make('div', 'pair')
  head.append(
    make('h3', '', t('Channel {n} of {count}', { n: trackIndex + 1, count: song.tracks.length }))
  )
  const trackButtons = make('div', 'row')
  const addTrack = button('tiny', '+')
  addTrack.dataset.act = 'add-track'
  addTrack.title = t('Add a channel ({min} to {max})', { min: MIN_TRACKS, max: MAX_TRACKS })
  addTrack.disabled = song.tracks.length >= MAX_TRACKS
  addTrack.addEventListener('click', () => {
    if (song.tracks.length >= MAX_TRACKS) return
    handlers?.begin()
    song.tracks.push(emptyTrack('melody', 10))
    handlers?.commit()
    trackIndex = song.tracks.length - 1
    fitChannels(song)
    draw()
  })
  const removeTrack = button('tiny', '−')
  removeTrack.dataset.act = 'remove-track'
  removeTrack.title = t('Remove this channel')
  removeTrack.disabled = song.tracks.length <= MIN_TRACKS
  removeTrack.addEventListener('click', () => {
    if (song.tracks.length <= MIN_TRACKS) return
    handlers?.begin()
    song.tracks.splice(trackIndex, 1)
    if (trackIndex >= song.tracks.length) trackIndex = song.tracks.length - 1
    handlers?.commit()
    draw()
  })
  trackButtons.append(addTrack, removeTrack)
  head.append(trackButtons)
  box.append(head, make('p', 'muted small-text', trackSummary(track)))

  const role = selectOf(
    ROLES.map((id) => ({ value: id, label: roleName(id) })),
    track.role
  )
  role.addEventListener('change', () => {
    handlers?.begin()
    track.role = role.value as TrackRole
    // A channel that becomes a melody wears the voice of a bank: the plain
    // oscillators are not on the list any more.
    if (track.role === 'melody' && !track.voice) track.voice = defaultVoiceId()
    handlers?.commit()
    draw()
  })
  box.append(field(t('This channel is'), role))

  if (track.role === 'melody') {
    // One group for every bank: an ocarina is a choice of the same weight as a
    // sampled grand piano, and the list says where each one comes from.
    const options: Array<{ value: string; label: string; group?: string }> = []
    for (const bank of BANKS) {
      // The sampled bank is offered only when its instruments are on the disk:
      // a list of voices that play nothing is a list that lies.
      if (!bank.downloaded && !(bank.id === 'gm' && sampledReady)) continue
      for (const voice of bank.voices) {
        options.push({ value: `bank:${voice.id}`, label: t(voice.name), group: t(bank.name) })
      }
    }
    const instrument = selectOf(options, `bank:${track.voice ?? defaultVoiceId()}`)
    instrument.dataset.field = 'Instrument'
    instrument.addEventListener('change', () => {
      handlers?.begin()
      const voice = voiceOf(instrument.value.slice(5))
      track.voice = voice?.id ?? defaultVoiceId()
      // The oscillator under the voice is what the drums, the noise channel and
      // an export without the bank would fall back on: keep it honest.
      if (voice && voice.shape.wave !== 'noise') track.instrument = voice.shape.wave
      handlers?.commit()
      draw()
    })
    box.append(field(t('Instrument'), instrument))

    // The sampled bank, when it is not here: one button, the megabytes, and the
    // way back. Nothing is downloaded unless somebody asks for it.
    const bankApi = typeof window === 'undefined' ? undefined : window.lazy?.bank
    if (bankApi) {
      askSampledBank(draw)
      if (!sampledReady) {
        const line = make('p', 'muted', t('The sampled set is not here: only the built-in voices play.'))
        const download = make('button', 'ghost small', t('Download the General MIDI set'))
        download.type = 'button'
        download.dataset.act = 'download-bank'
        download.addEventListener('click', () => {
          line.textContent = t('General MIDI is arriving...')
          void bankApi
            .download()
            .then((status) => {
              sampledReady = status.cached
              draw()
            })
            // A bank that does not arrive must say so and leave the button
            // pressable: a window that says "arriving" forever is worse than no
            // bank at all.
            .catch((error: unknown) => {
              line.textContent = t('The set did not arrive: {reason}', {
                reason: error instanceof Error ? error.message : String(error)
              })
              download.disabled = false
            })
        })
        box.append(line, download)
      } else {
        const status = make('p', 'muted', t('General MIDI is here: the sampled instruments play.'))
        const remove = make('button', 'ghost small', t('Remove the sampled set'))
        remove.type = 'button'
        remove.dataset.act = 'remove-bank'
        remove.addEventListener('click', () => {
          void bankApi.remove().then(() => {
            sampledReady = false
            draw()
          })
        })
        box.append(status, remove)
      }
    }
    // The scale: the help that makes a wrong note hard to write.
    const root = selectOf(
      NOTE_NAMES.map((name, index) => ({ value: String(index), label: name })),
      String(track.scaleRoot)
    )
    root.dataset.field = 'Key of the scale'
    root.addEventListener('change', () => {
      handlers?.begin()
      track.scaleRoot = Number(root.value)
      handlers?.commit()
      drawNotes()
    })
    const scale = selectOf(
      SCALES.map((id) => ({ value: id, label: scaleName(id) })),
      track.scale
    )
    scale.dataset.field = 'Scale'
    scale.addEventListener('change', () => {
      handlers?.begin()
      track.scale = scale.value as ScaleId
      handlers?.commit()
      drawLanes()
    })
    const keys = make('div', 'pair')
    keys.append(field(t('Key of the scale'), root), field(t('Scale'), scale))
    box.append(keys)
    box.append(
      make(
        'p',
        'muted small-text',
        inScale(cursorPitch, track.scale, track.scaleRoot)
          ? t('The grid dims the notes outside the scale, and a click outside lands on the nearest one.')
          : t('This note is outside the scale: a click there would land on {name}.', {
              name: pitchName(snapToScale(cursorPitch, track.scale, track.scaleRoot))
            })
      )
    )
  }

  const signature = selectOf(
    SIGNATURES.map((id) => ({ value: id, label: id })),
    track.signature
  )
  signature.dataset.field = 'Signature'
  signature.addEventListener('change', () => {
    handlers?.begin()
    track.signature = signature.value as SignatureId
    handlers?.commit()
    draw()
  })
  box.append(field(t('Signature'), signature))

  const volume = numberInput(track.volume, 0, MAX_VOLUME)
  volume.dataset.field = 'Volume'
  volume.title = t('Volume, from 0 to 15')
  volume.addEventListener('change', () => {
    handlers?.begin()
    track.volume = Math.min(MAX_VOLUME, Math.max(0, Math.round(Number(volume.value) || 0)))
    volume.value = String(track.volume)
    handlers?.commit()
    drawNotes()
  })
  box.append(field(t('Volume'), volume))

  // The place of this channel in the stereo field: automatic by default (the
  // melodies spread out, the drums stay in the middle), or set by hand.
  const panAuto = make('input') as HTMLInputElement
  panAuto.type = 'checkbox'
  panAuto.checked = track.pan === null
  panAuto.dataset.field = 'Pan automatic'
  panAuto.title = t('Spread the channels automatically')
  const panSlider = make('input') as HTMLInputElement
  panSlider.type = 'range'
  panSlider.min = '-100'
  panSlider.max = '100'
  panSlider.value = String(Math.round((track.pan ?? panOfTrack(song, trackIndex)) * 100))
  panSlider.disabled = track.pan === null
  panSlider.dataset.field = 'Pan'
  panSlider.title = t('From left to right')
  panAuto.addEventListener('change', () => {
    panSlider.disabled = panAuto.checked
    handlers?.begin()
    track.pan = panAuto.checked ? null : Number(panSlider.value) / 100
    handlers?.commit()
    draw()
  })
  panSlider.addEventListener('change', () => {
    handlers?.begin()
    track.pan = Number(panSlider.value) / 100
    handlers?.commit()
  })
  const panBox = make('div', 'pair')
  const autoLabel = make('label', 'check')
  autoLabel.append(panAuto, make('span', '', t('Automatic')))
  panBox.append(field(t('Pan'), panSlider, 'Pan'), autoLabel)
  box.append(panBox)

  // The effects of this track: a tone, a movement, and how much echo it sends.
  const tone = selectOf(
    TONES.map((id) => ({ value: id, label: toneName(id) })),
    track.tone
  )
  tone.dataset.field = 'Tone'
  tone.addEventListener('change', () => {
    handlers?.begin()
    track.tone = tone.value as ToneId
    handlers?.commit()
  })
  const motion = selectOf(
    MOTIONS.map((id) => ({ value: id, label: motionName(id) })),
    track.motion
  )
  motion.dataset.field = 'Movement'
  motion.addEventListener('change', () => {
    handlers?.begin()
    track.motion = motion.value as MotionId
    handlers?.commit()
  })
  const echo = selectOf(
    ECHOES.map((id) => ({ value: id, label: echoName(id) })),
    track.echo
  )
  echo.dataset.field = 'Echo'
  echo.addEventListener('change', () => {
    handlers?.begin()
    track.echo = echo.value as EchoId
    handlers?.commit()
  })
  box.append(make('h4', '', t('Effects of this channel')))
  box.append(field(t('Tone'), tone))
  const pair = make('div', 'pair')
  pair.append(field(t('Movement'), motion), field(t('Echo'), echo))
  box.append(pair)

  // The volume envelope of every note of this channel, like the APU of a
  // Game Boy: each note starts at a level and sweeps up or down.
  const envOn = make('input')
  envOn.type = 'checkbox'
  envOn.checked = track.envelope.on
  envOn.addEventListener('change', () => {
    handlers?.begin()
    track.envelope.on = envOn.checked
    handlers?.commit()
  })
  const envStart = numberInput(track.envelope.start, 0, MAX_VOLUME)
  envStart.title = t('Start volume, from 0 to 15')
  envStart.addEventListener('change', () => {
    handlers?.begin()
    track.envelope.start = Math.min(MAX_VOLUME, Math.max(0, Math.round(Number(envStart.value) || 0)))
    envStart.value = String(track.envelope.start)
    handlers?.commit()
  })
  const envDir = selectOf(
    [
      { value: 'down', label: t('Down') },
      { value: 'up', label: t('Up') }
    ],
    track.envelope.direction
  )
  envDir.addEventListener('change', () => {
    handlers?.begin()
    track.envelope.direction = envDir.value as EnvelopeDirection
    handlers?.commit()
  })
  const envLen = numberInput(track.envelope.length, 0, MAX_ENVELOPE_LENGTH)
  envLen.title = t('Sweep steps, from 0 to {n}', { n: MAX_ENVELOPE_LENGTH })
  envLen.addEventListener('change', () => {
    handlers?.begin()
    track.envelope.length = Math.min(
      MAX_ENVELOPE_LENGTH,
      Math.max(0, Math.round(Number(envLen.value) || 0))
    )
    envLen.value = String(track.envelope.length)
    handlers?.commit()
  })
  box.append(make('h4', '', t('Volume envelope of each note')))
  box.append(field(t('Volume envelope'), envOn, 'Volume envelope'))
  const envPair = make('div', 'pair')
  envPair.append(
    field(t('Start volume'), envStart, 'Envelope start'),
    field(t('Direction'), envDir, 'Envelope direction')
  )
  box.append(envPair)
  box.append(field(t('Sweep steps'), envLen, 'Envelope steps'))
  box.append(
    make(
      'p',
      'muted small-text',
      t(
        'Every note of this channel starts at the start volume and sweeps up or down, like the volume envelope of a Game Boy. It shapes the plain waves underneath a voice, not the voice itself.'
      )
    )
  )

  // The pattern being written: how many bars, and the two buttons that copy it.
  const bars = numberInput(pattern.bars, 1, MAX_BARS)
  bars.dataset.field = 'Bars in this pattern'
  bars.addEventListener('change', () => {
    handlers?.begin()
    pattern.bars = Math.min(MAX_BARS, Math.max(1, Math.round(Number(bars.value) || 1)))
    bars.value = String(pattern.bars)
    const rows = patternRows(track, pattern)
    pattern.notes = fitNotes(pattern.notes, rows)
    handlers?.commit()
    draw()
  })
  box.append(make('h4', '', t('Pattern {n}', { n: shownPattern[trackIndex] + 1 })))
  box.append(field(t('Bars in this pattern'), bars))

  const patternActions = make('div', 'row')
  // Copy and paste are two steps on purpose: a pattern copied from one channel
  // can be written into another one, and that is the whole point of having both.
  const copyPattern = button('ghost small', t('Copy the pattern'))
  copyPattern.dataset.act = 'copy-pattern'
  copyPattern.addEventListener('click', () => {
    clipboard = clipOf(track, pattern)
    clipboardFrom = trackIndex
    draw()
  })
  const pastePattern = button('ghost small', t('Paste it here'))
  pastePattern.dataset.act = 'paste-pattern'
  pastePattern.disabled = clipboard === null
  pastePattern.addEventListener('click', () => {
    if (!clipboard) return
    handlers?.begin()
    pasteInto(track, pattern, clipboard)
    handlers?.commit()
    draw()
  })
  const removePattern = button('ghost small danger', t('Remove the pattern'))
  removePattern.disabled = track.patterns.length <= 1
  removePattern.addEventListener('click', () => {
    handlers?.begin()
    track.patterns = track.patterns.filter((one) => one !== pattern)
    shownPattern[trackIndex] = Math.max(0, Math.min(track.patterns.length - 1, shownPattern[trackIndex]))
    handlers?.commit()
    draw()
  })
  patternActions.append(copyPattern, pastePattern, removePattern)
  box.append(patternActions)
  if (clipboard) {
    box.append(make('p', 'muted small-text', t('Copied from channel {n}.', { n: clipboardFrom + 1 })))
  }
  box.append(
    make(
      'p',
      'muted small-text',
      t('The strip over the grid is the pattern: drag its right end to make it longer.')
    )
  )
  return box
}

function noteAboutGrid(): HTMLElement {
  return make(
    'p',
    'muted small-text',
    t(
      'Click a cell to write; drag to the right to make it longer; click it again to take it away. Arrows move, Enter writes, Page Up and Down change channel.'
    )
  )
}

function rolls(song: Song): HTMLElement {
  const wrap = make('div', 'music-rolls')
  const tools = make('div', 'roll-tools')
  const play = button('ghost small roll-play', t('Listen'))
  play.dataset.act = 'play'
  play.addEventListener('click', () => togglePlay(song, play))
  const wav = button('ghost small', t('Download a wave file'))
  wav.dataset.act = 'wave'
  wav.addEventListener('click', () => void saveWave(song, wav))
  const midiOut = button('ghost small', t('Export MIDI'))
  midiOut.dataset.act = 'export-midi'
  midiOut.title = t('Save this song as a standard MIDI file')
  midiOut.addEventListener('click', () => saveMidi(song, midiOut))
  const midiIn = button('ghost small', t('Import MIDI'))
  midiIn.dataset.act = 'import-midi'
  midiIn.title = t('Read a standard MIDI file into this song')
  midiIn.addEventListener('click', () => {
    const input = document.createElement('input')
    input.type = 'file'
    input.accept = '.mid,.midi,audio/midi'
    input.addEventListener('change', () => {
      const file = input.files?.[0]
      if (file) void loadMidi(file)
    })
    input.click()
  })
  const length = make('p', 'muted small-text', t('Note length: {rows}', { rows: brush }))
  const shorter = button('tiny', '−')
  shorter.title = t('Shorter notes')
  shorter.addEventListener('click', () => {
    brush = Math.max(1, brush - 1)
    draw()
  })
  const longer = button('tiny', '+')
  longer.title = t('Longer notes')
  longer.addEventListener('click', () => {
    brush = Math.min(16, brush + 1)
    draw()
  })
  tools.append(play, wav, midiOut, midiIn, make('span', 'grow'), length, shorter, longer)
  wrap.append(tools)

  const lanes = make('div', 'roll-lanes')
  lanes.dataset.act = 'lanes'
  wrap.append(lanes)
  drawLanesInto(lanes, song)
  return wrap
}

/** Rebuilds the four lanes: used when a pattern, a role or a metre changes. */
function drawLanes(): void {
  const song = current()
  const lanes = el('music-body').querySelector<HTMLElement>('[data-act="lanes"]')
  if (!song || !lanes) return
  drawLanesInto(lanes, song)
  drawNotes()
}

function drawLanesInto(lanes: HTMLElement, song: Song): void {
  lanes.replaceChildren()
  song.tracks.forEach((track, index) => lanes.append(laneBox(track, index)))
}

/** One track: its head with the patterns, and its grid. */
function laneBox(track: Track, index: number): HTMLElement {
  const box = make('div', `lane${index === trackIndex ? ' active' : ''}`)
  box.dataset.track = String(index)
  const head = make('div', 'lane-head')
  const name = button('lane-name', `${index + 1} · ${trackSummary(track)}`)
  name.dataset.act = 'pick-track'
  name.addEventListener('click', () => {
    trackIndex = index
    draw()
  })
  const patterns = make('div', 'pattern-tabs')
  track.patterns.forEach((_, at) => {
    const tab = button(`pattern-tab${at === shownPattern[index] ? ' active' : ''}`, String(at + 1))
    tab.title = t('Pattern {n}', { n: at + 1 })
    tab.addEventListener('click', () => {
      trackIndex = index
      shownPattern[index] = at
      draw()
    })
    patterns.append(tab)
  })
  const addPattern = button('pattern-tab plus', '+')
  addPattern.dataset.act = 'add-pattern'
  addPattern.disabled = track.patterns.length >= MAX_PATTERNS
  addPattern.title = t('Another pattern for this channel')
  addPattern.addEventListener('click', () => {
    handlers?.begin()
    track.patterns.push(emptyPattern(nextPatternId(track), track.patterns[0]?.bars ?? 2))
    shownPattern[index] = track.patterns.length - 1
    handlers?.commit()
    draw()
  })
  patterns.append(addPattern)
  head.append(name, patterns)

  if (track.role === 'melody') {
    const down = button('tiny', '◀')
    down.title = t('An octave lower')
    down.addEventListener('click', () => {
      bases[index] = Math.max(MIN_PITCH, bases[index] - 12)
      draw()
    })
    const up = button('tiny', '▶')
    up.title = t('An octave higher')
    up.addEventListener('click', () => {
      bases[index] = Math.min(MAX_PITCH - VISIBLE + 1, bases[index] + 12)
      draw()
    })
    const range = make('span', 'lane-range', `${pitchName(bases[index])}–${pitchName(topPitch(bases[index]))}`)
    const fit = button('tiny ghost', t('Fit'))
    fit.title = t('Show the notes of this channel')
    fit.addEventListener('click', () => {
      fitOctave(track, index)
      draw()
    })
    const cell = make('span', 'lane-cell', '')
    head.append(down, range, up, cell, fit)
  } else if (track.role === 'rhythm') {
    head.append(make('span', 'lane-range', t('Eight drums')))
    const cell = make('span', 'lane-cell', '')
    head.append(cell)
  } else {
    head.append(make('span', 'lane-range', t('Silent')))
  }
  box.append(head)

  if (track.role === 'silent') return box

  const pattern = shownOf(track, index)
  const rows = patternRows(track, pattern)
  const step = laneStep(track)
  box.append(rulerRow(track, pattern, index))
  const rowsBox = make('div', 'lane-rows')
  const keys = make('div', 'lane-keys')
  keys.style.gridAutoRows = `${step}px`
  const roll = make('div', 'lane-roll')
  roll.dataset.roll = String(index)
  roll.tabIndex = 0
  roll.style.height = `${laneRows(track) * step}px`
  // A line every row, a brighter one every beat and every bar of this track.
  const perBar = rowsPerBarRows(track)
  roll.style.backgroundImage =
    'linear-gradient(to right, var(--line) 0 1px, transparent 1px),' +
    ' linear-gradient(to right, rgba(255, 255, 255, 0.05) 0 1px, transparent 1px),' +
    ' linear-gradient(to right, rgba(255, 255, 255, 0.11) 0 1px, transparent 1px)'
  roll.style.backgroundSize = [
    `calc(100% / ${rows}) 100%`,
    `calc(100% / ${rows / 4}) 100%`,
    `calc(100% / ${Math.max(1, rows / perBar)}) 100%`
  ].join(', ')

  if (track.role === 'rhythm') {
    for (const drum of DRUMS) {
      keys.append(make('div', 'key drum', drumName(drum)))
      const row = make('div', 'grid-row')
      row.style.top = `${DRUMS.indexOf(drum) * step}px`
      row.style.height = `${step}px`
      roll.append(row)
    }
  } else {
    for (let at = VISIBLE - 1; at >= 0; at--) {
      const pitch = bases[index] + at
      const outside = !inScale(pitch, track.scale, track.scaleRoot)
      const key = make('div', `key${isBlack(pitch) ? ' black' : ''}${outside ? ' outside' : ''}`)
      key.textContent = pitch % 12 === 0 ? pitchName(pitch) : ''
      keys.append(key)
      const row = make('div', `grid-row${isBlack(pitch) ? ' black' : ''}${outside ? ' outside' : ''}`)
      row.style.top = `${(VISIBLE - 1 - at) * step}px`
      row.style.height = `${step}px`
      roll.append(row)
    }
  }
  const notes = make('div', 'lane-notes')
  roll.append(notes)
  roll.append(make('div', 'playhead'))
  roll.append(make('div', 'cursor-ring'))
  rowsBox.append(keys, roll)
  box.append(rowsBox)

  roll.addEventListener('pointerdown', (event) => startDrag(event, track, index, pattern))
  roll.addEventListener('pointermove', (event) => moveDrag(event, pattern))
  roll.addEventListener('pointerup', () => endDrag())
  roll.addEventListener('pointercancel', () => endDrag())
  return box
}

/**
 * The strip over a grid: the pattern itself, as long as it plays.
 *
 * The right end is a grip, and dragging it is the quick way to make a pattern
 * longer or shorter without going to a number field. The left end is a marker
 * and not a grip: a pattern starts where the one before it ends, or at the top
 * of the song, so there is nothing there to move.
 */
function rulerRow(track: Track, pattern: Pattern, index: number): HTMLElement {
  const row = make('div', 'lane-ruler-row')
  row.append(make('div', 'lane-ruler-pad', ''))
  const ruler = make('div', 'lane-ruler')
  ruler.dataset.ruler = String(index)
  ruler.style.backgroundSize = `calc(100% / ${Math.max(1, pattern.bars)}) 100%`

  const start = make('div', 'ruler-start')
  start.title = t('The pattern starts here: the strip begins where the one before it ends.')
  const count = make('span', 'ruler-count', t('Bars: {n}', { n: pattern.bars }))
  const end = make('div', 'ruler-end')
  end.dataset.act = 'resize-pattern'
  end.title = t('Drag to make this pattern longer or shorter')
  end.addEventListener('pointerdown', (event) => {
    event.preventDefault()
    end.setPointerCapture(event.pointerId)
    const width = Math.max(1, ruler.clientWidth)
    // The pixels of a bar as the strip is now: the strip does not move while a
    // person drags, it would lose the pointer halfway.
    const perBar = width / Math.max(1, pattern.bars)
    const left = ruler.getBoundingClientRect().left
    let want = pattern.bars
    const move = (moving: PointerEvent): void => {
      const bars = Math.max(1, Math.min(MAX_BARS, Math.round((moving.clientX - left) / perBar)))
      if (bars === want) return
      want = bars
      count.textContent = t('Bars: {n}', { n: bars })
      end.style.left = `${Math.min(width, bars * perBar)}px`
    }
    const finish = (): void => {
      end.removeEventListener('pointermove', move)
      end.removeEventListener('pointerup', finish)
      end.removeEventListener('pointercancel', finish)
      if (want === pattern.bars) return
      handlers?.begin()
      pattern.bars = want
      pattern.notes = fitNotes(pattern.notes, patternRows(track, pattern))
      handlers?.commit()
      draw()
    }
    end.addEventListener('pointermove', move)
    end.addEventListener('pointerup', finish)
    end.addEventListener('pointercancel', finish)
  })

  ruler.append(start, count, end)
  row.append(ruler)
  return row
}

/** How many rows a bar of this track takes, for the bar lines of the grid. */
function rowsPerBarRows(track: Track): number {
  return Math.max(1, patternRows(track, { id: '', bars: 1, notes: [] }))
}

// -------------------------------- the grid ----------------------------------

/** Where a point on a roll falls: a row, and a pitch or a drum. */
function where(
  event: PointerEvent,
  roll: HTMLElement,
  track: Track,
  pattern: Pattern,
  index: number
): { row: number; pitch: number; drum: DrumId | null } {
  const box = roll.getBoundingClientRect()
  const rows = patternRows(track, pattern)
  const step = laneStep(track)
  const share = Math.min(0.999, Math.max(0, (event.clientX - box.left) / box.width))
  const row = Math.min(rows - 1, Math.floor(share * rows))
  const down = Math.max(0, Math.floor((event.clientY - box.top) / step))
  if (track.role === 'rhythm') {
    return { row, pitch: 60, drum: DRUMS[Math.min(DRUMS.length - 1, down)] }
  }
  const raw = bases[index] + (VISIBLE - 1 - Math.min(VISIBLE - 1, down))
  return { row, pitch: raw, drum: null }
}

function startDrag(
  event: PointerEvent,
  track: Track,
  index: number,
  pattern: Pattern
): void {
  if (event.button !== 0) return
  event.preventDefault()
  const roll = event.currentTarget as HTMLElement
  roll.focus()
  trackIndex = index
  const rows = patternRows(track, pattern)
  const spot = where(event, roll, track, pattern, index)
  cursorRow = spot.row
  const existing =
    spot.drum === null
      ? pattern.notes.find(
          (one) =>
            one.drum === null &&
            one.pitch === snapToScale(spot.pitch, track.scale, track.scaleRoot) &&
            one.row <= spot.row &&
            spot.row < one.row + one.length
        )
      : pattern.notes.find(
          (one) =>
            one.drum === spot.drum && one.row <= spot.row && spot.row < one.row + one.length
        )
  handlers?.begin()
  if (existing) {
    pattern.notes = pattern.notes.filter((note) => note !== existing)
    handlers?.commit()
    drawNotes()
    return
  }
  const pitch =
    spot.drum === null ? snapToScale(spot.pitch, track.scale, track.scaleRoot) : spot.pitch
  if (spot.drum === null) cursorPitch = pitch
  placeNote(pattern, { row: spot.row, pitch, drum: spot.drum, length: brush }, rows)
  const made = pattern.notes.find(
    (one) =>
      one.row === spot.row &&
      (spot.drum === null ? one.drum === null && one.pitch === pitch : one.drum === spot.drum)
  )
  if (made) {
    // The change stays open: a stretch is one step of undo, not four.
    dragging = { note: made, pattern, rows }
    try {
      roll.setPointerCapture(event.pointerId)
    } catch {
      // A pointer the page does not own cannot be captured: the drag still
      // works, it simply stops at the window's edge.
    }
    if (spot.drum !== null) auditionDrum(spot.drum, track.volume)
    else auditionNote(track.instrument, pitch, track.volume, track.duty, track.voice)
  }
  drawNotes()
}

/** The row where the next note of the same line begins, or the end of the lane. */
function nextNoteRow(pattern: Pattern, note: Note, rows: number): number {
  let nearest = rows
  for (const other of pattern.notes) {
    if (other === note || other.drum !== note.drum) continue
    if (other.row > note.row) nearest = Math.min(nearest, other.row)
  }
  return nearest
}

function moveDrag(event: PointerEvent, pattern: Pattern): void {
  if (!dragging || dragging.pattern !== pattern) return
  const roll = event.currentTarget as HTMLElement
  const box = roll.getBoundingClientRect()
  const share = Math.min(1, Math.max(0, (event.clientX - box.left) / box.width))
  const wanted = stretchedLength(dragging.note, share * dragging.rows, dragging.rows)
  // A line plays one note at a time: the stretch stops where the next note of
  // the line begins, exactly as a note put by hand is cut short.
  const limit = nextNoteRow(pattern, dragging.note, dragging.rows)
  const length = Math.max(1, Math.min(wanted, limit - dragging.note.row))
  if (length === dragging.note.length) return
  dragging.note.length = length
  drawNotes()
}

function endDrag(): void {
  if (!dragging) return
  dragging = null
  handlers?.commit()
}

/** Redraws the notes of every lane, leaving the rest of the window alone. */
function drawNotes(): void {
  const song = current()
  if (!song) return
  const body = el('music-body')
  song.tracks.forEach((track, index) => {
    const roll = body.querySelector<HTMLElement>(`[data-roll="${index}"]`)
    if (!roll) return
    const layer = roll.querySelector<HTMLElement>('.lane-notes')
    if (!layer) return
    const pattern = shownOf(track, index)
    const rows = patternRows(track, pattern)
    const step = laneStep(track)
    layer.replaceChildren()
    let above = 0
    let below = 0
    for (const note of pattern.notes) {
      let top = -1
      if (track.role === 'rhythm') {
        const at = DRUMS.indexOf(note.drum ?? 'kick')
        if (at >= 0) top = at * step
      } else {
        const at = note.pitch - bases[index]
        if (at >= VISIBLE) above += 1
        else if (at < 0) below += 1
        else top = (VISIBLE - 1 - at) * step
      }
      if (top < 0) continue
      const div = make('div', 'note')
      div.style.left = `${(note.row / rows) * 100}%`
      div.style.width = `${(note.length / rows) * 100}%`
      div.style.top = `${top}px`
      div.style.height = `${step}px`
      layer.append(div)
    }
    // A note off the top or the bottom is not lost, and the channel says so.
    const range = roll.closest('.lane')?.querySelector<HTMLElement>('.lane-range')
    if (range && track.role === 'melody') {
      const base = bases[index]
      const marks = [above ? `↑${above}` : '', below ? `↓${below}` : ''].filter(Boolean)
      const said = `${pitchName(base)}–${pitchName(topPitch(base))}${marks.length ? ' ' + marks.join(' ') : ''}`
      if (range.textContent !== said) range.textContent = said
    }
    const cell = roll.closest('.lane')?.querySelector<HTMLElement>('.lane-cell')
    if (cell) {
      const position = musicPositions()?.[index]
      const playing = musicPlaying()?.id === song.id && position
      const said =
        index === trackIndex
          ? track.role === 'rhythm'
            ? `${cursorRow + 1}`
            : `${pitchName(cursorPitch)} · ${cursorRow + 1}`
          : ''
      const live = playing ? `▶ ${position.pattern + 1}` : ''
      const text = [said, live].filter(Boolean).join('  ')
      if (cell.textContent !== text) cell.textContent = text
    }
    const ring = roll.querySelector<HTMLElement>('.cursor-ring')
    if (ring) {
      const step = laneStep(track)
      const at = track.role === 'rhythm' ? -1 : cursorPitch - bases[index]
      const shownCursor = index === trackIndex && at >= 0 && at < VISIBLE
      ring.classList.toggle('hidden', !shownCursor)
      if (shownCursor) {
        ring.style.left = `${(cursorRow / rows) * 100}%`
        ring.style.width = `${100 / rows}%`
        ring.style.top = `${(VISIBLE - 1 - at) * step}px`
        ring.style.height = `${step}px`
      }
    }
  })
  drawPlayheads()
}

/** One amber line per lane, each on its own metre: that is what polymeter looks like. */
function drawPlayheads(): void {
  const song = current()
  if (!song) return
  const positions = musicPositions()
  const body = el('music-body')
  song.tracks.forEach((track, index) => {
    const roll = body.querySelector<HTMLElement>(`[data-roll="${index}"]`)
    const head = roll?.querySelector<HTMLElement>('.playhead')
    if (!roll || !head) return
    const position = positions?.[index]
    const playing = musicPlaying()?.id === song.id
    if (!playing || !position || position.pattern !== shownPattern[index]) {
      head.style.left = '0%'
      head.classList.add('hidden')
      return
    }
    head.classList.remove('hidden')
    const pattern = shownOf(track, index)
    const total = patternRows(track, pattern) * (60 / song.bpm / 4)
    head.style.left = `${Math.min(100, (position.offset / Math.max(0.001, total)) * 100)}%`
  })
}

// ------------------------------- the keyboard --------------------------------

/**
 * The keys of the grid. Called from the window handler, and only when the focus
 * is on a roll: a field with the cursor in it keeps its letters.
 */
export function musicKeys(event: KeyboardEvent, target: HTMLElement): boolean {
  const song = current()
  if (!song || !target.dataset.roll) return false
  const index = Number(target.dataset.roll)
  if (!Number.isFinite(index)) return false
  trackIndex = index
  const track = song.tracks[index]
  if (!track || track.role === 'silent') return false
  const pattern = shownOf(track, index)
  const rows = patternRows(track, pattern)
  cursorRow = Math.min(cursorRow, rows - 1)
  switch (event.code) {
    case 'ArrowLeft':
      cursorRow = Math.max(0, cursorRow - 1)
      break
    case 'ArrowRight':
      cursorRow = Math.min(rows - 1, cursorRow + 1)
      break
    case 'ArrowDown':
      if (track.role === 'rhythm') break
      cursorPitch = Math.max(bases[index], cursorPitch - 1)
      break
    case 'ArrowUp':
      if (track.role === 'rhythm') break
      cursorPitch = Math.min(topPitch(bases[index]), cursorPitch + 1)
      break
    case 'PageDown':
      trackIndex = Math.min(song.tracks.length - 1, index + 1)
      draw()
      break
    case 'PageUp':
      trackIndex = Math.max(0, index - 1)
      draw()
      break
    case 'Enter':
    case 'NumpadEnter':
    case 'Space': {
      handlers?.begin()
      if (track.role === 'rhythm') {
        const drum = DRUMS[Math.min(DRUMS.length - 1, Math.floor(cursorRow / 4) % DRUMS.length)]
        placeNote(pattern, { row: cursorRow, drum, length: 1 }, rows)
        auditionDrum(drum, track.volume)
      } else {
        const pitch = snapToScale(cursorPitch, track.scale, track.scaleRoot)
        placeNote(pattern, { row: cursorRow, pitch, drum: null, length: brush }, rows)
        auditionNote(track.instrument, pitch, track.volume, track.duty, track.voice)
      }
      handlers?.commit()
      break
    }
    case 'Delete':
    case 'Backspace': {
      const note =
        track.role === 'rhythm'
          ? pattern.notes.find((one) => one.row === cursorRow && one.drum !== null)
          : pattern.notes.find(
              (one) => one.row === cursorRow && one.drum === null && one.pitch === cursorPitch
            )
      if (!note) return true
      handlers?.begin()
      pattern.notes = pattern.notes.filter((one) => one !== note)
      handlers?.commit()
      break
    }
    default:
      return false
  }
  drawNotes()
  return true
}

// -------------------------------- the sound ---------------------------------

function togglePlay(song: Song, control: HTMLButtonElement): void {
  if (musicPlaying()?.id === song.id) {
    stopMusic()
    control.textContent = t('Listen')
    stopTicking()
    return
  }
  for (let index = 0; index < song.tracks.length; index++) shownPattern[index] = 0
  drawLanes()
  startMusic(song, song.loop)
  control.textContent = t('Stop')
  startTicking(song, control)
}

/** Follows the song: the playheads walk, and the patterns follow what is playing. */
function startTicking(song: Song, control: HTMLButtonElement): void {
  stopTicking()
  const step = (): void => {
    pumpMusic()
    if (musicPlaying()?.id !== song.id) {
      control.textContent = t('Listen')
      stopTicking()
      drawPlayheads()
      return
    }
    const positions = musicPositions()
    let changed = false
    song.tracks.forEach((track, index) => {
      const position = positions?.[index]
      if (!position) return
      if (position.pattern !== shownPattern[index]) {
        shownPattern[index] = Math.min(position.pattern, track.patterns.length - 1)
        changed = true
      }
    })
    if (changed) drawLanes()
    else drawPlayheads()
    animation = requestAnimationFrame(step)
  }
  animation = requestAnimationFrame(step)
}

function stopTicking(): void {
  if (!animation) return
  cancelAnimationFrame(animation)
  animation = 0
}

async function saveWave(song: Song, control: HTMLButtonElement): Promise<void> {
  control.disabled = true
  const label = control.textContent
  control.textContent = t('Writing the file…')
  try {
    const blob = await renderWav(song)
    const url = URL.createObjectURL(blob)
    const link = document.createElement('a')
    link.href = url
    link.download = `${song.name.replace(/[^\w\- ]+/g, '').trim() || 'song'}.wav`
    link.rel = 'noopener'
    link.click()
    setTimeout(() => URL.revokeObjectURL(url), 4000)
    control.textContent = t('Saved')
  } catch {
    control.textContent = t('That did not work')
  } finally {
    control.disabled = false
    setTimeout(() => {
      control.textContent = label
    }, 1500)
  }
}

/** Writes the song as a standard MIDI file, format 1, and downloads it. */
function saveMidi(song: Song, control: HTMLButtonElement): void {
  const blob = new Blob([songToMidi(song) as BlobPart], { type: 'audio/midi' })
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = `${song.name.replace(/[^\w\- ]+/g, '').trim() || 'song'}.mid`
  link.rel = 'noopener'
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 4000)
  control.textContent = t('Saved')
  setTimeout(() => {
    control.textContent = t('Export MIDI')
  }, 1500)
}

/** Reads a standard MIDI file into the song being edited. */
async function loadMidi(file: File): Promise<void> {
  const bytes = new Uint8Array(await file.arrayBuffer())
  let parsed
  try {
    parsed = parseMidi(bytes)
  } catch (error) {
    handlers?.notice(error instanceof MidiError ? error.message : t('That file could not be read.'))
    return
  }
  const infos = midiTrackInfos(parsed)
  let chosen: number[]
  if (infos.length > MAX_TRACKS) {
    const picked = await pickMidiTracks(infos)
    if (!picked) return
    chosen = picked
  } else {
    chosen = infos.map((info) => info.index)
  }
  const { song, warnings } = midiToSong(parsed, chosen)
  const target = current()
  if (!target) return
  handlers?.begin()
  // The name, colours and loop stay the editor's: only the notes come in.
  target.bpm = song.bpm
  target.tracks = song.tracks
  handlers?.commit()
  // The imported song can have fewer channels than the one that was open: the
  // channel on show has to come back inside it, or every later draw reads past
  // the end of the list.
  if (trackIndex >= target.tracks.length) trackIndex = target.tracks.length - 1
  if (trackIndex < 0) trackIndex = 0
  fitChannels(target)
  draw()
  handlers?.notice(warnings.length ? warnings.join(' ') : t('Song imported.'))
}

/** A MIDI file with more tracks than a song can hold: choose which ones come in. */
function pickMidiTracks(infos: MidiTrackInfo[]): Promise<number[] | null> {
  return new Promise((resolve) => {
    const overlay = make('div', 'overlay')
    const dialog = make('div', 'dialog midi-pick')
    dialog.append(make('h2', '', t('This file has more tracks than a song can hold')))
    dialog.append(
      make(
        'p',
        'muted',
        t('Choose up to {max}: the drum track plus melody tracks.', { max: MAX_TRACKS })
      )
    )
    const list = make('div', 'song-list')
    const boxes: HTMLInputElement[] = []
    for (const info of infos) {
      const row = make('label', 'pick-row')
      const box = make('input') as HTMLInputElement
      box.type = 'checkbox'
      box.checked = info.drum || boxes.length < MAX_TRACKS - 1
      box.addEventListener('change', () => {
        const on = boxes.filter((entry) => entry.checked)
        if (on.length > MAX_TRACKS) box.checked = false
      })
      boxes.push(box)
      const label = make(
        'span',
        'pick-name',
        `${info.name || t('Track {n}', { n: info.index + 1 })} — ${
          info.drum ? t('drums') : t('{notes} notes', { notes: info.notes })
        }`
      )
      row.append(box, label)
      list.append(row)
    }
    dialog.append(list)
    const row = make('div', 'row')
    const ok = button('primary', t('Import'))
    ok.addEventListener('click', () => {
      const chosen = boxes
        .map((box, at) => (box.checked ? infos[at].index : -1))
        .filter((index) => index >= 0)
      overlay.remove()
      resolve(chosen.length ? chosen : null)
    })
    const cancel = button('ghost', t('Cancel'))
    cancel.addEventListener('click', () => {
      overlay.remove()
      resolve(null)
    })
    row.append(ok, cancel)
    dialog.append(row)
    overlay.append(dialog)
    overlay.addEventListener('click', (event) => {
      if (event.target === overlay) {
        overlay.remove()
        resolve(null)
      }
    })
    document.body.append(overlay)
  })
}

/** Leaving the window stops the music: it belongs to the world, not to a dialog. */
export function stopMusicWindow(): void {
  stopTicking()
  stopMusic()
  dragging = null
  taps = []
}

// ------------------------------- the names ----------------------------------

/** What a tone is called in the list. */
export function toneName(tone: ToneId): string {
  if (tone === 'warm') return t('Warm')
  if (tone === 'bright') return t('Bright')
  if (tone === 'thin') return t('Thin')
  return t('Off')
}

export function motionName(motion: MotionId): string {
  if (motion === 'vibrato') return t('Vibrato')
  if (motion === 'tremolo') return t('Tremolo')
  if (motion === 'chorus') return t('Chorus')
  return t('Off')
}

export function echoName(echo: EchoId): string {
  if (echo === 'little') return t('A little')
  if (echo === 'much') return t('A lot')
  return t('Off')
}

export function colourName(colour: ColourId): string {
  if (colour === 'warm') return t('Warm')
  if (colour === 'drive') return t('Drive')
  if (colour === 'crush') return t('Crush')
  return t('Off')
}

export function mediaName(media: MediaId): string {
  if (media === 'tape') return t('Tape')
  if (media === 'radio') return t('Radio')
  if (media === 'vinyl') return t('Vinyl')
  return t('Off')
}

/** How long a track takes to come round, for the window and the tests. */
export function laneLength(song: Song, track: Track): number {
  return trackSeconds(song, track)
}
