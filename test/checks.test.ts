// Every check of the project has a line a person can read.
//
// The checks window builds its list from the issues, and a key that was never
// given a sentence used to produce an empty bullet — the ship check did, for
// months, because nothing said it must not. This reads both files and compares
// the keys with the cases.

import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const here = process.cwd()

function issueKeys(): string[] {
  const source = readFileSync(join(here, 'src/shared/doc.ts'), 'utf8').replace(/\r\n/g, '\n')
  const start = source.indexOf('export type IssueKey =')
  expect(start).toBeGreaterThan(-1)
  const block = source.slice(start, source.indexOf('\n\n', start))
  return [...block.matchAll(/\| '([a-z0-9-]+)'/g)].map((match) => match[1])
}

function describedKeys(): string[] {
  const source = readFileSync(join(here, 'src/renderer/src/dialogs.ts'), 'utf8').replace(/\r\n/g, '\n')
  const start = source.indexOf('export function issueText')
  expect(start).toBeGreaterThan(-1)
  const end = source.indexOf('\n}\n', start)
  const block = source.slice(start, end)
  return [...block.matchAll(/case '([a-z0-9-]+)':/g)].map((match) => match[1])
}

describe('the checks of the project', () => {
  it('says every one of them in a sentence', () => {
    const keys = issueKeys()
    expect(keys.length).toBeGreaterThan(30)
    const missing = keys.filter((key) => !describedKeys().includes(key))
    expect(missing).toEqual([])
  })

  it('has no line for a check that no longer exists', () => {
    const keys = issueKeys()
    const extra = describedKeys().filter((key) => !keys.includes(key))
    expect(extra).toEqual([])
  })
})
