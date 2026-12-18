import { readFileSync, writeFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { normalizeProject } from '../src/shared/doc'
import { buildGameHtml } from '../src/shared/export-html'

describe('tmp: the game page, standing in act one', () => {
  it('writes', () => {
    const project = normalizeProject(
      JSON.parse(readFileSync('/home/tommaso/Applications/grisbino/project/grisbino.lazyrpg', 'utf8'))
    )
    const act = project.places.find((place) => place.id === 'p-atto1')
    if (!act) throw new Error('no act')
    project.activePlaceId = 'p-atto1'
    act.characters.push({
      ...act.characters[0],
      id: 'probe-hero',
      kind: 'hero',
      x: 10,
      y: 10,
      direction: 'down'
    })
    const runtime = readFileSync('out/runtime/engine.js', 'utf8')
    writeFileSync('/tmp/grisbino-a1.html', buildGameHtml(project, runtime))
    expect(true).toBe(true)
  })
})
