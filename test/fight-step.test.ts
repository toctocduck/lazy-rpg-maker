// A battle in the middle of a script. The scene gives the picture to the fight
// and waits; when the fight is over the script carries on with its own steps, and
// the battle scene of the foe does not cut in — the script is already saying what
// happens next.

import { describe, expect, it } from 'vitest'

import { DEFAULT_RULES, normalizeProject, type Project, type SceneStep } from '../src/shared/doc'
import { advance, createState, fightConfirm, startScene, talk } from '../src/shared/game'

const still = { up: false, down: false, left: false, right: false }

function projectWith(steps: unknown[], mageFights = true): Project {
  return normalizeProject({
    format: 'lazy-rpg-maker',
    transition: 'none',
    rules: { ...DEFAULT_RULES, health: 'hearts', hearts: 9 },
    combat: { kind: 'turn-types' },
    map: { cols: 10, rows: 10, ground: new Array(100).fill(0) },
    characters: [
      { id: 'hero', kind: 'hero', x: 2, y: 2, lines: [] },
      { id: 'mage', kind: 'mage', x: 3, y: 2, lines: [], battleSceneId: mageFights ? 's1' : null }
    ],
    scenes: [
      { id: 's1', name: 'The battle', kind: 'battle', transition: null, steps: [
        { kind: 'say', speaker: '', lines: ['The aftermath.'] }
      ] },
      { id: 's2', name: 'The duel', transition: null, steps }
    ]
  })
}

const DUEL: unknown[] = [
  { kind: 'say', speaker: 'Mage', lines: ['Draw.'] },
  { kind: 'fight', characterId: 'mage' },
  { kind: 'say', speaker: 'Mage', lines: ['Enough.'] }
]

/** Opens the scene, reads the first line, and lets the fight begin. */
function beginDuel(steps: unknown[], mageFights = true) {
  const project = projectWith(steps, mageFights)
  const state = createState(project)
  expect(startScene(state, project, 's2')).toBe(true)
  advance(state, project, still, 0.1)
  expect(state.dialogue?.lines).toEqual(['Draw.'])
  talk(state, project)
  advance(state, project, still, 0.1)
  // The fight opens on the cut of a transition: let the picture come back.
  for (let index = 0; index < 30 && state.transition; index += 1) {
    advance(state, project, still, 0.1)
  }
  return { project, state }
}

describe('a fight step in a cutscene', () => {
  it('is kept in the file, and dropped when it names nobody', () => {
    const kept = projectWith([
      { kind: 'fight', characterId: 'mage' }
    ]).scenes[1].steps
    expect(kept).toEqual([{ kind: 'fight', characterId: 'mage' }])
    expect(projectWith([{ kind: 'fight', characterId: '' }]).scenes[1].steps).toEqual([])
  })

  it('starts the battle and holds the script there', () => {
    const { project, state } = beginDuel(DUEL)
    expect(state.fight).not.toBeNull()
    expect(state.fight?.foeId).toBe('mage')
    // The script is on its fight step, and stays there while the battle runs.
    expect(state.cutscene?.step).toBe(1)
    for (let index = 0; index < 5; index += 1) advance(state, project, still, 0.1)
    expect(state.cutscene?.step).toBe(1)
    expect(state.dialogue).toBeNull()
  })

  it('carries on with the next step when the battle is won', () => {
    const { project, state } = beginDuel(DUEL)
    const fight = state.fight
    expect(fight).not.toBeNull()
    if (!fight) return
    fight.phase = 'won'
    fightConfirm(state, project)
    expect(state.fight).toBeNull()
    // The aftermath scene of the foe does not cut in: the script goes on.
    expect(state.cutscene?.sceneId).toBe('s2')
    advance(state, project, still, 0.1)
    expect(state.dialogue?.lines).toEqual(['Enough.'])
  })

  it('lets the script go on when the foe cannot fight at all', () => {
    const { project, state } = beginDuel(DUEL, false)
    expect(state.fight).toBeNull()
    advance(state, project, still, 0.1)
    expect(state.dialogue?.lines).toEqual(['Enough.'])
  })

  it('waits for the cut of the screen as well as for the battle', () => {
    const project = projectWith(DUEL)
    const state = createState(project)
    startScene(state, project, 's2')
    advance(state, project, still, 0.1)
    talk(state, project)
    advance(state, project, still, 0.1)
    // The transition is still closing: the fight exists on the far side of it.
    expect(state.transition).not.toBeNull()
    expect(state.cutscene?.step).toBe(1)
    advance(state, project, still, 0.1)
    expect(state.cutscene?.step).toBe(1)
  })
})
