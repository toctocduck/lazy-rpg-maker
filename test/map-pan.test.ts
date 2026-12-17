// @vitest-environment happy-dom
//
// The map under the hand: the wheel zooms where the pointer is, and the two
// modifiers turn it into a hand — CTRL for sideways, SHIFT for up and down. The
// checks read the position of a cell on the screen, which is the only thing the
// gesture is supposed to change.

import { describe, expect, it } from 'vitest'

import { MapEditor, type EditorHost } from '../src/renderer/src/editor'
import { createProjectOfSize } from '../src/shared/starter-world'

/** A map of twenty by fifteen cells, fitted in the window as the editor opens. */
function editorOf(): { editor: MapEditor; canvas: HTMLCanvasElement } {
  const project = createProjectOfSize({ name: 'A meadow', cols: 20, rows: 15, menu: false })
  const canvas = document.createElement('canvas')
  // Only the world is read by the gesture: the rest of the host is for painting.
  const host = { project: () => project } as unknown as EditorHost
  const editor = new MapEditor(canvas, host)
  // A canvas nobody measures falls back to eight hundred by six hundred pixels,
  // which is a window like any other.
  editor.fit()
  return { editor, canvas }
}

/**
 * One notch of the wheel, with the modifiers a hand would hold down. happy-dom
 * hands over an event without the fields a browser fills in — the modifiers and
 * the position of the pointer — so they are written here: what the editor reads is
 * then exactly what a wheel sends.
 */
function wheel(
  canvas: HTMLCanvasElement,
  options: { deltaY: number; ctrlKey?: boolean; shiftKey?: boolean }
): void {
  const event = new WheelEvent('wheel', { bubbles: true, cancelable: true })
  const fields = {
    deltaY: options.deltaY,
    deltaMode: 0,
    ctrlKey: options.ctrlKey ?? false,
    metaKey: false,
    shiftKey: options.shiftKey ?? false,
    clientX: 0,
    clientY: 0
  }
  for (const [key, value] of Object.entries(fields)) {
    Object.defineProperty(event, key, { value, configurable: true })
  }
  canvas.dispatchEvent(event)
}

describe('the map under the wheel', () => {
  it('moves sideways with CTRL, and stays where it is up and down', () => {
    const { editor, canvas } = editorOf()
    const before = editor.screenPointOf(4, 5)

    wheel(canvas, { deltaY: 120, ctrlKey: true })

    const after = editor.screenPointOf(4, 5)
    expect(after.x).not.toBe(before.x)
    expect(after.y).toBe(before.y)
    // Sideways means sideways: the window scrolls with the wheel and against it.
    expect(after.x).toBeLessThan(before.x)
    wheel(canvas, { deltaY: -120, ctrlKey: true })
    expect(Math.round(editor.screenPointOf(4, 5).x)).toBe(Math.round(before.x))
  })

  it('moves up and down with SHIFT, and stays where it is sideways', () => {
    const { editor, canvas } = editorOf()
    const before = editor.screenPointOf(4, 5)

    wheel(canvas, { deltaY: 120, shiftKey: true })

    const after = editor.screenPointOf(4, 5)
    expect(after.y).not.toBe(before.y)
    expect(after.x).toBe(before.x)
    expect(after.y).toBeLessThan(before.y)
  })

  it('still zooms on a plain wheel, and the two hands do not zoom at all', () => {
    // How wide a cell is on the screen: the one thing a zoom changes and a pan
    // does not.
    const cellWidth = (editor: MapEditor): number =>
      editor.screenPointOf(3, 5).x - editor.screenPointOf(2, 5).x

    const plain = editorOf()
    const plainBefore = cellWidth(plain.editor)
    wheel(plain.canvas, { deltaY: -120 })
    expect(cellWidth(plain.editor)).toBeGreaterThan(plainBefore)

    const held = editorOf()
    const heldBefore = cellWidth(held.editor)
    wheel(held.canvas, { deltaY: -120, ctrlKey: true })
    wheel(held.canvas, { deltaY: -120, shiftKey: true })
    expect(cellWidth(held.editor)).toBeCloseTo(heldBefore, 6)
  })

  it('keeps a piece of the world in sight, however far the hand goes', () => {
    const { editor, canvas } = editorOf()
    // Two hundred notches to the left: without an end the world would be a window
    // of nothing, and only Ctrl+0 would bring it back.
    for (let i = 0; i < 200; i += 1) wheel(canvas, { deltaY: -240, ctrlKey: true })
    expect(editor.screenPointOf(0, 0).x).toBeLessThan(800)
    for (let i = 0; i < 400; i += 1) wheel(canvas, { deltaY: 240, ctrlKey: true })
    expect(editor.screenPointOf(19, 0).x).toBeGreaterThan(0)
  })
})
