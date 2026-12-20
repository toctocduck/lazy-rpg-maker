// A box of words has a ceiling. The dialogue box, the question and the message
// of the world all used to grow until the text was in and then keep growing: a
// long page pushed the panel up behind the bar of the hearts, and a long enough
// one off the top of the screen. Now every box is measured against the free area
// of the frame — inside it, under the bar — and a text that does not fit is read
// a page at a time, game boy fashion, the action key turning the page.
//
// There is no canvas in this environment, so every rectangle and every line of
// text is recorded, and the checks ask what the player would see: is a long text
// paged instead of taller, does any box cross the strip of the hearts, and does
// a box stay on the screen for one line as well as for fifty?

import { describe, expect, it } from 'vitest'

import { type Project } from '../src/shared/doc'
import {
  advance,
  advanceDialogue,
  answerAsk,
  createState,
  tell,
  turnNotice,
  type GameState
} from '../src/shared/game'
import {
  FRAME_COLS,
  FRAME_ROWS,
  HUD_BAR,
  drawScene,
  freeArea,
  paginate,
  sceneHeight,
  sceneWidth
} from '../src/shared/render'
import { createStarterProject } from '../src/shared/starter-world'

const TILE = 16
const FRAME = { width: FRAME_COLS * TILE, height: FRAME_ROWS * TILE }
const INSIDE = 0.51
/** Nobody touches the cross: the hero stands still and the clocks do their work. */
const STILL = { up: false, down: false, left: false, right: false }

/** How wide this environment says a line is: one rule for the drawing and the test. */
const widthOf = (text: string): number => text.length * 7

/** The ink the whole frame is painted over with: the background, not a box. */
const BACKGROUND_INK = '#0f1116'

interface Box {
  x: number
  y: number
  w: number
  h: number
  colour?: string
}

interface Line {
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
 * A canvas that paints nothing and remembers everything. A rounded panel and a
 * plain one both end in a fill, so the path is kept until it is painted; what is
 * drawn inside a clip is the world, and it is kept apart.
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
      sheet.lines.push({ text: String(text), x: place.x, y: place.y, align: String(target.textAlign), max })
    },
    drawImage: (_image: unknown, ...rest: number[]) => {
      const size = _image as { width?: number; height?: number } | null
      const [x, y, w, h] =
        rest.length === 2
          ? [rest[0], rest[1], size?.width ?? 0, size?.height ?? 0]
          : rest.length === 4
            ? rest
            : rest.slice(4)
      if (clipped) sheet.world.push({ ...at(x, y, w, h) })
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
 * A world of the starter, showing its hearts: the bar at the top of the frame is
 * the thing every box of words has to keep away from.
 */
function world(): { project: Project; state: GameState } {
  const project = createStarterProject()
  project.style = { ...project.style, font: 'system' }
  project.rules = { ...project.rules, health: 'hearts' }
  const state = createState(project)
  state.hp = project.rules.hearts
  return { project, state }
}

/** The frame as the player sees it, with everything it painted. */
function frame(project: Project, state: GameState): Sheet {
  const options = { cols: FRAME_COLS, rows: FRAME_ROWS, scale: 1, now: 0 }
  const { canvas, sheet } = draft(sceneWidth(options), sceneHeight(options))
  drawScene(canvas.getContext(), project, state, options)
  return sheet
}

/** A world of the starter with one screen open, drawn as one frame. */
function paint(open: (state: GameState, project: Project) => void): {
  sheet: Sheet
  project: Project
  state: GameState
} {
  const { project, state } = world()
  open(state, project)
  return { sheet: frame(project, state), project, state }
}

/** Every panel painted over the world: the strips of the bar are not boxes. */
function panels(sheet: Sheet): Box[] {
  return sheet.boxes.filter(
    (box) => box.colour !== BACKGROUND_INK && box.h > HUD_BAR && box.w > 80
  )
}

/** The width a line really takes: a max width condenses, and never cuts. */
function writtenWidth(line: Line): number {
  return Math.min(widthOf(line.text), line.max ?? widthOf(line.text))
}

const ONE_LINE = 'The road out of the village is long.'
const LONG = `${ONE_LINE} `.repeat(12)
const FIFTY = Array.from({ length: 50 }, (_, index) => `Riga numero ${index + 1}`).join('\n')
const TWO_HUNDRED = Array.from({ length: 200 }, (_, index) => `Riga numero ${index + 1}`).join('\n')
/** A word no box could hold on one line, with no space to break it at. */
const ONE_WORD = 'supercalifragilisticexpialidocious'.repeat(8)

const bar = (): Box => ({ x: 0, y: 0, w: FRAME.width, h: HUD_BAR })

/**
 * True when a box is partly in the strip of the hearts and partly out of it: the
 * strip's own paint is entirely inside it, and a box of words is entirely below
 * it, so neither of those crosses.
 */
function crossesBar(box: Box): boolean {
  const strip = bar()
  const overlaps = box.x < strip.x + strip.w && box.x + box.w > strip.x &&
    box.y < strip.y + strip.h && box.y + box.h > strip.y
  const whole = box.y >= strip.y && box.y + box.h <= strip.y + strip.h
  return overlaps && !whole
}

/** The strip itself, painted as the first thing of the frame. */
function isTheBar(box: Box): boolean {
  return (
    Math.abs(box.x) < INSIDE &&
    Math.abs(box.y) < INSIDE &&
    Math.abs(box.w - FRAME.width) < INSIDE &&
    Math.abs(box.h - HUD_BAR) < INSIDE
  )
}

describe('the free area of a frame', () => {
  it('starts under the bar of the hearts, and ends inside the screen', () => {
    const { project } = world()
    const room = freeArea(project, FRAME.width, FRAME.height, 10)
    expect(room.top).toBeGreaterThanOrEqual(HUD_BAR)
    expect(room.bottom).toBeLessThanOrEqual(FRAME.height)
    expect(room.x).toBeGreaterThanOrEqual(0)
    expect(room.x + room.w).toBeLessThanOrEqual(FRAME.width)
    expect(room.h).toBeGreaterThan(0)
    // Without hearts there is no strip to keep away from: the top is the margin.
    const plain = { ...project, rules: { ...project.rules, health: 'none' as const } }
    expect(freeArea(plain, FRAME.width, FRAME.height, 10).top).toBe(10)
  })
})

describe('a page of a text', () => {
  it('holds the lines that fit and sends the rest to the next page', () => {
    const lines = Array.from({ length: 10 }, (_, index) => `${index}`)
    const first = paginate(lines, 4, 0)
    expect(first.lines).toEqual(['0', '1', '2', '3'])
    expect(first.pages).toBe(3)
    const last = paginate(lines, 4, 2)
    expect(last.lines).toEqual(['8', '9'])
    expect(last.page).toBe(2)
    // A page nobody could have asked for lands inside the run, never past it.
    expect(paginate(lines, 4, 9).page).toBe(2)
    expect(paginate(lines, 4, -3).page).toBe(0)
    // One line of room is still a page: a box never shows nothing.
    expect(paginate(lines, 0, 0).lines).toEqual(['0'])
    expect(paginate([], 4, 0).pages).toBe(1)
  })
})

describe('a long dialogue', () => {
  it('is read a page at a time instead of growing a taller box', () => {
    const { sheet, project, state } = paint((state) => {
      state.dialogue = { speaker: 'Farmer', kind: 'farmer', lines: [LONG], index: 0, page: 0 }
    })
    const pages = state.dialogue?.pages ?? 0
    expect(pages).toBeGreaterThan(1)

    const panel = panels(sheet)[0]
    expect(panel).toBeDefined()
    // The panel grew upward from its usual place and stopped inside the free
    // area: it is never taller than the room the frame gives it.
    const room = freeArea(project, FRAME.width, FRAME.height, 16)
    expect(panel.y).toBeGreaterThanOrEqual(room.top)
    expect(panel.y + panel.h).toBeLessThanOrEqual(room.bottom)
    expect(panel.h).toBeLessThanOrEqual(room.h)

    // The words of the first page, all of them inside the panel: as many as fit,
    // which is only a part of what the text has to say.
    const written = (sheet: Sheet): Line[] =>
      sheet.lines.filter((line) => line.y > panel.y + 30 && line.y <= panel.y + panel.h)
    const shown = written(sheet)
    expect(shown.length).toBeGreaterThan(0)
    expect(shown.length * pages).toBeGreaterThanOrEqual(12)
    for (const line of shown) {
      expect(line.x + writtenWidth(line)).toBeLessThanOrEqual(panel.x + panel.w)
    }
    // The next page is another helping of the same box, not a taller one.
    const second = paint((state) => {
      state.dialogue = { speaker: 'Farmer', kind: 'farmer', lines: [LONG], index: 0, page: 1 }
    })
    const other = panels(second.sheet)[0]
    expect(other.h).toBe(panel.h)
    expect(other.y).toBe(panel.y)
    // And the words on it are not the words of the page before.
    expect(written(second.sheet).map((line) => line.text)).not.toEqual(
      shown.map((line) => line.text)
    )
  })

  it('turns the page with the action key, and only then goes on', () => {
    const { project, state } = paint((state) => {
      state.dialogue = { speaker: 'Farmer', kind: 'farmer', lines: [LONG], index: 0, page: 0 }
    })
    const pages = state.dialogue?.pages ?? 0
    expect(pages).toBeGreaterThan(1)
    const first = frame(project, state).lines.map((line) => line.text)
    // The action key turns the page before it turns the line.
    advanceDialogue(state, project)
    expect(state.dialogue?.page).toBe(1)
    expect(state.dialogue?.index).toBe(0)
    const second = frame(project, state).lines.map((line) => line.text)
    expect(second).not.toEqual(first)
    // Reading the lot of them is what leaves the line, and nothing is skipped.
    while (state.dialogue && (state.dialogue.page ?? 0) < pages - 1) {
      advanceDialogue(state, project)
    }
    expect(state.dialogue?.index).toBe(0)
    expect(state.dialogue?.page).toBe(pages - 1)
    advanceDialogue(state, project)
    expect(state.dialogue).toBeNull()
  })

  it('is paged, and still under the bar, when the answers take their room', () => {
    const { sheet, state } = paint((state) => {
      state.dialogue = {
        speaker: 'Farmer',
        kind: 'farmer',
        lines: [LONG],
        index: 0,
        awaiting: true,
        choices: ['Yes, gladly', 'No, not today', 'Another time'],
        choice: 0
      }
    })
    expect(state.dialogue?.pages ?? 0).toBeGreaterThan(1)
    const boxes = panels(sheet)
    expect(boxes.length).toBeGreaterThan(1)
    // The question and the answers, one above the other, both under the bar.
    for (const box of boxes) {
      expect(box.y).toBeGreaterThanOrEqual(HUD_BAR)
      expect(box.y + box.h).toBeLessThanOrEqual(FRAME.height)
    }
    const question = boxes[0]
    const answers = boxes[1]
    expect(question.y + question.h).toBeLessThanOrEqual(answers.y)
  })
})

describe('a box of words and the top bar', () => {
  /** Every screen of words a player can have in front of them. */
  const SCREENS: { name: string; open: (state: GameState) => void }[] = [
    {
      name: 'a dialogue of twelve lines',
      open: (state) => {
        state.dialogue = { speaker: 'Farmer', kind: 'farmer', lines: [LONG], index: 0, page: 0 }
      }
    },
    {
      name: 'a dialogue of fifty lines',
      open: (state) => {
        state.dialogue = { speaker: 'Farmer', kind: 'farmer', lines: [FIFTY], index: 0, page: 0 }
      }
    },
    {
      name: 'a one-line dialogue',
      open: (state) => {
        state.dialogue = { speaker: 'Farmer', kind: 'farmer', lines: [ONE_LINE], index: 0, page: 0 }
      }
    },
    {
      name: 'a dialogue with answers',
      open: (state) => {
        state.dialogue = {
          speaker: 'Farmer',
          kind: 'farmer',
          lines: [LONG],
          index: 0,
          awaiting: true,
          choices: ['Yes, gladly', 'No, not today', 'Another time'],
          choice: 0
        }
      }
    },
    {
      name: 'a question of forty lines',
      open: (state) => {
        state.ask = { text: FIFTY, mountId: 'm1', yes: true }
      }
    },
    {
      name: 'a one-line question',
      open: (state) => {
        state.ask = { text: 'Get on the horse?', mountId: 'm1', yes: true }
      }
    },
    {
      name: 'a message of twelve lines',
      open: (state) => {
        tell(state, LONG)
      }
    },
    {
      name: 'a message of two hundred lines',
      open: (state) => {
        tell(state, TWO_HUNDRED)
      }
    }
  ]

  for (const screen of SCREENS) {
    it(`keeps ${screen.name} off the strip of the hearts`, () => {
      const { sheet } = paint(screen.open)
      const painted = sheet.boxes.filter((box) => box.colour !== BACKGROUND_INK && !isTheBar(box))
      expect(painted.length).toBeGreaterThan(0)
      for (const box of painted) {
        expect(crossesBar(box), `${box.x},${box.y} ${box.w}x${box.h} ${box.colour}`).toBe(false)
      }
      for (const line of sheet.lines) {
        // A line of words is a box of its own: it has to start under the strip.
        expect(line.y).toBeGreaterThanOrEqual(-INSIDE)
        expect(line.y).toBeGreaterThanOrEqual(HUD_BAR - INSIDE)
      }
    })
  }

  it('keeps the hearts of the bar where they were', () => {
    const { sheet } = paint(() => undefined)
    const strip = sheet.boxes.find(isTheBar)
    expect(strip).toBeDefined()
  })
})

describe('a box of words and the edge of the screen', () => {
  const CASES: { name: string; open: (state: GameState) => void }[] = [
    {
      name: 'a dialogue of one line',
      open: (state) => {
        state.dialogue = { speaker: 'Farmer', kind: 'farmer', lines: [ONE_LINE], index: 0, page: 0 }
      }
    },
    {
      name: 'a dialogue of fifty lines',
      open: (state) => {
        state.dialogue = { speaker: 'Farmer', kind: 'farmer', lines: [FIFTY], index: 0, page: 0 }
      }
    },
    {
      name: 'a dialogue of one word of three hundred letters',
      open: (state) => {
        state.dialogue = { speaker: 'Farmer', kind: 'farmer', lines: [ONE_WORD], index: 0, page: 0 }
      }
    },
    {
      name: 'a question of one line',
      open: (state) => {
        state.ask = { text: 'Get on the horse?', mountId: 'm1', yes: true }
      }
    },
    {
      name: 'a question of fifty lines',
      open: (state) => {
        state.ask = { text: FIFTY, mountId: 'm1', yes: true }
      }
    },
    {
      name: 'a question of one word of three hundred letters',
      open: (state) => {
        state.ask = { text: ONE_WORD, mountId: 'm1', yes: true }
      }
    },
    {
      name: 'a message of one line',
      open: (state) => {
        tell(state, ONE_LINE)
      }
    },
    {
      name: 'a message of fifty lines',
      open: (state) => {
        tell(state, FIFTY)
      }
    },
    {
      name: 'a message of one word of three hundred letters',
      open: (state) => {
        tell(state, ONE_WORD)
      }
    }
  ]

  for (const screen of CASES) {
    it(`keeps ${screen.name} on the screen`, () => {
      const { sheet, state } = paint(screen.open)
      for (const box of sheet.boxes) {
        if (box.colour === BACKGROUND_INK) continue
        expect(box.x).toBeGreaterThanOrEqual(-INSIDE)
        expect(box.y).toBeGreaterThanOrEqual(-INSIDE)
        expect(box.x + box.w).toBeLessThanOrEqual(FRAME.width + INSIDE)
        expect(box.y + box.h).toBeLessThanOrEqual(FRAME.height + INSIDE)
      }
      // No word is cut at the edge either: a line is condensed by its max width,
      // never run past it, and a word with no spaces is broken letter by letter.
      for (const line of sheet.lines) {
        if (!line.text) continue
        expect(line.x).toBeGreaterThanOrEqual(-INSIDE)
        expect(line.x + writtenWidth(line)).toBeLessThanOrEqual(FRAME.width + INSIDE)
      }
      if (state.dialogue) expect(state.dialogue.pages ?? 0).toBeGreaterThan(0)
      if (state.ask) expect(state.ask.pages ?? 0).toBeGreaterThan(0)
      if (state.notice) expect(state.notice.pages ?? 0).toBeGreaterThan(0)
    })
  }
})

describe('a question in more than one page', () => {
  it('answers only after the last page, and turns the page with the action key', () => {
    const { project, state } = paint((state) => {
      state.ask = { text: FIFTY, mountId: 'm1', yes: true }
    })
    const pages = state.ask?.pages ?? 0
    expect(pages).toBeGreaterThan(1)

    // The action key is the confirm that turns the page, and it is still a
    // question: nothing is answered, nothing is climbed on.
    expect(answerAsk(state, project, true)).toBe(true)
    expect(state.ask?.page).toBe(1)
    expect(state.riding).toBeNull()
    while (state.ask && (state.ask.page ?? 0) < pages - 1) answerAsk(state, project, true)
    expect(state.ask?.page).toBe(pages - 1)
    // The last page is the answer: the question goes, the world goes on.
    answerAsk(state, project, true)
    expect(state.ask).toBeNull()
  })

  it('takes a no at once, whatever page it is on', () => {
    const { project, state } = paint((state) => {
      state.ask = { text: FIFTY, mountId: 'm1', yes: true }
    })
    expect(state.ask?.pages ?? 0).toBeGreaterThan(1)
    expect(answerAsk(state, project, false)).toBe(true)
    expect(state.ask).toBeNull()
  })
})

describe('a message of two hundred lines', () => {
  it('is read a page at a time, and no page is taller than the free area', () => {
    const { project, state } = paint((state) => {
      tell(state, TWO_HUNDRED)
    })
    const notice = state.notice
    expect(notice).not.toBeNull()
    const pages = notice?.pages ?? 0
    expect(pages).toBeGreaterThan(10)

    // The first page: thirteen lines of the two hundred, in a band under the bar.
    const room = freeArea(project, FRAME.width, FRAME.height, 10)
    const band = (sheet: Sheet): Box =>
      sheet.boxes.filter((box) => box.colour === 'rgba(12, 14, 19, 0.9)')[0]
    const first = band(frame(project, state))
    expect(first.y).toBeGreaterThanOrEqual(room.top)
    expect(first.y + first.h).toBeLessThanOrEqual(room.bottom)
    const written = frame(project, state).lines.filter((line) => /^Riga numero/.test(line.text))
    expect(written.length).toBeGreaterThan(0)
    expect(written.length).toBeLessThan(200)

    // Every page of the message is on the screen, from the first to the last.
    for (let page = 0; page < pages; page += 1) {
      if (notice) notice.page = page
      const box = band(frame(project, state))
      expect(box.y).toBeGreaterThanOrEqual(room.top)
      expect(box.y + box.h).toBeLessThanOrEqual(room.bottom)
      expect(box.x).toBeGreaterThanOrEqual(room.x)
      expect(box.x + box.w).toBeLessThanOrEqual(room.x + room.w)
    }
    // The confirm key turns the page of a message too, and starts its clock over.
    if (notice) {
      notice.page = 0
      notice.left = 0.1
      expect(turnNotice(state)).toBe(true)
      expect(state.notice?.page).toBe(1)
      expect(state.notice?.left).toBeGreaterThan(0.1)
    }
  })

  it('turns its own pages when the clock runs out, and goes when they are read', () => {
    const { project, state } = paint((state) => {
      tell(state, TWO_HUNDRED)
    })
    const pages = state.notice?.pages ?? 0
    expect(pages).toBeGreaterThan(1)
    // A page stays up for as long as a short message would, and then the next
    // one takes its place: the whole text is seen, a page at a time.
    for (let i = 0; i < 25; i += 1) advance(state, project, STILL, 0.1)
    expect(state.notice).not.toBeNull()
    expect(state.notice?.page).toBe(1)
    // After the last page the message goes, exactly as a short one always did.
    for (let i = 0; i < 25 * pages; i += 1) advance(state, project, STILL, 0.1)
    expect(state.notice).toBeNull()
  })
})

describe('the thin pixel face a game starts with', () => {
  /** A world as a game starts: the starter keeps its own pocket face. */
  function pocket(): { project: Project; state: GameState } {
    const project = createStarterProject()
    project.rules = { ...project.rules, health: 'hearts' }
    const state = createState(project)
    state.hp = project.rules.hearts
    return { project, state }
  }

  it('pages a long dialogue, and not one drop of ink leaves the panel', () => {
    const { project, state } = pocket()
    state.dialogue = { speaker: 'Farmer', kind: 'farmer', lines: [FIFTY], index: 0, page: 0 }
    const sheet = frame(project, state)
    expect(state.dialogue?.pages ?? 0).toBeGreaterThan(1)
    const panel = panels(sheet)[0]
    const room = freeArea(project, FRAME.width, FRAME.height, 16)
    expect(panel.y).toBeGreaterThanOrEqual(room.top)
    expect(panel.y + panel.h).toBeLessThanOrEqual(room.bottom)
    // The letters are a pixel at a time, so they are ink: every drop of it is
    // inside the panel, on more than one row, and nothing hangs off the sides.
    const ink = sheet.boxes.filter(
      (box) =>
        box.w <= 24 && box.y > panel.y && box.y + box.h < panel.y + panel.h
    )
    expect(ink.length).toBeGreaterThan(0)
    expect(new Set(ink.map((box) => box.y)).size).toBeGreaterThan(4)
    for (const drop of ink) {
      expect(drop.x).toBeGreaterThanOrEqual(panel.x)
      expect(drop.x + drop.w).toBeLessThanOrEqual(panel.x + panel.w)
    }
  })
})
