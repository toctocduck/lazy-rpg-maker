// The tests that keep the promises: a model that never breaks, a hero that
// cannot walk through walls, an HTML export that stays intact, and a complete
// Italian translation.

import { readFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'
import { describe, expect, it } from 'vitest'

import { AI_SITES, DEFAULT_AI, findAi } from '../src/shared/ai'
import { SEASON_GREENS } from '../src/shared/palette'
import {
  here,
  CHARACTER_HEIGHT,
  CHARACTERS,
  FEET_IN_CELL,
  PORTALS,
  TILES,
  characterAt,
  cloneProject,
  createMap,
  defaultLines,
  duplicateCharacter,
  findHero,
  freeCellBesideHero,
  findPicture,
  nextPictureId,
  DEFAULT_BAG,
  DEFAULT_RULES,
  DEFAULT_STYLE,
  checkProject,
  edgeCell,
  edgeDestination,
  edgeFraction,
  freeEdgeCell,
  edgeSideOf,
  isSolidAt,
  isWaterAt,
  moveCharacter,
  onBoxBorder,
  oppositeSide,
  portalExitDirection,
  normalizeProject,
  placeCharacter,
  projectsEqual,
  removeCharacter,
  removeScene,
  resizeMap,
  addZone,
  dragZone,
  removeZone,
  zoneAt,
  ZONE_INKS,
  type Zone,
  setTile,
  tileAt,
  COMBAT_KINDS,
  COMBAT_SYSTEMS,
  PORTAL_KINDS,
  TILE_INDEX,
  buildInsideScene,
  dayPhase,
  phaseLight,
  battleSceneSteps,
  type CharacterKind,
  type PortalKind,
  type Project,
  type Scene,
  type SceneStep,
  seasonOf,
  dayOfSeason
} from '../src/shared/doc'
import {
  DROWN_SECONDS,
  NOTICE_SECONDS,
  SPEED,
  addItem,
  advance,
  advanceDialogue,
  answerAsk,
  moveAsk,
  bagKey,
  bagLoad,
  closeBag,
  dropBagItem,
  openBag,
  openCreator,
  useBagItem,
  advanceScene,
  actorViewOf,
  menuConfirm,
  menuEntries,
  questHasItems,
  questStateOf,
  refreshQuests,
  menuMove,
  openMenu,
  startOpening,
  advanceClock,
  farmAction,
  nextDay,
  cropKey,
  cropStage,
  groundAt,
  sleepInBed,
  camera,
  hasSlotSave,
  loadFromSlot,
  openPick,
  openPause,
  pauseChoose,
  pauseEntries,
  pauseKey,
  pressKey,
  pickConfirm,
  pickKey,
  pickRows,
  resumeFrom,
  canStand,
  cellInFront,
  clockText,
  closeJournal,
  createState,
  creatorChange,
  creatorKey,
  creatorMove,
  creatorSurprise,
  CREATOR_ROWS,
  currentPhase,
  hoursLeft,
  journalEntries,
  journalKey,
  openJournal,
  endScene,
  startScene,
  startTrip,
  startWorld,
  takeGift,
  talk,
  transitionPaint,
  walkFrame,
  BODY,
  BODY_BELOW,
  type GameState,
  type TransitionRun
} from '../src/shared/game'
import {
  PROP,
  WALKER,
  checkSheet,
  classifySheet,
  defaultFeet,
  directionRow,
  frameBox,
  pngSize,
  shapeFor
} from '../src/shared/assets'
import {
  blockedPixels,
  characterMask,
  maskBlocksBox,
  tileMask
} from '../src/shared/collision'
import { COLOURS_PER_DRAWING, PALETTE } from '../src/shared/palette'
import { FINISHES, FINISH_SPECS, finishName, finishPixels } from '../src/shared/look'
import { Controller, DEAD_ZONE, readPad, type PadLike } from '../src/shared/gamepad'
import { FRAME_COLS, FRAME_ROWS, chooseViewport, fitBox, fitStage, farmLines } from '../src/shared/render'
import {
  applySave,
  captureSave,
  localSlots,
  localStore,
  memorySlots,
  memoryStore,
  readSave,
  readSaveFile,
  saveFileName,
  saveFileText,
  saveKey,
  saveNow,
  slotKey,
  SAVE_SLOTS
} from '../src/shared/save'
import { History } from '../src/shared/history'
import { buildGameHtml, safeFileName } from '../src/shared/export-html'
import {
  createEmptyProject,
  createProjectOfSize,
  createStarterProject
} from '../src/shared/starter-world'
import {
  DEFAULT_PREFS,
  FAMILIAR,
  MAX_PALETTE,
  MIN_PALETTE,
  SCHEMES,
  THEMES,
  normalizePrefs,
  type ThemeId
} from '../src/shared/prefs'
import { t } from '../src/shared/i18n'

/** Nobody pressed anything. */
const NO_INPUT = { up: false, down: false, left: false, right: false }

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
    setTile(here(project).map, 5, 5, 4) // water
    expect(isSolidAt(project, 5, 5)).toBe(true)
    expect(isSolidAt(project, 3, 2)).toBe(true) // the farmer stands there
    expect(isSolidAt(project, 3, 2, 'npc')).toBe(false)
  })
})

describe('characters', () => {
  it('has only one hero: placing it again moves it', () => {
    const project = testProject()
    const before = here(project).characters.length
    const hero = placeCharacter(project, 'hero', 7, 7)
    expect(here(project).characters).toHaveLength(before)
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

    here(copy).map.ground[0] = 9
    here(copy).characters[0].lines.push('Changed')
    expect(here(project).map.ground[0]).toBe(0)
    expect(here(project).characters[0].lines).toHaveLength(0)
  })
})

describe('another one just like this', () => {
  /** The farmer of the test world, with a conversation that forks and returns. */
  function talkative(): Project {
    const project = testProject()
    const farmer = characterAt(project, 3, 2)
    if (!farmer) throw new Error('the test world lost its farmer')
    farmer.conversationId = 't1'
    project.conversations.push({
      id: 't1',
      ownerId: farmer.id,
      chainId: null,
      nodes: [
        {
          id: 'n1',
          lines: ['Morning.'],
          choices: [
            {
              id: 'a1',
              text: 'Morning to you.',
              when: { mode: 'all', tests: [] },
              effects: [],
              to: 'n2',
              once: false
            }
          ],
          next: null
        },
        { id: 'n2', lines: ['Mind the well.'], choices: [], next: 'n1' }
      ]
    })
    return project
  }

  it('stands next to the original, not on top of it', () => {
    const project = talkative()
    const farmer = characterAt(project, 3, 2)
    const before = here(project).characters.length
    const copy = duplicateCharacter(project, farmer!.id)
    expect(copy).not.toBeNull()
    expect(here(project).characters).toHaveLength(before + 1)
    expect(copy!.id).not.toBe(farmer!.id)
    expect(characterAt(project, copy!.x, copy!.y)?.id).toBe(copy!.id)
    expect(copy!.x === 3 && copy!.y === 2).toBe(false)
    expect(characterAt(project, 3, 2)?.id).toBe(farmer!.id)
  })

  it('keeps the look, the old letter of a voice and what it gives, but not the lines', () => {
    const project = talkative()
    const farmer = characterAt(project, 3, 2)!
    farmer.doll = {
      body: 'F',
      skin: 2,
      hair: 'long',
      hairColour: 3,
      top: 'robe',
      topColour: 1,
      bottom: 'skirt',
      bottomColour: 4
    }
    // The letter is still a field of the format, so a copy carries it along
    // even though nothing reads it any more.
    farmer.voice = 'F'
    const copy = duplicateCharacter(project, farmer.id)!
    expect(copy.kind).toBe(farmer.kind)
    expect(copy.doll).toEqual(farmer.doll)
    expect(copy.voice).toBe('F')

    copy.lines.push('Something else.')
    expect(farmer.lines).not.toContain('Something else.')
  })

  it('copies the conversation and points it at the new body', () => {
    const project = talkative()
    const farmer = characterAt(project, 3, 2)!
    const copy = duplicateCharacter(project, farmer.id)!
    expect(copy.conversationId).not.toBe('t1')

    const mine = project.conversations.find((talk) => talk.id === copy.conversationId)
    expect(mine).toBeDefined()
    expect(mine!.ownerId).toBe(copy.id)
    // The links between the copied nodes still hold: the fork goes to the
    // second node and the second node comes back to the first.
    const first = mine!.nodes.find((node) => node.lines.includes('Morning.'))!
    const second = mine!.nodes.find((node) => node.lines.includes('Mind the well.'))!
    expect(first.id).not.toBe('n1')
    expect(first.choices[0].to).toBe(second.id)
    expect(second.next).toBe(first.id)

    // The original is untouched, and no node id is used twice in the project.
    const original = project.conversations.find((talk) => talk.id === 't1')!
    expect(original.ownerId).toBe(farmer.id)
    expect(original.nodes.map((node) => node.id)).toEqual(['n1', 'n2'])
    const ids: string[] = []
    for (const talk of project.conversations) {
      for (const node of talk.nodes) ids.push(node.id)
    }
    expect(new Set(ids).size).toBe(ids.length)
  })

  it('leaves a quiet copy when there is nothing to say', () => {
    const project = testProject()
    const cat = placeCharacter(project, 'cat', 6, 6)
    const copy = duplicateCharacter(project, cat.id)!
    expect(copy.conversationId).toBeNull()
    expect(project.conversations).toHaveLength(0)
  })

  it('never copies the hero', () => {
    const project = testProject()
    expect(duplicateCharacter(project, 'hero')).toBeNull()
    expect(duplicateCharacter(project, 'nobody')).toBeNull()
  })
})

describe('the four steps of a character', () => {
  it('puts somebody new beside the hero, on a cell nobody is using', () => {
    const project = testProject()
    const cell = freeCellBesideHero(project)
    expect(isSolidAt(project, cell.col, cell.row)).toBe(false)
    expect(characterAt(project, cell.col, cell.row)).toBeNull()

    const made = placeCharacter(project, 'farmer', cell.col, cell.row)
    expect(characterAt(project, cell.col, cell.row)?.id).toBe(made.id)

    // The next one does not land on the one that is already there.
    const next = freeCellBesideHero(project)
    expect(next.col !== cell.col || next.row !== cell.row).toBe(true)
    expect(characterAt(project, next.col, next.row)).toBeNull()
  })

  it('keeps off the ground that blocks the way', () => {
    const project = testProject()
    // Water all around the hero, three cells out: the first free cell has to be
    // further than the water, not inside it.
    for (let row = 0; row < 10; row++) {
      for (let col = 0; col < 10; col++) {
        const far = Math.abs(col - 2) > 1 || Math.abs(row - 2) > 1
        if (far) setTile(here(project).map, col, row, TILE_INDEX.water)
      }
    }
    const cell = freeCellBesideHero(project)
    expect(isSolidAt(project, cell.col, cell.row)).toBe(false)
    expect(isWaterAt(project, cell.col, cell.row)).toBe(false)
  })

  it('starts in the middle when there is no hero yet', () => {
    const project = normalizeProject({
      name: 'Nobody',
      map: { cols: 12, rows: 10, ground: new Array(120).fill(0) },
      characters: []
    })
    const cell = freeCellBesideHero(project)
    expect(cell.col).toBeGreaterThanOrEqual(0)
    expect(cell.col).toBeLessThan(12)
    expect(cell.row).toBeGreaterThanOrEqual(0)
    expect(cell.row).toBeLessThan(10)
  })
})

describe('reading a project file', () => {
  it('survives rubbish', () => {
    for (const rubbish of [null, undefined, 42, 'nope', [], {}, { map: 3 }]) {
      const project = normalizeProject(rubbish)
      expect(project.format).toBe('lazy-rpg-maker')
      expect(here(project).map.ground).toHaveLength(here(project).map.cols * here(project).map.rows)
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
    expect(here(project).map.cols).toBeLessThanOrEqual(120)
    expect(here(project).map.rows).toBeGreaterThanOrEqual(5)
    expect(here(project).map.ground.every((value) => value >= 0 && value < TILES.length)).toBe(true)
    // Only one hero survives, and the invented kind is dropped.
    expect(here(project).characters.filter((c) => c.kind === 'hero')).toHaveLength(1)
    expect(here(project).characters.some((c) => String(c.kind) === 'dragon')).toBe(false)
    // Ids are unique.
    const ids = here(project).characters.map((c) => c.id)
    expect(new Set(ids).size).toBe(ids.length)
    // Empty lines are dropped.
    expect(here(project).characters[0].lines).toEqual(['one', 'two'])
    // Positions stay inside the map.
    for (const character of here(project).characters) {
      expect(character.x).toBeGreaterThanOrEqual(0)
      expect(character.x).toBeLessThan(here(project).map.cols)
      expect(character.y).toBeGreaterThanOrEqual(0)
      expect(character.y).toBeLessThan(here(project).map.rows)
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
    for (let col = 0; col < 10; col++) setTile(here(project).map, col, 3, 4)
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

    advanceDialogue(state, project)
    expect(state.dialogue).toBeNull()
  })

  it('says nothing when nobody is near, and talks to whoever is beside', () => {
    // The farmer is to the hero's right: facing left, the hero is still next to
    // him, and the action key says good morning.
    const project = testProject()
    const state = createState(project)
    state.hero.direction = 'left'
    expect(talk(state, project)).toBe(true)
    expect(state.dialogue?.speaker).toBe('Farmer')
    // With nobody around, the key answers nothing at all.
    const empty = freeProject()
    const alone = createState(empty)
    alone.hero.x = 2.5
    alone.hero.y = 6.5
    alone.hero.direction = 'left'
    expect(talk(alone, empty)).toBe(false)
    expect(alone.dialogue).toBeNull()
  })

  it('talks to a person on any of the four sides, not only in front', () => {
    // The farmer stands below the hero, and the hero looks up: nobody has to
    // spin on the spot to say good morning.
    const project = testProject()
    const farmer = here(project).characters.find((who) => who.kind === 'farmer')
    if (!farmer) throw new Error('no farmer')
    farmer.x = 2
    farmer.y = 3
    const state = createState(project)
    state.hero.direction = 'up'
    expect(talk(state, project)).toBe(true)
    expect(state.dialogue?.speaker).toBe('Farmer')
    advanceDialogue(state, project)

    // The same from the left and from the right.
    for (const [x, y, direction] of [
      [1, 2, 'right'],
      [3, 2, 'left'],
      [2, 1, 'down']
    ] as const) {
      farmer.x = x
      farmer.y = y
      const other = createState(project)
      other.hero.direction = direction
      expect(talk(other, project)).toBe(true)
      expect(other.dialogue?.speaker).toBe('Farmer')
    }
  })

  it('a silent thing beside the hero does not stand in the way of the water', () => {
    // A rock is beside the hero and water is in front: the action key still
    // reads the water, because a rock answers nothing.
    const project = freeProject()
    setTile(here(project).map, 3, 2, 4)
    project.rules.water = 'warn'
    const rock = placeCharacter(project, 'rock', 1, 2)
    rock.id = 'beside'
    const state = createState(project)
    state.hero.direction = 'right'
    expect(talk(state, project)).toBe(true)
    expect(state.dialogue).toBeNull()
    expect(state.notice?.text ?? '').toContain('swim')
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

/**
 * The action key, and the yes it now asks for before climbing on: one press on a
 * horse is a question, not a saddle.
 */
function mountUp(state: GameState, project: Project): boolean {
  const pressed = talk(state, project)
  if (!state.ask) return pressed
  return answerAsk(state, project, true)
}

describe('what the hero rides', () => {
  /** A world with a hero at 2,2 facing down and room for a mount at 2,3. */
  function rideWorld(kind: CharacterKind = 'horse'): { project: Project; state: GameState } {
    const project = normalizeProject({
      name: 'Ride',
      map: { cols: 10, rows: 10, ground: new Array(100).fill(0) },
      characters: [{ id: 'hero', kind: 'hero', x: 2, y: 2, lines: [] }]
    })
    placeCharacter(project, kind, 2, 3)
    return { project, state: createState(project) }
  }

  const right = { up: false, down: false, left: false, right: true }
  const still = { up: false, down: false, left: false, right: false }

  it('a horse and a boat arrive ready to be ridden, a farmer does not', () => {
    const project = testProject()
    const horse = placeCharacter(project, 'horse', 2, 3)
    expect(horse.ride).toEqual({ speed: 3, floats: false })
    // A copy, not the shape of the kind: one fast horse must not change them all.
    expect(horse.ride).not.toBe(CHARACTERS.horse.ride)
    const boat = placeCharacter(project, 'boat', 2, 4)
    expect(boat.ride).toEqual({ speed: 2, floats: true })
    expect(placeCharacter(project, 'farmer', 4, 4).ride).toBeNull()
  })

  it('asks before climbing on, and climbs nothing until the answer', () => {
    const { project, state } = rideWorld()
    const horse = here(project).characters[1]
    expect(talk(state, project)).toBe(true)
    expect(state.ask?.mountId).toBe(horse.id)
    expect(state.ask?.text).toBe('Want to get on?')
    expect(state.ask?.yes).toBe(true)
    expect(state.riding).toBeNull()
    // The light moves, the world does not.
    const x = state.hero.x
    expect(moveAsk(state, 1)).toBe(true)
    expect(state.ask?.yes).toBe(false)
    advance(state, project, right, 0.3)
    expect(state.hero.x).toBe(x)
    // No is a whole answer: the question goes, the saddle stays empty.
    expect(answerAsk(state, project, false)).toBe(true)
    expect(state.ask).toBeNull()
    expect(state.riding).toBeNull()
    // Ask again and say yes.
    expect(talk(state, project)).toBe(true)
    expect(answerAsk(state, project, true)).toBe(true)
    expect(state.riding).toBe(horse.id)
    expect(state.notice?.text).toBe('You climb on.')
  })

  it('the answer is only an answer while a question is up', () => {
    const { project, state } = rideWorld()
    expect(answerAsk(state, project, true)).toBe(false)
    expect(moveAsk(state, 1)).toBe(false)
    expect(state.riding).toBeNull()
  })

  it('climbs on what is in front, and stands where it stood', () => {
    const { project, state } = rideWorld()
    const horse = here(project).characters[1]
    expect(mountUp(state, project)).toBe(true)
    expect(state.riding).toBe(horse.id)
    expect(state.hero.x).toBe(2.5)
    expect(state.hero.y).toBe(3 + FEET_IN_CELL)
    expect(state.notice?.text).toBe('You climb on.')
  })

  it('does not climb on what is beside or behind the hero', () => {
    const project = normalizeProject({
      name: 'Beside',
      map: { cols: 10, rows: 10, ground: new Array(100).fill(0) },
      characters: [{ id: 'hero', kind: 'hero', x: 2, y: 2, lines: [] }]
    })
    placeCharacter(project, 'horse', 3, 2)
    const state = createState(project)
    mountUp(state, project)
    expect(state.riding).toBeNull()
  })

  it('goes as fast as the ride says, and the ground it stands on does not stop it', () => {
    const { project, state } = rideWorld()
    mountUp(state, project)
    const start = state.hero.x
    advance(state, project, right, 0.1)
    // Three times the walking step: a horse, not a stroll.
    expect(state.hero.x - start).toBeCloseTo(SPEED * 3 * 0.1, 3)
    // And the horse's own cell is not a wall in front of the hero.
    expect(canStand(project, 2.5, 3 + FEET_IN_CELL, ['hero', 'npc'], false)).toBe(false)
    expect(canStand(project, 2.5, 3 + FEET_IN_CELL, ['hero', here(project).characters[1].id])).toBe(true)
  })

  it('gets off where there is room, and the mount keeps the cell', () => {
    const { project, state } = rideWorld()
    const horse = here(project).characters[1]
    mountUp(state, project)
    // A second press with nobody in front is the way down.
    expect(mountUp(state, project)).toBe(true)
    expect(state.riding).toBeNull()
    expect(state.hero.y).toBe(4 + FEET_IN_CELL)
    expect(state.hero.x).toBe(2.5)
    expect(horse.x).toBe(2)
    expect(horse.y).toBe(3)
    expect(state.notice?.text).toBe('You get off.')
    // And it can be ridden again from where it was left.
    state.hero.direction = 'up'
    expect(mountUp(state, project)).toBe(true)
    expect(state.riding).toBe(horse.id)
  })

  it('says so when there is no room to get off', () => {
    const { project, state } = rideWorld()
    mountUp(state, project)
    // A ring of trees: the horse is on 2,3, and every neighbour of 2,4 is a wall.
    const tree = TILES.findIndex((tile) => tile.name === 'Tree')
    for (const [col, row] of [[2, 4], [1, 3], [3, 3], [2, 2]]) setTile(here(project).map, col, row, tree)
    expect(mountUp(state, project)).toBe(true)
    expect(state.riding).not.toBeNull()
    expect(state.notice?.text).toBe('There is no room to get off here.')
  })

  it('a boat crosses water that would stop the hero on foot', () => {
    const { project, state } = rideWorld('boat')
    project.rules = { ...project.rules, water: 'block' }
    for (let col = 0; col < 10; col++) setTile(here(project).map, col, 3, TILE_INDEX.water)
    // The hero is on the bank at 2,2 and the boat is at 2,3, in the water.
    const walker = createState(project)
    expect(canStand(project, 3.5, 3 + FEET_IN_CELL, undefined, false)).toBe(false)
    expect(canStand(project, 3.5, 3 + FEET_IN_CELL, undefined, true)).toBe(true)

    mountUp(state, project)
    expect(state.riding).toBe(here(project).characters[1].id)
    advance(state, project, right, 0.2)
    expect(state.hero.x).toBeGreaterThan(3)
    // On foot the same move would never have started.
    advance(walker, project, { up: false, down: true, left: false, right: false }, 0.2)
    expect(walker.hero.y).toBeLessThan(3)
  })

  it('does not drown while it floats, and drowns on foot', () => {
    const { project, state } = rideWorld('boat')
    project.rules = { ...project.rules, water: 'drown' }
    for (let col = 0; col < 10; col++) setTile(here(project).map, col, 3, TILE_INDEX.water)
    mountUp(state, project)
    for (let i = 0; i < Math.ceil(DROWN_SECONDS / 0.1) + 4; i++) advance(state, project, still, 0.1)
    expect(state.wet).toBe(0)
    expect(state.transition).toBeNull()
    expect(state.riding).not.toBeNull()

    // The same water, without a boat under the feet.
    const walker = rideWorld().project
    walker.rules = { ...walker.rules, water: 'drown' }
    for (let col = 0; col < 10; col++) setTile(here(walker).map, col, 3, TILE_INDEX.water)
    const alone = createState(walker)
    alone.hero.x = 2.5
    alone.hero.y = 3 + FEET_IN_CELL
    for (let i = 0; i < Math.ceil(DROWN_SECONDS / 0.1) + 4; i++) advance(alone, walker, still, 0.1)
    expect(alone.transition).not.toBeNull()
  })

  it('leaves the horse behind when a portal takes the hero', () => {
    const { project, state } = rideWorld()
    mountUp(state, project)
    const door = here(project).portals[0] ?? null
    expect(door).toBeNull()
    const portal = {
      id: 'way',
      kind: 'door' as const,
      col: 2,
      row: 3,
      toCol: 5,
      toRow: 5,
      toDirection: 'down' as const,
      transition: 'none' as const,
      sceneId: null,
      placeId: null
    }
    startTrip(state, project, portal)
    expect(state.riding).toBeNull()
    expect(state.hero.y).toBe(5 + FEET_IN_CELL)
  })

  it('remembers what the hero was riding in a save', () => {
    const { project, state } = rideWorld()
    mountUp(state, project)
    const riding = state.riding
    const store = memoryStore()
    store.write(captureSave(state))

    const again = createState(project, store)
    expect(resumeFrom(again, project, store.read())).toBe(true)
    expect(again.riding).toBe(riding)
    expect(again.hero.x).toBe(2.5)
    expect(again.hero.y).toBe(3 + FEET_IN_CELL)

    // A ride that is gone from the world is not believed.
    const tidied = normalizeProject(JSON.parse(JSON.stringify(project)))
    here(tidied).characters = here(tidied).characters.filter((entry) => entry.ride === null)
    const orphan = createState(tidied)
    expect(resumeFrom(orphan, tidied, store.read())).toBe(true)
    expect(orphan.riding).toBeNull()
  })

  it('warns when a ride also holds something, because the climb wins', () => {
    const { project } = rideWorld()
    const horse = here(project).characters[1]
    project.items.push({
      id: 'apple',
      name: 'An apple',
      icon: 'leaf',
      pocket: 'bag',
      effect: 'heal',
      lines: [],
      start: 0,
      job: 'none' as const,
      plants: null,
      days: 1,
      price: 0
    })
    horse.gives = { itemId: 'apple', currencyId: null, count: 1 }
    const issue = checkProject(project).find((entry) => entry.key === 'ride-gives')
    expect(issue?.level).toBe('error')
    expect(issue?.values.name).toBe('Horse')
  })

  it('keeps a boat on the water and a horse on the grass', () => {
    const { project } = rideWorld('boat')
    // A hull with nothing under it: sailing out of a meadow is not a thing.
    expect(canStand(project, 1.5, 4.5, ['hero', here(project).characters[1].id], true)).toBe(false)
    // Water in the cells the body covers, and the same spot is a road.
    setTile(here(project).map, 2, 3, TILE_INDEX.water)
    setTile(here(project).map, 2, 4, TILE_INDEX.water)
    setTile(here(project).map, 3, 3, TILE_INDEX.water)
    setTile(here(project).map, 3, 4, TILE_INDEX.water)
    expect(canStand(project, 2.5, 4.5, ['hero', here(project).characters[1].id], true)).toBe(true)
    // The hero on foot still walks on grass, water rule or not.
    expect(canStand(project, 1.5, 6.5, ['hero'], false)).toBe(true)
  })

  it('will not let anybody board a boat left on dry ground', () => {
    const { project, state } = rideWorld('boat')
    const boat = here(project).characters[1]
    // Right below the boat, looking up at it.
    state.hero.x = boat.x + 0.5
    state.hero.y = boat.y + 1 + FEET_IN_CELL
    state.hero.direction = 'up'
    expect(mountUp(state, project)).toBe(true)
    expect(state.riding).toBeNull()
    expect(state.notice?.text).toBe('This one needs water under it.')

    // The same boat in the water is a boat again.
    setTile(here(project).map, boat.x, boat.y, TILE_INDEX.water)
    expect(mountUp(state, project)).toBe(true)
    expect(state.riding).toBe(boat.id)
  })

  it('says when something floats in a world without water', () => {
    const { project } = rideWorld('boat')
    const issue = checkProject(project).find((entry) => entry.key === 'float-without-water')
    expect(issue?.level).toBe('info')
    expect(issue?.values.name).toBe('Boat')
    // With a lake in the world, the note goes away.
    setTile(here(project).map, 8, 8, TILE_INDEX.water)
    expect(checkProject(project).some((entry) => entry.key === 'float-without-water')).toBe(false)
  })
})

// A prop is a character the story can keep out of sight: where it stands and
// what it waits for are the two things a maker gets wrong first.
describe('props and hidden things', () => {
  function propWorld(): Project {
    return normalizeProject({
      name: 'Props',
      map: { cols: 8, rows: 8, ground: new Array(64).fill(0) },
      characters: [
        { id: 'hero', kind: 'hero', x: 1, y: 1, lines: [] },
        {
          id: 'chest',
          kind: 'chest',
          x: 4,
          y: 4,
          lines: [],
          visibleIf: {
            mode: 'all',
            tests: [{ kind: 'flag', flagId: 'f1', op: 'is', value: true }]
          }
        }
      ],
      flags: [{ id: 'f1', name: 'Asked', kind: 'on', start: false }],
      conversations: [
        {
          id: 't1',
          ownerId: 'hero',
          nodes: [
            {
              id: 'n1',
              lines: ['Hello.'],
              next: null,
              choices: [
                {
                  id: 'c1',
                  text: 'Yes.',
                  when: { mode: 'all', tests: [] },
                  effects: [{ kind: 'flag', flagId: 'f1', op: 'set', value: true }],
                  to: null
                }
              ]
            }
          ]
        }
      ]
    })
  }

  it('says nothing about a flag that only a prop reads', () => {
    const project = propWorld()
    const unread = checkProject(project)
      .filter((issue) => issue.key === 'flag-unread')
      .map((issue) => issue.values.name)
    expect(unread).not.toContain('Asked')
  })

  it('tells two things in one cell apart, because only one of them is seen', () => {
    const project = propWorld()
    placeCharacter(project, 'crate', 4, 4)
    const issue = checkProject(project).find((entry) => entry.key === 'two-in-a-cell')
    expect(issue?.level).toBe('error')
    expect(issue?.values.cell).toBe('4,4')
    expect(issue?.values.first).toBe('Chest')
    expect(issue?.values.second).toBe('Crate')
  })

  it('says a condition on the hero does nothing, since the hero is always there', () => {
    const project = propWorld()
    const hero = here(project).characters[0]
    hero.visibleIf = {
      mode: 'all',
      tests: [{ kind: 'flag', flagId: 'f1', op: 'is', value: true }]
    }
    expect(checkProject(project).some((entry) => entry.key === 'hero-hidden')).toBe(true)
    hero.visibleIf = { mode: 'all', tests: [] }
    expect(checkProject(project).some((entry) => entry.key === 'hero-hidden')).toBe(false)
  })

  it('still catches a number asked of a yes-or-no flag behind a prop', () => {
    const project = propWorld()
    const chest = here(project).characters[1]
    chest.visibleIf = {
      mode: 'all',
      tests: [{ kind: 'flag', flagId: 'f1', op: 'atLeast', value: 2 }]
    }
    const issue = checkProject(project).find((entry) => entry.key === 'flag-not-number')
    expect(issue?.level).toBe('error')
    expect(issue?.values.name).toBe('Asked')
  })
})

// The first panel asks three things, and the answers have to be in the project
// before the first stroke is painted.
describe('a project that begins', () => {
  it('is born empty, the size it was asked for, with the hero in the middle', () => {
    const project = createProjectOfSize({ name: '  Isola  ', cols: 20, rows: 15, menu: false })
    expect(project.name).toBe('Isola')
    expect(here(project).map.cols).toBe(20)
    expect(here(project).map.rows).toBe(15)
    expect(here(project).map.ground).toHaveLength(300)
    expect(here(project).characters).toHaveLength(1)
    const hero = here(project).characters[0]
    expect(hero.kind).toBe('hero')
    expect([hero.x, hero.y]).toEqual([10, 7])
    expect(project.title.menu).toBe(false)
    // Nothing of the example village comes along: no errand, no portal, no chest,
    // and nothing the maker did not ask for — no thing in the bag, no money.
    expect(project.quests).toEqual([])
    expect(here(project).portals).toEqual([])
    expect(project.flags).toEqual([])
    expect(here(project).characters.some((one) => one.kind === 'chest')).toBe(false)
    expect(project.items).toEqual([])
    expect(project.coins.currencies).toEqual([])
    expect(project.coins.enabled).toBe(false)
  })

  it('never leaves a nameless game', () => {
    const project = createProjectOfSize({ name: '   ', cols: 20, rows: 15, menu: true })
    expect(project.name.trim()).not.toBe('')
    expect(project.title.menu).toBe(true)
  })

  it('starts at the menu unless the world says otherwise', () => {
    const project = createEmptyProject()
    expect(project.title.menu).toBe(true)
    const state = createState(project)
    startOpening(state, project)
    expect(state.menu).not.toBeNull()
    expect(state.cutscene).toBeNull()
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
    for (const name of [
      'Water',
      'Wall',
      'Roof',
      // The rock faces and the three pieces of the railing, which fill their
      // cell the way the plaster walls do.
      'Brown rock',
      'Dark rock',
      'White rock',
      'Railing start',
      'Railing middle',
      'Railing end',
      // The mountain of raw rock, which fills its cell like the walls do.
      'Cliff face',
      'Cliff with bones',
      'Cliff with fossils'
    ]) {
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
    setTile(here(project).map, 4, 2, rock)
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
    for (const chunk of source.split(/\n(?:export )?function /).slice(1)) {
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
  it('centres on the hero, and lets the map end where it ends', () => {
    const project = createProjectWithSize(20, 10)
    const state = createState(project)
    state.hero.x = 10
    state.hero.y = 5

    expect(camera(state, project, 8, 4)).toEqual({ x: 6, y: 3, cols: 8, rows: 4 })

    // At the edge of the map the frame does not stop: the background shows
    // through, which is the margin of the picture and not invented ground.
    state.hero.x = 0.5
    state.hero.y = 0.5
    expect(camera(state, project, 8, 4)).toEqual({ x: -3.5, y: -1.5, cols: 8, rows: 4 })

    state.hero.x = 19.5
    state.hero.y = 9.5
    const view = camera(state, project, 8, 4)
    expect(view.x).toBe(15.5)
    expect(view.y).toBe(7.5)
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
  it('cycles 0-1-0-2 at three phases per step and rests on 0', () => {
    const frames = [0, 1 / 3, 2 / 3, 1, 4 / 3].map((steps) => walkFrame(steps))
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
    setTile(here(project).map, 4, 4, 3)
    expect(history.commit(project)).toBe(true)
    expect(history.canUndo).toBe(true)

    const undone = history.undo(project) as Project
    expect(tileAt(here(undone).map, 4, 4)).toBe(0)
    expect(history.canRedo).toBe(true)

    const redone = history.redo(undone) as Project
    expect(tileAt(here(redone).map, 4, 4)).toBe(3)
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
    setTile(here(project).map, 1, 1, 2)
    history.commit(project)
    history.undo(project)
    expect(history.canRedo).toBe(true)

    history.begin(project)
    setTile(here(project).map, 2, 2, 5)
    history.commit(project)
    expect(history.canRedo).toBe(false)
  })

  it('keeps the oldest steps out of memory', () => {
    const project = testProject()
    const history = new History()
    for (let i = 0; i < 200; i++) {
      history.begin(project)
      setTile(here(project).map, i % 10, Math.floor(i / 10) % 10, (i % 5) + 1)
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
    expect(loaded.places[0].characters).toHaveLength(2)
  })

  it('keeps an engine that contains a closing tag from breaking the page', () => {
    const html = buildGameHtml(testProject(), 'const x = "</script>"')
    expect(html.match(/<\/script>/g)).toHaveLength(2)
    expect(html).toContain('<\\/script>')
  })

  it('the page for a phone cannot be zoomed, bounced or greyed by a tap', () => {
    const html = buildGameHtml(testProject(), 'const x = 1', { mobile: true })
    expect(html).toContain('user-scalable=no')
    expect(html).toContain('viewport-fit=cover')
    expect(html).toContain('name="theme-color"')
    expect(html).toContain('overscroll-behavior: none')
    expect(html).toContain('-webkit-tap-highlight-color: transparent')
    // The pad is asked for whatever the browser reports.
    expect(html).toContain('data-pad="always"')
  })

  it('the page for a computer is the quiet one', () => {
    const html = buildGameHtml(testProject(), 'const x = 1')
    expect(html).not.toContain('data-pad="always"')
    expect(html).not.toContain('user-scalable=no')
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
    expect(here(project).characters.length).toBeGreaterThanOrEqual(4)

    const cells = new Set<string>()
    for (const character of here(project).characters) {
      cells.add(`${Math.floor(character.x)},${Math.floor(character.y)}`)
    }
    expect(cells.size).toBe(here(project).characters.length)

    const hero = findHero(project) as { x: number; y: number; id: string }
    expect(canStand(project, hero.x + 0.5, hero.y + 0.5, hero.id)).toBe(true)
  })

  it('starter village: the way over the pond is a bridge, not a path on water', () => {
    const project = createStarterProject()
    const water = TILES.findIndex((tile) => tile.name === 'Water')
    const bridge = TILES.findIndex((tile) => tile.name === 'Bridge')
    // Column 9 crosses the pond on its way to the bridge.
    for (let row = 17; row <= 19; row++) {
      expect(tileAt(here(project).map, 9, row)).not.toBe(water)
      expect(tileAt(here(project).map, 9, row)).toBe(bridge)
    }
  })

  it('empty world: one hero, all grass', () => {
    const project = createEmptyProject()
    expect(here(project).characters).toHaveLength(1)
    expect(here(project).map.ground.every((value) => value === 0)).toBe(true)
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
    expect(readPad(null)).toEqual({
      up: false,
      down: false,
      left: false,
      right: false,
      talk: false,
      bag: false,
      menu: false,
      back: false
    })
    // A pad with a Y button asks for the bag; the A button still talks.
    expect(readPad(pad([0, 0], [3])).bag).toBe(true)
    expect(readPad(pad([0, 0], [0])).talk).toBe(true)
    // Start belongs to the menu now: it is not a second talk key any more.
    const start = readPad(pad([0, 0], [9]))
    expect(start.menu).toBe(true)
    expect(start.talk).toBe(false)
    // B is the way back, and it is a press of its own, not the bag.
    expect(readPad(pad([0, 0], [1]))).toMatchObject({ back: true, bag: false, talk: false })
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
  it('frames every game in the same window, whatever the machine', () => {
    const shapes = [
      [800, 600],
      [1440, 900],
      [1920, 1080],
      [2560, 1440],
      [390, 844]
    ]
    for (const [width, height] of shapes) {
      const one = chooseViewport(width, height)
      expect(one.cols).toBe(FRAME_COLS)
      expect(one.rows).toBe(FRAME_ROWS)
      expect(one.scale).toBeGreaterThanOrEqual(1)
    }
    // The shape of a Game Boy screen, ten tiles by nine.
    expect(FRAME_COLS * 9).toBe(FRAME_ROWS * 10)
  })

  it('picks whole-number zoom, so pixels stay square', () => {
    const small = chooseViewport(800, 600)
    expect(small.scale).toBe(2)

    const big = chooseViewport(1920, 1080)
    expect(big.scale).toBe(3)
    expect(Number.isInteger(big.scale)).toBe(true)
    // The canvas is filled with whole tiles, never a sliver.
    expect(big.cols * 16 * big.scale).toBeLessThanOrEqual(1920)
    expect(big.rows * 16 * big.scale).toBeLessThanOrEqual(1080)
  })

  it('keeps the frame at one to one when the window cannot hold it', () => {
    const tiny = chooseViewport(200, 150)
    expect(tiny.scale).toBe(1)
    expect(tiny.cols).toBe(FRAME_COLS)
    expect(tiny.rows).toBe(FRAME_ROWS)
  })

  it('fills the window on every machine: the frame follows the glass and the picture meets its edges', () => {
    // A wide monitor gets a wider frame, so no backdrop bars flank the picture.
    const big = fitStage(2560, 1440, 1)
    expect(big.cols).toBe(32)
    expect(big.rows).toBe(FRAME_ROWS)
    expect(big.scale).toBe(5)
    expect(big.edgeToEdge).toBe(true)
    expect(big.cssWidth).toBe(2560)
    expect(big.cssHeight).toBe(1440)

    const desk = fitStage(1440, 860, 1)
    expect(desk.cols).toBe(30)
    expect(desk.edgeToEdge).toBe(true)
    expect(desk.cssWidth).toBeLessThanOrEqual(1440)
    expect(desk.cssHeight).toBe(860)

    // A small desktop window is filled the same way.
    const small = fitStage(800, 600, 1)
    expect(small.cssWidth).toBe(800)
    expect(small.cssHeight).toBe(600)

    // A tablet in landscape: the frame widens and the picture takes the width,
    // drawn at enough detail that the browser only shrinks it.
    const tablet = fitStage(1280, 800, 2, true)
    expect(tablet.edgeToEdge).toBe(true)
    expect(tablet.cssWidth).toBe(1280)
    expect(tablet.cssHeight).toBeLessThanOrEqual(800)
    expect(tablet.scale).toBeGreaterThanOrEqual(3)

    // A phone in portrait: the frame grows taller and the width is taken whole.
    const phone = fitStage(390, 844, 3, true)
    expect(phone.cols).toBe(FRAME_COLS)
    expect(phone.rows).toBe(26)
    expect(phone.cssWidth).toBe(390)
    expect(phone.cssHeight).toBeLessThanOrEqual(844)
    expect(phone.scale).toBeLessThanOrEqual(8)

    // A landscape phone fills the height; the frame caps at MAX_FRAME_COLS.
    const sideways = fitStage(844, 390, 3, true)
    expect(sideways.cols).toBe(34)
    expect(sideways.cssHeight).toBe(390)
    expect(sideways.cssWidth).toBeLessThanOrEqual(844)

    // Nothing collapses in a tiny window, and the zoom never passes the cap.
    const tiny = fitStage(200, 150, 3, true)
    expect(tiny.scale).toBeGreaterThanOrEqual(1)
    expect(tiny.cssWidth).toBeLessThanOrEqual(200)
    expect(fitStage(4000, 3000, 3, true).scale).toBeLessThanOrEqual(8)

    // On every shape the picture fills at least one edge of the window, and
    // the frame never shrinks below the Game Boy shape.
    for (const [w, h] of [[2560, 1440], [1440, 860], [800, 600], [1280, 800], [390, 844], [844, 390], [200, 150]] as const) {
      const stage = fitStage(w, h, 1)
      expect(stage.cssWidth === w || stage.cssHeight === h).toBe(true)
      expect(stage.cssWidth).toBeLessThanOrEqual(w)
      expect(stage.cssHeight).toBeLessThanOrEqual(h)
      expect(stage.cols).toBeGreaterThanOrEqual(FRAME_COLS)
      expect(stage.rows).toBeGreaterThanOrEqual(FRAME_ROWS)
    }
  })
})




// ------------------------------- the new parts -------------------------------

/** A minimal PNG header: signature, IHDR, width and height. Nothing to draw. */
function fakePng(width: number, height: number, signed = true): string {
  const bytes = new Uint8Array(33)
  if (signed) bytes.set([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a], 0)
  bytes.set([0, 0, 0, 13], 8)
  bytes.set([0x49, 0x48, 0x44, 0x52], 12)
  bytes.set([(width >>> 24) & 255, (width >>> 16) & 255, (width >>> 8) & 255, width & 255], 16)
  bytes.set([(height >>> 24) & 255, (height >>> 16) & 255, (height >>> 8) & 255, height & 255], 20)
  bytes.set([8, 6, 0, 0, 0], 24)
  let binary = ''
  for (const byte of bytes) binary += String.fromCharCode(byte)
  return `data:image/png;base64,${btoa(binary)}`
}

describe('the sprite sheet format', () => {
  it('knows a character who walks from a thing that stays put', () => {
    expect(classifySheet(48, 96)?.kind).toBe('walker')
    expect(classifySheet(16, 24)?.kind).toBe('prop')
    // Anything else is refused: that is the whole point of a standard.
    expect(classifySheet(32, 96)).toBeNull()
    expect(classifySheet(48, 24)).toBeNull()
    expect(classifySheet(16, 16)).toBeNull()
    expect(classifySheet(64, 96)).toBeNull()
  })

  it('reads the size out of the file, so nothing has to be typed in', () => {
    expect(pngSize(fakePng(48, 96))).toEqual({ width: 48, height: 96 })
    expect(pngSize(fakePng(16, 24))).toEqual({ width: 16, height: 24 })
    expect(pngSize('data:image/png;base64,AAAA')).toBeNull()
    expect(pngSize(fakePng(48, 96, false))).toBeNull()
  })

  it('accepts the two sizes it knows and says why it refuses the others', () => {
    const walker = checkSheet(fakePng(48, 96))
    expect(walker.ok).toBe(true)
    if (walker.ok) expect(walker.shape.cols * walker.shape.rows).toBe(12)

    const prop = checkSheet(fakePng(16, 24))
    expect(prop.ok).toBe(true)
    if (prop.ok) expect(prop.shape.width).toBe(16)

    const odd = checkSheet(fakePng(20, 20))
    expect(odd.ok).toBe(false)
    if (!odd.ok) {
      expect(odd.problem).toEqual({ reason: 'size', width: 20, height: 20 })
    }

    const huge = checkSheet(fakePng(600, 96))
    expect(huge.ok).toBe(false)
    if (!huge.ok) expect(huge.problem.reason).toBe('huge')

    const notPng = checkSheet('data:image/jpeg;base64,AAAA')
    expect(notPng.ok).toBe(false)
    if (!notPng.ok) expect(notPng.problem.reason).toBe('not-png')
  })

  it('puts every frame where it belongs', () => {
    // Three columns, four rows, in the order of DIRECTIONS: down, left, right, up.
    expect(directionRow('down')).toBe(0)
    expect(directionRow('left')).toBe(1)
    expect(directionRow('right')).toBe(2)
    expect(directionRow('up')).toBe(3)
    expect(frameBox(WALKER, directionRow('up'), 2)).toEqual({ x: 32, y: 72, w: 16, h: 24 })
    expect(frameBox(WALKER, 0, 1)).toEqual({ x: 16, y: 0, w: 16, h: 24 })
    // A prop has one frame, and asking for another one does not fall off it.
    expect(frameBox(PROP, 3, 5)).toEqual({ x: 0, y: 0, w: 16, h: 24 })
  })

  it('has a sensible footprint before anything is measured', () => {
    const walker = defaultFeet('walker')
    const prop = defaultFeet('prop')
    expect(walker.w).toBeLessThan(16)
    expect(prop.w).toBeGreaterThanOrEqual(walker.w)
    expect(walker.y + walker.h).toBeLessThanOrEqual(24)
    expect(shapeFor('walker').cols).toBe(3)
    expect(shapeFor('prop').cols).toBe(1)
  })

  it('blocks with the feet the sheet brings, not with the app box', () => {
    const project = normalizeProject({
      map: { cols: 10, rows: 10, ground: new Array(100).fill(0) },
      characters: [
        { id: 'hero', kind: 'hero', x: 5.9, y: 5, lines: [] },
        { id: 'p2', kind: 'farmer', x: 5, y: 5, lines: [], sheetId: 'a1' }
      ],
      assets: [
        {
          id: 'a1',
          name: 'Broom',
          kind: 'prop',
          png: fakePng(16, 24),
          feet: { x: 7, y: 20, w: 2, h: 4 }
        }
      ]
    })
    // A thin broom: standing to its right, the hero does not touch it.
    expect(canStand(project, 5.9, 5.75, 'hero')).toBe(true)

    // The farmer's own box is wider, and would have blocked.
    const withoutSheet = cloneProject(project)
    here(withoutSheet).characters[1].sheetId = null
    expect(canStand(withoutSheet, 5.9, 5.75, 'hero')).toBe(false)
  })
})

describe('portals', () => {
  function portalProject(transition: 'none' | 'fade-black' = 'none'): Project {
    return normalizeProject({
      name: 'Portals',
      map: { cols: 12, rows: 12, ground: new Array(144).fill(0) },
      characters: [{ id: 'hero', kind: 'hero', x: 2, y: 2, lines: [] }],
      portals: [
        {
          id: 'g1',
          kind: 'door',
          col: 3,
          row: 2,
          toCol: 8,
          toRow: 8,
          toDirection: 'down',
          transition,
          sceneId: null
        }
      ]
    })
  }

  it('takes the hero to the other end', () => {
    const project = portalProject()
    const state = createState(project)
    const right = { up: false, down: false, left: false, right: true }
    let landed = false
    for (let i = 0; i < 30 && !landed; i++) {
      advance(state, project, right, 0.02)
      landed = Math.floor(state.hero.y) === 8
    }
    expect(landed).toBe(true)
    expect(Math.floor(state.hero.x)).toBe(8)
    expect(state.hero.direction).toBe('down')
  })

  it('does not bounce back the moment the hero arrives on another portal', () => {
    // A door in, and a door on the very cell you come out on: standing there
    // must not fire the second one, or the two would ping-pong for ever.
    const project = portalProject()
    here(project).portals.push({
      id: 'g2',
      kind: 'teleport',
      col: 8,
      row: 8,
      toCol: 1,
      toRow: 1,
      toDirection: 'down',
      transition: 'none',
      sceneId: null,
      placeId: null
    })
    const state = createState(project)
    startTrip(state, project, here(project).portals[0])
    expect(state.hero.x).toBeCloseTo(8.5)
    expect(state.ignorePortal).toBe(true)
    const still = { up: false, down: false, left: false, right: false }
    for (let i = 0; i < 12; i++) advance(state, project, still, 0.05)
    expect(state.hero.x).toBeCloseTo(8.5)

    // Step off, then back on: now it is a door again.
    const right = { up: false, down: false, left: false, right: true }
    const left = { up: false, down: false, left: true, right: false }
    for (let i = 0; i < 10; i++) advance(state, project, right, 0.02)
    expect(state.ignorePortal).toBe(false)
    let bounced = false
    for (let i = 0; i < 30 && !bounced; i++) {
      advance(state, project, left, 0.02)
      bounced = Math.floor(state.hero.y) === 1
    }
    expect(bounced).toBe(true)
    expect(Math.floor(state.hero.x)).toBe(1)
  })

  it('fades out, moves, fades back in', () => {
    const project = portalProject('fade-black')
    const state = createState(project)
    startTrip(state, project, here(project).portals[0])
    const run = state.transition as TransitionRun
    expect(run.phase).toBe('out')
    expect(state.hero.x).toBeCloseTo(2.5)
    // A tenth of a second is a fifth of the way through a door.
    const still = { up: false, down: false, left: false, right: false }
    advance(state, project, still, 0.1)
    expect(transitionPaint(state.transition)?.cover).toBeCloseTo(0.1 / run.half, 5)
    expect(state.hero.x).toBeCloseTo(2.5)
    // Past the halfway point the hero is already there, and the screen clears.
    for (let i = 0; i < 10; i++) advance(state, project, still, 0.05)
    expect(state.transition).toBeNull()
    expect(state.hero.x).toBeCloseTo(8.5)
    expect(state.hero.y).toBeCloseTo(8 + FEET_IN_CELL)
  })

  it('knows which way a curtain moves', () => {
    const make = (transition: TransitionRun['transition']): TransitionRun => ({
      transition,
      phase: 'out',
      elapsed: 0.2,
      half: 0.4,
      toCol: 0,
      toRow: 0,
      toDirection: 'down',
      placeId: null,
      sceneId: null,
      card: null,
      fight: null,
      song: undefined
    })
    expect(transitionPaint(make('fade-black'))).toEqual({ tone: 'black', cover: 0.5, wipe: null })
    expect(transitionPaint(make('fade-white'))?.tone).toBe('white')
    expect(transitionPaint(make('wipe-left'))).toEqual({ tone: 'black', cover: 0.5, wipe: 'left' })
    expect(transitionPaint(make('wipe-up'))?.wipe).toBe('up')
    expect(transitionPaint(make('wipe-down'))?.wipe).toBe('down')
    expect(transitionPaint(make('wipe-right'))?.wipe).toBe('right')
    expect(transitionPaint(make('none'))).toBeNull()
    // The shapes borrowed from a video editor: each one keeps its own name, so
    // the drawing code can tell them apart.
    expect(transitionPaint(make('pinwheel'))?.wipe).toBe('pinwheel')
    expect(transitionPaint(make('iris'))?.wipe).toBe('iris')
    expect(transitionPaint(make('checker'))?.wipe).toBe('checker')
    expect(transitionPaint(make('barn'))?.wipe).toBe('barn')
    expect(transitionPaint(make('blinds'))?.wipe).toBe('blinds')

    // On the way back the curtain retreats.
    const back = make('fade-black')
    back.phase = 'in'
    expect(transitionPaint(back)?.cover).toBeCloseTo(0.5)
    back.elapsed = 0.4
    expect(transitionPaint(back)?.cover).toBe(0)
  })

})

describe('a world of scenes', () => {
  /** Two scenes joined by one door: the meadow has the hero, the cave a cat. */
  function twoPlaces(): Project {
    return normalizeProject({
      name: 'Two scenes',
      places: [
        {
          id: 'p1',
          name: 'The meadow',
          map: { cols: 12, rows: 12, ground: new Array(144).fill(0) },
          characters: [{ id: 'hero', kind: 'hero', x: 2, y: 2, lines: [] }],
          portals: [
            {
              id: 'g1',
              kind: 'door',
              col: 3,
              row: 2,
              toCol: 4,
              toRow: 4,
              toDirection: 'down',
              transition: 'none',
              sceneId: null,
              placeId: 'p2'
            }
          ]
        },
        {
          id: 'p2',
          name: 'The cave',
          map: { cols: 12, rows: 12, ground: new Array(144).fill(0) },
          characters: [{ id: 'cat', kind: 'cat', x: 9, y: 9, lines: [] }]
        }
      ],
      activePlaceId: 'p1'
    })
  }

  it('follows a door into another scene, and the whole game goes with it', () => {
    const project = twoPlaces()
    const state = createState(project)
    expect(state.placeId).toBe('p1')
    startTrip(state, project, here(project).portals[0])
    expect(project.activePlaceId).toBe('p2')
    expect(state.placeId).toBe('p2')
    // The ground and the people in hand are those of the scene we arrived in.
    expect(here(project).name).toBe('The cave')
    expect(here(project).characters.map((one) => one.id)).toEqual(['cat'])
    expect(state.hero.x).toBeCloseTo(4.5)
    expect(state.hero.y).toBeCloseTo(4 + FEET_IN_CELL)
    // And a death sends the hero back to the door, not to a meadow elsewhere.
    expect(state.start.x).toBeCloseTo(4.5)
    expect(state.start.y).toBeCloseTo(4 + FEET_IN_CELL)
  })

  it('keeps the people of one scene out of the other', () => {
    const project = twoPlaces()
    expect(here(project).characters.map((one) => one.id)).toEqual(['hero'])
    project.activePlaceId = 'p2'
    expect(here(project).characters.map((one) => one.id)).toEqual(['cat'])
    expect(here(project).map.cols).toBe(12)
    // The scene that is not in hand is still whole.
    expect(project.places[0].characters.map((one) => one.id)).toEqual(['hero'])
  })

  it('remembers the scene it was in when the game was saved', () => {
    const project = twoPlaces()
    const state = createState(project)
    startTrip(state, project, here(project).portals[0])
    state.hero.x = 6.5
    const data = captureSave(state)
    expect(data.placeId).toBe('p2')

    // Back to the first scene by hand, then load: the save brings its own.
    project.activePlaceId = 'p1'
    const fresh = createState(project)
    expect(fresh.placeId).toBe('p1')
    expect(applySave(fresh, project, data)).toBe(true)
    expect(project.activePlaceId).toBe('p2')
    expect(fresh.placeId).toBe('p2')
    expect(fresh.hero.x).toBeCloseTo(6.5)
  })

  it('opens an old file that never heard of scenes as one scene', () => {
    const project = normalizeProject({
      name: 'Old',
      map: { cols: 10, rows: 8, ground: new Array(80).fill(0) },
      characters: [{ id: 'hero', kind: 'hero', x: 1, y: 1, lines: [] }]
    })
    expect(project.places).toHaveLength(1)
    // The name at the top of an old file is the name of the game, not of a place.
    expect(project.places[0].name).toBe('New scene')
    expect(project.activePlaceId).toBe(project.places[0].id)
    expect(here(project).characters).toHaveLength(1)
  })

  it('checks a door in the scene it arrives in, not only the one it leaves', () => {
    const project = twoPlaces()
    // Grass in the meadow, a wall where the door of the cave comes out.
    expect(checkProject(project).some((one) => one.key === 'portal-in-wall')).toBe(false)
    setTile(project.places[1].map, 4, 4, TILE_INDEX.wall)
    expect(checkProject(project).some((one) => one.key === 'portal-in-wall')).toBe(true)
  })

  it('counts two things in one cell in each scene, and only there', () => {
    const project = twoPlaces()
    // The cat of the cave stands where the hero of the meadow stands: no clash,
    // because a cell is a cell of its own map.
    project.places[1].characters[0].x = 2
    project.places[1].characters[0].y = 2
    expect(checkProject(project).some((one) => one.key === 'two-in-a-cell')).toBe(false)
    // A second cat on the same cell of the same cave is another story.
    project.places[1].characters.push({ ...project.places[1].characters[0], id: 'cat2' })
    expect(checkProject(project).some((one) => one.key === 'two-in-a-cell')).toBe(true)
  })

  it('notices a boat beached in a scene that is not the one in hand', () => {
    const project = twoPlaces()
    const boat = project.places[1].characters[0]
    boat.kind = 'boat'
    boat.ride = { speed: 2, floats: true }
    boat.moves = 'water'
    expect(checkProject(project).some((one) => one.key === 'ground-forbidden')).toBe(true)
    // The same boat on water is exactly where it wants to be.
    setTile(project.places[1].map, 9, 9, TILE_INDEX.water)
    expect(checkProject(project).some((one) => one.key === 'ground-forbidden')).toBe(false)
  })

  it('keeps a door as a plain door when the scene behind it is gone', () => {
    const project = twoPlaces()
    here(project).portals[0].placeId = 'p9'
    const again = normalizeProject(JSON.parse(JSON.stringify(project)))
    expect(here(again).portals[0].placeId).toBeNull()
    // A door that names its own scene is a stair, and stays in the scene.
    here(project).portals[0].placeId = 'p1'
    const same = normalizeProject(JSON.parse(JSON.stringify(project)))
    expect(here(same).portals[0].placeId).toBeNull()
  })
})

describe('cutscenes', () => {
  function sceneProject(steps: Scene['steps']): Project {
    return normalizeProject({
      map: { cols: 12, rows: 12, ground: new Array(144).fill(0) },
      characters: [
        { id: 'hero', kind: 'hero', x: 2, y: 2, lines: [] },
        { id: 'chest', kind: 'chest', x: 6, y: 6, lines: [] }
      ],
      scenes: [{ id: 's1', name: 'Test', transition: null, steps }]
    })
  }

  const still = { up: false, down: false, left: false, right: false }

  it('waits for a line to be read before going on', () => {
    const project = sceneProject([
      { kind: 'say', speaker: 'Narrator', lines: ['Once upon a time.'] },
      { kind: 'wait', duration: 0.2 }
    ])
    const state = createState(project)
    expect(startScene(state, project, 's1')).toBe(true)
    expect(state.dialogue?.speaker).toBe('Narrator')
    expect(state.cutscene?.waiting).toBe(true)

    advance(state, project, still, 0.1)
    expect(state.cutscene?.step).toBe(0)
    expect(talk(state, project)).toBe(true)
    advance(state, project, still, 0.1)
    expect(state.cutscene?.step).toBe(1)
    advance(state, project, still, 0.1)
    advance(state, project, still, 0.1)
    expect(state.cutscene).toBeNull()
    expect(state.dialogue).toBeNull()
  })

  it('brings a character in with a clip effect', () => {
    const project = sceneProject([
      { kind: 'appear', characterId: 'chest', effect: 'grow', duration: 0.4 }
    ])
    const state = createState(project)
    startScene(state, project, 's1')
    advanceScene(state, project, 0.1)
    const half = actorViewOf(state, 'chest')
    const first = half.scale
    expect(first).toBeGreaterThan(0.2)
    expect(first).toBeLessThan(1)
    expect(half.opacity).toBe(1)
    advanceScene(state, project, 0.1)
    expect(actorViewOf(state, 'chest').scale).toBeGreaterThan(first)
    // And when the scene is over, the costume comes off.
    advanceScene(state, project, 0.1)
    advanceScene(state, project, 0.1)
    expect(state.cutscene).toBeNull()
    expect(actorViewOf(state, 'chest').scale).toBe(1)
    expect(actorViewOf(state, 'chest').visible).toBe(true)
  })

  it('slides a character out and leaves the world as it was', () => {
    const project = sceneProject([
      { kind: 'disappear', characterId: 'chest', effect: 'slide-left', duration: 0.2 }
    ])
    const state = createState(project)
    startScene(state, project, 's1')
    advanceScene(state, project, 0.1)
    expect(actorViewOf(state, 'chest').offsetX).toBeLessThan(0)
    advanceScene(state, project, 0.1)
    expect(state.cutscene).toBeNull()
    expect(actorViewOf(state, 'chest').offsetX).toBe(0)
    expect(actorViewOf(state, 'chest').visible).toBe(true)
  })

  it('walks a character for real, and the walk stays', () => {
    const project = sceneProject([
      { kind: 'move', characterId: 'chest', col: 8, row: 6, duration: 0.2 }
    ])
    const state = createState(project)
    startScene(state, project, 's1')
    const chest = (): { x: number; y: number } => {
      const found = here(project).characters.find((entry) => entry.id === 'chest')
      if (!found) throw new Error('no chest')
      return found
    }
    advanceScene(state, project, 0.1)
    // Halfway: still drawn from the old cell, sliding towards the new one.
    expect(chest().x).toBe(6)
    expect(actorViewOf(state, 'chest').offsetX).toBeGreaterThan(0)
    advanceScene(state, project, 0.1)
    expect(chest().x).toBe(8)
    expect(actorViewOf(state, 'chest').offsetX).toBe(0)
  })

  it('fades, shakes and looks without losing the camera', () => {
    const project = sceneProject([
      { kind: 'fade', colour: 'white', alpha: 1, duration: 0.2 },
      { kind: 'shake', strength: 4, duration: 0.2 },
      { kind: 'look', col: 10, row: 10, duration: 0.2 }
    ])
    const state = createState(project)
    startScene(state, project, 's1')
    advanceScene(state, project, 0.1)
    expect(state.screen.fadeColour).toBe('white')
    expect(state.screen.fadeAlpha).toBeGreaterThan(0.4)
    // The fade ends, the shake starts: halfway through it the screen is moving.
    advanceScene(state, project, 0.1)
    expect(state.screen.shakeX).not.toBe(0)
    // The shake ends and the camera starts to move towards the cell asked for.
    advanceScene(state, project, 0.1)
    expect(state.focus).not.toBeNull()
    expect(state.focus?.x).toBeGreaterThan(3)
    expect(camera(state, project, 6, 6).x).toBeGreaterThan(1)
    // The last step finishes and everything goes back to normal.
    advanceScene(state, project, 0.1)
    expect(state.cutscene).toBeNull()
    expect(state.focus).toBeNull()
    expect(state.screen.fadeAlpha).toBe(0)
  })

  it('can be stopped in the middle without leaving a ghost behind', () => {
    const project = sceneProject([
      { kind: 'appear', characterId: 'chest', effect: 'slide-up', duration: 2 }
    ])
    const state = createState(project)
    startScene(state, project, 's1')
    advanceScene(state, project, 0.1)
    expect(actorViewOf(state, 'chest').offsetY).toBeLessThan(0)
    endScene(state, project)
    expect(state.cutscene).toBeNull()
    expect(actorViewOf(state, 'chest').offsetY).toBe(0)
  })
})

describe('old projects and new fields', () => {
  it('opens a project from before portals and fills in what is missing', () => {
    const old = {
      format: 'lazy-rpg-maker',
      version: 1,
      name: 'Old village',
      map: { cols: 10, rows: 10, ground: new Array(100).fill(3) },
      characters: [
        { id: 'hero', kind: 'hero', x: 1, y: 2, lines: ['Hello.'] },
        { id: 'p2', kind: 'cat', x: 4, y: 4, lines: [] }
      ]
    }
    const project = normalizeProject(old)
    expect(project.version).toBe(14)
    expect(project.assets).toEqual([])
    expect(here(project).portals).toEqual([])
    expect(project.scenes).toEqual([])
    expect(project.transition).toBe('fade-black')
    expect(tileAt(here(project).map, 0, 0)).toBe(3)
    expect(findHero(project)?.direction).toBe('down')
    expect(findHero(project)?.sheetId).toBeNull()
    expect(here(project).characters[1].direction).toBe('down')
    // A world written before openings existed opens with nothing before it.
    expect(project.title).toEqual({ menu: false, introSceneId: null, logoPictureId: null })
    // And one written before the clock keeps no hours, and shows no journal:
    // the book is empty and the badge was never asked for.
    expect(project.time).toEqual({ mode: 'off', startHour: 9, daySeconds: 600, tint: true })
    expect(project.journal).toEqual({ enabled: false, pages: [], badge: false })
    expect(project.menu).toEqual({ style: 'sidebar' })
  })

  it('opens a file written with rooms, and ignores them', () => {
    const project = normalizeProject({
      name: 'Old cellar',
      map: { cols: 10, rows: 10, ground: new Array(100).fill(0) },
      characters: [{ id: 'hero', kind: 'hero', x: 1, y: 1, lines: [] }],
      rooms: [{ id: 'r1', name: 'Cellar', col: 5, row: 5, cols: 4, rows: 4 }],
      portals: [
        {
          id: 'g1',
          kind: 'door',
          col: 2,
          row: 2,
          toCol: 6,
          toRow: 6,
          toDirection: 'down',
          transition: 'none',
          sceneId: null,
          roomId: 'r1'
        }
      ]
    })
    // A room is not part of a place any more: the file loads and the field is
    // simply not there, without a word of complaint.
    expect('rooms' in here(project)).toBe(false)
    // The door still works, and it lands on the cell it names.
    const state = createState(project)
    startTrip(state, project, here(project).portals[0])
    expect(Math.floor(state.hero.x)).toBe(6)
    expect(Math.floor(state.hero.y)).toBe(6)
  })

  it('drops a portal that points at a scene that no longer exists', () => {
    const project = normalizeProject({
      map: { cols: 10, rows: 10, ground: new Array(100).fill(0) },
      characters: [{ id: 'hero', kind: 'hero', x: 1, y: 1, lines: [] }],
      scenes: [{ id: 's1', name: 'Gone', steps: [], transition: null }],
      portals: [
        {
          id: 'g1',
          kind: 'cave',
          col: 2,
          row: 2,
          toCol: 4,
          toRow: 4,
          sceneId: 's1'
        }
      ]
    })
    expect(here(project).portals[0].sceneId).toBe('s1')
    removeScene(project, 's1')
    expect(here(project).portals[0].sceneId).toBeNull()
  })

  it('grows and shrinks a map without losing what was painted', () => {
    const map = createMap(6, 6)
    setTile(map, 2, 3, 7)
    const bigger = resizeMap(map, 9, 8)
    expect(bigger.cols).toBe(9)
    expect(bigger.rows).toBe(8)
    expect(tileAt(bigger, 2, 3)).toBe(7)
    const smaller = resizeMap(bigger, 4, 4)
    expect(tileAt(smaller, 2, 3)).toBe(7)
    expect(tileAt(smaller, 5, 5)).toBe(0)
    // Nothing but the map changes: the coordinates are kept where they fit.
    expect(map.cols).toBe(6)
  })

  it('tells two worlds apart when only a portal moved', () => {
    const project = testProject()
    const copy = cloneProject(project)
    expect(projectsEqual(project, copy)).toBe(true)

    here(copy).portals.push({
      id: 'g1',
      kind: 'door',
      col: 1,
      row: 1,
      toCol: 5,
      toRow: 5,
      toDirection: 'down',
      transition: null,
      sceneId: null,
      placeId: null
    })
    expect(projectsEqual(project, copy)).toBe(false)

    here(copy).portals[0].toCol = 6
    const after = cloneProject(copy)
    expect(projectsEqual(copy, after)).toBe(true)
    here(after).portals[0].toCol = 7
    expect(projectsEqual(copy, after)).toBe(false)
  })

  it('carries the new parts through a clone', () => {
    const project = createStarterProject()
    const copy = cloneProject(project)
    expect(here(copy).portals).toHaveLength(here(project).portals.length)
    expect(copy.scenes[0].steps).toHaveLength(project.scenes[0].steps.length)
    expect(projectsEqual(project, copy)).toBe(true)
    // A deep copy: changing the copy does not touch the original.
    copy.scenes[0].steps.push({ kind: 'wait', duration: 1 })
    expect(project.scenes[0].steps).toHaveLength(5)
  })

  it('a starter world is already a walking game with a portal', () => {
    const project = createStarterProject()
    expect(project.places).toHaveLength(2)
    // Nothing is cut out of the village: the storeroom is a scene of its own.
    for (const place of project.places) expect('rooms' in place).toBe(false)
    expect(project.scenes.length).toBeGreaterThanOrEqual(1)
    expect(here(project).characters.some((entry) => entry.kind === 'hero')).toBe(true)
    // The door of the west house really is a portal, and it points to the scene.
    const door = here(project).portals.find((portal) => portal.col === 8 && portal.row === 10)
    expect(door).toBeTruthy()
    expect(door?.placeId).toBe('p2')
    const back = project.places[1].portals[0]
    expect(back.placeId).toBe('p1')
    expect(project.places[1].map.cols).toBe(15)
    expect(project.places[1].map.rows).toBe(16)
  })
})

describe('the AI list', () => {
  it('starts from the free one, and keeps the others behind it', () => {
    expect(DEFAULT_AI).toBe('duck')
    expect(findAi(DEFAULT_AI).name).toBe('Duck.ai')
    expect(AI_SITES.map((site) => site.id)).toEqual([
      'duck',
      'mistral',
      'claude',
      'gemini',
      'chatgpt'
    ])
  })

  it('gives every site a real address, and never leaves the picker empty', () => {
    for (const site of AI_SITES) {
      expect(site.url.startsWith('https://')).toBe(true)
      expect(site.note.length).toBeGreaterThan(0)
    }
    // A saved preference from a version that had another list still works.
    expect(findAi('something-gone')).toBe(AI_SITES[0])
  })
})

describe('the edge of the map', () => {
  /** Two boxes side by side: a scene leaving on the left, one arriving at 10. */
  const left = { col: 0, row: 0, cols: 10, rows: 8 }
  const next = { col: 10, row: 0, cols: 6, rows: 4 }

  it('names the border a cell sits on', () => {
    expect(edgeSideOf(left, 0, 4)).toBe('left')
    expect(edgeSideOf(left, 9, 4)).toBe('right')
    expect(edgeSideOf(left, 4, 0)).toBe('top')
    expect(edgeSideOf(left, 4, 7)).toBe('bottom')
    // A corner belongs to whichever border is nearest.
    expect(edgeSideOf(left, 0, 0)).toBe('left')
  })

  it('flips a border to the far side', () => {
    expect(oppositeSide('left')).toBe('right')
    expect(oppositeSide('right')).toBe('left')
    expect(oppositeSide('top')).toBe('bottom')
    expect(oppositeSide('bottom')).toBe('top')
  })

  it('walks a fraction along a border and back', () => {
    expect(edgeCell(left, 'left', 0.5)).toEqual({ col: 0, row: 4 })
    expect(edgeCell(left, 'right', 0)).toEqual({ col: 9, row: 0 })
    expect(edgeCell(left, 'top', 1)).toEqual({ col: 9, row: 0 })
    const cell = edgeCell(next, 'bottom', 0.4)
    expect(edgeFraction(next, cell.col, cell.row)).toBeCloseTo(0.4, 5)
  })

  it('sends a path out of one scene and into the far side of the next', () => {
    // Leaving the left border at a quarter of its height.
    const out = edgeCell(left, 'left', 0.25)
    const dest = edgeDestination(left, out.col, out.row, next)
    // It comes back in from the right, at the same relative height, looking left.
    expect(dest).toEqual({ col: 15, row: 1, toDirection: 'left' })
    // And the far end of the path is a cell the hero can stand on.
    expect(onBoxBorder(next, dest.col, dest.row)).toBe(true)
  })

  it('keeps the height when the two scenes are different sizes', () => {
    const tall = { col: 0, row: 0, cols: 20, rows: 20 }
    const dest = edgeDestination(tall, 0, 10, next)
    // Leaving the left border halfway down: in the next scene that is the right
    // border, halfway down, and the hero looks inwards.
    expect(dest).toEqual({ col: 15, row: 2, toDirection: 'left' })
  })

  it('knows which way the path leaves the scene', () => {
    const project = normalizeProject({
      name: 'Edge',
      map: { cols: 12, rows: 10, ground: new Array(120).fill(0) },
      characters: [{ id: 'hero', kind: 'hero', x: 2, y: 2, lines: [] }],
      portals: [
        {
          id: 'e1',
          kind: 'edge',
          col: 9,
          row: 5,
          toCol: 2,
          toRow: 5,
          toDirection: 'right',
          transition: 'none',
          sceneId: null
        }
      ]
    })
    // The scene decides it, and nothing else.
    expect(portalExitDirection(project, here(project).portals[0])).toBe('right')
    const loose = { ...here(project).portals[0], col: 11, row: 3 }
    expect(portalExitDirection(project, loose)).toBe('right')
    const away = { ...here(project).portals[0], col: 0, row: 3 }
    expect(portalExitDirection(project, away)).toBe('left')
  })

  it('moves the far end of a path off a wall, along the same border', () => {
    const project = normalizeProject({
      name: 'Wall',
      map: { cols: 12, rows: 10, ground: new Array(120).fill(0) },
      characters: [{ id: 'hero', kind: 'hero', x: 5, y: 5, lines: [] }]
    })
    const place = here(project)
    // The left border is a wall down to the seventh row: a path coming in at
    // half its height would land inside it, and there are no numbers to type.
    for (let y = 0; y <= 6; y += 1) setTile(place.map, 0, y, TILE_INDEX.wall)
    const cell = freeEdgeCell(place, 'left', 0.5)
    expect(cell.col).toBe(0)
    expect(tileAt(place.map, cell.col, cell.row)).not.toBe(TILE_INDEX.wall)
    expect(cell.row).toBeGreaterThanOrEqual(7)
    // Ground where it lands stays where it was: no nudge without a reason.
    setTile(place.map, 0, 5, TILE_INDEX.stone)
    expect(freeEdgeCell(place, 'left', 0.56)).toEqual({ col: 0, row: 5 })
  })

  it('steps one cell in when the whole border is a wall', () => {
    const project = normalizeProject({
      name: 'Ringed',
      map: { cols: 12, rows: 10, ground: new Array(120).fill(0) },
      characters: [{ id: 'hero', kind: 'hero', x: 5, y: 5, lines: [] }]
    })
    const place = here(project)
    // A scene ringed with trees, like the village: the border itself has no free
    // cell anywhere, and a path has to come in one step inside it.
    for (let x = 0; x < 12; x += 1) {
      setTile(place.map, x, 0, TILE_INDEX.wall)
      setTile(place.map, x, 9, TILE_INDEX.wall)
    }
    for (let y = 0; y < 10; y += 1) {
      setTile(place.map, 0, y, TILE_INDEX.wall)
      setTile(place.map, 11, y, TILE_INDEX.wall)
    }
    const cell = freeEdgeCell(place, 'left', 0.5)
    expect(cell).toEqual({ col: 1, row: 5 })
    expect(tileAt(place.map, cell.col, cell.row)).not.toBe(TILE_INDEX.wall)
  })

  it('carries a path into another scene, at the opposite border', () => {
    const first = { col: 0, row: 0, cols: 20, rows: 10 }
    const second = { col: 0, row: 0, cols: 12, rows: 16 }
    // Out of the right border, a quarter of the way down.
    const out = edgeCell(first, 'right', 0.25)
    const dest = edgeDestination(first, out.col, out.row, second)
    expect(dest).toEqual({ col: 0, row: 3, toDirection: 'right' })
    expect(onBoxBorder(second, dest.col, dest.row)).toBe(true)
  })
})

describe('the zones of a map', () => {
  function twoByTwo(): Project {
    return normalizeProject({
      name: 'Zoned',
      map: { cols: 12, rows: 10, ground: new Array(120).fill(0) },
      characters: [{ id: 'hero', kind: 'hero', x: 1, y: 1, lines: [] }]
    })
  }

  it('marks the cells that were dragged over, whichever way the drag went', () => {
    const project = twoByTwo()
    const forward = addZone(project, { col: 2, row: 3 }, { col: 5, row: 6 })
    expect(forward).not.toBeNull()
    const zone = forward as Zone
    expect(zone.col).toBe(2)
    expect(zone.row).toBe(3)
    expect(zone.cols).toBe(4)
    expect(zone.rows).toBe(4)
    // Backwards and upwards is the same rectangle.
    const back = dragZone({ col: 5, row: 6 }, { col: 2, row: 3 }, here(project).map)
    expect(back).toEqual({ col: 2, row: 3, cols: 4, rows: 4 })
  })

  it('keeps a zone on the map and gives it a name of its own', () => {
    const project = twoByTwo()
    const wide = addZone(project, { col: 9, row: 8 }, { col: 40, row: 40 }) as Zone
    // Clamped to the far corner, never off the edge.
    expect(wide.col + wide.cols).toBeLessThanOrEqual(here(project).map.cols)
    expect(wide.row + wide.rows).toBeLessThanOrEqual(here(project).map.rows)
    expect(wide.name).toBe(t('Zone {n}', { n: 1 }))
    expect(wide.id).toBe('z1')
    const second = addZone(project, { col: 0, row: 0 }, { col: 45, row: 45 }) as Zone
    expect(second.id).toBe('z2')
    expect(second.name).toBe(t('Zone {n}', { n: 2 }))
    // One cell is an area too, and it is the smallest the map allows.
    expect(second.cols).toBe(here(project).map.cols)
    expect(second.rows).toBe(here(project).map.rows)
  })

  it('says which area a cell is in, and the smallest one wins', () => {
    const project = twoByTwo()
    const wood = addZone(project, { col: 1, row: 1 }, { col: 8, row: 8 }) as Zone
    const clearing = addZone(project, { col: 3, row: 3 }, { col: 4, row: 4 }) as Zone
    expect(zoneAt(project, 2, 2)?.id).toBe(wood.id)
    expect(zoneAt(project, 3, 3)?.id).toBe(clearing.id)
    // Off the edge of every area there is no name at all.
    expect(zoneAt(project, 11, 9)).toBeNull()
    // A second zone over the same cells never comes up: the check says so.
    addZone(project, { col: 3, row: 3 }, { col: 4, row: 4 })
    expect(checkProject(project).some((issue) => issue.key === 'zone-twice')).toBe(true)
  })

  it('removes a zone without touching the ground', () => {
    const project = twoByTwo()
    const zone = addZone(project, { col: 1, row: 1 }, { col: 3, row: 3 }) as Zone
    const before = [...here(project).map.ground]
    expect(removeZone(project, zone.id)).toBe(true)
    expect(here(project).zones).toEqual([])
    expect(here(project).map.ground).toEqual(before)
    expect(removeZone(project, zone.id)).toBe(false)
  })

  it('survives a file written by hand', () => {
    const project = normalizeProject({
      name: 'By hand',
      map: { cols: 8, rows: 6, ground: new Array(48).fill(0) },
      characters: [],
      zones: [
        { id: 'z1', name: '  Harbour  ', col: 2, row: 2, cols: 3, rows: 2, ink: 9 },
        { id: 'z1', name: '', col: 0, row: 0, cols: 0, rows: 0 },
        { nonsense: true },
        'not a zone'
      ]
    })
    expect(here(project).zones).toHaveLength(2)
    expect(here(project).zones[0].name).toBe('Harbour')
    // A colour that is not on the list falls back to the first one.
    expect(here(project).zones[0].ink).toBe(ZONE_INKS.length - 1)
    // The second one kept its cells inside the map and got an id of its own.
    expect(here(project).zones[1].id).toBe('z2')
    expect(here(project).zones[1].cols).toBe(1)
    expect(here(project).zones[1].rows).toBe(1)
    expect(here(project).zones[1].name).toBe('z2')
  })

  it('copies the zones with the project, and keeps the rule of the card apart', () => {
    const project = twoByTwo()
    addZone(project, { col: 1, row: 1 }, { col: 2, row: 2 })
    project.rules.zoneCard = { enabled: true, seconds: 3 }
    const copy = cloneProject(project)
    copy.rules.zoneCard.seconds = 5
    copy.places[0].zones[0].name = 'Changed'
    expect(project.rules.zoneCard.seconds).toBe(3)
    expect(here(project).zones[0].name).not.toBe('Changed')
  })

  it('keeps the seconds of the card between one and five', () => {
    const high = normalizeProject({ rules: { zoneCard: { enabled: true, seconds: 99 } } })
    expect(high.rules.zoneCard).toEqual({ enabled: true, seconds: 5 })
    const low = normalizeProject({ rules: { zoneCard: { enabled: true, seconds: 0 } } })
    expect(low.rules.zoneCard.seconds).toBe(1)
    // No setting at all is a card that never shows.
    expect(normalizeProject({}).rules.zoneCard).toEqual({ enabled: false, seconds: 3 })
    // The card on with nothing to say is not a bug a player sees, but a maker
    // should be told before wondering why nothing happens.
    const empty = normalizeProject({ rules: { zoneCard: { enabled: true, seconds: 2 } } })
    expect(checkProject(empty).some((issue) => issue.key === 'zone-card-no-zones')).toBe(true)
  })
})

describe('the name of the area on screen', () => {
  const still = { up: false, down: false, left: false, right: false }
  const right = { up: false, down: false, left: false, right: true }

  function zonedWorld(): Project {
    const project = normalizeProject({
      name: 'Two names',
      rules: { zoneCard: { enabled: true, seconds: 2 } },
      map: { cols: 12, rows: 4, ground: new Array(48).fill(0) },
      characters: [{ id: 'hero', kind: 'hero', x: 1, y: 1, lines: [] }],
      zones: [
        { id: 'z1', name: 'The road', col: 0, row: 0, cols: 6, rows: 4 },
        { id: 'z2', name: 'The field', col: 6, row: 0, cols: 6, rows: 4 }
      ]
    })
    return project
  }

  it('comes up once when the hero walks in, and goes away on its own', () => {
    const project = zonedWorld()
    const state = createState(project)
    advance(state, project, still, 0.1)
    expect(state.zone).toBe('z1')
    expect(state.zoneCard?.text).toBe('The road')
    // Standing still in the same area does not bring it up again.
    for (let i = 0; i < 5; i++) advance(state, project, still, 0.1)
    expect(state.zoneCard?.text).toBe('The road')
    // Two seconds of the world, then it is gone.
    for (let i = 0; i < 30; i++) advance(state, project, still, 0.1)
    expect(state.zoneCard).toBeNull()
    expect(state.zone).toBe('z1')
  })

  it('says the next name when the road becomes a field', () => {
    const project = zonedWorld()
    const state = createState(project)
    advance(state, project, still, 0.1)
    expect(state.zoneCard?.text).toBe('The road')
    // The card of the road is still up when the field begins: the new name takes
    // its place at once, it does not wait for the old one to finish.
    let frames = 0
    while (state.zone !== 'z2' && frames < 40) {
      advance(state, project, right, 0.1)
      frames += 1
    }
    expect(state.zone).toBe('z2')
    expect(state.zoneCard?.text).toBe('The field')
  })

  it('says nothing at all when the rule is off', () => {
    const project = zonedWorld()
    project.rules.zoneCard.enabled = false
    const state = createState(project)
    advance(state, project, still, 0.1)
    // The area is still known: the name is what the rule turns off.
    expect(state.zone).toBe('z1')
    expect(state.zoneCard).toBeNull()
  })
})

describe('where a character may walk', () => {
  /** A meadow with a river across the middle: dry above row 4, wet below. */
  function riverWorld(extra: Record<string, unknown> = {}): Project {
    const project = normalizeProject({
      name: 'River',
      map: { cols: 10, rows: 8, ground: new Array(80).fill(0) },
      characters: [{ id: 'hero', kind: 'hero', x: 2, y: 2, lines: [] }],
      ...extra
    })
    for (let row = 4; row <= 5; row++) {
      for (let col = 0; col < 10; col++) setTile(here(project).map, col, row, TILE_INDEX.water)
    }
    return project
  }

  function walkDown(state: ReturnType<typeof createState>, project: Project, frames: number) {
    const down = { up: false, down: true, left: false, right: false }
    for (let i = 0; i < frames; i++) advance(state, project, down, 0.1)
  }

  it('keeps a body that cannot swim out of the water, whatever the rule says', () => {
    const project = riverWorld()
    project.rules.water = 'walk'
    const hero = here(project).characters[0]
    hero.moves = 'land'
    const state = createState(project)
    walkDown(state, project, 40)
    // Stuck on the bank: row 3 is the last dry one.
    expect(Math.floor(state.hero.y)).toBe(3)
    expect(state.notice?.text).toBe('You cannot go into the water.')
  })

  it('keeps a body made for water in it, and off the grass', () => {
    const project = riverWorld()
    const hero = here(project).characters[0]
    hero.moves = 'water'
    // The world has to let a body into the water at all, or the two rules fight
    // each other: the checks say so, and this world is set up to agree.
    project.rules.water = 'walk'
    // A fish starts in the river, not on the meadow.
    hero.x = 2
    hero.y = 4
    const state = createState(project)
    walkDown(state, project, 12)
    // It swims down the river and never climbs out on the far bank.
    expect(isWaterAt(project, Math.floor(state.hero.x), Math.floor(state.hero.y))).toBe(true)
    expect(state.notice?.text).toBe('You cannot leave the water.')
  })

  it('reads the rule of the kind when the file says nothing', () => {
    const project = riverWorld()
    expect(here(project).characters[0].moves).toBe('both')
    const placed = placeCharacter(project, 'sign', 1, 6)
    expect(placed.moves).toBe('still')
    const boat = placeCharacter(project, 'boat', 3, 4)
    expect(boat.moves).toBe('water')
    // A value that is not one of the four falls back to the kind.
    const odd = normalizeProject({
      characters: [{ id: 'hero', kind: 'hero', x: 1, y: 1, moves: 'flying' }]
    })
    expect(here(odd).characters[0].moves).toBe('both')
  })

  it('gives the mount the last word while the hero is riding', () => {
    const project = riverWorld()
    project.rules.water = 'swim'
    const horse = placeCharacter(project, 'horse', 2, 3)
    const state = createState(project)
    state.riding = horse.id
    state.hero.x = 2.5
    state.hero.y = 3 + FEET_IN_CELL
    walkDown(state, project, 20)
    // A horse does not swim, even in a world where people do.
    expect(Math.floor(state.hero.y)).toBe(3)
  })

  it('refuses to carry anybody on a thing that never moves', () => {
    const project = riverWorld()
    const stone = placeCharacter(project, 'sign', 2, 3)
    stone.ride = { speed: 2, floats: false }
    const state = createState(project)
    expect(talk(state, project)).toBe(true)
    // No question is asked: a sign with a saddle is told no, not asked.
    expect(state.ask).toBeNull()
    expect(state.riding).toBeNull()
    expect(state.notice?.text).toBe('This one does not move.')
  })

  it('says when the rule of the body and the rule of the world cannot both hold', () => {
    // A hero who lives in water, in a world where water is a wall.
    const drowned = normalizeProject({
      rules: { water: 'block' },
      characters: [{ id: 'hero', kind: 'hero', x: 1, y: 1, moves: 'water' }]
    })
    expect(checkProject(drowned).some((issue) => issue.key === 'hero-water-clash')).toBe(true)

    // A hero who never moves: no game at all.
    const frozen = normalizeProject({ characters: [{ id: 'hero', kind: 'hero', moves: 'still' }] })
    const issues = checkProject(frozen)
    expect(issues.some((issue) => issue.key === 'hero-never-moves')).toBe(true)
    expect(issues.find((issue) => issue.key === 'hero-never-moves')?.level).toBe('error')

    // A saddle on a sign.
    const silly = riverWorld()
    const sign = placeCharacter(silly, 'sign', 1, 1)
    sign.ride = { speed: 2, floats: false }
    expect(checkProject(silly).some((issue) => issue.key === 'still-with-ride')).toBe(true)
  })

  it('notices a body standing where it cannot walk', () => {
    const project = riverWorld()
    const fish = placeCharacter(project, 'cat', 2, 2)
    fish.moves = 'water'
    const forbidden = checkProject(project).filter((issue) => issue.key === 'ground-forbidden')
    expect(forbidden).toHaveLength(1)
    expect(forbidden[0].values.where).toBe('land')
    // On the river it is exactly where it wants to be.
    moveCharacter(project, fish.id, 2, 4)
    expect(checkProject(project).some((issue) => issue.key === 'ground-forbidden')).toBe(false)
  })
})

describe('water, hearts and coming back', () => {
  function wetProject(): Project {
    const project = normalizeProject({
      name: 'Water',
      map: { cols: 10, rows: 10, ground: new Array(100).fill(0) },
      characters: [{ id: 'hero', kind: 'hero', x: 2, y: 2, lines: [] }]
    })
    // A pond three rows deep, with a wall at the bottom: the hero who walks in
    // has to stand in the water, which is what drowning is about.
    for (let row = 4; row <= 6; row++) {
      for (let col = 0; col < 10; col++) setTile(here(project).map, col, row, 4)
    }
    for (let col = 0; col < 10; col++) setTile(here(project).map, col, 7, 6)
    return project
  }

  const down = { up: false, down: true, left: false, right: false }
  const still = { up: false, down: false, left: false, right: false }

  function walkDown(state: ReturnType<typeof createState>, project: Project, frames: number) {
    for (let i = 0; i < frames; i++) advance(state, project, down, 0.1)
  }

  it('lets the hero walk over water when the world says so', () => {
    const project = wetProject()
    project.rules.water = 'walk'
    const state = createState(project)
    walkDown(state, project, 10)
    expect(state.hero.y).toBeGreaterThan(4)
    expect(state.swimming).toBe(false)
  })

  it('swims, and changes sprite, in the water', () => {
    const project = wetProject()
    project.rules.water = 'swim'
    const state = createState(project)
    // Ten frames would carry the hero right across the one row of water.
    walkDown(state, project, 4)
    expect(Math.floor(state.hero.y)).toBe(4)
    expect(state.swimming).toBe(true)
    // Getting out dries the hero off.
    const up = { up: true, down: false, left: false, right: false }
    for (let i = 0; i < 2; i++) advance(state, project, up, 0.1)
    expect(Math.floor(state.hero.y)).toBe(3)
    expect(state.swimming).toBe(false)
  })

  it('answers with a notice when the water is not meant to be entered', () => {
    const project = wetProject()
    project.rules.water = 'warn'
    const state = createState(project)
    walkDown(state, project, 10)
    expect(state.hero.y).toBeLessThan(4)
    expect(state.notice?.text).toBe('You cannot swim.')
    // A message is not a dialogue box: it goes away on its own.
    for (let i = 0; i < Math.ceil(NOTICE_SECONDS / 0.1) + 2; i++) {
      advance(state, project, still, 0.1)
    }
    expect(state.notice).toBeNull()
  })

  it('says why when the hero pushes against a blocked edge', () => {
    const project = wetProject()
    const state = createState(project)
    state.hero.x = 2.5
    state.hero.y = 3 + 0.4
    state.hero.direction = 'down'
    // The action key, facing the water, with nothing to talk to.
    expect(talk(state, project)).toBe(true)
    expect(state.notice?.text).toBe('The water is too deep.')
  })

  it('drowns, fades out and comes back at the start', () => {
    const project = wetProject()
    project.rules.water = 'drown'
    const state = createState(project)
    walkDown(state, project, 4)
    expect(Math.floor(state.hero.y)).toBe(4)
    // The clock only runs while the hero is in the water.
    for (let i = 0; i < Math.ceil(DROWN_SECONDS / 0.1) + 2; i++) {
      advance(state, project, still, 0.1)
    }
    expect(state.transition).toBeTruthy()
    for (let i = 0; i < 20; i++) advance(state, project, still, 0.1)
    expect(state.transition).toBeNull()
    expect(Math.floor(state.hero.x)).toBe(2)
    expect(Math.floor(state.hero.y)).toBe(2)
    expect(state.hp).toBe(0)
  })

  it('loses a heart, and starts again from the beginning when they run out', () => {
    const project = wetProject()
    project.rules.water = 'drown'
    project.rules.health = 'hearts'
    project.rules.hearts = 2
    project.rules.respawn = 'safe'
    const state = createState(project)
    expect(state.hp).toBe(2)

    walkDown(state, project, 4)
    for (let i = 0; i < Math.ceil(DROWN_SECONDS / 0.1) + 2; i++) {
      advance(state, project, still, 0.1)
    }
    expect(state.hp).toBe(1)
    for (let i = 0; i < 20; i++) advance(state, project, still, 0.1)
    // Safe ground: the last dry cell, just above the water.
    expect(isWaterAt(project, 2, 3)).toBe(false)
    expect(Math.floor(state.hero.y)).toBe(3)

    walkDown(state, project, 4)
    for (let i = 0; i < Math.ceil(DROWN_SECONDS / 0.1) + 2; i++) {
      advance(state, project, still, 0.1)
    }
    // The last heart takes the hero back to where the game began, with the
    // hearts full again: dying is not a game over here.
    expect(state.hp).toBe(2)
    for (let i = 0; i < 20; i++) advance(state, project, still, 0.1)
    expect(Math.floor(state.hero.x)).toBe(2)
    expect(Math.floor(state.hero.y)).toBe(2)
  })

  it('fills in the rules and the look of an old project', () => {
    const old = normalizeProject({ name: 'Old', version: 1 })
    expect(old.rules).toEqual(DEFAULT_RULES)
    expect(old.style).toEqual(DEFAULT_STYLE)
    // A project from before the pixel faces and the sizes gets both.
    expect(old.style.size).toBe('normal')
    expect(old.style.font).toBe(DEFAULT_STYLE.font)
    const strange = normalizeProject({
      name: 'Strange',
      rules: { water: 'fly', health: 'hearts', hearts: 99, respawn: 'moon' },
      style: { box: 'neon', font: 'comic', text: 'pink' }
    })
    expect(strange.rules.water).toBe(DEFAULT_RULES.water)
    expect(strange.rules.respawn).toBe('start')
    expect(strange.rules.hearts).toBe(9)
    expect(strange.style.box).toBe(DEFAULT_STYLE.box)
    expect(strange.style.font).toBe(DEFAULT_STYLE.font)
    expect(strange.style.text).toBe(DEFAULT_STYLE.text)
    expect(strange.style.size).toBe('normal')
    // A face the maker knows, and a size, are kept as they are.
    const pixel = normalizeProject({ name: 'Pixel', style: { font: 'pocket-round', size: 'large' } })
    expect(pixel.style.font).toBe('pocket-round')
    expect(pixel.style.size).toBe('large')
    expect(normalizeProject({ name: 'Odd', style: { size: 'enormous' } }).style.size).toBe('normal')
  })
})

describe('the kind of fight a world has', () => {
  const keys = (project: Project) => checkProject(project).map((issue) => issue.key)

  /** A world with a slime next to the hero: the smallest fight there is. */
  function fightProject(extra: Record<string, unknown> = {}): Project {
    return normalizeProject({
      name: 'Fight',
      map: { cols: 10, rows: 10, ground: new Array(100).fill(0) },
      characters: [
        { id: 'hero', kind: 'hero', x: 2, y: 2, lines: [] },
        { id: 'mage', kind: 'mage', x: 3, y: 2, lines: ['Careful.'] }
      ],
      ...extra
    })
  }

  it('fights in no particular way until the author says otherwise', () => {
    // A project written before combat existed, and a project written by hand
    // with a mechanic that does not exist: both open as a quiet world.
    expect(fightProject().combat.kind).toBe('none')
    expect(fightProject({ combat: { kind: 'laser-tag' } }).combat.kind).toBe('none')
    expect(fightProject({ combat: { kind: 'grid-3x3' } }).combat.kind).toBe('grid-3x3')
    expect(COMBAT_KINDS).toHaveLength(7)
  })

  it('offers six ways to fight, each with the game it comes from', () => {
    expect(COMBAT_KINDS).toHaveLength(7)
    for (const kind of COMBAT_KINDS) {
      const system = COMBAT_SYSTEMS[kind]
      if (kind === 'none') {
        expect(system.game).toBe('')
        continue
      }
      // A machine and a year, not a mood: that is what tells a maker what the
      // fight feels like.
      expect(system.game).toMatch(/Game Boy/)
      expect(system.how.length).toBeGreaterThanOrEqual(2)
      expect(system.parts.length).toBeGreaterThanOrEqual(2)
    }
  })

  it('replaces a mechanic it no longer offers with the nearest one', () => {
    const old = fightProject({ combat: { kind: 'talk-fuse' } })
    expect(old.combat.kind).toBe('turn-types')
    const cards = fightProject({ combat: { kind: 'deck-timebar' } })
    expect(cards.combat.kind).toBe('timebar')
    const brawl = fightProject({ combat: { kind: 'beat-em-up' } })
    expect(brawl.combat.kind).toBe('action-items')
  })

  it('builds a scene that fits the mechanic it belongs to', () => {
    const project = fightProject({ combat: { kind: 'turn-types' } })
    const turns = battleSceneSteps(project, 'turn-types')
    // A fight does not open on a black screen: the stage shakes, the foe walks in.
    expect(turns.some((step) => step.kind === 'fade')).toBe(false)
    expect(turns[0].kind).toBe('shake')
    expect(turns.some((step) => step.kind === 'say')).toBe(true)
    // A foe already in the world walks into the fight.
    expect(
      turns.some((step) => step.kind === 'appear' && step.characterId === 'mage')
    ).toBe(true)

    const brawl = battleSceneSteps(project, 'cursor-timing')
    expect(brawl[0].kind).toBe('shake')

    // A mechanic fought on the map, and a world with no fighting at all, get no
    // scene: there is nothing to play in one.
    expect(battleSceneSteps(project, 'action-items')).toEqual([])
    expect(battleSceneSteps(project, 'timebar')).not.toEqual([])
    expect(battleSceneSteps(project, 'time-energy')).toEqual([])
    expect(battleSceneSteps(project, 'none')).toEqual([])
  })

  it('starts the fight when the hero talks to a foe', () => {
    const project = fightProject({
      combat: { kind: 'turn-types' },
      scenes: [
        {
          id: 's1',
          name: 'The fight',
          kind: 'battle',
          transition: null,
          steps: [{ kind: 'say', speaker: '', lines: ['It begins.'] }]
        }
      ]
    })
    here(project).characters[1].battleSceneId = 's1'
    // The mage is on the right: the hero has to be looking that way.
    here(project).characters[0].direction = 'right'
    const state = createState(project)
    expect(talk(state, project)).toBe(true)
    // With the turn mechanic the fight is played on its own screen, and the scene
    // is what plays when the fight is won. The fight opens on the black of a
    // transition: let the screen come back.
    for (let i = 0; i < 20 && state.transition; i += 1) advance(state, project, NO_INPUT, 0.1)
    expect(state.fight?.foeId).toBe(here(project).characters[1].id)
    expect(state.fight?.battle?.foe.hp).toBeGreaterThan(0)
    expect(state.cutscene).toBeNull()
    expect(state.dialogue).toBeNull()

    // A world with the sliding mark plays its own fight, on the same screen.
    const marked = fightProject({ combat: { kind: 'cursor-timing' } })
    here(marked).characters[1].battleSceneId = 's1'
    here(marked).characters[0].direction = 'right'
    const marking = createState(marked)
    expect(talk(marking, marked)).toBe(true)
    for (let i = 0; i < 20 && marking.transition; i += 1) advance(marking, marked, NO_INPUT, 0.1)
    expect(marking.fight?.mode).toBe('cursor')

    // A world whose mechanic is not wired to the keys still plays the scene
    // straight away.
    const plain = fightProject({
      combat: { kind: 'grid-3x3' },
      scenes: [
        {
          id: 's1',
          name: 'The fight',
          kind: 'battle',
          transition: null,
          steps: [{ kind: 'say', speaker: '', lines: ['It begins.'] }]
        }
      ]
    })
    here(plain).characters[1].battleSceneId = 's1'
    here(plain).characters[0].direction = 'right'
    const staged = createState(plain)
    expect(talk(staged, plain)).toBe(true)
    expect(staged.fight).toBeNull()
    expect(staged.cutscene?.sceneId).toBe('s1')
    expect(staged.dialogue?.lines).toEqual(['It begins.'])

    // Without a fight scene the same neighbour is back to talking.
    here(project).characters[1].battleSceneId = null
    const again = createState(project)
    expect(talk(again, project)).toBe(true)
    expect(again.dialogue?.lines).toEqual(['Careful.'])
    expect(again.cutscene).toBeNull()
  })

  it('says what is missing before a fight can happen', () => {
    // A scene-based mechanic with no scene to play it in.
    expect(keys(fightProject({ combat: { kind: 'turn-types' } }))).toContain('combat-no-scene')

    const battle = {
      id: 's1',
      name: 'The fight',
      kind: 'battle',
      transition: null,
      steps: [{ kind: 'say', speaker: '', lines: ['It begins.'] }]
    }

    // A battle scene in a world where nobody fights.
    const peaceful = fightProject({ combat: { kind: 'none' }, scenes: [battle] })
    expect(keys(peaceful)).toContain('combat-none-with-battle-scene')

    // A fight in a world with no hearts: nobody can lose.
    const bloodless = fightProject({ combat: { kind: 'turn-types' }, scenes: [battle] })
    bloodless.rules.health = 'none'
    expect(keys(bloodless)).toContain('combat-without-hearts')

    // A battle scene with nobody in it, and a fighter with no battle sprite.
    const empty = fightProject({
      combat: { kind: 'turn-types' },
      scenes: [{ ...battle, steps: [{ kind: 'wait', duration: 0.2 }] }]
    })
    expect(keys(empty)).toContain('battle-without-fighters')

    const staged = {
      ...battle,
      steps: [{ kind: 'face', characterId: 'mage', direction: 'down' } as SceneStep]
    }
    const unarmed = fightProject({ combat: { kind: 'turn-types' }, scenes: [staged] })
    unarmed.rules.health = 'hearts'
    here(unarmed).characters[1].battleSceneId = 's1'
    expect(keys(unarmed)).toContain('battle-sprite-missing')
    here(unarmed).characters[1].combatSheetId = 'sheet-1'
    expect(keys(unarmed)).not.toContain('battle-sprite-missing')
  })

  it('does not leave a foe pointing at a fight that was deleted', () => {
    const project = fightProject({
      combat: { kind: 'turn-types' },
      scenes: [
        {
          id: 's1',
          name: 'The fight',
          kind: 'battle',
          transition: null,
          steps: [{ kind: 'say', speaker: '', lines: ['It begins.'] }]
        }
      ]
    })
    here(project).characters[1].battleSceneId = 's1'
    expect(removeScene(project, 's1')).toBe(true)
    expect(here(project).characters[1].battleSceneId).toBeNull()
  })
})

describe('the errands of a world', () => {
  /** A village with a giver, a neighbour, a chest and one item to ask for. */
  function errandProject(quest: Record<string, unknown>): Project {
    return normalizeProject({
      name: 'Errands',
      map: { cols: 12, rows: 12, ground: new Array(144).fill(0) },
      characters: [
        { id: 'hero', kind: 'hero', x: 2, y: 2, lines: [], direction: 'right' },
        { id: 'giver', kind: 'farmer', x: 3, y: 2, lines: ['A fine day.'] },
        { id: 'neighbour', kind: 'mage', x: 6, y: 6, lines: ['Hello.'] },
        {
          id: 'box',
          kind: 'chest',
          x: 8,
          y: 8,
          lines: [],
          gives: { itemId: 'i1', currencyId: null, count: 2 }
        }
      ],
      items: [
        { id: 'i1', name: 'Herb', icon: 'leaf', pocket: 'bag', effect: 'heal', lines: [], start: 0 },
        { id: 'i2', name: 'Coin of thanks', icon: 'gem', pocket: 'bag', effect: 'none', lines: [], start: 0 }
      ],
      coins: { enabled: true, currencies: [{ id: 'c1', name: 'Gold', symbol: 'G', start: 0 }] },
      quests: [{ id: 'q1', name: 'The herb', ...quest }]
    })
  }

  /** What is on screen right now, read at the moment of asking. */
  const linesOf = (state: GameState): string[] => state.dialogue?.lines ?? []

  const base = {
    kind: 'talk',
    giverId: 'giver',
    targetId: 'neighbour',
    itemId: null,
    count: 1,
    col: 0,
    row: 0,
    offer: ['Go and see the mage.'],
    remind: ['The mage is waiting.'],
    done: ['You did it.'],
    reward: { itemId: 'i2', currencyId: null, count: 1 }
  }

  it('offers, waits, and closes with the reward', () => {
    const project = errandProject(base)
    const quest = project.quests[0]
    const state = createState(project)
    expect(questStateOf(state, quest)).toBe('offered')

    // The first conversation is the offer: one second later the errand exists.
    expect(talk(state, project)).toBe(true)
    expect(linesOf(state)).toEqual(['Go and see the mage.'])
    expect(questStateOf(state, quest)).toBe('active')

    // Talking again is the reminder, and it does not move anything.
    state.dialogue = null
    expect(talk(state, project)).toBe(true)
    expect(linesOf(state)).toEqual(['The mage is waiting.'])
    expect(questStateOf(state, quest)).toBe('active')

    // The mage is two cells away: a word with them makes the errand ready.
    state.dialogue = null
    const mage = here(project).characters.find((one) => one.id === 'neighbour')
    expect(mage).toBeDefined()
    expect(state.quests['q1']).toBe('active')
    state.hero.x = mage!.x + 0.5
    state.hero.y = mage!.y + FEET_IN_CELL + 0.6
    state.hero.direction = 'up'
    expect(talk(state, project)).toBe(true)
    expect(questStateOf(state, quest)).toBe('ready')

    // Back to the giver: the thanks and the thing in the bag.
    state.dialogue = null
    state.hero.x = here(project).characters[1].x + 0.5
    state.hero.y = here(project).characters[1].y + 1 + FEET_IN_CELL
    state.hero.direction = 'up'
    expect(talk(state, project)).toBe(true)
    expect(linesOf(state)).toEqual(['You did it.'])
    expect(questStateOf(state, quest)).toBe('done')
    expect(state.bag).toEqual([{ id: 'i2', count: 1 }])
    // A finished errand goes back to the character's own lines.
    state.dialogue = null
    expect(talk(state, project)).toBe(true)
    expect(linesOf(state)).toEqual(['A fine day.'])
  })

  it('takes the things over, and pays for them', () => {
    const project = errandProject({ ...base, kind: 'fetch', targetId: '', itemId: 'i1', count: 2 })
    const quest = project.quests[0]
    const state = createState(project)
    expect(talk(state, project)).toBe(true)
    expect(questStateOf(state, quest)).toBe('active')
    expect(questHasItems(state, quest)).toBe(false)

    // Empty handed: the reminder, and the errand stays where it is.
    state.dialogue = null
    addItem(state, project, 'i1', 1)
    expect(talk(state, project)).toBe(true)
    expect(linesOf(state)).toEqual(['The mage is waiting.'])
    expect(questStateOf(state, quest)).toBe('active')

    // One more herb, and the conversation is the end of it: the herbs go, the
    // reward arrives.
    addItem(state, project, 'i1', 1)
    state.dialogue = null
    expect(talk(state, project)).toBe(true)
    expect(questStateOf(state, quest)).toBe('done')
    expect(state.bag.some((entry) => entry.id === 'i1')).toBe(false)
    expect(state.bag).toEqual([{ id: 'i2', count: 1 }])
  })

  it('asks only for the thing to be in the bag', () => {
    const project = errandProject({ ...base, kind: 'find', targetId: '', itemId: 'i1', count: 1 })
    const quest = project.quests[0]
    const state = createState(project)
    talk(state, project)
    state.dialogue = null
    expect(questStateOf(state, quest)).toBe('active')
    addItem(state, project, 'i1', 1)
    refreshQuests(state, project)
    expect(questStateOf(state, quest)).toBe('ready')
  })

  it('counts a place reached, and a fight fought', () => {
    const visit = errandProject({ ...base, kind: 'visit', targetId: '', col: 5, row: 5 })
    const state = createState(visit)
    talk(state, visit)
    state.dialogue = null
    refreshQuests(state, visit)
    expect(questStateOf(state, visit.quests[0])).toBe('active')
    state.hero.x = 5.5
    state.hero.y = 5.5
    refreshQuests(state, visit)
    expect(questStateOf(state, visit.quests[0])).toBe('ready')

    // A fight is done when the battle scene has played out.
    const fight = normalizeProject({
      name: 'Fight',
      map: { cols: 10, rows: 10, ground: new Array(100).fill(0) },
      characters: [
        { id: 'hero', kind: 'hero', x: 2, y: 2, lines: [], direction: 'right' },
        { id: 'giver', kind: 'farmer', x: 3, y: 2, lines: [] },
        { id: 'foe', kind: 'cat', x: 6, y: 6, lines: [], battleSceneId: 'b1' }
      ],
      scenes: [
        {
          id: 'b1',
          name: 'The fight',
          kind: 'battle',
          transition: null,
          steps: [{ kind: 'wait', duration: 0.2 }]
        }
      ],
      quests: [
        {
          id: 'q1',
          name: 'The cat',
          kind: 'fight',
          giverId: 'giver',
          targetId: 'foe',
          offer: ['Deal with the cat.'],
          remain: [],
          done: ['Good.']
        }
      ]
    })
    const fightState = createState(fight)
    talk(fightState, fight)
    fightState.dialogue = null
    expect(questStateOf(fightState, fight.quests[0])).toBe('active')
    startScene(fightState, fight, 'b1')
    const still = { up: false, down: false, left: false, right: false }
    for (let i = 0; i < 10 && fightState.cutscene; i++) advance(fightState, fight, still, 0.1)
    expect(fightState.cutscene).toBeNull()
    expect(questStateOf(fightState, fight.quests[0])).toBe('ready')
  })

  it('waits when the bag is full, instead of losing the reward', () => {
    const project = errandProject({
      ...base,
      kind: 'find',
      targetId: '',
      itemId: 'i1',
      count: 1,
      reward: { itemId: 'i2', currencyId: null, count: 1 }
    })
    project.bag.capacity = 1
    const state = createState(project)
    talk(state, project)
    state.dialogue = null
    addItem(state, project, 'i1', 1)
    refreshQuests(state, project)
    // The bag is full of herbs: the reward cannot come in, so the errand waits.
    state.dialogue = null
    expect(talk(state, project)).toBe(true)
    expect(questStateOf(state, project.quests[0])).toBe('ready')
    expect(state.notice?.text).toBe('Your bag is full.')
  })

  it('drops the errands that point at nothing', () => {
    const project = normalizeProject({
      map: { cols: 8, rows: 8, ground: new Array(64).fill(0) },
      characters: [
        { id: 'hero', kind: 'hero', x: 2, y: 2, lines: [] },
        { id: 'giver', kind: 'farmer', x: 3, y: 2, lines: [] }
      ],
      items: [{ id: 'i1', name: 'Herb', icon: 'leaf', pocket: 'bag', effect: 'heal', lines: [], start: 1 }],
      quests: [
        { id: 'ok', name: 'Fine', kind: 'find', giverId: 'giver', itemId: 'i1', offer: ['a'] },
        { id: 'ghost', name: 'Ghost giver', kind: 'find', giverId: 'nobody', itemId: 'i1', offer: ['a'] },
        { id: 'lost', name: 'Lost item', kind: 'find', giverId: 'giver', itemId: 'gone', offer: ['a'] },
        { id: 'self', name: 'Self talk', kind: 'talk', giverId: 'giver', targetId: 'giver', offer: ['a'] },
        { id: 'nofight', name: 'No place', kind: 'visit', giverId: 'giver', offer: ['a'] }
      ]
    })
    expect(project.quests.map((quest) => quest.id)).toEqual(['ok'])
  })

  it('carries the errands in a save, and drops the deleted ones', () => {
    const project = errandProject(base)
    const store = memoryStore()
    const state = createState(project, store)
    talk(state, project)
    state.dialogue = null
    state.quests['q1'] = 'ready'
    saveNow(state)

    const again = createState(project, store)
    expect(applySave(again, project, again.store?.read() ?? null)).toBe(true)
    expect(again.quests['q1']).toBe('ready')

    // A quest removed from the project is simply not there any more.
    const without = { ...project, quests: [] }
    expect(applySave(again, without as Project, again.store?.read() ?? null)).toBe(true)
    expect(again.quests).toEqual({})
  })

  it('says what is wrong with an errand', () => {
    const keys = (project: Project) => checkProject(project).map((issue) => issue.key)
    expect(keys(errandProject(base))).not.toContain('quest-no-lines')

    const silent = errandProject({ ...base, offer: [], done: [] })
    expect(keys(silent)).toContain('quest-no-lines')

    const twice = errandProject(base)
    twice.quests.push({ ...twice.quests[0], id: 'q2', name: 'Another' })
    expect(keys(twice)).toContain('quest-same-giver')

    const nowhere = errandProject({ ...base, kind: 'find', targetId: '', itemId: 'i2', reward: null })
    nowhere.quests.push({
      ...nowhere.quests[0],
      id: 'q2',
      name: 'The payment',
      giverId: 'neighbour',
      kind: 'visit',
      col: 1,
      row: 1,
      reward: { itemId: 'i2', currencyId: null, count: 1 }
    })
    expect(keys(nowhere)).not.toContain('quest-nowhere')
    const lost = errandProject({ ...base, kind: 'find', targetId: '', itemId: 'i9' })
    expect(lost.quests).toEqual([])
  })

  it('starts the starter village with one errand that can be finished', () => {
    const project = createStarterProject()
    expect(project.quests).toHaveLength(1)
    expect(checkProject(project)).toEqual([])
    const quest = project.quests[0]
    expect(quest.kind).toBe('fetch')
    expect(here(project).characters.some((c) => c.id === quest.giverId)).toBe(true)
    const holders = project.places.flatMap((place) => place.characters)
    expect(holders.some((c) => c.gives?.itemId === quest.itemId)).toBe(true)
  })
})

describe('the opening, the menu and the saves', () => {
  /** A world with a card, a menu and a chest to come back for. */
  function openingProject(extra: Record<string, unknown> = {}): Project {
    return normalizeProject({
      name: 'Opening',
      map: { cols: 12, rows: 12, ground: new Array(144).fill(0) },
      characters: [
        { id: 'hero', kind: 'hero', x: 2, y: 2, lines: [] },
        { id: 'box', kind: 'chest', x: 6, y: 6, lines: [], gives: { itemId: null, currencyId: null, count: 0 } }
      ],
      scenes: [
        {
          id: 's1',
          name: 'The opening',
          kind: 'title',
          transition: null,
          steps: [
            { kind: 'logo', text: 'Studio', duration: 0.2 },
            { kind: 'logo', text: 'A game', duration: 0.2 }
          ]
        }
      ],
      title: { menu: true, introSceneId: null },
      ...extra
    })
  }

  const still = { up: false, down: false, left: false, right: false }

  /** Lets the opening play to its end, a tenth of a second at a time. */
  function playOut(state: GameState, project: Project): void {
    for (let i = 0; i < 40 && state.cutscene; i++) advance(state, project, still, 0.1)
  }

  it('starts in the world when a world has nothing before it', () => {
    const project = normalizeProject({
      name: 'Plain',
      map: { cols: 8, rows: 8, ground: new Array(64).fill(0) },
      characters: [{ id: 'hero', kind: 'hero', x: 3, y: 3, lines: [] }]
    })
    const state = createState(project)
    startOpening(state, project)
    expect(state.cutscene).toBeNull()
    expect(state.menu).toBeNull()
    expect(Math.floor(state.hero.x)).toBe(3)
  })

  it('plays the cards, then asks what to do', () => {
    const project = openingProject()
    const state = createState(project)
    startOpening(state, project)
    expect(state.cutscene?.sceneId).toBe('s1')
    // A card is not a scene step you skip: it lasts its seconds and goes.
    advance(state, project, still, 0.1)
    expect(state.cutscene?.step).toBe(0)
    playOut(state, project)
    expect(state.cutscene).toBeNull()
    expect(state.menu).toEqual({ index: 0 })
  })

  it('offers continue only when there is something to continue', () => {
    const project = openingProject()
    const store = memoryStore()
    const fresh = createState(project, store)
    startOpening(fresh, project)
    playOut(fresh, project)
    expect(menuEntries(fresh)).toEqual(['new'])

    // Somebody played: the menu of the next game has two doors.
    store.write(captureSave(fresh))
    const again = createState(project, store)
    startOpening(again, project)
    playOut(again, project)
    expect(menuEntries(again)).toEqual(['new', 'continue'])
  })

  it('walks the cursor round and round', () => {
    const project = openingProject()
    const store = memoryStore()
    const state = createState(project, store)
    store.write(captureSave(state))
    startOpening(state, project)
    playOut(state, project)
    expect(menuEntries(state)).toHaveLength(2)
    menuMove(state, 1)
    expect(state.menu?.index).toBe(1)
    menuMove(state, 1)
    expect(state.menu?.index).toBe(0)
    menuMove(state, -1)
    expect(state.menu?.index).toBe(1)
  })

  it('begins from the top, or from where the last game was left', () => {
    const project = openingProject()
    const store = memoryStore()

    // A game that got somewhere: the hero moved, the purse had something in it.
    const played = createState(project, store)
    played.hero.x = 8.5
    played.hero.y = 7.5
    played.bag = [{ id: 'i1', count: 2 }]
    saveNow(played)

    const state = createState(project, store)
    startOpening(state, project)
    playOut(state, project)
    menuMove(state, 1)
    expect(menuConfirm(state, project)).toBe(true)
    expect(state.menu).toBeNull()
    expect(state.hero.x).toBe(8.5)
    expect(state.hero.y).toBe(7.5)

    // And a new game forgets all of it.
    openMenu(state)
    expect(menuConfirm(state, project)).toBe(true)
    expect(state.hero.x).toBe(2.5)
    expect(state.bag).toEqual([])
  })

  it('plays the introduction after a new game, and not after continue', () => {
    const project = normalizeProject({
      ...JSON.parse(JSON.stringify(openingProject())),
      scenes: [
        {
          id: 's1',
          name: 'The opening',
          kind: 'title',
          transition: null,
          steps: [{ kind: 'logo', text: 'Studio', duration: 0.2 }]
        },
        {
          id: 's2',
          name: 'The story so far',
          kind: 'story',
          transition: null,
          steps: [{ kind: 'say', speaker: '', lines: ['Long ago.'] }]
        }
      ],
      title: { menu: true, introSceneId: 's2' }
    })
    const store = memoryStore()
    const saved = createState(project, store)
    saved.hero.x = 9.5
    saveNow(saved)

    const fresh = createState(project, store)
    startOpening(fresh, project)
    playOut(fresh, project)
    menuConfirm(fresh, project)
    expect(fresh.cutscene?.sceneId).toBe('s2')

    const resumed = createState(project, store)
    startOpening(resumed, project)
    playOut(resumed, project)
    menuMove(resumed, 1)
    menuConfirm(resumed, project)
    expect(resumed.cutscene).toBeNull()
    expect(resumed.hero.x).toBe(9.5)
  })

  it('keeps a save in a store, and reads it back', () => {
    const project = openingProject()
    const kept = new Map<string, string>()
    const storage = {
      getItem: (key: string) => kept.get(key) ?? null,
      setItem: (key: string, value: string) => {
        kept.set(key, value)
      },
      removeItem: (key: string) => {
        kept.delete(key)
      }
    }
    const store = localStore(saveKey(project), storage)
    expect(store.read()).toBeNull()

    const state = createState(project, store)
    state.hero.x = 5.5
    state.opened = ['box']
    expect(saveNow(state)).toBe(true)
    expect(kept.has(saveKey(project))).toBe(true)

    const back = createState(project, localStore(saveKey(project), storage))
    expect(back.hasSave).toBe(true)
    expect(back.store?.read()?.hero.x).toBe(5.5)
    expect(back.store?.read()?.opened).toEqual(['box'])
  })

  it('forgets quietly when the storage refuses to keep anything', () => {
    const project = openingProject()
    const broken = {
      getItem: () => {
        throw new Error('no')
      },
      setItem: () => {
        throw new Error('no')
      },
      removeItem: () => {
        throw new Error('no')
      }
    }
    const store = localStore(saveKey(project), broken)
    const state = createState(project, store)
    expect(saveNow(state)).toBe(true)
    // The save lives in the memory of this page, and nowhere else.
    expect(store.read()?.hero.x).toBe(state.hero.x)
  })

  it('drops what no longer exists when a save comes back', () => {
    const project = normalizeProject({
      name: 'Narrow',
      map: { cols: 8, rows: 8, ground: new Array(64).fill(0) },
      characters: [{ id: 'hero', kind: 'hero', x: 2, y: 2, lines: [] }],
      rules: { water: 'block', health: 'hearts', hearts: 3, respawn: 'safe' },
      items: [{ id: 'i1', name: 'Bread', icon: 'potion', pocket: 'bag', effect: 'heal', lines: [], start: 0 }]
    })
    const state = createState(project)
    const kept = {
      version: 1,
      at: 0,
      hero: { x: 400, y: -12, direction: 'left' as const },
      start: { x: 1.5, y: 1.5, direction: 'down' as const },
      hp: 90,
      bag: [
        { id: 'i1', count: 3 },
        { id: 'gone', count: 4 }
      ],
      purse: { c1: 10, ghost: 4 },
      opened: ['nowhere'],
      faced: ['nobody'],
      quests: {},
      minutes: 0
    }
    expect(applySave(state, project, kept)).toBe(true)
    // Pulled back into the map, and health no higher than the world allows.
    expect(Math.floor(state.hero.x)).toBe(7)
    expect(Math.floor(state.hero.y)).toBe(0)
    expect(state.hp).toBe(3)
    expect(state.bag).toEqual([{ id: 'i1', count: 3 }])
    expect(state.opened).toEqual([])
    expect(state.faced).toEqual([])
    expect(state.purse).toEqual({})
  })

  it('reads a hand written save, and refuses rubbish', () => {
    expect(readSave(null)).toBeNull()
    expect(readSave({ hero: { x: 'nope', y: 1 } })).toBeNull()
    const read = readSave({
      hero: { x: 3, y: 4, direction: 'up' },
      bag: [{ id: 'a', count: 2 }, { id: '', count: 1 }, { id: 'b', count: -3 }],
      purse: { gold: 12 },
      opened: ['box', 7]
    })
    expect(read).not.toBeNull()
    expect(read?.hero).toEqual({ x: 3, y: 4, direction: 'up' })
    expect(read?.bag).toEqual([{ id: 'a', count: 2 }])
    expect(read?.purse).toEqual({ gold: 12 })
    expect(read?.opened).toEqual(['box'])
    expect(read?.version).toBe(2)
  })

  it('writes a save when the hero lands somewhere', () => {
    const project = normalizeProject({
      name: 'Saver',
      map: { cols: 12, rows: 12, ground: new Array(144).fill(0) },
      characters: [{ id: 'hero', kind: 'hero', x: 2, y: 2, lines: [] }],
      portals: [
        {
          id: 'g1',
          kind: 'door',
          col: 3,
          row: 2,
          toCol: 8,
          toRow: 8,
          toDirection: 'down',
          transition: 'none',
          sceneId: null,
          placeId: null
        }
      ]
    })
    const store = memoryStore()
    const state = createState(project, store)
    const right = { up: false, down: false, left: false, right: true }
    let landed = false
    for (let i = 0; i < 40 && !landed; i++) {
      advance(state, project, right, 0.02)
      landed = Math.floor(state.hero.y) === 8
    }
    expect(landed).toBe(true)
    const saved = store.read()
    expect(saved).not.toBeNull()
    expect(Math.floor(saved?.hero.y ?? 0)).toBe(8)
  })

  it('remembers the chests already opened', () => {
    const project = normalizeProject({
      name: 'Loot',
      map: { cols: 10, rows: 10, ground: new Array(100).fill(0) },
      characters: [
        { id: 'hero', kind: 'hero', x: 2, y: 2, lines: [] },
        {
          id: 'box',
          kind: 'chest',
          x: 2,
          y: 3,
          lines: [],
          gives: { itemId: 'i1', currencyId: null, count: 1 }
        }
      ],
      items: [
        { id: 'i1', name: 'Bread', icon: 'potion', pocket: 'bag', effect: 'heal', lines: [], start: 0 }
      ]
    })
    const store = memoryStore()
    const state = createState(project, store)
    expect(talk(state, project)).toBe(true)
    expect(state.opened).toContain('box')
    saveNow(state)

    const again = createState(project, store)
    const resumed = again.store?.read() ?? null
    expect(applySave(again, project, resumed)).toBe(true)
    // The chest is empty in this game too: the gift was already taken.
    expect(again.opened).toContain('box')
    const box = here(project).characters.find((character) => character.id === 'box')
    expect(box).toBeDefined()
    expect(takeGift(again, project, box!)).toBe(false)
    expect(again.bag).toEqual([{ id: 'i1', count: 1 }])
  })

  it('turns the grass, plants a seed, waters it and picks the turnip', () => {
    const project = normalizeProject({
      name: 'Farm',
      map: { cols: 10, rows: 10, ground: new Array(100).fill(0) },
      time: { mode: 'game', startHour: 8, daySeconds: 300, tint: false },
      farm: { enabled: true, seasonDays: 10, startSeason: 'spring', water: true, energy: 10 },
      characters: [{ id: 'hero', kind: 'hero', x: 2, y: 2, lines: [] }],
      items: [
        { id: 'i1', name: 'Turnip', icon: 'leaf', pocket: 'bag', effect: 'message', lines: [], start: 0, job: 'none', plants: null, days: 1, price: 8 },
        { id: 'i2', name: 'Turnip seeds', icon: 'leaf', pocket: 'bag', effect: 'message', lines: [], start: 5, job: 'seed', plants: 'i1', days: 2, price: 0 },
        { id: 'i3', name: 'Watering can', icon: 'can', pocket: 'bag', effect: 'message', lines: [], start: 1, job: 'can', plants: null, days: 1, price: 0 },
        { id: 'i4', name: 'Hoe', icon: 'hoe', pocket: 'bag', effect: 'message', lines: [], start: 1, job: 'hoe', plants: null, days: 1, price: 0 }
      ]
    })
    const state = createState(project)
    // The hero faces down, at the cell below.
    const col = 2
    const row = 3
    const key = cropKey('p1', col, row)
    expect(groundAt(project, state, col, row)).toBe(0) // grass

    expect(farmAction(state, project)).toBe(true)
    expect(groundAt(project, state, col, row)).toBe(TILE_INDEX.soil)
    expect(state.energy).toBe(8)

    expect(farmAction(state, project)).toBe(true)
    expect(state.crops[key]).toBeDefined()
    expect(state.crops[key].grown).toBe(0)
    expect(cropStage(project, state.crops[key])).toBe(0)
    expect(state.bag.find((entry) => entry.id === 'i2')?.count).toBe(4)

    // Watering the first day, then a night.
    expect(farmAction(state, project)).toBe(true)
    expect(state.crops[key].watered).toBe(1)
    nextDay(state, project, true)
    expect(state.day).toBe(2)
    expect(state.crops[key].grown).toBe(1)
    expect(cropStage(project, state.crops[key])).toBe(1)
    expect(state.energy).toBe(10)

    // The second day, and the second night: two days is what the seed asks.
    expect(farmAction(state, project)).toBe(true)
    nextDay(state, project, true)
    expect(state.crops[key].grown).toBe(2)
    expect(cropStage(project, state.crops[key])).toBe(2)

    expect(farmAction(state, project)).toBe(true)
    expect(state.crops[key]).toBeUndefined()
    expect(state.bag.find((entry) => entry.id === 'i1')?.count).toBe(1)
    expect(state.energy).toBe(9)
  })

  it('leaves a crop where it is when nobody waters it', () => {
    const project = normalizeProject({
      name: 'Dry',
      map: { cols: 10, rows: 10, ground: new Array(100).fill(0) },
      time: { mode: 'game', startHour: 8, daySeconds: 300, tint: false },
      farm: { enabled: true, seasonDays: 10, startSeason: 'spring', water: true, energy: 0 },
      characters: [{ id: 'hero', kind: 'hero', x: 2, y: 2, lines: [] }],
      items: [
        { id: 'i1', name: 'Turnip', icon: 'leaf', pocket: 'bag', effect: 'message', lines: [], start: 0, job: 'none', plants: null, days: 1, price: 0 },
        { id: 'i2', name: 'Turnip seeds', icon: 'leaf', pocket: 'bag', effect: 'message', lines: [], start: 1, job: 'seed', plants: 'i1', days: 1, price: 0 }
      ]
    })
    const state = createState(project)
    const key = cropKey('p1', 2, 3)
    // No hoe, so the hero plants on the grass? No: the cell must be soil, and a
    // cell painted as soil is soil from the start.
    here(project).map.ground[3 * 10 + 2] = TILE_INDEX.soil
    expect(farmAction(state, project)).toBe(true)
    expect(state.crops[key]).toBeDefined()
    nextDay(state, project, true)
    expect(state.crops[key].grown).toBe(0)
    // Water it and it grows.
    here(project).map.ground[3 * 10 + 2] = TILE_INDEX.soil
    const withCan = normalizeProject({
      ...JSON.parse(JSON.stringify(project)),
      items: [
        ...project.items,
        { id: 'i3', name: 'Watering can', icon: 'can', pocket: 'bag', effect: 'message', lines: [], start: 1, job: 'can', plants: null, days: 1, price: 0 }
      ]
    })
    const wet = createState(withCan)
    wet.crops[key] = { seedId: 'i2', itemId: 'i1', grown: 0, watered: 0 }
    expect(farmAction(wet, withCan)).toBe(true)
    expect(wet.crops[key].watered).toBe(wet.day)
    nextDay(wet, withCan, true)
    expect(wet.crops[key].grown).toBe(1)
    expect(cropStage(withCan, wet.crops[key])).toBe(2)
  })

  it('turns the day over at midnight, with half the energy', () => {
    const project = normalizeProject({
      name: 'Late',
      map: { cols: 10, rows: 10, ground: new Array(100).fill(0) },
      time: { mode: 'game', startHour: 8, daySeconds: 60, tint: false },
      farm: { enabled: true, seasonDays: 10, startSeason: 'spring', water: false, energy: 20 },
      characters: [{ id: 'hero', kind: 'hero', x: 2, y: 2, lines: [] }],
      items: []
    })
    const state = createState(project)
    state.minutes = 1439
    advanceClock(state, project, 1)
    expect(state.day).toBe(2)
    expect(state.minutes).toBe(0)
    expect(state.energy).toBe(10)
  })

  it('puts the hero to bed when the energy runs out, and wakes them at home', () => {
    const project = normalizeProject({
      name: 'Tired',
      map: { cols: 10, rows: 10, ground: new Array(100).fill(0) },
      time: { mode: 'game', startHour: 8, daySeconds: 300, tint: false },
      farm: { enabled: true, seasonDays: 10, startSeason: 'spring', water: false, energy: 2 },
      characters: [
        { id: 'hero', kind: 'hero', x: 2, y: 2, lines: [] },
        { id: 'bed', kind: 'bed', x: 6, y: 6, lines: [] }
      ],
      items: [
        { id: 'i1', name: 'Hoe', icon: 'hoe', pocket: 'bag', effect: 'message', lines: [], start: 1, job: 'hoe', plants: null, days: 1, price: 0 }
      ]
    })
    const store = memoryStore()
    const state = createState(project, store)
    state.home = { placeId: 'p1', x: 5, y: 5 }
    // One turn of the soil is the whole day: the hero is worn out on the spot.
    expect(farmAction(state, project)).toBe(true)
    expect(state.energy).toBe(0)
    expect(state.transition?.sleep).toBe(true)
    // The black half goes by, and the morning comes with the hero at home.
    for (let i = 0; i < 12; i++) {
      advance(state, project, { up: false, down: false, left: false, right: false }, 0.1)
    }
    expect(state.day).toBe(2)
    expect(state.energy).toBe(2)
    expect(Math.floor(state.hero.x)).toBe(5)
    expect(Math.floor(state.hero.y)).toBe(5)
  })

  it('sleeps in a bed and remembers where home is', () => {
    const project = normalizeProject({
      name: 'Home',
      map: { cols: 10, rows: 10, ground: new Array(100).fill(0) },
      time: { mode: 'off', startHour: 8, daySeconds: 300, tint: false },
      farm: { enabled: true, seasonDays: 10, startSeason: 'spring', water: false, energy: 5 },
      characters: [
        { id: 'hero', kind: 'hero', x: 3, y: 3, lines: [] },
        { id: 'bed', kind: 'bed', x: 3, y: 4, lines: [] }
      ],
      items: []
    })
    const state = createState(project)
    // Facing the bed, the action key sleeps.
    expect(talk(state, project)).toBe(true)
    expect(state.home).toEqual({ placeId: 'p1', x: 3, y: 3 })
    expect(state.transition?.sleep).toBe(true)
    for (let i = 0; i < 12; i++) {
      advance(state, project, { up: false, down: false, left: false, right: false }, 0.1)
    }
    expect(state.day).toBe(2)
    expect(state.energy).toBe(5)
    expect(state.minutes).toBe(6 * 60)
  })

  it('gives each season its own days and its own greens', () => {
    const project = normalizeProject({
      name: 'Seasons',
      map: { cols: 10, rows: 10, ground: new Array(100).fill(0) },
      farm: { enabled: true, seasonDays: 5, startSeason: 'spring' },
      characters: [{ id: 'hero', kind: 'hero', x: 2, y: 2, lines: [] }],
      items: []
    })
    // Five day seasons: spring opens the world, and the four take turns.
    expect(seasonOf(project, 1)).toBe('spring')
    expect(seasonOf(project, 5)).toBe('spring')
    expect(seasonOf(project, 6)).toBe('summer')
    expect(seasonOf(project, 11)).toBe('autumn')
    expect(seasonOf(project, 16)).toBe('winter')
    expect(seasonOf(project, 21)).toBe('spring')
    expect(dayOfSeason(project, 6)).toBe(1)
    expect(dayOfSeason(project, 7)).toBe(2)
    // A world without a farm is an endless spring whatever the day says.
    const plain = normalizeProject({ name: 'Plain', map: { cols: 5, rows: 5, ground: new Array(25).fill(0) } })
    expect(seasonOf(plain, 400)).toBe('spring')
    // The greens move: autumn is not the spring palette.
    expect(SEASON_GREENS.autumn.grass).not.toBe(SEASON_GREENS.spring.grass)
  })

  it('turns the seasons, the bed and midnight off one at a time', () => {
    // Seasons off: one endless spring, and the calendar counts plain days.
    const endless = normalizeProject({
      name: 'Endless spring',
      map: { cols: 10, rows: 10, ground: new Array(100).fill(0) },
      farm: { enabled: true, seasons: false, seasonDays: 5 },
      characters: [{ id: 'hero', kind: 'hero', x: 2, y: 2, lines: [] }],
      items: []
    })
    expect(seasonOf(endless, 11)).toBe('spring')
    expect(dayOfSeason(endless, 11)).toBe(11)
    const endlessState = createState(endless)
    endlessState.day = 11
    expect(farmLines(endless, endlessState)).toEqual(['Day 11', 'Energy 30/30'])

    // The same project with seasons on says autumn, and the menu follows.
    const seasonal = normalizeProject({
      name: 'Seasons',
      map: { cols: 10, rows: 10, ground: new Array(100).fill(0) },
      farm: { enabled: true, seasons: true, seasonDays: 5 },
      characters: [{ id: 'hero', kind: 'hero', x: 2, y: 2, lines: [] }],
      items: []
    })
    expect(seasonOf(seasonal, 11)).toBe('autumn')
    expect(farmLines(seasonal, endlessState)).toEqual(['Autumn 1', 'Energy 30/30'])

    // Beds off: a bed is furniture, so the action key does not end the day and
    // no bed becomes home. The world keeps a clock, because a farm with no bed
    // and no clock would have no way for a day to end (see test/locks.test.ts).
    const noBeds = normalizeProject({
      name: 'No beds',
      map: { cols: 10, rows: 10, ground: new Array(100).fill(0) },
      time: { mode: 'game', startHour: 9, daySeconds: 300, tint: false },
      farm: { enabled: true, bed: false },
      characters: [
        { id: 'hero', kind: 'hero', x: 2, y: 2, lines: [] },
        { id: 'bed', kind: 'bed', x: 3, y: 2, lines: [] }
      ],
      items: []
    })
    const noBedsState = createState(noBeds)
    expect(sleepInBed(noBedsState, noBeds)).toBe(false)
    expect(noBedsState.home).toBeNull()
    // With the rule on, the same bed ends the day.
    const withBeds = normalizeProject({
      name: 'Beds',
      map: { cols: 10, rows: 10, ground: new Array(100).fill(0) },
      farm: { enabled: true, bed: true },
      characters: [
        { id: 'hero', kind: 'hero', x: 2, y: 2, lines: [] },
        { id: 'bed', kind: 'bed', x: 3, y: 2, lines: [] }
      ],
      items: []
    })
    const withBedsState = createState(withBeds)
    expect(sleepInBed(withBedsState, withBeds)).toBe(true)
    expect(withBedsState.home).toEqual({ placeId: 'p1', x: 2, y: 2 })

    // Midnight off: the hour wraps to the morning and the day stays put.
    const noMidnight = normalizeProject({
      name: 'No midnight',
      map: { cols: 10, rows: 10, ground: new Array(100).fill(0) },
      time: { mode: 'game', startHour: 23, daySeconds: 60, tint: false },
      farm: { enabled: true, midnight: false },
      characters: [{ id: 'hero', kind: 'hero', x: 2, y: 2, lines: [] }],
      items: []
    })
    const night = createState(noMidnight)
    advanceClock(night, noMidnight, 120)
    expect(night.day).toBe(1)
    // With the rule on, midnight is a new day with half the energy.
    const withMidnight = normalizeProject({
      name: 'Midnight',
      map: { cols: 10, rows: 10, ground: new Array(100).fill(0) },
      time: { mode: 'game', startHour: 23, daySeconds: 60, tint: false },
      farm: { enabled: true, midnight: true, energy: 30 },
      characters: [{ id: 'hero', kind: 'hero', x: 2, y: 2, lines: [] }],
      items: []
    })
    const turning = createState(withMidnight)
    advanceClock(turning, withMidnight, 120)
    expect(turning.day).toBe(2)
    expect(turning.energy).toBe(15)
  })

  it('says when a farm cannot work: a seed into nothing, no tools, no bed', () => {
    const bare = normalizeProject({
      name: 'Bare farm',
      map: { cols: 10, rows: 10, ground: new Array(100).fill(0) },
      farm: { enabled: true },
      characters: [{ id: 'hero', kind: 'hero', x: 2, y: 2, lines: [] }],
      items: [
        {
          id: 'i1',
          name: 'Turnip seeds',
          icon: 'leaf',
          pocket: 'bag',
          effect: 'message',
          lines: [],
          start: 1,
          job: 'seed',
          plants: null
        }
      ]
    })
    const bareKeys = checkProject(bare).map((issue) => issue.key)
    expect(bareKeys).toContain('farm-seed-empty')
    expect(bareKeys).toContain('farm-no-bed')

    // A seed that names an item nobody wrote is just as empty.
    const lost = normalizeProject({
      name: 'Lost seed',
      map: { cols: 10, rows: 10, ground: new Array(100).fill(0) },
      farm: { enabled: true },
      characters: [{ id: 'hero', kind: 'hero', x: 2, y: 2, lines: [] }],
      items: [
        {
          id: 'i1',
          name: 'Seeds of a lost plant',
          icon: 'leaf',
          pocket: 'bag',
          effect: 'message',
          lines: [],
          start: 1,
          job: 'seed',
          plants: 'i99'
        }
      ]
    })
    expect(checkProject(lost).some((issue) => issue.key === 'farm-seed-empty')).toBe(true)

    // A hoe in the bag and a bed on the map: nothing left to complain about.
    const whole = normalizeProject({
      name: 'Whole farm',
      map: { cols: 10, rows: 10, ground: new Array(100).fill(0) },
      farm: { enabled: true },
      characters: [
        { id: 'hero', kind: 'hero', x: 2, y: 2, lines: [] },
        { id: 'bed', kind: 'bed', x: 4, y: 4, lines: [] }
      ],
      items: [
        {
          id: 'i1',
          name: 'Hoe',
          icon: 'hoe',
          pocket: 'bag',
          effect: 'message',
          lines: [],
          start: 1,
          job: 'hoe'
        }
      ]
    })
    const wholeKeys = checkProject(whole).map((issue) => issue.key)
    expect(wholeKeys).not.toContain('farm-seed-empty')
    expect(wholeKeys).not.toContain('farm-no-tools')
    expect(wholeKeys).not.toContain('farm-no-bed')

    // The farm off: no harvest, no complaints.
    const off = normalizeProject({
      name: 'No farm',
      map: { cols: 10, rows: 10, ground: new Array(100).fill(0) },
      characters: [{ id: 'hero', kind: 'hero', x: 2, y: 2, lines: [] }],
      items: []
    })
    const offKeys = checkProject(off).map((issue) => issue.key)
    expect(offKeys).not.toContain('farm-no-tools')
    expect(offKeys).not.toContain('farm-no-bed')
  })

  it('picks a plant, waits for it, and picks it again', () => {
    // A turnip in the ground: it gives once, then again after six hours of the
    // world, which is a fifth of the day the project asked for.
    const project = normalizeProject({
      name: 'Field',
      map: { cols: 10, rows: 10, ground: new Array(100).fill(0) },
      time: { mode: 'game', startHour: 8, daySeconds: 300, tint: false },
      characters: [
        { id: 'hero', kind: 'hero', x: 2, y: 2, lines: [] },
        {
          id: 'plant',
          kind: 'crop',
          x: 2,
          y: 3,
          lines: ['A turnip is growing here.'],
          gives: { itemId: 'i1', currencyId: null, count: 1 },
          regrow: 6
        }
      ],
      items: [
        { id: 'i1', name: 'Turnip', icon: 'leaf', pocket: 'bag', effect: 'none', lines: [], start: 0 }
      ]
    })
    const store = memoryStore()
    const state = createState(project, store)
    const plant = here(project).characters.find((one) => one.id === 'plant')

    expect(plant).toBeDefined()
    expect(talk(state, project)).toBe(true)
    expect(state.bag).toEqual([{ id: 'i1', count: 1 }])
    // A plant is not a chest: what fills the list is the hour it was picked.
    expect(state.opened).toEqual([])
    expect(state.picked.plant).toBe(0)

    // Still in the ground a moment later, and the hero hears its own line.
    expect(takeGift(state, project, plant!)).toBe(false)
    expect(state.bag).toEqual([{ id: 'i1', count: 1 }])
    expect(hoursLeft(state, project, plant!)).toBe(6)

    // Six hours of a five minute day: seventy five seconds of play.
    state.clock = 74.9
    expect(takeGift(state, project, plant!)).toBe(false)
    state.clock = 75
    expect(takeGift(state, project, plant!)).toBe(true)
    expect(state.bag).toEqual([{ id: 'i1', count: 2 }])
    expect(state.picked.plant).toBe(75)

    // The hour travels in the save and comes back with it.
    saveNow(state)
    const again = createState(project, store)
    expect(applySave(again, project, again.store?.read() ?? null)).toBe(true)
    const kept = here(project).characters.find((one) => one.id === 'plant')
    expect(again.picked.plant).toBe(75)
    again.clock = 80
    expect(takeGift(again, project, kept!)).toBe(false)
    again.clock = 150
    expect(takeGift(again, project, kept!)).toBe(true)
    expect(again.bag).toEqual([{ id: 'i1', count: 3 }])
  })

  it('takes a thing that does not grow only once', () => {
    const project = normalizeProject({
      name: 'Loot',
      map: { cols: 10, rows: 10, ground: new Array(100).fill(0) },
      characters: [
        { id: 'hero', kind: 'hero', x: 2, y: 2, lines: [] },
        {
          id: 'box',
          kind: 'chest',
          x: 2,
          y: 3,
          lines: [],
          gives: { itemId: 'i1', currencyId: null, count: 1 }
        }
      ],
      items: [
        { id: 'i1', name: 'Bread', icon: 'potion', pocket: 'bag', effect: 'heal', lines: [], start: 0 }
      ]
    })
    const state = createState(project)
    const box = here(project).characters.find((one) => one.id === 'box')
    expect(box?.regrow).toBe(0)
    expect(takeGift(state, project, box!)).toBe(true)
    expect(state.picked).toEqual({})
    expect(state.opened).toEqual(['box'])
    // The clock does not matter to a chest.
    state.clock = 100000
    expect(takeGift(state, project, box!)).toBe(false)
    expect(state.bag).toEqual([{ id: 'i1', count: 1 }])
  })

  it('says when a world has two openings', () => {
    const project = openingProject()
    project.scenes.push({
      id: 's9',
      name: 'Second opening',
      kind: 'title',
      transition: null,
      song: null,
      chainId: null,
      steps: []
    })
    expect(checkProject(project).map((issue) => issue.key)).toContain('title-twice')
  })

  it('carries the opening through a clone, and tells two worlds apart', () => {
    const project = openingProject()
    const copy = cloneProject(project)
    expect(projectsEqual(project, copy)).toBe(true)
    copy.title.introSceneId = 's1'
    expect(projectsEqual(project, copy)).toBe(false)
    // An introduction that is not a story scene is not an introduction.
    const odd = normalizeProject({ ...project, title: { menu: true, introSceneId: 's1' } })
    expect(odd.title.introSceneId).toBeNull()
  })
})

describe('the checks', () => {
  function projectWithPortals(portals: Array<Record<string, unknown>>): Project {
    return normalizeProject({
      name: 'Checks',
      map: { cols: 10, rows: 10, ground: new Array(100).fill(0) },
      characters: [{ id: 'hero', kind: 'hero', x: 1, y: 1, lines: [] }],
      portals
    })
  }

  const keys = (project: Project) => checkProject(project).map((issue) => issue.key)

  it('says nothing about a world that makes sense', () => {
    expect(keys(createStarterProject())).toEqual([])
  })

  it('stops a portal that comes out inside a wall', () => {
    const project = projectWithPortals([
      {
        id: 'g1',
        kind: 'door',
        col: 2,
        row: 2,
        toCol: 5,
        toRow: 5,
        toDirection: 'down',
        transition: 'none',
        sceneId: null,
        placeId: null
      }
    ])
    expect(keys(project)).toEqual([])
    setTile(here(project).map, 5, 5, 6)
    const issues = checkProject(project)
    expect(issues.map((issue) => issue.key)).toEqual(['portal-in-wall'])
    expect(issues[0].level).toBe('error')
    expect(issues[0].values.col).toBe(5)
  })

  it('stops a portal that goes nowhere, or two on the same cell', () => {
    const portal = (id: string, col: number, row: number, toCol: number, toRow: number) => ({
      id,
      kind: 'door',
      col,
      row,
      toCol,
      toRow,
      toDirection: 'down',
      transition: 'none',
      sceneId: null
    })
    expect(keys(projectWithPortals([portal('a', 2, 2, 2, 2)]))).toEqual(['portal-same-cell'])
    expect(
      keys(projectWithPortals([portal('a', 2, 2, 3, 3), portal('b', 2, 2, 4, 4)]))
    ).toEqual(['portal-twice'])
  })

  it('flags the combinations that produce a game nobody can play', () => {
    const project = projectWithPortals([])
    setTile(here(project).map, 1, 1, 4)
    project.rules.water = 'walk'
    expect(keys(project)).toContain('water-walk')

    project.rules.water = 'drown'
    project.rules.health = 'hearts'
    const issues = checkProject(project)
    expect(issues.map((issue) => issue.key)).toContain('drown-back-to-start')
    expect(issues.map((issue) => issue.key)).not.toContain('hearts-no-danger')

    project.rules.water = 'swim'
    expect(keys(project)).toContain('hearts-no-danger')

    // A scene nobody can reach is a scene nobody will ever see.
    project.scenes.push({
      id: 's9',
      name: 'Unused',
      steps: [{ kind: 'wait', duration: 1 }],
      transition: 'none',
      kind: 'story',
      song: null,
      chainId: null
    })
    expect(keys(project)).toContain('scene-unused')
  })

  it('wants an edge portal on the border of the scene', () => {
    const project = projectWithPortals([
      {
        id: 'e1',
        kind: 'edge',
        col: 3,
        row: 3,
        toCol: 4,
        toRow: 4,
        toDirection: 'down',
        transition: 'none',
        sceneId: null
      }
    ])
    expect(keys(project)).toContain('edge-not-on-border')
  })
})

describe('the bag and the money', () => {
  function shopProject(): Project {
    return normalizeProject({
      name: 'Shop',
      map: { cols: 10, rows: 8, ground: new Array(80).fill(0) },
      characters: [
        { id: 'hero', kind: 'hero', x: 2, y: 2, lines: [], direction: 'right' },
        {
          id: 'box',
          kind: 'chest',
          x: 3,
          y: 2,
          lines: ['A chest.'],
          gives: { itemId: 'potion', currencyId: null, count: 2 }
        },
        {
          id: 'jar',
          kind: 'crate',
          x: 2,
          y: 4,
          lines: ['A crate.'],
          gives: { itemId: null, currencyId: 'gold', count: 25 }
        }
      ],
      items: [
        {
          id: 'potion',
          name: 'Potion',
          icon: 'potion',
          pocket: 'bag',
          effect: 'heal',
          lines: ['You feel better.'],
          start: 1,
          job: 'none' as const,
          plants: null,
          days: 1,
          price: 0
        },
        {
          id: 'key',
          name: 'Key',
          icon: 'key',
          pocket: 'quest',
          effect: 'message',
          lines: ['It opens the door.'],
          start: 0,
          job: 'none' as const,
          plants: null,
          days: 1,
          price: 0
        }
      ],
      bag: { style: 'emerald', capacity: 4 },
      coins: { enabled: true, currencies: [{ id: 'gold', name: 'Gold', symbol: 'G', start: 10 }] }
    })
  }

  it('starts with what the items say, and with the money of the purse', () => {
    const project = shopProject()
    const state = createState(project)
    expect(state.bag).toEqual([{ id: 'potion', count: 1 }])
    expect(state.purse).toEqual({ gold: 10 })
    expect(bagLoad(state, project)).toEqual({ used: 1, total: 4 })
  })

  it('gives what a chest holds, once, and says so', () => {
    const project = shopProject()
    const state = createState(project)
    state.hero.x = 3.5
    state.hero.y = 2.75
    state.hero.direction = 'left'
    // The chest is to the right of the hero? No: it is on the hero's cell.
    state.hero.x = 2.5
    state.hero.direction = 'right'
    expect(talk(state, project)).toBe(true)
    expect(state.bag.find((entry) => entry.id === 'potion')?.count).toBe(3)
    expect(state.opened).toContain('box')
    expect(state.notice?.text).toContain('Potion')

    // The second time it is just a neighbour with something to say.
    state.notice = null
    expect(talk(state, project)).toBe(true)
    expect(state.bag.find((entry) => entry.id === 'potion')?.count).toBe(3)
    expect(state.dialogue?.lines).toEqual(['A chest.'])
    expect(state.opened.filter((id) => id === 'box')).toHaveLength(1)
  })

  it('puts money in the purse instead of in the bag', () => {
    const project = shopProject()
    const state = createState(project)
    state.hero.x = 2.5
    state.hero.y = 5.75
    state.hero.direction = 'up'
    expect(talk(state, project)).toBe(true)
    expect(state.purse.gold).toBe(35)
    expect(state.bag.some((entry) => entry.id === 'gold')).toBe(false)
    expect(state.notice?.text).toContain('Gold')
  })

  it('says the bag is full, and keeps the gift for later', () => {
    const project = shopProject()
    project.items.push({
      id: 'leaf',
      name: 'Leaf',
      icon: 'leaf',
      pocket: 'bag',
      effect: 'nothing',
      lines: [],
      start: 0,
      job: 'none' as const,
      plants: null,
      days: 1,
      price: 0
    })
    project.bag.capacity = 1
    const state = createState(project)
    expect(bagLoad(state, project)).toEqual({ used: 1, total: 1 })

    // A thing you have already always fits; a new kind does not.
    expect(addItem(state, project, 'potion', 1)).toBe('ok')
    expect(addItem(state, project, 'leaf', 1)).toBe('full')

    // The chest holds the leaf now, so it cannot be taken.
    here(project).characters[1].gives = { itemId: 'leaf', currencyId: null, count: 1 }
    state.hero.x = 2.5
    state.hero.y = 2.75
    state.hero.direction = 'right'
    expect(talk(state, project)).toBe(true)
    expect(state.notice?.text).toBe('Your bag is full.')
    expect(state.opened).not.toContain('box')

    // Room again: the chest still has it, because nothing was given.
    state.bag = []
    state.notice = null
    expect(talk(state, project)).toBe(true)
    expect(state.opened).toContain('box')
    expect(state.bag).toEqual([{ id: 'leaf', count: 1 }])
  })

  it('never counts a quest thing against the limit', () => {
    const project = shopProject()
    project.bag.capacity = 4
    const state = createState(project)
    for (let i = 0; i < 6; i++) {
      project.items.push({
        id: `q${i}`,
        name: `Quest ${i}`,
        icon: 'gem',
        pocket: 'quest',
        effect: 'nothing',
        lines: [],
        start: 0,
        job: 'none' as const,
        plants: null,
        days: 1,
        price: 0
      })
      expect(addItem(state, project, `q${i}`, 1)).toBe('ok')
    }
    expect(bagLoad(state, project).used).toBeLessThanOrEqual(4)
  })

  it('heals one heart and takes one potion', () => {
    const project = shopProject()
    project.rules.health = 'hearts'
    project.rules.hearts = 3
    const state = createState(project)
    state.hp = 1
    state.bag = [{ id: 'potion', count: 2 }]
    openBag(state)
    expect(useBagItem(state, project)).toBe(true)
    expect(state.hp).toBe(2)
    expect(state.bag[0].count).toBe(1)
    expect(state.dialogue).toBeNull()
  })

  it('refuses a potion when there are no hearts, or nothing to heal', () => {
    const project = shopProject()
    const state = createState(project)
    state.bag = [{ id: 'potion', count: 1 }]
    openBag(state)
    expect(useBagItem(state, project)).toBe(true)
    expect(state.notice?.text).toBe('You cannot use it now.')
    expect(state.bag[0].count).toBe(1)

    project.rules.health = 'hearts'
    project.rules.hearts = 3
    state.hp = 3
    expect(useBagItem(state, project)).toBe(true)
    expect(state.notice?.text).toBe('You do not need it.')
    expect(state.bag[0].count).toBe(1)
  })

  it('opens a line when a thing has something to say', () => {
    const project = shopProject()
    const state = createState(project)
    state.bag = [{ id: 'key', count: 1 }]
    openBag(state)
    expect(useBagItem(state, project)).toBe(true)
    expect(state.dialogue).toEqual({
      speaker: 'Key',
      kind: 'item',
      lines: ['It opens the door.'],
      index: 0
    })
    expect(state.bagOpen).toBe(false)
  })

  it('drops what can be dropped, and keeps what cannot', () => {
    const project = shopProject()
    const state = createState(project)
    state.bag = [
      { id: 'potion', count: 1 },
      { id: 'key', count: 1 }
    ]
    openBag(state)
    // Rows come in project order, so row 0 is the potion and row 1 is the key.
    expect(dropBagItem(state, project)).toBe(true)
    expect(state.bag).toEqual([{ id: 'key', count: 1 }])
    expect(state.notice?.text).toContain('Potion')

    expect(dropBagItem(state, project)).toBe(true)
    expect(state.notice?.text).toBe('You cannot drop that.')
    expect(state.bag).toEqual([{ id: 'key', count: 1 }])
  })

  it('moves the cursor in a ring, and swallows every key', () => {
    const project = shopProject()
    const state = createState(project)
    state.bag = [
      { id: 'potion', count: 1 },
      { id: 'key', count: 1 }
    ]
    openBag(state)
    expect(state.bagIndex).toBe(0)
    bagKey(state, project, 'ArrowDown')
    expect(state.bagIndex).toBe(1)
    bagKey(state, project, 'ArrowDown')
    expect(state.bagIndex).toBe(0)
    bagKey(state, project, 'ArrowUp')
    expect(state.bagIndex).toBe(1)
    // Anything else does not fall through to the hero walking about.
    expect(bagKey(state, project, 'ArrowLeft')).toBe(true)
    expect(bagKey(state, project, 'KeyQ')).toBe(true)
    bagKey(state, project, 'Escape')
    expect(state.bagOpen).toBe(false)
  })

  it('does not let the hero move while the bag is open', () => {
    const project = shopProject()
    const state = createState(project)
    const before = { x: state.hero.x, y: state.hero.y }
    openBag(state)
    const down = { up: false, down: true, left: false, right: false }
    for (let i = 0; i < 10; i++) advance(state, project, down, 0.1)
    expect(state.hero.x).toBe(before.x)
    expect(state.hero.y).toBe(before.y)
    closeBag(state)
    for (let i = 0; i < 10; i++) advance(state, project, down, 0.1)
    expect(state.hero.y).toBeGreaterThan(before.y)
  })

  it('fills in the bag of an old project, and refuses nonsense', () => {
    const old = normalizeProject({ name: 'Old', version: 2 })
    expect(old.items).toEqual([])
    expect(old.bag).toEqual(DEFAULT_BAG)
    expect(old.coins).toEqual({ enabled: false, currencies: [] })

    const strange = normalizeProject({
      name: 'Strange',
      items: [
        { id: 'a', name: 'A', icon: 'neon', pocket: 'pocket', effect: 'explode', start: 99 },
        { id: 'a', name: 'A again', icon: 'key' }
      ],
      bag: { style: 'paper', capacity: 999 },
      coins: {
        enabled: true,
        currencies: [{ id: 'c', name: 'C', symbol: 'GOLD', start: -5 }]
      }
    })
    expect(strange.items).toHaveLength(2)
    expect(strange.items[0].icon).toBe('gem')
    expect(strange.items[0].pocket).toBe('bag')
    expect(strange.items[0].effect).toBe('nothing')
    expect(strange.items[0].start).toBe(99)
    expect(strange.items[1].id).not.toBe('a')
    expect(strange.bag.style).toBe(DEFAULT_BAG.style)
    expect(strange.bag.capacity).toBe(60)
    expect(strange.coins.currencies[0].symbol).toBe('GO')
    expect(strange.coins.currencies[0].start).toBe(0)
  })

  it('keeps a gift to one thing, so a chest never pays twice', () => {
    const project = normalizeProject({
      name: 'Gift',
      characters: [
        { id: 'hero', kind: 'hero', x: 1, y: 1, lines: [] },
        {
          id: 'box',
          kind: 'chest',
          x: 2,
          y: 1,
          gives: { itemId: 'potion', currencyId: 'gold', count: 0 }
        }
      ],
      items: [{ id: 'potion', name: 'Potion', icon: 'potion' }],
      coins: { enabled: true, currencies: [{ id: 'gold', name: 'Gold', symbol: 'G' }] }
    })
    const gift = here(project).characters[1].gives
    expect(gift?.currencyId).toBeNull()
    expect(gift?.count).toBe(1)
  })
})

describe('the hour of the world', () => {
  it('splits the day in three, the way the little cartridges did', () => {
    expect(dayPhase(0)).toBe('night')
    expect(dayPhase(3.9)).toBe('night')
    expect(dayPhase(4)).toBe('morning')
    expect(dayPhase(9.9)).toBe('morning')
    expect(dayPhase(10)).toBe('day')
    expect(dayPhase(17.9)).toBe('day')
    expect(dayPhase(18)).toBe('night')
    expect(dayPhase(23)).toBe('night')
    // Hours past a day, and negative ones, wrap instead of confusing anyone.
    expect(dayPhase(24)).toBe('night')
    expect(dayPhase(28)).toBe('morning')
    expect(dayPhase(-1)).toBe('night')
  })

  it('keeps night darker than morning, and day clear', () => {
    const night = phaseLight('night')
    const morning = phaseLight('morning')
    const day = phaseLight('day')
    expect(night.tone).toBe('night')
    expect(morning.tone).toBe('morning')
    expect(day.tone).toBe('none')
    expect(night.alpha).toBeGreaterThan(morning.alpha)
    expect(morning.alpha).toBeGreaterThan(day.alpha)
    // Dark enough to read as night, light enough to still see the map.
    expect(night.alpha).toBeLessThan(0.7)
  })

  it('writes the hour as a clock face', () => {
    expect(clockText(0)).toBe('00:00')
    expect(clockText(545)).toBe('09:05')
    expect(clockText(1439)).toBe('23:59')
    expect(clockText(1440)).toBe('00:00')
    expect(clockText(-30)).toBe('23:30')
  })

  it('starts a world at the hour it was given', () => {
    const project = normalizeProject({
      name: 'Clock',
      map: { cols: 8, rows: 8, ground: new Array(64).fill(0) },
      characters: [{ id: 'hero', kind: 'hero', x: 1, y: 1, lines: [] }],
      time: { mode: 'game', startHour: 21, daySeconds: 600, tint: true }
    })
    const state = createState(project)
    expect(state.minutes).toBe(21 * 60)
    expect(currentPhase(state)).toBe('night')
  })

  it('runs a whole day in the seconds it was given', () => {
    const project = normalizeProject({
      name: 'Clock',
      map: { cols: 8, rows: 8, ground: new Array(64).fill(0) },
      characters: [{ id: 'hero', kind: 'hero', x: 1, y: 1, lines: [] }],
      time: { mode: 'game', startHour: 0, daySeconds: 60, tint: true }
    })
    const state = createState(project)
    // Ten seconds of a minute-long day are four hours: the night goes by, the
    // morning arrives, and the phase follows the clock.
    for (let i = 0; i < 100; i += 1) advance(state, project, NO_INPUT, 0.1)
    expect(state.minutes).toBeGreaterThan(239)
    expect(state.minutes).toBeLessThan(241)
    expect(currentPhase(state)).toBe('morning')
  })

  it('follows the clock of the machine when that is the choice', () => {
    const project = normalizeProject({
      name: 'Clock',
      map: { cols: 8, rows: 8, ground: new Array(64).fill(0) },
      characters: [{ id: 'hero', kind: 'hero', x: 1, y: 1, lines: [] }],
      time: { mode: 'real', startHour: 9, daySeconds: 600, tint: true }
    })
    const state = createState(project)
    const evening = new Date(2024, 0, 1, 21, 30, 0, 0)
    advance(state, project, NO_INPUT, 0.1, evening)
    expect(Math.round(state.minutes)).toBe(21 * 60 + 30)
    const morning = new Date(2024, 0, 2, 7, 5, 0, 0)
    advance(state, project, NO_INPUT, 0.1, morning)
    expect(Math.round(state.minutes)).toBe(7 * 60 + 5)
    expect(currentPhase(state)).toBe('morning')
    // Midnight of the machine is midnight: the day of the world turns with the
    // date of the computer, or a farm on that clock would never grow.
    expect(state.day).toBe(2)
    // The same date twice turns nothing twice.
    advance(state, project, NO_INPUT, 0.1, new Date(2024, 0, 2, 9, 0, 0, 0))
    expect(state.day).toBe(2)
  })

  it('does not move when the world has no clock', () => {
    const project = normalizeProject({
      name: 'Clock',
      map: { cols: 8, rows: 8, ground: new Array(64).fill(0) },
      characters: [{ id: 'hero', kind: 'hero', x: 1, y: 1, lines: [] }]
    })
    const state = createState(project)
    advanceClock(state, project, 1, new Date(2024, 0, 1, 21, 0))
    expect(state.minutes).toBe(9 * 60)
    expect(project.time.mode).toBe('off')
  })

  it('refuses a broken clock instead of guessing at it', () => {
    const project = normalizeProject({
      name: 'Clock',
      map: { cols: 8, rows: 8, ground: new Array(64).fill(0) },
      characters: [{ id: 'hero', kind: 'hero', x: 1, y: 1, lines: [] }],
      time: { mode: 'sometimes', startHour: 99, daySeconds: 5, tint: 'yes' }
    })
    expect(project.time.mode).toBe('off')
    expect(project.time.startHour).toBe(23)
    expect(project.time.daySeconds).toBe(30)
    expect(project.time.tint).toBe(true)
  })
})

describe('the journal', () => {
  function errandProject(journal = true): Project {
    return normalizeProject({
      name: 'Errands',
      map: { cols: 10, rows: 10, ground: new Array(100).fill(0) },
      characters: [
        { id: 'hero', kind: 'hero', x: 1, y: 1, lines: [] },
        { id: 'giver', kind: 'farmer', x: 4, y: 4, lines: ['Hm.'] },
        { id: 'other', kind: 'mage', x: 6, y: 6, lines: ['Hm.'] },
        { id: 'third', kind: 'cat', x: 7, y: 7, lines: ['Hm.'] }
      ],
      journal: { enabled: journal },
      items: [
        {
          id: 'herb',
          name: 'Herb',
          icon: 'herb',
          pocket: 'quest',
          effect: 'none',
          lines: ['A herb.'],
          start: 0,
          job: 'none' as const,
          plants: null,
          days: 1,
          price: 0
        }
      ],
      quests: [
        {
          id: 'q1',
          name: 'The lost goat',
          kind: 'talk',
          giverId: 'giver',
          targetId: 'other',
          itemId: null,
          count: 1,
          col: 0,
          row: 0,
          offer: ['Go and see the elder.'],
          remind: ['Still not seen them?'],
          done: ['Thank you.'],
          reward: null
        },
        {
          id: 'q2',
          name: 'The herb',
          kind: 'find',
          giverId: 'other',
          targetId: '',
          itemId: 'herb',
          count: 1,
          col: 0,
          row: 0,
          offer: ['Find the herb.'],
          remind: ['No herb yet?'],
          done: ['Good.'],
          reward: null
        },
        {
          id: 'q3',
          name: 'The well',
          kind: 'visit',
          giverId: 'third',
          targetId: '',
          itemId: null,
          count: 1,
          col: 2,
          row: 2,
          offer: ['Go to the well.'],
          remind: ['Not there yet?'],
          done: ['So you went.'],
          reward: null
        }
      ]
    })
  }

  it('only tells what has been taken on, and puts first what is ready', () => {
    const project = errandProject()
    const state = createState(project)
    expect(journalEntries(state, project)).toEqual([])
    state.quests.q1 = 'active'
    state.quests.q2 = 'done'
    state.quests.q3 = 'ready'
    expect(journalEntries(state, project).map((quest) => quest.id)).toEqual(['q3', 'q1', 'q2'])
  })

  it('opens only where there is a journal, and only when nothing else is up', () => {
    const off = errandProject(false)
    const state = createState(off)
    expect(openJournal(state, off)).toBe(false)
    expect(state.journalOpen).toBe(false)

    const project = errandProject()
    const open = createState(project)
    expect(openJournal(open, project)).toBe(true)
    expect(open.journalOpen).toBe(true)
    closeJournal(open)
    open.dialogue = { speaker: 'farmer', kind: 'character', lines: ['Hi.'], index: 0 }
    expect(openJournal(open, project)).toBe(false)
    open.dialogue = null
    open.bagOpen = true
    expect(openJournal(open, project)).toBe(false)
  })

  it('moves, wraps, and closes on its own key', () => {
    const project = errandProject()
    const state = createState(project)
    state.quests.q1 = 'active'
    state.quests.q2 = 'active'
    openJournal(state, project)
    expect(journalKey(state, project, 'ArrowDown')).toBe(true)
    expect(state.journalIndex).toBe(1)
    journalKey(state, project, 'ArrowDown')
    expect(state.journalIndex).toBe(0)
    journalKey(state, project, 'ArrowUp')
    expect(state.journalIndex).toBe(1)
    journalKey(state, project, 'KeyJ')
    expect(state.journalOpen).toBe(false)
    expect(state.journalIndex).toBe(0)
    // Escape closes it too, so a player never gets stuck behind a page.
    openJournal(state, project)
    journalKey(state, project, 'Escape')
    expect(state.journalOpen).toBe(false)
  })

  it('keeps the hero still while the page is open, and lets the hour run', () => {
    const project = normalizeProject({
      ...errandProject(),
      time: { mode: 'game', startHour: 8, daySeconds: 600, tint: true }
    })
    const state = createState(project)
    openJournal(state, project)
    const before = state.hero.x
    for (let i = 0; i < 10; i += 1) advance(state, project, { ...NO_INPUT, right: true }, 0.1)
    expect(state.hero.x).toBe(before)
    expect(state.minutes).toBeGreaterThan(8 * 60)
  })

  it('travels in the save, and comes back', () => {
    const project = normalizeProject({
      ...errandProject(),
      time: { mode: 'game', startHour: 8, daySeconds: 600, tint: true }
    })
    const state = createState(project)
    state.minutes = 19 * 60 + 45
    state.quests.q1 = 'active'
    const kept = captureSave(state)
    expect(kept.minutes).toBe(19 * 60 + 45)
    const read = readSave(JSON.parse(JSON.stringify(kept)))
    expect(read?.minutes).toBe(19 * 60 + 45)
    const fresh = createState(project)
    expect(fresh.minutes).toBe(8 * 60)
    applySave(fresh, project, read as ReturnType<typeof captureSave>)
    expect(fresh.minutes).toBe(19 * 60 + 45)
    expect(fresh.quests.q1).toBe('active')
  })

  it('says nothing of the clock when the world has none', () => {
    const project = errandProject()
    expect(project.time.mode).toBe('off')
    const state = createState(project)
    state.minutes = 0
    expect(currentPhase(state)).toBe('night')
  })
})

describe('ways of travelling', () => {
  it('has a definition for every kind, and a drawing behind it', () => {
    for (const kind of PORTAL_KINDS) {
      const portal = PORTALS[kind]
      expect(portal).toBeDefined()
      expect(portal.duration).toBeGreaterThan(0)
      expect(portal.name.length).toBeGreaterThan(2)
    }
    // The five new ones are in the palette, and the old ones did not move.
    for (const kind of ['train', 'ferry', 'bus', 'taxi', 'ship'] as PortalKind[]) {
      expect(PORTAL_KINDS).toContain(kind)
    }
    expect(PORTAL_KINDS[0]).toBe('door')
  })

  it('separates the ones that only carry you from the one that is a place', () => {
    for (const kind of ['train', 'ferry', 'bus', 'taxi'] as PortalKind[]) {
      expect(PORTALS[kind].indoor).toBe(false)
      // A line on the black is all the scene a bus can afford.
      expect(PORTALS[kind].card).toBeTruthy()
    }
    expect(PORTALS.ship.indoor).toBe(true)
    expect(PORTALS.ship.card).toBe('All aboard.')
    // A door does not talk to anybody.
    expect(PORTALS.door.card).toBeNull()
  })

  it('writes the line of the journey while the screen is black', () => {
    const project = normalizeProject({
      name: 'Rails',
      map: { cols: 12, rows: 10, ground: new Array(120).fill(0) },
      characters: [{ id: 'hero', kind: 'hero', x: 2, y: 2, lines: [] }],
      portals: [
        {
          id: 'g1',
          kind: 'train',
          col: 3,
          row: 2,
          toCol: 8,
          toRow: 6,
          toDirection: 'down',
          transition: null,
          sceneId: null
        }
      ]
    })
    const state = createState(project)
    const portal = here(project).portals[0]
    startTrip(state, project, portal)
    expect(state.transition).not.toBeNull()
    expect(state.transition?.card).toBe(
      'The train leaves, and the scenery goes by.'
    )
    // And a plain door has nothing to say.
    startTrip(state, project, { ...portal, kind: 'door' })
    expect(state.transition?.card).toBeNull()
  })

  it('builds the inside of a ship as a scene of its own, with a way back out', () => {
    const project = normalizeProject({
      name: 'Harbour',
      map: { cols: 24, rows: 20, ground: new Array(480).fill(0) },
      characters: [{ id: 'hero', kind: 'hero', x: 2, y: 2, lines: [] }]
    })
    const harbour = here(project).id
    const spot = buildInsideScene(project, { col: 4, row: 4 }, 'The deck')
    expect(spot).not.toBeNull()
    // A scene of its own, and not a hole bitten out of the harbour.
    expect(project.places).toHaveLength(2)
    const deck = project.places[1]
    expect(deck.name).toBe('The deck')
    expect(spot?.placeId).toBe(deck.id)
    // The hero lands on the cell in front of the door.
    expect(spot?.col).toBe(Math.floor(deck.map.cols / 2))
    expect(spot?.row).toBe(deck.map.rows - 2)
    // A wall around, a deck inside, and a door through the bottom wall.
    expect(tileAt(deck.map, 0, 0)).toBe(TILE_INDEX.wall)
    expect(tileAt(deck.map, 1, 1)).toBe(TILE_INDEX.stone)
    const door = deck.portals[0]
    expect(door.kind).toBe('door')
    expect(door.col).toBe(Math.floor(deck.map.cols / 2))
    expect(door.row).toBe(deck.map.rows - 1)
    expect(tileAt(deck.map, door.col, door.row)).toBe(TILE_INDEX.stone)
    // And the door leads back out, into the harbour, where the gangway is.
    expect(door.placeId).toBe(harbour)
    expect(door.toCol).toBe(4)
    expect(door.toRow).toBe(4)
    // Twice makes two decks, each a scene.
    const again = buildInsideScene(project, { col: 4, row: 4 }, 'The deck')
    expect(again).not.toBeNull()
    expect(project.places).toHaveLength(3)
    expect(again?.placeId).not.toBe(spot?.placeId)
  })

  it('says when a ship has nowhere to open into', () => {
    const project = normalizeProject({
      name: 'Harbour',
      map: { cols: 20, rows: 16, ground: new Array(320).fill(0) },
      characters: [{ id: 'hero', kind: 'hero', x: 2, y: 2, lines: [] }],
      portals: [
        {
          id: 'g1',
          kind: 'ship',
          col: 3,
          row: 3,
          toCol: 10,
          toRow: 8,
          toDirection: 'up',
          transition: null,
          sceneId: null
        }
      ]
    })
    const issues = checkProject(project)
    expect(issues.map((issue) => issue.key)).toContain('portal-no-interior')
    // Build the deck and point the gangway at it: the complaint is gone.
    const spot = buildInsideScene(project, { col: 3, row: 3 }, 'The deck')
    here(project).portals[0].placeId = spot?.placeId ?? null
    here(project).portals[0].toCol = spot?.col ?? 0
    here(project).portals[0].toRow = spot?.row ?? 0
    expect(checkProject(project).map((issue) => issue.key)).not.toContain('portal-no-interior')
    // A train to the open world is fine: it carries you, it does not open into
    // anything.
    here(project).portals[0].kind = 'train'
    here(project).portals[0].toCol = 1
    here(project).portals[0].toRow = 1
    expect(checkProject(project).map((issue) => issue.key)).not.toContain('portal-no-interior')
  })
})

describe('the slots, the menu and the files', () => {
  function harbourProject(extra: Record<string, unknown> = {}): Project {
    return normalizeProject({
      name: 'Harbour Town',
      map: { cols: 14, rows: 12, ground: new Array(168).fill(0) },
      characters: [{ id: 'hero', kind: 'hero', x: 2, y: 2, lines: [] }],
      ...extra
    })
  }

  /** A storage that is a plain object, so a test can look inside it. */
  function fakeStorage(): { items: Map<string, string>; getItem(k: string): string | null; setItem(k: string, v: string): void; removeItem(k: string): void } {
    const items = new Map<string, string>()
    return {
      items,
      getItem: (key) => items.get(key) ?? null,
      setItem: (key, value) => {
        items.set(key, value)
      },
      removeItem: (key) => {
        items.delete(key)
      }
    }
  }

  it('names a save file after the game and the moment', () => {
    const project = harbourProject()
    const name = saveFileName(project, new Date(2024, 4, 6, 9, 7, 5).getTime())
    expect(name).toBe('harbour-town-20240506-090705.json')
    // Two saves in the same second of different games never collide.
    expect(saveFileName(normalizeProject({ name: 'Àccenti & Co' }), 0)).toMatch(
      /^accenti-co-\d{8}-\d{6}\.json$/
    )
  })

  it('writes and reads a save file, and refuses rubbish', () => {
    const project = harbourProject()
    const state = createState(project)
    state.minutes = 12 * 60
    const text = saveFileText(captureSave(state))
    expect(text).toContain('"minutes": 720')
    const read = readSaveFile(text)
    expect(read?.minutes).toBe(720)
    expect(readSaveFile('not json')).toBeNull()
    expect(readSaveFile('{"hero":{}}')).toBeNull()
  })

  it('keeps three slots, in the browser or in a variable', () => {
    expect(SAVE_SLOTS).toBe(3)
    const project = harbourProject()
    const state = createState(project)
    const kept = captureSave(state)

    const lib = memorySlots()
    expect(lib.read(0)).toBeNull()
    lib.write(1, kept)
    expect(lib.read(1)?.hero.x).toBe(kept.hero.x)
    // Out of range slots land inside the three, they do not create a fourth.
    lib.write(9, kept)
    expect(lib.read(2)).not.toBeNull()
    lib.clear(2)
    expect(lib.read(2)).toBeNull()

    const storage = fakeStorage()
    const key = saveKey(project)
    const slots = localSlots(key, storage)
    slots.write(0, kept)
    expect(storage.items.has(slotKey(key, 0))).toBe(true)
    expect(slotKey(key, 0)).toBe('lazy-rpg-maker/save/harbour-town/slot/0')
    expect(slots.read(0)?.hero.x).toBe(kept.hero.x)
    // A file that was edited into rubbish reads as nothing, not as a crash.
    storage.items.set(slotKey(key, 1), '{"hero":{}')
    expect(slots.read(1)).toBeNull()
    // And no storage at all is a session, not an error.
    const nowhere = localSlots(key, null)
    nowhere.write(0, kept)
    expect(nowhere.read(0)).not.toBeNull()
  })

  it('opens a menu with the doors a world actually has', () => {
    const plain = harbourProject()
    const state = createState(plain)
    startWorld(state, plain)
    expect(pauseEntries(state, plain)).toEqual(['bag', 'save', 'close'])
    // A journal the world switched off is not a door.
    const withJournal = harbourProject({ journal: { enabled: true } })
    const other = createState(withJournal)
    startWorld(other, withJournal)
    expect(pauseEntries(other, withJournal)).toEqual(['bag', 'journal', 'save', 'close'])
    // Loading appears when there is a slot to load.
    other.slots = memorySlots()
    other.slots.write(0, captureSave(other))
    expect(pauseEntries(other, withJournal)).toContain('load')
    expect(hasSlotSave(other)).toBe(true)
  })

  it('freezes the world while the menu is open, and closes on its own key', () => {
    const project = harbourProject()
    const state = createState(project)
    startWorld(state, project)
    expect(openPause(state, project)).toBe(true)
    const before = state.hero.x
    for (let i = 0; i < 10; i += 1) advance(state, project, { ...NO_INPUT, right: true }, 0.1)
    expect(state.hero.x).toBe(before)
    // The cursor wraps, the way every list here does.
    pauseKey(state, project, 'ArrowUp')
    expect(state.pause?.index).toBe(pauseEntries(state, project).length - 1)
    pauseKey(state, project, 'ArrowDown')
    expect(state.pause?.index).toBe(0)
    pauseKey(state, project, 'KeyM')
    expect(state.pause).toBeNull()
    // A dialogue has the keys while it is up: the menu waits its turn.
    state.dialogue = { speaker: 'farmer', kind: 'character', lines: ['Hi.'], index: 0 }
    expect(openPause(state, project)).toBe(false)
    state.dialogue = null
    // Choosing the bag closes the menu and opens the bag.
    openPause(state, project)
    state.pause = { index: pauseEntries(state, project).indexOf('bag') }
    pauseChoose(state, project)
    expect(state.pause).toBeNull()
    expect(state.bagOpen).toBe(true)
    closeBag(state)
  })

  it('takes a controller press into the window that is open', () => {
    const project = harbourProject()
    const state = createState(project)
    startWorld(state, project)
    // The menu of the game: A chooses, B goes back.
    expect(openPause(state, project)).toBe(true)
    state.pause = { index: pauseEntries(state, project).indexOf('bag') }
    expect(pressKey(state, project, 'act')).toBe(true)
    expect(state.pause).toBeNull()
    expect(state.bagOpen).toBe(true)
    // The bag: B shuts it, and the world is back under the hero.
    expect(pressKey(state, project, 'back')).toBe(true)
    expect(state.bagOpen).toBe(false)
    // In the open world B does nothing at all.
    expect(pressKey(state, project, 'back')).toBe(false)
    // And the pad's one back button closes the menu too.
    openPause(state, project)
    expect(pauseKey(state, project, 'KeyI')).toBe(true)
    expect(state.pause).toBeNull()
  })

  it('saves where the player pointed, and loads it back', () => {
    const project = harbourProject()
    const slots = memorySlots()
    const state = createState(project, memoryStore(), slots)
    startWorld(state, project)
    state.hero.x = 6.5
    state.hero.y = 4 + FEET_IN_CELL
    state.minutes = 18 * 60

    expect(openPause(state, project)).toBe(true)
    state.pause = { index: pauseEntries(state, project).indexOf('save') }
    expect(pauseChoose(state, project)).toBe(true)
    expect(state.pick?.mode).toBe('save')
    expect(pickRows(state)[0].data).toBeNull()
    pickKey(state, project, 'Enter')
    expect(slots.read(0)).not.toBeNull()
    expect(state.pick).toBeNull()
    expect(state.pause).toBeNull()
    expect(state.notice?.text).toBe('The game is saved.')
    expect(slots.read(0)?.minutes).toBe(18 * 60)

    // Walk away, then load the slot and be back where the save was.
    state.hero.x = 10.5
    state.minutes = 6 * 60
    expect(loadFromSlot(state, project, 0)).toBe(true)
    expect(state.hero.x).toBeCloseTo(6.5)
    expect(state.minutes).toBe(18 * 60)
    expect(state.notice?.text).toBe('Loaded.')
    // An empty slot says so instead of doing nothing.
    expect(loadFromSlot(state, project, 2)).toBe(false)
    expect(state.notice?.text).toBe('That slot is empty.')
  })

  it('asks the page for a file instead of touching the disk itself', () => {
    const project = harbourProject()
    const state = createState(project, null, memorySlots())
    startWorld(state, project)
    expect(openPick(state, 'save')).toBe(true)
    pickKey(state, project, 'ArrowUp')
    expect(state.pick?.index).toBe(SAVE_SLOTS)
    pickConfirm(state, project)
    expect(state.fileTask).toBe('save')
    expect(state.pick).toBeNull()
    // And it is a wish, not a thing done: it waits to be taken.
    expect(state.fileTask).toBe('save')
    state.fileTask = null
    // Without slots there is nothing to write: the file row is still reachable
    // through a load, which is where a player would come from.
    const bare = createState(project)
    startWorld(bare, project)
    expect(openPick(bare, 'save')).toBe(false)
    expect(openPick(bare, 'load')).toBe(true)
  })

  it('resumes a running game from a save, closing every screen', () => {
    const project = harbourProject()
    const slots = memorySlots()
    const state = createState(project, memoryStore(), slots)
    startWorld(state, project)
    state.hero.x = 8.5
    slots.write(2, captureSave(state))
    state.hero.x = 1.5
    openPause(state, project)
    expect(resumeFrom(state, project, slots.read(2))).toBe(true)
    expect(state.hero.x).toBeCloseTo(8.5)
    expect(state.pause).toBeNull()
    expect(state.pick).toBeNull()
    expect(resumeFrom(state, project, null)).toBe(false)
  })

  it('offers the slots from the title only when a slot has something', () => {
    const project = harbourProject({ title: { menu: true, introSceneId: null } })
    const slots = memorySlots()
    const state = createState(project, memoryStore(), slots)
    startOpening(state, project)
    expect(menuEntries(state)).toEqual(['new'])
    slots.write(1, captureSave(state))
    const again = createState(project, memoryStore(), slots)
    startOpening(again, project)
    expect(menuEntries(again)).toEqual(['new', 'load'])
    // Choosing it opens the slots and does not start anything yet.
    again.menu = { index: menuEntries(again).indexOf('load') }
    expect(menuConfirm(again, project)).toBe(true)
    expect(again.pick?.mode).toBe('load')
    expect(again.menu).not.toBeNull()
    // Backing out returns to the title.
    pickKey(again, project, 'Escape')
    expect(again.pick).toBeNull()
    expect(again.menu).not.toBeNull()
    // Choosing the slot plays it, without the opening scene.
    again.pick = { mode: 'load', index: 1 }
    expect(pickConfirm(again, project)).toBe(true)
    expect(again.menu).toBeNull()
    expect(again.cutscene).toBeNull()
  })

  it('takes a new style of menu from the project, and refuses a broken one', () => {
    const project = harbourProject({ menu: { style: 'full' } })
    expect(project.menu.style).toBe('full')
    const broken = normalizeProject({ ...project, menu: { style: 'round' } })
    expect(broken.menu.style).toBe('sidebar')
  })
})

describe('the preferences of the editor', () => {
  it('offers palettes, each with every colour the window reads', () => {
    const ids = new Set<string>()
    for (const theme of THEMES) {
      expect(ids.has(theme.id)).toBe(false)
      ids.add(theme.id)
      for (const name of [
        '--bg',
        '--panel',
        '--panel-2',
        '--line',
        '--text',
        '--muted',
        '--mint',
        '--amber',
        '--danger',
        '--edge'
      ]) {
        expect(theme.vars[name]).toMatch(/^#[0-9a-f]{6}$/i)
      }
      expect(theme.name.length).toBeGreaterThan(2)
    }
    // The well known schemes the user asked for are in the list.
    for (const id of ['monokai', 'tokyo-night', 'everforest', 'gruvbox', 'nord'] as ThemeId[]) {
      expect(ids.has(id)).toBe(true)
    }
    // And the five desks of another age, each with its own corners: a palette
    // that speaks about the radius says it as a length, and a palette that does
    // not speak of it keeps the corners of the window.
    for (const id of [
      'maker-mv',
      'millennium',
      'game-boy',
      'famicom',
      'super-famicom'
    ] as ThemeId[]) {
      expect(ids.has(id)).toBe(true)
    }
    const squared = THEMES.filter((theme) => theme.vars['--radius'])
    expect(squared.length).toBe(5)
    for (const theme of squared) expect(theme.vars['--radius']).toMatch(/^\d+px$/)
  })

  // Two families in one list, and the promise that a new theme is a new theme: a
  // desk of the era is copied from the program it comes from, never from the one
  // beside it in the file.
  it('splits the themes in schemes and familiar desks, and refuses a copy', () => {
    // Every theme is in exactly one family, and the two families are the list.
    expect([...SCHEMES, ...FAMILIAR]).toHaveLength(THEMES.length)
    expect(new Set([...SCHEMES, ...FAMILIAR].map((theme) => theme.id)).size).toBe(THEMES.length)
    expect(SCHEMES.every((theme) => theme.kind === 'scheme')).toBe(true)
    expect(FAMILIAR.every((theme) => theme.kind === 'familiar')).toBe(true)
    // A scheme paints and nothing else; a desk of the era keeps its corners.
    expect(SCHEMES.filter((theme) => theme.vars['--radius'])).toEqual([])
    expect(FAMILIAR.filter((theme) => !theme.vars['--radius'])).toEqual([])
    // The same ten colours under a second name is a copy, and a copy is what the
    // next theme must not be: it waits for the numbers of its own program.
    const signature = (theme: (typeof THEMES)[number]): string =>
      [
        '--bg',
        '--panel',
        '--panel-2',
        '--line',
        '--text',
        '--muted',
        '--mint',
        '--amber',
        '--danger',
        '--edge'
      ]
        .map((name) => (theme.vars[name] ?? '').toLowerCase())
        .join(' ')
    const seen = new Map<string, string>()
    const copies: string[] = []
    for (const theme of THEMES) {
      const first = seen.get(signature(theme))
      if (first) copies.push(`${theme.id} copies ${first}`)
      else seen.set(signature(theme), theme.id)
    }
    expect(copies).toEqual([])
    // And two names are two names, not one of them with a number after it.
    expect(new Set(THEMES.map((theme) => theme.name.toLowerCase())).size).toBe(THEMES.length)
  })

  it('starts from sane defaults, and refuses rubbish', () => {
    expect(normalizePrefs(null)).toEqual(DEFAULT_PREFS)
    const broken = normalizePrefs({ theme: 'not-a-theme' })
    expect(broken.theme).toBe(DEFAULT_PREFS.theme)
    const chosen = normalizePrefs({ theme: 'gruvbox' })
    expect(chosen).toEqual({ theme: 'gruvbox', language: 'en', leftWidth: null, panels: {}, layout: 'column' })
    // The desk is one of the three the window knows, or it is the column.
    expect(normalizePrefs({ layout: 'minimal' }).layout).toBe('minimal')
    expect(normalizePrefs({ layout: 'panels' }).layout).toBe('panels')
    expect(normalizePrefs({ layout: 'a-grid' }).layout).toBe('column')
    // A language is a code the program knows, or English: a file cannot
    // leave the window with no words at all.
    expect(normalizePrefs({ language: 'it' }).language).toBe('it')
    expect(normalizePrefs({ language: 'xx' }).language).toBe('xx')
    // A width is a width, or it is nothing: the two ends are the ones the grip
    // uses, so a file cannot open a palette wider than the window.
    expect(normalizePrefs({ theme: 'nord', leftWidth: 260 }).leftWidth).toBe(260)
    expect(normalizePrefs({ theme: 'nord', leftWidth: 40 }).leftWidth).toBe(MIN_PALETTE)
    expect(normalizePrefs({ theme: 'nord', leftWidth: 9000 }).leftWidth).toBe(MAX_PALETTE)
    expect(normalizePrefs({ theme: 'nord', leftWidth: 'wide' }).leftWidth).toBeNull()
    expect(normalizePrefs({ theme: 'nord', leftWidth: Number.NaN }).leftWidth).toBeNull()
    // The keys of the helper and of the voice are still in some files on the
    // disk: they are read and written no more, and an old file must not fail.
    const old = normalizePrefs({
      theme: 'nord',
      mascot: false,
      mascotButton: false,
      mascotAt: { x: 12, y: 31 },
      speak: true,
      voice: 'Paola',
      voiceEngine: 'kokoro',
      kokoroVoice: 'bm_lewis',
      kokoroVoiceM: 'bm_george',
      voiceBody: 'F'
    })
    expect(old).toEqual({ theme: 'nord', language: 'en', leftWidth: null, panels: {}, layout: 'column' })
  })
})

describe('the pictures', () => {
  const logo = {
    id: 'g1',
    name: 'Studio logo',
    png: 'data:image/png;base64,iVBORw0KGgo=',
    width: 320,
    height: 96
  }

  function pictured(extra: Record<string, unknown> = {}): Project {
    return normalizeProject({
      name: 'Pictured',
      map: { cols: 8, rows: 8, ground: new Array(64).fill(0) },
      characters: [{ id: 'hero', kind: 'hero', x: 2, y: 2, lines: [] }],
      pictures: [logo],
      ...extra
    })
  }

  it('keeps a PNG with a size, and drops anything else', () => {
    const project = pictured()
    expect(project.pictures).toHaveLength(1)
    expect(project.pictures[0]).toEqual(logo)
    expect(findPicture(project, 'g1')?.name).toBe('Studio logo')
    expect(findPicture(project, null)).toBeNull()
    expect(findPicture(project, 'nope')).toBeNull()
    // A picture needs a PNG and a size: nothing else is measurable or drawable.
    const broken = normalizeProject({
      pictures: [
        { id: 'a', png: 'data:image/jpeg;base64,AAAA', width: 10, height: 10 },
        { id: 'b', png: 'data:image/png;base64,AAAA', width: 0, height: 10 },
        { id: 'c', png: 'data:image/png;base64,AAAA', width: 10, height: 10 }
      ]
    })
    expect(broken.pictures.map((one) => one.id)).toEqual(['c'])
  })

  it('gives the next picture a free id', () => {
    const project = pictured()
    expect(nextPictureId(project)).toBe('g2')
    project.pictures.push({ ...logo, id: 'g2' })
    expect(nextPictureId(project)).toBe('g3')
  })

  it('drops a picture card with no picture behind it', () => {
    const good = pictured({
      scenes: [
        {
          id: 's1',
          name: 'Intro',
          kind: 'story',
          transition: null,
          steps: [{ kind: 'picture', pictureId: 'g1', fit: 'cover', duration: 2 }]
        }
      ]
    })
    expect(good.scenes[0].steps).toEqual([
      { kind: 'picture', pictureId: 'g1', fit: 'cover', duration: 2 }
    ])
    const gone = pictured({
      scenes: [
        {
          id: 's1',
          name: 'Intro',
          kind: 'story',
          transition: null,
          steps: [{ kind: 'picture', pictureId: 'ghost', fit: 'contain', duration: 2 }]
        }
      ]
    })
    expect(gone.scenes[0].steps).toEqual([])
    // The checks say it out loud when a step points at nothing.
    const holed = pictured({
      scenes: [
        {
          id: 's1',
          name: 'Intro',
          kind: 'story',
          transition: null,
          steps: [{ kind: 'picture', pictureId: 'g1', fit: 'contain', duration: 2 }]
        }
      ]
    })
    holed.pictures = []
    expect(checkProject(holed).map((issue) => issue.key)).toContain('picture-missing')
  })

  it('keeps a title logo only while the picture is there', () => {
    const withLogo = pictured({ title: { menu: true, introSceneId: null, logoPictureId: 'g1' } })
    expect(withLogo.title.logoPictureId).toBe('g1')
    const without = pictured({ title: { menu: true, introSceneId: null, logoPictureId: 'ghost' } })
    expect(without.title.logoPictureId).toBeNull()
    expect(checkProject(pictured()).map((issue) => issue.key)).not.toContain('title-logo-missing')
  })

  it('fits a picture into a frame without bending it', () => {
    // A wide logo in a square frame: contained it keeps its shape and is centred.
    const contain = fitBox('contain', 320, 96, 300, 200)
    expect(contain.w).toBe(300)
    expect(contain.h).toBe(90)
    expect(contain.x).toBe(0)
    expect(contain.y).toBe(55)
    // Cover fills the frame and runs over the sides, and the sides are cropped.
    const cover = fitBox('cover', 320, 96, 300, 200)
    expect(cover.w).toBeCloseTo(666.67, 1)
    expect(cover.h).toBeCloseTo(200, 5)
    expect(cover.x).toBeLessThan(0)
    // Stretch takes the frame, whatever it does to the picture: the author asked.
    expect(fitBox('stretch', 320, 96, 300, 200)).toEqual({ x: 0, y: 0, w: 300, h: 200 })
    // A picture with no size does not divide by zero.
    expect(fitBox('contain', 0, 0, 100, 100).w).toBe(100)
  })

  it('holds a picture card on screen for its own seconds', () => {
    const project = pictured({
      scenes: [
        {
          id: 's1',
          name: 'Intro',
          kind: 'story',
          transition: null,
          steps: [{ kind: 'picture', pictureId: 'g1', fit: 'contain', duration: 0.3 }]
        }
      ]
    })
    const state = createState(project)
    expect(startScene(state, project, 's1')).toBe(true)
    expect(state.cutscene?.step).toBe(0)
    const still = { up: false, down: false, left: false, right: false }
    advance(state, project, still, 0.1)
    // The card is still there: a picture needs its time like a card of words.
    expect(state.cutscene?.step).toBe(0)
    for (let i = 0; i < 10 && state.cutscene; i++) advance(state, project, still, 0.1)
    expect(state.cutscene).toBeNull()
  })
})

describe('the maker of heroes', () => {
  function world(extra: Record<string, unknown> = {}): Project {
    return normalizeProject({
      name: 'Chosen',
      map: { cols: 8, rows: 8, ground: new Array(64).fill(0) },
      characters: [{ id: 'hero', kind: 'hero', x: 3, y: 3, lines: [] }],
      ...extra
    })
  }

  it('is off unless the world asks for it, and reads rubbish as off', () => {
    expect(world().rules.playerDoll).toBe('off')
    expect(world({ rules: { playerDoll: 'on' } }).rules.playerDoll).toBe('on')
    expect(world({ rules: { playerDoll: 'yes' } }).rules.playerDoll).toBe('off')
  })

  it('asks who the hero is before the world begins', () => {
    const project = world({
      rules: { playerDoll: 'on' },
      title: { menu: true, introSceneId: null, logoPictureId: null }
    })
    const state = createState(project)
    startOpening(state, project)
    expect(state.menu).not.toBeNull()
    expect(menuConfirm(state, project)).toBe(true)
    // The menu stepped aside and the maker of heroes is on screen, with the
    // hero the world drew as the starting point.
    expect(state.menu).toBeNull()
    expect(state.creator).not.toBeNull()
    expect(state.creator?.row).toBe(0)
  })

  it('turns a row one step at a time, round and round', () => {
    const project = world({ rules: { playerDoll: 'on' } })
    const state = createState(project)
    expect(openCreator(state, project)).toBe(true)
    const doll = state.creator!.doll
    const skin = doll.skin

    creatorMove(state, 1)
    expect(state.creator?.row).toBe(1)
    creatorChange(state, 1)
    expect(state.creator?.doll.skin).toBe((skin + 1) % 4)
    // Backwards from the first skin wraps to the last, as every list does.
    state.creator!.doll.skin = 0
    creatorChange(state, -1)
    expect(state.creator?.doll.skin).toBe(3)

    // The body is a letter, and it stays one.
    creatorMove(state, -1)
    expect(state.creator?.row).toBe(0)
    creatorChange(state, 1)
    expect(['M', 'F', 'N']).toContain(state.creator?.doll.body)
  })

  it('gives a random hero, and never twice the same in the same moment', () => {
    const project = world({ rules: { playerDoll: 'on' } })
    const state = createState(project)
    openCreator(state, project)
    state.clock = 12.5
    creatorSurprise(state)
    const one = { ...state.creator!.doll }
    state.clock = 30.25
    creatorSurprise(state)
    const two = { ...state.creator!.doll }
    expect(two).not.toEqual(one)
    // Whatever it picked, it is a recipe the doll can wear.
    expect(['M', 'F', 'N']).toContain(two.body)
    expect(two.skin).toBeGreaterThanOrEqual(0)
    expect(two.skin).toBeLessThan(4)
  })

  it('keeps the hero the player made, in the game and in the save', () => {
    const project = world({ rules: { playerDoll: 'on' } })
    const state = createState(project)
    openCreator(state, project)
    state.creator!.doll = { body: 'N', skin: 2, hair: 'bun', hairColour: 3, top: 'coat', topColour: 4, bottom: 'skirt', bottomColour: 5 }
    // Enter walks down the rows; the last one begins the story.
    state.creator!.row = CREATOR_ROWS.length - 1
    expect(creatorKey(state, project, 'Enter')).toBe(true)
    expect(state.creator).toBeNull()
    expect(state.heroDoll?.body).toBe('N')

    // The save carries it, and reading the save brings that hero back.
    const save = captureSave(state)
    expect(save.heroDoll?.body).toBe('N')
    const again = createState(project)
    expect(applySave(again, project, save)).toBe(true)
    expect(again.heroDoll).toEqual(save.heroDoll)
    // A save from before there was such a thing is still a save.
    const old = { ...save, heroDoll: undefined }
    const quiet = createState(project)
    expect(applySave(quiet, project, old)).toBe(true)
    expect(quiet.heroDoll).toBeNull()
  })

  it('stays out of the way when the world draws its own hero', () => {
    const project = world()
    const state = createState(project)
    expect(openCreator(state, project)).toBe(false)
    expect(state.creator).toBeNull()
    // And a new game goes straight into the world.
    startWorld(state, project)
    expect(state.heroDoll).toBeNull()
  })
})

describe('the finish of the picture', () => {
  const worldFinish = (rules: Record<string, unknown>): string =>
    normalizeProject({ rules }).rules.finish

  function frame(width: number, height: number, paint: (x: number, y: number) => number[]): Uint8ClampedArray {
    const data = new Uint8ClampedArray(width * height * 4)
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const at = (y * width + x) * 4
        const [r, g, b, a] = paint(x, y)
        data[at] = r
        data[at + 1] = g
        data[at + 2] = b
        data[at + 3] = a
      }
    }
    return data
  }

  const inkOf = (data: Uint8ClampedArray, at: number): string =>
    '#' +
    [data[at], data[at + 1], data[at + 2]]
      .map((one) => one.toString(16).padStart(2, '0'))
      .join('')

  const inksIn = (data: Uint8ClampedArray): string[] => {
    const seen = new Set<string>()
    for (let at = 0; at < data.length; at += 4) seen.add(inkOf(data, at))
    return [...seen]
  }

  it('changes nothing when the picture is clean', () => {
    const data = frame(4, 4, (x, y) => [x * 40, y * 40, 90, 255])
    const before = [...data]
    finishPixels(data, 4, 4, 'none')
    expect([...data]).toEqual(before)
  })

  it('dithers only the shades between two inks, never a flat colour', () => {
    // A colour that is already an ink of the palette lands on it and stays
    // solid: the meadow must stay a meadow, not become a checkerboard.
    // The lawn is asked of the palette, not written here as a number: a test
    // that quotes the old meadow passes while the screen shows it over the new.
    const lawn = PALETTE.grass
    const flat = frame(16, 16, () => [
      parseInt(lawn.slice(1, 3), 16),
      parseInt(lawn.slice(3, 5), 16),
      parseInt(lawn.slice(5, 7), 16),
      255
    ])
    finishPixels(flat, 16, 16, 'gbc')
    expect(inksIn(flat)).toEqual([lawn])
  })

  it('keeps every ink it can show solid, or a flat colour comes out as confetti', () => {
    // The other half of the promise: a colour the finish can show is shown as
    // that colour, on every pixel. A spread wider than the gap between two inks
    // fails here first — the meadow would arrive as a checkerboard.
    const channels = (hex: string): number[] => [
      parseInt(hex.slice(1, 3), 16),
      parseInt(hex.slice(3, 5), 16),
      parseInt(hex.slice(5, 7), 16),
      255
    ]
    for (const id of FINISHES) {
      const spec = FINISH_SPECS[id]
      if (!spec.colours.length) continue
      for (const ink of spec.colours) {
        const data = frame(8, 8, () => channels(ink))
        finishPixels(data, 8, 8, id)
        expect(inksIn(data), `${id} cannot hold ${ink} still`).toEqual([ink])
      }
    }
  })

  it('is steady: the same frame is treated the same way twice', () => {
    const paint = (x: number, y: number): number[] => [(x * 53) % 256, (y * 71) % 256, (x * y) % 256, 255]
    const one = frame(12, 12, paint)
    const two = frame(12, 12, paint)
    finishPixels(one, 12, 12, 'gbc')
    finishPixels(two, 12, 12, 'gbc')
    expect([...one]).toEqual([...two])
  })

  it('turns the colours into the four greens of a Game Boy', () => {
    const data = frame(16, 16, (x, y) => [x * 16, 255 - y * 16, 90, 255])
    finishPixels(data, 16, 16, 'gameboy')
    const inks = inksIn(data)
    expect(inks.length).toBeGreaterThan(2)
    for (const ink of inks) expect(FINISH_SPECS.gameboy.colours).toContain(ink)
  })

  it('keeps a Game Boy Color screen to the eight inks of the house', () => {
    const data = frame(16, 16, (x, y) => [(x * 17) % 256, (y * 29) % 256, (x * y) % 256, 255])
    finishPixels(data, 16, 16, 'gbc')
    const inks = inksIn(data)
    expect(inks.length).toBeGreaterThan(1)
    for (const ink of inks) expect(FINISH_SPECS.gbc.colours).toContain(ink)
  })

  it('is chosen in the rules, and rubbish means clean', () => {
    expect(worldFinish({})).toBe('none')
    expect(worldFinish({ finish: 'gameboy' })).toBe('gameboy')
    expect(worldFinish({ finish: 'gbc' })).toBe('gbc')
    // What was tried and thrown away reads as clean, not as a crash.
    expect(worldFinish({ finish: 'five' })).toBe('none')
    expect(worldFinish({ finish: 'lcd' })).toBe('none')
    expect(worldFinish({ finish: 'crt' })).toBe('none')
    expect(worldFinish({ finish: 'eagle' })).toBe('none')
    for (const id of FINISHES) expect(finishName(id).length).toBeGreaterThan(2)
  })
})
