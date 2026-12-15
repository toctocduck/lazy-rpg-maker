// The sampled bank: eight instruments of FluidR3, downloaded once.
//
// The soundfont is MIT and its samples are already published one instrument per
// file by the soundfonts project, which is what this reads: a file per
// instrument, notes inside as OGG. No parser of SoundFont files lives here, and
// nothing of this reaches the exported game, which keeps the palette N64.

import { app } from 'electron'
import { promises as fs } from 'node:fs'
import { join } from 'node:path'
import { SAMPLED_INSTRUMENTS } from '../shared/banks'

const BASE = 'https://cdn.jsdelivr.net/gh/gleitz/midi-js-soundfonts@gh-pages/FluidR3_GM'

export interface BankStatus {
  /** How many instruments are on the disk. */
  files: number
  bytes: number
  /** Every instrument is here: the bank can be used. */
  cached: boolean
  busy: boolean
}

let busy = false

function dir(): string {
  return join(app.getPath('userData'), 'banks', 'gm')
}

async function sizeOf(): Promise<{ files: number; bytes: number }> {
  let files = 0
  let bytes = 0
  for (const name of SAMPLED_INSTRUMENTS) {
    try {
      const stat = await fs.stat(join(dir(), `${name}.js`))
      if (stat.size > 0) {
        files++
        bytes += stat.size
      }
    } catch {
      /* not there yet */
    }
  }
  return { files, bytes }
}

export async function bankStatus(): Promise<BankStatus> {
  const { files, bytes } = await sizeOf()
  return { files, bytes, cached: files === SAMPLED_INSTRUMENTS.length, busy }
}

/** Downloads the instruments, one by one, and says how far it has come. */
export async function bankDownload(
  send: (progress: {
    status: 'file' | 'done' | 'error'
    name?: string
    loaded?: number
    total?: number
    message?: string
  }) => void
): Promise<void> {
  if (busy) return
  busy = true
  try {
    await fs.mkdir(dir(), { recursive: true })
    let index = 0
    for (const name of SAMPLED_INSTRUMENTS) {
      index++
      const target = join(dir(), `${name}.js`)
      try {
        const stat = await fs.stat(target)
        if (stat.size > 0) {
          send({ status: 'file', name, loaded: index, total: SAMPLED_INSTRUMENTS.length })
          continue
        }
      } catch {
        /* fetch it */
      }
      const response = await fetch(`${BASE}/${name}-ogg.js`)
      if (!response.ok) throw new Error(`${name}: ${response.status}`)
      const text = await response.text()
      const temp = `${target}.${process.pid}.${Date.now()}.tmp`
      await fs.writeFile(temp, text, 'utf8')
      await fs.rename(temp, target)
      send({
        status: 'file',
        name,
        loaded: index,
        total: SAMPLED_INSTRUMENTS.length
      })
    }
    send({ status: 'done' })
  } catch (error) {
    send({ status: 'error', message: error instanceof Error ? error.message : String(error) })
    throw error
  } finally {
    busy = false
  }
}

/** The notes of one instrument, as the file of the soundfont writes them. */
export async function bankRead(instrument: string): Promise<string | null> {
  if (!SAMPLED_INSTRUMENTS.includes(instrument)) return null
  try {
    return await fs.readFile(join(dir(), `${instrument}.js`), 'utf8')
  } catch {
    return null
  }
}

export async function bankRemove(): Promise<void> {
  await fs.rm(dir(), { recursive: true, force: true })
}