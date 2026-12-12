// The two windows that do not fit in the side panel: the world (size, default
// transition, rooms) and the scenes (the cutscenes, step by step).
//
// Both are plain forms. They read the project through a getter and tell the app
// what to change; the drawing happens somewhere else, as usual.

import {
  ACTOR_EFFECTS,
  CHARACTERS,
  DIRECTIONS,
  MAX_ROOMS,
  MAX_STEPS,
  STEP_KINDS,
  type ActorEffect,
  type Direction,
  type Project,
  type Room,
  type Scene,
  type SceneStep,
  type SceneStepKind,
  type TransitionId
} from '../../shared/doc'
import { t } from '../../shared/i18n'
import { transitionOptions, transitionName } from './panels'

function el(id: string): HTMLElement {
  const found = document.getElementById(id)
  if (!found) throw new Error(`Missing element: ${id}`)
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

function field(text: string, control: HTMLElement): HTMLLabelElement {
  const wrapper = make('label', 'field')
  wrapper.append(make('span', '', text), control)
  return wrapper
}

function numberInput(value: number, min: number, max: number): HTMLInputElement {
  const node = make('input')
  node.type = 'number'
  node.min = String(min)
  node.max = String(max)
  node.value = String(Math.round(value))
  return node
}

function textInput(value: string): HTMLInputElement {
  const node = make('input')
  node.type = 'text'
  node.value = value
  node.spellcheck = false
  return node
}

function selectOf(
  options: Array<{ value: string; label: string }>,
  value: string
): HTMLSelectElement {
  const node = make('select')
  for (const option of options) {
    const entry = make('option', '', option.label)
    entry.value = option.value
    node.append(entry)
  }
  node.value = value
  return node
}

function directionName(direction: Direction): string {
  if (direction === 'up') return t('Up')
  if (direction === 'down') return t('Down')
  if (direction === 'left') return t('Left')
  return t('Right')
}

export function effectName(effect: ActorEffect): string {
  switch (effect) {
    case 'fade':
      return t('Fade')
    case 'slide-left':
      return t('Slide from the left')
    case 'slide-right':
      return t('Slide from the right')
    case 'slide-up':
      return t('Slide from above')
    case 'slide-down':
      return t('Slide from below')
    case 'grow':
      return t('Grow in')
    case 'shrink':
      return t('Shrink out')
    default:
      return effect
  }
}

export function stepName(kind: SceneStepKind): string {
  switch (kind) {
    case 'say':
      return t('Say')
    case 'appear':
      return t('Appear')
    case 'disappear':
      return t('Disappear')
    case 'move':
      return t('Walk to')
    case 'face':
      return t('Look')
    case 'wait':
      return t('Wait')
    case 'fade':
      return t('Fade the screen')
    case 'shake':
      return t('Shake the screen')
    case 'look':
      return t('Move the camera')
    default:
      return kind
  }
}

function characterOptions(project: Project): Array<{ value: string; label: string }> {
  return project.characters.map((character) => ({
    value: character.id,
    label: `${character.id} · ${t(CHARACTERS[character.kind].name)}`
  }))
}

// ---------------------------------- world ----------------------------------

export interface WorldHandlers {
  resizeMap(cols: number, rows: number): void
  setTransition(id: TransitionId): void
  addRoom(): void
  changeRoom(id: string, patch: Partial<Room>): void
  removeRoom(id: string): void
}

export function buildWorld(project: Project, handlers: WorldHandlers): void {
  const body = el('world-body')
  body.replaceChildren()

  const size = make('div', 'triple')
  const cols = numberInput(project.map.cols, 5, 120)
  const rows = numberInput(project.map.rows, 5, 120)
  const apply = button('ghost small', t('Resize'))
  apply.addEventListener('click', () => handlers.resizeMap(Number(cols.value), Number(rows.value)))
  const sizeRow = make('div', 'triple')
  sizeRow.append(field(t('Columns'), cols), field(t('Rows'), rows), apply)
  size.append(sizeRow)
  body.append(make('h3', '', t('Map size')), size)

  const transition = selectOf(transitionOptions(), project.transition)
  transition.addEventListener('change', () =>
    handlers.setTransition((transition.value || 'none') as TransitionId)
  )
  body.append(
    make('h3', '', t('Transitions')),
    field(t('Default transition'), transition),
    make(
      'p',
      'muted',
      t('A portal or a scene can pick its own; this is what they use when they do not.')
    )
  )

  body.append(
    make('h3', '', t('Rooms')),
    make(
      'p',
      'muted',
      t(
        'A room is a rectangle of the map where the camera stays: the inside of a house, a cave, a shop. Reach it with a portal.'
      )
    )
  )

  for (const room of project.rooms) {
    const card = make('div', 'room-card')
    const name = textInput(room.name)
    name.addEventListener('change', () => handlers.changeRoom(room.id, { name: name.value.trim() || room.id }))
    const coords = make('div', 'quad')
    const numbers: Array<[keyof Room, number, number]> = [
      ['col', 0, project.map.cols - 1],
      ['row', 0, project.map.rows - 1],
      ['cols', 4, project.map.cols],
      ['rows', 4, project.map.rows]
    ]
    for (const [key, min, max] of numbers) {
      const input = numberInput(room[key] as number, min, max)
      input.addEventListener('change', () =>
        handlers.changeRoom(room.id, { [key]: Number(input.value) } as Partial<Room>)
      )
      coords.append(field(t(key === 'col' ? 'Column' : key === 'row' ? 'Row' : key === 'cols' ? 'Width' : 'Height'), input))
    }
    const remove = button('danger small', t('Remove'))
    remove.addEventListener('click', () => handlers.removeRoom(room.id))
    card.append(field(t('Name'), name), coords, remove)
    body.append(card)
  }

  const add = button('ghost small', t('Add a room'))
  add.disabled = project.rooms.length >= MAX_ROOMS
  add.addEventListener('click', handlers.addRoom)
  body.append(add)
}

// ---------------------------------- scenes ---------------------------------

export interface SceneHandlers {
  addScene(): void
  removeScene(id: string): void
  renameScene(id: string, name: string): void
  setSceneTransition(id: string, transition: TransitionId | null): void
  addStep(sceneId: string): void
  removeStep(sceneId: string, index: number): void
  moveStep(sceneId: string, index: number, delta: number): void
  changeStep(sceneId: string, index: number, step: SceneStep): void
}

/** Which scene and which step the window is showing. It survives a rebuild. */
let openSceneId: string | null = null
let openStep = 0

function summary(project: Project, step: SceneStep): string {
  const who = (id: string): string => {
    const character = project.characters.find((entry) => entry.id === id)
    return character ? `${id} · ${t(CHARACTERS[character.kind].name)}` : `${id} (?)`
  }
  switch (step.kind) {
    case 'say':
      return `${t('Say')}: ${step.lines[0] ?? ''}`
    case 'appear':
      return `${t('Appear')}: ${who(step.characterId)} · ${effectName(step.effect)} · ${step.duration}s`
    case 'disappear':
      return `${t('Disappear')}: ${who(step.characterId)} · ${effectName(step.effect)} · ${step.duration}s`
    case 'move':
      return `${t('Walk to')}: ${who(step.characterId)} → ${step.col}, ${step.row} · ${step.duration}s`
    case 'face':
      return `${t('Look')}: ${who(step.characterId)} · ${directionName(step.direction)}`
    case 'wait':
      return `${t('Wait')} ${step.duration}s`
    case 'fade':
      return `${t('Fade the screen')}: ${step.colour === 'white' ? t('White') : t('Black')} ${step.alpha} · ${step.duration}s`
    case 'shake':
      return `${t('Shake the screen')} ${step.strength} · ${step.duration}s`
    case 'look':
      return `${t('Move the camera')}: ${step.col}, ${step.row} · ${step.duration}s`
    default:
      return ''
  }
}

function stepEditor(
  project: Project,
  scene: Scene,
  index: number,
  step: SceneStep,
  handlers: SceneHandlers
): HTMLElement {
  const box = make('div', 'step-editor')
  const change = (next: SceneStep): void => handlers.changeStep(scene.id, index, next)

  const kind = selectOf(
    STEP_KINDS.map((entry) => ({ value: entry, label: stepName(entry) })),
    step.kind
  )
  kind.addEventListener('change', () => {
    const chosen = kind.value as SceneStepKind
    const fallback: SceneStep = chosen === 'say'
      ? { kind: 'say', speaker: '', lines: [''] }
      : chosen === 'face'
        ? { kind: 'face', characterId: project.characters[0]?.id ?? '', direction: 'down' }
        : chosen === 'move'
          ? { kind: 'move', characterId: project.characters[0]?.id ?? '', col: 0, row: 0, duration: 0.8 }
          : chosen === 'appear' || chosen === 'disappear'
            ? { kind: chosen, characterId: project.characters[0]?.id ?? '', effect: 'fade', duration: 0.6 }
            : chosen === 'fade'
              ? { kind: 'fade', colour: 'black', alpha: 1, duration: 0.5 }
              : chosen === 'shake'
                ? { kind: 'shake', strength: 3, duration: 0.4 }
                : chosen === 'look'
                  ? { kind: 'look', col: 0, row: 0, duration: 0.8 }
                  : { kind: 'wait', duration: 0.5 }
    change(fallback)
  })
  box.append(field(t('What happens'), kind))

  if (step.kind === 'say') {
    const speaker = textInput(step.speaker)
    speaker.placeholder = t('Who is talking')
    speaker.addEventListener('change', () => change({ ...step, speaker: speaker.value.trim() }))
    const lines = make('textarea')
    lines.value = step.lines.join('\n')
    lines.spellcheck = false
    lines.placeholder = t('One sentence per line.')
    lines.addEventListener('change', () =>
      change({
        ...step,
        lines: lines.value
          .split('\n')
          .map((line) => line.trim())
          .filter((line) => line.length > 0)
      })
    )
    box.append(field(t('Name on the box'), speaker), field(t('What is said'), lines))
    return box
  }

  if (step.kind === 'wait') {
    const duration = numberInput(step.duration, 0.1, 20)
    duration.step = '0.1'
    duration.addEventListener('change', () => change({ ...step, duration: Number(duration.value) }))
    box.append(field(t('Seconds'), duration))
    return box
  }

  if (step.kind === 'fade') {
    const colour = selectOf(
      [
        { value: 'black', label: t('Black') },
        { value: 'white', label: t('White') }
      ],
      step.colour
    )
    colour.addEventListener('change', () =>
      change({ ...step, colour: colour.value === 'white' ? 'white' : 'black' })
    )
    const alpha = numberInput(step.alpha * 10, 0, 10)
    alpha.addEventListener('change', () => change({ ...step, alpha: Number(alpha.value) / 10 }))
    const duration = numberInput(step.duration, 0.1, 20)
    duration.step = '0.1'
    duration.addEventListener('change', () => change({ ...step, duration: Number(duration.value) }))
    box.append(field(t('Colour'), colour), field(t('How dark'), alpha), field(t('Seconds'), duration))
    return box
  }

  if (step.kind === 'shake') {
    const strength = numberInput(step.strength, 1, 8)
    strength.addEventListener('change', () => change({ ...step, strength: Number(strength.value) }))
    const duration = numberInput(step.duration, 0.1, 20)
    duration.step = '0.1'
    duration.addEventListener('change', () => change({ ...step, duration: Number(duration.value) }))
    box.append(field(t('Strength'), strength), field(t('Seconds'), duration))
    return box
  }

  if (step.kind === 'look') {
    const col = numberInput(step.col, 0, project.map.cols - 1)
    const row = numberInput(step.row, 0, project.map.rows - 1)
    const duration = numberInput(step.duration, 0.1, 20)
    duration.step = '0.1'
    col.addEventListener('change', () => change({ ...step, col: Number(col.value) }))
    row.addEventListener('change', () => change({ ...step, row: Number(row.value) }))
    duration.addEventListener('change', () => change({ ...step, duration: Number(duration.value) }))
    box.append(field(t('Column'), col), field(t('Row'), row), field(t('Seconds'), duration))
    return box
  }

  // Everything left has a character in it.
  const who = selectOf(characterOptions(project), step.characterId)
  who.addEventListener('change', () => change({ ...step, characterId: who.value }))
  box.append(field(t('Who'), who))

  if (step.kind === 'appear' || step.kind === 'disappear') {
    const effect = selectOf(
      ACTOR_EFFECTS.map((entry) => ({ value: entry, label: t(effectName(entry)) })),
      step.effect
    )
    effect.addEventListener('change', () =>
      change({ ...step, effect: effect.value as ActorEffect })
    )
    const duration = numberInput(step.duration, 0.1, 20)
    duration.step = '0.1'
    duration.addEventListener('change', () => change({ ...step, duration: Number(duration.value) }))
    box.append(field(t('Effect'), effect), field(t('Seconds'), duration))
    return box
  }

  if (step.kind === 'move') {
    const col = numberInput(step.col, 0, project.map.cols - 1)
    const row = numberInput(step.row, 0, project.map.rows - 1)
    const duration = numberInput(step.duration, 0.1, 20)
    duration.step = '0.1'
    col.addEventListener('change', () => change({ ...step, col: Number(col.value) }))
    row.addEventListener('change', () => change({ ...step, row: Number(row.value) }))
    duration.addEventListener('change', () => change({ ...step, duration: Number(duration.value) }))
    box.append(field(t('Column'), col), field(t('Row'), row), field(t('Seconds'), duration))
    return box
  }

  const direction = selectOf(
    DIRECTIONS.map((entry) => ({ value: entry, label: directionName(entry) })),
    step.direction
  )
  direction.addEventListener('change', () =>
    change({ ...step, direction: direction.value as Direction })
  )
  box.append(field(t('Towards'), direction))
  return box
}

export function buildScenes(project: Project, handlers: SceneHandlers): void {
  const list = el('scene-list')
  const detail = el('scene-steps')
  list.replaceChildren()
  detail.replaceChildren()

  if (!project.scenes.some((scene) => scene.id === openSceneId)) {
    openSceneId = project.scenes[0]?.id ?? null
    openStep = 0
  }

  for (const scene of project.scenes) {
    const node = button(`scene${scene.id === openSceneId ? ' active' : ''}`, scene.name)
    node.addEventListener('click', () => {
      openSceneId = scene.id
      openStep = 0
      buildScenes(project, handlers)
    })
    list.append(node)
  }

  const add = button('ghost small', t('New scene'))
  add.addEventListener('click', handlers.addScene)
  list.append(add)

  const scene = project.scenes.find((entry) => entry.id === openSceneId)
  if (!scene) {
    detail.append(make('p', 'muted', t('No scenes yet. A scene is a cutscene: a list of things that happen, one after the other.')))
    return
  }

  const name = textInput(scene.name)
  name.addEventListener('change', () => handlers.renameScene(scene.id, name.value.trim() || scene.id))

  const transition = selectOf(transitionOptions(), scene.transition ?? '')
  transition.addEventListener('change', () =>
    handlers.setSceneTransition(scene.id, (transition.value || null) as TransitionId | null)
  )

  const remove = button('danger small', t('Delete the scene'))
  remove.addEventListener('click', () => handlers.removeScene(scene.id))

  detail.append(
    field(t('Name'), name),
    field(t('Transition of the scene'), transition),
    remove
  )

  openStep = Math.min(openStep, Math.max(0, scene.steps.length - 1))

  const steps = make('div', 'steps')
  scene.steps.forEach((step, index) => {
    const row = make('div', `step${index === openStep ? ' active' : ''}`)
    const pick = button('step-title', `${index + 1}. ${summary(project, step)}`)
    pick.addEventListener('click', () => {
      openStep = index
      buildScenes(project, handlers)
    })
    const up = button('tiny', '↑')
    up.disabled = index === 0
    up.title = t('Move up')
    up.addEventListener('click', () => handlers.moveStep(scene.id, index, -1))
    const down = button('tiny', '↓')
    down.disabled = index === scene.steps.length - 1
    down.title = t('Move down')
    down.addEventListener('click', () => handlers.moveStep(scene.id, index, 1))
    const cut = button('tiny danger', '×')
    cut.title = t('Remove the step')
    cut.addEventListener('click', () => handlers.removeStep(scene.id, index))
    row.append(pick, up, down, cut)
    steps.append(row)
  })
  detail.append(steps)

  const addStep = button('ghost small', t('Add a step'))
  addStep.disabled = scene.steps.length >= MAX_STEPS
  addStep.addEventListener('click', () => handlers.addStep(scene.id))
  detail.append(addStep)

  const current = scene.steps[openStep]
  if (current) {
    detail.append(
      make('h3', '', t('Step {n}', { n: openStep + 1 })),
      stepEditor(project, scene, openStep, current, handlers)
    )
  }

  detail.append(
    make(
      'p',
      'muted',
      t(
        'A scene never edits the world: what it makes appear or disappear is put back when it ends. A walk, on the other hand, does move the character.'
      )
    )
  )
}

/** Opens a window and remembers what is inside it. */
export function openDialog(id: string): void {
  el(id).classList.remove('hidden')
}

export function closeDialog(id: string): void {
  el(id).classList.add('hidden')
}

export function isDialogOpen(id: string): boolean {
  return !el(id).classList.contains('hidden')
}

/** Picks which step the window is showing, after adding or moving one. */
export function showStep(index: number): void {
  openStep = Math.max(0, index)
}

/** The scene the window is showing, for the "play this scene" button. */
export function shownScene(): string | null {
  return openSceneId
}

export function resetShownScene(): void {
  openSceneId = null
  openStep = 0
}

/** Only used by the tests to be sure a step is never drawn without its name. */
export function allStepNames(): string[] {
  return STEP_KINDS.map((kind) => stepName(kind))
}

export { transitionName }
