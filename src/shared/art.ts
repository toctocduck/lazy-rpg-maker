// Tiles and characters, drawn by code at 16 pixels per tile. Two rules: at most
// four colours per drawing (see palette.ts), and no downloaded files. The
// collision shapes come from collision.ts, so what you see is what blocks.

import {
  CHARACTER_HEIGHT,
  TILE_SIZE,
  type CharacterKind,
  type EmoteSign,
  type ItemIcon,
  type PortalKind,
  type Season
} from './doc'
import { PALETTE as P, SEASON_GREENS } from './palette'
import { BUSH_BLOB, CHARACTER_FEET, ROCK_BLOB, TREE_CANOPY, TREE_TRUNK } from './collision'
import type { Direction } from './game'

/** Side of a drawn tile. It has to match TILE_SIZE from doc.ts. */
export const ART_TILE = TILE_SIZE
export { CHARACTER_HEIGHT }

type Ctx = CanvasRenderingContext2D

/** A repeatable random: same seed, same drawing, every time. */
function seeded(seed: number): () => number {
  let state = (seed * 2654435761) >>> 0
  return () => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

function canvasOf(width: number, height: number): { canvas: HTMLCanvasElement; ctx: Ctx } {
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d')
  if (!ctx) throw new Error('Canvas not available')
  ctx.imageSmoothingEnabled = false
  return { canvas, ctx }
}

function rect(ctx: Ctx, x: number, y: number, w: number, h: number, colour: string): void {
  ctx.fillStyle = colour
  ctx.fillRect(x, y, w, h)
}

function px(ctx: Ctx, x: number, y: number, colour: string): void {
  ctx.fillStyle = colour
  ctx.fillRect(x, y, 1, 1)
}

/** A filled circle of whole pixels: no soft edges anywhere. */
function disc(ctx: Ctx, cx: number, cy: number, radius: number, colour: string): void {
  ctx.fillStyle = colour
  for (let y = -radius; y <= radius; y++) {
    const half = Math.floor(Math.sqrt(radius * radius - y * y))
    if (half < 0) continue
    ctx.fillRect(cx - half, cy + y, half * 2 + 1, 1)
  }
}

// ----------------------------------- Grounds -----------------------------------

function drawGrass(ctx: Ctx, seed: number, frame = 0): void {
  rect(ctx, 0, 0, ART_TILE, ART_TILE, P.grass)
  const random = seeded(seed)
  // Two or three tufts, each with its own place and height: the same drawing at
  // every cell would read as a grid of dots across the lawn.
  const tufts = 2 + Math.floor(random() * 2)
  for (let i = 0; i < tufts; i++) {
    const x = 2 + Math.floor(random() * 11)
    const y = 4 + Math.floor(random() * 9)
    const tall = 1 + Math.floor(random() * 2)
    rect(ctx, x, y - tall + frame, 1, tall, P.grassLit)
    px(ctx, x + 1, y - 1 + frame, P.grassLit)
    px(ctx, x, y + 1 + frame, P.grassDark)
    px(ctx, x + 1, y + 1 + frame, P.grassDark)
  }
  // Two marks, not a scatter: a single dark pixel per cell, forty cells of it,
  // reads as grit over the lawn at any zoom instead of as grass.
  for (let i = 0; i < 2; i++) {
    px(ctx, 2 + Math.floor(random() * 12), 2 + Math.floor(random() * 12), P.grassDark)
  }
}

function drawTallGrass(ctx: Ctx, seed: number, frame = 0): void {
  // The same green as the lawn: a clump has to blend in, not sit on top.
  rect(ctx, 0, 0, ART_TILE, ART_TILE, P.grass)
  const random = seeded(seed)
  const tufts: Array<[number, number]> = [
    [2, 9],
    [5, 6],
    [8, 10],
    [11, 5],
    [13, 11],
    [7, 13]
  ]
  tufts.forEach(([x, y], i) => {
    const sway = frame && i % 2 === 0 ? 1 : 0
    const tall = 3 + Math.floor(random() * 3) + sway
    rect(ctx, x + sway, y - tall, 1, tall, P.grassDark)
    rect(ctx, x + 1 + sway, y - tall + 1, 1, tall - 1, P.grassLit)
  })
}

function drawPath(ctx: Ctx, seed: number): void {
  rect(ctx, 0, 0, ART_TILE, ART_TILE, P.sand)
  const random = seeded(seed)
  // Pebbles at their own places, each lit on its left pixel: fixed spots would
  // repeat down every tile of the road.
  const pebbles = 1 + Math.floor(random() * 2)
  for (let i = 0; i < pebbles; i++) {
    const x = 2 + Math.floor(random() * 11)
    const y = 2 + Math.floor(random() * 11)
    rect(ctx, x, y, 2, 1, P.sandDark)
    px(ctx, x, y, P.sandLit)
  }
  for (let i = 0; i < 4; i++) {
    px(ctx, 2 + Math.floor(random() * 12), 2 + Math.floor(random() * 12), P.sandDark)
  }
}

function drawSand(ctx: Ctx, seed: number): void {
  rect(ctx, 0, 0, ART_TILE, ART_TILE, P.sandLit)
  const random = seeded(seed)
  for (let i = 0; i < 5; i++) {
    const y = 2 + Math.floor(random() * 12)
    const x = 1 + Math.floor(random() * 10)
    rect(ctx, x, y, 3, 1, P.sand)
  }
  for (let i = 0; i < 4; i++) {
    px(ctx, Math.floor(random() * ART_TILE), Math.floor(random() * ART_TILE), P.sandDark)
  }
}

function drawWater(ctx: Ctx, seed: number, frame = 0): void {
  rect(ctx, 0, 0, ART_TILE, ART_TILE, P.water)
  const random = seeded(seed)
  const shift = Math.floor(random() * 3) + frame
  rect(ctx, 1 + shift, 3, 4, 1, P.waterLit)
  rect(ctx, 8 + shift, 6, 4, 1, P.waterLit)
  rect(ctx, 3 + shift, 10, 5, 1, P.waterDark)
  rect(ctx, 10 - shift, 13, 3, 1, P.waterDark)
}

function drawStone(ctx: Ctx, seed: number): void {
  // A paved floor kept quiet: two small set stones and a scatter of grit. The
  // squared pattern that paved floors usually get puts a seam on every edge of
  // every cell, and twenty cells of it side by side stop reading as a floor and
  // become the grid of the map.
  rect(ctx, 0, 0, ART_TILE, ART_TILE, P.stone)
  const random = seeded(seed)
  for (let i = 0; i < 2; i++) {
    const x = 2 + Math.floor(random() * 11)
    const y = 2 + Math.floor(random() * 12)
    const w = 2 + Math.floor(random() * 2)
    // A pebble is darker than the floor, with one pixel of light on its corner:
    // lit dashes read as scratches, and three of them to a cell read as grit.
    rect(ctx, x, y, w, 1, P.stoneDark)
    px(ctx, x, y, P.stoneLit)
  }
  for (let i = 0; i < 2; i++) {
    px(ctx, 1 + Math.floor(random() * 14), 1 + Math.floor(random() * 14), P.stoneLit)
  }
  for (let i = 0; i < 2; i++) {
    px(ctx, 1 + Math.floor(random() * 14), 1 + Math.floor(random() * 14), P.stoneDark)
  }
}

function drawWall(ctx: Ctx): void {
  // Plaster above, a timber baseboard below. The courses run across tiles and
  // nothing stands at the middle of a tile: a seam every sixteen pixels reads
  // as the grid of the map, not as a wall.
  rect(ctx, 0, 0, ART_TILE, ART_TILE, P.plaster)
  rect(ctx, 0, 0, ART_TILE, 1, P.plasterDark)
  rect(ctx, 0, 3, ART_TILE, 1, P.plasterDark)
  rect(ctx, 0, 12, ART_TILE, 1, P.woodDark)
  rect(ctx, 0, 13, ART_TILE, 2, P.wood)
  rect(ctx, 0, 15, ART_TILE, 1, P.woodDark)
}

function drawTree(ctx: Ctx, seed: number): void {
  // The lawn underneath, so the tree does not float on nothing.
  rect(ctx, 0, 0, ART_TILE, ART_TILE, P.grass)
  rect(ctx, TREE_TRUNK.x, TREE_TRUNK.y, TREE_TRUNK.w, TREE_TRUNK.h, P.wood)
  disc(ctx, TREE_CANOPY.cx, TREE_CANOPY.cy, TREE_CANOPY.r, P.leafDark)
  disc(ctx, TREE_CANOPY.cx, TREE_CANOPY.cy, TREE_CANOPY.r - 1, P.leaf)
  const random = seeded(seed + 3)
  for (let i = 0; i < 4; i++) {
    const x = TREE_CANOPY.cx - 3 + Math.floor(random() * 6)
    const y = TREE_CANOPY.cy - 3 + Math.floor(random() * 6)
    px(ctx, x, y, P.leafDark)
  }
}

function drawFlowers(ctx: Ctx, seed: number, frame = 0): void {
  rect(ctx, 0, 0, ART_TILE, ART_TILE, P.grass)
  const random = seeded(seed)
  const spots: Array<[number, number, string]> = [
    [3, 5, P.petalPink],
    [10, 3, P.petalYellow],
    [6, 10, P.petalPink],
    [12, 11, P.petalYellow]
  ]
  spots.forEach(([x, y, colour], i) => {
    const dx = Math.floor(random() * 2)
    const bob = frame && i % 2 === 0 ? 1 : 0
    rect(ctx, x + dx, y + 3 - bob, 1, 2, P.grassDark)
    rect(ctx, x + dx, y + 1 - bob, 2, 2, colour)
    px(ctx, x + dx, y, colour)
    px(ctx, x + dx + 1, y + 3, colour)
  })
}

function drawRoof(ctx: Ctx): void {
  rect(ctx, 0, 0, ART_TILE, ART_TILE, P.roof)
  // Two courses to the cell, eight pixels apart. Four courses of four read as
  // a weave, because at the zoom of the game the lines stop being slates and
  // become a grid of lines with nothing between them.
  for (let row = 0; row < 2; row++) {
    const y = row * 8
    rect(ctx, 0, y, ART_TILE, 1, P.roofDark)
    const offset = row % 2 === 0 ? 0 : 4
    for (let x = offset; x < ART_TILE; x += 8) {
      rect(ctx, x, y + 1, 1, 7, P.roofDark)
      rect(ctx, x + 1, y + 1, 6, 1, P.roofLit)
    }
  }
}

function drawBridge(ctx: Ctx): void {
  rect(ctx, 0, 0, ART_TILE, ART_TILE, P.wood)
  rect(ctx, 0, 0, ART_TILE, 1, P.woodDark)
  rect(ctx, 0, 8, ART_TILE, 1, P.woodDark)
  rect(ctx, 0, 1, ART_TILE, 1, P.woodLit)
  rect(ctx, 0, 9, ART_TILE, 1, P.woodLit)
  for (let x = 2; x < ART_TILE; x += 5) {
    rect(ctx, x, 1, 1, 7, P.woodDark)
    rect(ctx, x + 3, 9, 1, 7, P.woodDark)
  }
}

function drawBush(ctx: Ctx, seed: number): void {
  rect(ctx, 0, 0, ART_TILE, ART_TILE, P.grass)
  disc(ctx, BUSH_BLOB.cx, BUSH_BLOB.cy, BUSH_BLOB.r, P.leafDark)
  disc(ctx, BUSH_BLOB.cx, BUSH_BLOB.cy, BUSH_BLOB.r - 1, P.leaf)
  const random = seeded(seed + 5)
  for (let i = 0; i < 3; i++) {
    const x = BUSH_BLOB.cx - 3 + Math.floor(random() * 4)
    const y = BUSH_BLOB.cy - 3 + Math.floor(random() * 4)
    px(ctx, x, y, P.grassLit)
  }
}

function drawRock(ctx: Ctx, seed: number): void {
  rect(ctx, 0, 0, ART_TILE, ART_TILE, P.grass)
  disc(ctx, ROCK_BLOB.cx, ROCK_BLOB.cy, ROCK_BLOB.r, P.stoneDark)
  disc(ctx, ROCK_BLOB.cx, ROCK_BLOB.cy, ROCK_BLOB.r - 1, P.stone)
  const random = seeded(seed + 7)
  for (let i = 0; i < 3; i++) {
    const x = ROCK_BLOB.cx - 2 + Math.floor(random() * 3)
    const y = ROCK_BLOB.cy - 2 + Math.floor(random() * 2)
    px(ctx, x, y, P.stoneLit)
  }
}

function drawAsphalt(ctx: Ctx, seed: number): void {
  // A road: dark and flat, with grit in it. No long line across the tile, or a
  // street reads as a tiled floor instead of a road.
  rect(ctx, 0, 0, ART_TILE, ART_TILE, P.stoneDark)
  const random = seeded(seed)
  // Grit, not confetti: thirteen bright pixels on a dark cell turn into a grey
  // haze at the zoom of the game, and a street stops looking like a street.
  for (let i = 0; i < 6; i++) {
    px(ctx, Math.floor(random() * ART_TILE), Math.floor(random() * ART_TILE), P.stone)
  }
  for (let i = 0; i < 2; i++) {
    px(ctx, Math.floor(random() * ART_TILE), Math.floor(random() * ART_TILE), P.stoneLit)
  }
  // A patch of wear, where the wheels go.
  const patch = 2 + Math.floor(random() * 8)
  rect(ctx, patch, 6 + Math.floor(random() * 4), 4, 2, P.stone)
}

function drawSidewalk(ctx: Ctx, seed: number): void {
  // Pale stone with nothing ruled across it. A slab outline would have to sit
  // on the edge of the cell to tile, and every cell of a street with a line on
  // its edge is the grid of the map drawn over the pavement.
  rect(ctx, 0, 0, ART_TILE, ART_TILE, P.stoneLit)
  const random = seeded(seed)
  for (let i = 0; i < 2; i++) {
    const x = 2 + Math.floor(random() * 10)
    const y = 2 + Math.floor(random() * 11)
    const w = 2 + Math.floor(random() * 3)
    rect(ctx, x, y, w, 1, P.stone)
    px(ctx, x + w - 1, y + 1, P.stone)
  }
  for (let i = 0; i < 3; i++) {
    px(ctx, 1 + Math.floor(random() * 14), 1 + Math.floor(random() * 14), P.stone)
  }
  px(ctx, 2 + Math.floor(random() * 12), 2 + Math.floor(random() * 12), P.stoneDark)
}

function drawWall2(ctx: Ctx): void {
  // The same plaster as the wall, with no timber baseboard: a face that goes on
  // from cell to cell, for the inside of a room and the storey of a tower.
  rect(ctx, 0, 0, ART_TILE, ART_TILE, P.plaster)
  rect(ctx, 0, 0, ART_TILE, 1, P.plasterDark)
  rect(ctx, 0, 8, ART_TILE, 1, P.plasterDark)
  // One brick edge off the grid of the map, so the courses stagger.
  rect(ctx, 5, 1, 1, 7, P.plasterDark)
  rect(ctx, 11, 9, 1, 7, P.plasterDark)
  rect(ctx, 0, 1, ART_TILE, 1, P.white)
}

function drawBrownRock(ctx: Ctx, seed: number): void {
  // A face of brown rock, cut in two courses a cell like a cliff. The joints
  // stagger by half a block and the courses run straight across the edge, so a
  // wall of forty cells is one cliff and not forty squares.
  rect(ctx, 0, 0, ART_TILE, ART_TILE, P.cliff)
  rect(ctx, 0, 0, ART_TILE, 1, P.cliffLit)
  rect(ctx, 0, 8, ART_TILE, 1, P.cliffLit)
  rect(ctx, 0, 7, ART_TILE, 1, P.cliffDark)
  rect(ctx, 0, 15, ART_TILE, 1, P.cliffDark)
  rect(ctx, 5, 1, 1, 6, P.cliffDark)
  rect(ctx, 12, 9, 1, 6, P.cliffDark)
  // Two darker grains to a cell: three of them turned the face into gravel.
  const random = seeded(seed + 17)
  for (let i = 0; i < 2; i++) {
    px(ctx, 1 + Math.floor(random() * 14), 2 + Math.floor(random() * 5) + (i === 1 ? 7 : 0), P.cliffDark)
  }
}

function drawDarkRock(ctx: Ctx, seed: number): void {
  // The same cliff in the blue shadow of a cave: the stone inks, so the two rock
  // faces are two materials and not the same one in two lights.
  rect(ctx, 0, 0, ART_TILE, ART_TILE, P.stoneDark)
  rect(ctx, 0, 0, ART_TILE, 1, P.stone)
  rect(ctx, 0, 8, ART_TILE, 1, P.stone)
  rect(ctx, 0, 7, ART_TILE, 1, P.ink)
  rect(ctx, 0, 15, ART_TILE, 1, P.ink)
  rect(ctx, 10, 1, 1, 6, P.ink)
  rect(ctx, 3, 9, 1, 6, P.ink)
  // Two grains of pale stone, one to a course: a speckle of bright pixels on a
  // dark face reads as scratches on glass, not as rock.
  const random = seeded(seed + 19)
  px(ctx, 2 + Math.floor(random() * 12), 2 + Math.floor(random() * 5), P.stone)
  px(ctx, 2 + Math.floor(random() * 12), 10 + Math.floor(random() * 4), P.stone)
}

function drawWhiteRock(ctx: Ctx, seed: number): void {
  // Dressed white stone: two courses of block, white on the face and grey in the
  // joints, so a castle reads as cut stone rather than as a plastered wall. The
  // lower course is a shade warmer, which is what gives the blocks their depth.
  rect(ctx, 0, 0, ART_TILE, ART_TILE, P.white)
  rect(ctx, 0, 8, ART_TILE, 8, P.plaster)
  rect(ctx, 0, 7, ART_TILE, 1, P.stoneLit)
  rect(ctx, 0, 15, ART_TILE, 1, P.stoneLit)
  rect(ctx, 7, 0, 1, 7, P.stoneLit)
  rect(ctx, 11, 8, 1, 7, P.stoneLit)
  // One chip out of the stone, so forty cells of it are not forty copies.
  const random = seeded(seed + 23)
  px(ctx, 1 + Math.floor(random() * 5), 2 + Math.floor(random() * 5), P.plasterDark)
  px(ctx, 9 + Math.floor(random() * 5), 10 + Math.floor(random() * 4), P.white)
}

/**
 * The face of a mountain: rock as it broke, with no courses and no joints,
 * because a cliff was not laid in rows. The hollows and the ridges are placed by
 * the seed, so the six variants of a cell are six faces and a wall of forty cells
 * is one mountainside. Every mark keeps a pixel from the edge of the cell: a line
 * that leaves a cell and goes on into the next one draws the grid of the map over
 * the picture, which is the one thing a face of raw rock must not do.
 */
function drawCliffFace(ctx: Ctx, seed: number): void {
  rect(ctx, 0, 0, ART_TILE, ART_TILE, P.cliff)
  const random = seeded(seed + 41)
  // Hollows first: four of them, two to four pixels wide, in the shade. A patch
  // as wide as the cell would be a block of stone again, so they stop at one
  // pixel from the edge.
  for (let i = 0; i < 4; i++) {
    const x = 1 + Math.floor(random() * 9)
    const y = 1 + Math.floor(random() * 11)
    const w = 2 + Math.floor(random() * 3)
    const h = 1 + Math.floor(random() * 3)
    rect(ctx, x, y, Math.min(w, ART_TILE - 2 - x), Math.min(h, ART_TILE - 2 - y), P.cliffDark)
  }
  // Then the ridges: the light comes from the top left, so a ridge sits one
  // pixel above the hollow under it and never in the middle of one.
  for (let i = 0; i < 3; i++) {
    const x = 1 + Math.floor(random() * 10)
    const y = 1 + Math.floor(random() * 12)
    const w = 1 + Math.floor(random() * 3)
    rect(ctx, x, y, Math.min(w, ART_TILE - 2 - x), 1, P.cliffLit)
  }
  // Three cracks, one pixel wide: a crack as wide as a joint would be a joint.
  for (let i = 0; i < 3; i++) {
    const x = 1 + Math.floor(random() * 10)
    const y = 1 + Math.floor(random() * 13)
    rect(ctx, x, y, 2 + Math.floor(random() * 3), 1, P.cliffDark)
  }
}

/**
 * A bone, in the cream of the palette: a shaft with two knobs at each end, which
 * is the shape a bone has and a plank has not. The shadow it lays under itself is
 * the dark of the stone, so it looks half out of the rock.
 */
function boneAt(ctx: Ctx, x: number, y: number): void {
  // The two ends: two pixels of knob, then the shaft between them.
  px(ctx, x, y, P.cream)
  px(ctx, x + 1, y, P.cream)
  px(ctx, x + 5, y, P.cream)
  px(ctx, x + 6, y, P.cream)
  px(ctx, x + 1, y + 1, P.cream)
  rect(ctx, x + 2, y + 1, 3, 1, P.cream)
  px(ctx, x + 5, y + 1, P.cream)
  px(ctx, x, y + 2, P.cream)
  px(ctx, x + 1, y + 2, P.cream)
  px(ctx, x + 5, y + 2, P.cream)
  px(ctx, x + 6, y + 2, P.cream)
  rect(ctx, x + 1, y + 3, 5, 1, P.cliffDark)
}

/**
 * The same mountain with the bones of what was buried in it: one bone half out of
 * the stone, and a chip of a second one where the rock broke. Cream is the colour
 * of bone in the palette, so the mark reads as bone and not as a lighter patch.
 */
function drawCliffBones(ctx: Ctx, seed: number): void {
  drawCliffFace(ctx, seed)
  const random = seeded(seed + 53)
  boneAt(ctx, 2 + Math.floor(random() * 6), 2 + Math.floor(random() * 9))
  // A chip of another bone, three pixels of shaft and no knobs: what is left of
  // one is not a whole one.
  const chipX = 2 + Math.floor(random() * 9)
  const chipY = 2 + Math.floor(random() * 11)
  rect(ctx, chipX, chipY, 3, 1, P.cream)
}

/**
 * The same mountain with a fossil in it: the spiral of an ammonite in the sand of
 * the palette, stone that kept the shape of something, and the print of a leaf
 * beside it. At sixteen pixels a curve is where the pixels are, so the shell is
 * written out one pixel at a time instead of being drawn as a circle.
 */
function drawCliffFossils(ctx: Ctx, seed: number): void {
  drawCliffFace(ctx, seed)
  const random = seeded(seed + 59)
  const cx = 4 + Math.floor(random() * 7)
  const cy = 4 + Math.floor(random() * 7)
  // Two turns of the shell, open at the mouth: a ring, a hook inside it, and the
  // lip that leaves the stone.
  const shell: Array<[number, number]> = [
    [-1, -2],
    [0, -2],
    [1, -2],
    [-2, -1],
    [2, -1],
    [-2, 0],
    [2, 0],
    [-2, 1],
    [-1, 1],
    [-1, 2],
    [0, 2],
    [0, 0]
  ]
  for (const [dx, dy] of shell) px(ctx, cx + dx, cy + dy, P.sand)
  px(ctx, cx + 2, cy + 1, P.sand)
  px(ctx, cx + 3, cy + 1, P.sand)
  // A leaf beside it: a stem and two ribs, the print of something that grew.
  const leafX = 2 + Math.floor(random() * 9)
  const leafY = 2 + Math.floor(random() * 9)
  rect(ctx, leafX, leafY, 1, 4, P.sand)
  px(ctx, leafX + 1, leafY + 1, P.sand)
  px(ctx, leafX + 1, leafY + 2, P.sand)
}

/**
 * A row of a railing: the rail across the cell, the stone under it, and a post
 * where the row begins or ends. The three grounds are one chain, because a rail
 * drawn inside a single cell would show an end every sixteen pixels.
 */
function drawRailingPiece(ctx: Ctx, post: 'left' | 'right' | 'none'): void {
  rect(ctx, 0, 0, ART_TILE, ART_TILE, P.stone)
  // The rail, and the shadow it lays on the floor below.
  rect(ctx, 0, 4, ART_TILE, 3, P.stoneLit)
  rect(ctx, 0, 7, ART_TILE, 1, P.stoneDark)
  // The balusters, never on a post: two to a cell, so a long row keeps its beat.
  if (post !== 'left') rect(ctx, 6, 8, 2, 6, P.stoneLit)
  if (post !== 'right') rect(ctx, 13, 8, 2, 6, P.stoneLit)
  if (post === 'left') {
    rect(ctx, 1, 1, 4, 14, P.stoneLit)
    rect(ctx, 5, 1, 1, 14, P.stoneDark)
    rect(ctx, 1, 15, 4, 1, P.stoneDark)
  }
  if (post === 'right') {
    rect(ctx, 11, 1, 4, 14, P.stoneLit)
    rect(ctx, 10, 1, 1, 14, P.stoneDark)
    rect(ctx, 11, 15, 4, 1, P.stoneDark)
  }
}

function drawRailingStart(ctx: Ctx): void {
  drawRailingPiece(ctx, 'left')
}

function drawRailingMiddle(ctx: Ctx): void {
  drawRailingPiece(ctx, 'none')
}

function drawRailingEnd(ctx: Ctx): void {
  drawRailingPiece(ctx, 'right')
}

// ------------------------ The grounds of a house and of a yard ------------------------
// Sixteen grounds the palette could not build before: the floors, the walls and
// the furniture of a room, and the grounds of a yard. They keep the two rules the
// older grounds keep. A floor is a surface and not a lattice — the tile floor, the
// carpet, the cobbles and the gravel are built out of short marks, so no line of
// one colour runs from one cell into the next. The plank floor is the exception the
// bridge already was: a deck keeps its courses, and eight divides sixteen, so the
// boards run on from cell to cell without ever drawing the edge of a cell. And a
// piece of furniture fills its cell, because a ground is one picture and cannot
// borrow the floor beneath it.

/**
 * Warm boards underfoot, in the plank tones of the palette and not in the wood of a
 * table: a floor is the quiet part of a room, and the furniture has to read against
 * it. Two boards to the cell, eight pixels each, lying across the cell — the seam
 * between them is a shade darker and never black. Eight divides sixteen, so the
 * boards run on from one cell into the next and the edge of a cell never shows. The
 * boards are long: a joint in a cell out of three, not a joint in every cell, because
 * short boards in a staggered row read as a brick wall and not as a floor.
 */
function drawWoodFloor(ctx: Ctx, seed: number): void {
  rect(ctx, 0, 0, ART_TILE, ART_TILE, P.plank)
  for (let board = 0; board < 2; board++) {
    rect(ctx, 0, board * 8, ART_TILE, 1, P.plankDark)
  }
  const random = seeded(seed)
  // Where a board ends: one joint in a cell out of three, moved by the variant. A
  // joint in every cell would cut the boards into bricks, and a floor of bricks is
  // a wall.
  if (random() > 0.66) {
    const board = Math.floor(random() * 2)
    rect(ctx, 2 + Math.floor(random() * 12), board * 8 + 1, 1, 7, P.plankDark)
  }
  // The grain: long dashes along the board, which is what says "wood" at this size.
  for (let i = 0; i < 3; i++) {
    const board = Math.floor(random() * 2)
    const x = 1 + Math.floor(random() * 6)
    const y = board * 8 + 2 + Math.floor(random() * 5)
    rect(ctx, x, y, 5 + Math.floor(random() * 5), 1, i === 2 ? P.plankLit : P.plankDark)
  }
}

/**
 * A checkerboard of eight pixel squares, the two tones close together: a kitchen
 * floor is a checkerboard. The squares are phase-locked to the cell, so the pattern
 * runs on from one cell into the next, and the only marks are short ones — a grout
 * line across the cell would draw the grid of the map over the floor.
 */
function drawTileFloor(ctx: Ctx, seed: number): void {
  rect(ctx, 0, 0, ART_TILE, ART_TILE, P.tileDark)
  rect(ctx, 0, 0, 8, 8, P.tile)
  rect(ctx, 8, 8, 8, 8, P.tile)
  // The light comes from the top left: the top of a light square is lit and its
  // bottom edge sits in shadow. Two short marks to a square, never a line.
  const random = seeded(seed)
  for (const [x, y] of [
    [0, 0],
    [8, 8]
  ]) {
    const shift = Math.floor(random() * 3)
    rect(ctx, x + 1 + shift, y + 1, 4, 1, P.tileLit)
  }
}

/**
 * A dark red carpet with the weave showing: a dash of the dark every four pixels,
 * a row in two, and the odd pixel of the light where the pile catches it. Nothing
 * runs across the cell, so a carpet of two hundred cells is a carpet.
 */
function drawCarpet(ctx: Ctx, seed: number): void {
  rect(ctx, 0, 0, ART_TILE, ART_TILE, P.carpet)
  const random = seeded(seed)
  for (let y = 0; y < ART_TILE; y += 2) {
    const start = (y + Math.floor(random() * 3)) % 4
    for (let x = start; x < ART_TILE; x += 4) {
      rect(ctx, x, y, 2, 1, P.carpetDark)
    }
  }
  for (let i = 0; i < 5; i++) {
    px(ctx, Math.floor(random() * ART_TILE), Math.floor(random() * ART_TILE), P.carpetLit)
  }
}

/**
 * A rectangle that may run off the right edge of the cell and carry on at the
 * left, or the other way round. The courses of a wall are one pattern, and a brick
 * cut by the edge of a cell is a brick that goes on into the cell beside it.
 */
function wrapRect(ctx: Ctx, x: number, y: number, w: number, h: number, colour: string): void {
  rect(ctx, x, y, w, h, colour)
  if (x + w > ART_TILE) rect(ctx, 0, y, x + w - ART_TILE, h, colour)
  if (x < 0) rect(ctx, ART_TILE + x, y, -x, h, colour)
}

/**
 * Brick, two courses to the cell — seven pixels of brick and one of joint — with the
 * joints half a brick out of step from course to course, which is what makes a bond
 * and not a stack. Eight divides sixteen, so the courses run on from one cell into
 * the next: a wall of forty cells is one wall and not forty squares. The joint is
 * the dark of the brick and not a light mortar, and the light on each brick is a
 * short dash and not a band: four light courses to the cell would read as bacon.
 */
function drawBrickWall(ctx: Ctx, seed: number): void {
  rect(ctx, 0, 0, ART_TILE, ART_TILE, P.brick)
  const random = seeded(seed)
  for (let course = 0; course < 2; course++) {
    const top = course * 8
    rect(ctx, 0, top + 7, ART_TILE, 1, P.brickDark)
    const start = course % 2 === 0 ? 0 : 4
    for (let x = start; x < ART_TILE + 8; x += 8) {
      wrapRect(ctx, x + 7, top, 1, 7, P.brickDark)
      wrapRect(ctx, x + 1, top, 4, 1, P.brickLit)
      wrapRect(ctx, x + 4, top + 5, 3, 1, P.brickDark)
    }
  }
  // One brick in a cell is a darker one, so a long wall is not a stamp.
  const course = Math.floor(random() * 2)
  const x = (course % 2 === 0 ? 0 : 4) + 8 * Math.floor(random() * 2)
  wrapRect(ctx, x + 1, course * 8 + 3, 5, 2, P.brickDark)
}

/**
 * The face of a plastered wall: light plaster with the trowel still showing in it.
 * Short dashes only — a course across the cell would draw the grid of the map over
 * the wall, which is the one thing a wall inside a room must not do.
 */
function drawPlasterFace(ctx: Ctx, seed: number): void {
  rect(ctx, 0, 0, ART_TILE, ART_TILE, P.plaster)
  const random = seeded(seed)
  for (let i = 0; i < 5; i++) {
    const x = Math.floor(random() * 12)
    const y = Math.floor(random() * 12)
    rect(ctx, x, y, 2 + Math.floor(random() * 3), 1, P.plasterDark)
  }
  for (let i = 0; i < 3; i++) {
    px(ctx, Math.floor(random() * ART_TILE), Math.floor(random() * ART_TILE), P.plasterDark)
  }
}

/**
 * Light plaster with a timber baseboard along the bottom edge. The baseboard is the
 * side the floor is on, so a room reads as a room and not as a grey box; it is the
 * same cue the old wall gives, and it is what the wall with no baseboard lacks.
 */
function drawPlasterWall(ctx: Ctx, seed: number): void {
  drawPlasterFace(ctx, seed)
  rect(ctx, 0, 12, ART_TILE, 1, P.woodDark)
  rect(ctx, 0, 13, ART_TILE, 2, P.wood)
  rect(ctx, 0, 15, ART_TILE, 1, P.woodDark)
}

/**
 * The north wall of a room: the same plaster and the same baseboard, with a window
 * in the middle — frame, glass, the cross of the glazing bars and the light on the
 * glass. A row of these reads as a wall with windows and not as a row of holes.
 */
function drawWindowWall(ctx: Ctx, seed: number): void {
  drawPlasterWall(ctx, seed)
  rect(ctx, 3, 2, 10, 9, P.woodDark)
  rect(ctx, 4, 3, 8, 7, P.waterLit)
  rect(ctx, 7, 3, 2, 7, P.woodDark)
  rect(ctx, 4, 6, 8, 1, P.woodDark)
  rect(ctx, 5, 4, 2, 2, P.white)
  rect(ctx, 2, 11, 12, 1, P.wood)
}

/**
 * A bed seen from above, filling its cell: the frame and the headboard in the dark
 * of the wood, the sheet, the pillow at the head and the blanket over the feet. The
 * pillow is the part that says "bed" at a glance, so it is the whitest thing here.
 */
function drawBed(ctx: Ctx): void {
  rect(ctx, 0, 0, ART_TILE, ART_TILE, P.woodDark)
  rect(ctx, 1, 4, 14, 11, P.cream)
  // The pillow, narrower than the bed and with its corners taken off, so that it
  // reads as a pillow and not as a white stripe across the cell.
  rect(ctx, 5, 5, 6, 1, P.white)
  rect(ctx, 4, 6, 8, 2, P.white)
  rect(ctx, 5, 8, 6, 1, P.white)
  rect(ctx, 1, 10, 14, 5, P.tunic)
  rect(ctx, 1, 10, 14, 1, P.cream)
}

/**
 * A plate, four pixels across with its corners taken off: at this size that is the
 * shape a plate has, and a disc of five pixels is a flower.
 */
function plateAt(ctx: Ctx, x: number, y: number): void {
  rect(ctx, x + 1, y, 2, 1, P.cream)
  rect(ctx, x, y + 1, 4, 2, P.cream)
  rect(ctx, x + 1, y + 3, 2, 1, P.cream)
}

/**
 * A table seen from above, filling its cell: the top in the wood, lit along the top
 * and the left where the light comes from, the grain of it across the middle, and
 * two plates on it. Two plates, not one — one plate is a stool with something on it.
 */
function drawTable(ctx: Ctx): void {
  rect(ctx, 0, 0, ART_TILE, ART_TILE, P.woodDark)
  rect(ctx, 1, 1, 14, 14, P.wood)
  rect(ctx, 1, 1, 14, 1, P.woodLit)
  rect(ctx, 1, 1, 1, 14, P.woodLit)
  rect(ctx, 2, 8, 12, 1, P.woodDark)
  plateAt(ctx, 3, 3)
  plateAt(ctx, 10, 10)
}

/**
 * A bookcase seen from the front, filling its cell: the case in the dark of the
 * wood, a board under each shelf, and the books standing on the boards in two
 * colours — a row of one colour is a stripe and not a row of books.
 */
function drawShelf(ctx: Ctx, seed: number): void {
  rect(ctx, 0, 0, ART_TILE, ART_TILE, P.woodDark)
  const random = seeded(seed)
  const shelves = [1, 9]
  shelves.forEach((top, index) => {
    rect(ctx, 1, top + 6, 14, 1, P.wood)
    let x = 1
    let book = index
    while (x < ART_TILE - 1) {
      const width = random() > 0.75 ? 1 : 2
      const tall = width === 1 ? 5 : 6
      rect(ctx, x, top + (6 - tall), width, tall, book % 2 === 0 ? P.roof : P.tunic)
      x += width + (random() > 0.7 ? 1 : 0)
      book += 1
    }
  })
}

/**
 * A counter, seen from above and a little from the front: the light top at the back
 * of the cell, its lit edge, and the wood of the front below it, panelled so that it
 * is not a flat block. A bar is a counter with bottles on it; a shop is a counter
 * with a till.
 */
function drawCounter(ctx: Ctx): void {
  rect(ctx, 0, 0, ART_TILE, ART_TILE, P.woodDark)
  rect(ctx, 1, 1, 14, 13, P.wood)
  // The top: a light surface at the back of the cell, its lit front edge, and the
  // shadow that edge lays on the wood below it.
  rect(ctx, 1, 1, 14, 4, P.cream)
  rect(ctx, 1, 5, 14, 1, P.woodLit)
  rect(ctx, 1, 6, 14, 1, P.woodDark)
  // The panels of the front, so the wood below the top is not a flat block.
  rect(ctx, 4, 8, 1, 5, P.woodDark)
  rect(ctx, 11, 8, 1, 5, P.woodDark)
}

/**
 * A chair seen from above: the back at the top of the cell, the seat below it, and
 * the shadow under it. It is the one piece of furniture you can walk through — a
 * room full of solid chairs is a room nobody can cross — so it is drawn open, with
 * the dark of the cell showing between the back and the seat.
 */
function drawChair(ctx: Ctx, seed: number): void {
  rect(ctx, 0, 0, ART_TILE, ART_TILE, P.woodDark)
  // The back, narrower than the seat, with the light on its top edge.
  rect(ctx, 4, 1, 8, 3, P.wood)
  rect(ctx, 4, 1, 8, 1, P.woodLit)
  // The seat, with the dark of the cell showing between it and the back and around
  // it, so the chair reads as a chair and not as a crate with a lid.
  rect(ctx, 2, 6, 12, 6, P.wood)
  // The light on the seat moves a pixel from cell to cell, so a row of chairs is
  // not one stamp — the same trick the grain of a floor plays.
  const shift = Math.floor(seeded(seed)() * 3)
  rect(ctx, 2 + shift, 6, 12 - shift, 1, P.woodLit)
  // The two front legs.
  rect(ctx, 2, 12, 2, 3, P.wood)
  rect(ctx, 12, 12, 2, 3, P.wood)
}

/**
 * A fireplace of brick with the fire lit: the surround in the brick, its courses in
 * the dark, the opening black, and the flame in the two oranges of the palette —
 * wide at the bottom and narrow at the top, which is the shape a flame has.
 */
function drawFireplace(ctx: Ctx): void {
  rect(ctx, 0, 0, ART_TILE, ART_TILE, P.brick)
  for (let course = 0; course < 4; course++) {
    const top = course * 4
    rect(ctx, 0, top + 3, ART_TILE, 1, P.brickDark)
    rect(ctx, course % 2 === 0 ? 5 : 11, top, 1, 3, P.brickDark)
  }
  rect(ctx, 3, 5, 10, 10, P.brickDark)
  rect(ctx, 5, 11, 6, 3, P.orange)
  rect(ctx, 6, 8, 4, 3, P.orange)
  rect(ctx, 7, 6, 2, 2, P.gold)
  rect(ctx, 7, 9, 2, 2, P.gold)
}

/**
 * A disc that goes on into the cell beside it: drawn at the cell and at the eight
 * cells around it, so the part of it that falls outside this cell arrives from the
 * cell beside it. A stone or a tuft cut by the edge of a cell is a stone or a tuft,
 * and a yard of them shows no grid.
 */
function wrapDisc(ctx: Ctx, cx: number, cy: number, radius: number, colour: string): void {
  for (const dx of [-ART_TILE, 0, ART_TILE]) {
    for (const dy of [-ART_TILE, 0, ART_TILE]) {
      disc(ctx, cx + dx, cy + dy, radius, colour)
    }
  }
}

/** The same for a single pixel: the light on a stone that straddles two cells. */
function wrapPx(ctx: Ctx, x: number, y: number, colour: string): void {
  for (const dx of [-ART_TILE, 0, ART_TILE]) {
    for (const dy of [-ART_TILE, 0, ART_TILE]) {
      px(ctx, x + dx, y + dy, colour)
    }
  }
}

/**
 * One cobble: the stone, and the light on its top left. The stone on the edge of the
 * cell keeps one pixel of light only, so that the two cells that share it cannot
 * disagree about how bright it is.
 */
function cobbleAt(ctx: Ctx, cx: number, cy: number, radius: number, lit: number): void {
  wrapDisc(ctx, cx, cy, radius, P.cobble)
  wrapPx(ctx, cx - 1, cy - 1, P.cobbleLit)
  if (lit > 1) wrapPx(ctx, cx, cy - 1, P.cobbleLit)
}

/**
 * Round stones set in the dark, warm where the stone floor is cold. The pattern has
 * a period of eight pixels, so it runs on from cell to cell; what changes from cell
 * to cell is only the light on the stones, which is enough that a yard of them is
 * not one stamp.
 */
function drawCobbles(ctx: Ctx, seed: number): void {
  rect(ctx, 0, 0, ART_TILE, ART_TILE, P.cobbleDark)
  const random = seeded(seed)
  const stones: Array<[number, number]> = [
    [4, 4],
    [12, 4],
    [0, 12],
    [8, 12]
  ]
  for (const [x, y] of stones) {
    // The stone on the edge of the cell keeps one pixel of light, so that the two
    // cells that share it cannot disagree about how bright it is.
    const lit = x === 0 ? 1 : 1 + Math.floor(random() * 2)
    cobbleAt(ctx, x, y, 3, lit)
  }
}

/**
 * Pale gravel: a light base with the chips in it, each one a dash of the dark with a
 * pixel of the light above it. Nothing lines up from cell to cell, so a yard of it
 * is a yard and not a stamp.
 */
function drawGravel(ctx: Ctx, seed: number): void {
  rect(ctx, 0, 0, ART_TILE, ART_TILE, P.gravel)
  const random = seeded(seed)
  for (let i = 0; i < 12; i++) {
    const x = 1 + Math.floor(random() * (ART_TILE - 3))
    const y = 1 + Math.floor(random() * (ART_TILE - 3))
    rect(ctx, x, y, 2, 1, P.gravelDark)
    px(ctx, x, y - 1, P.gravelLit)
  }
  for (let i = 0; i < 6; i++) {
    px(ctx, Math.floor(random() * ART_TILE), Math.floor(random() * ART_TILE), P.gravelDark)
  }
}

/**
 * A clipped hedge: a block of the dark green with the tufts of it in the green and
 * the light on the top of every tuft. There is no line along the edge of the cell —
 * a hedge ten cells long would show ten lines, which is the grid of the map drawn
 * over the hedge — so the block reads as one hedge and the light comes off the
 * leaves instead of off a border. The tufts are round and half a tuft out of step
 * from row to row, because square tufts in a row read as a green brick wall. The
 * greens are the season's, so a hedge in autumn is a hedge in autumn.
 */
function drawHedge(ctx: Ctx, seed: number): void {
  rect(ctx, 0, 0, ART_TILE, ART_TILE, P.leafDark)
  const random = seeded(seed)
  for (let row = 0; row < 4; row++) {
    for (let col = 0; col < 4; col++) {
      const x = col * 4 + (row % 2 === 0 ? 1 : 3)
      const y = row * 4 + 2
      wrapDisc(ctx, x, y, 1, P.leaf)
      wrapPx(ctx, x - 1, y - 1, P.grassLit)
    }
  }
  // A few leaves of the dark, inside the cell, so two cells are not the same hedge.
  for (let i = 0; i < 4; i++) {
    px(ctx, 2 + Math.floor(random() * 12), 2 + Math.floor(random() * 12), P.leafDark)
  }
}

/**
 * A picket fence on a lawn of its own — a ground is one picture and cannot borrow
 * the ground beneath it, the way the railing is drawn on stone. Two rails across the
 * cell and a post every eight pixels, so a run of them reads as a fence and not as a
 * row of posts.
 */
function drawFence(ctx: Ctx): void {
  rect(ctx, 0, 0, ART_TILE, ART_TILE, P.grass)
  for (const y of [4, 10]) {
    rect(ctx, 0, y, ART_TILE, 2, P.wood)
    rect(ctx, 0, y, ART_TILE, 1, P.woodLit)
    rect(ctx, 0, y + 2, ART_TILE, 1, P.woodDark)
  }
  for (const x of [2, 10]) {
    rect(ctx, x, 1, 3, 14, P.wood)
    rect(ctx, x, 1, 1, 14, P.woodLit)
    rect(ctx, x + 2, 1, 1, 14, P.woodDark)
  }
}

// The signature grounds of a scenario: the fire a hell is made of, the aftermath of
// it, the winter places, the crystal of a wizard's castle, the board of a cyber
// world, the pale of a dream, the flooded field of a river and the floor of an
// infernal room. They are appended after every ground that came before, so the
// number written into an old map still means what it meant.

/**
 * A lake of fire. The melt is the base and the cooled crust floats on it as plates
 * of their own size, at a place of their own in every cell: the melt runs on from
 * cell to cell, so the lake is one lake, and a plate is an island in it. A plate
 * that kept to the same spot in every cell would read as a lattice. The bright of
 * the melt moves a pixel with the frame: a field of it that stood still would be a
 * red floor with a pattern on it.
 */
function drawLava(ctx: Ctx, seed: number, frame = 0): void {
  rect(ctx, 0, 0, ART_TILE, ART_TILE, P.lava)
  const random = seeded(seed)
  const plates = 2 + Math.floor(random() * 2)
  for (let i = 0; i < plates; i++) {
    // Three pixels in from the edge at least, so a plate never leans on the edge of
    // its cell and never draws a seam with the cell beside it.
    const radius = 1 + Math.floor(random() * 2)
    const x = 3 + Math.floor(random() * (ART_TILE - 6))
    const y = 3 + Math.floor(random() * (ART_TILE - 6))
    disc(ctx, x, y, radius, P.lavaDark)
  }
  // The hot of the melt, at three places of its own in every cell, each a pixel
  // further along with the frame: a fixed place would draw a dotted line every
  // sixteen pixels, which is the grid of the map in another dress. Every dash stays
  // short and inside the cell, so no line runs out of it either.
  for (let i = 0; i < 3; i++) {
    const width = 2 + Math.floor(random() * 2)
    const x = 1 + Math.floor(random() * (ART_TILE - width - 2)) + frame
    const y = 1 + Math.floor(random() * (ART_TILE - 2))
    rect(ctx, x, y, width, 1, P.lavaLit)
  }
  for (let i = 0; i < 3; i++) {
    px(ctx, 1 + Math.floor(random() * 14), 1 + Math.floor(random() * 14), P.lavaDark)
  }
}

/**
 * A field of cinders: the warm charcoal of a fire that has gone out, with the
 * sparks still in it. The sparks swap with the frame, so the field glows unevenly
 * instead of blinking all at once.
 */
function drawEmbers(ctx: Ctx, seed: number, frame = 0): void {
  rect(ctx, 0, 0, ART_TILE, ART_TILE, P.ember)
  const random = seeded(seed)
  // Lumps of cinder: two pixels of ink each, never in a row with the next one.
  for (let i = 0; i < 3; i++) {
    rect(ctx, 1 + Math.floor(random() * 12), 1 + Math.floor(random() * 14), 2, 1, P.ink)
  }
  // The sparks at a place of their own in every cell, and each pair swapping its two
  // colours with the frame: a constellation fixed in every cell is a pattern, and a
  // cinder field has no pattern in it.
  const sparks = 4 + Math.floor(random() * 2)
  for (let i = 0; i < sparks; i++) {
    const x = 1 + Math.floor(random() * 13)
    const y = 1 + Math.floor(random() * 14)
    const hot = (i + frame) % 2 === 0
    px(ctx, x, y, hot ? P.lavaLit : P.lava)
    px(ctx, x + 1, y, hot ? P.lava : P.lavaLit)
  }
}

/**
 * The ground a fire leaves: charred earth with the cracks of the heat in it and the
 * dust of the ash that has settled. It is the quiet version of the embers, and the
 * ground to paint a burnt field with.
 */
function drawScorched(ctx: Ctx, seed: number): void {
  rect(ctx, 0, 0, ART_TILE, ART_TILE, P.ember)
  const random = seeded(seed)
  // Two cracks, each an elbow of two short runs: a crack that reached the edge of
  // the cell would draw the grid of the map over the field.
  for (let i = 0; i < 2; i++) {
    const x = 2 + Math.floor(random() * 9)
    const y = 2 + Math.floor(random() * 7)
    rect(ctx, x, y, 1, 3, P.ink)
    rect(ctx, x, y + 2, 3, 1, P.ink)
  }
  // The ash: a patch of the dark with the pale of it above, and a dusting of the
  // pale on its own. Five marks, scattered, none of them a line.
  for (let i = 0; i < 2; i++) {
    const x = 1 + Math.floor(random() * 12)
    const y = 1 + Math.floor(random() * 13)
    rect(ctx, x, y, 2, 1, P.ashDark)
    px(ctx, x, y - 1, P.ash)
  }
  for (let i = 0; i < 3; i++) {
    px(ctx, 1 + Math.floor(random() * 14), 1 + Math.floor(random() * 14), P.ash)
  }
}

/**
 * Ash: the pale grey that settles on a burnt place, in soft drifts with the light
 * of the dust on their top edge. It is the one pale grey ground that is not a
 * pavement: the drifts have no chips and no joints in them.
 */
function drawAsh(ctx: Ctx, seed: number): void {
  rect(ctx, 0, 0, ART_TILE, ART_TILE, P.ash)
  const random = seeded(seed)
  for (let i = 0; i < 5; i++) {
    const x = 1 + Math.floor(random() * 11)
    const y = 2 + Math.floor(random() * 12)
    const w = 3 + Math.floor(random() * 3)
    rect(ctx, x, y, w, 1, P.ashDark)
    px(ctx, x, y - 1, P.ashLit)
  }
  for (let i = 0; i < 6; i++) {
    px(ctx, Math.floor(random() * ART_TILE), Math.floor(random() * ART_TILE), P.ashDark)
  }
  for (let i = 0; i < 3; i++) {
    px(ctx, Math.floor(random() * ART_TILE), Math.floor(random() * ART_TILE), P.ashLit)
  }
}

/**
 * A frozen lake: the pale blue of the ice over the deeper blue of the water it was.
 * The dark of the water shows in a patch or two of its own in every cell, so the
 * sheet is one sheet of ice with the depth under it; the cracks and the glints are
 * short on purpose, because a fracture that ran from cell to cell would draw the
 * grid of the map on the ice.
 */
function drawIce(ctx: Ctx, seed: number): void {
  rect(ctx, 0, 0, ART_TILE, ART_TILE, P.ice)
  const random = seeded(seed)
  // The water that is still visible under the sheet, where it is thin.
  const deep = 1 + Math.floor(random() * 2)
  for (let i = 0; i < deep; i++) {
    const radius = 1 + Math.floor(random() * 2)
    disc(
      ctx,
      3 + Math.floor(random() * (ART_TILE - 6)),
      3 + Math.floor(random() * (ART_TILE - 6)),
      radius,
      P.iceDark
    )
  }
  // A fracture: an elbow of two short runs, and the glint of the light on it.
  const x = 2 + Math.floor(random() * 8)
  const y = 2 + Math.floor(random() * 6)
  rect(ctx, x, y, 4, 1, P.iceDark)
  rect(ctx, x + 3, y, 1, 3, P.iceDark)
  rect(ctx, 3, 6, 2, 1, P.iceLit)
  rect(ctx, 9, 14, 3, 1, P.iceLit)
  for (let i = 0; i < 2; i++) {
    px(ctx, 1 + Math.floor(random() * 14), 1 + Math.floor(random() * 14), P.iceLit)
  }
}

/**
 * The field the snow weather falls on: nearly white, with the blue of the shadow
 * under every drift and a fleck of the ice in it. It takes no season and no sun,
 * which is what makes it a winter place rather than a pale lawn.
 */
function drawSnow(ctx: Ctx, seed: number): void {
  rect(ctx, 0, 0, ART_TILE, ART_TILE, P.snow)
  const random = seeded(seed)
  for (let i = 0; i < 5; i++) {
    const x = 1 + Math.floor(random() * 10)
    const y = 2 + Math.floor(random() * 12)
    const w = 3 + Math.floor(random() * 4)
    rect(ctx, x, y, w, 1, P.snowDark)
    px(ctx, x + 1, y - 1, P.white)
  }
  // A fleck of the sky in the snow, and the sparkle of the light on the crust.
  for (let i = 0; i < 3; i++) {
    px(ctx, Math.floor(random() * ART_TILE), Math.floor(random() * ART_TILE), P.ice)
  }
  for (let i = 0; i < 2; i++) {
    px(ctx, Math.floor(random() * ART_TILE), Math.floor(random() * ART_TILE), P.white)
  }
}

/** A diamond of whole pixels: one facet of a crystal, or one shard of it. */
function diamondAt(ctx: Ctx, cx: number, cy: number, radius: number, colour: string): void {
  for (let y = -radius; y <= radius; y++) {
    const half = radius - Math.abs(y)
    rect(ctx, cx - half, cy + y, half * 2 + 1, 1, colour)
  }
}

/**
 * The floor of a wizard's castle: a dark bed of rock with the facets of the crystal
 * set in it, each one lit on its top left and dark on its underside. The facets are
 * diamonds, not tiles, so a hall of it is a floor of stones and not a chessboard.
 */
function drawCrystalFloor(ctx: Ctx, seed: number): void {
  rect(ctx, 0, 0, ART_TILE, ART_TILE, P.crystalDark)
  const random = seeded(seed)
  const facets = 2 + Math.floor(random() * 2)
  for (let i = 0; i < facets; i++) {
    // The facet is set at a place of its own and kept a pixel clear of the edge of
    // the cell: a hall of one facet repeated is a mosaic of stamps. Two of them fill
    // the cell the way a floor of cut stone does, and the third is a shard.
    const radius = 2 + Math.floor(random() * 2)
    const x = 2 + radius + Math.floor(random() * (ART_TILE - 2 * radius - 2))
    const y = 2 + radius + Math.floor(random() * (ART_TILE - 2 * radius - 2))
    diamondAt(ctx, x, y, radius, P.crystal)
    // The light of a facet is on the row above its point, two pixels in from the
    // left: the same side the sun is on in every other drawing of the program.
    px(ctx, x - radius + 1, y - 1, P.crystalLit)
    if (radius > 1) px(ctx, x - radius + 2, y, P.crystalLit)
  }
  for (let i = 0; i < 3; i++) {
    px(ctx, 1 + Math.floor(random() * 14), 1 + Math.floor(random() * 14), P.crystalLit)
  }
}

/**
 * The board of a machine: a dark green-black with the traces of it in the neon and
 * the pads at their ends. A trace is an elbow that stays inside its cell — a bus
 * that ran across the cell edge would draw the grid of the map over the board —
 * and it is turned a different way from cell to cell, so a floor of it reads as a
 * circuit and not as a woven mat.
 */
function drawCircuitFloor(ctx: Ctx, seed: number): void {
  rect(ctx, 0, 0, ART_TILE, ART_TILE, P.circuit)
  const random = seeded(seed)
  const across = random() > 0.5
  const x = 2 + Math.floor(random() * 5)
  const y = 2 + Math.floor(random() * 5)
  const len = 4 + Math.floor(random() * 4)
  const farX = across ? x + len : x
  const farY = across ? y : y + len
  // The trace, then its other leg, and a pad at each end of it.
  rect(ctx, x, y, across ? len : 1, across ? 1 : len, P.circuitLit)
  rect(ctx, farX, farY, across ? 1 : len, across ? len : 1, P.circuitLit)
  disc(ctx, x, y, 1, P.circuitGlow)
  px(ctx, x, y, P.circuitLit)
  disc(ctx, farX, farY, 1, P.circuitGlow)
  px(ctx, farX, farY, P.circuitLit)
  // Two solder points of the same trace, so the cell is not one clean elbow.
  px(ctx, 1 + Math.floor(random() * 14), 1 + Math.floor(random() * 14), P.circuitLit)
}

/**
 * The floor of a dream: a lavender so pale it is almost paper, with a swirl of its
 * shadow in it and one sparkle of gold. It is the lightest ground in the palette
 * and the only one that looks like it might not hold your weight.
 */
function drawCloudFloor(ctx: Ctx, seed: number, frame = 0): void {
  rect(ctx, 0, 0, ART_TILE, ART_TILE, P.cloud)
  const random = seeded(seed)
  // A swirl: five pixels that rise and fall again, a pixel at a time.
  const x = 2 + Math.floor(random() * 6)
  const y = 3 + Math.floor(random() * 8)
  const rise = [0, -1, -1, 0, 1]
  rise.forEach((dy, i) => px(ctx, x + i, y + dy, P.cloudDark))
  px(ctx, x + 6, y + 1, P.cloudDark)
  // The light on the top of the cloud, and the sparkle that says it is a dream.
  const shift = frame
  rect(ctx, 3 + shift, 13, 3, 1, P.white)
  rect(ctx, 10 - shift, 1, 2, 1, P.white)
  px(ctx, 9 + Math.floor(random() * 5), 6 + Math.floor(random() * 6), P.gold)
}

/**
 * The flooded field of a river: an olive ground with the pools of the mud in it, a
 * blade or two of the scum on top and one sheen where the water stands. The pools
 * are round and at a place of their own in every cell, which is how a flooded field
 * is: one wet field with the water standing in it here and not there.
 */
function drawMarsh(ctx: Ctx, seed: number): void {
  rect(ctx, 0, 0, ART_TILE, ART_TILE, P.marsh)
  const random = seeded(seed)
  const pools = 2 + Math.floor(random() * 2)
  for (let i = 0; i < pools; i++) {
    const radius = 1 + Math.floor(random() * 2)
    disc(
      ctx,
      3 + Math.floor(random() * (ART_TILE - 6)),
      3 + Math.floor(random() * (ART_TILE - 6)),
      radius,
      P.marshDark
    )
  }
  // The reeds of the field: two or three pixels of the pale, standing, never a run.
  for (let i = 0; i < 4; i++) {
    const x = 1 + Math.floor(random() * 14)
    const y = 2 + Math.floor(random() * 11)
    rect(ctx, x, y, 1, 2 + (i % 2), P.marshLit)
  }
  // One sheen of standing water, and the fleck of the light on it.
  const x = 2 + Math.floor(random() * 10)
  const y = 2 + Math.floor(random() * 11)
  rect(ctx, x, y, 3, 1, P.waterLit)
  px(ctx, x + 3, y, P.marshDark)
}

/**
 * A bed of reeds along the water: the stems in the two greens of the season, with
 * the head of the seed in the brown of the wood. The water is the base, because a
 * ground is one picture and cannot borrow the water beneath it, and the bed blocks
 * the way like the hedge does.
 */
function drawReeds(ctx: Ctx, seed: number): void {
  rect(ctx, 0, 0, ART_TILE, ART_TILE, P.water)
  const random = seeded(seed)
  // Four or five stems of different heights, at a place of their own in every cell:
  // a bed of reeds is what grew there, not a row and a copy of the row.
  const stems = 4 + Math.floor(random() * 2)
  for (let i = 0; i < stems; i++) {
    const x = 1 + Math.floor(random() * 13)
    const top = 1 + Math.floor(random() * 4)
    // Five to twelve pixels of stem, and never past the bottom of the cell: a reed
    // that ended outside it would be a reed the cell next door grew.
    const height = 5 + Math.floor(random() * Math.min(8, 11 - top))
    const lean = random() > 0.7 ? 1 : 0
    rect(ctx, x, top, 1, height, P.leafDark)
    rect(ctx, x + lean, top + 2, 1, height - 3, P.leaf)
    if (height > 9) rect(ctx, x + lean, top + 1, 2, 1, P.woodDark)
  }
  // A shadow of the bed on the water, under the stems: two short marks, because a
  // line along the bottom would be the edge of the cell.
  rect(ctx, 1 + Math.floor(random() * 8), 14, 3, 1, P.leafDark)
  rect(ctx, 2 + Math.floor(random() * 9), 15, 4, 1, P.leafDark)
}

/**
 * The floor of an infernal room: flesh, warm and greasy, marbled with the pale of
 * the fat and creased where the dark runs through it. It is a floor and not a
 * wound, so the marbling is drawn the way marble is drawn — three lengths of the
 * pale, each with a turn in it, none of them reaching the edge of the cell.
 */
function drawFlesh(ctx: Ctx, seed: number): void {
  rect(ctx, 0, 0, ART_TILE, ART_TILE, P.flesh)
  const random = seeded(seed)
  // The marbling, one length to a band of the cell: three marks that all landed in
  // the top half would leave the bottom of the floor a slab of plain pink.
  const bands: Array<[number, number]> = [
    [2, 4],
    [7, 9],
    [11, 13]
  ]
  for (const [top, bottom] of bands) {
    const x = 1 + Math.floor(random() * 6)
    const y = top + Math.floor(random() * (bottom - top))
    const w = 4 + Math.floor(random() * 3)
    rect(ctx, x, y, w, 1, P.cream)
    px(ctx, x + w, y + 1, P.cream)
  }
  // The creases: the dark of the flesh, in short runs that follow the marbling.
  for (let i = 0; i < 3; i++) {
    const x = 2 + Math.floor(random() * 10)
    const y = 1 + Math.floor(random() * 13)
    rect(ctx, x, y, 2 + Math.floor(random() * 2), 1, P.fleshDark)
  }
  // The grease: the light on the top of it, at two places.
  for (let i = 0; i < 2; i++) {
    px(ctx, 2 + Math.floor(random() * 12), 2 + Math.floor(random() * 12), P.fleshLit)
  }
}

/**
 * The drawing of every ground. The index is the position in TILES, and the list is
 * exported so a test can prove that no ground is left without a drawing: `tileImage`
 * falls back to the grass when one is missing, and a ground that silently turns into
 * a lawn is the kind of bug nobody notices until a map is finished.
 */
export const TILE_DRAWINGS: Array<(ctx: Ctx, seed: number, frame?: number) => void> = [
  drawGrass,
  drawTallGrass,
  drawPath,
  drawSand,
  drawWater,
  drawStone,
  drawWall,
  drawTree,
  drawFlowers,
  drawRoof,
  drawBridge,
  drawBush,
  drawRock,
  drawSoil,
  drawAsphalt,
  drawSidewalk,
  drawWall2,
  drawBrownRock,
  drawDarkRock,
  drawWhiteRock,
  drawRailingStart,
  drawRailingMiddle,
  drawRailingEnd,
  drawCliffFace,
  drawCliffBones,
  drawCliffFossils,
  // The grounds of a house and of a yard, in the order TILES holds them.
  drawWoodFloor,
  drawTileFloor,
  drawCarpet,
  drawBrickWall,
  drawPlasterWall,
  drawWindowWall,
  drawBed,
  drawTable,
  drawShelf,
  drawCounter,
  drawChair,
  drawFireplace,
  drawCobbles,
  drawGravel,
  drawHedge,
  drawFence,
  // The signature grounds of a scenario, in the order TILES holds them: the fire of
  // the inferno, its aftermath, the winter, the castle, the machine, the dream, the
  // river and the infernal room.
  drawLava,
  drawEmbers,
  drawScorched,
  drawAsh,
  drawIce,
  drawSnow,
  drawCrystalFloor,
  drawCircuitFloor,
  drawCloudFloor,
  drawMarsh,
  drawReeds,
  drawFlesh
]

// ------------------------------- The seasons ---------------------------------
// The palette stays what it is; what changes is which greens the living things
// are drawn with. Five inks move with the season, and a drawing is recoloured
// once, when it is made, and then cached, so a summer map costs nothing at run
// time. The colours themselves live in palette.ts, with all the others.

const SEASON_NAMES_IN_PALETTE = ['grass', 'grassDark', 'grassLit', 'leaf', 'leafDark'] as const

/** The colour of the lawn in a season, for the lines the renderer draws itself. */
export function seasonColour(
  season: Season,
  name: (typeof SEASON_NAMES_IN_PALETTE)[number]
): string {
  return SEASON_GREENS[season][name]
}

/**
 * Paints a finished drawing with the colours of another season. Only the five
 * inks above move: the browns, the stones, the water and the people are what
 * they were, so a summer village is a summer lawn and not a colour filter.
 */
function recolour(canvas: HTMLCanvasElement, season: Season): void {
  if (season === 'spring') return
  const ctx = canvas.getContext('2d')
  if (!ctx) return
  const image = ctx.getImageData(0, 0, canvas.width, canvas.height)
  const data = image.data
  const swap = SEASON_GREENS[season]
  // The five colours by their bytes, so the loop is a lookup and not a compare.
  const table = new Map<number, [number, number, number]>()
  for (const name of SEASON_NAMES_IN_PALETTE) {
    const from = P[name]
    const to = swap[name]
    table.set(
      (Number.parseInt(from.slice(1, 3), 16) << 16) |
        (Number.parseInt(from.slice(3, 5), 16) << 8) |
        Number.parseInt(from.slice(5, 7), 16),
      [
        Number.parseInt(to.slice(1, 3), 16),
        Number.parseInt(to.slice(3, 5), 16),
        Number.parseInt(to.slice(5, 7), 16)
      ]
    )
  }
  for (let i = 0; i < data.length; i += 4) {
    if (data[i + 3] === 0) continue
    const hit = table.get((data[i] << 16) | (data[i + 1] << 8) | data[i + 2])
    if (!hit) continue
    data[i] = hit[0]
    data[i + 1] = hit[1]
    data[i + 2] = hit[2]
  }
  ctx.putImageData(image, 0, 0)
}

/** How many different drawings each ground has. */
export const TILE_VARIANTS = 6

const tileCache = new Map<string, HTMLCanvasElement>()

/**
 * The drawing of a ground. `variant` picks one of a few versions of the same
 * ground: without it a lawn of forty tiles is the same tile forty times.
 */
export function tileImage(
  value: number,
  variant = 0,
  frame = 0,
  season: Season = 'spring'
): HTMLCanvasElement {
  const key = `${value}:${variant}:${frame}:${season}`
  const cached = tileCache.get(key)
  if (cached) return cached
  const draw = TILE_DRAWINGS[value] ?? drawGrass
  const { canvas, ctx } = canvasOf(ART_TILE, ART_TILE)
  draw(ctx, value * 31 + variant * 7 + 1, frame)
  recolour(canvas, season)
  tileCache.set(key, canvas)
  return canvas
}

/**
 * Which variant belongs to a cell. A small hash, not a random number: the map
 * has to look the same every time it is drawn, and after a reload.
 */
export function tileVariantAt(col: number, row: number): number {
  let hash = (col * 374761393 + row * 668265263) | 0
  hash = Math.imul(hash ^ (hash >>> 13), 1274126177) | 0
  return Math.abs(hash) % TILE_VARIANTS
}

// --------------------------------- Characters ---------------------------------

function drawHero(ctx: Ctx, direction: Direction, step: number): void {
  const feet = CHARACTER_FEET.hero
  const liftLeft = step === 1 ? 1 : 0
  const liftRight = step === 2 ? 1 : 0

  // From the side a person is drawn again, not narrowed: the face is on the
  // leading edge, one eye, a nose, and the hair at the back of the head.
  if (direction === 'left') {
    rect(ctx, 5, 18 - liftLeft, 2, 5, P.tunicDark)
    rect(ctx, 9, 18 - liftRight, 2, 5, P.tunicDark)
    rect(ctx, 5, 22 - liftLeft, 2, 2, P.ink)
    rect(ctx, 9, 22 - liftRight, 2, 2, P.ink)
    rect(ctx, 5, 10, 6, 7, P.tunic)
    rect(ctx, 5, 15, 6, 1, P.tunicDark)
    rect(ctx, 4, 11, 2, 4, P.skin)
    rect(ctx, 4, 4, 5, 6, P.skin)
    rect(ctx, 4, 1, 5, 3, P.ink)
    rect(ctx, 7, 3, 2, 4, P.ink)
    px(ctx, 5, 7, P.ink)
    px(ctx, 3, 7, P.skin)
    return
  }

  rect(ctx, feet.x, 18 - liftLeft, 2, 5, P.tunicDark)
  rect(ctx, feet.x + 4, 18 - liftRight, 2, 5, P.tunicDark)
  rect(ctx, feet.x, 22 - liftLeft, 2, 2, P.ink)
  rect(ctx, feet.x + 4, 22 - liftRight, 2, 2, P.ink)

  rect(ctx, 4, 10, 8, 7, P.tunic)
  // The light comes from the top left: the right column of the tunic is the
  // side in shadow, and the hem under the belt is the same shade.
  rect(ctx, 11, 10, 1, 5, P.tunicDark)
  rect(ctx, 4, 15, 8, 1, P.tunicDark)
  rect(ctx, 2, 11, 2, 4, P.skin)
  rect(ctx, 12, 11, 2, 4, P.skin)
  // The shadow the arms throw on the tunic, one pixel under each sleeve.
  px(ctx, 4, 11, P.tunicDark)
  px(ctx, 11, 11, P.tunicDark)

  rect(ctx, 5, 4, 6, 6, P.skin)
  rect(ctx, 4, 1, 8, 3, P.ink)
  rect(ctx, 4, 4, 1, 2, P.ink)
  rect(ctx, 11, 4, 1, 2, P.ink)

  if (direction === 'up') {
    // From behind: hair, no face.
    rect(ctx, 5, 4, 6, 6, P.ink)
  } else {
    px(ctx, 6, 7, P.ink)
    px(ctx, 9, 7, P.ink)
  }
}

function drawFarmer(ctx: Ctx, direction: Direction, step: number): void {
  const feet = CHARACTER_FEET.farmer
  const liftLeft = step === 1 ? 1 : 0
  const liftRight = step === 2 ? 1 : 0

  if (direction === 'left') {
    rect(ctx, 5, 18 - liftLeft, 2, 5, P.shirt)
    rect(ctx, 9, 18 - liftRight, 2, 5, P.shirt)
    rect(ctx, 5, 22 - liftLeft, 2, 2, P.ink)
    rect(ctx, 9, 22 - liftRight, 2, 2, P.ink)
    rect(ctx, 5, 10, 6, 7, P.shirt)
    rect(ctx, 4, 11, 2, 4, P.skin)
    rect(ctx, 4, 5, 5, 5, P.skin)
    // A hat from the side: the brim sticks out in front of the face.
    rect(ctx, 2, 3, 10, 1, P.sand)
    rect(ctx, 4, 1, 6, 2, P.sand)
    px(ctx, 5, 7, P.ink)
    px(ctx, 3, 7, P.skin)
    return
  }

  rect(ctx, feet.x, 18 - liftLeft, 2, 5, P.shirt)
  rect(ctx, feet.x + 4, 18 - liftRight, 2, 5, P.shirt)
  rect(ctx, feet.x, 22 - liftLeft, 2, 2, P.ink)
  rect(ctx, feet.x + 4, 22 - liftRight, 2, 2, P.ink)

  rect(ctx, 4, 10, 8, 7, P.shirt)
  rect(ctx, 11, 10, 1, 6, P.ink)
  rect(ctx, 2, 11, 2, 4, P.skin)
  rect(ctx, 12, 11, 2, 4, P.skin)

  rect(ctx, 5, 5, 6, 5, P.skin)
  rect(ctx, 3, 3, 10, 2, P.sand)
  rect(ctx, 5, 1, 6, 2, P.sand)
  // The brim shades the face: the only ink the skin ever needs.
  rect(ctx, 5, 5, 6, 1, P.ink)

  if (direction !== 'up') {
    px(ctx, 6, 7, P.ink)
    px(ctx, 9, 7, P.ink)
  }
}

function drawMage(ctx: Ctx, direction: Direction, step: number): void {
  const feet = CHARACTER_FEET.mage
  const hem = step === 0 ? 0 : 1

  if (direction === 'left') {
    const back = step === 1 ? 1 : 0
    rect(ctx, 4, 10, 8, 8, P.robe)
    rect(ctx, 3, 17, 10, 6 - hem, P.robe)
    rect(ctx, 3, 22 - hem, 10, 2, P.robeLit)
    rect(ctx, 5 + back, 21, 2, 2, P.ink)
    rect(ctx, 9 - back, 21, 2, 2, P.ink)
    rect(ctx, 3, 11, 2, 5, P.skin)
    rect(ctx, 4, 5, 5, 5, P.skin)
    // The hood comes down over the back of the head and leaves the face out.
    rect(ctx, 4, 1, 6, 3, P.robe)
    rect(ctx, 8, 3, 2, 5, P.robe)
    rect(ctx, 4, 3, 1, 1, P.robeLit)
    px(ctx, 5, 7, P.ink)
    px(ctx, 3, 7, P.skin)
    return
  }

  rect(ctx, 4, 10, 8, 8, P.robe)
  rect(ctx, 3, 17, 10, 6 - hem, P.robe)
  rect(ctx, 3, 22 - hem, 10, 2, P.robeLit)
  rect(ctx, feet.x + 1, 21, 2, 2, P.ink)
  rect(ctx, feet.x + 5, 21, 2, 2, P.ink)

  rect(ctx, 2, 11, 2, 5, P.skin)
  rect(ctx, 12, 11, 2, 5, P.skin)

  rect(ctx, 5, 5, 6, 5, P.skin)
  rect(ctx, 3, 3, 10, 2, P.robe)
  rect(ctx, 5, 1, 6, 2, P.robe)
  rect(ctx, 3, 3, 10, 1, P.robeLit)

  if (direction !== 'up') {
    px(ctx, 6, 7, P.ink)
    px(ctx, 9, 7, P.ink)
  }
}

function drawCat(ctx: Ctx, _direction: Direction, step: number): void {
  const tail = step === 0 ? 0 : 1

  rect(ctx, 4, 17, 8, 6, P.orange)
  rect(ctx, 4, 17, 8, 1, P.orangeDark)
  rect(ctx, 4, 20, 8, 1, P.orangeDark)
  rect(ctx, 6, 18, 4, 2, P.white)
  rect(ctx, 12, 14 + tail, 2, 7, P.orange)

  rect(ctx, 4, 11, 8, 6, P.orange)
  rect(ctx, 4, 9, 2, 2, P.orange)
  rect(ctx, 10, 9, 2, 2, P.orange)
  rect(ctx, 4, 11, 8, 1, P.orangeDark)
  px(ctx, 6, 13, P.ink)
  px(ctx, 9, 13, P.ink)
  px(ctx, 7, 15, P.orangeDark)
}

/**
 * A cow: a dark hairline over a white body, two black ears at the sides of the
 * head, a pink snout and four black hooves. Facing away it is a rump and a tail,
 * which is what tells it from the sheep it is not.
 *
 * Three colours, so the spots are ink like the ears and the hooves: a cow read
 * at sixteen pixels needs its ears, its snout and its spots, not shading.
 */
function drawCow(ctx: Ctx, direction: Direction, step: number): void {
  // The whole animal rises and falls by a pixel; the hooves stay where they are,
  // because a cow that hops is a rabbit.
  const bob = step === 0 ? 0 : 1
  if (direction === 'up') {
    // The rump from behind: the back, one spot, the tail over it, the ears over
    // the top and the hind hooves under it.
    rect(ctx, 3, 13 + bob, 10, 9, P.white)
    rect(ctx, 3, 13 + bob, 10, 1, P.ink)
    rect(ctx, 4, 15 + bob, 4, 3, P.ink)
    rect(ctx, 8, 18 + bob, 1, 4, P.ink)
    rect(ctx, 4, 12 + bob, 2, 1, P.ink)
    rect(ctx, 10, 12 + bob, 2, 1, P.ink)
    rect(ctx, 4, 22, 2, 2, P.ink)
    rect(ctx, 10, 22, 2, 2, P.ink)
    return
  }
  if (direction === 'left' || direction === 'right') {
    const mirror = direction === 'left'
    const at = (x: number, w: number): number => (mirror ? 16 - x - w : x)
    // The barrel with its spot, the tail behind, three legs under it and the
    // head in front, lower than the back.
    rect(ctx, at(1, 11), 12 + bob, 11, 10, P.white)
    rect(ctx, at(1, 11), 12 + bob, 11, 1, P.ink)
    rect(ctx, at(2, 5), 15 + bob, 5, 3, P.ink)
    rect(ctx, at(0, 1), 13 + bob, 1, 4, P.ink)
    rect(ctx, at(2, 2), 22, 2, 2, P.ink)
    rect(ctx, at(5, 2), 22, 2, 2, P.ink)
    rect(ctx, at(8, 2), 22, 2, 2, P.ink)
    rect(ctx, at(11, 4), 9 + bob, 4, 7, P.white)
    rect(ctx, at(11, 4), 9 + bob, 4, 1, P.ink)
    rect(ctx, at(11, 1), 8 + bob, 1, 1, P.ink)
    px(ctx, at(12, 1), 11 + bob, P.ink)
    rect(ctx, at(13, 2), 13 + bob, 2, 2, P.petalPink)
    px(ctx, at(14, 1), 13 + bob, P.ink)
    return
  }
  // Facing us: the head with its two ears, then the barrel with the spots.
  rect(ctx, 4, 8 + bob, 8, 6, P.white)
  rect(ctx, 4, 8 + bob, 8, 1, P.ink)
  rect(ctx, 2, 9 + bob, 2, 2, P.ink)
  rect(ctx, 12, 9 + bob, 2, 2, P.ink)
  px(ctx, 5, 10 + bob, P.ink)
  px(ctx, 10, 10 + bob, P.ink)
  rect(ctx, 5, 12 + bob, 6, 2, P.petalPink)
  px(ctx, 6, 12 + bob, P.ink)
  px(ctx, 9, 12 + bob, P.ink)
  rect(ctx, 3, 14 + bob, 10, 8, P.white)
  rect(ctx, 4, 15 + bob, 3, 2, P.ink)
  rect(ctx, 9, 17 + bob, 3, 2, P.ink)
  rect(ctx, 4, 22, 2, 2, P.ink)
  rect(ctx, 10, 22, 2, 2, P.ink)
}

/**
 * A hen: a white body, a comb of two bumps, an orange beak and orange legs.
 * Short on purpose — half the height of a person is what tells a hen from a
 * person at a glance.
 */
function drawChicken(ctx: Ctx, direction: Direction, step: number): void {
  const bob = step === 0 ? 0 : 1
  if (direction === 'up') {
    // From behind: the back, the comb over the top of the head, the legs.
    rect(ctx, 4, 14 + bob, 8, 8, P.white)
    rect(ctx, 6, 12 + bob, 2, 2, P.petalPink)
    px(ctx, 9, 12 + bob, P.petalPink)
    rect(ctx, 5, 22, 1, 2, P.orange)
    rect(ctx, 10, 22, 1, 2, P.orange)
    return
  }
  if (direction === 'left' || direction === 'right') {
    const mirror = direction === 'left'
    const at = (x: number, w: number): number => (mirror ? 16 - x - w : x)
    // The body, the head in front of it, the comb over the head, the beak
    // pointing the way it walks and the tail behind.
    rect(ctx, at(2, 9), 15 + bob, 9, 7, P.white)
    rect(ctx, at(1, 1), 15 + bob, 1, 2, P.ink)
    rect(ctx, at(10, 4), 12 + bob, 4, 5, P.white)
    rect(ctx, at(11, 2), 10 + bob, 2, 2, P.petalPink)
    rect(ctx, at(13, 2), 13 + bob, 2, 1, P.orange)
    px(ctx, at(12, 1), 13 + bob, P.ink)
    rect(ctx, at(3, 1), 21, 1, 3, P.orange)
    rect(ctx, at(8, 1), 21, 1, 3, P.orange)
    return
  }
  // Facing us: the comb, two eyes over the beak, and the body below.
  rect(ctx, 6, 9 + bob, 2, 2, P.petalPink)
  px(ctx, 9, 9 + bob, P.petalPink)
  rect(ctx, 4, 11 + bob, 8, 5, P.white)
  px(ctx, 6, 13 + bob, P.ink)
  px(ctx, 9, 13 + bob, P.ink)
  rect(ctx, 7, 14 + bob, 2, 1, P.orange)
  rect(ctx, 3, 16 + bob, 10, 6, P.white)
  rect(ctx, 5, 22, 1, 2, P.orange)
  rect(ctx, 10, 22, 1, 2, P.orange)
}

/**
 * A signpost, standing inside its own cell: the board and the post together take
 * the last sixteen rows, so the thing you see is the thing the hero can reach.
 * Drawn taller, the board sat in the cell above and the action key did nothing
 * from the two sides.
 */
function drawSign(ctx: Ctx): void {
  // The post, from under the board to the ground.
  rect(ctx, 7, 16, 2, 8, P.woodDark)
  // The board, with its two lines of imaginary writing.
  rect(ctx, 2, 8, 12, 8, P.wood)
  rect(ctx, 3, 9, 10, 6, P.cream)
  rect(ctx, 4, 11, 6, 1, P.ink)
  rect(ctx, 4, 13, 8, 1, P.ink)
}

function drawChest(ctx: Ctx): void {
  rect(ctx, 2, 12, 12, 11, P.wood)
  rect(ctx, 2, 12, 12, 4, P.woodDark)
  rect(ctx, 2, 12, 12, 1, P.ink)
  rect(ctx, 7, 12, 2, 11, P.gold)
  rect(ctx, 6, 16, 4, 3, P.gold)
  rect(ctx, 2, 22, 12, 1, P.ink)
}

function drawCrate(ctx: Ctx): void {
  rect(ctx, 2, 11, 12, 12, P.wood)
  rect(ctx, 2, 11, 12, 1, P.woodDark)
  rect(ctx, 2, 11, 1, 12, P.woodDark)
  rect(ctx, 13, 11, 1, 12, P.woodDark)
  rect(ctx, 2, 22, 12, 1, P.ink)
  // Two planks and four nails: enough to read as a box, not a door.
  rect(ctx, 3, 14, 10, 1, P.woodDark)
  rect(ctx, 3, 19, 10, 1, P.woodDark)
  px(ctx, 4, 16, P.woodLit)
  px(ctx, 11, 16, P.woodLit)
  px(ctx, 4, 21, P.woodLit)
  px(ctx, 11, 21, P.woodLit)
}

function drawGem(ctx: Ctx, _direction: Direction, step: number): void {
  // A crystal standing on the ground; on the second idle frame it sparkles.
  rect(ctx, 5, 21, 6, 1, P.ink)
  rect(ctx, 7, 8, 2, 2, P.white)
  rect(ctx, 6, 10, 4, 2, P.waterLit)
  rect(ctx, 5, 12, 6, 4, P.water)
  rect(ctx, 6, 16, 4, 4, P.water)
  rect(ctx, 7, 20, 2, 1, P.waterLit)
  if (step === 1) {
    px(ctx, 4, 9, P.white)
    px(ctx, 11, 15, P.white)
  }
}

// ------------------------------ what an errand is about ------------------------
// The things six errands are about: a plectrum, a gem of the witch, a sugared
// almond, a raviolo, a page of sheet music and a mushroom with a blue cap.
//
// They used to be drawn as whatever was nearest in the palette — a plectrum as a
// gem, a tray of almonds as a table — and a thing drawn as another thing is a
// thing the player does not recognise. Each one is now its own drawing.
//
// Each drawing is written as the rows of pixels it is: one letter per pixel, and a
// table from the letter to the ink. A shape like a plectrum — round at the top, a
// point at the bottom, a hole in it — is easier to get right, and to look at, when
// it can be read the way it is seen. They sit in the lower half of the cell like
// the gem and the guitar, because whatever lies on the floor lies on the floor.

/**
 * Paints one drawing written as rows of letters. A dot leaves the pixel alone; a
 * letter the table does not know is a dot too. `left` and `top` are where the
 * first pixel of the first row lands on the cell.
 */
function stampDrawing(
  ctx: Ctx,
  rows: string[],
  inks: Record<string, string>,
  left: number,
  top: number
): void {
  for (let row = 0; row < rows.length; row++) {
    const line = rows[row]
    for (let col = 0; col < line.length; col++) {
      const ink = inks[line[col]]
      if (ink) px(ctx, left + col, top + row, ink)
    }
  }
}

/**
 * A plectrum of mother-of-pearl, point down: the wide shoulder of a pick, the
 * sides coming in to the tip, the hole a thumb holds it by and the light on the
 * shell. Nothing else in the palette is this shape, so it reads as itself even
 * when the cell is three tiles wide on a phone.
 */
function drawPlectrum(ctx: Ctx, _direction: Direction, step: number): void {
  const ink = { o: P.ink, W: P.white, B: P.cream, S: P.sandDark }
  stampDrawing(
    ctx,
    [
      '...oooo...',
      '..oWWBBo..',
      '.oWWBBBBo.',
      'oWWBooBBSo',
      'oWBBooBBSo',
      'oBBBBBBBSo',
      '.oBBBBBSo.',
      '.oBBBBBSo.',
      '..oBBBSo..',
      '..oBBBSo..',
      '...oBSo...',
      '...oBBo...',
      '....oo....'
    ],
    ink,
    3,
    10
  )
  // Mother-of-pearl catches the light on one idle frame: the glint is what tells
  // the player this is a thing to take and not a pebble.
  if (step === 1) {
    px(ctx, 1, 12, P.white)
    px(ctx, 14, 20, P.white)
  }
}

/**
 * The gem of the witch: a cut stone with a flat table, shoulders at forty five
 * degrees, a dark girdle across the middle and a pavilion coming to a point, in
 * her own violet. The two tones are the facets — lit above the girdle where the
 * light comes from, deep below it — and the white is the window of the table.
 */
function drawWitchGem(ctx: Ctx, _direction: Direction, step: number): void {
  const ink = { o: P.ink, V: P.robeLit, R: P.robe, W: P.white }
  stampDrawing(
    ctx,
    [
      '...oVVo...',
      '..oWVVVo..',
      '.oWVVVVVo.',
      'oVVVVVVVVo',
      'oRRRRRRRRo',
      '.oRRVVRRo.',
      '..oRVVRo..',
      '...oRRo...',
      '....oo....'
    ],
    ink,
    3,
    14
  )
  if (step === 1) {
    px(ctx, 1, 15, P.white)
    px(ctx, 14, 20, P.white)
  }
}

/**
 * A sugared almond: the pointed ends of an almond, the sugar white over the top
 * of it and the blush of the confetti of a wedding underneath. Twelve pixels
 * across and seven down, which is the shape of a sweet and not of an egg.
 */
function drawSugaredAlmond(ctx: Ctx, _direction: Direction, _step: number): void {
  const ink = { o: P.ink, W: P.white, P: P.petalPink }
  stampDrawing(
    ctx,
    [
      '.....oo.....',
      '...oWWWWo...',
      '.oWWWWPPPPo.',
      'oWWWWWPPPPPo',
      '.oWWWPPPPPo.',
      '...oPPPPo...',
      '.....oo.....'
    ],
    ink,
    2,
    16
  )
}

/**
 * A raviolo, half a moon of pasta: the dome of the filling with the light on its
 * shoulder, the shade along its front, the bright ridge of the dough folded over
 * and the crimp of the fork along the bottom, where the two halves are pressed
 * together.
 */
function drawRaviolo(ctx: Ctx, _direction: Direction, _step: number): void {
  const ink = { o: P.ink, L: P.sandLit, B: P.sand, D: P.sandDark }
  stampDrawing(
    ctx,
    [
      '....oooo....',
      '...oLLLLo...',
      '..oLLLLLLo..',
      '.oLLLLBBBBo.',
      'oLLLBBBBBBBo',
      'oLLBBBBBBBDo',
      'oBBBBBBBBDDo',
      'ooBBooBBooBB',
      '..oo..oo..oo'
    ],
    ink,
    2,
    14
  )
}

/**
 * A page of sheet music: a sheet with three rules of a staff across it and a
 * quaver written on them — a head, a stem and a flag, the one glyph everybody
 * reads as music whatever the language on the page.
 */
function drawSheetMusic(ctx: Ctx, _direction: Direction, _step: number): void {
  const ink = { o: P.ink, i: P.ink, W: P.white, S: P.sandDark, C: P.cream }
  stampDrawing(
    ctx,
    [
      'oooooooooooo',
      'oWWWWWWWWWWo',
      'oWWWWWWWWWWo',
      'oWWWWWiiiWWo',
      'oSSSSSiiiSSo',
      'oWWWWWiiWWWo',
      'oSSSSSiSSSSo',
      'oWWWWWiWWWWo',
      'oSSSSSiSSSSo',
      'oWWWWWiWWWWo',
      'oWWiiiWWWWWo',
      'oWWiiWWWWWWo',
      'oCCCCCCCCCCo',
      'oooooooooooo'
    ],
    ink,
    2,
    9
  )
}

/**
 * A mushroom with a blue cap: the lit top of the cap, the spots of a mushroom of
 * the wood on it, the pale underside of the brim and the white stem it stands on.
 */
function drawMagicMushroom(ctx: Ctx, _direction: Direction, _step: number): void {
  const ink = { o: P.ink, L: P.waterLit, B: P.water, W: P.white }
  stampDrawing(
    ctx,
    [
      '....oooo....',
      '..oLLLLLLo..',
      '.oBBBLBBBLo.',
      'oBBBBBLBBBBo',
      'oBBBBBBBBBBo',
      'oWWWWWWWWWWo',
      '...oWWWWo...',
      '...oWWWWo...',
      '...oWWWWo...',
      '...oWWWWo...',
      '..oooooooo..'
    ],
    ink,
    2,
    12
  )
}

// ------------------------------- decorations --------------------------------
// Static things: they never turn and never step, so direction and step are
// ignored. Each one is drawn to stand on its own terrain.

function drawDecoTree(ctx: Ctx, _direction: Direction, step: number): void {
  // Two idle frames: the crown leans one pixel on the second frame.
  const sway = step === 1 ? 1 : 0
  rect(ctx, 5, 22, 6, 1, P.ink)
  rect(ctx, 7, 13, 3, 9, P.woodDark)
  rect(ctx, 3 + sway, 6, 10, 8, P.leaf)
  rect(ctx, 5 + sway, 3, 6, 4, P.leaf)
  rect(ctx, 4 + sway, 7, 4, 2, P.leafDark)
  rect(ctx, 9 + sway, 10, 3, 3, P.leafDark)
}

function drawDecoBush(ctx: Ctx, _direction: Direction, step: number): void {
  const bob = step === 1 ? 1 : 0
  rect(ctx, 2, 22, 12, 1, P.ink)
  rect(ctx, 2, 15 - bob, 12, 7 + bob, P.leaf)
  rect(ctx, 4, 12 - bob, 8, 4, P.leaf)
  rect(ctx, 5, 13 - bob, 3, 2, P.leafDark)
  rect(ctx, 3, 16, 3, 2, P.leafDark)
}

/**
 * Something growing: a root just showing over a mound of turned soil, with
 * three leaves over it. One drawing for every crop, because what a plant gives
 * is the author's business and not the picture's.
 */
function drawDecoCrop(ctx: Ctx): void {
  // The mound of turned soil it grows out of.
  rect(ctx, 4, 19, 8, 4, P.woodDark)
  // The shoulder of the root, standing clear between the leaves and the soil:
  // four pixels of white, which is what tells a turnip from a bush.
  rect(ctx, 6, 15, 4, 5, P.white)
  // The leaves: two on the sides and the tall one in the middle.
  rect(ctx, 4, 10, 3, 6, P.leaf)
  rect(ctx, 10, 10, 3, 6, P.leaf)
  rect(ctx, 7, 7, 2, 9, P.leafDark)
  rect(ctx, 5, 12, 1, 3, P.leafDark)
  rect(ctx, 11, 12, 1, 3, P.leafDark)
}

function drawDecoRock(ctx: Ctx): void {
  rect(ctx, 2, 22, 12, 1, P.ink)
  rect(ctx, 3, 13, 10, 9, P.stone)
  rect(ctx, 5, 10, 6, 4, P.stoneLit)
  rect(ctx, 9, 15, 4, 7, P.stoneDark)
}

function drawDecoReef(ctx: Ctx): void {
  // A rock that lives in the water: lower in the frame, with foam on top.
  rect(ctx, 3, 22, 10, 1, P.stoneDark)
  rect(ctx, 4, 16, 8, 6, P.stone)
  rect(ctx, 5, 14, 6, 3, P.stoneLit)
  rect(ctx, 2, 15, 12, 2, P.waterLit)
}

function drawDecoLighthouse(ctx: Ctx): void {
  rect(ctx, 4, 22, 8, 1, P.ink)
  rect(ctx, 6, 6, 4, 16, P.white)
  rect(ctx, 6, 9, 4, 2, P.roof)
  rect(ctx, 6, 15, 4, 2, P.roof)
  rect(ctx, 7, 11, 2, 2, P.ink)
  rect(ctx, 5, 4, 6, 3, P.gold)
  rect(ctx, 6, 1, 4, 3, P.gold)
  rect(ctx, 7, 0, 2, 1, P.ink)
}

function drawDecoFence(ctx: Ctx): void {
  rect(ctx, 1, 22, 14, 1, P.ink)
  rect(ctx, 2, 10, 2, 12, P.woodDark)
  rect(ctx, 12, 10, 2, 12, P.woodDark)
  rect(ctx, 2, 12, 12, 2, P.wood)
  rect(ctx, 2, 17, 12, 2, P.wood)
  px(ctx, 2, 10, P.woodLit)
  px(ctx, 12, 10, P.woodLit)
}

function drawDecoCone(ctx: Ctx): void {
  rect(ctx, 3, 22, 10, 1, P.ink)
  rect(ctx, 4, 20, 8, 2, P.orangeDark)
  rect(ctx, 6, 10, 4, 10, P.orange)
  rect(ctx, 6, 14, 4, 2, P.white)
  rect(ctx, 7, 8, 2, 2, P.orange)
}

function drawDecoWindow(ctx: Ctx): void {
  // A window hangs on a wall cell and fills it: frame, glass, crossbar, sill.
  // Sixteen rows and no more, so nothing of it sticks out over the cell above,
  // where on a house the roof is. A character is drawn with its feet on the
  // floor of the cell, which is where the sill goes.
  rect(ctx, 3, 8, 10, 15, P.woodDark)
  rect(ctx, 4, 9, 8, 12, P.waterLit)
  rect(ctx, 7, 9, 2, 12, P.woodDark)
  rect(ctx, 4, 13, 8, 2, P.woodDark)
  rect(ctx, 5, 10, 3, 2, P.white)
  rect(ctx, 2, 22, 12, 2, P.plaster)
}

// --------------------------------- furniture ---------------------------------

/**
 * Where the seat of a chair is, in the pixels of a character sprite: the line the
 * person who sits on it is cut at. Written once, because the art of the four views
 * and the drawing of the sitter have to agree about where the seat is.
 */
export const SEAT_LINE = 16

/**
 * Turned earth: a brown field with furrows across it, in the two browns of the
 * palette. It reads as a field from a distance and as soil up close, which is
 * what a farm needs.
 */
function drawSoil(ctx: Ctx, seed: number): void {
  // Turned earth: a dark brown floor with clods of a lighter brown and short
  // furrows across it. Short strokes, never a band across the whole tile, or a
  // field reads as a floor of planks.
  rect(ctx, 0, 0, ART_TILE, ART_TILE, P.woodDark)
  const random = seeded(seed)
  for (let row = 0; row < 4; row++) {
    const y = row * 4 + 2
    const start = Math.floor(random() * 8)
    rect(ctx, start, y, 3 + Math.floor(random() * 3), 1, P.wood)
    rect(ctx, (start + 9) % 14, y + 1, 2 + Math.floor(random() * 2), 1, P.wood)
  }
  // Clods: single pixels of the lighter earth, so the tile is never flat.
  for (let i = 0; i < 6; i++) {
    px(ctx, Math.floor(random() * ART_TILE), Math.floor(random() * ART_TILE), P.wood)
  }
  for (let i = 0; i < 3; i++) {
    px(ctx, Math.floor(random() * ART_TILE), Math.floor(random() * ART_TILE), P.woodLit)
  }
}

function drawFurnTable(ctx: Ctx): void {
  rect(ctx, 1, 21, 14, 1, P.ink)
  rect(ctx, 1, 12, 14, 3, P.wood)
  rect(ctx, 1, 12, 14, 1, P.woodLit)
  rect(ctx, 3, 15, 2, 6, P.woodDark)
  rect(ctx, 11, 15, 2, 6, P.woodDark)
}

function drawFurnBed(ctx: Ctx): void {
  // A frame, a mattress to lie on, one pillow at the head and the blanket over
  // the feet, in four colours: the dark of the wood, the cream of the sheets,
  // the white of the pillow and the blue of the blanket.
  rect(ctx, 1, 6, 14, 16, P.woodDark)
  rect(ctx, 2, 7, 12, 14, P.cream)
  rect(ctx, 3, 8, 10, 3, P.white)
  // The blanket from the middle down, with the fold of the sheet over its edge.
  rect(ctx, 2, 13, 12, 8, P.tunic)
  rect(ctx, 2, 13, 12, 1, P.cream)
}

/**
 * A chair, in the four ways it can be turned. The direction of a chair is the way
 * the person who sits in it looks, so the back of it is on the opposite side: a
 * chair facing down has its backrest at the top of the cell, one facing up has it
 * at the bottom, and one facing left has it on the right. The seat is the same
 * seat in all four — the line at `SEAT_LINE` — because the person who sits down
 * on it is cut at that line whatever the view.
 */
function drawFurnChair(ctx: Ctx, direction: Direction): void {
  if (direction === 'up') {
    // Seen from behind: the far edge of the seat over the back of the chair, and
    // the back itself between the sitter and us.
    rect(ctx, 2, 21, 12, 1, P.ink)
    rect(ctx, 4, 10, 8, 2, P.wood)
    rect(ctx, 4, 10, 8, 1, P.woodLit)
    rect(ctx, 3, 12, 10, 6, P.woodDark)
    rect(ctx, 3, 12, 10, 1, P.wood)
    rect(ctx, 3, 18, 2, 4, P.woodDark)
    rect(ctx, 11, 18, 2, 4, P.woodDark)
    return
  }
  if (direction === 'left') {
    // In profile: the backrest on the right, the seat across the middle, the two
    // legs where a chair has them.
    rect(ctx, 2, 21, 12, 1, P.ink)
    rect(ctx, 9, 5, 2, 16, P.woodDark)
    rect(ctx, 10, 6, 2, 8, P.wood)
    rect(ctx, 3, 13, 8, 4, P.wood)
    rect(ctx, 3, 13, 8, 1, P.woodLit)
    rect(ctx, 3, 16, 2, 6, P.woodDark)
    rect(ctx, 9, 16, 2, 5, P.woodDark)
    return
  }
  // Facing the room: two back posts and their rail behind the seat, the seat's
  // front edge, two legs. A chair is known from the front by the gap under it.
  rect(ctx, 2, 21, 12, 1, P.ink)
  rect(ctx, 3, 6, 10, 3, P.woodDark)
  rect(ctx, 3, 6, 10, 1, P.wood)
  rect(ctx, 3, 9, 2, 5, P.woodDark)
  rect(ctx, 11, 9, 2, 5, P.woodDark)
  rect(ctx, 3, 13, 10, 4, P.wood)
  rect(ctx, 3, 13, 10, 1, P.woodLit)
  rect(ctx, 3, 16, 2, 6, P.woodDark)
  rect(ctx, 11, 16, 2, 6, P.woodDark)
}

function drawFurnCabinet(ctx: Ctx): void {
  rect(ctx, 2, 22, 12, 1, P.ink)
  rect(ctx, 2, 8, 12, 14, P.wood)
  rect(ctx, 3, 10, 4, 10, P.woodDark)
  rect(ctx, 9, 10, 4, 10, P.woodDark)
  px(ctx, 7, 15, P.gold)
  px(ctx, 8, 15, P.gold)
}

function drawFurnTv(ctx: Ctx): void {
  rect(ctx, 2, 22, 12, 1, P.ink)
  rect(ctx, 2, 7, 12, 12, P.ink)
  rect(ctx, 3, 8, 10, 10, P.stoneDark)
  rect(ctx, 4, 9, 4, 2, P.waterLit)
  rect(ctx, 6, 19, 4, 2, P.ink)
}

// ------------------------- Original creatures and people -----------------------
// Redrawn from zero for this maker: four inks per drawing, the house rule,
// taken from the colour palette instead of grey. The itch pack that suggested
// these shapes ships no licence we can rely on, so not one of its pixels is
// here; only the idea of a 16-pixel grid.

/** A person in four greys: hair, face, clothes, shoes. Side view is a profile. */
function drawOrigPerson(
  ctx: Ctx,
  direction: Direction,
  step: number,
  cloth: string,
  clothDark: string,
  hair: string,
  skin: string
): void {
  const left = step === 1 ? -1 : 0
  const right = step === 2 ? 1 : 0
  if (direction === 'left') {
    rect(ctx, 5 + left, 18, 2, 4, clothDark)
    rect(ctx, 9 + right, 18, 2, 4, clothDark)
    rect(ctx, 5 + left, 22, 2, 2, hair)
    rect(ctx, 9 + right, 22, 2, 2, hair)
    rect(ctx, 5, 10, 6, 8, cloth)
    rect(ctx, 4, 11, 2, 4, skin)
    rect(ctx, 4, 4, 6, 6, skin)
    rect(ctx, 4, 1, 6, 3, hair)
    px(ctx, 6, 7, hair)
    return
  }
  rect(ctx, 5 + left, 18, 2, 4, clothDark)
  rect(ctx, 9 + right, 18, 2, 4, clothDark)
  rect(ctx, 5 + left, 22, 2, 2, hair)
  rect(ctx, 9 + right, 22, 2, 2, hair)
  rect(ctx, 4, 10, 8, 8, cloth)
  rect(ctx, 4, 11, 2, 4, skin)
  rect(ctx, 10, 11, 2, 4, skin)
  rect(ctx, 5, 4, 6, 6, skin)
  rect(ctx, 4, 1, 8, 3, hair)
  if (direction === 'up') {
    // From behind: hair all over the head, no face.
    rect(ctx, 5, 4, 6, 6, hair)
  } else {
    rect(ctx, 4, 4, 1, 2, hair)
    rect(ctx, 11, 4, 1, 2, hair)
  }
}

// The creatures face the same way from every side, like the pack's own sheets;
// the step wiggles a wing, a tail or a foot.

function drawOrigSlime(ctx: Ctx, _direction: Direction, step: number): void {
  const bob = step === 1 ? 1 : 0
  rect(ctx, 2, 22, 12, 1, P.ink)
  rect(ctx, 3, 13 - bob, 10, 9 + bob, P.leaf)
  rect(ctx, 4, 11 - bob, 8, 3, P.leaf)
  rect(ctx, 5, 15 - bob, 2, 2, P.ink)
  rect(ctx, 9, 15 - bob, 2, 2, P.ink)
  rect(ctx, 4, 12 - bob, 3, 2, P.grassLit)
  rect(ctx, 3, 20, 10, 2, P.leafDark)
}

function drawOrigMoth(ctx: Ctx, _direction: Direction, step: number): void {
  const flap = step >= 1 ? 2 : 0
  rect(ctx, 7, 21, 2, 2, P.ink)
  rect(ctx, 7, 8, 2, 13, P.robe)
  rect(ctx, 2, 6 - flap, 5, 9 + flap, P.robeLit)
  rect(ctx, 9, 6 - flap, 5, 9 + flap, P.robeLit)
  rect(ctx, 7, 5, 2, 3, P.robe)
  px(ctx, 6, 6, P.ink)
  px(ctx, 9, 6, P.ink)
}

function drawOrigLizard(ctx: Ctx, _direction: Direction, step: number): void {
  const wag = step === 1 ? 1 : 0
  rect(ctx, 1, 20 + wag, 4, 2, P.orangeDark)
  rect(ctx, 4, 14, 9, 7, P.orange)
  rect(ctx, 5, 19, 7, 2, P.cream)
  rect(ctx, 12, 12, 4, 5, P.orange)
  rect(ctx, 13, 10, 2, 2, P.orange)
  px(ctx, 14, 13, P.ink)
  rect(ctx, 5, 12, 2, 2, P.orangeDark)
  rect(ctx, 9, 12, 2, 2, P.orangeDark)
  rect(ctx, 6, 21, 2, 2, P.ink)
  rect(ctx, 10, 21, 2, 2, P.ink)
}

function drawOrigFish(ctx: Ctx, _direction: Direction, step: number): void {
  const wag = step >= 1 ? 1 : 0
  rect(ctx, 1, 13 - wag, 3, 5, P.waterDark)
  rect(ctx, 3, 11, 10, 9, P.water)
  rect(ctx, 5, 18, 6, 2, P.waterLit)
  rect(ctx, 6, 10, 4, 3, P.waterDark)
  px(ctx, 11, 13, P.ink)
  rect(ctx, 4, 20, 8, 1, P.ink)
}

function drawOrigBird(ctx: Ctx, _direction: Direction, step: number): void {
  const hop = step === 1 ? 1 : 0
  rect(ctx, 4, 12 - hop, 8, 8 - hop, P.gold)
  rect(ctx, 3, 14 - hop, 4, 4, P.orangeDark)
  rect(ctx, 11, 11 - hop, 4, 3, P.gold)
  px(ctx, 12, 12 - hop, P.ink)
  rect(ctx, 14, 12 - hop, 2, 1, P.ink)
  rect(ctx, 6, 20, 2, 2 + hop, P.ink)
  rect(ctx, 9, 20, 2, 2 + hop, P.ink)
  rect(ctx, 3, 10 - hop, 4, 2, P.white)
}

function drawOrigGolem(ctx: Ctx, _direction: Direction, step: number): void {
  const thud = step >= 1 ? 1 : 0
  rect(ctx, 2, 22, 12, 1, P.ink)
  rect(ctx, 3, 10 - thud, 10, 12, P.stone)
  rect(ctx, 5, 7 - thud, 6, 4, P.stone)
  rect(ctx, 4, 9 - thud, 3, 3, P.stoneDark)
  rect(ctx, 9, 9 - thud, 3, 3, P.stoneDark)
  px(ctx, 6, 10 - thud, P.ink)
  px(ctx, 9, 10 - thud, P.ink)
  rect(ctx, 5, 4 - thud, 6, 2, P.stoneDark)
  rect(ctx, 4, 22, 3, 1, P.stoneDark)
  rect(ctx, 9, 22, 3, 1, P.stoneDark)
  rect(ctx, 4, 8 - thud, 3, 2, P.stoneLit)
}

// One named wrapper per person, so each drawing's four inks stay in its own
// function and the four-colour rule can see them.
function drawOrigTrainer(ctx: Ctx, direction: Direction, step: number): void {
  drawOrigPerson(ctx, direction, step, P.tunic, P.tunicDark, P.ink, P.skin)
}

function drawOrigNurse(ctx: Ctx, direction: Direction, step: number): void {
  drawOrigPerson(ctx, direction, step, P.white, P.petalPink, P.ink, P.skin)
}

function drawOrigDoctor(ctx: Ctx, direction: Direction, step: number): void {
  drawOrigPerson(ctx, direction, step, P.white, P.stoneDark, P.ink, P.skin)
}

function drawOrigSeller(ctx: Ctx, direction: Direction, step: number): void {
  drawOrigPerson(ctx, direction, step, P.orange, P.orangeDark, P.ink, P.skin)
}

/**
 * A horse, saddled and patient: four legs with hooves, a long back, a head that
 * leans over the cell in front. Side on for left and right, the mirror draws
 * the other side, and head on or from behind for down and up.
 *
 * The rider is not part of this drawing: the engine puts the hero on the saddle
 * at the height the ride says, so one horse carries whoever is playing.
 */
function drawHorse(ctx: Ctx, direction: Direction, step: number): void {
  if (direction === 'left') {
    const front = step === 1 ? 1 : 0
    const back = step === 2 ? 1 : 0
    // Tail first: the body is drawn over its root.
    rect(ctx, 14, 9 - back, 1, 7, P.woodDark)
    rect(ctx, 15, 11 - back, 1, 3, P.woodDark)
    rect(ctx, 3, 10, 12, 9, P.wood)
    rect(ctx, 3, 17, 12, 2, P.woodDark)
    rect(ctx, 4 + front, 19, 2, 4, P.woodDark)
    rect(ctx, 7 - back, 19, 2, 3, P.woodDark)
    rect(ctx, 11 + back, 19, 2, 4, P.woodDark)
    rect(ctx, 13 - front, 19, 2, 3, P.woodDark)
    rect(ctx, 4 + front, 22, 2, 2, P.ink)
    rect(ctx, 11 + back, 22, 2, 2, P.ink)
    // Neck and head, low and forward, like a horse that is walking.
    rect(ctx, 1, 6, 4, 7, P.wood)
    rect(ctx, 0, 4, 5, 3, P.wood)
    rect(ctx, 0, 9, 4, 2, P.cream)
    rect(ctx, 4, 2, 1, 8, P.woodDark)
    px(ctx, 1, 5, P.ink)
    return
  }
  if (direction === 'up') {
    // From behind: two ears, a back that bulges at the flanks, and a tail
    // hanging down the middle, a box with a stripe is a crate.
    rect(ctx, 5, 2, 2, 3, P.wood)
    rect(ctx, 9, 2, 2, 3, P.wood)
    rect(ctx, 5, 5, 6, 1, P.wood)
    rect(ctx, 4, 6, 8, 12, P.wood)
    rect(ctx, 3, 10, 1, 6, P.wood)
    rect(ctx, 12, 10, 1, 6, P.wood)
    // The tail, longer than the body is wide, and thinning at the end.
    rect(ctx, 7, 6, 2, 11, P.woodDark)
    rect(ctx, 8, 17, 1, 5, P.woodDark)
    // Where the rump folds into the legs.
    rect(ctx, 4, 17, 8, 2, P.woodDark)
    rect(ctx, 4, 19, 2, 4, P.woodDark)
    rect(ctx, 10, 19, 2, 4, P.woodDark)
    rect(ctx, 4, 22, 2, 2, P.ink)
    rect(ctx, 10, 22, 2, 2, P.ink)
    return
  }
  // Facing us: the head is narrower than the barrel, which is what makes it a
  // horse and not a dog with a long face.
  const left = step === 1 ? -1 : 0
  const right = step === 2 ? 1 : 0
  rect(ctx, 4, 2, 2, 3, P.wood)
  rect(ctx, 10, 2, 2, 3, P.wood)
  rect(ctx, 5, 4, 6, 5, P.wood)
  // A short blaze, and the eyes on either side of it.
  rect(ctx, 7, 6, 2, 3, P.cream)
  px(ctx, 6, 6, P.ink)
  px(ctx, 9, 6, P.ink)
  // The mane falls over the shoulders, not over the face.
  rect(ctx, 5, 3, 1, 2, P.woodDark)
  rect(ctx, 10, 3, 1, 2, P.woodDark)
  rect(ctx, 3, 9, 10, 9, P.wood)
  rect(ctx, 5, 9, 6, 1, P.woodDark)
  rect(ctx, 3, 16, 10, 2, P.woodDark)
  rect(ctx, 4 + left, 19, 2, 4, P.woodDark)
  rect(ctx, 10 + right, 19, 2, 4, P.woodDark)
  rect(ctx, 4 + left, 22, 2, 2, P.ink)
  rect(ctx, 10 + right, 22, 2, 2, P.ink)
}

/**
 * A little boat seen from above: a hull, the shadow of its inside, a bench
 * across it. The same drawing for every direction, because a boat is a boat from
 * wherever you look at it, and that is one drawing less to keep in step.
 */
function drawBoat(ctx: Ctx, _direction: Direction, step: number): void {
  // Seen from above a hull is a lens, pointed at the bow and the stern: a
  // rectangle with the corners taken off is a basket, and that is what it looked
  // like before. Three tones, in this order: the outline, the rim that catches
  // the light, the hollow that does not.
  const bob = step === 1 ? 1 : 0
  rect(ctx, 6, 8 + bob, 4, 1, P.woodDark)
  rect(ctx, 5, 9 + bob, 6, 1, P.woodDark)
  rect(ctx, 4, 10 + bob, 8, 1, P.woodDark)
  rect(ctx, 3, 11 + bob, 10, 1, P.woodDark)
  rect(ctx, 2, 12 + bob, 12, 6, P.woodDark)
  rect(ctx, 3, 18 + bob, 10, 1, P.woodDark)
  rect(ctx, 4, 19 + bob, 8, 1, P.woodDark)
  rect(ctx, 5, 20 + bob, 6, 1, P.woodDark)
  rect(ctx, 6, 21 + bob, 4, 1, P.woodDark)
  // The rim, one pixel in.
  rect(ctx, 5, 9 + bob, 6, 1, P.wood)
  rect(ctx, 4, 10 + bob, 8, 1, P.wood)
  rect(ctx, 3, 11 + bob, 10, 1, P.wood)
  rect(ctx, 2, 12 + bob, 12, 1, P.wood)
  rect(ctx, 2, 17 + bob, 12, 1, P.wood)
  rect(ctx, 3, 18 + bob, 10, 1, P.wood)
  rect(ctx, 4, 19 + bob, 8, 1, P.wood)
  rect(ctx, 5, 20 + bob, 6, 1, P.wood)
  // The hollow: where the water that came in sits.
  rect(ctx, 4, 13 + bob, 8, 4, P.woodDark)
  // One bench, across the middle. No oars: at this size they read as splinters,
  // and a boat that is clearly a boat does not need to mime the rowing.
  rect(ctx, 4, 15 + bob, 8, 1, P.woodLit)
}

/**
 * An electric scooter: two small wheels, a deck to stand on, a stem and a bar.
 * A rider stands on the deck, so the seat is low and the bar stays in front of
 * them instead of over their head.
 */
function drawScooter(ctx: Ctx, direction: Direction, step: number): void {
  const roll = step === 1 ? 1 : step === 2 ? -1 : 0
  if (direction === 'left') {
    // Seen from the side the scooter faces left: the stem and the bar are at the
    // front, which is the left edge, and the deck runs back from them.
    disc(ctx, 11, 21, 2, P.ink)
    disc(ctx, 3, 21, 2, P.ink)
    rect(ctx, 11, 19, 1, 1, P.orangeDark)
    rect(ctx, 3, 19, 1, 1, P.orangeDark)
    // The deck, low and flat, with its grip tape.
    rect(ctx, 2, 17, 12, 2, P.orange)
    rect(ctx, 3, 17, 10, 1, P.orangeDark)
    // The stem, leaning back, and the bar across it.
    rect(ctx, 2, 8, 2, 9, P.stoneDark)
    rect(ctx, 1, 7, 6, 2, P.ink)
    // The little light on the front of the deck.
    px(ctx, 13, 17, P.orangeDark)
    return
  }
  if (direction === 'up') {
    // From behind: the deck seen end on, the stem, the bar with its two grips.
    rect(ctx, 5, 19, 6, 3, P.orangeDark)
    rect(ctx, 7, 9, 2, 10, P.stoneDark)
    rect(ctx, 4, 7, 8, 2, P.ink)
    rect(ctx, 3, 6, 2, 4, P.ink)
    rect(ctx, 11, 6, 2, 4, P.ink)
    // The little tail light under the deck.
    rect(ctx, 8, 18, 1, 1, P.orange)
    disc(ctx, 5 + (roll > 0 ? 1 : 0), 21, 2, P.ink)
    disc(ctx, 11 - (roll < 0 ? 1 : 0), 21, 2, P.ink)
    return
  }
  // Facing us: the deck across, a wheel at each end, the stem and the wide bar.
  rect(ctx, 4, 18, 8, 3, P.orange)
  rect(ctx, 4, 18, 8, 1, P.orangeDark)
  rect(ctx, 7, 9, 2, 9, P.stoneDark)
  rect(ctx, 3, 7, 10, 2, P.ink)
  rect(ctx, 3, 6, 2, 3, P.ink)
  rect(ctx, 11, 6, 2, 3, P.ink)
  // The headlight, painted on the stem.
  rect(ctx, 7, 15, 2, 1, P.orange)
  disc(ctx, 4 + (roll > 0 ? 1 : 0), 20, 2, P.ink)
  disc(ctx, 11 - (roll < 0 ? 1 : 0), 20, 2, P.ink)
}

/**
 * The courier bike: a frame, two wheels, a saddle and the square bag on the rack,
 * orange with a yellow band, which is what a rider carries a dinner in.
 */
function drawEbike(ctx: Ctx, direction: Direction, step: number): void {
  const roll = step === 1 ? 1 : step === 2 ? -1 : 0
  if (direction === 'left') {
    // Seen from the side the bike faces left: the bar is in front, the saddle and
    // the bag of the courier are behind, where a rack is.
    disc(ctx, 12, 21, 2, P.ink)
    disc(ctx, 2, 21, 2, P.ink)
    rect(ctx, 12, 19, 1, 1, P.gold)
    rect(ctx, 2, 19, 1, 1, P.gold)
    // The frame: two bars meeting at the crank.
    rect(ctx, 3, 15, 9, 1, P.stoneDark)
    rect(ctx, 9, 12, 1, 5, P.stoneDark)
    rect(ctx, 3, 12, 1, 5, P.stoneDark)
    // The saddle, and the bar with its grips.
    rect(ctx, 7, 11, 4, 1, P.ink)
    rect(ctx, 2, 9, 3, 1, P.ink)
    // The bag on the rack: a square, orange, with a yellow band across it.
    rect(ctx, 10, 12, 5, 5, P.orange)
    rect(ctx, 10, 14, 5, 1, P.gold)
    rect(ctx, 10, 12, 5, 1, P.gold)
    return
  }
  if (direction === 'up') {
    // From behind the bag is the whole story: a square, orange, with its lid.
    rect(ctx, 4, 10, 8, 8, P.orange)
    rect(ctx, 4, 10, 8, 2, P.gold)
    rect(ctx, 4, 14, 8, 1, P.gold)
    rect(ctx, 7, 18, 2, 2, P.stoneDark)
    rect(ctx, 6, 20, 4, 1, P.stoneDark)
    disc(ctx, 5 + (roll > 0 ? 1 : 0), 21, 2, P.ink)
    disc(ctx, 11 - (roll < 0 ? 1 : 0), 21, 2, P.ink)
    return
  }
  // Facing us: the bar, the saddle, and the bag showing over the rider's back.
  rect(ctx, 7, 9, 2, 9, P.stoneDark)
  rect(ctx, 4, 8, 8, 1, P.ink)
  rect(ctx, 3, 7, 2, 3, P.ink)
  rect(ctx, 11, 7, 2, 3, P.ink)
  rect(ctx, 5, 11, 6, 6, P.orange)
  rect(ctx, 5, 11, 6, 1, P.gold)
  rect(ctx, 5, 14, 6, 1, P.gold)
  rect(ctx, 6, 18, 4, 1, P.stoneDark)
  disc(ctx, 5 + (roll > 0 ? 1 : 0), 20, 2, P.ink)
  disc(ctx, 11 - (roll < 0 ? 1 : 0), 20, 2, P.ink)
}

/**
 * A crop that somebody planted, at the three sizes the game shows: a sprout, a
 * plant, and the ripe thing. It is one picture for every seed, because what a
 * plant gives is the author's business and not the drawing's.
 *
 * The ripe one is a root with a white shoulder, the way a turnip looks, and the
 * two greens of the palette keep it readable on the brown of the soil.
 */
export function plantImage(stage: 0 | 1 | 2): HTMLCanvasElement {
  const key = `plant-${stage}`
  const cached = plantCache.get(key)
  if (cached) return cached
  const { canvas, ctx } = canvasOf(ART_TILE, ART_TILE)
  if (stage === 0) {
    // A sprout: two leaves just out of the ground.
    rect(ctx, 7, 12, 2, 3, P.leafDark)
    rect(ctx, 5, 11, 2, 2, P.leaf)
    rect(ctx, 9, 11, 2, 2, P.leaf)
  } else if (stage === 1) {
    // Growing: three leaves, nothing to pick yet.
    rect(ctx, 7, 7, 2, 8, P.leafDark)
    rect(ctx, 4, 9, 3, 6, P.leaf)
    rect(ctx, 10, 9, 3, 6, P.leaf)
    rect(ctx, 8, 11, 1, 4, P.leafDark)
  } else {
    // Ripe: the leaves open and the root shows its shoulder.
    rect(ctx, 6, 12, 4, 4, P.white)
    rect(ctx, 6, 15, 4, 1, P.woodDark)
    rect(ctx, 4, 8, 3, 5, P.leaf)
    rect(ctx, 10, 8, 3, 5, P.leaf)
    rect(ctx, 7, 5, 2, 8, P.leafDark)
    rect(ctx, 5, 10, 1, 3, P.leafDark)
    rect(ctx, 11, 10, 1, 3, P.leafDark)
  }
  plantCache.set(key, canvas)
  return canvas
}

const plantCache = new Map<string, HTMLCanvasElement>()

type CharacterDrawing = (ctx: Ctx, direction: Direction, step: number) => void

// ------------------------- The city, the yard, the night ----------------------

/**
 * A dog: brown barrel, a white chest, the head a little lower than the back and
 * a tail that swings with the step. Facing away it is a rump and a tail, which
 * is also how a dog tells you it has not seen you.
 */
function drawDog(ctx: Ctx, direction: Direction, step: number): void {
  const wag = step === 0 ? 0 : 1
  if (direction === 'left') {
    const at = (x: number, w: number): number => 16 - x - w
    rect(ctx, at(2, 10), 14, 10, 7, P.wood)
    rect(ctx, at(2, 10), 14, 10, 1, P.woodDark)
    rect(ctx, at(1, 2), 11, 2, 4, P.woodDark)
    rect(ctx, at(1, 1), 10 + wag, 1, 3, P.wood)
    rect(ctx, at(10, 4), 13, 4, 6, P.wood)
    rect(ctx, at(13, 1), 15, 1, 3, P.woodDark)
    px(ctx, at(11, 2), 15, P.ink)
    rect(ctx, at(3, 2), 21, 2, 3, P.woodDark)
    rect(ctx, at(8, 2), 21, 2, 3, P.woodDark)
    return
  }
  if (direction === 'up') {
    rect(ctx, 3, 13, 10, 8, P.wood)
    rect(ctx, 3, 13, 10, 1, P.woodDark)
    rect(ctx, 7, 20 + wag, 2, 3, P.woodDark)
    rect(ctx, 4, 20, 2, 3, P.woodDark)
    rect(ctx, 10, 20, 2, 3, P.woodDark)
    rect(ctx, 4, 10, 2, 4, P.woodDark)
    rect(ctx, 10, 10, 2, 4, P.woodDark)
    return
  }
  // Facing the player: the head over the barrel, the ears up, a muzzle of
  // cream and the tongue out.
  rect(ctx, 3, 14, 10, 7, P.wood)
  rect(ctx, 3, 14, 10, 1, P.woodDark)
  rect(ctx, 5, 15, 6, 4, P.white)
  rect(ctx, 5, 9, 6, 6, P.wood)
  rect(ctx, 4, 8, 2, 3, P.woodDark)
  rect(ctx, 10, 8, 2, 3, P.woodDark)
  px(ctx, 6, 11, P.ink)
  px(ctx, 9, 11, P.ink)
  rect(ctx, 6, 12, 4, 3, P.white)
  rect(ctx, 7, 13, 2, 1, P.ink)
  rect(ctx, 4, 20 - wag, 2, 3, P.woodDark)
  rect(ctx, 10, 19 + wag, 2, 3, P.woodDark)
}

/** A sheep: a cloud of wool over four thin legs, and an ink face in the middle. */
function drawSheep(ctx: Ctx, direction: Direction, step: number): void {
  const bob = step === 0 ? 0 : 1
  if (direction === 'left') {
    const at = (x: number, w: number): number => 16 - x - w
    rect(ctx, at(3, 10), 10 - bob, 10, 9 + bob, P.white)
    rect(ctx, at(3, 10), 10 - bob, 10, 1, P.cream)
    rect(ctx, at(4, 4), 12 - bob, 4, 4, P.white)
    rect(ctx, at(12, 4), 12 - bob, 4, 5, P.ink)
    px(ctx, at(13, 2), 14, P.white)
    rect(ctx, at(4, 2), 21, 2, 3, P.ink)
    rect(ctx, at(9, 2), 21, 2, 3, P.ink)
    return
  }
  // The fleece, with a few curls along the top and the sides, so the sheep is
  // not a white box with a face on it.
  rect(ctx, 3, 12 + bob, 10, 8, P.white)
  rect(ctx, 4, 11 + bob, 8, 1, P.white)
  rect(ctx, 2, 14 + bob, 1, 4, P.white)
  rect(ctx, 13, 14 + bob, 1, 4, P.white)
  px(ctx, 5, 10 + bob, P.white)
  px(ctx, 10, 10 + bob, P.white)
  rect(ctx, 3, 19 + bob, 10, 1, P.cream)
  if (direction === 'up') {
    rect(ctx, 5, 12 + bob, 6, 5, P.cream)
  } else {
    // The face sits in the fleece, not on top of it: ears, ink face, two eyes.
    rect(ctx, 6, 10 + bob, 4, 5, P.ink)
    px(ctx, 5, 11 + bob, P.ink)
    px(ctx, 10, 11 + bob, P.ink)
    px(ctx, 7, 12 + bob, P.white)
    px(ctx, 9, 12 + bob, P.white)
  }
  rect(ctx, 4, 20, 2, 3, P.ink)
  rect(ctx, 10, 20, 2, 3, P.ink)
}

/** A pig: round, pink, a flat snout and a tail curled into one pixel. */
function drawPig(ctx: Ctx, direction: Direction, step: number): void {
  const bob = step === 0 ? 0 : 1
  if (direction === 'left') {
    const at = (x: number, w: number): number => 16 - x - w
    rect(ctx, at(2, 11), 12 - bob, 11, 9, P.petalPink)
    rect(ctx, at(2, 11), 12 - bob, 11, 1, P.ink)
    rect(ctx, at(11, 5), 13 - bob, 5, 5, P.petalPink)
    rect(ctx, at(14, 2), 14 - bob, 2, 3, P.ink)
    px(ctx, at(12, 1), 14, P.ink)
    rect(ctx, at(3, 2), 21, 2, 3, P.ink)
    rect(ctx, at(8, 2), 21, 2, 3, P.ink)
    return
  }
  rect(ctx, 3, 12 + bob, 10, 8, P.petalPink)
  rect(ctx, 3, 12 + bob, 10, 1, P.ink)
  rect(ctx, 4, 9 + bob, 8, 5, P.petalPink)
  if (direction === 'up') {
    rect(ctx, 6, 10 + bob, 4, 3, P.petalPink)
  } else {
    rect(ctx, 6, 11 + bob, 4, 2, P.ink)
    px(ctx, 6, 11 + bob, P.petalPink)
    px(ctx, 9, 11 + bob, P.petalPink)
    px(ctx, 5, 10 + bob, P.ink)
    px(ctx, 10, 10 + bob, P.ink)
  }
  rect(ctx, 4, 20, 2, 3, P.ink)
  rect(ctx, 10, 20, 2, 3, P.ink)
}

/**
 * The warden of the crossing: a blue coat, a white cap, white gloves and one
 * arm out. The cap is what says what the uniform is for at this size.
 */
function drawWarden(ctx: Ctx, direction: Direction, step: number): void {
  const lift = step === 1 ? 1 : 0
  if (direction === 'left') {
    rect(ctx, 6, 18 - lift, 2, 5, P.tunic)
    rect(ctx, 9, 18, 2, 5, P.tunic)
    rect(ctx, 6, 22 - lift, 2, 2, P.ink)
    rect(ctx, 9, 22, 2, 2, P.ink)
    rect(ctx, 5, 10, 6, 8, P.tunic)
    rect(ctx, 5, 15, 6, 1, P.ink)
    rect(ctx, 3, 11, 2, 3, P.white)
    rect(ctx, 4, 3, 6, 7, P.skin)
    rect(ctx, 3, 1, 8, 3, P.white)
    rect(ctx, 3, 3, 8, 1, P.ink)
    px(ctx, 5, 7, P.ink)
    px(ctx, 3, 6, P.skin)
    return
  }
  rect(ctx, 5, 18 - lift, 2, 5, P.tunic)
  rect(ctx, 9, 18, 2, 5, P.tunic)
  rect(ctx, 5, 22 - lift, 2, 2, P.ink)
  rect(ctx, 9, 22, 2, 2, P.ink)
  rect(ctx, 4, 10, 8, 8, P.tunic)
  rect(ctx, 4, 15, 8, 1, P.ink)
  rect(ctx, 2, 11, 2, 4, P.white)
  rect(ctx, 12, 11, 2, 4, P.white)
  rect(ctx, 5, 4, 6, 6, P.skin)
  rect(ctx, 4, 1, 8, 3, P.white)
  rect(ctx, 4, 3, 8, 1, P.ink)
  if (direction === 'up') {
    rect(ctx, 5, 4, 6, 6, P.ink)
    rect(ctx, 4, 1, 8, 3, P.white)
  } else {
    px(ctx, 6, 7, P.ink)
    px(ctx, 9, 7, P.ink)
  }
}

/** A robot: a box of metal, a slot of an eye, and two legs that lift in turn. */
function drawRobot(ctx: Ctx, direction: Direction, step: number): void {
  const lift = step === 1 ? 1 : 0
  if (direction === 'left') {
    rect(ctx, 6, 18 - lift, 3, 5, P.stoneDark)
    rect(ctx, 9, 18, 3, 5, P.stoneDark)
    rect(ctx, 5, 9, 7, 9, P.stone)
    rect(ctx, 5, 9, 7, 1, P.stoneDark)
    rect(ctx, 3, 12, 2, 4, P.stoneDark)
    rect(ctx, 4, 3, 7, 6, P.stone)
    rect(ctx, 4, 3, 7, 1, P.stoneDark)
    rect(ctx, 5, 5, 3, 2, P.water)
    rect(ctx, 9, 2, 1, 3, P.stoneDark)
    px(ctx, 9, 1, P.ink)
    return
  }
  rect(ctx, 5, 18 - lift, 2, 5, P.stoneDark)
  rect(ctx, 9, 18, 2, 5, P.stoneDark)
  rect(ctx, 4, 10, 8, 8, P.stone)
  rect(ctx, 4, 10, 8, 1, P.stoneDark)
  rect(ctx, 2, 11, 2, 4, P.stoneDark)
  rect(ctx, 12, 11, 2, 4, P.stoneDark)
  rect(ctx, 4, 3, 8, 7, P.stone)
  rect(ctx, 4, 3, 8, 1, P.stoneDark)
  if (direction === 'up') {
    rect(ctx, 6, 5, 4, 3, P.stoneDark)
  } else {
    rect(ctx, 5, 6, 2, 2, P.water)
    rect(ctx, 9, 6, 2, 2, P.water)
    rect(ctx, 6, 9, 4, 1, P.ink)
  }
  rect(ctx, 7, 1, 2, 2, P.ink)
}

/** A ghost: a sheet with two eyes and a hem that lifts and falls with the step. */
function drawGhost(ctx: Ctx, direction: Direction, step: number): void {
  const hem = step === 0 ? 0 : 1
  rect(ctx, 3, 8, 10, 12 + hem, P.white)
  rect(ctx, 4, 6, 8, 3, P.white)
  rect(ctx, 3, 19, 2, 2 - hem, P.white)
  rect(ctx, 7, 20, 2, 1 - hem, P.white)
  rect(ctx, 11, 19, 2, 2 - hem, P.white)
  rect(ctx, 3, 8, 10, 1, P.cream)
  if (direction !== 'up') {
    rect(ctx, 5, 11, 2, 3, P.ink)
    rect(ctx, 9, 11, 2, 3, P.ink)
    rect(ctx, 7, 15, 2, 1, P.ink)
  } else {
    rect(ctx, 5, 12, 6, 2, P.cream)
  }
}

/** A bat: two wings that beat, a body of ink and two white specks of eye. */
function drawBat(ctx: Ctx, _direction: Direction, step: number): void {
  const flap = step === 1 ? 3 : 0
  rect(ctx, 7, 9, 2, 9, P.ink)
  rect(ctx, 2, 7 + flap, 5, 7, P.robe)
  rect(ctx, 9, 7 + flap, 5, 7, P.robe)
  rect(ctx, 3, 8 + flap, 3, 3, P.robeLit)
  rect(ctx, 10, 8 + flap, 3, 3, P.robeLit)
  rect(ctx, 6, 6, 4, 4, P.ink)
  px(ctx, 6, 6, P.white)
  px(ctx, 9, 6, P.white)
  rect(ctx, 6, 5, 1, 1, P.robe)
  rect(ctx, 9, 5, 1, 1, P.robe)
}

/** A spider: eight legs of stone, an ink bead of body, two eyes. */
function drawSpider(ctx: Ctx, _direction: Direction, step: number): void {
  const tap = step === 0 ? 0 : 1
  rect(ctx, 2, 14 + tap, 3, 1, P.stoneDark)
  rect(ctx, 2, 17 - tap, 3, 1, P.stoneDark)
  rect(ctx, 11, 14 + tap, 3, 1, P.stoneDark)
  rect(ctx, 11, 17 - tap, 3, 1, P.stoneDark)
  rect(ctx, 4, 12, 2, 1, P.stoneDark)
  rect(ctx, 4, 19, 2, 1, P.stoneDark)
  rect(ctx, 10, 12, 2, 1, P.stoneDark)
  rect(ctx, 10, 19, 2, 1, P.stoneDark)
  rect(ctx, 5, 13, 6, 6, P.ink)
  rect(ctx, 5, 12, 6, 2, P.ink)
  px(ctx, 6, 14, P.white)
  px(ctx, 9, 14, P.white)
}

/** A skeleton: white bones, a black grin, and a step that rattles. */
function drawSkeleton(ctx: Ctx, direction: Direction, step: number): void {
  const lift = step === 1 ? 1 : 0
  if (direction === 'left') {
    rect(ctx, 6, 17 - lift, 2, 6, P.white)
    rect(ctx, 9, 17, 2, 6, P.white)
    rect(ctx, 6, 22 - lift, 2, 2, P.ink)
    rect(ctx, 9, 22, 2, 2, P.ink)
    rect(ctx, 7, 10, 2, 8, P.white)
    rect(ctx, 5, 11, 2, 2, P.white)
    rect(ctx, 9, 11, 2, 2, P.white)
    rect(ctx, 4, 3, 7, 6, P.white)
    px(ctx, 6, 6, P.ink)
    rect(ctx, 5, 8, 6, 1, P.ink)
    return
  }
  rect(ctx, 5, 17 - lift, 2, 6, P.white)
  rect(ctx, 9, 17, 2, 6, P.white)
  rect(ctx, 5, 22 - lift, 2, 2, P.ink)
  rect(ctx, 9, 22, 2, 2, P.ink)
  rect(ctx, 7, 11, 2, 7, P.white)
  rect(ctx, 5, 12, 2, 1, P.white)
  rect(ctx, 9, 12, 2, 1, P.white)
  rect(ctx, 5, 15, 6, 1, P.white)
  rect(ctx, 4, 3, 8, 7, P.white)
  if (direction === 'up') {
    rect(ctx, 5, 4, 6, 5, P.cream)
  } else {
    rect(ctx, 5, 5, 2, 2, P.ink)
    rect(ctx, 9, 5, 2, 2, P.ink)
    rect(ctx, 6, 8, 4, 1, P.ink)
  }
}

/** An eye the size of a person, with the pupil looking wherever you stand. */
function drawEye(ctx: Ctx, _direction: Direction, step: number): void {
  const bob = step === 0 ? 0 : 1
  rect(ctx, 2, 10 - bob, 12, 8, P.white)
  rect(ctx, 3, 8 - bob, 10, 2, P.white)
  rect(ctx, 4, 18 - bob, 8, 2, P.petalPink)
  rect(ctx, 6, 11 - bob, 4, 5, P.ink)
  rect(ctx, 7, 12 - bob, 2, 2, P.white)
  px(ctx, 3, 11 - bob, P.petalPink)
  px(ctx, 12, 11 - bob, P.petalPink)
  rect(ctx, 5, 20 - bob, 2, 2, P.ink)
  rect(ctx, 9, 20 - bob, 2, 2, P.ink)
}

/** A fountain: a stone basin, a jet of water and the ring around it. */
function drawFountain(ctx: Ctx, _direction: Direction, step: number): void {
  const rise = step === 0 ? 0 : 1
  rect(ctx, 1, 16, 14, 6, P.stone)
  rect(ctx, 1, 16, 14, 1, P.stoneDark)
  rect(ctx, 2, 18, 12, 3, P.water)
  rect(ctx, 3, 19, 10, 1, P.waterLit)
  rect(ctx, 6, 8, 4, 8, P.stone)
  rect(ctx, 6, 8, 4, 1, P.stoneDark)
  rect(ctx, 7, 3 - rise, 2, 6, P.waterLit)
  px(ctx, 6, 4 - rise, P.water)
  px(ctx, 9, 5 - rise, P.water)
  rect(ctx, 5, 6, 6, 2, P.stone)
  rect(ctx, 2, 22, 12, 2, P.stoneDark)
}

/** The same basin in marble: white stone, cream in the shade, the same water. */
function drawFountainMarble(ctx: Ctx, _direction: Direction, step: number): void {
  const rise = step === 0 ? 0 : 1
  rect(ctx, 1, 16, 14, 6, P.white)
  rect(ctx, 1, 16, 14, 1, P.cream)
  rect(ctx, 2, 18, 12, 3, P.water)
  rect(ctx, 3, 19, 10, 1, P.waterLit)
  rect(ctx, 6, 8, 4, 8, P.white)
  rect(ctx, 6, 8, 4, 1, P.cream)
  rect(ctx, 7, 3 - rise, 2, 6, P.waterLit)
  px(ctx, 6, 4 - rise, P.water)
  px(ctx, 9, 5 - rise, P.water)
  rect(ctx, 5, 6, 6, 2, P.white)
  rect(ctx, 2, 22, 12, 2, P.cream)
}

/** A statue on a plinth: one arm up, the other at its side. */
function drawStatue(ctx: Ctx, _direction: Direction, _step: number): void {
  rect(ctx, 3, 21, 10, 3, P.stoneDark)
  rect(ctx, 4, 20, 8, 1, P.stone)
  rect(ctx, 6, 12, 4, 8, P.stone)
  rect(ctx, 5, 13, 1, 5, P.stoneDark)
  rect(ctx, 10, 13, 1, 5, P.stoneDark)
  rect(ctx, 6, 5, 4, 4, P.stone)
  rect(ctx, 5, 4, 6, 1, P.stone)
  rect(ctx, 10, 7, 1, 5, P.stone)
  rect(ctx, 5, 8, 1, 4, P.stone)
  px(ctx, 7, 7, P.ink)
  px(ctx, 9, 7, P.ink)
}

/** The same figure in gold, on a wooden plinth. */
function drawStatueGold(ctx: Ctx, _direction: Direction, _step: number): void {
  rect(ctx, 3, 21, 10, 3, P.woodDark)
  rect(ctx, 4, 20, 8, 1, P.wood)
  rect(ctx, 6, 12, 4, 8, P.gold)
  rect(ctx, 5, 13, 1, 5, P.woodDark)
  rect(ctx, 10, 13, 1, 5, P.woodDark)
  rect(ctx, 6, 5, 4, 4, P.gold)
  rect(ctx, 5, 4, 6, 1, P.gold)
  rect(ctx, 10, 7, 1, 5, P.gold)
  rect(ctx, 5, 8, 1, 4, P.gold)
  px(ctx, 7, 7, P.ink)
  px(ctx, 9, 7, P.ink)
}

/** A guitar left against a wall: a body of wood, a neck, and four strings. */
function drawGuitar(ctx: Ctx, _direction: Direction, _step: number): void {
  rect(ctx, 4, 14, 8, 8, P.wood)
  rect(ctx, 5, 13, 6, 1, P.wood)
  rect(ctx, 6, 17, 4, 3, P.woodDark)
  rect(ctx, 3, 15, 1, 5, P.woodLit)
  rect(ctx, 11, 12, 2, 8, P.woodDark)
  rect(ctx, 8, 3, 2, 10, P.woodDark)
  rect(ctx, 7, 1, 4, 2, P.wood)
  px(ctx, 7, 4, P.white)
  px(ctx, 8, 4, P.white)
  px(ctx, 9, 4, P.white)
}

const CHARACTER_DRAWINGS: Record<CharacterKind, CharacterDrawing> = {
  hero: drawHero,
  farmer: drawFarmer,
  mage: drawMage,
  cat: drawCat,
  cow: drawCow,
  chicken: drawChicken,
  sign: (ctx) => drawSign(ctx),
  chest: (ctx) => drawChest(ctx),
  crate: (ctx) => drawCrate(ctx),
  gem: (ctx, direction, step) => drawGem(ctx, direction, step),
  horse: (ctx, direction, step) => drawHorse(ctx, direction, step),
  boat: (ctx, direction, step) => drawBoat(ctx, direction, step),
  scooter: (ctx, direction, step) => drawScooter(ctx, direction, step),
  ebike: (ctx, direction, step) => drawEbike(ctx, direction, step),
  tree: (ctx, direction, step) => drawDecoTree(ctx, direction, step),
  bush: (ctx, direction, step) => drawDecoBush(ctx, direction, step),
  crop: (ctx) => drawDecoCrop(ctx),
  rock: (ctx) => drawDecoRock(ctx),
  reef: (ctx) => drawDecoReef(ctx),
  lighthouse: (ctx) => drawDecoLighthouse(ctx),
  fence: (ctx) => drawDecoFence(ctx),
  cone: (ctx) => drawDecoCone(ctx),
  window: (ctx) => drawDecoWindow(ctx),
  table: (ctx) => drawFurnTable(ctx),
  bed: (ctx) => drawFurnBed(ctx),
  chair: (ctx, direction) => drawFurnChair(ctx, direction),
  cabinet: (ctx) => drawFurnCabinet(ctx),
  tv: (ctx) => drawFurnTv(ctx),
  trainer: (ctx, direction, step) => drawOrigTrainer(ctx, direction, step),
  nurse: (ctx, direction, step) => drawOrigNurse(ctx, direction, step),
  doctor: (ctx, direction, step) => drawOrigDoctor(ctx, direction, step),
  seller: (ctx, direction, step) => drawOrigSeller(ctx, direction, step),
  slime: (ctx, direction, step) => drawOrigSlime(ctx, direction, step),
  moth: (ctx, direction, step) => drawOrigMoth(ctx, direction, step),
  lizard: (ctx, direction, step) => drawOrigLizard(ctx, direction, step),
  fish: (ctx, direction, step) => drawOrigFish(ctx, direction, step),
  bird: (ctx, direction, step) => drawOrigBird(ctx, direction, step),
  golem: (ctx, direction, step) => drawOrigGolem(ctx, direction, step),
  dog: drawDog,
  sheep: drawSheep,
  pig: drawPig,
  warden: drawWarden,
  robot: drawRobot,
  ghost: drawGhost,
  bat: drawBat,
  spider: drawSpider,
  skeleton: drawSkeleton,
  eye: drawEye,
  fountain: drawFountain,
  'fountain-marble': drawFountainMarble,
  statue: drawStatue,
  'statue-gold': drawStatueGold,
  guitar: drawGuitar,
  plectrum: drawPlectrum,
  'witch-gem': drawWitchGem,
  'sugared-almond': drawSugaredAlmond,
  raviolo: drawRaviolo,
  'sheet-music': drawSheetMusic,
  'magic-mushroom': drawMagicMushroom
}

/** The kinds that do not stand on the ground: a shadow under them would lie. */
const AIRBORNE: CharacterKind[] = ['fish', 'boat', 'reef', 'bird', 'moth', 'ghost', 'bat', 'window']

/**
 * The shadow a character lays on the ground: a flattened diamond of whole
 * pixels, one pixel wider than tall, leaning to the right because the light
 * comes from the top left. Drawn at the feet, before the sprite, so the tile
 * below tints it and the same shadow works on grass, sand and stone.
 */
export function drawFeetShadow(ctx: Ctx, kind: CharacterKind): void {
  if (AIRBORNE.includes(kind)) return
  rect(ctx, 4, -2, 8, 1, P.shadow)
  rect(ctx, 2, -1, 12, 1, P.shadow)
}

const characterCache = new Map<string, HTMLCanvasElement>()

/**
 * The drawing of a character facing somewhere, mid-step (0 still, 1 and 2 with
 * one leg forward).
 */
export function characterImage(
  kind: CharacterKind,
  direction: Direction = 'down',
  step = 0,
  season: Season = 'spring'
): HTMLCanvasElement {
  const key = `${kind}-${direction}-${step}-${season}`
  const cached = characterCache.get(key)
  if (cached) return cached

  const draw = CHARACTER_DRAWINGS[kind] ?? drawFarmer
  const { canvas, ctx } = canvasOf(ART_TILE, CHARACTER_HEIGHT)
  if (direction === 'right') {
    // Drawn facing left, then mirrored: one direction less to look after.
    ctx.translate(ART_TILE, 0)
    ctx.scale(-1, 1)
    draw(ctx, 'left', step)
  } else {
    draw(ctx, direction, step)
  }
  recolour(canvas, season)
  characterCache.set(key, canvas)
  return canvas
}

// ---------------------------------- Portals ----------------------------------
// One drawing per way of leaving a place. They are floor pieces: the hero walks
// over them, so they cannot be tall or they would cover the hero's head.

type PortalDrawing = (ctx: Ctx, frame: number, direction: Direction) => void

/** A dark threshold with a timber frame: the bottom of a doorway. */
function drawDoorPortal(ctx: Ctx, frame: number): void {
  rect(ctx, 1, 2, 14, 13, P.woodDark)
  rect(ctx, 2, 4, 12, 10, P.ink)
  rect(ctx, 2, 4, 12, 1, P.wood)
  rect(ctx, 4 + (frame % 2), 9, 2, 2, P.gold)
  rect(ctx, 1, 15, 14, 1, P.ink)
}

/**
 * A door that does not open: the door, with a keyhole instead of a handle and a
 * board nailed across it. The picture says "chiusa" before the line does.
 */
function drawShutPortal(ctx: Ctx, _frame: number): void {
  rect(ctx, 1, 2, 14, 13, P.woodDark)
  rect(ctx, 2, 4, 12, 10, P.ink)
  rect(ctx, 2, 4, 12, 1, P.wood)
  // The board, nailed on the slant: two nails, four pixels of wood.
  rect(ctx, 3, 8, 10, 2, P.woodDark)
  rect(ctx, 3, 9, 10, 1, P.wood)
  rect(ctx, 4, 8, 1, 2, P.ink)
  rect(ctx, 11, 8, 1, 2, P.ink)
  // The keyhole, in the middle of the board.
  rect(ctx, 7, 11, 2, 2, P.gold)
  rect(ctx, 1, 15, 14, 1, P.ink)
}

/** Three steps climbing away from you. */
function drawStairsUpPortal(ctx: Ctx, _frame: number): void {
  rect(ctx, 1, 12, 14, 3, P.stoneDark)
  rect(ctx, 3, 9, 10, 3, P.stone)
  rect(ctx, 5, 6, 6, 3, P.stoneLit)
  rect(ctx, 1, 11, 14, 1, P.ink)
  rect(ctx, 3, 8, 10, 1, P.ink)
  rect(ctx, 5, 5, 6, 1, P.ink)
}

/** A stairwell going down, each step catching less light. */
function drawStairsDownPortal(ctx: Ctx, _frame: number): void {
  rect(ctx, 1, 1, 14, 14, P.ink)
  rect(ctx, 2, 2, 12, 3, P.stoneLit)
  rect(ctx, 2, 6, 12, 3, P.stone)
  rect(ctx, 2, 10, 12, 3, P.stoneDark)
  rect(ctx, 6, 12, 4, 2, P.ink)
}

/** A rocky mouth with nothing visible inside. */
function drawCavePortal(ctx: Ctx, _frame: number): void {
  rect(ctx, 2, 2, 12, 12, P.stoneDark)
  rect(ctx, 4, 4, 8, 10, P.ink)
  rect(ctx, 3, 1, 10, 2, P.stone)
  rect(ctx, 1, 3, 2, 9, P.stone)
  rect(ctx, 13, 3, 2, 9, P.stone)
}

/** A hole you can see through: a hint of the other side at the far end. */
function drawTunnelPortal(ctx: Ctx, frame: number): void {
  rect(ctx, 1, 4, 14, 8, P.stoneDark)
  rect(ctx, 2, 5, 12, 6, P.ink)
  rect(ctx, 1, 4, 14, 1, P.stone)
  rect(ctx, 6 + (frame % 2), 6, 4, 4, P.waterDark)
}

/** A metal platform, breathing up and down. */
function drawElevatorPortal(ctx: Ctx, frame: number): void {
  const bob = frame % 2
  rect(ctx, 1, 1, 14, 14, P.stoneDark)
  rect(ctx, 2, 2 + bob, 12, 12, P.stone)
  rect(ctx, 3, 3 + bob, 10, 1, P.stoneLit)
  rect(ctx, 6, 8 + bob, 4, 2, P.gold)
  rect(ctx, 3, 12 + bob, 2, 1, P.stoneLit)
  rect(ctx, 11, 12 + bob, 2, 1, P.stoneLit)
}

/** A ring of light that turns on the floor. */
function drawTeleportPortal(ctx: Ctx, frame: number): void {
  rect(ctx, 2, 2, 12, 12, P.robe)
  rect(ctx, 3, 3, 10, 10, P.robeLit)
  rect(ctx, 5, 5, 6, 6, P.robe)
  rect(ctx, 6, 6, 4, 4, P.robeLit)
  // Four sparks, one for each turn of the ring.
  const sparks: Array<[number, number]> = [
    [7, 1],
    [13, 7],
    [7, 13],
    [1, 7]
  ]
  for (let i = 0; i < sparks.length; i++) {
    if (i % 4 === frame % 4) rect(ctx, sparks[i][0], sparks[i][1], 2, 2, P.white)
  }
  rect(ctx, 7, 7, 2, 2, P.white)
}

/** A worn path that runs off the edge of the picture. */
/**
 * The edge of the map: an arrow, and nothing under it. A way out of a scene is the
 * edge of the scene, so painting sand under it said something false about the
 * ground the maker painted — the lawn, the road, the shore stay what they are, and
 * the arrow is the only thing drawn. It points the way the hero leaves, which is
 * decided by the side the portal sits on.
 */
function drawEdgePortal(ctx: Ctx, _frame: number, direction: Direction): void {
  drawEdgeArrow(ctx, direction)
}

/** One row of the arrow, laid across the direction it points at. */
function arrowRow(
  ctx: Ctx,
  direction: Direction,
  along: number,
  width: number,
  colour: string
): void {
  const across = Math.round(ART_TILE / 2 - width / 2)
  const far = ART_TILE - 1 - along
  if (direction === 'up') rect(ctx, across, along, width, 1, colour)
  else if (direction === 'down') rect(ctx, across, far, width, 1, colour)
  else if (direction === 'left') rect(ctx, along, across, 1, width, colour)
  else rect(ctx, far, across, 1, width, colour)
}

/**
 * The arrow of a way out, in ink with a cream body: the rim is what makes it read
 * on grass, sand, stone and water alike, and the four sides are four drawings so
 * the pixels stay square instead of being turned by the canvas.
 */
function drawEdgeArrow(ctx: Ctx, direction: Direction): void {
  const head = [2, 4, 6, 8]
  for (const [step, width] of head.entries()) {
    arrowRow(ctx, direction, 3 + step, width, P.ink)
    if (width > 2) arrowRow(ctx, direction, 3 + step, width - 2, P.cream)
  }
  for (let along = 3 + head.length; along < ART_TILE - 3; along++) {
    arrowRow(ctx, direction, along, 4, P.ink)
    arrowRow(ctx, direction, along, 2, P.cream)
  }
}

/** A carriage waiting at the platform, its wheels turning. */
function drawTrainPortal(ctx: Ctx, frame: number): void {
  // The platform the hero stands on, then the rake of the carriage behind it.
  rect(ctx, 0, 11, ART_TILE, 5, P.stoneDark)
  rect(ctx, 0, 15, ART_TILE, 1, P.ink)
  rect(ctx, 1, 1, 14, 10, P.roof)
  rect(ctx, 2, 2, 12, 3, P.cream)
  // Two wheels, going round:
  const roll = frame % 2
  rect(ctx, 3 + roll, 12, 3, 3, P.ink)
  rect(ctx, 10 - roll, 12, 3, 3, P.ink)
}

/** A little boat at a plank, on water that moves. */
function drawFerryPortal(ctx: Ctx, frame: number): void {
  const sway = frame % 2
  rect(ctx, 0, 0, ART_TILE, ART_TILE, P.water)
  rect(ctx, sway, 3, ART_TILE, 1, P.water)
  rect(ctx, 2, 4, 12, 7, P.wood)
  rect(ctx, 4, 5, 8, 3, P.cream)
  rect(ctx, 2 + sway, 10, 12, 1, P.water)
  px(ctx, ART_TILE - 3, 2, P.cream)
}

/** A bus at the kerb, its door opening. */
function drawBusPortal(ctx: Ctx, frame: number): void {
  rect(ctx, 0, 0, ART_TILE, ART_TILE, P.stoneDark)
  rect(ctx, 1, 1, 14, 12, P.gold)
  rect(ctx, 2, 2, 12, 4, P.ink)
  // The door: wider on the open frame.
  rect(ctx, 3, 7, 3 + (frame % 2), 5, P.ink)
  rect(ctx, 9, 8, 2, 2, P.cream)
  rect(ctx, 1, 14, 14, 1, P.ink)
}

/** A cab with its light on, waiting for someone to raise a hand. */
function drawTaxiPortal(ctx: Ctx, frame: number): void {
  rect(ctx, 0, 0, ART_TILE, ART_TILE, P.stoneDark)
  rect(ctx, 2, 1, 12, 14, P.gold)
  rect(ctx, 4, 4, 8, 6, P.ink)
  // The roof light: on, off, on.
  if (frame % 2 === 0) rect(ctx, 6, 6, 4, 2, P.cream)
  rect(ctx, 4, 13, 3, 2, P.ink)
  rect(ctx, 10, 13, 3, 2, P.ink)
}

/** A gangway with a rope on each side: the way onto a ship. */
function drawShipPortal(ctx: Ctx, _frame: number): void {
  rect(ctx, 0, 0, 6, ART_TILE, P.water)
  rect(ctx, 10, 0, 6, ART_TILE, P.water)
  rect(ctx, 6, 0, 4, ART_TILE, P.wood)
  rect(ctx, 5, 2, 1, 12, P.cream)
  rect(ctx, 10, 2, 1, 12, P.cream)
  rect(ctx, 6, 0, 4, 1, P.ink)
  rect(ctx, 6, 15, 4, 1, P.ink)
}

const PORTAL_DRAWINGS: Record<PortalKind, PortalDrawing> = {
  door: drawDoorPortal,
  'stairs-up': drawStairsUpPortal,
  'stairs-down': drawStairsDownPortal,
  cave: drawCavePortal,
  tunnel: drawTunnelPortal,
  elevator: drawElevatorPortal,
  teleport: drawTeleportPortal,
  edge: drawEdgePortal,
  train: drawTrainPortal,
  ferry: drawFerryPortal,
  bus: drawBusPortal,
  taxi: drawTaxiPortal,
  ship: drawShipPortal,
  shut: drawShutPortal
}

/** How many frames of animation each portal has. */
export const PORTAL_FRAMES: Record<PortalKind, number> = {
  door: 2,
  'stairs-up': 1,
  'stairs-down': 1,
  cave: 1,
  tunnel: 2,
  elevator: 2,
  teleport: 4,
  edge: 1,
  train: 2,
  ferry: 2,
  bus: 2,
  taxi: 2,
  ship: 1,
  shut: 1
}

const portalCache = new Map<string, HTMLCanvasElement>()

/** Which frame a portal is showing at this moment, in milliseconds. */
export function portalFrame(kind: PortalKind, now: number): number {
  const count = PORTAL_FRAMES[kind] ?? 1
  if (count <= 1) return 0
  const speed = kind === 'teleport' ? 170 : 430
  return Math.floor(now / speed) % count
}

/** The drawing of a portal on the floor. */
export function portalImage(
  kind: PortalKind,
  frame = 0,
  direction: Direction = 'up'
): HTMLCanvasElement {
  const count = PORTAL_FRAMES[kind] ?? 1
  const safe = count <= 1 ? 0 : frame % count
  // The edge of the map is the one drawing that turns: the arrow says which side
  // the way out is on, so the cache keeps the four of them apart. Every other way
  // out is the same drawing whatever the portal does.
  const key = kind === 'edge' ? `${kind}-${safe}-${direction}` : `${kind}-${safe}`
  const cached = portalCache.get(key)
  if (cached) return cached
  const { canvas, ctx } = canvasOf(ART_TILE, ART_TILE)
  const draw = PORTAL_DRAWINGS[kind] ?? drawDoorPortal
  draw(ctx, safe, direction)
  portalCache.set(key, canvas)
  return canvas
}

// -------------------------------- The arrow ---------------------------------
// A small blinking chevron that appears when the hero is near the edge of a
// path: it says "there is somewhere else this way" without a word.

function drawHintUp(ctx: Ctx): void {
  // A solid arrow: an ink rim with a cream body. The rim matters, because the
  // arrow has to read on grass, sand, stone and water alike.
  const rows = 8
  for (let y = 0; y < rows; y++) {
    const half = Math.round(y * 0.6) + 1
    rect(ctx, ART_TILE / 2 - half, 2 + y, half * 2 + 1, 1, P.ink)
  }
  rect(ctx, ART_TILE / 2 - 2, 2 + rows, 5, 5, P.ink)
  for (let y = 1; y < rows - 1; y++) {
    const half = Math.max(0, Math.round(y * 0.6))
    rect(ctx, ART_TILE / 2 - half, 2 + y, half * 2 + 1, 1, P.cream)
  }
  rect(ctx, ART_TILE / 2 - 1, 2 + rows, 3, 4, P.cream)
}

const hintCache = new Map<string, HTMLCanvasElement>()

/** The chevron, pointing the way out. */
export function hintImage(direction: Direction): HTMLCanvasElement {
  const cached = hintCache.get(direction)
  if (cached) return cached
  const { canvas, ctx } = canvasOf(ART_TILE, ART_TILE)
  const angle =
    direction === 'up'
      ? 0
      : direction === 'down'
        ? Math.PI
        : direction === 'left'
          ? -Math.PI / 2
          : Math.PI / 2
  ctx.translate(ART_TILE / 2, ART_TILE / 2)
  ctx.rotate(angle)
  ctx.translate(-ART_TILE / 2, -ART_TILE / 2)
  drawHintUp(ctx)
  hintCache.set(direction, canvas)
  return canvas
}

// --------------------------------- Item icons --------------------------------
// One per kind of thing you can carry. They are 16x16 and they are drawn, like
// everything else here: no files, no folders of PNGs.

function drawPotionIcon(ctx: Ctx): void {
  rect(ctx, 7, 3, 2, 2, P.ink)
  rect(ctx, 6, 5, 4, 3, P.cream)
  rect(ctx, 5, 8, 6, 5, P.roof)
  rect(ctx, 4, 9, 8, 4, P.roof)
  px(ctx, 6, 9, P.white)
  rect(ctx, 5, 13, 6, 1, P.roof)
}

function drawKeyIcon(ctx: Ctx): void {
  rect(ctx, 3, 6, 6, 6, P.gold)
  rect(ctx, 5, 8, 2, 2, P.ink)
  rect(ctx, 9, 8, 4, 2, P.gold)
  rect(ctx, 11, 10, 1, 3, P.gold)
  rect(ctx, 9, 10, 1, 2, P.gold)
}

function drawLetterIcon(ctx: Ctx): void {
  rect(ctx, 2, 5, 12, 8, P.cream)
  rect(ctx, 2, 5, 12, 1, P.woodDark)
  rect(ctx, 3, 7, 5, 1, P.woodDark)
  rect(ctx, 8, 7, 5, 1, P.woodDark)
  rect(ctx, 7, 10, 2, 2, P.roof)
}

function drawGemIcon(ctx: Ctx): void {
  rect(ctx, 7, 2, 2, 2, P.white)
  rect(ctx, 6, 4, 4, 2, P.waterLit)
  rect(ctx, 4, 6, 8, 4, P.water)
  rect(ctx, 5, 10, 6, 3, P.water)
  rect(ctx, 6, 13, 4, 1, P.waterLit)
}

function drawLeafIcon(ctx: Ctx): void {
  rect(ctx, 7, 3, 2, 1, P.ink)
  rect(ctx, 5, 4, 4, 2, P.leaf)
  rect(ctx, 4, 6, 7, 3, P.leaf)
  rect(ctx, 5, 9, 6, 2, P.leafDark)
  rect(ctx, 7, 11, 2, 2, P.leafDark)
  px(ctx, 6, 6, P.grassLit)
}

function drawRingIcon(ctx: Ctx): void {
  rect(ctx, 5, 7, 6, 6, P.gold)
  rect(ctx, 6, 8, 4, 4, P.ink)
  rect(ctx, 6, 3, 4, 3, P.petalPink)
  px(ctx, 7, 4, P.white)
  px(ctx, 6, 13, P.white)
}

/**
 * A watering can: a body, a spout going up and out, and a handle. Three shapes,
 * because sixteen pixels forgive nothing.
 */
function drawCanIcon(ctx: Ctx): void {
  rect(ctx, 3, 7, 8, 8, P.stoneLit)
  rect(ctx, 3, 7, 8, 1, P.stone)
  rect(ctx, 3, 13, 8, 2, P.stone)
  // The spout, rising to the right and opening at the top.
  rect(ctx, 11, 6, 2, 2, P.stone)
  rect(ctx, 12, 8, 2, 2, P.stone)
  rect(ctx, 13, 9, 2, 2, P.stoneDark)
  rect(ctx, 4, 5, 1, 3, P.stoneDark)
  rect(ctx, 5, 4, 4, 1, P.stoneDark)
  rect(ctx, 9, 5, 1, 3, P.stoneDark)
}

/** A hoe: a long handle and a blade turned at the bottom. */
function drawHoeIcon(ctx: Ctx): void {
  // The handle runs corner to corner, and the blade sits at the foot of it.
  for (let i = 0; i < 10; i++) px(ctx, 3 + i, 12 - i, P.wood)
  rect(ctx, 2, 2, 3, 2, P.woodLit)
  rect(ctx, 9, 4, 5, 2, P.stone)
  rect(ctx, 10, 6, 4, 2, P.stoneDark)
  rect(ctx, 13, 4, 1, 4, P.stone)
}

const ITEM_DRAWINGS: Record<ItemIcon, (ctx: Ctx) => void> = {
  potion: drawPotionIcon,
  key: drawKeyIcon,
  letter: drawLetterIcon,
  gem: drawGemIcon,
  leaf: drawLeafIcon,
  ring: drawRingIcon,
  can: drawCanIcon,
  hoe: drawHoeIcon
}

const itemCache = new Map<string, HTMLCanvasElement>()

/** The picture of an item, 16x16, drawn once and kept. */
export function itemImage(icon: ItemIcon): HTMLCanvasElement {
  const cached = itemCache.get(icon)
  if (cached) return cached
  const { canvas, ctx } = canvasOf(ART_TILE, ART_TILE)
  const draw = ITEM_DRAWINGS[icon] ?? drawGemIcon
  draw(ctx)
  itemCache.set(icon, canvas)
  return canvas
}

// ---------------------------------- Emotes -----------------------------------
// The four signs a character wears over its head for a moment. Each one is a
// bubble of paper with the mark drawn in ink inside it: a mark on its own is lost
// on the grass, and this has to read on grass, sand and stone alike.

const emoteCache = new Map<EmoteSign, HTMLCanvasElement>()

/** A box with the corners of one pixel left out: all the round a 16px drawing wants. */
function emoteBox(ctx: Ctx, x: number, y: number, w: number, h: number, colour: string): void {
  rect(ctx, x + 1, y, w - 2, 1, colour)
  rect(ctx, x, y + 1, w, h - 2, colour)
  rect(ctx, x + 1, y + h - 1, w - 2, 1, colour)
}

/** The paper every sign is written on, and the tail that points at the head. */
function drawEmoteBubble(ctx: Ctx): void {
  emoteBox(ctx, 1, 0, 14, 11, P.ink)
  emoteBox(ctx, 2, 1, 12, 9, P.cream)
  // The tail, one pixel narrower at every step, so it ends in a point.
  rect(ctx, 5, 11, 4, 1, P.ink)
  rect(ctx, 5, 12, 3, 1, P.ink)
  rect(ctx, 6, 13, 2, 1, P.ink)
  rect(ctx, 6, 11, 2, 1, P.cream)
  rect(ctx, 6, 12, 1, 1, P.cream)
}

function drawEmoteBang(ctx: Ctx): void {
  rect(ctx, 7, 1, 2, 5, P.ink)
  // The dot, with a breath between it and the stroke.
  rect(ctx, 7, 7, 2, 2, P.ink)
}

function drawEmoteQuestion(ctx: Ctx): void {
  rect(ctx, 6, 1, 4, 1, P.ink)
  rect(ctx, 9, 2, 1, 2, P.ink)
  rect(ctx, 8, 4, 1, 1, P.ink)
  rect(ctx, 7, 5, 1, 2, P.ink)
  // The dot of the question, with a breath between it and the stem.
  rect(ctx, 7, 8, 1, 1, P.ink)
}

function drawEmoteHeart(ctx: Ctx): void {
  rect(ctx, 5, 3, 2, 1, P.roof)
  rect(ctx, 9, 3, 2, 1, P.roof)
  rect(ctx, 4, 4, 8, 2, P.roof)
  rect(ctx, 5, 6, 6, 1, P.roof)
  rect(ctx, 6, 7, 4, 1, P.roof)
  rect(ctx, 7, 8, 2, 1, P.roof)
}

function drawEmoteDots(ctx: Ctx): void {
  rect(ctx, 4, 5, 2, 2, P.ink)
  rect(ctx, 7, 5, 2, 2, P.ink)
  rect(ctx, 10, 5, 2, 2, P.ink)
}

const EMOTE_MARKS: Record<EmoteSign, (ctx: Ctx) => void> = {
  '!': drawEmoteBang,
  '?': drawEmoteQuestion,
  heart: drawEmoteHeart,
  dots: drawEmoteDots
}

/** One of the four signs, 16x16, drawn once and kept. */
export function emoteImage(sign: EmoteSign): HTMLCanvasElement {
  const cached = emoteCache.get(sign)
  if (cached) return cached
  const { canvas, ctx } = canvasOf(ART_TILE, ART_TILE)
  drawEmoteBubble(ctx)
  EMOTE_MARKS[sign](ctx)
  emoteCache.set(sign, canvas)
  return canvas
}

/** A little picture of the money of this world: a coin, in gold. */
export function coinImage(): HTMLCanvasElement {
  const cached = itemCache.get('coin')
  if (cached) return cached
  const { canvas, ctx } = canvasOf(ART_TILE, ART_TILE)
  rect(ctx, 4, 4, 8, 8, P.gold)
  rect(ctx, 5, 5, 6, 6, P.woodLit)
  rect(ctx, 7, 6, 2, 4, P.gold)
  itemCache.set('coin', canvas)
  return canvas
}

/** How many drawings have been prepared so far: only the about box uses it. */
export function cachedDrawings(): number {
  return (
    tileCache.size +
    characterCache.size +
    portalCache.size +
    hintCache.size +
    itemCache.size +
    emoteCache.size
  )
}
