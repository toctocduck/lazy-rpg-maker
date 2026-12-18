// The emote step: a sign over a head for a moment — "!", "?", a heart, an
// ellipsis. The model first: what a file may say, and what the program makes of
// a file that says something else.

import { beforeAll, describe, expect, it } from 'vitest'


import {
  EMOTE_SIGNS,
  STEP_KINDS,
  flattenSteps,
  normalizeProject,
  type Project,
  type SceneStep
} from '../src/shared/doc'
import { advance, createState, endScene, startScene } from '../src/shared/game'

const still = { up: false, down: false, left: false, right: false }

function projectOf(steps: unknown[]): Project {
  return normalizeProject({
    map: { cols: 12, rows: 12, ground: new Array(144).fill(0) },
    characters: [{ id: 'hero', kind: 'hero', x: 2, y: 2, lines: [] }],
    scenes: [{ id: 's1', name: 'Test', transition: null, steps }]
  })
}

function stepsOf(steps: unknown[]): SceneStep[] {
  return projectOf(steps).scenes[0].steps
}

describe('the emote step of a cutscene', () => {
  it('is one of the steps the editor offers', () => {
    expect(STEP_KINDS).toContain('emote')
  })

  it('keeps the four signs, in the order the window shows them', () => {
    expect(EMOTE_SIGNS).toEqual(['!', '?', 'heart', 'dots'])
    for (const sign of EMOTE_SIGNS) {
      const [step] = stepsOf([{ kind: 'emote', characterId: 'hero', sign, duration: 1.2 }])
      expect(step).toEqual({ kind: 'emote', characterId: 'hero', sign, duration: 1.2 })
    }
  })

  it('reads a sign it does not know as surprise', () => {
    const [step] = stepsOf([{ kind: 'emote', characterId: 'hero', sign: 'anger', duration: 1 }])
    expect(step).toEqual({ kind: 'emote', characterId: 'hero', sign: '!', duration: 1 })
    const [missing] = stepsOf([{ kind: 'emote', characterId: 'hero' }])
    expect(missing).toEqual({ kind: 'emote', characterId: 'hero', sign: '!', duration: 0.6 })
  })

  it('drops a sign over nobody, like the steps that name no character', () => {
    expect(stepsOf([{ kind: 'emote', characterId: '', sign: '?', duration: 1 }])).toEqual([])
    expect(stepsOf([{ kind: 'emote', sign: '?', duration: 1 }])).toEqual([])
  })

  it('holds a duration to the seconds a step can last', () => {
    const [long] = stepsOf([{ kind: 'emote', characterId: 'hero', sign: '?', duration: 90 }])
    expect(long.kind === 'emote' && long.duration).toBe(20)
    const [short] = stepsOf([{ kind: 'emote', characterId: 'hero', sign: '?', duration: 0 }])
    expect(short.kind === 'emote' && short.duration).toBe(0.1)
  })

  it('plays inside a group as any other step does', () => {
    const steps = stepsOf([
      {
        kind: 'group',
        name: 'The notice',
        steps: [{ kind: 'emote', characterId: 'hero', sign: 'heart', duration: 1 }]
      }
    ])
    expect(flattenSteps(steps).map((step) => step.kind)).toEqual(['emote'])
  })
})

describe('the sign while a cutscene plays', () => {
  function sceneWithEmote(steps: SceneStep[]): Project {
    return normalizeProject({
      map: { cols: 12, rows: 12, ground: new Array(144).fill(0) },
      characters: [{ id: 'hero', kind: 'hero', x: 2, y: 2, lines: [] }],
      scenes: [{ id: 's1', name: 'Test', transition: null, steps }]
    })
  }

  it('holds the sign over the head it names, for the seconds it asks', () => {
    const project = sceneWithEmote([
      { kind: 'emote', characterId: 'hero', sign: '?', duration: 1 }
    ])
    const state = createState(project)
    expect(startScene(state, project, 's1')).toBe(true)
    advance(state, project, still, 0.1)
    expect(state.emote).toEqual({ characterId: 'hero', sign: '?', t: 0.1 })
    // The sign changes as the step runs, and the step has not ended yet. A frame
    // never moves time by more than a tenth of a second, so five of them are half.
    for (let index = 0; index < 4; index++) advance(state, project, still, 0.1)
    expect(state.emote?.t).toBeCloseTo(0.5, 5)
    expect(state.cutscene).not.toBeNull()
  })

  it('takes the sign away when the step ends, and the scene moves on', () => {
    const project = sceneWithEmote([
      { kind: 'emote', characterId: 'hero', sign: 'heart', duration: 0.4 },
      { kind: 'wait', duration: 5 }
    ])
    const state = createState(project)
    startScene(state, project, 's1')
    advance(state, project, still, 0.1)
    expect(state.emote?.sign).toBe('heart')
    for (let index = 0; index < 6; index++) advance(state, project, still, 0.1)
    expect(state.emote).toBeNull()
    expect(state.cutscene?.step).toBe(1)
  })

  it('leaves no sign behind when the scene is cut short', () => {
    const project = sceneWithEmote([
      { kind: 'emote', characterId: 'hero', sign: '!', duration: 10 }
    ])
    const state = createState(project)
    startScene(state, project, 's1')
    advance(state, project, still, 0.1)
    expect(state.emote).not.toBeNull()
    // A scene cut short — by a menu, by another scene — takes its signs with it.
    endScene(state, project)
    expect(state.emote).toBeNull()
    expect(state.cutscene).toBeNull()
  })
})

// The drawings of the signs. There is no canvas here, so one is recorded: every
// fillRect lands in a list, which is enough to see that a bubble and a mark were
// drawn, that the four signs are four different drawings, and that they stay put.

interface Box {
  x: number
  y: number
  w: number
  h: number
  colour: string
}

interface Recorded {
  width: number
  height: number
  ops: Box[]
  getContext: () => unknown
}

type EmoteImage = (sign: '!' | '?' | 'heart' | 'dots') => Recorded

let emoteImage: EmoteImage

beforeAll(async () => {
  const world = globalThis as unknown as { document?: unknown }
  world.document = {
    createElement: (): Recorded => {
      const canvas: Recorded = { width: 0, height: 0, ops: [], getContext: () => undefined }
      const ctx = {
        imageSmoothingEnabled: false,
        fillStyle: '#000000',
        fillRect(x: number, y: number, w: number, h: number): void {
          canvas.ops.push({ x, y, w, h, colour: String(ctx.fillStyle) })
        }
      }
      canvas.getContext = () => ctx
      return canvas
    }
  }
  const art = await import('../src/shared/art')
  emoteImage = art.emoteImage as unknown as EmoteImage
})

describe('the drawings of the four signs', () => {
  const key = (ops: Box[]): string => JSON.stringify(ops)

  it('draws a sign for each of them, and no two alike', () => {
    const drawings = EMOTE_SIGNS.map((sign) => key(emoteImage(sign).ops))
    expect(new Set(drawings).size).toBe(4)
  })

  it('draws inside its sixteen pixels, and draws more than a dot', () => {
    for (const sign of EMOTE_SIGNS) {
      const box = emoteImage(sign)
      expect(box.width).toBe(16)
      expect(box.height).toBe(16)
      expect(box.ops.length).toBeGreaterThan(4)
      for (const op of box.ops) {
        expect(op.x).toBeGreaterThanOrEqual(0)
        expect(op.y).toBeGreaterThanOrEqual(0)
        expect(op.x + op.w).toBeLessThanOrEqual(16)
        expect(op.y + op.h).toBeLessThanOrEqual(16)
      }
    }
  })

  it('draws each sign once: the second call is the same picture', () => {
    const first = emoteImage('heart')
    const again = emoteImage('heart')
    expect(again).toBe(first)
  })
})
