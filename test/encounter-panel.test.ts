// @vitest-environment happy-dom
//
// The Combat tab draws the encounter tables of a world: the place and the ground
// of each one, its rate, and the ten slots with their beast, their band and their
// share of 256. The button under the list makes a ten-slot table for the place in
// hand, in the Gen-1 shape.
//
// The window is drawn by buildRules, which is the function the editor calls: the
// test gives it a project, a set of handlers that record what they are asked to
// do, and a body to draw in.

import { beforeEach, describe, expect, it } from 'vitest'

import {
  TILE_INDEX,
  gen1Table,
  here,
  setTile,
  type EncounterTable,
  type Project
} from '../src/shared/doc'
import { createProjectOfSize } from '../src/shared/starter-world'
import { buildRules, type RulesHandlers } from '../src/renderer/src/dialogs'

/** Everything a handler was asked to do, in the order it was asked. */
function recordingHandlers(): { handlers: RulesHandlers; calls: Array<[string, unknown[]]> } {
  const calls: Array<[string, unknown[]]> = []
  const handlers = new Proxy(
    {},
    {
      get: (_target, key: string) => (...args: unknown[]) => {
        calls.push([key, args])
      }
    }
  ) as RulesHandlers
  return { handlers, calls }
}

function world(tables: EncounterTable[]): Project {
  const project = createProjectOfSize({ name: 'Route', cols: 20, rows: 15, menu: true })
  project.combat.kind = 'turn-types'
  setTile(here(project).map, 5, 5, TILE_INDEX.tallGrass)
  project.combat.encounters = { chance: 12, foes: ['slime', 'moth'], tables }
  return project
}

function draw(project: Project): { body: HTMLElement; calls: Array<[string, unknown[]]> } {
  document.body.innerHTML = '<div id="rules-body"></div>'
  const { handlers, calls } = recordingHandlers()
  buildRules(project, handlers)
  return { body: document.getElementById('rules-body') as HTMLElement, calls }
}

beforeEach(() => {
  document.body.innerHTML = ''
})

describe('the encounter tables in the Combat tab', () => {
  it('draws every slot of a table with its beast and its share of 256', () => {
    const table = gen1Table({ placeId: here(world([])).id, terrain: 'tall-grass', foes: ['stray', 'heron'] })
    const project = world([table])
    const { body } = draw(project)
    const text = body.textContent ?? ''
    expect(text).toContain('Encounter tables')
    // Every fighter of the fight data is offered, and the slot shows its share.
    expect(text).toContain('51 of 256')
    expect(text).toContain('3 of 256')
    const rows = body.querySelectorAll('.slot-list .slot')
    expect(rows).toHaveLength(10)
    const beast = body.querySelector('select[data-field="Slot 1 beast"]') as HTMLSelectElement | null
    expect(beast?.value).toBe('stray')
    const rate = body.querySelector(
      'input[data-field="Encounter rate per step, in 256ths"]'
    ) as HTMLInputElement | null
    expect(rate?.value).toBe('25')
  })

  it('says so when a world has no table yet', () => {
    const { body } = draw(world([]))
    const text = body.textContent ?? ''
    expect(text).toContain('No table yet')
    expect(body.querySelectorAll('.slot-list .slot')).toHaveLength(0)
  })

  it('makes a ten-slot table for the place in hand when its button is pressed', () => {
    const project = world([])
    const { body, calls } = draw(project)
    const add = body.querySelector('button[data-act="encounter-table-add"]') as HTMLButtonElement | null
    expect(add).not.toBeNull()
    add?.click()
    const made = calls.find(([name]) => name === 'setEncounterTables')
    expect(made).toBeDefined()
    const tables = made?.[1][0] as EncounterTable[]
    expect(tables).toHaveLength(1)
    expect(tables[0].placeId).toBe(project.activePlaceId)
    expect(tables[0].terrain).toBe('tall-grass')
    expect(tables[0].slots).toHaveLength(10)
    expect(tables[0].slots.reduce((sum, slot) => sum + slot.weight, 0)).toBe(256)
    // The beasts already chosen for the grass are the ones the table names.
    expect(new Set(tables[0].slots.map((slot) => slot.foe))).toEqual(new Set(['slime', 'moth']))
  })

  it('takes a table away when its own button is pressed', () => {
    const table = gen1Table({ placeId: null, terrain: 'cave', foes: ['stray'] })
    const { body, calls } = draw(world([table]))
    const remove = body.querySelector(
      'button[data-act="encounter-table-remove"]'
    ) as HTMLButtonElement | null
    remove?.click()
    const made = calls.find(([name]) => name === 'setEncounterTables')
    expect(made?.[1][0]).toEqual([])
  })

  it('edits the rate and the band of a slot', () => {
    const table = gen1Table({ placeId: null, terrain: 'tall-grass', foes: ['stray'], minLevel: 2, maxLevel: 3 })
    const project = world([table])
    const { body, calls } = draw(project)
    const rate = body.querySelector(
      'input[data-field="Encounter rate per step, in 256ths"]'
    ) as HTMLInputElement
    rate.value = '200'
    rate.dispatchEvent(new Event('change'))
    const changedRate = calls.find(([name]) => name === 'setEncounterTables')
    expect((changedRate?.[1][0] as EncounterTable[])[0].rate).toBe(200)

    calls.length = 0
    const low = body.querySelector('input[data-field="Slot 1 lowest level"]') as HTMLInputElement
    low.value = '6'
    low.dispatchEvent(new Event('change'))
    const changedBand = calls.find(([name]) => name === 'setEncounterTables')
    const slot = (changedBand?.[1][0] as EncounterTable[])[0].slots[0]
    expect(slot.minLevel).toBe(6)
    // A low end above the high end lifts the high end with it: no band is born
    // upside down.
    expect(slot.maxLevel).toBe(6)
  })
})
