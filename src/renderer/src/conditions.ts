// The editor of a gate, in one place.
//
// A gate is the same question wherever it is asked: a prop that is only there
// when a flag is set, an answer that is only offered when an errand is done, a
// door that waits for the key, a person who is only there after the bridge.
// Writing the editor twice would give two editors that drift, so this file is the
// only one, and it knows about the three things a gate can ask: a flag, an errand
// and a thing in the bag.

import {
  MAX_TESTS_PER_GATE,
  type Condition,
  type Flag,
  type FlagOp,
  type FlagValue,
  type Item,
  type Quest,
  type QuestState,
  type Test
} from '../../shared/doc'
import { t } from '../../shared/i18n'

/**
 * What a gate can name: the flags and the errands of the project, and the things
 * a bag can hold. The story advances by the first two — under names like
 * `trama.<x>` or `quest.<x>`, which are only flags with a readable name — so
 * there is nothing else for a gate to ask about.
 */
export interface GateWorld {
  flags: Flag[]
  quests: Quest[]
  /** The things a gate can ask about. A world with no things can still ask a flag. */
  items?: Item[]
}

export interface GateEditor {
  world: GateWorld
  /** Called with a whole new condition: the caller decides how to keep it. */
  onChange(next: Condition): void
}

function el<K extends keyof HTMLElementTagNameMap>(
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
  const node = el('button', className, label)
  node.type = 'button'
  return node
}

function selectOf(
  options: Array<{ value: string; label: string }>,
  value: string
): HTMLSelectElement {
  const select = el('select')
  for (const option of options) {
    const node = el('option', '', option.label)
    node.value = option.value
    select.append(node)
  }
  select.value = value
  return select
}

function numberInput(value: number, min: number, max: number): HTMLInputElement {
  const input = el('input')
  input.type = 'number'
  input.min = String(min)
  input.max = String(max)
  input.value = String(value)
  return input
}

/** The state of an errand, in the words a maker uses. */
export function questStateName(state: QuestState): string {
  if (state === 'active') return t('started')
  if (state === 'ready') return t('ready to be closed')
  if (state === 'done') return t('done')
  return t('not offered yet')
}

export const QUEST_STATES: QuestState[] = ['offered', 'active', 'ready', 'done']

/** The same state, for a list: a menu reads better with a capital letter. */
export function questStateLabel(state: QuestState): string {
  const words = questStateName(state)
  return words.charAt(0).toUpperCase() + words.slice(1)
}

/** One gate, as a copy: what is written never changes under the editor's feet. */
function copy(condition: Condition): Condition {
  return { mode: condition.mode, tests: condition.tests.map((test) => ({ ...test })) }
}

/** A test that asks the first thing there is: a flag if the world has one. */
export function firstTest(world: GateWorld): Test | null {
  const flag = world.flags[0]
  if (flag) {
    return {
      kind: 'flag',
      flagId: flag.id,
      op: 'is',
      value: flag.kind === 'on' ? true : flag.kind === 'number' ? 1 : ''
    }
  }
  const quest = world.quests[0]
  if (quest) return { kind: 'quest', questId: quest.id, state: 'active' }
  const item = world.items?.[0]
  if (item) return { kind: 'item', itemId: item.id, count: 1, op: 'atLeast' }
  return null
}

/** How one of the four questions reads, in the words a maker uses. */
export function opLabel(op: FlagOp): string {
  if (op === 'not') return t('is not')
  if (op === 'atLeast') return t('at least')
  if (op === 'atMost') return t('at most')
  return t('is')
}

/** The four comparisons, in the order a menu of them reads best. */
export const FLAG_OPS: FlagOp[] = ['is', 'not', 'atLeast', 'atMost']

/** Which row of the first menu a test belongs to. */
function testOption(test: Test): string {
  if (test.kind === 'quest') return `quest:${test.questId}`
  if (test.kind === 'item') return `item:${test.itemId}`
  return `flag:${test.flagId}`
}

/** What a test says, in one line: for a panel, a note, or a tooltip. */
export function testWords(test: Test, world: GateWorld): string {
  if (test.kind === 'quest') {
    const quest = world.quests.find((one) => one.id === test.questId)
    return t('{name} is {state}', {
      name: quest?.name ?? test.questId,
      state: questStateName(test.state)
    })
  }
  if (test.kind === 'item') {
    const item = world.items?.find((one) => one.id === test.itemId)
    return t('{name}: {how} {count}', {
      name: item?.name ?? test.itemId,
      how: opLabel(test.op),
      count: test.count
    })
  }
  const flag = world.flags.find((one) => one.id === test.flagId)
  const name = flag?.name ?? test.flagId
  const value =
    test.value === true ? t('yes') : test.value === false ? t('no') : String(test.value)
  if (test.op === 'not') return t('{name} is not {value}', { name, value })
  if (test.op === 'atLeast') return t('{name} is at least {value}', { name, value })
  if (test.op === 'atMost') return t('{name} is at most {value}', { name, value })
  return t('{name} is {value}', { name, value })
}

/** The whole gate in a sentence, for the panel of the map. */
export function conditionWords(condition: Condition, world: GateWorld): string {
  if (!condition.tests.length) return ''
  const parts = condition.tests.map((test) => testWords(test, world))
  return parts.join(condition.mode === 'any' ? ` ${t('or')} ` : ` ${t('and')} `)
}

/**
 * One value, typed as the flag it belongs to: yes or no, a number, a word. The
 * effect rows of a conversation use this too, because a value is a value.
 */
export function valueControl(
  flag: Flag | undefined,
  value: FlagValue,
  onChange: (next: FlagValue) => void
): HTMLElement {
  if (flag?.kind === 'number') {
    const input = numberInput(typeof value === 'number' ? value : 0, -999, 999)
    input.addEventListener('change', () => onChange(Math.round(Number(input.value) || 0)))
    return input
  }
  if (flag?.kind === 'text') {
    const input = el('input')
    input.type = 'text'
    input.spellcheck = false
    input.value = typeof value === 'string' ? value : ''
    input.addEventListener('change', () => onChange(input.value.trim().slice(0, 40)))
    return input
  }
  const select = selectOf(
    [
      { value: 'yes', label: t('Yes') },
      { value: 'no', label: t('No') }
    ],
    value === true || value === 'yes' ? 'yes' : 'no'
  )
  select.addEventListener('change', () => onChange(select.value === 'yes'))
  return select
}

/** The editor of one gate: up to three tests, all or any of them. */
export function gateEditor(condition: Condition, editor: GateEditor): HTMLElement {
  const box = el('div', 'gate')
  const { world } = editor
  const canAsk =
    world.flags.length > 0 || world.quests.length > 0 || (world.items?.length ?? 0) > 0
  if (!canAsk) {
    box.append(
      el(
        'p',
        'muted small-text',
        t('Nothing to ask yet: a flag or an errand is made in the Rules window.')
      )
    )
    return box
  }

  const change = (mutate: (next: Condition) => void): void => {
    const next = copy(condition)
    mutate(next)
    editor.onChange(next)
  }

  condition.tests.forEach((test, index) => {
    box.append(testRow(test, index, world, change))
  })

  if (condition.tests.length < MAX_TESTS_PER_GATE) {
    const more = button('ghost small', t('One more condition'))
    more.dataset.act = 'add-test'
    more.addEventListener('click', () => {
      const fresh = firstTest(world)
      if (!fresh) return
      change((next) => next.tests.push(fresh))
    })
    box.append(more)
  }

  if (condition.tests.length > 1) {
    const mode = selectOf(
      [
        { value: 'all', label: t('All of them') },
        { value: 'any', label: t('Any of them') }
      ],
      condition.mode
    )
    mode.dataset.field = 'All or any'
    mode.addEventListener('change', () =>
      change((next) => {
        next.mode = mode.value === 'any' ? 'any' : 'all'
      })
    )
    const label = el('label', 'field')
    label.append(el('span', '', t('All or any')), mode)
    box.append(label)
  }
  return box
}

function testRow(
  test: Test,
  index: number,
  world: GateWorld,
  change: (mutate: (next: Condition) => void) => void
): HTMLElement {
  const row = el('div', 'talk-test')
  const options: Array<{ value: string; label: string }> = [
    ...world.flags.map((flag) => ({ value: `flag:${flag.id}`, label: flag.name })),
    ...world.quests.map((quest) => ({ value: `quest:${quest.id}`, label: `⚑ ${quest.name}` })),
    ...(world.items ?? []).map((item) => ({
      value: `item:${item.id}`,
      label: `▣ ${item.name}`
    }))
  ]
  const what = selectOf(options, testOption(test))
  what.dataset.field = 'The flag'
  what.addEventListener('change', () =>
    change((next) => {
      const [kind, id] = what.value.split(':')
      if (kind === 'quest') {
        next.tests[index] = { kind: 'quest', questId: id, state: 'active' }
        return
      }
      if (kind === 'item') {
        next.tests[index] = { kind: 'item', itemId: id, count: 1, op: 'atLeast' }
        return
      }
      const flag = world.flags.find((one) => one.id === id)
      next.tests[index] = {
        kind: 'flag',
        flagId: id,
        op: 'is',
        value: flag?.kind === 'on' ? true : flag?.kind === 'number' ? 1 : ''
      }
    })
  )
  row.append(what)

  if (test.kind === 'quest') {
    const state = selectOf(
      QUEST_STATES.map((state) => ({ value: state, label: questStateLabel(state) })),
      test.state
    )
    state.dataset.field = 'The state'
    state.addEventListener('change', () =>
      change((next) => {
        const one = next.tests[index]
        if (one.kind === 'quest') one.state = state.value as QuestState
      })
    )
    row.append(state)
  } else if (test.kind === 'item') {
    // A count is asked the way a number is asked, with the four comparisons of a
    // flag: the same words everywhere in the window.
    const op = selectOf(
      FLAG_OPS.map((one) => ({ value: one, label: opLabel(one) })),
      test.op
    )
    op.dataset.field = 'How it compares'
    op.addEventListener('change', () =>
      change((next) => {
        const one = next.tests[index]
        if (one.kind === 'item') one.op = op.value as FlagOp
      })
    )
    const numeric = numberInput(test.count, 0, 999)
    numeric.dataset.field = 'How many'
    numeric.addEventListener('change', () =>
      change((next) => {
        const one = next.tests[index]
        if (one.kind === 'item') one.count = Math.max(0, Math.round(Number(numeric.value) || 0))
      })
    )
    row.append(op, numeric)
  } else {
    const flag = world.flags.find((one) => one.id === test.flagId)
    const numeric = flag?.kind === 'number'
    const op = selectOf(
      (numeric ? FLAG_OPS : FLAG_OPS.slice(0, 2)).map((one) => ({
        value: one,
        label: opLabel(one)
      })),
      test.op
    )
    op.dataset.field = 'How it compares'
    op.addEventListener('change', () =>
      change((next) => {
        const one = next.tests[index]
        if (one.kind === 'flag') one.op = op.value as FlagOp
      })
    )
    const value = valueControl(flag, test.value, (chosen) =>
      change((next) => {
        const one = next.tests[index]
        if (one.kind === 'flag') one.value = chosen
      })
    )
    value.dataset.field = 'The value'
    row.append(op, value)
  }

  const cut = button('tiny danger', '×')
  cut.title = t('Remove this condition')
  cut.addEventListener('click', () =>
    change((next) => {
      next.tests = next.tests.filter((_, at) => at !== index)
    })
  )
  row.append(cut)
  return row
}
