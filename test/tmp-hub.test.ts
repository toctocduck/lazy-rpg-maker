import { readFileSync, writeFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { normalizeProject } from '../src/shared/doc'
import { buildGameHtml } from '../src/shared/export-html'

describe('tmp: the piazza', () => {
  it('writes', () => {
    const project = normalizeProject(
      JSON.parse(readFileSync('/home/tommaso/Applications/grisbino/project/grisbino.lazyrpg', 'utf8'))
    )
    // Ogni atto è chiuso: la piazza è al completo.
    for (const flag of project.flags) {
      if (flag.id === 'atto1-fatto' || flag.id === 'atto2-fatto' || flag.id === 'atto3-fatto' || flag.id === 'banda-al-completo') {
        flag.start = true
      }
    }
    const runtime = readFileSync('out/runtime/engine.js', 'utf8')
    writeFileSync('/tmp/hub.html', buildGameHtml(project, runtime))
    expect(true).toBe(true)
  })
})
