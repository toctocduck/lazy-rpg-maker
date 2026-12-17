// What a person says, written as nodes: what is said, and what can be answered.
//
// The window is a list of nodes and the editor of one node at a time, because a
// tree drawn on paper is still a list of nodes with arrows between them, and a
// list is what a person can read without a manual. Every answer says where it
// goes, what it changes and when it is offered, in that order.

import {
  here,
  CHARACTERS,
  MAX_CHOICES,
  MAX_EFFECTS,
  MAX_NODE_LINES,
  MAX_NODES,
  type Character,
  type Choice,
  type Conversation,
  type DialogueNode,
  type Effect,
  type Flag,
  type Project
} from '../../shared/doc'
import { englishOf, t } from '../../shared/i18n'
import { gateEditor, valueControl } from './conditions'

/** What the window cannot do by itself: the history, and the file on disk. */
export interface TalkHandlers {
  begin(): void
  commit(): void
}

let shown: Project | null = null
let handlers: TalkHandlers | null = null
let ownerId: string | null = null
/** The node being edited. It survives a rebuild, so a form does not jump. */
let openNode: string | null = null

// --------------------------------- helpers -----------------------------------

function el(id: string): HTMLElement {
  const found = document.getElementById(id)
  if (!found) throw new Error(`missing element ${id}`)
  return found
}

function make<K extends keyof HTMLElementTagNameMap>(
  tag: K,
  className = '',
  text = ''
): HTMLElementTagNameMap[K] {
  const node = document.createElement(tag)
  if (className) node.className = className
  if (text) node.textContent = text
  return node
}

function button(className: string, label: string): HTMLButtonElement {
  const node = make('button', className, label)
  node.type = 'button'
  return node
}

/** A labelled field, named in English on the control whatever language is on. */
function field(text: string, control: HTMLElement): HTMLLabelElement {
  const label = make('label', 'field')
  control.dataset.field = englishOf(text)
  label.append(make('span', '', t(text)), control)
  return label
}

function selectOf(
  options: Array<{ value: string; label: string }>,
  value: string
): HTMLSelectElement {
  const select = make('select')
  for (const option of options) {
    const node = make('option', '', option.label)
    node.value = option.value
    select.append(node)
  }
  select.value = value
  return select
}

function textInput(value: string, placeholder = ''): HTMLInputElement {
  const input = make('input')
  input.type = 'text'
  input.value = value
  input.spellcheck = false
  if (placeholder) input.placeholder = placeholder
  return input
}

function numberInput(value: number, min: number, max: number): HTMLInputElement {
  const input = make('input')
  input.type = 'number'
  input.min = String(min)
  input.max = String(max)
  input.value = String(value)
  return input
}

/** Runs a change: a step of history, the file, and the window again. */
function change(mutate: () => void): void {
  handlers?.begin()
  mutate()
  handlers?.commit()
  draw()
}

function current(): Project | null {
  return shown
}

function owner(): Character | null {
  const project = current()
  if (!project || !ownerId) return null
  return here(project).characters.find((one) => one.id === ownerId) ?? null
}

function talkOf(project: Project, who: Character): Conversation | null {
  if (!who.conversationId) return null
  return project.conversations.find((one) => one.id === who.conversationId) ?? null
}

function nodeName(project: Project | null): string {
  const who = owner()
  if (!who) return t('Nobody')
  const sheet = who.sheetId ? project?.assets.find((one) => one.id === who.sheetId) : null
  if (sheet) return sheet.name
  return t(CHARACTERS[who.kind].name)
}

/** One line that says what a node is, so the list can be read at a glance. */
function nodeSummary(node: DialogueNode, index: number): string {
  const said = node.lines[0]?.trim()
  const asked = node.choices[0]?.text.trim()
  const label = said || asked
  if (!label) return `${index + 1}. ${t('A link')}`
  return `${index + 1}. ${label.length > 34 ? label.slice(0, 33) + '…' : label}`
}

// --------------------------------- the window ---------------------------------

export function openTalk(project: Project, who: string, next: TalkHandlers): void {
  shown = project
  handlers = next
  ownerId = who
  const person = here(project).characters.find((one) => one.id === who)
  const talk = person ? talkOf(project, person) : null
  openNode = talk?.nodes[0]?.id ?? null
  draw()
}

/** Rebuilds the window after a change made somewhere else. */
export function buildTalk(project: Project, next: TalkHandlers): void {
  shown = project
  handlers = next
  draw()
}

function draw(): void {
  const project = current()
  const who = owner()
  const body = el('talk-body')
  body.replaceChildren()
  el('talk-title').textContent = t('What {name} says', { name: nodeName(project) })
  if (!project || !who) {
    body.append(make('p', 'muted', t('Nobody is selected. Close this window and pick a character.')))
    return
  }
  const talk = talkOf(project, who)
  if (!talk) {
    body.append(emptyState(who))
    return
  }
  if (!talk.nodes.some((node) => node.id === openNode)) openNode = talk.nodes[0]?.id ?? null
  const node = talk.nodes.find((one) => one.id === openNode) ?? null

  const side = make('div', 'talk-nodes')
  side.append(nodeList(talk))
  const editor = make('div', 'talk-node')
  if (node) editor.append(nodeEditor(talk, node))
  else editor.append(make('p', 'muted', t('This conversation has no nodes yet.')))
  body.append(side, editor)
}

function emptyState(who: Character): HTMLElement {
  const box = make('div', 'talk-empty')
  box.append(
    make(
      'p',
      'muted',
      t(
        'A list of lines is enough for most people. A conversation is for those who ask something and remember the answer.'
      )
    )
  )
  const start = button('primary', t('Write the conversation'))
  start.dataset.act = 'new-talk'
  start.addEventListener('click', () => startTalk(who, 'lines'))
  box.append(start)

  // Two shapes to start from: the one a person reads, and the one where the
  // player answers. They are structure, not story: every line is still written
  // by the maker.
  box.append(make('p', 'muted small-text', t('Or start from a shape:')))
  const shapes = make('div', 'row')
  const twoLines = button('ghost small', t('Two lines'))
  twoLines.dataset.act = 'talk-two-lines'
  twoLines.title = t('One node, two lines, no answers.')
  twoLines.addEventListener('click', () => startTalk(who, 'lines'))
  const question = button('ghost small', t('A question, two answers'))
  question.dataset.act = 'talk-question'
  question.title = t('One question, two answers, and a line under each answer.')
  question.addEventListener('click', () => startTalk(who, 'question'))
  shapes.append(twoLines, question)
  box.append(shapes)
  return box
}

/** Writes the first version of a conversation: plain lines, or a question. */
function startTalk(who: Character, shape: 'lines' | 'question'): void {
  change(() => {
    const project = current()
    if (!project) return
    const id = nextTalkId(project)
    who.conversationId = id
    const lines = who.lines.slice(0, MAX_NODE_LINES)
    const first: DialogueNode = {
      id: 'n1',
      lines: lines.length ? [...lines] : [''],
      choices: [],
      next: null
    }
    if (shape === 'question') {
      first.choices = [
        { id: 'c1', text: t('Yes.'), when: { mode: 'all', tests: [] }, effects: [], to: 'n2', once: false },
        { id: 'c2', text: t('No.'), when: { mode: 'all', tests: [] }, effects: [], to: 'n3', once: false }
      ]
    }
    const nodes: DialogueNode[] = [first]
    if (shape === 'question') {
      for (const [index, nodeId] of ['n2', 'n3'].entries()) {
        nodes.push({
          id: nodeId,
          lines: [index === 0 ? t('Good.') : t('As you like.')],
          choices: [],
          next: null
        })
      }
    }
    project.conversations.push({ id, ownerId: who.id, chainId: null, nodes })
    openNode = 'n1'
  })
}

function nextTalkId(project: Project): string {
  let number = project.conversations.length + 1
  while (project.conversations.some((one) => one.id === `t${number}`)) number += 1
  return `t${number}`
}

function nextNodeId(talk: Conversation): string {
  let number = talk.nodes.length + 1
  while (talk.nodes.some((one) => one.id === `n${number}`)) number += 1
  return `n${number}`
}

function nodeList(talk: Conversation): HTMLElement {
  const box = make('div', 'talk-list')
  talk.nodes.forEach((node, index) => {
    const row = button(`talk-row${node.id === openNode ? ' active' : ''}`, nodeSummary(node, index))
    row.addEventListener('click', () => {
      openNode = node.id
      draw()
    })
    box.append(row)
  })
  const add = button('ghost small', t('Another node'))
  add.disabled = talk.nodes.length >= MAX_NODES
  add.addEventListener('click', () => {
    change(() => {
      const id = nextNodeId(talk)
      talk.nodes.push({ id, lines: [''], choices: [], next: null })
      openNode = id
    })
  })
  box.append(add)
  return box
}

function nodeEditor(talk: Conversation, node: DialogueNode): HTMLElement {
  const box = make('div', 'talk-form')

  // What is said, two lines at most: a box that never covers the answers.
  box.append(make('h3', '', t('What is said')))
  const lines = make('div', 'talk-lines')
  node.lines.forEach((line, index) => {
    const row = make('div', 'talk-line')
    const input = textInput(line, t('One sentence.'))
    input.addEventListener('change', () =>
      change(() => {
        node.lines[index] = input.value.trim()
      })
    )
    const cut = button('tiny danger', '×')
    cut.title = t('Remove this line')
    cut.addEventListener('click', () =>
      change(() => {
        node.lines = node.lines.filter((_, at) => at !== index)
        if (!node.lines.length) node.lines = ['']
      })
    )
    row.append(input, cut)
    lines.append(row)
  })
  box.append(lines)
  if (node.lines.length < MAX_NODE_LINES) {
    const more = button('ghost small', t('One more line'))
    more.addEventListener('click', () =>
      change(() => {
        node.lines.push('')
      })
    )
    box.append(more)
  }

  // Where it goes when there is nothing to answer.
  const next = selectOf(
    [{ value: '', label: t('That is all') }, ...nodeOptions(talk, node.id)],
    node.next ?? ''
  )
  next.dataset.field = 'Then it goes to'
  next.addEventListener('change', () =>
    change(() => {
      node.next = next.value || null
    })
  )
  box.append(field(t('Then it goes to'), next))
  if (!node.choices.length && !node.next) {
    box.append(make('p', 'muted small-text', t('With no answers and no next node, the conversation ends here.')))
  }

  // The answers.
  box.append(make('h3', '', t('What can be answered')))
  const choices = make('div', 'talk-choices')
  node.choices.forEach((choice, index) => choices.append(choiceCard(talk, node, choice, index)))
  box.append(choices)
  if (node.choices.length < MAX_CHOICES) {
    const more = button('ghost small', t('One more answer'))
    more.dataset.act = 'add-choice'
    more.addEventListener('click', () =>
      change(() => {
        node.choices.push(newChoice(node))
      })
    )
    box.append(more)
  }
  if (!node.choices.length) {
    box.append(
      make(
        'p',
        'muted small-text',
        t('An answer is a fork: the player picks it and the story changes. Three at most: the box holds no more.')
      )
    )
  }

  const cut = button('danger small', t('Delete this node'))
  cut.disabled = talk.nodes.length <= 1
  cut.addEventListener('click', () =>
    change(() => {
      talk.nodes = talk.nodes.filter((one) => one.id !== node.id)
      // Every arrow that pointed at it now points nowhere, which is a way out.
      for (const other of talk.nodes) {
        if (other.next === node.id) other.next = null
        for (const one of other.choices) if (one.to === node.id) one.to = null
      }
      openNode = talk.nodes[0]?.id ?? null
    })
  )
  const foot = make('div', 'talk-foot')
  foot.append(cut)
  box.append(foot)
  return box
}

function newChoice(node: DialogueNode): Choice {
  let number = node.choices.length + 1
  while (node.choices.some((one) => one.id === `c${number}`)) number += 1
  return {
    id: `c${number}`,
    text: '',
    when: { mode: 'all', tests: [] },
    effects: [],
    to: null,
    once: false
  }
}

/**
 * The nodes this arrow can point at, numbered as they are in the list on the
 * left. An answer may come back to its own node, which is how a hub works; a
 * `next` may not, because a node that goes on to itself says nothing for ever.
 */
function nodeOptions(
  talk: Conversation,
  self: string | null
): Array<{ value: string; label: string }> {
  const all = talk.nodes.map((node, index) => ({ value: node.id, label: nodeSummary(node, index) }))
  return self ? all.filter((option) => option.value !== self) : all
}

function choiceCard(
  talk: Conversation,
  node: DialogueNode,
  choice: Choice,
  index: number
): HTMLElement {
  const card = make('div', 'talk-choice')
  const head = make('div', 'talk-choice-head')
  head.append(make('span', 'talk-badge', String(index + 1)))
  const text = textInput(choice.text, t('What the player answers'))
  text.dataset.field = 'The answer'
  text.addEventListener('change', () =>
    change(() => {
      choice.text = text.value.trim()
    })
  )
  const cut = button('tiny danger', '×')
  cut.title = t('Remove this answer')
  cut.addEventListener('click', () =>
    change(() => {
      node.choices = node.choices.filter((one) => one !== choice)
    })
  )
  head.append(text, cut)
  card.append(head)

  const goes = selectOf(
    [{ value: '', label: t('The conversation ends') }, ...nodeOptions(talk, null)],
    choice.to ?? ''
  )
  goes.addEventListener('change', () =>
    change(() => {
      choice.to = goes.value || null
    })
  )
  const once = make('input')
  once.type = 'checkbox'
  once.checked = choice.once
  once.dataset.field = 'Only once'
  once.addEventListener('change', () =>
    change(() => {
      choice.once = once.checked
    })
  )
  const onceField = make('label', 'check')
  onceField.append(once, make('span', '', t('Only once')))
  const row = make('div', 'pair')
  const goesField = field(t('Goes to'), goes)
  // The label says where the answer goes; the note under it is about the jump.
  goes.dataset.field = 'The answer goes to'
  row.append(goesField, onceField)
  card.append(row)

  // When it is offered.
  card.append(make('h4', '', t('Offered when')))
  const project = current()
  if (project) {
    card.append(
      gateEditor(choice.when, {
        world: { flags: project.flags, quests: project.quests },
        onChange: (next) =>
          change(() => {
            choice.when = next
          })
      })
    )
  }
  card.append(make('p', 'muted small-text', t('Nothing to check means always offered.')))

  // What it changes.
  card.append(make('h4', '', t('What it changes')))
  card.append(effectEditor(choice.effects))
  return card
}

function flagOf(project: Project, id: string): Flag | undefined {
  return project.flags.find((one) => one.id === id)
}


const EFFECT_KINDS = ['flag', 'give', 'take', 'quest', 'scene', 'money'] as const

function effectName(kind: Effect['kind']): string {
  switch (kind) {
    case 'flag':
      return t('Sets a flag')
    case 'give':
      return t('Gives an item')
    case 'take':
      return t('Takes an item')
    case 'quest':
      return t('Moves a quest')
    case 'scene':
      return t('Plays a scene')
    default:
      return t('Adds money')
  }
}

function effectEditor(effects: Effect[]): HTMLElement {
  const project = current()
  const box = make('div', 'talk-effects')
  if (!project) return box
  effects.forEach((effect, index) => box.append(effectRow(project, effects, effect, index)))
  if (effects.length < MAX_EFFECTS) {
    const kinds = availableKinds(project)
    if (kinds.length) {
      const more = button('ghost small', t('One more effect'))
      more.dataset.act = 'add-effect'
      more.addEventListener('click', () =>
        change(() => {
          effects.push(defaultEffect(project, kinds[0]))
        })
      )
      box.append(more)
    } else {
      box.append(
        make('p', 'muted small-text', t('Nothing to change yet: make a flag, an item or a quest first.'))
      )
    }
  }
  if (!effects.length) {
    box.append(make('p', 'muted small-text', t('An answer can also change nothing at all.')))
  }
  return box
}

function availableKinds(project: Project): Array<Effect['kind']> {
  return EFFECT_KINDS.filter((kind) => {
    if (kind === 'flag') return project.flags.length > 0
    if (kind === 'give' || kind === 'take') return project.items.length > 0
    if (kind === 'quest') return project.quests.length > 0
    if (kind === 'scene') return project.scenes.length > 0
    return project.coins.enabled && project.coins.currencies.length > 0
  })
}

function defaultEffect(project: Project, kind: Effect['kind']): Effect {
  switch (kind) {
    case 'flag': {
      const flag = project.flags[0]
      return {
        kind: 'flag',
        flagId: flag.id,
        op: 'set',
        value: flag.kind === 'on' ? true : flag.kind === 'number' ? 1 : ''
      }
    }
    case 'give':
      return { kind: 'give', itemId: project.items[0].id, count: 1 }
    case 'take':
      return { kind: 'take', itemId: project.items[0].id, count: 1 }
    case 'quest':
      return { kind: 'quest', questId: project.quests[0].id, step: 'offer' }
    case 'scene':
      return { kind: 'scene', sceneId: project.scenes[0].id }
    default:
      return { kind: 'money', currencyId: project.coins.currencies[0].id, delta: 10 }
  }
}

function effectRow(
  project: Project,
  effects: Effect[],
  effect: Effect,
  index: number
): HTMLElement {
  const row = make('div', 'talk-effect')
  const kind = selectOf(
    availableKinds(project).map((one) => ({ value: one, label: effectName(one) })),
    effect.kind
  )
  kind.dataset.field = 'What changes'
  kind.addEventListener('change', () =>
    change(() => {
      effects[index] = defaultEffect(project, kind.value as Effect['kind'])
    })
  )
  const cut = button('tiny danger', '×')
  cut.title = t('Remove this effect')
  cut.addEventListener('click', () =>
    change(() => {
      effects.splice(index, 1)
    })
  )
  row.append(kind)

  switch (effect.kind) {
    case 'flag': {
      const flag = selectOf(
        project.flags.map((one) => ({ value: one.id, label: one.name })),
        effect.flagId
      )
      flag.dataset.field = 'The flag'
      flag.addEventListener('change', () =>
        change(() => {
          effect.flagId = flag.value
          effect.value = flagOf(project, flag.value)?.kind === 'on' ? true : ''
        })
      )
      const op = selectOf(
        [
          { value: 'set', label: t('becomes') },
          { value: 'add', label: t('adds') },
          { value: 'unset', label: t('is cleared') }
        ],
        effect.op
      )
      op.dataset.field = 'How it changes'
      op.addEventListener('change', () =>
        change(() => {
          effect.op = op.value === 'add' ? 'add' : op.value === 'unset' ? 'unset' : 'set'
        })
      )
      row.append(flag, op)
      if (effect.op !== 'unset') {
        const value = valueControl(flagOf(project, effect.flagId), effect.value, (next) =>
          change(() => {
            effect.value = next
          })
        )
        value.dataset.field = 'The value'
        row.append(value)
      }
      break
    }
    case 'give':
    case 'take': {
      const item = selectOf(
        project.items.map((one) => ({ value: one.id, label: one.name })),
        effect.itemId
      )
      item.dataset.field = 'The item'
      item.addEventListener('change', () =>
        change(() => {
          effect.itemId = item.value
        })
      )
      const count = numberInput(effect.count, 1, 999)
      count.dataset.field = 'How many'
      count.addEventListener('change', () =>
        change(() => {
          effect.count = Math.min(999, Math.max(1, Math.round(Number(count.value) || 1)))
        })
      )
      row.append(item, count)
      break
    }
    case 'quest': {
      const quest = selectOf(
        project.quests.map((one) => ({ value: one.id, label: one.name })),
        effect.questId
      )
      quest.dataset.field = 'The quest'
      quest.addEventListener('change', () =>
        change(() => {
          effect.questId = quest.value
        })
      )
      const step = selectOf(
        [
          { value: 'offer', label: t('starts it') },
          { value: 'advance', label: t('moves it on') },
          { value: 'finish', label: t('closes it') }
        ],
        effect.step
      )
      step.dataset.field = 'The step'
      step.addEventListener('change', () =>
        change(() => {
          effect.step =
            step.value === 'advance' ? 'advance' : step.value === 'finish' ? 'finish' : 'offer'
        })
      )
      row.append(quest, step)
      break
    }
    case 'scene': {
      const scene = selectOf(
        project.scenes.map((one) => ({ value: one.id, label: one.name })),
        effect.sceneId
      )
      scene.dataset.field = 'The cutscene'
      scene.addEventListener('change', () =>
        change(() => {
          effect.sceneId = scene.value
        })
      )
      row.append(scene)
      break
    }
    default: {
      const coin = selectOf(
        project.coins.currencies.map((one) => ({ value: one.id, label: one.name })),
        effect.currencyId
      )
      coin.dataset.field = 'The coin'
      coin.addEventListener('change', () =>
        change(() => {
          effect.currencyId = coin.value
        })
      )
      const delta = numberInput(effect.delta, -9999, 9999)
      delta.dataset.field = 'How much'
      delta.addEventListener('change', () =>
        change(() => {
          effect.delta = Math.round(Number(delta.value) || 0)
        })
      )
      row.append(coin, delta)
      break
    }
  }
  row.append(cut)
  return row
}
