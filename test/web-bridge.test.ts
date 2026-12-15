// @vitest-environment happy-dom
//
// The web bridge is what makes the editor run outside Electron (browser, or
// the Android WebView): it installs window.lazy when the preload script did
// not. These checks run it in a DOM and watch the contract hold.

import { describe, expect, it, vi } from 'vitest'

describe('the web bridge', () => {
  it('installs window.lazy and window.lazyMenu when the preload did not', async () => {
    vi.resetModules()
    delete (window as { lazy?: unknown }).lazy
    delete (window as { lazyMenu?: unknown }).lazyMenu
    await import('../src/renderer/src/web-bridge')

    expect(window.lazy).toBeTruthy()
    expect(window.lazyMenu).toBeTruthy()

    await window.lazy.autosave.write('{"name":"draft"}')
    expect(await window.lazy.autosave.read()).toBe('{"name":"draft"}')

    await window.lazy.prefs.write('{"theme":"dark"}')
    expect(await window.lazy.prefs.read()).toBe('{"theme":"dark"}')

    const info = await window.lazy.system.info()
    expect(info.platform).toBe('web')
    expect(info.version.length).toBeGreaterThan(0)

    // No bank has been downloaded in this DOM: empty, not broken.
    const status = await window.lazy.bank.status()
    expect(status.cached).toBe(false)
    expect(status.files).toBe(0)
    expect(await window.lazy.bank.read('ocarina')).toBe(null)

    // The menu listener is a no-op on the web: the page has its own buttons.
    const unsubscribe = window.lazyMenu.listen(() => undefined)
    expect(typeof unsubscribe).toBe('function')
    unsubscribe()
  })

  it('leaves an existing bridge alone, the way the Electron preload has it', async () => {
    vi.resetModules()
    const sentinel = { marker: true } as unknown as typeof window.lazy
    ;(window as { lazy?: unknown }).lazy = sentinel
    await import('../src/renderer/src/web-bridge')
    expect(window.lazy).toBe(sentinel)
    delete (window as { lazy?: unknown }).lazy
  })
})
