// Three rendering defects seen in the screenshots of a played game, each pinned
// by a check that failed before the fix it stands for:
//
// 1. A long message — the line of a shut door, for instance — was drawn on one
//    line inside a dark band wider than the screen, clipped at both edges, so
//    only the middle of the sentence could be read. Now it wraps onto as many
//    lines as it needs, inside a box that fits on the screen.
// 2. The rounded card with the name of a place was painted over the top edge of
//    an open dialogue panel, covering its first line. Now the card is not drawn
//    while a panel of words is open, and the two never share a pixel.
// 3. A map smaller than the frame was drawn flush against one side, with the
//    black band all on the other: the camera walked with the hero even when the
//    whole map already fit in the window. Now it stays at the edge of the map
//    and the frame centres it, in both axes.
//
// There is no canvas in this environment, so every rectangle and every line of
// text is recorded, and the checks ask what the player would see.

import { describe, expect, it } from 'vitest'

import { type Project, type Style } from '../src/shared/doc'
import { camera, createState, tell, type GameState } from '../src/shared/game'
import {
  FRAME_COLS,
  FRAME_ROWS,
  HUD_BAR,
  drawScene,
  sceneHeight,
  sceneWidth
} from '../src/shared/render'
import { createProjectOfSize } from '../src/shared/starter-world'
import { PALETTE } from '../src/shared/palette'

const TILE = 16
const FRAME = { width: FRAME_COLS * TILE, height: FRAME_ROWS * TILE }

/** How wide this environment says a line is: one rule for the drawing and the test. */
const widthOf = (text: string): number => text.length * 7

interface Box {
  x: number
  y: number
  w: number
  h: number
  /** The ink it was painted with: the band of a message is found by its colour. */
  colour?: string
  /** How many cuts were in force: one is the frame, two is the map. */
  clip?: number
}

interface Line {
  text: string
  x: number
  y: number
  align: string
  /** The width the drawing allowed itself, when it named one. */
  max?: number
  colour?: string
}

interface Sheet {
  boxes: Box[]
  images: Box[]
  lines: Line[]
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
 * because the scene is drawn at a zoom and through the camera; what is drawn
 * inside a clip is kept apart, because the world runs on past the edges of the
 * frame and the canvas cuts it.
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
  let path: Box | null = null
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
    beginPath: () => {
      path = null
    },
    // A rounded box and a plain one both end in a fill: the path is remembered
    // so the box can be measured, wherever it was drawn from.
    roundRect: (x: number, y: number, w: number, h: number) => {
      path = at(x, y, w, h)
    },
    rect: (x: number, y: number, w: number, h: number) => {
      path = at(x, y, w, h)
    },
    clip: () => {
      clipped += 1
      path = null
    },
    fill: () => {
      if (path && !clipped) sheet.boxes.push({ ...path, colour: String(target.fillStyle) })
      path = null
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
        max,
        colour: String(target.fillStyle)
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
      if (clipped) sheet.world.push({ ...at(x, y, w, h), clip: clipped })
      else sheet.images.push(at(x, y, w, h))
    },
    getImageData: (_x: number, _y: number, w: number, h: number) => ({
      width: Math.max(1, Math.round(w)),
      height: Math.max(1, Math.round(h)),
      data: new Uint8ClampedArray(Math.max(1, Math.round(w * h * 4)))
    }),
    putImageData: () => undefined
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

/**
 * A world of the size the test asks for, with a face this test can read back as
 * lines. The frame it is drawn in is always the frame of the game. A font of
 * null keeps the one a game starts with, which is drawn pixel by pixel.
 */
function world(
  cols: number,
  rows: number,
  font: Style['font'] | null = 'system'
): { project: Project; state: GameState } {
  const project = createProjectOfSize({ name: 'A room', cols, rows, menu: false })
  if (font !== null) project.style = { ...project.style, font }
  return { project, state: createState(project) }
}

/** The scene of one screen, drawn at one zoom, with everything it painted. */
function paint(
  open: (state: GameState, project: Project) => void,
  cols = FRAME_COLS,
  rows = FRAME_ROWS,
  font: Style['font'] | null = 'system'
): Sheet {
  const { project, state } = world(cols, rows, font)
  open(state, project)
  const options = { cols: FRAME_COLS, rows: FRAME_ROWS, scale: 1, now: 0 }
  const { canvas, sheet } = draft(sceneWidth(options), sceneHeight(options))
  drawScene(canvas.getContext(), project, state, options)
  return sheet
}

/** The dark band a message is written in, found by the ink it is painted with. */
const BAND = 'rgba(12, 14, 19, 0.9)'

function bands(sheet: Sheet): Box[] {
  return sheet.boxes.filter((box) => box.colour === BAND)
}

/** How wide a line really is on the screen: a max width condenses, never cuts. */
function writtenWidth(line: Line): number {
  return Math.min(widthOf(line.text), line.max ?? widthOf(line.text))
}

describe('a long message', () => {
  // The line of a shut door, the one the screenshot showed clipped at both edges.
  const DOOR = 'Chiusa, nessuno in casa... manco fosse una Traditio!'

  it('wraps onto as many lines as it needs, inside the screen', () => {
    const sheet = paint((state) => tell(state, DOOR))

    // One band, and all of it on the screen, not a strip running off both edges.
    const band = bands(sheet)
    expect(band.length).toBe(1)
    const box = band[0]
    expect(box.x).toBeGreaterThanOrEqual(0)
    expect(box.y).toBeGreaterThanOrEqual(0)
    expect(box.x + box.w).toBeLessThanOrEqual(FRAME.width)
    expect(box.y + box.h).toBeLessThanOrEqual(FRAME.height)

    // The words of the message, on the lines they were written on.
    const written = sheet.lines.filter((line) => line.text && DOOR.includes(line.text))
    expect(written.length).toBeGreaterThan(1)
    // Nothing is lost: the lines together are the whole sentence.
    expect(written.map((line) => line.text).join(' ')).toBe(DOOR)
    for (const line of written) {
      // No line is clipped at either edge, and all of them sit inside the band.
      expect(line.x).toBeGreaterThanOrEqual(0)
      expect(line.x + writtenWidth(line)).toBeLessThanOrEqual(FRAME.width)
      expect(line.y).toBeGreaterThanOrEqual(box.y)
      expect(line.y).toBeLessThanOrEqual(box.y + box.h)
    }
  })

  it('keeps the band on the screen however long the message is', () => {
    const long = DOOR.repeat(20)
    const sheet = paint((state) => tell(state, long))

    const band = bands(sheet)
    expect(band.length).toBe(1)
    const box = band[0]
    expect(box.x).toBeGreaterThanOrEqual(0)
    expect(box.y).toBeGreaterThanOrEqual(0)
    expect(box.x + box.w).toBeLessThanOrEqual(FRAME.width)
    expect(box.y + box.h).toBeLessThanOrEqual(FRAME.height)
    for (const line of sheet.lines) {
      if (!line.text) continue
      expect(line.x).toBeGreaterThanOrEqual(0)
      expect(line.x + writtenWidth(line)).toBeLessThanOrEqual(FRAME.width)
      expect(line.y).toBeLessThanOrEqual(FRAME.height)
    }
  })

  it('wraps in the thin pixel face a game starts with, too', () => {
    // The pocket face is drawn pixel by pixel, so it leaves ink instead of
    // lines to read: what this check reads is the band and the ink inside it.
    const sheet = paint((state) => tell(state, DOOR), FRAME_COLS, FRAME_ROWS, null)

    const band = bands(sheet)
    expect(band.length).toBe(1)
    const box = band[0]
    expect(box.x).toBeGreaterThanOrEqual(0)
    expect(box.y).toBeGreaterThanOrEqual(0)
    expect(box.x + box.w).toBeLessThanOrEqual(FRAME.width)
    expect(box.y + box.h).toBeLessThanOrEqual(FRAME.height)

    // The words are ink now, and all of it inside the band, on more than one
    // row: the message wrapped instead of running off the edges.
    const ink = sheet.boxes.filter(
      (pixel) =>
        pixel.colour === PALETTE.cream && pixel.y >= box.y && pixel.y + pixel.h <= box.y + box.h
    )
    expect(ink.length).toBeGreaterThan(0)
    const rows = new Set(ink.map((pixel) => pixel.y))
    expect(rows.size).toBeGreaterThan(8)
    for (const pixel of ink) {
      expect(pixel.x).toBeGreaterThanOrEqual(box.x)
      expect(pixel.x + pixel.w).toBeLessThanOrEqual(box.x + box.w)
    }
  })
})

describe('the name of a place and a panel of words', () => {
  const LONG = 'The road out of the village is long. '.repeat(12)

  it('is not painted over an open dialogue panel', () => {
    const sheet = paint((state) => {
      state.zoneCard = { text: 'La piazza', left: 2 }
      state.dialogue = { speaker: 'Farmer', kind: 'farmer', lines: [LONG], index: 0, page: 0 }
    })
    // The panel is open and reads.
    expect(sheet.lines.some((line) => line.text.includes('The road'))).toBe(true)
    // The name of the place is not drawn over it.
    expect(sheet.lines.some((line) => line.text.includes('La piazza'))).toBe(false)
  })

  it('is not painted over an open question either', () => {
    const sheet = paint((state) => {
      state.zoneCard = { text: 'La piazza', left: 2 }
      state.ask = { text: 'Get on the horse?', mountId: 'm1', yes: true }
    })
    expect(sheet.lines.some((line) => line.text.includes('Get on the horse?'))).toBe(true)
    expect(sheet.lines.some((line) => line.text.includes('La piazza'))).toBe(false)
  })

  it('is drawn when no panel is open', () => {
    const sheet = paint((state) => {
      state.zoneCard = { text: 'La piazza', left: 2 }
    })
    expect(sheet.lines.some((line) => line.text.includes('La piazza'))).toBe(true)
  })
})

describe('a map smaller than the frame', () => {
  it('keeps the camera at the edge of the map, in both axes', () => {
    const { project, state } = world(10, 8)
    // Wherever the hero stands, a map that fits in the window does not scroll.
    state.hero = { ...state.hero, x: 1, y: 1 }
    expect(camera(state, project, FRAME_COLS, FRAME_ROWS - 1)).toEqual({
      x: 0,
      y: 0,
      cols: 10,
      rows: 8
    })
    state.hero = { ...state.hero, x: 8.5, y: 6.5 }
    expect(camera(state, project, FRAME_COLS, FRAME_ROWS - 1)).toEqual({
      x: 0,
      y: 0,
      cols: 10,
      rows: 8
    })
  })

  it('is centred, with the black split evenly on every side', () => {
    const sheet = paint((state, project) => {
      project.rules = { ...project.rules, health: 'hearts' }
      // The hero in the top-left corner: the camera used to follow them and
      // push the room against the opposite edges, part of it not even drawn.
      state.hero = { ...state.hero, x: 0.5, y: 0.5 }
    }, 10, 8)

    // The ground is one 16-by-16 picture per cell: eighty cells, all drawn.
    const tiles = sheet.world.filter((box) => box.w === TILE && box.h === TILE)
    expect(tiles.length).toBe(10 * 8)
    const left = Math.min(...tiles.map((box) => box.x))
    const right = Math.max(...tiles.map((box) => box.x + box.w))
    const top = Math.min(...tiles.map((box) => box.y))
    const bottom = Math.max(...tiles.map((box) => box.y + box.h))
    expect(right - left).toBe(10 * TILE)
    expect(bottom - top).toBe(8 * TILE)
    // The black around the map is even: as much on the left as on the right,
    // and as much above (under the bar of the hearts) as below.
    expect(Math.abs(left - (FRAME.width - right))).toBeLessThanOrEqual(1)
    expect(Math.abs(top - HUD_BAR - (FRAME.height - bottom))).toBeLessThanOrEqual(1)
  })
})
