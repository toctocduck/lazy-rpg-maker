// What the story remembers, what an answer changes, and what a conversation does
// when it is read: the whole of the branching talk, without a window in sight.

import { describe, expect, it } from 'vitest'

import {
  here,
  MAX_NODE_LINES,
  normalizeProject,
  type Character,
  type Conversation,
  type Project
} from '../src/shared/doc'
import {
  advanceDialogue,
  applyEffect,
  canStand,
  checkCondition,
  checkTest,
  chooseDialogue,
  createState,
  gateHolds,
  inFrontOf,
  isVisible,
  offeredChoices,
  startConversation,
  startingFlags,
  talk,
  type GameState
} from '../src/shared/game'
import { applySave, captureSave, readSave } from '../src/shared/save'

/** A world with a mage in front of the hero, and whatever talk is given it. */
function storyWorld(nodes: Array<Record<string, unknown>>): {
  project: Project
  state: GameState
  mage: Character
} {
  const project = normalizeProject({
    name: 'Story',
    map: { cols: 10, rows: 10, ground: new Array(100).fill(0) },
    characters: [
      { id: 'hero', kind: 'hero', x: 2, y: 2, lines: [] },
      { id: 'npc', kind: 'mage', x: 2, y: 3, lines: [], conversationId: 't1' },
      { id: 'other', kind: 'farmer', x: 7, y: 7, lines: [] }
    ],
    items: [
      { id: 'i1', name: 'Potion' },
      { id: 'i2', name: 'Key', pocket: 'quest' }
    ],
    coins: { enabled: true, currencies: [{ id: 'gold', name: 'Coins', symbol: 'G' }] },
    quests: [{ id: 'q1', name: 'An errand', kind: 'talk', giverId: 'npc', targetId: 'other' }],
    flags: [
      { id: 'f1', name: 'Asked', kind: 'on', start: false },
      { id: 'f2', name: 'Favours', kind: 'number', start: 0 },
      { id: 'f3', name: 'Name', kind: 'text', start: '' }
    ],
    conversations: [{ id: 't1', ownerId: 'npc', nodes }]
  })
  const state = createState(project)
  const mage = here(project).characters.find((one) => one.id === 'npc') as Character
  return { project, state, mage }
}

/** One answer, with everything it needs written out. */
function answer(over: Record<string, unknown> = {}): Record<string, unknown> {
  return { id: 'c1', text: 'Yes.', when: { mode: 'all', tests: [] }, effects: [], to: null, ...over }
}

describe('what the story remembers', () => {
  it('starts every flag where the world says it starts', () => {
    const { project, state } = storyWorld([{ id: 'n1', lines: ['Hello.'], choices: [], next: null }])
    expect(startingFlags(project)).toEqual({ f1: false, f2: 0, f3: '' })
    expect(state.flags).toEqual(startingFlags(project))
  })

  it('reads yes and no, numbers and words, and says no to the wrong kind', () => {
    const { state } = storyWorld([{ id: 'n1', lines: ['Hello.'], choices: [], next: null }])
    state.flags.f1 = true
    state.flags.f2 = 3
    state.flags.f3 = 'Ada'

    expect(checkTest(state, { kind: 'flag' as const, flagId: 'f1', op: 'is', value: true })).toBe(true)
    expect(checkTest(state, { kind: 'flag' as const, flagId: 'f1', op: 'not', value: true })).toBe(false)
    expect(checkTest(state, { kind: 'flag' as const, flagId: 'f2', op: 'atLeast', value: 3 })).toBe(true)
    expect(checkTest(state, { kind: 'flag' as const, flagId: 'f2', op: 'atMost', value: 2 })).toBe(false)
    expect(checkTest(state, { kind: 'flag' as const, flagId: 'f3', op: 'is', value: 'Ada' })).toBe(true)
    expect(checkTest(state, { kind: 'flag' as const, flagId: 'f3', op: 'is', value: 'ada' })).toBe(false)
    // A flag nobody has written yet is not true, whatever is asked of it.
    expect(checkTest(state, { kind: 'flag' as const, flagId: 'nope', op: 'is', value: true })).toBe(false)
  })

  it('counts a yes as one, so a number can be compared with a switch', () => {
    const { state } = storyWorld([{ id: 'n1', lines: ['Hello.'], choices: [], next: null }])
    state.flags.f1 = true
    expect(checkTest(state, { kind: 'flag' as const, flagId: 'f1', op: 'atLeast', value: 1 })).toBe(true)
    state.flags.f1 = false
    expect(checkTest(state, { kind: 'flag' as const, flagId: 'f1', op: 'atLeast', value: 1 })).toBe(false)
  })

  it('opens a gate with nothing to check, and holds the rest to its mode', () => {
    const { state } = storyWorld([{ id: 'n1', lines: ['Hello.'], choices: [], next: null }])
    state.flags.f1 = true
    const yes = { kind: 'flag' as const, flagId: 'f1', op: 'is' as const, value: true }
    const no = { kind: 'flag' as const, flagId: 'f1', op: 'is' as const, value: false }

    expect(checkCondition(state, { mode: 'all', tests: [] })).toBe(true)
    expect(checkCondition(state, { mode: 'all', tests: [yes, yes] })).toBe(true)
    expect(checkCondition(state, { mode: 'all', tests: [yes, no] })).toBe(false)
    expect(checkCondition(state, { mode: 'any', tests: [yes, no] })).toBe(true)
    expect(checkCondition(state, { mode: 'any', tests: [no, no] })).toBe(false)
  })
})

describe('what an answer changes', () => {
  it('writes, counts and clears a flag, in the kind it holds', () => {
    const { project, state } = storyWorld([{ id: 'n1', lines: ['Hello.'], choices: [], next: null }])

    applyEffect(state, project, { kind: 'flag', flagId: 'f1', op: 'set', value: true })
    expect(state.flags.f1).toBe(true)
    applyEffect(state, project, { kind: 'flag', flagId: 'f1', op: 'unset', value: true })
    expect(state.flags.f1).toBe(false)

    applyEffect(state, project, { kind: 'flag', flagId: 'f2', op: 'add', value: 2 })
    applyEffect(state, project, { kind: 'flag', flagId: 'f2', op: 'add', value: 3 })
    expect(state.flags.f2).toBe(5)
    applyEffect(state, project, { kind: 'flag', flagId: 'f2', op: 'set', value: 1 })
    expect(state.flags.f2).toBe(1)

    applyEffect(state, project, { kind: 'flag', flagId: 'f3', op: 'set', value: 'Ada' })
    expect(state.flags.f3).toBe('Ada')
    applyEffect(state, project, { kind: 'flag', flagId: 'f3', op: 'unset', value: '' })
    expect(state.flags.f3).toBe('')
  })

  it('leaves a flag that is not there alone instead of inventing it', () => {
    const { project, state } = storyWorld([{ id: 'n1', lines: ['Hello.'], choices: [], next: null }])
    applyEffect(state, project, { kind: 'flag', flagId: 'ghost', op: 'set', value: true })
    expect(state.flags).toEqual({ f1: false, f2: 0, f3: '' })
  })

  it('gives and takes items, and never counts a purse below zero', () => {
    const { project, state } = storyWorld([{ id: 'n1', lines: ['Hello.'], choices: [], next: null }])

    applyEffect(state, project, { kind: 'give', itemId: 'i1', count: 2 })
    expect(state.bag.find((one) => one.id === 'i1')?.count).toBe(2)
    applyEffect(state, project, { kind: 'take', itemId: 'i1', count: 5 })
    expect(state.bag.some((one) => one.id === 'i1')).toBe(false)

    applyEffect(state, project, { kind: 'money', currencyId: 'gold', delta: 25 })
    expect(state.purse.gold).toBe(25)
    applyEffect(state, project, { kind: 'money', currencyId: 'gold', delta: -100 })
    expect(state.purse.gold).toBe(0)
  })

  it('moves an errand, and a finished one stays finished', () => {
    const { project, state } = storyWorld([{ id: 'n1', lines: ['Hello.'], choices: [], next: null }])

    applyEffect(state, project, { kind: 'quest', questId: 'q1', step: 'offer' })
    expect(state.quests.q1).toBe('active')
    applyEffect(state, project, { kind: 'quest', questId: 'q1', step: 'advance' })
    expect(state.quests.q1).toBe('ready')
    applyEffect(state, project, { kind: 'quest', questId: 'q1', step: 'finish' })
    expect(state.quests.q1).toBe('done')
    // A done errand is a closed book: offering it again does not reopen it.
    applyEffect(state, project, { kind: 'quest', questId: 'q1', step: 'offer' })
    expect(state.quests.q1).toBe('done')
  })
})

describe('a conversation', () => {
  const simple = (): Record<string, unknown>[] => [
    { id: 'n1', lines: ['Do you read the sky?'], choices: [answer({ id: 'c1', text: 'A little.' })], next: null }
  ]

  it('opens with the first node, and asks the first node of the list', () => {
    const { project, state, mage } = storyWorld(simple())
    expect(startConversation(state, project, mage)).toBe(true)
    expect(state.dialogue?.lines).toEqual(['Do you read the sky?'])
    expect(state.dialogue?.conversationId).toBe('t1')
    expect(state.dialogue?.nodeId).toBe('n1')
    expect(state.dialogue?.awaiting).toBe(false)
  })

  it('reads the line first, then offers the answers under it', () => {
    const { project, state, mage } = storyWorld(simple())
    startConversation(state, project, mage)
    advanceDialogue(state, project)
    expect(state.dialogue?.awaiting).toBe(true)
    expect(state.dialogue?.choices).toEqual(['A little.'])
    // The question stays on the screen: the answers need the room under it.
    expect(state.dialogue?.lines).toEqual(['Do you read the sky?'])
  })

  it('offers only the answers whose gate is open, and hides a taken once', () => {
    const nodes = [
      {
        id: 'n1',
        lines: ['Ask away.'],
        choices: [
          answer({ id: 'c1', text: 'A little.', to: 'n2' }),
          answer({
            id: 'c2',
            text: 'Thank you again.',
            when: { mode: 'all', tests: [{ kind: 'flag' as const, flagId: 'f1', op: 'is', value: true }] },
            to: 'n2'
          }),
          answer({ id: 'c3', text: 'Once.', to: 'n2', once: true })
        ],
        next: null
      },
      { id: 'n2', lines: ['Go on.'], choices: [], next: null }
    ]
    const { project, state, mage } = storyWorld(nodes)
    const node = project.conversations[0].nodes[0]

    expect(offeredChoices(state, node).map((one) => one.id)).toEqual(['c1', 'c3'])
    state.flags.f1 = true
    expect(offeredChoices(state, node).map((one) => one.id)).toEqual(['c1', 'c2', 'c3'])
    state.usedChoices = ['c3']
    expect(offeredChoices(state, node).map((one) => one.id)).toEqual(['c1', 'c2'])
    expect(startConversation(state, project, mage)).toBe(true)
    expect(state.dialogue?.choices).toEqual(['A little.', 'Thank you again.'])
  })

  it('takes the answer under the cursor, changes the world, then jumps', () => {
    const nodes = [
      {
        id: 'n1',
        lines: ['Take this.'],
        choices: [
          answer({
            id: 'c1',
            text: 'Take the potion.',
            effects: [
              { kind: 'give', itemId: 'i1', count: 1 },
              { kind: 'flag', flagId: 'f1', op: 'set', value: true }
            ],
            to: 'n2'
          })
        ],
        next: null
      },
      { id: 'n2', lines: ['It will rain tonight.'], choices: [], next: null }
    ]
    const { project, state, mage } = storyWorld(nodes)
    startConversation(state, project, mage)
    advanceDialogue(state, project)
    advanceDialogue(state, project)

    expect(state.bag.find((one) => one.id === 'i1')?.count).toBe(1)
    expect(state.flags.f1).toBe(true)
    expect(state.dialogue?.nodeId).toBe('n2')
    expect(state.dialogue?.lines).toEqual(['It will rain tonight.'])
  })

  it('remembers an answer that can be taken once', () => {
    const nodes = [
      {
        id: 'n1',
        lines: ['Ask.'],
        choices: [answer({ id: 'c1', text: 'A favour.', once: true, to: null })],
        next: null
      }
    ]
    const { project, state, mage } = storyWorld(nodes)
    startConversation(state, project, mage)
    advanceDialogue(state, project)
    advanceDialogue(state, project)

    expect(state.usedChoices).toEqual(['t1/n1/c1'])
    expect(state.dialogue).toBeNull()
    // The second visit reads the same line and has nothing to offer.
    expect(startConversation(state, project, mage)).toBe(true)
    expect(state.dialogue?.choices).toEqual([])
    advanceDialogue(state, project)
    expect(state.dialogue).toBeNull()
  })

  it('keeps "once" to the answer it was given on, not to its number', () => {
    // Answers are numbered inside their node, so two nodes both call their first
    // answer c1: taking one must not close the other.
    const nodes = [
      {
        id: 'n1',
        lines: ['Ask A.'],
        choices: [answer({ id: 'c1', text: 'Ask A once.', once: true, to: 'n2' })],
        next: null
      },
      {
        id: 'n2',
        lines: ['Ask B.'],
        choices: [answer({ id: 'c1', text: 'Ask B once.', once: true, to: null })],
        next: null
      }
    ]
    const { project, state, mage } = storyWorld(nodes)
    startConversation(state, project, mage)
    advanceDialogue(state, project)
    advanceDialogue(state, project)

    expect(state.dialogue?.nodeId).toBe('n2')
    expect(state.dialogue?.choices).toEqual(['Ask B once.'])
    expect(state.usedChoices).toEqual(['t1/n1/c1'])
  })

  it('walks the cursor of the answers in a ring', () => {
    const nodes = [
      {
        id: 'n1',
        lines: [],
        choices: [answer({ id: 'c1', text: 'One.' }), answer({ id: 'c2', text: 'Two.' })],
        next: null
      }
    ]
    const { project, state, mage } = storyWorld(nodes)
    startConversation(state, project, mage)
    // A node with no words to read is a node of answers already waiting.
    expect(state.dialogue?.awaiting).toBe(true)
    expect(chooseDialogue(state, 1)).toBe(true)
    expect(state.dialogue?.choice).toBe(1)
    expect(chooseDialogue(state, 1)).toBe(true)
    expect(state.dialogue?.choice).toBe(0)
    expect(chooseDialogue(state, -1)).toBe(true)
    expect(state.dialogue?.choice).toBe(1)
  })

  it('follows a node with nothing to say, and stops at the last one', () => {
    const nodes = [
      { id: 'n1', lines: ['One.'], choices: [], next: 'n2' },
      { id: 'n2', lines: [], choices: [], next: 'n3' },
      { id: 'n3', lines: ['Three.'], choices: [], next: null }
    ]
    const { project, state, mage } = storyWorld(nodes)
    startConversation(state, project, mage)
    advanceDialogue(state, project)
    // n2 says nothing, so it is stepped over without a press.
    expect(state.dialogue?.nodeId).toBe('n3')
    advanceDialogue(state, project)
    expect(state.dialogue).toBeNull()
  })

  it('ends when an answer goes nowhere', () => {
    const nodes = [
      { id: 'n1', lines: [], choices: [answer({ id: 'c1', text: 'Bye.', to: null })], next: null }
    ]
    const { project, state, mage } = storyWorld(nodes)
    startConversation(state, project, mage)
    advanceDialogue(state, project)
    expect(state.dialogue).toBeNull()
  })

  it('drops the node with nothing in it, and the talk left empty with it', () => {
    const { project, state, mage } = storyWorld([
      { id: 'n1', lines: [], choices: [], next: null }
    ])
    // A node with no words, no answers and no way on is a mistake, not a beat:
    // the file drops it, and the mage goes back to a plain list of lines.
    expect(project.conversations).toEqual([])
    expect(mage.conversationId).toBeNull()
    mage.lines = ['Plain words.']
    expect(talk(state, project)).toBe(true)
    expect(state.dialogue?.lines).toEqual(['Plain words.'])
  })

  it('stops a node that points at itself instead of looping for ever', () => {
    const { project, state, mage } = storyWorld([
      { id: 'n1', lines: [], choices: [], next: 'n1' }
    ])
    // The walk is capped, so the worst a broken file can do is open nothing.
    expect(startConversation(state, project, mage)).toBe(false)
    expect(state.dialogue).toBeNull()
  })

  it('answers the talk key with the conversation, not with the plain lines', () => {
    const { project, state, mage } = storyWorld([
      { id: 'n1', lines: ['From the talk.'], choices: [], next: null }
    ])
    mage.lines = ['From the list.']
    expect(talk(state, project)).toBe(true)
    expect(state.dialogue?.lines).toEqual(['From the talk.'])
  })
})

describe('a conversation in a save', () => {
  it('brings back the flags and the answers already taken', () => {
    const nodes = [
      {
        id: 'n1',
        lines: ['Ask.'],
        choices: [
          answer({
            id: 'c1',
            text: 'A favour.',
            once: true,
            effects: [{ kind: 'flag', flagId: 'f2', op: 'add', value: 2 }],
            to: null
          })
        ],
        next: null
      }
    ]
    const { project, state, mage } = storyWorld(nodes)
    startConversation(state, project, mage)
    advanceDialogue(state, project)
    advanceDialogue(state, project)
    expect(state.flags.f2).toBe(2)

    const saved = captureSave(state)
    expect(saved.flags).toEqual({ f1: false, f2: 2, f3: '' })
    expect(saved.usedChoices).toEqual(['t1/n1/c1'])

    const fresh = createState(project)
    expect(applySave(fresh, project, readSave(JSON.parse(JSON.stringify(saved))))).toBe(true)
    expect(fresh.flags.f2).toBe(2)
    expect(fresh.usedChoices).toEqual(['t1/n1/c1'])
  })

  it('keeps a flag born anew at its start, and drops a value of the wrong kind', () => {
    const { project, state } = storyWorld([{ id: 'n1', lines: ['Hello.'], choices: [], next: null }])
    const saved = captureSave(state)
    // A save written by a version that had a second flag, and a wrong kind.
    saved.flags = { f2: 'three', f9: true }

    const fresh = createState(project)
    expect(applySave(fresh, project, readSave(JSON.parse(JSON.stringify(saved))))).toBe(true)
    expect(fresh.flags).toEqual({ f1: false, f2: 0, f3: '' })
  })
})

describe('reading a conversation from a file', () => {
  it('drops an answer that names a flag, an item or a quest that is not there', () => {
    const saved = {
      name: 'Broken',
      map: { cols: 6, rows: 6, ground: new Array(36).fill(0) },
      characters: [
        { id: 'hero', kind: 'hero', x: 1, y: 1, lines: [] },
        { id: 'npc', kind: 'mage', x: 1, y: 2, lines: [] }
      ],
      conversations: [
        {
          id: 't1',
          ownerId: 'npc',
          nodes: [
            {
              id: 'n1',
              lines: ['Hello.'],
              choices: [
                answer({
                  id: 'c1',
                  text: 'Broken.',
                  effects: [
                    { kind: 'give', itemId: 'ghost', count: 1 },
                    { kind: 'quest', questId: 'ghost', step: 'offer' },
                    { kind: 'flag', flagId: 'ghost', op: 'set', value: true }
                  ]
                })
              ],
              next: 'nowhere'
            }
          ]
        }
      ]
    }
    const project = normalizeProject(saved)
    const talk = project.conversations[0]
    expect(talk.nodes[0].choices[0].effects).toEqual([])
    // An arrow to a node that is not there is an end, not a broken jump.
    expect(talk.nodes[0].next).toBeNull()
  })

  it('drops a conversation nobody owns, and points the owner at the one that is left', () => {
    const saved = {
      name: 'Orphan',
      map: { cols: 6, rows: 6, ground: new Array(36).fill(0) },
      characters: [
        { id: 'hero', kind: 'hero', x: 1, y: 1, lines: [] },
        { id: 'npc', kind: 'mage', x: 1, y: 2, lines: [] }
      ],
      conversations: [
        { id: 't1', ownerId: 'nobody', nodes: [{ id: 'n1', lines: ['Lost.'] }] },
        { id: 't2', ownerId: 'npc', nodes: [{ id: 'n1', lines: ['Found.'] }] }
      ]
    }
    const project = normalizeProject(saved)
    expect(project.conversations.map((one) => one.id)).toEqual(['t2'])
    expect(here(project).characters.find((one) => one.id === 'npc')?.conversationId).toBe('t2')
  })

  it('keeps a conversation to the two lines a box can hold', () => {
    const project = normalizeProject({
      name: 'Long',
      map: { cols: 6, rows: 6, ground: new Array(36).fill(0) },
      characters: [
        { id: 'hero', kind: 'hero', x: 1, y: 1, lines: [] },
        { id: 'npc', kind: 'mage', x: 1, y: 2, lines: [] }
      ],
      conversations: [
        {
          id: 't1',
          ownerId: 'npc',
          nodes: [
            {
              id: 'n1',
              lines: ['One.', 'Two.', 'Three.', 'Four.'],
              choices: [
                answer({ id: 'c1', text: 'A.' }),
                answer({ id: 'c2', text: 'B.' }),
                answer({ id: 'c3', text: 'C.' }),
                answer({ id: 'c4', text: 'D.' })
              ]
            }
          ]
        }
      ]
    })
    const node = project.conversations[0].nodes[0]
    expect(node.lines).toHaveLength(MAX_NODE_LINES)
    expect(node.choices).toHaveLength(3)
  })
})

describe('the conversation of the starter village', () => {
  it('asks, gives the potion, and remembers the favour', async () => {
    const { createStarterProject } = await import('../src/shared/starter-world')
    const project = createStarterProject()
    const mage = here(project).characters.find((one) => one.conversationId) as Character
    expect(mage).toBeTruthy()
    const conversation: Conversation | undefined = project.conversations.find(
      (one) => one.id === mage.conversationId
    )
    expect(conversation?.nodes.length).toBeGreaterThan(1)

    const state = createState(project)
    state.hero.x = mage.x + 0.5
    // Directly above the mage, looking down at them.
    state.hero.y = mage.y - 1 + 0.5
    state.hero.direction = 'down'
    expect(talk(state, project)).toBe(true)
    expect(state.dialogue?.nodeId).toBe(conversation?.nodes[0].id)

    advanceDialogue(state, project)
    expect(state.dialogue?.awaiting).toBe(true)
    expect(state.dialogue?.choices).toContain('A little.')
    advanceDialogue(state, project)

    expect(state.bag.some((one) => one.id === 'i1')).toBe(true)
    expect(state.flags.f1).toBe(true)
  })
})

// A prop is a thing of the map that the story can keep out of sight until the
// moment it belongs. Its gate is the gate of a door and of an answer: one kind
// of question, asked in three places.
describe('things that are not there yet', () => {
  function hiddenWorld(): { project: Project; state: GameState; chest: Character } {
    const project = normalizeProject({
      name: 'Hidden',
      map: { cols: 10, rows: 10, ground: new Array(100).fill(0) },
      characters: [
        { id: 'hero', kind: 'hero', x: 2, y: 2, lines: [] },
        {
          id: 'chest',
          kind: 'chest',
          x: 5,
          y: 5,
          lines: [],
          gives: { itemId: 'i1', currencyId: null, count: 1 },
          visibleIf: {
            mode: 'all',
            tests: [{ kind: 'flag', flagId: 'f1', op: 'is', value: true }]
          }
        },
        {
          id: 'crate',
          kind: 'crate',
          x: 7,
          y: 7,
          lines: [],
          visibleIf: {
            mode: 'all',
            tests: [{ kind: 'quest', questId: 'q1', state: 'ready' }]
          }
        }
      ],
      items: [{ id: 'i1', name: 'Potion' }],
      quests: [{ id: 'q1', name: 'An errand', kind: 'talk', giverId: 'hero', targetId: 'chest' }],
      flags: [{ id: 'f1', name: 'The chest is open', kind: 'on', start: false }]
    })
    const state = createState(project)
    const chest = here(project).characters.find((one) => one.id === 'chest') as Character
    return { project, state, chest }
  }

  it('asks about an errand, in the state it has', () => {
    const { state } = hiddenWorld()
    const ready = { kind: 'quest' as const, questId: 'q1', state: 'ready' as const }
    expect(checkTest(state, ready)).toBe(false)
    state.quests.q1 = 'ready'
    expect(checkTest(state, ready)).toBe(true)

    // An errand nobody has offered is not offered: the gate stays shut.
    expect(checkTest(state, { kind: 'quest', questId: 'ghost', state: 'offered' })).toBe(true)
    expect(checkTest(state, { kind: 'quest', questId: 'ghost', state: 'done' })).toBe(false)
  })

  it('keeps a gate about an errand through a file, and drops one that names nothing', () => {
    const { project } = hiddenWorld()
    const again = normalizeProject(JSON.parse(JSON.stringify(project)))
    const crate = here(again).characters.find((one) => one.id === 'crate') as Character
    expect(crate.visibleIf.tests).toEqual([{ kind: 'quest', questId: 'q1', state: 'ready' }])

    const broken = normalizeProject({
      name: 'Broken',
      map: { cols: 4, rows: 4, ground: new Array(16).fill(0) },
      characters: [
        { id: 'hero', kind: 'hero', x: 1, y: 1, lines: [] },
        {
          id: 'sign',
          kind: 'sign',
          x: 2,
          y: 2,
          lines: [],
          visibleIf: {
            mode: 'all',
            tests: [
              { kind: 'quest', questId: 'nowhere', state: 'done' },
              { kind: 'flag', flagId: 'nobody', op: 'is', value: true }
            ]
          }
        }
      ]
    })
    const sign = here(broken).characters.find((one) => one.id === 'sign') as Character
    expect(sign.visibleIf.tests).toEqual([])
  })

  it('opens a file written before errands could be asked about', () => {
    const project = normalizeProject({
      name: 'Older',
      map: { cols: 4, rows: 4, ground: new Array(16).fill(0) },
      characters: [{ id: 'hero', kind: 'hero', x: 1, y: 1, lines: [] }],
      flags: [{ id: 'f1', name: 'Asked', kind: 'on', start: false }],
      conversations: [
        {
          id: 't1',
          ownerId: 'hero',
          nodes: [
            {
              id: 'n1',
              lines: ['Hello.'],
              next: null,
              choices: [
                // No `kind`: written before a test could be about an errand.
                { id: 'c1', text: 'Yes.', when: { mode: 'all', tests: [{ flagId: 'f1', op: 'is', value: true }] }, effects: [], to: null }
              ]
            }
          ]
        }
      ]
    })
    expect(project.conversations[0].nodes[0].choices[0].when.tests).toEqual([
      { kind: 'flag', flagId: 'f1', op: 'is', value: true }
    ])
  })

  it('hides a prop until its gate opens, and lets a scene show it anyway', () => {
    const { state, chest } = hiddenWorld()
    expect(isVisible(state, chest)).toBe(false)
    state.flags.f1 = true
    expect(isVisible(state, chest)).toBe(true)

    state.flags.f1 = false
    state.cutscene = { sceneId: 's1', step: 0, elapsed: 0, waiting: false } as GameState['cutscene']
    expect(isVisible(state, chest)).toBe(true)
  })

  it('leaves out of the way a prop that is not there', () => {
    const { project, state } = hiddenWorld()
    expect(canStand(project, 5, 5, 'hero', false, state)).toBe(true)
    state.flags.f1 = true
    expect(canStand(project, 5, 5, 'hero', false, state)).toBe(false)
    // The editor asks without a game in hand, and the prop counts again.
    expect(canStand(project, 5, 5, 'hero')).toBe(false)
  })

  it('cannot be talked to while it is hidden', () => {
    const { project, state } = hiddenWorld()
    state.hero.x = 5.5
    state.hero.y = 6.5
    state.hero.direction = 'up'
    expect(inFrontOf(project, state.hero, state)).toBeNull()
    state.flags.f1 = true
    expect(inFrontOf(project, state.hero, state)?.id).toBe('chest')
  })

  it('holds a gate of two questions both ways', () => {
    const gate = { flags: { f1: true }, quests: { q1: 'ready' as const } }
    const yes = { kind: 'flag' as const, flagId: 'f1', op: 'is' as const, value: true }
    const done = { kind: 'quest' as const, questId: 'q1', state: 'ready' as const }
    expect(gateHolds(gate, { mode: 'all', tests: [yes, done] })).toBe(true)
    expect(gateHolds(gate, { mode: 'any', tests: [yes, { ...done, state: 'done' }] })).toBe(true)
    expect(gateHolds(gate, { mode: 'all', tests: [yes, { ...done, state: 'done' }] })).toBe(false)
    expect(gateHolds(gate, { mode: 'all', tests: [] })).toBe(true)
  })
})
