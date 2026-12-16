// @vitest-environment happy-dom
// The pad on the glass: a button is a key press, and hiding it lets go of
// everything, so a game never keeps walking after the pad is gone.

import { describe, expect, it } from 'vitest'
import { createOnScreenPad, touchOnly } from '../src/shared/pad'

function listen(): string[] {
  const seen: string[] = []
  window.addEventListener('keydown', (event) => {
    seen.push(`down:${(event as KeyboardEvent).code}`)
  })
  window.addEventListener('keyup', (event) => {
    seen.push(`up:${(event as KeyboardEvent).code}`)
  })
  return seen
}

function press(element: HTMLElement, type: 'pointerdown' | 'pointerup'): void {
  element.dispatchEvent(new Event(type, { bubbles: true, cancelable: true }))
}

function button(pad: { element: HTMLElement }, action: string): HTMLElement {
  const found = pad.element.querySelector<HTMLElement>(`[data-pad='${action}']`)
  if (!found) throw new Error(`there is no ${action} button`)
  return found
}

describe('the pad on the glass', () => {
  it('starts hidden and takes no room', () => {
    const pad = createOnScreenPad()
    expect(pad.shown).toBe(false)
    expect(pad.reserve()).toBe(0)
    expect(pad.element.classList.contains('hidden')).toBe(true)
  })

  it('has four directions and three buttons', () => {
    const pad = createOnScreenPad()
    for (const action of ['up', 'down', 'left', 'right', 'a', 'b', 'menu']) {
      expect(button(pad, action)).toBeTruthy()
    }
  })

  it('a direction is the arrow key, held down and let go', () => {
    const pad = createOnScreenPad()
    const seen = listen()
    press(button(pad, 'right'), 'pointerdown')
    expect(seen).toEqual(['down:ArrowRight'])
    press(button(pad, 'right'), 'pointerup')
    expect(seen).toEqual(['down:ArrowRight', 'up:ArrowRight'])
  })

  it('A talks, B opens the bag, the menu opens the menu', () => {
    const pad = createOnScreenPad()
    const seen = listen()
    press(button(pad, 'a'), 'pointerdown')
    press(button(pad, 'a'), 'pointerup')
    press(button(pad, 'b'), 'pointerdown')
    press(button(pad, 'b'), 'pointerup')
    press(button(pad, 'menu'), 'pointerdown')
    press(button(pad, 'menu'), 'pointerup')
    expect(seen).toEqual([
      'down:Enter',
      'up:Enter',
      'down:KeyI',
      'up:KeyI',
      'down:KeyM',
      'up:KeyM'
    ])
  })

  it('a finger that slides off the button lets go', () => {
    const pad = createOnScreenPad()
    const seen = listen()
    press(button(pad, 'up'), 'pointerdown')
    button(pad, 'up').dispatchEvent(new Event('pointerleave', { bubbles: true }))
    expect(seen).toEqual(['down:ArrowUp', 'up:ArrowUp'])
  })

  it('hiding the pad lets go of everything it was holding', () => {
    const pad = createOnScreenPad()
    const seen = listen()
    pad.show()
    press(button(pad, 'left'), 'pointerdown')
    press(button(pad, 'a'), 'pointerdown')
    pad.hide()
    expect(seen).toEqual(['down:ArrowLeft', 'down:Enter', 'up:ArrowLeft', 'up:Enter'])
    expect(pad.reserve()).toBe(0)
  })

  it('the room it asks for is the height of the buttons plus the margins', () => {
    const pad = createOnScreenPad()
    pad.show()
    const side = pad.element.querySelector<HTMLElement>('.lazy-pad-dpad')
    if (!side) throw new Error('no d-pad')
    side.getBoundingClientRect = () => ({ height: 132 }) as DOMRect
    expect(pad.reserve()).toBe(160)
  })

  it('the style is written once, however many pads are made', () => {
    createOnScreenPad()
    createOnScreenPad()
    expect(document.querySelectorAll('#lazy-pad-style').length).toBe(1)
  })

  it('the pad is on the screen when the pointer is a finger', () => {
    const original = window.matchMedia
    window.matchMedia = ((query: string) => ({
      matches: query.includes('coarse'),
      media: query,
      addEventListener() {},
      removeEventListener() {}
    })) as unknown as typeof window.matchMedia
    expect(touchOnly()).toBe(true)
    window.matchMedia = original
    expect(touchOnly()).toBe(false)
  })
})
