// Makes the icon of the maker: a portrait of the hero drawn on a 16 by 16
// board, written as a PNG by hand, and the same drawing becomes the Android
// launcher.
//
// Node can deflate (zlib), and a PNG is just a header, compressed rows and a
// checksum per chunk. That is all it takes to ship an icon that builds on any
// machine, with no ImageMagick to install.
//
// The drawing is a table of glyphs, one character per cell, and every glyph
// maps to a colour of src/shared/palette.ts. A portrait instead of a village
// because an icon has to survive at 48 pixels: a head and a pair of shoulders
// still read there, a house, a tree and a road turn into a smudge.
//
//   node scripts/crea-icona.mjs             writes build/ and android/
//   node scripts/crea-icona.mjs --preview   also writes /tmp/icon-*.png to look
//                                           at the drawing at launcher sizes

import { deflateSync } from 'node:zlib'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

/** The drawing is a 16 by 16 board of the game. */
const SIDE = 16
/** The desktop icon: 32 real pixels per cell. */
const DESKTOP = SIDE * 32

const here = dirname(fileURLToPath(import.meta.url))
const root = join(here, '..')
const android = join(root, 'android', 'app', 'src', 'main', 'res')

// Read the palette instead of copying the colours: one source of truth.
const paletteSource = readFileSync(join(root, 'src', 'shared', 'palette.ts'), 'utf8')
const palette = new Map()
for (const match of paletteSource.matchAll(/(\w+):\s*'(#[0-9a-fA-F]{6})'/g)) {
  palette.set(match[1], match[2])
}

function colour(name) {
  const hex = palette.get(name)
  if (!hex) throw new Error(`Colour "${name}" is not in the palette`)
  return [
    Number.parseInt(hex.slice(1, 3), 16),
    Number.parseInt(hex.slice(3, 5), 16),
    Number.parseInt(hex.slice(5, 7), 16)
  ]
}

/**
 * The hero: hair on top and down both sides, a red headband across the crown,
 * two rows of eyes, a mouth, the neck and the tunic of the shoulders. The
 * fringe is short in the middle so the forehead shows, which is what keeps the
 * face from looking like a helmet; the headband puts one warm colour in a
 * drawing that is otherwise brown, skin and blue, and the tunic darkens on its
 * outer edge so the shoulders have a rim instead of ending flat.
 */
const ART = [
  '................',
  '....hhhhhhhh....',
  '...rrrrrrrrrr...',
  '...hhhhhhhhhh...',
  '...hhhsssshhh...',
  '...hssssssssh...',
  '...hseesseesh...',
  '...hseesseesh...',
  '...hssssssssh...',
  '...hsssmssssh...',
  '....ssssssss....',
  '..ttttsssstttt..',
  '.BttttttttttttB.',
  'BttttttttttttttB',
  'BttttttttttttttB',
  'BttttttttttttttB'
]

/**
 * Glyph to colour. The eyes and the mouth are ink like the background, but they
 * are their own glyphs: the background is the one that can be dropped, so the
 * hero can sit on a colour set elsewhere (the Android launcher does exactly
 * that).
 */
const LEGEND = {
  h: 'woodDark',
  s: 'skin',
  e: 'ink',
  m: 'ink',
  t: 'tunic',
  B: 'tunicDark',
  r: 'roof'
}

const cells = ART.map((row, cy) => {
  if (row.length !== SIDE) throw new Error(`Row ${cy} is ${row.length} cells, not ${SIDE}`)
  return [...row].map((glyph, cx) => {
    if (glyph === '.') return null
    const name = LEGEND[glyph]
    if (!name) throw new Error(`Glyph "${glyph}" at ${cx},${cy} has no colour`)
    return colour(name)
  })
})

function cell(cx, cy) {
  return cells[cy][cx]
}

const CRC_TABLE = (() => {
  const table = new Int32Array(256)
  for (let n = 0; n < 256; n++) {
    let c = n
    for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1
    table[n] = c
  }
  return table
})()

function crc32(buffer) {
  let crc = -1
  for (const byte of buffer) crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8)
  return (crc ^ -1) >>> 0
}

function chunk(type, data) {
  const length = Buffer.alloc(4)
  length.writeUInt32BE(data.length)
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(body))
  return Buffer.concat([length, body, crc])
}

/**
 * The drawing as a PNG of `size` by `size` real pixels, each cell a square of
 * whole pixels.
 *
 * - `inset`: the drawing sits inside the middle of a transparent square, which
 *   is what an Android adaptive icon asks for, because the mask keeps only the
 *   middle of the foreground.
 * - `bare`: the background cells turn transparent instead of dark, so the
 *   launcher colour shows through.
 * - `shift`: the drawing moves down by a fraction of the square, which is how a
 *   bust fills the circle instead of floating in it.
 * - `round`: the square becomes a circle with transparent corners, for the
 *   launcher that expects a round icon.
 */
function boardPng(size, { inset = 0, bare = false, shift = 0, round = false } = {}) {
  const inner = Math.round(size * (1 - inset * 2))
  const left = Math.round((size - inner) / 2)
  const top = Math.round((size - inner) / 2 + size * shift)
  const background = bare ? null : colour('ink')
  const centre = size / 2
  const radius = size / 2
  const raw = Buffer.alloc(size * (size * 4 + 1))
  let cursor = 0
  for (let y = 0; y < size; y++) {
    raw[cursor++] = 0 // filter byte: none
    for (let x = 0; x < size; x++) {
      const clear = () => {
        raw[cursor++] = 0
        raw[cursor++] = 0
        raw[cursor++] = 0
        raw[cursor++] = 0
      }
      if (round && Math.hypot(x + 0.5 - centre, y + 0.5 - centre) > radius) {
        clear()
        continue
      }
      const inside = x >= left && y >= top && x < left + inner && y < top + inner
      if (!inside) {
        clear()
        continue
      }
      const cx = Math.min(SIDE - 1, Math.floor(((x - left) * SIDE) / inner))
      const cy = Math.min(SIDE - 1, Math.floor(((y - top) * SIDE) / inner))
      const pixel = cell(cx, cy) ?? background
      if (!pixel) {
        clear()
        continue
      }
      raw[cursor++] = pixel[0]
      raw[cursor++] = pixel[1]
      raw[cursor++] = pixel[2]
      raw[cursor++] = 255
    }
  }
  const header = Buffer.alloc(13)
  header.writeUInt32BE(size, 0)
  header.writeUInt32BE(size, 4)
  header[8] = 8 // bit depth
  header[9] = 6 // colour type: RGBA
  return Buffer.concat([
    Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
    chunk('IHDR', header),
    chunk('IDAT', deflateSync(raw, { level: 9 })),
    chunk('IEND', Buffer.alloc(0))
  ])
}

function write(path, size, options = {}) {
  mkdirSync(dirname(path), { recursive: true })
  writeFileSync(path, boardPng(size, options))
}

// The desktop: one square, the drawing edge to edge.
write(join(root, 'build', 'icon.png'), DESKTOP)

// Android: the launcher at every density, round and square, plus the adaptive
// foreground, which is the hero alone inside the safe middle of a transparent
// square (108dp of canvas, 72dp of safe zone) over the dark the launcher colour
// sets in values/ic_launcher_background.xml. No square of its own, or the mask
// would crop a rectangle out of the circle.
const DENSITIES = [
  ['mdpi', 48],
  ['hdpi', 72],
  ['xhdpi', 96],
  ['xxhdpi', 144],
  ['xxxhdpi', 192]
]
for (const [density, size] of DENSITIES) {
  write(join(android, `mipmap-${density}`, 'ic_launcher.png'), size)
  write(join(android, `mipmap-${density}`, 'ic_launcher_round.png'), size, { round: true })
  // 108dp of canvas for 72dp of content: an inset of a sixth a side, nudged
  // down so the shoulders reach the edge of the circle instead of ending above
  // it.
  write(join(android, `mipmap-${density}`, 'ic_launcher_foreground.png'), Math.round(size * 2.25), {
    inset: 1 / 6,
    bare: true,
    shift: 0.08
  })
}

if (process.argv.includes('--preview')) {
  for (const size of [32, 48, 64, 128]) write(`/tmp/icon-${size}.png`, size)
  write('/tmp/icon-512.png', 512)
  write('/tmp/icon-round.png', 192, { round: true })
}

console.log(
  `Icon written: build/icon.png (${DESKTOP}×${DESKTOP}) and the Android launcher at ${DENSITIES.length} densities`
)
