// The project model: map, ground, characters, portals, scenes, sprite sheets.
// Data and arithmetic only, shared by the editor, Play mode, the exported game
// and the tests.

import { canWearDoll, DOLL_BODIES, normalizeDoll, type Doll, type DollBody } from './doll'
import { FINISHES, type FinishId } from './look'
import { t } from './i18n'
import { cloneSong, normalizeMusic, type MusicConfig } from './music'
import { normalizeGen1Config, resolveFightData, type Gen1Config } from './fight'

/** Side of one tile, in pixels. 16 is the size the art was drawn for. */
export const TILE_SIZE = 16

/**
 * Characters are drawn taller than a tile, with their feet on the bottom edge.
 * The extra pixels above the tile are the head, and they do not block anything.
 */
export const CHARACTER_HEIGHT = 24

/**
 * Where a character's feet sit inside its cell, measured from the top as a
 * fraction of the cell. Not 0.5: standing exactly in the middle makes a sprite
 * look like it is hovering above the floor.
 */
export const FEET_IN_CELL = 0.75

/** How big a brand new world is, in tiles. */
export const DEFAULT_COLS = 40
export const DEFAULT_ROWS = 25

/** A rectangle in pixels, measured from the top left corner of a cell. */
export interface Box {
  x: number
  y: number
  w: number
  h: number
}

export interface TileDefinition {
  /** The name shown in the palette. */
  name: string
  /** True when you cannot walk on it. */
  solid: boolean
}

/**
 * The available grounds, in order: the position in this list is the number
 * stored in the map. Appending a new one never breaks saved projects.
 *
 * The name sits on a line of its own, the way the names of the characters do:
 * scripts/i18n-extract.mjs reads the names of a table out of the lines that
 * declare them, and a ground whose name never reaches the catalogue is a ground
 * nobody can translate.
 */
export const TILES: TileDefinition[] = [
  {
    name: 'Grass',
    solid: false
  },
  {
    name: 'Tall grass',
    solid: false
  },
  {
    name: 'Path',
    solid: false
  },
  {
    name: 'Sand',
    solid: false
  },
  {
    name: 'Water',
    solid: true
  },
  {
    name: 'Stone',
    solid: false
  },
  {
    name: 'Wall',
    solid: true
  },
  {
    name: 'Tree',
    solid: true
  },
  {
    name: 'Flowers',
    solid: false
  },
  {
    name: 'Roof',
    solid: true
  },
  {
    name: 'Bridge',
    solid: false
  },
  {
    name: 'Bush',
    solid: true
  },
  {
    name: 'Rock',
    solid: true
  },
  // Turned earth: what a field is made of. Last, so the numbers of every map
  // painted before this ground existed keep their meaning.
  {
    name: 'Soil',
    solid: false
  },
  // The city grounds. Asphalt is the road, the sidewalk runs beside it, and a
  // plain wall is the face of a building seen from the inside: plaster without
  // the timber baseboard, so the courses go on from one cell to the next.
  {
    name: 'Asphalt',
    solid: false
  },
  {
    name: 'Sidewalk',
    solid: false
  },
  {
    name: 'Wall 2',
    solid: true
  },
  // Rock, for the caves and the ruins the palette could not build before: two
  // faces that fill the cell, and a block of dressed white stone for a castle.
  {
    name: 'Brown rock',
    solid: true
  },
  {
    name: 'Dark rock',
    solid: true
  },
  {
    name: 'White rock',
    solid: true
  },
  // A railing, in the three pieces a row of it needs: where it starts, what
  // goes in the middle, and where it ends. The posts live in the two ends, so a
  // row is start, middle as far as it goes, end.
  {
    name: 'Railing start',
    solid: true
  },
  {
    name: 'Railing middle',
    solid: true
  },
  {
    name: 'Railing end',
    solid: true
  },
  // A mountain of rock, which is a face and not a wall of blocks: the three
  // grounds are one cliff, one with the bones of what was buried in it and one
  // with a fossil, so a cave wall has something to say in it.
  {
    name: 'Cliff face',
    solid: true
  },
  {
    name: 'Cliff with bones',
    solid: true
  },
  {
    name: 'Cliff with fossils',
    solid: true
  },
  // The inside of a house, which the palette could not furnish before: three
  // floors, three faces of wall and the furniture a room is made of. The chair
  // is the one piece you can walk through — a room full of solid chairs is a
  // room nobody can cross — and the plaster walls carry a timber baseboard along
  // their bottom edge, so the side the floor is on reads at a glance.
  {
    name: 'Wood floor',
    solid: false
  },
  {
    name: 'Tile floor',
    solid: false
  },
  {
    name: 'Carpet',
    solid: false
  },
  {
    name: 'Brick wall',
    solid: true
  },
  {
    name: 'Plaster wall',
    solid: true
  },
  // The north wall of a room: the same plaster, with a lit window in the middle,
  // so a row of them reads as a wall with windows and not as a row of holes.
  {
    name: 'Window wall',
    solid: true
  },
  {
    name: 'Bed',
    solid: true
  },
  {
    name: 'Table',
    solid: true
  },
  {
    name: 'Shelf',
    solid: true
  },
  {
    name: 'Counter',
    solid: true
  },
  {
    name: 'Chair',
    solid: false
  },
  {
    name: 'Fireplace',
    solid: true
  },
  // The grounds of a yard: warm cobbles, pale gravel, a clipped hedge and a
  // picket fence. The fence is drawn on a lawn of its own, the way the railing is
  // drawn on stone — a ground is one picture and cannot borrow the ground
  // beneath it.
  {
    name: 'Cobbles',
    solid: false
  },
  {
    name: 'Gravel',
    solid: false
  },
  {
    name: 'Hedge',
    solid: true
  },
  {
    name: 'Fence',
    solid: true
  },
  // The signature grounds of a scenario: the fire a hell is made of and the
  // aftermath of it, the winter places, the crystal of a wizard's castle, the board
  // of a cyber world, the pale of a dream, the flooded field of a river and the
  // greasy floor of an infernal room. Appended, as every ground before them was: a
  // map painted yesterday keeps every number it wrote.
  //
  // Lava blocks the way — a lake of fire is crossed on a bridge, which is what a
  // bridge is for — and so do the reeds, which are a hedge that grows out of the
  // water. The rest are floors, and the feet of a character stand on them like on
  // any other ground: the marsh is water you can walk in, not water that takes you.
  {
    name: 'Lava',
    solid: true
  },
  {
    name: 'Embers',
    solid: false
  },
  {
    name: 'Scorched ground',
    solid: false
  },
  {
    name: 'Ash',
    solid: false
  },
  {
    name: 'Ice',
    solid: false
  },
  {
    name: 'Snow field',
    solid: false
  },
  {
    name: 'Crystal floor',
    solid: false
  },
  {
    name: 'Circuit floor',
    solid: false
  },
  {
    name: 'Cloud floor',
    solid: false
  },
  {
    name: 'Marsh',
    solid: false
  },
  {
    name: 'Reeds',
    solid: true
  },
  {
    name: 'Flesh floor',
    solid: false
  }
]

/** The default ground: when nothing is chosen, it is always grass. */
export const GRASS = 0

export type CharacterKind =
  | 'hero'
  | 'farmer'
  | 'mage'
  | 'cat'
  | 'cow'
  | 'chicken'
  | 'sign'
  | 'chest'
  | 'crate'
  | 'gem'
  | 'crop'
  | 'horse'
  | 'boat'
  | 'scooter'
  | 'ebike'
  | 'tree'
  | 'bush'
  | 'rock'
  | 'reef'
  | 'lighthouse'
  | 'fence'
  | 'cone'
  | 'window'
  | 'table'
  | 'bed'
  | 'chair'
  | 'cabinet'
  | 'tv'
  | 'trainer'
  | 'nurse'
  | 'doctor'
  | 'seller'
  | 'slime'
  | 'moth'
  | 'lizard'
  | 'fish'
  | 'bird'
  | 'golem'
  // The city, the field and the things that walk at night.
  | 'dog'
  | 'sheep'
  | 'pig'
  | 'warden'
  | 'robot'
  | 'ghost'
  | 'bat'
  | 'spider'
  | 'skeleton'
  | 'eye'
  | 'fountain'
  | 'fountain-marble'
  | 'statue'
  | 'statue-gold'
  | 'guitar'
  // The things an errand is about, one drawing each.
  | 'plectrum'
  | 'witch-gem'
  | 'sugared-almond'
  | 'raviolo'
  | 'sheet-music'
  | 'magic-mushroom'

/**
 * Something the hero can climb on: it changes the sprite, the speed, and, for
 * the things that float, which ground will carry the hero.
 *
 * No physics and no second body: while the hero rides, they stand on the
 * vehicle's cell and are drawn with the vehicle's picture, which is exactly how
 * the games this one learns from did it.
 */
export interface Ride {
  /** Times the walking speed: 1.5 is a cart, 3 is a gallop. */
  speed: number
  /** True when it floats, so the rules about water stop nothing. */
  floats: boolean
}

/**
 * Where a thing may walk, and where it may stand.
 *
 * It is a property of the thing, not of the world: a fish lives in the water, a
 * boulder never moves, a rowan tree stops nothing. The world's water rule still
 * says what water does to the hero — `both` is the thing saying "the world
 * decides", which is what every character written before this existed means.
 */
export type MovesRule = 'land' | 'water' | 'both' | 'still'

export const MOVES_RULES: MovesRule[] = ['land', 'water', 'both', 'still']

/**
 * Where a kind may be placed on the map: on walkable land, in the water, or on
 * the wall or roof of a building. 'any' is the default for people, props and
 * vehicles; decorations carry their own rule, so a reef never ends up in a
 * meadow and a window never floats in a pond.
 */
export type TerrainRule = 'any' | 'land' | 'water' | 'building'

// The speeds a mount may go, in walking paces. The last one is the city two: a
// scooter and a courier bike are faster than a gallop, and the field has to be
// able to show what they were given.
export const RIDE_SPEEDS = [1.5, 2, 3, 4]

/** What a horse goes like before anybody changes it. */
export const DEFAULT_RIDE: Ride = { speed: 2, floats: false }

export interface CharacterDefinition {
  /** The name shown in the palette. */
  name: string
  /** True when the character blocks the way. */
  solid: boolean
  /** What they say out of the box: you can play before writing a word. */
  lines: string[]
  /** Where this kind may walk before anybody says otherwise. */
  moves: MovesRule
  /**
   * What this kind is like to ride, when it is meant to be ridden at all. The
   * maker copies it onto the character when it is placed, and the field stays
   * editable per character: one horse can be faster than the other.
   */
  ride?: Ride
  /** Where this kind may be placed; 'any' when nothing says otherwise. */
  terrain?: TerrainRule
  /**
   * True for the animals of a farm: the action key feeds them, and the morning
   * after a meal they give the thing the world gave them.
   */
  animal?: boolean
  /**
   * The ANIMATED flag: when true, the drawing has two idle frames, shown half a
   * second apart while the thing stands still. Stone and nailed-down furniture
   * stay still; living things, vehicles and loose bits move.
   */
  animated?: boolean
}

/**
 * Who can be placed on the map. Everyone comes with a ready line, which is the
 * reason a freshly made world is already playable.
 */
export const CHARACTERS: Record<CharacterKind, CharacterDefinition> = {
  // People walk wherever the world lets them: the water rule is the world's.
  hero: { name: 'Hero', solid: true, lines: [], moves: 'both', animated: true},
  farmer: {
    name: 'Farmer',
    solid: true,
    moves: 'both',
    lines: ['Nice weather today.', 'If you are after the treasure, look behind the houses.'],
    animated: true
  },
  mage: { name: 'Mage', solid: true, moves: 'both', lines: ['Were you looking for something?'], animated: true},
  cat: { name: 'Cat', solid: true, moves: 'both', lines: ['Meow.'], animated: true},
  // The two of the barn. They stay on dry land, they eat what a feed item is,
  // and the morning after a meal they give their own thing once.
  cow: {
    name: 'Cow',
    solid: true,
    moves: 'land',
    lines: ['Moo.'],
    animated: true,
    animal: true
  },
  chicken: {
    name: 'Chicken',
    solid: true,
    moves: 'land',
    lines: ['Cluck.'],
    animated: true,
    animal: true
  },
  // Signs, chests, crates and gems are part of the furniture: they are put
  // somewhere and they stay there, and a scene that walks one about is a mistake.
  sign: { name: 'Sign', solid: true, moves: 'still', lines: ['You can write a notice here.'], animated: false},
  chest: { name: 'Chest', solid: true, moves: 'still', lines: ['You found the treasure!'], animated: false},
  crate: { name: 'Crate', solid: true, moves: 'still', lines: ['A wooden crate, nailed shut.'], animated: false},
  // A thing worth taking, not a neighbour: it does not block the way.
  gem: { name: 'Gem', solid: false, moves: 'still', lines: ['A gem, humming faintly.'], animated: true},
  // Something growing: it gives its item, and gives it again once the hours
  // asked for have gone by. It blocks the way the way a row of turnips does,
  // so the hero picks it standing beside it.
  crop: {
    name: 'Crop',
    solid: true,
    moves: 'still',
    lines: ['Nothing is ready here yet.'],
    terrain: 'land',
    animated: false
  },
  // The vehicles that carry you. They block the way too: a horse is not a
  // puddle. And they do not talk: the action key mounts them, so a line would
  // never come out. Only the ones that live in the water float.
  horse: {
    name: 'Horse',
    solid: true,
    moves: 'land',
    lines: [],
    ride: { speed: 3, floats: false },
    animated: true
  },
  boat: {
    name: 'Boat',
    solid: true,
    moves: 'water',
    lines: [],
    ride: { speed: 2, floats: true },
    animated: true
  },
  // The city two: a scooter left on its stand and a courier bike with the bag
  // still on the rack. Both faster than a horse and neither of them a swimmer.
  scooter: {
    name: 'Scooter',
    solid: true,
    moves: 'land',
    lines: [],
    ride: { speed: 4, floats: false },
    animated: true
  },
  ebike: {
    name: 'E-bike',
    solid: true,
    moves: 'land',
    lines: [],
    ride: { speed: 4, floats: false },
    animated: true
  },
  // Decorations: each one says where it belongs, and it belongs there only.
  tree: { name: 'Tree', solid: true, moves: 'still', lines: [], terrain: 'land', animated: true},
  bush: { name: 'Bush', solid: true, moves: 'still', lines: [], terrain: 'land', animated: true},
  rock: { name: 'Rock', solid: true, moves: 'still', lines: [], terrain: 'land', animated: false},
  reef: { name: 'Reef', solid: true, moves: 'still', lines: [], terrain: 'water', animated: false},
  lighthouse: { name: 'Lighthouse', solid: true, moves: 'still', lines: [], terrain: 'land', animated: false},
  fence: { name: 'Fence', solid: true, moves: 'still', lines: [], terrain: 'land', animated: false},
  cone: { name: 'Cone', solid: true, moves: 'still', lines: [], terrain: 'land', animated: false},
  // A window is part of a building: it hangs on a wall or roof cell and blocks
  // nothing, because the wall under it already does.
  window: { name: 'Window', solid: false, moves: 'still', lines: [], terrain: 'building', animated: false},
  // Furniture: props for the inside of a building, all of them nailed down.
  table: { name: 'Table', solid: true, moves: 'still', lines: [], animated: false},
  // A bed is how a day ends: the hero sleeps here and the morning comes.
  bed: {
    name: 'Bed',
    solid: true,
    moves: 'still',
    lines: ['A bed. Sleep here and the morning comes.'],
    animated: false
  },
  chair: { name: 'Chair', solid: true, moves: 'still', lines: [], animated: false},
  cabinet: { name: 'Cabinet', solid: true, moves: 'still', lines: [], animated: false},
  tv: { name: 'TV', solid: true, moves: 'still', lines: [], animated: false},
  // NES-style people and creatures, drawn from zero for this maker in four
  // greys. The creatures are foes: give one a battle scene and talking to it
  // starts the fight. The fish is the only one that lives in the water.
  trainer: { name: 'Trainer', solid: true, moves: 'both', lines: ['Let us battle!'], animated: true},
  nurse: { name: 'Nurse', solid: true, moves: 'both', lines: ['I heal your team.'], animated: true},
  doctor: { name: 'Doctor', solid: true, moves: 'both', lines: ['Are you feeling well?'], animated: true},
  seller: { name: 'Seller', solid: true, moves: 'both', lines: ['Take a look at my wares.'], animated: true},
  slime: { name: 'Slime', solid: true, moves: 'both', lines: ['...'], animated: true},
  moth: { name: 'Moth', solid: true, moves: 'both', lines: ['Flap flap.'], animated: true},
  lizard: { name: 'Lizard', solid: true, moves: 'both', lines: ['Hiss.'], animated: true},
  fish: { name: 'Fish', solid: true, moves: 'water', lines: ['Blub.'], animated: true},
  bird: { name: 'Bird', solid: true, moves: 'both', lines: ['Tweet.'], animated: true},
  golem: { name: 'Golem', solid: true, moves: 'both', lines: ['...'], animated: true},
  // The animals of a yard, and the one who tells the traffic where to go.
  dog: { name: 'Dog', solid: true, moves: 'land', lines: ['Woof.'], animated: true},
  sheep: { name: 'Sheep', solid: true, moves: 'land', lines: ['Baa.'], animated: true},
  pig: { name: 'Pig', solid: true, moves: 'land', lines: ['Oink.'], animated: true},
  warden: {
    name: 'Warden',
    solid: true,
    moves: 'land',
    lines: ['Cross on the stripes, and wait for the light.', 'No parking on the sidewalk.'],
    animated: true
  },
  // A machine that walks: it says the same thing twice and means it.
  robot: {
    name: 'Robot',
    solid: true,
    moves: 'land',
    lines: ['BEEP. PLEASE STATE YOUR BUSINESS.', 'BATTERY: 12 PERCENT.'],
    animated: true
  },
  // A ghost goes through what a body cannot: it walks on water as on grass.
  ghost: { name: 'Ghost', solid: true, moves: 'both', lines: ['Boo.'], animated: true},
  // The things that come out at night. They move like any creature, and a
  // battle scene on one of them turns it into a fight.
  bat: { name: 'Bat', solid: true, moves: 'both', lines: ['Skree.'], animated: true},
  spider: { name: 'Spider', solid: true, moves: 'both', lines: ['Tick tick.'], animated: true},
  skeleton: { name: 'Skeleton', solid: true, moves: 'both', lines: ['Rattle.'], animated: true},
  eye: { name: 'Eye', solid: true, moves: 'both', lines: ['...'], animated: true},
  // The middle of a square: a basin, a jet of water, and a stone around it. It
  // stands where it is put, blocks the way like a well would, and two versions
  // are here because a square of grey stone and one of white marble are two
  // different towns.
  fountain: {
    name: 'Fountain',
    solid: true,
    moves: 'still',
    lines: ['The water runs, day and night.'],
    terrain: 'land',
    animated: true
  },
  'fountain-marble': {
    name: 'Fountain, marble',
    solid: true,
    moves: 'still',
    lines: ['The water runs, day and night.'],
    terrain: 'land',
    animated: true
  },
  statue: {
    name: 'Statue',
    solid: true,
    moves: 'still',
    lines: ['Somebody important, once.'],
    terrain: 'land',
    animated: false
  },
  'statue-gold': {
    name: 'Statue, gold',
    solid: true,
    moves: 'still',
    lines: ['Gilded, and still looking at the square.'],
    terrain: 'land',
    animated: false
  },
  // A thing left leaning against a wall: nothing to walk around, something to
  // pick up in a story.
  guitar: {
    name: 'Guitar',
    solid: false,
    moves: 'still',
    lines: ['Somebody left a guitar here.'],
    terrain: 'land',
    animated: false
  },
  // The things an errand is about, each one its own drawing: a plectrum, a gem of
  // the witch, a sugared almond, a raviolo, a page of sheet music and a mushroom
  // with a blue cap. They are here so that a story that asks for a plectrum can
  // put a plectrum on the map instead of the nearest thing in the palette.
  //
  // Two of them lie on the ground and are walked over, like the gem and the
  // guitar. The gem, the sugared almond and the raviolo stand where they were put
  // and block, because the chest and the table they stand in for blocked: what the
  // player finds must still be found from the same side it was found before.
  plectrum: {
    name: 'Plectrum',
    solid: false,
    moves: 'still',
    lines: ['A plectrum of mother-of-pearl.', 'Somebody dropped it here.'],
    terrain: 'land',
    animated: true
  },
  'witch-gem': {
    name: "Witch's gem",
    solid: true,
    moves: 'still',
    lines: ['A gem of the witch: cold, and cut in facets.'],
    terrain: 'land',
    animated: true
  },
  'sugared-almond': {
    name: 'Sugared almond',
    solid: true,
    moves: 'still',
    lines: ['A sugared almond, white and pink.', 'Somebody in this town is getting married.'],
    terrain: 'land',
    animated: false
  },
  raviolo: {
    name: 'Raviolo',
    solid: true,
    moves: 'still',
    lines: ['A raviolo, half a moon of pasta, still warm.'],
    terrain: 'land',
    animated: false
  },
  'sheet-music': {
    name: 'Sheet music',
    solid: false,
    moves: 'still',
    lines: ['A page of sheet music.', 'The notes belong to somebody else.'],
    terrain: 'land',
    animated: false
  },
  'magic-mushroom': {
    name: 'Magic mushroom',
    solid: false,
    moves: 'still',
    lines: ['A mushroom of the wood, with a blue cap.'],
    terrain: 'land',
    animated: false
  }
}

/**
 * What a character of this kind says before you write anything.
 * It goes through t() so the starter world speaks the language of the app.
 */
export function defaultLines(kind: CharacterKind): string[] {
  return CHARACTERS[kind].lines.map((line) => t(line))
}

/**
 * Where a character may walk, read from a file: a rule nobody wrote falls back to
 * what its kind always did, so a project saved before this existed opens and
 * behaves exactly as it did.
 */
export function defaultMovesFor(kind: CharacterKind): MovesRule {
  return CHARACTERS[kind]?.moves ?? 'both'
}

/** Where a kind may be placed, read like the moves rule: 'any' when nobody said. */
export function terrainOf(kind: CharacterKind): TerrainRule {
  return CHARACTERS[kind]?.terrain ?? 'any'
}

/** Whether a kind has the two idle frames, and how long one lasts. */
export const IDLE_FRAME_SECONDS = 0.6

export function isAnimated(kind: CharacterKind): boolean {
  return CHARACTERS[kind]?.animated ?? false
}

/**
 * Whether a kind may be placed on a cell: 'ok', or the terrain it needs when
 * the cell is wrong. People, props and vehicles go anywhere; a decoration
 * checks its own rule, so the editor can refuse a tree in the pond before the
 * map is touched.
 */
export function canPlaceCharacter(
  project: Project,
  kind: CharacterKind,
  col: number,
  row: number,
  place?: Place
): 'ok' | TerrainRule {
  const terrain = terrainOf(kind)
  const map = (place ?? here(project)).map
  if (!inMap(map, col, row)) return terrain === 'any' ? movesTerrain(kind) : terrain
  const tile = tileAt(map, col, row)
  if (terrain !== 'any') {
    if (terrain === 'land') return !isSolidTile(tile) ? 'ok' : 'land'
    if (terrain === 'water') return tile === TILE_INDEX.water ? 'ok' : 'water'
    return isBuildingFace(tile) ? 'ok' : 'building'
  }
  // A kind with no terrain of its own still follows its moves rule: a fish
  // belongs in the water, a horse on dry land, and a nailed-down prop on land.
  const moves = movesTerrain(kind)
  if (moves === 'water') return tile === TILE_INDEX.water ? 'ok' : 'water'
  if (moves === 'land') return !isSolidTile(tile) ? 'ok' : 'land'
  return 'ok'
}

/** The ground a kind's moves rule asks for: water, land, or anything. */
function movesTerrain(kind: CharacterKind): 'any' | 'land' | 'water' {
  const moves = CHARACTERS[kind]?.moves ?? 'both'
  if (moves === 'water') return 'water'
  if (moves === 'both') return 'any'
  return 'land'
}

/**
 * What a kind rides like the moment it is placed, or null for the ones that
 * carry nothing. Copied, not shared: editing one horse must not edit the world.
 */
export function defaultRide(kind: CharacterKind): Ride | null {
  const ride = CHARACTERS[kind].ride
  return ride ? { speed: ride.speed, floats: ride.floats } : null
}

/**
 * The shelf an asset sits on in the palette. People, furniture, and the things
 * that carry you are three different errands, and a palette that mixes them
 * makes the lazy hand click the wrong one.
 */
export type AssetCategory = 'character' | 'prop' | 'vehicle' | 'decoration'

export const ASSET_CATEGORIES: AssetCategory[] = ['character', 'prop', 'vehicle', 'decoration']

/** The shelf names as the palette shows them; data, so they travel through t(). */
export const CATEGORY_LABELS: Record<AssetCategory, string> = {
  character: 'Characters',
  prop: 'Props',
  vehicle: 'Vehicles',
  decoration: 'Decorations'
}

/** Which shelf each kind belongs to. Buildings are stamped, not placed, so they are not here. */
export const KIND_CATEGORY: Record<CharacterKind, AssetCategory> = {
  hero: 'character',
  farmer: 'character',
  mage: 'character',
  cat: 'character',
  cow: 'character',
  chicken: 'character',
  sign: 'prop',
  chest: 'prop',
  crate: 'prop',
  gem: 'prop',
  crop: 'prop',
  table: 'prop',
  bed: 'prop',
  chair: 'prop',
  cabinet: 'prop',
  tv: 'prop',
  horse: 'vehicle',
  boat: 'vehicle',
  scooter: 'vehicle',
  ebike: 'vehicle',
  tree: 'decoration',
  bush: 'decoration',
  rock: 'decoration',
  reef: 'decoration',
  lighthouse: 'decoration',
  fence: 'decoration',
  cone: 'decoration',
  window: 'decoration',
  trainer: 'character',
  nurse: 'character',
  doctor: 'character',
  seller: 'character',
  slime: 'character',
  moth: 'character',
  lizard: 'character',
  fish: 'character',
  bird: 'character',
  golem: 'character',
  dog: 'character',
  sheep: 'character',
  pig: 'character',
  warden: 'character',
  robot: 'character',
  ghost: 'character',
  bat: 'character',
  spider: 'character',
  skeleton: 'character',
  eye: 'character',
  fountain: 'decoration',
  'fountain-marble': 'decoration',
  statue: 'decoration',
  'statue-gold': 'decoration',
  guitar: 'prop',
  // The six of the errands sit with the props: they are picked up, not placed
  // as scenery.
  plectrum: 'prop',
  'witch-gem': 'prop',
  'sugared-almond': 'prop',
  raviolo: 'prop',
  'sheet-music': 'prop',
  'magic-mushroom': 'prop'
}

/**
 * A shelf the maker built: the things they reach for, kept together and under the
 * hand while they paint. It is added beside the four that come with the program,
 * not carved out of them: a shelf everybody knows is a shelf nobody should have
 * to hunt for.
 */
export interface AssetGroup {
  id: string
  name: string
  /**
   * What is in it: a kind of character, as it is spelled in `CHARACTERS`, or a
   * sprite sheet of the project written `sheet:<id>`. The prefix is what keeps
   * two drawers from carrying the same ticket.
   */
  items: string[]
}

export const MAX_ASSET_GROUPS = 24
export const MAX_GROUP_ITEMS = 120
/** Long enough for "the mushrooms of the wood", short enough to sit on a shelf. */
export const GROUP_NAME_MAX = 24

const SHEET_ITEM = 'sheet:'

/** An imported sheet, said in a way no kind of character can be mistaken for. */
export function sheetItem(sheetId: string): string {
  return `${SHEET_ITEM}${sheetId}`
}

/** The sheet an item is, or null when the item is a kind of character. */
export function sheetOfItem(item: string): string | null {
  return item.startsWith(SHEET_ITEM) ? item.slice(SHEET_ITEM.length) : null
}

/**
 * How far above the ground the rider's feet sit on each kind of mount, in sprite
 * pixels. A horse carries you on its back; a boat you stand up in. An imported
 * sheet says nothing about this, so it starts at nothing: the rider stands on
 * the roof until the drawing is changed.
 */
export const RIDE_SEAT: Record<CharacterKind, number> = {
  hero: 0,
  farmer: 0,
  mage: 0,
  cat: 0,
  cow: 0,
  chicken: 0,
  sign: 0,
  chest: 0,
  crate: 0,
  gem: 0,
  crop: 0,
  horse: 10,
  boat: 2,
  // Standing on the deck of a scooter, sitting on the saddle of a bike.
  scooter: 4,
  ebike: 6,
  // Decorations and furniture are never ridden.
  tree: 0,
  bush: 0,
  rock: 0,
  reef: 0,
  lighthouse: 0,
  fence: 0,
  cone: 0,
  window: 0,
  table: 0,
  bed: 0,
  chair: 0,
  cabinet: 0,
  tv: 0,
  trainer: 0,
  nurse: 0,
  doctor: 0,
  seller: 0,
  slime: 0,
  moth: 0,
  lizard: 0,
  fish: 0,
  bird: 0,
  golem: 0,
  // The new ones are never ridden: the two feet are the seat of nobody.
  dog: 0,
  sheep: 0,
  pig: 0,
  warden: 0,
  robot: 0,
  ghost: 0,
  bat: 0,
  spider: 0,
  skeleton: 0,
  eye: 0,
  fountain: 0,
  'fountain-marble': 0,
  statue: 0,
  'statue-gold': 0,
  guitar: 0,
  // A plectrum and a sugared almond are nobody's saddle.
  plectrum: 0,
  'witch-gem': 0,
  'sugared-almond': 0,
  raviolo: 0,
  'sheet-music': 0,
  'magic-mushroom': 0
}

/** The maximum number of lines one character can say. */
export const MAX_LINES = 12
/**
 * The album of the characters: the line that says who a person is, the lines the
 * story unlocks later, and how many of those a card holds. Two is what the card
 * has room for under the name, and eight is what fits under the portrait.
 */
export const NOTE_LINES = 2
export const MAX_NOTE_CHARS = 80
export const MAX_DOSSIER_NOTES = 8
/**
 * The most flags the workshop makes: a story does not need a thousand of them,
 * and a list nobody reads helps nobody.
 *
 * It is the ceiling of the button that adds one, not a pair of scissors: a file
 * that arrives from elsewhere with more flags keeps every one of them, and the
 * checks say out loud that there are too many. Dropping the last ones on the way
 * in is how a door gated on flag a hundred and twenty-nine used to stop opening
 * without anybody being told.
 */
export const MAX_FLAGS = 256
export const MAX_CONVERSATIONS = 240
export const MAX_NODES = 24
/** Three answers fit the box of a handheld without covering the question. */
export const MAX_CHOICES = 3
/** Two lines plus three answers is the most the box can hold whole. */
export const MAX_NODE_LINES = 2
export const MAX_EFFECTS = 3

/** How many imported sheets, portals and scenes one world accepts. */
export const MAX_ASSETS = 60
export const MAX_PORTALS = 200
export const MAX_SCENES = 400
export const MAX_STEPS = 120
export const MAX_ZONES = 24

/**
 * The book of the journal, as many passages as a world accepts and as many beats
 * as one passage holds. A page of the book is a section of it and not a whole
 * chapter, so the ceilings are the ones a file could ever reach by accident:
 * the largest book written so far is a hundred and sixty-one passages and a
 * thousand five hundred and fifty-one beats in all, the longest of them sixteen.
 */
export const MAX_JOURNAL_PAGES = 400
export const MAX_PAGE_LINES = 240
export const MAX_PAGE_TEXT = 600

/**
 * The effects a place may run on arrival. A mute arrival scene is a list of
 * steps and not a handful of choices, so this is the ceiling of a scene and not
 * the one of an answer: a place writes the state of the world in one go.
 */
export const MAX_ENTER_EFFECTS = 240

/**
 * How the world behaves when the rules are not about a single cell.
 *
 * The point of this block is that a maker can be elastic and still refuse the
 * settings that fight each other: the combinations that make no sense are
 * reported in the rules window instead of quietly producing a game that cannot
 * be finished.
 */
export type WaterRule = 'walk' | 'swim' | 'block' | 'warn' | 'drown'

export const WATER_RULES: WaterRule[] = ['walk', 'swim', 'block', 'warn', 'drown']

export type HealthRule = 'none' | 'hearts'

/** Where the hero comes back after a drowning or a death. */
export type RespawnRule = 'start' | 'safe'

export interface Rules {
  /** What happens when the hero walks into water. */
  water: WaterRule
  /** None means a game of pure exploration: no lives, no death. */
  health: HealthRule
  /** How many hearts, when there are hearts. */
  hearts: number
  respawn: RespawnRule
  /**
   * A voice for the game, on or off. The speech synthesis it used to drive is
   * gone; the field stays because the projects already written carry it, and
   * nothing reads it any more.
   */
  voice: VoiceRule
  /**
   * Who makes the hero: the world, as drawn in the editor, or the player at the
   * start of a new game. Off unless the author asks: a game that opens with a
   * form is a promise, not a surprise.
   */
  playerDoll: PlayerDollRule
  /**
   * The finish of the whole picture: the five inks, the four greens, the grid of
   * an LCD, the scanlines of a television. It changes how the game looks, not
   * how it plays, so it belongs to the world like its font does.
   */
  finish: FinishId
  /**
   * The name of the area the hero walks into, on a small card at the top of the
   * screen. Off unless the author wants it: a game that keeps announcing where
   * you are is a game that keeps interrupting you.
   */
  zoneCard: ZoneCardRule
}

/** The voice of the game, as the old projects wrote it. Nothing reads it. */
export type VoiceRule = 'off' | 'on'

/** Whether a new game begins with the player choosing how the hero looks. */
export type PlayerDollRule = 'off' | 'on'

export interface ZoneCardRule {
  enabled: boolean
  /** How many seconds the name stays up: one to five. */
  seconds: number
}

export const DEFAULT_RULES: Rules = {
  water: 'block',
  health: 'none',
  hearts: 3,
  respawn: 'start',
  voice: 'off',
  playerDoll: 'off',
  finish: 'none',
  zoneCard: { enabled: false, seconds: 3 }
}

/** How the boxes and the words of the game look, everywhere. */
export type BoxStyle = 'rounded' | 'gba' | 'plain' | 'parchment'

export const BOX_STYLES: BoxStyle[] = ['rounded', 'gba', 'plain', 'parchment']

/**
 * The fonts of the game. Two families: the ones the system already has (so a
 * project never depends on a download) and the three pixel faces drawn by this
 * app, which need no file, no licence and no credit, they are ours.
 */
export type FontStyle =
  | 'unscii'
  | 'pocket-bold'
  | 'pocket'
  | 'pocket-round'
  | 'mono'
  | 'serif'
  | 'wide'
  | 'system'

export const FONT_STYLES: FontStyle[] = [
  'unscii',
  'pocket-bold',
  'pocket',
  'pocket-round',
  'mono',
  'serif',
  'wide',
  'system'
]

/** The three sizes of the text of a game: a short set, so it stays harmonious. */
export type TextSize = 'small' | 'normal' | 'large'

export const TEXT_SIZES: TextSize[] = ['small', 'normal', 'large']

export type TextTone = 'cream' | 'white' | 'ink'

export const TEXT_TONES: TextTone[] = ['cream', 'white', 'ink']

export interface Style {
  box: BoxStyle
  font: FontStyle
  text: TextTone
  size: TextSize
}

export const DEFAULT_STYLE: Style = {
  box: 'rounded',
  // The face of a cartridge is the one a game starts with: Pocket thin, the same
  // letters in every menu of the game, from the title to the bag.
  font: 'pocket',
  text: 'cream',
  size: 'normal'
}

// -------------------------------- Things you carry ----------------------------
// An item is a name, a little picture and what it does. Nothing more: the bag is
// a list of kinds with a count, not the warehouse of a commerce simulator.

/** The pictures an item can have: drawn by the app, four colours at a time. */
export const ITEM_ICONS = [
  'potion',
  'key',
  'letter',
  'gem',
  'leaf',
  'ring',
  'can',
  'hoe'
] as const

export type ItemIcon = (typeof ITEM_ICONS)[number]

/** Where an item lives. Quest things never leave the bag and never fill it. */
export type Pocket = 'bag' | 'quest'

export const POCKETS: Pocket[] = ['bag', 'quest']

/** What happens when you use an item. */
export type UseEffect = 'nothing' | 'message' | 'heal'

export const USE_EFFECTS: UseEffect[] = ['nothing', 'message', 'heal']

/**
 * What an item does in a field, when the farm is on. A seed is planted, a can
 * waters, a hoe turns grass into soil; everything else is carried and used from
 * the bag, the way it always was.
 */
export type ItemJob = 'none' | 'seed' | 'can' | 'hoe' | 'feed'

export const ITEM_JOBS: ItemJob[] = ['none', 'seed', 'can', 'hoe', 'feed']

export const ITEM_JOB_NAMES: Record<ItemJob, string> = {
  none: 'Nothing to do with a field',
  seed: 'A seed: plant it in tilled soil',
  can: 'A watering can: it waters a crop',
  hoe: 'A hoe: it turns grass into soil',
  feed: 'Feed: an animal eats it and gives its own thing the next day'
}

export interface Item {
  id: string
  name: string
  icon: ItemIcon
  pocket: Pocket
  effect: UseEffect
  /** What it says when used. The bag shows the first line, the rest follows. */
  lines: string[]
  /** How many you are carrying when the game begins. */
  start: number
  /** What it does in a field. Nothing, for most things. */
  job: ItemJob
  /** A seed: the item it grows into, ready in `days` days. */
  plants: string | null
  /** A seed: how many days it takes to ripen, at least one. */
  days: number
  /** What the market pays for one of these. Zero means nobody buys it. */
  price: number
}

/** How many kinds of item a world can define. */
export const MAX_ITEMS = 60

/** The three bags, with the look of the games they are borrowed from. */
export type InventoryStyle = 'emerald' | 'red' | 'slots'

export const INVENTORY_STYLES: InventoryStyle[] = ['emerald', 'red', 'slots']

export interface BagConfig {
  style: InventoryStyle
  /** How many kinds of ordinary item fit. Quest things are not counted. */
  capacity: number
}

export const DEFAULT_BAG: BagConfig = { style: 'emerald', capacity: 30 }

/** The smallest and largest bag a game can have, in kinds of item. */
export const MIN_CAPACITY = 4

export const MAX_CAPACITY = 60

export interface Currency {
  id: string
  name: string
  /** One or two characters, shown next to the amount: ¤, G, $. */
  symbol: string
  /** How much the hero has when the game begins. */
  start: number
}

/** Money, or the deliberate absence of it. */
export interface Coins {
  enabled: boolean
  currencies: Currency[]
}

export const MAX_CURRENCIES = 5

// ------------------------------ How a world fights -----------------------------
// ---------------------- Time, light and the journal ---------------------------
// The handhelds of the era had a clock in the cartridge: morning, day and night
// went by while the game was off, and the light told you which one it was. This
// is the same idea, with a choice: the clock of the machine, the clock of the
// game, or no clock at all.

export type TimeMode = 'off' | 'real' | 'game'

export const TIME_MODES: TimeMode[] = ['off', 'real', 'game']

export type DayPhase = 'morning' | 'day' | 'night'

/**
 * The three parts of a day, exactly as Gold, Silver and Crystal had them:
 * morning from four to ten, day until six in the evening, night for the rest.
 */
export function dayPhase(hour: number): DayPhase {
  const h = ((Math.floor(hour) % 24) + 24) % 24
  if (h >= 4 && h < 10) return 'morning'
  if (h >= 10 && h < 18) return 'day'
  return 'night'
}

/** How much darkness a phase puts over the world, and of which colour. */
export interface PhaseLight {
  tone: 'night' | 'morning' | 'none'
  alpha: number
}

/** The words a phase goes by, in the catalogue like every other name. */
export const PHASE_NAMES: Record<DayPhase, string> = {
  morning: 'Morning',
  day: 'Day',
  night: 'Night'
}

export function phaseLight(phase: DayPhase): PhaseLight {
  if (phase === 'night') return { tone: 'night', alpha: 0.55 }
  if (phase === 'morning') return { tone: 'morning', alpha: 0.16 }
  return { tone: 'none', alpha: 0 }
}

export interface TimeConfig {
  /** Off: always day. Real: the clock of the machine. Game: the clock of the game. */
  mode: TimeMode
  /** The hour a world starts at, 0-23. */
  startHour: number
  /** How many seconds a whole day lasts when the clock is the game's own. */
  daySeconds: number
  /** Draw the light of the hour over the world. */
  tint: boolean
}

export const DEFAULT_TIME: TimeConfig = {
  mode: 'off',
  startHour: 9,
  daySeconds: 600,
  tint: true
}

/**
 * How the menu of the game looks when the player opens it: a panel on the side,
 * the way a handheld did it, or the whole screen, the way a bigger game does.
 */
export type MenuStyle = 'sidebar' | 'full'

export const MENU_STYLES: MenuStyle[] = ['sidebar', 'full']

// --------------------------------- The farm -----------------------------------
// A field, a can and a bed. The rules below are the whole machinery: what grows
// and when, how long a season lasts, and whether working costs anything.
//
// It is off in every new project. A world with the farm off has no soil to till,
// no seasons, and no energy to spend: the sun stands still, which is what every
// world written before this existed expects.

export type Season = 'spring' | 'summer' | 'autumn' | 'winter'

export const SEASONS: Season[] = ['spring', 'summer', 'autumn', 'winter']

export const SEASON_NAMES: Record<Season, string> = {
  spring: 'Spring',
  summer: 'Summer',
  autumn: 'Autumn',
  winter: 'Winter'
}

export interface FarmConfig {
  enabled: boolean
  /** How many days one season lasts. */
  seasonDays: number
  /** The season of the first day of a new game. */
  startSeason: Season
  /**
   * True when the year has seasons: four names and four sets of greens. Off
   * keeps a single endless spring and the calendar counts plain days.
   */
  seasons: boolean
  /**
   * True when a crop has to be watered once a day to grow. Off makes a field
   * grow on its own, which is the gentler rule.
   */
  water: boolean
  /**
   * True when a bed ends the day and becomes home. Off makes a bed a piece of
   * furniture like any other, and the day ends only at midnight.
   */
  bed: boolean
  /**
   * True when midnight ends the day on its own, with half the energy given
   * back. Off lets the night run into the next morning without the calendar
   * moving, which is the rule of a world with a clock and no sleep.
   */
  midnight: boolean
  /**
   * True when the animals of the palette eat and give. They need the farm: the
   * day and the Feed job are its own.
   */
  animals: boolean
  /**
   * True when a conversation a day makes a friend of a person. It needs days to
   * turn over, so it needs the farm or a running clock.
   */
  friends: boolean
  /** What a full day of energy is. Zero turns energy off: work costs nothing. */
  energy: number
  /** What tilling, watering and harvesting take out of the hero. */
  hoeCost: number
  waterCost: number
  harvestCost: number
}

export const DEFAULT_FARM: FarmConfig = {
  enabled: false,
  seasonDays: 10,
  startSeason: 'spring',
  seasons: true,
  water: true,
  bed: true,
  midnight: true,
  animals: true,
  friends: true,
  energy: 30,
  hoeCost: 2,
  waterCost: 1,
  harvestCost: 1
}

export const MIN_SEASON_DAYS = 1

export const MAX_SEASON_DAYS = 28

/** The most energy a day can give: a hundred is already a long day. */
export const MAX_ENERGY = 100

/**
 * The farm rules of a project. A project written by hand, or read by a test that
 * never filled the field in, gets the defaults: the farm is off, the sun stands
 * still, and nothing reads a missing object.
 */
export function farmOf(project: Project): FarmConfig {
  return project.farm ?? DEFAULT_FARM
}

// --------------------------- What cannot be turned off -----------------------
// Some settings only work together. A day that never ends is a field that never
// grows, a food that never fills and a friendship that never begins; a farm with
// no bed and no clock is exactly that. Rather than let a world be built and then
// complain about it, the settings that have nothing left to keep them alive are
// held where they are, and the window says why.

/** The settings a world may not move, because another one depends on them. */
export type LockField =
  | 'farm.enabled'
  | 'farm.animals'
  | 'farm.friends'
  | 'farm.bed'
  | 'farm.midnight'
  | 'time.mode'

export interface RuleLock {
  field: LockField
  /** The value the control is held at. */
  value: 'on' | 'off'
}

/** True when the clock moves on its own: the only hour a world can count without one. */
export function clockRuns(project: Project): boolean {
  return (project.time?.mode ?? 'off') !== 'off'
}

/** True when a day of the calendar can turn over at all. */
export function daysTurn(project: Project): boolean {
  const farm = farmOf(project)
  if (farm.enabled) return farm.bed || (farm.midnight && clockRuns(project))
  return clockRuns(project)
}

/**
 * The settings the window keeps still, with the reason read from the one that
 * holds them. Empty in most worlds: these are the corners where two rules cancel
 * each other out.
 */
export function ruleLocks(project: Project): RuleLock[] {
  const farm = farmOf(project)
  const locks: RuleLock[] = []
  // The calm style is played by the farm: with the farm off there is no clock,
  // no stamina and no field, and the style is only a name. Off is left alone,
  // because a world that has not turned it on yet has to be able to.
  if (farm.enabled && project.combat?.kind === 'time-energy') {
    locks.push({ field: 'farm.enabled', value: 'on' })
  }
  // An animal eats the food the farm's day counts, so an animal with no farm has
  // no morning to give anything.
  if (!farm.enabled) locks.push({ field: 'farm.animals', value: 'off' })
  // A friendship counts mornings. With no farm the clock is the only thing that
  // turns a day over, and with no clock either there is nothing to count.
  if (!farm.enabled && !clockRuns(project)) locks.push({ field: 'farm.friends', value: 'off' })
  if (farm.enabled) {
    // One of the two always has to end the day, or nothing on the farm grows.
    if (!clockRuns(project)) locks.push({ field: 'farm.bed', value: 'on' })
    else if (!farm.bed) locks.push({ field: 'farm.midnight', value: 'on' })
    // With no bed, midnight is the only end there is, and midnight needs a clock.
    if (!farm.bed) locks.push({ field: 'time.mode', value: 'on' })
  }
  return locks
}

/** The same answer as a question about one field, for the code that writes. */
export function lockedValue(project: Project, field: LockField): 'on' | 'off' | null {
  const lock = ruleLocks(project).find((one) => one.field === field)
  return lock ? lock.value : null
}

/**
 * Puts a world back on its feet after a rule has changed: a farm whose clock has
 * stopped keeps its bed, and a farm without a bed keeps midnight. Two lines, run
 * on every change and on every project that comes back from a file, so a world
 * written by hand cannot end up with days that never turn.
 */
export function settleRules(project: Project): void {
  const farm = project.farm
  if (!farm || !farm.enabled) return
  if (!clockRuns(project)) {
    farm.bed = true
    return
  }
  if (!farm.bed) farm.midnight = true
}

/**
 * The season a day of the world falls in. No farm, or a farm without seasons,
 * means an endless spring.
 */
export function seasonOf(project: Project, day: number): Season {
  const farm = farmOf(project)
  if (!farm.enabled || !farm.seasons) return 'spring'
  const length = Math.max(MIN_SEASON_DAYS, Math.min(MAX_SEASON_DAYS, Math.round(farm.seasonDays)))
  const start = Math.max(0, SEASONS.indexOf(farm.startSeason))
  const passed = Math.floor((Math.max(1, Math.round(day)) - 1) / length)
  return SEASONS[(start + passed) % SEASONS.length]
}

/** Which day of its season a day of the world is: one at the start of it. */
export function dayOfSeason(project: Project, day: number): number {
  const farm = farmOf(project)
  if (!farm.enabled || !farm.seasons) return Math.max(1, Math.round(day))
  const length = Math.max(MIN_SEASON_DAYS, Math.min(MAX_SEASON_DAYS, Math.round(farm.seasonDays)))
  return ((Math.max(1, Math.round(day)) - 1) % length) + 1
}

export interface MenuConfig {
  style: MenuStyle
}

export const DEFAULT_MENU: MenuConfig = { style: 'sidebar' }

/**
 * One page of the journal that is not an errand: a passage of the book the
 * player carries, with the lines of it in the order they are said.
 *
 * The shape is not a new one. The gate is the same `Condition` a door, a card
 * and a line of the album use, and a line is a beat of a `say` step — who says
 * it, and what they say — without the scene around it. A page is there when its
 * gate holds, in the order the file writes it, and what does not fit the screen
 * is read a page at a time, the way a long dialogue is.
 */
export interface JournalPage {
  /** What `journalRead` remembers, and what a save keeps: a page is read by id. */
  id: string
  /** The title of the page, as `Quest.name` is the title of an errand. */
  title: string
  /** When the page is there at all: an empty gate means from the first minute. */
  when: Condition
  /** The beats of the page, in the order they are read. */
  lines: { who: string; text: string }[]
}

/** The journal: a page of errands the player can open in the game. */
export interface JournalConfig {
  enabled: boolean
  /**
   * The book the player carries: the passages that are there when their gate
   * holds. Empty in every world written before the field existed, which is a
   * journal of errands and nothing else, exactly as it was.
   */
  pages: JournalPage[]
  /**
   * A book with a star in the strip at the top of the screen while the journal
   * has an entry nobody has read. Off unless the author asks: a badge is a
   * promise that there is something to read, and a game that never writes a page
   * should not make it.
   */
  badge: boolean
}

export const DEFAULT_JOURNAL: JournalConfig = { enabled: false, pages: [], badge: false }

// ------------------------------ Quests ---------------------------------------
// An errand is a small state machine: somebody offers it, the hero does the
// thing, and coming back to the same somebody closes it. The dialogue is written
// once, in three parts, and the maker plays the right part at the right time.

export type QuestKind = 'talk' | 'fetch' | 'find' | 'visit' | 'fight'

/** What the author has to point the quest at, beyond the giver. */
export type QuestTarget = 'character' | 'item' | 'cell'

export interface QuestKindInfo {
  name: string
  /**
   * The one word the list of errands offers, which is also the verb the line
   * understands: the shortest name for the kind, not the sentence about it.
   */
  verb: string
  pitch: string
  target: QuestTarget
  /** True when the things are handed over at the end (fetch). */
  handsOver: boolean
}

/**
 * The five errands of the catalogue. Adding a sixth is one entry here and one
 * case in the checks: the editor reads the rest.
 */
export const QUEST_KINDS: Record<QuestKind, QuestKindInfo> = {
  talk: {
    name: 'Talk to somebody',
    verb: 'Talk to',
    pitch: 'Find a person and speak to them, then come back and say so.',
    target: 'character',
    handsOver: false
  },
  fetch: {
    name: 'Bring something to somebody',
    verb: 'Bring',
    pitch: 'Collect a number of things and hand them over, and they leave the bag.',
    target: 'item',
    handsOver: true
  },
  find: {
    name: 'Find something',
    verb: 'Find',
    pitch: 'The hero only has to have it: no errand, no handing back.',
    target: 'item',
    handsOver: false
  },
  visit: {
    name: 'Reach a place',
    verb: 'Reach',
    pitch: 'Walk to a cell of the map, then come back and tell them.',
    target: 'cell',
    handsOver: false
  },
  fight: {
    name: 'Beat somebody',
    verb: 'Beat',
    pitch: 'A foe with a battle scene: play the scene, then report back.',
    target: 'character',
    handsOver: false
  }
}

export const QUEST_KIND_LIST = Object.keys(QUEST_KINDS) as QuestKind[]

/** The four moments of a quest, as the game sees them. */
export type QuestState = 'offered' | 'active' | 'ready' | 'done'

/** How an errand reads in the journal: one word per moment. */
export const JOURNAL_STATE_NAMES: Record<QuestState, string> = {
  offered: 'Not taken yet',
  active: 'In progress',
  ready: 'Ready',
  done: 'Done'
}

export const MAX_QUESTS = 200

/** What the hero walks away with: one thing, or a handful of coins. */
export interface QuestReward {
  itemId: string | null
  currencyId: string | null
  count: number
}

export interface Quest {
  id: string
  name: string
  kind: QuestKind
  /** Who offers it, waits for it and closes it. */
  giverId: string
  /** The person the errand is about (talk, fight). */
  targetId: string
  /** The thing the errand is about (fetch, find). */
  itemId: string | null
  /** How many of it. */
  count: number
  /**
   * The scene a walk to a cell happens in, by id, or null for a file written
   * before the field: such an errand is finished by standing on the cell in
   * whichever scene the player is in, and the checks say so.
   */
  placeId: string | null
  /** The cell of that scene the errand is about (visit). */
  col: number
  row: number
  /** What the giver says: before, during, and when it is done. */
  offer: string[]
  remind: string[]
  done: string[]
  reward: QuestReward | null
  /** The plot this errand belongs to, or null. */
  chainId: string | null
}

// A maker cannot be every fighting game at once, and it should not pretend to be.
// What it can do is let you say which kind of fight this world has, hand you the
// scene that goes with it, and check that the pieces are there.

export type CombatKind =
  | 'none'
  | 'turn-types'
  | 'action-items'
  | 'time-energy'
  | 'grid-3x3'
  | 'timebar'
  | 'cursor-timing'

/** The broad shape of a fight: it decides how a battle scene is built. */
export type CombatFamily = 'none' | 'turns' | 'action' | 'hybrid' | 'calm'

/** The extra art a fight asks for, so the editor can ask for it in the card. */
export type CombatSprite = 'none' | 'creature' | 'weapon' | 'arena'

export interface CombatSystem {
  /** The name of the mechanic, in English: t() turns it into Italian. */
  name: string
  family: CombatFamily
  /** One sentence that says how it plays. */
  pitch: string
  /**
   * The game this mechanic comes from, with the machine and the year. It is not
   * decoration: a maker who has played that game knows what the fight feels
   * like, and a name alone has never told anybody anything.
   */
  game: string
  /** The loop, in two or three lines: what happens, in which order. */
  how: string[]
  /** What the mechanic needs to exist, in the author's words. */
  parts: string[]
  sprite: CombatSprite
  /** True when a fight is played out in a scene instead of on the map. */
  scene: boolean
  /**
   * True when the mechanic is actually wired to the keys in the game. Only one
   * is today; the others are described and can be built, and the window says so
   * instead of letting a maker pick a fight that does nothing.
   */
  playable: boolean
}

/**
 * The catalogue. It is data, not code: adding a mechanic is one entry, and the
 * editor, the checks and the documentation pick it up from here.
 */
export const COMBAT_SYSTEMS: Record<CombatKind, CombatSystem> = {
  none: {
    name: 'No fighting at all',
    family: 'none',
    pitch: 'Nobody fights. The game is walking, reading and looking around.',
    game: '',
    how: ['The hero never takes damage.', 'No battle scene, no hearts, no foe.'],
    parts: [],
    sprite: 'none',
    playable: false,
    scene: false
  },
  'turn-types': {
    playable: true,
    name: 'Turns, types and status',
    family: 'turns',
    pitch:
      'One creature against one, turn by turn: four moves each with their PP, a type chart that decides what hurts what, and status conditions that cost real turns.',
    game: 'Pokémon Red / Blue — Game Boy, 1998',
    how: [
      'You pick a move, your creature uses it, the foe answers: priority, then Speed, decides who goes first.',
      'A move of the right type against the foe hits harder, and the damage is the integer pipeline of the first generation.',
      'Moves spend PP, stat stages rise and fall, and burn, poison, paralysis and sleep cost turns. There is no ball: a fight is won, lost or fled.'
    ],
    parts: ['Seven types, no immunities', 'Four moves with PP each', 'Stat stages and status conditions', 'A seeded fight that replays identically'],
    sprite: 'creature',
    scene: true
  },
  'action-items': {
    name: 'Action on the map, a blade and a shield',
    family: 'action',
    pitch:
      'The fight happens where the hero walks: no screen, no transition. The blade is the action key, and standing still holds the shield up.',
    game: "The Legend of Zelda: Link's Awakening — Game Boy, 1993",
    how: [
      'No transition: a creature marked as a fighter stands on the map, and the fight happens there.',
      'The action key swings the blade at the cell in front: two blows and the creature falls.',
      'Walking past an angry creature costs a heart; standing still turns the blow away and the creature steps back.'
    ],
    parts: ['A creature marked as a fighter', 'Hearts, or nothing can hurt the hero'],
    sprite: 'weapon',
    playable: true,
    scene: false
  },
  'time-energy': {
    name: 'Days, stamina and no enemies',
    family: 'calm',
    pitch:
      'There is no enemy: the clock, the fatigue and the field are the challenge, and the day ends when the hero is spent.',
    game: 'Harvest Moon GBC 2 — Game Boy Color, 1999',
    how: [
      'Every job costs stamina, and a night of sleep gives it back.',
      'The day has hours, the week has days, the year has seasons.',
      'Working past the last of the stamina sends the hero to bed, not to a game over.',
      'A seed in a tilled cell grows one morning for each day it is watered.'
    ],
    parts: ['Stamina', 'Days and seasons', 'Crops in a field'],
    sprite: 'none',
    playable: true,
    scene: false
  },
  'grid-3x3': {
    name: 'Nine slots on a grid',
    family: 'turns',
    pitch:
      'Nine fighters on a 3 by 3 grid: the row decides who can strike, and the place on the grid decides which elements combine.',
    game: 'Lufia: The Legend Returns — Game Boy Color, 2001',
    how: [
      'The front row hits with steel, the back row with magic.',
      'Two elements standing side by side unlock a combined spell.',
      'A fallen fighter leaves a hole, and the others have to cover it.'
    ],
    parts: ['A 3 by 3 grid', 'Nine fighters', 'Element combos'],
    sprite: 'creature',
    playable: false,
    scene: true
  },
  timebar: {
    name: 'One shared time bar',
    family: 'turns',
    pitch:
      'Turn by turn, but the turn is a bar: everyone travels along it, and a well timed hit takes away what the foe was about to do.',
    game: 'Grandia: Parallel Trippers — Game Boy Color, 2000',
    how: [
      'Each fighter is a token on the same bar; the first token to reach the end acts.',
      'A hit landed while a foe is charging cancels its move.',
      'A heavy move lands further back on the bar, and the next turn comes later.'
    ],
    parts: ['A shared bar', 'Attacks that interrupt', 'A delay after a heavy move'],
    sprite: 'creature',
    playable: false,
    scene: true
  },
  'cursor-timing': {
    name: 'A cursor, one press',
    family: 'hybrid',
    pitch:
      'A first person bar slides across the foe: one press at the right moment, and how close to the middle decides the damage.',
    game: 'Resident Evil Gaiden — Game Boy Color, 2001',
    how: [
      'Touching a foe on the map opens the bar.',
      'The mark crosses the bar, and faster on every turn.',
      'Two points of damage on the window, three on the middle, and a miss lets the foe answer.'
    ],
    parts: ['A foe with a battle scene', 'A steady hand'],
    sprite: 'creature',
    playable: true,
    scene: true
  }
}

/**
 * The mechanics this maker used to offer, and the one that replaces each of
 * them. A project written before the catalogue was cut still opens: the kind it
 * chose becomes the nearest thing that is still there.
 */
export const RETIRED_COMBAT: Record<string, CombatKind> = {
  billiard: 'action-items',
  'tactical-growth': 'grid-3x3',
  'talk-fuse': 'turn-types',
  'deck-timebar': 'timebar',
  'action-keys': 'action-items',
  'beat-em-up': 'action-items',
  'roguelike-steps': 'turn-types',
  'sport-stats': 'cursor-timing',
  'elemental-swords': 'action-items'
}

export const COMBAT_KINDS = Object.keys(COMBAT_SYSTEMS) as CombatKind[]

/**
 * The grounds a beast can step out of, by the name of the table that rules
 * them. The list is short and closed on purpose: a ground a beast cannot hide
 * in is a ground with no table, not a table that never fires. The tiles of each
 * one are `TERRAIN_TILES`, further down beside TILE_INDEX.
 */
export type EncounterTerrain = 'tall-grass' | 'cave' | 'water' | 'sand' | 'flowers'

export const ENCOUNTER_TERRAINS: EncounterTerrain[] = [
  'tall-grass',
  'cave',
  'water',
  'sand',
  'flowers'
]

/**
 * One slot of a table: the beast, the levels it comes out at, and its share of
 * the 256ths. The share is a weight and not a percentage, because that is what
 * the cartridge compared a random byte against: the running total of the slots,
 * one after the other, until the byte was spent (§6, the wild encounter).
 */
export interface EncounterSlot {
  /**
   * A fighter of the fight data — `combat.gen1.fighters`, or one of the
   * program defaults — by id. The beast's types, stats and moves are its own;
   * the slot only says when it comes out.
   */
  foe: string
  /**
   * The body it is drawn as, when the fighter is not named after a kind of
   * thing. A fighter called `slime` is drawn as a slime; one called `grisbino`
   * is drawn as whatever this says, and as a slime when it says nothing.
   *
   * Any kind of the palette, not only a beast: a table that names a tree, a
   * raviolo or a scooter is drawn as that tree, that raviolo or that scooter.
   * What the battle draws is not the flat rule's business.
   */
  kind?: CharacterKind
  /** The lowest level it comes out at, 1 to 100. */
  minLevel: number
  /** The highest level it comes out at, never under `minLevel`. */
  maxLevel: number
  /** Its share of the table, in 256ths; the slots of a table add up to 256. */
  weight: number
}

/**
 * The wild encounters of one ground in one place: a rate per step and an
 * ordered list of slots. A table with a `placeId` belongs to that place; a table
 * with none is the one every place without a table of its own plays.
 *
 * It is the shape of the first generation: ten slots, the low bytes of one random
 * byte landing on the first and the last taking the few that are left, and the
 * rate a byte of its own (25/256 is about one step in ten). A step that no table
 * covers falls back to the old flat `chance` and `foes`, so a world written
 * before tables existed keeps playing exactly as it did.
 */
export interface EncounterTable {
  /** The place it belongs to, by id, or null for every place that has none. */
  placeId: string | null
  terrain: EncounterTerrain
  /** The chance per step on that ground, in 256ths. 0: this ground is quiet. */
  rate: number
  /** Up to ten slots, in the order the byte walks them. */
  slots: EncounterSlot[]
}

/**
 * Wild encounters: a chance per step (in percent) and the kinds of beast that
 * can appear — the flat rule of a world written before tables — or, in
 * `tables`, the weighted tables of each ground. Only the turn-based mechanic
 * plays them; the other mechanics are described, and the checks say so.
 */
export interface EncounterRule {
  /** Percent chance per step onto tall grass, 0 to 100. The flat rule. */
  chance: number
  /** The kinds of beast that can appear, from FOE_KINDS. The flat rule. */
  foes: CharacterKind[]
  /**
   * The weighted tables, one per place and ground. Absent — or empty — means
   * the flat rule above is the whole rule, which is what every world written
   * before this feature is.
   */
  tables?: EncounterTable[]
}

/**
 * The ten shares of a Gen-1 table, in 256ths: 51, 51, 39, 25, 25, 25, 13, 13,
 * 11 and 3. They add up to 256, so the tenth slot is about one step in eighty
 * and the first about one in five. It is the ordinary table of a route, and the
 * one a maker starts from.
 */
export const GEN1_SLOT_WEIGHTS = [51, 51, 39, 25, 25, 25, 13, 13, 11, 3] as const

/** The rate of a Gen-1 patch of grass, in 256ths of a step: about one in ten. */
export const GEN1_GRASS_RATE = 25

/** A table holds ten slots at most: the ten shares of the first generation. */
export const MAX_ENCOUNTER_SLOTS = 10

/**
 * How many tables a world can keep: one for each ground of five places, and the
 * ones with no place of their own. A list longer than this is a file that was
 * written by a script, not by a maker, and the first ones are the ones meant.
 */
export const MAX_ENCOUNTER_TABLES = 32

/**
 * Who gets a card in the album: people. Not the beasts of a farm, not the
 * furniture of a house and not the vehicles: nobody is introduced to a chest,
 * and a book of everybody the hero met is a book of the people.
 */
export const PEOPLE_KINDS: CharacterKind[] = [
  'hero',
  'farmer',
  'mage',
  'trainer',
  'nurse',
  'doctor',
  'seller',
  'warden'
]

/**
 * The beasts of the palette: the creatures that can be met in the grass, in a cave
 * or in a battle.
 *
 * Derived from the two tables that already say what a kind is — `CHARACTERS` and
 * `KIND_CATEGORY` — and not written out again: every kind on the character shelf
 * that is not a person. A whitelist spelled by hand is a whitelist that goes stale,
 * and a stale one drew a dog, a pig and a spider as the same green slime for as long
 * as nobody looked. A creature drawn tomorrow is a foe the day it exists.
 *
 * The shelf is the rule: a horse, a boat and a scooter carry you and are vehicles,
 * so they are not here — but a table may still name one (see `wildKindOf` in
 * game.ts), because drawing a named beast as itself is not this list's business.
 */
export const FOE_KINDS: CharacterKind[] = (Object.keys(CHARACTERS) as CharacterKind[]).filter(
  (kind) => KIND_CATEGORY[kind] === 'character' && !PEOPLE_KINDS.includes(kind)
)

/** True for the kinds somebody can be met as: the album keeps a card for these. */
export function isPerson(kind: CharacterKind): boolean {
  return PEOPLE_KINDS.includes(kind)
}

/**
 * Trainers with a line of sight: an optional rule, off by default, because not
 * every game wants trainers who spot the hero — a game without trainers never
 * sees it. A character with a battle scene that sees the hero starts its fight.
 */
export interface SightRule {
  on: boolean
  /** How many tiles the trainer sees, 1 to 10. */
  tiles: number
  /** True: the trainer sees all around; false: only where it faces. */
  fullCircle: boolean
  /** True: solid tiles and solid characters block the sight. */
  wallsBlock: boolean
}

/** The combat a world has. One choice, and everything else follows from it. */
export interface CombatConfig {
  kind: CombatKind
  encounters: EncounterRule
  sight: SightRule
  /**
   * The Gen-1 battle data of the project, carried over the program defaults:
   * moves, fighters, encounters, and which encounter each kind of character
   * fights. It lives in the project document so a game made here ships its own
   * fight data; the editor does not draw it, and a file without it plays the
   * program defaults. See Gen1Config in fight.ts.
   */
  gen1?: Gen1Config
}

export const DEFAULT_COMBAT: CombatConfig = {
  kind: 'none',
  encounters: { chance: 0, foes: [] },
  sight: { on: false, tiles: 4, fullCircle: false, wallsBlock: true }
}

export type SceneKind = 'story' | 'battle' | 'title'

export const SCENE_KINDS: SceneKind[] = ['story', 'battle', 'title']

/**
 * How a game opens: the scene with the logos, the menu with "new game" and
 * "continue", and the introduction played when a new game begins. It is a
 * setting and not a scene, because the menu belongs to the game, not to the
 * story: it is the same menu in every world that has one.
 */
export interface TitleConfig {
  /** Show the menu: new game, and continue when there is something to resume. */
  menu: boolean
  /** A story scene played after "new game", before the world, or null. */
  introSceneId: string | null
  /**
   * A picture standing in for the typed title on the menu: a logo of your own.
   * Null means the name of the game, drawn in the pixel face of the world.
   */
  logoPictureId: string | null
}

export const DEFAULT_TITLE: TitleConfig = {
  // A game that starts with a menu can say "new game" and "continue": it is the
  // honest default for a new project, and turning it off is a choice.
  menu: true,
  introSceneId: null,
  logoPictureId: null
}

/** What a container in the world gives you, once. */
export interface Gift {
  /** An item, or null. */
  itemId: string | null
  /** A currency, or null. */
  currencyId: string | null
  /** How many of it: one potion, or twenty gold. */
  count: number
}

/**
 * The longest a thing can take to give again, in hours of the world: a week is
 * already longer than any field the hero will come back to.
 */
export const MAX_REGROW = 168

/** How big a world can be, in tiles. Bigger than this helps nobody. */
const MIN_SIDE = 5
const MAX_SIDE = 120

export type Direction = 'down' | 'left' | 'right' | 'up'

/** The walk cycle frames, in the order they appear in a sheet. */
export const DIRECTIONS: Direction[] = ['down', 'left', 'right', 'up']

export interface GameMap {
  cols: number
  rows: number
  /** One number per tile, row by row: the position in TILES. */
  ground: number[]
}

/**
 * An area with a name on it: the road, the wood, the town square.
 *
 * It changes nothing about the ground and nobody can bump into it. Its whole
 * job is to say where the hero is, the way the games this one is modelled on
 * said it, on a small card at the top of the screen.
 *
 * Zones may overlap, and one may sit inside another: the smallest one wins, so
 * a doorstep can live inside the road it opens off without either one having to
 * be cut around the other.
 */
export interface Zone {
  id: string
  name: string
  /** Top left corner, in tiles. */
  col: number
  row: number
  cols: number
  rows: number
  /** Which of ZONE_INKS the area is marked with, by position in that list. */
  ink: number
}

/** How small an area can be: one cell is a doorstep, and that is an area. */
export const MIN_ZONE = 1

/**
 * The colours an area can be marked with. Six of the chain colours: a map with
 * twelve shades on it is a map nobody reads.
 */
export const ZONE_INKS = [
  '#56b4e9',
  '#009e73',
  '#e69f00',
  '#cc79a7',
  '#9c8cf0',
  '#c8d14b'
] as const

/** How long the name of an area stays on screen, in seconds. */
export const ZONE_CARD_SECONDS = { min: 1, max: 5 } as const

/**
 * A flag is a story variable: a door that remembers, a favour nobody forgets.
 * Three kinds are enough for every errand in a game like this.
 */
export interface Flag {
  id: string
  name: string
  kind: 'on' | 'number' | 'text'
  /** Where it starts. A flag is born with a value, never empty. */
  start: boolean | number | string
  /** The plot this belongs to, or null for one that stands alone. */
  chainId: string | null
}

/**
 * A chain is a plot line: the thread a reader follows from the first question to
 * the last answer. It is a name and a colour, and nothing else: a chain has no
 * behaviour, it only lets a person see which pieces belong together.
 */
export interface Chain {
  id: string
  name: string
  /** A colour of the fixed palette, kept apart on purpose. */
  colour: string
  /**
   * The place the chapter happens in, by id of this world, or null. A chain with
   * no place is a thread as it always was: a name and a colour.
   */
  placeId?: string | null
  /** What the chapter asks, in the maker's words, or '' when it asks nothing. */
  goal?: string
  /** Who is in it, by character id: the people the goal named when it was read. */
  cast?: string[]
  /**
   * What has to be true for the chapter after this one to open. The chapters are
   * in the order of the list, so this is the end of this one and the gate of the
   * next, said once.
   */
  done?: Condition
}

/**
 * Nine colours that stay apart, chosen for a dark screen and for an eye that
 * confuses red and green: they are the Okabe-Ito set with two neighbours added.
 */
export const CHAIN_COLOURS = [
  '#e69f00',
  '#56b4e9',
  '#009e73',
  '#f0e442',
  '#cc79a7',
  '#d55e00',
  '#9c8cf0',
  '#4fd1c5',
  '#c8d14b'
] as const

/**
 * What each colour of the palette is called, so a person can pick one by name
 * instead of by hex. The names are the colours, not the moods.
 */
export const CHAIN_COLOUR_NAMES: Record<string, string> = {
  '#e69f00': 'Amber',
  '#56b4e9': 'Sky',
  '#009e73': 'Moss',
  '#f0e442': 'Lemon',
  '#cc79a7': 'Rose',
  '#d55e00': 'Clay',
  '#9c8cf0': 'Violet',
  '#4fd1c5': 'Teal',
  '#c8d14b': 'Olive'
}

/** What an element without a chain wears: grey, and it says so. */
export const UNCHAINED_COLOUR = '#8b93a1'

export const MAX_CHAINS = 64
export const MAX_CHAIN_NAME = 30

export type FlagValue = boolean | number | string

/** The four questions worth asking of a flag. */
export type FlagOp = 'is' | 'not' | 'atLeast' | 'atMost'

export interface FlagTest {
  /** Written by the reader when it is missing, so an old file still opens. */
  kind: 'flag'
  flagId: string
  op: FlagOp
  /** A number for a counted flag, a word for a written one, on/off for the rest. */
  value: FlagValue
}

/**
 * The other thing worth asking about: an errand. "Show this door when the errand
 * has started" is the question a maker actually asks, and a flag that copies the
 * state of a quest is a copy that gets forgotten.
 */
export interface QuestTest {
  kind: 'quest'
  questId: string
  state: QuestState
}

/**
 * "Is this in the bag?" A gate that waits for the key, for six mushrooms, or for
 * the map somebody bought. It reads the inventory the game really carries, and it
 * compares with the same four questions a flag is asked: `atLeast` is the one a
 * key wants, `is` the one a puzzle counts with.
 */
export interface ItemTest {
  kind: 'item'
  itemId: string
  /** How many of them: `op` says how this number is read. */
  count: number
  /** The same four questions of a flag, on a count instead of a value. */
  op: FlagOp
}

/**
 * The things a gate can ask about: a flag, an errand and a thing in the bag.
 *
 * The story advances by flags and errands and by nothing else — `trama.<x>`,
 * `quest.<x>`, `gate.<x>`, `npc.<x>.fase`, `item.<x>.raccolto` are all just flags
 * with names a person can read — so there is no fourth kind of state for a gate
 * to ask about. Every gate in the app — a prop that appears, a door that opens, an
 * answer that is offered — is answered here, in the same format.
 */
export type Test = FlagTest | QuestTest | ItemTest

/**
 * A gate: what has to be true for a line, a choice or a prop to exist. An empty
 * list is always true, because a gate with nothing to check is open.
 */
export interface Condition {
  /** Every test has to pass, or only one of them. */
  mode: 'all' | 'any'
  tests: Test[]
}

/** What a choice changes in the world. One list, used by every gate in the app. */
export type Effect =
  | { kind: 'flag'; flagId: string; op: 'set' | 'add' | 'unset'; value: FlagValue }
  | { kind: 'give'; itemId: string; count: number }
  | { kind: 'take'; itemId: string; count: number }
  | { kind: 'quest'; questId: string; step: 'offer' | 'advance' | 'finish' }
  | { kind: 'scene'; sceneId: string }
  | { kind: 'money'; currencyId: string; delta: number }

/** One thing the player can answer, and everything it sets in motion. */
export interface Choice {
  id: string
  /** What is read, one line. */
  text: string
  /** Offered only when this holds: empty means always. */
  when: Condition
  effects: Effect[]
  /** The node it goes to, or null to close the conversation. */
  to: string | null
  /** True when it is gone after it has been taken once. */
  once: boolean
}

/** One beat of a conversation: what is said, and what can be answered. */
export interface DialogueNode {
  id: string
  /** One sentence per entry: the box reads them in order. */
  lines: string[]
  /** Nothing to answer? Then the conversation follows `next`. */
  choices: Choice[]
  next: string | null
}

/**
 * What a character says. One conversation per character, told in nodes: a node
 * with no choices is a step forward, a node with choices is a fork.
 */
export interface Conversation {
  id: string
  /** Who says it. A conversation nobody owns is a conversation lost. */
  ownerId: string
  nodes: DialogueNode[]
  /** The plot this talk belongs to, or null. */
  chainId: string | null
}

/**
 * One more line of an album card, waiting for its moment: what the person did,
 * how they ended. The gate is the one a door and an errand already use, so a
 * note can wait for a flag or for the state of an errand like anything else.
 */
export interface CharacterNote {
  /** What the card says, one line. */
  text: string
  /** When the line is there at all: an empty gate means from the first meeting. */
  when: Condition
}

export interface Character {
  id: string
  /**
   * What the maker calls them, when the sprite sheet's name is not the answer.
   * Optional: a world written before this field existed has no names to read,
   * and the name of the drawing or of the kind stands in, as it always did.
   */
  name?: string
  /**
   * Who they are, for the album: the line under the name of their card. Two
   * lines at most, because that is what the card has room for and a card is not
   * a page. Optional, like the name.
   */
  note?: string
  /**
   * The rest of the card, each line behind its own gate: what this one did, how
   * they ended. The line appears the moment the gate opens, so a card fills up
   * as the story goes.
   */
  notes?: CharacterNote[]
  /**
   * The face on the card: one of the project's pictures, drawn as a portrait and
   * never smoothed. Missing or null draws the person big instead, so every card
   * has something to show.
   */
  portraitPictureId?: string | null
  /**
   * Whether this one gets a card at all. A world of a thousand villagers is not
   * a book of a thousand pages: a person the album is not about says so here,
   * and the book counts only the ones who are. Absent means the book is about
   * everybody, which is what a world written before this field expected.
   */
  inAlbum?: boolean
  /**
   * Who this one is, for the album, when the same person stands in twenty
   * chapters with an id of their own in each. Two bodies that name the same
   * `albumId` are one card: the face, the note and the pages unlocked are the
   * person's, not the appearance's. Absent means the id of the body, which is
   * what a world where everybody stands in one place wants.
   */
  albumId?: string
  kind: CharacterKind
  /** Position in tiles: standing in the middle of a tile is fine. */
  x: number
  y: number
  /** What they say, one sentence per entry. Empty means they stay quiet. */
  lines: string[]
  /** Where they look when nothing else happens. */
  direction: Direction
  /** An imported sprite sheet, or null for the drawing that comes with the app. */
  sheetId: string | null
  /**
   * What the hero finds here, the first time they press the action key: a
   * chest with a potion, a gem lying in the grass. null for a plain neighbour.
   */
  gives: Gift | null
  /**
   * Hours before `gives` is there again, for the things that grow: a crop, a
   * berry bush, a mine that refills. At 0 the gift is taken once and the thing
   * becomes furniture, which is what a chest is.
   */
  regrow: number
  /** A scene this one starts when the hero talks to it: the fight scene. */
  battleSceneId: string | null
  /**
   * A scene this one plays the first time the hero comes up to it, before any
   * talk. Absent in a file written before there was one, which reads as null.
   */
  faceSceneId: string | null
  /**
   * True when this one is a fighter met in the open, which matters in the style
   * that fights on the map. The scene above is what the other styles use, so the
   * two live side by side and neither is guessed from the other.
   */
  fighter: boolean
  /** The sheet used in a fight, when the combat system asks for one. */
  combatSheetId: string | null
  /**
   * A person built from a recipe instead of drawn: sex, skin, hair, clothes. It
   * wins over the drawing that comes with the app, and a sprite sheet wins over
   * it, because a file somebody imported is the last word on how they look.
   */
  doll: Doll | null
  /**
   * The conversation of this character, when the plain lines are not enough.
   * A conversation wins over `lines`, and both can live together: an old world
   * keeps talking while somebody writes the branches.
   */
  conversationId: string | null
  /**
   * The letter of a voice, as the old projects wrote it. The speech it named is
   * gone: nothing reads this field any more, and it stays so that a project
   * written before today is not a project that fails to load.
   */
  voice: DollBody | null
  /**
   * What the hero climbs on when they press the action key facing this one, or
   * null for everybody else. A horse and a boat are born with it; any character
   * can be given one, because a maker may well import a cart.
   */
  ride: Ride | null
  /**
   * Where this one may walk, and where it may stand: on land, in water, wherever
   * the world allows, or nowhere at all because it is a sign nailed to a post.
   *
   * It is a property of the thing and not of the world: the water rule still says
   * what water does to a hero who is free to walk anywhere.
   */
  moves: MovesRule
  /**
   * The area of this place it walks about in, by id, or null for one that stands
   * where it was put. The area is the pen: a walker takes one tile at a time and
   * never leaves it, which is how the villagers of the games we grew up in move
   * without a single line of path-finding.
   */
  walkZoneId?: string | null
  /**
   * When this one is there at all: a door that appears once the key is found, a
   * rock that hides a coin, a boat that waits at the shore after the letter is
   * read. An empty gate means always, which is every character written before
   * this existed. A hidden character is not drawn, does not block, and cannot be
   * talked to: it is not there.
   */
  visibleIf: Condition
}

/** The two shapes a sprite sheet can have. See docs/ASSET-FORMAT.md. */
export type SheetKind = 'walker' | 'prop'

/**
 * A picture: a PNG of any size, kept for the scenes. A logo, a card, a map of
 * the kingdom. It is drawn fitted into the frame, never stretched by an accident
 * of arithmetic, and it is measured once when it is imported.
 */
export interface Picture {
  id: string
  name: string
  /** The PNG itself, as a data URL. */
  png: string
  /** The size of the file, in pixels: the fitting is worked out from these. */
  width: number
  height: number
}

/** How a picture fills the frame it is drawn in. */
export type PictureFit = 'contain' | 'cover' | 'stretch'

export const PICTURE_FITS: PictureFit[] = ['contain', 'cover', 'stretch']

/** How many pictures one world carries: enough for a story, not for a gallery. */
export const MAX_PICTURES = 240

/**
 * A sprite sheet imported from a PNG file and carried inside the project, so a
 * saved game never depends on files that stayed on someone's disk.
 */
export interface Sheet {
  id: string
  name: string
  kind: SheetKind
  /** The PNG itself, as a data URL. */
  png: string
  /** The pixels that stand on the ground, in cell coordinates. */
  feet: Box
}

// ---------------------------------- Portals ----------------------------------

/**
 * Every way of going somewhere. The list is meant to be complete: if a new kind
 * shows up it needs its own drawing and its own animation, so it has to be added
 * here and in art.ts together.
 */
export type PortalKind =
  | 'door'
  | 'stairs-up'
  | 'stairs-down'
  | 'cave'
  | 'tunnel'
  | 'elevator'
  | 'teleport'
  | 'edge'
  // Moving people from one stop to another, and nothing else: no walking around
  // on board, no cabins to visit.
  | 'train'
  | 'ferry'
  | 'bus'
  | 'taxi'
  // A place as much as a means of travel: it opens into a scene of its own, the
  // way the S.S. Anne did.
  | 'ship'
  // A door in a wall that does not open: it is there to be looked at, and it says
  // why nobody is coming out of it.
  | 'shut'

export type TransitionId =
  | 'none'
  | 'fade-black'
  | 'fade-white'
  | 'wipe-left'
  | 'wipe-right'
  | 'wipe-up'
  | 'wipe-down'
  // The shapes below come from video editing: they carry a cut further than a
  // fade does, which is what a fight or a journey needs.
  | 'pinwheel'
  | 'iris'
  | 'checker'
  | 'barn'
  | 'blinds'

export const TRANSITIONS: TransitionId[] = [
  'none',
  'fade-black',
  'fade-white',
  'wipe-left',
  'wipe-right',
  'wipe-up',
  'wipe-down',
  'pinwheel',
  'iris',
  'checker',
  'barn',
  'blinds'
]

/** What a portal does when you step on it, unless the portal says otherwise. */
export const DEFAULT_TRANSITION: TransitionId = 'fade-black'

export interface PortalDefinition {
  /** The name shown in the palette. */
  name: string
  /** How long the trip takes, in seconds. */
  duration: number
  /** The transition this kind of portal uses unless the portal overrides it. */
  transition: TransitionId
  /**
   * A line written on the black while the trip is happening, or null. It is how
   * a train or a ferry says where the player is going without a scene.
   */
  card: string | null
  /**
   * True for the ways in that open into a scene of their own: a ship has an
   * inside, a bus does not.
   */
  indoor: boolean
}

export const PORTALS: Record<PortalKind, PortalDefinition> = {
  door: { name: 'Door', duration: 0.45, transition: 'fade-black', card: null, indoor: false },
  // A door that does not open: no trip, no arrival, only a line.
  shut: {
    name: 'A door that does not open',
    duration: 0.25,
    transition: 'none',
    card: null,
    indoor: false
  },
  'stairs-up': {
    name: 'Stairs up',
    duration: 0.45,
    transition: 'wipe-up',
    card: null,
    indoor: false
  },
  'stairs-down': {
    name: 'Stairs down',
    duration: 0.45,
    transition: 'wipe-down',
    card: null,
    indoor: false
  },
  cave: { name: 'Cave', duration: 0.7, transition: 'fade-black', card: null, indoor: false },
  tunnel: { name: 'Tunnel', duration: 0.5, transition: 'wipe-left', card: null, indoor: false },
  elevator: {
    name: 'Elevator',
    duration: 1.2,
    transition: 'fade-black',
    card: null,
    indoor: false
  },
  teleport: {
    name: 'Teleport circle',
    duration: 0.8,
    transition: 'fade-white',
    card: null,
    indoor: false
  },
  // A path that leaves the picture and comes back in from the far side, the way
  // a road between two scenes works.
  edge: {
    name: 'Edge of the map',
    duration: 0.5,
    transition: 'fade-black',
    card: null,
    indoor: false
  },
  // The four that only carry you: the trip is the journey, and it is told by a
  // line on the black rather than by a corridor to walk down.
  train: {
    name: 'Train',
    duration: 1.6,
    transition: 'fade-black',
    card: 'The train leaves, and the scenery goes by.',
    indoor: false
  },
  ferry: {
    name: 'Ferry',
    duration: 1.8,
    transition: 'fade-black',
    card: 'The ferry rocks all the way across the water.',
    indoor: false
  },
  bus: {
    name: 'Bus',
    duration: 1.3,
    transition: 'fade-black',
    card: 'The bus rattles on to the next stop.',
    indoor: false
  },
  taxi: {
    name: 'Taxi',
    duration: 1,
    transition: 'fade-black',
    card: 'The taxi takes the shortest way there.',
    indoor: false
  },
  // The one that is a place: a ship has a deck, cabins and a way back out.
  ship: {
    name: 'Ship',
    duration: 1.1,
    transition: 'fade-black',
    card: 'All aboard.',
    indoor: true
  }
}

export const PORTAL_KINDS: PortalKind[] = [
  'door',
  'stairs-up',
  'stairs-down',
  'cave',
  'tunnel',
  'elevator',
  'teleport',
  'edge',
  'train',
  'ferry',
  'bus',
  'taxi',
  'ship',
  'shut'
]

export interface Portal {
  id: string
  kind: PortalKind
  /** Where you step on it. */
  col: number
  row: number
  /** Where you come out. */
  toCol: number
  toRow: number
  /** Where you look when you arrive. */
  toDirection: Direction
  /** null means "use the world's default transition". */
  transition: TransitionId | null
  /** A scene that plays once you arrive, or null. */
  sceneId: string | null
  /**
   * The place it opens into, or null for the place it stands in. A door in a
   * house goes to the house's own place; a stair inside a tower stays here.
   */
  placeId: string | null
  /**
   * When it opens at all, in the same gate a prop and an answer use.
   * An empty condition — and a portal written before this field existed, which
   * has none — is an open door. A closed one says its `lines` instead of
   * travelling, exactly as a shut door does, so a gate is data rather than a
   * fake solid character standing in the way.
   */
  condition?: Condition
  /**
   * What a shut door says when the hero walks into it, one line per press, in
   * order: "Chiusa, nessuno in casa." A door that opens says nothing here.
   * Optional: a world written before shut doors existed has no lines to read.
   */
  lines?: string[]
}

/**
 * The gate a portal opens on. A portal written before gates existed has none,
 * and a portal with an empty one is open: both answer with a gate that holds, so
 * no caller has to ask whether a condition is there.
 */
export function portalGate(portal: Portal): Condition {
  return portal.condition ?? { mode: 'all', tests: [] }
}

// ---------------------------------- Scenes -----------------------------------

/**
 * How a character comes in or goes out. These are the clip effects of the
 * trade: fade, slide from a side, grow in place.
 */
export type ActorEffect =
  | 'fade'
  | 'slide-left'
  | 'slide-right'
  | 'slide-up'
  | 'slide-down'
  | 'grow'
  | 'shrink'

export const ACTOR_EFFECTS: ActorEffect[] = [
  'fade',
  'slide-left',
  'slide-right',
  'slide-up',
  'slide-down',
  'grow',
  'shrink'
]

/**
 * The signs a character can wear over its head for a moment. A maker picks the
 * meaning, the program draws the sign: the four the games of this trade use are
 * enough to say surprise, a question, affection and a silence that says more than
 * a line would.
 */
export type EmoteSign = '!' | '?' | 'heart' | 'dots'

export const EMOTE_SIGNS: EmoteSign[] = ['!', '?', 'heart', 'dots']

export type SceneStep =
  | { kind: 'say'; speaker: string; lines: string[] }
  | { kind: 'logo'; text: string; duration: number }
  | { kind: 'picture'; pictureId: string; fit: PictureFit; duration: number }
  | { kind: 'appear'; characterId: string; effect: ActorEffect; duration: number }
  | { kind: 'disappear'; characterId: string; effect: ActorEffect; duration: number }
  | { kind: 'move'; characterId: string; col: number; row: number; duration: number }
  | { kind: 'face'; characterId: string; direction: Direction }
  /**
   * A change of body: from this step on the player walks as that character,
   * wearing its name, its doll and its sheet, and standing where its card
   * stands. It is the way a chapter makes the player somebody else, the way the
   * games of the trade change the hero between chapters.
   */
  | { kind: 'play-as'; characterId: string }
  /**
   * Somebody joins the party: from this step on they walk behind the hero, and
   * they are no longer a body of the place, so they are not drawn twice.
   */
  | { kind: 'join'; characterId: string }
  /**
   * Somebody leaves the party: they are put back in the place, standing in the
   * cell the line had them in.
   */
  | { kind: 'leave'; characterId: string }
  /** A sign over a head for a moment: "!", "?", a heart, or an ellipsis. */
  | { kind: 'emote'; characterId: string; sign: EmoteSign; duration: number }
  /**
   * A battle in the middle of the script, against somebody standing in the
   * scene. The script waits for it, and says what happens next.
   */
  | { kind: 'fight'; characterId: string }
  | { kind: 'wait'; duration: number }
  | { kind: 'fade'; colour: 'black' | 'white'; alpha: number; duration: number }
  | { kind: 'shake'; strength: number; duration: number }
  | { kind: 'look'; col: number; row: number; duration: number }
  /** Changes the music of the world. A null song is silence. */
  | { kind: 'music'; songId: string | null }
  /**
   * Writes the story. It carries one `Effect` — the very list an answer carries —
   * so a scene can set a flag, give or take a thing, move an errand on, change the
   * purse or start another scene, in exactly the shape a choice uses and through
   * exactly the same code (`applyEffect`).
   *
   * It is the step that makes a cutscene able to advance the story: until it
   * existed, a scene could show everything and change nothing, and a flag could
   * only be written by answering a question.
   */
  | { kind: 'effect'; effect: Effect }
  /**
   * A named folder of steps. It plays as its steps, in order, and exists to
   * keep a long cutscene readable: it can be collapsed and copied as one.
   */
  | { kind: 'group'; name: string; steps: SceneStep[] }

export type SceneStepKind = SceneStep['kind']

export const STEP_KINDS: SceneStepKind[] = [
  'say',
  'logo',
  'picture',
  'appear',
  'disappear',
  'move',
  'face',
  'play-as',
  'join',
  'leave',
  'emote',
  'fight',
  'wait',
  'fade',
  'shake',
  'look',
  'music',
  'effect',
  'group'
]

/**
 * The steps as the game plays them: a group is only a folder, so its steps
 * come out in order, and a group inside a group works the same way.
 */
export function flattenSteps(steps: SceneStep[]): SceneStep[] {
  const flat: SceneStep[] = []
  for (const step of steps) {
    if (step.kind === 'group') flat.push(...flattenSteps(step.steps))
    else flat.push(step)
  }
  return flat
}

/**
 * Every step of every scene, in one list, groups unfolded. It is how a rule that
 * is about what a scene writes walks the whole world instead of the scene that
 * happens to be open: the checks count a flag a scene sets, and deleting a flag
 * takes the step that set it away.
 */
export function forEachSceneStep(project: Project, visit: (step: SceneStep) => void): void {
  for (const scene of project.scenes) {
    for (const step of flattenSteps(scene.steps)) visit(step)
  }
}

/**
 * The list that holds the step at `path`: the scene's own steps, or the steps
 * of the group the path goes through. A one-number path is the top of the
 * scene, so `listAtPath(steps, [2])` is `steps` itself.
 */
export function listAtPath(steps: SceneStep[], path: number[]): SceneStep[] {
  let list = steps
  for (let depth = 0; depth < path.length - 1; depth++) {
    const step = list[path[depth]]
    if (!step || step.kind !== 'group') return steps
    list = step.steps
  }
  return list
}

/** The step at `path`, or null when the path has run off the end. */
export function stepAtPath(steps: SceneStep[], path: number[]): SceneStep | null {
  if (!path.length) return null
  const list = listAtPath(steps, path)
  return list[path[path.length - 1]] ?? null
}

/**
 * A cutscene: a list of steps played in order. Positions changed by a scene are
 * only for the length of the scene, so a cutscene never quietly rewrites the
 * world it is played in.
 */
export interface Scene {
  id: string
  name: string
  steps: SceneStep[]
  /** Transition used when the scene starts, or null for the world's default. */
  transition: TransitionId | null
  /** A story scene, or the fight the world's combat system is played in. */
  kind: SceneKind
  /**
   * The song this scene starts, or null to let whatever is playing play on.
   * A scene with no music of its own is how a tune carries on across scenes.
   */
  song: string | null
  /** The plot this scene belongs to, or null. */
  chainId: string | null
}

/**
 * A place: a meadow, a wood, the deck of a ship. It has its own ground, its own
 * people and its own doors, and it is edited on its own. A world with one place
 * is the smallest game there is; a world with twenty is a country.
 */
/** Come una scena si vede: com'è dipinta, nel grigio di un noir, o nel rosso di Marte. */
export type PlaceLook = 'none' | 'noir' | 'mars'

/** Che cosa cade su una scena mentre l'eroe la attraversa. */
export type Weather = 'none' | 'rain' | 'snow'

export const PLACE_LOOKS: PlaceLook[] = ['none', 'noir', 'mars']

/**
 * Quanto può essere lungo il nome interno di una scena. Era dodici, e dodici
 * bastavano finché le scene si chiamavano `p3`: un mondo scritto da un generatore
 * chiama la piazza `p-hub-piazza` e la sala del castello `p-castello-sala`, e con
 * il tetto a dodici ogni porta lunga diventava una porta che non porta da nessuna
 * parte. Quaranta caratteri contengono un nome parlante e restano corti.
 */
export const MAX_PLACE_ID = 40
/**
 * The weather a scene can have, in the order the list of settings offers it.
 * One table, so a new sky arrives in the window and in the file at the same
 * time: `weatherOf` reads a word through it, and nothing else needs to know how
 * many skies there are.
 */
export const WEATHERS: Weather[] = ['none', 'rain', 'snow']

/**
 * What a word of the document is, as a weather. Anything else is a clear sky:
 * a word nobody knows must never stop a scene from opening.
 */
export function weatherOf(raw: unknown): Weather {
  return typeof raw === 'string' && (WEATHERS as string[]).includes(raw) ? (raw as Weather) : 'none'
}

/**
 * Another ground for one place, and the condition that makes it the ground of the
 * day: the town as it stands before the fire, and the same town in ruins.
 *
 * It is not a second map: the people, the doors and the zones are the ones they
 * always were, standing on the same cells. Only the terrain under them changes,
 * which is the difference between a place the story happened to and a place the
 * story rewrote.
 */
export interface GroundOverride {
  /** When this ground is the ground. An empty condition never is. */
  when: Condition
  /**
   * The ground, cell by cell, as long as the map is wide and tall. A cell the
   * list does not name keeps the ground painted underneath.
   */
  ground: number[]
}

/**
 * The ground of a place, as one condition decides: the map it is painted on, or
 * the last override whose condition holds.
 *
 * This is the one accessor of a ground. Everything that asks what a cell is —
 * the walk, the landing after a door, the wild grass, the sight line, the
 * drawing — comes through here, so an override is never half applied: what the
 * hero cannot see and what the hero cannot cross are the same ground.
 *
 * The last one that holds wins, so a maker can lay a small exception over a big
 * chapter: the ruined town, and the one square the masons have already rebuilt.
 * With no overrides the painted map itself comes back, so every world written
 * before this existed is read exactly as it was.
 */
export function placeMap(place: Place, holds: (when: Condition) => boolean): GameMap {
  const overrides = place.groundOverrides
  if (!overrides || !overrides.length) return place.map
  const { cols, rows, ground: painted } = place.map
  let ground = painted
  for (const override of overrides) {
    // A ground of the wrong size is one written for another map: it is left
    // alone rather than read past its own cells.
    if (override.ground.length !== painted.length) continue
    if (holds(override.when)) ground = override.ground
  }
  return ground === painted ? place.map : { cols, rows, ground }
}

/**
 * The ground of one cell of a place, right now. Outside the map it is grass, the
 * same answer `tileAt` gives, because a cell that is not there is not a hole.
 */
export function placeTileAt(
  place: Place,
  holds: (when: Condition) => boolean,
  col: number,
  row: number
): number {
  return tileAt(placeMap(place, holds), col, row)
}

export interface Place {
  id: string
  name: string
  /** The ground, cell by cell. */
  map: GameMap
  /** Who is here: the hero, the neighbours, the chests, the boats. */
  characters: Character[]
  /** The doors that leave this place, or move inside it. */
  portals: Portal[]
  /**
   * What the world writes down when the hero arrives here, once per entry: the
   * same `Effect` an answer and an `effect` step carry, applied the moment the
   * trip lands, and when a new game begins in this place. A place that has to
   * say who is in the map, which act is closed or which milestone is lit writes
   * it here instead of in a silent scene tied to a door: a door stays a door,
   * and the state belongs to the place it describes.
   */
  onEnter: Effect[]
  /** The named areas of the map: the road, the wood, the town. */
  zones: Zone[]
  /**
   * The scene this one hangs off, or null for a scene of the world itself. A
   * building stamped inside a map is a sub-scene of it, and its code is the
   * parent's code with its own hex number appended (0001 -> 0001000a).
   */
  parentId: string | null
  /**
   * The song this place plays, by id. Null means "keep whatever is playing":
   * a tune loops across places until a place with its own song is entered.
   * The empty string means silence on purpose.
   */
  song: string | null
  /**
   * La luce della scena: com'è dipinta, o il bianco e nero del noir. Un film
   * giallo ha una scena grigia, e la città che la circonda resta a colori.
   */
  look?: PlaceLook
  /** Quello che cade dal cielo in questa scena: niente, la pioggia o la neve. */
  weather?: Weather
  /**
   * Other grounds for this map, each one good while its own condition holds: the
   * town that is ruined in the second chapter and rebuilt in the fourth is one
   * place with three grounds, and not a place with props pretending.
   *
   * The list is read through `placeMap`, which is the one way a ground is ever
   * asked for: the painted map underneath, or the last override whose condition
   * holds. Absent, empty, or with nothing holding, the place is exactly the map
   * it is painted on and nothing about it changes.
   */
  groundOverrides?: GroundOverride[]
}

export interface Project {
  format: 'lazy-rpg-maker'
  version: number
  name: string
  /**
   * The language the game speaks, by the code of a file in `locales/` ('it',
   * 'en', …). Empty means no choice was made: an exported game then speaks the
   * language the maker's workshop was set to when it was exported, and a game
   * played in the window speaks the window's language. A project that names a
   * language always wins over the maker's preference. The editor does not draw
   * this field: it is written in the project file.
   */
  language: string
  /** The places of the world, in the order a person wants to see them. */
  places: Place[]
  /** Which place is in hand: the one the editor paints, the one the game is in. */
  activePlaceId: string
  assets: Sheet[]
  /**
   * The shelves the maker built, in the order they want to see them. A file
   * written before there were shelves has no entry, and reads as the list nobody
   * wrote: nothing to migrate, and nothing lost.
   */
  assetGroups: AssetGroup[]
  /** PNG pictures for the scenes and the title: measured, carried, fitted. */
  pictures: Picture[]
  scenes: Scene[]
  /** The default transition of the world: portals and scenes can override it. */
  transition: TransitionId
  /** What the world does when nobody is looking at a single cell. */
  rules: Rules
  /** Fonts and boxes: one setting for the whole game. */
  style: Style
  /** Everything the hero can carry, and what it does. */
  items: Item[]
  /** The shape of the bag: three styles, one limit. */
  bag: BagConfig
  /** Money: which coins exist, and whether they are in play at all. */
  coins: Coins
  /** Which kind of fight this world has, if any. */
  combat: CombatConfig
  /** How the game opens: the menu, and the introduction after new game. */
  title: TitleConfig
  /** The errands of the world, in the order they are offered. */
  quests: Quest[]
  /** How the day goes by, and whether the light changes with it. */
  time: TimeConfig
  /** The field, the seasons and the energy of the hero. */
  farm: FarmConfig
  /** Whether the player can open a page with the errands in it. */
  journal: JournalConfig
  /** How the menu of the game looks. */
  menu: MenuConfig
  /** The flags of the story, in the order a person wants to read them. */
  flags: Flag[]
  /** What the people say, node by node, with the choices in between. */
  conversations: Conversation[]
  /** The plot lines, in the order a person wants to read them. */
  chains: Chain[]
  /** The songs of the world, and which one starts with a new game. */
  music: MusicConfig
}

export const FORMAT = 'lazy-rpg-maker'

/**
 * The place in hand: the one the editor paints and the one the game is in. Every
 * window that used to say `here(project).map` says `here(project).map` now, and one
 * line changes the scene for all of them.
 */
export function here(project: Project): Place {
  const found = project.places.find((place) => place.id === project.activePlaceId)
  return found ?? project.places[0]
}

/** A place by name, or the one in hand when the name is not there any more. */
export function placeById(project: Project, id: string | null | undefined): Place {
  if (!id) return here(project)
  return project.places.find((place) => place.id === id) ?? here(project)
}

/**
 * Visits the people of every scene. A gate, a gift or an effect can name one
 * anywhere, so a rule that says "everything that named it goes" has to walk the
 * whole world, not only the scene that happens to be open.
 */
export function forEachCharacter(project: Project, visit: (who: Character) => void): void {
  for (const place of project.places) {
    for (const who of place.characters) visit(who)
  }
}

/**
 * Visits everything a place writes when the hero arrives, in every place of the
 * world. It is one walk and not one per caller: a rule that says "everything
 * that named it goes" and a check that asks who writes a flag both read the
 * arrivals of a world through this, so an effect can never hide in a place that
 * one of them forgot to look at.
 */
export function forEachEnterEffect(project: Project, visit: (effect: Effect) => void): void {
  for (const place of project.places) {
    for (const effect of place.onEnter ?? []) visit(effect)
  }
}

/**
 * Visits every gate of the world: what a thing appears on, what an answer is
 * offered on, what a door opens on, what a page of the journal is there on, and
 * what a chain waits for before the next one of it opens. A flag or an errand
 * that goes takes its questions with it wherever they were asked, so a rule that
 * says "everything that named it goes" walks this and not the scene that happens
 * to be open.
 *
 * A door is here for the same reason a prop is: a gate that named a flag nobody
 * wrote is a door that never opens, and the editor's checks can only say so if
 * they can see it.
 */
export function forEachGate(project: Project, visit: (gate: Condition) => void): void {
  for (const place of project.places) {
    for (const who of place.characters) visit(who.visibleIf)
    for (const portal of place.portals) {
      if (portal.condition) visit(portal.condition)
    }
    // The ground of a chapter waits for the story the same way a door does: a
    // gate that is written in an override is a gate the checks must see, and a
    // flag it names is a flag somebody reads.
    for (const override of place.groundOverrides ?? []) visit(override.when)
  }
  // A page of the journal is there when its gate holds, so the gate is a gate
  // like any other: deleting a flag takes it out of a page, and a flag a page
  // asks about is a flag somebody reads.
  for (const page of project.journal.pages ?? []) visit(page.when)
  forEveryChoice(project, (choice) => visit(choice.when))
  for (const chain of project.chains) {
    if (chain.done) visit(chain.done)
  }
}

/** Visits every answer of every talk, so a rule can clean them all at once. */
function forEveryChoice(project: Project, visit: (choice: Choice) => void): void {
  for (const talk of project.conversations) {
    for (const node of talk.nodes) {
      for (const choice of node.choices) visit(choice)
    }
  }
}

/**
 * The world with the ground of one scene resized. The map belongs to the place
 * and not to the top of the file: a caller that writes a new map at the top
 * leaves every scene as it was, which reads as a resize that did nothing.
 */
export function resizePlaceMap(
  project: Project,
  placeId: string,
  cols: number,
  rows: number
): Project {
  return {
    ...project,
    places: project.places.map((place) =>
      place.id === placeId
        ? {
            ...place,
            map: resizeMap(place.map, cols, rows),
            // The other grounds of the place grow with it, the same way the
            // painted one does: the cells that were there stay, the new ones
            // are what a new cell always is. A chapter that changes the shape of
            // a town and then loses its alignment is a town drawn twice.
            ...(place.groundOverrides === undefined
              ? {}
              : {
                  groundOverrides: place.groundOverrides.map((override) => ({
                    when: override.when,
                    ground: resizeMap(
                      { cols: place.map.cols, rows: place.map.rows, ground: override.ground },
                      cols,
                      rows
                    ).ground
                  }))
                })
          }
        : place
    )
  }
}

/**
 * The code a scene answers to in the index: a four-digit hex number for a scene
 * of the world (0001, 0002...), and for a sub-scene the parent's code with its
 * own hex number appended — the house inside map 0001 is 0001000a. Codes are
 * computed from the order of the list, never stored, so renaming a scene never
 * breaks a reference.
 */
export function placeCode(project: Project, place: Place): string {
  const roots = project.places.filter((one) => !one.parentId)
  const rootIndex = roots.indexOf(place)
  if (rootIndex >= 0) return (rootIndex + 1).toString(16).padStart(4, '0')
  const parent = project.places.find((one) => one.id === place.parentId)
  if (!parent) return (roots.length + 1).toString(16).padStart(4, '0')
  const siblings = project.places.filter((one) => one.parentId === parent.id)
  const childIndex = siblings.indexOf(place)
  return placeCode(project, parent) + ((childIndex < 0 ? 0 : childIndex + 1).toString(16).padStart(4, '0'))
}

/** A new place of the given size, named after what it is. */
export function createPlace(name: string, cols = DEFAULT_COLS, rows = DEFAULT_ROWS): Place {
  return {
    id: 'p1',
    name,
    map: createMap(cols, rows),
    characters: [],
    portals: [],
    // A new place writes nothing on arrival: the maker says what it writes.
    onEnter: [],
    zones: [],
    parentId: null,
    song: null,
    look: 'none',
    weather: 'none'
  }
}

/** The first free id for a place: p2, p3, and so on. */
export function nextPlaceId(project: Project): string {
  let index = project.places.length + 1
  while (project.places.some((place) => place.id === `p${index}`)) index += 1
  return `p${index}`
}

export const FORMAT_VERSION = 14

/** An empty world: all grass, hero in the middle. */
export function createMap(cols = DEFAULT_COLS, rows = DEFAULT_ROWS): GameMap {
  return {
    cols,
    rows,
    ground: new Array(cols * rows).fill(GRASS)
  }
}

export function inMap(map: GameMap, col: number, row: number): boolean {
  return col >= 0 && row >= 0 && col < map.cols && row < map.rows
}

/** The ground of a cell. Outside the map it is grass, so nothing breaks. */
export function tileAt(map: GameMap, col: number, row: number): number {
  if (!inMap(map, col, row)) return GRASS
  return map.ground[row * map.cols + col]
}

/** Writes a ground. Returns true when something actually changed. */
export function setTile(map: GameMap, col: number, row: number, value: number): boolean {
  if (!inMap(map, col, row)) return false
  const index = row * map.cols + col
  if (map.ground[index] === value) return false
  map.ground[index] = value
  return true
}

/** True when the ground blocks the way. An unknown number counts as grass. */
export function isSolidTile(value: number): boolean {
  const tile = TILES[value]
  return tile ? tile.solid : false
}

/**
 * A new map of another size with the old one copied into its top left corner,
 * so growing a world never throws work away.
 */
export function resizeMap(map: GameMap, cols: number, rows: number): GameMap {
  const next = createMap(
    Math.min(MAX_SIDE, Math.max(MIN_SIDE, Math.round(cols))),
    Math.min(MAX_SIDE, Math.max(MIN_SIDE, Math.round(rows)))
  )
  const copyCols = Math.min(map.cols, next.cols)
  const copyRows = Math.min(map.rows, next.rows)
  for (let row = 0; row < copyRows; row++) {
    for (let col = 0; col < copyCols; col++) {
      next.ground[row * next.cols + col] = map.ground[row * map.cols + col]
    }
  }
  return next
}

/** Who stands on a cell. `ignore` lets the hero avoid colliding with itself. */
export function characterAt(
  project: Project,
  col: number,
  row: number,
  ignore?: string | string[]
): Character | null {
  const skip = ignore === undefined ? [] : Array.isArray(ignore) ? ignore : [ignore]
  for (const character of here(project).characters) {
    if (skip.includes(character.id)) continue
    if (Math.floor(character.x) === col && Math.floor(character.y) === row) return character
  }
  return null
}

/** True when a cell is taken by solid ground or by a character. */
export function isSolidAt(
  project: Project,
  col: number,
  row: number,
  ignore?: string
): boolean {
  if (!inMap(here(project).map, col, row)) return true
  if (isSolidTile(tileAt(here(project).map, col, row))) return true
  const character = characterAt(project, col, row, ignore)
  return character !== null && CHARACTERS[character.kind].solid
}

/** True when that cell is water, whatever the water rule says about it. */
export function isWaterAt(
  project: Project,
  col: number,
  row: number,
  /** The place to look in, or the one in hand. */
  place: Place = here(project),
  /**
   * The ground as it stands now, when the caller knows: a chapter that floods a
   * field floods it for the swimmer, the boat and the drowning alike.
   */
  map: GameMap = place.map
): boolean {
  return TILES[tileAt(map, col, row)]?.name === 'Water'
}

/**
 * Which way a path leaves the picture, at an edge portal: out of the scene, on the
 * side the portal sits nearest to. The place is the scene in hand, or the one the
 * portal is being read in — the map of a place nobody is standing in has an edge
 * of its own.
 */
export function portalExitDirection(
  project: Project,
  portal: Portal,
  place: Place = here(project)
): Direction {
  return sideDirection(edgeSideOf(mapBox(place.map), portal.col, portal.row))
}

/** The hero drawn in this scene, if this scene is where they are drawn. */
export function findHero(project: Project): Character | null {
  return here(project).characters.find((c) => c.kind === 'hero') ?? null
}

/**
 * The one body the player moves, wherever it was drawn.
 *
 * A world has a single hero even though a hero card can only sit in one scene
 * at a time: scene two shows the same person walking in, and the id on the card
 * — which saves, errands and casts all quote — has to be that one.
 */
export function heroOfWorld(project: Project): Character | null {
  for (const place of project.places) {
    const one = place.characters.find((c) => c.kind === 'hero')
    if (one) return one
  }
  return null
}

/**
 * The place a new game begins in: the one the hero is drawn in. The scene the
 * editor happens to have open (`activePlaceId`) is a window, not a beginning,
 * so "new game" never starts there unless the caller asks for it by name.
 */
export function placeOfHero(project: Project): Place | null {
  for (const place of project.places) {
    if (place.characters.some((c) => c.kind === 'hero')) return place
  }
  return null
}

/**
 * A name never used before in any scene, so two people never share one.
 *
 * The rule is about the world and not about the map: the hero, a save, an
 * errand and a cutscene's cast all name somebody by this id, and none of them
 * says which scene they meant.
 */
export function nextId(project: Project): string {
  let n = 1
  const used = new Set(project.places.flatMap((place) => place.characters.map((c) => c.id)))
  while (used.has(`p${n}`)) n += 1
  return `p${n}`
}

function nextFreeId(used: Set<string>, prefix: string): string {
  let n = 1
  while (used.has(`${prefix}${n}`)) n += 1
  return `${prefix}${n}`
}

export function nextPortalId(project: Project): string {
  return nextFreeId(new Set(here(project).portals.map((p) => p.id)), 'g')
}

export function nextSceneId(project: Project): string {
  return nextFreeId(new Set(project.scenes.map((s) => s.id)), 's')
}

export function nextSheetId(project: Project): string {
  return nextFreeId(new Set(project.assets.map((s) => s.id)), 'a')
}

/**
 * A copy of a scene: its ground, its people, its doors and its areas, with new
 * ids so that changing one of the two never changes the other. The copy lands
 * right after the scene it came from, and its doors still lead where the doors of
 * the original lead — a second house on the same street opens into a house.
 */
export function duplicatePlace(project: Project, id: string): Place | null {
  const source = project.places.find((one) => one.id === id)
  if (!source) return null
  const copy = clonePlace(source)
  copy.id = nextPlaceId(project)
  copy.name = `${source.name} ${t('(copy)')}`.slice(0, 40)
  // Identifiers that are free across the whole project, not just in one scene.
  const people = new Set(project.places.flatMap((place) => place.characters.map((one) => one.id)))
  let n = 1
  for (const character of copy.characters) {
    while (people.has(`p${n}`)) n += 1
    character.id = `p${n}`
    people.add(character.id)
  }
  const doors = new Set(project.places.flatMap((place) => place.portals.map((one) => one.id)))
  let g = 1
  for (const portal of copy.portals) {
    while (doors.has(`g${g}`)) g += 1
    portal.id = `g${g}`
    doors.add(portal.id)
  }
  for (const zone of copy.zones) zone.id = `${copy.id}-${zone.id}`.slice(0, 12)
  const at = project.places.indexOf(source)
  project.places.splice(at + 1, 0, copy)
  return copy
}

/**
 * A copy of a sprite sheet, with a new id and a new name, so the author can
 * retouch one version and keep the other. Returns null when the project is
 * already at the asset limit: a copy nobody can keep is not a copy.
 */
export function duplicateSheet(project: Project, sheetId: string): Sheet | null {
  const sheet = findSheet(project, sheetId)
  if (!sheet) return null
  if (project.assets.length >= MAX_ASSETS) return null
  const copy: Sheet = {
    id: nextSheetId(project),
    name: t('{name} (copy)', { name: sheet.name }).slice(0, 40),
    kind: sheet.kind,
    png: sheet.png,
    feet: { ...sheet.feet }
  }
  project.assets.push(copy)
  return copy
}

/**
 * Takes a sprite sheet out of the project. Every character that wore it falls
 * back to the drawing that comes with the app: a sheet that is gone must not
 * leave a hole where a sprite was.
 */
export function removeSheet(project: Project, sheetId: string): void {
  project.assets = project.assets.filter((sheet) => sheet.id !== sheetId)
  for (const place of project.places) {
    for (const character of place.characters) {
      if (character.sheetId === sheetId) character.sheetId = null
      if (character.combatSheetId === sheetId) character.combatSheetId = null
    }
  }
  // The shelves that held it lose the entry, the way a drawer loses a picture
  // that was thrown away: a ticket to nothing is a row of holes.
  for (const group of project.assetGroups) {
    group.items = group.items.filter((item) => sheetOfItem(item) !== sheetId)
  }
}

// ---------------------------------- shelves ---------------------------------

/** A new shelf, named and empty: it is filled by picking the things it holds. */
export function addAssetGroup(project: Project, name: string): AssetGroup | null {
  if (project.assetGroups.length >= MAX_ASSET_GROUPS) return null
  const group: AssetGroup = {
    id: nextFreeId(new Set(project.assetGroups.map((one) => one.id)), 'grp'),
    name: (name.trim() || t('My group')).slice(0, GROUP_NAME_MAX),
    items: []
  }
  project.assetGroups.push(group)
  return group
}

/** Renames a shelf. A name of nothing leaves the old one, which somebody can read. */
export function renameAssetGroup(project: Project, id: string, name: string): void {
  const group = project.assetGroups.find((one) => one.id === id)
  if (!group) return
  const clean = name.trim().slice(0, GROUP_NAME_MAX)
  if (clean) group.name = clean
}

export function removeAssetGroup(project: Project, id: string): void {
  project.assetGroups = project.assetGroups.filter((one) => one.id !== id)
}

/** Puts a thing in a shelf, or takes it out: the two halves of one press. */
export function toggleGroupItem(project: Project, id: string, item: string): void {
  const group = project.assetGroups.find((one) => one.id === id)
  if (!group) return
  if (group.items.includes(item)) {
    group.items = group.items.filter((one) => one !== item)
    return
  }
  if (group.items.length >= MAX_GROUP_ITEMS) return
  group.items.push(item)
}

/**
 * Deletes a flag, and every gate and every effect that named it, wherever they
 * live: a name that answers nothing is worse than no name at all.
 */
export function removeFlag(project: Project, flagId: string): void {
  project.flags = project.flags.filter((flag) => flag.id !== flagId)
  forEachGate(project, (gate) => {
    gate.tests = gate.tests.filter((test) => !(test.kind === 'flag' && test.flagId === flagId))
  })
  forEveryChoice(project, (choice) => {
    choice.effects = choice.effects.filter(
      (effect) => !(effect.kind === 'flag' && effect.flagId === flagId)
    )
  })
  // A scene that wrote it loses the step: a line that writes a flag nobody wrote
  // is a line that does nothing, in the middle of a cutscene. A place that wrote
  // it on arrival loses the effect for the same reason.
  for (const scene of project.scenes) dropFlagSteps(scene.steps, flagId)
  dropEnterEffects(project, (effect) => effect.kind === 'flag' && effect.flagId === flagId)
}

/**
 * Takes one named effect out of what every place writes when the hero arrives.
 * It is the same cleanup a deleted flag makes in a scene step, done for the list
 * that belongs to a place: a promise to write a name the world no longer has is
 * a line that does nothing.
 */
function dropEnterEffects(project: Project, drop: (effect: Effect) => boolean): void {
  for (const place of project.places) {
    place.onEnter = (place.onEnter ?? []).filter((effect) => !drop(effect))
  }
}

function dropFlagSteps(steps: SceneStep[], flagId: string): void {
  for (let index = steps.length - 1; index >= 0; index -= 1) {
    const step = steps[index]
    if (step.kind === 'group') {
      dropFlagSteps(step.steps, flagId)
      continue
    }
    if (step.kind === 'effect' && step.effect.kind === 'flag' && step.effect.flagId === flagId) {
      steps.splice(index, 1)
    }
  }
}

/** Deletes an errand, and the gates and effects that named it. */
export function removeQuest(project: Project, questId: string): void {
  project.quests = project.quests.filter((quest) => quest.id !== questId)
  forEachGate(project, (gate) => {
    gate.tests = gate.tests.filter((test) => !(test.kind === 'quest' && test.questId === questId))
  })
  forEveryChoice(project, (choice) => {
    choice.effects = choice.effects.filter(
      (effect) => !(effect.kind === 'quest' && effect.questId === questId)
    )
  })
  dropEnterEffects(project, (effect) => effect.kind === 'quest' && effect.questId === questId)
}

/** Deletes an item. A chest that held it gives nothing, rather than pointing into the void. */
export function removeItem(project: Project, itemId: string): void {
  project.items = project.items.filter((item) => item.id !== itemId)
  forEachCharacter(project, (character) => {
    if (character.gives?.itemId === itemId) character.gives = null
  })
  // A hand that gives or takes a thing that is gone opens on nothing.
  dropEnterEffects(
    project,
    (effect) => (effect.kind === 'give' || effect.kind === 'take') && effect.itemId === itemId
  )
}

/** Deletes a coin. A chest that held it gives nothing. */
export function removeCurrency(project: Project, currencyId: string): void {
  project.coins.currencies = project.coins.currencies.filter((entry) => entry.id !== currencyId)
  forEachCharacter(project, (character) => {
    if (character.gives?.currencyId === currencyId) character.gives = null
  })
  dropEnterEffects(
    project,
    (effect) => effect.kind === 'money' && effect.currencyId === currencyId
  )
}

/**
 * Places a character on a cell. Placing the hero twice moves the existing one
 * instead of creating a second: a game has one hero.
 *
 * Placing the hero in another scene moves the card there too. A second card
 * would be the same person drawn twice, and the two would fight over the name
 * the save and the errands use.
 */
export function placeCharacter(
  project: Project,
  kind: CharacterKind,
  col: number,
  row: number,
  sheetId: string | null = null
): Character {
  const existing = kind === 'hero' ? heroOfWorld(project) : null
  if (existing) {
    if (!here(project).characters.includes(existing)) {
      for (const place of project.places) {
        place.characters = place.characters.filter((one) => one !== existing)
      }
      here(project).characters.push(existing)
    }
    existing.x = col
    existing.y = row
    if (sheetId) existing.sheetId = sheetId
    return existing
  }
  const created: Character = {
    id: nextId(project),
    kind,
    x: col,
    y: row,
    moves: defaultMovesFor(kind),
    lines: defaultLines(kind),
    conversationId: null,
    visibleIf: { mode: 'all', tests: [] },
    direction: 'down',
    sheetId,
    doll: null,
    voice: null,
    gives: null,
    regrow: 0,
    battleSceneId: null,
    faceSceneId: null,
    fighter: false,
    combatSheetId: null,
    ride: defaultRide(kind)
  }
  here(project).characters.push(created)
  return created
}

/**
 * The first cell around a point where somebody can stand: inside the map, on a
 * ground that does not block, and on nobody's feet. The original cell is where
 * the source stands, so the search starts one ring out.
 */
export function freeCellNearCharacter(
  project: Project,
  col: number,
  row: number
): { col: number; row: number } {
  for (let radius = 1; radius <= 8; radius++) {
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        const c = col + dx
        const r = row + dy
        if (!inMap(here(project).map, c, r)) continue
        if (isSolidTile(tileAt(here(project).map, c, r))) continue
        if (characterAt(project, c, r)) continue
        return { col: c, row: r }
      }
    }
  }
  // A packed corner: anywhere in the map is better than the same cell twice.
  const map = here(project).map
  for (let r = 0; r < map.rows; r++) {
    for (let c = 0; c < map.cols; c++) {
      if (isSolidTile(tileAt(map, c, r))) continue
      if (characterAt(project, c, r)) continue
      return { col: c, row: r }
    }
  }
  return { col, row }
}

/**
 * Another one of these: same look, same item, standing next to the original,
 * with a copy of its conversation so the two can drift apart. Ids are new
 * throughout, so nothing the copy says reaches into the original. The hero is
 * never copied: a game has one hero.
 */
export function duplicateCharacter(project: Project, id: string): Character | null {
  const source = here(project).characters.find((c) => c.id === id)
  if (!source) return null
  if (source.kind === 'hero') return null

  const cell = freeCellNearCharacter(project, Math.floor(source.x), Math.floor(source.y))
  // structuredClone keeps every field of the card, including the ones added
  // after this function was written.
  const copy = structuredClone(source) as Character
  copy.id = nextId(project)
  copy.x = cell.col
  copy.y = cell.row
  copy.conversationId = null

  const talk = project.conversations.find((one) => one.id === source.conversationId)
  if (talk) {
    const usedNodes = new Set<string>()
    const usedChoices = new Set<string>()
    for (const other of project.conversations) {
      for (const node of other.nodes) {
        usedNodes.add(node.id)
        for (const choice of node.choices) usedChoices.add(choice.id)
      }
    }
    const fresh = (used: Set<string>, prefix: string): string => {
      const made = nextFreeId(used, prefix)
      used.add(made)
      return made
    }

    const copied = structuredClone(talk) as Conversation
    copied.id = fresh(new Set(project.conversations.map((one) => one.id)), 't')
    copied.ownerId = copy.id

    const nodes = new Map<string, string>()
    const choices = new Map<string, string>()
    for (const node of copied.nodes) nodes.set(node.id, fresh(usedNodes, 'n'))
    for (const node of copied.nodes) {
      for (const choice of node.choices) choices.set(choice.id, fresh(usedChoices, 'a'))
    }

    for (const node of copied.nodes) {
      node.id = nodes.get(node.id) ?? node.id
      if (node.next) node.next = nodes.get(node.next) ?? node.next
      for (const choice of node.choices) {
        choice.id = choices.get(choice.id) ?? choice.id
        if (choice.to) choice.to = nodes.get(choice.to) ?? choice.to
      }
    }

    copy.conversationId = copied.id
    project.conversations.push(copied)
  }

  here(project).characters.push(copy)
  return copy
}

/**
 * Where somebody new stands: on the first free cell beside the hero, so the
 * character is on the map from the first second instead of waiting in a list.
 */
export function freeCellBesideHero(project: Project): { col: number; row: number } {
  const map = here(project).map
  const hero = findHero(project)
  const col = hero ? Math.floor(hero.x) : Math.floor(map.cols / 2)
  const row = hero ? Math.floor(hero.y) : Math.floor(map.rows / 2)
  return freeCellNearCharacter(project, col, row)
}

export function moveCharacter(
  project: Project,
  id: string,
  col: number,
  row: number
): boolean {
  const character = here(project).characters.find((c) => c.id === id)
  if (!character) return false
  // A cell of the map, or nothing: a person dropped past the edge of the map
  // would stand where no one can walk and the game would not draw them.
  if (!inMap(here(project).map, col, row)) return false
  if (character.x === col && character.y === row) return false
  character.x = col
  character.y = row
  return true
}

export function removeCharacter(project: Project, id: string): boolean {
  const before = here(project).characters.length
  here(project).characters = here(project).characters.filter((c) => c.id !== id)
  return here(project).characters.length !== before
}

/**
 * The nearest cell of a scene where a person can stand: in the map, not a wall,
 * and with nobody already there.
 *
 * It works on the scene it is given and not on the one open, because a person
 * moved to another scene has to land on that scene's ground. A character whose
 * position is not a whole cell is counted with a hand's width of room around it,
 * which is what `characterAt` does for the map in hand.
 */
function freeCellInPlace(place: Place, col: number, row: number): { col: number; row: number } | null {
  const taken = (c: number, r: number): boolean =>
    place.characters.some((one) => Math.abs(one.x - c) < 1 && Math.abs(one.y - r) < 1)
  const fits = (c: number, r: number): boolean =>
    inMap(place.map, c, r) && !isSolidTile(tileAt(place.map, c, r)) && !taken(c, r)
  const limit = Math.max(place.map.cols, place.map.rows)
  for (let radius = 0; radius <= limit; radius++) {
    for (let dy = -radius; dy <= radius; dy++) {
      for (let dx = -radius; dx <= radius; dx++) {
        // The ring itself: the inside was asked on the way out.
        if (Math.max(Math.abs(dx), Math.abs(dy)) !== radius) continue
        if (fits(col + dx, row + dy)) return { col: col + dx, row: row + dy }
      }
    }
  }
  return null
}

/**
 * Carries a character to another scene, whole: the same id, and with it the same
 * name, the same talk, the same sprite, the same errand.
 *
 * A copy would be two people to keep in step — two conversations, two cards, a
 * save that remembers the wrong one — so the person themselves travels, and the
 * scene they left no longer lists them. The hero is not one of these: there is one
 * body in the world, and where the player starts is the business of the portal
 * that walks them in.
 *
 * The area they walked in stays behind, because an area belongs to the map it was
 * drawn on, and an id from the old scene would point at whatever area of the new
 * one happens to carry the same number.
 *
 * They land on the first free cell near the hero of that scene, or near its
 * middle when it has none; from there the card drags them where they belong.
 */
export function moveCharacterToPlace(
  project: Project,
  characterId: string,
  placeId: string
): { placeId: string; col: number; row: number } | null {
  const from = project.places.find((place) => place.characters.some((one) => one.id === characterId)) ?? null
  const to = project.places.find((place) => place.id === placeId) ?? null
  if (!from || !to || from.id === to.id) return null
  const who = from.characters.find((one) => one.id === characterId)
  if (!who || who.kind === 'hero') return null

  const local = to.characters.find((one) => one.kind === 'hero') ?? null
  const anchor = local
    ? { col: Math.round(local.x), row: Math.round(local.y) }
    : { col: Math.floor(to.map.cols / 2), row: Math.floor(to.map.rows / 2) }
  const cell = freeCellInPlace(to, anchor.col, anchor.row)
  if (!cell) return null

  from.characters = from.characters.filter((one) => one.id !== characterId)
  who.x = cell.col
  who.y = cell.row
  who.walkZoneId = null
  to.characters.push(who)
  return { placeId: to.id, col: cell.col, row: cell.row }
}

/** The portal you are standing on, or null. */
export function portalAt(project: Project, col: number, row: number): Portal | null {
  for (const portal of here(project).portals) {
    if (portal.col === col && portal.row === row) return portal
  }
  return null
}

export function findPortal(project: Project, id: string): Portal | null {
  return here(project).portals.find((p) => p.id === id) ?? null
}

export function findScene(project: Project, id: string | null): Scene | null {
  if (!id) return null
  return project.scenes.find((s) => s.id === id) ?? null
}

/**
 * The scene a game opens with. Only the first one counts: two openings are an
 * accident, not a feature, and the check says so.
 */
export function openingScene(project: Project): Scene | null {
  return project.scenes.find((scene) => scene.kind === 'title') ?? null
}

/** A name never used before, so two errands never share an id. */
export function nextQuestId(project: Project): string {
  let n = project.quests.length + 1
  while (project.quests.some((quest) => quest.id === `q${n}`)) n += 1
  return `q${n}`
}

export function findSheet(project: Project, id: string | null): Sheet | null {
  if (!id) return null
  return project.assets.find((s) => s.id === id) ?? null
}

/** The tiles the maker itself paints with, by index into TILES. */
export const TILE_INDEX = {
  grass: 0,
  tallGrass: 1,
  path: 2,
  sand: 3,
  water: 4,
  stone: 5,
  wall: 6,
  tree: 7,
  flowers: 8,
  roof: 9,
  bush: 11,
  rock: 12,
  soil: 13,
  asphalt: 14,
  sidewalk: 15,
  wall2: 16,
  brownRock: 17,
  darkRock: 18,
  whiteRock: 19,
  railingStart: 20,
  railingMiddle: 21,
  railingEnd: 22,
  cliffFace: 23,
  cliffBones: 24,
  cliffFossils: 25,
  // The grounds of a house and of a yard, appended after every ground that came
  // before them: the numbers above are the ones old maps were painted with.
  woodFloor: 26,
  tileFloor: 27,
  carpet: 28,
  brickWall: 29,
  plasterWall: 30,
  windowWall: 31,
  bed: 32,
  table: 33,
  shelf: 34,
  counter: 35,
  chair: 36,
  fireplace: 37,
  cobbles: 38,
  gravel: 39,
  hedge: 40,
  fence: 41,
  // The signature grounds of a scenario, after the yard: the fire of the inferno and
  // its aftermath, the winter, the castle, the machine, the dream, the river and the
  // infernal room. The numbers of the grounds above are the ones old maps carry.
  lava: 42,
  embers: 43,
  scorched: 44,
  ash: 45,
  ice: 46,
  snow: 47,
  crystal: 48,
  circuit: 49,
  cloud: 50,
  marsh: 51,
  reeds: 52,
  flesh: 53
} as const

/**
 * The tiles of each ground a table can rule. Tall grass and flowers are lawn, a
 * cave is the stone floor of one, the sand is the beach and the water is what a
 * swimmer or a boat is on. The rest of the palette is pavement, a roof or a wall:
 * nobody meets a beast on the kitchen tiles.
 */
export const TERRAIN_TILES: Record<EncounterTerrain, number[]> = {
  'tall-grass': [TILE_INDEX.tallGrass],
  cave: [TILE_INDEX.stone],
  water: [TILE_INDEX.water],
  sand: [TILE_INDEX.sand],
  flowers: [TILE_INDEX.flowers]
}

/** The ground a tile is, when a beast can step out of it, and null otherwise. */
export function terrainOfTile(tile: number): EncounterTerrain | null {
  for (const terrain of ENCOUNTER_TERRAINS) {
    if (TERRAIN_TILES[terrain].includes(tile)) return terrain
  }
  return null
}

/** Does any place of the world have a cell of this ground painted at all? */
export function hasTerrain(project: Project, terrain: EncounterTerrain): boolean {
  const tiles = TERRAIN_TILES[terrain] ?? []
  return project.places.some((place) => place.map.ground.some((tile) => tiles.includes(tile)))
}

/** The name of a ground, as a maker reads it: the ground itself, in words. */
export function terrainName(terrain: EncounterTerrain): string {
  if (terrain === 'tall-grass') return t('Tall grass')
  if (terrain === 'cave') return t('Cave floor')
  if (terrain === 'water') return t('Water')
  if (terrain === 'sand') return t('Sand')
  return t('Flowers')
}

/**
 * The table that rules a step: the one of this place and ground, then the one
 * that names no place, and nothing when neither exists. The same order the
 * encounter of a foe is resolved in, one card before its kind.
 */
export function encounterTableFor(
  project: Project,
  placeId: string,
  terrain: EncounterTerrain
): EncounterTable | null {
  const tables = project.combat.encounters.tables ?? []
  return (
    tables.find((table) => table.placeId === placeId && table.terrain === terrain) ??
    tables.find((table) => table.placeId === null && table.terrain === terrain) ??
    null
  )
}

/**
 * The slot a random byte lands in: the bytes of the table are its weights, in
 * order, and the byte walks them until it is spent. Only the slots `keep` allows
 * are counted, so a table that names a fighter the world does not have still
 * draws from the beasts it does have. Returns null when nothing is left.
 *
 * With weights that add up to 256 — which is what the document holds — the walk
 * is the cartridge's own, byte for byte. A hand-written total that is not 256
 * is scaled first, so the shape survives a maker who cannot add.
 */
export function slotOfTable(
  table: EncounterTable,
  byte: number,
  keep: (slot: EncounterSlot) => boolean = () => true
): EncounterSlot | null {
  const slots = table.slots.filter((slot) => slot.weight > 0 && keep(slot))
  const total = slots.reduce((sum, slot) => sum + slot.weight, 0)
  if (!total) return null
  const at = Math.floor(((Math.abs(Math.round(byte)) % 256) * total) / 256)
  let running = 0
  for (const slot of slots) {
    running += slot.weight
    if (at < running) return slot
  }
  return slots[slots.length - 1]
}

/** The level a beast of this slot comes out at: the band, walked by a byte. */
export function levelOfSlot(slot: EncounterSlot, byte: number): number {
  const low = Math.min(slot.minLevel, slot.maxLevel)
  const high = Math.max(slot.minLevel, slot.maxLevel)
  return low + (Math.abs(Math.round(byte)) % (high - low + 1))
}

/**
 * Scales weights to 256ths by the largest remainder, so the shares keep their
 * proportions and the sum is exactly 256. Ties go to the earlier slot: the same
 * weights always give the same table, which is what a saved world needs.
 */
export function shareTo256(weights: number[]): number[] {
  const clean = weights.map((weight) => (isFinite(weight) && weight > 0 ? weight : 0))
  const total = clean.reduce((sum, weight) => sum + weight, 0)
  if (!total) return clean.map(() => 0)
  if (total === 256) return clean
  const exact = clean.map((weight) => (weight * 256) / total)
  const shares = exact.map((value) => Math.floor(value))
  let left = 256 - shares.reduce((sum, value) => sum + value, 0)
  // The units left over go to the largest fractions, one each, in order.
  const order = exact
    .map((value, index) => ({ index, rest: value - Math.floor(value) }))
    .sort((a, b) => b.rest - a.rest || a.index - b.index)
  for (const entry of order) {
    if (left <= 0) break
    if (clean[entry.index] <= 0) continue
    shares[entry.index] += 1
    left -= 1
  }
  return shares
}

/**
 * A table in the Gen-1 shape, for a maker who does not want to write ten slots
 * by hand: the ten shares of GEN1_SLOT_WEIGHTS, the beasts given in turn, and
 * the same level band for all of them. The editor's button makes one of these,
 * and the Combat Beasts template is built with it before its bands are written.
 */
export function gen1Table(options: {
  placeId: string | null
  terrain: EncounterTerrain
  foes: string[]
  minLevel?: number
  maxLevel?: number
  rate?: number
}): EncounterTable {
  const foes = options.foes.filter((foe) => typeof foe === 'string' && foe)
  const minLevel = Math.max(1, Math.min(100, Math.round(options.minLevel ?? 2)))
  const maxLevel = Math.max(minLevel, Math.min(100, Math.round(options.maxLevel ?? 5)))
  const slots: EncounterSlot[] = []
  if (foes.length) {
    GEN1_SLOT_WEIGHTS.forEach((weight, index) => {
      slots.push({
        foe: foes[index % foes.length],
        minLevel,
        maxLevel,
        weight
      })
    })
  }
  return {
    placeId: options.placeId,
    terrain: options.terrain,
    rate: Math.max(0, Math.min(256, Math.round(options.rate ?? GEN1_GRASS_RATE))),
    slots
  }
}

/**
 * The inside of a place that is also a way in — a ship's deck — as a scene of its
 * own: a small hall with a wall around it, a door at the bottom, and a door on
 * the other side that leads back out. Carving the inside into the same map put a
 * cabin next to the harbour and made a ship a hole in a field.
 */
export function buildInsideScene(
  project: Project,
  from: { col: number; row: number },
  name: string
): { placeId: string; col: number; row: number } | null {
  const cols = 10
  const rows = 8
  const place = createPlace(name, cols, rows)
  place.id = nextPlaceId(project)
  for (let y = 0; y < rows; y += 1) {
    for (let x = 0; x < cols; x += 1) {
      const rim = y === 0 || y === rows - 1 || x === 0 || x === cols - 1
      setTile(place.map, x, y, rim ? TILE_INDEX.wall : TILE_INDEX.stone)
    }
  }
  const doorCol = Math.floor(cols / 2)
  const doorRow = rows - 1
  // The door itself is a hole in the wall, or the sailor could not leave.
  setTile(place.map, doorCol, doorRow, TILE_INDEX.stone)
  place.portals.push({
    id: 'o1',
    kind: 'door',
    col: doorCol,
    row: doorRow,
    toCol: from.col,
    toRow: from.row,
    toDirection: 'down',
    transition: null,
    sceneId: null,
    placeId: here(project).id
  })
  project.places.push(place)
  return { placeId: place.id, col: doorCol, row: doorRow - 1 }
}

// --------------------------------- Edges ------------------------------------

export type EdgeSide = 'left' | 'right' | 'top' | 'bottom'

export const EDGE_SIDES: EdgeSide[] = ['left', 'right', 'top', 'bottom']

/**
 * A rectangle of cells: a scene, anything with four sides. A path leaves the
 * picture at the edge of a scene, so the helpers below take the box and the
 * caller says which box it means.
 */
export interface EdgeBox {
  col: number
  row: number
  cols: number
  rows: number
}

/** A whole scene map as a box: the edges of the picture. */
export function mapBox(map: GameMap): EdgeBox {
  return { col: 0, row: 0, cols: map.cols, rows: map.rows }
}

/** Which border of a box a cell sits on. The nearest one wins. */
export function edgeSideOf(box: EdgeBox, col: number, row: number): EdgeSide {
  const distances: Array<[EdgeSide, number]> = [
    ['left', col - box.col],
    ['right', box.col + box.cols - 1 - col],
    ['top', row - box.row],
    ['bottom', box.row + box.rows - 1 - row]
  ]
  distances.sort((a, b) => a[1] - b[1])
  return distances[0][0]
}

/** True only on the outermost ring of a box: where a path leaves the picture. */
export function onBoxBorder(box: EdgeBox, col: number, row: number): boolean {
  const inside =
    col >= box.col && row >= box.row && col < box.col + box.cols && row < box.row + box.rows
  if (!inside) return false
  return (
    col === box.col ||
    row === box.row ||
    col === box.col + box.cols - 1 ||
    row === box.row + box.rows - 1
  )
}

export function oppositeSide(side: EdgeSide): EdgeSide {
  if (side === 'left') return 'right'
  if (side === 'right') return 'left'
  if (side === 'top') return 'bottom'
  return 'top'
}

/** Which way a character walks when leaving through that border. */
export function sideDirection(side: EdgeSide): Direction {
  if (side === 'left') return 'left'
  if (side === 'right') return 'right'
  if (side === 'top') return 'up'
  return 'down'
}

/**
 * A cell on one border of a box, at a fraction along that border. It is how a
 * path leaves one scene and comes back in through the far side of the next one,
 * at the same relative height instead of at a random spot.
 */
export function edgeCell(
  box: EdgeBox,
  side: EdgeSide,
  fraction: number
): { col: number; row: number } {
  const f = Math.min(1, Math.max(0, fraction))
  if (side === 'left' || side === 'right') {
    return {
      col: side === 'left' ? box.col : box.col + box.cols - 1,
      row: box.row + Math.round(f * (box.rows - 1))
    }
  }
  return {
    col: box.col + Math.round(f * (box.cols - 1)),
    row: side === 'top' ? box.row : box.row + box.rows - 1
  }
}

/** Where along a border a cell is, from 0 to 1. */
export function edgeFraction(box: EdgeBox, col: number, row: number): number {
  const side = edgeSideOf(box, col, row)
  if (side === 'left' || side === 'right') {
    return box.rows <= 1 ? 0 : (row - box.row) / (box.rows - 1)
  }
  return box.cols <= 1 ? 0 : (col - box.col) / (box.cols - 1)
}

/**
 * The other end of a path: the opposite border of the target scene, at the same
 * distance along it, looking inwards. The two scenes need not be the same size:
 * the fraction is what makes a road read as one road.
 */
export function edgeDestination(
  source: EdgeBox,
  col: number,
  row: number,
  target: EdgeBox
): { col: number; row: number; toDirection: Direction } {
  const side = oppositeSide(edgeSideOf(source, col, row))
  const cell = edgeCell(target, side, edgeFraction(source, col, row))
  return { col: cell.col, row: cell.row, toDirection: sideDirection(oppositeSide(side)) }
}

/**
 * Where a path comes out of a scene: the opposite border at that fraction, moved
 * along the border until it is ground the hero can stand on. An edge portal is
 * computed, not typed, so a computed cell inside a wall would leave the maker
 * with a wizard that refuses to create anything and no number to change.
 */
export function freeEdgeCell(
  place: Place,
  side: EdgeSide,
  fraction: number
): { col: number; row: number } {
  const box = mapBox(place.map)
  // The way in is the side's inward normal: a scene ringed with trees has no free
  // cell on the border itself, and a path that steps one cell in is still a path
  // that comes from that edge.
  const inward: [number, number] =
    side === 'left'
      ? [1, 0]
      : side === 'right'
        ? [-1, 0]
        : side === 'top'
          ? [0, 1]
          : [0, -1]
  const at = (f: number, inset: number): { col: number; row: number } => {
    const cell = edgeCell(box, side, Math.min(1, Math.max(0, f)))
    return { col: cell.col + inward[0] * inset, row: cell.row + inward[1] * inset }
  }
  const free = (cell: { col: number; row: number }): boolean =>
    !isSolidTile(tileAt(place.map, cell.col, cell.row))
  for (let inset = 0; inset <= 2; inset += 1) {
    const first = at(fraction, inset)
    if (free(first)) return first
    for (let offset = 0.01; offset <= 0.5; offset += 0.01) {
      for (const f of [fraction + offset, fraction - offset]) {
        if (f < -0.001 || f > 1.001) continue
        const cell = at(f, inset)
        if (free(cell)) return cell
      }
    }
  }
  return at(fraction, 0)
}

// ---------------------------------- zones -----------------------------------

export function findZone(project: Project, id: string | null): Zone | null {
  if (!id) return null
  return here(project).zones.find((zone) => zone.id === id) ?? null
}

/**
 * The area a cell belongs to, or null for ground with no name.
 *
 * The smallest area wins when two of them cover the same cell: that is how a
 * doorstep can live inside the road it opens off, and how a wood can contain a
 * clearing without either of them being cut around the other.
 */
export function zoneAt(
  project: Project,
  col: number,
  row: number,
  /** The place to look in, or the one in hand. */
  place: Place = here(project)
): Zone | null {
  let best: Zone | null = null
  for (const zone of place.zones) {
    if (col < zone.col || row < zone.row) continue
    if (col >= zone.col + zone.cols || row >= zone.row + zone.rows) continue
    if (!best || zone.cols * zone.rows < best.cols * best.rows) best = zone
  }
  return best
}

export function nextZoneId(project: Project): string {
  return nextFreeId(new Set(here(project).zones.map((zone) => zone.id)), 'z')
}

/** An area kept inside the map, whatever was asked for. */
export function clampZone(
  zone: Pick<Zone, 'col' | 'row' | 'cols' | 'rows'>,
  map: GameMap
): Pick<Zone, 'col' | 'row' | 'cols' | 'rows'> {
  const cols = Math.min(Math.max(MIN_ZONE, Math.round(zone.cols)), map.cols)
  const rows = Math.min(Math.max(MIN_ZONE, Math.round(zone.rows)), map.rows)
  return {
    col: Math.min(Math.max(0, Math.round(zone.col)), map.cols - cols),
    row: Math.min(Math.max(0, Math.round(zone.row)), map.rows - rows),
    cols,
    rows
  }
}

/** The rectangle two cells describe, read backwards and kept on the map. */
export function dragZone(
  from: { col: number; row: number },
  to: { col: number; row: number },
  map: GameMap
): Pick<Zone, 'col' | 'row' | 'cols' | 'rows'> {
  return clampZone(
    {
      col: Math.min(from.col, to.col),
      row: Math.min(from.row, to.row),
      cols: Math.abs(from.col - to.col) + 1,
      rows: Math.abs(from.row - to.row) + 1
    },
    map
  )
}

/**
 * Marks a new area of the place in hand: the cells dragged over, a name already
 * in it so nothing is ever nameless, and the next colour of the list.
 *
 * Returns null when the place already holds MAX_ZONES of them: a map with a
 * hundred areas on it is a map nobody can read.
 */
export function addZone(
  project: Project,
  from: { col: number; row: number },
  to: { col: number; row: number }
): Zone | null {
  const place = here(project)
  if (place.zones.length >= MAX_ZONES) return null
  // The first number nobody has, so taking one away and drawing another never
  // gives two areas the same name to tell apart.
  let n = place.zones.length + 1
  while (place.zones.some((zone) => zone.name === t('Zone {n}', { n }))) n += 1
  const zone: Zone = {
    id: nextZoneId(project),
    name: t('Zone {n}', { n }),
    ink: place.zones.length % ZONE_INKS.length,
    ...dragZone(from, to, place.map)
  }
  place.zones.push(zone)
  return zone
}

export function removeZone(project: Project, id: string): boolean {
  const place = here(project)
  const before = place.zones.length
  place.zones = place.zones.filter((zone) => zone.id !== id)
  if (place.zones.length === before) return false
  // A walker whose area is gone stands where it was put: an id pointing at
  // nothing is a neighbour that never takes a step and nobody can see why.
  for (const who of place.characters) if (who.walkZoneId === id) who.walkZoneId = null
  return true
}

export function removePortal(project: Project, id: string): boolean {
  const before = here(project).portals.length
  here(project).portals = here(project).portals.filter((p) => p.id !== id)
  return here(project).portals.length !== before
}

export function removeScene(project: Project, id: string): boolean {
  const before = project.scenes.length
  project.scenes = project.scenes.filter((s) => s.id !== id)
  // A portal pointing at a scene that is gone must not point into the void,
  // and neither must a foe whose fight has just been deleted.
  for (const portal of here(project).portals) {
    if (portal.sceneId === id) portal.sceneId = null
  }
  for (const character of here(project).characters) {
    if (character.battleSceneId === id) character.battleSceneId = null
    if (character.faceSceneId === id) character.faceSceneId = null
  }
  // A place that played it on arrival keeps the rest of what it writes.
  dropEnterEffects(project, (effect) => effect.kind === 'scene' && effect.sceneId === id)
  return project.scenes.length !== before
}

/** An independent copy, for undo and for saving. */
export function cloneProject(project: Project): Project {
  return {
    format: FORMAT,
    version: FORMAT_VERSION,
    name: project.name,
    language: project.language,
    transition: project.transition,
    // The card of an area is the one setting a rule keeps as an object: copied,
    // or undo would reach into the project it is undoing.
    rules: { ...project.rules, zoneCard: { ...project.rules.zoneCard } },
    style: { ...project.style },
    places: project.places.map((place) => clonePlace(place)),
    activePlaceId: project.activePlaceId,
    assets: project.assets.map((s) => ({ ...s, feet: { ...s.feet } })),
    assetGroups: project.assetGroups.map((group) => ({ ...group, items: [...group.items] })),
    pictures: project.pictures.map((picture) => ({ ...picture })),
    scenes: project.scenes.map((s) => ({ ...s, steps: s.steps.map(cloneStep) })),
    items: project.items.map((item) => ({ ...item, lines: [...item.lines] })),
    bag: { ...project.bag },
    coins: {
      enabled: project.coins.enabled,
      currencies: project.coins.currencies.map((currency) => ({ ...currency }))
    },
    combat: { ...project.combat },
    title: { ...project.title },
    time: { ...project.time },
    farm: { ...project.farm },
    journal: {
      ...project.journal,
      // The book is part of the project and undo must not reach into it: a page
      // carries its gate and its beats, and both are copied.
      pages: (project.journal.pages ?? []).map((page) => ({
        ...page,
        when: cloneCondition(page.when),
        lines: page.lines.map((line) => ({ ...line }))
      }))
    },
    menu: { ...project.menu },
    music: {
      enabled: project.music.enabled,
      defaultSongId: project.music.defaultSongId,
      songs: project.music.songs.map(cloneSong)
    },
    quests: project.quests.map((quest) => ({
      ...quest,
      offer: [...quest.offer],
      remind: [...quest.remind],
      done: [...quest.done],
      reward: quest.reward ? { ...quest.reward } : null
    })),
    flags: project.flags.map((flag) => ({ ...flag })),
    chains: project.chains.map((chain) => ({ ...chain })),
    conversations: project.conversations.map((talk) => ({
      ...talk,
      nodes: talk.nodes.map((node) => ({
        ...node,
        lines: [...node.lines],
        choices: node.choices.map((choice) => ({
          ...choice,
          when: cloneCondition(choice.when),
          effects: choice.effects.map((effect) => ({ ...effect }))
        }))
      }))
    }))
  }
}

/** One place, copied to the last cell and the last character. */
export function clonePlace(place: Place): Place {
  return {
    id: place.id,
    name: place.name,
    parentId: place.parentId,
    song: place.song,
    // La luce e il tempo si copiano solo se ci sono: una scena scritta prima che
    // esistessero non deve guadagnare due campi vuoti passando per una copia.
    ...(place.look === undefined ? {} : { look: place.look }),
    ...(place.weather === undefined ? {} : { weather: place.weather }),
    // The other grounds are copied only when there are some, and each one keeps
    // its own cells: a copy of a scene is a scene of its own, ruins included.
    ...(place.groundOverrides === undefined
      ? {}
      : {
          groundOverrides: place.groundOverrides.map((override) => ({
            when: cloneCondition(override.when),
            ground: [...override.ground]
          }))
        }),
    map: { cols: place.map.cols, rows: place.map.rows, ground: [...place.map.ground] },
    characters: place.characters.map((c) => cloneCharacter(c)),
    // What the place writes on arrival is a list of effects, and an effect
    // carries a value: copied one by one, or undo would reach into the place.
    onEnter: (place.onEnter ?? []).map((effect) => ({ ...effect })),
    zones: place.zones.map((zone) => ({ ...zone })),
    portals: place.portals.map((portal) => clonePortal(portal))
  }
}

/** An independent copy of one character: a card carries objects inside it. */
export function cloneCharacter(character: Character): Character {
  return {
    ...character,
    lines: [...character.lines],
    gives: character.gives ? { ...character.gives } : null,
    ride: character.ride ? { ...character.ride } : null,
    visibleIf: cloneCondition(character.visibleIf)
  }
}

/** An independent copy of one door. */
export function clonePortal(portal: Portal): Portal {
  // The lines and the gate are copied only when there are some: a world written
  // before shut doors existed has neither, and a copy that invented an empty
  // list would read as a different world to the comparison the editor makes on
  // every save.
  const copy: Portal = { ...portal }
  if (portal.lines) copy.lines = [...portal.lines]
  if (portal.condition) copy.condition = cloneCondition(portal.condition)
  return copy
}

/** An independent copy of a gate: a test carries a value, and values are shared. */
export function cloneCondition(condition: Condition): Condition {
  return { mode: condition.mode, tests: condition.tests.map((test) => ({ ...test })) }
}

export function cloneStep(step: SceneStep): SceneStep {
  switch (step.kind) {
    case 'say':
      return { kind: 'say', speaker: step.speaker, lines: [...step.lines] }
    case 'effect':
      // An effect carries a value, and values are shared: a copy of a step that
      // writes the story has to carry a copy of what it writes.
      return { kind: 'effect', effect: { ...step.effect } }
    case 'group':
      return { kind: 'group', name: step.name, steps: step.steps.map(cloneStep) }
    default:
      return { ...step }
  }
}

/** Every key in the same order, so two equal objects look identical. */
function canonical(value: unknown): string {
  if (value === null || typeof value !== 'object') return JSON.stringify(value) ?? 'null'
  if (Array.isArray(value)) return `[${value.map(canonical).join(',')}]`
  const entries = Object.keys(value as Record<string, unknown>)
    .sort()
    .map((key) => `${JSON.stringify(key)}:${canonical((value as Record<string, unknown>)[key])}`)
  return `{${entries.join(',')}}`
}

/** Are two projects the same? It keeps pointless undo steps out of the history. */
export function projectsEqual(a: Project, b: Project): boolean {
  if (a.name !== b.name) return false
  if (a.transition !== b.transition) return false
  if (canonical(a.rules) !== canonical(b.rules)) return false
  if (canonical(a.style) !== canonical(b.style)) return false
  // The places hold the ground, the people and the doors: one comparison, and a
  // stroke in the scene in hand is a step of history.
  if (a.activePlaceId !== b.activePlaceId) return false
  if (canonical(a.places) !== canonical(b.places)) return false
  return (
    canonical(a.assets) === canonical(b.assets) &&
    // A shelf the maker moved a thing into is a step of history like a brush
    // stroke: it is part of the project, and worth going back from.
    canonical(a.assetGroups) === canonical(b.assetGroups) &&
    canonical(a.pictures) === canonical(b.pictures) &&
    canonical(a.scenes) === canonical(b.scenes) &&
    // The music is a part of the project like the map is: a note added to a
    // song is a step of history, and a reason to write the file.
    canonical(a.music) === canonical(b.music) &&
    canonical(a.items) === canonical(b.items) &&
    canonical(a.bag) === canonical(b.bag) &&
    canonical(a.coins) === canonical(b.coins) &&
    canonical(a.combat) === canonical(b.combat) &&
    canonical(a.title) === canonical(b.title) &&
    canonical(a.quests) === canonical(b.quests) &&
    // The story is part of the project like the map is: an answer written in a
    // conversation is a step of history and a reason to write the file.
    canonical(a.flags) === canonical(b.flags) &&
    canonical(a.conversations) === canonical(b.conversations) &&
    canonical(a.chains) === canonical(b.chains) &&
    canonical(a.time) === canonical(b.time) &&
    canonical(a.journal) === canonical(b.journal) &&
    canonical(a.menu) === canonical(b.menu)
  )
}

// --------------------------------- Checks ------------------------------------
// The maker is meant to be elastic, but some combinations of settings simply
// fight each other. Instead of producing a game that cannot be finished, the
// editor says what is wrong, in one place, in plain words.

/**
 * The scene a fight is played in, built to fit the family of the chosen
 * mechanic. It is a starting point on purpose: an author edits it, it is not a
 * black box that fights for them.
 */
export function battleSceneSteps(project: Project, kind: CombatKind): SceneStep[] {
  const system = COMBAT_SYSTEMS[kind]
  if (!system.scene) return []
  const hero = findHero(project)
  const foe = here(project).characters.find((c) => c.kind !== 'hero') ?? null
  const steps: SceneStep[] = []

  if (system.family === 'turns') {
    // No black screen on the way in: a fight that opens on the dark and then says
    // hello is a fight with nothing behind the curtain.
    steps.push({ kind: 'shake', strength: 2, duration: 0.25 })
    if (foe) steps.push({ kind: 'appear', characterId: foe.id, effect: 'slide-left', duration: 0.4 })
    steps.push(
      { kind: 'say', speaker: '', lines: [t('A fight starts.')] },
      { kind: 'wait', duration: 0.4 },
      { kind: 'say', speaker: '', lines: [t('The fight is over.')] }
    )
    if (foe) steps.push({ kind: 'disappear', characterId: foe.id, effect: 'fade', duration: 0.4 })
  } else if (system.family === 'hybrid') {
    steps.push({ kind: 'shake', strength: 3, duration: 0.3 })
    if (foe) steps.push({ kind: 'appear', characterId: foe.id, effect: 'grow', duration: 0.3 })
    steps.push(
      { kind: 'say', speaker: '', lines: [t('Here it comes.')] },
      { kind: 'wait', duration: 0.4 },
      { kind: 'say', speaker: '', lines: [t('It is over.')] }
    )
    if (foe) steps.push({ kind: 'disappear', characterId: foe.id, effect: 'shrink', duration: 0.3 })
  } else {
    // No mechanic in the catalogue lands here today: a family that is fought in
    // a scene and is neither turn-based nor hybrid would. It gets a plain stage
    // to edit, which beats an empty scene.
    if (foe) steps.push({ kind: 'face', characterId: foe.id, direction: 'down' })
    steps.push({ kind: 'say', speaker: '', lines: [t('Ready?')] })
    if (hero) steps.push({ kind: 'face', characterId: hero.id, direction: 'down' })
  }
  return steps
}

/**
 * The steps a game opens with: the name of the game as a card, then a credit.
 * Two cards and nothing else, because an opening that takes a minute is a
 * minute spent before the game has started.
 */
export function openingSteps(project: Project): SceneStep[] {
  return [
    { kind: 'logo', text: project.name, duration: 1.6 },
    { kind: 'logo', text: t('Made with Lazy RPG Maker'), duration: 1.2 }
  ]
}

export type IssueKey =
  | 'portal-in-wall'
  | 'portal-same-cell'
  | 'portal-twice'
  | 'portal-orphan-gate'
  | 'edge-not-on-border'
  | 'portal-no-interior'
  | 'water-walk'
  | 'hearts-no-danger'
  | 'drown-back-to-start'
  | 'scene-unused'
  | 'combat-no-scene'
  | 'combat-none-with-battle-scene'
  | 'combat-without-hearts'
  | 'encounters-not-playable'
  | 'encounters-no-grass'
  | 'encounters-no-ground'
  | 'encounters-unknown-place'
  | 'encounters-unknown-fighter'
  | 'sight-not-playable'
  | 'sight-no-trainers'
  | 'battle-without-fighters'
  | 'battle-sprite-missing'
  | 'title-twice'
  | 'quest-no-lines'
  | 'quest-no-giver'
  | 'quest-no-target'
  | 'quest-no-item'
  | 'quest-same-giver'
  | 'quest-no-fight'
  | 'quest-nowhere'
  | 'quest-visit-anywhere'
  | 'quest-visit-nowhere'
  | 'quest-visit-outside'
  | 'quest-reward-gone'
  | 'picture-missing'
  | 'title-logo-missing'
  | 'ride-gives'
  | 'float-without-water'
  | 'flag-unread'
  | 'flag-unwritten'
  | 'flag-not-number'
  | 'flags-too-many'
  | 'node-unreachable'
  | 'two-in-a-cell'
  | 'door-covered'
  | 'hero-hidden'
  | 'ground-forbidden'
  | 'still-with-ride'
  | 'hero-never-moves'
  | 'hero-water-clash'
  | 'zone-twice'
  | 'zone-card-no-zones'
  | 'walk-outside'
  | 'chapter-twice'
  | 'chapter-no-place'
  | 'chapter-no-goal'
  | 'chapter-order'
  | 'vehicle-talks'
  | 'vehicle-sinks'
  | 'npc-ridden'
  | 'decoration-wrong-ground'
  | 'scenery-in-building'
  | 'farm-seed-empty'
  | 'farm-no-tools'
  | 'farm-no-bed'
  | 'calm-no-farm'
  | 'animal-no-feed'
  | 'feed-no-animal'
  | 'fighter-not-played'
  | 'open-without-fighters'

export interface Issue {
  level: 'error' | 'info'
  key: IssueKey
  values: Record<string, string | number>
  /**
   * Where it is, when the answer is a cell of the map: the checks window takes
   * the maker there instead of asking them to find it.
   */
  at?: { placeId: string; col: number; row: number }
}

/**
 * What is wrong with one errand: the ones that cannot be finished, and the ones
 * that talk over each other. One function, so that a quest written by hand, one
 * typed as a sentence and one imported from outside are held to the same rules.
 */
export function validateQuest(project: Project, quest: Quest): Issue[] {
  const issues: Issue[] = []
  const everybody = project.places.flatMap((place) => place.characters)

  // The people and things it names have to be here: a quest that arrived from
  // somewhere else can point at a stranger.
  if (!everybody.some((one) => one.id === quest.giverId)) {
    issues.push({ level: 'error', key: 'quest-no-giver', values: { name: quest.name } })
  }
  if (!quest.offer.length && !quest.done.length) {
    // The id comes with the name: a line of the checks that can be mended where
    // it stands has to name the errand without mistaking one for another.
    issues.push({
      level: 'info',
      key: 'quest-no-lines',
      values: { name: quest.name, id: quest.id }
    })
  }
  // What a person can offer is their first errand: a second one is speech the
  // player never hears. A quest that is not in the project yet — one being
  // previewed — stands against all of them.
  const index = project.quests.findIndex((one) => one.id === quest.id)
  const others = index < 0 ? project.quests : project.quests.slice(0, index)
  const first = others.find((one) => one.giverId === quest.giverId)
  if (first) {
    // Who gives it, by name: a line of the checks is read by a person, and an
    // id is a word only the file knows.
    const giver = everybody.find((one) => one.id === quest.giverId)
    issues.push({
      level: 'info',
      key: 'quest-same-giver',
      values: { name: giver ? nameOf(project, giver) : t('Somebody'), other: first.name }
    })
  }
  if (quest.kind === 'talk' || quest.kind === 'fight') {
    const target = everybody.find((one) => one.id === quest.targetId)
    if (!target) {
      issues.push({
        level: 'error',
        key: 'quest-no-target',
        values: { name: quest.name }
      })
    } else if (quest.kind === 'fight') {
      // A foe is met on its battle scene in the turn styles, and in the open in
      // the style with a blade, where the fight is the creature on the map.
      const openFight = project.combat.kind === 'action-items' && target.fighter === true
      if (!(target.battleSceneId || openFight)) {
        issues.push({
          level: 'info',
          key: 'quest-no-fight',
          values: { name: quest.name, target: nameOf(project, target) }
        })
      }
    }
  }
  if (quest.itemId && (quest.kind === 'fetch' || quest.kind === 'find')) {
    // Where could it come from? A container, a field, the starting bag, or a
    // reward. A seed counts: what it grows into is how the hero gets it.
    const item = project.items.find((one) => one.id === quest.itemId)
    const fromContainer = everybody.some((c) => c.gives?.itemId === quest.itemId)
    const fromField = project.items.some(
      (one) => one.job === 'seed' && one.plants === quest.itemId
    )
    const fromStart = (item?.start ?? 0) >= quest.count
    const fromReward = project.quests.some(
      (other) => other.id !== quest.id && other.reward?.itemId === quest.itemId
    )
    if (!item) {
      issues.push({
        level: 'error',
        key: 'quest-no-item',
        values: { name: quest.name }
      })
    } else if (!fromContainer && !fromField && !fromStart && !fromReward) {
      issues.push({
        level: 'info',
        key: 'quest-nowhere',
        values: { name: quest.name, item: item.name }
      })
    }
  }
  // A walk to a cell is a walk in a scene: without one, the same cell of another
  // map closes it, which is not what the sentence said.
  if (quest.kind === 'visit') {
    const place = quest.placeId
      ? project.places.find((one) => one.id === quest.placeId) ?? null
      : null
    if (!quest.placeId) {
      issues.push({ level: 'info', key: 'quest-visit-anywhere', values: { name: quest.name } })
    } else if (!place) {
      issues.push({ level: 'error', key: 'quest-visit-nowhere', values: { name: quest.name } })
    } else if (
      quest.col < 0 ||
      quest.row < 0 ||
      quest.col >= place.map.cols ||
      quest.row >= place.map.rows
    ) {
      issues.push({
        level: 'error',
        key: 'quest-visit-outside',
        values: { name: quest.name, scene: place.name }
      })
    }
  }
  // A reward that is no longer in the world is a hand that gives nothing, and the
  // game says so in silence. The check says it out loud.
  if (quest.reward) {
    const paid = quest.reward.itemId
      ? project.items.some((one) => one.id === quest.reward?.itemId)
      : quest.reward.currencyId
        ? project.coins.currencies.some((one) => one.id === quest.reward?.currencyId)
        : true
    if (!paid) {
      issues.push({ level: 'error', key: 'quest-reward-gone', values: { name: quest.name } })
    }
  }
  return issues
}

/**
 * A phrase as the eye reads it: lowercase, one space, no accents. Two names are
 * the same name when they read the same, and a place a maker typed in a line is
 * found however it was capitalised.
 */
export function loose(text: string): string {
  return text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim()
}

// ------------------------------ Chapters -------------------------------------
// A chapter is a chain with four more things said about it: the place it happens
// in, the sentence it asks, the people in it, and what has to be true for the
// one after it to open. They are all optional, so a file written before chapters
// existed opens as the threads it had, and nothing is invented for it.

/** What the map adds to a thread, read from the chain it is. */
export interface ChapterFacts {
  /** The id of the chain it is, when it is already in the world. */
  id?: string
  /** The name the map shows, and the title of the chapter. */
  name: string
  /** Where it happens, or null when it names no place. */
  placeId: string | null
  /** What it asks, in the maker's own words. */
  goal: string
  /** Who is in it: the people the sentence names, and nobody else. */
  cast: string[]
  /** What has to be true for the chapter after this one to open. */
  done: Condition
}

/**
 * The facts of a chapter, read from the chain it is. A thread written before
 * chapters existed has none of them, and reads as a thread still: name, colour,
 * and nothing said about where it happens or what it asks.
 */
export function chapterFacts(chain: Chain): ChapterFacts {
  return {
    id: chain.id,
    name: chain.name,
    placeId: chain.placeId ?? null,
    goal: chain.goal ?? '',
    cast: chain.cast ? [...chain.cast] : [],
    done: chain.done ?? { mode: 'all', tests: [] }
  }
}

/**
 * The line that writes this chapter, so a chapter in the list can be opened in
 * the field that made it and written again. What cannot be said in one line — a
 * goal that was never written — comes back missing, which is what the field is
 * there to be told.
 */
export function chapterLine(project: Project, chapter: ChapterFacts): string {
  const place = chapter.placeId ? project.places.find((one) => one.id === chapter.placeId) : null
  const head = place ? `${chapter.name} @ ${place.name}` : chapter.name
  return chapter.goal ? `${head}: ${chapter.goal}` : head
}

/** Where a chapter sits among the chapters of the world: the number a person reads. */
export function chapterNumber(project: Project, chapter: ChapterFacts): number {
  const at = chapter.id ? project.chains.findIndex((one) => one.id === chapter.id) : -1
  return (at >= 0 ? at : project.chains.length) + 1
}

/** The id a chapter that is being made will take. */
export function nextChapterId(project: Project): string {
  let n = project.chains.length + 1
  while (project.chains.some((one) => one.id === `k${n}`)) n += 1
  return `k${n}`
}

/** What a chapter ends on, when it ends on an errand. */
export function endsOn(questId: string): Condition {
  return { mode: 'all', tests: [{ kind: 'quest', questId, state: 'done' }] }
}

/**
 * Whether a chapter is worth reading, in the words of the checks window.
 *
 * This is the one place a chapter is judged: the line that writes one, the window
 * of the checks that runs over the whole world, and any file that one day brings
 * chapters from outside pass through here. Nothing is said about a thread that is
 * only a name and a colour — that is what a thread is, and it is not a mistake.
 */
export function validateChapter(project: Project, chapter: ChapterFacts): Issue[] {
  const issues: Issue[] = []
  // A name is how the line finds the chapter it edits: two of them is a chapter
  // nobody can point at.
  const twins = project.chains.filter(
    (one) => one.id !== chapter.id && loose(one.name) === loose(chapter.name)
  )
  if (twins.length) {
    issues.push({ level: 'error', key: 'chapter-twice', values: { name: chapter.name } })
  }
  if (chapter.goal && !chapter.placeId) {
    issues.push({ level: 'info', key: 'chapter-no-place', values: { name: chapter.name } })
  }
  if (!chapter.goal && chapter.placeId) {
    const place = project.places.find((one) => one.id === chapter.placeId)
    issues.push({
      level: 'info',
      key: 'chapter-no-goal',
      values: { name: chapter.name, place: place ? place.name : '' }
    })
  }
  // A chapter that ends on an errand of a chapter further on is a gate that opens
  // after the door it was meant to open.
  const index = chapterNumber(project, chapter) - 1
  for (const test of chapter.done.tests) {
    if (test.kind !== 'quest') continue
    const quest = project.quests.find((one) => one.id === test.questId)
    if (!quest || !quest.chainId) continue
    const where = project.chains.findIndex((one) => one.id === quest.chainId)
    if (where <= index) continue
    issues.push({
      level: 'info',
      key: 'chapter-order',
      values: { name: chapter.name, other: quest.name, later: where + 1 }
    })
  }
  return issues
}

/**
 * The grounds that are also scenery: a tree, a bed of flowers, a bush and a rock
 * appear twice in this project, once in the palette of grounds and once in the
 * palette of objects, and the drawing of each of them starts with a whole cell of
 * lawn so the thing does not float on nothing.
 */
const SCENERY_GROUNDS: number[] = [TILE_INDEX.tree, TILE_INDEX.flowers, TILE_INDEX.bush, TILE_INDEX.rock]

/** The grounds a building is made of: its wall and its roof, plastered or cut
 *  from rock. A window hangs on any of them, and a bush inside three of them is
 *  a hole in a building and not scenery of its own. */
const BUILDING_GROUNDS: number[] = [
  TILE_INDEX.wall,
  TILE_INDEX.roof,
  TILE_INDEX.wall2,
  TILE_INDEX.brownRock,
  TILE_INDEX.darkRock,
  TILE_INDEX.whiteRock,
  TILE_INDEX.cliffFace,
  TILE_INDEX.cliffBones,
  TILE_INDEX.cliffFossils
]

/**
 * True for the grounds a thing can hang on: the faces of a building. Wall 2 is
 * the one exception — plaster without a baseboard, an inside face — and nothing
 * has ever hung on it.
 */
function isBuildingFace(tile: number): boolean {
  return BUILDING_GROUNDS.includes(tile) && tile !== TILE_INDEX.wall2
}

/**
 * The ground a cell belongs to when it is a hole in a building, or null when it
 * is not one.
 *
 * A building is not stored anywhere: it is the wall and roof grounds a maker
 * painted, so the only way to know a cell is inside one is to look around it. A
 * cell of scenery with three of its four sides against a wall is inside; what it
 * took the place of is the ground most of those sides are made of. The answer is
 * the same on every read, so the repair the checks window offers and the sentence
 * it shows can never disagree.
 */
export function holeInBuilding(map: GameMap, col: number, row: number): number | null {
  if (!SCENERY_GROUNDS.includes(tileAt(map, col, row))) return null
  const sides = [
    tileAt(map, col, row - 1),
    tileAt(map, col, row + 1),
    tileAt(map, col - 1, row),
    tileAt(map, col + 1, row)
  ].filter((ground) => BUILDING_GROUNDS.includes(ground))
  if (sides.length < 3) return null
  // Read in the order of the palette, not in the order the sides came in, so a
  // hole between a wall and a roof gives one answer and not two.
  let best = sides[0]
  let bestCount = 0
  for (const ground of BUILDING_GROUNDS) {
    const count = sides.filter((one) => one === ground).length
    if (count > bestCount) {
      best = ground
      bestCount = count
    }
  }
  return best
}

/**
 * The repair a hole in a building can make by itself: the cell goes back to the
 * wall or the roof it stands in. One answer and nothing lost — a tree is still in
 * the palette of objects, and the cell that is left is the building the maker
 * was painting anyway.
 */
export function groundRepair(
  project: Project,
  issue: Issue
): { placeId: string; col: number; row: number; ground: number } | null {
  if (issue.key !== 'scenery-in-building' || !issue.at) return null
  const place = placeById(project, issue.at.placeId)
  if (!place) return null
  const ground = holeInBuilding(place.map, issue.at.col, issue.at.row)
  return ground === null ? null : { placeId: place.id, col: issue.at.col, row: issue.at.row, ground }
}

/**
 * The thing a gate asks about that the world does not have, named as the maker
 * named it — or null when everything it asks about is there.
 *
 * A gate that names a stranger is not a broken file: `pruneGates` takes it out
 * when the file is read. It is a mistake of this window, of a project being
 * edited right now, and the checks are where a maker hears about it before it
 * costs them an afternoon of playtesting that nothing ever happens in.
 */
function orphanOf(project: Project, test: Test): string | null {
  if (test.kind === 'flag') {
    return project.flags.some((one) => one.id === test.flagId) ? null : test.flagId
  }
  if (test.kind === 'quest') {
    return project.quests.some((one) => one.id === test.questId) ? null : test.questId
  }
  if (test.kind === 'item') {
    const item = project.items.find((one) => one.id === test.itemId)
    return item ? null : test.itemId
  }
  return null
}

export function checkProject(project: Project): Issue[] {
  const issues: Issue[] = []
  // The people of every scene, because a fight, an errand or a gate can name
  // somebody who lives in another one.
  const everybody = project.places.flatMap((place) => place.characters)
  // The one body the player moves, wherever it lives. Two questions below are
  // about it and nothing else.
  const hero = everybody.find((one) => one.kind === 'hero') ?? null

  // A door is checked in two scenes at once: the one it stands in and the one it
  // opens into, which is a different map as soon as the game has more than one.
  for (const place of project.places) {
    const seen = new Map<string, string>()
    for (const portal of place.portals) {
      // A way out is named by what it looks like, never by its id: "a door at
      // 4,7" is a thing on the map, "p7" is a word from the file.
      const like = t(PORTALS[portal.kind].name)
      const cell = `${portal.col},${portal.row}`
      if (seen.has(cell)) {
        issues.push({
          level: 'error',
          key: 'portal-twice',
          values: { first: seen.get(cell) ?? '', second: like, cell }
        })
      }
      seen.set(cell, like)

      // A door that waits for a flag, an errand or a thing the world does not
      // have is a door that never opens: the one mistake of a gate that no
      // playtest can show, because nothing at all happens. A shut door is left
      // alone — it never meant to open.
      if (portal.kind !== 'shut') {
        for (const test of portalGate(portal).tests) {
          const missing = orphanOf(project, test)
          if (!missing) continue
          issues.push({
            level: 'error',
            key: 'portal-orphan-gate',
            values: { kind: like, cell, name: missing },
            at: { placeId: place.id, col: portal.col, row: portal.row }
          })
        }
      }

      // A door that does not open has nowhere to arrive, so there is nothing to
      // check on the other side of it.
      if (portal.kind === 'shut') continue
      const arrival = placeById(project, portal.placeId)
      const target = tileAt(arrival.map, portal.toCol, portal.toRow)
      if (isSolidTile(target)) {
        issues.push({
          level: 'error',
          key: 'portal-in-wall',
          values: { kind: like, col: portal.toCol, row: portal.toRow }
        })
      }
      if (portal.placeId === null && portal.col === portal.toCol && portal.row === portal.toRow) {
        issues.push({ level: 'error', key: 'portal-same-cell', values: { kind: like } })
      }
      if (portal.kind === 'edge') {
        if (!onBoxBorder(mapBox(place.map), portal.col, portal.row)) {
          issues.push({ level: 'info', key: 'edge-not-on-border', values: { kind: like } })
        }
      }
      // A ship opens into a scene of its own: landed in the scene it stands in,
      // it is a door that happens to look like a ship, and the author should know.
      if (PORTALS[portal.kind]?.indoor && portal.placeId === null) {
        issues.push({ level: 'error', key: 'portal-no-interior', values: { kind: like } })
      }
    }
  }

  // A tree or a bush painted where a house stands leaves the lawn it grows on
  // showing through the wall: a hole in the building, and one a maker loses sight
  // of as soon as the window scrolls away from it.
  for (const place of project.places) {
    for (let row = 0; row < place.map.rows; row += 1) {
      for (let col = 0; col < place.map.cols; col += 1) {
        const ground = tileAt(place.map, col, row)
        if (!SCENERY_GROUNDS.includes(ground)) continue
        if (holeInBuilding(place.map, col, row) === null) continue
        issues.push({
          level: 'info',
          key: 'scenery-in-building',
          values: { name: t(TILES[ground]?.name ?? '') },
          at: { placeId: place.id, col, row }
        })
      }
    }
  }

  // Two areas over the same cells are two names for one place, and only the
  // first of them can ever come up. Areas that merely overlap are fine: the
  // smallest one wins, that is the point.
  for (const place of project.places) {
    for (let i = 0; i < place.zones.length; i += 1) {
      for (let j = i + 1; j < place.zones.length; j += 1) {
        const a = place.zones[i]
        const b = place.zones[j]
        if (a.col !== b.col || a.row !== b.row || a.cols !== b.cols || a.rows !== b.rows) {
          continue
        }
        issues.push({
          level: 'info',
          key: 'zone-twice',
          values: { first: a.name, second: b.name }
        })
      }
    }
  }
  if (project.rules.zoneCard.enabled && !project.places.some((place) => place.zones.length)) {
    issues.push({ level: 'info', key: 'zone-card-no-zones', values: {} })
  }

  // A neighbour whose area has drifted off it never takes a step: the picture
  // looks right, nothing happens, and nothing on screen says why.
  for (const place of project.places) {
    for (const who of place.characters) {
      if (!who.walkZoneId) continue
      const zone = place.zones.find((one) => one.id === who.walkZoneId)
      if (!zone) continue
      const col = Math.floor(who.x)
      const row = Math.floor(who.y)
      const inside =
        col >= zone.col && col < zone.col + zone.cols && row >= zone.row && row < zone.row + zone.rows
      if (inside) continue
      issues.push({
        level: 'info',
        key: 'walk-outside',
        values: { name: nameOf(project, who), zone: zone.name }
      })
    }
  }

  const hasWater = project.places.some((place) =>
    place.map.ground.some((value) => TILES[value]?.name === 'Water')
  )
  if (hasWater && project.rules.water === 'walk' && (hero?.moves ?? 'both') === 'both') {
    issues.push({ level: 'info', key: 'water-walk', values: {} })
  }
  if (
    project.rules.health === 'hearts' &&
    project.rules.water !== 'drown' &&
    COMBAT_SYSTEMS[project.combat.kind].family === 'none'
  ) {
    // Hearts only go down when there is something that can hurt the hero:
    // deep water, or a fight that can be lost.
    issues.push({ level: 'info', key: 'hearts-no-danger', values: {} })
  }
  if (project.rules.water === 'drown' && project.rules.respawn === 'start') {
    issues.push({ level: 'info', key: 'drown-back-to-start', values: {} })
  }

  const system = COMBAT_SYSTEMS[project.combat.kind]
  const battles = project.scenes.filter((scene) => scene.kind === 'battle')
  if (system.scene && !battles.length) {
    issues.push({ level: 'info', key: 'combat-no-scene', values: { name: system.name } })
  }
  if (project.combat.kind === 'none' && battles.length) {
    issues.push({
      level: 'info',
      key: 'combat-none-with-battle-scene',
      values: { name: battles[0].name }
    })
  }
  if (system.family !== 'none' && system.family !== 'calm' && project.rules.health === 'none') {
    // A fight that cannot hurt anybody is a scene, not a fight. The calm style
    // has no fight at all, so it says nothing about hearts.
    issues.push({ level: 'info', key: 'combat-without-hearts', values: { name: system.name } })
  }
  // Only a world that feeds its animals is asked about the food: with the switch
  // off a cow is scenery, and a bag of hay is a bag of hay.
  const animalsWork = farmOf(project).enabled && farmOf(project).animals
  const animals = animalsWork
    ? everybody.filter((who) => CHARACTERS[who.kind].animal === true)
    : []
  const feeds = project.items.filter((item) => item.job === 'feed')
  if (animals.length && !feeds.length) {
    // An animal with nothing to eat is a drawing of an animal.
    issues.push({ level: 'info', key: 'animal-no-feed', values: {} })
  }
  if (animalsWork && feeds.length && !animals.length) {
    issues.push({ level: 'info', key: 'feed-no-animal', values: { name: feeds[0].name } })
  }
  const fighters = project.places
    .flatMap((place) => place.characters)
    .filter((character) => character.fighter)
  if (fighters.length && project.combat.kind !== 'action-items') {
    // A mark that the chosen style does not use is a false promise.
    issues.push({ level: 'info', key: 'fighter-not-played', values: {} })
  }
  if (project.combat.kind === 'action-items' && !fighters.length) {
    // The open style with nobody to meet is a world with no fight at all.
    issues.push({ level: 'info', key: 'open-without-fighters', values: {} })
  }
  if (system.family === 'calm' && !project.farm.enabled) {
    // The calm style is played by the farm: without its rules there is no clock,
    // no stamina and no field, and the style is only a name.
    issues.push({ level: 'error', key: 'calm-no-farm', values: { name: system.name } })
  }
  const enc = project.combat.encounters
  const tables = enc.tables ?? []
  if ((enc.foes.length || tables.length) && project.combat.kind !== 'turn-types') {
    // Only the turn-based mechanic plays wild encounters today.
    issues.push({ level: 'info', key: 'encounters-not-playable', values: {} })
  }
  if (
    enc.chance > 0 &&
    enc.foes.length &&
    !project.places.some((place) => place.map.ground.includes(TILE_INDEX.tallGrass))
  ) {
    issues.push({ level: 'info', key: 'encounters-no-grass', values: {} })
  }
  // A table says what ground it rules, so the check walks each one: a table on
  // sand in a world with no beach is a table that can never fire. The same for
  // the beasts of the fight data: a slot naming a fighter nobody wrote is a
  // promise the fight cannot keep, and the game skips it.
  const knownFighters = resolveFightData(project.combat.gen1).fighters
  for (const table of tables) {
    if (!hasTerrain(project, table.terrain)) {
      issues.push({ level: 'info', key: 'encounters-no-ground', values: { ground: terrainName(table.terrain) } })
    }
    if (table.placeId && !project.places.some((place) => place.id === table.placeId)) {
      issues.push({ level: 'info', key: 'encounters-unknown-place', values: { name: table.placeId } })
    }
    const missing = table.slots.find((slot) => !knownFighters[slot.foe])
    if (missing) {
      issues.push({ level: 'info', key: 'encounters-unknown-fighter', values: { name: missing.foe } })
    }
  }
  const sight = project.combat.sight
  if (sight.on) {
    if (project.combat.kind !== 'turn-types') {
      issues.push({ level: 'info', key: 'sight-not-playable', values: {} })
    }
    const trainers = project.places
      .flatMap((place) => place.characters)
      .filter((character) => character.battleSceneId)
    if (!trainers.length) {
      issues.push({ level: 'info', key: 'sight-no-trainers', values: {} })
    }
  }
  for (const scene of battles) {
    const cast = new Set<string>()
    for (const step of flattenSteps(scene.steps)) {
      if ('characterId' in step && step.characterId) cast.add(step.characterId)
    }
    if (!cast.size) {
      issues.push({ level: 'info', key: 'battle-without-fighters', values: { name: scene.name } })
      continue
    }
    if (system.sprite === 'none') continue
    for (const id of cast) {
      const character = everybody.find((entry) => entry.id === id)
      if (character && !character.combatSheetId) {
        issues.push({
          level: 'info',
          key: 'battle-sprite-missing',
          values: { name: nameOf(project, character), scene: scene.name }
        })
      }
    }
  }

  // Two opening scenes: the second one can never be seen, and the author
  // probably made it by accident.
  const openings = project.scenes.filter((scene) => scene.kind === 'title')
  if (openings.length > 1) {
    issues.push({ level: 'error', key: 'title-twice', values: { name: openings[1].name } })
  }

  // Errands: the ones that cannot be finished, and the ones that talk over each
  // other, are worth knowing about before a player finds out.
  for (const quest of project.quests) issues.push(...validateQuest(project, quest))
  // A chapter is judged by the same function the line that writes one asks, so
  // what the map refuses to write is what the checks window would have said.
  for (const chain of project.chains) {
    issues.push(...validateChapter(project, chapterFacts(chain)))
  }

  const used = new Set(
    project.places.flatMap((place) => [
      ...place.portals.map((portal) => portal.sceneId),
      ...place.characters.flatMap((character) => [
        character.battleSceneId,
        character.faceSceneId
      ])
    ])
  )
  // A scene an arrival plays is used as much as one a door opens: a place that
  // writes the story on its doorstep is not a scene nobody can reach.
  forEachEnterEffect(project, (effect) => {
    if (effect.kind === 'scene') used.add(effect.sceneId)
  })
  for (const scene of project.scenes) {
    if (!used.has(scene.id)) {
      issues.push({ level: 'info', key: 'scene-unused', values: { name: scene.name } })
    }
  }

  // A picture card with no picture is a black screen with a wait in it, and a
  // title logo that points at nothing is a title with a hole in it.
  for (const scene of project.scenes) {
    for (const step of flattenSteps(scene.steps)) {
      if (step.kind !== 'picture') continue
      if (!findPicture(project, step.pictureId)) {
        issues.push({ level: 'error', key: 'picture-missing', values: { name: scene.name } })
      }
    }
  }
  if (project.title.logoPictureId && !findPicture(project, project.title.logoPictureId)) {
    issues.push({ level: 'error', key: 'title-logo-missing', values: {} })
  }

  // A thing you can climb on answers the action key before anything else, so
  // what it holds can never come out: one of the two has to go.
  for (const place of project.places) for (const character of place.characters) {
    if (!character.ride) continue
    if (character.gives) {
      issues.push({
        level: 'error',
        key: 'ride-gives',
        values: { name: nameOf(project, character) }
      })
    }
    // Something that floats is a promise about water: a world without a drop of
    // it has nothing to keep.
    if (character.ride.floats && !hasWater) {
      issues.push({
        level: 'info',
        key: 'float-without-water',
        values: { name: nameOf(project, character) }
      })
    }
  }

  // Where a thing may stand, against the ground it is actually standing on: a
  // fish in the meadow and a bollard in the river are promises the game cannot
  // keep, and the maker should hear it from the checks rather than from a player.
  for (const place of project.places) {
    for (const character of place.characters) {
      const wet = isWaterAt(project, character.x, character.y, place)
      if (character.moves === 'water' && !wet) {
        issues.push({
          level: 'info',
          key: 'ground-forbidden',
          values: { name: nameOf(project, character), where: 'land' },
          at: { placeId: place.id, col: character.x, row: character.y }
        })
      }
      if (character.moves === 'land' && wet) {
        issues.push({
          level: 'info',
          key: 'ground-forbidden',
          values: { name: nameOf(project, character), where: 'water' },
          at: { placeId: place.id, col: character.x, row: character.y }
        })
      }
      // A saddle on something nailed to the ground is a seat nobody can use.
      if (character.moves === 'still' && character.ride) {
        issues.push({
          level: 'error',
          key: 'still-with-ride',
          values: { name: nameOf(project, character) },
          at: { placeId: place.id, col: character.x, row: character.y }
        })
      }
      // The rules of the shelves: vehicles do not talk, only vehicles are
      // ridden, a vehicle that lives in the water has to float, and a
      // decoration stands where its terrain says.
      const category = KIND_CATEGORY[character.kind] ?? 'character'
      if (category === 'vehicle') {
        if (character.lines.length || character.conversationId) {
          issues.push({
            level: 'error',
            key: 'vehicle-talks',
            values: { name: nameOf(project, character) },
            at: { placeId: place.id, col: character.x, row: character.y }
          })
        }
        if (character.moves === 'water' && !character.ride?.floats) {
          issues.push({
            level: 'error',
            key: 'vehicle-sinks',
            values: { name: nameOf(project, character) },
            at: { placeId: place.id, col: character.x, row: character.y }
          })
        }
      }
      if (category !== 'vehicle' && character.ride) {
        issues.push({
          level: 'error',
          key: 'npc-ridden',
          values: { name: nameOf(project, character) },
          at: { placeId: place.id, col: character.x, row: character.y }
        })
      }
      if (category === 'decoration') {
        const need = terrainOf(character.kind)
        if (
          need !== 'any' &&
          canPlaceCharacter(project, character.kind, Math.floor(character.x), Math.floor(character.y), place) !==
            'ok'
        ) {
          issues.push({
            level: 'info',
            key: 'decoration-wrong-ground',
            values: { name: nameOf(project, character), where: need },
            at: { placeId: place.id, col: character.x, row: character.y }
          })
        }
      }
    }
  }

  // A hero who never moves, or whose rule and the world's rule cannot both be
  // satisfied, is a game that does not start.
  if (hero?.moves === 'still') {
    issues.push({ level: 'error', key: 'hero-never-moves', values: {} })
  }
  if (hero?.moves === 'water' && project.rules.water !== 'walk' && project.rules.water !== 'swim') {
    issues.push({ level: 'error', key: 'hero-water-clash', values: { mode: 'water' } })
  }
  if (
    hero?.moves === 'land' &&
    (project.rules.water === 'walk' ||
      project.rules.water === 'swim' ||
      project.rules.water === 'drown')
  ) {
    issues.push({ level: 'info', key: 'hero-water-clash', values: { mode: 'land' } })
  }

  // Where a thing stands, and whether it can be there at all: a prop on a cell
  // that is already taken, or one waiting for a condition the hero itself would
  // have to open.
  const occupied = new Map<string, Character>()
  for (const place of project.places) for (const character of place.characters) {
    const cell = `${place.id}:${character.x},${character.y}`
    const first = occupied.get(cell)
    if (first) {
      issues.push({
        level: 'error',
        key: 'two-in-a-cell',
        values: {
          cell: `${character.x},${character.y}`,
          first: nameOf(project, first),
          second: nameOf(project, character)
        },
        at: { placeId: place.id, col: character.x, row: character.y }
      })
    } else {
      occupied.set(cell, character)
    }
    // A door with something standing on its cell: a solid thing plugs it, and a
    // decoration on it is the first thing a player tries before the way out.
    const onDoor = place.portals.find(
      (portal) => portal.col === character.x && portal.row === character.y
    )
    if (onDoor && character.kind !== 'hero') {
      issues.push({
        level: CHARACTERS[character.kind].solid ? 'error' : 'info',
        key: 'door-covered',
        values: {
          name: nameOf(project, character),
          place: place.name,
          cell: `${character.x},${character.y}`
        },
        at: { placeId: place.id, col: character.x, row: character.y }
      })
    }
    // The hero is the camera as much as a character: they are drawn and moved
    // by the game itself, so a condition on them would only read as a bug.
    if (character.kind === 'hero' && character.visibleIf.tests.length) {
      issues.push({ level: 'info', key: 'hero-hidden', values: {} })
    }
  }

  // The story. A flag nobody reads is a switch that does nothing, a gate that
  // asks a number of something that is not a number can never open, and a node
  // nobody jumps to is a page of the script that no player will ever see.
  //
  // A gate is a gate wherever it is written: the appearance of a prop asks the
  // same question an answer, a door and a chapter ask, so the walk of the gates
  // is the one `forEachGate` makes and not a list written here a second time.
  const gates: Condition[] = []
  forEachGate(project, (gate) => gates.push(gate))

  // The list of flags has a ceiling, and a world past it is said out loud here.
  // Nothing was dropped on the way in — the reader keeps every flag a file has —
  // so this is not a loss report but a count: the workshop makes `MAX_FLAGS` of
  // them, and the maker chooses which ones the story can live without. A `break`
  // in the reader would have been cheaper and would have taken a flag away from
  // a door without telling anybody.
  if (project.flags.length > MAX_FLAGS) {
    issues.push({
      level: 'error',
      key: 'flags-too-many',
      values: {
        count: project.flags.length,
        max: MAX_FLAGS,
        over: project.flags.length - MAX_FLAGS
      }
    })
  }

  const readFlags = new Set<string>()
  const writtenFlags = new Set<string>()
  for (const gate of gates) {
    for (const test of gate.tests) {
      if (test.kind === 'flag') readFlags.add(test.flagId)
    }
  }
  for (const talk of project.conversations) {
    for (const node of talk.nodes) {
      for (const choice of node.choices) {
        for (const effect of choice.effects) {
          if (effect.kind === 'flag') writtenFlags.add(effect.flagId)
        }
      }
    }
  }
  // A scene writes the story too: a cutscene that sets a flag is the answer to
  // "who writes this?", and without this line every flag set by a scene would be
  // reported as a flag nobody writes.
  forEachSceneStep(project, (step) => {
    if (step.kind === 'effect' && step.effect.kind === 'flag') {
      writtenFlags.add(step.effect.flagId)
    }
  })
  // A place writes the story too, on the arrival that opens it: the mute scene
  // a door used to carry was the same flags, so a chapter that closes on an
  // arrival must be counted as written and not reported as a promise nobody
  // keeps. The walk is the one every check reads the arrivals through.
  forEachEnterEffect(project, (effect) => {
    if (effect.kind === 'flag') writtenFlags.add(effect.flagId)
  })
  for (const flag of project.flags) {
    if (!readFlags.has(flag.id)) {
      issues.push({ level: 'info', key: 'flag-unread', values: { name: flag.name } })
    }
    if (!writtenFlags.has(flag.id)) {
      issues.push({ level: 'info', key: 'flag-unwritten', values: { name: flag.name } })
    }
  }
  const said = new Set<string>()
  for (const gate of gates) {
    for (const test of gate.tests) {
      if (test.kind !== 'flag') continue
      const flag = project.flags.find((one) => one.id === test.flagId)
      if (!flag || flag.kind === 'number') continue
      if (test.op !== 'atLeast' && test.op !== 'atMost') continue
      if (said.has(flag.id)) continue
      said.add(flag.id)
      issues.push({ level: 'error', key: 'flag-not-number', values: { name: flag.name } })
    }
  }
  for (const talk of project.conversations) {
    // Every node but the first has to be reachable: a fork nobody takes is a
    // fork that was written for a scene that was cut.
    if (!talk.nodes.length) continue
    const reached = new Set<string>([talk.nodes[0].id])
    for (const node of talk.nodes) {
      if (node.next) reached.add(node.next)
      for (const choice of node.choices) if (choice.to) reached.add(choice.to)
    }
    const owner = here(project).characters.find((one) => one.id === talk.ownerId)
    const ownerName = owner ? nameOf(project, owner) : t('Somebody')
    for (const [index, node] of talk.nodes.entries()) {
      if (reached.has(node.id)) continue
      // Which line of the conversation, counted the way the editor counts it:
      // a node id would mean nothing to the person reading the checks.
      issues.push({
        level: 'info',
        key: 'node-unreachable',
        values: { name: ownerName, n: index + 1 }
      })
    }
  }

  // The farm, when it is on: a seed that grows into nothing, a bag with no tool
  // in it, and no bed to sleep in. Three things a player would find out by
  // standing in a field and pressing the action key.
  if (project.farm.enabled) {
    for (const item of project.items) {
      if (item.job !== 'seed') continue
      if (!item.plants || !project.items.some((one) => one.id === item.plants)) {
        issues.push({ level: 'error', key: 'farm-seed-empty', values: { name: item.name } })
      }
    }
    if (!project.items.some((item) => item.job !== 'none')) {
      issues.push({ level: 'info', key: 'farm-no-tools', values: {} })
    }
    if (!project.places.some((place) => place.characters.some((one) => one.kind === 'bed'))) {
      issues.push({ level: 'info', key: 'farm-no-bed', values: {} })
    }
  }

  return issues
}

/** The name a character is known by, for a message. */
/** What a character is called on screen: its sheet's name, or its kind's. */
export function nameOf(project: Project, character: Character): string {
  const own = character.name?.trim()
  if (own) return own
  const sheet = character.sheetId ? findSheet(project, character.sheetId) : null
  return sheet ? sheet.name : t(CHARACTERS[character.kind].name)
}

// ------------------------------ Forgiving loading ------------------------------
// A project file can come from an older version, from a half-written backup, or
// from someone editing it by hand. Nothing here throws: we keep what we can read
// and fill the rest with sensible values.

function objectOf(input: unknown): Record<string, unknown> | null {
  return input && typeof input === 'object' && !Array.isArray(input)
    ? (input as Record<string, unknown>)
    : null
}

function wholeNumber(value: unknown, fallback: number, min: number, max: number): number {
  const n = typeof value === 'number' ? Math.round(value) : Number.NaN
  if (!Number.isFinite(n)) return fallback
  return Math.min(max, Math.max(min, n))
}

function decimalNumber(value: unknown, fallback: number): number {
  const n = typeof value === 'number' ? value : Number.NaN
  if (!Number.isFinite(n)) return fallback
  return n
}

function isCharacterKind(value: unknown): value is CharacterKind {
  return typeof value === 'string' && value in CHARACTERS
}

function isDirection(value: unknown): value is Direction {
  return value === 'down' || value === 'left' || value === 'right' || value === 'up'
}

function isTransition(value: unknown): value is TransitionId {
  return typeof value === 'string' && (TRANSITIONS as string[]).includes(value)
}

function isPortalKind(value: unknown): value is PortalKind {
  return typeof value === 'string' && (PORTAL_KINDS as string[]).includes(value)
}

function isEffect(value: unknown): value is ActorEffect {
  return typeof value === 'string' && (ACTOR_EFFECTS as string[]).includes(value)
}

function isEmoteSign(value: unknown): value is EmoteSign {
  return typeof value === 'string' && (EMOTE_SIGNS as string[]).includes(value)
}

function normalizeMap(data: unknown): GameMap {
  const raw = (data ?? {}) as Partial<GameMap>
  const cols = wholeNumber(raw.cols, DEFAULT_COLS, MIN_SIDE, MAX_SIDE)
  const rows = wholeNumber(raw.rows, DEFAULT_ROWS, MIN_SIDE, MAX_SIDE)
  const map = createMap(cols, rows)
  const ground = Array.isArray(raw.ground) ? raw.ground : []
  const count = Math.min(ground.length, map.ground.length)
  for (let i = 0; i < count; i++) {
    map.ground[i] = wholeNumber(ground[i], GRASS, 0, TILES.length - 1)
  }
  return map
}

function normalizeLines(data: unknown): string[] {
  if (!Array.isArray(data)) return []
  return data
    .filter((line): line is string => typeof line === 'string')
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .slice(0, MAX_LINES)
}

/**
 * The line that says who a person is, for the album. A note written on three
 * lines keeps the first two, and a note as long as a paragraph is cut: the card
 * has two lines under the name and the box does not grow.
 */
function normalizeNote(data: unknown): string {
  if (typeof data !== 'string') return ''
  const lines = data
    .split('\n')
    .map((line) => line.trim())
    .filter((line) => line.length > 0)
    .slice(0, NOTE_LINES)
  return lines.join('\n').slice(0, MAX_NOTE_CHARS).trim()
}

/**
 * The lines the story unlocks later, each behind the gate that unlocks it.
 *
 * A note whose gate cannot be read is not a note: the tests it named are gone in
 * this world, and what would be left is a gate that is always open — a line
 * written to wait for chapter nine, said on the first morning. The rest are kept
 * in the order they were written, up to the eight a card can hold.
 */
function normalizeNotes(data: unknown, gateIds: GateIds): CharacterNote[] {
  if (!Array.isArray(data)) return []
  const notes: CharacterNote[] = []
  for (const entry of data) {
    const raw = (entry ?? {}) as { text?: unknown; when?: unknown }
    const text = typeof raw.text === 'string' ? raw.text.trim().replace(/\s+/g, ' ') : ''
    if (!text) continue
    const asked = raw.when as Partial<Condition> | null
    // A gate has to look like a gate. Nothing else opens a line of the album.
    if (!asked || typeof asked !== 'object' || !Array.isArray(asked.tests)) continue
    const when = normalizeCondition(asked, gateIds)
    if (asked.tests.length > 0 && when.tests.length === 0) continue
    notes.push({ text: text.slice(0, MAX_NOTE_CHARS), when })
    if (notes.length >= MAX_DOSSIER_NOTES) break
  }
  return notes
}

/** What a container gives: an item id, a currency id, or nothing at all. */
function normalizeGift(data: unknown): Gift | null {
  const raw = (data ?? null) as Partial<Gift> | null
  if (!raw || typeof raw !== 'object') return null
  const itemId = typeof raw.itemId === 'string' && raw.itemId ? raw.itemId : null
  const currencyId =
    typeof raw.currencyId === 'string' && raw.currencyId ? raw.currencyId : null
  // One or the other: a chest with a potion and a purse is a shop, not a chest.
  if (itemId && currencyId) return { itemId, currencyId: null, count: wholeNumber(raw.count, 1, 1, 99) }
  if (!itemId && !currencyId) return null
  return { itemId, currencyId, count: wholeNumber(raw.count, 1, 1, 99) }
}

/** What the hero climbs on, or null. Out of range speeds are pulled back. */
function normalizeRide(data: unknown): Ride | null {
  if (!data || typeof data !== 'object') return null
  const raw = data as Partial<Ride>
  const speed = decimalNumber(raw.speed, DEFAULT_RIDE.speed)
  return {
    speed: Math.min(4, Math.max(1, Math.round(speed * 2) / 2)),
    floats: raw.floats === true
  }
}

/**
 * The people one scene brings into the world, and what the scenes before it
 * already spent: a name is used once for the whole world, and the player is one
 * body however many scenes drew them.
 */
interface PeopleBorn {
  ids: Set<string>
  hero: Character | null
}

function normalizeCharacters(
  data: unknown,
  map: GameMap,
  sheetIds: Set<string>,
  pictureIds: Set<string>,
  sceneIds: Set<string>,
  gateIds: GateIds,
  zoneIds: Set<string>,
  born: PeopleBorn
): Character[] {
  if (!Array.isArray(data)) return []
  const characters: Character[] = []

  for (const entry of data) {
    const raw = (entry ?? {}) as Partial<Character>
    if (!isCharacterKind(raw.kind)) continue
    const kind: CharacterKind = raw.kind
    // One hero per world: a second drawing of the player is the same person, so
    // it goes. The look it carried is kept, because a scene that drew the player
    // is the scene that knows what the player looks like.
    if (kind === 'hero' && born.hero) {
      if (!born.hero.doll && raw.doll) born.hero.doll = normalizeDoll(raw.doll)
      continue
    }
    let id = typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : ''
    if (!id || born.ids.has(id)) {
      let n = characters.length + 1
      while (born.ids.has(`p${n}`)) n += 1
      id = `p${n}`
    }
    born.ids.add(id)
    const sheetId =
      typeof raw.sheetId === 'string' && sheetIds.has(raw.sheetId) ? raw.sheetId : null
    // The album of this card: the line that says who they are, the ones the
    // story unlocks later, and the face it draws. All three are optional, so a
    // world written before the album is a world with a plain card.
    const note = normalizeNote(raw.note)
    const who: Character = {
      id,
      // A name is only a name: read if it is there, dropped if it is not.
      ...(typeof raw.name === 'string' && raw.name.trim()
        ? { name: raw.name.trim().slice(0, 40) }
        : {}),
      ...(note ? { note } : {}),
      notes: normalizeNotes(raw.notes, gateIds),
      // A portrait is one of the pictures of this world, or it is the person
      // drawn big: a name that is no picture would leave the card empty.
      portraitPictureId:
        typeof raw.portraitPictureId === 'string' && pictureIds.has(raw.portraitPictureId)
          ? raw.portraitPictureId
          : null,
      ...(raw.inAlbum === false ? { inAlbum: false } : {}),
      ...(typeof raw.albumId === 'string' && raw.albumId.trim()
        ? { albumId: raw.albumId.trim().slice(0, 40) }
        : {}),
      kind,
      moves: (MOVES_RULES as string[]).includes(raw.moves as string)
        ? (raw.moves as MovesRule)
        : defaultMovesFor(kind),
      // The area it walks in belongs to this place, so an area that is not here
      // is not an area this one can walk in: the field goes, and it stands still.
      walkZoneId:
        typeof raw.walkZoneId === 'string' && zoneIds.has(raw.walkZoneId) ? raw.walkZoneId : null,
      x: wholeNumber(decimalNumber(raw.x, 0), 0, 0, map.cols - 1),
      y: wholeNumber(decimalNumber(raw.y, 0), 0, 0, map.rows - 1),
      lines: normalizeLines(raw.lines),
      conversationId: null,
      direction: isDirection(raw.direction) ? raw.direction : 'down',
      sheetId,
      gives: normalizeGift(raw.gives),
      regrow: wholeNumber(decimalNumber(raw.regrow, 0), 0, 0, MAX_REGROW),
      battleSceneId:
        typeof raw.battleSceneId === 'string' && sceneIds.has(raw.battleSceneId)
          ? raw.battleSceneId
          : null,
      faceSceneId:
        typeof raw.faceSceneId === 'string' && sceneIds.has(raw.faceSceneId)
          ? raw.faceSceneId
          : null,
      fighter: raw.fighter === true,
      combatSheetId:
        typeof raw.combatSheetId === 'string' && sheetIds.has(raw.combatSheetId)
          ? raw.combatSheetId
          : null,
      // Anything can be ridden if the maker says so, and the ones that are born
      // rideable keep it when the field is missing.
      ride: 'ride' in raw ? normalizeRide(raw.ride) : defaultRide(kind),
      // Who is there at all: empty means always, which is everybody written
      // before this field existed.
      visibleIf: normalizeCondition(raw.visibleIf, gateIds),
      // Only a person can wear a doll: a chest with a face would be a bug that
      // outlives whoever wrote it.
      doll: raw.doll && canWearDoll(kind) ? normalizeDoll(raw.doll) : null,
      // Kept as it was found, and read by nothing: the voice of a character is
      // a letter the files of old projects carry. A made-up letter is dropped.
      voice: DOLL_BODIES.includes(raw.voice as DollBody) ? (raw.voice as DollBody) : null
    }
    characters.push(who)
    if (kind === 'hero') born.hero = who
  }
  return characters
}

/** The value of a flag, cut to fit its kind. Nothing is ever left empty. */
function flagValue(kind: Flag['kind'], value: unknown): FlagValue {
  if (kind === 'number') return wholeNumber(value, 0, -999999, 999999)
  if (kind === 'text') return typeof value === 'string' ? value.trim().slice(0, 40) : ''
  return value === true || value === 1 || value === 'on' || value === 'yes'
}

/** A value as written in a test or an effect: small, plain, and never a surprise. */
function plainValue(value: unknown): FlagValue {
  if (typeof value === 'boolean') return value
  if (typeof value === 'number' && Number.isFinite(value)) return Math.round(value)
  if (typeof value === 'string') return value.trim().slice(0, 40)
  return false
}

/** The ids in a raw list, believed before the list itself is normalized. */
function rawIds(data: unknown): Set<string> {
  const ids = new Set<string>()
  if (!Array.isArray(data)) return ids
  for (const entry of data) {
    const id = (entry as { id?: unknown } | null)?.id
    if (typeof id === 'string' && id.trim()) ids.add(id.trim())
  }
  return ids
}

function normalizeChains(data: unknown, gateIds: GateIds): Chain[] {
  if (!Array.isArray(data)) return []
  const chains: Chain[] = []
  const seen = new Set<string>()
  for (const entry of data) {
    const raw = (entry ?? {}) as Partial<Chain>
    let id = typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : ''
    if (!id || seen.has(id)) {
      let n = chains.length + 1
      while (seen.has(`k${n}`)) n += 1
      id = `k${n}`
    }
    seen.add(id)
    const name =
      typeof raw.name === 'string' && raw.name.trim()
        ? raw.name.trim().slice(0, MAX_CHAIN_NAME)
        : id
    // A colour is always one of the palette: a typo becomes the next free one
    // instead of a line nobody can see on the map.
    const colour =
      typeof raw.colour === 'string' && (CHAIN_COLOURS as readonly string[]).includes(raw.colour)
        ? raw.colour
        : CHAIN_COLOURS[chains.length % CHAIN_COLOURS.length]
    // What the chapter asks, where it happens, who is in it and what ends it.
    // A file written before chapters existed has none of them, and reads as a
    // thread: nothing is invented on its behalf.
    const goal = typeof raw.goal === 'string' ? raw.goal.trim().slice(0, 120) : ''
    const placeId = typeof raw.placeId === 'string' && raw.placeId.trim() ? raw.placeId.trim() : null
    const cast = Array.isArray(raw.cast)
      ? raw.cast.filter((one): one is string => typeof one === 'string' && !!one.trim()).slice(0, 8)
      : []
    const done = normalizeCondition(raw.done, gateIds)
    chains.push({ id, name, colour, placeId, goal, cast, done })
    if (chains.length >= MAX_CHAINS) break
  }
  return chains
}

/** A chain named by an element, as long as that chain is really there. */
function chainOf(raw: unknown, chains: Chain[]): string | null {
  const id = typeof raw === 'string' ? raw : ''
  return chains.some((chain) => chain.id === id) ? id : null
}

function normalizeFlags(data: unknown, chains: Chain[]): Flag[] {
  if (!Array.isArray(data)) return []
  const flags: Flag[] = []
  const seen = new Set<string>()
  for (const entry of data) {
    const raw = (entry ?? {}) as Partial<Flag>
    let id = typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : ''
    if (!id || seen.has(id)) {
      let n = flags.length + 1
      while (seen.has(`f${n}`)) n += 1
      id = `f${n}`
    }
    seen.add(id)
    const kind: Flag['kind'] =
      raw.kind === 'number' ? 'number' : raw.kind === 'text' ? 'text' : 'on'
    const name =
      typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim().slice(0, 30) : id
    flags.push({
      id,
      name,
      kind,
      start: flagValue(kind, raw.start),
      chainId: chainOf(raw.chainId, chains)
    })
    // No `break` here, and it is on purpose: the ceiling of `MAX_FLAGS` belongs
    // to the button that makes a flag, not to the reader. A world read here keeps
    // every flag it was written with, and a world that has more than the workshop
    // makes is a problem the checks say out loud — never a flag that is missing
    // from a door and much later from the game.
  }
  return flags
}

/**
 * A flag that changes kind takes its old values with it: a counted flag holding
 * a word would answer "never" to every question, and no author wants that
 * surprise in the middle of a playtest.
 */
export function retuneFlag(project: Project, flagId: string): void {
  const flag = project.flags.find((one) => one.id === flagId)
  if (!flag) return
  // Truth in the new kind: three coins still mean "yes", an empty word never does.
  const retune = (value: FlagValue): FlagValue => {
    if (flag.kind === 'number') {
      if (typeof value === 'number') return Math.round(value)
      if (value === true) return 1
      return Number.parseInt(String(value).trim(), 10) || 0
    }
    if (flag.kind === 'text') {
      return typeof value === 'string' ? value.slice(0, 40) : String(value)
    }
    if (typeof value === 'boolean') return value
    if (typeof value === 'number') return value !== 0
    return value !== '' && value !== 'no' && value !== 'off'
  }
  flag.start = retune(flag.start)
  // Every question asked about it, wherever it is asked.
  forEachGate(project, (gate) => {
    for (const test of gate.tests) {
      if (test.kind === 'flag' && test.flagId === flagId) test.value = retune(test.value)
    }
  })
  forEveryChoice(project, (choice) => {
    for (const effect of choice.effects) {
      if (effect.kind === 'flag' && effect.flagId === flagId) {
        effect.value = retune(effect.value)
      }
    }
  })
}

/**
 * A test is a promise about something: this drops the ones that promise a flag,
 * an errand or a thing the file does not have. It runs after the whole world is
 * read, because a character can only be checked against lists that now exist.
 */
function pruneGates(project: Project): void {
  const flags = new Set(project.flags.map((one) => one.id))
  const quests = new Set(project.quests.map((one) => one.id))
  const items = new Set(project.items.map((one) => one.id))
  const keep = (test: Test): boolean => {
    if (test.kind === 'item') return items.has(test.itemId)
    if (test.kind === 'quest') return quests.has(test.questId)
    return flags.has(test.flagId)
  }
  // Wherever a gate is asked: every scene, every answer, every door and every
  // chapter. A file that named a flag in a scene nobody had open used to keep
  // the promise, and then the person it held back never appeared in the game.
  forEachGate(project, (gate) => {
    gate.tests = gate.tests.filter(keep)
  })
}

/**
 * What a step that writes the story writes, read from a file: the same shape an
 * answer writes, and null for a line that writes nothing at all.
 *
 * The ids are not checked here — the flags, the things and the errands are read
 * after the scenes are — so this keeps what it was given and `pruneStepEffects`
 * drops what the world does not have.
 */
function stepEffect(data: unknown): Effect | null {
  const raw = (data ?? {}) as Record<string, unknown>
  const id = (key: string): string => (typeof raw[key] === 'string' ? (raw[key] as string).trim().slice(0, 40) : '')
  switch (raw.kind) {
    case 'flag': {
      const op = raw.op === 'add' || raw.op === 'unset' ? raw.op : 'set'
      return { kind: 'flag', flagId: id('flagId'), op, value: plainValue(raw.value) }
    }
    case 'give':
      return { kind: 'give', itemId: id('itemId'), count: wholeNumber(raw.count, 1, 1, 999) }
    case 'take':
      return { kind: 'take', itemId: id('itemId'), count: wholeNumber(raw.count, 1, 1, 999) }
    case 'quest': {
      const step =
        raw.step === 'advance' || raw.step === 'finish' ? raw.step : 'offer'
      return { kind: 'quest', questId: id('questId'), step }
    }
    case 'scene':
      return { kind: 'scene', sceneId: id('sceneId') }
    case 'money':
      return {
        kind: 'money',
        currencyId: id('currencyId'),
        delta: wholeNumber(raw.delta, 0, -999999, 999999)
      }
    default:
      return null
  }
}

/**
 * Takes out every step that writes something the world does not have, groups and
 * all. A step that names a flag nobody wrote is a line of the script that does
 * nothing, and the same rule that drops a gate naming a stranger drops it.
 */
function pruneStepEffects(project: Project): void {
  const flags = new Set(project.flags.map((one) => one.id))
  const items = new Set(project.items.map((one) => one.id))
  const quests = new Set(project.quests.map((one) => one.id))
  const scenes = new Set(project.scenes.map((one) => one.id))
  const currencies = new Set(project.coins.currencies.map((one) => one.id))
  const keep = (effect: Effect): boolean => {
    if (effect.kind === 'flag') return flags.has(effect.flagId)
    if (effect.kind === 'quest') return quests.has(effect.questId)
    if (effect.kind === 'scene') return scenes.has(effect.sceneId)
    if (effect.kind === 'money') return project.coins.enabled && currencies.has(effect.currencyId)
    return items.has(effect.itemId)
  }
  for (const scene of project.scenes) pruneStepEffectList(scene.steps, keep)
  // A place writes the state of the world on arrival with the same list an
  // answer and a step use, so it is held to the same rule: what names something
  // the world does not have is dropped, rather than waiting in the file to do
  // nothing at the worst moment.
  for (const place of project.places) {
    place.onEnter = (place.onEnter ?? []).filter(keep)
  }
}

function pruneStepEffectList(steps: SceneStep[], keep: (effect: Effect) => boolean): void {
  for (let index = steps.length - 1; index >= 0; index -= 1) {
    const step = steps[index]
    if (step.kind === 'group') {
      pruneStepEffectList(step.steps, keep)
      continue
    }
    if (step.kind !== 'effect') continue
    if (keep(step.effect)) continue
    steps.splice(index, 1)
  }
}

/**
 * Takes out every step that makes somebody join or leave the party when the
 * world no longer has that body, groups and all.
 *
 * A party is made of people, and a step that names a stranger is a step the
 * game could only walk past in silence: it goes, the way a gate that names a
 * flag nobody wrote goes, and the rest of the scene is left alone.
 */
function prunePartySteps(project: Project): void {
  const people = new Set(project.places.flatMap((place) => place.characters.map((one) => one.id)))
  const prune = (steps: SceneStep[]): void => {
    for (let index = steps.length - 1; index >= 0; index--) {
      const step = steps[index]
      if (step.kind === 'group') {
        prune(step.steps)
        continue
      }
      if (step.kind !== 'join' && step.kind !== 'leave') continue
      if (people.has(step.characterId)) continue
      steps.splice(index, 1)
    }
  }
  for (const scene of project.scenes) prune(scene.steps)
}

function normalizeTest(data: unknown, ids: GateIds): Test | null {
  const raw = (data ?? {}) as Record<string, unknown>
  // A test written before errands could be asked about has no `kind`: it is a
  // flag, and every file written before this version keeps opening.
  if (raw.kind === 'quest') {
    const questId = typeof raw.questId === 'string' ? raw.questId : ''
    if (!ids.quests.has(questId)) return null
    const state: QuestState =
      raw.state === 'active' || raw.state === 'ready' || raw.state === 'done'
        ? raw.state
        : 'offered'
    return { kind: 'quest', questId, state }
  }
  if (raw.kind === 'item') {
    const itemId = typeof raw.itemId === 'string' ? raw.itemId : ''
    if (!ids.items.has(itemId)) return null
    return {
      kind: 'item',
      itemId,
      count: wholeNumber(raw.count, 1, 0, 9999),
      op: isFlagOp(raw.op) ? raw.op : 'atLeast'
    }
  }
  const flagId = typeof raw.flagId === 'string' ? raw.flagId : ''
  if (!ids.flags.has(flagId)) return null
  return { kind: 'flag', flagId, op: isFlagOp(raw.op) ? raw.op : 'is', value: plainValue(raw.value) }
}

/** The four questions a flag and a count are asked with, read from a file. */
function isFlagOp(value: unknown): value is FlagOp {
  return value === 'is' || value === 'not' || value === 'atLeast' || value === 'atMost'
}

/** A gate asks three things at most: past that it is a rule, not a condition. */
export const MAX_TESTS_PER_GATE = 3

/** An empty gate is an open gate: a condition with no test is always true. */
export function normalizeCondition(data: unknown, ids: GateIds): Condition {
  const raw = (data ?? {}) as Partial<Condition>
  const tests: Test[] = []
  if (Array.isArray(raw.tests)) {
    for (const entry of raw.tests) {
      const test = normalizeTest(entry, ids)
      if (test) tests.push(test)
      if (tests.length >= MAX_TESTS_PER_GATE) break
    }
  }
  return { mode: raw.mode === 'any' ? 'any' : 'all', tests }
}

/** The ids a gate can name: a flag, an errand or a thing. A chapter is a number. */
export interface GateIds {
  flags: Set<string>
  quests: Set<string>
  items: Set<string>
}

/** An effect that names something that is not there is dropped, not kept broken. */
function normalizeEffect(data: unknown, ids: EffectIds): Effect | null {
  const raw = (data ?? {}) as Partial<Effect> & Record<string, unknown>
  switch (raw.kind) {
    case 'flag': {
      const flagId = typeof raw.flagId === 'string' ? raw.flagId : ''
      if (!ids.flags.has(flagId)) return null
      const op = raw.op === 'add' || raw.op === 'unset' ? raw.op : 'set'
      return { kind: 'flag', flagId, op, value: plainValue(raw.value) }
    }
    case 'give':
    case 'take': {
      const itemId = typeof raw.itemId === 'string' ? raw.itemId : ''
      if (!ids.items.has(itemId)) return null
      const count = wholeNumber(raw.count, 1, 1, 999)
      return { kind: raw.kind, itemId, count }
    }
    case 'quest': {
      const questId = typeof raw.questId === 'string' ? raw.questId : ''
      if (!ids.quests.has(questId)) return null
      const step =
        raw.step === 'advance' ? 'advance' : raw.step === 'finish' ? 'finish' : 'offer'
      return { kind: 'quest', questId, step }
    }
    case 'scene': {
      const sceneId = typeof raw.sceneId === 'string' ? raw.sceneId : ''
      if (!ids.scenes.has(sceneId)) return null
      return { kind: 'scene', sceneId }
    }
    case 'money': {
      const currencyId = typeof raw.currencyId === 'string' ? raw.currencyId : ''
      if (!ids.currencies.has(currencyId)) return null
      return { kind: 'money', currencyId, delta: wholeNumber(raw.delta, 0, -999999, 999999) }
    }
    default:
      return null
  }
}

interface EffectIds {
  flags: Set<string>
  items: Set<string>
  quests: Set<string>
  scenes: Set<string>
  currencies: Set<string>
}

function normalizeChoice(data: unknown, ids: EffectIds, nodeIds: Set<string>): Choice | null {
  const raw = (data ?? {}) as Partial<Choice> & Record<string, unknown>
  const text = typeof raw.text === 'string' ? raw.text.trim().slice(0, 80) : ''
  if (!text) return null
  const effects: Effect[] = []
  if (Array.isArray(raw.effects)) {
    for (const entry of raw.effects) {
      const effect = normalizeEffect(entry, ids)
      if (effect) effects.push(effect)
      if (effects.length >= MAX_EFFECTS) break
    }
  }
  const to = typeof raw.to === 'string' && nodeIds.has(raw.to) ? raw.to : null
  return {
    id: typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim().slice(0, 12) : text.slice(0, 12),
    text,
    when: normalizeCondition(raw.when, ids),
    effects,
    to,
    once: raw.once === true
  }
}

function normalizeNode(
  data: unknown,
  ids: EffectIds,
  nodeIds: Set<string>,
  fallbackId: string
): DialogueNode | null {
  const raw = (data ?? {}) as Partial<DialogueNode> & Record<string, unknown>
  const lines = normalizeLines(raw.lines).slice(0, MAX_NODE_LINES)
  const choices: Choice[] = []
  if (Array.isArray(raw.choices)) {
    for (const entry of raw.choices) {
      const choice = normalizeChoice(entry, ids, nodeIds)
      if (choice) choices.push(choice)
      if (choices.length >= MAX_CHOICES) break
    }
  }
  if (!lines.length && !choices.length && typeof raw.next !== 'string') return null
  const id =
    typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim().slice(0, 12) : fallbackId
  return {
    id,
    lines,
    choices,
    next: typeof raw.next === 'string' && nodeIds.has(raw.next) ? raw.next : null
  }
}

/**
 * Reads the conversations and gives each one to its owner. A conversation with
 * no owner is dropped: a character that is not in the world cannot talk.
 */
function normalizeConversations(
  data: unknown,
  characters: Character[],
  chains: Chain[],
  ids: EffectIds
): Conversation[] {
  if (!Array.isArray(data)) return []
  const byId = new Map(characters.map((who) => [who.id, who]))
  const talks: Conversation[] = []
  const seen = new Set<string>()
  for (const entry of data) {
    const raw = (entry ?? {}) as Partial<Conversation> & Record<string, unknown>
    const ownerId = typeof raw.ownerId === 'string' ? raw.ownerId : ''
    const owner = byId.get(ownerId)
    if (!owner || owner.conversationId) continue
    let id = typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : ''
    if (!id || seen.has(id)) {
      let n = talks.length + 1
      while (seen.has(`t${n}`)) n += 1
      id = `t${n}`
    }
    // The node names have to be known before a link can be believed.
    const nodeIds = new Set<string>()
    const rawNodes = Array.isArray(raw.nodes) ? raw.nodes : []
    rawNodes.forEach((node, index) => {
      const one = (node ?? {}) as Partial<DialogueNode>
      const name = typeof one.id === 'string' && one.id.trim() ? one.id.trim().slice(0, 12) : `n${index + 1}`
      if (!nodeIds.has(name)) nodeIds.add(name)
      if (nodeIds.size >= MAX_NODES) return
    })
    const nodes: DialogueNode[] = []
    rawNodes.forEach((node, index) => {
      const read = normalizeNode(node, ids, nodeIds, `n${index + 1}`)
      if (read && !nodes.some((one) => one.id === read.id)) nodes.push(read)
    })
    if (!nodes.length) continue
    seen.add(id)
    owner.conversationId = id
    talks.push({ id, ownerId, nodes, chainId: chainOf(raw.chainId, chains) })
    if (talks.length >= MAX_CONVERSATIONS) break
  }
  return talks
}

function normalizeFeet(data: unknown, kind: SheetKind): Box {
  const fallback = kind === 'walker' ? { x: 5, y: 18, w: 6, h: 6 } : { x: 3, y: 12, w: 10, h: 12 }
  const raw = (data ?? {}) as Partial<Box>
  const w = wholeNumber(raw.w, fallback.w, 1, TILE_SIZE)
  const h = wholeNumber(raw.h, fallback.h, 1, CHARACTER_HEIGHT)
  return {
    x: wholeNumber(raw.x, fallback.x, 0, TILE_SIZE - w),
    y: wholeNumber(raw.y, fallback.y, 0, CHARACTER_HEIGHT - h),
    w,
    h
  }
}

function normalizeAssets(data: unknown): Sheet[] {
  if (!Array.isArray(data)) return []
  const sheets: Sheet[] = []
  const seen = new Set<string>()
  for (const entry of data) {
    const raw = (entry ?? {}) as Partial<Sheet>
    if (typeof raw.png !== 'string' || !raw.png.startsWith('data:image/png;base64,')) continue
    if (raw.kind !== 'walker' && raw.kind !== 'prop') continue
    let id = typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : ''
    if (!id || seen.has(id)) {
      let n = sheets.length + 1
      while (seen.has(`a${n}`)) n += 1
      id = `a${n}`
    }
    seen.add(id)
    const name = typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim() : id
    // A sheet can be large; a runaway file must not end up in every autosave.
    if (raw.png.length > 4_000_000) continue
    sheets.push({
      id,
      name: name.slice(0, 40),
      kind: raw.kind,
      png: raw.png,
      feet: normalizeFeet(raw.feet, raw.kind)
    })
    if (sheets.length >= MAX_ASSETS) break
  }
  return sheets
}

/**
 * Reads the shelves the maker built. A kind the program no longer has and a sheet
 * the project no longer carries are dropped: a shelf of things that are gone is a
 * row of holes, and the drawer is better off thinner than torn.
 */
function normalizeAssetGroups(data: unknown, sheets: Sheet[]): AssetGroup[] {
  if (!Array.isArray(data)) return []
  const sheetIds = new Set(sheets.map((sheet) => sheet.id))
  const groups: AssetGroup[] = []
  const used = new Set<string>()
  for (const entry of data) {
    const raw = (entry ?? {}) as Partial<AssetGroup>
    const name = typeof raw.name === 'string' ? raw.name.trim().slice(0, GROUP_NAME_MAX) : ''
    if (!name) continue
    let id = typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : ''
    if (!id || used.has(id)) id = nextFreeId(used, 'grp')
    used.add(id)
    const items: string[] = []
    for (const item of Array.isArray(raw.items) ? raw.items : []) {
      if (typeof item !== 'string' || items.includes(item)) continue
      const sheetId = sheetOfItem(item)
      const known = sheetId === null ? item in CHARACTERS : sheetIds.has(sheetId)
      if (!known) continue
      items.push(item)
    }
    groups.push({ id, name, items: items.slice(0, MAX_GROUP_ITEMS) })
    if (groups.length >= MAX_ASSET_GROUPS) break
  }
  return groups
}

/**
 * Reads the pictures, keeping the ones that are PNGs with a size. A broken entry
 * is dropped rather than repaired: a picture nobody can draw is not a picture.
 */
function normalizePictures(data: unknown): Picture[] {
  if (!Array.isArray(data)) return []
  const pictures: Picture[] = []
  const seen = new Set<string>()
  for (const entry of data) {
    const raw = (entry ?? {}) as Partial<Picture>
    if (typeof raw.png !== 'string' || !raw.png.startsWith('data:image/png;base64,')) continue
    const width = typeof raw.width === 'number' ? Math.round(raw.width) : 0
    const height = typeof raw.height === 'number' ? Math.round(raw.height) : 0
    if (width < 1 || height < 1 || width > 4096 || height > 4096) continue
    // A picture can be large; a runaway file must not end up in every autosave.
    if (raw.png.length > 6_000_000) continue
    let id = typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : ''
    if (!id || seen.has(id)) {
      let n = pictures.length + 1
      while (seen.has(`g${n}`)) n += 1
      id = `g${n}`
    }
    seen.add(id)
    const name = typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim() : id
    pictures.push({ id, name: name.slice(0, 40), png: raw.png, width, height })
    if (pictures.length >= MAX_PICTURES) break
  }
  return pictures
}

/** Looks a picture up by id, or null. */
export function findPicture(project: Project, id: string | null): Picture | null {
  if (!id) return null
  return project.pictures.find((picture) => picture.id === id) ?? null
}

/** The next free id for a picture: g1, g2, g3. */
export function nextPictureId(project: Project): string {
  let n = project.pictures.length + 1
  while (project.pictures.some((picture) => picture.id === `g${n}`)) n += 1
  return `g${n}`
}

function normalizeZones(data: unknown, map: GameMap): Zone[] {
  if (!Array.isArray(data)) return []
  const zones: Zone[] = []
  const seen = new Set<string>()
  for (const entry of data) {
    // An area with no corner is not an area: a zone of nothing would only be
    // noise in the list.
    if (typeof entry !== 'object' || entry === null) continue
    const raw = entry as Partial<Zone>
    if (typeof raw.col !== 'number' || typeof raw.row !== 'number') continue
    let id = typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : ''
    if (!id || seen.has(id)) {
      let n = zones.length + 1
      while (seen.has(`z${n}`)) n += 1
      id = `z${n}`
    }
    seen.add(id)
    const box = clampZone(
      {
        col: wholeNumber(raw.col, 0, 0, map.cols - 1),
        row: wholeNumber(raw.row, 0, 0, map.rows - 1),
        cols: wholeNumber(raw.cols, MIN_ZONE, MIN_ZONE, map.cols),
        rows: wholeNumber(raw.rows, MIN_ZONE, MIN_ZONE, map.rows)
      },
      map
    )
    const name = typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim() : id
    const ink = wholeNumber(raw.ink, 0, 0, ZONE_INKS.length - 1)
    zones.push({ id, name: name.slice(0, 40), ink, ...box })
    if (zones.length >= MAX_ZONES) break
  }
  return zones
}

/**
 * The other grounds of a place, read from a file.
 *
 * One without a condition is dropped, because an empty gate is always true and a
 * ground that always holds is not another ground: it is the map, said twice. A
 * ground that is short, long or full of words is fitted to the map cell by cell
 * — what it does not name stays as it was painted — so a place grown by ten
 * columns does not lose the chapter that changed it.
 */
function normalizeGroundOverrides(data: unknown, map: GameMap, gates: GateIds): GroundOverride[] {
  if (!Array.isArray(data)) return []
  const overrides: GroundOverride[] = []
  for (const entry of data) {
    if (typeof entry !== 'object' || entry === null) continue
    const raw = entry as Partial<GroundOverride>
    const when = normalizeCondition(raw.when, gates)
    if (!when.tests.length) continue
    const ground = groundOfFile(raw.ground, map)
    if (!ground) continue
    overrides.push({ when, ground })
  }
  return overrides
}

/** A ground of a file, laid over the painted one and cut to the map's shape. */
function groundOfFile(data: unknown, map: GameMap): number[] | null {
  if (!Array.isArray(data) || !data.length) return null
  const ground = [...map.ground]
  let painted = 0
  for (let index = 0; index < Math.min(data.length, ground.length); index += 1) {
    const value = data[index]
    if (typeof value !== 'number' || !Number.isFinite(value)) continue
    const tile = Math.round(value)
    // A number the palette does not have is no ground at all: the cell keeps
    // what was painted there, rather than becoming a hole in the world.
    if (!TILES[tile]) continue
    ground[index] = tile
    painted += 1
  }
  // A list of nothing but strangers is not a ground: it would read as the map
  // itself, which is a chapter that changes nothing pretending to be one.
  return painted ? ground : null
}

function normalizePortals(
  data: unknown,
  map: GameMap,
  sceneIds: Set<string>,
  gates: GateIds
): Portal[] {  if (!Array.isArray(data)) return []
  const portals: Portal[] = []
  const seen = new Set<string>()
  for (const entry of data) {
    const raw = (entry ?? {}) as Partial<Portal>
    if (!isPortalKind(raw.kind)) continue
    let id = typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : ''
    if (!id || seen.has(id)) {
      let n = portals.length + 1
      while (seen.has(`g${n}`)) n += 1
      id = `g${n}`
    }
    seen.add(id)
    // A door that waits for something: the same gate a prop appears on. It is
    // written only when it asks something, so a door that is always open stays
    // the four words it always was.
    const condition = normalizeCondition(raw.condition, gates)
    portals.push({
      id,
      kind: raw.kind,
      col: wholeNumber(raw.col, 0, 0, map.cols - 1),
      row: wholeNumber(raw.row, 0, 0, map.rows - 1),
      toCol: wholeNumber(raw.toCol, Math.floor(map.cols / 2), 0, MAX_SIDE - 1),
      toRow: wholeNumber(raw.toRow, Math.floor(map.rows / 2), 0, MAX_SIDE - 1),
      toDirection: isDirection(raw.toDirection) ? raw.toDirection : 'down',
      transition: isTransition(raw.transition) ? raw.transition : null,
      sceneId:
        typeof raw.sceneId === 'string' && sceneIds.has(raw.sceneId) ? raw.sceneId : null,
      // The place is checked once every place has an id: a door to nowhere is
      // read as a door that stays here.
      // Il nome della scena si taglia con la stessa misura con cui si tagliano i
      // nomi delle scene: una porta che nomina un posto lungo deve trovarlo.
      placeId: typeof raw.placeId === 'string' ? raw.placeId.trim().slice(0, MAX_PLACE_ID) : null,
      ...(condition.tests.length ? { condition } : {}),
      lines: normalizeLines(raw.lines)
    })
    if (portals.length >= MAX_PORTALS) break
  }
  return portals
}

function normalizeSteps(
  data: unknown,
  pictures: Set<string>,
  songs: Set<string>
): SceneStep[] {
  if (!Array.isArray(data)) return []
  const steps: SceneStep[] = []
  for (const entry of data) {
    const raw = (entry ?? {}) as Record<string, unknown>
    const kind = raw.kind
    if (typeof kind !== 'string' || !(STEP_KINDS as string[]).includes(kind)) continue
    const duration = Math.min(20, Math.max(0.1, decimalNumber(raw.duration, 0.6)))
    const characterId = typeof raw.characterId === 'string' ? raw.characterId : ''
    switch (kind as SceneStepKind) {
      case 'say': {
        const lines = normalizeLines(raw.lines)
        if (!lines.length) continue
        steps.push({
          kind: 'say',
          speaker: typeof raw.speaker === 'string' ? raw.speaker.slice(0, 40) : '',
          lines
        })
        break
      }
      case 'appear':
      case 'disappear':
        if (!characterId) continue
        steps.push({
          kind: kind as 'appear' | 'disappear',
          characterId,
          effect: isEffect(raw.effect) ? raw.effect : 'fade',
          duration
        })
        break
      case 'move':
        if (!characterId) continue
        steps.push({
          kind: 'move',
          characterId,
          col: wholeNumber(raw.col, 0, 0, MAX_SIDE - 1),
          row: wholeNumber(raw.row, 0, 0, MAX_SIDE - 1),
          duration
        })
        break
      case 'face':
        if (!characterId) continue
        steps.push({
          kind: 'face',
          characterId,
          direction: isDirection(raw.direction) ? raw.direction : 'down'
        })
        break
      case 'play-as':
        // A change of body that names nobody is nothing at all. Whether that
        // somebody is still in the world is asked once every place has its
        // people: see `prunePlayAs`, at the end of `normalizeProject`.
        if (!characterId) continue
        steps.push({ kind: 'play-as', characterId })
        break
      case 'fight':
        // A battle against nobody is no battle at all, and the script would wait
        // for it forever.
        if (!characterId) continue
        steps.push({ kind: 'fight', characterId })
        break
      case 'join':
      case 'leave':
        // A party is made of bodies. Whether that body is still in the world is
        // asked once every place has its people: see `prunePartySteps`, at the
        // end of `normalizeProject`.
        if (!characterId) continue
        steps.push({ kind: kind as 'join' | 'leave', characterId })
        break
      case 'emote':
        // A sign over nobody is nothing: the step goes, like the other ones that
        // name a character. An unknown sign is surprise, which is the plainest.
        if (!characterId) continue
        steps.push({
          kind: 'emote',
          characterId,
          sign: isEmoteSign(raw.sign) ? raw.sign : '!',
          duration
        })
        break
      case 'logo': {
        // A card with no words on it is not a card: drop it.
        const text = typeof raw.text === 'string' ? raw.text.trim().slice(0, 120) : ''
        if (!text) continue
        steps.push({ kind: 'logo', text, duration })
        break
      }
      case 'picture': {
        // A picture card that names no picture is a black screen: drop it.
        const pictureId = typeof raw.pictureId === 'string' ? raw.pictureId : ''
        if (!pictures.has(pictureId)) continue
        const fit =
          typeof raw.fit === 'string' && (PICTURE_FITS as string[]).includes(raw.fit)
            ? (raw.fit as PictureFit)
            : 'contain'
        steps.push({ kind: 'picture', pictureId, fit, duration })
        break
      }
      case 'wait':
        steps.push({ kind: 'wait', duration })
        break
      case 'fade':
        steps.push({
          kind: 'fade',
          colour: raw.colour === 'white' ? 'white' : 'black',
          alpha: Math.min(1, Math.max(0, decimalNumber(raw.alpha, 1))),
          duration
        })
        break
      case 'shake':
        steps.push({
          kind: 'shake',
          strength: Math.min(8, Math.max(1, wholeNumber(raw.strength, 3, 1, 8))),
          duration
        })
        break
      case 'look':
        steps.push({
          kind: 'look',
          col: wholeNumber(raw.col, 0, 0, MAX_SIDE - 1),
          row: wholeNumber(raw.row, 0, 0, MAX_SIDE - 1),
          duration
        })
        break
      case 'music':
        steps.push({
          kind: 'music',
          songId:
            typeof raw.songId === 'string' && songs.has(raw.songId) ? raw.songId : null
        })
        break
      case 'effect': {
        // One effect, in the shape an answer writes it. What it names is checked
        // once the whole world is read: see `pruneStepEffects`.
        const effect = stepEffect(raw.effect)
        if (effect) steps.push({ kind: 'effect', effect })
        break
      }
      case 'group': {
        // An empty group is kept: it is a folder the author is still filling.
        const name = typeof raw.name === 'string' ? raw.name.trim().slice(0, 40) : ''
        steps.push({
          kind: 'group',
          name,
          steps: normalizeSteps(raw.steps, pictures, songs)
        })
        break
      }
      default:
        break
    }
    if (steps.length >= MAX_STEPS) break
  }
  return steps
}

/**
 * Takes out every change of body that names somebody the world does not have,
 * groups and all. Nothing else of the scene is touched: a step that names a
 * stranger is not a reason to refuse a scene, and that person may be added
 * tomorrow.
 */
function prunePlayAs(steps: SceneStep[], people: Set<string>): void {
  for (let index = steps.length - 1; index >= 0; index--) {
    const step = steps[index]
    if (step.kind === 'group') {
      prunePlayAs(step.steps, people)
      continue
    }
    if (step.kind !== 'play-as') continue
    if (people.has(step.characterId)) continue
    steps.splice(index, 1)
  }
}

function normalizeScenes(
  data: unknown,
  pictures: Set<string>,
  songs: Set<string>,
  chains: Chain[]
): Scene[] {
  if (!Array.isArray(data)) return []
  const scenes: Scene[] = []
  const seen = new Set<string>()
  for (const entry of data) {
    const raw = (entry ?? {}) as Partial<Scene>
    let id = typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : ''
    if (!id || seen.has(id)) {
      let n = scenes.length + 1
      while (seen.has(`s${n}`)) n += 1
      id = `s${n}`
    }
    seen.add(id)
    const name = typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim() : id
    scenes.push({
      id,
      name: name.slice(0, 40),
      steps: normalizeSteps(raw.steps, pictures, songs),
      transition: isTransition(raw.transition) ? raw.transition : null,
      kind:
        raw.kind === 'battle' ? 'battle' : raw.kind === 'title' ? 'title' : 'story',
      song: typeof raw.song === 'string' && songs.has(raw.song) ? raw.song : null,
      chainId: chainOf(raw.chainId, chains)
    })
    if (scenes.length >= MAX_SCENES) break
  }
  return scenes
}

/**
 * Reads the errands, dropping the ones that point at something that is not
 * there any more: a quest nobody can finish is worse than no quest at all.
 */
function normalizeQuests(
  data: unknown,
  characters: Character[],
  items: Item[],
  coins: Coins,
  places: Place[],
  chains: Chain[]
): Quest[] {
  if (!Array.isArray(data)) return []
  const quests: Quest[] = []
  const seen = new Set<string>()
  const hasCharacter = (id: unknown): id is string =>
    typeof id === 'string' && characters.some((c) => c.id === id)

  for (const entry of data) {
    const raw = (entry ?? {}) as Partial<Quest>
    if (typeof raw.kind !== 'string' || !(QUEST_KIND_LIST as string[]).includes(raw.kind)) {
      continue
    }
    const kind = raw.kind as QuestKind
    const info = QUEST_KINDS[kind]
    if (!hasCharacter(raw.giverId)) continue

    let targetId = ''
    let itemId: string | null = null
    if (info.target === 'character') {
      if (!hasCharacter(raw.targetId) || raw.targetId === raw.giverId) continue
      targetId = raw.targetId
    } else if (info.target === 'item') {
      const found = typeof raw.itemId === 'string' ? items.find((i) => i.id === raw.itemId) : null
      if (!found) continue
      itemId = found.id
    }
    if (info.target === 'cell' && (typeof raw.col !== 'number' || typeof raw.row !== 'number')) {
      continue
    }
    // The scene a walk happens in. A file that does not name one keeps the cell
    // as it is and the errand stays open to any map, which the checks say.
    const place =
      typeof raw.placeId === 'string'
        ? places.find((one) => one.id === raw.placeId) ?? null
        : null

    let id = typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : ''
    if (!id || seen.has(id)) {
      let n = quests.length + 1
      while (seen.has(`q${n}`)) n += 1
      id = `q${n}`
    }
    seen.add(id)

    const rewardRaw = (raw.reward ?? null) as Partial<QuestReward> | null
    let reward: QuestReward | null = null
    if (rewardRaw) {
      const rewardItem =
        typeof rewardRaw.itemId === 'string' ? items.find((i) => i.id === rewardRaw.itemId) : null
      const rewardCoin =
        typeof rewardRaw.currencyId === 'string'
          ? coins.currencies.find((c) => c.id === rewardRaw.currencyId)
          : null
      if (rewardItem || rewardCoin) {
        reward = {
          itemId: rewardItem ? rewardItem.id : null,
          currencyId: rewardCoin ? rewardCoin.id : null,
          count: wholeNumber(rewardRaw.count, 1, 1, 99)
        }
      }
    }

    quests.push({
      id,
      name:
        typeof raw.name === 'string' && raw.name.trim()
          ? raw.name.trim().slice(0, 40)
          : id,
      kind,
      giverId: raw.giverId,
      targetId,
      itemId,
      count: wholeNumber(raw.count, 1, 1, 99),
      placeId: place ? place.id : null,
      col: wholeNumber(raw.col, 0, 0, (place ? place.map.cols : MAX_SIDE) - 1),
      row: wholeNumber(raw.row, 0, 0, (place ? place.map.rows : MAX_SIDE) - 1),
      offer: normalizeLines(raw.offer),
      remind: normalizeLines(raw.remind),
      done: normalizeLines(raw.done),
      reward,
      chainId: chainOf(raw.chainId, chains)
    })
    if (quests.length >= MAX_QUESTS) break
  }
  return quests
}

function normalizeTime(data: unknown): TimeConfig {
  const raw = (data ?? {}) as Partial<TimeConfig>
  return {
    mode:
      typeof raw.mode === 'string' && (TIME_MODES as string[]).includes(raw.mode)
        ? (raw.mode as TimeMode)
        : DEFAULT_TIME.mode,
    startHour: wholeNumber(raw.startHour, DEFAULT_TIME.startHour, 0, 23),
    daySeconds: wholeNumber(raw.daySeconds, DEFAULT_TIME.daySeconds, 30, 3600),
    tint: raw.tint !== false
  }
}

function normalizeFarm(data: unknown): FarmConfig {
  const raw = (data ?? {}) as Partial<FarmConfig>
  return {
    enabled: raw.enabled === true,
    seasonDays: wholeNumber(raw.seasonDays, DEFAULT_FARM.seasonDays, MIN_SEASON_DAYS, MAX_SEASON_DAYS),
    startSeason:
      typeof raw.startSeason === 'string' && (SEASONS as string[]).includes(raw.startSeason)
        ? (raw.startSeason as Season)
        : DEFAULT_FARM.startSeason,
    water: raw.water !== false,
    seasons: raw.seasons !== false,
    bed: raw.bed !== false,
    midnight: raw.midnight !== false,
    animals: raw.animals !== false,
    friends: raw.friends !== false,
    energy: wholeNumber(raw.energy, DEFAULT_FARM.energy, 0, MAX_ENERGY),
    hoeCost: wholeNumber(raw.hoeCost, DEFAULT_FARM.hoeCost, 0, 10),
    waterCost: wholeNumber(raw.waterCost, DEFAULT_FARM.waterCost, 0, 10),
    harvestCost: wholeNumber(raw.harvestCost, DEFAULT_FARM.harvestCost, 0, 10)
  }
}

function normalizeJournal(data: unknown, ids: GateIds): JournalConfig {
  const raw = (data ?? {}) as Partial<JournalConfig>
  return {
    enabled: raw.enabled === true,
    // The badge is a permission and not a consequence: a journal turned on in a
    // world that never asked for the star has none, which is what every project
    // written before the field existed means.
    badge: raw.badge === true,
    pages: normalizeJournalPages(raw.pages, ids)
  }
}

/**
 * The pages of the journal, read from a file.
 *
 * A page without a title is nobody's page and one without a line says nothing,
 * so both go. The gate is the same `Condition` every other gate is, which means
 * a test that names something the world does not have is dropped here like a
 * test of a door. The beats are a `say` step without the scene around it: who
 * speaks, and what they say.
 */
function normalizeJournalPages(data: unknown, ids: GateIds): JournalPage[] {
  if (!Array.isArray(data)) return []
  const pages: JournalPage[] = []
  const seen = new Set<string>()
  for (const entry of data) {
    if (typeof entry !== 'object' || entry === null) continue
    const raw = entry as Partial<JournalPage>
    const title = typeof raw.title === 'string' ? raw.title.trim().slice(0, 60) : ''
    if (!title) continue
    let id = typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim().slice(0, 40) : ''
    if (!id || seen.has(id)) id = nextFreeId(seen, 'd')
    seen.add(id)
    const lines: { who: string; text: string }[] = []
    if (Array.isArray(raw.lines)) {
      for (const one of raw.lines) {
        if (typeof one !== 'object' || one === null) continue
        const line = one as { who?: unknown; text?: unknown }
        const text =
          typeof line.text === 'string' ? line.text.trim().slice(0, MAX_PAGE_TEXT) : ''
        if (!text) continue
        lines.push({
          who: typeof line.who === 'string' ? line.who.trim().slice(0, 40) : '',
          text
        })
        if (lines.length >= MAX_PAGE_LINES) break
      }
    }
    if (!lines.length) continue
    pages.push({ id, title, when: normalizeCondition(raw.when, ids), lines })
    if (pages.length >= MAX_JOURNAL_PAGES) break
  }
  return pages
}

function normalizeMenu(data: unknown): MenuConfig {
  const raw = (data ?? {}) as Partial<MenuConfig>
  return {
    style:
      typeof raw.style === 'string' && (MENU_STYLES as string[]).includes(raw.style)
        ? (raw.style as MenuStyle)
        : DEFAULT_MENU.style
  }
}

function normalizeTitle(data: unknown, scenes: Scene[], pictures: Set<string>): TitleConfig {
  const raw = (data ?? {}) as Partial<TitleConfig>
  const wanted = typeof raw.introSceneId === 'string' ? raw.introSceneId : null
  // An introduction is a story scene: a fight is not how a game begins.
  const intro = wanted ? scenes.find((scene) => scene.id === wanted && scene.kind === 'story') : null
  const logo = typeof raw.logoPictureId === 'string' ? raw.logoPictureId : null
  return {
    menu: raw.menu === true,
    introSceneId: intro ? intro.id : null,
    // A logo that points at a picture that is gone is no logo: the name returns.
    logoPictureId: logo && pictures.has(logo) ? logo : null
  }
}

function normalizeRules(data: unknown): Rules {
  const raw = (data ?? {}) as Partial<Rules>
  const water =
    typeof raw.water === 'string' && (WATER_RULES as string[]).includes(raw.water)
      ? (raw.water as WaterRule)
      : DEFAULT_RULES.water
  return {
    water,
    health: raw.health === 'hearts' ? 'hearts' : 'none',
    hearts: wholeNumber(raw.hearts, DEFAULT_RULES.hearts, 1, 9),
    respawn: raw.respawn === 'safe' ? 'safe' : 'start',
    // The voice of the game is kept as the file wrote it, and read by nothing.
    voice: raw.voice === 'on' ? 'on' : 'off',
    playerDoll: raw.playerDoll === 'on' ? 'on' : 'off',
    finish: (FINISHES as string[]).includes(raw.finish as string)
      ? (raw.finish as FinishId)
      : 'none',
    zoneCard: {
      enabled: (raw.zoneCard as Partial<ZoneCardRule> | undefined)?.enabled === true,
      seconds: wholeNumber(
        (raw.zoneCard as Partial<ZoneCardRule> | undefined)?.seconds,
        DEFAULT_RULES.zoneCard.seconds,
        ZONE_CARD_SECONDS.min,
        ZONE_CARD_SECONDS.max
      )
    }
  }
}

/**
 * The style of a project, with one exception that is not a rule: a world written
 * before 0.44 keeps the old face in its file, because the default of that day was
 * Mono. Opening it is the only chance to align it, and the field in Rules → Text
 * puts the old face back in one click. A project of this version is never
 * touched: whoever chose Mono here meant it.
 */
function liftedStyle(data: unknown, version: unknown): Style {
  const style = normalizeStyle(data)
  const written = typeof version === 'number' ? version : FORMAT_VERSION
  if (written < FORMAT_VERSION && style.font === 'mono') style.font = DEFAULT_STYLE.font
  return style
}

function normalizeStyle(data: unknown): Style {
  const raw = (data ?? {}) as Partial<Style>
  return {
    box:
      typeof raw.box === 'string' && (BOX_STYLES as string[]).includes(raw.box)
        ? (raw.box as BoxStyle)
        : DEFAULT_STYLE.box,
    font:
      typeof raw.font === 'string' && (FONT_STYLES as string[]).includes(raw.font)
        ? (raw.font as FontStyle)
        : DEFAULT_STYLE.font,
    text:
      typeof raw.text === 'string' && (TEXT_TONES as string[]).includes(raw.text)
        ? (raw.text as TextTone)
        : DEFAULT_STYLE.text,
    size:
      typeof raw.size === 'string' && (TEXT_SIZES as string[]).includes(raw.size)
        ? (raw.size as TextSize)
        : DEFAULT_STYLE.size
  }
}

function isItemIcon(value: unknown): value is ItemIcon {
  return typeof value === 'string' && (ITEM_ICONS as readonly string[]).includes(value)
}

function normalizeItems(data: unknown): Item[] {
  if (!Array.isArray(data)) return []
  const items: Item[] = []
  const seen = new Set<string>()
  for (const entry of data) {
    const raw = (entry ?? {}) as Partial<Item>
    let id = typeof raw.id === 'string' && raw.id.trim() ? raw.id.trim() : ''
    if (!id || seen.has(id)) {
      let n = items.length + 1
      while (seen.has(`i${n}`)) n += 1
      id = `i${n}`
    }
    seen.add(id)
    const name =
      typeof raw.name === 'string' && raw.name.trim() ? raw.name.trim().slice(0, 40) : id
    items.push({
      id,
      name,
      icon: isItemIcon(raw.icon) ? raw.icon : 'gem',
      pocket: raw.pocket === 'quest' ? 'quest' : 'bag',
      effect:
        raw.effect === 'message' || raw.effect === 'heal'
          ? (raw.effect as UseEffect)
          : 'nothing',
      lines: normalizeLines(raw.lines),
      start: wholeNumber(raw.start, 0, 0, 99),
      job: (ITEM_JOBS as string[]).includes(raw.job as string) ? (raw.job as ItemJob) : 'none',
      plants: typeof raw.plants === 'string' && raw.plants ? raw.plants : null,
      days: wholeNumber(raw.days, 1, 1, MAX_SEASON_DAYS),
      price: wholeNumber(raw.price, 0, 0, 9999)
    })
    if (items.length >= MAX_ITEMS) break
  }
  return items
}

function normalizeBag(data: unknown): BagConfig {
  const raw = (data ?? {}) as Partial<BagConfig>
  const style =
    typeof raw.style === 'string' && (INVENTORY_STYLES as string[]).includes(raw.style)
      ? (raw.style as InventoryStyle)
      : DEFAULT_BAG.style
  return {
    style,
    capacity: wholeNumber(raw.capacity, DEFAULT_BAG.capacity, MIN_CAPACITY, MAX_CAPACITY)
  }
}

function normalizeCombat(data: unknown): CombatConfig {
  const raw = (data ?? {}) as Partial<CombatConfig>
  let kind: CombatKind = DEFAULT_COMBAT.kind
  if (typeof raw.kind === 'string') {
    if (raw.kind in COMBAT_SYSTEMS) kind = raw.kind as CombatKind
    else kind = RETIRED_COMBAT[raw.kind] ?? DEFAULT_COMBAT.kind
  }
  const enc = (raw as { encounters?: Partial<EncounterRule> }).encounters ?? {}
  const chance = wholeNumber(enc.chance, 0, 0, 100)
  const foes: CharacterKind[] = []
  if (Array.isArray(enc.foes)) {
    for (const foe of enc.foes) {
      if (typeof foe === 'string' && (FOE_KINDS as string[]).includes(foe) && !foes.includes(foe as CharacterKind)) {
        foes.push(foe as CharacterKind)
      }
    }
  }
  const sight = (raw as { sight?: Partial<SightRule> }).sight ?? {}
  const combat: CombatConfig = {
    kind,
    encounters: { chance, foes },
    sight: {
      on: sight.on === true,
      tiles: wholeNumber(sight.tiles, DEFAULT_COMBAT.sight.tiles, 1, 10),
      fullCircle: sight.fullCircle === true,
      wallsBlock: sight.wallsBlock !== false
    }
  }
  // The weighted tables ride beside the flat rule, and are only written down
  // when the file had some: a world written before them keeps exactly the two
  // fields it had, so nothing about it moves.
  const tables = normalizeEncounterTables(enc.tables)
  if (tables.length) combat.encounters.tables = tables
  // The Gen-1 battle data rides in the same document, validated piece by piece.
  const gen1 = normalizeGen1Config((raw as { gen1?: unknown }).gen1)
  if (gen1) combat.gen1 = gen1
  return combat
}

/**
 * Reads the encounter tables of a project, dropping what cannot be played: a
 * ground nobody wrote, a bestiary slot with no fighter, a band upside down. The
 * weights are made to add up to 256 in integers, which is what the walk of a
 * random byte expects; a table left with no slots is dropped, because it can
 * only lie — it would claim a ground with no beast in it.
 */
function normalizeEncounterTables(input: unknown): EncounterTable[] {
  if (!Array.isArray(input)) return []
  const tables: EncounterTable[] = []
  const seen = new Set<string>()
  for (const value of input) {
    const one = objectOf(value)
    if (!one) continue
    const terrain =
      typeof one.terrain === 'string' && (ENCOUNTER_TERRAINS as string[]).includes(one.terrain)
        ? (one.terrain as EncounterTerrain)
        : null
    if (!terrain) continue
    const placeId =
      typeof one.placeId === 'string' && one.placeId.trim()
        ? one.placeId.trim().slice(0, 64)
        : null
    // One table per place and ground: the first written is the one played.
    const key = `${placeId ?? '*'}:${terrain}`
    if (seen.has(key)) continue
    const slots: EncounterSlot[] = []
    if (Array.isArray(one.slots)) {
      for (const entry of one.slots) {
        const slot = objectOf(entry)
        if (!slot || typeof slot.foe !== 'string' || !slot.foe.trim()) continue
        // A band written upside down is the same band: the low end is the low end.
        const low = wholeNumber(slot.minLevel, 2, 1, 100)
        const high = wholeNumber(slot.maxLevel, low, 1, 100)
        const minLevel = Math.min(low, high)
        const maxLevel = Math.max(low, high)
        const weight = wholeNumber(slot.weight, 0, 0, 256)
        if (weight <= 0) continue
        const beast: EncounterSlot = { foe: slot.foe.trim().slice(0, 40), minLevel, maxLevel, weight }
        // The kind is the body the battle draws, and every kind of the palette is
        // a body: a table that names a tree or a raviolo keeps it, and is drawn as
        // the tree or the raviolo. FOE_KINDS is what the flat rule offers a maker,
        // not what a table is allowed to draw.
        if (isCharacterKind(slot.kind)) beast.kind = slot.kind
        slots.push(beast)
        if (slots.length >= MAX_ENCOUNTER_SLOTS) break
      }
    }
    if (!slots.length) continue
    const shares = shareTo256(slots.map((slot) => slot.weight))
    slots.forEach((slot, index) => {
      slot.weight = shares[index]
    })
    tables.push({
      placeId,
      terrain,
      rate: wholeNumber(one.rate, GEN1_GRASS_RATE, 0, 256),
      slots
    })
    seen.add(key)
    if (tables.length >= MAX_ENCOUNTER_TABLES) break
  }
  return tables
}

function normalizeCoins(data: unknown): Coins {
  const raw = (data ?? {}) as Partial<Coins>
  const currencies: Currency[] = []
  const seen = new Set<string>()
  if (Array.isArray(raw.currencies)) {
    for (const entry of raw.currencies) {
      const item = (entry ?? {}) as Partial<Currency>
      let id = typeof item.id === 'string' && item.id.trim() ? item.id.trim() : ''
      if (!id || seen.has(id)) {
        let n = currencies.length + 1
        while (seen.has(`c${n}`)) n += 1
        id = `c${n}`
      }
      seen.add(id)
      const symbol =
        typeof item.symbol === 'string' && item.symbol.trim()
          ? item.symbol.trim().slice(0, 2)
          : '¤'
      const name =
        typeof item.name === 'string' && item.name.trim() ? item.name.trim().slice(0, 24) : id
      currencies.push({
        id,
        name,
        symbol,
        start: wholeNumber(item.start, 0, 0, 999999)
      })
      if (currencies.length >= MAX_CURRENCIES) break
    }
  }
  return { enabled: raw.enabled === true, currencies }
}

/** Turns any data into a valid project. It never fails. */
export function normalizeProject(data: unknown): Project {
  const raw = (data ?? {}) as Partial<Project> & Record<string, unknown>
  // The gates are read before the flags and the errands they name exist (those
  // need the characters). The ids are taken from the raw lists here and checked
  // against the real ones at the end.
  const gateIds: GateIds = {
    flags: rawIds(raw.flags),
    quests: rawIds(raw.quests),
    items: rawIds(raw.items)
  }
  // The chains come next: a scene, a quest and a talk all name one, a chapter
  // ends on one of those gates, and a name that is not there has to be dropped
  // rather than kept as a promise.
  const chains = normalizeChains(raw.chains, gateIds)
  const assets = normalizeAssets(raw.assets)
  const assetIds = new Set(assets.map((sheet) => sheet.id))
  const pictures = normalizePictures(raw.pictures)
  const pictureIds = new Set(pictures.map((picture) => picture.id))
  const music = normalizeMusic(raw.music)

  // The places. A file written before places existed keeps the ground, the
  // people and the doors at the top: it becomes the first place, and nothing of
  // it is lost.
  const rawPlaces = Array.isArray(raw.places) ? (raw.places as Array<Partial<Place>>) : []
  const legacy = rawPlaces.length === 0
  const sources: Array<Partial<Place> & Record<string, unknown>> = legacy
    ? [raw as Partial<Place> & Record<string, unknown>]
    : (rawPlaces as Array<Partial<Place> & Record<string, unknown>>)
  const maps = sources.map((source) => normalizeMap(source.map))

  const songIds = new Set(music.songs.map((song) => song.id))
  const scenes = normalizeScenes(raw.scenes, pictureIds, songIds, chains)
  const sceneIds = new Set(scenes.map((scene) => scene.id))

  const places: Place[] = []
  const placeIds = new Set<string>()
  // What the scenes before this one already spent: a name is used once in the
  // whole world, and the player is one body however many scenes drew them.
  const born: PeopleBorn = { ids: new Set<string>(), hero: null }
  sources.forEach((source, index) => {
    const map = maps[index]
    let id =
      typeof source.id === 'string' && source.id.trim() ? source.id.trim().slice(0, MAX_PLACE_ID) : ''
    if (!id) id = `p${index + 1}`
    if (placeIds.has(id)) id = `${id}-${index + 1}`
    placeIds.add(id)
    // A file from before places has no name of its own for the ground: the name
    // at the top is the name of the game, and a place called after the game
    // would be nonsense. Such a file gets a plain "A place".
    const name =
      !legacy && typeof source.name === 'string' && source.name.trim()
        ? source.name.trim().slice(0, 40)
        : t('New scene')
    const zones = normalizeZones(source.zones, map)
    const characters = normalizeCharacters(
      source.characters,
      map,
      assetIds,
      pictureIds,
      sceneIds,
      gateIds,
      new Set(zones.map((zone) => zone.id)),
      born
    )
    const portals = normalizePortals(source.portals, map, sceneIds, gateIds)
    const parentId =
      typeof source.parentId === 'string' && source.parentId.trim() ? source.parentId.trim() : null
    // The song of a place: a real song, silence on purpose (''), or null to
    // keep whatever is playing. A name that is not a song is dropped.
    const song =
      typeof source.song === 'string' && (source.song === '' || songIds.has(source.song))
        ? source.song
        : null
    const look: PlaceLook = source.look === 'noir' ? 'noir' : source.look === 'mars' ? 'mars' : 'none'
    const weather: Weather = weatherOf(source.weather)
    const groundOverrides = normalizeGroundOverrides(source.groundOverrides, map, gateIds)
    // What the place writes on arrival. The ids are not read yet — the flags,
    // the things and the errands come after the places — so the effects are kept
    // as they were written and `pruneStepEffects` drops the ones that name
    // something the world does not have, exactly as it does for a scene.
    const onEnter: Effect[] = []
    if (Array.isArray(source.onEnter)) {
      for (const entry of source.onEnter) {
        const effect = stepEffect(entry)
        if (effect) onEnter.push(effect)
        if (onEnter.length >= MAX_ENTER_EFFECTS) break
      }
    }
    places.push({
      id,
      name,
      map,
      characters,
      onEnter,
      zones,
      portals,
      parentId,
      song,
      look,
      weather,
      // Other grounds are only there when a file wrote some: a place without
      // them stays the same object it always was, to the last byte.
      ...(groundOverrides.length ? { groundOverrides } : {})
    })
  })
  if (!places.length) places.push(createPlace(t('New scene')))

  // A door that names a place nobody has stays where it is, and a door into its
  // own place is a stair: no id, so the game knows it is the same scene.
  for (const place of places) {
    for (const portal of place.portals) {
      if (portal.placeId && !placeIds.has(portal.placeId)) portal.placeId = null
      if (portal.placeId === place.id) portal.placeId = null
      // The arrival cell belongs to the scene the door opens into, not to the
      // one that holds the door: it is pulled in only when that scene is known.
      const arrival = portal.placeId ? places.find((one) => one.id === portal.placeId) ?? place : place
      portal.toCol = Math.min(portal.toCol, arrival.map.cols - 1)
      portal.toRow = Math.min(portal.toRow, arrival.map.rows - 1)
    }
  }
  // A sub-scene whose parent is gone becomes a scene of the world itself.
  for (const place of places) {
    if (place.parentId && !placeIds.has(place.parentId)) place.parentId = null
    if (place.parentId === place.id) place.parentId = null
  }
  // A chapter that happens in a place nobody wrote, or names somebody who is not
  // here, loses that half: a chapter about a stranger is a promise the game
  // cannot keep, and the line that writes one says so long before this.
  const knownPeople = new Set(places.flatMap((place) => place.characters.map((who) => who.id)))
  for (const chain of chains) {
    if (chain.placeId && !placeIds.has(chain.placeId)) chain.placeId = null
    if (chain.cast) chain.cast = chain.cast.filter((id) => knownPeople.has(id))
  }

  // Without a hero there is nothing to play: one appears in the middle of the
  // first place, which is where a new game begins.
  const everybody = places.flatMap((place) => place.characters)
  if (!born.hero) {
    const home = places[0]
    home.characters.unshift({
      // A name nobody has: a file can already hold somebody called hero.
      id: born.ids.has('hero') ? nextFreeId(born.ids, 'hero') : 'hero',
      kind: 'hero',
      x: Math.floor(home.map.cols / 2),
      y: Math.floor(home.map.rows / 2),
      moves: 'both',
      lines: [],
      conversationId: null,
      direction: 'down',
      sheetId: null,
      doll: null,
      voice: null,
      faceSceneId: null,
      gives: null,
      regrow: 0,
      battleSceneId: null,
      fighter: false,
      combatSheetId: null,
      ride: null,
      visibleIf: { mode: 'all', tests: [] }
    })
  }

  // A change of body names somebody of the world, and a name that no place has
  // is a promise the game cannot keep: the step goes, and the rest of the scene
  // stays. Which place that body has to stand in is the game's business, since
  // a scene is not tied to one: played where the person is not there, the step
  // does nothing and says nothing.
  const bodies = new Set(everybody.map((who) => who.id))
  for (const scene of scenes) prunePlayAs(scene.steps, bodies)

  const name =
    typeof raw.name === 'string' && raw.name.trim()
      ? raw.name.trim().slice(0, 60)
      : 'My game'

  const items = normalizeItems(raw.items)
  const coins = normalizeCoins(raw.coins)
  // The story comes last, because a choice can name anything at all: a quest, a
  // scene, an item, a coin. The lists are known only here, and the people of
  // every place count: a giver can live in another scene.
  const quests = normalizeQuests(raw.quests, everybody, items, coins, places, chains)
  const flags = normalizeFlags(raw.flags, chains)
  // What a gate and an effect may name, once every list of the world exists:
  // the conversations, the pages of the journal and the arrival of a place all
  // read the same sets, so a name means the same thing wherever it is said.
  const known = {
    flags: new Set(flags.map((flag) => flag.id)),
    items: new Set(items.map((item) => item.id)),
    quests: new Set(quests.map((quest) => quest.id)),
    scenes: new Set(scenes.map((scene) => scene.id)),
    currencies: new Set(coins.currencies.map((coin) => coin.id))
  }
  const conversations = normalizeConversations(raw.conversations, everybody, chains, known)

  const activePlaceId =
    typeof raw.activePlaceId === 'string' && places.some((place) => place.id === raw.activePlaceId)
      ? raw.activePlaceId
      : places[0].id

  const project: Project = {
    format: FORMAT,
    version: FORMAT_VERSION,
    name,
    language: typeof raw.language === 'string' ? raw.language.trim() : '',
    places,
    activePlaceId,
    transition: isTransition(raw.transition) ? raw.transition : DEFAULT_TRANSITION,
    rules: normalizeRules(raw.rules),
    style: liftedStyle(raw.style, raw.version),
    assets,
    assetGroups: normalizeAssetGroups(raw.assetGroups, assets),
    pictures,
    scenes,
    items,
    bag: normalizeBag(raw.bag),
    coins,
    combat: normalizeCombat(raw.combat),
    title: normalizeTitle(raw.title, scenes, pictureIds),
    quests,
    flags,
    conversations,
    chains,
    time: normalizeTime(raw.time),
    farm: normalizeFarm(raw.farm),
    journal: normalizeJournal(raw.journal, known),
    menu: normalizeMenu(raw.menu),
    music
  }
  // The whole world is in hand now: a gate that names something that is not
  // here is dropped, rather than kept as a promise nobody can keep.
  pruneGates(project)
  // The same for a party: nobody joins a line as a ghost, and no scene writes a
  // name nobody wrote.
  prunePartySteps(project)
  pruneStepEffects(project)
  // A file written by an older version, or by hand, may carry a farm with no way
  // for a day to end: the day is put back before anything reads it.
  settleRules(project)
  return project
}
