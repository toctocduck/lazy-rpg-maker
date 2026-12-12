// The helpers you can ask while writing a line of dialogue.
//
// A maker has no language model inside, and does not want one: the browser you
// already have can open a chat, and the answer is copied back into the box. The
// list is short on purpose, and the free one comes first.

export interface AiSite {
  /** Stable id, used by the interface and by the saved preference. */
  id: string
  /** The name of the service: the same in every language. */
  name: string
  url: string
  /** English phrase, translated by the interface. */
  note: string
}

export const AI_SITES: AiSite[] = [
  {
    id: 'duck',
    name: 'Duck.ai',
    url: 'https://duck.ai',
    note: 'Free, and it does not keep a profile of you'
  },
  {
    id: 'mistral',
    name: 'Le Chat (Mistral)',
    url: 'https://chat.mistral.ai/chat',
    note: 'By Mistral AI'
  },
  {
    id: 'claude',
    name: 'Claude',
    url: 'https://claude.ai/new',
    note: 'By Anthropic'
  },
  {
    id: 'gemini',
    name: 'Gemini',
    url: 'https://gemini.google.com/app',
    note: 'By Google'
  },
  {
    id: 'chatgpt',
    name: 'ChatGPT',
    url: 'https://chatgpt.com/',
    note: 'By OpenAI'
  }
]

/** The one selected when you open the picker for the first time. */
export const DEFAULT_AI = 'duck'

/** The site with that id, or the first one: a broken preference is not an error. */
export function findAi(id: string): AiSite {
  return AI_SITES.find((site) => site.id === id) ?? AI_SITES[0]
}
