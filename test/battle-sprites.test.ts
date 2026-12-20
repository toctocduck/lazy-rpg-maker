// The battle draws the body the player is walking as, not a generic hero. The
// hero and the foe come from the same cards the overworld draws, through the
// same helpers: a cat fights as the cat, in the sheet of its card
// when the card has one, and a chapter that hands the player somebody else's
// body fights as that somebody, not as the face the player made. There is no
// canvas in this environment, so every picture drawn is recorded with the image
// it came from, and the test asks which card the battle sprite was drawn from.

import { describe, expect, it } from 'vitest'

import { characterImage } from '../src/shared/art'
import { directionRow, frameBox, shapeFor } from '../src/shared/assets'
import {
  DEFAULT_RULES,
  here,
  normalizeProject,
  type Character,
  type CharacterKind,
  type Project,
  type Sheet
} from '../src/shared/doc'
import { DEFAULT_DOLL, dollFrame, type Doll } from '../src/shared/doll'
import {
  DEFAULT_ENCOUNTERS,
  DEFAULT_FIGHT_DATA,
  createBattle,
  createFight,
  type Fight
} from '../src/shared/fight'
import { advance, createState, startScene, type GameState } from '../src/shared/game'
import { drawScene, lookOf } from '../src/shared/render'
import { sheetImage } from '../src/shared/sheets'

// ------------------------------ the recording canvas ------------------------------

interface DrawCall {
  /** The image the frame was taken from: a canvas of the app or a sheet. */
  image: unknown
  /** Where it went, in frame pixels. */
  x: number
  y: number
  w: number
  h: number
  /** The box taken out of the image. */
  sx: number
  sy: number
  sw: number
  sh: number
  /** How many cuts were in force: the battle is drawn outside every cut. */
  clip: number
}

interface Recorded {
  canvas: { width: number; height: number; getContext: () => CanvasRenderingContext2D }
  calls: DrawCall[]
}

/**
 * A canvas that paints nothing and remembers every picture: the transform is
 * kept, because the scene is drawn at a zoom, and the pictures drawn inside a
 * cut are marked, because the battle is drawn after the world is put back.
 */
function recorder(width = 0, height = 0): Recorded {
  const calls: DrawCall[] = []
  let tx = 0
  let ty = 0
  let sx = 1
  let sy = 1
  let clipped = 0
  const stack: { tx: number; ty: number; sx: number; sy: number; clipped: number }[] = []
  const canvas = { width, height, getContext: () => ctx }
  const target: Record<string, unknown> = {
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
    fillRect: () => undefined,
    strokeRect: () => undefined,
    measureText: (text: string) => ({ width: String(text).length * 7 }),
    fillText: () => undefined,
    drawImage: (image: unknown, ...rest: number[]) => {
      // Three ways to ask for a picture: where it goes, where it goes and how
      // big, or the box to take out of it and where it goes.
      const size = image as { width?: number; height?: number } | null
      const source =
        rest.length === 8 ? rest.slice(0, 4) : [0, 0, size?.width ?? 0, size?.height ?? 0]
      const box =
        rest.length === 2
          ? [rest[0], rest[1], size?.width ?? 0, size?.height ?? 0]
          : rest.length === 4
            ? rest
            : rest.slice(4)
      calls.push({
        image,
        x: tx + box[0] * sx,
        y: ty + box[1] * sy,
        w: box[2] * sx,
        h: box[3] * sy,
        sx: source[0],
        sy: source[1],
        sw: source[2],
        sh: source[3],
        clip: clipped
      })
    },
    getImageData: (_x: number, _y: number, w: number, h: number) => ({
      width: Math.max(1, Math.round(w)),
      height: Math.max(1, Math.round(h)),
      data: new Uint8ClampedArray(Math.max(1, Math.round(w * h * 4)))
    })
  }
  const ctx = new Proxy(target, {
    get: (box, key) => (Reflect.has(box, key) ? Reflect.get(box, key) : () => undefined),
    set: (box, key, value) => Reflect.set(box, key, value)
  }) as unknown as CanvasRenderingContext2D
  return { canvas, calls }
}

/** The drawings ask for canvases of their own, and this environment has none. */
;(globalThis as unknown as { document: unknown }).document = {
  createElement: () => recorder().canvas
}

/**
 * A sheet that loads at once: the first ask starts the load, the next hands the
 * image over, which is all the drawing needs to draw from it.
 */
class LoadedImage {
  complete = false
  naturalWidth = 0
  width = 48
  height = 96
  onload: (() => void) | null = null
  onerror: (() => void) | null = null
  private source = ''
  get src(): string {
    return this.source
  }
  set src(value: string) {
    this.source = value
    this.complete = true
    this.naturalWidth = this.width
    this.onload?.()
  }
}
;(globalThis as unknown as { Image: unknown }).Image = LoadedImage

// ------------------------------ the world and the fight ------------------------------

const COLS = 20
const ROWS = 18
const TILE = 16
const PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='

/** A meadow with the cards the test names, and a scene that can play steps. */
function world(characters: unknown[], steps: unknown[] = []): Project {
  return normalizeProject({
    name: 'The fight',
    transition: 'none',
    rules: { ...DEFAULT_RULES },
    map: { cols: 12, rows: 12, ground: new Array(144).fill(0) },
    characters,
    scenes: [{ id: 's1', name: 'The chapter', transition: null, steps }]
  })
}

function card(project: Project, id: string): Character {
  const found = here(project).characters.find((one) => one.id === id)
  if (!found) throw new Error(`the world lost ${id}`)
  return found
}

/** A sheet of the project, loaded: the image the drawing will take frames from. */
function loadSheet(project: Project, id: string, name: string): { sheet: Sheet; image: unknown } {
  const sheet: Sheet = {
    id,
    name,
    kind: 'walker',
    png: PNG,
    feet: { x: 5, y: 18, w: 6, h: 6 }
  }
  project.assets.push(sheet)
  sheetImage(sheet.id, sheet.png)
  const image = sheetImage(sheet.id, sheet.png)
  if (!image) throw new Error('the sheet never loaded')
  return { sheet, image }
}

/** A fight of the shape the engine holds, against the card the id names. */
function aFight(foeId: string, foeKind: CharacterKind, mode: 'turns' | 'cursor' = 'turns'): Fight {
  const battle = createBattle({
    encounterId: 'f1',
    encounter: DEFAULT_ENCOUNTERS.f1,
    seed: 1,
    data: DEFAULT_FIGHT_DATA
  })
  return createFight({
    foeId,
    sceneId: null,
    foeName: 'Foe',
    heroName: 'Hero',
    foeKind,
    mode,
    log: ['A foe blocks the road.'],
    battle: mode === 'turns' ? battle : null,
    mark:
      mode === 'cursor'
        ? { foeHp: 3, foeMax: 3, heroHp: 20, heroMax: 20, heroHeart: false, at: 0.5, way: 1 }
        : null
  })
}

const STILL = { up: false, down: false, left: false, right: false }

/** Plays the scene of the chapter, the way the game plays it. */
function play(state: GameState, project: Project, frames = 4): GameState {
  expect(startScene(state, project, 's1')).toBe(true)
  for (let frame = 0; frame < frames; frame++) advance(state, project, STILL, 0.1)
  return state
}

/** One frame of the game, as the player sees it, with every picture recorded. */
function draw(project: Project, state: GameState, now = 0): DrawCall[] {
  const { canvas, calls } = recorder(COLS * TILE, ROWS * TILE)
  drawScene(canvas.getContext(), project, state, { cols: COLS, rows: ROWS, scale: 1, now })
  return calls
}

/** Where the battle puts the hero: down left, its feet on the grass line. */
function heroSpot(height = 24, jolt = 0): { x: number; y: number } {
  return {
    x: Math.round(COLS * TILE * 0.12) + jolt,
    y: Math.round(ROWS * TILE * 0.62) - height * 3
  }
}

/** Where the battle puts the foe: up right, looking at the hero. */
function foeSpot(jolt = 0): { x: number; y: number } {
  return { x: Math.round(COLS * TILE * 0.62) + jolt, y: Math.round(ROWS * TILE * 0.34) }
}

/** The picture drawn at a spot of the battle, outside every cut of the world. */
function spriteAt(calls: DrawCall[], spot: { x: number; y: number }): DrawCall {
  const found = calls.find((call) => call.clip === 0 && call.x === spot.x && call.y === spot.y)
  if (!found) throw new Error(`nothing was drawn at ${spot.x},${spot.y}`)
  return found
}

// ------------------------------ the tests ------------------------------

describe('the battle draws the body the player is walking as', () => {
  it('fights with the sheet of the hero card, when the card has one', () => {
    const project = world([
      { id: 'hero', kind: 'hero', x: 2, y: 2, direction: 'down', lines: [] },
      { id: 'foe', kind: 'mage', x: 5, y: 2, direction: 'left', lines: [] }
    ])
    const { sheet, image } = loadSheet(project, 'cat-sheet', 'Gatto')
    card(project, 'hero').sheetId = sheet.id
    const state = createState(project)
    state.fight = aFight('foe', 'mage')
    state.clock = 0

    const call = spriteAt(draw(project, state), heroSpot())
    // The frame came out of the sheet of the card, in the row of the right face.
    expect(call.image).toBe(image)
    const box = frameBox(shapeFor(sheet.kind), directionRow('right'), 0)
    expect([call.sx, call.sy, call.sw, call.sh]).toEqual([box.x, box.y, box.w, box.h])
    // Not the generic hero of the app.
    expect(call.image).not.toBe(characterImage('hero', 'right', 0))
  })

  it('fights as the body a chapter put the player in, not as the maker doll', () => {
    const project = world(
      [
        { id: 'hero', kind: 'hero', x: 2, y: 2, direction: 'down', lines: [] },
        { id: 'nonna', kind: 'farmer', name: 'Nonna', x: 5, y: 4, direction: 'left', lines: [] },
        { id: 'foe', kind: 'mage', x: 6, y: 4, direction: 'left', lines: [] }
      ],
      [{ kind: 'play-as', characterId: 'nonna' }]
    )
    const nonnaDoll: Doll = { ...DEFAULT_DOLL, hair: 'bun', top: 'coat' }
    card(project, 'nonna').doll = nonnaDoll
    const made: Doll = { ...DEFAULT_DOLL, hair: 'long' }
    const state = play(createState(project), project)
    expect(state.heroId).toBe('nonna')
    // The player made a face for their hero: it must not leak into this body.
    state.heroDoll = made
    state.fight = aFight('foe', 'mage')
    state.clock = 0

    const call = spriteAt(draw(project, state), heroSpot())
    expect(call.image).toBe(dollFrame(nonnaDoll, 'right', 0))
    expect(call.image).not.toBe(dollFrame(made, 'right', 0))
    expect(call.image).not.toBe(characterImage('hero', 'right', 0))
  })

  it('fights with the sheet of the body a chapter put the player in', () => {
    const project = world(
      [
        { id: 'hero', kind: 'hero', x: 2, y: 2, direction: 'down', lines: [] },
        { id: 'nonna', kind: 'farmer', name: 'Nonna', x: 5, y: 4, direction: 'left', lines: [] },
        { id: 'foe', kind: 'mage', x: 6, y: 4, direction: 'left', lines: [] }
      ],
      [{ kind: 'play-as', characterId: 'nonna' }]
    )
    const { sheet, image } = loadSheet(project, 'nonna-sheet', 'Nonna')
    card(project, 'nonna').sheetId = sheet.id
    const state = play(createState(project), project)
    expect(state.heroId).toBe('nonna')
    state.heroDoll = { ...DEFAULT_DOLL, hair: 'long' }
    state.fight = aFight('foe', 'mage')
    state.clock = 0

    const call = spriteAt(draw(project, state), heroSpot())
    expect(call.image).toBe(image)
    const box = frameBox(shapeFor(sheet.kind), directionRow('right'), 0)
    expect([call.sx, call.sy, call.sw, call.sh]).toEqual([box.x, box.y, box.w, box.h])
  })

  it('keeps the sheet of a body play-as put in place, on the map and in the battle', () => {
    const project = world(
      [
        { id: 'hero', kind: 'hero', x: 2, y: 2, direction: 'down', lines: [] },
        { id: 'nonna', kind: 'farmer', name: 'Nonna', x: 5, y: 4, direction: 'left', lines: [] },
        { id: 'foe', kind: 'mage', x: 6, y: 4, direction: 'left', lines: [] }
      ],
      [{ kind: 'play-as', characterId: 'nonna' }]
    )
    const { sheet, image } = loadSheet(project, 'nonna-sheet-shared', 'Nonna')
    const nonna = card(project, 'nonna')
    nonna.sheetId = sheet.id
    nonna.doll = { ...DEFAULT_DOLL, hair: 'bun' }
    const state = play(createState(project), project)
    expect(state.heroId).toBe('nonna')
    state.heroDoll = { ...DEFAULT_DOLL, hair: 'long' }
    state.clock = 0

    // The card the body came with is handed over exactly as it is: no face of
    // the maker's is put on somebody a chapter handed the player.
    expect(lookOf(nonna, state, true)).toBe(nonna)

    // The map draws that body from its sheet, in the row of the way it looks...
    const onMap = draw(project, state).filter((call) => call.clip > 0 && call.image === image)
    expect(onMap.length).toBe(1)
    const box = frameBox(shapeFor(sheet.kind), directionRow('left'), 0)
    expect([onMap[0].sx, onMap[0].sy, onMap[0].sw, onMap[0].sh]).toEqual([
      box.x,
      box.y,
      box.w,
      box.h
    ])

    // ...and the battle draws the same body from the same sheet.
    state.fight = aFight('foe', 'mage')
    const call = spriteAt(draw(project, state), heroSpot())
    expect(call.image).toBe(image)
    expect(call.image).not.toBe(dollFrame(nonna.doll, 'right', 0))
    expect(call.image).not.toBe(characterImage('hero', 'right', 0))
  })

  it('wears the maker doll only when the body really is the maker hero', () => {
    const project = world([
      { id: 'hero', kind: 'hero', x: 2, y: 2, direction: 'down', lines: [] },
      { id: 'foe', kind: 'mage', x: 5, y: 2, direction: 'left', lines: [] }
    ])
    const made: Doll = { ...DEFAULT_DOLL, hair: 'long' }
    const state = createState(project)
    state.heroDoll = made
    state.fight = aFight('foe', 'mage')
    state.clock = 0

    const call = spriteAt(draw(project, state), heroSpot())
    expect(call.image).toBe(dollFrame(made, 'right', 0))
  })

  it('fights in the sheet of its own card even when the maker made a hero', () => {
    const project = world([
      { id: 'hero', kind: 'hero', x: 2, y: 2, direction: 'down', lines: [] },
      { id: 'foe', kind: 'mage', x: 5, y: 2, direction: 'left', lines: [] }
    ])
    // The card of the cat: a hero, a sheet of his own, and a recipe behind it.
    const { sheet, image } = loadSheet(project, 'grisbino-sheet', 'Grisbino')
    const hero = card(project, 'hero')
    hero.sheetId = sheet.id
    hero.doll = { ...DEFAULT_DOLL, hair: 'bun' }
    // And the player made a hero of their own, which used to cover all of it.
    const made: Doll = { ...DEFAULT_DOLL, hair: 'long' }
    const state = createState(project)
    state.heroDoll = made
    state.fight = aFight('foe', 'mage')
    state.clock = 0

    // The sheet of the card is the first thing a body is drawn from: the battle
    // shows the cat, not the generic human the recipe makes of him.
    const call = spriteAt(draw(project, state), heroSpot())
    expect(call.image).toBe(image)
    const box = frameBox(shapeFor(sheet.kind), directionRow('right'), 0)
    expect([call.sx, call.sy, call.sw, call.sh]).toEqual([box.x, box.y, box.w, box.h])
    expect(call.image).not.toBe(dollFrame(made, 'right', 0))
    expect(call.image).not.toBe(dollFrame(hero.doll, 'right', 0))
    expect(call.image).not.toBe(characterImage('hero', 'right', 0))
  })

  it('wears the maker doll over the doll of a hero card that has no sheet', () => {
    const project = world([
      { id: 'hero', kind: 'hero', x: 2, y: 2, direction: 'down', lines: [] },
      { id: 'foe', kind: 'mage', x: 5, y: 2, direction: 'left', lines: [] }
    ])
    // A card with a recipe of its own and no drawing imported: the maker's hero
    // comes second, before the doll of the card, exactly as the order says.
    const heroDoll: Doll = { ...DEFAULT_DOLL, hair: 'bun', top: 'coat' }
    card(project, 'hero').doll = heroDoll
    const made: Doll = { ...DEFAULT_DOLL, hair: 'long' }
    const state = createState(project)
    state.heroDoll = made
    state.fight = aFight('foe', 'mage')
    state.clock = 0

    const call = spriteAt(draw(project, state), heroSpot())
    expect(call.image).toBe(dollFrame(made, 'right', 0))
    expect(call.image).not.toBe(dollFrame(heroDoll, 'right', 0))
  })

  it('keeps the hit-stop jolt on the sprite of the card', () => {
    const project = world([
      { id: 'hero', kind: 'hero', x: 2, y: 2, direction: 'down', lines: [] },
      { id: 'foe', kind: 'mage', x: 5, y: 2, direction: 'left', lines: [] }
    ])
    const made: Doll = { ...DEFAULT_DOLL, hair: 'long' }
    const state = createState(project)
    state.heroDoll = made
    state.fight = aFight('foe', 'mage')
    state.clock = 0
    state.hitStop = { left: 0.05, who: 'hero' }

    // now = 0 shakes one way; the sprite that shakes is still the card's one.
    const call = spriteAt(draw(project, state, 0), heroSpot(24, 1))
    expect(call.image).toBe(dollFrame(made, 'right', 0))
  })

  it('draws the card sprites in the cursor-timing fight too', () => {
    const project = world([
      { id: 'hero', kind: 'hero', x: 2, y: 2, direction: 'down', lines: [] },
      { id: 'foe', kind: 'mage', x: 5, y: 2, direction: 'left', lines: [] }
    ])
    const { sheet, image } = loadSheet(project, 'cat-sheet-cursor', 'Gatto')
    card(project, 'hero').sheetId = sheet.id
    const state = createState(project)
    state.fight = aFight('foe', 'mage', 'cursor')
    state.clock = 0

    const call = spriteAt(draw(project, state), heroSpot())
    expect(call.image).toBe(image)
  })
})

describe('the battle draws the foe from its own card', () => {
  it('fights as the doll of the foe card, not as the drawing of its kind', () => {
    const project = world([
      { id: 'hero', kind: 'hero', x: 2, y: 2, direction: 'down', lines: [] },
      { id: 'foe', kind: 'mage', x: 5, y: 2, direction: 'left', lines: [] }
    ])
    const foeDoll: Doll = { ...DEFAULT_DOLL, body: 'N', top: 'robe', hair: 'cap' }
    card(project, 'foe').doll = foeDoll
    const state = createState(project)
    state.fight = aFight('foe', 'mage')
    state.clock = 0

    const call = spriteAt(draw(project, state), foeSpot())
    expect(call.image).toBe(dollFrame(foeDoll, 'left', 0))
    expect(call.image).not.toBe(characterImage('mage', 'left', 0))
  })

  it('fights with the sheet of the foe card, when the card has one', () => {
    const project = world([
      { id: 'hero', kind: 'hero', x: 2, y: 2, direction: 'down', lines: [] },
      { id: 'foe', kind: 'mage', x: 5, y: 2, direction: 'left', lines: [] }
    ])
    const { sheet, image } = loadSheet(project, 'foe-sheet', 'Foe sheet')
    card(project, 'foe').sheetId = sheet.id
    const state = createState(project)
    state.fight = aFight('foe', 'mage')
    state.clock = 0

    const call = spriteAt(draw(project, state), foeSpot())
    expect(call.image).toBe(image)
    const box = frameBox(shapeFor(sheet.kind), directionRow('left'), 0)
    expect([call.sx, call.sy, call.sw, call.sh]).toEqual([box.x, box.y, box.w, box.h])
  })

  it('keeps the drawing of the kind for a wild beast, which has no card', () => {
    const project = world([
      { id: 'hero', kind: 'hero', x: 2, y: 2, direction: 'down', lines: [] }
    ])
    const state = createState(project)
    state.fight = aFight('wild', 'horse')
    state.clock = 0

    const call = spriteAt(draw(project, state), foeSpot())
    expect(call.image).toBe(characterImage('horse', 'left', 0))
  })
})
