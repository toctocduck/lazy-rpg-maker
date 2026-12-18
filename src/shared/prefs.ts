// The preferences of the software itself: not of the project.
//
// A project says how a game looks; this file says how the workshop looks, which
// colours it wears and which language it speaks. They live in a small file in the
// user folder, beside the automatic save, because a preference belongs to the
// person, not to the game they are making.

/**
 * The two families a theme belongs to, and they are two promises.
 *
 * A **scheme** is colours in the manner of an editor: it may say what the window
 * is painted with, and it may not touch the shape of anything, because the shape
 * belongs to the workshop. A **familiar** desk is the whole manner of a program of
 * the era — colours, corners, the weight of a border — and the program it comes
 * from is the source of the numbers, not the taste of whoever adds the next one.
 */
export type ThemeKind = 'scheme' | 'familiar'

/** A palette for the editor. The values are colours, not code: the names are
 *  the ones the schemes go by. */
export interface ThemeDefinition {
  id: ThemeId
  name: string
  kind: ThemeKind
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
  | 'maker-mv'
  | 'millennium'
  | 'game-boy'
  | 'famicom'
  | 'super-famicom'

export const THEMES: ThemeDefinition[] = [
  {
    id: 'midnight',
    name: 'Midnight',
    kind: 'scheme',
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
    kind: 'scheme',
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
    kind: 'scheme',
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
    kind: 'scheme',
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
    kind: 'scheme',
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
    kind: 'scheme',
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
    kind: 'scheme',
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
  },
  // The five palettes people remember from the programs the games were made in.
  // They are not schemes of a code editor: they are whole desks of another age,
  // corners included, which is why they carry the radius as well.
  {
    id: 'maker-mv',
    name: 'Maker MV',
    kind: 'familiar',
    vars: {
      '--bg': '#1e2a45',
      '--panel': '#25324f',
      '--panel-2': '#2d3c5e',
      '--line': '#35476d',
      '--text': '#e8eefc',
      '--muted': '#9aa8c4',
      '--mint': '#5b9bff',
      '--amber': '#f5c26b',
      '--danger': '#e2706d',
      '--edge': '#3d5380',
      '--radius': '0px'
    }
  },
  {
    id: 'millennium',
    name: 'Millennium',
    kind: 'familiar',
    vars: {
      '--bg': '#d6d3ce',
      '--panel': '#e8e6e1',
      '--panel-2': '#f2f0ec',
      '--line': '#c2bfb9',
      '--text': '#1a1a1a',
      '--muted': '#6a6862',
      '--mint': '#0a6c9e',
      '--amber': '#a06a00',
      '--danger': '#b22222',
      '--edge': '#9a978f',
      '--radius': '2px'
    }
  },
  {
    id: 'game-boy',
    name: 'Game Boy',
    kind: 'familiar',
    vars: {
      '--bg': '#0f380f',
      '--panel': '#1e4a1e',
      '--panel-2': '#265626',
      '--line': '#306230',
      '--text': '#9bbc0f',
      '--muted': '#8bac0f',
      '--mint': '#9bbc0f',
      '--amber': '#cfe08a',
      '--danger': '#d6e88a',
      '--edge': '#3f7a2f',
      '--radius': '2px'
    }
  },
  {
    id: 'famicom',
    name: 'Famicom',
    kind: 'familiar',
    vars: {
      '--bg': '#e8e4dc',
      '--panel': '#f2efe8',
      '--panel-2': '#fffdf7',
      '--line': '#cfc9bd',
      '--text': '#2a2320',
      '--muted': '#776f66',
      '--mint': '#b02a2a',
      '--amber': '#c8842a',
      '--danger': '#8a1f1f',
      '--edge': '#b8b0a2',
      '--radius': '3px'
    }
  },
  {
    id: 'super-famicom',
    name: 'Super Famicom',
    kind: 'familiar',
    vars: {
      '--bg': '#22202e',
      '--panel': '#2b2839',
      '--panel-2': '#332f44',
      '--line': '#3d3852',
      '--text': '#e9e5f5',
      '--muted': '#a49cc0',
      '--mint': '#9c8cf0',
      '--amber': '#e5b96b',
      '--danger': '#e2728b',
      '--edge': '#4a4462',
      '--radius': '6px'
    }
  }
]

/** The two lists the window shows, drawn from the one list above: a person
 *  choosing a colour and a person choosing a desk are asking two questions. */
export const SCHEMES: ThemeDefinition[] = THEMES.filter((theme) => theme.kind === 'scheme')
export const FAMILIAR: ThemeDefinition[] = THEMES.filter((theme) => theme.kind === 'familiar')

export const DEFAULT_THEME: ThemeId = 'midnight'

/**
 * The three ways the desk can be arranged. A person coming from another maker
 * looks for their own desk, and the desk is where the tools are: a column at the
 * left, windows over the map, or nothing but the map until it is asked for.
 */
export type LayoutId = 'column' | 'panels' | 'minimal'

export const LAYOUTS: Array<{ id: LayoutId; name: string }> = [
  { id: 'column', name: 'Column' },
  { id: 'panels', name: 'Panels' },
  { id: 'minimal', name: 'Minimal' }
]

export function layoutOf(raw: unknown): LayoutId {
  return LAYOUTS.some((one) => one.id === raw) ? (raw as LayoutId) : 'column'
}

/**
 * Where a panel of the palette sits when it is not in the column: a window of the
 * workshop that the maker dragged where they wanted it. `docked` is the ordinary
 * state, and a spot nobody ever made is that.
 */
export interface PanelSpot {
  docked: boolean
  /** The corner of the panel, in pixels from the corner of the window. */
  x: number
  y: number
  w: number
  h: number
}

export const DEFAULT_PANEL: PanelSpot = { docked: true, x: 0, y: 0, w: 300, h: 420 }

/** The narrowest and the widest a floating panel may be, and the same for its height. */
export const MIN_PANEL = { w: 190, h: 140 }
export const MAX_PANEL = { w: 900, h: 1200 }

/**
 * The panels that can be taken out of the column. The list is here and not in the
 * window, because a preference written by a version that had a panel this one does
 * not have must be dropped, not kept as a promise. The shelves inside the assets
 * panel are not listed one by one: they carry the prefix `shelf:`, and a shelf the
 * maker deleted is a spot nobody reads again, so a prefix is enough.
 */
export const PANEL_IDS = ['paint', 'tools', 'assets', 'portals'] as const
export type PanelId = (typeof PANEL_IDS)[number]

/** A shelf taken out on its own: `shelf:group:<id>`, `shelf:cat:<category>`, `shelf:buildings`, `shelf:sheets`. */
export const SHELF_PREFIX = 'shelf:'

function isPanelId(id: string): boolean {
  return (PANEL_IDS as readonly string[]).includes(id) || new RegExp(`^${SHELF_PREFIX}[a-z0-9:_-]+$`, 'i').test(id)
}

export interface AppPrefs {
  theme: ThemeId
  /** How the palette of the scene is arranged: the column, panels, or the map alone. */
  layout: LayoutId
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
  /**
   * Where the panels of the palette sit, by id. A panel nobody dragged is not in
   * here at all: the map of spots is the exceptions, which is why a file written
   * before there were panels opens with the column exactly as it was.
   */
  panels: Record<string, PanelSpot>
}

export const DEFAULT_PREFS: AppPrefs = {
  theme: DEFAULT_THEME,
  layout: 'column',
  language: 'en',
  leftWidth: null,
  panels: {}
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

/** A number a window can use, kept inside the ends a hand can reach. */
function clamp(value: unknown, low: number, high: number, fallback: number): number {
  if (typeof value !== 'number' || !Number.isFinite(value)) return fallback
  return Math.round(Math.min(high, Math.max(low, value)))
}

/**
 * Reads the spots of the panels. A panel this version does not have is dropped, a
 * number that is not a number falls back to the ordinary spot, and a size smaller
 * than a finger's width is grown to one: a window dragged to nothing is a window
 * nobody can drag back.
 */
export function normalizePanels(raw: unknown): Record<string, PanelSpot> {
  const data = (raw ?? {}) as Record<string, unknown>
  const spots: Record<string, PanelSpot> = {}
  for (const id of Object.keys(data)) {
    if (!isPanelId(id)) continue
    const entry = data[id] as Partial<PanelSpot> | undefined
    if (!entry || typeof entry !== 'object') continue
    if (entry.docked !== false) continue
    spots[id] = {
      docked: false,
      // The corner may be anywhere: it is clamped against the window when the
      // panel is put up, because only the window knows how big it is.
      x: clamp(entry.x, -4000, 4000, DEFAULT_PANEL.x),
      y: clamp(entry.y, -4000, 4000, DEFAULT_PANEL.y),
      w: clamp(entry.w, MIN_PANEL.w, MAX_PANEL.w, DEFAULT_PANEL.w),
      h: clamp(entry.h, MIN_PANEL.h, MAX_PANEL.h, DEFAULT_PANEL.h)
    }
  }
  return spots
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
    layout: layoutOf(data.layout),
    language: typeof data.language === 'string' && data.language ? data.language : DEFAULT_PREFS.language,
    leftWidth: paletteWidthOf(data.leftWidth),
    panels: normalizePanels(data.panels)
  }
}
