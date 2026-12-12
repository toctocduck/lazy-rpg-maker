// The music window: four channels on a grid, and the buttons that play them.
//
// The grid is the trade standard, two of them at once: time runs left to right
// and pitch bottom to top, so a track reads like a piano roll, and the four
// tracks stand one under the other, so a bar reads like the page of a tracker.
// Everything is drawn with elements, not on a canvas, because a note has to be
// clickable, draggable and reachable by the keyboard.

import type { Project } from '../../shared/doc'
import { englishOf, t } from '../../shared/i18n'
import {
  DUTIES,
  MAX_BPM,
  MAX_PITCH,
  MAX_ROWS,
  MAX_SONGS,
  MAX_VOLUME,
  MIN_BPM,
  MIN_PITCH,
  MIN_ROWS,
  fitNotes,
  pitchName,
  placeNote,
  songSeconds,
  sortNotes,
  stretchedLength,
  voiceOf,
  type Duty,
  type Note,
  type Song,
  type Track,
  type VoiceId
} from '../../shared/music'
import {
  auditionNote,
  musicPlaying,
  musicPosition,
  pumpMusic,
  renderWav,
  startMusic,
  stopMusic
} from '../../shared/sound'

/** What the window cannot do by itself: history, and the list of songs. */
export interface MusicHandlers {
  begin(): void
  commit(): void
  addSong(): void
  duplicateSong(id: string): void
  removeSong(id: string): void
}

/** How many semitones of a channel are on screen at once: one octave. */
const VISIBLE = 12
/** How tall one semitone is, in pixels. */
const STEP = 9
/** Where each channel starts looking, so the four do not all show C4. */
const BASES = [60, 48, 36, 84]

let shown: Project | null = null
let handlers: MusicHandlers | null = null
let songId: string | null = null
let trackIndex = 0
let cursorRow = 0
let cursorPitch = 60
/** How long a note made with a click is, in rows. */
let brush = 1
let bases = [...BASES]
let animation = 0
let dragging: { note: Note; track: Track } | null = null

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

function field(text: string, control: HTMLElement): HTMLLabelElement {
  const label = make('label', 'field')
  control.dataset.field = englishOf(text)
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

function selectOf(
  options: Array<{ value: string; label: string }>,
  value: string
): HTMLSelectElement {
  const select = make('select')
  for (const option of options) {
    const node = make('option', '', option.label)
    node.value = option.value
    select.append(node)
  }
  select.value = value
  return select
}

/** The song the window is showing, or the first one there is. */
function current(): Song | null {
  if (!shown) return null
  const found = shown.music.songs.find((song) => song.id === songId)
  if (found) return found
  return shown.music.songs[0] ?? null
}

function lane(track: number): VoiceId {
  return voiceOf(track)
}

function laneName(track: number): string {
  const voice = lane(track)
  if (voice === 'pulse1') return t('Pulse 1')
  if (voice === 'pulse2') return t('Pulse 2')
  if (voice === 'triangle') return t('Triangle')
  return t('Noise')
}

function isBlack(pitch: number): boolean {
  return [1, 3, 6, 8, 10].includes(((pitch % 12) + 12) % 12)
}

/** What an empty channel has to say for itself in the list of channels. */
function trackSummary(track: Track): string {
  const count = track.notes.length
  if (!count) return t('No notes')
  return count === 1 ? t('1 note') : t('{count} notes', { count })
}

// ------------------------------- the window ----------------------------------

export function buildMusic(project: Project, next: MusicHandlers): void {
  shown = project
  handlers = next
  const song = current()
  songId = song ? song.id : null
  if (song) {
    if (!song.tracks.some((track, index) => index === trackIndex && track.notes.length)) {
      trackIndex = Math.max(
        0,
        song.tracks.findIndex((track) => track.notes.length > 0)
      )
    }
    cursorPitch = Math.min(topPitch(bases[trackIndex]), Math.max(bases[trackIndex], cursorPitch))
    cursorRow = Math.min(song.rows - 1, cursorRow)
    // A channel whose notes are all off the screen is a channel that looks
    // empty: the window opens looking at them.
    for (let index = 0; index < song.tracks.length; index++) fitOctave(song.tracks[index], index)
  }
  draw()
}

/** Moves a channel's window so the notes it has are on the screen. */
function fitOctave(track: Track, index: number): void {
  if (!track.notes.length) return
  const low = Math.min(...track.notes.map((note) => note.pitch))
  const high = Math.max(...track.notes.map((note) => note.pitch))
  if (low >= bases[index] && high <= topPitch(bases[index])) return
  const middle = Math.round((low + high) / 2) - Math.floor(VISIBLE / 2)
  bases[index] = Math.max(MIN_PITCH, Math.min(MAX_PITCH - VISIBLE + 1, middle))
}

/** The top note of a channel's window: an octave above its bottom. */
function topPitch(base: number): number {
  return base + VISIBLE - 1
}

function draw(): void {
  const body = el('music-body')
  const song = current()
  body.replaceChildren()
  if (!song) {
    body.append(
      make(
        'p',
        'muted',
        t('No songs yet. Make one: a melody of four channels, from silence.')
      )
    )
    const add = button('ghost small', t('New song'))
    add.addEventListener('click', () => handlers?.addSong())
    body.append(add)
    return
  }
  const side = make('aside', 'music-side')
  side.append(songList(), songFields(song), mixer(song))
  side.append(
    make(
      'p',
      'muted small-text',
      t(
        'Click a cell to write a note; drag to the right to make it longer. Arrows move, Enter writes, Page Up and Down change channel.'
      )
    )
  )
  body.append(side, rolls(song))
  // The notes are drawn from the data every time, so a change of octave, of
  // rows or of volume lands on the grid without a second code path.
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
  add.addEventListener('click', () => handlers?.addSong())
  const copy = button('ghost small', t('Copy'))
  copy.disabled = project.music.songs.length >= MAX_SONGS
  copy.addEventListener('click', () => {
    const song = current()
    if (song) handlers?.duplicateSong(song.id)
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

  const speed = numberInput(song.bpm, MIN_BPM, MAX_BPM)
  speed.dataset.field = 'Speed'
  speed.addEventListener('change', () => {
    handlers?.begin()
    song.bpm = Math.min(MAX_BPM, Math.max(MIN_BPM, Math.round(Number(speed.value) || 120)))
    speed.value = String(song.bpm)
    handlers?.commit()
    draw()
  })
  const rows = numberInput(song.rows, MIN_ROWS, MAX_ROWS)
  rows.dataset.field = 'Rows'
  rows.addEventListener('change', () => {
    handlers?.begin()
    song.rows = Math.min(MAX_ROWS, Math.max(MIN_ROWS, Math.round(Number(rows.value) || 32)))
    rows.value = String(song.rows)
    for (const track of song.tracks) track.notes = fitNotes(track.notes, song.rows)
    handlers?.commit()
    draw()
  })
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
  // The helper in the corner knows these two by name: "Rows" alone would send it
  // to the size of the map.
  speed.dataset.field = 'Song speed'
  rows.dataset.field = 'Song rows'
  const numbers = make('div', 'pair')
  numbers.append(field(t('Speed'), speed), field(t('Rows'), rows))
  box.append(numbers, field(t('Loop'), loop))

  const length = make('p', 'muted', t('{seconds} seconds long', { seconds: songSeconds(song).toFixed(1) }))
  box.append(length)
  return box
}

function mixer(song: Song): HTMLElement {
  const box = make('div', 'music-mixer')
  box.append(make('h3', '', t('Channels')))
  song.tracks.forEach((track, index) => {
    const row = make('div', 'mix-row')
    const pick = button(`mix-name${index === trackIndex ? ' active' : ''}`, laneName(index))
    pick.addEventListener('click', () => {
      trackIndex = index
      draw()
    })
    const volume = numberInput(track.volume, 0, MAX_VOLUME)
    volume.dataset.field = `Volume ${index + 1}`
    volume.title = t('Volume, from 0 to 15')
    volume.addEventListener('change', () => {
      handlers?.begin()
      track.volume = Math.min(MAX_VOLUME, Math.max(0, Math.round(Number(volume.value) || 0)))
      volume.value = String(track.volume)
      handlers?.commit()
      drawNotes()
    })
    row.append(pick, volume)
    if (index < 2) {
      const duty = selectOf(
        DUTIES.map((value) => ({ value: String(value), label: `${value}%` })),
        String(track.duty)
      )
      duty.title = t('The shape of the wave')
      duty.addEventListener('change', () => {
        handlers?.begin()
        track.duty = Number(duty.value) as Duty
        handlers?.commit()
      })
      row.append(duty)
    }
    const summary = make('span', 'muted small-text', trackSummary(track))
    row.append(summary)
    box.append(row)
  })
  return box
}

function rolls(song: Song): HTMLElement {
  const wrap = make('div', 'music-rolls')
  const tools = make('div', 'roll-tools')
  const play = button('ghost small roll-play', t('Play'))
  play.dataset.act = 'play'
  play.addEventListener('click', () => togglePlay(song, play))
  const wav = button('ghost small', t('Download a wave file'))
  wav.dataset.act = 'wave'
  wav.addEventListener('click', () => void saveWave(song, wav))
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
  tools.append(play, wav, make('span', 'grow'), length, shorter, longer)
  wrap.append(tools)

  song.tracks.forEach((track, index) => {
    wrap.append(laneBox(song, track, index))
  })
  return wrap
}

/** One channel: its name, the octave it is looking at, and the grid. */
function laneBox(song: Song, track: Track, index: number): HTMLElement {
  const box = make('div', `lane${index === trackIndex ? ' active' : ''}`)
  box.dataset.track = String(index)
  const head = make('div', 'lane-head')
  const name = make('span', 'lane-name', laneName(index))
  const down = button('tiny', '◀')
  down.title = t('An octave lower')
  const up = button('tiny', '▶')
  up.title = t('An octave higher')
  const range = make(
    'span',
    'lane-range',
    `${pitchName(bases[index])}–${pitchName(topPitch(bases[index]))}`
  )
  const cell = make('span', 'lane-cell', '')
  const fit = button('tiny ghost', t('Fit'))
  fit.title = t('Show the notes of this channel')
  fit.addEventListener('click', () => {
    fitOctave(track, index)
    draw()
  })
  down.addEventListener('click', () => {
    bases[index] = Math.max(MIN_PITCH, bases[index] - 12)
    draw()
  })
  up.addEventListener('click', () => {
    bases[index] = Math.min(MAX_PITCH - VISIBLE + 1, bases[index] + 12)
    draw()
  })
  head.append(name, down, range, up, cell, fit)
  box.append(head)

  const rows = make('div', 'lane-rows')
  const keys = make('div', 'lane-keys')
  const roll = make('div', 'lane-roll')
  roll.dataset.roll = String(index)
  roll.tabIndex = 0
  // A line every row, a brighter one every beat: the count of rows is a
  // setting, so the grid is measured here and not written in the stylesheet.
  roll.style.backgroundImage =
    'linear-gradient(to right, var(--line) 0 1px, transparent 1px),' +
    ' linear-gradient(to right, rgba(255, 255, 255, 0.05) 0 1px, transparent 1px)'
  roll.style.backgroundSize = `calc(100% / ${Math.max(1, song.rows / 4)}) 100%, calc(100% / ${song.rows}) 100%`
  const base = bases[index]
  for (let step = VISIBLE - 1; step >= 0; step--) {
    const pitch = base + step
    // Only the Cs are named: twelve labels ten pixels apart would be a wall.
    const name = pitch % 12 === 0 ? pitchName(pitch) : ''
    const key = make('div', `key${isBlack(pitch) ? ' black' : ''}`, name)
    keys.append(key)
    const row = make('div', `grid-row${isBlack(pitch) ? ' black' : ''}`)
    row.style.top = `${(VISIBLE - 1 - step) * STEP}px`
    row.style.height = `${STEP}px`
    roll.append(row)
  }
  const notes = make('div', 'lane-notes')
  roll.append(notes)
  const playhead = make('div', 'playhead')
  roll.append(playhead)
  const ring = make('div', 'cursor-ring')
  roll.append(ring)
  rows.append(keys, roll)
  box.append(rows)

  roll.addEventListener('pointerdown', (event) => startDrag(event, song, track, index, roll))
  roll.addEventListener('pointermove', (event) => moveDrag(event, song, roll))
  roll.addEventListener('pointerup', () => endDrag())
  roll.addEventListener('pointercancel', () => endDrag())
  return box
}

// -------------------------------- the grid ----------------------------------

/** Where a point on a roll falls, in rows and pitches. */
function where(
  event: PointerEvent,
  roll: HTMLElement,
  song: Song,
  index: number
): { row: number; pitch: number } {
  const box = roll.getBoundingClientRect()
  const share = Math.min(0.999, Math.max(0, (event.clientX - box.left) / box.width))
  const row = Math.min(song.rows - 1, Math.floor(share * song.rows))
  const down = Math.min(VISIBLE - 1, Math.max(0, Math.floor((event.clientY - box.top) / STEP)))
  return { row, pitch: bases[index] + (VISIBLE - 1 - down) }
}

function startDrag(
  event: PointerEvent,
  song: Song,
  track: Track,
  index: number,
  roll: HTMLElement
): void {
  if (event.button !== 0) return
  event.preventDefault()
  roll.focus()
  trackIndex = index
  const spot = where(event, roll, song, index)
  cursorRow = spot.row
  cursorPitch = spot.pitch
  const existing = track.notes.find((note) => note.row === spot.row && note.pitch === spot.pitch)
  handlers?.begin()
  if (existing) {
    track.notes = track.notes.filter((note) => note !== existing)
    handlers?.commit()
    drawNotes()
    return
  }
  placeNote(track, spot.row, spot.pitch, brush, song.rows)
  const made = track.notes.find((note) => note.row === spot.row && note.pitch === spot.pitch)
  if (made) {
    // The change stays open: a stretch is one step of undo, not four.
    dragging = { note: made, track }
    try {
      roll.setPointerCapture(event.pointerId)
    } catch {
      // A pointer the page does not own (a test, a pen that left) cannot be
      // captured. The drag still works, it simply stops at the window's edge.
    }
    auditionNote(lane(index), spot.pitch, track.volume, track.duty)
  }
  drawNotes()
}

function moveDrag(event: PointerEvent, song: Song, roll: HTMLElement): void {
  if (!dragging) return
  const box = roll.getBoundingClientRect()
  const share = Math.min(1, Math.max(0, (event.clientX - box.left) / box.width))
  const length = stretchedLength(dragging.note, share * song.rows, song.rows)
  if (length === dragging.note.length) return
  dragging.note.length = length
  dragging.track.notes = sortNotes(dragging.track.notes)
  drawNotes()
}

function endDrag(): void {
  if (!dragging) return
  dragging = null
  handlers?.commit()
}

/** Redraws the notes of every channel, leaving the rest of the window alone. */
function drawNotes(): void {
  const song = current()
  const project = shown
  if (!song || !project) return
  const body = el('music-body')
  song.tracks.forEach((track, index) => {
    const roll = body.querySelector<HTMLElement>(`[data-roll="${index}"]`)
    if (!roll) return
    const layer = roll.querySelector<HTMLElement>('.lane-notes')
    if (!layer) return
    layer.replaceChildren()
    const base = bases[index]
    let above = 0
    let below = 0
    for (const note of track.notes) {
      const step = note.pitch - base
      if (step >= VISIBLE) {
        above += 1
        continue
      }
      if (step < 0) {
        below += 1
        continue
      }
      const div = make('div', 'note')
      div.style.left = `${(note.row / song.rows) * 100}%`
      div.style.width = `${(note.length / song.rows) * 100}%`
      div.style.top = `${(VISIBLE - 1 - step) * STEP}px`
      div.style.height = `${STEP}px`
      layer.append(div)
    }
    // A note off the top or the bottom is not lost, and the channel says so.
    const range = roll.closest('.lane')?.querySelector<HTMLElement>('.lane-range')
    if (range) {
      const marks = [above ? `↑${above}` : '', below ? `↓${below}` : ''].filter(Boolean)
      const said = `${pitchName(base)}–${pitchName(topPitch(base))}${marks.length ? ' ' + marks.join(' ') : ''}`
      if (range.textContent !== said) range.textContent = said
    }
    const head = roll.closest('.lane')?.querySelector<HTMLElement>('.lane-cell')
    if (head) {
      const said = index === trackIndex ? `${pitchName(cursorPitch)} · ${cursorRow + 1}` : ''
      if (head.textContent !== said) head.textContent = said
    }
    const ring = roll.querySelector<HTMLElement>('.cursor-ring')
    if (ring) {
      const step = cursorPitch - base
      const shownCursor = index === trackIndex && step >= 0 && step < VISIBLE
      ring.classList.toggle('hidden', !shownCursor)
      if (shownCursor) {
        ring.style.left = `${(cursorRow / song.rows) * 100}%`
        ring.style.width = `${100 / song.rows}%`
        ring.style.top = `${(VISIBLE - 1 - step) * STEP}px`
        ring.style.height = `${STEP}px`
      }
    }
  })
  const side = body.querySelector<HTMLElement>('.music-mixer')
  if (side) {
    const summaries = side.querySelectorAll<HTMLElement>('.mix-row .small-text')
    song.tracks.forEach((track, index) => {
      const node = summaries[index]
      if (node) node.textContent = trackSummary(track)
    })
  }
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
  if (!track) return false
  switch (event.code) {
    case 'ArrowLeft':
      cursorRow = Math.max(0, cursorRow - 1)
      break
    case 'ArrowRight':
      cursorRow = Math.min(song.rows - 1, cursorRow + 1)
      break
    case 'ArrowDown':
      cursorPitch = Math.max(bases[index], cursorPitch - 1)
      if (cursorPitch < bases[index]) cursorPitch = bases[index]
      break
    case 'ArrowUp':
      cursorPitch = Math.min(topPitch(bases[index]), cursorPitch + 1)
      break
    case 'PageDown':
      trackIndex = Math.min(3, index + 1)
      focusLane(trackIndex)
      break
    case 'PageUp':
      trackIndex = Math.max(0, index - 1)
      focusLane(trackIndex)
      break
    case 'Enter':
    case 'NumpadEnter':
    case 'Space': {
      handlers?.begin()
      placeNote(track, cursorRow, cursorPitch, brush, song.rows)
      handlers?.commit()
      auditionNote(lane(index), cursorPitch, track.volume, track.duty)
      break
    }
    case 'Delete':
    case 'Backspace': {
      const note = track.notes.find(
        (one) => one.row === cursorRow && one.pitch === cursorPitch
      )
      if (!note) return true
      handlers?.begin()
      track.notes = track.notes.filter((one) => one !== note)
      handlers?.commit()
      break
    }
    default:
      return false
  }
  drawNotes()
  return true
}

function focusLane(track: number): void {
  const roll = el('music-body').querySelector<HTMLElement>(`[data-roll="${track}"]`)
  roll?.focus()
}

// -------------------------------- the sound ---------------------------------

function togglePlay(song: Song, control: HTMLButtonElement): void {
  if (musicPlaying()?.id === song.id) {
    stopMusic()
    control.textContent = t('Play')
    stopTicking()
    return
  }
  startMusic(song, song.loop)
  control.textContent = t('Stop')
  startTicking(song, control)
}

/** Moves the playhead along the grid while the song sounds. */
function startTicking(song: Song, control: HTMLButtonElement): void {
  stopTicking()
  const body = el('music-body')
  const step = (): void => {
    pumpMusic()
    if (musicPlaying()?.id !== song.id || !song.loop && (musicPosition() ?? 0) >= songSeconds(song)) {
      control.textContent = t('Play')
      for (const head of body.querySelectorAll<HTMLElement>('.playhead')) head.style.left = '0%'
      animation = 0
      return
    }
    const at = musicPosition()
    const share = at === null ? 0 : at / Math.max(0.001, songSeconds(song))
    for (const head of body.querySelectorAll<HTMLElement>('.playhead')) {
      head.style.left = `${Math.min(100, share * 100)}%`
    }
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

/** Leaving the window stops the music: it belongs to the world, not to a dialog. */
export function stopMusicWindow(): void {
  stopTicking()
  stopMusic()
  dragging = null
}
