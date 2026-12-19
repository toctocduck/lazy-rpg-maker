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
  type Project,
  type SceneStep
} from '../src/shared/doc'
import {
  advance,
  advanceScene,
  createState,
  fightConfirm,
  menuConfirm,
  menuEntries,
  startOpening,
  startScene,
  startTrip,
  startWorld,
  talk
} from '../src/shared/game'
import { memoryStore, saveNow } from '../src/shared/save'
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
    // A world that is made is not a world that has begun: no tune over the title.
    expect(createState(project).song).toBeNull()
    const state = createState(project)
    startWorld(state, project)
    expect(state.song).toBe('s1') // p1 has no song of its own: the world default
    project.places[0].song = 's2'
    const own = createState(project)
    startWorld(own, project)
    expect(own.song).toBe('s2')
    project.places[0].song = '' // silence on purpose
    const quiet = createState(project)
    startWorld(quiet, project)
    expect(quiet.song).toBeNull()
  })

  it('landing in a place starts its song; a place without one keeps the current', () => {
    const project = world()
    const state = createState(project)
    startWorld(state, project)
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

describe('the title and the first tune', () => {
  // The bug this stands for: opening the game played the music of the first
  // scene over the title, before anybody had pressed anything.
  it('is silent on the title, and starts the tune when the player begins', () => {
    const project = world()
    const state = createState(project)
    startOpening(state, project)
    expect(state.menu).toBeTruthy()
    expect(state.song).toBeNull()

    // "New" is the first door of the menu: the place takes its song from there.
    state.menu!.index = menuEntries(state).indexOf('new')
    menuConfirm(state, project)
    expect(state.menu).toBeNull()
    expect(state.song).toBe('s1')
  })

  it('starts the tune of the place when the player continues a save', () => {
    const project = world()
    const store = memoryStore()
    const played = createState(project, store)
    startWorld(played, project)
    expect(saveNow(played)).toBe(true)

    // A second boot finds a save, shows the title, and stays quiet.
    const again = createState(project, store)
    startOpening(again, project)
    expect(again.menu).toBeTruthy()
    expect(again.song).toBeNull()

    again.menu!.index = menuEntries(again).indexOf('continue')
    menuConfirm(again, project)
    expect(again.song).toBe('s1')
  })
})

/**
 * A cutscene of the world: a song of its own (or none), and steps that end in the
 * fraction of a second a test is willing to spend on them.
 */
function addScene(
  project: Project,
  id: string,
  song: string | null,
  steps: SceneStep[],
  kind: 'story' | 'battle' = 'story'
): void {
  project.scenes.push({ id, name: id, kind, transition: null, song, steps, chainId: null })
}

/** Plays a scene to its end, the way a player would: a frame at a time. */
function playToEnd(project: Project, state: ReturnType<typeof createState>, sceneId: string): void {
  expect(startScene(state, project, sceneId)).toBe(true)
  let guard = 0
  while (state.cutscene && guard < 200) {
    advanceScene(state, project, 0.1)
    guard += 1
  }
  expect(guard).toBeLessThan(200)
}

describe('the music a cutscene borrows', () => {
  it('gives the place its own song back when it ends', () => {
    const project = world()
    project.places[0].song = 's1'
    addScene(project, 'a1', 's2', [{ kind: 'wait', duration: 0.1 }])
    const state = createState(project)
    startWorld(state, project)
    expect(state.song).toBe('s1')

    playToEnd(project, state, 'a1')

    // The tune belonged to the cutscene, and the place takes its own back.
    expect(state.song).toBe('s1')
  })

  it('gives back the tune that was playing when the place has none of its own', () => {
    const project = world()
    // The player came from the other town, so its song is the one in the air: a
    // place with no song keeps whatever is playing, and so does the end of a scene.
    const state = createState(project)
    state.song = 's2'
    addScene(project, 'a1', 's1', [{ kind: 'wait', duration: 0.1 }])

    playToEnd(project, state, 'a1')

    expect(state.song).toBe('s2')
  })

  it('hands back the music a step changed in the middle of the scene', () => {
    const project = world()
    project.places[0].song = 's1'
    addScene(project, 'a1', null, [
      { kind: 'music', songId: 's2' },
      { kind: 'wait', duration: 0.5 }
    ])
    const state = createState(project)

    expect(startScene(state, project, 'a1')).toBe(true)
    advanceScene(state, project, 0.2)
    expect(state.song).toBe('s2') // the step is heard while the scene runs

    let guard = 0
    while (state.cutscene && guard < 200) {
      advanceScene(state, project, 0.1)
      guard += 1
    }
    expect(state.song).toBe('s1')
  })

  it('keeps a place that asked for silence silent', () => {
    const project = world()
    project.places[0].song = ''
    addScene(project, 'a1', 's2', [{ kind: 'wait', duration: 0.1 }])
    const state = createState(project)
    expect(state.song).toBeNull()

    playToEnd(project, state, 'a1')

    expect(state.song).toBeNull()
  })

  it('leaves the music alone when the rules have music off', () => {
    const project = world()
    project.music.enabled = false
    addScene(project, 'a1', 's2', [{ kind: 'wait', duration: 0.1 }])
    const state = createState(project)

    playToEnd(project, state, 'a1')

    expect(state.song).toBeNull()
  })

  it('ends a battle with the tune of the place, not with the battle music', () => {
    const project = world()
    project.combat.kind = 'turn-types'
    project.places[0].song = 's1'
    // The battle scene carries the fight music, and is what plays when it is won.
    addScene(project, 'fight1', 's2', [{ kind: 'wait', duration: 0.1 }], 'battle')
    const mage = placeCharacter(project, 'mage', 6, 5)
    mage.battleSceneId = 'fight1'
    const state = createState(project)
    here(project).characters[0].direction = 'right'

    expect(talk(state, project)).toBe(true)
    const still = { up: false, down: false, left: false, right: false }
    for (let i = 0; i < 20 && state.transition; i += 1) advance(state, project, still, 0.1)
    expect(state.fight).not.toBeNull()
    // The music belongs to the engagement: it starts with the cut.
    expect(state.song).toBe('s2')

    // Win it: the foe is gone and the battle scene plays.
    const fight = state.fight
    if (fight?.battle) fight.battle.foe.hp = 1
    let guard = 0
    while (state.fight && guard < 40) {
      const battle = state.fight.battle
      if (state.fight.phase === null && battle && battle.foe.hp > 1) battle.foe.hp = 1
      fightConfirm(state, project)
      guard += 1
    }
    expect(state.fight).toBeNull()
    expect(state.cutscene?.sceneId).toBe('fight1')

    // And when the scene of the battle ends, the place is itself again.
    guard = 0
    while (state.cutscene && guard < 200) {
      advanceScene(state, project, 0.1)
      guard += 1
    }
    expect(state.song).toBe('s1')
  })
})
