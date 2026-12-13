// The voices: the system reads a line aloud, shaped by one letter.
//
// No model is downloaded and none is packed into the exported game. A machine
// with eight gigabytes of memory and a browser already has a speech engine, and
// a single letter (M, F or N) is enough to give a character, a creature or the
// helper a voice of its own: the same voice spoken higher or lower, faster or
// slower. A vintage model such as klattsch would sound more like a 1990 console,
// but it is a file of hundreds of megabytes and a second engine to keep alive
// inside a page that must open with a double click. This file takes the other
// road on purpose, and the README says so.

import type { DollBody } from './doll'
import type { GameState } from './game'

/**
 * How high each letter speaks. The browser reads a line at the chosen pitch,
 * from 0 to 2: below one is a deeper voice, above is a lighter one.
 */
export const VOICE_PITCH: Record<DollBody, number> = {
  M: 0.75,
  F: 1.25,
  N: 1
}

/** How fast each letter speaks. Neutral is a touch slower: a narrator waits. */
export const VOICE_RATE: Record<DollBody, number> = {
  M: 0.95,
  F: 1.05,
  N: 1.1
}

/**
 * The voices of the model this application can read with: the British ones,
 * because the game is written in English first and an English game should sound
 * English. They are the names of the files in the model, not names to show.
 */
export const KOKORO_VOICES = [
  'bf_emma',
  'bm_george',
  'bf_isabella',
  'bm_lewis',
  'bf_alice',
  'bm_fable'
] as const

export type KokoroVoice = (typeof KOKORO_VOICES)[number]

export function voicePitch(body: DollBody): number {
  return VOICE_PITCH[body] ?? 1
}

export function voiceRate(body: DollBody): number {
  return VOICE_RATE[body] ?? 1
}

/** The little a speech engine is asked for: a name and a language. */
export interface SystemVoice {
  name: string
  lang: string
}

/**
 * The voice to read with: the one the maker named, else the first voice that
 * speaks the language of the window, else one in English, else whatever there
 * is. A machine with no voice at all returns null, and the page stays silent.
 */
export function pickSystemVoice<T extends SystemVoice>(
  voices: T[],
  language: string,
  wanted?: string | null
): T | null {
  if (!voices.length) return null
  if (wanted) {
    const named = voices.find((voice) => voice.name === wanted)
    if (named) return named
  }
  // A speech dispatcher built on espeak offers every language crossed with every
  // variant it has — tens of thousands of entries here — and the variants are
  // named "Italian+Adam". The plain voice of a language is the one to take: it is
  // the one a person means by "the Italian voice".
  const plain = voices.filter((voice) => !voice.name.includes('+'))
  const pool = plain.length ? plain : voices
  const tag = language.toLowerCase().slice(0, 2)
  const same = pool.find((voice) => voice.lang.toLowerCase().startsWith(tag))
  if (same) return same
  const english = pool.find((voice) => voice.lang.toLowerCase().startsWith('en'))
  return english ?? pool[0]
}

/** The language of the window, in the short form a voice tag uses. */
export function voiceLanguage(): string {
  if (typeof document === 'undefined') return 'en'
  return document.documentElement.lang || 'en'
}

function hasSpeech(): boolean {
  return typeof window !== 'undefined' && 'speechSynthesis' in window
}

/** Stops whatever is being read, so a new line is not read over an old one. */
export function stopVoice(): void {
  askedFor++
  if (playing) {
    playing.pause()
    playing = null
  }
  if (hasSpeech()) window.speechSynthesis.cancel()
}

export interface SpeakRequest {
  body: DollBody
  /** The language of the window; the voice comes from the system. */
  language?: string
  /** A voice the maker chose by name, for the helper of the editor. */
  voiceName?: string | null
}

/** The half of the bridge that reads with Kokoro, when there is one. */
interface KokoroBridge {
  say(request: {
    text: string
    voice: string
    speed?: number
    language?: string
  }): Promise<string | null>
  quiet(): Promise<void>
}

function kokoro(): KokoroBridge | null {
  if (typeof window === 'undefined') return null
  const api = (window as unknown as { lazy?: { voice?: KokoroBridge } }).lazy
  return api?.voice ? api.voice : null
}

/** Whether the engine can read this language: English, and only English. */
export function kokoroSpeaks(language: string): boolean {
  return language.toLowerCase().startsWith('en')
}

/**
 * What the window chose: the engine and the two voices. A page that never sets
 * this — the exported game — keeps the voices of the system, which is the only
 * thing an HTML file can be sure of.
 */
let chosen: { engine: 'system' | 'kokoro'; voice: string; voiceM: string } = {
  engine: 'system',
  voice: 'bf_emma',
  voiceM: 'bm_george'
}

/** Tells the reader which engine reads from now on. */
export function setVoiceEngine(next: {
  engine: 'system' | 'kokoro'
  voice: string
  voiceM: string
}): void {
  chosen = next
}

/** The one line being played, so a new one does not speak over an old one. */
let playing: HTMLAudioElement | null = null
let askedFor = 0

/**
 * Reads a line with the model, which takes a moment: the audio arrives later and
 * is played then. A line that has been overtaken by a newer one stays unplayed.
 */
async function speakWithKokoro(line: string, request: SpeakRequest, engine: KokoroBridge): Promise<void> {
  const mine = ++askedFor
  await engine.quiet().catch(() => undefined)
  try {
    const wav = await engine.say({
      text: line,
      voice: request.body === 'M' ? chosen.voiceM : chosen.voice,
      speed: voiceRate(request.body),
      language: request.language ?? voiceLanguage()
    })
    if (!wav || mine !== askedFor) return
    playing?.pause()
    playing = new Audio(`data:audio/wav;base64,${wav}`)
    await playing.play().catch(() => undefined)
  } catch {
    // A model that cannot read the line is a model that says nothing: the window
    // has a voice of the system to fall back on, and the next line will use it.
  }
}

/** Reads a line aloud. Returns false when there is no speech engine at all. */
export function speakLine(text: string, request: SpeakRequest): boolean {
  const line = text.replace(/\s+/g, ' ').trim()
  if (!line) return false
  const language = request.language ?? voiceLanguage()
  if (chosen.engine === 'kokoro' && kokoroSpeaks(language)) {
    const engine = kokoro()
    if (engine) {
      stopVoice()
      void speakWithKokoro(line, request, engine)
      return true
    }
  }
  if (!hasSpeech()) return false
  const synth = window.speechSynthesis
  synth.cancel()
  const utterance = new SpeechSynthesisUtterance(line)
  const pick = pickSystemVoice(synth.getVoices(), language, request.voiceName)
  if (pick) utterance.voice = pick
  utterance.lang = pick?.lang ?? (language.toLowerCase().startsWith('it') ? 'it-IT' : 'en-US')
  utterance.pitch = voicePitch(request.body)
  utterance.rate = voiceRate(request.body)
  synth.speak(utterance)
  return true
}

// ---------------------------------- the game ---------------------------------

/** The line that was last read, so a frame loop does not repeat it sixty times. */
let spoken = ''

/**
 * Reads the dialogue of the game, one line at a time, when the world has voices
 * and the player left them on. Called once per frame by play mode and by the
 * exported game, after the drawing has had its say on the dialogue.
 */
export function voiceTick(state: GameState): void {
  const line = state.dialogue
  if (!state.voiceOn || !line) {
    // Closing the box is the end of the sentence: stop reading it.
    if (spoken) {
      spoken = ''
      stopVoice()
    }
    return
  }
  const text = line.lines[line.index] ?? ''
  const key = `${line.speaker}|${line.index}|${text}`
  if (key === spoken) return
  spoken = key
  if (!text.trim()) return
  speakLine(text, { body: line.voice ?? 'N' })
}

/** Forgets which line was read: a new game starts with a silent box. */
export function forgetVoice(): void {
  spoken = ''
  stopVoice()
}
