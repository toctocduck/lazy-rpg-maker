// @vitest-environment happy-dom
//
// The party: the people a story gives the hero, one chapter at a time, walking
// behind in a line. Each follower steps into the cell the one in front of it has
// just left, so the line is the tail of the snake of the old top-down games: one
// cell per beat, the beat being the cell of the hero, and a corner is turned on
// the corner cell instead of being cut across the meadow.
//
// What is asked here is what a player would notice: that a join takes somebody
// out of the scene and puts them behind the hero, that the line walks in the
// very cells the leader left and never inside a wall, that a save written in the
// middle of a walk comes back with the same party, and that a step naming a
// stranger is not a step at all.

import { beforeEach, describe, expect, it, vi } from 'vitest'

import {
  CHARACTER_HEIGHT,
  FEET_IN_CELL,
  TILE_INDEX,
  here,
  normalizeProject,
  placeCharacter,
  setTile,
  type Character,
  type Direction,
  type Project,
  type Scene,
  type SceneStep
} from '../src/shared/doc'
import {
  advance,
  canStand,
  createState,
  inParty,
  isVisible,
  joinParty,
  leaveParty,
  partyLine,
  startScene,
  type GameState
} from '../src/shared/game'
import { applySave, captureSave, readSave } from '../src/shared/save'
import { createProjectOfSize } from '../src/shared/starter-world'
import { drawScene } from '../src/shared/render'
import {
  allStepNames,
  buildScenes,
  resetShownScene,
  showStep,
  stepName,
  type SceneHandlers
} from '../src/renderer/src/dialogs'

const TILE = 16
const still = { up: false, down: false, left: false, right: false }

/** A meadow of grass with the hero at 2,6 looking down and Nonna at 8,2. */
function meadow(): { project: Project; nonna: Character } {
  const project = createProjectOfSize({ name: 'The line', cols: 12, rows: 12, menu: false })
  const hero = here(project).characters.find((one) => one.kind === 'hero')
  if (hero) {
    hero.x = 2
    hero.y = 6
    hero.direction = 'down'
  }
  const nonna = placeCharacter(project, 'farmer', 8, 2)
  nonna.name = 'Nonna'
  return { project, nonna }
}

function sceneOf(steps: SceneStep[]): Scene {
  return {
    id: 's1',
    name: 'The line',
    steps,
    transition: null,
    kind: 'story',
    song: null,
    chainId: null
  }
}

/** What the player holds down to walk one way, and nothing else. */
function pressed(way: Direction): { up: boolean; down: boolean; left: boolean; right: boolean } {
  return { up: way === 'up', down: way === 'down', left: way === 'left', right: way === 'right' }
}

/** The cell the hero's feet are in. */
function heroCell(state: GameState): string {
  return `${Math.floor(state.hero.x)},${Math.floor(state.hero.y)}`
}

/** The cells of the line, head first. */
function lineCells(state: GameState): string[] {
  return state.line.map((one) => `${one.col},${one.row}`)
}

/** One beat: the hero walks until its feet are in the next cell of that way. */
function beat(state: GameState, project: Project, way: Direction): void {
  const before = heroCell(state)
  for (let frame = 0; frame < 40; frame++) {
    advance(state, project, pressed(way), 0.1)
    if (heroCell(state) !== before) return
  }
  throw new Error(`the hero never stepped ${way}`)
}

/** May a body stand on this cell, as the game is now? */
function standable(project: Project, state: GameState, col: number, row: number): boolean {
  return canStand(project, col + 0.5, row + FEET_IN_CELL, [], false, state)
}

/** Plays a scene to its end, a frame at a time. */
function play(state: GameState, project: Project, frames = 6): void {
  if (!startScene(state, project, 's1')) throw new Error('the scene did not start')
  for (let frame = 0; frame < frames; frame++) advance(state, project, still, 0.1)
}

// --------------------------------- the party ---------------------------------

describe('the party of the game', () => {
  it('begins with the hero alone, and the hero is the head of the list', () => {
    const { project } = meadow()
    const state = createState(project)

    expect(state.party).toEqual([state.heroId])
    expect(state.line).toEqual([])
    expect(partyLine(state, project)).toEqual([])
  })

  it('takes a person out of the place and puts them behind the hero', () => {
    const { project, nonna } = meadow()
    const state = createState(project)

    expect(joinParty(state, project, nonna.id)).toBe(true)

    // In the party, in the order the line walks: the hero, then Nonna.
    expect(state.party).toEqual([state.heroId, nonna.id])
    expect(inParty(state, nonna.id)).toBe(true)
    // Out of the place: the cell it stood on is free, nothing is drawn there,
    // and the action key does not reach it any more.
    expect(isVisible(state, nonna)).toBe(false)
    expect(standable(project, state, 8, 2)).toBe(true)
    // And in the line, in the cell behind the hero, facing the way the line goes.
    const line = partyLine(state, project)
    expect(line.map((one) => `${one.col},${one.row}`)).toEqual(['2,5'])
    expect(line[0].character.id).toBe(nonna.id)
    expect(line[0].direction).toBe('down')
    expect(standable(project, state, 2, 5)).toBe(true)
  })

  it('joins and leaves through the steps of a cutscene', () => {
    const { project, nonna } = meadow()
    project.scenes.push(
      sceneOf([{ kind: 'join', characterId: nonna.id }, { kind: 'wait', duration: 0.1 }])
    )
    const state = createState(project)

    play(state, project)

    expect(state.party).toEqual([state.heroId, nonna.id])
    expect(isVisible(state, nonna)).toBe(false)
  })

  it('puts somebody back where the line had them when they leave', () => {
    const { project, nonna } = meadow()
    // A scene that takes Nonna along, walks nobody, and lets her go again: what
    // the line was standing on is where she is left standing.
    project.scenes.push(
      sceneOf([
        { kind: 'join', characterId: nonna.id },
        { kind: 'leave', characterId: nonna.id }
      ])
    )
    const state = createState(project)
    play(state, project)

    expect(state.party).toEqual([state.heroId])
    // The cell of the line, not the cell of the card she was drawn on.
    expect(`${nonna.x},${nonna.y}`).toBe('2,5')
    expect(isVisible(state, nonna)).toBe(true)
    // The cell is a floor she may stand on, which is why the line was there.
    expect(canStand(project, 2.5, 2 + FEET_IN_CELL, [nonna.id], false, state)).toBe(true)
  })

  it('gives the head of the line to the body a chapter hands the player', () => {
    const { project, nonna } = meadow()
    const pino = placeCharacter(project, 'mage', 9, 2)
    // A chapter that takes Nonna along and then makes the player the mage: the
    // hero is somebody else, and the line has to have the mage at its head.
    project.scenes.push(
      sceneOf([
        { kind: 'join', characterId: nonna.id },
        { kind: 'play-as', characterId: pino.id }
      ])
    )
    const state = createState(project)
    play(state, project)

    expect(state.heroId).toBe(pino.id)
    expect(state.party).toEqual([pino.id, nonna.id])
    expect(partyLine(state, project).map((one) => one.character.id)).toEqual([nonna.id])
    // Nobody in the line is standing on the body the player is wearing now.
    expect(lineCells(state)).not.toContain(heroCell(state))
  })

  it('does not remove the hero, who is the head of the line and not a follower', () => {
    const { project } = meadow()
    const state = createState(project)

    expect(leaveParty(state, project, state.heroId ?? '')).toBe(false)
    expect(state.party).toEqual([state.heroId])
  })

  it('does not take the same person in twice, and nothing at all from nobody', () => {
    const { project, nonna } = meadow()
    const state = createState(project)

    expect(joinParty(state, project, nonna.id)).toBe(true)
    expect(joinParty(state, project, nonna.id)).toBe(false)
    expect(joinParty(state, project, 'nobody')).toBe(false)
    expect(state.party).toEqual([state.heroId, nonna.id])
  })
})

// ---------------------------------- the walk ---------------------------------

describe('the line walking behind the hero', () => {
  it('walks each follower in the exact cell the one in front has just left', () => {
    const { project, nonna } = meadow()
    const pino = placeCharacter(project, 'mage', 9, 2)
    const state = createState(project)
    joinParty(state, project, nonna.id)
    joinParty(state, project, pino.id)

    // The hero walks right, four cells. Every beat, each of the three is
    // standing in the cell the one in front of it has just walked out of, so the
    // chain of them moves down one place and the head of it is new.
    for (let step = 0; step < 4; step++) {
      const before = [heroCell(state), ...lineCells(state)]
      beat(state, project, 'right')
      const now = [heroCell(state), ...lineCells(state)]
      expect(now.slice(1)).toEqual(before.slice(0, -1))
      expect(now[0]).not.toBe(before[0])
    }

    // And every one of them is on a cell it may stand on.
    for (const step of state.line) expect(standable(project, state, step.col, step.row)).toBe(true)
  })

  it('turns the corner on the corner cell, like the tail of a snake', () => {
    const { project, nonna } = meadow()
    const pino = placeCharacter(project, 'mage', 9, 2)
    const state = createState(project)
    joinParty(state, project, nonna.id)
    joinParty(state, project, pino.id)

    // Right, right, then down: the hero turns on 4,6, and the line pivots on it.
    beat(state, project, 'right')
    beat(state, project, 'right')
    beat(state, project, 'down')
    expect(heroCell(state)).toBe('4,7')
    expect(lineCells(state)).toEqual(['4,6', '3,6'])
    beat(state, project, 'down')
    // The follower that was still on the old row takes the corner cell now: the
    // second one is on 4,6 exactly as the first one was a beat before.
    expect(heroCell(state)).toBe('4,8')
    expect(lineCells(state)).toEqual(['4,7', '4,6'])
    // Nobody ever cuts across the corner: no follower is ever put on a cell that
    // does not touch the one in front of it, nor on the cell of the hero.
    const chain = [`${Math.floor(state.hero.x)},${Math.floor(state.hero.y)}`, ...lineCells(state)]
    for (let index = 1; index < chain.length; index++) {
      const [col, row] = chain[index].split(',').map(Number)
      const [frontCol, frontRow] = chain[index - 1].split(',').map(Number)
      expect(Math.abs(col - frontCol) + Math.abs(row - frontRow)).toBe(1)
    }
  })

  it('never stands on the hero, even when the hero turns back on its own tail', () => {
    const { project, nonna } = meadow()
    const pino = placeCharacter(project, 'mage', 9, 2)
    const state = createState(project)
    joinParty(state, project, nonna.id)
    joinParty(state, project, pino.id)

    // Right, right, and then back the way it came: the hero walks into the cell a
    // follower of its own was standing in.
    beat(state, project, 'right')
    beat(state, project, 'right')
    const walked = lineCells(state)
    expect(walked).toEqual(['3,6', '2,6'])
    beat(state, project, 'left')
    // The line was put back in a row behind the hero instead of standing on it.
    expect(lineCells(state)).toEqual(['4,6', '5,6'])
    expect(lineCells(state)).not.toContain(heroCell(state))
    // And it walks on from there, one cell per beat, as it always does.
    beat(state, project, 'left')
    expect(heroCell(state)).toBe('2,6')
    expect(lineCells(state)).toEqual(['3,6', '4,6'])
    for (const step of state.line) expect(standable(project, state, step.col, step.row)).toBe(true)
  })

  it('waits for the one in front to finish its step', () => {
    const { project, nonna } = meadow()
    const state = createState(project)
    joinParty(state, project, nonna.id)

    // The hero is in the middle of its cell: a fifth of a second does not take
    // its feet out of it, and the line has no reason to move.
    const before = lineCells(state)
    advance(state, project, pressed('right'), 0.1)
    expect(heroCell(state)).toBe('2,6')
    expect(lineCells(state)).toEqual(before)
    // The step is done when the hero's feet are in the next cell, and then the
    // follower takes the cell the hero has just left.
    beat(state, project, 'right')
    expect(lineCells(state)).toEqual(['2,6'])
  })

  it('never stands inside a wall, even in a corridor of rock', () => {
    // A world of rock with an L of grass cut through it: one way to go, and no
    // room to walk round anything.
    const cols = 10
    const rows = 10
    const ground = new Array(cols * rows).fill(TILE_INDEX.wall)
    for (let col = 1; col <= 6; col++) ground[8 * cols + col] = TILE_INDEX.grass
    for (let row = 3; row <= 8; row++) {
      ground[row * cols + 5] = TILE_INDEX.grass
      ground[row * cols + 6] = TILE_INDEX.grass
    }
    const project = normalizeProject({
      name: 'The corridor',
      transition: 'none',
      places: [
        {
          id: 'p1',
          name: 'The corridor',
          map: { cols, rows, ground },
          characters: [
            { id: 'hero', kind: 'hero', x: 2, y: 8, direction: 'right', lines: [] },
            { id: 'nonna', kind: 'farmer', name: 'Nonna', x: 1, y: 1, lines: [] }
          ]
        }
      ],
      scenes: []
    })
    const state = createState(project)
    joinParty(state, project, 'nonna')
    expect(state.line.length).toBe(1)

    const ways: Direction[] = ['right', 'right', 'right', 'right', 'up', 'up', 'up', 'up']
    for (const way of ways) {
      beat(state, project, way)
      for (const step of state.line) {
        expect(standable(project, state, step.col, step.row)).toBe(true)
        // The wall is rock, and rock is not a floor: the cell is not a wall.
        expect(here(project).map.ground[step.row * cols + step.col]).not.toBe(TILE_INDEX.wall)
      }
    }
    // The line did turn the corner of the L, and it is still whole.
    expect(heroCell(state)).toBe('6,4')
    expect(lineCells(state)).toEqual(['6,5'])
  })

  it('keeps the line in order behind the hero when the party grows', () => {
    const { project, nonna } = meadow()
    const pino = placeCharacter(project, 'mage', 9, 2)
    const state = createState(project)
    joinParty(state, project, nonna.id)
    beat(state, project, 'right')
    beat(state, project, 'right')

    // Somebody joins in the middle of a walk: the cells the line already has are
    // kept — that walk happened — and the new member is given a cell behind the
    // last one.
    joinParty(state, project, pino.id)
    expect(state.party).toEqual([state.heroId, nonna.id, pino.id])
    // The cells the walk made are still there, and the new member is behind the
    // last of them, which is where a row behind a row goes.
    expect(lineCells(state)).toEqual(['3,6', '2,6'])
    const last = partyLine(state, project)[1]
    expect(last.character.id).toBe(pino.id)
    expect(last.direction).toBe('right')
    expect(standable(project, state, 2, 6)).toBe(true)
  })
})

// ---------------------------------- the save ---------------------------------

describe('a save written in the middle of the line', () => {
  it('comes back with the same party, in a row behind the hero', () => {
    const { project, nonna } = meadow()
    const pino = placeCharacter(project, 'mage', 9, 2)
    const state = createState(project)
    joinParty(state, project, nonna.id)
    joinParty(state, project, pino.id)
    for (let step = 0; step < 3; step++) beat(state, project, 'right')
    expect(state.hero.direction).toBe('right')

    // The file, as it would be written to the browser or to a disk.
    const written = JSON.parse(JSON.stringify(captureSave(state)))
    // A game that has never seen this walk: the line is not in the save at all.
    const fresh = createState(project)
    expect(fresh.line).toEqual([])
    expect(applySave(fresh, project, readSave(written))).toBe(true)

    expect(fresh.party).toEqual([state.heroId, nonna.id, pino.id])
    // Rebuilt from the party and the hero, in a straight row behind the hero.
    expect(lineCells(fresh)).toEqual(['4,6', '3,6'])
    expect(fresh.hero.direction).toBe('right')
    for (const step of fresh.line) expect(standable(project, fresh, step.col, step.row)).toBe(true)
    // And it walks on: the line follows the hero it came back with.
    beat(fresh, project, 'right')
    expect(lineCells(fresh)).toEqual(['5,6', '4,6'])
  })

  it('jumps over the wall behind the hero instead of standing in it', () => {
    const { project, nonna } = meadow()
    const state = createState(project)
    joinParty(state, project, nonna.id)
    // A rock two cells above the hero, which is the way the line would come.
    setTile(here(project).map, 2, 4, TILE_INDEX.wall)
    const written = JSON.parse(JSON.stringify(captureSave(state)))
    const fresh = createState(project)
    applySave(fresh, project, readSave(written))

    expect(fresh.party).toEqual([state.heroId, nonna.id])
    // The cell straight behind the hero is free: it is the one taken. The wall
    // is never a cell of the line, whoever is behind it.
    expect(lineCells(fresh)).toEqual(['2,5'])
    expect(standable(project, fresh, 2, 5)).toBe(true)
  })

  it('forgets a name the world no longer has, instead of walking a ghost', () => {
    const { project } = meadow()
    const fresh = createState(project)
    const data = readSave({
      hero: { x: 2.5, y: 6.75, direction: 'down' },
      start: { x: 2.5, y: 6.75, direction: 'down' },
      bag: [],
      purse: {},
      quests: {},
      minutes: 0,
      party: ['ghost', 'nobody-at-all']
    })
    expect(applySave(fresh, project, data)).toBe(true)

    expect(fresh.party).toEqual([fresh.heroId])
    expect(fresh.line).toEqual([])
  })
})

// -------------------------------- the stranger -------------------------------

describe('a step that names a stranger', () => {
  const world = (steps: unknown[]): Project =>
    normalizeProject({
      name: 'The line',
      transition: 'none',
      map: { cols: 12, rows: 12, ground: new Array(144).fill(0) },
      characters: [
        { id: 'hero', kind: 'hero', x: 2, y: 2, direction: 'down', lines: [] },
        { id: 'nonna', kind: 'farmer', name: 'Nonna', x: 5, y: 4, lines: [] }
      ],
      scenes: [{ id: 's1', name: 'The line', transition: null, steps }]
    })

  it('is dropped by the file reader, groups and all', () => {
    const project = world([
      { kind: 'join', characterId: 'nobody' },
      { kind: 'leave', characterId: 'nobody' },
      { kind: 'join', characterId: 'nonna' },
      { kind: 'group', name: 'A folder', steps: [{ kind: 'join', characterId: 'ghost' }] },
      { kind: 'join', characterId: '' },
      { kind: 'leave' }
    ])

    expect(project.scenes[0].steps).toEqual([
      { kind: 'join', characterId: 'nonna' },
      { kind: 'group', name: 'A folder', steps: [] }
    ])
  })

  it('changes nothing at all when it reaches the game anyway', () => {
    const { project, nonna } = meadow()
    const scene = sceneOf([
      { kind: 'join', characterId: 'ghost' },
      { kind: 'leave', characterId: 'nobody' }
    ])
    project.scenes.push(scene)
    const state = createState(project)

    play(state, project)

    // Not a throw, not a ghost in the line: the scene walked past both, and the
    // person the world does have is still standing where she was drawn.
    expect(state.party).toEqual([state.heroId])
    expect(state.line).toEqual([])
    expect(state.cutscene).toBeNull()
    expect(isVisible(state, nonna)).toBe(true)
    expect(`${nonna.x},${nonna.y}`).toBe('8,2')
  })
})

// --------------------------------- the drawing -------------------------------

interface Drawn {
  x: number
  y: number
  w: number
  h: number
  /** True for what is drawn inside the cut of the world: the map and the people. */
  clipped: boolean
}

interface Recorded {
  canvas: RecordedCanvas
  drawn: Drawn[]
}

interface RecordedCanvas {
  width: number
  height: number
  getContext: (kind?: string) => CanvasRenderingContext2D
}

/**
 * A canvas that paints nothing and remembers everything, in the order it was
 * asked: enough to say where a character was drawn, and which was drawn first.
 */
function recorder(width = 0, height = 0): Recorded {
  const drawn: Drawn[] = []
  const target: Record<string, unknown> = {}
  let tx = 0
  let ty = 0
  let sx = 1
  let sy = 1
  let clipped = 0
  const stack: Array<{ tx: number; ty: number; sx: number; sy: number; clipped: number }> = []
  const canvas: RecordedCanvas = { width, height, getContext: () => ctx }
  Object.assign(target, {
    canvas,
    save: () => stack.push({ tx, ty, sx, sy, clipped }),
    restore: () => {
      const last = stack.pop()
      if (!last) return
      tx = last.tx
      ty = last.ty
      sx = last.sx
      sy = last.sy
      clipped = last.clipped
    },
    setTransform: (a: number, _b: number, _c: number, d: number, e: number, f: number) => {
      sx = a
      sy = d
      tx = e
      ty = f
    },
    translate: (x: number, y: number) => {
      tx += x * sx
      ty += y * sy
    },
    scale: (x: number, y: number) => {
      sx *= x
      sy *= y
    },
    clip: () => {
      clipped += 1
    },
    drawImage: (image: unknown, ...rest: number[]) => {
      const size = image as { width?: number; height?: number } | null
      const [x, y, w, h] =
        rest.length === 2
          ? [rest[0], rest[1], size?.width ?? 0, size?.height ?? 0]
          : rest.length === 4
            ? rest
            : rest.slice(4)
      drawn.push({ x: tx + x * sx, y: ty + y * sy, w: w * sx, h: h * sy, clipped: clipped > 0 })
    },
    getImageData: (_x: number, _y: number, w: number, h: number) => ({
      width: Math.max(1, Math.round(w)),
      height: Math.max(1, Math.round(h)),
      data: new Uint8ClampedArray(Math.max(1, Math.round(w * h * 4)))
    })
  })
  const ctx = new Proxy(target, {
    get: (box, key) => (Reflect.has(box, key) ? Reflect.get(box, key) : () => undefined),
    set: (box, key, value) => Reflect.set(box, key, value)
  }) as unknown as CanvasRenderingContext2D
  return { canvas, drawn }
}

/**
 * The drawings ask for canvases of their own, and this environment has none. The
 * document itself is kept, because the window of the cutscenes is built in it.
 */
function installCanvas(): void {
  const doc = document as Document & { createElement: (tag: string) => HTMLElement }
  const original = doc.createElement.bind(doc)
  doc.createElement = ((tag: string) =>
    tag === 'canvas'
      ? (recorder().canvas as unknown as HTMLElement)
      : original(tag)) as typeof doc.createElement
}

installCanvas()

/** The picture of a scene of twelve by twelve cells, at one pixel a pixel. */
function paint(project: Project, state: GameState): Drawn[] {
  const options = { cols: 12, rows: 12, scale: 1, now: 0 }
  const { canvas, drawn } = recorder(options.cols * TILE, options.rows * TILE)
  drawScene(canvas.getContext(), project, state, options)
  return drawn
}

/**
 * The people of the picture: a character is drawn one cell wide and twenty-four
 * pixels tall, from its feet up, and nothing else of the map is.
 */
function bodies(drawn: Drawn[]): Drawn[] {
  return drawn.filter((one) => one.w === TILE && one.h === CHARACTER_HEIGHT)
}

describe('the drawing of the line', () => {
  it('draws the followers under the hero, inside the world, and never twice', () => {
    const { project, nonna } = meadow()
    const state = createState(project)
    joinParty(state, project, nonna.id)
    beat(state, project, 'right')
    expect(lineCells(state)).toEqual(['2,6'])

    const drawn = paint(project, state)
    const people = bodies(drawn)

    // Two bodies on the screen: the hero and its follower. Nobody is drawn where
    // Nonna used to stand, because she is not in the place any more.
    expect(people.length).toBe(2)
    const [under, hero] = people
    // On the same line of the ground, the follower behind the hero: a cell's
    // worth apart, less the few pixels the hero has walked into its own cell.
    expect(hero.y).toBe(under.y)
    expect(hero.x - under.x).toBeGreaterThan(0)
    expect(hero.x - under.x).toBeLessThan(TILE)
    // The follower was drawn first, so the hero is over it.
    expect(under.y + under.h).toBe(hero.y + hero.h)
    // Both inside the cut of the world, which is under every box of the game.
    for (const one of people) expect(one.clipped).toBe(true)
    // Drawn like anybody: one sprite of the same size as the hero's.
    expect([under.w, under.h]).toEqual([hero.w, hero.h])
  })

  it('draws nothing of a party that is not in this place at all', () => {
    const { project, nonna } = meadow()
    const state = createState(project)
    joinParty(state, project, nonna.id)
    // A world whose places no longer have her card: the line is a name, and a
    // name without a drawing is not a throw and not a crash.
    project.places = project.places.map((place) => ({
      ...place,
      characters: place.characters.filter((one) => one.id !== nonna.id)
    }))

    const drawn = paint(project, state)

    expect(bodies(drawn).length).toBe(1)
  })
})

// --------------------------------- the window --------------------------------

describe('the two steps in the window of the cutscenes', () => {
  function handlers(): SceneHandlers {
    return {
      addScene: vi.fn(),
      setSceneKind: vi.fn(),
      askAi: vi.fn(),
      removeScene: vi.fn(),
      renameScene: vi.fn(),
      setSceneTransition: vi.fn(),
      setSceneSong: vi.fn(),
      pickSceneSong: vi.fn(),
      addStep: vi.fn(),
      addRecipe: vi.fn(),
      addGroup: vi.fn(),
      addStepToGroup: vi.fn(),
      removeStep: vi.fn(),
      moveStep: vi.fn(),
      changeStep: vi.fn(),
      copyStep: vi.fn(),
      pasteSteps: vi.fn(),
      importPicture: vi.fn()
    }
  }

  beforeEach(() => {
    document.body.innerHTML = '<div id="scene-list"></div><div id="scene-steps"></div>'
    resetShownScene()
  })

  it('is offered among the kinds of step, and named in the words of the window', () => {
    expect(stepName('join')).toBe('Joins you')
    expect(stepName('leave')).toBe('Leaves you')
    expect(allStepNames()).toContain('Joins you')
    expect(allStepNames()).toContain('Leaves you')
    expect(allStepNames()).not.toContain('join')
  })

  it('reads as who joins you, and asks for somebody of this scene', () => {
    const { project, nonna } = meadow()
    project.scenes.push(
      sceneOf([
        { kind: 'join', characterId: nonna.id },
        { kind: 'leave', characterId: nonna.id }
      ])
    )
    showStep([0])
    buildScenes(project, handlers())

    const title = document.querySelector('.step-title')
    expect(title?.textContent).toContain('Nonna joins you')
    const who = document.querySelector('select[data-field="Who"]') as HTMLSelectElement | null
    expect(who).toBeTruthy()
    expect([...who!.options].map((option) => option.value)).toContain(nonna.id)
    expect([...who!.options].map((option) => option.textContent)).toContain('Nonna')
  })

  it('reads as who leaves you', () => {
    const { project, nonna } = meadow()
    project.scenes.push(sceneOf([{ kind: 'leave', characterId: nonna.id }]))
    showStep([0])
    buildScenes(project, handlers())

    expect(document.querySelector('.step-title')?.textContent).toContain('Nonna leaves you')
  })
})
