// The "Combat Beasts" template: the first hour of a monster game, the way the
// handheld classics opened it. A town with a lab, a route of tall grass full of
// wild beasts, and a professor who asks for the first victory. Turn fights with
// types, PP and status are the combat of the world, and every beast carries the
// blob sheet of beast-sheet.ts as its battle sprite.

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
const SAND = indexOf('Sand')
const WATER = indexOf('Water')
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

/** A house seen from above: roof, one row of wall, and a stone doorstep. */
function house(map: GameMap, x: number, y: number, width: number): void {
  fill(map, x, y, x + width - 1, y + 3, ROOF)
  fill(map, x, y + 4, x + width - 1, y + 4, WALL)
  put(map, x + Math.floor(width / 2), y + 5, STONE)
}

/** Trees all around, with one gap of path where a way out stands. */
function treeline(map: GameMap, gapCol: number, gapRow: number): void {
  for (let col = 0; col < map.cols; col++) {
    if (col !== gapCol) put(map, col, 0, TREE)
    put(map, col, map.rows - 1, TREE)
  }
  for (let row = 0; row < map.rows; row++) {
    if (row !== gapRow) {
      put(map, 0, row, TREE)
      put(map, map.cols - 1, row, TREE)
    }
  }
  put(map, gapCol, gapRow, PATH)
}

function scatter(map: GameMap, seed: number, count: number, value: number): void {
  const random = seeded(seed)
  for (let i = 0; i < count; i++) {
    const x = 1 + Math.floor(random() * (map.cols - 2))
    const y = 1 + Math.floor(random() * (map.rows - 2))
    if (map.ground[y * map.cols + x] === GRASS) put(map, x, y, value)
  }
}

// --- the three places -------------------------------------------------------

export const TOWN_COLS = 32
export const TOWN_ROWS = 20
export const ROUTE_COLS = 24
export const ROUTE_ROWS = 18
export const LAB_COLS = 12
export const LAB_ROWS = 10

/** The doorstep of the lab in the town: the door there opens onto the lab. */
export const LAB_DOORSTEP = { col: 6, row: 9 }
/** The way out north: an edge portal on the top border of the town. */
export const TOWN_EXIT = { col: 15, row: 0 }
/** The way back in: an edge portal on the bottom border of the route. */
export const ROUTE_EXIT = { col: 11, row: ROUTE_ROWS - 1 }

function createTownMap(): GameMap {
  const map = createMap(TOWN_COLS, TOWN_ROWS)
  fill(map, 1, 10, 30, 10, PATH)
  fill(map, 15, 1, 15, 10, PATH)
  house(map, 4, 4, 6) // the lab, west
  house(map, 22, 4, 6) // the hero's house, east
  ellipse(map, 25, 15, 4, 2, SAND)
  ellipse(map, 25, 15, 3, 1, WATER)
  scatter(map, 41, 18, FLOWERS)
  scatter(map, 42, 8, BUSH)
  scatter(map, 43, 4, ROCK)
  treeline(map, TOWN_EXIT.col, TOWN_EXIT.row)
  return map
}

function createRouteMap(): GameMap {
  const map = createMap(ROUTE_COLS, ROUTE_ROWS)
  ellipse(map, 6, 6, 3, 2, TALL_GRASS)
  ellipse(map, 17, 8, 3, 2, TALL_GRASS)
  ellipse(map, 9, 13, 4, 2, TALL_GRASS)
  ellipse(map, 19, 3, 2, 1, TALL_GRASS)
  scatter(map, 44, 8, BUSH)
  scatter(map, 45, 3, ROCK)
  treeline(map, ROUTE_EXIT.col, ROUTE_EXIT.row)
  return map
}

function createLabMap(): GameMap {
  const map = createMap(LAB_COLS, LAB_ROWS)
  fill(map, 0, 0, LAB_COLS - 1, LAB_ROWS - 1, WALL)
  fill(map, 1, 1, LAB_COLS - 2, LAB_ROWS - 2, STONE)
  // The doorway: a hole in the bottom wall, on stone, so you can stand in it.
  put(map, 5, LAB_ROWS - 1, STONE)
  return map
}

// --- the two songs ----------------------------------------------------------

/** A walking tune in C major: one pattern of two bars, melody, bass and drums. */
function routeSong(): Song {
  const song = emptySong('song-route', t('The route'))
  song.bpm = 112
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
        { row: 12, length: 4, pitch: 64, drum: null },
        { row: 16, length: 4, pitch: 65, drum: null },
        { row: 20, length: 4, pitch: 69, drum: null },
        { row: 24, length: 4, pitch: 67, drum: null },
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
        { row: 16, length: 8, pitch: 45, drum: null },
        { row: 24, length: 8, pitch: 41, drum: null }
      ]
    }
  ]
  song.tracks[2] = emptyTrack('silent', 0)
  const drums = song.tracks[3]
  drums.volume = 9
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

/** A fight tune in A minor, faster: the song the battle scene starts. */
function battleSong(): Song {
  const song = emptySong('song-battle', t('A wild fight'))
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
 * The Combat Beasts starting point. Ids of the people are written by hand and
 * unique across the whole project: the checks read every scene at once, and a
 * hero and a slime both called p1 would be one person to them.
 */
export function createCombatBeastsProject(): Project {
  const project: Project = {
    format: FORMAT,
    version: FORMAT_VERSION,
    name: t('Combat Beasts'),
    language: '',
    transition: DEFAULT_TRANSITION,
    rules: {
      ...DEFAULT_RULES,
      health: 'hearts',
      hearts: 3,
      water: 'block',
      respawn: 'start',
      zoneCard: { enabled: true, seconds: 2 }
    },
    style: { ...DEFAULT_STYLE },
    places: [
      {
        id: 'p1',
        name: t('The town'),
        map: createTownMap(),
        characters: [],
        zones: [{ id: 'z1', name: t('The town'), col: 1, row: 1, cols: TOWN_COLS - 2, rows: TOWN_ROWS - 2, ink: 0 }],
        portals: [],
        onEnter: [],
        parentId: null,
        song: null
      },
      {
        id: 'p2',
        name: t('The route'),
        map: createRouteMap(),
        characters: [],
        zones: [
          { id: 'z2', name: t('The route'), col: 1, row: 1, cols: ROUTE_COLS - 2, rows: ROUTE_ROWS - 2, ink: 1 },
          { id: 'z3', name: t('The tall grass'), col: 3, row: 3, cols: 18, rows: 12, ink: 2 }
        ],
        portals: [],
        onEnter: [],
        parentId: null,
        song: null
      },
      {
        id: 'p3',
        name: t('The lab'),
        map: createLabMap(),
        characters: [],
        zones: [],
        portals: [],
        onEnter: [],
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
    assetGroups: [],
    pictures: [],
    scenes: [],
    items: [
      {
        id: 'i1',
        name: t('Beast ball'),
        icon: 'gem',
        pocket: 'bag',
        effect: 'message',
        lines: [t('A ball that catches a weakened beast.')],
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
      currencies: [{ id: 'c1', name: t('Coin'), symbol: 'C', start: 10 }]
    },
    combat: {
      kind: 'turn-types',
      // Off by default: the trainer on the route can be given a line of sight
      // in Rules → Combat, when the game wants one.
      sight: { on: false, tiles: 4, fullCircle: false, wallsBlock: true },
      // Wild beasts in the tall grass of the route: the weighted table below
      // rules the route's grass, and the flat 12% is what any other patch of
      // tall grass of the world still rolls.
      encounters: {
        chance: 12,
        foes: ['slime', 'moth', 'bird'],
        tables: [
          {
            placeId: 'p2',
            terrain: 'tall-grass',
            // 25 of 256 steps: about one tuft in ten, the rate of a Gen-1 route.
            rate: 25,
            // Ten slots whose weights add up to 256: the first three are the
            // common beasts, the last three the rare ones, and the very last is
            // one step in eighty. A beast written twice comes out twice as often,
            // which is how a route of the handhelds was built.
            slots: [
              { foe: 'slime', minLevel: 2, maxLevel: 3, weight: 51 },
              { foe: 'moth', minLevel: 2, maxLevel: 3, weight: 51 },
              { foe: 'bird', minLevel: 3, maxLevel: 4, weight: 39 },
              { foe: 'slime', minLevel: 4, maxLevel: 5, weight: 25 },
              { foe: 'moth', minLevel: 4, maxLevel: 5, weight: 25 },
              { foe: 'bird', minLevel: 4, maxLevel: 5, weight: 25 },
              { foe: 'slime', minLevel: 6, maxLevel: 6, weight: 13 },
              { foe: 'moth', minLevel: 6, maxLevel: 6, weight: 13 },
              { foe: 'bird', minLevel: 6, maxLevel: 7, weight: 11 },
              { foe: 'slime', minLevel: 8, maxLevel: 8, weight: 3 }
            ]
          }
        ]
      },
      // The beasts of the route are fighters of their own, and every one of them
      // fights as itself: the wilds answer with the script of `wild`, and a beast
      // standing in the grass fights the line of its kind.
      gen1: {
        fighters: {
          slime: {
            name: t('Slime'),
            types: ['NORMAL'],
            base: [45, 45, 40, 30, 45],
            moves: ['TACKLE', 'GROWL', 'HARDEN']
          },
          moth: {
            name: t('Moth'),
            types: ['GRASS'],
            base: [40, 35, 35, 55, 50],
            moves: ['VINEWHIP', 'GROWL', 'SLEEPPOWDER']
          },
          bird: {
            name: t('Bird'),
            types: ['FLYING'],
            base: [40, 45, 35, 60, 35],
            moves: ['TACKLE', 'SANDA', 'GROWL']
          }
        },
        encounters: {
          'wild-slime': { player: 'hero', playerLevel: 6, enemy: 'slime', enemyLevel: 3, script: [0, 1] },
          'wild-moth': { player: 'hero', playerLevel: 6, enemy: 'moth', enemyLevel: 4, script: [0, 1] },
          'wild-bird': { player: 'hero', playerLevel: 6, enemy: 'bird', enemyLevel: 5, script: [0, 1] }
        },
        foes: {
          wild: 'wild-slime',
          slime: 'wild-slime',
          moth: 'wild-moth',
          bird: 'wild-bird'
        }
      }
    },
    title: { ...DEFAULT_TITLE, menu: true },
    flags: [
      {
        id: 'f1',
        name: t('A true tamer'),
        kind: 'on',
        start: false,
        chainId: 'k1'
      }
    ],
    conversations: [],
    time: { mode: 'off', startHour: 9, daySeconds: 600, tint: true },
    farm: { ...DEFAULT_FARM },
    journal: { ...DEFAULT_JOURNAL, enabled: true, pages: [] },
    menu: { ...DEFAULT_MENU },
    music: {
      enabled: true,
      songs: [routeSong(), battleSong()],
      defaultSongId: 'song-route'
    },
    quests: [],
    chains: [{ id: 'k1', name: t('The first victory'), colour: CHAIN_COLOURS[0] }]
  }

  // The first free cell around a point: the template must never be born with
  // two beasts stacked on the same tuft of grass.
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

  // A window hangs on a wall, and a wall is solid ground, so it is placed on
  // its exact cell instead of the first free one around it.
  function placeExact(placeId: string, id: string, kind: CharacterKind, col: number, row: number): Character | null {
    project.activePlaceId = placeId
    const created = placeCharacter(project, kind, col, row)
    created.id = id
    return created
  }

  // The town: the hero on the road, a sign that says where the danger is.
  place('p1', 'c-hero', 'hero', 15, 11)
  const sign = place('p1', 'c-sign', 'sign', 16, 11)
  if (sign) {
    sign.lines = [t('North: the tall grass. Wild beasts live there.'), t('The lab is west, on the road.')]
  }
  placeExact('p1', 'c-window1', 'window', 5, 8)
  placeExact('p1', 'c-window2', 'window', 8, 8)

  // The route: the wild beasts in the tall grass, and the trainer at the end.
  // Every beast carries the battle scene: touching it starts the fight.
  const slime1 = place('p2', 'c-slime1', 'slime', 6, 6)
  place('p2', 'c-slime2', 'slime', 17, 8)
  place('p2', 'c-moth', 'moth', 9, 13)
  place('p2', 'c-bird', 'bird', 19, 3)
  const trainer = place('p2', 'c-trainer', 'trainer', 11, 2)
  for (const beast of [slime1, trainer]) {
    if (beast) {
      beast.battleSceneId = 'battle1'
      beast.combatSheetId = 'sheet-beast'
    }
  }
  // The other two beasts too: they only fight, so they need the scene as well.
  for (const id of ['c-slime2', 'c-moth', 'c-bird']) {
    const beast = project.places[1].characters.find((one) => one.id === id)
    if (beast) {
      beast.battleSceneId = 'battle1'
      beast.combatSheetId = 'sheet-beast'
    }
  }

  // The lab: the professor, the furniture, and two windows on the wall.
  const doctor = place('p3', 'c-doctor', 'doctor', 6, 3)
  place('p3', 'c-table', 'table', 4, 4)
  place('p3', 'c-chair', 'chair', 5, 4)
  place('p3', 'c-cabinet', 'cabinet', 2, 1)
  place('p3', 'c-tv', 'tv', 9, 1)
  placeExact('p3', 'c-labwin1', 'window', 2, 0)
  placeExact('p3', 'c-labwin2', 'window', 9, 0)
  project.activePlaceId = 'p1'

  // The errand: beat a wild beast on the route. Its scene ends the fight, and
  // that is what makes the errand ready.
  if (doctor && slime1) {
    project.quests.push({
      id: 'q1',
      name: t('The first victory'),
      kind: 'fight',
      giverId: doctor.id,
      targetId: slime1.id,
      itemId: null,
      count: 1,
      placeId: null,
      col: 0,
      row: 0,
      offer: [
        t('The tall grass north of town is full of wild beasts.'),
        t('Step near one and it will fight. Beat it, then come back to me.')
      ],
      remind: [t('Weaken a beast with your moves, then choose Ball. Have you beaten one yet?')],
      done: [t('You beat a wild beast. Take these beast balls.')],
      reward: { itemId: 'i1', currencyId: null, count: 5 },
      chainId: 'k1'
    })
  }

  // After the errand is done the conversation takes over: one answer sets the
  // flag, so the story map has something to colour.
  if (doctor) {
    doctor.conversationId = 't1'
    project.conversations.push({
      id: 't1',
      ownerId: doctor.id,
      chainId: 'k1',
      nodes: [
        {
          id: 'n1',
          lines: [t('So you really did it.'), t('The route will only get wilder from here.')],
          next: null,
          choices: [
            {
              id: 'c1',
              text: t('I will catch them all.'),
              when: { mode: 'all', tests: [] },
              effects: [{ kind: 'flag', flagId: 'f1', op: 'set', value: true }],
              to: 'n2',
              once: true
            },
            {
              id: 'c2',
              text: t('I need a rest.'),
              when: { mode: 'all', tests: [] },
              effects: [],
              to: null,
              once: false
            },
            {
              id: 'c3',
              text: t('Thank you, professor.'),
              when: { mode: 'all', tests: [{ kind: 'flag', flagId: 'f1', op: 'is', value: true }] },
              effects: [],
              to: 'n3',
              once: false
            }
          ]
        },
        {
          id: 'n2',
          lines: [t('Then the tall grass is yours. Come back any time.')],
          choices: [],
          next: null
        },
        {
          id: 'n3',
          lines: [t('Any time. The grass is not going anywhere.')],
          choices: [],
          next: null
        }
      ]
    })
  }

  // The battle scene: what plays when a fight ends. The trainer is the referee
  // for the cast (a battle scene with nobody in it is a stage with no actors),
  // and the last step puts the walking tune back on.
  const battleSteps: SceneStep[] = [{ kind: 'say', speaker: '', lines: [t('The fight is over.')] }]
  if (trainer) {
    battleSteps.push(
      { kind: 'appear', characterId: trainer.id, effect: 'slide-left', duration: 0.4 },
      { kind: 'say', speaker: t('Trainer'), lines: [t('Good battle! Weaken a beast, then throw a ball.')] },
      { kind: 'disappear', characterId: trainer.id, effect: 'fade', duration: 0.4 }
    )
  }
  battleSteps.push({ kind: 'music', songId: 'song-route' })
  project.scenes.push({
    id: 'battle1',
    name: t('A wild fight'),
    transition: null,
    kind: 'battle',
    song: 'song-battle',
    chainId: 'k1',
    steps: battleSteps
  })

  // The doors: lab door in the town to the lab, lab door back, and the two ends
  // of the way north, from the top border of the town to the bottom of the route.
  project.places[0].portals.push(
    {
      id: 'portal-lab',
      kind: 'door',
      col: LAB_DOORSTEP.col,
      row: LAB_DOORSTEP.row,
      toCol: 5,
      toRow: LAB_ROWS - 2,
      toDirection: 'up',
      transition: 'fade-black',
      sceneId: null,
      placeId: 'p3'
    },
    {
      id: 'portal-north',
      kind: 'edge',
      col: TOWN_EXIT.col,
      row: TOWN_EXIT.row,
      toCol: ROUTE_EXIT.col,
      toRow: ROUTE_EXIT.row,
      toDirection: 'up',
      transition: 'fade-black',
      sceneId: null,
      placeId: 'p2'
    }
  )
  project.places[1].portals.push({
    id: 'portal-south',
    kind: 'edge',
    col: ROUTE_EXIT.col,
    row: ROUTE_EXIT.row,
    toCol: TOWN_EXIT.col,
    toRow: 1,
    toDirection: 'down',
    transition: 'fade-black',
    sceneId: null,
    placeId: 'p1'
  })
  project.places[2].portals.push({
    id: 'portal-out',
    kind: 'door',
    col: 5,
    row: LAB_ROWS - 1,
    toCol: LAB_DOORSTEP.col,
    toRow: LAB_DOORSTEP.row + 1,
    toDirection: 'down',
    transition: 'fade-black',
    sceneId: null,
    placeId: 'p1'
  })

  return project
}
