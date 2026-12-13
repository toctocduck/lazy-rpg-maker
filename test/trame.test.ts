// The map of the story: what the graph says, where its cards land, and who never
// sees the answer that a gate closes.

import { describe, expect, it } from 'vitest'

import {
  here,
  CHAIN_COLOURS,
  UNCHAINED_COLOUR,
  cloneProject,
  normalizeProject,
  projectsEqual,
  type Project
} from '../src/shared/doc'
import { layoutGraph } from '../src/shared/graph'
import {
  FLAG,
  NODE,
  QUEST,
  SCENE,
  TALK,
  type StoryGraph,
  buildStoryGraph,
  chainColour,
  chainName,
  consequences,
  edgeKey,
  personName,
  storyStats,
  walkStory
} from '../src/shared/trame'
import { createStarterProject } from '../src/shared/starter-world'

/** A world with one conversation, one errand, one scene and one flag. */
function storyProject(): Project {
  return normalizeProject({
    name: 'Story',
    map: { cols: 10, rows: 10, ground: new Array(100).fill(0) },
    characters: [
      { id: 'hero', kind: 'hero', x: 2, y: 2, lines: [] },
      { id: 'mage', kind: 'mage', x: 4, y: 2, lines: [], conversationId: 't1' },
      { id: 'farmer', kind: 'farmer', x: 6, y: 6, lines: [] }
    ],
    items: [{ id: 'i1', name: 'Potion' }],
    quests: [
      { id: 'q1', name: 'An errand', kind: 'talk', giverId: 'farmer', targetId: 'mage' }
    ],
    scenes: [{ id: 's1', name: 'The dream', steps: [{ kind: 'wait', duration: 1 }] }],
    chains: [{ id: 'k1', name: 'The mage', colour: CHAIN_COLOURS[0] }],
    flags: [
      { id: 'f1', name: 'Asked', kind: 'on', start: false, chainId: 'k1' },
      { id: 'f2', name: 'Loose', kind: 'on', start: false }
    ],
    conversations: [
      {
        id: 't1',
        ownerId: 'mage',
        chainId: 'k1',
        nodes: [
          {
            id: 'n1',
            lines: ['Do you read the sky?'],
            choices: [
              {
                id: 'c1',
                text: 'A little.',
                when: { mode: 'all', tests: [] },
                effects: [
                  { kind: 'give', itemId: 'i1', count: 1 },
                  { kind: 'flag', flagId: 'f1', op: 'set', value: true },
                  { kind: 'scene', sceneId: 's1' }
                ],
                to: 'n2',
                once: true
              },
              {
                id: 'c2',
                text: 'Ask me later.',
                when: { mode: 'all', tests: [{ kind: 'flag', flagId: 'f1', op: 'is', value: true }] },
                effects: [],
                to: 'n3',
                once: false
              }
            ],
            next: null
          },
          { id: 'n2', lines: ['Then take this.'], choices: [], next: 'n3' },
          { id: 'n3', lines: ['Come back at dusk.'], choices: [], next: null }
        ]
      }
    ]
  })
}

describe('the map of the story', () => {
  it('has a card for every person who speaks, and one for every node they say', () => {
    const graph = buildStoryGraph(storyProject())
    const stats = storyStats(graph)
    // The mage speaks; the farmer only hands out an errand, and is a card too.
    expect(stats.talks).toBe(2)
    expect(stats.nodes).toBe(3)
    expect(stats.flags).toBe(2)
    expect(stats.quests).toBe(1)
    expect(stats.scenes).toBe(1)
    expect(graph.nodes.some((node) => node.id === `${TALK}mage`)).toBe(true)
    expect(graph.nodes.some((node) => node.id === NODE + 't1:n2')).toBe(true)
  })

  it('draws the answers as arrows, with their words and their gate', () => {
    const graph = buildStoryGraph(storyProject())
    const first = graph.edges.filter((edge) => edge.from === NODE + 't1:n1')
    const answer = first.find((edge) => edge.choiceId === 'c1')
    expect(answer?.to).toBe(NODE + 't1:n2')
    expect(answer?.label).toBe('A little.')
    const gated = first.find((edge) => edge.choiceId === 'c2')
    expect(gated?.when?.tests.length).toBe(1)
    // A node with nothing to answer follows `next`, and that arrow has no words.
    expect(
      graph.edges.some(
        (edge) => edge.from === NODE + 't1:n2' && edge.to === NODE + 't1:n3' && edge.label === ''
      )
    ).toBe(true)
  })

  it('shows what a card writes and what it asks about', () => {
    const graph = buildStoryGraph(storyProject())
    const writes = graph.edges.filter(
      (edge) => edge.from === NODE + 't1:n1' && edge.kind === 'effect'
    )
    expect(writes.map((edge) => edge.to).sort()).toEqual([FLAG + 'f1', SCENE + 's1'].sort())
    const reads = graph.edges.filter(
      (edge) => edge.from === NODE + 't1:n1' && edge.kind === 'read'
    )
    expect(reads.map((edge) => edge.to)).toEqual([FLAG + 'f1'])
  })

  it('starts an errand at the person who asks, and points it at the person it is about', () => {
    const graph = buildStoryGraph(storyProject())
    expect(
      graph.edges.some((edge) => edge.from === `${TALK}farmer` && edge.to === `${QUEST}q1`)
    ).toBe(true)
    expect(
      graph.edges.some((edge) => edge.from === `${QUEST}q1` && edge.to === `${TALK}mage`)
    ).toBe(true)
  })

  it('gives the same arrow once, whatever the answers say', () => {
    const graph = buildStoryGraph(storyProject())
    const keys = graph.edges.map(edgeKey)
    expect(keys.length).toBe(new Set(keys).size)
  })

  it('names people by their sheet when they have one, and by their kind when not', () => {
    const project = storyProject()
    const mage = here(project).characters.find((one) => one.id === 'mage')
    expect(personName(project, mage!)).toBe('Mage')
  })
})

describe('what a choice touches', () => {
  it('lists the flags it writes and the nodes that read them', () => {
    const graph = buildStoryGraph(storyProject())
    const touched = consequences(graph, NODE + 't1:n1')
    expect(touched.writes).toContain(FLAG + 'f1')
    // The gate of the second answer asks about the flag the first one sets.
    expect(touched.readers).toContain(NODE + 't1:n1')
    expect(touched.writes).toContain(SCENE + 's1')
  })

  it('says a node that changes nothing touches nothing', () => {
    const graph = buildStoryGraph(storyProject())
    const quiet = consequences(graph, NODE + 't1:n3')
    expect(quiet.writes).toEqual([])
    expect(quiet.readers).toEqual([])
  })
})

describe('the walk that says who never sees an answer', () => {
  /** Two answers, two ends, and a gate on one of them. */
  function fork(): StoryGraph {
    return {
      nodes: [
        { id: 'c:a', kind: 'talk', title: 'A', detail: '', chainId: null, place: {}, changes: false, words: [] },
        { id: 'n:1', kind: 'node', title: 'One', detail: '', chainId: null, place: {}, changes: true, words: [] },
        { id: 'n:2', kind: 'node', title: 'Two', detail: '', chainId: null, place: {}, changes: false, words: [] },
        { id: 'n:3', kind: 'node', title: 'Three', detail: '', chainId: null, place: {}, changes: false, words: [] }
      ],
      edges: [
        { from: 'c:a', to: 'n:1', kind: 'flow', label: '' },
        { from: 'n:1', to: 'n:2', kind: 'flow', label: 'Always.' },
        {
          from: 'n:1',
          to: 'n:3',
          kind: 'flow',
          label: 'Only with the key.',
          when: { mode: 'all', tests: [{ kind: 'flag', flagId: 'f1', op: 'is', value: true }] },
          choiceId: 'c2'
        }
      ]
    }
  }

  it('closes a gated answer while the flag is off, and opens it when it is on', () => {
    const graph = fork()
    const off = walkStory(graph, { flags: { f1: false }, quests: {} })
    const gated = graph.edges.find((edge) => edge.choiceId === 'c2')
    expect(off.closed.has(edgeKey(gated!))).toBe(true)
    expect(off.reached.has('n:3')).toBe(false)
    expect(off.reached.has('n:2')).toBe(true)

    const on = walkStory(graph, { flags: { f1: true }, quests: {} })
    expect(on.closed.size).toBe(0)
    expect(on.reached.has('n:3')).toBe(true)
  })

  it('walks from the people, so a world with no arrows still shows its roots', () => {
    const graph = buildStoryGraph(storyProject())
    const all = walkStory(graph, { flags: {}, quests: {} })
    // Nobody points at the farmer before the map is walked: he is where a
    // player starts, and the mage is reached through the errand about her. The
    // scene is a root of its own, because a portal can start one.
    expect(all.roots).toContain(`${TALK}farmer`)
    expect(all.roots).toContain(`${SCENE}s1`)
    expect(all.reached.has(`${TALK}mage`)).toBe(true)
    expect(all.reached.has(FLAG + 'f1')).toBe(true)
  })
})

describe('where the cards land', () => {
  it('puts every node one column after the one that leads to it', () => {
    const layout = layoutGraph(
      ['a', 'b', 'c'],
      [
        { from: 'a', to: 'b' },
        { from: 'b', to: 'c' }
      ]
    )
    expect(layout.at.a).toEqual({ col: 0, row: 0 })
    expect(layout.at.b.col).toBe(1)
    expect(layout.at.c.col).toBe(2)
    expect(layout.cols).toBe(3)
  })

  it('starts every root in the first column, and gives every node a row of its own', () => {
    const layout = layoutGraph(['a', 'b', 'c'], [{ from: 'a', to: 'c' }])
    expect(layout.at.a.col).toBe(0)
    expect(layout.at.b.col).toBe(0)
    expect(new Set([layout.at.a.row, layout.at.b.row])).toEqual(new Set([0, 1]))
    expect(layout.rows).toBe(2)
  })

  it('survives a loop without spinning, and gives the same picture twice', () => {
    const ids = ['a', 'b', 'c']
    const edges = [
      { from: 'a', to: 'b' },
      { from: 'b', to: 'c' },
      { from: 'c', to: 'a' }
    ]
    const once = layoutGraph(ids, edges)
    const twice = layoutGraph(ids, edges)
    expect(once).toEqual(twice)
    expect(Object.keys(once.at).length).toBe(3)
    expect(once.cols).toBe(3)
  })

  it('ignores an arrow to a node that is not on the map', () => {
    const layout = layoutGraph(['a'], [{ from: 'a', to: 'ghost' }])
    expect(layout.at).toEqual({ a: { col: 0, row: 0 } })
  })

  it('keeps a column order that follows the connections when it can', () => {
    // Two columns of two: a is over c on the left, b is over d on the right, and
    // every arrow goes straight across. A layout that crossed them would be
    // saying something the story does not say.
    const layout = layoutGraph(
      ['a', 'c', 'b', 'd'],
      [
        { from: 'a', to: 'b' },
        { from: 'c', to: 'd' }
      ]
    )
    expect(layout.at.a.col).toBe(0)
    expect(layout.at.a.row).toBe(layout.at.b.row)
    expect(layout.at.c.row).toBe(layout.at.d.row)
  })
})

describe('the chains of a world', () => {
  it('keeps the colour of a chain, and paints a loose piece grey', () => {
    const project = storyProject()
    expect(chainColour(project, 'k1')).toBe(CHAIN_COLOURS[0])
    expect(chainColour(project, null)).toBe(UNCHAINED_COLOUR)
    expect(chainColour(project, 'gone')).toBe(UNCHAINED_COLOUR)
    expect(chainName(project, 'k1')).toBe('The mage')
    expect(chainName(project, null)).toBe('On its own')
  })

  it('drops a chain that is named but not there, rather than keeping a promise', () => {
    const project = normalizeProject({
      name: 'Broken',
      map: { cols: 6, rows: 6, ground: new Array(36).fill(0) },
      characters: [
        { id: 'hero', kind: 'hero', x: 1, y: 1, lines: [] },
        { id: 'npc', kind: 'mage', x: 1, y: 2, lines: [] }
      ],
      chains: [{ id: 'k1', name: 'Real', colour: CHAIN_COLOURS[2] }],
      flags: [
        { id: 'f1', name: 'Real flag', kind: 'on', start: false, chainId: 'k1' },
        { id: 'f2', name: 'Lost flag', kind: 'on', start: false, chainId: 'gone' }
      ],
      conversations: [
        {
          id: 't1',
          ownerId: 'npc',
          chainId: 'gone',
          nodes: [{ id: 'n1', lines: ['Hello.'] }]
        }
      ]
    })
    expect(project.flags.find((flag) => flag.id === 'f1')?.chainId).toBe('k1')
    expect(project.flags.find((flag) => flag.id === 'f2')?.chainId).toBeNull()
    expect(project.conversations[0].chainId).toBeNull()
  })

  it('takes a colour out of the palette when the one written is unknown', () => {
    const project = normalizeProject({
      name: 'Colour',
      map: { cols: 6, rows: 6, ground: new Array(36).fill(0) },
      chains: [{ id: 'k1', name: 'Odd', colour: '#123456' }]
    })
    expect((CHAIN_COLOURS as readonly string[]).includes(project.chains[0].colour)).toBe(true)
  })

  it('starts the village with two threads, already coloured', () => {
    const project = createStarterProject()
    expect(project.chains.map((chain) => chain.name)).toEqual(['The old key', "The mage's favour"])
    expect(project.chains[0].colour).not.toBe(project.chains[1].colour)
    const graph = buildStoryGraph(project)
    // The errand and the chest scene are one thread; the mage and the flag
    // another, and the map has both.
    expect(graph.nodes.find((node) => node.id === `${QUEST}q1`)?.chainId).toBe('k1')
    expect(graph.nodes.find((node) => node.id === `${SCENE}scene1`)?.chainId).toBe('k1')
    expect(graph.nodes.find((node) => node.id === `${FLAG}f1`)?.chainId).toBe('k2')
    expect(graph.nodes.find((node) => node.id === `${TALK}${here(project).characters[2].id}`)?.chainId).toBe(
      'k2'
    )
  })
})

describe('the story is part of the project', () => {
  it('tells two worlds apart when only an answer moved', () => {
    const one = storyProject()
    const two = cloneProject(one)
    two.conversations[0].nodes[0].choices[0].text = 'A lot.'
    expect(projectsEqual(one, two)).toBe(false)
  })

  it('tells two worlds apart when only a flag changed', () => {
    const one = storyProject()
    const two = cloneProject(one)
    two.flags[1].start = true
    expect(projectsEqual(one, two)).toBe(false)
  })

  it('tells two worlds apart when only a chain changed', () => {
    const one = storyProject()
    const two = cloneProject(one)
    two.chains[0].name = 'The tower'
    expect(projectsEqual(one, two)).toBe(false)
  })

  it('carries the chains and the chain of each piece through a copy', () => {
    const one = storyProject()
    const two = cloneProject(one)
    expect(two.chains).toEqual(one.chains)
    expect(two.chains).not.toBe(one.chains)
    expect(two.conversations[0].chainId).toBe('k1')
    expect(two.flags[0].chainId).toBe('k1')
  })
})

// A thing that is not there yet is still part of the story: the map draws it,
// says what it holds, and closes it until the gate opens.
describe('props on the map of the story', () => {
  function propProject(): Project {
    return normalizeProject({
      name: 'Props',
      map: { cols: 8, rows: 8, ground: new Array(64).fill(0) },
      characters: [
        { id: 'hero', kind: 'hero', x: 1, y: 1, lines: [] },
        {
          id: 'chest',
          kind: 'chest',
          x: 4,
          y: 4,
          lines: [],
          gives: { itemId: 'i1', currencyId: null, count: 1 },
          visibleIf: { mode: 'all', tests: [{ kind: 'flag', flagId: 'f1', op: 'is', value: true }] }
        },
        {
          id: 'crate',
          kind: 'crate',
          x: 5,
          y: 5,
          lines: [],
          visibleIf: { mode: 'all', tests: [{ kind: 'quest', questId: 'q1', state: 'done' }] }
        }
      ],
      items: [{ id: 'i1', name: 'Potion' }],
      quests: [{ id: 'q1', name: 'An errand', kind: 'talk', giverId: 'hero', targetId: 'chest' }],
      flags: [{ id: 'f1', name: 'Asked', kind: 'on', start: false }]
    })
  }

  it('gives a prop a card that says what it holds, and what it reads', () => {
    const graph = buildStoryGraph(propProject())
    const chest = graph.nodes.find((node) => node.id === `${TALK}chest`)
    expect(chest?.kind).toBe('prop')
    expect(chest?.detail).toBe('Holds Potion')
    const reads = graph.edges.filter((edge) => edge.from === chest?.id && edge.kind === 'read')
    expect(reads.map((edge) => edge.to)).toEqual([`${FLAG}f1`])
  })

  it('closes a prop while its flag is off, and opens it when it is on', () => {
    const graph = buildStoryGraph(propProject())
    const off = walkStory(graph, { flags: { f1: false }, quests: {} })
    expect(off.reached.has(`${TALK}chest`)).toBe(false)
    expect(off.closed.has(`node:${TALK}chest`)).toBe(true)

    const on = walkStory(graph, { flags: { f1: true }, quests: {} })
    expect(on.reached.has(`${TALK}chest`)).toBe(true)
    expect(on.closed.has(`node:${TALK}chest`)).toBe(false)
  })

  it('reads the state of an errand, so a crate waits for the end of it', () => {
    const graph = buildStoryGraph(propProject())
    const crate = graph.nodes.find((node) => node.id === `${TALK}crate`)
    expect(crate?.detail).toBe('A prop of the scene')
    expect(crate?.when?.tests).toEqual([{ kind: 'quest', questId: 'q1', state: 'done' }])

    const early = walkStory(graph, { flags: {}, quests: { q1: 'active' } })
    expect(early.reached.has(`${TALK}crate`)).toBe(false)
    const late = walkStory(graph, { flags: {}, quests: { q1: 'done' } })
    expect(late.reached.has(`${TALK}crate`)).toBe(true)
  })

  it('still puts a prop among the roots, because a player can reach it first', () => {
    const graph = buildStoryGraph(propProject())
    const walked = walkStory(graph, { flags: { f1: true }, quests: {} })
    expect(walked.roots).toContain(`${TALK}chest`)
  })
})
