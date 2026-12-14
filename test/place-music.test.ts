// Music per place: a scene of the world can carry its own song, and landing in
// it starts that song; a place with no song lets whatever is playing play on.
// The empty string is silence on purpose. (The idea is the per-location music
// of the classic map-file games: each map names its tune.)

import { describe, expect, it } from 'vitest'

import { emptySong } from '../src/shared/music'
import {
  createPlace,
  here,
  normalizeProject,
  placeCharacter,
  type Project
} from '../src/shared/doc'
import { createState, startTrip } from '../src/shared/game'
import { createProjectOfSize } from '../src/shared/starter-world'

function world(): Project {
  const project = createProjectOfSize({ name: 'Two towns', cols: 20, rows: 15, menu: true })
  project.music.enabled = true
  project.music.songs = [emptySong('s1', 'Day'), emptySong('s2', 'Night')]
  project.music.defaultSongId = 's1'
  // A second place with its own song, and a portal to it.
  const other = createPlace('The other town', 20, 15)
  other.id = 'p2'
  other.song = 's2'
  project.places.push(other)
  project.activePlaceId = 'p1'
  placeCharacter(project, 'hero', 5, 5)
  here(project).portals.push({
    id: 'g1',
    kind: 'door',
    col: 6,
    row: 5,
    toCol: 5,
    toRow: 5,
    toDirection: 'down',
    transition: 'none',
    sceneId: null,
    placeId: 'p2'
  })
  return project
}

describe('music of a place', () => {
  it('a new game starts with the song of the place the hero stands in', () => {
    const project = world()
    const state = createState(project)
    expect(state.song).toBe('s1') // p1 has no song of its own: the world default
    project.places[0].song = 's2'
    expect(createState(project).song).toBe('s2')
    project.places[0].song = '' // silence on purpose
    expect(createState(project).song).toBeNull()
  })

  it('landing in a place starts its song; a place without one keeps the current', () => {
    const project = world()
    const state = createState(project)
    expect(state.song).toBe('s1')
    const portal = here(project).portals[0]
    startTrip(state, project, portal) // transition 'none': lands at once
    expect(state.placeId).toBe('p2')
    expect(state.song).toBe('s2')
    // Back to p1, which has no song: the past tune keeps playing.
    project.places[0].song = null
    startTrip(state, project, {
      id: 'g2',
      kind: 'door',
      col: 5,
      row: 5,
      toCol: 5,
      toRow: 5,
      toDirection: 'down',
      transition: 'none',
      sceneId: null,
      placeId: 'p1'
    })
    expect(state.placeId).toBe('p1')
    expect(state.song).toBe('s2')
    // A place that says silence silences.
    project.places[0].song = ''
    startTrip(state, project, {
      id: 'g3',
      kind: 'door',
      col: 5,
      row: 5,
      toCol: 5,
      toRow: 5,
      toDirection: 'down',
      transition: 'none',
      sceneId: null,
      placeId: 'p1'
    })
    expect(state.song).toBeNull()
  })

  it('music off in the rules means no song at all', () => {
    const project = world()
    project.music.enabled = false
    expect(createState(project).song).toBeNull()
  })

  it('normalize keeps a real song and silence, drops an unknown name, fills the missing with null', () => {
    const project = world()
    const raw = JSON.parse(JSON.stringify(project))
    raw.places[0].song = 's2'
    raw.places[1].song = ''
    raw.places.push({ ...JSON.parse(JSON.stringify(raw.places[1])), id: 'p3', song: 'nope' })
    const noSong = JSON.parse(JSON.stringify(raw.places[1]))
    delete noSong.song
    raw.places.push({ ...noSong, id: 'p4' })
    const back = normalizeProject(raw)
    expect(back.places[0].song).toBe('s2')
    expect(back.places[1].song).toBe('')
    expect(back.places[2].song).toBeNull()
    expect(back.places[3].song).toBeNull()
  })

  it('clonePlace carries the song', () => {
    const project = world()
    project.places[1].song = 's2'
    const copy = normalizeProject(JSON.parse(JSON.stringify(project)))
    expect(copy.places[1].song).toBe('s2')
  })
})
