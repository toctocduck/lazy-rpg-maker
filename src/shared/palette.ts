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
//
// The other half of the rule is the ladder of values. Two materials that stand
// next to each other on the map — the lawn and the street, the roof and the wall
// — have to differ by enough light that each reads as its own thing at one pixel
// to the tile. When they do not, the dither of a sixteen pixel tile averages them
// into one muddy colour at any zoom, which is what a map used to do here: lawn,
// street and roofs all sat between 43% and 56% of the light, so a village read as
// one bruise. The ladder now is: lawn 60%, roofs, timber and street under 40%,
// plaster above 85%, water in between; and every triple (dark, base, lit) keeps
// that order.

export const PALETTE = {
  /** Outlines, eyes, the darkest ink: never a shadow, always a line. */
  ink: '#14141f',

  // Lawn
  grass: '#6fae55',
  grassDark: '#4f8c40',
  grassLit: '#93d070',

  // Sand, path, beach
  sand: '#dcc08a',
  sandDark: '#c2a570',
  sandLit: '#f0e0b4',

  // Water
  water: '#2f78c6',
  waterDark: '#225c9e',
  waterLit: '#7cbdf0',

  // Stone
  stone: '#747c8e',
  stoneDark: '#3c4152',
  stoneLit: '#9aa3b5',

  // Cobbles and gravel, the grounds of a yard. Both keep the ladder of the
  // stone — dark, base, lit — but the cobbles are warm where the stone is cold,
  // and the gravel is paler and greyer than the sand, so a yard reads as its own
  // place and not as a beach or a pavement.
  cobble: '#a89684',
  cobbleDark: '#736454',
  cobbleLit: '#c9b8a4',

  gravel: '#cdcabc',
  gravelDark: '#a5a294',
  gravelLit: '#e8e5d8',

  // Rock, in the brown of a cliff face: the walls of a cave and of a ruin. The
  // three keep the ladder of the others — dark, base, lit — so a brown wall and
  // a grey one read as two materials and not as two shadows of the same one.
  cliff: '#7a5636',
  cliffDark: '#4a3424',
  cliffLit: '#a87c52',

  // Plaster and timber
  plaster: '#f0e4c8',
  plasterDark: '#d6c8a6',
  wood: '#a06a3e',
  woodDark: '#54331d',
  woodLit: '#c08a5f',

  // Brick, and the floors of a house. The brick keeps the red of the roof but
  // sits under a light mortar, so a brick wall reads lighter than a roof does;
  // the carpet is a wine red, darker than either; and the tile floor is the one
  // cool light ground, so a kitchen floor never merges into the plaster of its
  // own walls.
  brick: '#a04a33',
  brickDark: '#6d2f1f',
  brickLit: '#c4714f',

  carpet: '#7d3a44',
  carpetDark: '#54232c',
  carpetLit: '#a05a63',

  tile: '#cfdbe0',
  tileDark: '#a9b8c0',
  tileLit: '#eaf2f5',

  // The boards of a floor. A floor is the quiet part of a room — the furniture has
  // to read against it — so these are a warmer and lighter wood than the `wood` of
  // a table or of a bridge, and the seam between two boards is a shade darker and
  // never black. A room floored in the same wood as its furniture reads as one
  // wooden box.
  plank: '#b98a52',
  plankDark: '#9a7042',
  plankLit: '#d3a56e',

  // Leaves
  leaf: '#3f8a3c',
  leafDark: '#28602c',

  // Roof
  roof: '#a8402f',
  roofDark: '#78281e',
  roofLit: '#cf6b52',

  /** What everything lays on the ground: a soft dark that lets the tile below
   *  show through, so a shadow works on grass, sand and stone alike. */
  shadow: 'rgba(20, 20, 31, 0.32)',

  // Details
  petalPink: '#e8799b',
  petalYellow: '#f2d95c',
  white: '#fffdf5',
  cream: '#f2e7cd',
  gold: '#e8c451',

  // The fire of the inferno. The lava is the brightest red the palette has, and
  // its crust is dark enough to hold it: a field of it is the one thing on a map
  // that reads hotter than a roof. The lit one is what a flame is at one pixel to
  // the tile, and it is the reason the two of them are here at all.
  lava: '#d9471a',
  lavaDark: '#7c2410',
  lavaLit: '#f7c948',

  // The aftermath of that fire: the warm charcoal of a cinder field, and the grey
  // of the ash that settles on it. The ash is colder and darker than the gravel,
  // so a burnt yard and a pale yard are two different places.
  ember: '#3b2a24',
  ash: '#a9a49a',
  ashDark: '#6d6862',
  ashLit: '#d7d3c9',

  // Ice and snow: a lake that stopped, and the field the weather falls on. The ice
  // is the deeper of the two, because a frozen pond still has to read as water.
  ice: '#9fd2e6',
  iceDark: '#5f9fc4',
  iceLit: '#e4f4fc',
  snow: '#eff5fa',
  snowDark: '#c6d6e4',

  // The crystal of a wizard's castle: a violet of its own, far enough from the
  // violet of a robe that a mage standing on it does not disappear into it.
  crystal: '#8a4a8c',
  crystalDark: '#552b5a',
  crystalLit: '#c483c8',

  // The board of a machine: a near-black teal with the trace of it and the pale
  // of a node. The green is the only neon in the palette, and that is the point:
  // a cyber world has one colour that does not belong to a landscape.
  circuit: '#152a30',
  circuitLit: '#3fd8a8',
  circuitGlow: '#d8fff0',

  // The dream: a lavender so pale it is almost the paper, with the grey of its own
  // shadow. It is the lightest ground there is, and the one with no weight.
  cloud: '#e6e2f4',
  cloudDark: '#c0bade',

  // The marsh: an olive browner than any lawn, with the mud under it and the scum
  // on top. The three keep the ladder, so a flooded field beside a meadow reads as
  // two grounds and not as two greens.
  marsh: '#5b6b3e',
  marshDark: '#39472a',
  marshLit: '#8d9c62',

  // The flesh of the infernal rooms: a warm meat-red, greasy where the light hits
  // it, marbled with the pale of the fat. It is a floor and not a wound.
  flesh: '#a8564d',
  fleshDark: '#6b2f2c',
  fleshLit: '#cf8b7d',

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
    grass: '#68a94c',
    grassDark: '#4a8438',
    grassLit: '#8ecb62',
    leaf: '#3a8536',
    leafDark: '#256028'
  },
  // Autumn: a lawn going over and leaves turned.
  autumn: {
    grass: '#a8a355',
    grassDark: '#827e3e',
    grassLit: '#cbc474',
    leaf: '#c07a35',
    leafDark: '#8a5322'
  },
  // Winter: colour drained out of everything, and no snow: a cold month, not a
  // snowstorm.
  winter: {
    grass: '#93a19a',
    grassDark: '#6f7c76',
    grassLit: '#b0bdb3',
    leaf: '#5f7f74',
    leafDark: '#3f5a54'
  }
}
