// The "Cardteller of the Year" template: a top-down adventure with two linked
// worlds, the way Oracle of Seasons and Ages played it. The same village in
// the present and long ago, joined by glowing stones (teleport portals) that
// stand on the same cells in both worlds. What is a chest in the past is a
// rock in the present, and a golem walks only in the past.

import { t } from './i18n'
import { BEAST_SHEET_PNG } from './beast-sheet'
import { emptySong, emptyTrack, type Song } from './music'
import {
  CHAIN_COLOURS,
  DEFAULT_BAG,
  DEFAULT_JOURNAL,
  DEFAULT_MENU,
  DEFAULT_RULES,
  DEFAULT_STYLE,
  DEFAULT_TITLE,
  DEFAULT_TRANSITION,
  FORMAT,
  FORMAT_VERSION,
  TILES,
  createMap,
  isSolidAt,
  placeCharacter,
  type Character,
  type CharacterKind,
  type GameMap,
  type Project,
  type SceneStep,
  DEFAULT_FARM
} from './doc'

function indexOf(name: string): number {
  const index = TILES.findIndex((tile) => tile.name === name)
  return index < 0 ? 0 : index
}

const GRASS = indexOf('Grass')
const TALL_GRASS = indexOf('Tall grass')
const PATH = indexOf('Path')
const STONE = indexOf('Stone')
const WALL = indexOf('Wall')
const TREE = indexOf('Tree')
const FLOWERS = indexOf('Flowers')
const ROOF = indexOf('Roof')
const BUSH = indexOf('Bush')
const ROCK = indexOf('Rock')

function seeded(seed: number): () => number {
  let state = seed >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function put(map: GameMap, col: number, row: number, value: number): void {
  if (col < 0 || row < 0 || col >= map.cols || row >= map.rows) return
  map.ground[row * map.cols + col] = value
}

function fill(map: GameMap, x0: number, y0: number, x1: number, y1: number, value: number): void {
  for (let row = y0; row <= y1; row++) {
    for (let col = x0; col <= x1; col++) put(map, col, row, value)
  }
}

function ellipse(map: GameMap, cx: number, cy: number, rx: number, ry: number, value: number): void {
  for (let row = cy - ry; row <= cy + ry; row++) {
    for (let col = cx - rx; col <= cx + rx; col++) {
      const dx = (col - cx) / (rx + 0.5)
      const dy = (row - cy) / (ry + 0.5)
      if (dx * dx + dy * dy <= 1) put(map, col, row, value)
    }
  }
}

function house(map: GameMap, x: number, y: number, width: number): void {
  fill(map, x, y, x + width - 1, y + 3, ROOF)
  fill(map, x, y + 4, x + width - 1, y + 4, WALL)
  put(map, x + Math.floor(width / 2), y + 5, STONE)
}

function treeline(map: GameMap): void {
  for (let col = 0; col < map.cols; col++) {
    put(map, col, 0, TREE)
    put(map, col, map.rows - 1, TREE)
  }
  for (let row = 0; row < map.rows; row++) {
    put(map, 0, row, TREE)
    put(map, map.cols - 1, row, TREE)
  }
}

function scatter(map: GameMap, seed: number, count: number, value: number): void {
  const random = seeded(seed)
  for (let i = 0; i < count; i++) {
    const x = 1 + Math.floor(random() * (map.cols - 2))
    const y = 1 + Math.floor(random() * (map.rows - 2))
    if (map.ground[y * map.cols + x] === GRASS) put(map, x, y, value)
  }
}

// --- the two ages of the same village ---------------------------------------

export const AGE_COLS = 32
export const AGE_ROWS = 20
export const COTTAGE_COLS = 12
export const COTTAGE_ROWS = 10

/** The doorstep of the west house: the door there opens onto the cottage. */
export const COTTAGE_DOORSTEP = { col: 6, row: 9 }
/** The two glowing stones, on the same cells in both ages. */
export const STONES: Array<{ col: number; row: number }> = [
  { col: 10, row: 6 },
  { col: 24, row: 16 }
]

/** The base both ages share: the road, the east house, the well. */
function baseVillage(map: GameMap): void {
  fill(map, 1, 10, 30, 10, PATH)
  fill(map, 16, 1, 16, 10, PATH)
  house(map, 24, 4, 6)
  // The well: a ring of stone with a boulder in the middle.
  ellipse(map, 16, 16, 1, 1, STONE)
  put(map, 16, 16, ROCK)
}

function createPresentMap(): GameMap {
  const map = createMap(AGE_COLS, AGE_ROWS)
  baseVillage(map)
  house(map, 4, 4, 6)
  scatter(map, 61, 16, FLOWERS)
  scatter(map, 62, 8, BUSH)
  treeline(map)
  return map
}

function createPastMap(): GameMap {
  const map = createMap(AGE_COLS, AGE_ROWS)
  baseVillage(map)
  // The west house is ruins in the past: trees and tall grass over it.
  fill(map, 4, 4, 9, 8, TALL_GRASS)
  put(map, 5, 5, TREE)
  put(map, 8, 7, TREE)
  put(map, 6, 9, BUSH)
  scatter(map, 63, 6, FLOWERS)
  scatter(map, 64, 12, BUSH)
  scatter(map, 65, 4, ROCK)
  // A few more stones in the field, where the glowing stones stand.
  treeline(map)
  return map
}

function createCottageMap(): GameMap {
  const map = createMap(COTTAGE_COLS, COTTAGE_ROWS)
  fill(map, 0, 0, COTTAGE_COLS - 1, COTTAGE_ROWS - 1, WALL)
  fill(map, 1, 1, COTTAGE_COLS - 2, COTTAGE_ROWS - 2, STONE)
  put(map, 5, COTTAGE_ROWS - 1, STONE)
  return map
}

// --- the three songs --------------------------------------------------------

/** The present: a plain walking tune in C major. */
function presentSong(): Song {
  const song = emptySong('song-present', t('The present'))
  song.bpm = 104
  const melody = song.tracks[0]
  melody.voice = 'ocarina'
  melody.volume = 12
  melody.scaleRoot = 0
  melody.scale = 'major'
  melody.patterns = [
    {
      id: 'p1',
      bars: 2,
      notes: [
        { row: 0, length: 4, pitch: 60, drum: null },
        { row: 4, length: 4, pitch: 64, drum: null },
        { row: 8, length: 4, pitch: 67, drum: null },
        { row: 12, length: 4, pitch: 72, drum: null },
        { row: 16, length: 4, pitch: 71, drum: null },
        { row: 20, length: 4, pitch: 67, drum: null },
        { row: 24, length: 4, pitch: 64, drum: null },
        { row: 28, length: 4, pitch: 60, drum: null }
      ]
    }
  ]
  const bass = song.tracks[1]
  bass.voice = 'harp'
  bass.volume = 8
  bass.patterns = [
    {
      id: 'p1',
      bars: 2,
      notes: [
        { row: 0, length: 8, pitch: 48, drum: null },
        { row: 8, length: 8, pitch: 43, drum: null },
        { row: 16, length: 8, pitch: 41, drum: null },
        { row: 24, length: 8, pitch: 43, drum: null }
      ]
    }
  ]
  song.tracks[2] = emptyTrack('silent', 0)
  const drums = song.tracks[3]
  drums.volume = 8
  drums.patterns = [
    {
      id: 'p1',
      bars: 2,
      notes: [
        { row: 0, length: 1, pitch: 60, drum: 'kick' },
        { row: 8, length: 1, pitch: 60, drum: 'snare' },
        { row: 16, length: 1, pitch: 60, drum: 'kick' },
        { row: 24, length: 1, pitch: 60, drum: 'snare' },
        ...[4, 12, 20, 28].map((row) => ({ row, length: 1, pitch: 60, drum: 'hat' as const }))
      ]
    }
  ]
  return song
}

/** The past: slower, in A minor, with a saw bass. */
function pastSong(): Song {
  const song = emptySong('song-past', t('Long ago'))
  song.bpm = 92
  const melody = song.tracks[0]
  melody.voice = 'flute'
  melody.volume = 11
  melody.scaleRoot = 9
  melody.scale = 'minor'
  melody.echo = 'little'
  melody.patterns = [
    {
      id: 'p1',
      bars: 2,
      notes: [
        { row: 0, length: 6, pitch: 69, drum: null },
        { row: 6, length: 6, pitch: 72, drum: null },
        { row: 12, length: 4, pitch: 76, drum: null },
        { row: 16, length: 8, pitch: 74, drum: null },
        { row: 24, length: 8, pitch: 69, drum: null }
      ]
    }
  ]
  const bass = song.tracks[1]
  bass.voice = 'pluck'
  bass.volume = 7
  bass.scaleRoot = 9
  bass.scale = 'minor'
  bass.patterns = [
    {
      id: 'p1',
      bars: 2,
      notes: [
        { row: 0, length: 16, pitch: 45, drum: null },
        { row: 16, length: 16, pitch: 41, drum: null }
      ]
    }
  ]
  song.tracks[2] = emptyTrack('silent', 0)
  const drums = song.tracks[3]
  drums.volume = 7
  drums.patterns = [
    {
      id: 'p1',
      bars: 2,
      notes: [
        { row: 0, length: 1, pitch: 60, drum: 'kick' },
        { row: 16, length: 1, pitch: 60, drum: 'kick' },
        { row: 8, length: 1, pitch: 60, drum: 'tom' },
        { row: 24, length: 1, pitch: 60, drum: 'tom' }
      ]
    }
  ]
  return song
}

/** The fight: fast and minor, the song the battle scene starts. */
function battleSong(): Song {
  const song = emptySong('song-battle', t('A fight in the past'))
  song.bpm = 140
  const melody = song.tracks[0]
  melody.voice = 'brass'
  melody.volume = 13
  melody.scaleRoot = 9
  melody.scale = 'minor'
  melody.patterns = [
    {
      id: 'p1',
      bars: 2,
      notes: [
        { row: 0, length: 2, pitch: 69, drum: null },
        { row: 2, length: 2, pitch: 72, drum: null },
        { row: 4, length: 2, pitch: 76, drum: null },
        { row: 6, length: 2, pitch: 74, drum: null },
        { row: 8, length: 2, pitch: 72, drum: null },
        { row: 10, length: 2, pitch: 69, drum: null },
        { row: 12, length: 4, pitch: 67, drum: null },
        { row: 16, length: 2, pitch: 69, drum: null },
        { row: 18, length: 2, pitch: 72, drum: null },
        { row: 20, length: 2, pitch: 76, drum: null },
        { row: 22, length: 2, pitch: 79, drum: null },
        { row: 24, length: 4, pitch: 76, drum: null },
        { row: 28, length: 4, pitch: 74, drum: null }
      ]
    }
  ]
  const bass = song.tracks[1]
  bass.voice = 'pluck'
  bass.volume = 8
  bass.scaleRoot = 9
  bass.scale = 'minor'
  bass.patterns = [
    {
      id: 'p1',
      bars: 2,
      notes: [
        { row: 0, length: 8, pitch: 45, drum: null },
        { row: 8, length: 8, pitch: 43, drum: null },
        { row: 16, length: 8, pitch: 41, drum: null },
        { row: 24, length: 8, pitch: 43, drum: null }
      ]
    }
  ]
  song.tracks[2] = emptyTrack('silent', 0)
  const drums = song.tracks[3]
  drums.volume = 10
  drums.patterns = [
    {
      id: 'p1',
      bars: 2,
      notes: [
        { row: 0, length: 1, pitch: 60, drum: 'kick' },
        { row: 4, length: 1, pitch: 60, drum: 'snare' },
        { row: 8, length: 1, pitch: 60, drum: 'kick' },
        { row: 12, length: 1, pitch: 60, drum: 'snare' },
        { row: 16, length: 1, pitch: 60, drum: 'kick' },
        { row: 20, length: 1, pitch: 60, drum: 'snare' },
        { row: 24, length: 1, pitch: 60, drum: 'kick' },
        { row: 28, length: 1, pitch: 60, drum: 'snare' },
        ...[2, 6, 10, 14, 18, 22, 26, 30].map((row) => ({ row, length: 1, pitch: 60, drum: 'hat' as const }))
      ]
    }
  ]
  return song
}

// --- the project ------------------------------------------------------------

/**
 * The Cardteller of the Year starting point. Person ids are written by hand and
 * unique across the whole project, because the checks read every scene at
 * once.
 */
export function createCardtellerProject(): Project {
  const project: Project = {
    format: FORMAT,
    version: FORMAT_VERSION,
    name: t('Cardteller of the Year'),
    transition: DEFAULT_TRANSITION,
    rules: {
      ...DEFAULT_RULES,
      health: 'hearts',
      hearts: 3,
      water: 'block',
      respawn: 'start',
      zoneCard: { enabled: true, seconds: 3 }
    },
    style: { ...DEFAULT_STYLE },
    places: [
      {
        id: 'p1',
        name: t('The village, now'),
        map: createPresentMap(),
        characters: [],
        zones: [{ id: 'z1', name: t('The village'), col: 1, row: 1, cols: AGE_COLS - 2, rows: AGE_ROWS - 2, ink: 0 }],
        portals: [],
        parentId: null,
        song: 'song-present'
      },
      {
        id: 'p2',
        name: t('The village, long ago'),
        map: createPastMap(),
        characters: [],
        zones: [{ id: 'z2', name: t('The village long ago'), col: 1, row: 1, cols: AGE_COLS - 2, rows: AGE_ROWS - 2, ink: 3 }],
        portals: [],
        parentId: null,
        song: 'song-past'
      },
      {
        id: 'p3',
        name: t('The cottage'),
        map: createCottageMap(),
        characters: [],
        zones: [],
        portals: [],
        parentId: 'p1',
        song: null
      }
    ],
    activePlaceId: 'p1',
    assets: [
      {
        id: 'sheet-beast',
        name: t('Beast'),
        kind: 'walker',
        png: BEAST_SHEET_PNG,
        feet: { x: 5, y: 18, w: 6, h: 6 }
      }
    ],
    pictures: [],
    scenes: [],
    items: [
      {
        id: 'i1',
        name: t('Old key'),
        icon: 'key',
        pocket: 'quest',
        effect: 'message',
        lines: [t('It has to open into something.')],
        start: 0,
        job: 'none',
        plants: null,
        days: 1,
        price: 0
      },
      {
        id: 'i2',
        name: t('Potion'),
        icon: 'potion',
        pocket: 'bag',
        effect: 'heal',
        lines: [t('You feel better.')],
        start: 2,
        job: 'none',
        plants: null,
        days: 1,
        price: 0
      }
    ],
    bag: { ...DEFAULT_BAG, capacity: 20 },
    coins: {
      enabled: true,
      currencies: [{ id: 'c1', name: t('Coin'), symbol: 'C', start: 15 }]
    },
    combat: { kind: 'turn-types', sight: { on: false, tiles: 4, fullCircle: false, wallsBlock: true }, encounters: { chance: 0, foes: [] } },
    title: { ...DEFAULT_TITLE, menu: true },
    flags: [
      {
        id: 'f1',
        name: t("The mage's trust"),
        kind: 'on',
        start: false,
        chainId: 'k1'
      }
    ],
    conversations: [],
    time: { mode: 'off', startHour: 10, daySeconds: 600, tint: false },
    farm: { ...DEFAULT_FARM },
    journal: { ...DEFAULT_JOURNAL, enabled: true },
    menu: { ...DEFAULT_MENU },
    music: {
      enabled: true,
      songs: [presentSong(), pastSong(), battleSong()],
      defaultSongId: 'song-present'
    },
    quests: [],
    chains: [{ id: 'k1', name: t('The two ages'), colour: CHAIN_COLOURS[4] }]
  }

  // The first free cell around a point, so nothing is born stacked.
  function place(placeId: string, id: string, kind: CharacterKind, col: number, row: number): Character | null {
    project.activePlaceId = placeId
    for (let radius = 0; radius < 6; radius++) {
      for (let dy = -radius; dy <= radius; dy++) {
        for (let dx = -radius; dx <= radius; dx++) {
          const x = col + dx
          const y = row + dy
          if (!isSolidAt(project, x, y)) {
            const created = placeCharacter(project, kind, x, y)
            created.id = id
            return created
          }
        }
      }
    }
    return null
  }

  // Windows hang on walls, and a wall is solid ground: exact cell, no search.
  function placeExact(placeId: string, id: string, kind: CharacterKind, col: number, row: number): Character | null {
    project.activePlaceId = placeId
    const created = placeCharacter(project, kind, col, row)
    created.id = id
    return created
  }

  // The present: the hero on the road, the mage, a farmer, a sign, and a crate
  // that only appears once the mage trusts the hero.
  place('p1', 'c-hero', 'hero', 16, 11)
  const mage = place('p1', 'c-mage', 'mage', 20, 11)
  const farmer = place('p1', 'c-farmer', 'farmer', 12, 11)
  const sign = place('p1', 'c-sign', 'sign', 17, 11)
  if (sign) {
    sign.lines = [
      t('The glowing stones shift the world between the present and the past.'),
      t('The west house opens into a cottage.')
    ]
  }
  const crate = place('p1', 'c-crate', 'crate', 26, 11)
  if (crate) {
    crate.lines = [t('The mage left this for you.')]
    crate.gives = { itemId: null, currencyId: 'c1', count: 10 }
    crate.visibleIf = { mode: 'all', tests: [{ kind: 'flag', flagId: 'f1', op: 'is', value: true }] }
  }
  placeExact('p1', 'c-window1', 'window', 5, 8)
  placeExact('p1', 'c-window2', 'window', 8, 8)

  // The past: the well is dry, the chest by the well holds the old key, and a
  // golem walks the east road.
  const well = place('p2', 'c-well', 'rock', 16, 16)
  if (well) well.lines = [t('The well is dry. Something glitters at the bottom — no, that is the chest next to it.')]
  const chest = place('p2', 'c-chest', 'chest', 18, 16)
  if (chest) chest.gives = { itemId: 'i1', currencyId: null, count: 1 }
  const golem = place('p2', 'c-golem', 'golem', 26, 8)
  if (golem) {
    golem.battleSceneId = 'battle1'
    golem.combatSheetId = 'sheet-beast'
  }

  // The cottage: furniture and two windows.
  place('p3', 'c-table', 'table', 4, 4)
  place('p3', 'c-chair', 'chair', 5, 4)
  place('p3', 'c-cabinet', 'cabinet', 2, 1)
  place('p3', 'c-tv', 'tv', 9, 1)
  placeExact('p3', 'c-hwin1', 'window', 2, 0)
  placeExact('p3', 'c-hwin2', 'window', 9, 0)
  project.activePlaceId = 'p1'

  // Two errands from two givers: the mage wants the old key from the past, the
  // farmer wants the golem in the past beaten.
  if (mage && chest) {
    project.quests.push({
      id: 'q1',
      name: t('The old key'),
      kind: 'fetch',
      giverId: mage.id,
      targetId: '',
      itemId: 'i1',
      count: 1,
      col: 0,
      row: 0,
      offer: [
        t('The chest by the well holds the old key — but only in the past.'),
        t('Step on a glowing stone, bring me the key, and I will pay you.')
      ],
      remind: [t('The glowing stones are in the north field and south east. The chest is by the well, in the past.')],
      done: [t('The old key. The past owes you one.')],
      reward: { itemId: null, currencyId: 'c1', count: 30 },
      chainId: 'k1'
    })
  }
  if (farmer && golem) {
    project.quests.push({
      id: 'q2',
      name: t('The golem of the past'),
      kind: 'fight',
      giverId: farmer.id,
      targetId: golem.id,
      itemId: null,
      count: 1,
      col: 0,
      row: 0,
      offer: [t('A golem walks the east road in the past. It should not walk there.')],
      remind: [t('The golem is in the past, on the east road. Touch it and it will fight.')],
      done: [t('The road is quiet again. Take this.')],
      reward: { itemId: 'i2', currencyId: null, count: 2 },
      chainId: 'k1'
    })
  }

  // The mage's conversation: one answer sets the flag the crate waits for.
  if (mage) {
    mage.conversationId = 't1'
    project.conversations.push({
      id: 't1',
      ownerId: mage.id,
      chainId: 'k1',
      nodes: [
        {
          id: 'n1',
          lines: [
            t('The stones in the field shift the world between the present and the past.'),
            t('The same cells, two ages. What is a house now was a field then.')
          ],
          next: null,
          choices: [
            {
              id: 'c1',
              text: t('I will walk both ages.'),
              when: { mode: 'all', tests: [] },
              effects: [
                { kind: 'give', itemId: 'i2', count: 1 },
                { kind: 'flag', flagId: 'f1', op: 'set', value: true }
              ],
              to: 'n2',
              once: true
            },
            {
              id: 'c2',
              text: t('Not yet.'),
              when: { mode: 'all', tests: [] },
              effects: [],
              to: null,
              once: false
            },
            {
              id: 'c3',
              text: t('Thank you for the potion.'),
              when: { mode: 'all', tests: [{ kind: 'flag', flagId: 'f1', op: 'is', value: true }] },
              effects: [],
              to: 'n3',
              once: false
            }
          ]
        },
        {
          id: 'n2',
          lines: [t('Step on a glowing stone and the world changes around you.')],
          choices: [],
          next: null
        },
        {
          id: 'n3',
          lines: [t('The past owes you one.')],
          choices: [],
          next: null
        }
      ]
    })
  }

  // The battle scene: the golem is the cast (and has its sprite), and the last
  // step puts the past's tune back.
  const battleSteps: SceneStep[] = [{ kind: 'say', speaker: '', lines: [t('The fight is over.')] }]
  if (golem) {
    battleSteps.push(
      { kind: 'appear', characterId: golem.id, effect: 'slide-left', duration: 0.4 },
      { kind: 'say', speaker: t('Golem'), lines: [t('...')] },
      { kind: 'disappear', characterId: golem.id, effect: 'fade', duration: 0.4 }
    )
  }
  battleSteps.push({ kind: 'music', songId: 'song-past' })
  project.scenes.push({
    id: 'battle1',
    name: t('The golem fight'),
    transition: null,
    kind: 'battle',
    song: 'song-battle',
    chainId: 'k1',
    steps: battleSteps
  })

  // The shift scenes: played when a stone is stepped on, they change the song
  // with the age.
  project.scenes.push(
    {
      id: 'shift-past',
      name: t('Into the past'),
      transition: null,
      kind: 'story',
      song: null,
      chainId: 'k1',
      steps: [
        { kind: 'fade', colour: 'black', alpha: 0.8, duration: 0.4 },
        { kind: 'fade', colour: 'black', alpha: 0, duration: 0.4 },
        { kind: 'say', speaker: '', lines: [t('The air turns cold. This is the past.')] }
      ]
    },
    {
      id: 'shift-present',
      name: t('Back to the present'),
      transition: null,
      kind: 'story',
      song: null,
      chainId: 'k1',
      steps: [
        { kind: 'fade', colour: 'black', alpha: 0.8, duration: 0.4 },
        { kind: 'fade', colour: 'black', alpha: 0, duration: 0.4 },
        { kind: 'say', speaker: '', lines: [t('The wind returns. You are back in the present.')] }
      ]
    }
  )

  // The doors and the stones. A stone lands on the same cell in the other age:
  // that is the whole trick of the two linked worlds.
  project.places[0].portals.push(
    {
      id: 'portal-cottage',
      kind: 'door',
      col: COTTAGE_DOORSTEP.col,
      row: COTTAGE_DOORSTEP.row,
      toCol: 5,
      toRow: COTTAGE_ROWS - 2,
      toDirection: 'up',
      transition: 'fade-black',
      sceneId: null,
      placeId: 'p3'
    },
    ...STONES.map((stone, i) => ({
      id: `stone-now-${i}`,
      kind: 'teleport' as const,
      col: stone.col,
      row: stone.row,
      toCol: stone.col,
      toRow: stone.row,
      toDirection: 'down' as const,
      transition: 'none' as const,
      sceneId: 'shift-past',
      placeId: 'p2'
    }))
  )
  project.places[1].portals.push(
    ...STONES.map((stone, i) => ({
      id: `stone-past-${i}`,
      kind: 'teleport' as const,
      col: stone.col,
      row: stone.row,
      toCol: stone.col,
      toRow: stone.row,
      toDirection: 'down' as const,
      transition: 'none' as const,
      sceneId: 'shift-present',
      placeId: 'p1'
    }))
  )
  project.places[2].portals.push({
    id: 'portal-out',
    kind: 'door',
    col: 5,
    row: COTTAGE_ROWS - 1,
    toCol: COTTAGE_DOORSTEP.col,
    toRow: COTTAGE_DOORSTEP.row + 1,
    toDirection: 'down',
    transition: 'fade-black',
    sceneId: null,
    placeId: 'p1'
  })

  return project
}
