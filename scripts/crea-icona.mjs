// Makes build/icon.png without any dependency: a PNG written by hand.
//
// Node can deflate (zlib), and a PNG is just a header, compressed rows and a
// checksum per chunk. That is all it takes to ship an icon that builds on any
// machine, with no ImageMagick to install.
//
// The design is the game itself: a 16×16 board of the same tiles, and the
// colours are read from src/shared/palette.ts so the icon cannot drift away
// from what the app actually draws.

import { deflateSync } from 'node:zlib'
import { mkdirSync, readFileSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

/** The icon is a 16×16 board of the game, at 32 real pixels per tile. */
const SIDE = 16
const CELL = 32
const SIZE = SIDE * CELL

const here = dirname(fileURLToPath(import.meta.url))
const output = join(here, '..', 'build', 'icon.png')

// Read the palette instead of copying the colours: one source of truth.
const paletteSource = readFileSync(join(here, '..', 'src', 'shared', 'palette.ts'), 'utf8')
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

const ink = colour('ink')
const grass = colour('grass')
const grassDark = colour('grassDark')
const leaf = colour('leaf')
const leafDark = colour('leafDark')
const wood = colour('woodDark')

/** The board: a dark border, grass, and the tree from the starter village. */
function cell(cx, cy) {
  if (cx === 0 || cy === 0 || cx === SIDE - 1 || cy === SIDE - 1) return ink

  const dx = cx - 8
  const dy = cy - 7
  const distance = dx * dx + dy * dy
  if (distance <= 25) return distance <= 16 ? leaf : leafDark
  if (cx >= 7 && cx <= 8 && cy >= 12) return wood
  if ((cx * 7 + cy * 13) % 17 === 0) return grassDark
  return grass
}

const raw = Buffer.alloc(SIZE * (SIZE * 4 + 1))
let cursor = 0
for (let y = 0; y < SIZE; y++) {
  raw[cursor++] = 0 // filter byte: none
  for (let x = 0; x < SIZE; x++) {
    const [r, g, b] = cell(Math.floor(x / CELL), Math.floor(y / CELL))
    raw[cursor++] = r
    raw[cursor++] = g
    raw[cursor++] = b
    raw[cursor++] = 255
  }
}

function chunk(type, data) {
  const length = Buffer.alloc(4)
  length.writeUInt32BE(data.length)
  const body = Buffer.concat([Buffer.from(type, 'ascii'), data])
  const crc = Buffer.alloc(4)
  crc.writeUInt32BE(crc32(body))
  return Buffer.concat([length, body, crc])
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

const header = Buffer.alloc(13)
header.writeUInt32BE(SIZE, 0)
header.writeUInt32BE(SIZE, 4)
header[8] = 8 // bit depth
header[9] = 6 // colour type: RGBA
header[10] = 0
header[11] = 0
header[12] = 0

const png = Buffer.concat([
  Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]),
  chunk('IHDR', header),
  chunk('IDAT', deflateSync(raw, { level: 9 })),
  chunk('IEND', Buffer.alloc(0))
])

mkdirSync(dirname(output), { recursive: true })
writeFileSync(output, png)
console.log(`Icon written: ${output} (${SIZE}×${SIZE}, palette colours from palette.ts)`)
