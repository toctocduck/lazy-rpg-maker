// A gate is data, not a fake solid character.
//
// The same three questions are asked everywhere a thing can wait: a prop that has
// to appear, a door that has to open, an answer that has to be offered. They are
// asked in one place (the `Condition` of the document) and answered in one place
// (`gateTest`), so what is written here is not "the portal gate" but "the gate",
// read where a player can walk into it.
//
// The story of this world advances by flags and errands and by nothing else, and
// the flag names below are the ones a hand-written story uses: `trama.<x>`,
// `quest.<x>`, `gate.<x>`, `npc.<x>.fase`, `item.<x>.raccolto`. The engine reads
// them as flags, which is all they are.

import { describe, expect, it } from 'vitest'

import {
  checkProject,
  forEachGate,
  here,
  normalizeProject,
  portalGate,
  removeFlag,
  type Condition,
  type Flag,
  type Item,
  type Portal,
  type Project,
  type Quest
} from '../src/shared/doc'
import {
  advance,
  checkCondition,
  createState,
  startScene,
  startTrip,
  type GameState
} from '../src/shared/game'
import { createProjectOfSize } from '../src/shared/starter-world'

const still = { up: false, down: false, left: false, right: false }

function item(id: string, name: string, start = 0): Item {
  return {
    id,
    name,
    icon: 'leaf',
    pocket: 'bag',
    effect: 'nothing',
    lines: [],
    start,
    job: 'none',
    plants: null,
    days: 1,
    price: 0
  }
}

function flag(id: string, name = id, start: boolean | number | string = false): Flag {
  return {
    id,
    name,
    kind: typeof start === 'number' ? 'number' : typeof start === 'string' ? 'text' : 'on',
    start,
    chainId: null
  }
}

function gate(tests: Condition['tests'], mode: Condition['mode'] = 'all'): Condition {
  return { mode, tests }
}

/** "The bridge has been built": the flag a door waits for. */
function flagTest(flagId: string, value = true): Condition['tests'] {
  return [{ kind: 'flag', flagId, op: 'is', value }]
}

function quest(id: string, giverId: string, name = 'quest.lanterna'): Quest {
  return {
    id,
    name,
    kind: 'talk',
    giverId,
    targetId: giverId,
    itemId: null,
    count: 1,
    placeId: null,
    col: 0,
    row: 0,
    offer: [],
    remind: [],
    done: [],
    reward: null,
    chainId: null
  }
}

/** A story scene that does one thing and ends. */
function scene(id: string, name: string, steps: Project['scenes'][number]['steps']) {
  return {
    id,
    name,
    steps,
    transition: null,
    kind: 'story' as const,
    song: null,
    chainId: null
  }
}

/**
 * A world of two scenes, ten by ten, with one way out on the fourth column of the
 * fourth row. The way out is the only thing each test changes.
 */
function world(portal: Partial<Portal> = {}): Project {
  const project = createProjectOfSize({ name: 'The gate', cols: 10, rows: 10, menu: false })
  const ground = here(project).map
  project.places.push({
    id: 'p2',
    name: 'The storeroom',
    map: { ...ground, cols: 10, rows: 10 },
    characters: [],
    portals: [],
    onEnter: [],
    zones: [],
    parentId: null,
    song: null,
    look: 'none',
    weather: 'none'
  })
  here(project).portals.push({
    id: 'g1',
    kind: 'door',
    col: 4,
    row: 4,
    toCol: 2,
    toRow: 2,
    toDirection: 'down',
    // No transition of its own: the world fades, so a trip is a trip on screen
    // and a refusal is nothing at all.
    transition: null,
    sceneId: null,
    placeId: 'p2',
    ...portal
  })
  return project
}

/** What the game said last, if anything: read through a call, never narrowed. */
function said(state: GameState): string | null {
  return state.notice ? state.notice.text : null
}

/** The hero a step to the left of the door, facing it. */
function before(state: GameState): void {
  state.hero.x = 3.5
  state.hero.y = 4.5
  state.hero.direction = 'right'
  state.notice = null
}

/**
 * Walks one way until something happens, lets the cut of the screen finish, and
 * says whether the hero left the scene at all.
 */
function travel(
  state: GameState,
  project: Project,
  way: 'left' | 'right' = 'right',
  frames = 40
): boolean {
  const from = state.placeId
  let started = false
  for (let index = 0; index < frames; index += 1) {
    advance(state, project, { ...still, [way]: true }, 0.05)
    if (state.transition || state.placeId !== from) {
      started = true
      break
    }
    // A door that refuses has spoken: there is nothing more to wait for.
    if (state.notice) break
  }
  // A trip is a cut of the screen: it has to be over before anybody is anywhere.
  for (let index = 0; index < 80 && state.transition; index += 1) {
    advance(state, project, still, 0.05)
  }
  return started && state.placeId !== from
}

/** Presses on in one direction for a while. */
function press(state: GameState, project: Project, way: 'left' | 'right', frames = 8): void {
  for (let index = 0; index < frames; index += 1) {
    advance(state, project, { ...still, [way]: true }, 0.05)
  }
}

describe('a door with a gate', () => {
  it('does not travel while the gate is shut, and says why', () => {
    const project = world({
      condition: gate(flagTest('trama.ponte')),
      lines: ['The bridge is not there yet.']
    })
    project.flags.push(flag('trama.ponte', 'Il ponte'))
    const state = createState(project)
    before(state)

    expect(travel(state, project)).toBe(false)
    expect(state.transition).toBeNull()
    expect(state.placeId).toBe('p1')
    expect(project.activePlaceId).toBe('p1')
    expect(said(state)).toBe('The bridge is not there yet.')
  })

  it('opens when the flag is set', () => {
    const project = world({
      condition: gate(flagTest('trama.ponte')),
      lines: ['The bridge is not there yet.']
    })
    project.flags.push(flag('trama.ponte', 'Il ponte'))
    const state = createState(project)
    before(state)
    state.flags['trama.ponte'] = true

    expect(travel(state, project)).toBe(true)
    expect(state.placeId).toBe('p2')
    expect(Math.floor(state.hero.x)).toBe(2)
    expect(Math.floor(state.hero.y)).toBe(2)
  })

  it('waits for an errand to be done', () => {
    const project = world({
      condition: gate([{ kind: 'quest', questId: 'q1', state: 'done' }]),
      lines: ['Not until the errand is finished.']
    })
    project.quests.push(quest('q1', here(project).characters[0].id))
    const state = createState(project)
    before(state)

    expect(travel(state, project)).toBe(false)
    expect(said(state)).toBe('Not until the errand is finished.')

    // Off the cell it stands on — a door that refused does not fire again until
    // the hero steps off it, exactly like a door that opened.
    press(state, project, 'left')
    expect(Math.floor(state.hero.x)).toBeLessThan(4)

    // The errand is done, and the door is a door again.
    state.quests.q1 = 'done'
    state.notice = null
    expect(travel(state, project)).toBe(true)
    expect(state.placeId).toBe('p2')
  })

  it('goes through its lines, one for each step of the hero', () => {
    const project = world({
      condition: gate(flagTest('gate.cantina')),
      lines: ['Locked.', 'Still locked.', 'Try the other side.']
    })
    project.flags.push(flag('gate.cantina', 'La cantina'))
    const portal = here(project).portals[0]
    const say = (steps: number): string | null => {
      const state = createState(project)
      state.hero.steps = steps
      state.notice = null
      startTrip(state, project, portal)
      return said(state)
    }
    expect(say(0)).toBe('Locked.')
    expect(say(1)).toBe('Still locked.')
    expect(say(2)).toBe('Try the other side.')
    expect(say(3)).toBe('Locked.')
  })

  it('says one sane line when it has none', () => {
    const project = world({ condition: gate(flagTest('gate.cantina')) })
    project.flags.push(flag('gate.cantina', 'La cantina'))
    const state = createState(project)
    before(state)

    expect(travel(state, project)).toBe(false)
    expect(said(state)).toBe('It does not open.')
  })

  it('takes nothing and leaves the hero where they stand', () => {
    const project = world({
      condition: gate([{ kind: 'item', itemId: 'i1', op: 'atLeast', count: 1 }]),
      lines: ['The keyhole waits.']
    })
    project.items.push(item('i1', 'The brass key'))
    const state = createState(project)
    before(state)
    state.bag = []
    const y = state.hero.y

    expect(travel(state, project)).toBe(false)
    expect(state.bag).toEqual([])
    // The cell is floor and the hero may cross it: what a shut gate takes is the
    // trip, never the walk, and never a thing out of the bag.
    expect(state.hero.y).toBe(y)
    expect(state.placeId).toBe('p1')
    expect(said(state)).toBe('The keyhole waits.')
  })

  it('opens when the hero carries what it asks for', () => {
    const project = world({
      condition: gate([{ kind: 'item', itemId: 'i1', op: 'atLeast', count: 1 }]),
      lines: ['The keyhole waits.']
    })
    project.items.push(item('i1', 'The brass key'))
    const state = createState(project)
    before(state)
    state.bag = [{ id: 'i1', count: 1 }]

    expect(travel(state, project)).toBe(true)
    expect(state.placeId).toBe('p2')
    // A door does not spend the key.
    expect(state.bag).toEqual([{ id: 'i1', count: 1 }])
  })

  it('asks for the number it was told, not for the thing', () => {
    const project = world()
    project.items.push(item('i1', 'A coin'))
    const state = createState(project)
    state.bag = [{ id: 'i1', count: 2 }]
    expect(
      checkCondition(state, gate([{ kind: 'item', itemId: 'i1', op: 'atLeast', count: 3 }]))
    ).toBe(false)
    expect(
      checkCondition(state, gate([{ kind: 'item', itemId: 'i1', op: 'atLeast', count: 2 }]))
    ).toBe(true)
    expect(checkCondition(state, gate([{ kind: 'item', itemId: 'i1', op: 'is', count: 2 }]))).toBe(
      true
    )
    expect(
      checkCondition(state, gate([{ kind: 'item', itemId: 'i1', op: 'atMost', count: 1 }]))
    ).toBe(false)
    expect(
      checkCondition(state, gate([{ kind: 'item', itemId: 'i1', op: 'not', count: 3 }]))
    ).toBe(true)
  })
})

describe('the gate of a way out at the border', () => {
  /** A path out of the map at the last column, and the scene it joins. */
  function border(): Project {
    const project = world({
      kind: 'edge',
      col: 9,
      row: 4,
      toCol: 0,
      toRow: 4,
      toDirection: 'right',
      condition: gate(flagTest('gate.strada')),
      lines: ['The road is closed.']
    })
    project.flags.push(flag('gate.strada', 'La strada'))
    return project
  }

  it('refuses in the same words as a door, and strands nobody', () => {
    const project = border()
    const state = createState(project)
    state.hero.x = 8.5
    state.hero.y = 4.5
    state.hero.direction = 'right'
    state.notice = null

    expect(travel(state, project)).toBe(false)
    expect(state.placeId).toBe('p1')
    expect(said(state)).toBe('The road is closed.')
    // Still on the map, on the border it walked to.
    expect(Math.floor(state.hero.x)).toBe(9)
    expect(Math.floor(state.hero.y)).toBe(4)

    // And free to walk back the way it came: a refusal is not a trap.
    press(state, project, 'left', 12)
    expect(Math.floor(state.hero.x)).toBeLessThan(9)
    expect(state.placeId).toBe('p1')
  })

  it('lets the hero through once the flag is set', () => {
    const project = border()
    const state = createState(project)
    state.hero.x = 8.5
    state.hero.y = 4.5
    state.hero.direction = 'right'
    state.flags['gate.strada'] = true

    expect(travel(state, project)).toBe(true)
    expect(state.placeId).toBe('p2')
    expect(Math.floor(state.hero.x)).toBe(0)
  })

  it('says its line once, and not on every frame the hero stands there', () => {
    const project = border()
    const state = createState(project)
    state.hero.x = 8.5
    state.hero.y = 4.5
    state.hero.direction = 'right'
    state.notice = null

    // Onto the border, where the way out is: the door speaks, once.
    press(state, project, 'right', 12)
    expect(said(state)).toBe('The road is closed.')
    expect(Math.floor(state.hero.x)).toBe(9)

    // Standing on it, pressing on into the edge: the door is quiet, and the hero
    // is not pushed anywhere.
    let told = 0
    for (let index = 0; index < 20; index += 1) {
      state.notice = null
      advance(state, project, { ...still, right: true }, 0.05)
      if (state.notice) told += 1
    }
    expect(told).toBe(0)
    expect(state.placeId).toBe('p1')
  })
})

describe('a scene that writes the story', () => {
  it('sets a flag, and a gate is open from that step on', () => {
    const project = world({ condition: gate(flagTest('trama.ponte')), lines: ['Locked.'] })
    project.flags.push(flag('trama.ponte', 'Il ponte'))
    project.scenes.push(
      scene('s1', 'The bridge', [
        { kind: 'effect', effect: { kind: 'flag', flagId: 'trama.ponte', op: 'set', value: true } }
      ])
    )
    const state = createState(project)
    expect(checkCondition(state, gate(flagTest('trama.ponte')))).toBe(false)

    expect(startScene(state, project, 's1')).toBe(true)
    for (let index = 0; index < 10; index += 1) advance(state, project, still, 0.05)

    expect(state.flags['trama.ponte']).toBe(true)
    expect(state.cutscene).toBeNull()
    expect(checkCondition(state, gate(flagTest('trama.ponte')))).toBe(true)
  })

  it('gives a thing, and a gate that asks for it opens with it', () => {
    const project = world({
      condition: gate([{ kind: 'item', itemId: 'i1', op: 'atLeast', count: 2 }]),
      lines: ['The keyhole waits.']
    })
    project.items.push(item('i1', 'The brass key'))
    project.scenes.push(
      scene('s1', 'The chest', [
        { kind: 'effect', effect: { kind: 'give', itemId: 'i1', count: 2 } }
      ])
    )
    const state = createState(project)
    state.bag = []
    const ask = gate([{ kind: 'item', itemId: 'i1', op: 'atLeast', count: 2 }])
    expect(checkCondition(state, ask)).toBe(false)

    startScene(state, project, 's1')
    for (let index = 0; index < 10; index += 1) advance(state, project, still, 0.05)

    expect(state.bag).toEqual([{ id: 'i1', count: 2 }])
    expect(checkCondition(state, ask)).toBe(true)
  })

  it('moves an errand on, which is the other way the story advances', () => {
    const project = world()
    project.quests.push(quest('q1', here(project).characters[0].id))
    project.scenes.push(
      scene('s1', 'The thanks', [
        { kind: 'effect', effect: { kind: 'quest', questId: 'q1', step: 'finish' } }
      ])
    )
    const state = createState(project)
    startScene(state, project, 's1')
    for (let index = 0; index < 10; index += 1) advance(state, project, still, 0.05)
    expect(state.quests.q1).toBe('done')
  })
})

describe('the checks that watch a gate', () => {
  it('reports a door whose gate names a flag the world does not have', () => {
    const project = world({ condition: gate(flagTest('trama.ponte')), lines: ['Locked.'] })
    const issue = checkProject(project).find((one) => one.key === 'portal-orphan-gate')
    expect(issue?.level).toBe('error')
    expect(issue?.values.name).toBe('trama.ponte')
    expect(issue?.values.cell).toBe('4,4')
    expect(issue?.at).toEqual({ placeId: 'p1', col: 4, row: 4 })
  })

  it('reports a door that waits for a thing the world does not have', () => {
    const project = world({
      condition: gate([{ kind: 'item', itemId: 'i9', op: 'atLeast', count: 1 }])
    })
    const issue = checkProject(project).find((one) => one.key === 'portal-orphan-gate')
    expect(issue?.values.name).toBe('i9')
  })

  it('says nothing about a door whose gate is whole', () => {
    const project = world({ condition: gate(flagTest('trama.ponte')) })
    project.flags.push(flag('trama.ponte', 'Il ponte'))
    const issues = checkProject(project)
    expect(issues.some((one) => one.key === 'portal-orphan-gate')).toBe(false)
    // A flag read by a door is a flag read: the checks walk the gates of the
    // whole world, doors included.
    expect(
      issues.some((one) => one.key === 'flag-unread' && one.values.name === 'Il ponte')
    ).toBe(false)
  })

  it('counts a flag a scene sets as written', () => {
    const project = createProjectOfSize({ name: 'A story', cols: 10, rows: 10, menu: false })
    project.flags.push(flag('trama.ponte', 'Il ponte'))
    project.scenes.push(
      scene('s1', 'The bridge', [
        { kind: 'effect', effect: { kind: 'flag', flagId: 'trama.ponte', op: 'set', value: true } }
      ])
    )
    const issues = checkProject(project)
    expect(issues.some((one) => one.key === 'flag-unwritten')).toBe(false)
  })
})

describe('one walk of the gates', () => {
  it('visits the gate of a door as well as the gate of a prop', () => {
    const project = world({ condition: gate(flagTest('trama.ponte')) })
    project.flags.push(flag('trama.ponte', 'Il ponte'))
    const seen: Condition[] = []
    forEachGate(project, (one) => seen.push(one))
    expect(seen).toContain(portalGate(here(project).portals[0]))
  })

  it('takes a deleted flag out of a door, wherever the door is', () => {
    const project = world({ condition: gate(flagTest('trama.ponte')) })
    project.flags.push(flag('trama.ponte', 'Il ponte'))
    removeFlag(project, 'trama.ponte')
    expect(portalGate(here(project).portals[0]).tests).toEqual([])
  })

  it('takes a deleted flag out of a scene step as well', () => {
    const project = createProjectOfSize({ name: 'A story', cols: 10, rows: 10, menu: false })
    project.flags.push(flag('trama.ponte', 'Il ponte'))
    project.scenes.push(
      scene('s1', 'The bridge', [
        { kind: 'effect', effect: { kind: 'flag', flagId: 'trama.ponte', op: 'set', value: true } }
      ])
    )
    removeFlag(project, 'trama.ponte')
    expect(project.scenes[0].steps).toEqual([])
  })

  it('reads a file with a gate that names nothing as a door that is open', () => {
    const project = normalizeProject({
      name: 'The gate',
      places: [
        {
          id: 'p1',
          name: 'Yard',
          map: { cols: 8, rows: 8 },
          characters: [{ id: 'hero', kind: 'hero', x: 2, y: 2 }],
          portals: [
            {
              id: 'g1',
              kind: 'door',
              col: 4,
              row: 4,
              toCol: 1,
              toRow: 1,
              placeId: 'p1',
              condition: { mode: 'all', tests: [{ kind: 'flag', flagId: 'trama.ghost', op: 'is' }] }
            }
          ]
        }
      ]
    })
    // The flag is not in the file, so the test is dropped: the door is open.
    expect(portalGate(here(project).portals[0]).tests).toEqual([])
  })

  it('reads a step that writes nothing the world has as a step that is gone', () => {
    const project = normalizeProject({
      name: 'A story',
      places: [
        {
          id: 'p1',
          name: 'Yard',
          map: { cols: 8, rows: 8 },
          characters: [{ id: 'hero', kind: 'hero', x: 2, y: 2 }]
        }
      ],
      scenes: [
        {
          id: 's1',
          name: 'The bridge',
          kind: 'story',
          steps: [{ kind: 'effect', effect: { kind: 'flag', flagId: 'trama.ghost', op: 'set' } }]
        }
      ]
    })
    expect(project.scenes[0].steps).toEqual([])
  })
})
