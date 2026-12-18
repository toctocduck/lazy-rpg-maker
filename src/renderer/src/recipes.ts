// The five recipes of a cutscene: two fields, everything else pre-filled.
//
// A maker who has never written a scene does not know how many steps a fight
// takes, or where the sign goes before the words. A recipe is the answer as a
// starting point: the steps are ordinary steps, and every one of them can be
// changed afterwards like any other.

import {
  EMOTE_SIGNS,
  nameOf,
  type EmoteSign,
  type Project,
  type SceneStep
} from '../../shared/doc'
import { t } from '../../shared/i18n'

export type RecipeId = 'fight' | 'encounter' | 'conversation' | 'arrival' | 'gift'

/** What a recipe asks for: a person, a line of words, or a sign. */
export type RecipeField = 'who' | 'words' | 'sign'

export interface Recipe {
  id: RecipeId
  /** The English word of the window; the program translates it. */
  name: string
  fields: [RecipeField, RecipeField]
  /** What the fields say when the maker has written nothing. */
  words: string
  sign: EmoteSign
}

export const RECIPES: Recipe[] = [
  { id: 'fight', name: 'Fight', fields: ['who', 'words'], words: 'Here it comes!', sign: '!' },
  { id: 'encounter', name: 'Encounter', fields: ['who', 'sign'], words: 'It noticed you!', sign: '!' },
  { id: 'conversation', name: 'Conversation', fields: ['who', 'words'], words: 'Have you come far?', sign: '?' },
  { id: 'arrival', name: 'Arrival', fields: ['words', 'who'], words: 'The road ends here.', sign: '?' },
  { id: 'gift', name: 'Gift', fields: ['who', 'words'], words: 'Take this.', sign: 'heart' }
]

export function recipeOf(id: string): Recipe | null {
  return RECIPES.find((one) => one.id === id) ?? null
}

export interface RecipeInput {
  /** The id of the character the recipe is about, or '' for nobody. */
  who: string
  words: string
  sign: EmoteSign
}

/** The name of the field, in the words of the window. */
export function fieldName(field: RecipeField): string {
  if (field === 'words') return t('The words')
  if (field === 'sign') return t('The sign')
  return t('Who')
}

/**
 * The steps of a recipe. Nothing here is a new kind of step: a recipe is a way
 * of writing the seven that exist, in the order a scene of the trade uses them.
 */
export function buildRecipe(project: Project, id: RecipeId, input: RecipeInput): SceneStep[] {
  const recipe = recipeOf(id)
  if (!recipe) return []
  const who = project.places.flatMap((place) => place.characters).find((one) => one.id === input.who)
  const name = who ? nameOf(project, who) : ''
  const words = input.words.trim() || t(recipe.words)
  const sign = EMOTE_SIGNS.includes(input.sign) ? input.sign : recipe.sign
  const hero = project.places
    .flatMap((place) => place.characters)
    .find((one) => one.kind === 'hero')

  switch (id) {
    case 'fight':
      return [
        { kind: 'say', speaker: name, lines: [words] },
        ...(who ? [{ kind: 'fight', characterId: who.id } as SceneStep] : []),
        { kind: 'say', speaker: name, lines: [t('…')] }
      ]
    case 'encounter':
      return [
        ...(who ? [{ kind: 'emote', characterId: who.id, sign, duration: 1.2 } as SceneStep] : []),
        { kind: 'say', speaker: name, lines: [words] },
        ...(who ? [{ kind: 'fight', characterId: who.id } as SceneStep] : [])
      ]
    case 'conversation':
      return [
        { kind: 'say', speaker: name, lines: [words] },
        { kind: 'say', speaker: hero ? nameOf(project, hero) : '', lines: [t('…')] },
        { kind: 'say', speaker: name, lines: [t('…')] }
      ]
    case 'arrival':
      return [
        { kind: 'logo', text: words, duration: 1.6 },
        ...(who ? [{ kind: 'appear', characterId: who.id, effect: 'fade' as const, duration: 0.6 } as SceneStep] : [])
      ]
    case 'gift':
      return [
        { kind: 'say', speaker: name, lines: [words] },
        ...(who ? [{ kind: 'emote', characterId: who.id, sign, duration: 1.2 } as SceneStep] : [])
      ]
    default:
      return []
  }
}
