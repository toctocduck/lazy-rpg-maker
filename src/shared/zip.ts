// A zip, written by hand: a cartridge is one file, and a libretro frontend
// wants it as one.
//
// Entries are stored, not deflated. The engine is about 160 kB and a project a
// few more, so the difference is not worth a dependency, and a stored archive is
// readable by every tool that has ever unzipped anything. The date is fixed so
// the same game always produces the same bytes.

export interface ZipEntry {
  name: string
  data: Uint8Array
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

/** 1980-01-01 00:00, the first date the format can hold: the entries never drift. */
const DOS_TIME = 0
const DOS_DATE = (0 << 9) | (1 << 5) | 1

function writer(size: number): {
  bytes: Uint8Array
  u16: (value: number) => void
  u32: (value: number) => void
  raw: (data: Uint8Array) => void
  at: () => number
} {
  const bytes = new Uint8Array(size)
  const view = new DataView(bytes.buffer)
  let offset = 0
  return {
    bytes,
    u16(value) {
      view.setUint16(offset, value, true)
      offset += 2
    },
    u32(value) {
      view.setUint32(offset, value, true)
      offset += 4
    },
    raw(data) {
      bytes.set(data, offset)
      offset += data.length
    },
    at: () => offset
  }
}

const encoder = new TextEncoder()

/** The archive, as bytes. */
export function zip(entries: ZipEntry[]): Uint8Array {
  const prepared = entries.map((entry) => ({
    name: encoder.encode(entry.name),
    data: entry.data,
    crc: crc32(entry.data)
  }))

  const localSize = prepared.reduce(
    (total, entry) => total + 30 + entry.name.length + entry.data.length,
    0
  )
  const centralSize = prepared.reduce((total, entry) => total + 46 + entry.name.length, 0)
  const out = writer(localSize + centralSize + 22)
  const offsets: number[] = []

  for (const entry of prepared) {
    offsets.push(out.at())
    out.u32(0x04034b50) // local file header
    out.u16(20) // version needed
    out.u16(0) // flags
    out.u16(0) // method: stored
    out.u16(DOS_TIME)
    out.u16(DOS_DATE)
    out.u32(entry.crc)
    out.u32(entry.data.length) // compressed
    out.u32(entry.data.length) // plain
    out.u16(entry.name.length)
    out.u16(0) // extra field
    out.raw(entry.name)
    out.raw(entry.data)
  }

  const centralStart = out.at()
  prepared.forEach((entry, index) => {
    out.u32(0x02014b50) // central directory header
    out.u16(20) // made by
    out.u16(20) // version needed
    out.u16(0) // flags
    out.u16(0) // method: stored
    out.u16(DOS_TIME)
    out.u16(DOS_DATE)
    out.u32(entry.crc)
    out.u32(entry.data.length)
    out.u32(entry.data.length)
    out.u16(entry.name.length)
    out.u16(0) // extra
    out.u16(0) // comment
    out.u16(0) // disk
    out.u16(0) // internal attributes
    out.u32(0) // external attributes
    out.u32(offsets[index])
    out.raw(entry.name)
  })

  const centralEnd = out.at()
  out.u32(0x06054b50) // end of central directory
  out.u16(0) // disk
  out.u16(0) // disk with the directory
  out.u16(prepared.length)
  out.u16(prepared.length)
  out.u32(centralEnd - centralStart)
  out.u32(centralStart)
  out.u16(0) // comment length

  return out.bytes
}
