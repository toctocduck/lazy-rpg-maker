// The picture of a game is one window, and everything the player reads lives
// inside it: the words, the boxes, the titles, the card of a journey. There is no
// canvas in this environment, so every rectangle, every image and every line of
// text is recorded, and the test asks what a proofreader would ask: is it all
// inside the frame, and is a title in the middle of its box?

import { describe, expect, it } from 'vitest'

import { DEFAULT_DOLL } from '../src/shared/doll'
import {
  CHARACTER_HEIGHT,
  FONT_STYLES,
  TEXT_SIZES,
  here,
  placeCharacter,
  resizeMap,
  type Character,
  type Project
} from '../src/shared/doc'
import {
  DEFAULT_ENCOUNTERS,
  DEFAULT_FIGHT_DATA,
  createBattle,
  createFight,
  type Fight
} from '../src/shared/fight'
import { createState, type GameState } from '../src/shared/game'
import {
  FRAME_COLS,
  FRAME_ROWS,
  HUD_BAR,
  chooseViewport,
  drawScene,
  hudBar,
  sceneHeight,
  sceneWidth
} from '../src/shared/render'
import { PALETTE } from '../src/shared/palette'
import { createStarterProject } from '../src/shared/starter-world'

const TILE = 16
const FRAME = { width: FRAME_COLS * TILE, height: FRAME_ROWS * TILE }
const INSIDE = 0.51

/** How wide this environment says a line is: one rule for the drawing and the test. */
const widthOf = (text: string): number => text.length * 7

interface Box {
  x: number
  y: number
  w: number
  h: number
  /** The ink it was painted with: a heart is found by its red. */
  colour?: string
  /** How many cuts were in force: one is the map, two is a body cut again. */
  clip?: number
}

interface Mark {
  text: string
  x: number
  y: number
  align: string
  /** The width the drawing allowed itself, when it named one. */
  max?: number
}

interface Sheet {
  boxes: Box[]
  images: Box[]
  lines: Mark[]
  /** The pictures drawn inside a clip: the world, which the frame crops. */
  world: Box[]
}

interface Draft {
  width: number
  height: number
  getContext: () => CanvasRenderingContext2D
}

/**
 * A canvas that paints nothing and remembers everything. The transform is kept,
 * because the scene is drawn at a zoom; what is drawn inside a clip is dropped,
 * because the world runs on past the edges of the frame and the canvas cuts it.
 */
function draft(width = 0, height = 0): { canvas: Draft; sheet: Sheet } {
  const sheet: Sheet = { boxes: [], images: [], lines: [], world: [] }
  const target: Record<string, unknown> = {}
  const canvas: Draft = { width, height, getContext: () => ctx }
  let tx = 0
  let ty = 0
  let sx = 1
  let sy = 1
  let clipped = 0
  const stack: { tx: number; ty: number; sx: number; sy: number; clipped: number }[] = []
  const at = (x: number, y: number, w: number, h: number): Box => ({
    x: tx + x * sx,
    y: ty + y * sy,
    w: w * sx,
    h: h * sy
  })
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
    fillRect: (x: number, y: number, w: number, h: number) => {
      if (!clipped) sheet.boxes.push({ ...at(x, y, w, h), colour: String(target.fillStyle) })
    },
    strokeRect: (x: number, y: number, w: number, h: number) => {
      if (!clipped) sheet.boxes.push(at(x, y, w, h))
    },
    measureText: (text: string) => ({ width: widthOf(String(text)) }),
    fillText: (text: string, x: number, y: number, max?: number) => {
      if (clipped) return
      const place = at(x, y, 0, 0)
      sheet.lines.push({
        text: String(text),
        x: place.x,
        y: place.y,
        align: String(target.textAlign),
        max
      })
    },
    drawImage: (_image: unknown, ...rest: number[]) => {
      // Three ways to ask for a picture: where it goes (the size is the canvas's
      // own), where it goes and how big, or the box to take out of it.
      const size = _image as { width?: number; height?: number } | null
      const [x, y, w, h] =
        rest.length === 2
          ? [rest[0], rest[1], size?.width ?? 0, size?.height ?? 0]
          : rest.length === 4
            ? rest
            : rest.slice(4)
      // What is drawn inside the clip is the world, cropped by the frame: kept
      // apart, because a box outside the frame says nothing about the picture.
      if (clipped) sheet.world.push({ ...at(x, y, w, h), clip: clipped })
      else sheet.images.push(at(x, y, w, h))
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
  return { canvas, sheet }
}

/** The drawings ask for canvases of their own, and this environment has none. */
function installCanvas(): void {
  ;(globalThis as unknown as { document: unknown }).document = {
    createElement: () => draft().canvas
  }
}

installCanvas()

/** A world of the starter, with a face this test can read back as lines. */
function world(): { project: Project; state: GameState } {
  const project = createStarterProject()
  project.style = { ...project.style, font: 'system' }
  return { project, state: createState(project) }
}

function aFight(): Fight {
  const battle = createBattle({
    encounterId: 'f1',
    encounter: DEFAULT_ENCOUNTERS.f1,
    seed: 1,
    data: DEFAULT_FIGHT_DATA
  })
  battle.foe.hp = 6
  battle.foe.maxHp = 8
  battle.player.hp = 2
  battle.player.maxHp = 3
  return createFight({
    foeId: 'wild',
    sceneId: null,
    foeName: 'A horse',
    heroName: 'Hero',
    foeKind: 'horse',
    mode: 'turns',
    log: ['A horse blocks the road.', 'You hit it.'],
    battle
  })
}

const LONG = 'The road out of the village is long. '.repeat(12)

/** Every screen of a game, as the player opens it. */
const SCREENS: { name: string; open: (state: GameState, project: Project) => void }[] = [
  { name: 'the world', open: () => undefined },
  {
    name: 'the name of the area and a notice',
    open: (state) => {
      state.zoneCard = { text: 'The village green', left: 1 }
      state.notice = { text: 'You cannot swim.', left: 1 }
    }
  },
  {
    name: 'a dialogue with a speaker',
    open: (state) => {
      state.dialogue = { speaker: 'Farmer', kind: 'farmer', lines: [LONG], index: 0, page: 0 }
    }
  },
  {
    name: 'a dialogue with answers',
    open: (state) => {
      state.dialogue = {
        speaker: 'Farmer',
        kind: 'farmer',
        lines: ['Will you help me?'],
        index: 0,
        awaiting: true,
        choices: ['Yes, gladly', 'No, not today', 'Another time'],
        choice: 0
      }
    }
  },
  {
    name: 'a question with two answers',
    open: (state) => {
      state.ask = { text: 'Get on the horse?', mountId: 'm1', yes: true }
    }
  },
  {
    name: 'the bag',
    open: (state) => {
      state.bagOpen = true
    }
  },
  {
    name: 'the journal',
    open: (state) => {
      state.journalOpen = true
    }
  },
  {
    name: 'the album, on the card of somebody met',
    open: (state, project) => {
      const who = placeCharacter(project, 'farmer', 2, 2)
      who.name = 'Bruno'
      who.note = 'The one who keeps the key, and never says where it is.'
      who.notes = [{ text: 'He lent it once.', when: { mode: 'all', tests: [] } }]
      state.met.push(who.id)
      state.dossierOpen = true
    }
  },
  {
    name: 'the album, on a card with a long name and long lines',
    open: (state, project) => {
      const who = placeCharacter(project, 'farmer', 2, 2)
      who.name = 'Il misterioso individuo col cappello a cilindro'
      who.note = 'Prinicipessa gatta fuggita dal suo regno, con la corona in valigia.'
      who.notes = [
        { text: 'Fuggi per non sposare un marchese che aveva troppi soldi.', when: { mode: 'all', tests: [] } },
        { text: 'Sposo Grisbino alla locanda del Gambero, con il pranzo incluso.', when: { mode: 'all', tests: [] } }
      ]
      state.met.push(who.id)
      state.dossierOpen = true
    }
  },
  {
    name: 'the album, on a card nobody was introduced in',
    open: (state, project) => {
      placeCharacter(project, 'farmer', 2, 2)
      state.dossierOpen = true
    }
  },
  {
    name: 'the menu of the game',
    open: (state) => {
      state.pause = { index: 1 }
    }
  },
  {
    name: 'the menu of the game, over the whole picture',
    open: (state, project) => {
      project.menu = { ...project.menu, style: 'full' }
      state.pause = { index: 1 }
    }
  },
  {
    name: 'the screen of the slots',
    open: (state) => {
      state.pick = { mode: 'save', index: 0 }
    }
  },
  {
    name: 'the maker of heroes',
    open: (state) => {
      state.creator = { doll: { ...DEFAULT_DOLL }, row: 0 }
    }
  },
  {
    name: 'the opening menu',
    open: (state) => {
      state.menu = { index: 0 }
    }
  },
  {
    name: 'a fight',
    open: (state) => {
      state.fight = aFight()
    }
  },
  {
    name: 'a journey, while the screen is black',
    open: (state) => {
      state.transition = {
        transition: 'fade-black',
        phase: 'out',
        elapsed: 1.5,
        half: 2,
        toCol: 0,
        toRow: 0,
        toDirection: 'down',
        sceneId: null,
        placeId: null,
        card: 'All aboard.',
        fight: null,
        song: undefined
      }
    }
  },
  {
    name: 'a wipe, half way',
    open: (state) => {
      state.transition = {
        transition: 'wipe-left',
        phase: 'out',
        elapsed: 0.5,
        half: 1,
        toCol: 0,
        toRow: 0,
        toDirection: 'down',
        sceneId: null,
        placeId: null,
        card: null,
        fight: null,
        song: undefined
      }
    }
  }
]

/**
 * How many pictures the frame holds with one portal standing on a cell of this
 * scene: a door is a drawing on the floor, and the edge of the map is not.
 */
function picturesWith(kind: 'door' | 'edge'): number {
  const { project, state } = world()
  here(project).portals.push({
    id: 'g9',
    kind,
    col: 5,
    row: 5,
    toCol: 0,
    toRow: 0,
    toDirection: 'down',
    transition: 'fade-black',
    sceneId: null,
    placeId: null
  })
  const options = { cols: FRAME_COLS, rows: FRAME_ROWS, scale: 1, now: 0 }
  const { canvas, sheet } = draft(sceneWidth(options), sceneHeight(options))
  drawScene(canvas.getContext(), project, state, options)
  // What is drawn inside the cut of the map is the world: it counts too.
  return sheet.images.length + sheet.world.length
}

describe('a way out of the picture', () => {
  it('is not painted in the game: the ground stays the ground', () => {
    // The arrow the hero sees comes when the hero is near, and the cell keeps the
    // lawn, the road or the shore the maker painted on it.
    expect(picturesWith('door')).toBe(picturesWith('edge') + 1)
  })
})

describe('a sign over a head', () => {
  const same = (one: Box, other: Box): boolean =>
    one.x === other.x && one.y === other.y && one.w === other.w && one.h === other.h

  it('is drawn above the character it names, and nowhere else', () => {
    const plain = paint(() => undefined, 1)
    const signed = paint((state) => {
      state.emote = { characterId: state.heroId ?? '', sign: 'heart', t: 0.5 }
    }, 1)
    // One picture more than before: the sign, 16 by 16, over the hero's head.
    const added = signed.world.filter((box) => !plain.world.some((one) => same(one, box)))
    expect(added.length).toBe(1)
    const sign = added[0]
    expect([sign.w, sign.h]).toEqual([16, 16])
    // A character of this world stands exactly under it: same left edge, and the
    // bubble hangs from the top of the sprite, with no gap and no overlap.
    const under = plain.world.find(
      (box) => box.w === 16 && box.h === CHARACTER_HEIGHT && box.x === sign.x
    )
    expect(under).toBeDefined()
    if (!under) return
    expect(sign.y).toBe(under.y - 16)
  })

  it('is not drawn for a character that is not in the picture', () => {
    const plain = paint(() => undefined, 1)
    const elsewhere = paint((state) => {
      state.emote = { characterId: 'nobody-at-all', sign: '!', t: 0.5 }
    }, 1)
    expect(elsewhere.world.length).toBe(plain.world.length)
  })
})

/** The scene of one screen, drawn at one zoom, with everything it painted. */
function paint(open: (state: GameState, project: Project) => void, scale: number): Sheet {
  const { project, state } = world()
  open(state, project)
  const options = { cols: FRAME_COLS, rows: FRAME_ROWS, scale, now: 0 }
  const { canvas, sheet } = draft(sceneWidth(options), sceneHeight(options))
  drawScene(canvas.getContext(), project, state, options)
  return sheet
}

/** The whole picture painted over, which is allowed: it is the frame itself. */
function isTheWholePicture(box: Box, scale: number): boolean {
  return (
    Math.abs(box.x) < INSIDE &&
    Math.abs(box.y) < INSIDE &&
    Math.abs(box.w - FRAME.width * scale) < 1 &&
    Math.abs(box.h - FRAME.height * scale) < 1
  )
}

function inside(box: Box, scale: number): boolean {
  return (
    box.x >= -INSIDE &&
    box.y >= -INSIDE &&
    box.x + box.w <= FRAME.width * scale + INSIDE &&
    box.y + box.h <= FRAME.height * scale + INSIDE
  )
}

describe('the frame of the game', () => {
  it('is one window, the same on every machine, and only the zoom changes', () => {
    for (const [width, height] of [
      [640, 480],
      [1024, 768],
      [1440, 900],
      [1920, 1080],
      [3840, 2160],
      [390, 844]
    ]) {
      const one = chooseViewport(width, height)
      const options = { cols: one.cols, rows: one.rows, scale: one.scale, now: 0 }
      expect(options.cols).toBe(FRAME_COLS)
      expect(options.rows).toBe(FRAME_ROWS)
      // A tile is whole device pixels, and the picture is the frame at that zoom.
      expect(sceneWidth(options)).toBe(FRAME.width * one.scale)
      expect(sceneHeight(options)).toBe(FRAME.height * one.scale)
      if (width >= FRAME.width && height >= FRAME.height) {
        expect(sceneWidth(options)).toBeLessThanOrEqual(width)
        expect(sceneHeight(options)).toBeLessThanOrEqual(height)
      }
    }
  })

  it('is the shape of a Game Boy screen, ten tiles by nine', () => {
    expect(FRAME_COLS * 9).toBe(FRAME_ROWS * 10)
  })
})

describe('what the player reads', () => {
  for (const screen of SCREENS) {
    it(`keeps ${screen.name} inside the frame, at every zoom`, () => {
      for (const scale of [1, 2, 3, 5]) {
        const sheet = paint(screen.open, scale)

        // The frame is painted over completely, so a screen is never half a picture.
        expect(sheet.boxes.some((box) => isTheWholePicture(box, scale))).toBe(true)

        for (const box of sheet.boxes) {
          if (isTheWholePicture(box, scale)) continue
          expect(inside(box, scale)).toBe(true)
        }
        for (const box of sheet.images) expect(inside(box, scale)).toBe(true)
        for (const line of sheet.lines) {
          expect(line.x).toBeGreaterThanOrEqual(-INSIDE)
          expect(line.y).toBeGreaterThanOrEqual(-INSIDE)
          expect(line.y).toBeLessThanOrEqual(FRAME.height * scale + INSIDE)
          // Room named for a line is room it may not leave, on either side.
          if (line.max === undefined) continue
          if (line.align === 'center') {
            expect(line.x - line.max / 2).toBeGreaterThanOrEqual(-INSIDE)
            expect(line.x + line.max / 2).toBeLessThanOrEqual(FRAME.width * scale + INSIDE)
          } else if (line.align === 'right') {
            expect(line.x - line.max).toBeGreaterThanOrEqual(-INSIDE)
          } else {
            expect(line.x + line.max).toBeLessThanOrEqual(FRAME.width * scale + INSIDE)
          }
        }
      }
    })
  }
})

/** The middle of the panel a title belongs to: the picture, at this zoom. */
function theMiddle(scale: number): number {
  return (FRAME.width * scale) / 2
}

describe('the titles of the screens', () => {
  const CENTERED = ['JOURNAL', 'MENU', 'SAVE GAME', 'Who walks in this story?']

  it('are written in the middle of their box, never against a corner', () => {
    const seen = new Set<string>()
    for (const screen of SCREENS) {
      const sheet = paint(screen.open, 1)
      const middles = sheet.boxes.map((box) => box.x + box.w / 2)
      for (const line of sheet.lines) {
        if (!CENTERED.includes(line.text)) continue
        seen.add(line.text)
        expect(line.align).toBe('center')
        // A title is as far from one edge of its panel as from the other: the
        // menu on the side is a panel of its own, and its middle is not the
        // middle of the picture.
        expect(middles.some((middle) => Math.abs(middle - line.x) <= 1)).toBe(true)
      }
    }
    for (const title of CENTERED) expect(seen.has(title)).toBe(true)
  })

  it('carry the bag with its number, the two of them in the middle', () => {
    const sheet = paint(
      (state) => {
        state.bagOpen = true
      },
      1
    )
    const title = sheet.lines.find((line) => line.text === 'BAG')
    const count = sheet.lines.find((line) => /^\d+\/\d+$/.test(line.text))
    expect(title).toBeDefined()
    expect(count).toBeDefined()
    const left = title!.x
    const right = count!.x + widthOf(count!.text)
    expect(Math.abs((left + right) / 2 - theMiddle(1))).toBeLessThanOrEqual(1)
  })
})

/**
 * The faces this program draws itself are painted one rectangle at a time, so
 * they leave no recorded line to read; what they leave is their ink, a rectangle
 * a few pixels tall. That is enough to tell where a word sits.
 */
function ink(context: Sheet): Box[] {
  return context.boxes.filter((box) => box.h <= 3 && box.w <= 24)
}

/** Every face, at every size: the hour must not land on a title. */
describe('the hour in the menus', () => {
  const CASES = FONT_STYLES.flatMap((font) => TEXT_SIZES.map((size) => ({ font, size })))
  const PIXEL = new Set(['pocket', 'pocket-bold', 'pocket-round', 'unscii'])

  it('is written on a line of its own in the journal, in every face and size', () => {
    for (const { font, size } of CASES) {
      const sheet = paint(
        (state, project) => {
          project.style = { ...project.style, font, size }
          project.time = { ...project.time, mode: 'game' }
          state.journalOpen = true
        },
        1
      )
      const where = `${font} ${size}`
      const title = sheet.lines.find((line) => line.text === 'JOURNAL')
      const hour = sheet.lines.find((line) => /^\d\d:\d\d/.test(line.text))
      if (title && hour) {
        // One whole line of the face below the title: the two cannot share a row.
        expect(hour.y - title.y, where).toBeGreaterThanOrEqual(8)
        continue
      }
      // A face drawn a pixel at a time leaves no line to read, only ink. Rows of
      // ink with a gap between them are words apart; a title and an hour that
      // share a row are one block of rows, and one block is what this looks for.
      const rows = [...new Set(ink(sheet).filter((box) => box.y < 72).map((box) => box.y))].sort(
        (a, b) => a - b
      )
      expect(rows.length, where).toBeGreaterThan(4)
      let blocks = 0
      let previous: number | undefined
      for (const row of rows) {
        if (previous === undefined || row - previous > 1) blocks += 1
        previous = row
      }
      expect(blocks, where).toBeGreaterThanOrEqual(2)
    }
  })

  it('sits under the title of the menu, in both styles', () => {
    // The faces of the system are lines this test can read; the pixel ones are
    // ink, and the journal above is where that is followed.
    for (const font of FONT_STYLES.filter((face) => !PIXEL.has(face))) {
      for (const size of TEXT_SIZES) {
        for (const style of ['sidebar', 'full'] as const) {
          const sheet = paint(
            (state, project) => {
              project.style = { ...project.style, font, size }
              project.menu = { ...project.menu, style }
              project.farm = { ...project.farm, enabled: true }
              state.pause = { index: 0 }
            },
            1
          )
          const where = `${font} ${size} ${style}`
          const title = sheet.lines.find((line) => line.text === 'MENU')
          const day = sheet.lines.find((line) => line.text.startsWith('Energy '))
          const first = sheet.lines.find((line) => line.text === 'Bag')
          expect(title, where).toBeDefined()
          expect(day, where).toBeDefined()
          expect(first, where).toBeDefined()
          expect(day!.y - title!.y, where).toBeGreaterThanOrEqual(8)
          expect(first!.y - day!.y, where).toBeGreaterThanOrEqual(8)
        }
      }
    }
  })
})

describe('the bar of the hearts', () => {
  /** A world whose map fits the frame, so all of it is inside the picture. */
  function room(): { project: Project; state: GameState } {
    const { project, state } = world()
    project.rules = { ...project.rules, health: 'hearts' }
    const place = here(project)
    place.map = resizeMap(place.map, 10, 8)
    place.characters = place.characters.filter((one) => one.kind === 'hero')
    place.portals = []
    const hero = place.characters[0]
    hero.x = 4
    hero.y = 4
    state.hero = { ...state.hero, x: 4, y: 4 }
    // The rules were changed after the state was made: full hearts now.
    state.hp = project.rules.hearts
    return { project, state }
  }

  /** Everything the bar painted red: the full hearts, pixel by pixel. */
  function hearts(sheet: Sheet): Box[] {
    return sheet.boxes.filter((box) => box.colour === PALETTE.roof)
  }

  it('holds the hearts, and no heart is drawn over the map', () => {
    const { project, state } = room()
    const options = { cols: FRAME_COLS, rows: FRAME_ROWS, scale: 1, now: 0 }
    const { canvas, sheet } = draft(sceneWidth(options), sceneHeight(options))
    drawScene(canvas.getContext(), project, state, options)

    const red = hearts(sheet)
    expect(red.length).toBeGreaterThan(0)
    const top = Math.min(...red.map((box) => box.y))
    const bottom = Math.max(...red.map((box) => box.y + box.h))
    const left = Math.min(...red.map((box) => box.x))
    const right = Math.max(...red.map((box) => box.x + box.w))
    // Three hearts of twelve pixels with four between them, from the left edge.
    expect(top).toBeGreaterThanOrEqual(0)
    expect(bottom).toBeLessThanOrEqual(HUD_BAR)
    expect(left).toBeGreaterThanOrEqual(4)
    expect(right).toBeGreaterThan(3 * 12)
    expect(right).toBeLessThanOrEqual(60)
  })

  it('is a strip of the frame, one tile tall, with the world under it', () => {
    const { project, state } = room()
    const options = { cols: FRAME_COLS, rows: FRAME_ROWS, scale: 1, now: 0 }
    const { canvas, sheet } = draft(sceneWidth(options), sceneHeight(options))
    drawScene(canvas.getContext(), project, state, options)

    const strip = sheet.boxes.find((box) => box.y === 0 && box.w === FRAME.width && box.h === HUD_BAR)
    expect(strip).toBeDefined()
    expect(strip!.h).toBe(HUD_BAR)
    // Not one picture of the world is drawn in the bar: the highest of them
    // starts at its lower edge, where the room left for the world begins.
    const highest = Math.min(...sheet.world.map((box) => box.y))
    expect(highest).toBeGreaterThanOrEqual(HUD_BAR - INSIDE)
  })

  it('is not there when the rules hide the hearts', () => {
    const { project, state } = world()
    project.rules = { ...project.rules, health: 'none' }
    expect(hudBar(project)).toBe(0)
    const options = { cols: FRAME_COLS, rows: FRAME_ROWS, scale: 1, now: 0 }
    const { canvas, sheet } = draft(sceneWidth(options), sceneHeight(options))
    drawScene(canvas.getContext(), project, state, options)
    expect(hearts(sheet).length).toBe(0)
    // The world keeps the whole frame: its top is at the top edge.
    expect(Math.min(...sheet.world.map((box) => box.y))).toBeLessThan(0)
  })
})

describe('the edge of the map', () => {
  /** A room of ten by eight with the hero in the middle and nothing else. */
  function emptyRoom(): { project: Project; state: GameState } {
    const { project, state } = world()
    const place = here(project)
    const cat = place.characters.find((one) => one.kind === 'cat')
    const spare = cat ? { ...cat, id: 'spare', name: 'Spare' } : null
    place.map = resizeMap(place.map, 10, 8)
    place.characters = place.characters.filter((one) => one.kind === 'hero')
    place.portals = []
    const hero = place.characters[0]
    hero.x = 4
    hero.y = 4
    if (spare) place.characters.push(spare)
    state.hero = { ...state.hero, x: 4, y: 4 }
    return { project, state }
  }

  /** The pictures the world drew, with the room in this state. */
  function painted(open: (project: Project) => void): Box[] {
    const { project, state } = emptyRoom()
    open(project)
    const options = { cols: FRAME_COLS, rows: FRAME_ROWS, scale: 1, now: 0 }
    const { canvas, sheet } = draft(sceneWidth(options), sceneHeight(options))
    drawScene(canvas.getContext(), project, state, options)
    return sheet.world
  }

  const spare = (project: Project): Character =>
    here(project).characters.find((one) => one.id === 'spare')!

  it('leaves a person standing past it out of the picture', () => {
    const inside = painted((project) => {
      spare(project).x = 7
      spare(project).y = 6
    })
    const outside = painted((project) => {
      // A scene shrunk after somebody was put down leaves them here: the map
      // has ten columns and eight rows, and this is another row.
      spare(project).x = 7
      spare(project).y = 8
    })
    expect(outside.length).toBe(inside.length - 1)
  })

  it('leaves a door past it out of the picture', () => {
    const door = (col: number, row: number) => (project: Project) => {
      here(project).portals.push({
        id: 'g1',
        kind: 'door',
        col,
        row,
        toCol: 0,
        toRow: 0,
        toDirection: 'down',
        transition: 'fade-black',
        sceneId: null,
        placeId: null
      })
    }
    const inside = painted(door(5, 5))
    const outside = painted(door(10, 5))
    expect(outside.length).toBe(inside.length - 1)
  })
})

describe('a person on a chair', () => {
  /** A room of ten by eight with a chair and one cat, placed by the test. */
  function roomWith(open: (project: Project) => void): Box[] {
    const { project, state } = world()
    const place = here(project)
    const cat = place.characters.find((one) => one.kind === 'cat')
    const spare = cat ? { ...cat, id: 'spare', name: 'Spare' } : null
    place.map = resizeMap(place.map, 10, 8)
    place.characters = place.characters.filter((one) => one.kind === 'hero')
    place.portals = []
    const hero = place.characters[0]
    hero.x = 6
    hero.y = 6
    state.hero = { ...state.hero, x: 6, y: 6 }
    const chair = { ...(spare as Character), id: 'seat', kind: 'chair' as const, x: 3, y: 3 }
    chair.direction = 'left'
    place.characters.push(chair)
    // The one who may sit, somewhere of its own until the test says otherwise.
    if (spare) {
      spare.x = 1
      spare.y = 7
      place.characters.push(spare)
    }
    open(project)
    const options = { cols: FRAME_COLS, rows: FRAME_ROWS, scale: 1, now: 0 }
    const { canvas, sheet } = draft(sceneWidth(options), sceneHeight(options))
    drawScene(canvas.getContext(), project, state, options)
    return sheet.world
  }

  /** The pictures of one cell: a chair and a sitter share a box, nobody else does. */
  function picturesPerCell(pictures: Box[]): Box[][] {
    const cells = new Map<string, Box[]>()
    for (const box of pictures) {
      if (box.w !== 16 || box.h !== 24) continue
      const key = `${box.x},${box.y}`
      const list = cells.get(key) ?? []
      list.push(box)
      cells.set(key, list)
    }
    return [...cells.values()]
  }

  // The chair and the sitter are two pictures of the same size on the same cell:
  // what tells them apart is the order, and that only the sitter is cut again.
  it('is drawn after the chair, and cut at the seat', () => {
    const cells = picturesPerCell(
      roomWith((project) => {
        const spare = here(project).characters.find((one) => one.id === 'spare')!
        spare.x = 3
        spare.y = 3
        spare.direction = 'up'
      })
    )
    const together = cells.filter((cell) => cell.length === 2)
    expect(together.length).toBe(1)
    // The chair first, under the cuts of the frame and of the map; then the person,
    // whose body is cut once more at the seat.
    const [chair, sitter] = together[0]
    expect(sitter.clip).toBe((chair.clip ?? 0) + 1)
  })

  it('stands beside the chair like anybody else when the cell is not the seat', () => {
    const cells = picturesPerCell(
      roomWith((project) => {
        const spare = here(project).characters.find((one) => one.id === 'spare')!
        spare.x = 4
        spare.y = 3
      })
    )
    // Nobody is cut at a seat: every picture is its own, and all of them are cut by
    // the frame and the map and by nothing else.
    expect(cells.length).toBe(cells.flat().length)
    expect(new Set(cells.flat().map((box) => box.clip)).size).toBe(1)
  })
})
