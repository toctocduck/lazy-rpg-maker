// What a game keeps between sessions: where the hero is, what it carries, what
// it has taken from the world. The world itself stays in the game file.
//
// A store is anything with read, write and clear, so the same code runs in the
// exported page, in Play mode and in a test.

import {
  here,
  DIRECTIONS,
  zoneAt,
  portalAt,
  type Direction,
  type Project,
  type QuestState,
  MAX_ENERGY,
  farmOf,
  findHero,
  heroOfWorld,
  isPerson
} from './doc'
import { normalizeDoll, type Doll } from './doll'
import type { FlagValue } from './doc'
import {
  MAX_JOURNAL_READ,
  MAX_PARTY,
  rebuildLine,
  startingFlags,
  type BagEntry,
  type Crop,
  type GameState
} from './game'

/** Bumped when the shape of a save changes: an older one is read, not trusted. */
export const SAVE_VERSION = 2

export interface SavedPlace {
  x: number
  y: number
  direction: Direction
}

export interface SaveData {
  version: number
  /** When it was written, in milliseconds. Kept for the day a menu shows it. */
  at: number
  hero: SavedPlace
  /**
   * Who the player walks as, when a scene made them somebody else. Absent, or
   * null, is the hero the world drew: which is what every older save means, and
   * what a save written before a chapter changed the body has to keep meaning.
   */
  heroId?: string | null
  /** The place the hero was in, when the world has more than one. */
  placeId?: string | null
  /** Where a death sends the hero back to. */
  start: SavedPlace
  hp: number
  bag: BagEntry[]
  purse: Record<string, number>
  /** The props whose gift was already taken: a chest gives once, even later. */
  opened: string[]
  /** The people whose scene of the first meeting has already played. */
  faced: string[]
  /**
   * The people the hero has met, in the order they were met: the album of the
   * game. Absent in a save written before there was an album, which is a book of
   * nobody, and the cards appear from there.
   */
  met?: string[]
  /**
   * When each growing thing was picked, in seconds of play. A field that was
   * emptied comes back on its own after the hours it was given.
   */
  picked?: Record<string, number>
  /** The day each animal was fed, and the day it gave its own thing. */
  fed?: Record<string, number>
  gathered?: Record<string, number>
  /** The mornings spent with each person, and the day of the last one. */
  bonds?: Record<string, number>
  bondDay?: Record<string, number>
  /** How far each errand had got. */
  quests: Record<string, QuestState>
  /**
   * The journal entries that have been read: the errands and the pages of the
   * book the player has already opened the journal on. Absent in a save written
   * before the journal had a memory, which is a book where nothing is read —
   * and the badge appears once, honestly, the next time there is something new.
   */
  journalRead?: string[]
  /** The hour of the world, in minutes since midnight. */
  minutes: number
  /** Which day of the world it is: the first morning is day one. */
  day?: number
  /** What is left of the energy of the day. */
  energy?: number
  /** What is planted, by cell: `placeId:col,row`. */
  crops?: Record<string, { seedId: string; itemId: string; grown: number; watered: number }>
  /** The cells a hoe has turned to soil, by the same key. */
  tilled?: string[]
  /** Where the hero wakes up after a night, or null when they never slept. */
  home?: { placeId: string; x: number; y: number } | null
  /** The hero the player made at the top of the game, or null for the world's. */
  heroDoll?: Doll | null
  /** What the hero was riding when the game was put down, or null. */
  riding?: string | null
  /**
   * The people who walk with the hero, in the order they walk, the hero first.
   * Where they were standing in the line is not kept: a line is rebuilt behind
   * the hero when the game comes back, because a cell of a walk that is over is
   * not a thing to swear to.
   */
  party?: string[]
  /** What the story remembers: one value per flag. */
  flags?: Record<string, FlagValue>
  /** The answers that were meant to be taken once, and were. */
  usedChoices?: string[]
  /**
   * Where the wild encounters had got to: the seed their generator stands at.
   * A save written before weighted tables existed has none, and the game draws
   * a fresh one — which is exactly what a new game does anyway.
   */
  wildSeed?: number
}

/**
 * Somewhere a save can live. The exported game keeps it in the browser, the
 * editor in its own window, and a test in a variable.
 */
export interface SaveStore {
  read(): SaveData | null
  write(data: SaveData): void
  clear(): void
}

/** The half of `localStorage` this needs, so a test can pass anything similar. */
export interface TextStorage {
  getItem(key: string): string | null
  setItem(key: string, value: string): void
  removeItem(key: string): void
}

/** The browser's own storage, when there is one and it is willing to keep it. */
export function browserStorage(): TextStorage | null {
  try {
    const storage = (globalThis as { localStorage?: TextStorage }).localStorage
    if (!storage) return null
    // Touching it is the only way to know: a private window throws right here.
    const probe = 'lazy-rpg-maker/probe'
    storage.setItem(probe, '1')
    storage.removeItem(probe)
    return storage
  } catch {
    return null
  }
}

/** The name of a game as it can be written to a file or a key. */
export function slugOf(name: string): string {
  return (
    name
      .trim()
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'game'
  )
}

/**
 * Where the save of one game lives. One key per game name, so a world and the
 * game exported from it are the same game, and two games are not.
 */
export function saveKey(project: Project): string {
  return `lazy-rpg-maker/save/${slugOf(project.name)}`
}

/** How many slots a player can write by hand, beside the automatic save. */
export const SAVE_SLOTS = 3

/**
 * The places a player can keep a game of their own: three slots, each written
 * when they say so. The automatic save stays where it is, so "continue" keeps
 * working whatever they do here.
 */
export interface SaveSlots {
  read(slot: number): SaveData | null
  write(slot: number, data: SaveData): void
  clear(slot: number): void
}

export function slotKey(key: string, slot: number): string {
  const index = Math.min(SAVE_SLOTS - 1, Math.max(0, Math.round(slot)))
  return `${key}/slot/${index}`
}

/** Slots that last as long as the page, for a test or a browser that says no. */
export function memorySlots(): SaveSlots {
  const kept: Array<SaveData | null> = new Array(SAVE_SLOTS).fill(null)
  const at = (slot: number): number => Math.min(SAVE_SLOTS - 1, Math.max(0, Math.round(slot)))
  return {
    read: (slot) => kept[at(slot)],
    write: (slot, data) => {
      kept[at(slot)] = data
    },
    clear: (slot) => {
      kept[at(slot)] = null
    }
  }
}

/** The slots of the browser's own storage, falling back to the session. */
export function localSlots(key: string, storage: TextStorage | null): SaveSlots {
  const fallback = memorySlots()
  if (!storage) return fallback
  return {
    read(slot) {
      try {
        const raw = storage.getItem(slotKey(key, slot))
        if (!raw) return fallback.read(slot)
        return readSave(JSON.parse(raw)) ?? fallback.read(slot)
      } catch {
        return fallback.read(slot)
      }
    },
    write(slot, data) {
      try {
        storage.setItem(slotKey(key, slot), JSON.stringify(data))
      } catch {
        fallback.write(slot, data)
      }
    },
    clear(slot) {
      try {
        storage.removeItem(slotKey(key, slot))
      } catch {
        // Nothing to do: there was nothing kept.
      }
      fallback.clear(slot)
    }
  }
}

/**
 * The name a save takes when it leaves the browser: the game, then the moment,
 * so two files of the same game never collide and the date is readable.
 */
export function saveFileName(project: Project, at: number): string {
  const date = new Date(at)
  const pad = (value: number): string => (value < 10 ? '0' : '') + value
  const stamp =
    `${date.getFullYear()}${pad(date.getMonth() + 1)}${pad(date.getDate())}` +
    `-${pad(date.getHours())}${pad(date.getMinutes())}${pad(date.getSeconds())}`
  return `${slugOf(project.name)}-${stamp}.json`
}

/** What a save file holds: the same save, written to be read by a person too. */
export function saveFileText(data: SaveData): string {
  return JSON.stringify(data, null, 2)
}

/** Reads a file the player picked. Rubbish comes back as null, never a throw. */
export function readSaveFile(text: string): SaveData | null {
  try {
    return readSave(JSON.parse(text))
  } catch {
    return null
  }
}

/** A store that lasts as long as the page: the last resort, never an error. */
export function memoryStore(): SaveStore {
  let kept: SaveData | null = null
  return {
    read: () => kept,
    write: (data) => {
      kept = data
    },
    clear: () => {
      kept = null
    }
  }
}

/**
 * A store that lasts until the player clears the browser's data. When the
 * storage refuses to keep anything (a private window, a locked-down phone), it
 * quietly becomes a memory store: the game still runs, it just forgets.
 */
export function localStore(key: string, storage: TextStorage | null): SaveStore {
  const fallback = memoryStore()
  if (!storage) return fallback
  return {
    read() {
      try {
        const raw = storage.getItem(key)
        if (!raw) return fallback.read()
        return readSave(JSON.parse(raw)) ?? fallback.read()
      } catch {
        return fallback.read()
      }
    },
    write(data) {
      try {
        storage.setItem(key, JSON.stringify(data))
      } catch {
        fallback.write(data)
      }
    },
    clear() {
      try {
        storage.removeItem(key)
      } catch {
        // Nothing to do: there was nothing kept.
      }
      fallback.clear()
    }
  }
}

function isDirection(value: unknown): value is Direction {
  return typeof value === 'string' && (DIRECTIONS as string[]).includes(value)
}

function wholeNumber(value: unknown, min: number, max: number): number | null {
  const n = typeof value === 'number' ? value : Number.NaN
  if (!Number.isFinite(n)) return null
  return Math.min(max, Math.max(min, Math.round(n)))
}

function place(value: unknown): SavedPlace | null {
  const raw = (value ?? {}) as Partial<SavedPlace>
  if (typeof raw.x !== 'number' || typeof raw.y !== 'number') return null
  if (!Number.isFinite(raw.x) || !Number.isFinite(raw.y)) return null
  return {
    x: raw.x,
    y: raw.y,
    direction: isDirection(raw.direction) ? raw.direction : 'down'
  }
}

/**
 * Reads whatever was found in storage. A save written by an older version, or
 * edited by hand, or half written, comes back as null instead of throwing: the
 * menu simply offers "new game", and nobody loses a game that never existed.
 */
export function readSave(data: unknown): SaveData | null {
  if (!data || typeof data !== 'object') return null
  const raw = data as Partial<SaveData>
  const hero = place(raw.hero)
  const start = place(raw.start) ?? hero
  if (!hero || !start) return null

  const bag: BagEntry[] = []
  if (Array.isArray(raw.bag)) {
    for (const entry of raw.bag) {
      const item = (entry ?? {}) as Partial<BagEntry>
      if (typeof item.id !== 'string' || !item.id) continue
      if (typeof item.count !== 'number' || !Number.isFinite(item.count)) continue
      const count = Math.round(item.count)
      // Nothing is carried in an amount of zero or less.
      if (count < 1) continue
      bag.push({ id: item.id, count: Math.min(9999, count) })
      if (bag.length >= 200) break
    }
  }

  const purse: Record<string, number> = {}
  if (raw.purse && typeof raw.purse === 'object') {
    for (const [id, value] of Object.entries(raw.purse)) {
      const amount = wholeNumber(value, 0, 999999)
      if (amount !== null) purse[id] = amount
    }
  }

  const quests: Record<string, QuestState> = {}
  if (raw.quests && typeof raw.quests === 'object') {
    for (const [id, value] of Object.entries(raw.quests)) {
      if (value === 'active' || value === 'ready' || value === 'done' || value === 'offered') {
        quests[id] = value
      }
    }
  }

  const opened: string[] = []
  if (Array.isArray(raw.opened)) {
    for (const id of raw.opened) {
      if (typeof id === 'string' && id) opened.push(id)
      if (opened.length >= 500) break
    }
  }

  const faced: string[] = []
  if (Array.isArray(raw.faced)) {
    for (const id of raw.faced) {
      if (typeof id === 'string' && id) faced.push(id)
      if (faced.length >= 500) break
    }
  }

  const met: string[] = []
  if (Array.isArray(raw.met)) {
    for (const id of raw.met) {
      if (typeof id === 'string' && id) met.push(id)
      if (met.length >= 1000) break
    }
  }

  // What the journal has already been opened on: a list of ids, and a name that
  // is not a name is dropped. The ceiling is the one the game keeps, so a save
  // written elsewhere can never fill the book with more than it holds.
  const journalRead: string[] = []
  if (Array.isArray(raw.journalRead)) {
    for (const id of raw.journalRead) {
      if (typeof id === 'string' && id && !journalRead.includes(id)) journalRead.push(id)
      if (journalRead.length >= MAX_JOURNAL_READ) break
    }
  }

  const counted = (source: unknown): Record<string, number> => {
    const seen: Record<string, number> = {}
    if (!source || typeof source !== 'object') return seen
    for (const [id, value] of Object.entries(source as Record<string, unknown>)) {
      if (typeof value === 'number' && Number.isFinite(value) && value >= 0) seen[id] = value
    }
    return seen
  }
  const fed = counted(raw.fed)
  const gathered = counted(raw.gathered)
  const bonds = counted(raw.bonds)
  const bondDay = counted(raw.bondDay)
  const picked: Record<string, number> = {}
  if (raw.picked && typeof raw.picked === 'object') {
    for (const [id, value] of Object.entries(raw.picked)) {
      if (typeof value === 'number' && Number.isFinite(value) && value >= 0) picked[id] = value
    }
  }

  const crops: Record<string, { seedId: string; itemId: string; grown: number; watered: number }> = {}
  if (raw.crops && typeof raw.crops === 'object') {
    for (const [key, value] of Object.entries(raw.crops)) {
      const crop = value as { seedId?: unknown; itemId?: unknown; grown?: unknown; watered?: unknown }
      if (typeof crop?.seedId !== 'string' || typeof crop?.itemId !== 'string') continue
      crops[key] = {
        seedId: crop.seedId,
        itemId: crop.itemId,
        grown: wholeNumber(crop.grown, 0, 999) ?? 0,
        watered: wholeNumber(crop.watered, 0, 999999) ?? 0
      }
    }
  }

  const tilled: string[] = []
  if (Array.isArray(raw.tilled)) {
    for (const key of raw.tilled) {
      if (typeof key === 'string' && key) tilled.push(key)
      if (tilled.length >= 4000) break
    }
  }

  const home = raw.home && typeof raw.home === 'object' ? raw.home : null

  const flags: Record<string, FlagValue> = {}
  if (raw.flags && typeof raw.flags === 'object') {
    for (const [id, value] of Object.entries(raw.flags)) {
      if (typeof value === 'boolean' || typeof value === 'string') flags[id] = value
      else if (typeof value === 'number' && Number.isFinite(value)) flags[id] = value
    }
  }

  const usedChoices: string[] = []
  if (Array.isArray(raw.usedChoices)) {
    for (const id of raw.usedChoices) {
      if (typeof id === 'string' && id) usedChoices.push(id)
      if (usedChoices.length >= 500) break
    }
  }

  // A party is a list of names and nothing more: who is in it is the game's
  // business, and the order is the order.
  const party: string[] = []
  if (Array.isArray(raw.party)) {
    for (const id of raw.party) {
      if (typeof id === 'string' && id) party.push(id)
      if (party.length >= MAX_PARTY) break
    }
  }

  return {
    flags,
    usedChoices,
    party,
    riding: typeof raw.riding === 'string' && raw.riding ? raw.riding : null,
    version: wholeNumber(raw.version, 0, 1000) ?? SAVE_VERSION,
    at: typeof raw.at === 'number' && Number.isFinite(raw.at) ? raw.at : 0,
    hero,
    start,
    heroId: typeof raw.heroId === 'string' && raw.heroId ? raw.heroId : null,
    hp: wholeNumber(raw.hp, 0, 99) ?? 0,
    bag,
    purse,
    opened,
    faced,
    met,
    picked,
    fed,
    gathered,
    bonds,
    bondDay,
    quests,
    journalRead,
    minutes: wholeNumber(raw.minutes, 0, 1439) ?? 0,
    day: wholeNumber(raw.day, 1, 999999) ?? 1,
    energy: wholeNumber(raw.energy, 0, MAX_ENERGY) ?? 0,
    crops,
    tilled,
    home:
      home && typeof home.placeId === 'string' && Number.isFinite(home.x) && Number.isFinite(home.y)
        ? { placeId: home.placeId, x: wholeNumber(home.x, 0, 999) ?? 0, y: wholeNumber(home.y, 0, 999) ?? 0 }
        : null,
    placeId: typeof raw.placeId === 'string' && raw.placeId ? raw.placeId : null,
    heroDoll: raw.heroDoll ? normalizeDoll(raw.heroDoll) : null,
    // A save that never had a seed is not given one: the game keeps the
    // generator it drew, which is what a save from before the tables means.
    ...(typeof raw.wildSeed === 'number' && Number.isFinite(raw.wildSeed)
      ? { wildSeed: wholeNumber(raw.wildSeed, 1, 0xffffffff) ?? 1 }
      : {})
  }
}

/** What the state looks like right now, ready to be kept. */
export function captureSave(state: GameState): SaveData {
  return {
    version: SAVE_VERSION,
    at: Date.now(),
    hero: {
      x: state.hero.x,
      y: state.hero.y,
      direction: state.hero.direction
    },
    placeId: state.placeId,
    heroId: state.heroId,
    start: { ...state.start },
    hp: state.hp,
    bag: state.bag.map((entry) => ({ ...entry })),
    purse: { ...state.purse },
    opened: [...state.opened],
    faced: [...state.faced],
    met: [...state.met],
    picked: { ...state.picked },
    fed: { ...state.fed },
    gathered: { ...state.gathered },
    bonds: { ...state.bonds },
    bondDay: { ...state.bondDay },
    quests: { ...state.quests },
    journalRead: [...state.journalRead],
    minutes: state.minutes,
    day: state.day,
    energy: state.energy,
    crops: { ...state.crops },
    tilled: [...state.tilled],
    home: state.home ? { ...state.home } : null,
    heroDoll: state.heroDoll ? { ...state.heroDoll } : null,
    riding: state.riding,
    party: [...state.party],
    flags: { ...state.flags },
    usedChoices: [...state.usedChoices],
    wildSeed: state.wildSeed
  }
}

/** Writes the save, if this game has anywhere to write it. */
export function saveNow(state: GameState): boolean {
  if (!state.store) return false
  try {
    state.store.write(captureSave(state))
    state.hasSave = true
    return true
  } catch {
    return false
  }
}

function clamp(value: number, low: number, high: number): number {
  return Math.min(high, Math.max(low, value))
}

/**
 * Puts a save back into the state, keeping only the parts that still make
 * sense: an item that no longer exists is dropped, a coin that is no longer in
 * the purse is dropped, a hero standing outside a shrunken map is pulled in.
 * Returns false when there was nothing readable to apply.
 */
export function applySave(state: GameState, project: Project, data: SaveData | null): boolean {
  if (!data) return false
  // A fight is not saved: a game that is loaded starts where the hero stands.
  state.fight = null

  // The place comes first: the ground the hero is clamped to is that one.
  const place = data.placeId
    ? project.places.find((one) => one.id === data.placeId)
    : null
  if (place) {
    project.activePlaceId = place.id
    state.placeId = place.id
  }

  // The hero the player made comes back with the game, and a save written
  // before there was such a thing simply brings the world's hero back.
  state.heroDoll = data.heroDoll ? normalizeDoll(data.heroDoll) : null

  // Who the player walks as comes back with the game, because a chapter that
  // changed the body is not undone by closing the window. A save that names
  // nobody, or names somebody this world no longer has, is the hero the world
  // drew: the body that walks is never a ghost.
  const everybody = project.places.flatMap((place) => place.characters)
  state.heroId =
    data.heroId && everybody.some((who) => who.id === data.heroId)
      ? data.heroId
      : (findHero(project) ?? heroOfWorld(project))?.id ?? state.heroId

  const x = clamp(data.hero.x, 0.5, here(project).map.cols - 0.5)
  const y = clamp(data.hero.y, 0.5, here(project).map.rows - 0.5)
  state.hero.x = x
  state.hero.y = y
  state.hero.direction = data.hero.direction
  state.hero.steps = 0

  state.start = {
    x: clamp(data.start.x, 0.5, here(project).map.cols - 0.5),
    y: clamp(data.start.y, 0.5, here(project).map.rows - 0.5),
    direction: data.start.direction
  }

  // The bag keeps the things that still exist, in the order they were saved,
  // and never more kinds than it can hold: the rules of the bag win.
  const bag: BagEntry[] = []
  let taken = 0
  for (const entry of data.bag) {
    const item = project.items.find((one) => one.id === entry.id)
    if (!item) continue
    if (item.pocket !== 'quest') {
      if (taken >= project.bag.capacity) continue
      taken += 1
    }
    bag.push({ id: item.id, count: entry.count })
  }
  state.bag = bag

  const purse: Record<string, number> = {}
  if (project.coins.enabled) {
    for (const currency of project.coins.currencies) {
      purse[currency.id] = data.purse[currency.id] ?? 0
    }
  }
  state.purse = purse

  // A chest that was emptied stays empty, whichever scene it stood in: the list
  // is kept for the world, and a scene the hero is not in still owns its props.
  const givers = new Set(
    project.places.flatMap((place) =>
      place.characters.filter((character) => character.gives !== null).map((character) => character.id)
    )
  )
  state.opened = data.opened.filter((id) => givers.has(id))

  // A first meeting already played stays played, as long as the person is still
  // in the world with a scene to play.
  const meetings = new Set(
    project.places.flatMap((place) =>
      place.characters.filter((character) => character.faceSceneId).map((character) => character.id)
    )
  )
  state.faced = data.faced.filter((id) => meetings.has(id))

  // The album comes back with the game, in the order it was written: a card of
  // somebody this world no longer has is not a card of anybody, and a name twice
  // is one name.
  const people = new Set(
    project.places.flatMap((place) =>
      place.characters.filter((who) => isPerson(who.kind)).map((who) => who.id)
    )
  )
  const met: string[] = []
  for (const id of data.met ?? []) {
    if (!people.has(id) || met.includes(id)) continue
    met.push(id)
    if (met.length >= 1000) break
  }
  state.met = met

  // The field: only what still makes sense in this world. A crop whose item is
  // gone, or a cell in a place that no longer exists, is dropped instead of
  // kept as a thing nobody can pick.
  const crops: Record<string, Crop> = {}
  for (const [key, crop] of Object.entries(data.crops ?? {})) {
    const placeId = key.slice(0, key.indexOf(':'))
    if (!project.places.some((one) => one.id === placeId)) continue
    if (!project.items.some((one) => one.id === crop.itemId)) continue
    crops[key] = { ...crop }
  }
  state.crops = crops
  state.tilled = (data.tilled ?? []).filter((key) =>
    project.places.some((one) => one.id === key.slice(0, key.indexOf(':')))
  )
  state.day = data.day ?? 1
  state.energy = data.energy ?? farmOf(project).energy
  state.home = data.home ?? null

  // A field that was picked stays picked for as long as it said it would, and
  // a plant that is gone from the world takes its hour with it.
  state.fed = { ...(data.fed ?? {}) }
  state.gathered = { ...(data.gathered ?? {}) }
  state.bonds = { ...(data.bonds ?? {}) }
  state.bondDay = { ...(data.bondDay ?? {}) }
  const picked: Record<string, number> = {}
  for (const [id, when] of Object.entries(data.picked ?? {})) {
    if (givers.has(id)) picked[id] = when
  }
  state.picked = picked

  const quests: Record<string, QuestState> = {}
  for (const quest of project.quests) {
    const kept = data.quests[quest.id]
    if (kept) quests[quest.id] = kept
  }
  state.quests = quests
  // The book comes back read where it was read: a save with no list is a book
  // nobody has opened, which is exactly what a save from before the journal had
  // a memory means.
  state.journalRead = [...(data.journalRead ?? [])].slice(-MAX_JOURNAL_READ)

  // The flags come back to the values they were born with, and only then take
  // what the save remembers: a flag of a version that no longer exists is gone,
  // and a new one starts where the world says it starts.
  state.flags = startingFlags(project)
  for (const flag of project.flags) {
    const kept = data.flags?.[flag.id]
    if (kept === undefined) continue
    if (typeof kept === typeof flag.start) state.flags[flag.id] = kept
  }
  // An answer that was taken once stays taken: the choice it belonged to may no
  // longer exist, and that is fine, because nothing asks for it.
  state.usedChoices = [...(data.usedChoices ?? [])].slice(0, 500)
  // The wilds carry on where they were left: the same seed, the same beasts in
  // the same order. A save from before the weighted tables has none, and the
  // generator the new game drew stays.
  if (typeof data.wildSeed === 'number' && data.wildSeed > 0) state.wildSeed = data.wildSeed

  // The hour belongs to the world when the game keeps the time itself. With the
  // clock of the machine, coming back to a save means coming back to now.
  if (project.time.mode !== 'real') {
    state.minutes = Number.isFinite(data.minutes) ? data.minutes : state.minutes
  }

  state.hp = project.rules.health === 'hearts' ? clamp(data.hp, 0, project.rules.hearts) : 0
  state.safe = { x, y, direction: state.hero.direction }
  // The party comes back with the game, and the line is rebuilt from it and from
  // where the hero stands: a row behind the hero, none of them inside a wall.
  // The cells of the walk the save was taken in the middle of are not kept,
  // because a walk is not a fact of the story. A name this world no longer has
  // is dropped, so a save can never put a ghost in the line.
  const cast = new Set(project.places.flatMap((place) => place.characters.map((one) => one.id)))
  const party: string[] = []
  if (state.heroId && cast.has(state.heroId)) party.push(state.heroId)
  for (const id of data.party ?? []) {
    if (party.includes(id) || !cast.has(id)) continue
    party.push(id)
    if (party.length >= MAX_PARTY) break
  }
  state.party = party
  rebuildLine(state, project)
  // The area is known, so coming back to a save does not announce where the
  // hero already was: the card belongs to walking in, not to loading.
  state.zone = zoneAt(project, Math.floor(x), Math.floor(y))?.id ?? null
  state.zoneCard = null
  state.ignorePortal = portalAt(project, Math.floor(x), Math.floor(y)) !== null
  state.dialogue = null
  state.cutscene = null
  state.menu = null
  state.actors = {}
  state.emote = null
  state.transition = null
  state.focus = null
  state.wet = 0
  state.swimming = false
  // A save can be taken on a horse: it is remembered only if that thing is still
  // in this world and still rideable.
  state.riding =
    data.riding && here(project).characters.some((c) => c.id === data.riding && c.ride)
      ? data.riding
      : null
  state.notice = null
  state.bagOpen = false
  state.bagIndex = 0
  state.journalOpen = false
  state.journalIndex = 0
  state.journalPage = -1
  state.screen.fadeAlpha = 0
  state.screen.shakeX = 0
  state.screen.shakeY = 0
  return true
}
