// A thing carried from the palette to the map.
//
// The drag itself is the browser's business: the palette writes what is in the
// hand, the canvas reads it and asks the workshop to pick that thing, then treats
// the drop as a left press on the cell. Pressing a thing and then pressing the
// cell stays the ordinary way; dragging is the same thing said in one gesture.

import type { CharacterKind } from './doc'

export type PaletteDrag =
  | { what: 'tile'; value: number }
  | { what: 'kind'; value: CharacterKind }
  | { what: 'sheet'; value: string }
  | { what: 'building'; value: string }

/** The keyboard-less drag payload travels as text: one MIME the browser always has. */
export const DRAG_TYPE = 'text/plain'

export function encodeDrag(item: PaletteDrag): string {
  return JSON.stringify(item)
}

/** What is in the hand, or null when the text is not a thing this program carries. */
export function decodeDrag(text: string): PaletteDrag | null {
  if (!text) return null
  let raw: unknown
  try {
    raw = JSON.parse(text)
  } catch {
    return null
  }
  if (!raw || typeof raw !== 'object') return null
  const data = raw as { what?: unknown; value?: unknown }
  if (data.what === 'tile') {
    return typeof data.value === 'number' && Number.isFinite(data.value) && data.value >= 0
      ? { what: 'tile', value: Math.round(data.value) }
      : null
  }
  if (data.what === 'kind') {
    return typeof data.value === 'string' && data.value.length > 0
      ? { what: 'kind', value: data.value as CharacterKind }
      : null
  }
  if (data.what === 'sheet') {
    return typeof data.value === 'string' && data.value.length > 0
      ? { what: 'sheet', value: data.value }
      : null
  }
  if (data.what === 'building') {
    return typeof data.value === 'string' && data.value.length > 0
      ? { what: 'building', value: data.value }
      : null
  }
  return null
}
