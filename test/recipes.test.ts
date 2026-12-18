// The five recipes of a cutscene: two fields, everything else pre-filled, and
// nothing in them that is not an ordinary step afterwards.

import { describe, expect, it } from 'vitest'

import { DEFAULT_RULES, normalizeProject, type Project } from '../src/shared/doc'
import { RECIPES, buildRecipe, recipeOf } from '../src/renderer/src/recipes'

function village(): Project {
  return normalizeProject({
    format: 'lazy-rpg-maker',
    transition: 'none',
    rules: { ...DEFAULT_RULES },
    map: { cols: 10, rows: 10, ground: new Array(100).fill(0) },
    characters: [
      { id: 'hero', kind: 'hero', x: 2, y: 2, lines: [] },
      { id: 'mage', kind: 'mage', x: 3, y: 2, lines: [] }
    ],
    scenes: [{ id: 's1', name: 'One', transition: null, steps: [] }]
  })
}

describe('the recipes of a cutscene', () => {
  it('are five, each asking two things', () => {
    expect(RECIPES.map((one) => one.id)).toEqual([
      'fight',
      'encounter',
      'conversation',
      'arrival',
      'gift'
    ])
    for (const recipe of RECIPES) {
      expect(recipe.fields.length).toBe(2)
      expect(recipe.name.length).toBeGreaterThan(2)
    }
    expect(recipeOf('fight')?.id).toBe('fight')
    expect(recipeOf('nothing')).toBeNull()
  })

  it('writes a fight as a line, the battle, and a word after it', () => {
    const steps = buildRecipe(village(), 'fight', { who: 'mage', words: '', sign: '!' })
    expect(steps.map((step) => step.kind)).toEqual(['say', 'fight', 'say'])
    const fight = steps[1]
    expect(fight.kind === 'fight' && fight.characterId).toBe('mage')
    const first = steps[0]
    // The words the maker left empty are the words of the recipe.
    expect(first.kind === 'say' && first.lines[0].length).toBeGreaterThan(4)
  })

  it('puts the sign of an encounter before the words, and the battle after', () => {
    const steps = buildRecipe(village(), 'encounter', { who: 'mage', words: 'Look!', sign: '?' })
    expect(steps.map((step) => step.kind)).toEqual(['emote', 'say', 'fight'])
    const emote = steps[0]
    expect(emote.kind === 'emote' && emote.sign).toBe('?')
  })

  it('gives a fight nobody to fight when no person was chosen', () => {
    const steps = buildRecipe(village(), 'fight', { who: '', words: 'Here!', sign: '!' })
    expect(steps.map((step) => step.kind)).toEqual(['say', 'say'])
  })

  it('writes a gift as words and a heart', () => {
    const steps = buildRecipe(village(), 'gift', { who: 'mage', words: 'Take this.', sign: 'heart' })
    expect(steps.map((step) => step.kind)).toEqual(['say', 'emote'])
    const emote = steps[1]
    expect(emote.kind === 'emote' && emote.sign).toBe('heart')
  })

  it('writes an arrival as a card and somebody walking in', () => {
    const steps = buildRecipe(village(), 'arrival', { who: 'mage', words: 'The road ends.', sign: '?' })
    expect(steps.map((step) => step.kind)).toEqual(['logo', 'appear'])
  })

  it('writes a conversation between the person and the hero', () => {
    const steps = buildRecipe(village(), 'conversation', { who: 'mage', words: 'Well met.', sign: '?' })
    const speakers = steps.map((step) => (step.kind === 'say' ? step.speaker : ''))
    expect(speakers[0]).toBe('Mage')
    expect(speakers[1]).toBe('Hero')
    expect(speakers[2]).toBe('Mage')
  })

  it('writes only steps a file keeps', () => {
    for (const recipe of RECIPES) {
      const steps = buildRecipe(village(), recipe.id, { who: 'mage', words: 'Words.', sign: '!' })
      const project = village()
      project.scenes[0].steps = steps
      const read = normalizeProject(JSON.parse(JSON.stringify(project)))
      expect(read.scenes[0].steps.length, recipe.id).toBe(steps.length)
      expect(read.scenes[0].steps.map((one) => one.kind)).toEqual(steps.map((one) => one.kind))
    }
  })
})
