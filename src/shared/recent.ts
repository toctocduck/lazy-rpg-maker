// The projects opened lately, newest first.
//
// A start window can offer them the way an editor offers recent files. The list
// is small, has no duplicates, and never grows past a screen; anything broken in
// the file is dropped rather than repaired, because it is only a shortcut.

export interface RecentProject {
  /** Where the project file is. Two entries with the same path are one entry. */
  path: string
  /** The name of the game, for a human to read. */
  name: string
  /** When it was opened, in milliseconds: only used to sort. */
  at: number
}

/** How many a start window can show without scrolling. */
export const MAX_RECENT = 8

function isEntry(value: unknown): value is RecentProject {
  if (typeof value !== 'object' || value === null) return false
  const entry = value as Partial<RecentProject>
  return (
    typeof entry.path === 'string' &&
    entry.path.length > 0 &&
    typeof entry.name === 'string' &&
    typeof entry.at === 'number' &&
    Number.isFinite(entry.at)
  )
}

/** Whatever was on disk, as a list this program can use. */
export function normalizeRecent(value: unknown): RecentProject[] {
  if (!Array.isArray(value)) return []
  // One row per file, and it says when that file was opened last: a list that
  // mentions a project twice keeps the newer mention.
  const byPath = new Map<string, RecentProject>()
  for (const entry of value) {
    if (!isEntry(entry)) continue
    const known = byPath.get(entry.path)
    if (!known || entry.at > known.at) {
      byPath.set(entry.path, { path: entry.path, name: entry.name, at: entry.at })
    }
  }
  return [...byPath.values()].sort((one, two) => two.at - one.at).slice(0, MAX_RECENT)
}

/**
 * The list with one entry on top: the same path replaces what was there, so a
 * project opened twice appears once.
 */
export function rememberRecent(list: RecentProject[], entry: RecentProject): RecentProject[] {
  const others = list.filter((one) => one.path !== entry.path)
  return normalizeRecent([entry, ...others])
}
