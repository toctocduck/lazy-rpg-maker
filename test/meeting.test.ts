// The meeting a maker writes: a scene a character plays the first time the hero
// comes up to it, and never again. A file written before there was one reads as
// nobody having a meeting, which is nothing to migrate.

import { describe, expect, it } from 'vitest'

import { DEFAULT_RULES, normalizeProject, type Project } from '../src/shared/doc'
import { advance, createState, startScene, talk } from '../src/shared/game'
import { applySave, captureSave, readSave } from '../src/shared/save'

const still = { up: false, down: false, left: false, right: false }

function village(meeting: string | null = 's1'): Project {
  return normalizeProject({
    format: 'lazy-rpg-maker',
    transition: 'none',
    rules: { ...DEFAULT_RULES },
    map: { cols: 10, rows: 10, ground: new Array(100).fill(0) },
    characters: [
      { id: 'hero', kind: 'hero', x: 2, y: 2, direction: 'right', lines: [] },
      { id: 'mage', kind: 'mage', x: 3, y: 2, direction: 'left', lines: ['Good day.'], faceSceneId: meeting }
    ],
    scenes: [
      {
        id: 's1',
        name: 'The first word',
        transition: null,
        steps: [{ kind: 'say', speaker: 'Mage', lines: ['You. At last.'] }]
      }
    ]
  })
}

const mage = (project: Project) => project.places[0].characters.find((one) => one.id === 'mage')

describe('the scene of a first meeting', () => {
  it('is kept when the scene exists, and read as nothing when it does not', () => {
    expect(mage(village())?.faceSceneId).toBe('s1')
    expect(mage(village('gone'))?.faceSceneId).toBeNull()
    // A file written before the field existed has no entry at all.
    expect(mage(village(null))?.faceSceneId).toBeNull()
  })

  it('plays the first time, and hands the character back to its talk', () => {
    const project = village()
    const state = createState(project)
    expect(talk(state, project)).toBe(true)
    // The scene is playing, and it is the meeting, not the lines of the card.
    expect(state.cutscene?.sceneId).toBe('s1')
    expect(state.dialogue?.lines).toEqual(['You. At last.'])
    expect(state.faced).toEqual(['mage'])
    // Read the line, let the scene end, and press again: now it is a neighbour.
    talk(state, project)
    advance(state, project, still, 0.1)
    expect(state.cutscene).toBeNull()
    expect(talk(state, project)).toBe(true)
    expect(state.cutscene).toBeNull()
    expect(state.dialogue?.lines).toEqual(['Good day.'])
  })

  it('is remembered in a save, for the people who still have one', () => {
    const project = village()
    const state = createState(project)
    talk(state, project)
    const saved = captureSave(state)
    expect(saved.faced).toEqual(['mage'])

    const read = readSave({ ...saved, faced: ['mage', 'nobody'] })
    const back = createState(project)
    expect(applySave(back, project, read)).toBe(true)
    expect(back.faced).toEqual(['mage'])
  })

  it('forgets the meeting of a person who no longer has one', () => {
    const project = village()
    const state = createState(project)
    talk(state, project)
    const saved = captureSave(state)
    // The maker takes the scene off the card: the meeting is back to be had.
    const later = village(null)
    const read = readSave(saved)
    expect(applySave(state, later, read)).toBe(true)
    expect(state.faced).toEqual([])
  })
})
