// The album of the characters: a pokédex of the people of a story, opened with
// C over the game. A card appears when the hero meets somebody — by talking, by
// a scene that puts them on the screen, or by walking up to them — and fills up
// as the story unlocks the lines that were written for it.

import { describe, expect, it } from 'vitest'

import { DEFAULT_RULES, normalizeProject, type Character, type Project } from '../src/shared/doc'
import {
  DEFAULT_ENCOUNTERS,
  DEFAULT_FIGHT_DATA,
  createBattle,
  createFight,
  type Fight
} from '../src/shared/fight'
import {
  advance,
  createState,
  dossierCards,
  dossierKey,
  openDossier,
  startScene,
  talk,
  type GameState
} from '../src/shared/game'
import { drawScene } from '../src/shared/render'
import { applySave, captureSave, readSaveFile, saveFileText } from '../src/shared/save'

const still = { up: false, down: false, left: false, right: false }

const flag = (flagId: string) => ({
  mode: 'all' as const,
  tests: [{ kind: 'flag' as const, flagId, op: 'is' as const, value: true }]
})

/**
 * A yard with three people: the hero, a mage beside them with a card of her own,
 * and a farmer across the field who is nobody's card until the two are
 * introduced. A portrait is in the world for the mage, and two flags wait to
 * unlock the rest of her card.
 */
function village(): Project {
  return normalizeProject({
    name: 'The album',
    style: { font: 'system', size: 'medium', box: 'gba', text: 'cream' },
    rules: { ...DEFAULT_RULES },
    pictures: [
      {
        id: 'g1',
        name: 'Nonna, half bust',
        png: 'data:image/png;base64,iVBORw0KGgo=',
        width: 64,
        height: 64
      }
    ],
    flags: [
      { id: 'f-key', name: 'The key', kind: 'on', start: false, chainId: null },
      { id: 'f-end', name: 'The end', kind: 'on', start: false, chainId: null }
    ],
    places: [
      {
        id: 'p1',
        name: 'Yard',
        map: { cols: 12, rows: 10 },
        characters: [
          { id: 'hero', kind: 'hero', x: 4, y: 2, direction: 'down', lines: [] },
          {
            id: 'mage',
            kind: 'mage',
            x: 4,
            y: 3,
            direction: 'up',
            name: 'Nonna',
            lines: ['Buongiorno.'],
            note: 'The one who keeps the key.',
            notes: [
              { text: 'She lent the old key.', when: flag('f-key') },
              { text: 'She never came back.', when: flag('f-end') },
              { text: 'Always said.', when: { mode: 'all', tests: [] } }
            ],
            portraitPictureId: 'g1'
          },
          { id: 'farmer', kind: 'farmer', x: 9, y: 7, direction: 'down', name: 'Bruno', lines: ['Hey.'] }
        ],
        portals: []
      }
    ]
  })
}

const person = (project: Project, id: string): Character =>
  project.places[0].characters.find((one) => one.id === id) as Character

/** The hero in front of the mage, one press of the action key. */
function introduced(project: Project): GameState {
  const state = createState(project)
  state.hero.x = 4.5
  state.hero.y = 2.75
  state.hero.direction = 'down'
  expect(talk(state, project)).toBe(true)
  return state
}

const cardOf = (state: GameState, project: Project, id: string) =>
  dossierCards(state, project).find((one) => one.who.id === id)

describe('the album of the characters', () => {
  it('shows the card of somebody the hero has talked to', () => {
    const project = village()
    const state = createState(project)
    // A world that is made is not a world that has begun: the book is empty.
    expect(state.met).toEqual([])

    const met = introduced(project)
    expect(met.met).toEqual(['mage'])

    const card = cardOf(met, project, 'mage')
    expect(card?.met).toBe(true)
    expect(card?.name).toBe('Nonna')
    expect(card?.note).toBe('The one who keeps the key.')
    expect(card?.portraitPictureId).toBe('g1')
  })

  it('keeps a question mark for somebody the hero has not met', () => {
    const project = village()
    const state = introduced(project)
    const cards = dossierCards(state, project)

    const stranger = cardOf(state, project, 'farmer')
    expect(stranger?.met).toBe(false)
    expect(stranger?.name).toBe('???')
    expect(stranger?.note).toBe('')
    expect(stranger?.notes).toEqual([])
    expect(stranger?.portraitPictureId).toBeNull()

    // The people met come first, in the order they were met, and the ones still
    // to meet come after them; the hero is not in their own book.
    expect(cards.map((one) => one.who.id)).toEqual(['mage', 'farmer'])
    expect(cards.some((one) => one.who.kind === 'hero')).toBe(false)
  })

  it('leaves out the people the book is not about', () => {
    const project = village()
    // Il contadino non è un personaggio del libro: la sua riga dice di no.
    const farmer = person(project, 'farmer')
    farmer.inAlbum = false

    const state = introduced(project)
    const cards = dossierCards(state, project)
    expect(cards.map((one) => one.who.id)).toEqual(['mage'])
    // E non conta nemmeno nel totale: il libro è di uno, non di due.
    expect(cards.length).toBe(1)

    // Letto da un file: `inAlbum: false` sopravvive, e chi non lo dice resta
    // nel libro come sempre.
    const read = normalizeProject({
      ...JSON.parse(JSON.stringify(project)),
      places: [
        {
          ...JSON.parse(JSON.stringify(project.places[0])),
          characters: [
            { id: 'hero', kind: 'hero', x: 4, y: 2, direction: 'down', lines: [] },
            { id: 'farmer', kind: 'farmer', x: 9, y: 7, direction: 'down', lines: [], inAlbum: false },
            { id: 'mage', kind: 'mage', x: 5, y: 7, direction: 'down', lines: [] }
          ]
        }
      ]
    })
    expect(person(read, 'farmer').inAlbum).toBe(false)
    expect(person(read, 'mage').inAlbum).toBeUndefined()
  })

  it('gives one card to a person who stands in two places', () => {
    // Lo stesso tizio in due capitoli: due corpi, due id, una scheda sola.
    const base = village()
    const twin = JSON.parse(JSON.stringify(base.places[0])) as typeof base.places[0]
    twin.id = 'p2'
    twin.name = 'Yard, later'
    for (const who of twin.characters) {
      who.id = `later-${who.id}`
      if (who.id === 'later-mage') who.albumId = 'nonna'
      if (who.id === 'later-farmer') who.albumId = 'bruno'
    }
    const mage = person(base, 'mage')
    mage.albumId = 'nonna'
    person(base, 'farmer').albumId = 'bruno'
    const project = normalizeProject({ ...JSON.parse(JSON.stringify(base)), places: [base.places[0], twin] })

    const state = introduced(project)
    const cards = dossierCards(state, project)
    const nonna = cards.filter((one) => one.who.albumId === 'nonna')
    expect(nonna.length).toBe(1)
    expect(nonna[0]?.met).toBe(true)
    expect(nonna[0]?.name).toBe('Nonna')
    // Il primo corpo incontrato è quello che la scheda mostra.
    expect(nonna[0]?.who.id).toBe('mage')

    // E il conto non raddoppia: una Nonna, un Bruno.
    expect(cards.length).toBe(2)
  })

  it('unlocks a note only when its gate holds', () => {
    const project = village()
    const state = introduced(project)
    // One line waits for a flag, one is always there, one waits for a story
    // that has not happened: the card says the first two and holds the third.
    expect(cardOf(state, project, 'mage')?.notes).toEqual(['Always said.'])

    state.flags['f-key'] = true
    expect(cardOf(state, project, 'mage')?.notes).toEqual(['She lent the old key.', 'Always said.'])

    state.flags['f-end'] = true
    expect(cardOf(state, project, 'mage')?.notes).toEqual([
      'She lent the old key.',
      'She never came back.',
      'Always said.'
    ])
  })

  it('comes back with the game, cards in the order they were met', () => {
    const project = village()
    const state = introduced(project)
    state.flags['f-key'] = true
    const text = saveFileText(captureSave(state))

    const read = readSaveFile(text)
    expect(read?.met).toEqual(['mage'])

    const back = createState(project)
    expect(applySave(back, project, read)).toBe(true)
    expect(back.met).toEqual(['mage'])
    expect(cardOf(back, project, 'mage')?.name).toBe('Nonna')
    expect(cardOf(back, project, 'mage')?.notes).toContain('She lent the old key.')
    // A save written before there was an album is a book of nobody.
    const older = readSaveFile(text) as { met?: string[] }
    delete older.met
    const fresh = createState(project)
    applySave(fresh, project, older as never)
    expect(fresh.met).toEqual([])
  })

  it('drops a note whose gate was broken by the file reader', () => {
    const project = normalizeProject({
      name: 'A broken gate',
      places: [
        {
          id: 'p1',
          name: 'Yard',
          map: { cols: 8, rows: 8 },
          characters: [
            {
              id: 'mage',
              kind: 'mage',
              x: 2,
              y: 2,
              notes: [
                // A flag this world does not have: the gate would read as
                // always open, so the line is not there at all.
                { text: 'The lost line', when: flag('f-gone') },
                // No gate at all is not a gate.
                { text: 'No gate' },
                { text: '   ' , when: flag('f-gone') },
                // A gate that is a gate, kept.
                { text: 'The kept line', when: { mode: 'all', tests: [] } }
              ]
            }
          ],
          portals: []
        }
      ]
    })
    expect(person(project, 'mage').notes?.map((one) => one.text)).toEqual(['The kept line'])
  })

  it('keeps eight notes and a portrait that is a picture of this world', () => {
    const project = village()
    const mage = person(project, 'mage')
    mage.notes = Array.from({ length: 12 }, (_, index) => ({
      text: `Line ${index + 1}`,
      when: { mode: 'all', tests: [] }
    }))
    mage.portraitPictureId = 'g1'
    // Nine of twelve go through the file reader, eight survive.
    const written = normalizeProject({
      name: 'Eight',
      places: [
        {
          id: 'p1',
          name: 'Yard',
          map: { cols: 8, rows: 8 },
          characters: [
            {
              id: 'mage',
              kind: 'mage',
              x: 2,
              y: 2,
              portraitPictureId: 'g9',
              notes: mage.notes
            },
            {
              id: 'nurse',
              kind: 'nurse',
              x: 3,
              y: 2,
              portraitPictureId: 'g1',
              notes: mage.notes
            }
          ],
          portals: []
        }
      ],
      pictures: [
        {
          id: 'g1',
          name: 'A face',
          png: 'data:image/png;base64,iVBORw0KGgo=',
          width: 64,
          height: 64
        }
      ]
    })
    expect(person(written, 'mage').notes?.length).toBe(8)
    // A portrait that is not a picture of this world is no portrait.
    expect(person(written, 'mage').portraitPictureId).toBeNull()
    expect(person(written, 'nurse').portraitPictureId).toBe('g1')
  })

  it('cuts a note longer than two lines instead of drawing it over the box', () => {
    const project = village()
    const state = introduced(project)
    // The card is given a note nobody would write: the drawing has two lines and
    // the rest is cut, because the frame is not a scroll.
    person(project, 'mage').note = 'One\nTwo\nThree\nFour'
    state.dossierOpen = true
    state.dossierIndex = 0

    const painted = paint(state, project)
    // The card is on the screen, under the name of the person.
    expect(painted.lines.some((one) => one.text === 'Nonna')).toBe(true)
    const noteLines = painted.lines.filter((one) => /^(One|Two|Three|Four)/.test(one.text))
    expect(noteLines.map((one) => one.text)).toEqual(['One', 'Two'])
    // And nothing of the card left the frame: every mark is inside it.
    for (const line of painted.lines) {
      expect(line.x).toBeGreaterThanOrEqual(-1)
      expect(line.y).toBeGreaterThanOrEqual(-1)
      expect(line.x).toBeLessThanOrEqual(painted.width + 1)
      expect(line.y).toBeLessThanOrEqual(painted.height + 1)
    }
  })

  it('is drawn in the font of the game, and stays inside its frame', () => {
    const project = village()
    // The letters of the world, the pocket face of a handheld: a drawn face
    // paints its letters as squares, so the frame is asked of those.
    project.style = { ...project.style, font: 'pocket' }
    const state = introduced(project)
    state.flags['f-key'] = true
    // The world alone, then the world with the album over it: the screen is
    // there, and what it paints is inside the frame.
    const room = paint(state, project)
    state.dossierOpen = true
    const painted = paint(state, project)
    expect(painted.boxes.length).toBeGreaterThan(room.boxes.length + 10)
    for (const box of painted.boxes) {
      expect(box.x).toBeGreaterThanOrEqual(-1)
      expect(box.y).toBeGreaterThanOrEqual(-1)
      expect(box.x + (box.w ?? 0)).toBeLessThanOrEqual(painted.width + 1)
      expect(box.y + (box.h ?? 0)).toBeLessThanOrEqual(painted.height + 1)
    }
  })

  it('draws the question marks of a card nobody has been introduced in', () => {
    const project = village()
    const state = introduced(project)
    state.dossierOpen = true
    // The people met come first: the second card is the farmer, unmet.
    state.dossierIndex = 1
    const painted = paint(state, project)
    const words = painted.lines.map((one) => one.text)
    expect(words).toContain('???')
    expect(words).not.toContain('Bruno')
    // And the grey square of the card has a question mark of its own.
    expect(words).toContain('?')
  })

  it('is opened by its own key and closed by the same one or Escape', () => {
    const project = village()
    const state = createState(project)
    expect(openDossier(state, project)).toBe(true)
    expect(state.dossierOpen).toBe(true)
    // The four ways turn the page, and the rest is swallowed.
    expect(dossierKey(state, project, 'ArrowDown')).toBe(true)
    expect(state.dossierIndex).toBe(1)
    expect(dossierKey(state, project, 'ArrowRight')).toBe(true)
    expect(state.dossierIndex).toBe(0)
    expect(dossierKey(state, project, 'ArrowUp')).toBe(true)
    expect(state.dossierIndex).toBe(1)
    expect(state.dossierOpen).toBe(true)
    expect(dossierKey(state, project, 'Escape')).toBe(true)
    expect(state.dossierOpen).toBe(false)

    expect(openDossier(state, project)).toBe(true)
    expect(dossierKey(state, project, 'KeyC')).toBe(true)
    expect(state.dossierOpen).toBe(false)
  })

  it('waits during a scene and under a fight', () => {
    const project = normalizeProject({
      name: 'A scene',
      places: [
        {
          id: 'p1',
          name: 'Yard',
          map: { cols: 8, rows: 8 },
          characters: [{ id: 'hero', kind: 'hero', x: 2, y: 2, lines: [] }],
          portals: []
        }
      ],
      scenes: [
        {
          id: 's1',
          name: 'A pause',
          transition: null,
          steps: [{ kind: 'wait', duration: 1 }]
        }
      ]
    })
    const state = createState(project)
    expect(openDossier(state, project)).toBe(true)
    dossierKey(state, project, 'Escape')
    expect(startScene(state, project, 's1')).toBe(true)
    expect(openDossier(state, project)).toBe(false)
    state.cutscene = null
    state.fight = aFight()
    expect(openDossier(state, project)).toBe(false)
  })

  it('meets the people a scene puts on the screen', () => {
    const project = normalizeProject({
      name: 'A scene',
      places: [
        {
          id: 'p1',
          name: 'Yard',
          map: { cols: 12, rows: 10 },
          characters: [
            { id: 'hero', kind: 'hero', x: 2, y: 2, lines: [] },
            { id: 'farmer', kind: 'farmer', x: 9, y: 8, name: 'Bruno', lines: [] }
          ],
          portals: []
        }
      ],
      scenes: [
        {
          id: 's1',
          name: 'A face',
          transition: null,
          steps: [{ kind: 'appear', characterId: 'farmer', effect: 'fade', duration: 0.2 }]
        }
      ]
    })
    const state = createState(project)
    // The farmer is at the far end of the field, out of every reach, and the
    // scene is the one thing that introduces him.
    expect(startScene(state, project, 's1')).toBe(true)
    expect(state.met).toContain('farmer')
  })

  it('meets the people the hero walks up to', () => {
    const project = village()
    const state = createState(project)
    expect(state.met).toEqual([])
    // The farmer is across the field: nobody's card yet.
    state.hero.x = 9.5
    state.hero.y = 6.2
    advance(state, project, still, 0.1)
    expect(state.met).toContain('farmer')
    // Walking away keeps the card: a meeting is not a distance.
    state.hero.x = 1.5
    state.hero.y = 1.5
    advance(state, project, still, 0.1)
    expect(state.met).toContain('farmer')
  })
})

// ------------------------------- The picture ----------------------------------

interface Mark {
  text: string
  x: number
  y: number
  w?: number
  h?: number
}

interface Painted {
  width: number
  height: number
  lines: Mark[]
  boxes: Mark[]
}

/**
 * A canvas that paints nothing and remembers every line of text, in the pixels of
 * the world whatever zoom the frame was drawn at.
 */
function recorder(width: number, height: number): {
  canvas: { width: number; height: number; getContext: () => CanvasRenderingContext2D }
  lines: Mark[]
  boxes: Mark[]
} {
  const lines: Mark[] = []
  const boxes: Mark[] = []
  const target: Record<string, unknown> = {}
  let tx = 0
  let ty = 0
  let sx = 1
  let sy = 1
  const stack: Array<{ tx: number; ty: number; sx: number; sy: number }> = []
  const canvas = { width, height, getContext: () => ctx }
  Object.assign(target, {
    canvas,
    save: () => stack.push({ tx, ty, sx, sy }),
    restore: () => {
      const last = stack.pop()
      if (!last) return
      tx = last.tx
      ty = last.ty
      sx = last.sx
      sy = last.sy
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
    measureText: (text: string) => ({ width: String(text).length * 7 }),
    fillText: (text: string, x: number, y: number) => {
      lines.push({ text: String(text), x: tx + x * sx, y: ty + y * sy })
    },
    fillRect: (x: number, y: number, w: number, h: number) => {
      boxes.push({ text: '', x: tx + x * sx, y: ty + y * sy })
      boxes[boxes.length - 1].w = w * sx
      boxes[boxes.length - 1].h = h * sy
    },
    drawImage: () => undefined,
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
  return { canvas, lines, boxes }
}

/** The drawings ask for canvases of their own, and this environment has none. */
;(globalThis as unknown as { document: unknown }).document = {
  createElement: () => recorder(0, 0).canvas
}

/**
 * A picture that never finishes loading. On a machine without a browser the
 * portrait of a card is not there yet, and the card draws the person instead:
 * the fallback is the whole reason a card is never an empty square.
 */
class NoImage {
  complete = false
  naturalWidth = 0
  width = 64
  height = 64
  src = ''
  onload: (() => void) | null = null
  onerror: (() => void) | null = null
}
;(globalThis as unknown as { Image: unknown }).Image = NoImage

/** The album, painted: the lines of text it drew, and the frame it drew them in. */
function paint(state: GameState, project: Project): Painted {
  const width = 20 * 16
  const height = 18 * 16
  const { canvas, lines, boxes } = recorder(width, height)
  drawScene(canvas.getContext(), project, state, { cols: 20, rows: 18, scale: 1, now: 0 })
  return { width, height, lines, boxes }
}

/** A fight of the shape the engine holds, for the screen that may not open. */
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
    log: ['A horse blocks the road.'],
    battle
  })
}
