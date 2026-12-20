// I nomi interni delle scene non si tagliano più a dodici caratteri. Un mondo
// scritto da un generatore chiama la piazza `p-hub-piazza`, e un tetto a dodici
// trasformava ogni porta lunga in una porta che non porta da nessuna parte: la
// scena si chiamava `p-castello-s`, e la porta che cercava la sala del castello
// non la trovava. Qui si prova che il nome resta, che la porta lo trova, e che il
// gioco si apre nella scena che il file dichiara.

import { describe, expect, it } from 'vitest'

import { MAX_PLACE_ID, normalizeProject } from '../src/shared/doc'
import { createStarterProject } from '../src/shared/starter-world'

function worldWithTwoLongPlaces() {
  const written = JSON.parse(JSON.stringify(createStarterProject())) as Record<string, unknown>
  const places = written.places as Array<Record<string, unknown>>
  places[0].id = 'p-castello-sotterraneo'
  places[0].name = 'Il sotterraneo del castello'
  places[0].portals = [
    {
      id: 'porta-del-sotterraneo',
      kind: 'stairs-up',
      col: 2,
      row: 2,
      toCol: 3,
      toRow: 3,
      toDirection: 'down',
      placeId: 'p-castello-sala',
      sceneId: null,
      condition: null,
      lines: ['Si sale, e si spera che sopra ci sia ancora il castello.']
    }
  ]
  places[1].id = 'p-castello-sala'
  places[1].name = 'La sala del castello'
  written.activePlaceId = 'p-castello-sala'
  return written
}

describe('i nomi delle scene', () => {
  it('non si tagliano più a dodici: la sala del castello resta la sala del castello', () => {
    expect(MAX_PLACE_ID).toBeGreaterThan(12)
    const read = normalizeProject(worldWithTwoLongPlaces())
    expect(read.places.map((one) => one.id)).toEqual(['p-castello-sotterraneo', 'p-castello-sala'])
    expect(read.activePlaceId).toBe('p-castello-sala')
  })

  it('e la porta che le nomina continua a portarci', () => {
    const read = normalizeProject(worldWithTwoLongPlaces())
    const door = read.places[0].portals[0]
    expect(door.placeId).toBe('p-castello-sala')
    // La scena che la porta apre esiste davvero: non è una scala dentro la stessa mappa.
    expect(read.places.some((one) => one.id === door.placeId)).toBe(true)
  })

  it('un nome davvero troppo lungo si taglia, ma la porta lo taglia allo stesso modo', () => {
    const written = worldWithTwoLongPlaces()
    const places = written.places as Array<Record<string, unknown>>
    const lungo = `p-${'x'.repeat(80)}`
    places[1].id = lungo
    places[0].portals = [
      { ...(places[0].portals as Array<Record<string, unknown>>)[0], placeId: lungo }
    ]
    const read = normalizeProject(written)
    const target = read.places[1].id
    expect(target.length).toBe(MAX_PLACE_ID)
    expect(read.places[0].portals[0].placeId).toBe(target)
  })
})
