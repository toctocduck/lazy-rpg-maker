// The preferences of the software itself: not of the project.
//
// A project says how a game looks; this file says how the workshop looks,
// which language the editor speaks and which colours it wears. They live in a
// small file in the user folder, beside the automatic save, because a
// preference belongs to the person, not to the game they are making.

import { DOLL_BODIES, type DollBody } from './doll'
import type { Language } from './i18n'

/** A palette for the editor. The values are colours, not code: the names are
 *  the ones the schemes go by. */
export interface ThemeDefinition {
  id: ThemeId
  name: string
  vars: Record<string, string>
}

export type ThemeId =
  | 'midnight'
  | 'monokai'
  | 'tokyo-night'
  | 'everforest'
  | 'gruvbox'
  | 'nord'
  | 'solarized-light'

export const THEMES: ThemeDefinition[] = [
  {
    id: 'midnight',
    name: 'Midnight',
    vars: {
      '--bg': '#0f1116',
      '--panel': '#171b22',
      '--panel-2': '#1e232c',
      '--line': '#262c37',
      '--text': '#e6e8ee',
      '--muted': '#8b93a1',
      '--mint': '#7ec8a0',
      '--amber': '#f2b46b',
      '--danger': '#e2725b',
      '--edge': '#384150'
    }
  },
  {
    id: 'monokai',
    name: 'Monokai',
    vars: {
      '--bg': '#272822',
      '--panel': '#2d2e27',
      '--panel-2': '#34352c',
      '--line': '#3e3f36',
      '--text': '#f8f8f2',
      '--muted': '#a6a68f',
      '--mint': '#a6e22e',
      '--amber': '#fd971f',
      '--danger': '#f92672',
      '--edge': '#49483e'
    }
  },
  {
    id: 'tokyo-night',
    name: 'Tokyo Night',
    vars: {
      '--bg': '#1a1b26',
      '--panel': '#1f2335',
      '--panel-2': '#24283b',
      '--line': '#2a2f45',
      '--text': '#c0caf5',
      '--muted': '#565f89',
      '--mint': '#9ece6a',
      '--amber': '#e0af68',
      '--danger': '#f7768e',
      '--edge': '#3b4261'
    }
  },
  {
    id: 'everforest',
    name: 'Everforest',
    vars: {
      '--bg': '#2d353b',
      '--panel': '#343f44',
      '--panel-2': '#3d484d',
      '--line': '#475258',
      '--text': '#d3c6aa',
      '--muted': '#859289',
      '--mint': '#a7c080',
      '--amber': '#dbbc7f',
      '--danger': '#e67e80',
      '--edge': '#4f585e'
    }
  },
  {
    id: 'gruvbox',
    name: 'Gruvbox',
    vars: {
      '--bg': '#282828',
      '--panel': '#32302f',
      '--panel-2': '#3c3836',
      '--line': '#504945',
      '--text': '#ebdbb2',
      '--muted': '#a89984',
      '--mint': '#b8bb26',
      '--amber': '#fabd2f',
      '--danger': '#fb4934',
      '--edge': '#665c54'
    }
  },
  {
    id: 'nord',
    name: 'Nord',
    vars: {
      '--bg': '#2e3440',
      '--panel': '#3b4252',
      '--panel-2': '#434c5e',
      '--line': '#4c566a',
      '--text': '#eceff4',
      '--muted': '#a3aebf',
      '--mint': '#a3be8c',
      '--amber': '#ebcb8b',
      '--danger': '#bf616a',
      '--edge': '#4c566a'
    }
  },
  {
    id: 'solarized-light',
    name: 'Solarized light',
    vars: {
      '--bg': '#fdf6e3',
      '--panel': '#eee8d5',
      '--panel-2': '#e4ddc8',
      '--line': '#d7d0bd',
      '--text': '#073642',
      '--muted': '#657b83',
      '--mint': '#859900',
      '--amber': '#b58900',
      '--danger': '#dc322f',
      '--edge': '#c9c2ae'
    }
  }
]

export const DEFAULT_THEME: ThemeId = 'midnight'

export type LanguageChoice = 'system' | Language

export const LANGUAGE_CHOICES: LanguageChoice[] = ['system', 'en', 'it']

export interface AppPrefs {
  /** Which language the editor speaks: the system one, or one chosen by hand. */
  language: LanguageChoice
  theme: ThemeId
  /** The little helper in the corner: off unless somebody asks for it. */
  mascot: boolean
  /** Whether the corner keeps a button for it, or the helper is gone for good. */
  mascotButton: boolean
  /** Where the helper was left, in the window's own pixels. Null means home. */
  mascotAt: { x: number; y: number } | null
  /** Read every note aloud, or only when asked. */
  speak: boolean
  /** What it says when it speaks. Null means "the system default voice". */
  voice: string | null
  /**
   * Who reads the lines: the voices of the operating system, which are always
   * there and differ on every machine, or Kokoro, which sounds the same
   * everywhere and has to be downloaded once.
   */
  voiceEngine: 'system' | 'kokoro'
  /** The Kokoro voice for a character marked F, by its name in the model. */
  kokoroVoice: string
  /** The Kokoro voice for a character marked M. N reads with the first one. */
  kokoroVoiceM: string
  /**
   * The letter the helper speaks with, the same three the characters use:
   * M deeper, F lighter, N in the middle. It is a pitch, not a second model.
   */
  voiceBody: DollBody
}

export const DEFAULT_PREFS: AppPrefs = {
  language: 'system',
  theme: DEFAULT_THEME,
  mascot: true,
  mascotButton: true,
  mascotAt: null,
  speak: false,
  voice: null,
  voiceEngine: 'system',
  kokoroVoice: 'bf_emma',
  kokoroVoiceM: 'bm_george',
  voiceBody: 'N'
}

export function findTheme(id: string): ThemeDefinition | null {
  return THEMES.find((theme) => theme.id === id) ?? null
}

/** Reads whatever was on disk. Anything broken falls back to the defaults. */
export function normalizePrefs(raw: unknown): AppPrefs {
  const data = (raw ?? {}) as Partial<AppPrefs>
  const language: LanguageChoice =
    data.language === 'en' || data.language === 'it' || data.language === 'system'
      ? data.language
      : DEFAULT_PREFS.language
  const theme = typeof data.theme === 'string' && findTheme(data.theme) ? (data.theme as ThemeId) : DEFAULT_THEME
  const at = data.mascotAt
  const mascotAt =
    at && typeof at === 'object' && Number.isFinite(at.x) && Number.isFinite(at.y)
      ? { x: Math.round(at.x), y: Math.round(at.y) }
      : null
  return {
    language,
    theme,
    mascot: data.mascot !== false,
    mascotButton: data.mascotButton !== false,
    mascotAt,
    speak: data.speak === true,
    voice: typeof data.voice === 'string' && data.voice ? data.voice : null,
    voiceEngine: data.voiceEngine === 'kokoro' ? 'kokoro' : 'system',
    kokoroVoice:
      typeof data.kokoroVoice === 'string' && data.kokoroVoice
        ? data.kokoroVoice
        : DEFAULT_PREFS.kokoroVoice,
    kokoroVoiceM:
      typeof data.kokoroVoiceM === 'string' && data.kokoroVoiceM
        ? data.kokoroVoiceM
        : DEFAULT_PREFS.kokoroVoiceM,
    voiceBody: DOLL_BODIES.includes(data.voiceBody as DollBody)
      ? (data.voiceBody as DollBody)
      : DEFAULT_PREFS.voiceBody
  }
}

/** The language a set of preferences asks for, given what the system says. */
export function prefsLanguage(prefs: AppPrefs, system: string): Language {
  if (prefs.language === 'en' || prefs.language === 'it') return prefs.language
  return String(system ?? '').trim().toLowerCase().startsWith('it') ? 'it' : 'en'
}
