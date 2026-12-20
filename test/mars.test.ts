// Marte è rosso: la tinta che si dà alla mappa e non agli schermi. Si prova sui
// pixel, perché è di pixel che si parla: la rampa, la riga da cui si comincia (la
// barra dei cuori sta sopra e non si tinge), e il documento che si ricorda di
// essere rosso.

import { describe, expect, it } from 'vitest'

import { PLACE_LOOKS, normalizeProject, type Project } from '../src/shared/doc'
import { MARS_RAMP, marsPixels } from '../src/shared/look'
import { createStarterProject } from '../src/shared/starter-world'

function pixels(colours: Array<[number, number, number]>): Uint8ClampedArray {
  const out = new Uint8ClampedArray(colours.length * 4)
  colours.forEach(([r, g, b], index) => {
    const at = index * 4
    out[at] = r
    out[at + 1] = g
    out[at + 2] = b
    out[at + 3] = 255
  })
  return out
}

describe('il rosso di Marte', () => {
  it('porta il bianco in cima alla rampa e il nero in fondo', () => {
    const data = pixels([
      [0, 0, 0],
      [255, 255, 255]
    ])
    marsPixels(data, 2, 1)
    const first = MARS_RAMP[0]
    const last = MARS_RAMP[MARS_RAMP.length - 1]
    expect([data[0], data[1], data[2]]).toEqual(first)
    expect([data[4], data[5], data[6]]).toEqual(last)
  })

  it('non lascia passare un blu: su Marte il cielo è di polvere', () => {
    const data = pixels([
      [40, 90, 220],
      [12, 200, 180],
      [200, 200, 60]
    ])
    marsPixels(data, 3, 1)
    for (let at = 0; at < data.length; at += 4) {
      expect(data[at]).toBeGreaterThan(data[at + 1])
      expect(data[at + 1]).toBeGreaterThanOrEqual(data[at + 2])
    }
  })

  it('lascia stare la striscia in alto: la barra dei cuori non si tinge', () => {
    // due righe da due pixel: la prima è la barra, la seconda è la mappa
    const data = pixels([
      [255, 255, 255],
      [255, 255, 255],
      [255, 255, 255],
      [255, 255, 255]
    ])
    marsPixels(data, 2, 2, 1)
    expect([data[0], data[1], data[2]]).toEqual([255, 255, 255])
    expect([data[4], data[5], data[6]]).toEqual([255, 255, 255])
    expect([data[8], data[9], data[10]]).not.toEqual([255, 255, 255])
    expect([data[12], data[13], data[14]]).not.toEqual([255, 255, 255])
  })

  it('resta nel documento: un posto si ricorda di essere rosso', () => {
    const project = createStarterProject() as Project
    project.places[0].look = 'mars'
    const read = normalizeProject(JSON.parse(JSON.stringify(project)))
    expect(read.places[0].look).toBe('mars')
    expect(PLACE_LOOKS).toContain('mars')
  })

  it('un colore che non esiste torna a com’era dipinta', () => {
    const written = JSON.parse(JSON.stringify(createStarterProject())) as Record<string, unknown>
    const places = written.places as Array<Record<string, unknown>>
    places[0].look = 'marziano'
    const read = normalizeProject(written)
    expect(read.places[0].look).toBe('none')
  })
})
