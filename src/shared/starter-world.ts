// The world you find when you open the app.
//
// This is why Lazy RPG Maker has no "new project" screen: you open it and there
// is already a village with a hero, two villagers, a cat and a treasure. Press
// Play and it works. Then delete everything and make your own, if you feel like
// it.

import { t } from './i18n'
import {
  here,
  createPlace,
  CHAIN_COLOURS,
  DEFAULT_BAG,
  DEFAULT_COMBAT,
  DEFAULT_JOURNAL,
  DEFAULT_MENU,
  DEFAULT_RULES,
  DEFAULT_TITLE,
  DEFAULT_TIME,
  DEFAULT_FARM,
  DEFAULT_STYLE,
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
import { DEFAULT_MUSIC } from './music'
import { createCombatBeastsProject } from './template-combat-beasts'
import { createCozyFarmProject } from './template-cozy-farm'
import { createCardtellerProject } from './template-vuvuzela'

/** Grounds are looked up by name: adding a tile never shifts this world. */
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
const BRIDGE = indexOf('Bridge')
const BUSH = indexOf('Bush')
const ROCK = indexOf('Rock')

/** A repeatable random: the same world every time, so the tests never wobble. */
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

function fill(
  map: GameMap,
  x0: number,
  y0: number,
  x1: number,
  y1: number,
  value: number
): void {
  for (let row = y0; row <= y1; row++) {
    for (let col = x0; col <= x1; col++) put(map, col, row, value)
  }
}

function ellipse(
  map: GameMap,
  cx: number,
  cy: number,
  rx: number,
  ry: number,
  value: number
): void {
  for (let row = cy - ry; row <= cy + ry; row++) {
    for (let col = cx - rx; col <= cx + rx; col++) {
      const dx = (col - cx) / (rx + 0.5)
      const dy = (row - cy) / (ry + 0.5)
      if (dx * dx + dy * dy <= 1) put(map, col, row, value)
    }
  }
}

/**
 * A little house seen from above: a deep roof and one row of wall underneath,
 * where the door would be. One row, because wall tiles carry their baseboard
 * and stacking two of them turns the front of the house into stripes.
 */
function house(map: GameMap, x: number, y: number, width: number): void {
  fill(map, x, y, x + width - 1, y + 3, ROOF)
  fill(map, x, y + 4, x + width - 1, y + 4, WALL)
}

/** The village: one scene, forty by twenty-five cells. */
export const STARTER_COLS = 40
export const STARTER_ROWS = 25

/** Where the front door of the west house stands, in the village. */
export const DOORSTEP = { col: 8, row: 10 }

/**
 * The storeroom is a scene of its own. The door of the house opens onto it and
 * its own door takes you back to the street: nothing is cut out of the village.
 */
export const STOREROOM_COLS = 15
export const STOREROOM_ROWS = 16
export const STOREROOM_ARRIVAL = { col: 7, row: STOREROOM_ROWS - 2 }
export const STOREROOM_EXIT = { col: 7, row: STOREROOM_ROWS - 1 }

export function createStarterMap(): GameMap {
  const map = createMap(STARTER_COLS, STARTER_ROWS)
  const random = seeded(20261212)

  // The starting lawn, with loose clumps of taller grass. A plain ellipse would
  // look stamped on, so every clump is thinned out at random.
  fill(map, 0, 0, 39, 24, GRASS)
  for (let i = 0; i < 34; i++) {
    const cx = 2 + Math.floor(random() * 36)
    const cy = 2 + Math.floor(random() * 21)
    const rx = 1 + Math.floor(random() * 2)
    for (let y = cy - 1; y <= cy + 1; y++) {
      for (let x = cx - rx; x <= cx + rx; x++) {
        if (random() < 0.45) continue
        if (x < 1 || y < 1 || x >= 39 || y >= 24) continue
        if (map.ground[y * map.cols + x] === GRASS) put(map, x, y, TALL_GRASS)
      }
    }
  }

  // The main road and the climb up north.
  fill(map, 1, 12, 38, 13, PATH)
  fill(map, 19, 4, 20, 13, PATH)

  // Two houses facing the road.
  house(map, 4, 5, 7)
  house(map, 28, 5, 6)

  // The pond to the south west, its beach, and the bridge across it.
  ellipse(map, 9, 19, 6, 3, SAND)
  ellipse(map, 9, 19, 5, 2, WATER)
  fill(map, 3, 19, 15, 19, BRIDGE)
  fill(map, 9, 13, 9, 15, PATH)
  // From the shore down to the bridge it is a wooden pier, not a path on water.
  fill(map, 9, 16, 9, 19, BRIDGE)

  // A stone doorstep in front of each house, where a door would be.
  fill(map, 7, 10, 9, 10, STONE)
  fill(map, 30, 10, 32, 10, STONE)

  // Scattered flowers: they do not block anything, they just stop the lawn from
  // looking like a carpet.
  for (let i = 0; i < 30; i++) {
    const x = 1 + Math.floor(random() * 38)
    const y = 1 + Math.floor(random() * 23)
    if (map.ground[y * map.cols + x] === GRASS) put(map, x, y, FLOWERS)
  }

  // Bushes here and there.
  for (let i = 0; i < 14; i++) {
    const x = 1 + Math.floor(random() * 38)
    const y = 1 + Math.floor(random() * 23)
    if (map.ground[y * map.cols + x] === GRASS) put(map, x, y, BUSH)
  }

  // A few boulders: they block only where the stone actually is, so you can
  // squeeze past one on the grass.
  for (let i = 0; i < 7; i++) {
    const x = 2 + Math.floor(random() * 36)
    const y = 2 + Math.floor(random() * 21)
    if (map.ground[y * map.cols + x] === GRASS) put(map, x, y, ROCK)
  }

  // The woods around the edge: they close the world without drawing a fence.
  for (let col = 0; col < map.cols; col++) {
    put(map, col, 0, TREE)
    put(map, col, map.rows - 1, TREE)
  }
  for (let row = 0; row < map.rows; row++) {
    put(map, 0, row, TREE)
    put(map, map.cols - 1, row, TREE)
  }

  return map
}

/**
 * The storeroom, behind the door of the west house: four walls, a stone floor
 * and one-way out at the bottom, where the door is.
 */
export function createStoreroomMap(): GameMap {
  const map = createMap(STOREROOM_COLS, STOREROOM_ROWS)
  fill(map, 0, 0, STOREROOM_COLS - 1, STOREROOM_ROWS - 1, WALL)
  fill(map, 1, 1, STOREROOM_COLS - 2, STOREROOM_ROWS - 2, STONE)
  // The doorway: a hole in the bottom wall, on stone, so you can stand in it.
  put(map, STOREROOM_EXIT.col, STOREROOM_EXIT.row, STONE)
  return map
}

/** The project you find on launch, already playable. */
export function createStarterProject(): Project {
  const project: Project = {
    format: FORMAT,
    version: FORMAT_VERSION,
    name: t('The lazy village'),
    language: '',
    transition: DEFAULT_TRANSITION,
    // The name of the area comes up as the hero walks: it is the one setting
    // that shows what the zones of this village are for.
    rules: { ...DEFAULT_RULES, zoneCard: { enabled: true, seconds: 3 } },
    style: { ...DEFAULT_STYLE },
    places: [
      {
        id: 'p1',
        name: t('The village'),
        map: createStarterMap(),
        characters: [],
        // Areas with a name on them: the green and the pond inside it. The pond
        // is drawn over the green on purpose, to show that the smallest area is
        // the one that names where you are.
        zones: [
          { id: 'z1', name: t('The village green'), col: 1, row: 1, cols: 38, rows: 23, ink: 1 },
          { id: 'z2', name: t('The pond'), col: 4, row: 17, cols: 11, rows: 5, ink: 0 }
        ],
        portals: [],
        onEnter: [],
        parentId: null,
        song: null
      },
      {
        id: 'p2',
        name: t('The storeroom'),
        map: createStoreroomMap(),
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
      },
      {
        id: 'i2',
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
      }
    ],
    bag: { style: 'emerald', capacity: 30 },
    coins: {
      enabled: true,
      currencies: [{ id: 'c1', name: t('Gold'), symbol: 'G', start: 30 }]
    },
    combat: { ...DEFAULT_COMBAT },
    title: { ...DEFAULT_TITLE },
    flags: [],
    conversations: [],
    // The starter village shows both: a journal to open, and a sun that sets.
    time: { mode: 'off', startHour: 9, daySeconds: 600, tint: true },
    farm: { ...DEFAULT_FARM },
    journal: { ...DEFAULT_JOURNAL, enabled: true, pages: [] },
    menu: { ...DEFAULT_MENU },
    // No music: the example is a place to look at and to hear nothing in. A song
    // written here would play from the first step of a new game, and a demo that
    // plays at you before you have written a note is a demo people mute.
    music: { ...DEFAULT_MUSIC },
    quests: [],
    // Two threads, so the map of the story shows its colours on the first day.
    chains: [
      { id: 'k1', name: t('The old key'), colour: CHAIN_COLOURS[0] },
      { id: 'k2', name: t("The mage's favour"), colour: CHAIN_COLOURS[1] }
    ]
  }

  // If a cell is taken, the first free one nearby is used: the starter world
  // must never be born with two characters stacked on top of each other.
  function place(kind: CharacterKind, col: number, row: number): Character | null {
    for (let radius = 0; radius < 6; radius++) {
      for (let dy = -radius; dy <= radius; dy++) {
        for (let dx = -radius; dx <= radius; dx++) {
          const x = col + dx
          const y = row + dy
          if (!isSolidAt(project, x, y)) {
            return placeCharacter(project, kind, x, y)
          }
        }
      }
    }
    return null
  }

  place('hero', 12, 13)
  const farmer = place('farmer', 15, 11)
  const mage = place('mage', 25, 11)
  place('cat', 11, 15)
  place('sign', 20, 14)
  // The chest waits in the storeroom, which is a scene of its own.
  project.activePlaceId = 'p2'
  const chest = place('chest', 7, 6)
  project.activePlaceId = 'p1'
  if (chest) chest.gives = { itemId: 'i2', currencyId: null, count: 1 }

  // One errand, so the whole chain can be seen working: the farmer wants the key
  // the chest holds, and pays for it. The player finds it without a line of
  // instructions, because the offer is enough.
  if (farmer && chest) {
    project.quests.push({
      id: 'q1',
      name: t('The old key'),
      kind: 'fetch',
      giverId: farmer.id,
      targetId: '',
      itemId: 'i2',
      count: 1,
      placeId: null,
      col: 0,
      row: 0,
      offer: [
        t('The old key is in the chest of the storeroom.'),
        t('Bring me the key and you will be paid.')
      ],
      remind: [t('The chest is behind the door of the west house.')],
      done: [t('That is the key. Here is your payment.')],
      reward: { itemId: null, currencyId: 'c1', count: 20 },
      chainId: 'k1'
    })
  }

  // The mage is the lesson on choices: a flag, a gift that comes once, and an
  // answer that is only offered after the favour was done.
  project.flags.push({
    id: 'f1',
    name: t('A favour from the mage'),
    kind: 'on',
    start: false,
    chainId: 'k2'
  })
  if (mage) {
    mage.conversationId = 't1'
    project.conversations.push({
      id: 't1',
      ownerId: mage.id,
      chainId: 'k2',
      nodes: [
        {
          id: 'n1',
          lines: [t('Do you read the sky?')],
          next: null,
          choices: [
            {
              id: 'c1',
              text: t('A little.'),
              when: { mode: 'all', tests: [] },
              effects: [
                { kind: 'give', itemId: 'i1', count: 1 },
                { kind: 'flag', flagId: 'f1', op: 'set', value: true }
              ],
              to: 'n2',
              once: true
            },
            {
              id: 'c2',
              text: t('Not at all.'),
              when: { mode: 'all', tests: [] },
              effects: [],
              to: null,
              once: false
            },
            {
              id: 'c3',
              text: t('Thank you again.'),
              when: { mode: 'all', tests: [{ kind: 'flag', flagId: 'f1', op: 'is', value: true }] },
              effects: [],
              to: 'n3',
              once: false
            }
          ]
        },
        {
          id: 'n2',
          lines: [t('Then take this. You will want it tonight.')],
          choices: [],
          next: null
        },
        {
          id: 'n3',
          lines: [t('Keep it for the dark, not for the rain.')],
          choices: [],
          next: null
        }
      ]
    })
  }

  // A thing that is not there yet, so the first world shows the rule: the crate
  // by the mage's door is only on the map after the favour was done.
  const crate = place('crate', 26, 11)
  if (crate) {
    crate.lines = [t('Somebody left this here for you.'), t('Ten coins, and no note.')]
    crate.gives = { itemId: null, currencyId: 'c1', count: 10 }
    crate.visibleIf = {
      mode: 'all',
      tests: [{ kind: 'flag', flagId: 'f1', op: 'is', value: true }]
    }
  }

  // The front door of the west house opens onto the storeroom, and the door of
  // the storeroom takes you back to the street. Two scenes, two portals.
  const storeroom = project.places.find((place) => place.id === 'p2')
  if (storeroom) {
    storeroom.portals.push({
      id: 'portal2',
      kind: 'door',
      col: STOREROOM_EXIT.col,
      row: STOREROOM_EXIT.row,
      toCol: DOORSTEP.col,
      toRow: DOORSTEP.row + 1,
      toDirection: 'down',
      transition: 'fade-black',
      sceneId: null,
      placeId: 'p1'
    })
  }
  here(project).portals.push({
    id: 'portal1',
    kind: 'door',
    col: DOORSTEP.col,
    row: DOORSTEP.row,
    toCol: STOREROOM_ARRIVAL.col,
    toRow: STOREROOM_ARRIVAL.row,
    toDirection: 'up',
    transition: 'fade-black',
    sceneId: chest ? 'scene1' : null,
    placeId: 'p2'
  })

  if (chest) {
    project.scenes.push({
      id: 'scene1',
      name: t('The treasure'),
      transition: null,
      kind: 'story',
      song: null,
      chainId: 'k1',
      steps: [
        { kind: 'fade', colour: 'black', alpha: 0.7, duration: 0.18 },
        { kind: 'fade', colour: 'black', alpha: 0, duration: 0.3 },
        { kind: 'disappear', characterId: chest.id, effect: 'shrink', duration: 0.3 },
        { kind: 'appear', characterId: chest.id, effect: 'grow', duration: 0.5 },
        { kind: 'say', speaker: '', lines: [t('The chest was here all along.')] }
      ]
    })
  }

  return project
}

/** A starting point for a new project: what it is called and what it builds. */
export interface Template {
  id: string
  name: string
  /** One line on what the template gives a new game. */
  blurb: string
  /** True while the template is only announced: the button is there, greyed. */
  soon: boolean
  /** Builds the project; absent while the template is `soon`. */
  make?: () => Project
}

/**
 * The templates the "Create from template…" window offers. The ones without
 * `make` are announced and greyed; they are built on request.
 */
export const TEMPLATES: Template[] = [
  {
    id: 'lazy-village',
    name: 'The lazy village',
    blurb: 'A demo world that comes with the app: a mage, an errand, a chest, a pond.',
    soon: false,
    make: createStarterProject
  },
  {
    id: 'combat-beasts',
    name: 'Combat Beasts',
    blurb: 'Turn fights with types, PP and status, inspired by the first hour of a classic monster game.',
    soon: false,
    make: createCombatBeastsProject
  },
  {
    id: 'cozy-farm',
    name: 'Cozy Farm',
    blurb: 'A farm to clear, crops to water, hay for the cow and the hen, a town that wakes up with you.',
    soon: false,
    make: createCozyFarmProject
  },
  {
    id: 'vuvuzela-of-ages',
    name: 'Cardteller of the Year',
    blurb: 'A top-down adventure with two linked worlds, in the style of Oracle of Seasons and Ages.',
    soon: false,
    make: createCardtellerProject
  }
]

/**
 * A new world of the size the maker asked for: all grass, one hero in the middle,
 * the menu of the game on unless somebody says otherwise. It is the same thing as
 * `createEmptyProject`, with the three answers of the first panel filled in.
 */
export function createProjectOfSize(options: {
  name: string
  cols: number
  rows: number
  menu: boolean
}): Project {
  const project = createEmptyProject()
  project.name = options.name.trim() || t('My game')
  here(project).map = createMap(options.cols, options.rows)
  project.title = { ...DEFAULT_TITLE, menu: options.menu }
  const hero = here(project).characters.find((one) => one.kind === 'hero')
  if (hero) {
    hero.x = Math.floor(options.cols / 2)
    hero.y = Math.floor(options.rows / 2)
  }
  return project
}

/** An empty world: all grass, one hero in the middle, nothing else to decide. */
export function createEmptyProject(): Project {
  const project: Project = {
    format: FORMAT,
    version: FORMAT_VERSION,
    name: t('My game'),
    language: '',
    transition: DEFAULT_TRANSITION,
    rules: { ...DEFAULT_RULES },
    style: { ...DEFAULT_STYLE },
    places: [createPlace(t('New scene'))],
    activePlaceId: 'p1',
    assets: [],
    assetGroups: [],
    pictures: [],
    scenes: [],
    items: [],
    bag: { ...DEFAULT_BAG },
    coins: { enabled: false, currencies: [] },
    combat: { ...DEFAULT_COMBAT },
    title: { ...DEFAULT_TITLE },
    time: { ...DEFAULT_TIME },
    farm: { ...DEFAULT_FARM },
    journal: { ...DEFAULT_JOURNAL, pages: [] },
    menu: { ...DEFAULT_MENU },
    music: { ...DEFAULT_MUSIC, songs: [] },
    flags: [],
    conversations: [],
    quests: [],
    chains: []
  }
  placeCharacter(project, 'hero', Math.floor(here(project).map.cols / 2), Math.floor(here(project).map.rows / 2))
  return project
}
