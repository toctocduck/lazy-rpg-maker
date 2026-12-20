// The "Cozy Farm" template: a farm in the style of the quiet farming games —
// a house, a fenced field, a pond, a barn, a cat and a horse, a clock of the
// game's own with day and night, and errands about the harvest. No fighting:
// the style is the one where the days and the stamina are the challenge.

import { t } from './i18n'
import { emptySong, emptyTrack, type Song } from './music'
import {
  CHAIN_COLOURS,
  DEFAULT_BAG,
  DEFAULT_COMBAT,
  DEFAULT_JOURNAL,
  DEFAULT_MENU,
  DEFAULT_RULES,
  DEFAULT_STYLE,
  DEFAULT_TITLE,
  DEFAULT_TIME,
  DEFAULT_FARM,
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
  type Project
} from './doc'

function indexOf(name: string): number {
  const index = TILES.findIndex((tile) => tile.name === name)
  return index < 0 ? 0 : index
}

const GRASS = indexOf('Grass')
const PATH = indexOf('Path')
const SAND = indexOf('Sand')
const SOIL = indexOf('Soil')
const WATER = indexOf('Water')
const STONE = indexOf('Stone')
const WALL = indexOf('Wall')
const TREE = indexOf('Tree')
const FLOWERS = indexOf('Flowers')
const ROOF = indexOf('Roof')
const BUSH = indexOf('Bush')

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

/** A building seen from above: roof, one row of wall, and a stone doorstep. */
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

// --- the two places ---------------------------------------------------------

export const FARM_COLS = 40
export const FARM_ROWS = 25
export const HOUSE_COLS = 12
export const HOUSE_ROWS = 10

/** The doorstep of the farmhouse: the door there opens onto the interior. */
export const FARMHOUSE_DOORSTEP = { col: 8, row: 9 }
/** The tilled field, and the gap in its fence where you walk in. */
export const FIELD = { col: 20, row: 4, cols: 14, rows: 10 }
export const FIELD_GATE = { col: 27, row: FIELD.row + FIELD.rows }

function createFarmMapFull(): GameMap {
  const map = createMap(FARM_COLS, FARM_ROWS)
  scatter(map, 51, 20, FLOWERS)
  scatter(map, 52, 10, BUSH)

  // The field of turned earth. The fence around it is made of fence characters,
  // placed in the project below, so the cells under it stay plain grass.
  fill(map, FIELD.col, FIELD.row, FIELD.col + FIELD.cols - 1, FIELD.row + FIELD.rows - 1, SOIL)
  // Keep the fence ring clear of scattered flowers and bushes.
  for (let col = FIELD.col - 1; col <= FIELD.col + FIELD.cols; col++) {
    put(map, col, FIELD.row - 1, GRASS)
    put(map, col, FIELD.row + FIELD.rows, GRASS)
  }
  for (let row = FIELD.row; row <= FIELD.row + FIELD.rows - 1; row++) {
    put(map, FIELD.col - 1, row, GRASS)
    put(map, FIELD.col + FIELD.cols, row, GRASS)
  }

  // The road through the farm, west of the field, and the two buildings.
  fill(map, 1, 12, 18, 12, PATH)
  fill(map, 12, 1, 12, 12, PATH)
  house(map, 4, 4, 8)
  house(map, 31, 16, 7)

  // The pond, south west.
  ellipse(map, 9, 19, 5, 2, SAND)
  ellipse(map, 9, 19, 4, 1, WATER)

  treeline(map)
  return map
}

function createHouseMap(): GameMap {
  const map = createMap(HOUSE_COLS, HOUSE_ROWS)
  fill(map, 0, 0, HOUSE_COLS - 1, HOUSE_ROWS - 1, WALL)
  fill(map, 1, 1, HOUSE_COLS - 2, HOUSE_ROWS - 2, STONE)
  // The doorway: a hole in the bottom wall, on stone, so you can stand in it.
  put(map, 5, HOUSE_ROWS - 1, STONE)
  return map
}

// --- the song ---------------------------------------------------------------

/** A slow walking tune in C major: melody, soft bass, sparse hats. */
function farmSong(): Song {
  const song = emptySong('song-farm', t('The farm'))
  song.bpm = 96
  const melody = song.tracks[0]
  melody.voice = 'ocarina'
  melody.volume = 11
  melody.scaleRoot = 0
  melody.scale = 'major'
  melody.echo = 'little'
  melody.patterns = [
    {
      id: 'p1',
      bars: 2,
      notes: [
        { row: 0, length: 8, pitch: 60, drum: null },
        { row: 8, length: 8, pitch: 64, drum: null },
        { row: 16, length: 8, pitch: 67, drum: null },
        { row: 24, length: 8, pitch: 65, drum: null }
      ]
    }
  ]
  const bass = song.tracks[1]
  bass.voice = 'harp'
  bass.volume = 7
  bass.patterns = [
    {
      id: 'p1',
      bars: 2,
      notes: [
        { row: 0, length: 16, pitch: 48, drum: null },
        { row: 16, length: 16, pitch: 45, drum: null }
      ]
    }
  ]
  song.tracks[2] = emptyTrack('silent', 0)
  const drums = song.tracks[3]
  drums.volume = 6
  drums.patterns = [
    {
      id: 'p1',
      bars: 2,
      notes: [
        { row: 0, length: 1, pitch: 60, drum: 'kick' },
        { row: 16, length: 1, pitch: 60, drum: 'kick' },
        ...[4, 12, 20, 28].map((row) => ({ row, length: 1, pitch: 60, drum: 'hat' as const }))
      ]
    }
  ]
  return song
}

// --- the project ------------------------------------------------------------

/**
 * The Cozy Farm starting point. Person ids are written by hand and unique
 * across the whole project, because the checks read every scene at once.
 */
export function createCozyFarmProject(): Project {
  const project: Project = {
    format: FORMAT,
    version: FORMAT_VERSION,
    name: t('Cozy Farm'),
    language: '',
    transition: DEFAULT_TRANSITION,
    rules: {
      ...DEFAULT_RULES,
      health: 'none',
      water: 'block',
      zoneCard: { enabled: true, seconds: 2 }
    },
    style: { ...DEFAULT_STYLE },
    places: [
      {
        id: 'p1',
        name: t('The farm'),
        map: createFarmMapFull(),
        characters: [],
        zones: [
          { id: 'z1', name: t('The farm'), col: 1, row: 1, cols: FARM_COLS - 2, rows: FARM_ROWS - 2, ink: 0 },
          { id: 'z2', name: t('The field'), col: FIELD.col - 1, row: FIELD.row - 1, cols: FIELD.cols + 2, rows: FIELD.rows + 2, ink: 1 },
          { id: 'z3', name: t('The pond'), col: 4, row: 17, cols: 11, rows: 4, ink: 2 }
        ],
        portals: [],
        onEnter: [],
        parentId: null,
        song: null
      },
      {
        id: 'p2',
        name: t('The farmhouse'),
        map: createHouseMap(),
        characters: [],
        zones: [],
        portals: [],
        onEnter: [],
        parentId: 'p1',
        song: null
      }
    ],
    activePlaceId: 'p1',
    assets: [],
    assetGroups: [],
    pictures: [],
    scenes: [],
    items: [
      {
        id: 'i1',
        name: t('Turnip'),
        icon: 'leaf',
        pocket: 'bag',
        effect: 'message',
        lines: [t('Fresh from the field.')],
        start: 0,
        job: 'none',
        plants: null,
        days: 1,
        price: 8
      },
      {
        id: 'i2',
        name: t('Potion'),
        icon: 'potion',
        pocket: 'bag',
        effect: 'heal',
        lines: [t('You feel better.')],
        start: 1,
        job: 'none',
        plants: null,
        days: 1,
        price: 0
      },
      {
        id: 'i3',
        name: t('Turnip seeds'),
        icon: 'leaf',
        pocket: 'bag',
        effect: 'message',
        lines: [t('Plant them in the field: press the action key facing bare soil.')],
        start: 6,
        job: 'seed',
        plants: 'i1',
        days: 2,
        price: 0
      },
      {
        id: 'i4',
        name: t('Watering can'),
        icon: 'can',
        pocket: 'bag',
        effect: 'message',
        lines: [t('One press a day on a young plant is all it asks.')],
        start: 1,
        job: 'can',
        plants: null,
        days: 1,
        price: 0
      },
      {
        id: 'i5',
        name: t('Hoe'),
        icon: 'hoe',
        pocket: 'bag',
        effect: 'message',
        lines: [t('Turns grass into soil, one cell at a time.')],
        start: 1,
        job: 'hoe',
        plants: null,
        days: 1,
        price: 0
      },
      {
        id: 'i6',
        name: t('Hay'),
        icon: 'leaf',
        pocket: 'bag',
        effect: 'message',
        lines: [t('One armful a day keeps the barn quiet.')],
        start: 8,
        job: 'feed',
        plants: null,
        days: 1,
        price: 0
      },
      {
        id: 'i7',
        name: t('Milk'),
        icon: 'potion',
        pocket: 'bag',
        effect: 'heal',
        lines: [t('Still warm from the morning.')],
        start: 0,
        job: 'none',
        plants: null,
        days: 1,
        price: 6
      },
      {
        id: 'i8',
        name: t('Egg'),
        icon: 'gem',
        pocket: 'bag',
        effect: 'message',
        lines: [t('Laid where you were not looking.')],
        start: 0,
        job: 'none',
        plants: null,
        days: 1,
        price: 4
      }
    ],
    bag: { ...DEFAULT_BAG, capacity: 20 },
    coins: {
      enabled: true,
      currencies: [{ id: 'c1', name: t('Coin'), symbol: 'C', start: 20 }]
    },
    combat: { ...DEFAULT_COMBAT, kind: 'time-energy' },
    title: { ...DEFAULT_TITLE, menu: true },
    flags: [
      {
        id: 'f1',
        name: t('A friend of the farm'),
        kind: 'on',
        start: false,
        chainId: 'k1'
      }
    ],
    conversations: [],
    // The clock is the game's own: a day lasts five minutes, and the light
    // follows the hour. That is the quiet loop of a farming game.
    time: { ...DEFAULT_TIME, mode: 'game', startHour: 8, daySeconds: 300, tint: true },
    // A farm of ten day seasons, water every morning, and a day of energy that
    // tilling, watering and picking spend.
    farm: {
      ...DEFAULT_FARM,
      enabled: true,
      seasons: true,
      seasonDays: 10,
      startSeason: 'spring',
      water: true,
      bed: true,
      midnight: true,
      energy: 30,
      hoeCost: 2,
      waterCost: 1,
      harvestCost: 1
    },
    journal: { ...DEFAULT_JOURNAL, enabled: true, pages: [] },
    menu: { ...DEFAULT_MENU },
    music: { enabled: true, songs: [farmSong()], defaultSongId: 'song-farm' },
    quests: [],
    chains: [{ id: 'k1', name: t('The harvest'), colour: CHAIN_COLOURS[2] }]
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

  // The farm: the hero on the road, the farmer by the field, a cat, a horse, a
  // sign, and the turnips growing inside the fenced field.
  place('p1', 'c-hero', 'hero', 12, 13)
  const farmer = place('p1', 'c-farmer', 'farmer', 17, 9)
  const seller = place('p1', 'c-seller', 'seller', 14, 12)
  place('p1', 'c-cat', 'cat', 7, 11)
  place('p1', 'c-horse', 'horse', 10, 10)
  // The two of the barn: a cow and a chicken. Fed in the morning, they give
  // milk and eggs once a day, which is the loop the quiet games are made of.
  const cow = place('p1', 'c-cow', 'cow', 15, 11)
  if (cow) cow.gives = { itemId: 'i7', currencyId: null, count: 1 }
  const chicken = place('p1', 'c-chicken', 'chicken', 16, 12)
  if (chicken) chicken.gives = { itemId: 'i8', currencyId: null, count: 1 }
  const sign = place('p1', 'c-sign', 'sign', 13, 13)
  if (sign) {
    sign.lines = [t('The field is east, behind the fence. The house is west.')]
  }
  // The field is bare soil at the start of a game: what grows there is what the
  // player plants, waters and waits for. Nothing to place here but the fence.
  // The fence around the field: fence characters on the grass ring, with one
  // gap as the gate. They are solid, so the field is entered through the gate.
  let fenceN = 0
  const fenceCell = (col: number, row: number): void => {
    placeExact('p1', `c-fence${fenceN}`, 'fence', col, row)
    fenceN += 1
  }
  for (let col = FIELD.col - 1; col <= FIELD.col + FIELD.cols; col++) {
    fenceCell(col, FIELD.row - 1)
    if (col !== FIELD_GATE.col) fenceCell(col, FIELD.row + FIELD.rows)
  }
  for (let row = FIELD.row; row <= FIELD.row + FIELD.rows - 1; row++) {
    fenceCell(FIELD.col - 1, row)
    fenceCell(FIELD.col + FIELD.cols, row)
  }
  placeExact('p1', 'c-window1', 'window', 5, 8)
  placeExact('p1', 'c-window2', 'window', 10, 8)

  // The farmhouse: furniture, two windows, and the way out.
  place('p2', 'c-table', 'table', 4, 4)
  // A bed: the only way to the next morning, and the only reason to go home.
  place('p2', 'c-bed', 'bed', 7, 1)
  place('p2', 'c-chair1', 'chair', 5, 4)
  place('p2', 'c-chair2', 'chair', 4, 5)
  place('p2', 'c-cabinet', 'cabinet', 2, 1)
  place('p2', 'c-tv', 'tv', 9, 1)
  placeExact('p2', 'c-hwin1', 'window', 2, 0)
  placeExact('p2', 'c-hwin2', 'window', 9, 0)
  project.activePlaceId = 'p1'

  // Two errands from the farmer: bring three turnips out of the field, and see
  // the pond for the seller. The turnips come from the seeds in the bag, which
  // is a source the checks know about.
  if (farmer) {
    project.quests.push({
      id: 'q1',
      name: t('The harvest'),
      kind: 'fetch',
      giverId: farmer.id,
      targetId: '',
      itemId: 'i1',
      count: 3,
      placeId: null,
      col: 0,
      row: 0,
      offer: [
        t('The field is turned and the seeds are in your bag.'),
        t('Sow them, water them every day, and sleep. Bring me three turnips.')
      ],
      remind: [t('Three turnips. Sow, water, sleep: the field does the rest.')],
      done: [t('Good harvest. Here are your coins.')],
      reward: { itemId: null, currencyId: 'c1', count: 20 },
      chainId: 'k1'
    })
  }
  // The seller at the stand gives the second errand, so no giver talks over
  // another: walk to the pond and come back.
  if (seller) {
    project.quests.push({
      id: 'q2',
      name: t('See the pond'),
      kind: 'visit',
      giverId: seller.id,
      targetId: '',
      itemId: null,
      count: 1,
      placeId: 'p1',
      col: 9,
      row: 17,
      offer: [t('I sell my turnips by the road, but I have never seen the pond.'), t('Walk down to the water and tell me what it looks like.')],
      remind: [t('The pond is south west, past the house.')],
      done: [t('Blue as the sky, they say. I will take your word for it.')],
      reward: { itemId: 'i2', currencyId: null, count: 1 },
      chainId: 'k1'
    })
  }

  // After the errands are done, the conversation takes over and one answer
  // sets the flag, so the story map has its thread.
  if (farmer) {
    farmer.conversationId = 't1'
    project.conversations.push({
      id: 't1',
      ownerId: farmer.id,
      chainId: 'k1',
      nodes: [
        {
          id: 'n1',
          lines: [t('You helped this farm. It shows.'), t('The field will keep you busy, but you are welcome here.')],
          next: null,
          choices: [
            {
              id: 'c1',
              text: t('I will come back every day.'),
              when: { mode: 'all', tests: [] },
              effects: [{ kind: 'flag', flagId: 'f1', op: 'set', value: true }],
              to: 'n2',
              once: true
            },
            {
              id: 'c2',
              text: t('See you around.'),
              when: { mode: 'all', tests: [] },
              effects: [],
              to: null,
              once: false
            },
            {
              id: 'c3',
              text: t('Thank you for everything.'),
              when: { mode: 'all', tests: [{ kind: 'flag', flagId: 'f1', op: 'is', value: true }] },
              effects: [],
              to: 'n3',
              once: false
            }
          ]
        },
        {
          id: 'n2',
          lines: [t('Every day, then. The kettle is always on.')],
          choices: [],
          next: null
        },
        {
          id: 'n3',
          lines: [t('Any time. The field is not going anywhere.')],
          choices: [],
          next: null
        }
      ]
    })
  }

  // The doors: farmhouse door in the farm, and the way back out.
  project.places[0].portals.push({
    id: 'portal-house',
    kind: 'door',
    col: FARMHOUSE_DOORSTEP.col,
    row: FARMHOUSE_DOORSTEP.row,
    toCol: 5,
    toRow: HOUSE_ROWS - 2,
    toDirection: 'up',
    transition: 'fade-black',
    sceneId: null,
    placeId: 'p2'
  })
  project.places[1].portals.push({
    id: 'portal-out',
    kind: 'door',
    col: 5,
    row: HOUSE_ROWS - 1,
    toCol: FARMHOUSE_DOORSTEP.col,
    toRow: FARMHOUSE_DOORSTEP.row + 1,
    toDirection: 'down',
    transition: 'fade-black',
    sceneId: null,
    placeId: 'p1'
  })

  return project
}
