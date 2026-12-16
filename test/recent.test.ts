// The list of projects opened lately: what a start window offers.
//
// Only a shortcut, so the rules are small: newest first, one row per file, never
// longer than a screen, and anything broken on the disk is dropped instead of
// repaired.

import { describe, expect, it } from 'vitest'

import { MAX_RECENT, normalizeRecent, rememberRecent, type RecentProject } from '../src/shared/recent'

const one: RecentProject = { path: '/home/ann/games/village.json', name: 'The lazy village', at: 10 }
const two: RecentProject = { path: '/home/ann/games/farm.json', name: 'Cozy farm', at: 20 }

describe('the list of recent projects', () => {
  it('is empty when the file on disk is not a list', () => {
    expect(normalizeRecent(null)).toEqual([])
    expect(normalizeRecent({})).toEqual([])
    expect(normalizeRecent('two')).toEqual([])
    expect(normalizeRecent(7)).toEqual([])
  })

  it('drops rows that are not a project, keeps the rest', () => {
    const list = normalizeRecent([
      one,
      { path: '', name: 'no path', at: 5 },
      { path: '/a.json', name: 'no date' },
      { path: 3, name: 'wrong type', at: 1 },
      { path: '/b.json', name: 'not finite', at: Number.POSITIVE_INFINITY },
      null,
      two
    ])
    expect(list).toEqual([two, one])
  })

  it('puts the newest first', () => {
    expect(normalizeRecent([one, two])).toEqual([two, one])
  })

  it('keeps one row per file', () => {
    const list = normalizeRecent([one, two, { ...one, at: 30 }])
    expect(list).toHaveLength(2)
    expect(list[0]).toEqual({ ...one, at: 30 })
  })

  it('never grows past a screen', () => {
    const many: RecentProject[] = []
    for (let index = 0; index < MAX_RECENT + 5; index += 1) {
      many.push({ path: `/p/${index}.json`, name: `Game ${index}`, at: index })
    }
    const list = normalizeRecent(many)
    expect(list).toHaveLength(MAX_RECENT)
    // The ones left are the newest, and the newest is on top.
    expect(list[0].at).toBe(MAX_RECENT + 4)
    expect(list[list.length - 1].at).toBe(5)
  })

  it('remembers a project by putting it on top', () => {
    const list = rememberRecent([two, one], { path: '/new.json', name: 'New game', at: 40 })
    expect(list.map((entry) => entry.path)).toEqual(['/new.json', two.path, one.path])
  })

  it('moves a project opened twice to the top instead of repeating it', () => {
    const list = rememberRecent([two, one], { ...one, at: 50 })
    expect(list).toEqual([{ ...one, at: 50 }, two])
  })

  it('does not keep more than a screen after remembering', () => {
    let list: RecentProject[] = []
    for (let index = 0; index < MAX_RECENT + 3; index += 1) {
      list = rememberRecent(list, { path: `/p/${index}.json`, name: `Game ${index}`, at: index })
    }
    expect(list).toHaveLength(MAX_RECENT)
    expect(list[0].path).toBe(`/p/${MAX_RECENT + 2}.json`)
  })
})
