// Groups in cutscenes: a named folder of steps that plays as its steps, in
// order, and can be copied whole. Plus the path helpers the editor walks with.

import { describe, expect, it } from 'vitest'

import {
  cloneStep,
  flattenSteps,
  listAtPath,
  normalizeProject,
  stepAtPath,
  type Project,
  type SceneStep
} from '../src/shared/doc'
import { advance, createState, startScene, talk } from '../src/shared/game'

const still = { up: false, down: false, left: false, right: false }

const STEPS: SceneStep[] = [
  { kind: 'wait', duration: 0.1 },
  {
    kind: 'group',
    name: 'Intro',
    steps: [
      { kind: 'say', speaker: 'A', lines: ['hi'] },
      {
        kind: 'group',
        name: 'inner',
        steps: [{ kind: 'wait', duration: 0.2 }]
      }
    ]
  },
  { kind: 'wait', duration: 0.3 }
]

function sceneProject(steps: SceneStep[]): Project {
  return normalizeProject({
    map: { cols: 12, rows: 12, ground: new Array(144).fill(0) },
    characters: [{ id: 'hero', kind: 'hero', x: 2, y: 2, lines: [] }],
    scenes: [{ id: 's1', name: 'Test', transition: null, steps }]
  })
}

describe('flattening groups', () => {
  it('opens every group, in order, however deep', () => {
    expect(flattenSteps(STEPS).map((step) => step.kind)).toEqual(['wait', 'say', 'wait', 'wait'])
  })

  it('clones a group deeply: the copy is not the original', () => {
    const copy = cloneStep(STEPS[1])
    expect(copy).toEqual(STEPS[1])
    if (copy.kind === 'group') copy.steps[0] = { kind: 'wait', duration: 9 }
    const original = STEPS[1]
    if (original.kind === 'group') expect(original.steps[0].kind).toBe('say')
  })
})

describe('paths into the steps', () => {
  it('finds the list and the step a path points at', () => {
    expect(listAtPath(STEPS, [2])).toBe(STEPS)
    expect(listAtPath(STEPS, [1, 0])).toHaveLength(2)
    expect(stepAtPath(STEPS, [0])?.kind).toBe('wait')
    expect(stepAtPath(STEPS, [1, 0])?.kind).toBe('say')
    expect(stepAtPath(STEPS, [1, 1, 0])?.kind).toBe('wait')
    expect(stepAtPath(STEPS, [9])).toBeNull()
    expect(stepAtPath(STEPS, [])).toBeNull()
  })
})

describe('groups in a saved project', () => {
  it('survive a save and load, and a bad step inside is dropped', () => {
    const project = sceneProject(STEPS)
    const again = normalizeProject(JSON.parse(JSON.stringify(project)))
    expect(again.scenes[0].steps).toEqual(STEPS)

    const messy = sceneProject([
      {
        kind: 'group',
        name: 'G',
        steps: [{ kind: 'nonsense' } as unknown as SceneStep, { kind: 'wait', duration: 0.5 }]
      },
      { kind: 'group', name: 'Empty', steps: [] }
    ])
    const scene = messy.scenes[0]
    expect(scene.steps).toHaveLength(2)
    const first = scene.steps[0]
    const second = scene.steps[1]
    if (first.kind === 'group') expect(first.steps).toEqual([{ kind: 'wait', duration: 0.5 }])
    else expect.unreachable('the group was dropped')
    if (second.kind === 'group') expect(second.steps).toEqual([])
    else expect.unreachable('the empty group was dropped')
  })
})

describe('playing a scene with groups', () => {
  it('plays the steps inside a group in order, then ends', () => {
    const project = sceneProject([
      {
        kind: 'group',
        name: 'Intro',
        steps: [
          { kind: 'say', speaker: 'Narrator', lines: ['One.'] },
          { kind: 'wait', duration: 0.2 },
          { kind: 'say', speaker: 'Narrator', lines: ['Two.'] }
        ]
      }
    ])
    const state = createState(project)
    expect(startScene(state, project, 's1')).toBe(true)
    expect(state.cutscene?.flat.map((step) => step.kind)).toEqual(['say', 'wait', 'say'])
    expect(state.dialogue?.lines).toEqual(['One.'])

    talk(state, project)
    advance(state, project, still, 0.1)
    expect(state.cutscene?.step).toBe(1)
    advance(state, project, still, 0.1)
    advance(state, project, still, 0.1)
    expect(state.cutscene?.step).toBe(2)
    expect(state.dialogue?.lines).toEqual(['Two.'])
    talk(state, project)
    advance(state, project, still, 0.1)
    expect(state.cutscene).toBeNull()
    expect(state.dialogue).toBeNull()
  })
})
