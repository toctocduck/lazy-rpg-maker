// The engine: movement, collision, talking, portals, cutscenes, bag, saves.
// No drawing and no DOM, so the same code runs in the editor, in Play mode, in
// the tests and in the exported game.

import {
  here,
  ACTOR_EFFECTS,
  CHARACTERS,
  TILES,
  DEFAULT_TRANSITION,
  DEFAULT_TIME,
  FEET_IN_CELL,
  PORTALS,
  QUEST_KINDS,
  TILE_SIZE,
  characterAt,
  dayPhase,
  defaultLines,
  findHero,
  findScene,
  heroOfWorld,
  findSheet,
  inMap,
  zoneAt,
  isWaterAt,
  isSolidTile,
  isPerson,
  nameOf,
  openingScene,
  placeById,
  placeOfHero,
  portalAt,
  portalGate,
  TILE_INDEX,
  GRASS,
  MAX_SEASON_DAYS,
  farmOf,
  daysTurn,
  encounterTableFor,
  levelOfSlot,
  slotOfTable,
  terrainOfTile,
  type EncounterSlot,
  type EncounterTable,
  type ItemJob,
  tileAt,
  placeMap,
  placeTileAt,
  type ActorEffect,
  type Character,
  type GameMap,
  type CharacterKind,
  type DayPhase,
  type Direction,
  type Portal,
  type Project,
  type Chain,
  type Ride,
  type MovesRule,
  type Place,
  type Item,
  type Pocket,
  type Quest,
  type QuestState,
  type JournalPage,
  type Choice,
  type Condition,
  type Conversation,
  type DialogueNode,
  type Effect,
  type Test,
  type FlagValue,
  type FlagOp,
  MAX_NODES,
  flattenSteps,
  type SceneStep,
  type EmoteSign,
  type TransitionId,
  type Zone
} from './doc'
import {
  CLOTH,
  DEFAULT_DOLL,
  DOLL_BODIES,
  DOLL_BOTTOMS,
  DOLL_FEET,
  DOLL_HAIRS,
  DOLL_TOPS,
  HAIRS,
  SKINS,
  randomDoll,
  type Doll
} from './doll'
import {
  SAVE_SLOTS,
  applySave,
  captureSave,
  saveNow,
  type SaveData,
  type SaveSlots,
  type SaveStore
} from './save'
import { t } from './i18n'
import { characterMask, maskBlocksBox, tileMask } from './collision'
import {
  DEFAULT_ENCOUNTERS,
  DEFAULT_FOE_ENCOUNTER,
  advanceCursor,
  createBattle,
  createFight,
  cursorFoeHpOf,
  fightMoveCursor,
  playCursorTurn,
  playTurn,
  resolveFightData,
  seedOf,
  xorshift32,
  type EncounterData,
  type Fight,
  type FightEvent,
  type FightMode,
  type HurtEvent,
  type Side,
  type StageStat
} from './fight'

export type { Direction }

/**
 * The hero collides with its feet, not with its whole body: a head is not an
 * obstacle, and this is what lets you stand with your face over the tile in
 * front of you, the way the games of that era did it.
 *
 * All values are in tiles.
 */
export const BODY_HALF_WIDTH = 0.28
export const BODY_ABOVE = 0.35
export const BODY_BELOW = 0.02

/** How wide the body is, in tiles. Kept for the tests and the status bar. */
export const BODY = BODY_HALF_WIDTH * 2

/** Tiles per second. Quick enough not to bore, slow enough to see. */
export const SPEED = 4.5

/** How long the hero can stay in the water before going under. */
export const DROWN_SECONDS = 1.2

/** How long a short message stays on screen. */
export const NOTICE_SECONDS = 2.2

/** How long the world freezes when a hit lands (hit-stop), in seconds. */
export const HIT_STOP_SECONDS = 0.09

/** How long the blade stays out, and how long before it can come out again. */
export const SWING_SECONDS = 0.22
export const SWING_WAIT = 0.34
/** Blows a creature of the open takes before it falls. */
export const FOE_POINTS = 2
/** How often a creature tries to strike a hero who walks past it. */
export const FOE_WAIT = 1.1
/** How long the hero cannot be hit again, and blinks. */
export const HURT_SECONDS = 1.2
/** How long a creature steps back after a turned blow, and the spark of it. */
export const SHOVE_SECONDS = 0.26
export const SPARK_SECONDS = 0.3

/** The most people a line can bring along: the party of a long game. */
export const MAX_PARTY = 12

/**
 * One cell of the tail of the line, in tiles. The line is a queue of the cells
 * the hero has just left: the first follower stands on the one the hero walked
 * out of a step ago, the second on the one before that, and so on.
 */
export interface LineCell {
  col: number
  row: number
}

/**
 * Somebody walking behind the hero: the card that draws it, the cell it stands
 * in and the way it looks. Worked out from the party and the line every time it
 * is asked for, so it is never a second copy of the truth.
 */
export interface PartyFollower {
  character: Character
  col: number
  row: number
  direction: Direction
}

/**
 * A creature met in the open, in the style that fights on the map: what is left
 * of it, when it may strike again, and how far it has stepped back. It lives in
 * the state and not in the project: the world is the same in every save.
 */
export interface FoeFight {
  points: number
  wait: number
  shove: number
  fallen: boolean
}

export interface Hero {
  /** Position in tiles, at the centre of the body. */
  x: number
  y: number
  direction: Direction
  /** How far it has walked: only used to swing the legs. */
  steps: number
}

export interface Dialogue {
  /** Who is talking, by name. */
  speaker: string
  kind: string
  lines: string[]
  /** Which line of the lot, from zero. */
  index: number
  /**
   * Which page of a long line, from zero. A line of text that does not fit the
   * box is read a page at a time; nothing is ever cut off the bottom.
   */
  page?: number
  /**
   * How many pages that line takes at the size of the window. The drawing works
   * it out every frame and writes it here; the engine only reads it.
   */
  pages?: number
  /** The conversation being played, when it is not a plain list of lines. */
  conversationId?: string | null
  /** Which node of it. */
  nodeId?: string | null
  /** The answers on offer, one label each: the player reads them in the box. */
  choices?: string[]
  /** Which answer is under the cursor. */
  choice?: number
  /** True when the lines are read and the answers are waiting. */
  awaiting?: boolean
}

/**
 * What a scene has done to a character. A scene never edits the world: it puts
 * a costume on it, and the costume comes off when the scene ends.
 */
export interface ActorView {
  visible: boolean
  /** 0 is invisible, 1 is solid. */
  opacity: number
  /** Shift from the cell the character stands on, in pixels. */
  offsetX: number
  offsetY: number
  /** 1 is the normal size. */
  scale: number
  /** Which way to look, or null for the character's own direction. */
  direction: Direction | null
  /** Tiles walked since the scene began, for the legs. */
  walk: number
}

export const DEFAULT_ACTOR: ActorView = Object.freeze({
  visible: true,
  opacity: 1,
  offsetX: 0,
  offsetY: 0,
  scale: 1,
  direction: null,
  walk: 0
})

export interface ScreenState {
  /** A fade left behind by a scene: black or white, and how much. */
  fadeColour: 'black' | 'white'
  fadeAlpha: number
  shakeX: number
  shakeY: number
}

/**
 * Seconds of hit-stop left: when a hit lands the world freezes for a breath,
 * while the page keeps drawing the frozen frame. The clock stops with it, so
 * the walk animation freezes too. `hitWho` says which side was hit last, so
 * the drawing can shake the right sprite.
 */
export interface HitStop {
  left: number
  who: 'hero' | 'foe' | null
}

/** A portal trip, in two halves: the screen goes out, then comes back. */
export interface TransitionRun {
  transition: TransitionId
  phase: 'out' | 'in'
  elapsed: number
  /** Length of each half, in seconds. */
  half: number
  toCol: number
  toRow: number
  toDirection: Direction
  sceneId: string | null
  /** The place to arrive in, or null for the one the trip started in. */
  placeId: string | null
  /** A line to write on the black while the trip happens, or null. */
  card: string | null
  /**
   * A fight that opens while the screen is black, instead of a portal trip.
   * Null for a trip.
   */
  fight: Fight | null
  /**
   * The song to start when the screen is black, or undefined to keep the one
   * that is playing.
   */
  song: string | null | undefined
  /**
   * True when the black is a night going by: the crops grow, the energy comes
   * back and the hero wakes up at home, instead of landing in another scene.
   */
  sleep?: boolean
}

export interface CutsceneRun {
  sceneId: string
  /** Index of the step being played, in the flattened list. */
  step: number
  /**
   * The steps as they are played: groups are folders, so this is the scene's
   * steps with every group opened, in order. A snapshot taken at the start,
   * so editing the scene mid-play cannot corrupt the run.
   */
  flat: SceneStep[]
  elapsed: number
  /** True while a line is on screen waiting for the player. */
  waiting: boolean
  /** The fade at the start of the step, to tween from. */
  fromFade: number
  /** The camera before the step, to tween the look from. */
  fromFocus: { x: number; y: number } | null
  /**
   * The tune that was in the air before the scene took the music, so the end of
   * the scene can give it back: a cutscene borrows the song, it does not keep it.
   */
  songBefore: string | null
}

/** Choosing a slot: writing one, or reading one. */
export interface PickRun {
  mode: 'save' | 'load'
  index: number
}

export interface GameState {
  hero: Hero
  /** The place the hero is in. It is the project's active place, kept in step. */
  placeId: string
  dialogue: Dialogue | null
  /** Which character is the hero: keeps it from bumping into itself. */
  heroId: string | null
  actors: Record<string, ActorView>
  screen: ScreenState
  hitStop: HitStop
  transition: TransitionRun | null
  cutscene: CutsceneRun | null
  /** The sign a step is holding over a head, and how far through it is (0 to 1). */
  emote: { characterId: string; sign: EmoteSign; t: number } | null
  /** True while standing on the portal just used: stops it firing in a loop. */
  ignorePortal: boolean
  /** The cell the hero stood in last, so a step onto a new cell is seen once. */
  lastCell: string | null
  /**
   * The one seed of the wild encounters, and the generator every slot and every
   * level of a weighted table is drawn from. It is kept in the state — and in the
   * save — the way a battle keeps its own seed, so the same seed gives the same
   * beasts in the same order, and a sequence can be replayed. Never 0: xorshift32
   * would stick at 0.
   */
  wildSeed: number
  /** Where the camera looks instead of the hero, in tiles. */
  focus: { x: number; y: number } | null
  /** The area the hero is in, by id, or null for ground with no name. */
  zone: string | null
  /**
   * The name of the area, while it is still worth reading. It is not the card of
   * a portal: that one belongs to a door, this one to walking into a place.
   */
  zoneCard: { text: string; left: number } | null
  /** What the story remembers: one value per flag of the world. */
  flags: Record<string, FlagValue>
  /** The answers already taken, when they were meant to be taken once. */
  usedChoices: string[]
  /** Hearts left, when the world has hearts. */
  hp: number
  /** The creatures met in the open, by character id. */
  foes: Record<string, FoeFight>
  /** Seconds left of the blade being out, and before the next swing. */
  swing: number
  swingWait: number
  /** Seconds left of the blink that makes the hero untouchable, or zero. */
  hurt: number
  /** A blow turned away, drawn for a moment: the cell, and the time left. */
  spark: { col: number; row: number; left: number } | null
  /** True while the hero stands still: standing is what holds the shield up. */
  standing: boolean
  /** The last place that was dry ground: where a drowning puts you back. */
  safe: { x: number; y: number; direction: Direction } | null
  /** Where the game began: where a death puts you back. */
  start: { x: number; y: number; direction: Direction }
  /** Seconds spent in the water without getting out. */
  wet: number
  /** True while the hero is swimming, so the drawing can hide the legs. */
  swimming: boolean
  /**
   * The vehicle being ridden, by id, or null. The hero stands on its cell, is
   * drawn on its back, and moves as fast as the ride says.
   */
  riding: string | null
  /** A short message on screen, like "you cannot swim". */
  notice: Notice | null
  /** A question with two answers, like "get on?", or null. */
  ask: Ask | null
  /**
   * The song the world should be playing, by id, or null for silence. A scene
   * writes it and the host reads it: the engine never touches an audio device.
   */
  song: string | null
  /** Seconds since the game started: only for effects that need a clock. */
  clock: number
  /** What the hero is carrying: one entry per kind of thing, with a count. */
  bag: BagEntry[]
  /**
   * The people who walk with the hero, by id, in the order they walk: the hero
   * first, then the followers, tail last. It is the party the story makes,
   * chapter by chapter, and it comes back with a save.
   */
  party: string[]
  /**
   * The cells the hero has just left, one per follower, most recent first: the
   * tail of the snake. It is the player's business and not the author's, so it
   * lives here, and a save rebuilds it from the party and the hero instead of
   * keeping it.
   */
  line: LineCell[]
  /** The cell the hero stood in when the line last moved, or null. */
  lineCell: string | null
  /** How much money there is, per currency. Empty when coins are off. */
  purse: Record<string, number>
  /** The props whose gift has already been taken: a chest gives once. */
  opened: string[]
  /** The people whose scene of the first meeting has already played. */
  faced: string[]
  /** The day each animal was last fed, and the day it last gave its own thing. */
  fed: Record<string, number>
  gathered: Record<string, number>
  /** How many mornings each person has been spoken to, up to ten, and the day. */
  bonds: Record<string, number>
  bondDay: Record<string, number>
  /**
   * When each growing thing was picked, in seconds of play, by character id.
   * A crop is back on its own after the hours it was given.
   */
  picked: Record<string, number>
  /**
   * Seconds left before the next step of each neighbour that walks about, by
   * character id. It lives in the game and not in the world: where a villager
   * stands in the middle of a stroll is not something the author wrote.
   */
  paces: Record<string, number>
  /** The bag screen: whether it is open, and which row the cursor is on. */
  bagOpen: boolean
  bagIndex: number
  /** Where each errand is, by quest id. Missing means "not offered yet". */
  quests: Record<string, QuestState>
  /** Minutes since midnight: the hour of the world, kept in the save. */
  minutes: number
  /** Which day of the world it is: the first morning is day one. */
  day: number
  /**
   * The day of the wall clock that was last seen, when the world follows the
   * machine. It is how midnight is noticed without asking the page for a timer:
   * the date changes, and the day of the world turns with it.
   */
  clockDay: string | null
  /**
   * What is left of the energy of the day: tilling, watering and harvesting
   * spend it, a night gives it back. Zero when the project has no energy rule.
   */
  energy: number
  /**
   * What is planted, by cell, across every place: `placeId:col,row`. A crop
   * that somebody planted lives here and not in the project, because the world
   * is the same world in every save and the field is not.
   */
  crops: Record<string, Crop>
  /**
   * The cells a hoe has turned into soil, by the same key. The ground of the
   * world is the author's; what a day of work did to it is the player's.
   */
  tilled: string[]
  /**
   * The floor the hero wakes up on after a night or a faint: the cell beside the
   * bed they last slept in, or null when they never slept anywhere.
   */
  home: { placeId: string; x: number; y: number } | null
  /** The journal screen: whether it is open, and which entry is lit. */
  journalOpen: boolean
  journalIndex: number
  /**
   * Which text page of the entry being read, from zero, or -1 while the list of
   * entries is showing. A page of the book is longer than the box and is read a
   * page at a time, exactly as a long line of dialogue is.
   */
  journalPage: number
  /**
   * The ids of the journal entries the player has already opened the book on:
   * the badge in the top bar is drawn while an entry is not in this list, and a
   * name that is here never comes back. It travels in the save.
   */
  journalRead: string[]
  /**
   * The people the hero has met, by id, in the order they were met. The album is
   * read from this list, so a card keeps the place it took and a save keeps the
   * album it had.
   */
  met: string[]
  /** The album screen: whether it is open, and which card is lit. */
  dossierOpen: boolean
  dossierIndex: number
  /** The menu of the game, the one Start opens, or null. */
  pause: { index: number } | null
  /**
   * The hero the player made at the top of a new game. It wins over the doll
   * and the sprite sheet the world gave the hero, because the person in front
   * of the screen asked for it, and it travels inside the save.
   */
  heroDoll: Doll | null
  /** The screen where a new game begins: the recipe being made, and the row. */
  creator: { doll: Doll; row: number } | null
  /** The screen where a save slot is chosen, or null. */
  pick: PickRun | null
  /** The slots a player writes by hand, beside the automatic save. */
  slots: SaveSlots | null
  /**
   * Something only the page can do: write a save to a file, or read one. The
   * engine writes down the wish and the host does it, so this file keeps its
   * promise of never touching the DOM.
   */
  fileTask: 'save' | 'load' | null
  /** The fight being played, or null. The world waits under it. */
  fight: Fight | null
  /** The opening menu, or null while the game itself is being played. */
  menu: MenuRun | null
  /** Where this game keeps its save, or null in a world that never saves. */
  store: SaveStore | null
  /** True when there is something to continue from. */
  hasSave: boolean
}

/**
 * A question with two answers. The action key opens it and answers it: the
 * world waits, because a hero who walks away mid-question has answered nothing.
 */
export interface Ask {
  /** What is being asked, in the words of the game. */
  text: string
  /** Which thing the question is about: climbing on it is the yes. */
  mountId: string
  /** True while the light is on the first answer. */
  yes: boolean
  /**
   * Which page of a long question, from zero, and how many there are. A question
   * longer than its box is read a page at a time; the action key turns the page
   * and only answers on the last one.
   */
  page?: number
  pages?: number
}

/**
 * A short message on screen, like "you cannot swim", and where it is in its own
 * pages: a message longer than the room under the bar of the hearts is read a
 * page at a time, each page for as long as a short message.
 */
export interface Notice {
  text: string
  /** Seconds left on the page that is showing. */
  left: number
  /** Which page is up, from zero, and how many the drawing needed. */
  page?: number
  pages?: number
}

/**
 * The menu at the start of a game: two doors and a cursor. It belongs to the
 * game and not to the story, so it is a state of its own and not a scene step.
 */
export interface MenuRun {
  /** Which door the cursor is on, as an index into menuEntries. */
  index: number
}

export type MenuChoice = 'new' | 'continue' | 'load'

/** One row of the bag: a kind of thing, and how many of it. */
export interface BagEntry {
  id: string
  count: number
}

/** What the player is holding down. */
export interface Input {
  up: boolean
  down: boolean
  left: boolean
  right: boolean
}

function freshScreen(): ScreenState {
  return { fadeColour: 'black', fadeAlpha: 0, shakeX: 0, shakeY: 0 }
}

/**
 * A world ready to play: the hero starts where you placed it. The store is
 * where saves go: the same code runs in a world with one (the exported game,
 * Play mode) and in a test with none at all.
 */
/**
 * The song a place asks for, in the shape the state keeps: a song id, or null
 * for silence. A place with no song of its own (null) gives the fallback, so
 * a tune loops across places until one sets its own.
 */
function songOfPlace(project: Project, fallback: string | null): string | null {
  const song = here(project).song
  return song !== null ? song || null : fallback
}

/**
 * The tune a game begins with, or null for a world with the music switched off.
 *
 * One place, because there are four ways a game begins — a new one, a continued
 * one, a loaded one, and Play from here in the editor — and a tune that arrives
 * in three of them is a bug waiting for the fourth.
 */
export function placeSong(project: Project): string | null {
  return project.music.enabled ? songOfPlace(project, project.music.defaultSongId) : null
}

export function createState(
  project: Project,
  store: SaveStore | null = null,
  slots: SaveSlots | null = null,
  startPlaceId?: string
): GameState {
  // A new game begins where the hero is drawn — the beginning of the world —
  // never in whatever scene the editor had open, which is what activePlaceId
  // holds. Only a caller that names a place (Play from here) starts there.
  // The place the game is in is the one `here` reads, so the two are made to
  // agree here, the same way a landing and a loaded save make them agree.
  const begin = startPlaceId
    ? placeById(project, startPlaceId)
    : (placeOfHero(project) ?? here(project))
  if (project.activePlaceId !== begin.id) project.activePlaceId = begin.id
  // Where the hero stands is this scene's business; who the hero is, is the
  // world's. A scene that does not draw them still knows whose walk, look and
  // name the player carries, so the body is never mistaken for a villager.
  const drawn = begin.characters.find((c) => c.kind === 'hero') ?? null
  const hero = drawn ?? heroOfWorld(project)
  const x = drawn ? drawn.x + 0.5 : begin.map.cols / 2
  const y = drawn ? drawn.y + FEET_IN_CELL : begin.map.rows / 2
  return {
    placeId: begin.id,
    hero: {
      x,
      y,
      direction: hero ? hero.direction : 'down',
      steps: 0
    },
    dialogue: null,
    heroId: hero ? hero.id : null,
    actors: {},
    screen: freshScreen(),
    hitStop: { left: 0, who: null },
    transition: null,
    cutscene: null,
    emote: null,
    // Standing on a portal when the game starts must not fire it at once.
    ignorePortal: portalAt(project, Math.floor(x), Math.floor(y)) !== null,
    lastCell: `${Math.floor(x)},${Math.floor(y)}`,
    // One seed of its own for the grass, drawn fresh like a battle's.
    wildSeed: seedOf(1 + Math.floor(Math.random() * 0xfffffffe)),
    focus: null,
    flags: startingFlags(project),
    usedChoices: [],
    hp: project.rules.health === 'hearts' ? project.rules.hearts : 0,
    foes: {},
    swing: 0,
    swingWait: 0,
    hurt: 0,
    spark: null,
    standing: true,
    safe: { x, y, direction: hero ? hero.direction : 'down' },
    start: { x, y, direction: hero ? hero.direction : 'down' },
    wet: 0,
    swimming: false,
    riding: null,
    zone: null,
    zoneCard: null,
    notice: null,
    ask: null,
    // A world that is made is not a world that has begun: the title, the slots
    // and the maker of heroes are not the game, and a tune over the title is a
    // tune nobody pressed anything for. `startWorld` and a loaded save are where
    // the music of the place is written down.
    song: null,
    clock: 0,
    bag: startingBag(project),
    // A game begins with the hero alone: the story adds the rest, one chapter
    // at a time, and the party is the list of who walks behind from here on.
    party: hero ? [hero.id] : [],
    line: [],
    lineCell: `${Math.floor(x)},${Math.floor(y)}`,
    purse: startingPurse(project),
    opened: [],
    faced: [],
    fed: {},
    gathered: {},
    bonds: {},
    bondDay: {},
    picked: {},
    paces: {},
    bagOpen: false,
    bagIndex: 0,
    menu: null,
    store,
    hasSave: store ? store.read() !== null : false,
    quests: {},
    minutes: project.time.startHour * 60,
    day: 1,
    clockDay: null,
    energy: farmOf(project).energy,
    crops: {},
    tilled: [],
    home: null,
    journalOpen: false,
    journalIndex: 0,
    journalPage: -1,
    // A book nobody has opened yet has nothing read in it, and the badge is the
    // one place that says so.
    journalRead: [],
    // A world that is made is not a world that has begun: the album is empty
    // until the hero is in it, and the first card is the first person met.
    met: [],
    dossierOpen: false,
    dossierIndex: 0,
    fight: null,
    pause: null,
    heroDoll: null,
    creator: null,
    pick: null,
    slots,
    fileTask: null
  }
}

/** What the hero begins with: every item that says it is already in the bag. */
function startingBag(project: Project): BagEntry[] {
  const bag: BagEntry[] = []
  for (const item of project.items) {
    if (item.start > 0) bag.push({ id: item.id, count: item.start })
  }
  return bag
}

function startingPurse(project: Project): Record<string, number> {
  const purse: Record<string, number> = {}
  if (!project.coins.enabled) return purse
  for (const currency of project.coins.currencies) purse[currency.id] = currency.start
  return purse
}

function characterById(project: Project, id: string): Character | null {
  return here(project).characters.find((c) => c.id === id) ?? null
}

/**
 * The card of a character, wherever it lives in the world: the scene being
 * played first, then every other place. The overworld and the battle both draw
 * a body from this card, so the two can never disagree about who is who.
 */
export function cardById(project: Project, id: string): Character | null {
  const found = characterById(project, id)
  if (found) return found
  for (const place of project.places) {
    const one = place.characters.find((c) => c.id === id)
    if (one) return one
  }
  return null
}

/**
 * The hero's own card, wherever it lives: a world can put the hero in one scene
 * and the walking still has to obey the rule written on that card, in every
 * scene the hero wanders into.
 */
export function heroCard(project: Project, id: string | null): Character | null {
  if (!id) return findHero(project)
  return cardById(project, id) ?? findHero(project)
}

/**
 * The pixels a character blocks with: the sheet's, the doll's, or null for the
 * drawing that comes with the app, which brings its own numbers.
 */
function feetOf(project: Project, character: Character) {
  const sheet = character.sheetId ? findSheet(project, character.sheetId) : null
  if (sheet) return sheet.feet
  return character.doll ? DOLL_FEET : null
}

/**
 * Makes somebody the body the player walks around as.
 *
 * The player takes the body where it stands, so the cell and the facing are the
 * card's. Everything else follows the card by itself: the hero is drawn from the
 * card its id names — its doll, its sheet — and its feet are the sheet's feet
 * when another body is looking for a way past. A ride is dropped, because a
 * saddle is not a body: the mount stays where it was.
 *
 * A card that lives in another place has no cell here, and changing who you are
 * is not changing where you are: the caller then passes the cell the player is
 * already standing in, and only the body changes.
 */
function becomeHero(
  state: GameState,
  project: Project,
  who: Character,
  cell?: { col: number; row: number; direction: Direction }
): void {
  const before = state.heroId
  const at = cell ?? { col: who.x, row: who.y, direction: who.direction }
  state.heroId = who.id
  state.hero.x = at.col + 0.5
  state.hero.y = at.row + FEET_IN_CELL
  state.hero.direction = at.direction
  state.hero.steps = 0
  state.riding = null
  state.swimming = false
  state.wet = 0
  const col = Math.floor(state.hero.x)
  const row = Math.floor(state.hero.y)
  state.lastCell = `${col},${row}`
  // Arriving on a door is not walking into it: the new body leaves the portal
  // alone until the player steps off it and back on.
  state.ignorePortal = portalAt(project, col, row) !== null
  // Where a drowning puts the body back is the dry cell it is standing on now.
  if (!waterHere(project, state, col, row)) {
    state.safe = { x: state.hero.x, y: state.hero.y, direction: state.hero.direction }
  }
  // The line walks behind the hero, so a new body is the head of it: the people
  // who were following keep their order behind the new head, and the body the
  // player was is left standing in the place, where its card was drawn.
  state.party = [who.id, ...state.party.filter((id) => id !== who.id && id !== before)]
  rebuildLine(state, project)
}

/**
 * Can the hero's feet stand here?
 *
 * The answer is pixel work, not a per-tile flag: the feet box is laid over the
 * cells it touches and compared with the mask of each ground and of each
 * character. So you stop where the tree really is, not at the edge of its cell,
 * and you can walk right past the empty half of a rock.
 */
export function canStand(
  project: Project,
  x: number,
  y: number,
  ignore?: string | string[],
  /** True when the hero is on something that floats: water carries it too. */
  floats = false,
  /** The game as it is, when the question is asked about now: a hidden prop is
   *  not in the way. Left out, everything in the world counts, which is what the
   *  editor wants. */
  state?: GameState | null,
  /**
   * Where the one who is moving may walk. Left out, the world decides, which is
   * what every question asked before this existed meant.
   */
  moves: MovesRule = 'both'
): boolean {
  const left = (x - BODY_HALF_WIDTH) * TILE_SIZE
  const right = (x + BODY_HALF_WIDTH) * TILE_SIZE
  const top = (y - BODY_ABOVE) * TILE_SIZE
  const bottom = (y + BODY_BELOW) * TILE_SIZE

  const firstCol = Math.floor(left / TILE_SIZE)
  const lastCol = Math.floor((right - 0.01) / TILE_SIZE)
  const firstRow = Math.floor(top / TILE_SIZE)
  const lastRow = Math.floor((bottom - 0.01) / TILE_SIZE)
  // The ground as the story has it now: a wall that a chapter put where a
  // meadow was stops the hero, and the same cell is the same cell for the walk
  // and for the drawing.
  const map = sceneMap(project, state ?? null)

  for (let row = firstRow; row <= lastRow; row++) {
    for (let col = firstCol; col <= lastCol; col++) {
      // Outside the world there is nothing to stand on.
      if (!inMap(map, col, row)) return false

      const localLeft = left - col * TILE_SIZE
      const localTop = top - row * TILE_SIZE
      const localRight = right - col * TILE_SIZE
      const localBottom = bottom - row * TILE_SIZE

      const ground = tileAt(map, col, row)
      // Water only blocks when the world says so. The rest of the time it is a
      // ground like any other, and what happens in it is the rules' business.
      const water = TILES[ground]?.name === 'Water'
      // Where this one may walk at all. A thing nailed to a post never moves; a
      // fish does not cross the meadow; a person who cannot swim treats water as
      // a wall, whatever the world's own rule says.
      if (moves === 'still') return false
      if (moves === 'land' && water) return false
      if (moves === 'water' && !water) return false
      // A boat is a boat: hull and all of it must be on water, and dry land
      // stops it the way a wall stops the hero. What floats is decided by the
      // mount, not by the water rule, so a lake is a road and a meadow is not.
      if (floats && !water) return false
      // Water keeps its own rules: either you can walk (or swim) on it, and its
      // solid mask does not count, or you cannot go in at all.
      if (water) {
        if (!floats && (project.rules.water === 'block' || project.rules.water === 'warn')) {
          return false
        }
      } else if (
        maskBlocksBox(tileMask(ground), localLeft, localTop, localRight, localBottom)
      ) {
        return false
      }

      const character = characterAt(project, col, row, ignore)
      // A creature that has fallen is not in the way any more: its cell is free.
      const fallen = character !== null && state != null && foeFallen(state, character.id)
      if (
        character &&
        !fallen &&
        CHARACTERS[character.kind].solid &&
        (!state || isVisible(state, character))
      ) {
        if (
          maskBlocksBox(
            characterMask(character.kind, feetOf(project, character)),
            localLeft,
            localTop,
            localRight,
            localBottom
          )
        ) {
          return false
        }
      }
    }
  }
  return true
}

// ----------------------------------- The bag ----------------------------------

/** The definition of an item, or null when the project has no such thing. */
export function itemById(project: Project, id: string): Item | null {
  return project.items.find((item) => item.id === id) ?? null
}

/**
 * The rows of the bag, in the order they are shown: the ordinary pocket first,
 * then the quest one. The order comes from the project, not from the pickup, so
 * the list does not jump about while you play.
 */
export function bagRows(state: GameState, project: Project): BagEntry[] {
  const rows: BagEntry[] = []
  for (const pocket of ['bag', 'quest'] as Pocket[]) {
    for (const item of project.items) {
      if (item.pocket !== pocket) continue
      const entry = state.bag.find((one) => one.id === item.id)
      if (entry && entry.count > 0) rows.push(entry)
    }
  }
  return rows
}

/** How many kinds of ordinary item are in the bag, and how many fit. */
export function bagLoad(state: GameState, project: Project): { used: number; total: number } {
  const used = state.bag.filter((entry) => {
    const item = itemById(project, entry.id)
    return item !== null && item.pocket === 'bag' && entry.count > 0
  }).length
  return { used, total: project.bag.capacity }
}

/**
 * Puts something in the bag. 'full' means there was no room for a new kind of
 * thing; a thing you already have always fits, and quest things never take a
 * slot at all.
 */
export function addItem(
  state: GameState,
  project: Project,
  id: string,
  count = 1
): 'ok' | 'full' | 'unknown' {
  const item = itemById(project, id)
  if (!item) return 'unknown'
  const entry = state.bag.find((one) => one.id === id)
  if (entry) {
    entry.count += Math.max(1, Math.round(count))
    return 'ok'
  }
  if (item.pocket === 'bag' && bagLoad(state, project).used >= project.bag.capacity) {
    return 'full'
  }
  state.bag.push({ id, count: Math.max(1, Math.round(count)) })
  return 'ok'
}

/** Takes one away, and forgets the row when the last one goes. */
function removeOne(state: GameState, id: string): void {
  const entry = state.bag.find((one) => one.id === id)
  if (!entry) return
  entry.count -= 1
  if (entry.count <= 0) state.bag = state.bag.filter((one) => one.id !== id)
  const rows = state.bag.length
  if (state.bagIndex >= rows) state.bagIndex = Math.max(0, rows - 1)
}

// --------------------------------- Quests -----------------------------------

/** Where an errand is, right now. A quest nobody has offered is "offered". */
export function questStateOf(state: GameState, quest: Quest): QuestState {
  return state.quests[quest.id] ?? 'offered'
}

/** The errand a character hands out. Only the first one counts. */
export function questByGiver(project: Project, id: string): Quest | null {
  return project.quests.find((quest) => quest.giverId === id) ?? null
}

/** True when the hero is carrying enough of what an errand asks for. */
export function questHasItems(state: GameState, quest: Quest): boolean {
  if (!quest.itemId) return false
  const entry = state.bag.find((one) => one.id === quest.itemId)
  return entry !== undefined && entry.count >= quest.count
}

/**
 * The chapter the player is in: the last one whose chapters before it have all
 * ended. A chapter ends on what its `done` asks — an errand, a flag — and a
 * thread written before chapters existed ends on nothing, which opens the next
 * at once. A world with no chapters answers null, and nothing changes.
 *
 * This is the whole of what a chapter does in a game: it names where the story
 * has got to. The doors, the people and the errands are gated one by one, as
 * they always were.
 */
export function openChapter(state: GameState, project: Project): Chain | null {
  let open: Chain | null = null
  for (const chain of project.chains) {
    if (open && !gateHolds(state, open.done ?? { mode: 'all', tests: [] })) break
    open = chain
  }
  return open
}

/**
 * Looks at the world and moves the errands that have been satisfied by walking
 * or by carrying: the ones settled by a conversation are settled there.
 */
export function refreshQuests(state: GameState, project: Project): void {
  for (const quest of project.quests) {
    if (questStateOf(state, quest) !== 'active') continue
    if (quest.kind === 'find' && questHasItems(state, quest)) {
      state.quests[quest.id] = 'ready'
    } else if (quest.kind === 'visit') {
      // A walk happens in a scene. An errand written before the field existed names
      // none, and keeps the old reading — the cell of whichever map the player is
      // in — because a game already in someone's hands must not change under it.
      const rightScene = !quest.placeId || quest.placeId === state.placeId
      if (
        rightScene &&
        Math.floor(state.hero.x) === quest.col &&
        Math.floor(state.hero.y) === quest.row
      ) {
        state.quests[quest.id] = 'ready'
      }
    }
  }
}

/** Takes a number of things out of the bag, and forgets the row. */
function takeItems(state: GameState, id: string, count: number): void {
  const entry = state.bag.find((one) => one.id === id)
  if (!entry) return
  entry.count -= Math.max(1, count)
  if (entry.count <= 0) state.bag = state.bag.filter((one) => one.id !== id)
  state.bagIndex = Math.min(state.bagIndex, Math.max(0, state.bag.length - 1))
}

/**
 * The name a neighbour says under the box: their own when the maker gave them one,
 * the name of the sheet they wear, and only then what kind of thing they are. A
 * piazza of five people called "Farmer" is a piazza of nobody.
 */
function spokenName(project: Project, who: Character): string {
  return nameOf(project, who)
}

/** Puts a line in the box, under the name of one character. */
function speak(state: GameState, project: Project, who: Character, lines: string[]): boolean {
  if (!lines.length) return false
  state.dialogue = {
    speaker: spokenName(project, who),
    kind: who.kind,
    lines: [...lines],
    index: 0
  }
  return true
}

/**
 * What a giver says, which depends on how far the errand has got: the offer, the
 * reminder, or the thanks and the reward. Returns false when there is nothing to
 * say, so the caller can fall back to the character's own lines.
 */
function talkQuest(state: GameState, project: Project, quest: Quest): boolean {
  const who = characterById(project, quest.giverId)
  if (!who) return false
  const now = questStateOf(state, quest)

  if (now === 'done') return false
  if (now === 'offered') {
    state.quests[quest.id] = 'active'
    return speak(state, project, who, quest.offer)
  }
  if (now === 'ready') return closeQuest(state, project, quest)
  // Active: a fetch is settled here, because the things change hands.
  if (quest.kind === 'fetch' && questHasItems(state, quest)) {
    return closeQuest(state, project, quest)
  }
  return speak(state, project, who, quest.remind)
}

/** The end: the things are handed over, the reward is given, the thanks said. */
function closeQuest(state: GameState, project: Project, quest: Quest): boolean {
  const who = characterById(project, quest.giverId)
  if (!who) return false

  const info = QUEST_KINDS[quest.kind]
  if (info.handsOver && quest.itemId) takeItems(state, quest.itemId, quest.count)

  if (quest.reward && quest.reward.itemId) {
    const result = addItem(state, project, quest.reward.itemId, quest.reward.count)
    // A full bag is not the end of an errand: the reward waits, and so does the
    // quest, which stays "ready" for the next conversation.
    if (result === 'full') {
      tell(state, t('Your bag is full.'))
      return true
    }
    if (result === 'unknown') return false
    const item = itemById(project, quest.reward.itemId)
    if (item) {
      tell(
        state,
        quest.reward.count > 1
          ? t('You found {count} × {name}.', { count: quest.reward.count, name: item.name })
          : t('You found {name}.', { name: item.name })
      )
    }
  } else if (quest.reward && quest.reward.currencyId) {
    const currency = project.coins.currencies.find((one) => one.id === quest.reward?.currencyId)
    if (currency) {
      state.purse[currency.id] = (state.purse[currency.id] ?? 0) + quest.reward.count
      tell(state, t('You found {count} {name}.', { count: quest.reward.count, name: currency.name }))
    }
  }

  state.quests[quest.id] = 'done'
  return speak(state, project, who, quest.done.length ? quest.done : [t('Thank you.')])
}

/**
 * How long a growing thing takes to give again, in seconds of play.
 *
 * The hours are hours of the world, so the answer follows the clock the project
 * asked for: a day of `daySeconds` when the game keeps its own time, a real
 * hour for each hour when it follows the clock of the machine, and a day of ten
 * minutes when there is no clock at all, which is what a world with no clock
 * still feels like.
 */
/** How long an hour of the world lasts, in seconds of play. */
export function secondsPerWorldHour(project: Project): number {
  const time = project.time
  if (time.mode === 'game') return Math.max(30, time.daySeconds) / 24
  if (time.mode === 'real') return 3600
  return DEFAULT_TIME.daySeconds / 24
}

export function regrowSeconds(project: Project, hours: number): number {
  if (!(hours > 0)) return 0
  return hours * secondsPerWorldHour(project)
}

/** True when a growing thing has something to give right now. */
export function isRipe(state: GameState, project: Project, character: Character): boolean {
  if (!character.gives) return false
  const wait = regrowSeconds(project, character.regrow)
  if (wait <= 0) return !state.opened.includes(character.id)
  const picked = state.picked[character.id]
  return picked === undefined || state.clock - picked >= wait
}

/**
 * The hours left before a picked thing is ready again, rounded up. Zero when
 * there is nothing to wait for: something never picked, or something that only
 * gives once.
 */
export function hoursLeft(state: GameState, project: Project, character: Character): number {
  const wait = regrowSeconds(project, character.regrow)
  const picked = state.picked[character.id]
  if (wait <= 0 || picked === undefined) return 0
  const left = wait - (state.clock - picked)
  if (left <= 0) return 0
  return Math.max(1, Math.ceil(left / secondsPerWorldHour(project)))
}

/**
 * Pressing the action key in front of a chest, a crate, a crop or a gem.
 * Returns false when there is nothing to take, so the caller can fall back to
 * talking, which is how a field that is still growing says so in its own words.
 */
export function takeGift(state: GameState, project: Project, character: Character): boolean {
  const gift = character.gives
  // An animal gives the morning after a meal, and only then: the field of a gift
  // on a cow is what it has to give, not something to take at once.
  if (!gift || CHARACTERS[character.kind].animal === true) return false
  if (!isRipe(state, project, character)) return false

  if (gift.itemId) {
    const item = itemById(project, gift.itemId)
    if (!item) return false
    const result = addItem(state, project, item.id, gift.count)
    if (result === 'full') {
      tell(state, t('Your bag is full.'))
      return true
    }
    if (result === 'unknown') return false
    rememberPick(state, character)
    tell(
      state,
      gift.count > 1
        ? t('You found {count} × {name}.', { count: gift.count, name: item.name })
        : t('You found {name}.', { name: item.name })
    )
    return true
  }

  if (gift.currencyId && project.coins.enabled) {
    const currency = project.coins.currencies.find((one) => one.id === gift.currencyId)
    if (!currency) return false
    state.purse[currency.id] = (state.purse[currency.id] ?? 0) + gift.count
    rememberPick(state, character)
    tell(state, t('You found {count} {name}.', { count: gift.count, name: currency.name }))
    return true
  }

  return false
}

/**
 * Writes down that a gift was taken: for good for a chest, with the hour for
 * something that grows back.
 */
function rememberPick(state: GameState, character: Character): void {
  if (character.regrow > 0) state.picked[character.id] = state.clock
  else state.opened.push(character.id)
}

export function openBag(state: GameState): void {
  // The album is a screen of its own: a bag over a card would be two windows at
  // once, and the card would still be there when the bag closed.
  if (state.dossierOpen) return
  state.bagOpen = true
  state.bagIndex = 0
}

export function closeBag(state: GameState): void {
  state.bagOpen = false
  state.bagIndex = 0
}

/** Moves the cursor, wrapping at the ends like every menu of that era. */
export function moveBagCursor(state: GameState, project: Project, delta: number): void {
  const rows = bagRows(state, project)
  if (!rows.length) {
    state.bagIndex = 0
    return
  }
  state.bagIndex = (state.bagIndex + delta + rows.length) % rows.length
}

/**
 * Uses what the cursor is on. A quest thing never works here: the game says so,
 * because a silent refusal is how a game feels broken.
 */
export function useBagItem(state: GameState, project: Project): boolean {
  const rows = bagRows(state, project)
  const entry = rows[state.bagIndex]
  if (!entry) return false
  const item = itemById(project, entry.id)
  if (!item) return false

  if (item.effect === 'heal') {
    if (project.rules.health !== 'hearts') {
      tell(state, t('You cannot use it now.'))
      return true
    }
    if (state.hp >= project.rules.hearts) {
      tell(state, t('You do not need it.'))
      return true
    }
    state.hp += 1
    removeOne(state, item.id)
    tell(state, item.lines[0] ?? t('You feel better.'))
    return true
  }

  if (item.effect === 'message') {
    const lines = item.lines.length ? item.lines : [t('Nothing happens.')]
    state.dialogue = { speaker: item.name, kind: 'item', lines: [...lines], index: 0 }
    state.bagOpen = false
    return true
  }

  tell(state, t('You cannot use it now.'))
  return true
}

/**
 * One key, while the bag is open. Everything is swallowed on purpose: the hero
 * must not walk behind the list, and a menu that leaks keystrokes feels broken.
 */
export function bagKey(state: GameState, project: Project, code: string): boolean {
  if (!state.bagOpen) return false
  switch (code) {
    case 'ArrowUp':
    case 'KeyW':
    case 'ArrowLeft':
    case 'KeyA':
      moveBagCursor(state, project, -1)
      return true
    case 'ArrowDown':
    case 'KeyS':
    case 'ArrowRight':
    case 'KeyD':
      moveBagCursor(state, project, 1)
      return true
    case 'Enter':
    case 'NumpadEnter':
    case 'Space':
    case 'KeyE':
      useBagItem(state, project)
      return true
    case 'KeyX':
    case 'Delete':
    case 'Backspace':
      dropBagItem(state, project)
      return true
    case 'KeyI':
    case 'Escape':
      closeBag(state)
      return true
    default:
      return true
  }
}

/** Throws one away. Quest things stay: they are the point of the quest. */
export function dropBagItem(state: GameState, project: Project): boolean {
  const rows = bagRows(state, project)
  const entry = rows[state.bagIndex]
  if (!entry) return false
  const item = itemById(project, entry.id)
  if (!item) return false
  if (item.pocket === 'quest') {
    tell(state, t('You cannot drop that.'))
    return true
  }
  removeOne(state, item.id)
  tell(state, t('You dropped {name}.', { name: item.name }))
  return true
}

// --------------------------- The menu of the game ----------------------------
// Start opens a small menu: the bag, the journal, saving and loading, and back
// to the game. Saves are written when the player says so, in one of three slots,
// the way a handheld asked before it wrote to the cartridge, but the automatic
// save keeps doing its job, so "continue" always works.

export type PauseChoice = 'bag' | 'journal' | 'save' | 'load' | 'close'

export function pauseEntries(state: GameState, project: Project): PauseChoice[] {
  const entries: PauseChoice[] = ['bag']
  if (project.journal.enabled) entries.push('journal')
  entries.push('save')
  if (hasAnySave(state)) entries.push('load')
  entries.push('close')
  return entries
}

/** True when a player wrote a save by hand: there is something to choose. */
export function hasSlotSave(state: GameState): boolean {
  if (!state.slots) return false
  for (let slot = 0; slot < SAVE_SLOTS; slot += 1) {
    if (state.slots.read(slot)) return true
  }
  return false
}

/** True when there is anything at all to load: the automatic save, or a slot. */
export function hasAnySave(state: GameState): boolean {
  return state.hasSave || hasSlotSave(state)
}

/** Wraps a cursor around a list, the way every menu of that era did. */
function wrapCursor(index: number, delta: number, count: number): number {
  if (count <= 0) return 0
  return (((index + delta) % count) + count) % count
}

export function openPause(state: GameState, _project?: Project): boolean {
  if (state.pause || state.pick) return false
  if (state.menu || state.dialogue || state.cutscene || state.transition) return false
  state.pause = { index: 0 }
  state.bagOpen = false
  closeJournal(state)
  state.dossierOpen = false
  state.hero.steps = Math.round(state.hero.steps)
  return true
}

export function closePause(state: GameState): void {
  state.pause = null
  state.pick = null
}

export function pauseMove(state: GameState, project: Project, delta: number): void {
  const run = state.pause
  if (!run || delta === 0) return
  run.index = wrapCursor(run.index, delta, pauseEntries(state, project).length)
}

/** One key on the menu. Everything is swallowed: a menu must not leak keys. */
export function pauseKey(state: GameState, project: Project, code: string): boolean {
  if (!state.pause) return false
  switch (code) {
    case 'ArrowUp':
    case 'KeyW':
      pauseMove(state, project, -1)
      return true
    case 'ArrowDown':
    case 'KeyS':
      pauseMove(state, project, 1)
      return true
    case 'Enter':
    case 'NumpadEnter':
    case 'Space':
    case 'KeyE':
      pauseChoose(state, project)
      return true
    case 'Escape':
    case 'KeyM':
    // The pad on the glass has one button for the bag and for going back: in
    // the menu it closes, in the world it opens the bag.
    case 'KeyI':
      closePause(state)
      return true
    default:
      return true
  }
}

export function pauseChoose(state: GameState, project: Project): boolean {
  const run = state.pause
  if (!run) return false
  const choice = pauseEntries(state, project)[run.index] ?? 'close'
  if (choice === 'bag') {
    closePause(state)
    openBag(state)
    return true
  }
  if (choice === 'journal') {
    closePause(state)
    openJournal(state, project)
    return true
  }
  if (choice === 'save') return openPick(state, 'save')
  if (choice === 'load') return openPick(state, 'load')
  closePause(state)
  return true
}

/** How many rows the slot screen has: the slots, then the file. */
export const PICK_ROWS = SAVE_SLOTS + 1

export function openPick(state: GameState, mode: PickRun['mode']): boolean {
  // Writing needs somewhere to write: a world without slots has the automatic
  // save and nothing else.
  if (mode === 'save' && !state.slots) return false
  state.pick = { mode, index: 0 }
  return true
}

export function pickMove(state: GameState, delta: number): void {
  const run = state.pick
  if (!run || delta === 0) return
  run.index = wrapCursor(run.index, delta, PICK_ROWS)
}

/** What each row of the slot screen shows: the save, or nothing. */
export function pickRows(state: GameState): Array<{ slot: number; data: SaveData | null }> {
  const rows: Array<{ slot: number; data: SaveData | null }> = []
  for (let slot = 0; slot < SAVE_SLOTS; slot += 1) {
    rows.push({ slot, data: state.slots ? state.slots.read(slot) : null })
  }
  return rows
}

export function pickKey(state: GameState, project: Project, code: string): boolean {
  const run = state.pick
  if (!run) return false
  switch (code) {
    case 'ArrowUp':
    case 'KeyW':
      pickMove(state, -1)
      return true
    case 'ArrowDown':
    case 'KeyS':
      pickMove(state, 1)
      return true
    case 'Enter':
    case 'NumpadEnter':
    case 'Space':
    case 'KeyE':
      pickConfirm(state, project)
      return true
    case 'Escape':
    case 'KeyM':
    case 'Backspace':
      state.pick = null
      return true
    default:
      return true
  }
}

export function pickConfirm(state: GameState, project: Project): boolean {
  const run = state.pick
  if (!run) return false
  // The last row is the file: only the page can do that, so it is asked for.
  if (run.index >= SAVE_SLOTS) {
    state.fileTask = run.mode
    state.pick = null
    state.pause = null
    return true
  }
  if (run.mode === 'save') return saveToSlot(state, project, run.index)
  return loadFromSlot(state, project, run.index)
}

/** Writes a save where the player pointed, and says so. */
export function saveToSlot(state: GameState, _project: Project, slot: number): boolean {
  if (!state.slots) return false
  try {
    state.slots.write(slot, captureSave(state))
  } catch {
    tell(state, t('The game could not be saved.'))
    return false
  }
  state.pick = null
  state.pause = null
  tell(state, t('The game is saved.'))
  return true
}

export function loadFromSlot(state: GameState, project: Project, slot: number): boolean {
  const data = state.slots ? state.slots.read(slot) : null
  if (!data) {
    tell(state, t('That slot is empty.'))
    return false
  }
  return resumeFrom(state, project, data)
}

/**
 * Puts a save back into a running game and closes every screen on the way. It
 * is the same thing "continue" does at the menu, minus the black.
 */
export function resumeFrom(state: GameState, project: Project, data: SaveData | null): boolean {
  if (!applySave(state, project, data)) return false
  state.pause = null
  state.pick = null
  state.menu = null
  state.fileTask = null
  // A save does not carry a song: a loaded game hums the song of the place
  // the hero was standing in, or the theme of the world.
  state.song = placeSong(project)
  tell(state, t('Loaded.'))
  return true
}

// --------------------------------- The farm ----------------------------------
// A crop that somebody planted. The seed decides what it becomes and how long it
// takes; the day decides how far along it is. Nothing here is in the project:
// a field is a fact about this game, not about the world.

export interface Crop {
  /** The seed that was planted, by item id: it names the days and the picture. */
  seedId: string
  /** What it gives when it is ripe. */
  itemId: string
  /** Days it has grown. It stops at the days the seed asks for. */
  grown: number
  /** The day it was last watered: the morning after, it grows. */
  watered: number
}

/** The key of one planted cell: a field is per place, and a place has a floor. */
export function cropKey(placeId: string, col: number, row: number): string {
  return `${placeId}:${col},${row}`
}

/**
 * What the ground of a cell is right now: the tile the author painted, or soil
 * when a hoe has been over it. The map itself is never changed by playing.
 */
export function groundAt(project: Project, state: GameState, col: number, row: number): number {
  if (state.tilled.includes(cropKey(state.placeId, col, row))) return TILE_INDEX.soil
  return tileAt(sceneMap(project, state), col, row)
}

/**
 * The map of a place with the ground the story gives it now.
 *
 * A place can carry other grounds, each one good while its own condition holds
 * (`Place.groundOverrides`): the town before the fire and the town after it are
 * one place, one list of people and one set of doors, drawn on two grounds. The
 * rule of the document is the rule here — the last override that holds wins, and
 * with none holding the painted map comes back untouched — because this is the
 * same `placeMap`, asked with the story as it stands.
 *
 * Everything that reads a cell of the world comes through here: the walk, the
 * landing after a door, the wild grass, the line of sight and the drawing. A
 * ground the hero can see and cannot cross is a place drawn twice.
 */
export function sceneMap(
  project: Project,
  state: GameState | null,
  place: Place = here(project)
): GameMap {
  // No game in hand is the editor asking: the desk draws and paints the ground
  // it is painting, so the map itself is the answer.
  if (!state) return place.map
  return placeMap(place, (when) => gateHolds(state, when))
}

/**
 * Is there water under this cell, with the ground the story gives it now?
 *
 * The rule of the water is a rule about a ground, so it reads the ground through
 * the same door as the walk: a chapter that floods the meadow floods it for the
 * swimmer, for the boat waiting on it and for the hero who drowns in it.
 */
export function waterHere(
  project: Project,
  state: GameState | null,
  col: number,
  row: number
): boolean {
  return isWaterAt(project, col, row, here(project), sceneMap(project, state))
}

/** One cell of the place in hand, with the ground the story gives it now. */
export function tileHere(
  project: Project,
  state: GameState | null,
  col: number,
  row: number
): number {
  if (!state) return placeTileAt(here(project), () => false, col, row)
  return placeTileAt(here(project), (when) => gateHolds(state, when), col, row)
}

/** How many days a crop takes: the seed says, and one is the floor. */
export function cropDays(project: Project, crop: Crop): number {
  const seed = itemById(project, crop.seedId)
  return Math.max(1, Math.min(MAX_SEASON_DAYS, seed?.days ?? 1))
}

/** What a planted thing looks like: a sprout, a plant, or something to pick. */
export function cropStage(project: Project, crop: Crop): 0 | 1 | 2 {
  const days = cropDays(project, crop)
  const grown = Math.max(0, Math.min(days, crop.grown))
  if (grown <= 0) return 0
  return grown >= days ? 2 : 1
}

/** True when a crop is ready: the day it was planted plus its days have come. */
export function cropRipe(project: Project, crop: Crop): boolean {
  return cropStage(project, crop) === 2
}

/** The first thing in the bag that does a job: the seeds, the can, the hoe. */
export function firstJob(project: Project, state: GameState, job: ItemJob): Item | null {
  for (const entry of state.bag) {
    const item = itemById(project, entry.id)
    if (item && item.job === job && entry.count > 0) return item
  }
  return null
}

/**
 * Takes the cost of a job out of the day, and puts the hero to bed when the last
 * of it is gone. The job happens either way: the last swing of a hoe is still a
 * swing, and Harvest Moon was never cruel about it.
 */
function spendEnergy(state: GameState, project: Project, cost: number): void {
  if (!farmOf(project).enabled || farmOf(project).energy <= 0) return
  state.energy = Math.max(0, state.energy - Math.max(0, cost))
  if (state.energy <= 0) beginSleep(state, project, true)
}

/**
 * The night: the crops grow a step, the energy comes back, and the day number
 * turns over. `slept` is true for a bed (a full night, the hero wakes at home)
 * and false for midnight (the hero stayed up, and gets half of it back).
 */
export function nextDay(state: GameState, project: Project, slept: boolean): void {
  const previous = state.day
  state.day = previous + 1
  const needsWater = farmOf(project).enabled && farmOf(project).water
  for (const crop of Object.values(state.crops)) {
    // A crop grows on a morning it was watered the day before. With the water
    // rule off, every morning feeds it.
    if (!needsWater || crop.watered === previous) crop.grown += 1
    crop.watered = 0
  }
  const farm = farmOf(project)
  const full = farm.enabled ? farm.energy : 0
  state.energy = full > 0 ? (slept ? full : Math.max(1, Math.round(full / 2))) : 0
  state.minutes = slept ? 6 * 60 : 0
  const home = state.home
  if (slept && home) land(state, project, home.x, home.y, 'down', home.placeId)
  saveNow(state)
}

/**
 * The screen goes black and the hero wakes up in the morning: in bed when they
 * slept, at home when they were worn out. One transition for both, because the
 * two are the same thing to a player: the day is over.
 */
function beginSleep(state: GameState, project: Project, faint: boolean): void {
  if (!farmOf(project).enabled) return
  if (state.transition) return
  state.transition = {
    transition: 'fade-black',
    phase: 'out',
    elapsed: 0,
    half: faint ? 0.55 : 0.45,
    toCol: Math.floor(state.hero.x),
    toRow: Math.floor(state.hero.y),
    toDirection: 'down',
    sceneId: null,
    placeId: null,
    card: faint ? t('You are worn out.') : null,
    fight: null,
    song: null,
    sleep: true
  }
}

/**
 * Sleeping in a bed: the floor beside it becomes home for the next mornings.
 * A world that turned beds off has furniture, not a place to sleep.
 */
export function sleepInBed(state: GameState, project: Project): boolean {
  const farm = farmOf(project)
  if (!farm.enabled || !farm.bed) return false
  if (state.transition || state.dialogue || state.cutscene) return false
  beginSleep(state, project, false)
  state.home = { placeId: state.placeId, x: Math.floor(state.hero.x), y: Math.floor(state.hero.y) }
  return true
}

/**
 * The action key on a field: whatever the cell in front of the hero asks for.
 * Returns false when there is nothing to do there, so the rest of the action key
 * (talking, opening a chest, the water rule) still happens.
 */
export function farmAction(state: GameState, project: Project): boolean {
  if (!farmOf(project).enabled) return false
  if (state.transition || state.dialogue) return false
  const [col, row] = cellInFront(state.hero)
  const map = here(project).map
  if (!inMap(map, col, row)) return false
  const key = cropKey(state.placeId, col, row)
  const crop = state.crops[key]
  const ground = groundAt(project, state, col, row)

  if (crop) {
    if (cropRipe(project, crop)) {
      const item = itemById(project, crop.itemId)
      if (!item) return false
      const result = addItem(state, project, item.id, 1)
      if (result === 'full') {
        tell(state, t('Your bag is full.'))
        return true
      }
      if (result === 'unknown') return false
      delete state.crops[key]
      spendEnergy(state, project, farmOf(project).harvestCost)
      tell(state, t('You picked {name}.', { name: item.name }))
      return true
    }
    if (!farmOf(project).water) {
      tell(state, t('It is still growing.'))
      return true
    }
    const can = firstJob(project, state, 'can')
    if (crop.watered === state.day) {
      tell(state, t('It has been watered today.'))
      return true
    }
    if (!can) {
      tell(state, t('It needs water, and you have no can.'))
      return true
    }
    crop.watered = state.day
    spendEnergy(state, project, farmOf(project).waterCost)
    tell(state, t('You water it.'))
    return true
  }

  if (ground === TILE_INDEX.soil) {
    const seed = firstJob(project, state, 'seed')
    if (!seed || !seed.plants) {
      tell(state, t('Tilled soil. Plant a seed here.'))
      return true
    }
    const grows = itemById(project, seed.plants)
    if (!grows) return false
    removeOne(state, seed.id)
    state.crops[key] = { seedId: seed.id, itemId: grows.id, grown: 0, watered: 0 }
    tell(state, t('You plant {name}.', { name: seed.name }))
    return true
  }

  if (ground === GRASS) {
    const hoe = firstJob(project, state, 'hoe')
    if (!hoe) return false
    if (state.tilled.includes(key)) return false
    state.tilled.push(key)
    spendEnergy(state, project, farmOf(project).hoeCost)
    tell(state, t('You turn the soil.'))
    return true
  }

  return false
}

// --------------------------- The clock and the journal -----------------------

/**
 * Moves the hour of the world. With the clock of the machine the world follows
 * the machine, the way a cartridge with a battery in it did. With the clock of
 * the game a whole day takes `daySeconds`, day and night in one sitting.
 *
 * The wall clock is passed in so the tests can decide what time it is.
 */
export function advanceClock(
  state: GameState,
  project: Project,
  seconds: number,
  wall?: Date
): void {
  const time = project.time
  if (time.mode === 'off') return
  if (time.mode === 'game') {
    const step = (seconds * 1440) / Math.max(30, time.daySeconds)
    const next = state.minutes + step
    state.minutes = next % 1440
    // Midnight turns the day over: the crops grow and the morning finds the
    // hero awake, with half the energy a night would have given. A world that
    // turned the rule off keeps counting the hours instead.
    // A world of the fields turns the day at midnight when its rules say so. A
    // world with no farm still counts its days, so that a friendship and the
    // journal have a morning to talk about: midnight is its only end.
    const turnsAtMidnight = farmOf(project).enabled ? farmOf(project).midnight : true
    if (next >= 1440 && turnsAtMidnight) {
      nextDay(state, project, false)
    }
    return
  }
  const now = wall ?? new Date()
  // Midnight of the machine is midnight all the same: a farm that counts its
  // days has to see the date change, or its field would never grow while the
  // player keeps the clock of the computer.
  const key = `${now.getFullYear()}-${now.getMonth()}-${now.getDate()}`
  const turnsAtMidnight = farmOf(project).enabled ? farmOf(project).midnight : true
  if (!state.clockDay) state.clockDay = key
  else if (state.clockDay !== key) {
    state.clockDay = key
    if (turnsAtMidnight) nextDay(state, project, false)
  }
  state.minutes =
    now.getHours() * 60 + now.getMinutes() + now.getSeconds() / 60 + now.getMilliseconds() / 60000
}

/** Which part of the day it is right now, for the light and the journal. */
export function currentPhase(state: GameState): DayPhase {
  return dayPhase(state.minutes / 60)
}

/** The hour as a clock face, in twenty fours: "09:05". */
export function clockText(minutes: number): string {
  const total = ((Math.floor(minutes) % 1440) + 1440) % 1440
  const hour = Math.floor(total / 60)
  const minute = total % 60
  return (hour < 10 ? '0' : '') + hour + ':' + (minute < 10 ? '0' : '') + minute
}

/**
 * One row of the journal: an errand the player has taken on, or a page of the
 * book whose gate holds. Both have an id and a title, which is all the screen
 * and the badge need; what tells them apart is the `kind`.
 */
export type JournalEntry =
  | { kind: 'quest'; id: string; title: string; quest: Quest }
  | { kind: 'page'; id: string; title: string; page: JournalPage }

/**
 * The most ids the journal remembers as read. It is a list and not a counter:
 * a page already opened never comes back as news. The ceiling is above any book
 * a world of this size could hold, and a save from elsewhere is cut to it.
 */
export const MAX_JOURNAL_READ = 1000

export function openJournal(state: GameState, project: Project): boolean {
  if (!project.journal.enabled) return false
  if (state.bagOpen || state.dialogue || state.menu) return false
  if (state.dossierOpen) return false
  if (state.cutscene || state.transition) return false
  state.journalOpen = true
  state.journalPage = -1
  const entries = journalEntries(state, project)
  // The cursor starts on the first entry nobody has read, which is where the
  // badge was pointing: a book of a hundred and sixty-one pages opens on the
  // one that is new, not on the first one ever written. A book read through
  // opens at the top, as it always did.
  const firstUnread = entries.findIndex((entry) => !state.journalRead.includes(entry.id))
  state.journalIndex = firstUnread > 0 ? firstUnread : 0
  // Opening the book is reading it: every entry the page is showing is marked,
  // so the badge goes away now and never comes back for the same name. What a
  // gate opens later is new again, which is the whole point of the star.
  const read = [...state.journalRead]
  for (const entry of entries) {
    if (!read.includes(entry.id)) read.push(entry.id)
    if (read.length >= MAX_JOURNAL_READ) break
  }
  state.journalRead = read.slice(-MAX_JOURNAL_READ)
  return true
}

export function closeJournal(state: GameState): void {
  state.journalOpen = false
  state.journalIndex = 0
  state.journalPage = -1
}

/**
 * What the journal has to say: the errands that have been taken on, the ones
 * waiting to be closed first, then the ones that are done, and after them the
 * pages of the book whose gate holds, in the order the file writes them. What
 * has not been offered yet is not the player's business, and neither is a page
 * whose moment has not come.
 */
export function journalEntries(state: GameState, project: Project): JournalEntry[] {
  const taken: Quest[] = []
  const ready: Quest[] = []
  const done: Quest[] = []
  for (const quest of project.quests) {
    const now = questStateOf(state, quest)
    if (now === 'active') taken.push(quest)
    else if (now === 'ready') ready.push(quest)
    else if (now === 'done') done.push(quest)
  }
  const entries: JournalEntry[] = [...ready, ...taken, ...done].map((quest) => ({
    kind: 'quest' as const,
    id: quest.id,
    title: quest.name,
    quest
  }))
  for (const page of project.journal.pages ?? []) {
    if (!checkCondition(state, page.when)) continue
    entries.push({ kind: 'page', id: page.id, title: page.title, page })
  }
  return entries
}

/** The entries the player has not opened the journal on: the badge shows for these. */
export function unreadJournal(state: GameState, project: Project): JournalEntry[] {
  return journalEntries(state, project).filter((one) => !state.journalRead.includes(one.id))
}

/**
 * Whether the bar of the game draws the book and its star: the journal has to be
 * on, the author has to have asked for the badge, and something on the page has
 * to be unread.
 */
export function journalHasNews(state: GameState, project: Project): boolean {
  if (!project.journal.enabled || !project.journal.badge) return false
  return unreadJournal(state, project).length > 0
}

/**
 * One key while the journal is open.
 *
 * The list moves and closes as it always did, and the action key opens the page
 * under the cursor instead of closing when that row is a page of the book. While
 * a page is being read the arrows turn its text a page at a time, Escape goes
 * back to the list, and J closes the journal — the keys of the screen never
 * change meaning under the player without a line on the screen saying so.
 */
export function journalKey(state: GameState, project: Project, code: string): boolean {
  if (!state.journalOpen) return false
  const rows = journalEntries(state, project)
  // A page whose gate closed while the journal was open takes its row with it:
  // the cursor is brought back inside the list instead of pointing at nothing.
  if (rows.length) state.journalIndex = Math.min(state.journalIndex, rows.length - 1)
  else state.journalIndex = 0
  const chosen = rows[state.journalIndex] ?? null
  if (state.journalPage >= 0 && chosen?.kind === 'page') {
    switch (code) {
      case 'ArrowUp':
      case 'KeyW':
      case 'ArrowLeft':
      case 'KeyA':
        state.journalPage = Math.max(0, state.journalPage - 1)
        return true
      case 'ArrowDown':
      case 'KeyS':
      case 'ArrowRight':
      case 'KeyD':
      case 'Enter':
      case 'Space':
        state.journalPage += 1
        return true
      case 'Escape':
        // Back to the list, without closing the book.
        state.journalPage = -1
        return true
      case 'KeyJ':
        closeJournal(state)
        return true
      default:
        return true
    }
  }
  switch (code) {
    case 'ArrowUp':
    case 'KeyW':
      if (rows.length) state.journalIndex = (state.journalIndex - 1 + rows.length) % rows.length
      state.journalPage = -1
      return true
    case 'ArrowDown':
    case 'KeyS':
      if (rows.length) state.journalIndex = (state.journalIndex + 1) % rows.length
      state.journalPage = -1
      return true
    case 'Enter':
    case 'Space':
      // A page is something to read; an errand has already said everything it
      // has to say on the row itself, so the key closes the journal as before.
      if (chosen?.kind === 'page') {
        state.journalPage = 0
        return true
      }
      closeJournal(state)
      return true
    case 'KeyJ':
    case 'Escape':
      closeJournal(state)
      return true
    default:
      return true
  }
}

// ------------------------------ The album of people ---------------------------

/**
 * Somebody has been met: the card appears and keeps the place it took, because
 * the album is read in the order the story introduced its people.
 *
 * The hero is not in the book — you are the one reading it — and neither is a
 * chest, a horse or a lamp: `meet` keeps the people and lets the rest go by, so
 * every caller can ask it about whatever the hero has just come across.
 */
export function meet(state: GameState, who: Character): boolean {
  if (!isPerson(who.kind)) return false
  if (who.id === state.heroId) return false
  const key = albumKeyOf(who)
  if (state.met.includes(key)) return false
  state.met.push(key)
  return true
}

/**
 * La chiave della scheda: la persona, non la sua comparsa. Chi sta in venti
 * capitoli con venti id diversi si chiama nello stesso modo in tutti e venti, e
 * nell'album è una scheda sola.
 */
export function albumKeyOf(who: Character): string {
  return who.albumId ?? who.id
}

/** True when one of the cells of that body is one of the eight around the hero. */
function bodyIsNear(col: number, row: number, who: Character): boolean {
  return bodyCells(who).some(([c, r]) => Math.abs(c - col) <= 1 && Math.abs(r - row) <= 1)
}

/**
 * The people the hero is standing among. Coming up to somebody is meeting them,
 * with or without a word: the neighbour across the street is not a card until
 * the hero walks over, and then it is.
 *
 * Only the cells the action key already reaches count, so the rule and the
 * gesture agree, and only the ones really there: a person a flag is hiding is
 * not met by walking past the place where they would have stood.
 */
export function meetThoseNear(state: GameState, project: Project): void {
  const col = Math.floor(state.hero.x)
  const row = Math.floor(state.hero.y)
  for (const who of here(project).characters) {
    if (!isPerson(who.kind)) continue
    if (who.id === state.heroId) continue
    if (state.met.includes(albumKeyOf(who))) continue
    if (!isVisible(state, who)) continue
    if (!bodyIsNear(col, row, who)) continue
    meet(state, who)
  }
}

/** One card of the album, with only what the hero has unlocked so far. */
export interface DossierCard {
  /** The person, as the world has them now. */
  who: Character
  /** The name of the card: the question marks while nobody was met. */
  name: string
  /** True once the hero has met them. An unmet card says nothing else. */
  met: boolean
  /** Who they are, on one line or two, or an empty string. */
  note: string
  /** The extra lines whose gate holds today, in the order they were written. */
  notes: string[]
  /** The picture of the portrait, or null for the person drawn big. */
  portraitPictureId: string | null
}

/**
 * The cards of the album: the people met, in the order they were met, and then
 * the ones the story has not brought yet, as question marks. A book of everybody
 * is a book you can be proud to fill; a book of the ones already met says
 * nothing about what is missing.
 */
export function dossierCards(state: GameState, project: Project): DossierCard[] {
  const known = new Map<string, Character>()
  for (const place of project.places) {
    for (const who of place.characters) {
      if (!isPerson(who.kind)) continue
      if (who.id === state.heroId) continue
      // A person the book is not about is not a card with a question mark on it.
      if (who.inAlbum === false) continue
      const key = albumKeyOf(who)
      if (known.has(key)) continue
      known.set(key, who)
    }
  }
  const cards: DossierCard[] = []
  const written = new Set<string>()
  const cardOf = (who: Character, met: boolean): DossierCard => ({
    who,
    name: met ? nameOf(project, who) : '???',
    met,
    note: met ? who.note ?? '' : '',
    notes: met
      ? (who.notes ?? []).filter((one) => gateHolds(state, one.when)).map((one) => one.text)
      : [],
    portraitPictureId: met ? who.portraitPictureId ?? null : null
  })
  // The people met come first and in their own order: a card that disappears
  // into a world order would be a card you cannot find twice.
  for (const id of state.met) {
    const who = known.get(id)
    if (!who || written.has(id)) continue
    written.add(id)
    cards.push(cardOf(who, true))
  }
  for (const [id, who] of known) {
    if (written.has(id)) continue
    cards.push(cardOf(who, false))
  }
  return cards
}

/**
 * The album, opened by its own key. It is a screen over the world the way the
 * journal is, and it waits for it in the same way: nobody reads a card in the
 * middle of a scene, and a fight owns the whole window.
 */
export function openDossier(state: GameState, _project?: Project): boolean {
  if (state.dossierOpen) return false
  if (state.bagOpen || state.journalOpen || state.pause || state.pick) return false
  if (state.dialogue || state.menu || state.creator || state.ask) return false
  if (state.cutscene || state.transition || state.fight) return false
  state.dossierOpen = true
  state.dossierIndex = 0
  return true
}

export function closeDossier(state: GameState): void {
  state.dossierOpen = false
  state.dossierIndex = 0
}

/**
 * One key while the album is open: the four ways turn the page, and the key that
 * opened it closes it again. Everything else is swallowed, so the hero does not
 * walk about while a card is being read.
 */
export function dossierKey(state: GameState, project: Project, code: string): boolean {
  if (!state.dossierOpen) return false
  const cards = dossierCards(state, project)
  const count = cards.length
  switch (code) {
    case 'ArrowUp':
    case 'KeyW':
    case 'ArrowLeft':
    case 'KeyA':
      if (count) state.dossierIndex = (state.dossierIndex - 1 + count) % count
      return true
    case 'ArrowDown':
    case 'KeyS':
    case 'ArrowRight':
    case 'KeyD':
      if (count) state.dossierIndex = (state.dossierIndex + 1) % count
      return true
    case 'KeyC':
    case 'Escape':
    case 'Enter':
    case 'Space':
      closeDossier(state)
      return true
    default:
      return true
  }
}

// --------------------------------- Portals -----------------------------------

/** Which transition a portal uses: its own, or the world's. */
export function transitionOf(project: Project, portal: Portal): TransitionId {
  return portal.transition ?? project.transition ?? DEFAULT_TRANSITION
}

/** Takes the hero to the other end of a portal, screen effects and all. */
/**
 * A door that does not open. The hero walks into it — it stands in a wall, so the
 * bump is the gesture — and the door answers with one of its lines, in the order
 * they were written. Which one follows the steps the hero has taken, so a house
 * with three excuses does not say the same one twice in a row for somebody who
 * walks about, and a door still says its first line to somebody who never leaves
 * the doorstep.
 *
 * The same answer serves a shut door and a door whose gate is closed. A way out of
 * the edge of a scene refuses in exactly these words too: the gate is the same
 * gate, and an area that joins another one is still a door.
 */
function knockAtShutDoor(state: GameState, portal: Portal): void {
  const lines = portal.lines ?? []
  if (!lines.length) {
    tell(state, t('It does not open.'))
    return
  }
  const which = Math.abs(Math.floor(state.hero.steps)) % lines.length
  tell(state, lines[which])
}

/**
 * What the gate of a portal says about the story: true when it opens.
 *
 * A portal with no condition — every door written before gates existed — is
 * open, and so is one whose gate has nothing to check.
 */
export function portalOpens(state: GameState, portal: Portal): boolean {
  return gateHolds(state, portalGate(portal))
}

export function startTrip(state: GameState, project: Project, portal: Portal): void {
  // A door that does not open, and a door whose gate has not opened: both say
  // their line and nothing moves. No trip, no riding lost, no arrival scene, and
  // nothing taken from the bag — a refusal is free.
  if (portal.kind === 'shut' || !portalOpens(state, portal)) {
    knockAtShutDoor(state, portal)
    // A door that is stepped on cannot answer every frame: the hero is still
    // standing on it. It goes quiet until the hero steps off, which is the same
    // rule that keeps an open portal from firing twice.
    if (
      Math.floor(state.hero.x) === portal.col &&
      Math.floor(state.hero.y) === portal.row
    ) {
      state.ignorePortal = true
    }
    return
  }
  // A door is a door for the hero on foot: the horse stays where it is, so a
  // portal can never leave somebody riding something that is not there.
  state.riding = null
  state.swimming = false
  const transition = transitionOf(project, portal)
  if (transition === 'none') {
    land(state, project, portal.toCol, portal.toRow, portal.toDirection, portal.placeId)
    enterPlace(state, project)
    if (portal.sceneId) startScene(state, project, portal.sceneId)
    return
  }
  const duration = PORTALS[portal.kind]?.duration ?? 0.5
  state.transition = {
    transition,
    phase: 'out',
    elapsed: 0,
    half: Math.max(0.08, duration / 2),
    toCol: portal.toCol,
    toRow: portal.toRow,
    toDirection: portal.toDirection,
    sceneId: portal.sceneId,
    placeId: portal.placeId,
    // A train and a ferry say where the player is going without a scene: the
    // line is written while the screen is black.
    card: PORTALS[portal.kind]?.card ? t(PORTALS[portal.kind].card as string) : null,
    fight: null,
    song: undefined
  }
}

function land(
  state: GameState,
  project: Project,
  toCol: number,
  toRow: number,
  toDirection: Direction,
  placeId: string | null = null
): void {
  // Another scene is another world: the ground and the people this function asks
  // about further down all belong to the place of arrival, so the move happens
  // before anything else.
  const changed = placeId !== null && placeId !== project.activePlaceId
  if (changed && placeId) {
    project.activePlaceId = placeId
    state.placeId = placeId
  }
  // A place can carry its own song: landing in it starts that song, and a
  // place with no song of its own lets whatever was playing play on.
  if (project.music.enabled && here(project).song !== null) {
    state.song = songOfPlace(project, state.song)
  }
  // A cave mouth leads to a cave mouth: the other end of a door can stand in a
  // wall too. Landing in the rock would bury the hero, so the trip ends on the
  // free cell in front of the door, facing away from it.
  const spot = landingSpot(project, state, toCol, toRow, toDirection)
  toCol = spot.col
  toRow = spot.row
  if (changed) {
    // A death sends the hero back to the door they came through, not to a
    // meadow in a scene they may never see again.
    state.start = { x: toCol + 0.5, y: toRow + FEET_IN_CELL, direction: toDirection }
  }
  state.hero.x = toCol + 0.5
  state.hero.y = toRow + FEET_IN_CELL
  state.hero.direction = toDirection
  state.hero.steps = 0
  state.ignorePortal = true
  state.actors = {}
  state.focus = null
  state.wet = 0
  state.swimming = false
  state.screen.fadeAlpha = 0
  state.screen.shakeX = 0
  state.screen.shakeY = 0
  // The cells of the line belong to the map the hero has just left, so the
  // party is put back in a row behind the new body, on the ground of this one.
  rebuildLine(state, project)
  // A landing is the moment worth remembering: the scene the player just walked
  // into, with everything they are carrying.
  saveNow(state)
}

/**
 * What a place writes down when the hero arrives: the same `Effect` an answer
 * and an `effect` step carry, applied in one frame and in the order the place
 * wrote them.
 *
 * It runs at the landing of a trip — with a fade and without one — and when a
 * new game begins in the place. It is where the state of the world belongs now:
 * a door no longer has to carry a silent scene that sets flags, and a place
 * that says who is in the map, which act is over or which milestone is lit says
 * it here. The effects of an arrival change the story, so on a trip the save
 * the landing took is written again once they have run: a game closed on the
 * doorstep comes back to the world it left. A loaded game does not pass through
 * this: the save already carries what the arrival wrote.
 */
function enterPlace(state: GameState, project: Project, write = true): void {
  const effects = here(project).onEnter ?? []
  if (!effects.length) return
  for (const effect of effects) applyEffect(state, project, effect)
  // A new game has no save of its own yet — the first landing writes one — and
  // an autosave written while the maker of heroes is still finishing would keep
  // the world's face instead of the player's. So the arrival of a new game
  // writes the state and leaves the saving to the road.
  if (write) saveNow(state)
}

/**
 * Where a trip really ends. The cell the door names is used as it is when a hero
 * can stand on it; a cell of solid rock is not a floor, so the landing moves to
 * the first free cell beside it, the one in front of the door first.
 */
function landingSpot(
  project: Project,
  state: GameState | null,
  col: number,
  row: number,
  facing: Direction
): { col: number; row: number } {
  // The ground the door lands on is the ground the story has made, not the one
  // it was painted with: a chapter that walls a cell up moves the landing with it.
  const map = sceneMap(project, state)
  const free = (c: number, r: number): boolean =>
    inMap(map, c, r) && !isSolidTile(tileAt(map, c, r))
  if (free(col, row)) return { col, row }
  const ahead: Record<Direction, [number, number]> = {
    down: [0, 1],
    up: [0, -1],
    left: [-1, 0],
    right: [1, 0]
  }
  const [dx, dy] = ahead[facing]
  if (free(col + dx, row + dy)) return { col: col + dx, row: row + dy }
  for (let radius = 1; radius <= 6; radius++) {
    for (let r = row - radius; r <= row + radius; r++) {
      for (let c = col - radius; c <= col + radius; c++) {
        if (free(c, r)) return { col: c, row: r }
      }
    }
  }
  return { col, row }
}

function advanceTrip(state: GameState, project: Project, dt: number): void {
  const run = state.transition
  if (!run) return
  run.elapsed += dt
  if (run.elapsed < run.half) return
  if (run.phase === 'out') {
    // A night goes by on the black: the morning comes, and the hero is at home
    // when the light returns.
    if (run.sleep) {
      nextDay(state, project, true)
      run.sleep = false
    } else if (run.fight) {
      state.fight = run.fight
      if (project.music.enabled && run.song !== undefined) state.song = run.song
    } else {
      land(state, project, run.toCol, run.toRow, run.toDirection, run.placeId)
      // The place writes the state of the world as the hero touches it, before
      // the screen comes back: a mute arrival scene did this until now, and a
      // door had to carry it.
      enterPlace(state, project)
    }
    run.phase = 'in'
    run.elapsed = 0
    return
  }
  const sceneId = run.sceneId
  state.transition = null
  if (sceneId) startScene(state, project, sceneId)
}

/**
 * What to paint over the scene during a trip. `cover` goes from 0 to 1 while the
 * screen goes out, and back to 0 while it comes in.
 */
export interface TransitionPaint {
  tone: 'black' | 'white'
  cover: number
  /** The shape the curtain takes, or null for a plain fade. */
  wipe: 'left' | 'right' | 'up' | 'down' | 'pinwheel' | 'iris' | 'checker' | 'barn' | 'blinds' | null
}

/** How each named transition becomes a shape. A fade is a plain cover of null. */
const WIPE_OF: Partial<Record<TransitionId, TransitionPaint['wipe']>> = {
  'wipe-left': 'left',
  'wipe-right': 'right',
  'wipe-up': 'up',
  'wipe-down': 'down',
  pinwheel: 'pinwheel',
  iris: 'iris',
  checker: 'checker',
  barn: 'barn',
  blinds: 'blinds'
}

export function transitionPaint(run: TransitionRun | null): TransitionPaint | null {
  if (!run || run.transition === 'none') return null
  const progress = Math.min(1, Math.max(0, run.elapsed / run.half))
  const cover = run.phase === 'out' ? progress : 1 - progress
  const tone = run.transition === 'fade-white' ? 'white' : 'black'
  return { tone, cover, wipe: WIPE_OF[run.transition] ?? null }
}

// --------------------------------- Cutscenes ---------------------------------

/** The view of a character, ready to be changed. */
export function actorView(state: GameState, id: string): ActorView {
  const existing = state.actors[id]
  if (existing) return existing
  const created: ActorView = { ...DEFAULT_ACTOR }
  state.actors[id] = created
  return created
}

/** The view of a character, for reading. Never writes. */
export function actorViewOf(state: GameState, id: string): ActorView {
  return state.actors[id] ?? DEFAULT_ACTOR
}

function smooth(t: number): number {
  return t * t * (3 - 2 * t)
}

function lerp(from: number, to: number, t: number): number {
  return from + (to - from) * t
}

/** The pose a character has at the far end of an appear or disappear. */
function pose(effect: ActorEffect): Partial<ActorView> {
  switch (effect) {
    case 'slide-left':
      return { offsetX: -TILE_SIZE * 3 }
    case 'slide-right':
      return { offsetX: TILE_SIZE * 3 }
    case 'slide-up':
      return { offsetY: -TILE_SIZE * 3 }
    case 'slide-down':
      return { offsetY: TILE_SIZE * 3 }
    case 'grow':
      return { scale: 0.2 }
    case 'shrink':
      return { scale: 1.8 }
    case 'fade':
    default:
      return { opacity: 0 }
  }
}

/** How long a step lasts. A line lasts as long as it takes to read. */
function stepDuration(step: SceneStep): number {
  switch (step.kind) {
    case 'appear':
    case 'disappear':
    case 'move':
    case 'logo':
    case 'picture':
    case 'wait':
    case 'fade':
    case 'shake':
    case 'look':
    case 'emote':
      return Math.max(0, step.duration)
    case 'face':
    case 'say':
    default:
      return 0
  }
}

function beginStep(state: GameState, project: Project, index: number): void {
  const run = state.cutscene
  if (!run) return
  run.step = index
  run.elapsed = 0
  run.waiting = false
  run.fromFade = state.screen.fadeAlpha
  run.fromFocus = state.focus ? { ...state.focus } : null
  const step = run.flat[index]
  if (!step) {
    closeScene(state, project)
    return
  }
  if (step.kind === 'say') {
    state.dialogue = {
      speaker: step.speaker.trim(),
      kind: 'scene',
      lines: step.lines.length ? [...step.lines] : [''],
      index: 0
    }
    run.waiting = true
  } else if (step.kind === 'appear') {
    // A scene that puts somebody on the screen introduces them: the card is
    // there from that moment, whether or not a word is said.
    const who = characterById(project, step.characterId)
    if (who) meet(state, who)
  } else if (step.kind === 'face') {
    const who = characterById(project, step.characterId)
    if (who) actorView(state, who.id).direction = step.direction
  } else if (step.kind === 'play-as') {
    // From this step on the player is somebody else, and the scene carries on as
    // them. The card is looked for in the whole world and not only in the place
    // being walked: a chapter that changes the hero changes him everywhere, and
    // the hero of a chapter is often a body that stands in another scene. A card
    // that is not here lends only its name, its doll and its sheet, and the
    // player keeps the cell it was standing in.
    const near = characterById(project, step.characterId)
    const who = near ?? partyCard(project, step.characterId)
    if (who) {
      const cell = near ? undefined : { ...heroCell(state), direction: state.hero.direction }
      becomeHero(state, project, who, cell)
    }
  } else if (step.kind === 'join') {
    // Somebody joins the line and walks behind the hero from here on. A body
    // this place does not have is no body and no error: the scene walks past.
    joinParty(state, project, step.characterId)
  } else if (step.kind === 'leave') {
    // And somebody goes back to standing in the place, where the line had them.
    leaveParty(state, project, step.characterId)
  } else if (step.kind === 'fight') {
    // The script gives the picture to the battle and waits. A foe who cannot
    // fight — no battle scene, or a style the game does not play — leaves the
    // scene to carry on as if the step were a wait of no length.
    const foe = characterById(project, step.characterId)
    run.waiting = foe ? startFight(state, project, foe, false) : false
  } else if (step.kind === 'music') {
    // Music is a wish, not a sound: the host reads this and plays it.
    state.song = step.songId
  } else if (step.kind === 'effect') {
    // The story remembers what the scene showed, and it remembers it the way an
    // answer does: one list of effects, one implementation, so a flag set from a
    // cutscene and a flag set from a choice can never mean two different things.
    applyEffect(state, project, step.effect)
  }
}

/**
 * Stops the scene and takes every costume off. The music goes back to the scene
 * the player is standing in: a place plays its own song again, and a place with
 * no song of its own gets back the one that was playing before the cutscene.
 */
export function endScene(state: GameState, project: Project): void {
  const run = state.cutscene
  if (run && project.music.enabled) state.song = songOfPlace(project, run.songBefore)
  state.cutscene = null
  state.dialogue = null
  state.emote = null
  state.actors = {}
  state.focus = null
  state.screen.fadeAlpha = 0
  state.screen.shakeX = 0
  state.screen.shakeY = 0
}

/**
 * Ends a scene, and sees to it that the opening hands over to the menu: a title
 * card that ends is a game asking whether to begin or to carry on.
 */
function closeScene(state: GameState, project: Project): void {
  const run = state.cutscene
  const scene = run ? findScene(project, run.sceneId) : null
  endScene(state, project)
  if (scene && scene.kind === 'title') {
    if (project.title.menu) openMenu(state)
    else startWorld(state, project)
    return
  }
  // A battle scene that has played out is a foe that has been dealt with. The
  // maker cannot know who won, so the end of the scene is the end of the fight.
  if (scene && scene.kind === 'battle') {
    for (const quest of project.quests) {
      if (quest.kind !== 'fight' || questStateOf(state, quest) !== 'active') continue
      const target = characterById(project, quest.targetId)
      if (target && target.battleSceneId === scene.id) state.quests[quest.id] = 'ready'
    }
  }
}

/** The doors of the opening menu, in the order they are shown. */
export function menuEntries(state: GameState): MenuChoice[] {
  const entries: MenuChoice[] = ['new']
  // Continue is the seamless door: the game the player left, without asking
  // anything. Load a save is the other one, for choosing a moment.
  if (state.hasSave) entries.push('continue')
  // Choosing a moment is only worth a door when a moment was written by hand.
  if (hasSlotSave(state)) entries.push('load')
  return entries
}

/** Opens the menu, asking the store first whether there is anything to resume. */
export function openMenu(state: GameState): void {
  state.hasSave = state.store ? state.store.read() !== null : false
  state.menu = { index: 0 }
  state.dialogue = null
  state.cutscene = null
  state.actors = {}
  state.focus = null
  state.transition = null
  state.bagOpen = false
  state.screen.fadeAlpha = 0
  state.screen.shakeX = 0
  state.screen.shakeY = 0
}

/** Moves the cursor of the menu, and wraps around like a list of two. */
export function menuMove(state: GameState, delta: number): void {
  const run = state.menu
  if (!run || delta === 0) return
  const count = menuEntries(state).length
  run.index = (((run.index + delta) % count) + count) % count
}

/**
 * Presses enter on the menu: a new game starts from the top and plays the
 * introduction, and a saved game picks up where it was left.
 */
export function menuConfirm(state: GameState, project: Project): boolean {
  const run = state.menu
  if (!run) return false
  const choice = menuEntries(state)[run.index] ?? 'new'
  if (choice === 'load') {
    // The title stays behind the slots: backing out goes back to the title.
    return openPick(state, 'load')
  }
  state.menu = null
  if (choice === 'continue') {
    const data = state.store ? state.store.read() : null
    if (applySave(state, project, data)) {
      // A save does not carry a song: the place the hero wakes up in starts one,
      // and it starts because the player pressed Continue.
      state.song = placeSong(project)
      return true
    }
    // The save vanished between the menu and the key: beginning is better than
    // a black screen.
  }
  // A world that lets the player choose the hero asks before the world begins.
  if (openCreator(state, project)) return true
  startWorld(state, project)
  return true
}

/**
 * A new game: the world as it was made, then the introduction, if the author
 * wrote one. Everything the last game changed is forgotten, which is the whole
 * meaning of "new".
 */
export function startWorld(state: GameState, project: Project): void {
  const store = state.store
  const slots = state.slots
  Object.assign(state, createState(project, store, slots))
  // The game begins here, which is the moment the place has a tune.
  state.song = placeSong(project)
  // A new game arrives in the place it begins in: what that place writes on
  // arrival is written now, before the introduction speaks. A loaded game does
  // not pass through here — the save already carries what the arrival wrote.
  enterPlace(state, project, false)
  const intro = findScene(project, project.title.introSceneId)
  if (intro) startScene(state, project, intro.id)
}

// --------------------------- the maker of heroes ------------------------------
// A world can let the player choose the hero at the top of a new game. The screen
// is the engine's, not the page's, so it works in Play mode and in the exported
// game without a line of DOM: rows of choices, a walking preview, and a recipe
// that goes into the save.

/** One row of the maker of heroes. */
export type CreatorRow =
  | 'body'
  | 'skin'
  | 'hair'
  | 'hairColour'
  | 'top'
  | 'topColour'
  | 'bottom'
  | 'bottomColour'
  | 'surprise'
  | 'done'

export const CREATOR_ROWS: CreatorRow[] = [
  'body',
  'skin',
  'hair',
  'hairColour',
  'top',
  'topColour',
  'bottom',
  'bottomColour',
  'surprise',
  'done'
]

/** The recipe a new game begins from: the hero the world drew, or the default. */
export function creatorStart(project: Project): Doll {
  // The recipe is the player's, not this scene's: a scene they are not drawn
  // in still begins from the face they already have.
  const hero = findHero(project) ?? heroOfWorld(project)
  return { ...(hero?.doll ?? DEFAULT_DOLL) }
}

/** Opens the maker of heroes, when the world asked for one. */
export function openCreator(state: GameState, project: Project): boolean {
  if (project.rules.playerDoll !== 'on') return false
  state.creator = { doll: creatorStart(project), row: 0 }
  state.menu = null
  state.dialogue = null
  return true
}

export function creatorMove(state: GameState, delta: number): boolean {
  const run = state.creator
  if (!run) return false
  run.row = wrapCursor(run.row, delta, CREATOR_ROWS.length)
  return true
}

/** Steps a value through its list, round and round. */
function cycle<T>(list: T[], value: T, delta: number): T {
  const at = Math.max(0, list.indexOf(value))
  return list[wrapCursor(at, delta, list.length)] ?? value
}

/** Turns the selected row by one step: the only thing the arrows do. */
export function creatorChange(state: GameState, delta: number): boolean {
  const run = state.creator
  if (!run) return false
  const doll = run.doll
  const row = CREATOR_ROWS[run.row] ?? 'body'
  if (row === 'body') doll.body = cycle(DOLL_BODIES, doll.body, delta)
  else if (row === 'skin') doll.skin = wrapCursor(doll.skin, delta, SKINS.length)
  else if (row === 'hair') doll.hair = cycle(DOLL_HAIRS, doll.hair, delta)
  else if (row === 'hairColour') doll.hairColour = wrapCursor(doll.hairColour, delta, HAIRS.length)
  else if (row === 'top') doll.top = cycle(DOLL_TOPS, doll.top, delta)
  else if (row === 'topColour') doll.topColour = wrapCursor(doll.topColour, delta, CLOTH.length)
  else if (row === 'bottom') doll.bottom = cycle(DOLL_BOTTOMS, doll.bottom, delta)
  else if (row === 'bottomColour')
    doll.bottomColour = wrapCursor(doll.bottomColour, delta, CLOTH.length)
  // Surprise and Done are buttons: an arrow does nothing, and saying so would
  // be noise.
  return true
}

/** A hero nobody drew by hand, from the clock: two presses never the same. */
export function creatorSurprise(state: GameState): boolean {
  const run = state.creator
  if (!run) return false
  run.doll = randomDoll(Math.floor(state.clock * 1000) + run.row * 17)
  return true
}

/**
 * The last row: the recipe is kept in the state and the world begins, with the
 * introduction after it. The save carries the hero from then on.
 */
export function finishCreator(state: GameState, project: Project): boolean {
  const run = state.creator
  if (!run) return false
  const made = { ...run.doll }
  state.creator = null
  startWorld(state, project)
  state.heroDoll = made
  return true
}

/** A key on the maker of heroes. Every key is swallowed: this is a screen. */
export function creatorKey(state: GameState, project: Project, code: string): boolean {
  if (!state.creator) return false
  const run = state.creator
  const row = CREATOR_ROWS[run.row] ?? 'body'
  switch (code) {
    case 'ArrowUp':
    case 'KeyW':
      creatorMove(state, -1)
      return true
    case 'ArrowDown':
    case 'KeyS':
      creatorMove(state, 1)
      return true
    case 'ArrowLeft':
    case 'KeyA':
      creatorChange(state, -1)
      return true
    case 'ArrowRight':
    case 'KeyD':
      creatorChange(state, 1)
      return true
    case 'Enter':
    case 'NumpadEnter':
    case 'Space':
    case 'KeyE':
      if (row === 'surprise') creatorSurprise(state)
      else if (row === 'done') finishCreator(state, project)
      else creatorMove(state, 1)
      return true
    default:
      return true
  }
}

/**
 * The game as the player meets it: the opening scene with the logos, then the
 * menu, then the world. A world with neither an opening nor a menu starts in
 * the world, exactly as before.
 */
export function startOpening(state: GameState, project: Project): void {
  const scene = openingScene(project)
  if (scene) {
    startScene(state, project, scene.id)
    return
  }
  if (project.title.menu) {
    openMenu(state)
    return
  }
  startWorld(state, project)
}

/** Plays a scene from the top. The hero keeps standing where it was. */
export function startScene(state: GameState, project: Project, sceneId: string): boolean {
  const scene = findScene(project, sceneId)
  if (!scene) return false
  // The tune in the air when the scene begins, kept for the end of it: the place
  // outlives the scene, and so does its music.
  const songBefore = state.song
  // A scene with a song of its own takes the music with it; a scene without one
  // leaves the tune where it is, so a corridor does not restart the theme.
  if (project.music.enabled && scene.song) state.song = scene.song
  state.dialogue = null
  state.cutscene = {
    sceneId,
    step: 0,
    flat: flattenSteps(scene.steps),
    elapsed: 0,
    waiting: false,
    fromFade: 0,
    fromFocus: null,
    songBefore
  }
  state.actors = {}
  state.screen.fadeAlpha = 0
  state.screen.shakeX = 0
  state.screen.shakeY = 0
  beginStep(state, project, 0)
  return true
}

function applyTween(
  state: GameState,
  project: Project,
  step: SceneStep,
  run: CutsceneRun,
  t: number
): void {
  const e = smooth(t)
  switch (step.kind) {
    case 'appear':
    case 'disappear': {
      const who = characterById(project, step.characterId)
      if (!who) return
      const view = actorView(state, who.id)
      const far = pose(step.effect)
      const near = { opacity: 1, offsetX: 0, offsetY: 0, scale: 1 }
      const start = step.kind === 'appear' ? far : near
      const end = step.kind === 'appear' ? near : far
      view.opacity = lerp(start.opacity ?? 1, end.opacity ?? 1, e)
      view.offsetX = lerp(start.offsetX ?? 0, end.offsetX ?? 0, e)
      view.offsetY = lerp(start.offsetY ?? 0, end.offsetY ?? 0, e)
      view.scale = lerp(start.scale ?? 1, end.scale ?? 1, e)
      view.visible = view.opacity > 0.01
      return
    }
    case 'move': {
      const who = characterById(project, step.characterId)
      if (!who) return
      const view = actorView(state, who.id)
      const dx = (step.col - who.x) * TILE_SIZE
      const dy = (step.row - who.y) * TILE_SIZE
      view.offsetX = dx * e
      view.offsetY = dy * e
      view.walk = (Math.abs(step.col - who.x) + Math.abs(step.row - who.y)) * e
      if (Math.abs(dx) > Math.abs(dy)) view.direction = dx < 0 ? 'left' : 'right'
      else if (dy !== 0) view.direction = dy < 0 ? 'up' : 'down'
      return
    }
    case 'fade': {
      state.screen.fadeColour = step.colour
      state.screen.fadeAlpha = lerp(run.fromFade, step.alpha, e)
      return
    }
    case 'shake': {
      const left = 1 - e
      state.screen.shakeX = Math.sin(run.elapsed * 47) * step.strength * left
      state.screen.shakeY = Math.cos(run.elapsed * 53) * step.strength * left
      return
    }
    case 'emote': {
      state.emote = { characterId: step.characterId, sign: step.sign, t }
      return
    }
    case 'look': {
      const startX = run.fromFocus
        ? run.fromFocus.x
        : state.hero.x
      const startY = run.fromFocus ? run.fromFocus.y : state.hero.y
      state.focus = {
        x: lerp(startX, step.col + 0.5, e),
        y: lerp(startY, step.row + 0.5, e)
      }
      return
    }
    default:
      return
  }
}

function finishStep(state: GameState, project: Project, step: SceneStep): void {
  if (step.kind === 'emote') state.emote = null
  if (step.kind === 'move') {
    const who = characterById(project, step.characterId)
    if (who) {
      who.x = step.col
      who.y = step.row
      const view = actorView(state, who.id)
      view.offsetX = 0
      view.offsetY = 0
      view.walk = 0
    }
  }
  if (step.kind === 'appear' || step.kind === 'disappear') {
    const who = characterById(project, step.characterId)
    if (who) {
      const view = actorView(state, who.id)
      view.offsetX = 0
      view.offsetY = 0
      view.scale = 1
      view.opacity = step.kind === 'appear' ? 1 : 0
      view.visible = step.kind === 'appear'
    }
  }
}

/**
 * Lets a cutscene move on. It runs itself: each step knows how long it lasts,
 * and a line waits for the player. Positions changed by a move are written into
 * the world when the step ends, so an actor that walks somewhere stays there.
 */
export function advanceScene(state: GameState, project: Project, seconds: number): void {
  const run = state.cutscene
  if (!run) return
  const dt = Math.min(Math.max(seconds, 0), 0.1)
  // A few instant steps can be crossed in one frame; the guard stops a loop
  // that would never end if a scene were malformed.
  for (let guard = 0; guard < 64; guard++) {
    if (!findScene(project, run.sceneId)) {
      endScene(state, project)
      return
    }
    const step = run.flat[run.step]
    if (!step) {
      endScene(state, project)
      return
    }
    if (run.waiting) {
      // A line waits for the player to read it, a scripted battle for the battle
      // to be over, and the cut of the screen that opens either of them.
      if (state.dialogue) return
      if (state.fight || state.transition) return
      beginStep(state, project, run.step + 1)
      continue
    }
    const duration = stepDuration(step)
    if (duration <= 0) {
      beginStep(state, project, run.step + 1)
      continue
    }
    run.elapsed += dt
    const t = Math.min(1, run.elapsed / duration)
    applyTween(state, project, step, run, t)
    if (t >= 1) {
      finishStep(state, project, step)
      beginStep(state, project, run.step + 1)
      continue
    }
    return
  }
}

// --------------------------------- Moving -----------------------------------

/**
 * Lets time pass: moves the hero according to the input, plays what has to be
 * played, and takes the hero through a portal.
 *
 * `seconds` is the elapsed time. It is capped at a tenth of a second: if the
 * window freezes for a moment, the hero does not walk through walls.
 */
/**
 * How long a neighbour waits between one tile and the next, in seconds. One pace
 * for everybody: a village where each person strolls at their own speed is a
 * village of settings, and this is not that.
 */
const WALK_PACE = 1.1

/** The four ways to go, in a fixed order: the same world always walks the same. */
const WAYS: Array<{ dir: Direction; dx: number; dy: number }> = [
  { dir: 'down', dx: 0, dy: 1 },
  { dir: 'left', dx: -1, dy: 0 },
  { dir: 'right', dx: 1, dy: 0 },
  { dir: 'up', dx: 0, dy: -1 }
]

/**
 * How long this one waits before its first step. A sum of its letters, so two
 * neighbours do not start walking on the same frame and a crowd never marches in
 * time. It is not a random number: the same world starts the same way.
 */
function firstPace(id: string): number {
  let sum = 0
  for (const letter of id) sum += letter.codePointAt(0) ?? 0
  return WALK_PACE * (0.4 + (sum % 60) / 100)
}

/** Can this one put its feet in that tile, without leaving its area? */
function clearWay(
  state: GameState,
  project: Project,
  who: Character,
  zone: Zone,
  way: { dx: number; dy: number },
  heroCol: number,
  heroRow: number
): boolean {
  const col = Math.floor(who.x) + way.dx
  const row = Math.floor(who.y) + way.dy
  if (col < zone.col || col >= zone.col + zone.cols) return false
  if (row < zone.row || row >= zone.row + zone.rows) return false
  // Where the player stands: the hero is not in the world's own list of bodies
  // while it walks, so the cell it is on has to be asked about on its own.
  if (col === heroCol && row === heroRow) return false
  return canStand(project, col + 0.5, row + FEET_IN_CELL, who.id, false, state, who.moves)
}

/**
 * The neighbours walk about.
 *
 * Whoever has an area to walk in takes one tile at a time, keeps the way it is
 * going, and turns when the next tile is a wall, a pond, somebody else, or the
 * edge of the area. It is the walk of the villages we grew up in: no
 * path-finding, no chasing, nothing to set up beyond drawing the area and
 * pointing at it.
 *
 * The world is walked as it is, tile by tile, so the memory of where everybody
 * is belongs to the game and not to the project: a stroll is not an edit.
 */
export function walkNpcs(
  state: GameState,
  project: Project,
  dt: number,
  roll = Math.random
): void {
  const place = here(project)
  if (!place.zones.length) return
  const heroCol = Math.floor(state.hero.x)
  const heroRow = Math.floor(state.hero.y)
  for (const who of place.characters) {
    if (who.id === state.heroId) continue
    if (!who.walkZoneId) continue
    if (who.moves === 'still') continue
    if (!isVisible(state, who)) continue
    const zone = place.zones.find((one) => one.id === who.walkZoneId)
    if (!zone) continue

    const left = (state.paces[who.id] ?? firstPace(who.id)) - dt
    if (left > 0) {
      state.paces[who.id] = left
      continue
    }

    // The way it is going, and then the others: a walker that has to think about
    // every step is a walker that looks lost.
    const ahead = WAYS.find((one) => one.dir === who.direction) ?? WAYS[0]
    if (clearWay(state, project, who, zone, ahead, heroCol, heroRow)) {
      who.x = Math.floor(who.x) + ahead.dx
      who.y = Math.floor(who.y) + ahead.dy
      state.paces[who.id] = WALK_PACE
      continue
    }
    // Blocked. Turning back is the last resort, so a walker in a corridor goes to
    // the end and comes back instead of trembling against the wall.
    const back = ahead.dir === 'down' ? 'up' : ahead.dir === 'up' ? 'down' : ahead.dir === 'left' ? 'right' : 'left'
    const open = WAYS.filter(
      (one) => one.dir !== back && clearWay(state, project, who, zone, one, heroCol, heroRow)
    )
    const any = open.length
      ? open
      : WAYS.filter((one) => clearWay(state, project, who, zone, one, heroCol, heroRow))
    if (!any.length) {
      // Nowhere to go: it faces the wall and waits, and the next beat asks again.
      state.paces[who.id] = WALK_PACE
      continue
    }
    const picked = any[Math.min(any.length - 1, Math.floor(roll() * any.length))]
    who.direction = picked.dir
    // Half a pace: turning and stepping on the same beat reads as a twitch.
    state.paces[who.id] = WALK_PACE * 0.5
  }
}

// ---------------------------------- The party --------------------------------

/**
 * True when this one walks with the hero instead of standing in the place.
 *
 * It is the question the drawing, the collision and the action key all ask, so
 * there is one answer for all of them: whoever is in the party is not a body of
 * the scene any more — not drawn twice, not in the way, not talked to.
 */
export function inParty(state: GameState, id: string): boolean {
  return state.party.includes(id)
}

/** The card of somebody of the party, wherever in the world it was drawn. */
function partyCard(project: Project, id: string): Character | null {
  const near = characterById(project, id)
  if (near) return near
  for (const place of project.places) {
    const one = place.characters.find((who) => who.id === id)
    if (one) return one
  }
  return null
}

/** The way each direction walks, in cells. */
const WAY_OF: Record<Direction, LineCell> = {
  down: { col: 0, row: 1 },
  up: { col: 0, row: -1 },
  left: { col: -1, row: 0 },
  right: { col: 1, row: 0 }
}

/** The cell the hero's feet are in. */
function heroCell(state: GameState): LineCell {
  return { col: Math.floor(state.hero.x), row: Math.floor(state.hero.y) }
}

function cellKey(cell: LineCell): string {
  return `${cell.col},${cell.row}`
}

/** The cell a key names, or null when the key names nothing. */
function cellOfKey(key: string | null): LineCell | null {
  if (!key) return null
  const [col, row] = key.split(',').map(Number)
  if (!Number.isFinite(col) || !Number.isFinite(row)) return null
  return { col, row }
}

/** True when two cells touch side by side: one step, and not a jump. */
function sideBySide(a: LineCell, b: LineCell): boolean {
  return Math.abs(a.col - b.col) + Math.abs(a.row - b.row) === 1
}

/** The way somebody walked to get from one cell to the one next to it. */
function wayBetween(from: LineCell, to: LineCell): Direction {
  if (to.col < from.col) return 'left'
  if (to.col > from.col) return 'right'
  if (to.row < from.row) return 'up'
  return 'down'
}

/**
 * Puts the line back together behind the hero.
 *
 * The cells the line already has are the walk that has just happened, so they
 * are kept: what is missing is added behind the last of them, one cell at a
 * time, in the way the line is already going. With nothing to keep — a save
 * that has just been read, a door, a night — the whole line is a straight row
 * behind the hero instead, which is the only place a line nobody watched can
 * be.
 *
 * No cell of it is inside a wall: the row jumps over the ground nobody may
 * stand on, and gives up rather than inventing a floor that is not there.
 */
export function rebuildLine(state: GameState, project: Project): void {
  const followers = Math.max(0, state.party.length - 1)
  const hero = heroCell(state)
  // A cell of the hero is never a cell of the line: when the hero turns back over
  // its own tail, the cell it walks into has one of its followers in it, and that
  // follower is behind the tail instead.
  const kept = state.line
    .slice(0, followers)
    .filter((one) => cellKey(one) !== cellKey(hero))
  state.lineCell = cellKey(hero)
  state.line = []
  if (!followers) return
  const cells = [...kept]
  // The way the line goes: from its tail towards the hero, which is the way it
  // was already coming — or the way the hero is not looking when there is
  // nothing to go on.
  const way =
    cells.length > 1
      ? wayBetween(cells[cells.length - 1], cells[cells.length - 2])
      : cells.length === 1
        ? wayBetween(cells[0], hero)
        : state.hero.direction
  let tail = cells.length ? cells[cells.length - 1] : hero
  // A wall is not a cell anybody stands in, and the world's own rule decides
  // where a body may stand — not the walker's, because a follower follows.
  for (let tries = 0; tries < followers * 4 + 8 && cells.length < followers; tries++) {
    const next = { col: tail.col - WAY_OF[way].col, row: tail.row - WAY_OF[way].row }
    if (canStand(project, next.col + 0.5, next.row + FEET_IN_CELL, undefined, false, state)) {
      cells.push(next)
    }
    tail = next
  }
  state.line = cells
}

/**
 * Lets the line walk, one cell per beat.
 *
 * The beat is the cell of the hero: the moment the hero's feet enter a new
 * cell, every follower steps into the cell the one in front of it has just
 * left, so the whole line moves down one place. That is the tail of the snake
 * of the old games — a follower turns a corner on the corner cell, one cell per
 * beat, and never cuts across the meadow to catch up.
 *
 * A jump — a door, a night, a save that has just been read — is not a step:
 * there the line is put back together behind the hero instead of being dragged
 * through the map.
 */
export function advanceLine(state: GameState, project: Project): void {
  const followers = Math.max(0, state.party.length - 1)
  const cell = heroCell(state)
  const before = cellOfKey(state.lineCell)
  // The hero is still in the cell it was in: the line waits, because the one in
  // front has not finished stepping.
  if (before && cellKey(before) === cellKey(cell)) return
  state.lineCell = cellKey(cell)
  if (!followers) {
    state.line = []
    return
  }
  if (!before || !sideBySide(before, cell)) {
    rebuildLine(state, project)
    return
  }
  // One beat: the hero's old cell comes in at the head of the queue, and the
  // tail of it falls off, because there are only so many people.
  state.line.unshift(before)
  while (state.line.length > followers) state.line.pop()
  // A party that has just grown has people the queue has no cell for, and a hero
  // that has turned back on its own tail has walked into a follower: in both
  // cases the row is put back together behind the hero, which is the one place a
  // follower may never be.
  const heroKey = cellKey(cell)
  if (state.line.length < followers || state.line.some((one) => cellKey(one) === heroKey)) {
    rebuildLine(state, project)
  }
}

/**
 * Who walks in the line now, and where: the card, the cell and the facing of
 * each follower, in order, tail last. The hero is not in it — the hero is the
 * head of the line — and a person the world no longer has is not drawn.
 */
export function partyLine(state: GameState, project: Project): PartyFollower[] {
  const walkers: PartyFollower[] = []
  const ids = state.party.slice(1)
  for (let index = 0; index < ids.length && index < state.line.length; index++) {
    const character = partyCard(project, ids[index])
    if (!character) continue
    const cell = state.line[index]
    const behind = state.line[index + 1] ?? null
    const direction = behind
      ? wayBetween(behind, cell)
      : walkers.length
        ? walkers[walkers.length - 1].direction
        : state.hero.direction
    walkers.push({ character, col: cell.col, row: cell.row, direction })
  }
  return walkers
}

/**
 * Somebody joins the party: they are added behind the last follower and stop
 * being a body of the place, so the game does not draw them twice. The line is
 * put back together at once, so the new member is in it this frame and the next
 * step of the hero is an ordinary beat.
 */
export function joinParty(state: GameState, project: Project, id: string): boolean {
  if (inParty(state, id)) return false
  if (!partyCard(project, id)) return false
  if (state.party.length >= MAX_PARTY) return false
  state.party.push(id)
  rebuildLine(state, project)
  return true
}

/**
 * Somebody leaves the party and is put back in the place, standing in the cell
 * the line had them in: a person who leaves is not a person who vanishes, and
 * from here on the walk is that of an ordinary body of the scene.
 */
export function leaveParty(state: GameState, project: Project, id: string): boolean {
  const at = state.party.indexOf(id)
  // The hero is the head of the line and not a follower: leaving is for the ones
  // behind, and a stranger is not in the party at all.
  if (at < 1) return false
  const cell = state.line[at - 1] ?? null
  state.party.splice(at, 1)
  state.line.splice(at - 1, 1)
  while (state.line.length > state.party.length - 1) state.line.pop()
  const who = characterById(project, id)
  if (who && cell) {
    who.x = cell.col
    who.y = cell.row
  }
  return true
}

export function advance(
  state: GameState,
  project: Project,
  input: Input,
  seconds: number,
  /** What the machine thinks the time is. Only the tests pass it. */
  wall?: Date
): void {
  const dt = Math.min(Math.max(seconds, 0), 0.1)
  // A hit stops the world for a breath (hit-stop): the clock, the hero and
  // every screen wait, while the page keeps drawing the frozen frame.
  if (state.hitStop.left > 0) {
    state.hitStop.left = Math.max(0, state.hitStop.left - dt)
    return
  }
  state.clock += dt

  // The menu is a door: the world behind it is not running yet.
  if (state.menu) return
  // The maker of heroes is a screen of its own: the clock turns, so the preview
  // walks, and nothing else in the world moves.
  if (state.creator) return
  advanceClock(state, project, dt, wall)
  refreshQuests(state, project)
  if (state.transition) {
    advanceTrip(state, project, dt)
    return
  }
  if (state.cutscene) {
    advanceScene(state, project, dt)
    return
  }
  if (state.ask) {
    // The cross picks an answer here too, and nothing else happens: the world
    // does not move under a question.
    if (input.up !== input.down) moveAsk(state, input.up ? -1 : 1)
    settle(state, project, dt)
    return
  }
  if (state.fight) {
    // A fight is a screen of its own: the world waits, the cursor moves on edges.
    const fight = state.fight
    // The mark of a cursor fight follows the clock of the world, so a hit-stop
    // freezes it too.
    if (fight.mode === 'cursor') advanceCursor(fight, dt)
    if (input.up && !fight.pressed.up) fightMoveCursor(fight, -1)
    if (input.down && !fight.pressed.down) fightMoveCursor(fight, 1)
    fight.pressed.up = input.up
    fight.pressed.down = input.down
    settle(state, project, dt)
    return
  }
  if (state.dialogue) {
    // The cross of the controller picks an answer, exactly as the arrows do.
    if (state.dialogue.awaiting && input.up !== input.down) {
      chooseDialogue(state, input.up ? -1 : 1)
    }
    return
  }
  // The bag is a screen of its own: the hero waits, the clock still runs for the
  // notices, and nothing moves.
  if (state.bagOpen || state.journalOpen || state.dossierOpen || state.pause || state.pick) {
    settle(state, project, dt)
    return
  }

  // No diagonal movement, like the games we grew up with: it is also more
  // predictable.
  let dx = 0
  let dy = 0
  if (input.left) dx = -1
  else if (input.right) dx = 1
  if (dx === 0) {
    if (input.up) dy = -1
    else if (input.down) dy = 1
  }
  if (dx === 0 && dy === 0) {
    // Standing still: snap the step counter so the legs come back to rest.
    state.hero.steps = Math.round(state.hero.steps)
    meleeStep(state, project, dt, false)
    // The neighbours go on with their day while the hero reads the sky.
    walkNpcs(state, project, dt)
    rememberPortal(state, project)
    settle(state, project, dt)
    return
  }

  if (dx !== 0) state.hero.direction = dx < 0 ? 'left' : 'right'
  else state.hero.direction = dy < 0 ? 'up' : 'down'

  // What the hero is riding says how fast, and whether water will carry it.
  const ride = rideOf(project, state.riding)
  // On foot the hero's own rule decides where they can walk; on a horse or in a
  // boat it is the mount's, because what moves is the mount.
  const mount = state.riding ? characterById(project, state.riding) : null
  const walker = mount ?? heroCard(project, state.heroId)
  const step = SPEED * (ride ? ride.speed : 1) * dt
  const nextX = state.hero.x + dx * step
  const nextY = state.hero.y + dy * step
  const skip = skipIds(state.heroId, state.riding)
  if (canStand(project, nextX, nextY, skip, ride?.floats === true, state, walker?.moves)) {
    state.hero.x = nextX
    state.hero.y = nextY
    state.hero.steps += step
    takePortal(state, project)
    maybeEncounter(state, project)
    maybeSightFight(state, project)
  } else if (!bumpIntoPortal(state, project)) {
    // A wall that holds a door has nothing to say about the ground: the door
    // took the step. The rest of the walls answer as they always did.
    warnAboutGround(state, project, nextX, nextY, walker?.moves ?? 'both')
  }
  // Walking is what leaves the hero open: the fight in the open is played here,
  // after the step, so a creature strikes at the cell the hero has just left.
  meleeStep(state, project, dt, true)
  walkNpcs(state, project, dt)
  rememberPortal(state, project)
  settle(state, project, dt)
}

/** A ghost of a message: no box, no pause, just a line that fades away. */
export function tell(state: GameState, text: string): void {
  state.notice = { text, left: NOTICE_SECONDS }
}

/**
 * Turns the page of a message that did not fit its box, and says whether the
 * press was spent on it. A message of one page has nothing to turn: the press
 * belongs to the world.
 */
export function turnNotice(state: GameState): boolean {
  const notice = state.notice
  if (!notice) return false
  const pages = Math.max(1, notice.pages ?? 1)
  const page = Math.max(0, notice.page ?? 0)
  if (page + 1 >= pages) return false
  notice.page = page + 1
  notice.left = NOTICE_SECONDS
  return true
}

/**
 * Pushes against ground this one may not walk on: say so.
 *
 * Three different reasons, three different sentences: a body that cannot swim,
 * a body that cannot leave the water, and the world's own rule about it.
 */
function warnAboutGround(
  state: GameState,
  project: Project,
  x: number,
  y: number,
  moves: MovesRule
): void {
  if (floatsNow(state, project)) return
  const wet = waterHere(project, state, Math.floor(x), Math.floor(y))
  if (moves === 'land' && wet) {
    tell(state, t('You cannot go into the water.'))
    return
  }
  if (moves === 'water' && !wet) {
    tell(state, t('You cannot leave the water.'))
    return
  }
  if (project.rules.water !== 'warn') return
  if (!wet) return
  tell(state, t('You cannot swim.'))
}

/**
 * The clock that runs while the hero is in the water, and the dry ground that
 * will be the place to come back to.
 */
function settle(state: GameState, project: Project, dt: number): void {
  // Standing next to somebody is meeting them: this is the frame that turns a
  // neighbour of the street into a card of the album.
  meetThoseNear(state, project)
  // The line walks on the beat of the hero's cell, so it is asked here, where
  // every move of the hero ends: a step is one beat, a jump is a new row.
  advanceLine(state, project)
  if (state.notice) {
    state.notice.left -= dt
    if (state.notice.left <= 0) {
      // A message longer than its box is read a page at a time, and every page
      // stays up for as long as a short message would: nothing of it is left
      // unseen, and the action key can turn the pages sooner.
      const pages = Math.max(1, state.notice.pages ?? 1)
      const page = Math.max(0, state.notice.page ?? 0)
      if (page + 1 < pages) {
        state.notice.page = page + 1
        state.notice.left = NOTICE_SECONDS
      } else {
        state.notice = null
      }
    }
  }
  if (state.zoneCard) {
    state.zoneCard.left -= dt
    if (state.zoneCard.left <= 0) state.zoneCard = null
  }
  const col = Math.floor(state.hero.x)
  const row = Math.floor(state.hero.y)
  nameTheArea(state, project, col, row)
  const wet = waterHere(project, state, col, row)
  const afloat = floatsNow(state, project)
  // A raft over a lake is not a swimmer and cannot drown: the water rule is
  // about the hero's own feet, and those are not in the water.
  state.swimming = wet && project.rules.water === 'swim' && !afloat
  if (wet && project.rules.water === 'drown' && !afloat) {
    state.wet += dt
    if (state.wet >= DROWN_SECONDS) drown(state, project)
    return
  }
  state.wet = 0
  if (!wet) {
    state.safe = { x: state.hero.x, y: state.hero.y, direction: state.hero.direction }
  }
}

/**
 * Says where the hero is, when that has changed.
 *
 * Walking out of an area says nothing: the name that is up stays up for the
 * seconds it was given, and the next area puts its own up in its place. A world
 * that has no areas, or a rule that is off, has nothing to say.
 */
function nameTheArea(state: GameState, project: Project, col: number, row: number): void {
  const zone = zoneAt(project, col, row)
  const id = zone ? zone.id : null
  if (id === state.zone) return
  state.zone = id
  if (!zone || !project.rules.zoneCard.enabled) return
  state.zoneCard = { text: zone.name, left: project.rules.zoneCard.seconds }
}

/** Fades out, loses a heart if there are hearts, and comes back on dry land. */
function drown(state: GameState, project: Project): void {
  state.wet = 0
  state.swimming = false
  const rules = project.rules
  if (rules.health === 'hearts') {
    state.hp -= 1
    state.hitStop = { left: HIT_STOP_SECONDS, who: 'hero' }
    if (state.hp <= 0) {
      state.hp = rules.hearts
      respawnTo(state, state.start)
      return
    }
  }
  respawnTo(state, rules.respawn === 'safe' && state.safe ? state.safe : state.start)
}

/** The same fade a portal uses, so a respawn never looks like a jump cut. */
function respawnTo(
  state: GameState,
  target: { x: number; y: number; direction: Direction }
): void {
  state.riding = null
  state.swimming = false
  state.dialogue = null
  state.cutscene = null
  state.actors = {}
  state.focus = null
  state.transition = {
    transition: 'fade-black',
    phase: 'out',
    elapsed: 0,
    half: 0.3,
    toCol: Math.floor(target.x),
    toRow: Math.floor(target.y),
    toDirection: target.direction,
    sceneId: null,
    // A respawn never changes the place: it is the same world, a little kinder.
    placeId: state.placeId,
    card: null,
    fight: null,
    song: undefined
  }
}

// ------------------------------ animals and friends --------------------------

/** How many mornings it takes for a neighbour to be a friend, and the most. */
export const BOND_FRIEND = 5
export const BOND_MAX = 10

/** The kinds a friendship can be made with: people, not props and not animals. */
const PEOPLE = new Set<CharacterKind>([
  'hero',
  'farmer',
  'mage',
  'trainer',
  'nurse',
  'doctor',
  'seller'
])

/**
 * The action key on an animal: it eats the feed the hero carries, and the
 * morning after a meal it gives the thing the world gave it, once a day.
 *
 * False when the press is not about the animal, so the key goes on to its lines.
 */
function animalAction(state: GameState, project: Project, who: Character): boolean {
  if (!CHARACTERS[who.kind].animal) return false
  // The animals eat the day the farm counts: switch it off and they are part of
  // the scenery, which is what a world with no farm asks for.
  if (!farmOf(project).enabled || !farmOf(project).animals) return false
  const fed = state.fed[who.id]
  // What it gives comes first, as in the barns of the quiet games: the pail in
  // the morning, the hay after.
  const give = who.gives
  if (
    give &&
    give.itemId &&
    fed !== undefined &&
    fed < state.day &&
    state.gathered[who.id] !== state.day
  ) {
    if (addItem(state, project, give.itemId, give.count) === 'full') {
      tell(state, t('The bag is full.'))
      return true
    }
    state.gathered[who.id] = state.day
    const item = itemById(project, give.itemId)
    tell(state, t('You get {item}.', { item: item ? t(item.name) : give.itemId }))
    return true
  }
  const name = t(CHARACTERS[who.kind].name)
  if (fed !== state.day) {
    const feed = firstJob(project, state, 'feed')
    if (feed) {
      removeOne(state, feed.id)
      state.fed[who.id] = state.day
      tell(state, t('{name} eats it.', { name }))
      return true
    }
    // Nothing in the bag: it says so, instead of a key that looks broken.
    tell(state, t('{name} has nothing to eat.', { name }))
    return true
  }
  tell(state, t('{name} has nothing more today.', { name }))
  return true
}

/**
 * True when this world counts friendships: the switch is on, and there is a day
 * to count them in — either the farm's calendar or a clock of its own.
 */
export function friendshipRuns(project: Project): boolean {
  const farm = farmOf(project)
  if (!farm.friends) return false
  return daysTurn(project)
}

/**
 * Talking to a person once a day is what makes a friend, as in the quiet games
 * of the fields: no menu, no gifts to buy, one word a morning.
 */
function bumpBond(state: GameState, project: Project, who: Character): void {
  if (!PEOPLE.has(who.kind)) return
  if (!friendshipRuns(project)) return
  if (state.bondDay[who.id] === state.day) return
  state.bondDay[who.id] = state.day
  const before = state.bonds[who.id] ?? 0
  const after = Math.min(BOND_MAX, before + 1)
  state.bonds[who.id] = after
  if (after === BOND_FRIEND) tell(state, t('You are friends now.'))
  else if (after === BOND_MAX) tell(state, t('They will not forget you.'))
}

/** How many people are friends: five mornings or more. */
export function friendsCount(state: GameState): number {
  return Object.values(state.bonds).filter((bond) => bond >= BOND_FRIEND).length
}

// ----------------------------- the fight in the open -------------------------

/** True when the world fights on the map, instead of on a screen of its own. */
export function fightsInTheOpen(project: Project): boolean {
  return project.combat.kind === 'action-items'
}

/** The cell a character standing on a whole cell looks at. */
function cellFacing(col: number, row: number, direction: Direction): [number, number] {
  if (direction === 'up') return [col, row - 1]
  if (direction === 'down') return [col, row + 1]
  if (direction === 'left') return [col - 1, row]
  return [col + 1, row]
}

/**
 * The creatures of the open: the ones the world marks as fighters. A neighbour
 * with a line to say is not one of them.
 */
export function openFoes(project: Project, state: GameState): Character[] {
  if (!fightsInTheOpen(project)) return []
  return here(project).characters.filter(
    (who) => who.id !== state.heroId && who.fighter && isVisible(state, who)
  )
}

/** What is left of a creature, made the first time it is met. */
export function foeOf(state: GameState, id: string): FoeFight {
  const known = state.foes[id]
  if (known) return known
  const fresh: FoeFight = { points: FOE_POINTS, wait: FOE_WAIT, shove: 0, fallen: false }
  state.foes[id] = fresh
  return fresh
}

/** True when this creature has fallen: it is not drawn and not in the way. */
export function foeFallen(state: GameState, id: string): boolean {
  return state.foes[id]?.fallen === true
}

/**
 * The action key with a creature in front: one blow of the blade. False when the
 * press is not a blow, so the key goes on to talk, read or open as it always did.
 */
function strike(state: GameState, project: Project): boolean {
  if (!fightsInTheOpen(project) || state.riding) return false
  const who = inFrontOf(project, state.hero, state)
  if (!who || !who.fighter) return false
  const foe = foeOf(state, who.id)
  if (foe.fallen) return false
  // A blow already in the air swallows the press: a blade that could be pressed
  // twice in a frame would fell a creature in one breath.
  if (state.swingWait > 0) return true
  state.swing = SWING_SECONDS
  state.swingWait = SWING_WAIT
  foe.points -= 1
  foe.shove = SHOVE_SECONDS
  state.spark = { col: Math.floor(who.x), row: Math.floor(who.y), left: SPARK_SECONDS }
  state.hitStop = { left: HIT_STOP_SECONDS, who: 'foe' }
  if (foe.points <= 0) {
    foe.points = 0
    foe.fallen = true
    // A creature that falls in the open is a foe dealt with, exactly as a battle
    // scene that has played out: the errands that named it are ready to close.
    for (const quest of project.quests) {
      if (quest.kind !== 'fight' || questStateOf(state, quest) !== 'active') continue
      if (quest.targetId === who.id) state.quests[quest.id] = 'ready'
    }
  }
  return true
}

/**
 * One frame of the fight in the open: the blade comes out and goes back, the
 * creatures strike at the cell they face, and standing still turns a blow away.
 *
 * It is the shield of the games of that era, without a second key: a hero who is
 * walking is open, a hero who stands is covered. That is also the only way a
 * finger on a tablet could ever hold it.
 */
export function meleeStep(
  state: GameState,
  project: Project,
  dt: number,
  moving: boolean
): void {
  if (!fightsInTheOpen(project)) return
  state.standing = !moving
  state.swing = Math.max(0, state.swing - dt)
  state.swingWait = Math.max(0, state.swingWait - dt)
  state.hurt = Math.max(0, state.hurt - dt)
  if (state.spark) {
    state.spark.left -= dt
    if (state.spark.left <= 0) state.spark = null
  }
  const heroCol = Math.floor(state.hero.x)
  const heroRow = Math.floor(state.hero.y)
  for (const who of openFoes(project, state)) {
    const foe = foeOf(state, who.id)
    if (foe.fallen) continue
    foe.shove = Math.max(0, foe.shove - dt)
    foe.wait = Math.max(0, foe.wait - dt)
    if (foe.wait > 0) continue
    const [col, row] = cellFacing(who.x, who.y, who.direction)
    if (col !== heroCol || row !== heroRow) continue
    // A blow that met a hero standing still is turned away: the creature steps
    // back, a spark says so, and the hero keeps every heart.
    if (!moving) {
      foe.shove = SHOVE_SECONDS
      foe.wait = FOE_WAIT
      state.spark = { col, row, left: SPARK_SECONDS }
      continue
    }
    if (project.rules.health !== 'hearts') {
      foe.wait = FOE_WAIT
      continue
    }
    if (state.hurt > 0) continue
    state.hp -= 1
    state.hurt = HURT_SECONDS
    state.hitStop = { left: HIT_STOP_SECONDS, who: 'hero' }
    foe.wait = FOE_WAIT
    if (state.hp <= 0) {
      // The hearts come back whole and the creatures of the open come back with
      // them: a fall is a new attempt, not the end of the game.
      state.hp = project.rules.hearts
      state.foes = {}
      state.hurt = 0
      respawnTo(state, state.start)
      return
    }
  }
}

/**
 * Walking into a door that is set in a wall: the mouth of a cave, a gate in a
 * cliff, a door in the side of a house. The wall is not a floor, so the hero
 * never stands on one of those portals — the bump is the whole gesture. It
 * counts only where the cell really is solid, so a door on open ground keeps
 * working the way it always did, by being stepped on.
 */
function bumpIntoPortal(state: GameState, project: Project): boolean {
  const [col, row] = cellInFront(state.hero)
  const map = sceneMap(project, state)
  if (!inMap(map, col, row) || !isSolidTile(tileAt(map, col, row))) return false
  const portal = portalAt(project, col, row)
  if (!portal) return false
  startTrip(state, project, portal)
  return true
}

/** Steps on a portal, unless it is the one we have just arrived on. */
function takePortal(state: GameState, project: Project): void {
  if (state.ignorePortal) return
  const portal = portalAt(project, Math.floor(state.hero.x), Math.floor(state.hero.y))
  if (!portal) return
  startTrip(state, project, portal)
}

/** Once the hero is off the portal, it can be used again. */
function rememberPortal(state: GameState, project: Project): void {
  const portal = portalAt(project, Math.floor(state.hero.x), Math.floor(state.hero.y))
  if (!portal) state.ignorePortal = false
}

/** The cell right in front of the hero's nose. */
export function cellInFront(hero: Hero): [number, number] {
  const col = Math.floor(hero.x)
  const row = Math.floor(hero.y)
  if (hero.direction === 'up') return [col, row - 1]
  if (hero.direction === 'down') return [col, row + 1]
  if (hero.direction === 'left') return [col - 1, row]
  return [col + 1, row]
}

/** The ids a move must not bump into: the hero, and whatever carries them. */
function skipIds(...ids: Array<string | null>): string[] {
  return ids.filter((id): id is string => typeof id === 'string' && id.length > 0)
}

/** What somebody offers to ride, or null. */
function rideOf(project: Project, id: string | null): Ride | null {
  if (!id) return null
  return here(project).characters.find((entry) => entry.id === id)?.ride ?? null
}

/** True while the hero floats: the rules about water have nothing to say. */
export function floatsNow(state: GameState, project: Project): boolean {
  return rideOf(project, state.riding)?.floats === true
}

/**
 * Puts the question on screen, and waits. Nothing is climbed on yet.
 *
 * A thing that never moves is not asked about: a sign with a saddle does not
 * deserve a yes or no, it deserves to be told no.
 */
function askToMount(state: GameState, who: Character): boolean {
  if (who.moves === 'still') {
    tell(state, t('This one does not move.'))
    return true
  }
  state.ask = { text: t('Want to get on?'), mountId: who.id, yes: true }
  return true
}

/** Moves the light between the two answers. */
export function moveAsk(state: GameState, delta: number): boolean {
  if (!state.ask || delta === 0) return false
  state.ask.yes = delta < 0
  return true
}

/**
 * Answers the question. Yes climbs on — and may still be refused, with a reason,
 * because a boat on the grass is a boat nobody can use. No says nothing: the
 * world goes on and the question is over.
 *
 * A question the box could not hold is read a page at a time first: the same
 * press that turns the page of a dialogue turns the page of the question, and
 * only on the last page is it an answer. A no is a no at once.
 */
export function answerAsk(state: GameState, project: Project, yes: boolean): boolean {
  const ask = state.ask
  if (!ask) return false
  if (yes) {
    const pages = Math.max(1, ask.pages ?? 1)
    const page = Math.max(0, ask.page ?? 0)
    if (page + 1 < pages) {
      ask.page = page + 1
      return true
    }
  }
  state.ask = null
  if (!yes) return true
  const who = here(project).characters.find((entry) => entry.id === ask.mountId)
  if (!who) return true
  if (state.riding) return true
  return mount(state, project, who)
}

/**
 * Climbs on what is in front. The hero ends up on the mount's cell, and from
 * then on a move ignores both of them: one body, one speed, one picture.
 */
function mount(state: GameState, project: Project, who: Character): boolean {
  const ride = who.ride
  if (!ride) return false
  // A sign with a saddle is still a sign: it does not carry anybody anywhere.
  if (who.moves === 'still') {
    tell(state, t('This one does not move.'))
    return true
  }
  // A boat waiting on the grass is a boat nobody can use: sailing away from a
  // meadow is not a thing, and saying so is kinder than a hero who cannot move.
  if (ride.floats && !waterHere(project, state, Math.floor(who.x), Math.floor(who.y))) {
    tell(state, t('This one needs water under it.'))
    return true
  }
  state.riding = who.id
  state.hero.x = who.x + 0.5
  state.hero.y = who.y + FEET_IN_CELL
  state.hero.steps = 0
  state.swimming = false
  state.wet = 0
  // A boat is entered from the bank, and the water under it is no dry ground to
  // come back to: only remember a place the hero could stand.
  if (!waterHere(project, state, Math.floor(state.hero.x), Math.floor(state.hero.y))) {
    state.safe = { x: state.hero.x, y: state.hero.y, direction: state.hero.direction }
  }
  // Two lines, not one with a condition inside: the scanner that keeps the
  // Italian complete reads the words where they are written.
  if (ride.floats) tell(state, t('You climb aboard.'))
  else tell(state, t('You climb on.'))
  return true
}

/**
 * Gets off where there is room. The mount keeps the cell the hero was standing
 * on and the hero steps to the first free neighbour, forward first, because
 * that is where they are looking.
 */
function dismount(state: GameState, project: Project): boolean {
  const mount = here(project).characters.find((entry) => entry.id === state.riding) ?? null
  if (!mount) {
    state.riding = null
    return false
  }
  const col = Math.floor(state.hero.x)
  const row = Math.floor(state.hero.y - FEET_IN_CELL + 0.01)
  const [frontCol, frontRow] = cellInFront(state.hero)
  const order: Array<[number, number]> = [
    [frontCol, frontRow],
    [col, row + 1],
    [col, row - 1],
    [col - 1, row],
    [col + 1, row]
  ]
  const skip = skipIds(state.heroId, mount.id)
  for (const [nextCol, nextRow] of order) {
    if (nextCol === col && nextRow === row) continue
    // The hero steps off on their own feet: what floats stays behind.
    const hero = heroCard(project, state.heroId)
    const standing = canStand(
      project,
      nextCol + 0.5,
      nextRow + FEET_IN_CELL,
      skip,
      false,
      state,
      hero?.moves ?? 'both'
    )
    if (!standing) continue
    // Where the mount stays. Its old cell is right until that cell is a way out:
    // a scooter parked on the doorstep stops the door working, so the mount moves
    // to the first cell round the hero that it can stand on and no portal holds.
    let parkCol = col
    let parkRow = row
    if (portalAt(project, col, row) !== null) {
      const spot = order.find(
        ([c, r]) =>
          !(c === col && r === row) &&
          !(c === nextCol && r === nextRow) &&
          portalAt(project, c, r) === null &&
          canStand(project, c + 0.5, r + FEET_IN_CELL, skip, false, state, mount.moves)
      )
      if (spot) {
        parkCol = spot[0]
        parkRow = spot[1]
      }
    }
    mount.x = parkCol
    mount.y = parkRow
    state.hero.x = nextCol + 0.5
    state.hero.y = nextRow + FEET_IN_CELL
    state.hero.steps = 0
    state.riding = null
    state.swimming = false
    state.wet = 0
    tell(state, t('You get off.'))
    return true
  }
  tell(state, t('There is no room to get off here.'))
  return true
}

/** Who is in front of the hero, if anyone. */
/**
 * Something that answers the action key: it talks, it gives, it is a bed, a
 * mount, an animal, or a door to a fight. A rock beside the hero answers
 * nothing, and must not stand between the hero and the water he is facing.
 */
function answersTheKey(project: Project, who: Character): boolean {
  if (who.lines.length || who.conversationId) return true
  if (who.gives) return true
  if (who.kind === 'bed') return true
  if (CHARACTERS[who.kind]?.animal === true) return true
  return project.quests.some((quest) => quest.giverId === who.id)
}

/**
 * The first thing beside the hero, other than the one in front, that answers the
 * action key. Nobody should have to guess which side of a chest to stand on: the
 * four cells around the hero are the four ways to talk to it.
 */
export function besideOf(
  project: Project,
  hero: Hero,
  state?: GameState | null
): Character | null {
  const col = Math.floor(hero.x)
  const row = Math.floor(hero.y)
  const [frontCol, frontRow] = cellInFront(hero)
  const cells: Array<[number, number]> = [
    [col - 1, row],
    [col + 1, row],
    [col, row - 1],
    [col, row + 1]
  ]
  for (const [cellCol, cellRow] of cells) {
    if (cellCol === frontCol && cellRow === frontRow) continue
    for (const who of here(project).characters) {
      if (Math.floor(who.x) !== cellCol || Math.floor(who.y) !== cellRow) continue
      if (state && !isVisible(state, who)) continue
      if (!answersTheKey(project, who)) continue
      return who
    }
  }
  return null
}

/**
 * The cells a character answers from: its feet, and the cell above them, where
 * the top of its drawing is. Every character is a tile and a half tall, so the
 * hat of a neighbour is in the cell above his feet, and a hero who stands beside
 * the hat is beside the neighbour.
 */
function bodyCells(who: Character): Array<[number, number]> {
  const col = Math.floor(who.x)
  const row = Math.floor(who.y)
  return [
    [col, row],
    [col, row - 1]
  ]
}

/**
 * Someone near the hero, on any of the eight cells around him, who answers the
 * action key. The four sides and the four corners are all next to the hero, and
 * a tall drawing is next to him from the cell of its head as well: nobody should
 * have to hunt for the one square of a neighbour that the game listens to.
 */
export function nearbyOf(
  project: Project,
  hero: Hero,
  state?: GameState | null
): Character | null {
  const col = Math.floor(hero.x)
  const row = Math.floor(hero.y)
  const cells: Array<[number, number]> = [
    [col - 1, row],
    [col + 1, row],
    [col, row - 1],
    [col, row + 1],
    [col - 1, row - 1],
    [col + 1, row - 1],
    [col - 1, row + 1],
    [col + 1, row + 1]
  ]
  for (const [cellCol, cellRow] of cells) {
    for (const who of here(project).characters) {
      if (state && !isVisible(state, who)) continue
      if (!answersTheKey(project, who)) continue
      const covers = bodyCells(who).some((cell) => cell[0] === cellCol && cell[1] === cellRow)
      if (covers) return who
    }
  }
  return null
}

export function inFrontOf(project: Project, hero: Hero, state?: GameState | null): Character | null {
  const [col, row] = cellInFront(hero)
  // Two things can stand in one cell in a broken file: the first one that is
  // really there is the one in front.
  for (const who of here(project).characters) {
    if (Math.floor(who.x) !== col || Math.floor(who.y) !== row) continue
    if (!state || isVisible(state, who)) return who
  }
  return null
}

/** Every flag at the value it was born with: where a new game starts. */
export function startingFlags(project: Project): Record<string, FlagValue> {
  const flags: Record<string, FlagValue> = {}
  for (const flag of project.flags) flags[flag.id] = flag.start
  return flags
}

/** Two values are the same when a person would say so: no coercion games. */
function sameValue(a: FlagValue | undefined, b: FlagValue): boolean {
  if (typeof a === 'number' && typeof b === 'number') return a === b
  if (typeof a === 'boolean' && typeof b === 'boolean') return a === b
  if (typeof a === 'number' && typeof b === 'boolean') return (a !== 0) === b
  if (typeof a === 'boolean' && typeof b === 'number') return a === (b !== 0)
  return String(a ?? '') === String(b)
}

/**
 * What a gate is read against: the flags of the world, the state of its errands
 * and what the hero is carrying. A game holds all three, and so does the map of
 * the story when it pretends, which is why both go through the same question.
 *
 * The bag is optional because the map of the story pretends about flags and
 * errands only: a gate that asks about a thing reads an empty bag there.
 */
export interface Gate {
  flags: Record<string, FlagValue>
  quests: Record<string, QuestState>
  bag?: BagEntry[]
}

/** One test of a gate, read against what the story remembers now. */
export function checkTest(state: GameState, test: Test): boolean {
  return gateTest(state, test)
}

/** How many of a thing the hero is carrying: none is a perfectly good answer. */
export function bagCount(gate: Gate, itemId: string): number {
  const entry = (gate.bag ?? []).find((one) => one.id === itemId)
  return entry ? entry.count : 0
}

/**
 * A count, asked the way a flag is asked: the same four questions, so a maker
 * who has learnt one has learnt both. `atLeast` is the one a key wants, `is` the
 * one a puzzle counts with.
 */
function countHolds(have: number, op: FlagOp, want: number): boolean {
  if (op === 'atLeast') return have >= want
  if (op === 'atMost') return have <= want
  if (op === 'not') return have !== want
  return have === want
}

function gateTest(gate: Gate, test: Test): boolean {
  if (test.kind === 'quest') return (gate.quests[test.questId] ?? 'offered') === test.state
  if (test.kind === 'item') return countHolds(bagCount(gate, test.itemId), test.op, test.count)
  const current = gate.flags[test.flagId]
  if (test.op === 'atLeast' || test.op === 'atMost') {
    const left = typeof current === 'number' ? current : current === true ? 1 : 0
    const right = typeof test.value === 'number' ? test.value : Number(test.value) || 0
    return test.op === 'atLeast' ? left >= right : left <= right
  }
  const same = sameValue(current, test.value)
  return test.op === 'not' ? !same : same
}

/**
 * Does the gate open? An empty condition is open, which is what makes it
 * possible to write a choice that is always offered without saying so.
 */
export function checkCondition(state: GameState, condition: Condition): boolean {
  return gateHolds(state, condition)
}

/**
 * The same question asked of a bag of values instead of a game: the map of the
 * story asks it of the flags and the errands a person is pretending to hold, and
 * both have to answer the same way or the map would lie.
 */
export function gateHolds(gate: Gate, condition: Condition): boolean {
  if (!condition.tests.length) return true
  const results = condition.tests.map((test) => gateTest(gate, test))
  return condition.mode === 'any' ? results.some(Boolean) : results.every(Boolean)
}

/**
 * Is this one on the map at all? A prop appears when its gate opens: until then
 * it is not drawn, does not block the way and cannot be talked to. While a scene
 * plays the scene decides, because a dream may show a door before it exists.
 *
 * Somebody who walks with the hero is not standing in the place either: the line
 * draws them, and it neither blocks the way nor answers the action key, because
 * it follows instead of standing. The hero is the head of that line, so the hero
 * never blocks the hero.
 */
export function isVisible(state: GameState, who: Character): boolean {
  if (inParty(state, who.id)) return false
  if (state.cutscene) return true
  return gateHolds(state, who.visibleIf)
}

/** What one choice changes in the world, applied on the spot. */
export function applyEffect(state: GameState, project: Project, effect: Effect): void {
  switch (effect.kind) {
    case 'flag': {
      const flag = project.flags.find((one) => one.id === effect.flagId)
      if (!flag) return
      const before = state.flags[flag.id]
      if (flag.kind === 'number') {
        const current = typeof before === 'number' ? before : 0
        const value = typeof effect.value === 'number' ? effect.value : Number(effect.value) || 0
        state.flags[flag.id] = effect.op === 'add' ? current + value : effect.op === 'unset' ? 0 : value
      } else if (flag.kind === 'text') {
        state.flags[flag.id] = effect.op === 'unset' ? '' : String(effect.value)
      } else {
        const current = before === true
        state.flags[flag.id] =
          effect.op === 'add'
            ? !current
            : effect.op === 'unset'
              ? false
              : sameValue(effect.value, true)
      }
      return
    }
    case 'give':
      addItem(state, project, effect.itemId, effect.count)
      return
    case 'take':
      takeItems(state, effect.itemId, effect.count)
      return
    case 'quest': {
      const quest = project.quests.find((one) => one.id === effect.questId)
      if (!quest) return
      const now = questStateOf(state, quest)
      // A finished errand is finished: no flag and no choice reopens it.
      if (now === 'done') return
      state.quests[quest.id] =
        effect.step === 'finish' ? 'done' : effect.step === 'advance' ? 'ready' : 'active'
      return
    }
    case 'scene':
      startScene(state, project, effect.sceneId)
      return
    case 'money': {
      if (!project.coins.enabled) return
      const current = state.purse[effect.currencyId] ?? 0
      state.purse[effect.currencyId] = Math.max(0, Math.min(999999, current + effect.delta))
      return
    }
  }
}

function nodeOf(
  project: Project,
  conversationId: string | null | undefined,
  nodeId: string | null | undefined
): { talk: Conversation; node: DialogueNode } | null {
  if (!conversationId || !nodeId) return null
  const talk = project.conversations.find((one) => one.id === conversationId)
  const node = talk?.nodes.find((one) => one.id === nodeId)
  return talk && node ? { talk, node } : null
}

/**
 * The name an answer is remembered by. Answers are numbered inside their node,
 * so `c1` names a different answer in every node and in every talk: the talk and
 * the node have to come in front of it, or "only once" closes answers the player
 * never gave.
 */
function choiceKey(talkId: string, nodeId: string, choiceId: string): string {
  return `${talkId}/${nodeId}/${choiceId}`
}

/** Whether an answer was already taken. A save from before the key had the bare id. */
function choiceWasTaken(
  state: GameState,
  talkId: string | undefined,
  nodeId: string,
  choiceId: string
): boolean {
  if (state.usedChoices.includes(choiceId)) return true
  return talkId !== undefined && state.usedChoices.includes(choiceKey(talkId, nodeId, choiceId))
}

/** The answers that are on offer right now: conditions open, unused ones stay. */
export function offeredChoices(
  state: GameState,
  node: DialogueNode,
  talkId?: string
): Choice[] {
  return node.choices.filter(
    (choice) =>
      (!choice.once || !choiceWasTaken(state, talkId, node.id, choice.id)) &&
      checkCondition(state, choice.when)
  )
}

/**
 * Enters a node, skipping the ones that only point somewhere else: a node with
 * nothing to say and nothing to ask is a link, and links are not boxes.
 */
function enterNode(
  state: GameState,
  project: Project,
  who: Character,
  talk: Conversation,
  nodeId: string,
  depth = 0
): boolean {
  if (depth > MAX_NODES) return false
  const node = talk.nodes.find((one) => one.id === nodeId)
  if (!node) return false
  const choices = offeredChoices(state, node, talk.id)
  if (!node.lines.length && !choices.length) {
    if (node.next) return enterNode(state, project, who, talk, node.next, depth + 1)
    state.dialogue = null
    return true
  }
  state.dialogue = {
    speaker: spokenName(project, who),
    kind: who.kind,
    lines: node.lines.length ? [...node.lines] : [''],
    index: 0,
    page: 0,
    conversationId: talk.id,
    nodeId: node.id,
    choices: choices.map((choice) => choice.text),
    choice: 0,
    awaiting: node.lines.length === 0
  }
  return true
}

/** Starts what a character has to say, when it is a conversation and not lines. */
export function startConversation(state: GameState, project: Project, who: Character): boolean {
  if (!who.conversationId) return false
  const talk = project.conversations.find((one) => one.id === who.conversationId)
  if (!talk || !talk.nodes.length) return false
  return enterNode(state, project, who, talk, talk.nodes[0].id)
}

/** Moves the cursor of the answers, wrapping like every menu of that era. */
export function chooseDialogue(state: GameState, delta: number): boolean {
  const dialogue = state.dialogue
  if (!dialogue?.awaiting || delta === 0) return false
  const count = dialogue.choices?.length ?? 0
  if (count < 2) return false
  dialogue.choice = wrapCursor(dialogue.choice ?? 0, delta, count)
  return true
}

/** Takes the answer under the cursor: its effects, then where it leads. */
function takeChoice(state: GameState, project: Project): void {
  const dialogue = state.dialogue
  if (!dialogue?.awaiting) return
  const found = nodeOf(project, dialogue.conversationId, dialogue.nodeId)
  if (!found) {
    state.dialogue = null
    return
  }
  const options = offeredChoices(state, found.node, found.talk.id)
  const picked = options[Math.max(0, Math.min(options.length - 1, dialogue.choice ?? 0))]
  if (!picked) {
    state.dialogue = null
    return
  }
  if (picked.once) {
    const key = choiceKey(found.talk.id, found.node.id, picked.id)
    if (!state.usedChoices.includes(key)) state.usedChoices.push(key)
  }
  const before = state.cutscene
  for (const effect of picked.effects) applyEffect(state, project, effect)
  // A choice that opens a scene has said everything: the scene speaks now.
  if (state.cutscene !== before) return
  state.dialogue = null
  if (!picked.to) return
  const who = here(project).characters.find((one) => one.id === found.talk.ownerId)
  if (who) enterNode(state, project, who, found.talk, picked.to)
}

/**
 * A fight does not open on a cut: the screen goes out, the battle song starts
 * on the black, and the fight comes in. The transition of the world is used
 * when it has one, and a plain fade when it has none.
 */
function beginFight(state: GameState, project: Project, fight: Fight): void {
  const battle = project.scenes.find((scene) => scene.kind === 'battle') ?? null
  // A fight is a cut, not a slow fade: unless the game names a shape of its own,
  // the circle closes the way a ball does before a match.
  const chosen = project.transition
  const transition: TransitionId =
    chosen === 'none' || chosen === 'fade-black' || chosen === 'fade-white' ? 'iris' : chosen
  const song = project.music.enabled ? battle?.song ?? null : null
  // What the world was playing before the enemy was met, so the end of the fight
  // can give the tune back where the battle music took it.
  fight.songBefore = state.song
  // The music belongs to the engagement, so it starts with the cut and not when
  // the battle screen has already arrived.
  if (song) state.song = song
  state.transition = {
    transition,
    phase: 'out',
    elapsed: 0,
    half: 0.35,
    toCol: Math.floor(state.hero.x),
    toRow: Math.floor(state.hero.y),
    toDirection: state.hero.direction,
    sceneId: null,
    placeId: null,
    card: null,
    fight,
    song: project.music.enabled ? battle?.song ?? null : undefined
  }
}

/** The two styles that are played today; the rest only explain themselves. */
export function playableFight(kind: string): boolean {
  return kind === 'turn-types' || kind === 'cursor-timing'
}

/**
 * The seed of a fight. The design seeds a chapter fight by (chapter, encounter)
 * so it replays bit-identically; a game made here seeds each fight fresh, and
 * the seed is stored in the battle state, so the fight replays identically from
 * its state either way. Never 0: xorshift32 would stick at 0.
 */
function fightSeed(): number {
  return (1 + Math.floor(Math.random() * 0xfffffffe)) >>> 0
}

/**
 * The encounter a foe fights: the one its own card id names in the project
 * data, then the one its kind names, and only then the gentle program default.
 * A game scales chapter by chapter this way: `foes["c04-bris"]` wins over
 * `foes["farmer"]`, so one farmer can fight a harder line than the others.
 * The data is the project override over the program defaults, resolved once
 * per fight.
 */
function encounterOf(project: Project, kind: CharacterKind, id?: string) {
  const data = resolveFightData(project.combat.gen1)
  const foes = project.combat.gen1?.foes
  const encounterId = (id ? foes?.[id] : undefined) || foes?.[kind] || DEFAULT_FOE_ENCOUNTER
  const encounter = data.encounters[encounterId] ?? DEFAULT_ENCOUNTERS[DEFAULT_FOE_ENCOUNTER]
  return { data, encounterId, encounter }
}

/**
 * A foe with a battle scene starts a fight in a style the game can play. A fight
 * that a script asked for is not followed by the battle scene of the foe: the
 * script itself says what happens next, and its own steps are waiting.
 */
function startFight(
  state: GameState,
  project: Project,
  foe: Character,
  aftermath = true
): boolean {
  if (!playableFight(project.combat.kind)) return false
  if (!foe.battleSceneId) return false
  const mode: FightMode = project.combat.kind === 'cursor-timing' ? 'cursor' : 'turns'
  // The battle names the person the card names, the same name the dialogue
  // speaks under, and only a card without one falls back to the kind.
  const name = nameOf(project, foe)
  // The hero's card shows the body the player is walking as now, so a chapter
  // that changes the hero fights under that person's name.
  const hero = heroCard(project, state.heroId)
  const heroName = hero ? nameOf(project, hero) : t('Hero')
  const sceneId = aftermath ? foe.battleSceneId : null
  if (mode === 'cursor') {
    // The sliding mark keeps its own minigame: §6 does not apply to it.
    const hearts = project.rules.health === 'hearts'
    const hp = cursorFoeHpOf(foe.kind)
    beginFight(
      state,
      project,
      createFight({
        foeId: foe.id,
        sceneId,
        scripted: !aftermath,
        foeName: name,
        heroName,
        foeKind: foe.kind,
        mode,
        log: [t('{name} wants to fight!', { name })],
        mark: {
          foeHp: hp,
          foeMax: hp,
          heroHp: hearts ? state.hp : 20,
          heroMax: hearts ? project.rules.hearts : 20,
          heroHeart: hearts,
          at: 0.5,
          way: 1
        }
      })
    )
    return true
  }
  // The Gen-1 battle of §6: the encounter of the foe's own card, then of its
  // kind, with the data of the project over the program defaults.
  const { data, encounterId, encounter } = encounterOf(project, foe.kind, foe.id)
  beginFight(
    state,
    project,
    createFight({
      foeId: foe.id,
      sceneId,
      scripted: !aftermath,
      foeName: name,
      heroName,
      foeKind: foe.kind,
      mode,
      log: [t('{name} wants to fight!', { name })],
      battle: createBattle({ encounterId, encounter, seed: fightSeed(), data })
    })
  )
  return true
}

/**
 * The encounter a wild beast is played as: the one the project names for the
 * wilds in `foes.wild`, and the gentle first one when it names none. A table
 * says which beast comes out and at what level; this says who the player fights
 * as and how the beast cycles its moves, so a game can hand the wilds its own
 * player and its own script.
 */
function wildBase(project: Project) {
  const data = resolveFightData(project.combat.gen1)
  const wildId = project.combat.gen1?.foes?.wild ?? DEFAULT_FOE_ENCOUNTER
  const encounter = data.encounters[wildId] ?? DEFAULT_ENCOUNTERS[DEFAULT_FOE_ENCOUNTER]
  return { data, wildId, encounter }
}

/**
 * One byte of the wild generator, and the state it leaves behind: the low byte
 * of the next xorshift32 state. Keeping the state in the game and in the save is
 * what makes a sequence of encounters replayable, the way a battle's seed makes
 * a fight replayable.
 */
function wildByte(state: GameState): number {
  state.wildSeed = xorshift32(seedOf(state.wildSeed))
  return state.wildSeed & 0xff
}

/**
 * The body a beast of a table is drawn as. A fighter named after a kind of the
 * palette is that kind — any kind, whatever shelf of the palette it sits on, so a
 * `dog` is a dog and a `raviolo` is a raviolo — and anything else wears the kind the
 * slot names. A slime is what is left when the slot names nothing the palette ever
 * drew, because the battle draws a frame and not a sheet.
 */
function wildKindOf(slot: EncounterSlot): CharacterKind {
  if (slot.foe in CHARACTERS) return slot.foe as CharacterKind
  return slot.kind ?? 'slime'
}

/**
 * A wild beast out of the tall grass, the cave floor, the water or the sand: a
 * fight against a foe that is not on the map, so winning it removes nothing from
 * the world. The battle scene of the project plays afterwards, if there is one.
 *
 * Two rules live here. A `table` is the weighted one: a byte of the wild
 * generator walks the ten slots, the next byte says the level in the band, and
 * the seed the draws leave is the seed the battle starts from. No table is the
 * flat rule a world was written with before tables existed: one of the kinds,
 * uniformly, at the level its encounter already names. That one is kept exactly
 * as it was, random pick included.
 */
function startWildFight(state: GameState, project: Project, table: EncounterTable | null): void {
  const hero = heroCard(project, state.heroId)
  const heroName = hero ? nameOf(project, hero) : t('Hero')
  const battle = project.scenes.find((scene) => scene.kind === 'battle') ?? null
  if (!table) {
    const foes = project.combat.encounters.foes
    if (!foes.length) return
    const kind = foes[Math.floor(Math.random() * foes.length)]
    // A wild beast has no card, so its kind is its name.
    const name = t(CHARACTERS[kind].name)
    const { data, encounterId, encounter } = encounterOf(project, kind)
    beginFight(
      state,
      project,
      createFight({
        foeId: 'wild',
        sceneId: battle?.id ?? null,
        foeName: name,
        heroName,
        foeKind: kind,
        mode: 'turns',
        log: [t('A wild {name} appears!', { name })],
        battle: createBattle({ encounterId, encounter, seed: fightSeed(), data })
      })
    )
    return
  }
  const { data, wildId, encounter: base } = wildBase(project)
  // A slot whose fighter the world does not have cannot be fought: it is skipped
  // and the bytes it would have taken go to the beasts that are here.
  const slot = slotOfTable(table, wildByte(state), (one) => Boolean(data.fighters[one.foe]))
  if (!slot) return
  const level = levelOfSlot(slot, wildByte(state))
  const name = data.fighters[slot.foe]?.name ?? slot.foe
  const encounter: EncounterData = {
    player: base.player,
    playerLevel: base.playerLevel,
    enemy: slot.foe,
    enemyLevel: level,
    script: [...base.script]
  }
  beginFight(
    state,
    project,
    createFight({
      foeId: 'wild',
      sceneId: battle?.id ?? null,
      foeName: name,
      heroName,
      foeKind: wildKindOf(slot),
      mode: 'turns',
      log: [t('A wild {name} appears!', { name })],
      battle: createBattle({ encounterId: wildId, encounter, seed: state.wildSeed, data })
    })
  )
}

/** Does a solid tile or a solid character sit on this cell? The trainer itself
 *  and the hero never block a sight line. */
function sightBlockedAt(
  scene: Place,
  map: GameMap,
  col: number,
  row: number,
  ignore: string[]
): boolean {
  if (!inMap(map, col, row)) return true
  const tile = tileAt(map, col, row)
  if (TILES[tile]?.solid) return true
  for (const character of scene.characters) {
    if (ignore.includes(character.id) || character.kind === 'hero') continue
    if (!CHARACTERS[character.kind]?.solid) continue
    if (Math.floor(character.x) === col && Math.floor(character.y) === row) return true
  }
  return false
}

/**
 * Can this trainer see the hero, under the project's sight rule? Pure, so the
 * tests can walk the hero around: facing direction and reach in tiles, a full
 * circle when asked, and walls in the way when the rule says so.
 */
export function seesHero(
  project: Project,
  scene: Place,
  trainer: Character,
  heroX: number,
  heroY: number,
  /** The ground of now, when there is a game in hand: a chapter can wall a road. */
  ground: GameMap = scene.map
): boolean {
  const rule = project.combat.sight
  if (!rule?.on || project.combat.kind !== 'turn-types') return false
  if (!trainer.battleSceneId) return false
  const tc = Math.floor(trainer.x)
  const tr = Math.floor(trainer.y)
  const hc = Math.floor(heroX)
  const hy = Math.floor(heroY)
  const dc = hc - tc
  const dr = hy - tr
  let inSight = false
  if (rule.fullCircle) {
    inSight = Math.max(Math.abs(dc), Math.abs(dr)) <= rule.tiles
  } else if (trainer.direction === 'up' && dc === 0 && dr < 0) {
    inSight = -dr <= rule.tiles
  } else if (trainer.direction === 'down' && dc === 0 && dr > 0) {
    inSight = dr <= rule.tiles
  } else if (trainer.direction === 'left' && dr === 0 && dc < 0) {
    inSight = -dc <= rule.tiles
  } else if (trainer.direction === 'right' && dr === 0 && dc > 0) {
    inSight = dc <= rule.tiles
  }
  if (!inSight || (dc === 0 && dr === 0)) return false
  if (!rule.wallsBlock) return true
  // Walk the line of cells between the trainer and the hero: a wall on it hides.
  const steps = Math.max(Math.abs(dc), Math.abs(dr))
  const ignore = [trainer.id]
  for (let i = 1; i < steps; i++) {
    const col = tc + Math.round((dc * i) / steps)
    const row = tr + Math.round((dr * i) / steps)
    if (sightBlockedAt(scene, ground, col, row, ignore)) return false
  }
  return true
}

/**
 * A trainer who sees the hero starts its fight. Optional rule, off by default.
 * A beaten trainer is gone from the map, so it never triggers again in the same
 * game; a trainer a flag hides is not there at all, so sight walks past it —
 * which is how a world keeps a trainer beaten across a save, in a flag its
 * battle scene writes and its card reads (`visibleIf`).
 */
export function maybeSightFight(state: GameState, project: Project): void {
  if (state.fight || state.cutscene || state.transition || state.dialogue || state.ask) return
  const rule = project.combat.sight
  if (!rule?.on || project.combat.kind !== 'turn-types') return
  const scene = here(project)
  // The ground of now, once for every trainer of the scene: a chapter can wall a
  // road, and a wall is a wall for the eyes of whoever is looking down it.
  const ground = sceneMap(project, state, scene)
  for (const character of scene.characters) {
    if (!character.battleSceneId) continue
    // Nobody is seen where nobody stands: a card its own condition hides is a
    // trainer who left, and a fight against it would be against a ghost.
    if (!isVisible(state, character)) continue
    if (seesHero(project, scene, character, state.hero.x, state.hero.y, ground)) {
      startFight(state, project, character)
      return
    }
  }
}

/**
 * Rolls for a wild encounter when the hero steps onto a new cell.
 *
 * The ground under the hero decides the table: tall grass, the cave floor, the
 * water, the sand or the flowers. A table of this place and ground is the whole
 * rule — its rate in 256ths, then its slots — and a rate of zero means the ground
 * is quiet on purpose, so the flat rule does not step in behind it. With no table
 * anywhere, the world plays the flat rule it was written with: tall grass, a
 * percent per step, one of the kinds. The roll is a parameter so the tests can
 * decide it; in the game it is chance.
 */
export function maybeEncounter(state: GameState, project: Project, roll = Math.random()): void {
  if (state.fight || state.cutscene || state.transition || state.dialogue) return
  const col = Math.floor(state.hero.x)
  const row = Math.floor(state.hero.y)
  const cell = `${col},${row}`
  if (state.lastCell === cell) return
  state.lastCell = cell
  if (project.combat.kind !== 'turn-types') return
  const scene = here(project)
  if (!inMap(scene.map, col, row)) return
  // The grass the hero is standing in is the grass of now: a chapter that turns
  // the meadow into a road turns the wild things out of it too.
  const terrain = terrainOfTile(tileHere(project, state, col, row))
  if (!terrain) return
  const table = encounterTableFor(project, scene.id, terrain)
  if (table) {
    if (table.rate <= 0) return
    // The rate is a byte of its own: a step of this ground fights when the roll
    // falls in it, and 256 fights on every step.
    if (roll * 256 >= table.rate) return
    startWildFight(state, project, table)
    return
  }
  const enc = project.combat.encounters
  if (terrain !== 'tall-grass' || !enc.foes.length || enc.chance <= 0) return
  if (roll * 100 >= enc.chance) return
  startWildFight(state, project, null)
}

/** The action key inside a fight: play the chosen move, or close a finished one. */
export function fightConfirm(state: GameState, project: Project): void {
  const fight = state.fight
  if (!fight) return
  if (fight.phase) {
    endFight(state, project)
    return
  }
  const events = fight.mode === 'cursor' ? playCursorTurn(fight, Math.random()) : playTurn(fight)
  for (const event of events) logFightEvent(fight, event)
  fight.log = fight.log.slice(-3)
  // A hit that lands stops the world for a breath, like on the handhelds. The
  // one that shakes is the one that lost the points, as in the fight in the open.
  const hit = events
    .filter((event): event is HurtEvent => {
      return (event.kind === 'damage' || event.kind === 'residual' || event.kind === 'recoil') && event.hurt > 0
    })
    .pop()
  if (hit) {
    const who: Side = hit.kind === 'damage' ? (hit.side === 'hero' ? 'foe' : 'hero') : hit.side
    state.hitStop = { left: HIT_STOP_SECONDS, who }
  }
}

/** The name of a stat stage, for the log. */
function stageName(stat: StageStat): string {
  switch (stat) {
    case 'atk':
      return t('Attack')
    case 'def':
      return t('Defense')
    case 'spd':
      return t('Speed')
    case 'spc':
      return t('Special')
    case 'acc':
      return t('accuracy')
    case 'eva':
      return t('evasion')
  }
}

function logFightEvent(fight: Fight, event: FightEvent): void {
  const nameOf = (side: Side): string => (side === 'hero' ? t('The hero') : fight.foeName)
  const losesHp = (side: Side, hurt: number): string =>
    side === 'hero'
      ? t('The hero loses {n} HP.', { n: String(hurt) })
      : t('The foe loses {n} HP.', { n: String(hurt) })
  switch (event.kind) {
    case 'marker':
      fight.log.push(
        event.grade === 'perfect'
          ? t('A clean hit on the middle!')
          : event.grade === 'hit'
            ? t('The hit lands.')
            : t('The mark goes past.')
      )
      break
    case 'move':
      fight.log.push(
        event.side === 'hero'
          ? t('The hero uses {move}.', { move: event.move })
          : t('{name} uses {move}.', { name: fight.foeName, move: event.move })
      )
      break
    case 'miss':
      fight.log.push(t('{move} missed!', { move: event.move }))
      break
    case 'damage':
      if (event.crit) fight.log.push(t('A critical hit!'))
      if (event.note === 'super') fight.log.push(t('It is super effective!'))
      else if (event.note === 'not') fight.log.push(t('It is not very effective…'))
      // event.side is the attacker: the points are lost by the other side.
      fight.log.push(losesHp(event.side === 'hero' ? 'foe' : 'hero', event.hurt))
      break
    case 'stage':
      if (event.delta === 0) fight.log.push(t('Nothing happens.'))
      else
        fight.log.push(
          event.delta > 0
            ? t("{name}'s {stat} rose!", { name: nameOf(event.side), stat: stageName(event.stat) })
            : t("{name}'s {stat} fell!", { name: nameOf(event.side), stat: stageName(event.stat) })
        )
      break
    case 'status':
      fight.log.push(
        event.status === 'BRN'
          ? t('{name} was burned!', { name: nameOf(event.side) })
          : event.status === 'PSN'
            ? t('{name} was poisoned!', { name: nameOf(event.side) })
            : event.status === 'PAR'
              ? t('{name} is paralyzed!', { name: nameOf(event.side) })
              : t('{name} fell asleep!', { name: nameOf(event.side) })
      )
      break
    case 'residual':
      fight.log.push(losesHp(event.side, event.hurt))
      break
    case 'recoil':
      fight.log.push(t('{name} is hit with recoil!', { name: nameOf(event.side) }))
      break
    case 'cannotAct':
      fight.log.push(
        event.reason === 'SLP'
          ? t('{name} is fast asleep.', { name: nameOf(event.side) })
          : event.reason === 'PAR'
            ? t('{name} is fully paralyzed!', { name: nameOf(event.side) })
            : t('{name} woke up!', { name: nameOf(event.side) })
      )
      break
    case 'faint':
      fight.log.push(
        event.side === 'hero' ? t('The hero faints…') : t('{name} faints!', { name: fight.foeName })
      )
      break
    case 'ran':
      fight.log.push(t('Got away safely!'))
      break
    case 'won':
    case 'lost':
      // The faint of the side that reached 0 HP already says it.
      break
  }
}

/** A fight is over: the foe, the hearts and the scene it came from are settled. */
function endFight(state: GameState, project: Project): void {
  const fight = state.fight
  if (!fight) return
  const foe = here(project).characters.find((one) => one.id === fight.foeId) ?? null
  const sceneId = fight.scripted ? null : fight.sceneId ?? foe?.battleSceneId ?? null
  const phase = fight.phase
  const songBefore = fight.songBefore ?? state.song
  state.fight = null
  // The battle song ends with the battle: the place's own tune comes back, and a
  // place with no tune of its own gets back the one that was playing before it.
  if (project.music.enabled) state.song = songOfPlace(project, songBefore)
  if (phase === 'lost') {
    if (project.rules.health === 'hearts') state.hp = project.rules.hearts
    respawnTo(state, state.start)
    return
  }
  if (phase === 'won') {
    if (foe) here(project).characters = here(project).characters.filter((one) => one.id !== foe.id)
    if (project.rules.health === 'hearts') {
      // The hearts of the world are the share of the battle bar that is left.
      const hp = fight.battle ? fight.battle.player.hp : (fight.mark?.heroHp ?? 1)
      const max = fight.battle ? fight.battle.player.maxHp : (fight.mark?.heroMax ?? 1)
      state.hp = Math.max(1, Math.min(project.rules.hearts, Math.round((hp / max) * project.rules.hearts)))
    }
    if (sceneId) startScene(state, project, sceneId)
  }
  // A fight that was fled leaves the world as it was: won, lost or fled (§6).
}

/**
 * The talk key does two things: opens the dialogue with whoever is in front,
 * or moves the open one along. Returns true when something happened.
 */
/**
 * One press of the action button, from a controller: the window that is open
 * takes it first, and only the open world goes on to the action key. The keys of
 * a keyboard reach the same windows through their own door, so a player with a
 * pad is not a player with half a game.
 */
export function pressKey(state: GameState, project: Project, action: 'act' | 'back'): boolean {
  const code = action === 'act' ? 'Enter' : 'Escape'
  // The maker of heroes is a screen of its own, and it has no way back: a new
  // game has to end somewhere.
  if (state.creator) return action === 'act' ? creatorKey(state, project, code) : false
  if (state.bagOpen) return bagKey(state, project, code)
  if (state.pause) return pauseKey(state, project, code)
  if (state.pick) return pickKey(state, project, code)
  if (state.journalOpen) return journalKey(state, project, code)
  if (state.dossierOpen) return dossierKey(state, project, code)
  if (state.menu) return action === 'act' ? menuConfirm(state, project) : false
  if (action === 'back') return false
  return talk(state, project)
}

export function talk(state: GameState, project: Project): boolean {
  // A question with two answers owns the action key: the press confirms the one
  // the player picked. Without this the answer never comes back to the engine,
  // and a horse could never be ridden in an exported game.
  if (state.ask) return answerAsk(state, project, state.ask.yes !== false)
  if (state.fight) {
    fightConfirm(state, project)
    return true
  }
  if (state.dialogue) {
    advanceDialogue(state, project)
    return true
  }
  // A message the box could not hold is read a page at a time: the same press
  // that turns the page of a dialogue turns the page of a message, while there
  // is a page left to turn. A message of one page is no business of the key.
  if (turnNotice(state)) return true
  // A menu is a menu: the action key belongs to the bag and the journal while
  // they are open.
  if (state.bagOpen || state.journalOpen || state.dossierOpen) return false
  if (state.pause || state.pick) return false
  if (state.menu) return false
  // During a scene the hero does not chat with the neighbours.
  if (state.cutscene || state.transition) return false
  // In the style that fights on the map the action key is the blade, when a
  // creature stands in the cell in front. Everything else it used to do, it
  // still does: the two are the same press.
  if (strike(state, project)) return true
  // What is in front comes first; a thing beside the hero answers as well, so a
  // chest, a sign or a neighbour is reachable from any of the four sides. With
  // nothing on those, the cell of a neighbour's head and the four corners are
  // still next to the hero, and they answer too.
  const who =
    inFrontOf(project, state.hero, state) ??
    besideOf(project, state.hero, state) ??
    nearbyOf(project, state.hero, state)
  // Whoever answers the key is somebody the hero has met, and the card appears
  // even when what follows is a chest or a bed: `meet` keeps the people and lets
  // the furniture go by.
  if (who) meet(state, who)
  // A bed ends the day, and it answers before anything else: the hero who walks
  // up to it and presses the key means to sleep, not to chat.
  if (who && who.kind === 'bed' && sleepInBed(state, project)) return true
  // With nobody in front, the action key works the field: tilling, planting,
  // watering and picking all happen on the cell the hero faces.
  if (!who && farmAction(state, project)) return true
  // A thing you can ride answers the action key before anything else: that is
  // how you get on it.
  if (who && who.ride && !state.riding) return askToMount(state, who)
  if (who) {
    // An animal of the farm eats, and the morning after it gives.
    if (animalAction(state, project, who)) return true
    // A morning word with a neighbour is worth a little more than the last one.
    bumpBond(state, project, who)
    // A chest, a crate, a gem: whatever is inside comes out once.
    if (takeGift(state, project, who)) return true
    // Somebody with an errand to give has three things to say.
    const errand = questByGiver(project, who.id)
    if (errand && talkQuest(state, project, errand)) return true
    // The meeting a maker wrote: a scene that plays the first time the hero
    // comes up to this one, and never again. After it, the talk is the talk.
    if (
      who.faceSceneId &&
      !state.faced.includes(who.id) &&
      startScene(state, project, who.faceSceneId)
    ) {
      state.faced.push(who.id)
      return true
    }
    // A foe does not chat: it starts the fight. With the turn mechanic the fight
    // is played on a screen of its own and the scene is its ending.
    if (who.battleSceneId && startFight(state, project, who)) return true
    if (who.battleSceneId && startScene(state, project, who.battleSceneId)) return true
  }
  if (who) {
    // Speaking to the person an errand is about is the errand itself: the
    // thanks can come later, at the other end of the map.
    for (const quest of project.quests) {
      if (quest.kind !== 'talk' || questStateOf(state, quest) !== 'active') continue
      if (quest.targetId === who.id) state.quests[quest.id] = 'ready'
    }
  }
  if (!who) {
    // Nobody in front: the action key is how you get off.
    if (state.riding) return dismount(state, project)
    // Nobody to talk to: the action key still answers when it is the water
    // saying no.
    const [col, row] = cellInFront(state.hero)
    if (project.rules.water === 'warn' && waterHere(project, state, col, row)) {
      tell(state, t('You cannot swim.'))
      return true
    }
    if (project.rules.water === 'block' && waterHere(project, state, col, row)) {
      tell(state, t('The water is too deep.'))
      return true
    }
    return false
  }
  // A conversation, when the character has one, is the whole truth: the plain
  // lines stay as the fallback of a world that was written before branches.
  if (startConversation(state, project, who)) return true
  const lines = who.lines.length ? who.lines : defaultLines(who.kind)
  return speak(state, project, who, lines)
}

/**
 * Next page of a long line, next line, or close when that was the last one.
 * Reading is never skipped: a line that needed three pages takes three presses.
 */
export function advanceDialogue(state: GameState, project: Project): void {
  const dialogue = state.dialogue
  if (!dialogue) return
  // The lines are read: the action key is the answer, not the next page.
  if (dialogue.awaiting) {
    takeChoice(state, project)
    return
  }
  const pages = Math.max(1, dialogue.pages ?? 1)
  if ((dialogue.page ?? 0) + 1 < pages) {
    dialogue.page = (dialogue.page ?? 0) + 1
    return
  }
  // A new line has pages of its own, and the drawing will count them again: the
  // count of the line before must not be believed for a moment.
  dialogue.page = 0
  dialogue.pages = undefined
  if (dialogue.index + 1 < dialogue.lines.length) {
    dialogue.index += 1
    return
  }
  const found = nodeOf(project, dialogue.conversationId, dialogue.nodeId)
  if (found) {
    if (offeredChoices(state, found.node, found.talk.id).length) {
      // The question stays on the screen; the rest of what was said has had its
      // turn, and the answers take the room under it.
      dialogue.lines = [dialogue.lines[dialogue.lines.length - 1] ?? '']
      dialogue.index = 0
      dialogue.pages = undefined
      dialogue.awaiting = true
      dialogue.choice = 0
      return
    }
    if (found.node.next) {
      const who = here(project).characters.find((one) => one.id === found.talk.ownerId)
      state.dialogue = null
      if (who) enterNode(state, project, who, found.talk, found.node.next)
      return
    }
  }
  state.dialogue = null
}

export interface View {
  /** Top left corner, in tiles (it can sit mid-tile). */
  x: number
  y: number
  cols: number
  rows: number
}

/**
 * A frame centred on the hero. The map is what it is: where it ends, the
 * background shows through, so the world has a border instead of a wall of
 * invented ground. A scene can borrow the camera with `look`.
 */
export function camera(
  state: GameState,
  project: Project,
  cols: number,
  rows: number
): View {
  const map = here(project).map
  // Never more than the map: a window wider than the world would only look at
  // the background on both sides.
  const width = Math.min(Math.max(cols, 1), map.cols)
  const height = Math.min(Math.max(rows, 1), map.rows)
  const focusX = state.focus ? state.focus.x : state.hero.x
  const focusY = state.focus ? state.focus.y : state.hero.y
  // A map that fits in the window does not scroll: along that axis the camera
  // stays at the edge of the map, and the frame centres it, so the black around
  // it is even on both sides. A larger map keeps walking with the hero, and
  // where it ends the background shows through, as it always did.
  const x = map.cols <= cols ? 0 : focusX - width / 2
  const y = map.rows <= rows ? 0 : focusY - height / 2
  return { x, y, cols: width, rows: height }
}

/** Which walking frame to draw: 0 still, 1 and 2 mid-step, cycling 0-1-0-2. */
export function walkFrame(steps: number): number {
  // Three phases per step: slower than the original four, quicker than two —
  // the walk of a cartridge, give or take.
  const phase = Math.floor(steps * 3) % 4
  return phase === 1 ? 1 : phase === 3 ? 2 : 0
}

/** The effects a scene step can use, for the editor's drop down. */
export const EFFECTS: ActorEffect[] = ACTOR_EFFECTS
