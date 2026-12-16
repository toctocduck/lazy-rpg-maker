// The cartridge: the files a handheld library needs, and the zip they go in.
//
// The zip is written by hand (src/shared/zip.ts) and nothing else in the project
// reads it back, so the test reads it back: the central directory, the stored
// bytes, the checksums. A cartridge that only looks like a cartridge would fail
// on the device, where nobody can debug it.

import { describe, expect, it } from 'vitest'
import { buildCartridge } from '../src/shared/cartridge'
import { zip } from '../src/shared/zip'
import { createStarterProject } from '../src/shared/starter-world'

const RUNTIME = '/* the engine */ console.log("cartridge")'

interface ReadEntry {
  name: string
  crc: number
  data: Uint8Array
}

/** A minimal zip reader: stored entries only, which is all we write. */
function readZip(bytes: Uint8Array): ReadEntry[] {
  const view = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength)
  const text = (start: number, length: number): string =>
    new TextDecoder().decode(bytes.subarray(start, start + length))

  // The end of central directory is at the end, after an optional comment.
  let end = bytes.length - 22
  while (end >= 0 && view.getUint32(end, true) !== 0x06054b50) end--
  if (end < 0) throw new Error('no end of central directory')

  const count = view.getUint16(end + 10, true)
  let at = view.getUint32(end + 16, true)
  const entries: ReadEntry[] = []

  for (let index = 0; index < count; index++) {
    if (view.getUint32(at, true) !== 0x02014b50) throw new Error(`bad central header ${index}`)
    const crc = view.getUint32(at + 16, true)
    const size = view.getUint32(at + 24, true)
    const nameLength = view.getUint16(at + 28, true)
    const extraLength = view.getUint16(at + 30, true)
    const commentLength = view.getUint16(at + 32, true)
    const local = view.getUint32(at + 42, true)
    const name = text(at + 46, nameLength)

    if (view.getUint32(local, true) !== 0x04034b50) throw new Error(`bad local header ${name}`)
    const localNameLength = view.getUint16(local + 26, true)
    const localExtraLength = view.getUint16(local + 28, true)
    const start = local + 30 + localNameLength + localExtraLength
    entries.push({ name, crc, data: bytes.subarray(start, start + size) })
    at += 46 + nameLength + extraLength + commentLength
  }
  return entries
}

const CRC_TABLE = (() => {
  const table = new Int32Array(256)
  for (let n = 0; n < 256; n++) {
    let value = n
    for (let bit = 0; bit < 8; bit++) {
      value = value & 1 ? 0xedb88320 ^ (value >>> 1) : value >>> 1
    }
    table[n] = value
  }
  return table
})()

function crc32(data: Uint8Array): number {
  let crc = -1
  for (const byte of data) crc = CRC_TABLE[(crc ^ byte) & 0xff] ^ (crc >>> 8)
  return (crc ^ -1) >>> 0
}

describe('the cartridge', () => {
  const project = createStarterProject()
  project.name = 'The lazy village'
  const cartridge = buildCartridge(project, RUNTIME)

  it('carries the five files a frontend looks for', () => {
    expect(cartridge.files.map((file) => file.name)).toEqual([
      'package.json',
      'index.js',
      'game.json',
      'the-lazy-village.jsg',
      'README.txt'
    ])
  })

  it('names the entry and the size of the picture in package.json', () => {
    const file = cartridge.files.find((entry) => entry.name === 'package.json')
    if (!file) throw new Error('no package.json')
    const parsed = JSON.parse(new TextDecoder().decode(file.data))
    expect(parsed.main).toBe('index.js')
    expect(parsed.jsgame).toEqual({ width: 320, height: 288 })
    expect(parsed.name).toBe('the-lazy-village')
  })

  it('carries the game, unchanged, as game.json', () => {
    const file = cartridge.files.find((entry) => entry.name === 'game.json')
    if (!file) throw new Error('no game.json')
    const loaded = JSON.parse(new TextDecoder().decode(file.data))
    expect(loaded.name).toBe('The lazy village')
    expect(loaded.places[0].map.ground.length).toBe(project.places[0].map.ground.length)
    expect(loaded.places[0].characters).toHaveLength(project.places[0].characters.length)
  })

  it('ships the engine as index.js and an empty marker', () => {
    const runtime = cartridge.files.find((entry) => entry.name === 'index.js')
    const marker = cartridge.files.find((entry) => entry.name.endsWith('.jsg'))
    if (!runtime || !marker) throw new Error('missing files')
    expect(new TextDecoder().decode(runtime.data)).toBe(RUNTIME)
    expect(marker.data.length).toBe(0)
  })

  it('is one archive with the same files inside', () => {
    const read = readZip(cartridge.archive)
    expect(read.map((entry) => entry.name)).toEqual(cartridge.files.map((file) => file.name))
    for (const [index, entry] of read.entries()) {
      expect(Array.from(entry.data)).toEqual(Array.from(cartridge.files[index].data))
      expect(entry.crc).toBe(crc32(entry.data))
    }
  })

  it('names the file after the game, without a slash in sight', () => {
    expect(cartridge.fileName).toBe('The-lazy-village.jsgame')
  })

  it('says in the readme where the file goes', () => {
    const file = cartridge.files.find((entry) => entry.name === 'README.txt')
    if (!file) throw new Error('no readme')
    const readme = new TextDecoder().decode(file.data)
    expect(readme).toContain('RetroArch')
    expect(readme).toContain('game.json')
    expect(readme).toContain('jsgame')
  })
})

describe('the zip writer', () => {
  it('packs many entries and keeps them apart', () => {
    const encoder = new TextEncoder()
    const entries = [
      { name: 'a.txt', data: encoder.encode('one') },
      { name: 'inside/b.txt', data: encoder.encode('two') },
      { name: 'empty.bin', data: new Uint8Array(0) }
    ]
    const read = readZip(zip(entries))
    expect(read.map((entry) => entry.name)).toEqual(['a.txt', 'inside/b.txt', 'empty.bin'])
    expect(new TextDecoder().decode(read[1].data)).toBe('two')
    expect(read[2].data.length).toBe(0)
  })

  it('starts and ends where the format says it does', () => {
    const bytes = zip([{ name: 'a.txt', data: new TextEncoder().encode('one') }])
    expect(bytes[0]).toBe(0x50)
    expect(bytes[1]).toBe(0x4b)
    const view = new DataView(bytes.buffer)
    expect(view.getUint32(bytes.length - 22, true)).toBe(0x06054b50)
  })
})
