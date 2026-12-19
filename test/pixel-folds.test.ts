// @vitest-environment happy-dom
//
// Italian text is full of apostrophes, and the apostrophe a word processor
// writes is U+2019, not the ASCII one the face was drawn with. A face that has
// no answer for it draws its fallback, which is a question mark: every "l'eroe"
// in the game came out as "l?eroe".

import { describe, expect, it } from 'vitest'

import { glyphOf, pixelWidth } from '../src/shared/pixel-font'

const faces = ['pocket', 'pocket-bold', 'pocket-round', 'unscii'] as const

describe('the apostrophe typography writes', () => {
  it.each(faces)('is the apostrophe the face was drawn with, in %s', (face) => {
    const curly = glyphOf('\u2019', face)
    expect(curly).toEqual(glyphOf("'", face))
    expect(curly).not.toEqual(glyphOf('?', face))
  })

  it('folds the other quotes and dashes too', () => {
    expect(glyphOf('\u2018', 'pocket')).toEqual(glyphOf("'", 'pocket'))
    expect(glyphOf('\u201c', 'pocket')).toEqual(glyphOf('"', 'pocket'))
    expect(glyphOf('\u201d', 'pocket')).toEqual(glyphOf('"', 'pocket'))
    expect(glyphOf('\u2013', 'pocket')).toEqual(glyphOf('-', 'pocket'))
    expect(glyphOf('\u00a0', 'pocket')).toEqual(glyphOf(' ', 'pocket'))
  })

  it('does not change the width of a sentence', () => {
    expect(pixelWidth('l\u2019eroe', 'pocket')).toBe(pixelWidth("l'eroe", 'pocket'))
  })

  it('leaves the letters and the accents alone', () => {
    expect(glyphOf('a', 'pocket')).not.toEqual(glyphOf('b', 'pocket'))
    expect(glyphOf('\u00e8', 'pocket')).not.toEqual(glyphOf('e', 'pocket'))
    expect(glyphOf('\u00c8', 'pocket')).not.toEqual(glyphOf('E', 'pocket'))
  })
})
