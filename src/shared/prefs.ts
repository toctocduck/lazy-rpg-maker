// The preferences of the software itself: not of the project.
//
// A project says how a game looks; this file says how the workshop looks, which
// colours it wears and which language it speaks. They live in a small file in the
// user folder, beside the automatic save, because a preference belongs to the
// person, not to the game they are making.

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

export interface AppPrefs {
  theme: ThemeId
  /**
   * What the workshop speaks, by the code of a file in `locales/`. English is the
   * code itself and needs no file; a code nobody registered is English too, so a
   * language that was removed cannot leave an empty window.
   */
  language: string
  /**
   * How wide the palette of the map opens, in pixels, or null for the width the
   * window suggests. It is a preference and not a part of the game: a long list
   * of characters wants a wider column, and the column belongs to the workshop.
   */
  leftWidth: number | null
}

export const DEFAULT_PREFS: AppPrefs = {
  theme: DEFAULT_THEME,
  language: 'en',
  leftWidth: null
}

/** The narrowest and the widest the palette may be dragged, in pixels. */
export const MIN_PALETTE = 168
export const MAX_PALETTE = 460

/** A width a window can use, or null: what a file says is not trusted. */
export function paletteWidthOf(raw: unknown): number | null {
  if (typeof raw !== 'number' || !Number.isFinite(raw)) return null
  return Math.round(Math.min(MAX_PALETTE, Math.max(MIN_PALETTE, raw)))
}

export function findTheme(id: string): ThemeDefinition | null {
  return THEMES.find((theme) => theme.id === id) ?? null
}

/** Reads whatever was on disk. Anything broken falls back to the defaults. */
export function normalizePrefs(raw: unknown): AppPrefs {
  const data = (raw ?? {}) as Partial<AppPrefs>
  const theme = typeof data.theme === 'string' && findTheme(data.theme) ? (data.theme as ThemeId) : DEFAULT_THEME
  // The keys of the helper and of the voice are still written in old preference
  // files. They are not read and not written back: what this function returns is
  // what the next save of the preferences puts on the disk.
  return {
    theme,
    language: typeof data.language === 'string' && data.language ? data.language : DEFAULT_PREFS.language,
    leftWidth: paletteWidthOf(data.leftWidth)
  }
}
