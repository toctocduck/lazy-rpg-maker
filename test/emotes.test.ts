// The emote step: a sign over a head for a moment — "!", "?", a heart, an
// ellipsis. The model first: what a file may say, and what the program makes of
// a file that says something else.

import { describe, expect, it } from 'vitest'

import {
  EMOTE_SIGNS,
  STEP_KINDS,
  flattenSteps,
  normalizeProject,
  type Project,
  type SceneStep
} from '../src/shared/doc'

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
