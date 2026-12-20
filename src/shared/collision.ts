// Collision, worked out pixel by pixel.
//
// The old way, and the boring way, is a yes/no flag per tile: walk into a tree
// and you stop at the edge of its cell, even though the cell is mostly air. The
// way that feels right is a mask: every ground says exactly which of its
// pixels block you, and the hero's feet are tested against those pixels.
//
// The shapes live here, and art.ts draws from these very numbers, so a tree
// cannot end up looking like one thing and blocking like another.

import {
  CHARACTER_HEIGHT,
  FEET_IN_CELL,
  TILE_SIZE,
  TILES,
  type Box,
  type CharacterKind
} from './doc'

const SIDE = TILE_SIZE

/**
 * How to turn a sprite row into a cell row: the sprite is taller than a cell
 * and its feet stand at FEET_IN_CELL of the cell, so everything is shifted.
 */
const SPRITE_OFFSET = CHARACTER_HEIGHT - Math.round(FEET_IN_CELL * TILE_SIZE)

/** Pixels in one mask. */
export const MASK_AREA = SIDE * SIDE

export interface Blob {
  /** Centre, in pixels inside the tile. */
  cx: number
  cy: number
  /** Radius, in pixels. */
  r: number
}

export type { Box }

// The shapes that block the way. Shared with the drawings.
export const TREE_CANOPY: Blob = { cx: 8, cy: 6, r: 6 }
export const TREE_TRUNK: Box = { x: 7, y: 10, w: 2, h: 6 }
export const BUSH_BLOB: Blob = { cx: 8, cy: 9, r: 4 }
export const ROCK_BLOB: Blob = { cx: 8, cy: 10, r: 4 }

/**
 * The bit of a character that actually stands on the ground.
 *
 * Not the whole sprite: a hat is not an obstacle. Only the feet, which is also
 * why you can stand with your head over the tile in front of you, like in the
 * games this one is trying to look like.
 */
export const CHARACTER_FEET: Record<CharacterKind, Box> = {
  // In sprite pixels: the same numbers art.ts draws with.
  hero: { x: 5, y: 18, w: 6, h: 6 },
  farmer: { x: 5, y: 18, w: 6, h: 6 },
  mage: { x: 4, y: 17, w: 8, h: 7 },
  cat: { x: 4, y: 18, w: 8, h: 6 },
  cow: { x: 2, y: 21, w: 12, h: 3 },
  chicken: { x: 4, y: 21, w: 8, h: 3 },
  sign: { x: 7, y: 13, w: 2, h: 11 },
  chest: { x: 2, y: 12, w: 12, h: 12 },
  crate: { x: 3, y: 13, w: 10, h: 11 },
  // The gem sits on the ground: it is picked up, never bumped into.
  gem: { x: 0, y: 0, w: 1, h: 1 },
  // A plant: the mound of soil is what the hero bumps into, the leaves are a
  // picture that leans over the cell behind it.
  crop: { x: 4, y: 17, w: 8, h: 7 },
  // Four legs under one long body: you bump into the hooves, and the head that
  // leans over the cell in front of you is only a picture.
  horse: { x: 3, y: 20, w: 10, h: 4 },
  // A hull, not a mast: the water carries it, so only the bottom counts.
  boat: { x: 2, y: 18, w: 12, h: 4 },
  // Two wheels and the deck between them.
  scooter: { x: 2, y: 19, w: 12, h: 4 },
  ebike: { x: 2, y: 19, w: 12, h: 4 },
  // Decorations and furniture stand on their base; the window hangs on a wall
  // and blocks nothing, like the gem.
  tree: { x: 6, y: 20, w: 4, h: 3 },
  bush: { x: 2, y: 20, w: 12, h: 3 },
  rock: { x: 3, y: 20, w: 10, h: 3 },
  reef: { x: 3, y: 20, w: 10, h: 2 },
  lighthouse: { x: 5, y: 20, w: 6, h: 3 },
  fence: { x: 2, y: 20, w: 12, h: 3 },
  cone: { x: 4, y: 21, w: 8, h: 2 },
  window: { x: 0, y: 0, w: 1, h: 1 },
  table: { x: 1, y: 20, w: 14, h: 3 },
  // A bed is the thing you cannot walk through in a small room.
  bed: { x: 1, y: 6, w: 14, h: 16 },
  chair: { x: 3, y: 19, w: 9, h: 4 },
  cabinet: { x: 2, y: 20, w: 12, h: 3 },
  tv: { x: 2, y: 20, w: 12, h: 3 },
  // The NES-style people stand on two feet like the hero; the creatures on
  // whatever their body rests on.
  trainer: { x: 5, y: 18, w: 6, h: 6 },
  nurse: { x: 5, y: 18, w: 6, h: 6 },
  doctor: { x: 5, y: 18, w: 6, h: 6 },
  seller: { x: 5, y: 18, w: 6, h: 6 },
  slime: { x: 3, y: 18, w: 10, h: 5 },
  moth: { x: 4, y: 18, w: 8, h: 4 },
  lizard: { x: 3, y: 19, w: 10, h: 4 },
  fish: { x: 3, y: 18, w: 10, h: 5 },
  bird: { x: 5, y: 19, w: 6, h: 4 },
  golem: { x: 3, y: 18, w: 10, h: 5 },
  // The yard: four legs under a barrel, the snout leaning over the cell in
  // front, and a tail that is only a picture.
  dog: { x: 3, y: 20, w: 10, h: 3 },
  sheep: { x: 3, y: 20, w: 10, h: 3 },
  pig: { x: 4, y: 20, w: 8, h: 3 },
  warden: { x: 5, y: 18, w: 6, h: 6 },
  robot: { x: 5, y: 19, w: 7, h: 4 },
  // A ghost and a bat hang over the ground: the shadow says where they are, so
  // the feet are the width of the sheet and nothing else.
  ghost: { x: 3, y: 18, w: 10, h: 4 },
  bat: { x: 5, y: 18, w: 6, h: 3 },
  spider: { x: 3, y: 18, w: 10, h: 4 },
  skeleton: { x: 5, y: 18, w: 6, h: 6 },
  eye: { x: 3, y: 18, w: 10, h: 4 },
  // Stone in the middle of a square: the basin is what you walk around, the
  // jet of water is a picture above it.
  fountain: { x: 1, y: 18, w: 14, h: 6 },
  'fountain-marble': { x: 1, y: 18, w: 14, h: 6 },
  statue: { x: 4, y: 20, w: 8, h: 4 },
  'statue-gold': { x: 4, y: 20, w: 8, h: 4 },
  // A guitar is left on the ground: it is picked up, never bumped into.
  guitar: { x: 0, y: 0, w: 1, h: 1 },
  // The things of the errands: the pick and the page of music lie on the ground
  // and are walked over, so their box is the nothing the gem uses. The gem, the
  // almond and the raviolo block, with the base they stand on and no more: a wide
  // stone and a low one are legs that meet the floor where they look like it.
  plectrum: { x: 0, y: 0, w: 1, h: 1 },
  'witch-gem': { x: 3, y: 20, w: 10, h: 3 },
  'sugared-almond': { x: 2, y: 20, w: 12, h: 3 },
  raviolo: { x: 2, y: 20, w: 12, h: 3 },
  'sheet-music': { x: 0, y: 0, w: 1, h: 1 },
  'magic-mushroom': { x: 0, y: 0, w: 1, h: 1 }
}

function emptyMask(): Uint8Array {
  return new Uint8Array(MASK_AREA)
}

function fillAll(mask: Uint8Array): Uint8Array {
  mask.fill(1)
  return mask
}

function fillRect(mask: Uint8Array, box: Box): void {
  for (let y = box.y; y < box.y + box.h; y++) {
    if (y < 0 || y >= SIDE) continue
    for (let x = box.x; x < box.x + box.w; x++) {
      if (x < 0 || x >= SIDE) continue
      mask[y * SIDE + x] = 1
    }
  }
}

function fillBlob(mask: Uint8Array, blob: Blob): void {
  for (let y = -blob.r; y <= blob.r; y++) {
    const half = Math.floor(Math.sqrt(blob.r * blob.r - y * y))
    for (let x = -half; x <= half; x++) {
      const px = blob.cx + x
      const py = blob.cy + y
      if (px < 0 || py < 0 || px >= SIDE || py >= SIDE) continue
      mask[py * SIDE + px] = 1
    }
  }
}

const tileMaskCache = new Map<number, Uint8Array>()

/**
 * Which pixels of a ground block the way.
 *
 * Names, not numbers: the list of grounds can grow without quietly turning a
 * lake into a meadow.
 */
export function tileMask(value: number): Uint8Array {
  const cached = tileMaskCache.get(value)
  if (cached) return cached

  const mask = emptyMask()
  const name = TILES[value]?.name

  switch (name) {
    case 'Water':
    case 'Wall':
    case 'Wall 2':
    case 'Roof':
    case 'Brown rock':
    case 'Dark rock':
    case 'White rock':
    // A railing stops the way across the line of it: the three pieces are one
    // fence, and a fence a hero may step over is scenery, not a fence.
    case 'Railing start':
    case 'Railing middle':
    case 'Railing end':
    // A mountain of rock fills the cell the way a wall does.
    case 'Cliff face':
    case 'Cliff with bones':
    case 'Cliff with fossils':
    // The walls of a room and the furniture in it. A chair is not here: it is the
    // one piece you can walk through, and a room full of solid chairs is a room
    // nobody can cross.
    case 'Brick wall':
    case 'Plaster wall':
    case 'Window wall':
    case 'Bed':
    case 'Table':
    case 'Shelf':
    case 'Counter':
    case 'Fireplace':
    // The grounds of a yard that stop the way.
    case 'Hedge':
    case 'Fence':
    // A lake of fire fills the cell, and so does a bed of reeds: what crosses the
    // first is a bridge, and what crosses the second is a boat or a hero who has
    // found another way round.
    case 'Lava':
    case 'Reeds':
      // These fill the cell: nothing to be clever about.
      fillAll(mask)
      break
    case 'Tree':
      fillBlob(mask, TREE_CANOPY)
      fillRect(mask, TREE_TRUNK)
      break
    case 'Bush':
      fillBlob(mask, BUSH_BLOB)
      break
    case 'Rock':
      fillBlob(mask, ROCK_BLOB)
      break
    default:
      // Grass, path, sand, stone, flowers, bridge: you walk on them.
      break
  }

  tileMaskCache.set(value, mask)
  return mask
}

const characterMaskCache = new Map<string, Uint8Array>()

function maskFromFeet(feet: Box): Uint8Array {
  const key = `${feet.x},${feet.y},${feet.w},${feet.h}`
  const cached = characterMaskCache.get(key)
  if (cached) return cached
  const mask = emptyMask()
  // The feet are given in sprite pixels; the mask lives in cell pixels.
  fillRect(mask, { x: feet.x, y: feet.y - SPRITE_OFFSET, w: feet.w, h: feet.h })
  characterMaskCache.set(key, mask)
  return mask
}

/**
 * Which pixels of a character block the way: the feet box, nothing else.
 *
 * An imported sheet brings its own feet box, measured from its own silhouette,
 * so a wide cart blocks like a cart and not like a villager.
 */
export function characterMask(kind: CharacterKind, feet?: Box | null): Uint8Array {
  return maskFromFeet(feet ?? CHARACTER_FEET[kind])
}

/**
 * True when any blocked pixel of the mask falls inside this rectangle.
 * Coordinates are in pixels, relative to the top left of the cell, and the
 * edges are exclusive on the right and bottom.
 */
export function maskBlocksBox(
  mask: Uint8Array,
  left: number,
  top: number,
  right: number,
  bottom: number
): boolean {
  const x0 = Math.max(0, Math.floor(left))
  const y0 = Math.max(0, Math.floor(top))
  const x1 = Math.min(SIDE, Math.ceil(right))
  const y1 = Math.min(SIDE, Math.ceil(bottom))
  for (let y = y0; y < y1; y++) {
    const row = y * SIDE
    for (let x = x0; x < x1; x++) {
      if (mask[row + x]) return true
    }
  }
  return false
}

/** How many pixels of a mask block: handy for tests and for the about box. */
export function blockedPixels(mask: Uint8Array): number {
  let total = 0
  for (const bit of mask) total += bit
  return total
}
