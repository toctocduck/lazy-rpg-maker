// The palette, and the one rule that keeps the art coherent.
//
// A Game Boy Color background tile could use four colours out of a fixed set,
// and that is exactly the discipline that makes those games look like
// themselves. Here the master palette is bigger (a GBA could show hundreds of
// colours, and alpha lets us shade), but every single drawing, one tile or one
// character, picks at most FOUR of them.
//
// Why it is worth the trouble: a limited palette forces readable shapes. The
// test in test/logic.test.ts counts the colours used by every drawing, so the
// rule cannot quietly rot.

export const PALETTE = {
  /** Outlines, eyes, the darkest ink: never a shadow, always a line. */
  ink: '#14141f',

  // Lawn
  grass: '#5fa34b',
  grassDark: '#3f7a35',
  grassLit: '#86c463',

  // Sand, path, beach
  sand: '#d9be86',
  sandDark: '#b99a63',
  sandLit: '#efdcaa',

  // Water
  water: '#3f86cf',
  waterDark: '#2a5c9c',
  waterLit: '#79b8ea',

  // Stone
  stone: '#7d8496',
  stoneDark: '#4a4f63',
  stoneLit: '#aeb6c6',

  // Plaster and timber
  plaster: '#e6d8b8',
  plasterDark: '#cdbb96',
  wood: '#9a6a3f',
  woodDark: '#6b4326',
  woodLit: '#c79a67',

  // Leaves
  leaf: '#4f9b46',
  leafDark: '#2f6b32',

  // Roof
  roof: '#bf5b45',
  roofDark: '#8c3a2e',
  roofLit: '#dd8168',

  /** What everything lays on the ground: a soft dark that lets the tile below
   *  show through, so a shadow works on grass, sand and stone alike. */
  shadow: 'rgba(20, 20, 31, 0.32)',

  // Details
  petalPink: '#e8799b',
  petalYellow: '#f2d95c',
  white: '#fffdf5',
  cream: '#f2e7cd',
  gold: '#e8c451',

  // People
  skin: '#f2c9a0',
  tunic: '#3f6fd0',
  tunicDark: '#2f549f',
  shirt: '#8a9a4a',
  robe: '#7b4bb5',
  robeLit: '#a97fd8',
  orange: '#e08a3c',
  orangeDark: '#b3662a'
} as const

export type ColourName = keyof typeof PALETTE

/** How many colours one drawing may use. The rule of the whole look. */
export const COLOURS_PER_DRAWING = 4

/**
 * The greens of a season. The palette never changes: what changes is which five
 * of its inks the living things are drawn with, so a summer lawn and an autumn
 * one are the same drawing in two sets of greens.
 */
export interface SeasonGreens {
  grass: string
  grassDark: string
  grassLit: string
  leaf: string
  leafDark: string
}

export const SEASON_GREENS: Record<string, SeasonGreens> = {
  spring: {
    grass: PALETTE.grass,
    grassDark: PALETTE.grassDark,
    grassLit: PALETTE.grassLit,
    leaf: PALETTE.leaf,
    leafDark: PALETTE.leafDark
  },
  // Summer: the same greens, deeper, with the light on them.
  summer: {
    grass: '#57a03f',
    grassDark: '#3a7430',
    grassLit: '#8ac95a',
    leaf: '#469038',
    leafDark: '#2a6329'
  },
  // Autumn: a lawn going over and leaves turned.
  autumn: {
    grass: '#a5a04c',
    grassDark: '#7b7836',
    grassLit: '#c6bd6c',
    leaf: '#c07a35',
    leafDark: '#8a5322'
  },
  // Winter: colour drained out of everything, and no snow: a cold month, not a
  // snowstorm.
  winter: {
    grass: '#8e9c94',
    grassDark: '#6a776f',
    grassLit: '#aab7ad',
    leaf: '#5f7f74',
    leafDark: '#3f5a54'
  }
}
