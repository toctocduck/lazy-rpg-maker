// The five tools are icons, not words.
//
// They were five lines of text in a panel of their own, wide enough to hold a
// sentence each and tall enough to push the assets down the column. A button
// that shows a picture needs a name for whoever reads the page with a screen
// reader and a title for whoever hovers, and both used to be the same words.
// This reads the page as it ships and asks for the icon, the title and the
// silence in between.

import { readFileSync } from 'node:fs'
import { join } from 'node:path'
import { describe, expect, it } from 'vitest'

const here = process.cwd()

function toolsMarkup(): string {
  const page = readFileSync(join(here, 'src/renderer/index.html'), 'utf8').replace(/\r\n/g, '\n')
  const start = page.indexOf('<div class="tools">')
  expect(start).toBeGreaterThan(-1)
  const end = page.indexOf('</div>', start)
  expect(end).toBeGreaterThan(start)
  return page.slice(start, end)
}

interface Tool {
  tag: string
  body: string
}

function buttons(): Tool[] {
  const block = toolsMarkup()
  return [...block.matchAll(/<button\b[^>]*>([\s\S]*?)<\/button>/g)].map((match) => ({
    tag: match[0].slice(0, match[0].indexOf('>')),
    body: match[1]
  }))
}

describe('the tools of the palette', () => {
  it('is seven buttons: the five that were there, then the two new ones', () => {
    expect(buttons().map((one) => /data-tool="([a-z]+)"/.exec(one.tag)?.[1])).toEqual([
      'brush',
      'fill',
      'zone',
      'erase',
      'select',
      'line',
      'pick'
    ])
  })

  it('shows an icon and nothing else', () => {
    const withText = buttons().filter((one) => one.body.replace(/<[^>]*>/g, '').trim() !== '')
    expect(withText.map((one) => one.body.trim())).toEqual([])
    expect(buttons().every((one) => one.body.includes('<svg'))).toBe(true)
  })

  it('keeps a title and a name for a screen reader', () => {
    for (const one of buttons()) {
      expect(one.tag).toMatch(/title="[^"]+"/)
      expect(one.tag).toMatch(/data-i18n-title/)
      expect(one.tag).toMatch(/aria-label="[^"]+"/)
    }
  })

  it('fits them in the column, five to a row', () => {
    const style = readFileSync(join(here, 'src/renderer/src/style.css'), 'utf8')
    const start = style.indexOf('.tools {')
    expect(start).toBeGreaterThan(-1)
    const block = style.slice(start, style.indexOf('}', start))
    expect(block).toMatch(/display:\s*grid/)
    expect(block).toMatch(/grid-template-columns:\s*repeat\(5/)
  })
})
