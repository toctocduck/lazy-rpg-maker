// @vitest-environment happy-dom
//
// The windows of the editor that keep their own copy of the world: the four
// steps, the story map, and the two rules of the document that used to clean
// only the scene that happened to be open. Every check here failed before the
// fix it stands for, so a regression has to be caught by one of them.

import { beforeEach, describe, expect, it } from 'vitest'

import {
  CHAIN_COLOURS,
  createPlace,
  endsOn,
  here,
  normalizeProject,
  resizeMap,
  resizePlaceMap,
  removeCurrency,
  removeFlag,
  removeItem,
  removeQuest,
  type Project
} from '../src/shared/doc'
import { createProjectOfSize } from '../src/shared/starter-world'
import { openDialog } from '../src/renderer/src/dialogs'
import type { PanelHandlers } from '../src/renderer/src/panels'
import {
  openCharacterSteps,
  renderCharacterSteps,
  setCharacterStepsProject
} from '../src/renderer/src/steps'
import { openTrame, type TrameHandlers } from '../src/renderer/src/trame'

/** A world of two scenes: a meadow of twelve by ten and a cave of the same. */
function twoScenes(): Project {
  const project = createProjectOfSize({ name: 'Two scenes', cols: 12, rows: 10, menu: false })
  const cave = createPlace('A cave', 12, 10)
  cave.id = 'p2'
  project.places.push(cave)
  return project
}

describe('the ground of a scene', () => {
  it('a resize lands on the place it belongs to, and survives the reopen', () => {
    const project = twoScenes()

    const bigger = resizePlaceMap(project, project.activePlaceId, 12, 30)
    expect(bigger.places[0].map).toMatchObject({ cols: 12, rows: 30 })
    // The other scene keeps its own ground.
    expect(bigger.places[1].map).toMatchObject({ cols: 12, rows: 10 })

    // What the editor does next: the file is read again, and the size stays.
    const reopened = normalizeProject(JSON.parse(JSON.stringify(bigger)))
    expect(reopened.places[0].map).toMatchObject({ cols: 12, rows: 30 })

    // A map written at the top of the file instead is thrown away, because a
    // project with places reads its maps from them: that is the shape of the bug
    // the helper exists to stop, and it is worth pinning.
    const stray = normalizeProject({ ...project, map: resizeMap(here(project).map, 20, 30) })
    expect(stray.places[0].map).toMatchObject({ cols: 12, rows: 10 })
  })
})

describe('deleting something the world names elsewhere', () => {
  function twoSceneWorld(): Project {
    return normalizeProject({
      name: 'Names',
      places: [
        {
          id: 'p1',
          name: 'Meadow',
          map: { cols: 12, rows: 10 },
          characters: [{ id: 'hero', kind: 'hero', x: 2, y: 2 }]
        },
        {
          id: 'p2',
          name: 'Cave',
          map: { cols: 12, rows: 10 },
          characters: [
            {
              id: 'farmer',
              kind: 'farmer',
              x: 3,
              y: 3,
              conversationId: 't1',
              visibleIf: {
                mode: 'all',
                tests: [{ kind: 'flag', flagId: 'f1', op: 'is', value: true }]
              }
            },
            {
              id: 'chest',
              kind: 'chest',
              x: 4,
              y: 4,
              gives: { itemId: 'i1', count: 1 }
            },
            {
              id: 'crate',
              kind: 'crate',
              x: 5,
              y: 5,
              gives: { currencyId: 'gold', count: 5 }
            }
          ]
        }
      ],
      items: [{ id: 'i1', name: 'Potion' }],
      coins: { enabled: true, currencies: [{ id: 'gold', name: 'Coins', symbol: 'G' }] },
      flags: [{ id: 'f1', name: 'Met', kind: 'on', start: false }],
      quests: [{ id: 'q1', name: 'An errand', kind: 'talk', giverId: 'farmer', targetId: 'hero' }],
      conversations: [
        {
          id: 't1',
          ownerId: 'farmer',
          nodes: [
            {
              id: 'n1',
              lines: ['Nice weather.'],
              choices: [
                {
                  id: 'c1',
                  text: 'About that.',
                  when: {
                    mode: 'all',
                    tests: [{ kind: 'flag', flagId: 'f1', op: 'is', value: true }]
                  },
                  effects: [{ kind: 'flag', flagId: 'f1', op: 'set', value: true }]
                }
              ]
            }
          ]
        }
      ]
    })
  }

  it('a flag takes the gates and the answers of every scene with it', () => {
    const project = twoSceneWorld()
    const farmer = project.places[1].characters[0]

    removeFlag(project, 'f1')

    expect(project.flags).toEqual([])
    expect(farmer.visibleIf.tests).toEqual([])
    const choice = project.conversations[0].nodes[0].choices[0]
    expect(choice.when.tests).toEqual([])
    expect(choice.effects).toEqual([])
  })

  it('an errand takes its gates with it, in the scene that names it too', () => {
    const project = twoSceneWorld()
    const farmer = project.places[1].characters[0]
    farmer.visibleIf = {
      mode: 'all',
      tests: [{ kind: 'quest', questId: 'q1', state: 'done' }]
    }

    removeQuest(project, 'q1')

    expect(project.quests).toEqual([])
    expect(farmer.visibleIf.tests).toEqual([])
  })

  it('an errand takes the gate of a chapter with it', () => {
    const project = twoSceneWorld()
    project.chains.push({
      id: 'k1',
      name: 'The key',
      colour: CHAIN_COLOURS[0],
      placeId: null,
      goal: '',
      cast: [],
      done: endsOn('q1')
    })

    removeQuest(project, 'q1')

    // A chapter waiting for an errand nobody can take never opens again.
    expect(project.chains[0].done?.tests).toEqual([])
  })

  it('a flag takes the gate of a chapter with it', () => {
    const project = twoSceneWorld()
    project.chains.push({
      id: 'k1',
      name: 'The key',
      colour: CHAIN_COLOURS[0],
      placeId: null,
      goal: '',
      cast: [],
      done: { mode: 'all', tests: [{ kind: 'flag', flagId: 'f1', op: 'is', value: true }] }
    })

    removeFlag(project, 'f1')

    expect(project.chains[0].done?.tests).toEqual([])
  })

  it('an item or a coin leaves a container of another scene with nothing to give', () => {
    const project = twoSceneWorld()
    const chest = project.places[1].characters[1]
    const crate = project.places[1].characters[2]
    expect(chest.gives?.itemId).toBe('i1')
    expect(crate.gives?.currencyId).toBe('gold')

    removeItem(project, 'i1')
    expect(project.items).toEqual([])
    expect(chest.gives).toBeNull()
    // The one that gives coins is untouched by it.
    expect(crate.gives?.currencyId).toBe('gold')

    removeCurrency(project, 'gold')
    expect(project.coins.currencies).toEqual([])
    expect(crate.gives).toBeNull()
  })
})

describe('a gate that names something the file does not have', () => {
  /**
   * The errand is declared in the file, so the reader of the gates believes it, and
   * then it is dropped because the one who gives it is not in the world: the gate
   * is the one thing left naming it, and it has to go wherever it was asked.
   */
  function dangling(): Project {
    return normalizeProject({
      name: 'Dangling',
      activePlaceId: 'p1',
      places: [
        { id: 'p1', name: 'Meadow', map: { cols: 12, rows: 10 }, characters: [] },
        {
          id: 'p2',
          name: 'Cave',
          map: { cols: 12, rows: 10 },
          characters: [
            {
              id: 'farmer',
              kind: 'farmer',
              x: 2,
              y: 2,
              visibleIf: { mode: 'all', tests: [{ kind: 'quest', questId: 'q1', state: 'done' }] }
            }
          ]
        }
      ],
      quests: [{ id: 'q1', kind: 'talk', giverId: 'nobody', targetId: 'nobody' }],
      chains: [
        {
          id: 'k1',
          name: 'The key',
          colour: CHAIN_COLOURS[0],
          done: { mode: 'all', tests: [{ kind: 'quest', questId: 'q1', state: 'done' }] }
        }
      ]
    })
  }

  it('loses the gate in a scene that is not the one in hand', () => {
    const project = dangling()

    expect(project.quests).toEqual([])
    expect(project.places[1].characters[0].visibleIf.tests).toEqual([])
  })

  it('loses the gate of a chapter too', () => {
    expect(dangling().chains[0].done?.tests).toEqual([])
  })
})

describe('the four steps window', () => {
  beforeEach(() => {
    document.body.innerHTML =
      '<div id="steps-overlay" class="overlay hidden"></div><div id="steps-body"></div>'
  })

  /** The cells the list is showing, in the order of the rows. */
  function cells(): string[] {
    return [...document.querySelectorAll('#steps-body .steps-row')].map(
      (row) => row.querySelector('.steps-cell')?.textContent ?? ''
    )
  }

  it('follows the project an undo brings in, instead of the one it was opened on', () => {
    const before = createProjectOfSize({ name: 'Before', cols: 12, rows: 10, menu: false })
    const after = createProjectOfSize({ name: 'After', cols: 12, rows: 10, menu: false })
    const hero = after.places[0].characters[0]
    hero.x = 8
    hero.y = 9

    openCharacterSteps(before, {} as PanelHandlers, null, () => undefined)
    openDialog('steps-overlay')
    renderCharacterSteps()
    const start = cells()
    expect(start.length).toBe(1)
    expect(start[0]).not.toBe('8, 9')

    // What the editor does after an undo: the project is a different object.
    setCharacterStepsProject(after)
    renderCharacterSteps()
    expect(cells()).toEqual(['8, 9'])
  })
})

describe('the map of the story', () => {
  beforeEach(() => {
    document.body.innerHTML =
      '<div id="trame-title"></div><div id="trame-chips"></div>' +
      '<div id="trame-map"></div><div id="trame-side"></div>'
  })

  it('colours a card the moment it is put in a thread', () => {
    const project = normalizeProject({
      name: 'Threads',
      places: [
        {
          id: 'p1',
          name: 'Meadow',
          map: { cols: 12, rows: 10 },
          characters: [
            { id: 'hero', kind: 'hero', x: 2, y: 2 },
            { id: 'npc', kind: 'mage', x: 3, y: 3, conversationId: 't1' }
          ]
        }
      ],
      chains: [{ id: 'k1', name: 'A thread', colour: '#e69f00' }],
      conversations: [{ id: 't1', ownerId: 'npc', nodes: [{ id: 'n1', lines: ['Hello.'] }] }]
    })
    const thread = project.chains[0].colour
    let committed = 0
    const handlers: TrameHandlers = {
      begin: () => undefined,
      commit: () => {
        committed += 1
      },
      open: () => undefined
    }

    openTrame(project, handlers)
    const card = document.querySelector('[data-id="c:npc"]') as Element | null
    expect(card).not.toBeNull()
    // Nothing is chosen yet, so the card wears the colour of a card on its own.
    expect(card?.querySelector('rect')?.getAttribute('stroke')).not.toBe(thread)

    // Pick the card, then put it in the thread from the side panel.
    card?.dispatchEvent(new MouseEvent('click', { bubbles: true }))
    const select = document.querySelector<HTMLSelectElement>(
      '#trame-side select[data-field="The thread"]'
    )
    expect(select).not.toBeNull()
    if (!select) return
    select.value = 'k1'
    select.dispatchEvent(new Event('change'))

    expect(committed).toBe(1)
    expect(project.conversations[0].chainId).toBe('k1')
    // The picture is redrawn from the project: the card takes the colour now,
    // without closing the window and opening it again.
    const again = document.querySelector('[data-id="c:npc"] rect')
    expect(again?.getAttribute('stroke')).toBe(thread)
  })
})
