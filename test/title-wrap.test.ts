// A title is written whole. It used to be shrunk to one pixel per pixel and then
// cut with a row of dots, so a chapter called "Borgotrebbia e i tre plettri della
// band" was introduced as "Borgotrebbia…". Now it goes on more lines, in the
// biggest size that fits the lines the card has room for.

import { describe, expect, it } from 'vitest'

import { normalizeProject } from '../src/shared/doc'
import { titleBlock, useText } from '../src/shared/render'

/** A canvas that only knows how wide a line of text is. */
function measure(width = 10): CanvasRenderingContext2D {
  const target: Record<string, unknown> = {
    measureText: (text: string) => ({ width: String(text).length * width })
  }
  return new Proxy(target, {
    get: (box, key) => (Reflect.has(box, key) ? Reflect.get(box, key) : () => undefined),
    set: (box, key, value) => Reflect.set(box, key, value)
  }) as unknown as CanvasRenderingContext2D
}

function project(font: string): ReturnType<typeof normalizeProject> {
  return normalizeProject({
    name: 'The font',
    style: { font, size: 'large', box: 'gba', text: 'cream' },
    places: [
      { id: 'p1', name: 'Yard', map: { cols: 8, rows: 8 }, characters: [], portals: [] }
    ]
  })
}

describe('a title on a card', () => {
  it('goes on more lines instead of ending with dots', () => {
    const ctx = measure()
    useText(ctx, project('pocket'), 30)
    const block = titleBlock(ctx, 'Borgotrebbia e i tre plettri della band', 260, 3)
    expect(block.lines.length).toBeGreaterThan(1)
    expect(block.lines.join(' ')).toBe('Borgotrebbia e i tre plettri della band')
    for (const line of block.lines) expect(line).not.toContain('…')
  })

  it('keeps a break the writer asked for', () => {
    const ctx = measure()
    useText(ctx, project('pocket'), 30)
    const block = titleBlock(ctx, 'ATTO PRIMO\nLa band', 400, 3)
    expect(block.lines).toEqual(['ATTO PRIMO', 'La band'])
  })

  it('grows the card when the lines grow', () => {
    const ctx = measure()
    useText(ctx, project('pocket'), 30)
    const one = titleBlock(ctx, 'La piazza', 300, 3)
    const two = titleBlock(ctx, 'La piazza di Borgotrebbia, dove suona la band', 300, 3)
    expect(two.height).toBeGreaterThan(one.height)
  })

  it('wraps a drawn face too, which measures itself', () => {
    const ctx = measure(7)
    useText(ctx, project('system'), 20)
    const block = titleBlock(ctx, 'Gossolombolo, il paese dei tortelli e dei confetti', 180, 3)
    expect(block.lines.length).toBeGreaterThan(1)
    expect(block.lines.join(' ')).toBe('Gossolombolo, il paese dei tortelli e dei confetti')
  })
})
