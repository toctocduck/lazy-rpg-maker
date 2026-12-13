// Kokoro, the voice engine that runs on this computer.
//
// The voices of the operating system are free and always there, but they are
// different on every machine: the same project does not sound the same on two
// computers. Kokoro 82M is one voice, one file, downloaded once (about ninety
// megabytes) and then read from the disk forever. It is English only: the
// phonemiser that ships with it carries the English data of espeak and nothing
// else, so a line in Italian goes back to the voice of the system. The window of
// preferences says so, and the engine here refuses a language it cannot read
// instead of reading it badly.
//
// Nothing of this reaches the exported game: an exported file is one HTML page
// that has to open with a double click, and a hundred megabytes of model is not
// going to live inside it. The README says that as well.

import { app } from 'electron'
import { promises as fs } from 'node:fs'
import { join } from 'node:path'
import { KOKORO_VOICES } from '../shared/voice'

/** The model this application reads with: the quantised one, ninety megabytes. */
const MODEL = 'onnx-community/Kokoro-82M-v1.0-ONNX'

/** What the window hears while the model arrives, or while it is loaded. */
export interface KokoroProgress {
  status: 'download' | 'load' | 'ready' | 'error'
  file?: string
  loaded?: number
  total?: number
  message?: string
}

export interface KokoroStatus {
  /** The model is on the disk: it can be loaded without a download. */
  cached: boolean
  /** How much of the disk the model takes, in bytes. */
  bytes: number
  /** A download or a load is running. */
  busy: boolean
  /** The model is in memory and can read a line. */
  ready: boolean
}

interface Engine {
  generate(
    text: string,
    options: { voice: string; speed?: number }
  ): Promise<{ toWav(): ArrayBufferLike }>
}

let engine: Engine | null = null
let loading: Promise<Engine> | null = null
/** The number of the last line asked for: an older one gives up its audio. */
let asked = 0

/** Where the model lives: beside the preferences, not inside the application. */
function modelDir(): string {
  return join(app.getPath('userData'), 'kokoro')
}

async function sizeOf(path: string): Promise<number> {
  try {
    const entries = await fs.readdir(path, { withFileTypes: true })
    let total = 0
    for (const entry of entries) {
      const full = join(path, entry.name)
      if (entry.isDirectory()) total += await sizeOf(full)
      else if (entry.isFile()) total += (await fs.stat(full)).size
    }
    return total
  } catch {
    return 0
  }
}

export async function kokoroStatus(): Promise<KokoroStatus> {
  const bytes = await sizeOf(modelDir())
  return {
    // The quantised model alone is ninety megabytes: anything smaller than half
    // of that is a download that never finished.
    cached: bytes > 45 * 1024 * 1024,
    bytes,
    busy: loading !== null,
    ready: engine !== null
  }
}

/**
 * Loads the model, downloading it the first time. `send` hears the bytes as they
 * arrive, so the window can show a bar instead of a frozen button.
 */
export async function kokoroLoad(send: (progress: KokoroProgress) => void): Promise<void> {
  if (engine) {
    send({ status: 'ready' })
    return
  }
  if (!loading) {
    loading = (async () => {
      // The cache directory is a setting of the runtime under kokoro-js, not of
      // kokoro-js itself: its own `env` only carries the path of the wasm files,
      // and a model downloaded through it would land inside the application,
      // where there is nothing to write to once it is installed.
      const runtime = (await import('@huggingface/transformers')) as unknown as {
        env: { cacheDir: string; allowRemoteModels: boolean; allowLocalModels: boolean }
      }
      const where = modelDir()
      await fs.mkdir(where, { recursive: true })
      runtime.env.cacheDir = where
      runtime.env.allowRemoteModels = true
      runtime.env.allowLocalModels = false

      const { KokoroTTS } = (await import('kokoro-js')) as unknown as {
        KokoroTTS: {
          from_pretrained(
            name: string,
            options: {
              dtype: string
              device: string
              progress_callback: (report: {
                status: string
                file?: string
                loaded?: number
                total?: number
              }) => void
            }
          ): Promise<Engine>
        }
      }
      send({ status: 'load' })
      return KokoroTTS.from_pretrained(MODEL, {
        dtype: 'q8',
        device: 'cpu',
        progress_callback: (report) => {
          if (report.status === 'progress') {
            send({
              status: 'download',
              file: report.file,
              loaded: report.loaded,
              total: report.total
            })
          }
        }
      })
    })()
  }
  try {
    engine = await loading
    loading = null
    send({ status: 'ready' })
  } catch (error) {
    loading = null
    engine = null
    send({ status: 'error', message: error instanceof Error ? error.message : String(error) })
    throw error
  }
}

/** The languages this engine can read: English, and only English. */
export function kokoroSpeaks(language: string): boolean {
  return language.toLowerCase().startsWith('en')
}

/**
 * Reads one line and hands back a WAV file, ready for the window to play. Null
 * when the model is not loaded, when the language is not English, or when a
 * newer line arrived while this one was being made.
 */
export async function kokoroSay(request: {
  text: string
  voice: string
  speed?: number
  language?: string
}): Promise<string | null> {
  if (!engine) return null
  if (request.language && !kokoroSpeaks(request.language)) return null
  const text = request.text.replace(/\s+/g, ' ').trim()
  if (!text) return null
  const mine = ++asked
  const voice = (KOKORO_VOICES as readonly string[]).includes(request.voice)
    ? request.voice
    : KOKORO_VOICES[0]
  const audio = await engine.generate(text.slice(0, 480), {
    voice,
    speed: Math.min(2, Math.max(0.5, request.speed ?? 1))
  })
  if (mine !== asked) return null
  return Buffer.from(audio.toWav()).toString('base64')
}

/** Forgets the line being made: the next one is the only one that matters. */
export function kokoroQuiet(): void {
  asked++
}

/** Frees the memory of the model. The files stay, so the next load is quick. */
export function kokoroUnload(): void {
  engine = null
  loading = null
  asked++
}

/** Throws the files away, so the disk goes back to where it was. */
export async function kokoroRemove(): Promise<void> {
  kokoroUnload()
  await fs.rm(modelDir(), { recursive: true, force: true })
}
