// The instruments, played for real: WebAudio, no library, no sample.
//
// A melody track is an oscillator: a pulse with one of four duty cycles, a
// triangle, a saw, a sine, or the same noise a drum machine is made of. A drum
// track is eight sounds built out of a sine that falls in pitch (the kick and
// the tom), a burst of noise (the snare, the hats, the shaker, the crash) or
// both (the clap).
//
// Around the notes there is a small chain of effects, kept deliberately short:
// per track a tone, a motion and how much echo it sends; over the whole mix a
// colour and a medium. They are native nodes — a biquad, a delay, an LFO, a
// waveshaper — so the cost is one filter per track, not a pedalboard.
//
// Nothing here decides anything: music.ts says what a song is, game.ts says
// which song should be playing, and this file makes the sound.

import { voiceOf, type VoiceShape } from './banks'
import type { Project } from './doc'
import type { GameState } from './game'
import {
  panOfTrack,
  patternEvents,
  patternRows,
  pitchFrequency,
  rowSeconds,
  songSeconds,
  trackSeconds,
  type ColourId,
  type DrumId,
  type Duty,
  type EchoId,
  type Envelope,
  type InstrumentId,
  type MediaId,
  type MotionId,
  type Pattern,
  type Song,
  type ToneId,
  type Track
} from './music'
import { DEFAULT_FM, type FmPatch } from './fm'

/**
 * Who plays the sampled voices, when there is such a thing: the window of this
 * maker registers a player, the exported game registers nothing and keeps the
 * oscillators, which is what one HTML file can carry.
 */
export interface SamplePlayer {
  play(ask: {
    instrument: string
    pitch: number
    at: number
    into: AudioNode
    ctx: BaseAudioContext
  }): boolean
}

let samplePlayer: SamplePlayer | null = null

export function setSamplePlayer(player: SamplePlayer | null): void {
  samplePlayer = player
}

/** How far ahead notes are booked. One frame lasts less than this. */
const LOOKAHEAD = 0.25
/** Where a noise sample is taken from, in steps per second, before pitching. */
const NOISE_BASE = 22050
/** Headroom for a full mix at once: one track alone would be louder. */
// The whole mix is kept well under full scale: eight tracks at volume 15 sum
// past 1.0 at 0.5 and clip, which is what "max volume" sounds like. 0.32 leaves
// headroom for the drums on top of the melodies.
const MASTER_GAIN = 0.32
/** A note never starts later than this after it was asked for. */
const START_GAP = 0.06

interface Playing {
  song: Song
  loop: boolean
  /** When the first pass of each track begins, on the audio clock. */
  startedAt: number
  /** When the next pass of each track must be booked. */
  nextAt: number[]
  /** Set once the single pass of a track in a song that does not loop is written. */
  finished: boolean[]
}

interface TrackRig {
  /** Where the notes of the track go. */
  input: GainNode
  /** The output stage: gain, tremolo and the echo send hang off it. */
  post: GainNode
  /** Vibrato hands itself to every note; the others do not need it. */
  vibrato: GainNode | null
}

interface Rig {
  tracks: TrackRig[]
  /** Where the whole mix goes before the master gain. */
  out: GainNode
  /** Nodes that must be stopped when the song ends: LFOs, noise, delays. */
  stop: Array<() => void>
}

let context: AudioContext | null = null
/** The volume of the whole thing, and the switch that silences it. */
let master: GainNode | null = null
let bus: GainNode | null = null
let rig: Rig | null = null
let playing: Playing | null = null
let resumeAskedAt = 0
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
  // A soft compressor glues the tracks together before the master gain: four
  // voices stacking past full scale is what clips into harshness.
  const comp = context.createDynamicsCompressor()
  comp.threshold.value = -16
  comp.knee.value = 24
  comp.ratio.value = 3
  comp.attack.value = 0.006
  comp.release.value = 0.28
  master.connect(comp)
  comp.connect(context.destination)
  bus = context.createGain()
  bus.gain.value = 1
  bus.connect(master)
  return context
}

// ---------------------------------- shapes -----------------------------------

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

/** The gain of a track, from a volume a Game Boy understood. */
export function gainOf(volume: number): number {
  const share = Math.max(0, Math.min(1, volume / 15))
  return Math.pow(share, 1.6)
}

/** A curve for a waveshaper: a little drive, or a stepped crush. */
function curveOf(steps: number, amount: number): Float32Array<ArrayBuffer> {
  const length = 1024
  const curve = new Float32Array(length)
  for (let i = 0; i < length; i++) {
    const x = (i / (length - 1)) * 2 - 1
    const shaped = Math.tanh(x * amount)
    curve[i] = steps > 0 ? Math.round(shaped * steps) / steps : shaped
  }
  return curve
}

// --------------------------------- the drums ---------------------------------

/**
 * One drum, booked on the clock. Each one is a handful of nodes and a short
 * envelope: pitched where it has a body, noise where it has a skin.
 */
function scheduleDrum(
  ctx: BaseAudioContext,
  out: AudioNode,
  drum: DrumId,
  at: number,
  level: number
): void {
  if (at < 0 || level <= 0) return
  const gain = ctx.createGain()
  gain.connect(out)
  const envelope = (peak: number, decay: number, hold = 0.004): void => {
    gain.gain.setValueAtTime(0, at)
    gain.gain.linearRampToValueAtTime(peak, at + 0.005)
    if (hold > 0.004) gain.gain.linearRampToValueAtTime(peak * 0.6, at + hold)
    gain.gain.exponentialRampToValueAtTime(0.0005, at + Math.max(0.03, decay))
    gain.gain.linearRampToValueAtTime(0, at + Math.max(0.05, decay + 0.03))
  }
  const sine = (from: number, to: number, decay: number, peak: number): void => {
    const osc = ctx.createOscillator()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(from, at)
    osc.frequency.exponentialRampToValueAtTime(Math.max(20, to), at + Math.max(0.03, decay * 0.7))
    osc.connect(gain)
    osc.start(at)
    osc.stop(at + decay + 0.05)
    envelope(peak, decay)
  }
  const noise = (rate: number, decay: number, peak: number, filter?: 'high' | 'low'): void => {
    const source = ctx.createBufferSource()
    source.buffer = noiseBuffer(ctx)
    source.loop = true
    source.playbackRate.value = rate
    let tail: AudioNode = gain
    if (filter) {
      const biquad = ctx.createBiquadFilter()
      biquad.type = filter === 'high' ? 'highpass' : 'lowpass'
      biquad.frequency.value = filter === 'high' ? 6000 : 3000
      biquad.connect(gain)
      tail = biquad
    }
    source.connect(tail)
    source.start(at)
    source.stop(at + decay + 0.05)
    envelope(peak, decay)
  }

  switch (drum) {
    case 'kick':
      sine(150, 45, 0.26, 0.78 * level)
      return
    case 'tom':
      sine(240, 110, 0.18, 0.7 * level)
      return
    case 'snare': {
      noise(1.9, 0.14, 0.55 * level, 'high')
      const osc = ctx.createOscillator()
      const body = ctx.createGain()
      osc.type = 'triangle'
      osc.frequency.setValueAtTime(190, at)
      body.gain.setValueAtTime(0, at)
      body.gain.linearRampToValueAtTime(0.35 * level, at + 0.004)
      body.gain.exponentialRampToValueAtTime(0.0005, at + 0.11)
      osc.connect(body)
      body.connect(out)
      osc.start(at)
      osc.stop(at + 0.14)
      return
    }
    case 'hat':
      noise(5, 0.04, 0.3 * level, 'high')
      return
    case 'openhat':
      noise(4.2, 0.2, 0.26 * level, 'high')
      return
    case 'crash':
      noise(2.4, 0.9, 0.3 * level, 'high')
      return
    case 'shaker':
      noise(6.5, 0.03, 0.22 * level, 'high')
      return
    case 'clap': {
      // A clap is one hit with a stutter in it: three fast bursts of noise.
      const bursts = [0, 0.012, 0.024]
      for (const offset of bursts) {
        const source = ctx.createBufferSource()
        source.buffer = noiseBuffer(ctx)
        source.loop = true
        source.playbackRate.value = 2.6
        const burst = ctx.createGain()
        burst.gain.setValueAtTime(0, at + offset)
        burst.gain.linearRampToValueAtTime(0.4 * level, at + offset + 0.004)
        burst.gain.exponentialRampToValueAtTime(0.0005, at + offset + 0.06)
        source.connect(burst)
        burst.connect(out)
        source.start(at + offset)
        source.stop(at + offset + 0.08)
      }
      return
    }
    default:
      return
  }
}

// -------------------------------- the notes ----------------------------------

/**
 * Books one FM voice (YM2612 style) on the clock: four sine operators wired by
 * the patch's algorithm, each with its own ADSR, feedback on operator one.
 * The wiring is adapted from RetroChips.js (MIT, see LICENSES/retrochips-MIT.txt).
 * Exported because the tests book it on a fake context.
 */
export function scheduleFm(
  ctx: BaseAudioContext,
  out: AudioNode,
  pitch: number,
  at: number,
  duration: number,
  volume: number,
  patch: FmPatch,
  vibrato: AudioNode | null = null
): void {
  if (at < 0 || duration <= 0 || volume <= 0) return
  const f0 = pitchFrequency(pitch)
  const level = gainOf(volume) * 0.5
  const ops = patch.operators
  const end = at + duration
  const oscs: OscillatorNode[] = []
  const gains: GainNode[] = []
  for (let i = 0; i < 4; i++) {
    const cfg = ops[i] ?? DEFAULT_FM.operators[i]
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    osc.type = 'sine'
    osc.frequency.setValueAtTime(f0 * (cfg.mul === 0 ? 0.5 : cfg.mul), at)
    osc.detune.setValueAtTime(cfg.detune, at)
    const peak = Math.pow(10, -cfg.tl * 2) * level
    // A short but real attack ramp on every operator: a 0-time start is a click.
    const attackEnd = at + Math.max(0.004, cfg.ar)
    const decayEnd = attackEnd + Math.max(0.01, cfg.dr)
    const sustain = Math.max(0.0001, peak * cfg.sl)
    const releaseEnd = end + Math.max(0.01, cfg.rr)
    gain.gain.setValueAtTime(0.0001, at)
    gain.gain.linearRampToValueAtTime(Math.max(0.0001, peak), attackEnd)
    gain.gain.exponentialRampToValueAtTime(sustain, decayEnd)
    gain.gain.setValueAtTime(sustain, end)
    gain.gain.exponentialRampToValueAtTime(0.0001, releaseEnd)
    osc.connect(gain)
    oscs.push(osc)
    gains.push(gain)
  }
  // In FM the modulation depth scales with the base frequency.
  const modScale = f0 * 2.5
  const modGains = gains.map((gain) => {
    const mod = ctx.createGain()
    mod.gain.setValueAtTime(modScale, at)
    gain.connect(mod)
    return mod
  })
  const voiceOut = ctx.createGain()
  voiceOut.gain.setValueAtTime(0.45, at)
  const alg = Math.max(0, Math.min(7, Math.round(patch.algorithm)))
  switch (alg) {
    case 0:
      modGains[0].connect(oscs[1].frequency)
      modGains[1].connect(oscs[2].frequency)
      modGains[2].connect(oscs[3].frequency)
      gains[3].connect(voiceOut)
      break
    case 1:
      modGains[0].connect(oscs[2].frequency)
      modGains[1].connect(oscs[2].frequency)
      modGains[2].connect(oscs[3].frequency)
      gains[3].connect(voiceOut)
      break
    case 2:
      modGains[0].connect(oscs[1].frequency)
      modGains[1].connect(oscs[3].frequency)
      modGains[2].connect(oscs[3].frequency)
      gains[3].connect(voiceOut)
      break
    case 3:
      modGains[0].connect(oscs[1].frequency)
      modGains[1].connect(oscs[2].frequency)
      gains[2].connect(voiceOut)
      gains[3].connect(voiceOut)
      break
    case 4:
      modGains[0].connect(oscs[1].frequency)
      gains[1].connect(voiceOut)
      modGains[2].connect(oscs[3].frequency)
      gains[3].connect(voiceOut)
      break
    case 5:
      modGains[0].connect(oscs[1].frequency)
      modGains[0].connect(oscs[2].frequency)
      modGains[0].connect(oscs[3].frequency)
      gains[1].connect(voiceOut)
      gains[2].connect(voiceOut)
      gains[3].connect(voiceOut)
      break
    case 6:
      modGains[0].connect(oscs[1].frequency)
      gains[1].connect(voiceOut)
      gains[2].connect(voiceOut)
      gains[3].connect(voiceOut)
      break
    case 7:
    default:
      gains[0].connect(voiceOut)
      gains[1].connect(voiceOut)
      gains[2].connect(voiceOut)
      gains[3].connect(voiceOut)
      break
  }
  if (patch.feedback > 0) {
    const fb = ctx.createGain()
    fb.gain.setValueAtTime(patch.feedback * 120, at)
    gains[0].connect(fb)
    fb.connect(oscs[0].frequency)
  }
  if (vibrato) for (const osc of oscs) vibrato.connect(osc.detune)
  voiceOut.connect(out)
  const stopTime = end + Math.max(...ops.map((one) => one.rr)) + 0.1
  for (const osc of oscs) {
    osc.start(at)
    osc.stop(stopTime)
  }
}

/**
 * Books one melodic note on a context. Everything is set on the audio clock, so
 * a note booked now plays exactly then, whatever the frame rate is doing.
 */
function scheduleMelody(
  ctx: BaseAudioContext,
  out: AudioNode,
  instrument: InstrumentId,
  at: number,
  duration: number,
  pitch: number,
  volume: number,
  duty: Duty,
  vibrato: AudioNode | null,
  voice: VoiceShape | null = null,
  envelope: Envelope | null = null,
  fm: FmPatch | null = null
): void {
  if (at < 0 || duration <= 0 || volume <= 0) return
  // The FM voice books its own operators and returns: it has its own envelope.
  if (instrument === 'fm') {
    scheduleFm(ctx, out, pitch, at, duration, volume, fm ?? DEFAULT_FM, vibrato)
    return
  }
  // Notes sit a little lower and start with a soft attack: a 4 ms click at the
  // start of every note is most of what the ear reads as harsh.
  const level = gainOf(volume) * 0.5
  const gain = ctx.createGain()
  gain.connect(out)
  const end = at + duration
  const release = instrument === 'noise' ? 0.02 : 0.07
  const attack = voice ? Math.min(voice.attack, Math.max(0.008, duration * 0.8)) : 0.012
  const fall = voice ? Math.min(voice.fall, Math.max(0.01, duration - attack)) : 0
  const held = voice ? voice.hold : instrument === 'noise' ? 0.5 : 0.8
  // The APU-style envelope owns the volume shape of the note when it is on. A
  // voice keeps its wave, its breath and its vibrato, but not its own fall: what
  // the panel draws as a sweep has to be the sweep that is heard.
  const env = envelope && envelope.on ? envelope : null
  const startShare = env ? Math.max(0, Math.min(1, env.start / 15)) : 1
  const targetShare = env ? (env.direction === 'down' ? 0 : 1) : held
  // Each sweep step is a fixed slice of time, like the APU's 1/64 s, clamped
  // to the note so a short note still gets its whole sweep.
  const sweep = env ? Math.min(Math.max(0, end - at - attack), (env.length + 1) * 0.05) : 0
  gain.gain.setValueAtTime(0, at)
  gain.gain.linearRampToValueAtTime(level * startShare, at + attack)
  if (env) {
    gain.gain.linearRampToValueAtTime(level * targetShare, at + attack + sweep)
    if (sweep < end - at - attack) gain.gain.linearRampToValueAtTime(level * targetShare, end)
  } else if (fall > 0) gain.gain.linearRampToValueAtTime(level * held, at + attack + fall)
  else gain.gain.linearRampToValueAtTime(level * held, end)
  gain.gain.linearRampToValueAtTime(0, end + release)

  if (instrument === 'noise') {
    const source = ctx.createBufferSource()
    source.buffer = noiseBuffer(ctx)
    source.loop = true
    source.playbackRate.value = noisePlaybackRate(pitch)
    source.connect(gain)
    source.start(at)
    source.stop(end + release + 0.01)
    return
  }
  const frequency = pitchFrequency(pitch)
  const clean = (): OscillatorNode => {
    const osc = ctx.createOscillator()
    const wave = voice?.wave ?? instrument
    if (wave === 'pulse') osc.setPeriodicWave(pulseWave(ctx, voice?.duty ?? duty))
    else if (wave === 'saw') osc.type = 'sawtooth'
    else if (wave === 'sine') osc.type = 'sine'
    else osc.type = 'triangle'
    osc.frequency.value = frequency
    return osc
  }

  // A sampled voice first: the bank says which instrument, the player says
  // whether the note is decoded yet. When it is not, the oscillator below plays
  // it, so the song is never silent while the bank warms up.
  const sampled =
    voice?.sample && samplePlayer
      ? samplePlayer.play({
          instrument: voice.sample,
          pitch,
          at,
          into: gain,
          ctx
        })
      : false
  if (sampled) return

  const osc = clean()
  if (vibrato) vibrato.connect(osc.detune)
  osc.connect(gain)
  // A second oscillator a few cents away, quieter, is what turns one saw into a
  // section of strings and one sine into two flutes playing together.
  const doubler = voice?.detune ? clean() : null
  if (doubler && voice?.detune) {
    doubler.detune.value = voice.detune
    const half = ctx.createGain()
    half.gain.value = 0.45
    doubler.connect(half)
    half.connect(gain)
    doubler.start(at)
    doubler.stop(end + release + 0.01)
  }
  // A breath of noise under the note: the air an ocarina or a flute carries.
  if (voice?.breath) {
    const air = ctx.createBufferSource()
    air.buffer = noiseBuffer(ctx)
    air.loop = true
    air.playbackRate.value = noisePlaybackRate(pitch + 12)
    const hush = ctx.createGain()
    hush.gain.value = voice.breath * 0.35
    air.connect(hush)
    hush.connect(gain)
    air.start(at)
    air.stop(end + release + 0.01)
  }
  // The wobble of a voice that is held: a small LFO of its own, on the note and
  // not on the track, so two voices on one track can breathe at different speeds.
  if (voice?.vibrato) {
    const lfo = ctx.createOscillator()
    const depth = ctx.createGain()
    lfo.frequency.value = voice.vibrato.rate
    depth.gain.value = voice.vibrato.cents
    lfo.connect(depth)
    depth.connect(osc.detune)
    if (doubler) depth.connect(doubler.detune)
    lfo.start(at)
    lfo.stop(end + release + 0.01)
  }
  osc.start(at)
  osc.stop(end + release + 0.01)
}

/**
 * Books one pass of one pattern at a given moment on the clock.
 * Exported because the tests book it on a fake context and count what came out.
 */
export function schedulePattern(
  ctx: BaseAudioContext,
  out: AudioNode,
  song: Song,
  track: Track,
  pattern: Pattern,
  at: number,
  vibrato: AudioNode | null = null
): number {
  const events = patternEvents(song, track, pattern)
  for (const event of events) {
    if (event.drum) {
      scheduleDrum(ctx, out, event.drum, at + event.at, gainOf(event.volume))
      continue
    }
    scheduleMelody(
      ctx,
      out,
      event.instrument,
      at + event.at,
      event.duration,
      event.pitch,
      event.volume,
      event.duty,
      vibrato,
      voiceOf(track.voice)?.shape ?? null,
      track.envelope,
      track.fm
    )
  }
  return patternRows(track, pattern) * rowSeconds(song)
}

/** Books every pattern of a track, one after the other. Returns its length. */
export function scheduleTrack(
  ctx: BaseAudioContext,
  out: AudioNode,
  song: Song,
  track: Track,
  at: number,
  vibrato: AudioNode | null = null
): number {
  let cursor = at
  for (const pattern of track.patterns) {
    cursor += schedulePattern(ctx, out, song, track, pattern, cursor, vibrato)
  }
  return cursor - at
}

// -------------------------------- the effects --------------------------------

interface ToneSpec {
  type: BiquadFilterType
  frequency: number
  q: number
}

/** A filter per track: the four tones, and the one that does nothing. */
// "off" is not "no filter": every track goes through a gentle lowpass, because
// the raw upper harmonics of a square or a saw are what sounds harsh. 7200 Hz
// keeps the retro character and takes the edge off.
export const TONES: Record<ToneId, ToneSpec> = {
  off: { type: 'lowpass', frequency: 7200, q: 0.5 },
  warm: { type: 'lowpass', frequency: 2400, q: 0.8 },
  bright: { type: 'highpass', frequency: 700, q: 0.7 },
  thin: { type: 'bandpass', frequency: 1200, q: 1.4 }
}

/** The life of a track, as an LFO to hand to something. */
const MOTIONS: Record<MotionId, { rate: number; depth: number; target: 'pitch' | 'level' | 'delay' }> = {
  off: { rate: 0, depth: 0, target: 'pitch' },
  vibrato: { rate: 5.5, depth: 22, target: 'pitch' },
  tremolo: { rate: 5.2, depth: 0.35, target: 'level' },
  chorus: { rate: 0.55, depth: 0.004, target: 'delay' }
}

/** How much of a track goes to the echo. */
const ECHO_SEND: Record<EchoId, number> = { off: 0, little: 0.22, much: 0.45 }

/** The finish of the whole mix. */
const COLOURS: Record<ColourId, { steps: number; amount: number; lowpass: number }> = {
  off: { steps: 0, amount: 1, lowpass: 18000 },
  warm: { steps: 0, amount: 1.35, lowpass: 5200 },
  drive: { steps: 0, amount: 3.4, lowpass: 8000 },
  crush: { steps: 7, amount: 1.1, lowpass: 6000 }
}

/** The medium the mix was recorded on. */
const MEDIAS: Record<MediaId, { highpass: number; lowpass: number; hiss: number }> = {
  off: { highpass: 20, lowpass: 18000, hiss: 0 },
  tape: { highpass: 70, lowpass: 4200, hiss: 0.004 },
  radio: { highpass: 330, lowpass: 2600, hiss: 0.002 },
  vinyl: { highpass: 60, lowpass: 5200, hiss: 0.012 }
}

/**
 * The impulse of the light reverb: decaying noise from a seeded generator.
 * Seeded, because the wave export must come out the same on every machine.
 */
function reverbImpulse(ctx: BaseAudioContext): AudioBuffer {
  const length = Math.floor(ctx.sampleRate * 1.1)
  const buffer = ctx.createBuffer(1, length, ctx.sampleRate)
  const data = buffer.getChannelData(0)
  let seed = 0x2f6e2b1
  for (let i = 0; i < length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0
    const noise = (seed / 0xffffffff) * 2 - 1
    data[i] = noise * Math.pow(1 - i / length, 2.6)
  }
  return buffer
}

/** Builds the whole chain of a song: its tracks, an echo, a reverb, a colour, a medium. */
function buildRig(ctx: BaseAudioContext, song: Song, destination: AudioNode): Rig {
  const stop: Array<() => void> = []
  const out = ctx.createGain()
  out.gain.value = 1

  // The echo is one delay for the whole song, fed by every track that sends.
  const echo = ctx.createDelay(2)
  echo.delayTime.value = rowSeconds(song) * 6
  const feedback = ctx.createGain()
  feedback.gain.value = 0.34
  const echoReturn = ctx.createGain()
  echoReturn.gain.value = 0.55
  echo.connect(feedback)
  feedback.connect(echo)
  echo.connect(echoReturn)
  echoReturn.connect(out)

  const tracks: TrackRig[] = song.tracks.map((track, index) => {
    const input = ctx.createGain()
    input.gain.value = 1
    const filter = ctx.createBiquadFilter()
    const tone = TONES[track.tone] ?? TONES.off
    filter.type = tone.type
    filter.frequency.value = tone.frequency
    filter.Q.value = tone.q
    const post = ctx.createGain()
    post.gain.value = 1
    let vibrato: GainNode | null = null
    const motion = MOTIONS[track.motion] ?? MOTIONS.off
    let lfo: OscillatorNode | null = null
    let lfoDepth: GainNode | null = null

    if (motion.target === 'delay') {
      // A chorus is a short delay that breathes: the track goes through it.
      const delay = ctx.createDelay(0.2)
      delay.delayTime.value = 0.018
      lfo = ctx.createOscillator()
      lfo.type = 'sine'
      lfo.frequency.value = motion.rate
      lfoDepth = ctx.createGain()
      lfoDepth.gain.value = motion.depth
      lfo.connect(lfoDepth)
      lfoDepth.connect(delay.delayTime)
      input.connect(filter)
      filter.connect(delay)
      delay.connect(post)
      lfo.start()
      stop.push(() => lfo?.stop())
    } else {
      input.connect(filter)
      filter.connect(post)
      if (motion.target === 'pitch') {
        lfo = ctx.createOscillator()
        lfo.type = 'sine'
        lfo.frequency.value = motion.rate
        lfoDepth = ctx.createGain()
        lfoDepth.gain.value = motion.depth
        lfo.connect(lfoDepth)
        vibrato = lfoDepth
        lfo.start()
        stop.push(() => lfo?.stop())
      } else if (motion.target === 'level') {
        // Tremolo: the level of the track is pushed up and down around a middle.
        post.gain.value = 0.62
        lfo = ctx.createOscillator()
        lfo.type = 'sine'
        lfo.frequency.value = motion.rate
        lfoDepth = ctx.createGain()
        lfoDepth.gain.value = motion.depth
        lfo.connect(lfoDepth)
        lfoDepth.connect(post.gain)
        lfo.start()
        stop.push(() => lfo?.stop())
      }
    }

    // Stereo: each track has a place in the field — its own pan when one is
    // set, the automatic spread otherwise, drums in the middle.
    if (typeof ctx.createStereoPanner === 'function') {
      const panner = ctx.createStereoPanner()
      panner.pan.value = track.pan ?? panOfTrack(song, index)
      post.connect(panner)
      panner.connect(out)
    } else {
      post.connect(out)
    }
    const send = ECHO_SEND[track.echo] ?? 0
    if (send > 0) {
      const amount = ctx.createGain()
      amount.gain.value = send
      post.connect(amount)
      amount.connect(echo)
    }
    return { input, post, vibrato }
  })

  // A light reverb over the sum of the tracks: one convolver whose impulse is
  // noise from a seeded generator, so the wave export is byte-identical on every
  // machine (Math.random in a render would not be). The dry path stays dominant.
  const mix = ctx.createGain()
  const dry = ctx.createGain()
  dry.gain.value = 0.85
  const verb = ctx.createConvolver()
  verb.buffer = reverbImpulse(ctx)
  const wet = ctx.createGain()
  wet.gain.value = 0.15
  out.connect(dry)
  dry.connect(mix)
  out.connect(verb)
  verb.connect(wet)
  wet.connect(mix)

  // Colour: a shaper and a filter over everything, or nothing at all.
  const colour = COLOURS[song.colour] ?? COLOURS.off
  let tail: AudioNode = mix
  if (colour.amount !== 1 || colour.steps > 0) {
    const shaper = ctx.createWaveShaper()
    shaper.curve = curveOf(colour.steps, colour.amount)
    shaper.oversample = '2x'
    tail.connect(shaper)
    tail = shaper
  }
  if (colour.lowpass < 18000) {
    const lowpass = ctx.createBiquadFilter()
    lowpass.type = 'lowpass'
    lowpass.frequency.value = colour.lowpass
    lowpass.Q.value = 0.6
    tail.connect(lowpass)
    tail = lowpass
  }

  // Media: the band of a tape, a radio or a record, and the hiss it brings.
  const media = MEDIAS[song.media] ?? MEDIAS.off
  if (media.highpass > 20) {
    const highpass = ctx.createBiquadFilter()
    highpass.type = 'highpass'
    highpass.frequency.value = media.highpass
    highpass.Q.value = 0.6
    tail.connect(highpass)
    tail = highpass
  }
  if (media.lowpass < 18000) {
    const lowpass = ctx.createBiquadFilter()
    lowpass.type = 'lowpass'
    lowpass.frequency.value = media.lowpass
    lowpass.Q.value = 0.6
    tail.connect(lowpass)
    tail = lowpass
  }
  if (media.hiss > 0) {
    const source = ctx.createBufferSource()
    source.buffer = noiseBuffer(ctx)
    source.loop = true
    const hiss = ctx.createGain()
    hiss.gain.value = media.hiss
    const shelf = ctx.createBiquadFilter()
    shelf.type = 'highpass'
    shelf.frequency.value = 1200
    source.connect(shelf)
    shelf.connect(hiss)
    hiss.connect(tail)
    source.start()
    stop.push(() => source.stop())
  }
  tail.connect(destination)
  return { tracks, out, stop }
}

/** Takes a rig apart: nothing keeps running after the music stops. */
function dropRig(old: Rig | null): void {
  if (!old) return
  for (const stopNode of old.stop) {
    try {
      stopNode()
    } catch {
      // A node that was already stopped is a node that is already silent.
    }
  }
  try {
    old.out.disconnect()
    for (const track of old.tracks) {
      track.input.disconnect()
      track.post.disconnect()
    }
  } catch {
    // Disconnecting twice is not an error worth telling anybody about.
  }
}

// ------------------------------ the player -----------------------------------

/** Starts a song, or does nothing when it is already the one playing. */
export function startMusic(song: Song, loop = song.loop): void {
  const ctx = audio()
  if (!ctx || !bus) return
  if (playing && playing.song.id === song.id) return
  const at = ctx.currentTime
  dropRig(rig)
  rig = buildRig(ctx, song, bus)
  bus.gain.cancelScheduledValues(at)
  bus.gain.setValueAtTime(0, at)
  bus.gain.linearRampToValueAtTime(1, at + START_GAP)
  const startedAt = at + START_GAP
  playing = {
    song,
    loop,
    startedAt,
    nextAt: song.tracks.map(() => startedAt),
    finished: song.tracks.map(() => false)
  }
  pumpMusic()
}

/** Silences everything, with a short fade so a stop is not a click. */
export function stopMusic(): void {
  playing = null
  const old = rig
  rig = null
  if (context && bus) {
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
  // The effects are torn down once the fade is over, so a stop is not a click.
  if (old) setTimeout(() => dropRig(old), 120)
}

/**
 * Books whatever falls inside the next quarter of a second, track by track:
 * every track has its own length, so every track has its own queue.
 */
export function pumpMusic(): void {
  const ctx = context
  const state = playing
  const current = rig
  if (!ctx || !current || !state) return
  // A browser blocks sound until somebody touches the page: this asks again,
  // twice a second, instead of throwing away a song nobody will hear. The clock
  // is the wall clock, because a suspended context does not advance its own: a
  // second ask timed on the audio clock would never come.
  if (ctx.state === 'suspended' && Date.now() - resumeAskedAt > 500) {
    resumeAskedAt = Date.now()
    void ctx.resume().catch(() => undefined)
  }
  const horizon = ctx.currentTime + LOOKAHEAD
  const loop = state.loop
  state.song.tracks.forEach((track, index) => {
    if (state.finished[index]) return
    let guard = 0
    while (state.nextAt[index] < horizon && guard < 32) {
      const length = scheduleTrack(
        ctx,
        current.tracks[index].input,
        state.song,
        track,
        state.nextAt[index],
        current.tracks[index].vibrato
      )
      state.nextAt[index] += Math.max(0.05, length)
      if (!loop) state.finished[index] = true
      guard += 1
    }
  })
}

/** Where each track is, for a window that draws a playhead in every lane. */
export interface TrackPosition {
  /** Which pattern of the track is sounding. */
  pattern: number
  /** Seconds from the beginning of that pattern. */
  offset: number
}

export function musicPositions(): TrackPosition[] | null {
  const state = playing
  if (!state || !context) return null
  const elapsed = context.currentTime - state.startedAt
  const loop = state.loop
  return state.song.tracks.map((track) => {
    const total = trackSeconds(state.song, track)
    if (total <= 0) return { pattern: 0, offset: 0 }
    const at = loop ? ((elapsed % total) + total) % total : Math.max(0, Math.min(total, elapsed))
    let cursor = 0
    for (let index = 0; index < track.patterns.length; index++) {
      const length = patternRows(track, track.patterns[index]) * rowSeconds(state.song)
      if (at < cursor + length || index === track.patterns.length - 1) {
        return { pattern: index, offset: Math.max(0, at - cursor) }
      }
      cursor += length
    }
    return { pattern: 0, offset: 0 }
  })
}

/** Where the longest track is, in seconds: what a single line would follow. */
export function musicPosition(): number | null {
  if (!playing || !context) return null
  const elapsed = context.currentTime - playing.startedAt
  const total = songSeconds(playing.song)
  if (total <= 0) return null
  return Math.max(0, Math.min(total, elapsed))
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
  dropRig(rig)
  rig = null
  if (context && bus) {
    bus.gain.cancelScheduledValues(context.currentTime)
    bus.gain.setValueAtTime(1, context.currentTime)
  }
}

/** A single note, so placing one on the grid can be heard while writing it. */
export function auditionNote(
  instrument: InstrumentId,
  pitch: number,
  volume = 12,
  duty: Duty = 50,
  voiceId: string | null = null
): void {
  const ctx = audio()
  if (!ctx || !bus) return
  if (ctx.state === 'suspended') void ctx.resume().catch(() => undefined)
  scheduleMelody(
    ctx,
    bus,
    instrument,
    ctx.currentTime + 0.02,
    0.18,
    pitch,
    volume,
    duty,
    null,
    voiceOf(voiceId)?.shape ?? null
  )
}

/** A single drum, for the same reason. */
export function auditionDrum(drum: DrumId, volume = 12): void {
  const ctx = audio()
  if (!ctx || !bus) return
  if (ctx.state === 'suspended') void ctx.resume().catch(() => undefined)
  scheduleDrum(ctx, bus, drum, ctx.currentTime + 0.02, gainOf(volume))
}

// ------------------------------- a wave file ---------------------------------

/**
 * The bytes of a stereo 16-bit wave file, left and right interleaved. Kept apart
 * from the rendering so a test can read the header without an audio device.
 */
export function wavBytes(left: Float32Array, right: Float32Array, rate: number): ArrayBuffer {
  const frames = Math.min(left.length, right.length)
  const buffer = new ArrayBuffer(44 + frames * 4)
  const view = new DataView(buffer)
  const ascii = (at: number, text: string): void => {
    for (let i = 0; i < text.length; i++) view.setUint8(at + i, text.charCodeAt(i))
  }
  ascii(0, 'RIFF')
  view.setUint32(4, 36 + frames * 4, true)
  ascii(8, 'WAVE')
  ascii(12, 'fmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, 1, true)
  view.setUint16(22, 2, true)
  view.setUint32(24, rate, true)
  view.setUint32(28, rate * 4, true)
  view.setUint16(32, 4, true)
  view.setUint16(34, 16, true)
  ascii(36, 'data')
  view.setUint32(40, frames * 4, true)
  for (let i = 0; i < frames; i++) {
    const l = Math.max(-1, Math.min(1, left[i]))
    const r = Math.max(-1, Math.min(1, right[i]))
    view.setInt16(44 + i * 4, Math.round(l * 32767), true)
    view.setInt16(44 + i * 4 + 2, Math.round(r * 32767), true)
  }
  return buffer
}

/**
 * The song as a wave file, rendered off the clock: no device, no output, and it
 * works on a machine with the sound turned off. One pass of every track, plus a
 * breath at the end so the last note is not cut. The effects go in too, because
 * they are part of what the song sounds like.
 */
export async function renderWav(song: Song, rate = 32000): Promise<Blob> {
  const seconds = songSeconds(song) + 1.2
  const offline = new OfflineAudioContext(2, Math.max(1, Math.ceil(seconds * rate)), rate)
  const volume = offline.createGain()
  volume.gain.value = MASTER_GAIN
  // The same soft compressor the live mix uses, so a wave file sounds like the game.
  const comp = offline.createDynamicsCompressor()
  comp.threshold.value = -16
  comp.knee.value = 24
  comp.ratio.value = 3
  comp.attack.value = 0.006
  comp.release.value = 0.28
  volume.connect(comp)
  comp.connect(offline.destination)
  const built = buildRig(offline, song, volume)
  song.tracks.forEach((track, index) => {
    scheduleTrack(offline, built.tracks[index].input, song, track, 0.05, built.tracks[index].vibrato)
  })
  const buffer = await offline.startRendering()
  return new Blob([wavBytes(buffer.getChannelData(0), buffer.getChannelData(1), rate)], { type: 'audio/wav' })
}
