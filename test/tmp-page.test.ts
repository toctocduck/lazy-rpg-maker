import { readFileSync, writeFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { normalizeProject } from '../src/shared/doc'
import { buildGameHtml } from '../src/shared/export-html'

describe('tmp: write the game page', () => {
  it('writes', () => {
    const project = normalizeProject(
      JSON.parse(readFileSync('/home/tommaso/Applications/grisbino/project/grisbino.lazyrpg', 'utf8'))
    )
    const runtime = readFileSync('out/runtime/engine.js', 'utf8')
    writeFileSync('/tmp/grisbino.html', buildGameHtml(project, runtime))
    expect(true).toBe(true)
  })
})
