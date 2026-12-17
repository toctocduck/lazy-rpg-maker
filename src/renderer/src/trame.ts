// The map of the story: every person, every answer, every thing the world
// remembers, drawn as cards and arrows.
//
// The window is three things: a bar of filters, a picture, and a panel that says
// what the card in hand is and what depends on it. It reads the project and it
// writes only two things by itself: the chains, and which chain a card belongs
// to. Everything else is opened where it is written, with one button.

import {
  CHAIN_COLOURS,
  nameOf,
  chapterFacts,
  chapterLine as sentenceOf,
  chapterNumber,
  endsOn,
  nextChapterId,
  CHAIN_COLOUR_NAMES,
  MAX_CHAINS,
  MAX_CHAIN_NAME,
  type Chain,
  type FlagValue,
  type Project,
  type Quest,
  type QuestState
} from '../../shared/doc'
import {
  QUEST,
  STORY_KIND_LABEL,
  buildStoryGraph,
  chainColour,
  consequences,
  edgeKey,
  walkStory,
  type StoryGraph,
  type StoryKind,
  type StoryNode,
  type StoryPlace
} from '../../shared/trame'
import { parseChapterLine } from '../../shared/chapter'
import { layoutGraph } from '../../shared/graph'
import { t } from '../../shared/i18n'
import { QUEST_STATES, conditionWords, questStateLabel } from './conditions'
import { issueText } from './dialogs'

/** What the window cannot do alone: the history, the file, and the other windows. */
export interface TrameHandlers {
  begin(): void
  commit(): void
  /** Opens the place in the editor where it is written. */
  open(place: StoryPlace): void
}

const CARD_WIDTH = 182
const CARD_HEIGHT = 48
const GAP_X = 84
const GAP_Y = 26

let project: Project | null = null
let handlers: TrameHandlers | null = null
let graph: StoryGraph = { nodes: [], edges: [] }
let selected: string | null = null
let zoom = 1
/** Set when the picture has to be brought into view on the next draw. */
let pendingFit = false
/** The chains that are shown, the kinds that are shown, and what is hidden. */
let chainsOn = new Set<string>()
/** Every thread the map already knew: a name that is not here is a new one. */
let knownChains = new Set<string>()
let kindsOn = new Set<StoryKind>(['talk', 'node', 'flag', 'quest', 'scene', 'prop'])
let onlyChanges = false
/** What the field of the bar is looking for in the words of the world. */
let findText = ''

/** The chapter being written, kept across the rebuilds of the panel. */
let chapterLine = ''
let whatIf = false
const assumed: Record<string, FlagValue> = {}
const assumedQuests: Record<string, QuestState> = {}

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



function change(mutate: () => void): void {
  if (!project) return
  handlers?.begin()
  mutate()
  handlers?.commit()
  // The picture is built from the project, so it is built again after an edit: a
  // map drawn from the copy it was opened on would show the world as it was. A
  // thread that has just been made starts switched on, or the card put in it
  // would vanish instead of taking its colour.
  graph = buildStoryGraph(project)
  const known = new Set(project.chains.map((chain) => chain.id))
  for (const id of known) if (!knownChains.has(id)) chainsOn.add(id)
  knownChains = known
  if (selected && !graph.nodes.some((node) => node.id === selected)) selected = null
  draw()
}

// ---------------------------------- the window --------------------------------

export function openTrame(next: Project, nextHandlers: TrameHandlers): void {
  project = next
  handlers = nextHandlers
  graph = buildStoryGraph(next)
  selected = null
  knownChains = new Set(next.chains.map((chain) => chain.id))
  chainsOn = new Set(knownChains)
  for (const flag of next.flags) assumed[flag.id] = flag.start
  for (const quest of next.quests) assumedQuests[quest.id] = 'offered'
  zoom = 1
  pendingFit = true
  draw()
}

/** Rebuilds the picture after a change made somewhere else. */
export function buildTrame(next: Project): void {
  project = next
  graph = buildStoryGraph(next)
  knownChains = new Set(next.chains.map((chain) => chain.id))
  if (selected && !graph.nodes.some((node) => node.id === selected)) selected = null
  draw()
}

function shown(): StoryNode[] {
  return graph.nodes.filter((node) => {
    if (!kindsOn.has(node.kind)) return false
    if (onlyChanges && !node.changes) return false
    if (node.chainId && !chainsOn.has(node.chainId)) return false
    return true
  })
}

/**
 * Every line of the world with a word in it, and where that line is written: a
 * person's own lines, and the nodes of the conversations. The hits are a list on
 * the right, and each one opens where it belongs.
 */
function findWords(text: string): Array<{ who: string; line: string; place: StoryPlace }> {
  if (!project) return []
  const wanted = text.trim().toLowerCase()
  if (wanted.length < 2) return []
  const short = (line: string): string => (line.length > 72 ? `${line.slice(0, 70)}…` : line)
  const hits: Array<{ who: string; line: string; place: StoryPlace }> = []
  for (const place of project.places) {
    for (const character of place.characters) {
      for (const line of character.lines) {
        if (!line.toLowerCase().includes(wanted)) continue
        hits.push({
          who: nameOf(project, character),
          line: short(line),
          place: { characterId: character.id }
        })
      }
    }
  }
  const owners = new Map(project.places.flatMap((one) => one.characters).map((one) => [one.id, one]))
  for (const talk of project.conversations) {
    const owner = owners.get(talk.ownerId) ?? null
    for (const node of talk.nodes) {
      for (const line of node.lines) {
        if (!line.toLowerCase().includes(wanted)) continue
        hits.push({
          who: owner ? nameOf(project, owner) : t('A conversation'),
          line: short(line),
          place: { conversationId: talk.id, characterId: talk.ownerId }
        })
      }
    }
  }
  return hits.slice(0, 40)
}

/** The list of the words found, in place of the card in hand. */
function drawFind(side: HTMLElement): void {
  const hits = findWords(findText)
  side.append(make('h3', '', t('A word in the words')))
  side.append(make('p', 'muted small-text', t('{found} lines hold “{word}”.', { found: hits.length, word: findText.trim() })))
  if (!hits.length) {
    side.append(make('p', 'muted', t('No line holds that word.')))
    return
  }
  const list = make('ul', 'trame-hits')
  for (const hit of hits) {
    const row = make('li')
    const open = button('trame-hit', hit.line)
    open.title = t('Go to the line')
    open.addEventListener('click', () => handlers?.open(hit.place))
    row.append(make('span', 'who', hit.who), open)
    list.append(row)
  }
  side.append(list)
}

function draw(): void {
  if (!project) return
  el('trame-title').textContent = t('Story map')
  drawBar()
  drawMap()
  drawSide()
}

/** A sample of an arrow, with its name beside it: the legend of the map. */
function spanOf(kind: 'flow' | 'effect' | 'read', text: string): HTMLElement {
  const span = make('span', `trame-key-${kind}`, text)
  span.dataset.kind = kind
  return span
}

function drawBar(): void {
  const bar = el('trame-chips')
  bar.replaceChildren()
  if (!project) return

  for (const chain of project.chains) {
    const chip = button(`trame-chip${chainsOn.has(chain.id) ? ' on' : ''}`, chain.name)
    chip.style.setProperty('--chain', chain.colour)
    chip.dataset.chain = chain.id
    chip.addEventListener('click', () => {
      if (chainsOn.has(chain.id)) chainsOn.delete(chain.id)
      else chainsOn.add(chain.id)
      draw()
    })
    bar.append(chip)
  }

  const find = make('input')
  find.type = 'search'
  find.className = 'trame-find'
  find.value = findText
  find.placeholder = t('Find a word in the words')
  find.dataset.field = 'Find a word'
  find.addEventListener('input', () => {
    findText = find.value
    // Only the panel changes: rebuilding the bar would take the cursor away.
    drawSide()
  })
  bar.append(find)

  const kinds = make('div', 'trame-kinds')
  for (const kind of Object.keys(STORY_KIND_LABEL) as StoryKind[]) {
    const chip = button(`trame-kind${kindsOn.has(kind) ? ' on' : ''}`, t(STORY_KIND_LABEL[kind]))
    chip.dataset.kind = kind
    chip.addEventListener('click', () => {
      if (kindsOn.has(kind)) kindsOn.delete(kind)
      else kindsOn.add(kind)
      draw()
    })
    kinds.append(chip)
  }
  bar.append(kinds)

  const only = make('input')
  only.type = 'checkbox'
  only.checked = onlyChanges
  only.dataset.field = 'Only what changes something'
  only.addEventListener('change', () => {
    onlyChanges = only.checked
    draw()
  })
  const onlyLabel = make('label', 'check')
  onlyLabel.append(only, make('span', '', t('Only what changes something')))
  bar.append(onlyLabel)

  const ifs = make('input')
  ifs.type = 'checkbox'
  ifs.checked = whatIf
  ifs.dataset.field = 'Show what a player could still reach'
  ifs.addEventListener('change', () => {
    whatIf = ifs.checked
    draw()
  })
  const ifsLabel = make('label', 'check')
  ifsLabel.append(ifs, make('span', '', t('Show what a player could still reach')))
  bar.append(ifsLabel)

  // The three kinds of arrow, said once instead of on every arrow.
  const key = make('div', 'trame-key')
  key.append(
    spanOf('flow', t('the story goes on')),
    spanOf('effect', t('it writes something')),
    spanOf('read', t('it asks about something'))
  )
  bar.append(key)

  const fit = button('ghost small', t('Fit the picture'))
  fit.title = t('Back to seeing everything')
  fit.addEventListener('click', () => {
    pendingFit = true
    drawMap()
  })
  bar.append(fit)
}

function drawMap(): void {
  if (!project) return
  const holder = el('trame-map')
  holder.replaceChildren()
  const nodes = shown()
  const onMap = new Set(nodes.map((node) => node.id))
  const edges = graph.edges.filter((edge) => onMap.has(edge.from) && onMap.has(edge.to))
  const layout = layoutGraph(
    nodes.map((node) => node.id),
    edges.map((edge) => ({ from: edge.from, to: edge.to }))
  )
  const reach = whatIf ? walkStory(graph, { flags: assumed, quests: assumedQuests }) : null

  const width = layout.cols * (CARD_WIDTH + GAP_X) + GAP_X
  const height = layout.rows * (CARD_HEIGHT + GAP_Y) + GAP_Y
  const ns = 'http://www.w3.org/2000/svg'
  const svg = document.createElementNS(ns, 'svg')
  svg.setAttribute('class', 'trame-svg')
  svg.setAttribute('viewBox', `0 0 ${width} ${height}`)
  svg.setAttribute('width', String(width))
  svg.setAttribute('height', String(height))

  // The picture is scaled by the size of the element, not by a transform: that
  // way the scrollbars of the window are the scrollbars of the map, and a drag
  // to move around is the gesture the browser already knows.
  const seed = document.createElementNS(ns, 'g')
  svg.append(seed)

  const place = (id: string): { x: number; y: number } => {
    const at = layout.at[id] ?? { col: 0, row: 0 }
    return { x: GAP_X + at.col * (CARD_WIDTH + GAP_X), y: GAP_Y + at.row * (CARD_HEIGHT + GAP_Y) }
  }

  // The arrows first, so the cards sit over them. Two arrows leaving the same
  // card would put their words on the same pixel, so the labels count up.
  const labelRows = new Map<string, number>()
  for (const edge of edges) {
    const from = place(edge.from)
    const to = place(edge.to)
    const x1 = from.x + CARD_WIDTH
    const y1 = from.y + CARD_HEIGHT / 2
    const x2 = to.x
    const y2 = to.y + CARD_HEIGHT / 2
    // A loop comes back to the same card: it leaves from the top and comes back
    // to the side, so it is visible as a loop and not as a smudge.
    const loop = edge.from === edge.to
    const mid = loop ? x1 + 26 : (x1 + x2) / 2
    const path = document.createElementNS(ns, 'path')
    const d = loop
      ? `M ${x1} ${from.y} C ${mid + 22} ${from.y - 46}, ${mid + 22} ${from.y + 46}, ${x1} ${from.y + CARD_HEIGHT}`
      : `M ${x1} ${y1} H ${mid} V ${y2} H ${x2}`
    path.setAttribute('d', d)
    path.setAttribute('fill', 'none')
    const closed = reach ? reach.closed.has(edgeKey(edge)) : false
    const faded = reach ? !reach.reached.has(edge.from) || !reach.reached.has(edge.to) : false
    path.setAttribute('class', `trame-edge ${edge.kind}${closed ? ' closed' : ''}${faded ? ' far' : ''}`)
    path.setAttribute('marker-end', 'url(#trame-arrow)')
    seed.append(path)
    if (edge.label) {
      const row = labelRows.get(edge.from) ?? 0
      labelRows.set(edge.from, row + 1)
      const label = document.createElementNS(ns, 'text')
      label.setAttribute('class', 'trame-edge-label')
      // Over the first straight stretch, just after the card the arrow leaves:
      // halfway along an elbow the words would sit in the middle of nowhere.
      label.setAttribute('x', String(x1 + 10 + row * 9))
      const top = y1 - 5 - row * 11
      label.setAttribute('y', String(Math.max(from.y + 8, top)))
      label.textContent = edge.label.length > 15 ? edge.label.slice(0, 14) + '…' : edge.label
      seed.append(label)
    }
  }

  const defs = document.createElementNS(ns, 'defs')
  defs.innerHTML = `<marker id="trame-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse"><path d="M 0 0 L 10 5 L 0 10 z" fill="currentColor"/></marker>`
  svg.prepend(defs)

  for (const node of nodes) {
    const at = place(node.id)
    const group = document.createElementNS(ns, 'g')
    group.setAttribute('class', `trame-card ${node.kind}${node.id === selected ? ' chosen' : ''}${reach && !reach.reached.has(node.id) ? ' far' : ''}`)
    group.setAttribute('transform', `translate(${at.x} ${at.y})`)
    group.setAttribute('tabindex', '0')
    group.setAttribute('role', 'button')
    group.dataset.id = node.id
    const colour = chainColour(project, node.chainId)

    const box = document.createElementNS(ns, 'rect')
    box.setAttribute('width', String(CARD_WIDTH))
    box.setAttribute('height', String(CARD_HEIGHT))
    box.setAttribute('rx', '7')
    box.setAttribute('stroke', colour)
    group.append(box)

    const band = document.createElementNS(ns, 'rect')
    band.setAttribute('width', '4')
    band.setAttribute('height', String(CARD_HEIGHT))
    band.setAttribute('rx', '2')
    band.setAttribute('fill', colour)
    group.append(band)

    const title = document.createElementNS(ns, 'text')
    title.setAttribute('x', '12')
    title.setAttribute('y', '19')
    title.setAttribute('class', 'trame-card-title')
    title.textContent =
      node.title.length > 26 ? node.title.slice(0, 25) + '…' : node.title || t('Untitled')
    group.append(title)

    const detail = document.createElementNS(ns, 'text')
    detail.setAttribute('x', '12')
    detail.setAttribute('y', '34')
    detail.setAttribute('class', 'trame-card-detail')
    detail.textContent = `${t(STORY_KIND_LABEL[node.kind])} · ${node.detail}`
    if (detail.textContent.length > 26) {
      detail.textContent = detail.textContent.slice(0, 25) + '…'
    }
    group.append(detail)

    const pick = (): void => {
      selected = node.id
      draw()
    }
    group.addEventListener('click', pick)
    group.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' || event.key === ' ') {
        event.preventDefault()
        pick()
      }
    })
    seed.append(group)
  }

  const size = (): void => {
    svg.setAttribute('width', String(Math.round(width * zoom)))
    svg.setAttribute('height', String(Math.round(height * zoom)))
  }
  size()

  // The wheel zooms, because a map of the story has no other use for a wheel.
  svg.addEventListener(
    'wheel',
    (event) => {
      event.preventDefault()
      zoom = Math.min(1.6, Math.max(0.35, zoom * (event.deltaY > 0 ? 0.9 : 1.1)))
      size()
    },
    { passive: false }
  )

  holder.append(svg)
  // Bring the picture into view: a story of forty cards would otherwise open on
  // its first corner and look empty.
  if (pendingFit) {
    pendingFit = false
    const box = holder.getBoundingClientRect()
    if (box.width > 40 && box.height > 40) {
      const scale = Math.min(1, (box.width - 24) / width, (box.height - 24) / height)
      zoom = Math.max(0.35, Math.round(scale * 100) / 100)
      size()
    }
  }
}

function drawSide(): void {
  const side = el('trame-side')
  side.replaceChildren()
  if (!project) return
  if (findText.trim().length >= 2) {
    drawFind(side)
    return
  }
  const node = graph.nodes.find((one) => one.id === selected) ?? null
  if (!node) {
    side.append(chapterPanel())
    // The pretend values belong to the map, not to the card in hand: they are
    // useful the moment the mode is on, with nothing selected.
    if (whatIf) side.append(whatIfPanel())
    return
  }

  side.append(make('h3', '', node.title || t('Untitled')))
  side.append(make('p', 'muted', `${t(STORY_KIND_LABEL[node.kind])} · ${node.detail}`))
  if (node.when && node.when.tests.length) {
    const world = project
    side.append(
      make(
        'p',
        'trame-when',
        t('Only when: {words}', {
          words: conditionWords(node.when, { flags: world.flags, quests: world.quests })
        })
      )
    )
  }
  if (node.words.length) {
    const list = make('ul', 'trame-words')
    for (const line of node.words) list.append(make('li', '', `“${line}”`))
    side.append(list)
  }

  const touched = consequences(graph, node.id)
  side.append(make('h4', '', t('What it changes')))
  if (!touched.writes.length && node.kind === 'quest') {
    side.append(
      make('p', 'muted small-text', t('The errand itself is edited in the Quests window.'))
    )
  } else if (node.changes) {
    // A gift is a field of a character, not an effect: it writes no flag and
    // starts no scene, and still it is the one thing this card does.
    side.append(
      make(
        'p',
        'muted small-text',
        t('It gives what it holds once, at the first touch. Nothing else changes.')
      )
    )
  } else if (!touched.writes.length) {
    side.append(make('p', 'muted small-text', t('Nothing: this one only moves the story along.')))
  } else {
    const list = make('ul', 'trame-list')
    for (const id of touched.writes) {
      const target = graph.nodes.find((one) => one.id === id)
      if (!target) continue
      const item = make('li')
      const open = button('link', target.title)
      open.dataset.act = 'goto'
      open.dataset.id = id
      open.addEventListener('click', () => {
        selected = id
        draw()
      })
      item.append(open, make('span', 'muted small-text', ` · ${t(STORY_KIND_LABEL[target.kind])}`))
      list.append(item)
    }
    side.append(list)
  }

  side.append(make('h4', '', t('Who reads it')))
  if (!touched.readers.length) {
    side.append(make('p', 'muted small-text', t('Nobody yet: what depends on it is still to be written.')))
  } else {
    const list = make('ul', 'trame-list')
    for (const id of touched.readers) {
      const reader = graph.nodes.find((one) => one.id === id)
      if (!reader) continue
      const item = make('li')
      const open = button('link', reader.title)
      open.addEventListener('click', () => {
        selected = id
        draw()
      })
      item.append(open)
      if (id === node.id) item.append(make('span', 'muted small-text', ` · ${t('this same card')}`))
      list.append(item)
    }
    side.append(list)
  }

  // The chain of this card, which is the one thing the map writes itself.
  const world = project
  if (node.place.conversationId || node.place.questId || node.place.sceneId || node.place.flagId) {
    const select = make('select')
    select.dataset.field = 'The thread'
    const none = make('option', '', t('On its own'))
    none.value = ''
    select.append(none)
    for (const chain of world.chains) {
      const option = make('option', '', chain.name)
      option.value = chain.id
      select.append(option)
    }
    select.value = node.chainId ?? ''
    select.addEventListener('change', () =>
      change(() => {
        const chosen = select.value || null
        const talk = world.conversations.find((one) => one.id === node.place.conversationId)
        if (talk) talk.chainId = chosen
        const flag = world.flags.find((one) => one.id === node.place.flagId)
        if (flag) flag.chainId = chosen
        const quest = world.quests.find((one) => one.id === node.place.questId)
        if (quest) quest.chainId = chosen
        const scene = world.scenes.find((one) => one.id === node.place.sceneId)
        if (scene) scene.chainId = chosen
      })
    )
    const label = make('label', 'field')
    label.append(make('span', '', t('The thread')), select)
    side.append(label)
  }

  const open = button('ghost small', t('Open where it is written'))
  open.dataset.act = 'open-place'
  open.addEventListener('click', () => handlers?.open(node.place))
  side.append(open)

  if (whatIf) side.append(whatIfPanel())
}

function whatIfPanel(): HTMLElement {
  const box = make('div', 'trame-whatif')
  const errands = askedQuests()
  box.append(make('h4', '', t('Pretend these flags hold')))
  if (!project) return box
  if (!project.flags.length) {
    box.append(make('p', 'muted small-text', t('There are no flags to try.')))
  }
  for (const flag of project.flags) {
    const row = make('div', 'trame-whatif-row')
    const name = make('span', '', flag.name)
    let control: HTMLInputElement | HTMLSelectElement
    if (flag.kind === 'on') {
      const input = make('input')
      input.type = 'checkbox'
      input.checked = assumed[flag.id] === true
      input.dataset.field = 'Show what a player could still reach'
      input.addEventListener('change', () => {
        assumed[flag.id] = input.checked
        draw()
      })
      control = input
    } else if (flag.kind === 'number') {
      const input = make('input')
      input.type = 'number'
      input.value = String(typeof assumed[flag.id] === 'number' ? assumed[flag.id] : 0)
      input.dataset.field = 'Show what a player could still reach'
      input.addEventListener('change', () => {
        assumed[flag.id] = Math.round(Number(input.value) || 0)
        draw()
      })
      control = input
    } else {
      const input = make('input')
      input.type = 'text'
      input.value = String(assumed[flag.id] ?? '')
      input.dataset.field = 'Show what a player could still reach'
      input.addEventListener('change', () => {
        assumed[flag.id] = input.value
        draw()
      })
      control = input
    }
    row.append(name, control)
    box.append(row)
  }
  if (errands.length) {
    box.append(make('h4', '', t('Pretend these errands are')))
    for (const quest of errands) {
      const row = make('div', 'trame-whatif-row')
      const select = make('select')
      select.dataset.field = 'Show what a player could still reach'
      for (const state of QUEST_STATES) {
        const option = make('option', '', questStateLabel(state))
        option.value = state
        select.append(option)
      }
      select.value = assumedQuests[quest.id] ?? 'offered'
      select.addEventListener('change', () => {
        assumedQuests[quest.id] = select.value as QuestState
        draw()
      })
      row.append(make('span', '', quest.name), select)
      box.append(row)
    }
  }
  return box
}

/** The errands somebody asks about, so the panel lists what the picture reads. */
function askedQuests(): Quest[] {
  if (!project) return []
  const ids = new Set<string>()
  for (const edge of graph.edges) {
    if (edge.kind === 'read' && edge.to.startsWith(QUEST)) {
      ids.add(edge.to.slice(QUEST.length))
    }
  }
  return project.quests.filter((quest) => ids.has(quest.id))
}

/**
 * The chapters of the world, written in one line each.
 *
 * A chapter is a chain with four more things said about it: the place, the
 * sentence it asks, the people in it, and the gate that ends it — which is also
 * the gate that opens the next one, because the order of the list is the order of
 * the story. One field writes them: the name in the line is how it finds the
 * chapter it rewrites, so making and editing are the same gesture.
 */
function chapterPanel(): HTMLElement {
  const box = make('div', 'trame-chapter')
  box.append(make('h3', '', t('Chapters')))
  if (!project) return box
  const world = project

  // A textarea, because a sentence does not fit in the narrow column of the map
  // and cutting it in the middle of a word is how a line stops being readable.
  const line = make('textarea')
  line.rows = 2
  line.id = 'trame-chapter-line'
  line.value = chapterLine
  line.placeholder = t('The old key @ The farm: bring 3 mushrooms to Nonna')
  line.dataset.field = 'A chapter in one line'

  const preview = make('div', 'trame-chapter-preview')
  preview.id = 'trame-chapter-preview'

  const buttons = make('div', 'row')
  const makeIt = button('primary small', t('Make it'))
  makeIt.id = 'trame-chapter-make'
  const makeBoth = button('ghost small', t('Make it and the errand (2)'))
  makeBoth.id = 'trame-chapter-make-both'
  buttons.append(makeIt, makeBoth)

  /**
   * Writes the chapter, and the errand with it when the maker asked for both.
   * Both are one step of history: undo takes them back together, because a
   * chapter that ends on an errand nobody wrote is half a promise.
   */
  const write = (andErrand: boolean): void => {
    const draft = parseChapterLine(world, chapterLine).chapter
    if (!draft) return
    if (!draft.id && world.chains.length >= MAX_CHAINS) return
    // The field is emptied before the window is drawn again: the chapter it just
    // wrote is in the list now, and a line left in the field reads as unsaved.
    chapterLine = ''
    change(() => {
      const existing = draft.id ? world.chains.find((one) => one.id === draft.id) ?? null : null
      const target: Chain = existing ?? {
        id: nextChapterId(world),
        name: draft.name,
        colour: CHAIN_COLOURS[world.chains.length % CHAIN_COLOURS.length]
      }
      target.name = draft.name
      target.placeId = draft.placeId
      target.goal = draft.goal
      target.cast = [...draft.cast]
      let done = draft.done
      if (draft.quest && !draft.link) {
        // The errand belongs to the chapter that asked for it: one colour on the
        // map, and the gate of the chapter after reads its end. A chapter written
        // alone ends on nothing yet, so it does not name an errand nobody has.
        if (andErrand) {
          draft.quest.chainId = target.id
          world.quests.push(draft.quest)
          done = endsOn(draft.quest.id)
        } else {
          done = { mode: 'all', tests: [] }
        }
      }
      target.done = done
      if (!existing) world.chains.push(target)
    })
  }

  /** What the line means, said under it, and the two buttons it enables. */
  const fill = (): void => {
    preview.replaceChildren()
    const read = parseChapterLine(world, chapterLine)
    const draft = read.chapter
    const full = !draft?.id && world.chains.length >= MAX_CHAINS
    makeIt.disabled = !draft || full
    const errand = draft && draft.quest && !draft.link && !full ? draft.quest : null
    makeBoth.hidden = !errand
    makeBoth.disabled = !errand

    if (!chapterLine.trim()) {
      preview.append(
        make(
          'p',
          'muted small-text',
          t('Write it as “The old key @ The farm: bring 3 mushrooms to Nonna”.')
        )
      )
      return
    }
    if (!draft) {
      const list = make('ul', 'trame-problems')
      for (const problem of read.problems) list.append(make('li', '', problem.text))
      preview.append(list)
      return
    }

    const n = chapterNumber(world, draft)
    const before = n > 1 ? world.chains[n - 2] ?? null : null
    const after = world.chains[n] ?? null
    preview.append(
      chapterRow(
        t('This is'),
        draft.id ? t('chapter {n}, written again', { n }) : t('chapter {n}', { n })
      )
    )
    const place = draft.placeId ? world.places.find((one) => one.id === draft.placeId) : null
    preview.append(
      chapterRow(
        t('Happens in'),
        place ? place.name : t('Nowhere in particular: add “@ The farm”.')
      )
    )
    preview.append(chapterRow(t('What it asks'), draft.goal))
    const everybody = world.places.flatMap((one) => one.characters)
    const names = draft.cast.map((id) => {
      const who = everybody.find((one) => one.id === id)
      return who ? nameOf(world, who) : id
    })
    preview.append(
      chapterRow(
        t('Who is in it'),
        names.length ? names.join(', ') : t('Nobody yet: the sentence names none.')
      )
    )
    preview.append(
      chapterRow(
        t('Opens when'),
        before
          ? gateWords(world, before) ||
              t('at once, and nothing ends “{name}”', { name: before.name })
          : t('at once: it is the first chapter')
      )
    )
    preview.append(
      chapterRow(
        t('Unlocks'),
        !after
          ? t('nothing comes after it, yet')
          : draft.done.tests.length
            ? t('chapter {n} opens when this is done', { n: n + 1 })
            : t('chapter {n} opens at once: this one has no end yet', { n: n + 1 })
      )
    )
    if (draft.link) {
      preview.append(
        make(
          'p',
          'muted small-text',
          t('It ends with the errand “{name}”, which this world already has.', {
            name: draft.link.name
          })
        )
      )
    } else if (errand) {
      preview.append(
        make('p', 'muted small-text', t('It would make the errand “{name}”.', { name: errand.name }))
      )
    }
    if (read.errand?.problems.length) {
      const list = make('ul', 'trame-problems')
      for (const problem of read.errand.problems) list.append(make('li', '', problem.text))
      preview.append(list)
    }
    if (read.issues.length) {
      const list = make('ul', 'trame-problems')
      for (const issue of read.issues) list.append(make('li', '', issueText(issue)))
      preview.append(list)
    }
    if (full) {
      preview.append(
        make(
          'p',
          'muted small-text',
          t('Twelve chapters is all the map holds: take one away to write another.')
        )
      )
    }
  }

  line.addEventListener('input', () => {
    chapterLine = line.value
    // Only the pane under the line is rebuilt: the line keeps the cursor.
    fill()
  })
  line.addEventListener('keydown', (event) => {
    if (event.key !== 'Enter' || event.shiftKey) return
    event.preventDefault()
    write(false)
  })
  makeIt.addEventListener('click', () => write(false))
  makeBoth.addEventListener('click', () => write(true))

  box.append(line, preview, buttons)

  if (!world.chains.length) {
    box.append(
      make('p', 'muted small-text', t('No chapters yet: the line above makes the first one.'))
    )
  } else {
    const list = make('div', 'trame-chapters')
    for (const [index, chain] of world.chains.entries()) list.append(chapterCard(world, chain, index))
    box.append(list)
  }
  fill()
  return box
}

/** One thing the line says, and what it says: a row of the pane. */
function chapterRow(what: string, said: string): HTMLElement {
  const row = make('div', 'trame-row')
  row.append(make('span', 'what', what), make('span', 'said', said))
  return row
}

/** The gate of a chapter in words, or '' when it has none. */
function gateWords(world: Project, chapter: Chain): string {
  return conditionWords(chapterFacts(chapter).done, {
    flags: world.flags,
    quests: world.quests
  })
}

/** Where a chapter happens and what it asks, on one line, for the list. */
function chapterWords(world: Project, chapter: Chain): string {
  const facts = chapterFacts(chapter)
  const place = facts.placeId ? world.places.find((one) => one.id === facts.placeId) : null
  return `${place ? place.name : t('nowhere yet')} · ${facts.goal || t('asks nothing yet')}`
}

/** One chapter of the list: its number, its name, what it says, its colour. */
function chapterCard(world: Project, chain: Chain, index: number): HTMLElement {
  const card = make('div', 'trame-chain')
  const head = make('div', 'trame-chapter-head')
  head.append(make('span', 'trame-number', String(index + 1)))

  const name = make('input')
  name.type = 'text'
  name.value = chain.name
  name.maxLength = MAX_CHAIN_NAME
  name.dataset.field = 'The name of the chapter'
  name.addEventListener('change', () =>
    change(() => {
      chain.name = name.value.trim() || chain.id
    })
  )

  const cut = button('tiny danger', '×')
  cut.title = t('Remove this chapter')
  cut.dataset.act = 'remove-chapter'
  cut.addEventListener('click', () =>
    change(() => {
      const gone = chain.id
      world.chains = world.chains.filter((one) => one.id !== gone)
      for (const talk of world.conversations) if (talk.chainId === gone) talk.chainId = null
      for (const flag of world.flags) if (flag.chainId === gone) flag.chainId = null
      for (const quest of world.quests) if (quest.chainId === gone) quest.chainId = null
      for (const scene of world.scenes) if (scene.chainId === gone) scene.chainId = null
    })
  )
  head.append(name, cut)

  // The facts are the way back into the field: a chapter is written in one line,
  // and the line is where it is read again.
  const facts = button('link small trame-facts', chapterWords(world, chain))
  facts.dataset.act = 'edit-chapter'
  facts.title = t('Write this chapter again')
  facts.addEventListener('click', () => {
    chapterLine = chapterLineOf(world, chain)
    draw()
  })

  const before = index > 0 ? world.chains[index - 1] : null
  const opens = before
    ? gateWords(world, before) || t('at once, and nothing ends “{name}”', { name: before.name })
    : t('at once: it is the first chapter')
  const gates = make(
    'p',
    'muted small-text trame-gates',
    t('opens when {words} · unlocks {after}', {
      words: opens,
      after:
        index + 1 >= world.chains.length
          ? t('nothing, yet')
          : gateWords(world, chain)
            ? t('chapter {n} opens when this is done', { n: index + 2 })
            : t('chapter {n} opens at once: this one has no end yet', { n: index + 2 })
    })
  )

  const colours = make('div', 'trame-colours')
  for (const colour of CHAIN_COLOURS) {
    const dot = button(`trame-dot${colour === chain.colour ? ' on' : ''}`, '')
    dot.style.background = colour
    dot.title = t(CHAIN_COLOUR_NAMES[colour])
    dot.setAttribute('aria-label', t(CHAIN_COLOUR_NAMES[colour]))
    dot.addEventListener('click', () =>
      change(() => {
        chain.colour = colour
      })
    )
    colours.append(dot)
  }

  card.append(head, facts, gates, colours)
  return card
}

/** The line that writes this chapter again, place and all. */
function chapterLineOf(world: Project, chain: Chain): string {
  return sentenceOf(world, chapterFacts(chain))
}
