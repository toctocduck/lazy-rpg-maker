// The list of songs, given a window of its own: a scene asks which tune starts
// with it, and the rules ask which tune a new game hums. One list for both, so
// there is one place where a song can be heard before it is chosen.

import type { Project } from '../../shared/doc'
import { t } from '../../shared/i18n'
import { songSeconds } from '../../shared/music'
import { musicPlaying, startMusic, stopMusic } from '../../shared/sound'

export interface SongPickOptions {
  /** The question, in one line. */
  title: string
  /** What the answer means, under the question. */
  note: string
  /** The label of the "no song" row, or null when one has to be chosen. */
  none: string | null
  /** The song that is chosen now, if any. */
  current: string | null
  onPick(id: string | null): void
}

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

let picking: SongPickOptions | null = null
let chosen: string | null = null

export function openSongPicker(project: Project, options: SongPickOptions): void {
  picking = options
  chosen = options.current
  el('song-title').textContent = options.title
  el('song-note').textContent = options.note
  draw(project)
}

function draw(project: Project): void {
  const body = el('song-body')
  body.replaceChildren()
  const list = make('div', 'song-list')
  const songs = project.music.songs

  if (picking?.none) {
    const row = button(`pick-row${chosen === null ? ' active' : ''}`, picking.none)
    row.dataset.song = ''
    row.addEventListener('click', () => {
      chosen = null
      stopMusic()
      draw(project)
    })
    list.append(row)
  }

  for (const song of songs) {
    const row = make('div', `pick-row${chosen === song.id ? ' active' : ''}`)
    row.dataset.song = song.id
    const name = button('pick-name', song.name)
    name.addEventListener('click', () => {
      chosen = song.id
      stopMusic()
      draw(project)
    })
    const seconds = make(
      'span',
      'muted small-text',
      t('{seconds} seconds', { seconds: songSeconds(song).toFixed(1) })
    )
    const hear = button('tiny', musicPlaying()?.id === song.id ? '■' : '▶')
    hear.title = t('Hear it')
    hear.dataset.act = 'hear'
    hear.addEventListener('click', () => {
      if (musicPlaying()?.id === song.id) {
        stopMusic()
      } else {
        stopMusic()
        startMusic(song, true)
      }
      draw(project)
    })
    row.append(name, seconds, hear)
    list.append(row)
  }

  if (!songs.length) {
    body.append(
      make('p', 'muted', t('This world has no songs yet: the music window makes the first one.'))
    )
  }
  body.append(list)

  const use = el('song-use') as HTMLButtonElement
  use.disabled = chosen === null && picking?.none === null
}

/** Takes the answer: whoever opened the window hears back once, then it closes. */
export function confirmSongPick(): void {
  const options = picking
  if (!options) return
  const picked = chosen
  stopMusic()
  close()
  if (picked === null && options.none === null) return
  options.onPick(picked)
}

/** Nothing is chosen, and the world is left as it was. */
export function cancelSongPick(): void {
  stopMusic()
  close()
}

function close(): void {
  picking = null
  chosen = null
  document.getElementById('song-overlay')?.classList.add('hidden')
}
