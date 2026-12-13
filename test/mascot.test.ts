// The helper has a note on every field of the window.
//
// This is not a test of a function: it reads the source of the interface and the
// list of notes inside the helper, and it says when a field was added without
// one. Without it, a new field quietly falls back on "A line of text", which is
// the kind of line that makes a helper useless — the maker was right about that.

import { readdirSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const here = process.cwd()
const renderer = join(here, 'src/renderer/src')
const helper = readFileSync(join(renderer, 'mascot.ts'), 'utf8')

/** The English notes the helper keeps, keyed by the name of the field. */
function noteKeys(): Set<string> {
  const found = new Set<string>()
  for (const match of helper.matchAll(/^ {2}'((?:[^'\\]|\\.)*)': \(\) =>/gm)) {
    found.add(match[1])
  }
  return found
}

/** The English sentences of the notes themselves, without the fallbacks. */
function noteTexts(): string[] {
  return sentences(helper.slice(0, helper.indexOf('const GENERIC')))
}

/** What the helper says when a field has no note of its own: short on purpose. */
function fallbacks(): string[] {
  return sentences(helper.slice(helper.indexOf('const GENERIC')))
}

function sentences(source: string): string[] {
  const texts: string[] = []
  // A note is one line when it is short and two when it is not: both count.
  for (const match of source.matchAll(/: \(\) =>\s*t\('((?:[^'\\]|\\.)*)'\),/g)) {
    texts.push(match[1].replace(/\\'/g, "'"))
  }
  return texts
}

interface Field {
  label: string
  explicit: string | null
  where: string
}

/** Every labelled field the windows build, with the key it ends up under. */
function fields(): Field[] {
  const found: Field[] = []
  for (const name of readdirSync(renderer).filter((one) => one.endsWith('.ts'))) {
    const source = readFileSync(join(renderer, name), 'utf8')
    // A field with a key of its own: field(t('Name'), input, 'The name of the scene')
    const withKey = /field\(\s*t\('((?:[^'\\]|\\.)*)'\)\s*,\s*[^,()]+(?:\([^()]*\))?\s*,\s*'((?:[^'\\]|\\.)*)'/g
    let rest = source
    for (const match of source.matchAll(withKey)) {
      found.push({ label: match[1], explicit: match[2], where: name })
      // Taken out of the source, so the plain pass below does not count it twice
      // and ask for a note under the label it no longer uses.
      rest = rest.replace(match[0], 'FIELD_WITH_KEY')
    }
    for (const match of rest.matchAll(/field\(\s*t\('((?:[^'\\]|\\.)*)'/g)) {
      found.push({ label: match[1], explicit: null, where: name })
    }
    // A control renamed after the field was built: the note follows the new name.
    for (const match of source.matchAll(/dataset\.field = '((?:[^'\\]|\\.)*)'/g)) {
      found.push({ label: match[1], explicit: match[1], where: name })
    }
  }
  return found
}

describe('the notes of the helper', () => {
  it('covers every labelled field of every window', () => {
    const known = noteKeys()
    // Two fields are built with a label and renamed in the same breath, because
    // the label is shared with five other things: "Speed" is the tempo of a song,
    // "Goes to" is where an answer of a conversation jumps.
    const renamed: Record<string, string> = { Speed: 'Song speed', 'Goes to': 'The answer goes to' }
    const gaps: string[] = []
    for (const field of fields()) {
      const key = field.explicit ?? field.label
      if (known.has(key)) continue
      const other = renamed[key]
      if (other && known.has(other)) continue
      gaps.push(`${field.where}: ${field.label}`)
    }
    expect([...new Set(gaps)]).toEqual([])
  })

  it('keeps a note that says something, for each of them', () => {
    const short = noteTexts().filter((one) => one.length < 40)
    expect(short).toEqual([])
    expect(noteTexts().length).toBeGreaterThan(140)
  })

  // A fallback is one sentence, not a paragraph: it exists so that a field with
  // no note still says what kind of control it is, and nothing more.
  it('falls back on a line short enough to read at a glance', () => {
    expect(fallbacks().length).toBe(4)
    expect(fallbacks().filter((one) => one.length < 8 || one.length > 60)).toEqual([])
  })

  it('has the Italian of every note', () => {
    const italian = readFileSync(join(here, 'src/shared/testi-it.ts'), 'utf8')
    const missing = [...noteTexts(), ...fallbacks()].filter((one) => {
      const escaped = one.replace(/\\/g, '\\\\').replace(/'/g, "\\'")
      return !italian.includes(`'${escaped}':`) && !italian.includes(`'${one}':`)
    })
    expect(missing).toEqual([])
  })
})
