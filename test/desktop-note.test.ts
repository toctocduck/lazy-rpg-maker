// @vitest-environment happy-dom
//
// The line that says what the browser cannot do. It must appear in a page and be
// absent in the desktop window, because a limitation that is not there is worse
// than no line at all: it teaches a person to ignore the line that matters.

import { afterEach, describe, expect, it, vi } from 'vitest'

const BROWSER = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/131.0 Safari/537.36'
const ELECTRON = `${BROWSER} Electron/33.0.0`

async function noteIn(userAgent: string): Promise<HTMLElement | null> {
  vi.resetModules()
  vi.stubGlobal('navigator', { userAgent, language: 'en' })
  const module = await import('../src/renderer/src/desktop-note')
  return module.desktopNote('This is the browser version.')
}

async function badgeIn(userAgent: string): Promise<HTMLElement | null> {
  vi.resetModules()
  vi.stubGlobal('navigator', { userAgent, language: 'en' })
  const module = await import('../src/renderer/src/desktop-note')
  return module.desktopBadge('Some things')
}

afterEach(() => {
  vi.unstubAllGlobals()
  vi.resetModules()
})

describe('what the browser cannot do', () => {
  it('is said in a page, with the link that answers it', async () => {
    const note = await noteIn(BROWSER)
    expect(note).toBeTruthy()
    expect(note?.className).toBe('desktop-note')
    expect(note?.textContent).toContain('This is the browser version.')
    const link = note?.querySelector('a')
    expect(link?.getAttribute('href')).toBe(
      'https://github.com/toctocduck/lazy-rpg-maker/releases/latest'
    )
    expect(link?.textContent).toBe('Get the desktop version')
    // The link opens outside the maker: the page is not replaced by a shop window.
    expect(link?.title).toContain('recent projects')
  })

  it('is not said in the desktop window', async () => {
    expect(await noteIn(ELECTRON)).toBeNull()
  })

  it('has a glyph for the places where a line would not fit', async () => {
    const badge = await badgeIn(BROWSER)
    expect(badge).toBeTruthy()
    expect(badge?.classList.contains('desktop-badge')).toBe(true)
    expect(badge?.textContent).toBe('⤓')
    expect(badge?.getAttribute('href')).toBe(
      'https://github.com/toctocduck/lazy-rpg-maker/releases/latest'
    )
    expect(badge?.getAttribute('title')).toContain('Some things')
    expect(badge?.getAttribute('title')).toContain('browser version')
  })

  it('is no glyph at all in the desktop window', async () => {
    expect(await badgeIn(ELECTRON)).toBeNull()
  })
})
