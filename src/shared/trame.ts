// The story seen from above: people, what they say, what they remember, and the
// errands in between, as one graph of nodes and arrows.
//
// This module builds that graph and nothing else: no drawing, no window, no
// undo. It is a pure function of the project, so the map can be tested without a
// browser, and the drawing can be changed without touching what it means.
//
// Two kinds of arrow, and the difference matters:
//   flow   the story goes on: this answer leads to that node;
//   effect this node writes something: a flag, an errand, a scene;
//   read   this node asks about something that another node wrote.
// A dashed arrow that comes back to a node it left is a loop, and it is right
// there for anybody to see.

import {
  here,
  nameOf,
  UNCHAINED_COLOUR,
  flattenSteps,
  type Character,
  type Condition,
  type Conversation,
  type Test,
  type FlagValue,
  type Project
} from './doc'
import { t } from './i18n'
import { gateHolds, type Gate } from './game'

export type StoryKind = 'talk' | 'node' | 'flag' | 'quest' | 'scene' | 'prop'

/**
 * The name of each kind of card, on the chips that filter the map. Data, not a
 * literal in the window: the translation test has to know these words too.
 */
export const STORY_KIND_LABEL: Record<StoryKind, string> = {
  talk: 'People',
  node: 'What is said',
  flag: 'Flags',
  quest: 'Errands',
  scene: 'Cutscenes',
  prop: 'Props'
}

/** Where the editor has to go to open this piece of the story. */
export interface StoryPlace {
  characterId?: string
  conversationId?: string
  nodeId?: string
  flagId?: string
  questId?: string
  sceneId?: string
}

export interface StoryNode {
  /** Unique on the map: two conversations both have a node called `n1`. */
  id: string
  kind: StoryKind
  title: string
  detail: string
  chainId: string | null
  place: StoryPlace
  /** True when this node writes something: a flag, an item, an errand, a scene. */
  changes: boolean
  /** The words a person reads first, for the panel on the right. */
  words: string[]
  /** A gate of its own: a prop that is only there when something is true. */
  when?: Condition
}

export interface StoryEdge {
  from: string
  to: string
  kind: 'flow' | 'effect' | 'read'
  label: string
  /** The gate that opens this arrow, when it has one. */
  when?: Condition
  choiceId?: string
}

export interface StoryGraph {
  nodes: StoryNode[]
  edges: StoryEdge[]
}

export const TALK = 'c:'
export const NODE = 'n:'
export const FLAG = 'f:'
export const QUEST = 'q:'
export const SCENE = 's:'
/** A gate that asks about a thing in the bag. */
export const ITEM = 'i:'

function nodeId(conversationId: string, id: string): string {
  return `${NODE}${conversationId}:${id}`
}

/**
 * What a test looks at: a flag, an errand or a thing in the bag, each with its own
 * card. A card the map does not draw is simply not drawn: the arrow is filtered
 * out by the window, which is better than an arrow to nowhere.
 */
function testTarget(test: Test): string {
  if (test.kind === 'quest') return `${QUEST}${test.questId}`
  if (test.kind === 'item') return `${ITEM}${test.itemId}`
  return `${FLAG}${test.flagId}`
}

/** The name a person goes by: the one they were given, their sheet, or their kind. */
export function personName(project: Project, who: Character): string {
  return nameOf(project, who)
}

/** The colour of a chain, or the grey of a piece that stands alone. */
export function chainColour(project: Project, chainId: string | null): string {
  if (!chainId) return UNCHAINED_COLOUR
  return project.chains.find((one) => one.id === chainId)?.colour ?? UNCHAINED_COLOUR
}

export function chainName(project: Project, chainId: string | null): string {
  if (!chainId) return t('On its own')
  return project.chains.find((one) => one.id === chainId)?.name ?? t('On its own')
}

/** How a choice's effects read on an arrow. */
function effectLabel(kind: string, value: string): string {
  return `${kind} ${value}`.trim()
}

function flagValueText(value: FlagValue): string {
  if (value === true) return t('yes')
  if (value === false) return t('no')
  return String(value)
}

/**
 * The whole story of a world as nodes and arrows. The order is fixed: people,
 * then what they say, then what they remember, then the errands, then the
 * scenes, so the same project always gives the same map.
 */
export function buildStoryGraph(project: Project): StoryGraph {
  const nodes: StoryNode[] = []
  const edges: StoryEdge[] = []
  const seen = new Set<string>()
  const talkers = new Set<string>()

  const add = (node: StoryNode): void => {
    if (seen.has(node.id)) return
    seen.add(node.id)
    nodes.push(node)
  }

  // Who speaks, who hands out an errand, who holds something, and who is only
  // there when a gate opens: a card for each one that does anything at all.
  const speakers = here(project).characters.filter(
    (who) =>
      who.conversationId ||
      project.quests.some((quest) => quest.giverId === who.id) ||
      who.gives !== null ||
      who.visibleIf.tests.length > 0
  )
  for (const who of speakers) {
    const talk = who.conversationId
      ? project.conversations.find((one) => one.id === who.conversationId)
      : null
    const speaks = who.conversationId !== null || project.quests.some((q) => q.giverId === who.id)
    talkers.add(who.id)
    const gift = who.gives
      ? project.items.find((one) => one.id === who.gives?.itemId) ??
        project.coins.currencies.find((one) => one.id === who.gives?.currencyId)
      : null
    add({
      id: `${TALK}${who.id}`,
      kind: speaks || talk ? 'talk' : 'prop',
      title: personName(project, who),
      detail: talk
        ? t('{n} nodes', { n: talk.nodes.length })
        : speaks
          ? t('Talks without a conversation')
          : gift
            ? t('Holds {name}', { name: gift.name })
            : t('A prop of the scene'),
      chainId: talk?.chainId ?? null,
      place: { characterId: who.id, conversationId: talk?.id },
      changes: who.gives !== null,
      words: who.lines.slice(0, 2),
      when: who.visibleIf.tests.length ? who.visibleIf : undefined
    })
    // A gate of its own reads what it asks about, the same way a choice does.
    for (const test of who.visibleIf.tests) {
      edges.push({
        from: `${TALK}${who.id}`,
        to: testTarget(test),
        kind: 'read',
        label: ''
      })
    }
  }

  // The nodes of every conversation, and their arrows.
  for (const talk of project.conversations) {
    const owner = here(project).characters.find((one) => one.id === talk.ownerId)
    if (!owner) continue
    talk.nodes.forEach((node, index) => {
      const said = node.lines.filter((line) => line.trim())
      const id = nodeId(talk.id, node.id)
      add({
        id,
        kind: 'node',
        title: said[0] ?? node.choices[0]?.text ?? t('A link'),
        detail:
          node.choices.length > 0
            ? t('{n} answers', { n: node.choices.length })
            : t('Says what it has to say'),
        chainId: talk.chainId,
        place: { characterId: owner.id, conversationId: talk.id, nodeId: node.id },
        changes: node.choices.some((choice) => choice.effects.length > 0),
        words: said
      })
      if (index === 0) {
        edges.push({ from: `${TALK}${owner.id}`, to: id, kind: 'flow', label: '' })
      }
      if (node.next) {
        edges.push({
          from: id,
          to: nodeId(talk.id, node.next),
          kind: 'flow',
          label: ''
        })
      }
      for (const choice of node.choices) {
        if (choice.to) {
          edges.push({
            from: id,
            to: nodeId(talk.id, choice.to),
            kind: 'flow',
            label: choice.text,
            when: choice.when,
            choiceId: choice.id
          })
        }
        // What the gate asks about: the arrow that makes the consequence visible.
        // No words on it: a dashed amber arrow already says "this asks", and a
        // flag named on every arrow turns the picture into a paragraph.
        for (const test of choice.when.tests) {
          edges.push({
            from: id,
            to: testTarget(test),
            kind: 'read',
            label: ''
          })
        }
        for (const effect of choice.effects) {
          if (effect.kind === 'flag') {
            edges.push({
              from: id,
              to: `${FLAG}${effect.flagId}`,
              kind: 'effect',
              label: effectLabel(
                effect.op === 'add' ? '+' : effect.op === 'unset' ? t('clears') : '=',
                effect.op === 'unset' ? '' : flagValueText(effect.value)
              )
            })
          } else if (effect.kind === 'quest') {
            edges.push({
              from: id,
              to: `${QUEST}${effect.questId}`,
              kind: 'effect',
              label: questStepName(effect.step)
            })
          } else if (effect.kind === 'scene') {
            edges.push({ from: id, to: `${SCENE}${effect.sceneId}`, kind: 'effect', label: '' })
          }
        }
      }
    })
  }

  // What the world remembers.
  for (const flag of project.flags) {
    add({
      id: `${FLAG}${flag.id}`,
      kind: 'flag',
      title: flag.name,
      detail:
        flag.kind === 'on'
          ? t('Yes or no, starts as {value}', { value: flagValueText(flag.start) })
          : flag.kind === 'number'
            ? t('A number, starts at {value}', { value: flagValueText(flag.start) })
            : t('A word, starts as "{value}"', { value: flagValueText(flag.start) }),
      chainId: flag.chainId,
      place: { flagId: flag.id },
      changes: false,
      words: []
    })
  }

  // The errands, and the person who starts them.
  for (const quest of project.quests) {
    const giver = here(project).characters.find((one) => one.id === quest.giverId)
    add({
      id: `${QUEST}${quest.id}`,
      kind: 'quest',
      title: quest.name,
      detail: giver ? t('Asked by {name}', { name: personName(project, giver) }) : t('An errand'),
      chainId: quest.chainId,
      place: { questId: quest.id },
      changes: true,
      words: quest.offer
    })
    if (giver && talkers.has(giver.id)) {
      edges.push({ from: `${TALK}${giver.id}`, to: `${QUEST}${quest.id}`, kind: 'flow', label: '' })
    }
    // An errand about a person is an arrow to that person: the map shows the
    // walk the player has to take, not only the words.
    if (quest.targetId && talkers.has(quest.targetId)) {
      edges.push({
        from: `${QUEST}${quest.id}`,
        to: `${TALK}${quest.targetId}`,
        kind: 'flow',
        label: t('about')
      })
    }
  }

  // The scenes a person can watch, and where they are started from.
  for (const scene of project.scenes) {
    if (scene.kind === 'battle') continue
    add({
      id: `${SCENE}${scene.id}`,
      kind: 'scene',
      title: scene.name,
      detail: t('{n} steps', { n: flattenSteps(scene.steps).length }),
      chainId: scene.chainId,
      place: { sceneId: scene.id },
      changes: false,
      words: flattenSteps(scene.steps)
        .filter((step) => step.kind === 'say')
        .flatMap((step) => (step.kind === 'say' ? step.lines : []))
        .slice(0, 2)
    })
  }

  // An arrow written twice is drawn once: two answers that say the same thing to
  // the same place are two arrows only when they are different answers.
  const unique: StoryEdge[] = []
  const seenEdges = new Set<string>()
  for (const edge of edges) {
    const key = edgeKey(edge)
    if (seenEdges.has(key)) continue
    seenEdges.add(key)
    unique.push(edge)
  }
  return { nodes, edges: unique }
}

export function questStepName(step: 'offer' | 'advance' | 'finish'): string {
  if (step === 'advance') return t('moves it on')
  if (step === 'finish') return t('closes it')
  return t('offers it')
}

export interface StoryReach {
  /** The nodes a player can get to, with the flags as they are assumed. */
  reached: Set<string>
  /** The arrows a gate closes: drawn faded, because they are not taken. */
  closed: Set<string>
  /** The roots the walk started from. */
  roots: string[]
}

/** An arrow as a key, so a closed one can be recognised in the drawing. */
export function edgeKey(edge: StoryEdge): string {
  return `${edge.from}>${edge.to}:${edge.kind}:${edge.choiceId ?? ''}`
}

/**
 * Which nodes a player can reach from the beginning, given a set of flags.
 *
 * This is not a simulation of every combination of state (two answers and five
 * flags are already thirty-two worlds, and nobody looks at them): it is one
 * walk, where an answer whose gate is closed is not taken. That is enough to
 * answer the question a person actually asks: "if I write this, who never sees
 * it?"
 */
export function walkStory(graph: StoryGraph, gate: Gate): StoryReach {
  const outgoing = new Map<string, StoryEdge[]>()
  for (const edge of graph.edges) {
    const list = outgoing.get(edge.from) ?? []
    list.push(edge)
    outgoing.set(edge.from, list)
  }
  const pointed = new Set(graph.edges.map((edge) => edge.to))
  // A scene is a root whether or not an arrow points at it: a portal starts one,
  // and so does the opening, and neither is drawn on this map.
  const roots = graph.nodes
    .filter(
      (node) =>
        node.kind === 'scene' ||
        // A prop stands in the field, not on the path: the player can walk to
        // it whichever arrow brought the story there, so it starts the walk.
        node.kind === 'prop' ||
        (!pointed.has(node.id) && (node.kind === 'talk' || node.kind === 'quest'))
    )
    .map((node) => node.id)
  // A world where nobody speaks still has scenes and flags: they are roots too,
  // so the map is never entirely dark.
  if (!roots.length) {
    roots.push(...graph.nodes.filter((node) => !pointed.has(node.id)).map((node) => node.id))
  }

  const byId = new Map(graph.nodes.map((node) => [node.id, node]))
  const reached = new Set<string>()
  const closed = new Set<string>()
  const queue = [...roots]
  while (queue.length) {
    const id = queue.shift() as string
    if (reached.has(id)) continue
    // A card with a gate of its own is only there when the gate opens: a rock
    // that hides a coin is not a rock until somebody finds it.
    const itself = byId.get(id)?.when
    if (itself && !gateHolds(gate, itself)) {
      closed.add(`node:${id}`)
      continue
    }
    reached.add(id)
    for (const edge of outgoing.get(id) ?? []) {
      if (edge.when && !gateHolds(gate, edge.when)) {
        closed.add(edgeKey(edge))
        continue
      }
      if (!reached.has(edge.to)) queue.push(edge.to)
    }
  }
  return { reached, closed, roots }
}

export interface Consequence {
  /** What this node writes: a flag, an errand, a scene. */
  writes: string[]
  /** The nodes that ask about it, and so are changed by it. */
  readers: string[]
}

/**
 * What changes because of this node. A flag it writes is read by the nodes whose
 * gates name it; an errand it moves is the errand itself and its giver. This is
 * the answer to "what does this choice touch?", without pretending to be a
 * simulation.
 */
export function consequences(graph: StoryGraph, id: string): Consequence {
  const writes = graph.edges
    .filter((edge) => edge.from === id && edge.kind === 'effect')
    .map((edge) => edge.to)
  const readers = new Set<string>()
  for (const edge of graph.edges) {
    if (edge.kind === 'read' && writes.includes(edge.to)) readers.add(edge.from)
    // A scene or an errand is its own consequence: it happens.
    if (edge.kind === 'effect' && writes.includes(edge.to) && edge.from === id) {
      readers.add(edge.to)
    }
  }
  // A node that asks about a flag it writes itself is not a mistake: it is how a
  // third answer appears next time, and the panel is the place to say so.
  return { writes, readers: [...readers] }
}

/** The nodes with nothing happening in them, for the filter that hides them. */
export function storyStats(graph: StoryGraph): {
  talks: number
  nodes: number
  flags: number
  quests: number
  scenes: number
} {
  const count = (kind: StoryKind): number => graph.nodes.filter((node) => node.kind === kind).length
  return {
    talks: count('talk'),
    nodes: count('node'),
    flags: count('flag'),
    quests: count('quest'),
    scenes: count('scene')
  }
}

/** The conversations of a project, by id, for the panel that opens one. */
export function conversationOf(project: Project, id: string | null): Conversation | null {
  if (!id) return null
  return project.conversations.find((one) => one.id === id) ?? null
}
