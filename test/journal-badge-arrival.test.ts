// The book, the star and the arrival: the three things a game of passages asks
// of the engine.
//
// A page of the journal is a gate, a title and a list of beats; it is listed
// only while its gate holds, read a page at a time inside the free area of the
// frame, and remembered by id so the badge of the bar knows what is new. A place
// writes the state of the world on arrival, with the same effects an answer
// uses, and the checks see it there.
//
// There is no canvas in this environment, so the drawings record every rectangle
// and every line of text, and the questions are the ones a player would ask: is
// the page under the bar, does the text ever reach the footer, and does the star
// sit at the right end of the strip?

import { describe, expect, it } from 'vitest'

import {
  DEFAULT_JOURNAL,
  DEFAULT_RULES,
  type Condition,
  type JournalPage,
  type Place,
  type Project,
  createPlace,
  checkProject,
  forEachEnterEffect,
  forEachGate,
  normalizeProject,
  removeFlag
} from '../src/shared/doc'
import {
  applySave,
  captureSave,
  type SaveData
} from '../src/shared/save'
import {
  createState,
  journalEntries,
  journalHasNews,
  journalKey,
  openJournal,
  closeJournal,
  startTrip,
  startWorld,
  unreadJournal,
  advance,
  checkCondition,
  type GameState
} from '../src/shared/game'
import {
  FRAME_COLS,
  FRAME_ROWS,
  HUD_BAR,
  drawScene,
  freeArea,
  hudBar,
  sceneHeight,
  sceneWidth
} from '../src/shared/render'
import { PALETTE } from '../src/shared/palette'
import { createProjectOfSize } from '../src/shared/starter-world'

const TILE = 16
const STILL = { up: false, down: false, left: false, right: false }

/** How wide this environment says a line is: one rule for drawing and tests. */
const widthOf = (text: string): number => text.length * 7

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
  max?: number
}

interface Sheet {
  boxes: Box[]
  lines: Line[]
}

/**
 * A canvas that paints nothing and remembers everything: the panels, the pixels
 * of the bar and every line of text, with the transform they were drawn under.
 */
function draft(width = 0, height = 0): { canvas: { width: number; height: number; getContext: () => CanvasRenderingContext2D }; sheet: Sheet } {
  const sheet: Sheet = { boxes: [], lines: [] }
  const target: Record<string, unknown> = {}
  const canvas = { width, height, getContext: () => ctx }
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
    drawImage: () => undefined,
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

function installCanvas(): void {
  ;(globalThis as unknown as { document: unknown }).document = {
    createElement: () => draft().canvas
  }
}

installCanvas()

/** One frame of the game, in the world's own pixels. */
function frame(project: Project, state: GameState, rows = FRAME_ROWS): Sheet {
  const options = { cols: FRAME_COLS, rows, scale: 1, now: 0 }
  const { canvas, sheet } = draft(sceneWidth(options), sceneHeight(options))
  drawScene(canvas.getContext(), project, state, options)
  return sheet
}

/** A gate that asks one boolean flag to be true. */
function flagGate(flagId: string): Condition {
  return { mode: 'all', tests: [{ kind: 'flag', flagId, op: 'is', value: true }] }
}

/** The empty gate: always open. */
const ALWAYS: Condition = { mode: 'all', tests: [] }

function beat(who: string, text: string): { who: string; text: string } {
  return { who, text }
}

/**
 * A world with two flags, one hero and a journal of pages, read through the
 * file reader so the gates are the ones a game file would really carry.
 */
function book(pages: JournalPage[], options: { badge?: boolean; enabled?: boolean } = {}): Project {
  return normalizeProject({
    name: 'The book',
    map: { cols: 24, rows: 20, ground: new Array(480).fill(0) },
    characters: [{ id: 'hero', kind: 'hero', x: 2, y: 2, lines: [] }],
    flags: [
      { id: 'trama.atto1', name: 'Atto 1', kind: 'on', start: false },
      { id: 'trama.atto2', name: 'Atto 2', kind: 'on', start: false }
    ],
    journal: {
      enabled: options.enabled !== false,
      badge: options.badge !== false,
      pages
    }
  })
}

/** A page whose beats are short enough to be one drawn line each. */
function shortPage(id: string, title: string, when: Condition, count = 3): JournalPage {
  return {
    id,
    title,
    when,
    lines: Array.from({ length: count }, (_, index) => beat('Grisbino', `${id}-beat-${index + 1}`))
  }
}

/** A page long enough to be read a page at a time. */
function longPage(count = 40): JournalPage {
  return {
    id: 'long',
    title: 'The long passage',
    when: ALWAYS,
    lines: Array.from({ length: count }, (_, index) =>
      beat(index % 2 ? 'Alex' : 'Grisbino', `Line-${index + 1} of the passage, read aloud.`)
    )
  }
}

/** Every drawn line that belongs to the page and not to the chrome of the screen. */
function bodyLines(sheet: Sheet): Line[] {
  return sheet.lines.filter(
    (line) =>
      !/^JOURNAL$/.test(line.text) &&
      !/^\d+\/\d+$/.test(line.text) &&
      line.text !== 'Esc: back · J: close' &&
      line.text !== 'J: close' &&
      line.text !== 'Enter: read'
  )
}

describe('the pages of the journal', () => {
  it('lists a page only while its gate holds, in the order the book wrote it', () => {
    const project = book([
      shortPage('open', 'The open page', flagGate('trama.atto1')),
      shortPage('shut', 'The shut page', flagGate('trama.atto2')),
      shortPage('always', 'The always page', ALWAYS)
    ])
    const state = createState(project)
    expect(journalEntries(state, project).map((entry) => entry.id)).toEqual(['always'])
    state.flags['trama.atto1'] = true
    expect(journalEntries(state, project).map((entry) => entry.id)).toEqual(['open', 'always'])
    state.flags['trama.atto2'] = true
    expect(journalEntries(state, project).map((entry) => entry.id)).toEqual([
      'open',
      'shut',
      'always'
    ])
    // The gate is read with the same question every door asks.
    expect(checkCondition(state, project.journal.pages[0].when)).toBe(true)
  })

  it('keeps a page of the book apart from the errands of the journal', () => {
    const project = book([shortPage('p1', 'The book', ALWAYS)])
    const state = createState(project)
    project.quests.push({
      id: 'q1',
      name: 'An errand',
      kind: 'talk',
      giverId: '',
      targetId: '',
      itemId: null,
      count: 1,
      placeId: null,
      col: 0,
      row: 0,
      offer: ['Go.'],
      remind: ['Still?'],
      done: ['Done.'],
      reward: null,
      chainId: null
    })
    state.quests.q1 = 'active'
    const entries = journalEntries(state, project)
    expect(entries.map((entry) => entry.kind)).toEqual(['quest', 'page'])
    expect(entries.map((entry) => entry.title)).toEqual(['An errand', 'The book'])
  })

  it('drops a page with no title, no line, or a test the world does not have', () => {
    const project = book([])
    const read = normalizeProject({
      name: 'The book',
      map: { cols: 10, rows: 9, ground: new Array(90).fill(0) },
      characters: [{ id: 'hero', kind: 'hero', x: 2, y: 2, lines: [] }],
      journal: {
        enabled: true,
        badge: true,
        pages: [
          { id: 'a', title: '', when: ALWAYS, lines: [beat('Grisbino', 'No title.')] },
          { id: 'b', title: 'No lines', when: ALWAYS, lines: [] },
          {
            id: 'c',
            title: 'A gate of a stranger',
            when: flagGate('flag-nobody-wrote'),
            lines: [beat('Grisbino', 'Still readable.')]
          },
          {
            id: 'd',
            title: 'A gate of the world',
            when: flagGate('trama.atto1'),
            lines: [beat('Grisbino', 'This one stays.')]
          }
        ]
      },
      flags: [{ id: 'trama.atto1', name: 'Atto 1', kind: 'on', start: false }]
    })
    expect(read.journal.pages.map((page) => page.id)).toEqual(['c', 'd'])
    // The gate naming a stranger was dropped, not kept as a promise nobody keeps.
    expect(read.journal.pages[0].when.tests).toEqual([])
    expect(read.journal.pages[1].when.tests).toHaveLength(1)
    expect(project.journal.pages).toEqual([])
  })

  it('reads a page a page at a time, and no line of it ever reaches the footer', () => {
    const project = book([longPage(40)])
    project.style = { ...project.style, font: 'system' }
    // The strip is there, so the ceiling is a real one: text must start under it.
    project.rules = { ...project.rules, health: 'hearts' }
    const state = createState(project)
    state.hp = project.rules.hearts
    openJournal(state, project)
    journalKey(state, project, 'Enter')
    expect(state.journalPage).toBe(0)

    const tall = frame(project, state)
    const free = freeArea(project, FRAME_COLS * TILE, FRAME_ROWS * TILE, 8)
    const footer = tall.lines.find((line) => line.text === 'Esc: back · J: close')
    expect(footer).toBeDefined()
    for (const line of bodyLines(tall)) {
      expect(line.y).toBeGreaterThanOrEqual(free.top)
      expect(line.y).toBeLessThan(footer!.y)
    }
    // The first page of forty beats is not the whole passage.
    expect(tall.lines.some((line) => line.text.includes('Line-40'))).toBe(false)
    // A shorter frame holds fewer rows of the same page, and still starts under
    // the strip and stops above the footer.
    const short = frame(project, state, 10)
    const shortFree = freeArea(project, FRAME_COLS * TILE, 10 * TILE, 8)
    const shortFooter = short.lines.find((line) => line.text === 'Esc: back · J: close')
    expect(shortFooter).toBeDefined()
    for (const line of bodyLines(short)) {
      expect(line.y).toBeGreaterThanOrEqual(shortFree.top)
      expect(line.y).toBeLessThan(shortFooter!.y)
    }
    expect(bodyLines(short).length).toBeLessThan(bodyLines(tall).length)
  })

  it('reads page by page, and a page number nobody could ask for lands inside the run', () => {
    const project = book([longPage(40)])
    project.style = { ...project.style, font: 'system' }
    const state = createState(project)
    openJournal(state, project)
    journalKey(state, project, 'Enter')
    const first = frame(project, state)
    const firstBody = bodyLines(first).map((line) => line.text).join(' ')
    expect(firstBody).toContain('Line-1')
    expect(firstBody).not.toContain('Line-40')

    journalKey(state, project, 'ArrowDown')
    expect(state.journalPage).toBe(1)
    const second = frame(project, state)
    const secondBody = bodyLines(second).map((line) => line.text).join(' ')
    expect(secondBody).not.toBe(firstBody)
    // The counter is the page of the screen and not of the state: 2 of many.
    expect(second.lines.some((line) => /^2\/\d+$/.test(line.text))).toBe(true)

    // A page number past the end is brought back to the last page, not a blank.
    state.journalPage = 999
    const last = frame(project, state)
    expect(state.journalPage).toBeGreaterThan(0)
    expect(state.journalPage).toBeLessThan(999)
    expect(bodyLines(last).length).toBeGreaterThan(0)

    // Back to the list without closing the book, then closed with J.
    state.journalPage = 1
    journalKey(state, project, 'Escape')
    expect(state.journalPage).toBe(-1)
    expect(state.journalOpen).toBe(true)
    journalKey(state, project, 'KeyJ')
    expect(state.journalOpen).toBe(false)
  })

  it('keeps Enter closing the journal on an errand, as it always did', () => {
    const project = book([shortPage('p1', 'The book', ALWAYS)])
    project.quests.push({
      id: 'q1',
      name: 'An errand',
      kind: 'talk',
      giverId: '',
      targetId: '',
      itemId: null,
      count: 1,
      placeId: null,
      col: 0,
      row: 0,
      offer: ['Go.'],
      remind: ['Still?'],
      done: ['Done.'],
      reward: null,
      chainId: null
    })
    const state = createState(project)
    state.quests.q1 = 'active'
    openJournal(state, project)
    journalKey(state, project, 'Enter')
    expect(state.journalOpen).toBe(false)
    expect(state.journalPage).toBe(-1)
  })
})

describe('the badge of the journal', () => {
  it('draws a book and a star at the right of the strip while an entry is unread', () => {
    const project = book([shortPage('p1', 'The book', ALWAYS)])
    // No hearts at all: the strip exists because the badge does.
    project.rules = { ...DEFAULT_RULES, health: 'none' }
    const state = createState(project)
    expect(hudBar(project)).toBe(HUD_BAR)
    const sheet = frame(project, state)
    const gold = sheet.boxes.filter((box) => box.colour === PALETTE.gold && box.y < HUD_BAR)
    // The plus of the star: its arms and its middle, all in the strip.
    expect(gold.length).toBeGreaterThan(4)
    for (const box of gold) {
      expect(box.x).toBeGreaterThan(sceneWidth({ cols: FRAME_COLS, rows: FRAME_ROWS, scale: 1, now: 0 }) / 2)
      expect(box.y + box.h).toBeLessThanOrEqual(HUD_BAR)
      expect(box.w).toBeLessThanOrEqual(1)
      expect(box.h).toBeLessThanOrEqual(1)
    }
    expect(journalHasNews(state, project)).toBe(true)
    expect(unreadJournal(state, project).map((entry) => entry.id)).toEqual(['p1'])
  })

  it('goes away when the journal is opened, and never comes back for the same entry', () => {
    const project = book([shortPage('p1', 'The book', ALWAYS)])
    const state = createState(project)
    expect(frame(project, state).boxes.some((box) => box.colour === PALETTE.gold && box.y < HUD_BAR)).toBe(true)
    openJournal(state, project)
    // Opening the book is reading it: the entry is marked at once, and the star
    // is gone from the frame the moment the journal closes again.
    expect(state.journalRead).toEqual(['p1'])
    expect(journalHasNews(state, project)).toBe(false)
    closeJournal(state)
    expect(frame(project, state).boxes.some((box) => box.colour === PALETTE.gold && box.y < HUD_BAR)).toBe(false)
  })

  it('comes back for a page a later gate opens, and only then', () => {
    const project = book([
      shortPage('p1', 'The first', flagGate('trama.atto1')),
      shortPage('p2', 'The second', flagGate('trama.atto2'))
    ])
    const state = createState(project)
    state.flags['trama.atto1'] = true
    openJournal(state, project)
    closeJournal(state)
    expect(journalHasNews(state, project)).toBe(false)
    state.flags['trama.atto2'] = true
    expect(journalHasNews(state, project)).toBe(true)
    expect(unreadJournal(state, project).map((entry) => entry.id)).toEqual(['p2'])
  })

  it('opens on the first entry nobody has read, which is where the star was', () => {
    const project = book([
      shortPage('p1', 'The first', flagGate('trama.atto1')),
      shortPage('p2', 'The second', flagGate('trama.atto2'))
    ])
    const state = createState(project)
    state.flags['trama.atto1'] = true
    openJournal(state, project)
    closeJournal(state)
    expect(state.journalIndex).toBe(0)
    // The second page opens its gate later: the star is back, and opening the
    // journal lands on that page and not on the top of the book.
    state.flags['trama.atto2'] = true
    openJournal(state, project)
    expect(state.journalIndex).toBe(1)
    expect(journalEntries(state, project)[state.journalIndex].id).toBe('p2')
  })

  it('is never drawn without the permission of the author', () => {
    const project = book([shortPage('p1', 'The book', ALWAYS)], { badge: false })
    project.rules = { ...DEFAULT_RULES, health: 'none' }
    const state = createState(project)
    expect(hudBar(project)).toBe(0)
    expect(journalHasNews(state, project)).toBe(false)
    expect(frame(project, state).boxes.some((box) => box.colour === PALETTE.gold)).toBe(false)
  })
})

describe('the read entries of the journal', () => {
  it('round-trips through the save', () => {
    const project = book([shortPage('p1', 'The book', ALWAYS)])
    const state = createState(project)
    openJournal(state, project)
    closeJournal(state)
    const saved = captureSave(state)
    expect(saved.journalRead).toEqual(['p1'])

    const reloaded = createState(project)
    expect(applySave(reloaded, project, saved)).toBe(true)
    expect(reloaded.journalRead).toEqual(['p1'])
    expect(journalHasNews(reloaded, project)).toBe(false)

    // A save written before the journal had a memory reads as a book nobody has
    // opened, which is what the badge means.
    const older: SaveData = { ...saved }
    delete older.journalRead
    const before = createState(project)
    applySave(before, project, older)
    expect(before.journalRead).toEqual([])
    expect(journalHasNews(before, project)).toBe(true)
  })

  it('does not turn a read entry into an unread one when the journal opens again', () => {
    const project = book([shortPage('p1', 'The book', ALWAYS)])
    const state = createState(project)
    openJournal(state, project)
    closeJournal(state)
    openJournal(state, project)
    expect(state.journalRead).toEqual(['p1'])
  })
})

describe('a place that writes on arrival', () => {
  function arrivalProject(): Project {
    const project = createProjectOfSize({ name: 'The door', cols: 10, rows: 9, menu: false })
    project.rules = { ...project.rules, health: 'none' }
    project.flags.push(
      { id: 'trama.atto1', name: 'Atto 1', kind: 'on', start: false, chainId: null },
      { id: 'trama.visite', name: 'Visits', kind: 'number', start: 0, chainId: null }
    )
    const hall: Place = {
      ...createPlace('The hall', 8, 8),
      id: 'p2',
      onEnter: [
        { kind: 'flag', flagId: 'trama.atto1', op: 'set', value: true },
        { kind: 'flag', flagId: 'trama.visite', op: 'add', value: 1 }
      ]
    }
    project.places.push(hall)
    return project
  }

  function door(project: Project, extra: Partial<Place['portals'][number]> = {}): Place['portals'][number] {
    const portal = {
      id: 'g1',
      kind: 'door' as const,
      col: 2,
      row: 2,
      toCol: 1,
      toRow: 1,
      toDirection: 'down' as const,
      transition: 'none' as const,
      sceneId: null,
      placeId: 'p2',
      ...extra
    }
    project.places[0].portals.push(portal)
    return portal
  }

  it('runs the effects on arrival, without a scene on the door', () => {
    const project = arrivalProject()
    const portal = door(project)
    const state = createState(project)
    expect(state.flags['trama.atto1']).toBe(false)
    startTrip(state, project, portal)
    expect(state.placeId).toBe('p2')
    expect(state.flags['trama.atto1']).toBe(true)
    expect(state.flags['trama.visite']).toBe(1)
    // Not a scene: the door carries nothing, and the screen is the world.
    expect(state.cutscene).toBeNull()
    expect(portal.sceneId).toBeNull()
  })

  it('runs once per entry, and not on a door that refuses', () => {
    const project = arrivalProject()
    const portal = door(project)
    const state = createState(project)
    startTrip(state, project, portal)
    startTrip(state, project, portal)
    expect(state.flags['trama.visite']).toBe(2)

    const shut = arrivalProject()
    const locked = door(shut, { kind: 'shut' })
    const stuck = createState(shut)
    startTrip(stuck, shut, locked)
    expect(stuck.placeId).toBe('p1')
    expect(stuck.flags['trama.visite']).toBe(0)
  })

  it('runs at the landing of a trip with a fade as well', () => {
    const project = arrivalProject()
    project.transition = 'fade-black'
    const portal = door(project, { transition: null })
    const state = createState(project)
    startTrip(state, project, portal)
    expect(state.flags['trama.visite']).toBe(0)
    for (let i = 0; i < 40 && state.transition; i += 1) {
      advance(state, project, STILL, 0.05)
    }
    expect(state.transition).toBeNull()
    expect(state.placeId).toBe('p2')
    expect(state.flags['trama.visite']).toBe(1)
    expect(state.flags['trama.atto1']).toBe(true)
  })

  it('is read from the file, and an effect naming a ghost is dropped', () => {
    const read = normalizeProject({
      name: 'The door',
      activePlaceId: 'p1',
      places: [
        {
          id: 'p1',
          name: 'The hall',
          map: { cols: 10, rows: 9, ground: new Array(90).fill(0) },
          characters: [{ id: 'hero', kind: 'hero', x: 2, y: 2, lines: [] }],
          onEnter: [
            { kind: 'flag', flagId: 'trama.atto1', op: 'set', value: true },
            { kind: 'flag', flagId: 'flag-nobody-wrote', op: 'set', value: true }
          ]
        }
      ],
      flags: [{ id: 'trama.atto1', name: 'Atto 1', kind: 'on', start: false }]
    })
    expect(read.places[0].onEnter).toEqual([
      { kind: 'flag', flagId: 'trama.atto1', op: 'set', value: true }
    ])
    // The place starts from nothing when the file wrote nothing at all.
    expect(normalizeProject({ name: 'Empty', map: { cols: 8, rows: 8, ground: new Array(64).fill(0) } }).places[0].onEnter).toEqual([])
  })

  it('runs when a new game begins in the place', () => {
    const project = arrivalProject()
    // The starting place writes the first morning: a game begins by arriving.
    project.places[0].onEnter = [
      { kind: 'flag', flagId: 'trama.atto1', op: 'set', value: true },
      { kind: 'flag', flagId: 'trama.visite', op: 'add', value: 1 }
    ]
    const state = createState(project)
    startWorld(state, project)
    expect(state.placeId).toBe('p1')
    expect(state.flags['trama.atto1']).toBe(true)
    expect(state.flags['trama.visite']).toBe(1)
  })

  it('leaves the saving of a new game to the first landing, and writes on a trip', () => {
    const project = arrivalProject()
    project.places[0].onEnter = [
      { kind: 'flag', flagId: 'trama.atto1', op: 'set', value: true }
    ]
    let writes = 0
    const store = {
      read: () => null,
      write: () => {
        writes += 1
      },
      clear: () => undefined
    }
    const state = createState(project, store)
    startWorld(state, project)
    // A new game has no save of its own: the maker of heroes is still finishing.
    expect(writes).toBe(0)
    // A landing writes the world it has just arrived in, effects included.
    const portal = door(project)
    startTrip(state, project, portal)
    expect(writes).toBeGreaterThan(0)
  })

  it('is visited by the checks, and a deleted flag takes it out', () => {
    const project = arrivalProject()
    project.journal = {
      ...DEFAULT_JOURNAL,
      enabled: true,
      badge: true,
      pages: [shortPage('p1', 'The book', flagGate('trama.atto1'))]
    }
    const found = checkProject(project)
    // The flag is written by the arrival and read by the page: neither promise
    // is reported as missing.
    expect(found.some((one) => one.key === 'flag-unwritten' && one.values.name === 'Atto 1')).toBe(false)
    expect(found.some((one) => one.key === 'flag-unread' && one.values.name === 'Atto 1')).toBe(false)

    // The one walk of the gates sees the page, and a flag that goes takes its
    // question out of the page and its effect out of the arrival.
    const gates: Condition[] = []
    forEachGate(project, (gate) => gates.push(gate))
    expect(gates).toContain(project.journal.pages[0].when)
    // The arrivals are one walk too, and the two effects of the place are in it.
    const arrivals: string[] = []
    forEachEnterEffect(project, (effect) => arrivals.push(effect.kind))
    expect(arrivals).toEqual(['flag', 'flag'])

    // A scene the arrival plays is used, and the checks must not call it a
    // scene nobody can reach.
    project.scenes.push({
      id: 's1',
      name: 'The arrival',
      steps: [],
      transition: null,
      kind: 'story',
      song: null,
      chainId: null
    })
    project.places[1].onEnter.push({ kind: 'scene', sceneId: 's1' })
    const after = checkProject(project)
    expect(after.some((one) => one.key === 'scene-unused' && one.values.name === 'The arrival')).toBe(false)

    // A flag that goes takes its question out of the page and its effect out of
    // the arrival.
    removeFlag(project, 'trama.atto1')
    expect(project.journal.pages[0].when.tests).toEqual([])
    expect(project.places[1].onEnter.some((effect) => effect.kind === 'flag' && effect.flagId === 'trama.atto1')).toBe(false)
  })
})
