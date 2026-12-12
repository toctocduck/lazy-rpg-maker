// The four voices, played for real: WebAudio, no model, no library.
//
// Pulse and triangle are oscillators, the noise channel is a buffer of held-on
// random signs (which is what a shift register sounds like), and notes are
// booked a quarter of a second ahead of the clock, so a slow frame cannot leave
// a hole in the music. The same code plays in the editor, in Play mode and in
// the exported game, because all three have a browser underneath.
//
// Nothing here decides anything: game.ts says which song should be playing and
// this file plays it. The one exception is the audition of a single note, which
// the music window asks for while somebody is writing.

import type { Project } from './doc'
import type { GameState } from './game'
import {
  pitchFrequency,
  songEvents,
  songSeconds,
  type Duty,
  type Song,
  type VoiceId
} from './music'

/** How far ahead notes are booked. One frame lasts less than this. */
const LOOKAHEAD = 0.25
/** Where a noise sample is taken from, in steps per second, before pitching. */
const NOISE_BASE = 22050
/** Headroom for four channels at once: one of them alone would be louder. */
const MASTER_GAIN = 0.55
/** A note never starts later than this after it was asked for. */
const START_GAP = 0.06

interface Playing {
  song: Song
  loop: boolean
  /** The clock reading when the first pass begins. */
  startedAt: number
  /** The clock reading the next pass must be booked at. */
  nextPassAt: number
  /** Set once the single pass of a song that does not loop has been written. */
  finished: boolean
}

let context: AudioContext | null = null
/** The volume of the whole thing, and the switch that silences it. */
let master: GainNode | null = null
let bus: GainNode | null = null
let playing: Playing | null = null
let resumeAskedAt = -1
const noiseBuffers = new WeakMap<BaseAudioContext, AudioBuffer>()
const waveCaches = new WeakMap<BaseAudioContext, Map<Duty, PeriodicWave>>()

/** The context, made the first time somebody asks for a note. */
function audio(): AudioContext | null {
  if (context) return context
  const Ctor =
    typeof window === 'undefined'
      ? undefined
      : window.AudioContext ??
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!Ctor) return null
  try {
    context = new Ctor()
  } catch {
    return null
  }
  master = context.createGain()
  master.gain.value = MASTER_GAIN
  master.connect(context.destination)
  bus = context.createGain()
  bus.gain.value = 1
  bus.connect(master)
  return context
}

/** The shape of a pulse channel: one of the four duty cycles of the hardware. */
function pulseWave(ctx: BaseAudioContext, duty: Duty): PeriodicWave {
  let cache = waveCaches.get(ctx)
  if (!cache) {
    cache = new Map()
    waveCaches.set(ctx, cache)
  }
  const cached = cache.get(duty)
  if (cached) return cached
  const harmonics = 32
  const real = new Float32Array(harmonics + 1)
  const imag = new Float32Array(harmonics + 1)
  const share = duty / 100
  for (let n = 1; n <= harmonics; n++) {
    real[n] = (2 / (n * Math.PI)) * Math.sin(n * Math.PI * share)
  }
  const wave = ctx.createPeriodicWave(real, imag, { disableNormalization: false })
  cache.set(duty, wave)
  return wave
}

/**
 * One second of a shift register held between steps. The buffer is a square
 * wave of random signs and the playback rate gives it a pitch: fast is a hi-hat,
 * slow is a rumble, which is how the noise channel of a handheld behaved.
 */
function noiseBuffer(ctx: BaseAudioContext): AudioBuffer {
  const cached = noiseBuffers.get(ctx)
  if (cached) return cached
  const buffer = ctx.createBuffer(1, Math.round(ctx.sampleRate), ctx.sampleRate)
  const data = buffer.getChannelData(0)
  let value = 1
  let left = 0
  for (let i = 0; i < data.length; i++) {
    if (left <= 0) {
      value = Math.random() < 0.5 ? -1 : 1
      left = 2
    }
    data[i] = value
    left -= 1
  }
  noiseBuffers.set(ctx, buffer)
  return buffer
}

/** How fast the noise buffer must run for a note to sound that high. */
function noisePlaybackRate(pitch: number): number {
  const rate = NOISE_BASE * Math.pow(2, (pitch - 84) / 12)
  return Math.max(120, Math.min(NOISE_BASE * 8, rate)) / NOISE_BASE
}

/** The gain of a channel, from a volume a Game Boy understood. */
export function gainOf(volume: number): number {
  const share = Math.max(0, Math.min(1, volume / 15))
  return Math.pow(share, 1.6)
}

/**
 * Books one note on a context. Everything is set on the audio clock, so a note
 * booked now plays exactly then, whatever the frame rate is doing.
 */
function scheduleNote(
  ctx: BaseAudioContext,
  out: AudioNode,
  voice: VoiceId,
  at: number,
  duration: number,
  pitch: number,
  volume: number,
  duty: Duty
): void {
  if (at < 0 || duration <= 0 || volume <= 0) return
  const level = gainOf(volume) * 0.7
  const gain = ctx.createGain()
  gain.connect(out)
  const end = at + duration
  const release = voice === 'noise' ? 0.01 : 0.03
  gain.gain.setValueAtTime(0, at)
  gain.gain.linearRampToValueAtTime(level, at + 0.004)
  // A held note falls away a little, the way a battery-powered envelope did.
  gain.gain.linearRampToValueAtTime(level * (voice === 'noise' ? 0.35 : 0.72), end)
  gain.gain.linearRampToValueAtTime(0, end + release)

  if (voice === 'noise') {
    const source = ctx.createBufferSource()
    source.buffer = noiseBuffer(ctx)
    source.loop = true
    source.playbackRate.value = noisePlaybackRate(pitch)
    source.connect(gain)
    source.start(at)
    source.stop(end + release + 0.01)
    return
  }
  const osc = ctx.createOscillator()
  if (voice === 'triangle') osc.type = 'triangle'
  else osc.setPeriodicWave(pulseWave(ctx, duty))
  osc.frequency.value = pitchFrequency(pitch)
  osc.connect(gain)
  osc.start(at)
  osc.stop(end + release + 0.01)
}

/**
 * Books a whole pass of a song at a given moment on the clock. Exported because
 * the tests book it on a fake context and count what came out.
 */
export function schedulePass(
  ctx: BaseAudioContext,
  out: AudioNode,
  song: Song,
  at: number
): number {
  for (const event of songEvents(song)) {
    scheduleNote(
      ctx,
      out,
      event.voice,
      at + event.at,
      event.duration,
      event.pitch,
      event.volume,
      event.duty
    )
  }
  return songSeconds(song)
}

// ------------------------------ the player -----------------------------------

/** Starts a song, or does nothing when it is already the one playing. */
export function startMusic(song: Song, loop = song.loop): void {
  const ctx = audio()
  if (!ctx || !bus) return
  if (playing && playing.song.id === song.id) return
  const at = ctx.currentTime
  bus.gain.cancelScheduledValues(at)
  bus.gain.setValueAtTime(0, at)
  bus.gain.linearRampToValueAtTime(1, at + START_GAP)
  playing = { song, loop, startedAt: at + START_GAP, nextPassAt: at + START_GAP, finished: false }
  pumpMusic()
}

/** Silences everything, with a short fade so a stop is not a click. */
export function stopMusic(): void {
  playing = null
  if (!context || !bus) return
  const at = context.currentTime
  // A ramp already in flight is held where it is before the fade down, or a
  // stop during the opening fade would jump to full volume for a moment.
  if (typeof bus.gain.cancelAndHoldAtTime === 'function') {
    bus.gain.cancelAndHoldAtTime(at)
  } else {
    bus.gain.cancelScheduledValues(at)
    bus.gain.setValueAtTime(bus.gain.value, at)
  }
  bus.gain.linearRampToValueAtTime(0, at + 0.04)
}

/**
 * Books whatever falls inside the next quarter of a second. Called once a frame
 * by both hosts, and by the music window while it is previewing.
 */
export function pumpMusic(): void {
  const ctx = context
  if (!ctx || !bus || !playing) return
  // A browser blocks sound until somebody touches the page: this asks again,
  // twice a second, instead of throwing away a song nobody will hear.
  if (ctx.state === 'suspended' && ctx.currentTime - resumeAskedAt > 0.5) {
    resumeAskedAt = ctx.currentTime
    void ctx.resume().catch(() => undefined)
  }
  const horizon = ctx.currentTime + LOOKAHEAD
  let guard = 0
  while (!playing.finished && playing.nextPassAt < horizon && guard < 64) {
    playing.nextPassAt += schedulePass(ctx, bus, playing.song, playing.nextPassAt)
    if (!playing.loop) playing.finished = true
    guard += 1
  }
}

/** Where the song is, in seconds from its beginning, or null when it is silent. */
export function musicPosition(): number | null {
  if (!playing || !context) return null
  const total = songSeconds(playing.song)
  if (total <= 0) return null
  const elapsed = context.currentTime - playing.startedAt
  if (elapsed < 0) return 0
  if (!playing.loop && elapsed >= total) return total
  return playing.loop ? elapsed % total : Math.min(total, elapsed)
}

/** The song that is playing, for the window that draws its playhead. */
export function musicPlaying(): Song | null {
  return playing ? playing.song : null
}

/**
 * What the game wants to hear, once a frame: the engine only writes down a song
 * id, and this is where that wish becomes sound or silence.
 */
export function musicTick(state: GameState, project: Project): void {
  const config = project.music
  const wanted = config.enabled ? state.song : null
  const song = wanted ? config.songs.find((one) => one.id === wanted) ?? null : null
  if (!song) {
    if (playing) stopMusic()
    return
  }
  if (!playing || playing.song.id !== song.id) startMusic(song, song.loop)
  pumpMusic()
}

/** Forgets the music, with no fade to wait for: a closed window is silent. */
export function forgetMusic(): void {
  playing = null
  if (context && bus) {
    bus.gain.cancelScheduledValues(context.currentTime)
    bus.gain.setValueAtTime(1, context.currentTime)
  }
}

/** A single note, so placing one on the grid can be heard while writing it. */
export function auditionNote(voice: VoiceId, pitch: number, volume = 12, duty: Duty = 50): void {
  const ctx = audio()
  if (!ctx || !bus) return
  if (ctx.state === 'suspended') void ctx.resume().catch(() => undefined)
  scheduleNote(ctx, bus, voice, ctx.currentTime + 0.02, 0.18, pitch, volume, duty)
}

// ------------------------------- a wave file ---------------------------------

/**
 * The bytes of a mono 16-bit wave file. Kept apart from the rendering so a test
 * can read the header without an audio device.
 */
export function wavBytes(samples: Float32Array, rate: number): ArrayBuffer {
  const buffer = new ArrayBuffer(44 + samples.length * 2)
  const view = new DataView(buffer)
  const ascii = (at: number, text: string): void => {
    for (let i = 0; i < text.length; i++) view.setUint8(at + i, text.charCodeAt(i))
  }
  ascii(0, 'RIFF')
  view.setUint32(4, 36 + samples.length * 2, true)
  ascii(8, 'WAVE')
  ascii(12, 'fmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 1, true)
  view.setUint32(24, rate, true)
  view.setUint32(28, rate * 2, true)
  view.setUint16(32, 2, true)
  view.setUint16(34, 16, true)
  ascii(36, 'data')
  view.setUint32(40, samples.length * 2, true)
  for (let i = 0; i < samples.length; i++) {
    const value = Math.max(-1, Math.min(1, samples[i]))
    view.setInt16(44 + i * 2, Math.round(value * 32767), true)
  }
  return buffer
}

/**
 * The song as a wave file, rendered off the clock: no device, no output, and it
 * works on a machine with the sound turned off. One pass, plus a breath at the
 * end so the last note is not cut.
 */
export async function renderWav(song: Song, rate = 32000): Promise<Blob> {
  const seconds = songSeconds(song) + 0.4
  const offline = new OfflineAudioContext(1, Math.max(1, Math.ceil(seconds * rate)), rate)
  const out = offline.createGain()
  out.gain.value = MASTER_GAIN
  out.connect(offline.destination)
  schedulePass(offline, out, song, 0.05)
  const buffer = await offline.startRendering()
  return new Blob([wavBytes(buffer.getChannelData(0), rate)], { type: 'audio/wav' })
}
