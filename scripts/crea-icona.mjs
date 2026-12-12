// Makes build/icon.png without any dependency: a PNG written by hand.
//
// Node can deflate (zlib), and a PNG is just a header, compressed rows and a
// checksum per chunk. That is all it takes to ship an icon that builds on any
// machine, with no ImageMagick to install.

import { deflateSync } from 'node:zlib'
import { mkdirSync, writeFileSync } from 'node:fs'
import { dirname, join } from 'node:path'
import { fileURLToPath } from 'node:url'

const SIZE = 512
const here = dirname(fileURLToPath(import.meta.url))
const output = join(here, '..', 'build', 'icon.png')

const BACKGROUND = [15, 17, 22]
const TILE = [91, 158, 74]
const TILE_DARK = [74, 137, 60]
const MINT = [126, 200, 160]

/** A 32×32 tile of grass, upscaled: the icon is the app, in miniature. */
function pixel(x, y) {
  const cell = Math.floor(x / 8)
  const row = Math.floor(y / 8)
  const insideBoard = x >= 4 && y >= 4 && x < 28 && y < 28
  if (!insideBoard) return BACKGROUND
  // A tree in the middle, like the ones the starter world is full of.
  const dx = x - 16
  const dy = y - 13
  if (dx * dx + dy * dy < 52) return MINT
  if (Math.abs(x - 16) < 2 && y > 18 && y < 26) return [107, 74, 48]
  if ((x * 7 + y * 13 + cell * 5 + row * 3) % 23 === 0) return TILE_DARK
  return TILE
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

// One row per line, each starting with a filter byte (0 = no filter).
const raw = Buffer.alloc(SIZE * (SIZE * 4 + 1))
let cursor = 0
for (let y = 0; y < SIZE; y++) {
  raw[cursor++] = 0
  for (let x = 0; x < SIZE; x++) {
    const [r, g, b] = pixel(Math.floor(x / 16), Math.floor(y / 16))
    raw[cursor++] = r
    raw[cursor++] = g
    raw[cursor++] = b
    raw[cursor++] = 255
  }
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
console.log(`Icon written: ${output}`)
