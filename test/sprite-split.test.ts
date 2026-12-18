// @vitest-environment happy-dom
//
// The window that asks where the sprites of a detected sheet go: what it says,
// what it starts on, and what the two ways out hand back.

import { beforeEach, describe, expect, it } from 'vitest'

import { buildSpriteSplit } from '../src/renderer/src/sprite-split'
import type { AssetGroup } from '../src/shared/doc'

const shelves: AssetGroup[] = [{ id: 'grp1', name: 'Trees', items: [] }]

function buildOverlay(): void {
  document.body.innerHTML = `
    <div id="sprite-split-overlay" class="overlay hidden">
      <div class="dialog sprite-split">
        <h2>Sprite sheet detected</h2>
        <p class="muted" id="sprite-split-note"></p>
        <div id="sprite-split-previews" class="sprite-previews"></div>
        <h3>Where do the sprites go?</h3>
        <div id="sprite-split-body"></div>
      </div>
    </div>
  `
}

beforeEach(() => {
  buildOverlay()
})

describe('the window of a detected sheet', () => {
  it('says how many were found, of what size, and how many were left out', async () => {
    const promise = buildSpriteSplit({
      found: 14,
      width: 128,
      height: 34,
      skipped: 2,
      previews: ['data:image/png;base64,AA'],
      shelves,
      suggestedName: 'forest'
    })

    const note = document.getElementById('sprite-split-note')?.textContent ?? ''
    expect(note).toContain('14 sprites')
    expect(note).toContain('128 × 34')
    expect(note).toContain('2 of them are too large')
    expect(document.querySelectorAll('#sprite-split-previews img')).toHaveLength(1)
    expect(document.getElementById('sprite-split-previews')?.textContent).toContain('+13')

    document
      .getElementById('sprite-split-overlay')!
      .dispatchEvent(new MouseEvent('click', { bubbles: true }))
    await expect(promise).resolves.toBeNull()
  })

  it('starts on a new shelf named after the file, and hands it back', async () => {
    const promise = buildSpriteSplit({
      found: 3,
      width: 48,
      height: 16,
      skipped: 0,
      previews: [],
      shelves,
      suggestedName: 'forest'
    })

    const name = document.querySelector<HTMLInputElement>('.shelf-choice-name')
    expect(name?.value).toBe('forest')
    const radios = document.querySelectorAll<HTMLInputElement>('input[name="sprite-shelf"]')
    expect(radios).toHaveLength(2)
    expect(radios[0].checked).toBe(true)

    document.querySelector<HTMLButtonElement>('#sprite-split-body .primary')!.click()
    await expect(promise).resolves.toEqual({ id: null, name: 'forest' })
  })

  it('puts the sprites in a shelf that already exists', async () => {
    const promise = buildSpriteSplit({
      found: 2,
      width: 32,
      height: 16,
      skipped: 0,
      previews: [],
      shelves,
      suggestedName: 'forest'
    })

    const radio = document.querySelector<HTMLInputElement>('input[name="sprite-shelf"][value="grp1"]')
    expect(radio).toBeTruthy()
    radio!.checked = true
    document.querySelector<HTMLButtonElement>('#sprite-split-body .primary')!.click()
    await expect(promise).resolves.toEqual({ id: 'grp1', name: '' })
  })

  it('takes a name typed in, and Enter is the same as the button', async () => {
    const promise = buildSpriteSplit({
      found: 2,
      width: 32,
      height: 16,
      skipped: 0,
      previews: [],
      shelves,
      suggestedName: 'forest'
    })

    const name = document.querySelector<HTMLInputElement>('.shelf-choice-name')!
    name.value = 'The mushrooms'
    name.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', bubbles: true }))
    await expect(promise).resolves.toEqual({ id: null, name: 'The mushrooms' })
  })

  it('closes as a cancel, and a window opened over another cancels the first', async () => {
    const first = buildSpriteSplit({
      found: 1,
      width: 16,
      height: 16,
      skipped: 0,
      previews: [],
      shelves,
      suggestedName: 'one'
    })
    const second = buildSpriteSplit({
      found: 1,
      width: 16,
      height: 16,
      skipped: 0,
      previews: [],
      shelves,
      suggestedName: 'two'
    })
    await expect(first).resolves.toBeNull()
    document.querySelector<HTMLButtonElement>('#sprite-split-body .ghost')!.click()
    await expect(second).resolves.toBeNull()
  })
})
