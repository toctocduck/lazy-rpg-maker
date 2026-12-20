// The order a body is drawn in, and the one place it is written: the sheet of
// the card, then the hero the player made, then the doll of the card, then the
// drawing of its kind. lookOf chooses the card and spriteFrameOf takes the frame
// out of it — one helper the map and the battle both draw from — so the two can
// never disagree about who is on the screen: a cat whose card carries a
// hand-drawn sheet is a cat in the field and in the battle, and no generic human
// of the hero builder is drawn over his face.
//
// There is no canvas in this environment, so a sheet is a picture that loads at
// once and the tests ask which image and which frame came out of the two helpers.

import { describe, expect, it } from 'vitest'

import { characterImage } from '../src/shared/art'
import { directionRow, frameBox, shapeFor } from '../src/shared/assets'
import {
  DEFAULT_RULES,
  here,
  normalizeProject,
  type Character,
  type Project,
  type Sheet
} from '../src/shared/doc'
import { DEFAULT_DOLL, dollFrame, type Doll } from '../src/shared/doll'
import { createState } from '../src/shared/game'
import { lookOf, spriteFrameOf } from '../src/shared/render'
import { sheetImage } from '../src/shared/sheets'

/** The drawings ask for canvases of their own, and this environment has none. */
function canvasOf(): HTMLCanvasElement {
  const target: Record<string, unknown> = {
    fillRect: () => undefined,
    drawImage: () => undefined,
    translate: () => undefined,
    scale: () => undefined,
    measureText: (text: string) => ({ width: String(text).length * 7 }),
    fillText: () => undefined,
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
  return { width: 16, height: 24, getContext: () => ctx } as unknown as HTMLCanvasElement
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

;(globalThis as unknown as { document: unknown }).document = {
  createElement: () => canvasOf()
}
;(globalThis as unknown as { Image: unknown }).Image = LoadedImage

const PNG =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='

/** A meadow with one hero card, which the tests dress as they please. */
function world(): Project {
  return normalizeProject({
    name: 'The rule',
    transition: 'none',
    rules: { ...DEFAULT_RULES },
    map: { cols: 12, rows: 12, ground: new Array(144).fill(0) },
    characters: [{ id: 'hero', kind: 'hero', x: 2, y: 2, direction: 'down', lines: [] }],
    scenes: [{ id: 's1', name: 'The chapter', transition: null, steps: [] }]
  })
}

function heroCard(project: Project): Character {
  const found = here(project).characters.find((one) => one.id === 'hero')
  if (!found) throw new Error('the world lost the hero')
  return found
}

/** A sheet of the project that is loaded, and the image the drawing takes. */
function loadSheet(project: Project, id: string): { sheet: Sheet; image: unknown } {
  const sheet: Sheet = {
    id,
    name: 'A cat',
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

const MADE: Doll = { ...DEFAULT_DOLL, hair: 'long' }

describe('the order a body is drawn in', () => {
  it('draws a hero card with a sheet of its own from that sheet, maker doll or not', () => {
    const project = world()
    const { sheet, image } = loadSheet(project, 'grisbino-sheet')
    const hero = heroCard(project)
    hero.sheetId = sheet.id
    hero.doll = { ...DEFAULT_DOLL, hair: 'bun' }
    const state = createState(project)
    state.heroDoll = MADE

    // The card is handed over exactly as its card says: no sheet is thrown away
    // and no recipe is put on top of it.
    const look = lookOf(hero, state, true)
    expect(look).toBe(hero)
    expect(look.sheetId).toBe(sheet.id)

    // And the one helper the map and the battle share takes the cell of the sheet.
    const frame = spriteFrameOf(project, look, 'down', 0)
    expect(frame.image).toBe(image)
    const box = frameBox(shapeFor(sheet.kind), directionRow('down'), 0)
    expect([frame.x, frame.y, frame.w, frame.h]).toEqual([box.x, box.y, box.w, box.h])
  })

  it('draws a hero card with no sheet from the hero the player made', () => {
    const project = world()
    const state = createState(project)
    state.heroDoll = MADE

    const frame = spriteFrameOf(project, lookOf(heroCard(project), state, true), 'down', 0)
    expect(frame.image).toBe(dollFrame(MADE, 'down', 0))
    expect(frame.image).not.toBe(characterImage('hero', 'down', 0))
  })

  it('puts the maker doll before the doll of the card, which comes before the kind', () => {
    const project = world()
    const own: Doll = { ...DEFAULT_DOLL, hair: 'bun', top: 'coat' }
    heroCard(project).doll = own
    const state = createState(project)

    // No hero was built by the player: the doll the world gave the card is drawn.
    const card = spriteFrameOf(project, lookOf(heroCard(project), state, true), 'down', 0)
    expect(card.image).toBe(dollFrame(own, 'down', 0))

    // The player made a hero: their recipe wins over the doll of the card.
    state.heroDoll = MADE
    const made = spriteFrameOf(project, lookOf(heroCard(project), state, true), 'down', 0)
    expect(made.image).toBe(dollFrame(MADE, 'down', 0))
    expect(made.image).not.toBe(dollFrame(own, 'down', 0))
  })

  it('draws the kind when the card has neither a sheet nor a doll', () => {
    const project = world()
    const state = createState(project)
    state.heroDoll = null

    const frame = spriteFrameOf(project, lookOf(heroCard(project), state, true), 'down', 0)
    expect(frame.image).toBe(characterImage('hero', 'down', 0))
  })

  it('never puts the maker face over a card that named a sheet, even before it loads', () => {
    const project = world()
    // A sheet that is in the project but whose picture has not been asked for
    // yet: the first ask starts the load and returns nothing to draw with.
    const sheet: Sheet = {
      id: 'still-loading',
      name: 'A cat',
      kind: 'walker',
      png: `${PNG}still-loading`,
      feet: { x: 5, y: 18, w: 6, h: 6 }
    }
    project.assets.push(sheet)
    const hero = heroCard(project)
    hero.sheetId = sheet.id
    hero.doll = { ...DEFAULT_DOLL, hair: 'bun' }
    const state = createState(project)
    state.heroDoll = MADE

    // The card keeps its own drawing: the recipe of the maker does not stand in
    // for a sheet that is on its way.
    const frame = spriteFrameOf(project, lookOf(hero, state, true), 'down', 0)
    expect(frame.image).toBe(dollFrame(hero.doll, 'down', 0))
    expect(frame.image).not.toBe(dollFrame(MADE, 'down', 0))
  })
})
