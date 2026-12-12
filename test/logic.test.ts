// The tests that keep the promises: a model that never breaks, a hero that
// cannot walk through walls, an HTML export that stays intact, and a complete
// Italian translation.

import { readdirSync, readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

import {
  CHARACTER_HEIGHT,
  CHARACTERS,
  FEET_IN_CELL,
  TILES,
  characterAt,
  cloneProject,
  createMap,
  defaultLines,
  findHero,
  isSolidAt,
  moveCharacter,
  normalizeProject,
  placeCharacter,
  projectsEqual,
  removeCharacter,
  setTile,
  tileAt,
  type CharacterKind,
  type Project
} from '../src/shared/doc'
import {
  advance,
  advanceDialogue,
  camera,
  canStand,
  cellInFront,
  createState,
  talk,
  walkFrame,
  BODY,
  BODY_BELOW
} from '../src/shared/game'
import {
  blockedPixels,
  characterMask,
  maskBlocksBox,
  tileMask
} from '../src/shared/collision'
import { COLOURS_PER_DRAWING, PALETTE } from '../src/shared/palette'
import { Controller, DEAD_ZONE, readPad, type PadLike } from '../src/shared/gamepad'
import { MIN_VIEW_COLS, MIN_VIEW_ROWS, chooseViewport } from '../src/shared/render'
import { History } from '../src/shared/history'
import { buildGameHtml, safeFileName } from '../src/shared/export-html'
import { createEmptyProject, createStarterProject } from '../src/shared/starter-world'
import { ITALIAN } from '../src/shared/testi-it'
import { languageFromSystem, setLanguage, t } from '../src/shared/i18n'

const ROOT = join(dirname(fileURLToPath(import.meta.url)), '..')

/** A small world to play with: hero on the left, farmer on its right. */
function testProject(): Project {
  return normalizeProject({
    name: 'Test',
    map: { cols: 10, rows: 10, ground: new Array(100).fill(0) },
    characters: [
      { id: 'hero', kind: 'hero', x: 2, y: 2, lines: [] },
      { id: 'npc', kind: 'farmer', x: 3, y: 2, lines: ['Hello there.'] }
    ]
  })
}

/** A world with room to walk in: the farmer is far away. */
function freeProject(): Project {
  return normalizeProject({
    name: 'Free',
    map: { cols: 10, rows: 10, ground: new Array(100).fill(0) },
    characters: [
      { id: 'hero', kind: 'hero', x: 2, y: 2, lines: [] },
      { id: 'npc', kind: 'farmer', x: 6, y: 2, lines: ['Hello there.'] }
    ]
  })
}

describe('the map', () => {
  it('starts as grass and remembers what you paint', () => {
    const map = createMap(4, 3)
    expect(map.ground).toHaveLength(12)
    expect(map.ground.every((value) => value === 0)).toBe(true)

    expect(setTile(map, 1, 1, 4)).toBe(true)
    expect(tileAt(map, 1, 1)).toBe(4)
    // Painting the same thing twice is not a change.
    expect(setTile(map, 1, 1, 4)).toBe(false)
  })

  it('treats anything outside the map as grass, and as a wall to walk on', () => {
    const map = createMap(4, 3)
    expect(tileAt(map, -1, 0)).toBe(0)
    expect(tileAt(map, 4, 0)).toBe(0)
    const project = normalizeProject({ map })
    expect(isSolidAt(project, -1, 0)).toBe(true)
    expect(isSolidAt(project, 1, 1)).toBe(false)
  })

  it('blocks cells with solid ground and cells with a character', () => {
    const project = testProject()
    setTile(project.map, 5, 5, 4) // water
    expect(isSolidAt(project, 5, 5)).toBe(true)
    expect(isSolidAt(project, 3, 2)).toBe(true) // the farmer stands there
    expect(isSolidAt(project, 3, 2, 'npc')).toBe(false)
  })
})

describe('characters', () => {
  it('has only one hero: placing it again moves it', () => {
    const project = testProject()
    const before = project.characters.length
    const hero = placeCharacter(project, 'hero', 7, 7)
    expect(project.characters).toHaveLength(before)
    expect(hero.x).toBe(7)
    expect(findHero(project)).toBe(hero)
  })

  it('comes with something to say, and can be moved and removed', () => {
    const project = testProject()
    const cat = placeCharacter(project, 'cat', 1, 1)
    expect(cat.lines).toEqual(defaultLines('cat'))
    expect(cat.lines.length).toBeGreaterThan(0)

    expect(moveCharacter(project, cat.id, 2, 1)).toBe(true)
    expect(characterAt(project, 2, 1)?.id).toBe(cat.id)
    expect(removeCharacter(project, cat.id)).toBe(true)
    expect(characterAt(project, 2, 1)).toBeNull()
  })

  it('copies deeply, so undo cannot edit the present', () => {
    const project = testProject()
    const copy = cloneProject(project)
    expect(projectsEqual(project, copy)).toBe(true)

    copy.map.ground[0] = 9
    copy.characters[0].lines.push('Changed')
    expect(project.map.ground[0]).toBe(0)
    expect(project.characters[0].lines).toHaveLength(0)
  })
})

describe('reading a project file', () => {
  it('survives rubbish', () => {
    for (const rubbish of [null, undefined, 42, 'nope', [], {}, { map: 3 }]) {
      const project = normalizeProject(rubbish)
      expect(project.format).toBe('lazy-rpg-maker')
      expect(project.map.ground).toHaveLength(project.map.cols * project.map.rows)
      expect(findHero(project)).not.toBeNull()
    }
  })

  it('repairs what it can instead of throwing', () => {
    const project = normalizeProject({
      name: '   ',
      map: { cols: 9999, rows: -3, ground: [1, 2, 999, -7, 'x'] },
      characters: [
        { id: 'a', kind: 'hero', x: 500, y: -20, lines: ['  one  ', '', 'two'] },
        { id: 'a', kind: 'hero', x: 1, y: 1, lines: [] },
        { id: 'b', kind: 'dragon', x: 1, y: 1, lines: [] },
        { kind: 'cat', x: 3.7, y: 4.2, lines: ['miao'] }
      ]
    })

    expect(project.name).toBe('My game')
    expect(project.map.cols).toBeLessThanOrEqual(120)
    expect(project.map.rows).toBeGreaterThanOrEqual(5)
    expect(project.map.ground.every((value) => value >= 0 && value < TILES.length)).toBe(true)
    // Only one hero survives, and the invented kind is dropped.
    expect(project.characters.filter((c) => c.kind === 'hero')).toHaveLength(1)
    expect(project.characters.some((c) => String(c.kind) === 'dragon')).toBe(false)
    // Ids are unique.
    const ids = project.characters.map((c) => c.id)
    expect(new Set(ids).size).toBe(ids.length)
    // Empty lines are dropped.
    expect(project.characters[0].lines).toEqual(['one', 'two'])
    // Positions stay inside the map.
    for (const character of project.characters) {
      expect(character.x).toBeGreaterThanOrEqual(0)
      expect(character.x).toBeLessThan(project.map.cols)
      expect(character.y).toBeGreaterThanOrEqual(0)
      expect(character.y).toBeLessThan(project.map.rows)
    }
  })

  it('always leaves a hero to play with', () => {
    const project = normalizeProject({ map: createMap(6, 6), characters: [] })
    const hero = findHero(project)
    expect(hero).not.toBeNull()
    const placed = hero as { x: number; y: number; id: string }
    // Without ignoring the hero itself, it would be its own obstacle.
    expect(canStand(project, placed.x + 0.5, placed.y + 0.5, placed.id)).toBe(true)
  })
})

describe('the hero', () => {
  it('starts with its feet on its cell, not floating in the middle', () => {
    const project = testProject()
    const state = createState(project)
    expect(state.hero.x).toBe(2.5)
    expect(state.hero.y).toBe(2 + FEET_IN_CELL)
    expect(state.hero.direction).toBe('down')
  })

  it('walks, and does not walk through other people', () => {
    const project = freeProject()
    const state = createState(project)
    const right = { up: false, down: false, left: false, right: true }
    const still = { up: false, down: false, left: false, right: false }

    advance(state, project, right, 0.1)
    expect(state.hero.x).toBeGreaterThan(2.5)
    expect(state.hero.direction).toBe('right')

    // Keep pushing: the farmer at column 6 stops the hero.
    for (let i = 0; i < 40; i++) advance(state, project, right, 0.1)
    expect(state.hero.x).toBeLessThan(6.5 - BODY / 2 + 0.001)

    const before = state.hero.x
    advance(state, project, still, 0.1)
    expect(state.hero.x).toBe(before)
  })

  it('does not walk on water', () => {
    const project = testProject()
    for (let col = 0; col < 10; col++) setTile(project.map, col, 3, 4)
    const state = createState(project)
    const down = { up: false, down: true, left: false, right: false }

    for (let i = 0; i < 40; i++) advance(state, project, down, 0.1)
    // The feet stop at the edge of the water: the body above it does not matter.
    expect(state.hero.y).toBeLessThan(3 - BODY_BELOW + 0.001)
  })

  it('caps the time step, so a frozen window does not teleport it', () => {
    const project = testProject()
    const state = createState(project)
    advance(state, project, { up: false, down: true, left: false, right: false }, 5)
    // One step is at most a tenth of a second, and moving down hits row 2's
    // bottom half only after a few frames; the point is it stays small.
    expect(state.hero.y).toBeLessThan(2.5 + 1)
  })

  it('never moves diagonally', () => {
    const project = freeProject()
    const state = createState(project)
    advance(state, project, { up: true, down: false, left: false, right: true }, 0.1)
    expect(state.hero.y).toBe(2 + FEET_IN_CELL)
    expect(state.hero.x).toBeGreaterThan(2.5)
  })
})

describe('talking', () => {
  it('looks at the cell in front of the nose', () => {
    const state = createState(testProject())
    expect(cellInFront({ ...state.hero, direction: 'down' })).toEqual([2, 3])
    expect(cellInFront({ ...state.hero, direction: 'left' })).toEqual([1, 2])
    expect(cellInFront({ ...state.hero, direction: 'up' })).toEqual([2, 1])
    expect(cellInFront({ ...state.hero, direction: 'right' })).toEqual([3, 2])
  })

  it('talks to whoever is in front, and closes at the end', () => {
    const project = testProject()
    const state = createState(project)
    state.hero.direction = 'right'

    expect(talk(state, project)).toBe(true)
    expect(state.dialogue?.speaker).toBe('Farmer')
    expect(state.dialogue?.lines).toEqual(['Hello there.'])

    advanceDialogue(state)
    expect(state.dialogue).toBeNull()
  })

  it('says nothing when nobody is there', () => {
    const project = testProject()
    const state = createState(project)
    state.hero.direction = 'left'
    expect(talk(state, project)).toBe(false)
    expect(state.dialogue).toBeNull()
  })

  it('does not let the hero walk away mid-sentence', () => {
    const project = testProject()
    const state = createState(project)
    state.hero.direction = 'right'
    talk(state, project)
    const x = state.hero.x
    advance(state, project, { up: false, down: false, left: true, right: false }, 0.1)
    expect(state.hero.x).toBe(x)
  })
})

describe('collision, pixel by pixel', () => {
  it('a tree blocks its canopy and trunk, not the corners of its cell', () => {
    const tree = TILES.findIndex((tile) => tile.name === 'Tree')
    const mask = tileMask(tree)
    expect(mask.length).toBe(16 * 16)
    expect(blockedPixels(mask)).toBeGreaterThan(40)
    expect(blockedPixels(mask)).toBeLessThan(16 * 16)
    expect(maskBlocksBox(mask, 0, 0, 1, 1)).toBe(false)
    expect(maskBlocksBox(mask, 0, 15, 1, 16)).toBe(false)
    expect(maskBlocksBox(mask, 7, 12, 9, 16)).toBe(true)
  })

  it('a rock blocks only the stone, so you can walk around it', () => {
    const rock = TILES.findIndex((tile) => tile.name === 'Rock')
    const mask = tileMask(rock)
    expect(maskBlocksBox(mask, 0, 0, 2, 2)).toBe(false)
    expect(maskBlocksBox(mask, 15, 0, 16, 2)).toBe(false)
    expect(maskBlocksBox(mask, 7, 9, 9, 11)).toBe(true)
  })

  it('water and walls block the whole cell', () => {
    for (const name of ['Water', 'Wall', 'Roof']) {
      const mask = tileMask(TILES.findIndex((tile) => tile.name === name))
      expect(blockedPixels(mask)).toBe(16 * 16)
    }
  })

  it('every ground that says it is solid really has pixels that block', () => {
    TILES.forEach((tile, index) => {
      const blocked = blockedPixels(tileMask(index))
      if (tile.solid) expect(blocked, `${tile.name} says solid`).toBeGreaterThan(0)
      else expect(blocked, `${tile.name} says walkable`).toBe(0)
    })
  })

  it('keeping the model and the masks in step is not left to luck', () => {
    // The flag in doc.ts and the mask in collision.ts must agree, or the editor
    // would tell you one thing and the game would do another.
    const grass = TILES.findIndex((tile) => tile.name === 'Grass')
    const water = TILES.findIndex((tile) => tile.name === 'Water')
    expect(TILES[grass].solid).toBe(false)
    expect(blockedPixels(tileMask(grass))).toBe(0)
    expect(TILES[water].solid).toBe(true)
    expect(blockedPixels(tileMask(water))).toBeGreaterThan(0)
  })

  it('characters block with their feet, not with their hat', () => {
    const sign = characterMask('sign')
    expect(maskBlocksBox(sign, 3, 3, 5, 5)).toBe(false)
    // The post is two pixels wide and reaches the bottom of the cell.
    expect(maskBlocksBox(sign, 6, 5, 10, 16)).toBe(true)

    const hero = characterMask('hero')
    // Six pixels above the feet, and nothing in the top half of the cell.
    expect(maskBlocksBox(hero, 0, 0, 16, 5)).toBe(false)
    expect(maskBlocksBox(hero, 5, 11, 11, 16)).toBe(true)
  })

  it('the hero stops at the rock, not at the edge of its cell', () => {
    const rock = TILES.findIndex((tile) => tile.name === 'Rock')
    const project = freeProject()
    // A rock right in front of the hero, one cell to the right.
    setTile(project.map, 4, 2, rock)
    const state = createState(project)
    const right = { up: false, down: false, left: false, right: true }
    for (let i = 0; i < 30; i++) advance(state, project, right, 0.05)

    // The rock's blob starts five pixels into its cell: the hero gets closer
    // than a full-cell flag would ever allow.
    const rockLeftEdge = 4 + 5 / 16
    expect(state.hero.x).toBeGreaterThan(4 - 0.3)
    expect(state.hero.x).toBeLessThan(rockLeftEdge)
  })

  it('a character mask lives inside one cell', () => {
    expect(characterMask('hero').length).toBe(16 * 16)
    // Sanity: the sprite is taller than the cell, and the offset is accounted for.
    expect(CHARACTER_HEIGHT).toBeGreaterThan(16)
  })
})

describe('the palette', () => {
  const source = readFileSync(join(ROOT, 'src/shared/art.ts'), 'utf8')

  it('keeps every drawing inside four colours', () => {
    const offenders: string[] = []
    for (const chunk of source.split(/\nfunction /).slice(1)) {
      const name = chunk.slice(0, chunk.indexOf('('))
      if (!name.startsWith('draw')) continue
      const colours = new Set([...chunk.matchAll(/\bP\.(\w+)/g)].map((match) => match[1]))
      if (colours.size > COLOURS_PER_DRAWING) {
        offenders.push(`${name} uses ${colours.size}: ${[...colours].join(', ')}`)
      }
    }
    expect(offenders).toEqual([])
  })

  it('writes no colour by hand', () => {
    expect(source.match(/#[0-9a-fA-F]{3,8}\b/g) ?? []).toEqual([])
  })

  it('has a palette with no dead entries', () => {
    const used = new Set([...source.matchAll(/\bP\.(\w+)/g)].map((match) => match[1]))
    const unused = Object.keys(PALETTE).filter((name) => !used.has(name))
    expect(unused).toEqual([])
  })
})

describe('the camera', () => {
  it('centres on the hero and stops at the edges', () => {
    const project = createProjectWithSize(20, 10)
    const state = createState(project)
    state.hero.x = 10
    state.hero.y = 5

    expect(camera(state, project, 8, 4)).toEqual({ x: 6, y: 3, cols: 8, rows: 4 })

    state.hero.x = 0.5
    state.hero.y = 0.5
    expect(camera(state, project, 8, 4)).toEqual({ x: 0, y: 0, cols: 8, rows: 4 })

    state.hero.x = 19.5
    state.hero.y = 9.5
    const view = camera(state, project, 8, 4)
    expect(view.x).toBe(12)
    expect(view.y).toBe(6)
  })

  it('never shows more than the map', () => {
    const project = createProjectWithSize(6, 5)
    const state = createState(project)
    const view = camera(state, project, 20, 12)
    expect(view.cols).toBe(6)
    expect(view.rows).toBe(5)
  })
})

describe('walking frames', () => {
  it('cycles 0-1-0-2 and rests on 0', () => {
    const frames = [0, 0.25, 0.5, 0.75, 1].map((steps) => walkFrame(steps))
    expect(frames).toEqual([0, 1, 0, 2, 0])
  })
})

function createProjectWithSize(cols: number, rows: number): Project {
  return normalizeProject({
    name: 'Sized',
    map: { cols, rows, ground: new Array(cols * rows).fill(0) },
    characters: [{ id: 'hero', kind: 'hero', x: 0, y: 0, lines: [] }]
  })
}

describe('undo', () => {
  it('puts things back, and forwards again', () => {
    const project = testProject()
    const history = new History()

    history.begin(project)
    setTile(project.map, 4, 4, 3)
    expect(history.commit(project)).toBe(true)
    expect(history.canUndo).toBe(true)

    const undone = history.undo(project) as Project
    expect(tileAt(undone.map, 4, 4)).toBe(0)
    expect(history.canRedo).toBe(true)

    const redone = history.redo(undone) as Project
    expect(tileAt(redone.map, 4, 4)).toBe(3)
  })

  it('does not record a step when nothing changed', () => {
    const project = testProject()
    const history = new History()
    history.begin(project)
    expect(history.commit(project)).toBe(false)
    expect(history.canUndo).toBe(false)
  })

  it('forgets the redo branch as soon as you change something else', () => {
    const project = testProject()
    const history = new History()

    history.begin(project)
    setTile(project.map, 1, 1, 2)
    history.commit(project)
    history.undo(project)
    expect(history.canRedo).toBe(true)

    history.begin(project)
    setTile(project.map, 2, 2, 5)
    history.commit(project)
    expect(history.canRedo).toBe(false)
  })

  it('keeps the oldest steps out of memory', () => {
    const project = testProject()
    const history = new History()
    for (let i = 0; i < 200; i++) {
      history.begin(project)
      setTile(project.map, i % 10, Math.floor(i / 10) % 10, (i % 5) + 1)
      history.commit(project)
    }
    expect(history.steps).toBeLessThanOrEqual(80)
  })
})

describe('the exported game', () => {
  it('makes a file name every system accepts', () => {
    expect(safeFileName('My game')).toBe('My-game')
    expect(safeFileName('  /\\: *weird* name??  ')).toBe('weird-name')
    expect(safeFileName('')).toBe('my-game')
    expect(safeFileName('Città dei gatti')).toBe('Citta-dei-gatti')
    expect(safeFileName('a'.repeat(200))).toHaveLength(60)
  })

  it('carries the project inside the page, intact', () => {
    const project = testProject()
    project.name = 'A </script> name'
    const html = buildGameHtml(project, 'console.log("engine")')

    // The name must not be able to close the script block early.
    expect(html).not.toContain('</script> name')
    const match = html.match(
      /<script type="application\/json" id="project">([\s\S]*?)<\/script>/
    )
    expect(match).not.toBeNull()
    const loaded = JSON.parse((match as RegExpMatchArray)[1])
    expect(loaded.name).toBe('A </script> name')
    expect(loaded.characters).toHaveLength(2)
  })

  it('keeps an engine that contains a closing tag from breaking the page', () => {
    const html = buildGameHtml(testProject(), 'const x = "</script>"')
    expect(html.match(/<\/script>/g)).toHaveLength(2)
    expect(html).toContain('<\\/script>')
  })

  it('is a complete page with no outside files', () => {
    const html = buildGameHtml(testProject(), 'const x = 1')
    expect(html.startsWith('<!doctype html>')).toBe(true)
    expect(html).toContain('<canvas id="game"></canvas>')
    expect(html).not.toMatch(/src="http/)
    expect(html).not.toMatch(/<link /)
  })
})

describe('the worlds you start from', () => {
  it('starter village: everyone has their own cell, the hero can stand', () => {
    const project = createStarterProject()
    expect(findHero(project)).not.toBeNull()
    expect(project.characters.length).toBeGreaterThanOrEqual(4)

    const cells = new Set<string>()
    for (const character of project.characters) {
      cells.add(`${Math.floor(character.x)},${Math.floor(character.y)}`)
    }
    expect(cells.size).toBe(project.characters.length)

    const hero = findHero(project) as { x: number; y: number; id: string }
    expect(canStand(project, hero.x + 0.5, hero.y + 0.5, hero.id)).toBe(true)
  })

  it('starter village: the way over the pond is a bridge, not a path on water', () => {
    const project = createStarterProject()
    const water = TILES.findIndex((tile) => tile.name === 'Water')
    const bridge = TILES.findIndex((tile) => tile.name === 'Bridge')
    // Column 9 crosses the pond on its way to the bridge.
    for (let row = 17; row <= 19; row++) {
      expect(tileAt(project.map, 9, row)).not.toBe(water)
      expect(tileAt(project.map, 9, row)).toBe(bridge)
    }
  })

  it('empty world: one hero, all grass', () => {
    const project = createEmptyProject()
    expect(project.characters).toHaveLength(1)
    expect(project.map.ground.every((value) => value === 0)).toBe(true)
  })
})

describe('the controller', () => {
  /** A pad with nothing pressed, then whatever the test asks for. */
  const pad = (axes: number[], pressed: number[] = []): PadLike => ({
    axes,
    buttons: Array.from({ length: 16 }, (_unused, index) => ({
      pressed: pressed.includes(index)
    }))
  })

  it('reads the d-pad and the stick, with a dead zone', () => {
    expect(readPad(pad([0, 0], [12]))).toMatchObject({ up: true })
    expect(readPad(pad([0, 0], [13]))).toMatchObject({ down: true })
    expect(readPad(pad([-0.9, 0]))).toMatchObject({ left: true, right: false })
    expect(readPad(pad([0.9, 0]))).toMatchObject({ right: true, left: false })
    expect(readPad(pad([DEAD_ZONE / 2, -DEAD_ZONE / 2]))).toMatchObject({
      up: false,
      down: false,
      left: false,
      right: false
    })
  })

  it('does not treat a missing controller as a pressed button', () => {
    expect(readPad(null)).toEqual({ up: false, down: false, left: false, right: false, talk: false })
  })

  it('merges keyboard and pad, and fires talk only once per press', () => {
    let current: PadLike | null = null
    const controller = new Controller(() => [current])

    controller.key('ArrowRight', true)
    expect(controller.sample().input).toMatchObject({ right: true, down: false })

    // A held down: talk on the frame it goes down, never again while held.
    current = pad([0, 0], [0])
    expect(controller.sample().talk).toBe(true)
    expect(controller.sample().talk).toBe(false)

    // Directions add up: keyboard right, pad down.
    current = pad([0, 0], [13])
    expect(controller.sample().input).toEqual({
      up: false,
      down: true,
      left: false,
      right: true
    })

    controller.reset()
    current = null
    expect(controller.sample().input).toEqual({
      up: false,
      down: false,
      left: false,
      right: false
    })
  })

  it('says whether something is plugged in', () => {
    expect(new Controller(() => []).connected).toBe(false)
    expect(new Controller(() => [null, pad([0, 0])]).connected).toBe(true)
  })
})

describe('the game window', () => {
  it('picks whole-number zoom, so pixels stay square', () => {
    const small = chooseViewport(800, 600)
    expect(small.scale).toBe(2)
    expect(small.cols).toBeGreaterThanOrEqual(MIN_VIEW_COLS)
    expect(small.rows).toBeGreaterThanOrEqual(MIN_VIEW_ROWS)

    const big = chooseViewport(1920, 1080)
    expect(big.scale).toBe(4)
    expect(Number.isInteger(big.scale)).toBe(true)
    // The canvas is filled with whole tiles, never a sliver.
    expect(big.cols * 16 * big.scale).toBeLessThanOrEqual(1920)
    expect(big.rows * 16 * big.scale).toBeLessThanOrEqual(1080)
  })

  it('survives a tiny window', () => {
    const tiny = chooseViewport(200, 150)
    expect(tiny.scale).toBe(1)
    expect(tiny.cols).toBeGreaterThanOrEqual(8)
    expect(tiny.rows).toBeGreaterThanOrEqual(6)
  })
})

describe('languages', () => {
  it('reads the system code', () => {
    expect(languageFromSystem('it-IT')).toBe('it')
    expect(languageFromSystem('it')).toBe('it')
    expect(languageFromSystem('en-GB')).toBe('en')
    expect(languageFromSystem('fr-FR')).toBe('en')
    expect(languageFromSystem(null)).toBe('en')
    expect(languageFromSystem(undefined)).toBe('en')
  })

  it('builds the starter world in the language that is set', () => {
    // The world is created after the language is known; if that order ever
    // flips, an Italian user gets an English village and this fails.
    setLanguage('it')
    const italian = createStarterProject()
    expect(italian.name).toBe('Il villaggio dei pigri')
    expect(italian.characters.find((c) => c.kind === 'farmer')?.lines[0]).toBe('Bel tempo, oggi.')

    setLanguage('en')
    const english = createStarterProject()
    expect(english.name).toBe('The lazy village')
    expect(english.characters.find((c) => c.kind === 'farmer')?.lines[0]).toBe(
      'Nice weather today.'
    )
  })

  it('falls back to English, and translates when asked', () => {
    setLanguage('en')
    expect(t('Saved')).toBe('Saved')
    setLanguage('it')
    expect(t('Saved')).toBe('Salvato')
    expect(t('Project loaded: {name}', { name: 'Casa' })).toBe('Progetto caricato: Casa')
    // A phrase with no translation stays as it is: never a blank screen.
    expect(t('Phrase nobody translated')).toBe('Phrase nobody translated')
    setLanguage('en')
  })
})

describe('the Italian translation', () => {
  it('covers every phrase the app can show', () => {
    const missing = [...allPhrases()].filter((phrase) => !ITALIAN[phrase])
    expect(missing).toEqual([])
  })

  it('has no translations for phrases that no longer exist', () => {
    const phrases = allPhrases()
    const stale = Object.keys(ITALIAN).filter((key) => !phrases.has(key))
    expect(stale).toEqual([])
  })
})

/**
 * Every phrase the app can show: the literals passed to t(), the static HTML
 * text, and the names and lines that come from data instead of a t() call.
 */
function allPhrases(): Set<string> {
  const phrases = new Set<string>(collectPhrases())
  for (const tile of TILES) phrases.add(tile.name)
  for (const kind of Object.keys(CHARACTERS) as CharacterKind[]) {
    phrases.add(CHARACTERS[kind].name)
    for (const line of CHARACTERS[kind].lines) phrases.add(line)
  }
  return phrases
}

/** Every literal passed to t('…') in the code, plus the static HTML text. */
function collectPhrases(): string[] {
  const found: string[] = []
  const add = (value: string): void => {
    const clean = value.trim()
    if (clean) found.push(clean)
  }

  for (const file of sourceFiles(join(ROOT, 'src'))) {
    if (file.endsWith('i18n.ts') || file.endsWith('testi-it.ts')) continue
    const text = readFileSync(file, 'utf8')
    for (const match of text.matchAll(/\bt\(\s*'((?:[^'\\]|\\.)*)'/g)) {
      add(match[1].replace(/\\'/g, "'"))
    }
    for (const match of text.matchAll(/\bt\(\s*"((?:[^"\\]|\\.)*)"/g)) {
      add(match[1].replace(/\\"/g, '"'))
    }
  }

  const html = readFileSync(join(ROOT, 'src/renderer/index.html'), 'utf8')
  for (const match of html.matchAll(/<(\w+)[^>]*\bdata-i18n\b[^>]*>([^<]+)<\/\1>/g)) {
    add(match[2])
  }
  for (const match of html.matchAll(/data-i18n-title[^>]*\btitle="([^"]+)"/g)) {
    add(match[1])
  }

  return found
}

function sourceFiles(dir: string): string[] {
  const files: string[] = []
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name)
    if (entry.isDirectory()) files.push(...sourceFiles(full))
    else if (entry.name.endsWith('.ts')) files.push(full)
  }
  return files
}
