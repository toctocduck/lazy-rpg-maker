// @vitest-environment happy-dom
//
// A chapter can change the body the player walks in, the way Max Payne 2 hands
// the player another person for a chapter: the scene says who, and from that
// step on the name, the drawing and the feet are theirs. The player stands where
// that body stands, takes its facing, and from then on walks with its rules.
//
// A script is never refused: a step that names somebody the world does not have
// is dropped from the file. A step that names somebody of another scene changes
// the body all the same — a chapter that changes the hero changes him everywhere
// — and leaves the player in the cell it was standing in, because the cells of
// the cave are not the cells of the meadow.

import { beforeEach, describe, expect, it, vi } from 'vitest'

import {
  DEFAULT_RULES,
  FEET_IN_CELL,
  TILE_INDEX,
  here,
  normalizeProject,
  setTile,
  type MovesRule,
  type Project
} from '../src/shared/doc'
import { DEFAULT_DOLL } from '../src/shared/doll'
import { advance, createState, startScene, type GameState } from '../src/shared/game'
import { lookOf } from '../src/shared/render'
import { applySave, captureSave, readSave } from '../src/shared/save'
import {
  allStepNames,
  buildScenes,
  resetShownScene,
  showStep,
  stepName,
  type SceneHandlers
} from '../src/renderer/src/dialogs'

const still = { up: false, down: false, left: false, right: false }

/** A pond in column 4, from the top of the map to the bottom: a wall or a way. */
function pond(project: Project): void {
  const map = here(project).map
  for (let row = 0; row < map.rows; row++) setTile(map, 4, row, TILE_INDEX.water)
}

/** A meadow with a hero at 2,2 and Nonna standing at 5,4 looking left. */
function world(steps: unknown[], moves: MovesRule = 'both'): Project {
  return normalizeProject({
    name: 'The fall',
    transition: 'none',
    rules: { ...DEFAULT_RULES, water: 'walk' },
    map: { cols: 12, rows: 12, ground: new Array(144).fill(0) },
    characters: [
      { id: 'hero', kind: 'hero', x: 2, y: 2, direction: 'down', lines: [] },
      {
        id: 'nonna',
        kind: 'farmer',
        name: 'Nonna',
        x: 5,
        y: 4,
        direction: 'left',
        moves,
        lines: ['Supper is nearly ready.']
      }
    ],
    scenes: [{ id: 's1', name: 'The fall', transition: null, steps }]
  })
}

/** A world of two places: Nonna is in the meadow, the mage is in the cave. */
function twoPlaces(steps: unknown[]): Project {
  return normalizeProject({
    name: 'Two places',
    transition: 'none',
    places: [
      {
        id: 'p1',
        name: 'The meadow',
        map: { cols: 12, rows: 12, ground: new Array(144).fill(0) },
        characters: [
          { id: 'hero', kind: 'hero', x: 2, y: 2, direction: 'down', lines: [] },
          { id: 'nonna', kind: 'farmer', name: 'Nonna', x: 5, y: 4, lines: [] }
        ]
      },
      {
        id: 'p2',
        name: 'The cave',
        map: { cols: 10, rows: 10, ground: new Array(100).fill(0) },
        characters: [{ id: 'mage', kind: 'mage', name: 'The mage', x: 3, y: 3, lines: [] }]
      }
    ],
    activePlaceId: 'p1',
    scenes: [{ id: 's1', name: 'The fall', transition: null, steps }]
  })
}

/** Plays the scene from the top, and lets a few frames go by after it. */
function play(state: GameState, project: Project, frames = 4): GameState {
  expect(startScene(state, project, 's1')).toBe(true)
  for (let frame = 0; frame < frames; frame++) advance(state, project, still, 0.1)
  return state
}

describe('a change of body in a cutscene', () => {
  it('keeps the step in the file when the person is in the world', () => {
    const project = world([{ kind: 'play-as', characterId: 'nonna' }])
    expect(project.scenes[0].steps).toEqual([{ kind: 'play-as', characterId: 'nonna' }])
  })

  it('makes the other person the hero: id, cell and facing', () => {
    const project = world([{ kind: 'play-as', characterId: 'nonna' }])
    const state = play(createState(project), project)

    expect(state.heroId).toBe('nonna')
    // The body is taken where it stands: the middle of its cell, its feet on the
    // line of the ground, and the way it was looking.
    expect(state.hero.x).toBe(5.5)
    expect(state.hero.y).toBe(4 + FEET_IN_CELL)
    expect(state.hero.direction).toBe('left')
    expect(state.hero.steps).toBe(0)
    // The scene played out and the game is where it was.
    expect(state.cutscene).toBeNull()
    expect(here(project).characters.some((one) => one.id === state.heroId)).toBe(true)
  })

  it('walks the new body out of the cell it took', () => {
    const project = world([{ kind: 'play-as', characterId: 'nonna' }])
    const state = play(createState(project), project)
    for (let frame = 0; frame < 6; frame++) {
      advance(state, project, { up: false, down: false, left: true, right: false }, 0.1)
    }
    // Nonna stood in the fifth cell, and the body is hers now: the way to the
    // left is open ground, with nobody in it and no wall in the way.
    expect(state.hero.direction).toBe('left')
    expect(Math.floor(state.hero.x)).toBeLessThan(5)
  })

  it('is drawn with its own face, not with the face the player made', () => {
    const project = world([{ kind: 'play-as', characterId: 'nonna' }])
    const state = play(createState(project), project)
    const made = { ...DEFAULT_DOLL, hair: 'long' as const }
    state.heroDoll = made
    const hero = here(project).characters.find((one) => one.id === 'hero')
    const nonna = here(project).characters.find((one) => one.id === 'nonna')
    if (!hero || !nonna) throw new Error('the world lost somebody it needs')
    // The world's own hero still wears the face the player made for them...
    expect(lookOf(hero, state, true).doll).toEqual(made)
    // ...and the body a chapter gave them keeps its own drawing and its sheet.
    expect(lookOf(nonna, state, true)).toBe(nonna)
  })

  it('walks under the rule of the new body, not of the old one', () => {
    // A hero walks anywhere; Nonna is a body of dry land. What the player may
    // walk on after the step is what the card of the body says.
    const open = world([])
    pond(open)
    const free = createState(open)
    free.hero.x = 3.5
    free.hero.y = 4 + FEET_IN_CELL
    for (let frame = 0; frame < 4; frame++) {
      advance(free, open, { up: false, down: false, left: false, right: true }, 0.1)
    }
    expect(Math.floor(free.hero.x)).toBe(4)

    const changed = world([{ kind: 'play-as', characterId: 'nonna' }], 'land')
    pond(changed)
    const state = play(createState(changed), changed)
    state.hero.x = 6.5
    state.hero.y = 4 + FEET_IN_CELL
    for (let frame = 0; frame < 20; frame++) {
      advance(state, changed, { up: false, down: false, left: true, right: false }, 0.1)
    }
    // Stopped on the bank of cell 5: for this body the water is a wall.
    expect(Math.floor(state.hero.x)).toBe(5)
  })

  it('puts the riding down when the body changes', () => {
    const project = world([{ kind: 'play-as', characterId: 'nonna' }])
    const state = createState(project)
    state.riding = 'nonna'
    play(state, project)
    expect(state.riding).toBeNull()
  })

  it('leaves a hero who was not changed alone', () => {
    const project = world([{ kind: 'wait', duration: 0.1 }])
    const state = play(createState(project), project)

    expect(state.heroId).toBe('hero')
    expect(state.hero.x).toBe(2.5)
    expect(state.hero.y).toBe(2 + FEET_IN_CELL)
    expect(state.hero.direction).toBe('down')
  })

  it('changes the body and keeps the cell when the person is in another scene', () => {
    // The mage is in the world but not in the meadow. The step takes his name,
    // his doll and his sheet, and leaves the player where it was standing:
    // changing who you are is not changing where you are, and the cave's cells
    // are not the meadow's. A script that names the wrong scene is not a crash.
    const project = twoPlaces([{ kind: 'play-as', characterId: 'mage' }])
    const state = play(createState(project), project)

    expect(state.heroId).toBe('mage')
    expect(state.hero.x).toBe(2.5)
    expect(state.hero.y).toBe(2 + FEET_IN_CELL)
    expect(state.hero.direction).toBe('down')
    expect(state.notice).toBeNull()
  })

  it('still takes the cell of a body that is standing in the place', () => {
    const project = twoPlaces([{ kind: 'play-as', characterId: 'nonna' }])
    const state = play(createState(project), project)

    expect(state.heroId).toBe('nonna')
    expect(state.hero.x).toBe(5.5)
    expect(state.hero.y).toBe(4 + FEET_IN_CELL)
  })
})

describe('a step that names a stranger', () => {
  it('is dropped from the file, and the rest of the scene stays', () => {
    const project = world([
      { kind: 'play-as', characterId: 'a-body-from-the-future' },
      { kind: 'wait', duration: 0.2 }
    ])
    expect(project.scenes[0].steps).toEqual([{ kind: 'wait', duration: 0.2 }])
  })

  it('is dropped from the inside of a group too', () => {
    const project = world([
      {
        kind: 'group',
        name: 'The change',
        steps: [{ kind: 'play-as', characterId: 'nobody' }]
      }
    ])
    expect(project.scenes[0].steps).toEqual([{ kind: 'group', name: 'The change', steps: [] }])
  })

  it('is dropped when it names nobody at all', () => {
    expect(world([{ kind: 'play-as', characterId: '' }]).scenes[0].steps).toEqual([])
  })
})

describe('the body travels in the save', () => {
  it('comes back with the game, through a written file', () => {
    const project = world([{ kind: 'play-as', characterId: 'nonna' }])
    const state = play(createState(project), project)
    const written = JSON.parse(JSON.stringify(captureSave(state)))
    expect(written.heroId).toBe('nonna')

    const read = readSave(written)
    expect(read?.heroId).toBe('nonna')
    const fresh = createState(project)
    expect(applySave(fresh, project, read)).toBe(true)
    expect(fresh.heroId).toBe('nonna')
    expect(fresh.hero.x).toBe(5.5)
    expect(fresh.hero.y).toBe(4 + FEET_IN_CELL)
  })

  it('is the world hero again in a save written before a body could change', () => {
    const project = world([{ kind: 'play-as', characterId: 'nonna' }])
    const state = play(createState(project), project)
    const written = { ...captureSave(state) }
    delete written.heroId

    const fresh = createState(project)
    expect(applySave(fresh, project, readSave(written))).toBe(true)
    expect(fresh.heroId).toBe('hero')
  })

  it('is the world hero again when the saved body is no longer in the world', () => {
    const project = world([{ kind: 'play-as', characterId: 'nonna' }])
    const state = play(createState(project), project)
    const written = captureSave(state)
    here(project).characters = here(project).characters.filter((one) => one.id !== 'nonna')

    const fresh = createState(project)
    expect(applySave(fresh, project, readSave(JSON.parse(JSON.stringify(written))))).toBe(true)
    expect(fresh.heroId).toBe('hero')
  })
})

describe('the step in the window of the cutscenes', () => {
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

  it('is offered among the kinds of step, and not by its own name', () => {
    expect(stepName('play-as')).toBe('Play as')
    expect(allStepNames()).toContain('Play as')
    expect(allStepNames()).not.toContain('play-as')
  })

  it('is named in the list of the steps, and asks for somebody of this scene', () => {
    const project = world([{ kind: 'play-as', characterId: 'nonna' }])
    showStep([0])
    buildScenes(project, handlers())

    const title = document.querySelector('.step-title')
    expect(title?.textContent).toContain('Play as')
    expect(title?.textContent).toContain('Nonna')

    const who = document.querySelector('select[data-field="Who"]') as HTMLSelectElement | null
    if (!who) throw new Error('the step has no list of people')
    expect([...who.options].map((option) => option.value)).toEqual(['hero', 'nonna'])
    expect([...who.options].map((option) => option.textContent)).toEqual(['Hero', 'Nonna'])
  })
})
