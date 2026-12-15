// The sampled bank, played: data URIs of OGG taken from the files of the
// soundfont, decoded once and kept.
//
// A note is asked for only when a song uses it, and a note that has not been
// decoded yet is not lost: the oscillator under the voice plays it, so the first
// pass of a song is chiptune and the next one is not. That is cheaper and more
// honest than decoding eighty-eight buffers for every instrument up front.

const NOTE_NAMES = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B']

/** The name the soundfont gives a pitch: 60 is C4. */
export function noteName(pitch: number): string {
  const octave = Math.floor(pitch / 12) - 1
  return `${NOTE_NAMES[((pitch % 12) + 12) % 12]}${octave}`
}

interface BankBridge {
  read(instrument: string): Promise<string | null>
}

function bridge(): BankBridge | null {
  if (typeof window === 'undefined') return null
  const api = (window as unknown as { lazy?: { bank?: BankBridge } }).lazy
  return api?.bank ?? null
}

const files = new Map<string, Promise<string | null>>()
const ready = new Map<string, AudioBuffer>()
const decoding = new Set<string>()

/** The whole text of an instrument, read once. */
function text(instrument: string): Promise<string | null> {
  const known = files.get(instrument)
  if (known) return known
  const asked = bridge()?.read(instrument) ?? Promise.resolve(null)
  files.set(instrument, asked)
  return asked
}

/** The data URI of one note, out of the file that holds them all. */
export function uriOf(text: string, note: string): string | null {
  const found = new RegExp(`"${note}"\\s*:\\s*"data:audio/[a-z]+;base64,([^"]+)"`).exec(text)
  return found ? found[1] : null
}

function toBytes(base64: string): ArrayBuffer {
  const binary = atob(base64)
  const bytes = new Uint8Array(new ArrayBuffer(binary.length))
  for (let index = 0; index < binary.length; index++) bytes[index] = binary.charCodeAt(index)
  return bytes.buffer
}

async function decode(ctx: BaseAudioContext, instrument: string, pitch: number): Promise<void> {
  const key = `${instrument}|${pitch}`
  if (ready.has(key) || decoding.has(key)) return
  decoding.add(key)
  try {
    const where = await text(instrument)
    if (!where) return
    const uri = uriOf(where, noteName(pitch))
    if (!uri) return
    const buffer = await ctx.decodeAudioData(toBytes(uri))
    ready.set(key, buffer)
  } catch {
    // A note that will not decode is a note the oscillator keeps.
  } finally {
    decoding.delete(key)
  }
}

export interface SampleAsk {
  instrument: string
  pitch: number
  /** When the note starts, on the clock of the context. */
  at: number
  /** The gain the note sings into: the envelope and the level are already on it. */
  into: AudioNode
  ctx: BaseAudioContext
}

/**
 * Plays the sample of a note if it is decoded, and asks for it otherwise. A
 * false answer means the caller should play the oscillator it already knows.
 */
export function playSample(ask: SampleAsk): boolean {
  const key = `${ask.instrument}|${ask.pitch}`
  const buffer = ready.get(key)
  if (!buffer) {
    void decode(ask.ctx, ask.instrument, ask.pitch)
    return false
  }
  const source = ask.ctx.createBufferSource()
  source.buffer = buffer
  // The note's own gain already carries the level and the envelope: the sample
  // goes straight into it, or the same number would be applied twice and the
  // bank would sound quieter than the oscillators it replaces.
  source.connect(ask.into)
  // A held note loops over its own body; what is not a loop simply rings out.
  source.start(Math.max(ask.at, ask.ctx.currentTime))
  return true
}
