// What travels in the hand when a thing is carried from the palette to the map:
// a small text payload, and nothing else gets through.

import { describe, expect, it } from 'vitest'

import { decodeDrag, encodeDrag, type PaletteDrag } from '../src/shared/drag'

describe('the thing in the hand', () => {
  it('goes out and comes back as it was', () => {
    const items: PaletteDrag[] = [
      { what: 'tile', value: 4 },
      { what: 'kind', value: 'farmer' },
      { what: 'sheet', value: 'sh1' },
      { what: 'building', value: 'house' }
    ]
    for (const item of items) expect(decodeDrag(encodeDrag(item))).toEqual(item)
  })

  it('keeps a ground as a whole number, whatever was written', () => {
    expect(decodeDrag(JSON.stringify({ what: 'tile', value: 2.6 }))).toEqual({ what: 'tile', value: 3 })
    expect(decodeDrag(JSON.stringify({ what: 'tile', value: -1 }))).toBeNull()
    expect(decodeDrag(JSON.stringify({ what: 'tile', value: 'grass' }))).toBeNull()
  })

  it('refuses everything that is not a thing of this program', () => {
    expect(decodeDrag('')).toBeNull()
    expect(decodeDrag('not json')).toBeNull()
    expect(decodeDrag('null')).toBeNull()
    expect(decodeDrag('42')).toBeNull()
    expect(decodeDrag(JSON.stringify({ what: 'file', value: 'x.png' }))).toBeNull()
    expect(decodeDrag(JSON.stringify({ what: 'kind', value: '' }))).toBeNull()
    expect(decodeDrag(JSON.stringify({ what: 'kind' }))).toBeNull()
  })
})
